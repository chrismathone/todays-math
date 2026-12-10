#!/usr/bin/env node
/**
 * 실전 걸음(`examSteps`) 시험 바탕 — 저장소 밖 실제 세트의 문항 번호 · 음원 구간과 변형 원고의 `sharedWith` 를 뽑는다.
 *
 *   node scripts/qa/listening-exam-steps/build-fixture.mjs <todays-math-data 폴더>
 *
 * 읽는 것: `listening-variants/{학년}/{해-회}/{low,mid,high}/set.json` + 같은 폴더의 `source.json`(원고 — `sharedWith`),
 *          `listening-original-sets/{학년}/{해-회}/set.json` · `set.pending.json`(원본 — 원고 없음).
 * 쓰는 것: `src/__tests__/fixtures/listeningExamSteps.json` — 세트마다 `[번호, 음원 차례, 시작 ms, 끝 ms]` 줄과
 *          원고의 묶음(`[[담화 문항, 같이 쓰는 문항]]` · 원고가 없으면 null), 문항 id 의 UUID 판 번호(`idVersions`),
 *          id 가 이름에서 나왔나(`idsFromName` — 세트 id · 문항 id · 음원 자리표를 변형 도구의 규칙
 *          `scripts/listening-practice/variants/lib/variantIds.mjs` 로 다시 만들어 글자 그대로 맞으면 true · 검토 3차 B6 · 4차 S14).
 *          글 · 정답 · 음원 id · 문항 id 는 싣지 않는다(음원은 세트 안의 차례 번호로 — 같은 음원인지만 본다).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, relative } from "node:path";
import {
  variantAudioPlaceholderId,
  variantItemId,
  variantSetId,
} from "../../listening-practice/variants/lib/variantIds.mjs";

const root = process.argv[2];
if (!root || !existsSync(join(root, "listening-variants")))
  throw new Error(
    "todays-math-data 폴더를 주세요(listening-variants 가 있는 곳).",
  );

const found = execFileSync(
  "find",
  [
    join(root, "listening-variants"),
    join(root, "listening-original-sets"),
    "(",
    "-name",
    "set.json",
    "-o",
    "-name",
    "set.pending.json",
    ")",
  ],
  { encoding: "utf8" },
)
  .trim()
  .split("\n")
  .filter(Boolean)
  .sort();

const sets = found.map((file) => {
  const set = JSON.parse(readFileSync(file, "utf8"));
  const assets = [];
  const items = set.items.map((item) => {
    let asset = assets.indexOf(item.audio.assetId);
    if (asset < 0) asset = assets.push(item.audio.assetId) - 1;
    return [item.number, asset, item.audio.startMs, item.audio.endMs];
  });
  const dir = file.replace(/\/set(\.pending)?\.json$/, "");
  const source = join(dir, "source.json");
  const sharedWith = existsSync(source)
    ? JSON.parse(readFileSync(source, "utf8"))
        .items.filter((item) => item.sharedWith !== undefined)
        .map((item) => [item.sharedWith, item.number])
    : null;
  return {
    label: relative(root, file).replace(/\.json$/, ""),
    grade: set.grade,
    items,
    sharedWith,
    idVersions: [...new Set(set.items.map((item) => item.itemId[14]))].sort(),
    idsFromName:
      set.setId === variantSetId(set) &&
      set.items.every(
        (item) =>
          item.itemId === variantItemId(set, item.number) &&
          item.audio.assetId === variantAudioPlaceholderId(set),
      ),
  };
});

const out = new URL(
  "../../../src/__tests__/fixtures/listeningExamSteps.json",
  import.meta.url,
);
writeFileSync(
  out,
  `${JSON.stringify(
    {
      note: "scripts/qa/listening-exam-steps/build-fixture.mjs 가 만든다 — 손으로 고치지 않는다",
      sets,
    },
    null,
    0,
  ).replace(/\{"label"/g, '\n{"label"')}\n`,
);
console.log(
  `세트 ${sets.length} · 원고 있음 ${sets.filter((s) => s.sharedWith).length} · 원고에 묶음 ${sets.filter((s) => s.sharedWith?.length).length}`,
);
