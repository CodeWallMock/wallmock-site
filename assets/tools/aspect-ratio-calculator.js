// Aspect ratio calculator: type a size or open an image, read its ratio, the sizes that fit and what other shapes cut off.
import { FAMILIES, familyName, fmt, number, parseSize, round, shapeOf, trimTo } from "./sizes.js?v=7";
import { $, copy, files, openImage, put, rows, say, watch, wrong } from "./kit.js?v=7";

const pc = (cut) => (cut < 0.0005 ? "under 0.1%" : `${fmt(cut * 100, 1)}%`);
const list = (f, unit, dir) => f[unit].map(([a, b]) => (dir === "landscape" ? `${b}\u00a0×\u00a0${a}` : `${a}\u00a0×\u00a0${b}`));
export const sizesOf = (f, dir) => [["in", 8], ["cm", 6]].map(([u, n]) => { const l = list(f, u, dir).slice(0, n); return l.length ? `${l.join(", ")} ${u}` : ""; }).filter(Boolean).join("; ");
/** 4000 × 5990 has no short ratio, so it is written as 1:1.498; 24 × 36 is 2:3. */
export function ratioText(s) {
  if (s.fit === "exact" && s.family.iso) return s.dir === "landscape" ? "1.414:1" : "1:1.414";
  const [a, b] = s.whole; if (Math.max(a, b) <= 50) return `${a}:${b}`;
  const r = fmt(s.r, 3); return s.dir === "landscape" ? `${r}:1` : `1:${r}`;
}
export function answer(p) {
  const s = shapeOf(p.w, p.h), f = s.family, unit = p.unit ?? (Math.min(p.w, p.h) >= 200 ? "px" : ""), name = p.name ?? `${fmt(p.w, 4)} × ${fmt(p.h, 4)}${unit ? ` ${unit}` : ""}`, near = familyName(f, s.dir), fits = sizesOf(f, s.dir), is = `${name} is ${ratioText(s)}`;
  const off = s.trim.by, much = unit && round(off, unit === "px" ? 0 : 1) > 0 ? `${fmt(off, unit === "px" ? 0 : 1)} ${unit} (${pc(s.cut)})` : pc(s.cut);
  if (s.fit === "exact") return { s, unit, big: `${is}${f.iso ? ", like every A size" : f.name ? ` (${f.name})` : ""}.`, and: `Fits with nothing cut off: ${fits}.` };
  if (s.fit === "almost") return { s, unit, big: `${is}. Print it as ${near}.`, and: `Only ${much} comes off the ${s.trim.side}; nobody will see it. Sizes: ${fits}.` };
  if (s.fit === "close") return { s, unit, big: `${is}. The nearest print shape is ${near}.`, and: `Cut ${much} off the ${s.trim.side} and it fits ${fits}.` };
  const long = fmt(12 * s.r, 1);
  return { s, unit, big: `${is}. No common print size has this shape.`, and: `The nearest is ${near}, and that would cut off ${pc(s.cut)}. Ask your printer for a custom size, for example ${s.dir === "landscape" ? `${long} × 12` : `12 × ${long}`} in.` };
}
function draw(s) {
  const k = 88 / Math.max(s.w, s.h), W = Math.max(2, s.w * k), H = Math.max(2, s.h * k), w = s.trim.w * k, h = s.trim.h * k, x = (96 - W) / 2, y = (96 - H) / 2, r = (a, b, c, d, e) => `<rect x="${a.toFixed(1)}" y="${b.toFixed(1)}" width="${c.toFixed(1)}" height="${d.toFixed(1)}" ${e}/>`;
  $("ar-draw").innerHTML = r(x, y, W, H, 'fill="#e9c9c1" stroke="#a1331f" stroke-width="1"') + (s.fit === "none" ? "" : r(x + (W - w) / 2, y + (H - h) / 2, w, h, 'fill="#e4eae1" stroke="#17272b" stroke-width="1.5"'));
}

let last = null, fileName = "";
function other() {
  if (!last) return;
  const v = number($("ar-new").value), wide = $("ar-side").value === "wide", { s, unit } = last, dp = unit === "px" ? 0 : 2;
  if (!(v > 0) || v > 1e6) { $("ar-other").textContent = "Enter a number above 0."; return; }
  const o = wide ? (v * s.h) / s.w : (v * s.w) / s.h;
  $("ar-other").textContent = `${fmt(wide ? v : o, dp)} wide × ${fmt(wide ? o : v, dp)} high${unit ? ` ${unit}` : ""}`;
}
function update() {
  const text = $("ar-size").value, p = parseSize(text), bad = !p || Math.max(p.w, p.h) > 1e6;
  wrong("ar-size", bad); $("ar-err").hidden = !bad; $("ar-out").classList.toggle("old7", bad);
  for (const c of document.querySelectorAll("[data-size]")) c.setAttribute("aria-pressed", String(c.dataset.size === text));
  if (bad) { $("ar-err").textContent = text.trim() ? `"${text.trim().slice(0, 30)}" is not a size I can read. Type two numbers above 0 with an x between them, like 24x36, or a paper size like A4.` : "Type two numbers with an x between them, like 24x36."; say($("ar-err").textContent); last = null; $("ar-copy").disabled = true; return; }
  const a = answer(p); last = { ...a, p }; $("ar-copy").disabled = false;
  $("ar-big").textContent = (fileName ? `${fileName}: ` : "") + a.big; $("ar-and").textContent = a.and; draw(a.s);
  rows($("ar-rows"), a.s.others.filter((o) => o.cut < 0.5).slice(0, 6).map(({ f, cut }) => [familyName(f, a.s.dir), sizesOf({ in: f.in.filter((_, i) => i < 4), cm: f.iso ? f.cm.slice(0, 4) : f.in.length ? [] : f.cm.slice(0, 3) }, a.s.dir), cut < 1e-4 ? "Nothing" : `${pc(cut)} of the ${trimTo(p.w, p.h, f).side}`]));
  other(); say(`${a.big} ${a.and}`);
}
if ($("ar")) {
  $("ar-size").addEventListener("input", () => { fileName = ""; });
  $("ar-size").addEventListener("focus", (e) => e.target.select());
  for (const c of document.querySelectorAll("[data-size]")) c.addEventListener("click", () => { fileName = ""; $("ar-size").value = c.dataset.size; update(); });
  files("ar-file", async ([f]) => {
    try { const i = await openImage(f); i.img.close?.(); $("ar-size").value = `${i.w} x ${i.h} px`; fileName = i.name.length > 28 ? `${i.name.slice(0, 25)}...` : i.name; update(); }
    catch (e) { $("ar-err").textContent = e.message; $("ar-err").hidden = false; say(e.message, true); }
  });
  $("ar-copy").addEventListener("click", (e) => copy(`${last.big}\n${last.and}`, e.currentTarget));
  watch($("ar"), update);
}
