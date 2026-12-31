/* ==========================================================================
   PREM FOUNDATION — UNIFIED EMAIL FORM HANDLER
   Powers Contact, Volunteer, Premangan Quick Inquiry, and Donation Query forms.
   Default: FormSubmit AJAX (active right now with zero setup!).
   Easily switch to Web3Forms, Formspree, or Cloudflare Pages Function anytime
   by changing FORM_CONFIG below.
   ========================================================================== */
(function () {
  'use strict';

  const FORM_CONFIG = {
    // Options: 'formsubmit' | 'web3forms' | 'formspree' | 'cloudflare'
    provider: 'formsubmit',
    formsubmitEmail: 'premfoundation2012@gmail.com',
    // Free alternative #1 (Recommended): https://web3forms.com (250/mo free, hides email, no ads)
    web3formsAccessKey: '',
    // Free alternative #2: https://formspree.io (50/mo free, dashboard & spam protection)
    formspreeEndpoint: '',
    // Free alternative #3: Cloudflare Pages Function (/functions/api/contact.js with Resend/Brevo)
    cloudflareEndpoint: '/api/contact'
  };

  window.PF_FORM_CONFIG = FORM_CONFIG;

  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  function getLang() {
    return document.documentElement.getAttribute('lang') || 'en';
  }

  const STRINGS = {
    en: {
      sending: 'Sending...',
      successTitle: 'Thank you! Your message has been received.',
      successBody: 'We have emailed your submission to Prem Foundation (premfoundation2012@gmail.com). Our team will get back to you shortly.',
      refLabel: 'Reference ID:',
      sendAnother: 'Send Another Message',
      errTitle: 'Could not submit right now',
      errBody: 'Please try again in a moment, or contact us directly via WhatsApp or email.',
      emailBtn: 'Send via Email App',
      waBtn: 'Chat on WhatsApp',
      fileTooBig: 'One or more attached files exceed the 5 MB limit.',
      invalidEmail: 'Please enter a valid email address.',
      invalidPhone: 'Please enter a valid 10-digit phone number.',
      requiredMsg: 'Please fill in all required fields.'
    },
    hi: {
      sending: 'भेजा जा रहा है...',
      successTitle: 'धन्यवाद! आपका संदेश प्राप्त हो गया है।',
      successBody: 'आपका संदेश प्रेम फाउंडेशन (premfoundation2012@gmail.com) को ईमेल कर दिया गया है। हमारी टीम शीघ्र ही आपसे संपर्क करेगी।',
      refLabel: 'संदर्भ क्रमांक:',
      sendAnother: 'एक और संदेश भेजें',
      errTitle: 'अभी सबमिट नहीं हो सका',
      errBody: 'कृपया कुछ देर बाद पुनः प्रयास करें या व्हाट्सएप अथवा ईमेल से सीधे संपर्क करें।',
      emailBtn: 'ईमेल ऐप से भेजें',
      waBtn: 'व्हाट्सएप पर संपर्क करें',
      fileTooBig: 'संलग्न फ़ाइल 5 MB की सीमा से बड़ी है।',
      invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
      invalidPhone: 'कृपया मान्य 10 अंकों का फ़ोन नंबर दर्ज करें।',
      requiredMsg: 'कृपया सभी आवश्यक फ़ील्ड भरें।'
    },
    mr: {
      sending: 'पाठवले जात आहे...',
      successTitle: 'धन्यवाद! तुमचा संदेश मिळाला आहे.',
      successBody: 'तुमचा संदेश प्रेम फाउंडेशन (premfoundation2012@gmail.com) ला ईमेल केला आहे. आमची टीम लवकरच तुमच्याशी संपर्क साधेल.',
      refLabel: 'संदर्भ क्रमांक:',
      sendAnother: 'दुसरा संदेश पाठवा',
      errTitle: 'सध्या सबमिट होऊ शकले नाही',
      errBody: 'कृपया थोड्या वेळाने पुन्हा प्रयत्न करा किंवा व्हॉट्सअॅप अथवा ईमेलद्वारे थेट संपर्क साधा.',
      emailBtn: 'ईमेल अॅपवरून पाठवा',
      waBtn: 'व्हॉट्सअॅपवर संपर्क साधा',
      fileTooBig: 'जोडलेली फाईल 5 MB मर्यादेपेक्षा मोठी आहे.',
      invalidEmail: 'कृपया वैध ईमेल पत्ता प्रविष्ट करा.',
      invalidPhone: 'कृपया वैध 10 अंकी फोन नंबर प्रविष्ट करा.',
      requiredMsg: 'कृपया सर्व आवश्यक माहिती भरा.'
    }
  };

  function getEndpoint() {
    switch (FORM_CONFIG.provider) {
      case 'web3forms':
        if (FORM_CONFIG.web3formsAccessKey) return 'https://api.web3forms.com/submit';
        break;
      case 'formspree':
        if (FORM_CONFIG.formspreeEndpoint) return FORM_CONFIG.formspreeEndpoint;
        break;
      case 'cloudflare':
        if (FORM_CONFIG.cloudflareEndpoint) return FORM_CONFIG.cloudflareEndpoint;
        break;
      default:
        break;
    }
    return `https://formsubmit.co/ajax/${FORM_CONFIG.formsubmitEmail}`;
  }

  function makeRefId(prefix) {
    const now = new Date();
    const d = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const r = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${d}-${r}`;
  }

  function validateForm(form, t) {
    let valid = true;
    form.querySelectorAll('[required]').forEach((field) => {
      if (field.type === 'checkbox') {
        if (!field.checked) {
          field.classList.add('is-invalid');
          valid = false;
        } else {
          field.classList.remove('is-invalid');
        }
        return;
      }
      const val = (field.value || '').trim();
      if (!val) {
        field.classList.add('is-invalid');
        valid = false;
      } else {
        field.classList.remove('is-invalid');
      }
    });

    if (!valid) return t.requiredMsg;

    const emailField = form.querySelector('input[type="email"]');
    if (emailField && emailField.value.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim())) {
        emailField.classList.add('is-invalid');
        return t.invalidEmail;
      }
    }

    const phoneField = form.querySelector('input[type="tel"]');
    if (phoneField && phoneField.value.trim()) {
      const digits = phoneField.value.replace(/\D/g, '');
      if (digits.length < 10) {
        phoneField.classList.add('is-invalid');
        return t.invalidPhone;
      }
    }

    const fileInputs = form.querySelectorAll('input[type="file"]');
    for (const fi of fileInputs) {
      for (const file of fi.files || []) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          return t.fileTooBig;
        }
      }
    }

    return null;
  }

  function renderFeedback(form, type, details) {
    const t = STRINGS[getLang()] || STRINGS.en;
    const prev = form.parentElement.querySelector('.pf-form-feedback');
    if (prev) prev.remove();

    const box = document.createElement('div');
    box.className = `pf-form-feedback ${type === 'success' ? 'is-success' : 'is-error'}`;
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');

    if (type === 'success') {
      box.innerHTML = `
        <div class="pf-feedback-head">
          <div class="pf-feedback-icon"><i class="fas fa-check"></i></div>
          <div>
            <h4 class="h5 mb-1 fw-bold">${escapeHtml(details.title || t.successTitle)}</h4>
            <div class="small" style="color:var(--pf-text-muted)">${escapeHtml(t.refLabel)} <span class="pf-feedback-ref">${escapeHtml(details.refId)}</span></div>
          </div>
        </div>
        <p class="mb-3">${escapeHtml(details.body || t.successBody)}</p>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="pf-btn pf-btn-outline pf-reset-btn" style="padding:8px 18px;font-size:0.88rem;min-height:40px">
            <i class="fas fa-redo"></i> ${escapeHtml(t.sendAnother)}
          </button>
          <a href="https://wa.me/919970559373" target="_blank" rel="noopener noreferrer" class="pf-btn" style="background:#16a34a;color:#fff;padding:8px 18px;font-size:0.88rem;min-height:40px">
            <i class="fab fa-whatsapp"></i> ${escapeHtml(t.waBtn)}
          </a>
        </div>
      `;
      form.style.display = 'none';
      form.parentElement.appendChild(box);
      box.querySelector('.pf-reset-btn').addEventListener('click', () => {
        form.reset();
        form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
        const preview = form.querySelector('#file-preview');
        if (preview) {
          preview.innerHTML = '';
          preview.classList.remove('active');
        }
        box.remove();
        form.style.display = '';
      });
    } else {
      const mailtoSub = encodeURIComponent(details.subject || 'Website Inquiry - Prem Foundation');
      const mailtoBody = encodeURIComponent(details.summary || '');
      box.innerHTML = `
        <div class="pf-feedback-head">
          <div class="pf-feedback-icon"><i class="fas fa-exclamation-triangle"></i></div>
          <div>
            <h4 class="h6 mb-0 fw-bold">${escapeHtml(details.title || t.errTitle)}</h4>
          </div>
        </div>
        <p class="mb-3 small">${escapeHtml(details.body || t.errBody)}</p>
        <div class="d-flex flex-wrap gap-2">
          <a href="mailto:${FORM_CONFIG.formsubmitEmail}?subject=${mailtoSub}&body=${mailtoBody}" class="pf-btn pf-btn-primary" style="padding:8px 16px;font-size:0.86rem;min-height:38px">
            <i class="fas fa-envelope"></i> ${escapeHtml(t.emailBtn)}
          </a>
          <a href="https://wa.me/919970559373?text=${mailtoBody}" target="_blank" rel="noopener noreferrer" class="pf-btn" style="background:#16a34a;color:#fff;padding:8px 16px;font-size:0.86rem;min-height:38px">
            <i class="fab fa-whatsapp"></i> ${escapeHtml(t.waBtn)}
          </a>
        </div>
      `;
      form.appendChild(box);
    }

    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bindForm(form) {
    if (form.dataset.pfBound === '1') return;
    form.dataset.pfBound = '1';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = STRINGS[getLang()] || STRINGS.en;

      const prevErr = form.querySelector('.pf-form-feedback.is-error');
      if (prevErr) prevErr.remove();

      const errorMsg = validateForm(form, t);
      if (errorMsg) {
        renderFeedback(form, 'error', { title: errorMsg, body: '' });
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin me-2"></i>${escapeHtml(t.sending)}`;
      }

      const refPrefix = form.getAttribute('data-ref-prefix') || 'PF';
      const refId = makeRefId(refPrefix);
      const formData = new FormData(form);
      formData.append('Reference_ID', refId);

      // Build plain-text fallback summary for mailto/WhatsApp if needed
      const lines = [];
      for (const [k, v] of formData.entries()) {
        if (k.startsWith('_') || v instanceof File) continue;
        if (String(v).trim()) lines.push(`${k}: ${v}`);
      }
      const summary = lines.join('\n');
      const subject = formData.get('_subject') || 'New Prem Foundation Form Submission';

      // Adapt payload if switched to Web3Forms
      if (FORM_CONFIG.provider === 'web3forms' && FORM_CONFIG.web3formsAccessKey) {
        formData.append('access_key', FORM_CONFIG.web3formsAccessKey);
        formData.append('subject', String(subject));
      }

      const hasFiles = Array.from(form.querySelectorAll('input[type="file"]')).some(
        (fi) => fi.files && fi.files.length > 0
      );

      try {
        // 1. Archive every inquiry safely to Cloudflare D1 (/api/contact) — free tier backup + optional CF Email Service send
        let cfEmailSent = false;
        let cfSaved = false;
        try {
          const cfObj = {};
          for (const [k, v] of formData.entries()) {
            if (!(v instanceof File)) cfObj[k] = v;
          }
          const cfRes = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(cfObj)
          });
          if (cfRes.ok) {
            const cfData = await cfRes.json();
            cfSaved = Boolean(cfData && cfData.savedToDb);
            cfEmailSent = Boolean(cfData && cfData.emailSent);
          }
        } catch (cfErr) {
          // Local preview or offline fallback — proceed directly to FormSubmit email delivery
        }

        let ok = cfEmailSent;
        if (!cfEmailSent) {
          const endpoint = getEndpoint();
          let response;

          if (FORM_CONFIG.provider === 'formsubmit' && !hasFiles) {
            const obj = {};
            for (const [k, v] of formData.entries()) {
              if (!(v instanceof File)) obj[k] = v;
            }
            obj._captcha = 'false';
            response = await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
              },
              body: JSON.stringify(obj)
            });
          } else {
            if (FORM_CONFIG.provider === 'formsubmit') {
              formData.append('_captcha', 'false');
            }
            response = await fetch(endpoint, {
              method: 'POST',
              headers: { Accept: 'application/json' },
              body: formData
            });
          }

          let data = {};
          try {
            data = await response.json();
          } catch (err) {}

          ok =
            (response.ok &&
              data.success !== false &&
              data.success !== 'false') || cfSaved;
        }

        if (ok) {
          renderFeedback(form, 'success', {
            refId,
            title: form.getAttribute(`data-success-title-${getLang()}`) || t.successTitle,
            body: form.getAttribute(`data-success-body-${getLang()}`) || t.successBody
          });
          if (window.pfToast) window.pfToast(t.successTitle, 'fas fa-check-circle');
        } else {
          throw new Error('Submission rejected');
        }
      } catch (err) {
        console.error('Form submit error:', err);
        renderFeedback(form, 'error', { subject, summary });
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHTML;
        }
      }
    });
  }

  function initForms() {
    document.querySelectorAll('form[data-pf-form]').forEach(bindForm);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initForms);
  } else {
    initForms();
  }
})();
