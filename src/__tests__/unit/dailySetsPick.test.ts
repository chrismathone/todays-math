import { describe, expect, it } from "vitest";
import type { Difficulty } from "@/contracts/common.contract";
import {
  LEVELS,
  pickUnitSets,
  type SetCandidate,
} from "@/lib/dailySets/pickSets";

const fam = (familyKey: string, difficulty: Difficulty, n: number) =>
  Array.from({ length: n }, (_, i): SetCandidate => ({
    id: `${familyKey}-${difficulty}-${i}`,
    familyKey,
    difficulty,
  }));

const full = [
  ...fam("a", "연산", 5),
  ...fam("b", "기본", 4),
  ...fam("c", "응용", 6),
  ...fam("d", "심화하", 4),
  ...fam("e", "심화중", 4),
];

describe("진도별 고정 일일테스트 — 회차 넷 고르기(원장님 2026-12-26)", () => {
  it("다섯 자리 × 회차 넷 — 같은 자리는 같은 유형 · 회차끼리 문항이 다르다", () => {
    const r = pickUnitSets("u1", full);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.rounds).toHaveLength(4);
    expect(r.slots.map((s) => s.familyKey)).toEqual(["a", "b", "c", "d", "e"]);
    for (let p = 0; p < 5; p++) {
      const column = r.rounds.map((round) => round[p]);
      expect(new Set(column).size).toBe(4);
      for (const id of column)
        expect(id.startsWith(r.slots[p].familyKey)).toBe(true);
    }
  });

  it("다시 돌려도 같은 시험지 · 입력 차례에 흔들리지 않는다", () => {
    expect(pickUnitSets("u1", full)).toEqual(
      pickUnitSets("u1", [...full].reverse()),
    );
  });

  it("한 유형은 한 자리만 — 1단계 연산이 없으면 기본으로 내려가되 2단계는 다른 유형", () => {
    const pool = [
      ...fam("b", "기본", 4),
      ...fam("b2", "기본", 4),
      ...fam("c", "응용", 4),
      ...fam("d", "심화하", 4),
      ...fam("e", "심화중", 4),
    ];
    const r = pickUnitSets("u1", pool);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(new Set(r.slots.map((s) => s.familyKey)).size).toBe(5);
    expect(r.slots[0].difficulty).toBe("기본");
  });

  it("같은 문항의 다른 형식은 한 문항으로 센다 — 넷이 안 되면 그 유형은 못 쓴다", () => {
    const pool = full.filter((c) => c.familyKey !== "e");
    const twins: SetCandidate[] = [0, 1, 2, 3].map((i) => ({
      id: `e-${i}`,
      familyKey: "e",
      difficulty: "심화중",
      questionGroupKey: i < 2 ? "g1" : "g2",
    }));
    const r = pickUnitSets("u1", [...pool, ...twins]);
    // e 는 서로 다른 문항이 둘뿐 → 5단계는 심화하로 내려가는데 d 는 이미 4단계가 썼다
    expect(r).toEqual({
      ok: false,
      reason: `5단계(${LEVELS[4].join("·")})에 문항 넷 이상인 유형이 없음`,
    });
  });
});

describe("네 회차의 답 형식", () => {
  it("넷이 되는 형식이 있으면 그 형식으로만 — 섞이지 않는다", () => {
    const mixed: SetCandidate[] = [
      ...[0, 1, 2, 3].map((i) => ({
        id: `b-short-${i}`,
        familyKey: "b",
        difficulty: "기본" as const,
        questionType: "단답형",
      })),
      ...[0, 1].map((i) => ({
        id: `b-mcq-${i}`,
        familyKey: "b",
        difficulty: "기본" as const,
        questionType: "객관식",
      })),
    ];
    const pool = [...full.filter((c) => c.familyKey !== "b"), ...mixed];
    const r = pickUnitSets("u1", pool);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const column = r.rounds.map((round) => round[1]);
    expect(column.every((id) => id.startsWith("b-short-"))).toBe(true);
  });
});
