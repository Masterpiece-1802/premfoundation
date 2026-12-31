import { jsonRes } from '../_lib/auth.js';

const MAX_BODY_BYTES = 128 * 1024;
const ALLOWED_RECIPIENT = 'premfoundation2012@gmail.com';

function sanitizeStr(v, maxLen = 4000) {
  return String(v ?? '').trim().slice(0, maxLen);
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function onRequestPost({ request, env }) {
  try {
    const contentLen = Number(request.headers.get('content-length') || 0);
    if (contentLen > MAX_BODY_BYTES) {
      return jsonRes({ ok: false, error: 'Payload too large' }, 413);
    }

    const ct = (request.headers.get('content-type') || '').toLowerCase();
    let payload = {};
    if (ct.includes('application/json')) {
      payload = await request.json();
    } else if (ct.includes('multipart/form-data') || ct.includes('application/x-www-form-urlencoded')) {
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) {
        if (typeof v === 'string') payload[k] = v;
      }
    } else {
      return jsonRes({ ok: false, error: 'Unsupported content type' }, 415);
    }

    // Honeypot check — pretend success silently for bots
    if (sanitizeStr(payload._honey, 100)) {
      return jsonRes({ ok: true, savedToDb: false, emailSent: true, refId: 'OK' });
    }

    const refId = sanitizeStr(payload.Reference_ID || `PF-${Date.now()}`, 64);
    const formType = sanitizeStr(refId.split('-')[0] || 'GENERAL', 24).toUpperCase();
    const name = sanitizeStr(payload.Name || payload['Donor Name'] || payload.name, 160);
    const email = sanitizeStr(payload.Email || payload.email, 200);
    const phone = sanitizeStr(payload.Phone || payload.phone, 40);
    const subject = sanitizeStr(payload._subject || payload.Subject || `Website Inquiry (${refId})`, 200);

    // Strip internal control fields before archiving
    const clean = {};
    for (const [k, v] of Object.entries(payload)) {
      if (k.startsWith('_')) continue;
      clean[sanitizeStr(k, 80)] = sanitizeStr(v, 3000);
    }

    let savedToDb = false;
    if (env.DB) {
      await env.DB
        .prepare(
          `INSERT OR IGNORE INTO inquiries (ref_id, form_type, name, email, phone, subject, payload_json, email_sent, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`
        )
        .bind(refId, formType, name, email, phone, subject, JSON.stringify(clean))
        .run();
      savedToDb = true;
    }

    // Build clean plain-text + HTML message bodies
    const textLines = Object.entries(clean).map(([k, v]) => `${k}: ${v}`);
    const htmlRows = Object.entries(clean)
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;width:32%">${escapeHtml(k)}</td><td style="padding:8px 12px;border:1px solid #e2e8f0">${escapeHtml(v)}</td></tr>`
      )
      .join('');
    const mailSubject = `[${refId}] ${subject}`;
    const mailText = textLines.join('\n');
    const mailHtml = `<div style="font-family:Arial,sans-serif;max-width:640px;color:#0f172a"><h2 style="margin:0 0 12px;color:#0c2b59">${escapeHtml(subject)}</h2><p style="margin:0 0 16px;font-size:13px;color:#475569">Reference ID: <strong>${escapeHtml(refId)}</strong> • Form Type: <strong>${escapeHtml(formType)}</strong></p><table style="border-collapse:collapse;width:100%;font-size:14px">${htmlRows}</table><p style="margin:18px 0 0;font-size:12px;color:#64748b">Archived automatically in Prem Foundation D1 database • View in /admin</p></div>`;

    // Primary: private companion Worker Service Binding `MAILER` (Cloudflare Email Service — 100% free!)
    let emailSent = false;
    let emailError = null;
    if (env.MAILER && typeof env.MAILER.fetch === 'function') {
      try {
        const mRes = await env.MAILER.fetch('https://mailer.internal/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: mailSubject,
            text: mailText,
            html: mailHtml,
            replyTo: email || undefined
          })
        });
        const mJson = await mRes.json().catch(() => ({}));
        if (mRes.ok && mJson.ok) {
          emailSent = true;
        } else {
          emailError = mJson.code || mJson.error || `HTTP ${mRes.status}`;
          console.error('MAILER service error:', emailError);
        }
      } catch (err) {
        emailError = err && err.message ? err.message : 'MAILER_FETCH_FAILED';
        console.error('MAILER fetch error:', emailError);
      }
    } else if (env.EMAIL && typeof env.EMAIL.send === 'function') {
      try {
        await env.EMAIL.send({
          to: env.CONTACT_TO_EMAIL || ALLOWED_RECIPIENT,
          from: { email: env.CONTACT_FROM_EMAIL || 'noreply@premfoundation.co.in', name: 'Prem Foundation Website' },
          subject: mailSubject,
          text: mailText,
          html: mailHtml,
          ...(email ? { replyTo: email } : {})
        });
        emailSent = true;
      } catch (err) {
        emailError = err && err.code ? String(err.code) : 'EMAIL_SEND_FAILED';
        console.error('EMAIL binding error:', emailError);
      }
    }

    if (emailSent && env.DB) {
      await env.DB.prepare('UPDATE inquiries SET email_sent = 1 WHERE ref_id = ?').bind(refId).run();
    }

    return jsonRes({ ok: true, refId, savedToDb, emailSent, ...(emailError ? { emailFallback: true } : {}) });
  } catch (err) {
    console.error('contact POST error', err);
    return jsonRes({ ok: false, error: 'Failed to process inquiry' }, 500);
  }
}
