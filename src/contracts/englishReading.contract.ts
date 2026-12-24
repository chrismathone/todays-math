/**
 * 오늘 영어 — 지문 과제(지문 · 문법 문제 세트의 학생 응시)의 서버 쪽 계약.
 * 계획: docs/planning/english-classcard-parity-plan-20261223.md (단계 0 · 1 · 2)
 *
 * 여기 있는 것은 **서버와 교사 화면만** 읽는다 — 정답 · 해설 · 근거가 들어 있다. 학생에게 가는 꼴은
 * `englishReadingStudent.contract.ts` 이고 이 파일을 부르지 않는다(영어 울타리 시험의 학생 민감 목록).
 *
 *  - 얼린 문항 묶음(`englishReadingSnapshotSchema`) — 과제를 내는 순간의 지문 · 문항 · 정답을 떠 둔 것. 세트에는
 *    문항 id 가 없고 고치면 덮어쓰므로, 과제는 세트가 아니라 이것을 가리킨다. 문항 id 는 얼릴 때 붙인다(`s1q3`).
 *  - 응시 규칙(`englishReadingRulesSchema`) — 목표 점수 · 응시 횟수 · 오답만 다시 · 해설을 본 뒤 재응시 · 정답 공개 시점 ·
 *    답만 넣기 · 제한 시간 · 문항 순서 섞기.
 *  - 한 차수의 상태와 채점(`englishReadingAttemptStateSchema` · `englishReadingGradeSchema`).
 *
 * 🔴 저장되는 JSON 이다. 칸을 더하거나 값을 넓히면 옛 배포판이 그 행을 못 읽는다 — 판 번호(`version`)를 올리고
 *    되돌림의 하한을 적는다.
 * 🔴 판이 둘이다(2026-12-25). 세트만 담은 과제는 판 1 그대로라 옛 배포판도 읽는다. 은행 지문을 담은 과제만 판 2다 — 그런 과제를 낸
 *    뒤에는 판 2를 읽는 배포판보다 앞으로 되돌리지 않는다.
 */
import { z } from "zod";

import { isoDateSchema, uuidSchema } from "./common.contract";
import { englishQuestionTypeSchema } from "./english.contract";
import {
  ENGLISH_PICKED_ITEMS_MAX,
  englishItemRefSchema,
} from "./englishItem.contract";
import {
  ENGLISH_READING_UNITS_MAX,
  englishReadingTypeSchema,
} from "./englishReadingBank.contract";

export const ENGLISH_READING_SNAPSHOT_VERSION = 1;
/** 은행 지문을 담은 과제의 판 */
export const ENGLISH_READING_BANK_SNAPSHOT_VERSION = 2;
/** 한 과제에 담는 세트 수의 상한 */
export const ENGLISH_READING_SETS_MAX = 10;
/** 학생이 쓰는 답 한 칸의 상한(글자) */
export const ENGLISH_READING_ANSWER_MAX = 3_000;

/**
 * 채점 방식 — 유형이 정하고(`src/lib/english/reading/grade.ts` 의 `readingGradingOf`), 답이 여러 칸인 주관식만 얼릴 때 judge 가 된다
 * («(A) … / (B) …» — `hasAnswerParts`). 얼린 문항은 유형으로 짐작하지 말고 그 문항의 `grading` 을 읽는다.
 *  - choice: 번호가 같아야 정답
 *  - exact: 다듬은 글자가 인정 답 가운데 하나와 같아야 정답
 *  - exactOrJudge: 같으면 정답, 다르면 판정 대기(문장 전환)
 *  - judge: 늘 판정 대기(해석 · 서술형 · 여러 칸) — 빈 답만 바로 오답
 */
export const ENGLISH_READING_GRADINGS = [
  "choice",
  "exact",
  "exactOrJudge",
  "judge",
] as const;
export const englishReadingGradingSchema = z.enum(ENGLISH_READING_GRADINGS);
export type EnglishReadingGrading = z.infer<typeof englishReadingGradingSchema>;

/** 얼린 묶음 안의 문항 id — 세트 번호와 세트 안 문항 번호(1부터) */
export const englishReadingQuestionIdSchema = z
  .string()
  .regex(/^s[1-9]\d?q[1-9]\d?$/);
const setIdSchema = z.string().regex(/^s[1-9]\d?$/);

export const englishReadingKeySchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("choice"),
    choice: z.number().int().min(1).max(5),
  }),
  z.strictObject({
    kind: z.literal("text"),
    /** 인정 답 — 세트의 `answer` 를 « / » 로 나눈 것. 첫째가 모범 답이다. 답이 여러 칸이면 나누지 않은 한 덩어리 */
    accepted: z.array(z.string().min(1).max(3_000)).min(1).max(12),
  }),
]);
export type EnglishReadingKey = z.infer<typeof englishReadingKeySchema>;

export const englishReadingQuestionSchema = z
  .strictObject({
    id: englishReadingQuestionIdSchema,
    /** 세트 안 번호(1부터) — 종이의 문항 번호와 같다 */
    number: z.number().int().min(1).max(30),
    type: englishReadingTypeSchema,
    prompt: z.string().min(1).max(12_000),
    options: z.array(z.string().min(1).max(1_500)).max(5),
    grading: englishReadingGradingSchema,
    key: englishReadingKeySchema,
    explanation: z.string().max(6_000),
    evidence: z.string().max(6_000),
  })
  .superRefine((question, ctx) => {
    const choice = question.grading === "choice";
    if (choice !== (question.key.kind === "choice"))
      ctx.addIssue({
        code: "custom",
        path: ["key"],
        message: "채점 방식과 정답 꼴이 어긋납니다.",
      });
    if (
      question.key.kind === "choice" &&
      question.key.choice > question.options.length
    )
      ctx.addIssue({
        code: "custom",
        path: ["key", "choice"],
        message: "정답 번호가 보기 밖입니다.",
      });
  });
export type EnglishReadingQuestion = z.infer<
  typeof englishReadingQuestionSchema
>;

export const ENGLISH_READING_BUNDLE_KINDS = ["변형", "독해"] as const;

export const englishReadingBundleSchema = z.strictObject({
  /** 세트 안 묶음 번호(1부터) — 종이의 «문제 묶음» 번호와 같다 */
  no: z.number().int().min(1).max(30),
  kind: z.enum(ENGLISH_READING_BUNDLE_KINDS),
  questions: z.array(englishReadingQuestionIdSchema).min(1).max(30),
  /** 원 지문을 같이 보이는가 — 독해 묶음만 */
  passage: z.boolean(),
});
export type EnglishReadingBundle = z.infer<typeof englishReadingBundleSchema>;

export const englishReadingSetSchema = z
  .strictObject({
    id: setIdSchema,
    /** 어느 세트(은행이면 지문)의 어느 판에서 떴나 — 기록일 뿐이다. 과제는 원본을 다시 읽지 않는다 */
    source: z.union([
      z.strictObject({
        setId: uuidSchema,
        revision: z.number().int().min(1),
      }),
      z.strictObject({
        unitId: uuidSchema,
        version: z.number().int().min(1),
        /** 담은 문항의 이름(`q3`) — 얼린 문항과 같은 차례. 어느 은행 문항을 과제로 냈는지 셀 때 쓴다 */
        items: z
          .array(z.string().regex(/^q[1-8]$/))
          .min(1)
          .max(8),
      }),
    ]),
    title: z.string().min(1).max(160),
    /**
     * 지문. 은행 지문은 담은 문항의 표시(밑줄 `<u>` · 번호 · 빈칸 · 나눈 토막의 이름)가 든 글이라 묶음이 하나이고 문항마다 늘
     * 이 글을 같이 보인다
     */
    passage: z.string().min(1).max(24_000),
    /** 은행 지문의 도표 그림(SVG) */
    figure: z.string().min(1).max(200_000).optional(),
    questions: z.array(englishReadingQuestionSchema).min(1).max(30),
    bundles: z.array(englishReadingBundleSchema).min(1).max(30),
  })
  .superRefine((set, ctx) => {
    const ids = set.questions.map((question) => question.id);
    if (
      new Set(ids).size !== ids.length ||
      ids.some((id) => !id.startsWith(`${set.id}q`))
    )
      ctx.addIssue({
        code: "custom",
        path: ["questions"],
        message: "문항 id 가 겹치거나 세트 번호와 어긋납니다.",
      });
    const bundled = set.bundles.flatMap((bundle) => bundle.questions);
    if (
      bundled.length !== ids.length ||
      new Set(bundled).size !== bundled.length ||
      bundled.some((id) => !ids.includes(id))
    )
      ctx.addIssue({
        code: "custom",
        path: ["bundles"],
        message: "묶음이 문항을 빠짐없이 한 번씩 담지 않습니다.",
      });
    if (
      isBankReadingSet(set)
        ? set.bundles.length !== 1 || !set.bundles[0]!.passage
        : set.figure !== undefined
    )
      ctx.addIssue({
        code: "custom",
        path: ["bundles"],
        message: "은행 지문은 문항을 한 묶음으로 지문과 같이 냅니다.",
      });
  });
export type EnglishReadingSet = z.infer<typeof englishReadingSetSchema>;
/** 은행에서 온 지문인가 — 세트의 묶음 규칙(`bundle.ts`)을 타지 않고, 지문이 표시가 든 글이다 */
export const isBankReadingSet = (set: {
  source: { setId: string } | { unitId: string };
}): boolean => "unitId" in set.source;

export const englishReadingSnapshotSchema = z
  .strictObject({
    version: z.union([
      z.literal(ENGLISH_READING_SNAPSHOT_VERSION),
      z.literal(ENGLISH_READING_BANK_SNAPSHOT_VERSION),
    ]),
    sets: z
      .array(englishReadingSetSchema)
      .min(1)
      .max(ENGLISH_READING_SETS_MAX + ENGLISH_READING_UNITS_MAX),
  })
  .superRefine((snapshot, ctx) => {
    const banks = snapshot.sets.filter(isBankReadingSet).length;
    // 판 1 은 옛 배포판이 읽는 꼴 그대로여야 한다 — 은행 지문도 은행의 유형도 들지 않는다
    if (
      snapshot.version === ENGLISH_READING_SNAPSHOT_VERSION
        ? banks > 0 ||
          snapshot.sets.some((set) =>
            set.questions.some(
              ({ type }) => !englishQuestionTypeSchema.safeParse(type).success,
            ),
          )
        : banks === 0
    )
      ctx.addIssue({
        code: "custom",
        path: ["version"],
        message: "판 번호가 담은 지문과 어긋납니다.",
      });
    if (
      banks > ENGLISH_READING_UNITS_MAX ||
      snapshot.sets.length - banks > ENGLISH_READING_SETS_MAX
    )
      ctx.addIssue({
        code: "custom",
        path: ["sets"],
        message: "한 과제에 담을 수 있는 수를 넘었습니다.",
      });
    snapshot.sets.forEach((set, index) => {
      if (set.id !== `s${index + 1}`)
        ctx.addIssue({
          code: "custom",
          path: ["sets", index, "id"],
          message: "세트 번호가 차례와 어긋납니다.",
        });
    });
  });
export type EnglishReadingSnapshot = z.infer<
  typeof englishReadingSnapshotSchema
>;

// ─────────────────────────────────────────────
// 응시 규칙
// ─────────────────────────────────────────────

/** 정답 · 해설을 여는 때 — 제출 직후 · 마감 뒤 · 교사가 열 때 */
export const ENGLISH_READING_RELEASES = [
  "afterSubmit",
  "afterDue",
  "manual",
] as const;
export const englishReadingReleaseSchema = z.enum(ENGLISH_READING_RELEASES);
export type EnglishReadingRelease = z.infer<typeof englishReadingReleaseSchema>;

export const englishReadingRulesSchema = z
  .strictObject({
    /** 목표 점수 — 미달이면 재응시를 연다. 없으면(null) 틀린 문항이 남은 동안 연다 */
    passMark: z.number().int().min(1).max(100).nullable(),
    /** 응시 횟수 — 다 쓰면 교사가 더 연다 */
    maxAttempts: z.number().int().min(1).max(10),
    /** 재응시에서 직전에 틀린 문항만 낸다 — 정답을 제출 직후에 여는 과제에서만 */
    retryWrongOnly: z.boolean(),
    /** 틀린 문항의 해설을 열어 본 뒤에 재응시가 열린다 */
    reviewBeforeRetry: z.boolean(),
    release: englishReadingReleaseSchema,
    /** 종이로 풀고 화면에는 답만 넣는다 — 발문 · 보기 글 · 지문을 화면에 싣지 않는다 */
    answerOnly: z.boolean(),
    /** 제한 시간(분) — 없으면 null */
    timeLimitMinutes: z.number().int().min(1).max(180).nullable(),
    /**
     * 문항 순서 섞기 — 묶음 안에서만, 차수를 열 때 한 번 섞는다(`studentFlow.ts` 의 `readingFlowStart`). 보기 · 묶음과 세트의
     * 차례는 그대로다. 기본값이 있는 까닭: 이 칸이 생기기 전에 저장된 규칙에는 칸이 없다.
     */
    shuffle: z.boolean().default(false),
  })
  .superRefine((rules, ctx) => {
    if (rules.answerOnly && rules.shuffle)
      ctx.addIssue({
        code: "custom",
        path: ["shuffle"],
        message:
          "답만 넣는 과제는 종이의 문항 차례를 따릅니다. 문항 순서를 섞을 수 없습니다.",
      });
    if (rules.reviewBeforeRetry && rules.release !== "afterSubmit")
      ctx.addIssue({
        code: "custom",
        path: ["reviewBeforeRetry"],
        message:
          "해설을 본 뒤 재응시는 정답을 제출 직후에 열 때만 쓸 수 있습니다.",
      });
    // 정답을 열기 전에는 문항별 정오를 주지 않는다(`projection.ts`). 다음 차수에 다시 나온 문항이 곧 «틀린 문항»이므로,
    // 이 규칙을 같이 쓰면 가린 정오가 그대로 드러난다
    if (rules.retryWrongOnly && rules.release !== "afterSubmit")
      ctx.addIssue({
        code: "custom",
        path: ["retryWrongOnly"],
        message:
          "틀린 문항만 다시 내면 어느 문항이 틀렸는지 드러납니다. 정답을 제출 직후에 열 때만 쓸 수 있습니다.",
      });
  });
export type EnglishReadingRules = z.infer<typeof englishReadingRulesSchema>;

/** 기본 규칙 — 목표 70 · 응시 3회 · 오답만 다시 · 해설을 본 뒤 재응시(계획 단계 2) */
export const ENGLISH_READING_DEFAULT_RULES: EnglishReadingRules = {
  passMark: 70,
  maxAttempts: 3,
  retryWrongOnly: true,
  reviewBeforeRetry: true,
  release: "afterSubmit",
  answerOnly: false,
  timeLimitMinutes: null,
  shuffle: false,
};

// ─────────────────────────────────────────────
// 한 차수 — 상태와 채점
// ─────────────────────────────────────────────

/** 한 차수에 적는 «도중에 나감»의 수 — 넘으면 더 적지 않는다 */
export const ENGLISH_READING_LEAVES_MAX = 100;

/** 푸는 도중에 나간 것 하나 — 시각은 서버 시계다 */
export const englishReadingLeaveSchema = z.strictObject({
  at: z.iso.datetime(),
  /** 돌아온 때 — 아직이면 null */
  back: z.iso.datetime().nullable(),
  /** exit: «나가기» 단추 · away: 그 밖(창을 닫음 · 다른 탭이나 앱 · 뒤로 가기 · 화면이 꺼짐 — 브라우저는 이 넷을 가려 주지 않는다) */
  via: z.enum(["exit", "away"]),
});
export type EnglishReadingLeave = z.infer<typeof englishReadingLeaveSchema>;

export const englishReadingAttemptStateSchema = z.strictObject({
  /** 이번 차수에 내는 문항 — 오답만 다시면 얼린 묶음의 일부다. 섞는 과제면 이 차례가 푸는 차례다 */
  questionIds: z.array(englishReadingQuestionIdSchema).min(1).max(300),
  /** 문항 id → 학생이 넣은 답(번호도 글자로) */
  answers: z.record(z.string(), z.string().max(ENGLISH_READING_ANSWER_MAX)),
  /** 지금 푸는 걸음(0부터) — 앞 걸음은 잠긴다 */
  step: z.number().int().min(0).max(300),
  /** 제출 뒤 해설을 열어 봤다 — 재응시 조건 */
  reviewed: z.boolean(),
  /**
   * 푸는 도중에 나간 기록 — 교사에게만 보인다. 없으면 나간 적이 없는 것이다.
   * 🔴 되돌림의 하한: 이 칸을 모르는 판(2026-12-24 보다 앞)은 이 칸이 든 차수를 읽지 못한다
   */
  leaves: z
    .array(englishReadingLeaveSchema)
    .max(ENGLISH_READING_LEAVES_MAX)
    .optional(),
});
export type EnglishReadingAttemptState = z.infer<
  typeof englishReadingAttemptStateSchema
>;

export const ENGLISH_READING_VERDICTS = [
  "correct",
  "wrong",
  "pending",
] as const;
export const englishReadingVerdictSchema = z.enum(ENGLISH_READING_VERDICTS);
export type EnglishReadingVerdict = z.infer<typeof englishReadingVerdictSchema>;

/** 누가 판정했나 — 기계 · AI · 교사 */
export const ENGLISH_READING_JUDGES = ["machine", "ai", "teacher"] as const;

export const englishReadingGradeSchema = z.strictObject({
  /** 과제의 **모든** 문항의 판정 — 이번 차수에 안 낸 문항은 앞 차수의 판정을 잇는다 */
  verdicts: z.record(
    z.string(),
    z.strictObject({
      verdict: englishReadingVerdictSchema,
      by: z.enum(ENGLISH_READING_JUDGES),
    }),
  ),
  correct: z.number().int().min(0),
  pending: z.number().int().min(0),
  total: z.number().int().min(1),
  /** 맞은 수 / 전체 문항 × 100 (반올림). 판정 대기는 아직 맞은 것으로 세지 않는다 */
  score: z.number().int().min(0).max(100),
  /** 판정 대기가 남아 점수가 오를 수 있다 */
  provisional: z.boolean(),
});
export type EnglishReadingGrade = z.infer<typeof englishReadingGradeSchema>;

// ─────────────────────────────────────────────
// 과제 만들기(교사)
// ─────────────────────────────────────────────

export const ENGLISH_READING_CLASSES_MAX = 30;
export const ENGLISH_READING_STUDENTS_MAX = 300;
/** 시작부터 마감까지의 상한(일) — 표의 CHECK 와 같은 수다(`prisma/migrations/20261224033000_english_reading_task/migration.sql`) */
export const ENGLISH_READING_PERIOD_DAYS_MAX = 366;

export const englishReadingTaskCreateSchema = z
  .strictObject({
    /** 멱등 열쇠 — 화면이 만들기 창마다 하나 */
    requestId: uuidSchema,
    title: z.string().trim().min(1).max(160),
    /** 담을 세트 — 차례가 푸는 차례다 */
    setIds: z.array(uuidSchema).max(ENGLISH_READING_SETS_MAX).default([]),
    /** 담을 은행 문항 — 세트 뒤에 고른 차례로 낸다. 같은 지문의 문항은 한 지문으로 모인다 */
    items: z
      .array(englishItemRefSchema)
      .max(ENGLISH_PICKED_ITEMS_MAX)
      .default([]),
    classIds: z.array(uuidSchema).max(ENGLISH_READING_CLASSES_MAX).default([]),
    studentIds: z
      .array(uuidSchema)
      .max(ENGLISH_READING_STUDENTS_MAX)
      .default([]),
    startDate: isoDateSchema,
    endDate: isoDateSchema.nullable(),
    rules: englishReadingRulesSchema.default(ENGLISH_READING_DEFAULT_RULES),
  })
  .superRefine((input, ctx) => {
    if (!input.setIds.length && !input.items.length)
      ctx.addIssue({
        code: "custom",
        path: ["setIds"],
        message: "낼 문제 세트나 은행 문항을 고르세요.",
      });
    if (input.items.some(({ store }) => store !== "reading_unit"))
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "지문 과제에는 지문 은행의 문항만 담을 수 있습니다.",
      });
    if (
      new Set(input.items.map(({ setId, itemId }) => `${setId}/${itemId}`))
        .size !== input.items.length
    )
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "같은 문항이 두 번 들어 있습니다.",
      });
    if (
      new Set(input.items.map(({ setId }) => setId)).size >
      ENGLISH_READING_UNITS_MAX
    )
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: `은행 지문은 한 과제에 ${ENGLISH_READING_UNITS_MAX}개까지 담습니다.`,
      });
    if (input.items.length && input.rules.answerOnly)
      ctx.addIssue({
        code: "custom",
        path: ["rules", "answerOnly"],
        message:
          "은행 문항은 아직 종이로 뽑을 수 없어 «답만 넣기»로 낼 수 없습니다.",
      });
    if (new Set(input.setIds).size !== input.setIds.length)
      ctx.addIssue({
        code: "custom",
        path: ["setIds"],
        message: "같은 세트를 두 번 담을 수 없습니다.",
      });
    if (!input.classIds.length && !input.studentIds.length)
      ctx.addIssue({
        code: "custom",
        path: ["classIds"],
        message: "받을 반이나 학생을 고르세요.",
      });
    // 마감이 없으면 «마감 뒤»가 오지 않는다 — 정답이 영영 열리지 않는 과제를 받지 않는다
    if (input.endDate === null && input.rules.release === "afterDue")
      ctx.addIssue({
        code: "custom",
        path: ["rules", "release"],
        message:
          "마감이 없는 과제는 정답을 «마감 뒤»에 열 수 없습니다. 마감을 정하거나 공개 시점을 바꾸세요.",
      });
    if (input.endDate !== null && input.endDate < input.startDate)
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "마감이 시작보다 앞섭니다.",
      });
    if (
      input.endDate !== null &&
      Date.parse(input.endDate) - Date.parse(input.startDate) >
        ENGLISH_READING_PERIOD_DAYS_MAX * 86_400_000
    )
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: `시작부터 마감까지는 ${ENGLISH_READING_PERIOD_DAYS_MAX}일을 넘을 수 없습니다.`,
      });
  });
export type EnglishReadingTaskCreate = z.infer<
  typeof englishReadingTaskCreateSchema
>;
export type EnglishReadingTaskCreateInput = z.input<
  typeof englishReadingTaskCreateSchema
>;

// ─────────────────────────────────────────────
// 판정 확정 · 고치기(교사)
// ─────────────────────────────────────────────

/**
 * 한 학생의 판정을 적는다 — 판정 대기를 가리거나 기계의 판정을 고친다.
 * `attempt` 는 보고 고른 차수(가장 최근 제출 차수)의 번호, `revision` 은 그 차수의 판 번호다. 판 번호는 차수마다 따로 오르므로
 * 둘 다 맞아야 적는다 — 읽은 뒤 학생이 다시 제출했으면 판 번호가 우연히 같아도 409.
 *
 * `suggestions` 는 AI 제안을 보고 가린 문항이다(없어도 된다) — 문항마다 그 제안이 붙은 차수와, 제안을 고친 까닭(없어도 된다).
 * 받아들였는지 고쳤는지는 적지 않는다. 판정을 제안과 견주면 나온다.
 */
export const englishReadingJudgeSchema = z
  .strictObject({
    attempt: z.number().int().min(1),
    revision: z.number().int().min(1),
    verdicts: z
      .record(englishReadingQuestionIdSchema, z.enum(["correct", "wrong"]))
      .refine(
        (verdicts) => {
          const count = Object.keys(verdicts).length;
          return count >= 1 && count <= 300;
        },
        { message: "판정할 문항을 고르세요." },
      ),
    suggestions: z
      .record(
        englishReadingQuestionIdSchema,
        z.strictObject({
          attempt: z.number().int().min(1),
          reason: z.string().trim().max(200).optional(),
        }),
      )
      .optional(),
  })
  .refine(
    ({ verdicts, suggestions = {} }) =>
      Object.keys(suggestions).every((id) => id in verdicts),
    { path: ["suggestions"], message: "판정한 문항의 제안만 처분합니다." },
  );
export type EnglishReadingJudge = z.infer<typeof englishReadingJudgeSchema>;

// ─────────────────────────────────────────────
// 응시 횟수 더 열기(교사)
// ─────────────────────────────────────────────

/** 한 학생에게 더 열 수 있는 횟수 — 통틀어, 그리고 한 번에. 앞의 것은 표의 CHECK(`extra_attempts` 0 ~ 20)와 같은 수다 */
export const ENGLISH_READING_EXTRA_ATTEMPTS_MAX = 20;
export const ENGLISH_READING_GRANT_MAX = 5;

/**
 * 한 학생에게 응시 횟수를 `count` 번 더 연다. `from` 은 교사가 보고 있던 «지금까지 더 연 횟수»(학생 기록의 `extraAttempts`)다 —
 * 그 값일 때만 더한다. 응답을 잃고 다시 보낸 요청이 두 번 더해지지 않게. 통틀어 상한을 넘는 요청은 깎아 받지 않고 거절한다(서비스).
 */
export const englishReadingGrantSchema = z.strictObject({
  from: z.number().int().min(0),
  count: z.number().int().min(1).max(ENGLISH_READING_GRANT_MAX),
});
export type EnglishReadingGrant = z.infer<typeof englishReadingGrantSchema>;
