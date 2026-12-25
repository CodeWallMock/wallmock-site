// Home page, WallMock 7. The first screen is WallMock in small: one large photo and the sheet of 25. A frame button changes all 25, a small
// photo is shown large, and the visitor's own artwork hangs in five rooms at once (it never leaves the device). The angled rooms further
// down use the same artwork. No library, no scroll listener. Without JavaScript the page shows the first photo, the sheet and every word.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { rooms: ROOMS, designs: DESIGNS, mix: MIX, hang: HANG, angled: ANGLED, ratio: RATIO } = JSON.parse($("#home-data").textContent);
const calm = matchMedia("(prefers-reduced-motion: reduce)"), phone = matchMedia("(max-width: 860px)");
const DESIGN = { saguaro: ["Desert", "a desert and cactus watercolour"], horse: ["Horse", "a painting of a dark horse in fog"], magnolia: ["Magnolia", "a magnolia still life"], sail: ["Sailing boat", "a painting of a sailing boat at dusk"], sun: ["Boho sun", "a boho sun print"] };
const ROOM = { sofa: ["cream sofa", "a cream sofa living room, seen at an angle"], lounge: ["green lounge", "a dark green lounge, seen at an angle"], stripe: ["navy stripes", "a living room with navy striped cushions"], blush: ["green velvet sofa", "a blush living room with a green velvet sofa"], rust: ["rust cushions", "a warm living room with rust cushions"], bed: ["oak bedroom", "an oak bedroom, seen at an angle"], dining: ["classic dining room", "a classic dining room, seen at an angle"] };
const SAMPLE = { sofa: "an abstract shapes print", lounge: "a cream flower still life", bed: "a misty blue hills panorama", dining: "a painting of a sailing boat at dusk" };
const FRAME = { oak: "Natural oak", walnut: "Walnut", black: "Black", white: "White", gold: "Gold", silver: "Silver", espresso: "Espresso", navy: "Custom navy" };
const MAT = { printoak: "natural oak", printblack: "black" };
const PRODUCT = { printoak: "Natural oak framed print with a mat", printblack: "Black framed print with a mat", canvas: "Stretched canvas", metal: "Metal print" };
const LOCAL = "It stays on your device, nothing is uploaded.", TRIMMED = "Trimmed to fit this example. In WallMock your artwork keeps its full shape.", MISSED = "That photo did not load. Please try again.";
const press = (list, on) => list.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));

/* ---- pictures ---- */
const SIZES = { large: [800, 1400], sheet: [774, 1032, 1677], angled: [800, 1280] };
const picture = (name, like, alt) => {
  const i = new Image(), w = SIZES[name.split("-")[0]], file = (v) => `/assets/home-7/${name}-${v}.webp`;
  i.decoding = "async"; i.sizes = like.sizes; i.srcset = w.map((v) => `${file(v)} ${v}w`).join(", "); i.src = file(w[0]); i.width = like.getAttribute("width"); i.height = like.getAttribute("height"); i.alt = alt; return i;
};
// A photo starts to load when the pointer rests on its button (or a finger touches it), so the change feels instant.
const kept = new Map(), early = (name, like) => { if (!kept.has(name) && !navigator.connection?.saveData) kept.set(name, picture(name, like, "")); };
const warm = (b, load) => { let wait; b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") wait = setTimeout(load, 70); }); b.addEventListener("pointerleave", () => clearTimeout(wait)); b.addEventListener("pointerdown", load); };

/* ---- the visitor's artwork ---- */
let art = null;   // { bitmap, ratio }
const near = (list) => [...list].sort((a, b) => Math.abs(Math.log(RATIO[a] / art.ratio)) - Math.abs(Math.log(RATIO[b] / art.ratio)))[0];
const trimmed = (k) => Math.abs(art.ratio / RATIO[k] - 1) > 0.03;
// A rectangle w x h drawn onto four corners [top left, top right, bottom right, bottom left] (CSS pixels).
const toQuad = (w, h, [a, b, c, d]) => {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1];
  const den = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
  const m = [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(9)).join()})`;
};
const long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Lays one artwork on the canvas in a photo. It reaches a hair over the edge, so no line of the sample shows around it; one clear pixel all around keeps
// slanted edges smooth.
const lay = (c, box) => {
  const W = box.clientWidth, H = box.clientHeight; if (!W || !art) return;
  const p = [0, 2, 4, 6].map((i) => [c.at[i] * W, c.at[i + 1] * H]), o = Math.max(0.35, long(p[0], p[2]) * 0.0012), way = (a, b) => { const l = long(a, b); return [(a[0] - b[0]) / l * o, (a[1] - b[1]) / l * o]; };
  const q = p.map((v, i) => { const m = way(v, p[(i + 3) % 4]), n = way(v, p[(i + 1) % 4]); return [v[0] + m[0] + n[0], v[1] + m[1] + n[1]]; });
  const w = Math.round(Math.max(long(q[0], q[1]), long(q[3], q[2]), long(q[0], q[3]) * c.ratio, long(q[1], q[2]) * c.ratio) * Math.min(devicePixelRatio, 3)), h = Math.round(w / c.ratio);
  if (c.width !== w + 2 || c.height !== h + 2 || c.of !== art.bitmap) {
    c.width = w + 2; c.height = h + 2; c.of = art.bitmap; const b = art.bitmap, k = Math.max(w / b.width, h / b.height), x = c.getContext("2d"); x.beginPath(); x.rect(1, 1, w, h); x.clip(); x.imageSmoothingQuality = "high"; x.drawImage(b, 1 + (w - b.width * k) / 2, 1 + (h - b.height * k) / 2, b.width * k, b.height * k);
  }
  c.style.transform = `${toQuad(w, h, q)} translate(-1px, -1px)`;
};
const hung = (at, ratio) => { const c = document.createElement("canvas"); c.at = at; c.ratio = ratio; c.setAttribute("aria-hidden", "true"); return c; };
const boxes = new ResizeObserver((list) => { for (const { target } of list) for (const c of $$(":scope>.layer7>canvas", target)) lay(c, target); });

// Puts a finished photo (with the visitor's artwork on it) into a box: one short cross-fade.
const put = (box, img, arts) => {
  const old = $$(":scope>.layer7", box), next = document.createElement("div"), done = () => old.forEach((o) => o.remove()); next.className = "layer7"; next.append(img, ...arts); arts.forEach((c) => lay(c, box)); old.at(-1).after(next);
  if (calm.matches || !next.animate) done(); else next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" }).finished.then(done, done);
};
// Loads every photo that changes, then shows all of them at the same moment. The newest choice wins. true = shown, false = a photo did not load.
const changer = () => { let turn = 0; return async (jobs) => {
  const id = ++turn; for (const j of jobs) j.box.toggleAttribute("data-busy", true);
  try { await Promise.all(jobs.map((j) => j.img.decode())); } catch { if (id === turn) { for (const j of jobs) j.box.removeAttribute("data-busy"); return false; } return; }
  if (id !== turn) return; for (const j of jobs) { j.box.removeAttribute("data-busy"); put(j.box, j.img, j.arts); } return true;
}; };

/* ---- the first screen ---- */
const stage = (() => {
  const box = $(".stage7"), large = $("[data-large]", box), sheet = $("[data-sheet]", box), now = $("[data-now]", box), looks = $$("[data-look]", box), like = $("img", large), sheetLike = $("img", sheet), change = changer();
  let at = { room: "lounge", design: "horse", look: "mixed" }, seen = { ...at }, column = null, view = null;   // column: where the visitor's artwork hangs; view: the photo opened over the sheet on a phone
  const said = document.createElement("p"); said.className = "sr"; said.setAttribute("role", "status"); box.append(said);
  const look = (s) => (s.look === "mixed" ? MIX[s.room] : s.look), name = (s) => `large-${s.room}-${s.design}-${look(s)}`, own = (s) => art && s.design === column;
  const words = (s) => `${own(s) ? "Your artwork" : DESIGN[s.design][0]}, ${ROOM[s.room][0]}, ${(s.look === "mixed" ? MIX[s.room] : s.look)} frame`;
  const alt = (s) => `${FRAME[look(s)]} floating frame canvas mockup of ${own(s) ? "your artwork" : DESIGN[s.design][1]} in ${ROOM[s.room][1]}`;
  const photo = (s, b) => ({ box: b, img: picture(name(s), like, alt(s)), arts: own(s) ? [hung(HANG[`${s.room}-${s.design}`][1], RATIO[s.design])] : [] });
  const all = (s) => ({ box: sheet, img: picture(`sheet-${s.look}`, sheetLike, `25 listing photos on one sheet: ${art ? "your artwork and four other designs" : "a desert, a horse, a magnolia, a sailing boat and a boho sun"}, each in the same five rooms`), arts: art ? ROOMS.map((r) => hung(HANG[`${r}-${column}`][0], RATIO[column])) : [] });
  // The 25 photos: one tab stop, arrow keys move between them.
  const group = document.createElement("div"); group.className = "tiles7"; group.setAttribute("role", "group");
  const tiles = ROOMS.flatMap((room) => DESIGNS.map((design) => { const b = document.createElement("button"); b.type = "button"; b.room = room; b.design = design; return b; }));
  const mark = () => { for (const b of tiles) { const on = b.room === at.room && b.design === at.design; b.tabIndex = on ? 0 : -1; if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); b.setAttribute("aria-label", words({ ...at, room: b.room, design: b.design })); } press(looks, looks.find((b) => b.dataset.look === at.look)); };
  const paint = async (whole, tell) => {
    mark(); const jobs = [photo(at, large)]; if (whole) jobs.push(all(at)); if (view) jobs.push(photo(at, view.box));
    const ok = await change(jobs); if (ok) { seen = { ...at }; now.textContent = words(at); if (view) view.now.textContent = words(at); said.textContent = tell ?? `Shown large: ${words(at)}`; }
    if (ok === false) { at = { ...seen }; mark(); said.textContent = MISSED; } return ok;
  };
  // On a phone the large photo is above the sheet. The photo opens where the visitor is, over the sheet, in exactly the same place: nothing moves. Only when its upper edge would be hidden behind the menu row, the page goes up to it.
  const close = () => { if (!view) return; const { el } = view; view = null; group.inert = false; el.remove(); tiles.find((b) => b.tabIndex === 0).focus({ preventScroll: true }); };
  const open = () => {
    const el = document.createElement("div"), b = document.createElement("div"), foot = document.createElement("div"), p = document.createElement("p"), back = document.createElement("button"), first = document.createElement("div");
    el.className = "spot7"; b.className = "box7"; first.className = "layer7"; p.textContent = words(at); back.type = "button"; back.className = "btn ghost"; back.textContent = "Back to all 25 photos"; back.addEventListener("click", close);
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); }); b.append(first); foot.append(p, back); el.append(b, foot); sheet.append(el); group.inert = true; view = { el, box: b, now: p }; boxes.observe(b); back.focus({ preventScroll: true });
    const top = $(".top").getBoundingClientRect().bottom; if (el.getBoundingClientRect().top < top - 1) scrollBy({ top: $(".count7").getBoundingClientRect().top - top - 12, behavior: "instant" });
  };
  const pick = (b) => { const same = b.room === at.room && b.design === at.design; if (same && !phone.matches) return; at = { ...at, room: b.room, design: b.design }; if (phone.matches) open(); paint(); };
  tiles.forEach((b, i) => {
    b.addEventListener("click", () => pick(b)); warm(b, () => early(name({ ...at, room: b.room, design: b.design }), like));
    b.addEventListener("keydown", (e) => {
      const n = DESIGNS.length, c = i % n, to = { ArrowLeft: c ? i - 1 : i, ArrowRight: c < n - 1 ? i + 1 : i, ArrowUp: i - n, ArrowDown: i + n, Home: i - c, End: i - c + n - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const t = tiles[to]; if (!t || t === b) return;
      if (phone.matches) { tiles.forEach((x) => { x.tabIndex = x === t ? 0 : -1; }); t.focus(); } else { t.focus(); pick(t); }
    });
  });
  const named = () => group.setAttribute("aria-label", `25 listing photos. Arrow keys move from photo to photo${phone.matches ? ", Enter shows one large" : "; the photo you reach is shown large"}.`); named(); phone.addEventListener("change", () => { named(); if (!phone.matches) close(); });
  group.append(...tiles); sheet.append(group); mark(); boxes.observe(large); boxes.observe(sheet);
  looks.forEach((b) => {
    b.addEventListener("click", () => { if (b.dataset.look === at.look) return; at = { ...at, look: b.dataset.look }; paint(true, `All 25 photos: ${b.dataset.look === "mixed" ? "each room has its own frame" : `${b.dataset.look} frame`}. Shown large: ${words(at)}`); });
    const load = () => { const s = { ...at, look: b.dataset.look }; early(`sheet-${s.look}`, sheetLike); early(name(s), like); }; warm(b, load); b.addEventListener("focus", load);
  });
  return { box, zones: [large, sheet], use: () => { column = art ? near(DESIGNS) : null; if (art) at = { ...at, design: column }; return paint(true); }, note: () => trimmed(column) };
})();

/* ---- the angled rooms ---- */
const side = (() => {
  const box = $("[data-angled]"), view = $("[data-view]", box), now = $("[data-now]", box), rooms = $$("[data-room]", box), looks = $$("[data-look]", box), like = $("img", view), change = changer();
  let at = { room: "sofa", look: "walnut" }, seen = { ...at };
  const kind = (l) => (l.startsWith("print") ? "print" : l === "canvas" || l === "metal" ? l : "frame"), named = (s) => PRODUCT[s.look] ?? `${FRAME[s.look]} floating frame`, words = (s) => `${art ? "Your artwork: " : ""}${named(s)}, ${ROOM[s.room][0]}`;
  const mark = () => { press(rooms, rooms.find((b) => b.dataset.room === at.room)); press(looks, looks.find((b) => b.dataset.look === at.look)); };
  const paint = async () => {
    const what = `${art ? "your artwork" : SAMPLE[at.room]} in ${ROOM[at.room][1]}`, alt = MAT[at.look] ? `Framed print mockup in ${MAT[at.look]} with a mat: ${what}` : `${named(at)}${PRODUCT[at.look] ? "" : " canvas"} mockup of ${what}`;
    mark(); const ok = await change([{ box: view, img: picture(`angled-${at.room}-${at.look}`, like, alt), arts: art ? [hung(ANGLED[at.room][kind(at.look)], RATIO[at.room])] : [] }]);
    if (ok) { seen = { ...at }; now.textContent = words(at); } if (ok === false) { at = { ...seen }; mark(); say(box, MISSED); } return ok;
  };
  boxes.observe(view);
  for (const b of rooms) { b.addEventListener("click", () => { if (b.dataset.room === at.room) return; at = { ...at, room: b.dataset.room }; paint(); notes(); }); warm(b, () => early(`angled-${b.dataset.room}-${at.look}`, like)); }
  for (const b of looks) { b.addEventListener("click", () => { if (b.dataset.look === at.look) return; at = { ...at, look: b.dataset.look }; paint(); }); warm(b, () => early(`angled-${at.room}-${b.dataset.look}`, like)); }
  return { box, zones: [view], use: () => { if (art) at = { ...at, room: near(Object.keys(ANGLED)) }; return paint(); }, note: () => trimmed(at.room) };
})();

/* ---- one artwork for both places: chosen with a button, or dropped on a photo ---- */
function say(box, t) { $("[data-say]", box).textContent = t; }
function notes() { for (const p of [stage, side]) say(p.box, art && p.note() ? TRIMMED : LOCAL); }
const take = async (file, box) => {
  if (!file) return; if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 25 * 1048576) return say(box, "Please choose a JPG, PNG or WebP under 25 MB.");
  let b; try { b = await createImageBitmap(file); const k = Math.min(1, 1800 / Math.max(b.width, b.height)); if (k < 1) { const s = await createImageBitmap(b, { resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: "high" }); b.close(); b = s; } }
  catch { return say(box, "That file could not be opened. Please choose a JPG, PNG or WebP."); }
  art = { bitmap: b, ratio: b.width / b.height }; for (const x of $$("[data-back]")) x.hidden = false; stage.use(); side.use(); notes();
};
for (const { box, zones } of [stage, side]) {
  const input = $("input[type=file]", box), files = (e) => e.dataTransfer?.types.includes("Files"), over = (on) => zones.forEach((z) => z.toggleAttribute("data-over", on)); let deep = 0;
  input.addEventListener("change", () => { const f = input.files?.[0]; input.value = ""; take(f, box); });
  $("[data-back]", box).addEventListener("click", () => { if (!art) return; art = null; for (const x of $$("[data-back]")) x.hidden = true; stage.use(); side.use(); notes(); input.focus({ preventScroll: true }); });
  box.addEventListener("dragenter", (e) => { if (files(e)) { e.preventDefault(); deep++; over(true); } });
  box.addEventListener("dragover", (e) => { if (files(e)) e.preventDefault(); });
  box.addEventListener("dragleave", (e) => { if (files(e) && --deep <= 0) { deep = 0; over(false); } });
  box.addEventListener("drop", (e) => { if (!files(e)) return; e.preventDefault(); deep = 0; over(false); take(e.dataTransfer.files[0], box); });
}
document.body.classList.add("on7");   // everything above works: now the controls are shown
