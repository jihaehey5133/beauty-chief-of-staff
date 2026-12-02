// The Sobaek watchlist: every organization from Jihae's outreach tracker plus the brands in the
// competitor landscape doc. These are NOT companies in the CRM: this is a separate list, used to
// fetch news about them and then tag and group it, so she can read up before a call.
//
// To add an organization, add a line here. Nothing else needs changing: the searches and the
// Watchlist page are both built from this list.

export const ORG_CATEGORIES = ["Competitor brand", "Retailer", "Med spa", "Dermatology", "Industry body"] as const;
export type OrgCategory = (typeof ORG_CATEGORIES)[number];

export type Priority = "High" | "Medium" | "Low";

export type Org = {
  id: string;
  name: string;
  category: OrgCategory;
  priority: Priority;
  why: string; // the "why them" note from the tracker, shown on the page before a call
  parent?: string; // who owns them
  aliases?: string[]; // other names used in headlines
  /** The name is also an everyday word, so only count it when beauty / clinic words are nearby. */
  context?: boolean;
  /** A hand-written Google News query, for when the name alone is too broad. */
  query?: string;
};

export const ORGS: Org[] = [
  // ---------- Competitor brands: the technical peers ----------
  {
    id: "nexmos",
    name: "Nexmos",
    category: "Competitor brand",
    priority: "High",
    why: "The only commercial aptamer cosmetic ingredient (Aptamin C, Korea). Closest technical peer and a possible scientific advisor.",
    aliases: ["Aptamin C"],
  },
  {
    id: "aptamer-group",
    name: "Aptamer Group",
    category: "Competitor brand",
    priority: "High",
    why: "Develops aptamers for consumer goods with Unilever; began human skin trials in 2025.",
    aliases: ["Aptamer Group plc"],
  },
  {
    id: "oneskin",
    name: "OneSkin",
    category: "Competitor brand",
    priority: "High",
    why: "Peptide-led biotech brand that built DTC trust with a vehicle-controlled study. The closest model for a science-first launch.",
  },
  {
    id: "plated",
    name: "( plated ) Skin Science",
    category: "Competitor brand",
    priority: "High",
    why: "Exosome brand sold through dermatologists and plastic surgeons; Mayo Clinic pedigree.",
    parent: "Rion Aesthetics",
    aliases: ["Rion Aesthetics", "plated Skin Science"],
    query: '"plated Skin Science" OR "Rion Aesthetics"',
  },
  {
    id: "pavise",
    name: "Pavise",
    category: "Competitor brand",
    priority: "High",
    why: "Biotech founder story (DiamondCore) sold direct and through med spas.",
    parent: "B.A.I. Biosciences",
    aliases: ["B.A.I. Biosciences", "DiamondCore"],
  },

  // ---------- Competitor brands: growth factors on the shelf ----------
  {
    id: "zo-skin-health",
    name: "ZO Skin Health",
    category: "Competitor brand",
    priority: "High",
    why: "Physician-dispensed growth-factor serum. Galderma is buying ZO for $1.5B.",
    parent: "Galderma",
    aliases: ["ZO Skin"],
    query: '"ZO Skin Health" OR (Galderma intitle:ZO)',
  },
  {
    id: "skinmedica",
    name: "SkinMedica",
    category: "Competitor brand",
    priority: "High",
    why: "Growth-factor leader in dermatology offices, sold next to fillers. TNS Advanced+ sets the price ceiling of the category.",
    parent: "Allergan Aesthetics",
    aliases: ["TNS Advanced"],
  },
  {
    id: "drunk-elephant",
    name: "Drunk Elephant",
    category: "Competitor brand",
    priority: "High",
    why: "Protini lists sh-Polypeptide-1, the protein form of FGF2. The closest mass-prestige comparator.",
    parent: "Shiseido",
    aliases: ["Protini"],
  },
  {
    id: "dear-klairs",
    name: "Dear, Klairs",
    category: "Competitor brand",
    priority: "High",
    why: "Korean brand that labels bFGF at 10 ppm on its Blue Youth Activating Drop: the clearest public example of a product naming bFGF.",
    parent: "Wishcompany",
    aliases: ["Klairs", "Wishcompany", "Wishtrend"],
    // The comma in the brand name breaks an intitle: phrase search, so search the short name instead.
    query: "intitle:Klairs OR intitle:Wishcompany OR intitle:Wishtrend",
  },
  {
    id: "bioeffect",
    name: "BIOEFFECT",
    category: "Competitor brand",
    priority: "Medium",
    why: "A single defined EGF protein grown in barley. Shows how a one-molecule story sells.",
    aliases: ["Bioeffect"],
  },
  {
    id: "neocutis",
    name: "NEOCUTIS",
    category: "Competitor brand",
    priority: "Medium",
    why: "Clinical-channel human growth-factor serum.",
    parent: "Merz",
    aliases: ["Neocutis"],
  },
  {
    id: "metacine",
    name: "Dr. Diamond's Metacine",
    category: "Competitor brand",
    priority: "Medium",
    why: "Plant-grown growth factors including FGF2, $200, sold at Bluemercury and Goop.",
    aliases: ["Metacine", "InstaFacial"],
  },
  {
    id: "easydew",
    name: "Easydew",
    category: "Competitor brand",
    priority: "Medium",
    why: "Korean EGF brand from the company that patented EGF production.",
    parent: "Daewoong",
    aliases: ["DW-EGF"],
  },
  {
    id: "anteage",
    name: "AnteAGE",
    category: "Competitor brand",
    priority: "Low",
    why: "Med-spa growth-factor brand with a strong practitioner following (Biosomes).",
    aliases: ["AnteAGE MD"],
  },
  {
    id: "calecim",
    name: "CALECIM Professional",
    category: "Competitor brand",
    priority: "Low",
    why: "PTT-6, a cell-derived signalling ingredient from umbilical cord lining. Procedure-support brand in Asia and the US.",
    aliases: ["Calecim"],
  },
  {
    id: "neogenesis",
    name: "NeoGenesis",
    category: "Competitor brand",
    priority: "Low",
    why: "S2RM conditioned-media technology, used post-procedure.",
    aliases: ["NeoGenesis Recovery"],
  },
  {
    id: "aq-skin-solutions",
    name: "AQ Skin Solutions",
    category: "Competitor brand",
    priority: "Low",
    why: "Physician-dispensed growth-factor brand aimed at photoaging.",
  },
  {
    id: "osmosis",
    name: "Osmosis Beauty",
    category: "Competitor brand",
    priority: "Low",
    why: "StemFactor: conditioned media now repositioned as an exosome growth-factor serum.",
    aliases: ["StemFactor", "Osmosis Skincare"],
  },
  {
    id: "angela-caglia",
    name: "Angela Caglia",
    category: "Competitor brand",
    priority: "Low",
    why: "Luxury facialist brand using stem-cell conditioned media and sh-Polypeptide-1.",
  },
  {
    id: "allies-of-skin",
    name: "Allies of Skin",
    category: "Competitor brand",
    priority: "Low",
    why: "Premium multifunctional brand selling an EGF complex with peptides.",
  },

  // ---------- Competitor brands: engineered mimics and peptide platforms ----------
  {
    id: "medik8",
    name: "Medik8",
    category: "Competitor brand",
    priority: "High",
    why: "MiniProteins marketed as acting on a named receptor, the closest competitor framing to ours. L'Oreal bought it for about one billion euros.",
    parent: "L'Oreal",
    aliases: ["Crystal Retinal"],
  },
  {
    id: "pca-skin",
    name: "PCA SKIN",
    category: "Competitor brand",
    priority: "High",
    why: "Builds its whole pitch on the argument that whole growth factors are too large, using tripeptides. Owned by Colgate.",
    parent: "Colgate (CP Skin Health)",
    aliases: ["PCA Skin", "Pro-Max Age Renewal"],
  },
  {
    id: "alastin",
    name: "ALASTIN Skincare",
    category: "Competitor brand",
    priority: "High",
    why: "Procedure-support peptide leader (TriHex) with the strongest physician channel in the set.",
    parent: "Galderma",
    aliases: ["Alastin"],
    query: "intitle:ALASTIN OR (TriHex skincare)",
  },
  {
    id: "skinbetter",
    name: "skinbetter science",
    category: "Competitor brand",
    priority: "Medium",
    why: "Physician-dispensed; delivery technology is its main pitch, which is the question we have not answered.",
    parent: "L'Oreal",
    aliases: ["skinbetter"],
  },
  {
    id: "skinceuticals",
    name: "SkinCeuticals",
    category: "Competitor brand",
    priority: "Medium",
    why: "Clinical-channel leader. L'Oreal also owns 36% of SkinSpirit, so it sees both brand and clinic economics.",
    parent: "L'Oreal",
    aliases: ["P-TIOX"],
  },
  {
    id: "the-ordinary",
    name: "The Ordinary",
    category: "Competitor brand",
    priority: "High",
    why: "GF 15% Solution collapses the growth-factor price to under $16, and Lacto-PDRN normalises lab-made DNA actives. The real threat is price.",
    parent: "Estee Lauder (DECIEM)",
    aliases: ["DECIEM"],
    context: true,
  },
  {
    id: "niod",
    name: "NIOD",
    category: "Competitor brand",
    priority: "Low",
    why: "The copper-peptide benchmark, with real published background.",
    parent: "Estee Lauder (DECIEM)",
  },
  {
    id: "defenage",
    name: "DefenAge",
    category: "Competitor brand",
    priority: "Low",
    why: "Proprietary defensin peptides: owns a mechanism nobody else sells.",
  },
  {
    id: "revive",
    name: "RéVive Skincare",
    category: "Competitor brand",
    priority: "Low",
    why: "Long-standing luxury biomimetic-peptide brand founded by a plastic surgeon.",
    aliases: ["Revive Skincare"],
  },
  {
    id: "le-mieux",
    name: "Le Mieux",
    category: "Competitor brand",
    priority: "Low",
    why: "Professional spa channel; sells a synthesised TGF mimic (oligopeptide-225).",
  },
  {
    id: "revision-skincare",
    name: "Revision Skincare",
    category: "Competitor brand",
    priority: "Low",
    why: "Physician-dispensed peptide brand with strong clinical distribution.",
  },
  {
    id: "paulas-choice",
    name: "Paula's Choice",
    category: "Competitor brand",
    priority: "Low",
    why: "Science-led brand trusted for plain ingredient communication; sells a multi-peptide firming serum.",
    parent: "Unilever",
  },
  {
    id: "naturium",
    name: "Naturium",
    category: "Competitor brand",
    priority: "Low",
    why: "Mass-market science positioning at a tenth of our price.",
    parent: "e.l.f. Beauty",
  },

  // ---------- Competitor brands: DNA / PDRN and the Korean majors ----------
  {
    id: "rejuran",
    name: "Rejuran",
    category: "Competitor brand",
    priority: "High",
    why: "Korean salmon-DNA leader that created the DNA skincare category. US launch through LaserAway.",
    parent: "PharmaResearch",
    aliases: ["PharmaResearch", "Rejuran Healer"],
  },
  {
    id: "medicube",
    name: "Medicube",
    category: "Competitor brand",
    priority: "High",
    why: "Korean PDRN brand in 1,400+ Ulta doors, the fastest K-beauty DNA rollout in the US. Sets the price a shopper expects for DNA on a label.",
    parent: "APR Corp",
    aliases: ["Medicube PDRN"],
  },
  {
    id: "amorepacific",
    name: "Amorepacific",
    category: "Competitor brand",
    priority: "Medium",
    why: "Korean major and a possible strategic partner or acquirer.",
    aliases: ["Amore Pacific", "Sulwhasoo"],
  },
  {
    id: "dr-g",
    name: "Dr.G",
    category: "Competitor brand",
    priority: "Medium",
    why: "Korean dermatologist-founded brand; L'Oreal acquired it in December 2024.",
    parent: "L'Oreal",
    aliases: ["Gowoonsesang"],
    query: 'intitle:"Dr.G" OR intitle:"Dr. G" OR Gowoonsesang',
  },
  {
    id: "cosrx",
    name: "COSRX",
    category: "Competitor brand",
    priority: "Low",
    why: "The K-beauty price expectation we launch into (6 Peptide Skin Booster).",
  },
  {
    id: "beauty-of-joseon",
    name: "Beauty of Joseon",
    category: "Competitor brand",
    priority: "Low",
    why: "Viral K-beauty value brand; adenosine is approved in Korea for wrinkle claims.",
  },

  // ---------- Competitor brands: luxury price anchors ----------
  {
    id: "augustinus-bader",
    name: "Augustinus Bader",
    category: "Competitor brand",
    priority: "Medium",
    why: "Scientist-founder luxury brand built on a proprietary complex (TFC8). Shows the price headroom brand alone creates.",
    aliases: ["TFC8"],
  },
  {
    id: "111skin",
    name: "111SKIN",
    category: "Competitor brand",
    priority: "Medium",
    why: "Plastic-surgeon-founded luxury brand; Estee Lauder took a minority stake in 2026.",
    aliases: ["111Skin"],
  },
  {
    id: "obagi",
    name: "Obagi Medical",
    category: "Competitor brand",
    priority: "Medium",
    why: "Physician-dispensed skincare. Bridgepoint acquired it for up to $460M in 2026.",
    parent: "Bridgepoint",
    aliases: ["Obagi"],
  },
  {
    id: "inkey-list",
    name: "The INKEY List",
    category: "Competitor brand",
    priority: "Low",
    why: "Collapsed the price of peptide and exosome claims at Sephora.",
    aliases: ["INKEY List"],
  },

  // ---------- Retailers ----------
  {
    id: "sephora",
    name: "Sephora",
    category: "Retailer",
    priority: "High",
    why: "Prestige anchor; carries Protini, Bader, INKEY and The Ordinary. Sephora Accelerate is a route in.",
    parent: "LVMH",
    // Without the business words this returns nothing but "best serums at Sephora" shopping lists.
    query: "intitle:Sephora (earnings OR revenue OR CEO OR executive OR partnership OR expands OR strategy OR accelerate OR acquisition OR LVMH OR merchandising)",
  },
  {
    id: "ulta",
    name: "Ulta Beauty",
    category: "Retailer",
    priority: "High",
    why: "Carries Medicube PDRN in 1,400+ doors; sets the mass-prestige DNA price.",
    aliases: ["Ulta"],
    query: "intitle:Ulta (earnings OR revenue OR CEO OR executive OR partnership OR expands OR strategy OR assortment OR acquisition OR merchandising OR doors)",
  },
  {
    id: "bluemercury",
    name: "Bluemercury",
    category: "Retailer",
    priority: "High",
    why: "Luxury derm-adjacent retail; carries Metacine and 111SKIN.",
    parent: "Macy's",
  },
  {
    id: "olive-young",
    name: "Olive Young",
    category: "Retailer",
    priority: "High",
    why: "Korean retailer expanding in the US; the natural first shelf for a Korean brand.",
    parent: "CJ Group",
    aliases: ["CJ Olive Young"],
  },
  {
    id: "dermstore",
    name: "Dermstore",
    category: "Retailer",
    priority: "High",
    why: "The online home of most clinical brands in our competitive set.",
  },
  {
    id: "soko-glam",
    name: "Soko Glam",
    category: "Retailer",
    priority: "Medium",
    why: "Curated K-beauty e-commerce with an editorial audience.",
  },
  {
    id: "nordstrom",
    name: "Nordstrom",
    category: "Retailer",
    priority: "Medium",
    why: "Luxury department store; carries 111SKIN.",
    context: true,
    query: "intitle:Nordstrom (beauty OR skincare OR cosmetics) (earnings OR launch OR partnership OR expands OR strategy OR buyer)",
  },
  {
    id: "space-nk",
    name: "Space NK",
    category: "Retailer",
    priority: "Low",
    why: "Luxury specialist retailer (London).",
  },
  {
    id: "neiman-marcus",
    name: "Neiman Marcus",
    category: "Retailer",
    priority: "Low",
    why: "Luxury department store.",
    context: true,
    query: '"Neiman Marcus" (beauty OR skincare OR cosmetics)',
  },

  // ---------- Med spas and clinic groups ----------
  {
    id: "skinspirit",
    name: "SkinSpirit",
    category: "Med spa",
    priority: "High",
    why: "KKR-backed chain of about 66 locations; L'Oreal owns 36%. Sees both brand and clinic economics.",
    parent: "KKR / L'Oreal (36%)",
  },
  {
    id: "laseraway",
    name: "LaserAway",
    category: "Med spa",
    priority: "High",
    why: "Ares-backed, 200+ locations. Rejuran's US partner; launched a Salmon DNA Facial in 2026.",
    parent: "Ares Management",
  },
  {
    id: "airem",
    name: "AIREM",
    category: "Med spa",
    priority: "High",
    why: "Korean clinical K-beauty med spa in New York; offers Rejuran.",
    aliases: ["AIREM Modern Beauty Ritual"],
    context: true,
  },
  {
    id: "princeton-medspa",
    name: "Princeton Medspa Partners",
    category: "Med spa",
    priority: "High",
    why: "PE-backed acquisition platform; $120M financing led by BC Partners in 2024.",
    parent: "Princeton Equity / BC Partners",
  },
  {
    id: "ever-body",
    name: "Ever/Body",
    category: "Med spa",
    priority: "Medium",
    why: "Fast-growing de novo med spa chain.",
    aliases: ["Ever Body"],
    context: true,
  },
  {
    id: "skin-pharm",
    name: "Skin Pharm",
    category: "Med spa",
    priority: "Medium",
    why: "Founder-led clinic chain that sells its own skincare line.",
    aliases: ["SkinPharm"],
  },
  {
    id: "peachy",
    name: "Peachy",
    category: "Med spa",
    priority: "Medium",
    why: "Med spa chain backed by Stride Consumer Partners.",
    parent: "Stride Consumer Partners",
    context: true,
    query: 'Peachy (med spa OR medspa OR botox OR skincare OR dermatology)',
  },
  {
    id: "vio-med-spa",
    name: "VIO Med Spa",
    category: "Med spa",
    priority: "Medium",
    why: "PE-backed chain (Freeman Spogli), 50+ locations.",
    parent: "Freeman Spogli",
  },
  {
    id: "empower-aesthetics",
    name: "Empower Aesthetics",
    category: "Med spa",
    priority: "Medium",
    why: "PE-backed platform (Shore Capital).",
    parent: "Shore Capital",
  },
  {
    id: "advanced-medaesthetic",
    name: "Advanced MedAesthetic Partners",
    category: "Med spa",
    priority: "Medium",
    why: "PE-backed platform (Leon Capital).",
    parent: "Leon Capital",
  },
  {
    id: "aesthetic-partners",
    name: "Aesthetic Partners",
    category: "Med spa",
    priority: "Medium",
    why: "From your list. Confirm ownership and footprint.",
    context: true,
  },
  {
    id: "medspa-partners",
    name: "MedSpa Partners",
    category: "Med spa",
    priority: "Medium",
    why: "Acquisition platform backed by Persistence Capital.",
    parent: "Persistence Capital",
  },
  {
    id: "evolve-med-spa",
    name: "Evolve Med Spa",
    category: "Med spa",
    priority: "Medium",
    why: "Launched its own medical-grade skincare line.",
  },
  {
    id: "ideal-image",
    name: "Ideal Image",
    category: "Med spa",
    priority: "Low",
    why: "Large PE-backed chain (L Catterton, with a TPG Growth stake).",
    parent: "L Catterton",
  },
  {
    id: "alpha-aesthetics",
    name: "Alpha Aesthetics Partners",
    category: "Med spa",
    priority: "Low",
    why: "PE-backed platform (Thurston Group).",
    parent: "Thurston Group",
    aliases: ["Alpha Aesthetics"],
  },
  {
    id: "md-esthetics",
    name: "MD Esthetics",
    category: "Med spa",
    priority: "Low",
    why: "PE-backed platform in New England (New Harbor Capital).",
    parent: "New Harbor Capital",
  },
  {
    id: "united-aesthetics",
    name: "United Aesthetics Alliance",
    category: "Med spa",
    priority: "Low",
    why: "Plastic surgery and med spa platform (Varsity Healthcare Partners).",
    parent: "Varsity Healthcare Partners",
  },
  {
    id: "skin-laundry",
    name: "Skin Laundry",
    category: "Med spa",
    priority: "Low",
    why: "Laser and facial chain that develops its own devices.",
  },

  // ---------- Dermatology groups ----------
  {
    id: "schweiger",
    name: "Schweiger Dermatology Group",
    category: "Dermatology",
    priority: "Medium",
    why: "PE-backed dermatology group, New York metro.",
    aliases: ["Schweiger Dermatology"],
  },
  {
    id: "dermcare",
    name: "DermCare Management",
    category: "Dermatology",
    priority: "Low",
    why: "PE-backed dermatology platform; 22 add-on acquisitions since 2021.",
    aliases: ["DermCare"],
    context: true,
  },

  // ---------- Industry bodies ----------
  {
    id: "amspa",
    name: "American Med Spa Association",
    category: "Industry body",
    priority: "Medium",
    why: "Industry body with data on med spa retail and regulation.",
    aliases: ["AmSpa"],
  },
];

// ---------- matching ----------

// Lower-case, accents removed, punctuation turned into single spaces.
function tokens(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Words that show a headline really is about our industry, for names that are also everyday words.
const CONTEXT = /beauty|skin|cosmetic|derma|med ?spa|aesthetic|serum|botox|filler|injectable|sephora|ulta|peptide|collagen|facial/i;

export type OrgMatch = { org: Org; inTitle: boolean };

// Every watchlist organization named in a headline (a mention in the summary counts, but more weakly).
export function matchOrgs(title: string, summary = ""): OrgMatch[] {
  const text = `${title} ${summary}`;
  const inAll = ` ${tokens(text)} `;
  const inTitleText = ` ${tokens(title)} `;
  const out: OrgMatch[] = [];

  for (const org of ORGS) {
    const needles = [org.name, ...(org.aliases ?? [])].map((n) => ` ${tokens(n)} `).filter((n) => n.length > 4);
    if (!needles.some((n) => inAll.includes(n))) continue;
    if (org.context && !CONTEXT.test(text)) continue;
    out.push({ org, inTitle: needles.some((n) => inTitleText.includes(n)) });
  }
  return out;
}

export function orgById(id: string): Org | undefined {
  return ORGS.find((o) => o.id === id);
}

// ---------- searches ----------

// One organization's Google News query. Multi-word names are quoted, so "Space NK" cannot match "space".
export function orgQuery(org: Org): string {
  if (org.query) return org.query;
  return [org.name, ...(org.aliases ?? [])]
    .slice(0, 3)
    .map((n) => (/\s/.test(n) ? `intitle:"${n}"` : `intitle:${n}`))
    .join(" OR ");
}

export type OrgBatch = { label: string; query: string; days: number; cap: number };

// Google News returns a limited number of results per query and lets the busiest name in the query win, so
// putting many organizations in one search buries the quiet ones (ZO Skin Health vanished behind Ulta).
// High-priority organizations therefore get a search each; the rest share, in small groups.
const PER_QUERY: Record<Priority, number> = { High: 1, Medium: 3, Low: 5 };
const WINDOW_DAYS: Record<Priority, number> = { High: 30, Medium: 45, Low: 60 };
const CAP: Record<Priority, number> = { High: 12, Medium: 10, Low: 8 };

export function orgBatches(): OrgBatch[] {
  const batches: OrgBatch[] = [];
  for (const priority of ["High", "Medium", "Low"] as Priority[]) {
    const group = ORGS.filter((o) => o.priority === priority);
    const per = PER_QUERY[priority];
    for (let i = 0; i < group.length; i += per) {
      const chunk = group.slice(i, i + per);
      batches.push({
        label: chunk.map((o) => o.name).join(", "),
        query: chunk.map(orgQuery).join(" OR "),
        days: WINDOW_DAYS[priority],
        cap: CAP[priority],
      });
    }
  }
  return batches;
}
