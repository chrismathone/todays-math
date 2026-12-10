/**
 * 그림 짝 적기 — 받은 그림 파일이 어떤 그림 설명으로 그린 것인지(`briefSha256`)를 그 세트의 `images/manifest.json` 에 적는다.
 * 붙이기(`attach-images.ts` · `synthesize.ts`)는 지금 원고의 설명 지문과 이 값이 같을 때만 붙인다(2차 검토 2F2).
 * 값이 들지 않는다.
 *
 *   # 한 장 — 지문은 `attach-images.ts --list-pending` 이 낸 그 줄의 briefSha256
 *   npx tsx scripts/listening-practice/variants/record-image.ts --grade 고1 --round 2025-1 --level low --file q01-c2.png --brief <briefSha256>
 *   # 목록째 — `--list-pending --out 목록.json` 의 줄마다, 그 `file` 자리에 그림이 와 있는 칸만 적는다
 *   npx tsx scripts/listening-practice/variants/record-image.ts --from 목록.json
 *
 * 그림 파일은 먼저 `images/` 에 두어야 한다(PNG 머리가 있어야 적는다). 지금 원고의 설명과 다른 지문이면 적되 알린다 —
 * 그 그림은 붙지 않는다(옛 설명으로 그린 것).
 */
import { existsSync, readFileSync } from "node:fs";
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
import { variantSourceSchema } from "./lib/source";
import { writeFileAtomic } from "./lib/openai";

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

function fromList(listFile: string) {
  const list = JSON.parse(readFileSync(listFile, "utf8")) as {
    file?: unknown;
    briefSha256?: unknown;
  }[];
  if (!Array.isArray(list))
    throw new Error("목록은 --list-pending 이 낸 JSON 배열이어야 합니다.");
  const root = path.join(DATA_ROOT, "listening-variants") + path.sep;
  const byDir = new Map<string, { file: string; brief: string }[]>();
  let absent = 0;
  for (const entry of list) {
    if (typeof entry.file !== "string" || typeof entry.briefSha256 !== "string")
      throw new Error("목록 줄에 file · briefSha256 이 없습니다.");
    const abs = path.resolve(entry.file);
    if (!abs.startsWith(root) || path.basename(path.dirname(abs)) !== "images")
      throw new Error(`변형 세트의 images/ 밖 자리입니다: ${entry.file}`);
    if (!existsSync(abs)) {
      absent++;
      continue;
    }
    const dir = path.dirname(abs);
    byDir.set(dir, [
      ...(byDir.get(dir) ?? []),
      { file: path.basename(abs), brief: entry.briefSha256 },
    ]);
  }
  let recorded = 0;
  for (const [dir, entries] of byDir) {
    const result = recordInto(dir, entries, briefsOf(path.dirname(dir)));
    recorded += result.recorded;
    const where = path.relative(
      path.join(DATA_ROOT, "listening-variants"),
      path.dirname(dir),
    );
    console.log(
      `${where}: ${result.recorded}장 적음${result.stale.length ? ` · 지금 원고와 다른 설명으로 그린 것 ${result.stale.length}(붙지 않음: ${result.stale.join(", ")})` : ""}`,
    );
  }
  console.log(`적은 그림 ${recorded}장 · 아직 파일이 없는 칸 ${absent}`);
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
