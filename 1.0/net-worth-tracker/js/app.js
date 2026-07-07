// Net Worth Tracker

const STORAGE_KEY = 'netWorthData_v1';

const CATEGORIES = [
  {
    id:    'sinkingFunds',
    label: 'Sinking Funds',
    desc:  'Cash savings, emergency fund, short-term buckets',
    color: '#34d399',
    type:  'list',
    placeholder: 'e.g. Emergency Fund',
  },
  {
    id:    'investments',
    label: 'Investment Portfolio',
    desc:  'Taxable brokerage & investment accounts',
    color: '#6366f1',
    type:  'list',
    placeholder: 'e.g. Taxable Brokerage',
  },
  {
    id:    'taxAdvantaged',
    label: 'Tax-Advantaged Accounts',
    desc:  '401(k), Roth IRA, HSA, pension',
    color: '#f59e0b',
    type:  'list',
    placeholder: 'e.g. Roth 401(k)',
  },
  {
    id:    'personalAssets',
    label: 'Personal Assets',
    desc:  'Vehicles, jewelry, collectibles, other valuables',
    color: '#ec4899',
    type:  'list',
    placeholder: 'e.g. Vehicle',
  },
  {
    id:    'homeEquity',
    label: 'Home Equity',
    desc:  'Estimated home value minus remaining mortgage balance',
    color: '#3b82f6',
    type:  'home',
  },
];

// ── Formatting ───────────────────────────────────────────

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
  return `${n.toFixed(decimals)}%`;
}

// ── DOM building ─────────────────────────────────────────

function buildCategoryCards() {
  const container = document.getElementById('categoryCards');
  container.innerHTML = '';

  CATEGORIES.forEach(cat => {
    const card = document.createElement('div');
    card.className = 'category-card' + (cat.type === 'home' ? ' full-width' : '');
    card.id = `card-${cat.id}`;
    card.innerHTML = cat.type === 'home' ? buildHomeCardHTML(cat) : buildListCardHTML(cat);
    container.appendChild(card);
  });
}

function buildListCardHTML(cat) {
  return `
    <div class="cat-card-header">
      <div class="cat-header-left">
        <span class="cat-dot" style="background:${cat.color}"></span>
        <div>
          <h3 class="cat-title">${cat.label}</h3>
          <p class="cat-desc">${cat.desc}</p>
        </div>
      </div>
      <div class="cat-totals">
        <span class="cat-total" id="ctotal-${cat.id}">$0</span>
        <span class="cat-pct"   id="cpct-${cat.id}">—</span>
      </div>
    </div>
    <div class="line-items" id="items-${cat.id}"></div>
    <button class="add-item-btn" data-cat="${cat.id}" type="button">+ Add item</button>
  `;
}

function buildHomeCardHTML(cat) {
  return `
    <div class="cat-card-header">
      <div class="cat-header-left">
        <span class="cat-dot" style="background:${cat.color}"></span>
        <div>
          <h3 class="cat-title">${cat.label}</h3>
          <p class="cat-desc">${cat.desc}</p>
        </div>
      </div>
      <div class="cat-totals">
        <span class="cat-total" id="ctotal-homeEquity">$0</span>
        <span class="cat-pct"   id="cpct-homeEquity">—</span>
      </div>
    </div>
    <div class="home-inputs">
      <div class="home-row">
        <label class="home-label">Estimated Home Value</label>
        <div class="currency-wrap home-amount-wrap">
          <span class="currency-prefix">$</span>
          <input type="text" id="homeValue" value="0" inputmode="numeric" autocomplete="off" aria-label="Estimated home value" />
        </div>
      </div>
      <div class="home-row">
        <label class="home-label">Remaining Mortgage Balance</label>
        <div class="currency-wrap home-amount-wrap">
          <span class="currency-prefix">$</span>
          <input type="text" id="homeMortgage" value="0" inputmode="numeric" autocomplete="off" aria-label="Remaining mortgage balance" />
        </div>
      </div>
      <div class="home-equity-result">
        <span class="equity-label">Home Equity</span>
        <span class="equity-value" id="homeEquityCalc">$0</span>
      </div>
    </div>
  `;
}

// ── Line item DOM ─────────────────────────────────────────

function addLineItem(catId, name = '', amount = 0) {
  const container = document.getElementById(`items-${catId}`);
  if (!container) return;

  const cat = CATEGORIES.find(c => c.id === catId);

  const row = document.createElement('div');
  row.className = 'line-item';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'item-name';
  nameInput.placeholder = cat?.placeholder || 'Account name';
  nameInput.value = name;
  nameInput.setAttribute('aria-label', 'Item name');
  nameInput.addEventListener('input', saveToStorage);

  const amountWrap = document.createElement('div');
  amountWrap.className = 'currency-wrap item-amount-wrap';

  const prefix = document.createElement('span');
  prefix.className = 'currency-prefix';
  prefix.textContent = '$';

  const amountInput = document.createElement('input');
  amountInput.type = 'text';
  amountInput.className = 'item-amount';
  amountInput.value = amount > 0 ? formatWithCommas(amount) : '0';
  amountInput.inputMode = 'numeric';
  amountInput.autocomplete = 'off';
  amountInput.setAttribute('aria-label', 'Amount');
  setupCurrencyInput(amountInput);

  amountWrap.appendChild(prefix);
  amountWrap.appendChild(amountInput);

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'remove-btn';
  removeBtn.setAttribute('aria-label', 'Remove item');
  removeBtn.innerHTML = '&times;';
  removeBtn.addEventListener('click', () => {
    row.remove();
    updateAll();
  });

  row.appendChild(nameInput);
  row.appendChild(amountWrap);
  row.appendChild(removeBtn);

  container.appendChild(row);
}

// ── Value reading ─────────────────────────────────────────

function sumLineItems(catId) {
  const container = document.getElementById(`items-${catId}`);
  if (!container) return 0;
  return Array.from(container.querySelectorAll('.item-amount'))
    .reduce((sum, el) => sum + parseCurrency(el.value), 0);
}

function calcHomeEquity() {
  const value    = parseCurrency(document.getElementById('homeValue')?.value   || '0');
  const mortgage = parseCurrency(document.getElementById('homeMortgage')?.value || '0');
  return Math.max(0, value - mortgage);
}

function readAllTotals() {
  return {
    sinkingFunds:   sumLineItems('sinkingFunds'),
    investments:    sumLineItems('investments'),
    taxAdvantaged:  sumLineItems('taxAdvantaged'),
    personalAssets: sumLineItems('personalAssets'),
    homeEquity:     calcHomeEquity(),
  };
}

// ── Update functions ─────────────────────────────────────

function updateAll() {
  const totals   = readAllTotals();
  const netWorth = Object.values(totals).reduce((s, v) => s + v, 0);

  updateHomeEquityCalc(totals.homeEquity);
  updateCategoryHeaders(totals, netWorth);
  updateSidebar(totals, netWorth);
  updateChart(totals, netWorth);
  updateBanner(netWorth);
  saveToStorage();
}

function updateHomeEquityCalc(equity) {
  const el = document.getElementById('homeEquityCalc');
  if (el) el.textContent = formatCurrency(equity);
}

function updateCategoryHeaders(totals, netWorth) {
  CATEGORIES.forEach(cat => {
    const total   = totals[cat.id];
    const totalEl = document.getElementById(`ctotal-${cat.id}`);
    const pctEl   = document.getElementById(`cpct-${cat.id}`);
    if (totalEl) totalEl.textContent = formatCurrency(total);
    if (pctEl)   pctEl.textContent   = netWorth > 0 && total > 0
      ? formatPct(total / netWorth * 100, 1) + ' of NW'
      : '—';
  });
}

function updateSidebar(totals, netWorth) {
  const nwEl   = document.getElementById('sidebarNW');
  const dateEl = document.getElementById('asOfDate');
  let dateStr  = '';
  if (dateEl?.value) {
    const [year, month] = dateEl.value.split('-');
    const d = new Date(parseInt(year), parseInt(month) - 1, 1);
    dateStr = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  nwEl.innerHTML = `
    <div class="nw-total ${netWorth > 0 ? 'has-value' : ''}">${formatCurrency(netWorth)}</div>
    ${dateStr ? `<div class="nw-date">as of ${dateStr}</div>` : ''}
  `;

  const bdEl = document.getElementById('sidebarBreakdown');
  bdEl.innerHTML = CATEGORIES.map(cat => {
    const total = totals[cat.id];
    const pct   = netWorth > 0 && total > 0 ? total / netWorth : 0;
    const fill  = Math.min(pct * 100, 100);
    return `
      <div class="breakdown-row">
        <div class="breakdown-top">
          <div class="breakdown-info">
            <span class="breakdown-dot" style="background:${cat.color}"></span>
            <span class="breakdown-label">${cat.label}</span>
          </div>
          <div class="breakdown-values">
            <span class="breakdown-amount">${formatCurrencyCompact(total)}</span>
            <span class="breakdown-pct">${pct > 0 ? formatPct(pct * 100, 0) : '—'}</span>
          </div>
        </div>
        <div class="breakdown-track">
          <div class="breakdown-fill" style="width:${fill}%; background:${cat.color}aa"></div>
        </div>
      </div>
    `;
  }).join('');
}

function updateBanner(netWorth) {
  const banner = document.getElementById('nwBanner');
  if (netWorth > 0) {
    banner.innerHTML = `<span class="nw-pill">${formatCurrency(netWorth)}</span>`;
  } else {
    banner.innerHTML = '';
  }
}

// ── Chart ─────────────────────────────────────────────────

let chart = null;

function initChart() {
  Chart.defaults.color = '#7a839a';
  const ctx = document.getElementById('nwChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: [],
        borderColor: 'transparent',
        borderWidth: 0,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#7a839a',
            padding: 14,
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
              const total = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
              const pct   = total > 0 ? (ctx.parsed / total * 100).toFixed(1) : 0;
              return ` ${ctx.label}: ${formatCurrency(ctx.parsed)} (${pct}%)`;
            },
          },
        },
      },
      cutout: '60%',
    },
  });
}

function updateChart(totals, netWorth) {
  const active = CATEGORIES.filter(cat => totals[cat.id] > 0);

  chart.data.labels                     = active.map(c => c.label);
  chart.data.datasets[0].data           = active.map(c => totals[c.id]);
  chart.data.datasets[0].backgroundColor = active.map(c => c.color);
  chart.update('none');
}

// ── Currency input UX ─────────────────────────────────────

function setupCurrencyInput(input) {
  input.addEventListener('focus', () => {
    const raw = parseCurrency(input.value);
    input.value = raw > 0 ? String(Math.round(raw)) : '';
    input.select();
  });

  input.addEventListener('blur', () => {
    input.value = formatWithCommas(parseCurrency(input.value));
    updateAll();
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') input.blur();
  });

  let debounce;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(updateAll, 250);
  });
}

// ── LocalStorage ──────────────────────────────────────────

function saveToStorage() {
  const data = {
    asOfDate:       document.getElementById('asOfDate')?.value || '',
    sinkingFunds:   readLineItems('sinkingFunds'),
    investments:    readLineItems('investments'),
    taxAdvantaged:  readLineItems('taxAdvantaged'),
    personalAssets: readLineItems('personalAssets'),
    homeValue:      parseCurrency(document.getElementById('homeValue')?.value   || '0'),
    homeMortgage:   parseCurrency(document.getElementById('homeMortgage')?.value || '0'),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable (e.g. private browsing quota exceeded)
  }
}

function readLineItems(catId) {
  const container = document.getElementById(`items-${catId}`);
  if (!container) return [];
  return Array.from(container.querySelectorAll('.line-item')).map(row => ({
    name:   row.querySelector('.item-name').value.trim(),
    amount: parseCurrency(row.querySelector('.item-amount').value),
  }));
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function populateFromData(data) {
  if (!data) return;

  if (data.asOfDate) {
    document.getElementById('asOfDate').value = data.asOfDate;
  }

  ['sinkingFunds', 'investments', 'taxAdvantaged', 'personalAssets'].forEach(catId => {
    (data[catId] || []).forEach(item => addLineItem(catId, item.name, item.amount));
  });

  const hvEl = document.getElementById('homeValue');
  const hmEl = document.getElementById('homeMortgage');
  if (hvEl && data.homeValue)    hvEl.value = formatWithCommas(data.homeValue);
  if (hmEl && data.homeMortgage) hmEl.value = formatWithCommas(data.homeMortgage);
}

// ── Bootstrap ─────────────────────────────────────────────

function setup() {
  // Set default month to current
  const now   = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  document.getElementById('asOfDate').value = `${now.getFullYear()}-${month}`;

  buildCategoryCards();

  // Wire home equity inputs (they live inside the built cards)
  ['homeValue', 'homeMortgage'].forEach(id => {
    const el = document.getElementById(id);
    if (el) setupCurrencyInput(el);
  });

  // Add item buttons via event delegation
  document.getElementById('categoryCards').addEventListener('click', e => {
    if (e.target.matches('.add-item-btn')) {
      addLineItem(e.target.dataset.cat);
      updateAll();
    }
  });

  // Date picker
  document.getElementById('asOfDate').addEventListener('change', () => {
    updateAll();
  });

  // Load saved data (overwrites default month if saved)
  const saved = loadFromStorage();
  if (saved) populateFromData(saved);

  initChart();
  updateAll();
}

document.addEventListener('DOMContentLoaded', setup);
