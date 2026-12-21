import { describe, expect, it } from "vitest";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { g4Reinforce20261221Chapter15Families } from "@/lib/examStudy/families/reasoning/g4Reinforce20261221Chapter15";

describe("초4 서술형 막대그래프 저장 그림", () => {
  it("그림에 실제로 인쇄된 막대, 눈금 숫자, 항목과 기준선을 검증한다", async () => {
    const author = g4Reinforce20261221Chapter15Families.find((family) =>
      family.id.endsWith("-shared-visitors"),
    )!;
    const spec = author.cases[0].figureSpec!;
    const figure = await renderFigureSpec(spec, { strict: true });
    expect(figure.ok).toBe(true);
    if (!figure.ok) throw new Error(figure.error);
    expect(checkStudyGrid(spec, figure.svg)).toBe(true);

    const edits = [
      figure.svg.replace(
        /(<rect\b[^<>]* height=")[^"]+/,
        (_, start) => start + "1",
      ),
      figure.svg.replace('data-label="4"', 'data-label="5"'),
      figure.svg.replace(">목공</text>", ">염색</text>"),
      figure.svg.replace(/<line\b[^<>]*\/>/, ""),
    ];
    for (const changed of edits) {
      expect(changed).not.toBe(figure.svg);
      expect(checkStudyGrid(spec, changed)).toBe(false);
    }
    expect(checkStudyGrid({ ...spec, yStep: 2 }, figure.svg)).toBeNull();
  });
});
