// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import catalog from "../../../scripts/figure/engine-catalog.json";

const decimal = {
  version: "elem-1",
  kind: "longDivision",
  dividend: "17.000",
  divisor: 22,
  quotient: "0.772",
  steps: [
    { subtract: 154, remainder: 16 },
    { subtract: 154, remainder: 6 },
    { subtract: 44, remainder: 16 },
  ],
  highlightRemainders: [0, 2],
};

function rows(svg: string) {
  const labels = svgLabels(svg);
  return [...new Set(labels.map(({ y }) => y))]
    .sort((a, b) => a - b)
    .map((y) =>
      labels
        .filter((label) => label.y === y)
        .sort((a, b) => a.x - b.x)
        .map(({ text }) => text)
        .join(""),
    );
}

describe("elem-1 longDivision", () => {
  it("생성된 엔진 카탈로그에 세로 나눗셈 계약이 실린다", () => {
    expect(catalog.elementary).toHaveProperty(
      "longDivision",
      expect.objectContaining({
        required: ["dividend", "divisor", "quotient", "steps"],
        optional: ["frame", "highlightRemainders"],
      }),
    );
  });

  it("소수 몫, 세 빼기 줄과 두 나머지 표시를 그린다", async () => {
    const result = await renderFigureSpec(decimal, { strict: true });
    if (!result.ok) throw new Error(result.error);
    expect(result.svg).toContain('viewBox="0 0 340 ');
    expect(rows(result.svg)).toEqual([
      "0.772",
      "2217.000",
      "−154",
      "160",
      "−154",
      "60",
      "−44",
      "16",
    ]);
    expect(result.svg.match(/<line\b/g)).toHaveLength(3);
    const circles = [
      ...result.svg.matchAll(
        /<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)"/g,
      ),
    ];
    expect(circles).toHaveLength(2);
    expect(circles[0]!.slice(3)).toEqual(circles[1]!.slice(3));
    const labels = svgLabels(result.svg);
    const byY = (y: number) => labels.filter((label) => label.y === y);
    for (const [, cx, cy, rx] of circles) {
      expect(
        byY(Number(cy))
          .filter(({ x }) => Math.abs(x - Number(cx)) < Number(rx))
          .map(({ text }) => text),
      ).toEqual(["1", "6"]);
    }
  });

  it("자연수 나눗셈에서는 몫의 자리와 마지막 나머지를 보인다", async () => {
    const result = await renderFigureSpec({
      version: "elem-1",
      kind: "longDivision",
      dividend: "127",
      divisor: 4,
      quotient: "31",
      steps: [
        { subtract: 12, remainder: 0 },
        { subtract: 4, remainder: 3 },
      ],
    });
    if (!result.ok) throw new Error(result.error);
    expect(rows(result.svg)).toEqual(["31", "4127", "−12", "07", "−4", "3"]);
    expect(result.svg).not.toContain("<ellipse");
  });

  it.each([
    ["잘못된 몫", { quotient: "0.773" }, /몫/],
    [
      "잘못된 빼는 수",
      { steps: [{ subtract: 153, remainder: 17 }, ...decimal.steps.slice(1)] },
      /빼는 수/,
    ],
    [
      "잘못된 나머지",
      { steps: [{ subtract: 154, remainder: 15 }, ...decimal.steps.slice(1)] },
      /나머지/,
    ],
    ["계산 줄 부족", { steps: decimal.steps.slice(0, 2) }, /단계/],
    ["표시할 나머지 없음", { highlightRemainders: [3] }, /표시/],
    ["0으로 나누기", { divisor: 0 }, /나누는 수/],
    ["소수 자릿수 불일치", { dividend: "17.00" }, /소수/],
  ] as const)("%s 입력을 거절한다", async (_name, change, message) => {
    const result = await renderFigureSpec(
      { ...decimal, ...change },
      { strict: true },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });
});
