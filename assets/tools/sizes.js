// Print sizes, shapes and the sums behind the free tools. Pure functions: nothing here touches the page, a file or the network.
export const CM = 2.54;
const INCH = { in: 1, cm: 1 / CM, mm: 1 / (CM * 10) };
export const toIn = (v, unit) => v * INCH[unit];
export const fromIn = (v, unit) => v / INCH[unit];

/** Rounds half up without binary drift: 14.85 gives 14.9 at one decimal, 1.005 gives 1.01 at two. */
export const round = (v, dp = 0) => { const k = 10 ** dp; return Math.round(v * k * (1 + 1e-12)) / k; };
/** 1234.5 -> "1,234.5"; never a trailing zero. */
export const fmt = (v, dp = 2) => round(v, dp).toLocaleString("en-US", { maximumFractionDigits: dp });

// A sizes in centimeters, short side first.
export const ISO = { A6: [10.5, 14.8], A5: [14.8, 21], A4: [21, 29.7], A3: [29.7, 42], A2: [42, 59.4], A1: [59.4, 84.1], A0: [84.1, 118.9] };

// Shapes that print sizes come in, short side first, with the sizes sold in each. ISO has no whole-number ratio.
export const FAMILIES = [
  { id: "1:1", a: 1, b: 1, in: [[8, 8], [10, 10], [12, 12], [16, 16], [20, 20], [24, 24], [30, 30], [36, 36]], cm: [[20, 20], [30, 30], [40, 40], [50, 50], [60, 60], [70, 70]] },
  { id: "4:5", a: 4, b: 5, in: [[4, 5], [8, 10], [16, 20], [24, 30], [32, 40], [40, 50]], cm: [[24, 30], [40, 50], [80, 100]] },
  { id: "11:14", a: 11, b: 14, in: [[11, 14], [22, 28]], cm: [] },
  { id: "17:22", name: "US letter", a: 17, b: 22, in: [[8.5, 11], [17, 22]], cm: [] },
  { id: "3:4", a: 3, b: 4, in: [[6, 8], [9, 12], [12, 16], [18, 24], [24, 32], [30, 40], [36, 48]], cm: [[30, 40], [45, 60], [60, 80], [75, 100], [90, 120]] },
  { id: "5:7", a: 5, b: 7, in: [[5, 7], [10, 14], [20, 28]], cm: [[25, 35], [50, 70]] },
  { id: "ISO A", iso: true, a: 1, b: Math.SQRT2, in: [], cm: Object.values(ISO).slice(1) },
  { id: "7:10", a: 7, b: 10, in: [[7, 10], [14, 20], [21, 30], [28, 40]], cm: [[35, 50], [70, 100]] },
  { id: "2:3", a: 2, b: 3, in: [[4, 6], [8, 12], [12, 18], [16, 24], [20, 30], [24, 36], [32, 48], [40, 60]], cm: [[20, 30], [40, 60], [60, 90], [80, 120], [100, 150]] },
  { id: "1:2", a: 1, b: 2, in: [[10, 20], [12, 24], [18, 36], [20, 40], [24, 48], [30, 60]], cm: [[30, 60], [40, 80], [50, 100], [60, 120]] },
  { id: "1:3", a: 1, b: 3, in: [[8, 24], [10, 30], [12, 36], [16, 48], [20, 60], [24, 72]], cm: [[20, 60], [30, 90], [40, 120], [50, 150]] },
];
export const familyById = (id) => FAMILIES.find((f) => f.id === id);

const UNITS = { in: "in", inch: "in", inches: "in", '"': "in", "”": "in", "″": "in", "''": "in", cm: "cm", centimeters: "cm", centimetres: "cm", mm: "mm", millimeters: "mm", millimetres: "mm", px: "px", pixel: "px", pixels: "px", pix: "px" };
/** "4,000" is four thousand, "30,5" is thirty and a half. NaN when it is not a number. */
export function number(text) {
  let s = String(text ?? "").trim().replace(/[\s\u00a0]/g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ""); else s = s.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

/** Reads a size as people type it: 24x36, 24" x 36", 60 × 90 cm, 8.5 by 11, A4, a3 landscape, 4,000 x 6,000 px. null when it is not a size. */
export function parseSize(text) {
  const s = String(text ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  const iso = /^(?:din |iso )?(a[0-6])(?: (landscape|portrait|sideways))?$/.exec(s);
  if (iso) { const n = iso[1].toUpperCase(), [a, b] = ISO[n]; return iso[2] && iso[2] !== "portrait" ? { w: b, h: a, unit: "cm", name: n } : { w: a, h: b, unit: "cm", name: n }; }
  if (/^(us )?letter$/.test(s)) return { w: 8.5, h: 11, unit: "in", name: "US letter" };
  const u = `(${Object.keys(UNITS).sort((x, y) => y.length - x.length).join("|")})?\\.?`;
  const m = new RegExp(`^([\\d.,]+) ?${u} ?(?:x|×|\\*|by|:|/) ?([\\d.,]+) ?${u}$`).exec(s);
  if (!m) return null;
  const w = number(m[1]), h = number(m[3]);
  if (!(w > 0 && h > 0)) return null;
  const unit = UNITS[m[4]] ?? UNITS[m[2]] ?? null;
  const iso2 = unit === "cm" && Object.entries(ISO).find(([, [a, b]]) => (a === w && b === h) || (a === h && b === w));
  return { w, h, unit, name: iso2 ? iso2[0] : null };
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** Smallest whole numbers with the same ratio, for sides with up to four decimals: 8.5 × 11 gives [17, 22]. */
export function reduce(w, h) {
  const a = Math.round(w * 1e4), b = Math.round(h * 1e4), g = gcd(a, b);
  return [a / g, b / g];
}
export const orientation = (w, h) => (w === h ? "square" : w > h ? "landscape" : "portrait");
const ratioOf = (f) => f.b / f.a;
/** Share of the picture that is cut off when one shape has to fill another (long ÷ short of each). */
export const cutShare = (r1, r2) => 1 - Math.min(r1, r2) / Math.max(r1, r2);
export const long2short = (w, h) => Math.max(w, h) / Math.min(w, h);
/** A shape's name in the direction of the picture: 2:3 upright, 3:2 sideways. */
export const familyName = (f, dir = "portrait") => (f.iso ? "A size" : f.name ? f.name : dir === "landscape" ? `${f.b}:${f.a}` : f.id);

/**
 * The print shape nearest to a width and height.
 * fit: "exact" (the same shape), "almost" (under 0.4% cut, nobody sees it), "close" (up to 12% cut) or "none".
 */
export function shapeOf(w, h) {
  const r = long2short(w, h), dir = orientation(w, h), [a, b] = reduce(w, h);
  const list = FAMILIES.map((f) => ({ f, cut: cutShare(r, ratioOf(f)) })).sort((x, y) => x.cut - y.cut);
  const { f, cut } = list[0];
  const same = f.iso ? isIsoSize(w, h) : Math.min(a, b) === f.a && Math.max(a, b) === f.b;
  return { w, h, r, dir, whole: [a, b], family: f, cut, fit: same ? "exact" : cut < 0.004 ? "almost" : cut <= 0.12 ? "close" : "none", trim: trimTo(w, h, f), others: list };
}
const isIsoSize = (w, h) => Object.values(ISO).some(([a, b]) => { const s = Math.min(w, h), l = Math.max(w, h); return [1, 10].some((k) => s === a * k && l === b * k) || [300, 150, 200].some((d) => Math.abs(s - (a / CM) * d) < 1 && Math.abs(l - (b / CM) * d) < 1); });

/** What to take off one side so the picture gets a family's shape: { side: "width" | "height", by, w, h }. */
export function trimTo(w, h, f) {
  const r = ratioOf(f), long = Math.max(w, h), short = Math.min(w, h), land = w > h;
  let L = long, S = short;
  if (long / short > r) L = short * r; else S = long / r;
  const cutLong = long - L > short - S;
  return { side: cutLong === land ? "width" : "height", by: cutLong ? long - L : short - S, w: land ? L : S, h: land ? S : L };
}

/** A size with its two sides turned to the picture's direction, as text: "24 × 36 in", "A4 (21 × 29.7 cm)". */
export function sizeText(a, b, unit, dir = "portrait", withName = true) {
  const [w, h] = dir === "landscape" ? [Math.max(a, b), Math.min(a, b)] : dir === "portrait" ? [Math.min(a, b), Math.max(a, b)] : [a, b];
  const iso = unit === "cm" && Object.entries(ISO).find(([, [x, y]]) => x === Math.min(a, b) && y === Math.max(a, b));
  const s = `${fmt(w)}\u00a0×\u00a0${fmt(h)}\u00a0${unit}`; // no line break inside a size
  return iso && withName ? `${iso[0]} (${s})` : s;
}

// How sharp a print is, by the dots per inch the file gives.
export const BANDS = [
  { min: 300, id: "excellent", label: "Excellent", say: "sharp even up close" },
  { min: 200, id: "good", label: "Good", say: "sharp at arm's length" },
  { min: 150, id: "fair", label: "Fair", say: "fine for a large print seen from across the room" },
  { min: 0, id: "low", label: "Too low", say: "may look soft" },
];
/** Half a dot of tolerance: 3508 × 4961 px is A3 at 300 DPI. */
export const band = (dpi) => BANDS.find((b) => dpi >= b.min - 0.5);

/** A file printed edge to edge at a size: the DPI it gives and the share that is cut off. The size is turned to the file's direction. */
export function printAt(pxW, pxH, a, b, unit) {
  const L = Math.max(pxW, pxH), S = Math.min(pxW, pxH), l = toIn(Math.max(a, b), unit), s = toIn(Math.min(a, b), unit);
  const dpi = Math.min(L / l, S / s);
  return { dpi, band: band(dpi), cut: cutShare(L / S, l / s), needs: { long: Math.round(l * 300), short: Math.round(s * 300) } };
}
/** Sizes of the file's own shape, with DPI, smallest first; and the largest at or above a DPI (null if none). */
export function ownSizes(pxW, pxH, unit) {
  const f = shapeOf(pxW, pxH).family;
  return f[unit].map(([a, b]) => ({ a, b, unit, ...printAt(pxW, pxH, a, b, unit) }));
}
export const largest = (list, dpi) => list.filter((s) => s.dpi >= dpi - 0.5).at(-1) ?? null;

/** Largest whole-pixel crop of a shape (width ÷ height) inside a picture; px and py (0 to 1) say where it sits. */
export function crop(imgW, imgH, ratio, px = 0.5, py = px, scale = 1) {
  let w, h;
  if (imgW / imgH > ratio) { h = imgH; w = Math.min(imgW, Math.max(1, Math.round(h * ratio))); } else { w = imgW; h = Math.min(imgH, Math.max(1, Math.round(w / ratio))); }
  w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
  const at = (p, room) => Math.round(Math.min(1, Math.max(0, p)) * room);
  return { x: at(px, imgW - w), y: at(py, imgH - h), w, h };
}
/** The smallest sheet of a shape that holds the whole picture, for a border instead of a crop. */
export function sheet(imgW, imgH, ratio) {
  const w = imgW / imgH > ratio ? imgW : Math.round(imgH * ratio), h = imgW / imgH > ratio ? Math.round(imgW / ratio) : imgH;
  return { w, h, x: Math.floor((w - imgW) / 2), y: Math.floor((h - imgH) / 2) };
}

/** One picture cut into 2 or 3 panels: "even" keeps every pixel, "window" leaves out what the gaps would hide. gap is a share of the picture's width. */
export function panels(imgW, imgH, count, gap = 0, mode = "even") {
  const out = [];
  if (mode === "even") { for (let i = 0; i < count; i++) { const x = Math.round((i * imgW) / count); out.push({ x, y: 0, w: Math.round(((i + 1) * imgW) / count) - x, h: imgH }); } return out; }
  const one = (1 - (count - 1) * gap) / count;
  if (!(one > 0)) throw new RangeError("The gaps are wider than the picture. Make the gap smaller.");
  const w = Math.round(one * imgW);
  for (let i = 0; i < count; i++) out.push({ x: Math.min(imgW - w, Math.round(i * (one + gap) * imgW)), y: 0, w, h: imgH });
  return out;
}

/** "Sunset at sea (final).png" -> "Sunset-at-sea-final", safe in every shop and folder. */
export const baseName = (name) => String(name || "artwork").replace(/\.[a-z0-9]{2,5}$/i, "").normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "artwork";
