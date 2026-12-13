import { describe, expect, it } from "vitest";
import { circleFamilies } from "@/lib/examStudy/families/reasoning/circle";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { typesetCircleMath } from "@/lib/examStudy/families/reasoning/circle/typeset";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { verifyDraft } from "@/lib/examStudy/evidence";

describe("중3 원주각 풀이와 인쇄용 표기", () => {
  for (const f of circleFamilies)
    it(
      f.title + "의 원문 조건, 각도, 풀이 연결, 정답, 그림을 함께 확인한다",
      () => {
        const family = createReasoningFamily(f);
        for (const [i, task] of f.cases.entries()) {
          const { corrected } = proofreadReasoningCase(f, task);
          expect(proofreadReasoningCase(f, corrected).changes).toEqual([]);
          const visible = [
            corrected.content,
            ...corrected.steps,
            corrected.answer,
            ...corrected.methods.flatMap((m) => Object.values(m)),
          ].join("\n");
          expect(visible).not.toMatch(
            /°|\\mathit|[?？]|\\angle \\mathrm\{[A-Z]+\}\$=/,
          );
          expect(
            corrected.answer.replaceAll("$", "").replaceAll("^{\\circ}", "°"),
          ).toBe(task.answer);
          expect(corrected.content.match(/\d+/g)).toEqual(
            task.content.match(/\d+/g),
          );
          expect(corrected.steps.join(" ").match(/\d+/g)).toEqual(
            task.steps.join(" ").match(/\d+/g),
          );
          expect(corrected.steps.at(-1)?.replaceAll("$", "")).toContain(
            corrected.answer.replaceAll("$", ""),
          );
          const draft = family.generate(0, i);
          if (f === circleFamilies[0]) {
            expect(visible).toContain("같은 거리에 있으므로");
            expect(visible).toContain("두 직선");
            expect(visible).toContain("실제로 존재");
            expect(visible).toContain("외각");
            expect(draft.figureSpec).toBeTruthy();
            expect(
              verifyDraft(family, { ...draft, figureSpec: null }).valid,
            ).toBe(false);
          } else {
            expect(visible).toContain("두 부등식 중 하나만");
            expect(visible).toContain("두 삼각형 중 적어도 하나");
            expect(visible).toContain("거꾸로");
            const rawAnswer = task.answer.split(", ");
            for (const v of rawAnswer)
              expect(task.steps.at(-1)).toContain(
                "=" + v.replace("°", "^\\circ"),
              );
            expect(draft.figureSpec).toBeNull();
          }
        }
      },
    );
  it("기존 수식의 범위를 유지하고 각 이름과 값, 단위가 하나의 식이 된다", () => {
    const joined = typesetCircleMath("$\\angle \\mathrm{PBC}$=($x$)");
    expect(joined).toBe("$\\angle \\mathrm{PBC}$=($x$)");
    const formula = typesetCircleMath("$\\angle \\mathrm{PBC}$=(120−x)°");
    expect(formula).toBe("$\\angle \\mathrm{PBC}=(120-x)^{\\circ}$");
    expect(typesetCircleMath(formula)).toBe(formula);
  });
});
