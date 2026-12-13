import { bank as basic } from "@/lib/concept-blank/bank/e5";
import { bank as extra } from "@/lib/concept-blank/bank/e5-plus";
import {
  CONCEPT_BLANK_LEVELS,
  type ConceptBlankSelection,
  type ConceptBlankBank,
} from "@/contracts/conceptBlank.contract";

/** H2 실험의 초5 고정 은행. 같은 소단원·난이도에서 기본과 추가 자료를 차례대로 담는다. */
const sections = ["2-3-1", "2-3-2", "2-3-3", "2-3-4"].map(
  (k) =>
    basic.concepts.find((c) => c.section.split("::")[2].startsWith(k + " "))!
      .section,
);
function entries<T extends { section: string; level: string }>(
  items: T[],
  limit: number,
) {
  return sections.flatMap((section) =>
    CONCEPT_BLANK_LEVELS.flatMap((level) =>
      items
        .filter((x) => x.section === section && x.level === level)
        .slice(0, limit),
    ),
  );
}
export const printBank: ConceptBlankBank = {
  concepts: entries([...basic.concepts, ...extra.concepts], 4),
  ox: entries([...basic.ox, ...extra.ox], 2),
  figures: entries([...basic.figures, ...extra.figures], 2),
  apply: entries([...basic.apply, ...extra.apply], 2),
};
const count = (하 = 0, 중 = 0, 상 = 0) => ({ 하, 중, 상 });
export const printSelection: ConceptBlankSelection = {
  sections,
  title: "합동과 대칭",
  date: "2026-12-14",
  forms: [{ form: "term", counts: count(5, 2, 1), extras: count(1, 1) }],
};
export const printAll: ConceptBlankSelection = {
  ...printSelection,
  forms: [
    { form: "recall", counts: count(2, 1, 1), extras: count() },
    ...printSelection.forms,
    { form: "cloze", counts: count(2, 2, 1), extras: count() },
    { form: "map", counts: count(1, 1), extras: count() },
    { form: "figure", counts: count(1, 1), extras: count() },
  ],
};
export const printNames = [
  "강하린",
  "나도윤",
  "박소율",
  "이가온",
  "권예찬",
  "김다울",
  "류하나",
  "서로운",
  "송우림",
  "오지호",
  "정로아",
  "진유은",
  "임지안",
  "장해솔",
  "조하루",
  "한찬희",
];
