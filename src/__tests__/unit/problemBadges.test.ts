import { describe, expect, it } from "vitest";

import { highFamilyKey } from "@/lib/high/loadKey";
import {
  HIGH_ENGINE_FAMILY_PREFIX,
  problemBadges,
} from "@/lib/problem/problemBadges";
import {
  provenanceBadges,
  type ProvenanceInput,
} from "@/lib/problem/provenance";

const high: ProvenanceInput = {
  source: "manual",
  familyKey: "high:high-gap-20261222|등차수열|AL-002",
  originProblemId: null,
  figureUrls: [],
  figureSvg: null,
  content: "등차수열의 첫째항을 구하시오.",
  answer: "$3$",
  questionType: "단답형",
  problemType: "활용",
};

describe("고등 엔진 배지", () => {
  it("적재 도구가 붙이는 표지와 같은 머리를 본다", () => {
    expect(highFamilyKey("high-gap-20261222|등차수열|AL-002")).toBe(
      high.familyKey,
    );
    expect(high.familyKey!.startsWith(HIGH_ENGINE_FAMILY_PREFIX)).toBe(true);
  });

  it("고등 엔진 문항은 «고»로, 형식은 그대로 나온다", () => {
    expect(
      problemBadges({ ...high, figureSvg: "<svg/>" }).map((b) => [
        b.axis,
        b.text,
      ]),
    ).toEqual([
      ["origin", "고"],
      ["figure", "도"],
      ["format", "단"],
    ]);
  });

  it("다른 출처와 다른 엔진의 배지는 하나도 안 바꾼다", () => {
    const others: ProvenanceInput[] = [
      { ...high, familyKey: "mid:a|b|01" },
      { ...high, familyKey: "elem:a|b|연산" },
      { ...high, familyKey: "solo:1" },
      { ...high, familyKey: null },
      { ...high, source: "past_exam" },
      { ...high, source: "school_textbook" },
      { ...high, source: "transformed" },
      { ...high, source: "ai_generated" },
    ];
    for (const row of others)
      expect(problemBadges(row)).toEqual(provenanceBadges(row));
  });
});
