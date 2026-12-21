import {
  OAUTH_STATE_COOKIE_NAME,
  buildSessionCookieHeader,
  getRequestOrigin,
  isGoogleAuthConfigured,
  parseCookieHeader,
  redirectResponse,
  sanitizeReturnTo,
  signSessionToken,
  verifyOAuthStateToken,
} from '../../_lib/auth-session';

function clearStateCookie(isHttps: boolean): string {
  const secureFlag = isHttps ? '; Secure' : '';
  return `${OAUTH_STATE_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureFlag}`;
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const { origin, host, isHttps } = getRequestOrigin(req);

  const errorParam = url.searchParams.get('error');
  if (errorParam) {
    return redirectResponse(new URL('/?auth=cancelled', origin).toString(), [
      clearStateCookie(isHttps),
    ]);
  }

  if (!isGoogleAuthConfigured()) {
    return redirectResponse(new URL('/?auth=setup', origin).toString(), [
      clearStateCookie(isHttps),
    ]);
  }

  const code = url.searchParams.get('code');
  const returnedState = url.searchParams.get('state');
  const cookies = parseCookieHeader(req.headers.get('cookie'));
  const statePayload = verifyOAuthStateToken(cookies[OAUTH_STATE_COOKIE_NAME]);

  if (!code || !returnedState || !statePayload || returnedState !== statePayload.state) {
    return redirectResponse(new URL('/?auth=error', origin).toString(), [
      clearStateCookie(isHttps),
    ]);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: statePayload.verifier,
      }),
    });

    if (!tokenRes.ok) {
      console.error('[auth/google/callback] Token exchange failed:', tokenRes.status);
      return redirectResponse(new URL('/?auth=error', origin).toString(), [
        clearStateCookie(isHttps),
      ]);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return redirectResponse(new URL('/?auth=error', origin).toString(), [
        clearStateCookie(isHttps),
      ]);
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: 'no-store',
    });

    if (!profileRes.ok) {
      console.error('[auth/google/callback] Userinfo failed:', profileRes.status);
      return redirectResponse(new URL('/?auth=error', origin).toString(), [
        clearStateCookie(isHttps),
      ]);
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.sub || !profile.email) {
      return redirectResponse(new URL('/?auth=error', origin).toString(), [
        clearStateCookie(isHttps),
      ]);
    }

    const sessionToken = signSessionToken({
      accountId: `google:${profile.sub}`,
      email: profile.email,
      name: (profile.name || profile.email.split('@')[0] || 'Daisy User').slice(0, 40),
      avatarUrl: profile.picture ?? null,
      provider: 'google',
    });

    const destination = sanitizeReturnTo(statePayload.returnTo, origin);
    const targetUrl = destination.startsWith('http')
      ? destination
      : new URL(destination, origin).toString();
    return redirectResponse(targetUrl, [
      buildSessionCookieHeader(sessionToken, host, isHttps),
      clearStateCookie(isHttps),
    ]);
  } catch (err) {
    console.error('[auth/google/callback] Unexpected error:', err);
    return redirectResponse(new URL('/?auth=error', origin).toString(), [
      clearStateCookie(isHttps),
    ]);
  }
}
