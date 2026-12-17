import { nameKey, type Substance } from "./library";

/** Product names are lookup keys only. A salt, formulation or brand is never a dose conversion. */
type Profile = {
  name: string;
  aliases: string[];
  products: string[];
  subcategory: string;
  description: string;
  notes: string;
  source: string;
  severity: Substance["severity"];
  baseUnit: string;
};
const basg = (document: string) =>
  "https://medikamente.basg.gv.at/documents/" + document + ".pdf";
const medline = (id: string) =>
  "https://medlineplus.gov/druginfo/meds/" + id + ".html";
function profile(
  name: string,
  aliases: string[],
  products: string[],
  subcategory: string,
  description: string,
  notes: string,
  source: string,
  severity: Substance["severity"] = null,
  baseUnit = "mg",
): Profile {
  return {
    name,
    aliases,
    products,
    subcategory,
    description,
    notes,
    source,
    severity,
    baseUnit,
  };
}
const profiles = [
  profile(
    "Methylphenidate",
    ["Methylphenidat"],
    ["Ritalin"],
    "CNS stimulant",
    "A stimulant used in the treatment of ADHD.",
    "Check the release type on the pack. Immediate- and extended-release products have different instructions.",
    basg("1-22028__DOTC_FACH_INFO"),
  ),
  profile(
    "Quetiapine",
    ["Quetiapin"],
    ["Quetialan", "Seroquel"],
    "Atypical antipsychotic",
    "An antipsychotic used for schizophrenia and bipolar disorder.",
    "Immediate- and extended-release tablets are available. The release type belongs to the individual medication.",
    medline("a698019"),
  ),
  profile(
    "Prothipendyl",
    [],
    ["Dominal", "Dominal Forte"],
    "Sedating neuroleptic",
    "The active substance in Dominal forte, used in Austria for severe difficulty falling asleep and for agitation.",
    "The Austrian product information describes low blood pressure and effects on heart rhythm.",
    basg("10557__DOTC_FACH_INFO"),
    "Warning",
  ),
  profile(
    "Morphine",
    ["Morphin"],
    ["Compensan", "Compensan retard"],
    "Opioid",
    "An opioid found in several formulations, including prolonged-release tablets.",
    "Compensan retard carries a warning about potentially life-threatening respiratory depression when combined with alcohol.",
    basg("1-25187__DOTC_GEBR_INFO"),
    "Serious warning",
  ),
  profile(
    "Tramadol",
    [],
    ["Tramal", "Tramal retard"],
    "Opioid analgesic",
    "An opioid used to treat pain. Products can differ in how quickly they release the medicine.",
    "The product information warns about breathing problems, dependence and interactions with some antidepressants.",
    basg("1-21219__DMTC_GEBR_INFO_BF"),
    "Warning",
  ),
  profile(
    "Levomethadone",
    ["Levomethadon"],
    ["Levo-Methasan", "Levomethasan"],
    "Opioid substitution medicine",
    "An opioid used in substitution treatment. The concentration is specific to the product.",
    "The leaflet warns that combining it with benzodiazepines can cause profound sedation and breathing problems.",
    basg("135968__DOTC_GEBR_INFO"),
    "Serious warning",
  ),
  profile(
    "Diazepam",
    [],
    ["Valium"],
    "Benzodiazepine",
    "Used for anxiety, muscle spasms and certain seizure disorders.",
    "Dependence and withdrawal can occur. Opioids can increase the risk of serious breathing problems.",
    medline("a682047"),
    "Serious warning",
  ),
  profile(
    "Alprazolam",
    [],
    ["Xanax"],
    "Benzodiazepine",
    "A benzodiazepine used for anxiety and panic disorder.",
    "The medication guide describes dependence, withdrawal and the danger of combining it with opioids.",
    medline("a684001"),
    "Serious warning",
  ),
  profile(
    "Bromazepam",
    [],
    ["Lexotanil"],
    "Benzodiazepine",
    "An anxiety medicine in the benzodiazepine family.",
    "The product information describes dependence and additional sedation and breathing risks with opioids.",
    basg("16224__DOTC_FACH_INFO"),
    "Warning",
  ),
  profile(
    "Hydroxyzine",
    ["Hydroxyzin"],
    ["Atarax"],
    "Sedating antihistamine",
    "Used for itching and, in some settings, symptoms of anxiety.",
    "The leaflet includes heart rhythm precautions. Check the warnings for the specific product.",
    basg("16161__DOTC_FACH_INFO"),
    "Precaution",
  ),
  profile(
    "Desloratadine",
    ["Desloratadin"],
    ["Aerius"],
    "Antihistamine",
    "Used to relieve symptoms of allergic rhinitis and hives.",
    "The strength and measuring unit differ between tablets and oral solution.",
    "https://www.ema.europa.eu/en/medicines/human/EPAR/aerius",
  ),
  profile(
    "Levothyroxine",
    ["Levothyroxin", "L-Thyroxin"],
    ["Euthyrox"],
    "Thyroid hormone",
    "A synthetic thyroid hormone used as replacement treatment for hypothyroidism.",
    "Euthyrox strengths are labeled in micrograms. This library unit does not change medication strengths or intake totals.",
    basg("1-27184__DOTC_FACH_INFO"),
    null,
    "µg",
  ),
  profile(
    "Sildenafil",
    [],
    ["Viagra"],
    "PDE5 inhibitor",
    "The active ingredient in Viagra, used for erectile dysfunction.",
    "Nitrates and riociguat are contraindicated because blood pressure can fall dangerously.",
    "https://www.ema.europa.eu/en/medicines/human/EPAR/viagra",
    "Contraindication",
  ),
  profile(
    "Tadalafil",
    [],
    ["Cialis"],
    "PDE5 inhibitor",
    "Used for erectile dysfunction and, in some products, urinary symptoms of an enlarged prostate.",
    "Taking tadalafil with nitrates can cause a dangerous fall in blood pressure.",
    medline("a604008"),
    "Contraindication",
  ),
  profile(
    "Testosterone",
    ["Testosteron"],
    ["Testavan"],
    "Androgen",
    "Testavan is a topical testosterone replacement product.",
    "Gel can transfer to another person through skin contact. The product leaflet explains how to prevent transfer.",
    basg("138290__DOTC_GEBR_INFO"),
    "Precaution",
  ),
  profile(
    "Venlafaxine",
    ["Venlafaxin"],
    ["Effexor"],
    "SNRI antidepressant",
    "An antidepressant used for depression and several anxiety disorders.",
    "Abrupt discontinuation can cause withdrawal symptoms. Formulations include extended-release products.",
    medline("a694020"),
    "Warning",
  ),
];
const ingredients = new Map(
  profiles.flatMap((p) =>
    [p.name, ...p.aliases].map((n) => [nameKey(n), p] as const),
  ),
);
const products = new Map(
  profiles.flatMap((p) => p.products.map((n) => [nameKey(n), p] as const)),
);
export const ingredientProfile = (name: string) =>
  ingredients.get(nameKey(name));
export function productProfile(name: string) {
  // Strip only a trailing strength. Unrecognized combinations must be reviewed manually.
  const key = nameKey(name)
    .replace(/\s*\d+(?:[.,]\d+)?\s*(?:mg|µg|μg|mcg|g)(?:\s*\/\s*ml)?$/u, "")
    .trim();
  return ingredients.get(key) ?? products.get(key);
}
