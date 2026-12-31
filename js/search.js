/* Prem Foundation — Lazy Global Quick-Search Modal (Cmd+K / Ctrl+K / Header Button)
   Fetches /data/search-index.json ONLY on first open (0 KB initial load cost!). */
(function () {
  'use strict';

  const INDEX_URL = '/data/search-index.json?v=20261231b';
  let indexData = null;
  let loadPromise = null;
  let overlay = null;
  let inputEl = null;
  let resultsEl = null;
  let activeIdx = 0;
  let lastFiltered = [];

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const CAT_ICONS = {
    Page: 'fa-compass',
    Initiative: 'fa-seedling',
    Press: 'fa-newspaper',
    Resource: 'fa-file-pdf',
    Team: 'fa-user-tie',
    Update: 'fa-bolt',
    Transparency: 'fa-shield-alt',
    Story: 'fa-star',
    Premangan: 'fa-home',
    'Premangan FAQ': 'fa-question-circle'
  };

  function getLang() {
    const l = document.documentElement.getAttribute('lang');
    return (l === 'hi' || l === 'mr') ? l : 'en';
  }

  const UI_T = {
    en: {
      ph: 'Search initiatives, Premangan, 80G, press, team, updates…',
      nav: 'Navigate', open: 'Open', toggle: 'Toggle', loading: 'Loading search index…',
      none: (q) => `No matches for "<strong>${esc(q)}</strong>". Try "80G", "Premangan", "IndiGo", or "Volunteer".`
    },
    hi: {
      ph: 'पहल, प्रेमांगण, 80G, प्रेस, टीम या अपडेट खोजें…',
      nav: 'जाएँ', open: 'खोलें', toggle: 'खोज', loading: 'खोज सूची लोड हो रही है…',
      none: (q) => `"<strong>${esc(q)}</strong>" के लिए कोई परिणाम नहीं। "80G", "Premangan" या "Volunteer" आज़माएँ।`
    },
    mr: {
      ph: 'उपक्रम, प्रेमांगण, 80G, वृत्तपत्रे, टीम किंवा अपडेट्स शोधा…',
      nav: 'नेव्हिगेट', open: 'उघडा', toggle: 'शोध', loading: 'शोध यादी लोड होत आहे…',
      none: (q) => `"<strong>${esc(q)}</strong>" साठी परिणाम नाहीत. "80G", "Premangan" किंवा "Volunteer" शोधा.`
    }
  };

  function ensureModal() {
    if (overlay) return;
    const t = UI_T[getLang()];
    overlay = document.createElement('div');
    overlay.id = 'pfSearchModal';
    overlay.className = 'pf-search-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Quick search');
    overlay.innerHTML = `
      <div class="pf-search-panel">
        <div class="pf-search-bar">
          <i class="fas fa-search pf-search-icon" aria-hidden="true"></i>
          <input type="search" id="pfSearchInput" class="pf-search-input" placeholder="${esc(t.ph)}" autocomplete="off" spellcheck="false" />
          <kbd class="pf-search-kbd">ESC</kbd>
          <button type="button" class="pf-search-close" aria-label="Close search"><i class="fas fa-times"></i></button>
        </div>
        <div id="pfSearchResults" class="pf-search-results" role="listbox"></div>
        <div class="pf-search-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> ${esc(t.nav)}</span>
          <span><kbd>Enter</kbd> ${esc(t.open)}</span>
          <span><kbd>Ctrl/⌘ K</kbd> ${esc(t.toggle)}</span>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    inputEl = overlay.querySelector('#pfSearchInput');
    resultsEl = overlay.querySelector('#pfSearchResults');

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSearch();
    });
    overlay.querySelector('.pf-search-close').addEventListener('click', closeSearch);
    inputEl.addEventListener('input', () => renderResults(inputEl.value));
    inputEl.addEventListener('keydown', onKeyDown);
  }

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    if (loadPromise) return loadPromise;
    loadPromise = fetch(INDEX_URL, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        indexData = Array.isArray(d.items) ? d.items : [];
        return indexData;
      })
      .catch(() => {
        indexData = [];
        loadPromise = null;
        return indexData;
      });
    return loadPromise;
  }

  function scoreItem(item, tokens, raw) {
    const t = item.t.toLowerCase();
    const c = item.c.toLowerCase();
    const d = (item.d || '').toLowerCase();
    const k = (item.k || '').toLowerCase();
    let score = 0;
    if (t.includes(raw)) score += 12;
    if (t.startsWith(raw)) score += 8;
    for (const tok of tokens) {
      if (t.includes(tok)) score += 6;
      else if (c.includes(tok)) score += 3;
      else if (k.includes(tok)) score += 3;
      else if (d.includes(tok)) score += 2;
      else return 0;
    }
    if (item.c === 'Page') score += 1;
    return score;
  }

  function renderResults(query) {
    if (!resultsEl) return;
    const t = UI_T[getLang()];
    if (!indexData) {
      resultsEl.innerHTML = `<div class="pf-search-empty"><i class="fas fa-spinner fa-spin me-2"></i>${esc(t.loading)}</div>`;
      return;
    }

    const raw = String(query || '').trim().toLowerCase();
    if (!raw) {
      lastFiltered = indexData.filter((x) => x.c === 'Page' || x.c === 'Transparency').slice(0, 10);
    } else {
      const tokens = raw.split(/\s+/).filter(Boolean);
      const scored = [];
      for (const it of indexData) {
        const s = scoreItem(it, tokens, raw);
        if (s > 0) scored.push({ it, s });
      }
      scored.sort((a, b) => b.s - a.s);
      lastFiltered = scored.slice(0, 24).map((x) => x.it);
    }

    activeIdx = 0;
    if (!lastFiltered.length) {
      resultsEl.innerHTML = `<div class="pf-search-empty"><i class="fas fa-search me-2"></i>${t.none(query)}</div>`;
      return;
    }

    resultsEl.innerHTML = lastFiltered.map((it, idx) => {
      const icon = CAT_ICONS[it.c] || 'fa-circle';
      return `
        <a href="${esc(it.u)}" class="pf-search-item${idx === 0 ? ' is-active' : ''}" role="option" data-s-idx="${idx}">
          <span class="pf-search-item-ico"><i class="fas ${icon}"></i></span>
          <span class="pf-search-item-body">
            <span class="pf-search-item-title">${esc(it.t)}</span>
            ${it.d ? `<span class="pf-search-item-desc">${esc(it.d)}</span>` : ''}
          </span>
          <span class="pf-search-item-cat">${esc(it.c)}</span>
        </a>
      `;
    }).join('');

    resultsEl.querySelectorAll('.pf-search-item').forEach((el) => {
      el.addEventListener('mouseenter', () => setActive(Number(el.dataset.sIdx)));
      el.addEventListener('click', () => closeSearch());
    });
  }

  function setActive(idx) {
    if (!resultsEl || !lastFiltered.length) return;
    activeIdx = (idx + lastFiltered.length) % lastFiltered.length;
    resultsEl.querySelectorAll('.pf-search-item').forEach((el, i) => {
      el.classList.toggle('is-active', i === activeIdx);
      if (i === activeIdx) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(activeIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(activeIdx - 1);
    } else if (e.key === 'Enter' && lastFiltered[activeIdx]) {
      e.preventDefault();
      const target = lastFiltered[activeIdx].u;
      closeSearch();
      window.location.href = target;
    }
  }

  function openSearch() {
    ensureModal();
    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => inputEl && inputEl.focus(), 40);
    renderResults(inputEl ? inputEl.value : '');
    loadIndex().then(() => renderResults(inputEl ? inputEl.value : ''));
  }

  function closeSearch() {
    if (!overlay) return;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  window.pfOpenSearch = openSearch;

  function init() {
    // Attach to any existing [data-pf-search-open] button, OR inject a sleek icon button in .pf-nav-controls
    document.querySelectorAll('[data-pf-search-open]').forEach((btn) => {
      btn.addEventListener('click', openSearch);
    });

    const navControls = document.querySelector('.pf-nav-controls');
    if (navControls && !navControls.querySelector('[data-pf-search-open]')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pf-theme-toggle pf-search-trigger';
      btn.setAttribute('data-pf-search-open', '');
      btn.setAttribute('aria-label', 'Search website (Ctrl+K)');
      btn.setAttribute('title', 'Search (Ctrl+K / ⌘K)');
      btn.innerHTML = '<i class="fas fa-search"></i>';
      btn.addEventListener('click', openSearch);
      const themeBtn = navControls.querySelector('[data-theme-toggle]');
      if (themeBtn) navControls.insertBefore(btn, themeBtn);
      else navControls.prepend(btn);
    }

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (overlay && overlay.classList.contains('is-open')) closeSearch();
        else openSearch();
      } else if (e.key === 'Escape' && overlay && overlay.classList.contains('is-open')) {
        closeSearch();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
