// Money helpers
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const ceil = Math.ceil;

export function targets({ monthlySalary, desiredMultiplier, taxBracketPct }) {
  const salary = Number.isFinite(monthlySalary) ? monthlySalary : 0;
  const mult = Number.isFinite(desiredMultiplier) ? desiredMultiplier : 1;
  const tax = Number.isFinite(taxBracketPct) ? taxBracketPct : 0;
  const freedomIncome = salary * mult;
  const grossNeeded = freedomIncome / (1 - (tax || 0) / 100);
  return { freedomIncome, grossNeeded };
}

export function pickPrice(pricingComfort, custom) {
  const map = { low: custom?.low || 999, mid: custom?.mid || 9999, high: custom?.high || 50000 };
  const price = map[pricingComfort] ?? map.mid;
  return { price, map };
}

export function trafficLeads({ monthlyAdBudget, defaultCPL, audienceSize, optInRatePct }) {
  const budget = Math.max(0, Number.isFinite(monthlyAdBudget) ? monthlyAdBudget : 0);
  const cpl = Math.max(0, Number.isFinite(defaultCPL) ? defaultCPL : 0);
  const audience = Math.max(0, Number.isFinite(audienceSize) ? audienceSize : 0);
  const optin = clamp(Number.isFinite(optInRatePct) ? optInRatePct : 0, 0, 100);
  const leadsFromAds = cpl > 0 ? budget / cpl : 0;
  const warmClicks = audience * 0.05; // 5% click
  const warmLeads = Math.min(audience, warmClicks * (optin / 100));
  const totalLeads = Math.max(0, Math.floor(leadsFromAds + warmLeads));
  return { leadsFromAds, warmLeads, totalLeads };
}

export function crForMethod(method, baseCRs, confidence0to100) {
  const baseMap = {
    no_calls_automated: baseCRs.low,
    webinar: baseCRs.mid,
    sales_calls: baseCRs.high,
    hybrid: (baseCRs.mid + baseCRs.high) / 2,
  };
  const base = baseMap[method] ?? baseCRs.mid;
  const adjFactor = clamp(0.75 + (confidence0to100 / 100) * 0.5, 0.5, 1.5); // 0.75–1.25 typical
  const cr = clamp(base * adjFactor, 0, 100);
  return cr; // percent
}

export function unitEconomics({ totalLeads, crPct, price, monthlyAdBudget, fixedMonthlyCosts }) {
  const leads = Math.max(0, Number.isFinite(totalLeads) ? totalLeads : 0);
  const cr = clamp(Number.isFinite(crPct) ? crPct : 0, 0, 100);
  const p = Math.max(0, Number.isFinite(price) ? price : 0);
  const budget = Math.max(0, Number.isFinite(monthlyAdBudget) ? monthlyAdBudget : 0);
  const fixed = Math.max(0, Number.isFinite(fixedMonthlyCosts) ? fixedMonthlyCosts : 0);
  const expectedSales = Math.floor(leads * (cr / 100));
  const expectedRevenue = expectedSales * p;
  const netProfit = expectedRevenue - budget - fixed;
  const roi = budget > 0 ? (expectedRevenue - budget) / budget : null;
  return { expectedSales, expectedRevenue, netProfit, roi };
}

export function unitsNeeded(grossNeeded, price) {
  return price > 0 ? ceil(grossNeeded / price) : Infinity;
}

export function exitTimeline({ netProfit, neededNet, hoursPerWeek, savingsRunwayMonths }) {
  if (netProfit >= neededNet) return { months: 0, status: "ready" };
  let months = 0;
  let runway = Math.max(0, Number.isFinite(savingsRunwayMonths) ? savingsRunwayMonths : 0);
  let net = Math.max(0, Number.isFinite(netProfit) ? netProfit : 0);
  const hours = Math.max(0, Number.isFinite(hoursPerWeek) ? hoursPerWeek : 0);
  const g = Math.min(1 + hours / 100, 1.25); // cap 25%/mo growth
  while (runway > 0 && months < 36 && net < neededNet) {
    net = net * g;
    months += 1;
    runway -= 1;
  }
  return net >= neededNet ? { months, status: "projected" } : { months: null, status: "insufficient" };
}

export function recommendProgram({ bizModel, price, method, currentNet, neededNet }) {
  let primary = "TFP",
    why = "Best for building client/service or general funnels fast.";
  if (bizModel === "course_coaching") {
    primary = "PSP";
    why = "Designed for course/coaching launch & scale.";
  }
  if (bizModel === "digital_products") {
    primary = "OBA";
    why = "Automation-heavy digital product funnels.";
  }
  if (bizModel === "coaching_brand") {
    primary = "PSP";
    why = "Presentation + funnel stack for coaching brand.";
  }
  if (currentNet >= 200000 || neededNet >= 200000) {
    primary = "Scalepad";
    why = "Scaling to 7-figure months, team & LTV.";
  }
  const secondary = method === "no_calls_automated" ? "OBA" : method === "sales_calls" ? "TFP" : "PSP";
  return { primary, secondary, why };
}

export function confidenceScore({ audienceSize, hoursPerWeek, roi, savingsRunwayMonths, crPct }) {
  const parts = [
    clamp((Number.isFinite(audienceSize) ? audienceSize : 0) / 2000, 0, 1),
    clamp((Number.isFinite(hoursPerWeek) ? hoursPerWeek : 0) / 25, 0, 1),
    roi === null ? 0.5 : clamp(((Number.isFinite(roi) ? roi : 0) + 1) / 2, 0, 1),
    clamp((Number.isFinite(savingsRunwayMonths) ? savingsRunwayMonths : 0) / 6, 0, 1),
    clamp((Number.isFinite(crPct) ? crPct : 0) / 5, 0, 1),
  ];
  return Math.round(100 * (parts.reduce((a, b) => a + b, 0) / parts.length));
}

// Advanced Calculator Functions
export function calcSnapshot({ P, p, uplift = 0, refund = 0.05, method = "webinar", B, CPL, A = 0, F = 0 }) {
  const CRmap = { automated: 1.0, webinar: 2.5, calls: 5.0 }; // %
  const CR = CRmap[method] ?? 2.5;

  const AOV = p * (1 + uplift) * (1 - refund);             // ₹
  const K = (CR / 100) * AOV;                             // ₹ per lead
  const paidLeads = CPL > 0 ? (B / CPL) : 0;
  const warmLeads = 0.015 * (A || 0);
  const totalLeads = paidLeads + warmLeads;

  const revenue = totalLeads * K;                           // ₹
  const net = revenue - B - (F || 0);                      // ₹
  const ready = net >= P;

  return {
    inputs: { P, p, uplift, refund, method, B, CPL, A, F, CR },
    derived: { 
      AOV: Math.round(AOV), 
      K: Math.round(K), 
      paidLeads: Math.floor(paidLeads),
      warmLeads: Math.floor(warmLeads), 
      totalLeads: Math.floor(totalLeads),
      revenue: Math.round(revenue), 
      net: Math.round(net), 
      ready 
    }
  };
}

export function budgetToHitTarget({ P, F = 0, K, A = 0, CPL }) {
  if (!(CPL > 0)) return { ok: false, reason: "Set a valid CPL (>0)" };
  const denom = (K / CPL) - 1;
  if (denom <= 0) return { ok: false, reason: "Improve unit economics first (K must exceed CPL)" };
  const Bstar = (P + F - K * 0.015 * A) / denom;
  return { ok: true, Bstar: Math.max(0, Math.round(Bstar)) };
}





