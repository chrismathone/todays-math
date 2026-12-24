// @vitest-environment node
/**
 * HC10209~10211 늘린 판 검토(2026-12-24)의 공통 결정 — «흔한 오류는 그대로 따라 하면 끝까지 이어져 정답과 다른 답이
 * 나와야 하고, 오답 설명은 적힌 대로 계산하면 그 보기가 나와야 한다. 두 가지를 늘린 문항 전체에서 시험으로 확인한다.»
 *
 * 그 계산은 유형마다 `more.audit`이 한다(객관식은 `mismatch`, 서술형은 `slips`). 여기서는
 * ① 객관식 · 서술형으로 늘린 유형마다 그 검산이 있는가, ② 실제로 고른 조건마다 검산이 흠을 찾지 않는가,
 * ③ `slips`가 오류의 끝을 바르게 가르는가를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  HIGH_EXPANSIONS,
  HIGH_LESSON_SPECS,
} from "@/lib/examStudy/families/high";
import { slips } from "@/lib/examStudy/families/high/common1/roots/xhkit";
import type { HighCase } from "@/lib/examStudy/families/high/spec";

const LESSONS = ["HC10209", "HC10210", "HC10211"];

describe("HC10209~10211 늘린 판의 오답 · 오류 검산", () => {
  it.each(LESSONS)(
    "%s: 객관식 · 서술형으로 늘린 유형마다 검산(audit)이 있다",
    (lesson) => {
      const x = HIGH_EXPANSIONS.find((e) => e.lesson === lesson)!;
      const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)!.specs;
      const missing: string[] = [];
      for (const [key, m] of Object.entries(x.more)) {
        const s = specs.find((v) => v.key === key)!;
        if (m.count && s.format !== "단답형" && !m.audit)
          missing.push(`${key}~2`);
      }
      for (const s of x.extra)
        if (s.format !== "단답형" && !s.more?.audit) missing.push(s.key);
      expect(missing).toEqual([]);
    },
  );
  // 고른 조건마다 검산이 흠을 찾지 않는지는 highExpansion.test.ts «조건마다 스스로 견준 흠이 없다»가 본다.
  it("slips: 오류의 끝이 정답과 같거나 답이 나오지 않으면 그 까닭을 말한다", () => {
    const item: HighCase = {
      branch: "",
      slots: [],
      answer: "$1$",
      steps: [["가", "나", "다", "오류 1"], "줄", ["가", "나", "다", "오류 2"]],
    };
    expect(slips(item, 1, { "오류 1": 2, "오류 2": [1, 3] })).toBe(false);
    expect(slips(item, 1, { "오류 1": 1, "오류 2": 3 })).toMatch("해도 정답");
    expect(slips(item, 1, { "오류 1": null, "오류 2": 3 })).toMatch(
      "답이 나오지 않음",
    );
    expect(slips(item, 1, { "오류 1": NaN, "오류 2": 3 })).toMatch(
      "답이 나오지 않음",
    );
    expect(slips(item, 1, { "오류 1": 2 })).toMatch("확인하지 못한 오류");
  });
});
