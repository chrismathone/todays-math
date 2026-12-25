/**
 * 중등 보강 4차 서술형 — 문제은행 보관 준비(생성 → 검산 → 그림 검사)를 실제로 지나는가.
 * 각의 크기는 그림의 `labels` 가 아니라 `angles` 에 적힌다. 그 글자도 «있어야 하는 표기»로 센다.
 */
import { describe, expect, it } from "vitest";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { reasoningChecksFor } from "@/lib/examStudy/adoptReasoningCore";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const ARCS = "reasoning-m3-gap4-incenter-bisector-arcs";

async function made(edit: (svg: string) => string) {
  const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
  const families = REASONING_STUDY_FAMILIES.filter((f) => f.id === ARCS);
  const current = await generateExamStudy(
    { course: "중3", familyIds: [ARCS], seed: 0, count: 1, format: "서술형" },
    {
      families,
      prepare: async (draft) => {
        const drawn = await renderFigureSpec(draft.figureSpec!, {
          strict: true,
        });
        if (!drawn.ok) return { ok: false as const, reason: drawn.error };
        // 각의 크기를 묻는 사례에는 각 표시가 없다 — 그 사례는 지나간다.
        return drawn.svg.includes("°")
          ? { ok: true as const, figureSvg: edit(drawn.svg) }
          : { ok: false as const, reason: "각 표시가 없는 사례" };
      },
    },
  );
  if (current.status !== "complete") throw new Error("문항을 만들지 못했다");
  const request = reasoningAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((q) => q.id),
  });
  return () =>
    reasoningChecksFor(families).prepareReasoningAdoption(request, current);
}

describe("각의 크기를 적은 그림의 보관", () => {
  it("각 표시까지 갖춘 그림은 보관할 수 있다", async () => {
    const [row] = (await made((svg) => svg))();
    expect(row.figureSvg).toContain("°");
  }, 30_000);

  it("각 표시가 다른 글자로 바뀌면 거절한다", async () => {
    const adopt = await made((svg) => {
      const changed = svg.replace(/\d+°/g, "7°");
      expect(changed).not.toBe(svg);
      return changed;
    });
    expect(adopt).toThrow("그림의 표기가 빠졌습니다.");
  }, 30_000);
});
