import type { ConceptBlankBank } from "../../src/contracts/conceptBlank.contract";
import { bank as e3 } from "../../src/lib/concept-blank/bank/e3";
import { bank as e3Plus } from "../../src/lib/concept-blank/bank/e3-plus";
import { bank as e4 } from "../../src/lib/concept-blank/bank/e4";
import { bank as e4Plus } from "../../src/lib/concept-blank/bank/e4-plus";
import { bank as e5 } from "../../src/lib/concept-blank/bank/e5";
import { bank as e5Plus } from "../../src/lib/concept-blank/bank/e5-plus";
import { bank as e6 } from "../../src/lib/concept-blank/bank/e6";
import { bank as e6Plus } from "../../src/lib/concept-blank/bank/e6-plus";
import { bank as m1 } from "../../src/lib/concept-blank/bank/m1";
import { bank as m1Plus } from "../../src/lib/concept-blank/bank/m1-plus";
import { bank as m2 } from "../../src/lib/concept-blank/bank/m2";
import { bank as m2Plus } from "../../src/lib/concept-blank/bank/m2-plus";
import { bank as m3 } from "../../src/lib/concept-blank/bank/m3";
import { bank as m3Plus } from "../../src/lib/concept-blank/bank/m3-plus";
import { runCli } from "./io";

const banks = { e3, e4, e5, e6, m1, m2, m3 };
const supplements = {
  e3: e3Plus,
  e4: e4Plus,
  e5: e5Plus,
  e6: e6Plus,
  m1: m1Plus,
  m2: m2Plus,
  m3: m3Plus,
};
export type Grade = keyof typeof banks;
export const grades = Object.keys(banks) as Grade[];

type SectionItems = {
  concepts: (Pick<
    ConceptBlankBank["concepts"][number],
    "id" | "kind" | "term" | "example" | "bQuestion" | "clozeQuestion"
  > & { statement: string })[];
  misconceptions: Omit<ConceptBlankBank["ox"][number], "section">[];
  written: Omit<ConceptBlankBank["apply"][number], "section">[];
};
type SourceDepth = { C: number; O: number; examples: number };
export type ManifestSection = SectionItems & {
  grade: Grade;
  sectionKey: string;
  bankSection: string;
  title: string;
  pool: SectionItems;
  sourceDepth: { base: SourceDepth; plus: SourceDepth };
  C: number;
  E: number;
  O: number;
  dialogue: { target: number; min: number; max: number };
};

function sectionCode(grade: Grade, id: string) {
  const code = new RegExp(`^${grade}-(\\d+(?:-\\d+){1,2})-x?[coa]\\d+$`).exec(
    id,
  )?.[1];
  if (!code) throw new Error(`은행 항목 소단원 번호를 확인하세요. ${id}`);
  return code;
}

const emptyItems = (): SectionItems => ({
  concepts: [],
  misconceptions: [],
  written: [],
});
const depth = ({ concepts, misconceptions }: SectionItems): SourceDepth => ({
  C: concepts.length,
  O: misconceptions.filter(({ answer }) => !answer).length,
  examples: concepts.filter(({ example }) => !!example).length,
});

function gradeManifest(
  grade: Grade,
  bank: ConceptBlankBank,
  plus: ConceptBlankBank,
) {
  const bySection = new Map<string, ManifestSection>();
  function fromItem(id: string, bankSection: string) {
    const sectionKey = sectionCode(grade, id);
    const prior = bySection.get(sectionKey);
    if (prior) {
      if (prior.bankSection !== bankSection)
        throw new Error(`은행 소단원 번호 중복 ${id}`);
      return prior;
    }
    const section: ManifestSection = {
      grade,
      sectionKey,
      bankSection,
      title: bankSection.split("::")[2],
      ...emptyItems(),
      pool: emptyItems(),
      sourceDepth: {
        base: { C: 0, O: 0, examples: 0 },
        plus: { C: 0, O: 0, examples: 0 },
      },
      C: 0,
      E: 0,
      O: 0,
      dialogue: { target: 0, min: 0, max: 0 },
    };
    bySection.set(sectionKey, section);
    return section;
  }
  addItems(bank, fromItem);
  addItems(plus, (id, bankSection) => {
    const base = bySection.get(sectionCode(grade, id));
    if (!base || base.bankSection !== bankSection)
      throw new Error(
        `보강 항목에 대응하는 기본 은행 소단원이 없습니다. ${id}`,
      );
    return base.pool;
  });
  for (const entry of bySection.values()) {
    const C = entry.concepts.length;
    // The dialogue budget counts all required OX items. Source depth counts false OX only.
    const O = entry.misconceptions.length;
    // The approved sample uses four worked sequences: classification, sieve/primality,
    // notation with mixed bases and fractions, and comparison with multiplication.
    const E =
      grade === "m1" && entry.sectionKey === "01-01"
        ? 4
        : C >= 13
          ? 3
          : C >= 5
            ? 2
            : 1;
    const G = grade.startsWith("e") ? 9 : grade === "m3" ? 12 : 10;
    const F = grade === "m3" ? 16 : 12;
    const target = Math.max(F, G + C + 2 * (E - 1) + 2 * O);
    Object.assign(entry, {
      C,
      E,
      O,
      dialogue: {
        target,
        min: Math.max(F, target - 3),
        max: Math.min(40, target + 4),
      },
      sourceDepth: { base: depth(entry), plus: depth(entry.pool) },
    });
  }
  return [...bySection.values()];
}

/**
 * 2022 개정 교육과정이 다루지 않는 은행 항목 — 교재 원고가 덮지 않는다.
 * 은행(개념 백지)은 그대로 두고, 교재 원고의 필수 · 보강 목록에서만 뺀다.
 * 근거: `.qa-artifacts/concept-checklist/gaps-초<N>.md` «2022 에서 빠진 내용».
 */
export const CURRICULUM_EXCLUDED: Readonly<Record<string, string>> = {
  // 초3~4 도형과 측정: «여러 가지 사각형 사이의 관계는 다루지 않는다» (리드 12-09)
  "e3-1-2-5-c2": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e3-1-2-5-o1": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e3-1-2-5-xc19": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e3-1-2-4-xc21": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-4-xc3": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-5-xc1": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-6-xc6": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-7-c4": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-7-xc2": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-7-xc15": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-7-xa18": "2022 — 사각형 사이의 관계는 다루지 않는다",
  "e4-2-4-7-xa24": "2022 — 사각형 사이의 관계는 다루지 않는다",
};

function addItems(
  bank: ConceptBlankBank,
  fromItem: (id: string, section: string) => SectionItems,
) {
  for (const {
    id,
    section,
    kind,
    term,
    definition,
    example,
    bQuestion,
    clozeQuestion,
  } of bank.concepts) {
    if (id in CURRICULUM_EXCLUDED) continue;
    fromItem(id, section).concepts.push({
      id,
      kind,
      term,
      statement: definition,
      example,
      bQuestion,
      clozeQuestion,
    });
  }
  for (const { section, ...ox } of bank.ox)
    if (!(ox.id in CURRICULUM_EXCLUDED))
      fromItem(ox.id, section).misconceptions.push(ox);
  for (const { section, ...apply } of bank.apply)
    if (!(apply.id in CURRICULUM_EXCLUDED))
      fromItem(apply.id, section).written.push(apply);
}

export function buildManifest(): ManifestSection[] {
  return grades.flatMap((grade) =>
    gradeManifest(grade, banks[grade], supplements[grade]),
  );
}

export function findSection(
  grade: string,
  sectionKey: string,
): ManifestSection {
  const section = buildManifest().find(
    (entry) => entry.grade === grade && entry.sectionKey === sectionKey,
  );
  if (!section)
    throw new Error(`은행에 소단원이 없습니다. ${grade} ${sectionKey}`);
  return section;
}

runCli(import.meta.url, () =>
  console.log(JSON.stringify(buildManifest(), null, 2)),
);
