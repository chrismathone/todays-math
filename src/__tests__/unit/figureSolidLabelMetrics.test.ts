/**
 * 엔진 13차(2026-12-19, b0045 J20706-A46) — 입체 라벨 중 TeX 표기가 든 것만 서버가 MathJax 로 잰다.
 * 평범한 «O» · «5 cm» · «$A$» 는 재지 않는다(넘기면 높이 셈이 바뀌어 예전 그림이 달라진다).
 */
import { describe, expect, it } from "vitest";
import { withLabelMetrics } from "@/lib/figure/mathjaxSubstitute";

const PRIME = "\\mathrm{O}^{\\prime}";

function sphere(label: string) {
  return {
    kind: "sphere",
    r: 5,
    center: true,
    centerLabel: label,
    centerLabelSide: "right",
    sections: [{ at: 5 }],
  };
}

type Measured = { label_metrics?: Record<string, number[]> };

describe("withLabelMetrics — 입체 라벨", () => {
  it("solidRow 의 TeX 표기 라벨을 조판 폭으로 잰다", () => {
    const measured = withLabelMetrics({
      version: "elem-1",
      kind: "solidRow",
      panels: [{ items: [sphere("O")] }, { items: [sphere(PRIME)] }],
    }) as Measured;
    expect(Object.keys(measured.label_metrics ?? {})).toEqual([PRIME]);
    const [width] = measured.label_metrics![PRIME]!;
    // 날 글자 19자가 아니라 O′ 한 자 남짓
    expect(width).toBeGreaterThan(0.9);
    expect(width).toBeLessThan(1.3);
  });

  it("TeX 표기가 없으면 요청문을 그대로 둔다", () => {
    const spec = {
      version: "elem-1",
      kind: "solidRow",
      panels: [
        { caption: "$A$", items: [sphere("O")] },
        { items: [{ kind: "cylinder", r: 2, h: 3, measures: [{ from: "top@0", to: "bottom@0", side: "right", text: "3 cm" }] }] },
      ],
    };
    expect(withLabelMetrics(spec)).toBe(spec);
  });

  it("view 를 단 한 입체도 잰다 · view 가 없으면 안 잰다", () => {
    const viewed = withLabelMetrics({
      version: "elem-1",
      kind: "sphere",
      r: 5,
      view: { center: true, centerLabel: PRIME },
    }) as Measured;
    expect(viewed.label_metrics?.[PRIME]).toHaveLength(3);
    const plain = { version: "elem-1", kind: "sphere", r: 5 };
    expect(withLabelMetrics(plain)).toBe(plain);
  });

  it("조판하지 않는 길(typeset false)에서는 재지 않는다", () => {
    const spec = {
      version: "elem-1",
      kind: "solidRow",
      panels: [{ items: [sphere(PRIME)] }],
    };
    expect(withLabelMetrics(spec, false)).toBe(spec);
  });
});
