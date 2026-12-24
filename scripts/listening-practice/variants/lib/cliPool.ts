/**
 * 구독 CLI(`claude -p` · `codex exec`)를 부르는 자리 — 동시 수 · 메모리 · 시간 초과 · 한도를 한곳에서 지킨다.
 * 🔴 API 열쇠를 넘기지 않는다(환경은 `subscriptionEnvironment` 가 고른 것만). 한도에 닿으면 멈추고 다른 길로 가지 않는다.
 */
import { execFile, spawn } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { subscriptionEnvironment } from "../../../../src/lib/dev-ai/cli-process";
import { BANK_SHARED_DIR } from "./paths";

const JUDGE_BY_CLAUDE = path.join(BANK_SHARED_DIR, "judge-by-claude");

/** 사용 한도 — 다시 하지 않고 멈춘다. */
export class UsageLimitError extends Error {}

const LIMIT_WORDS =
  /usage limit|hit your (?:\w+ )?limit|limit reached|limit will reset|rate_limit|too many requests|out of (?:extra )?usage/i;
export const isLimitText = (text: string) => LIMIT_WORDS.test(text);

/** 이 Mac 은 원장님이 쓰고 계신다 — 여유가 이 아래면 새로 띄우지 않는다. */
export const MIN_FREE_MEMORY_PERCENT = 25;
/** 동시에 여섯을 넘기려면 이만큼 비어 있어야 한다. */
export const ROOMY_MEMORY_PERCENT = 50;
export const parseFreePercent = (text: string): number | null => {
  const match = /free percentage:\s*(\d+)%/.exec(text);
  return match ? Number(match[1]) : null;
};
const freeMemory = () =>
  new Promise<number | null>((resolve) =>
    execFile("/usr/bin/memory_pressure", ["-Q"], (error, stdout) =>
      resolve(error ? null : parseFreePercent(stdout)),
    ),
  );
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const children = new Set<number>();
const killAll = () => {
  for (const pid of children)
    try {
      process.kill(-pid, "SIGKILL");
    } catch {
      /* 이미 끝났다 */
    }
};
process.once("exit", killAll);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
  process.once(signal, () => process.exit(130));

export class CliPool {
  private active = 0;
  /** 메모리를 기다리며 자리만 잡고 있는 것. */
  private held = 0;
  private waiting: (() => void)[] = [];
  /** 한도에 닿은 쪽 — 하나가 닿아도 다른 쪽은 계속 쓴다. */
  private readonly stopped = new Map<string, UsageLimitError>();
  readonly calls: {
    kind: string;
    seconds: number;
    outputTokens: number;
    inputTokens?: number;
  }[] = [];

  constructor(readonly limit: number) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 10)
      throw new Error("동시 수는 1 ~ 10 입니다.");
  }

  private async run(
    kind: string,
    command: string,
    args: string[],
    input: string,
    timeoutMs: number,
  ): Promise<{ stdout: string; stderr: string; code: number | null }> {
    if (this.active >= this.limit)
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    else this.active++;
    const cwd = mkdtempSync(path.join(tmpdir(), "listening-bank-"));
    try {
      for (;;) {
        const stopped = this.stopped.get(kind);
        if (stopped) throw stopped;
        const free = await freeMemory();
        // 여섯을 넘겨 도는 것은 여유가 넉넉할 때만.
        const need =
          this.active - this.held > 6
            ? ROOMY_MEMORY_PERCENT
            : MIN_FREE_MEMORY_PERCENT;
        if (free === null || free >= need) break;
        console.log(`  메모리 여유 ${free}% — 기다립니다.`);
        this.held++;
        await sleep(20_000);
        this.held--;
      }
      return await new Promise((resolve, reject) => {
        const child = spawn(command, args, {
          cwd,
          env: subscriptionEnvironment(process.env) as NodeJS.ProcessEnv,
          detached: true,
          stdio: ["pipe", "pipe", "pipe"],
        });
        const pid = child.pid;
        if (pid) children.add(pid);
        let stdout = "";
        let stderr = "";
        const timer = setTimeout(() => {
          try {
            if (pid) process.kill(-pid, "SIGKILL");
          } catch {
            /* 이미 끝났다 */
          }
          reject(new Error(`${kind} 시간 초과`));
        }, timeoutMs);
        child.stdout.setEncoding("utf8").on("data", (d: string) => {
          stdout += d;
        });
        child.stderr.setEncoding("utf8").on("data", (d: string) => {
          stderr += d;
        });
        child.stdin.on("error", () => {});
        child.once("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.once("close", (code) => {
          clearTimeout(timer);
          if (pid) children.delete(pid);
          resolve({ stdout, stderr, code });
        });
        child.stdin.end(input);
      });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }

  private stop(kind: string, text: string): never {
    const error =
      this.stopped.get(kind) ??
      new UsageLimitError(
        `${kind} 사용 한도에 닿았습니다: ${text.replace(/\s+/g, " ").slice(0, 300)}`,
      );
    this.stopped.set(kind, error);
    throw error;
  }

  /** 글을 쓰는 쪽 — 도구 · 설정 · 기억 없이. 모델을 정해 부르면 생각의 깊이는 그 모델의 기본이다. */
  async claude(system: string, user: string, model?: string): Promise<string> {
    const started = Date.now();
    const result = await this.run(
      "claude",
      "claude",
      [
        "-p",
        "--model",
        model ?? "opus",
        ...(model ? [] : ["--effort", "medium"]),
        "--tools",
        "",
        "--setting-sources",
        "",
        "--strict-mcp-config",
        "--disable-slash-commands",
        "--no-session-persistence",
        "--output-format",
        "json",
        "--system-prompt",
        system,
      ],
      user,
      15 * 60_000,
    );
    let parsed: {
      is_error?: boolean;
      result?: string;
      usage?: {
        output_tokens?: number;
        input_tokens?: number;
        cache_creation_input_tokens?: number;
        cache_read_input_tokens?: number;
      };
    } = {};
    try {
      parsed = JSON.parse(result.stdout) as typeof parsed;
    } catch {
      /* 아래에서 실패로 */
    }
    const failed =
      result.code !== 0 || parsed.is_error || typeof parsed.result !== "string";
    if (failed) {
      const text = `${parsed.result ?? result.stdout} ${result.stderr}`;
      if (isLimitText(text)) this.stop("claude", text);
      throw new Error(`claude 실패(${result.code}): ${text.slice(0, 300)}`);
    }
    this.calls.push({
      kind: "claude",
      seconds: (Date.now() - started) / 1000,
      outputTokens: parsed.usage?.output_tokens ?? 0,
      inputTokens:
        (parsed.usage?.input_tokens ?? 0) +
        (parsed.usage?.cache_creation_input_tokens ?? 0) +
        (parsed.usage?.cache_read_input_tokens ?? 0),
    });
    return parsed.result!;
  }

  /** 부른 수와 토큰 — 구독 한도를 어림하는 데 쓴다. */
  /** 지금 도는(기다리는 것은 빼고) 부름의 수. */
  get busy() {
    return this.active;
  }

  summary(): string {
    const one = (kind: string) => {
      const calls = this.calls.filter((c) => c.kind === kind);
      const sum = (pick: (c: (typeof calls)[number]) => number) =>
        calls.reduce((n, c) => n + pick(c), 0);
      return `${kind} ${calls.length}번 · 넣은 글 ${sum((c) => c.inputTokens ?? 0)} · 답 ${sum((c) => c.outputTokens)}토큰 · ${Math.round(sum((c) => c.seconds))}초`;
    };
    return `부른 수: ${one("claude")} / ${one("codex")}`;
  }

  /**
   * 판정(정답 없는 풀이 · 겹침 찾기) — Codex 로 하고, 한도에 닿으면 멈추지 않고 Claude 의 새 호출로 이어 간다
   * (2026-12-22 원장님 «문제는 클로드로»). 원고를 쓴 대화와는 따로이고 넘기는 글은 `prompt` 뿐이다. 어느 쪽이 했는지 돌려준다.
   */
  async judge(
    prompt: string,
    schema: object,
  ): Promise<{ text: string; by: "codex" | "claude" }> {
    // Codex 사용량이 정한 선에 닿으면 이 파일을 둔다 — 도는 중에도 다음 부름부터 Claude 가 푼다.
    if (!existsSync(JUDGE_BY_CLAUDE))
      try {
        return { text: await this.codex(prompt, schema), by: "codex" };
      } catch (error) {
        if (!(error instanceof UsageLimitError)) throw error;
        if (!this.told)
          console.log(`${error.message}\n  판정을 Claude 로 이어 갑니다.`);
        this.told = true;
      }
    const text = await this.claude(
      "당신은 시험 문항을 검토하는 사람입니다. 글만 읽고 판단하고, 요청받은 꼴의 JSON 하나만 답합니다.",
      `${prompt}\n\n답은 아래 JSON 스키마를 따르는 JSON 하나만(설명 · 울타리 없이):\n${JSON.stringify(schema)}`,
    );
    return { text: JSON.stringify(jsonFrom(text)), by: "claude" };
  }
  private told = false;

  /** 푸는 쪽 — 다른 회사 모델. 답의 꼴을 강제한다. */
  async codex(
    prompt: string,
    schema: object,
    options: { model?: string; effort?: string; extra?: string[] } = {},
  ): Promise<string> {
    const started = Date.now();
    const dir = mkdtempSync(path.join(tmpdir(), "listening-bank-answer-"));
    try {
      const schemaFile = path.join(dir, "schema.json");
      const answerFile = path.join(dir, "answer.json");
      writeFileSync(schemaFile, JSON.stringify(schema));
      const result = await this.run(
        "codex",
        "codex",
        [
          "exec",
          "-m",
          options.model ?? "gpt-6.2-sol",
          "-s",
          "read-only",
          "--skip-git-repo-check",
          "--ephemeral",
          "-c",
          `model_reasoning_effort="${options.effort ?? "medium"}"`,
          ...(options.extra ?? []),
          "--output-schema",
          schemaFile,
          "-o",
          answerFile,
          "--json",
          "-",
        ],
        prompt,
        20 * 60_000,
      );
      let answer = "";
      try {
        answer = readFileSync(answerFile, "utf8");
      } catch {
        /* 아래에서 실패로 */
      }
      if (result.code !== 0 || !answer.trim()) {
        const text = `${result.stdout.slice(-1500)} ${result.stderr.slice(-500)}`;
        if (isLimitText(text)) this.stop("codex", text);
        throw new Error(`codex 실패(${result.code}): ${text.slice(-400)}`);
      }
      const tokens = [
        ...result.stdout.matchAll(/"output_tokens":(\d+)/g),
      ].reduce((n, m) => n + Number(m[1]), 0);
      this.calls.push({
        kind: "codex",
        seconds: (Date.now() - started) / 1000,
        outputTokens: tokens,
        inputTokens: [
          ...result.stdout.matchAll(/"input_tokens":(\d+)/g),
        ].reduce((n, m) => n + Number(m[1]), 0),
      });
      return answer;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

/** 답 글에서 JSON 하나 — 앞뒤에 붙은 말과 울타리를 벗긴다. */
export function jsonFrom(text: string): unknown {
  const start = text.search(/[[{]/);
  const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (start < 0 || end <= start) throw new Error("답에 JSON 이 없습니다.");
  return JSON.parse(text.slice(start, end + 1));
}
