// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { josaFaults } from "@/lib/elementary/rules";
import e6Manifest from "@/lib/examStudy/choiceStock/review-manifest-e6-20261221.json";
import { NATIVE_MC_STUDY_FAMILIES } from "@/lib/examStudy/families/multipleChoice";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { practiceJosa } from "@/lib/examStudy/practiceJosa";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

describe("연습 문항의 조사", () => {
  it("수식 뒤 조사와 틀린 낱말 조사를 고치고 나머지 글은 그대로 둔다", () => {
    expect(practiceJosa("$3$를 더하면 $24$으로, $\\dfrac{7}2$를 본다.")).toBe(
      "$3$을 더하면 $24$로, $\\dfrac{7}2$을 본다.",
    );
    expect(practiceJosa("크기 합는 전체 수의 최솟값는 종이띠의 길이은")).toBe(
      "크기 합은 전체 수의 최솟값은 종이띠의 길이는",
    );
    for (const same of ["$49$ 이상인 수", "$3$은행", "$x^2$으로 나눈다"])
      expect(practiceJosa(same)).toBe(same);
  });

  it("객관식 전 유형을 후보정하면 판정기에 걸리는 조사가 없다", () => {
    for (const family of NATIVE_MC_STUDY_FAMILIES)
      for (let i = 0; i < 24; i++) {
        const item = family.generate(20261222 + i * 97, i % 29);
        for (const text of [item.content, item.solution])
          expect(josaFaults(practiceJosa(text)), family.id).toEqual([]);
      }
  }, 60_000);

  it("연습 화면으로 나가는 문항에 후보정이 걸려 있다", async () => {
    for (const [course, id] of [
      ["초3", "mcq:초3:1-1-1:심화상"],
      ["초6", "mcq:초6:2-3-3:심화중"],
      ["초4", "mcq:초4:1-2-4:심화중"],
    ] as const) {
      const result = await generateExamStudy(
        {
          course,
          familyIds: [id],
          count: 4,
          maxPerFamily: 4,
          seed: 7,
          format: "객관식",
        },
        // 화면은 그림을 그려 넘긴다. 여기서는 글만 보므로 빈 그림으로 자리를 채운다.
        {
          prepare: async () => ({
            ok: true,
            figureSvg:
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1"/></svg>',
          }),
        },
      );
      expect(result.questions).toHaveLength(4);
      for (const q of result.questions) {
        expect(josaFaults(`${q.content}\n${q.solution}`)).toEqual([]);
        expect(q.content).not.toMatch(/합는|최솟값는/);
      }
    }
  }, 60_000);
});

describe("초6 좁은 객관식 세 유형", () => {
  const family = (id: string) =>
    NATIVE_MC_STUDY_FAMILIES.find((f) => f.id === id)!;

  it("보기 순서를 빼고도 서로 다른 문항이 열 가지를 넘는다", () => {
    for (const [id, least] of [
      ["mcq:초6:2-3-3:심화중", 12],
      ["mcq:초6:2-3-3:심화상", 12],
      ["mcq:초6:1-2-2:심화상", 24],
    ] as const) {
      const seen = new Set<string>();
      for (let i = 0; i < 300; i++)
        seen.add(
          parseProblemContent(family(id).generate(i * 97 + 1, i % 29).content)
            .question,
        );
      expect(seen.size, id).toBeGreaterThanOrEqual(least);
    }
  });

  it("검토해 은행에 실은 문항의 조건은 그대로 되살아난다", () => {
    const expected: Record<string, object> = {
      "mcq:초6:1-2-2:심화상": { n: 10, a: 7 },
      "mcq:초6:2-3-3:심화중": { b: 4, c: 5 },
      "mcq:초6:2-3-3:심화상": { b: 5, c: 7 },
    };
    const entries = e6Manifest.entries.filter((e) => e.familyKey in expected);
    expect(entries).toHaveLength(3);
    for (const e of entries)
      expect(
        family(e.familyKey).generate(e.seed, e.variant).parameters,
      ).toEqual(expected[e.familyKey]);
  });
});
