import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sha256 } from "@/lib/examStudy/identity";
import { possibleRepeat, statementKeys, type StatementKeys } from "./shape";

export async function readObjectiveStock(path: string) {
  const input: {
    questions: {
      id: string;
      grade: string;
      chapter: string;
      lesson: string;
      question: string;
      choices: string[];
    }[];
  } = JSON.parse(await readFile(path, "utf8"));
  assert(input.questions.length > 0);
  const grouped = new Map<string, { id: string; keys: StatementKeys }[]>();
  for (const row of input.questions) {
    assert.equal(row.choices.length, 5);
    const lesson = [row.grade, row.chapter, row.lesson].join("::");
    const content = [
      row.question,
      ...row.choices.map((choice, index) => `${"①②③④⑤"[index]} ${choice}`),
    ].join("\n");
    const rows = grouped.get(lesson) ?? [];
    rows.push({ id: row.id, keys: statementKeys({ content }) });
    grouped.set(lesson, rows);
  }
  return {
    count: input.questions.length,
    fingerprint: sha256(
      input.questions.map(
        ({ id, grade, chapter, lesson, question, choices }) => [
          id,
          grade,
          chapter,
          lesson,
          question,
          choices,
        ],
      ),
    ),
    compare(lesson: string, keys: StatementKeys) {
      const rows = grouped.get(lesson) ?? [];
      return {
        compared: rows.length,
        matches: rows.flatMap((row) => {
          const signal = possibleRepeat(keys, row.keys);
          return signal ? [{ id: row.id, signal }] : [];
        }),
      };
    },
  };
}
