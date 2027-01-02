import {
  getAdminAuthStatus,
  handleAdminLogin,
  handleAdminLogout,
  handleAdminMe,
  handleAdminSetup,
  handleAdminVerifyAction,
} from '../../server-lib/adminAuth.ts';

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getSubPath(urlStr: string): string {
  try {
    const { pathname } = new URL(urlStr);
    const cleaned = pathname.replace(/^\/\.netlify\/functions\/admin/, '').replace(/^\/api\/admin/, '');
    return cleaned || '/';
  } catch {
    return '/';
  }
}

export default async function handler(req: Request): Promise<Response> {
  const subPath = getSubPath(req.url);
  const authHeader = req.headers.get('authorization');
  const clientKey =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  if (subPath === '/status' && req.method === 'GET') {
    const result = getAdminAuthStatus();
    return jsonResponse(result.status, result.body);
  }

  if (subPath === '/me' && req.method === 'GET') {
    const result = handleAdminMe(authHeader);
    return jsonResponse(result.status, result.body);
  }

  if (subPath === '/logout' && req.method === 'POST') {
    const result = handleAdminLogout(authHeader);
    return jsonResponse(result.status, result.body);
  }

  if (subPath === '/verify-action' && req.method === 'POST') {
    const result = handleAdminVerifyAction(authHeader);
    return jsonResponse(result.status, result.body);
  }

  if ((subPath === '/login' || subPath === '/setup') && req.method === 'POST') {
    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body.' });
    }
    const result =
      subPath === '/login'
        ? handleAdminLogin(body, clientKey)
        : handleAdminSetup(body);
    return jsonResponse(result.status, result.body);
  }

  return jsonResponse(404, { error: 'Admin endpoint not found.' });
}

export const config = {
  path: '/api/admin/*',
};
