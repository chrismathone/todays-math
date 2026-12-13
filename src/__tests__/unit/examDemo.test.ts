// @vitest-environment node
/**
 * 기출분석 시연(원장님 2026-12-13 «시연 계정이 기출분석에 올리고 분석하면 미리 한 번 실제로 돌려 저장해 둔 결과를
 * 마치 지금 분석하는 것처럼» · 기출분석 녹화본 재생은 분석 완료까지 30~40초).
 * 가로채는 층은 Claude 전송(`callClaude`)이다 — 엔진 · 저장은 평소 길을 그대로 지나간다. 실호출 금지(가짜 SSE).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));

import { callClaude } from "@/lib/exam-analysis/claudeTransport";
import { holdForExamDemo } from "@/lib/exam-analysis/claudeIntercept";
import { analyzeExam } from "@/lib/exam-analysis/engine";
import {
  appendExamDemo,
  createExamDemoSession,
  examDemoKey,
  examDemoKeysOf,
  examDemoSourceOfPaper,
  readExamDemo,
  withExamDemo,
  type ExamDemoDeps,
} from "@/lib/studio-demo/examDemo.server";
import {
  STUDIO_DEMO_FAST_PACE,
  STUDIO_DEMO_SOURCE_FINAL,
  studioDemoDelayMs,
  STUDIO_DEMO_EXAM_PACE,
  STUDIO_DEMO_EXAM_STEP_HOLD_MS,
} from "@/lib/studio-demo/source";
import type { ExamDemoEntry } from "@/contracts/studioDemo.contract";
import type { AppSettingTable } from "@/lib/journeyThemeStore";

const DEMO = "chrismathone@gmail.com";
const ref = (email = DEMO) => ({
  email,
  paperId: "paper-1",
  scope: { branchId: "b1" },
});

function sse(text: string) {
  const events = [
    {
      type: "message_start",
      message: {
        model: "claude-sonnet-5-5",
        usage: { input_tokens: 1200, output_tokens: 1 },
      },
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text },
    },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: "end_turn" },
      usage: { output_tokens: 3400 },
    },
    { type: "message_stop" },
  ];
  return new Response(
    events
      .map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`)
      .join(""),
    { headers: { "content-type": "text/event-stream" } },
  );
}

const ANALYSIS = JSON.stringify({
  exam_info: { total_questions: 2, total_points: 100 },
  summary: {},
  questions: [
    { question_number: 1, points: 40, difficulty: "2", confidence: 0.9 },
    { question_number: 2, points: 60, difficulty: "3", confidence: 0.9 },
  ],
});

const files = [{ mime: "application/pdf" as const, data: "UERGLWRlbW8=" }];
const analyze = () =>
  analyzeExam({ files, prompt: "시험지를 분석하라", grade: "고1" });

let fetcher: ReturnType<typeof vi.fn>;
let clock = 0;

/** 녹화본을 메모리에 두는 시연 의존 — 시연 원본은 새 PDF */
function demoDeps(stored: ExamDemoEntry[] = []) {
  const waits: number[] = [];
  const deps: ExamDemoDeps & { append: ReturnType<typeof vi.fn> } = {
    sourceOf: vi.fn(async () => STUDIO_DEMO_SOURCE_FINAL),
    read: vi.fn(async () => [...stored]),
    append: vi.fn(async (_sha: string, added: readonly ExamDemoEntry[]) => {
      stored.push(...added);
    }),
    sleep: async (ms) => {
      waits.push(ms);
    },
    now: () => clock,
  };
  return { deps, waits, stored };
}

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  clock = 0;
  fetcher = vi.fn(async () => {
    clock += 20_000;
    return sse(ANALYSIS);
  });
  vi.stubGlobal("fetch", fetcher);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("재생 빠르기(한 곳의 상수)", () => {
  it("문제 추출의 기본 재생 시간은 실제 × 0.2 를 1.5초 ~ 6초로 자른다", () => {
    expect(STUDIO_DEMO_FAST_PACE).toEqual({
      speed: 0.2,
      minMs: 1500,
      maxMs: 6000,
    });
    expect(studioDemoDelayMs(STUDIO_DEMO_FAST_PACE, 3_000)).toBe(1_500);
    expect(studioDemoDelayMs(STUDIO_DEMO_FAST_PACE, 20_000)).toBe(4_000);
    expect(studioDemoDelayMs(STUDIO_DEMO_FAST_PACE, 120_000)).toBe(6_000);
  });
});

describe("단계 머무르기(원장님 «단계가 다 보이도록»)", () => {
  it("첫 녹화에는 기존 1.5초를 쓰고 재생할 때만 각 단계를 길게 보여 준다", async () => {
    const recording = demoDeps();
    await withExamDemo(ref(), holdForExamDemo, recording.deps);
    expect(recording.waits).toEqual([1_500]);

    await withExamDemo(ref(), analyze, recording.deps);
    const replay = demoDeps(recording.stored);
    await withExamDemo(ref(), holdForExamDemo, replay.deps);
    await withExamDemo(
      ref("teacher@example.test"),
      holdForExamDemo,
      replay.deps,
    );
    await holdForExamDemo();
    expect(replay.waits).toEqual([STUDIO_DEMO_EXAM_STEP_HOLD_MS]);
  });

  // 문항 누락으로 한 번 재분석해도 네 단계는 한 번씩만 거친다.
  it.each([
    [1, 3_000],
    [1, 120_000],
    [2, 3_000],
    [2, 120_000],
  ])(
    "기출분석 응답 %i회(녹화당 %i ms)를 네 단계 포함 30~40초에 재생한다",
    (responseCount, recordedMs) => {
      const delay = studioDemoDelayMs(STUDIO_DEMO_EXAM_PACE, recordedMs);
      expect(delay).toBe(5_000);
      const total = 4 * STUDIO_DEMO_EXAM_STEP_HOLD_MS + responseCount * delay;
      expect(total).toBeGreaterThanOrEqual(30_000);
      expect(total).toBeLessThanOrEqual(40_000);
    },
  );
});

describe("녹화 — 녹화본이 없으면 실제로 부르고 남긴다", () => {
  it("시연 계정 + 시연 원본의 첫 분석은 실제 호출 · 응답과 걸린 시간을 녹화본에 덧붙인다", async () => {
    const { deps, stored } = demoDeps();
    const out = await withExamDemo(ref(), analyze, deps);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(out.result.questions).toHaveLength(2);
    expect(deps.append).toHaveBeenCalledTimes(1);
    expect(deps.append.mock.calls[0]![0]).toBe(STUDIO_DEMO_SOURCE_FINAL.sha256);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      ms: 20_000,
      result: { text: ANALYSIS, stopReason: "end_turn" },
    });
  });
});

describe("재생 — 녹화본이 있으면 AI 를 부르지 않는다", () => {
  it("녹화한 응답을 빠르기대로 기다린 뒤 돌려주고, 엔진 결과(저장되는 값)는 실제 분석과 같다", async () => {
    const { deps: recordDeps, stored } = demoDeps();
    const real = await withExamDemo(ref(), analyze, recordDeps);
    fetcher.mockClear();

    const { deps, waits } = demoDeps(stored);
    const replayed = await withExamDemo(ref(), analyze, deps);
    expect(fetcher).not.toHaveBeenCalled();
    expect(waits).toEqual([5_000]);
    expect(replayed).toEqual(real);
    expect(deps.append).not.toHaveBeenCalled();
  });

  it("흘려받는 호출(총평 · 블로그 글)에도 글을 넘긴다", async () => {
    const { deps, stored } = demoDeps();
    await withExamDemo(
      ref(),
      () => callClaude({ prompt: "총평", maxTokens: 10, timeoutMs: 1000 }),
      deps,
    );
    fetcher.mockClear();
    const chunks: string[] = [];
    const { deps: replay, waits } = demoDeps(stored);
    const result = await withExamDemo(
      ref(),
      () =>
        callClaude({
          prompt: "총평",
          maxTokens: 10,
          timeoutMs: 1000,
          onText: (c) => chunks.push(c),
        }),
      replay,
    );
    expect(fetcher).not.toHaveBeenCalled();
    expect(waits).toEqual([5_000]);
    expect(chunks.join("")).toBe(ANALYSIS);
    expect(result.text).toBe(ANALYSIS);
  });
});

describe("다른 계정 · 다른 파일은 무관", () => {
  it("다른 계정은 시연 원본을 알아보지도 않고 평소처럼 부른다", async () => {
    const { deps } = demoDeps([]);
    await withExamDemo(ref("teacher@example.test"), analyze, deps);
    expect(deps.sourceOf).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(deps.append).not.toHaveBeenCalled();
  });

  it("시연 계정이라도 시연 원본이 아닌 시험지는 녹화본을 읽지도 남기지도 않는다", async () => {
    const { deps } = demoDeps([]);
    deps.sourceOf = vi.fn(async () => null);
    await withExamDemo(ref(), analyze, deps);
    expect(deps.read).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(deps.append).not.toHaveBeenCalled();
  });

  it("시연 원본을 알아보다 실패하면 평소처럼 분석한다", async () => {
    const { deps } = demoDeps([]);
    deps.sourceOf = vi.fn(async () => {
      throw new Error("storage down");
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await withExamDemo(ref(), analyze, deps);
    expect(fetcher).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("가로채기는 감싼 흐름 밖으로 새지 않는다", async () => {
    const { deps, stored } = demoDeps();
    await withExamDemo(ref(), analyze, deps);
    fetcher.mockClear();
    await withExamDemo(ref(), async () => undefined, demoDeps(stored).deps);
    await analyze();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe("고르는 차례", () => {
  const request = (prompt: string, system?: string) => ({
    prompt,
    maxTokens: 100,
    timeoutMs: 1000,
    files,
    ...(system ? { system } : {}),
  });
  const entryFor = (prompt: string, text: string, system?: string) => ({
    ...examDemoKeysOf(request(prompt, system)),
    ms: 10_000,
    result: {
      text,
      model: "m",
      stopReason: "end_turn",
      usage: {
        inputTokens: 1,
        outputTokens: 1,
        cacheReadInputTokens: 0,
        cacheCreationInputTokens: 0,
      },
      costNanoUsd: null,
    },
  });
  const send = vi.fn(async () => {
    throw new Error("실제로 보내면 안 된다");
  });

  it("같은 호출이 두 번(재분석)이면 녹화된 차례대로, 세 번째는 쓴 칸을 다시 쓴다", async () => {
    const session = createExamDemoSession({
      entries: [entryFor("p", "첫째"), entryFor("p", "둘째")],
      delay: () => 0,
      sleep: async () => {},
    });
    const texts = [];
    for (let i = 0; i < 3; i++)
      texts.push((await session.intercept(request("p"), send)).text);
    expect(texts).toEqual(["첫째", "둘째", "첫째"]);
  });

  it("지시문만 달라지면(시험지 메타 · 주변 학교 자료) 같은 종류의 칸을 차례대로 쓰고, 종류가 다르면 실제로 보낸다", async () => {
    const session = createExamDemoSession({
      entries: [entryFor("옛 지시", "녹화", "총평")],
      delay: () => 0,
      sleep: async () => {},
    });
    expect(
      (await session.intercept(request("새 지시", "총평"), send)).text,
    ).toBe("녹화");
    const real = vi.fn(async () => ({
      ...entryFor("x", "실제").result,
      elapsedMs: 5,
    }));
    expect(
      (await session.intercept(request("새 지시", "다른 에이전트"), real)).text,
    ).toBe("실제");
    expect(session.recorded()).toHaveLength(1);
  });

  it("열쇠에는 시간 제한 · 신호가 들지 않는다", () => {
    expect(examDemoKeysOf({ ...request("p"), timeoutMs: 1 })).toEqual(
      examDemoKeysOf({
        ...request("p"),
        timeoutMs: 99_000,
        signal: new AbortController().signal,
      }),
    );
  });
});

describe("녹화본 저장소(app_setting)", () => {
  const table = (initial?: unknown) => {
    let value = initial;
    const t = {
      findUnique: vi.fn(async () =>
        value === undefined
          ? null
          : { key: "", value, updatedAt: new Date(0), updatedById: null },
      ),
      upsert: vi.fn(async (args: { create: { value: object } }) => {
        value = args.create.value;
        return { key: "", value, updatedAt: new Date(0), updatedById: null };
      }),
    };
    return t as unknown as AppSettingTable & typeof t;
  };
  const entry = (content: string): ExamDemoEntry => ({
    kind: "a".repeat(64),
    content: content.repeat(64),
    ms: 1000,
    result: {
      text: "t",
      model: "m",
      stopReason: "end_turn",
      usage: {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadInputTokens: 0,
        cacheCreationInputTokens: 0,
      },
      costNanoUsd: null,
    },
  });

  it("열쇠는 64자 안이고 문제 추출 녹화본과 겹치지 않는다", () => {
    const key = examDemoKey(STUDIO_DEMO_SOURCE_FINAL.sha256);
    expect(key.length).toBeLessThanOrEqual(64);
    expect(key.startsWith("exam-demo:")).toBe(true);
  });

  it("덧붙일 때 다시 읽어 합치고, 이미 있는 호출은 더하지 않는다", async () => {
    const t = table({ entries: [entry("b")] });
    await appendExamDemo("5".repeat(64), [entry("b"), entry("c")], t);
    expect(await readExamDemo("5".repeat(64), t)).toEqual([
      entry("b"),
      entry("c"),
    ]);
  });

  it("모양이 틀리면 빈 녹화본이다", async () => {
    expect(await readExamDemo("5".repeat(64), table({ nope: 1 }))).toEqual([]);
  });
});

describe("시험지 원본 → 시연 원본", () => {
  it("PDF 만 지문을 세고, 한 번 센 키는 다시 내려받지 않는다", async () => {
    const read = vi.fn(async (key: string) => ({
      key,
      bytes: new Uint8Array(1),
      mime: "application/pdf" as const,
      sha256: key.includes("demo")
        ? STUDIO_DEMO_SOURCE_FINAL.sha256
        : "0".repeat(64),
    }));
    const storage = {
      bucket: "b",
      createUploadUrl: vi.fn(),
      createReadUrl: vi.fn(),
      remove: vi.fn(),
      read,
    };
    const fileUrls =
      "exam-analysis/none/cover.png,exam-analysis/none/demo-paper.pdf";
    const findPaper = vi.fn(async () => ({ fileUrls }));
    const found = await examDemoSourceOfPaper(ref(), { storage, findPaper });
    expect(found).toBe(STUDIO_DEMO_SOURCE_FINAL);
    expect(read).toHaveBeenCalledTimes(1);
    await examDemoSourceOfPaper(ref(), { storage, findPaper });
    expect(read).toHaveBeenCalledTimes(1);
  });
});
