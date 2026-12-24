// @vitest-environment node
/**
 * 대응 그림(함수 단원). 저작(`mapping.ts`) → 엔진(`renderFigureSpec`) → 검산(`graph.ts` · `mapping.ts`)을 실제로 지난다.
 *
 * PNG 로 보기: HIGH_PLOT_PNG=<폴더> npx vitest run src/__tests__/unit/highMappingFigure.test.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  graphFaults,
  readGraph,
  svgFaults,
} from "@/lib/examStudy/families/high/graph";
import {
  mapping,
  mappingSvgFaults,
  readMapping,
  type Mapping,
} from "@/lib/examStudy/families/high/mapping";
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

/** 함수: X 의 원소마다 화살표가 하나. 공역의 원소 d 는 화살표를 받지 않는다. */
const fn: Mapping = {
  sets: [
    { name: "X", items: ["1", "2", "3"] },
    { name: "Y", items: ["a", "b", "c", "d"] },
  ],
  arrows: [
    [0, 0, 1],
    [0, 1, 0],
    [0, 2, 1],
  ],
};
/** 함수가 아닌 대응: 원소 1 에서 화살표 둘, 원소 3 에서 없음 */
const notFn: Mapping = {
  sets: [
    { name: "X", items: ["1", "2", "3"] },
    { name: "Y", items: ["4", "5", "6"] },
  ],
  arrows: [
    [0, 0, 0],
    [0, 0, 2],
    [0, 1, 1],
  ],
};
/** 합성함수: X → Y → Z, 원소 여섯까지 */
const composite: Mapping = {
  sets: [
    { name: "X", items: ["1", "2", "3", "4"] },
    { name: "Y", items: ["a", "b", "c", "d", "e", "k"] },
    { name: "Z", items: ["5", "6", "7"] },
  ],
  arrows: [
    [0, 0, 5],
    [0, 1, 0],
    [0, 2, 3],
    [0, 3, 3],
    [1, 0, 2],
    [1, 1, 0],
    [1, 2, 1],
    [1, 3, 0],
    [1, 4, 2],
    [1, 5, 1],
  ],
};

describe("대응 그림", () => {
  it.each([
    ["function", fn],
    ["not-function", notFn],
    ["composite", composite],
  ] as const)(
    "%s: 그려서 다시 읽으면 대응이 같고, 화살표가 글자를 가리지 않는다",
    async (name, m) => {
      const spec = mapping(m);
      expect(readMapping(spec).faults).toEqual([]);
      expect(graphFaults(spec, { mapping: m })).toEqual([]);
      expect(readGraph(spec).mapping).toEqual({
        sets: m.sets,
        arrows: [...m.arrows].sort(
          (p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2],
        ),
      });
      const svg = await render(`mapping-${name}`, spec);
      expect(svgFaults(spec, svg)).toEqual([]);
      expect(mappingSvgFaults(svg)).toEqual([]);
    },
  );
  it("검산은 다른 대응 · 빠진 화살표를 잡는다", () => {
    const spec = mapping(fn);
    expect(
      graphFaults(spec, {
        mapping: { ...fn, arrows: fn.arrows.slice(1) },
      }).join(),
    ).toMatch("대응");
    expect(
      graphFaults(spec, {
        mapping: { ...fn, arrows: [[0, 0, 2], ...fn.arrows.slice(1)] },
      }).join(),
    ).toMatch("대응");
  });
  it("없는 원소를 잇거나 원소가 일곱이면 멈춘다", () => {
    expect(() => mapping({ ...fn, arrows: [[0, 3, 0]] })).toThrow("없는 원소");
    expect(() =>
      mapping({
        ...fn,
        sets: [
          { name: "X", items: ["1", "2", "3", "4", "5", "6", "7"] },
          fn.sets[1]!,
        ],
      }),
    ).toThrow("여섯");
  });
});
