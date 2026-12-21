/**
 * 판정을 적는다 — 해시는 손으로 옮기지 않는다: 이 도구가 **지금 파일**에서 읽어 판정 줄에 묶는다.
 *
 *   그린 쪽:  npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --by draw   --who codex <코드> <n> <판정> "<까닭>" [--gap "<엔진에 모자란 것>"]
 *   검수 쪽:  npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --by review --who opus  <코드> <n> <판정> "<까닭>" [--gap "…"]
 *   풀이:     npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --solve --who opus <코드> "<푼 답>" "<까닭>"
 *             — 푼 답을 **정답을 보여 주기 전에** 첫 답 줄로 적는다(`kind: "answer"`). 글자 꼴이 출판사 정답과 같으면
 *               «일치»로 적고 끝. 다르면 «미정»(`match: null`)으로 적은 **뒤에** 출판사 정답을 보여 준다.
 *   판정:     npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --solve --match yes|no --who opus <코드> "<까닭>"
 *             — 미정인 첫 답에만 붙는다(`kind: "match"`). 새 답을 받지 않는다 — 답을 주면 첫 답과 같아야 한다.
 *             같은 그림 · 본문으로 첫 답이 이미 있으면 다시 풀지 않는다(«정답을 보고 다시 부르면 일치»가 안 되게).
 *   재풀이:   npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --retry --who <다른 손> <코드> "<푼 답>" "<까닭>"
 *   판정:     npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --retry --match yes|no --who <같은 손> <코드> "<까닭>"
 *   꾸러미:   npx tsx scripts/qa/scan-redraw/verdict.ts <묶음> --pack      → <묶음>/review/ (검수 쪽이 보는 것만)
 *
 * 판정은 «통과 · 고침 필요 · 못 그림 · 글로 옮김» 넷(`batchFormat.ts`). 통과는 f<n>.svg, 글로 옮김은 f<n>.text.md 의 해시에 묶인다.
 * 통과를 적으려면 기계 문(`gate.jsonl`)이 그 바이트에 «걸림 없음»이어야 한다 — 걸렸는데 통과면 거절한다(사람이 기계 문을 덮지 않는다).
 * 글로 옮김도 같다 — 기계 문이 그 글을 본문에 넣어 제품 렌더 경로로 그려 본 줄이 «걸림 없음»이어야 한다.
 * 풀이 줄은 출판사 정답을 batch.json 에서 읽어 같이 적는다 — 꼴이 다른 같은 답(⑤ 와 5 · $\frac12$ 와 1/2)은 검수 쪽이 `--match` 로 정한다.
 * 꾸러미(`review/`)에는 발문(글로 옮김을 넣은 본문) · 나란히 PNG · 글로 옮김 글과 `todo.md` 가 들어간다.
 * `todo.md` 에는 지금 바이트로 남은 검수 · 풀이 · 재풀이 작업만 적는다(판정의 내용과 정답은 적지 않는다).
 */
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmdirSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import {
  type SolveLine,
  type SolveView,
  type Verdict,
  type VerdictLine,
  VERDICTS,
  answerForm,
  canAddRetry,
  fileSha256,
  hasSolvedBy,
  isRetryDecision,
  itemDir,
  keyOf,
  lastVerdicts,
  readBatch,
  readJsonl,
  resolveSolve,
  sha256Of,
  solvesForView,
  unknownHand,
} from "./batchFormat";
import type { GateResult } from "./gate";
import { composeTextConversion } from "./textConversion";

export function verdictFileOf(by: "draw" | "review") {
  return by === "draw" ? "draw-verdicts.jsonl" : "review-verdicts.jsonl";
}

/** 판정 한 줄을 짓는다 — 지금 파일의 해시 · 기계 문을 본다. 거절이면 까닭(string). */
export function composeVerdict(input: {
  code: string;
  n: number;
  verdict: Verdict;
  why: string;
  gap?: string;
  by: string;
  svgSha: string | null;
  textSha: string | null;
  gate: GateResult | undefined;
  at: string;
}): VerdictLine | string {
  if (!VERDICTS.includes(input.verdict))
    return `판정은 ${VERDICTS.join(" · ")} 가운데 하나다`;
  if (!input.why.trim()) return "까닭을 적는다(무엇을 봤나)";
  let sha: string | null = null;
  if (input.verdict === "통과") {
    if (!input.svgSha) return "f<n>.svg 가 없다";
    if (!input.gate || input.gate.sha256 !== input.svgSha)
      return "기계 문을 이 바이트로 다시 돌린다(gate.ts)";
    if (input.gate.flags.length)
      return `기계 문에 걸렸다 — 통과로 적지 않는다: ${input.gate.flags.join(" · ")}`;
    sha = input.svgSha;
  } else if (input.verdict === "글로 옮김") {
    if (!input.textSha) return "f<n>.text.md 가 없다";
    // 글로 옮김도 기계 문(제품 렌더 경로로 그려 본 결과)이 그 글 바이트에 걸림 없을 때만 적힌다
    if (!input.gate || input.gate.sha256 !== input.textSha)
      return "기계 문을 이 글 바이트로 다시 돌린다(gate.ts)";
    if (input.gate.flags.length)
      return `기계 문에 걸렸다 — 글로 옮김으로 적지 않는다: ${input.gate.flags.join(" · ")}`;
    sha = input.textSha;
  } else if (input.verdict === "고침 필요") {
    sha = input.svgSha;
    if (!input.gap?.trim() && !input.why.trim()) return "무엇을 고칠지 적는다";
  }
  return {
    code: input.code,
    n: input.n,
    verdict: input.verdict,
    sha256: sha,
    why: input.why.trim(),
    ...(input.gap ? { gap: input.gap.trim() } : {}),
    by: input.by,
    at: input.at,
  };
}

/** 글로 옮김을 넣은 본문 · 그림마다 지금 해시 — 풀이 줄과 꾸러미가 같은 것을 본다. */
export function currentView(dir: string, code: string) {
  const batch = readBatch(dir);
  const item = batch.items.find((i) => i.problemCode === code);
  if (!item) throw new Error(`묶음에 없는 코드: ${code}`);
  const drawLines = readJsonl<VerdictLine>(
    path.join(dir, "draw-verdicts.jsonl"),
  );
  const draw = lastVerdicts(drawLines);
  const texts = new Map<number, string>();
  const figureSha: Record<string, string> = {};
  for (let n = 0; n < item.figureUrls.length; n += 1) {
    const base = itemDir(dir, code);
    const textFile = path.join(base, `f${n}.text.md`);
    if (
      draw.get(keyOf(code, n))?.verdict === "글로 옮김" &&
      existsSync(textFile)
    ) {
      const text = readFileSync(textFile, "utf8");
      texts.set(n, text);
      figureSha[String(n)] = sha256Of(text);
    } else {
      const sha = fileSha256(path.join(base, `f${n}.svg`));
      if (sha) figureSha[String(n)] = sha;
    }
  }
  const converted = composeTextConversion(
    item.content,
    item.figureUrls.length,
    item.choiceFigureIndex,
    texts,
  );
  const drawHands = new Set(
    drawLines
      .filter((line) => line.code === code)
      .map((line) => line.by?.trim()),
  );
  return { item, converted, figureSha, texts, drawHands };
}

/**
 * 다시 검수할 것 — 문항 하나. 지금 바이트(`figureSha`)에 검수 쪽 판정 줄이 없는 그림과, 지금 본문 · 그림에 맞는 풀이 줄이 없으면 «풀이».
 * 못 그림처럼 파일이 없는 그림은 해시 없는 판정 줄이 있으면 본 것이다. 판정의 내용은 돌려주지 않는다(검수 쪽은 모르는 채 본다).
 */
export function reviewTodo(
  item: {
    code: string;
    figureCount: number;
    figureSha: Record<string, string>;
    contentSha256: string | null;
  },
  review: ReadonlyMap<string, VerdictLine>,
  solve: readonly SolveLine[],
): string[] {
  const todo: string[] = [];
  for (let n = 0; n < item.figureCount; n += 1) {
    const line = review.get(keyOf(item.code, n));
    const current = item.figureSha[String(n)] ?? null;
    if (!line || line.sha256 !== current) todo.push(`f${n} 판정`);
  }
  if (item.contentSha256 === null) todo.push("풀이");
  else {
    const state = resolveSolve(solve, item.code, {
      contentSha256: item.contentSha256,
      figureSha: item.figureSha,
    });
    if (state.status === "pending") todo.push("풀이 판정(--match)");
    else if (state.status === "retrying") {
      if (state.retries.length < 2)
        todo.push("재풀이(다른 손 한 명 · --retry)");
      if (state.pending.length) todo.push("재풀이 판정(--retry --match)");
    } else if (canAddRetry(state)) todo.push("재풀이(다른 손 두 명 · --retry)");
    else if (state.status === "mismatch")
      todo.push("재풀이 기록 확인(리드에게)");
    else if (
      state.status === "none" ||
      state.status === "stale" ||
      state.status === "unproven"
    )
      todo.push("풀이");
  }
  return todo;
}

export { answerForm };

/**
 * 풀이 한 번 — 첫 답 · 재풀이 답 · 판정 줄을 짓는다. 거절이면 까닭(string).
 * 답은 정답을 보기 **전에** 적힌다: 이 함수가 돌려준 줄을 적은 뒤에야 부르는 쪽이 출판사 정답을 보여 준다.
 */
export function composeSolve(input: {
  lines: readonly SolveLine[];
  code: string;
  view: SolveView;
  publisherAnswer: string;
  retry?: boolean;
  drawHands?: ReadonlySet<string | undefined>;
  /** 첫 답이나 재풀이면 푼 답 · 판정이면 생략하거나 해당 답 그대로 */
  solved: string | undefined;
  match: "yes" | "no" | undefined;
  why: string;
  by: string;
  at: string;
}): SolveLine | string {
  const current = solvesForView(input.lines, input.code, input.view);
  const by = input.retry ? input.by.trim() : input.by;
  const label = input.retry ? "재풀이 답" : "첫 답";
  if (input.retry && unknownHand(by))
    return "재풀이에는 손 이름을 적는다(--who)";
  const base = {
    code: input.code,
    figureSha: input.view.figureSha,
    contentSha256: input.view.contentSha256,
    publisherAnswer: input.publisherAnswer,
    why: input.why.trim(),
    by,
    at: input.at,
  };
  const state = resolveSolve(input.lines, input.code, input.view);
  const first = input.retry
    ? ("retries" in state ? state.retries : undefined)?.find(
        (line) => line.by?.trim() === by,
      )
    : current.find((line) => line.kind === "answer");
  if (input.match === undefined) {
    if (!input.solved?.trim()) return "푼 답을 준다";
    if (input.retry) {
      if (hasSolvedBy(input.lines, input.code, by) || input.drawHands?.has(by))
        return "이미 이 문항을 풀었거나 그린 손은 재풀이할 수 없다";
      if (!canAddRetry(state))
        return "이 그림 · 본문의 첫 풀이가 막힌 뒤 다른 손 둘의 재풀이만 받는다";
      if (!base.why) return "재풀이의 까닭을 적는다";
    } else if (first) {
      return `이 그림 · 본문으로 푼 첫 답(«${first.solvedAnswer}»)이 이미 있다 — 다시 풀지 않는다(판정은 --match yes|no)`;
    } else if (
      state.status === "match" ||
      state.status === "redone" ||
      state.status === "mismatch" ||
      state.status === "retrying"
    ) {
      return "이 그림 · 본문의 첫 풀이가 이미 있다";
    }
    const sameForm =
      answerForm(input.solved) === answerForm(input.publisherAnswer);
    return {
      kind: input.retry ? "retry" : "answer",
      ...base,
      solvedAnswer: input.solved,
      match: sameForm ? true : null,
    };
  }
  if (!first)
    return `이 그림 · 본문으로 푼 ${label}이 없다 — 먼저 ${input.retry ? "--retry" : "--solve"}로 정답을 보기 전에 푼 답을 적는다`;
  if (input.solved !== undefined && input.solved !== first.solvedAnswer)
    return `${label}(«${first.solvedAnswer}»)과 다른 답이다 — --match 는 ${label}에만 붙는다`;
  if (first.match !== null)
    return `${label}은 이미 «${first.match ? "일치" : "불일치"}»로 정해졌다`;
  if (
    current.some((line) =>
      input.retry
        ? isRetryDecision(line, first)
        : line.kind === "match" && line.matchOf === first.at,
    )
  )
    return `${label}의 판정이 이미 있다`;
  if (input.retry && first.publisherAnswer !== input.publisherAnswer)
    return "재풀이를 적은 뒤 출판사 정답이 바뀌었다";
  if (!base.why) return "까닭을 적는다(왜 같은 값인가 · 다른 값인가)";
  return {
    kind: "match",
    matchOf: first.at,
    ...base,
    solvedAnswer: first.solvedAnswer,
    match: input.match === "yes",
  };
}

function appendSolve(
  file: string,
  input: Omit<Parameters<typeof composeSolve>[0], "lines">,
): SolveLine {
  // 같은 손이나 세 번째 손이 동시에 부르면, 먼저 적힌 줄까지 읽고 나서 판정한다.
  const lock = `${file}.lock`;
  try {
    mkdirSync(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST")
      throw new Error(
        "같은 묶음의 풀이 기록을 쓰는 중이다. 잠시 뒤 다시 실행한다.",
      );
    throw error;
  }
  try {
    const line = composeSolve({ ...input, lines: readJsonl<SolveLine>(file) });
    if (typeof line === "string") throw new Error(line);
    appendFileSync(file, JSON.stringify(line) + "\n");
    return line;
  } finally {
    rmdirSync(lock);
  }
}

function pack(dir: string) {
  const batch = readBatch(dir);
  const out = path.join(dir, "review");
  mkdirSync(out, { recursive: true });
  const review = lastVerdicts(
    readJsonl<VerdictLine>(path.join(dir, "review-verdicts.jsonl")),
  );
  const solve = readJsonl<SolveLine>(path.join(dir, "review-solve.jsonl"));
  const todo: string[] = [];
  for (const item of batch.items) {
    const view = currentView(dir, item.problemCode);
    const left = reviewTodo(
      {
        code: item.problemCode,
        figureCount: item.figureUrls.length,
        figureSha: view.figureSha,
        contentSha256: view.converted.ok
          ? sha256Of(view.converted.content)
          : null,
      },
      review,
      solve,
    );
    if (left.length) todo.push(`- ${item.problemCode}: ${left.join(" · ")}`);
    const target = path.join(out, item.problemCode);
    mkdirSync(target, { recursive: true });
    const content = view.converted.ok
      ? view.converted.content
      : `(글로 옮김을 본문에 못 넣는다: ${view.converted.why})\n\n${item.content}`;
    writeFileSync(
      path.join(target, "problem.md"),
      [
        `# ${item.problemCode} (${item.layer})`,
        "",
        "## 발문(지면에 실릴 글 그대로)",
        "",
        "```",
        content,
        "```",
        "",
        `그림 ${item.figureUrls.length - view.texts.size}장 — pair-f<n>.png 의 왼쪽이 원본 스캔, 오른쪽이 다시 그린 것.` +
          (view.texts.size
            ? ` 글로 옮긴 그림 ${view.texts.size}장 — 원본은 f<n>.orig.* (스캔).`
            : ""),
        "",
      ].join("\n"),
    );
    for (let n = 0; n < item.figureUrls.length; n += 1) {
      const src = itemDir(dir, item.problemCode);
      for (const name of [`pair-f${n}.png`, `f${n}.text.md`, `f${n}.svg`])
        if (existsSync(path.join(src, name)))
          copyFileSync(path.join(src, name), path.join(target, name));
      // 글로 옮긴 그림은 나란히 PNG 가 없다 — 원본 스캔을 같이 둬서 글과 맞대 보게 한다
      if (
        view.texts.has(n) &&
        existsSync(path.join("public", item.figureUrls[n]!))
      )
        copyFileSync(
          path.join("public", item.figureUrls[n]!),
          path.join(target, `f${n}.orig${path.extname(item.figureUrls[n]!)}`),
        );
    }
  }
  writeFileSync(
    path.join(out, "todo.md"),
    [
      "# 다시 볼 것",
      "",
      "지금 바이트의 검수 판정 · 풀이 · 재풀이 중 이어서 볼 일이다. 재풀이 손은 발문과 그림만 보고 답을 적는다.",
      "",
      ...todo,
      "",
    ].join("\n"),
  );
  console.log(
    `꾸러미 → ${out} (문항 ${batch.items.length} · 다시 볼 문항 ${todo.length} · 판정 · 기계 문 · 정답 없음)`,
  );
}

function main() {
  const args = process.argv.slice(2);
  const take = (name: string) => {
    const at = args.indexOf(name);
    if (at < 0) return undefined;
    const value = args[at + 1];
    args.splice(at, 2);
    return value;
  };
  const dir = args.shift();
  if (!dir) throw new Error("사용: verdict.ts <묶음> …(머리 주석)");
  if (args.includes("--pack")) return pack(dir);
  const at = new Date().toISOString();
  const who = take("--who") ?? "?";
  const retry = args.includes("--retry");
  if (retry && args.includes("--solve"))
    throw new Error("--solve 와 --retry 는 함께 쓰지 않는다");
  const solveFlag = retry ? "--retry" : "--solve";
  if (args.includes(solveFlag)) {
    args.splice(args.indexOf(solveFlag), 1);
    const deciding = args.includes("--match");
    const matchValue = take("--match");
    const match =
      matchValue === "yes" || matchValue === "no" ? matchValue : undefined;
    if (deciding && !match) throw new Error("--match yes | no");
    // 첫 답: <코드> "<푼 답>" ["<까닭>"] · 판정: <코드> "<까닭>" — 또는 <코드> "<첫 답 그대로>" "<까닭>"
    const [code, second, third] = args;
    const solved =
      match === undefined ? second : third === undefined ? undefined : second;
    const why = (match === undefined ? third : (third ?? second)) ?? "";
    if (!code)
      throw new Error(
        `사용: ${solveFlag} --who <누구> <코드> "<푼 답>" "<까닭>" · 판정은 ${solveFlag} --match yes|no --who <누구> <코드> "<까닭>"`,
      );
    const view = currentView(dir, code);
    if (!view.converted.ok) throw new Error(view.converted.why);
    const file = path.join(dir, "review-solve.jsonl");
    // 🔴 적는 것이 먼저 · 정답을 보여 주는 것은 그 뒤
    const line = appendSolve(file, {
      code,
      view: {
        contentSha256: sha256Of(view.converted.content),
        figureSha: view.figureSha,
      },
      publisherAnswer: view.item.answer,
      retry,
      drawHands: view.drawHands,
      solved,
      match,
      why,
      by: who,
      at,
    });
    const label = retry ? "재풀이 답" : "첫 답";
    if (line.kind === "match")
      console.log(
        `${code} ${label} «${line.solvedAnswer}» → ${line.match ? "일치" : "불일치"}`,
      );
    else if (line.match)
      console.log(
        `${code} ${label} «${line.solvedAnswer}» 적음 — 글자 꼴이 출판사 정답과 같다(일치)`,
      );
    else {
      console.log(
        `${code} ${label} «${line.solvedAnswer}» 적음(미정) — 출판사 정답 «${line.publisherAnswer}»`,
      );
      console.log(
        `같은 값이면 ${solveFlag} --match yes, 아니면 ${solveFlag} --match no 로 판정을 붙인다.`,
      );
      process.exitCode = 2;
    }
    return;
  }
  const by = take("--by");
  if (by !== "draw" && by !== "review") throw new Error("--by draw | review");
  const gap = take("--gap");
  const [code, nRaw, verdict, why = ""] = args;
  const n = Number(nRaw);
  if (!code || !Number.isInteger(n)) throw new Error("코드와 그림 번호를 준다");
  const base = itemDir(dir, code);
  const gates = new Map(
    readJsonl<GateResult>(path.join(dir, "gate.jsonl")).map((g) => [
      keyOf(g.code, g.n),
      g,
    ]),
  );
  const line = composeVerdict({
    code,
    n,
    verdict: verdict as Verdict,
    why,
    gap,
    by: who,
    svgSha: fileSha256(path.join(base, `f${n}.svg`)),
    textSha: fileSha256(path.join(base, `f${n}.text.md`)),
    gate: gates.get(keyOf(code, n)),
    at,
  });
  if (typeof line === "string") throw new Error(line);
  appendFileSync(
    path.join(dir, verdictFileOf(by)),
    JSON.stringify(line) + "\n",
  );
  console.log(
    `${code} f${n} ${line.verdict}${line.sha256 ? ` · ${line.sha256.slice(0, 12)}` : ""}`,
  );
}

if (process.argv[1] && /scan-redraw[\\/]verdict\.ts$/.test(process.argv[1])) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
