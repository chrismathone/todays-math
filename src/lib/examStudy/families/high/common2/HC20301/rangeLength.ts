/**
 * 심화상 · 단답형 (통합 — HC10212 제한된 범위에서 이차함수의 최대 · 최소) — 정의역 t ≤ x ≤ t+d 가 움직일 때
 * f(x)=x²−2px 의 치역 {y | m ≤ y ≤ M} 에서 M−m=k 가 되는 모든 실수 t 의 값의 곱.
 * 결정적인 판단(셋 이상): 축 x=p 가 정의역의 왼쪽 밖 · 오른쪽 밖 · 안인 경우로 나누고, 안이면 축에서 더 먼 끝이 최댓값을
 * 주므로 다시 둘로 나눈다. 경우마다 얻은 t 가 그 경우의 조건에 맞는지 확인해 버린다.
 *   k > d² 이면 단조인 두 경우에서 하나씩 남고 축이 안인 두 경우는 버려진다. d²/4 < k < d² 이면 거꾸로다.
 * 합을 묻지 않는 까닭: 남는 두 t 는 늘 축에 대칭인 두 정의역이라 합이 2p−d 로 k 와 상관없다(칸 바꾸기 검사). 곱을 묻는다.
 * 흔한 오해 «경우의 조건과 견주지 않는다»(넷을 모두 답으로)는 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { fracText, polyText, rootText, steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";
const QMAX = "h1-02-12-c1";

/** 축 p, 정의역의 길이 d, M−m=k */
type A = [p: number, d: number, k: number];
const fText = (p: number) => polyText([1, -2 * p, 0]);
const sq = (p: number) => `(x${p > 0 ? "-" : "+"}${Math.abs(p)})^2`;
const signed = (v: number) => (v ? (v > 0 ? `+${v}` : `${v}`) : "");
type Cand = { t: number; tex: string; keep: boolean };
/** 네 경우의 t(값 · 글)와 그 경우의 조건에 맞는가 */
function cands(p: number, d: number, k: number) {
  const r = Math.sqrt(k);
  const rt = rootText(k);
  const c1 = {
    t: p + (k - d * d) / (2 * d),
    tex: fracText(2 * d * p + k - d * d, 2 * d),
  };
  const c2 = {
    t: p - (k + d * d) / (2 * d),
    tex: fracText(2 * d * p - k - d * d, 2 * d),
  };
  const c3a = {
    t: p - r,
    tex: Number.isInteger(r) ? `${p - r}` : `${p ? p : ""}-${rt}`,
  };
  const c3b = {
    t: p - d + r,
    tex: Number.isInteger(r) ? `${p - d + r}` : p - d ? `${p - d}+${rt}` : rt,
  };
  const list: Cand[] = [
    { ...c1, keep: c1.t >= p - 1e-9 },
    { ...c2, keep: c2.t + d <= p + 1e-9 },
    { ...c3a, keep: c3a.t > p - d + 1e-9 && c3a.t <= p - d / 2 + 1e-9 },
    { ...c3b, keep: c3b.t > p - d / 2 + 1e-9 && c3b.t < p - 1e-9 },
  ];
  return list;
}
const product = (ts: readonly number[]) => ts.reduce((u, v) => u * v, 1);
function readSlots([dt, ft, kt]: readonly string[]) {
  const f = /^x\^2([+-]\d*)x$/.exec(String(ft).trim());
  if (
    !f ||
    !/^\d+$/.test(String(dt).trim()) ||
    !/^\d+$/.test(String(kt).trim())
  )
    throw Error(`칸을 읽지 못했다: ${dt} ${ft} ${kt}`);
  const b = f[1] === "-" ? -1 : f[1] === "+" ? 1 : Number(f[1]);
  return { p: -b / 2, d: Number(dt), k: Number(kt) };
}
const solveSlots = (slots: readonly string[]) => {
  const { p, d, k } = readSlots(slots);
  need(d > 0 && k > 0, "길이");
  return cands(p, d, k)
    .filter((c) => c.keep)
    .map((c) => c.t.toFixed(9))
    .join(",");
};
const PROMPT =
  "실수 $t$에 대하여 정의역이 $\\{x\\mid t\\le x\\le t+@\\}$인 함수 $f(x)=@$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M-m=@$이 되도록 하는 모든 실수 $t$의 값의 곱을 구하시오.";

export const rangeLength = spec<A>({
  key: "moving-interval-range-length",
  format: "단답형",
  difficulty: "심화상",
  title: "움직이는 정의역에서 치역의 최댓값과 최솟값의 차",
  ability: "reasoning",
  plan: "축 x=p 가 정의역의 왼쪽 밖 · 오른쪽 밖 · 안인 경우로 나누고, 안이면 축에서 더 먼 끝으로 다시 나누어 M−m 의 식을 세운다. 얻은 t 가 경우의 조건에 맞는지 확인한다.",
  why: "최댓값과 최솟값을 주는 x 는 축과 정의역의 자리에 따라 바뀐다 — 축이 정의역 밖이면 두 끝이, 안이면 꼭짓점과 축에서 더 먼 끝이 준다. 그래서 경우가 넷이고, 경우마다의 조건으로 버릴 값을 가린다.",
  concepts: [3],
  pre: [VALUE, QMAX],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "축 p 는 −3 ~ 3 에서 0 이 아님, 정의역의 길이 d 는 1 ~ 6, k 는 d²+2dj(j=1 ~ 3) 또는 r²(d/2 < r < d)",
    when: "남는 t 가 두 개이고 둘 다 정수, 곱이 0 이 아니고 t 의 절댓값이 10 이하이다. 경우의 조건과 견주지 않은 풀이의 답이 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "축이 정의역 밖인 두 경우가 남음 / 축이 정의역 안인 두 경우가 남음",
    load: "t 의 절댓값 10 이하",
    each: () => {
      const out: A[] = [];
      for (const p of [-3, -2, -1, 1, 2, 3])
        for (let d = 1; d <= 6; d++) {
          for (let j = 1; j <= 3; j++) out.push([p, d, d * d + 2 * d * j]);
          for (let r = Math.floor(d / 2) + 1; r < d; r++)
            out.push([p, d, r * r]);
        }
      return out;
    },
    test: (p, d, k) => {
      const cs = cands(p, d, k);
      const kept = cs.filter((c) => c.keep);
      const ans = product(kept.map((c) => c.t));
      const slots = [String(d), fText(p), String(k)];
      return (
        (kept.length !== 2 && "남는 t 가 둘이 아님") ||
        (kept.some((c) => !Number.isInteger(c.t)) && "남는 t 가 정수가 아님") ||
        (kept.some((c) => Math.abs(c.t) > 10) && "t 가 큼") ||
        (!ans && "답이 0") ||
        (Math.abs(product(cs.map((c) => c.t)) - ans) < 1e-9 &&
          "견주지 않아도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (...args) => args.join("|"),
    // x 로 옮기면(축 p 를 바꾸면) 같은 판단이다 — 정의역의 길이와 k 만 남긴다. 좌우를 뒤집어도 같다.
    same: (_p, d, k) => [`h2f1:rangelength:${d}|${k}`],
    count: 10,
  },
  make(p, d, k) {
    const [c1, c2, c3a, c3b] = cands(p, d, k);
    const kept = [c1, c2, c3a, c3b].filter((c) => c.keep);
    const ans = product(kept.map((c) => c.t));
    const outer = c1.keep;
    const lin1 = `${2 * d}t${signed(d * d - 2 * p * d)}`;
    const lin2 = `${-2 * d}t${signed(2 * p * d - d * d)}`;
    const shift = (v: number) => (v ? `(t${signed(v)})^2` : "t^2");
    const half = fracText(2 * p - d, 2);
    const verdict = (c: Cand, cond: string) =>
      c.keep
        ? `$t=${c.tex}$는 $${cond}$를 만족한다`
        : `$t=${c.tex}$는 $${cond}$를 만족하지 않으므로 버린다`;
    return {
      branch: outer
        ? "축이 정의역 밖인 두 경우가 남음"
        : "축이 정의역 안인 두 경우가 남음",
      slots: [String(d), fText(p), String(k)],
      answer: `$${ans}$`,
      steps: [
        `$f(x)=${sq(p)}-${p * p}$이므로 그래프의 축은 직선 $x=${p}$이고, 최댓값과 최솟값을 주는 $x$는 축과 정의역 $t\\le x\\le t+${d}$의 자리에 따라 다르다.`,
        `(i) $t\\ge ${p}$일 때, 정의역에서 $f(x)$는 증가하므로 $M-m=f(t+${d})-f(t)=${lin1}$이다. $${lin1}=${k}$에서 $t=${c1.tex}$이고, ${verdict(c1, `t\\ge ${p}`)}.`,
        `(ii) $t+${d}\\le ${p}$, 곧 $t\\le ${p - d}$일 때, 정의역에서 $f(x)$는 감소하므로 $M-m=f(t)-f(t+${d})=${lin2}$이다. $${lin2}=${k}$에서 $t=${c2.tex}$이고, ${verdict(c2, `t\\le ${p - d}`)}.`,
        `(iii) $${p - d}<t<${p}$일 때, 축이 정의역 안에 있으므로 $m=f(${p})=${-p * p}$이고, $M$은 축에서 더 먼 끝의 함숫값이다. 축에서 두 끝까지의 거리가 같아지는 것은 $t=${half}$일 때이다.`,
        `$t\\le ${half}$이면 $t$가 더 멀어 $M-m=f(t)-f(${p})=${shift(-p)}$이다. $${shift(-p)}=${k}$에서 $t<${p}$인 것은 $t=${c3a.tex}$이고, ${verdict(c3a, `${p - d}<t\\le ${half}`)}.`,
        `$t>${half}$이면 $t+${d}$가 더 멀어 $M-m=f(t+${d})-f(${p})=${shift(d - p)}$이다. $${shift(d - p)}=${k}$에서 $t+${d}>${p}$인 것은 $t=${c3b.tex}$이고, ${verdict(c3b, `${half}<t<${p}`)}.`,
        `따라서 조건을 만족하는 $t$는 $${kept[0].tex}$, $${kept[1].tex}$이고 그 곱은 $${wrap(kept[0].t)}\\times ${wrap(kept[1].t)}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 길이 · 식 · k 를 읽어 네 경우의 t 를 구하고 조건에 맞는 것만 곱한다.
    const { p, d, k } = readSlots(slots.map(String));
    const kept = cands(p, d, k).filter((c) => c.keep);
    need(
      kept.length === 2 && kept.every((c) => Number.isInteger(c.t)),
      "남는 t 가 정수 둘이 아님",
    );
    return res(num(product(kept.map((c) => c.t))), [
      eq("t", num(kept[0].t)),
      eq("t", num(kept[1].t)),
    ]);
  },
});
