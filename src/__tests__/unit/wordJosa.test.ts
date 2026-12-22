// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  elementaryUnits,
  generateElementaryProblem,
  supportedTiers,
} from "@/lib/elementary/generate";
import { fixJosaFaults, josaFaults } from "@/lib/elementary/rules";
import { contentDigest, examStudyFamilies } from "@/lib/examStudy";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { practiceJosa } from "@/lib/examStudy/practiceJosa";
import { generateMiddleProblem, registeredTypes } from "@/lib/middle/generate";
import { fixWordJosa } from "@/lib/problem/wordJosa";

describe("낱말 뒤 조사", () => {
  it.each([
    ["두 길이의 합는 $3$이다", "두 길이의 합은 $3$이다"],
    ["홀수인 합를 제외", "홀수인 합을 제외"],
    ["깜빡인 횟수의 합가 $7$번", "깜빡인 횟수의 합이 $7$번"],
    ["도수의 합로 잘못", "도수의 합으로 잘못"],
    ["$2900$원를 $b$원로 나타낸다", "$2900$원을 $b$원으로 나타낸다"],
    ["$1$번와 꼭 맞아도", "$1$번과 꼭 맞아도"],
    ["$5$장가 각각 가능", "$5$장이 각각 가능"],
    ["가가 직각와 둔각", "가가 직각과 둔각"],
    ["나 통가 가 통와 같아", "나 통이 가 통과 같아"],
    ["증가은 양의 부호를, 지출는", "증가는 양의 부호를, 지출은"],
    ["원주도 세 배이 된다", "원주도 세 배가 된다"],
    ["빼어 상수이 되는", "빼어 상수가 되는"],
    ["종이띠의 길이은", "종이띠의 길이는"],
  ])("%s", (before, after) => {
    expect(fixWordJosa(before)).toBe(after);
    expect(fixWordJosa(after)).toBe(after);
  });

  it("조사가 아닌 낱말은 그대로 둔다", () => {
    for (const same of [
      "사과 $3$개의 원가와 단가",
      "인원의 증가 $5$명과 두 수의 차이",
      "곧은 산책로와 경로, 통로",
      "판이 식는 데 걸린 시간",
      "첫째로 들를 수 있는 점",
      "$3$장씩, $2$배이다, 길이이다",
      "한 봉투의 순증가 $20-2$",
      "$5$명이 $3$개의 진로",
    ])
      expect(fixWordJosa(same)).toBe(same);
  });

  it("식과 띄어 쓴 조사도 고치되 «이 식»의 «이»는 두고 본다", () => {
    expect(fixJosaFaults("$x+1\\ge3$ 를 만족")).toBe("$x+1\\ge3$ 을 만족");
    expect(fixJosaFaults("$\\dfrac{2}{3}$ 이 되었다")).toBe(
      "$\\dfrac{2}{3}$ 가 되었다",
    );
    expect(fixJosaFaults("$y=4x-4$ 이 식에")).toBe("$y=4x-4$ 이 식에");
  });
});

describe("문항이 나가는 자리마다 조사가 바르다", () => {
  const clean = (text: string, label: string) => {
    expect(josaFaults(text), label).toEqual([]);
    expect(fixWordJosa(text), label).toBe(text);
  };

  it("중등 엔진 전 유형", () => {
    for (const { key } of registeredTypes())
      for (let variant = 0; variant < 12; variant++) {
        const p = generateMiddleProblem(key, 7001, variant);
        clean(`${p.content}\n${p.solution}`, key);
      }
  }, 120_000);

  it("초등 엔진 전 소단원 · 전 갈래", () => {
    for (const unit of elementaryUnits())
      for (const tier of [undefined, ...supportedTiers(unit)])
        for (let i = 0; i < 4; i++) {
          const p = generateElementaryProblem(unit, 9000 + i * 31, tier);
          clean(`${p.content}\n${p.solution}`, `${unit.section} ${tier}`);
        }
  }, 120_000);

  it("추론 서술형 — 화면 출구가 바꿀 것이 없어 그대로 등록된다", () => {
    const families = examStudyFamilies().filter(
      (f) => f.practiceGroup === "reasoning",
    );
    expect(families.length).toBeGreaterThan(4000);
    for (const family of families)
      // 변형 번호만 옮긴다 — 씨앗을 같이 옮기면 갈래(합 · 차)의 한쪽만 뽑힌다.
      for (let variant = 0; variant < 4; variant++) {
        const { content, solution, rubric } = family.generate(71, variant);
        const text = [content, solution, JSON.stringify(rubric)].join("\n");
        expect(fixWordJosa(text), family.id).toBe(text);
        expect(practiceJosa(content), family.id).toBe(content);
        expect(practiceJosa(solution), family.id).toBe(solution);
      }
  }, 240_000);

  it("«합 · 차»를 박아 쓰던 추론 세 유형이 검산을 지난다", () => {
    for (const id of [
      "access-strip-multiple",
      "high-triangular-wreath",
      "high-axial-cavity",
    ]) {
      const family = examStudyFamilies().find((f) => f.id.endsWith(id))!;
      const seen = new Set<string>();
      for (let variant = 0; variant < 6; variant++) {
        const item = family.generate(71, variant);
        expect(verifyDraft(family, item).valid).toBe(true);
        expect(contentDigest(item)).toMatch(/^[0-9a-f]{64}$/);
        for (const word of ["합은", "차는"])
          if (item.solution.includes(word)) seen.add(word);
      }
      expect([...seen].sort(), id).toEqual(["차는", "합은"]);
    }
  });
});
