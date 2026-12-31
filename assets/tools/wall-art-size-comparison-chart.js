// Wall art size chart maker: the sizes you sell, all in one true scale, over a sofa or side by side, saved as a listing picture.
import { fmt, parseSize, sizeText, toIn } from "./sizes.js?v=7";
import { drawFurniture, furniture, widthVerdict } from "./furniture.js?v=7";
import { $, files, openImage, rows, save, say, watch, wrong } from "./kit.js?v=7";

const MAX = 8, SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif", CEILING = 96;
let unit = "in", art = null, shown = null;
const DEFAULTS = { in: "24x16, 36x24, 48x32, 60x40", cm: "60x40, 90x60, 120x80, 150x100" };
const isDefault = (t) => Object.values(DEFAULTS).includes(t.trim());

/** Reads the list. A size may carry its own unit (24x36 in, 50x70 cm, A3); the rest use the chosen one. */
export function readSizes(text, u) {
  const parts = String(text).split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean), good = [], bad = [], seen = new Set();
  for (const t of parts) { const p = parseSize(t), un = p && (p.unit === null ? u : p.unit), w = p && toIn(p.w, un), h = p && toIn(p.h, un); if (!p || un === "px" || !(w >= 2 && h >= 2 && w <= 120 && h <= 120)) { bad.push(t); continue; } const key = `${w.toFixed(3)}x${h.toFixed(3)}`; if (seen.has(key)) continue; seen.add(key); good.push({ w: p.w, h: p.h, unit: un, wi: w, hi: h }); }
  return { good, bad };
}
const nb = (t) => t.replace(/ (×|in|cm)/g, "\u00a0$1").replace(/× /g, "×\u00a0");
const inCm = (s) => { const c = s.unit === "in" ? s : { w: fmt(s.wi, 1), h: fmt(s.hi, 1) }; const inch = s.unit === "in" ? `${fmt(c.w)} × ${fmt(c.h)} in` : `${c.w} × ${c.h} in`, cm = s.unit === "in" ? `${fmt(s.wi * 2.54, 0)} × ${fmt(s.hi * 2.54, 0)} cm` : sizeText(s.w, s.h, s.unit, "as typed"); return { inch: nb(inch), cm: nb(cm) }; };
export const label = (s, u) => { const t = inCm(s); return u === "in" ? [t.inch, t.cm] : [t.cm, t.inch]; };

/** One panel per size, all in one scale: art hangs in the middle of the usual gap over the furniture, or centered at 57 in on a bare wall. */
export function hang(sizes, f) {
  const gap = f.gap ? (f.gap[0] + f.gap[1]) / 2 : 0;
  return sizes.map((s) => { const bottom = f.w ? f.h + gap : Math.max(4, 57 - s.hi / 2), share = f.w ? s.wi / f.w : null; return { ...s, bottom, top: bottom + s.hi, share, verdict: share === null ? null : widthVerdict(share), tall: bottom + s.hi > CEILING }; });
}

function paintArt(c, x, y, w, h, line) {
  c.save(); c.shadowColor = "rgba(40,36,28,.28)"; c.shadowBlur = line * 5; c.shadowOffsetY = line * 2; c.fillStyle = "#fff"; c.fillRect(x, y, w, h); c.restore();
  if (art) { const r = w / h, a = art.w / art.h, sw = a > r ? art.h * r : art.w, sh = a > r ? art.h : art.w / r; c.imageSmoothingQuality = "high"; c.drawImage(art.img, (art.w - sw) / 2, (art.h - sh) / 2, sw, sh, x, y, w, h); }
  else { c.fillStyle = "#dfe6db"; c.fillRect(x, y, w, h); }
  c.strokeStyle = "#17272b"; c.lineWidth = line; c.strokeRect(x, y, w, h);
}
function fitText(c, text, max, size, style, family) { let s = size; do { c.font = `${style} ${s}px ${family}`; s -= 1; } while (c.measureText(text).width > max && s > 8); }

export function draw(cv, W, H, o) {
  cv.width = W; cv.height = H; const c = cv.getContext("2d"), m = Math.round(W * 0.045), n = o.sizes.length, big = W * (n > 6 ? 0.032 : n > 4 ? 0.036 : 0.04), sub = big * 0.78, labelH = big * 2.6;
  c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, W, H); c.textAlign = "center"; c.textBaseline = "alphabetic"; let y = m;
  if (o.title) { c.fillStyle = "#17272b"; fitText(c, o.title, W - 2 * m, W * 0.052, "400", SERIF); y += W * 0.045; c.fillText(o.title, W / 2, y); y += W * 0.032; }
  const foot = W * 0.026, bottom = H - m - foot * 1.6, f = o.furn; c.fillStyle = "#54646a"; const note = `Drawn to scale. Sizes without a frame.${o.side || !f.w ? "" : ` ${f.name[0].toUpperCase()}${f.name.slice(1)} ${fmt(f.w, 0)} in (${fmt(f.w * 2.54, 0)} cm) wide.`}`; fitText(c, note, W - 2 * m, foot, "400", SANS); c.fillText(note, W / 2, H - m);
  const areaW = W - 2 * m, areaH = bottom - y, line = Math.max(1.5, W / 800);
  const text = (s, cx, ty, max) => { const [a, b] = label(s, o.unit); c.textAlign = "center"; c.fillStyle = "#17272b"; fitText(c, a, max, big, "600", SANS); c.fillText(a, cx, ty + big * 1.15); c.fillStyle = "#54646a"; fitText(c, b, max, sub, "400", SANS); c.fillText(b, cx, ty + big * 1.15 + sub * 1.3); };
  if (o.side) { // rows of sizes standing on a common line
    let best = null; const min = W * 0.17, gap = W * 0.03, list = [...o.sizes].sort((a, b) => a.wi * a.hi - b.wi * b.hi);
    for (let r = 1; r <= Math.min(3, n); r++) { const per = Math.ceil(n / r), rowsOf = []; for (let i = 0; i < n; i += per) rowsOf.push(list.slice(i, i + per)); const ok = (k) => rowsOf.every((q) => q.reduce((s, a) => s + Math.max(a.wi * k, min), 0) + gap * (q.length - 1) <= areaW) && rowsOf.reduce((s, q) => s + Math.max(...q.map((a) => a.hi)) * k + labelH, 0) + gap * (rowsOf.length - 1) <= areaH; let lo = 0, hi = 200; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; if (ok(k)) lo = k; else hi = k; } if (!best || lo > best.k) best = { k: lo, rowsOf }; }
    const { k, rowsOf } = best, used = rowsOf.reduce((s, q) => s + Math.max(...q.map((a) => a.hi)) * k + labelH, 0) + gap * (rowsOf.length - 1); let yy = y + (areaH - used) / 2;
    for (const q of rowsOf) { const h = Math.max(...q.map((a) => a.hi)) * k, w = q.reduce((s, a) => s + Math.max(a.wi * k, min), 0) + gap * (q.length - 1); let x = m + (areaW - w) / 2; for (const a of q) { const cw = Math.max(a.wi * k, min); paintArt(c, x + (cw - a.wi * k) / 2, yy + h - a.hi * k, a.wi * k, a.hi * k, line); text(a, x + cw / 2, yy + h, cw + gap * 0.8); x += cw + gap; } yy += h + labelH + gap; }
    return;
  }
  const hung = hang(o.sizes, f), inW = Math.max(f.w * 1.14, ...hung.map((a) => a.wi * 1.12), 50), inH = Math.max(f.w ? f.h + 30 : 70, ...hung.map((a) => a.top + 6)), g = W * 0.022; let best = null;
  for (let cols = 1; cols <= n; cols++) { const rs = Math.ceil(n / cols), cw = (areaW - g * (cols - 1)) / cols, ch = (areaH - g * (rs - 1)) / rs - labelH, k = Math.min(cw / inW, ch / inH); if (k > 0 && (!best || k > best.k + 1e-9)) best = { cols, rs, k }; }
  const { cols, rs, k } = best, cw = Math.min((areaW - g * (cols - 1)) / cols, inW * k * 1.35), ch = inH * k, usedH = rs * (ch + labelH) + g * (rs - 1), y0 = y + (areaH - usedH) / 2;
  hung.forEach((a, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), x0 = m + (areaW - inRow * cw - g * (inRow - 1)) / 2 + (i % cols) * (cw + g), top = y0 + row * (ch + labelH + g), floor = top + ch; c.fillStyle = "#ece8de"; c.fillRect(x0, top, cw, ch); c.fillStyle = "#d9d2c3"; c.fillRect(x0, floor - ch * 0.05, cw, ch * 0.05); const fl = floor - ch * 0.025; if (f.w) drawFurniture(c, f.id, x0 + (cw - f.w * k) / 2, fl, f.w, f.h, k); paintArt(c, x0 + (cw - a.wi * k) / 2, fl - a.top * k, a.wi * k, a.hi * k, line); text(a, x0 + cw / 2, floor, cw); });
}

const why = (a, f) => { if (a.share === null) return a.tall ? "Reaches above an 8 ft ceiling" : "Centered at eye level, 57 in up"; const p = `${fmt(a.share * 100, 0)}%, ${a.verdict}`; const pair = a.share < 0.36 ? [3, 2].find((n) => { const s = (n * a.wi + (n - 1) * 3) / f.w; return s >= 0.595 && s <= 0.755; }) : a.share < 0.5 && (2 * a.wi + 3) / f.w <= 0.755 && (2 * a.wi + 3) / f.w >= 0.595 ? 2 : 0; return `${p}${pair ? `. Hang ${pair === 2 ? "a pair" : "three"}` : ""}${a.tall ? ". Too tall for an 8 ft (244 cm) ceiling" : ""}`; };
function state() { const side = document.querySelector("[name=sc-view]:checked").value === "side", base = furniture($("sc-furn").value), w = parseFloat(String($("sc-fw").value).replace(",", ".")), wi = unit === "cm" ? w / 2.54 : w; return { side, furn: base.w ? { ...base, w: wi > 0 ? wi : NaN } : base }; }
const picture = () => (document.querySelector("[name=sc-shape]:checked").value === "wide" ? [3000, 2250] : [2400, 2400]);

function update(e) {
  const id = e?.target?.id;
  if (id === "sc-unit" && $("sc-unit").value !== unit) { const from = unit; unit = $("sc-unit").value; const t = $("sc-sizes").value; if (isDefault(t)) $("sc-sizes").value = DEFAULTS[unit]; else $("sc-sizes").value = t.split(/([\n,;]+)/).map((p, i) => { const s = i % 2 ? null : parseSize(p); return s && s.unit === null ? `${p.trimEnd()} ${from}` : p; }).join(""); const v = parseFloat($("sc-fw").value); if (v > 0) $("sc-fw").value = fmt(unit === "cm" ? v * 2.54 : v / 2.54, 0); }
  unit = $("sc-unit").value; $("sc-fw-label").textContent = `Its width, ${unit}`;
  if (id === "sc-furn") { const f = furniture($("sc-furn").value); if (f.w) $("sc-fw").value = fmt(unit === "cm" ? f.w * 2.54 : f.w, 0); }
  const { side, furn } = state(), r = readSizes($("sc-sizes").value, unit), sizes = r.good.slice(0, MAX), widthBad = !side && furn.id !== "none" && !(furn.w >= 12 && furn.w <= 240);
  if (art && sizes.length) { const wide = art.w > art.h * 1.02, tall = art.h > art.w * 1.02; for (const s of sizes) if ((wide && s.h > s.w) || (tall && s.w > s.h)) { [s.w, s.h] = [s.h, s.w]; [s.wi, s.hi] = [s.hi, s.wi]; } }
  $("sc-furn-box").hidden = side; $("sc-fw-box").hidden = furn.id === "none"; const msg = [];
  if (!sizes.length) msg.push("Type at least one size, like 24x36, 50x70 cm or A3."); else if (r.bad.length) msg.push(`Left out: ${r.bad.slice(0, 3).map((b) => `"${b.slice(0, 20)}"`).join(", ")}. Write sizes like 24x36, 50x70 cm or A3, from 2 to 120 in.`);
  if (r.good.length > MAX) msg.push(`Only the first ${MAX} sizes are drawn.`); if (widthBad) msg.push("Enter a furniture width from 12 to 240 in (30 to 610 cm).");
  $("sc-err").textContent = msg.join(" "); $("sc-err").hidden = !msg.length; wrong("sc-sizes", !sizes.length || r.bad.length > 0); wrong("sc-fw", widthBad);
  const stop = !sizes.length || widthBad; $("sc-out").classList.toggle("old7", stop); $("sc-save").disabled = stop; if (stop) { say(msg.join(" ")); return; }
  const o = (shown = { sizes, unit, side, furn, title: $("sc-title").value.trim() }), [W, H] = picture(); draw($("sc-canvas"), 1200, Math.round((1200 * H) / W), o);
  const hung = hang(sizes, furn), name = (s) => label(s, unit)[0]; let big, and = "";
  if (side) { big = `${sizes.length} size${sizes.length > 1 ? "s" : ""}, drawn to one scale.`; and = "Buyers see at a glance how much larger the next size is."; }
  else if (!furn.w) { big = `${sizes.length} size${sizes.length > 1 ? "s" : ""} on a bare wall, drawn to one scale.`; and = "Each one hangs with its middle at eye level, 57 in (145 cm) from the floor."; }
  else { const right = hung.filter((a) => a.verdict === "right"), ok = (right.some((a) => !a.tall) ? right.filter((a) => !a.tall) : right).sort((a, b) => Math.abs(a.share - 0.67) - Math.abs(b.share - 0.67)), want = unit === "in" ? `${fmt(furn.w * 0.6, 0)} to ${fmt(furn.w * 0.75, 0)} in` : `${fmt(furn.w * 0.6 * 2.54, 0)} to ${fmt(furn.w * 0.75 * 2.54, 0)} cm`; big = ok.length ? (ok[0].tall ? `${name(ok[0])} has the right width, but it is too tall for an 8 ft (244 cm) ceiling.` : `${name(ok[0])} suits this ${furn.name} best.`) : `None of these sizes suits this ${furn.name} alone.`; and = ok.length ? `It fills ${fmt(ok[0].share * 100, 0)}% of the width. The usual guide is 60 to 75%, here ${want}.` : `The usual guide is 60 to 75% of the width, here ${want}.`; }
  $("sc-big").textContent = big; $("sc-and").textContent = and; $("sc-canvas").setAttribute("aria-label", `Size chart: ${sizes.map(name).join(", ")}${side || !furn.w ? "" : ` over a ${furn.name}`}, drawn to one scale`);
  $("sc-table").hidden = side; rows($("sc-rows"), hung.map((a) => [name(a), label(a, unit)[1], why(a, furn)])); $("sc-px").textContent = `${fmt(W)} × ${fmt(H)} px`;
  say(`${big} ${and}`);
}
if ($("sc")) {
  files("sc-art", async ([f]) => { $("sc-aerr").hidden = true; try { const n = await openImage(f); art?.img.close?.(); art = n; $("sc-aname").textContent = `${n.name.length > 30 ? `${n.name.slice(0, 27)}...` : n.name}, cut to each shape`; $("sc-aclear").hidden = false; update(); } catch (e) { $("sc-aerr").textContent = e.message; $("sc-aerr").hidden = false; say(e.message, true); } });
  $("sc-aclear").addEventListener("click", () => { art?.img.close?.(); art = null; $("sc-aname").textContent = "Optional. Nothing is uploaded."; $("sc-aclear").hidden = true; $("sc-art").focus({ preventScroll: true }); update(); });
  $("sc-save").addEventListener("click", () => { const c = document.createElement("canvas"), [W, H] = picture(); draw(c, W, H, shown); const jpg = !!art; c.toBlob((b) => { if (!b) { say("Could not save the chart. Try a smaller image or another device.", true); return; } save(b, `wall-art-size-chart.${jpg ? "jpg" : "png"}`); say("Chart saved.", true); }, jpg ? "image/jpeg" : "image/png", 0.93); });
  watch($("sc"), update);
}
