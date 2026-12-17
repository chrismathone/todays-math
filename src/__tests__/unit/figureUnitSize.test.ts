/**
 * 라벨 없는 엔진 그림의 크기 — «그림 안 반복 단위»(리드 2026-12-17: 쌓기나무 E60903-A09-016 이 기본값 13 으로
 * 약 15mm · 모서리 4.4mm 가 되어 개수를 세기 어려웠다). 단위가 읽히는 하한을 두고, 단위를 못 찾는 그림만 기본 폭.
 */
import { describe, expect, it } from "vitest";

import { svgRepeatedUnit } from "@/lib/figure/figureUnitSize";
import {
  FIGURE_LABEL_EM_MM,
  FIGURE_SVG_DEFAULT_LABEL_UNITS,
  FIGURE_UNIT_FLOOR_MM,
  figureSvgLabelWidthMm,
} from "@/lib/figurePrintSize";

const svg = (w: number, h: number, body: string) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const rect = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#111" />`;
const poly = (pts: number[][]) =>
  `<polygon points="${pts.map((p) => p.join(",")).join(" ")}" fill="#f2e6d4" stroke="#111" />`;

/** 쌓기나무 한 개 — 앞면 정사각형 · 윗면 · 옆면 평행사변형(엔진 E609xx 꼴, 모서리 16 · 깊이 5.66) */
function cube(x: number, y: number, e = 16, d = 5.66) {
  return (
    poly([
      [x, y],
      [x + e, y],
      [x + e, y + e],
      [x, y + e],
    ]) +
    poly([
      [x, y],
      [x + e, y],
      [x + e + d, y - d],
      [x + d, y - d],
    ]) +
    poly([
      [x + e, y + e],
      [x + e + d, y + e - d],
      [x + e + d, y - d],
      [x + e, y],
    ])
  );
}
// E60903-A09-016 처럼 viewBox 68.97 · 모서리 16
const CUBES = svg(
  68.97,
  68.97,
  cube(10, 42) + cube(26, 42) + cube(42, 42) + cube(26, 26),
);
// 모눈 5 × 5 · 한 칸 16(E50903 꼴)
const GRID = svg(
  100,
  100,
  Array.from({ length: 25 }, (_, i) =>
    rect(10 + (i % 5) * 16, 10 + Math.floor(i / 5) * 16, 16, 16),
  ).join(""),
);
// 정육면체 전개도 — 정사각형 여섯 · 한 변 38(E51105 꼴)
const NET = svg(
  162,
  200,
  [
    [70, 16],
    [32, 54],
    [70, 54],
    [108, 54],
    [70, 92],
    [70, 130],
  ]
    .map(([x, y]) => rect(x!, y!, 38, 38))
    .join(""),
);
// 삼각형 무늬 여덟 · 밑변 32(E50801 꼴)
const PATTERN = svg(
  272,
  62,
  Array.from({ length: 8 }, (_, i) =>
    i % 2 === 0
      ? poly([
          [8 + 32 * i, 54],
          [24 + 32 * i, 8],
          [40 + 32 * i, 54],
        ])
      : poly([
          [8 + 32 * i, 8],
          [24 + 32 * i, 54],
          [40 + 32 * i, 8],
        ]),
  ).join(""),
);
const LABEL = `<g data-label="A" data-fs="16.800" transform="translate(10 10) scale(0.016800)"><path d="M0 0H600V683H0Z"/></g>`;

describe("[그림 크기] 그림 안 반복 단위 — svgRepeatedUnit", () => {
  it("쌓기나무: 평행사변형 면이 둘 이상이면 «solid» · 단위는 모서리", () => {
    expect(svgRepeatedUnit(CUBES)).toMatchObject({ kind: "solid", unit: 16 });
  });
  it("쌓기나무 앞면(정사각형 polygon)이 아홉을 넘어도 모눈이 아니다 — 모눈은 <rect> 칸으로만 센다", () => {
    const many = svg(
      200,
      100,
      Array.from({ length: 12 }, (_, i) =>
        cube(10 + (i % 6) * 16, 40 + Math.floor(i / 6) * 16),
      ).join(""),
    );
    expect(svgRepeatedUnit(many)).toMatchObject({ kind: "solid", unit: 16 });
  });
  it("모눈: 같은 칸이 아홉 이상이면 «grid» · 단위는 한 칸", () => {
    expect(svgRepeatedUnit(GRID)).toMatchObject({ kind: "grid", unit: 16 });
  });
  it("모눈 위 옮길 도형(사다리꼴)이 평행사변형 꼴이어도 모눈이 먼저다", () => {
    const moved = GRID.replace(
      "</svg>",
      poly([
        [20, 20],
        [60, 20],
        [70, 40],
        [10, 40],
      ]) +
        poly([
          [30, 50],
          [70, 50],
          [80, 70],
          [20, 70],
        ]) +
        "</svg>",
    );
    expect(svgRepeatedUnit(moved)).toMatchObject({ kind: "grid", unit: 16 });
  });
  it("전개도 면 · 무늬: 같은 모서리가 넷 이상이면 «cells»", () => {
    expect(svgRepeatedUnit(NET)).toMatchObject({ kind: "cells", unit: 38 });
    expect(svgRepeatedUnit(PATTERN)).toMatchObject({ kind: "cells", unit: 32 });
  });
  it("반복이 없으면(사각형 하나 · 셋뿐) null", () => {
    expect(svgRepeatedUnit(svg(100, 100, rect(10, 10, 60, 80)))).toBeNull();
    expect(
      svgRepeatedUnit(
        svg(
          100,
          100,
          rect(0, 0, 10, 10) + rect(10, 0, 10, 10) + rect(20, 0, 10, 10),
        ),
      ),
    ).toBeNull();
  });
  it("transform 이 있으면 좌표를 믿지 않는다 — null", () => {
    expect(
      svgRepeatedUnit(
        GRID.replace("<rect", '<g transform="scale(2)"><rect').replace(
          "</svg>",
          "</g></svg>",
        ),
      ),
    ).toBeNull();
  });
});

describe("[그림 크기] 라벨 없는 그림 — 단위 하한 · 못 찾으면 기본 폭", () => {
  it("하한은 입체(쌓기나무) 모서리 6 · 모눈 한 칸 5 · 칸 · 면 · 무늬 5mm", () => {
    expect(FIGURE_UNIT_FLOOR_MM).toEqual({ solid: 6, grid: 5, cells: 5 });
  });

  it("쌓기나무(E60903 꼴)는 모서리가 6mm 가 되게 — 기본값 13 이면 4.4mm 라 하한이 이긴다", () => {
    const def = (68.97 * FIGURE_LABEL_EM_MM) / FIGURE_SVG_DEFAULT_LABEL_UNITS;
    expect((def * 16) / 68.97).toBeCloseTo(4.43, 2);
    const w = figureSvgLabelWidthMm(CUBES)!;
    expect(w.basis).toBe("unit");
    expect(w.widthMm).toBeCloseTo((68.97 * 6) / 16, 6);
    expect(w.unit).toMatchObject({ kind: "solid", unit: 16 });
  });

  it("모눈(한 칸 16 · viewBox 100)은 한 칸 5mm", () => {
    const w = figureSvgLabelWidthMm(GRID)!;
    expect(w.basis).toBe("unit");
    expect(w.widthMm).toBeCloseTo((100 * 5) / 16, 6);
  });

  it("하한보다 기본 폭이 크면 기본 폭 그대로 — 전개도 면은 이미 10.5mm", () => {
    const w = figureSvgLabelWidthMm(NET)!;
    expect(w.basis).toBe("default");
    expect(w.widthMm).toBeCloseTo(
      (162 * FIGURE_LABEL_EM_MM) / FIGURE_SVG_DEFAULT_LABEL_UNITS,
      6,
    );
  });

  it("라벨이 있으면 라벨 규칙 — 반복 단위를 안 본다", () => {
    const labeled = GRID.replace("</svg>", `${LABEL}</svg>`);
    const w = figureSvgLabelWidthMm(labeled)!;
    expect(w.basis).toBe("label");
    expect(w.widthMm).toBeCloseTo((100 * FIGURE_LABEL_EM_MM) / 16.8, 6);
  });
});
