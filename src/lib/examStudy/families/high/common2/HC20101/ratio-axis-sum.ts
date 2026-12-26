/**
 * 1-21 두 점까지의 거리의 비가 k:1 인 축 위의 모든 점의 좌표의 합 (심화하 · 단답형 · 그림 없음). 설계 §1 #21.
 *
 * 판단 둘: ① PA:PB=k:1 을 PA=k·PB 로 읽고 양변이 양수이므로 제곱하여 PA²=k²·PB² 의 이차방정식을 세운다(비의 제곱).
 * ② 이 이차방정식의 판별식이 양수임을 보여 점이 두 개임을 확인하고, 근을 구하지 않고 근과 계수의 관계로 합을 구한다
 * (근이 무리수인 갈래에서는 근을 구해 더하는 길이 길다).
 * 갈래: 두 근이 정수 / 두 근이 정수가 아닌 유리수 / 두 근이 무리수.
 *
 * 같은 수: 축 위의 점까지의 거리는 축을 따른 평행이동 · 한 점을 축에 대해 뒤집기 · 축에 수직인 직선에 대한 대칭 · 배수 ·
 * 두 축의 맞바꿈을 견딘다 — 남는 것은 (k, 축을 따른 차 |a−b|, 축까지의 거리 |a'|, |b'|) 를 공약수로 나눈 것.
 * 흔한 실수: 비를 제곱하지 않음(PA²=k·PB²) · 비를 거꾸로(PB=k·PA) — 그 값이 정답과 같은 조건은 거른다.
 */
import { E, int, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { P, gcd, isSquare, pick, wr } from "./kit";

const KEY = "ratio-axis-sum";
/** axis 0: x축 위의 점 P(x, 0) · 1: y축 위의 점 P(0, y) */
type Args = [axis: number, ax: number, ay: number, bx: number, by: number, k: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const BRANCH = ["두 근이 정수", "두 근이 정수가 아닌 유리수", "두 근이 무리수"];

/** 축을 따른 좌표 · 축까지의 좌표 */
const parts = (...a: Args) => {
  const [axis, ax, ay, bx, by] = a;
  return axis === 0 ? { u: ax, p: ay, v: bx, q: by } : { u: ay, p: ax, v: by, q: bx };
};
/** PA² = r·PB² 를 정리한 이차방정식의 계수(공약수로 나눔) — A t² + B t + C = 0 */
function poly(u: number, p: number, v: number, q: number, r: number) {
  let [A, B, C] = [r - 1, 2 * (u - r * v), r * (v * v + q * q) - (u * u + p * p)];
  const g = gcd(gcd(A, B), C) || 1;
  [A, B, C] = [A / g, B / g, C / g];
  if (A < 0) [A, B, C] = [-A, -B, -C];
  return { A, B, C, D: B * B - 4 * A * C };
}
const eq = (...a: Args) => {
  const { u, p, v, q } = parts(...a);
  return poly(u, p, v, q, a[5] * a[5]);
};
/** 두 근의 합(유리수 — 분자 · 분모) */
const sumOf = (A: number, B: number) => {
  const g = gcd(B, A) || 1;
  return [-B / g, A / g] as const;
};
const same = (x: readonly [number, number], y: readonly [number, number]) => x[0] * y[1] === y[0] * x[1];
const branchOf = (...a: Args) => {
  const { A, B, D } = eq(...a);
  if (!isSquare(D)) return 2;
  const s = Math.sqrt(D);
  return (-B + s) % (2 * A) === 0 && (-B - s) % (2 * A) === 0 ? 0 : 1;
};
const keyOf = (...a: Args) => {
  const { u, p, v, q } = parts(...a);
  const [d, s, t] = [Math.abs(u - v), Math.abs(p), Math.abs(q)];
  const g = gcd(gcd(d, s), t) || 1;
  return `ratio:${a[5]}:${d / g}:${s / g}:${t / g}`;
};
/** 이차식의 글 — t 는 문자 */
const quad = (A: number, B: number, C: number, t: string) => {
  const term = (c: number, x: string, first: boolean) =>
    c === 0 ? "" : `${first ? (c < 0 ? "-" : "") : c < 0 ? "-" : "+"}${Math.abs(c) === 1 && x ? "" : Math.abs(c)}${x}`;
  return `${term(A, `${t}^2`, true)}${term(B, t, false)}${term(C, "", false)}`;
};

export const ratioAxisSum = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "거리의 비가 주어진 축 위의 모든 점의 좌표의 합",
  ability: "reasoning",
  plan: "거리의 비를 한 거리가 다른 거리의 k 배인 꼴로 읽어 양변을 제곱하고, 축 위의 점의 좌표에 대한 이차방정식의 판별식으로 점이 두 개임을 확인한 뒤 근과 계수의 관계로 합을 구한다.",
  why: "비를 거리의 제곱의 관계(k² 배)로 옮기는 판단과, 판별식으로 점의 개수를 확인하고 근과 계수의 관계로 합을 구하는 판단이 함께 든다.",
  concepts: [2],
  pre: ["HC10208", "HC10209"],
  prompt: [
    `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $\\overline{${P("PA")}}:\\overline{${P("PB")}}=@:1$을 만족시키는 $x$축 위의 모든 점 $${P("P")}$의 $x$좌표의 합을 구하시오.`,
    `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $\\overline{${P("PA")}}:\\overline{${P("PB")}}=@:1$을 만족시키는 $y$축 위의 모든 점 $${P("P")}$의 $y$좌표의 합을 구하시오.`,
  ],
  args: [],
  more: {
    domain: "두 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수, 비는 2:1 또는 3:1",
    when: "판별식이 양수(점이 둘). 합은 0 이 아닌 정수. 상수항이 0 이 아니다(원점이 답이 아니다). 흔한 실수의 합이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "정리한 계수의 절댓값 60 이하 · 합의 절댓값 20 이하",
    each: () => {
      const out: Args[] = [];
      for (const axis of [0, 1])
        for (const k of [2, 3])
          for (const ax of R)
            for (const ay of R)
              for (const bx of R)
                for (const by of R) out.push([axis, ax, ay, bx, by, k]);
      return pick(out, KEY, 6000);
    },
    test: (...a) => {
      const { u, p, v, q } = parts(...a);
      const k = a[5];
      const { A, B, C, D } = eq(...a);
      const s = sumOf(A, B);
      const one = poly(u, p, v, q, k);
      const back = poly(v, q, u, p, k * k);
      return (
        (u === v && "두 점이 축에 수직인 한 직선 위에 있다") ||
        (D <= 0 && "점이 둘이 아니다") ||
        (C === 0 && "원점이 답이다") ||
        ((s[1] !== 1 || s[0] === 0) && "합이 0 이 아닌 정수가 아니다") ||
        ((Math.max(Math.abs(A), Math.abs(B), Math.abs(C)) > 60 || Math.abs(s[0]) > 20) && "계수가 크다") ||
        (same(sumOf(one.A, one.B), s) && "비를 제곱하지 않아도 합이 같다") ||
        (same(sumOf(back.A, back.B), s) && "비를 거꾸로 보아도 합이 같다") ||
        (A === 1 && Math.abs(B) <= 2 && "식이 너무 단순하다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    audit(...a) {
      // 다른 길: 근을 수치로 구해 더한다
      const { u, p, v, q } = parts(...a);
      const k = a[5];
      const f = (t: number) => (t - u) ** 2 + p * p - k * k * ((t - v) ** 2 + q * q);
      const { A, B, C } = eq(...a);
      const r = Math.sqrt(B * B - 4 * A * C);
      const [t1, t2] = [(-B - r) / (2 * A), (-B + r) / (2 * A)];
      if (Math.abs(f(t1)) > 1e-6 || Math.abs(f(t2)) > 1e-6) return "근이 거리의 비를 만족하지 않는다";
      if (Math.abs(t1 + t2 - sumOf(A, B)[0]) > 1e-9) return "합을 다른 길로 구한 값과 다르다";
      return false;
    },
  },
  make(...a) {
    const [axis, ax, ay, bx, by, k] = a;
    const { u, p, v, q } = parts(...a);
    const { A, B, C, D } = eq(...a);
    const t = axis === 0 ? "x" : "y";
    const at = axis === 0 ? `(${t}, 0)` : `(0, ${t})`;
    const dist = (w: number, r: number) => `(${t}${sgn(-w)})^2+${wr(r)}^2`;
    const k2 = k * k;
    const raw = [k2 - 1, 2 * (u - k2 * v), k2 * (v * v + q * q) - (u * u + p * p)];
    const g = gcd(gcd(raw[0]!, raw[1]!), raw[2]!) || 1;
    const sum = sumOf(A, B)[0];
    return {
      branch: BRANCH[branchOf(...a)]!,
      form: axis,
      slots: [ax, ay, bx, by, k],
      answer: `$${sum}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $${at}$이라 하면 $\\overline{${P("PA")}}:\\overline{${P("PB")}}=${k}:1$에서 $\\overline{${P("PA")}}=${k}\\overline{${P("PB")}}$이고, 양변이 양수이므로 제곱하면 $\\overline{${P("PA")}}^2=${k2}\\overline{${P("PB")}}^2$이다.`,
        `등식 $${dist(u, p)}=${k2}\\{${dist(v, q)}\\}$의 양변을 전개하여 정리하면 $${quad(raw[0]!, raw[1]!, raw[2]!, t)}=0$${g > 1 ? `, 곧 $${quad(A, B, C, t)}=0$` : ""}이다.`,
        `이 이차방정식의 판별식은 $${wr(B)}^2-4\\times ${A}\\times ${wr(C)}=${D}$이고 $${D}>0$이므로 서로 다른 두 실근이 있다. 곧 조건을 만족시키는 점 $${P("P")}$는 두 개이고, 그 $${t}$좌표가 이 두 근이다.`,
        A === 1
          ? `근과 계수의 관계에서 두 근의 합은 $${t}$의 계수 $${B}$의 부호를 바꾼 $${sum}$이다.`
          : `근과 계수의 관계에서 두 근의 합은 $${B < 0 ? "" : "-"}\\dfrac{${Math.abs(B)}}{${A}}=${sum}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [AX, AY, BX, BY, K] = slots.map(int);
    const [u, p, v, q] = form === 0 ? [AX, AY, BX, BY] : [AY, AX, BY, BX];
    need(K! >= 2, "비가 맞지 않습니다.");
    const { A, B, D } = poly(u!, p!, v!, q!, K! * K!);
    need(D > 0, "조건을 만족시키는 점이 두 개가 아닙니다.");
    const [n, d] = sumOf(A, B);
    need(d === 1, "합이 정수가 아닙니다.");
    return res(E(String(n)), [D]);
  },
});
