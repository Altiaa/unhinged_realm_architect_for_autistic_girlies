import { describe, expect, it } from 'vitest';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieHeader,
  readSessionFromRequest,
  resolveCookieDomain,
  sanitizeReturnTo,
  signSessionToken,
  verifySessionToken,
} from '../api/_lib/auth-session';

describe('Shared .daisy-logs.zip Google OAuth Session Compatibility', () => {
  const secret = 'test-shared-daisy-secret-12345';

  it('signs and verifies daisy_session tokens cleanly', () => {
    const now = Math.floor(Date.now() / 1000);
    const token = signSessionToken(
      {
        accountId: 'google:12345',
        email: 'daisy@example.com',
        name: 'Daisy',
        avatarUrl: 'https://lh3.googleusercontent.com/a/example',
        provider: 'google',
      },
      secret,
      now,
    );

    const verified = verifySessionToken(token, secret, now + 100);
    expect(verified).not.toBeNull();
    expect(verified?.accountId).toBe('google:12345');
    expect(verified?.email).toBe('daisy@example.com');

    // Wrong secret fails
    expect(verifySessionToken(token, 'wrong-secret', now + 100)).toBeNull();

    // Expired fails
    expect(verifySessionToken(token, secret, now + 60 * 60 * 24 * 31)).toBeNull();

    // Reads from cookie header
    const req = new Request('https://urafag.daisy-logs.zip/api/auth/me', {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}` },
    });
    const parsed = readSessionFromRequest(req, secret);
    expect(parsed?.name).toBe('Daisy');
  });

  it('scopes cookies to .daisy-logs.zip across hub, timer, and realm architect subdomains', () => {
    expect(resolveCookieDomain('daisy-logs.zip')).toBe('.daisy-logs.zip');
    expect(resolveCookieDomain('timer.daisy-logs.zip')).toBe('.daisy-logs.zip');
    expect(resolveCookieDomain('urafag.daisy-logs.zip')).toBe('.daisy-logs.zip');
    expect(resolveCookieDomain('localhost:5179')).toBeNull();
    expect(resolveCookieDomain('unhinged-realm-architect-by-daisy.vercel.app')).toBeNull();

    const header = buildSessionCookieHeader('abc.def', 'urafag.daisy-logs.zip', true);
    expect(header).toContain('Domain=.daisy-logs.zip');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('Secure');
  });

  it('sanitizes returnTo to allow Daisy domains and block external redirects', () => {
    const origin = 'https://urafag.daisy-logs.zip';
    expect(sanitizeReturnTo('/dashboard', origin)).toBe('/dashboard');
    expect(sanitizeReturnTo('https://daisy-logs.zip/', origin)).toBe('https://daisy-logs.zip/');
    expect(sanitizeReturnTo('https://timer.daisy-logs.zip/', origin)).toBe(
      'https://timer.daisy-logs.zip/',
    );
    expect(sanitizeReturnTo('https://urafag.daisy-logs.zip/', origin)).toBe(
      'https://urafag.daisy-logs.zip/',
    );
    expect(sanitizeReturnTo('https://evil.example/phish', origin)).toBe('/');
    expect(sanitizeReturnTo('//evil.example/phish', origin)).toBe('/');
  });
});
