// @vitest-environment node
/**
 * 공통수학2 의 좌표평면 그림 부품(G1 같은 축척 · G2 점선 · G4 각 · G5 직각 · G6 같은 길이 · 원).
 * 저작(`plot.ts`) → 엔진(`renderFigureSpec`) → 검산(`graph.ts`)을 실제로 지난다. 새 칸을 쓰지 않은 스펙은 그대로다.
 *
 * PNG 로 보기: HIGH_PLOT_PNG=<폴더> npx vitest run src/__tests__/unit/highPlotParts.test.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  graphFaults,
  readGraph,
  svgFaults,
  type Drawn,
} from "@/lib/examStudy/families/high/graph";
import { plot, type Plot } from "@/lib/examStudy/families/high/plot";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

type Spec = Record<string, unknown> & {
  xRange: [number, number];
  yRange: [number, number];
  width: number;
  height: number;
};
const unit = (s: Spec) => [
  (s.xRange[1] - s.xRange[0]) / (s.width - 96),
  (s.yRange[1] - s.yRange[0]) / (s.height - 96),
];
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

/** 내분점 유형의 그림: 삼각형 ABC 와 중선 AM(점선), M 은 BC 의 가운데(같은 길이 빗금) */
const triangle: Plot = {
  equal: true,
  x: [-2, 4],
  y: [5],
  dots: [
    { at: [1, 5], name: "A" },
    { at: [-2, 0], name: "B" },
    { at: [4, 0], name: "C" },
    { at: [1, 0], name: "M" },
  ],
  polygons: [
    [
      [1, 5],
      [-2, 0],
      [4, 0],
    ],
  ],
  dashed: [
    [
      [1, 5],
      [1, 0],
    ],
  ],
  right: [
    [
      [1, 0],
      [4, 0],
      [1, 5],
    ],
  ],
  ticks: [
    {
      on: [
        [-2, 0],
        [1, 0],
      ],
      count: 1,
    },
    {
      on: [
        [1, 0],
        [4, 0],
      ],
      count: 1,
    },
  ],
};
const triangleWant: Drawn = {
  x: [-2, 4],
  y: [5],
  dots: triangle.dots,
  polygons: triangle.polygons,
  dashed: triangle.dashed,
  right: triangle.right,
  ticks: triangle.ticks,
  equal: true,
};
/** 원과 접선: 중심 (1, 1), 반지름 2 · 접점 (1, 3) 에서의 접선 y = 3 · 두 반지름이 이루는 같은 각 */
const circle: Plot = {
  equal: true,
  x: [1],
  y: [3],
  circles: [{ center: [1, 1], r: 2 }],
  dots: [
    { at: [1, 1], name: "C" },
    { at: [1, 3], name: "P" },
    { at: [3, 1], name: "Q" },
  ],
  lines: [
    [
      [-1.5, 3],
      [3.5, 3],
    ],
    [
      [1, 1],
      [1, 3],
    ],
    [
      [1, 1],
      [3, 1],
    ],
  ],
  angles: [{ at: [1, 1], from: [3, 1], to: [1, 3], arcs: 2 }],
};

describe("좌표평면 그림 부품", () => {
  it("G1: equal 이면 가로 · 세로 한 칸이 같다. 없으면 지금과 같은 범위다", () => {
    const s = plot(triangle) as unknown as Spec;
    const [u, v] = unit(s);
    expect(Math.abs(u! - v!) / u!).toBeLessThan(1e-9);
    // 세로로 긴 그림: 켜지 않으면 지금처럼 가로 · 세로를 따로 늘린다.
    const tall: Plot = { x: [2], y: [9], dots: [{ at: [2, 9], name: "A" }] };
    const [p, q] = unit(plot(tall) as unknown as Spec);
    expect(Math.abs(p! - q!) / p!).toBeGreaterThan(0.5);
    const [r, t] = unit(plot({ ...tall, equal: true }) as unknown as Spec);
    expect(Math.abs(r! - t!) / r!).toBeLessThan(1e-9);
  });
  it("새 칸을 쓰지 않으면 스펙에 새 칸이 생기지 않는다", () => {
    const s = plot({
      x: [1],
      y: [2],
      dots: [{ at: [1, 2], name: "A", guide: "xy" }],
    });
    for (const k of ["circles", "rightAngles", "angleArcs"])
      expect(s).not.toHaveProperty(k);
    expect(
      (s.segments as { strokeWidth?: number }[]).every(
        (g) => g.strokeWidth === undefined,
      ),
    ).toBe(true);
  });
  it("원은 같은 축척에서만 그린다", () => {
    expect(() => plot({ ...circle, equal: undefined })).toThrow("같은 축척");
  });
  it("직각 표시의 두 반직선은 수직이어야 한다", () => {
    expect(() =>
      plot({
        ...triangle,
        right: [
          [
            [1, 0],
            [4, 0],
            [1, 5],
          ],
          [
            [-2, 0],
            [4, 0],
            [1, 5],
          ],
        ],
      }),
    ).toThrow("수직");
  });
  it("삼각형 · 점선 · 직각 · 같은 길이: 그려서 다시 읽으면 흠이 없다", async () => {
    const spec = plot(triangle);
    expect(graphFaults(spec, triangleWant)).toEqual([]);
    expect(readGraph(spec).bars).toBe(0);
    const svg = await render("triangle", spec);
    expect(svgFaults(spec, svg)).toEqual([]);
  });
  it("원 · 접선 · 같은 각: 그려서 다시 읽으면 흠이 없고 원은 정원이다", async () => {
    const spec = plot(circle);
    const want: Drawn = {
      x: [1],
      y: [3],
      circles: [{ center: [1, 1], r: 2 }],
      dots: circle.dots,
      lines: circle.lines,
      angles: circle.angles,
      equal: true,
    };
    expect(graphFaults(spec, want)).toEqual([]);
    const svg = await render("circle", spec);
    expect(svgFaults(spec, svg)).toEqual([]);
    const ellipse = /<ellipse\b[^>]*rx="([\d.]+)"[^>]*ry="([\d.]+)"/.exec(svg);
    expect(ellipse).not.toBeNull();
    expect(Math.abs(Number(ellipse![1]) - Number(ellipse![2]))).toBeLessThan(
      0.01,
    );
  });
  it("검산은 다른 원 · 빠진 빗금 · 발문에 없는 점선을 잡는다", () => {
    const spec = plot(triangle);
    expect(
      graphFaults(spec, {
        ...triangleWant,
        ticks: triangle.ticks!.slice(0, 1),
      }).join(),
    ).toMatch("같은 길이");
    expect(
      graphFaults(spec, {
        ...triangleWant,
        dashed: [
          [
            [1, 5],
            [4, 0],
          ],
        ],
      }).join(),
    ).toMatch("점선");
    // 같은 빗금인데 길이가 다르면 그림이 거짓말을 한다.
    const lie = plot({
      ...triangle,
      ticks: [
        {
          on: [
            [-2, 0],
            [1, 0],
          ],
          count: 1,
        },
        {
          on: [
            [1, 0],
            [1, 5],
          ],
          count: 1,
        },
      ],
    });
    expect(
      graphFaults(lie, {
        ...triangleWant,
        ticks: [
          {
            on: [
              [-2, 0],
              [1, 0],
            ],
            count: 1,
          },
          {
            on: [
              [1, 0],
              [1, 5],
            ],
            count: 1,
          },
        ],
      }).join(),
    ).toMatch("길이가 다릅니다");
    expect(graphFaults(spec, { ...triangleWant, right: [] }).join()).toMatch(
      "직각",
    );
    const c = plot(circle);
    expect(
      graphFaults(c, {
        circles: [{ center: [1, 1], r: 3 }],
        equal: true,
      }).join(),
    ).toMatch("원");
  });
});
