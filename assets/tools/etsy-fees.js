// Etsy's fees on one order, and what is left for the seller. Pure functions; nothing here touches the page or the network.
// Every rate comes from Etsy's help pages as read on the date in ETSY_FEES.checked (the pages are listed under Sources on the tool's page).
// Etsy states the listing fee and the Offsite Ads cap in US dollars. A shop in another currency types today's rate; without it both are left out and the page says so.
export const ETSY_FEES = { checked: "2026-10-29", listingUsd: 0.2, transactionPct: 6.5, offsite: { under: 15, over: 12, capUsd: 100 } };

// Regulatory operating fee by country, % of item price plus shipping (Etsy help, 2026-10-29).
const ROF = { CA: 0.5, FR: 1.14, HU: 1.97, IT: 0.8, IN: 0.05, ES: 0.88, TR: 1.67, GB: 0.48, VN: 1.24 };

// Payment processing by the country of the seller's bank account: [id, name, %, fixed, currency, ROF country].
const ROWS = [
  ["ar", "Argentina", 6.5, 0.3, "USD"], ["au", "Australia (domestic orders)", 3, 0.25, "AUD"], ["au-intl", "Australia (international orders)", 4, 0.25, "AUD"],
  ["at", "Austria", 4, 0.3, "EUR"], ["be", "Belgium", 4, 0.3, "EUR"], ["br", "Brazil", 6.5, 0.3, "USD"], ["bg", "Bulgaria", 4, 0.3, "EUR"],
  ["ca", "Canada (domestic orders or orders from the US)", 3, 0.25, "CAD", "CA"], ["ca-intl", "Canada (international orders)", 4, 0.25, "CAD", "CA"],
  ["cl", "Chile", 6.5, 0.3, "USD"], ["cn", "China", 6.5, 0.3, "USD"], ["hr", "Croatia", 4, 0.3, "EUR"], ["cy", "Cyprus", 4, 0.3, "EUR"],
  ["cz", "Czech Republic", 4, 0.3, "EUR"], ["dk", "Denmark", 4, 2.5, "DKK"], ["eg", "Egypt", 6.5, 0.3, "USD"], ["ee", "Estonia", 4, 0.3, "EUR"],
  ["fi", "Finland", 4, 0.3, "EUR"], ["fr", "France", 4, 0.3, "EUR", "FR"], ["ge", "Georgia", 6.5, 0.3, "USD"], ["de", "Germany", 4, 0.3, "EUR"],
  ["gr", "Greece", 4, 0.3, "EUR"], ["hk", "Hong Kong", 4.4, 2, "HKD"], ["hu", "Hungary", 4, 0.3, "EUR", "HU"], ["in", "India", 5, 25, "INR", "IN"],
  ["id", "Indonesia", 4.5, 7000, "IDR"], ["ie", "Ireland", 4, 0.3, "EUR"], ["il", "Israel", 4.5, 2, "ILS"], ["it", "Italy", 4, 0.3, "EUR", "IT"],
  ["jp", "Japan", 6, 0.3, "USD"], ["kz", "Kazakhstan", 6.5, 0.3, "USD"], ["lv", "Latvia", 4, 0.3, "EUR"], ["lt", "Lithuania", 4, 0.3, "EUR"],
  ["lu", "Luxembourg", 4, 0.3, "EUR"], ["my", "Malaysia", 4.5, 2, "MYR"], ["mt", "Malta", 4, 0.3, "EUR"], ["mx", "Mexico", 4.5, 8, "MXN"],
  ["ma", "Morocco", 4.5, 5, "MAD"], ["nl", "Netherlands", 4, 0.3, "EUR"], ["nz", "New Zealand (domestic orders)", 3, 0.3, "NZD"],
  ["nz-intl", "New Zealand (international orders)", 4, 0.3, "NZD"], ["no", "Norway", 4, 2.5, "NOK"], ["pk", "Pakistan", 6.5, 0.3, "USD"],
  ["pe", "Peru", 6.5, 0.3, "USD"], ["ph", "Philippines", 4.5, 25, "PHP"], ["pl", "Poland", 4, 0.3, "EUR"], ["pt", "Portugal", 4, 0.3, "EUR"],
  ["ro", "Romania", 4, 0.3, "EUR"], ["rs", "Serbia", 6.5, 0.3, "USD"], ["sg", "Singapore", 4.4, 0.35, "SGD"], ["sk", "Slovakia", 4, 0.3, "EUR"],
  ["si", "Slovenia", 4, 0.3, "EUR"], ["za", "South Africa", 4.5, 8, "ZAR"], ["kr", "South Korea", 6.5, 0.3, "USD"], ["es", "Spain", 4, 0.3, "EUR", "ES"],
  ["se", "Sweden", 4, 3, "SEK"], ["ch", "Switzerland", 4, 0.5, "CHF"], ["th", "Thailand", 6, 0.3, "USD"], ["tr", "Türkiye", 6.5, 14, "TRY", "TR"],
  ["ua", "Ukraine", 6, 0.3, "USD"], ["ae", "United Arab Emirates", 6.5, 0.3, "USD"], ["gb", "United Kingdom", 4, 0.2, "GBP", "GB"],
  ["us", "United States", 3, 0.25, "USD"], ["vn", "Vietnam", 4.5, 11500, "VND", "VN"],
];

export const REGIONS = ROWS.map(([id, name, pct, fixed, currency, rofCountry]) => ({ id, name, pct, fixed, currency, rofPct: rofCountry ? ROF[rofCountry] : 0 }));
export const region = (id) => REGIONS.find((r) => r.id === id);

/** Round to cents, half away from zero, without binary drift (2.925 gives 2.93). */
export const cents = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-7)) / 100;
const upCent = (v) => Math.max(0, Math.ceil(v * 100 - 1e-6) / 100);

/** in: { region, price, off (% sale or coupon), shipping, cost, postage, ad: "none" | "under" | "over", tax (%), vat (%), usd (shop currency per 1 USD) } */
function rates(i) {
  const r = region(i.region), usd = r.currency === "USD" ? 1 : i.usd > 0 ? i.usd : null, ad = i.ad === "none" ? 0 : ETSY_FEES.offsite[i.ad] / 100;
  return { r, usd, ad, transaction: ETSY_FEES.transactionPct / 100, processing: (r.pct / 100) * (1 + (i.tax || 0) / 100), regulatory: r.rofPct / 100, cap: usd ? ETSY_FEES.offsite.capUsd * usd : Infinity, listing: usd ? ETSY_FEES.listingUsd * usd : 0, vat: (i.vat || 0) / 100, paid: 1 - (i.off || 0) / 100 };
}
/** Every fee on one order, each rounded to the cent, and what the seller keeps. */
export function etsyFees(i) {
  const k = rates(i), revenue = cents(cents(i.price * k.paid) + i.shipping), raw = k.ad * revenue, f = {};
  f.listing = k.usd ? cents(k.listing) : null; f.transaction = cents(k.transaction * revenue); f.processing = cents(k.processing * revenue + k.r.fixed);
  if (k.regulatory) f.regulatory = cents(k.regulatory * revenue);
  if (k.ad) f.offsite = cents(Math.min(raw, k.cap));
  const before = Object.values(f).reduce((s, v) => s + (v ?? 0), 0); if (k.vat) f.vat = cents(k.vat * before);
  const fees = cents(before + (f.vat ?? 0)), costs = cents(i.cost + i.postage), profit = cents(revenue - fees - costs);
  return { region: k.r, currency: k.r.currency, revenue, f, fees, costs, profit, margin: (profit / revenue) * 100, capped: raw > k.cap, noRate: !k.usd };
}
/** The lowest list price (to the cent, before any sale) that leaves a share of the order as profit. 0 is break-even; null when no price can. */
export function priceFor(i, marginPct) {
  const k = rates(i), v = 1 + k.vat, C = i.cost + i.postage, m = marginPct / 100, all = k.transaction + k.processing + k.regulatory;
  const solve = (share, extra) => { const d = 1 - m - v * share; return d > 1e-9 ? (C + v * (k.listing + k.r.fixed + extra)) / d : null; };
  let total = solve(all + k.ad, 0);
  if (k.ad && k.usd && (total === null || k.ad * total > k.cap)) total = solve(all, k.cap);
  if (total === null || k.paid <= 0) return null;
  // the formula works with unrounded fees: step up until the rounded table agrees
  let p = upCent((total - i.shipping) / k.paid); for (let n = 0; n < 12; n++) { const r = etsyFees({ ...i, price: p }); if (r.revenue > 0 && r.profit >= cents(r.revenue * m) - 1e-9) break; p = cents(p + 0.01); }
  return p;
}
/** $1,234.50 for US dollars, "GBP 12.00" for the rest. */
export function money(v, currency = "USD") {
  if (v === null || v === undefined || !Number.isFinite(v)) return "not counted";
  const d = ["IDR", "VND"].includes(currency) ? 0 : 2, s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${v < 0 ? "\u2212" : ""}${currency === "USD" ? "$" : `${currency}\u00a0`}${s}`;
}
