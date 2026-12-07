/**
 * 총평 · 그림 라우트의 **순수한 속** — mathlab `src/app/api/exam-analysis/[id]/*` 에서 떼어 냈다.
 *
 * 라우트 파일은 바탕(ea-core)의 인증 · DB · 저장소를 잇는 일만 하고(B 걸음), 판단은 여기서 한다 —
 * 그래야 DB 없이 시험으로 지킬 수 있다. 값 · 문구 · 차례는 mathlab 그대로이고, 바꾼 곳은 그 자리에 적었다.
 */
import {
  DEFAULT_TEMPLATE,
  parseTemplateConfig,
} from "./blocks/default-template";
import type { CommentaryTemplateConfig } from "./blocks/types";
import { CHART_VERSION } from "./chart-image-generator";
import { weightedAverageDifficulty } from "./difficulty";
import { sumPoints } from "./points";
import { SECTION_IMAGE_VERSION, type SectionMeta } from "./section-blocks";
import { formatDistribution, isEssay } from "./shared/question-format";
import type { AnalyzedQuestion, BasicAnalysisResult } from "./types";

// ── 확장 레코드 키(mathlab 그대로) ──

export const EXTENSION_KEYS = {
  commentary: "commentary",
  metadata: "metadata",
  blogArticle: "blog-article",
  sectionImages: "section-images",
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

// ── 공개 그림 두 라우트 ──

/** 차트 주소의 이름 → 저장된 PNG 칸 이름(mathlab TYPE_MAP 그대로) */
export const CHART_TYPE_MAP: Readonly<Record<string, string>> = Object.freeze({
  difficulty: "difficulty",
  "type-radar": "typeRadar",
  "ability-radar": "abilityRadar",
  "combined-radar": "combinedRadar",
  "topic-bar": "topicBar",
  discrimination: "discrimination",
});

export function chartImageKey(type: string): string | null {
  return Object.hasOwn(CHART_TYPE_MAP, type) ? CHART_TYPE_MAP[type]! : null;
}

/**
 * 공개 그림 라우트가 받는 시험지 id — Prisma `cuid()`(`c` + 소문자 · 숫자 24자) 모양만.
 * 로그인 없이 열리는 곳이라 짧은 · 순번 · 다른 꼴의 id 로는 DB 까지 가지 않는다.
 * 🔴 cuid 는 «겹치지 않는» id 이지 «비밀» id 가 아니다(시각 · 순번이 섞인다) — 보고에 적었다.
 */
export function isPublicImagePaperId(id: string): boolean {
  return /^c[a-z0-9]{24}$/.test(id);
}

/** 차트 PNG 캐시(blog-article 확장 안 chartImages) — 판이 다르거나 regen 이면 버린다 */
export function pickCachedChart(
  articleResult: unknown,
  imageKey: string,
  forceRegen: boolean,
): string | undefined {
  if (forceRegen || !articleResult || typeof articleResult !== "object")
    return undefined;
  const r = articleResult as Record<string, unknown>;
  if (r.chartVersion !== CHART_VERSION) return undefined;
  const images = r.chartImages as Record<string, unknown> | undefined;
  const b64 = images?.[imageKey];
  return typeof b64 === "string" && b64 ? b64 : undefined;
}

/** 기존 블로그 글 데이터를 지키며 차트만 갈아 끼운다 */
export function mergeChartCache(
  articleResult: unknown,
  generated: Record<string, string>,
): Record<string, unknown> {
  const prev =
    articleResult &&
    typeof articleResult === "object" &&
    !Array.isArray(articleResult)
      ? (articleResult as Record<string, unknown>)
      : {};
  return { ...prev, chartImages: generated, chartVersion: CHART_VERSION };
}

export interface SectionCache {
  images?: Record<string, string>;
  version?: string;
}

export function pickCachedSection(
  cache: unknown,
  section: string,
  forceRegen: boolean,
): string | undefined {
  if (forceRegen || !cache || typeof cache !== "object") return undefined;
  const c = cache as SectionCache;
  if (c.version !== SECTION_IMAGE_VERSION) return undefined;
  const b64 = c.images?.[section];
  return typeof b64 === "string" && b64 ? b64 : undefined;
}

export function mergeSectionCache(
  cache: unknown,
  section: string,
  b64: string,
): Required<SectionCache> {
  const c = (cache && typeof cache === "object" ? cache : {}) as SectionCache;
  const prev = c.version === SECTION_IMAGE_VERSION ? (c.images ?? {}) : {};
  return {
    images: { ...prev, [section]: b64 },
    version: SECTION_IMAGE_VERSION,
  };
}

/** 섹션 그림의 머리 · KPI — section-image 라우트 그대로 */
export function sectionInputs(
  paper: { title: string; grade: string; schoolName: string | null },
  questionsRaw: unknown,
): {
  meta: SectionMeta;
  kpi: { avgDifficulty: string; killerPct: number; essayCount: number };
} {
  const questions = readQuestions(questionsRaw);
  const total = questions.length || 1;
  return {
    meta: {
      examTitle: paper.title,
      grade: paper.grade,
      schoolName: paper.schoolName,
      totalQuestions: questions.length,
      totalPoints: sumPoints(questions.map((q) => q.points)),
    },
    kpi: {
      avgDifficulty: weightedAverageDifficulty(questions).avg.toFixed(1),
      killerPct: Math.round(
        (questions.filter((q) => ["4", "5"].includes(String(q.difficulty)))
          .length /
          total) *
          100,
      ),
      essayCount: questions.filter(isEssay).length,
    },
  };
}

/** 공개 그림 응답 머리 — 공유 캐시에 섞지 않는다(mathlab 그대로) */
export function pngHeaders(
  length: number,
  version: { name: "X-Chart-Version" | "X-Section-Version"; value: string },
): Record<string, string> {
  return {
    "Content-Type": "image/png",
    "Content-Length": String(length),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    [version.name]: version.value,
  };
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
