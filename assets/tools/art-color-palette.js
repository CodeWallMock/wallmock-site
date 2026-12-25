// Art color palette: the main colors of a picture with names and codes, a picker, and a palette picture to save.
import { contrast, frameHint, fromHex, hex, luminance, nameOf, palette } from "./palette.js?v=7";
import { baseName, fmt } from "./sizes.js?v=7";
import { $, copy, el, files, openImage, put, save, say, watch } from "./kit.js?v=7";

// the example: what the tool finds in one of our own paintings, for 4, 6 and 8 colors
const EXAMPLE = Object.fromEntries(Object.entries({ 4: "BEBFB7 28 9DAFC2 27 5F6869 25 1B1B10 20", 6: "BEBFB7 27 9DAFC2 24 1B1B10 14 48412B 14 5F6869 13 A47E4C 8", 8: "9DAFC2 25 BEBFB7 24 1B1B10 14 48412B 13 5F6869 8 7C663B 7 A47E4C 6 F1CE92 3" }).map(([n, t]) => { const a = t.split(" "), out = []; for (let i = 0; i < a.length; i += 2) { const h = `#${a[i]}`, c = fromHex(h); out.push({ hex: h, rgb: c, name: nameOf(c), percent: +a[i + 1], share: a[i + 1] / 100 }); } return [n, out]; }));
let art = null, small = null, list = EXAMPLE[6], at = [0.5, 0.5];
const ink = (c) => (contrast(1, luminance(c)) >= contrast(0, luminance(c)) ? "#FFFFFF" : "#000000"), rgbText = (c) => `rgb(${c.join(", ")})`;
const join = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`), names = () => [...new Set(list.map((c) => c.name))];

function swatch(c, note) {
  const chip = el("div", "chip8", el("span", "", c.hex)); chip.style.background = c.hex; chip.style.color = ink(c.rgb);
  const b = el("button", "plain7", "Copy"); b.type = "button"; b.setAttribute("aria-label", `Copy ${c.hex}, ${c.name}`); b.addEventListener("click", () => copy(c.hex, b));
  return el("li", "", chip, el("div", "", el("strong", "", c.name), el("span", "hint7", `${note}`), el("span", "hint7", rgbText(c.rgb))), b);
}
function show() {
  put($("cp-list"), ...list.map((c) => swatch(c, `${c.percent}% of the picture`))); const main = names().slice(0, 3), h = frameHint(list);
  $("cp-big").textContent = art ? `Mostly ${join(main)}.` : "Your picture's colors, with names and codes.";
  $("cp-and").textContent = art ? `Color words for your listing: ${names().join(", ")}.` : "Below is an example, a painting of a pine tree above the sea. Open your own art to replace it.";
  $("cp-frame").textContent = `${art ? "This art" : "The example"} is ${h.tone}. By brightness alone, ${h.most.toLowerCase()} frames draw the clearest outline. ${h.least} frames blend in.${h.tone === "light" ? " A tinted or darker wall shows its edges best." : h.tone === "dark" ? " A light wall shows its edges best." : ""}`;
  $("cp-save").disabled = !art; $("cp-stage-box").hidden = !art;
}
function stage() { const cv = $("cp-stage"), c = cv.getContext("2d"), k = Math.min(1, 720 / small.width, 520 / small.height); cv.width = Math.max(1, Math.round(small.width * k)); cv.height = Math.max(1, Math.round(small.height * k)); c.drawImage(small, 0, 0, cv.width, cv.height); const x = at[0] * cv.width, y = at[1] * cv.height, r = Math.max(9, cv.width / 50); for (const [w, s] of [[5, "#fff"], [2, "#17272b"]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } }
/** The average of a small patch around the marked point. */
function pick() { const x = Math.min(small.width - 1, Math.floor(at[0] * small.width)), y = Math.min(small.height - 1, Math.floor(at[1] * small.height)), a = Math.max(0, x - 1), b = Math.max(0, y - 1), w = Math.min(3, small.width - a), h = Math.min(3, small.height - b), d = small.getContext("2d").getImageData(a, b, w, h).data, s = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) { n++; for (let j = 0; j < 3; j++) s[j] += d[i + j]; } stage(); if (!n) { put($("cp-picked")); say("Nothing there: this spot is see-through."); return; } const v = s.map((q) => Math.round(q / n)), c = { rgb: v, hex: hex(v), name: nameOf(v) }; put($("cp-picked"), swatch(c, "The spot you picked")); say(`${c.name}, ${c.hex}`); }

async function load([f]) {
  $("cp-err").hidden = true; let n = null;
  try { n = await openImage(f); const k = Math.min(1, 900 / Math.max(n.w, n.h)), s = document.createElement("canvas"); s.width = Math.max(1, Math.round(n.w * k)); s.height = Math.max(1, Math.round(n.h * k)); const c = s.getContext("2d", { willReadFrequently: true }); c.imageSmoothingQuality = "high"; c.drawImage(n.img, 0, 0, s.width, s.height); const got = palette(c.getImageData(0, 0, s.width, s.height).data, count()); art = { name: n.name, w: n.w, h: n.h }; small = s; list = got; at = [0.5, 0.5]; }
  catch (e) { $("cp-err").textContent = art ? `${e.message} Still showing ${art.name}.` : e.message; $("cp-err").hidden = false; say($("cp-err").textContent, true); return; } finally { n?.img.close?.(); }
  $("cp-open").textContent = "Open another picture"; $("cp-name").textContent = `${art.name}, ${fmt(art.w)} × ${fmt(art.h)} px`; put($("cp-picked")); show(); stage(); say(`${$("cp-big").textContent} ${$("cp-and").textContent}`, true);
}
const count = () => Number(document.querySelector("[name=cp-n]:checked").value);
function update() { if (small) list = palette(small.getContext("2d").getImageData(0, 0, small.width, small.height).data, count()); else list = EXAMPLE[count()]; show(); if (small) stage(); }

/** A square picture with the art on top and its colors below. */
function board() {
  const S = 2400, m = 120, cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"), n = list.length, g = 28, w = (S - 2 * m - g * (n - 1)) / n, chipH = 380, top = S - m - chipH - 150, k = Math.min((S - 2 * m) / small.width, (top - 2 * m) / small.height);
  c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, S, S); c.imageSmoothingQuality = "high"; const aw = small.width * k, ah = small.height * k; c.drawImage(small, (S - aw) / 2, m + (top - 2 * m - ah) / 2, aw, ah);
  list.forEach((q, i) => { const x = m + i * (w + g); c.fillStyle = q.hex; c.fillRect(x, top, w, chipH); c.strokeStyle = "#d3dbd6"; c.lineWidth = 2; c.strokeRect(x, top, w, chipH); c.textAlign = "center"; c.fillStyle = "#17272b"; let s = 52; do { c.font = `600 ${s}px -apple-system,'Segoe UI',Roboto,Arial,sans-serif`; s -= 2; } while (c.measureText(q.name).width > w && s > 16); c.fillText(q.name, x + w / 2, top + chipH + 70); c.fillStyle = "#54646a"; c.font = `400 ${Math.min(42, w / 6)}px -apple-system,'Segoe UI',Roboto,Arial,sans-serif`; c.fillText(q.hex, x + w / 2, top + chipH + 128); }); return cv;
}
if ($("cp")) {
  files("cp-file", load); const cv = $("cp-stage");
  cv.addEventListener("click", (e) => { const r = cv.getBoundingClientRect(); at = [Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(0.9999, Math.max(0, (e.clientY - r.top) / r.height))]; pick(); });
  cv.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const s = e.shiftKey ? 0.1 : 0.02; at = at.map((v, i) => Math.min(0.9999, Math.max(0, v + d[i] * s))); pick(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  $("cp-copy").addEventListener("click", (e) => copy(list.map((c) => `${c.name}: ${c.hex}, ${rgbText(c.rgb)}, ${c.percent}%`).join("\n"), e.currentTarget));
  $("cp-save").addEventListener("click", () => board().toBlob((b) => { if (b) { save(b, `${baseName(art.name)}-palette.jpg`); say("Palette saved.", true); } }, "image/jpeg", 0.93));
  watch($("cp"), update);
}
