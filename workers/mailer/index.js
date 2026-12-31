// Private companion Worker for Prem Foundation Nashik (Workers Free tier).
// Exposed ONLY via Cloudflare Service Binding `MAILER` from Pages Functions (no public workers.dev route).
// Sends transactional inquiry emails (+ optional base64 attachments up to 5 MB each) to the verified destination address.

const DEFAULT_TO = 'premfoundation2012@gmail.com';
const DEFAULT_FROM = 'noreply@premfoundation.co.in';
const MAX_ATTACHMENTS = 3;
const MAX_ATT_B64_LEN = 7 * 1024 * 1024; // ~5 MB binary

function cleanStr(v, maxLen = 4000) {
  return String(v ?? '').trim().slice(0, maxLen);
}

function isValidEmail(addr) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr) && addr.length <= 200;
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'GET') {
      return jsonResponse({
        ok: true,
        service: 'premfoundation-mailer',
        emailBound: Boolean(env.EMAIL && typeof env.EMAIL.send === 'function'),
        supportsAttachments: true
      });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const to = DEFAULT_TO;
    const fromEmail = cleanStr(env.FROM_EMAIL || DEFAULT_FROM, 120);
    const subject = cleanStr(body.subject, 240).replace(/[\r\n]+/g, ' ');
    const text = cleanStr(body.text, 20000);
    const html = cleanStr(body.html, 40000);
    const replyToRaw = cleanStr(body.replyTo, 200).replace(/[\r\n]+/g, '');
    const replyTo = isValidEmail(replyToRaw) ? replyToRaw : undefined;

    if (!subject || (!text && !html)) {
      return jsonResponse({ ok: false, error: 'subject and text/html required' }, 400);
    }

    if (!env.EMAIL || typeof env.EMAIL.send !== 'function') {
      return jsonResponse({ ok: false, error: 'EMAIL binding unavailable' }, 503);
    }

    const safeAttachments = [];
    if (Array.isArray(body.attachments)) {
      for (const att of body.attachments.slice(0, MAX_ATTACHMENTS)) {
        if (!att || typeof att.content !== 'string' || !att.content) continue;
        if (att.content.length > MAX_ATT_B64_LEN) continue;
        const filename = cleanStr(att.filename || 'attachment', 140).replace(/[^\w.\- ()]/g, '_');
        const type = cleanStr(att.type || 'application/octet-stream', 100);
        safeAttachments.push({
          content: att.content,
          filename,
          type,
          disposition: 'attachment'
        });
      }
    }

    try {
      const msg = {
        to,
        from: { email: fromEmail, name: 'Prem Foundation Website' },
        subject,
        text: text || subject,
        html: html || `<pre>${text}</pre>`
      };
      if (replyTo) msg.replyTo = replyTo;
      if (safeAttachments.length) msg.attachments = safeAttachments;

      const res = await env.EMAIL.send(msg);
      console.log(JSON.stringify({ event: 'email_sent', subject, attachments: safeAttachments.length, messageId: res && res.messageId }));
      return jsonResponse({ ok: true, messageId: (res && res.messageId) || null, attachmentsSent: safeAttachments.length });
    } catch (err) {
      const code = err && err.code ? String(err.code) : 'SEND_ERROR';
      const message = err && err.message ? String(err.message) : String(err);
      console.error(JSON.stringify({ event: 'email_error', code, message }));
      return jsonResponse({ ok: false, code, error: message }, 502);
    }
  }
};
