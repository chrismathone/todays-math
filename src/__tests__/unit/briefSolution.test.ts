import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import table from "@/lib/examStudy/briefSolutions.json";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { sha256 } from "@/lib/examStudy/identity";
import { solutionWithoutRubric } from "@/lib/solutionSteps";

describe("은행에 싣는 짧은 풀이", () => {
  it("표의 모든 글은 지금 엔진의 그 문항에 쓰이고 채점 기준과 갈라진다", () => {
    const left = new Map(Object.entries(table));
    for (const family of REASONING_STUDY_FAMILIES) {
      if (family.paramDomain.kind !== "finite") continue;
      for (let i = 0; i < family.paramDomain.size && left.size; i++) {
        const draft = family.generate(i, 0);
        const id = `reasoning:${sha256([family.id, family.canonicalParams(draft)])}`;
        const brief = left.get(id);
        if (!brief) continue;
        expect(bankSolution(id, draft.solution), family.id).toBe(brief.text);
        expect(
          solutionWithoutRubric(
            serializeNativeSolution(brief.text, draft.rubric!),
          ).trim(),
        ).toBe(brief.text);
        left.delete(id);
      }
    }
    expect([...left.keys()]).toEqual([]);
  }, 60_000);

  it("엔진의 증명이 바뀌었거나 표에 없으면 엔진의 글을 그대로 쓴다", () => {
    const [id] = Object.keys(table);
    expect(bankSolution(id, "바뀐 증명")).toBe("바뀐 증명");
    expect(bankSolution("reasoning:없음", "증명")).toBe("증명");
  });
});
