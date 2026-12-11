/**
 * 그림 붙이기 — 세트 폴더 `images/` 에 그 세트의 그림이 다 있으면 `set.json` 의 자리 열쇠(`pending/…`)를 정식 열쇠
 * (`listening-variant/{학년 slug}/{해-회}/{판}/qNN-stem.png` · `qNN-cK.png`)로 바꾼다. 하나라도 없으면 «빈 그림 N»만
 * 찍고 바꾸지 않는다. 여러 번 돌려도 같다(멱등). 값이 들지 않는다. 규칙은 `lib/images.ts`.
 *
 *   npx tsx scripts/listening-practice/variants/attach-images.ts --grade 고1 --round 2025-1 [--level low] [--shrink]
 *   npx tsx scripts/listening-practice/variants/attach-images.ts --all [--shrink]
 *   npx tsx scripts/listening-practice/variants/attach-images.ts --list-pending [--json] [--grade … --round … [--level …]] [--out 맡긴-목록-1211.json] [--replace]
 *
 * `--list-pending` 은 그릴 그림 칸을 JSON 으로 낸다(`--json` 은 같은 뜻 — 늘 JSON) — 세트 · 열쇠 · 파일 자리 · 크기 · alt
 * · 그림 설명(`draw`) · 설명 지문(`briefSha256`) · 까닭(`status`: missing 파일 없음 · unrecorded manifest 에 안 적힘 ·
 * brief_changed 그린 뒤 설명이 바뀜) · 문항 문맥 한 줄(우리 원고의 발문) · 만든 시각(`listedAt`) · 그때 원고 지문
 * (`sourceSha256`). 리드가 Codex 에 넘길 목록이다. 원본 글은 싣지 않는다.
 * `--out` 자리에 파일이 이미 있으면 덮지 않는다(`--replace` 로만) — 남은 칸을 보려고 다시 뽑는 손이 맡긴 목록을 덮지
 * 않게(3차 검토 3F3). 남은 칸은 `--out` 없이(화면) 또는 다른 이름(`남은-칸.json`)으로 본다.
 * 그림을 받으면 `images/` 에 두고 `record-image.ts --from <맡긴 목록>` 으로 `images/manifest.json` 에 적는다.
 * 붙이기는 지금 원고의 설명 지문과 manifest 가 다 같을 때만 한다(다르면 «그림이 원고와 어긋남 N» — 2차 검토 2F2).
 * 붙이기는 그림 한도(2MB · 4000px — 세트 저장소 · 계약)도 먼저 본다 — 넘으면 «큰 그림 N»으로 붙이지 않는다.
 * `--shrink` 는 넘는 그림을 한도 안으로 줄여(원본은 `images/.orig/`) 붙인다(3S1).
 * 원고가 세트를 지은 뒤에 바뀐 판(«다시 합성 대기»)에는 붙이지 않는다 — 붙이기가 `set.json` 을 다시 쓰면서 그 신호를
 * 지우지 않게(3F2). 그 판은 먼저 다시 합성한다(받아 둔 조각이면 값 0). 옛 합성(원고 지문이 없는 `synthesis.json`)은
 * 시각으로 «원고가 새것이 아님»을 본 뒤 지금 원고의 지문을 `synthesis.json` 에 적고 붙인다.
 * 다시 합성(`synthesize.ts`)해도 그림이 다 있고 짝이 맞으면 정식 열쇠로 쓴다(같은 규칙).
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { listeningPracticeSetSchema } from "../../../src/contracts/listeningPractice.contract";
import {
  DATA_ROOT,
  GRADES,
  LEVELS,
  LEVEL_LABELS,
  argValue,
  levelDir,
  levelFromArgs,
  parseRoundRef,
  roundFromArgs,
  roundLabel,
  type RoundRef,
  type VariantLevel,
} from "./lib/paths";
import {
  attachImages,
  imageBriefs,
  imageFileSize,
  imageOverLimit,
  imagesDir,
  pendingImages,
  pngSize,
  readImageManifest,
  shrinkToLimits,
  variantImageFileName,
  type ImageSlot,
} from "./lib/images";
import {
  sourceFileSha256,
  variantSourceSchema,
  type VariantSource,
} from "./lib/source";
import { writeFileAtomic } from "./lib/openai";
import {
  recordedSourceSha256,
  sourceChangedSinceSynthesis,
} from "./lib/review";

function targets(): { ref: RoundRef; level: VariantLevel }[] {
  const levels = () =>
    process.argv.includes("--level") ? [levelFromArgs()] : [...LEVELS];
  if (
    process.argv.includes("--all") ||
    (process.argv.includes("--list-pending") &&
      !process.argv.includes("--grade"))
  ) {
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
  const ref = roundFromArgs();
  return levels().map((level) => ({ ref, level }));
}

function listPending() {
  const out = argValue("--out");
  // 맡긴 목록을 덮지 않는다 — `record-image --from` 은 맡긴 목록이어야 짝을 지킨다(3F3).
  if (out && existsSync(out) && !process.argv.includes("--replace"))
    throw new Error(
      `${out} 이 이미 있습니다 — 맡긴 목록을 덮지 않습니다. 남은 칸은 다른 이름(예: 남은-칸.json)이나 --out 없이 보세요(덮으려면 --replace).`,
    );
  const listedAt = new Date().toISOString();
  const list = targets().flatMap(({ ref, level }) => {
    const file = path.join(levelDir(ref, level), "source.json");
    if (!existsSync(file)) return [];
    const sourceSha256 = sourceFileSha256(file);
    const source = variantSourceSchema.parse(
      JSON.parse(readFileSync(file, "utf8")),
    );
    const size = imageFileSize(ref, level);
    return pendingImages(
      source,
      ref,
      level,
      imagesDir(ref, level),
      (name) => size(name) !== null,
      readImageManifest(imagesDir(ref, level)),
    ).map((entry) => ({ ...entry, listedAt, sourceSha256 }));
  });
  const json = `${JSON.stringify(list, null, 2)}\n`;
  if (out) {
    writeFileAtomic(out, json);
    const redo = list.filter((e) => e.status !== "missing").length;
    console.log(
      `그릴 그림 ${list.length}칸${redo ? `(그 가운데 원고와 어긋나 다시 그릴 칸 ${redo})` : ""} → ${out}`,
    );
  } else process.stdout.write(json);
}

function loadSource(file: string): VariantSource {
  return variantSourceSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

/** 세트의 그림 칸 파일 이름 전부. */
function slotFileNames(
  set: ReturnType<typeof listeningPracticeSetSchema.parse>,
) {
  return set.items.flatMap((item) => [
    ...(item.stemImage ? [variantImageFileName(item.number, "stem")] : []),
    ...item.choices.flatMap((choice, index) =>
      choice.kind === "image"
        ? [variantImageFileName(item.number, `c${index + 1}` as ImageSlot)]
        : [],
    ),
  ]);
}

/**
 * `--shrink` — 그 세트 칸의 그림 가운데 한도를 넘는 것을 줄인다. 원본은 `images/.orig/` 에 한 번만 둔다 — 남는 것은
 * **처음 줄인 원본**이다(다시 그린 큰 그림을 또 줄여도 덮지 않는다 — 4S3). `.orig/` 는 싣지 않으니 무엇이 남든 해는 없다.
 */
async function shrinkSetImages(dir: string, names: string[]) {
  const done: string[] = [];
  const failed: string[] = [];
  for (const name of names) {
    const file = path.join(dir, name);
    if (!existsSync(file)) continue;
    const bytes = readFileSync(file);
    const size = pngSize(bytes);
    if (!size) continue;
    const limits = imageOverLimit({ ...size, bytes: bytes.length });
    if (!limits) continue;
    const smaller = await shrinkToLimits(bytes);
    if (!smaller) {
      failed.push(`${name}(${limits})`);
      continue;
    }
    const backup = path.join(dir, ".orig", name);
    if (!existsSync(backup)) {
      mkdirSync(path.dirname(backup), { recursive: true });
      writeFileSync(backup, bytes);
    }
    writeFileAtomic(file, smaller.bytes);
    done.push(
      `${name} ${limits} → ${smaller.width}×${smaller.height} · ${(smaller.bytes.length / 1024 / 1024).toFixed(2)}MB`,
    );
  }
  return { done, failed };
}

/**
 * 붙여도 되는 판인가(3F2) — 원고가 세트를 지은 뒤에 바뀌었으면 `stale`. 옛 합성(원고 지문 없음)이고 시각으로 새것이
 * 아니면 `backfill`(붙이기 전에 지금 원고의 지문을 `synthesis.json` 에 적는다 — 그 뒤로는 지문으로 가린다).
 */
function synthesisFreshness(dir: string) {
  const synthesisFile = path.join(dir, "synthesis.json");
  const synthesis = existsSync(synthesisFile)
    ? (JSON.parse(readFileSync(synthesisFile, "utf8")) as Record<
        string,
        unknown
      >)
    : null;
  const recorded = recordedSourceSha256(synthesis);
  const sourceSha256 = sourceFileSha256(path.join(dir, "source.json"));
  const stale = sourceChangedSinceSynthesis({
    sourceSha256,
    synthesizedSourceSha256: recorded,
    mtimes: {
      source: statSync(path.join(dir, "source.json")).mtimeMs,
      set: statSync(path.join(dir, "set.json")).mtimeMs,
    },
  });
  return {
    stale,
    backfill:
      !stale && recorded === null && synthesis
        ? () =>
            writeFileAtomic(
              synthesisFile,
              `${JSON.stringify({ ...synthesis, sourceSha256 }, null, 2)}\n`,
            )
        : null,
  };
}

async function attach() {
  const shrink = process.argv.includes("--shrink");
  let changedSets = 0;
  let incomplete = 0;
  let mismatchedSets = 0;
  let tooLargeSets = 0;
  let staleSets = 0;
  for (const { ref, level } of targets()) {
    const setFile = path.join(levelDir(ref, level), "set.json");
    if (!existsSync(setFile)) continue;
    const set = listeningPracticeSetSchema.parse(
      JSON.parse(readFileSync(setFile, "utf8")),
    );
    const label = `${roundLabel(ref)} ${LEVEL_LABELS[level]}(${level})`;
    if (shrink) {
      const shrunk = await shrinkSetImages(
        imagesDir(ref, level),
        slotFileNames(set),
      );
      for (const line of shrunk.done) console.log(`${label}: 줄임 ${line}`);
      for (const line of shrunk.failed)
        console.log(`${label}: 한도 안으로 못 줄임 ${line}`);
    }
    const result = attachImages(set, ref, level, imageFileSize(ref, level), {
      briefs: imageBriefs(
        loadSource(path.join(levelDir(ref, level), "source.json")),
      ),
      manifest: readImageManifest(imagesDir(ref, level)),
    });
    if (!result.slots) continue;
    if (result.mismatched.length) {
      mismatchedSets++;
      console.log(
        `${label}: 그림이 원고와 어긋남 ${result.mismatched.length} — 바꾸지 않음 (${result.mismatched.slice(0, 6).join(", ")}${result.mismatched.length > 6 ? " …" : ""}). --list-pending 으로 다시 그릴 칸을 보세요`,
      );
      continue;
    }
    if (result.missing.length) {
      incomplete++;
      console.log(
        `${label}: 그림 ${result.slots}칸 가운데 빈 그림 ${result.missing.length} — 바꾸지 않음 (${result.missing.slice(0, 6).join(", ")}${result.missing.length > 6 ? " …" : ""})`,
      );
      continue;
    }
    if (result.tooLarge.length) {
      tooLargeSets++;
      console.log(
        `${label}: 큰 그림 ${result.tooLarge.length} — 바꾸지 않음 (${result.tooLarge
          .slice(0, 6)
          .map((t) => `${t.fileName} ${t.why}`)
          .join(
            ", ",
          )}${result.tooLarge.length > 6 ? " …" : ""}). 세트 저장소가 거절합니다 — --shrink 로 줄이거나 2MB · 4000px 안으로 줄여 다시 두세요`,
      );
      continue;
    }
    if (!result.changed) {
      console.log(`${label}: 그림 ${result.slots}칸 — 이미 붙어 있음`);
      continue;
    }
    const freshness = synthesisFreshness(levelDir(ref, level));
    if (freshness.stale) {
      staleSets++;
      console.log(
        `${label}: 원고가 세트를 지은 뒤에 바뀜 — 붙이지 않음. 먼저 다시 합성(synthesize.ts — 받아 둔 조각이면 값 0)한 뒤 붙이세요`,
      );
      continue;
    }
    freshness.backfill?.();
    writeFileAtomic(
      setFile,
      `${JSON.stringify(listeningPracticeSetSchema.parse(result.set), null, 2)}\n`,
    );
    changedSets++;
    console.log(
      `${label}: 그림 ${result.slots}칸을 정식 열쇠로 붙였습니다(바뀐 칸 ${result.changed})`,
    );
    for (const r of result.resized)
      console.log(`  크기 ${r.fileName}: ${r.from} → ${r.to}`);
  }
  console.log(
    `붙인 세트 ${changedSets} · 그림이 덜 온 세트 ${incomplete} · 그림이 원고와 어긋난 세트 ${mismatchedSets}` +
      ` · 큰 그림이 있는 세트 ${tooLargeSets} · 다시 합성 먼저인 세트 ${staleSets}`,
  );
  if (tooLargeSets || staleSets) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("attach-images.ts"))
  (async () => {
    if (process.argv.includes("--list-pending")) listPending();
    else await attach();
  })().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
