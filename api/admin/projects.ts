import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../_lib/auth.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { parseBody, sendError, sendJson, slugify } from '../_lib/http.js';

type ProjectBody = {
  id?: string;
  titulo?: string;
  descricao?: string;
  techs?: string[] | string;
  categoria?: string;
  github?: string;
  demo?: string;
  demo_disabled?: boolean;
  imagem?: string;
  destaque?: boolean;
  ordem?: number;
};

function normalizeTechs(techs: string[] | string | undefined): string[] {
  if (Array.isArray(techs)) {
    return techs.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof techs === 'string') {
    return techs
      .split(',')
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
        SELECT id, titulo, descricao, techs, categoria, github, demo, demo_disabled, imagem, destaque, ordem, created_at, updated_at
        FROM projects
        ORDER BY ordem ASC, created_at DESC
      `;
      return sendJson(res, 200, { items: rows });
    }

    if (req.method === 'POST') {
      const body = parseBody<ProjectBody>(req);
      const titulo = (body.titulo || '').trim();
      const descricao = (body.descricao || '').trim();
      if (!titulo || !descricao) {
        return sendError(res, 400, 'Título e descrição são obrigatórios.');
      }

      const id = (body.id || slugify(titulo) || crypto.randomUUID()).trim();
      const techs = normalizeTechs(body.techs);
      const categoria = (body.categoria || 'Fullstack').trim();
      const github = (body.github || '').trim();
      const demo = (body.demo || '').trim();
      const demoDisabled = Boolean(body.demo_disabled);
      const imagem = (body.imagem || '').trim();
      const destaque = Boolean(body.destaque);
      const ordem = Number.isFinite(Number(body.ordem)) ? Number(body.ordem) : 0;

      const [created] = await sql`
        INSERT INTO projects (id, titulo, descricao, techs, categoria, github, demo, demo_disabled, imagem, destaque, ordem)
        VALUES (${id}, ${titulo}, ${descricao}, ${techs}, ${categoria}, ${github}, ${demo}, ${demoDisabled}, ${imagem}, ${destaque}, ${ordem})
        ON CONFLICT (id) DO UPDATE SET
          titulo = EXCLUDED.titulo,
          descricao = EXCLUDED.descricao,
          techs = EXCLUDED.techs,
          categoria = EXCLUDED.categoria,
          github = EXCLUDED.github,
          demo = EXCLUDED.demo,
          demo_disabled = EXCLUDED.demo_disabled,
          imagem = EXCLUDED.imagem,
          destaque = EXCLUDED.destaque,
          ordem = EXCLUDED.ordem,
          updated_at = NOW()
        RETURNING *
      `;

      return sendJson(res, 201, { item: created });
    }

    if (req.method === 'PUT') {
      const body = parseBody<ProjectBody>(req);
      const id = (body.id || '').trim();
      const titulo = (body.titulo || '').trim();
      const descricao = (body.descricao || '').trim();

      if (!id || !titulo || !descricao) {
        return sendError(res, 400, 'ID, título e descrição são obrigatórios.');
      }

      const techs = normalizeTechs(body.techs);
      const categoria = (body.categoria || 'Fullstack').trim();
      const github = (body.github || '').trim();
      const demo = (body.demo || '').trim();
      const demoDisabled = Boolean(body.demo_disabled);
      const imagem = (body.imagem || '').trim();
      const destaque = Boolean(body.destaque);
      const ordem = Number.isFinite(Number(body.ordem)) ? Number(body.ordem) : 0;

      const [updated] = await sql`
        UPDATE projects
        SET
          titulo = ${titulo},
          descricao = ${descricao},
          techs = ${techs},
          categoria = ${categoria},
          github = ${github},
          demo = ${demo},
          demo_disabled = ${demoDisabled},
          imagem = ${imagem},
          destaque = ${destaque},
          ordem = ${ordem},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      if (!updated) return sendError(res, 404, 'Projeto não encontrado.');
      return sendJson(res, 200, { item: updated });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query.id === 'string' ? req.query.id : '';
      if (!id) return sendError(res, 400, 'ID é obrigatório.');

      await sql`DELETE FROM projects WHERE id = ${id}`;
      return sendJson(res, 200, { ok: true, id });
    }

    return sendError(res, 405, 'Método não permitido.');
  } catch (err) {
    console.error('Erro em /api/admin/projects:', err);
    return sendError(res, 500, 'Erro ao processar projetos no Neon.');
  }
}
