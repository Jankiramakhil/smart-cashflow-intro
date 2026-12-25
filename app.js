const CURRENCIES = {
  USD: { symbol: "$", rate: 1 },
  EUR: { symbol: "\u20AC", rate: 0.92 },
  INR: { symbol: "\u20B9", rate: 84 }
};

const PERIOD_SERIES = {
  "6m": {
    label: "6-Month Income vs. Expenses",
    data: [
      { month: "Jul", income: 18400, expense: 12900 },
      { month: "Aug", income: 19800, expense: 13200 },
      { month: "Sep", income: 21200, expense: 13900 },
      { month: "Oct", income: 20500, expense: 14800 },
      { month: "Nov", income: 22100, expense: 14780 },
      { month: "Dec", income: 24850, expense: 14320 }
    ]
  },
  q4: {
    label: "Q4 Monthly Breakdown",
    data: [
      { month: "Oct", income: 20500, expense: 14800 },
      { month: "Nov", income: 22100, expense: 14780 },
      { month: "Dec", income: 24850, expense: 14320 }
    ]
  }
};

const BASE_METRICS = {
  pending: 3180,
  overdueInvoice: 1450,
  budgetRemaining: 1680
};

const PRESETS = {
  retail: { income: 24000, expense: 14000 },
  agency: { income: 36000, expense: 19500 },
  saas: { income: 48000, expense: 22000 }
};

let activeCurrency = "USD";
let activePeriod = "6m";
let activeMonthIndex = 5;

function formatMoney(usdAmount, showPlus = false) {
  const { symbol, rate } = CURRENCIES[activeCurrency];
  const converted = Math.round(usdAmount * rate);
  const sign = converted < 0 ? "-" : showPlus ? "+" : "";
  return `${sign}${symbol}${Math.abs(converted).toLocaleString("en-US")}`;
}

function getSeries() {
  return PERIOD_SERIES[activePeriod].data;
}

function renderMetrics() {
  const series = getSeries();
  const latest = series[series.length - 1];
  const net = latest.income - latest.expense;
  const marginPct = ((net / latest.income) * 100).toFixed(1);

  document.getElementById("kpi-income").textContent = formatMoney(latest.income);
  document.getElementById("kpi-expense").textContent = formatMoney(latest.expense);
  document.getElementById("kpi-balance").textContent = formatMoney(net, true);
  document.getElementById("net-margin-badge").textContent = `+${marginPct}% Net Margin`;
  document.getElementById("kpi-pending").textContent = formatMoney(BASE_METRICS.pending);
  document.getElementById("mini-overdue").textContent = formatMoney(BASE_METRICS.overdueInvoice);
  document.getElementById("mini-remaining").textContent = formatMoney(BASE_METRICS.budgetRemaining);
}

function updateTooltip(index) {
  const series = getSeries();
  const safeIdx = Math.min(index, series.length - 1);
  const item = series[safeIdx];
  const net = item.income - item.expense;
  document.getElementById("chart-tooltip").textContent =
    `${item.month}: Income ${formatMoney(item.income)} \u00B7 Expenses ${formatMoney(item.expense)} \u00B7 Net ${formatMoney(net, true)}`;
}

function renderBars() {
  const series = getSeries();
  const container = document.getElementById("cashflow-bars");
  document.getElementById("chart-title").textContent = PERIOD_SERIES[activePeriod].label;

  container.style.gridTemplateColumns = `repeat(${series.length}, 1fr)`;
  const maxVal = Math.max(...series.map((d) => Math.max(d.income, d.expense)));
  container.innerHTML = "";

  const clampedIndex = Math.min(activeMonthIndex, series.length - 1);

  series.forEach((item, index) => {
    const col = document.createElement("button");
    col.type = "button";
    col.className = `bar-col${index === clampedIndex ? " active" : ""}`;
    col.style.border = "0";
    col.style.background = index === clampedIndex ? "var(--surface-muted)" : "transparent";
    col.setAttribute("aria-label", `${item.month} cashflow`);

    const incHeight = Math.max(12, Math.round((item.income / maxVal) * 86));
    const expHeight = Math.max(12, Math.round((item.expense / maxVal) * 86));

    col.innerHTML = `
      <div class="bar-pair">
        <span class="bar bar-income" style="height: ${incHeight}px;"></span>
        <span class="bar bar-expense" style="height: ${expHeight}px;"></span>
      </div>
      <span class="bar-month">${item.month}</span>
    `;

    const selectMonth = () => {
      activeMonthIndex = index;
      renderBars();
      updateTooltip(index);
    };

    col.addEventListener("mouseenter", selectMonth);
    col.addEventListener("click", selectMonth);
    container.appendChild(col);
  });

  updateTooltip(clampedIndex);
}

function renderSimulator() {
  const incomeInput = document.getElementById("sim-income");
  const expenseInput = document.getElementById("sim-expense");
  const income = Number(incomeInput.value);
  const expense = Number(expenseInput.value);
  const net = income - expense;

  document.getElementById("sim-income-val").textContent = formatMoney(income);
  document.getElementById("sim-expense-val").textContent = formatMoney(expense);

  const netEl = document.getElementById("sim-net");
  const statusEl = document.getElementById("sim-status");
  netEl.textContent = formatMoney(net, net >= 0);

  if (net > income * 0.25) {
    netEl.style.color = "var(--income)";
    statusEl.className = "status-pill paid";
    statusEl.textContent = "Healthy Surplus";
  } else if (net >= 0) {
    netEl.style.color = "var(--warning)";
    statusEl.className = "status-pill pending";
    statusEl.textContent = "Tight Margin";
  } else {
    netEl.style.color = "var(--expense)";
    statusEl.className = "status-pill overdue";
    statusEl.textContent = "Cashflow Deficit";
  }
}

function setupControls() {
  const currencyButtons = document.querySelectorAll(".seg-btn[data-currency]");
  currencyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCurrency = btn.dataset.currency;
      currencyButtons.forEach((b) => b.classList.toggle("active", b === btn));
      renderMetrics();
      renderBars();
      renderSimulator();
    });
  });

  const periodButtons = document.querySelectorAll(".seg-btn[data-period]");
  periodButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activePeriod = btn.dataset.period;
      activeMonthIndex = getSeries().length - 1;
      periodButtons.forEach((b) => b.classList.toggle("active", b === btn));
      renderMetrics();
      renderBars();
    });
  });

  const incomeInput = document.getElementById("sim-income");
  const expenseInput = document.getElementById("sim-expense");
  const presetButtons = document.querySelectorAll(".preset-btn[data-preset]");

  const clearPresetActive = () => {
    presetButtons.forEach((b) => b.classList.remove("active"));
  };

  incomeInput.addEventListener("input", () => {
    clearPresetActive();
    renderSimulator();
  });

  expenseInput.addEventListener("input", () => {
    clearPresetActive();
    renderSimulator();
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = PRESETS[btn.dataset.preset];
      incomeInput.value = preset.income;
      expenseInput.value = preset.expense;
      presetButtons.forEach((b) => b.classList.toggle("active", b === btn));
      renderSimulator();
    });
  });
}

function setupThemeToggle() {
  const root = document.documentElement;
  const toggleBtn = document.getElementById("theme-toggle");
  const moonIcon = document.getElementById("theme-icon-moon");
  const sunIcon = document.getElementById("theme-icon-sun");

  toggleBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    moonIcon.classList.toggle("hidden", next === "dark");
    sunIcon.classList.toggle("hidden", next === "light");
  });
}

let introTimer = null;
let counterFrame = null;

function playIntroAnimation() {
  const overlay = document.getElementById("intro-overlay");
  const counterEl = document.getElementById("intro-counter");
  if (!overlay || !counterEl) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    overlay.classList.add("is-hidden");
    return;
  }

  clearTimeout(introTimer);
  cancelAnimationFrame(counterFrame);

  // Restart CSS animations cleanly
  overlay.classList.remove("is-hidden");
  const wavePath = overlay.querySelector(".intro-wave-path");
  const loaderFill = overlay.querySelector(".intro-loader-fill");
  [wavePath, loaderFill].forEach((el) => {
    if (!el) return;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  });

  const target = 10530;
  const duration = 1600;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    counterEl.textContent = formatMoney(current, true);
    if (progress < 1) {
      counterFrame = requestAnimationFrame(tick);
    }
  };

  counterFrame = requestAnimationFrame(tick);
  introTimer = setTimeout(() => {
    overlay.classList.add("is-hidden");
  }, 2600);
}

function setupIntroOverlay() {
  const overlay = document.getElementById("intro-overlay");
  const skipBtn = document.getElementById("skip-intro");
  const replayBtn = document.getElementById("replay-intro");

  if (skipBtn && overlay) {
    skipBtn.addEventListener("click", () => {
      clearTimeout(introTimer);
      cancelAnimationFrame(counterFrame);
      overlay.classList.add("is-hidden");
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", playIntroAnimation);
  }

  playIntroAnimation();
}

setupControls();
setupThemeToggle();
setupIntroOverlay();
renderMetrics();
renderBars();
renderSimulator();
