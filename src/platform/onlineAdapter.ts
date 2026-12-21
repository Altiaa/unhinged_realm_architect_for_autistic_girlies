/**
 * Build-gated Online Release Adapter.
 * Completely dead-code eliminated in offline builds (__ONLINE_RELEASE_ENABLED__ === false).
 * See docs/RELEASE_ONLINE_BLUEPRINT.md for enabling Google Account (daisy-logs.zip)
 * linking, Friends lists, and turn-based cloud .chronicle handoff in the final release.
 */

export interface DaisyAccountProfile {
  accountId: string;
  handle: string;
  displayName: string;
  email: string;
  isDaisyVerified: boolean;
}

export interface FriendRecord {
  accountId: string;
  handle: string;
  displayName: string;
  status: 'accepted' | 'pending';
}

export interface OnlineReleaseAdapter {
  isEnabled(): boolean;
  signInWithDaisyGoogleAccount(): Promise<DaisyAccountProfile>;
  createDaisyAccount(email: string, handle: string): Promise<DaisyAccountProfile>;
  listFriends(): Promise<FriendRecord[]>;
  addFriendByHandle(handle: string): Promise<FriendRecord>;
  pushSealedTurnBundle(
    chronicleId: string,
    recipientAccountId: string,
    bytes: Uint8Array,
  ): Promise<{ inboxId: string }>;
}

export function isOnlineReleaseEnabled(): boolean {
  return typeof __ONLINE_RELEASE_ENABLED__ !== 'undefined' && __ONLINE_RELEASE_ENABLED__ === true;
}

export function getOnlineReleaseAdapter(): OnlineReleaseAdapter | null {
  if (!isOnlineReleaseEnabled()) {
    return null;
  }
  // Wired during `npm run ship-for-release -- --target=online`
  // according to docs/RELEASE_ONLINE_BLUEPRINT.md
  return null;
}
