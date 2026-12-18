// @vitest-environment node
/**
 * 엔진 SVG 전수(`scripts/qa/scan-redraw/engine-svg-census.ts`)의 두 자 — 첫 묶음 검수(2026-12-17)가 짚은 엔진 전체 결함.
 *   ① 축선이 화살촉 끝까지 가서 선 모서리가 촉 밖으로 비어져 나옴(HGE0206-A05 · J20409-A70 의 꼴)
 *   ② 경로로 바뀌지 않은 한글 `<text>`(J10507-A64 의 자모 라벨)
 */
import { describe, expect, it } from "vitest";

import {
  arrowOvershoots,
  hangulTexts,
  markerUses,
} from "../../../scripts/qa/scan-redraw/engine-svg-census";

const svg = (body: string) =>
  `<svg viewBox="0 0 300 250" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
// 끝 (125,55) · 밑변 y=63 · 반폭 3 — 엔진 graph-1 의 촉 꼴
const HEAD = `<polygon points="125,55 122,63 128,63" fill="#111" />`;

describe("화살촉 밖으로 비어져 나온 선", () => {
  it("축선이 끝까지 가면(butt) 선 반폭만큼 나온다 · 밑변에서 멈추면 안 나온다", () => {
    const toTip = arrowOvershoots(
      svg(
        `<line x1="125" y1="132" x2="125" y2="55" stroke="#000" stroke-width="1.7" />${HEAD}`,
      ),
    );
    expect(toTip).toMatchObject({ arrows: 1, over: 1 });
    expect(toTip.worst).toBeCloseTo(0.85, 2);
    const toBase = arrowOvershoots(
      svg(
        `<line x1="125" y1="132" x2="125" y2="63" stroke="#000" stroke-width="1.7" />${HEAD}`,
      ),
    );
    expect(toBase).toMatchObject({ arrows: 1, over: 0 });
  });

  it("둥근 · 네모 모자는 그만큼 앞으로 나간 것으로 잰다", () => {
    // 끝에서 4 뒤(반폭 1.5) — butt 는 촉 안(1.5 · 0.85 − 4 · 0.375 = 0) · square 는 2.5 뒤로 당겨 0.56 나온다
    const at = (cap: string) =>
      arrowOvershoots(
        svg(
          `<line x1="125" y1="132" x2="125" y2="59" stroke="#000" stroke-width="3" stroke-linecap="${cap}" />${HEAD}`,
        ),
      );
    expect(at("butt").over).toBe(0);
    expect(at("square").over).toBe(1);
  });

  it("묶음 변환 · 경로 세모 · 경로 축선도 바깥 좌표로 잰다 · 흰 테두리(halo)는 선이 아니다", () => {
    const grouped = svg(
      `<g transform="translate(10,20)"><path d="M125 132 L125 55" stroke="#000" stroke-width="2" fill="none"/>` +
        `<path d="M125 55 L122 63 L128 63 Z" fill="#111"/></g>`,
    );
    expect(arrowOvershoots(grouped)).toMatchObject({ arrows: 1, over: 1 });
    const halo = svg(
      `<line x1="125" y1="132" x2="125" y2="55" stroke="#ffffff" stroke-width="4" />${HEAD}`,
    );
    expect(arrowOvershoots(halo)).toMatchObject({ arrows: 0, over: 0 });
  });

  it("축과 어긋난 선 · 뭉툭한 세모(칠한 삼각형 도형)는 화살이 아니다", () => {
    const side = svg(
      `<line x1="60" y1="63" x2="125" y2="55" stroke="#000" stroke-width="2" />${HEAD}`,
    );
    expect(arrowOvershoots(side).arrows).toBe(0);
    const shape = svg(
      `<polygon points="100,100 60,180 140,180" fill="#ddd" /><line x1="100" y1="180" x2="100" y2="100" stroke="#000" stroke-width="2" />`,
    );
    expect(arrowOvershoots(shape).arrows).toBe(0);
  });

  it("marker 화살은 따로 센다", () => {
    expect(
      markerUses(svg(`<path d="M0 0 L10 0" marker-end="url(#a)" />`)),
    ).toBe(1);
  });
});

describe("경로로 바뀌지 않은 한글 <text>", () => {
  it("tspan 안 자모 · 음절을 세고, 숨긴 글 · 정의 안 · 조판된 라벨(경로)은 안 센다", () => {
    const found = hangulTexts(
      svg(
        `<text x="1" y="1" font-family="Cambria Math, serif"><tspan font-style="normal">ㄱ</tspan></text>` +
          `<text x="1" y="1" font-family="Noto Sans KR">합계</text>` +
          `<text x="1" y="1">12 cm</text>` +
          `<text x="1" y="1" fill="none">숨김</text>` +
          `<defs><text>정의</text></defs>` +
          `<g data-label="ㄴ"><path d="M0 0 L1 1"/></g>`,
      ),
    );
    expect(found.texts).toEqual(["ㄱ", "합계"]);
    expect(found.jamoOnly).toBe(1);
    expect(found.fonts).toEqual(["Cambria Math, serif", "Noto Sans KR"]);
  });
});
