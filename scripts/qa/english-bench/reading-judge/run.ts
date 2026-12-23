/**
 * 지문 과제 판정 제안 — 실제 모델에 물어 응답 파일을 만드는 러너. 🔴 유료 API 를 부른다.
 *
 *   npx tsx --env-file=.env scripts/qa/english-bench/reading-judge/run.ts --out <저장소 밖 폴더> \
 *     [--models claude-haiku-5-5,gpt-6-luna] [--lanes 4] [--round 1] [--yes]
 *
 * 먼저 호출 수와 어림 비용을 찍는다. `--yes` 가 없거나 키가 없으면 한 번도 부르지 않고 끝난다.
 * 결과: `<out>/<모델>.r<회차>.json` — 채점은 `score.ts`. 같은 요청문으로 받아 둔 것은 다시 사지 않는다(재개).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";
import { ENGLISH_OPENAI_MODEL } from "@/lib/ai/openai";
import type { ReadingJudgeRequest } from "@/lib/english/reading/judge/prompt";

import { estimateTokens } from "../../ai-model-bench/cost";
import { runCli } from "../cli";
import { flag, pool, safeName } from "../util";
import {
  judgeCasesOf,
  judgeResponseFileSchema,
  readJudgeCaseFile,
  requestFingerprint,
  type JudgeCase,
  type JudgeResponseFile,
} from "./cases";

export interface JudgeCandidate {
  model: string;
  vendor: "anthropic" | "openai";
  /** 달러 / 100만 토큰 — 저장소에 적힌 값이다. 부르기 전에 공급자 가격표로 확인한다 */
  price: { input: number; output: number };
}

/**
 * 견줄 후보 — 고른 것이 아니다. 선택은 재 본 뒤에 한다.
 * 단가: Claude 는 `src/lib/concept-blank/scan/usage.ts`(2026-11-03), luna 는 `scripts/qa/concept-photo-bench/report.mjs`.
 */
export const JUDGE_CANDIDATES: readonly JudgeCandidate[] = [
  // 영어 생성이 지금 쓰는 모델
  {
    model: CLAUDE_DEFAULT_MODEL,
    vendor: "anthropic",
    price: { input: 2, output: 10 },
  },
  // 그보다 싼 것 둘
  {
    model: "claude-haiku-5-5",
    vendor: "anthropic",
    price: { input: 0.1, output: 0.5 },
  },
  {
    model: ENGLISH_OPENAI_MODEL,
    vendor: "openai",
    price: { input: 0.1, output: 0.5 },
  },
];

const KEY_NAMES = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
} as const;
const MAX_OUTPUT_TOKENS = 4_000;
/** 답 한 줄과 생각을 합친 어림 — 재 본 값이 아니다 */
const EXPECTED_OUTPUT_TOKENS = 600;
const TIMEOUT_MS = 110_000;

export interface JudgeReply {
  text: string;
  input: number;
  output: number;
}

export function planJudgeRun(
  cases: readonly JudgeCase[],
  { price }: JudgeCandidate,
  done: ReadonlySet<string> = new Set(),
): { calls: number; usd: number } {
  const requests = cases.flatMap(({ id, request }) =>
    request && !done.has(id) ? [request] : [],
  );
  const input = requests.reduce(
    (sum, { system, prompt }) => sum + estimateTokens(system + prompt),
    0,
  );
  return {
    calls: requests.length,
    usd:
      (input * price.input +
        requests.length * EXPECTED_OUTPUT_TOKENS * price.output) /
      1_000_000,
  };
}

/** 물을 것만 부른다 — 하나가 실패해도 나머지는 받고, 실패는 까닭과 함께 따로 적는다 */
export async function collectJudgeResponses(
  cases: readonly JudgeCase[],
  call: (request: ReadingJudgeRequest) => Promise<JudgeReply>,
  lanes: number,
  done: ReadonlySet<string> = new Set(),
) {
  const responses: Record<string, string> = {};
  const errors: Record<string, string> = {};
  const usage = { input: 0, output: 0, calls: 0 };
  await pool(
    cases.flatMap(({ id, request }) =>
      request && !done.has(id)
        ? [
            async () => {
              usage.calls += 1;
              try {
                const reply = await call(request);
                responses[id] = reply.text;
                usage.input += reply.input;
                usage.output += reply.output;
              } catch (error) {
                errors[id] = (error as Error).message.slice(0, 200);
              }
            },
          ]
        : [],
    ),
    lanes,
  );
  return { responses, errors, usage };
}

/** 제품의 영어 배관과 같은 꼴 — Claude 는 규칙과 자료를 한 글로 잇고(`callEnglishClaude`) 강도는 low */
async function callModel(
  { vendor, model }: JudgeCandidate,
  { system, prompt }: ReadingJudgeRequest,
): Promise<JudgeReply> {
  if (vendor === "openai") {
    const { text, usage } = await runCli({
      provider: "openai",
      model,
      system,
      prompt,
      effort: "low",
      timeoutMs: TIMEOUT_MS,
      cwd: process.cwd(),
    });
    return { text, input: usage?.input ?? 0, output: usage?.output ?? 0 };
  }
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!.trim(),
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      output_config: { effort: "low" },
      messages: [{ role: "user", content: `${system}\n\n${prompt}` }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`anthropic HTTP ${response.status}`);
  const result = (await response.json()) as {
    content?: { type: string; text?: string }[];
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  return {
    text: (result.content ?? [])
      .map((part) => (part.type === "text" ? (part.text ?? "") : ""))
      .join(""),
    input: result.usage?.input_tokens ?? 0,
    output: result.usage?.output_tokens ?? 0,
  };
}

async function main() {
  const out = flag("--out");
  if (!out) throw new Error("--out <폴더> 가 필요합니다.");
  const names = flag("--models")?.split(",");
  const unknown = names?.filter(
    (name) => !JUDGE_CANDIDATES.some(({ model }) => model === name),
  );
  if (unknown?.length) throw new Error(`모르는 모델: ${unknown.join(", ")}`);
  const lanes = Number(flag("--lanes") ?? 4);
  const round = Number(flag("--round") ?? 1);
  if (![lanes, round].every((n) => Number.isInteger(n) && n > 0))
    throw new Error("--lanes 와 --round 는 1 이상의 정수입니다.");

  const cases = judgeCasesOf(readJudgeCaseFile());
  const fingerprint = requestFingerprint(cases);
  const runs = JUDGE_CANDIDATES.filter(
    ({ model }) => !names || names.includes(model),
  ).map((candidate) => {
    const file = path.join(out, `${safeName(candidate.model)}.r${round}.json`);
    const kept = existsSync(file)
      ? judgeResponseFileSchema.parse(JSON.parse(readFileSync(file, "utf8")))
      : null;
    if (kept && kept.fingerprint !== fingerprint)
      throw new Error(
        `${file} 은 다른 요청문의 응답입니다. --out 이나 --round 를 바꾸세요.`,
      );
    const done = new Set(Object.keys(kept?.responses ?? {}));
    return {
      candidate,
      file,
      kept,
      done,
      plan: planJudgeRun(cases, candidate, done),
    };
  });
  for (const { candidate, plan } of runs)
    console.log(
      `${candidate.model}: 호출 ${plan.calls}건 · 어림 $${plan.usd.toFixed(3)}`,
    );
  console.log(
    `모두 ${runs.reduce((sum, { plan }) => sum + plan.calls, 0)}건 · 어림 $${runs.reduce((sum, { plan }) => sum + plan.usd, 0).toFixed(3)}`,
  );

  const lacking = [
    ...new Set(runs.map(({ candidate }) => KEY_NAMES[candidate.vendor])),
  ].filter((name) => !process.env[name]?.trim());
  if (lacking.length) {
    console.error(
      `환경 변수가 없습니다: ${lacking.join(", ")}. 부르지 않았습니다.`,
    );
    process.exitCode = 1;
    return;
  }
  if (!process.argv.includes("--yes")) {
    console.log("부르지 않았습니다. 부르려면 --yes 를 붙이세요.");
    return;
  }

  mkdirSync(out, { recursive: true });
  for (const { candidate, file, kept, done } of runs) {
    const got = await collectJudgeResponses(
      cases,
      (request) => callModel(candidate, request),
      lanes,
      done,
    );
    const record: JudgeResponseFile = {
      model: candidate.model,
      fingerprint,
      responses: { ...kept?.responses, ...got.responses },
      errors: got.errors,
      usage: {
        input: (kept?.usage?.input ?? 0) + got.usage.input,
        output: (kept?.usage?.output ?? 0) + got.usage.output,
        calls: (kept?.usage?.calls ?? 0) + got.usage.calls,
      },
    };
    writeFileSync(file, JSON.stringify(record, null, 2), "utf8");
    console.log(
      `${candidate.model}: 받음 ${Object.keys(got.responses).length} · 실패 ${Object.keys(got.errors).length} → ${file}`,
    );
  }
}

if (/reading-judge[\\/]run\.ts$/.test(process.argv[1] ?? "")) void main();
