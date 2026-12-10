/**
 * 듣기평가 연습 세트를 어디서 읽나 — 연습 서비스가 기대는 자리(D-166).
 *
 * 세트를 들이는 길(원본 받기 · 문장 구간 · 승인 기록)은 `listen-core` 갈래의 몫이다. 그 저장소가 서기 전까지
 * 운영은 `unavailablePracticeCatalog`(503)다. 시험과 /dev 는 `memoryPracticeCatalog` 를 쓴다.
 * 🔴 어느 쪽이든 세트는 계약(`listeningPracticeSetSchema`)으로 한 번 거른다 — 승인 기록(D-166)이 없는 세트는 못 들어온다.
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

export function memoryPracticeCatalog(
  sets: readonly unknown[],
): PracticeCatalog {
  const parsed = sets.map((s) => listeningPracticeSetSchema.parse(s));
  const byId = new Map(parsed.map((s) => [s.setId, s]));
  return {
    get: async (setId) => byId.get(setId) ?? null,
    summaries: async () => parsed.map(summarizeSet),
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
