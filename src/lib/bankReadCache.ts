import "server-only";
import { currentBankReadFingerprint } from "./bankReadFingerprint";

/** Public bank reads only. Never put recent/owner/branch-dependent reads here. */
export const BANK_COUNTS_CACHE_KEY = "question-bank-counts-v1";
export const BANK_COUNTS_TTL_MS = 15_000;
export const BANK_VERIFIED_TTL_MS = 60 * 60_000;
/**
 * 형식 칸이 빈 문항이 남아 있을 때. 지문은 모든 문항의 판을 담으므로 셈은 그대로 옳고, 문항이 바뀌면
 * 지문이 바뀌어 바로 다시 센다. 짧게 두는 까닭은 하나 — 읽으면서 빈 칸을 채우는 일을 이따금 다시 해 본다.
 * (예전에는 아예 안 남겨, 빈 칸 6,717개가 있던 나흘 동안 요청마다 25만 줄을 다시 셌다 — 2026-12-26.)
 */
export const BANK_UNFILLED_TTL_MS = 5 * 60_000;
const ttlOf = (fingerprint: ReturnType<typeof currentBankReadFingerprint>) =>
  !fingerprint
    ? BANK_COUNTS_TTL_MS
    : fingerprint.invalid === "0"
      ? BANK_VERIFIED_TTL_MS
      : BANK_UNFILLED_TTL_MS;
const MAX_ENTRIES = 64;
const entries = new Map<
  string,
  { expires: number; pending: Promise<unknown> }
>();

// Keep only grouped representative IDs, never candidate rows or problem bodies.
// UUID strings and their array slots are bounded independently of the count cache.
export const BANK_LIST_CACHE_MAX_ENTRIES = 3;
export const BANK_LIST_CACHE_MAX_IDS = 250_000;
export interface BankQuestionList {
  total: number;
  ids: readonly string[];
}
const lists = new Map<
  string,
  { expires: number; pending: Promise<BankQuestionList>; size: number }
>();

/** In-process imports invalidate immediately; direct SQL imports rotate BANK_COUNTS_EPOCH.
 * Question reads additionally validate DB row versions on every request, across
 * processes. Legacy reads retain the short TTL. No authorization result is cached.
 */
export function invalidateBankReadCache() {
  entries.clear();
  lists.clear();
}
export function cachedBankRead<T>(
  key: string,
  read: () => Promise<T>,
): Promise<T> {
  const fingerprint = currentBankReadFingerprint();
  const cacheKey = `${BANK_COUNTS_CACHE_KEY}:${process.env.BANK_COUNTS_EPOCH ?? "0"}:${fingerprint?.token ?? "ttl"}:${key}`;
  const current = entries.get(cacheKey);
  if (current && current.expires > Date.now())
    return current.pending as Promise<T>;
  if (entries.size >= MAX_ENTRIES) entries.delete(entries.keys().next().value!);
  const entry = { expires: Infinity, pending: Promise.resolve().then(read) };
  entries.set(cacheKey, entry);
  entry.pending.then(
    () => {
      entry.expires = Date.now() + ttlOf(fingerprint);
    },
    () => {
      if (entries.get(cacheKey) === entry) entries.delete(cacheKey);
    },
  );
  return entry.pending;
}

/** Same fingerprint/TTL/epoch/write invalidation as counts; separate list budget. */
export function cachedBankQuestionList(
  key: string | null,
  read: () => Promise<BankQuestionList>,
): Promise<BankQuestionList> {
  if (key === null) return read();
  const fingerprint = currentBankReadFingerprint();
  const cacheKey = `${process.env.BANK_COUNTS_EPOCH ?? "0"}:${fingerprint?.token ?? "ttl"}:${key}`;
  const current = lists.get(cacheKey);
  if (current && current.expires > Date.now()) return current.pending;
  // Drop expired values before enforcing both limits. Pending reads coalesce,
  // but an evicted/invalidated read can never reinsert itself on completion.
  for (const [storedKey, entry] of lists)
    if (entry.expires <= Date.now()) lists.delete(storedKey);
  if (lists.size >= BANK_LIST_CACHE_MAX_ENTRIES)
    lists.delete(lists.keys().next().value!);
  const entry = {
    expires: Infinity,
    pending: Promise.resolve().then(read),
    size: 0,
  };
  lists.set(cacheKey, entry);
  entry.pending.then(
    (value) => {
      if (lists.get(cacheKey) !== entry) return;
      entry.expires = Date.now() + ttlOf(fingerprint);
      entry.size = value.ids.length;
      if (entry.size > BANK_LIST_CACHE_MAX_IDS) {
        lists.delete(cacheKey);
        return;
      }
      let size = [...lists.values()].reduce((sum, list) => sum + list.size, 0);
      while (size > BANK_LIST_CACHE_MAX_IDS) {
        const oldest = lists.keys().next().value!;
        size -= lists.get(oldest)!.size;
        lists.delete(oldest);
      }
    },
    () => {
      if (lists.get(cacheKey) === entry) lists.delete(cacheKey);
    },
  );
  return entry.pending;
}

/** Pagination changes only slicing, never the grouped list or its ordering. */
export function publicBankListQueryKey(params: URLSearchParams) {
  const query = new URLSearchParams(params);
  query.delete("page");
  query.delete("pageSize");
  return publicBankQueryKey(query);
}

export function publicBankQueryKey(params: URLSearchParams) {
  // Engine provenance can change on a metadata-only repair. The bank
  // fingerprint does not track problem_metadata revisions.
  if (params.has("engineOnly")) return null;
  if (
    ["recent", "excludeIds", "excludeFamiliesOf", "familyOf", "ids"].some(
      (key) => params.has(key),
    )
  )
    return null;
  return JSON.stringify([...params].sort(([a], [b]) => a.localeCompare(b)));
}
