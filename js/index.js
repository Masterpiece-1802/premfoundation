/* ==========================================================================
   HOME PAGE — FAST, SAFARI-SAFE GALLERY & CLOUDFLARE D1 VISITOR COUNTER
   ========================================================================== */
(function () {
  'use strict';

  const PHOTO_COUNT = 305;
  const VIDEO_COUNT = 16;

  function initHomeGallery() {
    const stage = document.getElementById('homeGalleryStage');
    const strip = document.getElementById('homeThumbStrip');
    const box = stage ? stage.closest('.pf-gallery-box') : null;
    const btnPhotos = document.getElementById('showPhotos');
    const btnVideos = document.getElementById('showVideos');
    const btnViewAll = document.getElementById('viewAllMedia');
    const btnPrev = document.getElementById('homeGalleryPrev');
    const btnNext = document.getElementById('homeGalleryNext');
    if (!stage || !strip) return;

    let mode = 'photos';
    let items = [];
    let activeIdx = 0;
    let autoplayTimer = null;
    let paused = false;

    function buildItems(type) {
      const list = [];
      const count = type === 'photos' ? PHOTO_COUNT : VIDEO_COUNT;
      if (type === 'photos') {
        // Show freshest highlights first in the hero stage while keeping all 305 in modal
        for (let i = 273; i <= PHOTO_COUNT; i++) {
          list.push({
            type,
            path: `/images/journey/${i}.jpeg`,
            thumb: `/images/thumbs/journey/${i}.webp`,
            caption: `Rural Women Livelihood & Community Action — Photo ${i}`
          });
        }
        for (let i = 1; i < 273; i++) {
          list.push({
            type,
            path: `/images/journey/${i}.jpeg`,
            thumb: `/images/thumbs/journey/${i}.webp`,
            caption: `Prem Foundation Journey — Photo ${i}`
          });
        }
      } else {
        for (let i = 1; i <= count; i++) {
          list.push({
            type,
            path: `/videos/journey/${i}.mp4`,
            caption: `Event Video ${i}`
          });
        }
      }
      return list;
    }

    function ensureSlideLoaded(slide) {
      if (!slide) return;
      const img = slide.querySelector('img');
      if (img) {
        if (img.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src;
        img.loading = 'eager';
        img.decoding = 'sync';
      }
    }

    function showSlide(idx) {
      const slides = stage.querySelectorAll('.pf-slide');
      const thumbs = strip.querySelectorAll('.pf-thumb');
      if (!slides.length) return;
      if (slides[activeIdx]) slides[activeIdx].classList.remove('active');
      if (thumbs[activeIdx]) thumbs[activeIdx].classList.remove('active');
      activeIdx = (idx + slides.length) % slides.length;
      ensureSlideLoaded(slides[activeIdx]);
      ensureSlideLoaded(slides[(activeIdx + 1) % slides.length]);
      slides[activeIdx].classList.add('active');
      if (thumbs[activeIdx]) {
        thumbs[activeIdx].classList.add('active');
        // Scroll ONLY the horizontal thumbnail strip — NEVER the main page window!
        const th = thumbs[activeIdx];
        const targetLeft = th.offsetLeft - (strip.clientWidth / 2) + (th.offsetWidth / 2);
        try {
          strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        } catch (e) {
          strip.scrollLeft = Math.max(0, targetLeft);
        }
      }
    }

    function startAuto() {
      clearInterval(autoplayTimer);
      if (mode === 'photos' && !paused) {
        autoplayTimer = setInterval(() => showSlide(activeIdx + 1), 4500);
      }
    }

    function render(type) {
      mode = type;
      activeIdx = 0;
      items = buildItems(type);
      const previewSlice = items.slice(0, type === 'photos' ? 20 : 8);

      stage.innerHTML = '';
      strip.innerHTML = '';

      previewSlice.forEach((item, idx) => {
        const slide = document.createElement('div');
        slide.className = `pf-slide ${idx === 0 ? 'active' : ''}`;
        if (item.type === 'videos') {
          const vid = document.createElement('video');
          vid.muted = true;
          vid.playsInline = true;
          vid.setAttribute('playsinline', '');
          vid.setAttribute('muted', '');
          vid.preload = 'metadata';
          vid.src = `${item.path}#t=0.5`;
          vid.style.cssText = 'width:100%;height:100%;object-fit:cover;background:#0a142d;';
          slide.appendChild(vid);

          const playWrap = document.createElement('div');
          playWrap.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;background:linear-gradient(to top,rgba(6,11,24,0.45),rgba(6,11,24,0.1));';
          playWrap.innerHTML = '<span style="width:68px;height:68px;border-radius:50%;background:rgba(6,11,24,0.72);border:2px solid #f5c451;display:flex;align-items:center;justify-content:center;color:#ffd66b;font-size:1.45rem;box-shadow:0 12px 30px rgba(0,0,0,0.45);"><i class="fas fa-play" style="margin-left:3px;"></i></span>';
          slide.appendChild(playWrap);

          const cap = document.createElement('div');
          cap.className = 'pf-slide-caption';
          cap.textContent = item.caption;
          slide.appendChild(cap);
        } else {
          const img = document.createElement('img');
          img.src = item.path;
          img.alt = item.caption;
          img.loading = idx < 2 ? 'eager' : 'lazy';
          img.decoding = idx < 2 ? 'sync' : 'async';
          if (idx === 0) img.setAttribute('fetchpriority', 'high');
          img.onerror = () => {
            slide.style.background = 'linear-gradient(135deg,#0d1b3e,#1e3a8a)';
            img.style.opacity = '0';
          };
          slide.appendChild(img);

          const cap = document.createElement('div');
          cap.className = 'pf-slide-caption';
          cap.textContent = item.caption;
          slide.appendChild(cap);
        }
        slide.addEventListener('click', () => openLightbox(item));
        stage.appendChild(slide);

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = `pf-thumb ${idx === 0 ? 'active' : ''}`;
        thumb.setAttribute('aria-label', item.caption);
        if (item.type === 'videos') {
          thumb.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#ffd66b;"><i class="fas fa-play"></i></div>';
        } else {
          const timg = document.createElement('img');
          timg.src = item.thumb || item.path;
          timg.alt = item.caption;
          timg.loading = idx < 6 ? 'eager' : 'lazy';
          timg.decoding = 'async';
          timg.onerror = () => { timg.onerror = null; timg.src = item.path; };
          thumb.appendChild(timg);
        }
        thumb.addEventListener('click', () => {
          showSlide(idx);
          startAuto();
        });
        strip.appendChild(thumb);
      });

      if (btnPhotos && btnVideos) {
        btnPhotos.className = type === 'photos' ? 'pf-btn pf-btn-gold' : 'pf-btn pf-btn-ghost-light';
        btnVideos.className = type === 'videos' ? 'pf-btn pf-btn-gold' : 'pf-btn pf-btn-ghost-light';
        btnPhotos.setAttribute('aria-pressed', String(type === 'photos'));
        btnVideos.setAttribute('aria-pressed', String(type === 'videos'));
      }
      startAuto();
    }

    function openLightbox(item) {
      const content = document.getElementById('lightboxContent');
      const dl = document.getElementById('downloadMedia');
      const modalEl = document.getElementById('mediaLightbox');
      if (!content || !modalEl || typeof bootstrap === 'undefined') return;
      if (item.type === 'videos') {
        content.innerHTML = `<video src="${item.path}" controls autoplay playsinline class="w-100 rounded-4" style="max-height:80vh;background:#000;"></video>`;
      } else {
        content.innerHTML = `<img src="${item.path}" alt="${item.caption}" class="img-fluid rounded-4 mx-auto d-block" style="max-height:82vh;">`;
      }
      if (dl) {
        dl.onclick = () => {
          const a = document.createElement('a');
          a.href = item.path;
          a.download = item.path.split('/').pop();
          a.click();
        };
      }
      const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
      modalEl.addEventListener(
        'hidden.bs.modal',
        () => {
          const v = content.querySelector('video');
          if (v) {
            try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
          }
          content.innerHTML = '';
        },
        { once: true }
      );
      modal.show();
    }

    function openAllModal() {
      const grid = document.getElementById('allMediaGrid');
      const modalEl = document.getElementById('allMediaModal');
      if (!grid || !modalEl || typeof bootstrap === 'undefined') return;
      grid.innerHTML = '';

      const BATCH = 36;
      let shown = 0;

      const appendBatch = () => {
        const next = items.slice(shown, shown + BATCH);
        const frag = document.createDocumentFragment();
        next.forEach((item) => {
          const col = document.createElement('div');
          col.className = 'col-6 col-md-4 col-lg-3';
          if (item.type === 'videos') {
            col.innerHTML = `<div class="position-relative rounded-3 overflow-hidden" style="aspect-ratio:4/3;cursor:pointer;background:linear-gradient(135deg,#0f172a,#1e3a8a);border:1px solid rgba(245,196,81,0.35);"><div class="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-warning gap-2"><i class="fas fa-play-circle fa-2x"></i><small class="text-white fw-semibold">${item.caption}</small></div></div>`;
          } else {
            col.innerHTML = `<div class="position-relative rounded-3 overflow-hidden" style="aspect-ratio:4/3;cursor:pointer;background:#0f172a;"><img src="${item.thumb || item.path}" alt="${item.caption}" loading="lazy" decoding="async" class="w-100 h-100" style="object-fit:cover;" onerror="this.onerror=null;this.src='${item.path}'"></div>`;
          }
          col.addEventListener('click', () => {
            bootstrap.Modal.getInstance(modalEl)?.hide();
            openLightbox(item);
          });
          frag.appendChild(col);
        });
        grid.appendChild(frag);
        shown += next.length;
        const moreBtn = document.getElementById('loadMoreJourneyMedia');
        if (moreBtn) {
          moreBtn.style.display = shown < items.length ? 'inline-flex' : 'none';
          moreBtn.textContent = `Load More (${items.length - shown} remaining)`;
        }
      };

      appendBatch();
      const moreWrap = document.getElementById('loadMoreJourneyWrap');
      if (moreWrap) {
        moreWrap.innerHTML = '';
        if (items.length > BATCH) {
          const b = document.createElement('button');
          b.id = 'loadMoreJourneyMedia';
          b.type = 'button';
          b.className = 'pf-btn pf-btn-gold mt-3';
          b.textContent = `Load More (${items.length - shown} remaining)`;
          b.addEventListener('click', appendBatch);
          moreWrap.appendChild(b);
        }
      }
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }

    if (box) {
      box.addEventListener('mouseenter', () => { paused = true; clearInterval(autoplayTimer); });
      box.addEventListener('mouseleave', () => { paused = false; startAuto(); });
    }
    if (btnPrev) btnPrev.addEventListener('click', (e) => { e.stopPropagation(); showSlide(activeIdx - 1); startAuto(); });
    if (btnNext) btnNext.addEventListener('click', (e) => { e.stopPropagation(); showSlide(activeIdx + 1); startAuto(); });
    if (btnPhotos) btnPhotos.addEventListener('click', () => { if (mode !== 'photos') render('photos'); });
    if (btnVideos) btnVideos.addEventListener('click', () => { if (mode !== 'videos') render('videos'); });
    if (btnViewAll) btnViewAll.addEventListener('click', openAllModal);

    render('photos');
  }

  function initVisitorCounter() {
    const el = document.getElementById('visitorCounter');
    if (!el) return;
    const out = el.querySelector('.counter-value');

    let alreadyCounted = false;
    try {
      alreadyCounted = sessionStorage.getItem('pf_visited') === '1';
    } catch (e) {}

    // Primary: Cloudflare D1 atomic counter (/api/visitors) — session-deduplicated + bot-filtered!
    fetch('/api/visitors', {
      method: alreadyCounted ? 'GET' : 'POST',
      headers: { Accept: 'application/json' }
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('non-200'))))
      .then((data) => {
        if (data && data.ok && data.total !== undefined && out) {
          out.textContent = Number(data.total).toLocaleString('en-IN');
          if (!alreadyCounted) {
            try { sessionStorage.setItem('pf_visited', '1'); } catch (e) {}
          }
          return;
        }
        throw new Error('bad payload');
      })
      .catch(() => {
        if (out) out.textContent = '2,620+';
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initHomeGallery();
      initVisitorCounter();
    });
  } else {
    initHomeGallery();
    initVisitorCounter();
  }
})();
