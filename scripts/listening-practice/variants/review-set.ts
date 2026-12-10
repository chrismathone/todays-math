/**
 * «검수 끝» 표지 — 판 폴더마다 `review.json` 을 쓴다(`review: []` 이면 끝 · 남으면 항목마다 까닭). 규칙은 `lib/review.ts`.
 * 값이 들지 않는다(파일 · 캐시만 읽는다). 세트 저장소의 싣기가 이 파일로 «검수를 마친 회차»만 싣는다.
 *
 *   npx tsx scripts/listening-practice/variants/review-set.ts --grade 고1 --round 2025-1 [--level low]        # 판정만 찍는다
 *   npx tsx scripts/listening-practice/variants/review-set.ts --grade 고1 --round 2025-1 --write              # review.json 을 쓴다
 *   npx tsx scripts/listening-practice/variants/review-set.ts --all [--write]                                 # 판 폴더 전부
 *
 * README 9단계 끝에 돌린다. 여러 번 돌려도 같다(`builtAt` 만 바뀐다).
 * `setSha256` 은 표지를 쓸 때의 `set.json` 바이트의 sha256 — 싣기는 지금 `set.json` 과 맞지 않으면 «낡은 표지»로 거절한다
 * (그림을 붙이거나 다시 합성했으면 표지를 다시 쓴다).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { listeningPracticeSetSchema } from "../../../src/contracts/listeningPractice.contract";
import {
  DATA_ROOT,
  GRADES,
  LEVELS,
  LEVEL_LABELS,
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
  reviewSet,
  solveEntriesFor,
  solveFileLevel,
  type ReviewInput,
  type SolveFile,
} from "./lib/review";
import { solveSheetDigests } from "./solve-sheet";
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
  const { source, steps, requests } = speechRequests(ref, level);
  const setFile = path.join(dir, "set.json");
  const setSha256 = existsSync(setFile)
    ? createHash("sha256").update(readFileSync(setFile)).digest("hex")
    : null;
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
  const result = reviewSet({
    level,
    source,
    set,
    setError,
    mtimes: {
      source: mtime(path.join(dir, "source.json"))!,
      set: mtime(path.join(dir, "set.json")),
      audio: mtime(path.join(dir, "audio.mp3")),
      transcriptCheck: mtime(path.join(dir, "transcript-check.json")),
    },
    synthesisCurrent,
    solves: solveFiles(ref, level),
    sheetDigests: solveSheetDigests(source),
    clips: new Map(requests.map((r) => [r.clip.clipId, r.request.input])),
    clipQa: readJson(path.join(dir, "clip-qa.json")),
    transcriptCheck: readJson(path.join(dir, "transcript-check.json")),
  });
  return { ...result, setSha256 };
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

async function main() {
  const write = process.argv.includes("--write");
  let done = 0;
  let open = 0;
  const reasons = new Map<string, number>();
  for (const { ref, level } of targets()) {
    if (!existsSync(path.join(levelDir(ref, level), "source.json"))) continue;
    const result = await reviewLevel(ref, level);
    const label = `${roundLabel(ref)} ${LEVEL_LABELS[level]}`;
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
    if (write)
      writeFileAtomic(
        path.join(levelDir(ref, level), "review.json"),
        `${JSON.stringify(
          {
            round: `${ref.grade}/${ref.year}-${ref.round}`,
            level,
            builtAt: new Date().toISOString(),
            setSha256: result.setSha256,
            issues: [],
            review: result.review,
            humanListen: result.humanListen,
            checks: result.checks,
          },
          null,
          2,
        )}\n`,
      );
  }
  console.log(
    `\n끝 ${done}판 · 남음 ${open}판${reasons.size ? ` (까닭: ${[...reasons].map(([r, n]) => `${r} ${n}`).join(" · ")})` : ""}` +
      (write
        ? " — review.json 을 썼습니다."
        : " — 판정만 찍었습니다. 쓰려면 --write."),
  );
}

if (process.argv[1]?.endsWith("review-set.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
