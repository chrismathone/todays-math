/**
 * 벤 그림(공통수학2 집합 단원 — HC20201 이후). 전체집합 네모(이름 U · 없을 수도 있다) 안에 원 둘 또는 셋, 원마다
 * 집합의 이름, 칸마다 수나 원소(비워도 된다), 고른 칸의 빗금.
 *
 * 두 원의 자리는 셋이다: 만남(`meet`) · 서로 만나지 않음(`apart`) · 둘째 원이 첫째 원 안에 듦(`inside` — 부분집합).
 * 원이 셋이면 셋이 모두 만난다. 칸은 «어느 집합에 드는가»의 조합으로 적는다: `["A"]`는 A 에만, `["A", "B"]`는
 * A 와 B 에 모두(셋이면 C 에는 들지 않음), `[]`는 어느 것에도 들지 않음(전체집합이 있을 때만).
 *
 * 엔진에 새 칸을 만들지 않았다. `graph-1`의 원 · 다각형(네모) · 이름표 · 선분으로 짓는다. 빗금은 칸 안에서만 긋는
 * 가는 선분이다(G6 의 빗금처럼 짧은 선분으로 — 원으로 둘러싸인 칸은 다각형 빗금이 못 잘라 낸다). 빗금은 칸 안의
 * 글자 자리를 비워 두고 긋는다(글자를 가리지 않는다).
 *
 * `readVenn`은 인쇄되는 스펙만 읽는다: 원과 네모, 글자의 자리에서 칸을 거꾸로 읽고, 빗금 선분의 가운데가 든 칸을
 * 빗금 친 칸으로 읽는다.
 */
import type { GraphSpec } from "./plot";

export type VennCell = {
  /** 이 칸이 드는 집합의 이름들. 빈 목록은 어느 집합에도 들지 않는 칸 */
  in: readonly string[];
  /** 칸에 적는 수나 원소(세로로 적는다). 비우면 적지 않는다 */
  items: readonly string[];
};
export type Venn = {
  /** 전체집합의 이름(보통 U). 없으면 네모를 그리지 않는다 */
  universe?: string;
  /** 집합의 이름. 둘 또는 셋 */
  sets: readonly string[];
  /** 두 원의 자리. 셋이면 늘 `meet` */
  layout?: "meet" | "apart" | "inside";
  cells?: readonly VennCell[];
  /** 빗금 칠 칸 */
  shade?: readonly (readonly string[])[];
};

/** 빗금의 굵기. 같은 길이 표시(1.2) · 대응 그림(1.3)과 다르게 둔다. 검산은 이 굵기로 빗금을 가른다. */
export const HATCH_WIDTH = 0.9;
const STROKE = 1.3;
const [W, H, PAD, SIZE] = [360, 260, 48, 17];
const [AW, AH] = [W - 2 * PAD, H - 2 * PAD];
/** 빗금 사이(px). 화면 한 칸이 데이터 한 칸이다. */
const GAP = 7;
const MAX_SEGMENTS = 100;
type Pt = readonly [number, number];
type Circle = { center: Pt; r: number };
const r2 = (v: number) => Math.round(v * 100) / 100;
const wideOf = (text: string) =>
  [...text.replace(/[$^{}\\]/g, "")].reduce(
    (w, ch) => w + (/[A-Z]/.test(ch) ? 0.8 : /[-+]/.test(ch) ? 0.8 : 0.62),
    0,
  ) * SIZE;
/** 이름표 상자(데이터 좌표, y 위로): 글자의 가운데 (x, y) — 기준선은 6px 아래 */
type Box = readonly [x0: number, y0: number, x1: number, y1: number];
const boxOf = (x: number, y: number, text: string, pad = 0): Box => {
  const w = wideOf(text) / 2 + pad;
  return [x - w, y - 7 - pad, x + w, y + 8 + pad];
};
const hit = (a: Box, b: Box) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const inBox = ([x, y]: Pt, b: Box) =>
  x > b[0] && x < b[2] && y > b[1] && y < b[3];

function circlesOf(v: Venn): Circle[] {
  const [mx, my] = [AW / 2, AH / 2];
  if (v.sets.length === 3)
    return [
      { center: [mx - 26, my + 18], r: 46 },
      { center: [mx + 26, my + 18], r: 46 },
      { center: [mx, my - 26], r: 46 },
    ];
  switch (v.layout ?? "meet") {
    case "meet":
      return [
        { center: [mx - 32, my], r: 50 },
        { center: [mx + 32, my], r: 50 },
      ];
    case "apart":
      return [
        { center: [mx - 56, my], r: 44 },
        { center: [mx + 56, my], r: 44 },
      ];
    case "inside":
      return [
        { center: [mx - 8, my], r: 68 },
        { center: [mx + 18, my - 8], r: 30 },
      ];
  }
}
const keyOf = (names: readonly string[]) => [...names].sort().join(",");
/** 점이 든 칸의 열쇠. 전체집합 밖이면 null */
const cellAt = (
  p: Pt,
  cs: readonly Circle[],
  names: readonly string[],
  universe: boolean,
) => {
  if (universe && !(p[0] > 0 && p[0] < AW && p[1] > 0 && p[1] < AH))
    return null;
  const own = names.filter(
    (_, i) =>
      Math.hypot(p[0] - cs[i]!.center[0], p[1] - cs[i]!.center[1]) < cs[i]!.r,
  );
  return !universe && !own.length ? null : keyOf(own);
};
/** 선(원 · 네모)까지의 거리 */
const clearance = (p: Pt, cs: readonly Circle[], universe: boolean) =>
  Math.min(
    ...cs.map((c) =>
      Math.abs(Math.hypot(p[0] - c.center[0], p[1] - c.center[1]) - c.r),
    ),
    ...(universe ? [p[0], AW - p[0], p[1], AH - p[1]] : []),
  );

export function venn(v: Venn): GraphSpec {
  const k = v.sets.length;
  if (k < 2 || k > 3) throw Error("벤 그림의 원은 둘 또는 셋이다.");
  if (
    new Set(v.sets).size !== k ||
    v.sets.some((s) => !/^[A-Z]$/.test(s)) ||
    (v.universe && !/^[A-Z]$/.test(v.universe))
  )
    throw Error("집합의 이름은 서로 다른 대문자 하나이다.");
  if (k === 3 && v.layout && v.layout !== "meet")
    throw Error("원이 셋이면 셋이 모두 만난다.");
  const cs = circlesOf(v);
  const universe = !!v.universe;
  // 그릴 수 있는 칸(모양에 따라 비는 칸이 있다 — 서로 만나지 않으면 A∩B 가 없다)
  const cellsDrawn = new Set<string>();
  for (let x = 1; x < AW; x += 2)
    for (let y = 1; y < AH; y += 2) {
      const c = cellAt([x, y], cs, v.sets, universe);
      if (c !== null) cellsDrawn.add(c);
    }
  for (const c of [...(v.cells ?? []).map((c) => c.in), ...(v.shade ?? [])]) {
    if (c.some((n) => !v.sets.includes(n)))
      throw Error(`없는 집합의 칸이다. ${c.join(",")}`);
    if (!cellsDrawn.has(keyOf(c)))
      throw Error(
        `이 모양에는 없는 칸이다. «${c.join(",") || "어느 것에도 들지 않음"}»`,
      );
  }
  /* 이름: 원 바깥, 다른 원 · 네모와 떨어진 자리 */
  const ink: Pt[] = [
    ...cs.flatMap((c) =>
      Array.from({ length: 180 }, (_, i): Pt => [
        c.center[0] + c.r * Math.cos((i * Math.PI) / 90),
        c.center[1] + c.r * Math.sin((i * Math.PI) / 90),
      ]),
    ),
    ...(universe
      ? Array.from({ length: 200 }, (_, i): Pt[] => {
          const t = i / 199;
          return [
            [t * AW, 0],
            [t * AW, AH],
            [0, t * AH],
            [AW, t * AH],
          ];
        }).flat()
      : []),
  ];
  const boxes: Box[] = [];
  const labels: Record<string, unknown>[] = [];
  const free = (b: Box) =>
    !ink.some((p) => inBox(p, b)) &&
    !boxes.some((o) => hit(o, b)) &&
    b[0] > -PAD + 2 &&
    b[2] < AW + PAD - 2 &&
    b[1] > -PAD + 2 &&
    b[3] < AH + PAD - 2;
  const put = (x: number, y: number, text: string) => {
    boxes.push(boxOf(x, y, text, 2));
    labels.push({
      at: [r2(x), r2(y)],
      text: `$${text}$`,
      dx: 0,
      dy: 6,
      size: SIZE,
      anchor: "middle",
    });
  };
  if (universe) {
    const at: Pt = [12, AH - 13];
    if (!free(boxOf(at[0], at[1], v.universe!)))
      throw Error("전체집합의 이름을 놓을 자리가 없다.");
    put(at[0], at[1], v.universe!);
  }
  const [mx, my] = [AW / 2, AH / 2];
  cs.forEach((c, i) => {
    // 그림의 가운데에서 바깥쪽부터 돌며 찾는다. 안에 든 원(부분집합)은 제 원의 위쪽 안에 적는다.
    const away = Math.atan2(
      c.center[1] - my,
      c.center[0] - mx || (i === 0 ? -1 : 1),
    );
    const base = v.layout === "inside" && i === 1 ? Math.PI / 2 : away;
    const tries = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4].map(
      (d) => base + d,
    );
    for (const t of tries) {
      const [x, y] = [
        c.center[0] + (c.r + 12) * Math.cos(t),
        c.center[1] + (c.r + 12) * Math.sin(t),
      ];
      const b = boxOf(x, y, v.sets[i]!, 1);
      const owner = cs.filter(
        (o) => Math.hypot(x - o.center[0], y - o.center[1]) < o.r,
      ).length;
      // 이름은 제 원 밖에 있고, 안에 든 원의 이름이 아니면 다른 원 안에도 들지 않는다.
      if (!free(b) || owner > (v.layout === "inside" && i === 1 ? 1 : 0))
        continue;
      put(x, y, v.sets[i]!);
      return;
    }
    throw Error(`집합 ${v.sets[i]}의 이름을 놓을 자리가 없다.`);
  });
  /* 칸의 글자: 선에서 가장 먼 자리에 세로로 */
  for (const cell of v.cells ?? []) {
    if (!cell.items.length) continue;
    const key = keyOf(cell.in);
    const n = cell.items.length;
    let best: { at: Pt; score: number } | undefined;
    for (let x = 4; x < AW; x += 3)
      for (let y = 4; y < AH; y += 3) {
        const rows = cell.items.map((t, i): [number, number, string] => [
          x,
          y + ((n - 1) / 2 - i) * 18,
          t,
        ]);
        const all = rows.flatMap(([u, w, t]) => {
          const b = boxOf(u, w, t, 1);
          return [
            [b[0], b[1]],
            [b[2], b[1]],
            [b[0], b[3]],
            [b[2], b[3]],
            [u, w],
          ] as Pt[];
        });
        if (!all.every((p) => cellAt(p, cs, v.sets, universe) === key))
          continue;
        if (rows.some(([u, w, t]) => !free(boxOf(u, w, t, 1)))) continue;
        const score = Math.min(...all.map((p) => clearance(p, cs, universe)));
        if (score < 2) continue;
        if (!best || score > best.score + 1e-9) best = { at: [x, y], score };
      }
    if (!best)
      throw Error(
        `칸 «${cell.in.join(",") || "어느 것에도 들지 않음"}»에 글자를 놓을 자리가 없다.`,
      );
    cell.items.forEach((t, i) =>
      put(best!.at[0], best!.at[1] + ((n - 1) / 2 - i) * 18, t),
    );
  }
  /* 빗금: 오른쪽 위로 오르는 선 x - y = c 를 칸 안에서만, 글자 자리는 비우고 */
  const shaded = new Set((v.shade ?? []).map(keyOf));
  // 엔진은 선분을 100개까지 받는다. 넓은 칸(어느 것에도 들지 않는 칸 등)은 빗금 사이를 넓혀 그 안에 든다.
  let segments: { from: Pt; to: Pt; strokeWidth: number }[] = [];
  for (let gap = GAP; gap <= 14; gap++) {
    segments = hatch(gap);
    if (segments.length <= MAX_SEGMENTS) break;
  }
  if (segments.length > MAX_SEGMENTS)
    throw Error("빗금 칠 칸이 넓어 빗금을 다 긋지 못한다.");
  function hatch(gap: number) {
    const segments: { from: Pt; to: Pt; strokeWidth: number }[] = [];
    for (let c = -AH; c < AW; c += gap) {
      let run: Pt[] = [];
      let runKey: string | null = null;
      // 빗금 사이의 폭보다 짧은 조각(글자 · 선을 비켜 가며 남은 것)은 잡티처럼 보여 긋지 않는다. 문턱은 사선의 가로
      // 간격의 두 배다 — 한 배(7px)로는 8 ~ 10px 조각이 남아 여전히 잡티로 보였다. 그 때문에 칸의 빗금이 다 비면
      // 검산(«빗금 친 칸이 다릅니다»)이 잡는다.
      const flush = () => {
        if (
          run.length >= 2 &&
          Math.hypot(
            run.at(-1)![0] - run[0]![0],
            run.at(-1)![1] - run[0]![1],
          ) >=
            2 * gap
        )
          segments.push({
            from: [r2(run[0]![0]), r2(run[0]![1])],
            to: [r2(run.at(-1)![0]), r2(run.at(-1)![1])],
            strokeWidth: HATCH_WIDTH,
          });
        run = [];
        runKey = null;
      };
      for (let y = 0.5; y < AH; y += 0.5) {
        const p: Pt = [y + c, y];
        const key =
          p[0] > 0 && p[0] < AW ? cellAt(p, cs, v.sets, universe) : null;
        const ok =
          key !== null &&
          shaded.has(key) &&
          clearance(p, cs, universe) > 0.6 &&
          !boxes.some((b) => inBox(p, b));
        if (ok && (runKey === null || runKey === key)) {
          run.push(p);
          runKey = key;
        } else {
          flush();
          if (ok) {
            run.push(p);
            runKey = key;
          }
        }
      }
      flush();
    }
    return segments;
  }
  return {
    version: "graph-1",
    width: W,
    height: H,
    xRange: [0, AW],
    yRange: [0, AH],
    axes: false,
    ...(segments.length && { segments }),
    ...(universe && {
      polygons: [
        {
          points: [
            [0, 0],
            [AW, 0],
            [AW, AH],
            [0, AH],
          ],
        },
      ],
    }),
    circles: cs.map((c) => ({
      center: [...c.center],
      radius: c.r,
      strokeWidth: STROKE,
    })),
    labels,
  };
}

type Raw = {
  version?: string;
  axes?: boolean;
  segments?: { from: Pt; to: Pt; arrow?: boolean; strokeWidth?: number }[];
  circles?: { center: Pt; radius: number }[];
  polygons?: { points: Pt[] }[];
  curves?: unknown[];
  points?: unknown[];
  labels: { at: Pt; text: string }[];
};
/** 벤 그림인가: 좌표축이 없고, 원이 둘 · 셋이고, 선분은 모두 빗금이고, 다각형은 네모 하나까지이다. */
export function isVenn(spec: unknown): boolean {
  const s = spec as Raw | null | undefined;
  return (
    !!s &&
    s.version === "graph-1" &&
    s.axes === false &&
    [2, 3].includes(s.circles?.length ?? 0) &&
    !s.curves?.length &&
    !s.points?.length &&
    (s.polygons?.length ?? 0) <= 1 &&
    (s.segments ?? []).every((g) => !g.arrow && g.strokeWidth === HATCH_WIDTH)
  );
}

export type ReadVenn = {
  universe: string | null;
  sets: string[];
  layout: "meet" | "apart" | "inside";
  /** 칸의 열쇠(이름을 차례대로 «,»로 이은 것 · 빈 글은 어느 것에도 들지 않음) → 적힌 글자(위부터) */
  cells: Record<string, string[]>;
  shaded: string[];
};
const plain = (t: string) => t.replace(/^\$|\$$/g, "");

/** 그림에서 다시 읽은 벤 그림과 그 흠 */
export function readVenn(spec: unknown): { venn: ReadVenn; faults: string[] } {
  const s = spec as Raw;
  const faults: string[] = [];
  const cs = (s.circles ?? []).map((c) => ({ center: c.center, r: c.radius }));
  const rect = s.polygons?.[0]?.points;
  const universe = !!rect;
  const [x0, y0, x1, y1] = rect
    ? [
        Math.min(...rect.map((p) => p[0])),
        Math.min(...rect.map((p) => p[1])),
        Math.max(...rect.map((p) => p[0])),
        Math.max(...rect.map((p) => p[1])),
      ]
    : [0, 0, 0, 0];
  const names = s.labels.filter((l) => /^[A-Z]$/.test(plain(l.text)));
  let uName: string | null = null;
  const owner = cs.map(() => [] as string[]);
  for (const l of names) {
    const d = cs.map((c) =>
      Math.abs(Math.hypot(l.at[0] - c.center[0], l.at[1] - c.center[1]) - c.r),
    );
    const corner = rect ? Math.hypot(l.at[0] - x0, l.at[1] - y1) : Infinity;
    const i = d.indexOf(Math.min(...d));
    if (corner < Math.min(...d)) {
      if (uName) faults.push("전체집합의 이름이 둘입니다.");
      uName = plain(l.text);
    } else owner[i]!.push(plain(l.text));
  }
  if (rect && !uName) faults.push("전체집합의 이름이 없습니다.");
  if (owner.some((o) => o.length !== 1))
    faults.push("원마다 집합의 이름이 하나가 아닙니다.");
  const sets = owner.map((o) => o[0] ?? "?");
  const cellOf = (p: Pt) => {
    if (universe && !(p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1))
      return null;
    const own = sets.filter(
      (_, i) =>
        Math.hypot(p[0] - cs[i]!.center[0], p[1] - cs[i]!.center[1]) < cs[i]!.r,
    );
    return !universe && !own.length ? null : keyOf(own);
  };
  const cells: Record<string, string[]> = {};
  for (const l of s.labels) {
    if (names.includes(l)) continue;
    const key = cellOf(l.at);
    if (key === null) {
      faults.push(`어느 칸에도 들지 않는 글자가 있습니다. ${l.text}`);
      continue;
    }
    (cells[key] ??= []).push(plain(l.text));
  }
  // 위부터(같은 칸의 글자는 세로로 적힌다)
  for (const key of Object.keys(cells)) {
    const order = s.labels
      .filter((l) => !names.includes(l) && cellOf(l.at) === key)
      .sort((a, b) => b.at[1] - a.at[1])
      .map((l) => plain(l.text));
    cells[key] = order;
  }
  const shaded = new Set<string>();
  for (const g of s.segments ?? []) {
    const [a, b] = [cellOf(g.from), cellOf(g.to)];
    const mid = cellOf([(g.from[0] + g.to[0]) / 2, (g.from[1] + g.to[1]) / 2]);
    if (mid === null || a !== mid || b !== mid)
      faults.push("빗금이 칸 밖으로 나갑니다.");
    else shaded.add(mid);
    if (Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) < 2 * GAP)
      faults.push("빗금 사이보다 짧은 빗금 조각이 있습니다.");
  }
  let layout: ReadVenn["layout"] = "meet";
  if (cs.length === 2) {
    const d = Math.hypot(
      cs[0]!.center[0] - cs[1]!.center[0],
      cs[0]!.center[1] - cs[1]!.center[1],
    );
    layout =
      d >= cs[0]!.r + cs[1]!.r
        ? "apart"
        : d <= Math.abs(cs[0]!.r - cs[1]!.r)
          ? "inside"
          : "meet";
  }
  return {
    venn: { universe: uName, sets, layout, cells, shaded: [...shaded].sort() },
    faults,
  };
}

/** 발문과 그림에서 다시 구한 벤 그림과 견준다. 빈 칸은 적지 않는다. */
export function vennFaults(spec: unknown, want: Venn | undefined): string[] {
  if (!want) return ["그림에 있어야 하는 벤 그림을 검산하지 않았습니다."];
  const { venn: got, faults } = readVenn(spec);
  if ((want.universe ?? null) !== got.universe)
    faults.push("전체집합이 다릅니다.");
  if (keyOf(want.sets) !== keyOf(got.sets))
    faults.push("집합의 이름이 다릅니다.");
  if (
    (want.sets.length === 2 ? (want.layout ?? "meet") : "meet") !== got.layout
  )
    faults.push("두 원의 자리가 다릅니다.");
  // 부분집합은 둘째 원이 첫째 원 안에 든다.
  if (got.layout === "inside") {
    const s = spec as Raw;
    const [a, b] = s.circles!;
    const small = a!.radius < b!.radius ? 0 : 1;
    if (got.sets[small] !== want.sets[1]) faults.push("안에 든 원이 다릅니다.");
  }
  const cells: Record<string, string[]> = {};
  for (const c of want.cells ?? [])
    if (c.items.length) cells[keyOf(c.in)] = [...c.items];
  if (
    JSON.stringify(Object.entries(cells).sort()) !==
    JSON.stringify(Object.entries(got.cells).sort())
  )
    faults.push("칸에 적힌 것이 다릅니다.");
  if (
    JSON.stringify([...new Set((want.shade ?? []).map(keyOf))].sort()) !==
    JSON.stringify(got.shaded)
  )
    faults.push("빗금 친 칸이 다릅니다.");
  return faults;
}
