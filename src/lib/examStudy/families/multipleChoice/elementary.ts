import { CURRICULUM_UNITS } from "../../../../../prisma/seed-data/units";
import { nativeNumericChoice, type NumericFamily } from "./shared";
export type { NumericTask } from "./shared";

type ElementaryGrade = Extract<NumericFamily["grade"], `초${number}`>;
type LessonChoice = Omit<NumericFamily, "grade" | "section" | "key">;

export function elementaryChoice(
  grade: ElementaryGrade,
  code: string,
  config: LessonChoice,
) {
  const unit = CURRICULUM_UNITS.find(
    (unit) => unit.grade === grade && unit.section.startsWith(`${code} `),
  );
  if (!unit) throw new Error(`수학 차시를 찾을 수 없습니다: ${grade} ${code}`);
  return nativeNumericChoice({
    ...config,
    key: `${code}:${config.difficulty}`,
    grade,
    section: unit.section,
  });
}
