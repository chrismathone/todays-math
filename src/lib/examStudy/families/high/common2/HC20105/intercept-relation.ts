/**
 * 5-13 절편의 관계와 한 점으로 정한 모든 직선 (심화하 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «절편»(5-10 과 같은 판단: 절편 꼴 x/X + y/Y = 1). 판단 둘:
 * ① 절편의 관계를 경우로 — 절댓값의 비가 주어지면 부호가 같은 경우와 반대인 경우 둘이다.
 * ② 원점을 지나는 직선은 두 절편이 모두 0 이라 그 관계를 만족하는데, 절편 꼴로는 적히지 않는다 — 따로 더한다(`drop`).
 *
 * 설계에서 바꾼 것: 갈래 «절댓값이 같다»는 «절댓값의 비가 k(k ≠ 1)»로 둔다. 비가 1 이면 두 경우의 기울기 −1 · 1 이 합에서도
 * 곱에서도 서로 지워져, 한 경우를 빠뜨려도 답이 맞는다. 묻는 것: 절댓값의 비는 기울기의 곱(합이면 ±k 가 지워진다),
 * k배 · 합이 0 은 기울기의 합.
 * 갈래: 절댓값의 비(직선 셋) / y절편이 x절편의 k배(직선 둘) / 두 절편의 합이 0(직선 둘).
 * 같은 수: 관계 · k · 점의 두 좌표의 비 q/p(점을 원점에서 늘이거나 대칭으로 옮기면 같은 문항).
 */
import { seat, signSafe } from "../../more";
import { spec, type Wrong } from "../../spec";
import { close, denOf, ft, gcd, num, pick, survivors, wr } from "./kit";

const KEY = "intercept-relation";
/** 관계(0 절댓값의 비 · 1 k배 · 2 합이 0), 점 (p, q), k(관계 2 는 −1) */
type Args = [rel: number, p: number, q: number, k: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const BRANCH = ["절댓값의 비(직선 셋)", "y절편이 x절편의 k배(직선 둘)", "두 절편의 합이 0(직선 둘)"] as const;

/** 절편 꼴로 적히는 직선의 기울기(관계 0 은 둘) */
const cutSlopes = (rel: number, k: number) => (rel === 0 ? [-k, k] : [-k]);
const answerOf = (rel: number, p: number, q: number, k: number) => {
  const all = [...cutSlopes(rel, k), q / p];
  return rel === 0 ? all.reduce((s, v) => s * v, 1) : all.reduce((s, v) => s + v, 0);
};
function slips(...[rel, p, q, k]: Args) {
  const o = q / p;
  const fold = (vs: number[]) => (rel === 0 ? vs.reduce((s, v) => s * v, 1) : vs.reduce((s, v) => s + v, 0));
  const word = rel === 0 ? "곱" : "합";
  const origin = { v: fold(cutSlopes(rel, k)), why: `원점을 지나는 직선(두 절편이 모두 $0$)을 빠뜨리고 절편 꼴의 직선만으로 기울기의 ${word}을 구했다.` };
  const flip = { v: fold([...cutSlopes(rel, k), p / q]), why: `원점을 지나는 직선의 기울기를 $\\dfrac{${p}}{${q}}$로 거꾸로 구했다.` };
  if (rel === 0)
    return [
      origin,
      { v: -k * o, why: `두 절편의 부호가 반대인 경우를 빠뜨리고 기울기 $${ft(-k)}$, $${ft(o)}$의 곱을 구했다.` },
      { v: k * o, why: `두 절편의 부호가 같은 경우를 빠뜨리고 기울기 $${ft(k)}$, $${ft(o)}$의 곱을 구했다.` },
      flip,
      { v: (-1 / (k * k)) * o, why: `절댓값의 비를 거꾸로 읽어 기울기를 $${ft(-1 / k)}$, $${ft(1 / k)}$로 잡았다.` },
    ];
  return [
    origin,
    { v: o, why: `원점을 지나는 직선 하나만 답에 넣었다.` },
    flip,
    // y절편이 x절편의 k배인데 x절편을 y절편의 k배로 읽음: x/(kY) + y/Y = 1 → 기울기 −1/k
    { v: o - 1 / k, why: `x절편이 y절편의 $${ft(k)}$배라고 거꾸로 읽어 절편 꼴의 직선의 기울기를 $${ft(-1 / k)}$로 잡았다.` },
    {
      v: o + k,
      why:
        k === -1
          ? `절편 꼴의 직선 $x-y=X$의 기울기를 $-1$로 부호를 바꾸어 잡았다.`
          : `절편 꼴의 직선 $${ft(k)}x+y=${ft(k)}X$의 기울기를 $${ft(k)}$로 부호를 바꾸어 잡았다.`,
    },
  ];
}
const distinct = (...a: Args) => {
  const v = answerOf(...a);
  const seen = [v, -v];
  return slips(...a).filter(
    (w) => denOf(w.v) <= 12 && Math.abs(w.v) <= 40 && !seen.some((s) => close(s, w.v)) && seen.push(w.v) > 0,
  );
};
const keyOf = (...[rel, p, q, k]: Args) => {
  const g = gcd(p, q);
  let [u, w, kk] = [p / g, q / g, k];
  // 원점 대칭은 그대로, x축 대칭은 q/p 와 k 의 부호를 함께 바꾼다(관계 0 은 k 의 부호가 뜻이 없다).
  if (u < 0) [u, w] = [-u, -w];
  if (w < 0) [w, kk] = [-w, rel === 0 ? kk : -kk];
  return `D13:${rel}:${u},${w}:${kk}`;
};
const relText = (rel: number, k: number) =>
  rel === 0
    ? `$y$절편의 절댓값이 $x$절편의 절댓값의 $${k}$배인`
    : rel === 1
      ? `$y$절편이 $x$절편의 $${k}$배인`
      : `$x$절편과 $y$절편의 합이 $0$인`;

function build(...a: Args) {
  const [rel, p, q, k] = a;
  const o = q / p;
  const v = answerOf(...a);
  const wrong: Wrong[] = distinct(...a).map((w) => [ft(w.v), w.why]);
  const cut = (kk: number) => {
    // x/X + y/(kk·X) = 1 → kk·x + y = kk·X, 점 (p, q) 를 넣으면 X = p + q/kk
    const X = p + q / kk;
    if (kk === -1)
      return `$x$절편을 $X$라 하면 $y$절편은 $-X$이므로 $\\dfrac{x}{X}-\\dfrac{y}{X}=1$, 즉 $x-y=X$이고, 점 $(${p}, ${q})$를 지나므로 $X=${ft(X)}$이다. 이 직선의 기울기는 $1$이다.`;
    return `$y$절편이 $x$절편의 $${ft(kk)}$배이면 $\\dfrac{x}{X}+\\dfrac{y}{${ft(kk)}X}=1$, 즉 $${ft(kk)}x+y=${ft(kk)}X$이고, 점 $(${p}, ${q})$를 지나므로 $X=${ft(X)}$이다. 이 직선의 기울기는 $${ft(-kk)}$이다.`;
  };
  const steps =
    rel === 0
      ? [
          `두 절편이 $0$이 아니면 $y$절편은 $x$절편의 $${k}$배이거나 $${-k}$배이다.`,
          cut(k),
          cut(-k),
          `두 절편이 모두 $0$이면 직선은 원점을 지나고, 이때도 조건을 만족시킨다. 원점과 점 $(${p}, ${q})$를 지나므로 기울기는 $${ft(o)}$이다.`,
          `세 직선은 서로 다르므로 모든 직선의 기울기의 곱은 $${ft(-k)}\\times ${wr(k)}\\times ${wr(o)}=${ft(v)}$이다.`,
        ]
      : [
          rel === 1 ? `두 절편이 $0$이 아닌 경우를 먼저 본다.` : `두 절편이 $0$이 아니면 $y$절편은 $x$절편의 $-1$배이다.`,
          cut(k),
          `두 절편이 모두 $0$이면 직선은 원점을 지나고, 이때도 조건을 만족시킨다. 원점과 점 $(${p}, ${q})$를 지나므로 기울기는 $${ft(o)}$이다.`,
          `두 직선은 서로 다르므로 모든 직선의 기울기의 합은 $${ft(-k)}+${wr(o)}=${ft(v)}$이다.`,
        ];
  return signSafe(
    {
      branch: BRANCH[rel]!,
      form: rel,
      slots: rel === 2 ? [p, q] : [p, q, k],
      answer: `$${ft(v)}$`,
      steps,
      wrong,
    },
    seat(a),
  );
}

export const interceptRelation = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "절편의 관계와 한 점으로 정한 모든 직선",
  ability: "reasoning",
  plan: "두 절편이 0이 아닌 경우는 절편 꼴로 관계를 경우마다 세우고, 두 절편이 모두 0인 원점을 지나는 직선도 조건을 만족시키는지 따로 본다.",
  why: "절편 꼴로 직선을 세우는 판단에, 절댓값의 관계를 부호로 나누는 판단과 절편 꼴로 적히지 않는 원점을 지나는 직선을 더하는 판단이 더해진다.",
  concepts: [3],
  pre: [],
  bundle: "절편",
  prompt: [
    `점 $(@, @)$를 지나고 ${relText(0, 0).replace("$0$", "$@$")} 모든 직선의 기울기의 곱은?`,
    `점 $(@, @)$를 지나고 ${relText(1, 0).replace("$0$", "$@$")} 모든 직선의 기울기의 합은?`,
    `점 $(@, @)$를 지나고 ${relText(2, 0)} 모든 직선의 기울기의 합은?`,
  ],
  args: [],
  more: {
    domain: "점의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수, k 는 절댓값의 비이면 2 · 3, k배이면 ±2 · ±3",
    when: "원점을 지나는 직선이 절편 꼴의 직선과 겹치지 않는다(q/p ≠ ±k). 답은 0 이 아니고 분모 6 이하. 서로 다른 오답이 넷이고, 부호만 보고 지워도 정답을 포함해 둘 이상이 남는다.",
    branch: "절댓값의 비(직선 셋) / y절편이 x절편의 k배(직선 둘) / 두 절편의 합이 0(직선 둘)",
    load: "답의 절댓값 20 이하",
    each: () =>
      pick(
        [0, 1, 2].flatMap((rel) =>
          (rel === 0 ? [2, 3] : rel === 1 ? [-3, -2, 2, 3] : [-1]).flatMap((k) =>
            R.flatMap((p) => R.map((q): Args => [rel, p, q, k])),
          ),
        ),
        KEY,
      ),
    test: (...a) => {
      const [rel, p, q, k] = a;
      const o = q / p;
      if (cutSlopes(rel, k).some((s) => close(s, o))) return "원점을 지나는 직선이 절편 꼴의 직선과 겹친다";
      if (rel === 0 && close(Math.abs(o), k)) return "원점을 지나는 직선이 절편 꼴의 직선과 겹친다";
      if (p === q || p === -q) return "점이 y=±x 위";
      const v = answerOf(...a);
      if (close(v, 0) || denOf(v) > 6 || Math.abs(v) > 20) return "답이 간단하지 않다";
      if (distinct(...a).length < 4) return "서로 다른 오답이 넷이 안 된다";
      if (survivors(build(...a), (w) => Math.sign(w) === Math.sign(v)) < 2) return "부호만 보면 정답 하나가 남는다";
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 더해지는 판단(원점을 지나는 직선)을 빼면: 절편 꼴의 직선만으로 곱 · 합을 낸다.
    drop: (...a) => {
      const [rel, , , k] = a;
      const s = cutSlopes(rel, k);
      return `$${ft(rel === 0 ? s.reduce((x, y) => x * y, 1) : s.reduce((x, y) => x + y, 0))}$`;
    },
    audit: (...a) => {
      const [rel, p, q, k] = a;
      // 다른 길: 기울기 m 인 직선 y − q = m(x − p) 의 두 절편 X = p − q/m, Y = q − mp 가 관계를 만족하는 m 을 모두 찾는다.
      const ms: number[] = [];
      for (let num6 = -720; num6 <= 720; num6++) {
        const m = num6 / 60;
        if (close(m, 0)) continue;
        const X = p - q / m;
        const Y = q - m * p;
        const okRel =
          rel === 0 ? close(Math.abs(Y), k * Math.abs(X)) : rel === 1 ? close(Y, k * X) : close(X + Y, 0);
        if (okRel) ms.push(m);
      }
      const want = [...cutSlopes(rel, k), q / p].sort((x, y) => x - y);
      if (ms.length !== want.length || ms.some((m, i) => !close(m, want[i]!))) return "다른 길로 찾은 기울기가 다르다";
      for (const w of distinct(...a)) if (close(w.v, answerOf(...a))) return `오답이 정답과 같다: ${w.why}`;
      return false;
    },
  },
  make: build,
  check(slots, form) {
    const v = slots.map(num);
    const [p, q] = [v[0]!, v[1]!];
    const k = form === 2 ? -1 : v[2]!;
    if (p === 0 || q === 0) throw Error("점이 축 위에 있습니다.");
    // 다른 길: 절편 꼴의 직선은 기울기 −(Y/X) 이므로 관계에서 바로 정하고, 원점을 지나는 직선의 기울기 q/p 를 더한다.
    const slopes = form === 0 ? [-k, k, q / p] : [-k, q / p];
    if (new Set(slopes.map((s) => s.toFixed(9))).size !== slopes.length) throw Error("직선이 겹칩니다.");
    const value = form === 0 ? slopes.reduce((x, y) => x * y, 1) : slopes.reduce((x, y) => x + y, 0);
    return { answer: `$${ft(value)}$`, facts: [] };
  },
});
