import { describe, expect, it } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { QUESTION_TYPE_KEYS } from "@/lib/exam-analysis/math/constants";
import {
  CURRICULUM_CONTENT_DOMAINS,
  curriculumContentDomain,
} from "@/lib/problem/metadata/curriculum";

describe("curriculumContentDomain", () => {
  it("uses the established exam-analysis domain keys", () => {
    expect(CURRICULUM_CONTENT_DOMAINS).toEqual(QUESTION_TYPE_KEYS);
  });

  it.each([
    ["초3", 34, 0, 20, 2],
    ["초4", 25, 5, 26, 6],
    ["초5", 35, 3, 15, 3],
    ["초6", 18, 11, 22, 5],
    ["중1", 10, 18, 18, 6],
    ["중2", 4, 29, 19, 4],
    ["중3", 3, 9, 7, 3],
  ] as const)(
    "classifies every seeded lesson in %s",
    (grade, number, change_relation, shape_measure, data_possibility) => {
      const counts = {
        number: 0,
        change_relation: 0,
        shape_measure: 0,
        data_possibility: 0,
      };

      for (const unit of CURRICULUM_UNITS.filter(
        (unit) => unit.grade === grade,
      )) {
        const domain = curriculumContentDomain(unit);
        if (domain === null) {
          throw new Error(
            `Missing domain for ${grade} / ${unit.chapter} / ${unit.section}`,
          );
        }
        counts[domain]++;
      }

      expect(counts).toEqual({
        number,
        change_relation,
        shape_measure,
        data_possibility,
      });
    },
  );

  it.each([
    ["초3", "1-5 길이와 시간", "1-5-1 1cm보다 작은 단위", "shape_measure"],
    ["초3", "1-5 길이와 시간", "1-5-5 시간의 덧셈", "shape_measure"],
    ["초3", "1-6 분수와 소수", "1-6-6 소수 알아보기", "number"],
    [
      "초4",
      "1-6 규칙 찾기",
      "1-6-2 도형의 배열에서 규칙 찾기",
      "change_relation",
    ],
    [
      "초4",
      "1-6 규칙 찾기",
      "1-6-5 등호(=)를 사용하여 나타내기",
      "change_relation",
    ],
    ["초4", "2-3 소수의 덧셈과 뺄셈", "2-3-3 소수 사이의 관계", "number"],
    ["초5", "2-1 수의 범위와 어림하기", "2-1-2 초과와 미만 알아보기", "number"],
    ["초6", "1-4 비와 비율", "1-4-5 백분율", "change_relation"],
    ["초6", "1-5 여러 가지 그래프", "1-5-3 원그래프", "data_possibility"],
    ["초6", "2-4 비례식과 비례배분", "2-4-5 비례배분", "change_relation"],
    ["중1", "3. 방정식", "방정식과 그 해", "change_relation"],
    [
      "중1",
      "4. 그래프와 비례",
      "반비례 관계 y=a/x의 그래프",
      "change_relation",
    ],
    ["중2", "1. 수와 식", "유리수와 소수", "number"],
    ["중2", "1. 수와 식", "순환소수", "number"],
    ["중2", "1. 수와 식", "순환소수의 분수 표현", "number"],
    ["중2", "1. 수와 식", "순환소수를 포함한 식의 계산", "number"],
    ["중2", "1. 수와 식", "지수법칙", "change_relation"],
    ["중2", "1. 수와 식", "단항식의 곱셈과 나눗셈", "change_relation"],
    ["중2", "1. 수와 식", "다항식의 덧셈과 뺄셈", "change_relation"],
    ["중2", "1. 수와 식", "다항식의 곱셈과 나눗셈", "change_relation"],
    ["중2", "3. 방정식", "연립방정식의 풀이", "change_relation"],
    [
      "중2",
      "7. 닮음의 활용",
      "평행선 사이의 선분의 길이의 비",
      "shape_measure",
    ],
  ] as const)("maps %s / %s / %s", (grade, chapter, section, domain) => {
    expect(curriculumContentDomain({ grade, chapter, section })).toBe(domain);
  });

  it.each([
    ["중2", "3. 방정식", "방정식과 그 해"],
    ["중1", "3. 방정식", "연립방정식의 풀이"],
    ["초6", "2-1 분수의 나눗셈", "1-1-2 (분수)÷(자연수) 알아보기"],
    ["초3", "길이와 시간", "1-5-5 시간의 덧셈"],
    ["초3", "1-5 길이와 시간", "1-5-5 시간의 덧셈 "],
    ["초3", "1-5 길이와 시간", "1-5-7 시간 계산하기"],
    ["중2", "1. 수와 식", "순환소수 계산"],
    ["", "", ""],
  ])(
    "returns null for unknown identity %s / %s / %s",
    (grade, chapter, section) => {
      expect(curriculumContentDomain({ grade, chapter, section })).toBeNull();
    },
  );

  it("leaves seeded grades outside 초3–중3 unmapped", () => {
    const supportedGrades = new Set([
      "초3",
      "초4",
      "초5",
      "초6",
      "중1",
      "중2",
      "중3",
    ]);
    for (const unit of CURRICULUM_UNITS) {
      if (!supportedGrades.has(unit.grade)) {
        expect(curriculumContentDomain(unit)).toBeNull();
      }
    }
  });
});
