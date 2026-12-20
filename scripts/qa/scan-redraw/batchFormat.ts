/**
 * 스캔 그림 다시 그리기 — **묶음 50** 의 꼴 한 벌(원장님 2026-12-17 «되는 것부터 전부»).
 *
 * 묶음 폴더 하나(`<뿌리>/<묶음 번호>/`)가 한 작업자의 일이다:
 *
 *   batch.json               묶음 목록 — 만들 때의 DB 값(문항 id · 코드 · 그림 칸 넷 · 본문 지문)   ← make-batch.ts
 *   items/<코드>/f<n>.json    요청문(엔진 스펙) — 그리는 쪽이 쓴다
 *   items/<코드>/f<n>.svg     엔진이 그린 그림 · f<n>.meta.json(해시 · viewBox · 인쇄 mm) · pair-f<n>.png(원본 | 새 그림) ← render.ts
 *   items/<코드>/f<n>.text.md 글로 옮김(글 상자 · <보기> ㄱ~ㄹ)일 때 그 글 — 엔진 문항의 <보기> 꼴
 *   gate.jsonl               기계 문(사람 눈 앞에서 거른다 — 눈을 대신하지 않는다)                ← gate.ts
 *   draw-verdicts.jsonl      그린 쪽 판정(그림마다)                                             ← verdict.ts --by draw
 *   review-verdicts.jsonl    검수 쪽 판정(그림마다 · 판정을 모르는 채)                            ← verdict.ts --by review
 *   review-solve.jsonl       검수 쪽 «정답 없이 풀어 맞대기»(문항마다) — 첫 답 줄이 먼저, 판정 줄이 뒤에   ← verdict.ts --solve
 *
 * 🔴 판정은 **그 바이트**에 묶인다 — 판정 줄의 `sha256` 은 판정할 때의 `f<n>.svg`(또는 `f<n>.text.md`)의 해시다.
 *    다시 그려 바이트가 바뀌면 앞 판정은 «해시 불일치»로 버려진다(싣는 도구 `apply.ts`). 엔진을 넓혀 같은 요청문의
 *    그림이 바뀌어도 같다 — 저절로 다시 검수 차례로 돌아온다.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { figureSvgViewBox } from "../../../src/lib/figure/figureSvgFrame";
import { figureSvgLabelWidthMm } from "../../../src/lib/figurePrintSize";

/** 다시 그린 그림이 저장소에 서는 자리(공용 그림 저장소의 `figures-svg` 뿌리 아래). */
export const STAGE_PUBLIC_DIR = "public/figures-svg/scan-redraw";
export const STAGE_URL_PREFIX = "/figures-svg/scan-redraw";

/** 문항 코드 · 그림 번호 · 해시 → 저장소 경로. 해시가 이름에 들어 있어 «판정한 바이트»가 곧 주소다. */
export function stagedUrl(code: string, n: number, sha256: string): string {
  if (!/^[A-Z0-9-]+$/.test(code))
    throw new Error(`문항 코드 꼴이 아니다: ${code}`);
  if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error("sha256 이 아니다");
  return `${STAGE_URL_PREFIX}/${code}/f${n}-${sha256.slice(0, 12)}.svg`;
}

export function publicPathOf(url: string): string {
  return path.join("public", ...url.split("/").filter(Boolean));
}

export const sha256Of = (bytes: string | Buffer): string =>
  createHash("sha256").update(bytes).digest("hex");

export function fileSha256(file: string): string | null {
  return existsSync(file) ? sha256Of(readFileSync(file)) : null;
}

export interface BatchItem {
  problemId: string;
  problemCode: string;
  layer: string;
  source: string;
  /** 만들 때의 DB 값 — 싣는 도구가 «그 뒤에 바뀌었나»를 이것과 견준다 */
  figureUrls: string[];
  figureDims: number[];
  figureSourceMm: number[];
  choiceFigureIndex: number[];
  content: string;
  answer: string;
  contentSha256: string;
  /** 갈래 가르기(`triage.ts`)가 적은 갈래 — 참고 */
  kinds?: string[];
}

export interface Batch {
  batchId: string;
  createdAt: string;
  /** 어디서 읽었나(조사본 경로 · DB) */
  from: string;
  items: BatchItem[];
}

export const VERDICTS = ["통과", "고침 필요", "못 그림", "글로 옮김"] as const;
export type Verdict = (typeof VERDICTS)[number];

/** 그림 한 장의 판정 한 줄. 같은 (코드, n) 은 마지막 줄이 이긴다. */
export interface VerdictLine {
  code: string;
  n: number;
  verdict: Verdict;
  /** 판정할 때 본 파일의 해시 — 그림은 f<n>.svg, 글로 옮김은 f<n>.text.md. 못 그림은 null */
  sha256: string | null;
  /** 엄한 판정 기준(검수 지시서 §기준)의 어느 줄에 걸렸나 · 무엇을 봤나 */
  why: string;
  /** 엔진에 모자란 것(고침 필요 · 못 그림일 때) */
  gap?: string;
  by: string;
  at: string;
}

/**
 * 문항 하나의 «정답 없이 풀어 맞대기» — 검수 쪽이 다시 그린 그림과 발문만 보고 푼 답을 출판사 정답과 견준다.
 *
 * 푼 답과 판정을 따로 적는다(재작도 4 — «정답을 보고 다시 부르면 일치»가 안 되게):
 *   · `kind: "answer"` 첫 답 — **정답을 보기 전에** 적힌다. 글자 꼴이 출판사 정답과 같으면 `match: true`, 아니면 `null`(미정).
 *     같은 그림 · 본문(view)으로는 첫 답을 한 번만 적는다.
 *   · `kind: "retry"` 재풀이 — 같은 그림 · 본문으로 첫 풀이가 막힌 뒤, 다른 손 둘의 답을 한 번씩만 받는다.
 *   · `kind: "match"` 판정 — 미정인 답에만 붙는다(`matchOf` = 그 답의 `at` · `solvedAnswer` 가 그 답 그대로).
 * `kind` 가 없는 줄은 예전 도구의 것이다 — 그 도구는 정답을 보여 준 **뒤에** 줄을 적었으므로, 글자 꼴이 같은 «일치»만 믿는다.
 */
export interface SolveLine {
  kind?: "answer" | "retry" | "match";
  /** 판정 줄이 붙는 답의 `at` */
  matchOf?: string;
  code: string;
  /** 풀 때 본 그림들의 해시(그림 번호 → sha256) — 그림이 바뀌면 이 풀이는 낡는다 */
  figureSha: Record<string, string>;
  /** 풀 때 본 본문의 해시(글로 옮김이 있으면 바뀐 본문) */
  contentSha256: string;
  solvedAnswer: string;
  publisherAnswer: string;
  /** 답 줄에서 null 이면 «꼴이 달라 미정» — 판정 줄이 정한다 */
  match: boolean | null;
  why: string;
  by: string;
  at: string;
}

export function readJsonl<T>(file: string): T[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.trim().startsWith("{"))
    .map((line) => JSON.parse(line) as T);
}

export const keyOf = (code: string, n: number) => `${code}#${n}`;

export function lastVerdicts(lines: VerdictLine[]): Map<string, VerdictLine> {
  const out = new Map<string, VerdictLine>();
  for (const line of lines) out.set(keyOf(line.code, line.n), line);
  return out;
}

/** 답의 글자 꼴 — 빈칸 · `$` · `\,` 를 걷고 견준다(같은 값의 다른 꼴은 사람이 정한다). */
export function answerForm(answer: string): string {
  return answer.replace(/\\[,;:! ]/g, "").replace(/[$\s{}]/g, "");
}

/** 풀이 줄이 본 것 — 글로 옮김을 넣은 본문의 해시와 그림마다 해시 */
export interface SolveView {
  contentSha256: string;
  figureSha: Record<string, string>;
}

const sameView = (line: SolveLine, view: SolveView) =>
  line.contentSha256 === view.contentSha256 &&
  Object.keys(line.figureSha).length === Object.keys(view.figureSha).length &&
  Object.entries(view.figureSha).every(([n, sha]) => line.figureSha[n] === sha);

export function solvesForView(
  lines: readonly SolveLine[],
  code: string,
  view: SolveView,
): SolveLine[] {
  return lines.filter((line) => line.code === code && sameView(line, view));
}

export const unknownHand = (by: string | undefined) =>
  !by?.trim() || by.trim() === "?";

export const hasSolvedBy = (
  lines: readonly SolveLine[],
  code: string,
  by: string,
) =>
  lines.some(
    (line) =>
      line.code === code && line.kind !== "match" && line.by?.trim() === by,
  );

/**
 * 문항 하나의 풀이 맞대기 상태 — 지금 본문 · 그림(view)에 묶인 줄만 본다.
 *   none     그 문항의 풀이 줄이 없다
 *   stale    줄은 있는데 지금 그림 · 본문으로 푼 줄이 없다
 *   pending  첫 답이 꼴이 달라 미정이고 판정 줄이 아직 없다
 *   redone   같은 view 에 다른 답으로 다시 푼 첫 답이 있다(정답을 보고 고쳐 푼 것일 수 있다)
 *   retrying 다른 손의 재풀이 두 답 또는 그 판정을 기다린다
 *   unproven 예전 꼴 줄인데 «일치»가 글자 꼴 일치가 아니다 — 정답을 보기 전의 답이 남지 않았다
 *   match · mismatch  정해졌다
 */
type FirstSolveState =
  | { status: "none" | "stale" | "pending" | "unproven" }
  | {
      status: "match" | "mismatch" | "redone";
      first: SolveLine;
      retries?: SolveLine[];
    };

export type SolveState =
  | FirstSolveState
  | {
      status: "retrying";
      retries: SolveLine[];
      pending: SolveLine[];
    };

const canRetryFirst = (status: FirstSolveState["status"]) =>
  status === "mismatch" || status === "redone";

export function canAddRetry(state: SolveState): boolean {
  if (state.status === "retrying") return state.retries.length < 2;
  return (
    (state.status === "mismatch" || state.status === "redone") && !state.retries
  );
}

export function resolveSolve(
  lines: readonly SolveLine[],
  code: string,
  view: SolveView,
): SolveState {
  const mine = lines.filter((line) => line.code === code);
  if (!mine.length) return { status: "none" };
  const current = solvesForView(mine, code, view);
  if (!current.length) return { status: "stale" };
  const initial = resolveFirstSolve(current);
  if (initial.status !== "mismatch" && initial.status !== "redone")
    return initial;

  // 다시 구우며 같은 줄을 옮겨도 원래 손과 답은 그대로다. 그 손을 처음 쓴 시점은 원래 줄에서 확인한다.
  const retries = current.filter(
    (line, i) =>
      line.kind === "retry" &&
      (!("relink" in line) ||
        !current.slice(0, i).some((prior) => sameRetry(prior, line))),
  );
  if (!retries.length) return initial;
  const first = initial.first;
  const failed = { status: "mismatch" as const, first, retries };
  if (
    retries.length > 2 ||
    !canRetryFirst(
      resolveFirstSolve(current.slice(0, current.indexOf(retries[0]!))).status,
    ) ||
    retries.some((line) => {
      const origin =
        "relink" in line
          ? mine.find((prior) => !("relink" in prior) && sameRetry(prior, line))
          : line;
      return (
        !origin ||
        unknownHand(line.by) ||
        !line.solvedAnswer.trim() ||
        line.publisherAnswer !== first.publisherAnswer ||
        hasSolvedBy(mine.slice(0, mine.indexOf(origin)), code, line.by.trim())
      );
    })
  )
    return failed;

  const pending: SolveLine[] = [];
  for (const retry of retries) {
    const decision =
      retry.match === null
        ? (current
            .slice(current.indexOf(retry) + 1)
            .find((line) => isRetryDecision(line, retry))?.match ?? null)
        : retry.match === true &&
          answerForm(retry.solvedAnswer) === answerForm(retry.publisherAnswer);
    if (decision === false) return failed;
    if (decision === null) pending.push(retry);
  }
  return retries.length === 2 && pending.length === 0
    ? { status: "match", first, retries }
    : { status: "retrying", retries, pending };
}

function sameRetry(line: SolveLine, retry: SolveLine): boolean {
  return (
    line.kind === "retry" &&
    line.at === retry.at &&
    line.by === retry.by &&
    line.solvedAnswer === retry.solvedAnswer &&
    line.publisherAnswer === retry.publisherAnswer &&
    line.match === retry.match
  );
}

export function isRetryDecision(line: SolveLine, retry: SolveLine): boolean {
  return (
    line.kind === "match" &&
    line.matchOf === retry.at &&
    line.by?.trim() === retry.by.trim() &&
    line.solvedAnswer === retry.solvedAnswer &&
    line.publisherAnswer === retry.publisherAnswer &&
    typeof line.match === "boolean" &&
    !!line.why?.trim()
  );
}

function resolveFirstSolve(current: readonly SolveLine[]): FirstSolveState {
  const answers = current.filter((line) => line.kind === "answer");
  if (answers.length) {
    const first = answers[0]!;
    if (
      answers.some(
        (line) =>
          answerForm(line.solvedAnswer) !== answerForm(first.solvedAnswer),
      )
    )
      return { status: "redone", first };
    if (first.match === true)
      return answerForm(first.solvedAnswer) ===
        answerForm(first.publisherAnswer)
        ? { status: "match", first }
        : { status: "unproven" };
    if (first.match === false) return { status: "mismatch", first };
    const decided = current.find(
      (line) =>
        line.kind === "match" &&
        line.matchOf === first.at &&
        line.solvedAnswer === first.solvedAnswer,
    );
    if (!decided || decided.match === null) return { status: "pending" };
    return { status: decided.match ? "match" : "mismatch", first };
  }
  // 예전 도구의 줄(`kind` 없음) — 마지막 줄을 쓰되, 다른 답이 섞였으면 다시 푼 것이다
  const legacy = current.filter((line) => line.kind === undefined);
  if (!legacy.length) return { status: "pending" };
  if (
    legacy.some(
      (line) =>
        answerForm(line.solvedAnswer) !== answerForm(legacy[0]!.solvedAnswer),
    )
  )
    return { status: "redone", first: legacy[0]! };
  const last = legacy.at(-1)!;
  if (last.match === false) return { status: "mismatch", first: last };
  return last.match === true &&
    answerForm(last.solvedAnswer) === answerForm(last.publisherAnswer)
    ? { status: "match", first: last }
    : { status: "unproven" };
}

/**
 * render.ts 가 그림마다 남기는 것(`f<n>.meta.json`). 싣는 도구는 SVG 바이트에서 `figureMetaOf` 로 다시 셈해 이것과 견준다.
 */
export interface FigureMeta {
  sha256: string;
  viewBox: [number, number];
  /**
   * 교재 · 학습지 인쇄 폭(mm) — 지면 함수 `figureSvgLabelWidthMm` 값 그대로(라벨 대문자 `FIGURE_LABEL_CAP_MM` ·
   * 라벨이 없으면 기본 글꼴 단위와 반복 단위 하한). 학습지 상한 70 mm 는 인쇄 때 `figurePrintWidthMm` 이 건다.
   */
  newMm: number;
  /** 폭을 정한 글꼴 단위(라벨이 없으면 기본 단위) */
  labelUnits: number;
  /** 폭의 근거 — `label` 라벨 · `unit` 반복 단위 하한 · `default` 기본 글꼴 단위(예전 meta 에는 없다) */
  basis?: "label" | "unit" | "default";
}

/**
 * SVG 한 장의 meta — **인쇄 폭은 지면의 함수 하나**(`figureSvgLabelWidthMm`)로 셈한다. 따로 셈하지 않는다
 * (2026-12-17 재검수: 대문자 상수 사본 · 라벨 없으면 16.8 단위로 따로 셈해 라벨 없는 그림이 22 ~ 23% 작게 적혔다).
 */
export function figureMetaOf(svg: string): FigureMeta | null {
  const box = figureSvgViewBox(svg);
  const width = figureSvgLabelWidthMm(svg);
  if (!box || !width) return null;
  return {
    sha256: sha256Of(svg),
    viewBox: [box.width, box.height],
    newMm: Math.round(width.widthMm * 100) / 100,
    labelUnits: width.emUnits,
    basis: width.basis,
  };
}

export function readBatch(dir: string): Batch {
  return JSON.parse(
    readFileSync(path.join(dir, "batch.json"), "utf8"),
  ) as Batch;
}

export const itemDir = (dir: string, code: string) =>
  path.join(dir, "items", code);
