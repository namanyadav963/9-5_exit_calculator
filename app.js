import {
  targets,
  pickPrice,
  trafficLeads,
  crForMethod,
  unitEconomics,
  unitsNeeded,
  exitTimeline,
  recommendProgram,
  confidenceScore,
  clamp,
} from "./calcs.js";

const LS_KEY = "ff_exit_calc_v1";
let isAdvancedMode = false;

const defaults = {
  monthlySalary: 60000,
  desiredMultiplier: 1.5,
  savingsRunwayMonths: 4,
  taxBracketPct: 10,
  hoursPerWeek: 12,
  mode: "part_time",
  bizModel: "course_coaching",
  pricingComfort: "mid",
  customPrices: { low: 999, mid: 9999, high: 50000 },
  audienceSize: 1200,
  monthlyAdBudget: 15000,
  organicConfidence: true,
  defaultCPL: 40,
  optInRatePct: 30,
  method: "webinar",
  crPresets: { low: 1.0, mid: 2.5, high: 5.0 },
  conversionConfidence: 55,
  fixedMonthlyCosts: 3000,
};

const rupeeFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const fmtInt = new Intl.NumberFormat("en-IN");
const fmtPct = (n) => `${(n * 100).toFixed(0)}%`;

function getById(id) { return document.getElementById(id); }
function valNumber(el, fallback = 0) {
  const n = parseFloat(el.value);
  return Number.isFinite(n) ? n : fallback;
}
function setNumber(el, n) { el.value = n; }
function setChecked(name, value) {
  const inputs = document.querySelectorAll(`input[name="${name}"]`);
  inputs.forEach((i) => { i.checked = i.value === value; });
}
function getChecked(name, fallback) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : fallback;
}

function readState() {
  const state = {
    monthlySalary: Math.max(0, valNumber(getById("monthlySalary"), defaults.monthlySalary)),
    desiredMultiplier: clamp(valNumber(getById("desiredMultiplier"), defaults.desiredMultiplier), 1, 3),
    savingsRunwayMonths: Math.max(0, valNumber(getById("savingsRunwayMonths"), defaults.savingsRunwayMonths)),
    taxBracketPct: clamp(valNumber(getById("taxBracketPct"), defaults.taxBracketPct), 0, 50),
    hoursPerWeek: clamp(valNumber(getById("hoursPerWeek"), defaults.hoursPerWeek), 1, 40),
    mode: getChecked("mode", defaults.mode),
    bizModel: getById("bizModel").value,
    pricingComfort: getChecked("pricingComfort", defaults.pricingComfort),
    customPrices: {
      low: Math.max(0, valNumber(getById("customLow"), defaults.customPrices.low)),
      mid: Math.max(0, valNumber(getById("customMid"), defaults.customPrices.mid)),
      high: Math.max(0, valNumber(getById("customHigh"), defaults.customPrices.high)),
    },
    audienceSize: Math.max(0, valNumber(getById("audienceSize"), defaults.audienceSize)),
    monthlyAdBudget: Math.max(0, valNumber(getById("monthlyAdBudget"), defaults.monthlyAdBudget)),
    organicConfidence: !!getById("organicConfidence").checked,
    defaultCPL: Math.max(0, valNumber(getById("defaultCPL"), defaults.defaultCPL)),
    optInRatePct: clamp(valNumber(getById("optInRatePct"), defaults.optInRatePct), 0, 100),
    method: getChecked("method", defaults.method),
    crPresets: {
      low: Math.max(0, valNumber(getById("crLow"), defaults.crPresets.low)),
      mid: Math.max(0, valNumber(getById("crMid"), defaults.crPresets.mid)),
      high: Math.max(0, valNumber(getById("crHigh"), defaults.crPresets.high)),
    },
    conversionConfidence: clamp(valNumber(getById("conversionConfidence"), defaults.conversionConfidence), 0, 100),
    fixedMonthlyCosts: Math.max(0, valNumber(getById("fixedMonthlyCosts"), defaults.fixedMonthlyCosts)),
  };
  return state;
}

function writeDefaults(state) {
  setNumber(getById("monthlySalary"), state.monthlySalary);
  setNumber(getById("desiredMultiplier"), state.desiredMultiplier);
  setNumber(getById("savingsRunwayMonths"), state.savingsRunwayMonths);
  setNumber(getById("taxBracketPct"), state.taxBracketPct);
  setNumber(getById("hoursPerWeek"), state.hoursPerWeek);
  setChecked("mode", state.mode);
  getById("bizModel").value = state.bizModel;
  setChecked("pricingComfort", state.pricingComfort);
  setNumber(getById("customLow"), state.customPrices.low);
  setNumber(getById("customMid"), state.customPrices.mid);
  setNumber(getById("customHigh"), state.customPrices.high);
  setNumber(getById("audienceSize"), state.audienceSize);
  setNumber(getById("monthlyAdBudget"), state.monthlyAdBudget);
  getById("organicConfidence").checked = !!state.organicConfidence;
  setNumber(getById("defaultCPL"), state.defaultCPL);
  setNumber(getById("optInRatePct"), state.optInRatePct);
  setChecked("method", state.method);
  setNumber(getById("crLow"), state.crPresets.low);
  setNumber(getById("crMid"), state.crPresets.mid);
  setNumber(getById("crHigh"), state.crPresets.high);
  setNumber(getById("conversionConfidence"), state.conversionConfidence);
  setNumber(getById("fixedMonthlyCosts"), state.fixedMonthlyCosts);
}

function computeAndRender() {
  const s = readState();

  const t = targets({ monthlySalary: s.monthlySalary, desiredMultiplier: s.desiredMultiplier, taxBracketPct: s.taxBracketPct });
  const pricePick = pickPrice(s.pricingComfort, s.customPrices);
  const unitNeed = unitsNeeded(t.grossNeeded, pricePick.price);
  const traffic = trafficLeads({ monthlyAdBudget: s.monthlyAdBudget, defaultCPL: s.defaultCPL, audienceSize: s.audienceSize, optInRatePct: s.optInRatePct });
  const crPct = crForMethod(s.method, s.crPresets, s.conversionConfidence);
  const econ = unitEconomics({ totalLeads: traffic.totalLeads, crPct, price: pricePick.price, monthlyAdBudget: s.monthlyAdBudget, fixedMonthlyCosts: s.fixedMonthlyCosts });
  const exit = exitTimeline({ netProfit: econ.netProfit, neededNet: t.freedomIncome, hoursPerWeek: s.hoursPerWeek, savingsRunwayMonths: s.savingsRunwayMonths });
  const rec = recommendProgram({ bizModel: s.bizModel, price: pricePick.price, method: s.method, currentNet: econ.netProfit, neededNet: t.freedomIncome });
  const conf = confidenceScore({ audienceSize: s.audienceSize, hoursPerWeek: s.hoursPerWeek, roi: econ.roi, savingsRunwayMonths: s.savingsRunwayMonths, crPct });

  // Update Snapshot
  getById("freedomIncome").textContent = rupeeFormat.format(Math.round(t.freedomIncome));
  getById("grossNeeded").textContent = rupeeFormat.format(Math.round(t.grossNeeded));
  getById("suggestedPrice").textContent = rupeeFormat.format(Math.round(pricePick.price));
  getById("unitsNeeded").textContent = Number.isFinite(unitNeed) ? fmtInt.format(unitNeed) : "—";

  getById("leadsTotal").textContent = fmtInt.format(traffic.totalLeads);
  getById("expectedSales").textContent = fmtInt.format(econ.expectedSales);
  getById("expectedRevenue").textContent = rupeeFormat.format(Math.round(econ.expectedRevenue));
  const netColor = econ.netProfit >= 0 ? "var(--teal)" : "var(--danger)";
  getById("netProfit").textContent = rupeeFormat.format(Math.round(econ.netProfit));
  getById("netProfit").style.color = netColor;
  getById("roi").textContent = econ.roi === null ? "—" : `${(econ.roi * 100).toFixed(0)}%`;

  getById("confidenceScore").textContent = String(conf);
  getById("confidenceBar").style.width = `${conf}%`;

  const timelineText = exit.status === "ready" ? "Ready now" : (exit.status === "projected" ? `~${exit.months} months` : "Insufficient runway");
  getById("exitTimeline").textContent = timelineText;

  getById("badge-program").textContent = rec.primary;
  getById("programWhy").textContent = `${rec.primary} / ${rec.secondary} — ${rec.why}`;

  // Return computed for plan export
  return { state: s, computed: { t, pricePick, unitNeed, traffic, crPct, econ, exit, rec, conf } };
}

function onChange() { computeAndRender(); }

function bindEvents() {
  const inputs = document.querySelectorAll("input, select");
  inputs.forEach((el) => {
    const evt = el.type === "range" ? "input" : "input";
    el.addEventListener(evt, onChange);
    el.addEventListener("change", onChange);
  });
}

function savePlan() {
  const payload = computeAndRender();
  localStorage.setItem(LS_KEY, JSON.stringify(payload));
}

function loadPlan() {
  const raw = localStorage.getItem(LS_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    const s = { ...defaults, ...(data?.state || {}) };
    writeDefaults(s);
    computeAndRender();
  } catch {}
}

function downloadJson() {
  const payload = computeAndRender();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ff_exit_calc_plan.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function generatePlan() {
  const plan7 = getById("plan7");
  const plan30 = getById("plan30");
  const plan90 = getById("plan90");
  plan7.innerHTML = ""; plan30.innerHTML = ""; plan90.innerHTML = "";

  const li = (text) => { const el = document.createElement("li"); el.textContent = text; return el; };

  if (isAdvancedMode) {
    // Advanced mode plan
    const { state: s, computed: c } = computeAndRender();
    const m = s.method;
    const headline = m === "sales_calls" ? "Book 10 strategy calls" : m === "webinar" ? "Run MVP webinar" : "Launch MVP funnel";
    
    // 7-Day
    [
      `${headline}: set hook, headline, 3 subheads`,
      "Add 2-3 proof elements (results, testimonials, credentials)",
      "Checkout with order bump + cart recovery",
      "Connect payments (Razorpay/Stripe) and test",
      "Publish MVP funnel, QA on mobile & desktop",
    ].forEach((t) => plan7.appendChild(li(t)));

    // 30-Day
    [
      "Launch basic ads + remarketing (pixel/events set)",
      "WhatsApp + email cadence (welcome + value + CTA)",
      "Track E/PV in analytics; set benchmarks",
      "A/B test hero (hook, headline, price)",
    ].forEach((t) => plan30.appendChild(li(t)));

    // 90-Day
    [
      "Add upsell/downsell path to increase AOV",
      m === "sales_calls" ? "Implement call booking + sales script" : (m === "webinar" ? "Refine webinar flow + remarketing" : "Optimize automated sequence"),
      "LTV nurturing: post-purchase, community, referrals",
    ].forEach((t) => plan90.appendChild(li(t)));
  } else {
    // Simple mode plan
    const { state, result } = updateSimpleSnapshot();
    
    // 7-Day Simple Plan
    [
      `Set up your ${rupeeFormat.format(state.price)} product/service`,
      "Create simple landing page with 3 key benefits",
      "Set up basic payment processing (Razorpay/Stripe)",
      "Create 3-5 social media posts about your offer",
      "Reach out to 10 potential customers directly"
    ].forEach((t) => plan7.appendChild(li(t)));

    // 30-Day Simple Plan
    [
      `Focus on getting ${state.sales} sales this month`,
      "Create email/WhatsApp list of interested prospects",
      "Ask for testimonials from first customers",
      "Refine your offer based on customer feedback"
    ].forEach((t) => plan30.appendChild(li(t)));

    // 90-Day Simple Plan
    [
      result.isReady ? "You're ready to exit! 🎉" : "Keep building your business systematically",
      "Scale to 2x your current sales target",
      "Build recurring revenue streams",
      "Create systems to reduce your time investment"
    ].forEach((t) => plan90.appendChild(li(t)));
  }

  // Scroll to plan
  document.getElementById("actionPlan").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Simple Calculator Functions
function simpleCalcSnapshot({ salary, safetyLevel, savings, growth, price, sales, hours, runway }) {
  const safetyMonths = { conservative: 8, moderate: 6, aggressive: 4 }[safetyLevel] || 6;
  const safetyNet = salary * safetyMonths;
  
  const monthlyBusinessIncome = price * sales;
  const totalMonthlyIncome = savings + monthlyBusinessIncome;
  const businessGrowth = (growth / 100) + 1;
  
  // Simple master equation: Months Until Exit = Safety Net ÷ (Monthly Savings + Business Growth)
  const monthsToExit = safetyNet / (totalMonthlyIncome * businessGrowth);
  
  const isReady = totalMonthlyIncome >= salary;
  const confidence = Math.min(100, Math.max(0, 
    (totalMonthlyIncome / salary) * 50 + 
    (runway / 6) * 25 + 
    (hours / 20) * 25
  ));
  
  return {
    safetyNet: Math.round(safetyNet),
    monthlyBusinessIncome: Math.round(monthlyBusinessIncome),
    totalMonthlyIncome: Math.round(totalMonthlyIncome),
    monthsToExit: Math.round(monthsToExit * 10) / 10,
    isReady,
    confidence: Math.round(confidence),
    safetyLevel
  };
}

function updateSimpleSnapshot() {
  const state = {
    salary: valNumber(getById("simple-salary"), 60000),
    safetyLevel: getById("simple-safety-level").value,
    savings: valNumber(getById("simple-savings"), 15000),
    growth: valNumber(getById("simple-growth"), 10),
    price: valNumber(getById("simple-price"), 9999),
    sales: valNumber(getById("simple-sales"), 5),
    hours: valNumber(getById("simple-hours"), 12),
    runway: valNumber(getById("simple-runway"), 4)
  };
  
  const result = simpleCalcSnapshot(state);
  
  // Update traffic light
  updateTrafficLight(result.safetyLevel);
  
  // Update snapshot display
  getById("freedomIncome").textContent = rupeeFormat.format(state.salary);
  getById("grossNeeded").textContent = rupeeFormat.format(result.safetyNet);
  getById("suggestedPrice").textContent = rupeeFormat.format(state.price);
  getById("unitsNeeded").textContent = state.sales;
  
  getById("leadsTotal").textContent = "—";
  getById("expectedSales").textContent = state.sales;
  getById("expectedRevenue").textContent = rupeeFormat.format(result.monthlyBusinessIncome);
  getById("netProfit").textContent = rupeeFormat.format(result.totalMonthlyIncome);
  getById("roi").textContent = "—";
  
  getById("confidenceScore").textContent = String(result.confidence);
  getById("confidenceBar").style.width = `${result.confidence}%`;
  
  const timelineText = result.isReady ? "Ready now" : `~${result.monthsToExit} months`;
  getById("exitTimeline").textContent = timelineText;
  
  getById("badge-program").textContent = result.safetyLevel.toUpperCase();
  getById("programWhy").textContent = `${result.safetyLevel} safety level — ${result.isReady ? 'Ready to exit!' : 'Keep building...'}`;
  
  return { state, result };
}

function updateTrafficLight(activeLevel) {
  const dots = document.querySelectorAll(".traffic-dot");
  dots.forEach(dot => {
    dot.classList.remove("active");
    if (dot.dataset.level === activeLevel) {
      dot.classList.add("active");
    }
  });
}

function toggleMode() {
  isAdvancedMode = !isAdvancedMode;
  const toggle = getById("mode-toggle");
  const simpleCalc = getById("simple-calculator");
  const advancedCalc = getById("advanced-calculator");
  
  if (isAdvancedMode) {
    toggle.classList.add("active");
    simpleCalc.style.display = "none";
    advancedCalc.style.display = "block";
    computeAndRender();
  } else {
    toggle.classList.remove("active");
    simpleCalc.style.display = "block";
    advancedCalc.style.display = "none";
    updateSimpleSnapshot();
  }
}

function bindSimpleEvents() {
  const simpleInputs = document.querySelectorAll("#simple-calculator input, #simple-calculator select");
  simpleInputs.forEach(el => {
    el.addEventListener("input", updateSimpleSnapshot);
    el.addEventListener("change", updateSimpleSnapshot);
  });
}

function init() {
  writeDefaults(defaults);
  bindEvents();
  bindSimpleEvents();
  
  // Set initial mode
  toggleMode();
  
  computeAndRender();
  // Buttons
  getById("btn-save").addEventListener("click", savePlan);
  getById("btn-load").addEventListener("click", loadPlan);
  getById("btn-generate").addEventListener("click", generatePlan);
  getById("btn-print").addEventListener("click", () => window.print());
  getById("btn-download").addEventListener("click", downloadJson);
  getById("mode-toggle").addEventListener("click", toggleMode);
}

document.addEventListener("DOMContentLoaded", init);





