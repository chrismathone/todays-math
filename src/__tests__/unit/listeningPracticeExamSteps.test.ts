// @vitest-environment node
/**
 * 듣기평가 연습 — 원장님 2026-12-11 결정과 `547c73a84` 2차 검토(`feature-wire-review.md` «2차»)의 반영을 속이 지키는지.
 * 서비스 시험과 같은 바탕(초안 SQL · PGlite · Prisma 6 형 — int8 은 BigInt 로). 학생마다 따로 써서 시각이 얽히지 않게.
 *
 *  걸음 — 고2 · 고3 19 · 20번(긴 대화 하나 · 물음 둘)은 «실전처럼»에서 한 화면에 두 물음 · 한 번 듣기 · 둘 다 골라야 «다음» ·
 *    묶음 구간은 한 번만 센다 · 채점 · 결과 · «틀린 문항 연습» · «한 번에 맞힘»은 문항 단위. 걸음은 `examSteps(set)` 한 곳 —
 *    실제 세트(원본 · 변형)의 묶음이 변형 원고의 `sharedWith` 와 같은지.
 *  다시 듣기 넘어가기 — 시험(숙제)을 만들 때 고르는 옵션 · 안 고르면 종류 기본값을 적어 둔다 · 판은 연 때의 값.
 *  B5 «처음»은 답을 고른 때 · S9 정답만 고쳐졌으면 다시 본다 · F8 시험 공백 넷 · S12 A4 숙제만 주면 그 숙제의 기간.
 *  학생 화면 갈래(2026-12-11) — 회차 차례 `GET sets/{id}` · 나 `GET me`.
 */
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import steps from "../fixtures/listeningExamSteps.json";
import {
  practiceItem,
  practicePglite,
  rejects,
  SET,
  studentSession as session,
  uuid,
} from "../helpers/listeningPracticeFixture";
import {
  variantAudioPlaceholderId,
  variantItemId,
  variantSetId,
} from "../../../scripts/listening-practice/variants/lib/variantIds.mjs";
import { listeningPracticeHomeworkSettingsSchema } from "@/contracts/listeningPracticeHttp.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import { examSteps } from "@/lib/english/listening/practice/exam";
import {
  defaultRelistenAdvance,
  RELISTEN_ADVANCE_DEFAULTS,
} from "@/lib/english/listening/practice/playback";
import {
  createPracticeService,
  practiceGradeOf,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import type { ScopeViewer } from "@/lib/ownerScope";

/** 고2 · 2026 · 2회 — 1번 reply(2) · 2번 number(3) · 3번 gist(1) · 4번 detail(4). 3 · 4번은 한 담화(음원 구간 · 문장 같음) */
const base = SET.items.map((item, i) => ({ ...item, itemId: uuid(300 + i) }));
const LONG = { ...practiceItem(4, "detail", 4), itemId: uuid(303) };
const PAIRED: ListeningPracticeSet = {
  ...SET,
  setId: uuid(80),
  grade: "high2",
  items: [
    ...base,
    { ...LONG, audio: base[2]!.audio, sentences: base[2]!.sentences },
  ] as ListeningPracticeSet["items"],
};
const ITEMS = PAIRED.items.map((i) => i.itemId);
const ANSWER = PAIRED.items.map((i) => i.answer);
const wrong = (answer: number) => (answer % 5) + 1;
/** 판을 올려 정답을 고쳐 볼 회차(S9) — 중2 · 문항 셋 */
const EDIT: ListeningPracticeSet = {
  ...SET,
  setId: uuid(81),
  items: SET.items.map((item, i) => ({ ...item, itemId: uuid(310 + i) })),
};
const EDIT_ITEMS = EDIT.items.map((i) => i.itemId);
/** 흉내 낼 변형 — 중2 · 2026 · 2회 · 중(변형 도구의 id 이름 머리) */
const VARIANT_KEY = { grade: "middle2", year: 2026, round: 2, kind: "mid" };
/**
 * 운영에 실린 음원 자산 id 의 흉내 — 싣기(`listen-store` `setImport.ts` `practiceAudioAssetId`)는 음원 sha256 에서 id 를 정한다.
 * 여기서는 «음원»을 글 한 줄로 두고 그 sha256 을 uuid(판 8) 꼴로 쓴다(같은 음원 → 같은 id · 다시 만든 음원 → 새 id).
 */
function audioAssetLike(audio: string) {
  const bytes = createHash("sha256").update(`audio:${audio}`).digest();
  bytes[6] = (bytes[6]! & 0x0f) | 0x80;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
/**
 * 변형 한 벌을 «만든다» — 세트 · 문항 id 는 **변형 도구와 같은 규칙**(`variantIds.mjs` — 이름에서 만든 v5 꼴 · 검토 4차 S14)으로,
 * 음원 자산 id 는 음원 지문의 흉내로 짓는다. 대화를 새로 쓰면 음원이 새로 나와 자산 id 가 바뀌어도 문항 id 는 그대로다.
 */
function buildVariant(over: {
  audioOf: (n: number) => string;
  scriptOf: (n: number) => string;
  answerOf: (n: number) => number;
}): ListeningPracticeSet {
  return {
    ...SET,
    setId: variantSetId(VARIANT_KEY),
    kind: "mid",
    items: SET.items.slice(0, 2).map((item) => ({
      ...item,
      itemId: variantItemId(VARIANT_KEY, item.number),
      answer: over.answerOf(item.number),
      audio: {
        ...item.audio,
        assetId: audioAssetLike(over.audioOf(item.number)),
      },
      sentences: item.sentences.map((x) => ({
        ...x,
        en: `${over.scriptOf(item.number)} ${x.index}`,
      })),
    })),
  };
}
const VARIANT = buildVariant({
  audioOf: (n) => `1판 ${n}번`,
  scriptOf: (n) => `1판 ${n}번 대화`,
  answerOf: (n) => [0, 2, 3][n]!,
});
const VARIANT_ITEMS = VARIANT.items.map((i) => i.itemId);

const TEACHER = uuid(1);
const OTHER = uuid(2);
const BRANCH = uuid(3);
const [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14] =
  Array.from({ length: 14 }, (_, i) => uuid(41 + i));
const STUDENTS = [
  S1,
  S2,
  S3,
  S4,
  S5,
  S6,
  S7,
  S8,
  S9,
  S10,
  S11,
  S12,
  S13,
  S14,
] as string[];
const viewers: Record<string, ScopeViewer> = {
  [TEACHER]: { id: TEACHER, branchId: BRANCH },
  [OTHER]: { id: OTHER, branchId: uuid(4) },
};
const access: PracticeAccess = {
  teacher: async (userId) => {
    const viewer = viewers[userId];
    if (!viewer) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer,
      branchName: async () => null,
      classStudentIds: async () => null,
      students: async (wanted) =>
        wanted
          .filter((id) => STUDENTS.includes(id))
          .map((id) => ({ id, name: `학생${STUDENTS.indexOf(id) + 1}` })),
    };
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
    grade: s.studentId === S12 ? "high2" : null,
  }),
};

let pg: PGlite;
let db: PracticeDatabase;
let clock = 0;
let ids = 6000;
const at = (iso: string) => {
  clock = Date.parse(iso);
};
const tick = (seconds: number) => {
  clock += seconds * 1000;
};
const catalog = memoryPracticeCatalog([PAIRED, EDIT, VARIANT]);
const service = createPracticeService({
  db: {
    query: (sql, values) => db.query(sql, values),
    transaction: (run) => db.transaction(run),
  },
  access,
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
  // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
  flow: "original",
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
});
let requests = 800;
const homework = (studentIds: string[], startDate: string, over = {}) =>
  service.createHomework(TEACHER, {
    requestId: uuid(requests++),
    classIds: [],
    studentIds,
    settings: listeningPracticeHomeworkSettingsSchema.parse({
      start: { mode: "round", grade: "high2", year: 2026, round: 2 },
      kind: "original",
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      itemsPerDay: 1,
      startDate,
      endDate: "2027-03-31",
      dictationScope: "none",
      retryBelowPass: false,
      ...over,
    }),
  });

type RunView = Awaited<ReturnType<typeof service.startRun>>;
type ExamView = Awaited<ReturnType<typeof service.startExam>>;
const run = (studentId: string, v: RunView, event: object) =>
  service.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: event as never,
  });
const exam = (studentId: string, e: ExamView, event: object) =>
  service.examCommand(session(studentId), e.examId, {
    revision: e.revision,
    event: event as never,
  });
/** 듣고(듣기 단계면) 처음 답을 고른다 */
async function firstAnswer(studentId: string, v: RunView, choice: number) {
  if (v.phase === "listen") {
    tick(30);
    v = await run(studentId, v, { type: "listened" });
  }
  return run(studentId, v, { type: "answer", choice });
}
/**
 * 실전을 걸음마다 — 걸음의 물음마다 고를 답(null 이면 그 걸음은 안 고르고 시간을 보낸다). 고르면 재생 → 2초 → 답 → «다음».
 */
async function sitSteps(
  studentId: string,
  setId: string,
  choices: (number[] | null)[],
) {
  let e = await service.startExam(session(studentId), setId);
  for (const [index, picks] of choices.entries()) {
    e = await exam(studentId, e, { type: "played", index });
    if (picks === null) {
      tick(30 + 10 + 3);
      e = await service.getExam(session(studentId), e.examId);
      continue;
    }
    tick(2);
    for (const [k, choice] of picks.entries())
      e = await exam(studentId, e, {
        type: "answer",
        index,
        itemId: e.step!.items[k]!.itemId,
        choice,
      });
    e = await exam(studentId, e, { type: "next", index });
  }
  return e;
}

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [TEACHER, OTHER],
    branches: [BRANCH],
    classes: [],
    students: STUDENTS,
  }));
});
afterAll(() => pg.close());

describe("한 담화 두 물음 — 실전에서는 한 걸음(원장님 2026-12-11)", () => {
  let examId = "";
  it("회차 차례(GET sets/{id}) — 문항 넷 · 걸음 셋(3 · 4번 한 걸음) · 정답 · 대본 · 발문은 싣지 않는다 · 없는 회차 404", async () => {
    at("2027-03-02T01:00:00.000Z");
    const outline = await service.setOutline(session(S1), PAIRED.setId);
    expect(outline).toEqual({
      setId: PAIRED.setId,
      grade: "high2",
      year: 2026,
      round: 2,
      kind: "original",
      items: PAIRED.items.map((i) => ({
        itemId: i.itemId,
        number: i.number,
        type: i.type,
      })),
      steps: [
        { itemIds: [ITEMS[0]] },
        { itemIds: [ITEMS[1]] },
        { itemIds: [ITEMS[2], ITEMS[3]] },
      ],
      // 판을 하나도 안 열었다 — 이어 할 것이 없다(화면은 «열기» · 첫 번호부터)
      resumeNumber: null,
    });
    const json = JSON.stringify(outline);
    for (const word of ['"answer"', '"sentences"', '"stemKo"', "apples"])
      expect(json).not.toContain(word);
    // 걸음이 없는 회차는 문항마다 한 걸음
    expect(
      (await service.setOutline(session(S1), EDIT.setId)).steps,
    ).toHaveLength(3);
    await rejects(service.setOutline(session(S1), uuid(99)), 404, "NOT_FOUND");
  });

  it("실전 — 묶음 걸음은 물음 둘을 한 화면에 · 한 번만 듣기 · 다른 걸음의 물음은 400 · 하나만 고른 «다음»은 NOT_YET(남은 ms · 새 상태) · 채점은 문항마다", async () => {
    at("2027-03-02T01:00:00.000Z");
    let e = await service.startExam(session(S1), PAIRED.setId);
    examId = e.examId;
    expect(e).toMatchObject({ steps: 3, total: 4, current: 0 });
    expect(e.step?.items.map((i) => i.number)).toEqual([1]);
    e = await sitSteps(S1, PAIRED.setId, [[ANSWER[0]!], [wrong(ANSWER[1]!)]]);
    expect(e.current).toBe(2);
    expect(e.step?.items.map((i) => [i.itemId, i.number])).toEqual([
      [ITEMS[2], 3],
      [ITEMS[3], 4],
    ]);
    expect(e.step?.audio).toEqual(PAIRED.items[2]!.audio);
    expect(e.step?.played).toBe(false);
    e = await exam(S1, e, { type: "played", index: 2 });
    expect(e.step?.played).toBe(true);
    // 한 담화는 한 번만 — 둘째 물음을 위해 다시 틀 수 없다
    await rejects(
      exam(S1, e, { type: "played", index: 2 }),
      409,
      "ALREADY_PLAYED",
    );
    // 지난 걸음의 물음은 이 걸음에 없다
    await rejects(
      exam(S1, e, { type: "answer", index: 2, itemId: ITEMS[0]!, choice: 1 }),
      400,
      "INVALID",
    );
    tick(5);
    e = await exam(S1, e, {
      type: "answer",
      index: 2,
      itemId: ITEMS[2]!,
      choice: ANSWER[2]!,
    });
    // 하나만 골랐다 — 음성 끝 + 10초 전에는 넘어가지 않는다. 남은 ms 와 새 상태를 같이 준다
    const early = await rejects(
      exam(S1, e, { type: "next", index: 2 }),
      409,
      "NOT_YET",
    );
    const detail = early.detail as {
      remainingMs: number;
      exam: ExamView;
    };
    expect(detail.remainingMs).toBe(30_000 + 10_000 - 1_000 - 5_000);
    expect(detail.exam.step?.items.map((i) => i.choice)).toEqual([
      ANSWER[2],
      null,
    ]);
    e = await exam(S1, e, {
      type: "answer",
      index: 2,
      itemId: ITEMS[3]!,
      choice: wrong(ANSWER[3]!),
    });
    e = await exam(S1, e, { type: "next", index: 2 });
    expect(e.finished).toBe(true);
    expect(e.grade).toMatchObject({ total: 4, correct: 2 });
    expect(e.grade?.items.map((i) => [i.itemId, i.correct])).toEqual([
      [ITEMS[0], true],
      [ITEMS[1], false],
      [ITEMS[2], true],
      [ITEMS[3], false],
    ]);
  });

  it("묶음 구간은 한 번만 센다 — 묶음 걸음을 튼 뒤 안 고르면 30초 + 10초(+ 늦은 요청 여유 2초)에 끝난다(두 번 세면 70초)", async () => {
    at("2027-03-02T02:00:00.000Z");
    let e = await sitSteps(S2, PAIRED.setId, [[ANSWER[0]!], [ANSWER[1]!]]);
    e = await exam(S2, e, { type: "played", index: 2 });
    tick(41);
    expect((await service.getExam(session(S2), e.examId)).finished).toBe(false);
    tick(2);
    const done = await service.getExam(session(S2), e.examId);
    expect(done.finished).toBe(true);
    expect(done.grade?.items.map((i) => i.correct)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("«틀린 문항 연습»은 묶음의 물음도 문항 하나로 — 4번만 잇는다 · 맞힌 3번은 409 · 학생 회차 기록은 문항 단위", async () => {
    at("2027-03-02T03:00:00.000Z");
    const v = await service.startRun(session(S1), {
      setId: PAIRED.setId,
      itemId: ITEMS[3]!,
      fromExamId: examId,
      dictationForm: "basic",
    });
    expect(v).toMatchObject({ itemId: ITEMS[3], phase: "practice" });
    expect(v.question?.number).toBe(4);
    await rejects(
      service.startRun(session(S1), {
        setId: PAIRED.setId,
        itemId: ITEMS[2]!,
        fromExamId: examId,
        dictationForm: "basic",
      }),
      409,
      "NOT_WRONG",
    );
    const records = await service.studentRecords(session(S1), {});
    expect(
      records.rounds.map((r) => [r.setId, r.total, r.firstTryCorrect]),
    ).toEqual([[PAIRED.setId, 4, 2]]);
  });

  it("F8 N10 — 실전만 친 회차도 학생 기록에 한 줄(판이 없어도)", async () => {
    const records = await service.studentRecords(session(S2), {});
    expect(
      records.rounds.map((r) => [r.setId, r.total, r.firstTryCorrect]),
    ).toEqual([[PAIRED.setId, 4, 2]]);
    expect(
      (await service.studentRecords(session(S2), { setId: PAIRED.setId }))
        .rounds,
    ).toHaveLength(1);
  });
});

describe("실제 세트 — 걸음 묶음은 `examSteps` 한 곳 · 변형 원고의 sharedWith 와 같다", () => {
  type Fixture = {
    label: string;
    grade: string;
    items: [number, number, number, number][];
    sharedWith: [number, number][] | null;
  };
  const sets = (steps as unknown as { sets: Fixture[] }).sets;
  const groupsOf = (s: Fixture) =>
    examSteps({
      items: s.items.map(([, asset, startMs, endMs]) => ({
        audio: { assetId: `asset-${asset}`, startMs, endMs },
      })),
    })
      .filter((step) => step.items.length > 1)
      .map((step) => step.items.map((i) => s.items[i]![0]));

  it("원고에 sharedWith 가 있는 세트 — 묶음이 원고와 글자 그대로 같다(비어 있지 않게: 묶음 있는 원고 18벌 이상)", () => {
    const withManuscript = sets.filter((s) => s.sharedWith !== null);
    expect(withManuscript.length).toBeGreaterThanOrEqual(50);
    expect(
      withManuscript.filter((s) => s.sharedWith!.length > 0).length,
    ).toBeGreaterThanOrEqual(18);
    for (const s of withManuscript)
      expect(groupsOf(s), s.label).toEqual(s.sharedWith);
  });

  it("변형 id 규칙(variantIds.mjs)은 실제 변형 세트의 id 를 글자 그대로 다시 만든다 — 중2 · 2026 · 2회 · 중", () => {
    // 저장소 밖 `listening-variants/중2/2026-2/mid/set.json` 의 값(고정본은 맞았나만 싣는다 — 규칙 자체를 여기서 잠근다)
    expect(variantSetId(VARIANT_KEY)).toBe(
      "4cfc38e7-8bb5-5317-8963-63e6fc5ef058",
    );
    expect(variantItemId(VARIANT_KEY, 1)).toBe(
      "fefde05d-cee4-5d82-8150-64f1a2ec2a4b",
    );
    expect(variantAudioPlaceholderId(VARIANT_KEY)).toBe(
      "1683fc67-57e2-51a7-b48d-82a45483deff",
    );
  });

  it("변형의 세트 · 문항 id · 음원 자리표는 변형 도구의 이름 규칙 그대로다(다시 만들어도 같은 id · 검토 3차 B6 · 4차 S14) · 원본은 아니다", () => {
    type WithIds = Fixture & { idVersions: string[]; idsFromName: boolean };
    const all = sets as WithIds[];
    const variants = all.filter(
      (s) => !s.label.startsWith("listening-original-sets/"),
    );
    expect(variants.length).toBeGreaterThanOrEqual(50);
    for (const s of variants) {
      // 판 번호(v5)는 «SHA-1 로 이름에서»라는 뜻뿐 — 이름이 내용을 품지 않는다는 것은 규칙으로 다시 만들어 맞춰 본다
      expect(s.idVersions, s.label).toEqual(["5"]);
      expect(s.idsFromName, s.label).toBe(true);
    }
    for (const s of all.filter((x) =>
      x.label.startsWith("listening-original-sets/"),
    )) {
      expect(s.idVersions, s.label).not.toContain("5");
      expect(s.idsFromName, s.label).toBe(false);
    }
  });

  it("원본 회차 — 고2 · 고3 은 19 · 20번 한 묶음 · 나머지 학년은 묶음 없음", () => {
    const originals = sets.filter((s) =>
      s.label.startsWith("listening-original-sets/"),
    );
    const upper = originals.filter((s) => /^high[23]$/.test(s.grade));
    expect(upper.length).toBeGreaterThanOrEqual(8);
    for (const s of originals)
      expect(groupsOf(s), s.label).toEqual(
        /^high[23]$/.test(s.grade) ? [[19, 20]] : [],
      );
  });
});

describe("다시 듣기 넘어가기 — 시험(숙제)을 만들 때 고르는 옵션(원장님 2026-12-11)", () => {
  const stored = async (homeworkId: string) =>
    (
      await pg.query<{ v: string | null }>(
        `SELECT settings->>'relistenAdvance' AS v FROM english_listening_practice_homework WHERE id = $1`,
        [homeworkId],
      )
    ).rows[0]?.v;

  it("종류 기본값 표 — 전국 영어듣기능력평가는 «누를 때만»", () => {
    expect(RELISTEN_ADVANCE_DEFAULTS).toEqual({ national_listening: "manual" });
    expect(defaultRelistenAdvance()).toBe("manual");
  });

  it("안 고르면 종류 기본값을 숙제에 적어 둔다 · 고르면 그 값 · 숙제 판은 숙제의 값 · 혼자 연습은 기본값", async () => {
    at("2027-03-05T01:00:00.000Z");
    const plain = await homework([S10], "2027-03-05");
    expect(await stored(plain.homeworkId)).toBe("manual");
    const auto = await homework([S11], "2027-03-05", {
      relistenAdvance: "auto",
    });
    expect(await stored(auto.homeworkId)).toBe("auto");
    const hw = await service.startRun(session(S11), {
      setId: PAIRED.setId,
      itemId: ITEMS[0]!,
      homeworkId: auto.homeworkId,
    });
    expect(hw.relistenAdvance).toBe("auto");
    const plainRun = await service.startRun(session(S10), {
      setId: PAIRED.setId,
      itemId: ITEMS[0]!,
      homeworkId: plain.homeworkId,
    });
    expect(plainRun.relistenAdvance).toBe("manual");
    // 혼자 연습(숙제 몫에 없는 회차)은 종류 기본값
    const self = await service.startRun(session(S11), {
      setId: EDIT.setId,
      itemId: EDIT_ITEMS[0]!,
      dictationForm: "basic",
    });
    expect(self.relistenAdvance).toBe("manual");
    // 판 동안 바뀌지 않는다 — 판에 적힌 값으로 읽는다(숙제 설정이 바뀌어도)
    await pg.query(
      `UPDATE english_listening_practice_homework SET settings = jsonb_set(settings, '{relistenAdvance}', '"manual"') WHERE id = $1`,
      [auto.homeworkId],
    );
    const again = await service.getRun(session(S11), hw.runId);
    expect(again.relistenAdvance).toBe("auto");
    // 이 칸이 없던 옛 판은 «누를 때만»
    await pg.query(
      `UPDATE english_listening_practice_run SET state = state #- '{policy,relistenAdvance}' WHERE id = $1`,
      [hw.runId],
    );
    expect((await service.getRun(session(S11), hw.runId)).relistenAdvance).toBe(
      "manual",
    );
  });
});

describe("B5 «한 번에 맞힘»의 «처음»은 답을 고른 때(판을 연 차례가 아니다)", () => {
  it("Q1 — 혼자 연습 판을 먼저 열어 두고 실전에서 틀린 뒤 그 판에서 맞혀도 «한 번에» 0", async () => {
    at("2027-03-06T01:00:00.000Z");
    const opened = await service.startRun(session(S3), {
      setId: PAIRED.setId,
      itemId: ITEMS[0]!,
      dictationForm: "basic",
    });
    tick(60);
    await sitSteps(S3, PAIRED.setId, [
      [wrong(ANSWER[0]!)],
      [wrong(ANSWER[1]!)],
      [wrong(ANSWER[2]!), wrong(ANSWER[3]!)],
    ]);
    tick(60);
    // 그 판 안에서는 처음 고른 답이 맞음(혼자 연습 — 받아쓰기로 넘어간다)
    const later = await firstAnswer(S3, opened, ANSWER[0]!);
    expect(later.phase).toBe("dictation");
    const records = await service.studentRecords(session(S3), {});
    expect(records.rounds.map((r) => [r.setId, r.firstTryCorrect])).toEqual([
      [PAIRED.setId, 0],
    ]);
  });

  it("Q2 — 지난 숙제 날의 검사표 · A4 첫 답 표지가 뒤늦게 바뀌지 않는다(먼저 열어 둔 판의 늦은 답)", async () => {
    // 03-02 혼자 연습 1번을 열어만 둔다 → 03-03 숙제에서 1번을 맞힌다 → 03-05 열어 둔 판에서 틀린다
    at("2027-03-02T05:00:00.000Z");
    const opened = await service.startRun(session(S4), {
      setId: PAIRED.setId,
      itemId: ITEMS[0]!,
      dictationForm: "basic",
    });
    at("2027-03-03T01:00:00.000Z");
    const hw = await homework([S4], "2027-03-03");
    await firstAnswer(
      S4,
      await service.startRun(session(S4), {
        setId: PAIRED.setId,
        itemId: ITEMS[0]!,
        homeworkId: hw.homeworkId,
      }),
      ANSWER[0]!,
    );
    const marker = {
      correct: true,
      kind: "homework",
      date: "2027-03-03",
      earlier: false,
    };
    const look = async () => {
      const sheet = await service.homeworkCheck(
        TEACHER,
        hw.homeworkId,
        "2027-03",
      );
      // S12 — 기간 없이 숙제만 주면 그 숙제의 기간
      const report = await service.studentReport(TEACHER, S4, {
        homeworkId: hw.homeworkId,
      });
      return {
        row: sheet.rows.find((r) => r.studentId === S4),
        period: report.period,
        first: report.days.find((d) => d.date === "2027-03-03")?.items[0]
          ?.firstTry,
      };
    };
    at("2027-03-04T01:00:00.000Z");
    const before = await look();
    expect(before.row).toMatchObject({ firstTryCorrect: 1 });
    expect(before.period).toEqual({ from: "2027-03-03", to: "2027-03-31" });
    expect(before.first).toEqual(marker);
    at("2027-03-05T01:00:00.000Z");
    const late = await firstAnswer(S4, opened, wrong(ANSWER[0]!));
    expect(late.phase).toBe("practice");
    const after = await look();
    expect(after.row).toMatchObject({ firstTryCorrect: 1 });
    expect(after.first).toEqual(marker);
  });
  it("Q3 — 한 판 안의 «처음»은 그 판의 첫 답 때 — 틀린 뒤 실전을 치고 그 판에서 다시 맞혀도 첫 답은 그 판의 틀림", async () => {
    at("2027-03-06T05:00:00.000Z");
    let v = await firstAnswer(
      S13,
      await service.startRun(session(S13), {
        setId: PAIRED.setId,
        itemId: ITEMS[0]!,
        dictationForm: "basic",
      }),
      wrong(ANSWER[0]!),
    );
    expect(v.phase).toBe("practice");
    // 그 뒤 실전 — 1번을 맞히고 나머지는 틀린다
    tick(60);
    await sitSteps(S13, PAIRED.setId, [
      [ANSWER[0]!],
      [wrong(ANSWER[1]!)],
      [wrong(ANSWER[2]!), wrong(ANSWER[3]!)],
    ]);
    // 열린 판으로 돌아와 다시 듣고 맞힌다(같은 판의 둘째 답)
    tick(60);
    for (const sentence of [0, 1, 2]) {
      tick(3);
      v = await run(S13, v, { type: "heard", sentence });
    }
    v = await run(S13, v, { type: "retry" });
    v = await run(S13, v, { type: "answer", choice: ANSWER[0]! });
    expect(v.phase).toBe("dictation");
    const records = await service.studentRecords(session(S13), {});
    expect(records.rounds.map((r) => [r.setId, r.firstTryCorrect])).toEqual([
      [PAIRED.setId, 0],
    ]);
  });
});

describe("S12 학생 리포트(A4) — 기간 없이 숙제만 주면 그 숙제의 기간", () => {
  it("남의 숙제 · 없는 숙제는 404 · 기간을 주면 그 기간", async () => {
    at("2027-03-07T01:00:00.000Z");
    const hw = await homework([S9], "2027-03-07", { endDate: "2027-03-20" });
    expect(
      (
        await service.studentReport(TEACHER, S9, {
          homeworkId: hw.homeworkId,
        })
      ).period,
    ).toEqual({ from: "2027-03-07", to: "2027-03-20" });
    await rejects(
      service.studentReport(OTHER, S9, { homeworkId: hw.homeworkId }),
      404,
      "NOT_FOUND",
    );
    await rejects(
      service.studentReport(TEACHER, S9, { homeworkId: uuid(98) }),
      404,
      "NOT_FOUND",
    );
    expect(
      (
        await service.studentReport(TEACHER, S9, {
          homeworkId: hw.homeworkId,
          from: "2027-03-01",
          to: "2027-03-31",
        })
      ).period,
    ).toEqual({ from: "2027-03-01", to: "2027-03-31" });
  });
});

describe("S9 판이 오르며 정답만 고쳐졌으면 첫 답을 지금 정답으로(리드 결정 · 원장님 위임)", () => {
  it("연습 판 · 실전 모두 — 정답만 고친 판에서는 다시 보고, 발문까지 고친 판에서는 옛 판의 판정 그대로", async () => {
    at("2027-03-08T01:00:00.000Z");
    // S5 — 혼자 연습 1번에서 4 를 고른다(1판 정답 2 → 틀림)
    const v = await firstAnswer(
      S5,
      await service.startRun(session(S5), {
        setId: EDIT.setId,
        itemId: EDIT_ITEMS[0]!,
        dictationForm: "basic",
      }),
      4,
    );
    expect(v.phase).toBe("practice");
    // S6 — 실전에서 1번 4(틀림) · 2 · 3번 맞힘
    const e = await sitSteps(S6, EDIT.setId, [
      [4],
      [EDIT.items[1]!.answer],
      [EDIT.items[2]!.answer],
    ]);
    expect(e.grade?.correct).toBe(2);
    const counts = async () =>
      Promise.all(
        [S5, S6].map(
          async (s) =>
            (await service.studentRecords(session(s), { setId: EDIT.setId }))
              .rounds[0]?.firstTryCorrect,
        ),
      );
    expect(await counts()).toEqual([0, 2]);
    const fix = (over: object) => ({
      ...EDIT,
      items: EDIT.items.map((item, i) =>
        i === 0 ? { ...item, answer: 4, ...over } : item,
      ),
    });
    // 2판 — 1번의 정답만 4 로 고쳤다 → 4 를 고른 첫 답은 맞음
    expect(catalog.publish(fix({}))).toBe(2);
    expect(await counts()).toEqual([1, 3]);
    // 3판 — 발문까지 고쳤다 → 고른 때의 판정(틀림) 그대로
    expect(catalog.publish(fix({ stemKo: "1번 발문 고침" }))).toBe(3);
    expect(await counts()).toEqual([0, 2]);
  });
});

describe("B6 다시 만든 변형 판 — 같은 v5 id 로 닿고, 들은 것(음원 · 대화)이 바뀌면 옛 판 정답 그대로(검토 3차)", () => {
  it("1번은 음원 · 대화를 새로 쓰고 정답을 바꿈 → 그대로 · 2번은 정답만 바꿈 → 다시 본다 · F10 다시 보는 답은 판의 «처음» 고른 답", async () => {
    at("2027-03-09T01:00:00.000Z");
    // 1번: 4(1판 정답 2 → 틀림) · 2번: 4(틀림) → 다시 듣고 3(맞음) — 판의 답 [4, 3]
    const first = await firstAnswer(
      S14,
      await service.startRun(session(S14), {
        setId: VARIANT.setId,
        itemId: VARIANT_ITEMS[0]!,
        dictationForm: "basic",
      }),
      4,
    );
    expect(first.phase).toBe("practice");
    let second = await firstAnswer(
      S14,
      await service.startRun(session(S14), {
        setId: VARIANT.setId,
        itemId: VARIANT_ITEMS[1]!,
        dictationForm: "basic",
      }),
      4,
    );
    for (const sentence of [0, 1, 2]) {
      tick(3);
      second = await run(S14, second, { type: "heard", sentence });
    }
    second = await run(S14, second, { type: "retry" });
    second = await run(S14, second, { type: "answer", choice: 3 });
    expect(second.phase).toBe("dictation");
    const count = async () =>
      (await service.studentRecords(session(S14), { setId: VARIANT.setId }))
        .rounds[0]?.firstTryCorrect;
    expect(await count()).toBe(0);
    // 다시 만든 2판 — 1번은 대화를 새로 써 음원도 새로 나왔고 정답이 4, 2번은 같은 대화 · 음원에 정답만 4
    const regenerated = buildVariant({
      audioOf: (n) => (n === 1 ? "2판 1번" : `1판 ${n}번`),
      scriptOf: (n) => (n === 1 ? "2판 1번 대화" : `1판 ${n}번 대화`),
      answerOf: () => 4,
    });
    // 같은 이름 → 같은 문항 id — 옛 판의 첫 답에 그대로 닿는다
    expect(regenerated.items.map((i) => i.itemId)).toEqual(VARIANT_ITEMS);
    expect(regenerated.items[0]!.audio.assetId).not.toBe(
      VARIANT.items[0]!.audio.assetId,
    );
    expect(catalog.publish(regenerated)).toBe(2);
    // 1번(들은 것이 다름)은 4 를 골랐어도 그대로 틀림 · 2번(정답만)은 처음 고른 4 가 맞음 → 1
    expect(await count()).toBe(1);
    const { report } = await service.studentRoundReport(
      TEACHER,
      S14,
      VARIANT.setId,
    );
    expect(report.items.map((i) => [i.number, i.firstTry])).toEqual([
      [1, false],
      [2, true],
    ]);
  });
});

describe("F8 시험 공백", () => {
  it("N06 — 다른 숙제 날(앞 숙제)에서 난 첫 답은 «앞선 판» 표지 · 그 판의 판정", async () => {
    at("2027-03-10T01:00:00.000Z");
    const first = await homework([S7], "2027-03-10", { endDate: "2027-03-10" });
    await firstAnswer(
      S7,
      await service.startRun(session(S7), {
        setId: PAIRED.setId,
        itemId: ITEMS[0]!,
        homeworkId: first.homeworkId,
      }),
      ANSWER[0]!,
    );
    at("2027-03-12T01:00:00.000Z");
    const second = await homework([S7], "2027-03-12", {
      endDate: "2027-03-12",
    });
    let v = await firstAnswer(
      S7,
      await service.startRun(session(S7), {
        setId: PAIRED.setId,
        itemId: ITEMS[0]!,
        homeworkId: second.homeworkId,
      }),
      wrong(ANSWER[0]!),
    );
    // 다시 듣기 → 맞혀 끝낸다(숙제 판 자체의 처음 답은 틀림)
    for (const sentence of [0, 1, 2]) {
      tick(3);
      v = await run(S7, v, { type: "heard", sentence });
    }
    v = await run(S7, v, { type: "retry" });
    v = await run(S7, v, { type: "answer", choice: ANSWER[0]! });
    expect(v.phase).toBe("done");
    expect(v.result?.record.firstTryCorrect).toBe(false);
    at("2027-03-13T01:00:00.000Z");
    const report = await service.studentReport(TEACHER, S7, {
      homeworkId: second.homeworkId,
    });
    expect(report.days[0]?.items[0]?.firstTry).toEqual({
      correct: true,
      kind: "homework",
      date: "2027-03-10",
      earlier: true,
    });
    expect(
      (await service.homeworkCheck(TEACHER, second.homeworkId, "2027-03"))
        .rows[0],
    ).toMatchObject({ firstTryCorrect: 1 });
  });

  it("N09 · F11 — 기간 밖에서 시간으로 끝난 열린 실전은 그 달 A4 에도 · 다음 달 A4 에도 없다 · 끝난 달의 A4 에 있다", async () => {
    // KST 03-31 23:59 에 시작 · 첫 걸음만 틀고 떠난다 → 걸음마다 40초 · 04-01 00:01 에 시간으로 끝난다
    at("2027-03-31T14:59:00.000Z");
    const e = await service.startExam(session(S8), PAIRED.setId);
    await exam(S8, e, { type: "played", index: 0 });
    at("2027-04-02T01:00:00.000Z");
    const march = await service.studentReport(TEACHER, S8, {
      from: "2027-03-01",
      to: "2027-03-31",
    });
    expect(march.exams).toEqual([]);
    const april = await service.studentReport(TEACHER, S8, {
      from: "2027-04-01",
      to: "2027-04-30",
    });
    expect(april.exams).toMatchObject([
      { examId: e.examId, timeUp: true, correct: 0, total: 4 },
    ]);
    expect(Date.parse(april.exams[0]!.finishedAt!)).toBe(
      Date.parse("2027-03-31T15:01:00.000Z"),
    );
    // F11(검토 3차) — 끝난 달 다음 달의 A4 에도 없다(기간 시작 쪽)
    at("2027-06-02T01:00:00.000Z");
    const may = await service.studentReport(TEACHER, S8, {
      from: "2027-05-01",
      to: "2027-05-31",
    });
    expect(may.exams).toEqual([]);
  });

  it("N11 — 시험 바탕도 운영 Prisma 6 처럼 int8 을 BigInt 로 준다(걸린 시간이 수로 나온다)", async () => {
    const [row] = await db.query<{ n: unknown }>(`SELECT 7::int8 AS n`);
    expect(typeof row!.n).toBe("bigint");
    // 끝낸 혼자 연습 판 — 표의 걸린 시간(int8)은 BigInt 로 오고, 기록에는 수로 나온다
    let v = await firstAnswer(
      S9,
      await service.startRun(session(S9), {
        setId: EDIT.setId,
        itemId: EDIT_ITEMS[1]!,
        dictationForm: "basic",
      }),
      EDIT.items[1]!.answer,
    );
    expect(v.phase).toBe("dictation");
    tick(5);
    v = await run(S9, v, {
      type: "dictation",
      form: "basic",
      sentences: [{ index: 0, answers: ["apples"] }],
    });
    expect(v.phase).toBe("done");
    const [raw] = await db.query<{ ms: unknown }>(
      `SELECT elapsed_ms AS ms FROM english_listening_practice_run WHERE id = $1::uuid`,
      [v.runId],
    );
    expect(typeof raw?.ms).toBe("bigint");
    const { report } = await service.studentRoundReport(
      TEACHER,
      S9,
      EDIT.setId,
    );
    const record = report.items.find((i) => i.itemId === EDIT_ITEMS[1])?.record;
    expect(typeof record?.elapsedMs).toBe("number");
    expect(record?.elapsedMs).toBe(Number(raw!.ms));
    expect(record?.elapsedMs).toBeGreaterThan(0);
  });
});

describe("학생 — 나(GET me)의 연습 학년", () => {
  it("학생 표의 학교급 · 학년 → 연습 학년 · 범위 밖이나 빈 칸은 null", async () => {
    expect(practiceGradeOf("중", 2)).toBe("middle2");
    expect(practiceGradeOf("고", 3)).toBe("high3");
    expect(practiceGradeOf(" 고 ", 1)).toBe("high1");
    for (const [level, grade] of [
      ["초", 3],
      ["고", 4],
      ["중", 0],
      [null, 2],
      ["중", null],
      ["고", 1.5],
    ] as const)
      expect(practiceGradeOf(level, grade), `${level}${grade}`).toBeNull();
    expect(await service.me(session(S12))).toEqual({ grade: "high2" });
    expect(await service.me(session(S1))).toEqual({ grade: null });
  });
});
