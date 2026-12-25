// The main colors of a picture. Pure functions, no chance involved: the same picture always gives the same colors.
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const gam = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
/** sRGB (0 to 255) to a space where equal steps look equal: lightness, green to red, blue to yellow. */
export function lab(r, g, b) { const R = lin(r), G = lin(g), B = lin(b), l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; }
export function rgb([L, a, b]) { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)]; }
export const hex = ([r, g, b]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
export const fromHex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

// Everyday color words, the kind buyers type. Each has one or more typical colors.
const WORDS = { black: "#0C0C0C #1B1A1A", charcoal: "#36383A #45484B", gray: "#808080 #969696 #666C6E", "light gray": "#C4C6C8 #D8D9DA #BFBCB4 #CBC7BE", white: "#FFFFFF #F7F7F6", ivory: "#F6F0E0", cream: "#EDE2C6 #F3E8CF", beige: "#D9C7A8 #CDBB9E #DDD3C3", tan: "#B99D77 #C3A585", khaki: "#BDB27A", taupe: "#8C7D6E #9F9184 #6C6759", "light brown": "#A47E4C #A07850", brown: "#7A5334 #6A4A33", "dark brown": "#3E2A1D #2E2119", rust: "#A5482A #8F3F22", terracotta: "#C4694A #CC7A5A", coral: "#F0806A", red: "#C8262B #D93A33", burgundy: "#6B1D2A #55202B", blush: "#EBCFC7 #E9C3BC", pink: "#E99AB0 #F0AEBF", "hot pink": "#DE3C83", mauve: "#A67C8E #B08E9B", purple: "#6B3E8E #7F55A3", lavender: "#B9ACD6 #C9BFE0", navy: "#1C2A4A #14213A", blue: "#2D5FA6 #3E74BC", "dusty blue": "#7C94AE #8FA5BA #738593", "slate blue": "#48586A #55687A", "light blue": "#B5CFE3 #C6DAE8", teal: "#1F6B70 #2F7F82", turquoise: "#3FB6B4", mint: "#BFE0CB", "sage green": "#A3AE92 #8E9C80 #B6BFA6", green: "#3F8A46 #559A55", "forest green": "#24432F #1D3828", "olive green": "#6B6B35 #7B7A44 #55562E #A8A062", yellow: "#F2D23C #F5DE70", mustard: "#C9962B #B9892F", gold: "#CDA64F", "burnt orange": "#CC5528 #D8602E", orange: "#E8822E #F09A48", peach: "#F6C4A0" };
const ANCHORS = Object.entries(WORDS).flatMap(([n, l]) => l.split(" ").map((h) => [n, lab(...fromHex(h))]));
export const nameOf = (c) => { const p = lab(...c); return ANCHORS.reduce((best, [n, q]) => { const d = Math.hypot((p[0] - q[0]) * 0.8, (p[1] - q[1]) * 1.6, (p[2] - q[2]) * 1.6); return d < best[1] ? [n, d] : best; }, ["", 9])[0]; };

/** data: RGBA pixels. Returns up to max colors, largest share first: { rgb, hex, name, share, percent }. See-through pixels do not count. */
export function palette(data, max = 6) {
  const n = new Uint32Array(32768), R = new Float64Array(32768), G = new Float64Array(32768), B = new Float64Array(32768); let total = 0;
  for (let i = 0; i + 3 < data.length; i += 4) { if (data[i + 3] < 128) continue; const k = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3); n[k]++; R[k] += data[i]; G[k] += data[i + 1]; B[k] += data[i + 2]; total++; }
  if (!total) throw new Error("This picture is fully see-through, so it has no colors to measure.");
  const pts = []; for (let k = 0; k < 32768; k++) if (n[k]) pts.push({ n: n[k], p: lab(R[k] / n[k], G[k] / n[k], B[k] / n[k]) });
  // start from the most common color, then always the most common one that looks most different; then let the groups settle
  let c = [pts.reduce((a, b) => (b.n > a.n ? b : a)).p]; const near = pts.map((q) => dist(q.p, c[0]));
  while (c.length < 16) { let best = -1, score = 0; pts.forEach((q, i) => { const s = q.n ** 0.5 * near[i] ** 2; if (s > score) { score = s; best = i; } }); if (best < 0 || near[best] < 0.02) break; c.push(pts[best].p); pts.forEach((q, i) => { near[i] = Math.min(near[i], dist(q.p, pts[best].p)); }); }
  let groups = [];
  for (let it = 0; it < 20; it++) { const g = c.map(() => [0, 0, 0, 0]); for (const q of pts) { let b = 0, bd = 9; c.forEach((x, j) => { const d = dist(q.p, x); if (d < bd) { bd = d; b = j; } }); const s = g[b]; s[0] += q.n; for (let j = 0; j < 3; j++) s[j + 1] += q.p[j] * q.n; } groups = g.filter((s) => s[0]).map((s) => ({ n: s[0], p: [s[1] / s[0], s[2] / s[0], s[3] / s[0]] })); const next = groups.map((x) => x.p); const moved = next.length !== c.length || next.some((x, j) => dist(x, c[j]) > 1e-4); c = next; if (!moved) break; }
  for (;;) { let a = -1, b = -1, d = 0.065; for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) { const e = dist(groups[i].p, groups[j].p); if (e < d) { d = e; a = i; b = j; } } if (a < 0) break; const x = groups[a], y = groups[b], m = x.n + y.n; groups[a] = { n: m, p: x.p.map((v, i) => (v * x.n + y.p[i] * y.n) / m) }; groups.splice(b, 1); }
  // keep the large ones, and small ones that stand out; a different hue counts for more than a different lightness
  groups = groups.filter((g) => g.n / total >= 0.004); const pick = [groups.reduce((a, b) => (b.n > a.n ? b : a))];
  while (pick.length < Math.min(max, groups.length)) pick.push(groups.filter((g) => !pick.includes(g)).reduce((best, g) => { const s = (g.n / total) ** 0.45 * Math.min(0.3, ...pick.map((x) => Math.hypot(x.p[0] - g.p[0], (x.p[1] - g.p[1]) * 2.5, (x.p[2] - g.p[2]) * 2.5))); return s > best[1] ? [g, s] : best; }, [null, -1])[0]);
  const share = pick.map(() => 0); for (const q of pts) { let b = 0, bd = 9; pick.forEach((x, j) => { const d = dist(q.p, x.p); if (d < bd) { bd = d; b = j; } }); share[b] += q.n / total; }
  const out = pick.map((g, i) => { const v = rgb(g.p); return { rgb: v, hex: hex(v), name: nameOf(v), share: share[i] }; }).sort((a, b) => b.share - a.share);
  const whole = out.map((x) => Math.floor(x.share * 100)); let left = 100 - whole.reduce((a, b) => a + b, 0); out.map((x, i) => [x.share * 100 - whole[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { whole[i]++; left--; } }); out.forEach((x, i) => { x.percent = whole[i]; }); return out;
}

// Typical colors of common frames, in groups. Only used to say which ones stand out by brightness.
export const FRAMES = [["Black, espresso and walnut", ["#2B2A26", "#3F3223", "#563E31"]], ["White and silver", ["#E2E1D8", "#CBCAC4"]], ["Oak and gold", ["#AF9777", "#C9A975"]]];
export function frameHint(pal) { const L = pal.reduce((s, c) => s + c.share * luminance(c.rgb), 0), list = FRAMES.map(([n, h]) => [n, h.reduce((s, x) => s + contrast(L, luminance(fromHex(x))), 0) / h.length]).sort((a, b) => b[1] - a[1]); return { tone: L > 0.4 ? "light" : L < 0.13 ? "dark" : "mid-toned", most: list[0][0], least: list.at(-1)[0] }; }
