/**
 * Build-gated Online Release Adapter for shared `.daisy-logs.zip` Google Account auth,
 * Friends Ledger, and turn-based cloud `.chronicle` handoff.
 * Completely dead-code gated in offline builds (__ONLINE_RELEASE_ENABLED__ === false).
 */

export interface DaisyAccountProfile {
  accountId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: 'google';
}

export interface OnlineSessionInfo {
  authenticated: boolean;
  user: DaisyAccountProfile | null;
  googleConfigured: boolean;
  cloudConfigured: boolean;
}

export interface FriendRecord {
  email: string;
  displayName: string;
  addedAt: string;
}

export interface InboxTurnItem {
  id: string;
  chronicleId: string;
  chronicleTitle: string;
  turnNumber: number;
  senderName: string;
  senderEmail: string;
  unlockCode: string;
  filename: string;
  sentAt: string;
}

export interface OnlineReleaseAdapter {
  fetchSession(): Promise<OnlineSessionInfo>;
  beginGoogleSignIn(returnTo?: string): void;
  signOut(): Promise<void>;
  listFriends(): Promise<FriendRecord[]>;
  addFriend(email: string, displayName?: string): Promise<FriendRecord[]>;
  removeFriend(email: string): Promise<FriendRecord[]>;
  listInbox(): Promise<InboxTurnItem[]>;
  pushSealedTurnBundle(payload: {
    recipientEmail: string;
    chronicleId: string;
    chronicleTitle: string;
    turnNumber: number;
    unlockCode: string;
    filename: string;
    bytes: Uint8Array;
  }): Promise<{ inboxId: string }>;
  downloadInboxBundle(id: string): Promise<{ filename: string; bytes: Uint8Array }>;
}

export function isOnlineReleaseEnabled(): boolean {
  return typeof __ONLINE_RELEASE_ENABLED__ !== 'undefined' && __ONLINE_RELEASE_ENABLED__ === true;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

const activeOnlineAdapter: OnlineReleaseAdapter = {
  async fetchSession() {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store', credentials: 'include' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        return {
          authenticated: false,
          user: null,
          googleConfigured: false,
          cloudConfigured: false,
        };
      }
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: DaisyAccountProfile | null;
        googleConfigured?: boolean;
        cloudConfigured?: boolean;
      };
      return {
        authenticated: Boolean(data.authenticated && data.user),
        user: data.user ?? null,
        googleConfigured: Boolean(data.googleConfigured),
        cloudConfigured: Boolean(data.cloudConfigured),
      };
    } catch {
      return {
        authenticated: false,
        user: null,
        googleConfigured: false,
        cloudConfigured: false,
      };
    }
  },

  beginGoogleSignIn(returnTo?: string) {
    const dest = returnTo || window.location.pathname || '/';
    const url = `/api/auth/google?returnTo=${encodeURIComponent(dest)}`;
    if (window.top && window.top !== window.self) {
      window.top.location.href = url;
    } else {
      window.location.href = url;
    }
  },

  async signOut() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  },

  async listFriends() {
    const res = await fetch('/api/realm/friends', { cache: 'no-store', credentials: 'include' });
    if (!res.ok) return [];
    const data = (await res.json()) as { friends?: FriendRecord[] };
    return data.friends ?? [];
  },

  async addFriend(email, displayName) {
    const res = await fetch('/api/realm/friends', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, displayName }),
    });
    const data = (await res.json()) as { ok?: boolean; friends?: FriendRecord[]; error?: string };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Could not add friend.');
    }
    return data.friends ?? [];
  },

  async removeFriend(email) {
    const res = await fetch(`/api/realm/friends?email=${encodeURIComponent(email)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const data = (await res.json()) as { ok?: boolean; friends?: FriendRecord[]; error?: string };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Could not remove friend.');
    }
    return data.friends ?? [];
  },

  async listInbox() {
    const res = await fetch('/api/realm/inbox', { cache: 'no-store', credentials: 'include' });
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: InboxTurnItem[] };
    return data.items ?? [];
  },

  async pushSealedTurnBundle(payload) {
    const res = await fetch('/api/realm/handoff', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientEmail: payload.recipientEmail,
        chronicleId: payload.chronicleId,
        chronicleTitle: payload.chronicleTitle,
        turnNumber: payload.turnNumber,
        unlockCode: payload.unlockCode,
        filename: payload.filename,
        bundleBase64: uint8ToBase64(payload.bytes),
      }),
    });
    const data = (await res.json()) as { ok?: boolean; inboxId?: string; error?: string };
    if (!res.ok || !data.ok || !data.inboxId) {
      throw new Error(data.error || 'Could not send sealed turn online.');
    }
    return { inboxId: data.inboxId };
  },

  async downloadInboxBundle(id) {
    const res = await fetch(`/api/realm/handoff?id=${encodeURIComponent(id)}`, {
      cache: 'no-store',
      credentials: 'include',
    });
    const data = (await res.json()) as {
      ok?: boolean;
      filename?: string;
      bundleBase64?: string;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.bundleBase64) {
      throw new Error(data.error || 'Could not download sealed turn.');
    }
    return {
      filename: data.filename || 'turn.chronicle',
      bytes: base64ToUint8(data.bundleBase64),
    };
  },
};

export function getOnlineReleaseAdapter(): OnlineReleaseAdapter | null {
  if (!isOnlineReleaseEnabled()) {
    return null;
  }
  return activeOnlineAdapter;
}
