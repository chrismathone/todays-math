import type { ArcadeRecordStore } from "./records";

/**
 * 단원마다 «다시 볼 유형» — 그 브라우저에만 둔다. 장기 복습 일정과는 따로다.
 * 못 맞히면 2 오르고(끝 4), 맞히면 1 내린다. 0 이 되면 지운다 — 두 번 이어 맞혀야 한 번 틀린 것이 풀린다.
 */
export type WeakKinds = Readonly<Record<string, number>>;

const MAX = 4;
const keyOf = (chapterKey: string) => `math-arcade:weak:v1:${chapterKey}`;

export function readWeakKinds(
  store: ArcadeRecordStore | null,
  chapterKey: string,
): WeakKinds {
  try {
    const value: unknown = JSON.parse(
      store?.getItem(keyOf(chapterKey)) ?? "{}",
    );
    if (typeof value !== "object" || value === null || Array.isArray(value))
      return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) && entry[1] > 0 && entry[1] <= MAX,
      ),
    );
  } catch {
    return {};
  }
}

export function updateWeakKinds(
  weak: WeakKinds,
  results: readonly { kind: string; right: boolean }[],
): WeakKinds {
  const next: Record<string, number> = { ...weak };
  for (const { kind, right } of results) {
    const level = Math.min(MAX, (next[kind] ?? 0) + (right ? -1 : 2));
    if (level > 0) next[kind] = level;
    else delete next[kind];
  }
  return next;
}

export function saveWeakKinds(
  store: ArcadeRecordStore | null,
  chapterKey: string,
  results: readonly { kind: string; right: boolean }[] | undefined,
): void {
  if (!store || !results?.length) return;
  try {
    store.setItem(
      keyOf(chapterKey),
      JSON.stringify(
        updateWeakKinds(readWeakKinds(store, chapterKey), results),
      ),
    );
  } catch {
    // 저장소가 막혀 있어도 한 판은 끝난다
  }
}

/** 약한 것부터의 유형 목록. */
export const weakKindList = (weak: WeakKinds) =>
  Object.entries(weak)
    .sort(([, a], [, b]) => b - a)
    .map(([kind]) => kind);
