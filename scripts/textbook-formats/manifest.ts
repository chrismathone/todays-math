import type { ConceptBlankBank } from "../../src/contracts/conceptBlank.contract";
import { bank as e3 } from "../../src/lib/concept-blank/bank/e3";
import { bank as e4 } from "../../src/lib/concept-blank/bank/e4";
import { bank as e5 } from "../../src/lib/concept-blank/bank/e5";
import { bank as e6 } from "../../src/lib/concept-blank/bank/e6";
import { bank as m1 } from "../../src/lib/concept-blank/bank/m1";
import { bank as m2 } from "../../src/lib/concept-blank/bank/m2";
import { bank as m3 } from "../../src/lib/concept-blank/bank/m3";
import { runCli } from "./io";

const banks = { e3, e4, e5, e6, m1, m2, m3 };
export type Grade = keyof typeof banks;
export const grades = Object.keys(banks) as Grade[];

export type ManifestSection = {
  grade: Grade;
  sectionKey: string;
  bankSection: string;
  title: string;
  concepts: (Pick<
    ConceptBlankBank["concepts"][number],
    "id" | "kind" | "term" | "example" | "bQuestion" | "clozeQuestion"
  > & { statement: string })[];
  misconceptions: Omit<ConceptBlankBank["ox"][number], "section">[];
  written: Omit<ConceptBlankBank["apply"][number], "section">[];
  C: number;
  E: number;
  O: number;
  dialogue: { target: number; min: number; max: number };
};

function sectionCode(grade: Grade, id: string) {
  const code = new RegExp(`^${grade}-(\\d+(?:-\\d+){1,2})-[coa]\\d+$`).exec(
    id,
  )?.[1];
  if (!code) throw new Error(`은행 항목 소단원 번호를 확인하세요. ${id}`);
  return code;
}

function gradeManifest(grade: Grade, bank: ConceptBlankBank) {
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
      concepts: [],
      misconceptions: [],
      written: [],
      C: 0,
      E: 0,
      O: 0,
      dialogue: { target: 0, min: 0, max: 0 },
    };
    bySection.set(sectionKey, section);
    return section;
  }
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
    fromItem(ox.id, section).misconceptions.push(ox);
  for (const { section, ...apply } of bank.apply)
    fromItem(apply.id, section).written.push(apply);
  for (const entry of bySection.values()) {
    const C = entry.concepts.length;
    // The full-concept manuscript treats every OX item as a check of a misconception,
    // including the true statement that corrects one.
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
    });
  }
  return [...bySection.values()];
}

export function buildManifest(): ManifestSection[] {
  return grades.flatMap((grade) => gradeManifest(grade, banks[grade]));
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
