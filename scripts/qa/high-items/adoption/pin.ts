/**
 * 공개한 유형의 판 번호와 문항별 글 지문을 얼린다(`src/lib/examStudy/families/high/published.json`). DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/pin.ts            얼린 것과 명부를 견준다
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/pin.ts --add      명부에 있고 아직 얼리지 않은 유형을 더한다
 *
 * 차시를 새로 공개할 때(명부에 묶음을 더해 `write` 하기 전에), 그리고 공개한 명부를 `run.ts archive` 로 보관한 뒤에는
 * 늘 `--add` 를 돌린다(새 유형이 없으면 그 명부를 «유형 0»으로 적는다). 이미 얼린 유형은 고치지 않는다 —
 * 얼린 지문이 «운영에 있는 글»의 기준이고, 공개한 뒤 글을 고친 문항은 그 지문과 달라 새 외부 ID 를 받는다.
 * 얼리는 때의 글은 명부와 같아야 하므로 먼저 명부를 다시 만들어(`replayBatch`) 견준다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { sha256 } from "../../../db/problem-actual-format";
import { MANIFEST_PATH, replayBatch, type ItemManifest } from "./manifest";

export const PIN_PATH = "src/lib/examStudy/families/high/published.json";
type PinFile = {
  note: string;
  manifests: { sha256: string; families: number }[];
  families: Record<string, { version: string; cases: string[] }>;
};

async function main() {
  const json = gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8");
  const m = JSON.parse(json) as ItemManifest;
  const pins = JSON.parse(readFileSync(PIN_PATH, "utf8")) as PinFile;
  const wanted = [...new Set(m.batches.flatMap((b) => b.familyIds))];
  const families = new Map(highItemFamilies().map((f) => [f.id, f]));
  const missing = wanted.filter((id) => !pins.families[id]);
  const revised = wanted.filter((id) => families.get(id)?.high.revisions?.size);
  console.log(
    JSON.stringify({
      manifest: sha256(json),
      families: wanted.length,
      pinned: wanted.length - missing.length,
      missing: missing.length,
      revisedFamilies: revised.length,
      revisedItems: revised.reduce(
        (n, id) => n + families.get(id)!.high.revisions!.size,
        0,
      ),
    }),
  );
  if (!process.argv.includes("--add")) {
    if (missing.length) process.exitCode = 1;
    return;
  }
  const sha = sha256(json);
  if (!missing.length) {
    // 새로 얼릴 유형이 없어도(공개한 문항의 글만 고친 판) 보관한 명부는 얼린 판에 적는다 — 얼림 시험이 보관한 명부마다
    // 이 줄을 찾는다(셋째 검토 7).
    if (!pins.manifests.some((x) => x.sha256 === sha)) {
      pins.manifests.push({ sha256: sha, families: 0 });
      writeFileSync(PIN_PATH, renderPins(pins));
    }
    return;
  }
  // 얼리는 글이 명부 그대로인지: 새로 얼릴 유형이 든 묶음을 다시 만든다(다르면 던진다).
  for (const b of m.batches)
    if (b.familyIds.some((id) => missing.includes(id))) await replayBatch(b);
  for (const id of missing) {
    const f = families.get(id);
    if (!f) throw new Error(`등록부에 없는 유형: ${id}`);
    pins.families[id] = { version: f.version, cases: [...f.high.caseDigests] };
  }
  pins.manifests.push({ sha256: sha, families: missing.length });
  writeFileSync(PIN_PATH, renderPins(pins));
}
/** 유형 하나가 한 줄이다. 차시를 더할 때 바뀐 줄만 보인다. */
function renderPins(pins: PinFile) {
  const rows = Object.entries(pins.families)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([id, pin]) => `  ${JSON.stringify(id)}: ${JSON.stringify(pin)}`);
  return `{
 "note": ${JSON.stringify(pins.note)},
 "manifests": ${JSON.stringify(pins.manifests)},
 "families": {
${rows.join(",\n")}
 }
}
`;
}
main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
