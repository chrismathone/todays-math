/**
 * 듣기평가 연습 세트를 어디서 읽나 — 연습 서비스가 기대는 자리(D-166).
 *
 * 세트를 들이는 길(원본 받기 · 문장 구간 · 승인 기록)은 `listen-core` 갈래의 몫이고, 들인 세트를 싣고 읽는 저장소는
 * `setStore.ts`(`createStoredPracticeCatalog` — 운영 `runtime.server.ts` 의 `practiceCatalog`, 표가 없으면 503)다.
 * 시험과 /dev 는 `memoryPracticeCatalog` 를 쓴다(표가 서기 전의 대역 `unavailablePracticeCatalog` 는 저장소가 서서 걷었다).
 * 🔴 어느 쪽이든 세트는 계약(`listeningPracticeSetSchema`)으로 한 번 거른다 — 승인 기록(D-166)이 없는 세트는 못 들어온다.
 *
 * 판(version) — 세트를 고치면 판이 오른다. 판 · 실전은 연 때의 판 번호를 적고(`set_version`), 문항 화면 · 받아쓰기 채점 ·
 * 리포트의 문장 글은 그 판을 읽는다(`setAtVersion`). 판을 아는 목록(운영 `createStoredPracticeCatalog` — `setStore.ts`)은
 * `current` · `version` 을 준다(`StoredPracticeSet` 은 `VersionedPracticeSet` 에 매체 지도를 더한 꼴). 판을 모르는 목록은 1 판.
 * 음원 · 그림 길(`media.ts`)도 판 · 실전에 적힌 판으로 같은 `version` 을 읽는다.
 */
import {
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  isBankSet,
  listeningBankSetSchema,
  type SharedPracticeSet,
} from "@/contracts/listeningPracticeBank.contract";
import type { CatalogSetSummary } from "./homework";

/** 번호로 찾으면 은행 묶음도 나온다. 🔴 `summaries` 는 회차 세트만이다 — 회차로 내는 과제 · 회차 목록이 이것을 쓴다 */
export interface PracticeCatalog {
  get(setId: string): Promise<SharedPracticeSet | null>;
  summaries(): Promise<CatalogSetSummary[]>;
  /** 지금 판(번호와 함께) — 없으면 `get` 의 세트를 1 판으로 본다 */
  current?(setId: string): Promise<VersionedPracticeSet | null>;
  /** 옛 판 — 학생 기록이 가리키는 판 */
  version?(
    setId: string,
    version: number,
  ): Promise<VersionedPracticeSet | null>;
}
export interface VersionedPracticeSet {
  set: SharedPracticeSet;
  version: number;
  /** 거둔 은행 묶음 — 이미 낸 과제에서만 읽는다 */
  retired?: boolean;
}

/** 세트의 지금 판과 그 번호 — 판 · 실전을 열 때 적는다 */
export async function currentSet(
  catalog: PracticeCatalog,
  setId: string,
): Promise<VersionedPracticeSet | null> {
  if (catalog.current) return catalog.current(setId);
  const set = await catalog.get(setId);
  return set ? { set, version: 1 } : null;
}

/**
 * 기록이 가리키는 판의 세트. 판을 모르는 목록 · 그 판이 없어진 목록은 지금 판(세트가 목록에서 빠졌으면 null).
 */
export async function setAtVersion(
  catalog: PracticeCatalog,
  setId: string,
  version: number,
): Promise<SharedPracticeSet | null> {
  if (catalog.version) {
    const found = await catalog.version(setId, version);
    if (found) return found.set;
  }
  return catalog.get(setId);
}

/** 회차 세트만 — 은행 묶음은 회차 목록 · 실전 · 회차 리포트에 없는 세트다 */
export const roundSet = (
  set: SharedPracticeSet | null | undefined,
): ListeningPracticeSet | null => (set && !isBankSet(set) ? set : null);

export function summarizeSet(set: ListeningPracticeSet): CatalogSetSummary {
  return {
    setId: set.setId,
    grade: set.grade,
    year: set.year,
    round: set.round,
    kind: set.kind,
    items: set.items.map((i) => ({
      itemId: i.itemId,
      number: i.number,
      type: i.type,
    })),
  };
}

/**
 * 메모리 목록(시험 · /dev) — 처음 받은 세트가 1 판. `publish` 로 같은 setId 의 새 판을 올리면 그것이 지금 판이 되고
 * 옛 판은 `version` 으로 남는다(판이 바뀐 뒤의 기록을 시험한다). `bank` 는 은행 묶음 — 번호로만 나온다.
 */
export function memoryPracticeCatalog(
  sets: readonly unknown[],
  bank: readonly unknown[] = [],
): PracticeCatalog & { publish(set: unknown): number } {
  const rounds = sets.map((s) => listeningPracticeSetSchema.parse(s));
  const versions = new Map<string, SharedPracticeSet[]>(
    [...rounds, ...bank.map((s) => listeningBankSetSchema.parse(s))].map(
      (s) => [s.setId, [s]],
    ),
  );
  const latest = (setId: string) => {
    const list = versions.get(setId);
    return list ? { set: list.at(-1)!, version: list.length } : null;
  };
  return {
    get: async (setId) => latest(setId)?.set ?? null,
    summaries: async () =>
      rounds.map(({ setId }) =>
        summarizeSet(latest(setId)!.set as ListeningPracticeSet),
      ),
    current: async (setId) => latest(setId),
    version: async (setId, version) => {
      const set = versions.get(setId)?.[version - 1];
      return set ? { set, version } : null;
    },
    publish(raw) {
      const set =
        raw && typeof raw === "object" && isBankSet(raw)
          ? listeningBankSetSchema.parse(raw)
          : listeningPracticeSetSchema.parse(raw);
      const list = versions.get(set.setId);
      if (!list) throw new Error(`없는 세트: ${set.setId}`);
      list.push(set);
      return list.length;
    },
  };
}
