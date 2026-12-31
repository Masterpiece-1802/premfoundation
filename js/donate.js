/* ==========================================================================
   DONATE PAGE CONTROLLER
   Preserves live Razorpay checkout (rzp_live_G7vfI7oMd4pG4r) & Google Form
   donor logging + thank-you.html invoice generation. Fixes csr1.PDF casing,
   IFSC/branch copy bugs, and powers the new interactive quick-donate widget.
   ========================================================================== */
(function () {
  'use strict';

  const RAZORPAY_KEY = 'rzp_live_G7vfI7oMd4pG4r';
  const GOOGLE_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSct5HEKa6sFyYP8xDt54Ci470Lht9zMlJDrzjIXw9oxhJCROw/formResponse';

  const IMPACT_MAP = [
    { min: 50000, icon: 'fas fa-home', key: 'donate.impact_50000', en: 'Names a room permanently in your honour at Premangan Igatpuri.' },
    { min: 10000, icon: 'fas fa-graduation-cap', key: 'donate.impact_10000', en: 'Supports rural children\'s education and school essentials.' },
    { min: 5000, icon: 'fas fa-heartbeat', key: 'donate.impact_5000', en: 'Helps fund rural education, health camps, and tree plantation.' },
    { min: 2500, icon: 'fas fa-tshirt', key: 'donate.impact_2500', en: 'Provides clothing and essential care items for children & elders.' },
    { min: 1000, icon: 'fas fa-utensils', key: 'donate.impact_1000', en: 'Sponsors nutritious meals for families in need.' },
    { min: 100, icon: 'fas fa-heart', key: 'donate.impact_500', en: 'Supports urgent community welfare and Premangan daily needs.' }
  ];

  const CERTS = {
    '80g': {
      title: '80G Tax Exemption Certificate (Form 107)',
      pdf: '/certificates/80g.pdf',
      fields: [
        ['URN / Approval No.', 'AACTP1680M26PN02'],
        ['Order Date', '19 Sep 2026'],
        ['Validity (5 Years)', 'TY 2025-26 to 2029-30'],
        ['Section', '354(3)(a), Income-tax Act, 2025']
      ],
      desc: 'Renewed 80G approval issued by CIT (Exemption), Pune (DIN: ITBA/EXM/F/EXM55/2026-27/1093663092(1)). Eligible donations qualify for 50% tax deduction.'
    },
    '12a': {
      title: '12A / 12AB Registration (Form 10AD)',
      pdf: '/certificates/12a.pdf',
      fields: [
        ['URN / Reg. No.', 'AACTP1680M26PN01'],
        ['Order Date', '22 Aug 2026'],
        ['Validity (10 Years)', 'AY 2027-28 to 2036-37'],
        ['Section', '12AB(1)(b), Income Tax Act, 1961']
      ],
      desc: 'Renewed 10-year charitable trust tax-exemption registration issued by CIT (Exemption), Pune (DIN: ITBA/EXM/F/EXM44/2026-27/1092472514(1)).'
    },
    'darpan': {
      title: 'NITI Aayog Darpan ID',
      pdf: '/certificates/darpan.pdf',
      fields: [
        ['Darpan ID', 'MH/2017/0118695'],
        ['Status', 'Active'],
        ['Act', 'Societies Registration Act, 1860']
      ],
      desc: 'Official recognition of Prem Foundation on the NITI Aayog NGO Darpan portal, Government of India.'
    },
    'csr': {
      title: 'CSR-1 Compliance Certificate',
      pdf: '/certificates/csr1.PDF',
      fields: [
        ['Registration Number', 'CSR00000768'],
        ['Eligibility', 'All CSR Activities'],
        ['Reporting', 'Annual Audited']
      ],
      desc: 'Approved to undertake Corporate Social Responsibility (CSR) initiatives in partnership with companies across India.'
    },
    'registration': {
      title: 'Public Trust Registration',
      pdf: '/certificates/registration.pdf',
      fields: [
        ['Registration Number', 'F/13525/NASHIK'],
        ['Registered On', '21 Feb 2012'],
        ['Governing Act', 'Maharashtra Public Trusts Act, 1950']
      ],
      desc: 'Legally registered public charitable trust operating transparently since 2012.'
    },
    'pan': {
      title: 'e-PAN Card (Income Tax Dept.)',
      pdf: '/certificates/pan.pdf',
      fields: [
        ['PAN Number', 'AACTP1680M'],
        ['Incorporated On', '21 Feb 2012'],
        ['Entity Name', 'PREM Foundation']
      ],
      desc: 'Permanent Account Number card issued by the Income Tax Department, Government of India, in the name of PREM (Participatory Research and Environment Management) Foundation.'
    },
    'pt': {
      title: 'Professional Tax Registration (Form I-A)',
      pdf: '/certificates/pt-registration.pdf',
      fields: [
        ['Certificate Number', '27181875635P'],
        ['Effective From', '09 Jun 2021'],
        ['Authority', 'Maharashtra Sales Tax Dept.']
      ],
      desc: 'Employer registration certificate under the Maharashtra State Tax on Professions, Trades, Callings and Employment Act, 1975.'
    },
    'namechange': {
      title: 'Charity Commissioner Name-Change Order',
      pdf: '/certificates/change-report-name-change.pdf',
      fields: [
        ['Change Report No.', 'C.R. No. 1606/2020'],
        ['Order Date', '30 Mar 2021'],
        ['Trust Reg. No.', 'F/13525/NASHIK']
      ],
      desc: 'Official judgment by the Assistant Charity Commissioner, Nashik Region, approving the name update from Prem Bahuuddeshiya Sanstha to Prem (Participatory Research and Environment Management) Foundation.'
    }
  };

  function getImpactText(amount) {
    const lang = window.pfGetLang ? window.pfGetLang() : 'en';
    const match = IMPACT_MAP.find((x) => amount >= x.min) || IMPACT_MAP[IMPACT_MAP.length - 1];
    const dict = lang !== 'en' && window.PF_I18N && window.PF_I18N[lang];
    return {
      icon: match.icon,
      text: (dict && dict[match.key]) || match.en
    };
  }

  function openDonationModal({ amount, title, type, isPremanganRoom }) {
    const modal = document.getElementById('donationModal');
    if (!modal) return;
    document.getElementById('amount').value = amount || 1000;
    document.getElementById('donation-type').value = type || 'General Donation';
    document.getElementById('donation-title').textContent = title || 'Complete Your Donation';
    document.getElementById('premangan-field').style.display = isPremanganRoom ? 'block' : 'none';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    document.querySelectorAll('.pf-modal-overlay').forEach((m) => m.classList.remove('active'));
    document.body.style.overflow = '';
  }

  function openCertModal(key) {
    const cert = CERTS[key];
    if (!cert) return;
    document.getElementById('cert-modal-title').textContent = cert.title;
    const grid = cert.fields
      .map(
        ([lbl, val]) => `<div class="cert-detail-item"><strong>${lbl}</strong><span>${val}</span></div>`
      )
      .join('');
    document.getElementById('cert-modal-content').innerHTML = `<div class="cert-details-grid">${grid}</div><p class="mb-0" style="color:var(--pf-text-secondary)">${cert.desc}</p>`;
    document.getElementById('cert-pdf-link').href = cert.pdf;
    document.getElementById('certModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function processRazorpay() {
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const rawAmt = parseFloat(document.getElementById('amount').value);
    const pan = document.getElementById('pan').value.trim().toUpperCase();
    const roomName = document.getElementById('room-name').value.trim();
    const baseDonationType = document.getElementById('donation-type').value;
    const isAnonymous = Boolean(document.getElementById('anonymous-donor')?.checked);
    const donationType = isAnonymous ? `${baseDonationType} [Anonymous Donor]` : baseDonationType;

    if (!name || !email || !phone || isNaN(rawAmt)) {
      window.pfToast('Please fill all required fields.', 'fas fa-exclamation-circle');
      return;
    }
    if (rawAmt < 100) {
      window.pfToast('Minimum donation amount is ₹100.', 'fas fa-exclamation-circle');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      window.pfToast('Please enter a valid email address.', 'fas fa-exclamation-circle');
      return;
    }
    if (typeof window.Razorpay === 'undefined') {
      window.pfToast('Payment gateway is loading — please try again in a moment.', 'fas fa-spinner');
      return;
    }

    const rzp = new window.Razorpay({
      key: RAZORPAY_KEY,
      amount: Math.round(rawAmt * 100),
      currency: 'INR',
      name: 'Prem Foundation',
      description: donationType || 'Donation',
      image: '/images/logo.jpg',
      handler: function (response) {
        submitDonationLog({
          name,
          email,
          phone,
          amount: rawAmt,
          pan,
          roomName,
          paymentId: response.razorpay_payment_id,
          donationType,
          anonymous: isAnonymous,
          razorpayOrderId: response.razorpay_order_id,
          razorpaySignature: response.razorpay_signature
        });
      },
      prefill: { name, email, contact: phone },
      theme: { color: '#1e40af' }
    });

    rzp.on('payment.failed', function (response) {
      window.pfToast('Payment failed: ' + (response.error?.description || 'Please try again'), 'fas fa-times-circle');
    });
    rzp.open();
  }

  function submitDonationLog(formData) {
    const params = new URLSearchParams();
    params.append('entry.166682115', formData.name);
    params.append('entry.896540183', formData.email);
    params.append('entry.1672727099', formData.phone);
    params.append('entry.672957603', formData.amount);
    params.append('entry.797974295', formData.pan || '');
    params.append('entry.949170270', formData.paymentId);
    params.append('entry.10645470', formData.donationType);
    if (formData.roomName) params.append('entry.12345678', formData.roomName);

    fetch(GOOGLE_FORM_URL, { method: 'POST', body: params, mode: 'no-cors' })
      .then(() => {
        sessionStorage.setItem('donationData', JSON.stringify(formData));
        window.location.href = '/thank-you';
      })
      .catch((err) => {
        sessionStorage.setItem('donationError', err.message);
        sessionStorage.setItem('donationData', JSON.stringify(formData));
        window.location.href = '/thank-you';
      });
  }

  function init() {
    const customInput = document.getElementById('custom-amount');
    const impactBox = document.getElementById('impactPreviewText');
    const impactIcon = document.getElementById('impactPreviewIcon');
    const chips = document.querySelectorAll('.amount-chip');
    const occasionPills = document.querySelectorAll('.occasion-pill');
    const dedWrap = document.getElementById('dedicationInputWrap');
    const dedInput = document.getElementById('dedication-name');
    let selectedOccasion = 'General Support';

    function updateImpact(val) {
      const amt = Math.max(0, parseFloat(val) || 0);
      const info = getImpactText(amt);
      if (impactBox) impactBox.textContent = info.text;
      if (impactIcon) impactIcon.className = info.icon;
    }

    occasionPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        occasionPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        selectedOccasion = pill.getAttribute('data-occasion') || 'General Support';
        if (dedWrap) {
          const isGeneral = selectedOccasion === 'General Support';
          dedWrap.classList.toggle('d-none', isGeneral);
          if (!isGeneral && dedInput) dedInput.focus();
        }
      });
    });

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        const val = chip.getAttribute('data-preset');
        if (customInput) customInput.value = val;
        updateImpact(val);
      });
    });

    if (customInput) {
      customInput.addEventListener('input', () => {
        chips.forEach((c) => c.classList.toggle('active', c.getAttribute('data-preset') === customInput.value));
        updateImpact(customInput.value);
      });
      updateImpact(customInput.value || 1000);
    }

    document.addEventListener('pf:langchange', () => {
      updateImpact(customInput ? customInput.value : 1000);
    });

    // Quick donation form submit
    const quickForm = document.getElementById('custom-donation-form');
    if (quickForm) {
      quickForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amt = parseFloat(customInput.value);
        if (isNaN(amt) || amt < 100) {
          window.pfToast('Minimum donation amount is ₹100.', 'fas fa-exclamation-circle');
          return;
        }
        const honoree = (dedInput && dedInput.value.trim()) || '';
        const baseType = amt >= 50000 ? 'Premangan Room Naming' : 'Custom Donation';
        const fullType =
          selectedOccasion !== 'General Support'
            ? `${baseType} — ${selectedOccasion}${honoree ? ` (${honoree})` : ''}`
            : baseType;
        openDonationModal({
          amount: amt,
          title: amt >= 50000 ? 'Name a Room at Premangan' : 'Complete Your Donation',
          type: fullType,
          isPremanganRoom: amt >= 50000
        });
      });
    }

    // Campaign buttons & room naming button
    document.querySelectorAll('[data-donate-amount]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const isRoom = btn.hasAttribute('data-premangan-room');
        openDonationModal({
          amount: btn.getAttribute('data-donate-amount'),
          title: btn.getAttribute('data-donate-title') || 'Complete Your Donation',
          type: btn.getAttribute('data-donate-type') || 'General Donation',
          isPremanganRoom: isRoom
        });
      });
    });

    // View Toggle (Cards vs Table)
    const cardsBtn = document.getElementById('viewCardsBtn');
    const tableBtn = document.getElementById('viewTableBtn');
    const cardsWrap = document.getElementById('campaignsCardsView');
    const tableWrap = document.getElementById('campaignsTableView');
    if (cardsBtn && tableBtn && cardsWrap && tableWrap) {
      cardsBtn.addEventListener('click', () => {
        cardsBtn.classList.add('active');
        tableBtn.classList.remove('active');
        cardsWrap.classList.remove('d-none');
        tableWrap.classList.add('d-none');
      });
      tableBtn.addEventListener('click', () => {
        tableBtn.classList.add('active');
        cardsBtn.classList.remove('active');
        tableWrap.classList.remove('d-none');
        cardsWrap.classList.add('d-none');
      });
    }

    // Legacy Room Naming Gallery
    const mainImgs = document.querySelectorAll('#legacyGalleryStage img');
    const thumbs = document.querySelectorAll('.legacy-thumb');
    let cur = 0;
    let timer;
    function showImg(i) {
      if (!mainImgs.length) return;
      mainImgs[cur].classList.remove('active');
      if (thumbs[cur]) thumbs[cur].classList.remove('active');
      cur = (i + mainImgs.length) % mainImgs.length;
      mainImgs[cur].classList.add('active');
      if (thumbs[cur]) thumbs[cur].classList.add('active');
    }
    if (mainImgs.length) {
      timer = setInterval(() => showImg(cur + 1), 3800);
      thumbs.forEach((th, idx) => {
        th.addEventListener('click', () => {
          clearInterval(timer);
          showImg(idx);
          timer = setInterval(() => showImg(cur + 1), 3800);
        });
      });
      mainImgs.forEach((img) => {
        img.addEventListener('click', () => {
          const lb = document.getElementById('donateLightbox');
          document.getElementById('donateLightboxImg').src = img.getAttribute('data-full') || img.src;
          lb.classList.add('active');
          document.body.style.overflow = 'hidden';
        });
      });
    }

    // Copy buttons
    document.querySelectorAll('[data-copy-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.pfCopy(btn.getAttribute('data-copy-text'), btn.getAttribute('data-copy-msg') || 'Copied!');
      });
    });

    // Certification modals
    document.querySelectorAll('[data-cert]').forEach((btn) => {
      btn.addEventListener('click', () => openCertModal(btn.getAttribute('data-cert')));
    });

    // Modal closing
    document.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });
    document.querySelectorAll('.pf-modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeAllModals();
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Razorpay submit button
    const rzpBtn = document.getElementById('razorpay-btn');
    if (rzpBtn) rzpBtn.addEventListener('click', processRazorpay);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
