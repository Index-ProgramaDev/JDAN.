import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql } from './_lib/db.js';
import { parseBody, sendError, sendJson } from './_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const [projects, posts, testimonials, certificates] = await Promise.all([
        sql`SELECT id, titulo, descricao, techs, categoria, github, demo, demo_disabled, imagem, destaque, ordem FROM projects ORDER BY ordem ASC, created_at DESC`,
        sql`SELECT id, slug, titulo, resumo, conteudo, categoria, tags, imagem, imagens, created_at, updated_at FROM posts WHERE publicado = TRUE ORDER BY created_at DESC`,
        sql`SELECT id, nome, empresa, projeto, servico, texto, print_url, ordem FROM testimonials WHERE ativo = TRUE ORDER BY ordem ASC, created_at DESC`,
        sql`SELECT id, titulo, instituicao, arquivo, formato, emitido_em, credencial_url, categoria, ordem FROM certificates ORDER BY ordem ASC, created_at DESC`,
      ]);

      return sendJson(res, 200, {
        projects,
        posts,
        testimonials,
        certificates,
      });
    }

    if (req.method === 'POST') {
      const body = parseBody<{ email?: string }>(req);
      const email = (body.email || '').trim().toLowerCase();

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendError(res, 400, 'Informe um e-mail válido.');
      }

      const id = crypto.randomUUID();
      await sql`
        INSERT INTO subscribers (id, email)
        VALUES (${id}, ${email})
        ON CONFLICT (email) DO NOTHING
      `;

      return sendJson(res, 201, { ok: true, email });
    }

    return sendError(res, 405, 'Método não permitido.');
  } catch (err) {
    console.error('Erro em /api/public:', err);
    return sendError(res, 500, 'Erro ao conectar com o banco de dados.');
  }
}
