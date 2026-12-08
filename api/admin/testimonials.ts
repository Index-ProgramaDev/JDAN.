import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../_lib/auth.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { parseBody, sendError, sendJson } from '../_lib/http.js';

type TestimonialBody = {
  id?: string;
  nome?: string;
  empresa?: string;
  projeto?: string;
  servico?: string;
  texto?: string;
  print_url?: string;
  ordem?: number;
  ativo?: boolean;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, nome, empresa, projeto, servico, texto, print_url, ordem, ativo, created_at, updated_at
        FROM testimonials
        ORDER BY ordem ASC, created_at DESC
      `;
      return sendJson(res, 200, { items: rows });
    }

    if (req.method === 'POST') {
      const body = parseBody<TestimonialBody>(req);
      const nome = (body.nome || '').trim();
      if (!nome) {
        return sendError(res, 400, 'Nome do cliente é obrigatório.');
      }

      const id = (body.id || crypto.randomUUID()).trim();
      const empresa = (body.empresa || '').trim();
      const projeto = (body.projeto || '').trim();
      const servico = (body.servico || '').trim();
      const texto = (body.texto || '').trim();
      const printUrl = (body.print_url || '').trim();
      const ordem = Number.isFinite(Number(body.ordem)) ? Number(body.ordem) : 0;
      const ativo = body.ativo !== undefined ? Boolean(body.ativo) : true;

      const [created] = await sql`
        INSERT INTO testimonials (id, nome, empresa, projeto, servico, texto, print_url, ordem, ativo)
        VALUES (${id}, ${nome}, ${empresa}, ${projeto}, ${servico}, ${texto}, ${printUrl}, ${ordem}, ${ativo})
        RETURNING *
      `;

      return sendJson(res, 201, { item: created });
    }

    if (req.method === 'PUT') {
      const body = parseBody<TestimonialBody>(req);
      const id = (body.id || '').trim();
      const nome = (body.nome || '').trim();
      if (!id || !nome) {
        return sendError(res, 400, 'ID e nome são obrigatórios.');
      }

      const empresa = (body.empresa || '').trim();
      const projeto = (body.projeto || '').trim();
      const servico = (body.servico || '').trim();
      const texto = (body.texto || '').trim();
      const printUrl = (body.print_url || '').trim();
      const ordem = Number.isFinite(Number(body.ordem)) ? Number(body.ordem) : 0;
      const ativo = body.ativo !== undefined ? Boolean(body.ativo) : true;

      const [updated] = await sql`
        UPDATE testimonials
        SET
          nome = ${nome},
          empresa = ${empresa},
          projeto = ${projeto},
          servico = ${servico},
          texto = ${texto},
          print_url = ${printUrl},
          ordem = ${ordem},
          ativo = ${ativo},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      if (!updated) return sendError(res, 404, 'Depoimento não encontrado.');
      return sendJson(res, 200, { item: updated });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query.id === 'string' ? req.query.id : '';
      if (!id) return sendError(res, 400, 'ID é obrigatório.');

      await sql`DELETE FROM testimonials WHERE id = ${id}`;
      return sendJson(res, 200, { ok: true, id });
    }

    return sendError(res, 405, 'Método não permitido.');
  } catch (err) {
    console.error('Erro em /api/admin/testimonials:', err);
    return sendError(res, 500, 'Erro ao processar depoimentos no Neon.');
  }
}
