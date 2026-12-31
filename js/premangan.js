/* ==========================================================================
   PREMANGAN PAGE CONTROLLER
   Lazy gallery (all 103 real images), smooth testimonials carousel,
   deduplicated Razorpay admission & Igatpuri support handlers.
   ========================================================================== */
(function () {
  'use strict';

  const RAZORPAY_KEY = 'rzp_live_G7vfI7oMd4pG4r';
  const ADMISSION_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdVhNxlid7b7g5iI56wyYODn9xYmfD0T3nm-Bsse89dtK3yCA/formResponse';
  const DONATION_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSct5HEKa6sFyYP8xDt54Ci470Lht9zMlJDrzjIXw9oxhJCROw/formResponse';

  // Exact gallery files populated via script data attribute or fallback list
  function getGalleryFiles() {
    const el = document.getElementById('pmGalleryData');
    if (el) {
      try {
        return JSON.parse(el.textContent);
      } catch (e) {}
    }
    return [];
  }

  function openLightbox(src, caption) {
    const modalEl = document.getElementById('pmLightbox');
    const img = document.getElementById('pmLightboxImg');
    const cap = document.getElementById('pmLightboxCaption');
    if (!modalEl || !img) return;
    img.src = src;
    img.alt = caption || 'Premangan Old Age Home photo';
    if (cap) cap.textContent = caption || '';
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  function initGallery() {
    const grid = document.getElementById('pmGalleryGrid');
    const loadBtn = document.getElementById('pmLoadMoreGallery');
    const files = getGalleryFiles();
    if (!grid || !files.length) return;

    const BATCH = 12;
    let shown = 0;

    function renderBatch() {
      const next = files.slice(shown, shown + BATCH);
      const frag = document.createDocumentFragment();
      next.forEach((fn, i) => {
        const src = `/images/premangan/gallery/${fn}`;
        const stem = fn.replace(/\.[^.]+$/, '');
        const thumb = `/images/thumbs/premangan/${stem}.webp`;
        const tile = document.createElement('div');
        tile.className = 'pm-gallery-tile';
        tile.innerHTML = `<img src="${thumb}" alt="Life at Premangan Photo ${shown + i + 1}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${src}'">`;
        tile.addEventListener('click', () => openLightbox(src, `Life at Premangan — Photo ${shown + i + 1}`));
        frag.appendChild(tile);
      });
      grid.appendChild(frag);
      shown += next.length;
      if (loadBtn) {
        if (shown >= files.length) {
          loadBtn.style.display = 'none';
        } else {
          loadBtn.innerHTML = `<i class="fas fa-images me-2"></i>Show More Photos (${files.length - shown} more)`;
        }
      }
    }

    renderBatch();
    if (loadBtn) loadBtn.addEventListener('click', renderBatch);

    // Facility & Igatpuri image enlarge
    document.querySelectorAll('[data-pm-lightbox]').forEach((img) => {
      img.addEventListener('click', () => openLightbox(img.getAttribute('data-full') || img.src, img.alt));
    });
  }

  function initTestimonials() {
    const track = document.getElementById('pmTestTrack');
    const dotsWrap = document.getElementById('pmTestDots');
    const prevBtn = document.getElementById('pmTestPrev');
    const nextBtn = document.getElementById('pmTestNext');
    if (!track) return;

    const slides = track.querySelectorAll('.pm-test-slide');
    if (!slides.length) return;
    let cur = 0;
    let timer;

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach((_, idx) => {
        const d = document.createElement('button');
        d.type = 'button';
        d.className = `pm-test-dot ${idx === 0 ? 'active' : ''}`;
        d.setAttribute('aria-label', `Show testimonial ${idx + 1}`);
        d.addEventListener('click', () => { go(idx); restart(); });
        dotsWrap.appendChild(d);
      });
    }

    function go(i) {
      cur = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${cur * 100}%)`;
      if (dotsWrap) {
        dotsWrap.querySelectorAll('.pm-test-dot').forEach((d, idx) => d.classList.toggle('active', idx === cur));
      }
    }

    function restart() {
      clearInterval(timer);
      timer = setInterval(() => go(cur + 1), 6500);
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { go(cur - 1); restart(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { go(cur + 1); restart(); });

    // Touch swipe support
    let startX = 0;
    track.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 45) {
        go(dx < 0 ? cur + 1 : cur - 1);
        restart();
      }
    }, { passive: true });

    restart();
  }

  window.showForm = function (type) {
    const quick = document.getElementById('quickInquiryForm');
    const adm = document.getElementById('admissionFormCard');
    if (quick) quick.style.display = type === 'quickInquiry' ? 'block' : 'none';
    if (adm) adm.style.display = type === 'admissionForm' ? 'block' : 'none';
    const target = type === 'quickInquiry' ? quick : adm;
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  window.hideForms = function () {
    const quick = document.getElementById('quickInquiryForm');
    const adm = document.getElementById('admissionFormCard');
    if (quick) quick.style.display = 'none';
    if (adm) adm.style.display = 'none';
  };

  function initAdmissionPayment() {
    const btn = document.getElementById('proceedToPayment');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const name = document.getElementById('residentName')?.value.trim();
      const age = document.getElementById('residentAge')?.value.trim();
      const applicantName = document.getElementById('applicantName')?.value.trim() || name;
      const relationship = document.getElementById('relationship')?.value || 'Self';
      const email = document.getElementById('applicantEmail')?.value.trim();
      const phone = document.getElementById('applicantPhone')?.value.trim();
      const medical = document.getElementById('medicalHistory')?.value.trim() || '';
      const agreed = document.getElementById('termsAgreement')?.checked;
      const selected = document.querySelector('input[name="roomType"]:checked');

      if (!name || !age || !email || !phone || !selected) {
        window.pfToast('Please complete all required fields.', 'fas fa-exclamation-circle');
        return;
      }
      if (!agreed) {
        window.pfToast('Please agree to the admission terms to continue.', 'fas fa-exclamation-circle');
        return;
      }
      if (typeof window.Razorpay === 'undefined') {
        window.pfToast('Payment gateway loading, please retry.', 'fas fa-spinner');
        return;
      }

      const isPrivate = selected.value.toLowerCase().includes('private');
      const amount = isPrivate ? 30000 : 12000;
      const roomType = selected.value;

      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY,
        amount: amount * 100,
        currency: 'INR',
        name: 'Premangan Old Age Home',
        description: `Admission Deposit — ${roomType}`,
        image: '/images/logo.jpg',
        handler: (response) => {
          const formData = {
            name,
            age,
            applicantName,
            relationship,
            email,
            phone,
            medical,
            roomType,
            amount,
            paymentId: response.razorpay_payment_id
          };
          const params = new URLSearchParams();
          params.append('entry.216524354', name);
          params.append('entry.1452510851', age);
          params.append('entry.336406862', email);
          params.append('entry.877248708', phone);
          params.append('entry.1104142093', medical);
          params.append('entry.203018693', roomType);
          params.append('entry.2115019961', response.razorpay_payment_id);
          params.append('entry.619486999', String(amount));

          fetch(ADMISSION_FORM_URL, { method: 'POST', body: params, mode: 'no-cors' })
            .finally(() => {
              sessionStorage.setItem('premanganData', JSON.stringify(formData));
              window.location.href = '/thank-you';
            });
        },
        prefill: { name: applicantName, email, contact: phone },
        theme: { color: '#1e40af' }
      });
      rzp.on('payment.failed', (r) => {
        window.pfToast('Payment failed: ' + (r.error?.description || 'Please retry'), 'fas fa-times-circle');
      });
      rzp.open();
    });
  }

  function initIgatpuriDonation() {
    const form = document.getElementById('newPremanganForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('donorName').value.trim();
      const email = document.getElementById('donorEmail').value.trim();
      const phone = document.getElementById('donorPhone').value.trim();
      const amount = parseFloat(document.getElementById('donationAmount').value);
      const roomName = document.getElementById('igaRoomName').value.trim();

      if (!name || !email || !phone || isNaN(amount) || amount < 100) {
        window.pfToast('Please fill valid details (min ₹100).', 'fas fa-exclamation-circle');
        return;
      }
      if (typeof window.Razorpay === 'undefined') {
        window.pfToast('Payment gateway loading, please retry.', 'fas fa-spinner');
        return;
      }
      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY,
        amount: Math.round(amount * 100),
        currency: 'INR',
        name: 'Premangan Igatpuri',
        description: 'New Premangan Project Support',
        image: '/images/logo.jpg',
        handler: (response) => {
          const formData = {
            name,
            email,
            phone,
            amount,
            roomName,
            paymentId: response.razorpay_payment_id,
            donationType: 'New Premangan Project - Igatpuri'
          };
          const params = new URLSearchParams();
          params.append('entry.166682115', name);
          params.append('entry.896540183', email);
          params.append('entry.1672727099', phone);
          params.append('entry.672957603', String(amount));
          params.append('entry.797974295', response.razorpay_payment_id);
          params.append('entry.10645470', 'New Premangan Project - Igatpuri');
          if (roomName) params.append('entry.12345678', roomName);

          fetch(DONATION_FORM_URL, { method: 'POST', body: params, mode: 'no-cors' })
            .finally(() => {
              sessionStorage.setItem('donationData', JSON.stringify(formData));
              window.location.href = '/thank-you';
            });
        },
        prefill: { name, email, contact: phone },
        theme: { color: '#0f766e' }
      });
      rzp.open();
    });
  }

  function initFallingLeaves() {
    const wrap = document.getElementById('pmFallingLeaves');
    if (!wrap) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const classes = ['lf-amber', 'lf-gold', 'lf-green'];
    for (let i = 0; i < 16; i++) {
      const leaf = document.createElement('span');
      leaf.className = `pm-leaf ${classes[i % 3]}`;
      const size = 10 + (i % 5) * 2.5;
      leaf.style.left = `${(i * 6.4) % 98}%`;
      leaf.style.width = `${size}px`;
      leaf.style.height = `${size}px`;
      leaf.style.animationDuration = `${9 + (i % 6) * 2.2}s`;
      leaf.style.animationDelay = `-${(i * 1.4) % 11}s`;
      wrap.appendChild(leaf);
    }
  }

  function initIgatpuriMiniGallery() {
    const imgs = document.querySelectorAll('#pmIgaMiniGallery .gallery-image');
    if (imgs.length < 2) return;
    let idx = 0;
    setInterval(() => {
      imgs[idx].classList.remove('active');
      idx = (idx + 1) % imgs.length;
      imgs[idx].classList.add('active');
    }, 3400);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initGallery();
    initTestimonials();
    initAdmissionPayment();
    initIgatpuriDonation();
    initFallingLeaves();
    initIgatpuriMiniGallery();
  });
})();
