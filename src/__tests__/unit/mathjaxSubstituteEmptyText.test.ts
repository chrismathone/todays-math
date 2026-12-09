import { describe, expect, it } from "vitest";
import { substituteLabels } from "@/lib/figure/mathjaxSubstitute";
import { labelTexts } from "@/lib/figure/svgLabels";

// 표의 빈 칸은 `<text …/>`(스스로 닫는 꼴)로 줄어 온다. 옛 정규식은 그 자리에서 **다음 칸의
// `</text>` 까지** 한 덩어리로 잡아, 빈 칸 오른쪽 라벨이 조판되지 않고 엔진 글꼴로 남았다
// (초5 1-2 사다리 표 · 초4 1-1-6 f2 빈 답 줄, 2026-12-09).
const attrs =
  'fill="#111111" font-size="13" font-family="Batang, serif" font-weight="600" text-anchor="middle" dominant-baseline="middle"';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40"><text x="10" y="20" ${attrs}/><text x="40" y="20" ${attrs} data-mj="1">1</text><text x="70" y="20" ${attrs} data-mj="2">2</text></svg>`;

describe("substituteLabels — 스스로 닫는 빈 text", () => {
  it("빈 칸 옆의 라벨도 조판한다", () => {
    const out = substituteLabels(svg);
    expect(out.replaced).toBe(2);
    expect(out.svg).not.toContain(">1</text>");
  });

  it("라벨 읽기도 빈 칸을 건너뛰고 둘을 센다", () => {
    expect(labelTexts(svg)).toEqual(["1", "2"]);
  });
});
