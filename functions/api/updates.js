import { verifyAdminSession, jsonRes } from '../_lib/auth.js';

function cleanStr(v, maxLen = 4000) {
  return String(v ?? '').trim().slice(0, maxLen);
}

export async function onRequestGet({ env }) {
  if (!env.DB) return jsonRes({ ok: false, error: 'Database not bound' }, 503);
  try {
    const { results } = await env.DB
      .prepare(
        'SELECT id, title, description, date, location, image_url, images_json, category, created_at, updated_at FROM activities ORDER BY date DESC, created_at DESC LIMIT 200'
      )
      .all();
    const items = (results || []).map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      date: r.date,
      location: r.location || '',
      imageUrl: r.image_url || '',
      images: r.images_json ? JSON.parse(r.images_json) : [],
      category: r.category || 'general',
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));
    return jsonRes({ ok: true, items });
  } catch (err) {
    console.error('updates GET error', err);
    return jsonRes({ ok: false, error: 'Failed to load updates' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await verifyAdminSession(request, env))) return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const id = cleanStr(body.id || crypto.randomUUID(), 64);
  const title = cleanStr(body.title, 200);
  const description = cleanStr(body.description, 5000);
  const date = cleanStr(body.date || new Date().toISOString().slice(0, 10), 32);
  if (!title || !description) return jsonRes({ ok: false, error: 'Title and description required' }, 400);

  const images = Array.isArray(body.images) ? body.images.slice(0, 12) : [];
  await env.DB
    .prepare(
      `INSERT INTO activities (id, title, description, date, location, image_url, images_json, category, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(
      id,
      title,
      description,
      date,
      cleanStr(body.location, 200),
      cleanStr(body.imageUrl || images[0] || '', 1000),
      JSON.stringify(images),
      cleanStr(body.category || 'general', 60)
    )
    .run();
  return jsonRes({ ok: true, id }, 201);
}

export async function onRequestPut({ request, env }) {
  if (!(await verifyAdminSession(request, env))) return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const id = cleanStr(body.id, 64);
  const title = cleanStr(body.title, 200);
  const description = cleanStr(body.description, 5000);
  if (!id || !title || !description) return jsonRes({ ok: false, error: 'Missing required fields' }, 400);
  const images = Array.isArray(body.images) ? body.images.slice(0, 12) : [];
  await env.DB
    .prepare(
      `UPDATE activities SET title=?, description=?, date=?, location=?, image_url=?, images_json=?, category=?, updated_at=datetime('now') WHERE id=?`
    )
    .bind(
      title,
      description,
      cleanStr(body.date, 32),
      cleanStr(body.location, 200),
      cleanStr(body.imageUrl || images[0] || '', 1000),
      JSON.stringify(images),
      cleanStr(body.category || 'general', 60),
      id
    )
    .run();
  return jsonRes({ ok: true, id });
}

export async function onRequestDelete({ request, env }) {
  if (!(await verifyAdminSession(request, env))) return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
  const url = new URL(request.url);
  const id = cleanStr(url.searchParams.get('id'), 64);
  if (!id) return jsonRes({ ok: false, error: 'id required' }, 400);
  await env.DB.prepare('DELETE FROM activities WHERE id = ?').bind(id).run();
  return jsonRes({ ok: true, id });
}
