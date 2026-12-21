import { jsonResponse, readSessionFromRequest } from '../_lib/auth-session';
import { getFriends, saveFriends } from '../_lib/cloud-store';

export async function GET(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  if (!user) return jsonResponse({ ok: false, error: 'Sign in with Google first.' }, 401);
  try {
    const friends = await getFriends(user.accountId);
    return jsonResponse({ ok: true, friends });
  } catch (err) {
    console.error('[realm/friends] GET failed:', err);
    return jsonResponse({ ok: false, error: 'Could not load friends.' }, 500);
  }
}

export async function POST(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  if (!user) return jsonResponse({ ok: false, error: 'Sign in with Google first.' }, 401);
  try {
    const body = (await req.json()) as { email?: string; displayName?: string };
    const email = body.email?.trim().toLowerCase() ?? '';
    if (!email || !email.includes('@')) {
      return jsonResponse({ ok: false, error: 'Enter a valid Google email address.' }, 400);
    }
    const displayName = (body.displayName?.trim() || email.split('@')[0]).slice(0, 40);
    const current = await getFriends(user.accountId);
    const without = current.filter((f) => f.email.toLowerCase() !== email);
    const next = [{ email, displayName, addedAt: new Date().toISOString() }, ...without];
    await saveFriends(user.accountId, next);
    return jsonResponse({ ok: true, friends: next });
  } catch (err) {
    console.error('[realm/friends] POST failed:', err);
    return jsonResponse({ ok: false, error: 'Could not save friend.' }, 500);
  }
}

export async function DELETE(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  if (!user) return jsonResponse({ ok: false, error: 'Sign in with Google first.' }, 401);
  try {
    const url = new URL(req.url);
    const email = url.searchParams.get('email')?.trim().toLowerCase() ?? '';
    if (!email) return jsonResponse({ ok: false, error: 'Missing email parameter.' }, 400);
    const current = await getFriends(user.accountId);
    const next = current.filter((f) => f.email.toLowerCase() !== email);
    await saveFriends(user.accountId, next);
    return jsonResponse({ ok: true, friends: next });
  } catch (err) {
    console.error('[realm/friends] DELETE failed:', err);
    return jsonResponse({ ok: false, error: 'Could not remove friend.' }, 500);
  }
}
