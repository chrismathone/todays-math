/**
 * 지문 과제 반별 결과 지면 — 과제 상세를 장으로 나누는 순수 함수(`resultSheetPages.ts`). 반마다 새 장인가, 학생이 빠지거나 겹치지
 * 않는가, 머리 수치가 화면의 요약 한 줄과 같은 수인가를 서버 응답의 꼴(`ReadingTaskDetail`)에서 바로 잰다.
 * 실제 높이(넘침)는 브라우저만 안다 — 여기서는 어림한 높이가 지면을 넘지 않는지만 본다.
 */
import { describe, expect, it } from "vitest";

import { resultSummaryText } from "@/components/english/reading-task/model";
import {
  goalAxis,
  resultSheets,
  SHEET_PX,
} from "@/components/english/reading-task/resultSheetPages";
import type {
  ReadingTarget,
  ReadingTaskDetail,
} from "@/components/english/reading-task/source";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";

const at = "2026-12-23T01:00:00.000Z";
/** 점수만 적으면 제출한 차수, null 이면 푸는 중, 둘이면 [점수, 판정 대기] */
const attempts = (
  ...rows: (number | null | [score: number, pending: number])[]
): ReadingTarget["attempts"] =>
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
let seq = 0;
const target = (patch: Partial<ReadingTarget> = {}): ReadingTarget => ({
  studentId: `s${++seq}`,
  name: "김하나",
  classId: "a",
  className: "중2 화목반",
  extraAttempts: 0,
  revokedAt: null,
  attempts: [],
  ...patch,
});
/** 이름 차례가 곧 만든 차례인 학생 n 명 */
const many = (n: number, patch: Partial<ReadingTarget> = {}) =>
  Array.from({ length: n }, (_, i) =>
    target({
      name: `가${String.fromCharCode(0xac00 + i * 28)}`,
      attempts: attempts(60),
      ...patch,
    }),
  );
const task = (
  targets: ReadingTarget[],
  patch: Partial<Pick<ReadingTaskDetail, "title" | "rules">> = {},
) => ({
  title: "3주차 지문 과제",
  rules: ENGLISH_READING_DEFAULT_RULES,
  targets,
  ...patch,
});
const noGoal = { ...ENGLISH_READING_DEFAULT_RULES, passMark: null };
const counts = (targets: ReadingTarget[], title?: string) =>
  resultSheets(task(targets, title ? { title } : {})).map(
    (page) => page.rows.length,
  );

describe("장 나누기", () => {
  it("반마다 새 장이고, 따로 고른 학생은 «개별 배정» 한 반으로 맨 뒤에 선다", () => {
    const pages = resultSheets(
      task([
        target({ name: "하늘", classId: null, className: null }),
        target({ name: "나래", classId: "b", className: "중3 월수반" }),
        target({ name: "다온" }),
        target({ name: "가온", revokedAt: at }),
        target({ name: null }),
        target({ name: "라희" }),
      ]),
    );
    expect(
      pages.map((page) => [
        page.title,
        page.people,
        page.rows.map((row) => row.name),
        page.no,
        page.of,
      ]),
    ).toEqual([
      [
        "중2 화목반",
        "3명 · 뺀 학생 1명",
        ["다온", "라희", "이름을 읽을 수 없음", "가온"],
        1,
        3,
      ],
      ["중3 월수반", "1명", ["나래"], 2, 3],
      ["개별 배정", "1명", ["하늘"], 3, 3],
    ]);
    expect(pages[0]!.rows.map((row) => row.removed)).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect(new Set(pages.map((page) => page.key)).size).toBe(3);
  });

  it("20명까지 한 장이고, 28명이면 23명과 5명으로 나뉜다", () => {
    expect(counts(many(14))).toEqual([14]);
    expect(counts(many(20))).toEqual([20]);
    expect(counts(many(28))).toEqual([23, 5]);
  });

  it("마지막 장에 한두 명만 남기지 않는다", () => {
    expect(counts(many(21))).toEqual([18, 3]);
    expect(counts(many(24))).toEqual([21, 3]);
  });

  it("머리 수치는 그 반의 첫 장에만, 반 평균과 메모는 마지막 장에만 싣는다", () => {
    const pages = resultSheets(task(many(28)));
    expect(
      pages.map((page) => [page.part, !!page.numbers, !!page.closing]),
    ).toEqual([
      [1, true, false],
      [2, false, true],
    ]);
    const [one] = resultSheets(task(many(14)));
    expect([one!.part, !!one!.numbers, !!one!.closing]).toEqual([
      1,
      true,
      true,
    ]);
  });

  it("몇 명이든 학생이 빠지거나 겹치지 않고, 어림한 높이가 지면을 넘지 않는다", () => {
    const long =
      "겨울방학 대비 외부 지문 과제 — 개구리의 겨울잠 · 도서관을 바꾼 사서 · 사라지는 시냇물 · 별을 세는 사람들 · 종이의 여행 (중2 2학기 기말 대비 보충)";
    for (const title of ["짧은 제목", long])
      for (const goal of [ENGLISH_READING_DEFAULT_RULES, noGoal])
        for (let n = 1; n <= 90; n++) {
          const targets = many(n).map((entry, i) =>
            i % 9 === 4 ? { ...entry, name: "가알렉산드라 빅토리아" } : entry,
          );
          const pages = resultSheets(task(targets, { title, rules: goal }));
          const ids = pages.flatMap((page) => page.rows.map((row) => row.key));
          expect(ids, `${n}명`).toHaveLength(n);
          expect(new Set(ids).size, `${n}명`).toBe(n);
          for (const page of pages) {
            expect(page.heightPx, `${n}명`).toBeLessThanOrEqual(SHEET_PX.inner);
            expect(page.rows.length, `${n}명`).toBeGreaterThanOrEqual(
              Math.min(n, 3),
            );
          }
          expect(pages.filter((page) => page.closing)).toHaveLength(1);
        }
  });

  it("제목이 여러 줄이거나 이름이 길어 줄이 높아지면 그만큼 덜 싣는다", () => {
    expect(
      counts(many(20), "가나다라마 바사아자차 ".repeat(12))[0],
    ).toBeLessThan(20);
    const names = many(20, {
      name: "크리스토퍼 알렉산더 존슨 주니어 막시밀리안",
    });
    expect(counts(names)[0]).toBeLessThan(20);
    const [page] = resultSheets(task(names));
    expect(page!.rows[0]!.nameLines).toBeGreaterThan(2);
    // 반 이름이 두 줄이 되어도 같다
    expect(
      counts(
        many(20, {
          className:
            "침산중학교 2학년 화목토 심화 내신 대비 특별 보충 수업반 둘째 묶음",
        }),
      )[0],
    ).toBeLessThan(20);
  });

  it("반 이름의 줄 수를 Chromium 에서 잰 것보다 적게 어림하지 않는다 — «(이어서)»까지 한 줄에 못 드는 이름", () => {
    const height = (className: string) =>
      resultSheets(task(many(1, { className })))[0]!.heightPx;
    // 이름만은 한 줄에 들지만 «(이어서)»가 다음 줄로 내려간다(잰 것: 두 줄)
    for (const className of [
      "기말) & · 도서관을 대비 — 산속의 외부 세는 사서 침산중학교",
      "지문 · 개구리 사서 침산중학교 대비 바꾼 침산중학교 도서관을",
    ])
      expect(height(className) - height("중2 화목반")).toBeCloseTo(
        SHEET_PX.classLine,
      );
  });

  it("받는 학생이 없는 과제는 지면이 없다", () => {
    expect(resultSheets(task([]))).toEqual([]);
  });
});

describe("머리 수치", () => {
  const targets = [
    target({ attempts: attempts(20, 80) }),
    target({ attempts: attempts([45, 2], null) }),
    target({ attempts: attempts(null) }),
    target(),
    target({ attempts: attempts([90, 5]), revokedAt: at }),
  ];

  it("화면의 요약 한 줄과 같은 수를 말한다 — 뺀 학생은 어디에도 들지 않는다", () => {
    const [page] = resultSheets(task(targets));
    expect(resultSummaryText(targets)).toBe(
      "제출 2 / 4명 · 평균 63점(잠정 포함) · 판정 대기 2",
    );
    expect(page!.numbers).toEqual({
      submitted: 2,
      live: 4,
      untouched: 1,
      solving: 1,
      average: 63,
      provisional: true,
      reached: 1,
      pending: 2,
      pendingStudents: 1,
    });
  });

  it("여러 장으로 나뉘어도 반 전체를 센다", () => {
    const pages = resultSheets(
      task([...many(27), target({ name: "히", attempts: attempts(100) })]),
    );
    expect(pages[0]!.numbers).toMatchObject({
      submitted: 28,
      live: 28,
      average: 61,
      reached: 1,
    });
  });

  it("목표 도달은 최근 점수로 센다 — 목표와 같으면 도달이고, 다시 푸는 중이어도 센다", () => {
    const [page] = resultSheets(
      task([
        target({ attempts: attempts(70) }),
        target({ attempts: attempts(69) }),
        target({ attempts: attempts(90, 60) }),
        target({ attempts: attempts(75, null) }),
        target({ attempts: attempts(100), revokedAt: at }),
      ]),
    );
    expect(page!.numbers!.reached).toBe(2);
  });

  it("목표 점수가 없으면 도달을 세지 않고, 아무도 안 냈으면 평균을 지어내지 않는다", () => {
    const [free] = resultSheets(
      task([target({ attempts: attempts(100) })], { rules: noGoal }),
    );
    expect(free!.numbers!.reached).toBeNull();
    const [none] = resultSheets(task([target(), target()]));
    expect(none!.numbers).toMatchObject({
      submitted: 0,
      live: 2,
      untouched: 2,
      solving: 0,
      average: null,
      provisional: false,
      reached: 0,
      pending: 0,
      pendingStudents: 0,
    });
    expect(none!.closing).toMatchObject({
      first: null,
      best: null,
      last: null,
    });
  });
});

describe("반 평균 줄", () => {
  it("1차 · 최고도 최근과 같은 분모(받는 학생 가운데 제출한 학생)로 낸다", () => {
    const [page] = resultSheets(
      task([
        target({ attempts: attempts(20, 80, 60) }),
        target({ attempts: attempts(45, null) }),
        target({ attempts: attempts(null) }),
        target(),
        target({ attempts: attempts(100), revokedAt: at }),
      ]),
    );
    const fixed = (score: number) => ({ score, provisional: false });
    expect(page!.closing).toMatchObject({
      first: fixed(33),
      best: fixed(63),
      last: fixed(53),
    });
    expect(page!.closing!.last!.score).toBe(page!.numbers!.average);
  });

  it("세 평균은 저마다 잠정인지를 안다 — 최근이 확정돼도 1차에 판정 대기가 남았으면 1차 평균은 잠정이다", () => {
    const [page] = resultSheets(
      task([
        target({ attempts: attempts([20, 1], 80) }),
        target({ attempts: attempts(40) }),
        // 뺀 학생의 잠정은 옮지 않는다
        target({ attempts: attempts([0, 3]), revokedAt: at }),
      ]),
    );
    expect(page!.numbers!.provisional).toBe(false);
    expect(page!.closing).toMatchObject({
      first: { score: 30, provisional: true },
      best: { score: 60, provisional: false },
      last: { score: 60, provisional: false },
    });
  });
});

describe("1차에서 최근까지의 점", () => {
  it("낸 차수가 없으면 점이 없고, 한 번 냈으면 두 점이 같다", () => {
    const [page] = resultSheets(
      task([
        target({ name: "가", attempts: attempts(40, 90, 80, null) }),
        target({ name: "나", attempts: attempts(0) }),
        target({ name: "다", attempts: attempts(null) }),
        target({ name: "라" }),
      ]),
    );
    expect(page!.rows.map((row) => row.dots)).toEqual([
      { first: 40, last: 80 },
      { first: 0, last: 0 },
      null,
      null,
    ]);
  });
});

describe("눈금의 글", () => {
  it("목표가 끝에 가까우면 겹치는 쪽의 0 이나 100 을 뺀다", () => {
    expect(goalAxis(70)).toEqual({ zero: true, goal: 70, hundred: true });
    expect(goalAxis(80)).toEqual({ zero: true, goal: 80, hundred: true });
    expect(goalAxis(90)).toEqual({ zero: true, goal: 90, hundred: false });
    expect(goalAxis(100)).toEqual({ zero: true, goal: 100, hundred: false });
    expect(goalAxis(5)).toEqual({ zero: false, goal: 5, hundred: true });
    expect(goalAxis(null)).toEqual({ zero: true, goal: null, hundred: true });
  });
});

describe("메모 칸의 줄", () => {
  it("넷까지 긋되, 칸이 낮으면 손으로 쓸 만한 간격이 남게 줄인다", () => {
    const lines = (n: number) =>
      resultSheets(task(many(n))).at(-1)!.closing!.memoLines;
    expect(lines(1)).toBe(4);
    expect(lines(14)).toBe(4);
    expect(lines(20)).toBeLessThan(4);
    expect(lines(20)).toBeGreaterThanOrEqual(1);
  });
});
