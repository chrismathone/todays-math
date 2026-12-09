/**
 * 성적표 v2 한마디의 «글자 규칙»(글꼴과 상관없이)이 받는 코드 포인트를 한 줄에 하나씩(16진) 적는다.
 * `build.py` 가 이것과 글꼴 cmap 의 교집합으로 기호 부분 집합과 범위 표를 만든다.
 *
 *     npx tsx scripts/fonts/report-symbols/dump-policy.ts <출력 파일>
 */
import { writeFileSync } from "node:fs";
import { v2NotePolicyAllows } from "../../../src/lib/examReport/v2Note";

const out: string[] = [];
for (let cp = 0x20; cp <= 0x10ffff; cp++) {
  if (cp >= 0xd800 && cp <= 0xdfff) continue;
  if (v2NotePolicyAllows(String.fromCodePoint(cp))) out.push(cp.toString(16));
}
writeFileSync(process.argv[2], out.join("\n") + "\n");
console.log(`글자 규칙이 받는 글자 ${out.length}자 → ${process.argv[2]}`);
