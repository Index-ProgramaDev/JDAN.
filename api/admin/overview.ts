import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../_lib/auth.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { sendError, sendJson } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== 'GET') {
    return sendError(res, 405, 'Método não permitido.');
  }

  try {
    await ensureSchema();
    const sql = getSql();

    const [
      [projectsCount],
      [postsCount],
      [publishedPostsCount],
      [testimonialsCount],
      [certificatesCount],
      [subscribersCount],
      recentSubscribers,
    ] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total FROM projects`,
      sql`SELECT COUNT(*)::int AS total FROM posts`,
      sql`SELECT COUNT(*)::int AS total FROM posts WHERE publicado = TRUE`,
      sql`SELECT COUNT(*)::int AS total FROM testimonials`,
      sql`SELECT COUNT(*)::int AS total FROM certificates`,
      sql`SELECT COUNT(*)::int AS total FROM subscribers`,
      sql`SELECT id, email, created_at FROM subscribers ORDER BY created_at DESC LIMIT 5`,
    ]);

    return sendJson(res, 200, {
      dbConnected: true,
      counts: {
        projects: projectsCount?.total ?? 0,
        posts: postsCount?.total ?? 0,
        publishedPosts: publishedPostsCount?.total ?? 0,
        testimonials: testimonialsCount?.total ?? 0,
        certificates: certificatesCount?.total ?? 0,
        subscribers: subscribersCount?.total ?? 0,
      },
      recentSubscribers,
    });
  } catch (err) {
    console.error('Erro em /api/admin/overview:', err);
    return sendError(res, 500, 'Erro ao carregar resumo do banco Neon.');
  }
}
