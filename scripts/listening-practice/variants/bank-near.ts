/**
 * 은행 문항과 «이야기가 닮은» 기출 문항 찾기 — 글자(4-gram)가 아니라 드문 낱말이 얼마나 같은지로(값 0 · 모델에 보내지 않음).
 * 기출 대본은 이 기계에서만 읽고 찍지 않는다. 가장 닮은 짝은 사람(검토하는 이)이 두 글을 나란히 읽어 같은 문제인지 본다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-near.ts [--grades 중2] [--bundles 1] [--top 40]
 */
import path from "node:path";
import { gradesFromArgs } from "./bank-plan";
import { gradeRecords, spokenLines } from "./lib/bankStore";
import { readOriginalScriptPdf } from "./lib/originalScript";
import { GRADES, argValue, originalDir, parseRoundRef } from "./lib/paths";
import { werTokens } from "./lib/textMetrics";

export interface TextDoc {
  id: string;
  type: string;
  text: string;
}

/** 낱말 끝의 흔한 꼴만 떼어 견준다. */
const stem = (word: string) =>
  word.length > 4 ? word.replace(/(?:ing|ed|es|s)$/, "") : word;

/** `own` 의 하나마다 `others` 가운데 가장 닮은 것(드문 낱말의 무게로 잰 코사인). */
export function nearestByRareWords(own: TextDoc[], others: TextDoc[]) {
  const bag = (doc: TextDoc) => new Set(werTokens(doc.text).map(stem));
  const bags = new Map([...own, ...others].map((d) => [d, bag(d)]));
  const seen = new Map<string, number>();
  for (const words of bags.values())
    for (const w of words) seen.set(w, (seen.get(w) ?? 0) + 1);
  const weight = (w: string) => Math.log(bags.size / seen.get(w)!) ** 2;
  const sum = (words: Iterable<string>) =>
    [...words].reduce((n, w) => n + weight(w), 0);
  const sizes = new Map([...bags].map(([d, b]) => [d, sum(b)]));
  return own
    .map((doc) => {
      const mine = bags.get(doc)!;
      const [best] = others
        .map((other) => {
          const shared = [...mine].filter((w) => bags.get(other)!.has(w));
          return {
            id: other.id,
            type: other.type,
            score: sum(shared) / Math.sqrt(sizes.get(doc)! * sizes.get(other)!),
            shared: shared.sort((a, b) => weight(b) - weight(a)).slice(0, 6),
          };
        })
        .sort((a, b) => b.score - a.score);
      return { id: doc.id, type: doc.type, near: best };
    })
    .sort((a, b) => b.near.score - a.near.score);
}

function main() {
  const originals = GRADES.flatMap((grade) =>
    ["2025-1", "2025-2", "2026-1", "2026-2"].flatMap((round) =>
      readOriginalScriptPdf(
        path.join(originalDir(parseRoundRef(grade, round)), "script.pdf"),
      ).map((item) => ({
        id: `${grade} ${round} ${item.number}`,
        type: "",
        text: item.lines.map((l) => l.en).join(" "),
      })),
    ),
  );
  const bundles = argValue("--bundles")?.split(",").map(Number);
  const own = gradesFromArgs()
    .flatMap(gradeRecords)
    .filter((r) => r.draft && (!bundles || bundles.includes(r.slot.bundle)))
    .map((r) => ({
      id: r.slot.id,
      type: r.slot.type,
      text: spokenLines(r.draft!).join(" "),
    }));
  const rows = nearestByRareWords(own, originals);
  console.log(`은행 ${own.length} · 기출 ${originals.length}`);
  for (const row of rows.slice(0, Number(argValue("--top") ?? 40)))
    console.log(
      `${row.near.score.toFixed(3)} ${row.id}(${row.type}) ~ ${row.near.id} · ${row.near.shared.join(" ")}`,
    );
}

if (process.argv[1]?.endsWith("bank-near.ts"))
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
