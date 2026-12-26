/**
 * 5-12 절편의 합이 주어지고 한 점을 지나는 두 직선 — 기울기의 합 · x절편의 합 (응용 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «절편»(5-10 과 같은 판단: 절편 꼴 x/p + y/q = 1). 더해지는 판단: x절편을 p 로 두면 y절편이 S − p 이고, 점을 넣은 식이
 * p 의 이차방정식 p² + (y₀ − x₀ − S)p + x₀S = 0 이 된다 — 조건에 맞는 직선이 두 개이고, 두 직선의 값을 근과 계수의 관계로
 * 한꺼번에 구한다(★ HC10209). 근이 정수가 아니면 직선 하나하나는 구하지 않는다.
 * 막을 오해: 한 직선만 · 근과 계수의 부호 · 기울기를 −(x절편)/(y절편) 으로 · 분모를 없앨 때 짝을 바꿈 — 오답 설명은 글 그대로
 * 다시 계산해 그 값에 닿는지 `audit` 가 본다.
 *
 * 갈래: 묻는 것(기울기의 합 · x절편의 합) × 두 x절편의 부호(같다 · 다르다).
 * 같은 수: 점과 합 (x₀, y₀, S) 를 같은 수로 곱하거나 모두 부호를 바꾼 것(원점 대칭)은 같은 문항이다. 한 (x₀, y₀, S) 는 묻는 것을
 * 바꿔 두 번 쓰지 않는다.
 */
import { E, n, product, total } from "../../check";
import { seat, signSafe } from "../../more";
import { spec, type Wrong } from "../../spec";
import {
  close,
  coefText,
  denOf,
  ft,
  gcd,
  konst,
  num,
  pick,
  sg,
  term,
  whole,
  wr,
} from "./kit";

const KEY = "intercept-sum";
/** 지나는 점 (x₀, y₀), 두 절편의 합 S, 묻는 것(0: 기울기의 합 · 1: x절편의 합) */
type Args = [x0: number, y0: number, S: number, ask: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const SUMS = [
  -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
];

/** p² + b·p + c = 0 의 b, c — x₀/p + y₀/(S − p) = 1 의 분모를 없앤 식 */
const quadOf = (x0: number, y0: number, S: number) => ({
  b: y0 - x0 - S,
  c: x0 * S,
});
const rootsOf = (b: number, c: number) => {
  const D = b * b - 4 * c;
  if (D <= 0) return null;
  const r = Math.sqrt(D);
  return [(-b - r) / 2, (-b + r) / 2] as const;
};
const quadText = (b: number, c: number) =>
  `p^2${term(b, "p", false)}${konst(c, false)}`;
/** 정답: 기울기 1 − S/p 의 합 = 2 − S(p₁ + p₂)/(p₁p₂) · x절편의 합 = p₁ + p₂ */
const answerOf = (...[x0, y0, S, ask]: Args) => {
  const { b, c } = quadOf(x0, y0, S);
  return ask === 0 ? 2 - (S * -b) / c : -b;
};

/** 오답마다 값 · 까닭 · 그 잘못을 근으로 따라간 값(`again`, 근이 실수가 아니면 null) */
function slips(...a: Args) {
  const [x0, y0, S, ask] = a;
  const { b, c } = quadOf(x0, y0, S);
  const roots = rootsOf(b, c)!;
  const sum = (f: (p: number) => number) => f(roots[0]) + f(roots[1]);
  // 분모를 없앨 때 x₀ 에 y절편이 아니라 x절편을 곱한 식: x₀p + y₀(S − p) = p(S − p) → p² + (x₀ − y₀ − S)p + y₀S = 0
  const [sb, sc] = [x0 - y0 - S, y0 * S];
  const sr = rootsOf(sb, sc);
  const sumSwap = (f: (p: number) => number) =>
    sr ? f(sr[0]) + f(sr[1]) : null;
  // 우변 p(S − p) 를 옮길 때 Sp 의 부호를 그대로: p² + (y₀ − x₀ + S)p + x₀S = 0
  const [gb, gc] = [y0 - x0 + S, x0 * S];
  const gr = rootsOf(gb, gc);
  // y절편을 p − S 로: x₀(p − S) + y₀p = p(p − S) → p² − (S + x₀ + y₀)p + x₀S = 0
  const [hb, hc] = [-(S + x0 + y0), x0 * S];
  const hr = rootsOf(hb, hc);
  const over = (
    r: readonly [number, number] | null,
    f: (p: number) => number,
  ) => (r ? f(r[0]) + f(r[1]) : null);
  const eq = `${quadText(b, c)}=0`;
  const cleared = `${coefText(x0)}(${ft(S)}-p)${term(y0, "p", false)}=p(${ft(S)}-p)`;
  const swapLine = `${coefText(x0)}p${term(y0, `(${ft(S)}-p)`, false)}=p(${ft(S)}-p)`;
  const signText = `$${cleared}$의 우변을 좌변으로 옮길 때 $${term(S, "p", true)}$의 부호를 바꾸지 않아 $${quadText(gb, gc)}=0$으로 정리했다.`;
  const flipText = `$y$절편을 $p${sg(-S)}$로 놓아 $\\dfrac{x}{p}+\\dfrac{y}{p${sg(-S)}}=1$로 구했다.`;
  if (ask === 0)
    return [
      {
        // 두 근의 합을 −b 가 아니라 b 로: 2 − S·b/c
        v: 2 - (S * b) / c,
        why: `이차방정식 $${eq}$에서 두 근의 합을 $p$의 계수 $${ft(b)}$ 그대로 놓았다.`,
        again: 2 - (S * -(roots[0] + roots[1])) / (roots[0] * roots[1]),
      },
      {
        v: (S * b) / c,
        why: `기울기 $${slopeOf(S)}$에서 두 직선의 $1$을 더하지 않고 $${partOf(S)}$끼리만 더했다.`,
        again: sum((p) => -S / p),
      },
      {
        // Σ −p/(S − p) = 2 − S(2S − σ)/((S − p₁)(S − p₂)) = 2 − (S − x₀ + y₀)/y₀
        v: 2 - (S - x0 + y0) / y0,
        why: `기울기의 분자와 분모를 바꾸어 $-\\dfrac{p}{${ft(S)}-p}$로 잡고 두 직선의 값을 더했다.`,
        again: sum((p) => -p / (S - p)),
      },
      {
        v: gr ? 2 - (S * -gb) / gc : NaN,
        why: signText,
        again: over(gr, (p) => 1 - S / p),
      },
      // y절편이 p − S 이면 기울기는 −(p − S)/p = S/p − 1
      {
        v: hr ? (S * -hb) / hc - 2 : NaN,
        why: flipText,
        again: over(hr, (p) => -(p - S) / p),
      },
      {
        v: -b,
        why: `두 직선의 기울기의 합이 아니라 $x$절편의 합 $${ft(-b)}$를 구했다.`,
        again: sum((p) => p),
      },
      {
        v: sr ? 2 - (S * -sb) / sc : NaN,
        why: `분모를 없앨 때 $${swapLine}$로 짝을 바꾸어 세운 이차방정식으로 기울기의 합을 구했다.`,
        again: sumSwap((p) => 1 - S / p),
      },
    ];
  return [
    {
      v: 2 * S + b,
      why: `두 직선의 $x$절편의 합이 아니라 $y$절편의 합을 구했다.`,
      again: sum((p) => S - p),
    },
    { v: gr ? -gb : NaN, why: signText, again: over(gr, (p) => p) },
    { v: hr ? -hb : NaN, why: flipText, again: over(hr, (p) => p) },
    {
      v: c,
      why: `이차방정식 $${eq}$에서 두 근의 합 대신 두 근의 곱 $${ft(c)}$를 구했다.`,
      again: roots[0] * roots[1],
    },
    {
      v: 2 - (S * -b) / c,
      why: `두 직선의 $x$절편의 합이 아니라 기울기의 합을 구했다.`,
      again: sum((p) => 1 - S / p),
    },
    {
      v: sr ? -sb : NaN,
      why: `분모를 없앨 때 $${swapLine}$로 짝을 바꾸어 세운 이차방정식의 두 근의 합을 구했다.`,
      again: sumSwap((p) => p),
    },
  ];
}
/** 기울기 −(S − p)/p 를 정리한 글: `1-\dfrac{7}{p}` · `1+\dfrac{6}{p}` */
/** «2 − |S| × …» 의 |S| × — 1 이면 쓰지 않는다 */
const times = (S: number) =>
  Math.abs(S) === 1 ? "" : `${Math.abs(S)}\\times `;
/** 2 ± |S| × w 를 셈 앞의 글로 — |S| 가 1 이면 2 ± w 를 바로 쓴다 */
const sumAt = (S: number, w: number) =>
  Math.abs(S) === 1
    ? `2${(S > 0 ? -w : w) < 0 ? "-" : "+"}${ft(Math.abs(w))}`
    : `2${S > 0 ? "-" : "+"}${Math.abs(S)}\\times ${wr(w)}`;
const slopeOf = (S: number) =>
  S > 0 ? `1-\\dfrac{${S}}{p}` : `1+\\dfrac{${-S}}{p}`;
/** 그 가운데 p 가 든 쪽: `-\dfrac{7}{p}` · `\dfrac{6}{p}` */
const partOf = (S: number) =>
  S > 0 ? `-\\dfrac{${S}}{p}` : `\\dfrac{${-S}}{p}`;
const distinct = (...a: Args) => {
  const v = answerOf(...a);
  // 정답과 부호만 다른 값은 `signSafe` 가 빼므로 처음부터 센 값에 넣어 둔다.
  const seen = [v, -v];
  return slips(...a).filter(
    (w) =>
      Number.isFinite(w.v) &&
      w.again !== null &&
      denOf(w.v) <= 6 &&
      Math.abs(w.v) <= 20 &&
      !seen.some((s) => close(s, w.v)) &&
      seen.push(w.v),
  );
};
const keyOne = (x0: number, y0: number, S: number) => {
  const g = gcd(gcd(x0, y0), S);
  const t = [x0 / g, y0 / g, S / g];
  const s = Math.sign(t.find((v) => v !== 0)!);
  return `D12:${t.map((v) => v * s).join(",")}`;
};
/** 직선 y=x 에 대칭이동한 것(점의 두 좌표를 맞바꿈 — 절편의 합은 그대로)도 같은 두 직선이다(재검토 HC20105b-5). */
const keyOf = (...[x0, y0, S]: Args) =>
  [keyOne(x0, y0, S), keyOne(y0, x0, S)].sort()[0]!;

export const interceptSum = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "절편의 합이 주어지고 한 점을 지나는 두 직선",
  ability: "calculation",
  plan: "x절편을 p로 놓으면 y절편은 S-p이고, 직선 x/p+y/(S-p)=1에 점을 넣어 p의 이차방정식을 세운 뒤, 근과 계수의 관계로 두 직선의 값을 함께 구한다.",
  why: "절편 꼴로 직선을 세우는 판단에, 절편의 합 조건이 p의 이차방정식이 되어 직선이 두 개이고 근과 계수의 관계로 함께 구하는 판단이 더해진다.",
  concepts: [3],
  pre: [],
  bundle: "절편",
  prompt: [
    `점 $(@, @)$를 지나고 $x$절편과 $y$절편의 합이 $@$인 직선은 두 개 있다. 두 직선의 기울기의 합은?`,
    `점 $(@, @)$를 지나고 $x$절편과 $y$절편의 합이 $@$인 직선은 두 개 있다. 두 직선의 $x$절편의 합은?`,
  ],
  args: [],
  more: {
    domain:
      "점의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수, 절편의 합 S 는 0 이 아닌 -10 ~ 10 의 정수",
    when: "p 의 이차방정식이 서로 다른 두 실근을 가진다(근은 0 도 S 도 아니다 — 점이 축 위에 있지 않으므로). 답이 0 이 아니고 분모 6 이하. 서로 다른 오답이 넷이다.",
    branch:
      "기울기의 합 · 두 x절편의 부호가 같다 / 기울기의 합 · 두 x절편의 부호가 다르다 / x절편의 합 · 두 x절편의 부호가 같다 / x절편의 합 · 두 x절편의 부호가 다르다",
    load: "답의 절댓값 10 이하",
    each: () =>
      pick(
        R.flatMap((x0) =>
          R.flatMap((y0) =>
            SUMS.flatMap((S) => [0, 1].map((ask): Args => [x0, y0, S, ask])),
          ),
        ),
        KEY,
        6000,
      ),
    test: (...a) => {
      const [x0, y0, S] = a;
      const { b, c } = quadOf(x0, y0, S);
      const roots = rootsOf(b, c);
      if (!roots) return "직선이 두 개가 아니다";
      if (!whole(roots[0]) && close(Math.sqrt(b * b - 4 * c) % 1, 0))
        return "근이 분수";
      const v = answerOf(...a);
      if (close(v, 0) || denOf(v) > 6 || Math.abs(v) > 10)
        return "답이 간단하지 않다";
      if (close(b, 0)) return "x절편의 합이 0";
      if (distinct(...a).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 더해지는 판단(직선이 두 개 · 근과 계수)을 빼면: 근이 정수면 한 직선만 답하고, 아니면 두 근의 곱으로 값을 낸다.
    drop: (...a) => {
      const [x0, y0, S, ask] = a;
      const { b, c } = quadOf(x0, y0, S);
      const roots = rootsOf(b, c)!;
      if (whole(roots[1]))
        return `$${ft(ask === 0 ? 1 - S / roots[1] : roots[1])}$`;
      return `$${ft(c)}$`;
    },
    audit: (...a) => {
      const [x0, y0, S, ask] = a;
      const { b, c } = quadOf(x0, y0, S);
      const roots = rootsOf(b, c)!;
      // 다른 길: 두 근으로 직선을 하나씩 세워 값을 더한다. 근이 점을 지나는 직선을 주는지도 본다.
      for (const p of roots)
        if (!close(x0 / p + y0 / (S - p), 1))
          return "근으로 세운 직선이 점을 지나지 않는다";
      const alt =
        ask === 0
          ? roots.reduce((s, p) => s + (1 - S / p), 0)
          : roots[0] + roots[1];
      if (!close(alt, answerOf(...a)))
        return "직선마다 더한 값이 정답과 다르다";
      for (const w of distinct(...a))
        if (w.again === null || !close(w.again, w.v))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      return false;
    },
  },
  make(...a) {
    const [x0, y0, S, ask] = a;
    const { b, c } = quadOf(x0, y0, S);
    const v = answerOf(...a);
    const wrong: Wrong[] = distinct(...a).map((w) => [ft(w.v), w.why]);
    const D = b * b - 4 * c;
    const sumLine =
      ask === 0
        ? `기울기는 $-\\dfrac{${ft(S)}-p}{p}=${slopeOf(S)}$이므로 두 직선의 기울기의 합은 $2${S > 0 ? "-" : "+"}${times(S)}\\dfrac{p_1+p_2}{p_1p_2}=${sumAt(S, -b / c)}=${ft(v)}$이다.`
        : `따라서 두 직선의 $x$절편의 합은 $p_1+p_2=${ft(v)}$이다.`;
    return signSafe(
      {
        branch: `${ask === 0 ? "기울기의 합" : "x절편의 합"} · 두 x절편의 부호가 ${c > 0 ? "같다" : "다르다"}`,
        form: ask,
        slots: [x0, y0, S],
        answer: `$${ft(v)}$`,
        steps: [
          `직선의 $x$절편을 $p$라 하면 $y$절편은 $${ft(S)}-p$이므로 직선의 방정식은 $\\dfrac{x}{p}+\\dfrac{y}{${ft(S)}-p}=1$이다.`,
          `점 $(${ft(x0)}, ${ft(y0)})$를 지나므로 분모를 없애면 $${coefText(x0)}(${ft(S)}-p)${term(y0, "p", false)}=p(${ft(S)}-p)$이고, 정리하면 $${quadText(b, c)}=0$이다.`,
          `판별식이 $${wr(b)}^2-4\\times ${wr(c)}=${ft(D)}>0$이므로 서로 다른 두 실근 $p_1$, $p_2$가 있다. $p=0$, $p=${ft(S)}$를 넣은 좌변의 값은 $${ft(c)}$, $${ft(y0 * S)}$로 $0$이 아니므로 두 근은 모두 직선의 $x$절편이 되어, 조건에 맞는 직선은 두 개이다.`,
          `근과 계수의 관계에 의하여 $p_1+p_2=${ft(-b)}$, $p_1p_2=${ft(c)}$이다.`,
          sumLine,
        ],
        wrong,
      },
      seat(a),
    );
  },
  check(slots, form) {
    const [x0, y0, S] = slots.map(num) as [number, number, number];
    // 다른 길: 기울기를 m 으로 두고 y − y₀ = m(x − x₀) 의 두 절편 x₀ − y₀/m, y₀ − m x₀ 의 합이 S 인 m 의 식
    //   x₀ − y₀/m + y₀ − m x₀ = S → x₀ m² + (S − x₀ − y₀) m + y₀ = 0
    const [A2, A1, A0] = [x0, S - x0 - y0, y0];
    if (A1 * A1 - 4 * A2 * A0 <= 0)
      throw Error("조건에 맞는 직선이 두 개가 아닙니다.");
    const slopeSum = -A1 / A2;
    // 두 x절편 x₀ − y₀/m 의 합 = 2x₀ − y₀(m₁ + m₂)/(m₁m₂)
    const xSum = 2 * x0 - (y0 * slopeSum) / (A0 / A2);
    // 두 근의 합만으로는 점과 합을 바꾼 발문을 못 가르므로, 해설에 p 의 이차식 전체가 있어야 한다.
    const p = E("p");
    const { b, c } = quadOf(x0, y0, S);
    const f = total(product(p, p), product(n(b), p), n(c));
    return { answer: `$${ft(form === 0 ? slopeSum : xSum)}$`, facts: [[f]] };
  },
});
