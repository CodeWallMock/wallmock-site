// Printable size pack: one artwork -> crops for the sizes buyers frame, one crop for one size, or two or three panels. Everything happens in the browser.
import { ISO, baseName, crop, cutShare, familyById, familyName, fmt, largest, long2short, number, orientation, panels, printAt, round, sheet, toIn } from "./sizes.js?v=7";
import { withDpi, zip } from "./zip.js?v=7";
import { $, copy, el, files, openImage, put, rows, save, say, watch, wrong } from "./kit.js?v=7";

const FILE = { "1:1": "1x1", "4:5": "4x5", "11:14": "11x14", "17:22": "letter", "3:4": "3x4", "5:7": "5x7", "ISO A": "A-sizes", "7:10": "7x10", "2:3": "2x3", "1:2": "1x2", "1:3": "1x3" };
const MAX_SIDE = 16384, MAX_AREA = 200e6, WORD = { 2: "Two", 3: "Three" };
let art = null, small = null, cards = [], busy = false;
const spot = {}; // where each crop sits, kept per shape while other choices change

const mode = () => document.querySelector("[name=sp-mode]:checked").value, border = () => document.querySelector("[name=sp-fit]:checked").value === "border";
const type = () => (document.querySelector("[name=sp-type]:checked").value === "png" ? ["image/png", "png"] : ["image/jpeg", "jpg"]);
const nameOf = (f, dir) => (f.iso ? "A sizes" : familyName(f, dir));
const ratio = (f, dir) => (dir === "landscape" ? f.b / f.a : f.a / f.b);
const fail = (text) => { $("sp-err").textContent = text; $("sp-err").hidden = !text; if (text) say(text, true); };

/** What one shape does to the artwork: the part that is kept, or the sheet with a white border. */
function plan(id) {
  const f = familyById(id), dir = orientation(art.w, art.h) === "landscape" ? "landscape" : "portrait", r = ratio(f, dir), s = spot[id] ?? (spot[id] = { x: 0.5, y: 0.5, zoom: 1 }), one = mode() === "one";
  const c = border() ? null : crop(art.w, art.h, r, s.x, s.y, one ? s.zoom : 1), sh = border() ? sheet(art.w, art.h, r) : null, w = c ? c.w : sh.w, h = c ? c.h : sh.h;
  const u = f.in.length ? "in" : "cm", list = f[u].map(([a, b]) => ({ a, b, unit: u, ...printAt(w, h, a, b, u) })), best = largest(list, 200) ?? largest(list, 150), name = nameOf(f, dir), whole = cutShare(long2short(art.w, art.h), f.b / f.a);
  const size = best && (f.iso ? Object.keys(ISO).find((n) => ISO[n][0] === best.a) : `${fmt(dir === "landscape" ? best.b : best.a)} × ${fmt(dir === "landscape" ? best.a : best.b)} ${u}`);
  return { id, f, dir, s, c, sh, w, h, name, cut: c ? 1 - (1 - whole) * (one ? s.zoom ** 2 : 1) : 0, best: best ? `${best.dpi >= 199.5 ? "Good" : "Fair"} up to ${size} (${Math.round(best.dpi)} DPI)` : "Too few pixels for a sharp print", file: `${baseName(art.name)}-${FILE[id]}` };
}

function drawCard(card) {
  const p = card.plan, cv = card.canvas, k = Math.min(300 / Math.max(p.sh ? p.sh.w : art.w, 1), 230 / (p.sh ? p.sh.h : art.h)) * 2, W = p.sh ? p.sh.w : art.w, H = p.sh ? p.sh.h : art.h;
  cv.width = Math.max(2, Math.round(W * k)); cv.height = Math.max(2, Math.round(H * k)); card.k = k;
  const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height);
  if (p.sh) { x.drawImage(small, p.sh.x * k, p.sh.y * k, art.w * k, art.h * k); x.strokeStyle = "#6d7d7b"; x.lineWidth = 2; x.strokeRect(1, 1, cv.width - 2, cv.height - 2); return; }
  x.drawImage(small, 0, 0, cv.width, cv.height); const c = p.c, [a, b, w, h] = [c.x, c.y, c.w, c.h].map((v) => v * k);
  if (c.w < art.w || c.h < art.h) { x.fillStyle = "rgba(255,255,255,.72)"; x.beginPath(); x.rect(0, 0, cv.width, cv.height); x.rect(a, b, w, h); x.fill("evenodd"); x.strokeStyle = "#17272b"; x.lineWidth = 3; x.strokeRect(a + 1.5, b + 1.5, Math.max(1, w - 3), Math.max(1, h - 3)); }
}
function fillCard(card) {
  const p = (card.plan = plan(card.id)); drawCard(card);
  const lost = p.cut * 100;
  card.info.textContent = `${fmt(p.w)} × ${fmt(p.h)} px. ${p.sh ? (p.sh.w === art.w && p.sh.h === art.h ? "No border needed." : "Whole picture, white border.") : lost < 0.05 ? "Nothing cut off." : `${fmt(lost, 1)}% cut off.`}`;
  card.prints.textContent = `${p.best}.`;
  card.canvas.setAttribute("aria-label", p.sh ? `Your picture on a ${p.name} sheet with a white border` : lost < 0.05 ? `${p.name}: the whole picture is kept` : `${p.name}: the part of your picture that is kept`);
  const room = { x: p.c && p.c.w < art.w, y: p.c && p.c.h < art.h };
  for (const a of ["x", "y"]) { card[a].box.hidden = !room[a]; card[a].input.value = String(Math.round(p.s[a] * 100)); card[a].input.setAttribute("aria-valuetext", `${Math.round(p.s[a] * 100)}%`); }
}
function makeCard(id) {
  const card = { id, canvas: el("canvas"), info: el("p", "hint7 info7"), prints: el("p", "hint7") }, name = nameOf(familyById(id), orientation(art.w, art.h));
  card.canvas.setAttribute("role", "img");
  const slider = (axis, label) => { const input = el("input"); input.type = "range"; input.min = "0"; input.max = "100"; input.setAttribute("aria-label", `${name}: ${label}`); input.addEventListener("input", (e) => { e.stopPropagation(); spot[id][axis] = Number(input.value) / 100; fillCard(card); summary(); }); const box = el("label", "move7", el("span", "", label), input); card[axis] = { box, input }; return box; };
  const one = el("button", "plain7", "Save this one"); one.type = "button"; one.setAttribute("aria-label", `Save ${name}`); one.addEventListener("click", () => run([card], false));
  let from = null;
  card.canvas.addEventListener("pointerdown", (e) => { const c = card.plan.c; if (!c || (e.pointerType !== "mouse" && mode() !== "one")) return; from = { px: e.clientX, py: e.clientY, x: c.x, y: c.y, k: art.w / card.canvas.getBoundingClientRect().width }; card.canvas.setPointerCapture(e.pointerId); e.preventDefault(); });
  card.canvas.addEventListener("pointermove", (e) => { if (!from) return; const c = card.plan.c, rx = art.w - c.w, ry = art.h - c.h, lim = (v) => Math.min(1, Math.max(0, v)); if (rx) spot[id].x = lim((from.x + (e.clientX - from.px) * from.k) / rx); if (ry) spot[id].y = lim((from.y + (e.clientY - from.py) * from.k) / ry); fillCard(card); summary(); });
  for (const t of ["pointerup", "pointercancel"]) card.canvas.addEventListener(t, () => { from = null; });
  card.node = el("div", "card7", el("h3", "", name), card.canvas, slider("x", "Left to right"), slider("y", "Top to bottom"), card.info, card.prints, one);
  return card;
}

/** Two or three panels: sizes for the workshop and pieces for the file. */
function split() {
  const w = number($("sp-w").value), h = number($("sp-h").value), gap = number($("sp-gap").value), n = Number(document.querySelector("[name=sp-count]:checked").value), hide = document.querySelector("[name=sp-hide]:checked").value === "window", u = $("sp-unit").value;
  const ok = w > 0 && w <= 2000 && h > 0 && h <= 2000, gapOk = gap >= 0 && gap * (n - 1) < w * 0.6; wrong("sp-w", !(w > 0 && w <= 2000)); wrong("sp-h", !(h > 0 && h <= 2000)); wrong("sp-gap", !gapOk);
  if (!ok) return { error: "Enter the width and height of the finished print, above 0 and up to 2,000." };
  if (!gapOk) return { error: "Enter a gap of 0 or more that is much smaller than the picture." };
  const one = hide ? (w - (n - 1) * gap) / n : w / n, wide = hide ? w : w + (n - 1) * gap;
  return { w, h, gap, n, hide, u, one, wide, at: Array.from({ length: n }, (_, i) => i * (one + gap)), lost: hide ? ((n - 1) * gap) / w : 0, parts: art ? panels(art.w, art.h, n, gap / w, hide ? "window" : "even") : null };
}
function drawSplit(s) {
  const cv = $("sp-stage"), W = 1200, k = W / s.wide, H = Math.max(40, Math.round(s.h * k)); cv.width = W; cv.height = Math.min(1500, H); const x = cv.getContext("2d"); x.fillStyle = "#f3f5f1"; x.fillRect(0, 0, cv.width, cv.height);
  s.at.forEach((left, i) => { const X = left * k, w = s.one * k; if (art) { const p = s.parts[i], q = small.width / art.w; x.drawImage(small, p.x * q, 0, p.w * q, small.height, X, 0, w, H); } else { x.fillStyle = "#c9d6c6"; x.fillRect(X, 0, w, H); x.fillStyle = "#17272b"; x.font = "600 44px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(i + 1), X + w / 2, Math.min(H, 1500) / 2); } });
  cv.setAttribute("aria-label", `${WORD[s.n]} panels as they hang on the wall, with the gaps`);
}

function summary() {
  const m = mode(), big = $("sp-big"), and = $("sp-and");
  if (m === "panels") {
    const s = split(); $("sp-perr").hidden = !s.error; $("sp-out").classList.toggle("old7", !!s.error);
    if (s.error) { $("sp-perr").textContent = s.error; $("sp-go").disabled = true; say(s.error); return; }
    big.textContent = `${WORD[s.n]} panels of ${fmt(s.one)} × ${fmt(s.h)} ${s.u}, ${fmt(s.wide)} ${s.u} wide on the wall.`;
    and.textContent = s.hide ? `Lines run straight across the gaps. ${fmt(s.lost * 100, 1)}% of the picture is left out behind them.` : "The whole picture is kept. The gaps make it wider on the wall.";
    if (art) { const p = s.parts[0], dpi = Math.min(p.w / toIn(s.one, s.u), art.h / toIn(s.h, s.u)); and.textContent += ` ${Math.round(dpi)} DPI at this size${dpi < 149.5 ? ", too low for a sharp print" : ""}.`; }
    rows($("sp-list"), s.at.map((v, i) => [`Panel ${i + 1}`, `${fmt(s.one)} × ${fmt(s.h)} ${s.u}`, `${fmt(v)} ${s.u}`])); drawSplit(s);
  } else {
    $("sp-out").classList.remove("old7"); $("sp-perr").hidden = true;
    const n = cards.length, cut = cards.filter((c) => c.plan.cut > 0.0005).length;
    if (!art) { big.textContent = m === "one" ? "One crop, made for the size you print." : "One picture in, one file per shape out."; and.textContent = "Open your artwork to see every crop before you save it."; }
    else if (!n) { big.textContent = "Choose at least one shape."; and.textContent = ""; }
    else if (m === "one") { const p = cards[0].plan; big.textContent = `${p.name}: ${fmt(p.w)} × ${fmt(p.h)} px.`; and.textContent = p.sh ? "The whole picture is kept, with white around it." : p.cut < 5e-4 ? "Your picture already has this shape. Nothing is cut off." : `${fmt(p.cut * 100, 1)}% of the picture is cut off. Drag the picture or use the sliders to choose what stays.`; }
    else { big.textContent = `${n} file${n > 1 ? "s" : ""} ready${cut ? `, ${cut} of them cropped` : ""}.`; and.textContent = border() ? "Every file shows the whole picture with white around it." : cut ? "Move a slider under a picture to choose what stays." : "Nothing is cut off."; }
  }
  $("sp-go").disabled = busy || !art || (m !== "panels" && !cards.length); $("sp-go").textContent = busy ? "Working..." : m === "one" ? "Save the file" : "Download the ZIP";
  say(`${big.textContent} ${and.textContent}`);
}
function update() {
  if (busy) return;
  const m = mode(); for (const k of ["pack", "one", "panels"]) $(`sp-${k}`).hidden = m !== k;
  $("sp-fits").hidden = m === "panels"; $("sp-split").hidden = m !== "panels"; $("sp-start").hidden = m === "panels" || !!art; $("sp-zoom-box").hidden = !art || border();
  const ids = !art || m === "panels" ? [] : m === "one" ? [$("sp-shape").value] : [...document.querySelectorAll("[name=sp-ratio]:checked")].map((i) => i.value);
  if (m === "one" && art) spot[ids[0]] = { x: 0.5, y: 0.5, ...spot[ids[0]], zoom: 100 / Number($("sp-zoom").value) };
  if (ids.join() + m !== cards.key) { cards = ids.map(makeCard); cards.key = ids.join() + m; put($("sp-cards"), ...cards.map((c) => c.node)); }
  $("sp-cards").classList.toggle("one7", m === "one"); $("sp-cards").hidden = !cards.length; cards.forEach(fillCard); summary();
}

/** Draws one file at full size and checks that the browser really drew it (phones refuse very large pictures without a word). */
async function make(w, h, paint, [mime, ext]) {
  const big = new Error(`${fmt(w)} × ${fmt(h)} px is more than this browser can make. Try a computer, or a smaller file.`);
  if (w > MAX_SIDE || h > MAX_SIDE || w * h > MAX_AREA) throw big;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (!x) throw big;
  x.fillStyle = "#fff"; x.fillRect(w - 1, h - 1, 1, 1); let seen = 0; try { seen = x.getImageData(w - 1, h - 1, 1, 1).data[3]; } catch {} if (!seen) throw big;
  if (mime === "image/jpeg" || paint.white) x.fillRect(0, 0, w, h); else x.clearRect(0, 0, w, h);
  x.imageSmoothingEnabled = false; paint(x);
  const blob = await new Promise((r) => c.toBlob(r, mime, 0.95)); c.width = c.height = 0; if (!blob || blob.type !== mime) throw big;
  return withDpi(new Uint8Array(await blob.arrayBuffer()));
}
const wholePaint = (p) => { const f = p.sh ? (x) => x.drawImage(art.img, p.sh.x, p.sh.y) : (x) => x.drawImage(art.img, p.c.x, p.c.y, p.c.w, p.c.h, 0, 0, p.c.w, p.c.h); f.white = !!p.sh; return f; };
async function run(list, zipped) {
  if (busy || !art) return; fail(""); busy = true; summary(); const t = type(), done = []; let last = "";
  try {
    const jobs = mode() === "panels" ? (() => { const s = split(); if (s.error) throw new Error(s.error); return s.parts.map((p, i) => ({ w: p.w, h: p.h, paint: (x) => x.drawImage(art.img, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h), file: `${baseName(art.name)}-panel-${i + 1}-of-${s.n}` })); })() : list.map(({ plan: p }) => ({ w: p.w, h: p.h, paint: wholePaint(p), file: p.file }));
    for (const [i, j] of jobs.entries()) { $("sp-and").textContent = `Making file ${i + 1} of ${jobs.length}...`; await new Promise((r) => setTimeout(r, 0)); done.push({ name: `${j.file}.${t[1]}`, data: await make(j.w, j.h, j.paint, t) }); }
    const total = done.reduce((s, d) => s + d.data.length, 0), size = `${fmt(total / 1048576, total < 10485760 ? 1 : 0)} MB`;
    if (zipped) { save(new Blob(zip(done), { type: "application/zip" }), `${baseName(art.name)}-${mode() === "panels" ? "panels" : "size-pack"}.zip`); last = `Saved ${done.length} files in one ZIP, ${size}.`; } else { save(new Blob([done[0].data], { type: t[0] }), done[0].name); last = `Saved ${done[0].name}, ${size}.`; }
  } catch (e) { fail(e.message || "The files could not be made. Try a smaller picture."); }
  busy = false; summary(); $("sp-done").textContent = last; $("sp-done").hidden = !last; if (last) say(last, true);
}
async function load([f]) {
  if (busy) return; fail(""); $("sp-done").hidden = true;
  let next = null; try { next = await openImage(f); } catch (e) { fail(art ? `${e.message} Still showing ${art.name}.` : e.message); return; }
  art?.img.close?.(); art = next; for (const k in spot) delete spot[k];
  const k = Math.min(1, 1200 / Math.max(art.w, art.h)); small = document.createElement("canvas"); small.width = Math.max(1, Math.round(art.w * k)); small.height = Math.max(1, Math.round(art.h * k)); const x = small.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, small.width, small.height); x.drawImage(art.img, 0, 0, small.width, small.height);
  $("sp-name").textContent = `${art.name}, ${fmt(art.w)} × ${fmt(art.h)} px`; $("sp-open").textContent = "Open another picture"; $("sp-zoom").value = "100"; shape("w"); cards.key = ""; update();
}
/** With a picture open the print keeps its shape: one side typed, the other follows. */
function shape(from) { if (!art) return; const v = number($(from === "w" ? "sp-w" : "sp-h").value); if (!(v > 0)) return; if (from === "w") $("sp-h").value = String(round((v * art.h) / art.w, 2)); else $("sp-w").value = String(round((v * art.w) / art.h, 2)); }

if ($("sp")) {
  files("sp-file", load); $("sp-w").addEventListener("input", () => shape("w")); $("sp-h").addEventListener("input", () => shape("h"));
  $("sp-go").addEventListener("click", () => run(cards, mode() !== "one"));
  $("sp-copy").addEventListener("click", (e) => { const s = split(); if (!s.error) copy([$("sp-big").textContent, ...s.at.map((v, i) => `Panel ${i + 1}: ${fmt(s.one)} × ${fmt(s.h)} ${s.u}, left edge at ${fmt(v)} ${s.u}`)].join("\n"), e.currentTarget); });
  $("sp").addEventListener("input", (e) => { if (e.target.id !== "sp-file") $("sp-done").hidden = true; });
  const open = () => { const v = { "#one-size": "one", "#panels": "panels" }[location.hash]; if (v) document.querySelector(`[name=sp-mode][value="${v}"]`).checked = true; return v; };
  open(); addEventListener("hashchange", () => { if (open()) update(); });
  watch($("sp"), update);
}
