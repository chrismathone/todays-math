/**
 * 오늘 영어 «문제 추출» — 라우트 둘(`/api/english/extract/page` · `/read`)과 실물 점검 도구
 * (`scripts/qa/english-extract/live.ts`)가 같이 부르는 서버 함수. HTTP 는 모른다(`handler.server.ts` 가 감싼다).
 *
 * 모델 길은 수학 «문제 추출»과 같다 — `resolveApiModel("auto", "page-ocr" | "ocr")` · `runModelApi`(수학 모듈은 import 만 한다).
 * 서버 안에서 다시 묻지 않는다(못 읽은 답도) — 다시 시도는 화면의 몫이다. 상류의 일시 실패(429 · 5xx)만 배관
 * (`runModelApi` 의 `withModelRetry`)이 수학과 똑같이 다시 보낸다.
 */
import "server-only";

import {
  englishExtractPageResponseSchema,
  type EnglishExtractPageRequest,
  type EnglishExtractPageResponse,
  type EnglishExtractReadRequest,
  type EnglishExtractReadResponse,
} from "@/contracts/englishExtract.contract";
import { dataUrlBytes } from "@/lib/errorLog/describe";
import { noteErrorLog } from "@/lib/errorLog/scope";
import { runModelApi } from "@/lib/studio-ai/api";
import { API_KEY_NAMES, resolveApiModel } from "@/lib/studio-ai/routing";

import {
  englishExtractImageBytes,
  englishExtractImageSize,
  labelEnglishPage,
  type LabeledEnglishPage,
} from "./labels.server";
import { parseEnglishModelJson } from "./modelJson";
import { buildEnglishPagePrompt } from "./pagePrompt";
import { parseEnglishExtractRead } from "./readParse";
import { buildEnglishReadPrompt } from "./readPrompt";
import { segmentEnglishPage } from "./segment";

/** 그림을 보는 모델의 키가 없거나 서버의 모델 설정이 틀렸다 — 503 */
export class EnglishExtractConfigError extends Error {
  constructor() {
    super("AI 연결이 설정되지 않았습니다.");
    this.name = "EnglishExtractConfigError";
  }
}

/**
 * 읽기의 생각 강도 — 시험대에서 고른 값(Sonnet 5.5 · 29문항). low 는 쉼표를 떨궜다.
 * `runModelApi` 는 Claude 일 때만 이 값을 보낸다(`output_config.effort` — temperature 는 빼고). Gemini · OpenAI 는 무시한다.
 */
export const ENGLISH_EXTRACT_READ_EFFORT = "medium" as const;

type Options = { signal: AbortSignal; env?: NodeJS.ProcessEnv };

function modelRoute(action: "page-ocr" | "ocr", env: NodeJS.ProcessEnv) {
  let route: ReturnType<typeof resolveApiModel>;
  try {
    route = resolveApiModel("auto", action, env);
  } catch {
    throw new EnglishExtractConfigError();
  }
  if (!env[API_KEY_NAMES[route.vendor]]?.trim())
    throw new EnglishExtractConfigError();
  noteErrorLog({
    context: { aiRoute: { vendor: route.vendor, model: route.model } },
  });
  return route;
}

/** ② 쪽 잘라내기 — 그림 → 회색 · 번호표 그림 → 모델(page-ocr 길) → 영역(`segment.ts`) */
export async function extractEnglishPage(
  input: EnglishExtractPageRequest,
  {
    signal,
    env = process.env,
    onLabeled,
  }: Options & { onLabeled?: (page: LabeledEnglishPage) => void },
): Promise<EnglishExtractPageResponse> {
  const route = modelRoute("page-ocr", env);
  const page = await labelEnglishPage(
    englishExtractImageBytes(input.imageDataUrl),
  );
  noteErrorLog({
    context: {
      englishExtract: {
        action: "page",
        imageBytes: dataUrlBytes(input.imageDataUrl),
        labeledBytes: page.labeled.byteLength,
        columns: page.columns.length,
        lines: page.lines.length,
      },
    },
  });
  onLabeled?.(page);
  signal.throwIfAborted();
  const text = await runModelApi({
    ...route,
    prompt: buildEnglishPagePrompt(input.sourceName),
    imageDataUrl: page.labeledDataUrl,
    action: "page-ocr",
    signal,
  });
  return englishExtractPageResponseSchema.parse(
    segmentEnglishPage(parseEnglishModelJson(text), page),
  );
}

/** ③ 읽기 — 이어 붙인 조각 그림 → 모델(ocr 길 · 생각 강도 medium) → 칸(`readParse.ts`) */
export async function readEnglishExtract(
  input: EnglishExtractReadRequest,
  { signal, env = process.env }: Options,
): Promise<EnglishExtractReadResponse> {
  const route = modelRoute("ocr", env);
  await englishExtractImageSize(englishExtractImageBytes(input.imageDataUrl));
  noteErrorLog({
    context: {
      englishExtract: {
        action: "read",
        kind: input.kind,
        imageBytes: dataUrlBytes(input.imageDataUrl),
      },
    },
  });
  // 이름은 지시문 «…» 안에 들어간다 — 줄바꿈 · 겹낫표로 칸을 닫지 못하게
  const label =
    input.kind === "question"
      ? (input.label ?? "").replace(/[\s«»]+/g, " ").trim()
      : null;
  const text = await runModelApi({
    ...route,
    prompt: buildEnglishReadPrompt(input.kind, label),
    imageDataUrl: input.imageDataUrl,
    action: "ocr",
    effort: ENGLISH_EXTRACT_READ_EFFORT,
    signal,
  });
  return parseEnglishExtractRead(input.kind, text);
}
