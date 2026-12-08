import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../_lib/auth.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { parseBody, sendError, sendJson, slugify } from '../_lib/http.js';

type CertificateBody = {
  id?: string;
  titulo?: string;
  instituicao?: string;
  arquivo?: string;
  formato?: 'imagem' | 'pdf';
  emitido_em?: string;
  credencial_url?: string;
  categoria?: string;
  ordem?: number;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, titulo, instituicao, arquivo, formato, emitido_em, credencial_url, categoria, ordem, created_at, updated_at
        FROM certificates
        ORDER BY ordem ASC, created_at DESC
      `;
      return sendJson(res, 200, { items: rows });
    }

    if (req.method === 'POST') {
      const body = parseBody<CertificateBody>(req);
      const titulo = (body.titulo || '').trim();
      const instituicao = (body.instituicao || '').trim();
      if (!titulo || !instituicao) {
        return sendError(res, 400, 'Título e instituição são obrigatórios.');
      }

      const id = (body.id || slugify(titulo) || crypto.randomUUID()).trim();
      const arquivo = (body.arquivo || '').trim();
      const formato = body.formato === 'pdf' ? 'pdf' : 'imagem';
      const emitidoEm = (body.emitido_em || '').trim();
      const credencialUrl = (body.credencial_url || '').trim();
      const categoria = (body.categoria || 'Software').trim();
      const ordem = Number.isFinite(Number(body.ordem)) ? Number(body.ordem) : 0;

      const [created] = await sql`
        INSERT INTO certificates (id, titulo, instituicao, arquivo, formato, emitido_em, credencial_url, categoria, ordem)
        VALUES (${id}, ${titulo}, ${instituicao}, ${arquivo}, ${formato}, ${emitidoEm}, ${credencialUrl}, ${categoria}, ${ordem})
        RETURNING *
      `;

      return sendJson(res, 201, { item: created });
    }

    if (req.method === 'PUT') {
      const body = parseBody<CertificateBody>(req);
      const id = (body.id || '').trim();
      const titulo = (body.titulo || '').trim();
      const instituicao = (body.instituicao || '').trim();
      if (!id || !titulo || !instituicao) {
        return sendError(res, 400, 'ID, título e instituição são obrigatórios.');
      }

      const arquivo = (body.arquivo || '').trim();
      const formato = body.formato === 'pdf' ? 'pdf' : 'imagem';
      const emitidoEm = (body.emitido_em || '').trim();
      const credencialUrl = (body.credencial_url || '').trim();
      const categoria = (body.categoria || 'Software').trim();
      const ordem = Number.isFinite(Number(body.ordem)) ? Number(body.ordem) : 0;

      const [updated] = await sql`
        UPDATE certificates
        SET
          titulo = ${titulo},
          instituicao = ${instituicao},
          arquivo = ${arquivo},
          formato = ${formato},
          emitido_em = ${emitidoEm},
          credencial_url = ${credencialUrl},
          categoria = ${categoria},
          ordem = ${ordem},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      if (!updated) return sendError(res, 404, 'Certificado não encontrado.');
      return sendJson(res, 200, { item: updated });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query.id === 'string' ? req.query.id : '';
      if (!id) return sendError(res, 400, 'ID é obrigatório.');

      await sql`DELETE FROM certificates WHERE id = ${id}`;
      return sendJson(res, 200, { ok: true, id });
    }

    return sendError(res, 405, 'Método não permitido.');
  } catch (err) {
    console.error('Erro em /api/admin/certificates:', err);
    return sendError(res, 500, 'Erro ao processar certificados no Neon.');
  }
}
