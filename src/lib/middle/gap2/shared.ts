import type { Rng } from "../../elementary/types";
import type { Body } from "../chooseShared";
import type { MidProblem, TypeEntry } from "../types";

/**
 * 중학 보강 2차 (2026-12-22) — 기출에 자주 나오는데 자체 문항이 «비슷»에 그치던 유형.
 * RPM 색인에 없는, 우리가 지은 유형이다. 유형 번호는 보강 목록의 번호다.
 */
export const MID_GAP_BOOK = "gap-20261222";

export type MidGapBody = Body & Pick<MidProblem, "difficulty">;

/** `grade` 는 `중1`·`중2`·`중3`, `section` 은 시드의 소단원 이름 그대로. */
export function midGapEntry(
  grade: string,
  section: string,
  id: string,
  title: string,
  make: (rng: Rng) => MidGapBody,
): TypeEntry {
  const meta = {
    grade,
    unitSection: section,
    rpmBook: MID_GAP_BOOK,
    rpmMinor: section,
    rpmType: id,
    rpmTitle: title,
  };
  return {
    key: `${MID_GAP_BOOK}|${section}|${id}`,
    ...meta,
    handler: (rng) => ({ ...meta, figureSpec: null, ...make(rng) }),
  };
}
