/**
 * 지문 과제 — 교사 «과제 한 벌»의 반별 결과 셈(`model.ts`). 1차 · 최고 · 최근 점수와 잠정, 상태의 갈래, 요약 한 줄의 분모,
 * 반으로 묶는 차례를 서버 응답의 꼴(`ReadingTarget`)에서 바로 잰다.
 */
import { describe, expect, it } from "vitest";

import {
  groupCountText,
  keptPicks,
  leaveSummary,
  pickOf,
  resultGroups,
  resultSummary,
  resultSummaryText,
  targetResult,
  wrongsLeftOut,
} from "@/components/english/reading-task/model";
import type {
  ReadingRecordQuestion,
  ReadingStudentRecord,
  ReadingTarget,
  ReadingTaskDetail,
} from "@/components/english/reading-task/source";
import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingLeave,
} from "@/contracts/englishReading.contract";
import { freezeReadingSnapshot } from "@/lib/english/reading/freeze";

import { readingSourceSet } from "../helpers/englishReadingFixture";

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
/** 학생 기록의 차수 — 나간 적이 없다 */
const recorded = (...rows: Parameters<typeof attempts>) =>
  attempts(...rows).map((entry) => ({ ...entry, leaves: [] }));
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

/** 문항 넷 — [낸 차수, 판정]. 답은 차수마다 다르다 */
type Verdict = NonNullable<ReadingRecordQuestion["verdict"]>;
const record = (
  rows: readonly [askedIn: number, verdict: Verdict][],
  patch: Partial<ReadingStudentRecord> = {},
): ReadingStudentRecord => ({
  taskId: "t",
  studentId: "s",
  extraAttempts: 0,
  revokedAt: null,
  attempt: 2,
  revision: 1,
  attempts: recorded(25, 50),
  questions: rows.map(([askedIn, verdict], index) => ({
    id: `s1q${index + 1}`,
    setId: "s1",
    number: index + 1,
    shownAs: index + 1,
    type: "서술형",
    grading: "judge",
    askedIn,
    solvingIn: null,
    answer: `${askedIn}차의 답`,
    verdict,
    by: "machine",
  })),
  ...patch,
});

describe("푸는 도중에 나간 기록", () => {
  const attempt = (
    ordinal: number,
    submittedAt: string | null,
    leaves: EnglishReadingLeave[],
  ): ReadingStudentRecord["attempts"][number] => ({
    ordinal,
    startedAt: "2026-12-23T01:00:00.000Z",
    submittedAt,
    score: null,
    correct: null,
    pending: null,
    total: null,
    leaves,
  });
  const at = (time: string) => `2026-12-23T${time}.000Z`;

  it("나간 적이 없으면 아무 말도 하지 않는다", () => {
    expect(leaveSummary([attempt(1, at("01:10:00"), [])])).toBeNull();
  });

  it("몇 번 · 모두 얼마나와 한 줄씩 — 시각은 학원 시각이다", () => {
    expect(
      leaveSummary([
        attempt(1, at("01:10:00"), [
          { at: at("01:02:00"), back: at("01:05:12"), via: "exit" },
          // 돌아온 기록 없이 제출했으면 제출한 때까지다
          { at: at("01:09:18"), back: null, via: "away" },
        ]),
        attempt(2, null, [{ at: at("02:00:00"), back: null, via: "away" }]),
      ]),
    ).toEqual({
      title: "푸는 도중에 나감 3번 · 모두 3분 54초",
      lines: [
        "1차 · 26.12.23 10:02 · 나가기 누름 · 3분 12초 뒤 돌아옴",
        "1차 · 26.12.23 10:09 · 화면을 벗어남 · 42초 뒤 제출",
        "2차 · 26.12.23 11:00 · 화면을 벗어남 · 아직 돌아오지 않음",
      ],
    });
  });

  it("한 시간이 넘으면 초는 적지 않는다", () => {
    expect(
      leaveSummary([
        attempt(1, null, [
          { at: at("01:00:00"), back: at("03:05:09"), via: "away" },
        ]),
      ])!.title,
    ).toBe("푸는 도중에 나감 1번 · 모두 2시간 5분");
  });
});

describe("고른 판정은 보고 고른 답에 묶인다", () => {
  const before = record([
    [1, "pending"],
    [1, "wrong"],
  ]);
  const picks = {
    s1q1: pickOf(before.questions[0]!, "correct"),
    s1q2: pickOf(before.questions[1]!, "correct"),
  };
  const after = (patch: Partial<ReadingRecordQuestion>) => ({
    ...before,
    questions: before.questions.map((question, index) =>
      index ? question : { ...question, ...patch },
    ),
  });

  it.each([
    ["답은 같아도 다른 차수에 낸 것", { askedIn: 2 }],
    ["답이 바뀜", { answer: "다른 답" }],
    ["판정이 바뀜", { verdict: "wrong" }],
    ["같은 판정을 선생님이 적음", { by: "teacher" }],
  ] as const)("%s — 그 문항에 고른 것만 비운다", (_scene, patch) => {
    expect(keptPicks(picks, after(patch))).toEqual({
      verdicts: { s1q2: "correct" },
      dropped: 1,
    });
  });

  it("판 번호 · 더 연 횟수 · 다시 푸는 중인 것만 바뀌었으면 그대로 둔다", () => {
    expect(
      keptPicks(picks, {
        ...after({ solvingIn: 3 }),
        revision: 7,
        extraAttempts: 2,
      }),
    ).toEqual({ verdicts: { s1q1: "correct", s1q2: "correct" }, dropped: 0 });
  });

  it("기록이 없으면(읽는 중) 고른 것도 없다", () => {
    expect(keptPicks({}, null)).toEqual({ verdicts: {}, dropped: 0 });
  });
});

describe("마지막 응시에 나오지 않은 오답 — 횟수를 더 열면 다시 풀 수 있을 때만", () => {
  const frozen = freezeReadingSnapshot([readingSourceSet(1)]);
  if (!frozen.ok) throw new Error("얼리기 실패");
  const task = (
    rules: Partial<ReadingTaskDetail["rules"]> = {},
    patch: Partial<ReadingTaskDetail> = {},
  ): ReadingTaskDetail => ({
    id: "t",
    revision: 1,
    title: "개구리 과제",
    startDate: "2026-12-23",
    endDate: "2026-12-30",
    createdAt: at,
    cancelledAt: null,
    releasedAt: null,
    rules: { ...ENGLISH_READING_DEFAULT_RULES, maxAttempts: 2, ...rules },
    snapshot: frozen.snapshot,
    targets: [],
    ...patch,
  });
  const today = "2026-12-24";
  /** 1번은 2차에도 틀렸고, 4번은 1차의 답이 나중에 오답으로 가려졌다 */
  const late = record([
    [2, "wrong"],
    [1, "correct"],
    [2, "correct"],
    [1, "wrong"],
  ]);

  it("응시를 다 쓴 학생 — 마지막 응시에 나온 오답은 세지 않는다", () => {
    expect(wrongsLeftOut(task(), late, today)).toBe(1);
    expect(wrongsLeftOut(task({}, { endDate: null }), late, today)).toBe(1);
    // 늦게 받는 마지막 날(마감 뒤 7일)까지
    expect(wrongsLeftOut(task(), late, "2027-01-06")).toBe(1);
  });

  it.each([
    [
      "남은 횟수가 있다 — 학생이 스스로 다시 푼다",
      {},
      {},
      { extraAttempts: 1 },
      today,
    ],
    [
      "더 열 수 있는 횟수까지 다 썼다 — 더 열어 줄 수 없다",
      {},
      {},
      { extraAttempts: 20, attempts: recorded(25, ...Array(21).fill(50)) },
      today,
    ],
    ["목표에 이미 닿았다", { passMark: 50 }, {}, {}, today],
    ["받는 기간이 지났다", {}, {}, {}, "2027-01-07"],
    ["취소한 과제", {}, { cancelledAt: at }, {}, today],
    ["대상에서 뺀 학생", {}, {}, { revokedAt: at }, today],
    ["모든 문항을 다시 내는 과제", { retryWrongOnly: false }, {}, {}, today],
    // 그 차수의 점수로 목표에 닿을 수 있어, 더 열어도 다시 풀 수 있는지 아직 모른다
    [
      "마지막 차수를 아직 푸는 중",
      { maxAttempts: 3 },
      {},
      { attempts: recorded(25, 50, null) },
      today,
    ],
  ] as const)("%s — 말하지 않는다", (_scene, rules, patch, over, day) => {
    expect(wrongsLeftOut(task(rules, patch), { ...late, ...over }, day)).toBe(
      0,
    );
  });

  it("판정 대기는 세지 않는다 · 제출한 적이 없으면 0", () => {
    const waitingRecord = record([
      [2, "wrong"],
      [1, "correct"],
      [2, "correct"],
      [1, "pending"],
    ]);
    expect(wrongsLeftOut(task(), waitingRecord, today)).toBe(0);
    expect(
      wrongsLeftOut(
        task(),
        record([], { attempt: null, revision: null, attempts: [] }),
        today,
      ),
    ).toBe(0);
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

  it("수로도 준다 — 인쇄 지면이 요약 한 줄과 같은 셈을 쓴다", () => {
    expect(
      resultSummary([
        target({ attempts: attempts([40, 2]) }),
        target({ attempts: attempts(45, null) }),
        target(),
        target({ attempts: attempts([0, 5]), revokedAt: at }),
      ]),
    ).toEqual({
      submitted: 2,
      live: 3,
      average: 43,
      provisional: true,
      pending: 2,
    });
    expect(resultSummary([target()])).toEqual({
      submitted: 0,
      live: 1,
      average: null,
      provisional: false,
      pending: 0,
    });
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
