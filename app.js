/* Pul hisobi — oddiy versiya: umumiy parol + bulut ombori */
(function () {
  'use strict';

  var CATEGORIES = ['ovqat', 'transport', 'uy-joy', 'xarid', 'pul berish', 'boshqa'];
  var cfg = window.APP_CONFIG || {};
  var BIN_URL = String(cfg.binUrl || '').trim();
  var BIN_KEY = String(cfg.binKey || '').trim();
  var PASSWORD = String(cfg.password || '');
  var currentPassword = PASSWORD;
  var cloudPassword = '';
  var CACHE_KEY = 'pul-hisobi-cache';
  var SESSION_KEY = 'pul-hisobi-auth';

  var $ = function (id) { return document.getElementById(id); };
  var nf = new Intl.NumberFormat('uz-UZ', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  var money = function (n) { return nf.format(Math.abs(Number(n) || 0)); };

  var currentUser = null;
  var transactions = [];
  var editingId = null;
  var profitChart = null;
  var toastTimer = null;
  var filters = { from: '', to: '', kind: 'all', category: 'all', q: '' };

  /* ------------------ yordamchilar ------------------ */

  function configured() {
    return BIN_URL && BIN_KEY && PASSWORD && !/YOUR_|PASTE_/i.test(BIN_URL + BIN_KEY);
  }

  function today() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function fmtDate(value) {
    var parts = String(value || '').split('-');
    return parts.length === 3 ? parts[2] + '.' + parts[1] + '.' + parts[0] : (value || '—');
  }

  function fmtMonth(value) {
    var parts = String(value || '').split('-');
    return parts.length === 2 ? parts[1] + '.' + parts[0] : value;
  }

  function cap(value) {
    var s = String(value || '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function quantityValue() {
    var qty = Number($('qty').value);
    return Number.isFinite(qty) && qty > 0 ? Math.round(qty * 100) / 100 : 0;
  }

  function toast(message, type) {
    var el = $('toast');
    el.textContent = message;
    el.className = 'toast show ' + (type || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3500);
  }

  function setLoading(on) {
    $('loading').classList.toggle('hidden', !on);
  }

  /* Har bir yozuv umumiy hisob nuqtai nazaridan: berdi = −, oldi = + */
  function signed(tx) {
    var amount = Number(tx.a) || 0;
    return tx.k === 'given' ? -amount : amount;
  }

  function cell(text, cls, label) {
    var td = document.createElement('td');
    if (cls) td.className = cls;
    if (label) td.dataset.label = label;
    td.textContent = text;
    return td;
  }

  function actionButton(text, cls, action, id) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = text;
    btn.dataset.action = action;
    btn.dataset.id = id;
    return btn;
  }

  function newId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'tx-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /* ------------------ bulut ombori ------------------ */

  function cloudUrl() {
    return BIN_URL + (BIN_URL.indexOf('?') === -1 ? '?' : '&') + 't=' + Date.now();
  }

  function loadCloud() {
    return fetch(cloudUrl(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('server: ' + r.status);
        return r.json();
      });
  }

  function saveCloud(items) {
    var payload = { app: 'pul-hisobi', items: items };
    if (cloudPassword) payload.password = cloudPassword;
    return fetch(BIN_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Bin-Key': BIN_KEY },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('server: ' + r.status);
      return r.json();
    });
  }

  function normalize(item) {
    return {
      id: String(item.id || newId()),
      d: String(item.d || ''),
      a: Number(item.a) || 0,
      k: item.k === 'received' ? 'received' : 'given',
      c: String(item.c || 'boshqa'),
      n: String(item.n || ''),
      q: Number(item.q) || 0
    };
  }

  /* ------------------ sozlash ------------------ */

  function fillCategories() {
    var select = $('category');
    var filterSelect = $('filterCategory');

    CATEGORIES.forEach(function (c) {
      var option = document.createElement('option');
      option.value = c;
      option.textContent = cap(c);
      select.appendChild(option);
      filterSelect.appendChild(option.cloneNode(true));
    });

    var all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'Barcha kategoriyalar';
    filterSelect.insertBefore(all, filterSelect.firstChild);

    select.value = 'boshqa';
    filterSelect.value = 'all';
  }

  function bindEvents() {
    $('loginForm').addEventListener('submit', login);
    $('togglePassword').addEventListener('click', function () {
      var input = $('loginPassword');
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      this.textContent = show ? 'Yashirish' : 'Ko‘rsatish';
    });
    $('logoutBtn').addEventListener('click', logout);
    $('txForm').addEventListener('submit', saveTx);
    $('cancelEditBtn').addEventListener('click', resetForm);
    $('resetFiltersBtn').addEventListener('click', resetFilters);
    $('pwForm').addEventListener('submit', changePassword);

    ['filterFrom', 'filterTo', 'filterKind', 'filterCategory'].forEach(function (id) {
      $(id).addEventListener('change', readFilters);
    });
    $('filterSearch').addEventListener('input', readFilters);

    $('txBody').addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'edit') startEdit(btn.dataset.id);
      else if (btn.dataset.action === 'delete') removeTx(btn.dataset.id);
    });
  }

  function init() {
    fillCategories();
    bindEvents();
    resetForm();
    syncPassword();

    if (!configured()) {
      $('authError').textContent = 'Sozlamalar to‘liq emas: config.js ni tekshiring.';
      $('loginBtn').disabled = true;
      return;
    }

    if (localStorage.getItem(SESSION_KEY) === '1' || sessionStorage.getItem(SESSION_KEY) === '1') enterApp();
  }

  /* ------------------ kirish ------------------ */

  function login(event) {
    event.preventDefault();
    $('authError').textContent = '';
    var btn = $('loginBtn');
    btn.disabled = true;
    btn.textContent = 'Kirish…';

    setTimeout(function () {
      btn.disabled = false;
      btn.textContent = 'Kirish';
      if ($('loginPassword').value === currentPassword) {
        $('loginPassword').value = '';
        if ($('rememberMe').checked) {
          localStorage.setItem(SESSION_KEY, '1');
          sessionStorage.removeItem(SESSION_KEY);
        } else {
          sessionStorage.setItem(SESSION_KEY, '1');
          localStorage.removeItem(SESSION_KEY);
        }
        enterApp();
      } else {
        $('authError').textContent = 'Parol noto‘g‘ri.';
      }
    }, 150);
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    currentUser = null;
    transactions = [];
    $('authView').classList.remove('hidden');
    $('appView').classList.add('hidden');
    $('pwForm').reset();
    $('pwError').textContent = '';
    resetForm();
  }

  function changePassword(event) {
    event.preventDefault();
    var errorEl = $('pwError');
    errorEl.textContent = '';

    var current = $('currentPassword').value;
    var next = $('newPassword').value;
    var confirm = $('confirmPassword').value;

    if (current !== currentPassword) {
      errorEl.textContent = 'Joriy parol noto‘g‘ri.';
      return;
    }
    if (next.length < 4) {
      errorEl.textContent = 'Yangi parol kamida 4 belgidan iborat bo‘lishi kerak.';
      return;
    }
    if (next !== confirm) {
      errorEl.textContent = 'Yangi parollar mos kelmadi.';
      return;
    }

    var btn = $('pwBtn');
    btn.disabled = true;
    var previousCloud = cloudPassword;
    var previousCurrent = currentPassword;
    cloudPassword = next;
    currentPassword = next;

    return saveCloud(transactions).then(function () {
      $('pwForm').reset();
      toast('Parol o‘zgartirildi.', 'success');
    }).catch(function (error) {
      cloudPassword = previousCloud;
      currentPassword = previousCurrent;
      errorEl.textContent = 'Saqlashda xatolik: ' + error.message;
    }).then(function () { btn.disabled = false; });
  }

  function enterApp() {
    currentUser = { id: 'shared' };
    $('authView').classList.add('hidden');
    $('appView').classList.remove('hidden');
    $('userChip').textContent = 'Umumiy hisob';
    resetForm();
    loadData();
  }

  /* ------------------ ma'lumotlar ------------------ */

  function syncPassword() {
    return loadCloud().then(function (data) {
      if (data && data.password) {
        cloudPassword = String(data.password);
        currentPassword = cloudPassword;
      }
    }).catch(function () {});
  }

  function loadData() {
    setLoading(true);
    return loadCloud().then(function (data) {
      transactions = (data && Array.isArray(data.items) ? data.items : []).map(normalize);
      if (data && data.password) {
        cloudPassword = String(data.password);
        currentPassword = cloudPassword;
      }
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(transactions)); } catch (e) {}
      render();
    }).catch(function (error) {
      try {
        var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
        transactions = Array.isArray(cached) ? cached.map(normalize) : [];
        toast('Bulutga ulanib bo‘lmadi, saqlangan nusxa ko‘rsatilmoqda.', 'error');
        render();
      } catch (e) {
        toast('Ma’lumot olishda xatolik: ' + error.message, 'error');
      }
    }).then(function () { setLoading(false); });
  }

  function saveTx(event) {
    event.preventDefault();
    var amount = Number($('amount').value);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast('Summa 0 dan katta bo‘lishi kerak.', 'error');
      return;
    }

    var values = {
      id: editingId || newId(),
      d: $('txDate').value,
      a: Math.round(amount * 100) / 100,
      k: $('kind').value,
      c: $('category').value,
      n: $('note').value.trim(),
      q: quantityValue()
    };

    var next = transactions.slice();
    if (editingId) {
      var index = next.findIndex(function (item) { return item.id === editingId; });
      if (index !== -1) next[index] = values;
      else next.unshift(values);
    } else {
      next.unshift(values);
    }

    var btn = $('submitBtn');
    btn.disabled = true;
    return saveCloud(next).then(function () {
      toast(editingId ? 'Yozuv yangilandi.' : 'Yozuv qo‘shildi.', 'success');
      resetForm();
      return loadData();
    }).catch(function (error) {
      toast('Saqlashda xatolik: ' + error.message, 'error');
    }).then(function () { btn.disabled = false; });
  }

  function removeTx(id) {
    if (!window.confirm('Bu yozuvni o‘chirishga ishonchingiz komilmi?')) return;
    var next = transactions.filter(function (item) { return item.id !== id; });
    saveCloud(next).then(function () {
      toast('Yozuv o‘chirildi.', 'success');
      return loadData();
    }).catch(function (error) {
      toast('O‘chirishda xatolik: ' + error.message, 'error');
    });
  }

  function startEdit(id) {
    var tx = transactions.find(function (item) { return item.id === id; });
    if (!tx) return;

    editingId = id;
    $('amount').value = tx.a;
    $('txDate').value = tx.d;
    $('kind').value = tx.k;
    $('category').value = tx.c;
    $('note').value = tx.n || '';
    $('qty').value = tx.q > 0 ? tx.q : '';
    $('formTitle').textContent = 'Yozuvni tahrirlash';
    $('submitBtn').textContent = 'Saqlash';
    $('cancelEditBtn').classList.remove('hidden');
    $('formCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function resetForm() {
    editingId = null;
    $('txForm').reset();
    $('txDate').value = today();
    $('kind').value = 'given';
    $('category').value = 'boshqa';
    $('formTitle').textContent = 'Yangi yozuv qo‘shish';
    $('submitBtn').textContent = 'Qo‘shish';
    $('submitBtn').disabled = false;
    $('cancelEditBtn').classList.add('hidden');
  }

  /* ------------------ filtrlar ------------------ */

  function readFilters() {
    filters.from = $('filterFrom').value;
    filters.to = $('filterTo').value;
    filters.kind = $('filterKind').value;
    filters.category = $('filterCategory').value;
    filters.q = $('filterSearch').value.trim().toLowerCase();
    render();
  }

  function resetFilters() {
    $('filterFrom').value = '';
    $('filterTo').value = '';
    $('filterKind').value = 'all';
    $('filterCategory').value = 'all';
    $('filterSearch').value = '';
    filters = { from: '', to: '', kind: 'all', category: 'all', q: '' };
    render();
  }

  function filtered() {
    return transactions.filter(function (tx) {
      var value = signed(tx);
      if (filters.kind === 'received' && value <= 0) return false;
      if (filters.kind === 'given' && value >= 0) return false;
      if (filters.category !== 'all' && tx.c !== filters.category) return false;
      if (filters.from && tx.d < filters.from) return false;
      if (filters.to && tx.d > filters.to) return false;
      if (filters.q && String(tx.n + ' ' + tx.c).toLowerCase().indexOf(filters.q) === -1) return false;
      return true;
    });
  }

  /* ------------------ hisoblash ------------------ */

  function totals(rows) {
    var given = 0;
    var received = 0;
    rows.forEach(function (tx) {
      var value = signed(tx);
      if (value >= 0) received += value;
      else given += -value;
    });
    return { given: given, received: received, net: received - given };
  }

  function renderStats(rows) {
    var t = totals(rows);
    $('statGiven').textContent = money(t.given) + ' so‘m';
    $('statReceived').textContent = money(t.received) + ' so‘m';

    var netEl = $('statNet');
    var positive = t.net > 0.004;
    var negative = t.net < -0.004;
    netEl.textContent = (positive ? '+' : negative ? '−' : '') + money(t.net) + ' so‘m';
    netEl.className = 'stat-value' + (positive ? ' pos' : negative ? ' neg' : '');
    $('statNetLabel').textContent = positive ? 'Foyda' : negative ? 'Ziyon' : 'Teng';
  }

  function renderTable(rows) {
    var tbody = $('txBody');
    tbody.innerHTML = '';
    $('recordCount').textContent = rows.length + ' ta yozuv';

    if (!rows.length) {
      var emptyRow = document.createElement('tr');
      var emptyCell = cell('Bu filtr bo‘yicha yozuv yo‘q.', 'empty-cell');
      emptyCell.colSpan = 7;
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
      return;
    }

    rows.forEach(function (tx) {
      var value = signed(tx);
      var tr = document.createElement('tr');
      tr.appendChild(cell(fmtDate(tx.d), '', 'Sana'));
      tr.appendChild(cell(tx.k === 'given' ? 'Berdi' : 'Oldi', '', 'Harakat'));
      tr.appendChild(cell(cap(tx.c), '', 'Kategoriya'));
      tr.appendChild(cell(tx.q > 0 ? nf.format(tx.q) + ' dona' : '—', 'right', 'Soni'));
      tr.appendChild(cell(tx.n || '—', 'note-cell', 'Izoh'));
      tr.appendChild(cell((value >= 0 ? '+' : '−') + money(value) + ' so‘m', 'right ' + (value >= 0 ? 'pos' : 'neg'), 'Siz uchun'));

      var actionTd = document.createElement('td');
      actionTd.className = 'right actions-cell';
      actionTd.appendChild(actionButton('Tahrirla', 'btn ghost sm', 'edit', tx.id));
      actionTd.appendChild(actionButton('O‘chir', 'btn danger sm', 'delete', tx.id));
      tr.appendChild(actionTd);
      tbody.appendChild(tr);
    });
  }

  /* ------------------ hisobot ------------------ */

  function monthlySummary(rows) {
    var map = new Map();
    rows.forEach(function (tx) {
      var key = String(tx.d || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(key)) return;
      var item = map.get(key) || { key: key, incoming: 0, outgoing: 0 };
      var value = signed(tx);
      if (value >= 0) item.incoming += value;
      else item.outgoing += -value;
      map.set(key, item);
    });
    return Array.from(map.values()).sort(function (a, b) { return a.key.localeCompare(b.key); });
  }

  function renderSummaryTable(summary) {
    var tbody = $('summaryBody');
    tbody.innerHTML = '';
    if (!summary.length) {
      var emptyRow = document.createElement('tr');
      var emptyCell = cell('Ma’lumot yo‘q.', 'empty-cell');
      emptyCell.colSpan = 5;
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
      return;
    }

    summary.forEach(function (item) {
      var net = item.incoming - item.outgoing;
      var tr = document.createElement('tr');
      tr.appendChild(cell(fmtMonth(item.key), '', 'Oy'));
      tr.appendChild(cell(money(item.incoming) + ' so‘m', 'right pos', 'Kirim'));
      tr.appendChild(cell(money(item.outgoing) + ' so‘m', 'right neg', 'Chiqim'));
      tr.appendChild(cell((net >= 0 ? '+' : '−') + money(net) + ' so‘m', 'right ' + (net >= 0 ? 'pos' : 'neg'), 'Sof'));
      tr.appendChild(cell(net > 0 ? 'Foyda' : net < 0 ? 'Ziyon' : 'Teng', '', 'Holat'));
      tbody.appendChild(tr);
    });
  }

  function renderProfitChart(summary) {
    var box = $('profitChartBox');
    var emptyEl = $('profitEmpty');
    var hasData = summary.length > 0 && typeof window.Chart === 'function';

    if (profitChart) { profitChart.destroy(); profitChart = null; }
    box.classList.toggle('hidden', !hasData);
    emptyEl.classList.toggle('hidden', hasData);
    emptyEl.textContent = summary.length
      ? 'Diagramma yuklanmadi.'
      : 'Diagramma uchun yozuv qo‘shing.';
    if (!hasData) return;

    var values = summary.map(function (item) {
      return Math.round((item.incoming - item.outgoing) * 100) / 100;
    });

    profitChart = new window.Chart($('profitChart').getContext('2d'), {
      type: 'bar',
      data: {
        labels: summary.map(function (item) { return fmtMonth(item.key); }),
        datasets: [{
          label: 'Sof natija',
          data: values,
          backgroundColor: values.map(function (value) {
            return value >= 0 ? '#16a34a' : '#ef4444';
          }),
          borderRadius: 6,
          maxBarThickness: 34
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                var value = ctx.parsed.y;
                return (value >= 0 ? 'Foyda: +' : 'Zarar: −') + nf.format(Math.abs(value)) + ' so‘m';
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: { ticks: { callback: function (value) { return nf.format(value); } } }
        }
      }
    });
  }

  function renderReports(rows) {
    $('reportPeriod').textContent = (filters.from || filters.to)
      ? (filters.from || 'boshidan') + ' — ' + (filters.to || 'hozirgacha')
      : 'Barcha yozuvlar';

    var summary = monthlySummary(rows);
    renderSummaryTable(summary);
    renderProfitChart(summary);
  }

  function render() {
    var rows = filtered();
    renderStats(rows);
    renderTable(rows);
    renderReports(rows);
  }

  init();
})();
