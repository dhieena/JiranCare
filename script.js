/*
 * Aduan Rukun Tetangga — Prototaip D01
 * Klien tanpa rangka kerja. Tiada kredential dalam fail ini.
 * Kunci AJK ditaip oleh pengguna dan disimpan dalam memori tab sahaja.
 */

(function () {
  'use strict';

  var CONFIG = {
    SUBMIT_URL: 'https://n8n.demoappchat.com/webhook/smart-community-complaint-d01',
    STATUS_URL: 'https://n8n.demoappchat.com/webhook/smart-community-status-d01',
    ADMIN_LIST_URL: 'https://n8n.demoappchat.com/webhook/smart-community-admin-list-d01',
    ADMIN_UPDATE_URL: 'https://n8n.demoappchat.com/webhook/smart-community-admin-update-d01',
    TIMEOUT_MS: 30000
  };

  var REF_PATTERN = /^RT-D01-[0-9]{8}-[A-Z0-9]{8}$/;
  var PIC_OPTIONS = ['', 'AJK Kebersihan', 'AJK Infrastruktur', 'AJK Keselamatan', 'AJK Komuniti'];
  var STATUS_OPTIONS = ['Baharu', 'Dalam Tindakan', 'Selesai'];

  /* ---------- helpers ---------- */

  function byId(id) {
    return document.getElementById(id);
  }

  function formatDate(value) {
    if (!value) {
      return '—';
    }
    var parsed = new Date(value);
    if (isNaN(parsed.getTime())) {
      return String(value).slice(0, 10);
    }
    try {
      return parsed.toLocaleDateString('ms-MY', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (err) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  function statusClass(status) {
    if (status === 'Selesai') {
      return 'pill pill-done';
    }
    if (status === 'Dalam Tindakan') {
      return 'pill pill-progress';
    }
    return 'pill';
  }

  function parseJsonSafe(text) {
    try {
      return text ? JSON.parse(text) : null;
    } catch (err) {
      return null;
    }
  }

  function request(url, options) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () {
      controller.abort();
    }, CONFIG.TIMEOUT_MS);
    options = options || {};
    options.signal = controller.signal;

    return fetch(url, options)
      .then(function (response) {
        return response.text().then(function (text) {
          window.clearTimeout(timer);
          return { ok: response.ok, status: response.status, body: parseJsonSafe(text) };
        });
      })
      .catch(function (error) {
        window.clearTimeout(timer);
        if (error.name === 'AbortError') {
          var t = new Error('Permintaan melebihi 30 saat. Semak sambungan, kemudian cuba lagi.');
          t.kind = 'timeout';
          throw t;
        }
        var n = new Error('Tidak dapat menghubungi pelayan. Semak sambungan internet dan pastikan workflow aktif, kemudian cuba lagi.');
        n.kind = 'network';
        throw n;
      });
  }

  function postJson(url, payload, headers) {
    var merged = { 'Content-Type': 'application/json' };
    if (headers) {
      Object.keys(headers).forEach(function (k) {
        merged[k] = headers[k];
      });
    }
    return request(url, { method: 'POST', headers: merged, body: JSON.stringify(payload) });
  }

  function setMsg(el, message, isError) {
    if (!el) {
      return;
    }
    el.textContent = message || '';
    el.classList.toggle('is-error', Boolean(isError));
  }

  /* ---------- 1. Complaint form (existing behaviour) ---------- */

  var form = byId('aduan-form');
  var submitBtn = byId('submit-btn');
  var formStatus = byId('form-status');
  var resultCard = byId('result-card');
  var sending = false;

  var FIELDS = [
    { id: 'name', label: 'Nama', min: 2, max: 120 },
    { id: 'location', label: 'Lokasi', min: 3, max: 200 },
    { id: 'complaint', label: 'Aduan', min: 10, max: 2000 }
  ];

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

  function setFieldError(id, message) {
    var el = byId(id);
    var hint = byId(id + '-hint');
    if (!el || !hint) {
      return;
    }
    if (message) {
      el.setAttribute('aria-invalid', 'true');
      var err = byId(id + '-hint-error');
      if (!err) {
        err = document.createElement('p');
        err.id = id + '-hint-error';
        err.className = 'hint field-error';
        hint.insertAdjacentElement('afterend', err);
      }
      err.textContent = message;
    } else {
      el.removeAttribute('aria-invalid');
      var old = byId(id + '-hint-error');
      if (old) {
        old.remove();
      }
    }
  }

  function readForm() {
    var data = {};
    FIELDS.forEach(function (f) {
      var el = byId(f.id);
      data[f.id] = el ? el.value.trim() : '';
    });
    var emailEl = byId('email');
    var consentEl = byId('email_consent');
    data.email = emailEl ? emailEl.value.trim() : '';
    data.email_consent = consentEl && consentEl.checked ? 'ya' : 'tidak';
    return data;
  }

  function validateForm(data) {
    var problems = [];
    FIELDS.forEach(function (f) {
      if (data[f.id].length < f.min || data[f.id].length > f.max) {
        problems.push({ id: f.id, message: f.label + ' mesti antara ' + f.min + ' hingga ' + f.max + ' aksara.' });
      }
    });
    if (data.email.length > 0 && !EMAIL_PATTERN.test(data.email)) {
      problems.push({ id: 'email', message: 'Format e-mel tidak sah. Contoh: nama@contoh.com' });
    }
    if (data.email.length > 0 && data.email_consent !== 'ya') {
      problems.push({ id: 'email_consent', message: 'Tandakan persetujuan sebelum e-mel pengesahan boleh dihantar.' });
    }
    return problems;
  }

  function emailStatusText(status) {
    if (status === 'Diterima SMTP') {
      return 'Dihantar — diterima oleh pelayan SMTP';
    }
    if (status === 'Gagal') {
      return 'Gagal dihantar, tetapi aduan anda tetap tersimpan';
    }
    if (status === 'Dihadkan') {
      return 'Tidak dihantar kerana had kadar';
    }
    return 'Tiada e-mel diminta';
  }

  function showResult(payload) {
    byId('result-ref').textContent = payload.complaint_id || '—';
    byId('result-category').textContent = payload.category || 'Belum diklasifikasi';
    byId('result-priority').textContent = payload.priority || 'Belum ditentukan';
    byId('result-summary').textContent = payload.summary || 'Tiada ringkasan dijana.';
    byId('result-email').textContent = emailStatusText(payload.email_status);
    byId('result-status').textContent = payload.status || 'Baharu';
    resultCard.hidden = false;
    resultCard.focus();
  }

  if (form && submitBtn && formStatus) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) {
        return;
      }

      FIELDS.forEach(function (f) { setFieldError(f.id, ''); });
      resultCard.hidden = true;
      setMsg(formStatus, '', false);

      var data = readForm();
      var problems = validateForm(data);
      if (problems.length > 0) {
        problems.forEach(function (p) { setFieldError(p.id, p.message); });
        setMsg(formStatus, 'Sila betulkan ' + problems.length + ' medan sebelum menghantar.', true);
        byId(problems[0].id).focus();
        return;
      }

      sending = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menghantar…';
      setMsg(formStatus, 'Menghantar aduan…', false);

      postJson(CONFIG.SUBMIT_URL, data)
        .then(function (res) {
          if (!res.ok) {
            if (res.status === 400) {
              throw new Error('Aduan tidak diterima. ' + ((res.body && res.body.detail) || 'Medan tidak lengkap.'));
            }
            if (res.status === 429) {
              throw new Error('Terlalu banyak permintaan. Tunggu sebentar, kemudian cuba lagi.');
            }
            if (res.status >= 500) {
              throw new Error('Pelayan aduan menghadapi masalah. Aduan belum disimpan.');
            }
            throw new Error('Aduan gagal dihantar. Kod ralat ' + res.status + '.');
          }
          if (!res.body || !res.body.complaint_id) {
            throw new Error('Pelayan membalas tanpa rujukan aduan. Aduan tidak boleh dianggap berjaya.');
          }
          setMsg(formStatus, res.body.duplicate
            ? 'Aduan serupa baru dihantar. Rujukan sedia ada dipaparkan di bawah.'
            : 'Aduan diterima oleh pelayan.', false);
          showResult(res.body);
          form.reset();
        })
        .catch(function (error) {
          setMsg(formStatus, error.message, true);
        })
        .then(function () {
          sending = false;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Hantar aduan';
        });
    });

    FIELDS.forEach(function (f) {
      var el = byId(f.id);
      if (el) {
        el.addEventListener('input', function () {
          if (el.getAttribute('aria-invalid') === 'true') {
            setFieldError(f.id, '');
          }
        });
      }
    });

    [['email', 'input'], ['email_consent', 'change']].forEach(function (pair) {
      var el = byId(pair[0]);
      if (el) {
        el.addEventListener(pair[1], function () {
          if (el.getAttribute('aria-invalid') === 'true') {
            setFieldError(pair[0], '');
          }
        });
      }
    });
  }

  /* ---------- 2. Status lookup ---------- */

  var statusForm = byId('status-form');
  var statusBtn = byId('status-btn');
  var statusMsg = byId('status-msg');
  var statusResult = byId('status-result');
  var statusBusy = false;

  function renderStatus(payload) {
    byId('status-ref-value').textContent = payload.complaint_id || '—';
    byId('status-category-value').textContent = payload.category || 'Belum diklasifikasi';
    byId('status-date-value').textContent = formatDate(payload.submitted_at);
    var pill = byId('status-pill');
    pill.textContent = payload.status || 'Baharu';
    pill.className = statusClass(payload.status);
    statusResult.hidden = false;
  }

  if (statusForm && statusBtn && statusMsg) {
    statusForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (statusBusy) {
        return;
      }

      statusResult.hidden = true;
      setMsg(statusMsg, '', false);

      var ref = (byId('status-ref').value || '').trim().toUpperCase();
      if (!REF_PATTERN.test(ref)) {
        setMsg(statusMsg, 'Format rujukan tidak sah. Contoh yang betul: RT-D01-20261201-B4EULSWA.', true);
        byId('status-ref').focus();
        return;
      }

      statusBusy = true;
      statusBtn.disabled = true;
      statusBtn.textContent = 'Menyemak…';
      setMsg(statusMsg, 'Menyemak rujukan…', false);

      postJson(CONFIG.STATUS_URL, { ref: ref })
        .then(function (res) {
          if (res.ok && res.body && res.body.found) {
            setMsg(statusMsg, 'Aduan dijumpai.', false);
            renderStatus(res.body);
            return;
          }
          if (res.status === 404) {
            setMsg(statusMsg, 'Rujukan tidak ditemui. Semak semula nombor rujukan anda.', true);
            return;
          }
          if (res.status === 400) {
            setMsg(statusMsg, 'Format rujukan tidak diterima oleh pelayan.', true);
            return;
          }
          if (res.status === 429) {
            setMsg(statusMsg, 'Terlalu banyak permintaan. Tunggu sebentar, kemudian cuba lagi.', true);
            return;
          }
          setMsg(statusMsg, 'Semakan gagal. Kod ralat ' + res.status + '.', true);
        })
        .catch(function (error) {
          setMsg(statusMsg, error.message, true);
        })
        .then(function () {
          statusBusy = false;
          statusBtn.disabled = false;
          statusBtn.textContent = 'Semak status';
        });
    });
  }

  /* ---------- 3. Admin dashboard ---------- */

  var loginForm = byId('admin-login');
  var loginBtn = byId('admin-login-btn');
  var adminMsg = byId('admin-msg');
  var adminPanel = byId('admin-panel');
  var listEl = byId('complaint-list');
  var listMsg = byId('admin-list-msg');
  var emptyEl = byId('admin-empty');

  var admin = { key: '', rows: [], busy: false, loading: false };

  function isAuthProblem(status) {
    return status === 401 || status === 403;
  }

  function setPanel(open) {
    adminPanel.hidden = !open;
    loginForm.hidden = open;
    if (open) {
      byId('admin-key').value = '';
    }
  }

  function logout(message) {
    admin.key = '';
    admin.rows = [];
    listEl.textContent = '';
    catBars.textContent = '';
    setPanel(false);
    if (message) {
      setMsg(adminMsg, message, true);
    }
  }

  var catBars = byId('cat-bars');

  function renderStats(rows) {
    var counts = { total: rows.length, 'Baharu': 0, 'Dalam Tindakan': 0, 'Selesai': 0 };
    rows.forEach(function (row) {
      if (counts[row.status] !== undefined) {
        counts[row.status] += 1;
      }
    });
    byId('stat-total').textContent = String(counts.total);
    byId('stat-new').textContent = String(counts['Baharu']);
    byId('stat-progress').textContent = String(counts['Dalam Tindakan']);
    byId('stat-done').textContent = String(counts['Selesai']);
  }

  function renderCategories(rows) {
    var order = ['Sampah', 'Lampu Jalan', 'Longkang', 'Jalan Rosak', 'Keselamatan', 'Lain-lain'];
    var counts = {};
    order.forEach(function (c) { counts[c] = 0; });
    rows.forEach(function (row) {
      var key = row.category && counts[row.category] !== undefined ? row.category : 'Lain-lain';
      counts[key] += 1;
    });
    var max = 1;
    order.forEach(function (c) {
      if (counts[c] > max) {
        max = counts[c];
      }
    });

    catBars.textContent = '';
    order.forEach(function (c) {
      var wrap = document.createElement('div');
      wrap.className = 'cat-bar';

      var label = document.createElement('span');
      label.className = 'cat-bar-label';
      label.textContent = c;

      var track = document.createElement('span');
      track.className = 'cat-bar-track';
      var fill = document.createElement('span');
      fill.className = 'cat-bar-fill';
      fill.style.width = Math.round((counts[c] / max) * 100) + '%';
      track.appendChild(fill);

      var value = document.createElement('span');
      value.className = 'cat-bar-value';
      value.textContent = String(counts[c]);

      wrap.appendChild(label);
      wrap.appendChild(track);
      wrap.appendChild(value);
      catBars.appendChild(wrap);
    });
  }

  function currentFilters() {
    return {
      ref: (byId('filter-ref').value || '').trim().toUpperCase(),
      category: byId('filter-category').value,
      status: byId('filter-status').value,
      priority: byId('filter-priority').value
    };
  }

  function filteredRows() {
    var f = currentFilters();
    return admin.rows.filter(function (row) {
      if (f.ref && String(row.complaint_id || '').toUpperCase().indexOf(f.ref) === -1) {
        return false;
      }
      if (f.category && row.category !== f.category) {
        return false;
      }
      if (f.status && row.status !== f.status) {
        return false;
      }
      if (f.priority && row.priority !== f.priority) {
        return false;
      }
      return true;
    });
  }

  function buildSelect(options, selected, labelText) {
    var select = document.createElement('select');
    select.setAttribute('aria-label', labelText);
    options.forEach(function (value) {
      var opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value === '' ? 'Tiada PIC' : value;
      if (value === selected) {
        opt.selected = true;
      }
      select.appendChild(opt);
    });
    return select;
  }

  function renderRow(row) {
    var card = document.createElement('article');
    card.className = 'complaint-card';

    var head = document.createElement('div');
    head.className = 'complaint-head';

    var refEl = document.createElement('p');
    refEl.className = 'complaint-ref';
    refEl.textContent = row.complaint_id;

    var pill = document.createElement('span');
    pill.className = statusClass(row.status);
    pill.textContent = row.status || 'Baharu';

    head.appendChild(refEl);
    head.appendChild(pill);

    var meta = document.createElement('p');
    meta.className = 'complaint-meta';
    meta.textContent = formatDate(row.timestamp) + ' · ' + (row.location || 'Lokasi tidak dinyatakan');

    var body = document.createElement('p');
    body.className = 'complaint-body';
    body.textContent = row.complaint || '';

    var ai = document.createElement('dl');
    ai.className = 'complaint-ai';
    [['Kategori AI', row.category || '—'],
     ['Keutamaan AI', row.priority || '—'],
     ['PIC', row.pic || 'Belum ditugaskan'],
     ['E-mel', row.email_delivery_status || 'Tiada'],
     ['Notifikasi selesai', row.completion_email_status || '—']].forEach(function (pair) {
      var dt = document.createElement('dt');
      dt.textContent = pair[0];
      var dd = document.createElement('dd');
      dd.textContent = pair[1];
      ai.appendChild(dt);
      ai.appendChild(dd);
    });
    var summary = document.createElement('p');
    summary.className = 'complaint-summary';
    summary.textContent = row.summary || 'Tiada ringkasan.';

    var controls = document.createElement('div');
    controls.className = 'complaint-controls';

    var picWrap = document.createElement('div');
    picWrap.className = 'control';
    var picLabel = document.createElement('label');
    picLabel.textContent = 'PIC';
    var picSelect = buildSelect(PIC_OPTIONS, row.pic || '', 'PIC untuk ' + row.complaint_id);
    picLabel.appendChild(picSelect);
    picWrap.appendChild(picLabel);

    var statusWrap = document.createElement('div');
    statusWrap.className = 'control';
    var statusLabel = document.createElement('label');
    statusLabel.textContent = 'Status';
    var statusSelect = buildSelect(STATUS_OPTIONS, row.status || 'Baharu', 'Status untuk ' + row.complaint_id);
    statusLabel.appendChild(statusSelect);
    statusWrap.appendChild(statusLabel);

    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary btn-small';
    saveBtn.textContent = 'Simpan';

    saveBtn.addEventListener('click', function () {
      var nextStatus = statusSelect.value;
      var nextPic = picSelect.value;
      var confirmText = 'Kemas kini ' + row.complaint_id + ' kepada status "' + nextStatus + '"' +
        ' dan PIC "' + (nextPic || 'Tiada PIC') + '"?';
      if (!window.confirm(confirmText)) {
        return;
      }
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan…';
      setMsg(listMsg, 'Menyimpan ' + row.complaint_id + '…', false);

      postJson(CONFIG.ADMIN_UPDATE_URL, { complaint_id: row.complaint_id, status: nextStatus, pic: nextPic }, { 'X-AJK-Key': admin.key })
        .then(function (res) {
          if (res.ok && res.body && res.body.success) {
            row.status = res.body.status;
            row.pic = res.body.pic || '';
            setMsg(listMsg, 'Disimpan: ' + res.body.complaint_id + ' → ' + res.body.status + '.', false);
            renderStats(admin.rows);
            renderList();
            return;
          }
          if (isAuthProblem(res.status)) {
            logout('Sesi tamat atau kunci ditolak. Masukkan semula kunci AJK.');
            return;
          }
          if (res.status === 404) {
            setMsg(listMsg, 'Rekod tidak ditemui dalam Data Table. Tiada perubahan disimpan.', true);
          } else if (res.status === 400) {
            setMsg(listMsg, 'Input ditolak oleh pelayan. ' + ((res.body && res.body.detail) || ''), true);
          } else {
            setMsg(listMsg, 'Kemas kini gagal. Kod ralat ' + res.status + '. Tiada perubahan disimpan.', true);
          }
          saveBtn.disabled = false;
          saveBtn.textContent = 'Simpan';
        })
        .catch(function (error) {
          setMsg(listMsg, error.message + ' Tiada perubahan disimpan.', true);
          saveBtn.disabled = false;
          saveBtn.textContent = 'Simpan';
        });
    });

    controls.appendChild(picWrap);
    controls.appendChild(statusWrap);
    controls.appendChild(saveBtn);

    card.appendChild(head);
    card.appendChild(meta);
    card.appendChild(body);
    card.appendChild(ai);
    card.appendChild(summary);
    card.appendChild(controls);

    return card;
  }

  function renderList() {
    var rows = filteredRows();
    listEl.textContent = '';
    rows.forEach(function (row) {
      listEl.appendChild(renderRow(row));
    });
    emptyEl.hidden = rows.length !== 0;
  }

  function loadAdmin(isRefresh) {
    if (admin.loading) {
      return;
    }
    admin.loading = true;
    setMsg(listMsg, 'Memuatkan aduan…', false);

    request(CONFIG.ADMIN_LIST_URL, { method: 'GET', headers: { 'X-AJK-Key': admin.key } })
      .then(function (res) {
        if (res.ok && res.body && res.body.success) {
          admin.rows = Array.isArray(res.body.complaints) ? res.body.complaints : [];
          renderStats(admin.rows);
          renderCategories(admin.rows);
          renderList();
          setMsg(listMsg, admin.rows.length + ' aduan dimuatkan daripada Data Table.', false);
          return true;
        }
        if (isAuthProblem(res.status)) {
          logout('Kunci akses ditolak oleh pelayan.');
          return false;
        }
        setMsg(listMsg, 'Gagal memuatkan senarai. Kod ralat ' + res.status + '.', true);
        return false;
      })
      .catch(function (error) {
        setMsg(listMsg, error.message, true);
        if (!isRefresh) {
          setPanel(false);
        }
        return false;
      })
      .then(function () {
        admin.loading = false;
      });
  }

  if (loginForm && loginBtn && adminPanel) {
    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var key = (byId('admin-key').value || '').trim();
      if (key.length < 4) {
        setMsg(adminMsg, 'Masukkan kunci akses AJK.', true);
        byId('admin-key').focus();
        return;
      }
      admin.key = key;
      loginBtn.disabled = true;
      loginBtn.textContent = 'Mengesahkan…';
      setMsg(adminMsg, 'Mengesahkan kunci dengan pelayan…', false);

      request(CONFIG.ADMIN_LIST_URL, { method: 'GET', headers: { 'X-AJK-Key': admin.key } })
        .then(function (res) {
          if (res.ok && res.body && res.body.success) {
            admin.rows = Array.isArray(res.body.complaints) ? res.body.complaints : [];
            setPanel(true);
            setMsg(adminMsg, '', false);
            renderStats(admin.rows);
            renderCategories(admin.rows);
            renderList();
            setMsg(listMsg, admin.rows.length + ' aduan dimuatkan daripada Data Table.', false);
            return;
          }
          if (isAuthProblem(res.status)) {
            admin.key = '';
            setMsg(adminMsg, 'Kunci akses ditolak. Semak kunci dan cuba lagi.', true);
            return;
          }
          admin.key = '';
          setMsg(adminMsg, 'Pelayan menolak permintaan. Kod ralat ' + res.status + '.', true);
        })
        .catch(function (error) {
          admin.key = '';
          setMsg(adminMsg, error.message, true);
        })
        .then(function () {
          loginBtn.disabled = false;
          loginBtn.textContent = 'Masuk dashboard';
        });
    });

    byId('admin-refresh').addEventListener('click', function () {
      loadAdmin(true);
    });

    byId('admin-logout').addEventListener('click', function () {
      logout('Anda telah keluar. Kunci dipadam daripada memori.');
      setMsg(adminMsg, 'Anda telah keluar. Kunci dipadam daripada memori.', false);
    });

    ['filter-ref', 'filter-category', 'filter-status', 'filter-priority'].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.addEventListener(id === 'filter-ref' ? 'input' : 'change', function () {
          if (!adminPanel.hidden) {
            renderList();
          }
        });
      }
    });
  }

  /* ---------- 4. Navigasi SPA (satu skrin pada satu masa) ---------- */

  var VIEWS = ['borang', 'status', 'ajk'];
  var heroEl = byId('hero');
  var navButtons = Array.prototype.slice.call(document.querySelectorAll('.nav-btn'));

  function normalizeView(name) {
    return VIEWS.indexOf(name) === -1 ? 'borang' : name;
  }

  function showView(name, options) {
    var target = normalizeView(name);
    var opts = options || {};

    VIEWS.forEach(function (id) {
      var section = byId(id);
      if (section) {
        section.hidden = id !== target;
      }
    });

    if (heroEl) {
      heroEl.hidden = target !== 'borang';
    }

    navButtons.forEach(function (btn) {
      if (btn.getAttribute('data-view') === target) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    if (opts.scroll !== false) {
      window.scrollTo(0, 0);
    }

    if (opts.focus) {
      var current = byId(target);
      if (current) {
        current.focus({ preventScroll: true });
      }
    }

    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + target);
    }
  }

  navButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      showView(btn.getAttribute('data-view'), { focus: true });
    });
  });

  window.addEventListener('hashchange', function () {
    showView((window.location.hash || '').replace('#', ''), { focus: true });
  });

  // Pautan dalam kandungan (contohnya "Semak Status" pada kad keputusan) menukar skrin, bukan menatal.
  document.addEventListener('click', function (event) {
    var anchor = event.target && event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!anchor) {
      return;
    }
    var view = (anchor.getAttribute('href') || '').slice(1);
    if (VIEWS.indexOf(view) === -1) {
      return;
    }
    event.preventDefault();
    showView(view, { focus: true });
  });

  showView((window.location.hash || '#borang').replace('#', ''), { scroll: false });
})();
