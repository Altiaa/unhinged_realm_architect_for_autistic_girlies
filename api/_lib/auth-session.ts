import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'daisy_session';
export const OAUTH_STATE_COOKIE_NAME = 'daisy_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 minutes
const DEV_FALLBACK_SECRET = 'daisy-logs-local-dev-secret-change-in-production';

export interface DaisySessionUser {
  accountId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: 'google';
  iat: number;
  exp: number;
}

interface OAuthStatePayload {
  state: string;
  verifier: string;
  returnTo: string;
  exp: number;
}

function getSecret(explicitSecret?: string): string {
  return explicitSecret || process.env.DAISY_AUTH_SECRET || DEV_FALLBACK_SECRET;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

function signPayload(encodedPayload: string, secret: string): string {
  return base64UrlEncode(createHmac('sha256', secret).update(encodedPayload).digest());
}

function verifySignedJson<T>(token: string | null | undefined, secret?: string): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = signPayload(encodedPayload, getSecret(secret));
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    return JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function signSessionToken(
  user: Omit<DaisySessionUser, 'iat' | 'exp'>,
  explicitSecret?: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): string {
  const payload: DaisySessionUser = {
    accountId: user.accountId,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? null,
    provider: 'google',
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = signPayload(encoded, getSecret(explicitSecret));
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | null | undefined,
  explicitSecret?: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): DaisySessionUser | null {
  const payload = verifySignedJson<DaisySessionUser>(token, explicitSecret);
  if (!payload || typeof payload !== 'object') return null;
  if (payload.provider !== 'google') return null;
  if (typeof payload.accountId !== 'string' || !payload.accountId) return null;
  if (typeof payload.email !== 'string' || !payload.email) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  return payload;
}

export function parseCookieHeader(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function readSessionFromRequest(req: Request, explicitSecret?: string): DaisySessionUser | null {
  const cookies = parseCookieHeader(req.headers.get('cookie'));
  return verifySessionToken(cookies[SESSION_COOKIE_NAME], explicitSecret);
}

export function resolveCookieDomain(host: string | null | undefined): string | null {
  if (!host) return null;
  const hostname = host.split(':')[0].trim().toLowerCase();
  if (hostname === 'daisy-logs.zip' || hostname.endsWith('.daisy-logs.zip')) {
    return '.daisy-logs.zip';
  }
  return null;
}

export function buildSessionCookieHeader(
  token: string,
  host: string | null | undefined,
  isHttps: boolean,
): string {
  const domain = resolveCookieDomain(host);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (domain) parts.push(`Domain=${domain}`);
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookieHeaders(
  host: string | null | undefined,
  isHttps: boolean,
): string[] {
  const secureFlag = isHttps ? '; Secure' : '';
  const headers = [
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureFlag}`,
  ];
  const domain = resolveCookieDomain(host);
  if (domain) {
    headers.push(
      `${SESSION_COOKIE_NAME}=; Path=/; Domain=${domain}; Max-Age=0; HttpOnly; SameSite=Lax${secureFlag}`,
    );
  }
  return headers;
}

export function createOAuthState(): { state: string; verifier: string; challenge: string } {
  const state = base64UrlEncode(randomBytes(24));
  const verifier = base64UrlEncode(randomBytes(32));
  const challenge = base64UrlEncode(createHash('sha256').update(verifier).digest());
  return { state, verifier, challenge };
}

export function signOAuthStateToken(
  data: { state: string; verifier: string; returnTo: string },
  explicitSecret?: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): string {
  const payload: OAuthStatePayload = {
    state: data.state,
    verifier: data.verifier,
    returnTo: data.returnTo,
    exp: nowSec + OAUTH_STATE_TTL_SECONDS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = signPayload(encoded, getSecret(explicitSecret));
  return `${encoded}.${sig}`;
}

export function verifyOAuthStateToken(
  token: string | null | undefined,
  explicitSecret?: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): OAuthStatePayload | null {
  const payload = verifySignedJson<OAuthStatePayload>(token, explicitSecret);
  if (!payload || typeof payload.state !== 'string' || typeof payload.verifier !== 'string') {
    return null;
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  return payload;
}

export function sanitizeReturnTo(raw: string | null | undefined, currentOrigin: string): string {
  if (!raw) return '/';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isAllowed =
      parsed.origin === currentOrigin ||
      (parsed.protocol === 'https:' &&
        (host === 'daisy-logs.zip' ||
          host.endsWith('.daisy-logs.zip') ||
          host === 'daisy-logs.vercel.app' ||
          host === 'trans-chess-timer-by-daisy.vercel.app' ||
          host === 'unhinged-realm-architect-by-daisy.vercel.app')) ||
      (parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1'));
    return isAllowed ? parsed.toString() : '/';
  } catch {
    return '/';
  }
}

export function getRequestOrigin(req: Request): { origin: string; host: string; isHttps: boolean } {
  const url = new URL(req.url);
  const protoHeader = req.headers.get('x-forwarded-proto');
  const hostHeader = req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host;
  const proto = protoHeader ? protoHeader.split(',')[0].trim() : url.protocol.replace(':', '');
  const isHttps = proto === 'https';
  return { origin: `${proto}://${hostHeader}`, host: hostHeader, isHttps };
}

export function hashKey(input: string): string {
  return createHash('sha256').update(input.trim().toLowerCase()).digest('hex').slice(0, 32);
}

export function jsonResponse(body: unknown, status: number = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export function redirectResponse(location: string, setCookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store',
  });
  for (const c of setCookies) {
    headers.append('Set-Cookie', c);
  }
  return new Response(null, { status: 302, headers });
}
