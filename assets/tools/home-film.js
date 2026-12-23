const film = document.querySelector("[data-film]"), root = document.documentElement;
const filmFits = () => matchMedia("(prefers-reduced-motion: no-preference)").matches && !matchMedia("(orientation: landscape) and (max-height: 500px)").matches;
const toStatic = () => { root.classList.remove("film-on"); film?.style.removeProperty("--t"); };
if (film) {
  try { startFilm(); window.__wmFilm = true; } catch (e) { toStatic(); }
}

function startFilm() {
  const steps = [...film.querySelectorAll("[data-step]")], segments = +film.dataset.segments || 18;
  const products = JSON.parse(film.dataset.products); // [[t, group index, finish]]
  const layers = [...film.querySelectorAll(".fm-over figure")], corner = film.querySelector(".fm-corner");
  const objects = [...film.querySelectorAll(".fm-object img")], swatches = [...film.querySelectorAll(".fm-swatches .sw")];
  const tabs = [...film.querySelectorAll(".fm-tab")], finish = film.querySelector(".fm-finish"), live = film.querySelector(".fm-live");
  const lines = [...film.querySelectorAll(".p-lines [data-p]")], swRow = film.querySelector(".fm-swatches"), swName = film.querySelector(".sw-name");
  const media = (q, f) => { const m = matchMedia(q); if (f) m.addEventListener ? m.addEventListener("change", f) : m.addListener(f); return m; };
  const pace = (k) => parseFloat(film.style.getPropertyValue(k));
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:${CSS.supports?.("height", "100svh") ? "100svh" : "100vh"}`;
  document.body.append(probe);
  const box = film.querySelector(".fm-box"), pills = film.querySelector(".fm-tabs");
  const place = () => { box.append(swRow); (phone.matches ? film.querySelector(".film-media") : box).append(pills); };
  const phone = media("(max-width: 860px) and (orientation: portrait)", () => { place(); size(); });
  place();
  let anchor = 0.6, hold = 1, tr = 0.5, vh = 0, frame = 0, settle = 0, shown = 0, reading = -1, loading = false, off = false;

  const drawable = (im, ok) => { im.loading = "eager"; const loaded = () => (im.complete && im.naturalWidth ? ok() : im.addEventListener("load", ok, { once: true })); im.decode ? im.decode().then(ok, loaded) : loaded(); };
  const ready = (fig) => drawable(fig.querySelector("img"), () => { fig.dataset.ready = ""; ask(); });
  const preload = () => {
    if (loading) return; loading = true; film.classList.add("fm-go");
    [...layers.slice(1), corner].forEach(ready);
    for (const im of objects.slice(1)) drawable(im, () => { im.dataset.ready = ""; });
  };

  const tOf = (d) => { const len = (i) => vh * (i % 2 ? hold : tr); let t = 0; for (let i = 0; i < segments && d > 0; i++) { const l = len(i); t += Math.min(1, d / l); d -= l; } return t; };
  const measure = () => {
    frame = 0;
    if (!root.classList.contains("film-on")) return;
    try {
      const line = vh * anchor, t = tOf(line - steps[0].getBoundingClientRect().top);
      film.style.setProperty("--t", t.toFixed(4));
      if (t > 0) preload();
      if ((t > 0.25) !== off) { off = t > 0.25; film.toggleAttribute("data-swatches-off", off); swatches.forEach((b) => (b.tabIndex = off ? -1 : 0)); onOff(off); }
      let on = -1;
      for (let i = 0; i < steps.length; i++) if (steps[i].getBoundingClientRect().top <= line) on = i;
      if (on !== reading) { reading = on; steps.forEach((el, i) => el.toggleAttribute("data-on", i === on)); film.toggleAttribute("data-read", on >= 0); }
      let k = 0;
      for (let i = 1; i < products.length; i++) if (t >= products[i][0] && "ready" in layers[i].dataset) k = i;
      if (k !== shown) {
        shown = k;
        const [, g, name] = products[k];
        tabs.forEach((el, i) => el.toggleAttribute("data-on", i === g));
        finish.textContent = name;
        live.textContent = `Showing: ${name}`;
        lines.forEach((li) => li.classList.toggle("on", +li.dataset.p === k));
      }
    } catch (e) { toStatic(); }
  };
  const ask = () => { if (!frame) frame = requestAnimationFrame(measure); };
  let measuredFor = 0;
  const size = () => {
    const p = phone.matches ? "p" : "d";
    hold = pace(`--hold-${p}`) || 1; tr = pace(`--tr-${p}`) || 0.5; anchor = pace(`--anchor-${p}`) || 0.6;
    if (innerWidth !== measuredFor || !vh) { measuredFor = innerWidth; vh = probe.offsetHeight || innerHeight; film.style.setProperty("--vh0", `${vh}px`); }
    ask();
  };
  const fit = () => { if (filmFits()) { root.classList.add("film-on"); place(); size(); } else toStatic(); };
  media("(prefers-reduced-motion: reduce)", fit); media("(orientation: landscape) and (max-height: 500px)", fit);

  const pick = (b) => {
    const k = b.dataset.k, im = objects.find((o) => o.dataset.k === k);
    film.dataset.mk = k; // the visitor's own artwork (below) takes the new frame at once
    swatches.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const show = () => { objects.forEach((o) => o.classList.toggle("on", o === im)); film.dataset.sel = k; swName.textContent = b.dataset.name; live.textContent = `Showing: ${b.dataset.name}`; };
    if ("ready" in im.dataset || im.complete && im.naturalWidth) show(); else { film.classList.add("fm-go"); drawable(im, show); }
  };
  swatches.forEach((b) => b.addEventListener("click", () => pick(b)));

  let onOff = () => {};
  const drop = film.querySelector(".fm-drop");
  if (drop) {
    const pickB = drop.querySelector(".fd-pick"), input = drop.querySelector(".fd-file"), msg = drop.querySelector(".fd-msg");
    const hint = msg.textContent, MAX = 25 * 1024 * 1024, AR = 3271 / 4096; // AR: the stage's width / height (the film's --ar)
    let layer = null, fr = null, art = null, plateReady = null, url = "", n = 0;
    const build = () => {
      if (layer) return plateReady;
      layer = document.createElement("div"); layer.className = "fm-mine"; layer.setAttribute("aria-hidden", "true");
      const plate = new Image(); plate.className = "mine-plate"; plate.alt = ""; plate.decoding = "async"; plate.src = "/assets/home/wall/wall-plate-kitchen.webp";
      fr = document.createElement("div"); fr.className = "mine-fr";
      layer.append(plate, fr); film.querySelector(".fm-object").after(layer);
      plateReady = plate.decode().catch(() => new Promise((r) => (plate.complete ? r() : plate.addEventListener("load", r, { once: true }))));
      for (const k of ["canvas-natural-oak", "canvas-walnut", "canvas-black", "canvas-white", "custom-painted-navy", "alu-silver"]) new Image().src = `/assets/home/wall/ring-${k}.webp`;
      new Image().src = "/assets/home/wall/metal-highgloss-light.webp";
      return plateReady;
    };
    const fit = (r) => {
      let ah = Math.sqrt((64.09 * 34.12 * AR) / r), aw = (r * ah) / AR;
      if (aw > 66) { aw = 66; ah = (aw * AR) / r; }
      if (ah > 41) { ah = 41; aw = (r * ah) / AR; }
      const cx = 50.82, cy = Math.max(38.57, 23 + ah / 2), st = layer.style, c = (v) => `${v.toFixed(3)}cqw`;
      st.setProperty("--tx", c(cx - aw / 2)); st.setProperty("--ty", c((cy - ah / 2) / AR));
      st.setProperty("--aw", c(aw)); st.setProperty("--ah", c(ah / AR));
      st.setProperty("--mat", `${(0.09 * Math.min(aw, ah / AR)).toFixed(3)}cqw`);
    };
    const say = (t) => { msg.textContent = t; msg.classList.add("fd-err"); live.textContent = t; };
    const after = () => {
      msg.textContent = ""; msg.classList.remove("fd-err");
      const a = document.createElement("a"); a.href = "https://app.wallmock.com/try?src=site-home-drop"; a.textContent = "See it in more rooms, free";
      const b = document.createElement("button"); b.type = "button"; b.textContent = "Back to the sample"; b.addEventListener("click", reset);
      msg.append(a, " · ", b);
    };
    const use = (file) => {
      if (!file) return;
      if (!/^image\//.test(file.type)) return say("That file is not an image. Try a JPG, PNG or WebP.");
      if (file.size > MAX) return say("That file is over 25 MB. Try a smaller copy.");
      const k = ++n, u = URL.createObjectURL(file), im = new Image();
      im.className = "mine-art"; im.alt = ""; im.decoding = "async"; im.src = u;
      Promise.all([im.decode(), build()]).then(() => {
        if (k !== n) return URL.revokeObjectURL(u);
        fit(im.naturalWidth / im.naturalHeight);
        art ? art.replaceWith(im) : fr.append(im); art = im;
        if (url) URL.revokeObjectURL(url);
        url = u; film.dataset.mine = "";
        after();
        live.textContent = `Showing your artwork in the ${swName.textContent.toLowerCase()}. Your file hasn’t been uploaded.`;
      }).catch(() => { URL.revokeObjectURL(u); say("This file can't be previewed here. Try a JPG, PNG or WebP."); });
    };
    function reset() {
      n++; delete film.dataset.mine; msg.textContent = hint; msg.classList.remove("fd-err");
      live.textContent = "Showing the sample painting."; pickB.focus();
      setTimeout(() => { if (!("mine" in film.dataset) && art) { art.remove(); art = null; URL.revokeObjectURL(url); url = ""; } }, 400);
    }
    pickB.addEventListener("click", () => { build(); input.click(); });
    input.addEventListener("change", () => { use(input.files[0]); input.value = ""; });
    const files = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
    let depth = 0;
    const lift = () => { depth = 0; box.classList.remove("fd-drag"); };
    addEventListener("dragenter", (e) => { if (!files(e) || off) return; depth++; box.classList.add("fd-drag"); build(); });
    addEventListener("dragleave", (e) => { if (files(e) && --depth <= 0) lift(); });
    addEventListener("dragover", (e) => { if (files(e) && !off) e.preventDefault(); });
    addEventListener("drop", (e) => { if (!files(e) || off) return; e.preventDefault(); lift(); use(e.dataTransfer.files[0]); });
    onOff = (o) => { pickB.tabIndex = o ? -1 : 0; for (const c of msg.querySelectorAll("a,button")) c.tabIndex = o ? -1 : 0; };
  }

  lines.forEach((li) => li.classList.toggle("on", li.dataset.p === "0"));
  addEventListener("scroll", () => { root.toggleAttribute("data-scrolled", true); ask(); clearTimeout(settle); settle = setTimeout(ask, 120); }, { passive: true });
  for (const ev of ["resize", "orientationchange", "pageshow"]) addEventListener(ev, size);
  window.visualViewport?.addEventListener("resize", ask);
  for (const ev of ["pointerdown", "touchstart", "keydown", "wheel"]) addEventListener(ev, preload, { once: true, passive: true });
  for (const l of document.querySelectorAll('link[rel="stylesheet"]')) l.addEventListener("load", size);
  addEventListener("load", size, { once: true });
  size();
}

for (const fig of document.querySelectorAll(".fx")) {
  const box = fig.querySelector(".fx-img"), link = fig.querySelector(".fx-zoom");
  const show = (on) => {
    if (on && !box.querySelector(".fx-c")) { const im = new Image(); im.className = "fx-c"; im.alt = `${fig.querySelector("strong").textContent}: the corner at 100%, a crop of the 4096 px image`; im.decoding = "async"; im.src = link.getAttribute("href"); box.append(im); }
    fig.toggleAttribute("data-zoom", on);
    link.textContent = on ? "Back to the room" : matchMedia("(max-width: 860px)").matches ? "Tap for corner at 100%" : "Corner at 100%";
    link.setAttribute("aria-expanded", String(on));
  };
  link.setAttribute("role", "button"); link.setAttribute("aria-expanded", "false");
  if (matchMedia("(hover: hover)").matches) { box.addEventListener("mouseenter", () => show(true)); box.addEventListener("mouseleave", () => show(false)); }
  link.addEventListener("click", (e) => { e.preventDefault(); show(!fig.hasAttribute("data-zoom")); });
  box.addEventListener("click", () => show(!fig.hasAttribute("data-zoom")));
}

for (const a of document.querySelectorAll(".jump a[href^='#']")) a.addEventListener("click", (e) => {
  const to = document.getElementById(a.getAttribute("href").slice(1)); if (!to) return;
  e.preventDefault(); to.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); history.pushState(null, "", a.getAttribute("href"));
});

if (matchMedia("(max-width: 860px)").matches) {
  for (const step of document.querySelectorAll(".step-in")) { const [first, ...rest] = step.querySelectorAll(":scope > .step-more"); for (const d of rest) { first.append(...[...d.childNodes].filter((n) => n.nodeName !== "SUMMARY")); d.remove(); } }
  for (const p of document.querySelectorAll("[data-more]")) {
    const d = document.createElement("details"), s = document.createElement("summary"), tail = p.querySelector(".more-x");
    d.className = "ph-more"; s.textContent = p.dataset.more; d.append(s);
    if (tail) { const q = document.createElement("p"); q.className = p.className; q.textContent = tail.textContent.trim(); tail.remove(); d.append(q); p.after(d); }
    else { p.before(d); d.append(p); }
  }
  for (const d of document.querySelectorAll(".step-more, .ph-more")) d.open = false;
  for (const a of document.querySelectorAll(".fx-zoom")) if (a.textContent === "Corner at 100%") a.textContent = "Tap for corner at 100%";
}

const rv = document.querySelector("[data-reveal]");
if (rv && root.classList.contains("rv")) {
  try {
    const files = [...rv.querySelectorAll(".bulk-files button")], hold = rv.querySelector(".reveal-pause");
    let a = 0, timer = 0, seen = false, held = false;
    const show = (i) => { a = i; rv.dataset.a = String(i); files.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i))); };
    const tick = () => { clearTimeout(timer); if (seen && !held) timer = setTimeout(() => { show((a + 1) % files.length); tick(); }, 6000); };
    const setHeld = (h) => { held = h; hold.setAttribute("aria-pressed", String(h)); hold.textContent = h ? "Play" : "Pause"; tick(); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) rv.classList.add("rv-go"); tick(); }, { threshold: 0.3 }).observe(rv.querySelector(".reveal-grid"));
    files.forEach((b, j) => b.addEventListener("click", () => { show(j); setHeld(true); }));
    hold.addEventListener("click", () => setHeld(!held));
    window.__wmRv = true;
  } catch (e) { root.classList.remove("rv"); }
}
