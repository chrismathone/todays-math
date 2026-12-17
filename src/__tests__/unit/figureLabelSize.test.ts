/**
 * 🔴 RED → 🟢 그림의 인쇄 폭을 **라벨 글자 크기**에서 정한다 (원장님 2026-12-17).
 *
 * 원장님: «도형 크기 왜 다 제각각. 일치하게 해야지. 이미 도형 내부의 문자 크기부터 다르잖아»
 * · «3번 정도 크기가 딱 맞음»(3번 = J20505-A74-001 · 교과서 그림 · 41.91mm 인쇄).
 *
 * 이 시험이 잠그는 것:
 * 1. 엔진 SVG 의 라벨 글꼴 크기를 **SVG 안에서** 읽는다(MathJax `data-fs` · `<text font-size>` · 조상 축척).
 * 2. 인쇄 폭 = viewBox 폭 × (기준 글꼴 mm ÷ 그 그림의 라벨 글꼴 단위) — 라벨이 종이에서 같은 크기.
 * 3. 라벨이 없으면 «작다»가 아니라 «모른다» — 기본 글꼴 단위로 셈하고 그 사실을 돌려준다.
 *
 * ⚠️ 기대값은 손으로 계산한 리터럴이다(제품 상수에서 만들지 않는다 — figurePrintSize.test.ts 머리말).
 */
import { describe, expect, it } from "vitest";

import {
  MATHJAX_CAP_HEIGHT_EM,
  svgLabelSize,
  transformYScale,
} from "@/lib/figure/figureLabelSize";
import {
  FIGURE_LABEL_CAP_MM,
  FIGURE_SVG_DEFAULT_LABEL_UNITS,
  figureSvgLabelWidthMm,
} from "@/lib/figurePrintSize";

const mj = (label: string, fs: number, x = 10, y = 20) =>
  `<g data-label="${label}" data-anchor="middle" data-fs="${fs.toFixed(3)}" transform="translate(${x} ${y}) scale(${(fs / 1000).toFixed(6)})"><g fill="#111" transform="scale(1,-1)"><g data-mml-node="math"><g data-mml-node="mi"><path data-c="41" d="M0 0H10"></path></g><g data-mml-node="msup" transform="translate(500,0) scale(0.707)"><path d="M0 0H5"></path></g></g></g></g>`;
const svg = (width: number, height: number, body: string) =>
  `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"><rect width="${width}" height="${height}" fill="#fff"/>${body}</svg>`;

describe("[그림 글자] 엔진 SVG 의 라벨 글꼴 크기를 읽는다", () => {
  it("MathJax 라벨은 data-fs 가 그 라벨의 크기다 — 안의 위첨자 축척은 세지 않는다", () => {
    const s = svg(
      235.531,
      140.638,
      mj("A", 16.8) + mj("B", 16.8) + mj("C", 16.8),
    );
    expect(svgLabelSize(s)).toEqual({
      emUnits: 16.8,
      count: 3,
      total: 3,
      kind: "mathjax",
    });
  });

  it("<text font-size> 는 글자가 있을 때만 센다 — 빈 자리표 <text/> 는 라벨이 아니다", () => {
    const s = svg(
      256,
      80,
      '<text x="18" y="73" font-size="11" font-family="Batang, serif" />' +
        '<text x="40" y="73" font-size="11" data-mj="가">가</text>' +
        '<text x="60" y="73" font-size="11">나</text>',
    );
    expect(svgLabelSize(s)).toEqual({
      emUnits: 11,
      count: 2,
      total: 2,
      kind: "text",
    });
  });

  it("조상 <g transform scale> 은 곱한다 — 삽화 장면이 라벨째 줄여 그린 것", () => {
    const s = svg(
      300,
      150,
      '<g transform="translate(20,47.41) scale(0.5)"><text font-size="20">가</text><text font-size="20">나</text></g>',
    );
    expect(svgLabelSize(s)?.emUnits).toBe(10);
  });

  it("글꼴 크기는 부모 <g> 에서 물려받고 style 도 읽는다", () => {
    const s = svg(
      200,
      100,
      '<g font-size="14"><text>A</text><text>B</text></g><text style="fill:#111;font-size:9px">C</text>',
    );
    expect(svgLabelSize(s)).toMatchObject({ emUnits: 14, count: 2, total: 3 });
  });

  it("크기가 여럿이면 가장 많은 라벨의 크기 · 같으면 큰 쪽", () => {
    const many = svg(
      300,
      200,
      mj("A", 16.8) + mj("1", 13) + mj("2", 13) + mj("3", 13),
    );
    expect(svgLabelSize(many)?.emUnits).toBe(13);
    const tie = svg(300, 200, mj("A", 16.8) + mj("1", 13));
    expect(svgLabelSize(tie)?.emUnits).toBe(16.8);
  });

  it("라벨이 없으면 null — «모른다»는 «작다»가 아니다", () => {
    expect(
      svgLabelSize(
        svg(100, 100, '<rect x="10" y="10" width="16" height="16"/>'),
      ),
    ).toBeNull();
  });

  it("반올림하면 0 이 되는 글꼴 크기는 세지 않는다 — 폭이 0 나누기로 Infinity 가 되지 않게(독립 검수 12-17)", () => {
    const tiny = svg(
      100,
      100,
      '<text x="10" y="20" font-size="0.0004">A</text>',
    );
    expect(svgLabelSize(tiny)).toBeNull();
    const width = figureSvgLabelWidthMm(tiny);
    expect(width?.basis).toBe("default");
    expect(Number.isFinite(width?.widthMm)).toBe(true);
  });

  it("세로 축척 — scale(a) · scale(a,b) · matrix · 회전/이동은 1", () => {
    expect(transformYScale("translate(3 4) scale(0.5)")).toBe(0.5);
    expect(transformYScale("scale(2, 0.25)")).toBe(0.25);
    expect(transformYScale("matrix(1 0 0 3 0 0)")).toBe(3);
    expect(transformYScale("rotate(30) translate(1,1)")).toBe(1);
    expect(transformYScale(null)).toBe(1);
  });
});

describe("[그림 글자] 인쇄 폭은 라벨 글자 크기에서 거꾸로 정한다", () => {
  it("기준은 3번(J20505-A74-001) 평평한 대문자 B·D 의 높이 2.46mm 다 — 옮기면 여기가 빨개진다", () => {
    expect(FIGURE_LABEL_CAP_MM).toBe(2.46);
    expect(MATHJAX_CAP_HEIGHT_EM).toBe(0.683);
  });

  it("4번(J20506-A10-031 · viewBox 235.531 · 라벨 16.8) 은 50.50mm 다 — 칸 폭 86mm 가 아니라", () => {
    // 2.46 ÷ 0.683 = 3.601757… mm(글꼴 크기) · 235.531 × 3.601757 ÷ 16.8 = 50.496…
    const s = svg(235.531, 140.638, mj("A", 16.8) + mj("B", 16.8));
    const out = figureSvgLabelWidthMm(s);
    expect(out?.basis).toBe("label");
    expect(out?.widthMm).toBeCloseTo(50.496, 2);
  });

  it("같은 라벨 크기면 viewBox 가 달라도 단위당 mm 가 같다 — 라벨 글자가 종이에서 같다", () => {
    const narrow = figureSvgLabelWidthMm(svg(120, 100, mj("A", 16.8)))!;
    const wide = figureSvgLabelWidthMm(svg(360, 100, mj("A", 16.8)))!;
    expect(narrow.widthMm / 120).toBeCloseTo(wide.widthMm / 360, 10);
    // 라벨 글자의 종이 위 대문자 높이 = 16.8 × (폭 ÷ viewBox) × 0.683 = 2.46mm
    expect(16.8 * (narrow.widthMm / 120) * 0.683).toBeCloseTo(2.46, 6);
  });

  it("라벨이 작게 그려진 그림(13 단위)은 그만큼 크게 — 글자가 같아진다", () => {
    const small = figureSvgLabelWidthMm(svg(200, 100, mj("A", 13)))!;
    // 200 × 3.601757 ÷ 13 = 55.411…
    expect(small.widthMm).toBeCloseTo(55.411, 2);
  });

  it("라벨이 없으면 기본 글꼴 단위(13 — 라벨 없는 그림의 97% 가 초등 · 초등 대표 크기)로 셈하고 그렇다고 알린다", () => {
    expect(FIGURE_SVG_DEFAULT_LABEL_UNITS).toBe(13);
    const out = figureSvgLabelWidthMm(
      svg(100, 100, '<rect width="10" height="10"/>'),
    );
    expect(out?.basis).toBe("default");
    // 100 × 3.601757 ÷ 13 = 27.706…
    expect(out?.widthMm).toBeCloseTo(27.706, 2);
  });

  it("viewBox 를 못 읽으면 null — 폭을 지어내지 않는다", () => {
    expect(
      figureSvgLabelWidthMm('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    ).toBeNull();
  });
});
