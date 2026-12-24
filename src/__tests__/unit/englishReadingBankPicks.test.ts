/** 은행에서 담은 문항의 셈 — 묶기 · 상한 · 찾기 조건. 화면의 흐름은 `englishReadingBankPicker.test.tsx`. */
import { describe, expect, it } from "vitest";

import { READING_DEV_ITEMS } from "@/app/dev/english-reading/bankItems";
import {
  addBankPicks,
  bankQuery,
  NO_BANK_FILTERS,
  pickedUnits,
} from "@/components/english/reading-task/bankPicks";
import {
  ENGLISH_PICKED_ITEMS_MAX,
  englishItemQuerySchema,
  type EnglishItemRow,
} from "@/contracts/englishItem.contract";
import { ENGLISH_READING_UNITS_MAX } from "@/contracts/englishReadingBank.contract";

const uuid = (n: number) =>
  `7f000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** 글이 저마다 다른 지문의 문항들 */
function rowsOf(unit: number, count: number): EnglishItemRow[] {
  const base = READING_DEV_ITEMS[0]!;
  if (base.metadata.skill !== "reading") throw new Error("지문 문항이 아니다");
  const { metadata } = base;
  return Array.from({ length: count }, (_, at) => ({
    ...base,
    number: at + 1,
    ref: { ...base.ref, setId: uuid(unit), itemId: `q${at + 1}` },
    metadata: {
      ...metadata,
      passage: {
        ...metadata.passage,
        key: String(unit).padStart(64, "0"),
      },
    },
  }));
}
const many = (units: number, each: number) =>
  Array.from({ length: units }, (_, unit) => rowsOf(unit + 1, each)).flat();

describe("담기", () => {
  it(`문항은 ${ENGLISH_PICKED_ITEMS_MAX}개까지 — 넘치면 하나도 담지 않고 까닭을 준다`, () => {
    const almost = many(ENGLISH_PICKED_ITEMS_MAX / 4 - 1, 4);
    const full = addBankPicks(almost, rowsOf(900, 4));
    expect(full.problem).toBe("");
    expect(full.picks).toHaveLength(ENGLISH_PICKED_ITEMS_MAX);
    const over = addBankPicks(almost, rowsOf(900, 5));
    expect(over.problem).toContain(`${ENGLISH_PICKED_ITEMS_MAX}문항까지`);
    expect(over.picks).toEqual(almost);
  });

  it(`지문은 ${ENGLISH_READING_UNITS_MAX}편까지 — 이미 담은 지문의 문항은 더 담을 수 있다`, () => {
    const full = many(ENGLISH_READING_UNITS_MAX, 1);
    const over = addBankPicks(full, rowsOf(900, 1));
    expect(over.problem).toContain(`${ENGLISH_READING_UNITS_MAX}편까지`);
    expect(over.picks).toEqual(full);
    const more = addBankPicks(full, rowsOf(1, 2));
    expect(more.problem).toBe("");
    expect(more.picks).toHaveLength(ENGLISH_READING_UNITS_MAX + 1);
  });

  it("이미 담은 문항은 두 번 담기지 않는다", () => {
    const rows = rowsOf(1, 3);
    expect(addBankPicks(rows, rows)).toEqual({ picks: rows, problem: "" });
  });

  it("지문은 담은 차례, 지문 안은 번호 차례다", () => {
    const [a1, a2] = rowsOf(1, 2);
    const [b1] = rowsOf(2, 1);
    expect(
      pickedUnits([a2!, b1!, a1!]).map(({ setId, rows }) => [
        setId,
        rows.map(({ number }) => number),
      ]),
    ).toEqual([
      [uuid(1), [1, 2]],
      [uuid(2), [1]],
    ]);
  });
});

describe("찾기 조건", () => {
  it("은행의 지문 문항만 찾고, 비운 칸은 싣지 않는다", () => {
    expect(bankQuery(NO_BANK_FILTERS)).toEqual({
      skill: "reading",
      origins: ["bank"],
    });
    const query = bankQuery({
      ...NO_BANK_FILTERS,
      q: "  bridge ",
      unused: true,
      types: ["어법"],
      difficulties: ["mid"],
    });
    expect(query).toEqual({
      skill: "reading",
      origins: ["bank"],
      q: "bridge",
      unused: true,
      types: ["어법"],
      difficulties: ["mid"],
    });
    expect(englishItemQuerySchema.safeParse(query).success).toBe(true);
  });
});
