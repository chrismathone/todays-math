/**
 * 총평 · 블로그 · 그림 라우트 아홉의 **순수한 속** — mathlab `src/app/api/exam-analysis/[id]/*` 에서 떼어 냈다.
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
import { COMMENTARY_V4_PROMPT_VERSION } from "./constants";
import { weightedAverageDifficulty } from "./difficulty";
import { sumPoints } from "./points";
import { SECTION_IMAGE_VERSION, type SectionMeta } from "./section-blocks";
import { knownAiFailureMessage } from "./shared/commentary-llm";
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

// ── 기본 분석 → 에이전트 입력(메타 · V4 라우트) ──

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

export type ExamCategory = "MIDTERM" | "FINAL" | "MOCK" | "OTHER";

/** examScope(Json)에서 다음 시험 인식용 메타(연도 · 학기 · 종류) — generate-v4 그대로 */
export function readExamScopeMeta(scopeRaw: unknown): {
  examYear: number | null;
  examSemester: number | null;
  examCategory: ExamCategory | null;
} {
  let examYear: number | null = null;
  let examSemester: number | null = null;
  let examCategory: ExamCategory | null = null;
  if (scopeRaw && typeof scopeRaw === "object" && !Array.isArray(scopeRaw)) {
    const obj = scopeRaw as Record<string, unknown>;
    if (typeof obj.examYear === "number") examYear = obj.examYear;
    if (typeof obj.examSemester === "number") examSemester = obj.examSemester;
    if (typeof obj.examCategory === "string") {
      const cat = obj.examCategory.toUpperCase();
      if (
        cat === "MIDTERM" ||
        cat === "FINAL" ||
        cat === "MOCK" ||
        cat === "OTHER"
      )
        examCategory = cat;
    }
  }
  return { examYear, examSemester, examCategory };
}

/** V4 결과를 기존 총평에 머지(새 v4_* 가 이긴다) + `_v4_meta` */
export function mergeV4IntoCommentary(
  existing: unknown,
  v4: Record<string, unknown>,
  now: Date,
): Record<string, unknown> {
  const prev =
    existing && typeof existing === "object" && !Array.isArray(existing)
      ? (existing as Record<string, unknown>)
      : {};
  return {
    ...prev,
    ...v4,
    _v4_meta: {
      promptVersion: COMMENTARY_V4_PROMPT_VERSION,
      generatedAt: now.toISOString(),
    },
  };
}

/** 이미 V4 가 있고 force 가 아니면 다시 부르지 않는다 */
export function cachedV4(
  existing: unknown,
  force: boolean,
): Record<string, unknown> | null {
  if (
    force ||
    !existing ||
    typeof existing !== "object" ||
    Array.isArray(existing)
  )
    return null;
  const r = existing as Record<string, unknown>;
  return r.v4_exam_overview ? r : null;
}

// ── 메타(총평 바탕) ──

/**
 * 블로그 글을 쓸 만한 총평인가 — 총평 글과 주목 문항 목록. mathlab 은 «결과가 있나»만 봤는데, 실패한 총평은 `{}`
 * (사유와 함께) · V4 만 머지된 것은 `v4_*` 만 남아, 글 만들기가 프롬프트를 짓다 `undefined.map` 으로 죽었다.
 */
export function isCommentaryReady(result: unknown): boolean {
  if (!result || typeof result !== "object" || Array.isArray(result))
    return false;
  const r = result as Record<string, unknown>;
  return (
    typeof r.overall_comment === "string" &&
    r.overall_comment.trim() !== "" &&
    Array.isArray(r.notable_questions)
  );
}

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

// ── 블로그 글 ──

export interface ArticleVariablesInput {
  academyName?: string;
  teacherName?: string;
  branchTag?: string;
}

/** 학원 · 강사 · 지점 특색 변수(선택) — 빈 값은 버린다 */
export function readArticleVariables(body: unknown): ArticleVariablesInput {
  if (!body || typeof body !== "object") return {};
  const b = body as Record<string, unknown>;
  const trim = (v: unknown) =>
    typeof v === "string" && v.trim().length > 0
      ? v.trim().slice(0, 100)
      : undefined;
  return {
    academyName: trim(b.academyName),
    teacherName: trim(b.teacherName),
    branchTag: trim(b.branchTag),
  };
}

/**
 * 네이버가 그림을 가져갈 바깥 주소. mathlab 은 localhost 면 자기 운영 주소로 바꿨다 —
 * 오늘의수학은 설정된 공개 주소(`AUTH_URL`)를 쓰고, 없으면 요청 주소.
 */
export function publicBaseUrl(
  requestUrl: string,
  configured: string | undefined,
): string {
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      /* 잘못된 설정은 요청 주소로 */
    }
  }
  return new URL(requestUrl).origin;
}

export function chartUrl(
  baseUrl: string,
  paperId: string,
  type: string,
): string {
  // ?v=v2 — mathlab 그대로(네이버에 이미 올라간 글의 주소와 같게). 판 무효화는 라우트가 CHART_VERSION 으로 한다.
  return `${baseUrl}/api/exam-analysis/${paperId}/chart/${type}?v=v2`;
}

/** NDJSON `chart-urls` 이벤트의 주소 넷 */
export function articleChartUrls(baseUrl: string, paperId: string) {
  return {
    difficulty: chartUrl(baseUrl, paperId, "difficulty"),
    ability_radar: chartUrl(baseUrl, paperId, "ability-radar"),
    topic_bar: chartUrl(baseUrl, paperId, "topic-bar"),
    discrimination: chartUrl(baseUrl, paperId, "discrimination"),
  };
}

const RETIRED_CHART_TOKENS = [
  "{{CHART:type_radar}}",
  "{{CHART:combined_radar}}",
];

/** 글의 `{{CHART:*}}` 토큰 → 차트 `<img>` + 설명(네이버는 base64 그림을 막는다) */
export function replaceChartTokens(
  content: string,
  baseUrl: string,
  paperId: string,
  totalQuestions: number,
): string {
  const map: Record<string, { url: string; alt: string; caption: string }> = {
    "{{CHART:difficulty}}": {
      url: chartUrl(baseUrl, paperId, "difficulty"),
      alt: "난이도 분포",
      caption: `▲ ${totalQuestions}문항 난이도 분포`,
    },
    "{{CHART:ability_radar}}": {
      url: chartUrl(baseUrl, paperId, "ability-radar"),
      alt: "능력 영역 분포",
      caption: "▲ 수학 능력 영역별 분포",
    },
    "{{CHART:topic_bar}}": {
      url: chartUrl(baseUrl, paperId, "topic-bar"),
      alt: "단원별 출제 현황",
      caption: "▲ 단원별 문항 수 및 배점",
    },
    "{{CHART:discrimination}}": {
      url: chartUrl(baseUrl, paperId, "discrimination"),
      alt: "변별력 분석",
      caption: "▲ 평균 변별력 지수 + 등급별 문항 분포",
    },
  };
  let html = content;
  for (const [token, c] of Object.entries(map)) {
    html = html
      .split(token)
      .join(
        `<img src="${c.url}" alt="${c.alt}" style="max-width: 100%; height: auto;" /><p style="text-align: center; color: #64748B; font-size: 13px;">${c.caption}</p>`,
      );
  }
  for (const token of RETIRED_CHART_TOKENS) html = html.split(token).join("");
  return html;
}

/** 고친 글 저장 — 준 칸만 덮는다(mathlab PUT 그대로) */
export function mergeArticleEdit(
  existing: unknown,
  body: unknown,
  now: Date,
): Record<string, unknown> {
  const prev =
    existing && typeof existing === "object" && !Array.isArray(existing)
      ? (existing as Record<string, unknown>)
      : {};
  const b = (body && typeof body === "object" ? body : {}) as Record<
    string,
    unknown
  >;
  return {
    ...prev,
    ...(typeof b.content === "string" && { content: b.content }),
    ...(typeof b.title === "string" && { title: b.title }),
    ...(Array.isArray(b.tags) && {
      tags: b.tags.filter((t) => typeof t === "string"),
    }),
    updatedAt: now.toISOString(),
  };
}

// ── 블로그 글 NDJSON 차례(generate-article POST) ──

/**
 * mathlab 은 error.message 를 그대로 보냈다 — 파싱 실패 문구에는 AI 응답 앞뒤 200자가 붙고,
 * 한국어라 화이트리스트(toUserFacingError)도 지나간다. 아는 문구만 내고 나머지는 한 줄로.
 */
export function articleErrorMessage(error: unknown): string {
  return knownAiFailureMessage(
    error,
    "블로그 글을 만들지 못했습니다. 다시 시도해 주세요.",
  );
}

export type ArticleStreamEvent =
  | { type: "progress"; step: 1 | 2 | 3; totalSteps: 3; message: string }
  | { type: "chart-urls"; urls: ReturnType<typeof articleChartUrls> }
  | { type: "blueprint-info"; info: unknown }
  | { type: "stream"; delta: string }
  | ({ type: "result" } & Record<string, unknown>)
  | { type: "error"; error: string };

export interface ArticleStreamDeps {
  baseUrl: string;
  paperId: string;
  totalQuestions: number;
  generateCharts(): Promise<Record<string, string>>;
  generateArticle(cb: {
    onDelta(delta: string): void;
    onBlueprint(info: unknown): void;
  }): Promise<{
    title: string;
    content: string;
    tags: string[];
    metaDescription: string;
    generatedAt: string;
    archetype?: unknown;
    blueprintInfo?: unknown;
    antiPatternWarnings?: unknown;
  }>;
  save(result: Record<string, unknown>): Promise<void>;
}

/**
 * mathlab generate-article 의 NDJSON 차례 그대로:
 * progress(1) → progress(1 끝) → chart-urls → progress(2) → blueprint-info → stream… → progress(3) → result
 * 어디서든 실패하면 error 하나로 끝난다.
 */
export async function runArticleStream(
  deps: ArticleStreamDeps,
  send: (event: ArticleStreamEvent) => void,
): Promise<void> {
  try {
    send({
      type: "progress",
      step: 1,
      totalSteps: 3,
      message: "차트 이미지 생성 중...",
    });
    const chartImages = await deps.generateCharts();
    send({
      type: "progress",
      step: 1,
      totalSteps: 3,
      message: "차트 이미지 3종 생성 완료",
    });
    send({
      type: "chart-urls",
      urls: articleChartUrls(deps.baseUrl, deps.paperId),
    });
    send({
      type: "progress",
      step: 2,
      totalSteps: 3,
      message: "AI가 블로그 글을 작성하고 있습니다...",
    });
    const article = await deps.generateArticle({
      onDelta: (delta) => send({ type: "stream", delta }),
      onBlueprint: (info) => send({ type: "blueprint-info", info }),
    });
    send({
      type: "progress",
      step: 3,
      totalSteps: 3,
      message: "글 저장 중...",
    });
    const resultData = {
      title: article.title,
      content: replaceChartTokens(
        article.content,
        deps.baseUrl,
        deps.paperId,
        deps.totalQuestions,
      ),
      tags: article.tags,
      metaDescription: article.metaDescription,
      chartImages,
      // 차트 캐시 판 — chart 라우트가 이 판이면 다시 그리지 않는다(mathlab 은 빠뜨려 한 번 더 그렸다)
      chartVersion: CHART_VERSION,
      generatedAt: article.generatedAt,
      archetype: article.archetype,
      blueprintInfo: article.blueprintInfo,
      antiPatternWarnings: article.antiPatternWarnings,
    };
    await deps.save(resultData);
    send({ type: "result", ...resultData });
  } catch (error) {
    console.error("[generate-article] 오류:", error);
    send({ type: "error", error: articleErrorMessage(error) });
  }
}
