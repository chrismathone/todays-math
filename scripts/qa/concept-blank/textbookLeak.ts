import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const DEFAULT_TEXTBOOK_LEAK_CORPUS =
  "C:/Creative/testautocreator-data/I-개념용어";

type Source = {
  terms?: {
    sentence?: string;
    term?: string;
    section?: string;
    chapter?: string;
    aliases?: string[];
  }[];
  toc?: { chapter?: string; sections?: string[] }[];
};
const squash = (text: string) =>
  text.replace(/\s+/g, "").replace(/\$[^$]*\$/g, "");

function* windows(text: string, n: number) {
  for (let i = 0; i + n <= text.length; i++) yield text.slice(i, i + n);
}

/** D-150. Textbook names, aliases and table-of-contents labels are exempt. */
export function textbookLeakIndex(sources: readonly Source[], n = 12) {
  if (!Number.isSafeInteger(n) || n < 1)
    throw new Error("교재 창 길이는 양의 정수여야 합니다.");
  const grams = new Set<string>();
  const allowed = new Set<string>();
  const allow = (text = "") => {
    for (const gram of windows(squash(text), n)) allowed.add(gram);
  };
  for (const source of sources) {
    for (const term of source.terms ?? []) {
      for (const gram of windows(squash(term.sentence ?? ""), n))
        grams.add(gram);
      [term.term, term.section, term.chapter, ...(term.aliases ?? [])].forEach(
        allow,
      );
    }
    for (const chapter of source.toc ?? []) {
      [chapter.chapter, ...(chapter.sections ?? [])].forEach(allow);
    }
  }
  if (!grams.size)
    throw new Error("교재 문장 창이 0입니다. 원문 누출을 검사할 수 없습니다.");
  return {
    size: grams.size,
    firstHit(text: string) {
      const candidate = squash(text.replace(/[{}]/g, ""));
      for (const gram of windows(candidate, n)) {
        if (grams.has(gram) && !allowed.has(gram)) return gram;
      }
    },
  };
}

export type TextbookLeakIndex = ReturnType<typeof textbookLeakIndex>;

export function loadTextbookLeakIndex(directory: string, n = 12) {
  const files = readdirSync(directory).filter((file) =>
    /^(cube|gaenyeom)-\d-\d\.json$/.test(file),
  );
  const sources = files.map(
    (file) => JSON.parse(readFileSync(join(directory, file), "utf8")) as Source,
  );
  return textbookLeakIndex(sources, n);
}
