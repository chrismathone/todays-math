/**
 * 심화중 · 객관식 — 설계 27 «그래프에서 읽는 함숫값 · 치역». 정의역이 {x | −3 ≤ x ≤ 3} 인 함수의 그래프(직선 조각 셋, 구간이
 * 바뀌는 두 곳에서 끊김)를 보고 a = f(p)+f(q) 와 b = (치역에 속하는 정수의 개수)로 a+b 를 구한다.
 * 결정적인 판단(둘): 구간이 바뀌는 x 에서는 찬 점의 y좌표가 함숫값이다 · 치역은 조각마다의 y 의 범위를 합친 것이고, 빈 점의
 * y좌표는 그래프의 다른 점(같은 조각의 안쪽 점일 수도 있다 — 가로 조각)이 그 값을 가질 때만 치역에 든다.
 * 오답(모두 끝까지 계산한 값): 빈 점까지 넣음 · 경계에서 빈 점의 값을 읽음 · 치역을 가장 낮은 점부터 가장 높은 점까지의 정수
 * 전부로 봄 · 다른 조각이 가져도 빈 점의 값은 뺌 · 한 경계만 빈 점의 값을 읽음 · 끝점의 y좌표만 셈.
 * 그림이 답을 보이지 않는다 — 그림에는 점의 좌표만 있고 a+b 는 두 판단을 거쳐야 나온다.
 */
import { n as num, need, poly, res } from "../../check";
import { withGraph } from "../../graph";
import { plot, type Pt } from "../../plot";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { listText, sumText } from "./kit";

const VALUE = "m2-04-01-c3";
/**
 * 정의역과 끝점의 높이의 한계. 0: −3 ≤ x ≤ 3(높이 ±3 — 검토를 지난 210 의 판). 1: 0 ≤ x ≤ 4(높이 ±2) — 범위가 좁아 한 칸이
 * 1.4배 안팎이 된다(재검토 msg_66e1fd822b45 6 — 총괄 답 msg_44dd265b858d 의 B). −2 ≤ x ≤ 2 이면 경계가 −1 · 1 로 y축 양쪽에
 * 서서 점선이 y축의 수 자리를 양쪽에서 막는다. 그래서 경계가 모두 y축 오른쪽에 서는 0 ≤ x ≤ 4 로 했다.
 */
const DOMS = [
  { lo: -3, hi: 3, top: 3 },
  { lo: 0, hi: 4, top: 2 },
] as const;

/**
 * 경계 p<q, 세 조각의 (시작 높이, 기울기), 경계에서 찬 점이 오른쪽 조각인가(c1 · c2), 정답이 서는 보기 자리 o(0 ~ 4),
 * 정의역 d(`DOMS` — 없으면 0)
 */
type A = [
  p: number,
  q: number,
  v0: number,
  s0: number,
  v2: number,
  s1: number,
  v4: number,
  s2: number,
  c1: number,
  c2: number,
  o: number,
  d?: number,
];
/** 조각: x 의 범위와 두 끝의 높이 · 그 끝이 찬 점인가 */
type Piece = {
  lo: number;
  hi: number;
  a: number;
  b: number;
  ca: boolean;
  cb: boolean;
};
export function piecesOf(
  ...[p, q, v0, s0, v2, s1, v4, s2, c1, c2, , d]: A
): Piece[] {
  const { lo: LO, hi: HI } = DOMS[d ?? 0]!;
  return [
    { lo: LO, hi: p, a: v0, b: v0 + s0 * (p - LO), ca: true, cb: !c1 },
    { lo: p, hi: q, a: v2, b: v2 + s1 * (q - p), ca: !!c1, cb: !c2 },
    { lo: q, hi: HI, a: v4, b: v4 + s2 * (HI - q), ca: !!c2, cb: true },
  ];
}
/** 조각이 갖는 정수 y 들 — 끝은 찬 점일 때만(all 이면 모두) */
function ints(P: Piece, all = false) {
  // 수평인 조각은 끝이 빈 점이어도 안쪽의 점이 그 높이를 가진다.
  if (P.a === P.b) return Number.isInteger(P.a) ? [P.a] : [];
  const [lo, hi] = P.a < P.b ? [P.a, P.b] : [P.b, P.a];
  const [cl, ch] = P.a < P.b ? [P.ca, P.cb] : [P.cb, P.ca];
  const out: number[] = [];
  for (let y = Math.ceil(lo); y <= Math.floor(hi); y++)
    if ((y !== lo || cl || all) && (y !== hi || ch || all)) out.push(y);
  return out;
}
const union = (ps: readonly Piece[], all = false) =>
  [...new Set(ps.flatMap((P) => ints(P, all)))].sort((u, v) => u - v);
/** 빈 점의 y좌표(정수) */
const openYs = (ps: readonly Piece[]) =>
  ps.flatMap((P) => [...(P.ca ? [] : [P.a]), ...(P.cb ? [] : [P.b])]);
/** 정답과 오답 여섯(차례: 빈 점까지 · 빈 점의 값 읽음 · 이어진 정수 · 빈 점 값 뺌 · 한 경계만 빈 점 · 끝점만) */
function solve(ps: readonly Piece[]) {
  const [P0, P1, P2] = ps;
  const fp = P0!.cb ? P0!.b : P1!.a;
  const fq = P1!.cb ? P1!.b : P2!.a;
  const gp = P0!.cb ? P1!.a : P0!.b;
  const gq = P1!.cb ? P2!.a : P1!.b;
  const a = fp + fq;
  const R = union(ps);
  const b = R.length;
  const ys = ps.flatMap((P) => [P.a, P.b]);
  const opens = openYs(ps);
  const shut = R.filter((y) => !opens.includes(y));
  const ends = [
    ...new Set(
      ps.flatMap((P) => [...(P.ca ? [P.a] : []), ...(P.cb ? [P.b] : [])]),
    ),
  ];
  return {
    fp,
    fq,
    gp,
    gq,
    a,
    R,
    b,
    ans: a + b,
    wrongs: [
      a + union(ps, true).length,
      gp + gq + b,
      a + (Math.max(...ys) - Math.min(...ys) + 1),
      a + shut.length,
      gp + fq + b,
      a + ends.length,
    ],
  };
}
/**
 * 보기에 둘 오답 넷 — 보기는 작은 수부터 놓이므로 정답이 몇째 자리(0 ~ 4)에 서는지를 정해, 정답보다 작은 오답을 그 수만큼,
 * 큰 오답을 나머지만큼 오답의 차례대로 고른다(값이 같은 것은 하나만). 모자라면 빈 목록.
 */
const RANKS = [0, 1, 2, 3, 4];
function shown(rank: number, wrongs: readonly number[], ans: number) {
  const pick = (side: (w: number) => boolean) => {
    const out: number[] = [];
    wrongs.forEach((w, i) => {
      if (side(w) && !out.some((j) => wrongs[j] === w)) out.push(i);
    });
    return out;
  };
  const lows = pick((w) => w < ans);
  const highs = pick((w) => w > ans);
  if (lows.length < rank || highs.length < 4 - rank) return [];
  return [...lows.slice(0, rank), ...highs.slice(0, 4 - rank)];
}
const yText = (P: Piece) => {
  // 수평인 조각은 끝이 빈 점이어도 안쪽의 점이 그 높이를 가진다.
  if (P.a === P.b) return `y=${P.a}`;
  const [lo, hi, cl, ch] =
    P.a < P.b ? [P.a, P.b, P.ca, P.cb] : [P.b, P.a, P.cb, P.ca];
  return `${lo}${cl ? "\\le" : "<"} y${ch ? "\\le" : "<"} ${hi}`;
};
const xText = (P: Piece) =>
  `${P.lo}${P.ca ? "\\le" : "<"} x${P.cb ? "\\le" : "<"} ${P.hi}`;
export function figureOf(ps: readonly Piece[]) {
  const dots = ps.flatMap((P) => [
    { at: [P.lo, P.a] as Pt, open: !P.ca, guide: "xy" as const },
    { at: [P.hi, P.b] as Pt, open: !P.cb, guide: "xy" as const },
  ]);
  const ys = [...new Set(ps.flatMap((P) => [P.a, P.b]).filter((y) => y))].sort(
    (u, v) => u - v,
  );
  const [LO, HI] = [ps[0]!.lo, ps[2]!.hi];
  // 높이의 한계(±3 · ±2)에 반 칸을 더한 데까지 보인다.
  const top = (DOMS.find((D) => D.lo === LO && D.hi === HI) ?? DOMS[0]).top;
  return plot({
    equal: true,
    reach: [
      [LO, -top - 0.5],
      [HI, top + 0.5],
    ],
    curves: ps.map((P) => ({
      c: [
        (P.b - P.a) / (P.hi - P.lo),
        P.a - ((P.b - P.a) / (P.hi - P.lo)) * P.lo,
      ],
      on: [P.lo, P.hi] as const,
    })),
    dots,
    x: [...new Set([LO, ps[1]!.lo, ps[1]!.hi, HI].filter((x) => x))].sort(
      (u, v) => u - v,
    ),
    y: ys,
  });
}
type Raw = {
  curves?: { coefficients: number[]; domain: [number, number] }[];
  points?: { at: Pt; open?: boolean }[];
  labels?: { at: Pt; text: string; dx: number; dy: number; anchor: string }[];
};
/**
 * 이름표가 제자리에 섰는가 — x축의 수는 축 아래 제 눈금 곁에, y축의 수는 y축의 왼쪽에. 자리를 못 찾아 축 위 · 오른쪽으로
 * 밀려난 이름표는 점선 · 다른 수와 섞여 어느 눈금의 수인지 읽히지 않는다(지면에서 본 첫 판 — 2026-12-24).
 */
export function tidy(figure: unknown) {
  const labels = (figure as Raw).labels ?? [];
  const xs = labels
    .filter((l) => l.at[1] === 0 && l.at[0] !== 0)
    .map((l) => l.at[0]);
  return labels.every((l) => {
    if (l.text === "O" || !/^\$-?\d+\$$/.test(l.text)) return true;
    const [x, y] = l.at;
    // x축의 수는 축 아래. 점선을 비켜 옆으로 밀려난 것(dx 11 · 17)은 그쪽 1.5 칸 안에 다른 눈금이 없을 때만 — 옆 눈금
    // 쪽으로 밀리면 수가 두 점선 사이에 서서 어느 눈금의 수인지 흐리다(재검토 msg_66e1fd822b45 6).
    if (y === 0 && x !== 0)
      return (
        l.dy > 0 &&
        (l.dx === 0 ||
          !xs.some(
            (u) =>
              u !== x &&
              Math.sign(u - x) === Math.sign(l.dx) &&
              Math.abs(u - x) <= 1.5,
          ))
      );
    // y축의 수는 눈금과 같은 높이(양쪽 어디든)이거나, 왼쪽이면 눈금 바로 아래(dy 18 — 한 칸의 3분의 1 남짓)까지 받는다.
    if (x === 0) return Math.abs(l.dy) <= 6 || l.anchor === "end";
    return true;
  });
}
/** 인쇄되는 그림에서 조각 셋과 찬 점 · 빈 점을 다시 읽는다 */
function readPieces(figure: unknown): Piece[] {
  const s = figure as Raw;
  const cs = [...(s.curves ?? [])].sort((u, v) => u.domain[0] - v.domain[0]);
  need(cs.length === 3, "조각이 셋이 아니다");
  const pts = s.points ?? [];
  const at = (c: readonly number[], x: number) =>
    c.reduce((t, k) => t * x + k, 0);
  const shut = (x: number, y: number) => {
    const d = pts.find(
      (p) => Math.abs(p.at[0] - x) < 1e-9 && Math.abs(p.at[1] - y) < 1e-9,
    );
    need(d !== undefined, `끝점 (${x}, ${y}) 이 그림에 없다`);
    return !d!.open;
  };
  return cs.map((c) => {
    const [lo, hi] = c.domain;
    const [a, b] = [at(c.coefficients, lo), at(c.coefficients, hi)];
    return { lo, hi, a, b, ca: shut(lo, a), cb: shut(hi, b) };
  });
}
/** 그래프에서 x 의 함숫값 — 조각의 끝이면 찬 점인 쪽. 정의역 밖이거나 값이 하나가 아니면 던진다. */
function fAt(ps: readonly Piece[], x: number) {
  need(Number.isFinite(x), "x 를 읽지 못했다");
  const vs = ps.flatMap((P) => {
    if (x < P.lo || x > P.hi) return [];
    if (x === P.lo) return P.ca ? [P.a] : [];
    if (x === P.hi) return P.cb ? [P.b] : [];
    return [P.a + ((P.b - P.a) * (x - P.lo)) / (P.hi - P.lo)];
  });
  need(vs.length === 1, `f(${x}) 의 값이 ${vs.length}개`);
  return vs[0]!;
}
/**
 * 그래프에 적히는 x좌표끼리 · y좌표끼리가 모두 두 칸 이상 떨어졌는가(재검토 msg_66e1fd822b45 6 — 총괄 답 msg_44dd265b858d 의
 * C). 한 칸 떨어진 수는 이름표가 옆 점선에 더 가까워진다. 후보(`each`)에만 건다 — 고정표의 210(경계 1 · 2)은 검토에서 제자리로
 * 보아 그대로 둔다.
 */
function spaced(a: A): boolean {
  const ps = piecesOf(...a);
  const far = (vs: readonly number[]) => {
    const u = [...new Set(vs)].sort((s, t) => s - t);
    return u.every((v, i) => !i || v - u[i - 1]! >= 2);
  };
  return (
    far([ps[0]!.lo, ps[1]!.lo, ps[1]!.hi, ps[2]!.hi]) &&
    far(ps.flatMap((P) => [P.a, P.b]).filter((y) => y))
  );
}
/** 그림을 놓지 않고 가르는 거름(보기 차례와 그림 자리는 test 에서). 지나면 false */
export function cheap(a: A): string | false {
  const ps = piecesOf(...a);
  const { lo: LO, hi: HI, top } = DOMS[a[11] ?? 0]!;
  const ys = ps.flatMap((P) => [P.a, P.b]);
  if (ys.some((y) => Math.abs(y) > top)) return "끝점이 지면 밖";
  // 끝점이 x축 위이면 점이 축 · 축의 수와 겹친다(정의역의 끝 −3 · 3 도).
  if (ys.includes(0)) return "끝점이 x축 위";
  if (ps[0]!.b === ps[1]!.a || ps[1]!.b === ps[2]!.a) return "경계에서 이어짐";
  // 경계가 y축 위이거나 경계의 끝점이 x축 위이면 점 · 이름표가 축과 겹쳐 읽기 어렵다(지면에서 본 첫 판 — 2026-12-24).
  if (ps[1]!.lo === 0 || ps[1]!.hi === 0) return "경계가 y축 위";
  if ([ps[0]!.b, ps[1]!.a, ps[1]!.b, ps[2]!.a].includes(0))
    return "경계의 끝점이 x축 위";
  const r = solve(ps);
  const opens = openYs(ps);
  const covered = opens.filter((y) => r.R.includes(y));
  return (
    (!covered.length && "다른 조각이 갖는 빈 점의 높이가 없음") ||
    (covered.length === opens.length &&
      "모든 빈 점의 높이를 다른 조각이 가짐") ||
    // 틀리게 풀어도 정답이 되면 안 된다 — 끊긴 값끼리 지워지거나(경계 둘), 이어진 정수와 같아지는 따위.
    (r.wrongs.some((w) => w === r.ans) && "틀리게 풀어도 같은 답") ||
    (r.b < 4 && "치역의 정수가 적음") ||
    // 답이 발문의 수(정의역의 −3 · 3, 묻는 x 둘)와 같으면 고르기(pickMore)가 버린다.
    (echoes(`$${r.ans}$`, `${LO} ${HI} f(${ps[1]!.lo})+f(${ps[1]!.hi})`) &&
      "답이 발문에 보임") ||
    // 발문의 x 를 둘레의 정수로 바꾸어도 함숫값이 같으면 a 가 그대로라 그 칸을 읽지 않아도 맞는다(변조 0 → 1).
    ([ps[1]!.lo, ps[1]!.hi].some((s) =>
      [-2, -1, 1, 2].some((d) => {
        const x = s + d;
        if (x < LO || x > HI) return false;
        try {
          return fAt(ps, x) === fAt(ps, s);
        } catch {
          return false;
        }
      }),
    ) &&
      "x 를 바꾸어도 같은 함숫값")
  );
}
const SIDES = ["두 경계의 찬 점이 같은 쪽", "두 경계의 찬 점이 서로 다른 쪽"];

export const pieceRead = spec<A>({
  key: "value-and-range-from-graph-with-open-points",
  format: "객관식",
  difficulty: "심화중",
  title: "그래프의 찬 점 · 빈 점에서 함숫값과 치역 읽기",
  ability: "reasoning",
  plan: "구간이 바뀌는 x 에서는 찬 점의 y좌표를 함숫값으로 읽고, 조각마다 y 의 범위를 구해 합친 뒤 그 안의 정수를 센다.",
  why: "빈 점의 y좌표는 그 점에서는 함숫값이 아니지만, 그래프의 다른 점이 그 값을 가지면 치역에 든다 — 점마다 찬 점인지와 그래프의 다른 점이 그 높이를 지나는지를 함께 보아야 한다.",
  concepts: [3, 2, 5],
  pre: [VALUE],
  figure: { only: "세 조각의 끝점의 좌표와 찬 점 · 빈 점" },
  prompt:
    "정의역이 $\\{x\\mid @\\le x\\le @\\}$인 함수 $y=f(x)$의 그래프가 그림과 같이 주어져 있다. $f(@)+f(@)$의 값을 $a$, 함수 $f$의 치역에 속하는 정수의 개수를 $b$라 할 때, $a+b$의 값은? (단, 속이 빈 점은 그래프에 속하지 않는다.)",
  args: [],
  more: {
    domain:
      "경계 p<q 는 −2 ~ 2(조각의 길이 1 이상), 조각은 기울기가 0 이 아닌 정수인 직선, 끝점의 높이는 −3 ~ 3 의 정수, 경계마다 한쪽만 찬 점",
    when: "두 경계에서 그래프가 끊기고, 빈 점의 높이 가운데 다른 조각이 갖는 것과 갖지 않는 것이 모두 있다. 오답 여섯이 모두 정답과 다르다(빈 점까지 · 빈 점의 값 · 이어진 정수 · 빈 점 값 뺌 · 한 경계만 · 끝점만).",
    branch: SIDES.join(" / "),
    load: "끝점의 높이는 −3 ~ 3",
    each: () => {
      const out: A[] = [];
      let seen = 0;
      const slopes = [1, -1, 2, -2, 0, 3, -3];
      // 경계가 y축 위(0)인 것은 뺀다 — test 와 같은 거름을 앞으로 당겼다.
      // 이 후보 전체는 고정표를 고를 때만 돈다(고정표가 있으면 공용 시험은 고정표만 본다 — index.ts 의 freeze).
      for (const [d, p, q] of [
        [0, -1, 1],
        [0, -2, 1],
        [0, -1, 2],
        [0, -2, 2],
        [0, -2, -1],
        [0, 1, 2],
        [1, 1, 2],
        [1, 1, 3],
        [1, 2, 3],
      ]) {
        const { lo: LO, hi: HI, top } = DOMS[d!]!;
        // 끝점이 지면 안에 들고 경계에서 끊기는 조각만 늘어놓는다(test 의 첫 두 거름을 앞으로 당겼다 — 공용 시험
        // 시간 안에 들게).
        const fits = (v: number, s: number, len: number) =>
          Math.abs(v + s * len) <= top;
        const tops = [-2, 2, -1, 1, 3, -3].filter((v) => Math.abs(v) <= top);
        for (const v0 of tops)
          for (const s0 of slopes) {
            // 경계의 끝점이 x축 위(0)인 것도 여기서 뺀다.
            if (!fits(v0, s0, p! - LO) || v0 + s0 * (p! - LO) === 0) continue;
            for (const v2 of tops)
              for (const s1 of slopes) {
                if (
                  !fits(v2, s1, q! - p!) ||
                  v2 === v0 + s0 * (p! - LO) ||
                  v2 + s1 * (q! - p!) === 0
                )
                  continue;
                for (const v4 of tops)
                  for (const s2 of slopes) {
                    if (!fits(v4, s2, HI - q!) || v4 === v2 + s1 * (q! - p!))
                      continue;
                    for (const [c1, c2] of [
                      [0, 1],
                      [1, 0],
                      [0, 0],
                      [1, 1],
                    ]) {
                      const a: A = [
                        p!,
                        q!,
                        v0,
                        s0,
                        v2,
                        s1,
                        v4,
                        s2,
                        c1!,
                        c2!,
                        0,
                        d!,
                      ];
                      // 그림을 놓지 않는 거름을 먼저 — 지난 것만 보기 차례 넷을 모두 늘어놓는다(정답 번호를 고를 수 있게).
                      // −3 ≤ x ≤ 3 은 적는 수끼리 두 칸 이상 떨어져야 한다(0 ≤ x ≤ 4 는 한 칸이 넓다).
                      if ((!d && !spaced(a)) || cheap(a)) continue;
                      // 그림 자리(축의 이름표)는 보기 차례와 상관이 없어 조각마다 한 번만 놓아 본다 — 그것도 둘에 하나만
                      // (그림 하나에 2ms 남짓이라 모두 놓으면 공용 시험 시간을 넘는다).
                      if (seen++ % 1) continue;
                      try {
                        if (!tidy(figureOf(piecesOf(...a)))) continue;
                      } catch {
                        continue;
                      }
                      const r = solve(piecesOf(...a));
                      for (const o of RANKS)
                        if (shown(o, r.wrongs, r.ans).length === 4)
                          out.push([
                            ...(a.slice(0, 10) as number[]),
                            o,
                            d!,
                          ] as unknown as A);
                    }
                  }
              }
          }
      }
      return spread(out, "h2-0301-piece-read");
    },
    test: (...a) => {
      const ps = piecesOf(...a);
      const r = solve(ps);
      return (
        cheap(a) ||
        (shown(a[10], r.wrongs, r.ans).length < 4 && "보기가 넷이 안 됨") ||
        (() => {
          try {
            return !tidy(figureOf(ps)) && "축의 수가 제자리를 못 찾음";
          } catch {
            return "축의 수를 적을 자리가 없음";
          }
        })()
      );
    },
    // 오답마다 조각을 다시 만들어 그 실수를 그대로 따라 센다(합의 꼴을 쓰지 않고).
    audit: (...a) => {
      const ps = piecesOf(...a);
      const r = solve(ps);
      const R2 = new Set<number>();
      // 조각 위의 점을 120 칸으로 따라가며(높이의 차는 6 이하라 정수 높이를 모두 밟는다) 빈 점인 끝만 빼고 정수 높이를 모은다
      // — 수평인 조각의 안쪽 점도 센다.
      for (const P of ps)
        for (let k = 0; k <= 120; k++) {
          if ((k === 0 && !P.ca) || (k === 120 && !P.cb)) continue;
          const y = P.a + ((P.b - P.a) * k) / 120;
          if (Math.abs(y - Math.round(y)) < 1e-9) R2.add(Math.round(y));
        }
      if (R2.size !== r.b) return `치역의 정수 수가 다름 ${R2.size} ${r.b}`;
      if (r.wrongs[3]! - r.a >= r.b) return "빈 점 값을 뺀 수가 줄지 않음";
      if (r.wrongs[0]! - r.a <= r.b) return "빈 점까지 넣은 수가 늘지 않음";
      return false;
    },
    twin: (...a) => a.join("|"),
    // 그래프를 위아래로 옮기거나 위아래 · 좌우로 뒤집은 것은 같은 문항이다 — 조각의 길이 · 높이의 차 · 찬 점의 자리로 잰다.
    same: (...a) => {
      const ps = piecesOf(...(a as unknown as A));
      const forms: string[] = [];
      for (const flipX of [false, true])
        for (const flipY of [1, -1]) {
          const qs = flipX
            ? [...ps].reverse().map((P) => ({
                ...P,
                a: P.b,
                b: P.a,
                ca: P.cb,
                cb: P.ca,
                len: P.hi - P.lo,
              }))
            : ps.map((P) => ({ ...P, len: P.hi - P.lo }));
          const lo = Math.min(...qs.flatMap((P) => [flipY * P.a, flipY * P.b]));
          forms.push(
            qs
              .map(
                (P) =>
                  `${P.len}:${flipY * P.a - lo},${flipY * P.b - lo}:${+P.ca}${+P.cb}`,
              )
              .join("|"),
          );
        }
      return [`h2f1:pieceread:${forms.sort()[0]}`];
    },
    count: 8,
  },
  make(...a) {
    const ps = piecesOf(...a);
    const [P0, P1, P2] = ps as [Piece, Piece, Piece];
    const r = solve(ps);
    const [p, q] = [P1.lo, P1.hi];
    const opens = openYs(ps);
    const covered = [...new Set(opens.filter((y) => r.R.includes(y)))];
    const missed = [...new Set(opens.filter((y) => !r.R.includes(y)))];
    const WHY = [
      `빈 점의 $y$좌표까지 치역에 넣어 치역의 정수를 $${r.wrongs[0]! - r.a}$개로 세었다.`,
      `구간이 바뀌는 $x=${p}$, $x=${q}$에서 빈 점의 $y$좌표를 읽어 $a=${sumText([r.gp, r.gq])}$로 보았다.`,
      `치역을 가장 낮은 점부터 가장 높은 점까지의 정수 전부로 보아 $b=${r.wrongs[2]! - r.a}$로 세었다.`,
      `그래프의 다른 점이 그 값을 가지는데도 빈 점의 $y$좌표를 치역에서 빼 $b=${r.wrongs[3]! - r.a}$로 세었다.`,
      `$x=${p}$에서만 빈 점의 $y$좌표를 읽어 $a=${sumText([r.gp, r.fq])}$로 보았다.`,
      `조각의 끝점 가운데 찬 점의 $y$좌표만 세어 $b=${r.wrongs[5]! - r.a}$로 보았다.`,
    ];
    return {
      branch: SIDES[P0.cb === P1.cb ? 0 : 1]!,
      slots: [P0.lo, P2.hi, p, q],
      answer: `$${r.ans}$`,
      steps: [
        `$x=${p}$에서 찬 점은 $(${p}, ${r.fp})$이므로 $f(${p})=${r.fp}$이고, $x=${q}$에서 찬 점은 $(${q}, ${r.fq})$이므로 $f(${q})=${r.fq}$이다. 따라서 $a=${sumText([r.fp, r.fq])}$이다.`,
        `조각마다 $y$의 값의 범위를 구하면 $${xText(P0)}$에서 $${yText(P0)}$, $${xText(P1)}$에서 $${yText(P1)}$, $${xText(P2)}$에서 $${yText(P2)}$이다.`,
        `${
          covered.length
            ? `빈 점의 $y$좌표 가운데 ${covered.map((y) => `$${y}$`).join(", ")}는 그래프의 다른 점이 그 값을 가지므로 치역에 들고, `
            : ""
        }${missed.map((y) => `$${y}$`).join(", ")}는 그래프의 어느 점도 그 값을 갖지 않으므로 치역에 들지 않는다.`,
        `따라서 치역에 속하는 정수는 $${listText(r.R)}$의 $${r.b}$개이므로 $b=${r.b}$이고, $a+b=${sumText([r.a, r.b])}$이다.`,
      ],
      wrong: shown(a[10], r.wrongs, r.ans).map(
        (i) => [`$${r.wrongs[i]}$`, WHY[i]!] as const,
      ),
      figure: figureOf(ps),
    };
  },
  check(slots, _form, choices, g, figure) {
    // 인쇄되는 그림에서 조각과 찬 점 · 빈 점을 다시 읽고, 발문의 두 x 에서 함숫값을 구해 a, b 를 구한다.
    const ps = readPieces(figure);
    // 발문의 정의역이 그림의 정의역과 같아야 한다(그림의 첫 조각의 왼쪽 끝 · 끝 조각의 오른쪽 끝).
    need(
      Number(slots[0]) === ps[0]!.lo && Number(slots[1]) === ps[2]!.hi,
      "발문의 정의역이 그림과 다르다",
    );
    const r = solve(ps);
    const a = slots
      .slice(2)
      .map((t) => fAt(ps, Number(t)))
      .reduce((s, v) => s + v, 0);
    const ans = `$${a + r.b}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return withGraph(res(ans, [num(a), num(r.b)]), {
      equal: true,
      curves: ps.map((P) => ({
        f: poly([
          (P.b - P.a) / (P.hi - P.lo),
          P.a - ((P.b - P.a) / (P.hi - P.lo)) * P.lo,
        ]),
        on: [P.lo, P.hi] as const,
      })),
      dots: ps.flatMap((P) => [
        { at: [P.lo, P.a] as Pt, ...(!P.ca && { open: true }) },
        { at: [P.hi, P.b] as Pt, ...(!P.cb && { open: true }) },
      ]),
      x: g.x,
      y: g.y,
    });
  },
});
