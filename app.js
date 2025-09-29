// Vanilla JS implementation for Simple and Intermediate modes
const rupeeFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
function $(id){ return document.getElementById(id); }
function num(el, d=0){ const n = parseFloat(el?.value); return Number.isFinite(n) ? n : d; }

let intermediateOn = false;

function setTraffic(light){
  const map = { red: $("dot-red"), yellow: $("dot-yellow"), green: $("dot-green") };
  Object.values(map).forEach(el => el && el.classList.remove("active"));
  if (map[light]) map[light].classList.add("active");
}

function renderNextSteps(){
  const steps = [
    "Use a Webinar Funnel template and set a date in 7–14 days.",
    "Add a small bump (e.g., ₹999) on checkout to increase order value.",
    "Run basic retargeting ads; follow up on WhatsApp.",
  ];
  const ul = $("next-steps");
  if (!ul) return;
  ul.innerHTML = "";
  steps.forEach(t=>{ const li=document.createElement("li"); li.textContent=t; ul.appendChild(li); });
}

// SIMPLE MODE
function simpleCalculate(){
  const expenses = num($("s_expenses"), 0);
  const months = parseInt($("s_safety")?.value || "6", 10);
  const savings = num($("s_savings"), 0);
  const profit = num($("s_profit"), 0);
  const growth = num($("s_growth"), 0);
  const target = num($("s_target"), NaN);

  const safetyNet = Math.max(0, expenses * months);
  const inflow = Math.max(0, savings + profit + growth);
  const monthsExit = inflow > 0 ? (safetyNet / inflow) : null;

  $("out_safety").textContent = rupeeFormat.format(Math.round(safetyNet));
  $("out_inflow").textContent = rupeeFormat.format(Math.round(inflow));
  $("out_months").textContent = inflow > 0 ? String(Math.round(monthsExit * 10) / 10) : "—";
  $("out_target").textContent = Number.isFinite(target) && target > 0 ? rupeeFormat.format(Math.round(target)) : "—";

  if (!(inflow > 0)) {
    setTraffic("red");
    $("status-text").textContent = "Increase savings or growth to get a timeline.";
  } else if (monthsExit <= 3) {
    setTraffic("green");
    $("status-text").textContent = "🟢 Good – you’re close.";
  } else if (monthsExit <= 6) {
    setTraffic("yellow");
    $("status-text").textContent = "🟡 Moderate – keep pushing.";
  } else {
    setTraffic("red");
    $("status-text").textContent = "🔴 Needs work – grow savings or profit.";
  }

  renderNextSteps();
}

// INTERMEDIATE MODE
function intermediateCalculate(){
  const P = num($("i_P"), 0);
  const p = num($("i_p"), 0);
  const method = $("i_method")?.value || "webinar";
  const uplift = num($("i_uplift"), 0.2);
  const refund = num($("i_refund"), 0.05);
  const B = num($("i_B"), 0);
  const CPL = num($("i_CPL"), 0);
  const A = num($("i_A"), 0);
  const F = num($("i_F"), 0);

  const CRmap = { automated: 1.0, webinar: 2.5, calls: 5.0 };
  const CR = CRmap[method] ?? 2.5;

  const AOV = p * (1 + uplift) * (1 - refund);
  const leadsAds = CPL > 0 ? (B / CPL) : 0;
  const leadsWarm = 0.015 * A;
  const leadsTotal = Math.max(0, Math.floor(leadsAds + leadsWarm));
  const sales = leadsTotal * (CR / 100);
  const revenue = sales * AOV;
  const net = revenue - B - F;

  $("out_aov").textContent = AOV > 0 ? rupeeFormat.format(Math.round(AOV)) : "—";
  $("out_leads").textContent = `${Math.floor(leadsAds)} + ${Math.floor(leadsWarm)} = ${leadsTotal}`;
  $("out_rev").textContent = rupeeFormat.format(Math.round(revenue));
  $("out_net").textContent = rupeeFormat.format(Math.round(net));
  $("out_desired").textContent = P > 0 ? rupeeFormat.format(Math.round(P)) : "—";

  const ready = P > 0 && net >= P;
  $("out_ready").textContent = ready ? "✅ Net ≥ Desired Take-Home" : "❌ Not yet";

  const K = (CR / 100) * AOV; // revenue per lead
  if (!(CPL > 0)) {
    $("out_budget").textContent = "Set a valid Cost per Lead (> 0).";
  } else if (!(K > CPL)) {
    $("out_budget").textContent = "Improve unit economics (₹ per lead must exceed cost per lead).";
  } else {
    const denom = (K / CPL) - 1;
    const Bstar = (P + F - K * 0.015 * A) / denom;
    $("out_budget").textContent = rupeeFormat.format(Math.max(0, Math.round(Bstar)));
  }

  if (ready) {
    setTraffic("green");
    $("status-text").textContent = "🟢 On track – ready or near ready.";
  } else if (P > 0 && net >= 0.66 * P) {
    setTraffic("yellow");
    $("status-text").textContent = "🟡 Moderate – close, keep improving.";
  } else {
    setTraffic("red");
    $("status-text").textContent = "🔴 Needs work – raise conversions or lower lead costs.";
  }

  renderNextSteps();
}

function setMode(intermediate){
  intermediateOn = !!intermediate;
  const badge = $("mode-badge"); if (badge) badge.textContent = intermediateOn ? "Intermediate" : "Simple";
  const out = $("intermediate-out"); if (out) out.style.display = intermediateOn ? "block" : "none";
  const sc = $("simple-card"); if (sc) sc.style.display = intermediateOn ? "none" : "block";
  const ic = $("intermediate-card"); if (ic) ic.style.display = intermediateOn ? "block" : "none";
  const btn = $("mode-toggle"); if (btn){ btn.classList.toggle("active", intermediateOn); btn.setAttribute("aria-checked", String(intermediateOn)); }
}

function fillDemo(){
  // Simple
  $("s_expenses").value = 45000;
  $("s_safety").value = "6";
  $("s_savings").value = 15000;
  $("s_profit").value = 0;
  $("s_growth").value = 12000;
  $("s_target").value = 60000;

  // Intermediate
  $("i_P").value = 60000;
  $("i_p").value = 9999;
  $("i_method").value = "webinar";
  $("i_uplift").value = 0.2;
  $("i_refund").value = 0.05;
  $("i_B").value = 15000;
  $("i_CPL").value = 40;
  $("i_A").value = 1200;
  $("i_F").value = 3000;
}

function init(){
  const toggle = $("mode-toggle");
  if (toggle){ toggle.addEventListener("click", () => { setMode(!intermediateOn); (intermediateOn?intermediateCalculate:simpleCalculate)(); }); }
  const calcS = $("btn-simple-calc"); if (calcS) calcS.addEventListener("click", simpleCalculate);
  const calcI = $("btn-intermediate-calc"); if (calcI) calcI.addEventListener("click", intermediateCalculate);
  const demo = $("btn-simple-demo"); if (demo) demo.addEventListener("click", () => { fillDemo(); simpleCalculate(); });

  // Prefill demo for acceptance testing
  fillDemo();
  setMode(false);
  simpleCalculate();
}

document.addEventListener("DOMContentLoaded", init);
