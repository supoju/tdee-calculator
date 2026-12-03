"use client";

import { useState, useMemo } from "react";
import type { NativeRouteProps } from "./registry";
import { ContentSections, renderMarkdown } from "./content-sections";

/* ── TDEE calculator ─────────────────────────────────────────────── */

type Sex = "male" | "female";
type Goal = "lose" | "maintain" | "gain";

const ACTIVITIES = [
  { id: "sedentary", label: "Sedentary (desk job)", mult: 1.2 },
  { id: "light", label: "Lightly active (1–3 days/wk)", mult: 1.375 },
  { id: "moderate", label: "Moderately active (3–5 days/wk)", mult: 1.55 },
  { id: "active", label: "Very active (6–7 days/wk)", mult: 1.725 },
  { id: "extra", label: "Extra active (physical job)", mult: 1.9 },
] as const;

const GOALS: { id: Goal; label: string; delta: number }[] = [
  { id: "lose", label: "Lose weight", delta: -500 },
  { id: "maintain", label: "Hold weight", delta: 0 },
  { id: "gain", label: "Add weight", delta: 500 },
];

function tdeeCalc(
  sex: Sex,
  age: number,
  heightCm: number,
  weightKg: number,
  bodyFatPct: number | null,
  activityMult: number,
  goalDelta: number,
) {
  let bmr: number;
  if (bodyFatPct != null && bodyFatPct > 0 && bodyFatPct < 80) {
    const leanKg = weightKg * (1 - bodyFatPct / 100);
    bmr = 370 + 21.6 * leanKg;
  } else {
    const s = sex === "male" ? 5 : -161;
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + s;
  }
  const tdee = bmr * activityMult;
  const target = Math.max(1200, tdee + goalDelta);
  const proteinG = Math.round((target * 0.3) / 4);
  const carbsG = Math.round((target * 0.4) / 4);
  const fatG = Math.round((target * 0.3) / 9);
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    target: Math.round(target),
    protein: proteinG,
    carbs: carbsG,
    fat: fatG,
  };
}

function TdeeTool() {
  const [sex, setSex] = useState<Sex>("male");
  const [age, setAge] = useState(30);
  const [useMetric, setUseMetric] = useState(false);
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(10);
  const [heightCmInput, setHeightCmInput] = useState(178);
  const [weightLbs, setWeightLbs] = useState(180);
  const [weightKgInput, setWeightKgInput] = useState(82);
  const [activityId, setActivityId] = useState<string>("light");
  const [goal, setGoal] = useState<Goal>("maintain");
  const [showBodyFat, setShowBodyFat] = useState(false);
  const [bodyFat, setBodyFat] = useState("");
  const [calculated, setCalculated] = useState(false);

  const heightCm = useMetric ? heightCmInput : (heightFt * 12 + heightIn) * 2.54;
  const weightKg = useMetric ? weightKgInput : weightLbs * 0.45359237;
  const activity = ACTIVITIES.find((a) => a.id === activityId) ?? ACTIVITIES[1];
  const goalDef = GOALS.find((g) => g.id === goal) ?? GOALS[1];
  const bfPct = showBodyFat && bodyFat ? parseFloat(bodyFat) : null;

  const result = useMemo(
    () => tdeeCalc(sex, age, heightCm, weightKg, bfPct, activity.mult, goalDef.delta),
    [sex, age, heightCm, weightKg, bfPct, activity.mult, goalDef.delta],
  );

  return (
    <div className="bench">
      <div className="bench-grid">
        <div>
          <div className="operands">
            <div className="seg" role="radiogroup" aria-label="Sex">
              <button
                type="button"
                role="radio"
                aria-checked={sex === "male"}
                className={sex === "male" ? "is-on" : ""}
                onClick={() => setSex("male")}
              >
                Male
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={sex === "female"}
                className={sex === "female" ? "is-on" : ""}
                onClick={() => setSex("female")}
              >
                Female
              </button>
            </div>

            <label className="field">
              <span>Age (years)</span>
              <input
                type="number"
                value={age}
                min={10}
                max={100}
                onChange={(e) => setAge(Number(e.target.value) || 30)}
              />
            </label>

            {useMetric ? (
              <label className="field">
                <span>Height (cm)</span>
                <input
                  type="number"
                  value={heightCmInput}
                  min={100}
                  max={250}
                  onChange={(e) => setHeightCmInput(Number(e.target.value) || 178)}
                />
              </label>
            ) : (
              <div className="field" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <label>
                  <span>Height (ft)</span>
                  <input
                    type="number"
                    value={heightFt}
                    min={3}
                    max={7}
                    onChange={(e) => setHeightFt(Number(e.target.value) || 5)}
                  />
                </label>
                <label>
                  <span>(in)</span>
                  <input
                    type="number"
                    value={heightIn}
                    min={0}
                    max={11}
                    onChange={(e) => setHeightIn(Number(e.target.value) || 0)}
                  />
                </label>
              </div>
            )}

            {useMetric ? (
              <label className="field">
                <span>Weight (kg)</span>
                <input
                  type="number"
                  value={weightKgInput}
                  min={30}
                  max={300}
                  onChange={(e) => setWeightKgInput(Number(e.target.value) || 82)}
                />
              </label>
            ) : (
              <label className="field">
                <span>Weight (lb)</span>
                <input
                  type="number"
                  value={weightLbs}
                  min={60}
                  max={600}
                  onChange={(e) => setWeightLbs(Number(e.target.value) || 180)}
                />
              </label>
            )}

            <div className="field">
              <span className="t-small" style={{ display: "block", marginBottom: 4 }}>
                Units
              </span>
              <button
                type="button"
                className="chip"
                style={{ marginRight: 6 }}
                aria-pressed={!useMetric}
                onClick={() => setUseMetric(false)}
              >
                Imperial
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={useMetric}
                onClick={() => setUseMetric(true)}
              >
                Metric
              </button>
            </div>

            <label className="field">
              <span>Activity level</span>
              <div className="select-wrap">
                <select
                  value={activityId}
                  onChange={(e) => setActivityId(e.target.value)}
                >
                  {ACTIVITIES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          <div className="goal-row" role="radiogroup" aria-label="Goal">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={goal === g.id}
                className={`chip${goal === g.id ? " is-on" : ""}`}
                onClick={() => setGoal(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="more-toggle"
              aria-expanded={showBodyFat}
              onClick={() => setShowBodyFat(!showBodyFat)}
            >
              {showBodyFat ? "▾" : "▸"} Body fat % (optional)
            </button>
            {showBodyFat ? (
              <div className="more-body">
                <label className="field" style={{ maxWidth: 160 }}>
                  <span>Body fat (%)</span>
                  <input
                    type="number"
                    value={bodyFat}
                    min={3}
                    max={70}
                    placeholder="e.g. 20"
                    onChange={(e) => setBodyFat(e.target.value)}
                  />
                </label>
                <p className="hint">
                  With body fat, the calculator uses the Katch-McArdle formula instead of
                  Mifflin-St Jeor.
                </p>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: 16 }}
            onClick={() => setCalculated(true)}
          >
            Calculate
          </button>
        </div>

        <div className="well" id="results">
          {calculated ? (
            <>
              <div className="answer">
                <div className="answer-side">
                  <div className="t-sub">Daily target</div>
                  <div className="t-figure">{result.target.toLocaleString()} <span className="answer-unit">kcal</span></div>
                </div>
              </div>
              <div className="answer-row">
                <div className="answer-side">
                  <div className="t-sub">BMR</div>
                  <div className="t-figure">{result.bmr.toLocaleString()} <span className="answer-unit">kcal</span></div>
                </div>
                <div className="answer-side">
                  <div className="t-sub">TDEE</div>
                  <div className="t-figure">{result.tdee.toLocaleString()} <span className="answer-unit">kcal</span></div>
                </div>
              </div>
              <div className="split-bar" aria-hidden="true">
                <div style={{ flex: 3, background: "var(--accent)" }} />
                <div style={{ flex: 4, background: "var(--secondary)" }} />
                <div style={{ flex: 3, background: "var(--surface-deep)" }} />
              </div>
              <div className="split-legend">
                <span><strong>Protein</strong> {result.protein}g</span>
                <span><strong>Carbs</strong> {result.carbs}g</span>
                <span><strong>Fat</strong> {result.fat}g</span>
              </div>
            </>
          ) : (
            <>
              <div className="well-hint">
                <p className="t-sub" style={{ margin: 0 }}>Your numbers appear here</p>
                <p className="hint" style={{ margin: 0 }}>
                  Fill in your details and press Calculate.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
      <p className="foot-note">
        Mifflin-St Jeor equation (1990); Katch-McArdle when body fat is given. Results are
        estimates — see <a href="/methodology/">how we calculate</a>.
      </p>
    </div>
  );
}

/* ── Home page ───────────────────────────────────────────────────── */

export function HomeNative({ content }: NativeRouteProps) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: homeStyles }} />
      <main>
        <header className="hero-row">
          <div>
            <h1 className="hero-title t-display">{content.h1}</h1>
            <p className="lede">{renderMarkdown(content.heroText ?? "")}</p>
            <div className="hero-links">
              <a className="btn-primary" href="#tool">Open the calculator</a>
            </div>
          </div>
          <figure className="hero-figure">
            <img
              src="/images/feet-scale.png"
              alt="A bathroom scale and measuring tape on a wooden floor"
              width={1200}
              height={900}
            />
          </figure>
        </header>
        <div id="tool">
          <TdeeTool />
        </div>
        <ContentSections content={content} closingCta={{ label: "Open the calculator", href: "#tool" }} />
      </main>
    </>
  );
}

/* ── Pricing page ────────────────────────────────────────────────── */

export function PricingNative({ content }: NativeRouteProps) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: homeStyles }} />
      <main>
        <header className="hero-row">
          <div>
            <h1 className="hero-title t-display">{content.h1}</h1>
            <p className="lede">{renderMarkdown(content.heroText ?? "")}</p>
            <div className="hero-links">
              <a className="btn-primary" href="/#tool">Use the calculator</a>
            </div>
          </div>
        </header>
        <ContentSections content={content} closingCta={{ label: "Use the calculator", href: "/#tool" }} />
      </main>
    </>
  );
}

/* ── Generic interior page ───────────────────────────────────────── */

export function InteriorNative({ content }: NativeRouteProps) {
  return <ContentSections content={content} />;
}

/* ── Contact page (interior + form) ──────────────────────────────── */

export function ContactNative({ content }: NativeRouteProps) {
  return (
    <>
      <ContentSections content={content} />
      <section id="contact-form">
        <h2 className="t-h2">Send a message</h2>
        <form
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
            setStatus("Sending…");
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
              const result = (await response.json().catch(() => ({}))) as { status?: string; detail?: string };
              if (response.ok && (result.status === "stored" || result.status === "sent")) {
                setStatus("Your message was stored. The owner will reply to the email address you gave.");
              } else {
                setStatus(result.detail ?? "Your message could not be stored. Please try again.");
              }
            } catch {
              setStatus("Your message could not be stored. Please try again.");
            }
          }}
        >
          <div className="operands">
            <label className="field">
              <span>Name</span>
              <input name="name" type="text" autoComplete="name" />
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" name="email"></input>
            </label>
            <label className="field">
              <span>Message</span>
              <textarea name="message"></textarea>
            </label>
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>
            Send message
          </button>
          <p data-shipsite-status role="status" aria-live="polite"></p>
        </form>
      </section>
    </>
  );
}

/* ── Shared styles for native pages ──────────────────────────────── */

const homeStyles = `
  .hero-row { display: grid; grid-template-columns: 7fr 5fr; gap: 48px; align-items: center; padding: 48px 0 32px; }
  .hero-title { font-family: var(--heading); font-size: clamp(32px, 5vw, 52px); line-height: 1.05; margin: 0 0 16px; letter-spacing: -0.015em; }
  .hero-links { margin-top: 20px; display: flex; gap: 12px; flex-wrap: wrap; }
  .hero-figure img { width: 100%; height: auto; border-radius: 14px; }
  .lede { font-size: 18px; line-height: 1.55; color: var(--text-muted); max-width: 46em; }
  .bench { background: var(--surface); border-radius: 18px; padding: 28px; margin-bottom: 32px; }
  .bench-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
  .operands { display: grid; gap: 12px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field span { font-size: 13px; font-weight: 600; color: var(--text-muted); }
  .field input, .field textarea, .field select { padding: 10px 12px; border: 1.5px solid var(--surface-deep); border-radius: 8px; font-size: 15px; background: var(--background); color: var(--text); }
  .field input:focus, .field textarea:focus, .field select:focus { outline: 2px solid var(--accent); outline-offset: 1px; border-color: var(--accent); }
  .field textarea { min-height: 120px; resize: vertical; }
  .select-wrap select { width: 100%; padding: 10px 12px; border: 1.5px solid var(--surface-deep); border-radius: 8px; font-size: 15px; background: var(--background); color: var(--text); }
  .seg { display: inline-flex; border: 1.5px solid var(--surface-deep); border-radius: 10px; overflow: hidden; }
  .seg button { padding: 8px 16px; border: none; background: var(--background); cursor: pointer; font-size: 14px; color: var(--text); }
  .seg button.is-on { background: var(--accent-hover); color: #fff; font-weight: 600; }
  .goal-row { display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap; }
  .chip { padding: 6px 14px; border-radius: 20px; border: 1.5px solid var(--surface-deep); background: var(--background); cursor: pointer; font-size: 13px; color: var(--text); min-height: 32px; }
  .chip.is-on, .chip[aria-pressed="true"] { background: var(--accent-hover); border-color: var(--accent-hover); color: #fff; font-weight: 600; }
  .more-toggle { background: none; border: none; cursor: pointer; font-size: 14px; color: var(--text-muted); padding: 4px 0; }
  .more-body { padding: 8px 0; display: grid; gap: 8px; }
  .btn-primary, .hero-links .btn-primary { display: inline-block; padding: 12px 24px; background: var(--accent-press); color: #fff; border: none; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; text-decoration: none; min-height: 44px; text-align: center; }
  .btn-primary:hover, .hero-links .btn-primary:hover { background: var(--accent-press); color: #fff; }
  .btn-secondary { display: inline-block; padding: 10px 20px; background: var(--background); color: var(--text); border: 1.5px solid var(--surface-deep); border-radius: 10px; font-size: 14px; cursor: pointer; text-decoration: none; min-height: 40px; text-align: center; }
  .well { background: var(--surface-deep); border-radius: 14px; padding: 24px; min-height: 260px; display: flex; flex-direction: column; gap: 16px; }
  .well-hint { display: flex; flex-direction: column; gap: 8px; justify-content: center; flex: 1; }
  .answer { display: flex; align-items: baseline; gap: 12px; }
  .answer-row { display: flex; gap: 24px; }
  .answer-side { flex: 1; }
  .answer-unit { font-size: 15px; color: var(--text-muted); font-weight: 400; }
  .t-figure { font-family: var(--heading); font-size: 32px; font-weight: 700; line-height: 1.1; }
  .t-sub { font-family: var(--heading); font-size: 17px; font-weight: 600; color: var(--text-muted); margin-bottom: 2px; }
  .t-display { font-family: var(--heading); }
  .t-h2 { font-family: var(--heading); font-size: 26px; font-weight: 700; margin: 48px 0 16px; }
  .t-body { font-size: 16px; line-height: 1.65; max-width: 42em; margin-bottom: 16px; }
  .t-small { font-size: 13px; }
  .hint { font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .foot-note { font-size: 13px; color: var(--text-muted); margin-top: 16px; }
  .split-bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; margin-top: 12px; }
  .split-legend { display: flex; gap: 16px; font-size: 13px; color: var(--text-muted); margin-top: 6px; flex-wrap: wrap; }
  .pair { display: grid; gap: 12px; margin-bottom: 24px; }
  .pair dt { font-weight: 700; font-family: var(--heading); font-size: 16px; }
  .pair dd { margin: 2px 0 0; font-size: 15px; line-height: 1.55; color: var(--text-muted); }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
  th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--surface-deep); }
  th { background: var(--surface); font-family: var(--heading); font-weight: 600; }
  thead th { border-bottom: 2px solid var(--surface-deep); }
  dl.faq { display: grid; gap: 24px; margin-bottom: 24px; }
  dl.faq dt { font-family: var(--heading); font-weight: 700; font-size: 17px; margin-bottom: 4px; }
  dl.faq dd { margin: 0; font-size: 15px; line-height: 1.6; color: var(--text-muted); }
  .closing { display: flex; gap: 12px; flex-wrap: wrap; padding: 32px 0; }
  section { margin-bottom: 24px; }
  @media (max-width: 768px) {
    .hero-row { grid-template-columns: 1fr; gap: 24px; }
    .bench-grid { grid-template-columns: 1fr; }
    .answer-row { flex-direction: column; gap: 12px; }
    .t-figure { font-size: 28px; }
    .t-h2 { font-size: 22px; margin: 32px 0 12px; }
  }
`;
