/** node --import tsx .../compareWrittenStock.ts <choice.json> <out.json> <written.json>... */
import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { sectionKeyOf } from "@/lib/concept-blank/sections";
import {
  choiceRole,
  numericOnlyKey,
  stockKeys,
} from "@/lib/examStudy/choiceStock/keys";
import { stockExport } from "@/lib/examStudy/choiceStock/registration";
import { sha256 } from "@/lib/examStudy/identity";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

const writtenSchema = z.object({
  candidates: z.array(
    z.object({
      id: z.string(),
      lessonKey: z.string(),
      content: z.string(),
    }),
  ),
});
const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const [, , objectiveFile, output, ...writtenFiles] = process.argv;
if (!output || !writtenFiles.length) throw Error("CROSS_FORMAT_INPUT_REQUIRED");
const objective = stockExport.parse(read(objectiveFile)).questions;
const sources = writtenFiles.map((file) => {
  const { candidates } = writtenSchema.parse(read(file));
  return { file, candidates, digest: sha256(candidates) };
});
const written = sources.flatMap(({ candidates }) => candidates);
if (new Set(written.map(({ id }) => id)).size !== written.length)
  throw Error("DUPLICATE_WRITTEN_STOCK_ID");
const lessons = Map.groupBy(written, ({ lessonKey }) => lessonKey);
let pairs = 0;
const overlaps = objective.flatMap((entry) => {
  const lessonKey = sectionKeyOf(entry.grade, entry.chapter, entry.lesson);
  const peers = lessons.get(lessonKey) ?? [];
  pairs += peers.length;
  const stemOnly =
    choiceRole(entry.question, entry.choices) === "numeric-packaging";
  const objectiveKey = numericOnlyKey(
    lessonKey,
    entry.question,
    stemOnly ? [] : entry.choices,
  );
  const objectiveStem = stockKeys({
    id: entry.id,
    unitId: lessonKey,
    familyKey: entry.familyKey,
    content: entry.question,
  }).textbookStem;
  return peers.flatMap((peer) => {
    const { question, choices } = parseProblemContent(peer.content);
    const writtenKey = numericOnlyKey(lessonKey, question, choices);
    const writtenStem = stockKeys({
      id: peer.id,
      unitId: lessonKey,
      familyKey: null,
      content: peer.content,
    }).textbookStem;
    if (
      objectiveKey === writtenKey ||
      (stemOnly && objectiveStem === writtenStem)
    )
      return [{ lessonKey, choiceId: entry.id, writtenId: peer.id }];
    return [];
  });
});
const result = {
  choiceCount: objective.length,
  choiceDigest: sha256(objective),
  writtenCount: written.length,
  sameLessonPairs: pairs,
  written: sources.map(({ file, candidates, digest }) => ({
    file,
    count: candidates.length,
    digest,
  })),
  overlaps,
};
writeFileSync(output, JSON.stringify(result, null, 2) + "\n", { mode: 0o600 });
console.log(
  JSON.stringify({
    choiceCount: objective.length,
    writtenCount: written.length,
    pairs,
    overlaps: overlaps.length,
  }),
);
