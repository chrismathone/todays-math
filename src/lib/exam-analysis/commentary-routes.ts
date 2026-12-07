/**
 * 총평 · 템플릿 · 섹션 그림 올리기 라우트의 **순수한 속** — mathlab `src/app/api/exam-analysis/[id]/*` 에서 떼어 냈다.
 * 서버에서 그리던 차트 · 섹션 PNG(공개 주소)는 걷었다 — 켜진 화면 길이 부르지 않는다(리드 2026-12-07).
 *
 * 라우트 파일은 바탕(ea-core)의 인증 · DB · 저장소를 잇는 일만 하고(B 걸음), 판단은 여기서 한다 —
 * 그래야 DB 없이 시험으로 지킬 수 있다. 값 · 문구 · 차례는 mathlab 그대로이고, 바꾼 곳은 그 자리에 적었다.
 */
import {
  DEFAULT_TEMPLATE,
  parseTemplateConfig,
} from "./blocks/default-template";
import type { CommentaryTemplateConfig } from "./blocks/types";
import { formatDistribution } from "./shared/question-format";
import type { AnalyzedQuestion, BasicAnalysisResult } from "./types";

// ── 확장 레코드 키(mathlab 그대로) ──

export const EXTENSION_KEYS = {
  commentary: "commentary",
  metadata: "metadata",
  template: "template",
} as const;

// ── 기본 분석 → 에이전트 입력(메타 라우트) ──

export interface StoredAnalysisRow {
  questions: unknown;
  summary: unknown;
  totalQuestions: number | null;
  totalPoints: number | null;
}

/** `questions` · `summary` 는 Json 이라 무엇이든 올 수 있다 — 배열 · 객체인지 보고 읽는다 */
export function readQuestions(raw: unknown): AnalyzedQuestion[] {
  return Array.isArray(raw) ? (raw as AnalyzedQuestion[]) : [];
}

export function readSummary(
  raw: unknown,
): BasicAnalysisResult["summary"] | null {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as BasicAnalysisResult["summary"])
    : null;
}

/** mathlab generate-metadata · generate-v4 의 basicAnalysis 조립 그대로(요약이 없으면 빈 분포) */
export function toBasicAnalysis(
  analysis: StoredAnalysisRow,
  paper: { schoolName: string | null },
): BasicAnalysisResult {
  const questions = readQuestions(analysis.questions);
  const summary = readSummary(analysis.summary);
  return {
    exam_info: {
      total_questions: analysis.totalQuestions || questions.length,
      total_points: analysis.totalPoints || 100,
      school_name: paper.schoolName || null,
      // 예전엔 0,0,0 을 넣어 총평 프롬프트가 "객관식 0문항"을 읽었다.
      format_distribution: formatDistribution(questions),
    },
    summary: summary || {
      difficulty_distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
      type_distribution: {
        number: 0,
        change_relation: 0,
        shape_measure: 0,
        data_possibility: 0,
      },
      average_difficulty: "3",
      dominant_type: "change_relation",
    },
    questions,
  } as BasicAnalysisResult;
}

// ── 메타(총평 바탕) ──

export function isMetadataReady(
  ext: { result: unknown; errorMessage: string | null } | null,
): boolean {
  if (!ext || ext.errorMessage) return false;
  const r = ext.result;
  return !!(
    r &&
    typeof r === "object" &&
    (r as Record<string, unknown>).isReady
  );
}

// ── 섹션 그림 올리기(공개 버킷) ──

/** 네이버가 가져가는 섹션 그림을 두는 공개 버킷(리드 2026-12-07 — 버킷은 리드가 만든다) */
export const EXAM_ANALYSIS_PUBLIC_BUCKET = "exam-analysis-public";

/** 섹션 이름 — mathlab 그대로 영숫자 · `_` · `-` 만, 40자 */
export function sanitizeSectionName(raw: unknown): string {
  return String(raw ?? "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 40);
}

/**
 * 버킷 열쇠에 넣는 시험지 id — Prisma `cuid()`(`c` + 소문자 · 숫자 24자) 모양만(경로를 넘거나 다른 꼴이면 올리지 않는다).
 * 🔴 cuid 는 «겹치지 않는» id 이지 «비밀» id 가 아니다(시각 · 순번이 섞인다) — 올린 그림 주소는 누구나 열 수 있다.
 */
export function isCuidPaperId(id: string): boolean {
  return /^c[a-z0-9]{24}$/.test(id);
}

/** 버킷 안 열쇠 — mathlab 꼴 그대로 `naver-sections/{시험지id}/{섹션}.png` */
export function naverSectionKey(paperId: string, section: string): string {
  return `naver-sections/${paperId}/${section}.png`;
}

/** 공개 버킷의 상한과 같다(리드가 5MiB 로 만들었다 — mathlab 은 8MB). 넘으면 버킷이 아니라 여기서 400 */
export const SECTION_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

/**
 * `data:image/png;base64,…` → PNG 바이트. 0 바이트 · 5MiB 초과는 거절(mathlab 은 8MB — 공개 버킷 상한에 맞췄다).
 * 오늘의수학에서 더함: **PNG 머리(8바이트)도 본다** — 공개 버킷이라 PNG 라고 적힌 아무 바이트나 올리지 않는다.
 */
export function decodePngDataUrl(
  dataUrl: unknown,
): { ok: true; buffer: Buffer } | { ok: false; message: string } {
  const prefix = "data:image/png;base64,";
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(prefix))
    return { ok: false, message: "section / dataUrl(PNG)이 필요합니다" };
  const buffer = Buffer.from(dataUrl.slice(prefix.length), "base64");
  if (buffer.length === 0 || buffer.length > SECTION_UPLOAD_MAX_BYTES)
    return {
      ok: false,
      message: "이미지 크기가 올바르지 않습니다 (0 또는 5MB 초과)",
    };
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE))
    return { ok: false, message: "PNG 이미지가 아닙니다" };
  return { ok: true, buffer };
}

// ── 총평 템플릿(분석본 → 코드 기본) ──

export type TemplateSource = "analysis" | "default";

/**
 * mathlab 은 «분석본 → 지점 기본값(`Tenant.settings.commentaryTemplate`) → 코드 기본» 셋이었다.
 * 오늘의수학 `Branch` 에는 그런 칸이 없어 **지점 기본값을 뺐다**(리드 2026-12-07 — 원장님이 원하시면
 * Branch 에 칸을 더한다 · DB 먼저). 화면에도 «지점 기본값으로 저장»을 그리지 않는다.
 */
export function resolveTemplate(analysisRaw: unknown): {
  config: CommentaryTemplateConfig;
  source: TemplateSource;
} {
  if (analysisRaw)
    return { config: parseTemplateConfig(analysisRaw), source: "analysis" };
  return { config: DEFAULT_TEMPLATE, source: "default" };
}

/**
 * 템플릿 PUT 본문 — `{ config }` 만 받는다. config 는 진입부에서 정규화한다(모르는 블록 · 변형 제거, mathlab 그대로).
 * `saveAsTenantDefault === true` 만 400 이다 — 지점 기본값이 없는데 조용히 무시하면 부른 쪽은 저장됐다고 믿는다.
 * 칸이 없거나 `false` 면 통과(mathlab 화면은 늘 `false` 를 실어 보낸다 · 리드 2026-12-07). 오늘의수학 화면은
 * 그 칸을 아예 싣지 않는다.
 */
export function readTemplatePut(
  body: unknown,
):
  | { ok: true; config: CommentaryTemplateConfig }
  | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { ok: false, message: "config 가 필요합니다" };
  const b = body as Record<string, unknown>;
  if (b.saveAsTenantDefault === true)
    return { ok: false, message: "지점 기본 템플릿 저장은 지원하지 않습니다" };
  if (!b.config || typeof b.config !== "object" || Array.isArray(b.config))
    return { ok: false, message: "config 가 필요합니다" };
  return { ok: true, config: parseTemplateConfig(b.config) };
}
