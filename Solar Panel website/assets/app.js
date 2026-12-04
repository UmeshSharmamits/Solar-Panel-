"use strict";

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupTheme();
  setCurrentYear();
  setupCalculator();
  setupRoofTool();
  setupPlanExplorer();
  setupAccordion();
  setupContactForm();
});

function setupNavigation() {
  const button = document.querySelector(".nav-toggle");
  const menu = document.querySelector(".site-menu");
  if (!button || !menu) return;
  button.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "Close" : "Menu";
  });
}

function setupTheme() {
  const toggle = document.querySelector(".theme-toggle");
  const saved = localStorage.getItem("solarwise-theme");
  if (saved === "dark") document.body.classList.add("dark-mode");
  if (!toggle) return;
  toggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    localStorage.setItem("solarwise-theme", document.body.classList.contains("dark-mode") ? "dark" : "light");
  });
}

function setCurrentYear() {
  document.querySelectorAll(".current-year").forEach((item) => { item.textContent = new Date().getFullYear(); });
}

function setupCalculator() {
  const form = document.querySelector("#solar-form");
  if (!form) return;
  const clearError = (id) => { document.querySelector(`#${id}-error`).textContent = ""; };
  const showError = (id, message) => { document.querySelector(`#${id}-error`).textContent = message; };
  ["units", "sun-hours", "roof-area", "electricity-rate"].forEach((id) => {
    document.querySelector(`#${id}`).addEventListener("input", () => clearError(id));
  });
  form.addEventListener("reset", () => {
    document.querySelector("#result-content").hidden = true;
    document.querySelector("#result-title").textContent = "Enter your details to begin";
    document.querySelector("#result-message").textContent = "We will suggest a system size based on your usage and sunlight.";
    document.querySelector("#roof-check").textContent = "";
    ["units", "sun-hours", "roof-area", "electricity-rate"].forEach((id) => clearError(id));
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const units = Number(document.querySelector("#units").value);
    const sunHours = Number(document.querySelector("#sun-hours").value);
    const roofArea = Number(document.querySelector("#roof-area").value);
    const rate = Number(document.querySelector("#electricity-rate").value);
    let valid = true;
    if (!(units >= 1 && units <= 10000)) { showError("units", "Enter monthly usage between 1 and 10,000 units."); valid = false; }
    if (!(sunHours > 0)) { showError("sun-hours", "Please select the sunlight level."); valid = false; }
    if (!(roofArea >= 20 && roofArea <= 100000)) { showError("roof-area", "Enter usable roof area of at least 20 sq. ft."); valid = false; }
    if (!(rate >= 1 && rate <= 100)) { showError("electricity-rate", "Enter a rate between ₹1 and ₹100."); valid = false; }
    if (!valid) return;
    const shadeFactor = document.querySelector('input[name="shade"]:checked').value === "some" ? 0.9 : 1;
    const rawCapacity = (units / 30) / (sunHours * 0.8 * shadeFactor);
    const capacity = Math.max(0.5, Math.ceil(rawCapacity * 2) / 2);
    const panels = Math.ceil((capacity * 1000) / 550);
    const roofNeeded = panels * 28;
    const annualOutput = Math.round(capacity * sunHours * 0.8 * shadeFactor * 365);
    const monthlySavings = Math.round(Math.min(units, annualOutput / 12) * rate);
    document.querySelector("#result-title").textContent = "Your indicative solar estimate";
    document.querySelector("#result-message").textContent = "Based on the details you entered:";
    document.querySelector("#capacity-value").textContent = `${capacity.toFixed(1)} kW`;
    document.querySelector("#panel-count").textContent = panels;
    document.querySelector("#annual-output").textContent = annualOutput.toLocaleString("en-IN");
    document.querySelector("#monthly-savings").textContent = `₹${monthlySavings.toLocaleString("en-IN")}`;
    const roofCheck = document.querySelector("#roof-check");
    if (roofArea >= roofNeeded) {
      roofCheck.className = "roof-check good";
      roofCheck.textContent = `✓ Your stated roof area appears sufficient. Approx. ${roofNeeded} sq. ft. is needed for these panels.`;
    } else {
      roofCheck.className = "roof-check warning";
      roofCheck.textContent = `! This estimate needs about ${roofNeeded} sq. ft., which is more than your stated roof area. Discuss higher-efficiency panels or a different system size with an installer.`;
    }
    document.querySelector("#result-content").hidden = false;
  });
  // A query-string demo is useful when presenting the assignment: calculator.html?demo=1
  if (new URLSearchParams(window.location.search).get("demo") === "1") {
    document.querySelector("#units").value = "300";
    document.querySelector("#sun-hours").value = "4.5";
    document.querySelector("#roof-area").value = "450";
    form.requestSubmit();
  }
}

function setupRoofTool() {
  const slider = document.querySelector("#roof-slider");
  if (!slider) return;
  const update = () => {
    const area = Number(slider.value);
    const panels = Math.floor(area / 28);
    const capacity = (panels * 0.55).toFixed(1);
    document.querySelector("#roof-output").value = area;
    document.querySelector("#fit-panels").textContent = panels;
    document.querySelector("#fit-capacity").textContent = `${capacity} kW`;
    document.querySelector("#fit-households").textContent = panels < 6 ? "1 small" : panels < 12 ? "1–2" : panels < 20 ? "2–3" : "3+";
  };
  slider.addEventListener("input", update);
  update();
}

function setupPlanExplorer() {
  const container = document.querySelector("#plan-cards");
  const status = document.querySelector("#xml-status");
  const filter = document.querySelector("#plan-filter");
  if (!container || !status || !filter) return;
  let plans = [];
  const render = () => {
    const value = filter.value;
    const selection = value === "all" ? plans : plans.filter((plan) => plan.category === value);
    container.innerHTML = selection.map((plan) => `<article class="plan-card"><span class="plan-badge">${escapeHTML(plan.category)} plan</span><h3>${escapeHTML(plan.name)}</h3><p class="plan-capacity">${escapeHTML(plan.capacity)} <small>kW</small></p><ul><li><strong>${escapeHTML(plan.panels)}</strong> × 550W panels</li><li><strong>${escapeHTML(plan.roofArea)}</strong> sq. ft. suggested roof</li><li><strong>${escapeHTML(plan.generation)}</strong> kWh / month*</li></ul><p>${escapeHTML(plan.bestFor)}</p><p class="plan-feature">✓ ${escapeHTML(plan.feature)}</p></article>`).join("") || "<p>No plans match this selection.</p>";
  };
  fetch("plans.xml")
    .then((response) => { if (!response.ok) throw new Error("XML file could not be read"); return response.text(); })
    .then((xmlText) => {
      const xml = new DOMParser().parseFromString(xmlText, "application/xml");
      if (xml.querySelector("parsererror")) throw new Error("XML file is not well-formed");
      plans = [...xml.querySelectorAll("plan")].map((plan) => ({
        category: plan.getAttribute("category"), name: textOf(plan, "name"), capacity: textOf(plan, "capacity"), panels: textOf(plan, "panels"), roofArea: textOf(plan, "roofArea"), generation: textOf(plan, "monthlyGeneration"), bestFor: textOf(plan, "bestFor"), feature: textOf(plan, "feature")
      }));
      status.textContent = `Loaded ${plans.length} sample plans from the XML file.`;
      render();
    })
    .catch(() => {
      status.textContent = "The XML data could not load. Please open this project using a local web server (for example, VS Code Live Server).";
    });
  filter.addEventListener("change", render);
}

function textOf(parent, selector) { const node = parent.querySelector(selector); return node ? node.textContent.trim() : ""; }
function escapeHTML(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#39;", '"':"&quot;" }[char])); }

function setupAccordion() {
  document.querySelectorAll(".faq-item button").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      const answer = item.querySelector(".faq-answer");
      const open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      answer.hidden = open;
      item.classList.toggle("open", !open);
    });
  });
}

function setupContactForm() {
  const form = document.querySelector("#contact-form");
  if (!form) return;
  const message = document.querySelector("#message");
  const count = document.querySelector("#message-count");
  const setError = (id, messageText) => { document.querySelector(`#${id}-error`).textContent = messageText; };
  ["name", "email", "topic", "message"].forEach((id) => document.querySelector(`#${id}`).addEventListener("input", () => setError(id, "")));
  message.addEventListener("input", () => { count.value = `${message.value.length} / 500`; });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.querySelector("#name").value.trim();
    const email = document.querySelector("#email").value.trim();
    const topic = document.querySelector("#topic").value;
    const messageText = message.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let valid = true;
    if (name.length < 2) { setError("name", "Please enter your full name."); valid = false; }
    if (!emailPattern.test(email)) { setError("email", "Enter a valid email address."); valid = false; }
    if (!topic) { setError("topic", "Please select a topic."); valid = false; }
    if (messageText.length < 10) { setError("message", "Please write at least 10 characters."); valid = false; }
    if (!valid) return;
    document.querySelector("#contact-success").textContent = `Thank you, ${name}! Your demonstration message has passed validation.`;
    form.reset();
    count.value = "0 / 500";
  });
}
