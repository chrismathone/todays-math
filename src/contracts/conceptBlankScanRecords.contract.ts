import { z } from "zod";
import {
  SCAN_READ_MARKS,
  SCAN_REVIEW_CAUSE_CODES,
  scanGradeLabelSchema,
  scanSubmissionStateSchema,
} from "./conceptBlankScan.contract";

/**
 * 채점 기록 — 교사가 학생별 · 지면별로 사진 채점 제출을 모아 본다(원장님 2026-12-04 «학생별 채점 데이터를 전부 db화 시켜서
 * 수집» · «업로드된 사진 데이터 및 첨삭 사진 데이터도 한번에 볼 수 있도록»). 리드 · Codex 합의
 * `docs/planning/tracks/reports/cb-scan-records-consult-codex-20261204.md` (W1).
 *
 * `GET /api/concept-blank/scan/submissions` — 교사 전용. 목록에는 사진 주소 · 판독 원문 · 첨삭 글 · 손글씨 이름 · 버킷 키가 없다.
 * `full` 제출의 쪽 · 판정 · 첨삭은 기존 `GET /api/concept-blank/scan/submissions/{id}` 로 읽고, 사진은 보이는 쪽만 기존 60초 서명 주소로 받는다.
 * 총점 · 종합 점수는 만들지 않는다(23 · 26 §13) — 개수는 목표 수다.
 */

const uuid = z.uuid();
/** KST 날짜. 기간은 [from 00:00 KST, to 다음 날 00:00 KST). */
const kstDate = z.iso.date();
export const SCAN_RECORDS_PAGE = { default: 20, max: 50 } as const;
/** 기간 상한 — 한 해 남짓. 더 길면 나눠 묻는다. */
export const SCAN_RECORDS_MAX_DAYS = 400;

const queryBase = {
  classId: uuid.optional(),
  from: kstDate,
  to: kstDate,
  /** 같은 거르기 묶음에서만 유효하다 — 서버가 거르기를 커서에 묶어 다르면 400. */
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SCAN_RECORDS_PAGE.max)
    .default(SCAN_RECORDS_PAGE.default),
};
const withinRange = <T extends { from: string; to: string }>(
  query: T,
  ctx: z.RefinementCtx,
) => {
  const days =
    (Date.parse(`${query.to}T00:00:00Z`) -
      Date.parse(`${query.from}T00:00:00Z`)) /
    86_400_000;
  if (days < 0)
    ctx.addIssue({
      code: "custom",
      path: ["to"],
      message: "끝 날짜가 시작 날짜보다 앞입니다.",
    });
  else if (days > SCAN_RECORDS_MAX_DAYS)
    ctx.addIssue({
      code: "custom",
      path: ["to"],
      message: "기간이 너무 깁니다.",
    });
};
export const scanRecordsQuerySchema = z
  .discriminatedUnion("by", [
    /** 기본 목록 — 보는 교사의 범위 안 제출 전체, 최신순(원장님 2026-12-04 «기본적으로 전체가 보이게 리스트뷰»).
     *  학생 · 지면은 좁히는 거르기다. `student` · `sheet` 는 열려 있던 옛 화면을 위해 남긴다. */
    z.strictObject({
      by: z.literal("all"),
      studentId: uuid.optional(),
      printedSheetId: uuid.optional(),
      ...queryBase,
    }),
    z.strictObject({
      by: z.literal("student"),
      studentId: uuid,
      ...queryBase,
    }),
    z.strictObject({
      by: z.literal("sheet"),
      printedSheetId: uuid,
      ...queryBase,
    }),
  ])
  .superRefine(withinRange);
export type ScanRecordsQuery = z.infer<typeof scanRecordsQuerySchema>;

const count = z.number().int().nonnegative();
/** 공개된 최신 판정의 목표 수 — 공개 전(`capturing` · `read` · `checking`)에는 전부 0, `ungraded` 가 목표 수. */
export const scanRecordVerdictsSchema = z.strictObject({
  correct: count,
  partial: count,
  incorrect: count,
  review: count,
  ungraded: count,
});
export const scanRecordRowSchema = z.strictObject({
  submissionId: uuid,
  /** 옛 응답에서 빠진 경우는 full. summary는 목록의 집계만 읽을 수 있다. */
  access: z.enum(["full", "summary"]).optional(),
  printedSheetId: uuid,
  /** 지면 제목 — 비었으면 «개념 백지» */
  sheetTitle: z.string().min(1).max(200),
  studentLinkMethod: z.literal("assigned-qr").optional(),
  student: z.strictObject({
    id: uuid,
    name: z.string().min(1).max(100),
    /** 보는 교사의 범위 안에서 정한 현재 반 한 곳 또는 요약 열람 대상의 수강 상태. */
    className: z.string().min(1).max(100),
    /**
     * 요약 행의 학생에게 지금 반이 없을 때의 까닭 — withdrawn(«퇴원» · source_status) · math-ended(«수학 수강 종료» ·
     * eywa_withdrawn_at 만) · no-class(«현재 반 없음»). 이때 className 은 그 낱말이다. 지금 반이 있으면 칸이 없다.
     */
    rosterStatus: z.enum(["withdrawn", "math-ended", "no-class"]).optional(),
    /**
     * 처음 공개할 때의 반(원장님 2026-12-07 «채점 기록이 학생에게 남을 수 있게»). 공개 전 답안은 null. 요약 행은 그 반이 보는 사람의 지점일 때만.
     * single · local 만 이름이 있다 — ambiguous · none 은 «미확인», legacy-unknown 은 그 표가 서기 전에 공개된 답안.
     */
    classAtTime: z
      .strictObject({
        basis: z.enum([
          "single",
          "local",
          "ambiguous",
          "none",
          "legacy-unknown",
        ]),
        name: z.string().min(1).max(100).nullable(),
      })
      .nullable()
      .optional(),
  }),
  submittedAt: z.iso.datetime(),
  gradedAt: z.iso.datetime().nullable(),
  state: scanSubmissionStateSchema,
  published: z.boolean(),
  pages: z.strictObject({
    /** 지면의 학생 쪽 수 */
    total: count,
    /** 지금 판의 사진이 저장된 쪽. 요약 행은 0. */
    saved: count,
    /** 그 가운데 아직 열 수 있는 쪽(보존 기간 · 삭제 요청 전) */
    viewable: count,
  }),
  verdicts: scanRecordVerdictsSchema,
});
export type ScanRecordRow = z.infer<typeof scanRecordRowSchema>;
export const scanRecordsPageSchema = z.strictObject({
  items: z.array(scanRecordRowSchema).max(SCAN_RECORDS_PAGE.max),
  nextCursor: z.string().min(1).max(512).nullable(),
});
export type ScanRecordsPage = z.infer<typeof scanRecordsPageSchema>;

/**
 * 요약 상세 — 목록에 보이는 답안 한 건의 문항별 최신 공개 판정(원장님 2026-12-07 «요약 상세도 진행해»).
 * `GET /api/concept-blank/scan/submissions/{id}/summary` — 교사 전용, 목록과 같은 판정으로 보이는 답안만(안 되면 없는 답안과 같은 404).
 * 🔴 싣지 않는 것: 사진 · 읽은 글 · 직접 입력한 글 · 판정 글(모델 · 교사가 쓴 까닭) · 첨삭 · 손글씨 이름 · 누가 «확인하기 어려움»을 남겼는지.
 * 문항 글은 발행한 지면의 글이다(학생 답이 아니다). 판정을 고치는 길은 없다 — 고치기 · 사진은 `full` 답안의 기존 상세에서만.
 */
export const scanRecordSummaryTargetSchema = z.strictObject({
  targetId: z.string().min(1).max(240),
  page: z.number().int().positive(),
  questionNumber: z.number().int().positive(),
  /** 발행한 지면의 문항 글 — 길이 상한은 발행 스냅숏과 같다. */
  prompt: z.string().min(1).max(12_000),
  unit: z.enum(["문항", "빈칸", "이름표", "설명 칸", "개념"]),
  /** 지면 전체에서 센 확인 번호 — 답안 화면의 «확인 번호»와 같다. */
  slotNumbers: z.array(z.number().int().positive()).min(1).max(4),
  label: scanGradeLabelSchema,
  origin: z.enum(["rule", "model", "teacher"]),
  directlyEntered: z.boolean(),
  gradedAt: z.iso.datetime(),
  /**
   * «확인 필요»의 까닭 — 코드와 칸만. 칸이 없는 까닭(teacher · model · manual · no-model-row)은 slot 이 null.
   * marks 는 읽는 모델이 그 칸에서 본 표지(못 읽음 · 확실히 못 읽음에만 — 학생 답이 아니다).
   */
  reviewCauses: z
    .array(
      z.strictObject({
        code: z.enum(SCAN_REVIEW_CAUSE_CODES),
        slot: z
          .strictObject({
            number: z.number().int().positive(),
            label: z.string().min(1).max(12_000),
          })
          .nullable(),
        /** 읽는 모델이 본 표지 — `SCAN_REVIEW_BASIS_HEADER` 로 물을 때만 싣는다 */
        marks: z
          .array(z.enum(SCAN_READ_MARKS))
          .max(SCAN_READ_MARKS.length)
          .optional(),
      }),
    )
    .max(8),
});
export type ScanRecordSummaryTarget = z.infer<
  typeof scanRecordSummaryTargetSchema
>;
export const scanRecordSummarySchema = z.strictObject({
  /** 목록의 그 행과 같은 값 — 주소로 바로 연 때도 머리줄을 그린다. */
  record: scanRecordRowSchema,
  targets: z.array(scanRecordSummaryTargetSchema).max(8000),
});
export type ScanRecordSummary = z.infer<typeof scanRecordSummarySchema>;
/** 목록을 반으로 좁혀 연 때는 같은 반으로 — 여러 반에 다니는 학생의 «지금 반»이 목록 행과 같게. */
export const scanRecordSummaryQuerySchema = z.strictObject({
  classId: uuid.optional(),
});

/** 학생 · 반 · 지면 고르기(PickerDialog) — 보는 교사의 범위 안. `GET /api/concept-blank/scan/records/choices` */
export const scanRecordChoicesQuerySchema = z.strictObject({
  kind: z.enum(["class", "student", "sheet"]),
  classId: uuid.optional(),
  q: z.string().max(100).default(""),
});
export const scanRecordChoicesSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        id: uuid,
        label: z.string().min(1).max(200),
        /** 학생은 반 이름, 지면은 발행일 · 쪽 수 */
        detail: z.string().max(200),
      }),
    )
    .max(200),
});
export type ScanRecordChoices = z.infer<typeof scanRecordChoicesSchema>;
