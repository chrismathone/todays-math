import { beforeAll, describe, expect, it } from "vitest";
import { arithmeticV2Definitions } from "@/lib/arithmetic-v2/registry";
import { BLANK_TREE, CONCEPT_BLANK_GRADES } from "@/lib/concept-blank/sections";
import {
  ARCADE_CALC_MIN_ANSWERS,
  buildArcadeCalcPool,
  calcChapterKey,
  easyToCarry,
} from "@/lib/math-arcade/calcStandard";
import {
  crushAdvance,
  crushStart,
  crushSubmit,
  normalizeCrushAnswer,
} from "@/lib/math-arcade/crush";
import { fitsCrushBlock, type CrushItem } from "@/lib/math-arcade/crushItems";
import {
  ARCADE_CATEGORIES,
  ARCADE_GAME_IDS,
  ARCADE_GAMES,
} from "@/lib/math-arcade/types";

const grades: readonly string[] = CONCEPT_BLANK_GRADES;
const chapters = BLANK_TREE.filter((node) =>
  grades.includes(node.grade),
).flatMap((node) => node.chapters.map((chapter) => chapter.key));
const pools = new Map<string, CrushItem[]>();
beforeAll(() => {
  for (const key of chapters) pools.set(key, buildArcadeCalcPool(key));
}, 120_000);

describe("연산대장 유형 → 문제은행 · 개념 은행의 대단원", () => {
  it("초3 ~ 중3 유형은 빠짐없이 교육과정 시드에 있는 대단원 하나에 붙는다", () => {
    const lost = arithmeticV2Definitions()
      .filter((type) => grades.includes(type.grade))
      .filter((type) => !chapters.includes(calcChapterKey(type) ?? ""))
      .map((type) => type.id);
    expect(lost).toEqual([]);
  });
  it("같은 이름의 단원은 학기로 가른다", () => {
    const of = (id: string) =>
      calcChapterKey(arithmeticV2Definitions().find((t) => t.id === id)!);
    expect(of("elem-g3-mul-tens-by-one")).toBe("초3::1-4 곱셈");
    expect(of("elem-g3-mul-tens-by-tens")).toBe("초3::2-1 곱셈");
  });
});

describe("블록 깨기의 단원별 재료", () => {
  it("재료의 식 · 답은 연산대장 엔진의 것이고 블록에 들어간다", () => {
    const ids = new Set(arithmeticV2Definitions().map((type) => type.id));
    let filled = 0;
    for (const [key, items] of pools) {
      if (!items.length) continue;
      filled++;
      expect(
        new Set(items.map((item) => item.answer)).size,
        key,
      ).toBeGreaterThanOrEqual(ARCADE_CALC_MIN_ANSWERS);
      for (const item of items) {
        expect(ids.has(item.kind)).toBe(true);
        expect(fitsCrushBlock(item.text), item.text).toBe(true);
        expect(item.text).not.toMatch(/[-^/√\s]/);
        expect(normalizeCrushAnswer(String(item.answer))).toBe(item.answer);
      }
    }
    expect(filled).toBeGreaterThan(5);
  });
  it("같은 단원은 늘 같은 재료다", () => {
    const key = "초5::2-4 소수의 곱셈";
    expect(buildArcadeCalcPool(key)).toEqual(pools.get(key));
  });
  it("모르는 단원 · 식만으로 뜻이 안 통하는 단원은 비운다", () => {
    expect(buildArcadeCalcPool("없는 단원")).toEqual([]);
    expect(pools.get("중1::7. 입체도형")).toEqual([]);
  });
  it("암산으로 버거운 식과 셈이 없는 식을 거른다", () => {
    for (const ok of ["12÷4", "50×60", "0.6×7", "300+45", "(−3)+(−8)"])
      expect(easyToCarry(ok), ok).toBe(true);
    for (const no of ["736−259", "987×64", "550+0", "5.1×1", "5.01×0.7"])
      expect(easyToCarry(no), no).toBe(false);
  });
});

describe("단원 재료로 노는 블록 깨기", () => {
  const key = "초5::2-4 소수의 곱셈";
  it("판의 모든 블록이 그 단원의 재료이고 답이 서로 다르다", () => {
    const pool = pools.get(key)!;
    let state = crushStart("초5", 7, "normal", pool);
    state = crushAdvance(state, 40_000);
    const items = state.columns.flat().map((block) => block.item);
    expect(items.length).toBeGreaterThan(20);
    for (const item of items) expect(pool).toContainEqual(item);
    expect(new Set(items.map((item) => item.answer)).size).toBe(items.length);
  });
  it("소수 답을 쳐서 블록을 켠다", () => {
    const state = crushStart("초5", 7, "normal", pools.get(key)!);
    const decimal = state.columns
      .flat()
      .find((block) => !Number.isInteger(block.item.answer))!;
    expect(crushSubmit(state, String(decimal.item.answer)).kind).not.toBe(
      "miss",
    );
  });
  it("재료를 안 주면 예전 학년 판 그대로다", () => {
    expect(crushStart("초5", 7, "normal", [])).toEqual(crushStart("초5", 7));
  });
});

describe("개념 · 연산 두 분류", () => {
  it("모든 게임이 한 분류에만 든다", () => {
    const listed = ARCADE_CATEGORIES.flatMap(({ id }) =>
      ARCADE_GAME_IDS.filter((game) => ARCADE_GAMES[game].category === id),
    );
    expect([...listed].sort()).toEqual([...ARCADE_GAME_IDS].sort());
    expect(
      ARCADE_GAME_IDS.filter((id) => ARCADE_GAMES[id].category === "calc"),
    ).toEqual(["drill", "rain", "crush"]);
  });
});
