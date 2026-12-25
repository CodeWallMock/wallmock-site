// Etsy fee calculator: what is left of a sale, with and without an Offsite Ad, and the price to ask for the margin you want.
import { REGIONS, etsyFees, money, priceFor } from "./etsy-fees.js?v=7";
import { fmt, number } from "./sizes.js?v=7";
import { $, copy, rows, say, watch, wrong } from "./kit.js?v=7";

const FIELDS = [["ef-price", "price", 0.01, 1e9, "Enter an item price above 0."], ["ef-off", "off", 0, 95, "Enter a sale or coupon from 0 to 95%."], ["ef-ship", "shipping", 0, 1e9, "Enter the shipping you charge, 0 or more."], ["ef-cost", "cost", 0, 1e9, "Enter what print and shipping cost you, 0 or more."], ["ef-post", "postage", 0, 1e9, "Enter what shipping costs you, 0 or more."], ["ef-tax", "tax", 0, 100, "Enter the buyer's tax from 0 to 100%."], ["ef-vat", "vat", 0, 100, "Enter the VAT on Etsy's fees from 0 to 100%."]];
let last = null;

export function table(i) {
  const a = etsyFees({ ...i, ad: "none" }), b = etsyFees(i), c = a.currency, r = a.region, m = (v) => money(v, c), out = [["Buyer pays", m(a.revenue), m(b.revenue)]];
  out.push(["Listing fee, renewed by the sale", m(a.f.listing), m(b.f.listing)], ["Transaction fee, 6.5%", m(a.f.transaction), m(b.f.transaction)], [`Payment processing, ${r.pct}% + ${m(r.fixed)}`, m(a.f.processing), m(b.f.processing)]);
  if (r.rofPct) out.push([`Regulatory fee, ${r.rofPct}%`, m(a.f.regulatory), m(b.f.regulatory)]);
  out.push([`Offsite Ads, ${i.ad === "under" ? 15 : 12}%${b.capped ? " (at the $100 cap)" : ""}`, m(0), m(b.f.offsite)]);
  if (i.vat) out.push([`VAT on the fees, ${fmt(i.vat)}%`, m(a.f.vat), m(b.f.vat)]);
  const s = (label, x, y) => Object.assign([label, x, y], { cls: "sum7" });
  out.push(s("Etsy takes", m(a.fees), m(b.fees)), ["Print and shipping cost", m(a.costs), m(b.costs)], s("You keep", m(a.profit), m(b.profit)), ["Margin", `${fmt(a.margin, 1)}%`, `${fmt(b.margin, 1)}%`]);
  return { a, b, rows: out };
}
function update() {
  const i = { region: $("ef-region").value, ad: $("ef-ad").value, usd: number($("ef-usd").value) }, cur = REGIONS.find((r) => r.id === i.region).currency; let error = "";
  for (const [id, key, min, max, text] of FIELDS) { const raw = $(id).value.trim(), v = raw === "" && key !== "price" ? 0 : number(raw.replace(/^[$£€]/, "").replace(/%$/, "")), bad = !(v >= min && v <= max); i[key] = v; wrong(id, bad); if (bad && !error) error = text; }
  $("ef-usd-box").hidden = cur === "USD"; $("ef-usd-label").textContent = `What $1 costs in ${cur} today`;
  $("ef-err").textContent = error; $("ef-err").hidden = !error; $("ef-out").classList.toggle("old7", !!error); $("ef-copy").disabled = !!error;
  if (error) { say(error); last = null; return; }
  const t = table(i), { a, b } = t, m = (v) => money(v, cur);
  $("ef-big").textContent = a.profit >= 0 ? `You keep ${m(a.profit)} of a ${m(a.revenue)} order.` : `You lose ${m(-a.profit)} on this order.`;
  const ad = b.profit >= 0 ? `If the buyer came through an Offsite Ad, you keep ${m(b.profit)}.` : `If the buyer came through an Offsite Ad, you lose ${m(-b.profit)}.`;
  $("ef-and").textContent = `Etsy takes ${m(a.fees)} and print and shipping cost you ${m(a.costs)}. ${ad}`;
  $("ef-note").textContent = a.noRate ? `Etsy charges the $0.20 listing fee in US dollars. Type what $1 costs in ${cur} to count it.` : ""; $("ef-note").hidden = !a.noRate;
  rows($("ef-rows"), t.rows);
  const want = [["Lose nothing", 0], ["Keep 20%", 20], ["Keep 30%", 30], ["Keep 40%", 40], ["Keep 50%", 50]].map(([n, p]) => [n, ...[{ ...i, ad: "none" }, i].map((x) => { const v = priceFor(x, p); return v === null ? "No price can" : m(v); })]);
  rows($("ef-want"), want); $("ef-want-note").textContent = `${i.off ? `Prices before your ${fmt(i.off)}% sale, with` : "With"} ${i.shipping ? `${m(i.shipping)} shipping charged on top` : "free shipping"}.`;
  $("ef-where").textContent = a.region.name.replace(/^(United|Netherlands|Philippines|Czech)/, "the $1");
  last = [$("ef-big").textContent, $("ef-and").textContent, "", ...t.rows.map((r) => `${r[0]}: ${r[1]} (with an Offsite Ad ${r[2]})`), "", "Price to ask", ...want.map((r) => `${r[0]}: ${r[1]} (with an Offsite Ad ${r[2]})`)].join("\n").replace(/\u00a0/g, " ");
  say(`${$("ef-big").textContent} ${$("ef-and").textContent}`);
}
if ($("ef")) { $("ef-copy").addEventListener("click", (e) => copy(last, e.currentTarget)); watch($("ef"), update); }
