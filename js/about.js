/* ==========================================================================
   ABOUT PAGE CONTROLLER
   - 54 real press images with searchable metadata & topic filters
     (Swiper carousel + Safari-safe fallback strip + Lightbox with captions)
   - Collapsible Annual Reports, Audit Reports, & Resource Library archives
   - Live searchable & filterable Resource Library (auto-expands matching items!)
   - Smart preview modal (PDF inline + lazy HTML reader for DOCX & PPTX)
   ========================================================================== */
(function () {
  'use strict';

  function getJsonData(id) {
    const el = document.getElementById(id);
    if (!el) return [];
    try { return JSON.parse(el.textContent); } catch (e) { return []; }
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initPress() {
    const wrapper = document.getElementById('pressSwiperWrapper');
    const swiperEl = document.querySelector('.pressSwiper');
    const grid = document.getElementById('pressGrid');
    const metaList = getJsonData('pressMetaData');
    const fallbackFiles = getJsonData('pressFilesData');
    const items = metaList.length
      ? metaList
      : fallbackFiles.map((fn, i) => ({
          file: fn,
          outlet: 'Press Coverage',
          date: '',
          title: `Prem Foundation media highlight ${i + 1}`,
          topic: 'all'
        }));
    if (!items.length) return;

    const openLb = (item) => {
      const content = document.getElementById('lightboxContent');
      const cap = document.getElementById('lightboxCaption');
      const dl = document.getElementById('downloadMedia');
      const modalEl = document.getElementById('lightboxModal');
      if (!content || !modalEl || typeof bootstrap === 'undefined') return;
      const src = `/images/press/${item.file}`;
      const altTxt = `${item.outlet}${item.date ? ' (' + item.date + ')' : ''} — ${item.title}`;
      content.innerHTML = `<img src="${esc(src)}" alt="${esc(altTxt)}" class="img-fluid rounded-4 mx-auto d-block" style="max-height:76vh;">`;
      if (cap) {
        cap.classList.remove('d-none');
        cap.innerHTML = `<strong style="color:#ffd66b">${esc(item.outlet)}${item.date ? ' • ' + esc(item.date) : ''}</strong><div class="small mt-1">${esc(item.title)}</div>`;
      }
      if (dl) {
        dl.onclick = () => {
          const a = document.createElement('a');
          a.href = src;
          a.download = item.file;
          a.click();
        };
      }
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    };

    const makeCard = (item, i, eagerCount) => {
      const card = document.createElement('div');
      card.className = 'press-slide-card';
      card.setAttribute('data-press-topic', item.topic || 'other');
      const img = document.createElement('img');
      const stem = item.file.replace(/\.[^.]+$/, '');
      img.src = `/images/thumbs/press/${stem}.webp`;
      img.alt = `${item.outlet}${item.date ? ' (' + item.date + ')' : ''} — ${item.title}`;
      img.loading = i < eagerCount ? 'eager' : 'lazy';
      img.decoding = i < eagerCount ? 'sync' : 'async';
      img.onerror = () => { img.onerror = null; img.src = `/images/press/${item.file}`; };
      card.appendChild(img);

      const cap = document.createElement('div');
      cap.className = 'press-slide-cap';
      const head = item.date ? `${item.outlet} • ${item.date}` : item.outlet;
      cap.innerHTML = `<strong>${esc(head)}</strong><span>${esc(item.title)}</span>`;
      card.appendChild(cap);
      return card;
    };

    if (wrapper) {
      wrapper.innerHTML = '';
      const frag = document.createDocumentFragment();
      items.forEach((item, i) => {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        slide.appendChild(makeCard(item, i, 6));
        slide.addEventListener('click', () => openLb(item));
        frag.appendChild(slide);
      });
      wrapper.appendChild(frag);
    }

    if (grid) {
      grid.innerHTML = '';
      const frag = document.createDocumentFragment();
      const gridItems = [];
      items.forEach((item, i) => {
        const card = makeCard(item, i, 12);
        card.addEventListener('click', () => {
          bootstrap.Modal.getInstance(document.getElementById('viewAllModal'))?.hide();
          openLb(item);
        });
        gridItems.push({ el: card, item });
        frag.appendChild(card);
      });
      grid.appendChild(frag);

      // Search & topic filter inside All Media modal
      const pSearch = document.getElementById('pressSearchInput');
      const pPills = document.querySelectorAll('[data-press-filter]');
      const pCount = document.getElementById('pressMatchCount');
      const pEmpty = document.getElementById('pressEmptyState');
      let pTopic = 'all';

      const applyPressFilter = () => {
        const q = (pSearch?.value || '').trim().toLowerCase();
        let shown = 0;
        gridItems.forEach(({ el, item }) => {
          const okTopic = pTopic === 'all' || item.topic === pTopic;
          const hay = `${item.outlet} ${item.date} ${item.title} ${item.topic}`.toLowerCase();
          const okQ = !q || hay.includes(q);
          const show = okTopic && okQ;
          el.classList.toggle('d-none', !show);
          if (show) shown++;
        });
        if (pCount) pCount.textContent = `${shown} / ${items.length}`;
        if (pEmpty) pEmpty.classList.toggle('d-none', shown > 0);
      };

      pPills.forEach((pill) => {
        pill.addEventListener('click', () => {
          pPills.forEach((p) => p.classList.remove('active'));
          pill.classList.add('active');
          pTopic = pill.getAttribute('data-press-filter') || 'all';
          applyPressFilter();
        });
      });
      if (pSearch) pSearch.addEventListener('input', applyPressFilter);
      applyPressFilter();
    }

    if (swiperEl) {
      let swiperOk = false;
      if (typeof window.Swiper !== 'undefined') {
        try {
          new window.Swiper('.pressSwiper', {
            slidesPerView: 1.2,
            spaceBetween: 16,
            loop: items.length > 4,
            observer: true,
            observeParents: true,
            autoplay: { delay: 3200, disableOnInteraction: false },
            navigation: { nextEl: '.pressSwiper .swiper-button-next', prevEl: '.pressSwiper .swiper-button-prev' },
            pagination: { el: '.pressSwiper .swiper-pagination', clickable: true },
            breakpoints: {
              576: { slidesPerView: 2, spaceBetween: 18 },
              992: { slidesPerView: 4, spaceBetween: 18 }
            }
          });
          swiperOk = true;
        } catch (e) {
          swiperOk = false;
        }
      }
      if (!swiperOk) {
        swiperEl.classList.add('pf-no-swiper');
      }
    }
  }

  let docPreviewsCache = null;

  async function loadDocPreviews() {
    if (docPreviewsCache) return docPreviewsCache;
    try {
      const res = await fetch('/data/doc-previews.json');
      if (!res.ok) return null;
      docPreviewsCache = await res.json();
      return docPreviewsCache;
    } catch (e) {
      return null;
    }
  }

  function renderRichPreview(entry) {
    if (!entry) return '';
    let html = `<div class="mb-3 pb-2" style="border-bottom:1px solid var(--pf-border)">
      <h3 class="h5 fw-bold mb-1">${esc(entry.heading)}</h3>
      <p class="small mb-0" style="color:var(--pf-text-muted)">${esc(entry.subtitle)}</p>
    </div>`;

    if (entry.kind === 'stories' && Array.isArray(entry.sections)) {
      entry.sections.forEach((sec) => {
        html += `<div class="pf-doc-reader-section"><h4>${esc(sec.title)}</h4>`;
        if (sec.images && sec.images.length) {
          html += '<div class="pf-doc-reader-imgs">';
          sec.images.forEach((src) => {
            html += `<img src="${esc(src)}" alt="${esc(sec.title)}" loading="lazy" decoding="async" />`;
          });
          html += '</div>';
        }
        (sec.paragraphs || []).forEach((p) => {
          html += `<p>${esc(p)}</p>`;
        });
        html += '</div>';
      });
    } else if (entry.kind === 'slides' && Array.isArray(entry.slides)) {
      entry.slides.forEach((sl) => {
        html += `<div class="pf-doc-reader-section"><h4>Slide ${esc(sl.slide)}</h4>`;
        (sl.lines || []).forEach((ln) => {
          html += `<p>${esc(ln)}</p>`;
        });
        (sl.tables || []).forEach((tbl) => {
          html += '<div class="table-responsive mb-2"><table class="pf-data-table">';
          tbl.forEach((row, rIdx) => {
            const tag = rIdx === 0 ? 'th' : 'td';
            html += '<tr>' + row.map((cell) => `<${tag}>${esc(cell)}</${tag}>`).join('') + '</tr>';
          });
          html += '</table></div>';
        });
        html += '</div>';
      });
    }
    return html;
  }

  function initDocPreview() {
    const modalEl = document.getElementById('pdfModal');
    const iframe = document.getElementById('pdfPreview');
    const htmlBox = document.getElementById('docHtmlPreview');
    const fallback = document.getElementById('docPreviewFallback');
    const dlBtn = document.getElementById('pdfDownloadBtn');
    const titleEl = document.getElementById('pdfModalLabel');
    if (!modalEl) return;

    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-doc-preview]');
      if (!btn) return;
      const url = btn.getAttribute('data-doc-preview');
      const title = btn.getAttribute('data-doc-title') || 'Document Preview';
      const ext = (url.split('.').pop() || '').toLowerCase();

      if (titleEl) titleEl.textContent = title;
      if (dlBtn) dlBtn.href = url;

      if (ext === 'pdf') {
        if (htmlBox) { htmlBox.classList.add('d-none'); htmlBox.innerHTML = ''; }
        if (fallback) fallback.classList.add('d-none');
        if (iframe) {
          iframe.parentElement.classList.remove('d-none');
          iframe.src = encodeURI(url) + '#view=FitH';
        }
        if (typeof bootstrap !== 'undefined') {
          bootstrap.Modal.getOrCreateInstance(modalEl).show();
        }
        return;
      }

      // Inline readable HTML preview for DOCX / PPTX (falls back cleanly if unavailable)
      if (iframe) {
        iframe.src = '';
        iframe.parentElement.classList.add('d-none');
      }
      if (fallback) fallback.classList.add('d-none');
      if (htmlBox) {
        htmlBox.classList.remove('d-none');
        htmlBox.innerHTML = '<div class="text-center py-5" style="color:var(--pf-text-muted)"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p class="small mb-0">Loading readable preview...</p></div>';
      }
      if (typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }

      const data = await loadDocPreviews();
      const entry = data && data[url];
      if (entry && htmlBox) {
        htmlBox.innerHTML = renderRichPreview(entry);
      } else {
        if (htmlBox) { htmlBox.classList.add('d-none'); htmlBox.innerHTML = ''; }
        if (fallback) {
          fallback.classList.remove('d-none');
          const info = fallback.querySelector('#docFallbackMeta');
          if (info) info.textContent = `${ext.toUpperCase()} presentation/document files are best viewed after downloading.`;
        }
      }
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
      if (iframe) iframe.src = '';
      if (htmlBox) { htmlBox.innerHTML = ''; htmlBox.classList.add('d-none'); }
    });
  }

  function initCollapsibleArchives() {
    document.querySelectorAll('[data-toggle-archive]').forEach((btn) => {
      const targetId = btn.getAttribute('data-toggle-archive');
      const grid = document.getElementById(targetId);
      if (!grid) return;
      const extraItems = grid.querySelectorAll('.pf-archive-extra');
      const labelMore = btn.getAttribute('data-label-more') || 'View Archive';
      const labelLess = btn.getAttribute('data-label-less') || 'Show Less';
      let expanded = false;

      if (!extraItems.length) {
        btn.style.display = 'none';
        return;
      }

      btn.addEventListener('click', () => {
        expanded = !expanded;
        extraItems.forEach((el) => el.classList.toggle('d-none', !expanded));
        btn.setAttribute('aria-expanded', String(expanded));
        btn.innerHTML = expanded
          ? `<i class="fas fa-chevron-up"></i> <span>${labelLess}</span>`
          : `<i class="fas fa-chevron-down"></i> <span>${labelMore}</span>`;
      });
    });
  }

  function initResourceFilters() {
    const pills = document.querySelectorAll('[data-res-filter]');
    const search = document.getElementById('resSearchInput');
    const cards = document.querySelectorAll('#resourceGrid [data-res-cat]');
    const empty = document.getElementById('resEmptyState');
    const toggleBtn = document.getElementById('resExpandBtn');
    if (!cards.length) return;

    const INITIAL_LIMIT = 6;
    let activeCat = 'all';
    let expandedAll = false;

    function updateToggleLabel(totalMatches) {
      if (!toggleBtn) return;
      const q = (search?.value || '').trim();
      const filtering = activeCat !== 'all' || q.length > 0;
      if (filtering || totalMatches <= INITIAL_LIMIT) {
        toggleBtn.classList.add('d-none');
        return;
      }
      toggleBtn.classList.remove('d-none');
      const moreCount = totalMatches - INITIAL_LIMIT;
      toggleBtn.setAttribute('aria-expanded', String(expandedAll));
      toggleBtn.innerHTML = expandedAll
        ? '<i class="fas fa-chevron-up"></i> <span data-i18n="about.show_less">Show Less</span>'
        : `<i class="fas fa-chevron-down"></i> <span data-i18n="about.res_more">Explore More Resources</span> (${moreCount})`;
      if (window.pfSetLang && window.pfGetLang) window.pfSetLang(window.pfGetLang(), false);
    }

    function apply() {
      const q = (search?.value || '').trim().toLowerCase();
      const filtering = activeCat !== 'all' || q.length > 0;
      let matchIdx = 0;
      let visibleCount = 0;

      cards.forEach((card) => {
        const cats = (card.getAttribute('data-res-cat') || '').split(/\s+/);
        const text = card.textContent.toLowerCase();
        const okCat = activeCat === 'all' || cats.includes(activeCat);
        const okQ = !q || text.includes(q);
        const matches = okCat && okQ;
        if (matches) {
          const shouldShow = filtering || expandedAll || matchIdx < INITIAL_LIMIT;
          card.classList.toggle('d-none', !shouldShow);
          if (shouldShow) visibleCount++;
          matchIdx++;
        } else {
          card.classList.add('d-none');
        }
      });

      if (empty) empty.classList.toggle('d-none', visibleCount > 0);
      updateToggleLabel(matchIdx);
    }

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        activeCat = pill.getAttribute('data-res-filter') || 'all';
        apply();
      });
    });

    if (search) search.addEventListener('input', apply);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        expandedAll = !expandedAll;
        apply();
      });
    }

    apply();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPress();
    initDocPreview();
    initCollapsibleArchives();
    initResourceFilters();
  });
})();
