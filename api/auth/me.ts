import {
  isGoogleAuthConfigured,
  jsonResponse,
  readSessionFromRequest,
} from '../_lib/auth-session';
import { isBlobConfigured } from '../_lib/cloud-store';

export async function GET(req: Request): Promise<Response> {
  const user = readSessionFromRequest(req);
  return jsonResponse({
    ok: true,
    authenticated: Boolean(user),
    user,
    googleConfigured: isGoogleAuthConfigured(),
    cloudConfigured: isBlobConfigured(),
  });
}
