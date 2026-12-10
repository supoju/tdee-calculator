export const factors = [1.2, 1.375, 1.55, 1.725, 1.9] as const;
export const poundsToKg = 0.45359237;
export const inchesToCm = 2.54;

export function dailyEnergy(weightKg: number, heightCm: number, age: number, sexTerm: number, factor: number) {
  return energy([10 * weightKg, 6.25 * heightCm, -5 * age + sexTerm], factor);
}

export function leanEnergy(weightKg: number, bodyFat: number, factor: number) {
  const leanMass = weightKg * (1 - bodyFat / 100);
  return { ...energy([370, 21.6 * leanMass], factor), leanMass };
}

function energy(terms: number[], factor: number) {
  const bmr = terms.reduce((sum, term) => sum + term, 0);
  const maintenance = Math.round(bmr * factor);
  return { terms, bmr, factor, maintenance, activity: factors.map(value => ({ factor: value, calories: Math.round(bmr * value) })) };
}
