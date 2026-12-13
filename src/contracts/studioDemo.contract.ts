import { z } from "zod";

/**
 * 문제 추출 시연 — AI 응답 녹화본(원장님 2026-11-11 «실제로 분석하지 않고 시연용으로 속도 조절해서
 * 마치 진짜 분석하는 것처럼»). 동영상이 아니라 **데이터**다: 요청을 알아보는 열쇠와, 그때 받은 응답 ·
 * 걸린 시간만 남긴다. 그림 자체는 남기지 않는다(열쇠는 지문뿐).
 */
export const STUDIO_DEMO_ACTIONS = [
  "ocr",
  "page-ocr",
  "figures",
  "figure-redraw",
  "figure-edit",
  "solution",
] as const;
/** 그림 지문의 한 변(16×16 회색조). */
export const STUDIO_DEMO_FINGERPRINT_SIDE = 16;
export const STUDIO_DEMO_MAX_ENTRIES = 600;
/** 녹화본 저장 요청의 본문 상한 — 운영 플랫폼 상한(4.5MB)보다 낮게. */
export const STUDIO_DEMO_MAX_BODY_BYTES = 4_000_000;

const sha256 = z.string().regex(/^[0-9a-f]{64}$/);

export const StudioDemoEntrySchema = z
  .object({
    action: z.enum(STUDIO_DEMO_ACTIONS),
    /** 보낸 그림(data URL) 글자 그대로의 SHA-256 — 같은 브라우저에서 같은 원본이면 그대로 맞는다. */
    image: sha256.optional(),
    /** 보낸 그림을 16×16 회색조로 줄인 값 — 그리는 기기가 달라 글자가 어긋나도 가까운 것을 찾는다. */
    fingerprint: z
      .array(z.number().int().min(0).max(255))
      .length(STUDIO_DEMO_FINGERPRINT_SIDE * STUDIO_DEMO_FINGERPRINT_SIDE)
      .optional(),
    /** 그림의 가로 ÷ 세로. */
    aspect: z.number().positive().max(100).optional(),
    /** 보낸 글(`content`)의 SHA-256 — 해설 · 도형 다시 그리기 요청을 가른다. */
    content: sha256.optional(),
    /** 실제 분석에 걸린 시간(ms). */
    ms: z.number().int().min(0).max(900_000),
    /** 그때 받은 응답 본문 그대로. */
    body: z.record(z.string(), z.unknown()),
  })
  .strict();
export type StudioDemoEntry = z.infer<typeof StudioDemoEntrySchema>;

export const StudioDemoRecordingSchema = z
  .object({
    entries: z.array(StudioDemoEntrySchema).max(STUDIO_DEMO_MAX_ENTRIES),
  })
  .strict();
export type StudioDemoRecording = z.infer<typeof StudioDemoRecordingSchema>;

export const StudioDemoSaveSchema = z
  .object({
    sha256,
    entries: z.array(StudioDemoEntrySchema).max(STUDIO_DEMO_MAX_ENTRIES),
  })
  .strict();
export type StudioDemoSave = z.infer<typeof StudioDemoSaveSchema>;

/**
 * 기출분석 시연 — 서버가 부른 Claude 호출 하나의 녹화(원장님 2026-12-13 «기출분석에 올리고 분석하면 미리 돌려 둔
 * 결과를 지금 분석하는 것처럼»). 열쇠는 호출의 종류(`kind` — 모델 · 시스템 지시 · 출력 상한 · 깊이 · 구조화 스키마 ·
 * 보낸 파일의 지문)와 지시문(`content`)의 SHA-256 이다. 시험지 id · 시각은 열쇠에 없다.
 */
export const EXAM_DEMO_MAX_ENTRIES = 200;

export const ExamDemoEntrySchema = z
  .object({
    kind: sha256,
    content: sha256,
    /** 실제 걸린 시간(ms) */
    ms: z.number().int().min(0).max(900_000),
    /** 그때 받은 전송 결과(걸린 시간 빼고) */
    result: z
      .object({
        text: z.string(),
        model: z.string(),
        stopReason: z.string(),
        usage: z
          .object({
            inputTokens: z.number().int().min(0),
            outputTokens: z.number().int().min(0),
            cacheReadInputTokens: z.number().int().min(0),
            cacheCreationInputTokens: z.number().int().min(0),
          })
          .strict(),
        costNanoUsd: z.number().nullable(),
      })
      .strict(),
  })
  .strict();
export type ExamDemoEntry = z.infer<typeof ExamDemoEntrySchema>;

export const ExamDemoRecordingSchema = z
  .object({
    entries: z.array(ExamDemoEntrySchema).max(EXAM_DEMO_MAX_ENTRIES),
  })
  .strict();
