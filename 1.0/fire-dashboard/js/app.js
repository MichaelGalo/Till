// Coast FIRE Dashboard

// ── Colours: one per slot (not tied to age value) ───────
const SLOT_COLORS = ['#f59e0b', '#f43f5e', '#a78bfa'];

// ── Formatting helpers ──────────────────────────────────

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrencyCompact(value) {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(0)}K`;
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
  return `${n.toFixed(decimals)}%`;
}

// ── Finance math ────────────────────────────────────────

// Fisher equation: real rate from nominal and inflation
function toRealRate(nominal, inflation) {
  return (1 + nominal) / (1 + inflation) - 1;
}

// Future value of principal + regular monthly contributions
function futureValue(pv, monthlyRate, months, monthlyPmt) {
  if (Math.abs(monthlyRate) < 1e-9) return pv + monthlyPmt * months;
  const factor = Math.pow(1 + monthlyRate, months);
  return pv * factor + monthlyPmt * (factor - 1) / monthlyRate;
}

function toMonthlyRate(annualRate) {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

// Minimum portfolio needed RIGHT NOW to reach target in yearsAhead years
function coastNumber(target, realRate, yearsAhead) {
  if (yearsAhead <= 0) return target;
  return target / Math.pow(1 + realRate, yearsAhead);
}

// ── Read all inputs into a state object ─────────────────

function readGoalMode() {
  return document.querySelector('#goalModeToggle .mode-btn.active')?.dataset.mode ?? 'expenses';
}

function readRetirementTarget() {
  const mode = readGoalMode();
  if (mode === 'target') {
    return parseCurrency(document.getElementById('retirementTarget').value);
  }
  const expenses = parseCurrency(document.getElementById('annualExpenses').value);
  const swr      = parseFloat(document.getElementById('swr').value) / 100;
  return swr > 0 ? expenses / swr : 0;
}

function readAgeSlots(currentAge) {
  return ['retAge1', 'retAge2', 'retAge3'].map((id, i) => {
    const age = parseInt(document.getElementById(id).value);
    return { age, color: SLOT_COLORS[i] };
  }).filter(s => !isNaN(s.age) && s.age > currentAge && s.age <= 80);
}

function readState() {
  const currentAge       = Math.max(18, Math.min(75, parseInt(document.getElementById('currentAge').value) || 30));
  const currentPortfolio = parseCurrency(document.getElementById('currentPortfolio').value);
  const monthlyContrib   = parseCurrency(document.getElementById('monthlyContrib').value);
  const nominalRate      = parseFloat(document.getElementById('rateOfReturn').value) / 100;
  const inflationRate    = parseFloat(document.getElementById('inflationRate').value) / 100;
  const swr              = parseFloat(document.getElementById('swr').value) / 100;
  const goalMode         = readGoalMode();
  const retirementTarget = readRetirementTarget();
  const rr               = toRealRate(nominalRate, inflationRate);
  const ageSlots         = readAgeSlots(currentAge);

  return { currentAge, currentPortfolio, monthlyContrib, nominalRate, inflationRate, swr, goalMode, retirementTarget, rr, ageSlots };
}

// ── Generate chart datasets ─────────────────────────────

// Returns the nominal retirement target for a given retirement age.
// In "expenses" mode the user's target is in today's dollars, so we inflate it.
// In "target" mode the user entered a nominal figure directly.
function nominalTarget(state, retAge) {
  const { currentAge, inflationRate, goalMode, retirementTarget } = state;
  if (goalMode === 'target') return retirementTarget;
  return retirementTarget * Math.pow(1 + inflationRate, retAge - currentAge);
}

function buildChartData(state) {
  const { currentAge, currentPortfolio, monthlyContrib, nominalRate, ageSlots } = state;

  const maxAge = ageSlots.length > 0 ? Math.max(...ageSlots.map(s => s.age)) + 3 : 70;
  const ages = [];
  for (let a = currentAge; a <= maxAge; a++) ages.push(a);

  // Portfolio with contributions, nominal dollars (matches financial calculators).
  const nomMonthlyRate = nominalRate / 12;
  const portfolioData = ages.map(age => {
    const months = (age - currentAge) * 12;
    return futureValue(currentPortfolio, nomMonthlyRate, months, monthlyContrib);
  });

  // Coast threshold curves: the minimum portfolio needed at each age to coast to
  // retirement with zero further contributions. Once the portfolio line crosses
  // above this threshold, contributions become optional.
  const coastDatasets = ageSlots.map(({ age: retAge, color }) => {
    const nomRet = nominalTarget(state, retAge);
    const data = ages.map(age => {
      if (age > retAge) return null;
      return nomRet / Math.pow(1 + nominalRate, retAge - age);
    });

    // Find the first age where portfolio >= threshold (the coast crossover).
    let crossAge = null;
    for (let i = 0; i < ages.length; i++) {
      if (ages[i] >= retAge) break;
      if (portfolioData[i] >= data[i]) { crossAge = ages[i]; break; }
    }

    // Post-coast trajectory: from the crossover age forward, grow with ZERO
    // contributions. This is the "compound interest guarantee" line.
    const postCoastData = ages.map(age => {
      if (crossAge === null) return null;
      if (age < crossAge || age > retAge) return null;
      const crossIdx = ages.indexOf(crossAge);
      const months = (age - crossAge) * 12;
      return futureValue(portfolioData[crossIdx], nomMonthlyRate, months, 0);
    });

    return { retAge, data, color, crossAge, postCoastData };
  });

  return { ages, portfolioData, coastDatasets };
}

// ── Chart ───────────────────────────────────────────────

let chart = null;

function initChart() {
  Chart.defaults.color = '#7a839a';
  Chart.defaults.borderColor = '#1e1e2e';

  const ctx = document.getElementById('fireChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            color: '#7a839a',
            padding: 14,
            usePointStyle: true,
            pointStyleWidth: 18,
            font: { size: 11, family: 'Inter' },
          },
        },
        tooltip: {
          backgroundColor: '#181824',
          borderColor: '#22223a',
          borderWidth: 1,
          padding: 12,
          titleColor: '#e4e6f0',
          bodyColor: '#7a839a',
          titleFont: { size: 12, weight: '600', family: 'Inter' },
          bodyFont:  { size: 11, family: 'Inter' },
          itemSort: (a, b) => (b.parsed.y ?? -Infinity) - (a.parsed.y ?? -Infinity),
          callbacks: {
            title: items => `Age ${items[0].label}`,
            label: ctx => {
              if (ctx.parsed.y === null) return null;
              return ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { color: '#191929' },
          ticks: { color: '#444b60', font: { size: 11, family: 'Inter' } },
          title: { display: true, text: 'Age', color: '#444b60', font: { size: 11, family: 'Inter' } },
        },
        y: {
          grid: { color: '#191929' },
          ticks: {
            color: '#444b60',
            font: { size: 11, family: 'Inter' },
            callback: val => formatCurrencyCompact(val),
          },
          title: {
            display: true,
            text: 'Portfolio Value (Nominal / Future Dollars)',
            color: '#444b60',
            font: { size: 11, family: 'Inter' },
          },
        },
      },
    },
  });
}

function updateChart(state) {
  const { ages, portfolioData, coastDatasets } = buildChartData(state);

  // Mark the coast crossover age on the portfolio line with a visible dot.
  const crossAgeSet = new Set(coastDatasets.map(d => d.crossAge).filter(Boolean));
  const pointRadii    = ages.map(age => crossAgeSet.has(age) ? 8 : 0);
  const pointBorders  = ages.map(age => crossAgeSet.has(age) ? '#0a0b0f' : 'transparent');

  const datasets = [
    {
      label: 'Your Portfolio (with contributions)',
      data: portfolioData,
      borderColor: '#34d399',
      backgroundColor: 'rgba(52, 211, 153, 0.07)',
      fill: true,
      tension: 0.35,
      pointRadius: pointRadii,
      pointHoverRadius: ages.map(age => crossAgeSet.has(age) ? 10 : 5),
      pointBackgroundColor: '#34d399',
      pointBorderColor: pointBorders,
      pointBorderWidth: 2,
      borderWidth: 2.5,
      order: 0,
    },
    // Coast threshold: once your portfolio line crosses above this, you've coasted.
    ...coastDatasets.map(({ retAge, data, color }) => ({
      label: `Coast threshold → retire ${retAge}`,
      data,
      borderColor: color,
      backgroundColor: 'transparent',
      fill: false,
      tension: 0.2,
      pointRadius: 0,
      pointHoverRadius: 4,
      borderWidth: 1.5,
      borderDash: [5, 4],
      spanGaps: false,
      order: 1,
    })),
    // Post-coast: compound interest alone from the crossover point to retirement.
    // Visually proves "I never need to contribute again."
    ...coastDatasets
      .filter(d => d.crossAge !== null)
      .map(({ retAge, postCoastData, color }) => ({
        label: `Compound growth only → ${retAge}`,
        data: postCoastData,
        borderColor: color,
        backgroundColor: 'transparent',
        fill: false,
        tension: 0.2,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2.5,
        borderDash: [],
        spanGaps: false,
        order: 0,
      })),
  ];

  chart.data.labels = ages;
  chart.data.datasets = datasets;
  chart.update('none');
}

// ── Status cards ─────────────────────────────────────────

function updateCards(state) {
  const { currentAge, currentPortfolio, retirementTarget, rr, ageSlots } = state;
  const { ages, portfolioData, coastDatasets } = buildChartData(state);
  const container = document.getElementById('statusCards');
  container.innerHTML = '';

  if (ageSlots.length === 0) {
    container.innerHTML = '<p class="empty-state">Enter a retirement age above to see your Coast FIRE status.</p>';
    return;
  }

  ageSlots.forEach(({ age: retAge, color }) => {
    const coastDataset = coastDatasets.find(d => d.retAge === retAge);
    if (!coastDataset) return;

    const needed    = coastNumber(retirementTarget, rr, retAge - currentAge);
    const gap       = needed - currentPortfolio;
    const achieved  = currentPortfolio >= needed;
    const crossAge  = coastDataset.crossAge;
    const projIdx   = ages.indexOf(retAge);
    const projValue = projIdx >= 0 ? portfolioData[projIdx] : portfolioData[portfolioData.length - 1];
    const nomRet    = nominalTarget(state, retAge);

    const card = document.createElement('div');
    card.className = `status-card ${achieved ? 'achieved' : 'not-achieved'}`;
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', `Coast FIRE status for retirement at age ${retAge}`);

    card.innerHTML = `
      <div class="card-header">
        <span class="card-dot" style="background:${color}"></span>
        <span class="card-age-label">Retire at ${retAge}</span>
      </div>

      ${achieved ? `
        <div class="card-field-label">Status</div>
        <div class="card-amount coast-achieved-text">Coasted &#10003;</div>
        <div class="card-detail" style="margin-bottom:10px">
          Compound interest alone will reach ${formatCurrencyCompact(nomRet)} by age ${retAge}
        </div>
      ` : crossAge ? `
        <div class="card-field-label">Coast FIRE at age</div>
        <div class="card-amount">${crossAge}</div>
        <div class="card-detail" style="margin-bottom:10px">
          No more contributions needed from age ${crossAge} onward
        </div>
      ` : `
        <div class="card-field-label">Coast FIRE at age</div>
        <div class="card-amount" style="color:var(--text-secondary)">—</div>
        <div class="card-detail" style="margin-bottom:10px">
          Increase contributions to reach coast within this timeline
        </div>
      `}

      <div style="padding-top:10px; border-top:1px solid var(--border-subtle)">
        <div class="card-field-label">Coast FIRE Number</div>
        <div class="card-amount-sm">${formatCurrency(needed)}</div>
        ${achieved
          ? `<span class="card-badge achieved">Surplus: ${formatCurrencyCompact(-gap)}</span>`
          : `<span class="card-badge gap">Gap: ${formatCurrencyCompact(gap)}</span>`
        }
        <div class="card-detail" style="margin-top:8px">
          Projected at ${retAge}: ${formatCurrencyCompact(projValue)} <span style="opacity:0.6">(nominal)</span>
        </div>
      </div>
    `;

    container.appendChild(card);
  });
}

// ── Header banner ────────────────────────────────────────

function updateBanner(state) {
  const { currentAge, currentPortfolio, retirementTarget, rr, ageSlots } = state;
  const banner = document.getElementById('coastBanner');

  if (ageSlots.length === 0) { banner.innerHTML = ''; return; }

  const achievedCount = ageSlots.filter(({ age }) =>
    currentPortfolio >= coastNumber(retirementTarget, rr, age - currentAge)
  ).length;

  if (achievedCount === ageSlots.length) {
    banner.innerHTML = `<span class="coast-pill all">&#127754; Fully Coasted</span>`;
  } else if (achievedCount > 0) {
    banner.innerHTML = `<span class="coast-pill partial">&#10003; ${achievedCount}/${ageSlots.length} Ages Coasted</span>`;
  } else {
    banner.innerHTML = `<span class="coast-pill none">Building to Coast</span>`;
  }
}

// ── Real rate display ─────────────────────────────────────

function updateRealRateDisplay(state) {
  const el = document.getElementById('realRateDisplay');
  const rr = state.rr * 100;
  el.textContent = formatPct(rr);
  el.className = `real-rate-value${rr < 0 ? ' negative' : ''}`;
}

// ── Goal mode toggle UX ──────────────────────────────────

function setupGoalModeToggle() {
  const toggle = document.getElementById('goalModeToggle');
  const expensesField = document.getElementById('expensesField');
  const targetField   = document.getElementById('targetField');
  const swrField      = document.getElementById('swrField');

  toggle.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      toggle.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const mode = btn.dataset.mode;

      if (mode === 'target') {
        // Auto-populate target from current expenses / SWR when switching
        const expenses = parseCurrency(document.getElementById('annualExpenses').value);
        const swr      = parseFloat(document.getElementById('swr').value) / 100;
        if (expenses > 0 && swr > 0) {
          document.getElementById('retirementTarget').value = formatWithCommas(expenses / swr);
        }
        expensesField.classList.add('hidden');
        swrField.classList.add('hidden');
        targetField.classList.remove('hidden');
      } else {
        targetField.classList.add('hidden');
        expensesField.classList.remove('hidden');
        swrField.classList.remove('hidden');
      }

      updateAll();
    });
  });
}

// ── Slider track fill ─────────────────────────────────────

function updateSliderFill(slider) {
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const pct = ((parseFloat(slider.value) - min) / (max - min)) * 100;
  slider.style.background =
    `linear-gradient(to right, #6366f1 0%, #6366f1 ${pct}%, #181824 ${pct}%, #181824 100%)`;
}

// ── Master update ────────────────────────────────────────

function updateAll() {
  const state = readState();
  updateRealRateDisplay(state);
  updateChart(state);
  updateCards(state);
  updateBanner(state);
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

// ── Wire up all controls ──────────────────────────────────

function setup() {
  // Sliders
  const sliderValueEls = {
    rateOfReturn:  document.getElementById('rateOfReturnVal'),
    inflationRate: document.getElementById('inflationRateVal'),
    swr:           document.getElementById('swrVal'),
  };

  document.querySelectorAll('input[type="range"]').forEach(slider => {
    updateSliderFill(slider);
    slider.addEventListener('input', () => {
      updateSliderFill(slider);
      const display = sliderValueEls[slider.id];
      if (display) display.textContent = formatPct(parseFloat(slider.value));
      updateAll();
    });
  });

  // Currency text boxes (includes retirementTarget)
  document.querySelectorAll('.currency-wrap input').forEach(setupCurrencyInput);

  // Age slot inputs
  document.querySelectorAll('.age-slot-input').forEach(input => {
    input.addEventListener('change', updateAll);
    input.addEventListener('input', updateAll);
  });

  // Current age
  document.getElementById('currentAge').addEventListener('change', updateAll);
  document.getElementById('currentAge').addEventListener('input', updateAll);

  // Goal mode toggle
  setupGoalModeToggle();

  // Init chart and first render
  initChart();
  updateAll();
}

document.addEventListener('DOMContentLoaded', setup);
