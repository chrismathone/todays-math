/**
 * 듣기평가 연습(D-166) — 학생 · 교사 연습 API 의 요청 계약. 주인은 `listen-feature` 갈래.
 *
 * 세트 · 문항 · 문장의 꼴은 `listeningPractice.contract.ts`(listen-core)의 것을 그대로 쓴다 — 여기서 다시 적지 않는다.
 * 학생 API: `/api/english/learn/listening/practice/**` · 교사 API: `/api/english/listening/practice/**`
 * (🔴 `/api/learn/**` 는 영어 울타리 밖이라 영어 모듈을 부를 수 없다 — `englishFence.test.ts` 의 금지 뿌리).
 */
import { z } from "zod";
import {
  listeningPracticeGradeSchema,
  listeningPracticeSetKindSchema,
  type ListeningPracticeGrade,
} from "./listeningPractice.contract";
import { listeningQuestionTypeSchema } from "./englishListeningMetadata.contract";
import {
  practiceFlowStepsSchema,
  practiceHomeworkModeSchema,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "./listeningPracticeSteps.contract";

/**
 * 연습 id(uuid)의 한 꼴 — 소문자(세트 저장소 2차 검토 2S1). uuid 검사는 대문자도 지나고 SQL `::uuid` 는 대소문자를 가리지 않지만,
 * 판정은 DB 가 돌려준 소문자 값과 글자로 견준다(대문자 setId 로 실전 중 «지금 문항의 그림만»이 풀렸다 — 1차 B1). 그래서 들어오는
 * uuid 는 이 계약의 `practiceUuidSchema` 한 곳에서 소문자가 된다 — 학생 · 교사 JSON API 의 본문 · 질의 · 경로, 매체 길의 경로(`mediaHttp.ts`)
 * 와 그 판정(`media.ts`)이 모두 이 함수를 쓴다.
 */
export const practiceId = (value: string) => value.toLowerCase();
export const practiceUuidSchema = z.uuid().transform(practiceId);

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const practiceDateSchema = z
  .string()
  .regex(DATE)
  .refine(
    (v) =>
      !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) &&
      new Date(`${v}T00:00:00Z`).toISOString().startsWith(v),
    "날짜를 확인해 주세요.",
  );
export const practiceMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const PRACTICE_DICTATION_SCOPES = ["none", "all", "wrongOnly"] as const;
export const practiceDictationFormSchema = z.enum(["basic", "advanced"]);
/** 네 회차를 다 돌면 — 같은 학년 한 단계 위(기본) · 다음 학년 · 멈춤(`homework.ts` HOMEWORK_AFTER_ROUNDS 와 같은 값) */
export const practiceAfterRoundsSchema = z.enum([
  "nextLevel",
  "nextGrade",
  "stop",
]);

export const practiceHomeworkStartSchema = z
  .discriminatedUnion("mode", [
    z.strictObject({
      mode: z.literal("round"),
      grade: listeningPracticeGradeSchema,
      year: z.union([z.literal(2025), z.literal(2026)]),
      round: z.union([z.literal(1), z.literal(2)]),
    }),
    z.strictObject({
      mode: z.literal("type"),
      type: listeningQuestionTypeSchema.exclude(["unknown"]),
      /**
       * 유형을 둘 이상 고른 과제(원장님 2026-12-23) — `type` 까지 다 든 목록. 🔴 하나만 고르면 이 칸을 쓰지 않는다: 이 칸을 모르는
       * 옛 판은 이 칸이 든 과제를 못 읽는다. 읽을 때는 `homeworkStartTypes` 를 지난다.
       */
      types: z
        .array(listeningQuestionTypeSchema.exclude(["unknown"]))
        .min(2)
        .refine((t) => new Set(t).size === t.length, "유형이 겹칩니다.")
        .optional(),
      grades: z
        .array(listeningPracticeGradeSchema)
        .min(1)
        .max(6)
        .refine((g) => new Set(g).size === g.length, "학년이 겹칩니다."),
    }),
  ])
  .refine(
    (start) =>
      start.mode === "round" ||
      !start.types ||
      start.types.includes(start.type),
    "고른 유형이 서로 맞지 않습니다.",
  );

/**
 * 숙제 설정 — 서일 숙제 설정의 기능(분석 보고서 §4.1)을 교사 Wire A(원장님 2026-12-11)의 칸으로.
 * 요일 · 하루 문항 수 · 기간 · 난이도 · 받아쓰기(없음 · 전부 · 틀린 것만)와 형(교사가 정한다) · 합격선 · 미달이면 다시 ·
 * 네 회차를 다 돌면. 쉬는 날 달력은 없다(요일과 기간으로만).
 */
/**
 * 다시 듣기 넘어가기(원장님 2026-12-11) — 시험(숙제)을 만들 때 고르는 옵션. `manual` = 한 문장 끝나면 멈춤 · [다시 재생] ·
 * [다음] · `auto` = 0.8초 쉬고 다음 문장, 끝까지. 안 주면 서버가 시험 종류의 기본값(전국 영어듣기능력평가 = `manual` ·
 * `src/lib/english/listening/practice/playback.ts`)을 채워 **저장**한다.
 */
export const PRACTICE_RELISTEN_ADVANCES = ["manual", "auto"] as const;
export const practiceRelistenAdvanceSchema = z.enum(PRACTICE_RELISTEN_ADVANCES);
export type PracticeRelistenAdvance = z.infer<
  typeof practiceRelistenAdvanceSchema
>;

export const listeningPracticeHomeworkSettingsSchema = z
  .strictObject({
    start: practiceHomeworkStartSchema,
    /** 실제(original) · 하 · 중 · 상 */
    kind: listeningPracticeSetKindSchema,
    /** ISO 요일 1(월) ~ 7(일) */
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .min(1)
      .max(7)
      .refine((w) => new Set(w).size === w.length, "요일이 겹칩니다."),
    itemsPerDay: z.number().int().min(1).max(20),
    startDate: practiceDateSchema,
    endDate: practiceDateSchema,
    dictationScope: z.enum(PRACTICE_DICTATION_SCOPES),
    /** 기본형(핵심어 빈칸) · 심화형(문장 전체) — 숙제는 교사가 정한다(학생이 고르지 않는다) */
    dictationForm: practiceDictationFormSchema.default("basic"),
    passMark: z.number().int().min(50).max(100).default(70),
    /** 합격선 미달이면 그 문항 받아쓰기를 다시(Wire A 의 기본은 켬) · 끄면 «미달»로 넘긴다 */
    retryBelowPass: z.boolean().default(true),
    afterRounds: practiceAfterRoundsSchema.default("nextLevel"),
    /** 다시 듣기 넘어가기 — 안 주면 종류 기본값을 서버가 채워 저장(옛 숙제는 읽을 때 기본값) */
    relistenAdvance: practiceRelistenAdvanceSchema.optional(),
  })
  .refine((s) => s.startDate <= s.endDate, {
    path: ["endDate"],
    message: "끝날이 시작날보다 앞입니다.",
  })
  .refine(
    (s) =>
      (Date.parse(`${s.endDate}T00:00:00Z`) -
        Date.parse(`${s.startDate}T00:00:00Z`)) /
        86_400_000 <=
      366,
    { path: ["endDate"], message: "기간은 1년을 넘을 수 없습니다." },
  );
export type ListeningPracticeHomeworkSettings = z.infer<
  typeof listeningPracticeHomeworkSettingsSchema
>;

/**
 * 과제 틀의 설정(원장님 2026-12-22) — 과제 설정에서 대상과 기간을 뺀 것. 받아쓰기 범위 · 형 · 다시 듣기 넘어가기는 단계 구성이 정하므로
 * 여기 없다. 요일은 비워 둘 수 있다(낼 때 고른다). 범위도 비워 둘 수 있다(`start: null` — 단계와 하루 문항 수만 담은 틀. 이때
 * `kind` · `afterRounds` 는 쓰지 않는다). 직접 고른 문항은 틀에 담지 않는다(원장님 2026-12-22).
 */
export const practiceTemplateSettingsSchema = z.strictObject({
  start: practiceHomeworkStartSchema.nullable(),
  kind: listeningPracticeSetKindSchema,
  itemsPerDay: z.number().int().min(1).max(20),
  weekdays: z
    .array(z.number().int().min(1).max(7))
    .max(7)
    .refine((w) => new Set(w).size === w.length, "요일이 겹칩니다."),
  afterRounds: practiceAfterRoundsSchema,
  /** 받아쓰기의 합격선 — 받아쓰기 칸이 여럿이어도 과제에 하나다(검사표 · 리포트의 합격률이 하나라서) */
  passMark: z.number().int().min(50).max(100),
});
export type PracticeTemplateSettings = z.infer<
  typeof practiceTemplateSettingsSchema
>;
export const PRACTICE_TEMPLATE_NAME_MAX = 40;
const templateBody = {
  name: z.string().trim().min(1).max(PRACTICE_TEMPLATE_NAME_MAX),
  settings: practiceTemplateSettingsSchema,
  steps: practiceFlowStepsSchema,
  /** 푸는 방식 — 안 주면 새 틀은 한 문항씩 · 고치기는 적혀 있던 그대로. 🔴 `settings` 안에 넣지 않는다(이 칸을 모르는 판이 그 틀을 읽다 깨진다) */
  mode: practiceHomeworkModeSchema.optional(),
};
/** 틀 저장 — `requestId` 는 저장 한 번에 하나(같은 열쇠로 다시 보내면 처음 만든 틀) */
export const practiceTemplateCreateSchema = z.strictObject({
  requestId: practiceUuidSchema,
  ...templateBody,
});
/** 틀 고치기 — 판 번호가 어긋나면 409 `CONFLICT`(다른 사람이 먼저 고쳤다). 이미 낸 과제는 바뀌지 않는다 */
export const practiceTemplateUpdateSchema = z.strictObject({
  revision: z.number().int().min(1),
  ...templateBody,
});
export type PracticeTemplateCreate = z.infer<
  typeof practiceTemplateCreateSchema
>;
export type PracticeTemplateUpdate = z.infer<
  typeof practiceTemplateUpdateSchema
>;
/** 저장한 틀 하나 — `GET templates` 의 한 줄 · 만들기 · 고치기의 응답 */
export interface PracticeTemplate {
  templateId: string;
  revision: number;
  name: string;
  settings: PracticeTemplateSettings;
  steps: PracticeFlowSteps;
  mode: PracticeHomeworkMode;
  updatedAt: string;
  /** 내가 만든 틀인가 — 지점 관리자는 지점의 다른 선생님 틀도 본다 */
  mine: boolean;
}

export const practiceRevisionSchema = z.strictObject({
  revision: z.number().int().min(1),
});

export const practiceRunStartSchema = z
  .strictObject({
    setId: practiceUuidSchema,
    itemId: practiceUuidSchema,
    /** 숙제로 푸는 판이면 그 숙제 */
    homeworkId: practiceUuidSchema.optional(),
    /** 숙제의 그날 — 없으면 오늘(학원 날짜). 늦은 숙제는 기한 뒤 7일까지 */
    homeworkDate: practiceDateSchema.optional(),
    /** 혼자 연습의 받아쓰기 형 — 학생이 회차를 시작할 때 한 번 고른다(숙제 판은 교사의 형을 쓰고 이 값은 안 본다) */
    dictationForm: practiceDictationFormSchema.optional(),
    /**
     * «틀린 문항 연습하기» — 이 실전에서 틀린 문항이면 그 틀림을 «첫 번째 틀림»으로 이어받는다. 혼자 연습이면 혼자 본 실전의 번호,
     * «실전처럼» 낸 과제면(`homeworkId` 와 같이) 그 과제 · 그날의 판 번호다.
     */
    fromExamId: practiceUuidSchema.optional(),
  })
  .refine((v) => v.homeworkId !== undefined || v.dictationForm !== undefined, {
    path: ["dictationForm"],
    message: "혼자 연습은 받아쓰기 형을 골라 주세요.",
  })
  .refine((v) => v.homeworkId !== undefined || v.homeworkDate === undefined, {
    path: ["homeworkDate"],
    message: "과제 날짜는 과제 판에만 씁니다.",
  });

const typed = z.string().max(200);
export const practiceRunEventSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("listened") }),
  z.strictObject({
    type: z.literal("answer"),
    choice: z.number().int().min(1).max(5),
  }),
  z.strictObject({
    type: z.literal("heard"),
    sentence: z.number().int().min(0).max(199),
  }),
  z.strictObject({ type: z.literal("translation"), on: z.boolean() }),
  z.strictObject({ type: z.literal("retry") }),
  /** 문제풀이 단계가 있는 과제의 판만 — 틀림 안내 · 다시 듣기 · 정답 해설 칸을 마쳤다 */
  z.strictObject({ type: z.literal("next") }),
  z.strictObject({
    type: z.literal("dictation"),
    form: practiceDictationFormSchema,
    sentences: z
      .array(
        z.strictObject({
          index: z.number().int().min(0).max(199),
          answers: z.array(typed).max(80).optional(),
          skipped: z.boolean().optional(),
        }),
      )
      .max(200)
      .refine(
        (s) => new Set(s.map((x) => x.index)).size === s.length,
        "문장 번호가 겹칩니다.",
      ),
  }),
]);
export type PracticeRunEvent = z.infer<typeof practiceRunEventSchema>;
export const practiceRunCommandSchema = z.strictObject({
  revision: z.number().int().min(1),
  event: practiceRunEventSchema,
});

/**
 * 실전 시작 — 회차 하나(혼자 하는 실전) 또는 «실전처럼» 낸 과제의 하루 몫(그날이 없으면 오늘 · 늦은 과제는 기한 뒤 7일까지).
 * 과제의 하루 몫은 학생마다 판 하나다 — 이미 있으면(끝났어도) 그 판을 돌려준다.
 */
export const practiceExamStartSchema = z.union([
  z.strictObject({ setId: practiceUuidSchema }),
  z.strictObject({
    homeworkId: practiceUuidSchema,
    homeworkDate: practiceDateSchema.optional(),
  }),
]);
/**
 * 화면이 보이던 **걸음**(`current`) — 서버가 시각으로 넘겼으면 409 `MOVED_ON` 과 새 상태. 걸음은 문항 하나 또는
 * 한 담화를 같이 쓰는 묶음(고2 · 고3 19 · 20번 — 한 화면에 물음 둘 · 원장님 2026-12-11)
 */
const examIndex = z.number().int().min(0).max(199);
export const practiceExamEventSchema = z.discriminatedUnion("type", [
  /** 재생을 시작했다 — 걸음마다 한 번(두 번째는 409 `ALREADY_PLAYED`) */
  z.strictObject({ type: z.literal("played"), index: examIndex }),
  z.strictObject({ type: z.literal("audioEnded"), index: examIndex }),
  /** 그 걸음의 한 물음에 답한다 — `itemId` 가 그 걸음의 문항이 아니면 400 `INVALID` */
  z.strictObject({
    type: z.literal("answer"),
    index: examIndex,
    itemId: practiceUuidSchema,
    choice: z.number().int().min(1).max(5),
  }),
  /**
   * 다음 걸음으로 — 걸음의 물음을 다 골랐으면 언제든. 안 골랐으면(검토 2차 F7 · 화면 갈래가 보낼 때):
   *  - 서버는 «마감 − 1초»부터 받는다. 마감 = (음성 끝 알림 또는 서버 시각 «재생 + 담화 길이» 가운데 이른 것) + 10초 —
   *    음성 끝 알림이 늦거나 빠져도 서버 시각으로 열린다. 위 끝은 없다(시각으로 이미 넘어간 걸음의 «다음»은 상태 그대로 200).
   *  - 그 전이면 409 `NOT_YET` — `detail.remainingMs`(열리기까지 남은 ms) · `detail.exam`(새 상태). 화면은 남은 ms 뒤 다시 보낸다.
   *  - 재생이 늦어도 걸음은 «보인 때 + 10초 + 담화 길이 + 10초»에 닫힌다 — 보이고 10초 넘게 재생이 늦으면 답할 10초가 줄고,
   *    20초 넘게 늦으면(버퍼링) 소리가 아직 나는 중에 닫힌다(검토 2차 S11 — 화면은 재생이 늦으면 그 사실을 알린다).
   */
  z.strictObject({ type: z.literal("next"), index: examIndex }),
]);
export const practiceExamCommandSchema = z.strictObject({
  revision: z.number().int().min(1),
  event: practiceExamEventSchema,
});

/** 기간(시작날 ~ 끝날) — 끝날이 시작날보다 앞이 아니고 1년(366일)을 넘지 않는다. 리포트 기간 · 한마디 기간이 같이 쓴다 */
const periodOrder = (q: { from?: string; to?: string }) =>
  !q.from || !q.to || q.from <= q.to;
const periodLength = (q: { from?: string; to?: string }) =>
  !q.from ||
  !q.to ||
  (Date.parse(`${q.to}T00:00:00Z`) - Date.parse(`${q.from}T00:00:00Z`)) /
    86_400_000 <=
    366;

/**
 * 학생 리포트(A4)의 기간 — 둘 다 주거나 둘 다 뺀다(한쪽만은 400 · 검토 S6). 빼면 **지난달**(학원 날짜 — KST 1일 0시가
 * 경계 · 1월이면 전해 12월 · 원장님 2026-12-11 «월 1회 인쇄»). 검사표의 기본(이번 달)과 다르다. `homeworkId` 를 주면 그 숙제만 —
 * 기간 없이 숙제만 주면 그 숙제의 기간(시작날 ~ 끝날 · 검토 2차 S12). 남의 숙제 · 없는 숙제는 404.
 */
export const practiceStudentReportQuerySchema = z
  .strictObject({
    from: practiceDateSchema.optional(),
    to: practiceDateSchema.optional(),
    homeworkId: practiceUuidSchema.optional(),
  })
  .refine((q) => (q.from === undefined) === (q.to === undefined), {
    path: ["to"],
    message: "기간은 시작날과 끝날을 함께 주세요.",
  })
  .refine(periodOrder, {
    path: ["to"],
    message: "끝날이 시작날보다 앞입니다.",
  })
  .refine(periodLength, {
    path: ["to"],
    message: "기간은 1년을 넘을 수 없습니다.",
  });
export type PracticeStudentReportQuery = z.infer<
  typeof practiceStudentReportQuerySchema
>;

/**
 * 선생님 한마디의 안전 상한(원장님 «A4 한마디는 네 줄까지» · 리드 결정 2026-12-11). **화면이 A4 칸 폭으로 네 줄을 막고**
 * (교사 화면 갈래 `noteFit` — 네 줄 ≈ 한국어 304자 · 영어 497자, 지면도 넷째 줄에서 끊는다), **서버는 500자 · 줄바꿈 3 까지만
 * 본다** — 서버는 글꼴로 줄을 재지 않는다. 글자 수는 UTF-16 길이(DB 의 `char_length` 보다 엄하다) · 줄바꿈은 `\r\n` · `\r` · `\n`
 * 을 하나씩 센다. 둘 다 **앞뒤 공백 · 줄바꿈을 걷은 글**로 세고 그 글을 저장한다(가운데 빈 줄은 그대로 — 화면 noteFit 과 같은
 * 셈 · 9차 검토 F17). 넘으면 400.
 */
export const PRACTICE_REPORT_NOTE_MAX = 500;
/** 한마디의 줄바꿈 상한 — 셋이면 넷째 줄까지 */
export const PRACTICE_REPORT_NOTE_MAX_BREAKS = 3;
const lineBreaks = (text: string) => text.match(/\r\n|\r|\n/g)?.length ?? 0;
/**
 * 교사 — 학생 리포트(A4)의 선생님 한마디 저장(`PUT students/{id}/report-note` · 교사 화면 갈래 teacher-ui.md §6.2).
 * 학생 · 기간(`from` ~ `to` — A4 를 연 기간 그대로)마다 한 글. `revision` 은 지금 가진 판 번호 — 처음 쓰면 0, 고치면 받은 판 번호.
 * 어긋나면 409 `CONFLICT`(다른 사람이 먼저 고쳤다 · 이미 있다). 빈 글도 저장한다(지운 것). 응답은 `PracticeReportNoteSaved`.
 */
export const practiceReportNoteSchema = z
  .strictObject({
    from: practiceDateSchema,
    to: practiceDateSchema,
    // 앞뒤 공백 · 줄바꿈을 걷은 글로 세고 그 글을 저장한다(가운데는 그대로) — 화면 noteFit 과 같은 셈(9차 검토 F17)
    note: z
      .string()
      .trim()
      .max(PRACTICE_REPORT_NOTE_MAX)
      .refine(
        (note) => lineBreaks(note) <= PRACTICE_REPORT_NOTE_MAX_BREAKS,
        "한마디는 네 줄까지 씁니다.",
      ),
    revision: z.number().int().min(0),
  })
  .refine(periodOrder, {
    path: ["to"],
    message: "끝날이 시작날보다 앞입니다.",
  })
  .refine(periodLength, {
    path: ["to"],
    message: "기간은 1년을 넘을 수 없습니다.",
  });
export type PracticeReportNoteInput = z.infer<typeof practiceReportNoteSchema>;
/** 한마디 저장의 응답 — 새 판 번호(처음 쓰면 1) · 고친 때(ISO) */
export interface PracticeReportNoteSaved {
  note: string;
  revision: number;
  updatedAt: string;
}
/**
 * A4(`GET students/{id}/report`)의 머리(교사 화면 2차 검토 S1). `branchName` = **학생의 지점 이름**(`Branch.name` — 학생 칸,
 * 비었으면 반의 지점 · 7차 검토 S25: 학부모에게 가는 종이라 다른 지점 학생을 보는 최고관리자도 학생의 지점이 찍힌다). 학생 쪽에
 * 지점이 없으면 보는 교사의 지점 · 그것도 없거나 이름을 모르면 null(화면은 «오늘의 영어»). 반 전체 A4 도 학생마다 이 응답이다.
 */
export interface PracticeReportHead {
  branchName: string | null;
}
/** A4(`GET students/{id}/report`)의 `note` — 그 기간의 한마디(없으면 null) */
export interface PracticeReportNote {
  text: string;
  revision: number;
  updatedAt: string;
}

/**
 * «실전처럼» 낸 과제의 하루 판 — 검사표 · 학생 리포트 · 그날 기록이 같은 꼴로 싣는다. 판을 열지 않은 날은 없다.
 * `score`(100점) · `correct` · `passed`(합격선 이상인가 — 표시만 · 미달이어도 다시 치지 않는다)는 끝난 판만.
 */
export interface PracticeHomeworkExamDay {
  date: string;
  finished: boolean;
  score: number | null;
  correct: number | null;
  total: number;
  passed: boolean | null;
}

/** 첫 답 표지 — 첫 답이 난 판의 종류 · 학원 날짜 · 이 숙제 판보다 앞선 판인가 */
export interface PracticeFirstTryMark {
  correct: boolean;
  kind: "self" | "exam" | "homework";
  date: string;
  earlier: boolean;
}
/**
 * 교사 — 학생 한 명 · 숙제 한 날의 기록(`GET homeworks/{id}/students/{id}/days/{date}` · 교사 화면 갈래 teacher-ui.md §6.1 ·
 * 화면 `source.ts` 의 `DayRecord`). 숙제를 받지 않은 학생 · 범위 밖 숙제 · 숙제 날이 아닌 날(취소한 날부터 포함)은 404.
 *  - `items` 는 그날 계획 차례. 하루가 회차 여럿에 걸칠 수 있어 **문항마다 `setId`** 를 싣는다. 머리의 `setId` 는 첫 문항의 것
 *    (옛 화면과의 호환 — 화면은 문항의 것을 쓴다).
 *  - `firstChoice` · `laterChoices` — 이 숙제 판에서 처음 고른 보기와 그 뒤에 고른 보기(차례대로). 판이 없으면 null · [].
 *  - `correct` — 그 문항의 **첫 답**(혼자 연습 · 실전 · 숙제 가운데 처음 고른 판 — A4 의 그날 `firstTry.correct` 와 같은 값).
 *    첫 답이 이 판이 아니면 `earlier` 에 그 판의 표지(`earlier: true`), 이 판이면 `earlier` 는 null. 아직 답이 없으면 null.
 *  - `answer` — 이 숙제 판이 연 세트 판의 정답(판이 없으면 지금 판). `replays` — 이 판에서 문장을 다시 튼 횟수(판이 없으면 null).
 *  - `mark` — 검사표의 칸(`done` · `partial` · `missed` · 오늘이면 `open` · 앞날이면 null). `lateOn` — 늦게 끝낸 문항이 있으면
 *    그 가운데 가장 늦게 끝낸 학원 날짜.
 *  - `dictation` — 받아쓰기가 있는 숙제에서 그날 받아쓰기를 한 문항이 있을 때만: `wrong` = 그날 끝낸 문항 가운데 **이 숙제 판에서**
 *    처음 고른 답이 틀린 수(받아쓰기 «틀린 문항만»의 대상) · `form` = 첫 받아쓰기 문항의 형 · `firstScore` · `lastScore` = 받아쓰기한
 *    문항의 처음 · 마지막 점수 평균(반올림 — `firstScore` 가 날 점수 · A4 의 그날 `dictationScore`) · `firstPassed` = **날 합격**
 *    (날 점수 ≥ 합격선 — 문항마다가 아니다 · A4 의 그날 `pass === "first"` 와 같은 값 · 기준은 `report.ts` `DICTATION_DAY_PASS_RULE`).
 */
export interface PracticeHomeworkDay {
  homeworkId: string;
  studentId: string;
  date: string;
  mark: "done" | "partial" | "missed" | "open" | null;
  lateOn: string | null;
  setId: string | null;
  /** 직접 만든 듣기의 자료 이름(세트 번호마다) — 회차가 없는 세트다. 그날 하나도 없으면 칸이 없다 */
  titles?: Record<string, string>;
  items: {
    itemId: string;
    setId: string;
    number: number | null;
    type: string | null;
    done: boolean;
    firstChoice: number | null;
    laterChoices: number[];
    correct: boolean | null;
    answer: number | null;
    replays: number | null;
    earlier: PracticeFirstTryMark | null;
  }[];
  dictation: {
    wrong: number;
    form: "basic" | "advanced" | null;
    firstScore: number | null;
    firstPassed: boolean;
    lastScore: number | null;
  } | null;
  /** «실전처럼» 낸 과제만 — 그날의 판(아직 열지 않았으면 null). 한 문항씩 낸 과제에는 칸이 없다 */
  exam?: PracticeHomeworkExamDay | null;
}

/** 학생 달력(원장님 2026-12-23 «미래에 숙제가 있다는 사실, 과거에 내가 뭐했다는 사실») */
export const practiceCalendarQuerySchema = z.strictObject({
  month: practiceMonthSchema,
});
/** `upcoming` 앞으로 · `open` 오늘 아직 · `partial` 하다 말았다 · `missed` 안 했다 · `late` 늦게 다 했다 · `done` 제날 다 했다 */
export type PracticeCalendarState =
  "upcoming" | "open" | "partial" | "missed" | "late" | "done";
/** 과제 하나의 하루 — 문항 번호 · 정답은 싣지 않는다(앞날 몫을 미리 알리지 않는다) */
export interface PracticeCalendarEntry {
  homeworkId: string;
  mode: PracticeHomeworkMode;
  /** 그날 첫 문항의 자료 이름표 */
  grade: string | null;
  year: number | null;
  round: number | null;
  kind: string | null;
  title?: string;
  /** 그날 자료가 여럿이면 첫 자료 말고 몇 */
  moreSets: number;
  planned: number;
  done: number;
  /** 끝낸 문항 가운데 한 번에 맞힌 수 — 끝낸 것이 없으면 null */
  firstTryCorrect: number | null;
  /** «실전처럼» 낸 과제의 끝낸 판 점수 */
  score: number | null;
  state: PracticeCalendarState;
  /** 지금 풀 수 있다 — 오늘 몫 · 받는 기한 안의 지난 몫 */
  canDo: boolean;
}
export interface PracticeCalendarDay {
  date: string;
  homeworks: PracticeCalendarEntry[];
}
export interface PracticeStudentCalendar {
  month: string;
  today: string;
  /** 과제가 있는 날만 · 날짜 차례 */
  days: PracticeCalendarDay[];
  /** 내일부터 가까운 과제 날 셋 — 보고 있는 달과 상관없다 */
  upcoming: PracticeCalendarDay[];
}

/** 학생 회차 기록(학생 Hi-fi 대표 숫자 «한 번에 맞힌 수 / 문항 수 · 받아쓰기 평균») — `setId` 를 주면 그 회차만 */
export const practiceRecordsQuerySchema = z.strictObject({
  setId: practiceUuidSchema.optional(),
});
export type PracticeRecordsQuery = z.infer<typeof practiceRecordsQuerySchema>;

/**
 * 학생 회차 기록의 응답 — 학생이 판을 하나라도 연 회차마다 한 줄(회차 차례: 학년 · 해 · 회 · 난이도 이름).
 * «한 번에 맞힘»은 그 문항을 **처음 푼 판**(혼자 연습 · 실전 · 숙제 어느 것이든)의 처음 고른 답으로 센다(원장님
 * 2026-12-11) — 교사 회차 리포트 · 검사표 · A4 와 한 셈. 받아쓰기 평균은 문항마다 마지막으로 끝낸 판의 점수.
 */
/**
 * 학생 «내 학습» 영역별 분석(원장님 2026-12-23 «내 영역별로 어떻게 되어 있고 잘했네 못했네를 메타데이터별로») — 끝낸 문항의 결과를
 * 영어 문항 표(`english_item`)의 메타데이터에 묶어 센 것. «한 번에 맞힘»은 회차 기록과 같은 원천(첫 실행의 첫 답).
 */
export interface PracticeAnalysisRow {
  key: string;
  label: string;
  /** 끝낸 문항 수 */
  done: number;
  firstTry: number;
  /** 한 번에 맞힌 비율(0 ~ 100) — 끝낸 것이 없으면 null */
  rate: number | null;
  /** 그 문항들의 처음 받아쓰기 점수 평균 — 받아쓰기가 없으면 null */
  dictation: number | null;
}
export interface PracticeAnalysisGroup {
  axis: string;
  title: string;
  /** 한 문항이 여러 줄에 들 수 있는가(까다로운 점 · 말의 쓰임) */
  multi: boolean;
  rows: PracticeAnalysisRow[];
}
export interface PracticeAnalysisPick extends PracticeAnalysisRow {
  axis: string;
  axisTitle: string;
}
export interface PracticeStudentAnalysis {
  done: number;
  firstTry: number;
  rate: number | null;
  dictation: number | null;
  studyMs: number;
  /** 메타데이터를 못 찾은 끝낸 문항(분석에서 빠짐) */
  unknown: number;
  /** 강점 · 연습할 것에 드는 최소 문항 수 */
  minCount: number;
  strengths: PracticeAnalysisPick[];
  weaknesses: PracticeAnalysisPick[];
  groups: PracticeAnalysisGroup[];
  /** 회차 기록 — 마지막으로 푼 때가 늦은 차례(한 줄씩 — 회차가 쌓여도 길어지지 않게 화면이 앞 몇 줄만 펼친다) */
  rounds: PracticeAnalysisRound[];
}
export interface PracticeAnalysisRound {
  setId: string;
  grade: string;
  year: number;
  round: number;
  kind: string;
  total: number;
  done: number;
  firstTry: number;
  dictation: number | null;
  /** 이 회차를 마지막으로 연 때 */
  lastAt: string;
}

export interface PracticeStudentRecords {
  rounds: {
    setId: string;
    grade: string;
    year: number;
    round: number;
    kind: string;
    total: number;
    /** 끝낸 문항 */
    done: number;
    firstTryCorrect: number;
    dictationAverage: number | null;
    /** 다시 듣기에서 문장을 튼 횟수의 합 */
    sentencePlays: number;
    /** 이어 할 번호 — `PracticeSetOutline.resumeNumber` 와 같은 값 */
    resumeNumber: number | null;
    /**
     * 문항 칸(학생 화면 검토 F8 — 회차 끝이 서버 숫자만 쓰게) · 번호 차례. 위의 `done` · `firstTryCorrect` 와 같은 원천이다.
     * `firstTryCorrect` = 그 문항의 첫 답(아직 답이 없으면 null). 나머지는 그 문항을 **마지막으로 끝낸 판**(끝낸 판이 없으면
     * 마지막 판)의 것 — `dictationFirstScore` · `dictationFirstPassed` = 그 판의 처음 받아쓰기 점수 · 합격(받아쓰기가 없던 판이면
     * null) · `sentencePlays` = 그 판에서 문장을 다시 튼 수 · `elapsedMs` = 그 판에 걸린 시간(끝나지 않았으면 null).
     */
    items: {
      itemId: string;
      number: number;
      type: string;
      done: boolean;
      firstTryCorrect: boolean | null;
      dictationFirstScore: number | null;
      dictationFirstPassed: boolean | null;
      sentencePlays: number;
      elapsedMs: number | null;
    }[];
    byType: Record<
      string,
      { total: number; done: number; firstTryCorrect: number }
    >;
  }[];
}

/**
 * 학생 — 회차 하나의 문항 차례(`GET sets/{setId}` · 학생 화면 갈래 2026-12-11). 정답 · 대본 · 발문은 싣지 않는다.
 * `steps` 는 실전의 걸음(한 담화 두 물음 — 고2 · 고3 19 · 20 — 은 한 걸음에 둘). 없는 회차(열리지 않은 세트)는 404.
 */
export interface PracticeSetOutline {
  setId: string;
  grade: string;
  year: number;
  round: number;
  kind: string;
  items: { itemId: string; number: number; type: string }[];
  steps: { itemIds: string[] }[];
  /**
   * 이어 할 번호(학생 화면 갈래 2026-12-11) — 이 회차의 **혼자 연습**에서 이번 회독에 아직 안 끝낸 가장 앞 번호. 회독 = 문항마다
   * 끝낸 혼자 연습 판의 수가 가장 적은 몫. **이어 할 것이 없으면 null**(학생 화면 2차 검토 §2-3) — 이번 회독에 끝낸 문항이 0
   * 이다(안 한 회차 · 연 판만 있는 회차 · 한 회독을 막 끝낸 회차). null 이면 «열기»(첫 번호부터) · 아니면 «이어 하기». 첫 번호가
   * 아니어도 «이어 하기»일 수 있다(둘째 회독에 뒤 번호만 끝냈으면 첫 번호). 그 번호로 판을 열면
   * 열린 판이 있으면 그 판이 이어지고, 없으면 새 판이다. 혼자 연습 판만 센다 — 실전에서 이은 «틀린 문항 연습하기» 판은
   * 혼자 연습이라 센다 · **숙제 판 · 실전 자체는 세지 않는다**.
   */
  resumeNumber: number | null;
}

/** 학생 — 나(`GET me`). `grade` = 학생 표의 학교급 · 학년을 연습 학년으로(중1 ~ 고3 밖이거나 비었으면 null) */
export interface PracticeMe {
  grade: ListeningPracticeGrade | null;
}
