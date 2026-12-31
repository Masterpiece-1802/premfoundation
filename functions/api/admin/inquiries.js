import { verifyAdminSession, jsonRes } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  if (!(await verifyAdminSession(request, env))) {
    return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.DB) return jsonRes({ ok: false, error: 'Database not bound' }, 503);

  try {
    const url = new URL(request.url);
    const typeFilter = (url.searchParams.get('type') || '').trim().toUpperCase().slice(0, 24);
    const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 200), 1), 500);

    const where = [];
    const params = [];
    if (typeFilter && typeFilter !== 'ALL') {
      where.push('UPPER(form_type) = ?');
      params.push(typeFilter);
    }
    if (q) {
      where.push('(ref_id LIKE ? OR name LIKE ? OR email LIKE ? OR phone LIKE ? OR subject LIKE ? OR payload_json LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [{ results: rows }, { results: byTypeRows }, visitorRow, activityCountRow] = await Promise.all([
      env.DB.prepare(
        `SELECT id, ref_id, form_type, name, email, phone, subject, payload_json, email_sent, created_at
         FROM inquiries ${whereSql} ORDER BY created_at DESC LIMIT ?`
      )
        .bind(...params, limit)
        .all(),
      env.DB.prepare(
        `SELECT UPPER(form_type) AS form_type, COUNT(*) AS cnt FROM inquiries GROUP BY UPPER(form_type)`
      ).all(),
      env.DB.prepare('SELECT value FROM site_counters WHERE key = ?').bind('visitors_total').first(),
      env.DB.prepare('SELECT COUNT(*) AS cnt FROM activities').first()
    ]);

    const byType = {};
    let totalInquiries = 0;
    for (const r of byTypeRows || []) {
      const k = r.form_type || 'GENERAL';
      const c = Number(r.cnt || 0);
      byType[k] = c;
      totalInquiries += c;
    }

    const items = (rows || []).map((r) => {
      let payload = {};
      try {
        payload = JSON.parse(r.payload_json || '{}');
      } catch {}
      return {
        id: r.id,
        refId: r.ref_id,
        formType: (r.form_type || 'GENERAL').toUpperCase(),
        name: r.name || '',
        email: r.email || '',
        phone: r.phone || '',
        subject: r.subject || '',
        emailSent: Boolean(r.email_sent),
        payload,
        createdAt: r.created_at
      };
    });

    return jsonRes({
      ok: true,
      stats: {
        visitorsTotal: visitorRow ? Number(visitorRow.value) : 0,
        totalInquiries,
        activitiesCount: activityCountRow ? Number(activityCountRow.cnt) : 0,
        byType
      },
      items
    });
  } catch (err) {
    console.error('admin/inquiries GET error', err);
    return jsonRes({ ok: false, error: 'Failed to load inquiries' }, 500);
  }
}

export async function onRequestDelete({ request, env }) {
  if (!(await verifyAdminSession(request, env))) {
    return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.DB) return jsonRes({ ok: false, error: 'Database not bound' }, 503);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id') || 0);
  if (!Number.isInteger(id) || id <= 0) {
    return jsonRes({ ok: false, error: 'Valid numeric id required' }, 400);
  }
  await env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run();
  return jsonRes({ ok: true, id });
}
