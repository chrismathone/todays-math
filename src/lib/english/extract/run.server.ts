/**
 * 오늘 영어 «문제 추출» — 라우트 셋(`/api/english/extract/page` · `/read` · `/solution`)과 실물 점검 도구
 * (`scripts/qa/english-extract/live.ts`)가 같이 부르는 서버 함수. HTTP 는 모른다(`handler.server.ts` 가 감싼다).
 *
 * 모델 길은 수학 «문제 추출»과 같다 — `resolveApiModel("auto", "page-ocr" | "ocr" | "solution")` · `runModelApi`(수학 모듈은
 * import 만 한다). 쪽 · 읽기는 서버 안에서 다시 묻지 않는다(못 읽은 답도) — 다시 시도는 화면의 몫이다. 해설만 못 읽은 답을
 * 한 번 더 묻는다(수학 해설의 운영 길과 같다 — 긴 해석이 든 JSON 이라 꼴이 깨지기 쉽다). 상류의 일시 실패(429 · 5xx)는
 * 배관(`runModelApi` 의 `withModelRetry`)이 수학과 똑같이 다시 보낸다.
 */
import "server-only";

import {
  englishExtractPageResponseSchema,
  type EnglishExtractPageRequest,
  type EnglishExtractPageResponse,
  type EnglishExtractReadRequest,
  type EnglishExtractReadResponse,
  type EnglishExtractSolutionRequest,
  type EnglishExtractSolutionResponse,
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
import {
  EnglishExtractUnreadableError,
  parseEnglishModelJson,
} from "./modelJson";
import { buildEnglishPagePrompt } from "./pagePrompt";
import { parseEnglishExtractRead } from "./readParse";
import { buildEnglishReadPrompt } from "./readPrompt";
import { englishReadSchema } from "./readSchema";
import { segmentEnglishPage } from "./segment";
import { finishEnglishExtractSolution } from "./solutionCheck";
import { parseEnglishExtractSolution } from "./solutionParse";
import { buildEnglishSolutionPrompt } from "./solutionPrompt";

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

/**
 * 그림이 있어야 풀 수 있는 문항(도표)인데 해설 모델이 그림을 받지 않는다(`STUDIO_AI_SOLUTION_VENDOR=deepseek`) — 422.
 * 보내면 도표 수치를 지어낸다(18 실무서 «지어낸다»). 그림 없이 온 도표 문항도 같다.
 */
export class EnglishExtractNeedsImageError extends Error {
  constructor() {
    super("그림이 필요한 문항입니다.");
    this.name = "EnglishExtractNeedsImageError";
  }
}

type Options = { signal: AbortSignal; env?: NodeJS.ProcessEnv };

function modelRoute(
  action: "page-ocr" | "ocr" | "solution",
  env: NodeJS.ProcessEnv,
) {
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
    // 답의 꼴을 모델에 건다 — 그림을 보는 Claude · Gemini 만(다른 길은 `runModelApi` 가 거절한다). `readSchema.ts`
    ...(STRUCTURED_VENDORS.has(route.vendor)
      ? { jsonSchema: englishReadSchema(input.kind) }
      : {}),
    signal,
  });
  try {
    return parseEnglishExtractRead(input.kind, text);
  } catch (error) {
    // 못 읽은 답의 앞부분을 오류 기록에 남긴다 — 무엇을 냈는지 모르면 고칠 수 없다(경명여고 [16~17] · 2026-12-08)
    if (error instanceof EnglishExtractUnreadableError)
      noteErrorLog({
        detail: `모델 답(앞 ${UNREADABLE_HEAD}자 · 전체 ${text.length}자): ${text.slice(0, UNREADABLE_HEAD)}`,
      });
    throw error;
  }
}

/** 구조화 출력(`jsonSchema`)을 받는 길 — `runModelApi` 가 다른 길에는 걸지 못하게 막는다 */
const STRUCTURED_VENDORS = new Set(["anthropic", "gemini"]);
/** 못 읽은 답을 오류 기록에 남기는 길이 */
const UNREADABLE_HEAD = 1_500;

/**
 * ③ 해설 — 읽은 칸(JSON) → 모델(solution 길 · 수학 해설과 같은 `resolveApiModel("auto", "solution")` — Sonnet 5.5 ·
 * 생각 강도 medium · 난이도 칸이 없어 Opus 로 올리지 않는다) → 칸(`solutionParse.ts`) → 결정적 검사(`solutionCheck.ts` — 경고만).
 * 그림은 도표 문항만(화면이 `imageDataUrl` 을 붙여 보낸다). 그림을 못 받는 모델이면 도표 문항은 부르지 않고 422.
 */
export async function solveEnglishExtract(
  input: EnglishExtractSolutionRequest,
  { signal, env = process.env }: Options,
): Promise<EnglishExtractSolutionResponse> {
  const route = modelRoute("solution", env);
  const image = input.kind === "question" ? input.imageDataUrl : undefined;
  const chart =
    input.kind === "question" && (Boolean(image) || input.question.figure);
  if (chart && (!image || route.vendor === "deepseek"))
    throw new EnglishExtractNeedsImageError();
  if (image) await englishExtractImageSize(englishExtractImageBytes(image));
  noteErrorLog({
    context: {
      englishExtract: {
        action: "solution",
        kind: input.kind,
        ...(image ? { imageBytes: dataUrlBytes(image) } : {}),
      },
    },
  });
  const prompt = buildEnglishSolutionPrompt(input, {
    withImage: Boolean(image),
  });
  const ask = async () =>
    finishEnglishExtractSolution(
      input,
      parseEnglishExtractSolution(
        input.kind,
        await runModelApi({
          ...route,
          prompt,
          ...(image ? { imageDataUrl: image } : {}),
          action: "solution",
          signal,
        }),
      ),
    );
  try {
    return await ask();
  } catch (error) {
    // 못 읽은 답만 한 번 더 — 상류 실패 · 시간 초과는 배관과 처리기가 맡는다
    if (!(error instanceof EnglishExtractUnreadableError)) throw error;
    signal.throwIfAborted();
    return ask();
  }
}
