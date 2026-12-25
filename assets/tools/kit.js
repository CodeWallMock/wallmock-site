// Small helpers the free tools share: reading fields and files, copying, saving. Files are opened in the browser and never leave it.
import { number, parseSize } from "./sizes.js?v=7";

export const $ = (id) => document.getElementById(id);
/** el("p", "className", "text" or nodes...) */
export function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null && k !== undefined)); return e; }
export const put = (node, ...kids) => node.replaceChildren(...kids.filter((k) => k !== null && k !== undefined));
/** Fills a table body; the first cell of each row is its heading. A cell may be text or a node. */
export function rows(body, list) { put(body, ...list.map((cells) => { const tr = el("tr", cells.cls || ""); cells.forEach((c, i) => { const t = el(i ? "td" : "th", "", ...[].concat(c)); if (!i) t.scope = "row"; tr.append(t); }); return tr; })); }

/** The number in a field, or NaN. */
export const val = (id) => number($(id).value);
/** Marks a field as wrong (or right again) for eyes and screen readers. */
export const wrong = (id, is) => { const f = $(id); if (is) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid"); };

// One quiet line for screen readers: the answer is read out when typing has stopped, not at every key.
const live = el("p", "sr"); live.setAttribute("role", "status"); document.body.append(live);
let timer = 0, first = true;
export function say(text, now = false) { if (first && !now) { first = false; live.dataset.last = text; return; } clearTimeout(timer); timer = setTimeout(() => { if (live.dataset.last !== text || now) { live.textContent = text; live.dataset.last = text; } }, now ? 0 : 900); }

/** Recalculates while typing (not again on leaving a text field: that would redraw a button under the pointer), on every choice, and after the Back button has put old values into the fields. */
export function watch(form, fn) { form.addEventListener("input", fn); form.addEventListener("change", (e) => { if (!e.target.matches("input[type=text],textarea")) fn(e); }); form.addEventListener("submit", (e) => { e.preventDefault(); fn(e); }); addEventListener("pageshow", fn); fn(); }

/** Lets people type or paste "24x36" or "A4" into the width field: both fields fill, and a unit in the text is chosen. */
export function sizePair(wId, hId, onUnit) {
  for (const id of [wId, hId]) $(id).addEventListener("input", () => { const s = parseSize($(id).value); if (!s || /^[\d.,\s]*$/.test($(id).value)) return; if (!/x|×|\*|by|a\d/i.test($(id).value)) return; const done = /[\d"a-z]$/i.test($(id).value); if (!done) return; pending(id, () => { const again = parseSize($(id).value); if (!again) return; $(wId).value = String(again.w); $(hId).value = String(again.h); if (again.unit && onUnit) onUnit(again.unit); $(hId).dispatchEvent(new Event("input", { bubbles: true })); }); });
}
const waits = {};
function pending(id, fn) { clearTimeout(waits[id]); waits[id] = setTimeout(fn, 500); }

/** Copies text; says so on the button and to screen readers. */
export async function copy(text, button) {
  let ok = false;
  if (navigator.clipboard?.writeText) ok = await Promise.race([navigator.clipboard.writeText(text).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 1500))]);
  if (!ok) { const t = el("textarea"); t.value = text; t.readOnly = true; t.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch {} t.remove(); button?.focus({ preventScroll: true }); }
  say(ok ? "Copied." : "Your browser did not allow copying. Select the text and copy it yourself.", true);
  if (button) { const was = button.dataset.label ?? (button.dataset.label = button.textContent); button.textContent = ok ? "Copied" : "Not copied"; clearTimeout(button.timer); button.timer = setTimeout(() => { button.textContent = was; }, 1600); }
  return ok;
}
export function save(blob, name) { const a = el("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }

/** Opens an image file in the browser, turned the way the camera meant it. Throws a plain sentence when it cannot. */
export async function openImage(file) {
  let img = null;
  if ("createImageBitmap" in window) { try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch {} }
  if (!img) img = await new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => ok(i); i.onerror = () => { URL.revokeObjectURL(u); no(new Error(`"${file.name}" could not be opened as a picture. Try a JPEG, PNG or WebP.`)); }; i.src = u; });
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (!(w > 0 && h > 0)) throw new Error(`"${file.name}" has no size in pixels. Try a JPEG, PNG or WebP.`);
  return { img, w, h, name: file.name || "artwork" };
}

/** A file button that also takes dropped files. */
export function files(inputId, fn) {
  const input = $(inputId), box = input.closest(".file7") ?? input;
  input.addEventListener("change", () => { const f = [...(input.files ?? [])]; input.value = ""; if (f.length) fn(f); });
  for (const t of ["dragenter", "dragover"]) box.addEventListener(t, (e) => { e.preventDefault(); box.classList.add("over"); });
  for (const t of ["dragleave", "drop"]) box.addEventListener(t, (e) => { e.preventDefault(); box.classList.remove("over"); });
  box.addEventListener("drop", (e) => { const f = [...(e.dataTransfer?.files ?? [])]; if (f.length) fn(f); });
}
export const csv = (list) => list.map((r) => r.map((c) => { const s = String(c); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n");
