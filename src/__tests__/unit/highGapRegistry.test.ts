/** 고등 보강 유형 **전체**에 거는 지면 규칙. 값 검산은 묶음마다 `highGap*.test.ts` 에 있다. */
import { describe, expect, it } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { generateHighGapProblem, registeredHighGapTypes } from "@/lib/high/gap";
import { highJosaMismatches, roMismatches } from "../helpers/highPage";
import { josaFaults, pageSmells } from "../helpers/midPage";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 11 + 3);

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
      expect(contents.size, "변형이 너무 적다").toBeGreaterThanOrEqual(20);
    },
  );
});
