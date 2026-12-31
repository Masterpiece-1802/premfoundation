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

const MAX_ATTEMPTS = 5;
const WINDOW_SEC = 15 * 60; // 15 minutes

async function ensureAttemptsTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS auth_attempts (
         ip_hash TEXT PRIMARY KEY,
         fail_count INTEGER NOT NULL DEFAULT 0,
         first_at INTEGER NOT NULL
       )`
    )
    .run();
}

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

  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await sha256Hex(`pf-auth:${clientIp}`);
  const nowSec = Math.floor(Date.now() / 1000);

  await ensureAttemptsTable(env.DB);
  const attempt = await env.DB
    .prepare('SELECT fail_count, first_at FROM auth_attempts WHERE ip_hash = ?')
    .bind(ipHash)
    .first();

  if (attempt && nowSec - Number(attempt.first_at) < WINDOW_SEC && Number(attempt.fail_count) >= MAX_ATTEMPTS) {
    const retryAfter = Math.max(1, WINDOW_SEC - (nowSec - Number(attempt.first_at)));
    return jsonRes(
      { ok: false, error: `Too many failed attempts. Try again in ${Math.ceil(retryAfter / 60)} min.` },
      429,
      { 'Retry-After': String(retryAfter) }
    );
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
    if (!attempt || nowSec - Number(attempt.first_at) >= WINDOW_SEC) {
      await env.DB
        .prepare('INSERT OR REPLACE INTO auth_attempts (ip_hash, fail_count, first_at) VALUES (?, 1, ?)')
        .bind(ipHash, nowSec)
        .run();
    } else {
      await env.DB
        .prepare('UPDATE auth_attempts SET fail_count = fail_count + 1 WHERE ip_hash = ?')
        .bind(ipHash)
        .run();
    }
    await new Promise((r) => setTimeout(r, 400));
    return jsonRes({ ok: false, error: 'Invalid passkey' }, 401);
  }

  // Success: reset failed counter & issue HttpOnly session cookie
  await env.DB.prepare('DELETE FROM auth_attempts WHERE ip_hash = ?').bind(ipHash).run();
  await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').bind(nowSec).run();

  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const expiresAt = nowSec + SESSION_TTL_SEC;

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
