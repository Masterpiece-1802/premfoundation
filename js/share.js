/* Prem Foundation — Share & QR Code Modal (WhatsApp EN/HI/MR, Native Share, Copy Link, QR Download) */
(function () {
  'use strict';

  const PRESETS = {
    home: {
      url: 'https://premfoundation.co.in/',
      qr: '/images/og/qr-home.png',
      qrName: 'Prem-Foundation-Nashik-QR.png',
      title: {
        en: 'Share Prem Foundation Nashik',
        hi: 'प्रेम फाउंडेशन नाशिक साझा करें',
        mr: 'प्रेम फाउंडेशन नाशिक शेअर करा'
      },
      msg: {
        en: 'Support Prem Foundation Nashik — serving communities since 2012 through Premangan Old Age Home, rural women empowerment, education & 50,000+ trees.',
        hi: 'प्रेम फाउंडेशन नाशिक का समर्थन करें — 2012 से प्रेमांगन वृद्धाश्रम, महिला सशक्तिकरण, शिक्षा और 50,000+ वृक्षारोपण में कार्यरत।',
        mr: 'प्रेम फाउंडेशन नाशिकला साथ द्या — 2012 पासून प्रेमांगन वृद्धाश्रम, महिला सक्षमीकरण, शिक्षण आणि 50,000+ वृक्षारोपणात कार्यरत.'
      }
    },
    premangan: {
      url: 'https://share.google/3KddYMRGu0en47bsY',
      pageUrl: 'https://premfoundation.co.in/premangan',
      qr: '/images/premangan/google-qr.png',
      qrName: 'Premangan-Google-QR.png',
      title: {
        en: 'Share Premangan Old Age Home (4.9★)',
        hi: 'प्रेमांगन वृद्धाश्रम साझा करें (4.9★)',
        mr: 'प्रेमांगन वृद्धाश्रम शेअर करा (4.9★)'
      },
      msg: {
        en: 'Premangan Old Age Home, Nashik (rated 4.9/5 on Google) — dignified 24/7 senior care, pure veg meals & loving warmth.',
        hi: 'प्रेमांगन वृद्धाश्रम, नाशिक (Google पर 4.9/5) — वरिष्ठ नागरिकों के लिए सम्मानजनक 24/7 देखभाल और सात्विक भोजन।',
        mr: 'प्रेमांगन वृद्धाश्रम, नाशिक (Google वर 4.9/5) — ज्येष्ठ नागरिकांसाठी सन्मानजनक 24/7 सेवा व सात्विक आहार.'
      }
    },
    donate: {
      url: 'https://premfoundation.co.in/donate',
      qr: '/images/og/qr-donate.png',
      qrName: 'Prem-Foundation-Donate-80G-QR.png',
      title: {
        en: 'Share 80G Donation Page',
        hi: '80G दान पृष्ठ साझा करें',
        mr: '80G देणगी पृष्ठ शेअर करा'
      },
      msg: {
        en: 'Make a tax-deductible (50% under 80G) donation to Prem Foundation Nashik. Every contribution supports seniors, tribal women & rural education.',
        hi: 'प्रेम फाउंडेशन नाशिक को 80G (50% कर छूट) दान दें। आपका सहयोग वरिष्ठ नागरिकों, महिला सशक्तिकरण व शिक्षा को सशक्त बनाता है।',
        mr: 'प्रेम फाउंडेशन नाशिकला 80G (50% कर सवलत) देणगी द्या. तुमची मदत ज्येष्ठ नागरिक, महिला सक्षमीकरण व शिक्षणासाठी वापरली जाते.'
      }
    }
  };

  let modalEl = null;

  function getLang() {
    const l = document.documentElement.getAttribute('lang');
    return (l === 'hi' || l === 'mr') ? l : 'en';
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'pfShareQrModal';
    modalEl.className = 'pf-search-overlay';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Share and QR code');
    modalEl.innerHTML = `
      <div class="pf-share-panel">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h3 class="h5 fw-bold mb-0" id="pfShareTitle">Share</h3>
          <button type="button" class="pf-search-close" id="pfShareClose" aria-label="Close"><i class="fas fa-times"></i></button>
        </div>
        <div class="pf-share-qr-wrap mb-3">
          <img id="pfShareQrImg" src="" alt="QR code" width="200" height="200" />
          <p class="small mb-0 mt-2" id="pfShareQrNote" style="color:var(--pf-text-muted)">Scan with any phone camera</p>
        </div>
        <div class="pf-share-actions">
          <a id="pfShareWa" href="#" target="_blank" rel="noopener noreferrer" class="pf-btn" style="background:#16a34a;color:#fff">
            <i class="fab fa-whatsapp"></i> WhatsApp
          </a>
          <button type="button" id="pfShareNative" class="pf-btn pf-btn-primary">
            <i class="fas fa-share-alt"></i> Share
          </button>
          <button type="button" id="pfShareCopy" class="pf-btn pf-btn-outline">
            <i class="fas fa-copy"></i> Copy Link
          </button>
          <a id="pfShareDl" href="#" download class="pf-btn pf-btn-gold">
            <i class="fas fa-download"></i> Save QR
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeShare();
    });
    modalEl.querySelector('#pfShareClose').addEventListener('click', closeShare);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalEl.classList.contains('is-open')) closeShare();
    });
    return modalEl;
  }

  function closeShare() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function openShare(presetKey) {
    const p = PRESETS[presetKey] || PRESETS.home;
    const lang = getLang();
    const shareUrl = p.pageUrl || p.url;
    const text = p.msg[lang] || p.msg.en;

    const m = ensureModal();
    m.querySelector('#pfShareTitle').textContent = p.title[lang] || p.title.en;
    const qrImg = m.querySelector('#pfShareQrImg');
    qrImg.src = p.qr;
    qrImg.alt = p.title[lang] || p.title.en;
    m.querySelector('#pfShareWa').href = `https://wa.me/?text=${encodeURIComponent(text + '\n' + p.url)}`;
    const dl = m.querySelector('#pfShareDl');
    dl.href = p.qr;
    dl.setAttribute('download', p.qrName);

    const copyBtn = m.querySelector('#pfShareCopy');
    copyBtn.onclick = () => {
      if (window.pfCopy) window.pfCopy(shareUrl, 'Link copied to clipboard!');
      else navigator.clipboard && navigator.clipboard.writeText(shareUrl);
    };

    const nativeBtn = m.querySelector('#pfShareNative');
    const actionsWrap = m.querySelector('.pf-share-actions');
    if (navigator.share) {
      nativeBtn.classList.remove('d-none');
      nativeBtn.onclick = () => navigator.share({ title: p.title.en, text, url: shareUrl }).catch(() => {});
      if (actionsWrap) actionsWrap.classList.remove('is-odd');
    } else {
      nativeBtn.classList.add('d-none');
      if (actionsWrap) actionsWrap.classList.add('is-odd');
    }

    m.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  window.pfOpenShare = openShare;

  function init() {
    document.querySelectorAll('[data-pf-share]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openShare(el.getAttribute('data-pf-share') || 'home');
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
