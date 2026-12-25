/** 고등 보강 유형 **전체**에 거는 지면 규칙. 값 검산은 묶음마다 `highGap*.test.ts` 에 있다. */
import { describe, expect, it } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { generateHighGapProblem, registeredHighGapTypes } from "@/lib/high/gap";
import { highJosaMismatches, roMismatches } from "../helpers/highPage";
import { josaFaults, pageSmells } from "../helpers/midPage";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 11 + 3);
/** 검토가 싣는 수의 상한을 정해 목록에서만 고르는 유형 — 서로 다른 변형은 그 상한까지다(2026-12-25 fix-mid1a). */
const CAPPED: Readonly<Record<string, number>> = {
  "high-gap-20261222|나머지와 인수정리(2)|H1-111": 10,
  "high-gap-20261222|이차방정식과 이차함수의 관계|H1-112": 12,
  "high-gap-20261222|이차방정식과 이차함수의 관계|H1-113": 12,
  "high-gap-20261222|이차함수의 최대·최소(2)|H1-114": 12,
  // 2026-12-26 공통수학1 여섯 단원(gap2Six*.test.ts)
  "high-gap-20261222|연립이차부등식|H1-115": 12,
  "high-gap-20261222|연립이차부등식|H1-116": 12,
  "high-gap-20261222|이차함수의 최대·최소(1)|H1-117": 12,
  "high-gap-20261222|이차함수의 최대·최소(2)|H1-118": 12,
  "high-gap-20261222|제한된 범위에서 항상 성립하는 이차부등식|H1-119": 12,
  "high-gap-20261222|삼차방정식의 근과 계수의 관계|H1-120": 12,
  "high-gap-20261222|이차방정식과 이차함수의 관계|H1-121": 12,
  "high-gap-20261222|순열|H1-122": 12,
  "high-gap-20261222|순열|H1-123": 6,
};

describe("고등 보강 유형 — 지면", () => {
  it.each(registeredHighGapTypes().map((e) => [e.rpmType, e] as const))(
    "%s",
    (_id, e) => {
      expect(
        CURRICULUM_UNITS.some(
          (u) => u.grade === e.grade && u.section === e.unitSection,
        ),
        `${e.grade} / ${e.unitSection}`,
      ).toBe(true);
      const contents = new Set<string>();
      for (const seed of SEEDS) {
        const p = generateHighGapProblem(e.key, seed);
        contents.add(p.content + JSON.stringify(p.figureSpec ?? ""));
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ]) {
          expect(t).not.toMatch(/undefined|NaN|Infinity|\d\.\d{6}/);
          expect(
            [
              ...josaFaults(t),
              ...pageSmells(t),
              ...highJosaMismatches(t),
              ...roMismatches(t),
            ],
            `씨앗 ${seed}\n${t}`,
          ).toEqual([]);
        }
        expect(p.solution.split("\n").length, p.solution).toBeLessThanOrEqual(
          9,
        );
      }
      // 상한이 있는 유형은 씨앗 60개가 목록의 0.8 이상을 고르면 된다
      const cap = CAPPED[e.key];
      expect(contents.size, "변형이 너무 적다").toBeGreaterThanOrEqual(
        cap ? Math.ceil(cap * 0.8) : 20,
      );
    },
  );
});
