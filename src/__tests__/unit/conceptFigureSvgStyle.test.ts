import { describe, expect, it } from "vitest";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";

// graph-1 은 조판하지 않은 한글 라벨을 fill 없는 <text> 로 낸다(12-08 m1 01-04 f1 · 02-01 f1).
// SVG 의 기본 채움은 검정이라, 루트가 currentColor 를 물려주지 않으면 칠판에서 검게 남는다.
const svg = (inner: string, rootExtra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50"${rootExtra}>${inner}</svg>`;

describe("styleConceptFigureSvg — 채움이 없는 글자", () => {
  it("루트가 currentColor 를 물려주어 fill 없는 text 도 글자색을 따른다", () => {
    const out = styleConceptFigureSvg(svg('<text x="10" y="20">음수</text>'));
    const root = /^<svg\b[^>]*>/.exec(out)![0];
    expect(root).toMatch(/\sfill="currentColor"/);
    expect(out).toContain('<text x="10" y="20">음수</text>');
  });

  it("루트에 fill 이 이미 있으면 덧붙이지 않고 기존 규칙으로 바꾼다", () => {
    const out = styleConceptFigureSvg(svg("<text>가</text>", ' fill="none"'));
    const root = /^<svg\b[^>]*>/.exec(out)![0];
    expect(root.match(/\sfill=/g)).toHaveLength(1);
    expect(root).toMatch(/\sfill="none"/);
  });

  it("색이 적힌 자식은 지금처럼 바뀐다", () => {
    const out = styleConceptFigureSvg(
      svg('<path d="M0 0L10 10" stroke="#000" fill="none"/>'),
    );
    expect(out).toContain('stroke="currentColor"');
    expect(out).toContain('fill="none"');
  });
});
