/**
 * 진도별 고정 일일테스트 — 차시 하나의 회차 넷을 고른다(원장님 2026-12-26).
 *
 * «미리 정해놓은 확인테스트와 일일테스트가 난이도 1~5정도로 5문항씩 모든 진도마다 세트가 있었으면 좋겠음.
 *  거기에 추가로 3회분 정도의 숫자변경한 문제 세트가 3세트씩 · 모든학생이 같은 시험지로»
 *
 * ## 규칙
 * - 한 회차는 다섯 자리, 자리 번호가 곧 난이도 단계다. 자리마다 은행 난이도를 앞에서부터 찾는다(`LEVELS`).
 * - 한 자리는 **한 유형**(`familyKey`)이다. 그 유형에 그 난이도의 서로 다른 문항이 넷 이상 있어야 고른다 —
 *   회차 1~4 가 같은 유형의 다른 문항(엔진이 숫자만 바꿔 낸 것)이다.
 * - 한 회차 안에서 다섯 자리는 서로 다른 유형이다.
 * - 고르는 차례는 차시 id 와 유형 · 문항 id 의 해시로 정한다 — 다시 돌려도 같은 시험지가 나온다.
 * - 다섯 자리를 다 못 채우면 그 차시는 비운다(까닭과 함께). 모자란 시험지를 «세트»라 부르지 않는다.
 *
 * 순수 함수 — DB 는 `scripts/daily-sets/build.ts` 가 읽고 쓴다.
 */
import { createHash } from "node:crypto";
import type { Difficulty } from "@/contracts/common.contract";
import { questionIdOf } from "@/lib/problem/questionIdentity";

export const DAILY_SET_BUILDER = "daily-sets-v2";
export const ROUNDS = 4;
export const POSITIONS = 5;

/** 자리(난이도 단계 1~5)마다 찾을 은행 난이도 — 앞의 것이 있으면 그것을 쓴다. 심화상은 쓰지 않는다. */
export const LEVELS: readonly (readonly Difficulty[])[] = [
  ["연산", "기본"],
  ["기본", "연산", "응용"],
  ["응용", "기본"],
  ["심화하", "응용", "심화중"],
  ["심화중", "심화하", "응용"],
];

export interface SetCandidate {
  id: string;
  familyKey: string;
  difficulty: Difficulty;
  questionGroupKey?: string | null;
  /** 답의 형식(객관식 · 단답형 …) — 네 회차가 같은 형식이면 그쪽을 고른다 */
  questionType?: string | null;
}

export type UnitSetsResult =
  | {
      ok: true;
      /** rounds[r][p] — 회차 r+1 의 자리 p+1 문항 id */
      rounds: string[][];
      /** 자리마다 고른 유형과 은행 난이도 */
      slots: { familyKey: string; difficulty: Difficulty }[];
    }
  | { ok: false; reason: string };

const hash = (s: string) => createHash("sha256").update(s).digest("hex");

export function pickUnitSets(
  unitId: string,
  candidates: readonly SetCandidate[],
): UnitSetsResult {
  // 유형 · 난이도마다 «서로 다른 문항» 하나씩(같은 문항의 다른 형식은 한 번만)
  const byFamilyLevel = new Map<string, Map<string, SetCandidate>>();
  for (const c of candidates) {
    const key = `${c.familyKey}\u0000${c.difficulty}`;
    let questions = byFamilyLevel.get(key);
    if (!questions) byFamilyLevel.set(key, (questions = new Map()));
    const qid = questionIdOf(c);
    const kept = questions.get(qid);
    // 같은 문항의 여러 형식 가운데 하나 — 해시가 작은 쪽(늘 같은 것)
    if (!kept || hash(`${unitId}:${c.id}`) < hash(`${unitId}:${kept.id}`))
      questions.set(qid, c);
  }

  const usedFamilies = new Set<string>();
  const slots: { familyKey: string; difficulty: Difficulty }[] = [];
  const columns: string[][] = [];
  for (let p = 0; p < POSITIONS; p++) {
    let chosen: {
      familyKey: string;
      difficulty: Difficulty;
      ids: string[];
    } | null = null;
    for (const difficulty of LEVELS[p]) {
      const options: { familyKey: string; ids: string[]; order: string }[] = [];
      for (const [key, questions] of byFamilyLevel) {
        const [familyKey, level] = key.split("\u0000");
        if (level !== difficulty || usedFamilies.has(familyKey)) continue;
        if (questions.size < ROUNDS) continue;
        // 네 회차는 같은 답 형식으로(1회는 단답, 2회는 객관식 — 처럼 갈리지 않게). 넷이 되는 형식이 없으면 섞는다.
        const ranked = [...questions.values()].sort((a, b) =>
          hash(`${unitId}:${a.id}`).localeCompare(hash(`${unitId}:${b.id}`)),
        );
        const byFormat = new Map<string, SetCandidate[]>();
        for (const q of ranked) {
          const f = q.questionType ?? "";
          byFormat.set(f, [...(byFormat.get(f) ?? []), q]);
        }
        const sameFormat = [...byFormat.values()]
          .filter((list) => list.length >= ROUNDS)
          .sort(
            (a, b) => b.length - a.length || a[0].id.localeCompare(b[0].id),
          )[0];
        const ids = (sameFormat ?? ranked).slice(0, ROUNDS).map((q) => q.id);
        options.push({ familyKey, ids, order: hash(`${unitId}:${familyKey}`) });
      }
      if (options.length) {
        options.sort((a, b) => a.order.localeCompare(b.order));
        chosen = { ...options[0], difficulty };
        break;
      }
    }
    if (!chosen)
      return {
        ok: false,
        reason: `${p + 1}단계(${LEVELS[p].join("·")})에 문항 넷 이상인 유형이 없음`,
      };
    usedFamilies.add(chosen.familyKey);
    slots.push({ familyKey: chosen.familyKey, difficulty: chosen.difficulty });
    columns.push(chosen.ids);
  }
  const rounds = Array.from({ length: ROUNDS }, (_, r) =>
    columns.map((ids) => ids[r]),
  );
  return { ok: true, rounds, slots };
}
