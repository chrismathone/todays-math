import type {
  ConceptBlankBank,
  ConceptBlankSheet,
  ConceptBlankSelection,
} from "@/contracts/conceptBlank.contract";
import { splitBlankSentence } from "@/contracts/conceptBlank.contract";
import {
  planSheet,
  sheetHasContent,
} from "@/components/concept-blank/paper/paginate";
import { composeSheets } from "./compose";
import { clozeSentence, termPrompt } from "./questions";

import {
  printOrders,
  printVariantBank,
  type PrintOrder,
} from "./printVariants";

/** 문제의 순서나 채점표만 다른 경우는 학생별로 다른 지면으로 세지 않는다. */
export function printedQuestions(sheets: ConceptBlankSheet[]) {
  return JSON.stringify(
    sheets.map((sheet) => {
      const values = () => {
        switch (sheet.form) {
          case "term":
            return [
              ...sheet.terms.map(termPrompt),
              ...sheet.ox.map((x) => x.statement),
            ];
          case "cloze":
            return [
              ...sheet.sentences.map((e) =>
                splitBlankSentence(clozeSentence(e))
                  .map((p) => (p.kind === "text" ? p.text : "□"))
                  .join(""),
              ),
              ...sheet.apply.map((x) => x.prompt),
            ];
          case "figure":
            return sheet.figures.map((x) => x.prompt + "|" + x.svg);
          case "map":
            return sheet.maps.flatMap((m) => m.nodes.map(termPrompt));
          case "recall":
            return sheet.zones.map((z) => z.title);
        }
      };
      return [sheet.form, values().sort()];
    }),
  );
}
type PrintVersion = {
  order: PrintOrder;
  sheets: ConceptBlankSheet[];
  studentPages: number;
  keyPages: number;
};
export type PrintPlan = {
  versions: PrintVersion[];
  studentPages: number;
  keyPages: number;
};
export function buildPrintPlan(
  selection: ConceptBlankSelection,
  bank: ConceptBlankBank,
  options: { studentCount: number; spareCount: number; variants: boolean },
): PrintPlan {
  const { studentCount, spareCount, variants } = options;
  if (variants && selection.pick)
    throw new RangeError("직접 고른 문항은 같은 문제로 인쇄해 주세요.");
  // 학생마다 은행 순서를 섞으면 «앞 회차에 나온 문항»도 달라져, 이미 낸 문항이 돌아온다.
  if (variants && (selection.round ?? 1) > 1)
    throw new RangeError("2회부터는 같은 문제로 인쇄해 주세요.");
  if (
    !Number.isInteger(studentCount) ||
    studentCount < 1 ||
    studentCount > 500 ||
    !Number.isInteger(spareCount) ||
    spareCount < 0 ||
    spareCount > 99
  )
    throw new RangeError("학생 수와 여분 수를 확인해 주세요.");
  const count = variants ? studentCount : 1;
  const versions: PrintVersion[] = [];
  const used = new Set<string>();
  let studentPages = 0,
    keyPages = 0;
  const base = composeSheets(selection, bank).filter(sheetHasContent);
  if (!base.length) throw new RangeError("단원과 문항 수를 확인해 주세요.");
  for (const order of printOrders(bank, base, count)) {
    const sheets =
      versions.length === 0
        ? base
        : composeSheets(
            selection,
            printVariantBank(bank, selection.sections, order),
          ).filter(sheetHasContent);
    const questions = printedQuestions(sheets);
    if (used.has(questions)) continue;
    used.add(questions);
    const pages = sheets.map(planSheet);
    const item = {
      order,
      sheets,
      studentPages: pages.reduce((n, p) => n + p.student.length, 0),
      keyPages: pages.reduce((n, p) => n + p.key.length, 0),
    };
    versions.push(item);
    studentPages +=
      item.studentPages *
      ((variants ? 1 : studentCount) +
        (versions.length === 1 ? spareCount : 0));
    keyPages += item.keyPages;
    if (studentPages + keyPages > 4000)
      throw new RangeError(
        "한 번에 4,000쪽까지 준비합니다. 인쇄할 학생을 나누어 주세요.",
      );
    if (versions.length === count) break;
  }
  if (versions.length !== count)
    throw new RangeError(
      "서로 다른 문제를 충분히 뽑지 못했습니다. 단원을 더 고르거나 같은 문제로 바꿔 주세요.",
    );
  return { versions, studentPages, keyPages };
}

/** 브라우저에 보인 지면과 서버에서 다시 조합한 문항·수량·판정 근거를 대조한다. */
export async function printPlanDigest(plan: PrintPlan) {
  const text = JSON.stringify(plan, (_, item: unknown) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : item,
  );
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
