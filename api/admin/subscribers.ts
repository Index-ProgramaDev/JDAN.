import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../_lib/auth.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { sendError, sendJson } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, email, created_at
        FROM subscribers
        ORDER BY created_at DESC
      `;
      return sendJson(res, 200, { items: rows });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query.id === 'string' ? req.query.id : '';
      if (!id) return sendError(res, 400, 'ID é obrigatório.');

      await sql`DELETE FROM subscribers WHERE id = ${id}`;
      return sendJson(res, 200, { ok: true, id });
    }

    return sendError(res, 405, 'Método não permitido.');
  } catch (err) {
    console.error('Erro em /api/admin/subscribers:', err);
    return sendError(res, 500, 'Erro ao processar inscritos no Neon.');
  }
}
