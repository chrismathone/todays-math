import {
  CONCEPT_BLANK_LEVELS,
  CONCEPT_BLANK_ROUND_MAX,
  type ConceptBlankBank,
  type ConceptBlankForm,
  type ConceptBlankLevel,
  type ConceptBlankSelection,
} from "@/contracts/conceptBlank.contract";

import { sectionStock } from "./bank/stock";
import { orderedSections } from "./compose";
import { conceptSupportsForm } from "./questions";

/** 다음 회차에서 가장 먼저 모자라는 자리. */
export type RoundShort = {
  form: ConceptBlankForm;
  row: "main" | "extra";
  level: ConceptBlankLevel;
};

/**
 * 겹치지 않고 꽉 차게 나오는 회차 수 — 형식 · 줄 · 난이도마다 «재고 ÷ 고른 수» 가운데 가장 작은 것(최소 1).
 * `short` 는 그 다음 회차를 막는 자리다. 상한에서 멈췄거나 회차와 상관없는 완전 백지뿐이면 null.
 */
export function roundLimit(
  selection: Pick<ConceptBlankSelection, "sections" | "forms">,
  bank: ConceptBlankBank,
): { max: number; short: RoundShort | null } {
  const stock = orderedSections(selection.sections).map((key) =>
    sectionStock(key, bank),
  );
  const pool = (form: ConceptBlankForm, row: RoundShort["row"]) => {
    if (row === "extra")
      return stock.flatMap((s): { level: ConceptBlankLevel }[] =>
        form === "term" ? s.ox : form === "cloze" ? s.apply : [],
      );
    if (form === "figure") return stock.flatMap((s) => s.figures);
    return stock
      .flatMap((s) => s.concepts)
      .filter((c) => form !== "recall" && conceptSupportsForm(c, form));
  };
  let max = Infinity;
  let short: RoundShort | null = null;
  for (const { form, counts, extras } of selection.forms) {
    if (form === "recall") continue;
    for (const row of ["main", "extra"] as const) {
      const want = row === "main" ? counts : extras;
      const items = pool(form, row);
      for (const level of CONCEPT_BLANK_LEVELS) {
        if (!want[level] || !items.length) continue;
        const rounds = Math.floor(
          items.filter((x) => x.level === level).length / want[level],
        );
        if (rounds < max) {
          max = rounds;
          short = { form, row, level };
        }
      }
    }
  }
  if (max === Infinity) return { max: 1, short: null };
  if (max >= CONCEPT_BLANK_ROUND_MAX)
    return { max: CONCEPT_BLANK_ROUND_MAX, short: null };
  return { max: Math.max(1, max), short };
}
