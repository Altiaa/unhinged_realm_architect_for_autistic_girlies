import { randomUUID } from 'node:crypto';
import { jsonResponse, readSessionFromRequest } from '../_lib/auth-session';
import { getInbox, saveInbox, uploadChronicleBlob, type CloudInboxItem } from '../_lib/cloud-store';

const MAX_BUNDLE_BYTES = 4 * 1024 * 1024; // 4 MB safety limit for serverless body

export async function POST(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  if (!user) return jsonResponse({ ok: false, error: 'Sign in with Google first.' }, 401);

  try {
    const body = (await req.json()) as {
      recipientEmail?: string;
      chronicleId?: string;
      chronicleTitle?: string;
      turnNumber?: number;
      unlockCode?: string;
      filename?: string;
      bundleBase64?: string;
    };

    const recipientEmail = body.recipientEmail?.trim().toLowerCase() ?? '';
    if (!recipientEmail || !recipientEmail.includes('@')) {
      return jsonResponse({ ok: false, error: 'Valid recipientEmail is required.' }, 400);
    }
    if (!body.bundleBase64 || !body.chronicleId) {
      return jsonResponse({ ok: false, error: 'Missing chronicle bundle data.' }, 400);
    }

    const bytes = Buffer.from(body.bundleBase64, 'base64');
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_BUNDLE_BYTES) {
      return jsonResponse({ ok: false, error: 'Bundle exceeds 4 MB cloud limit.' }, 400);
    }

    const id = randomUUID();
    const blobUrl = await uploadChronicleBlob(id, bytes);

    const item: CloudInboxItem = {
      id,
      chronicleId: body.chronicleId,
      chronicleTitle: (body.chronicleTitle || 'Untitled Chronicle').slice(0, 80),
      turnNumber: Number(body.turnNumber) || 1,
      senderName: user.name,
      senderEmail: user.email,
      unlockCode: (body.unlockCode || '').slice(0, 32),
      filename: (body.filename || 'turn.chronicle').slice(0, 100),
      blobUrl,
      sentAt: new Date().toISOString(),
    };

    const inbox = await getInbox(recipientEmail);
    const nextInbox = [item, ...inbox].slice(0, 40);
    await saveInbox(recipientEmail, nextInbox);

    return jsonResponse({ ok: true, inboxId: id, item });
  } catch (err) {
    console.error('[realm/handoff] POST failed:', err);
    return jsonResponse({ ok: false, error: 'Could not send sealed turn bundle.' }, 500);
  }
}

export async function GET(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  if (!user) return jsonResponse({ ok: false, error: 'Sign in with Google first.' }, 401);

  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim() ?? '';
    if (!id) return jsonResponse({ ok: false, error: 'Missing id parameter.' }, 400);

    const inbox = await getInbox(user.email);
    const item = inbox.find((entry) => entry.id === id);
    if (!item) return jsonResponse({ ok: false, error: 'Inbox item not found.' }, 404);

    const fetched = await fetch(item.blobUrl, { cache: 'no-store' });
    if (!fetched.ok) return jsonResponse({ ok: false, error: 'Failed to retrieve bundle.' }, 502);
    const bytes = Buffer.from(await fetched.arrayBuffer());

    return jsonResponse({
      ok: true,
      filename: item.filename,
      bundleBase64: bytes.toString('base64'),
      item,
    });
  } catch (err) {
    console.error('[realm/handoff] GET failed:', err);
    return jsonResponse({ ok: false, error: 'Could not download sealed turn.' }, 500);
  }
}
