import {
  buildClearSessionCookieHeaders,
  getRequestOrigin,
} from '../_lib/auth-session';

export async function POST(req: Request): Promise<Response> {
  const { host, isHttps } = getRequestOrigin(req);
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  for (const cookie of buildClearSessionCookieHeaders(host, isHttps)) {
    headers.append('Set-Cookie', cookie);
  }
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
