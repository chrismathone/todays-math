// @vitest-environment node
/**
 * 유형 안의 «조건 또는 발문 중복» 검사(`family.ts`, 객관식 · 단답형)도 그림이 있으면 그림의 내용(`figureKey`)을 본다
 * (총괄 2026-12-24 — HC20301 담당이 대응 그림 유형에서 막혔다). 발문이 같아도 그림이 다르면 다른 문항이고, 그림의
 * 내용이 같으면(집합 이름 맞바꿈 포함) 전처럼 멈춘다. 그림이 없는 문항은 발문만으로 견준다.
 */
import { describe, expect, it, vi } from "vitest";
import {
  lessonFaults,
  made,
} from "../../../scripts/qa/high-items/courseChecks";
import { n, res } from "@/lib/examStudy/families/high/check";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import { spec, type HighCase } from "@/lib/examStudy/families/high/spec";
import { venn, type Venn } from "@/lib/examStudy/families/high/venn";

/** 핵심 개념이 있는 공통수학2 차시(시험용 — 출제 범위와 상관없다) */
const LESSON = "HC20103";
/** 발문의 자리에 수식 안의 빈칸만 다른 값을 넣는다 — 인쇄된 글은 달라도 견주는 글(`normalizeTaskText`)은 같다. */
const SLOTS = ["A", " A"];
const v = (cells: Venn["cells"], sets: string[] = ["A", "B"]): Venn => ({
  universe: "U",
  sets,
  cells,
  shade: [],
});
const build = (
  figures: (Venn | null)[],
  slots: readonly string[] = SLOTS,
  key = "figure-duplicate-test",
) =>
  createHighItemFamily(
    LESSON,
    spec<[number]>({
      key,
      format: "객관식",
      difficulty: "기본",
      title: "그림 중복 시험",
      ability: "calculation",
      plan: "칸의 원소를 모두 센다.",
      why: "칸에 적힌 원소를 빠짐없이 센다.",
      concepts: [1],
      pre: [],
      ...(figures[0] && { figure: { only: "칸의 원소" } }),
      prompt: figures[0]
        ? "그림과 같이 두 집합 $@$, $B$가 있을 때, 두 집합의 원소는 모두 몇 개인가?"
        : "두 집합 $@$, $B$가 있을 때, 두 집합의 원소는 모두 몇 개인가?",
      args: figures.map((_, k) => [k] as [number]),
      make: (k): HighCase => ({
        branch: "원소 세기",
        slots: [slots[k]!],
        answer: "$4$",
        steps: ["칸에 적힌 원소를 모두 세면 $4$개이다."],
        wrong: [
          [1, "한 칸의 원소만 셌다."],
          [2, "두 칸의 원소만 셌다."],
          [3, "겹치는 칸을 빼고 셌다."],
          [5, "겹치는 칸을 두 번 셌다."],
        ],
        ...(figures[k] && { figure: venn(figures[k]!) }),
      }),
      check: () => res(n(4)),
    }),
  );
const FIRST = v([
  { in: ["A"], items: ["1", "2"] },
  { in: ["A", "B"], items: ["3"] },
  { in: ["B"], items: ["4"] },
]);

describe("유형 안의 조건 또는 발문 중복 검사", () => {
  it("발문이 같아도 그림의 칸이 다르면 두 문항이 함께 선다", () => {
    const other = v([
      { in: ["A"], items: ["1"] },
      { in: ["A", "B"], items: ["2", "3"] },
      { in: ["B"], items: ["4"] },
    ]);
    expect(build([FIRST, other]).paramDomain).toMatchObject({ size: 2 });
  });
  it("그림의 내용이 같으면(집합 이름만 맞바꿈) 전처럼 멈춘다", () => {
    const swapped = v([
      { in: ["B"], items: ["1", "2"] },
      { in: ["A", "B"], items: ["3"] },
      { in: ["A"], items: ["4"] },
    ]);
    expect(() => build([FIRST, swapped])).toThrow("조건 또는 발문 중복");
    expect(() => build([FIRST, FIRST])).toThrow("조건 또는 발문 중복");
  });
  it("그림이 없는 문항은 발문만으로 견준다", () => {
    expect(() => build([null, null])).toThrow("조건 또는 발문 중복");
    expect(() => build([null, null], ["A", "A"])).toThrow(
      "조건 또는 발문 중복",
    );
  });
});

describe("발문의 자리가 같은 그림 문항의 조건값", () => {
  const SECOND = v([
    { in: ["A"], items: ["1"] },
    { in: ["A", "B"], items: ["2", "3"] },
    { in: ["B"], items: ["4"] },
  ]);
  const THIRD = v([
    { in: ["A"], items: ["1", "2", "3"] },
    { in: ["B"], items: ["4"] },
  ]);
  const params = (figures: Venn[], slots: string[]) => {
    const domain = build(figures, slots).paramDomain;
    if (domain.kind !== "finite")
      throw Error("조건이 셀 수 있는 유형이 아니다");
    return domain.enumerate() as Record<string, unknown>[];
  };

  it("자리가 겹치는 뒤 문항에만 그림 지문이 붙고, 처음 문항 · 자리가 다른 문항은 전과 같다", () => {
    const got = params([FIRST, SECOND, THIRD], ["A", "A", "A"]);
    expect(got).toHaveLength(3);
    expect(got[0]).toEqual({ form: 0, slots: ["A"] });
    expect(got[1]).toMatchObject({ form: 0, slots: ["A"] });
    expect(got[1]!.figure).toMatch(/^[a-f0-9]{16}$/);
    expect(got[2]!.figure).toMatch(/^[a-f0-9]{16}$/);
    expect(got[1]!.figure).not.toBe(got[2]!.figure);
    // 자리가 겹치지 않으면 지문이 없다 — 오늘 서는 유형과 같은 꼴
    expect(params([FIRST, SECOND], ["A", " A"])).toEqual([
      { form: 0, slots: ["A"] },
      { form: 0, slots: [" A"] },
    ]);
  });
  it("자리가 겹치고 그림의 내용도 같으면 멈춘다", () => {
    expect(() => build([FIRST, SECOND, SECOND], ["A", "A", "A"])).toThrow(
      "조건 또는 발문 중복",
    );
    expect(() => build([FIRST, FIRST], ["A", "A"])).toThrow(
      "조건 또는 발문 중복",
    );
  });
});

vi.mock("server-only", () => ({}));

describe("공용 검사(courseChecks)의 같은 발문", () => {
  const OTHER = v([
    { in: ["A"], items: ["1"] },
    { in: ["A", "B"], items: ["2", "3"] },
    { in: ["B"], items: ["4"] },
  ]);
  /** 서로 다른 유형 둘 — 발문은 글자까지 같고 그림만 고른다. */
  const overlaps = (a: Venn, b: Venn) =>
    lessonFaults(
      "공통수학2",
      LESSON,
      made([
        build([a], ["A"], "figure-dup-one"),
        build([b], ["A"], "figure-dup-two"),
      ]),
    ).faults.겹침!.filter((m) => m.includes("같은 발문"));

  it("발문이 같아도 그림의 내용이 다르면 겹침에 오르지 않는다", () => {
    expect(overlaps(FIRST, OTHER)).toEqual([]);
  });
  it("그림의 내용도 같으면(집합 이름만 맞바꾼 것 포함) 여전히 겹침에 오른다", () => {
    // «꼴이 같은 발문»(lookAt) 말고 «같은 발문»(글 열쇠) 줄을 집어 본다.
    const sameText = (list: string[]) =>
      list.some((m) => /^\S+ 같은 발문:/.test(m));
    expect(sameText(overlaps(FIRST, FIRST))).toBe(true);
    const swapped = v([
      { in: ["B"], items: ["1", "2"] },
      { in: ["A", "B"], items: ["3"] },
      { in: ["A"], items: ["4"] },
    ]);
    expect(sameText(overlaps(FIRST, swapped))).toBe(true);
  });
});
