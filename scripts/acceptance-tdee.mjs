// Acceptance gate for the frozen TDEE sample numbers (site memory 2026-12-03 and
// .shipsite/plan/tool-specs.json acceptance cases). It runs the site's own
// calculator maths (lib/tdee.ts) on the build's own inputs and prints the single
// SHIPSITE_ACCEPTANCE line the build check reads. No owner files involved.
import { tdeeCalc } from "../lib/tdee.ts";

const cases = [
  {
    id: "sample-a-imperial",
    input: {
      units: "imperial",
      sex: "male",
      age: "30",
      weight: "180",
      heightFeet: "5",
      heightInches: "10",
      heightCm: "",
      bodyFat: "",
      activity: "1.375",
      goal: "hold",
    },
    expect: {
      bmr_kcal: 1783,
      maintenance_kcal: 2451,
      lose_kcal: 1951,
      hold_kcal: 2451,
      gain_kcal: 2951,
      weekly_kcal: 17159,
      protein_g: 184,
    },
  },
  {
    id: "worked-example-metric",
    input: {
      units: "metric",
      sex: "male",
      age: "30",
      weight: "80",
      heightFeet: "",
      heightInches: "",
      heightCm: "180",
      bodyFat: "",
      activity: "1.55",
      goal: "hold",
    },
    expect: {
      bmr_kcal: 1780,
      maintenance_kcal: 2759,
      protein_g: 207,
      carbs_g: 276,
      fat_g: 92,
    },
  },
  {
    id: "katch-mcardle-switch",
    input: {
      units: "metric",
      sex: "male",
      age: "30",
      weight: "80",
      heightFeet: "",
      heightInches: "",
      heightCm: "180",
      bodyFat: "20",
      activity: "1.2",
      goal: "hold",
    },
    expect: {
      bmr_kcal: 1752,
      maintenance_kcal: 2103,
      lean_kg: 64,
    },
  },
  {
    id: "low-target-warning",
    input: {
      units: "imperial",
      sex: "female",
      age: "30",
      weight: "130",
      heightFeet: "5",
      heightInches: "4",
      heightCm: "",
      bodyFat: "",
      activity: "1.2",
      goal: "lose",
    },
    expect: {
      maintenance_kcal: 1554,
      lose_kcal: 1054,
    },
  },
];

const values = {};
const failures = [];

for (const c of cases) {
  const r = tdeeCalc(c.input);
  if (!r.ok) {
    failures.push(`${c.id}: calculator returned an error (${r.summary})`);
    continue;
  }
  const measured = {
    bmr_kcal: Math.round(r.bmr),
    maintenance_kcal: Math.round(r.tdee),
    lose_kcal: Math.round(r.targets.lose),
    hold_kcal: Math.round(r.targets.hold),
    gain_kcal: Math.round(r.targets.add),
    weekly_kcal: Math.round(r.weekly),
    protein_g: Math.round(r.protein),
    carbs_g: Math.round(r.carbs),
    fat_g: Math.round(r.fatGrams),
    lean_kg: Math.round(r.leanKg),
    target_kcal: Math.round(r.target),
  };
  for (const [key, want] of Object.entries(c.expect)) {
    const got = measured[key];
    values[`${c.id}.${key}`] = got;
    if (got !== want) failures.push(`${c.id}.${key}: expected ${want}, got ${got}`);
  }
}

if (failures.length > 0) {
  console.error("acceptance-tdee: FAILED");
  for (const f of failures) console.error("  " + f);
  console.log(
    `SHIPSITE_ACCEPTANCE ${JSON.stringify({ measured: true, pass: false, values })}`,
  );
  process.exit(1);
}

console.log(
  `SHIPSITE_ACCEPTANCE ${JSON.stringify({ measured: true, pass: true, values })}`,
);
