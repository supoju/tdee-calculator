// The calculator's arithmetic, shared by the bench UI (components/native/tdee-tool.tsx)
// and the acceptance gate (scripts/acceptance-tdee.mjs). Pure functions, no DOM.

export type Units = "imperial" | "metric";
export type Sex = "male" | "female";
export type Goal = "lose" | "hold" | "add";

export const ACTIVITY_TIERS: { value: string; factor: number; label: string; plain: string }[] = [
  { value: "1.2", factor: 1.2, label: "Sedentary \u00d71.2 \u2014 desk work, little structured exercise", plain: "desk work, little structured exercise" },
  { value: "1.375", factor: 1.375, label: "Lightly active \u00d71.375 \u2014 light activity 1 to 3 days a week", plain: "light activity 1 to 3 days a week" },
  { value: "1.55", factor: 1.55, label: "Moderately active \u00d71.55 \u2014 moderate training 3 to 5 days a week", plain: "moderate training 3 to 5 days a week" },
  { value: "1.725", factor: 1.725, label: "Very active \u00d71.725 \u2014 hard training 6 to 7 days a week", plain: "hard training 6 to 7 days a week" },
  { value: "1.9", factor: 1.9, label: "Extra active \u00d71.9 \u2014 physical job plus hard training", plain: "physical job plus hard training" },
];

export const GOALS: { id: Goal; label: string; delta: number; deltaLabel: string }[] = [
  { id: "lose", label: "Lose weight", delta: -500, deltaLabel: "\u2212500" },
  { id: "hold", label: "Hold weight", delta: 0, deltaLabel: "0" },
  { id: "add", label: "Add weight", delta: 500, deltaLabel: "+500" },
];

export const ERROR_STRINGS = {
  empty: "Please fill out the form correctly",
  range: "Enter a number above 0",
  invalid: "Check the numbers and try again",
};

export type TdeeInput = {
  units: Units;
  sex: Sex;
  age: string;
  weight: string;
  heightFeet: string;
  heightInches: string;
  heightCm: string;
  bodyFat: string;
  activity: string;
  goal: Goal;
};

export type TdeeResult = {
  ok: true;
  formula: "Mifflin-St Jeor" | "Katch-McArdle";
  formulaLine: string;
  tdeeLine: string;
  bmr: number;
  tdee: number;
  target: number;
  weekly: number;
  protein: number;
  carbs: number;
  fatGrams: number;
  weightKg: number;
  weightLb: number;
  heightCm: number;
  leanKg: number;
  fatMassKg: number;
  bodyFatPct: number;
  bodyFatEstimated: boolean;
  targets: Record<Goal, number>;
  factor: number;
  tierPlain: string;
  tiers: { value: string; factor: number; label: string; tdee: number }[];
  steps: string[];
  lowTarget: boolean;
  goalNote: string;
  whyFormula: string;
};

export type TdeeError = {
  ok: false;
  summary: string;
  fieldErrors: Record<string, string>;
};

export function fmt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function fmtNum(n: number): string {
  const r = Math.round(n * 10) / 10;
  return String(r);
}

function num(s: string): number | null {
  const t = (s ?? "").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export const LB_TO_KG = 0.45359237;
export const IN_TO_CM = 2.54;

export function tdeeCalc(input: TdeeInput): TdeeResult | TdeeError {
  const fieldErrors: Record<string, string> = {};
  const imperial = input.units === "imperial";

  const age = num(input.age);
  const weight = num(input.weight);
  const feet = num(input.heightFeet);
  const inches = num(input.heightInches);
  const cmRaw = num(input.heightCm);
  const bodyFat = num(input.bodyFat);

  const heightEmpty = imperial ? feet === null && inches === null : cmRaw === null;

  if (age === null || weight === null || heightEmpty) {
    return { ok: false, summary: ERROR_STRINGS.empty, fieldErrors };
  }
  if (age <= 0 || weight <= 0) {
    if (age <= 0) fieldErrors.age = ERROR_STRINGS.range;
    if (weight <= 0) fieldErrors.weight = ERROR_STRINGS.range;
    return { ok: false, summary: ERROR_STRINGS.invalid, fieldErrors };
  }
  const heightCm = imperial ? ((feet ?? 0) * 12 + (inches ?? 0)) * IN_TO_CM : (cmRaw ?? 0);
  if (heightCm <= 0) {
    if (imperial) {
      fieldErrors["height-feet"] = ERROR_STRINGS.range;
      fieldErrors["height-inches"] = ERROR_STRINGS.range;
    } else {
      fieldErrors["height-cm"] = ERROR_STRINGS.range;
    }
    return { ok: false, summary: ERROR_STRINGS.invalid, fieldErrors };
  }
  if (bodyFat !== null && (bodyFat <= 0 || bodyFat >= 100)) {
    fieldErrors["body-fat"] = ERROR_STRINGS.range;
    return { ok: false, summary: ERROR_STRINGS.invalid, fieldErrors };
  }

  const weightKg = imperial ? weight * LB_TO_KG : weight;
  const weightLb = imperial ? weight : weight / LB_TO_KG;
  const leanKg = bodyFat !== null ? weightKg * (1 - bodyFat / 100) : null;

  const formula: TdeeResult["formula"] = leanKg !== null ? "Katch-McArdle" : "Mifflin-St Jeor";
  const sexAdd = input.sex === "male" ? 5 : -161;
  const bmr =
    leanKg !== null
      ? 370 + 21.6 * leanKg
      : 10 * weightKg + 6.25 * heightCm - 5 * age + sexAdd;

  const tier = ACTIVITY_TIERS.find((t) => t.value === input.activity) ?? ACTIVITY_TIERS[1];
  const tdee = bmr * tier.factor;

  const targets: Record<Goal, number> = {
    lose: tdee - 500,
    hold: tdee,
    add: tdee + 500,
  };
  const target = targets[input.goal];

  const bmi = weightKg / Math.pow(heightCm / 100, 2);
  const estimated = 1.2 * bmi + 0.23 * age - 10.8 * (input.sex === "male" ? 1 : 0) - 5.4;
  const bodyFatPct = bodyFat !== null ? bodyFat : Math.min(60, Math.max(3, estimated));
  const fatMassKg = (weightKg * bodyFatPct) / 100;
  const leanMassKg = weightKg - fatMassKg;

  const sexTerm = input.sex === "male" ? "+ 5" : "\u2212 161";
  const formulaLine =
    leanKg !== null
      ? `370 + 21.6 \u00d7 ${fmtNum(leanKg)} = ${fmt(bmr)}`
      : `10 \u00d7 ${fmtNum(weightKg)} + 6.25 \u00d7 ${fmtNum(heightCm)} \u2212 5 \u00d7 ${fmtNum(age)} ${sexTerm} = ${fmt(bmr)}`;
  const tdeeLine = `${fmt(bmr)} \u00d7 ${tier.value} \u2248 ${fmt(tdee)}`;

  const steps: string[] = [];
  if (imperial) {
    steps.push(`${fmtNum(weight)} lb \u00d7 0.4536 = ${fmtNum(weightKg)} kg`);
    steps.push(`${fmtNum((feet ?? 0) * 12 + (inches ?? 0))} in = ${fmtNum(heightCm)} cm`);
  } else {
    steps.push(`${fmtNum(weight)} kg, ${fmtNum(heightCm)} cm`);
  }
  if (leanKg !== null) {
    steps.push(`${fmtNum(weightKg)} kg \u00d7 (1 \u2212 ${fmtNum(bodyFat ?? 0)}%) = ${fmtNum(leanKg)} kg lean body mass`);
  }
  steps.push(`${formulaLine} \u2014 BMR, ${fmt(bmr)} kcal a day at rest`);
  steps.push(`${tdeeLine} \u2014 maintenance on ${tier.plain}`);
  for (const g of GOALS) {
    const sign = g.delta < 0 ? "\u2212" : g.delta > 0 ? "+" : "+";
    steps.push(
      g.delta === 0
        ? `${fmt(tdee)} \u2248 ${fmt(targets[g.id])} kcal a day \u2014 hold weight`
        : `${fmt(tdee)} ${sign} ${fmt(Math.abs(g.delta))} \u2248 ${fmt(targets[g.id])} kcal a day \u2014 ${g.label.toLowerCase()}`,
    );
  }
  steps.push(`${fmt(target)} \u00d7 7 \u2248 ${fmt(target * 7)} kcal a week at this target`);
  steps.push(`${fmt(target * 0.075)} g protein, ${fmt(target * 0.1)} g carbs, ${fmt((target * 0.3) / 9)} g fat at 30/40/30`);

  return {
    ok: true,
    formula,
    formulaLine,
    tdeeLine,
    bmr,
    tdee,
    target,
    weekly: target * 7,
    protein: target * 0.075,
    carbs: target * 0.1,
    fatGrams: (target * 0.3) / 9,
    weightKg,
    weightLb,
    heightCm,
    leanKg: leanMassKg,
    fatMassKg,
    bodyFatPct,
    bodyFatEstimated: bodyFat === null,
    targets,
    factor: tier.factor,
    tierPlain: tier.plain,
    tiers: ACTIVITY_TIERS.map((t) => ({ value: t.value, factor: t.factor, label: t.label, tdee: bmr * t.factor })),
    steps,
    lowTarget: target < (input.sex === "male" ? 1500 : 1200),
    goalNote:
      "The \u2212500 / 0 / +500 targets shift the same maintenance figure; they are not another metabolic formula.",
    whyFormula:
      leanKg !== null
        ? `You typed ${fmtNum(bodyFat ?? 0)}% body fat, so the resting sum runs on lean body mass with Katch-McArdle. Without that percentage, Mifflin-St Jeor would run on total weight.`
        : `No body fat percentage typed, so the resting sum runs on total weight with Mifflin-St Jeor. Add one under More options and Katch-McArdle takes over on lean body mass.`,
  };
}
