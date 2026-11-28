/* Pul hisobi — oddiy versiya: umumiy parol + bulut ombori */
(function () {
  'use strict';

  var CATEGORIES = ['ovqat', 'transport', 'uy-joy', 'xarid', 'pul berish', 'boshqa'];
  var cfg = window.APP_CONFIG || {};
  var BIN_URL = String(cfg.binUrl || '').trim();
  var BIN_KEY = String(cfg.binKey || '').trim();
  var PASSWORD = String(cfg.password || '');
  var NAMES = cfg.names || {};
  var CACHE_KEY = 'pul-hisobi-cache';
  var SESSION_KEY = 'pul-hisobi-auth';

  var $ = function (id) { return document.getElementById(id); };
  var nf = new Intl.NumberFormat('uz-UZ', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  var money = function (n) { return nf.format(Math.abs(Number(n) || 0)); };

  var currentUser = null;
  var transactions = [];
  var editingId = null;
  var monthlyChart = null;
  var categoryChart = null;
  var toastTimer = null;
  var welcomeTimer = null;
  var fx = { ctx: null, particles: [], raf: 0, timer: 0, lastBurst: 0, running: false };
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

  function authorName(w) {
    if (w === 'u') return NAMES.u || 'Qarimdosh';
    return NAMES.men || 'Men';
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

  /* Kirishdan keyin 5 soniya kutish banneri + salyud */
  function sizeFireworks() {
    var canvas = $('fireworksCanvas');
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    fx.ctx = canvas.getContext('2d');
    if (fx.ctx) fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fireworkBurst(x, y) {
    var colors = ['#ff3d81', '#ff8a00', '#ffe600', '#22c55e', '#06b6d4', '#7c3aed', '#ffffff'];
    var base = colors[Math.floor(Math.random() * colors.length)];
    for (var i = 0; i < 36; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 1 + Math.random() * 4;
      fx.particles.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        size: 1.5 + Math.random() * 2.5,
        color: Math.random() < 0.25 ? colors[Math.floor(Math.random() * colors.length)] : base
      });
    }
  }

  function animateFireworks(time) {
    if (!fx.running || !fx.ctx) return;
    var ctx = fx.ctx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (time - fx.lastBurst > 320) {
      fx.lastBurst = time;
      fireworkBurst(
        60 + Math.random() * (window.innerWidth - 120),
        40 + Math.random() * (window.innerHeight * 0.45)
      );
    }

    fx.particles = fx.particles.filter(function (p) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.99;
      p.life -= p.decay;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    fx.raf = requestAnimationFrame(animateFireworks);
  }

  function startFireworks() {
    if (!$('fireworksCanvas')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    sizeFireworks();
    fx.particles = [];
    fx.running = true;
    fx.lastBurst = 0;
    fireworkBurst(window.innerWidth / 2, Math.min(140, window.innerHeight * 0.25));
    fx.raf = requestAnimationFrame(animateFireworks);
  }

  function stopFireworks() {
    fx.running = false;
    if (fx.raf) cancelAnimationFrame(fx.raf);
    fx.raf = 0;
    fx.particles = [];
    if (fx.ctx) fx.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function showWelcome() {
    var banner = document.querySelector('.welcome-banner');
    if (!banner) return;
    clearTimeout(welcomeTimer);
    banner.classList.remove('welcome-done');
    startFireworks();
    welcomeTimer = setTimeout(function () {
      banner.classList.add('welcome-done');
      stopFireworks();
    }, 5000);
  }

  /* Har bir yozuv umumiy hisob nuqtai nazaridan: berdi = −, oldi = + */
  function signed(tx) {
    var amount = Number(tx.a) || 0;
    return tx.k === 'given' ? -amount : amount;
  }

  function cell(text, cls) {
    var td = document.createElement('td');
    if (cls) td.className = cls;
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
    return fetch(BIN_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Bin-Key': BIN_KEY },
      body: JSON.stringify({ app: 'pul-hisobi', items: items })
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
      w: item.w === 'u' ? 'u' : 'men'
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
    $('logoutBtn').addEventListener('click', logout);
    $('txForm').addEventListener('submit', saveTx);
    $('cancelEditBtn').addEventListener('click', resetForm);
    $('resetFiltersBtn').addEventListener('click', resetFilters);

    ['filterFrom', 'filterTo', 'filterKind', 'filterCategory'].forEach(function (id) {
      $(id).addEventListener('change', readFilters);
    });
    $('filterSearch').addEventListener('input', readFilters);
    window.addEventListener('resize', function () { if (fx.running) sizeFireworks(); });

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

    if (!configured()) {
      $('authError').textContent = 'Sozlamalar to‘liq emas: config.js ni tekshiring.';
      $('loginBtn').disabled = true;
      return;
    }

    if (sessionStorage.getItem(SESSION_KEY) === '1') enterApp();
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
      if ($('loginPassword').value === PASSWORD) {
        $('loginPassword').value = '';
        sessionStorage.setItem(SESSION_KEY, '1');
        enterApp();
      } else {
        $('authError').textContent = 'Parol noto‘g‘ri.';
      }
    }, 150);
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    clearTimeout(welcomeTimer);
    stopFireworks();
    currentUser = null;
    transactions = [];
    destroyCharts();
    $('authView').classList.remove('hidden');
    $('appView').classList.add('hidden');
    resetForm();
  }

  function enterApp() {
    currentUser = { id: 'shared' };
    $('authView').classList.add('hidden');
    $('appView').classList.remove('hidden');
    $('userChip').textContent = 'Umumiy hisob';
    showWelcome();
    resetForm();
    loadData();
  }

  /* ------------------ ma'lumotlar ------------------ */

  function loadData() {
    setLoading(true);
    return loadCloud().then(function (data) {
      transactions = (data && Array.isArray(data.items) ? data.items : []).map(normalize);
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
      w: $('author').value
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
    $('author').value = tx.w;
    $('category').value = tx.c;
    $('note').value = tx.n || '';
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
    $('author').value = 'men';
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
      if (filters.q && String(tx.n + ' ' + tx.c + ' ' + authorName(tx.w)).toLowerCase().indexOf(filters.q) === -1) return false;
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

    if (!positive && !negative) {
      $('statDebt').textContent = 'Hisob teng';
      $('statDebtNote').textContent = 'Kim kimga qarzdor emas';
    } else if (positive) {
      $('statDebt').textContent = 'Siz qarzdor';
      $('statDebtNote').textContent = 'Qarimdoshingizga ' + money(t.net) + ' so‘m to‘lashingiz kerak';
    } else {
      $('statDebt').textContent = 'U sizga qarzdor';
      $('statDebtNote').textContent = 'Qarimdoshingiz sizga ' + money(t.net) + ' so‘m to‘lashi kerak';
    }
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
      tr.appendChild(cell(fmtDate(tx.d)));
      tr.appendChild(cell(authorName(tx.w)));
      tr.appendChild(cell(tx.k === 'given' ? 'Berdi' : 'Oldi'));
      tr.appendChild(cell(cap(tx.c)));
      tr.appendChild(cell(tx.n || '—', 'note-cell'));
      tr.appendChild(cell((value >= 0 ? '+' : '−') + money(value) + ' so‘m', 'right ' + (value >= 0 ? 'pos' : 'neg')));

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
      tr.appendChild(cell(fmtMonth(item.key)));
      tr.appendChild(cell(money(item.incoming) + ' so‘m', 'right pos'));
      tr.appendChild(cell(money(item.outgoing) + ' so‘m', 'right neg'));
      tr.appendChild(cell((net >= 0 ? '+' : '−') + money(net) + ' so‘m', 'right ' + (net >= 0 ? 'pos' : 'neg')));
      tr.appendChild(cell(net > 0 ? 'Foyda' : net < 0 ? 'Ziyon' : 'Teng'));
      tbody.appendChild(tr);
    });
  }

  function destroyCharts() {
    if (monthlyChart) { monthlyChart.destroy(); monthlyChart = null; }
    if (categoryChart) { categoryChart.destroy(); categoryChart = null; }
  }

  function renderReports(rows) {
    $('reportPeriod').textContent = (filters.from || filters.to)
      ? (filters.from || 'boshidan') + ' — ' + (filters.to || 'hozirgacha')
      : 'Barcha yozuvlar';

    var summary = monthlySummary(rows);
    renderSummaryTable(summary);
    destroyCharts();

    var empty = rows.length === 0;
    $('chartsEmpty').classList.toggle('hidden', !empty);
    $('charts').classList.toggle('hidden', empty);
    if (empty || typeof window.Chart !== 'function') return;

    monthlyChart = new window.Chart($('monthlyChart').getContext('2d'), {
      type: 'bar',
      data: {
        labels: summary.map(function (m) { return fmtMonth(m.key); }),
        datasets: [
          {
            label: 'Oldim',
            data: summary.map(function (m) { return Math.round(m.incoming * 100) / 100; }),
            backgroundColor: '#16a34a',
            borderRadius: 6,
            maxBarThickness: 26
          },
          {
            label: 'Berdi',
            data: summary.map(function (m) { return Math.round(m.outgoing * 100) / 100; }),
            backgroundColor: '#ef4444',
            borderRadius: 6,
            maxBarThickness: 26
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12 } },
          tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ': ' + nf.format(ctx.parsed.y) + ' so‘m'; } } }
        },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { callback: function (value) { return nf.format(value); } } }
        }
      }
    });

    var byCategory = new Map();
    rows.forEach(function (tx) {
      var value = signed(tx);
      if (value < 0) byCategory.set(tx.c, (byCategory.get(tx.c) || 0) + (-value));
    });
    var entries = Array.from(byCategory.entries()).sort(function (a, b) { return b[1] - a[1]; });
    if (!entries.length) entries = [['Chiqim yo‘q', 1]];

    categoryChart = new window.Chart($('categoryChart').getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: entries.map(function (entry) { return cap(entry[0]); }),
        datasets: [{
          data: entries.map(function (entry) { return Math.round(entry[1] * 100) / 100; }),
          backgroundColor: entries.length === 1 && entries[0][0] === 'Chiqim yo‘q'
            ? ['#e2e8f0']
            : ['#2563eb', '#7c3aed', '#f59e0b', '#10b981', '#ef4444', '#64748b'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12 } },
          tooltip: { callbacks: { label: function (ctx) { return ctx.label + ': ' + nf.format(ctx.parsed) + ' so‘m'; } } }
        }
      }
    });
  }

  function render() {
    var rows = filtered();
    renderStats(rows);
    renderTable(rows);
    renderReports(rows);
  }

  init();
})();
