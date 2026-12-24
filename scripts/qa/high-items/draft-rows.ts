/**
 * 아직 명부에 없는 차시의 문항을 조판 확인 도구(`high-gap-audit/textbook_sheet.ts`)의 입력으로 적는다.
 * DB를 부르지 않고 명부도 고치지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/draft-rows.ts <출력 폴더> <차시코드…>
 *
 * 제품의 생성과 채택 준비를 그대로 지나므로, 여기에서 만들어지지 않는 문항은 저장할 수도 없다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { replay, storedOf } from "./adoption/manifest";

type Format = Parameters<typeof replay>[1];

async function main() {
  // `--x1`이면 확장 판(공개한 유형을 늘린 판과 새 구조)의 문항만 적는다.
  const x1 = process.argv.includes("--x1");
  const [out, ...lessons] = process.argv.slice(2).filter((a) => a !== "--x1");
  if (!out || !lessons.length) throw new Error("출력 폴더와 차시코드를 적는다");
  mkdirSync(out, { recursive: true });
  const pool = x1 ? highExpansionFamilies() : highItemFamilies();
  for (const lesson of lessons) {
    const rows: ReturnType<typeof storedOf>[] = [];
    const mine = pool.filter((f) => f.high.lesson === lesson);
    for (const [format, list] of Map.groupBy(mine, (f) => f.formats[0]!)) {
      const ids = list.map((f) => f.id);
      const sizes = list.map((f) =>
        f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
      );
      for (let seed = 0; seed < Math.max(...sizes); seed++) {
        // 유형마다 문항 수가 다르면(확장 판) 짧은 유형은 seed가 한 바퀴 돌아 같은 문항이 다시 나온다. 처음 것만 둔다.
        const { items } = await replay(ids, format as Format, seed, pool);
        for (const r of items.map(storedOf))
          if (!rows.some((x) => x.externalId === r.externalId)) rows.push(r);
      }
    }
    const unique = new Set(rows.map((r) => r.externalId)).size;
    if (unique !== rows.length) throw new Error(`${lesson}: 외부 ID 중복`);
    writeFileSync(path.join(out, `${lesson}.json`), JSON.stringify({ rows }));
    console.log(lesson, rows.length);
  }
}
void main();
