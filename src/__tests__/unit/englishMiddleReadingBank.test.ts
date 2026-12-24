// @vitest-environment node
/**
 * 중학교 지문이 저장 표 → 문항 표 → 찾기 → 과제로 얼리기 → 채점까지 가는가. 표본은 지문 엔진이 지은 중1 글 두 편이고,
 * 고등학교에 없는 유형 둘(«영영풀이» · «답할 수 없는 질문»)이 들어 있다.
 */
import { beforeAll, describe, expect, it } from "vitest";

import FIXTURE from "@/__tests__/fixtures/englishMiddleReadingUnits.json";
import {
  englishItemQuerySchema,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import { searchEnglishItems } from "@/lib/english/items/search";
import { refreshEnglishItems } from "@/lib/english/items/sources";
import { freezeReadingTask } from "@/lib/english/reading/freeze";
import { gradeReadingAttempt } from "@/lib/english/reading/grade";
import { readingUnitId } from "@/lib/english/reading-bank/ids";
import { putReadingUnit } from "@/lib/english/reading-bank/store";
import { readingBankUnitSchema } from "@/lib/english/reading-bank/unit";

import {
  accessOf,
  BRANCH_A,
  englishItemPglite,
  TEACHER,
} from "../helpers/englishItemFixture";

const UNITS = FIXTURE.map((unit) => readingBankUnitSchema.parse(unit));
const COUNT = UNITS.reduce((sum, { slot }) => sum + slot.questions.length, 0);
let db: Awaited<ReturnType<typeof englishItemPglite>>["db"];

beforeAll(async () => {
  ({ db } = await englishItemPglite());
  for (const unit of UNITS) {
    await db.transaction((tx) =>
      putReadingUnit(tx, unit, {
        importedAt: "2026-12-25T00:00:00.000Z",
        importedBy: TEACHER,
      }),
    );
    expect(
      await refreshEnglishItems(
        db,
        { store: "reading_unit", setId: readingUnitId(unit.slot.id) },
        { write: true },
      ),
    ).toMatchObject({ state: "ready", added: unit.slot.questions.length });
  }
});

describe("중학교 지문의 은행 문항", () => {
  it.each<[string, Partial<EnglishItemQuery>, number]>([
    ["지문형 모두", {}, COUNT],
    ["중1", { grades: ["중1"] }, COUNT],
    ["중2", { grades: ["중2"] }, 0],
    ["영영풀이", { types: ["영영풀이"] }, 2],
    ["답할 수 없는 질문", { types: ["답할 수 없는 질문"] }, 2],
  ])("찾기 — %s", async (_, query, total) => {
    const page = await searchEnglishItems(
      db,
      accessOf({ id: TEACHER, branchId: BRANCH_A }),
      englishItemQuerySchema.parse({ skill: "reading", ...query }),
    );
    expect(page.total).toBe(total);
  });

  it.each(UNITS.map((unit) => [unit.slot.id, unit] as const))(
    "%s — 과제로 얼려 채점하면 정답은 맞고 다른 답은 맞지 않는다",
    (_, unit) => {
      const frozen = freezeReadingTask([], ENGLISH_READING_DEFAULT_RULES, [
        {
          id: readingUnitId(unit.slot.id),
          version: 1,
          unit,
          picked: unit.slot.questions.map(({ q }) => q),
        },
      ]);
      if (!frozen.ok) throw new Error(frozen.message);
      const questions = frozen.snapshot.sets.flatMap(({ questions: q }) => q);
      expect(questions).toHaveLength(unit.slot.questions.length);
      const verdicts = (right: boolean) =>
        Object.values(
          gradeReadingAttempt(frozen.snapshot, {
            questionIds: questions.map(({ id }) => id),
            answers: Object.fromEntries(
              questions.map(({ id, key }) => [
                id,
                key.kind === "choice"
                  ? String(right ? key.choice : (key.choice % 5) + 1)
                  : right
                    ? key.accepted[0]!
                    : "zzz",
              ]),
            ),
          }).verdicts,
        ).map(({ verdict }) => verdict);
      expect(new Set(verdicts(true))).toEqual(new Set(["correct"]));
      expect(verdicts(false)).not.toContain("correct");
    },
  );
});
