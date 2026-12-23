/**
 * HC10107 항등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 뼈대와 첫 판단이 다른 구조를 칸마다 하나씩 둔다(공개 유형을 하나만 늘린 칸은 둘을 찾았으나, 심화상
 * 서술형의 둘째 후보 둘은 다른 칸의 새 구조와 판단이 같아 넣지 않았다 — 보고서). `args`는 비우고 `more`로 조건을
 * 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»를 적는다.
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다:
 * - 오답 설명은 그 잘못대로 계산한 값이 그 보기가 되도록 값을 함께 적고, `audit`이 같은 잘못을 따로 계산해 견준다.
 * - 채점 기준의 «오류»대로 하면 정답이 나오지 않고, «대안»대로 하면 정답이 나온다(`audit`).
 * - 부분 점수는 «덜 된 상태»이다. 대안(만점)과 같은 답안에 걸리지 않는다.
 * - 두 갈래의 글은 따로 쓴다. 한 갈래에서만 참인 문장을 다른 갈래에 붙이지 않는다.
 * - `twin`은 답에 쓰이는 값만으로 적고, x를 -x로 · 전체에 -1을 곱함 · 이름을 맞바꿈을 같은 열쇠로 본다.
 *   식이 같고 묻는 값만 다른 문항을 막으려고 묻는 자리(f(k)의 k)는 열쇠에 넣지 않는다.
 */
import {
  E,
  at,
  cells,
  coef,
  degree,
  identity,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  plus,
  poly,
  power,
  product,
  put,
  range,
  res,
  same,
  scale,
  times,
  eq,
} from "../check";
import { P, sgn, wrap } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const SYSTEM = "m2-03-01-c5";
const EQUATION = "m2-02-01-c3";
const SQUARE = "m3-02-02-c5";
const SQUARE_GAP = "m3-02-01-c5";
const BY_FACTOR = "m3-03-01-c5";
const X = P.v("x");
const Y = P.v("y");
const T = P.v("t");
const L = (letter: string) => P.v(letter);
/** 문자 앞의 계수: 1이면 문자만, -1이면 «-»만 */
const co = (k: number, letter: string) => L(letter).times(k).tex;
/** 식 앞의 수: 1이면 비우고, -1이면 «-»만 */
const lead = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 이어 붙이는 «+계수×문자» */
const tail = (k: number, letter: string) => {
  const t = co(k, letter);
  return t.startsWith("-") ? t : `+${t}`;
};
const isInt = (v: number) => Number.isInteger(v) && Number.isFinite(v);
/**
 * fixed-point-for-all-k: 두 식 ax+cy+e=0, bx+dy+f=0에서 x를 없애는 과정의 글. 첫째 식에 |b|를, 둘째 식에 a를
 * 곱하여(b가 음수이면 더하고, 양수이면 빼어) x를 없앤 뒤 y를 구한다. 1을 곱하는 말은 적지 않는다.
 */
function eliminate(a: number, c: number, e: number, b: number, d: number, f: number, y: number): string {
  const gcd = (s: number, t: number): number => (t ? gcd(t, s % t) : Math.abs(s));
  const g = gcd(a, Math.abs(b));
  const [m, n1] = [Math.abs(b) / g, a / g];
  const sign = b > 0 ? -1 : 1;
  const ys = m * c + sign * n1 * d;
  const cs = m * e + sign * n1 * f;
  const josa = (k: number) => ([0, 1, 3, 6, 7, 8].includes(k % 10) ? "을" : "를");
  const muls = [
    m !== 1 ? `첫째 식의 양변에 $${m}$${josa(m)}` : "",
    n1 !== 1 ? `둘째 식의 양변에 $${n1}$${josa(n1)}` : "",
  ].filter(Boolean);
  const how = muls.length ? `${muls.join(", ")} 곱하여 두 식을 변끼리 ${b > 0 ? "빼면" : "더하면"}` : `두 식을 변끼리 ${b > 0 ? "빼면" : "더하면"}`;
  return `${how} $x$가 없어져 $${Y.times(ys).plus(cs).tex}=0$이므로 $y=${y}$이다.`;
}
/** 앞의 서로 다른 네 오답이 모두 정수이고 정답과 다른가 */
function fourDistinct(answer: number, wrong: readonly Wrong[]): boolean {
  const seen = new Set<number>([answer]);
  for (const [v] of wrong) {
    const k = Number(v);
    if (!isInt(k)) return false;
    if (seen.has(k)) continue;
    seen.add(k);
    if (seen.size === 5) return near(answer, wrong);
  }
  return false;
}
/** 보기 하나가 가장 가까운 다른 보기에서 너무 멀면(동떨어지면) 풀지 않고 지울 수 있다. 앞의 서로 다른 오답 넷과 정답을 본다. */
function near(answer: number, wrong: readonly Wrong[], gap = 12): boolean {
  const vs = [answer];
  for (const [v] of wrong) if (!vs.includes(Number(v)) && vs.length < 5) vs.push(Number(v));
  return vs.every((x, i) => Math.min(...vs.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <= gap);
}
/** 여러 꼴 가운데 사전순으로 가장 앞의 것(같은 문항의 꼴들을 한 열쇠로 모은다) */
const least = (...keys: string[]) => [...keys].sort()[0];
/** 부호와 순서를 잊은 값 묶음의 열쇠: 전체에 -1을 곱한 묶음과 같은 열쇠 */
const signless = (vs: readonly number[]) => {
  const a = [...vs].sort((p, q) => p - q).join(",");
  const b = vs
    .map((v) => -v)
    .sort((p, q) => p - q)
    .join(",");
  return a < b ? a : b;
};

/* ── 1. 기본 · 객관식 ────────────────────────────────────────────────────── */
type Vanish = [u: number, v: number, a: number, b: number];
const vanish = ([u, v, a, b]: Vanish) => {
  const [l, k] = [a + b, -(a * u + b * v)];
  // 상수항의 부호를 반대로 보고 계수를 비교한 잘못: a+b=l, au+bv=k
  const a4 = (k - l * v) / (u - v);
  const b4 = l - a4;
  return { l, k, a4, b4 };
};
const vanishWrong = (s: Vanish): Wrong[] => {
  const [u, v, a, b] = s;
  const { a4, b4 } = vanish(s);
  return [
    [b - a, `$x=${u}$을 대입하여 구한 값을 $a$로, $x=${v}$를 대입하여 구한 값을 $b$로 보았다.`],
    [a + b, `$x=${u}$을 대입할 때 $x${sgn(-v)}$의 값의 부호를 반대로 보아 $b=${-b}$로 구했다.`],
    [-a - b, `$x=${v}$를 대입할 때 $x${sgn(-u)}$의 값의 부호를 반대로 보아 $a=${-a}$로 구했다.`],
    [a4 - b4, `좌변을 전개한 상수항의 부호를 반대로 보고 계수를 비교하여 $a=${a4}$, $b=${b4}$를 얻었다.`],
  ];
};

/* ── 4. 응용 · 객관식 ────────────────────────────────────────────────────── */
type Factor = [p: number, q: number, c: number];
const factorWrong = ([p, q, c]: Factor): Wrong[] => {
  const b = c + p * q;
  const p2 = b / q;
  return [
    [-p - q, `상수항을 비교할 때 $q$의 부호를 반대로 보아 $q=${-q}$, $p=${-p}$로 구했다.`],
    [p2 + q, `$x$의 계수를 $pq$로만 보아 $p=${p2}$로 구했다.`],
    [p, `$x^2$의 계수를 $p$로만 보았다.`],
    [q, `$x^2$의 계수를 $q$로만 보았다.`],
  ];
};

/* ── 10. 심화중 · 객관식 ─────────────────────────────────────────────────── */
type Three = [p: number, q: number, r: number];
const three = ([p, q, r]: Three) => {
  const c = (p - q - r) / 2;
  return { c, a: -r - c, b: -q - c };
};
const threeWrong = ([p, q, r]: Three): Wrong[] => {
  const { c } = three([p, q, r]);
  const c1 = (p + q + r) / 2;
  const c2 = p - q - r;
  const c4 = (p - q + r) / 2;
  return [
    [r + q - c1, `$z=-x-y$ 대신 $z=x+y$를 대입하여 $c=${c1}$로 구했다.`],
    [-r - q - c2, `$cz^2$을 전개할 때 $xy$의 계수를 $2c$가 아니라 $c$로 보아 $c=${c2}$로 구했다.`],
    [-r - q + c, `$x^2$, $y^2$의 계수를 비교할 때 $cz^2$에서 나오는 $c$를 빠뜨려 $a=${-r}$, $b=${-q}$로 보았다.`],
    [r - q - c4, `$${co(r, "x")}z$에 $z=-x-y$를 대입할 때 부호를 바꾸지 않아 $c=${c4}$로 구했다.`],
  ];
};

/* ── 14. 심화상 · 객관식 ─────────────────────────────────────────────────── */
type Compose = [a: number, b: number, c: number, k: number];
/** f(x)=ax²+bx+c일 때 f(f(x))의 계수(높은 차수부터) */
const composeCs = (a: number, b: number, c: number) => [
  a ** 3,
  2 * a * a * b,
  a * b * b + 2 * a * a * c + a * b,
  2 * a * b * c + b * b,
  a * c * c + b * c + c,
];
const fAt = (a: number, b: number, c: number, x: number) => a * x * x + b * x + c;
const composeWrong = ([a, b, c, k]: Compose): Wrong[] => {
  const [, l3, l2] = composeCs(a, b, c);
  const c1 = (l2 - a * b * b) / (2 * a * a);
  const b2 = l3 / (a * a);
  const c2 = (l2 - a * b2 * b2 - a * b2) / (2 * a * a);
  const c4 = -(b + 1) / a - c;
  return [
    [fAt(a, b, c1, k), `$x^2$의 계수에서 $bf(x)$가 주는 $ab$를 빠뜨려 $c=${c1}$로 구했다.`],
    [fAt(a, b2, c2, k), `$x^3$의 계수를 $2a^2b$가 아니라 $a^2b$로 보아 $b=${b2}$로 구했다.`],
    [fAt(a, b, c4, k), `$c$를 상수항의 조건 $ac^2+bc+c=${composeCs(a, b, c)[4]}$에서 구하면서 두 근 가운데 $c=${c4}$를 골랐다.`],
    [fAt(a, -b, c, k), `$f(x)$를 바르게 구했으나 $x=${k}$를 대입할 때 일차항 $${co(b, "x")}$의 부호를 반대로 넣었다.`],
  ];
};

/* ── 15. 심화상 · 객관식 ─────────────────────────────────────────────────── */
type Mirror = [al: number, be: number, ga: number, k: number];
/** f(x)+xf(1-x) */
const mirrorRhs = (al: number, be: number, ga: number) => {
  const f = X.pow(2).times(al).plus(X.times(be)).plus(ga);
  return f.plus(X.times(f.put("x", X.times(-1).plus(1))));
};
const mirrorWrong = ([al, be, ga, k]: Mirror): Wrong[] => {
  const r = mirrorRhs(al, be, ga);
  const [rk, rj] = [r.put("x", k).n, r.put("x", 1 - k).n];
  return [
    [(rk - k * rj) / (1 - k * k), `$x=${1 - k}$을 대입한 식에서 $f(${k})$의 계수를 $${1 - k}$가 아니라 $${k}$로 보았다.`],
    [rk / (1 + k), `$f(${1 - k})$와 $f(${k})$의 값이 같다고 보았다.`],
    [rk, `$x=${k}$를 대입한 식에서 $f(${1 - k})$의 항을 빠뜨렸다.`],
    [(rk - rj) / (1 - k + k * k), `두 식에서 $f(${1 - k})$를 없앨 때 둘째 식의 우변 $${rj}$에 $${k}$를 곱하지 않았다.`],
  ];
};

/* ── 16. 심화상 · 객관식 ─────────────────────────────────────────────────── */
type Shift = [a: number, b: number, c: number, k: number];
const shiftF = (a: number, b: number, c: number) =>
  X.pow(2).times(a).plus(X.times(b)).plus(c);
const shiftRhs = (a: number, b: number, c: number) => {
  const f = shiftF(a, b, c);
  return f.times(f.put("x", X.plus(1)));
};
/** 상수와 «+계수×문자»를 잇는다. 상수가 0이면 문자의 항만 쓴다(«0+2c»를 막는다). */
const with0 = (k0: number, k: number, letter: string) => (k0 ? `${k0}${tail(k, letter)}` : co(k, letter));

export const x07Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 일차식 두 개가 곱해진 꼴이라, 대입하는 수마다 다른 문자 하나가 지워진다. 공개한 기본 객관식은 빈칸 채우기
   * (fill-the-blank)와 항등식 고르기(which-identities)이고, 공개한 두 방법 서술형(two-ways-to-find-constants)은
   * 상수 하나만 곱해진 꼴이다. */
  spec<Vanish>({
    key: "two-vanishing-factors",
    format: "객관식",
    difficulty: "기본",
    title: "한 문자씩 지워지는 두 일차식",
    ability: "calculation",
    plan: "x에 두 일차식이 0이 되는 값을 차례로 대입하여 한 문자씩 구한다.",
    why: "대입하는 값마다 어느 문자가 지워지고 어느 문자가 남는지 가려야 한다.",
    concepts: [2],
    pre: [VALUE, EQUATION],
    prompt: "등식 $a(@)+b(@)=@$가 $x$에 대한 항등식일 때, 상수 $a$, $b$에 대하여 $a-b$의 값은?",
    args: [],
    more: {
      domain: "a(x-u)+b(x-v)에서 u, v는 절댓값 1~4(서로 다름), a, b는 절댓값 1~6(서로 다름)",
      when: "u나 v가 0이면 «x-0»이 생긴다. a=b이면 답이 0이 되고 이름을 바꾼 잘못이 정답과 같다. 상수항의 부호를 바꾼 잘못이 정수가 아니면 뺀다.",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "우변의 계수의 절댓값 50 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), nonzero(6), nonzero(6)).filter(
            ([u, v, a, b]) => u !== v && a !== b,
          ) as Vanish[],
          "two-vanishing-factors",
        ),
      test(...s) {
        const { l, k, a4 } = vanish(s);
        if (!l || !k) return "우변의 항이 빠짐";
        if (!isInt(a4)) return "상수항의 부호를 바꾼 잘못이 정수가 아님";
        // 이 잘못의 값이 다른 보기보다 훨씬 크면 풀지 않고 지울 수 있다.
        if (Math.abs(2 * a4 - s[2] - s[3]) > 12) return "잘못의 값이 너무 큼";
        if (!fourDistinct(s[2] - s[3], vanishWrong(s))) return "오답이 넷이 아님";
        return false;
      },
      count: 10,
      // 두 식의 이름을 맞바꾸거나 x를 -x로 바꾸면 a, b의 절댓값과 곱의 부호가 그대로이다.
      twin: (_u, _v, a, b) =>
        `${[Math.abs(a), Math.abs(b)].sort((p, q) => p - q)}|${Math.sign(a * b)}`,
      audit(u, v, a, b) {
        // 상수항의 부호를 반대로 본 잘못을 연립방정식으로 따로 풀어 보기의 값과 견준다.
        const { l, k } = vanish([u, v, a, b]);
        const wrong = plus(
          plus(times(E("a"), E(`x${sgn(u)}`)), times(E("b"), E(`x${sgn(v)}`))),
          E(`${-l}x${sgn(-k)}`),
        );
        // a(x+u)+b(x+v)는 상수항의 부호만 바뀐 전개이고 x의 계수는 그대로이다.
        const [a4, b4] = ints(identity(wrong), ["a", "b"]);
        const w = vanishWrong([u, v, a, b])[3][0];
        return a4 - b4 !== w && `상수항의 부호를 바꾼 값이 다름 ${a4 - b4}`;
      },
    },
    make(u, v, a, b) {
      const { l, k } = vanish([u, v, a, b]);
      return {
        branch: a * b > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
        slots: [X.minus(u).tex, X.minus(v).tex, X.times(l).plus(k).tex],
        answer: `$${a - b}$`,
        steps: [
          `$x=${u}$을 대입하면 $a(x${sgn(-u)})$가 $0$이 되므로 ${u - v === 1 ? "" : `$${co(u - v, "b")}=${l * u + k}$이고, `}$b=${b}$이다.`,
          `$x=${v}$를 대입하면 $b(x${sgn(-v)})$가 $0$이 되므로 ${v - u === 1 ? "" : `$${co(v - u, "a")}=${l * v + k}$이고, `}$a=${a}$이다.`,
          `따라서 $a-b=${a - b}$이다.`,
        ],
        wrong: vanishWrong([u, v, a, b]),
      };
    },
    check([s, t, r]) {
      const f = minus(plus(times(E("a"), E(s)), times(E("b"), E(t))), E(r));
      const [a, b] = ints(identity(f), ["a", "b"]);
      return res(a - b, [eq("b", b), eq("a", a)]);
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 전개하지 않고 x=1, x=0을 대입한 두 값으로 상수항을 뺀 계수의 합을 구한다. 공개한 기본 단답형은
   * 계수가 모두 0인 항등식(all-coefficients-zero)과 값이 일정한 식(value-does-not-change)이다.
   * (검토 반영: 처음 판의 «홀수 차수의 계수의 합»(x=1, x=-1을 대입해 두 식을 뺌)은 기본보다 어려웠다.) */
  spec<[number, number, number]>({
    key: "odd-coefficient-sum",
    format: "단답형",
    difficulty: "기본",
    title: "상수항을 뺀 계수의 합",
    ability: "understanding",
    plan: "전개한 식을 계수 문자로 놓은 항등식에 $x=1$, $x=0$을 대입하여 모든 계수의 합과 상수항을 구한다.",
    why: "$x=1$을 대입한 값이 모든 계수의 합이고 $x=0$을 대입한 값이 상수항임을 알아야 한다.",
    concepts: [1, 2],
    pre: [VALUE, EXPAND],
    prompt: "다항식 $(@)^@$을 전개한 식에서 상수항을 제외한 모든 항의 계수의 합을 구하시오.",
    args: [],
    more: {
      domain: "(x²+px+q)ⁿ에서 p, q는 절댓값 1~3, n은 3~5",
      when: "x=1에서의 값이 상수항과 같으면 답이 0이 되어 뺀다. x=1에서의 값이 0이면 «0-…»가 생겨 뺀다.",
      branch: "상수항이 양수 / 음수",
      load: "대입한 값의 절댓값 256 이하",
      each: () =>
        spread(grid(nonzero(3), nonzero(3), span(3, 5)), "odd-coefficient-sum") as [
          number,
          number,
          number,
        ][],
      test(p, q, e) {
        const [f1, f0] = [(1 + p + q) ** e, q ** e];
        if (Math.abs(f1) > 256 || Math.abs(f0) > 256) return "값이 큼";
        if (f1 === f0) return "답이 0";
        if (!f1) return "x=1에서의 값이 0";
        return false;
      },
      count: 10,
      twin: (p, q, e) => `${e}|${1 + p + q}|${q}`,
    },
    make(p, q, e) {
      const base = X.pow(2).plus(X.times(p)).plus(q);
      const [f1, f0] = [(1 + p + q) ** e, q ** e];
      const top = 2 * e;
      return {
        branch: q > 0 ? "상수항이 양수" : "상수항이 음수",
        slots: [base.tex, e],
        answer: `$${f1 - f0}$`,
        steps: [
          `$(${base.tex})^${e}=a_{${top}}x^{${top}}+a_{${top - 1}}x^{${top - 1}}+\\cdots+a_1x+a_0$으로 놓으면 이 등식은 $x$에 대한 항등식이다.`,
          `$x=1$을 대입하면 모든 계수의 합은 $a_{${top}}+a_{${top - 1}}+\\cdots+a_1+a_0=(1${sgn(p)}${sgn(q)})^${e}=${f1}$이다.`,
          `$x=0$을 대입하면 상수항은 $a_0=${wrap(q)}^${e}=${f0}$이다.`,
          `따라서 상수항을 제외한 모든 항의 계수의 합은 $${f1}-${wrap(f0)}=${f1 - f0}$이다.`,
        ],
      };
    },
    check([b, e]) {
      const f = power(E(b), Number(e));
      const [f1, f0] = [at(f, "x", 1), at(f, "x", 0)];
      return res(f1 - f0, [f1, f0]);
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 항등식의 문자가 x가 아니라 k이고, 구하는 것이 x, y이다(k에 대하여 정리한 뒤 두 계수를 0으로 놓는다).
   * 공개한 기본 서술형은 두 방법으로 상수 구하기(two-ways-to-find-constants)와 두 값에서만 성립하는 등식이다. */
  spec<[number, number, number, number, number, number]>({
    key: "fixed-point-for-all-k",
    format: "서술형",
    difficulty: "기본",
    title: "k의 값에 관계없이 성립하는 x, y",
    ability: "reasoning",
    plan: "좌변을 k에 대하여 정리하여 k에 대한 항등식으로 보고, k의 계수와 상수항을 0으로 놓아 연립한다.",
    why: "어느 문자에 대한 항등식인지를 바꾸어 읽어야 한다.",
    concepts: [1, 4],
    pre: [SYSTEM],
    prompt:
      "등식 $(@)x+(@)y+@=0$이 실수 $k$의 값에 관계없이 항상 성립할 때, 실수 $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "x의 계수 ak+b, y의 계수 ck+d(a는 1~3, b, c, d는 절댓값 1~3), 해 x, y는 절댓값 1~4",
      when: "ad-bc=0이면 해가 하나로 정해지지 않는다. 상수항의 k의 계수가 양수인 것만 쓴다(«+-»를 막는다). 상수항의 두 수가 0이면 뺀다.",
      branch: "x, y의 부호가 같음 / 다름",
      load: "상수항의 수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(1, 3), nonzero(3), nonzero(3), nonzero(3), nonzero(4), nonzero(4)),
          "fixed-point-for-all-k",
        ) as [number, number, number, number, number, number][],
      test(a, b, c, d, x, y) {
        if (a * d - b * c === 0) return "해가 하나가 아님";
        const [e, f] = [-(a * x + c * y), -(b * x + d * y)];
        if (e <= 0 || !f) return "상수항의 꼴";
        return false;
      },
      count: 10,
      // 답의 x, y를 맞바꾸거나 부호를 함께 바꾼 것은 같은 문항으로 본다.
      twin: (_a, _b, _c, _d, x, y) =>
        `${[Math.abs(x), Math.abs(y)].sort((s, t) => s - t)}|${Math.sign(x * y)}`,
      audit(a, b, c, d, x, y) {
        // 대안(k=0, k=1을 대입)으로 연립해도 같은 x, y가 나오는가.
        const [e, f] = [-(a * x + c * y), -(b * x + d * y)];
        const s = plus(
          plus(times(E(`${co(a, "k")}${sgn(b)}`), E("x")), times(E(`${co(c, "k")}${sgn(d)}`), E("y"))),
          E(`${co(e, "k")}${sgn(f)}`),
        );
        const got = ints([put(s, "k", 0), put(s, "k", 1)], ["x", "y"]);
        return (got[0] !== x || got[1] !== y) && "대안의 값이 다름";
      },
    },
    make(a, b, c, d, x, y) {
      const [e, f] = [-(a * x + c * y), -(b * x + d * y)];
      const k1 = X.times(a).plus(Y.times(c)).plus(e);
      const k0 = X.times(b).plus(Y.times(d)).plus(f);
      return {
        branch: x * y > 0 ? "x, y의 부호가 같음" : "x, y의 부호가 다름",
        slots: [P.coef([a, b], "k").tex, P.coef([c, d], "k").tex, P.coef([e, f], "k").tex],
        answer: `$x=${x}$, $y=${y}$`,
        steps: [
          `$x$, $y$를 상수처럼 보면 주어진 등식은 모든 실수 $k$에 대하여 성립하므로 $k$에 대한 항등식이다.`,
          [
            `좌변을 $k$에 대하여 정리하면 $(${k1.tex})k+(${k0.tex})=0$이다.`,
            `$k$가 든 항과 들지 않은 항을 나누었으나 묶어 정리하지 않았다.`,
            `$k$에 서로 다른 두 수를 대입하여 얻은 두 식을 연립해도 된다.`,
            `$x$, $y$에 대한 항등식으로 보고 $x$의 계수 $${P.coef([a, b], "k").tex}$를 $0$으로 놓았다.`,
          ],
          [
            `이 등식이 모든 실수 $k$에 대하여 성립하므로 $${k1.tex}=0$, $${k0.tex}=0$이다.`,
            `두 식 가운데 하나만 세웠다.`,
            `$k=0$, $k=1$을 대입하여 $${k0.tex}=0$, $${k1.plus(k0).tex}=0$을 얻어도 된다.`,
            `$k$의 계수만 $0$으로 놓았다.`,
          ],
          [
            `두 식을 연립한다. ${eliminate(a, c, e, b, d, f, y)} 이를 첫째 식에 대입하면 $${X.times(a).plus(c * y + e).tex}=0$이므로 $x=${x}$이다.`,
            `$x$, $y$ 가운데 하나만 구하였다.`,
            `한 식을 한 문자에 대하여 풀어 다른 식에 대입해도 된다.`,
            `연립할 때 한 식의 상수항을 이항하면서 부호를 바꾸지 않았다.`,
          ],
          `따라서 $x=${x}$, $y=${y}$이다.`,
        ],
      };
    },
    check([s, t, u]) {
      const sum = plus(plus(times(E(s), E("x")), times(E(t), E("y"))), E(u));
      const [c0, c1] = identity(sum, "k");
      need(degree(sum, "k") === 1, "k에 대한 일차식이 아님");
      const [x, y] = ints([c1, c0], ["x", "y"]);
      return res(`$x=${x}$, $y=${y}$`, [sum], [c1, c0], [eq("x", x), eq("y", y)]);
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 인수의 한쪽(x²+px+c)의 계수가 미지수라, 상수항 → x의 계수 → x²의 계수의 차례로 풀어야 한다. 공개한
   * 응용 객관식은 치환을 되돌리기(undo-a-substitution)와 일정한 비(constant-ratio)이다. */
  spec<Factor>({
    key: "unknown-factor-of-a-cubic",
    format: "객관식",
    difficulty: "응용",
    title: "계수를 모르는 인수가 있는 삼차식",
    ability: "problem_solving",
    plan: "상수항을 비교하여 q를, x의 계수를 비교하여 p를 구한 뒤 x²의 계수에서 a를 구한다.",
    why: "모르는 문자가 셋이라, 한 문자만 남는 계수부터 차례로 비교해야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, EQUATION],
    prompt:
      "등식 $x^3+ax^2@=(x^2+px@)(x+q)$가 $x$에 대한 항등식일 때, 상수 $a$의 값은? (단, $p$, $q$는 상수이다.)",
    args: [],
    more: {
      domain: "(x²+px+c)(x+q)에서 p는 절댓값 1~5, q는 절댓값 1~4, c는 절댓값 1~5",
      when: "a=p+q가 0이거나 x의 계수 c+pq가 0이면 뺀다. «x의 계수를 pq로만 본» 잘못이 정수가 아니면 뺀다.",
      branch: "q가 양수 / 음수",
      load: "계수의 절댓값 25 이하",
      each: () =>
        spread(grid(nonzero(5), nonzero(4), nonzero(5)), "unknown-factor-of-a-cubic") as Factor[],
      test(p, q, c) {
        if (!(p + q) || !(c + p * q)) return "항이 빠짐";
        if (!fourDistinct(p + q, factorWrong([p, q, c]))) return "오답이 넷이 아님";
        return false;
      },
      count: 10,
      // c는 답에 쓰이지 않는다(p를 구하는 데만 쓰인다).
      // x를 -x로 바꾸고 양변에 -1을 곱하면 (p, q)가 (-p, -q)가 되고 a의 부호만 바뀐다.
      twin: (p, q) => least(`${p}|${q}`, `${-p}|${-q}`),
      audit(p, q, c) {
        // «x의 계수를 pq로만 본» 잘못을 식에서 따로 풀어 견준다.
        const b = c + p * q;
        const [p2] = ints([minus(times(E("p"), n(q)), n(b))], ["p"]);
        return p2 + q !== factorWrong([p, q, c])[1][0] && "pq로만 본 값이 다름";
      },
    },
    make(p, q, c) {
      const b = c + p * q;
      const d = c * q;
      const tailText = X.times(b).plus(d).tex;
      return {
        branch: q > 0 ? "q가 양수" : "q가 음수",
        slots: [tailText.startsWith("-") ? tailText : `+${tailText}`, sgn(c)],
        answer: `$${p + q}$`,
        steps: [
          `양변의 상수항을 비교하면 $${co(c, "q")}=${d}$이므로 $q=${q}$이다.`,
          `우변의 $x$의 계수는 $${c}+pq$이므로 $${L("p").times(q).plus(c).tex}=${b}$에서 $p=${p}$이다.`,
          `우변의 $x^2$의 계수는 $p+q$이므로 $a=p+q=${p + q}$이다.`,
        ],
        wrong: factorWrong([p, q, c]),
      };
    },
    check([s, t]) {
      const f = minus(E(`x^3+ax^2${s}`), product(E(`x^2+px${t}`), E("x+q")));
      const [q] = ints([coef(f, "x", 0)], ["q"]);
      const g = put(f, "q", q);
      const [pp] = ints([coef(g, "x", 1)], ["p"]);
      const [a] = ints([coef(put(g, "p", pp), "x", 2)], ["a"]);
      return res(a, [eq("q", q), eq("p", pp)]);
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 세 항이 두 일차식씩의 곱이라, 세 수를 대입할 때마다 두 항이 함께 지워지고 한 문자만 남는다. 공개한
   * 세 값으로 정하는 서술형(from-three-values)은 앞에서부터 하나씩 늘어나는 꼴이다. */
  spec<[number, number, number, number, number, number]>({
    key: "three-paired-factors",
    format: "단답형",
    difficulty: "응용",
    title: "두 항씩 지워지는 세 곱",
    ability: "calculation",
    plan: "x에 세 일차식이 0이 되는 값을 차례로 대입하여 a, b, c를 하나씩 구한다.",
    why: "세 수 가운데 어느 것을 넣으면 어느 두 항이 지워지는지 맞추어야 한다.",
    concepts: [2],
    pre: [VALUE, EXPAND],
    prompt:
      "등식 $a(@)(@)+b(@)(@)+c(@)(@)=@$가 $x$에 대한 항등식일 때, 상수 $a$, $b$, $c$에 대하여 $abc$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a(x-u)(x-v)+b(x-v)(x-w)+c(x-w)(x-u)에서 u<v<w는 절댓값 1~3, a, b, c는 절댓값 1~3",
      when: "u, v, w 가운데 0이 있으면 «x-0»이 생겨 뺀다.",
      branch: "abc가 양수 / 음수",
      load: "우변의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(3), nonzero(3), nonzero(3)).filter(
            ([u, v, w]) => u < v && v < w,
          ),
          "three-paired-factors",
        ) as [number, number, number, number, number, number][],
      count: 10,
      // 이름을 바꾸거나 x를 -x로 바꾸면 a, b, c의 묶음은 그대로이고, 전체에 -1을 곱하면 부호가 함께 바뀐다.
      twin: (_u, _v, _w, a, b, c) => signless([a, b, c]),
    },
    make(u, v, w, a, b, c) {
      const [xu, xv, xw] = [X.minus(u), X.minus(v), X.minus(w)];
      const r = xu.times(xv).times(a).plus(xv.times(xw).times(b)).plus(xw.times(xu).times(c));
      return {
        branch: a * b * c > 0 ? "abc가 양수" : "abc가 음수",
        slots: [xu.tex, xv.tex, xv.tex, xw.tex, xw.tex, xu.tex, r.tex],
        answer: `$${a * b * c}$`,
        steps: [
          `$x=${w}$를 대입하면 $b$, $c$가 든 항이 $0$이 되므로 $${co((w - u) * (w - v), "a")}=${r.put("x", w).n}$이고 $a=${a}$이다.`,
          `$x=${u}$을 대입하면 $a$, $c$가 든 항이 $0$이 되므로 $${co((u - v) * (u - w), "b")}=${r.put("x", u).n}$이고 $b=${b}$이다.`,
          `$x=${v}$를 대입하면 $a$, $b$가 든 항이 $0$이 되므로 $${co((v - w) * (v - u), "c")}=${r.put("x", v).n}$이고 $c=${c}$이다.`,
          `따라서 $abc=${a * b * c}$이다.`,
        ],
      };
    },
    check([s1, s2, s3, s4, s5, s6, r]) {
      const f = minus(
        plus(
          plus(times(E("a"), product(E(s1), E(s2))), times(E("b"), product(E(s3), E(s4)))),
          times(E("c"), product(E(s5), E(s6))),
        ),
        E(r),
      );
      const [a, b, c] = ints(identity(f), ["a", "b", "c"]);
      return res(a * b * c, [eq("a", a), eq("b", b), eq("c", c)]);
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 이차식을 (x-h)의 거듭제곱으로 다시 쓴다. x-h=t로 놓아 t에 대한 식으로 바꾸고 계수를 읽는다. 공개한
   * 응용 서술형은 세 값으로 정하는 식(from-three-values)과 일차식의 제곱(square-of-a-linear-expression)이다. */
  spec<[number, number, number, number]>({
    key: "powers-of-a-shift",
    format: "서술형",
    difficulty: "응용",
    title: "x-h의 거듭제곱으로 나타낸 이차식",
    ability: "problem_solving",
    plan: "x-h=t로 놓아 x=t+h를 좌변에 대입하고, t에 대한 식의 계수를 우변과 비교한다.",
    why: "두 변의 꼴이 달라, 한쪽을 다른 쪽의 문자로 바꾸어 같은 꼴로 만들어야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, SQUARE],
    prompt:
      "등식 $@=@(@)^2+b(@)+c$가 $x$에 대한 항등식일 때, 상수 $b$, $c$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "mx²+px+q에서 m은 ±2, ±3, p, q는 절댓값 1~6, h는 절댓값 1~3",
      when: "b나 c가 0이면 뺀다. m이 ±1이면 «1(x-h)²»가 생긴다.",
      branch: "옮기는 수 h가 양수 / 음수",
      load: "c의 절댓값 60 이하",
      each: () =>
        spread(grid([2, 3, -2, -3], nonzero(6), nonzero(6), nonzero(3)), "powers-of-a-shift") as [
          number,
          number,
          number,
          number,
        ][],
      test(m, p, q, h) {
        const [b, c] = [2 * m * h + p, m * h * h + p * h + q];
        if (!b || !c) return "계수가 0";
        if (Math.abs(c) > 60) return "값이 큼";
        // 답의 수가 발문에 이미 적힌 수(좌변의 상수항 · x²의 계수)와 같으면 풀지 않고 맞힐 수 있다.
        if (c === q || b === m) return "답이 발문의 수와 같음";
        return false;
      },
      count: 10,
      // x를 -x로 바꾸면 (p, h)가 (-p, -h)가 되고 b의 부호만 바뀐다.
      // 양변에 -1을 곱하면 (m, b, c)가 (-m, -b, -c)가 된다.
      twin: (m, p, q, h) =>
        `${Math.abs(m)}|${Math.abs(2 * m * h + p)}|${Math.sign(m) * (m * h * h + p * h + q)}`,
      audit(m, p, q, h) {
        const lhs = X.pow(2).times(m).plus(X.times(p)).plus(q);
        const [b, c] = [2 * m * h + p, m * h * h + p * h + q];
        const right = lhs.put("x", T.plus(h));
        const wrong = lhs.put("x", T.minus(h));
        if (!right.eq(T.pow(2).times(m).plus(T.times(b)).plus(c))) return "t로 바꾼 식이 다름";
        // 오류(x=t-h를 대입)는 다른 b, c를 낸다.
        if (wrong.at("t", 1).n === b && wrong.at("t", 0).n === c) return "오류가 정답을 냄";
        // 대안(우변을 x로 전개해 비교)도 같은 b, c를 준다: b-2mh=p, mh²-bh+c=q
        if (b - 2 * m * h !== p || m * h * h - b * h + c !== q) return "대안의 b, c가 다름";
        // 오류(b를 처음 식의 x의 계수 p로 봄)는 정답이 아니다(b≠p는 h≠0에서 성립).
        if (p === b) return "오류가 정답을 냄";
        return false;
      },
    },
    make(m, p, q, h) {
      const lhs = X.pow(2).times(m).plus(X.times(p)).plus(q);
      const [b, c] = [2 * m * h + p, m * h * h + p * h + q];
      const shifted = lhs.put("x", T.plus(h));
      const xh = X.minus(h).tex;
      // 좌변에 x=t+h를 대입한 그대로의 식(전개하기 전)
      const th = `(t${sgn(h)})`;
      const pTerm = p === 1 ? `+${th}` : p === -1 ? `-${th}` : `${sgn(p)}${th}`;
      const put0 = `${lead(m)}${th}^2${pTerm}${sgn(q)}`;
      // 우변을 x에 대하여 전개했을 때 x의 계수와 상수항(b, c를 문자로 둔 채)
      const xCoef = `b${sgn(-2 * m * h)}`;
      const xConst = `${m * h * h}${tail(-h, "b")}+c`;
      return {
        branch: h > 0 ? "옮기는 수 h가 양수" : "옮기는 수 h가 음수",
        slots: [lhs.tex, m, xh, xh],
        answer: `$b=${b}$, $c=${c}$`,
        steps: [
          `두 변의 꼴을 같게 하려고 좌변을 $${xh}$에 대한 식으로 고친다.`,
          [
            `$${xh}=t$로 놓으면 $x=t${sgn(h)}$이므로 좌변에 대입하면 $${put0}$이고, 이를 전개하면 $${shifted.tex}$가 된다.`,
            `$x=t${sgn(h)}$를 좌변에 대입하였으나 전개하지 않았다.`,
            `우변을 $x$에 대하여 전개하여 양변의 계수를 차례로 비교해도 된다.`,
            `$x=t${sgn(-h)}$를 대입하였다.`,
          ],
          [
            `우변은 $${m}t^2+bt+c$이므로 양변의 $t$의 계수와 상수항을 비교하면 $b=${b}$, $c=${c}$이다.`,
            `$b$, $c$ 가운데 하나만 바르게 비교하였다.`,
            `우변을 $x$에 대하여 전개하여 양변의 $x$의 계수와 상수항을 비교한 $${xCoef}=${p}$, $${xConst}=${q}$에서 $b=${b}$, $c=${c}$를 구해도 된다.`,
            `$b$를 $t$의 계수가 아니라 처음 식의 $x$의 계수 $${p}$로 보았다.`,
          ],
          `이때 $t^2$의 계수는 양변 모두 $${m}$으로 같다.`,
          `따라서 $b=${b}$, $c=${c}$이다.`,
        ],
      };
    },
    check([l, m, s, t]) {
      const h = -int(coef(E(s), "x", 0));
      need(same(E(s), E(t)), "두 괄호가 다름");
      const f = minus(
        E(l),
        plus(plus(scale(power(E(s), 2), Number(m)), times(E("b"), E(t))), E("c")),
      );
      const rows = identity(f).filter((r) => !isNil(r));
      const [b, c] = ints(rows, ["b", "c"]);
      const shifted = put(E(l), "x", plus(E("t"), n(h)));
      return res(`$b=${b}$, $c=${c}$`, [shifted], [eq("b", b), eq("c", c)]);
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 세 계수가 모두 k의 이차식이고, 각 이차식은 0이 되는 k가 둘이다. 세 조건을 함께 만족시키는 공통인 값을
   * 골라야 한다(조건 해석 셋). 공개한 심화하 객관식은 이차식의 제곱과 순환하는 계수이다. */
  spec<[number, number, number, number]>({
    key: "common-root-in-k",
    format: "객관식",
    difficulty: "심화하",
    title: "세 계수를 함께 0으로 만드는 k",
    ability: "reasoning",
    plan: "x의 계수, y의 계수, 상수항을 각각 인수분해하여 0이 되는 k를 구하고, 셋에 공통인 값을 고른다.",
    why: "각 조건이 k의 값을 둘씩 주므로, 하나만 보고 고르면 다른 조건을 어긴다.",
    concepts: [1, 4],
    pre: [BY_FACTOR, EQUATION],
    prompt: "등식 $(@)x+(@)y+@=0$이 $x$, $y$에 대한 항등식이 되도록 하는 실수 $k$의 값은?",
    args: [],
    more: {
      domain: "세 계수 (k-r)(k-s), (k-r)(k-t), (k-r)(k-u)에서 r은 절댓값 1~5, s, t, u는 절댓값 1~6",
      when: "r, s, t, u, -r가 모두 달라야 보기가 다섯이 된다. 공통인 값 r의 절댓값이 발문에 적힌 수와 같으면 풀지 않고 고를 수 있어 뺀다.",
      branch: "공통인 값이 양수 / 음수",
      load: "계수의 절댓값 36 이하",
      each: () =>
        spread(grid(nonzero(5), nonzero(6), nonzero(6), nonzero(6)), "common-root-in-k") as [
          number,
          number,
          number,
          number,
        ][],
      test(r, s, t, u) {
        if (new Set([r, s, t, u, -r]).size !== 5) return "보기가 겹침";
        return false;
      },
      count: 10,
      // x와 y의 이름을 바꾸면 s, t가 서로 바뀌고, k를 -k로 바꾸면 네 수의 부호가 함께 바뀐다.
      twin: (r, s, t, u) => {
        const key = (v: number[]) => `${v[0]}|${[...v.slice(1)].sort((p, q) => p - q)}`;
        const [a, b] = [key([r, s, t, u]), key([-r, -s, -t, -u])];
        return a < b ? a : b;
      },
    },
    make(r, s, t, u) {
      const q = (z: number) => P.coef([1, -(r + z), r * z], "k");
      const fac = (z: number) => `(k${sgn(-r)})(k${sgn(-z)})`;
      const two = (z: number) => [r, z].sort((p, w) => p - w).map((v) => `$${v}$`).join(", ");
      return {
        branch: r > 0 ? "공통인 값이 양수" : "공통인 값이 음수",
        slots: [q(s).tex, q(t).tex, q(u).tex],
        answer: `$${r}$`,
        steps: [
          `$x$, $y$에 대한 항등식이 되려면 $x$의 계수, $y$의 계수, 상수항이 모두 $0$이어야 한다.`,
          `$${q(s).tex}=${fac(s)}$이므로 $x$의 계수가 $0$이 되는 $k$는 ${two(s)}이다.`,
          `$${q(t).tex}=${fac(t)}$이므로 $y$의 계수가 $0$이 되는 $k$는 ${two(t)}이다.`,
          `$${q(u).tex}=${fac(u)}$이므로 상수항이 $0$이 되는 $k$는 ${two(u)}이다.`,
          `세 조건을 모두 만족시키는 값은 $k=${r}$이다.`,
        ],
        wrong: [
          [s, `$x$의 계수가 $0$이 되는 값 가운데 $k=${s}$를 골라, $y$의 계수와 상수항이 $0$이 되는지 확인하지 않았다.`],
          [t, `$y$의 계수가 $0$이 되는 값 가운데 $k=${t}$를 골라, $x$의 계수와 상수항이 $0$이 되는지 확인하지 않았다.`],
          [u, `상수항이 $0$이 되는 값 가운데 $k=${u}$를 골라, $x$, $y$의 계수가 $0$이 되는지 확인하지 않았다.`],
          [-r, `세 식에 공통인 인수 $k${sgn(-r)}$에서 $k=${-r}$로 보았다.`],
        ],
      };
    },
    check(slots) {
      const zero = (s: string) => range(-40, 40).filter((v) => at(E(s), "k", v) === 0);
      const [a, b, c] = slots.map(zero);
      const common = a.filter((v) => b.includes(v) && c.includes(v));
      need(common.length === 1, "공통인 값이 하나가 아님");
      return res(common[0], [...new Set([...a, ...b, ...c])]);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: f(f(x))의 계수 비교에서 a²이 주어져 a가 두 값이고, 경우마다 b를 따로 구해 두 일차식을 모두 쓴다(경우 둘).
   * 공개한 심화하 단답형은 두 문자 인수의 곱과 모르는 다항식 지우기이다. */
  spec<[number, number, number]>({
    key: "composed-linear",
    format: "단답형",
    difficulty: "심화하",
    title: "f(f(x))가 주어진 일차식",
    ability: "reasoning",
    plan: "f(x)=ax+b로 놓아 f(f(x))의 계수를 비교하고, a²에서 나오는 두 값의 경우를 따로 푼다.",
    why: "a의 값이 둘이라 경우를 나누어야 하고, 한 경우만 쓰면 답이 달라진다.",
    concepts: [1, 3],
    pre: [EXPAND, "m3-02-01-c3"],
    prompt:
      "일차식 $f(x)$가 모든 실수 $x$에 대하여 $f(f(x))=@$를 만족시킬 때, 가능한 모든 $f(@)$의 값의 곱을 구하시오.",
    args: [],
    more: {
      domain: "f(f(x))=m²x+n에서 m은 2~4, n은 (m+1)과 (m-1)의 배수, 묻는 자리는 절댓값 1~5",
      when: "두 경우의 b가 모두 정수가 되도록 n을 고른다. f(k)가 0이 되는 경우가 있으면 곱이 0이라 뺀다. 곱이 양수인 것은 mk가 -n/(m-1)과 -n/(m+1) 사이에 있을 때뿐이라 묻는 자리를 ±5까지 둔다.",
      branch: "두 값의 곱이 양수 / 음수",
      load: "n의 절댓값 36 이하",
      each: () =>
        spread(
          [2, 3, 4].flatMap((m) => {
            const step = m === 2 ? 3 : m === 3 ? 4 : 15;
            return grid([m], nonzero(Math.floor(36 / step)).map((v) => v * step), nonzero(5));
          }),
          "composed-linear",
        ) as [number, number, number][],
      test(m, nn, k) {
        const prod = (z: number) => (m * z + nn / (m + 1)) * (-m * z + nn / (1 - m));
        if (!prod(k)) return "곱이 0";
        // 두 경우의 f(k)가 같으면 «가능한 값»은 하나이고 곱이라 할 수 없다.
        if (m * k + nn / (m + 1) === -m * k + nn / (1 - m)) return "두 경우의 값이 같음";
        // 묻는 자리를 하나 옮겨도 두 값이 맞바뀌기만 하면 변조 시험이 그 자리를 «답에 닿지 않는 수»로 읽는다.
        if ([k + 1, k - 1, -k].some((z) => prod(z) === prod(k))) return "묻는 자리를 옮겨도 곱이 같음";
        return false;
      },
      count: 10,
      // f를 -f(-x)로 바꾸면 n의 부호만 바뀐다. 묻는 자리 k는 열쇠에 넣지 않는다(식이 같고 묻는 값만 다른 문항).
      twin: (m, nn) => `${m}|${Math.abs(nn)}`,
    },
    make(m, nn, k) {
      const [b1, b2] = [nn / (m + 1), nn / (1 - m)];
      const [f1, f2] = [X.times(m).plus(b1), X.times(-m).plus(b2)];
      const [v1, v2] = [f1.put("x", k).n, f2.put("x", k).n];
      return {
        branch: v1 * v2 > 0 ? "두 값의 곱이 양수" : "두 값의 곱이 음수",
        slots: [X.times(m * m).plus(nn).tex, k],
        answer: `$${v1 * v2}$`,
        steps: [
          `$f(x)=ax+b$ ($a\\neq 0$)로 놓으면 $f(f(x))=a(ax+b)+b=a^2x+ab+b$이다.`,
          `양변의 계수를 비교하면 $a^2=${m * m}$, $(a+1)b=${nn}$이다. $a^2=${m * m}$에서 $a=${m}$ 또는 $a=${-m}$이다.`,
          `$a=${m}$이면 $${co(m + 1, "b")}=${nn}$에서 $b=${b1}$이므로 $f(x)=${f1.tex}$이고 $f(${k})=${v1}$이다.`,
          `$a=${-m}$이면 $${co(1 - m, "b")}=${nn}$에서 $b=${b2}$이므로 $f(x)=${f2.tex}$이고 $f(${k})=${v2}$이다.`,
          `따라서 가능한 $f(${k})$의 값은 $${v1}$, $${v2}$이고 그 곱은 $${v1 * v2}$이다.`,
        ],
      };
    },
    check([r, k]) {
      const f = E(r);
      const [n0, n1] = [int(coef(f, "x", 0)), int(coef(f, "x", 1))];
      const roots = range(-20, 20).filter((a) => a * a === n1 && a !== -1 && a);
      need(roots.length === 2, "a의 값이 둘이 아님");
      const values = roots.map((a) => {
        const b = n0 / (a + 1);
        need(Number.isInteger(b), "b가 정수가 아님");
        return a * Number(k) + b;
      });
      return res(values[0] * values[1], values);
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: f(rx)와 f(x)의 배수를 비교하면 한 계수가 양변에서 함께 지워져 계수 비교로 정해지지 않는다. 차수를 먼저
   * 정하고(조건 해석 하나), 정해지지 않는 계수는 함숫값의 조건으로 정한다(조건 해석 둘). 갈래는 정해지지 않는 계수가
   * 일차항인지 이차항인지이다. 공개한 심화하 서술형은 x를 -x로 바꾸어도 같은 식과 자연수 계수이다. */
  spec<[number, number, number, number, number, number]>({
    key: "scaled-argument",
    format: "서술형",
    difficulty: "심화하",
    title: "f(rx)와 f(x)의 관계로 정하는 다항식",
    ability: "reasoning",
    plan: "최고차항을 비교하여 차수가 2 이하임을 보이고, 이차식으로 놓아 계수를 비교한 뒤 정해지지 않는 계수를 함숫값으로 정한다.",
    why: "차수를 먼저 정해야 하고, 계수 비교로 정해지지 않는 계수가 있다는 것을 알아차려야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, EQUATION],
    prompt:
      "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(@x)=@f(x)@$를 만족시키고 $f(@)=@$이다. $f(x)$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "f(x)=ax²+bx+c에서 r은 2, 3, 곱하는 수는 r 또는 r², a, b는 절댓값 1~3, c는 절댓값 1~4, 함숫값의 자리는 1, -1, 2",
      when: "정해지지 않는 계수가 0이면 «0이라 한» 오류가 정답과 같아져 뺀다. b가 0이면 «-t를 대입한» 오류가 정답과 같아진다.",
      branch: "일차항의 계수가 정해지지 않음 / 이차항의 계수가 정해지지 않음",
      load: "우변의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([2, 3], [1, 2], nonzero(3), nonzero(3), nonzero(4), [1, -1, 2]),
          "scaled-argument",
        ) as [number, number, number, number, number, number][],
      test(_r, e, a, b, c, t) {
        // 함숫값의 자리를 하나 옮겨도 같은 값이 나오면 그 자리가 답에 닿지 않는다(변조 시험).
        const f = (z: number) => a * z * z + b * z + c;
        const free = (z: number) => (e === 1 ? (f(t) - a * z * z - c) / z : (f(t) - b * z - c) / (z * z));
        if ([t + 1, t - 1, -t].some((z) => z && free(z) === (e === 1 ? b : a))) return "자리를 옮겨도 같은 값";
        // 정해진 두 항의 값이 0이면 «a=1에서 a=1»처럼 식이 답을 되풀이한다.
        if (!(e === 1 ? a * t * t + c : b * t + c)) return "정해진 항의 값이 0";
        return false;
      },
      count: 10,
      // x를 -x로 바꾸면 (b, t)가 (-b, -t)가 된다.
      // f를 -f로 바꾸면 (a, b, c)의 부호가 함께 바뀐다.
      // 상수항 c만 다른 것은 c를 x=0에서 따로 구할 뿐 같은 계산이다(둘째 검토 6 — 220/224).
      twin: (r, e, a, b) => `${r}|${e}|${Math.abs(a)}|${Math.abs(b)}`,
      audit(r, e, a, b, c, t) {
        const re = r ** e;
        const f = X.pow(2).times(a).plus(X.times(b)).plus(c);
        const rhs = f.put("x", X.times(r)).minus(f.times(re));
        // 오류 1: f(rx)를 rax²+rbx+c로 쓴 식은 우변과 다르다.
        const slip = X.pow(2).times(r * a).plus(X.times(r * b)).plus(c).minus(f.times(re));
        if (slip.eq(rhs)) return "오류 1이 정답을 냄";
        // 오류 3: 정해지지 않는 계수를 0이라 하면 다른 식이 된다(그 계수는 0이 아니다).
        if (!(e === 1 ? b : a)) return "오류 3이 정답을 냄";
        // 대안(x=0을 대입)은 c를 준다.
        if (rhs.put("x", 0).n !== (1 - re) * c) return "대안의 c가 다름";
        // 오류 4: -t를 대입하면 다른 값을 얻는다.
        if (f.put("x", -t).n === f.put("x", t).n) return "오류 4가 정답을 냄";
        return false;
      },
    },
    make(r, e, a, b, c, t) {
      const re = r ** e;
      const f = X.pow(2).times(a).plus(X.times(b)).plus(c);
      const rhs = f.put("x", X.times(r)).minus(f.times(re));
      const rt = rhs.tex;
      const v = f.put("x", t).n;
      const [A, B, C] = [r * r - re, r - re, 1 - re];
      const diff = X.pow(2).times(L("a").times(A)).plus(X.times(L("b").times(B))).plus(L("c").times(C));
      const linear = e === 1;
      const known = linear
        ? `$x^2$의 계수에서 $${co(A, "a")}=${A * a}$, 상수항에서 $${co(C, "c")}=${C * c}$이므로 $a=${a}$, $c=${c}$이다. $x$의 계수는 양변 모두 $0$이므로 $b$는 계수 비교로 정해지지 않는다.`
        : `$x$의 계수에서 $${co(B, "b")}=${B * b}$, 상수항에서 $${co(C, "c")}=${C * c}$이므로 $b=${b}$, $c=${c}$이다. $x^2$의 계수는 양변 모두 $0$이므로 $a$는 계수 비교로 정해지지 않는다.`;
      const freeName = linear ? "b" : "a";
      const freeValue = linear ? b : a;
      const fixed = linear ? X.pow(2).times(a).plus(c) : X.times(b).plus(c);
      const freeTerm = with0(fixed.put("x", t).n, linear ? t : t * t, linear ? "b" : "a");
      return {
        branch: linear
          ? "일차항의 계수가 정해지지 않음"
          : "이차항의 계수가 정해지지 않음",
        slots: [r, re, rt.startsWith("-") ? rt : `+${rt}`, t, v],
        answer: `$${f.tex}$`,
        steps: [
          [
            `$f(x)$의 차수를 $n$, 최고차항을 $px^n$이라 할 때 $n\\geq 3$이면 양변의 $x^n$의 계수는 $${r}^np$와 $${re}p$인데 $${r}^n\\neq ${re}$이므로 $p=0$이 되어 모순이다. 따라서 $f(x)$의 차수는 $2$ 이하이다.`,
            `최고차항의 계수를 비교하려 하였으나 차수를 정하지 못했다.`,
            `$3$차 이상인 항 $px^n$마다 양변의 계수를 비교하여 $(${r}^n-${re})p=0$, 곧 $p=0$임을 보여도 된다.`,
            // 일차항이 정해지지 않는 갈래는 우변에 이차항이 있어 «일차식으로 놓음»이 일어나지 않는다(검토 235 · 237 …).
            linear
              ? `차수를 따지지 않고 우변에 이차항이 있다는 것만으로 $f(x)$를 이차식으로 놓았다.`
              : `우변이 이차식이 아니라고 보아 $f(x)$를 일차식으로 놓았다.`,
          ],
          [
            `$f(x)=ax^2+bx+c$로 놓으면 $f(${r}x)-${re}f(x)=${diff.tex}$이다.`,
            `$f(${r}x)$를 바르게 나타냈으나 $${re}f(x)$를 빼서 정리하지 않았다.`,
            `$f(${r}x)$와 $${re}f(x)$를 각각 전개한 뒤 같은 차수끼리 견주어도 된다.`,
            `$f(${r}x)$를 $${r}ax^2+${r}bx+c$로 썼다.`,
          ],
          [
            `이 식이 $${rt}$와 같으므로 ${known}`,
            `계수 비교로 정해지는 두 계수 가운데 하나만 구하였다.`,
            `$x=0$을 대입하여 $f(0)=${re}f(0)${sgn(C * c)}$에서 $c=${c}$를 먼저 구하고, 남은 계수를 비교해도 된다.`,
            linear
              ? `$x$의 계수도 비교하여 $b=0$이라 하였다.`
              : `$x^2$의 계수도 비교하여 $a=0$이라 하였다.`,
          ],
          [
            `$f(${t})=${v}$이므로 $${freeTerm}=${v}$에서 $${freeName}=${freeValue}$이다.`,
            `$f(${t})=${v}$를 $${freeName}$에 대한 식으로 세웠다.`,
            `구한 계수를 넣은 식에 $x=${t}$을 대입하여 $${freeName}$에 대한 일차방정식을 풀어도 된다.`,
            `$f(${t})$을 계산할 때 $x$에 $${t}$ 대신 $${-t}$을 대입하였다.`,
          ],
          `따라서 $f(x)=${f.tex}$이다.`,
        ],
      };
    },
    check([r, re, rt, t, v]) {
      const f = E("ax^2+bx+c");
      const shifted = put(f, "x", times(n(Number(r)), E("x")));
      const diff = minus(shifted, scale(f, Number(re)));
      const rows = identity(minus(diff, E(`0${rt}`))).filter((s) => !isNil(s));
      const [a, b, c] = ints([...rows, minus(put(f, "x", Number(t)), n(Number(v)))], ["a", "b", "c"]);
      const free = Number(re) === Number(r) ? eq("b", b) : eq("a", a);
      const known = Number(re) === Number(r) ? [eq("a", a), eq("c", c)] : [eq("b", b), eq("c", c)];
      return res(poly([a, b, c]), [Number(re)], [diff], known, [free]);
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: 조건식이 세 문자의 합이고, 한 문자를 없앤 뒤 두 문자에 대한 항등식으로 비교한다. 공개한 조건식이 있는
   * 객관식(constant-under-a-condition)은 두 문자 일차 조건과 값이 일정한 이차식이다. */
  spec<Three>({
    key: "three-letters-sum-zero",
    format: "객관식",
    difficulty: "심화중",
    title: "세 문자의 합이 0일 때의 항등식",
    ability: "problem_solving",
    plan: "z=-x-y를 대입하여 x, y에 대한 항등식으로 바꾸고 x², xy, y²의 계수를 비교한다.",
    why: "조건식으로 한 문자를 없애야 하고, 없앤 뒤 두 변의 세 계수를 함께 맞추어야 한다.",
    concepts: [4, 5],
    pre: [EXPAND, SYSTEM],
    prompt:
      "$x+y+z=0$을 만족시키는 모든 실수 $x$, $y$, $z$에 대하여 등식 $ax^2+by^2+cz^2=@$이 성립할 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값은?",
    args: [],
    more: {
      domain: "우변 pxy+qyz+rzx에서 p, q, r은 절댓값 1~6이고 p-q-r은 짝수",
      when: "c가 0이면 «c를 빠뜨린» 잘못이 정답과 같아진다. 오답이 넷이 되지 않으면 뺀다.",
      branch: "c가 양수 / 음수",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6)).filter(([p, q, r]) => !((p - q - r) % 2)),
          "three-letters-sum-zero",
        ) as Three[],
      test(p, q, r) {
        const { a, b, c } = three([p, q, r]);
        if (!c) return "c가 0";
        if (!fourDistinct(a + b + c, threeWrong([p, q, r]))) return "오답이 넷이 아님";
        return false;
      },
      count: 10,
      // 문자의 이름을 돌려 바꾸면 a, b, c가 돌고, 전체에 -1을 곱하면 부호가 함께 바뀐다.
      twin: (p, q, r) => {
        const { a, b, c } = three([p, q, r]);
        return signless([a, b, c]);
      },
      audit(p, q, r) {
        // «z=x+y를 대입한» 잘못을 항등식으로 따로 풀어 견준다.
        const s = minus(E("ax^2+by^2+cz^2"), E(`${p}xy${sgn(q)}yz${sgn(r)}zx`));
        const [a, b, c] = ints(cells(put(s, "z", E("x+y")), ["x", "y"]).filter((t) => !isNil(t)), ["a", "b", "c"]);
        return a + b + c !== threeWrong([p, q, r])[0][0] && "z=x+y의 값이 다름";
      },
    },
    make(p, q, r) {
      const { a, b, c } = three([p, q, r]);
      const rhs = X.times(Y).times(p).plus(Y.times(L("z")).times(q)).plus(L("z").times(X).times(r));
      const after = X.pow(2).times(-r).plus(X.times(Y).times(p - q - r)).plus(Y.pow(2).times(-q));
      return {
        branch: c > 0 ? "c가 양수" : "c가 음수",
        slots: [rhs.tex],
        answer: `$${a + b + c}$`,
        steps: [
          `$z=-x-y$를 대입하면 좌변은 $(a+c)x^2+2cxy+(b+c)y^2$이고, 우변은 $${after.tex}$이다.`,
          `이 등식이 모든 실수 $x$, $y$에 대하여 성립하므로 계수를 비교하면 $2c=${p - q - r}$, $a+c=${-r}$, $b+c=${-q}$이다.`,
          `따라서 $c=${c}$, $a=${a}$, $b=${b}$이고 $a+b+c=${a + b + c}$이다.`,
        ],
        wrong: threeWrong([p, q, r]),
      };
    },
    check([s]) {
      const f = minus(E("ax^2+by^2+cz^2"), E(s));
      const rows = cells(put(f, "z", E("-x-y")), ["x", "y"]).filter((t) => !isNil(t));
      const [a, b, c] = ints(rows, ["a", "b", "c"]);
      return res(a + b + c, [eq("c", c), eq("a", a), eq("b", b)]);
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: 두 칸 떨어진 함숫값의 차라 이웃한 값을 차례로 더해 갈 수 없고(묻는 자리는 홀수), 차가 이차식이므로
   * f(x)가 삼차식임을 먼저 정해야 한다(조건 해석 둘). 공개한 심화중 단답형은 두 문자의 합에 대한 규칙과 두 이차식이다.
   * 둘째 검토 13: 처음 판(f(0)만 줌)은 심화중보다 쉬웠다. 차의 일차항의 계수를 상수 p로 두고 f(0)=f(2)를 주어, 이 조건이
   * 주어진 등식에 x=1을 대입한 것임을 읽어 p를 먼저 정하게 한다(조건 해석 셋: 차수 · x=1의 대입 · 홀수 자리). */
  spec<[number, number, number, number]>({
    key: "difference-over-two-steps",
    format: "단답형",
    difficulty: "심화중",
    title: "두 칸 떨어진 함숫값의 차",
    ability: "problem_solving",
    plan: "$f(0)=f(2)$가 등식에 $x=1$을 대입한 식임을 읽어 $p$를 정하고, 차의 차수로 $f(x)$가 삼차식임을 정한 뒤 계수를 비교한다.",
    why: "$f(0)=f(2)$를 $x=1$의 대입으로 읽어야 $p$가 정해지고, $f(0)$에서 두 칸씩만 옮겨 갈 수 있어 홀수에서의 값은 더해 가는 것으로 구할 수 없다.",
    concepts: [1, 3],
    pre: [EXPAND, "m3-02-01-c3"],
    prompt:
      "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(x+1)-f(x-1)=@$를 만족시키고 $f(0)=f(2)=@$일 때, $f(@)$의 값을 구하시오. (단, $p$는 상수이다.)",
    args: [],
    more: {
      domain:
        "f(x)=ax³+bx²+cx+d에서 a는 ±1, ±2, b는 절댓값 1~3, c=-4a-2b(f(0)=f(2)가 되도록), d는 절댓값 1~5, 묻는 자리는 ±1, 3",
      when: "묻는 자리가 짝수이면 f(0)에서 더해 가면 되므로 홀수만 쓴다. c가 0이면 뺀다. 답이 f(0)과 같으면 뺀다.",
      branch: "f(x)의 이차항의 계수가 양수 / 음수(발문의 우변이 아니라 구하는 삼차식의 x²의 계수)",
      load: "답의 절댓값 200 이하",
      each: () =>
        spread(grid([1, -1, 2, -2], nonzero(3), nonzero(5), [1, -1, 3]), "difference-over-two-steps") as [
          number,
          number,
          number,
          number,
        ][],
      test(a, b, d, k) {
        const c = -4 * a - 2 * b;
        if (!c) return "c가 0";
        const v = a * k ** 3 + b * k * k + c * k + d;
        if (!v || Math.abs(v) > 200) return "답의 크기";
        if (v === d) return "답이 f(0)과 같음";
        return false;
      },
      // 비 s : a가 아홉뿐이라(1:-1 · 1:1 · 1:3 · 1:4 · 1:5 · 2:1 · 2:3 · 2:5 · 2:7) 두 갈래 4:4로 여덟을 고른다.
      count: 8,
      // f를 -f로 바꾸면 우변 · f(0) · 답의 부호만 바뀐다. 묻는 자리와 f(0)은 열쇠에 넣지 않는다(f(0)만 다른 것은 같은
      // 계산 — 둘째 검토 4 · 253/256). f(0)=f(2)는 x를 -x로 바꾸면 성립하지 않아 그 짝은 없다.
      // f에 수를 곱한 것도 같은 계산이다(마지막 검토 1 — 254/255 · 251/259). f(x)-f(0)=x(x-2)(ax+s)에서 s=b+2a이므로
      // 비 s : a로 가른다.
      twin: (a, b) => {
        const s = b + 2 * a;
        const g = (function gcd(p: number, q: number): number {
          return q ? gcd(q, p % q) : Math.abs(p);
        })(a, s);
        const sign = Math.sign(a);
        return `${(a / g) * sign}:${(s / g) * sign}`;
      },
    },
    make(a, b, d, k) {
      const c = -4 * a - 2 * b;
      const f = P.coef([a, b, c, d]);
      const v = f.put("x", k).n;
      const [A, p, B] = [6 * a, 4 * b, 2 * a + 2 * c];
      const shown = `${P.coef([A, 0, 0]).tex}+px${B ? sgn(B) : ""}`;
      return {
        branch: b > 0 ? "f(x)의 이차항의 계수가 양수" : "f(x)의 이차항의 계수가 음수",
        slots: [shown, d, k],
        answer: `$${v}$`,
        steps: [
          `주어진 등식에 $x=1$을 대입하면 $f(2)-f(0)=${A}+p${B ? sgn(B) : ""}$이고, $f(0)=f(2)$이므로 $${A}+p${B ? sgn(B) : ""}=0$, 곧 $p=${p}$이다.`,
          `$f(x)$의 차수를 $n$, 최고차항을 $qx^n$이라 하면 $f(x+1)-f(x-1)$에서 $x^n$의 항은 지워지고 $x^{n-1}$의 계수는 $2nq\\neq 0$이어서 남으므로 $n-1=2$, 곧 $n=3$이다.`,
          `$f(0)=${d}$이므로 $f(x)=ax^3+bx^2+cx${sgn(d)}$로 놓으면 $f(x+1)-f(x-1)=6ax^2+4bx+2a+2c$이다.`,
          `계수를 비교하면 $6a=${A}$, $4b=${p}$, $2a+2c=${B}$이므로 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          `따라서 $f(x)=${f.tex}$이고 $f(${k})=${v}$이다.`,
        ],
      };
    },
    check([r, d, k]) {
      need(degree(E(String(r)), "x") === 2, "차가 이차식이 아님");
      // 검산 쪽 도구로 p까지 미지수로 두고, f(2)=f(0)을 함께 풀어 정한다.
      const f = E(`ax^3+bx^2+cx+${wrap(Number(d))}`);
      const diff = minus(put(f, "x", E("x+1")), put(f, "x", E("x-1")));
      const rows = identity(minus(diff, E(String(r))), "x").filter((t) => !isNil(t));
      const [a, b, c, p] = ints([...rows, minus(put(f, "x", 2), n(Number(d)))], ["a", "b", "c", "p"]);
      const value = at(put(put(put(f, "a", a), "b", b), "c", c), "x", Number(k));
      return res(value, [eq("p", p)], [eq("a", a), eq("b", b), eq("c", c)]);
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: k의 이차식이라 조건이 셋이고 미지수 x, y는 둘이다. 두 조건으로 x, y를 구한 뒤 남은 조건이 성립하도록
   * 상수 a를 정한다(조건 해석 둘: k에 대한 항등식 · 해가 존재할 조건). 공개한 심화중 서술형은 세 값이면 충분함과 매개변수에
   * 관계없는 근이다.
   * 검토 반영: 처음 판은 발문이 이미 k에 대하여 정리되어 있어 심화중보다 쉬웠다. 발문을 x, y에 대하여 묶은 꼴로 주어
   * k에 대하여 다시 정리하는 단계를 더한다. */
  spec<[number, number, number, number, number, number, number]>({
    key: "consistent-fixed-point",
    format: "서술형",
    difficulty: "심화중",
    title: "k의 값에 관계없이 성립하는 x, y가 있을 조건",
    ability: "reasoning",
    plan: "k에 대한 항등식에서 세 식을 얻고, a가 없는 두 식으로 x, y를 구한 뒤 나머지 식에 대입하여 a를 정한다.",
    why: "식이 미지수보다 많아, 해가 있으려면 남은 식도 성립해야 한다는 것을 읽어야 한다.",
    concepts: [1, 4],
    pre: [SYSTEM],
    prompt:
      "등식 $(@)x+(@)y+@=0$이 실수 $k$의 값에 관계없이 항상 성립하도록 하는 실수 $x$, $y$가 존재할 때, 상수 $a$의 값과 그때의 $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "k²의 계수 px+qy+a(p는 1, 2), k의 계수 x+sy+u, 상수항 vx+wy+z(q, s, w는 절댓값 1~3, v는 ±1, ±2, 해 x, y는 절댓값 1~3)",
      when: "두 식의 x, y의 계수가 비례하면 해가 하나가 아니다. a나 두 식의 상수항이 0이면 뺀다.",
      branch: "a가 양수 / 음수",
      load: "상수항의 절댓값 20 이하",
      each: () =>
        spread(
          grid([1, 2], nonzero(3), nonzero(3), [1, -1, 2, -2], nonzero(3), nonzero(3), nonzero(3)),
          "consistent-fixed-point",
        ) as [number, number, number, number, number, number, number][],
      test(p, q, s, v, w, x, y) {
        if (w - s * v === 0) return "해가 하나가 아님";
        // 첫째 식과 둘째 식의 x, y 부분이 같으면 a가 둘째 식의 상수항 그대로이다(발문에 준 것이 정답).
        if (p === 1 && q === s) return "a가 발문의 수 그대로";
        const [u, z, a] = [-(x + s * y), -(v * x + w * y), -(p * x + q * y)];
        if (!u || !z || !a) return "상수항이 0";
        return false;
      },
      count: 10,
      twin: (p, q, _s, _v, _w, x, y) =>
        `${-(p * x + q * y)}|${[x, y].sort((m, k) => m - k)}`,
      audit(p, q, s, v, w, x, y) {
        // 대안(k에 0, 1, -1을 대입한 세 식)으로 풀어도 같은 a, x, y가 나오는가.
        const [u, z] = [-(x + s * y), -(v * x + w * y)];
        const sum = plus(
          plus(
            times(E("k^2"), E(`${X.times(p).plus(Y.times(q)).tex}+a`)),
            times(E("k"), E(X.plus(Y.times(s)).plus(u).tex)),
          ),
          E(X.times(v).plus(Y.times(w)).plus(z).tex),
        );
        const [got0, got1] = ints([put(sum, "k", 0), minus(put(sum, "k", 1), put(sum, "k", -1))], ["x", "y"]);
        if (got0 !== x || got1 !== y) return "대안의 x, y가 다름";
        return false;
      },
    },
    make(p, q, s, v, w, x, y) {
      const [u, z, a] = [-(x + s * y), -(v * x + w * y), -(p * x + q * y)];
      const l1 = `${X.times(p).plus(Y.times(q)).tex}+a`;
      const l2 = X.plus(Y.times(s)).plus(u);
      const l3 = X.times(v).plus(Y.times(w)).plus(z);
      // 발문은 x, y에 대하여 묶은 꼴: x의 계수 pk²+k+v, y의 계수 qk²+sk+w, 상수항 ak²+uk+z
      const K = L("k");
      const xs = K.pow(2).times(p).plus(K).plus(v).tex;
      const ys = K.pow(2).times(q).plus(K.times(s)).plus(w).tex;
      const cs = `ak^2${tail(u, "k")}${sgn(z)}`;
      return {
        branch: a > 0 ? "a가 양수" : "a가 음수",
        slots: [xs, ys, cs],
        answer: `$a=${a}$, $x=${x}$, $y=${y}$`,
        steps: [
          `$x$, $y$를 상수처럼 보면 주어진 등식은 $k$에 대한 항등식이다.`,
          [
            `좌변을 $k$에 대하여 정리하면 $(${l1})k^2+(${l2.tex})k+(${l3.tex})=0$이다. 이 식이 $k$에 대한 항등식이므로 $k^2$, $k$의 계수와 상수항이 모두 $0$이다. 곧 $${l1}=0$, $${l2.tex}=0$, $${l3.tex}=0$이다.`,
            `좌변을 $k$에 대하여 정리하였으나 세 식 가운데 일부만 세웠다.`,
            `$k$에 서로 다른 세 수를 대입하여 얻은 세 식을 써도 된다.`,
            `$k$에 대한 항등식이 아니라 $x$에 대한 항등식으로 보고 $x$의 계수를 $0$으로 놓았다.`,
          ],
          [
            `$a$가 없는 두 식 $${l2.tex}=0$, $${l3.tex}=0$을 연립하여 풀면 $x=${x}$, $y=${y}$이다.`,
            `$x$, $y$ 가운데 하나만 구하였다.`,
            `한 식을 한 문자에 대하여 풀어 다른 식에 대입해도 된다.`,
            `연립할 때 한 식의 상수항을 이항하면서 부호를 바꾸지 않았다.`,
          ],
          [
            `이 $x$, $y$가 첫째 식도 만족시켜야 하므로 $${X.times(p).plus(Y.times(q)).put("x", x).put("y", y).n}+a=0$에서 $a=${a}$이다.`,
            `구한 $x$, $y$를 첫째 식에 대입하는 식을 세웠다.`,
            `구한 $x$, $y$를 처음 등식에 대입하여 $k^2$의 계수가 $0$이 되게 해도 된다.`,
            `$a$를 구할 때 이항하면서 부호를 바꾸지 않아 $a=${-a}$라 하였다.`,
          ],
          `따라서 $a=${a}$이고, 그때 $x=${x}$, $y=${y}$이다.`,
        ],
      };
    },
    check([s1, s2, s3]) {
      const sum = plus(plus(times(E(s1), E("x")), times(E(s2), E("y"))), E(s3));
      need(degree(sum, "k") === 2, "k에 대한 이차식이 아님");
      const [c0, c1, c2] = identity(sum, "k");
      const [x, y] = ints([c1, c0], ["x", "y"]);
      const [a] = ints([put(put(c2, "x", x), "y", y)], ["a"]);
      return res(`$a=${a}$, $x=${x}$, $y=${y}$`, [c1, c0], [eq("x", x), eq("y", y)], [eq("a", a)]);
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: f(x)f(-x)는 x의 짝수 차수의 항만 남아 b가 b²으로만 나타난다. 상수항에서 c의 두 값 가운데 조건으로
   * 하나를 고르고(경우 하나), b는 두 값을 모두 남긴다(경우 둘). 공개한 심화중 서술형과 판단이 다르다. */
  spec<[number, number]>({
    key: "product-with-reflection",
    format: "서술형",
    difficulty: "심화중",
    title: "f(x)f(-x)로 정하는 이차식",
    ability: "reasoning",
    plan: "f(x)=x²+bx+c로 놓아 f(x)f(-x)=(x²+c)²-b²x²로 정리하고, 상수항과 x²의 계수를 비교한다.",
    why: "c는 조건으로 하나를 고르고 b는 두 값을 모두 남겨야 해서, 두 경우의 처리가 다르다.",
    concepts: [1, 3],
    pre: [SQUARE_GAP, "m3-02-01-c3"],
    prompt:
      "최고차항의 계수가 $1$인 이차식 $f(x)$가 모든 실수 $x$에 대하여 $f(x)f(-x)=@$를 만족시키고 $f(0)>0$이다. 가능한 $f(x)$를 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "f(x)=x²±mx+s에서 s는 1~6, m은 1~6",
      when: "x²의 계수 2s-m²가 0이면 우변이 두 항이 되어 뺀다.",
      branch: "우변의 x²의 계수가 양수 / 음수",
      load: "상수항 36 이하",
      each: () => spread(grid(span(1, 6), span(1, 6)), "product-with-reflection") as [number, number][],
      test(s, m) {
        return 2 * s - m * m === 0 && "x²의 계수가 0";
      },
      count: 10,
      twin: (s, m) => `${s}|${m}`,
      audit(s, m) {
        const f = (b: number, c: number) => X.pow(2).plus(X.times(b)).plus(c);
        const target = f(m, s).times(f(-m, s));
        // 오류(f(-x)를 -x²-bx+c로 씀)는 우변과 다른 식을 낸다.
        if (f(m, s).times(X.pow(2).times(-1).minus(X.times(m)).plus(s)).eq(target)) return "오류 1이 정답을 냄";
        // 대안(x=0을 대입)은 f(0)²=s²을 준다.
        if (target.put("x", 0).n !== s * s) return "대안의 값이 다름";
        return false;
      },
    },
    make(s, m) {
      const P2 = 2 * s - m * m;
      const rhs = P.coef([1, 0, P2, 0, s * s]);
      const [f1, f2] = [X.pow(2).plus(X.times(m)).plus(s), X.pow(2).plus(X.times(-m)).plus(s)];
      return {
        branch: P2 > 0 ? "우변의 x²의 계수가 양수" : "우변의 x²의 계수가 음수",
        slots: [rhs.tex],
        answer: `$${f1.tex}$, $${f2.tex}$`,
        steps: [
          [
            `$f(x)=x^2+bx+c$로 놓으면 $f(-x)=x^2-bx+c$이므로 $f(x)f(-x)=(x^2+c)^2-b^2x^2=x^4+(2c-b^2)x^2+c^2$이다.`,
            `$f(-x)$를 바르게 썼으나 두 식의 곱을 정리하지 않았다.`,
            `$(x^2+bx+c)(x^2-bx+c)$를 직접 전개하여 정리해도 된다.`,
            `$f(-x)$를 $-x^2-bx+c$로 썼다.`,
          ],
          [
            `상수항을 비교하면 $c^2=${s * s}$이고, $f(0)=c>0$이므로 $c=${s}$이다.`,
            `$c^2=${s * s}$을 세웠으나 $c$의 부호를 정하지 않았다.`,
            `$x=0$을 대입하면 $\\{f(0)\\}^2=${s * s}$이고 $f(0)>0$이므로 $f(0)=c=${s}$이다.`,
            `$f(0)>0$을 쓰지 않고 $c=${-s}$로 놓았다.`,
          ],
          [
            `$x^2$의 계수를 비교하면 $2c-b^2=${P2}$이므로 $b^2=${m * m}$이고, $b=${m}$ 또는 $b=${-m}$이다.`,
            `$b^2=${m * m}$을 세웠으나 $b$의 값을 구하지 않았다.`,
            `$c=${s}$를 넣은 $(x^2${sgn(s)})^2-b^2x^2$을 우변과 견주어 $b^2x^2=${lead(m * m)}x^2$을 얻어도 된다.`,
            `$b=${m}$만 답하였다.`,
          ],
          `두 식 모두 최고차항의 계수가 $1$이고 $f(0)=${s}$로 양수이므로 조건을 만족시킨다.`,
          `따라서 가능한 $f(x)$는 $${f1.tex}$, $${f2.tex}$이다.`,
        ],
      };
    },
    check([r]) {
      const g = E(r);
      need(degree(g) === 4 && int(coef(g, "x", 4)) === 1, "꼴이 다름");
      const q = int(coef(g, "x", 0));
      const c = range(1, 40).find((v) => v * v === q);
      need(c !== undefined, "c가 정수가 아님");
      const b2 = 2 * c! - int(coef(g, "x", 2));
      const m = range(1, 40).find((v) => v * v === b2);
      need(m !== undefined, "b가 정수가 아님");
      const f = (b: number) => poly([1, b, c!]);
      need(same(product(f(m!), f(-m!)), g), "우변과 다름");
      return res(
        `$${P.coef([1, m!, c!]).tex}$, $${P.coef([1, -m!, c!]).tex}$`,
        [E("x^4+(2c-b^2)x^2+c^2")],
        [eq("c", c!)],
        [eq("b^2", b2)],
      );
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: f(f(x))가 사차식이라는 것에서 f(x)가 이차식임을 정하고, 최고차항 · x³ · x²의 계수 차례로 a, b, c를 구한다.
   * 상수항으로 c를 구하면 c의 이차방정식이 되어 근을 잘못 고르기 쉽다. 공개한 심화상 객관식은 함숫값이 이어지는
   * 항등식이다. */
  spec<Compose>({
    key: "composed-quadratic",
    format: "객관식",
    difficulty: "심화상",
    title: "f(f(x))가 주어진 이차식",
    ability: "problem_solving",
    plan: "차수에서 f(x)가 이차식임을 정하고 f(x)=ax²+bx+c로 놓아 높은 차수의 계수부터 비교한다.",
    why: "차수를 먼저 정해야 하고, 계수를 비교하는 차례를 잘못 고르면 이차방정식이 생겨 두 근 가운데 하나를 골라야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, "m3-02-01-c3"],
    prompt:
      "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(f(x))=@$를 만족시킬 때, $f(@)$의 값은?",
    args: [],
    more: {
      // 오답이 정수가 되려면 a=±1에 b가 짝수여야 한다(a=±2이면 b가 홀수이면서 4의 배수여야 해서 없다). 상수항 c만
      // 다른 짝을 막으면 서로 다른 문항이 b마다 하나라 b를 ±6까지 넓혀도 넷이다(b=±6은 오답 넷이 서로 다르지 않다 —
      // 둘째 검토 4).
      domain: "f(x)=ax²+bx+c에서 a는 ±1, ±2, b는 절댓값 1~6, c는 절댓값 1~4, 묻는 자리는 ±1, ±2",
      when: "오답의 값이 정수가 아니거나 서로 같으면 뺀다.",
      branch: "f(x)의 최고차항의 계수가 양수 / 음수",
      load: "우변의 계수의 절댓값 120 이하",
      each: () =>
        spread(grid([1, -1, 2, -2], nonzero(6), nonzero(4), [1, -1, 2, -2]), "composed-quadratic") as Compose[],
      test(a, b, c, k) {
        if (composeCs(a, b, c).some((v) => Math.abs(v) > 120)) return "계수가 큼";
        if (!fourDistinct(fAt(a, b, c, k), composeWrong([a, b, c, k]))) return "오답이 넷이 아님";
        return false;
      },
      count: 4,
      // f를 -f(-x)로 바꾸면 (a, b, c)가 (-a, b, -c)가 된다. 묻는 자리는 열쇠에 넣지 않는다. f(x)의 상수항 c만 다른
      // 것은 a, b를 같은 차례로 구하는 같은 계산이다(둘째 검토 4 — 313 · 305 · 311).
      twin: (a, b) => `${Math.abs(a)}|${b}`,
      audit(a, b, c) {
        // 상수항 조건 ac²+bc+c=상수의 두 근이 c와 «골라낸 다른 근»인가.
        const l0 = composeCs(a, b, c)[4];
        const c4 = -(b + 1) / a - c;
        return a * c4 * c4 + b * c4 + c4 !== l0 && "다른 근이 상수항 조건을 만족시키지 않음";
      },
    },
    make(a, b, c, k) {
      const cs = composeCs(a, b, c);
      const f = P.coef([a, b, c]);
      return {
        branch: a > 0 ? "f(x)의 최고차항의 계수가 양수" : "f(x)의 최고차항의 계수가 음수",
        slots: [P.coef(cs).tex, k],
        answer: `$${fAt(a, b, c, k)}$`,
        steps: [
          `$f(x)$의 차수를 $n$이라 하면 $f(f(x))$의 차수는 $n^2$이므로 $n^2=4$, 곧 $n=2$이다. $f(x)=ax^2+bx+c$로 놓는다.`,
          `$f(f(x))$에서 $x^4$의 계수는 $a^3$이므로 $a^3=${cs[0]}$, $a=${a}$이고, $x^3$의 계수는 $2a^2b$이므로 $${co(2 * a * a, "b")}=${cs[1]}$, $b=${b}$이다.`,
          `$x^2$의 계수는 $ab^2+2a^2c+ab$이므로 $${with0(a * b * b + a * b, 2 * a * a, "c")}=${cs[2]}$에서 $c=${c}$이다.`,
          `이때 $x$의 계수 $2abc+b^2=${cs[3]}$와 상수항 $ac^2+bc+c=${cs[4]}$도 우변과 같으므로 $f(x)=${f.tex}$는 조건을 만족시킨다.`,
          `따라서 $f(${k})=${fAt(a, b, c, k)}$이다.`,
        ],
        wrong: composeWrong([a, b, c, k]),
      };
    },
    check([r, k]) {
      const g = E(r);
      need(degree(g) === 4, "사차식이 아님");
      const f = E("ax^2+bx+c");
      const ff = put(f, "x", f);
      const d = minus(ff, g);
      const [a] = range(-5, 5).filter((v) => v && v ** 3 === int(coef(g, "x", 4)));
      const d1 = put(d, "a", a);
      const [b] = ints([coef(d1, "x", 3)], ["b"]);
      const d2 = put(d1, "b", b);
      const [c] = ints([coef(d2, "x", 2)], ["c"]);
      need(identity(put(d2, "c", c)).every(isNil), "우변과 다름");
      return res(a * Number(k) ** 2 + b * Number(k) + c, [eq("b", b), eq("c", c)]);
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: f(x)와 f(1-x)가 짝을 이루어, x=k와 x=1-k를 함께 대입한 두 식에서 f(1-k)를 없앤다. 없앨 때 곱하는
   * 수가 x의 값이다. 공개한 x를 -x로 바꾸는 단답형(replace-x-by-minus-x)은 짝이 -x이고 계수가 상수이다.
   * 검토 반영: 처음 판은 짝 대입 하나로 끝나 심화상보다 쉬웠다. 우변의 최고차항의 계수를 상수 a로 두고 f(1)의 값을
   * 주어, x=0과 x=1을 대입하여 a를 먼저 정하게 한다(조건 해석 둘: a를 정하는 짝 · f(2)를 정하는 짝). */
  spec<Mirror>({
    key: "x-and-one-minus-x",
    format: "객관식",
    difficulty: "심화상",
    title: "f(x)와 xf(1-x)가 엮인 항등식",
    ability: "problem_solving",
    plan: "$x=0$, $x=1$을 대입하여 상수 $a$를 정하고, $x=k$와 $x=1-k$를 대입한 두 식에서 둘째 식에 $k$를 곱해 빼서 $f(1-k)$를 없앤다.",
    why: "짝이 되는 두 값을 두 번 찾아야 하고, 없앨 때 곱하는 수가 상수가 아니라 대입한 값이라 계수가 $1-k+k^2$이 된다.",
    concepts: [1, 2],
    pre: [VALUE, SYSTEM],
    prompt:
      "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(x)+xf(1-x)=@$를 만족시키고 $f(1)=@$일 때, $f(@)$의 값은? (단, $a$는 상수이다.)",
    args: [],
    more: {
      domain:
        "f(x)=αx²+βx+γ에서 α는 ±1, ±2, β, γ는 절댓값 1~3, 묻는 자리는 2(3, -2도 넣어 보았으나 1-k+k²=7, 1-k² 등으로 나누는 오답이 정수가 되지 않아 오답 넷을 하나도 채우지 못했다)",
      when: "묻는 자리가 0이나 1이면 대입 하나로 끝나고, ±1이면 오답 하나가 정해지지 않는다. 오답이 정수가 아니면 뺀다.",
      branch: "f(x)의 최고차항의 계수가 양수 / 음수",
      load: "우변의 계수의 절댓값 20 이하",
      // 상수항 γ만 다른 짝을 막아 β를 ±4까지 넓힌다(둘째 검토 6).
      each: () => spread(grid([1, -1, 2, -2], nonzero(4), nonzero(3), [2]), "x-and-one-minus-x") as Mirror[],
      test(al, be, ga, k) {
        const f = X.pow(2).times(al).plus(X.times(be)).plus(ga);
        if (!fourDistinct(f.put("x", k).n, mirrorWrong([al, be, ga, k]))) return "오답이 넷이 아님";
        // f(1)이 발문의 다른 수(묻는 자리 · 우변의 수)와 같으면 a를 정하는 식이 그 수를 되풀이한다.
        if (f.put("x", 1).n === f.put("x", k).n) return "f(1)이 정답과 같음";
        // x=1을 대입한 우변 a+(β+2γ)에서 더하는 수가 0이면 «a+0»이 생긴다.
        if (be + 2 * ga === 0) return "a에 더하는 수가 0";
        return false;
      },
      // 갈래(α의 부호)마다 절반 이하를 지키면 여덟이다.
      count: 8,
      // f를 -f로 바꾸면 우변과 답의 부호만 바뀐다. f(x)의 상수항 γ만 다른 것은 같은 계산이다(둘째 검토 6 — 322/326).
      twin: (al, be) => least(`${al}|${be}`, `${-al}|${-be}`),
      audit(al, be, ga, k) {
        // 정답이 두 식을 소거한 식 (1-k+k²)f(k)=R(k)-kR(1-k)를 만족시키는가.
        const r = mirrorRhs(al, be, ga);
        const v = al * k * k + be * k + ga;
        return (1 - k + k * k) * v !== r.put("x", k).n - k * r.put("x", 1 - k).n && "소거한 식이 다름";
      },
    },
    make(al, be, ga, k) {
      const r = mirrorRhs(al, be, ga);
      const [rk, rj] = [r.put("x", k).n, r.put("x", 1 - k).n];
      const v = al * k * k + be * k + ga;
      const j = 1 - k;
      const mul = (m: number) => (m === 1 ? "+" : m === -1 ? "-" : sgn(m));
      // 우변의 최고차항의 계수(= f의 최고차항의 계수 α)를 a로 둔다.
      const rest = r.minus(X.pow(3).times(al));
      const shown = `ax^3${rest.tex.startsWith("-") ? "" : "+"}${rest.tex}`;
      const [r0, rest1, f1] = [r.put("x", 0).n, rest.put("x", 1).n, al + be + ga];
      return {
        branch: al > 0 ? "f(x)의 최고차항의 계수가 양수" : "f(x)의 최고차항의 계수가 음수",
        slots: [shown, f1, k],
        answer: `$${v}$`,
        steps: [
          `$x=0$을 대입하면 $f(0)=${r0}$이다.`,
          `$x=1$을 대입하면 $f(1)+f(0)=a${sgn(rest1)}$이고, $f(1)=${f1}$이므로 $${f1 + r0}=a${sgn(rest1)}$에서 $a=${al}$이다.`,
          `따라서 주어진 등식의 우변은 $${r.tex}$이다.`,
          `$x=${k}$를 대입하면 $f(${k})${mul(k)}f(${j})=${rk}$이다.`,
          `$x=${j}$을 대입하면 $f(${j})${mul(j)}f(${k})=${rj}$이다.`,
          `둘째 식의 양변에 $${k}$를 곱하여 첫째 식에서 빼면 $f(${j})$가 없어져 $${co(1 - k + k * k, "f")}(${k})=${rk}-${wrap(k * rj)}$이다.`,
          `따라서 $f(${k})=${v}$이다.`,
        ],
        wrong: mirrorWrong([al, be, ga, k]),
      };
    },
    check([r, f1, k]) {
      const g0 = E(r);
      need(degree(g0, "x") === 3, "삼차식이 아님");
      // 차수로 f(x)가 이차식임을 정하고 계수를 비교하는 다른 길로 푼다. a도 함께 미지수로 둔다.
      const f = E("px^2+qx+s");
      const lhs = plus(f, times(E("x"), put(f, "x", E("1-x"))));
      const rows = [...identity(minus(lhs, g0), "x").filter((t) => !isNil(t)), minus(put(f, "x", 1), E(f1))];
      const [p, q, s, a] = ints(rows, ["p", "q", "s", "a"]);
      const g = put(g0, "a", a);
      const kk = Number(k);
      return res(p * kk * kk + q * kk + s, [eq("a", a)], [at(g, "x", kk), at(g, "x", 1 - kk)]);
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: f(x)와 f(x+1)의 곱이 주어진다. 최고차항의 계수가 양수라는 조건으로 a를 고르고, f(x+1)의 계수가 a, b, c의
   * 식이라 x³ · x²의 계수를 차례로 비교해야 한다. 공개한 심화상 단답형은 제곱과 배수의 합, 계수가 뒤집힌 식이다. */
  spec<Shift>({
    key: "product-with-shift",
    format: "단답형",
    difficulty: "심화상",
    title: "f(x)f(x+1)로 정하는 이차식",
    ability: "problem_solving",
    plan: "$f(x)=ax^2+bx+c$로 놓아 $f(x+1)$을 구하고, 곱의 $x^4$ · $x^3$ · $x^2$의 계수를 차례로 비교한다.",
    why: "$f(x+1)$의 계수가 세 문자의 식이라 곱의 계수가 복잡하고, $a$의 부호를 조건으로 골라야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, "m3-02-01-c3"],
    prompt:
      "최고차항의 계수가 양수인 이차식 $f(x)$가 모든 실수 $x$에 대하여 $f(x)f(x+1)=@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
    args: [],
    more: {
      domain: "f(x)=ax²+bx+c에서 a는 1~3, b, c는 절댓값 1~4, 묻는 자리는 2, -2, 3",
      when: "f를 f(-x-1)로 바꾸어도 같은 곱이 되므로 두 조건을 같은 열쇠로 본다.",
      branch: "f(x)의 상수항이 양수 / 음수",
      load: "우변의 계수의 절댓값 150 이하",
      each: () => spread(grid([1, 2, 3], nonzero(4), nonzero(4), [2, -2, 3]), "product-with-shift") as Shift[],
      test(a, b, c, k) {
        const r = shiftRhs(a, b, c);
        if ([0, 1, 2, 3, 4].some((e) => Math.abs(r.at("x", e).n) > 150)) return "계수가 큼";
        if (!fAt(a, b, c, k)) return "답이 0";
        return false;
      },
      count: 10,
      // g(x)=f(-x-1)이면 g(x)g(x+1)은 우변의 x를 -x-2로 바꾼 식이다(x를 -x로 바꾼 짝과 같은 꼴):
      // (a, b, c) → (a, 2a-b, a-b+c). 묻는 자리는 열쇠에 넣지 않는다.
      twin: (a, b, c) => {
        const [p, q] = [`${a}|${b}|${c}`, `${a}|${2 * a - b}|${a - b + c}`];
        return p < q ? p : q;
      },
    },
    make(a, b, c, k) {
      const r = shiftRhs(a, b, c);
      const [l4, l3, l2] = [r.at("x", 4).n, r.at("x", 3).n, r.at("x", 2).n];
      const v = fAt(a, b, c, k);
      return {
        branch: c > 0 ? "f(x)의 상수항이 양수" : "f(x)의 상수항이 음수",
        slots: [r.tex, k],
        answer: `$${v}$`,
        steps: [
          `$f(x)=ax^2+bx+c$ ($a>0$)로 놓으면 $f(x+1)=ax^2+(2a+b)x+a+b+c$이다.`,
          `곱에서 $x^4$의 계수는 $a^2$이므로 $a^2=${l4}$이고, $a>0$이므로 $a=${a}$이다.`,
          `$x^3$의 계수는 $a(2a+b)+ab=2a^2+2ab$이므로 $${2 * a * a}${tail(2 * a, "b")}=${l3}$에서 $b=${b}$이다.`,
          `$x^2$의 계수는 $a(a+b+c)+b(2a+b)+ac=a^2+3ab+b^2+2ac$이므로 $${with0(a * a + 3 * a * b + b * b, 2 * a, "c")}=${l2}$에서 $c=${c}$이다.`,
          `이때 $x$의 계수 $b(a+b+c)+c(2a+b)=${r.at("x", 1).n}$와 상수항 $c(a+b+c)=${r.at("x", 0).n}$도 우변과 같으므로 $f(x)=${shiftF(a, b, c).tex}$는 조건을 만족시킨다.`,
          `따라서 $f(${k})=${v}$이다.`,
        ],
      };
    },
    check([r, k]) {
      const g = E(r);
      need(degree(g) === 4, "사차식이 아님");
      const a = range(1, 20).find((v) => v * v === int(coef(g, "x", 4)));
      need(a !== undefined, "a가 정수가 아님");
      const f = E(`${a}x^2+bx+c`);
      const d = minus(product(f, put(f, "x", E("x+1"))), g);
      const [b] = ints([coef(d, "x", 3)], ["b"]);
      const [c] = ints([coef(put(d, "b", b), "x", 2)], ["c"]);
      need(identity(put(put(d, "b", b), "c", c)).every(isNil), "우변과 다름");
      const kk = Number(k);
      return res(a! * kk * kk + b * kk + c, [eq("b", b), eq("c", c)]);
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: 두 문자 x, y의 항등식에 y=x를 넣어 한 문자의 식 f(2x)를 얻고, 다시 x 대신 x/2를 넣어 f(x)를 정한다.
   * 대입은 필요조건만 주므로 구한 식이 처음 조건을 만족시키는지 거꾸로 확인해야 한다. 공개한 심화상 서술형은
   * 대칭인 식과 제곱 규칙이다. */
  spec<[number, number, number, number]>({
    key: "equal-arguments",
    format: "서술형",
    difficulty: "심화상",
    title: "f(x+y)-f(x-y)로 정하는 다항식",
    ability: "reasoning",
    plan: "$y=x$를 대입하여 $f(2x)-f(0)$을 구하고 $x$ 대신 $\\frac{x}{2}$를 넣어 $f(x)$를 얻은 뒤, 함숫값으로 $f(0)$을 정하고 거꾸로 확인한다.",
    why: "두 문자의 항등식에서 알맞은 대입을 찾아야 하고, 대입으로 얻은 식이 조건을 만족시키는지 따로 보여야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$가 모든 실수 $x$, $y$에 대하여 $f(x+y)-f(x-y)=@$를 만족시키고 $f(@)=@$이다. $f(x)$를 구하고, 구한 식이 조건을 만족시킴을 확인하는 과정까지 서술하시오.",
    args: [],
    more: {
      domain: "f(x)=ax²+bx+c에서 a는 절댓값 1~3, b는 절댓값 1~4, c는 절댓값 1~5, 함숫값의 자리는 1, 2, -1",
      when: "c가 0이면 «f(0)을 0으로 본» 오류가 정답과 같아진다.",
      branch: "f(x)의 상수항이 양수 / 음수",
      load: "우변의 계수의 절댓값 12 이하",
      each: () => spread(grid(nonzero(3), nonzero(4), nonzero(5), [1, 2, -1]), "equal-arguments") as [
        number,
        number,
        number,
        number,
      ][],
      test(a, b, _c, t) {
        const g = (z: number) => a * z * z + b * z;
        if (!g(t)) return "«0+f(0)»이 생김";
        // 함숫값의 자리를 옮겨도 ax²+bx의 값이 같으면 그 자리가 답에 닿지 않는다(변조 시험).
        if ([t + 1, t - 1, -t].some((z) => z && g(z) === g(t))) return "자리를 옮겨도 같은 값";
        return false;
      },
      count: 10,
      // x를 -x로 바꾸면 (b, t)가 (-b, -t)가 된다. f를 -f로 바꾸면 (a, b, c)의 부호가 함께 바뀐다.
      // c는 우변에 나타나지 않고 함숫값으로만 정해지므로, 우변의 부호만 다른 짝(검토 395/397 · 401/402)이 c만 다른
      // 같은 문항이 된다. 우변을 정하는 |a|, |b|로 가른다.
      twin: (a, b) => `${Math.abs(a)}|${Math.abs(b)}`,
      audit(a, b, c) {
        const f = X.pow(2).times(a).plus(X.times(b)).plus(c);
        const rhs = f.put("x", X.plus(Y)).minus(f.put("x", X.minus(Y)));
        if (!rhs.eq(X.times(Y).times(4 * a).plus(Y.times(2 * b)))) return "우변이 다름";
        // 오류(x 대신 2x)는 다른 식을 낸다.
        const slip = X.pow(2).times(16 * a).plus(X.times(4 * b));
        if (slip.eq(X.pow(2).times(a).plus(X.times(b)))) return "오류가 정답을 냄";
        return false;
      },
    },
    make(a, b, c, t) {
      const f = X.pow(2).times(a).plus(X.times(b)).plus(c);
      const rhs = X.times(Y).times(4 * a).plus(Y.times(2 * b));
      const half = X.pow(2).times(4 * a).plus(X.times(2 * b));
      const g = X.pow(2).times(a).plus(X.times(b));
      const v = f.put("x", t).n;
      const gt = g.put("x", t).n;
      const brace = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
      return {
        branch: c > 0 ? "f(x)의 상수항이 양수" : "f(x)의 상수항이 음수",
        slots: [rhs.tex, t, v],
        answer: `$${f.tex}$`,
        steps: [
          [
            `$y=x$를 대입하면 $f(2x)-f(0)=${half.tex}$이다.`,
            `$y=x$를 대입하여 $f(2x)$가 든 식을 세웠다.`,
            `$f(x)$의 차수를 정한 뒤 $f(x)=px^2+qx+r$로 놓고 양변의 $xy$, $y$의 계수를 비교해도 된다.`,
            `$y=x$를 대입할 때 $f(x-y)$를 $f(0)$이 아니라 $f(x)$로 보았다.`,
          ],
          [
            `$x$ 대신 $\\dfrac{x}{2}$를 대입하면 $f(x)-f(0)=${g.tex}$이다.`,
            `$f(2x)$의 식을 얻었으나 $x$ 대신 $\\dfrac{x}{2}$를 대입하지 않았다.`,
            `$2x=s$로 놓고 $s$에 대한 식으로 고쳐도 된다.`,
            `$x$ 대신 $2x$를 대입하여 $f(x)-f(0)=${X.pow(2).times(16 * a).plus(X.times(4 * b)).tex}$로 썼다.`,
          ],
          [
            `$f(${t})=${v}$이므로 $${gt}+f(0)=${v}$에서 $f(0)=${c}$이다.`,
            `$x=${t}$을 대입한 식을 세웠다.`,
            `$f(x)=${g.tex}+r$로 놓고 $f(${t})=${v}$에서 $r$를 구해도 된다.`,
            `$f(0)$을 $0$으로 보았다.`,
          ],
          [
            `거꾸로 $f(x)=${f.tex}$이면 $f(x+y)-f(x-y)=${brace(a)}\\{(x+y)^2-(x-y)^2\\}${b > 0 ? "+" : "-"}${brace(Math.abs(b))}\\{(x+y)-(x-y)\\}=${rhs.tex}$이므로 조건을 만족시킨다.`,
            `구한 식을 $f(x+y)-f(x-y)$에 대입하였으나 정리하지 않았다.`,
            `$f(x+y)$와 $f(x-y)$를 각각 전개하여 빼도 된다.`,
            `$(x+y)^2-(x-y)^2$을 $2xy$로 계산하여 구한 식이 조건을 만족시키지 않는다고 하였다.`,
          ],
          `따라서 $f(x)=${f.tex}$이다.`,
        ],
      };
    },
    check([r, t, v]) {
      const g = E(r);
      const same2 = put(g, "y", E("x"));
      const half = put(same2, "x", times(n(1, 2), E("x")));
      const c = Number(v) - int(put(half, "x", Number(t)));
      const f = plus(half, n(c));
      need(same(minus(put(f, "x", E("x+y")), put(f, "x", E("x-y"))), g), "조건을 만족시키지 않음");
      return res(f, [same2], [half], [eq("f(0)", c)], [g]);
    },
  }),
];
