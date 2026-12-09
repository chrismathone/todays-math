import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  isSafeConceptFigureSvg,
  scopeConceptFigureSvg,
  styleConceptFigureSvg,
} from "@/lib/textbook/conceptFigureSvg";
import { TEXTBOOK_CONCEPT_FIGURE_CSS } from "@/lib/textbook/render/blocks/conceptFigure";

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

describe("styleConceptFigureSvg — 채움 단계", () => {
  const path = (color: string) =>
    `<path d="M0 0L10 0L10 10Z" fill="${color}"/>`;

  it("한 가지 옅은 채움의 기존 SVG 변환 바이트를 유지한다", () => {
    const source = svg(
      '<rect width="100" height="50" fill="#ffffff"/>' +
        path("#eee") +
        path("#eeeeee") +
        '<text fill="#111111" stroke="#fff">3</text>',
    );
    expect(styleConceptFigureSvg(source)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="26mm" height="13mm" fill="currentColor">' +
        path("var(--tb-figure-fill)") +
        path("var(--tb-figure-fill)") +
        '<text fill="currentColor" stroke="var(--tb-figure-halo)">3</text></svg>',
    );
  });

  it("옅은 채움이 정확히 둘이면 1단 · 3단으로 벌린다(비 그림의 두 대상)", async () => {
    // 2026-12-09 초6 1-4-1: 둘을 1단 · 2단(책 18% · 30%)에 두면 귤 · 사과가 같은 칠로 보였다.
    const boundary = [
      { seg: ["A", "B"] },
      { seg: ["B", "C"] },
      { seg: ["C", "A"] },
    ];
    const result = await renderFigureSpec(
      {
        version: 2,
        points: { A: [10, 10], B: [60, 10], C: [60, 50] },
        regions: {
          dark: { boundary, fill: "#c8c8c8" },
          light: { boundary, fill: "#f6f6f6" },
        },
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(styled).toContain(
      'fill="var(--tb-figure-fill)" stroke="none" data-region="light"',
    );
    expect(styled).toContain(
      'fill="var(--tb-figure-fill-3)" stroke="none" data-region="dark"',
    );
    expect(styled).not.toContain("--tb-figure-fill-2)");
  });

  it("엔진의 세 옅은 채움을 밝기순으로 갈라 두 지면에서 허용한다", async () => {
    const boundary = [
      { seg: ["A", "B"] },
      { seg: ["B", "C"] },
      { seg: ["C", "A"] },
    ];
    const result = await renderFigureSpec(
      {
        version: 2,
        points: { A: [10, 10], B: [60, 10], C: [60, 50] },
        regions: {
          dark: { boundary, fill: "#c8c8c8" },
          light: { boundary, fill: "#f6f6f6" },
          medium: { boundary, fill: "#ddd" },
        },
      },
      { strict: true },
    );
    if (!result.ok) throw new Error(result.error);
    const styled = styleConceptFigureSvg(result.svg);
    expect(styled).toContain(
      'fill="var(--tb-figure-fill-3)" stroke="none" data-region="dark"',
    );
    expect(styled).toContain(
      'fill="var(--tb-figure-fill)" stroke="none" data-region="light"',
    );
    expect(styled).toContain(
      'fill="var(--tb-figure-fill-2)" stroke="none" data-region="medium"',
    );
    expect(isSafeConceptFigureSvg(styled)).toBe(true);
    expect(
      isSafeConceptFigureSvg(
        styled.replace("--tb-figure-fill-3", "--tb-figure-fill-4"),
      ),
    ).toBe(false);
    for (const surface of ["book", "board"]) {
      const rule = TEXTBOOK_CONCEPT_FIGURE_CSS.match(
        new RegExp(`\\.tb-concept-figure-${surface}\\{([^}]+)\\}`),
      )![1];
      expect(rule).toContain("--tb-figure-fill-2:color-mix(");
      expect(rule).toContain("--tb-figure-fill-3:color-mix(");
    }
  });

  it("동일 색의 표기를 합치고 옅은 채움이 넷 이상이어도 세 단계 안에 둔다", () => {
    const styled = styleConceptFigureSvg(
      svg(
        path("#eee") +
          path("#EEEEEE") +
          path("#ddd") +
          path("#d0d0d0") +
          path("#ccc"),
      ),
    );
    expect(
      [...styled.matchAll(/fill="var\(--tb-figure-fill(-[23])?\)"/g)].map(
        (match) => match[1] ?? "",
      ),
    ).toEqual(["", "", "-2", "-3", "-3"]);
  });
});

// Batang 이 없는 기계(macOS)에서 lang=ko 의 serif 대체가 AppleMyungjo 로 가 한글 라벨의 글자 사이가
// 벌어졌다(초6 1-4-4 «평균으로 한 시간에 간 거리» 폭 155.9 → 163.5, 2026-12-09 리드 지적).
// 확정 글꼴 Batang 은 맨 앞 그대로 — 없을 때 나눔명조로 물러선다.
describe("styleConceptFigureSvg — 그림 글자 글꼴 대체 차례", () => {
  it("엔진의 Batang, serif 뒤에 나눔명조를 끼운다", () => {
    const out = styleConceptFigureSvg(
      svg('<text x="1" y="9" font-family="Batang, serif">가</text>'),
    );
    expect(out).toContain(
      'font-family="Batang, Nanum Myeongjo, NanumMyeongjo, serif"',
    );
  });

  it("다른 글꼴 값은 건드리지 않는다", () => {
    const out = styleConceptFigureSvg(
      svg('<text x="1" y="9" font-family="sans-serif">가</text>'),
    );
    expect(out).toContain('font-family="sans-serif"');
  });
});

// 쌓기나무 판의 겨냥도는 면마다 종이색 바탕을 깐다 — 지면 꼴 칠이 반투명(color-mix … transparent)이라
// 바탕이 없으면 뒤 쌓기나무의 면이 앞 쌓기나무 위로 비쳤다(초6 2-3, 2026-12-09).
describe("styleConceptFigureSvg — 종이색 바탕", () => {
  it("paper 바탕은 흰색 → none 이 아니라 지면 종이색(halo)이 된다", () => {
    const out = styleConceptFigureSvg(
      svg(
        '<path d="M0 0 L10 0 L10 10 Z" fill="#ffffff" stroke="none" data-figure-tone="paper"/>' +
          '<path d="M0 0 L10 0 L10 10 Z" fill="#ffffff"/>',
      ),
    );
    expect(out).toContain(
      'fill="var(--tb-figure-halo)" stroke="none" data-figure-tone="paper"',
    );
    expect(out).toMatch(/<path d="M0 0 L10 0 L10 10 Z" fill="none"\/>/);
  });

  it("paper 는 path 에만 허용한다", () => {
    expect(
      isSafeConceptFigureSvg(
        svg('<path d="M0 0 L10 0 Z" fill="#fff" data-figure-tone="paper"/>'),
      ),
    ).toBe(true);
    expect(
      isSafeConceptFigureSvg(
        svg('<text x="1" y="1" data-figure-tone="paper">가</text>'),
      ),
    ).toBe(false);
  });
});

// PNG 에셋(리드 2026-12-09) — assetScene 이 data: 그림을 <defs> 에 한 번 싣고 <use href="#…"> 로 부른다.
describe("scopeConceptFigureSvg — PNG 에셋", () => {
  const png = svg(
    '<defs><image width="10" height="7" id="asset-hand" href="data:image/png;base64,iVBORw0KGgo="/></defs><use href="#asset-hand"/>',
  );
  it("data: 그림 주소는 그대로 두고 안쪽 #참조만 자리 이름을 붙인다", () => {
    const out = scopeConceptFigureSvg(png, "p1", "그림");
    expect(out).toContain('href="data:image/png;base64,iVBORw0KGgo="');
    expect(out).toContain('id="tb-figure-p1-asset-hand"');
    expect(out).toContain('<use href="#tb-figure-p1-asset-hand"/>');
    expect(isSafeConceptFigureSvg(png)).toBe(true);
  });
  it("칠판에서는 PNG 그림의 밝기를 뒤집는다(검은 선이 칠판에 묻히지 않게)", () => {
    expect(TEXTBOOK_CONCEPT_FIGURE_CSS).toMatch(
      /\.tb-concept-figure-board use\{filter:invert\(1\) hue-rotate\(180deg\)\}/,
    );
  });
});

describe("isSafeConceptFigureSvg — PNG 에셋의 문", () => {
  const wrap = (inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">${inner}</svg>`;
  it("defs 밖의 image 는 막는다", () => {
    expect(
      isSafeConceptFigureSvg(
        wrap(
          '<image width="10" height="7" id="a" href="data:image/png;base64,iVBORw0KGgo="/>',
        ),
      ),
    ).toBe(false);
  });
  it("PNG 가 아닌 data: · 바깥 주소는 막는다", () => {
    for (const href of [
      "data:image/svg+xml;base64,PHN2Zz4=",
      "https://example.com/a.png",
      "data:image/png;base64,ab cd",
    ])
      expect(
        isSafeConceptFigureSvg(
          wrap(
            `<defs><image width="10" height="7" id="a" href="${href}"/></defs><use href="#a"/>`,
          ),
        ),
      ).toBe(false);
  });
});
