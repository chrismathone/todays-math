/**
 * 6-12 정점을 지나고 선분과 만나는 직선의 y절편의 범위 (심화하 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «정점을 지나는 직선과 선분». 판단 둘: ① 정점을 찾아 기울기 m 의 범위(두 끝점이 정점의 한쪽 — 두 기울기 사이)를 정한다
 * ② y절편 t=q−pm 은 정점의 x좌표 p 의 부호에 따라 m 과 같은 쪽(p<0) · 반대쪽(p>0)으로 움직인다.
 * 갈래: 정점의 x좌표가 양수(크기가 뒤집힌다) / 음수.
 * 막을 오해(`drop`): 기울기의 범위를 y절편의 범위로 — 정답과 다르면 둔다. 흔한 실수(p>0 에서 기울기의 범위 끝을 그대로
 * y절편의 끝으로 짝지음)는 범위가 거꾸로 서서 글로 쓸 수 없다 — 해설이 그 까닭(m 이 커지면 t 가 작아진다)을 적는다.
 * 두 끝점이 정점의 양쪽(두 구간)인 것은 6-10 의 판단이라 두지 않는다. 끝점이 정점의 바로 위 · 아래인 것도 두지 않는다.
 * 검산(`check`)은 기울기를 쓰지 않는다: y절편이 t 인 직선(정점과 점 (0, t) 를 지남)이 두 끝점에서 갖는 값의 곱이 0 이하인 t 를
 * t 의 이차부등식으로 푼다.
 * 같은 수: 6-9 와 같은 열쇠(`ms:`)를 나눠 쓴다 — 같은 배치는 6-9 의 판단에 하나를 더한 것이라 차시에 하나만.
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { close, denOf, ft, pick, scrub, span } from "./kit";
import { num, q as qn, qtex } from "./read";
import {
  fixedStep,
  mLine,
  rangeOf,
  segmentKey,
  slopeStep,
} from "./segment-slope-range";

const KEY = "segment-intercept-range";
/** 정점 P · 끝점 A · 끝점 B */
type Args = [
  p: number,
  q: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
];
const BRANCH = ["정점의 x좌표가 양수", "정점의 x좌표가 음수"] as const;

const between = (lo: number, hi: number, v = "t") =>
  `$${ft(lo)}\\le ${v}\\le ${ft(hi)}$`;

function parts(...[p, q, ax, ay, bx, by]: Args) {
  const P: Pt = [p, q];
  const A: Pt = [ax, ay];
  const B: Pt = [bx, by];
  const r = rangeOf(P, A, B);
  const lo = r.kind === "between" ? r.lo : NaN;
  const hi = r.kind === "between" ? r.hi : NaN;
  const at = (m: number) => q - p * m;
  const [t1, t2] = [at(lo), at(hi)];
  return { P, A, B, r, lo, hi, tLo: Math.min(t1, t2), tHi: Math.max(t1, t2) };
}

function bad(...a: Args): string | false {
  const [p, q, ax, ay, bx, by] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "정점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  if (!ax || !ay || !bx || !by) return "끝점이 좌표축 위에 있다";
  if (ax >= bx) return "끝점의 차례를 하나로";
  if ((ax - p) * (bx - p) <= 0)
    return "두 끝점이 정점의 한쪽이 아니다(6-9 · 6-10 의 갈래)";
  const { P, A, B, r, lo, hi, tLo, tHi } = parts(...a);
  if (r.kind !== "between") return "범위가 서지 않는다";
  const slope = (X: Pt) => (X[1] - P[1]) / (X[0] - P[0]);
  const s = [slope(A), slope(B)];
  return (
    (!s.every((v) => denOf(v) <= 3 && Math.abs(v) <= 5) &&
      "기울기가 복잡하다") ||
    (![tLo, tHi].every((v) => denOf(v) <= 3 && Math.abs(v) <= 15) &&
      "y절편이 복잡하다") ||
    (s.some((v) => close(v, 0)) &&
      "끝점의 기울기가 0 이다(y절편이 그 끝점의 x좌표에 매이지 않는다)") ||
    ([tLo, tHi].some((v) => close(v, 0)) && "y절편의 끝이 0 이다") ||
    (close(lo, tLo) && close(hi, tHi) && "기울기의 범위가 y절편의 범위와 같다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q) continue;
      for (const ax of span(-5, 5))
        for (const ay of span(-5, 5))
          for (const bx of span(ax + 1, 5))
            for (const by of span(-5, 5)) yield [p, q, ax, ay, bx, by];
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [0, 1].flatMap((s) =>
    pick(
      ok.filter((a) => (a[0] > 0 ? 0 : 1) === s),
      `${KEY}:${BRANCH[s]}`,
      1500,
    ),
  ));
};

export const segmentInterceptRange = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "정점을 지나고 선분과 만나는 직선의 y절편의 범위",
  ability: "understanding",
  plan: "주어진 식을 정리해 정점과 기울기 m을 찾고, 두 끝점까지의 기울기로 m의 범위를 정한 뒤, y절편을 m의 식으로 나타내어 정점의 x좌표의 부호에 따라 범위의 끝을 짝짓는다.",
  why: "정점을 지나는 직선의 기울기의 범위를 정하는 판단에, y절편이 m에 따라 어느 쪽으로 움직이는지(정점의 x좌표가 양수면 m이 커질 때 y절편이 작아진다)를 가르는 판단이 더해진다.",
  concepts: [3],
  pre: [],
  bundle: "정점을 지나는 직선과 선분",
  prompt: `두 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$에 대하여 직선 $@=0$이 선분 $\\overline{\\mathrm{AB}}$와 만날 때, 이 직선의 $y$절편을 $t$라 하자. $t$의 값의 범위를 구하시오.`,
  args: [],
  more: {
    domain:
      "정점은 좌표가 0 이 아니고 두 좌표의 절댓값이 다른 -3 ~ 3 의 정수. 끝점은 좌표가 0 이 아닌 -5 ~ 5 의 정수이고 둘 다 정점의 한쪽에 있다. 직선은 mx-y-pm+q=0 꼴",
    when: "두 끝점이 정점과 한 직선 위에 있지 않다. 기울기는 분모 3 이하 · 절댓값 5 이하, y절편의 끝은 0 이 아니고 분모 3 이하 · 절댓값 15 이하. 기울기의 범위가 y절편의 범위와 다르다.",
    branch: BRANCH.join(" / "),
    load: "기울기의 분모 3 이하 · y절편의 분모 3 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`P:${p},${q}`],
    same: (...a) => {
      const { P, A, B } = parts(...a);
      return [segmentKey(P, A, B)];
    },
    count: 8,
    drop: (...a) => {
      const { lo, hi } = parts(...a);
      return between(lo, hi);
    },
    audit(...a) {
      // 다른 길: 직선 PA · PB 의 y절편을 두 점을 지나는 직선으로 바로 구해 범위의 끝과 견준다
      const { P, A, B, tLo, tHi } = parts(...a);
      const cut = (X: Pt) => (P[0] * X[1] - P[1] * X[0]) / (P[0] - X[0]);
      const [u, v] = [cut(A), cut(B)].sort((x, y) => x - y);
      return close(u!, tLo) && close(v!, tHi)
        ? false
        : "직선 PA · PB 의 y절편이 범위의 끝과 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, q] = a;
    const { P, A, B, lo, hi, tLo, tHi } = parts(...a);
    const side = A[0] > p ? "오른쪽" : "왼쪽";
    const turn =
      p > 0
        ? `$m$의 계수 $${ft(-p)}$가 음수이므로 $m$이 커지면 $t$는 작아진다. 따라서 $m=${ft(lo)}$일 때 $t=${ft(tHi)}$로 가장 크고, $m=${ft(hi)}$일 때 $t=${ft(tLo)}$로 가장 작다.`
        : `$m$의 계수 $${ft(-p)}$가 양수이므로 $m$이 커지면 $t$도 커진다. 따라서 $m=${ft(lo)}$일 때 $t=${ft(tLo)}$로 가장 작고, $m=${ft(hi)}$일 때 $t=${ft(tHi)}$로 가장 크다.`;
    const tExpr = `${p === 1 ? "-" : p === -1 ? "" : ft(-p)}m${q > 0 ? "+" : ""}${ft(q)}`;
    return scrub({
      branch: BRANCH[p > 0 ? 0 : 1]!,
      slots: [ft(A[0]), ft(A[1]), ft(B[0]), ft(B[1]), mLine(P).text],
      answer: between(tLo, tHi),
      steps: [
        fixedStep(P),
        `${slopeStep(P, A, "A")}, ${slopeStep(P, B, "B")}이다. 두 점 $\\mathrm{A}$, $\\mathrm{B}$가 모두 점 $\\mathrm{P}$의 ${side}에 있으므로, 직선이 선분 $\\overline{\\mathrm{AB}}$와 만나는 $m$의 값의 범위는 ${between(lo, hi, "m")}이다.`,
        `주어진 식에 $x=0$을 넣으면 $y$절편은 $t=${tExpr}$이다. ${turn}`,
        `따라서 ${between(tLo, tHi)}이다.`,
      ],
    });
  },
  check([ax, ay, bx, by, text]) {
    // y절편이 t 인 직선은 정점 P(p, q) 와 (0, t) 를 지난다: p(y-t)-(q-t)x=0. 끝점 X 에서의 값은 (X_x-p)t+pX_y-qX_x.
    const m = text!.match(/^mx-y([+-]\d*)m([+-]\d+)$/);
    if (!m) throw Error(`m 꼴 직선이 아닙니다: ${text}`);
    const sgn = (s: string) => (s === "+" ? 1 : s === "-" ? -1 : Number(s));
    const p = qn(-sgn(m[1]!));
    const q = qn(Number(m[2]!));
    const ends = [
      [num(ax!), num(ay!)],
      [num(bx!), num(by!)],
    ] as const;
    const roots = ends.map(([x, y]) => {
      const al = x.sub(p);
      const be = p.mul(y).sub(q.mul(x));
      return { al, root: be.neg().div(al) };
    });
    const zero = qn(0);
    if (roots[0]!.al.mul(roots[1]!.al).cmp(zero) <= 0)
      throw Error("두 끝점이 정점의 한쪽이 아닙니다.");
    // 일차식 둘의 곱 ≤ 0 이고 두 일차 계수의 부호가 같으므로 두 근 사이
    const [r1, r2] = [roots[0]!.root, roots[1]!.root];
    const [lo, hi] = r1.cmp(r2) <= 0 ? [r1, r2] : [r2, r1];
    return res(`$${qtex(lo)}\\le t\\le ${qtex(hi)}$`);
  },
});
