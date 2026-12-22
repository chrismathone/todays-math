/**
 * 객관식 오답이 어디서 왔는지 행마다 가른다 — 생성기가 직접 준 넷인가, 적재기가 정답의 수를 흔든 것인가. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/distractor-origin.ts <rows.json> <출력 json>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { generateHighGapProblem } from "../../../src/lib/high/gap";
import { parseHighExternalId } from "../../../src/lib/high/loadKey";

const [rowsFile, out] = process.argv.slice(2);
if (!rowsFile || !out) throw new Error("rows · output 이 필요하다");
const { rows } = JSON.parse(readFileSync(rowsFile, "utf8")) as {
  rows: { externalId: string; questionType: string; content: string }[];
};
const origin: Record<string, "생성기" | "적재기" | "발문"> = {};
for (const r of rows) {
  if (r.questionType !== "객관식") continue;
  const id = parseHighExternalId(r.externalId)!;
  const p = generateHighGapProblem(id.typeKey, id.seed, id.variant);
  const choices = r.content
    .split("\n")
    .filter((l) => /^[①②③④⑤]/.test(l))
    .map((l) => l.slice(1).trim());
  origin[r.externalId] = /^[①②③④⑤]/m.test(p.content)
    ? "발문"
    : p.distractors && p.distractors.every((d) => choices.includes(d.trim()))
      ? "생성기"
      : "적재기";
}
writeFileSync(out, JSON.stringify(origin, null, 1) + "\n");
const count: Record<string, number> = {};
for (const [id, o] of Object.entries(origin)) {
  const k = `${id.split("|")[2]} ${o}`;
  count[k] = (count[k] ?? 0) + 1;
}
console.log(JSON.stringify(count));
