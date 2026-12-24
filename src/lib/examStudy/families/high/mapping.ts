/**
 * 대응 그림(함수 단원 HC20301 · HC20302 · HC20304). 타원 둘(대응 · 함수) 또는 셋(합성함수)을 가로로 놓고, 원소를
 * 타원 안에 세로로 적고, 앞 집합의 원소에서 다음 집합의 원소로 화살표를 긋는다. 집합의 이름은 타원 위에 적는다.
 * 화살표가 없는 원소와 둘 이상인 원소도 그린다(함수가 아닌 대응).
 *
 * 엔진에 새 칸을 만들지 않았다. `graph-1`의 원(`circles` — 가로와 세로의 축척을 달리 주어 타원이 된다) · 화살표
 * 선분(`segments[].arrow`) · 이름표로 짓는다. 좌표축은 없다(`axes: false`).
 *
 * 화살표는 같은 열의 가장 넓은 원소 글자의 오른쪽에서 떠나 다음 열의 가장 넓은 글자의 왼쪽 앞에서 멈춘다. 그래서
 * 화살표는 두 열 사이만 지나고 어느 원소 글자도 가리지 않는다(`svgFaults`의 이름표 · 선 겹침과 `mappingSvgFaults`의
 * 화살촉 겹침이 그림에서 다시 잰다).
 *
 * `readMapping`은 인쇄되는 스펙만 읽는다(저작의 입력을 받지 않는다). 검산은 그것으로 대응을 다시 세운다.
 */
import { svgLabels } from "@/lib/figure/svgLabels";
import type { GraphSpec } from "./plot";

export type MapSet = {
  /** 집합의 이름(예: `X`). 수식으로 적힌다. */
  name: string;
  /** 위에서부터의 원소(예: `1`, `a`). 수식으로 적힌다. 여섯까지 */
  items: readonly string[];
};
export type Mapping = {
  /** 둘 또는 셋. 왼쪽부터 */
  sets: readonly MapSet[];
  /** [앞 집합의 차례 k, 그 집합의 원소 차례, 다음 집합(k+1)의 원소 차례]. 모두 0부터 */
  arrows: readonly (readonly [number, number, number])[];
};

const [PAD, SIZE, ROW, RX] = [48, 17, 28, 36];
/** 화살표 · 타원의 굵기. 같은 길이 빗금(1.2)과 다르게 둔다. */
export const MAP_STROKE = 1.3;
/** 글자의 폭 어림(px). 조판한 폭보다 조금 넓다. */
const wideOf = (text: string) =>
  [...text.replace(/[$^{}\\]/g, "")].reduce(
    (w, ch) => w + (/[A-Z]/.test(ch) ? 0.8 : /[-+]/.test(ch) ? 0.8 : 0.62),
    0,
  ) * SIZE;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

export function mapping(m: Mapping): GraphSpec {
  const k = m.sets.length;
  if (k < 2 || k > 3) throw Error("대응 그림의 집합은 둘 또는 셋이다.");
  for (const s of m.sets)
    if (!s.items.length || s.items.length > 6)
      throw Error(`집합 ${s.name}의 원소는 하나에서 여섯까지이다.`);
  if (!m.arrows.length) throw Error("대응 그림에는 화살표가 하나 이상 있다.");
  for (const [s, i, j] of m.arrows)
    if (!(
      s >= 0 &&
      s < k - 1 &&
      m.sets[s]!.items[i] !== undefined &&
      m.sets[s + 1]!.items[j] !== undefined
    ))
      throw Error(`없는 원소를 잇는 화살표이다. ${s} ${i} ${j}`);
  const n = Math.max(...m.sets.map((s) => s.items.length));
  const ry = Math.max(RX + 8, (n * ROW) / 2 + 14);
  const W = k === 2 ? 320 : 480;
  const gap = (W - 2 * PAD - 2 * RX) / (k - 1);
  const H = Math.max(200, 2 * PAD + 2 * ry + 30);
  /** 세로 축척: 데이터 한 칸이 화면 sy px(가로는 1px) — 반지름 RX 인 원이 세로 ry 의 타원이 된다 */
  const sy = ry / RX;
  const data = (u: number, v: number): [number, number] => [
    r4(u - PAD),
    r4((H - PAD - v) / sy),
  ];
  const cy = H - PAD - ry;
  const cx = m.sets.map((_, s) => PAD + RX + s * gap);
  const half = m.sets.map((s) =>
    Math.max(...s.items.map((t) => wideOf(t) / 2)),
  );
  for (const [s, h] of half.entries())
    if (h > RX - 14)
      throw Error(
        `집합 ${m.sets[s]!.name}의 원소 글자가 넓어 타원에 들지 않는다.`,
      );
  const rowY = (s: number, i: number) =>
    cy - ((m.sets[s]!.items.length - 1) / 2 - i) * ROW;
  const labels = m.sets.flatMap((set, s) => [
    {
      at: data(cx[s]!, cy - ry - 12),
      text: `$${set.name}$`,
      dx: 0,
      dy: 0,
      size: SIZE,
      anchor: "middle",
    },
    ...set.items.map((t, i) => ({
      at: data(cx[s]!, rowY(s, i)),
      text: `$${t}$`,
      dx: 0,
      dy: 6,
      size: SIZE,
      anchor: "middle",
    })),
  ]);
  return {
    version: "graph-1",
    width: W,
    height: H,
    xRange: [0, W - 2 * PAD],
    yRange: [0, r4((H - 2 * PAD) / sy)],
    axes: false,
    segments: m.arrows.map(([s, i, j], at) => {
      // 한 원소로 여럿이 들어오면 화살촉이 겹치지 않게 끝을 위아래로 조금씩 벌린다(줄 안에서).
      const into = m.arrows.filter((a) => a[0] === s && a[2] === j);
      const order = into.indexOf(m.arrows[at]!);
      const spread = (order - (into.length - 1) / 2) * 6;
      return {
        from: data(cx[s]! + half[s]! + 7, rowY(s, i)),
        to: data(cx[s + 1]! - half[s + 1]! - 10, rowY(s + 1, j) + spread),
        arrow: true,
        strokeWidth: MAP_STROKE,
      };
    }),
    circles: m.sets.map((_, s) => ({
      center: data(cx[s]!, cy),
      radius: RX,
      strokeWidth: MAP_STROKE,
    })),
    labels,
  };
}

type Pt = readonly [number, number];
type Raw = {
  version?: string;
  axes?: boolean;
  width: number;
  height: number;
  segments?: { from: Pt; to: Pt; arrow?: boolean; strokeWidth?: number }[];
  circles?: { center: Pt; radius: number }[];
  curves?: unknown[];
  polygons?: unknown[];
  points?: unknown[];
  labels: { at: Pt; text: string; dx: number; dy: number }[];
};
/** 대응 그림인가: 좌표축이 없고, 원이 둘 이상이고, 선분이 모두 화살표이다. */
export function isMapping(spec: unknown): boolean {
  const s = spec as Raw | null | undefined;
  return (
    !!s &&
    s.version === "graph-1" &&
    s.axes === false &&
    (s.circles?.length ?? 0) >= 2 &&
    !s.curves?.length &&
    !s.polygons?.length &&
    !s.points?.length &&
    (s.segments?.length ?? 0) > 0 &&
    s.segments!.every((g) => g.arrow)
  );
}
const plain = (t: string) => t.replace(/^\$|\$$/g, "");
const near = (a: number, b: number, e = 1e-3) => Math.abs(a - b) < e;

/** 그림에서 다시 세운 대응과 그 흠. 흠이 있으면 대응은 믿지 않는다. */
export function readMapping(spec: unknown): {
  mapping: Mapping;
  faults: string[];
} {
  const s = spec as Raw;
  const faults: string[] = [];
  const circles = [...(s.circles ?? [])].sort(
    (a, b) => a.center[0] - b.center[0],
  );
  const inside = (c: (typeof circles)[number], p: Pt) =>
    Math.hypot(p[0] - c.center[0], p[1] - c.center[1]) < c.radius;
  const owner = (p: Pt) => circles.findIndex((c) => inside(c, p));
  const sets = circles.map((c) => {
    const items = s.labels
      .filter((l) => inside(c, l.at))
      .sort((a, b) => b.at[1] - a.at[1]);
    const names = s.labels.filter(
      (l) => near(l.at[0], c.center[0]) && l.at[1] > c.center[1] + c.radius,
    );
    if (names.length !== 1)
      faults.push("타원 위에 집합의 이름이 하나가 아닙니다.");
    return { name: plain(names[0]?.text ?? ""), items, x: c.center[0] };
  });
  const used = new Set(sets.flatMap((t) => t.items));
  for (const l of s.labels)
    if (!used.has(l) && !sets.some((t) => `$${t.name}$` === l.text))
      faults.push(`어느 집합에도 들지 않는 글자가 있습니다. ${l.text}`);
  const arrows: [number, number, number][] = [];
  for (const g of s.segments ?? []) {
    const [a, b] = [owner(g.from), owner(g.to)];
    if (a < 0 || b !== a + 1) {
      faults.push("화살표가 이웃한 두 집합을 잇지 않습니다.");
      continue;
    }
    // 화살표의 끝은 원소의 줄에 있다(들어오는 끝은 겹치지 않게 줄 안에서 조금 벌린다). 가장 가까운 줄이고,
    // 그 거리가 줄 사이의 1/4 보다 작아야 한다.
    const row = (k: number, p: Pt) => {
      const items = sets[k]!.items;
      const ys = items.map((l) => l.at[1]);
      const pitch =
        ys.length > 1
          ? Math.min(...ys.slice(1).map((y, q) => Math.abs(ys[q]! - y)))
          : Infinity;
      const d = items.map((l) => Math.abs(l.at[1] - p[1]));
      const q = d.indexOf(Math.min(...d));
      return q >= 0 &&
        d[q]! < (k === a ? 1e-3 : pitch / 4) &&
        items[q]!.at[0] > p[0] === (k === b)
        ? q
        : -1;
    };
    const [i, j] = [row(a, g.from), row(b, g.to)];
    if (i < 0 || j < 0) faults.push("화살표의 끝이 원소의 줄에 있지 않습니다.");
    else arrows.push([a, i, j]);
  }
  arrows.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
  return {
    mapping: {
      sets: sets.map((t) => ({
        name: t.name,
        items: t.items.map((l) => plain(l.text)),
      })),
      arrows,
    },
    faults,
  };
}

/** 발문과 그림에서 다시 구한 대응과 견준다. */
export function mappingFaults(
  spec: unknown,
  want: Mapping | undefined,
): string[] {
  if (!want) return ["그림에 있어야 하는 대응을 검산하지 않았습니다."];
  const { mapping: got, faults } = readMapping(spec);
  const key = (m: Mapping) =>
    JSON.stringify([
      m.sets.map((t) => [t.name, [...t.items]]),
      [...m.arrows]
        .map((a) => [...a])
        .sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]),
    ]);
  if (key(got) !== key(want)) faults.push("대응 그림이 다릅니다.");
  return faults;
}

/** 실제 그림에서 화살촉이 원소 글자를 가리는지 본다(선과 글자의 겹침은 `svgFaults`가 본다). */
export function mappingSvgFaults(svg: string): string[] {
  const out: string[] = [];
  const heads = [
    ...svg.matchAll(/<polygon points="([^"]+)" fill="#111"\/>/g),
  ].map((m) =>
    m[1]!.split(" ").map((p) => p.split(",").map(Number) as unknown as Pt),
  );
  for (const l of svgLabels(svg)) {
    const w = l.width ?? l.text.length * l.fontSize * 0.55;
    const left =
      l.anchor === "start" ? l.x : l.anchor === "end" ? l.x - w : l.x - w / 2;
    const box = [
      left - 1,
      l.baseline - (l.ascent ?? l.fontSize * 0.7) - 1,
      left + w + 1,
      l.baseline + (l.descent ?? 0) + 1,
    ];
    for (const h of heads)
      if (
        h.some(
          ([u, v]) => u > box[0]! && u < box[2]! && v > box[1]! && v < box[3]!,
        )
      )
        out.push(`화살촉이 글자를 가립니다. ${l.text}`);
  }
  return [...new Set(out)];
}
