// @vitest-environment node
/**
 * 유형 안의 «조건 또는 발문 중복» 검사(`family.ts`, 객관식 · 단답형)도 그림이 있으면 그림의 내용(`figureKey`)을 본다
 * (총괄 2026-12-24 — HC20301 담당이 대응 그림 유형에서 막혔다). 발문이 같아도 그림이 다르면 다른 문항이고, 그림의
 * 내용이 같으면(집합 이름 맞바꿈 포함) 전처럼 멈춘다. 그림이 없는 문항은 발문만으로 견준다.
 */
import { describe, expect, it } from "vitest";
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
const build = (figures: (Venn | null)[]) =>
  createHighItemFamily(
    LESSON,
    spec<[number]>({
      key: "figure-duplicate-test",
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
        slots: [SLOTS[k]!],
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
  });
});
