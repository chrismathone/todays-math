import "server-only";

import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import type { AppSettingTable } from "@/lib/journeyThemeStore";
import {
  EXAM_DEMO_MAX_ENTRIES,
  ExamDemoRecordingSchema,
  type ExamDemoEntry,
} from "@/contracts/studioDemo.contract";
import {
  runWithExamClaudeInterceptor,
  type ExamClaudeInterceptor,
} from "@/lib/exam-analysis/claudeIntercept";
import type {
  ExamClaudeRequest,
  ExamClaudeResult,
} from "@/lib/exam-analysis/claudeTransport";
import { findScopedPaperAnySubject } from "@/lib/exam-analysis/papers.server";
import {
  examFileStorage,
  parseStoredFileKeys,
  type ExamFileStorage,
} from "@/lib/exam-analysis/storage";
import { isStudioDemoAccount } from "./accounts";
import {
  findStudioDemoSource,
  STUDIO_DEMO_EXAM_PACE,
  STUDIO_DEMO_EXAM_RECORD_STEP_HOLD_MS,
  STUDIO_DEMO_EXAM_STEP_HOLD_MS,
  studioDemoDelayMs,
  STUDIO_DEMO_SOURCES,
  type StudioDemoSource,
} from "./source";

/**
 * 기출분석 시연(원장님 2026-12-13 «시연 계정이 기출분석에 올리고 분석하면, 미리 한 번 실제로 돌려 저장해 둔 결과를
 * 마치 지금 분석하는 것처럼 속도를 맞춰»). 문제 추출 시연(`components/unified/studioDemo.ts`)과 같은 원리를 서버에 짓는다.
 *
 *   - 시연 계정(`isStudioDemoAccount`) + 그 시험지의 원본 파일 지문이 시연 원본(`source.ts`)과 같을 때만 켠다.
 *   - 켜지면 이 요청의 흐름에서 Claude 전송(`callClaude`)만 갈린다(`claudeIntercept.ts`):
 *       ① 녹화본에 같은 호출이 있으면 설정된 재생 시간 뒤에 그때의 결과를 돌려준다.
 *       ② 없으면 실제로 부르고, 성공한 결과를 걸린 시간과 함께 녹화본에 덧붙인다(첫 실행이 곧 녹화다).
 *     지시문 만들기 · 결과 읽기 · 누락 검사 · 저장 · 사용량 기록은 평소 길을 그대로 지나간다 — 저장된 결과는 진짜와 같다.
 *   - 화면에는 아무것도 더하지 않는다.
 *   - 녹화본은 `app_setting` «exam-demo:{지문}» 한 칸(새 표 없음).
 */

/** `app_setting` 열쇠(64자 안) — 값은 `{ entries }`. 시연 원본의 지문마다 한 칸. */
export const examDemoKey = (sha256: string) =>
  `exam-demo:${sha256.slice(0, 52)}`;

const settingTable = (): AppSettingTable =>
  (db as unknown as { appSetting: AppSettingTable }).appSetting;

const errorCode = (error: unknown) =>
  typeof error === "object" && error && "code" in error
    ? String((error as { code: unknown }).code)
    : "";

const sha256Hex = (text: string) =>
  createHash("sha256").update(text).digest("hex");

/** 녹화본 — 없거나 · 표가 없거나(P2021) · 모양이 틀리면 빈 녹화본(그때 시연은 실제 분석으로 흘러가며 녹화된다). */
export async function readExamDemo(
  sha256: string,
  table: AppSettingTable = settingTable(),
): Promise<ExamDemoEntry[]> {
  let value: unknown;
  try {
    value = (await table.findUnique({ where: { key: examDemoKey(sha256) } }))
      ?.value;
  } catch (error) {
    if (errorCode(error) === "P2021") return [];
    throw error;
  }
  const parsed = ExamDemoRecordingSchema.safeParse(value);
  return parsed.success ? parsed.data.entries : [];
}

/**
 * 새로 녹화한 칸을 덧붙인다 — 쓰기 직전에 다시 읽어 합친다(총평 · 메타처럼 겹쳐 도는 요청이 서로의 녹화를 덮지 않게).
 * 같은 호출(종류 + 지시문)이 이미 그만큼 있으면 더하지 않는다. 상한을 넘는 칸은 버린다.
 */
export async function appendExamDemo(
  sha256: string,
  added: readonly ExamDemoEntry[],
  table: AppSettingTable = settingTable(),
): Promise<void> {
  if (!added.length) return;
  const current = await readExamDemo(sha256, table);
  const entries = [...current];
  const countOf = (list: readonly ExamDemoEntry[], entry: ExamDemoEntry) =>
    list.filter((e) => e.kind === entry.kind && e.content === entry.content)
      .length;
  const seen: ExamDemoEntry[] = [];
  for (const entry of added) {
    seen.push(entry);
    // 한 요청 안에서 같은 호출을 두 번(재분석) 녹화했으면 두 칸 다 둔다 — 이미 있는 만큼은 더하지 않는다.
    if (countOf(seen, entry) > countOf(current, entry)) entries.push(entry);
  }
  if (entries.length === current.length) return;
  const key = examDemoKey(sha256);
  const value = { entries: entries.slice(0, EXAM_DEMO_MAX_ENTRIES) };
  await table.upsert({
    where: { key },
    create: { key, value, updatedById: null },
    update: { value, updatedById: null },
  });
}

/**
 * 호출 하나의 열쇠. `kind` 는 호출의 종류 — 모델 · 시스템 지시 · 출력 상한 · 깊이 · 구조화 스키마 · 보낸 파일의 지문.
 * `content` 는 지시문. 시간 제한 · 끊기 신호 · 흘려받기 함수는 넣지 않는다(매번 같아도 뜻이 없다).
 */
export function examDemoKeysOf(request: ExamClaudeRequest) {
  const kind = sha256Hex(
    JSON.stringify({
      model: request.model ?? null,
      system: request.system ?? null,
      maxTokens: request.maxTokens,
      effort: request.effort ?? "low",
      jsonSchema: request.jsonSchema ?? null,
      files: (request.files ?? []).map((file) =>
        sha256Hex(`${file.mime}:${file.data}`),
      ),
    }),
  );
  return { kind, content: sha256Hex(request.prompt) };
}

const abortError = () => new DOMException("작업 취소", "AbortError");

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * 요청 하나의 재생기. 고르는 차례:
 *   ① 같은 종류 + 같은 지시문의 아직 안 쓴 칸(재분석처럼 같은 호출이 두 번이면 녹화된 차례대로)
 *   ② 같은 종류 + 같은 지시문의 쓴 칸(다시 보낸 같은 호출)
 *   ③ 같은 종류의 아직 안 쓴 칸을 녹화된 차례대로 — 지시문에 시험지 메타 · 주변 학교 자료처럼 그때그때 다른 글이
 *      섞여도 같은 시험지 · 같은 호출이면 재생한다(파일 지문이 종류에 들어 있다).
 */
export function createExamDemoSession({
  entries: initial,
  delay,
  sleep = wait,
  now = () => performance.now(),
}: {
  entries: readonly ExamDemoEntry[];
  /** 녹화된 실제 시간(ms) → 기다릴 시간(ms) */
  delay: (recordedMs: number) => number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  now?: () => number;
}) {
  const entries = [...initial];
  const used = new Set<number>();
  const recorded: ExamDemoEntry[] = [];

  function pick(kind: string, content: string) {
    const same = (index: number) =>
      entries[index]!.kind === kind && entries[index]!.content === content;
    const indexes = entries.map((_, index) => index);
    return (
      indexes.find((index) => same(index) && !used.has(index)) ??
      indexes.find((index) => same(index)) ??
      indexes.find(
        (index) => entries[index]!.kind === kind && !used.has(index),
      ) ??
      null
    );
  }

  const intercept: ExamClaudeInterceptor = async (request, send) => {
    const { kind, content } = examDemoKeysOf(request);
    const index = pick(kind, content);
    if (index !== null) {
      used.add(index);
      const entry = entries[index]!;
      const ms = Math.round(delay(entry.ms));
      await sleep(ms, request.signal);
      // 흘려받는 쪽(블로그 글 · 총평)도 평소처럼 글을 받는다 — 한 번에.
      if (entry.result.text) request.onText?.(entry.result.text);
      return {
        ...entry.result,
        usage: { ...entry.result.usage },
        elapsedMs: ms,
      } satisfies ExamClaudeResult;
    }
    const startedAt = now();
    const result = await send();
    const entry: ExamDemoEntry = {
      kind,
      content,
      ms: Math.min(900_000, Math.max(0, Math.round(now() - startedAt))),
      result: {
        text: result.text,
        model: result.model,
        stopReason: result.stopReason,
        usage: { ...result.usage },
        costNanoUsd: result.costNanoUsd,
      },
    };
    entries.push(entry);
    used.add(entries.length - 1);
    recorded.push(entry);
    return result;
  };

  return { intercept, recorded: () => [...recorded] };
}

/**
 * 시험지 원본 키 → 지문. 올린 파일의 키는 한 번 쓰고 바뀌지 않는다(새 키는 uuid) — 한 번 센 것은 이 인스턴스에서 다시
 * 내려받지 않는다. 시연 계정의 요청만 여기까지 온다.
 */
const shaOfKey = new Map<string, string>();
const SHA_CACHE_LIMIT = 500;

export type ExamDemoPaperRef = {
  email: string;
  paperId: string;
  scope: { branchId?: string } | null;
};

/** 시험지 원본 가운데 시연 원본이 있으면 그 원본 — 크기가 맞는 PDF 만 지문을 센다. */
export async function examDemoSourceOfPaper(
  ref: Pick<ExamDemoPaperRef, "paperId" | "scope">,
  {
    storage = examFileStorage(),
    findPaper = findScopedPaperAnySubject,
    sources = STUDIO_DEMO_SOURCES,
  }: {
    storage?: ExamFileStorage | null;
    findPaper?: (
      scope: ExamDemoPaperRef["scope"],
      id: string,
    ) => Promise<{ fileUrls: string } | null>;
    sources?: readonly StudioDemoSource[];
  } = {},
): Promise<StudioDemoSource | null> {
  if (!storage) return null;
  const paper = await findPaper(ref.scope, ref.paperId);
  const keys = paper ? parseStoredFileKeys(paper.fileUrls) : null;
  for (const key of keys ?? []) {
    if (!key.toLowerCase().endsWith(".pdf")) continue;
    let sha = shaOfKey.get(key);
    if (!sha) {
      const file = await storage.read(key);
      sha = file.sha256;
      if (shaOfKey.size >= SHA_CACHE_LIMIT) shaOfKey.clear();
      shaOfKey.set(key, sha);
    }
    const source = findStudioDemoSource(sha, sources);
    if (source) return source;
  }
  return null;
}

export type ExamDemoDeps = {
  sourceOf?: (
    ref: Pick<ExamDemoPaperRef, "paperId" | "scope">,
  ) => Promise<StudioDemoSource | null>;
  read?: (sha256: string) => Promise<ExamDemoEntry[]>;
  append?: (sha256: string, added: readonly ExamDemoEntry[]) => Promise<void>;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  now?: () => number;
};

/**
 * 기출분석 라우트의 몸통을 감싼다. 시연 계정 + 시연 원본이면 그 안의 Claude 호출을 녹화본으로 답하고(없으면 녹화),
 * 아니면 아무것도 하지 않고 `run` 을 그대로 부른다. 시연을 알아보다 실패해도 분석은 평소처럼 돈다.
 */
export async function withExamDemo<T>(
  ref: ExamDemoPaperRef,
  run: () => Promise<T>,
  deps: ExamDemoDeps = {},
): Promise<T> {
  if (!isStudioDemoAccount(ref.email)) return run();
  let source: StudioDemoSource | null = null;
  let entries: ExamDemoEntry[] = [];
  try {
    source = await (deps.sourceOf ?? examDemoSourceOfPaper)(ref);
    if (source) entries = await (deps.read ?? readExamDemo)(source.sha256);
  } catch (error) {
    console.warn(
      "[기출분석 시연] 시연 원본을 확인하지 못했습니다(평소처럼 분석):",
      error instanceof Error ? error.message : error,
    );
    source = null;
  }
  if (!source) return run();
  // 원본에 녹화된 응답이 없으면 첫 녹화다. 단계 대기는 기본 분석에서만 사용한다.
  const stepMs = entries.length
    ? STUDIO_DEMO_EXAM_STEP_HOLD_MS
    : STUDIO_DEMO_EXAM_RECORD_STEP_HOLD_MS;
  const sleep = deps.sleep ?? wait;
  const session = createExamDemoSession({
    entries,
    delay: (ms) => studioDemoDelayMs(STUDIO_DEMO_EXAM_PACE, ms),
    sleep,
    now: deps.now,
  });
  try {
    return await runWithExamClaudeInterceptor(
      { intercept: session.intercept, holdStep: () => sleep(stepMs) },
      run,
    );
  } finally {
    const added = session.recorded();
    if (added.length)
      await (deps.append ?? appendExamDemo)(source.sha256, added).catch(
        (error: unknown) =>
          console.error(
            "[기출분석 시연] 녹화본을 저장하지 못했습니다:",
            error instanceof Error ? error.message : error,
          ),
      );
  }
}
