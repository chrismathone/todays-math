/**
 * 시연용 은행 지문의 문항 줄과 찾기 — 값은 제품 함수(`readingUnitItemDrafts`)가 구운 `bankItemFixture.json` 이고, 여기서는 번호와
 * 쓴 횟수만 붙인다. 찾기는 듣기 문항의 시연과 같은 것이다.
 */
import { createItemSearch } from "@/components/english/listening/practice-teacher/demoItemSearch";
import {
  englishItemRowSchema,
  type EnglishItemRow,
  type EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import { PROBLEM_CODE_ALPHABET } from "@/contracts/problemCode.contract";

import ITEMS from "./bankItemFixture.json";
import { READING_DEV_UNITS } from "./bankUnits";

/** 이미 과제로 낸 적이 있는 것으로 보일 지문 — «낸 적 없는 것만»을 눌러 보는 자리 */
const USED = "고1-5-15";

const codeOf = (unit: number, item: number) =>
  `ER21-K${PROBLEM_CODE_ALPHABET[unit]}${PROBLEM_CODE_ALPHABET[item]}7`;

export const READING_DEV_ITEMS: readonly EnglishItemRow[] =
  READING_DEV_UNITS.flatMap(({ id, version, unit }, index) =>
    ITEMS[index]!.map(({ itemId, ...item }, order) =>
      englishItemRowSchema.parse({
        ...item,
        code: codeOf(index, order),
        ref: { store: "reading_unit", setId: id, version, itemId },
        skill: "reading",
        grade: unit.slot.grade,
        origin: "bank",
        setTitle: unit.title,
        setItemCount: unit.slot.questions.length,
        mine: false,
        editable: false,
        assignable: true,
        blockedReason: null,
        use: {
          assignments: unit.slot.id === USED ? 1 : 0,
          lastUsedOn: unit.slot.id === USED ? "2026-12-18" : null,
          correctRate: null,
          answered: 0,
        },
      }),
    ),
  );

const SETS: EnglishItemSetRow[] = READING_DEV_UNITS.map(
  ({ id, version, unit, updatedAt }) => {
    const rows = READING_DEV_ITEMS.filter(({ ref }) => ref.setId === id);
    const [first] = rows;
    return {
      store: "reading_unit",
      setId: id,
      version,
      title: unit.title,
      family: null,
      origin: "bank",
      grade: unit.slot.grade,
      difficulty: rows.every((row) => row.difficulty === first!.difficulty)
        ? first!.difficulty
        : null,
      itemCount: rows.length,
      matched: rows.length,
      durationMs: null,
      types: [...new Set(rows.map(({ type }) => type))],
      mine: false,
      assignable: true,
      blockedReason: null,
      assignments: first!.use.assignments,
      updatedAt,
    };
  },
);

export const searchReadingDevItems = createItemSearch(READING_DEV_ITEMS, SETS);
