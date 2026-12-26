/**
 * 오늘 영어 — 지문 과제의 **학생에게 가는** 꼴. 교사 계약과 서버 모듈을 부르지 않는다(영어 울타리 시험).
 *
 * 🔴 여기에 정답 · 인정 답 · 근거 · 채점 방식 · 원본 세트 번호를 싣는 칸은 없다. 정답과 해설은 `review` 하나로만 가고,
 *    그 칸은 정답을 연 뒤에만 채워진다(`src/lib/english/reading/projection.ts`).
 */
import { z } from "zod";

const questionId = z.string().regex(/^s[1-9]\d?q[1-9]\d?$/);

export const englishReadingStudentQuestionSchema = z.strictObject({
  id: questionId,
  /**
   * 화면의 번호 — 푸는 차례로 1번부터, 세트를 넘어서도 이어진다(원장님 2026-12-24 «번호는 알아서 매겨야지»).
   * 답만 넣는 과제는 종이의 번호다(세트마다 1번부터). `attempt.ts` 의 `readingQuestionNumbers`
   */
  number: z.number().int().min(1).max(300),
  /** 유형 이름 — 화면의 작은 딱지 */
  label: z.string().min(1).max(20),
  kind: z.enum(["choice", "text"]),
  /** 보기 수 — 글로 쓰는 문항은 0 */
  choices: z.number().int().min(0).max(5),
  /**
   * 발문 — 종이와 같은 규칙으로 가른 조각(밑줄 문항의 `<u>` 표기는 밑줄 구간으로 · 꺾쇠는 글자로 가지 않는다 · 부정어
   * «않는 것»은 굵은 밑줄). 학생 화면은 영어 모듈을 못 부르므로(울타리) 서버가 그릴 꼴로 내준다. 답만 넣는 과제는 null
   */
  prompt: z
    .array(
      z.strictObject({
        text: z.string(),
        underline: z.boolean(),
        strong: z.boolean(),
      }),
    )
    .min(1)
    .nullable(),
  /** 보기에 그릴 글 — 번호는 화면이 붙인다. 번호뿐인 보기(발문 속 번호가 곧 보기)는 빈 글. 답만 넣는 과제는 null */
  options: z.array(z.string()).max(5).nullable(),
  /** 내가 넣은 답 */
  answer: z.string().nullable(),
  /** 판정 — 정답을 연 뒤에만(`attempt.released`). 푸는 중이거나 제출했어도 아직 열지 않았으면 null */
  result: z.enum(["correct", "wrong", "pending"]).nullable(),
  /** 정답과 해설 — 정답을 연 뒤에만 */
  review: z
    .strictObject({ answer: z.string(), explanation: z.string() })
    .nullable(),
});
export type EnglishReadingStudentQuestion = z.infer<
  typeof englishReadingStudentQuestionSchema
>;

const passagePartsSchema = z.array(
  z.strictObject({ text: z.string(), underline: z.boolean() }),
);

export const englishReadingStudentBundleSchema = z.strictObject({
  /** 푸는 차례(0부터) — 과제 전체에서 센다 */
  step: z.number().int().min(0),
  /** 변형 · 독해 · 답안(답만 넣는 과제) */
  kind: z.enum(["변형", "독해", "답안"]),
  /** open: 지금 푸는 묶음 · locked: 지나온 묶음(고칠 수 없다). 은행 지문은 여럿이 같이 open 이고 그 사이를 오간다 */
  state: z.enum(["open", "locked"]),
  /** 원 지문 — 독해 묶음에 닿았을 때만 */
  passage: z.string().nullable(),
  /** 은행 지문의 밑줄 — `passage` 를 조각으로 가른 것. 세트의 지문에는 없다 */
  marked: passagePartsSchema.min(1).optional(),
  /** 지문이 안내문이면 상자에 그릴 줄 — `passage` 를 가른 것(`lib/english/notice.ts`) */
  notice: z
    .strictObject({
      lines: z
        .array(
          z.strictObject({
            kind: z.enum(["title", "text", "item", "sub", "heading"]),
            mark: z.string(),
            name: passagePartsSchema,
            text: passagePartsSchema,
            paragraph: z.number().int().min(0),
          }),
        )
        .min(1),
      /** 상자 밖에 두는 끝 문단(낱말 뜻) */
      after: passagePartsSchema,
    })
    .optional(),
  /** 은행 지문의 도표 그림(SVG) */
  figure: z.string().min(1).max(200_000).optional(),
  questions: z.array(englishReadingStudentQuestionSchema).min(1),
});

export const englishReadingStudentSetSchema = z.strictObject({
  id: z.string().regex(/^s[1-9]\d?$/),
  title: z.string().min(1),
  bundles: z.array(englishReadingStudentBundleSchema).min(1),
});

/** 새 차수를 못 여는 까닭 — 푸는 중 · 목표 달성 · 받는 기간이 지남 · 횟수 소진 · 해설을 아직 안 봄 · 판정 대기 */
export const ENGLISH_READING_BLOCK_REASONS = [
  "open",
  "passed",
  "closed",
  "exhausted",
  "review",
  "pending",
] as const;

export const englishReadingStudentViewSchema = z.strictObject({
  /** 응답을 지은 때(서버 시계) — 제한 시간의 남은 시간은 이것과 `endsAt` 로 센다(기기 시계가 틀려도 같다) */
  serverNow: z.iso.datetime(),
  title: z.string().min(1),
  /** 마감(학원 날짜) — 없으면 null */
  dueDate: z.iso.date().nullable(),
  rules: z.strictObject({
    passMark: z.number().int().nullable(),
    maxAttempts: z.number().int().min(1),
    retryWrongOnly: z.boolean(),
    reviewBeforeRetry: z.boolean(),
    answerOnly: z.boolean(),
    timeLimitMinutes: z.number().int().nullable(),
  }),
  /**
   * 은행 지문이 든 과제 — `all` 은행 지문뿐(처음부터 끝까지 오간다) · `mixed` 세트의 묶음 뒤에 은행 지문. 세트뿐이면 칸이 없다 —
   * 이 칸을 모르는 열린 화면이 세트 과제를 그대로 읽는다
   */
  bank: z.enum(["all", "mixed"]).optional(),
  /** 가장 최근 차수 — 시작 전이면 null */
  attempt: z
    .strictObject({
      ordinal: z.number().int().min(1),
      status: z.enum(["open", "submitted"]),
      /** 지금 걸음과 걸음 수 */
      step: z.number().int().min(0),
      steps: z.number().int().min(1),
      /** 제출 뒤에만 */
      score: z.number().int().min(0).max(100).nullable(),
      correct: z.number().int().min(0).nullable(),
      total: z.number().int().min(1),
      /** 판정 대기가 남아 점수가 오를 수 있다 */
      provisional: z.boolean(),
      /** 이 차수의 정답을 열었다 — 제출했는데 거짓이면 문항별 정오(`result`)와 해설(`review`)이 아직 가려져 있다 */
      released: z.boolean(),
      /** 저장 판 번호 — 답을 저장 · 제출할 때 같이 보낸다(다른 탭이 먼저 바꿨으면 409) */
      revision: z.number().int().min(1),
      /** 제한 시간이 끝나는 때 — 제한이 없거나 제출했으면 null */
      endsAt: z.iso.datetime().nullable(),
      /**
       * 푸는 중인데 받는 기간(마감 뒤 늦게 받는 날까지)이 지났다 — 답은 더 받지 않고, 저장된 답으로 제출만 할 수 있다(어느 묶음에서든).
       * 제출한 차수는 늘 거짓이다. 제한 시간이 끝난 것은 `endsAt` 로 센다
       */
      closed: z.boolean(),
    })
    .nullable(),
  /** 제출한 차수들의 점수 — 1차 · 최고 · 최종을 화면이 고른다 */
  history: z.array(
    z.strictObject({
      ordinal: z.number().int().min(1),
      score: z.number().int().min(0).max(100),
      provisional: z.boolean(),
    }),
  ),
  next: z.strictObject({
    allowed: z.boolean(),
    reason: z.enum(ENGLISH_READING_BLOCK_REASONS).nullable(),
  }),
  sets: z.array(englishReadingStudentSetSchema),
});
export type EnglishReadingStudentView = z.infer<
  typeof englishReadingStudentViewSchema
>;

// ─────────────────────────────────────────────
// 받은 과제 목록 — 문항은 싣지 않는다
// ─────────────────────────────────────────────

export const englishReadingStudentTaskSchema = z.strictObject({
  taskId: z.uuid(),
  title: z.string().min(1),
  startDate: z.iso.date(),
  dueDate: z.iso.date().nullable(),
  /** 문항 수 */
  total: z.number().int().min(1),
  /** new: 아직 안 풂 · open: 푸는 중 · submitted: 제출함 */
  status: z.enum(["new", "open", "submitted"]),
  /** 시작한 차수의 수 */
  attempts: z.number().int().min(0),
  /** 가장 최근에 제출한 차수의 점수 · 제출한 차수 가운데 최고 점수 */
  score: z.number().int().min(0).max(100).nullable(),
  best: z.number().int().min(0).max(100).nullable(),
  /** 가장 최근에 제출한 날(서울) — 달력은 낸 과제를 이 날에 둔다. 제출한 적이 없으면 null */
  submittedOn: z.iso.date().nullable(),
  /** 마감 뒤 받는 기간까지 지나 더 풀 수 없다 */
  closed: z.boolean(),
});
export type EnglishReadingStudentTask = z.infer<
  typeof englishReadingStudentTaskSchema
>;

// ─────────────────────────────────────────────
// 학생이 보내는 것
// ─────────────────────────────────────────────

/** 한 번에 보내는 답의 수 — 세트의 묶음은 30문항까지, 이어진 은행 지문은 과제에 담은 은행 문항 전부(100)까지다 */
const ANSWERS_MAX = 100;
const answersSchema = z
  .record(questionId, z.string().max(3_000))
  .refine((answers) => Object.keys(answers).length <= ANSWERS_MAX, {
    message: "한 번에 보낼 수 있는 답의 수를 넘었습니다.",
  });

const attemptSchema = z.strictObject({ attempt: z.number().int().min(1) });

/**
 * 차수를 연다 — `attempt` 는 열려는 차수의 번호다(처음이면 1, 다시 풀기면 보고 있던 차수 + 1). 그 번호의 차수를 이미 푸는 중이면 그것을
 * 돌려주고, 다음에 열 번호가 아니면 409 — 늦게 도착한 앞 차수의 «시작»이 다음 차수를 열어 횟수를 쓰지 않게.
 */
export const englishReadingStudentStartSchema = attemptSchema;
export type EnglishReadingStudentStart = z.infer<
  typeof englishReadingStudentStartSchema
>;

/** 해설을 봤다 — `attempt` 는 해설을 본 차수의 번호다. 가장 최근에 제출한 차수가 아니면 409 */
export const englishReadingStudentReviewSchema = attemptSchema;
export type EnglishReadingStudentReview = z.infer<
  typeof englishReadingStudentReviewSchema
>;

/**
 * 지금 묶음의 답을 저장한다 — `advance` 면 다음 묶음으로 넘어가고 지금 묶음은 잠긴다.
 * `attempt` 는 풀던 차수의 번호(뷰의 `attempt.ordinal`)다. 판 번호는 차수마다 따로 오르므로 둘 다 맞아야 받는다 —
 * 늦게 도착한 앞 차수의 저장이 다음 차수에 적히지 않게.
 */
export const englishReadingStudentSaveSchema = z.strictObject({
  attempt: z.number().int().min(1),
  revision: z.number().int().min(1),
  answers: answersSchema,
  advance: z.boolean().default(false),
});
export type EnglishReadingStudentSave = z.infer<
  typeof englishReadingStudentSaveSchema
>;

/**
 * 푸는 도중에 화면을 나가고 돌아온 신호 — exit: «나가기» 단추 · away: 그 밖의 벗어남 · back: 돌아옴. 시각은 서버가 적는다.
 * 판 번호가 없다 — 답을 고치는 요청이 아니고, 늦게 온 신호는 거절하지 않고 버린다.
 */
export const englishReadingStudentPresenceSchema = z.strictObject({
  attempt: z.number().int().min(1),
  event: z.enum(["exit", "away", "back"]),
});
export type EnglishReadingStudentPresence = z.infer<
  typeof englishReadingStudentPresenceSchema
>;

/** 마지막 묶음의 답과 함께 제출한다 — `attempt` · `revision` 은 저장과 같다 */
export const englishReadingStudentSubmitSchema = z.strictObject({
  attempt: z.number().int().min(1),
  revision: z.number().int().min(1),
  answers: answersSchema,
});
export type EnglishReadingStudentSubmit = z.infer<
  typeof englishReadingStudentSubmitSchema
>;
