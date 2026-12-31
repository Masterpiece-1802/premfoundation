/* Prem Foundation Admin Console — strictly cookie-gated via /api/admin/auth & /api/admin/inquiries */
(function () {
  'use strict';

  const loginSec = document.getElementById('admLoginSection');
  const dashSec = document.getElementById('admDashSection');
  const loginForm = document.getElementById('admLoginForm');
  const pinInput = document.getElementById('admPinInput');
  const loginErr = document.getElementById('admLoginErr');
  const loginBtn = document.getElementById('admLoginBtn');
  const logoutBtn = document.getElementById('admLogoutBtn');
  const tbody = document.getElementById('admTableBody');
  const searchInput = document.getElementById('admSearchInput');
  const refreshBtn = document.getElementById('admRefreshBtn');
  const csvBtn = document.getElementById('admCsvBtn');
  const detailModalEl = document.getElementById('admDetailModal');
  const detailTitle = document.getElementById('admDetailTitle');
  const detailBody = document.getElementById('admDetailBody');

  let activeType = 'ALL';
  let currentItems = [];

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showDash(show) {
    loginSec.classList.toggle('d-none', show);
    dashSec.classList.toggle('d-none', !show);
    logoutBtn.classList.toggle('d-none', !show);
  }

  async function checkSession() {
    try {
      const r = await fetch('/api/admin/auth', { credentials: 'same-origin' });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.authenticated) {
        showDash(true);
        await loadInquiries();
      } else {
        showDash(false);
      }
    } catch {
      showDash(false);
    }
  }

  async function loadInquiries() {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4" style="color:var(--pf-text-muted)">Loading inquiries…</td></tr>';
    const q = encodeURIComponent((searchInput.value || '').trim());
    const t = encodeURIComponent(activeType);
    try {
      const r = await fetch(`/api/admin/inquiries?type=${t}&q=${q}`, { credentials: 'same-origin' });
      if (r.status === 401) {
        showDash(false);
        return;
      }
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`);

      document.getElementById('stVisitors').textContent = Number(d.stats.visitorsTotal || 0).toLocaleString('en-IN');
      document.getElementById('stInquiries').textContent = Number(d.stats.totalInquiries || 0).toLocaleString('en-IN');
      document.getElementById('stActivities').textContent = Number(d.stats.activitiesCount || 0).toLocaleString('en-IN');
      document.getElementById('stTypes').textContent = String(Object.keys(d.stats.byType || {}).length);

      currentItems = d.items || [];
      if (!currentItems.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4" style="color:var(--pf-text-muted)">No inquiries match the current filter.</td></tr>';
        return;
      }

      tbody.innerHTML = currentItems.map((it) => `
        <tr>
          <td><code style="font-size:0.78rem">${esc(it.refId)}</code></td>
          <td><span class="adm-badge adm-badge-type">${esc(it.formType)}</span></td>
          <td class="fw-semibold">${esc(it.name || '—')}</td>
          <td>
            ${it.email ? `<div class="small">${esc(it.email)}</div>` : ''}
            ${it.phone ? `<div class="small" style="color:var(--pf-text-muted)">${esc(it.phone)}</div>` : ''}
          </td>
          <td style="max-width:240px">${esc(it.subject || '—')}</td>
          <td>${it.emailSent ? '<span class="adm-badge adm-badge-ok">Sent</span>' : '<span class="adm-badge adm-badge-warn">Archived</span>'}</td>
          <td class="small" style="white-space:nowrap;color:var(--pf-text-muted)">${esc((it.createdAt || '').slice(0, 16))}</td>
          <td class="text-end" style="white-space:nowrap">
            <button type="button" class="btn btn-sm btn-outline-primary me-1" data-view-id="${it.id}" aria-label="View inquiry"><i class="fas fa-eye"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-del-id="${it.id}" aria-label="Delete inquiry"><i class="fas fa-trash"></i></button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-view-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const item = currentItems.find((x) => String(x.id) === b.dataset.viewId);
          if (!item || !detailModalEl) return;
          detailTitle.textContent = `${item.refId} — ${item.subject || item.formType}`;
          const rows = Object.entries(item.payload || {})
            .map(([k, v]) => `<tr><th style="width:32%;background:var(--pf-surface-2)">${esc(k)}</th><td>${esc(v)}</td></tr>`)
            .join('');
          detailBody.innerHTML = `<table class="table table-bordered table-sm mb-0">${rows || '<tr><td>No fields recorded.</td></tr>'}</table>`;
          bootstrap.Modal.getOrCreateInstance(detailModalEl).show();
        });
      });

      tbody.querySelectorAll('[data-del-id]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Delete this inquiry permanently from D1?')) return;
          const delR = await fetch(`/api/admin/inquiries?id=${encodeURIComponent(b.dataset.delId)}`, {
            method: 'DELETE',
            credentials: 'same-origin'
          });
          if (delR.ok) loadInquiries();
        });
      });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-danger">Failed to load: ${esc(err.message)}</td></tr>`;
    }
  }

  function exportCsv() {
    if (!currentItems.length) return;
    const cols = ['refId', 'formType', 'name', 'email', 'phone', 'subject', 'emailSent', 'createdAt', 'details'];
    const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [cols.join(',')];
    currentItems.forEach((it) => {
      lines.push([
        it.refId, it.formType, it.name, it.email, it.phone, it.subject,
        it.emailSent ? 'yes' : 'no', it.createdAt, JSON.stringify(it.payload || {})
      ].map(csvEsc).join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `premfoundation-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErr.classList.add('d-none');
    loginBtn.disabled = true;
    try {
      const r = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ pin: pinInput.value.trim() })
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.authenticated) {
        pinInput.value = '';
        showDash(true);
        await loadInquiries();
      } else {
        loginErr.textContent = d.error || 'Invalid passkey.';
        loginErr.classList.remove('d-none');
      }
    } catch {
      loginErr.textContent = 'Network error. Please retry.';
      loginErr.classList.remove('d-none');
    } finally {
      loginBtn.disabled = false;
    }
  });

  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/admin/auth', { method: 'DELETE', credentials: 'same-origin' });
    showDash(false);
  });

  document.querySelectorAll('#admFilterPills .adm-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#admFilterPills .adm-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeType = btn.dataset.type || 'ALL';
      loadInquiries();
    });
  });

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadInquiries, 280);
  });
  refreshBtn.addEventListener('click', loadInquiries);
  csvBtn.addEventListener('click', exportCsv);

  checkSession();
})();
