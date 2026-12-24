/**
 * 문항 엔진의 사전을 만든다 — 낱말의 품사만 담는다(굴절형은 `lexicon.ts` 가 규칙으로 만든다).
 *
 *   npx tsx scripts/english-item-engine/build-lexicon.ts
 *
 * 자료: The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies
 * (출처를 밝히면 상업적으로도 쓸 수 있다). 원본은 저장소 밖 `wordlists/source/` 에 있다.
 */
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE =
  "/Users/bagsoseon/todays-math-data/wordlists/source/cefrj-vocabulary-profile-1.5.csv";
const OUT = "src/lib/english/item-engine/data/lexicon.json";
const KEEP: Record<string, "n" | "v" | "a" | "r"> = {
  noun: "n",
  verb: "v",
  adjective: "a",
  adverb: "r",
};
const lists = {
  n: new Set<string>(),
  v: new Set<string>(),
  a: new Set<string>(),
  r: new Set<string>(),
};
for (const row of readFileSync(SOURCE, "utf8").split("\n").slice(1)) {
  const [head, pos] = row.split(",");
  const key = KEEP[pos ?? ""];
  if (!key) continue;
  for (const word of head.toLowerCase().split("/"))
    if (/^[a-z]{2,}$/.test(word)) lists[key].add(word);
}
const out = Object.fromEntries(
  Object.entries(lists).map(([key, words]) => [
    key,
    [...words].sort().join(" "),
  ]),
);
writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`);
console.log(
  Object.entries(lists)
    .map(([key, words]) => `${key} ${words.size}`)
    .join(" · "),
);
