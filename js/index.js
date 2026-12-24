/* ==========================================================================
   HOME PAGE — FAST, ZERO-THRASH GALLERY & FIREBASE VISITOR COUNTER
   ========================================================================== */
(function () {
  'use strict';

  const PHOTO_COUNT = 305;
  const VIDEO_COUNT = 16;

  function initHomeGallery() {
    const stage = document.getElementById('homeGalleryStage');
    const strip = document.getElementById('homeThumbStrip');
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

    function buildItems(type) {
      const list = [];
      const count = type === 'photos' ? PHOTO_COUNT : VIDEO_COUNT;
      for (let i = 1; i <= count; i++) {
        list.push({
          type,
          path: type === 'photos' ? `/images/journey/${i}.jpeg` : `/videos/journey/${i}.mp4`,
          caption:
            type === 'photos' && i >= 273
              ? `Organic Farming & NARI Company Meeting — Photo ${i}`
              : `${type === 'photos' ? 'Journey Photo' : 'Event Video'} ${i}`
        });
      }
      return list;
    }

    function showSlide(idx) {
      const slides = stage.querySelectorAll('.pf-slide');
      const thumbs = strip.querySelectorAll('.pf-thumb');
      if (!slides.length) return;
      if (slides[activeIdx]) slides[activeIdx].classList.remove('active');
      if (thumbs[activeIdx]) thumbs[activeIdx].classList.remove('active');
      activeIdx = (idx + slides.length) % slides.length;
      slides[activeIdx].classList.add('active');
      if (thumbs[activeIdx]) {
        thumbs[activeIdx].classList.add('active');
        thumbs[activeIdx].scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      }
    }

    function startAuto() {
      clearInterval(autoplayTimer);
      if (mode === 'photos') {
        autoplayTimer = setInterval(() => showSlide(activeIdx + 1), 4200);
      }
    }

    function render(type) {
      mode = type;
      activeIdx = 0;
      items = buildItems(type);
      const previewSlice = items.slice(0, type === 'photos' ? 18 : 6);

      stage.innerHTML = '';
      strip.innerHTML = '';

      previewSlice.forEach((item, idx) => {
        const slide = document.createElement('div');
        slide.className = `pf-slide ${idx === 0 ? 'active' : ''}`;
        if (item.type === 'videos') {
          slide.innerHTML = `
            <video muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;">
              <source src="${item.path}" type="video/mp4">
            </video>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;">
              <span style="width:68px;height:68px;border-radius:50%;background:rgba(6,11,24,0.68);border:2px solid #f0c048;display:flex;align-items:center;justify-content:center;color:#ffd66b;font-size:1.5rem;">
                <i class="fas fa-play" style="margin-left:3px;"></i>
              </span>
            </div>
            <div class="pf-slide-caption">${item.caption}</div>
          `;
        } else {
          slide.innerHTML = `
            <img src="${item.path}" alt="${item.caption}" loading="${idx === 0 ? 'eager' : 'lazy'}" decoding="async">
            <div class="pf-slide-caption">${item.caption}</div>
          `;
        }
        slide.addEventListener('click', () => openLightbox(item));
        stage.appendChild(slide);

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = `pf-thumb ${idx === 0 ? 'active' : ''}`;
        thumb.setAttribute('aria-label', item.caption);
        thumb.innerHTML =
          item.type === 'videos'
            ? `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#ffd66b;"><i class="fas fa-play"></i></div>`
            : `<img src="${item.path}" alt="${item.caption}" loading="lazy" decoding="async">`;
        thumb.addEventListener('click', () => {
          showSlide(idx);
          startAuto();
        });
        strip.appendChild(thumb);
      });

      if (btnPhotos && btnVideos) {
        btnPhotos.className = type === 'photos' ? 'pf-btn pf-btn-gold' : 'pf-btn pf-btn-ghost-light';
        btnVideos.className = type === 'videos' ? 'pf-btn pf-btn-gold' : 'pf-btn pf-btn-ghost-light';
      }
      startAuto();
    }

    function openLightbox(item) {
      const content = document.getElementById('lightboxContent');
      const dl = document.getElementById('downloadMedia');
      const modalEl = document.getElementById('mediaLightbox');
      if (!content || !modalEl || typeof bootstrap === 'undefined') return;
      if (item.type === 'videos') {
        content.innerHTML = `<video src="${item.path}" controls autoplay playsinline class="w-100 rounded" style="max-height:80vh;"></video>`;
      } else {
        content.innerHTML = `<img src="${item.path}" alt="${item.caption}" class="img-fluid rounded mx-auto d-block" style="max-height:82vh;">`;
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
            try { v.pause(); v.src = ''; } catch (e) {}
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

      // Render first batch + load more button for instant performance
      const BATCH = 36;
      let shown = 0;

      const appendBatch = () => {
        const next = items.slice(shown, shown + BATCH);
        const frag = document.createDocumentFragment();
        next.forEach((item) => {
          const col = document.createElement('div');
          col.className = 'col-6 col-md-4 col-lg-3';
          col.innerHTML = `
            <div class="position-relative rounded overflow-hidden" style="aspect-ratio:4/3;cursor:pointer;background:#0f172a;">
              ${
                item.type === 'videos'
                  ? `<div class="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-warning gap-2"><i class="fas fa-play-circle fa-2x"></i><small class="text-white">${item.caption}</small></div>`
                  : `<img src="${item.path}" alt="${item.caption}" loading="lazy" decoding="async" class="w-100 h-100" style="object-fit:cover;">`
              }
            </div>
          `;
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

    if (btnPrev) btnPrev.addEventListener('click', () => { showSlide(activeIdx - 1); startAuto(); });
    if (btnNext) btnNext.addEventListener('click', () => { showSlide(activeIdx + 1); startAuto(); });
    if (btnPhotos) btnPhotos.addEventListener('click', () => { if (mode !== 'photos') render('photos'); });
    if (btnVideos) btnVideos.addEventListener('click', () => { if (mode !== 'videos') render('videos'); });
    if (btnViewAll) btnViewAll.addEventListener('click', openAllModal);

    render('photos');
  }

  function initVisitorCounter() {
    const el = document.getElementById('visitorCounter');
    if (!el || typeof window.firebase === 'undefined') return;
    try {
      const cfg = {
        apiKey: 'AIzaSyAt37YeGbaMSZVqYyzm7IgDsRzmwccYZsk',
        authDomain: 'prem-1802.firebaseapp.com',
        databaseURL: 'https://prem-1802-default-rtdb.asia-southeast1.firebasedatabase.app',
        projectId: 'prem-1802',
        storageBucket: 'prem-1802.firebasestorage.app',
        messagingSenderId: '713300815317',
        appId: '1:713300815317:web:defa02a5c3804c70b5a15c',
        measurementId: 'G-5BYKKN4NQ7'
      };
      if (!window.firebase.apps.length) window.firebase.initializeApp(cfg);
      const ref = window.firebase.database().ref('visitors/total');
      ref.transaction((v) => (v || 0) + 1);
      ref.on(
        'value',
        (snap) => {
          const val = snap.val();
          const out = el.querySelector('.counter-value');
          if (out && val !== null) out.textContent = Number(val).toLocaleString('en-IN');
        },
        () => {
          const out = el.querySelector('.counter-value');
          if (out) out.textContent = '10,000+';
        }
      );
    } catch (e) {
      const out = el.querySelector('.counter-value');
      if (out) out.textContent = '10,000+';
    }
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
