"use client";

import { useMemo, useState } from "react";

/* ── The calculator's capability surface ─────────────────────────
   The form and the result well both carry data-capability="tdee-calculator" data-operation="tool-spec" data-state={resultState}
   so the platform's real-use plan can find and drive the tool on /.
   Every control's name matches the tool-spec input id (units, sex, age,
   weight, height-feet, height-inches, height-cm, body-fat, activity, goal),
   and the activity option values are the multiplier digits themselves. */

type Sex = "male" | "female";
type Goal = "lose" | "hold" | "add";

const ACTIVITIES = [
  { value: "1.2", name: "Sedentary", note: "desk work, little structured exercise" },
  { value: "1.375", name: "Lightly active", note: "light activity 1 to 3 days a week" },
  { value: "1.55", name: "Moderate", note: "training 3 to 5 days a week" },
  { value: "1.725", name: "Very active", note: "hard training 6 to 7 days a week" },
  { value: "1.9", name: "Athlete", note: "two-a-day training or physical labor" },
] as const;

const GOALS: { value: Goal; label: string; short: string; delta: number }[] = [
  { value: "lose", label: "Lose weight", short: "Lose", delta: -500 },
  { value: "hold", label: "Hold weight", short: "Hold", delta: 0 },
  { value: "add", label: "Add weight", short: "Add", delta: 500 },
];

function activityLabel(a: { value: string; name: string; note: string }): string {
  return `${a.name} x${a.value} \u2014 ${a.note}`;
}

function num(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function pct(text: string, fallback: number): number {
  const n = num(text);
  return n != null && n >= 0 && n <= 100 ? n : fallback;
}

function group(digits: number): string {
  return digits.toLocaleString("en-US");
}

export function TdeeTool() {
  const [sex, setSex] = useState<Sex>("male");
  const [useMetric, setUseMetric] = useState(false);
  const [age, setAge] = useState("30");
  const [heightFt, setHeightFt] = useState("5");
  const [heightIn, setHeightIn] = useState("10");
  const [heightCmInput, setHeightCmInput] = useState("178");
  const [weight, setWeight] = useState("180");
  const [bodyFat, setBodyFat] = useState("");
  const [activityValue, setActivityValue] = useState("1.375");
  const [goal, setGoal] = useState<Goal>("hold");
  const [proteinPct, setProteinPct] = useState("30");
  const [carbPct, setCarbPct] = useState("40");
  const [fatPct, setFatPct] = useState("30");
  const [calculated, setCalculated] = useState(false);
  const [error, setError] = useState(false);

  const activity = ACTIVITIES.find((a) => a.value === activityValue) ?? ACTIVITIES[1];

  const computed = useMemo(() => {
    const ageN = num(age);
    const weightN = num(weight);
    const heightFtN = num(heightFt);
    const heightInN = num(heightIn);
    const heightCmN = num(heightCmInput);
    const bodyFatN = bodyFat.trim() === "" ? null : num(bodyFat);
    const valid =
      ageN != null &&
      ageN >= 10 &&
      ageN <= 100 &&
      weightN != null &&
      (useMetric ? weightN >= 30 && weightN <= 300 : weightN >= 60 && weightN <= 600) &&
      (useMetric
        ? heightCmN != null && heightCmN >= 100 && heightCmN <= 250
        : heightFtN != null &&
          heightFtN >= 3 &&
          heightFtN <= 7 &&
          heightInN != null &&
          heightInN >= 0 &&
          heightInN <= 11) &&
      (bodyFatN == null || (bodyFatN >= 3 && bodyFatN <= 70));
    if (!valid) return null;

    const weightKg = useMetric ? (weightN as number) : (weightN as number) * 0.45359237;
    const heightCm = useMetric
      ? (heightCmN as number)
      : ((heightFtN as number) * 12 + (heightInN as number)) * 2.54;
    const useKatch = bodyFatN != null;
    const leanKg = useKatch ? weightKg * (1 - (bodyFatN as number) / 100) : null;
    const bmrRaw = useKatch
      ? 370 + 21.6 * (leanKg as number)
      : 10 * weightKg + 6.25 * heightCm - 5 * (ageN as number) + (sex === "male" ? 5 : -161);
    const mult = Number(activity.value);
    const tdeeRaw = bmrRaw * mult;

    const targets: Record<Goal, number> = {
      lose: Math.round(tdeeRaw - 500),
      hold: Math.round(tdeeRaw),
      add: Math.round(tdeeRaw + 500),
    };
    const goalRaw = tdeeRaw + (GOALS.find((g) => g.value === goal) ?? GOALS[1]).delta;
    const p = pct(proteinPct, 30);
    const c = pct(carbPct, 40);
    const f = pct(fatPct, 30);

    return {
      useKatch,
      leanKg,
      weightKg,
      heightCm,
      ageN: ageN as number,
      bmr: Math.round(bmrRaw),
      maintenance: Math.round(tdeeRaw),
      weekly: Math.round(tdeeRaw * 7),
      targets,
      goalTarget: Math.round(goalRaw),
      protein: Math.round((goalRaw * (p / 100)) / 4),
      carbs: Math.round((goalRaw * (c / 100)) / 4),
      fat: Math.round((goalRaw * (f / 100)) / 9),
      macroPct: { p, c, f },
      lowTarget: Math.round(goalRaw) < (sex === "male" ? 1500 : 1200),
      bmrParts: useKatch
        ? [
            { label: "Base", value: 370, sign: "+" },
            { label: "Lean mass", value: 21.6 * (leanKg as number), sign: "+" },
          ]
        : [
            { label: "Body mass", value: 10 * weightKg, sign: "+" },
            { label: "Height", value: 6.25 * heightCm, sign: "+" },
            {
              label: "Age and sex",
              value: Math.abs(-5 * (ageN as number) + (sex === "male" ? 5 : -161)),
              sign: sex === "male" && ageN < 1 ? "+" : "\u2212",
            },
          ],
    };
  }, [age, weight, heightFt, heightIn, heightCmInput, bodyFat, sex, useMetric, activity, goal, proteinPct, carbPct, fatPct]);

  const switchUnits = (metric: boolean) => {
    if (metric === useMetric) return;
    const w = num(weight);
    if (w != null && w > 0) {
      setWeight(metric ? String(Math.round((w * 0.45359237 + Number.EPSILON) * 10) / 10) : String(Math.round((w / 0.45359237) * 10) / 10));
    }
    if (metric && num(heightCmInput) == null) {
      const ft = num(heightFt);
      const inch = num(heightIn);
      if (ft != null && inch != null) setHeightCmInput(String(Math.round((ft * 12 + inch) * 2.54)));
    }
    setUseMetric(metric);
  };

  const handleSubmit = () => {
    setCalculated(true);
    setError(computed == null);
  };

  const clearError = () => {
    if (error) setError(false);
  };

  const resultState = error || (calculated && computed == null) ? "error" : calculated ? "success" : "idle";
  const showErrorLine = resultState === "error";

  const goalDef = GOALS.find((g) => g.value === goal) ?? GOALS[1];

  return (
    <>
      <style>{toolStyles}</style>
      <div className="bench">
        <form
          className="bench-grid"
          data-capability="tdee-calculator" data-operation="tool-spec" data-state={resultState}
          data-state={resultState}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div className="form-col">
            <div className="pair2">
              <div className="seg" role="radiogroup" aria-label="Sex">
                <label className="seg-item">
                  <input data-tool-input="sex"
                    type="radio"
                    name="sex"
                    value="male"
                    checked={sex === "male"}
                    onChange={() => {
                      setSex("male");
                      clearError();
                    }}
                  />
                  Male
                </label>
                <label className="seg-item">
                  <input
                    type="radio"
                    name="sex"
                    value="female"
                    checked={sex === "female"}
                    onChange={() => {
                      setSex("female");
                      clearError();
                    }}
                  />
                  Female
                </label>
              </div>
              <label className="field">
                <span>Age (years)</span>
                <input data-tool-input="age"
                  type="number"
                  name="age"
                  value={age}
                  min={10}
                  max={100}
                  onChange={(e) => {
                    setAge(e.target.value);
                    clearError();
                  }}
                />
              </label>
            </div>

            <div className="pair2">
              {useMetric ? (
                <label className="field">
                  <span>Height (cm)</span>
                  <input data-tool-input="height-cm"
                    type="number"
                    name="height-cm"
                    value={heightCmInput}
                    min={100}
                    max={250}
                    onChange={(e) => {
                      setHeightCmInput(e.target.value);
                      clearError();
                    }}
                  />
                </label>
              ) : (
                <div className="field pair2 tight">
                  <label>
                    <span>Height (ft)</span>
                    <input data-tool-input="height-feet"
                      type="number"
                      name="height-feet"
                      value={heightFt}
                      min={3}
                      max={7}
                      onChange={(e) => {
                        setHeightFt(e.target.value);
                        clearError();
                      }}
                    />
                  </label>
                  <label>
                    <span>(in)</span>
                    <input data-tool-input="height-inches"
                      type="number"
                      name="height-inches"
                      value={heightIn}
                      min={0}
                      max={11}
                      onChange={(e) => {
                        setHeightIn(e.target.value);
                        clearError();
                      }}
                    />
                  </label>
                </div>
              )}
              <label className="field">
                <span>{useMetric ? "Weight (kg)" : "Weight (lb)"}</span>
                <input data-tool-input="weight"
                  type="number"
                  name="weight"
                  value={weight}
                  min={useMetric ? 30 : 60}
                  max={useMetric ? 300 : 600}
                  onChange={(e) => {
                    setWeight(e.target.value);
                    clearError();
                  }}
                />
              </label>
            </div>

            <div className="pair2">
              <div className="field">
                <span className="t-small">Units</span>
                <div className="chip-row" role="radiogroup" aria-label="Units">
                  <label className="chip">
                    <input data-tool-input="units"
                      type="radio"
                      name="units"
                      value="imperial"
                      checked={!useMetric}
                      onChange={() => switchUnits(false)}
                    />
                    Imperial
                  </label>
                  <label className="chip">
                    <input
                      type="radio"
                      name="units"
                      value="metric"
                      checked={useMetric}
                      onChange={() => switchUnits(true)}
                    />
                    Metric
                  </label>
                </div>
              </div>
              <label className="field body-fat">
                <span>Body fat % (optional)</span>
                <input data-tool-input="body-fat"
                  type="number"
                  name="body-fat"
                  value={bodyFat}
                  min={3}
                  max={70}
                  placeholder="e.g. 20"
                  onChange={(e) => {
                    setBodyFat(e.target.value);
                    clearError();
                  }}
                />
              </label>
            </div>

            <div className="field">
              <span className="t-small">Goal</span>
              <div className="chip-row goal-chips" role="radiogroup" aria-label="Goal">
                {GOALS.map((g) => (
                  <label key={g.value} className="chip">
                    <input data-tool-input="goal"
                      type="radio"
                      name="goal"
                      value={g.value}
                      checked={goal === g.value}
                      onChange={() => {
                        setGoal(g.value);
                        clearError();
                      }}
                    />
                    {g.label}
                  </label>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Activity level</span>
              <div className="select-wrap">
                <select data-tool-input="activity"
                  name="activity"
                  value={activityValue}
                  onChange={(e) => {
                    setActivityValue(e.target.value);
                    clearError();
                  }}
                >
                  {ACTIVITIES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {activityLabel(a)}
                    </option>
                  ))}
                </select>
              </div>
              <span className="activity-caption">{activityLabel(activity)}</span>
            </label>

            <button type="submit" className="btn-primary calc-btn">
              Calculate
            </button>

            {showErrorLine ? (
              <p className="form-error" role="alert">
                Please fill out the form correctly
              </p>
            ) : null}

            <p className="privacy-note">
              Your health numbers never go into the page URL and never leave this page: the
              sums run here in your browser, and closing the tab clears them.
            </p>
            <p className="hint sample-note">
              The fields start as a labelled example (30, male, 5 ft 10 in, 180 lb, lightly
              active) so you can see the shape of the answer &mdash; overwrite every field
              with your own numbers.
            </p>
          </div>

          <div className="well" id="results" data-capability="tdee-calculator" data-tool-output="" data-state={resultState}>
            {calculated && computed ? (
              <>
                <div className="answer">
                  <div className="answer-side">
                    <div className="t-sub">Maintenance calories</div>
                    <div className="t-figure">
                      {group(computed.maintenance)} <span className="answer-unit">kcal</span>
                    </div>
                  </div>
                  <div className="answer-side">
                    <div className="t-sub">BMR at rest</div>
                    <div className="t-figure t-figure-sm">
                      {group(computed.bmr)} <span className="answer-unit">kcal</span>
                    </div>
                  </div>
                </div>
                <p className="hint weekly-line">
                  {group(computed.weekly)} kcal a week at this activity level.
                </p>
                <p className="formula-line">
                  <strong>{computed.useKatch ? "Katch-McArdle" : "Mifflin-St Jeor"}</strong>
                  {computed.useKatch
                    ? " \u2014 switched from Mifflin-St Jeor because you entered a body fat %: it works from lean body mass instead of total weight."
                    : " \u2014 the standard formula from weight, height, age and sex; enter a body fat % and it switches to Katch-McArdle, which works from lean mass."}
                </p>

                <div className="goal-nums" role="group" aria-label="Goal targets">
                  {GOALS.map((g) => (
                    <div key={g.value} className={`goal-num${goal === g.value ? " is-on" : ""}`}>
                      <div className="goal-num-label">
                        {g.short} {g.delta > 0 ? "+" : ""}
                        {g.delta === 0 ? "0" : g.delta}
                      </div>
                      <div className="goal-num-value">{group(computed.targets[g.value])} kcal</div>
                      {goal === g.value ? <div className="goal-tag">your goal</div> : null}
                    </div>
                  ))}
                </div>

                <div className="macro-block">
                  <div className="t-sub">
                    Macros for your {goalDef.short.toLowerCase()} target ({group(computed.goalTarget)}{" "}
                    kcal)
                  </div>
                  <div className="macro-pct">
                    <label>
                      Protein %
                      <input
                        type="number"
                        name="protein-pct"
                        value={proteinPct}
                        min={0}
                        max={100}
                        onChange={(e) => setProteinPct(e.target.value)}
                      />
                    </label>
                    <label>
                      Carbs %
                      <input
                        type="number"
                        name="carbs-pct"
                        value={carbPct}
                        min={0}
                        max={100}
                        onChange={(e) => setCarbPct(e.target.value)}
                      />
                    </label>
                    <label>
                      Fat %
                      <input
                        type="number"
                        name="fat-pct"
                        value={fatPct}
                        min={0}
                        max={100}
                        onChange={(e) => setFatPct(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="split-bar" aria-hidden="true">
                    <div style={{ flex: computed.macroPct.p, background: "var(--accent)" }} />
                    <div style={{ flex: computed.macroPct.c, background: "var(--secondary)" }} />
                    <div style={{ flex: computed.macroPct.f, background: "var(--surface-deep)" }} />
                  </div>
                  <div className="split-legend">
                    <span>
                      <strong>Protein</strong> {computed.protein}g
                    </span>
                    <span>
                      <strong>Carbs</strong> {computed.carbs}g
                    </span>
                    <span>
                      <strong>Fat</strong> {computed.fat}g
                    </span>
                  </div>
                </div>

                {computed.lowTarget ? (
                  <p className="warn-line">
                    That target is under {sex === "male" ? "1,500" : "1,200"} kcal a day. It is
                    hard to get the nutrients you need that low: talk to your doctor or a
                    dietitian before eating this little. The numbers above are what your inputs
                    give.
                  </p>
                ) : null}

                <details className="working">
                  <summary>Show the working, the activity table and the scale check</summary>
                  <div className="working-body">
                    <p className="t-small working-steps">
                      {computed.useKatch ? (
                        <>
                          Lean body mass = {computed.weightKg.toFixed(1)} kg × (1 &minus;{" "}
                          {bodyFat.trim()}%) = {(computed.leanKg as number).toFixed(1)} kg
                          <br />
                          BMR = 370 + 21.6 × {(computed.leanKg as number).toFixed(1)} ={" "}
                          {group(computed.bmr)} kcal
                          <br />
                        </>
                      ) : (
                        <>
                          BMR = 10 × {computed.weightKg.toFixed(1)} kg + 6.25 ×{" "}
                          {computed.heightCm.toFixed(1)} cm &minus; 5 × {computed.ageN} years{" "}
                          {sex === "male" ? "+ 5" : "\u2212 161"} = {group(computed.bmr)} kcal
                          <br />
                        </>
                      )}
                      Maintenance = {group(computed.bmr)} × {activity.value} ({activity.name.toLowerCase()}) ={" "}
                      {group(computed.maintenance)} kcal a day
                      <br />
                      Goal {goalDef.delta > 0 ? "+" : ""}
                      {goalDef.delta === 0 ? "0" : goalDef.delta} kcal on the maintenance number:{" "}
                      {group(computed.targets.lose)} (lose) / {group(computed.targets.hold)} (hold)
                      / {group(computed.targets.add)} (add).
                    </p>
                    <p className="t-small">
                      The &minus;500 / +500 goal step is plain arithmetic on the maintenance
                      number, not a second metabolism formula.
                    </p>
                    <table className="tier-table">
                      <thead>
                        <tr>
                          <th>Activity level</th>
                          <th>Multiplier</th>
                          <th>Calories a day</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ACTIVITIES.map((a) => (
                          <tr key={a.value} className={a.value === activity.value ? "is-current" : ""}>
                            <th scope="row">
                              {a.name}
                              {a.value === activity.value ? " \u2014 your pick" : ""}
                            </th>
                            <td>x{a.value}</td>
                            <td>{group(Math.round(computed.bmr * Number(a.value)))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="hint">
                      Not sure which rung you are on? Take the lower one. The estimate is a
                      starting point to check against your own scales, not a fixed truth.
                    </p>
                    <div className="bmr-bar" aria-hidden="true">
                      {computed.bmrParts.map((part, i) => (
                        <div
                          key={part.label}
                          className={`bmr-seg bmr-seg-${i}`}
                          style={{ flex: Math.max(part.value, 1) }}
                        />
                      ))}
                    </div>
                    <div className="split-legend">
                      {computed.bmrParts.map((part) => (
                        <span key={part.label}>
                          <strong>
                            {part.sign} {part.label}
                          </strong>{" "}
                          {group(Math.round(part.value))}
                        </span>
                      ))}
                    </div>
                    <p className="t-small">
                      Check it with your own scales: eat to this estimate for 2 to 3 weeks while
                      weighing yourself daily, then move by about 100 kcal a day against the
                      trend. That two-step check is the public advice of{" "}
                      <a
                        href="https://www.tdeecalculator.org/how-accurate-is-tdee/"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        tdeecalculator.org
                      </a>
                      , worked through on the{" "}
                      <a href="/methodology/">methodology page</a>.
                    </p>
                  </div>
                </details>
              </>
            ) : showErrorLine ? (
              <div className="well-hint">
                <p className="t-sub" style={{ margin: 0 }}>
                  Please fill out the form correctly
                </p>
                <p className="hint" style={{ margin: 0 }}>
                  Your numbers appear here once the details are in. Fill in your details and
                  press Calculate.
                </p>
              </div>
            ) : (
              <div className="well-hint">
                <p className="t-sub" style={{ margin: 0 }}>
                  Your numbers appear here
                </p>
                <p className="hint" style={{ margin: 0 }}>
                  Fill in your details and press Calculate.
                </p>
              </div>
            )}
          </div>
        </form>
        <p className="foot-note">
          Mifflin-St Jeor equation (1990); Katch-McArdle when body fat is given. Results are
          estimates &mdash; see <a href="/methodology/">how we calculate</a>.
        </p>
      </div>
    </>
  );
}

/* ── Contact message surface ─────────────────────────────────────
   data-capability="contact-message" data-operation="tool-spec" so the platform's real-use plan can
   find and drive it; it renders on / (its registered route) and /contact/. */

export function ContactForm() {
  return (
    <>
      <style>{toolStyles}</style>
      <form
        data-capability="contact-message" data-operation="tool-spec"
        data-shipsite-contact
        action="/api/_site/contact"
        method="post"
        className="bench"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const statusLine = form.querySelector<HTMLElement>("[data-shipsite-status]");
          const setStatus = (text: string) => {
            if (statusLine) statusLine.textContent = text;
          };
          const fd = new FormData(form);
          setStatus("Sending\u2026");
          try {
            const response = await fetch("/api/_site/contact", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: String(fd.get("name") ?? ""),
                email: String(fd.get("email") ?? ""),
                message: String(fd.get("message") ?? ""),
                path: window.location.pathname,
              }),
            });
            const result = (await response.json().catch(() => ({}))) as {
              status?: string;
              detail?: string;
            };
            if (response.ok && (result.status === "stored" || result.status === "sent")) {
              setStatus(
                "Your message was sent. The owner will reply to the email address you gave.",
              );
            } else {
              setStatus(result.detail ?? "Your message could not be sent. Please try again.");
            }
          } catch {
            setStatus("Your message could not be sent. Please try again.");
          }
        }}
      >
        <div className="operands">
          <label className="field">
            <span>Your name</span>
            <input data-tool-input="name" name="name" type="text" autoComplete="name" />
          </label>
          <label className="field">
            <span>Email address</span>
            <input data-tool-input="email" type="email" name="email" />
          </label>
          <label className="field">
            <span>Your message</span>
            <textarea data-tool-input="message"
              name="message"
              placeholder="What you were doing, what you expected, and the numbers you entered."
            ></textarea>
          </label>
        </div>
        <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>
          Send message
        </button>
        <p data-shipsite-status role="status" aria-live="polite"></p>
      </form>
    </>
  );
}

/* ── Styles for both surfaces ─────────────────────────────────── */

const toolStyles = `
  .bench { background: var(--surface); border-radius: 18px; padding: 18px 20px; margin-bottom: 24px; }
  .bench-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start; }
  .form-col { display: grid; gap: 10px; align-content: start; }
  .pair2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: end; }
  .pair2.tight { grid-template-columns: 1fr 1fr; gap: 8px; align-items: start; }
  .operands { display: grid; gap: 12px; }
  .field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .field span { font-size: 13px; font-weight: 600; color: var(--text-muted); }
  .field input, .field textarea, .field select { width: 100%; padding: 9px 11px; border: 1.5px solid var(--surface-deep); border-radius: 8px; font-size: 15px; background: var(--background); color: var(--text); }
  .field input:focus, .field textarea:focus, .field select:focus { outline: 2px solid var(--accent); outline-offset: 1px; border-color: var(--accent); }
  .field textarea { min-height: 110px; resize: vertical; }
  .select-wrap { position: relative; }
  .select-wrap select { width: 100%; padding: 9px 30px 9px 11px; border: 1.5px solid var(--surface-deep); border-radius: 8px; font-size: 14px; background: var(--background); color: var(--text); appearance: none; -webkit-appearance: none; text-overflow: ellipsis; }
  .select-wrap::after { content: "▾"; position: absolute; right: 11px; top: 50%; transform: translateY(-50%); pointer-events: none; color: var(--text-muted); font-size: 12px; }
  .field span.activity-caption { font-size: 13px; font-weight: 400; color: var(--text-muted); line-height: 1.45; }
  .seg { display: inline-flex; border: 1.5px solid var(--surface-deep); border-radius: 10px; overflow: hidden; }
  .seg-item { position: relative; flex: 1; text-align: center; padding: 9px 14px; cursor: pointer; font-size: 14px; color: var(--text); background: var(--background); }
  .seg-item input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .seg-item:has(input:checked) { background: var(--accent-hover); color: #fff; font-weight: 600; }
  .seg-item:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: -2px; }
  .chip-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .chip { position: relative; display: inline-flex; align-items: center; padding: 7px 13px; border-radius: 20px; border: 1.5px solid var(--surface-deep); background: var(--background); cursor: pointer; font-size: 13px; color: var(--text); min-height: 36px; }
  .chip input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .chip:has(input:checked) { background: var(--accent-hover); border-color: var(--accent-hover); color: #fff; font-weight: 600; }
  .chip:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 1px; }
  .btn-primary { display: inline-block; padding: 11px 22px; background: var(--accent-press); color: #fff; border: none; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; text-decoration: none; min-height: 44px; text-align: center; }
  .btn-primary:hover, .btn-primary:focus-visible { background: var(--accent-press); color: #fff; }
  .btn-primary:active { background: var(--accent-hover); }
  .calc-btn { width: 100%; }
  .form-error { color: var(--danger-text, #8a1c1c); font-size: 14px; font-weight: 600; margin: 0; }
  .privacy-note { font-size: 13px; line-height: 1.5; color: var(--text-muted); margin: 0; }
  .sample-note { margin: 0; }
  .well { background: var(--surface-deep); border-radius: 14px; padding: 20px; min-height: 240px; display: flex; flex-direction: column; gap: 12px; }
  .well-hint { display: flex; flex-direction: column; gap: 8px; justify-content: center; flex: 1; }
  .answer { display: flex; align-items: baseline; gap: 16px; }
  .answer-side { flex: 1; min-width: 0; }
  .answer-unit { font-size: 15px; color: var(--text-muted); font-weight: 400; }
  .t-figure { font-family: var(--heading); font-size: 34px; font-weight: 700; line-height: 1.1; }
  .t-figure-sm { font-size: 22px; }
  .t-sub { font-family: var(--heading); font-size: 16px; font-weight: 600; color: var(--text-muted); margin-bottom: 2px; }
  .t-small { font-size: 13px; line-height: 1.55; }
  .hint { font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .weekly-line { margin: 0; }
  .formula-line { margin: 0; font-size: 13px; line-height: 1.55; color: var(--text-muted); }
  .goal-nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .goal-num { border: 1.5px solid var(--surface-deep); border-radius: 10px; padding: 8px 10px; background: var(--background); }
  .goal-num.is-on { border-color: var(--accent); border-width: 2px; background: var(--surface); }
  .goal-num-label { font-size: 12px; font-weight: 600; color: var(--text-muted); }
  .goal-num-value { font-family: var(--heading); font-size: 17px; font-weight: 700; }
  .goal-tag { font-size: 11px; font-weight: 700; color: var(--accent-press); }
  .macro-block { display: grid; gap: 6px; }
  .macro-pct { display: flex; gap: 10px; flex-wrap: wrap; }
  .macro-pct label { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--text-muted); }
  .macro-pct input { width: 52px; padding: 4px 6px; border: 1.5px solid var(--surface-deep); border-radius: 6px; font-size: 13px; background: var(--background); color: var(--text); }
  .split-bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; }
  .split-legend { display: flex; gap: 14px; font-size: 13px; color: var(--text-muted); flex-wrap: wrap; }
  .warn-line { margin: 0; font-size: 13px; line-height: 1.55; font-weight: 600; color: var(--danger-text, #8a1c1c); background: var(--background); border-left: 3px solid var(--danger-text, #8a1c1c); padding: 8px 10px; border-radius: 6px; }
  .working { border-top: 1px solid var(--surface-deep); padding-top: 10px; }
  .working summary { cursor: pointer; font-size: 13px; font-weight: 600; color: var(--text-muted); }
  .working-body { display: grid; gap: 10px; padding-top: 8px; }
  .working-steps { margin: 0; font-variant-numeric: tabular-nums; }
  .working-body p { margin: 0; }
  .tier-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .tier-table th, .tier-table td { padding: 5px 8px; text-align: left; border-bottom: 1px solid var(--surface-deep); }
  .tier-table thead th { border-bottom: 2px solid var(--surface-deep); font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  .tier-table tbody tr:nth-child(even) { background: var(--background); }
  .tier-table tbody tr.is-current { font-weight: 700; background: var(--surface); }
  .bmr-bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; }
  .bmr-seg-0 { background: var(--accent); }
  .bmr-seg-1 { background: var(--secondary); }
  .bmr-seg-2 { background: var(--text-muted); opacity: 0.45; }
  .foot-note { font-size: 13px; color: var(--text-muted); margin: 10px 0 0; }
  @media (max-width: 860px) {
    .bench { padding: 14px 14px; }
    .bench-grid { grid-template-columns: 1fr; }
    .pair2 { grid-template-columns: 1fr; }
    .form-col { gap: 8px; }
    .calc-btn { width: 100%; }
    .t-figure { font-size: 28px; }
  }
  @media (max-width: 420px) {
    .goal-chips .chip { flex: 1 1 100%; justify-content: center; }
  }
`;
