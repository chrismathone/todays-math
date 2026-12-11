/**
 * «검수 끝» 표지 — 판 폴더마다 `review.json` 을 쓴다(`review: []` 이면 끝 · 남으면 항목마다 까닭). 규칙은 `lib/review.ts`.
 * 값이 들지 않는다(파일 · 캐시만 읽는다). 세트 저장소의 싣기가 이 파일로 «검수를 마친 회차»만 싣는다.
 *
 *   npx tsx scripts/listening-practice/variants/review-set.ts --grade 고1 --round 2025-1 [--level low]        # 판정만 찍는다
 *   npx tsx scripts/listening-practice/variants/review-set.ts --grade 고1 --round 2025-1 --write              # review.json 을 쓴다
 *   npx tsx scripts/listening-practice/variants/review-set.ts --all [--write]                                 # 판 폴더 전부
 *   npx tsx scripts/listening-practice/variants/review-set.ts --grade 중2 --round 2026-1 --level mid --accept-metrics "<리드 결정>" [--write]
 *
 * 8단계 잰 값(`metrics.json` 의 `verdict`)의 기준 밖 줄은 «metrics_out_of_band» 로 남는다(3차 검토 3S3). 리드가 받기로
 * 정한 판은 `--accept-metrics "<까닭>"`(한 판만 — `--level` 이 있어야 한다)으로 그 판의 지금 기준 밖 줄을
 * `_shared/metrics-accepted.jsonl` 에 적는다. 받은 줄은 글자 그대로 견준다 — 다시 재어 값이 바뀌면 다시 정한다.
 *
 * README 9단계 끝에 돌린다. 여러 번 돌려도 같다(`builtAt` 만 바뀐다).
 * `files` 는 싣는 바이트 전부의 지문 — 세트 폴더 기준 POSIX 경로 → 소문자 hex sha256, `set.json` · `audio.mp3` ·
 * `images/` 아래 파일 전부 — 숨김(«.» 로 시작)은 뺀다(작업 파일 — cost.json · transcripts · clip-* · timeline · solve-*.md … — 은 넣지 않는다).
 * 세트 저장소의 싣기는 지금 바이트가 이것과 하나라도 다르면 `REVIEW_STALE` 로 거절한다 — 그림을 붙인 뒤 · 다시 합성한 뒤
 * 표지를 다시 쓴다. `setSha256`(set.json 만)은 옛 읽기용으로 남긴다.
 */
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { listeningPracticeSetSchema } from "../../../src/contracts/listeningPractice.contract";
import {
  DATA_ROOT,
  GRADES,
  LEVELS,
  LEVEL_LABELS,
  SHARED_DIR,
  argValue,
  clipCacheDir,
  levelDir,
  levelFromArgs,
  parseRoundRef,
  roundFromArgs,
  roundLabel,
  variantRoot,
  type RoundRef,
  type VariantLevel,
} from "./lib/paths";
import {
  placeCachedClips,
  speechRequests,
  timelineClipsForFile,
} from "./synthesize";
import {
  metricsLinesFor,
  readMetricsVerdict,
  recordedSourceSha256,
  reviewSet,
  solveEntriesFor,
  solveFileLevel,
  type ReviewInput,
  type SolveFile,
} from "./lib/review";
import { solveSheetDigests } from "./solve-sheet";
import { sourceFileSha256 } from "./lib/source";
import { metricsInputs } from "./metrics";

/** 리드가 받기로 정한 8단계 기준 밖 줄의 장부(한 줄 = 판 하나의 줄 하나). */
export const METRICS_ACCEPTED = path.join(SHARED_DIR, "metrics-accepted.jsonl");

const roundKey = (ref: RoundRef) => `${ref.grade}/${ref.year}-${ref.round}`;

/** 그 판에 받은 기준 밖 줄(글자 그대로). */
export function acceptedMetricsLines(
  ref: RoundRef,
  level: VariantLevel,
  file = METRICS_ACCEPTED,
): Set<string> {
  if (!existsSync(file)) return new Set();
  const out = new Set<string>();
  for (const raw of readFileSync(file, "utf8").split("\n")) {
    if (!raw.trim()) continue;
    const entry = JSON.parse(raw) as {
      round?: unknown;
      level?: unknown;
      line?: unknown;
    };
    if (
      entry.round === roundKey(ref) &&
      entry.level === level &&
      typeof entry.line === "string"
    )
      out.add(entry.line);
  }
  return out;
}

/** 그 판의 8단계 입력 — `metrics.json` 의 판정 · 지금 입력의 지문 · 받은 줄. */
function metricsFor(ref: RoundRef, level: VariantLevel) {
  const inputs = metricsInputs(ref);
  return {
    verdict: readMetricsVerdict(
      readJson<unknown>(path.join(variantRoot(ref), "metrics.json")),
    ),
    current: {
      originalStructureSha256: inputs.originalStructureSha256,
      sourceSha256: inputs.levels[level].sourceSha256,
      timelineSha256: inputs.levels[level].timelineSha256,
    },
    accepted: acceptedMetricsLines(ref, level),
  };
}

/**
 * `--accept-metrics "<까닭>"` — 그 판의 지금 기준 밖 줄을 받은 줄 장부에 적는다. 잰 뒤에 입력이 바뀌었거나 잰 값이
 * 없으면 던진다(먼저 metrics.ts). 적은 줄 수를 돌려준다.
 */
export function acceptMetrics(
  ref: RoundRef,
  level: VariantLevel,
  reason: string,
  file = METRICS_ACCEPTED,
): string[] {
  const metrics = metricsFor(ref, level);
  const { verdict, current } = metrics;
  const measured = verdict?.inputs.levels[level];
  if (
    !verdict ||
    verdict.beforeSynthesis ||
    !measured ||
    verdict.inputs.originalStructureSha256 !==
      current.originalStructureSha256 ||
    measured.sourceSha256 !== current.sourceSha256 ||
    measured.timelineSha256 !== current.timelineSha256
  )
    throw new Error(
      "8단계 잰 값이 없거나 지금 원고 · 차례표 · 원본과 다릅니다 — 먼저 metrics.ts 를 돌리세요(값 0).",
    );
  const lines = metricsLinesFor(level, verdict).filter(
    (line) => !acceptedMetricsLines(ref, level, file).has(line),
  );
  if (lines.length) {
    mkdirSync(path.dirname(file), { recursive: true });
    appendFileSync(
      file,
      lines
        .map(
          (line) =>
            `${JSON.stringify({ at: new Date().toISOString(), round: roundKey(ref), level, line, reason })}\n`,
        )
        .join(""),
    );
  }
  return lines;
}
import { writeFileAtomic } from "./lib/openai";

const mtime = (file: string) =>
  existsSync(file) ? statSync(file).mtimeMs : null;
const readJson = <T>(file: string): T | null => {
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
};

const sha256 = (file: string) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

/** 표지의 `files` — 싣는 바이트 전부(`set.json` · `audio.mp3` · `images/` 아래 전부 · 숨김 제외)의 지문. 열쇠는 정렬한다. */
export function reviewFiles(dir: string): Record<string, string> {
  const out: [string, string][] = [];
  for (const name of ["set.json", "audio.mp3"]) {
    const file = path.join(dir, name);
    if (existsSync(file) && statSync(file).isFile())
      out.push([name, sha256(file)]);
  }
  const walk = (rel: string) => {
    const abs = path.join(dir, ...rel.split("/"));
    for (const entry of readdirSync(abs)) {
      // 숨김(«.» 로 시작 — Finder 의 .DS_Store · ._* 등)은 싣는 그림이 아니다 — 그 하나로 표지가 낡지 않게 뺀다.
      if (entry.startsWith(".")) continue;
      const childRel = `${rel}/${entry}`;
      const child = path.join(abs, entry);
      const stat = statSync(child);
      if (stat.isDirectory()) walk(childRel);
      else if (stat.isFile()) out.push([childRel, sha256(child)]);
    }
  };
  const images = path.join(dir, "images");
  if (existsSync(images) && statSync(images).isDirectory()) walk("images");
  out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(out);
}

/** 지문을 판정 앞뒤로 두 번 센다 — 그 사이에 바뀌었으면(`stable: false`) 판정과 지문이 다른 바이트를 본 것이다. */
export async function judgeWithFiles<T>(
  dir: string,
  judge: () => Promise<T> | T,
): Promise<{ result: T; files: Record<string, string>; stable: boolean }> {
  const files = reviewFiles(dir);
  const result = await judge();
  const stable = JSON.stringify(reviewFiles(dir)) === JSON.stringify(files);
  return { result, files, stable };
}

function solveFiles(ref: RoundRef, level: VariantLevel): SolveFile[] {
  const dir = path.join(variantRoot(ref), "blind-solve");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .flatMap((name) => {
      const fileLevel = solveFileLevel(name);
      if (fileLevel === undefined) return [];
      const entries = solveEntriesFor(
        readJson(path.join(dir, name)),
        level,
        fileLevel,
      );
      return entries
        ? [{ name, mtimeMs: statSync(path.join(dir, name)).mtimeMs, entries }]
        : [];
    });
}

export async function reviewLevel(ref: RoundRef, level: VariantLevel) {
  const dir = levelDir(ref, level);
  // 지문은 판정 앞뒤로 두 번 — 그 사이에 다른 프로세스(다시 합성 · 그림 붙이기)가 바꿨으면 판정과 지문이 다른 바이트를 본 것이다.
  const { result, files, stable } = await judgeWithFiles(dir, () =>
    judgeLevel(ref, level, dir),
  );
  return { ...result, setSha256: files["set.json"] ?? null, files, stable };
}

async function judgeLevel(ref: RoundRef, level: VariantLevel, dir: string) {
  const { source, steps, requests } = speechRequests(ref, level);
  const setFile = path.join(dir, "set.json");
  const setRaw = readJson<unknown>(setFile);
  let set: ReviewInput["set"] = null;
  let setError: string | undefined;
  if (setRaw) {
    const parsed = listeningPracticeSetSchema.safeParse(setRaw);
    if (parsed.success) set = parsed.data;
    else setError = parsed.error.issues[0]?.message ?? "parse 실패";
  }
  const timeline = readJson<{ clips: unknown[] }>(
    path.join(dir, "timeline.json"),
  );
  const placed = await placeCachedClips(steps, requests, clipCacheDir(ref));
  const synthesisCurrent =
    Boolean(timeline && placed.timeline) &&
    JSON.stringify(timeline!.clips) ===
      JSON.stringify(timelineClipsForFile(placed.timeline!));
  const synthesis = readJson<{ sourceSha256?: unknown }>(
    path.join(dir, "synthesis.json"),
  );
  const result = reviewSet({
    level,
    source,
    set,
    setError,
    sourceSha256: sourceFileSha256(path.join(dir, "source.json")),
    synthesizedSourceSha256: recordedSourceSha256(synthesis),
    mtimes: {
      source: mtime(path.join(dir, "source.json"))!,
      set: mtime(path.join(dir, "set.json")),
      audio: mtime(path.join(dir, "audio.mp3")),
      transcriptCheck: mtime(path.join(dir, "transcript-check.json")),
    },
    synthesisCurrent,
    solves: solveFiles(ref, level),
    sheetDigests: solveSheetDigests(source),
    metrics: metricsFor(ref, level),
    clips: new Map(requests.map((r) => [r.clip.clipId, r.request.input])),
    clipQa: readJson(path.join(dir, "clip-qa.json")),
    transcriptCheck: readJson(path.join(dir, "transcript-check.json")),
  });
  return result;
}

function targets(): { ref: RoundRef; level: VariantLevel }[] {
  if (!process.argv.includes("--all")) {
    const ref = roundFromArgs();
    const levels = process.argv.includes("--level")
      ? [levelFromArgs()]
      : [...LEVELS];
    return levels.map((level) => ({ ref, level }));
  }
  const out: { ref: RoundRef; level: VariantLevel }[] = [];
  for (const grade of GRADES) {
    const gradeDir = path.join(DATA_ROOT, "listening-variants", grade);
    if (!existsSync(gradeDir)) continue;
    for (const name of readdirSync(gradeDir).sort()) {
      let ref: RoundRef;
      try {
        ref = parseRoundRef(grade, name);
      } catch {
        continue;
      }
      for (const level of LEVELS) out.push({ ref, level });
    }
  }
  return out;
}

/** 판 하나의 판정(`reviewLevel` 의 값) — 시험은 판정을 바꿔 끼운다. */
export type LevelReview = Awaited<ReturnType<typeof reviewLevel>>;

/** 표지 `review.json` 의 글. */
export function reviewJson(
  ref: RoundRef,
  level: VariantLevel,
  result: LevelReview,
  builtAt = new Date(),
) {
  return {
    round: `${ref.grade}/${ref.year}-${ref.round}`,
    level,
    builtAt: builtAt.toISOString(),
    setSha256: result.setSha256,
    files: result.files,
    issues: [],
    review: result.review,
    humanListen: result.humanListen,
    checks: result.checks,
  };
}

/**
 * 판마다 판정하고(`--write` 면) 표지를 쓴다. 판정하는 동안 싣는 바이트가 바뀐 판(`stable: false`)은 쓰지 않고 건너뛰며,
 * 그런 판이 하나라도 있으면 종료 코드 1 — 갈래가 «다 썼다»로 읽지 않게(2차 검토 §6.1).
 */
export async function runReviews(
  list: { ref: RoundRef; level: VariantLevel }[],
  options: {
    write: boolean;
    judge?: (ref: RoundRef, level: VariantLevel) => Promise<LevelReview>;
  },
): Promise<{ done: number; open: number; busy: string[]; exitCode: 0 | 1 }> {
  const judge = options.judge ?? reviewLevel;
  let done = 0;
  let open = 0;
  const busy: string[] = [];
  const reasons = new Map<string, number>();
  for (const { ref, level } of list) {
    if (!existsSync(path.join(levelDir(ref, level), "source.json"))) continue;
    const result = await judge(ref, level);
    const label = `${roundLabel(ref)} ${LEVEL_LABELS[level]}`;
    if (!result.stable) {
      // 판정하는 동안 싣는 바이트가 바뀌었다 — 다른 프로세스가 쓰는 중. 표지를 쓰지 않는다(옛 표지는 지문이 안 맞아 거절된다).
      busy.push(label);
      console.log(
        `${label}: 판정하는 동안 set.json · audio.mp3 · images/ 가 바뀜 — 쓰는 중으로 보고 건너뜀. 끝난 뒤 다시 돌리세요`,
      );
      continue;
    }
    if (result.review.length) open++;
    else done++;
    for (const r of result.review)
      reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + 1);
    const listen = result.humanListen.length
      ? ` · 사람 청취 ${result.humanListen.length}`
      : "";
    console.log(
      result.review.length
        ? `${label}: 남음 ${result.review.length} — ${result.review.map((r) => r.note).join(" | ")}${listen}`
        : `${label}: 끝${listen}`,
    );
    if (options.write)
      writeFileAtomic(
        path.join(levelDir(ref, level), "review.json"),
        `${JSON.stringify(reviewJson(ref, level, result), null, 2)}\n`,
      );
  }
  console.log(
    `\n끝 ${done}판 · 남음 ${open}판${reasons.size ? ` (까닭: ${[...reasons].map(([r, n]) => `${r} ${n}`).join(" · ")})` : ""}` +
      (busy.length ? ` · 건너뜀 ${busy.length}판(쓰는 중)` : "") +
      (options.write
        ? " — review.json 을 썼습니다."
        : " — 판정만 찍었습니다. 쓰려면 --write."),
  );
  return { done, open, busy, exitCode: busy.length ? 1 : 0 };
}

async function main() {
  if (process.argv.includes("--accept-metrics")) {
    const reason = argValue("--accept-metrics")?.trim();
    if (!reason)
      throw new Error(
        '--accept-metrics 에는 까닭 글을 주세요(예: --accept-metrics "리드 결정 …").',
      );
    if (process.argv.includes("--all") || !process.argv.includes("--level"))
      throw new Error(
        "--accept-metrics 는 한 판만 — --grade · --round · --level 을 주세요.",
      );
    const ref = roundFromArgs();
    const level = levelFromArgs();
    const lines = acceptMetrics(ref, level, reason);
    console.log(
      lines.length
        ? `받은 기준 밖 줄 ${lines.length}(장부에 남김): ${lines.join(" · ")}`
        : "받을 기준 밖 줄이 없습니다(이미 받았거나 기준 안).",
    );
  }
  process.exitCode = (
    await runReviews(targets(), { write: process.argv.includes("--write") })
  ).exitCode;
}

if (process.argv[1]?.endsWith("review-set.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
