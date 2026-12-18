/**
 * 엔진이 바뀐 뒤 묶음을 **다시 굽고** 판정을 새 바이트로 이어 붙인다 — 차이가 «모서리 이음» 하나뿐일 때만.
 *
 *   npx tsx scripts/qa/scan-redraw/rebake.ts <묶음 폴더…>            드라이런(기본) — 표만
 *   npx tsx scripts/qa/scan-redraw/rebake.ts <묶음 폴더…> --write    바꿔 쓰고 판정 줄을 덧붙인다
 *
 * ## 왜(2026-12-18 원장님 «모서리 홈» → 엔진 `0e030240f`)
 * 판정 줄(`draw-verdicts` · `review-verdicts` · `review-solve` 의 `figureSha`)은 그림 바이트(sha256)에 묶인다
 * (`batchFormat.ts`). 새 엔진은 같은 요청문의 그림 **끝에** `<path … data-figure-role="corner-join" />` 를 더하므로
 * 다시 그리면 앞 판정이 모두 «해시 불일치»로 풀린다. 사람 눈 판정을 다시 받을 일이 아니다 — 차이가 그 조각뿐임을
 * 기계로 증명하고(`classifyRebake`) 판정을 새 바이트로 이어 붙인다.
 *
 * ## 그림마다
 *   요청문 `f<n>.final.json`(render.ts 가 엔진에 넣은 그대로 · 없으면 `_scale` 없는 `f<n>.json`)을 제품 경로
 *   (`renderFigureSpec` · strict)로 다시 그려 지금의 `f<n>.svg` 와 견준다:
 *   · same      바이트가 같다 — 손대지 않는다
 *   · joinOnly  두 SVG 끝의 이음 `<path>` 를 (양쪽에서) 떼면 바이트가 같다 — **이것만** 바꿔 쓴다
 *               (`f<n>.svg` · `f<n>.meta.json` · `pair-f<n>.png`) + 판정 줄 이어 붙임
 *   · 그 밖     조건 밖 — 바꾸지 않고 목록에 남긴다(그 밖의 차이 · 다시 그리기 거절 · 요청문 없음)
 *   `f<n>.svg` 가 없는 그림(못 그림 · 글로만)은 «그림 없음»으로 센다.
 *
 * ## 이어 붙이는 줄(옛 줄은 지우지 않는다 — 덧붙이기만)
 *   · 그림 판정(draw · review): 그 (코드, n) 의 **마지막 줄**(«마지막 줄이 이긴다» — `lastVerdicts`)이 옛 sha 에 묶여 있을 때만,
 *     그 줄을 그대로 베끼고 `sha256` 만 새 sha 로 · `at` 은 지금 · `relink` 에 출처를 적는다.
 *     🔴 `by` 는 **원래 손 그대로** 둔다 — `apply.ts` 의 «같은 손» 막음(`sameHands`)은 `by` 를 견주므로, `--who rebake` 를
 *     `by` 에 넣으면 그린 쪽 · 검수 쪽이 같은 손이 돼 막음이 **닫힌다**. 그래서 «누가 이어 붙였나»는 `relink.by` 에 적는다.
 *   · 풀이(solve): 그 문항의 줄 가운데 `figureSha` 에 옛 sha 가 든 줄을 **파일 차례 그대로** 베끼고, 바뀐 그림의 sha 만 새 것으로.
 *     `at` · `kind` · `matchOf` · `by` · 답은 그대로 — 판정 줄의 `matchOf` 가 첫 답의 `at` 을 가리키므로, 새 그림으로 본 줄들이
 *     옛 그림으로 본 줄들과 **같은 상태**(일치 · 미정 · 다시 풂 · 같은 손)로 읽힌다.
 *   기계 문(`gate.jsonl`)은 이어 붙이지 않는다 — 기계가 새 바이트로 다시 돌린다(`gate.ts`).
 *
 * ⚠️ DB · 공용 버킷 · `public/` 에 쓰지 않는다. 묶음 폴더(`output/`, git 밖)만.
 */
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";

import {
  type SolveLine,
  type VerdictLine,
  figureMetaOf,
  itemDir,
  keyOf,
  lastVerdicts,
  readBatch,
  readJsonl,
  sha256Of,
} from "./batchFormat";

export const REBAKE_HAND = "rebake";
export const CORNER_JOIN_ROLE = "corner-join";

/** 판정 줄 · 풀이 줄에 덧붙는 출처 — 이어 붙인 줄만 갖는다. */
export interface Relink {
  by: string;
  /** 그림 판정: 옛 sha · 풀이: 그림 번호 → 옛 sha(바뀐 그림만) */
  from: string | Record<string, string>;
  why: string;
  at: string;
}

const JOIN_TAIL = new RegExp(
  `\\n[ \\t]*<path d="[^"<>]*" fill="[^"<>]*" stroke="none" data-figure-role="${CORNER_JOIN_ROLE}"\\s*/>$`,
);

/** SVG 끝(`</svg>` 바로 앞)에 붙은 이음 `<path>` 를 뗀다 — 몇 개 뗐는지도. 끝이 아닌 자리의 것은 건드리지 않는다. */
export function stripCornerJoins(svg: string): { svg: string; joins: number } {
  const close = svg.lastIndexOf("</svg>");
  if (close < 0) return { svg, joins: 0 };
  let body = svg.slice(0, close);
  const after = svg.slice(close);
  const trailing = body.endsWith("\n") ? "\n" : "";
  if (trailing) body = body.slice(0, -1);
  let joins = 0;
  for (;;) {
    const m = JOIN_TAIL.exec(body);
    if (!m) break;
    body = body.slice(0, m.index);
    joins += 1;
  }
  return { svg: body + trailing + after, joins };
}

export type RebakeKind = "same" | "joinOnly" | "other";

/**
 * 옛 SVG · 새 SVG — 같은가, 끝의 이음 조각만 다른가, 그 밖의 차이인가.
 * 이음은 **양쪽에서** 뗀다 — 옛 SVG 가 이미 앞 판 엔진의 이음을 달고 있을 수 있다
 * (2026-12-18 이음 끝을 반 굵기 안으로 자른 판 → 그 전 판으로 구운 묶음을 다시 굽는다).
 */
export function classifyRebake(oldSvg: string, newSvg: string): RebakeKind {
  if (oldSvg === newSvg) return "same";
  const before = stripCornerJoins(oldSvg);
  const after = stripCornerJoins(newSvg);
  if (after.joins === 0 && before.joins === 0) return "other";
  const marker = `data-figure-role="${CORNER_JOIN_ROLE}"`;
  if (before.svg.includes(marker) || after.svg.includes(marker)) return "other";
  return before.svg === after.svg ? "joinOnly" : "other";
}

const relinkWhy = (oldSha: string, newSha: string) =>
  `corner-join only · ${oldSha.slice(0, 12)} → ${newSha.slice(0, 12)}`;

/**
 * 그림 판정 파일 한 벌에서 (코드, n) 의 마지막 줄이 옛 sha 에 묶였으면 새 sha 로 이어 붙일 줄을 짓는다. 아니면 null
 * (판정이 없거나 · 이미 다른 바이트에 묶여 낡았거나 · 해시 없는 판정 — 이어 붙여도 상태가 안 바뀐다).
 */
export function relinkVerdict(
  lines: readonly VerdictLine[],
  code: string,
  n: number,
  oldSha: string,
  newSha: string,
  at: string,
): (VerdictLine & { relink: Relink }) | null {
  const last = lastVerdicts([...lines]).get(keyOf(code, n));
  if (!last || last.sha256 !== oldSha) return null;
  const { relink: _drop, ...rest } = last as VerdictLine & {
    relink?: Relink;
  };
  return {
    ...rest,
    sha256: newSha,
    at,
    relink: {
      by: REBAKE_HAND,
      from: oldSha,
      why: relinkWhy(oldSha, newSha),
      at,
    },
  };
}

/**
 * 풀이 줄 — 그 문항의 줄 가운데 바뀐 그림의 옛 sha 를 본 줄을 차례 그대로 베껴 새 sha 로. `at` · `matchOf` 는 그대로.
 * `changed` = 그림 번호 → { 옛 sha, 새 sha }.
 */
export function relinkSolves(
  lines: readonly SolveLine[],
  code: string,
  changed: ReadonlyMap<string, { oldSha: string; newSha: string }>,
  at: string,
): Array<SolveLine & { relink: Relink }> {
  const out: Array<SolveLine & { relink: Relink }> = [];
  for (const line of lines) {
    if (line.code !== code) continue;
    const from: Record<string, string> = {};
    const figureSha: Record<string, string> = { ...line.figureSha };
    for (const [n, sha] of Object.entries(line.figureSha)) {
      const change = changed.get(n);
      if (change && sha === change.oldSha) {
        from[n] = sha;
        figureSha[n] = change.newSha;
      }
    }
    if (!Object.keys(from).length) continue;
    const { relink: _drop, ...rest } = line as SolveLine & {
      relink?: Relink;
    };
    out.push({
      ...rest,
      figureSha,
      relink: {
        by: REBAKE_HAND,
        from,
        why: Object.entries(from)
          .map(
            ([n, oldSha]) =>
              `f${n} ${relinkWhy(oldSha, changed.get(n)!.newSha)}`,
          )
          .join(" · "),
        at,
      },
    });
  }
  return out;
}

export interface FigureOutcome {
  code: string;
  n: number;
  kind: RebakeKind | "noSvg" | "rejected" | "noSpec";
  oldSha?: string;
  newSha?: string;
  why?: string;
  /** joinOnly 일 때 새 SVG(쓸 것) */
  svg?: string;
}

/** 요청문 — render.ts 가 엔진에 넣은 그대로(`f<n>.final.json`). 없으면 `_scale` 없는 `f<n>.json`. */
function specOf(base: string, n: number): unknown | string {
  const final = path.join(base, `f${n}.final.json`);
  if (existsSync(final)) return JSON.parse(readFileSync(final, "utf8"));
  const raw = path.join(base, `f${n}.json`);
  if (!existsSync(raw)) return "요청문이 없다";
  const spec = JSON.parse(readFileSync(raw, "utf8")) as Record<string, unknown>;
  if ("_scale" in spec)
    return "f<n>.final.json 이 없는데 요청문에 _scale 이 있다(render.ts 로 그린 적 없다)";
  return spec;
}

/** 묶음 하나를 다시 그려 본다 — 쓰지 않는다. */
export async function surveyBatch(dir: string): Promise<FigureOutcome[]> {
  const batch = readBatch(dir);
  const out: FigureOutcome[] = [];
  for (const item of batch.items) {
    const base = itemDir(dir, item.problemCode);
    for (let n = 0; n < item.figureUrls.length; n += 1) {
      const code = item.problemCode;
      const svgFile = path.join(base, `f${n}.svg`);
      if (!existsSync(svgFile)) {
        out.push({ code, n, kind: "noSvg" });
        continue;
      }
      const oldSvg = readFileSync(svgFile, "utf8");
      const oldSha = sha256Of(oldSvg);
      const spec = specOf(base, n);
      if (typeof spec === "string") {
        out.push({ code, n, kind: "noSpec", oldSha, why: spec });
        continue;
      }
      const result = await renderFigureSpec(spec, { strict: true });
      if (!result.ok) {
        out.push({ code, n, kind: "rejected", oldSha, why: result.error });
        continue;
      }
      const kind = classifyRebake(oldSvg, result.svg);
      out.push({
        code,
        n,
        kind,
        oldSha,
        newSha: sha256Of(result.svg),
        ...(kind === "joinOnly" ? { svg: result.svg } : {}),
        ...(kind === "other" ? { why: "이음 조각 말고도 바이트가 다르다" } : {}),
      });
    }
  }
  return out;
}

export interface RelinkPlan {
  draw: VerdictLine[];
  review: VerdictLine[];
  solve: SolveLine[];
}

/** 바꿔 쓸 그림(joinOnly)에 맞춰 판정 세 파일에 덧붙일 줄을 짓는다. */
export function planRelinks(
  outcomes: readonly FigureOutcome[],
  files: {
    draw: readonly VerdictLine[];
    review: readonly VerdictLine[];
    solve: readonly SolveLine[];
  },
  at: string,
): RelinkPlan {
  const plan: RelinkPlan = { draw: [], review: [], solve: [] };
  const byCode = new Map<
    string,
    Map<string, { oldSha: string; newSha: string }>
  >();
  for (const o of outcomes) {
    if (o.kind !== "joinOnly") continue;
    const d = relinkVerdict(files.draw, o.code, o.n, o.oldSha!, o.newSha!, at);
    if (d) plan.draw.push(d);
    const r = relinkVerdict(
      files.review,
      o.code,
      o.n,
      o.oldSha!,
      o.newSha!,
      at,
    );
    if (r) plan.review.push(r);
    const changed = byCode.get(o.code) ?? new Map();
    changed.set(String(o.n), { oldSha: o.oldSha!, newSha: o.newSha! });
    byCode.set(o.code, changed);
  }
  for (const [code, changed] of byCode)
    plan.solve.push(...relinkSolves(files.solve, code, changed, at));
  return plan;
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const dirs = args.filter((a) => !a.startsWith("--"));
  if (!dirs.length)
    throw new Error("사용: rebake.ts <묶음 폴더…> [--write](머리 주석)");
  const { pair } = await import("./render");
  const rows: string[] = [];
  const outside: string[] = [];
  for (const dir of dirs) {
    const name = path.basename(dir);
    const outcomes = await surveyBatch(dir);
    const count = (k: FigureOutcome["kind"]) =>
      outcomes.filter((o) => o.kind === k).length;
    const files = {
      draw: readJsonl<VerdictLine>(path.join(dir, "draw-verdicts.jsonl")),
      review: readJsonl<VerdictLine>(path.join(dir, "review-verdicts.jsonl")),
      solve: readJsonl<SolveLine>(path.join(dir, "review-solve.jsonl")),
    };
    const at = new Date().toISOString();
    const plan = planRelinks(outcomes, files, at);
    const bad = outcomes.filter(
      (o) => o.kind === "other" || o.kind === "rejected" || o.kind === "noSpec",
    );
    for (const o of bad)
      outside.push(`${name} ${o.code} f${o.n} — ${o.kind}: ${o.why ?? ""}`);
    rows.push(
      `${name}\t그림 ${outcomes.length - count("noSvg")}\t바꿀 것 ${count("joinOnly")}\t같음 ${count("same")}\t조건 밖 ${bad.length}\t그림 없음 ${count("noSvg")}\t이어 붙일 줄 draw ${plan.draw.length} · review ${plan.review.length} · solve ${plan.solve.length}`,
    );
    if (!write) continue;
    const batch = readBatch(dir);
    const mmOf = new Map(
      batch.items.map((i) => [i.problemCode, i] as const),
    );
    for (const o of outcomes) {
      if (o.kind !== "joinOnly") continue;
      const base = itemDir(dir, o.code);
      const meta = figureMetaOf(o.svg!);
      if (!meta) throw new Error(`인쇄 폭을 잴 수 없다: ${o.code} f${o.n}`);
      writeFileSync(path.join(base, `f${o.n}.svg`), o.svg!);
      writeFileSync(
        path.join(base, `f${o.n}.meta.json`),
        JSON.stringify(meta) + "\n",
      );
      const item = mmOf.get(o.code)!;
      const originalMm =
        item.figureSourceMm[o.n] ?? item.figureSourceMm[0] ?? 40;
      const original = path.join("public", item.figureUrls[o.n]!);
      if (existsSync(original))
        writeFileSync(
          path.join(base, `pair-f${o.n}.png`),
          await pair(
            original,
            originalMm,
            o.svg!,
            meta.newMm,
            `${o.code} f${o.n}  original ${originalMm.toFixed(1)}mm | engine ${meta.newMm.toFixed(1)}mm (label ${meta.labelUnits}u)`,
          ),
        );
    }
    const append = (file: string, lines: unknown[]) => {
      if (lines.length)
        appendFileSync(
          path.join(dir, file),
          lines.map((l) => JSON.stringify(l)).join("\n") + "\n",
        );
    };
    append("draw-verdicts.jsonl", plan.draw);
    append("review-verdicts.jsonl", plan.review);
    append("review-solve.jsonl", plan.solve);
  }
  for (const row of rows) console.log(row);
  if (outside.length) {
    console.log(`\n조건 밖 ${outside.length} — 바꾸지 않았다:`);
    for (const line of outside) console.log(`  ${line}`);
  }
  console.log(
    write
      ? "\n썼다 — 이어서 묶음마다 gate.ts 를 다시 돌린다(기계 문은 이어 붙이지 않는다)."
      : "\n드라이런이다 — 한 파일도 안 바꿨다(--write 로 쓴다).",
  );
}

if (process.argv[1] && /scan-redraw[\\/]rebake\.ts$/.test(process.argv[1]))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
