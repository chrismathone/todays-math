// @vitest-environment node
/**
 * 벤 그림(집합 단원). 저작(`venn.ts`) → 엔진(`renderFigureSpec`) → 검산(`graph.ts` · `venn.ts`)을 실제로 지난다.
 *
 * PNG 로 보기: HIGH_PLOT_PNG=<폴더> npx vitest run src/__tests__/unit/highVennFigure.test.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  graphFaults,
  readGraph,
  svgFaults,
} from "@/lib/examStudy/families/high/graph";
import { isMapping } from "@/lib/examStudy/families/high/mapping";
import { venn, type Venn } from "@/lib/examStudy/families/high/venn";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const render = async (name: string, spec: unknown) => {
  const made = await renderFigureSpec(spec as never, { strict: true });
  if (!made.ok) throw new Error(made.error);
  const dir = process.env.HIGH_PLOT_PNG;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    const sharp = (await import("sharp")).default;
    writeFileSync(path.join(dir, `${name}.svg`), made.svg);
    await sharp(Buffer.from(made.svg), { density: 288 })
      .png()
      .toFile(path.join(dir, `${name}.png`));
  }
  return made.svg;
};

const cases: [string, Venn][] = [
  [
    "meet",
    {
      universe: "U",
      sets: ["A", "B"],
      cells: [
        { in: ["A"], items: ["1", "3"] },
        { in: ["A", "B"], items: ["5"] },
        { in: ["B"], items: ["2", "4", "6"] },
        { in: [], items: ["7"] },
      ],
      shade: [["A"]],
    },
  ],
  [
    "apart",
    {
      universe: "U",
      sets: ["A", "B"],
      layout: "apart",
      cells: [
        { in: ["A"], items: ["a", "b"] },
        { in: ["B"], items: ["c"] },
        { in: [], items: ["d", "e"] },
      ],
      shade: [[]],
    },
  ],
  [
    "inside",
    {
      universe: "U",
      sets: ["A", "B"],
      layout: "inside",
      cells: [
        { in: ["A"], items: ["2", "6"] },
        { in: ["A", "B"], items: ["4"] },
      ],
      shade: [["A"]],
    },
  ],
  [
    "three",
    {
      universe: "U",
      sets: ["A", "B", "C"],
      cells: [
        { in: ["A", "B", "C"], items: ["1"] },
        { in: ["A"], items: ["2"] },
        { in: ["B", "C"], items: ["3"] },
      ],
      shade: [["A", "B"], ["C"]],
    },
  ],
  ["no-universe", { sets: ["A", "B"], shade: [["A", "B"]] }],
];

describe("벤 그림", () => {
  it.each(cases)(
    "%s: 그려서 다시 읽으면 칸과 빗금이 같고, 글자가 선과 겹치지 않는다",
    async (name, v) => {
      const spec = venn(v);
      expect(isMapping(spec)).toBe(false);
      expect(graphFaults(spec, { venn: v })).toEqual([]);
      expect(readGraph(spec).venn?.layout).toBe(v.layout ?? "meet");
      const svg = await render(`venn-${name}`, spec);
      expect(svgFaults(spec, svg)).toEqual([]);
    },
  );
  it("검산은 다른 칸 · 다른 빗금 · 다른 자리를 잡는다", () => {
    const [, v] = cases[0]!;
    const spec = venn(v);
    expect(
      graphFaults(spec, { venn: { ...v, shade: [["B"]] } }).join(),
    ).toMatch("빗금");
    expect(
      graphFaults(spec, {
        venn: {
          ...v,
          cells: [{ in: ["B"], items: ["1", "3"] }, ...v.cells!.slice(1)],
        },
      }).join(),
    ).toMatch("칸");
    expect(
      graphFaults(spec, { venn: { ...v, layout: "apart" } }).join(),
    ).toMatch("자리");
    expect(
      graphFaults(spec, { venn: { ...v, universe: undefined } }).join(),
    ).toMatch("전체집합");
    type Seg = { from: [number, number]; to: [number, number] };
    const segs = spec.segments as Seg[];
    const seg = segs[0]!;
    const short = {
      ...spec,
      segments: [
        ...segs,
        {
          ...seg,
          to: [seg.from[0] + 2, seg.from[1] + 2] as [number, number],
        },
      ],
    };
    expect(graphFaults(short, { venn: v }).join()).toMatch("짧은 빗금");
  });
  it("모양에 없는 칸은 멈춘다", () => {
    expect(() =>
      venn({ sets: ["A", "B"], layout: "apart", shade: [["A", "B"]] }),
    ).toThrow("없는 칸");
    expect(() =>
      venn({ sets: ["A", "B"], cells: [{ in: [], items: ["1"] }] }),
    ).toThrow("없는 칸");
  });
});
