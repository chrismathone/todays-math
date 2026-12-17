/**
 * 라벨 없는 엔진 그림의 **그림 안 반복 단위** — 쌓기나무 모서리 · 모눈 한 칸 · 전개도 면 · 무늬 한 조각.
 *
 * 리드(2026-12-17): 라벨이 없는 그림을 기본 글꼴 단위(13)로만 재면 초등 쌓기나무 E60903-A09-016 이 약 15mm,
 * 모서리 4.4mm 가 되어 개수를 세기 어렵다. 라벨이 없으면 «학생이 세거나 그리는 단위»로 잰다.
 * 하한(mm)은 `FIGURE_UNIT_FLOOR_MM`(`figurePrintSize.ts`)에 있다 — 여기는 SVG 좌표에서 단위를 **찾기만** 한다.
 *
 * 라벨 없는 엔진 SVG 는 뜻을 적은 data 속성이 없다(2026-12-17 운영 전수 3,504장 — `data-figure-tone` 뿐).
 * 그래서 기하로 찾는다:
 * - 도형 = `<rect>` 와 꼭짓점 셋 · 넷의 `<polygon>`. 꼭짓점마다 **축에 나란한 변**의 길이를 0.1 단위로 모은다.
 * - 같은 길이의 변을 가진 도형이 **넷 이상**이면 그 길이가 단위다(가장 많은 길이 · 같으면 짧은 쪽).
 * - 같은 크기 `<rect>` 가 **아홉 이상**이면 `grid`(모눈) — 단위는 그 칸의 짧은 변. 모눈 위에 옮길 도형이 있어도 모눈이 먼저다.
 *   `<polygon>` 정사각형은 모눈으로 세지 않는다 — 쌓기나무 앞면이 그 꼴이다(앞면 아홉 넘는 쌓기나무 98장이 모눈으로 잡혔었다).
 * - 축에 나란한 변이 꼭 둘인 사각형(평행사변형 면)이 **둘 이상**이면 `solid`(쌓기나무 · 정육면체 · 각기둥의 앞면 + 빗면).
 * - 나머지는 `cells`(전개도 면 · 삼각형 무늬 · 분수 띠 칸).
 * - `transform` 이 하나라도 있으면 좌표를 믿을 수 없어 `null`(라벨 없는 엔진 그림에는 0장 — 전수).
 *
 * 원 · 원뿔 · 구 · 원기둥 전개도 · 평행선 · 사각형 한 개처럼 반복이 없는 그림은 `null` — 부르는 쪽이 기본 폭을 쓴다.
 */

export type FigureUnitKind = "solid" | "grid" | "cells";

export interface SvgRepeatedUnit {
  kind: FigureUnitKind;
  /** 단위 길이(viewBox 좌표) */
  unit: number;
  /** 그 길이의 변을 가진 도형 수 */
  count: number;
}

type Point = readonly [number, number];

const AXIS_EPS = 0.05;
const MIN_REPEAT = 4;
const MIN_GRID_CELLS = 9;
const MIN_SOLID_FACES = 2;

function attr(tag: string, name: string): number {
  const m = new RegExp(`\\s${name}="([-+\\d.eE]+)"`).exec(tag);
  return m ? Number(m[1]) : Number.NaN;
}

interface Shape {
  pts: Point[];
  rect: boolean;
}

function shapesOf(svg: string): Shape[] {
  const out: Shape[] = [];
  for (const m of svg.matchAll(/<rect\b[^>]*>/g)) {
    const tag = m[0];
    const x = attr(tag, "x");
    const y = attr(tag, "y");
    const w = attr(tag, "width");
    const h = attr(tag, "height");
    if (!(w > 0 && h > 0)) continue;
    const x0 = Number.isFinite(x) ? x : 0;
    const y0 = Number.isFinite(y) ? y : 0;
    out.push({
      rect: true,
      pts: [
        [x0, y0],
        [x0 + w, y0],
        [x0 + w, y0 + h],
        [x0, y0 + h],
      ],
    });
  }
  for (const m of svg.matchAll(/<polygon\b[^>]*\spoints="([^"]+)"/g)) {
    const nums = m[1]!
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (nums.some((n) => !Number.isFinite(n))) continue;
    const pts: Point[] = [];
    for (let i = 0; i + 1 < nums.length; i += 2)
      pts.push([nums[i]!, nums[i + 1]!]);
    if (pts.length === 3 || pts.length === 4) out.push({ rect: false, pts });
  }
  return out;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

export function svgRepeatedUnit(svg: string): SvgRepeatedUnit | null {
  if (/\stransform\s*=/.test(svg)) return null;
  const shapes = shapesOf(svg);

  const edgeCount = new Map<number, number>();
  const rectCount = new Map<string, { short: number; n: number }>();
  let slanted = 0;
  for (const { pts, rect } of shapes) {
    const lengths = new Set<number>();
    let axis = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      const dx = Math.abs(a[0] - b[0]);
      const dy = Math.abs(a[1] - b[1]);
      if (dx >= AXIS_EPS && dy >= AXIS_EPS) continue;
      const len = round1(Math.max(dx, dy));
      if (len <= 0) continue;
      axis++;
      lengths.add(len);
    }
    for (const len of lengths)
      edgeCount.set(len, (edgeCount.get(len) ?? 0) + 1);
    if (pts.length !== 4) continue;
    if (rect) {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const w = round1(Math.max(...xs) - Math.min(...xs));
      const h = round1(Math.max(...ys) - Math.min(...ys));
      const key = `${w}x${h}`;
      const cur = rectCount.get(key);
      rectCount.set(key, { short: Math.min(w, h), n: (cur?.n ?? 0) + 1 });
    } else if (axis === 2) {
      slanted++;
    }
  }

  const grid = [...rectCount.values()].sort(
    (a, b) => b.n - a.n || a.short - b.short,
  )[0];
  if (grid && grid.n >= MIN_GRID_CELLS && grid.short > 0) {
    return { kind: "grid", unit: grid.short, count: grid.n };
  }
  const best = [...edgeCount].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  if (!best || best[1] < MIN_REPEAT) return null;
  return {
    kind: slanted >= MIN_SOLID_FACES ? "solid" : "cells",
    unit: best[0],
    count: best[1],
  };
}
