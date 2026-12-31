/** Oral, single-ingredient references. Numbers are mg of ingredient per reference
 * amount. Keep published ranges intact. These references describe journal usage. */
export const sps =
  "https://www.sps.nhs.uk/articles/oral-benzodiazepines-and-choosing-equivalent-doses/";
export const hse =
  "https://assets.hse.ie/media/documents/MMP_Guidance_on_appropriate_prescribing_and_deprescribing_of_BZRA_for_anxiety__oHMEpT5.pdf#page=41";
const atc = "https://atcddd.fhi.no/atc_ddd_index/?code=";
type Amounts = Record<string, number | readonly [number, number]>;
export const routeCountingNote =
  "Nasal and swallowed entries use the same oral reference for journal totals. This score does not estimate nasal potency or when another dose is safe.";

function ddd(group: string, amounts: Amounts) {
  return { unit: "oral DDD units", reference: 1, source: atc + group, amounts };
}

export const references = {
  benzodiazepine: {
    unit: "mg diazepam reference",
    reference: 5,
    source: sps,
    amounts: {
      diazepam: 5,
      alprazolam: 0.25,
      chlordiazepoxide: 12.5,
      clobazam: 10,
      clonazepam: 0.25,
      lorazepam: 0.5,
      nitrazepam: 5,
      oxazepam: 10,
      temazepam: 10,
      flurazepam: [7.5, 15],
      loprazolam: [0.5, 1],
      lormetazepam: [0.5, 1],
      bromazepam: [2.5, 3], // HSE, Table 7 (oral).
      triazolam: 0.25, // Same table, per 5 mg oral diazepam.
    } as Amounts,
  },
  opioid: ddd("N02AA", { morphine: 100, hydromorphone: 20, oxycodone: 75 }),
  antidepressant: ddd("N06AB", {
    fluoxetine: 20,
    citalopram: 20,
    paroxetine: 20,
    sertraline: 50,
    fluvoxamine: 100,
    escitalopram: 10,
  }),
  antipsychotic: ddd("N05AH", {
    quetiapine: 400,
    clozapine: 300,
    olanzapine: 10,
  }),
  stimulant: ddd("N06BA", { methylphenidate: 30, dexamfetamine: 15 }),
  "sleep-aid": ddd("N05CF", { zolpidem: 10, zopiclone: 7.5 }),
  "mood-stabilizer": ddd("N03AX", { lamotrigine: 300 }),
  anticonvulsant: ddd("N03AX", {
    lamotrigine: 300,
    levetiracetam: 1500,
    topiramate: 300,
  }),
  "pain-relief": ddd("N02BE", { paracetamol: 3000 }),
  "anti-inflammatory": ddd("M01AE", {
    ibuprofen: 1200,
    naproxen: 500,
    ketoprofen: 150,
  }),
  allergy: ddd("R06AE", { cetirizine: 10, levocetirizine: 5 }),
  digestive: ddd("A02BC", {
    omeprazole: 20,
    pantoprazole: 40,
    lansoprazole: 30,
    esomeprazole: 30,
  }),
};
export type ComparisonGroup = keyof typeof references;
export const groups = Object.keys(references) as ComparisonGroup[];
export const isComparisonGroup = (key: string): key is ComparisonGroup =>
  Object.hasOwn(references, key);
const aliases: Record<string, string> = {
  bromazepan: "bromazepam", // Historical spelling found in saved single-ingredient records.
  morphium: "morphine",
  methylphenidat: "methylphenidate",
  quetiapin: "quetiapine",
  olanzapin: "olanzapine",
  sertralin: "sertraline",
  fluoxetin: "fluoxetine",
  lamotrigin: "lamotrigine",
  acetaminophen: "paracetamol",
};
export function ingredientKey(value?: string) {
  const key = value?.trim().toLowerCase() ?? "";
  return Object.hasOwn(aliases, key) ? aliases[key] : key;
}
