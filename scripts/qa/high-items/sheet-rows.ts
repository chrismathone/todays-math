/**
 * 채택 명부의 문항을 조판 확인 도구(`high-gap-audit/textbook_sheet.ts`)의 입력으로 적는다. DB를 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/sheet-rows.ts <출력 폴더>
 *
 * 차시마다 파일 하나이며, 글은 저장할 행과 글자까지 같다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readItemManifest } from "./adoption/entries";
import { replayBatch, storedOf, type ItemManifest } from "./adoption/manifest";

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("출력 폴더를 적는다");
  mkdirSync(out, { recursive: true });
  const { batches } = JSON.parse(readItemManifest()) as ItemManifest;
  for (const [lesson, list] of Map.groupBy(batches, (b) => b.lesson)) {
    const rows = [];
    for (const b of list) rows.push(...(await replayBatch(b)).map(storedOf));
    writeFileSync(path.join(out, `${lesson}.json`), JSON.stringify({ rows }));
  }
}
void main();
