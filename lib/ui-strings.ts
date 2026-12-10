// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skip: "Skip to content", menu: "Menu", navigation: "Main navigation", footerNavigation: "Footer navigation",
  calculator: "Calculator", result: "Calculation results", units: "Units", imperial: "US units", metric: "Metric units",
  age: "Age", sex: "Sex coefficient", male: "Male", female: "Female", weightKg: "Weight (kg)", weightLb: "Weight (lb)",
  heightCm: "Height (cm)", feet: "Height (ft)", inches: "Height (in)", fat: "Body fat (%)", activity: "Activity level",
  sedentary: "Sedentary", lightly: "Lightly active", moderately: "Moderately active", very: "Very active", extra: "Extra active",
  calculate: "Calculate", missing: "Calculate · add {field}", private: "Your inputs stay in your browser.",
  energyRequired: "{field}: enter a value.", energyNumber: "{field}: enter a valid number.",
  energyRange: "{field}: enter a value from {min} to {max}.",
  maintenance: "Maintenance calories", calories: "kcal/day", resting: "Resting calories (BMR)", leanMass: "Lean body mass",
  working: "Show the calculation", rounded: "The calculation uses full precision. Displayed values are rounded.",
  compare: "Compare activity levels", multiplier: "Factor", chosen: "your pick",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

export const contactStrings = {
  email: 'Reply email',
  message: 'Message',
  send: 'Send message',
  sending: 'Sending message…',
  sent: 'Your message was saved and sent to the site owner.',
  empty: 'Enter a message before sending.',
  failed: 'Your message could not be saved. Your text is still here; please try again.',
  rateLimit: 'Too many messages from this connection. Please try again later.',
};
