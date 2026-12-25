// Home/pricing cards use WallMock's server region and the app's shared formatter. Price data is public, approved minor units.
import { CURRENCIES, fetchPricingRegion, formatMoney } from "/pricing-currency.js?v=2";

// The page itself carries the prices for new subscribers from 1 January 2027 (owner, 18 Nov and 25 Dec 2026). Until that moment the app still
// sells at the amounts below, so every [data-until-january] line says so in the visitor's currency. After it the lines stay empty by themselves.
const UNTIL = Date.UTC(2027, 0, 1);
const TODAY = Object.freeze({
  monthly: Object.freeze({
    lite: Object.freeze({ usd: 500, eur: 500, gbp: 500, cad: 700, aud: 800, inr: 29900, brl: 1990 }),
    pro: Object.freeze({ usd: 1500, eur: 1500, gbp: 1250, cad: 2000, aud: 2250, inr: 99900, brl: 5990 }),
    studio: Object.freeze({ usd: 2500, eur: 2500, gbp: 2000, cad: 3250, aud: 3750, inr: 169900, brl: 9990 })
  }),
  annual: Object.freeze({
    lite: Object.freeze({ usd: 3900, eur: 3900, gbp: 3500, cad: 5500, aud: 5900, inr: 299900, brl: 19104 }),
    pro: Object.freeze({ usd: 14400, eur: 14400, gbp: 12000, cad: 19200, aud: 21600, inr: 999900, brl: 57504 }),
    studio: Object.freeze({ usd: 24000, eur: 24000, gbp: 19200, cad: 31200, aud: 36000, inr: 1699900, brl: 95904 })
  })
});

const source = document.getElementById("pricing-amounts");
const help = document.getElementById("pricing-currency-help");
const status = document.getElementById("pricing-currency-status");

function mount() {
  if (!source || !help || !status) return;
  let plans, schemas;
  try {
    plans = JSON.parse(source.textContent);
    if (!Array.isArray(plans) || plans.length < 2 || plans.length > 3 || new Set(plans.map((p) => p?.id)).size !== plans.length || plans.some((p) => !["lite", "pro", "studio"].includes(p.id) || typeof p.name !== "string" || !CURRENCIES.every((c) => [p.monthlyAmounts?.[c], p.annualAmounts?.[c]].every((n) => Number.isSafeInteger(n) && n > 0)))) return;
    schemas = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => ({ node, value: JSON.parse(node.textContent) }));
  } catch { return; } // Static prices remain explicitly USD references if data cannot load.

  const updateSchema = (node, currency) => {
    if (!node || typeof node !== "object") return;
    if (node["@type"] === "SoftwareApplication" && node["@id"] === "https://wallmock.com/#app" && Array.isArray(node.offers)) {
      for (const offer of node.offers) {
        const p = plans.find((p) => p.name === offer.name);
        if (!p && offer.price !== "0") continue;
        offer.priceCurrency = currency.toUpperCase();
        if (!p) continue;
        offer.price = String(p.monthlyAmounts[currency] / 100);
        if (offer.priceSpecification) Object.assign(offer.priceSpecification, { price: offer.price, priceCurrency: offer.priceCurrency });
        offer.description = offer.description.replace(/, billed monthly, or .* a year$/, `, billed monthly, or ${formatMoney(p.annualAmounts[currency], currency)} a year`);
      }
    }
    for (const value of Object.values(node)) if (value && typeof value === "object") {
      for (const child of Array.isArray(value) ? value : [value]) updateSchema(child, currency);
    }
  };

  function paint(currency) {
    if (!CURRENCIES.includes(currency)) currency = "usd";
    for (const node of document.querySelectorAll("[data-price-plan][data-price-kind]")) {
      const p = plans.find((p) => p.id === node.dataset.pricePlan);
      if (!p) continue;
      // seo-14: "per-image" is the monthly price divided by the plan's stated monthly image count (data-per), shown as "about"
      if (node.dataset.priceKind === "per-image") {
        const per = Number(node.dataset.per), value = p.monthlyAmounts[currency] / 100 / per;
        if (Number.isSafeInteger(per) && per > 0) node.textContent = new Intl.NumberFormat("en", { style: "currency", currency: currency.toUpperCase(), currencyDisplay: "code", minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 3 : 2 }).format(value);
        continue;
      }
      const cents = node.dataset.priceKind === "monthly" ? p.monthlyAmounts[currency] : node.dataset.priceKind === "annual" ? p.annualAmounts[currency] : Math.round(p.annualAmounts[currency] / 12);
      node.textContent = formatMoney(cents, currency);
    }
    for (const node of document.querySelectorAll("[data-free-price]")) node.textContent = formatMoney(0, currency);
    for (const node of document.querySelectorAll("[data-until-january]")) {
      const plan = node.dataset.untilJanuary, open = Date.now() < UNTIL && Object.hasOwn(TODAY.monthly, plan);
      node.hidden = !open;
      node.textContent = open ? `Until December 31, 7 pm New York time: ${formatMoney(TODAY.monthly[plan][currency], currency)} a month or ${formatMoney(TODAY.annual[plan][currency], currency)} a year. You keep that price while you stay on this plan and billing period.` : "";
    }
    for (const entry of schemas) {
      updateSchema(entry.value, currency);
      entry.node.textContent = JSON.stringify(entry.value).replace(/</g, "\\u003c");
    }
    // Only a currency code is handed to the known app origin; no destination comes from URL input.
    for (const anchor of document.querySelectorAll("a[href]")) {
      let destination;
      try { destination = new URL(anchor.getAttribute("href"), location.href); } catch { continue; }
      if (destination.origin !== "https://app.wallmock.com" || destination.username || destination.password) continue;
      destination.searchParams.delete("currency");
      anchor.href = destination.href;
    }
    document.documentElement.dataset.pricingCurrency = currency;
  }

  let request = 0;
  async function refresh() {
    const current = ++request;
    document.documentElement.dataset.pricingState = "loading";
    help.textContent = "Prices in US dollars.";
    const region = await fetchPricingRegion({ endpoint: "https://app.wallmock.com/api/pricing-region" });
    if (current !== request) return;
    paint(region?.currency ?? "usd");
    document.documentElement.dataset.pricingState = region ? "ready" : "unavailable";
    help.textContent = region ? `${region.source === "fallback" ? "We could not tell your country, so prices are in US dollars." : `Prices in ${region.currency.toUpperCase()}, set from your connection.`}` : "Prices in US dollars. The app shows the price for your region before you pay.";
    status.textContent = region ? `Prices shown in ${region.currency.toUpperCase()}.` : "Price region is unavailable. USD reference prices shown.";
  }
  refresh();
  window.addEventListener("pageshow", (event) => { if (event.persisted) refresh(); });
}
mount();
