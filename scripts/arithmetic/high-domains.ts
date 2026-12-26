/**
 * 고등 연산 유형의 «문항의 수 · 목록에 보일 예» 표를 다시 적는다.
 *
 *   npx tsx scripts/arithmetic/high-domains.ts           # 다른 줄만 보인다
 *   npx tsx scripts/arithmetic/high-domains.ts --write   # 고쳐 적는다
 *
 * 유형을 더하거나 조합을 바꾸면 돌린다. 이미 낸 유형의 줄이 바뀌면 저장된 학습지를 다시 열 때
 * 다른 문항이 나온다는 뜻이다 — 적기 전에 까닭을 본다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { arithmeticExampleIndex } from "../../src/lib/arithmetic-v2/exampleIndex";
import { HIGH_DEFINITIONS } from "../../src/lib/arithmetic-v2/families/high";
import { HIGH_DOMAIN_OF } from "../../src/lib/arithmetic-v2/families/high/core";

const file = fileURLToPath(
  new URL(
    "../../src/lib/arithmetic-v2/families/high/domains.json",
    import.meta.url,
  ),
);
const old = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
const lines: string[] = [];
let changed = 0;
for (const { id } of HIGH_DEFINITIONS) {
  const domain = HIGH_DOMAIN_OF.get(id)!();
  const row = [domain.size, domain.at(arithmeticExampleIndex(id, domain.size))];
  if (JSON.stringify(old[id]) !== JSON.stringify(row)) {
    changed++;
    if (old[id]) console.log("바뀜", id, old[id], "→", row);
  }
  lines.push(`  ${JSON.stringify(id)}: ${JSON.stringify(row)}`);
}
console.log(`유형 ${lines.length} · 다른 줄 ${changed}`);
if (process.argv.includes("--write")) {
  writeFileSync(file, `{\n${lines.join(",\n")}\n}\n`);
  console.log("적었습니다");
}
