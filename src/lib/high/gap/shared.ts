import type { Rng } from "../../elementary/types";
import type { HighProblem, HighTypeEntry } from "../types";

/**
 * 고등 보강 유형 (2026-12-22) — 학교 시험에 자주 나오는데 은행에 쌍둥이가 없던 74유형.
 *
 * RPM 색인에 없는, 우리가 지은 유형이라 등록부를 따로 둔다 — 본 등록부(`../generate.ts`)는
 * 「등록 ∪ 보류 = RPM 색인」을 시험이 지킨다. 유형 번호는 보강 목록의 번호다.
 */
export const HIGH_GAP_BOOK = "high-gap-20261222";

export type GapBody = Pick<
  HighProblem,
  "content" | "answer" | "solution" | "difficulty" | "facts"
> &
  Partial<Pick<HighProblem, "distractors" | "figureSpec">>;

/** `grade` 는 시드의 과목명(`공통수학2`), `section` 은 그 과목 소단원 이름 그대로. */
export function gapEntry(
  grade: string,
  section: string,
  id: string,
  title: string,
  make: (rng: Rng) => GapBody,
): HighTypeEntry {
  const meta = {
    grade,
    unitSection: section,
    rpmBook: HIGH_GAP_BOOK,
    rpmMinor: section,
    rpmType: id,
    rpmTitle: title,
  };
  return {
    key: `${HIGH_GAP_BOOK}|${section}|${id}`,
    ...meta,
    handler: (rng) => ({ ...meta, ...make(rng) }),
  };
}
