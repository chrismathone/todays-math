/**
 * 그림 붙이기 — 세트 폴더 `images/` 에 그 세트의 그림이 다 있으면 `set.json` 의 자리 열쇠(`pending/…`)를 정식 열쇠
 * (`listening-variant/{학년 slug}/{해-회}/{판}/qNN-stem.png` · `qNN-cK.png`)로 바꾼다. 하나라도 없으면 «빈 그림 N»만
 * 찍고 바꾸지 않는다. 여러 번 돌려도 같다(멱등). 값이 들지 않는다. 규칙은 `lib/images.ts`.
 *
 *   npx tsx scripts/listening-practice/variants/attach-images.ts --grade 고1 --round 2025-1 [--level low]
 *   npx tsx scripts/listening-practice/variants/attach-images.ts --all
 *   npx tsx scripts/listening-practice/variants/attach-images.ts --list-pending [--json] [--grade … --round … [--level …]] [--out 목록.json]
 *
 * `--list-pending` 은 그릴 그림 칸을 JSON 으로 낸다(`--json` 은 같은 뜻 — 늘 JSON) — 세트 · 열쇠 · 파일 자리 · 크기 · alt
 * · 그림 설명(`draw`) · 설명 지문(`briefSha256`) · 까닭(`status`: missing 파일 없음 · unrecorded manifest 에 안 적힘 ·
 * brief_changed 그린 뒤 설명이 바뀜) · 문항 문맥 한 줄(우리 원고의 발문). 리드가 Codex 에 넘길 목록이다. 원본 글은 싣지 않는다.
 * 그림을 받으면 `images/` 에 두고 `record-image.ts` 로 그 줄의 `briefSha256` 을 `images/manifest.json` 에 적는다.
 * 붙이기는 지금 원고의 설명 지문과 manifest 가 다 같을 때만 한다(다르면 «그림이 원고와 어긋남 N» — 2차 검토 2F2).
 * 다시 합성(`synthesize.ts`)해도 그림이 다 있고 짝이 맞으면 정식 열쇠로 쓴다(같은 규칙).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
  imagesDir,
  pendingImages,
  readImageManifest,
} from "./lib/images";
import { variantSourceSchema, type VariantSource } from "./lib/source";
import { writeFileAtomic } from "./lib/openai";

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
  const list = targets().flatMap(({ ref, level }) => {
    const file = path.join(levelDir(ref, level), "source.json");
    if (!existsSync(file)) return [];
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
    );
  });
  const json = `${JSON.stringify(list, null, 2)}\n`;
  const out = argValue("--out");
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

function attach() {
  let changedSets = 0;
  let incomplete = 0;
  let mismatchedSets = 0;
  for (const { ref, level } of targets()) {
    const setFile = path.join(levelDir(ref, level), "set.json");
    if (!existsSync(setFile)) continue;
    const set = listeningPracticeSetSchema.parse(
      JSON.parse(readFileSync(setFile, "utf8")),
    );
    const result = attachImages(set, ref, level, imageFileSize(ref, level), {
      briefs: imageBriefs(
        loadSource(path.join(levelDir(ref, level), "source.json")),
      ),
      manifest: readImageManifest(imagesDir(ref, level)),
    });
    const label = `${roundLabel(ref)} ${LEVEL_LABELS[level]}(${level})`;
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
    if (!result.changed) {
      console.log(`${label}: 그림 ${result.slots}칸 — 이미 붙어 있음`);
      continue;
    }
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
    `붙인 세트 ${changedSets} · 그림이 덜 온 세트 ${incomplete} · 그림이 원고와 어긋난 세트 ${mismatchedSets}`,
  );
}

if (process.argv[1]?.endsWith("attach-images.ts"))
  try {
    if (process.argv.includes("--list-pending")) listPending();
    else attach();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
