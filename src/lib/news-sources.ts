// Where the news comes from. All free, no accounts or API keys.
// To add a source, add a line here.

export type FeedSource = { name: string; url: string; topics?: string[] };
export type SearchSource = { label: string; query: string; days: number; cap?: number };

// Trade press RSS feeds (headline + short summary; click through to read the full article).
export const FEEDS: FeedSource[] = [
  { name: "Beauty Independent", url: "https://www.beautyindependent.com/feed/", topics: ["Indie brands"] },
  { name: "Glossy", url: "https://www.glossy.co/feed/" },
  { name: "WWD Beauty", url: "https://wwd.com/beauty-industry-news/feed/" },
  { name: "Premium Beauty News", url: "https://www.premiumbeautynews.com/spip.php?page=backend&lang=en" },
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
export const TOPICS = ["M&A", "Public companies", "Sunscreen", "Indie brands"] as const;
export type Topic = (typeof TOPICS)[number];
