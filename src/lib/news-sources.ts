// Where the news comes from. All free, no accounts or API keys.
// To add a source, add a line here.

// Words that mean a story is about aesthetics: injectables, devices, med spas, exosomes / Rejuran, and the big names.
// Used to tag articles "Aesthetics" and to keep only the relevant stories from broad medical feeds.
export const AESTHETICS_RE =
  /aesthetic|injectable|botox|dysport|xeomin|daxxify|jeuveau|letybo|neurotoxin|\b(?:lip|facial|dermal|face|cheek|under-eye)\s+fillers?\b|juvederm|restylane|sculptra|radiesse|belotero|\bRHA\b|coolsculpting|med ?spas?|medical spas?|exosome|polynucleotide|\bPDRN\b|rejuran|skin ?boosters?|biostimulator|microneedling|energy[- ]based|hydrafacial|inmode|cutera|sofwave|cynosure|lumenis|galderma|allergan aesthetics|merz|evolus|revance|teoxane|prollenium|hugel|medytox|cosmetic (?:surgery|dermatology|procedure)|plastic surg/i;

// Words that mean a story is about the biotech-skincare science Sobaek competes on: growth factors,
// aptamers and DNA actives, exosomes, and the engineered peptides sold as substitutes for whole proteins.
// Used to tag articles "Biotech skincare".
export const BIOTECH_SKIN_RE =
  /growth ?factors?|\bFGF-?2?\b|\bbFGF\b|\bEGF\b|\bTGF-?(?:beta|β)?\b|\bIGF-?1?\b|\bKGF\b|\bVEGF\b|\bFGFR1?\b|sh-(?:poly|oligo)peptide|conditioned media|stem[- ]cell (?:serum|skincare|conditioned)|aptamer|\bPDRN\b|polynucleotide|salmon DNA|exosome|extracellular vesicle|biomimetic peptide|copper peptide|matrixyl|argireline|oligopeptide-\d|tripeptide|tetrapeptide|pentapeptide|hexapeptide|defensin|recombinant protein|cosmeceutical|\bMoCRA\b|\bMFDS\b/i;

// filter: keep only items matching this (for broad medical feeds, so general dermatology research stays out)
export type FeedSource = { name: string; url: string; topics?: string[]; filter?: RegExp };
export type SearchSource = { label: string; query: string; days: number; cap?: number };

// Trade press RSS feeds (headline + short summary; click through to read the full article).
export const FEEDS: FeedSource[] = [
  { name: "Beauty Independent", url: "https://www.beautyindependent.com/feed/", topics: ["Indie brands"] },
  { name: "Glossy", url: "https://www.glossy.co/feed/" },
  { name: "WWD Beauty", url: "https://wwd.com/beauty-industry-news/feed/" },
  { name: "Premium Beauty News", url: "https://www.premiumbeautynews.com/spip.php?page=backend&lang=en" },
  { name: "Dermatology Times", url: "https://www.dermatologytimes.com/rss", topics: ["Aesthetics"], filter: AESTHETICS_RE },
  { name: "Plastic Surgery Practice", url: "https://www.plasticsurgerypractice.com/feed/", topics: ["Aesthetics"], filter: AESTHETICS_RE },
];

// Google News searches, one per company / theme you follow.
// intitle: means the company name has to be in the headline, which keeps out most passing mentions.
// cap = the most headlines taken from one search.
export const SEARCHES: SearchSource[] = [
  { label: "Estée Lauder", query: 'intitle:"Estée Lauder" OR intitle:"Estee Lauder"', days: 14, cap: 12 },
  { label: "L'Oréal", query: "intitle:\"L'Oréal\" OR intitle:\"L'Oreal\"", days: 14, cap: 12 },
  { label: "e.l.f. Beauty", query: 'intitle:"e.l.f." beauty', days: 14, cap: 12 },
  { label: "Shiseido", query: "intitle:Shiseido", days: 14, cap: 10 },
  { label: "Kenvue", query: "intitle:Kenvue", days: 14, cap: 10 },
  { label: "Amorepacific", query: 'intitle:Amorepacific OR intitle:"Amore Pacific"', days: 14, cap: 10 },
  { label: "Beauty M&A", query: 'beauty (acquires OR acquisition OR "to acquire" OR "to buy") brand skincare OR makeup OR fragrance', days: 21, cap: 15 },
  { label: "Sunscreen", query: 'intitle:sunscreen OR intitle:"sun care" OR intitle:"SPF" brand', days: 30, cap: 15 },
  // Aesthetics: injectables, devices, med spas, exosomes / Rejuran
  { label: "Galderma", query: "intitle:Galderma", days: 14, cap: 12 },
  { label: "Allergan Aesthetics / Botox", query: '"Allergan Aesthetics" OR Botox OR Juvederm OR CoolSculpting', days: 14, cap: 12 },
  { label: "Merz, Revance, Evolus, Teoxane", query: 'intitle:"Merz Aesthetics" OR intitle:Revance OR intitle:Evolus OR intitle:Teoxane', days: 21, cap: 10 },
  { label: "Injectables and med spas", query: '"dermal filler" OR neurotoxin OR injectables OR "med spa" OR medspa', days: 14, cap: 15 },
  { label: "Exosomes, PDRN and Rejuran", query: 'exosomes skincare OR PDRN OR Rejuran OR polynucleotides', days: 30, cap: 12 },
  { label: "Aesthetic devices", query: 'Hydrafacial OR InMode OR Cutera OR Sofwave OR "energy-based" aesthetics', days: 21, cap: 10 },
];

// The science Sobaek competes on. These run with the Latest feed, so the headlines show up next to
// the rest of the industry rather than only inside the Watchlist view.
export const SCIENCE_SEARCHES: SearchSource[] = [
  { label: "Growth factors in skincare", query: '("growth factor" OR "growth factors") (skincare OR serum OR cosmetic OR dermatology)', days: 30, cap: 15 },
  { label: "FGF, EGF and recombinant proteins", query: '\"sh-Polypeptide-1\" OR \"sh-Oligopeptide-1\" OR bFGF OR \"FGF-2\" OR (EGF skincare)', days: 45, cap: 12 },
  { label: "Aptamers", query: 'aptamer (skin OR skincare OR cosmetic OR dermatology OR consumer)', days: 60, cap: 12 },
  { label: "PDRN and salmon DNA", query: '\"PDRN\" OR polynucleotide OR \"salmon DNA\" (skin OR skincare OR clinic OR injectable)', days: 30, cap: 15 },
  { label: "Exosome skincare", query: 'exosome (skincare OR serum OR dermatology OR aesthetics)', days: 30, cap: 12 },
  { label: "Peptide actives", query: '\"biomimetic peptide\" OR \"copper peptide\" OR Matrixyl OR \"peptide serum\" (skincare OR launch OR clinical)', days: 30, cap: 12 },
  { label: "Cosmetic claims and regulation", query: '(MoCRA OR \"cosmetic claims\" OR \"FDA cosmetic\" OR MFDS) (skincare OR cosmetic)', days: 45, cap: 10 },
];

// Searches used by the M&A tab to spot new deal announcements (wider than the News page: last 45-60 days).
export const DEAL_SEARCHES: SearchSource[] = [
  { label: "Beauty deals", query: 'beauty (acquires OR acquisition OR "to acquire" OR "to buy" OR "agrees to buy" OR "snaps up")', days: 45, cap: 30 },
  { label: "Skincare deals", query: 'skincare brand (acquired OR acquires OR "to acquire" OR "acquisition of")', days: 45, cap: 25 },
  { label: "Fragrance deals", query: "fragrance OR perfume (acquires OR acquisition OR \"to acquire\")", days: 45, cap: 20 },
  { label: "Makeup and hair deals", query: 'makeup OR haircare OR cosmetics brand (acquires OR "to acquire" OR acquired OR "acquisition of")', days: 45, cap: 25 },
  { label: "Sunscreen deals", query: 'sunscreen OR "sun care" (acquires OR acquired OR acquisition)', days: 60, cap: 15 },
  { label: "Aesthetics deals", query: '(aesthetics OR "med spa" OR medspa OR injectables OR dermatology) (acquires OR acquisition OR "to acquire" OR "agrees to buy")', days: 60, cap: 25 },
];

// Junk to leave out: spammy shopping / market-research sites, and stock-ticker filler.
export const BLOCKED_SOURCES = ["khorasantimes", "market.us", "financialcontent", "marketresearch", "openpr", "prnewswire.co.in"];
export const JUNK_TITLES: RegExp[] = [
  /stock price, news, quote/i,
  /stock forecasts?/i,
  /(under|out)performs? (the )?market/i,
  /\bstock (falls|rises|jumps|drops|surges|slides|climbs)\b/i,
  /which .*stock .*(better|best)/i,
  /\bsells? \$[\d,]+/i,
  /brand new|!!/i,
  /\b\d+(\.\d+)?\s?(fl\.? ?)?oz\b/i,
  /market size|market report|\bCAGR\b/i,
  /\b\d+% off\b|coupon|promo code/i,
];

// The filter chips on the News page.
export const TOPICS = ["Watchlist", "Biotech skincare", "M&A", "Public companies", "Sunscreen", "Aesthetics", "Indie brands"] as const;
export type Topic = (typeof TOPICS)[number];
