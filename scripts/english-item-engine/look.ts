/**
 * 규칙이 글에서 찾은 자리를 사람이 읽게 늘어놓는다 — 규칙을 더하거나 고치면 이것을 다 읽고 나서 남긴다.
 *
 *   npx tsx scripts/english-item-engine/look.ts <글 파일.json> [규칙 이름,…] [--why]
 *
 * 글 파일은 [{id, text}] 이다.
 */
import { readFileSync } from "node:fs";
import { grammarHits, RULES } from "../../src/lib/english/item-engine/grammar";

const [file, names] = process.argv.slice(2);
const only = names && !names.startsWith("--") ? names.split(",") : null;
const why = process.argv.includes("--why");
const texts = JSON.parse(readFileSync(file, "utf8")) as {
  id: string;
  text: string;
}[];
const seen = new Map<string, number>();
for (const { id, text } of texts)
  for (const sentence of text.split(/(?<=[.!?]["”’]?)\s+|\n+/))
    for (const hit of grammarHits(sentence)) {
      seen.set(hit.rule, (seen.get(hit.rule) ?? 0) + 1);
      if (only && !only.includes(hit.rule)) continue;
      const front = sentence.slice(Math.max(0, hit.start - 60), hit.start);
      const back = sentence.slice(hit.end, hit.end + 45);
      console.log(
        `${hit.rule} ${id} …${front}[${hit.right} → ${hit.wrong}]${back}${why ? `\n      ${hit.why}` : ""}`,
      );
    }
console.log(
  RULES.map(({ id }) => `${id} ${seen.get(id) ?? 0}`).join(" · "),
  `\n모두 ${[...seen.values()].reduce((a, b) => a + b, 0)} · 글 ${texts.length}`,
);
