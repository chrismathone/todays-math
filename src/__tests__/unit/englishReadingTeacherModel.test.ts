/**
 * 지문 과제 — 교사 «과제 한 벌»의 반별 결과 셈(`model.ts`). 1차 · 최고 · 최근 점수와 잠정, 상태의 갈래, 요약 한 줄의 분모,
 * 반으로 묶는 차례를 서버 응답의 꼴(`ReadingTarget`)에서 바로 잰다.
 */
import { describe, expect, it } from "vitest";

import {
  groupCountText,
  resultGroups,
  resultSummaryText,
  targetResult,
} from "@/components/english/reading-task/model";
import type { ReadingTarget } from "@/components/english/reading-task/source";

type Attempt = ReadingTarget["attempts"][number];

const at = "2026-12-23T01:00:00.000Z";
/** 점수만 적으면 제출한 차수, null 이면 푸는 중 */
const attempts = (
  ...rows: (number | null | [score: number, pending: number])[]
): Attempt[] =>
  rows.map((row, index) => {
    const [score, pending] = Array.isArray(row) ? row : [row, 0];
    const open = score === null;
    return {
      ordinal: index + 1,
      startedAt: at,
      submittedAt: open ? null : at,
      score,
      correct: open ? null : score / 10,
      pending: open ? null : pending,
      total: open ? null : 10,
    };
  });
const target = (patch: Partial<ReadingTarget> = {}): ReadingTarget => ({
  studentId: "s",
  name: "김하나",
  classId: "a",
  className: "중2 A",
  extraAttempts: 0,
  revokedAt: null,
  attempts: [],
  ...patch,
});
const resultOf = (rows: Attempt[], passMark: number | null = 70) =>
  targetResult(target({ attempts: rows }), passMark);
const settled = (score: number) => ({ score, provisional: false });
const waiting = (score: number) => ({ score, provisional: true });

describe("한 학생의 1차 · 최고 · 최근", () => {
  it("푸는 중인 차수는 점수에 들지 않고 응시 횟수에만 든다", () => {
    expect(resultOf(attempts(40, 80, 60, null))).toMatchObject({
      first: settled(40),
      best: settled(80),
      last: settled(60),
      tries: 4,
    });
    expect(resultOf([])).toMatchObject({
      first: null,
      best: null,
      last: null,
      tries: 0,
    });
    expect(resultOf(attempts(null))).toMatchObject({
      first: null,
      last: null,
      tries: 1,
    });
  });

  it("판정 대기가 남은 차수의 점수만 잠정이다", () => {
    expect(resultOf(attempts([40, 1], 60))).toMatchObject({
      first: waiting(40),
      best: settled(60),
      last: settled(60),
      pending: 0,
    });
    expect(resultOf(attempts(40, [60, 2]))).toMatchObject({
      first: settled(40),
      best: waiting(60),
      last: waiting(60),
      pending: 2,
    });
  });

  it("최고 점수가 둘이면 확정된 쪽을 쓴다", () => {
    expect(resultOf(attempts([60, 1], 60)).best).toEqual(settled(60));
    expect(resultOf(attempts(60, [60, 1])).best).toEqual(settled(60));
  });
});

describe("상태", () => {
  it.each([
    ["시작 전", "미제출", [], 70, 0],
    ["처음 푸는 중", "푸는 중", attempts(null), 70, 0],
    ["다시 푸는 중", "다시 푸는 중", attempts(40, null), 70, 0],
    ["앞 차수의 대기가 남은 채", "다시 푸는 중", attempts([4, 1], null), 70, 1],
    ["목표와 같은 점수", "목표 도달", attempts(70), 70, 0],
    ["목표보다 낮은 점수", "목표 미달", attempts(69), 70, 0],
    ["대기가 남아도 이미 넘음", "목표 도달", attempts([70, 1]), 70, 1],
    ["대기가 남아 아직 모름", null, attempts([60, 2]), 70, 2],
    ["목표 없음", "제출", attempts(10), null, 0],
    ["목표 없음 · 대기", null, attempts([10, 3]), null, 3],
  ] as const)("%s — %s", (_scene, state, rows, passMark, pending) => {
    expect(resultOf([...rows], passMark)).toMatchObject({ state, pending });
  });

  it("뺀 학생은 점수가 남고, 판정 대기로 세지 않는다", () => {
    expect(
      targetResult(target({ attempts: attempts([40, 1]), revokedAt: at }), 70),
    ).toMatchObject({
      state: "대상에서 뺌",
      last: waiting(40),
      pending: 0,
    });
  });
});

describe("요약 한 줄", () => {
  it("평균의 분모는 제출한 학생이고 최근 점수로 낸다 — 뺀 학생은 어디에도 들지 않는다", () => {
    expect(
      resultSummaryText([
        target({ attempts: attempts(20, 80) }),
        target({ attempts: attempts(45, null) }),
        target({ attempts: attempts(null) }),
        target(),
        target({ attempts: attempts([0, 5]), revokedAt: at }),
      ]),
    ).toBe("제출 2 / 4명 · 평균 63점 · 판정 대기 0");
  });

  it("최근 점수에 잠정이 하나라도 들면 적는다", () => {
    expect(
      resultSummaryText([
        target({ attempts: attempts([40, 2]) }),
        target({ attempts: attempts([10, 1], 60) }),
      ]),
    ).toBe("제출 2 / 2명 · 평균 50점(잠정 포함) · 판정 대기 2");
  });

  it("제출한 학생이 없으면 평균을 지어내지 않는다", () => {
    expect(resultSummaryText([target()])).toBe(
      "제출 0 / 1명 · 평균 — · 판정 대기 0",
    );
  });
});

describe("반으로 묶기", () => {
  it("반 이름 차례 → 이름을 못 읽는 반 → 개별 배정, 안에서는 이름 차례에 뺀 학생이 맨 뒤", () => {
    const row = (
      name: string | null,
      classId: string | null,
      className: string | null,
      revokedAt: string | null = null,
    ) => target({ studentId: `${name}`, name, classId, className, revokedAt });
    const groups = resultGroups([
      row("하늘", null, null),
      row("나래", "b", "중3 B"),
      row("다온", "a", "중2 A"),
      row("가온", "a", "중2 A", at),
      row(null, "a", "중2 A"),
      row("라희", "a", "중2 A"),
      row("마루", "x", null),
      // 이름이 같은 다른 반은 섞지 않는다
      row("바다", "c", "중3 B"),
    ]);
    expect(
      groups.map((group) => [
        group.title,
        group.targets.map((entry) => entry.name),
      ]),
    ).toEqual([
      ["중2 A", ["다온", "라희", null, "가온"]],
      ["중3 B", ["나래"]],
      ["중3 B", ["바다"]],
      ["반 이름을 읽을 수 없음", ["마루"]],
      ["개별 배정", ["하늘"]],
    ]);
    expect(new Set(groups.map((group) => group.key)).size).toBe(5);
  });

  it("반의 인원은 받는 학생만 센다 — 뺀 학생은 따로 적는다", () => {
    const removed = target({ revokedAt: at });
    expect(groupCountText([target(), target()])).toBe("2명");
    expect(groupCountText([target(), target(), removed])).toBe(
      "2명 · 뺀 학생 1명",
    );
    expect(groupCountText([removed])).toBe("0명 · 뺀 학생 1명");
  });
});
