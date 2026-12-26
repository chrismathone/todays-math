/**
 * 5-27 한 점을 지나고 기울기가 음수인 직선과 두 축으로 둘러싸인 삼각형의 넓이가 S — 기울기의 합, 과정 (응용 · 서술형 · 그림
 * 없음). 설계 §2.
 *
 * 묶음 «좌표축과 넓이»(5-26 과 같은 판단: 두 절편으로 넓이를 세운다). 더해지는 판단: 기울기를 m 으로 두면 두 절편이 m 의 식이고,
 * m < 0 이면 x절편이 y절편을 −m 으로 나눈 값이라 두 절편의 부호가 같아 넓이가 ½ × (x절편) × (y절편) 이다(절댓값을 풀 필요가
 * 없다). 넓이의 식이 m 의 이차방정식이 되어 직선이 두 개이고, 두 근이 모두 음수임을 확인한 뒤 근과 계수의 관계로 합을 낸다.
 * 막을 오해: 한 절편을 부호째 곱해 넓이를 −½ × (x절편) × (y절편) 으로 놓는다(`drop`) · 넓이의 ½ 을 빠뜨린다 ·
 * (am − b)(b − am) 을 (am − b)² 으로 본다 · 두 근의 합의 부호를 바꾼다 — 채점 줄의 오류 칸이 글 그대로의 식을 적는다.
 *
 * 갈래: 점의 자리(제1 · 3사분면이면 넓이가 2ab 보다 커야 직선이 둘 · 제2 · 4사분면이면 늘 둘) × 두 근(유리수 · 무리수).
 * 같은 수: 점과 넓이 (a, b, S) — 원점 대칭 · x 와 y 의 맞바꿈(기울기가 음수인 채 남는 대칭) · (ka, kb, k²S) 의 배수.
 * 별책 높이(228.6mm): 채점 줄은 둘(넓이의 식과 이차방정식 · 두 근의 부호와 합)이다 — 셋으로 두면 296mm 였다.
 */
import { n, product, total, E } from "../../check";
import { spec, type Marked } from "../../spec";
import { close, denOf, ft, gcd, konst, num, pick, sg, term } from "./kit";

const KEY = "area-slopes";
type Args = [a: number, b: number, S: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const AREAS = Array.from({ length: 40 }, (_, i) => i + 1);

/** a²m² + 2(S − ab)m + b² = 0 의 계수와 판별식의 ¼ */
function quadOf(a: number, b: number, S: number) {
  const [A, B, C] = [a * a, 2 * (S - a * b), b * b];
  return { A, B, C, D4: (S - a * b) ** 2 - a * a * b * b };
}
const answerOf = (a: number, b: number, S: number) => (-2 * (S - a * b)) / (a * a);
const quadText = (A: number, B: number, C: number) => `${term(A, "m^2", true)}${term(B, "m", false)}${konst(C, false)}=0`;
const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
const keyOf = (...[a, b, S]: Args) => {
  const g = gcd(a, b);
  const [p, q, T] = S % (g * g) === 0 ? [a / g, b / g, S / (g * g)] : [a, b, S];
  const forms = [
    [p, q],
    [-p, -q],
    [q, p],
    [-q, -p],
  ].map(([u, v]) => `${u},${v},${T}`);
  return `G27:${forms.sort()[0]}`;
};
/** m 에 c 를 곱한 일차식의 글: `3-2m` · `-4+m` */
const linM = (c0: number, c1: number) => `${ft(c0)}${term(c1, "m", false)}`;
/** a − b/m 의 글 */
const xCut = (a: number, b: number) => `${ft(a)}${b > 0 ? "-" : "+"}\\dfrac{${Math.abs(b)}}{m}`;

export const areaSlopes = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "한 점을 지나고 두 축과 만드는 넓이가 주어진 두 직선의 기울기의 합",
  ability: "reasoning",
  plan: "기울기를 m으로 놓아 두 절편을 m의 식으로 나타내고, 두 절편의 부호가 같음을 보아 넓이의 식을 세운 뒤, m의 이차방정식의 두 근이 모두 음수임을 확인하고 근과 계수의 관계로 합을 구한다.",
  why: "두 절편으로 넓이를 세우는 판단에, 기울기가 음수이면 두 절편의 부호가 같다는 판단과 넓이의 식이 m의 이차방정식이 되어 근과 계수의 관계로 두 기울기를 함께 다루는 판단이 더해진다.",
  concepts: [7, 1],
  pre: [],
  bundle: "좌표축과 넓이",
  prompt: `점 $(@, @)$를 지나고 기울기가 음수인 직선 $l$과 $x$축 및 $y$축으로 둘러싸인 삼각형의 넓이가 $@$일 때, 이를 만족시키는 모든 직선 $l$의 기울기의 합을 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "점의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수, 넓이는 1 ~ 40 의 정수",
    when: "m 의 이차방정식이 서로 다른 두 실근을 가진다(제1 · 3사분면의 점이면 넓이가 2ab 보다 크다). 답은 분모 4 이하 · 절댓값 12 이하. 근이 유리수이면 분모 6 이하.",
    branch:
      "제1·3사분면의 점 · 두 근이 유리수 / 제1·3사분면의 점 · 두 근이 무리수 / 제2·4사분면의 점 · 두 근이 유리수 / 제2·4사분면의 점 · 두 근이 무리수",
    load: "이차방정식의 계수 100 이하",
    each: () => pick(R.flatMap((a) => R.flatMap((b) => AREAS.map((S): Args => [a, b, S]))), KEY, 6000),
    test: (a, b, S) => {
      const { B, D4 } = quadOf(a, b, S);
      if (D4 <= 0) return "직선이 두 개가 아니다";
      const v = answerOf(a, b, S);
      if (denOf(v) > 4 || Math.abs(v) > 12) return "답이 간단하지 않다";
      if (B > 100) return "계수가 크다";
      if (isSquare(D4) && denOf((-(S - a * b) + Math.sqrt(D4)) / (a * a)) > 6) return "근의 분모가 크다";
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 더해지는 판단(두 절편의 부호가 같다)을 빼면: 한 절편을 부호째 곱해 넓이를 −½ × (x절편) × (y절편) 으로 놓는다.
    //   −(a − b/m)(b − am) = 2S → a²m² − 2(S + ab)m + b² = 0 → 합 2(S + ab)/a²
    drop: (a, b, S) => `$${ft((2 * (S + a * b)) / (a * a))}$`,
    audit: (a, b, S) => {
      const { A, B, C, D4 } = quadOf(a, b, S);
      const roots = [-1, 1].map((s) => (-(S - a * b) + s * Math.sqrt(D4)) / A);
      // 다른 길: 근마다 직선을 세워 두 절편과 넓이를 다시 구한다.
      for (const m of roots) {
        if (m >= 0) return "근이 음수가 아니다";
        const X = a - b / m;
        const Y = b - a * m;
        if (!close(Math.abs(X * Y) / 2, S)) return "근으로 세운 직선의 넓이가 다르다";
        if (X * Y <= 0) return "두 절편의 부호가 다르다";
      }
      if (!close(roots[0]! + roots[1]!, answerOf(a, b, S))) return "두 근을 더한 값이 정답과 다르다";
      if (!close(A * roots[0]! ** 2 + B * roots[0]! + C, 0)) return "근이 이차방정식을 만족시키지 않는다";
      // 오류 칸을 글대로: ½ 을 빠뜨림 · (am − b)² 으로 봄 · 합의 부호를 바꿈 — 모두 정답과 달라야 한다.
      const v = answerOf(a, b, S);
      const slips = [(-(S - 2 * a * b)) / (a * a), (2 * (S + a * b)) / (a * a), -v];
      if (slips.some((w) => close(w, v))) return "오류로 구한 값이 정답과 같다";
      return false;
    },
  },
  make(a, b, S) {
    const { A, B, C, D4 } = quadOf(a, b, S);
    const v = answerOf(a, b, S);
    const quad = quadText(A, B, C);
    const line = `y${sg(-b)}=m(x${sg(-a)})`;
    const area = `\\dfrac{1}{2}\\left(${xCut(a, b)}\\right)(${linM(b, -a)})`;
    // (am − b)(b − am) = 2Sm 의 왼쪽
    const am = `${term(a, "m", true)}${konst(-b, false)}`;
    // 제곱할 일차식은 m 의 계수가 양수인 꼴로: (am − b)² = (|a|m − (a 의 부호)·b)²
    const sq = `${term(Math.abs(a), "m", true)}${konst(-Math.sign(a) * b, false)}`;
    const slipQuad = quadText(A, -2 * (S + a * b), C);
    const halfQuad = quadText(A, S - 2 * a * b, C);
    const roots = isSquare(D4)
      ? `$m=${ft((-(S - a * b) - Math.sqrt(D4)) / A)}$ 또는 $m=${ft((-(S - a * b) + Math.sqrt(D4)) / A)}$`
      : `$m=\\dfrac{${ft(-(S - a * b))}\\pm\\sqrt{${D4}}}{${A}}$`;
    // 별책 높이(228.6mm): 채점 줄은 둘(넓이의 식과 이차방정식 · 두 근의 부호와 합)이다. 세 줄로 두면 296mm 였다.
    // 서술형 틀은 풀이 줄을 다섯 이상 바란다 — 길잡이 · 판별식은 배점 없는 줄이다.
    const steps: (string | Marked)[] = [
      "기울기를 $m$으로 놓고 넓이의 식을 $m$의 이차방정식으로 세운다.",
      [
        `기울기를 $m$ $(m<0)$이라 하면 $l$은 $${line}$이고, $x$절편은 $${xCut(a, b)}$, $y$절편은 $${linM(b, -a)}$이다. $x$절편은 $y$절편을 $-m(>0)$으로 나눈 값이라 두 절편의 부호가 같으므로 $${area}=${S}$이다. 양변에 $2m$을 곱하면 $-(${sq})^2=${2 * S}m$, 즉 $${quad}$이다.`,
        "두 절편을 바르게 구했으나 넓이의 식이나 이차방정식에서 계산을 틀렸다.",
        `$y=mx+k$로 놓고 $k=${linM(b, -a)}$를 구해 두 절편 $-\\dfrac{k}{m}$, $k$로 세워도 된다.`,
        `$\\dfrac{1}{2}$을 빠뜨려 $${halfQuad}$을 세웠거나, $(${am})(${linM(b, -a)})$를 $(${sq})^2$으로 보아 $${slipQuad}$을 세웠다.`,
      ],
      `판별식은 $\\dfrac{D}{4}=${S - a * b}^2-${A}\\times ${C}=${D4}>0$이다.`,
      [
        `판별식이 양수이고 두 근의 곱 $\\dfrac{${C}}{${A}}$는 양수, 합은 음수이므로 두 근은 서로 다른 음수이다. 근과 계수의 관계에 의하여 기울기의 합은 $-\\dfrac{${B}}{${A}}=${ft(v)}$이다.`,
        "합을 바르게 구했으나 두 근이 서로 다른 음수인지 확인하지 않았다.",
        `근의 공식으로 구한 두 근 ${roots}이 모두 음수임을 보이고 더해도 된다.`,
        `두 근의 합을 $\\dfrac{${B}}{${A}}=${ft(-v)}$로 부호를 바꾸어 구했다.`,
      ],
      `따라서 모든 직선 $l$의 기울기의 합은 $${ft(v)}$이다.`,
    ];
    return {
      branch: `${a * b > 0 ? "제1·3사분면의 점" : "제2·4사분면의 점"} · 두 근이 ${isSquare(D4) ? "유리수" : "무리수"}`,
      slots: [a, b, S],
      answer: `$${ft(v)}$`,
      steps,
    };
  },
  check(slots) {
    const [a, b, S] = slots.map(num) as [number, number, number];
    if (a === 0 || b === 0 || S <= 0) throw Error("조건이 알맞지 않습니다.");
    // 다른 길: 직선을 x/p + y/q = 1 (pq = 2S > 0 — 기울기 −q/p 가 음수) 로 두면 aq + bp = pq = 2S 에서
    //   bp² − 2Sp + 2aS = 0 이고, 기울기 −q/p = −2S/p² 의 합은 −2S((p₁+p₂)² − 2p₁p₂)/(p₁p₂)².
    if (4 * S * S - 8 * a * b * S <= 0) throw Error("조건을 만족시키는 직선이 두 개가 아닙니다.");
    const [s1, s2] = [(2 * S) / b, (2 * a * S) / b];
    const sum = (-2 * S * (s1 * s1 - 2 * s2)) / (s2 * s2);
    const m = E("m");
    const { A, B, C } = quadOf(a, b, S);
    return {
      answer: `$${ft(sum)}$`,
      // 채점 줄마다: y절편과 m 의 이차식 · 기울기의 합
      facts: [
        [total(n(b), product(n(-a), m)), total(product(n(A), m, m), product(n(B), m), n(C))],
        [n(Math.round(sum * denOf(sum)), denOf(sum))],
      ],
    };
  },
});
