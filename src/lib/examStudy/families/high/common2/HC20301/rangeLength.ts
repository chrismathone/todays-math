/**
 * 심화중 · 단답형 (통합 — HC10212 제한된 범위에서 이차함수의 최대 · 최소) — 한 끝이 c 로 고정되고 다른 끝 t 가 움직이는
 * 정의역에서 f(x)=x²−2px 의 최댓값 M, 최솟값 m 에 대하여 M−m=k 가 되는 t.
 * 결정적인 판단(셋): 움직이는 끝 t 가 축 x=p 의 어느 쪽인지, 축을 넘었으면 두 끝 가운데 축에서 더 먼 쪽이 어디인지로
 * 경우를 나눈다(고정된 끝이 축의 왼쪽이면 (i) c<t≤p 감소, (ii) p<t≤2p−c 축이 안이고 M=f(c) 라 M−m=(p−c)² 로 일정,
 * (iii) t>2p−c 에서 M=f(t)). k<(p−c)² 이면 (i)의 두 근 가운데 하나만 남고 (ii) · (iii)은 버려진다.
 * 첫 독립 검토(msg_3a4c64a7e00f)로 바꾼 짜임: 앞의 판은 길이가 d 로 일정한 정의역 t ≤ x ≤ t+d 가 움직였는데, 그러면 M−m 이
 * 축에 대칭이라 k ≥ d² 이면 두 끝만 보아도, d²/4 < k < d² 이면 축이 늘 안이라고 보아도 정답이었다. 한 끝을 박으면
 * 두 잘못(두 끝의 함숫값의 차만 봄 · 축이 늘 안이라 m=f(p)로 봄)과 «(i)의 근을 다 남김» 어느 것으로 풀어도 답이 다르다.
 * 고정된 끝이 축의 오른쪽인 꼴(정의역 t ≤ x ≤ c)은 좌우를 뒤집은 것이라 같은 문항 열쇠를 쓴다.
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { polyText, rootText, steady } from "./kit";

const VALUE = "m2-04-01-c3";
const QMAX = "h1-02-12-c1";

/** 고정된 끝 c, 축 p(≠ c), M−m=k */
type A = [c: number, p: number, k: number];
const fText = (p: number) => polyText([1, -2 * p, 0]);
const sq = (p: number) => `(x${p > 0 ? "-" : "+"}${Math.abs(p)})^2`;
const tsq = (p: number) =>
  p ? `(t${p > 0 ? "-" : "+"}${Math.abs(p)})^2` : "t^2";
const domText = (c: number, p: number) =>
  p > c ? `${c}\\le x\\le t` : `t\\le x\\le ${c}`;
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));

/** 남는 t(k ≠ (p−c)² 일 때 하나). 고정된 끝이 왼쪽이면 σ=1. */
function solve(c: number, p: number, k: number) {
  const s = Math.sign(p - c);
  const D = (p - c) ** 2;
  if (k === D) return { s, D, t: NaN, interval: true };
  return {
    s,
    D,
    t: k < D ? p - s * Math.sqrt(D - k) : p + s * Math.sqrt(k),
    interval: false,
  };
}
/**
 * 잘못된 풀이마다 남기는 t 의 모음(검토 붙임 1 — «틀리게 풀어도 정답»). 정답의 모음 [t] 와 달라야 한다.
 * - 단조인 경우만 보고 두 근을 다 남김, - 두 끝의 함숫값의 차 |f(t)−f(c)| 만 봄, - 축이 늘 안이라 m=f(p) 로 봄.
 */
function wrongSets(c: number, p: number, k: number) {
  const s = Math.sign(p - c);
  const D = (p - c) ** 2;
  const beyond = (t: number) => (s > 0 ? t > c : t < c);
  const roots = (sq2: number) =>
    sq2 < 0 ? [] : sq2 === 0 ? [p] : [p - Math.sqrt(sq2), p + Math.sqrt(sq2)];
  const sorted = (ts: number[]) =>
    [...new Set(ts.map((t) => t.toFixed(9)))].sort().join(",");
  return [
    sorted(roots(D - k).filter(beyond)),
    sorted([...roots(D - k), ...roots(D + k)].filter(beyond)),
    sorted(k > D ? roots(k).filter(beyond) : []),
  ];
}
function readSlots([dt, ft, kt]: readonly string[]) {
  const f = /^x\^2([+-]\d*)x$/.exec(String(ft).trim());
  const left = /^(-?\d+)\\le x\\le t$/.exec(String(dt).trim());
  const right = /^t\\le x\\le (-?\d+)$/.exec(String(dt).trim());
  if (!f || !(left || right) || !/^\d+$/.test(String(kt).trim()))
    throw Error(`칸을 읽지 못했다: ${dt} ${ft} ${kt}`);
  const b = f[1] === "-" ? -1 : f[1] === "+" ? 1 : Number(f[1]);
  const p = -b / 2;
  const c = Number((left ?? right)![1]);
  // 정의역의 꼴과 축의 자리가 맞아야 한다(고정된 끝이 왼쪽이면 축은 그 오른쪽).
  need(left ? p > c : p < c, "고정된 끝과 축의 자리");
  return { c, p, k: Number(kt) };
}
const solveSlots = (slots: readonly string[]) => {
  const { c, p, k } = readSlots(slots);
  const r = solve(c, p, k);
  return r.interval ? "구간" : r.t.toFixed(9);
};
const PROMPT =
  "실수 $t$에 대하여 정의역이 $\\{x\\mid @\\}$인 함수 $f(x)=@$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M-m=@$이 되도록 하는 실수 $t$의 값을 구하시오.";
const SIDES = ["고정된 끝이 축의 왼쪽", "고정된 끝이 축의 오른쪽"];

export const rangeLength = spec<A>({
  key: "moving-interval-range-length",
  format: "단답형",
  difficulty: "심화중",
  title: "한 끝이 움직이는 정의역에서 치역의 최댓값과 최솟값의 차",
  ability: "reasoning",
  plan: "움직이는 끝 t 가 축의 어느 쪽인지, 축을 넘었으면 두 끝 가운데 축에서 더 먼 쪽이 어디인지로 경우를 나누어 M−m 의 식을 세우고, 얻은 t 가 경우의 조건에 맞는지 확인한다.",
  why: "축이 정의역 밖이면 두 끝이, 안이면 꼭짓점과 축에서 더 먼 끝이 최댓값과 최솟값을 준다. 고정된 끝이 축에서 더 먼 동안은 M−m 이 바뀌지 않으므로 그 경우에는 t 가 없을 수 있다.",
  concepts: [3],
  pre: [VALUE, QMAX],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "고정된 끝 c 와 축 p 는 −4 ~ 4(p ≠ 0, 사이 q=|p−c| 는 2 ~ 7), k=q²−j²(0<j<q)",
    when: "M−m=k 인 t 가 하나이고 정수, 0 이 아니며 절댓값이 10 이하이다. 단조인 경우의 두 근을 다 남긴 풀이 · 두 끝의 함숫값의 차만 본 풀이 · 축이 늘 안이라 본 풀이의 답이 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: SIDES.join(" / "),
    load: "t 의 절댓값 10 이하",
    each: () => {
      const out: A[] = [];
      for (let c = -4; c <= 4; c++)
        for (let p = -4; p <= 4; p++) {
          const q = Math.abs(p - c);
          if (!p || q < 2 || q > 7) continue;
          for (let j = 1; j < q; j++) out.push([c, p, q * q - j * j]);
        }
      return out;
    },
    test: (c, p, k) => {
      const r = solve(c, p, k);
      const slots = [domText(c, p), fText(p), String(k)];
      const want = r.t.toFixed(9);
      return (
        (r.interval && "t 가 구간") ||
        (!Number.isInteger(r.t) && "t 가 정수가 아님") ||
        (Math.abs(r.t) > 10 && "t 가 큼") ||
        (!r.t && "답이 0") ||
        (wrongSets(c, p, k).includes(want) && "틀리게 풀어도 같은 답") ||
        (echoes(`$${r.t}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (...args) => args.join("|"),
    // 옮기거나(x → x+h) 좌우를 뒤집거나, 가로를 λ배 · 세로를 λ²배 하면 (q, j) 가 같은 배수로 바뀐다 — 그 비가 같으면 같은 문항이다.
    same: (c, p, k) => {
      const q = Math.abs(p - c);
      const j = Math.round(Math.sqrt(q * q - k));
      const g = gcd(q, j);
      return [`h2f1:rangelength1:${q / g}|${j / g}`];
    },
    count: 10,
  },
  make(c, p, k) {
    const { s, D, t } = solve(c, p, k);
    const q = Math.abs(p - c);
    const j = Math.round(Math.sqrt(D - k));
    const other = p + s * j;
    const far = 2 * p - c;
    const T = tsq(p);
    const rootK = rootText(k);
    const farRoot = Number.isInteger(Math.sqrt(k))
      ? `${p + s * Math.sqrt(k)}`
      : `${p}${s > 0 ? "+" : "-"}${rootK}`;
    const lines =
      s > 0
        ? {
            head: `정의역의 왼쪽 끝 $${c}$는 축의 왼쪽에 있으므로, 오른쪽 끝 $t$가 축의 어느 쪽에 있는지와 두 끝 가운데 어느 쪽이 축에서 더 먼지에 따라 최댓값과 최솟값을 주는 $x$가 다르다.`,
            // 고정된 끝과 같은 t(정의역이 한 점 — M−m=0)도 이 경우에 넣는다(재검토 192 ~ 201).
            c1: `${c}\\le t\\le ${p}`,
            mono: "감소",
            c2: `${p}<t\\le ${far}`,
            c3: `t>${far}`,
          }
        : {
            head: `정의역의 오른쪽 끝 $${c}$는 축의 오른쪽에 있으므로, 왼쪽 끝 $t$가 축의 어느 쪽에 있는지와 두 끝 가운데 어느 쪽이 축에서 더 먼지에 따라 최댓값과 최솟값을 주는 $x$가 다르다.`,
            c1: `${p}\\le t\\le ${c}`,
            mono: "증가",
            c2: `${far}\\le t<${p}`,
            c3: `t<${far}`,
          };
    return {
      branch: SIDES[s > 0 ? 0 : 1],
      slots: [domText(c, p), fText(p), String(k)],
      answer: `$${t}$`,
      steps: [
        `$f(x)=${sq(p)}-${p * p}$이므로 그래프의 축은 직선 $x=${p}$이다. ${lines.head}`,
        `(i) $${lines.c1}$일 때, 정의역에서 $f(x)$는 ${lines.mono}하므로 $M-m=f(${c})-f(t)=${D}-${T}$이다. $${D}-${T}=${k}$에서 $${T}=${j * j}$이므로 $t=${p - j}$ 또는 $t=${p + j}$이다. $t=${t}$는 $${lines.c1}$를 만족하고, $t=${other}$는 만족하지 않으므로 버린다.`,
        `(ii) $${lines.c2}$일 때, 축이 정의역 안에 있으므로 $m=f(${p})=${-p * p}$이다. 축에서 $t$까지의 거리가 $${c}$까지의 거리 $${q}$ 이하이므로 $M=f(${c})$이다. 따라서 $M-m=f(${c})-f(${p})=${D}$이고, $${D}\\ne ${k}$이므로 이 경우에는 $t$가 없다.`,
        `(iii) $${lines.c3}$일 때, $m=f(${p})=${-p * p}$이고 $t$가 축에서 더 멀어 $M=f(t)$이므로 $M-m=${T}$이다. $${T}=${k}$에서 축의 ${s > 0 ? "오른쪽" : "왼쪽"}에 있는 것은 $t=${farRoot}$이지만, 축에서 이 $t$까지의 거리 ${Number.isInteger(Math.sqrt(k)) ? `$${Math.sqrt(k)}$` : `$${rootK}$`}가 $${q}$보다 작아 $${lines.c3}$를 만족하지 않으므로 버린다.`,
        `따라서 조건을 만족하는 $t$의 값은 $${t}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 정의역 · 식 · k 를 읽어 경우를 나누어 t 를 구한다.
    const { c, p, k } = readSlots(slots.map(String));
    const r = solve(c, p, k);
    need(!r.interval && Number.isInteger(r.t), "t 가 정수 하나가 아님");
    return res(num(r.t), [eq("M-m", num(r.D)), eq("t", num(r.t))]);
  },
});
