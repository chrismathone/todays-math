/**
 * 보강 2차 유형의 공통 지면 시험 — 등록부를 거치지 않고 **모듈 하나의 배열**만 본다.
 * (여럿이 동시에 모듈을 짓는 동안 남의 고치다 만 파일에 걸리지 않게.)
 */
import { describe, expect, it } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import type { Difficulty } from "@/contracts/common.contract";
import { createRng } from "@/lib/elementary/rng";
import type { Rng } from "@/lib/elementary/types";
import { tidySolution } from "@/lib/middle/solutionText";
import { resolveMiddleTier } from "@/lib/middle/tier";
import {
  assertChoiceCount,
  assertChoiceMarks,
} from "@/lib/problem/choiceCountRule";
import { assertChooseAllAnswerCount } from "@/lib/problem/chooseAllRule";
import { wrapDanClause } from "@/lib/problemText";
import { highJosaMismatches, roMismatches } from "./highPage";
import { josaFaults, pageSmells } from "./midPage";

export type GapProblem = {
  content: string;
  answer: string;
  solution: string;
  difficulty: Difficulty;
  facts: Record<string, number>;
  distractors?: readonly string[];
  figureSpec?: unknown;
};
type GapEntry = {
  key: string;
  grade: string;
  unitSection: string;
  rpmType: string;
  handler: (rng: Rng) => GapProblem;
};

/** 단위(`\mathrm{km}` 킬로미터)와 순환마디 점(`\dot{5}` 오)의 읽기는 고등 조사 자가 모른다. */
const unitless = (t: string) =>
  t.replace(/\$[^$]*(?:\\mathrm\{[a-z]+\}|\\dot\{)[^$]*\$/g, "◇");

const salt = (key: string) => {
  let h = 0;
  for (let i = 0; i < key.length; i += 1)
    h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
  return h >>> 0;
};

/** 두 엔진의 마무리(해설 다듬기 · 단계 · 보기 규칙)와 같은 검사를 거친 한 문항. */
export function makeGap(entry: GapEntry, seed: number): GapProblem {
  const p = entry.handler(createRng(seed + salt(entry.key)));
  assertChooseAllAnswerCount(p.content, p.answer, entry.key);
  assertChoiceCount(p.content, entry.key);
  assertChoiceMarks(p.content, entry.key);
  // 빈 목록은 «단답형만» — 적재기의 객관식 파생이 거절한다(fix-mid2a)
  if (p.distractors?.length) {
    const ds = p.distractors.map((d) => d.trim());
    expect(ds, entry.key).toHaveLength(4);
    for (const d of ds) expect(d, entry.key).toMatch(/^\$[^$]+\$$/);
    expect(new Set([p.answer.trim(), ...ds]).size, entry.key).toBe(5);
  }
  const content = wrapDanClause(p.content);
  return {
    ...p,
    content,
    solution: tidySolution(p.solution),
    difficulty: resolveMiddleTier(p.difficulty, content, !!p.figureSpec),
  };
}

export function describeGapPages(
  name: string,
  entries: readonly GapEntry[],
  ids: readonly string[],
  /** 유형마다 서로 다른 변형의 최소 수 — 검토가 상한을 정해 목록에서만 고르는 유형은 그 상한을 준다. */
  minVariants: Readonly<Record<string, number>> = {},
) {
  describe(`${name} — 지면`, () => {
    it("맡은 유형이 하나도 빠지지 않았다", () => {
      expect(entries.map((e) => e.rpmType).sort()).toEqual([...ids].sort());
      expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length);
    });
    it.each(entries.map((e) => [e.rpmType, e] as const))("%s", (_id, e) => {
      expect(
        CURRICULUM_UNITS.some(
          (u) => u.grade === e.grade && u.section === e.unitSection,
        ),
        `${e.grade} / ${e.unitSection}`,
      ).toBe(true);
      const contents = new Set<string>();
      // 순환소수처럼 자릿수를 일부러 길게 쓰는 수(`\cdots`)는 부동소수 찌꺼기가 아니다.
      for (let i = 0; i < 60; i += 1) {
        const seed = i * 11 + 3;
        const p = makeGap(e, seed);
        contents.add(p.content + JSON.stringify(p.figureSpec ?? ""));
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ]) {
          expect(t.replace(/\d\.\d+\\cdots/g, "")).not.toMatch(
            /undefined|NaN|Infinity|\d\.\d{6}/,
          );
          expect(
            [
              ...josaFaults(t),
              ...pageSmells(t),
              ...highJosaMismatches(unitless(t)),
              ...roMismatches(unitless(t)),
            ],
            `씨앗 ${seed}\n${t}`,
          ).toEqual([]);
        }
        expect(p.solution.split("\n").length, p.solution).toBeLessThanOrEqual(
          9,
        );
      }
      expect(contents.size, "변형이 너무 적다").toBeGreaterThanOrEqual(
        Math.min(20, minVariants[e.rpmType] ?? 20),
      );
    });
  });
}
