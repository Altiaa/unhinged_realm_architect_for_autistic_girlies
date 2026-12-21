import { list, put } from '@vercel/blob';
import { hashKey } from './auth-session';

export interface CloudFriendRecord {
  email: string;
  displayName: string;
  addedAt: string;
}

export interface CloudInboxItem {
  id: string;
  chronicleId: string;
  chronicleTitle: string;
  turnNumber: number;
  senderName: string;
  senderEmail: string;
  unlockCode: string;
  filename: string;
  blobUrl: string;
  sentAt: string;
}

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

async function readJsonBlob<T>(pathname: string, fallback: T): Promise<T> {
  if (!isBlobConfigured()) return fallback;
  try {
    const res = await list({ prefix: pathname, limit: 1 });
    const match = res.blobs.find((b) => b.pathname === pathname) ?? res.blobs[0];
    if (!match) return fallback;
    const fetched = await fetch(match.url, { cache: 'no-store' });
    if (!fetched.ok) return fallback;
    return (await fetched.json()) as T;
  } catch (err) {
    console.error('[cloud-store] readJsonBlob failed:', pathname, err);
    return fallback;
  }
}

async function writeJsonBlob<T>(pathname: string, value: T): Promise<void> {
  if (!isBlobConfigured()) {
    throw new Error('Cloud storage (BLOB_READ_WRITE_TOKEN) is not configured.');
  }
  await put(pathname, JSON.stringify(value), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

export function friendsPath(accountId: string): string {
  return `realm-architect/friends/${hashKey(accountId)}.json`;
}

export function inboxPath(email: string): string {
  return `realm-architect/inbox/${hashKey(email)}.json`;
}

export async function getFriends(accountId: string): Promise<CloudFriendRecord[]> {
  return readJsonBlob<CloudFriendRecord[]>(friendsPath(accountId), []);
}

export async function saveFriends(accountId: string, friends: CloudFriendRecord[]): Promise<void> {
  await writeJsonBlob(friendsPath(accountId), friends);
}

export async function getInbox(email: string): Promise<CloudInboxItem[]> {
  return readJsonBlob<CloudInboxItem[]>(inboxPath(email), []);
}

export async function saveInbox(email: string, items: CloudInboxItem[]): Promise<void> {
  await writeJsonBlob(inboxPath(email), items);
}

export async function uploadChronicleBlob(id: string, bytes: Buffer): Promise<string> {
  if (!isBlobConfigured()) {
    throw new Error('Cloud storage (BLOB_READ_WRITE_TOKEN) is not configured.');
  }
  const uploaded = await put(`realm-architect/bundles/${id}.chronicle`, bytes, {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/octet-stream',
  });
  return uploaded.url;
}
