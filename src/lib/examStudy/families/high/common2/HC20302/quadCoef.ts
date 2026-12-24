/**
 * 응용 · 서술형(통합 — HC10212 이차함수 · 이차방정식) — X={x | x≥p} 에서 Y={y | y≥c} 로의 함수
 * f(x)=x²−2ax+(a 의 이차식) 이 일대일대응이 되는 a.
 * 결정적인 판단: f(x)=(x−a)²+(βa+γ) 의 축은 x=a. ① a>p 이면 X 에 축의 양쪽이 들어가 일대일함수가 아니므로 a≤p.
 * ② 그때 f 는 X 에서 증가하고 치역은 {y | y≥f(p)} 이므로 치역=Y 에서 f(p)=c — a 의 이차방정식. ③ 두 근 가운데 a>p 인 것을 버린다.
 * 흔한 오류: 치역의 가장 작은 값을 꼭짓점의 y 좌표(βa+γ)로 놓는다 · 축의 조건을 거꾸로 놓아 큰 근을 고른다 · 두 근을 모두 답한다.
 * quadSelf 와 판단은 같지만(«축의 한쪽 + 끝점 조건») 모르는 수가 정의역의 끝이 아니라 식의 계수에 있어, 축이 움직인다.
 */
import { E, eq, int, n, need, put, res } from "../../check";
import { spec } from "../../spec";
import { fracText, polyText } from "./kit";

const FUNC = "h2-03-01-c1";
const QUAD = "h1-02-12-c1";

/** 남는 근 a=p−u1(u1>0), 버리는 근 a=p−u2(u2<0), 왼쪽 끝 p, 공역의 끝 c */
type A = [u1: number, u2: number, p: number, c: number];
const parts = (u1: number, u2: number, p: number, c: number) => {
  const beta = u1 + u2;
  const gamma = c + u1 * u2 - beta * p;
  const [keep, drop] = [p - u1, p - u2];
  // 꼭짓점의 y 좌표를 c 로 놓은 오류: βa+γ=c → a=(c−γ)/β
  const vertexSlip = [c - gamma, beta] as const;
  return { beta, gamma, keep, drop, vertexSlip };
};
/** 인쇄된 칸을 읽어 정수 a(−40 ~ 40) 가운데 X 에서 Y 로의 일대일대응이 되는 것 */
function solveSlots(pt: string, ct: string, tail: string): number[] {
  const [p, c] = [Number(pt), Number(ct)];
  need(Number.isInteger(p) && Number.isInteger(c), "칸을 읽지 못했다");
  const g = E(tail);
  const out: number[] = [];
  for (let a = -40; a <= 40; a++) {
    const k = int(put(g, "a", a));
    const f = (x: number) => x * x - 2 * a * x + k;
    // 축 x=a 가 왼쪽 끝 이하(X 에서 증가)이고, 치역의 가장 작은 값 f(p) 가 c
    if (a <= p && f(p) === c) out.push(a);
  }
  return out;
}

export const quadCoef = spec<A>({
  key: "quadratic-coefficient-bijection-on-half-line",
  format: "서술형",
  difficulty: "응용",
  title: "구간에서 정의된 이차함수가 일대일대응이 되는 계수(버리는 근)",
  ability: "reasoning",
  plan: "축이 정의역의 왼쪽 끝 이하여야 일대일함수이고, 그때 치역의 가장 작은 값 f(p) 가 c 와 같아야 한다. a 의 이차방정식의 두 근 가운데 축의 조건에 맞지 않는 것을 버린다.",
  why: "이차함수는 축의 한쪽에서만 일대일이다. 정의역이 축의 오른쪽에 있으면 증가하므로 치역은 왼쪽 끝의 함숫값부터이고, 일대일대응이면 그 값이 공역의 끝과 같다.",
  concepts: [2],
  pre: [FUNC, QUAD],
  bundle: "이차함수의 일대일대응",
  prompt:
    "두 집합 $X=\\{x\\mid x\\ge @\\}$, $Y=\\{y\\mid y\\ge @\\}$에 대하여 $X$에서 $Y$로의 함수 $f(x)=x^2-2ax+@$가 일대일대응이 되도록 하는 상수 $a$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "남는 근과 왼쪽 끝의 거리 u1 1 ~ 4, 버리는 근과의 거리 −u2 1 ~ 4(u1 ≠ −u2), 왼쪽 끝 −2 ~ 3, 공역의 끝 −3 ~ 4",
    when: "꼭짓점의 y 좌표를 c 로 놓은 답이 정답과 다르고, 답이 발문의 수와 같지 않으며 0 이 아니다. 상수항의 계수의 절댓값이 20 이하이다.",
    branch: "버리는 근이 왼쪽 끝에 더 가까움 / 남는 근이 더 가까움",
    load: "상수항의 계수의 절댓값 20 이하",
    each: () => {
      const out: A[] = [];
      for (const u1 of [1, 2, 3, 4])
        for (const u2 of [-1, -2, -3, -4])
          for (const p of [1, 2, -1, 3, -2, 0])
            for (const c of [2, -1, 3, -2, 1, 4, -3])
              if (u1 + u2) out.push([u1, u2, p, c]);
      return out;
    },
    test: (u1, u2, p, c) => {
      const v = parts(u1, u2, p, c);
      const shown = [p, c, v.beta, v.gamma].map(Math.abs);
      const [sn, sd] = v.vertexSlip;
      return (
        (Math.abs(v.gamma) > 20 && "상수가 큼") ||
        (!v.keep && "답이 0") ||
        (!v.gamma && "상수가 0") ||
        (shown.includes(Math.abs(v.keep)) && "답이 발문에 보임") ||
        (sn === v.keep * sd && "꼭짓점으로 놓아도 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // 정의역 · 공역의 끝을 옮기면(x · y 의 평행이동) 같은 문항이다 — 두 근과 왼쪽 끝의 거리로 견준다.
    same: (u1, u2) => [`h2f2:quad-coef:${u1}|${u2}`],
    count: 10,
    // 이 유형이 묶음에 더하는 판단 — 치역의 가장 작은 값은 꼭짓점이 아니라 왼쪽 끝의 함숫값 — 을 빼면 꼭짓점의 y 좌표를 c 로 놓는다.
    drop: (u1, u2, p, c) => {
      const [sn, sd] = parts(u1, u2, p, c).vertexSlip;
      return fracText(sn, sd);
    },
    audit: (u1, u2, p, c) => {
      const v = parts(u1, u2, p, c);
      const got = solveSlots(
        `${p}`,
        `${c}`,
        polyText([1, v.beta, v.gamma], "a"),
      );
      if (got.length !== 1 || got[0] !== v.keep) return "남는 근이 하나가 아님";
      // 버리는 근은 f(p)=c 를 만족하지만 축이 X 안(a>p)이다.
      const g = (a: number) => (p - a) ** 2 + v.beta * a + v.gamma;
      if (g(v.drop) !== c || !(v.drop > p)) return "버리는 근이 맞지 않음";
      return false;
    },
  },
  make(u1, u2, p, c) {
    const v = parts(u1, u2, p, c);
    const tail = polyText([1, v.beta, v.gamma], "a");
    const vertexY = polyText([v.beta, v.gamma], "a");
    // f(p)=c: a²+(β−2p)a+p²+γ−c=0
    const eq = polyText([1, v.beta - 2 * p, p * p + v.gamma - c], "a");
    const factor = (r: number) =>
      r ? `(a${r > 0 ? "-" : "+"}${Math.abs(r)})` : "a";
    const [sn, sd] = v.vertexSlip;
    const slip = fracText(sn, sd);
    return {
      branch:
        -u2 < u1 ? "버리는 근이 왼쪽 끝에 더 가까움" : "남는 근이 더 가까움",
      slots: [`${p}`, `${c}`, tail],
      answer: `$${v.keep}$`,
      answerError: `$a=${v.keep}$를 구하고 버린 $a=${v.drop}$까지 함께 써서 답했다.`,
      steps: [
        `$f(x)=(x-a)^2+${vertexY.startsWith("-") ? `(${vertexY})` : vertexY}$이므로 $y=f(x)$의 그래프는 축이 직선 $x=a$인 아래로 볼록한 포물선이다. $a>${p}$이면 $X$에 축의 양쪽이 들어가 축에 대하여 대칭인 두 수의 함숫값이 같으므로 일대일함수가 아니다.`,
        [
          `따라서 $a\\le ${p}$이고, $f$는 $X$에서 증가한다.`,
          `축이 직선 $x=a$임을 썼으나 $a\\le ${p}$를 쓰지 않았다.`,
          `«축이 $X$의 왼쪽 끝 이하»라고 써도 된다.`,
          `축의 조건을 거꾸로 $a\\ge ${p}$로 놓아 $a=${v.drop}$을 골랐다.`,
          undefined,
          { evidence: `$a\\le ${p}$` },
        ],
        `$f$가 $X$에서 증가하므로 치역은 $\\{y\\mid y\\ge f(${p})\\}$이고, 이것이 $Y$와 같아야 한다. $${p ? `${p * p}${p < 0 ? "+" : "-"}${Math.abs(2 * p)}a+` : ""}${tail}=${c}$에서 $${eq}=0$, $${factor(v.keep)}${factor(v.drop)}=0$이다.`,
        [
          `$f(${p})=${c}$에서 $a=${v.keep}$ 또는 $a=${v.drop}$이다.`,
          `$f(${p})=${c}$을 세웠으나 $a$의 값을 구하지 않았다.`,
          `$(${p}-a)$에 대한 식으로 풀어도 된다.`,
          `꼭짓점의 $y$좌표를 $${c}$로 놓아 $a=${slip}$을 얻었다.`,
          undefined,
          { points: 3, evidence: `$f(${p})=${c}$와 $a$의 두 값` },
        ],
        `$a=${v.drop}$이면 축 $x=${v.drop}$이 $X$ 안에 있다.`,
        [
          `$a\\le ${p}$이므로 $a=${v.keep}$이다.`,
          `$a$의 두 값을 구했으나 하나를 버리지 않았다.`,
          `축 $x=${v.drop}$이 $X$ 안에 있어 버린다고 써도 된다.`,
          `큰 값 $a=${v.drop}$을 남겼다.`,
          undefined,
          { points: 1, evidence: `$a=${v.keep}$을 고른 까닭` },
        ],
      ],
    };
  },
  check([pt, ct, tail]) {
    // 인쇄된 X, Y 의 끝과 상수항을 읽어, 정수 a 마다 축이 왼쪽 끝 이하이고 f(p)=c 인지 본다.
    const got = solveSlots(String(pt), String(ct), String(tail));
    need(got.length === 1, `맞는 a 가 ${got.length}개`);
    // f(p)=c 의 두 근(축의 조건을 빼고) — 버리는 근은 왼쪽 끝보다 크다.
    const [p, c] = [Number(pt), Number(ct)];
    const g = E(String(tail));
    const roots: number[] = [];
    for (let a = -40; a <= 40; a++)
      if (p * p - 2 * a * p + int(put(g, "a", a)) === c) roots.push(a);
    need(roots.length === 2, `f(p)=c 의 정수 근이 ${roots.length}개`);
    const drop = roots.find((r) => r !== got[0])!;
    need(drop > p, "버리는 근이 축의 조건에 맞는다");
    return res(
      n(got[0]!),
      [n(p)],
      [eq(`f(${p})`, c), n(got[0]!), n(drop)],
      [eq("a", got[0]!)],
    );
  },
});
