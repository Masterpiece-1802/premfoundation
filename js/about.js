/* ==========================================================================
   ABOUT PAGE CONTROLLER
   - 45 real press images (Swiper carousel + Safari-safe fallback strip + Modal)
   - Collapsible Annual Reports, Audit Reports, & Resource Library archives
   - Live searchable & filterable Resource Library (auto-expands matching items!)
   - Smart preview modal (PDF inline, DOCX/PPTX clean download card)
   ========================================================================== */
(function () {
  'use strict';

  function getJsonData(id) {
    const el = document.getElementById(id);
    if (!el) return [];
    try { return JSON.parse(el.textContent); } catch (e) { return []; }
  }

  function initPress() {
    const wrapper = document.getElementById('pressSwiperWrapper');
    const swiperEl = document.querySelector('.pressSwiper');
    const grid = document.getElementById('pressGrid');
    const files = getJsonData('pressFilesData');
    if (!files.length) return;

    const openLb = (fn) => {
      const content = document.getElementById('lightboxContent');
      const dl = document.getElementById('downloadMedia');
      const modalEl = document.getElementById('lightboxModal');
      if (!content || !modalEl || typeof bootstrap === 'undefined') return;
      const src = `/images/press/${fn}`;
      content.innerHTML = `<img src="${src}" alt="Press coverage" class="img-fluid rounded-4 mx-auto d-block" style="max-height:82vh;">`;
      if (dl) {
        dl.onclick = () => {
          const a = document.createElement('a');
          a.href = src;
          a.download = fn;
          a.click();
        };
      }
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    };

    if (wrapper) {
      wrapper.innerHTML = '';
      const frag = document.createDocumentFragment();
      files.forEach((fn, i) => {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        const card = document.createElement('div');
        card.className = 'press-slide-card';
        const img = document.createElement('img');
        img.src = `/images/press/${fn}`;
        img.alt = `Prem Foundation media highlight ${i + 1}`;
        img.loading = i < 6 ? 'eager' : 'lazy';
        img.decoding = i < 6 ? 'sync' : 'async';
        card.appendChild(img);
        slide.appendChild(card);
        slide.addEventListener('click', () => openLb(fn));
        frag.appendChild(slide);
      });
      wrapper.appendChild(frag);
    }

    if (grid) {
      grid.innerHTML = '';
      const frag = document.createDocumentFragment();
      files.forEach((fn, i) => {
        const item = document.createElement('div');
        item.className = 'press-slide-card';
        const img = document.createElement('img');
        img.src = `/images/press/${fn}`;
        img.alt = `Press coverage ${i + 1}`;
        img.loading = i < 12 ? 'eager' : 'lazy';
        img.decoding = 'async';
        item.appendChild(img);
        item.addEventListener('click', () => {
          bootstrap.Modal.getInstance(document.getElementById('viewAllModal'))?.hide();
          openLb(fn);
        });
        frag.appendChild(item);
      });
      grid.appendChild(frag);
    }

    if (swiperEl) {
      let swiperOk = false;
      if (typeof window.Swiper !== 'undefined') {
        try {
          new window.Swiper('.pressSwiper', {
            slidesPerView: 1.2,
            spaceBetween: 16,
            loop: files.length > 4,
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

  function initDocPreview() {
    const modalEl = document.getElementById('pdfModal');
    const iframe = document.getElementById('pdfPreview');
    const fallback = document.getElementById('docPreviewFallback');
    const dlBtn = document.getElementById('pdfDownloadBtn');
    const titleEl = document.getElementById('pdfModalLabel');
    if (!modalEl) return;

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-doc-preview]');
      if (!btn) return;
      const url = btn.getAttribute('data-doc-preview');
      const title = btn.getAttribute('data-doc-title') || 'Document Preview';
      const ext = (url.split('.').pop() || '').toLowerCase();

      if (titleEl) titleEl.textContent = title;
      if (dlBtn) dlBtn.href = url;

      if (ext === 'pdf') {
        if (iframe) {
          iframe.parentElement.classList.remove('d-none');
          iframe.src = encodeURI(url) + '#view=FitH';
        }
        if (fallback) fallback.classList.add('d-none');
      } else {
        if (iframe) {
          iframe.src = '';
          iframe.parentElement.classList.add('d-none');
        }
        if (fallback) {
          fallback.classList.remove('d-none');
          const info = fallback.querySelector('#docFallbackMeta');
          if (info) info.textContent = `${ext.toUpperCase()} presentation/document files are best viewed after downloading.`;
        }
      }

      if (typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
      if (iframe) iframe.src = '';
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
