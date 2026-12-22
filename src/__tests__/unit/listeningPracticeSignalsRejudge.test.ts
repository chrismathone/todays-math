// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 정답만 고친 판의 다시 판정(연습 갈래 B6 · 리드 2026-12-11 «들인다»). 교사가 같은 학생을 리포트(한 번에
 * 맞힘)와 신호(첫 답 · 실전 물음 · 취약 유형)로 볼 때 맞음이 갈리면 안 된다 — 신호의 맞음은 리포트가 쓰는 판정 함수
 * `rejudgeFirstAnswer`(그림 바이트 sha256 까지 견줌)를 그대로 부른다.
 *
 * 장면: 1판 — 1번(글 보기 · 정답 2) · 2번(그림 보기 다섯 · 그림 sha256 A · 정답 3) · 3번(정답 1). 혼자 연습(가온)과 실전(나래)에서
 * 1 · 2번에 4 를 고른다(틀림). 2판 — 1번은 정답만 4 로 · 2번은 정답 4 와 3번 보기 그림(같은 열쇠 · 다른 바이트 B)을 같이 고쳤다.
 * → 1번은 둘 다 맞음 · 2번은 둘 다 옛 판정(틀림). 신호는 2판 전에 한 번 읽어 결과가 저장된 뒤다(저장된 결과에도 다시 판정이 든다).
 * 2차 검토 2S5: 2판에서 연 판 둘(가온 3번 — 첫 답 틀림 → 다시 듣기 → 둘째 맞음 · 나래 1번 — 실전에서 이은 판)을 3판(정답만)으로
 * 다시 판정한다 — 판의 풀기 모두에 같은 판정(J6) · 이은 판의 첫 맞음은 판에 첫 풀기가 없어 null(J5).
 */
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import { createSignalService } from "@/lib/english/listening/practice/signals/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import {
  practiceItem,
  practicePglite,
  SET,
  studentSession as session,
  uuid,
} from "../helpers/listeningPracticeFixture";

const TEACHER = uuid(1);
const BRANCH = uuid(3);
const CLASS = uuid(4);
const S1 = uuid(11);
const S2 = uuid(12);

const A = "a".repeat(64);
const B = "b".repeat(64);
const pictures = (answer: number, third: string) => ({
  ...practiceItem(2, "visual", answer),
  choices: [1, 2, 3, 4, 5].map((n) => ({
    kind: "image" as const,
    image: {
      key: `2026-2/middle2/q02-choice${n}.png`,
      width: 320,
      height: 200,
      sha256: n === 3 ? third : A,
    },
  })),
});
const V1 = {
  ...SET,
  setId: uuid(60),
  items: [
    practiceItem(1, "reply", 2),
    pictures(3, A),
    practiceItem(3, "gist", 1),
  ],
} as ListeningPracticeSet;
const ITEMS = V1.items.map((i) => i.itemId);
const V2 = {
  ...V1,
  items: [{ ...V1.items[0]!, answer: 4 }, pictures(4, B), V1.items[2]!],
} as ListeningPracticeSet;

let pg: PGlite;
let db: PracticeDatabase;
let clock = Date.parse("2026-12-14T01:00:00.000Z");
let ids = 5_000;
const tick = (seconds: number) => {
  clock += seconds * 1000;
};
const access: PracticeAccess = {
  teacher: async (userId) => {
    if (userId !== TEACHER) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer: { id: userId, branchId: BRANCH },
      classStudentIds: async () => null,
      branchName: async () => null,
      students: async (wanted) =>
        wanted
          .filter((id) => id === S1 || id === S2)
          .map((id) => ({ id, name: id === S1 ? "가온" : "나래" })),
    };
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
    grade: "middle2",
  }),
};
const proxyDb: PracticeDatabase = {
  query: (sql, values) => db.query(sql, values),
  transaction: (run) => db.transaction(run),
};
const catalog = memoryPracticeCatalog([V1]);
const practice = createPracticeService({
  db: proxyDb,
  access,
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
  // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
  flow: "original",
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
});
const signals = createSignalService({
  db: proxyDb,
  access,
  classStudents: async () => [
    { id: S1, name: "가온" },
    { id: S2, name: "나래" },
  ],
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});

type RunView = Awaited<ReturnType<typeof practice.startRun>>;
/** 혼자 연습 — 듣고 처음 답을 고른다 */
async function firstAnswer(studentId: string, itemId: string, choice: number) {
  let v: RunView = await practice.startRun(session(studentId), {
    setId: V1.setId,
    itemId,
    dictationForm: "basic",
  });
  tick(30);
  v = await practice.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: { type: "listened" },
  });
  return practice.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: { type: "answer", choice },
  });
}
/** 틀린 판 — 문장 셋을 다시 듣고 문제로 돌아가 다시 고른다(둘째 풀기) */
async function answerAgain(studentId: string, v: RunView, choice: number) {
  for (const sentence of [0, 1, 2]) {
    tick(5);
    v = await practice.runCommand(session(studentId), v.runId, {
      revision: v.revision,
      event: { type: "heard", sentence },
    });
  }
  v = await practice.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: { type: "retry" },
  });
  return practice.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: { type: "answer", choice },
  });
}
let examId = "";
/** 실전 — 걸음마다 재생 → 2초 → 고름 → 다음 */
async function sit(studentId: string, picks: number[]) {
  let e = await practice.startExam(session(studentId), V1.setId);
  for (const [index, choice] of picks.entries()) {
    e = await practice.examCommand(session(studentId), e.examId, {
      revision: e.revision,
      event: { type: "played", index },
    });
    tick(2);
    e = await practice.examCommand(session(studentId), e.examId, {
      revision: e.revision,
      event: {
        type: "answer",
        index,
        itemId: e.step!.items[0]!.itemId,
        choice,
      },
    });
    e = await practice.examCommand(session(studentId), e.examId, {
      revision: e.revision,
      event: { type: "next", index },
    });
  }
  return e;
}

/** 리포트의 문항마다 «한 번에 맞힘» */
async function reportFirstTry(studentId: string) {
  const { report } = await practice.studentRoundReport(
    TEACHER,
    studentId,
    V1.setId,
  );
  // 안 푼 문항(«한 번에 맞힘» 없음)은 뺀다
  return report.items
    .filter((i) => i.firstTry !== null)
    .map((i) => [i.number, i.firstTry]);
}
/** 신호의 문항마다 첫 답 맞음 — 문항 판은 판의 첫 답 · 실전은 그 물음의 맞음 */
async function signalFirstTry(studentId: string) {
  const out = await signals.studentRoundSignals(TEACHER, studentId, V1.setId);
  const byItem = new Map<string, boolean | null>();
  for (const r of out.runs) byItem.set(r.itemId, r.firstCorrect);
  for (const e of out.exams)
    for (const step of e.steps)
      for (const item of step.items)
        if (!byItem.has(item.itemId)) byItem.set(item.itemId, item.correct);
  return {
    out,
    items: V1.items
      .filter((i) => byItem.has(i.itemId))
      .map((i) => [i.number, byItem.get(i.itemId)]),
  };
}

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [TEACHER],
    branches: [BRANCH],
    classes: [CLASS],
    students: [S1, S2],
  }));
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-signal-table.sql", "utf8"),
  );
  // 가온 — 혼자 연습 1 · 2번에서 4(틀림)
  for (const itemId of ITEMS.slice(0, 2))
    expect((await firstAnswer(S1, itemId, 4)).phase).toBe("practice");
  // 나래 — 실전 1 · 2번 4(틀림) · 3번 1(맞음)
  const e = await sit(S2, [4, 4, 1]);
  expect(e.grade?.correct).toBe(1);
  examId = e.examId;
});
afterAll(() => pg.close());

describe("정답만 고친 판 — 리포트와 신호의 맞음이 같다(B6 · rejudgeFirstAnswer)", () => {
  it("1판 — 리포트와 신호가 같다(1 · 2번 틀림) · 신호 결과가 저장된다", async () => {
    expect(await reportFirstTry(S1)).toEqual([
      [1, false],
      [2, false],
    ]);
    expect((await signalFirstTry(S1)).items).toEqual([
      [1, false],
      [2, false],
    ]);
    expect(await reportFirstTry(S2)).toEqual([
      [1, false],
      [2, false],
      [3, true],
    ]);
    expect((await signalFirstTry(S2)).items).toEqual([
      [1, false],
      [2, false],
      [3, true],
    ]);
    const saved = await pg.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM english_listening_practice_signal_result",
    );
    expect(saved.rows[0]!.n).toBe(3);
  });

  it("2판(1번 정답만 · 2번 정답과 그림 바이트) — 1번은 둘 다 맞음 · 그림이 바뀐 2번은 둘 다 옛 판정", async () => {
    expect(catalog.publish(V2)).toBe(2);
    for (const [student, expected] of [
      [
        S1,
        [
          [1, true],
          [2, false],
        ],
      ],
      [
        S2,
        [
          [1, true],
          [2, false],
          [3, true],
        ],
      ],
    ] as const) {
      expect(await reportFirstTry(student)).toEqual(expected);
      const { out, items } = await signalFirstTry(student);
      expect(items).toEqual(expected);
      // 요약 · 취약 유형도 다시 판정한 맞음으로 센다
      const correct = expected.filter(([, ok]) => ok).length;
      expect(out.summary.firstAnswer).toMatchObject({
        answered: expected.length,
        correct,
      });
      const types = new Map(out.summary.weakTypes.map((t) => [t.type, t]));
      expect(types.get("reply")).toMatchObject({ firstCorrect: 1 });
      expect(types.get("visual")).toMatchObject({ firstCorrect: 0 });
    }
  });

  it("판의 다른 풀기 · 마지막 답도 같은 판정 — 혼자 연습 1번의 판은 첫 답 4 가 맞음 · 마지막 맞음도 지금 정답으로", async () => {
    const out = await signals.studentRoundSignals(TEACHER, S1, V1.setId);
    const first = out.runs.find((r) => r.itemId === ITEMS[0])!;
    expect(first).toMatchObject({
      firstAnswer: 4,
      firstCorrect: true,
      lastAnswer: 4,
      lastCorrect: true,
    });
    expect(first.tries[0]).toMatchObject({ answer: 4, correct: true });
    // 반 읽기의 취약 유형도
    const klass = await signals.classSignals(TEACHER, CLASS, {});
    expect(klass.weakTypes.find((t) => t.type === "reply")).toMatchObject({
      answered: 2,
      firstCorrect: 2,
    });
    expect(klass.weakTypes.find((t) => t.type === "visual")).toMatchObject({
      answered: 2,
      firstCorrect: 0,
    });
  });
});

describe("2차 검토 2S5 — 다시 판정의 시험 빈칸 둘(J5 · J6)", () => {
  /** 3판 — 1번 정답 4 → 5 · 3번 정답 1 → 2(둘 다 정답만) */
  const V3 = {
    ...V2,
    items: [
      { ...V2.items[0]!, answer: 5 },
      V2.items[1]!,
      { ...V2.items[2]!, answer: 2 },
    ],
  } as ListeningPracticeSet;
  let twoTries = "";
  let carried = "";

  beforeAll(async () => {
    // 가온 3번(2판 · 정답 1) — 2(틀림) → 다시 듣기 → 1(맞음)
    let v = await firstAnswer(S1, ITEMS[2]!, 2);
    expect(v.phase).toBe("practice");
    v = await answerAgain(S1, v, 1);
    expect(v.phase).not.toBe("practice");
    twoTries = v.runId;
    // 나래 1번 — 실전에서 틀린 문항을 잇는 판(2판 · 정답 4). 다시 듣기부터 → 4(맞음) — 판의 풀기는 2부터
    let c: RunView = await practice.startRun(session(S2), {
      setId: V1.setId,
      itemId: ITEMS[0]!,
      dictationForm: "basic",
      fromExamId: examId,
    });
    expect(c.phase).toBe("practice");
    c = await answerAgain(S2, c, 4);
    expect(c.phase).not.toBe("practice");
    carried = c.runId;
    // 3판 전에 한 번 읽어 결과를 저장해 둔다
    const before = await signals.studentRoundSignals(TEACHER, S1, V1.setId);
    expect(before.runs.find((r) => r.runId === twoTries)).toMatchObject({
      firstCorrect: false,
      lastCorrect: true,
    });
    await signals.studentRoundSignals(TEACHER, S2, V1.setId);
    expect(catalog.publish(V3)).toBe(3);
  });

  it("J6 — 풀기 둘인 판을 정답만 고치면 첫 답 맞음 · 둘째(= 마지막) 답 틀림 — 판의 풀기 모두에 같은 판정", async () => {
    const out = await signals.studentRoundSignals(TEACHER, S1, V1.setId);
    const r = out.runs.find((x) => x.runId === twoTries)!;
    expect(r.tries.map((x) => [x.try, x.answer, x.correct])).toEqual([
      [1, 2, true],
      [2, 1, false],
    ]);
    expect(r).toMatchObject({
      firstAnswer: 2,
      firstCorrect: true,
      secondAnswer: 1,
      lastAnswer: 1,
      lastCorrect: false,
    });
    // 리포트의 «한 번에 맞힘»과 같다
    expect((await reportFirstTry(S1)).find(([n]) => n === 3)).toEqual([
      3,
      true,
    ]);
  });

  it("J5 — 실전에서 이은 판: 둘째 풀기가 다시 판정으로 틀림이 돼도 첫 맞음은 null 그대로", async () => {
    const out = await signals.studentRoundSignals(TEACHER, S2, V1.setId);
    const r = out.runs.find((x) => x.runId === carried)!;
    expect(r.carried).toBe(true);
    expect(r.tries.map((x) => [x.try, x.answer, x.correct])).toEqual([
      [2, 4, false],
    ]);
    expect(r).toMatchObject({
      firstAnswer: null,
      firstCorrect: null,
      lastAnswer: 4,
      lastCorrect: false,
    });
  });
});
