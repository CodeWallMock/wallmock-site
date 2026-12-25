// Gallery wall planner: where every nail goes, for a row, a grid or frames of different sizes, over furniture or on a bare wall.
import { fmt, fromIn, number, parseSize, round, toIn } from "./sizes.js?v=7";
import { drawFurniture, furniture, widthVerdict } from "./furniture.js?v=7";
import { $, copy, rows, save, say, watch, wrong } from "./kit.js?v=7";

const LAYOUTS = { "2": [2], "3": [3], "4": [4], "5": [5], "2x2": [2, 2], "3x2": [3, 3], "3x3": [3, 3, 3] };
const EIGHT = ["", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"], SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
let unit = "in", last = null;

/** A length for a tape measure: inches to the nearest eighth (42 1/2), centimeters to one decimal. v is in inches. */
export function len(v, u = unit) {
  if (u === "cm") return fmt(v * 2.54, 1); const n = Math.round(Math.abs(v) * 8 * (1 + 1e-12)), w = Math.floor(n / 8), f = EIGHT[n % 8]; return `${v < 0 && n ? "\u2212" : ""}${w || !f ? w : ""}${w && f ? " " : ""}${f}`;
}
const L = (v) => `${len(v)}\u00a0${unit}`;

/** All in inches. frames: rows of { w, h }; returns every frame's place, measured from the group's middle and from the floor. */
export function plan({ lines, gap, base, space, middle, drop, width, ceiling }) {
  const lw = lines.map((r) => r.reduce((s, f) => s + f.w, 0) + gap * (r.length - 1)), lh = lines.map((r) => Math.max(...r.map((f) => f.h))), W = Math.max(...lw), H = lh.reduce((s, h) => s + h, 0) + gap * (lines.length - 1);
  const bottom = base === null ? middle - H / 2 : base + space, top = bottom + H, out = []; let y = top;
  lines.forEach((r, i) => { let x = -lw[i] / 2; for (const f of r) { const t = y - (lh[i] - f.h) / 2; out.push({ n: out.length + 1, row: i, ...f, mid: x + f.w / 2, left: x, top: t, nail: t - drop, fromEnd: width >= W ? width / 2 + x + f.w / 2 : null }); x += f.w + gap; } y -= lh[i] + gap; });
  return { W, H, top, bottom, frames: out, share: width ? W / width : null, room: ceiling ? ceiling - top : null, wider: width > 0 && W > width + 1e-9 };
}

function read() {
  const kind = $("gp-kind").value, f = furniture($("gp-furn").value), num = (id) => { const v = number($(id).value); return Number.isFinite(v) ? toIn(v, unit) : NaN; }, bad = [];
  const size = (t) => { const p = parseSize(t); if (!p || p.unit === "px") return null; const u = p.unit ?? unit, s = { w: toIn(p.w, u), h: toIn(p.h, u) }; return s.w >= 1 && s.h >= 1 && s.w <= 240 && s.h <= 240 ? s : null; };
  const list = $("gp-size").value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean), sizes = list.map(size), small = size($("gp-small").value); let lines = null;
  const err = (id, text) => { bad.push([id, text]); };
  if (!list.length || sizes.includes(null)) err("gp-size", kind === "mixed" ? "Type the sizes from left to right, like 11x14, 16x20, 11x14." : "Type the frame size like 16x20, 40x50 cm or A3.");
  else if (kind === "mixed") { if (list.length > 9) err("gp-size", "Nine frames in a row is the most this plan can hold."); else lines = [sizes]; }
  else if (kind === "trio") { if (!small) err("gp-small", "Type the size of the small frames, like 11x14."); else lines = [[small, sizes[0], small]]; }
  else lines = LAYOUTS[kind].map((n) => Array.from({ length: n }, () => sizes[0]));
  const gap = num("gp-gap"), drop = num("gp-drop"), width = num("gp-width"), top = num("gp-top"), space = num("gp-space"), ceil = $("gp-ceil").value.trim() ? num("gp-ceil") : 0;
  if (!(gap >= 0 && gap <= 60)) err("gp-gap", "Enter a gap of 0 or more."); if (!(width >= 12 && width <= 1200)) err("gp-width", f.w ? "Enter the width of the furniture." : "Enter the width of the wall."); if (f.w && !(top > 0 && top <= 120)) err("gp-top", "Enter how high the furniture is."); if (!(space >= (f.w ? 0 : 1) && space <= 200)) err("gp-space", f.w ? "Enter the space above the furniture, 0 or more." : "Enter the height of the middle of the group."); if (!(ceil >= 0) || (ceil && ceil < 60)) err("gp-ceil", "Enter the ceiling height, or leave it empty.");
  if (lines && !(drop >= 0 && drop <= Math.min(...lines.flat().map((x) => x.h)))) err("gp-drop", "The hook drop is measured from the top of the frame down, so it cannot be more than the frame's height.");
  for (const id of ["gp-size", "gp-small", "gp-gap", "gp-drop", "gp-width", "gp-top", "gp-space", "gp-ceil"]) wrong(id, bad.some((b) => b[0] === id));
  return { kind, f, lines, gap, drop, width, top, space, ceil, bad };
}

function notes(p, i) {
  const out = [], f = i.f;
  if (f.w) { const v = widthVerdict(p.share), pct = fmt(p.share * 100, 0), want = `${L(i.width * 0.6)} to ${L(i.width * 0.75)}`; out.push([v === "right" ? "ok" : "warn", v === "right" ? `The group fills ${pct}% of the ${f.name}, just right.` : v === "too wide" ? `The group is wider than the ${f.name}. Aim for ${want}, with smaller frames or fewer of them.` : v === "wide" ? `The group fills ${pct}% of the ${f.name}, wider than the usual 60 to 75% (${want}).` : `The group fills only ${pct}% of the ${f.name}. The usual guide is 60 to 75%, here ${want}. Try larger frames or one more.`]);
    const [a, b] = f.gap; if (i.space < a - 0.3) out.push(["warn", `Only ${L(i.space)} above the ${f.name}. ${L(a)} to ${L(b)} is usual, so heads and pillows stay clear.`]); else if (i.space > b + 0.3) out.push(["warn", `${L(i.space)} is a lot of empty wall above the ${f.name}. ${L(a)} to ${L(b)} keeps them together.`]); }
  else if (p.wider) out.push(["warn", "The group is wider than the wall."]);
  if (p.bottom < 0) out.push(["warn", "The group reaches the floor. Raise the middle or use smaller frames."]);
  if (p.room !== null && p.room < 0) out.push(["warn", `Too tall: the top would be ${L(-p.room)} above the ceiling.`]); else if (p.room !== null && p.room < 6) out.push(["warn", `Only ${L(p.room)} left under the ceiling. It will look squeezed.`]);
  return out;
}

export function draw(cv, W, H, p, i, px) {
  cv.width = W; cv.height = H; const c = cv.getContext("2d"), f = i.f, sceneW = Math.max(f.w ? i.width * 1.16 : Math.min(i.width, p.W * 1.5), p.W * 1.14), sceneH = Math.max(p.top + 10, 80) + 4, k = Math.min(W / sceneW, H / sceneH), cx = W / 2, floor = H - 4 * k, Y = (v) => floor - v * k;
  c.fillStyle = "#ece8de"; c.fillRect(0, 0, W, H); c.fillStyle = "#d9d2c3"; c.fillRect(0, floor, W, H - floor); if (i.ceil && Y(i.ceil) > 0) { c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, W, Y(i.ceil)); c.fillStyle = "#b9b2a3"; c.fillRect(0, Y(i.ceil) - 1, W, 2); }
  if (f.w) drawFurniture(c, f.id, cx - (i.width * k) / 2, floor, i.width, i.top, k);
  c.setLineDash([px * 0.6, px * 0.5]); c.strokeStyle = "#54646a"; c.lineWidth = Math.max(1, px / 12); c.beginPath(); c.moveTo(cx, Y(p.top) - px * 1.4); c.lineTo(cx, Y(f.w ? i.top : 0)); c.stroke(); c.setLineDash([]);
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  for (const a of p.frames) {
    const x = cx + a.left * k, y = Y(a.top), w = a.w * k, h = a.h * k; c.save(); c.shadowColor = "rgba(40,36,28,.28)"; c.shadowBlur = px * 0.5; c.shadowOffsetY = px * 0.2; c.fillStyle = "#fff"; c.fillRect(x, y, w, h); c.restore();
    const b = Math.max(2, 0.9 * k); c.strokeStyle = "#17272b"; c.lineWidth = b; c.strokeRect(x + b / 2, y + b / 2, w - b, h - b); const s = Math.min(px, w * 0.2, h * 0.22); c.fillStyle = "#17272b"; c.font = `600 ${s * 1.5}px ${SANS}`; c.fillText(String(a.n), x + w / 2, y + h / 2 + s * 0.35); const size = `${len(a.w)} × ${len(a.h)}`; let q = s * 0.95; c.font = `400 ${q}px ${SANS}`; q *= Math.min(1, (w * 0.78) / c.measureText(size).width); c.font = `400 ${q}px ${SANS}`; c.fillStyle = "#54646a"; if (h > s * 5) c.fillText(size, x + w / 2, y + h / 2 + s * 1.8);
    c.fillStyle = "#a1331f"; c.beginPath(); c.arc(cx + a.mid * k, Y(a.nail), Math.max(3, px * 0.24), 0, 7); c.fill();
  }
  c.fillStyle = "#17272b"; c.font = `600 ${px}px ${SANS}`; c.fillText(`${len(p.W)} × ${len(p.H)} ${unit}`, cx, Math.max(px * 1.3, Y(p.top) - px * 1.8));
}

function furnitureChanged() { const f = furniture($("gp-furn").value), v = (x) => fmt(unit === "cm" ? x * 2.54 : x, 0); $("gp-width").value = v(f.w || 120); if (f.w) { $("gp-top").value = v(f.h); $("gp-space").value = v((f.gap[0] + f.gap[1]) / 2); } else $("gp-space").value = v(57); }
function unitChanged() { const from = unit; unit = $("gp-unit").value; const to = (t) => fmt(fromIn(toIn(number(t), from), unit), unit === "cm" ? 0 : 1).replace(/,/g, ""); for (const id of ["gp-width", "gp-top", "gp-space", "gp-gap", "gp-drop", "gp-ceil"]) if (number($(id).value) >= 0) $(id).value = to($(id).value); for (const id of ["gp-size", "gp-small"]) $(id).value = $(id).value.split(",").map((t) => { const p = parseSize(t); return p && p.unit === null ? `${t.trim()} ${from}` : t.trim(); }).join(", "); }

function update(e) {
  const id = e?.target?.id; if (id === "gp-unit" && $("gp-unit").value !== unit) unitChanged(); if (id === "gp-furn" && e.type === "change") furnitureChanged(); unit = $("gp-unit").value;
  if (id === "gp-kind" && e.type === "change") { const many = $("gp-size").value.split(",").map((s) => s.trim()).filter(Boolean); if ($("gp-kind").value === "mixed" && many.length === 1) $("gp-size").value = unit === "in" ? "11x14, 16x20, 11x14" : "30x40, 40x50, 30x40"; if ($("gp-kind").value !== "mixed" && many.length > 1) $("gp-size").value = many.reduce((a, b) => { const s = (t) => { const p = parseSize(t); return p ? p.w * p.h : 0; }; return s(b) > s(a) ? b : a; }); }
  const f0 = furniture($("gp-furn").value), kind = $("gp-kind").value; $("gp-small-box").hidden = kind !== "trio"; $("gp-size").closest(".f7").classList.toggle("full7", kind === "mixed"); $("gp-size-label").textContent = kind === "mixed" ? "Frame sizes, left to right" : kind === "trio" ? "Middle frame" : "Frame size"; $("gp-top-box").hidden = !f0.w; $("gp-width-label").textContent = f0.w ? `Width of the ${f0.name}` : "Width of the wall"; $("gp-space-label").textContent = f0.w ? "Space above it" : "Middle at height"; for (const x of document.querySelectorAll("[data-u]")) x.textContent = unit;
  const i = read(), bad = i.bad.length > 0; $("gp-err").textContent = i.bad[0]?.[1] ?? ""; $("gp-err").hidden = !bad; $("gp-out").classList.toggle("old7", bad); $("gp-copy").disabled = $("gp-save").disabled = bad; if (bad) { say(i.bad[0][1]); return; }
  const p = plan({ lines: i.lines, gap: i.gap, base: i.f.w ? i.top : null, space: i.space, middle: i.space, drop: i.drop, width: i.width, ceiling: i.ceil }), n = p.frames.length, one = i.lines.length === 1 && new Set(p.frames.map((x) => round(x.nail, 3))).size === 1, end = i.f.w ? `the ${i.f.name}'s left end` : "the left end of the wall", what = i.drop ? "Nails" : "Tops of the frames"; last = { p, i };
  const join = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
  if (one && n <= 5) { const h = L(p.frames[0].nail); $("gp-big").textContent = p.wider ? `${what} ${h} up, ${n > 1 ? `${L(p.frames[1].mid - p.frames[0].mid)} apart` : "in the middle"}.` : `${what} ${h} up, centered ${join(p.frames.map((x) => len(x.fromEnd)))}\u00a0${unit} from ${end}.`; }
  else $("gp-big").textContent = `${n} frames, ${L(p.W)} wide and ${L(p.H)} high, from ${L(p.bottom)} to ${L(p.top)} above the floor.`;
  const ns = notes(p, i); $("gp-notes").replaceChildren(...ns.map(([k, t]) => { const x = document.createElement("li"); x.className = k === "ok" ? "ok7" : "mid7"; x.textContent = t; return x; }));
  rows($("gp-rows"), p.frames.map((a) => [`${a.n}`, `${len(a.w)}\u00a0×\u00a0${len(a.h)}`, len(a.nail), p.wider ? "\u2013" : len(a.fromEnd), Math.abs(a.mid) < 0.05 ? "middle" : `${len(Math.abs(a.mid))} ${a.mid < 0 ? "left" : "right"}`])); $("gp-nail-head").textContent = i.drop ? "Nail height" : "Top edge";
  screen(); $("gp-canvas").setAttribute("aria-label", `Plan drawn to scale: ${n} frames${i.f.w ? ` over a ${i.f.name}` : " on a bare wall"}, the group is ${L(p.W)} by ${L(p.H)}`); say(`${$("gp-big").textContent} ${ns.map((x) => x[1]).join(" ")}`);
}
function screen() { if (last) { const cv = $("gp-canvas"), css = cv.getBoundingClientRect().width || 640; draw(cv, 1200, 900, last.p, last.i, (13.5 * 1200) / css); } }
const listText = () => { const { p, i } = last; return [`${$("gp-big").textContent}`, `Group: ${L(p.W)} × ${L(p.H)}. Gap: ${L(i.gap)}.${i.drop ? ` Hook drop: ${L(i.drop)}.` : ""}`, "", ...p.frames.map((a) => `Frame ${a.n} (${len(a.w)} × ${len(a.h)} ${unit}): ${i.drop ? "nail" : "top edge"} ${L(a.nail)} up, center ${p.wider ? "" : `${L(a.fromEnd)} from the left end, `}${Math.abs(a.mid) < 0.05 ? "on the middle line" : `${L(Math.abs(a.mid))} ${a.mid < 0 ? "left" : "right"} of the middle`}`)].join("\n").replace(/\u00a0/g, " "); };
if ($("gp")) {
  $("gp-copy").addEventListener("click", (e) => copy(listText(), e.currentTarget));
  $("gp-save").addEventListener("click", () => { const c = document.createElement("canvas"); draw(c, 2400, 1800, last.p, last.i, 40); c.toBlob((b) => { if (b) { save(b, "gallery-wall-plan.png"); say("Plan saved.", true); } }, "image/png"); });
  let t = 0; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(screen, 150); }); watch($("gp"), update);
}
