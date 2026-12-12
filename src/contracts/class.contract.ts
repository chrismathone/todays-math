/**
 * 반/학생/진도 계약 — FEAT-4.
 *
 * 대응 API 경로:
 *   POST   /api/classes              — 반 생성 (진도 계획을 같이 받을 수 있다 — D-129, `progressPlan`)
 *   GET    /api/classes              — 반 목록 조회 (소유 범위, 페이지네이션 · 관리자면 담당 + 내 반 맨 위 — D-132)
 *   GET    /api/classes/{id}         — 반 단건 조회
 *   PATCH  /api/classes/{id}         — 반 수정
 *   DELETE /api/classes/{id}         — 반 삭제
 *   POST   /api/students             — 학생 등록 (이름만 — 최소 수집 원칙)
 *   GET    /api/students             — 학생 목록 조회 (classId 쿼리 필수)
 *   PATCH  /api/students/{id}        — 학생 수정 (이름/개별 진도 사용 여부)
 *   DELETE /api/students/{id}        — 학생 삭제
 *   POST   /api/progress             — 진도 기록 (반 전체 또는 개별 학생)
 *   GET    /api/progress             — 현재 진도 조회 (classId[, studentId] 쿼리)
 *   POST   /api/progress/advance     — "다음 소단원 1클릭 진행" (D-19, order_index 기준)
 *
 * ⚠️ PROGRESS는 04-database-design.md §2.6 기준 이력 누적(append-only) 엔티티다.
 *    02-trd.md §8.1의 "PATCH /api/progress/{id}" 예시는 일반 RESTful 규칙의 예시일 뿐이며,
 *    실제 데이터 모델(이력 누적)과 맞지 않아 이 계약에서는 채택하지 않는다 — 진도 갱신은
 *    항상 새 PROGRESS 행을 추가하는 POST로 표현한다(수정/삭제 엔드포인트 없음).
 *
 * 참조: docs/planning/04-database-design.md §2.6 (CLASS/STUDENT/PROGRESS)
 *       docs/planning/03-user-flow.md §5 (진도 갱신 플로우), §7 (S-02, S-07)
 */
import { z } from "zod";

import {
  dataResponseSchema,
  DEFAULT_DIFFICULTY_RATIO,
  difficultyRatioSchema,
  isoDateSchema,
  isoDateTimeSchema,
  listResponseSchema,
  paginationParamsSchema,
  uuidSchema,
} from "./common.contract";
import { progressPlanWriteRequestSchema } from "./dailyAutoTest.contract";

// ─────────────────────────────────────────────
// 반 (CLASS)
// ─────────────────────────────────────────────

// Class.name VarChar(100)
const classNameSchema = z
  .string()
  .min(1, { error: "반 이름을 입력해주세요." })
  .max(100, { error: "반 이름은 100자를 초과할 수 없습니다." });

// Class.grade VarChar(10)
const classGradeSchema = z
  .string()
  .min(1, { error: "학년을 입력해주세요." })
  .max(10, { error: "학년은 10자를 초과할 수 없습니다." });

// Class.defaultProblemCount — 업무상 합리적 상한(문서에 명시된 상한 없음, 시험지 1회 문항 수 기준).
const defaultProblemCountSchema = z
  .number()
  .int()
  .min(1, { error: "기본 문항 수는 1개 이상이어야 합니다." })
  .max(30, { error: "기본 문항 수는 30개를 초과할 수 없습니다." });

export const classCreateRequestSchema = z.strictObject({
  name: classNameSchema,
  grade: classGradeSchema,
  defaultProblemCount: defaultProblemCountSchema.default(8),
  difficultyRatio: difficultyRatioSchema.default(DEFAULT_DIFFICULTY_RATIO),
  /**
   * 반 계획을 같이 넣는다(원장님 답 「반 만들 때 같이, 이후에 따로 관리도 가능」 — D-129).
   * 없으면 지금처럼 반만 만든다. 이 칸이 계약을 어기면 **422 이고 반도 안 만든다**
   * (반 칸이 틀리면 지금처럼 400). 따로 관리하는 길은 `/api/classes/{id}/progress-plan`.
   * ⚠️ 응답은 지금 반 모양 그대로다 — 계획은 그 경로의 GET 으로 읽는다.
   */
  progressPlan: progressPlanWriteRequestSchema.optional(),
});
export type ClassCreateRequest = z.infer<typeof classCreateRequestSchema>;

export const classUpdateRequestSchema = z
  .strictObject({
    name: classNameSchema.optional(),
    grade: classGradeSchema.optional(),
    defaultProblemCount: defaultProblemCountSchema.optional(),
    difficultyRatio: difficultyRatioSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    error: "수정할 값이 없습니다.",
  });
export type ClassUpdateRequest = z.infer<typeof classUpdateRequestSchema>;

/**
 * **담당** — 이 반이 누구의 반인가 (D-132 · 05 §8.11, 2026-09-16).
 *
 * D-130 으로 관리자는 모든 계정의 반을 본다. 그래서 반 이름을 내보내는 응답에 담당을 싣는다 —
 * 반 목록(`owner`) · 시험지 단건(`classOwner`) · 오늘의 개념 판 행(`owner`) · 작업실 개요 반(`owner`).
 *
 * 🔴 **관리자에게만 싣는다.** 관리자가 아니면 칸 자체가 없다(값이 비는 것이 아니라 **키가 없다**) —
 *    응답이 넓히기 전과 글자 그대로 같고, 화면은 «칸이 있으면 그린다» 하나로 가른다(화면이
 *    `isAdmin` 을 따로 읽지 않는다). 싣는 판정은 `src/lib/class/classOwner.ts` 한 곳.
 */
export const classOwnerSchema = z.strictObject({
  /** 계정 이름 `User.name` — 로그인 아이디(이메일)가 아니다(D-132 ⑵) */
  name: z.string(),
  /** 보는 사람의 반인가 — 화면은 이름 대신 «내 반»(D-132 ⑹) */
  mine: z.boolean(),
});
export type ClassOwner = z.infer<typeof classOwnerSchema>;

const classSchema = z.strictObject({
  id: uuidSchema,
  userId: uuidSchema,
  name: classNameSchema,
  grade: classGradeSchema,
  defaultProblemCount: defaultProblemCountSchema,
  difficultyRatio: difficultyRatioSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  /** 담당 — 관리자에게만(`classOwnerSchema`). 목록은 이 칸이 있으면 **내 반이 맨 위**다 */
  owner: classOwnerSchema.optional(),
  /** 반 단건 조회에서만 보낸다. 목록에 없다는 사실만으로 종강을 판단하지 않는다. */
  operational: z.boolean().optional(),
});
export type ClassEntity = z.infer<typeof classSchema>;

export const classResponseSchema = dataResponseSchema(classSchema);
export const classListResponseSchema = listResponseSchema(classSchema);

// ─────────────────────────────────────────────
// 학생 (STUDENT) — 이름만 수집 (최소 수집 원칙, 02-trd.md §3.3)
// ─────────────────────────────────────────────

// Student.name VarChar(50)
const studentNameSchema = z
  .string()
  .min(1, { error: "학생 이름을 입력해주세요." })
  .max(50, { error: "학생 이름은 50자를 초과할 수 없습니다." });

export const studentCreateRequestSchema = z.strictObject({
  classId: uuidSchema,
  name: studentNameSchema,
});
export type StudentCreateRequest = z.infer<typeof studentCreateRequestSchema>;

export const studentUpdateRequestSchema = z
  .strictObject({
    name: studentNameSchema.optional(),
    useIndividualProgress: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    error: "수정할 값이 없습니다.",
  });
export type StudentUpdateRequest = z.infer<typeof studentUpdateRequestSchema>;

const studentSchema = z.strictObject({
  id: uuidSchema,
  classId: uuidSchema,
  name: studentNameSchema,
  useIndividualProgress: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type StudentEntity = z.infer<typeof studentSchema>;

export const studentResponseSchema = dataResponseSchema(studentSchema);
export const studentListResponseSchema = listResponseSchema(studentSchema);

export const studentListQuerySchema = z.strictObject({
  classId: uuidSchema,
  page: paginationParamsSchema.shape.page,
  pageSize: paginationParamsSchema.shape.pageSize,
});
export type StudentListQuery = z.infer<typeof studentListQuerySchema>;

// ─────────────────────────────────────────────
// 진도 (PROGRESS) — D-21 이력 누적 + 반/개별 이중 구조
// ─────────────────────────────────────────────

export const progressRecordRequestSchema = z.strictObject({
  classId: uuidSchema,
  /** 미지정 시 반 전체 진도. 값이 있으면 해당 학생 개별 진도(반 진도보다 우선). */
  studentId: uuidSchema.optional(),
  unitId: uuidSchema,
  /** 미지정 시 서버가 오늘 날짜로 기록. */
  recordedAt: isoDateSchema.optional(),
});
export type ProgressRecordRequest = z.infer<typeof progressRecordRequestSchema>;

/** "다음 소단원 1클릭 진행" — 서버가 현재 진도 unit의 orderIndex+1을 찾아 자동 기록(D-19). */
export const progressAdvanceRequestSchema = z.strictObject({
  classId: uuidSchema,
  studentId: uuidSchema.optional(),
});
export type ProgressAdvanceRequest = z.infer<
  typeof progressAdvanceRequestSchema
>;

export const progressQuerySchema = z.strictObject({
  classId: uuidSchema,
  studentId: uuidSchema.optional(),
});
export type ProgressQuery = z.infer<typeof progressQuerySchema>;

const progressSchema = z.strictObject({
  id: uuidSchema,
  classId: uuidSchema,
  studentId: uuidSchema.nullable(),
  unitId: uuidSchema,
  recordedAt: isoDateSchema,
  createdAt: isoDateTimeSchema,
});
export type ProgressEntity = z.infer<typeof progressSchema>;

/** GET returns 204 (no body) for an owned class without progress; populated GET and POST use this schema. */
export const progressResponseSchema = dataResponseSchema(progressSchema);

/**
 * 반 진도가 **없을 때** 어디서부터 보여 줄지 제안한다 (2026-08-25).
 *
 * 🔴 **제안은 진도가 아니다.** 아무것도 저장되지 않는다 — 원장님이 「이 차시로 진도
 *    기록」을 눌러야 반 진도가 된다. 응답 이름을 `progress` 로 짓지 않은 이유다.
 *    `agree`/`students` 는 화면이 **근거를 같이 보여 주라고** 있다(「10명 중 6명」).
 */
const progressSuggestSchema = z.strictObject({
  unitId: uuidSchema.nullable(),
  agree: z.number().int().min(0),
  students: z.number().int().min(0),
});
export type ProgressSuggestion = z.infer<typeof progressSuggestSchema>;

export const progressSuggestResponseSchema = dataResponseSchema(
  progressSuggestSchema,
);
