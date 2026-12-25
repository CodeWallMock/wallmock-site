// Typical furniture and simple line drawings of it, shared by the size chart and the gallery wall planner. Sizes in inches: width, height of the top, and the usual gap to the art.
export const FURNITURE = [
  { id: "sofa", name: "sofa", w: 84, h: 34, gap: [6, 10] },
  { id: "loveseat", name: "loveseat", w: 60, h: 34, gap: [6, 10] },
  { id: "queen", name: "queen bed", w: 60, h: 48, gap: [8, 12] },
  { id: "king", name: "king bed", w: 76, h: 50, gap: [8, 12] },
  { id: "console", name: "console table", w: 48, h: 30, gap: [4, 8] },
  { id: "dresser", name: "dresser", w: 60, h: 34, gap: [4, 8] },
  { id: "none", name: "bare wall", w: 0, h: 0, gap: null },
];
export const furniture = (id) => FURNITURE.find((f) => f.id === id) ?? FURNITURE[0];

/** How a width sits over furniture: 60 to 75% is the usual guide. */
export function widthVerdict(share) {
  if (share < 0.5) return "small"; if (share < 0.595) return "a little small"; if (share <= 0.755) return "right"; if (share <= 1.0001) return "wide"; return "too wide";
}

/** Draws the furniture standing on y (its floor line), left edge x, in a scale of k pixels per inch. */
export function drawFurniture(c, id, x, y, w, h, k) {
  const r = (a, b, ww, hh, rad = 0) => { c.beginPath(); if (rad && c.roundRect) c.roundRect(a, b, ww, hh, Math.min(rad, ww / 2, hh / 2)); else c.rect(a, b, ww, hh); c.fill(); };
  const W = w * k, H = h * k, top = y - H, u = k; const base = "#b9b2a3", light = "#cbc5b7", dark = "#8d8676", wood = "#a98f70", woodDark = "#8b7355";
  if (id === "sofa" || id === "loveseat") {
    const n = id === "sofa" ? 3 : 2, arm = 8 * u, seat = y - 18 * u; c.fillStyle = dark; r(x + 6 * u, y - 4 * u, 2.4 * u, 4 * u); r(x + W - 8.4 * u, y - 4 * u, 2.4 * u, 4 * u);
    c.fillStyle = base; r(x + arm * 0.6, top, W - arm * 1.2, H - 6 * u, 3 * u); c.fillStyle = light; const cw = (W - arm * 2) / n; for (let i = 0; i < n; i++) r(x + arm + i * cw + 0.5 * u, top + 2 * u, cw - u, 17 * u, 2.4 * u);
    for (let i = 0; i < n; i++) { c.fillStyle = "#d6d1c5"; r(x + arm + i * cw + 0.5 * u, seat, cw - u, 6.5 * u, 2 * u); } c.fillStyle = base; r(x + arm, seat + 6.5 * u, W - arm * 2, 8 * u); r(x, y - 24 * u, arm, 20.5 * u, 3 * u); r(x + W - arm, y - 24 * u, arm, 20.5 * u, 3 * u);
  } else if (id === "queen" || id === "king") {
    c.fillStyle = wood; r(x, top, W, H - 8 * u, 2 * u); c.fillStyle = "#f3efe7"; const pw = W * 0.42; r(x + W * 0.05, y - 33 * u, pw, 13 * u, 4 * u); r(x + W * 0.53, y - 33 * u, pw, 13 * u, 4 * u);
    c.fillStyle = light; r(x + u, y - 23 * u, W - 2 * u, 17 * u, 3 * u); c.fillStyle = "#e4dfd3"; r(x + u, y - 23 * u, W - 2 * u, 5 * u, 2.5 * u); c.fillStyle = woodDark; r(x + 2 * u, y - 6 * u, 2.5 * u, 6 * u); r(x + W - 4.5 * u, y - 6 * u, 2.5 * u, 6 * u);
  } else if (id === "console") {
    c.fillStyle = wood; r(x, top, W, 2 * u); r(x + 2 * u, top + 2 * u, W - 4 * u, 5 * u); c.fillStyle = woodDark; for (const a of [2.5, w - 4.5]) r(x + a * u, top + 7 * u, 2 * u, H - 7 * u); r(x + 4 * u, y - 7 * u, W - 8 * u, 1.4 * u);
  } else if (id === "dresser") {
    c.fillStyle = woodDark; r(x + 3 * u, y - 5 * u, 2 * u, 5 * u); r(x + W - 5 * u, y - 5 * u, 2 * u, 5 * u); c.fillStyle = wood; r(x, top, W, H - 5 * u, u); const cw = (W - 5 * u) / 2, rh = (H - 9 * u) / 3; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { c.fillStyle = "#b89f80"; const a = x + 2 * u + i * (cw + u), b = top + 2 * u + j * (rh + 0.0) + 0.4 * u; r(a, b, cw, rh - 0.8 * u); c.fillStyle = woodDark; r(a + cw / 2 - 2 * u, b + rh / 2 - 0.8 * u, 4 * u, 0.9 * u, 0.4 * u); }
  } else if (w) { c.fillStyle = base; r(x, top, W, H, u); }
}
