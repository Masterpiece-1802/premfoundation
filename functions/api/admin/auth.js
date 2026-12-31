import {
  sha256Hex,
  timingSafeEqualStr,
  generateSessionToken,
  makeSessionCookie,
  clearSessionCookie,
  parseCookie,
  verifyAdminSession,
  jsonRes,
  SESSION_TTL_SEC
} from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const configured = Boolean(env.ADMIN_PIN_HASH || env.ADMIN_PIN);
  const authenticated = await verifyAdminSession(request, env);
  return jsonRes({ ok: true, configured, authenticated });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: 'Database not bound' }, 503);
  const configuredHash = env.ADMIN_PIN_HASH || (env.ADMIN_PIN ? await sha256Hex(env.ADMIN_PIN) : '');
  if (!configuredHash) {
    return jsonRes({ ok: false, error: 'Admin secret not configured on Cloudflare yet.' }, 503);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ ok: false, error: 'Invalid JSON body' }, 400);
  }

  const pin = String(body.pin || '').trim();
  if (!pin || pin.length > 128) {
    return jsonRes({ ok: false, error: 'Passkey / PIN required' }, 400);
  }

  const providedHash = await sha256Hex(pin);
  if (!timingSafeEqualStr(providedHash, configuredHash.toLowerCase())) {
    // Brief delay to slow brute-force attempts
    await new Promise((r) => setTimeout(r, 400));
    return jsonRes({ ok: false, error: 'Invalid passkey' }, 401);
  }

  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = nowSec + SESSION_TTL_SEC;

  // Opportunistic cleanup of expired sessions
  await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').bind(nowSec).run();
  await env.DB
    .prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)')
    .bind(tokenHash, expiresAt)
    .run();

  return jsonRes(
    { ok: true, authenticated: true, expiresAt },
    200,
    { 'Set-Cookie': makeSessionCookie(token) }
  );
}

export async function onRequestDelete({ request, env }) {
  const token = parseCookie(request.headers.get('Cookie'));
  if (env.DB && token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return jsonRes({ ok: true, authenticated: false }, 200, { 'Set-Cookie': clearSessionCookie() });
}
