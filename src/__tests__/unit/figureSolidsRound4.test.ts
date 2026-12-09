/**
 * 엔진 4차(2026-12-09, 초5 2-5) — 직육면체 꼭짓점 이름 · 면 칠 · 직각 표시, 전개도의 면 이름 ·
 * 고른 변 라벨 · 칸 배치가 교재 지면의 저장 단계를 지나도 맞는가.
 * 직육면체 옆면 색(#d4c09e)은 밝기 0.76 이라 «연한 채움» 문턱 아래로 떨어져 칠판 · 책에
 * 엔진의 황갈색으로 남았다 — 저장 단계가 이 색을 채움 단계로 받는지도 본다.
 */
import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";

async function styled(spec: Record<string, unknown>) {
  const result = await renderFigureSpec(
    { version: "elem-1", ...spec },
    { strict: true },
  );
  if (!result.ok) throw new Error(result.error);
  return styleConceptFigureSvg(result.svg);
}

const ENGINE_FACES = /#d4c09e|#e4d3b8|#f2e6d4|#efe7da|#111111/i;

describe("solids on the textbook page", () => {
  it("maps every face of a plain cuboid to theme fills", async () => {
    const svg = await styled({ kind: "cuboid", w: 10, d: 6, h: 3 });
    expect(svg).not.toMatch(ENGINE_FACES);
    expect(svg).toContain("var(--tb-figure-fill-3)");
  });

  it("keeps the marked cuboid's names, shaded faces and right angle", async () => {
    const svg = await styled({
      kind: "cuboid",
      w: 7,
      d: 4,
      h: 3,
      showDimensions: false,
      vertexLabels: {
        E: "ㄱ",
        F: "ㄴ",
        G: "ㄷ",
        H: "ㄹ",
        A: "ㅁ",
        B: "ㅂ",
        C: "ㅅ",
        D: "ㅇ",
      },
      shadeFaces: ["top", "bottom"],
      faceLabels: { top: "밑면", bottom: "밑면" },
      rightAngle: { edge: ["A", "B"] },
    });
    expect(svg).not.toMatch(ENGINE_FACES);
    expect(svg.match(/fill="var\(--tb-figure-fill\)"/g)).toHaveLength(2);
    for (const name of ["ㄱ", "ㅇ", "밑면"]) expect(svg).toContain(name);
    expect(svg).toContain("<polyline");
  });

  it("draws nets with face names, chosen edge labels and grid cells", async () => {
    const marked = await styled({
      kind: "netCuboid",
      w: 9,
      d: 2,
      h: 7,
      faceLabels: {
        top: "가",
        left: "나",
        front: "다",
        right: "라",
        bottom: "마",
        back: "바",
      },
      marks: [
        { face: "top", side: "left", label: "2 cm" },
        { face: "left", side: "top", label: "□ cm", place: "inside" },
      ],
    });
    expect(marked).not.toMatch(ENGINE_FACES);
    expect(marked).toContain("□ cm");
    expect(marked).not.toContain("9 cm");
    expect(marked).not.toMatch(/#333/);
    const cells = await styled({
      kind: "netCuboid",
      w: 1,
      d: 1,
      h: 1,
      cells: [
        [2, 1, "가"],
        [1, 2, "나"],
        [2, 2, "다"],
        [3, 2, "라"],
        [4, 2, "마"],
        [3, 3, "바"],
      ],
    });
    expect(cells).not.toMatch(ENGINE_FACES);
    expect(cells.match(/stroke-dasharray/g)).toHaveLength(5);
  });
});
