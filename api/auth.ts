import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  clearSessionCookie,
  createSessionToken,
  getAdminSession,
  setSessionCookie,
  verifyAdminCredentials,
} from './_lib/auth.js';
import { parseBody, sendError, sendJson } from './_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const session = getAdminSession(req);
    const requiresEmail = Boolean((process.env.ADMIN_EMAIL || '').trim());
    if (!session) {
      return sendJson(res, 200, { authenticated: false, requiresEmail });
    }
    return sendJson(res, 200, {
      authenticated: true,
      email: session.email,
      requiresEmail,
    });
  }

  if (req.method === 'POST') {
    if (!process.env.ADMIN_PASSWORD) {
      return sendError(
        res,
        500,
        'ADMIN_PASSWORD não configurada nas variáveis de ambiente do servidor.',
      );
    }

    const body = parseBody<{ email?: string; password?: string }>(req);
    if (!verifyAdminCredentials(body.email, body.password)) {
      return sendError(res, 401, 'Credenciais inválidas.');
    }

    const email = (body.email || process.env.ADMIN_EMAIL || 'admin').trim();
    const token = createSessionToken(email);
    setSessionCookie(res, token);
    return sendJson(res, 200, { authenticated: true, email });
  }

  if (req.method === 'DELETE') {
    clearSessionCookie(res);
    return sendJson(res, 200, { authenticated: false });
  }

  return sendError(res, 405, 'Método não permitido.');
}
