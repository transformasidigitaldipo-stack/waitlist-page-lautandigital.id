/**
 * Waitlist Admin Panel — JavaScript
 * Created by: lautandigital.id
 * Website: https://lautandigital.id
 */

'use strict';

/* =============================================
   1. MOCK DATA GENERATOR
   ============================================= */

const FIRST_NAMES = [
  'Andi','Budi','Sari','Dewi','Rizki','Hendra','Maya','Rina','Fahmi','Dian',
  'Yusuf','Nadia','Bayu','Putri','Kevin','Laila','Reza','Indah','Arif','Sinta',
  'Gunawan','Tiara','Doni','Ayu','Faisal','Ratna','Agus','Fitri','Ahmad','Citra',
  'Wahyu','Susi','Hendri','Anisa','Eko','Melani','Radit','Wulan','Teguh','Salma',
  'Bambang','Nurul','Iwan','Elisa','Ferdi','Kartika','Hadi','Lestari','Beny','Diana',
];

const LAST_NAMES = [
  'Pratama','Santoso','Wijaya','Kusuma','Susanto','Hidayat','Rahayu','Setiawan',
  'Nugroho','Wibowo','Saputra','Putra','Kurniawan','Sari','Handayani','Utama',
  'Permata','Lestari','Hasanah','Firmansyah',
];

const SOURCES  = ['Organik','Social Media','Referral','Email'];
const STATUSES = ['waiting','waiting','waiting','approved','invited'];

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function generateEntry(index) {
  const first  = rand(FIRST_NAMES);
  const last   = rand(LAST_NAMES);
  const name   = first + ' ' + last;
  const email  = (first + '.' + last).toLowerCase().replace(/\s/g,'') + randInt(1, 99) + '@' + rand(['gmail.com','yahoo.com','outlook.com','icloud.com']);
  const source = rand(SOURCES);
  const status = rand(STATUSES);
  const daysAgo = randInt(0, 90);
  const date = new Date(Date.now() - daysAgo * 86400000 - randInt(0, 86400000));

  return { id: index + 1, name, email, source, status, date, position: index + 1 };
}

const ALL_ENTRIES = Array.from({ length: 2847 }, (_, i) => generateEntry(i));


/* =============================================
   2. APP STATE
   ============================================= */

const state = {
  currentPage: 'dashboard',
  wl: {
    page:    1,
    perPage: 20,
    search:  '',
    status:  '',
    source:  '',
    sortBy:  'position',
    sortDir: 'asc',
    selected: new Set(),
  },
  chartRange: 14,
};


/* =============================================
   3. NAVIGATION
   ============================================= */

function initNav() {
  document.querySelectorAll('[data-page]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      navigateTo(el.dataset.page);
    });
  });
}

function navigateTo(page) {
  /* Hide all pages */
  document.querySelectorAll('.page').forEach(function (p) {
    p.classList.remove('active');
    p.hidden = true;
  });

  /* Show target */
  const target = document.getElementById('page-' + page);
  if (!target) return;
  target.classList.add('active');
  target.hidden = false;

  /* Update sidebar active link */
  document.querySelectorAll('.sidebar__link').forEach(function (l) {
    l.classList.remove('sidebar__link--active');
    l.removeAttribute('aria-current');
  });

  const activeLink = document.querySelector('.sidebar__link[data-page="' + page + '"]');
  if (activeLink) {
    activeLink.classList.add('sidebar__link--active');
    activeLink.setAttribute('aria-current', 'page');
  }

  /* Update breadcrumb */
  const labels = {
    dashboard: 'Dashboard',
    waitlist:  'Waitlist',
    analytics: 'Analitik',
    broadcast: 'Broadcast',
    settings:  'Pengaturan',
  };

  const titleEl = document.getElementById('js-page-title');
  if (titleEl) titleEl.textContent = labels[page] || page;

  state.currentPage = page;

  /* Init page-specific content */
  if (page === 'waitlist') renderWaitlistTable();

  closeSidebar();
}


/* =============================================
   4. SIDEBAR TOGGLE (mobile)
   ============================================= */

function initSidebar() {
  const sidebar   = document.getElementById('js-sidebar');
  const overlay   = document.getElementById('js-sidebar-overlay');
  const menuBtn   = document.getElementById('js-menu-btn');
  const closeBtn  = document.getElementById('js-sidebar-close');

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      sidebar.classList.add('open');
      overlay.classList.remove('hidden');
      menuBtn.setAttribute('aria-expanded', 'true');
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeSidebar);
  }

  if (overlay) {
    overlay.addEventListener('click', closeSidebar);
  }
}

function closeSidebar() {
  const sidebar  = document.getElementById('js-sidebar');
  const overlay  = document.getElementById('js-sidebar-overlay');
  const menuBtn  = document.getElementById('js-menu-btn');
  if (sidebar)  sidebar.classList.remove('open');
  if (overlay)  overlay.classList.add('hidden');
  if (menuBtn)  menuBtn.setAttribute('aria-expanded', 'false');
}


/* =============================================
   5. GLOBAL SEARCH
   ============================================= */

function initGlobalSearch() {
  const input = document.getElementById('js-global-search');
  if (!input) return;

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && input.value.trim()) {
      navigateTo('waitlist');
      const wlSearch = document.getElementById('js-wl-search');
      if (wlSearch) {
        wlSearch.value = input.value;
        state.wl.search  = input.value.trim().toLowerCase();
        state.wl.page    = 1;
        renderWaitlistTable();
      }
      input.value = '';
    }
  });
}


/* =============================================
   6. DASHBOARD — RECENT TABLE
   ============================================= */

function renderRecentTable() {
  const tbody = document.getElementById('js-recent-tbody');
  if (!tbody) return;

  const recent = ALL_ENTRIES.slice(0, 8);
  tbody.innerHTML = recent.map(function (e) {
    return rowHTML(e);
  }).join('');

  tbody.querySelectorAll('.btn-row-action').forEach(function (btn) {
    btn.addEventListener('click', function () { openModal(+btn.dataset.id); });
  });
}


/* =============================================
   7. WAITLIST TABLE
   ============================================= */

function getFilteredEntries() {
  const s = state.wl;
  let list = ALL_ENTRIES;

  if (s.search) {
    const q = s.search;
    list = list.filter(function (e) {
      return e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q);
    });
  }

  if (s.status) {
    list = list.filter(function (e) { return e.status === s.status; });
  }

  if (s.source) {
    list = list.filter(function (e) { return e.source === s.source; });
  }

  list = list.slice().sort(function (a, b) {
    let av = a[s.sortBy];
    let bv = b[s.sortBy];
    if (s.sortBy === 'date') { av = av.getTime(); bv = bv.getTime(); }
    if (typeof av === 'string') av = av.toLowerCase();
    if (typeof bv === 'string') bv = bv.toLowerCase();
    if (av < bv) return s.sortDir === 'asc' ? -1 : 1;
    if (av > bv) return s.sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  return list;
}

function renderWaitlistTable() {
  const s       = state.wl;
  const list    = getFilteredEntries();
  const total   = list.length;
  const start   = (s.page - 1) * s.perPage;
  const slice   = list.slice(start, start + s.perPage);

  const tbody   = document.getElementById('js-wl-tbody');
  if (!tbody) return;

  tbody.innerHTML = slice.map(function (e) {
    const checked = s.selected.has(e.id) ? 'checked' : '';
    return '<tr class="' + (s.selected.has(e.id) ? 'selected' : '') + '">' +
      '<td><input type="checkbox" class="row-check" data-id="' + e.id + '" ' + checked + ' aria-label="Pilih ' + escHtml(e.name) + '" /></td>' +
      rowHTML(e) +
    '</tr>';
  }).join('').replace(/<tr>/g, '');

  /* row checkbox events */
  tbody.querySelectorAll('.row-check').forEach(function (cb) {
    cb.addEventListener('change', function () {
      const id = +cb.dataset.id;
      if (cb.checked) { s.selected.add(id); }
      else { s.selected.delete(id); }
      updateBulkBtn();
      updateCheckAll();
    });
  });

  tbody.querySelectorAll('.btn-row-action').forEach(function (btn) {
    btn.addEventListener('click', function () { openModal(+btn.dataset.id); });
  });

  /* Count label */
  const lbl = document.getElementById('js-wl-count-label');
  if (lbl) lbl.textContent = 'Menampilkan ' + formatNum(total) + ' pendaftar';

  renderPagination(total);
}

function rowHTML(e) {
  const initials = e.name.split(' ').slice(0,2).map(function(w){ return w[0]; }).join('');
  const avatarUrl = 'https://i.pravatar.cc/28?u=' + e.id;
  return '' +
    '<td class="td-position">' + e.position + '</td>' +
    '<td><span class="td-name">' +
      '<img src="' + avatarUrl + '" alt="" class="td-avatar" width="28" height="28" loading="lazy" />' +
      escHtml(e.name) +
    '</span></td>' +
    '<td>' + escHtml(e.email) + '</td>' +
    '<td><span class="chip-source">' + escHtml(e.source) + '</span></td>' +
    '<td>' + formatDate(e.date) + '</td>' +
    '<td>' + statusBadge(e.status) + '</td>' +
    '<td><button class="btn-row-action" data-id="' + e.id + '" aria-label="Detail ' + escHtml(e.name) + '">&#8942;</button></td>';
}

function statusBadge(s) {
  const labels = { waiting: 'Menunggu', approved: 'Disetujui', invited: 'Diundang' };
  return '<span class="badge-status badge-status--' + s + '">' + (labels[s] || s) + '</span>';
}


/* =============================================
   8. SORTING
   ============================================= */

function initSorting() {
  document.querySelectorAll('th.sortable').forEach(function (th) {
    th.addEventListener('click', function () {
      const col = th.dataset.sort;
      if (state.wl.sortBy === col) {
        state.wl.sortDir = state.wl.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.wl.sortBy  = col;
        state.wl.sortDir = 'asc';
      }
      state.wl.page = 1;

      document.querySelectorAll('th.sortable').forEach(function (t) { t.classList.remove('sorted'); });
      th.classList.add('sorted');
      const icon = th.querySelector('.sort-icon');
      if (icon) icon.textContent = state.wl.sortDir === 'asc' ? '↑' : '↓';

      renderWaitlistTable();
    });

    th.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); th.click(); }
    });
  });
}


/* =============================================
   9. FILTERS
   ============================================= */

function initFilters() {
  const searchEl = document.getElementById('js-wl-search');
  const statusEl = document.getElementById('js-filter-status');
  const sourceEl = document.getElementById('js-filter-source');
  const resetEl  = document.getElementById('js-filter-reset');

  if (searchEl) {
    let timer;
    searchEl.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.wl.search = searchEl.value.trim().toLowerCase();
        state.wl.page   = 1;
        renderWaitlistTable();
      }, 280);
    });
  }

  if (statusEl) {
    statusEl.addEventListener('change', function () {
      state.wl.status = statusEl.value;
      state.wl.page   = 1;
      renderWaitlistTable();
    });
  }

  if (sourceEl) {
    sourceEl.addEventListener('change', function () {
      state.wl.source = sourceEl.value;
      state.wl.page   = 1;
      renderWaitlistTable();
    });
  }

  if (resetEl) {
    resetEl.addEventListener('click', function () {
      state.wl.search = '';
      state.wl.status = '';
      state.wl.source = '';
      state.wl.page   = 1;
      if (searchEl) searchEl.value = '';
      if (statusEl) statusEl.value = '';
      if (sourceEl) sourceEl.value = '';
      renderWaitlistTable();
    });
  }

  const perPageEl = document.getElementById('js-per-page');
  if (perPageEl) {
    perPageEl.addEventListener('change', function () {
      state.wl.perPage = +perPageEl.value;
      state.wl.page    = 1;
      renderWaitlistTable();
    });
  }
}


/* =============================================
   10. PAGINATION
   ============================================= */

function renderPagination(total) {
  const s         = state.wl;
  const totalPages = Math.ceil(total / s.perPage);
  const start     = (s.page - 1) * s.perPage + 1;
  const end       = Math.min(s.page * s.perPage, total);

  const infoEl    = document.getElementById('js-page-info');
  const pagesEl   = document.getElementById('js-page-numbers');
  const prevBtn   = document.getElementById('js-prev');
  const nextBtn   = document.getElementById('js-next');

  if (infoEl) infoEl.textContent = 'Menampilkan ' + formatNum(start) + '–' + formatNum(end) + ' dari ' + formatNum(total);

  if (prevBtn) { prevBtn.disabled = s.page <= 1; }
  if (nextBtn) { nextBtn.disabled = s.page >= totalPages; }

  if (!pagesEl) return;

  /* Show max 5 page buttons */
  const range = pageRange(s.page, totalPages);
  pagesEl.innerHTML = range.map(function (p) {
    if (p === '…') return '<span class="pagination__page" style="cursor:default;">…</span>';
    return '<button role="listitem" class="pagination__page' + (p === s.page ? ' active' : '') + '" data-p="' + p + '" aria-current="' + (p === s.page ? 'page' : 'false') + '">' + p + '</button>';
  }).join('');

  pagesEl.querySelectorAll('button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.wl.page = +btn.dataset.p;
      renderWaitlistTable();
    });
  });
}

function pageRange(cur, total) {
  if (total <= 7) return Array.from({ length: total }, function (_, i) { return i + 1; });
  const pages = [];
  pages.push(1);
  if (cur > 3) pages.push('…');
  for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
  if (cur < total - 2) pages.push('…');
  pages.push(total);
  return pages;
}

function initPaginationBtns() {
  const prevBtn = document.getElementById('js-prev');
  const nextBtn = document.getElementById('js-next');

  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      if (state.wl.page > 1) { state.wl.page--; renderWaitlistTable(); }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      const total = getFilteredEntries().length;
      const max   = Math.ceil(total / state.wl.perPage);
      if (state.wl.page < max) { state.wl.page++; renderWaitlistTable(); }
    });
  }
}


/* =============================================
   11. BULK SELECT
   ============================================= */

function initBulkSelect() {
  const checkAll = document.getElementById('js-check-all');
  const bulkDel  = document.getElementById('js-bulk-delete');

  if (checkAll) {
    checkAll.addEventListener('change', function () {
      const list  = getFilteredEntries();
      const s     = state.wl;
      const start = (s.page - 1) * s.perPage;
      const slice = list.slice(start, start + s.perPage);

      slice.forEach(function (e) {
        if (checkAll.checked) { s.selected.add(e.id); }
        else                  { s.selected.delete(e.id); }
      });

      renderWaitlistTable();
    });
  }

  if (bulkDel) {
    bulkDel.addEventListener('click', function () {
      const count = state.wl.selected.size;
      if (!count) return;
      showToast('Menghapus ' + count + ' entri...', 'info');
      state.wl.selected.clear();
      updateBulkBtn();
      updateCheckAll();
      renderWaitlistTable();
    });
  }
}

function updateBulkBtn() {
  const btn = document.getElementById('js-bulk-delete');
  if (!btn) return;
  const has = state.wl.selected.size > 0;
  btn.disabled     = !has;
  btn.setAttribute('aria-disabled', String(!has));
  if (has) {
    btn.textContent = 'Hapus (' + state.wl.selected.size + ')';
    btn.classList.add('btn--danger');
    btn.classList.remove('btn--outline');
  } else {
    btn.textContent = 'Hapus Terpilih';
    btn.classList.remove('btn--danger');
    btn.classList.add('btn--outline');
  }
}

function updateCheckAll() {
  const checkAll = document.getElementById('js-check-all');
  if (!checkAll) return;
  const list  = getFilteredEntries();
  const s     = state.wl;
  const start = (s.page - 1) * s.perPage;
  const slice = list.slice(start, start + s.perPage);
  const allChecked = slice.length > 0 && slice.every(function (e) { return s.selected.has(e.id); });
  checkAll.checked       = allChecked;
  checkAll.indeterminate = !allChecked && slice.some(function (e) { return s.selected.has(e.id); });
}


/* =============================================
   12. MODAL
   ============================================= */

function openModal(id) {
  const entry = ALL_ENTRIES.find(function (e) { return e.id === id; });
  if (!entry) return;

  const modal    = document.getElementById('js-modal');
  const bodyEl   = document.getElementById('js-modal-body');
  const approveBtn = document.getElementById('js-modal-approve');
  const deleteBtn  = document.getElementById('js-modal-delete');

  bodyEl.innerHTML =
    '<div class="modal-avatar-row">' +
      '<img src="https://i.pravatar.cc/56?u=' + entry.id + '" alt="" class="modal-avatar" width="56" height="56" />' +
      '<div>' +
        '<p class="modal-name">' + escHtml(entry.name) + '</p>' +
        '<p class="modal-email">' + escHtml(entry.email) + '</p>' +
      '</div>' +
    '</div>' +
    '<div class="detail-grid">' +
      detail('Posisi Waitlist', '#' + entry.position) +
      detail('Status', statusBadge(entry.status)) +
      detail('Sumber', '<span class="chip-source">' + escHtml(entry.source) + '</span>') +
      detail('Tanggal Daftar', formatDate(entry.date)) +
      detail('ID', '#' + String(entry.id).padStart(6,'0')) +
      detail('Waktu', formatTime(entry.date)) +
    '</div>';

  if (approveBtn) {
    approveBtn.onclick = function () {
      entry.status = 'invited';
      showToast(entry.name + ' telah diundang!', 'success');
      closeModal();
      if (state.currentPage === 'waitlist') renderWaitlistTable();
    };
  }

  if (deleteBtn) {
    deleteBtn.onclick = function () {
      showToast(entry.name + ' dihapus dari waitlist.', 'info');
      closeModal();
    };
  }

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function detail(label, value) {
  return '<div class="detail-row"><span class="detail-row__label">' + label + '</span><span class="detail-row__value">' + value + '</span></div>';
}

function closeModal() {
  const modal = document.getElementById('js-modal');
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

function initModal() {
  const closeBtn  = document.getElementById('js-modal-close');
  const closeBtn2 = document.getElementById('js-modal-close-2');
  const backdrop  = document.getElementById('js-modal');

  [closeBtn, closeBtn2].forEach(function (btn) {
    if (btn) btn.addEventListener('click', closeModal);
  });

  if (backdrop) {
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });
}


/* =============================================
   13. BAR CHART (Canvas, no library)
   ============================================= */

function drawChart(range) {
  const canvas = document.getElementById('js-chart');
  if (!canvas || !canvas.getContext) return;

  const dpr = window.devicePixelRatio || 1;
  const W   = canvas.parentElement.offsetWidth;
  const H   = 220;

  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  /* Generate mock daily data */
  const today = new Date();
  const data = [];
  for (let i = range - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const count = ALL_ENTRIES.filter(function (e) {
      return e.date.toDateString() === d.toDateString();
    }).length;
    data.push({ date: d, count: count || randInt(10, 60) });
  }

  const maxVal = Math.max.apply(null, data.map(function(d){ return d.count; }));
  const pad    = { top: 20, right: 16, bottom: 40, left: 40 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const barW   = Math.max(4, (chartW / data.length) * 0.55);
  const gap    = chartW / data.length;

  /* Grid lines */
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth   = 1;
  const gridLines = 4;
  for (let i = 0; i <= gridLines; i++) {
    const y = pad.top + (chartH / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + chartW, y);
    ctx.stroke();

    /* Y-axis labels */
    ctx.fillStyle = 'rgba(90,88,120,0.7)';
    ctx.font      = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    const lv = Math.round(maxVal - (maxVal / gridLines) * i);
    ctx.fillText(lv, pad.left - 6, y + 4);
  }

  /* Bars */
  data.forEach(function (d, i) {
    const barH  = maxVal > 0 ? (d.count / maxVal) * chartH : 0;
    const x     = pad.left + gap * i + (gap - barW) / 2;
    const y     = pad.top + chartH - barH;

    /* Gradient */
    const grad = ctx.createLinearGradient(0, y, 0, y + barH);
    grad.addColorStop(0, 'rgba(124,106,255,0.9)');
    grad.addColorStop(1, 'rgba(124,106,255,0.2)');

    ctx.fillStyle     = grad;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, barW, barH, [3, 3, 0, 0]);
    } else {
      ctx.rect(x, y, barW, barH);
    }
    ctx.fill();

    /* X-axis label */
    if (range <= 14 || i % Math.ceil(range / 10) === 0) {
      ctx.fillStyle = 'rgba(90,88,120,0.6)';
      ctx.font      = '9px Inter, sans-serif';
      ctx.textAlign = 'center';
      const lbl = (d.date.getMonth() + 1) + '/' + d.date.getDate();
      ctx.fillText(lbl, x + barW / 2, pad.top + chartH + 14);
    }
  });
}

function initChart() {
  drawChart(state.chartRange);

  document.querySelectorAll('.card__tab[data-range]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.card__tab[data-range]').forEach(function (b) {
        b.classList.remove('card__tab--active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('card__tab--active');
      btn.setAttribute('aria-selected', 'true');
      state.chartRange = +btn.dataset.range;
      drawChart(state.chartRange);
    });
  });

  window.addEventListener('resize', function () { drawChart(state.chartRange); });
}


/* =============================================
   14. EXPORT CSV
   ============================================= */

function exportCSV() {
  const list = getFilteredEntries();
  const header = ['#','Nama','Email','Sumber','Status','Tanggal Daftar'];
  const rows = list.map(function (e) {
    return [
      e.position,
      '"' + e.name + '"',
      e.email,
      e.source,
      e.status,
      e.date.toLocaleDateString('id-ID'),
    ].join(',');
  });

  const csv  = [header.join(',')].concat(rows).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'waitlist-' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast('CSV berhasil diunduh!', 'success');
}

function initExport() {
  ['js-export-btn','js-export-btn-2'].forEach(function (id) {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', exportCSV);
  });
}


/* =============================================
   15. BROADCAST FORM
   ============================================= */

function initBroadcast() {
  const sendBtn = document.getElementById('js-send-broadcast');
  if (!sendBtn) return;

  sendBtn.addEventListener('click', function () {
    const subject = document.getElementById('bc-subject');
    const body    = document.getElementById('bc-body');

    if (!subject || !subject.value.trim()) {
      showToast('Subjek email tidak boleh kosong.', 'error');
      return;
    }

    if (!body || !body.value.trim()) {
      showToast('Isi email tidak boleh kosong.', 'error');
      return;
    }

    sendBtn.disabled = true;
    sendBtn.textContent = 'Mengirim...';

    setTimeout(function () {
      showToast('Email berhasil dikirim ke 2,847 pendaftar!', 'success');
      if (subject) subject.value = '';
      if (body) body.value = '';
      sendBtn.disabled = false;
      sendBtn.textContent = 'Kirim Sekarang';
    }, 1800);
  });
}


/* =============================================
   16. TOAST NOTIFICATIONS
   ============================================= */

function showToast(msg, type) {
  type = type || 'info';
  const container = document.getElementById('js-toast-container');
  if (!container) return;

  const icons = { success: '&#10003;', error: '&#10007;', info: '&#8505;' };
  const el    = document.createElement('div');
  el.className     = 'toast toast--' + type;
  el.innerHTML     = '<span class="toast__icon">' + icons[type] + '</span>' +
                     '<span class="toast__text">' + escHtml(msg) + '</span>';
  container.appendChild(el);

  setTimeout(function () {
    el.classList.add('hide');
    setTimeout(function () { el.remove(); }, 300);
  }, 3200);
}


/* =============================================
   17. VIEW ALL LINK (dashboard → waitlist)
   ============================================= */

function initViewAll() {
  const btn = document.getElementById('js-view-all');
  if (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      navigateTo('waitlist');
    });
  }
}


/* =============================================
   18. UTILITIES
   ============================================= */

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatNum(n) {
  return n.toLocaleString('id-ID');
}

function formatDate(d) {
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTime(d) {
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}


/* =============================================
   19. INIT
   ============================================= */

document.addEventListener('DOMContentLoaded', function () {
  initNav();
  initSidebar();
  initGlobalSearch();
  initModal();
  initSorting();
  initFilters();
  initPaginationBtns();
  initBulkSelect();
  initExport();
  initBroadcast();
  initViewAll();
  initChart();
  renderRecentTable();

  /* Make first page visible */
  navigateTo('dashboard');
});
