import React, { useState } from 'react';
import {
  Inbox,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import type {
  FriendRecord,
  InboxTurnItem,
  OnlineSessionInfo,
} from '../platform/onlineAdapter';
import { getOnlineReleaseAdapter } from '../platform/onlineAdapter';
import { useAtlasStore } from '../store/useAtlasStore';
import { FolioModalShell } from './FolioPrimitives';

export const OnlineAccountModal: React.FC<{
  session: OnlineSessionInfo;
  friends: FriendRecord[];
  inbox: InboxTurnItem[];
  onRefresh: () => Promise<void>;
  onClose: () => void;
}> = ({ session, friends, inbox, onRefresh, onClose }) => {
  const inspectChronicleFile = useAtlasStore((s) => s.inspectChronicleFile);
  const showToast = useAtlasStore((s) => s.showToast);

  const [friendEmail, setFriendEmail] = useState('');
  const [friendName, setFriendName] = useState('');
  const [busy, setBusy] = useState(false);

  const adapter = getOnlineReleaseAdapter();
  if (!adapter) return null;

  const callbackUri =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/auth/google/callback`
      : 'https://urafag.daisy-logs.zip/api/auth/google/callback';

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendEmail.trim()) return;
    setBusy(true);
    try {
      await adapter.addFriend(friendEmail.trim(), friendName.trim() || undefined);
      setFriendEmail('');
      setFriendName('');
      await onRefresh();
      showToast('Friend added to your ledger!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add friend.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFriend = async (email: string) => {
    setBusy(true);
    try {
      await adapter.removeFriend(email);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove friend.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenInboxTurn = async (item: InboxTurnItem) => {
    setBusy(true);
    try {
      const { bytes } = await adapter.downloadInboxBundle(item.id);
      onClose();
      await inspectChronicleFile(bytes);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not open turn bundle.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <FolioModalShell
      title="Daisy Account, Friends & Turn Inbox"
      subtitle="Shared Google Login across daisy-logs.zip, timer.daisy-logs.zip & urafag.daisy-logs.zip"
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      {/* Account Status */}
      {session.authenticated && session.user ? (
        <div className="folio-card p-3 rounded-[2px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {session.user.avatarUrl && (
              <img
                src={session.user.avatarUrl}
                alt=""
                className="w-10 h-10 rounded-full border border-ink-800 shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="font-bold text-ink-900 truncate">{session.user.name}</div>
              <div className="text-[11px] italic text-ink-700 truncate">
                {session.user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await adapter.signOut();
              await onRefresh();
              showToast('Signed out.', 'info');
            }}
            className="folio-ribbon-btn px-2.5 py-1 rounded-[2px] text-[11px] font-semibold flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      ) : (
        <div className="folio-card p-3.5 rounded-[2px] space-y-2.5">
          {!session.googleConfigured ? (
            <>
              <div className="font-bold text-ink-900">Google OAuth Setup Required</div>
              <p className="text-[11px] text-ink-800 leading-relaxed">
                Google login is wired and ready on <strong>urafag.daisy-logs.zip</strong>. Add
                these two environment variables on Vercel:
              </p>
              <div className="px-2.5 py-1.5 rounded-[2px] bg-parchment-200/80 border border-ink-700/35 font-mono text-[11px]">
                GOOGLE_CLIENT_ID &amp; GOOGLE_CLIENT_SECRET
              </div>
              <div className="text-[10px] italic text-ink-700">
                Authorized Redirect URI in Google Cloud Console:
              </div>
              <div className="px-2.5 py-1.5 rounded-[2px] bg-parchment-200/80 border border-ink-700/35 font-mono text-[10px] break-all">
                {callbackUri}
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] text-ink-800">
                Sign in with the same Google account used on <strong>daisy-logs.zip</strong> and{' '}
                <strong>timer.daisy-logs.zip</strong> to keep a Friends Ledger and send sealed{' '}
                <code>.chronicle</code> turns directly.
              </p>
              <button
                type="button"
                onClick={() => adapter.beginGoogleSignIn('/')}
                className="brass-btn w-full py-2 rounded-[2px] font-bold flex items-center justify-center gap-2"
              >
                <span className="font-serif font-bold">G</span>
                <span>Continue with Google</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Friends & Turn Inbox (when signed in) */}
      {session.authenticated && (
        <>
          <section className="space-y-2 pt-2 border-t border-ink-700/25">
            <div className="flex items-center justify-between">
              <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700 flex items-center gap-1.5">
                <Inbox className="w-3.5 h-3.5" />
                Turn Inbox ({inbox.length})
              </div>
              <button
                type="button"
                onClick={() => void onRefresh()}
                className="folio-ribbon-btn px-2 py-0.5 rounded-[2px] text-[10px] flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>
            {inbox.length === 0 ? (
              <p className="text-[11px] italic text-ink-600">No sealed turns waiting for you.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto parchment-scroll">
                {inbox.map((item) => (
                  <div
                    key={item.id}
                    className="folio-card p-2 rounded-[2px] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-ink-900 truncate">
                        {item.chronicleTitle} — T{item.turnNumber}
                      </div>
                      <div className="text-[10px] italic text-ink-700 truncate">
                        From {item.senderName} ({item.senderEmail})
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleOpenInboxTurn(item)}
                      className="brass-btn px-2.5 py-1 rounded-[2px] text-[10px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <Unlock className="w-3 h-3" /> Open
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-2 pt-2 border-t border-ink-700/25">
            <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Friends Ledger ({friends.length})
            </div>
            <form onSubmit={handleAddFriend} className="flex flex-wrap gap-1.5">
              <input
                type="email"
                required
                value={friendEmail}
                onChange={(e) => setFriendEmail(e.target.value)}
                placeholder="Friend's Google email"
                className="folio-input flex-1 min-w-[160px] px-2 py-1 rounded-[2px] text-xs"
              />
              <input
                type="text"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="Nickname"
                className="folio-input w-28 px-2 py-1 rounded-[2px] text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="brass-btn px-2.5 py-1 rounded-[2px] font-bold text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>
            {friends.length > 0 && (
              <div className="space-y-1 max-h-36 overflow-y-auto parchment-scroll">
                {friends.map((f) => (
                  <div
                    key={f.email}
                    className="folio-card px-2.5 py-1.5 rounded-[2px] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-ink-900">{f.displayName}</span>{' '}
                      <span className="text-[10px] italic text-ink-600">({f.email})</span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveFriend(f.email)}
                      className="p-0.5 text-ink-600 hover:text-pigment-carmine"
                      title="Remove friend"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </FolioModalShell>
  );
};
