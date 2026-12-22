/** 그림 여러 장을 파이썬 한 번으로 그린다. 치수가 하나라도 빠지면 그 문항은 안 쓴다. */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import {
  substituteLabels,
  withLabelMetrics,
} from "../../../../src/lib/figure/mathjaxSubstitute";
import { unsafeSvgReason } from "../../../../src/lib/textbook/snapshotFromProblem";
import { sha } from "./keys";

export type Drawn = { svg: string } | { error: string };
/** 한 장이 이만큼 걸리면 그 스펙은 버리고 엔진을 새로 띄운다. */
const DRAW_TIMEOUT_MS = 15_000;

/** 렌더러 여럿에 나눠 준다. 한 프로세스가 35MB 안팎이라 메모리보다 CPU 가 정한다. */
const LANES = 4;
export function openFigureBatch(cache?: string) {
  const lanes = Array.from({ length: LANES }, () => openLane(cache));
  let turn = 0;
  return {
    draw: (spec: Record<string, unknown>) => lanes[turn++ % LANES]!.draw(spec),
    close: () => lanes.forEach((lane) => lane.close()),
  };
}

/** `cache` 폴더를 주면 엔진의 답(조판 전)을 스펙 지문으로 남긴다 — 도형 엔진을 고쳤으면 폴더를 비운다. */
function openLane(cache?: string) {
  if (cache) mkdirSync(cache, { recursive: true });
  type Job = { input: string; done: (line: string) => void };
  let queue: Job[] = [];
  let busy: Job | null = null;
  let timer: NodeJS.Timeout | undefined;
  let child: ReturnType<typeof start> | null = null;
  function start() {
    const p = spawn(
      process.env.PYTHON_BIN ?? "python",
      ["scripts/figure/render_batch.py"],
      {
        env: { ...process.env, PYTHONIOENCODING: "utf-8" },
        stdio: ["pipe", "pipe", "inherit"],
      },
    );
    createInterface({ input: p.stdout }).on("line", (line) => {
      if (p === child) settle(line);
    });
    p.on("close", () => {
      if (p !== child) return;
      child = null;
      if (busy) settle(JSON.stringify({ error: "engine-exited" }));
    });
    p.stdin.on("error", () => undefined);
    return p;
  }
  function settle(line: string) {
    clearTimeout(timer);
    const job = busy;
    busy = null;
    job?.done(line);
    next();
  }
  // 한 장씩 보낸다 — 멈춘 스펙이 어느 것인지 알아야 그것만 버릴 수 있다.
  function next() {
    if (busy || !queue.length) return;
    busy = queue.shift()!;
    child ??= start();
    timer = setTimeout(() => {
      const stuck = child;
      child = null;
      stuck?.kill("SIGKILL");
      settle(JSON.stringify({ error: "timeout" }));
    }, DRAW_TIMEOUT_MS);
    child.stdin.write(`${busy.input}\n`);
  }
  return {
    async draw(spec: Record<string, unknown>): Promise<Drawn> {
      const input = JSON.stringify(withLabelMetrics(spec, true));
      if (Buffer.byteLength(input) > 64 * 1024) return { error: "too-large" };
      const saved = cache && path.join(cache, `${sha(input)}.json`);
      const hit = saved && existsSync(saved);
      const line = hit
        ? readFileSync(saved, "utf8")
        : await new Promise<string>((done) => {
            queue.push({ input, done });
            next();
          });
      if (saved && !hit && !/"error": ?"(?:engine-exited|timeout)"/.test(line))
        writeFileSync(saved, line);
      const out = JSON.parse(line) as { svg?: string; error?: string };
      if (!out.svg) return { error: out.error ?? "empty" };
      const laid = substituteLabels(out.svg);
      if (laid.unresolved.length) return { error: "label-typeset" };
      const unsafe = unsafeSvgReason(laid.svg);
      return unsafe ? { error: `unsafe: ${unsafe}` } : { svg: laid.svg };
    },
    close() {
      queue = [];
      child?.stdin.end();
    },
  };
}
