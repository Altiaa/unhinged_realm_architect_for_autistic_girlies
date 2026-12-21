import { jsonResponse, readSessionFromRequest } from '../_lib/auth-session';
import { getInbox } from '../_lib/cloud-store';

export async function GET(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  if (!user) return jsonResponse({ ok: false, error: 'Sign in with Google first.' }, 401);
  try {
    const items = await getInbox(user.email);
    return jsonResponse({ ok: true, items });
  } catch (err) {
    console.error('[realm/inbox] GET failed:', err);
    return jsonResponse({ ok: false, error: 'Could not load inbox.' }, 500);
  }
}
