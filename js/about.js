/* ==========================================================================
   ABOUT PAGE CONTROLLER
   - 45 real press images (Swiper carousel + View All modal + Lightbox)
   - Live searchable & filterable Resource Library (ALL 16 actual files!)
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
    const grid = document.getElementById('pressGrid');
    const files = getJsonData('pressFilesData');
    if (!files.length) return;

    const openLb = (fn) => {
      const content = document.getElementById('lightboxContent');
      const dl = document.getElementById('downloadMedia');
      const modalEl = document.getElementById('lightboxModal');
      if (!content || !modalEl) return;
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
      const frag = document.createDocumentFragment();
      files.forEach((fn, i) => {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        slide.innerHTML = `<div class="press-slide-card"><img src="/images/press/${fn}" alt="Prem Foundation media highlight ${i + 1}" loading="lazy" decoding="async"></div>`;
        slide.addEventListener('click', () => openLb(fn));
        frag.appendChild(slide);
      });
      wrapper.appendChild(frag);
    }

    if (grid) {
      const frag = document.createDocumentFragment();
      files.forEach((fn, i) => {
        const item = document.createElement('div');
        item.className = 'press-slide-card';
        item.innerHTML = `<img src="/images/press/${fn}" alt="Press coverage ${i + 1}" loading="lazy" decoding="async">`;
        item.addEventListener('click', () => {
          bootstrap.Modal.getInstance(document.getElementById('viewAllModal'))?.hide();
          openLb(fn);
        });
        frag.appendChild(item);
      });
      grid.appendChild(frag);
    }

    if (typeof window.Swiper !== 'undefined' && document.querySelector('.pressSwiper')) {
      new window.Swiper('.pressSwiper', {
        slidesPerView: 1,
        spaceBetween: 18,
        loop: true,
        autoplay: { delay: 2800, disableOnInteraction: false },
        navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
        pagination: { el: '.swiper-pagination', clickable: true },
        breakpoints: { 576: { slidesPerView: 2 }, 992: { slidesPerView: 4 } }
      });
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

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
      if (iframe) iframe.src = '';
    });
  }

  function initResourceFilters() {
    const pills = document.querySelectorAll('[data-res-filter]');
    const search = document.getElementById('resSearchInput');
    const cards = document.querySelectorAll('#resourceGrid [data-res-cat]');
    const empty = document.getElementById('resEmptyState');
    if (!cards.length) return;

    let activeCat = 'all';

    function apply() {
      const q = (search?.value || '').trim().toLowerCase();
      let shown = 0;
      cards.forEach((card) => {
        const cats = (card.getAttribute('data-res-cat') || '').split(/\s+/);
        const text = card.textContent.toLowerCase();
        const okCat = activeCat === 'all' || cats.includes(activeCat);
        const okQ = !q || text.includes(q);
        const visible = okCat && okQ;
        card.classList.toggle('d-none', !visible);
        if (visible) shown++;
      });
      if (empty) empty.classList.toggle('d-none', shown > 0);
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
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPress();
    initDocPreview();
    initResourceFilters();
  });
})();
