// Browser widget for /tools/aspect-ratio-calculator/: width and height -> exact ratio, nearest standard print ratio and
// a same-ratio size. The page ships the static answer for 4000 x 6000 px; this recalculates from the form.
// seo-14: the "same ratio at this width" default is a real size for the unit (2000 px, 16 in, 40 cm) and follows a unit change
// until the visitor types their own width; the examples use existing room photos, never the visitor’s dimensions in a URL.
import { analyse, scaleTo } from "./aspect-ratio.js?v=1";

const $ = (id) => document.getElementById(id);
const w = $("arc-w"), h = $("arc-h"), unit = $("arc-unit"), sum = $("arc-sum"), body = $("arc-rows"), nw = $("arc-nw"), nout = $("arc-nout");
const WIDTH_DEFAULT = { px: "2000", in: "16", cm: "40" };
let lastUnit = unit.value;

const row = (a, b) => { const tr = document.createElement("tr"), th = document.createElement("th"), td = document.createElement("td"); th.scope = "row"; th.textContent = a; td.textContent = b; tr.append(th, td); return tr; };

// The photos are fixed examples. Only the calculator result describes the exact input.
const examples = {
  wide: ["panoramic-3x1-framed-canvas-black-floating-frame-living-room-mountains", "A mountain panorama in a black floating frame above a cream sofa.", "Framed canvas", "3:1 panorama"],
  landscape: ["framed-canvas-black-floating-frame-living-room-dark-horse-in-fog", "A dark horse in mist in a black floating frame above a leather sofa.", "Framed canvas", "Landscape"],
  square: ["framed-print-natural-oak-frame-white-mat-entryway-square-fig", "A square fig print with a white mat and oak frame above a bench.", "Framed print", "Square"],
  tall: ["tall-1x3-framed-canvas-natural-oak-floating-frame-hallway-heron-in-fog", "A tall heron painting in a natural oak floating frame in a hallway.", "Natural oak", "1:3 portrait"]
};
const shots = $("ratio-shots"), label = $("ratio-example");
const originals = shots ? Array.from(shots.children) : [];
let showing = "portrait";
function showExample(width, height) {
  if (!shots || !label) return;
  const key = width === height ? "square" : width / height >= 2.5 ? "wide" :
    height / width >= 2.5 ? "tall" : width > height ? "landscape" : "portrait";
  if (key === showing) return;
  showing = key;
  const example = examples[key];
  if (!example) {
    shots.replaceChildren(...originals);
    label.textContent = "2:3 examples made with WallMock";
  } else {
    const [file, alt, product, shape] = example;
    const figure = (name, description, caption) => {
      const next = originals[0].cloneNode(true);
      const img = next.querySelector("img");
      img.alt = description;
      img.src = "/assets/mockups/premium/" + name + ".webp";
      next.querySelector("figcaption").textContent = caption;
      return next;
    };
    const photos = [figure(file, alt, product)];
    if (key === "tall") photos.push(figure("tall-1x3-framed-canvas-black-floating-frame-bathroom-heron-in-fog",
      "The same tall heron in a black floating frame above a bath.", "Black frame"));
    if (key === "square") photos.push(figure(file, "Detail of the white mat and oak frame around the fig print.", "Frame detail"));
    shots.replaceChildren(...photos);
    label.textContent = shape + (photos.length > 1 ? " examples" : " example") + " made with WallMock";
  }
  shots.dataset.shape = key;
}

function render() {
  const W = Number(w.value), H = Number(h.value), u = unit.value;
  let a;
  try { a = analyse(W, H); } catch { sum.textContent = "Enter a width and a height above zero."; sum.className = "summary tool-err"; body.replaceChildren(); nout.textContent = ""; showExample(2, 3); return; }
  showExample(W, H);
  sum.className = "summary";
  sum.textContent = a.nearest.exact ? `${W} × ${H} ${u} is exactly ${a.nearest.id}.` : `${W} × ${H} ${u} is closest to ${a.nearest.id}, ${a.nearest.offPct}% off.`;
  body.replaceChildren(row("Exact ratio", a.exact ?? "no simple whole-number ratio"), row("Decimal (long ÷ short)", String(a.decimal)), row("Orientation", a.orientation),
    row("Nearest standard ratio", `${a.nearest.id}${a.nearest.exact ? " (exact)" : ` (${a.nearest.offPct}% off)`}`), row("Sizes in that family", a.nearest.sizes), row("Next closest", `${a.next.id} (${a.next.offPct}% off)`));
  const v = Number(nw.value);
  nout.textContent = v > 0 ? (() => { const s = scaleTo(W, H, "w", v), sh = u === "px" ? Math.round(s.h) : s.h; return `Same ratio at ${s.w} ${u} wide: ${s.w} × ${sh} ${u}.`; })() : "";
}
for (const el of [w, h, nw]) el.addEventListener("input", render);
unit.addEventListener("change", () => { if (nw.value === WIDTH_DEFAULT[lastUnit]) nw.value = WIDTH_DEFAULT[unit.value]; lastUnit = unit.value; render(); });
$("arc").addEventListener("submit", (e) => e.preventDefault());
render();
addEventListener("pageshow", render);
