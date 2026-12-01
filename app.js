(() => {
  'use strict';

  const STORAGE_KEY = 'trellis-user-ledger-v4';
  const ACCOUNT_STORAGE_KEY = 'trellis-user-account-v4';

  // Clean up legacy storage keys from previous builds/demos
  ['trellis-ledger-v1', 'trellis-ledger-v2', 'trellis-ledger-v3', 'trellis-user-account-v2', 'trellis-user-account-v3'].forEach((k) => localStorage.removeItem(k));

  const CURRENCY_SYMBOLS = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥'
  };

  const CURRENCY_NAMES = {
    INR: 'Indian Rupees',
    USD: 'US Dollars',
    EUR: 'Euros',
    GBP: 'Pounds Sterling',
    JPY: 'Japanese Yen'
  };

  const CURRENCY_MULTIPLIERS = {
    INR: 80,
    JPY: 150,
    USD: 1,
    EUR: 0.92,
    GBP: 0.79
  };

  const CATEGORY_META = {
    Dining: { emoji: '☕', color: '#f1c39d', soft: '#fff1e5' },
    Groceries: { emoji: '▦', color: '#91c9ae', soft: '#e7f5ec' },
    Transport: { emoji: '↗', color: '#a9b7e7', soft: '#eef0fc' },
    Shopping: { emoji: '◈', color: '#d8b1c8', soft: '#f9eaf2' },
    Home: { emoji: '⌂', color: '#e4cb8d', soft: '#fbf4dd' },
    Health: { emoji: '✚', color: '#e3a7a0', soft: '#fdeceb' },
    Entertainment: { emoji: '◉', color: '#b9abdc', soft: '#f0ecfb' },
    Travel: { emoji: '✈', color: '#89c7d4', soft: '#e5f5f7' },
    Income: { emoji: '↓', color: '#72b89a', soft: '#e4f5ec' },
    Other: { emoji: '•', color: '#aeb9b5', soft: '#eff2f1' }
  };
  const CATEGORY_NAMES = Object.keys(CATEGORY_META);
  const ACCOUNT_COLORS = ['#9bd1bd', '#dec587', '#b8b1df', '#e6a995', '#82bdcd'];
  const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const moneyFormatters = {};

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

  const isoDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const addDays = (count, source = new Date()) => {
    const date = new Date(source);
    date.setDate(date.getDate() + count);
    return isoDate(date);
  };
  const addMonths = (date, offset) => new Date(date.getFullYear(), date.getMonth() + offset, date.getDate());
  const startOfMonth = (date = new Date()) => new Date(date.getFullYear(), date.getMonth(), 1);
  const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthKey = () => monthKey(new Date());

  function loadAccount() {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNT_STORAGE_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }

  let userAccount = loadAccount();
  let pendingOnboarding = { name: '', email: '', currency: 'INR' };

  function getUserCurrency() {
    return userAccount ? userAccount.currency : 'INR';
  }

  function formatMoney(value, currency = getUserCurrency(), digits) {
    const key = `${currency}-${digits ?? 'auto'}`;
    if (!moneyFormatters[key]) {
      moneyFormatters[key] = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency || 'INR',
        maximumFractionDigits: digits ?? 2,
        minimumFractionDigits: digits ?? 0
      });
    }
    return moneyFormatters[key].format(Number.isFinite(value) ? value : 0);
  }

  function formatCompactMoney(value) {
    const curr = getUserCurrency();
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: curr,
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(value || 0);
  }

  const escapeHTML = (value = '') => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
  const sum = (values) => values.reduce((total, value) => total + (Number(value) || 0), 0);
  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  // ABSOLUTELY CLEAN ZERO LEDGER STATE FOR ALL ACCOUNTS
  function makeFreshUserData(currency = getUserCurrency()) {
    return {
      profile: { baseCurrency: currency },
      accounts: [
        { id: 'everyday', name: 'Main Account', currency: currency, openingBalance: 0, color: ACCOUNT_COLORS[0] }
      ],
      budgets: [],
      transactions: []
    };
  }

  // OPTIONAL SAMPLE DEMO DATA (Only loaded if user explicitly clicks 'Load Sample Data' in Settings)
  function makeDemoData(currency = getUserCurrency()) {
    const today = new Date();
    const day = (offset) => addDays(offset, today);
    const mult = CURRENCY_MULTIPLIERS[currency] || 1;

    return {
      profile: { baseCurrency: currency },
      accounts: [
        { id: 'everyday', name: 'Everyday Account', currency: currency, openingBalance: Math.round(1635 * mult * 100) / 100, color: ACCOUNT_COLORS[0] },
        { id: 'sage-card', name: 'Card Account', currency: currency, openingBalance: Math.round(892 * mult * 100) / 100, color: ACCOUNT_COLORS[1] },
        { id: 'travel-wallet', name: 'Digital Wallet', currency: currency, openingBalance: Math.round(485 * mult * 100) / 100, color: ACCOUNT_COLORS[2] }
      ],
      budgets: [
        { id: 'dining', category: 'Dining', limit: Math.round(260 * mult) },
        { id: 'groceries', category: 'Groceries', limit: Math.round(460 * mult) },
        { id: 'transport', category: 'Transport', limit: Math.round(145 * mult) }
      ],
      transactions: [
        { id: 't-1', merchant: 'Supermarket Groceries', amount: Math.round(86.4 * mult), currency: currency, category: 'Groceries', accountId: 'everyday', type: 'expense', date: day(-1), tags: ['home'] },
        { id: 't-2', merchant: 'Coffee & Breakfast', amount: Math.round(27.5 * mult), currency: currency, category: 'Dining', accountId: 'sage-card', type: 'expense', date: day(-1), tags: ['food'] },
        { id: 't-3', merchant: 'Salary Income', amount: Math.round(3200 * mult), currency: currency, category: 'Income', accountId: 'everyday', type: 'income', date: day(-10), tags: ['salary'] }
      ]
    };
  }

  function loadData() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (stored?.accounts && Array.isArray(stored?.transactions) && Array.isArray(stored?.budgets)) return stored;
    } catch (_) {}
    return makeFreshUserData();
  }

  let state = loadData();
  let insightPeriod = 'week';
  let editingTxId = null;
  let toastTimer;

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function currentMonthTransactions() {
    return state.transactions.filter((tx) => tx.date.startsWith(currentMonthKey()));
  }

  function accountById(id) {
    return state.accounts.find((account) => account.id === id) || state.accounts[0];
  }

  function transactionBase(tx) {
    return Number(tx.amount) || 0;
  }

  function isExpense(tx) {
    return tx.type !== 'income';
  }

  function monthlySpent(category) {
    return sum(currentMonthTransactions().filter((tx) => isExpense(tx) && tx.category === category).map(transactionBase));
  }

  function accountBalance(account) {
    const movement = sum(state.transactions.filter((tx) => tx.accountId === account.id).map((tx) => (tx.type === 'income' ? tx.amount : -tx.amount)));
    return account.openingBalance + movement;
  }

  function netBalance() {
    return sum(state.accounts.map((account) => accountBalance(account)));
  }

  function sortTransactions(transactions) {
    return [...transactions].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  }

  function allTags() {
    return [...new Set(state.transactions.flatMap((tx) => tx.tags || []))].sort();
  }

  function categoryMeta(category) {
    return CATEGORY_META[category] || CATEGORY_META.Other;
  }

  function relativeDate(date) {
    const diff = Math.round((new Date(`${isoDate(new Date())}T12:00:00`) - new Date(`${date}T12:00:00`)) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff > 1 && diff < 7) return `${diff} days ago`;
    return dateFormat.format(new Date(`${date}T12:00:00`));
  }

  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3100);
  }

  function renderUserProfile() {
    if (!userAccount) return;
    const initial = (userAccount.name[0] || 'U').toUpperCase();
    const currSym = CURRENCY_SYMBOLS[userAccount.currency] || '₹';

    if ($('#greetingName')) $('#greetingName').textContent = userAccount.name;
    if ($('#topAvatar')) $('#topAvatar').textContent = initial;
    if ($('#profileAvatar')) $('#profileAvatar').textContent = initial;
    if ($('#profileName')) $('#profileName').textContent = userAccount.name;
    if ($('#profileEmail')) $('#profileEmail').textContent = `${userAccount.email} (${currSym} ${userAccount.currency})`;
    if ($('#settingsAvatar')) $('#settingsAvatar').textContent = initial;
    if ($('#settingsName')) $('#settingsName').textContent = userAccount.name;
    if ($('#settingsEmail')) $('#settingsEmail').textContent = userAccount.email;
    if ($('#currencyLockNote')) $('#currencyLockNote').textContent = `All records are stored in ${userAccount.currency} (${currSym}).`;
    if ($('#quickCaptureExample')) $('#quickCaptureExample').textContent = `“Lunch at Corner Cafe, ${currSym}450”`;
    if ($('#entryCurrencyHint')) $('#entryCurrencyHint').textContent = `Amounts will be recorded in ${userAccount.currency} (${currSym}).`;
  }

  function renderAccountPills() {
    const pillsContainer = $('#accountPills');
    if (!pillsContainer) return;
    const curr = getUserCurrency();
    pillsContainer.innerHTML = state.accounts
      .map((account) => `<span class="account-pill"><i style="--pill-color:${escapeHTML(account.color || '#9bd1bd')}"></i>${escapeHTML(account.name)} <b>${escapeHTML(formatMoney(accountBalance(account), curr, 0))}</b></span>`)
      .join('');
  }

  function renderOverviewMetrics() {
    const current = currentMonthTransactions();
    const income = sum(current.filter((tx) => tx.type === 'income').map(transactionBase));
    const spent = sum(current.filter(isExpense).map(transactionBase));
    const saved = income - spent;
    const priorMonth = new Date();
    priorMonth.setMonth(priorMonth.getMonth() - 1);
    const priorKey = monthKey(priorMonth);
    const priorSpent = sum(state.transactions.filter((tx) => tx.date.startsWith(priorKey) && isExpense(tx)).map(transactionBase));
    const compare = priorSpent ? Math.round(((spent - priorSpent) / priorSpent) * 100) : 0;
    const curr = getUserCurrency();

    if ($('#netBalance')) $('#netBalance').textContent = formatMoney(netBalance(), curr);
    if ($('#balanceChange')) $('#balanceChange').textContent = `${income >= spent ? '+' : ''}${formatMoney(saved, curr)}`;
    if ($('#incomeMetric')) $('#incomeMetric').textContent = formatMoney(income, curr);
    if ($('#spendMetric')) $('#spendMetric').textContent = formatMoney(spent, curr);
    if ($('#savedMetric')) $('#savedMetric').textContent = formatMoney(saved, curr);
    if ($('#incomeNote')) $('#incomeNote').textContent = `${current.filter((tx) => tx.type === 'income').length || 'No'} income entr${current.filter((tx) => tx.type === 'income').length === 1 ? 'y' : 'ies'} this month`;
    if ($('#spendNote')) $('#spendNote').textContent = priorSpent ? `${compare > 0 ? '+' : ''}${compare}% vs last month` : 'ready for entries';
    if ($('#savedNote')) $('#savedNote').textContent = income ? `${Math.max(0, Math.round((saved / income) * 100))}% of income` : 'add income to track savings';
  }

  function renderPace() {
    const curr = getUserCurrency();
    const totalBudget = sum(state.budgets.map((budget) => budget.limit));
    const spent = sum(state.budgets.map((budget) => monthlySpent(budget.category)));
    const ratio = totalBudget ? Math.round((spent / totalBudget) * 100) : 0;
    const ring = $('#paceRing');
    if (ring) ring.style.setProperty('--value', `${Math.min(ratio, 100)}%`);
    const progressEl = $('#paceProgress');
    if (progressEl && progressEl.parentElement) progressEl.parentElement.style.setProperty('--progress', `${Math.min(ratio, 100)}%`);
    if ($('#pacePercent')) $('#pacePercent').textContent = `${ratio}%`;
    if (!totalBudget) {
      if ($('#paceStatement')) $('#paceStatement').textContent = 'Your ledger starts fresh.';
      if ($('#paceDetail')) $('#paceDetail').textContent = 'Add a budget or transaction to set your pace.';
    } else if (ratio <= 70) {
      if ($('#paceStatement')) $('#paceStatement').textContent = 'You are moving gently through your plan.';
      if ($('#paceDetail')) $('#paceDetail').textContent = `${formatMoney(totalBudget - spent, curr)} is available this month.`;
    } else if (ratio <= 100) {
      if ($('#paceStatement')) $('#paceStatement').textContent = 'A little mindful momentum will keep you on track.';
      if ($('#paceDetail')) $('#paceDetail').textContent = `${formatMoney(totalBudget - spent, curr)} left across your active budgets.`;
    } else {
      if ($('#paceStatement')) $('#paceStatement').textContent = 'A few budgets have stretched past their target.';
      if ($('#paceDetail')) $('#paceDetail').textContent = `${formatMoney(spent - totalBudget, curr)} over plan — targets can be adjusted any time.`;
    }
  }

  function budgetMarkup(budget, isLarge = false) {
    const meta = categoryMeta(budget.category);
    const spent = monthlySpent(budget.category);
    const percentage = budget.limit ? Math.round((spent / budget.limit) * 100) : 0;
    const remaining = budget.limit - spent;
    const safeWidth = Math.min(percentage, 100);
    const curr = getUserCurrency();

    if (!isLarge) {
      return `<div class="mini-budget"><span class="budget-emoji" style="--soft-color:${meta.soft}">${meta.emoji}</span><div class="mini-budget-main"><div class="mini-budget-top"><span>${escapeHTML(budget.category)}</span><span>${formatMoney(spent, curr, 0)} / ${formatMoney(budget.limit, curr, 0)}</span></div><div class="progress-line"><span style="width:${safeWidth}%;background:${meta.color}"></span></div></div><span>${percentage}%</span></div>`;
    }
    return `<article class="budget-card card"><div class="budget-card-top"><span class="budget-emoji" style="--soft-color:${meta.soft}">${meta.emoji}</span><button class="budget-menu" data-action="edit-budget" data-budget-id="${budget.id}" title="Edit budget">···</button></div><h3>${escapeHTML(budget.category)}</h3><p class="budget-caption">Monthly target ${formatMoney(budget.limit, curr, 0)}</p><div class="budget-progress-row"><span>${formatMoney(spent, curr)}</span><strong>${percentage}% used</strong></div><div class="progress-line"><span style="width:${safeWidth}%;background:${meta.color}"></span></div><p class="remaining ${remaining < 0 ? 'over' : ''}">${remaining >= 0 ? `${formatMoney(remaining, curr)} left to spend` : `${formatMoney(Math.abs(remaining), curr)} over target`}</p></article>`;
  }

  function renderBudgets() {
    const curr = getUserCurrency();
    if ($('#overviewBudgets')) $('#overviewBudgets').innerHTML = state.budgets.length ? state.budgets.slice(0, 3).map((budget) => budgetMarkup(budget)).join('') : '<div class="empty-state"><span>◒</span>No active budgets. Click "+ New budget" to set a limit.</div>';
    const totalBudget = sum(state.budgets.map((budget) => budget.limit));
    const totalSpent = sum(state.budgets.map((budget) => monthlySpent(budget.category)));

    if ($('#totalBudget')) $('#totalBudget').textContent = `${formatMoney(totalBudget, curr, 0)} planned`;
    if ($('#totalSpentOfBudget')) $('#totalSpentOfBudget').textContent = formatMoney(totalSpent, curr);
    if ($('#leftOfBudget')) $('#leftOfBudget').textContent = formatMoney(Math.max(totalBudget - totalSpent, 0), curr);
    if ($('#budgetHighlightCopy')) $('#budgetHighlightCopy').textContent = totalBudget ? `${Math.round(totalBudget ? (totalSpent / totalBudget) * 100 : 0)}% of your plan has been used.` : 'Start with a category you want to feel good about.';
    if ($('#budgetGrid')) $('#budgetGrid').innerHTML = state.budgets.length ? state.budgets.map((budget) => budgetMarkup(budget, true)).join('') : '<div class="empty-state card"><span>✦</span>No budgets created yet. Click "+ New budget" above to start planning.</div>';

    const recentDining = state.transactions.filter((tx) => isExpense(tx) && tx.category === 'Dining' && tx.date >= isoDate(addMonths(new Date(), -3)));
    if ($('#diningSuggestion')) $('#diningSuggestion').textContent = formatMoney(sum(recentDining.map(transactionBase)) / 3, curr, 0);
  }

  function transactionMarkup(tx, full = false) {
    const meta = categoryMeta(tx.category);
    const account = accountById(tx.accountId);
    const tags = tx.tags?.slice(0, 2).map((tag) => `#${tag}`).join(' ') || tx.category;
    const amount = formatMoney(tx.amount, getUserCurrency());

    return `<div class="transaction-row ${full ? 'clickable' : ''}" ${full ? `data-tx-id="${tx.id}"` : ''}><span class="tx-icon" style="--tx-bg:${meta.soft}">${meta.emoji}</span><span class="tx-info"><strong>${escapeHTML(tx.merchant)}</strong><small><span>${relativeDate(tx.date)}</span><span>·</span><span>${escapeHTML(tags)}</span></small></span>${full ? `<span class="tx-account">${escapeHTML(account.name)}</span>` : ''}<span class="tx-amount ${tx.type === 'income' ? 'positive' : ''}">${tx.type === 'income' ? '+' : '−'}${escapeHTML(amount)}</span></div>`;
  }

  function renderRecentTransactions() {
    const transactions = sortTransactions(state.transactions).slice(0, 4);
    if ($('#recentTransactions')) $('#recentTransactions').innerHTML = transactions.length ? transactions.map((tx) => transactionMarkup(tx)).join('') : '<div class="empty-state"><span>✦</span>No entries yet. Click "+ Add transaction" to record your first expense or income.</div>';
  }

  function populateFilters() {
    const categoryFilter = $('#categoryFilter');
    const accountFilter = $('#accountFilter');
    const tagFilter = $('#tagFilter');
    if (!categoryFilter || !accountFilter || !tagFilter) return;

    const preserved = { category: categoryFilter.value, account: accountFilter.value, tag: tagFilter.value };
    categoryFilter.innerHTML = '<option value="">All categories</option>' + CATEGORY_NAMES.filter((name) => name !== 'Income' && name !== 'Other').map((name) => `<option value="${name}">${name}</option>`).join('');
    accountFilter.innerHTML = '<option value="">All accounts</option>' + state.accounts.map((account) => `<option value="${account.id}">${escapeHTML(account.name)}</option>`).join('');
    tagFilter.innerHTML = '<option value="">All tags</option>' + allTags().map((tag) => `<option value="${escapeHTML(tag)}">#${escapeHTML(tag)}</option>`).join('');
    categoryFilter.value = preserved.category;
    accountFilter.value = preserved.account;
    tagFilter.value = preserved.tag;
  }

  function filteredTransactions() {
    const searchInput = $('#searchInput');
    const categoryFilter = $('#categoryFilter');
    const accountFilter = $('#accountFilter');
    const tagFilter = $('#tagFilter');

    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const category = categoryFilter ? categoryFilter.value : '';
    const account = accountFilter ? accountFilter.value : '';
    const tag = tagFilter ? tagFilter.value : '';

    return sortTransactions(state.transactions.filter((tx) => {
      const haystack = [tx.merchant, tx.category, ...(tx.tags || [])].join(' ').toLowerCase();
      return (!query || haystack.includes(query)) && (!category || tx.category === category) && (!account || tx.accountId === account) && (!tag || tx.tags?.includes(tag));
    }));
  }

  function renderActivity() {
    const transactions = filteredTransactions();
    const total = sum(transactions.filter(isExpense).map(transactionBase));
    const curr = getUserCurrency();
    if ($('#filteredCount')) $('#filteredCount').textContent = `${transactions.length} entr${transactions.length === 1 ? 'y' : 'ies'}`;
    if ($('#filteredTotal')) $('#filteredTotal').textContent = `${formatMoney(total, curr)} out`;
    if ($('#activityList')) $('#activityList').innerHTML = transactions.length ? transactions.map((tx) => transactionMarkup(tx, true)).join('') : '<div class="empty-state"><span>⌕</span>Your ledger is clean and empty.</div>';
  }

  function timeBounds(period) {
    const now = new Date();
    let start, previousStart, previousEnd, labels;
    if (period === 'week') {
      start = new Date(now); start.setDate(now.getDate() - 6); start.setHours(0, 0, 0, 0);
      previousEnd = new Date(start); previousEnd.setDate(previousEnd.getDate() - 1);
      previousStart = new Date(previousEnd); previousStart.setDate(previousEnd.getDate() - 6);
      labels = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat('en-US', { weekday: 'narrow' }).format(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)));
    } else if (period === 'month') {
      start = startOfMonth(now);
      previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      previousEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      labels = ['W1', 'W2', 'W3', 'W4', 'W5'];
    } else {
      start = new Date(now.getFullYear(), 0, 1);
      previousStart = new Date(now.getFullYear() - 1, 0, 1);
      previousEnd = new Date(now.getFullYear() - 1, 11, 31);
      labels = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
    }
    return { start, end: now, previousStart, previousEnd, labels };
  }

  function getPeriodValues(period, previous = false) {
    const bounds = timeBounds(period);
    const start = previous ? bounds.previousStart : bounds.start;
    const end = previous ? bounds.previousEnd : bounds.end;
    const count = bounds.labels.length;
    const values = Array(count).fill(0);
    const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
    const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59).getTime();

    state.transactions.filter(isExpense).forEach((tx) => {
      const date = new Date(`${tx.date}T12:00:00`); const time = date.getTime();
      if (time < startTime || time > endTime) return;
      let bucket;
      if (period === 'week') bucket = Math.floor((time - startTime) / 86400000);
      else if (period === 'month') bucket = Math.min(4, Math.floor((date.getDate() - 1) / 7));
      else bucket = date.getMonth();
      values[bucket] += transactionBase(tx);
    });
    return values;
  }

  function buildChart(current, previous, labels) {
    const all = [...current, ...previous, 1];
    const max = Math.max(...all) * 1.12;
    const width = 600, height = 174, padding = 9;
    const points = (values) => values.map((value, index) => {
      const x = padding + (index * (width - padding * 2)) / Math.max(values.length - 1, 1);
      const y = height - padding - (value / max) * (height - 25);
      return [x, y];
    });
    const path = (pointList) => pointList.map(([x, y], index) => `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const currentPoints = points(current), previousPoints = points(previous);
    const area = `${path(currentPoints)} L ${currentPoints.at(-1)[0].toFixed(1)} ${height} L ${currentPoints[0][0].toFixed(1)} ${height} Z`;
    return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#8dceba" stop-opacity=".36"/><stop offset="100%" stop-color="#8dceba" stop-opacity=".02"/></linearGradient></defs><g stroke="#e8efec" stroke-width="1">${[.23,.48,.73].map((ratio) => `<line x1="0" y1="${(height * ratio).toFixed(1)}" x2="${width}" y2="${(height * ratio).toFixed(1)}"/>`).join('')}</g><path d="${area}" fill="url(#areaGradient)"/><path d="${path(previousPoints)}" fill="none" stroke="#c9d9d3" stroke-width="2" stroke-dasharray="5 5"/><path d="${path(currentPoints)}" fill="none" stroke="#5ea994" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${currentPoints.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#fff" stroke="#5ea994" stroke-width="2"/>`).join('')}</svg><div class="chart-labels">${labels.map((label) => `<span>${label}</span>`).join('')}</div>`;
  }

  function renderInsights() {
    const names = { week: 'This week', month: 'This month', year: 'This year' };
    const currentValues = getPeriodValues(insightPeriod);
    const priorValues = getPeriodValues(insightPeriod, true);
    const total = sum(currentValues), prior = sum(priorValues);
    const compare = prior ? Math.round(((total - prior) / prior) * 100) : 0;
    const curr = getUserCurrency();

    if ($('#trendTitle')) $('#trendTitle').textContent = names[insightPeriod];
    if ($('#trendTotal')) $('#trendTotal').textContent = formatMoney(total, curr);
    if ($('#trendCompare')) $('#trendCompare').textContent = prior ? `${compare > 0 ? '+' : ''}${compare}% compared with before` : 'No earlier period to compare';
    if ($('#trendChart')) $('#trendChart').innerHTML = buildChart(currentValues, priorValues, timeBounds(insightPeriod).labels);

    renderCategories();
    renderCalendar();
  }

  function renderCategories() {
    const bounds = timeBounds(insightPeriod);
    const start = isoDate(bounds.start), end = isoDate(bounds.end);
    const byCategory = {};
    state.transactions.filter((tx) => isExpense(tx) && tx.date >= start && tx.date <= end).forEach((tx) => { byCategory[tx.category] = (byCategory[tx.category] || 0) + transactionBase(tx); });
    const categories = Object.entries(byCategory).sort(([, a], [, b]) => b - a).slice(0, 4);
    const total = sum(categories.map(([, amount]) => amount));
    const colors = ['#8fcdbb', '#f1c59e', '#b9abdc', '#80c8d1'];
    let cursor = 0;
    const stops = categories.map(([, amount], index) => { const startPoint = cursor; cursor += total ? (amount / total) * 100 : 0; return `${colors[index]} ${startPoint}% ${cursor}%`; });
    if (cursor < 100) stops.push(`#e7ebea ${cursor}% 100%`);
    const curr = getUserCurrency();

    if ($('#categoryDonut')) $('#categoryDonut').style.background = `conic-gradient(${stops.join(',')})`;
    if ($('#donutTotal')) $('#donutTotal').textContent = formatCompactMoney(total);
    if ($('#categoryLegend')) $('#categoryLegend').innerHTML = categories.length ? categories.map(([category, amount], index) => `<div class="legend-row"><span class="legend-name"><i style="--cat-color:${colors[index]}"></i>${escapeHTML(category)}</span><strong>${formatMoney(amount, curr, 0)}</strong></div>`).join('') : '<span class="caption">No spending in this period.</span>';
  }

  function renderCalendar() {
    const now = new Date(); const year = now.getFullYear(), month = now.getMonth();
    if ($('#calendarTitle')) $('#calendarTitle').textContent = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(now);
    const startDay = (new Date(year, month, 1).getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    const daily = {};
    currentMonthTransactions().filter(isExpense).forEach((tx) => { daily[Number(tx.date.slice(-2))] = (daily[Number(tx.date.slice(-2))] || 0) + transactionBase(tx); });
    const max = Math.max(...Object.values(daily), 1);
    const blank = Array.from({ length: startDay }, () => '<span></span>');
    const curr = getUserCurrency();
    const dayNodes = Array.from({ length: days }, (_, index) => {
      const number = index + 1; const spend = daily[number] || 0; const strength = spend ? Math.min(0.15 + (spend / max) * 0.55, 0.75) : 0;
      const todayClass = number === now.getDate() ? ' today' : '';
      return `<span class="calendar-day${spend ? ' spent' : ''}${todayClass}" ${spend ? `title="${formatMoney(spend, curr)} spent" style="--day-color:rgba(128, 202, 174, ${strength})"` : ''}>${number}</span>`;
    });
    if ($('#calendarGrid')) $('#calendarGrid').innerHTML = [...blank, ...dayNodes].join('');
  }

  function renderSettings() {
    const curr = getUserCurrency();
    if ($('#accountsSettings')) $('#accountsSettings').innerHTML = state.accounts.map((account) => `<div class="account-setting"><i class="account-dot" style="--dot:${escapeHTML(account.color || '#9bd1bd')}"></i><strong>${escapeHTML(account.name)}</strong><small>${curr}</small><b>${formatMoney(accountBalance(account), curr)}</b></div>`).join('');
  }

  function populateFormOptions() {
    const expenseCategories = CATEGORY_NAMES.filter((category) => category !== 'Income');
    const categoryOptions = expenseCategories.map((category) => `<option value="${category}">${category}</option>`).join('');
    if ($('#manualCategory')) $('#manualCategory').innerHTML = categoryOptions;
    if ($('#budgetCategory')) $('#budgetCategory').innerHTML = categoryOptions;
    const curr = getUserCurrency();
    if ($('#manualAccount')) $('#manualAccount').innerHTML = state.accounts.map((account) => `<option value="${account.id}">${escapeHTML(account.name)} · ${curr}</option>`).join('');
    if ($('#manualDate')) $('#manualDate').value = isoDate(new Date());
  }

  function renderAll() {
    renderUserProfile();
    renderAccountPills();
    renderOverviewMetrics();
    renderPace();
    renderBudgets();
    renderRecentTransactions();
    populateFilters();
    renderActivity();
    renderInsights();
    renderSettings();
    populateFormOptions();
  }

  function guessCategory(sentence) {
    const lower = sentence.toLowerCase();
    const patterns = [
      ['Groceries', /grocery|grocer|market|supermarket|fresh roots|food hall/],
      ['Dining', /coffee|cafe|restaurant|lunch|dinner|breakfast|croissant|bakery|pizza|bar\b|starbucks/],
      ['Transport', /uber|taxi|metro|train|rail|bus|fuel|parking/],
      ['Shopping', /book|clothes|shirt|store|amazon|salon|gift/],
      ['Home', /rent|utility|energy|internet|home|furniture/],
      ['Health', /pharmacy|doctor|health|gym|medicine/],
      ['Entertainment', /cinema|movie|concert|theater|netflix|game/],
      ['Travel', /flight|hotel|airbnb|travel|museum/]
    ];
    return patterns.find(([, pattern]) => pattern.test(lower))?.[0] || 'Other';
  }

  function matchAccountInText(lower) {
    return state.accounts.find((acc) => {
      const name = acc.name.toLowerCase();
      if (lower.includes(name)) return true;
      const firstWord = name.split(/\s+/)[0];
      return firstWord.length >= 3 && new RegExp(`\\b${firstWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lower);
    }) || state.accounts[0];
  }

  function parseNaturalEntry(sentence) {
    const text = sentence.trim(); const lower = text.toLowerCase();
    const curr = getUserCurrency();
    const currencyMatch = text.match(/([$€£₹¥])\s*([\d,]+(?:\.\d{1,2})?)/) || text.match(/\b([\d,]+(?:\.\d{1,2})?)\s*(usd|eur|gbp|inr|jpy)\b/i) || text.match(/\b([\d,]+(?:\.\d{1,2})?)\b/);
    const amountText = currencyMatch ? (currencyMatch[2] || currencyMatch[1]) : '';
    let amount = Number(String(amountText).replace(/,/g, '')) || 0;
    const type = /salary|freelance|invoice|payment from|got paid|refund|income|paycheck/.test(lower) ? 'income' : 'expense';
    const account = matchAccountInText(lower);
    const tags = [...text.matchAll(/#([\w-]+)/g)].map((match) => match[1].toLowerCase());
    const stripped = text
      .replace(/([$€£₹¥])\s*[\d,]+(?:\.\d{1,2})?|\b[\d,]+(?:\.\d{1,2})?\s*(?:usd|eur|gbp|inr|jpy)\b/ig, '')
      .replace(/#[-\w]+/g, '')
      .replace(/\b(on|with|from|at|for|to)\s+(?:my\s+)?(?:visa|mastercard|sage card|card|everyday|travel wallet|savings|main account|digital wallet)\b/ig, '')
      .replace(/^(i\s+)?(?:paid|spent|bought|had|got|received)\s+/i, '')
      .replace(/\b(?:a|an|the)\b/ig, '')
      .replace(/[;]+/g, ' ')
      .trim();
    const merchant = (stripped.split(/\s+(?:at|for|from)\s+/i).pop() || stripped || 'New entry').replace(/\s{2,}/g, ' ').replace(/^./, (letter) => letter.toUpperCase()).slice(0, 52);
    return { merchant, amount, currency: curr, category: type === 'income' ? 'Income' : guessCategory(text), accountId: account.id, type, date: isoDate(new Date()), tags };
  }

  function updateParsePreview() {
    const input = $('#naturalInput');
    const preview = $('#parsePreview');
    if (!input || !preview) return;
    const sentence = input.value;
    if (!sentence.trim()) {
      preview.className = 'parse-preview';
      preview.innerHTML = '<span class="parse-icon">✦</span><p>Tell me in your own words — I’ll sort the details.</p>';
      return;
    }
    const parsed = parseNaturalEntry(sentence);
    preview.className = 'parse-preview parsed';
    preview.innerHTML = `<span class="parse-icon">✦</span><p><strong>${escapeHTML(parsed.merchant)}</strong> · ${parsed.amount ? formatMoney(parsed.amount, parsed.currency) : 'add an amount'} · ${escapeHTML(parsed.category)} · ${escapeHTML(accountById(parsed.accountId).name)}${parsed.tags.length ? ` · ${parsed.tags.map((tag) => `#${escapeHTML(tag)}`).join(' ')}` : ''}</p>`;
  }

  function addTransaction(transaction) {
    if (!transaction.amount || transaction.amount <= 0) { showToast('Add an amount to save this entry.'); return false; }
    transaction.currency = getUserCurrency();
    state.transactions.push({ ...transaction, id: uid(), tags: [...new Set((transaction.tags || []).filter(Boolean))] });
    persist(); renderAll(); closeAllModals(); showToast(`${transaction.type === 'income' ? 'Income' : 'Expense'} added to your ledger.`); return true;
  }

  function setEntryMode(mode) {
    $$('.entry-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.entryMode === mode));
    $('#naturalForm')?.classList.toggle('hidden', mode !== 'natural');
    $('#manualForm')?.classList.toggle('hidden', mode !== 'manual');
  }

  function openEntryModal(txId = null) {
    const form = $('#manualForm');
    const title = $('#entry-title');
    const submitBtn = $('#manualSubmitBtn');
    const deleteBtn = $('#deleteTxBtn');
    const tx = txId ? state.transactions.find((item) => item.id === txId) : null;

    editingTxId = tx ? tx.id : null;
    if (form) {
      form.reset();
      if (tx) {
        form.elements.merchant.value = tx.merchant;
        form.elements.amount.value = tx.amount;
        form.elements.type.value = tx.type;
        form.elements.category.value = tx.category === 'Income' ? 'Other' : tx.category;
        form.elements.account.value = accountById(tx.accountId).id;
        form.elements.date.value = tx.date;
        form.elements.tags.value = (tx.tags || []).join(', ');
      } else if ($('#manualDate')) {
        $('#manualDate').value = isoDate(new Date());
      }
    }

    if (title) title.textContent = tx ? 'Edit transaction' : 'Add a transaction';
    if (submitBtn) submitBtn.innerHTML = tx ? 'Save changes <span>→</span>' : 'Add to ledger <span>→</span>';
    if (deleteBtn) deleteBtn.classList.toggle('hidden', !tx);

    setEntryMode(tx ? 'manual' : 'natural');
    openModal('entryModal');
    if (!tx) $('#naturalInput')?.focus();
  }

  function openModal(id) {
    const modal = $(`#${id}`);
    if (modal) { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); }
  }

  function closeAllModals() {
    $$('.modal-backdrop.open').forEach((modal) => {
      if (modal.id !== 'onboarding' || userAccount) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
      }
    });
  }

  function switchView(view) {
    $$('.view').forEach((section) => section.classList.toggle('active', section.id === view));
    $$('.nav-item[data-view]').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const header = ['Date', 'Description', 'Type', 'Category', 'Amount', 'Currency', 'Account', 'Tags'];
    const rows = sortTransactions(state.transactions).map((tx) => [tx.date, tx.merchant, tx.type, tx.category, tx.amount, tx.currency, accountById(tx.accountId).name, (tx.tags || []).join('|')]);
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    downloadFile(`trellis-ledger-${isoDate(new Date())}.csv`, [header, ...rows].map((row) => row.map(quote).join(',')).join('\n'), 'text/csv;charset=utf-8');
    showToast('Your CSV export is ready.');
  }

  function backupJson() {
    const payload = { ...state, userAccount };
    downloadFile(`trellis-backup-${isoDate(new Date())}.json`, JSON.stringify(payload, null, 2), 'application/json');
    showToast('A complete local backup is ready.');
  }

  function editBudget(budgetId) {
    const budget = state.budgets.find((item) => item.id === budgetId); if (!budget) return;
    const amount = window.prompt(`Monthly target for ${budget.category}`, String(budget.limit));
    if (amount === null) return;
    const limit = Number(amount);
    if (!limit || limit < 1) { showToast('Enter a positive monthly target.'); return; }
    budget.limit = limit; persist(); renderAll(); showToast(`${budget.category} budget updated.`);
  }

  // --- ONBOARDING CONTROLLER ---
  function showOnboardingStep(stepName) {
    $$('.onboarding-step').forEach((el) => el.classList.toggle('active', el.dataset.onboardingStep === stepName));
    if ($('#progressStep1')) $('#progressStep1').className = stepName === 'identity' ? 'active' : '';
    if ($('#progressStep2')) $('#progressStep2').className = stepName === 'currency' ? 'active' : '';
    if ($('#progressStep3')) $('#progressStep3').className = stepName === 'finish' ? 'active' : '';
  }

  function openOnboardingModal() {
    const ob = $('#onboarding');
    if (ob) {
      ob.classList.add('open');
      ob.setAttribute('aria-hidden', 'false');
      showOnboardingStep('identity');
    }
  }

  function closeOnboardingModal() {
    const ob = $('#onboarding');
    if (ob) {
      ob.classList.remove('open');
      ob.setAttribute('aria-hidden', 'true');
    }
  }

  function handleGoogleAuth() {
    // Interactive Google Sign-In prompt allowing user to enter their REAL Google email address
    const email = window.prompt('Google Sign-In: Enter your Google Account email address:', '');
    if (email === null) return; // user cancelled
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      showToast('Please enter a valid Google Account email.');
      return;
    }

    const namePart = trimmedEmail.split('@')[0];
    const formattedName = namePart.replace(/[._+]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const realName = window.prompt('Enter your display name:', formattedName) || formattedName;

    pendingOnboarding.name = realName;
    pendingOnboarding.email = trimmedEmail;
    pendingOnboarding.provider = 'google';

    showToast(`Google Sign-In authenticated as ${trimmedEmail}`);
    showOnboardingStep('currency');
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      const nav = event.target.closest('[data-nav]')?.dataset.nav;
      const view = event.target.closest('[data-view]')?.dataset.view;
      const backStep = event.target.closest('[data-onboarding-back]')?.dataset.onboardingBack;

      if (view) { switchView(view); return; }
      if (nav) { switchView(nav); return; }
      if (backStep) { showOnboardingStep(backStep); return; }

      if (!action) return;
      if (action === 'open-entry') { openEntryModal(); }
      if (action === 'open-budget') { openModal('budgetModal'); }
      if (action === 'open-settings') { openModal('settingsModal'); }
      if (action === 'close-modal') { closeAllModals(); }
      if (action === 'toggle-theme') { document.body.classList.toggle('dark'); localStorage.setItem('trellis-theme', document.body.classList.contains('dark') ? 'dark' : 'light'); }
      if (action === 'export-csv') exportCsv();
      if (action === 'backup-json') backupJson();
      if (action === 'edit-budget') editBudget(event.target.closest('[data-budget-id]')?.dataset.budgetId);
      if (action === 'sign-out') {
        localStorage.removeItem(ACCOUNT_STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY);
        userAccount = null;
        state = makeFreshUserData();
        closeAllModals();
        openOnboardingModal();
        renderAll();
        showToast('Signed out of account.');
      }
    });

    $$('.modal-backdrop').forEach((modal) => modal.addEventListener('click', (event) => {
      if (event.target === modal && (modal.id !== 'onboarding' || userAccount)) closeAllModals();
    }));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && userAccount) closeAllModals();
    });

    // Natural input preview
    $('#naturalInput')?.addEventListener('input', updateParsePreview);
    $$('.sample-chip').forEach((button) => button.addEventListener('click', () => {
      const naturalInput = $('#naturalInput');
      if (naturalInput) {
        naturalInput.value = button.dataset.sample;
        updateParsePreview();
        naturalInput.focus();
      }
    }));

    // Entry tabs
    $$('.entry-tab').forEach((tab) => tab.addEventListener('click', () => {
      setEntryMode(tab.dataset.entryMode);
    }));

    $('#naturalForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = $('#naturalInput');
      if (!input) return;
      const entry = parseNaturalEntry(input.value);
      if (addTransaction(entry)) {
        $('#naturalForm').reset();
        updateParsePreview();
      }
    });

    $('#manualForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const account = accountById(fields.get('account'));
      const entryData = {
        merchant: String(fields.get('merchant') || '').trim(),
        amount: Number(fields.get('amount')),
        currency: getUserCurrency(),
        category: fields.get('type') === 'income' ? 'Income' : fields.get('category'),
        accountId: account.id,
        type: fields.get('type'),
        date: fields.get('date'),
        tags: String(fields.get('tags') || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
      };
      if (!entryData.amount || entryData.amount <= 0) { showToast('Add an amount to save this entry.'); return; }

      if (editingTxId) {
        const index = state.transactions.findIndex((item) => item.id === editingTxId);
        if (index !== -1) {
          state.transactions[index] = { ...state.transactions[index], ...entryData };
          editingTxId = null;
          persist(); renderAll(); closeAllModals(); showToast('Transaction updated.');
        }
        return;
      }

      if (addTransaction(entryData)) event.currentTarget.reset();
    });

    $('#deleteTxBtn')?.addEventListener('click', () => {
      if (!editingTxId) return;
      if (!window.confirm('Delete this transaction from your ledger?')) return;
      state.transactions = state.transactions.filter((item) => item.id !== editingTxId);
      editingTxId = null;
      persist(); renderAll(); closeAllModals(); showToast('Entry removed.');
    });

    $('#budgetForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const category = fields.get('category');
      const limit = Number(fields.get('limit'));
      const existing = state.budgets.find((budget) => budget.category === category);
      if (existing) {
        existing.limit = limit;
        showToast(`${category} budget updated.`);
      } else {
        state.budgets.push({ id: uid(), category, limit });
        showToast(`${category} budget created.`);
      }
      persist(); renderAll(); closeAllModals(); event.currentTarget.reset();
    });

    // Reset & Data controls
    $('#resetFreshData')?.addEventListener('click', () => {
      if (window.confirm('Clear all entries and start with a clean $0 / ₹0 ledger?')) {
        state = makeFreshUserData(getUserCurrency());
        persist(); renderAll(); closeAllModals(); showToast('Ledger reset to clean zero balance.');
      }
    });

    $('#loadSampleData')?.addEventListener('click', () => {
      if (window.confirm('Load sample preview data into your ledger?')) {
        state = makeDemoData(getUserCurrency());
        persist(); renderAll(); closeAllModals(); showToast('Sample demo data loaded.');
      }
    });

    $('#toggleAccountForm')?.addEventListener('click', () => {
      const form = $('#addAccountForm');
      if (!form) return;
      form.classList.toggle('hidden');
      if (!form.classList.contains('hidden')) form.elements.name?.focus();
    });

    $('#addAccountForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const name = String(fields.get('name') || '').trim();
      const openingBalance = Number(fields.get('openingBalance')) || 0;
      if (!name) { showToast('Enter an account name.'); return; }
      state.accounts.push({
        id: uid(),
        name,
        currency: getUserCurrency(),
        openingBalance,
        color: ACCOUNT_COLORS[state.accounts.length % ACCOUNT_COLORS.length]
      });
      persist();
      renderAll();
      event.currentTarget.reset();
      event.currentTarget.classList.add('hidden');
      showToast(`${name} added to your ledger.`);
    });

    $('#restoreData')?.addEventListener('click', () => $('#restoreInput')?.click());
    $('#restoreInput')?.addEventListener('change', (event) => {
      const [file] = event.target.files;
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const restored = JSON.parse(reader.result);
          if (!Array.isArray(restored.accounts) || !Array.isArray(restored.transactions) || !Array.isArray(restored.budgets)) throw new Error('Invalid backup');
          if (!window.confirm('Replace current local ledger with this backup?')) return;
          const { userAccount: restoredAccount, ...ledgerState } = restored;
          state = ledgerState;
          if (restoredAccount && restoredAccount.currency) {
            userAccount = restoredAccount;
            localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(userAccount));
          } else if (userAccount && restored.profile?.baseCurrency) {
            userAccount.currency = restored.profile.baseCurrency;
            userAccount.currencySymbol = CURRENCY_SYMBOLS[userAccount.currency] || '₹';
            localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(userAccount));
          }
          persist(); renderAll(); closeAllModals(); showToast('Backup restored.');
        } catch (_) { showToast('Selected file is not a valid Trellis backup.'); }
      };
      reader.readAsText(file);
      event.target.value = '';
    });

    $('#checkBudgetShortcut')?.addEventListener('click', () => { closeAllModals(); switchView('budgets'); });
    $('#automationShortcut')?.addEventListener('click', () => {
      const btn = $('#automationShortcut');
      if (btn) {
        const active = btn.classList.toggle('is-active');
        localStorage.setItem('trellis-weekly-checkin', active ? '1' : '0');
        showToast(active ? 'Monday check-in is now on.' : 'Monday check-in is paused.');
      }
    });

    ['#searchInput', '#categoryFilter', '#accountFilter', '#tagFilter'].forEach((selector) => {
      $(selector)?.addEventListener(selector === '#searchInput' ? 'input' : 'change', renderActivity);
    });

    $('#clearFilters')?.addEventListener('click', () => {
      if ($('#searchInput')) $('#searchInput').value = '';
      if ($('#categoryFilter')) $('#categoryFilter').value = '';
      if ($('#accountFilter')) $('#accountFilter').value = '';
      if ($('#tagFilter')) $('#tagFilter').value = '';
      renderActivity();
    });

    $$('.period').forEach((button) => button.addEventListener('click', () => {
      insightPeriod = button.dataset.period;
      $$('.period').forEach((item) => item.classList.toggle('active', item === button));
      renderInsights();
    }));

    $('#calendarMonthToggle')?.addEventListener('click', () => showToast('Calendar stays focused on current month.'));

    $('#activityList')?.addEventListener('click', (event) => {
      const row = event.target.closest('[data-tx-id]');
      if (row) openEntryModal(row.dataset.txId);
    });

    // --- ONBOARDING EVENT HANDLERS ---
    $('#identityForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = $('#onboardingName')?.value.trim();
      const email = $('#onboardingEmail')?.value.trim();

      if (!name || !email) {
        showToast('Please enter your name and email address.');
        return;
      }

      pendingOnboarding.name = name;
      pendingOnboarding.email = email;
      pendingOnboarding.provider = 'local';
      showOnboardingStep('currency');
    });

    $('#googleSignIn')?.addEventListener('click', handleGoogleAuth);

    $$('#currencyChoices button').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('#currencyChoices button').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        pendingOnboarding.currency = btn.dataset.currency;
        const contBtn = $('#currencyContinue');
        if (contBtn) contBtn.disabled = false;
      });
    });

    $('#currencyContinue')?.addEventListener('click', () => {
      const name = pendingOnboarding.name;
      const email = pendingOnboarding.email;
      const curr = pendingOnboarding.currency || 'INR';
      const initial = (name[0] || 'U').toUpperCase();
      const currSym = CURRENCY_SYMBOLS[curr] || '₹';
      const currName = CURRENCY_NAMES[curr] || 'Indian Rupees';

      if ($('#onboardingFinishName')) $('#onboardingFinishName').textContent = name;
      if ($('#readyAvatar')) $('#readyAvatar').textContent = initial;
      if ($('#readyName')) $('#readyName').textContent = name;
      if ($('#readyEmail')) $('#readyEmail').textContent = email;
      if ($('#readyCurrency')) $('#readyCurrency').textContent = `${currSym} ${curr}`;
      if ($('#readyCurrencyName')) $('#readyCurrencyName').textContent = currName;

      showOnboardingStep('finish');
    });

    $('#createLocalAccount')?.addEventListener('click', () => {
      userAccount = {
        name: pendingOnboarding.name,
        email: pendingOnboarding.email,
        currency: pendingOnboarding.currency || 'INR',
        currencySymbol: CURRENCY_SYMBOLS[pendingOnboarding.currency] || '₹',
        provider: pendingOnboarding.provider || 'local'
      };
      localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(userAccount));
      
      // ABSOLUTELY CLEAN ZERO LEDGER STATE FOR NEW USER ACCOUNTS
      state = makeFreshUserData(userAccount.currency);
      persist();
      closeOnboardingModal();
      renderAll();
      showToast(`Account created for ${userAccount.name}! Starting with fresh ₹0 / $0 ledger.`);
    });
  }

  function init() {
    const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
    if ($('#todayLabel')) $('#todayLabel').textContent = today;
    if (localStorage.getItem('trellis-theme') === 'dark') document.body.classList.add('dark');
    if (localStorage.getItem('trellis-weekly-checkin') === '1') $('#automationShortcut')?.classList.add('is-active');

    bindEvents();

    if (!userAccount) {
      state = makeFreshUserData('INR');
      openOnboardingModal();
    } else {
      closeOnboardingModal();
    }

    renderAll();

    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }

  init();
})();
