/**
 * 그림 짝 적기 — 받은 그림 파일이 어떤 그림 설명으로 그린 것인지(`briefSha256`)를 그 세트의 `images/manifest.json` 에 적는다.
 * 붙이기(`attach-images.ts` · `synthesize.ts`)는 지금 원고의 설명 지문과 이 값이 같을 때만 붙인다(2차 검토 2F2).
 * 값이 들지 않는다.
 *
 *   # 목록째 — Codex 에 맡긴 그 목록(`--list-pending --out 맡긴-목록-1211.json`)의 줄마다, 그 `file` 자리에 그림이 와 있는 칸만
 *   npx tsx scripts/listening-practice/variants/record-image.ts --from 맡긴-목록-1211.json
 *   # 한 장 — 지문은 그 그림을 맡길 때 받은 목록 줄의 briefSha256
 *   npx tsx scripts/listening-practice/variants/record-image.ts --grade 고1 --round 2025-1 --level low --file q01-c2.png --brief <briefSha256>
 *
 * 그림 파일은 먼저 `images/` 에 두어야 한다(PNG 머리가 있어야 적는다).
 * `--from` 은 목록이 «그 그림을 그린 목록»일 때만 적는다(3차 검토 3F3) — 줄마다 거절하는 것:
 *   · 목록을 뽑을 때 이미 그림이 있던 칸(`status` 가 missing 이 아님) — 그 목록으로 그린 그림이 아니다.
 *   · 그림 파일이 목록보다 먼저 있었다(파일 시각 < 목록의 `listedAt` — 옛 목록은 목록 파일의 시각).
 *   · 목록 뒤에 그 칸의 그림 설명이 바뀌었다(목록의 `briefSha256` ≠ 지금 원고) — 다시 그릴 칸.
 *   원고의 다른 곳만 바뀐 것(`sourceSha256` 이 다르나 그 칸의 설명은 같음)은 알리기만 한다.
 * 거절한 줄이 있으면 나머지는 적고 종료 코드 1. 거절된 그림은 다시 그리거나, 맡길 때의 값을 알면 한 장씩 적는다.
 * 한 장 적기는 지금 원고의 설명과 다른 지문이면 적되 알린다 — 그 그림은 붙지 않는다(옛 설명으로 그린 것).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  DATA_ROOT,
  argValue,
  levelDir,
  levelFromArgs,
  roundFromArgs,
  roundLabel,
} from "./lib/paths";
import {
  IMAGE_MANIFEST,
  imageBriefs,
  pngSize,
  readImageManifest,
  recordImageBrief,
} from "./lib/images";
import { sourceFileSha256, variantSourceSchema } from "./lib/source";
import { writeFileAtomic } from "./lib/openai";

/** 그림 시각과 목록 시각을 견줄 때의 여유(ms) — 파일 시각의 반올림 · 같은 초 안의 두기. */
export const LIST_TIME_SLACK_MS = 2_000;

/** 그 `images/` 폴더의 manifest 에 여러 줄을 적는다. 지금 원고와 다른 지문의 수를 돌려준다. */
function recordInto(
  dir: string,
  entries: { file: string; brief: string }[],
  currentBriefs: Map<string, string> | null,
): { recorded: number; stale: string[] } {
  let manifest = readImageManifest(dir);
  const stale: string[] = [];
  for (const { file, brief } of entries) {
    const bytes = readFileSync(path.join(dir, file));
    if (!pngSize(bytes))
      throw new Error(`${path.join(dir, file)} 은 PNG 가 아닙니다.`);
    manifest = recordImageBrief(manifest, file, brief);
    if (currentBriefs && currentBriefs.get(file) !== brief) stale.push(file);
  }
  writeFileAtomic(
    path.join(dir, IMAGE_MANIFEST),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return { recorded: entries.length, stale };
}

function briefsOf(levelFolder: string): Map<string, string> | null {
  const file = path.join(levelFolder, "source.json");
  return existsSync(file)
    ? imageBriefs(
        variantSourceSchema.parse(JSON.parse(readFileSync(file, "utf8"))),
      )
    : null;
}

interface ListRow {
  file?: unknown;
  briefSha256?: unknown;
  status?: unknown;
  listedAt?: unknown;
  sourceSha256?: unknown;
}

/**
 * 목록 한 줄을 적어도 되는가(순수 — 3F3). 거절이면 까닭, 받으면 null. `imageMtimeMs` 는 그림 파일의 시각,
 * `listedAtMs` 는 목록을 만든 시각, `currentBrief` 는 지금 원고의 그 칸 설명 지문(칸이 없으면 undefined).
 */
export function listRowRefusal(row: {
  status?: unknown;
  briefSha256: string;
  imageMtimeMs: number;
  listedAtMs: number;
  currentBrief: string | undefined;
}): string | null {
  if (row.status !== undefined && row.status !== "missing")
    return `목록을 뽑을 때 이미 그림이 있던 칸(${String(row.status)}) — 이 목록으로 그린 그림이 아님`;
  if (row.imageMtimeMs < row.listedAtMs - LIST_TIME_SLACK_MS)
    return "그림 파일이 목록보다 먼저 있었음 — 이 목록으로 그린 그림이 아님";
  if (row.currentBrief === undefined) return "지금 원고에 그 그림 칸이 없음";
  if (row.currentBrief !== row.briefSha256)
    return "목록 뒤에 그 칸의 그림 설명이 바뀜 — 다시 그릴 칸";
  return null;
}

function fromList(listFile: string) {
  const list = JSON.parse(readFileSync(listFile, "utf8")) as ListRow[];
  if (!Array.isArray(list))
    throw new Error("목록은 --list-pending 이 낸 JSON 배열이어야 합니다.");
  const root = path.join(DATA_ROOT, "listening-variants") + path.sep;
  const listFileMs = statSync(listFile).mtimeMs;
  // 먼저 줄을 다 읽어 꼴을 본다 — 꼴이 틀린 목록은 아무것도 적지 않는다.
  const rows = list.map((entry) => {
    if (typeof entry.file !== "string" || typeof entry.briefSha256 !== "string")
      throw new Error("목록 줄에 file · briefSha256 이 없습니다.");
    const abs = path.resolve(entry.file);
    if (!abs.startsWith(root) || path.basename(path.dirname(abs)) !== "images")
      throw new Error(`변형 세트의 images/ 밖 자리입니다: ${entry.file}`);
    const listedAtMs =
      typeof entry.listedAt === "string" ? Date.parse(entry.listedAt) : NaN;
    return { entry, abs, brief: entry.briefSha256, listedAtMs };
  });
  const oldList = rows.some((row) => !Number.isFinite(row.listedAtMs));
  if (oldList)
    console.log(
      "만든 시각(listedAt)이 없는 옛 목록 — 목록 파일의 시각으로 «목록보다 먼저 있던 그림»을 봅니다.",
    );
  const briefsByLevel = new Map<string, Map<string, string> | null>();
  const sourceByLevel = new Map<string, string | null>();
  const byDir = new Map<string, { file: string; brief: string }[]>();
  const refused: string[] = [];
  const sourceMoved = new Set<string>();
  let absent = 0;
  const where = (dir: string) =>
    path.relative(
      path.join(DATA_ROOT, "listening-variants"),
      path.dirname(dir),
    );
  for (const { entry, abs, brief, listedAtMs } of rows) {
    if (!existsSync(abs)) {
      absent++;
      continue;
    }
    const dir = path.dirname(abs);
    const levelFolder = path.dirname(dir);
    if (!briefsByLevel.has(levelFolder))
      briefsByLevel.set(levelFolder, briefsOf(levelFolder));
    if (!sourceByLevel.has(levelFolder)) {
      const sourceFile = path.join(levelFolder, "source.json");
      sourceByLevel.set(
        levelFolder,
        existsSync(sourceFile) ? sourceFileSha256(sourceFile) : null,
      );
    }
    const file = path.basename(abs);
    if (!pngSize(readFileSync(abs))) {
      refused.push(`${where(dir)} ${file}: PNG 가 아님`);
      continue;
    }
    const why = listRowRefusal({
      status: entry.status,
      briefSha256: brief,
      imageMtimeMs: statSync(abs).mtimeMs,
      listedAtMs: Number.isFinite(listedAtMs) ? listedAtMs : listFileMs,
      currentBrief: briefsByLevel.get(levelFolder)?.get(file),
    });
    if (why) {
      refused.push(`${where(dir)} ${file}: ${why}`);
      continue;
    }
    if (
      typeof entry.sourceSha256 === "string" &&
      entry.sourceSha256 !== sourceByLevel.get(levelFolder)
    )
      sourceMoved.add(where(dir));
    byDir.set(dir, [...(byDir.get(dir) ?? []), { file, brief }]);
  }
  let recorded = 0;
  for (const [dir, entries] of byDir) {
    const result = recordInto(dir, entries, briefsOf(path.dirname(dir)));
    recorded += result.recorded;
    console.log(`${where(dir)}: ${result.recorded}장 적음`);
  }
  for (const label of sourceMoved)
    console.log(
      `${label}: 목록 뒤에 원고가 바뀜 — 적은 칸의 그림 설명은 목록과 같음(붙이기 전에 다시 합성이 필요한지 표지로 보세요)`,
    );
  if (refused.length) {
    console.log(`거절 ${refused.length}줄(적지 않음):`);
    for (const line of refused) console.log(`  ${line}`);
    console.log(
      "  → 맡긴 목록으로 다시 적거나, 다시 그려 새 목록으로 맡기거나, 맡길 때의 값을 알면 한 장씩(--file … --brief …) 적으세요.",
    );
    process.exitCode = 1;
  }
  console.log(
    `적은 그림 ${recorded}장 · 거절 ${refused.length} · 아직 파일이 없는 칸 ${absent}`,
  );
}

function one() {
  const ref = roundFromArgs();
  const level = levelFromArgs();
  const file = argValue("--file");
  const brief = argValue("--brief");
  if (!file || !brief)
    throw new Error(
      "--file <qNN-…png> --brief <briefSha256> 가 있어야 합니다.",
    );
  const folder = levelDir(ref, level);
  const dir = path.join(folder, "images");
  if (!existsSync(path.join(dir, file)))
    throw new Error(
      `그림 파일이 없습니다 — 먼저 ${path.join(dir, file)} 에 두세요.`,
    );
  const result = recordInto(dir, [{ file, brief }], briefsOf(folder));
  console.log(
    `${roundLabel(ref)} ${level} ${file}: 적었습니다${result.stale.length ? " — 지금 원고의 설명과 다른 지문이라 붙지 않습니다(다시 그릴 칸)" : ""}`,
  );
}

if (process.argv[1]?.endsWith("record-image.ts"))
  try {
    const list = argValue("--from");
    if (list) fromList(list);
    else one();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
