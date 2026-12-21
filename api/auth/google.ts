import {
  OAUTH_STATE_COOKIE_NAME,
  createOAuthState,
  getRequestOrigin,
  isGoogleAuthConfigured,
  redirectResponse,
  sanitizeReturnTo,
  signOAuthStateToken,
} from '../_lib/auth-session';

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const { origin, isHttps } = getRequestOrigin(req);
  const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo'), origin);

  if (!isGoogleAuthConfigured()) {
    return redirectResponse(new URL('/?auth=setup', origin).toString());
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = `${origin}/api/auth/google/callback`;
  const { state, verifier, challenge } = createOAuthState();

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('prompt', 'select_account');

  const stateToken = signOAuthStateToken({ state, verifier, returnTo });
  const secureFlag = isHttps ? '; Secure' : '';
  return redirectResponse(authUrl.toString(), [
    `${OAUTH_STATE_COOKIE_NAME}=${encodeURIComponent(stateToken)}; Path=/; Max-Age=600; HttpOnly; SameSite=Lax${secureFlag}`,
  ]);
}
