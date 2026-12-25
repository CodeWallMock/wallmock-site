// Print resolution checker: pixels in, a plain verdict out, then every size with its DPI and what it cuts off.
import { band, cutShare, familyName, fmt, largest, long2short, number, orientation, ownSizes, parseSize, printAt, shapeOf, sizeText, toIn } from "./sizes.js?v=7";
import { $, copy, el, files, openImage, put, rows, say, watch, wrong } from "./kit.js?v=7";

const POPULAR = { in: [[5, 7], [8, 10], [11, 14], [12, 12], [12, 16], [12, 18], [16, 20], [16, 24], [18, 24], [20, 20], [20, 30], [24, 36], [30, 40], [40, 60], [12, 36], [20, 60]], cm: [[21, 29.7], [29.7, 42], [30, 30], [30, 40], [40, 50], [40, 60], [42, 59.4], [50, 50], [50, 70], [59.4, 84.1], [60, 80], [60, 90], [70, 100], [84.1, 118.9], [30, 90], [50, 150]] };
const CLS = { excellent: "ok7", good: "ok7", fair: "mid7", low: "low7" };
const nb = (t) => t.replace(/ (×|in|cm|px|DPI)\b/g, "\u00a0$1").replace(/× /g, "×\u00a0");
const dpiCell = (s) => [el("span", CLS[s.band.id], s.band.label), ` ${Math.round(s.dpi)}`];

/** The verdict and both lists for a file of w × h pixels. unit is what the visitor wants to read; a shape sold only in the other unit uses that one. */
export function check(w, h, unit) {
  const shape = shapeOf(w, h), f = shape.family, dir = orientation(w, h), u = f[unit].length ? unit : unit === "in" ? "cm" : "in";
  const own = ownSizes(w, h, u), name = (s) => nb(sizeText(s.a, s.b, s.unit, dir)), a = largest(own, 300), b = largest(own, 200), c = largest(own, 150);
  const other = POPULAR[unit].map(([x, y]) => ({ a: x, b: y, unit, ...printAt(w, h, x, y, unit) })).filter((s) => s.cut > 0.004 && s.cut < 0.35 && cutShare(long2short(s.a, s.b), f.b / f.a) > 0.004);
  let big, and = "";
  const first = shape.fit === "none" ? "" : shape.fit === "close" ? `First cut it to ${familyName(f, dir)}: ${fmt(shape.cut * 100, 1)}% of the ${shape.trim.side} goes. ` : "";
  if (shape.fit === "none") { const long = Math.max(w, h) / 300, short = Math.min(w, h) / 300; big = `No common print size has this shape. Sharp up to ${nb(`${fmt(dir === "landscape" ? long : short, 1)} × ${fmt(dir === "landscape" ? short : long, 1)} in`)} as a custom size.`; and = "The sizes below cut a visible part off."; }
  else if (a && b !== a) big = `Sharp up to ${name(a)}. Good up to ${name(b)}.`;
  else if (a) big = `Sharp up to ${name(a)}.`;
  else if (b) big = `Good up to ${name(b)}, but not sharp enough for close-up viewing.`;
  else if (c) big = `Only fair, and only up to ${name(c)}.`;
  else big = "Too small to sell as a print.";
  if (!and) {
    if (c && c !== b) and = `${name(c)} is only fair at ${nb(`${Math.round(c.dpi)} DPI`)}: fine for a large print seen from across the room, soft up close.`;
    else if (!c && own.length) { const s = own.find((x) => toIn(x.b, x.unit) >= 10) ?? own[0]; and = `For ${name(s)} at 300 DPI you need ${nb(pixels(s, 300, dir))}. Yours is ${nb(`${fmt(w)} × ${fmt(h)} px`)}.`; }
    else and = c === own.at(-1) ? `That is the largest common size of this shape.` : `The next size up falls under 150 DPI.`;
    and = first + and;
  }
  return { shape, own, other, big, and, dir, name };
}
export function pixels(s, dpi, dir) { const l = Math.round(toIn(Math.max(s.a, s.b), s.unit) * dpi), k = Math.round(toIn(Math.min(s.a, s.b), s.unit) * dpi); return dir === "landscape" ? `${fmt(l)} × ${fmt(k)} px` : `${fmt(k)} × ${fmt(l)} px`; }

let last = null, file = "";
function lookup() {
  const p = parseSize($("pr-want").value), out = $("pr-need");
  if (!p || p.unit === "px") { put(out, "Type a print size like 24x36, 50x70 cm or A3."); return; }
  const u = p.unit ?? $("pr-unit").value, s = { a: Math.min(p.w, p.h), b: Math.max(p.w, p.h), unit: u }, dir = orientation(p.w, p.h);
  const line = (d) => `${d} DPI: ${nb(pixels(s, d, dir))}`, kids = [el("strong", "", nb(sizeText(p.w, p.h, u, "square"))), el("br"), line(300), el("br"), line(200), el("br"), line(150)];
  if (last) { const q = printAt(last.w, last.h, s.a, s.b, u); kids.push(el("br"), "Your file gives ", el("span", CLS[q.band.id], `${Math.round(q.dpi)} DPI (${q.band.label.toLowerCase()})`), q.cut > 0.004 ? ` with ${fmt(q.cut * 100, 1)}% cut off.` : " with nothing cut off."); }
  put(out, ...kids);
}
function update() {
  const w = number($("pr-w").value), h = number($("pr-h").value), ok = (v) => Number.isInteger(v) && v >= 1 && v <= 200000, unit = $("pr-unit").value, bad = !ok(w) || !ok(h);
  wrong("pr-w", !ok(w)); wrong("pr-h", !ok(h)); $("pr-err").hidden = !bad; $("pr-out").classList.toggle("old7", bad); $("pr-copy").disabled = bad;
  if (bad) { last = null; $("pr-err").textContent = "Enter the width and height in whole pixels, for example 4000 and 6000."; say($("pr-err").textContent); lookup(); return; }
  const r = check(w, h, unit); last = { ...r, w, h };
  $("pr-big").textContent = r.big; $("pr-and").textContent = r.and; $("pr-file").textContent = `${file ? `${file}: ` : ""}${nb(`${fmt(w)} × ${fmt(h)} px`)}, ${r.shape.fit === "exact" || r.shape.fit === "almost" ? familyName(r.shape.family, r.dir) : `nearest to ${familyName(r.shape.family, r.dir)}`}`;
  $("pr-own-head").textContent = r.shape.fit === "exact" || r.shape.fit === "almost" ? "Your shape: nothing is cut off" : `Nearest shape: ${fmt(r.shape.cut * 100, 1)}% is cut off`;
  rows($("pr-own"), r.own.map((s) => [r.name(s), dpiCell(s)]));
  $("pr-other-box").hidden = !r.other.length; $("pr-none").hidden = !!r.other.length;
  rows($("pr-other"), r.other.map((s) => [r.name(s), dpiCell(s), `${fmt(s.cut * 100, 1)}%`]));
  lookup(); say(`${r.big} ${r.and}`);
}
const asText = () => { const r = last, line = (s) => `${r.name(s)}: ${Math.round(s.dpi)} DPI, ${s.band.label.toLowerCase()}${s.cut > 0.004 ? `, ${fmt(s.cut * 100, 1)}% cut off` : ""}`; return [`${fmt(r.w)} × ${fmt(r.h)} px`, `${r.big} ${r.and}`, "", ...r.own.map(line), ...(r.other.length ? ["", "Other shapes", ...r.other.map(line)] : [])].join("\n").replace(/\u00a0/g, " "); };
if ($("pr")) {
  for (const id of ["pr-w", "pr-h"]) $(id).addEventListener("input", () => { file = ""; const p = parseSize($(id).value); if (p && p.unit !== "cm" && p.unit !== "in") { $("pr-w").value = p.w; $("pr-h").value = p.h; } });
  files("pr-image", async ([f]) => {
    $("pr-ferr").hidden = true;
    try { const i = await openImage(f); i.img.close?.(); $("pr-w").value = i.w; $("pr-h").value = i.h; file = i.name.length > 32 ? `${i.name.slice(0, 29)}...` : i.name; update(); }
    catch (e) { $("pr-ferr").textContent = e.message; $("pr-ferr").hidden = false; say(e.message, true); }
  });
  $("pr-copy").addEventListener("click", (e) => copy(asText(), e.currentTarget));
  watch($("pr"), update);
}
