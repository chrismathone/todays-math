import { describe, expect, it } from "vitest";
import { chooseRound, loadFixedSet } from "@/lib/dailySets/fixedSet";

const set = (round: number) => ({
  id: `s${round}`,
  round,
  items: [1, 2, 3, 4, 5].map((position) => ({
    position,
    problemId: `r${round}p${position}`,
  })),
});

/** loadFixedSet 이 읽는 두 조회만 흉내 — 반이 «오늘 전에» 낸 시험지의 문항 */
function reader(pastTests: { testId: string; problemIds: string[] }[]) {
  return {
    dailyTestSet: { findMany: async () => [set(3), set(1), set(2), set(4)] },
    testProblem: {
      findMany: async ({ where }: { where: { problemId: { in: string[] } } }) =>
        pastTests.flatMap((t) =>
          t.problemIds
            .filter((id) => where.problemId.in.includes(id))
            .map((problemId) => ({ testId: t.testId, problemId })),
        ),
    },
  } as never;
}

const args = { classId: "c", unitId: "u", testDate: "2026-12-27" };

describe("진도별 고정 일일테스트 — 반의 회차 고르기(원장님 2026-12-26)", () => {
  it("처음이면 1회 — 문항은 자리(난이도 1~5) 차례", async () => {
    const r = await loadFixedSet(reader([]), args);
    expect(r).toEqual({
      setId: "s1",
      round: 1,
      problemIds: ["r1p1", "r1p2", "r1p3", "r1p4", "r1p5"],
    });
  });

  it("반이 1회를 썼으면 2회 — 학생 넷이 1회를 쳤어도 한 번 쓴 것", async () => {
    const past = ["a", "b", "c", "d"].map((s) => ({
      testId: s,
      problemIds: set(1).items.map((i) => i.problemId),
    }));
    expect((await loadFixedSet(reader(past), args))?.round).toBe(2);
  });

  it("넷을 다 썼으면 가장 적게 쓴 회차(같으면 앞)", () => {
    expect(
      chooseRound(
        [1, 2, 3, 4],
        new Map([
          [1, 2],
          [2, 1],
          [3, 1],
          [4, 2],
        ]),
      ),
    ).toBe(2);
    expect(chooseRound([], new Map())).toBeNull();
  });

  it("세트가 없는 차시는 null — 부르는 쪽이 예전처럼 뽑는다", async () => {
    const empty = {
      dailyTestSet: { findMany: async () => [] },
      testProblem: { findMany: async () => [] },
    } as never;
    expect(await loadFixedSet(empty, args)).toBeNull();
  });
});
