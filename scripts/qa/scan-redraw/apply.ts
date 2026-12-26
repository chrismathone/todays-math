/**
 * 다시 그린 그림을 문항에 **싣고 연다** — 묶음 하나(원장님 2026-12-17 «되는 것부터 전부» · «DB 규칙으로 막기»).
 *
 *   npx tsx --env-file=.env scripts/qa/scan-redraw/apply.ts <묶음 폴더>                   # 드라이런(기본 · 읽기만)
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=.env scripts/qa/scan-redraw/apply.ts <묶음 폴더> --apply
 *   npx tsx --env-file=.env scripts/qa/scan-redraw/apply.ts <묶음 폴더> --refresh-open [--backslash-fix-dir <백업 폴더>]
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=.env scripts/qa/scan-redraw/apply.ts <묶음 폴더> --refresh-open --apply
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=.env scripts/qa/scan-redraw/apply.ts --revert <백업 jsonl> [--apply]
 *   npx tsx scripts/qa/scan-redraw/apply.ts <묶음 폴더> --stage [--write]    # 풀 수 있는 문항의 SVG 를 public/ 에 세운다(DB 안 봄)
 *
 * ## 싣는 차례 — 파일 먼저 · DB 나중
 *   1. 검수 쪽 판정 · 풀이 맞대기(검수 지시서) → `--stage` 드라이런으로 세울 그림을 본다 → `--stage --write`
 *   2. `public/figures-svg/scan-redraw/**` 커밋 → 공용 그림 목록 · 올리기 · 확인(`scripts/storage/shared-figures-cli.mjs`
 *      manifest → upload → verify · 10-handoff §0-ZT — 올리는 동안 그 작업 폴더의 HEAD 를 고정) → 목록 · 영수증 커밋
 *   3. main 에 밀고 Vercel 이 Ready 인지 본다(그림이 배포본에 선다)
 *   4. 드라이런(이 도구 · 목록 대조 포함) → `ALLOW_SHARED_IMPORT=1 … --apply` → `npm run check:figures`
 *
 * ## 싣는 꼴 — 선례 그대로(새 꼴을 만들지 않는다)
 * `figure_svg` 는 글 한 칸이라 그림 여러 장(보기 그림 다섯 · 여섯)을 못 담는다. 그래서 기출 스캔을 벡터로 갈아 끼운
 * `scripts/qa/adopt-figure-svg.ts`(1,118문항 · `/figures-svg/`)와 같은 꼴로 **`figure_urls` 를 SVG 파일 경로로** 바꾼다:
 *   · `figure_urls`        같은 순서 · 같은 길이 — `/figures-svg/scan-redraw/<코드>/f<n>-<해시 12>.svg`
 *   · `figure_dims`        SVG viewBox(반올림) — 자와 지면이 같은 비율을 본다(선례의 «저장할 값으로 잰다»)
 *   · `figure_source_mm`   지면 함수 `figureSvgLabelWidthMm` 의 인쇄 폭(SVG 바이트에서 다시 셈해 `f<n>.meta.json` 과 견준다) — 학습지 70 mm 상한은 인쇄 때 건다
 *   · `choice_figure_index` 그대로(같은 순서 · 같은 길이) — 글로 옮긴 그림이 있으면 그 자리만 뺀다
 *   · `figure_source`      그대로 — `engine` 은 `figure_svg` 와 짝으로 읽는 코드가 있다(`storePendingAdoption.ts`).
 *                          지면(학습지 · 시험지 · 미리보기 · 넘침 자)은 이 칸을 읽지 않는다 — 크기는 아래 셋이 정한다.
 *   · `content`            그대로 — 글로 옮김이 있을 때만 `textConversion.ts` 로 바뀐다(검수 대상)
 * 🔴 **인쇄 크기는 `figure_urls` · `figure_dims` · `figure_source_mm` 셋이 정한다**(`parseFigureDimensions` → `figurePrintWidthMm`).
 *    `/figures-svg/…svg` 주소는 data URL 이 아니라 엔진 등급 틀을 안 타고 `figure_source_mm`(70 mm 상한)로 찍힌다 —
 *    그래서 옛 스캔 칸(스캔 mm · 픽셀 치수)을 **반드시 같이 바꾼다**(남기면 다시 그린 SVG 가 스캔 자로 찍힌다 —
 *    20번 문서 2026-09-20). 드라이런 «바꿀 칸»이 옛 값 → 새 값과 그 문항이 학습지에서 찍힐 폭(`printWidthsMm`)을 보인다.
 * 그리고 같은 거래에서 `direct_use_allowed = true`. **그림을 먼저 바꾸고 연다** — 거꾸로면 DB CHECK
 * `problem_raster_figure_locked` 가 거절하고 거래 전체가 되돌려진다(`problemRasterFigureLock.test.ts`).
 *
 * ## 무엇만 싣나 — 한 장이라도 안 되면 그 문항은 통째로 안 싣는다(선례와 같다: 순서가 곧 짝이다)
 *   문항마다(먼저): 🔴 **리드의 잠금 목록**(`lockList.ts` — 스캔 그림 때문에 잠근 3,560)에 있다 — 다른 까닭으로 잠긴 문항은
 *             그림을 다시 그려도 열지 않는다 · 기출(`past_exam`)은 열지 않는다(`PAST_EXAM_DIRECT_USE_ALLOWED`) ·
 *             DB 가 묶음을 만들 때 그대로(본문 · 정답 · 그림 칸 넷) · 잠겨 있다.
 *   그림마다: 그린 쪽 «통과» · 검수 쪽 «통과»(둘 다 «글로 옮김»도 된다) · 두 판정을 **다른 손**이 적었다 ·
 *             두 판정의 해시 = 지금 파일의 해시 · 기계 문(`gate.jsonl`)이 그 바이트에 «걸림 없음» ·
 *             저장소(`public/`)에 그 바이트가 있다 · 공용 그림 목록에 그 해시로 있다 ·
 *             🔴 **배포됐다** — origin/main 의 목록 · 영수증이 맞고(`status: verified` · `manifestSha256`) 그 SVG 파일이
 *             origin/main 에 같은 바이트로 있다. 아니면 «배포 전 — 열지 않음».
 *   문항마다(끝): 검수 쪽 «정답 없이 풀어 맞대기» — 정답을 보기 전에 적힌 첫 답이 일치(`resolveSolve`) ·
 *             실린 뒤의 상태로 — 보기 그림 짝을 모르지 않는다(`hasUnlinkedFigureChoices`) · 그림 자리 검사 0 ·
 *             래스터가 안 남는다 · **적재기라면 잠갔을 까닭이 없다**(`holdReasons.ts` — 해설 없음 · 출판사 이름 · 남은 표기 …).
 *   «지면 검토»는 DB 에 없다 — 잠금 목록에 있음(= 잠그기 직전에 열려 있었다 = 적재기가 그때 지면 검토를 지난 글로 실었다)으로 갈음한다.
 * 그 뒤 `npm run check:figures`.
 *
 * ## 기록
 * `--apply` 는 DB 보다 먼저 백업을 쓴다(`scripts/qa/reports/scan-redraw-apply/<묶음>-<시각>.jsonl` — 회차마다 새 파일,
 * 덮어쓰지 않는다). 되돌리기는 «지금 값이 우리가 쓴 값일 때만»(남이 그 뒤에 고친 것은 덮지 않는다).
 * 그림 칸을 바꾸면 문항 메타데이터(`problem_metadata`)가 DB 트리거로 지워진다. 실을 때 같은 거래에서 변경 전에 원본 행을
 * 백업하고, **그림만 바뀐 문항은 같은 값으로 다시 넣는다**(분류 — 내용 영역 · 유형 · 생성 씨앗 — 는 그대로다. 처음 싣기 · 갱신 둘 다).
 * 글로 옮겨 본문이 바뀐 문항은 트리거의 뜻대로 비우고, 커밋 뒤 되읽어 빈 행을 정본 도구(backfill → enrich) 이름과 함께 알린다.
 * 드라이런이 **실을 문항의** 그 두 수를 적는다. 되돌릴 때는 그림 뒤에 원본 행을 복구한다.
 * 규칙은 갱신 도구(`refresh-engine-content.ts`)와 한 함수다 — `src/lib/problem/metadata/keep.ts`(2026-12-21 · 12-18 1,975행 사고).
 *
 * ## 열린 문항의 SVG 갱신(`--refresh-open`)
 * 잠금 목록에 있고 지금 같은 문항의 재작도 SVG 를 쓰는 열린 행만 본다. 묶음 원본과 맞는 옛 적용 백업의 after
 * (또는 거기서 이어진 갱신 백업)와 DB 본문 · 정답 · 그림 칸 넷이 같아야 한다. 글로 옮긴 옛 결과도 백업에서 확인한다.
 * 새 그림에 기존 판정 문을 모두 적용한다. 열림은 유지하며, 본문이 그대로면 트리거가 지운 메타데이터를 같은 거래에서 복구한다.
 * 갱신 백업의 `kind: "refresh-open"` 은 되돌릴 때도 열림을 유지하라는 표지다.
 */
import { fillMissingActualFormats } from "../../../src/lib/problem/writeActualFormat";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import type { PrismaClient } from "@prisma/client";

import { rowHoldReasons } from "../../import/textbook/holdReasons";
import { manifestSha256 } from "../../storage/shared-figures.mjs";
import {
  figurePrintWidthMm,
  parseFigureDimensions,
} from "../../../src/lib/figurePrintSize";
import { PAST_EXAM_DIRECT_USE_ALLOWED } from "../../../src/lib/import/convertPastExam";
import { hasUnlinkedFigureChoices } from "../../../src/lib/problem/choiceFigureIndex";
import { checkFigureSlots } from "../../../src/lib/problem/figureSlots";
import {
  hasProblemMetadataTable,
  keepProblemMetadata,
  metadataFate,
  metadataRefillAlert,
  missingProblemMetadata,
  restoreProblemMetadata,
} from "../../../src/lib/problem/metadata/keep";
import { parseProblemContent } from "../../../src/lib/problem/parseProblemContent";
import { hasRasterFigure } from "../../../src/lib/problem/rasterFigure";
import {
  type Batch,
  type BatchItem,
  type FigureMeta,
  type SolveLine,
  type VerdictLine,
  STAGE_URL_PREFIX,
  figureMetaOf,
  fileSha256,
  itemDir,
  keyOf,
  lastVerdicts,
  publicPathOf,
  readBatch,
  readJsonl,
  resolveSolve,
  sha256Of,
  stagedUrl,
  unknownHand,
} from "./batchFormat";
import type { GateResult } from "./gate";
import { lockListPath, readLockList } from "./lockList";
import { composeTextConversion } from "./textConversion";

export const BACKUP_DIR = "scripts/qa/reports/scan-redraw-apply";
const BACKSLASH_FIX_DIR =
  "/Users/bagsoseon/orca/artifacts/scan-figure-lock-20261217";

/** 문항 표의 지금 값 — 싣는 도구가 보는 칸만. */
export interface DbRow {
  id: string;
  problemCode: string;
  /** 출처(`school_textbook` · `past_exam` …) */
  source: string;
  directUseAllowed: boolean;
  figureSource?: string | null;
  figureSvg?: string | null;
  figureUrls: string[];
  figureDims: number[];
  figureSourceMm: number[];
  choiceFigureIndex: number[];
  content: string;
  answer: string;
  solution: string | null;
}

/** 싣는 도구가 바꾸는 칸 — 본문과 그림 칸 넷 */
export interface FigureColumns {
  content: string;
  figureUrls: string[];
  figureDims: number[];
  figureSourceMm: number[];
  choiceFigureIndex: number[];
}

/** 그림 한 장의 «지금» — 파일에서 읽은 것. */
export interface FigureFile {
  /** f<n>.svg 의 해시(없으면 null) */
  svgSha: string | null;
  /** f<n>.text.md 의 해시와 글(없으면 null) */
  textSha: string | null;
  text: string | null;
  meta: FigureMeta | null;
  /**
   * 지금 SVG 바이트에서 지면 함수로 다시 셈한 meta(`figureMetaOf` — 없으면 null). 싣는 치수 · 인쇄 mm 는 이것에서 읽고,
   * 파일의 meta 가 이것과 다르면(예전 셈으로 적은 meta) 싣지 않는다.
   */
  printed: FigureMeta | null;
}

export interface ApplyInput {
  batch: Batch;
  draw: Map<string, VerdictLine>;
  review: Map<string, VerdictLine>;
  /** 풀이 줄 전부(파일 차례 그대로 — 첫 답 · 판정 줄을 `resolveSolve` 가 읽는다) */
  solve: SolveLine[];
  /** 기계 문 — (코드#n) → 그 그림의 마지막 줄 */
  gates: Map<string, GateResult>;
  files: Map<string, FigureFile>;
  /** 저장소 `public/` 에 있는 파일: 주소 → 해시 */
  staged: Map<string, string>;
  /** 공용 그림 목록: 주소 → 해시. null 이면 보지 않는다(드라이런 `--no-manifest`) */
  manifest: Map<string, string> | null;
  /** origin/main 에 배포된 그림: 주소 → 해시(`deployedFromMain`). null 이면 보지 않는다(드라이런 `--no-manifest`) */
  deployed: Map<string, string> | null;
  /** 리드가 스캔 그림 때문에 잠근 문항 id(`lockList.ts`) — 이 밖은 열지 않는다 */
  locked: ReadonlySet<string>;
  db: Map<string, DbRow>;
}

export interface ApplyChange {
  id: string;
  code: string;
  before: FigureColumns;
  after: FigureColumns;
  /** 계획할 때의 정답 · 해설 — 실을 때 그 사이 바뀌었으면 싣지 않는다(CAS) */
  guard: { answer: string; solution: string | null };
  /** 글로 옮겨 본문이 바뀌었나 */
  contentChanged: boolean;
}

export interface BackupChange extends ApplyChange {
  kind?: "refresh-open";
  /** DB 가 직렬화한 원본 행. 이전 백업에는 이 칸이 없다. */
  metadataBefore?: string | null;
}

export interface BackslashFixBackup {
  id: string;
  c: string;
  content: string;
}

export interface ApplyPlan {
  batchId: string;
  total: number;
  changes: ApplyChange[];
  refreshOpen?: true;
  /** 까닭 → 문항 코드들 */
  skipped: Map<string, string[]>;
}

/** 까닭은 «무엇이 모자라나» 한 줄 — 드라이런 표의 열쇠다. 문항마다 **처음 걸린** 까닭 하나만 센다. */
export const REASONS = {
  noRow: "DB 에 없다",
  open: "이미 열려 있다",
  refreshLocked: "아직 잠겨 있다 — 열린 문항만 갱신",
  refreshNotListed: "리드의 스캔 그림 잠금 목록 밖 — 갱신하지 않음",
  refreshRaster: "래스터 그림이 남아 있다",
  refreshEngine: "엔진 그림을 쓰는 문항",
  refreshOther: "현재 그림이 같은 문항의 재작도 SVG 가 아니다",
  refreshHistory: "묶음 원본과 일치하는 적용 백업이 없다",
  alreadyNew: "이미 새 판",
  notLocked: "다른 까닭으로 잠김 — 열지 않음(리드의 스캔 그림 잠금 목록 밖)",
  pastExam: "기출은 출제 금지 — 열지 않음",
  drifted: "묶음을 만든 뒤 DB 가 바뀌었다",
  noVerdict: "판정 없음",
  notPass: "통과 아닌 그림이 있다",
  disagree: "그린 쪽과 검수 쪽 판정이 다르다",
  sameHands: "그린 쪽 · 검수 쪽 · 푸는 쪽이 같은 손이다(--who)",
  hash: "해시 불일치(판정 뒤에 파일이 바뀌었다)",
  gate: "기계 문(gate.jsonl)에 그 바이트로 «걸림 없음» 줄이 없다",
  noMeta: "그림 기록(meta)이 없다",
  staleMeta:
    "그림 기록(meta)의 치수 · 인쇄 폭이 지면 함수로 다시 셈한 값과 다르다 — render.ts --meta-only 로 다시 만든다",
  notStaged: "저장소(public)에 그 바이트가 없다",
  notInManifest: "공용 그림 목록에 그 해시로 없다",
  notDeployed: "배포 전 — 열지 않음(origin/main 의 영수증 · 파일)",
  noSolve: "풀이 맞대기 없음",
  solveMismatch: "풀이 맞대기 불일치",
  solveStale: "풀이 맞대기 뒤에 그림 · 본문이 바뀌었다",
  solvePending: "풀이 맞대기 판정 대기(--match)",
  solveRetrying: "다른 손의 재풀이 또는 판정 대기(--retry)",
  solveRedone: "같은 그림 · 본문을 다른 답으로 다시 푼 줄이 있다",
  solveUnproven: "정답을 보기 전의 첫 답이 안 남았다(예전 꼴 — 다시 푼다)",
  text: "글로 옮김을 본문에 못 넣는다",
  unlinked: "실린 뒤 보기 그림의 짝을 알 수 없다",
  slots: "실린 뒤 그림 자리 검사에 걸린다",
  stillRaster: "바꾼 뒤에도 래스터가 남는다",
  held: "적재기라면 잠갔다",
} as const;

const same = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

const sameFigures = (a: FigureColumns, b: FigureColumns) =>
  same(a.figureUrls, b.figureUrls) &&
  same(a.figureDims, b.figureDims) &&
  same(a.figureSourceMm, b.figureSourceMm) &&
  same(a.choiceFigureIndex, b.choiceFigureIndex);

const sameColumns = (a: FigureColumns, b: FigureColumns) =>
  a.content === b.content && sameFigures(a, b);

export function planApply(input: ApplyInput): ApplyPlan {
  return planWith(input, false);
}

export function planRefreshOpen(
  input: ApplyInput,
  previousChanges: readonly BackupChange[],
  backslashFixes: readonly BackslashFixBackup[] = [],
): ApplyPlan {
  const history = new Map<string, BackupChange[]>();
  for (const change of previousChanges) {
    const entries = history.get(change.id);
    if (entries) entries.push(change);
    else history.set(change.id, [change]);
  }
  return planWith(input, false, history, backslashFixes);
}

function planWith(
  input: ApplyInput,
  stage: boolean,
  history?: ReadonlyMap<string, BackupChange[]>,
  backslashFixes: readonly BackslashFixBackup[] = [],
): ApplyPlan {
  const changes: ApplyChange[] = [];
  const skipped = new Map<string, string[]>();
  const skip = (reason: string, code: string) =>
    skipped.set(reason, [...(skipped.get(reason) ?? []), code]);

  for (const item of input.batch.items) {
    const why = decide(item, input, stage, history, backslashFixes);
    if (typeof why === "string") skip(why, item.problemCode);
    else changes.push(why);
  }
  return {
    batchId: input.batch.batchId,
    total: input.batch.items.length,
    changes,
    skipped,
    ...(history ? { refreshOpen: true } : {}),
  };
}

const withoutMathBoundaries = (content: string) =>
  content.replace(/(?<!\\)\$|\s/g, "");

function refreshDrift(
  item: BatchItem,
  row: DbRow,
  history: readonly BackupChange[],
  backslashFixes: readonly BackslashFixBackup[],
): string | { preserveContent: boolean } {
  if (hasRasterFigure(row.figureUrls)) return REASONS.refreshRaster;
  if (
    row.figureSource === "engine" ||
    row.figureSvg ||
    row.figureUrls.some((url) => /^data:image\/svg\+xml[;,]/i.test(url))
  )
    return REASONS.refreshEngine;
  const prefix = `${STAGE_URL_PREFIX}/${item.problemCode}/`;
  if (
    row.problemCode !== item.problemCode ||
    row.figureUrls.length === 0 ||
    row.figureUrls.some(
      (url) =>
        !url.startsWith(prefix) ||
        !/^f\d+-[a-f0-9]{12}\.svg$/.test(url.slice(prefix.length)),
    )
  )
    return REASONS.refreshOther;

  const hasOriginal = backslashFixes.some(
    (entry) =>
      entry.id === item.problemId &&
      entry.c === item.problemCode &&
      entry.content === item.content,
  );
  const originalForm = withoutMathBoundaries(item.content);
  const applied: Array<{ columns: FigureColumns; preserveContent: boolean }> =
    [];
  // 백업의 after 와 DB 의 그림 칸은 정확히 같아야 한다. 본문 차이는 옛 바이트가 따로 백업된 기호 보정만 잇는다.
  const findApplied = (target: FigureColumns) => {
    const exact = applied.find(({ columns }) => sameColumns(columns, target));
    if (exact) return exact;
    if (
      hasOriginal &&
      target.content !== item.content &&
      withoutMathBoundaries(target.content) === originalForm &&
      applied.some(
        ({ columns }) =>
          columns.content === item.content &&
          columns.figureUrls.length === item.figureUrls.length &&
          sameFigures(columns, target),
      )
    )
      return { columns: target, preserveContent: true };
  };
  for (const entry of history) {
    if (entry.code !== item.problemCode || entry.guard.answer !== item.answer)
      continue;
    if (entry.kind === "refresh-open") {
      const prior = findApplied(entry.before);
      if (
        prior &&
        (!prior.preserveContent ||
          (entry.after.content === entry.before.content &&
            entry.after.figureUrls.length === item.figureUrls.length))
      )
        applied.push({
          columns: entry.after,
          preserveContent: prior.preserveContent,
        });
    } else if (
      entry.kind === undefined &&
      sameColumns(item, entry.before) &&
      sha256Of(entry.before.content) === item.contentSha256
    ) {
      applied.push({ columns: entry.after, preserveContent: false });
    }
  }
  if (applied.length === 0) return REASONS.refreshHistory;
  const previous = findApplied(row);
  return row.answer === item.answer && previous ? previous : REASONS.drifted;
}

/** `stage` — 저장소에 세울 그림을 고를 때(DB 를 안 본다): 잠금 목록 · 출처 · 해설처럼 DB 에서만 아는 문은 건너뛴다. */
function decide(
  item: BatchItem,
  input: ApplyInput,
  stage: boolean,
  history?: ReadonlyMap<string, BackupChange[]>,
  backslashFixes: readonly BackslashFixBackup[] = [],
): string | ApplyChange {
  const row = input.db.get(item.problemId);
  if (!row) return REASONS.noRow;
  if (history && !row.directUseAllowed) return REASONS.refreshLocked;
  if (!history && row.directUseAllowed) return REASONS.open;
  if (!stage && !input.locked.has(row.id))
    return history ? REASONS.refreshNotListed : REASONS.notLocked;
  if (!stage && row.source === "past_exam" && !PAST_EXAM_DIRECT_USE_ALLOWED)
    return REASONS.pastExam;
  let preserveContent = false;
  if (history) {
    const refreshed = refreshDrift(
      item,
      row,
      history.get(row.id) ?? [],
      backslashFixes,
    );
    if (typeof refreshed === "string") return refreshed;
    preserveContent = refreshed.preserveContent;
  } else if (
    !sameFigures(row, item) ||
    sha256Of(row.content) !== item.contentSha256 ||
    row.answer !== item.answer
  ) {
    return REASONS.drifted;
  }

  const count = item.figureUrls.length;
  const urls: string[] = [];
  const dims: number[] = [];
  const mm: number[] = [];
  const texts = new Map<number, string>();
  const shaByFigure: Record<string, string> = {};
  const drawHands = new Set<string>();
  for (let n = 0; n < count; n += 1) {
    const key = keyOf(item.problemCode, n);
    const draw = input.draw.get(key);
    const review = input.review.get(key);
    if (!draw || !review) return REASONS.noVerdict;
    if (draw.verdict !== review.verdict) {
      const passish = (v: string) => v === "통과" || v === "글로 옮김";
      return passish(draw.verdict) && passish(review.verdict)
        ? REASONS.disagree
        : REASONS.notPass;
    }
    if (draw.verdict !== "통과" && draw.verdict !== "글로 옮김")
      return REASONS.notPass;
    // 두 판정은 다른 손이 적는다 — 같은 이름(또는 이름 없음)이면 «독립 검수»가 아니다
    if (
      unknownHand(draw.by) ||
      unknownHand(review.by) ||
      draw.by.trim() === review.by.trim()
    )
      return REASONS.sameHands;
    drawHands.add(draw.by.trim());
    const file = input.files.get(key);
    const current = draw.verdict === "통과" ? file?.svgSha : file?.textSha;
    if (!current || draw.sha256 !== current || review.sha256 !== current)
      return REASONS.hash;
    // 판정 도구가 적을 때 본 기계 문을 싣기 전에 다시 본다 — 그 바이트로 걸림 없는 줄이 지금 gate.jsonl 에 있어야 한다
    const gate = input.gates.get(key);
    if (!gate || gate.sha256 !== current || gate.flags.length > 0)
      return REASONS.gate;
    shaByFigure[String(n)] = current;
    if (draw.verdict === "글로 옮김") {
      texts.set(n, file!.text!);
      continue;
    }
    const meta = file!.meta;
    if (!meta || meta.sha256 !== current) return REASONS.noMeta;
    const printed = file!.printed;
    if (
      !printed ||
      printed.sha256 !== current ||
      printed.newMm !== meta.newMm ||
      printed.viewBox[0] !== meta.viewBox[0] ||
      printed.viewBox[1] !== meta.viewBox[1]
    )
      return REASONS.staleMeta;
    const url = stagedUrl(item.problemCode, n, current);
    if (input.staged.get(url) !== current) return REASONS.notStaged;
    if ((history || input.manifest) && input.manifest?.get(url) !== current)
      return REASONS.notInManifest;
    if ((history || input.deployed) && input.deployed?.get(url) !== current)
      return REASONS.notDeployed;
    urls[n] = url;
    dims[n * 2] = Math.round(printed.viewBox[0]);
    dims[n * 2 + 1] = Math.round(printed.viewBox[1]);
    mm[n] = Math.round(printed.newMm * 10) / 10;
  }

  if (preserveContent && texts.size > 0) return REASONS.drifted;
  const converted = composeTextConversion(
    item.content,
    count,
    item.choiceFigureIndex,
    texts,
  );
  if (!converted.ok) return REASONS.text;
  const after = {
    content: preserveContent ? row.content : converted.content,
    figureUrls: converted.keep.map((n) => urls[n]!),
    figureDims: converted.keep.flatMap((n) => [dims[n * 2]!, dims[n * 2 + 1]!]),
    figureSourceMm: converted.keep.map((n) => mm[n]!),
    choiceFigureIndex: converted.choiceFigureIndex,
  };

  // 정답을 보기 전에 적힌 답을 묶음 본문과 현재 그림에 맞댄다. 첫 풀이가 막혔다면 다른 손 두 답이 모두 일치해야 한다.
  const solved = resolveSolve(input.solve, item.problemCode, {
    contentSha256: sha256Of(converted.content),
    figureSha: shaByFigure,
  });
  if (solved.status === "none") return REASONS.noSolve;
  if (solved.status === "stale") return REASONS.solveStale;
  if (solved.status === "pending") return REASONS.solvePending;
  if (solved.status === "retrying") return REASONS.solveRetrying;
  if (solved.status === "redone") return REASONS.solveRedone;
  if (solved.status === "unproven") return REASONS.solveUnproven;
  if (solved.status !== "match") return REASONS.solveMismatch;
  if (solved.retries?.some((line) => line.publisherAnswer !== item.answer))
    return REASONS.solveMismatch;
  // 푸는 쪽도 그린 쪽과 다른 손이어야 한다
  if (
    [solved.first, ...(solved.retries ?? [])].some(
      (line) => unknownHand(line.by) || drawHands.has(line.by.trim()),
    )
  )
    return REASONS.sameHands;

  // 실린 뒤의 상태로 판다 — «나빠지지 않으면 통과»가 아니다(재작도 4 검수 [막음] 2 (c))
  if (
    hasUnlinkedFigureChoices(
      after.figureUrls.length,
      after.choiceFigureIndex,
      parseProblemContent(after.content).choices,
    )
  )
    return REASONS.unlinked;
  if (
    checkFigureSlots(
      after.content,
      after.figureUrls.length,
      after.choiceFigureIndex,
    ).length > 0
  )
    return REASONS.slots;
  if (hasRasterFigure(after.figureUrls)) return REASONS.stillRaster;
  // 적재기의 잠금 까닭(글에서 읽는 것) — 적재기와 같은 함수(`holdReasons.ts`)
  if (!stage) {
    const held = rowHoldReasons({
      content: after.content,
      answer: row.answer,
      solution: row.solution,
      figureUrls: after.figureUrls,
    });
    if (held.length) return `${REASONS.held}: ${held[0]}`;
  }
  if (history && sameColumns(row, after)) return REASONS.alreadyNew;

  return {
    id: row.id,
    code: item.problemCode,
    before: {
      content: row.content,
      figureUrls: row.figureUrls,
      figureDims: row.figureDims,
      figureSourceMm: row.figureSourceMm,
      choiceFigureIndex: row.choiceFigureIndex,
    },
    after,
    guard: { answer: row.answer, solution: row.solution },
    contentChanged: after.content !== row.content,
  };
}

/**
 * 실린 뒤 그 문항의 그림이 **학습지 · 시험지에서 찍힐 폭(mm)** — 지면 컴포넌트 · 넘침 자가 부르는 함수 그대로.
 * 못 읽는 그림은 `null`(지면은 그때 픽셀 그대로 — 싣는 꼴에서는 나오면 안 된다).
 */
export function printWidthsMm(figures: {
  figureUrls: readonly string[];
  figureDims: readonly number[];
  figureSourceMm: readonly (number | null)[];
}): (number | null)[] {
  return parseFigureDimensions(
    figures.figureUrls.length,
    figures.figureDims,
    figures.figureSourceMm,
    figures.figureUrls,
  ).map((placement) =>
    placement?.sourceMm == null
      ? null
      : Math.round(
          figurePrintWidthMm(placement.sourceMm, placement.maxWidthMm) * 10,
        ) / 10,
  );
}

const list = (values: readonly (number | null)[]) => `[${values.join(",")}]`;

/** 이 도구가 바꾸는 칸 가운데 메타데이터 무효화 트리거가 보는 것 — 치수와 인쇄 폭은 트리거 밖이다. */
const metadataFields = ({
  content,
  figureUrls,
  choiceFigureIndex,
}: FigureColumns) => ({ content, figureUrls, choiceFigureIndex });

/** 갱신 도구와 같은 규칙(`keep.ts`) — kept: 트리거가 안 돈다 · restore: 그림만 바뀌어 같은 값을 되넣는다 · dropped: 본문이 바뀌어 비운다. */
const fateOf = ({ before, after }: ApplyChange) =>
  metadataFate(metadataFields(before), metadataFields(after));

/** 메타데이터 무효화 트리거가 도는가. 치수와 인쇄 폭만 바꾸면 기존 행이 남는다. */
const invalidatesMetadata = (change: ApplyChange) => fateOf(change) !== "kept";

export function summarizeRefresh(
  plan: ApplyPlan,
  metadataIds?: ReadonlySet<string>,
) {
  let changedFigures = 0;
  let metadataRestored = 0;
  const metadataDropped: string[] = [];
  const contentChanged: string[] = [];
  const printWidthChanged: Array<{
    code: string;
    before: (number | null)[];
    after: (number | null)[];
  }> = [];
  for (const change of plan.changes) {
    // 글로 옮긴 앞 그림이 빠져도, 뒤 그림 주소가 같으면 새 그림으로 세지 않는다.
    changedFigures += change.after.figureUrls.filter(
      (url) => !change.before.figureUrls.includes(url),
    ).length;
    if (change.contentChanged) contentChanged.push(change.code);
    if (metadataIds?.has(change.id) && invalidatesMetadata(change)) {
      if (fateOf(change) === "dropped") metadataDropped.push(change.code);
      else metadataRestored += 1;
    }
    const before = printWidthsMm(change.before);
    const after = printWidthsMm(change.after);
    if (!same(before, after))
      printWidthChanged.push({ code: change.code, before, after });
  }
  return {
    changedFigures,
    contentChanged,
    metadataRestored: metadataIds && metadataRestored,
    metadataDropped: metadataIds && metadataDropped,
    printWidthChanged,
  };
}

/** 드라이런 출력 — 분모 · 바꿀 칸 · 풀 문항 · 건너뛸 문항(까닭별). 사유 합이 건너뜀과 안 맞으면 멈춘다. */
export function describePlan(
  plan: ApplyPlan,
  metadata?: number | ReturnType<typeof summarizeRefresh>,
): string[] {
  const refresh =
    plan.refreshOpen &&
    (typeof metadata === "object" ? metadata : summarizeRefresh(plan));
  const action = refresh ? "바꿀" : "풀";
  const out: string[] = [];
  const skippedCount = [...plan.skipped.values()].reduce(
    (a, b) => a + b.length,
    0,
  );
  out.push(`묶음 ${plan.batchId} — 문항 ${plan.total} (분모)`);
  out.push(`  ${action} 문항 ${plan.changes.length}`);
  if (refresh) out.push(`  바꿀 그림 ${refresh.changedFigures}장`);
  out.push(`  건너뛸 문항 ${skippedCount}`);
  for (const [reason, codes] of [...plan.skipped.entries()].sort(
    (a, b) => b[1].length - a[1].length,
  ))
    out.push(
      `    ${String(codes.length).padStart(4)}  ${reason}: ${codes.join(" ")}`,
    );
  if (skippedCount + plan.changes.length !== plan.total)
    throw new Error(
      `🔴 사유 합 ${skippedCount} + ${action} 문항 ${plan.changes.length} 이 분모 ${plan.total} 과 안 맞는다 — 범위가 샜다`,
    );
  const codes = (values: string[]) =>
    values.length ? ` (${values.join(" ")})` : "";
  const metadataLines = (summary: ReturnType<typeof summarizeRefresh>) =>
    summary.metadataDropped !== undefined
      ? [
          `지워졌다 다시 넣을 메타데이터 ${summary.metadataRestored}행`,
          `본문이 바뀌어 지울 메타데이터 ${summary.metadataDropped.length}행${codes(summary.metadataDropped)}`,
        ]
      : ["문항 메타데이터 표가 없어 행을 세지 못했다"];
  if (refresh) {
    out.push(
      `본문이 바뀔 문항 ${refresh.contentChanged.length}${codes(refresh.contentChanged)}`,
    );
    out.push(...metadataLines(refresh));
    out.push(`학습지 인쇄 폭이 바뀔 문항 ${refresh.printWidthChanged.length}`);
    for (const widths of refresh.printWidthChanged)
      out.push(
        `  ${widths.code}  ${list(widths.before)} → ${list(widths.after)} mm`,
      );
  }
  out.push("바꿀 칸:");
  for (const change of plan.changes) {
    const figures = change.after.figureUrls.length;
    const removed = change.before.figureUrls.length - figures;
    out.push(
      `  ${change.code}  figure_urls ${refresh ? "SVG" : "래스터"} ${change.before.figureUrls.length} → SVG ${figures}` +
        (removed > 0 ? ` (글로 옮김 ${removed})` : "") +
        `  figure_dims ${list(change.before.figureDims)} → ${list(change.after.figureDims)}` +
        `  figure_source_mm ${list(change.before.figureSourceMm)} → ${list(change.after.figureSourceMm)}` +
        `  학습지 인쇄 mm ${list(printWidthsMm(change.after))}` +
        `  choice_figure_index [${change.after.choiceFigureIndex.join(",")}]` +
        (change.contentChanged ? "  content 바뀜" : "") +
        (refresh
          ? "  direct_use_allowed true"
          : "  direct_use_allowed false → true"),
    );
  }
  if (plan.changes.length)
    out.push(
      "  figure_source 는 바꾸지 않는다(지면은 이 칸을 안 읽는다 — 크기는 위 세 칸이 정한다)",
    );
  if (typeof metadata === "number")
    out.push(
      `문항 메타데이터가 지워질 행(트리거 — 실을 문항 ${plan.changes.length}의 것): ${metadata}`,
    );
  // 처음 싣기도 갱신과 같은 규칙(`keep.ts`) — 그림만 바뀐 문항은 같은 값으로 다시 넣는다
  else if (!refresh && typeof metadata === "object")
    out.push(...metadataLines(metadata));
  return out;
}

function compareAndSwap(
  change: ApplyChange,
  expected: FigureColumns,
  open: boolean,
) {
  return {
    id: change.id,
    directUseAllowed: open,
    figureUrls: { equals: expected.figureUrls },
    figureDims: { equals: expected.figureDims },
    figureSourceMm: { equals: expected.figureSourceMm },
    choiceFigureIndex: { equals: expected.choiceFigureIndex },
    content: expected.content,
    answer: change.guard.answer,
    solution: change.guard.solution,
  };
}

// 계획과 실행 사이 엔진 그림이 붙거나 문항 코드가 바뀐 경우도 갱신하지 않는다.
function stillRefreshable(code: string) {
  return {
    problemCode: code,
    ...(!PAST_EXAM_DIRECT_USE_ALLOWED
      ? { source: { not: "past_exam" as const } }
      : {}),
    AND: [
      { OR: [{ figureSource: null }, { figureSource: { not: "engine" } }] },
      { OR: [{ figureSvg: null }, { figureSvg: "" }] },
    ],
  };
}

function figureData({
  figureUrls,
  figureDims,
  figureSourceMm,
  choiceFigureIndex,
}: FigureColumns) {
  return { figureUrls, figureDims, figureSourceMm, choiceFigureIndex };
}

/** 백업의 원본 행을 되넣는다(되돌릴 때 — 그림을 되돌리며 트리거가 지금 행을 지운 뒤). */
async function restoreMetadata(
  tx: Parameters<typeof restoreProblemMetadata>[0],
  change: BackupChange,
) {
  if (change.metadataBefore == null) return;
  await restoreProblemMetadata(
    tx,
    change.id,
    change.metadataBefore,
    change.code,
  );
}

/**
 * 한 거래로 싣는다 — 그림 먼저 · 신규 적용은 그다음 한 번에 연다. 갱신은 열림을 유지한다.
 * 한 줄이라도 어긋나면 던져서 거래 전체를 되돌린다(반쪽 싣기 없음).
 * 메타데이터는 갱신 도구와 같은 함수(`keepProblemMetadata`)로 — 그림만 바뀐 문항은 같은 거래에서 같은 값을 되넣는다
 * (처음 싣기 · 갱신 둘 다). 본문이 바뀐(글로 옮긴) 문항은 트리거의 뜻대로 비운다 — `main` 이 커밋 뒤 되읽어 알린다.
 */
export async function applyPlan(
  prisma: Pick<PrismaClient, "$transaction">,
  plan: ApplyPlan,
  backupPath: string,
): Promise<number> {
  if (plan.changes.length === 0) return 0;
  const result = await prisma.$transaction(
    async (tx) => {
      const ids = plan.changes.map((change) => change.id);
      // 문항부터 잠그고 원본 메타데이터를 뜬다(FK 가 새 메타데이터를 붙이는 동안에도 스냅샷과 그림 변경 사이가 안 벌어진다).
      const kept = await keepProblemMetadata(
        tx,
        plan.changes.map((change) => ({
          id: change.id,
          before: metadataFields(change.before),
          after: metadataFields(change.after),
        })),
        async (snapshots) => {
          const backup: BackupChange[] = plan.changes.map((change) => ({
            ...change,
            ...(plan.refreshOpen ? { kind: "refresh-open" } : {}),
            metadataBefore: snapshots.get(change.id) ?? null,
          }));
          writeFileSync(
            backupPath,
            backup.map((change) => JSON.stringify(change)).join("\n") + "\n",
            { flag: "wx", flush: true, mode: 0o600 },
          );
          for (const change of backup) {
            // CAS — 계획한 값(본문 · 정답 · 해설 · 그림 칸 넷)이 그대로일 때만 바꾼다
            const swapped = await tx.problem.updateMany({
              where: {
                ...compareAndSwap(
                  change,
                  change.before,
                  plan.refreshOpen === true,
                ),
                ...(plan.refreshOpen ? stillRefreshable(change.code) : {}),
              },
              data: {
                ...figureData(change.after),
                ...(change.contentChanged
                  ? { content: change.after.content }
                  : {}),
              },
            });
            if (swapped.count !== 1)
              throw new Error(
                `그림을 바꾸지 못했다(그 사이 DB 가 바뀌었다): ${change.code}`,
              );
          }
          if (plan.refreshOpen) return plan.changes.length;
          const opened = await tx.problem.updateMany({
            where: {
              id: { in: ids },
              directUseAllowed: false,
            },
            data: { directUseAllowed: true },
          });
          if (opened.count !== plan.changes.length)
            throw new Error(
              `연 문항 ${opened.count} 이 계획 ${plan.changes.length} 과 다르다`,
            );
          return opened.count;
        },
      );
      return kept.result;
    },
    { timeout: 120_000, maxWait: 20_000 },
  );
  await fillMissingActualFormats(
    prisma,
    plan.changes.map((c) => c.id),
  );
  return result;
}

/** 되돌리기 — 지금 값이 우리가 쓴 값(after · 열림)일 때만 before 로. 갱신 백업은 열림을 유지한다. */
export async function revertChanges(
  prisma: Pick<PrismaClient, "$transaction">,
  changes: BackupChange[],
): Promise<{ reverted: number; skipped: string[] }> {
  const changed: string[] = [];
  const result = await prisma.$transaction(
    async (tx) => {
      const skipped: string[] = [];
      let reverted = 0;
      for (const change of changes) {
        const refresh = change.kind === "refresh-open";
        const before = {
          ...figureData(change.before),
          content: change.before.content,
        };
        // 예전 백업은 먼저 잠근다(CHECK 가 열린 래스터를 거절한다).
        const swapped = await tx.problem.updateMany({
          where: {
            ...compareAndSwap(change, change.after, true),
            ...(refresh ? stillRefreshable(change.code) : {}),
          },
          data: refresh
            ? change.before.content === change.after.content
              ? figureData(change.before)
              : before
            : { directUseAllowed: false },
        });
        if (swapped.count !== 1) {
          skipped.push(change.code);
          continue;
        }
        if (!refresh)
          await tx.problem.updateMany({
            where: { id: change.id },
            data: before,
          });
        // 원본 행은 그림을 되돌리며 트리거가 지금 행을 지운 뒤에 넣는다.
        if (!refresh || invalidatesMetadata(change))
          await restoreMetadata(tx, change);
        changed.push(change.id);
        reverted += 1;
      }
      return { reverted, skipped };
    },
    { timeout: 120_000, maxWait: 20_000 },
  );
  await fillMissingActualFormats(prisma, changed);
  return result;
}

/**
 * 세울 그림 — 판정 · 해시 · 풀이가 다 갖춰져 «저장소에 서면 풀 수 있는» 문항의 SVG 만(DB · 목록은 안 본다).
 * 싣는 계획과 같은 문을 쓴다: 저장소에 이미 섰다고 치고 `planApply` 를 돌려 남는 문항의 그림만 고른다.
 */
export function planStage(
  input: Omit<ApplyInput, "staged" | "manifest" | "deployed" | "db" | "locked">,
): Array<{ code: string; n: number; url: string; sha256: string }> {
  const staged = new Map<string, string>();
  const db = new Map<string, DbRow>();
  for (const item of input.batch.items) {
    for (let n = 0; n < item.figureUrls.length; n += 1) {
      const sha = input.files.get(keyOf(item.problemCode, n))?.svgSha;
      if (sha) staged.set(stagedUrl(item.problemCode, n, sha), sha);
    }
    db.set(item.problemId, {
      id: item.problemId,
      problemCode: item.problemCode,
      source: item.source,
      directUseAllowed: false,
      figureUrls: item.figureUrls,
      figureDims: item.figureDims,
      figureSourceMm: item.figureSourceMm,
      choiceFigureIndex: item.choiceFigureIndex,
      content: item.content,
      answer: item.answer,
      solution: null,
    });
  }
  // 세우기는 DB 를 안 본다 — 잠금 목록 · 출처 · 해설의 문은 싣는 드라이런이 본다
  const plan = planWith(
    { ...input, staged, manifest: null, deployed: null, locked: new Set(), db },
    true,
  );
  const out: Array<{ code: string; n: number; url: string; sha256: string }> =
    [];
  for (const change of plan.changes)
    for (const url of change.after.figureUrls) {
      const m = /\/f(\d+)-[a-f0-9]{12}\.svg$/.exec(url)!;
      out.push({
        code: change.code,
        n: Number(m[1]),
        url,
        sha256: staged.get(url)!,
      });
    }
  return out;
}

// ── 여기부터 부수효과(파일 · DB) ─────────────────────────────────────────────

/** 묶음 폴더에서 그림 파일의 «지금»을 읽는다. */
export function readFigureFiles(
  dir: string,
  batch: Batch,
): Map<string, FigureFile> {
  const out = new Map<string, FigureFile>();
  for (const item of batch.items) {
    const base = itemDir(dir, item.problemCode);
    for (let n = 0; n < item.figureUrls.length; n += 1) {
      const svg = path.join(base, `f${n}.svg`);
      const text = path.join(base, `f${n}.text.md`);
      const meta = path.join(base, `f${n}.meta.json`);
      out.set(keyOf(item.problemCode, n), {
        svgSha: fileSha256(svg),
        textSha: fileSha256(text),
        text: existsSync(text) ? readFileSync(text, "utf8") : null,
        meta: existsSync(meta)
          ? (JSON.parse(readFileSync(meta, "utf8")) as FigureMeta)
          : null,
        printed: existsSync(svg)
          ? figureMetaOf(readFileSync(svg, "utf8"))
          : null,
      });
    }
  }
  return out;
}

/** 저장소에 서 있는 다시 그린 그림: 이 묶음이 가리킬 주소마다 파일의 해시. */
export function readStaged(
  batch: Batch,
  files: Map<string, FigureFile>,
): Map<string, string> {
  const out = new Map<string, string>();
  for (const item of batch.items)
    for (let n = 0; n < item.figureUrls.length; n += 1) {
      const sha = files.get(keyOf(item.problemCode, n))?.svgSha;
      if (!sha) continue;
      const url = stagedUrl(item.problemCode, n, sha);
      const onDisk = fileSha256(publicPathOf(url));
      if (onDisk) out.set(url, onDisk);
    }
  return out;
}

export function readManifest(
  file = "src/config/shared-figures.manifest.json",
): Map<string, string> {
  const doc = JSON.parse(readFileSync(file, "utf8")) as {
    entries: Record<string, { sha256: string }>;
  };
  return new Map(
    Object.entries(doc.entries).map(([url, entry]) => [url, entry.sha256]),
  );
}

/** git 이 파일 바이트에 붙이는 이름(블롭 id) — origin/main 의 파일이 «같은 바이트»인지 견줄 때 쓴다. */
export function gitBlobId(bytes: Buffer | string): string {
  const body = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, "utf8");
  return createHash("sha1")
    .update(`blob ${body.length}\0`)
    .update(body)
    .digest("hex");
}

/** origin/main 의 한 장면 — 공용 그림 목록 · 영수증의 글과 저장소 파일(경로 → 블롭 id). */
export interface MainSnapshot {
  commit: string;
  manifestText: string | null;
  receiptText: string | null;
  /** `public/…` 경로 → git 블롭 id */
  blobs: Map<string, string>;
}

/**
 * origin/main 에 **배포된** 그림 — 주소 → 해시. 영수증이 그 목록에 맞지 않으면(«verified» 아님 · `manifestSha256` 다름 ·
 * 수 · 바이트 다름) 하나도 배포되지 않은 것으로 본다. 주소마다: 그 목록에 그 해시로 있고 · origin/main 에 그 SVG 파일이
 * 지금 저장소의 바이트(`localBlobs`)와 같은 블롭으로 있다. 판정은 공용 그림 도구(`shared-figures.mjs`)의 목록 해시를 그대로 쓴다.
 */
export function deployedFromMain(
  main: MainSnapshot,
  localBlobs: ReadonlyMap<string, string>,
): { deployed: Map<string, string>; why: string | null } {
  const deployed = new Map<string, string>();
  if (!main.manifestText || !main.receiptText)
    return {
      deployed,
      why: `origin/main(${main.commit.slice(0, 9)})에 공용 그림 목록 · 영수증이 없다`,
    };
  let manifest: {
    sourceCommit?: string;
    entries: Record<string, { sha256: string; size: number }>;
  };
  let receipt: Record<string, unknown>;
  try {
    manifest = JSON.parse(main.manifestText);
    receipt = JSON.parse(main.receiptText);
  } catch {
    return {
      deployed,
      why: "origin/main 의 공용 그림 목록 · 영수증을 읽지 못했다",
    };
  }
  const entries = Object.entries(manifest.entries ?? {});
  const totalBytes = entries.reduce((sum, [, entry]) => sum + entry.size, 0);
  let digest: string | null = null;
  try {
    digest = manifestSha256(manifest);
  } catch {
    digest = null;
  }
  if (
    receipt.schemaVersion !== 1 ||
    receipt.status !== "verified" ||
    digest === null ||
    receipt.manifestSha256 !== digest ||
    receipt.sourceCommit !== manifest.sourceCommit ||
    receipt.count !== entries.length ||
    receipt.totalBytes !== totalBytes
  )
    return {
      deployed,
      why: `origin/main(${main.commit.slice(0, 9)})의 영수증이 그 목록과 맞지 않다(status «${String(receipt.status)}» · manifestSha256 ${receipt.manifestSha256 === digest ? "같음" : "다름"})`,
    };
  for (const [url, blob] of localBlobs) {
    const entry = manifest.entries[url];
    if (!entry) continue;
    if (main.blobs.get(publicPathOf(url).split(path.sep).join("/")) !== blob)
      continue;
    deployed.set(url, entry.sha256);
  }
  return { deployed, why: null };
}

/** origin/main 의 목록 · 영수증 · 다시 그린 그림 파일을 읽는다(git 만 — 내려받지 않는다. 최신은 돌리는 사람이 `git fetch`). */
export function readMainSnapshot(): MainSnapshot {
  const git = (args: string[]) =>
    execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: 512 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
  const commit = git(["rev-parse", "--verify", "origin/main"]).trim();
  const show = (file: string) => {
    try {
      return git(["show", `${commit}:${file}`]);
    } catch {
      return null;
    }
  };
  const blobs = new Map<string, string>();
  const tree = git([
    "ls-tree",
    "-r",
    commit,
    "--",
    "public/figures-svg/scan-redraw",
  ]);
  for (const line of tree.split("\n")) {
    const m = /^\d+ blob ([0-9a-f]{40})\t(.+)$/.exec(line);
    if (m) blobs.set(m[2]!, m[1]!);
  }
  return {
    commit,
    manifestText: show("src/config/shared-figures.manifest.json"),
    receiptText: show("src/config/shared-figures.receipt.json"),
    blobs,
  };
}

async function readDb(
  prisma: PrismaClient,
  ids: string[],
  refreshOpen: boolean,
): Promise<Map<string, DbRow>> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    const list = await tx.problem.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        problemCode: true,
        source: true,
        directUseAllowed: true,
        ...(refreshOpen ? { figureSource: true, figureSvg: true } : {}),
        figureUrls: true,
        figureDims: true,
        figureSourceMm: true,
        choiceFigureIndex: true,
        content: true,
        answer: true,
        solution: true,
      },
    });
    return new Map(
      list.map((row) => [row.id, { ...row, source: String(row.source) }]),
    );
  });
}

/** 실을 문항(계획의 changes)의 problem_metadata 행 수 — 그림 칸을 바꾸면 트리거가 지운다. 표가 없으면 undefined. */
export async function countMetadataRows(
  prisma: Pick<PrismaClient, "$transaction">,
  ids: string[],
): Promise<number | undefined> {
  if (ids.length === 0) return 0;
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    if (!(await hasProblemMetadataTable(tx))) return undefined;
    const [row] = await tx.$queryRawUnsafe<{ n: number }[]>(
      "SELECT count(*)::int AS n FROM public.problem_metadata WHERE problem_id = ANY($1::uuid[])",
      ids,
    );
    return row!.n;
  });
}

/** 갱신으로 트리거가 지울 행의 id. 표가 아직 없으면 undefined. */
export async function readRefreshMetadataIds(
  prisma: Pick<PrismaClient, "$transaction">,
  plan: ApplyPlan,
): Promise<Set<string> | undefined> {
  const ids = plan.changes.filter(invalidatesMetadata).map(({ id }) => id);
  if (!ids.length) return new Set();
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    if (!(await hasProblemMetadataTable(tx))) return undefined;
    const rows = await tx.$queryRawUnsafe<{ id: string }[]>(
      "SELECT problem_id AS id FROM public.problem_metadata WHERE problem_id = ANY($1::uuid[])",
      ids,
    );
    return new Set(rows.map(({ id }) => id));
  });
}

function readRefreshHistory(batchId: string): BackupChange[] {
  if (!existsSync(BACKUP_DIR)) return [];
  const prefix = `${batchId}-`;
  const suffix =
    /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z(?:-refresh-open)?\.jsonl$/;
  return readdirSync(BACKUP_DIR)
    .filter(
      (name) =>
        name.startsWith(prefix) && suffix.test(name.slice(prefix.length)),
    )
    .sort()
    .flatMap((name) => readJsonl<BackupChange>(path.join(BACKUP_DIR, name)));
}

export function readBackslashFixBackups(
  dir = BACKSLASH_FIX_DIR,
): BackslashFixBackup[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && /^backslash-fix-.+\.jsonl$/.test(entry.name),
    )
    .flatMap((entry) =>
      readJsonl<BackslashFixBackup>(path.join(dir, entry.name)),
    );
}

/** 기계 문 줄 → (코드#n) 마지막 줄 */
export function lastGates(
  lines: readonly GateResult[],
): Map<string, GateResult> {
  return new Map(lines.map((line) => [keyOf(line.code, line.n), line]));
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const APPLY = args.includes("--apply");
  const refreshOpen = args.includes("--refresh-open");
  const revertAt = args.indexOf("--revert");
  const fixDirAt = args.indexOf("--backslash-fix-dir");
  const backslashFixDir = fixDirAt >= 0 ? args[fixDirAt + 1] : undefined;
  if (
    fixDirAt >= 0 &&
    (!refreshOpen || !backslashFixDir || backslashFixDir.startsWith("--"))
  )
    throw new Error(
      "--backslash-fix-dir <백업 폴더> 는 --refresh-open 과 함께 쓴다",
    );
  if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
    console.error(
      "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
    );
    process.exit(1);
  }
  if (refreshOpen && (revertAt >= 0 || args.includes("--stage")))
    throw new Error("--refresh-open 은 --revert · --stage 와 함께 쓰지 않는다");
  if (refreshOpen && args.includes("--no-manifest"))
    throw new Error("--refresh-open 은 공용 그림 목록 · 배포를 반드시 본다");
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    if (revertAt >= 0) {
      const file = args[revertAt + 1];
      if (!file || !existsSync(file))
        throw new Error("되돌릴 백업 jsonl 을 주어야 한다");
      const changes = readJsonl<BackupChange>(file);
      if (!APPLY) {
        console.log(
          `되돌리기 드라이런 — 백업 ${changes.length}줄. 적용하려면 ALLOW_SHARED_IMPORT=1 … --apply`,
        );
        return;
      }
      const result = await revertChanges(prisma, changes);
      console.log(
        `되돌림 ${result.reverted} · 건너뜀 ${result.skipped.length}${result.skipped.length ? ` (그 뒤 남이 고쳤다: ${result.skipped.join(" ")})` : ""}`,
      );
      return;
    }
    const dir = args.find(
      (a, i) =>
        !a.startsWith("--") &&
        args[i - 1] !== "--locked" &&
        args[i - 1] !== "--backslash-fix-dir",
    );
    if (!dir)
      throw new Error(
        "사용: apply.ts <묶음 폴더> [--locked <잠금 목록>] [--refresh-open [--backslash-fix-dir <백업 폴더>] | --no-manifest] [--apply]",
      );
    const batch = readBatch(dir);
    const files = readFigureFiles(dir, batch);
    if (args.includes("--stage")) {
      const list = planStage({
        batch,
        draw: lastVerdicts(
          readJsonl<VerdictLine>(path.join(dir, "draw-verdicts.jsonl")),
        ),
        review: lastVerdicts(
          readJsonl<VerdictLine>(path.join(dir, "review-verdicts.jsonl")),
        ),
        solve: readJsonl<SolveLine>(path.join(dir, "review-solve.jsonl")),
        gates: lastGates(readJsonl<GateResult>(path.join(dir, "gate.jsonl"))),
        files,
      });
      let written = 0;
      for (const entry of list) {
        const target = publicPathOf(entry.url);
        const already = fileSha256(target) === entry.sha256;
        console.log(
          `${already ? "=" : args.includes("--write") ? "+" : "·"} ${entry.url}`,
        );
        if (already || !args.includes("--write")) continue;
        mkdirSync(path.dirname(target), { recursive: true });
        copyFileSync(
          path.join(itemDir(dir, entry.code), `f${entry.n}.svg`),
          target,
        );
        if (fileSha256(target) !== entry.sha256)
          throw new Error(`복사한 바이트가 다르다: ${entry.url}`);
        written += 1;
      }
      console.log(
        `세울 그림 ${list.length}장 · 새로 쓴 것 ${written}${args.includes("--write") ? "" : " (드라이런 — --write 로 쓴다)"}`,
      );
      return;
    }
    const useManifest = !args.includes("--no-manifest");
    if (APPLY && !useManifest)
      throw new Error(
        "--apply 는 공용 그림 목록 · 배포를 반드시 본다(--no-manifest 금지)",
      );
    const lockFile = lockListPath(args);
    const locked = readLockList(lockFile);
    console.log(`잠금 목록 ${locked.size}건 — ${lockFile}`);
    const rows = await readDb(
      prisma,
      batch.items.map((i) => i.problemId),
      refreshOpen,
    );
    const staged = readStaged(batch, files);
    let deployed: Map<string, string> | null = null;
    if (useManifest) {
      const main = readMainSnapshot();
      const localBlobs = new Map(
        [...staged.keys()].map((url) => [
          url,
          gitBlobId(readFileSync(publicPathOf(url))),
        ]),
      );
      const result = deployedFromMain(main, localBlobs);
      deployed = result.deployed;
      console.log(
        `배포 확인 — origin/main ${main.commit.slice(0, 9)} · 배포된 그림 ${deployed.size}/${staged.size}장` +
          (result.why ? ` · ${result.why}` : ""),
      );
    }
    const input: ApplyInput = {
      batch,
      draw: lastVerdicts(
        readJsonl<VerdictLine>(path.join(dir, "draw-verdicts.jsonl")),
      ),
      review: lastVerdicts(
        readJsonl<VerdictLine>(path.join(dir, "review-verdicts.jsonl")),
      ),
      solve: readJsonl<SolveLine>(path.join(dir, "review-solve.jsonl")),
      gates: lastGates(readJsonl<GateResult>(path.join(dir, "gate.jsonl"))),
      files,
      staged,
      manifest: useManifest ? readManifest() : null,
      deployed,
      locked,
      db: rows,
    };
    const plan = refreshOpen
      ? planRefreshOpen(
          input,
          readRefreshHistory(batch.batchId),
          readBackslashFixBackups(backslashFixDir),
        )
      : planApply(input);
    // 처음 싣기 · 갱신 둘 다 같은 규칙 — 그림만 바뀐 문항은 다시 넣고 본문이 바뀐 문항은 비운다(`keep.ts`)
    const metadata = summarizeRefresh(
      plan,
      await readRefreshMetadataIds(prisma, plan),
    );
    const refresh = refreshOpen ? metadata : undefined;
    const lines = describePlan(plan, metadata);
    for (const line of lines) console.log(line);
    const dryrunPath = path.join(
      dir,
      refreshOpen ? "refresh-open-dryrun.json" : "apply-dryrun.json",
    );
    writeFileSync(
      dryrunPath,
      JSON.stringify(
        {
          at: new Date().toISOString(),
          manifest: useManifest,
          total: plan.total,
          ...(refreshOpen
            ? {
                mode: "refresh-open",
                refresh: { ...refresh, codes: plan.changes.map((c) => c.code) },
              }
            : { open: plan.changes.map((c) => c.code) }),
          skipped: Object.fromEntries(plan.skipped),
          changes: plan.changes,
          metadata: {
            restored: metadata.metadataRestored,
            dropped: metadata.metadataDropped,
          },
        },
        null,
        1,
      ),
    );
    if (!APPLY) {
      console.log(`\n드라이런이다 — DB 를 한 건도 안 바꿨다(${dryrunPath}).`);
      return;
    }
    mkdirSync(BACKUP_DIR, { recursive: true });
    const backup = path.join(
      BACKUP_DIR,
      `${batch.batchId}-${new Date().toISOString().replace(/[:.]/g, "-")}${refreshOpen ? "-refresh-open" : ""}.jsonl`,
    );
    const applied = await applyPlan(prisma, plan, backup);
    if (applied > 0)
      console.log(`\n백업 → ${backup} (그림을 바꾸기 전에 썼다)`);
    const saved = applied > 0 ? readJsonl<BackupChange>(backup) : [];
    const withMetadata = saved.filter((c) => c.metadataBefore != null);
    const { metadataRestored, metadataDropped } = summarizeRefresh(
      plan,
      new Set(withMetadata.map((c) => c.id)),
    );
    const codes = metadataDropped?.join(" ");
    console.log(
      `${refreshOpen ? "열린 문항 갱신" : "실음 · 엶"} ${applied}건 · 메타데이터 복구 ${metadataRestored}행 · 본문 변경으로 지운 메타데이터 ${metadataDropped?.length}행` +
        (codes ? ` (${codes})` : "") +
        " — 이어서 npm run check:figures",
    );
    // 커밋 뒤 되읽기 — 원본 행이 있던 문항 가운데 지금 빈 것(들어간 것이 아니라 남은 것을 센다)
    const missing = new Set(
      await missingProblemMetadata(
        prisma,
        withMetadata.map((c) => c.id),
      ),
    );
    const alert = metadataRefillAlert(
      withMetadata
        .filter((c) => missing.has(c.id))
        .map((c) => ({
          id: c.id,
          label: c.code,
          snapshot: c.metadataBefore ?? undefined,
        })),
    );
    for (const line of alert) console.log(line);
    if (alert.length) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /scan-redraw[\\/]apply\.ts$/.test(process.argv[1]))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "Error");
    process.exitCode = 1;
  });
