// @vitest-environment node
import { mkdirSync } from "node:fs";
import path from "node:path";
import { it, expect, describe } from "vitest";
import {
  graphFaults,
  svgFaults,
  type Drawn,
} from "@/lib/examStudy/families/high/graph";
import {
  plot,
  type Curve,
  type Plot,
} from "@/lib/examStudy/families/high/plot";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
const show = async (name: string, p: Plot, wanted: Drawn) => {
  const spec = plot(p);
  expect(graphFaults(spec, wanted), name).toEqual([]);
  const made = await renderFigureSpec(
    spec as Parameters<typeof renderFigureSpec>[0],
    { strict: true },
  );
  if (!made.ok) throw Error(made.error);
  expect(svgFaults(spec, made.svg), name).toEqual([]);
  const dir = process.env.HIGH_PLOT_PNG;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    const sharp = (await import("sharp")).default;
    await sharp(Buffer.from(made.svg), { density: 288 })
      .flatten({ background: "white" })
      .png()
      .toFile(path.join(dir, name + ".png"));
  }
  return { spec, svg: made.svg };
};
describe("무리함수와 옮긴 반비례 곡선", () => {
  it.each([
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])("근호의 범위와 위아래를 확인한다 (%i,%i)", async (s, t) => {
    const on = [Math.min(2, 2 + 8 * s), Math.max(2, 2 + 8 * s)] as const;
    const curve = {
      type: "radical",
      on,
      amplitude: t,
      xScale: 2 * s,
      xShift: 2,
      yShift: 2 * t,
      name: "y=f(x)",
    } as const;
    const p: Plot = {
      equal: true,
      curves: [curve],
      dots: [
        { at: [2, 2 * t], guide: "xy" },
        { at: [2 + 2 * s, 4 * t], guide: "xy" },
      ],
      x: [2, 2 + 2 * s].filter(Boolean).sort((a, b) => a - b),
      y: [2 * t, 4 * t].sort((a, b) => a - b),
    };
    const want: Drawn = {
      equal: true,
      curves: [curve],
      dots: p.dots,
      x: p.x,
      y: p.y,
    };
    const { spec, svg } = await show(
      "root-" + (s > 0 ? "R" : "L") + (t > 0 ? "U" : "D"),
      p,
      want,
    );
    const chord = svg.replace(/ d="M [^"]+"/, (path) => {
      const pts = path.match(/-?[\d.]+ -?[\d.]+/g)!;
      return ' d="M ' + pts[0] + " L " + pts.at(-1) + '"';
    });
    expect(svgFaults(spec, chord).length).toBeGreaterThan(0);
    for (const edit of [
      { xScale: -2 * s },
      { xShift: 2 - s },
      { amplitude: -t },
      { yShift: 0 },
      { domain: [on[0] + 0.25, on[1]] },
      { domain: [0, 2] },
    ]) {
      const forged = {
        ...spec,
        curves: [{ ...(spec.curves as Curve[])[0], ...edit }],
      };
      expect(graphFaults(forged, want).length).toBeGreaterThan(0);
      expect(svgFaults(forged, svg).length).toBeGreaterThan(0);
    }
  });
  it.each([4, -4])("쌍곡선의 양쪽과 점근선을 구별한다 %i", async (k) => {
    const left = {
        type: "inverse",
        k,
        xShift: 3,
        yShift: -3,
        on: [-4, 2],
      } as const,
      right = { ...left, on: [4, 10], name: "y=g(x)" } as const;
    const p: Plot = {
      equal: true,
      x: [3],
      y: [-3],
      curves: [left, right],
      dashed: [
        [
          [3, -8],
          [3, 4],
        ],
        [
          [-4, -3],
          [10, -3],
        ],
      ],
    };
    const want: Drawn = {
      equal: true,
      x: [3],
      y: [-3],
      curves: [left, right],
      dashed: p.dashed,
    };
    const { spec, svg } = await show(
      k > 0 ? "inverse-up" : "inverse-down",
      p,
      want,
    );
    for (const edit of [
      { k: -k },
      { xShift: 1 },
      { yShift: -4 },
      { domain: [1, 4] },
    ]) {
      const forged = {
        ...spec,
        curves: [
          { ...(spec.curves as Curve[])[0], ...edit },
          (spec.curves as Curve[])[1],
        ],
      };
      expect(graphFaults(forged, want).length).toBeGreaterThan(0);
      expect(svgFaults(forged, svg).length).toBeGreaterThan(0);
    }
  });
  it("실수 범위를 벗어나거나 한 가지가 점근선을 가로지르면 거절한다", () => {
    for (const c of [
      { type: "radical", on: [0, 4], xShift: 1 },
      { type: "radical", on: [1, 4], amplitude: 0 },
      { type: "radical", on: [-4, 2], xScale: -3 },
      { type: "inverse", on: [2, 6], k: 3, xShift: 3 },
      { type: "inverse", on: [0, 2], k: 1, xShift: 2 },
    ] as const)
      expect(() => plot({ curves: [c] })).toThrow();
  });
});
