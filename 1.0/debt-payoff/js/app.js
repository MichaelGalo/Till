'use strict';

// ── Constants ─────────────────────────────────────────────
const DEBT_COLORS  = ['#6366f1', '#f43f5e', '#f59e0b'];
const DEBT_IDS     = ['debt0', 'debt1', 'debt2'];
const MAX_MONTHS   = 600;
const MIN_HORIZON  = 60;

// ── Formatting ────────────────────────────────────────────

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrencyCompact(value) {
  const abs  = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${Math.round(abs)}`;
}

function formatWithCommas(n) {
  return Math.round(Math.max(0, n)).toLocaleString('en-US');
}

function parseCurrency(str) {
  const n = parseFloat(String(str).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
}

function formatPct(n, decimals = 1) {
  return `${parseFloat(n).toFixed(decimals)}%`;
}

function formatDuration(months) {
  if (months === 0) return 'Paid Off';
  const years = Math.floor(months / 12);
  const mo    = months % 12;
  if (years === 0) return `${mo}mo`;
  if (mo === 0)    return `${years}yr`;
  return `${years}yr ${mo}mo`;
}

// ── Finance math ──────────────────────────────────────────

function monthlyRate(aprPct) {
  return aprPct / 100 / 12;
}

function minimumPaymentFor(balance, aprPct) {
  return balance * monthlyRate(aprPct);
}

// Iteratively amortizes balance at aprPct with a fixed monthly payment.
// Returns { balances, totalInterest, months, valid }.
// valid is false when the payment cannot cover the monthly interest charge.
function buildSchedule(balance, aprPct, monthlyPayment) {
  if (balance <= 0) {
    return { balances: [0], totalInterest: 0, months: 0, valid: true };
  }

  if (monthlyPayment <= 0) return { valid: false };

  const rate = monthlyRate(aprPct);
  if (rate > 0 && monthlyPayment <= balance * rate) return { valid: false };

  const balances    = [balance];
  let current       = balance;
  let totalInterest = 0;

  while (current > 0.005 && balances.length <= MAX_MONTHS) {
    const interest  = current * rate;
    const principal = Math.min(current, monthlyPayment - interest);
    totalInterest  += interest;
    current         = Math.max(0, current - principal);
    balances.push(current);
  }

  return { balances, totalInterest, months: balances.length - 1, valid: true };
}

// ── Input reading ─────────────────────────────────────────

function readDebt(id) {
  const aprInput = document.getElementById(`${id}Apr`);
  return {
    name:        document.getElementById(`${id}Name`).value.trim() || 'Unnamed',
    balance:     parseCurrency(document.getElementById(`${id}Balance`).value),
    apr:         parseFloat(aprInput.value),
    aprDecimals: parseInt(aprInput.dataset.aprDecimals ?? '1'),
    payment:     parseCurrency(document.getElementById(`${id}Payment`).value),
  };
}

function readState() {
  return DEBT_IDS.map(readDebt);
}

// ── Chart ─────────────────────────────────────────────────

let chart = null;

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function initChart() {
  Chart.defaults.color       = '#7a839a';
  Chart.defaults.borderColor = '#1e1e2e';

  const ctx = document.getElementById('debtChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: { datasets: [] },
    options: {
      responsive:          true,
      maintainAspectRatio: false,
      animation:           { duration: 250 },
      interaction:         { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align:    'start',
          labels: {
            color:           '#7a839a',
            padding:         14,
            usePointStyle:   true,
            pointStyleWidth: 18,
            font:            { size: 11, family: 'Inter' },
          },
        },
        tooltip: {
          backgroundColor: '#181824',
          borderColor:     '#22223a',
          borderWidth:     1,
          padding:         12,
          titleColor:      '#e4e6f0',
          bodyColor:       '#7a839a',
          titleFont:       { size: 12, weight: '600', family: 'Inter' },
          bodyFont:        { size: 11, family: 'Inter' },
          callbacks: {
            title: items => {
              const month = Math.round(items[0].parsed.x);
              const years = Math.floor(month / 12);
              const mo    = month % 12;
              if (month === 0) return 'Today';
              return years > 0
                ? `Month ${month} — Year ${years}${mo > 0 ? `, ${mo}mo` : ''}`
                : `Month ${month}`;
            },
            label: ctx => {
              if (ctx.parsed.y === null) return null;
              return ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)} remaining`;
            },
          },
        },
      },
      scales: {
        x: {
          type:  'linear',
          min:   0,
          grid:  { color: '#191929' },
          ticks: {
            color:         '#444b60',
            font:          { size: 11, family: 'Inter' },
            maxTicksLimit: 15,
            callback: val => {
              if (val === 0) return 'Start';
              return val % 12 === 0 ? `Yr ${val / 12}` : null;
            },
          },
          title: {
            display: true,
            text:    'Months',
            color:   '#444b60',
            font:    { size: 11, family: 'Inter' },
          },
        },
        y: {
          min:   0,
          grid:  { color: '#191929' },
          ticks: {
            color:    '#444b60',
            font:     { size: 11, family: 'Inter' },
            callback: val => formatCurrencyCompact(val),
          },
          title: {
            display: true,
            text:    'Remaining Balance',
            color:   '#444b60',
            font:    { size: 11, family: 'Inter' },
          },
        },
      },
    },
  });
}

function buildChartDatasets(debts) {
  const entries = debts.map((debt, i) => ({
    debt,
    schedule: buildSchedule(debt.balance, debt.apr, debt.payment),
    color:    DEBT_COLORS[i],
  })).filter(e => e.debt.balance > 0);

  const validMonths = entries.filter(e => e.schedule.valid).map(e => e.schedule.months);
  const maxMonths   = validMonths.length > 0 ? Math.max(MIN_HORIZON, ...validMonths) : MIN_HORIZON;

  const datasets = entries.map(({ debt, schedule, color }) => {
    const data = schedule.valid
      ? schedule.balances.map((bal, idx) => ({ x: idx, y: bal }))
      : [{ x: 0, y: debt.balance }, { x: maxMonths, y: debt.balance }];

    return {
      label:            debt.name,
      data,
      borderColor:      color,
      backgroundColor:  hexToRgba(color, 0.07),
      fill:             'origin',
      tension:          0.3,
      pointRadius:      0,
      pointHoverRadius: 5,
      borderWidth:      2.5,
      borderDash:       schedule.valid ? [] : [6, 4],
    };
  });

  return { maxMonths, datasets };
}

function updateChart(debts) {
  const { maxMonths, datasets } = buildChartDatasets(debts);
  chart.data.datasets        = datasets;
  chart.options.scales.x.max = maxMonths;
  chart.update('none');
}

// ── Summary cards ─────────────────────────────────────────

function stalledCardHTML(debt, color) {
  const minPayment = minimumPaymentFor(debt.balance, debt.apr);
  return `
    <div class="card-header">
      <span class="card-dot" style="background:${color}"></span>
      <span class="card-label">${debt.name}</span>
    </div>
    <div class="card-field-label">Status</div>
    <div class="card-amount" style="font-size:1.5rem; color:#fb7185">Stalled</div>
    <span class="card-badge gap">Payment too low</span>
    <div class="card-detail">
      Minimum to cover interest: ${formatCurrency(minPayment)}/mo<br/>
      Current payment: ${formatCurrency(debt.payment)}/mo
    </div>`;
}

function activeCardHTML(debt, schedule, color) {
  const interestRatioPct = debt.balance > 0
    ? Math.round((schedule.totalInterest / debt.balance) * 100)
    : 0;

  return `
    <div class="card-header">
      <span class="card-dot" style="background:${color}"></span>
      <span class="card-label">${debt.name}</span>
    </div>
    <div class="card-field-label">Payoff Timeline</div>
    <div class="card-amount${schedule.months === 0 ? ' achieved-text' : ''}">${formatDuration(schedule.months)}</div>

    <div class="card-divider">
      <div class="card-field-label">Balance</div>
      <div class="card-amount-sm">${formatCurrency(debt.balance)}</div>

      <div class="card-two-col" style="margin-top:8px">
        <div>
          <div class="card-field-label">APR</div>
          <div class="card-amount-sm">${formatPct(debt.apr, debt.aprDecimals)}</div>
        </div>
        <div>
          <div class="card-field-label">Monthly</div>
          <div class="card-amount-sm">${formatCurrency(debt.payment)}</div>
        </div>
      </div>

      <div class="card-field-label" style="margin-top:8px">Total Interest</div>
      <div class="card-amount-sm interest-cost">${formatCurrency(schedule.totalInterest)}</div>
      <span class="card-badge gap" style="margin-top:6px">${interestRatioPct}% extra vs. principal</span>
    </div>`;
}

function buildTotalCard(schedulePairs) {
  const valid = schedulePairs.filter(({ debt, schedule }) => debt.balance > 0 && schedule.valid);
  if (valid.length === 0) return null;

  const totalBalance  = valid.reduce((sum, { debt }) => sum + debt.balance, 0);
  const totalPayment  = valid.reduce((sum, { debt }) => sum + debt.payment, 0);
  const totalInterest = valid.reduce((sum, { schedule }) => sum + schedule.totalInterest, 0);
  const maxMonths     = Math.max(...valid.map(({ schedule }) => schedule.months));

  const card = document.createElement('div');
  card.className = 'status-card total-card';
  card.setAttribute('role', 'region');
  card.setAttribute('aria-label', 'Combined debt payoff summary');

  card.innerHTML = `
    <div class="card-header">
      <span class="card-dot total-dot"></span>
      <span class="card-label">Combined</span>
    </div>
    <div class="card-field-label">Debt-Free In</div>
    <div class="card-amount">${formatDuration(maxMonths)}</div>

    <div class="card-divider">
      <div class="card-field-label">Total Debt</div>
      <div class="card-amount-sm">${formatCurrency(totalBalance)}</div>

      <div class="card-field-label" style="margin-top:8px">Total Monthly Payment</div>
      <div class="card-amount-sm">${formatCurrency(totalPayment)}</div>

      <div class="card-field-label" style="margin-top:8px">Total Interest Cost</div>
      <div class="card-amount-sm interest-cost">${formatCurrency(totalInterest)}</div>

      <div class="card-detail">
        You repay ${formatCurrencyCompact(totalBalance + totalInterest)} total
        to borrow ${formatCurrencyCompact(totalBalance)}
      </div>
    </div>`;

  return card;
}

function updateCards(debts) {
  const container = document.getElementById('summaryCards');
  container.innerHTML = '';

  if (!debts.some(d => d.balance > 0)) {
    container.innerHTML = '<p class="empty-state">Enter a balance above to see your payoff plan.</p>';
    return;
  }

  const schedulePairs = debts.map((debt, i) => ({
    debt,
    schedule: buildSchedule(debt.balance, debt.apr, debt.payment),
    color:    DEBT_COLORS[i],
  }));

  schedulePairs.forEach(({ debt, schedule, color }) => {
    if (debt.balance <= 0) return;

    const card = document.createElement('div');
    const isAchieved   = schedule.valid && schedule.months === 0;
    const isUnderwater = !schedule.valid;

    card.className = `status-card${isAchieved ? ' achieved' : isUnderwater ? ' underwater' : ''}`;
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', `${debt.name} payoff summary`);
    card.innerHTML = schedule.valid
      ? activeCardHTML(debt, schedule, color)
      : stalledCardHTML(debt, color);

    container.appendChild(card);
  });

  const totalCard = buildTotalCard(schedulePairs);
  if (totalCard) container.appendChild(totalCard);
}

// ── Header banner ─────────────────────────────────────────

function updateBanner(debts) {
  const banner      = document.getElementById('summaryBanner');
  const activeDebts = debts.filter(d => d.balance > 0);

  if (activeDebts.length === 0) { banner.innerHTML = ''; return; }

  const schedules  = activeDebts.map(d => buildSchedule(d.balance, d.apr, d.payment));
  const hasStalled = schedules.some(s => !s.valid);

  if (hasStalled) {
    banner.innerHTML = '<span class="coast-pill none">&#9888; Review Payments</span>';
    return;
  }

  const maxMonths = Math.max(...schedules.map(s => s.months));
  banner.innerHTML = `<span class="coast-pill ${maxMonths <= 36 ? 'all' : 'partial'}">Debt-Free in ${formatDuration(maxMonths)}</span>`;
}

// ── Slider fill ───────────────────────────────────────────

function updateSliderFill(slider) {
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const pct = ((parseFloat(slider.value) - min) / (max - min)) * 100;
  slider.style.background =
    `linear-gradient(to right, #6366f1 0%, #6366f1 ${pct}%, #181824 ${pct}%, #181824 100%)`;
}

// ── Currency input UX ─────────────────────────────────────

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
    debounce = setTimeout(updateAll, 280);
  });
}

// ── Master update ─────────────────────────────────────────

function updateAll() {
  const debts = readState();
  updateChart(debts);
  updateCards(debts);
  updateBanner(debts);
}

// ── Wiring ────────────────────────────────────────────────

function setup() {
  DEBT_IDS.forEach(id => {
    const aprSlider  = document.getElementById(`${id}Apr`);
    const aprDisplay = document.getElementById(`${id}AprVal`);
    const decimals   = parseInt(aprSlider.dataset.aprDecimals ?? '1');

    updateSliderFill(aprSlider);
    aprDisplay.textContent = formatPct(parseFloat(aprSlider.value), decimals);

    aprSlider.addEventListener('input', () => {
      updateSliderFill(aprSlider);
      aprDisplay.textContent = formatPct(parseFloat(aprSlider.value), decimals);
      updateAll();
    });

    document.getElementById(`${id}Name`).addEventListener('input', updateAll);
  });

  document.querySelectorAll('.currency-wrap input').forEach(setupCurrencyInput);

  initChart();
  updateAll();
}

document.addEventListener('DOMContentLoaded', setup);
