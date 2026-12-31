import { jsonRes } from '../_lib/auth.js';

const BOT_UA_RE = /bot|crawl|spider|slurp|mediapartners|lighthouse|pagespeed|headless|pingdom|uptime|monitor|curl|wget|python|httpie|preview|whatsapp|facebookexternalhit|twitterbot|telegrambot|linkedinbot|discordbot/i;

export async function onRequestGet({ env }) {
  if (!env.DB) return jsonRes({ ok: false, error: 'Database not bound' }, 503);
  try {
    const row = await env.DB
      .prepare('SELECT value FROM site_counters WHERE key = ?')
      .bind('visitors_total')
      .first();
    return jsonRes({ ok: true, total: row ? Number(row.value) : 2620 });
  } catch (err) {
    console.error('visitors GET error', err);
    return jsonRes({ ok: false, error: 'Counter unavailable' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: 'Database not bound' }, 503);
  try {
    const ua = request.headers.get('user-agent') || '';
    if (!ua || BOT_UA_RE.test(ua)) {
      const row = await env.DB
        .prepare('SELECT value FROM site_counters WHERE key = ?')
        .bind('visitors_total')
        .first();
      return jsonRes({ ok: true, total: row ? Number(row.value) : 2620, filtered: true });
    }

    const row = await env.DB
      .prepare(
        `INSERT INTO site_counters (key, value, updated_at)
         VALUES ('visitors_total', 2621, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = value + 1, updated_at = datetime('now')
         RETURNING value`
      )
      .first();
    return jsonRes({ ok: true, total: row ? Number(row.value) : 2621 });
  } catch (err) {
    console.error('visitors POST error', err);
    return jsonRes({ ok: false, error: 'Counter unavailable' }, 500);
  }
}
