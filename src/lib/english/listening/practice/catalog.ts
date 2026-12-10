/**
 * 듣기평가 연습 세트를 어디서 읽나 — 연습 서비스가 기대는 자리(D-166).
 *
 * 세트를 들이는 길(원본 받기 · 문장 구간 · 승인 기록)은 `listen-core` 갈래의 몫이다. 그 저장소가 서기 전까지
 * 운영은 `unavailablePracticeCatalog`(503)다. 시험과 /dev 는 `memoryPracticeCatalog` 를 쓴다.
 * 🔴 어느 쪽이든 세트는 계약(`listeningPracticeSetSchema`)으로 한 번 거른다 — 승인 기록(D-166)이 없는 세트는 못 들어온다.
 *
 * 판(version) — 세트를 고치면 판이 오른다. 판 · 실전은 연 때의 판 번호를 적고(`set_version`), 문항 화면 · 받아쓰기 채점 ·
 * 리포트의 문장 글은 그 판을 읽는다(`setAtVersion`). 판을 아는 목록(세트 저장소 갈래의 `createStoredPracticeCatalog`)은
 * `current` · `version` 을 준다 — 이 두 자리는 그 갈래의 `StoredPracticeCatalog` 와 같은 이름 · 꼴이다. 판을 모르는 목록은 1 판.
 */
import {
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import type { CatalogSetSummary } from "./homework";
import { PracticeError } from "./store";

export interface PracticeCatalog {
  get(setId: string): Promise<ListeningPracticeSet | null>;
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
  set: ListeningPracticeSet;
  version: number;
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
): Promise<ListeningPracticeSet | null> {
  if (catalog.version) {
    const found = await catalog.version(setId, version);
    if (found) return found.set;
  }
  return catalog.get(setId);
}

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
 * 옛 판은 `version` 으로 남는다(판이 바뀐 뒤의 기록을 시험한다).
 */
export function memoryPracticeCatalog(
  sets: readonly unknown[],
): PracticeCatalog & { publish(set: unknown): number } {
  const parsed = sets.map((s) => listeningPracticeSetSchema.parse(s));
  const order = parsed.map((s) => s.setId);
  const versions = new Map(parsed.map((s) => [s.setId, [s]]));
  const latest = (setId: string) => {
    const list = versions.get(setId);
    return list ? { set: list.at(-1)!, version: list.length } : null;
  };
  return {
    get: async (setId) => latest(setId)?.set ?? null,
    summaries: async () => order.map((id) => summarizeSet(latest(id)!.set)),
    current: async (setId) => latest(setId),
    version: async (setId, version) => {
      const set = versions.get(setId)?.[version - 1];
      return set ? { set, version } : null;
    },
    publish(raw) {
      const set = listeningPracticeSetSchema.parse(raw);
      const list = versions.get(set.setId);
      if (!list) throw new Error(`없는 세트: ${set.setId}`);
      list.push(set);
      return list.length;
    },
  };
}

export const unavailablePracticeCatalog: PracticeCatalog = {
  get: async () => {
    throw new PracticeError(
      503,
      "UNAVAILABLE",
      "듣기평가 연습 세트가 아직 들어오지 않았습니다.",
    );
  },
  summaries: async () => {
    throw new PracticeError(
      503,
      "UNAVAILABLE",
      "듣기평가 연습 세트가 아직 들어오지 않았습니다.",
    );
  },
};
