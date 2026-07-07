// Income Percentage Tracker

const CATEGORIES = [
  // ── Needs ──────────────────────────────────────────────
  {
    id: 'housing',
    label: 'Housing',
    group: 'needs',
    hint: 'Mortgage or rent',
    benchmark: { type: 'max', value: 0.28, label: '≤ 28%' },
    color: '#6366f1',
  },
  {
    id: 'utilities',
    label: 'Utilities',
    group: 'needs',
    hint: 'Electric, gas, water, internet, phone',
    benchmark: { type: 'max', value: 0.08, label: '≤ 8%' },
    color: '#818cf8',
  },
  {
    id: 'transportation',
    label: 'Transportation',
    group: 'needs',
    hint: 'Car payment, gas, insurance, maintenance',
    benchmark: { type: 'max', value: 0.15, label: '≤ 15%' },
    color: '#f59e0b',
  },
  {
    id: 'groceries',
    label: 'Groceries',
    group: 'needs',
    hint: 'Food & household supplies',
    benchmark: { type: 'max', value: 0.12, label: '10–12%' },
    color: '#34d399',
  },
  {
    id: 'healthcare',
    label: 'Healthcare',
    group: 'needs',
    hint: 'Insurance premiums, copays, prescriptions',
    benchmark: { type: 'max', value: 0.10, label: '≤ 10%' },
    color: '#06b6d4',
  },
  {
    id: 'homerepair',
    label: 'Home Maintenance',
    group: 'needs',
    hint: 'Repairs, upkeep, home goods & supplies',
    benchmark: { type: 'max', value: 0.03, label: '1–3%' },
    color: '#2dd4bf',
  },

  // ── Savings ────────────────────────────────────────────
  {
    id: 'retirement',
    label: 'Retirement',
    group: 'savings',
    hint: '401(k), IRA, pension contributions',
    benchmark: { type: 'min', value: 0.15, label: '≥ 15%' },
    color: '#f43f5e',
  },
  {
    id: 'savings',
    label: 'Savings / Emergency',
    group: 'savings',
    hint: 'Liquid savings & emergency fund (3–6 months expenses)',
    benchmark: { type: 'min', value: 0.05, label: '≥ 5%' },
    color: '#fb923c',
  },
  {
    id: 'debt',
    label: 'Debt Payments',
    group: 'savings',
    hint: 'Student loans, credit cards, personal loans (non-mortgage)',
    benchmark: { type: 'max', value: 0.10, label: '≤ 10%' },
    color: '#f97316',
  },

  // ── Lifestyle ──────────────────────────────────────────
  {
    id: 'dining',
    label: 'Dining & Entertainment',
    group: 'lifestyle',
    hint: 'Restaurants, bars, events, concerts',
    benchmark: { type: 'max', value: 0.10, label: '≤ 10%' },
    color: '#ec4899',
  },
  {
    id: 'personal',
    label: 'Personal & Shopping',
    group: 'lifestyle',
    hint: 'Clothing, personal care, gifts',
    benchmark: { type: 'max', value: 0.08, label: '≤ 8%' },
    color: '#a855f7',
  },
  {
    id: 'travel',
    label: 'Travel',
    group: 'lifestyle',
    hint: 'Vacations, flights, hotels, trips',
    benchmark: { type: 'max', value: 0.10, label: '7–10%' },
    color: '#4ade80',
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    group: 'lifestyle',
    hint: 'Streaming, software, memberships',
    benchmark: { type: 'max', value: 0.03, label: '≤ 3%' },
    color: '#38bdf8',
  },
  {
    id: 'philanthropy',
    label: 'Philanthropy',
    group: 'lifestyle',
    hint: 'Charitable giving, donations, tithing',
    benchmark: { type: 'max', value: 0.05, label: '2–5% suggested' },
    color: '#c084fc',
  },
  {
    id: 'misc',
    label: 'Miscellaneous',
    group: 'lifestyle',
    hint: 'Hobbies, personal development, other',
    benchmark: { type: 'max', value: 0.05, label: '≤ 5%' },
    color: '#64748b',
  },
];

const GROUPS = {
  needs: {
    label: 'Needs',
    target: 0.50,
    targetLabel: '≈ 50% target',
    description: 'Housing, utilities, transportation, food, healthcare',
    // For status: spending over target is bad
    statusType: 'max',
  },
  savings: {
    label: 'Savings & Debt',
    target: 0.20,
    targetLabel: '≈ 20% target',
    description: 'Retirement, emergency fund, debt payoff',
    // For status: spending under target is bad (save more)
    statusType: 'min',
  },
  lifestyle: {
    label: 'Lifestyle',
    target: 0.30,
    targetLabel: '≈ 30% target',
    description: 'Dining, personal spending, entertainment',
    statusType: 'max',
  },
};

// ── Formatting ───────────────────────────────────────────

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatWithCommas(n) {
  return Math.round(Math.max(0, n)).toLocaleString('en-US');
}

function parseCurrency(str) {
  const n = parseFloat(String(str).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
}

function formatPct(n, decimals = 1) {
  return `${n.toFixed(decimals)}%`;
}

// ── Status logic ─────────────────────────────────────────

function getStatus(pct, benchmark) {
  if (pct === 0) return 'empty';
  if (benchmark.type === 'max') {
    if (pct <= benchmark.value)        return 'good';
    if (pct <= benchmark.value * 1.33) return 'caution';
    return 'over';
  }
  // min type (retirement, savings) — being under the minimum is the problem
  if (pct >= benchmark.value)          return 'good';
  if (pct >= benchmark.value * 0.50)   return 'caution';
  return 'under';
}

function getGroupStatus(pct, group) {
  if (pct === 0) return '';
  if (group.statusType === 'max') {
    if (pct <= group.target)        return 'good';
    if (pct <= group.target * 1.2)  return 'caution';
    return 'over';
  }
  // min (savings)
  if (pct >= group.target)          return 'good';
  if (pct >= group.target * 0.5)    return 'caution';
  return 'under';
}

// ── DOM building ─────────────────────────────────────────

function buildCategoryGroups() {
  const container = document.getElementById('categoryGroups');
  container.innerHTML = '';

  ['needs', 'savings', 'lifestyle'].forEach(groupId => {
    const group = GROUPS[groupId];
    const cats  = CATEGORIES.filter(c => c.group === groupId);

    const section = document.createElement('div');
    section.className = 'group-card';
    section.id = `group-${groupId}`;

    section.innerHTML = `
      <div class="group-header">
        <div>
          <h3 class="group-title">${group.label}</h3>
          <p class="group-meta">${group.description}</p>
        </div>
        <div class="group-totals">
          <span class="group-pct" id="gpct-${groupId}">—</span>
          <span class="group-target">${group.targetLabel}</span>
        </div>
      </div>
      <div class="category-rows">
        ${cats.map(buildRowHTML).join('')}
      </div>
    `;

    container.appendChild(section);
  });
}

function buildRowHTML(cat) {
  return `
    <div class="category-row" id="row-${cat.id}">
      <div class="row-main">
        <div class="row-label">
          <span class="row-label-dot" style="background:${cat.color}"></span>
          <div>
            <div class="row-label-text">${cat.label}</div>
            <div class="row-hint">${cat.hint}</div>
          </div>
        </div>
        <div class="row-input-wrap currency-wrap">
          <span class="currency-prefix sm">$</span>
          <input
            type="text"
            id="cat-${cat.id}"
            class="cat-input"
            value="0"
            inputmode="numeric"
            autocomplete="off"
            aria-label="${cat.label} monthly amount"
          />
          <span class="input-suffix sm">/mo</span>
        </div>
        <div class="row-annual" id="annual-${cat.id}">—</div>
        <div class="row-pct" id="pct-${cat.id}">—</div>
      </div>
      <div class="row-bar-section">
        <div class="bar-wrap">
          <div class="progress-track">
            <div class="progress-fill fill-empty" id="fill-${cat.id}" style="width:0%"></div>
          </div>
          <div class="benchmark-marker" style="left:50%"></div>
        </div>
        <div class="row-benchmark" id="bench-${cat.id}">${cat.benchmark.label}</div>
      </div>
    </div>
  `;
}

// ── Update functions ─────────────────────────────────────

function updateRow(cat, monthly, annualGross) {
  const annual  = monthly * 12;
  const pct     = annualGross > 0 ? annual / annualGross : 0;
  const status  = getStatus(pct, cat.benchmark);

  const annualEl = document.getElementById(`annual-${cat.id}`);
  const pctEl    = document.getElementById(`pct-${cat.id}`);
  const fillEl   = document.getElementById(`fill-${cat.id}`);
  const benchEl  = document.getElementById(`bench-${cat.id}`);

  annualEl.textContent = annual > 0 ? `${formatCurrency(annual)}/yr` : '—';

  if (pct > 0 && annualGross > 0) {
    pctEl.textContent = formatPct(pct * 100);
    pctEl.className   = `row-pct status-${status}`;
  } else {
    pctEl.textContent = '—';
    pctEl.className   = 'row-pct';
  }

  // Bar fills relative to benchmark: benchmark value = 50% of bar width
  const scale    = cat.benchmark.value * 2;
  const fillPct  = scale > 0 ? Math.min((pct / scale) * 100, 100) : 0;
  fillEl.style.width = `${fillPct}%`;
  fillEl.className   = `progress-fill fill-${status}`;

  benchEl.textContent = `${cat.benchmark.label} of gross`;
  benchEl.className   = status !== 'empty' ? `row-benchmark bench-${status}` : 'row-benchmark';
}

function updateGroupHeader(groupId, groupPct) {
  const el    = document.getElementById(`gpct-${groupId}`);
  const group = GROUPS[groupId];
  const status = getGroupStatus(groupPct, group);

  if (el) {
    el.textContent = groupPct > 0 ? formatPct(groupPct * 100) : '—';
    el.className   = status ? `group-pct status-${status}` : 'group-pct';
  }
}

function updateSummaryStats(totalAnnual, annualGross, taxRates) {
  const el             = document.getElementById('summaryStats');
  const estimatedTaxes = annualGross * taxRates.combined;
  const netRemaining   = annualGross - totalAnnual - estimatedTaxes;
  const hasExpenses    = annualGross > 0 && totalAnnual > 0;
  const hasTaxes       = taxRates.combined > 0 && annualGross > 0;

  const expensePct = hasExpenses
    ? `<span class="summary-pct">${formatPct(totalAnnual / annualGross * 100, 0)}</span>` : '';
  const taxPct = hasTaxes
    ? `<span class="summary-pct">${formatPct(taxRates.combined * 100, 0)}</span>` : '';

  const remainingPct    = annualGross > 0 ? netRemaining / annualGross : 0;
  const remainingClass  = netRemaining < 0 ? 'val-over'
    : remainingPct < 0.05 ? 'val-caution'
    : annualGross > 0 ? 'val-good' : '';

  el.innerHTML = `
    <div class="summary-stat">
      <span class="summary-stat-label">Total Expenses</span>
      <span class="summary-stat-value">${hasExpenses ? formatCurrency(totalAnnual) : '—'}${expensePct}</span>
    </div>
    <div class="summary-stat">
      <span class="summary-stat-label">Est. Taxes</span>
      <span class="summary-stat-value">${hasTaxes ? formatCurrency(estimatedTaxes) : '—'}${taxPct}</span>
    </div>
    <div class="summary-stat">
      <span class="summary-stat-label">Net Remaining</span>
      <span class="summary-stat-value ${remainingClass}">${annualGross > 0 ? formatCurrency(netRemaining) : '—'}</span>
    </div>
  `;
}

function updateRuleGuide(groupTotals) {
  const el = document.getElementById('ruleGuide');

  el.innerHTML = ['needs', 'savings', 'lifestyle'].map(gId => {
    const group  = GROUPS[gId];
    const pct    = groupTotals[gId] || 0;
    const status = getGroupStatus(pct, group);
    const scale  = group.target * 2;
    const fillPct = scale > 0 ? Math.min((pct / scale) * 100, 100) : 0;
    const hasData = pct > 0;

    return `
      <div class="rule-row">
        <div class="rule-top">
          <span class="rule-label">${group.label}</span>
          <div class="rule-pcts">
            <span class="rule-actual ${status ? `status-${status}` : ''}">${hasData ? formatPct(pct * 100, 0) : '—'}</span>
            <span class="rule-target-label"> / ${formatPct(group.target * 100, 0)}</span>
          </div>
        </div>
        <div class="rule-track">
          <div class="rule-fill ${status ? `fill-${status}` : ''}" style="width:${fillPct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function updateBanner(totalPct, categoryData, annualGross) {
  const banner = document.getElementById('summaryBanner');
  if (annualGross === 0 || categoryData.every(d => d.monthly === 0)) {
    banner.innerHTML = '<span class="status-pill none">Enter expenses to start</span>';
    return;
  }

  const problemCount = categoryData.filter(d => {
    if (d.monthly === 0) return false;
    const pct    = (d.monthly * 12) / annualGross;
    const status = getStatus(pct, d.benchmark);
    return status === 'over' || status === 'under';
  }).length;

  if (problemCount === 0) {
    banner.innerHTML = '<span class="status-pill all">All categories on track</span>';
  } else if (problemCount <= 2) {
    banner.innerHTML = `<span class="status-pill warn">${problemCount} ${problemCount === 1 ? 'category' : 'categories'} need attention</span>`;
  } else {
    banner.innerHTML = `<span class="status-pill over">${problemCount} categories need attention</span>`;
  }
}

// ── Chart ─────────────────────────────────────────────────

let chart = null;

function initChart() {
  Chart.defaults.color = '#7a839a';

  const ctx = document.getElementById('budgetChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Unallocated'],
      datasets: [{
        data: [1],
        backgroundColor: ['#1e1e2e'],
        borderColor: 'transparent',
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#7a839a',
            padding: 12,
            usePointStyle: true,
            pointStyleWidth: 10,
            font: { size: 11, family: 'Inter' },
          },
        },
        tooltip: {
          backgroundColor: '#181824',
          borderColor: '#22223a',
          borderWidth: 1,
          padding: 10,
          titleColor: '#e4e6f0',
          bodyColor: '#7a839a',
          titleFont: { size: 12, weight: '600', family: 'Inter' },
          bodyFont:  { size: 11, family: 'Inter' },
          callbacks: {
            label: ctx => {
              const annualGross = readAnnualGross();
              const annual      = ctx.parsed;
              const pct         = annualGross > 0 ? (annual / annualGross) * 100 : 0;
              return ` ${ctx.label}: ${formatCurrency(annual)} (${pct.toFixed(1)}%)`;
            },
          },
        },
      },
      cutout: '60%',
    },
  });
}

function updateChart(categoryData, annualGross, taxRates) {
  const active         = categoryData.filter(d => d.monthly > 0);
  const estimatedTaxes = annualGross * taxRates.combined;

  const labels = [
    ...active.map(d => d.label),
    ...(estimatedTaxes > 0 ? ['Est. Taxes'] : []),
  ];
  const data = [
    ...active.map(d => d.monthly * 12),
    ...(estimatedTaxes > 0 ? [estimatedTaxes] : []),
  ];
  const colors = [
    ...active.map(d => d.color),
    ...(estimatedTaxes > 0 ? ['#7f1d1d'] : []),
  ];

  chart.data.labels = labels;
  chart.data.datasets[0].data   = data.length > 0 ? data : [0];
  chart.data.datasets[0].backgroundColor = colors.length > 0 ? colors : ['transparent'];
  chart.update('none');
}

// ── Input reading ─────────────────────────────────────────

function readAnnualGross() {
  return parseCurrency(document.getElementById('annualGross').value);
}

function readTaxRates() {
  const federal = parseFloat(document.getElementById('federalRate').value) / 100;
  const state   = parseFloat(document.getElementById('stateRate').value) / 100;
  return { federal, state, combined: federal + state };
}

function readMonthly(id) {
  const el = document.getElementById(`cat-${id}`);
  return el ? parseCurrency(el.value) : 0;
}

function updateSliderFill(slider) {
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const pct = ((parseFloat(slider.value) - min) / (max - min)) * 100;
  slider.style.background =
    `linear-gradient(to right, #6366f1 0%, #6366f1 ${pct}%, #181824 ${pct}%, #181824 100%)`;
}

// ── Master update ─────────────────────────────────────────

function updateAll() {
  const annualGross  = readAnnualGross();
  const taxRates     = readTaxRates();
  const categoryData = CATEGORIES.map(cat => ({ ...cat, monthly: readMonthly(cat.id) }));

  // Per-category rows
  categoryData.forEach(d => updateRow(d, d.monthly, annualGross));

  // Group subtotals
  const groupTotals = {};
  Object.keys(GROUPS).forEach(gId => {
    const groupAnnual = categoryData
      .filter(d => d.group === gId)
      .reduce((sum, d) => sum + d.monthly * 12, 0);
    groupTotals[gId] = annualGross > 0 ? groupAnnual / annualGross : 0;
    updateGroupHeader(gId, groupTotals[gId]);
  });

  const totalAnnual = categoryData.reduce((sum, d) => sum + d.monthly * 12, 0);
  const totalPct    = annualGross > 0 ? totalAnnual / annualGross : 0;

  // Combined tax display
  const combinedEl = document.getElementById('combinedRateVal');
  if (combinedEl) combinedEl.textContent = formatPct(taxRates.combined * 100);

  updateSummaryStats(totalAnnual, annualGross, taxRates);
  updateRuleGuide(groupTotals);
  updateChart(categoryData, annualGross, taxRates);
  updateBanner(totalPct, categoryData, annualGross);
}

// ── Input UX helpers ──────────────────────────────────────

function setupCurrencyInput(input) {
  input.addEventListener('focus', () => {
    const raw = parseCurrency(input.value);
    input.value = raw > 0 ? String(Math.round(raw)) : '';
    input.select();
  });

  input.addEventListener('blur', () => {
    const raw = parseCurrency(input.value);
    input.value = formatWithCommas(raw);
    updateAll();
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') input.blur();
  });

  let debounce;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(updateAll, 200);
  });
}

// ── Bootstrap ─────────────────────────────────────────────

function setup() {
  buildCategoryGroups();

  // Gross income
  setupCurrencyInput(document.getElementById('annualGross'));

  // All category inputs
  document.querySelectorAll('.cat-input').forEach(setupCurrencyInput);

  // Tax sliders
  const sliderLabels = {
    federalRate: document.getElementById('federalRateVal'),
    stateRate:   document.getElementById('stateRateVal'),
  };
  document.querySelectorAll('#federalRate, #stateRate').forEach(slider => {
    updateSliderFill(slider);
    slider.addEventListener('input', () => {
      updateSliderFill(slider);
      const label = sliderLabels[slider.id];
      if (label) label.textContent = formatPct(parseFloat(slider.value));
      updateAll();
    });
  });

  initChart();
  updateAll();
}

document.addEventListener('DOMContentLoaded', setup);
