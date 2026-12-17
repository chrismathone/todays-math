import { distinctArithmetic } from "@/__tests__/helpers/textbookArithmeticFixtures";
import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";
import { RECOMMENDED_QUICK_CREATE_COMPONENTS } from "@/contracts/textbookQuickCreate.contract";
import { QUICK_CREATE_COMPONENT_LIST } from "@/components/textbook/quickCreateComponentList";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

export const grades = ["초3", "초5", "중1", "중2"] as const;
export const formats = ["dialogue", "lecture", "book"] as const;
const all = Object.fromEntries(
  QUICK_CREATE_COMPONENT_LIST.map(({ key }) => [key, true]),
) as QuickCreateComponents;
const practiceOnly = Object.fromEntries(
  QUICK_CREATE_COMPONENT_LIST.map(({ key }) => [key, key === "practice"]),
) as QuickCreateComponents;
export type Grade = (typeof grades)[number];
export type AuditCase = {
  id: string;
  grade: Grade;
  size: 1 | 3;
  difficulty: "standard" | "basic";
  format: (typeof formats)[number];
  quota: number;
  profile: "all" | "recommended" | "practice";
  stock?: "scarce";
};
export const censusCases: AuditCase[] = grades.flatMap((grade, gi) =>
  formats.map((format, fi) => ({
    id: `g${gi + 1}-${format}`,
    grade,
    size: (gi + fi) % 2 === 0 ? 1 : 3,
    difficulty: (gi + (fi === 2 ? 1 : 0)) % 2 === 0 ? "standard" : "basic",
    format,
    quota: [8, 14, 28][(gi + fi) % 3],
    profile: "all",
  })),
);
export const controlCases: AuditCase[] = [
  {
    id: "recommended-short",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 8,
    profile: "recommended",
  },
  {
    id: "recommended-many",
    grade: "초3",
    size: 3,
    difficulty: "standard",
    format: "dialogue",
    quota: 8,
    profile: "recommended",
  },
  {
    id: "recommended-scarce",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 8,
    profile: "recommended",
    stock: "scarce",
  },
  {
    id: "practice-2",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 2,
    profile: "practice",
  },
  {
    id: "practice-14",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 14,
    profile: "practice",
  },
  {
    id: "practice-scarce",
    grade: "초3",
    size: 1,
    difficulty: "standard",
    format: "dialogue",
    quota: 14,
    profile: "practice",
    stock: "scarce",
  },
];

export function auditComponents(
  profile: AuditCase["profile"],
): QuickCreateComponents {
  if (profile === "all") return all;
  if (profile === "practice") return practiceOnly;
  return { ...RECOMMENDED_QUICK_CREATE_COMPONENTS, learningPlan: true };
}

export function auditUnits(grade: Grade, size: AuditCase["size"]) {
  return CURRICULUM_UNITS.filter((unit) => unit.grade === grade).slice(0, size);
}

export function* auditBankProblems(grade: Grade, offset: number) {
  const prefix = grade.startsWith("초") ? "elem" : "mid";
  // Same family/stem, different numeric values only inside each fixture example/confirmation pair.
  for (const [tierIndex, difficulty] of (
    ["연산", "기본", "응용"] as const
  ).entries()) {
    for (let family = 0; family < 16; family++) {
      const written = family >= 6 && family % 2 === 0;
      const applied = family >= 7 && family % 2 === 1;
      const variants = family < 4 ? 2 : 1;
      for (let variant = 0; variant < variants; variant++) {
        // Basic overlaps both tier filters. Use a different operation tree/blank for each tier.
        const stem = distinctArithmetic(
          (family + 9 * tierIndex) % 32,
          offset + variant * 37,
        );
        const content = written
          ? `두 학생이 다음 식의 값을 비교하고 있습니다. 먼저 각 연산에서 어떤 수를 더하거나 빼는지 살펴보세요.\n\n${stem.content} 풀이 과정과 답을 쓰시오.`
          : applied
            ? `계산 결과를 수직선 위 위치로 확인하려고 합니다.\n\n${stem.content} 결과를 구하는 방법을 설명하시오.`
            : stem.content;
        yield {
          ...stem,
          content,
          difficulty,
          questionType: written ? "서술형" : "단답형",
          familyKey: `${prefix}:qa-${tierIndex}-${family}`,
          problemType: written ? "서술형" : applied ? "활용" : "단답형",
        };
      }
    }
  }
}
