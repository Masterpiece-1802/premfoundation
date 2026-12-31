/* Prem Foundation — Unified Inquiry Form Handler (Cloudflare D1 + Free MAILER Worker w/ Attachments) */
(function () {
  'use strict';

  const FORM_CONFIG = {
    provider: 'cloudflare',
    contactEmail: 'premfoundation2012@gmail.com',
    cloudflareEndpoint: '/api/contact'
  };
  window.PF_FORM_CONFIG = FORM_CONFIG;

  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
  const MAX_FILES = 3;

  function getLang() {
    return document.documentElement.getAttribute('lang') || 'en';
  }

  const STRINGS = {
    en: {
      sending: 'Sending...',
      successTitle: 'Thank you! Your message has been received.',
      successBody: 'We have emailed your submission to Prem Foundation (premfoundation2012@gmail.com) and archived it safely. Our team will get back to you shortly.',
      refLabel: 'Reference ID:',
      sendAnother: 'Send Another Message',
      errTitle: 'Could not submit right now',
      errBody: 'Please try again in a moment, or contact us directly via WhatsApp or email.',
      emailBtn: 'Send via Email App',
      waBtn: 'Chat on WhatsApp',
      fileTooBig: 'One or more attached files exceed the 5 MB limit (max 3 files).',
      invalidEmail: 'Please enter a valid email address.',
      invalidPhone: 'Please enter a valid 10-digit phone number.',
      requiredMsg: 'Please fill in all required fields.'
    },
    hi: {
      sending: 'भेजा जा रहा है...',
      successTitle: 'धन्यवाद! आपका संदेश प्राप्त हो गया है।',
      successBody: 'आपका संदेश प्रेम फाउंडेशन (premfoundation2012@gmail.com) को ईमेल व सुरक्षित रूप से दर्ज कर दिया गया है। हमारी टीम शीघ्र ही आपसे संपर्क करेगी।',
      refLabel: 'संदर्भ क्रमांक:',
      sendAnother: 'एक और संदेश भेजें',
      errTitle: 'अभी सबमिट नहीं हो सका',
      errBody: 'कृपया कुछ देर बाद पुनः प्रयास करें या व्हाट्सएप अथवा ईमेल से सीधे संपर्क करें।',
      emailBtn: 'ईमेल ऐप से भेजें',
      waBtn: 'व्हाट्सएप पर संपर्क करें',
      fileTooBig: 'संलग्न फ़ाइल 5 MB की सीमा से बड़ी है (अधिकतम 3 फ़ाइलें)।',
      invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
      invalidPhone: 'कृपया मान्य 10 अंकों का फ़ोन नंबर दर्ज करें।',
      requiredMsg: 'कृपया सभी आवश्यक फ़ील्ड भरें।'
    },
    mr: {
      sending: 'पाठवले जात आहे...',
      successTitle: 'धन्यवाद! तुमचा संदेश मिळाला आहे.',
      successBody: 'तुमचा संदेश प्रेम फाउंडेशन (premfoundation2012@gmail.com) ला ईमेल व सुरक्षितपणे जतन केला आहे. आमची टीम लवकरच तुमच्याशी संपर्क साधेल.',
      refLabel: 'संदर्भ क्रमांक:',
      sendAnother: 'दुसरा संदेश पाठवा',
      errTitle: 'सध्या सबमिट होऊ शकले नाही',
      errBody: 'कृपया थोड्या वेळाने पुन्हा प्रयत्न करा किंवा व्हॉट्सअॅप अथवा ईमेलद्वारे थेट संपर्क साधा.',
      emailBtn: 'ईमेल अॅपवरून पाठवा',
      waBtn: 'व्हॉट्सअॅपवर संपर्क साधा',
      fileTooBig: 'जोडलेली फाईल 5 MB मर्यादेपेक्षा मोठी आहे (कमाल 3 फाईल्स).',
      invalidEmail: 'कृपया वैध ईमेल पत्ता प्रविष्ट करा.',
      invalidPhone: 'कृपया वैध 10 अंकी फोन नंबर प्रविष्ट करा.',
      requiredMsg: 'कृपया सर्व आवश्यक माहिती भरा.'
    }
  };

  function makeRefId(prefix) {
    const now = new Date();
    const d = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const r = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${d}-${r}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function validateForm(form, t) {
    let valid = true;
    form.querySelectorAll('[required]').forEach((field) => {
      if (field.type === 'checkbox') {
        if (!field.checked) { field.classList.add('is-invalid'); valid = false; }
        else field.classList.remove('is-invalid');
        return;
      }
      if (!(field.value || '').trim()) { field.classList.add('is-invalid'); valid = false; }
      else field.classList.remove('is-invalid');
    });
    if (!valid) return t.requiredMsg;

    const emailField = form.querySelector('input[type="email"]');
    if (emailField && emailField.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim())) {
      emailField.classList.add('is-invalid');
      return t.invalidEmail;
    }

    const phoneField = form.querySelector('input[type="tel"]');
    if (phoneField && phoneField.value.trim() && phoneField.value.replace(/\D/g, '').length < 10) {
      phoneField.classList.add('is-invalid');
      return t.invalidPhone;
    }

    for (const fi of form.querySelectorAll('input[type="file"]')) {
      const files = Array.from(fi.files || []);
      if (files.length > MAX_FILES) return t.fileTooBig;
      for (const file of files) {
        if (file.size > MAX_FILE_SIZE_BYTES) return t.fileTooBig;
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
        if (preview) { preview.innerHTML = ''; preview.classList.remove('active'); }
        box.remove();
        form.style.display = '';
      });
    } else {
      const mailtoSub = encodeURIComponent(details.subject || 'Website Inquiry - Prem Foundation');
      const mailtoBody = encodeURIComponent(details.summary || '');
      box.innerHTML = `
        <div class="pf-feedback-head">
          <div class="pf-feedback-icon"><i class="fas fa-exclamation-triangle"></i></div>
          <div><h4 class="h6 mb-0 fw-bold">${escapeHtml(details.title || t.errTitle)}</h4></div>
        </div>
        <p class="mb-3 small">${escapeHtml(details.body || t.errBody)}</p>
        <div class="d-flex flex-wrap gap-2">
          <a href="mailto:${FORM_CONFIG.contactEmail}?subject=${mailtoSub}&body=${mailtoBody}" class="pf-btn pf-btn-primary" style="padding:8px 16px;font-size:0.86rem;min-height:38px">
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

      const lines = [];
      for (const [k, v] of formData.entries()) {
        if (k.startsWith('_') || v instanceof File) continue;
        if (String(v).trim()) lines.push(`${k}: ${v}`);
      }
      const summary = lines.join('\n');
      const subject = formData.get('_subject') || 'New Prem Foundation Form Submission';
      const hasFiles = Array.from(form.querySelectorAll('input[type="file"]')).some((fi) => fi.files && fi.files.length > 0);

      try {
        let response;
        if (hasFiles) {
          response = await fetch(FORM_CONFIG.cloudflareEndpoint, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: formData
          });
        } else {
          const obj = {};
          for (const [k, v] of formData.entries()) {
            if (!(v instanceof File)) obj[k] = v;
          }
          response = await fetch(FORM_CONFIG.cloudflareEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(obj)
          });
        }

        const data = await response.json().catch(() => ({}));
        if (response.ok && data && data.ok && (data.emailSent || data.savedToDb)) {
          renderFeedback(form, 'success', {
            refId,
            title: form.getAttribute(`data-success-title-${getLang()}`) || t.successTitle,
            body: form.getAttribute(`data-success-body-${getLang()}`) || t.successBody
          });
          if (window.pfToast) window.pfToast(t.successTitle, 'fas fa-check-circle');
        } else {
          throw new Error(data.error || 'Submission rejected');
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initForms);
  else initForms();
})();
