/**
 * 엔진 문항이 3만 · 10만 행으로 늘 때 배포 크기와 도구 · 시험의 시간이 어떻게 느는지 잰다. DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/scale.ts [--sizes 7200,30000,100000] [--json <파일>]
 *
 * 지금 공개 명부(7,200행)의 묶음을 외부 ID · 발문 지문 · 유형 열쇠만 바꾸어 되풀이해 크게 만든다(글 · 지문 꼴은 그대로).
 * 재는 것:
 *  - 배포에 드는 것: 엔진 목록 `highItemEntries.json`(서버 묶음에 그대로 든다) · gzip 크기 · 목록 판정(`ENGINE_APPROVAL_TABLE`
 *    이 꺼진 운영)의 SQL 글자 수와 인자 수.
 *  - 저장소에 드는 것: 명부 gzip(공개할 때마다 `published/` 에 하나씩 쌓인다).
 *  - 도구 · 시험의 시간: 명부 읽기 + `manifestFaults` · 목록 만들기(`buildItemEntries`) · 명부 견주기(`diffManifests`) ·
 *    목록 판정 만들기(`engineProvenanceWith`).
 *  - 다시 만들기(`replayBatch`)는 묶음 셋을 재어 행당 시간으로 적는다 — 전수 PGlite 시험 · `build` · `swap-write` 의 대부분이다.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { engineProvenanceWith, type HighEngineEntry } from "@/lib/problem/engineProvenance";
import { buildItemEntries, readItemManifest, render } from "./entries";
import { manifestFaults, replayBatch, type ItemManifest } from "./manifest";
import { diffManifests } from "./swap";

const time = <T>(f: () => T): [T, number] => {
  const t = performance.now();
  const v = f();
  return [v, Math.round(performance.now() - t)];
};
/** 묶음을 `k` 번 되풀이한다. 둘째부터는 외부 ID · 발문 지문 · 유형 열쇠 · 묶음 열쇠에 번호를 붙인다. */
function grow(m: ItemManifest, rows: number): ItemManifest {
  const batches: ItemManifest["batches"] = [];
  let have = 0;
  for (let k = 0; have < rows; k++)
    for (const b of m.batches) {
      if (have >= rows) break;
      have += b.rows.length;
      if (k === 0) {
        batches.push(b);
        continue;
      }
      const id = (x: string) => `${x}~s${k}`;
      batches.push({
        ...b,
        key: `${b.lesson}-s${k}/${b.format}`,
        familyIds: b.familyIds.map(id),
        recipes: b.recipes.map((r) => ({
          ...r,
          externalIds: r.externalIds.map(id),
          ...(r.familyIds && { familyIds: r.familyIds.map(id) }),
        })),
        rows: b.rows.map((r) => ({
          ...r,
          externalId: id(r.externalId),
          familyId: id(r.familyId),
          familyKey: id(r.familyKey),
          textDigest: id(r.textDigest),
        })),
      });
    }
  return { ...m, batches };
}

async function main() {
  const at = process.argv.indexOf("--sizes");
  const sizes = (at < 0 ? "7200,30000,100000" : process.argv[at + 1]!).split(",").map(Number);
  const base = JSON.parse(readItemManifest()) as ItemManifest;
  const out: Record<string, unknown>[] = [];
  for (const n of sizes) {
    const m = grow(base, n);
    const json = JSON.stringify(m, null, 1) + "\n";
    const [, parseMs] = time(() => manifestFaults(JSON.parse(json) as ItemManifest));
    const [entries, entriesMs] = time(() => buildItemEntries(json));
    const file = render(entries);
    const flat: HighEngineEntry[] = entries.groups.flatMap(({ externalIds, ...rest }) =>
      externalIds.map((externalId) => ({ externalId, ...rest }) as HighEngineEntry),
    );
    const [listed, listMs] = time(() => engineProvenanceWith(flat));
    // 한 묶음을 바꾼 명부와 견준다(교체 도구가 하는 일).
    const changed = { ...m, batches: m.batches.map((b, i) => (i === 0 ? { ...b, rows: [...b.rows] } : b)) };
    changed.batches[0]!.rows[0] = { ...changed.batches[0]!.rows[0]!, rowDigest: "0".repeat(64) };
    const [, diffMs] = time(() => diffManifests(json, JSON.stringify(changed, null, 1) + "\n"));
    out.push({
      rows: m.batches.reduce((x, b) => x + b.rows.length, 0),
      batches: m.batches.length,
      manifestGzip: gzipSync(json, { level: 9 }).length,
      entriesBytes: Buffer.byteLength(file),
      entriesGzip: gzipSync(file).length,
      groups: entries.groups.length,
      listSqlChars: listed.sql.length,
      parseMs,
      entriesMs,
      listMs,
      diffMs,
    });
    console.log(JSON.stringify(out.at(-1)));
  }
  // 다시 만들기: 형식마다 묶음 하나.
  const sample = ["객관식", "단답형", "서술형"].map((f) => base.batches.find((b) => b.format === f)!);
  let made = 0;
  const t = performance.now();
  for (const b of sample) made += (await replayBatch(b)).length;
  const replayMsPerRow = Math.round(((performance.now() - t) / made) * 10) / 10;
  console.log(JSON.stringify({ replayRows: made, replayMsPerRow }));
  const j = process.argv.indexOf("--json");
  if (j >= 0) writeFileSync(process.argv[j + 1]!, JSON.stringify({ sizes: out, replayMsPerRow }, null, 1));
}
if (process.argv[1]?.endsWith("adoption/scale.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
