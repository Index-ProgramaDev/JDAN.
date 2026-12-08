import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../_lib/auth.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { parseBody, sendError, sendJson, slugify } from '../_lib/http.js';

type PostBody = {
  id?: string;
  slug?: string;
  titulo?: string;
  resumo?: string;
  conteudo?: string;
  categoria?: string;
  tags?: string[] | string;
  imagem?: string;
  imagens?: string[] | string;
  publicado?: boolean;
};

function normalizeList(items: string[] | string | undefined): string[] {
  if (Array.isArray(items)) {
    return items.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof items === 'string') {
    return items
      .split(/[\n,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, slug, titulo, resumo, conteudo, categoria, tags, imagem, imagens, publicado, created_at, updated_at
        FROM posts
        ORDER BY created_at DESC
      `;
      return sendJson(res, 200, { items: rows });
    }

    if (req.method === 'POST') {
      const body = parseBody<PostBody>(req);
      const titulo = (body.titulo || '').trim();
      if (!titulo) {
        return sendError(res, 400, 'Título do artigo é obrigatório.');
      }

      const id = (body.id || crypto.randomUUID()).trim();
      const baseSlug = slugify(body.slug || titulo) || id;
      const resumo = (body.resumo || '').trim();
      const conteudo = (body.conteudo || '').trim();
      const categoria = (body.categoria || 'Engenharia').trim();
      const tags = normalizeList(body.tags);
      const imagens = normalizeList(body.imagens);
      const imagem = (body.imagem || imagens[0] || '').trim();
      const publicado = Boolean(body.publicado);

      const [created] = await sql`
        INSERT INTO posts (id, slug, titulo, resumo, conteudo, categoria, tags, imagem, imagens, publicado)
        VALUES (${id}, ${baseSlug}, ${titulo}, ${resumo}, ${conteudo}, ${categoria}, ${tags}, ${imagem}, ${imagens}, ${publicado})
        RETURNING *
      `;

      return sendJson(res, 201, { item: created });
    }

    if (req.method === 'PUT') {
      const body = parseBody<PostBody>(req);
      const id = (body.id || '').trim();
      const titulo = (body.titulo || '').trim();
      if (!id || !titulo) {
        return sendError(res, 400, 'ID e título são obrigatórios.');
      }

      const slug = slugify(body.slug || titulo) || id;
      const resumo = (body.resumo || '').trim();
      const conteudo = (body.conteudo || '').trim();
      const categoria = (body.categoria || 'Engenharia').trim();
      const tags = normalizeList(body.tags);
      const imagens = normalizeList(body.imagens);
      const imagem = (body.imagem || imagens[0] || '').trim();
      const publicado = Boolean(body.publicado);

      const [updated] = await sql`
        UPDATE posts
        SET
          slug = ${slug},
          titulo = ${titulo},
          resumo = ${resumo},
          conteudo = ${conteudo},
          categoria = ${categoria},
          tags = ${tags},
          imagem = ${imagem},
          imagens = ${imagens},
          publicado = ${publicado},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      if (!updated) return sendError(res, 404, 'Artigo não encontrado.');
      return sendJson(res, 200, { item: updated });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query.id === 'string' ? req.query.id : '';
      if (!id) return sendError(res, 400, 'ID é obrigatório.');

      await sql`DELETE FROM posts WHERE id = ${id}`;
      return sendJson(res, 200, { ok: true, id });
    }

    return sendError(res, 405, 'Método não permitido.');
  } catch (err) {
    console.error('Erro em /api/admin/posts:', err);
    return sendError(res, 500, 'Erro ao processar artigos no Neon.');
  }
}
