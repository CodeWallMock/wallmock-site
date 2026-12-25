// Print size converter: inches, centimeters, millimeters and pixels at any DPI. The exact size is kept, so changing the unit and back never drifts.
import { fmt, fromIn, number, parseSize, round, toIn } from "./sizes.js?v=7";
import { $, copy, el, put, rows, say, sizePair, watch, wrong } from "./kit.js?v=7";

/** Width and height in any unit to all of them. dp: inches 2, cm 2, mm 1, pixels whole. */
export function convert(w, h, unit, dpi) {
  const inch = (v) => (unit === "px" ? v / dpi : toIn(v, unit)), a = inch(w), b = inch(h), px = (d) => [Math.round(round(a * d, 6)), Math.round(round(b * d, 6))];
  const as = (u) => (u === unit ? [w, h] : u === "px" ? px(dpi) : [fromIn(a, u), fromIn(b, u)]);
  return { in: as("in"), cm: as("cm"), mm: as("mm"), px: as("px"), at: px, inches: [a, b] };
}
/** 11.811 -> "11 13/16": the nearest sixteenth on a tape measure. */
export function tape(v) { const n = Math.round(v * 16), whole = Math.floor(n / 16); let a = n % 16, b = 16; while (a && a % 2 === 0) { a /= 2; b /= 2; } return a ? `${whole ? `${whole} ` : ""}${a}/${b}` : String(whole); }

const DP = { in: 2, cm: 2, mm: 1, px: 0 }, NAME = { in: "in", cm: "cm", mm: "mm", px: "px" };
const pair = ([a, b], u, dp = DP[u]) => `${fmt(a, dp)}\u00a0×\u00a0${fmt(b, dp)}\u00a0${NAME[u]}`;
const typed = (v) => String(v).replace(/,/g, "");
let exact = null, unit = "in"; // exact: the size in inches as it was typed, kept while only the unit changes

function fields() {
  if (!exact) return;
  const dpi = number($("pc-dpi").value) || 300, dp = { in: 3, cm: 2, mm: 1, px: 0 }[unit], v = exact.unit === unit ? [exact.w, exact.h] : exact.inches.map((x) => (unit === "px" ? Math.round(x * dpi) : round(fromIn(x, unit), dp)));
  $("pc-w").value = typed(v[0]); $("pc-h").value = typed(v[1]);
}
function update(e) {
  const dpi = number($("pc-dpi").value), dpiOk = dpi >= 10 && dpi <= 2400;
  if (e?.target?.id === "pc-unit" && e.type === "change") { unit = $("pc-unit").value; fields(); }
  unit = $("pc-unit").value;
  const w = number($("pc-w").value), h = number($("pc-h").value), max = { in: 2000, cm: 5000, mm: 50000, px: 500000 }[unit], ok = (v) => v > 0 && v <= max && (unit !== "px" || Number.isInteger(v));
  wrong("pc-w", !ok(w)); wrong("pc-h", !ok(h)); wrong("pc-dpi", !dpiOk);
  const bad = !ok(w) || !ok(h) || !dpiOk; $("pc-err").hidden = !bad; $("pc-out").classList.toggle("old7", bad);
  for (const c of document.querySelectorAll("[data-size]")) { const p = parseSize(c.dataset.size); c.setAttribute("aria-pressed", String(!bad && p.w === w && p.h === h && (p.unit ?? "in") === unit)); }
  if (bad) { $("pc-err").textContent = !dpiOk ? "Enter a DPI from 10 to 2400. Printers usually ask for 300." : unit === "px" ? "Enter whole pixels, for example 4000 and 6000." : `Enter a width and height above 0 and up to ${fmt(max)} ${unit}.`; say($("pc-err").textContent); return; }
  const c = convert(w, h, unit, dpi);
  if (!(exact && e?.target?.id === "pc-unit")) exact = { unit, w, h, inches: c.inches };
  const d = `${fmt(dpi)} DPI`;
  $("pc-big").textContent = unit === "px" ? `${pair(c.px, "px")} prints ${pair(c.in, "in")} at ${d}.` : unit === "in" ? `${pair(c.in, "in", 3)} is ${pair(c.cm, "cm")}.` : `${pair([w, h], unit, 3)} is ${pair(c.in, "in")}.`;
  $("pc-and").textContent = unit === "px" ? `That is ${pair(c.cm, "cm")}.` : `At ${d} the file needs ${pair(c.px, "px")} (${fmt((c.px[0] * c.px[1]) / 1e6, 1)} megapixels).`;
  const line = (name, text) => { const b = el("button", "plain7", "Copy"); b.type = "button"; b.setAttribute("aria-label", `Copy ${text.replace(/\u00a0/g, " ")}`); b.dataset.copy = text.replace(/\u00a0/g, " "); return [name, text, b]; };
  const list = [["Inches", pair(c.in, "in")], ["Centimeters", pair(c.cm, "cm")], ["Millimeters", pair(c.mm, "mm")]];
  const ruler = `${tape(c.inches[0])}\u00a0×\u00a0${tape(c.inches[1])}\u00a0in`; if (ruler !== list[0][1]) list.splice(1, 0, ["Tape measure", ruler]);
  for (const x of unit === "px" ? [dpi] : [...new Set([dpi, 300, 200, 150])]) list.push([`Pixels at ${fmt(x)} DPI`, pair(c.at(x), "px")]);
  if (unit === "px") for (const x of [300, 200, 150].filter((v) => v !== dpi)) list.push([`Print at ${x} DPI`, pair([w / x, h / x], "in")]);
  rows($("pc-rows"), list.map(([a, b]) => line(a, b)));
  say(`${$("pc-big").textContent} ${$("pc-and").textContent}`);
}
if ($("pc")) {
  sizePair("pc-w", "pc-h", (u) => { $("pc-unit").value = u; unit = u; exact = null; });
  for (const c of document.querySelectorAll("[data-size]")) c.addEventListener("click", () => { const p = parseSize(c.dataset.size); exact = null; $("pc-unit").value = p.unit ?? "in"; $("pc-w").value = p.w; $("pc-h").value = p.h; update(); });
  $("pc-rows").addEventListener("click", (e) => { const b = e.target.closest("[data-copy]"); if (b) copy(b.dataset.copy, b); });
  watch($("pc"), update);
}
