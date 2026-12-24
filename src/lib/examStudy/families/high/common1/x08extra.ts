/**
 * HC10108 다항식의 나눗셈과 항등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 뼈대와 첫 판단이 다른 구조를 칸마다 하나씩 두고, 공개 유형을 하나만 늘린 두 칸(심화하 서술형 ·
 * 심화상 단답형)에는 둘씩 둔다. `args`는 비우고 `more`로 조건을 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»를
 * 적는다. 다음 차시(나머지정리 · 인수정리)의 도구는 쓰지 않는다 — 함숫값은 나눗셈의 식에 수를 대입하여 얻는다.
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다:
 * - 오답 설명은 그 잘못대로 계산한 값이 그 보기가 되도록 값을 함께 적고, `audit`이 같은 잘못을 따로 계산해 견준다.
 * - 채점 기준의 «오류»대로 하면 정답이 나오지 않고, «대안»대로 하면 정답이 나온다(`audit`).
 * - 부분 점수는 «덜 된 상태»이다. 대안(만점)과 같은 답안에 걸리지 않는다.
 * - `twin`은 답에 쓰이는 값만으로 적고, x를 -x로 · 이름을 맞바꿈을 같은 열쇠로 본다. 묻는 자리는 열쇠에 넣지 않는다.
 * - 객관식의 수 보기는 저마다 가장 가까운 다른 보기에서 12 이하이다(풀지 않고 지울 수 있는 보기를 막는다).
 */
import {
  E,
  at,
  coef,
  degree,
  divide,
  identity,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  plus,
  power,
  put,
  range,
  res,
  eq,
  same,
  scale,
  squareRoot,
  times,
  x as X0,
} from "../check";
import { P, sgn, wrap } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { eulOf } from "./xkit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const FACTOR = "m3-02-02-c3";
const X = P.v("x");
const C = (...cs: number[]) => P.coef(cs);
const value = (f: P, v: number) => f.put("x", v).n;
/** 식 앞의 수: 1이면 비우고, -1이면 «-»만 */
const lead = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 문자 앞의 계수: 1이면 문자만, -1이면 «-»만 */
const co = (k: number, letter: string) => P.v(letter).times(k).tex;
/** 이어 붙이는 «+계수×문자» */
const more1 = (k: number, letter: string) => {
  const t = co(k, letter);
  return t.startsWith("-") ? t : `+${t}`;
};
/** 이어 붙이는 식 */
const tail = (f: P) => (f.tex.startsWith("-") ? f.tex : `+${f.tex}`);
/** 수와 괄호 식의 곱(맨 앞) */
const head = (k: number, body: string) =>
  k === 1 ? body : k === -1 ? `-${body}` : `${k}${body}`;
/** 수와 괄호 식의 곱(이어 붙임) */
const after = (k: number, body: string) =>
  k === 1 ? `+${body}` : k === -1 ? `-${body}` : `${sgn(k)}${body}`;
/** 문자 앞에 붙이는 부호와 계수: 1이면 «+», -1이면 «-» */
const sign1 = (k: number) => (k === 1 ? "+" : k === -1 ? "-" : sgn(k));
const isInt = (v: number) => Number.isInteger(v) && Number.isFinite(v);
/** 여러 꼴 가운데 사전순으로 가장 앞의 것(같은 문항의 꼴들을 한 열쇠로 모은다) */
const least = (...keys: string[]) => [...keys].sort()[0];
/** 보기 하나가 가장 가까운 다른 보기에서 너무 멀면(동떨어지면) 풀지 않고 지울 수 있다. */
function near(vs: readonly number[], gap = 12): boolean {
  return vs.every(
    (x, i) => Math.min(...vs.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <= gap,
  );
}
/** 앞의 네 오답이 모두 정수이고, 정답과 함께 서로 다르며, 동떨어진 보기가 없는가 */
function fourNear(answer: number, wrong: readonly Wrong[]): boolean {
  const vs = [answer, ...wrong.slice(0, 4).map(([v]) => Number(v))];
  return wrong.length >= 4 && vs.every(isInt) && new Set(vs).size === 5 && near(vs);
}
/** 식 보기: 앞의 네 오답이 정답과 함께 서로 다른 식인가 */
function fourPolys(answer: P, wrong: readonly P[]): boolean {
  const all = [answer, ...wrong.slice(0, 4)];
  return wrong.length >= 4 && all.every((f, i) => all.every((g, j) => i === j || !f.eq(g)));
}
/** 두 일차방정식 a1·A+b1·B=c1, a2·A+b2·B=c2의 정수 해. 없거나 정수가 아니면 undefined */
function solve2(rows: readonly (readonly [number, number, number])[]): [number, number] | undefined {
  const [[a1, b1, c1], [a2, b2, c2]] = rows;
  const det = a1 * b2 - a2 * b1;
  if (!det || ![c1, c2].every(Number.isFinite)) return undefined;
  const A = (c1 * b2 - c2 * b1) / det;
  const B = (a1 * c2 - a2 * c1) / det;
  return isInt(A) && isInt(B) ? [A, B] : undefined;
}
/** 정수 계수의 일차식의 글(`E`에 넣는다) */
const lin = (a: number, b: number) => C(a, b).tex;
/** 한 문자의 식을 답의 글(`$` 없이)로 쓴다. */
const showOf = (s: ReturnType<typeof E>) =>
  identity(s)
    .map((c, e) => `(${int(c)})${e ? `x^${e}` : ""}`)
    .join("+");

/* ── 1. 기본 · 객관식 ────────────────────────────────────────────────────── */
type Swap = [p: number, q: number, a: number, b: number, c: number];
const swap = ([p, q, a, b, c]: Swap) => {
  const D = C(1, p, q);
  const Q = C(1, a);
  const R = C(b, c);
  const Q1 = D.plus(b);
  const r = c - a * b;
  return { D, Q, R, Q1, r, base: 1 + p + q, ans: value(Q1, 1) + r };
};
const swapWrong = (s: Swap): Wrong[] => {
  const [, , a, b, c] = s;
  const { D, R, Q, base, r } = swap(s);
  return [
    [base + c, `나머지 $${R.tex}$의 일차항을 버리고 몫을 $${D.tex}$, 나머지를 $${c}$로 보았다.`],
    [
      base + b + c,
      `$${co(b, "x")}=${head(b, `(${Q.tex})`)}${sgn(-a * b)}$로 고쳐 몫에 $${b}$를 더했으나 나머지는 $${c}$ 그대로 두었다.`,
    ],
    [
      base + b + c + a * b,
      `나머지를 $${c}-${wrap(a * b)}$ 대신 $${c}+${wrap(a * b)}=${c + a * b}$로 계산하였다.`,
    ],
    [base + r, `나머지 $${r}$는 바르게 구했으나 몫에 $${b}$를 더하지 않았다.`],
  ];
};

/* ── 3. 기본 · 서술형 ────────────────────────────────────────────────────── */
type Prod = [p: number, q: number, a: number, b: number, c: number, d: number];
const prod = ([p, q, a, b, c, d]: Prod) => {
  const D = C(1, p, q);
  const [R1, R2] = [C(a, b), C(c, d)];
  const M = R1.times(R2);
  const [, R] = M.div(D);
  // x² 대신 px+q를 넣은 잘못(부호를 바꾸지 않음)
  const bad = M.minus(X.pow(2).times(a * c)).plus(C(p, q).times(a * c));
  return { D, R1, R2, M, R, bad };
};

/* ── 4. 응용 · 객관식 ────────────────────────────────────────────────────── */
type Again = [a: number, b: number, r1: number, r2: number];
const againWrong = ([a, b, r1, r2]: Again): [P, string][] => {
  const La = C(1, -a).tex;
  return [
    [C(r2, r1), `$Q(x)$의 나머지 $${r2}$에 $${La}$ 대신 $x$만 곱하였다.`],
    [C(r2, r1 + a * r2), `$${head(r2, `(${La})`)}$를 전개할 때 상수항의 부호를 반대로 보았다.`],
    [C(r2, r1 - b * r2), `$Q(x)$의 나머지 $${r2}$에 $${La}$ 대신 $${C(1, -b).tex}$를 곱하였다.`],
    // 보기 다섯의 x의 계수를 모두 같게 둔다(계수가 다른 보기 하나는 풀지 않고 지울 수 있다).
    [C(r2, -a * r2), `$${head(r2, `(${La})`)}$만 남기고 처음 나머지 $${r1}$을 더하지 않았다.`],
  ];
};

/* ── 7. 심화하 · 객관식 ──────────────────────────────────────────────────── */
type Twin2 = [u: number, v: number, w: number, b: number, g0: number];
const twin2 = ([u, v, w, b, g0]: Twin2) => {
  const a = 1 + w - u - v;
  const F1 = b + u * v - w * (u + v);
  const F0 = g0 + u * v * w;
  return { a, F1, F0, D: C(1, -u).times(C(1, -v)) };
};
/**
 * 잘못마다 그 잘못대로 계수를 비교한 a+b. 차는 x³+(a-1)x²+(F1-b)x+(F0-g0)이고 바른 몫은 x+w이다.
 * - 나누는 식의 x의 계수의 부호를 반대로: 몫 x+w, a'=a+2(u+v), b'=b-2(u+v)w
 * - 몫의 상수항의 부호를 반대로: 몫 x-w, a'=a-2w, b'=b-2(u+v)w
 * - x²의 계수에서 1을 빼지 않음: a'=a-1
 * - bx의 부호를 바꾸지 않음: b'=-b
 */
/**
 * 묻는 값 a+b+R(1). R(x)는 둘째 식 x²+bx+g0을 나누는 식으로 나눈 나머지 — 차수가 같아 한 번 빼야 한다(검토 21 —
 * 처음 판은 a+b만 물어 «차가 나누어떨어진다» 한 판단뿐이었다). R(1)=1+b+g0-D(1).
 */
const twin2Val = (s: Twin2, a1: number, b1: number) => {
  const [u, v, , , g0] = s;
  return a1 + b1 + (1 + b1 + g0 - (1 - u) * (1 - v));
};
const twin2Wrong = (s: Twin2): Wrong[] => {
  const [u, v, w, b, g0] = s;
  const { a, D } = twin2(s);
  const m = u + v;
  const G = C(1, b, g0);
  return [
    [
      twin2Val(s, a + 2 * m, b - 2 * m * w),
      `$${D.tex}$의 $x$의 계수의 부호를 반대로 보아 $${C(1, m, u * v).tex}$와 몫의 곱으로 계수를 비교하였다.`,
    ],
    [twin2Val(s, a - 2 * w, b - 2 * m * w), `상수항을 비교할 때 부호를 잘못 보아 몫을 $${C(1, -w).tex}$로 구하였다.`],
    [twin2Val(s, a - 1, b), `두 식을 뺄 때 $x^2$의 계수에서 $1$을 빼지 않아 $a=${a - 1}$로 구하였다.`],
    [twin2Val(s, a, -b), `두 식을 뺄 때 $bx$의 부호를 바꾸지 않아 $b=${-b}$로 구하였다.`],
    [
      a + b + (1 + b + g0),
      `$${G.tex}$을 나누는 식으로 나누지 않고 그대로 나머지로 보아 $R(1)=${1 + b + g0}$로 구하였다.`,
    ],
  ];
};
/** 심화하 객관식: 두 식의 차를 실제로 나누는 식과 몫의 곱으로 맞추어 a, b를 구한다. */
function twin2Check(fs: string, gs: string, d: string): [number, number] {
  const diff = minus(E(`x^3+ax^2${fs}`), E(`x^2+bx${gs}`));
  const [a, b] = ints(identity(minus(diff, times(E(d), E("x+s")))), ["a", "b", "s"]);
  return [a, b];
}

/* ── 11. 심화중 · 객관식 ─────────────────────────────────────────────────── */
type Vary = [k1: number, k2: number, m: number, c: number];
/**
 * 나누는 식 x²+kx+m으로 나눈 나머지는 (k²-Ak+B-m)x+c-m(A-k)이다. 묻는 값은 두 경우의 나머지 중 큰 것이다.
 * (두 나머지의 합은 근과 계수의 관계로 x의 계수 B 없이 정해져, 발문의 B를 바꾸어도 답이 같아진다.)
 */
const vary = ([k1, k2, m, c]: Vary) => {
  const A = k1 + k2;
  const B = m + k1 * k2;
  const r = (k: number) => c - m * (A - k);
  const [r1, r2] = [r(k1), r(k2)];
  // 묻는 값을 조건마다 «가장 큰 것» · «가장 작은 것»으로 갈라 정답 자리가 한쪽에 몰리지 않게 한다.
  const big = Math.abs(k1 + k2 + m + c) % 2 === 0;
  const pick = (...v: number[]) => (big ? Math.max(...v) : Math.min(...v));
  return { A, B, F: C(1, A, B, c), r1, r2, big, pick, M: pick(r1, r2), word: big ? "가장 큰" : "가장 작은" };
};
const varyWrong = (s: Vary): Wrong[] => {
  const [k1, k2, m, c] = s;
  const { A, r1, r2, pick, word } = vary(s);
  const [kOther, rOther] = pick(r1, r2) === r1 ? [k2, r2] : [k1, r1];
  const end = word.replace("가장 ", "");
  return [
    [rOther, `$k=${kOther}$인 경우만 생각하였다.`],
    [r1 + r2, `두 경우의 나머지를 더하였다.`],
    [
      pick(c + m * (A - k1), c + m * (A - k2)),
      `나머지의 상수항을 구할 때 $${head(m, `(${A}-k)`)}$를 빼지 않고 더하여 두 경우 중 ${end} 값을 골랐다.`,
    ],
    [
      pick(c - m * (A + k1), c - m * (A + k2)),
      `$k$에 대한 이차방정식의 근을 $k=${-k1}$, $k=${-k2}$로 잘못 구하였다.`,
    ],
  ];
};
/** 나누는 식 x²+kx+m의 글 */
const quad = (k: number, m: number) => C(1, k, m).tex;

/* ── 14. 심화상 · 객관식 ─────────────────────────────────────────────────── */
type Pow = [h: number, a: number, b: number, n: number];
const pow = ([h, a, b, k]: Pow) => {
  const T = C(1, -h);
  const R = C(a, b - a * h);
  const lin1 = k * a * b ** (k - 1);
  const ans = T.times(lin1).plus(b ** k);
  const D = h ? `(${T.tex})^2` : "x^2";
  // 발문은 (x-h)³으로 나눈 나머지 P3을 준다 — P3을 다시 (x-h)²으로 나누어 R을 되찾는 단계가 하나 더 든다(검토 21).
  const cc = (a > 0 ? -1 : 1) * (Math.abs(a) === 2 ? 2 : 1);
  const P3 = T.pow(2).times(cc).plus(R);
  const D3 = h ? `(${T.tex})^3` : "x^3";
  return { T, R, lin1, ans, D, cc, P3, D3 };
};
const powWrong = (s: Pow): [P, string][] => {
  const [h, a, b, k] = s;
  const { T, R } = pow(s);
  const by = (one: number, c: number) => T.times(one).plus(c);
  const out: [P, string][] = [
    [by(k * a, b ** k), `일차항의 계수를 구할 때 $${wrap(b)}^{${k - 1}}$을 곱하지 않았다.`],
    [by(k * a * b ** (k - 1), b), `상수항을 $${wrap(b)}^{${k}}$ 대신 $${b}$로 보았다.`],
    [
      by(a * b ** (k - 1), b ** k),
      `일차항이 $${k}$번 생기는 것을 빠뜨려 그 계수를 $${a * b ** (k - 1)}$로 보았다.`,
    ],
  ];
  if (!h)
    out.push([
      by(k * a * b ** k, b ** k),
      `일차항의 계수에 $${wrap(b)}^{${k - 1}}$ 대신 $${wrap(b)}^{${k}}$을 곱하였다.`,
    ]);
  else {
    const c = b - a * h;
    out.push([
      C(k * a * c ** (k - 1), c ** k),
      `$${R.tex}$를 $${T.tex}$에 대하여 정리하지 않고 상수항 $${c}$를 그대로 써서 $x^2$으로 나눌 때처럼 계산하였다.`,
    ]);
  }
  return out;
};

export const x08Extra: HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 몫을 새 나누는 식으로 삼아 다시 나눈다 — 나머지의 일차항을 새 나누는 식으로 고쳐 써 몫과 나머지에
   * 나누어 넣는다. 공개한 기본 객관식은 나눗셈을 나타내는 항등식 고르기와 몫·나머지에 관한 옳은 말이다. */
  spec<Swap>({
    key: "divide-by-the-quotient",
    format: "객관식",
    difficulty: "기본",
    title: "몫으로 다시 나눈 몫과 나머지",
    ability: "understanding",
    plan: "나눗셈의 식에서 나머지의 일차항을 몫의 배수와 상수로 고쳐 써서 새 몫과 새 나머지를 읽는다.",
    why: "나누는 식과 몫의 자리를 바꾸어 보아도 나머지가 그대로가 아님을 알아야 한다.",
    concepts: [1],
    pre: [EXPAND],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. $f(x)$를 이 몫으로 나누었을 때의 몫을 $Q(x)$, 나머지를 $r$이라 할 때, $Q(1)+r$의 값은?",
    args: [],
    more: {
      domain: "나누는 식 x²+px+q(p는 절댓값 1~3, q는 1~4), 몫 x+a(a는 ±2, ±3), 나머지 bx+c(b는 절댓값 1~2, c는 1~6)",
      when: "새 나머지 c-ab가 0이면 뺀다. a가 ±1이면 두 잘못이 같은 값을 내어 쓰지 않는다.",
      branch: "고쳐 쓴 뒤 나머지가 작아짐(ab>0) / 커짐(ab<0)",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(4), [-3, -2, 2, 3], nonzero(2), nonzero(6)),
          "divide-by-the-quotient",
        ) as Swap[],
      test(...s) {
        const { r, ans } = swap(s);
        if (!r) return "새 나머지가 0";
        if (!fourNear(ans, swapWrong(s))) return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 10,
      // p, q는 그 합만 답에 쓰인다.
      twin: (p, q, a, b, c) => `${p + q}|${a}|${b}|${c}`,
      audit(p, q, a, b, c) {
        const s: Swap = [p, q, a, b, c];
        const { D, Q, R, ans } = swap(s);
        const f = plus(times(E(D.tex), E(Q.tex)), E(R.tex));
        const [q1, r1] = divide(f, E(Q.tex));
        // 몫에 b를 더하지 않은 잘못: 나머지는 바르고 몫은 처음 나누는 식 그대로
        if (Number(swapWrong(s)[3][0]) !== at(E(D.tex), "x", 1) + int(r1))
          return "몫을 고치지 않은 값이 다름";
        return at(q1, "x", 1) + int(r1) !== ans && "정답이 다름";
      },
    },
    make(p, q, a, b, c) {
      const { D, Q, R, Q1, r, ans } = swap([p, q, a, b, c]);
      return {
        branch: a * b > 0 ? "고쳐 쓴 뒤 나머지가 작아짐" : "고쳐 쓴 뒤 나머지가 커짐",
        slots: [D.tex, Q.tex, R.tex],
        answer: `$${ans}$`,
        steps: [
          `나눗셈의 식으로 나타내면 $f(x)=(${D.tex})(${Q.tex})${tail(R)}$이다.`,
          `나머지의 일차항을 몫 $${Q.tex}$로 고쳐 쓰면 $${R.tex}=${head(b, `(${Q.tex})`)}${sgn(r)}$이다.`,
          `따라서 $f(x)=(${Q.tex})(${D.tex}${sgn(b)})${sgn(r)}=(${Q.tex})(${Q1.tex})${sgn(r)}$이고, $${r}$는 상수이므로 $Q(x)=${Q1.tex}$, $r=${r}$이다.`,
          `$Q(1)=${value(Q1, 1)}$이므로 $Q(1)+r=${value(Q1, 1)}${sgn(r)}=${ans}$이다.`,
        ],
        wrong: swapWrong([p, q, a, b, c]),
      };
    },
    check([d, q, r]) {
      need(degree(E(r)) < degree(E(d)));
      const f = plus(times(E(d), E(q)), E(r));
      const [q1, r1] = divide(f, E(q));
      return res(at(q1, "x", 1) + int(r1), eq("r", int(r1)));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 나누는 식을 상수배한 일차식으로 바꾸어 나눈다 — 몫은 상수배가 되고 나머지는 그대로이다. 공개한 기본
   * 단답형은 함숫값으로 구하는 몫의 값과 몫이 주어진 나눗셈의 계수이다. */
  spec<[number, number, number, number, number, number]>({
    key: "divide-by-a-scaled-divisor",
    format: "단답형",
    difficulty: "기본",
    title: "나누는 식을 상수배로 바꾼 나눗셈",
    ability: "understanding",
    plan: "나누는 식을 일차항의 계수로 묶어 그 수를 몫 쪽으로 넘긴다.",
    why: "나누는 식이 상수배로 바뀔 때 몫과 나머지가 각각 어떻게 바뀌는지 알아야 한다.",
    concepts: [1],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 할 때, $Q(@)+R$의 값을 구하시오.",
    args: [],
    more: {
      domain: "나누는 식 mx-mk(m은 ±2, ±3, k는 절댓값 1~3), 몫 x²+ux+v(u는 절댓값 1~3, v는 1~4), 나머지 r(절댓값 1~6), 대입할 수 t는 -1, 1, 2",
      when: "t가 k이면 몫의 값이 나누는 식의 근에서의 값이 되어 뺀다.",
      branch: "일차항의 계수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid([-3, -2, 2, 3], nonzero(3), nonzero(3), nonzero(4), nonzero(6), [-1, 1, 2]),
          "divide-by-a-scaled-divisor",
        ) as [number, number, number, number, number, number][],
      test(m, k, u, v, r, t) {
        if (t === k) return "대입할 수가 나누는 식의 근";
        if (Math.abs(m * value(C(1, u, v), t) + r) > 60) return "답이 큼";
        return false;
      },
      count: 10,
      // k와 묻는 자리 t는 열쇠에 넣지 않는다.
      twin: (m, _k, u, v, r) => `${m}|${u}|${v}|${r}`,
    },
    make(m, k, u, v, r, t) {
      const B = C(m, -m * k);
      const L = C(1, -k);
      const Q0 = C(1, u, v);
      const Q = Q0.times(m);
      const ans = value(Q, t) + r;
      return {
        branch: m > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
        slots: [B.tex, Q0.tex, r, L.tex, t],
        answer: `$${ans}$`,
        steps: [
          `나눗셈의 식으로 나타내면 $f(x)=(${B.tex})(${Q0.tex})${sgn(r)}$이다.`,
          `$${B.tex}=${m}(${L.tex})$이므로 $f(x)=(${L.tex})\\{${m}(${Q0.tex})\\}${sgn(r)}=(${L.tex})(${Q.tex})${sgn(r)}$이다.`,
          `$${r}$는 상수이고 나누는 식 $${L.tex}$는 일차식이므로 $Q(x)=${Q.tex}$, $R=${r}$이다.`,
          `따라서 $Q(${t})+R=${value(Q, t)}${sgn(r)}=${ans}$이다.`,
        ],
      };
    },
    check([b, q0, r, l, t]) {
      const f = plus(times(E(b), E(q0)), E(`${r}`));
      const [q, rr] = divide(f, E(l));
      need(degree(rr) <= 0);
      return res(at(q, "x", Number(t)) + int(rr), eq("R", int(rr)));
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 나누어지는 식, 몫, 나머지를 알 때 나누는 식을 구한다 — 나머지를 빼면 몫으로 나누어떨어지고 그 몫이
   * 나누는 식이다. 공개한 기본 서술형은 계수 비교로 구하는 몫과 나머지, 나누어떨어지게 하는 일차식이다. */
  spec<[number, number, number, number, number, number]>({
    key: "divisor-from-quotient-and-remainder",
    format: "서술형",
    difficulty: "기본",
    title: "몫과 나머지로 되찾는 나누는 식",
    ability: "understanding",
    plan: "나눗셈의 식에서 나머지를 이항하여 몫으로 나누어떨어지는 식을 만들고, 그 식을 몫으로 나눈다.",
    why: "나눗셈의 식에서 나누는 식과 몫이 같은 자리에 있음을 알고, 나머지의 차수 조건을 확인해야 한다.",
    concepts: [1],
    pre: [EXPAND],
    prompt:
      "다항식 $@$를 다항식 $B(x)$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. $B(x)$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "몫 ax+u(a는 1, 2, u는 절댓값 1~3), 나누는 식 x²+px+q(p는 절댓값 1~3, q는 절댓값 1~4), 나머지 bx+c(b는 a의 배수로 절댓값 1~4, c는 절댓값 1~4)",
      when: "나누어지는 식에 빠진 항이 있으면 뺀다. 나머지를 빼지 않고 나누면 몫이 정수 계수가 되도록 b는 a의 배수이다.",
      branch: "몫의 일차항의 계수가 1 / 2",
      load: "나누어지는 식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([1, 2], nonzero(3), nonzero(3), nonzero(4), nonzero(4), nonzero(4)).filter(([a, , , , b]) => b % a === 0),
          "divisor-from-quotient-and-remainder",
        ) as [number, number, number, number, number, number][],
      test(a, u, p, q, b, c) {
        const A = C(a, u).times(C(1, p, q)).plus(C(b, c));
        if ([3, 2, 1, 0].some((e) => A.at("x", e).zero)) return "항이 빠짐";
        if ([3, 2, 1, 0].some((e) => Math.abs(A.at("x", e).n) > 30)) return "계수가 큼";
        return false;
      },
      count: 10,
      // 나누는 식(답)이 같거나, 몫과 나머지가 같으면 같은 계산이다.
      twin: (a, u, p, q, b, c) => [`B${p}|${q}`, `Q${a}|${u}|${b}|${c}`],
      audit(a, u, p, q, b, c) {
        // 검산 쪽 도구로 (A-R)÷Q를 실제로 나누어 나머지가 0이고 몫이 답인지 본다.
        const A = C(a, u).times(C(1, p, q)).plus(C(b, c));
        const [g, r] = divide(minus(E(A.tex), E(C(b, c).tex)), E(C(a, u).tex));
        if (!isNil(r) || !same(g, E(C(1, p, q).tex))) return "나누는 식이 다름";
        // 오류(나머지를 빼지 않고 나눔)는 나누어떨어지지 않거나 다른 몫을 낸다.
        const [g2] = divide(E(A.tex), E(C(a, u).tex));
        return same(g2, g) && "나머지를 빼지 않아도 같은 몫";
      },
    },
    make(a, u, p, q, b, c) {
      const Q = C(a, u);
      const B = C(1, p, q);
      const R = C(b, c);
      const A = Q.times(B).plus(R);
      const AR = A.minus(R);
      const [B2] = A.div(Q);
      return {
        branch: a === 1 ? "몫의 일차항의 계수가 1" : "몫의 일차항의 계수가 2",
        slots: [A.tex, Q.tex, R.tex],
        answer: `$B(x)=${B.tex}$`,
        steps: [
          [
            `나눗셈의 식은 $${A.tex}=(${Q.tex})B(x)${tail(R)}$이고, 나머지를 이항하면 $${AR.tex}=(${Q.tex})B(x)$이다.`,
            `나눗셈의 식을 썼으나 나머지를 이항하지 않았다.`,
            `$B(x)=x^2+mx+n$으로 놓고 우변을 전개하여 양변의 계수를 비교해도 된다.`,
            `몫과 나머지의 자리를 바꾸어 $${A.tex}=(${R.tex})B(x)${tail(Q)}$로 썼다.`,
          ],
          // 마지막 검토 2: 검산 줄(«한 수만 넣어 확인»을 대안으로 받던 줄)의 점수를 나누어떨어짐을 밝히는 단계와
          // 나누는 단계로 옮긴다. 검산은 채점하지 않는 줄로 둔다.
          [
            `따라서 $${AR.tex}$는 $${Q.tex}$로 나누어떨어지고, 그 몫이 $B(x)$이다.`,
            `나머지를 이항한 식을 썼으나 $${AR.tex}$가 $${Q.tex}$로 나누어떨어진다는 것을 밝히지 않았다.`,
            `$B(x)$가 다항식이므로 $${AR.tex}$는 $${Q.tex}$의 배수이고, $B(x)$는 그 몫이라고 써도 된다.`,
            `나머지를 빼지 않고 $${A.tex}$가 $${Q.tex}$로 나누어떨어진다고 보았다.`,
          ],
          [
            `$${AR.tex}$를 $${Q.tex}$로 나누면 $${AR.tex}=(${Q.tex})(${B.tex})$이므로 $B(x)=${B.tex}$이다.`,
            `$${AR.tex}$를 $${Q.tex}$로 나누기 시작하였으나 몫을 끝까지 구하지 않았다.`,
            `$(${Q.tex})(x^2+mx+n)$을 전개하여 $${AR.tex}$와 계수를 비교해도 된다.`,
            `나머지를 빼지 않고 $${A.tex}$를 $${Q.tex}$로 나누어 몫 $${B2.tex}$를 $B(x)$로 보았다.`,
          ],
          `$B(x)=${B.tex}$는 이차식이고 나머지 $${R.tex}$는 일차식이므로 나머지의 차수가 나누는 식의 차수보다 낮다. 실제로 $(${Q.tex})(${B.tex})${tail(R)}$을 전개하면 $${A.tex}$와 같다.`,
          `따라서 $B(x)=${B.tex}$이다.`,
        ],
      };
    },
    check([a, q, r]) {
      const ar = minus(E(a), E(r));
      const [g, rest] = divide(ar, E(q));
      need(isNil(rest) && degree(g) === 2 && degree(g) > degree(E(r)));
      return res(`$B(x)=${showOf(g)}$`, [E(a), ar], [ar], [g]);
    },
  }),

  /* ── 응용 · 서술형 (2) ──
   * 새로운 것: 두 다항식의 나머지만 알 때 곱의 나머지를 구한다 — 나머지끼리의 곱이 이차식이라 한 번 더 나누어야
   * 한다(검토 21 — 기본에는 무거워 응용으로 옮겼다). 공개한 응용 서술형은 함숫값을 뺀 식의 나눗셈과 함숫값 하나로
   * 완성하는 삼차식이다. */
  spec<Prod>({
    key: "product-of-two-remainders",
    format: "서술형",
    difficulty: "응용",
    title: "두 나머지로 구하는 곱의 나머지",
    ability: "reasoning",
    plan: "두 나눗셈의 식을 곱해 나누는 식의 배수인 부분을 묶고, 남은 나머지끼리의 곱을 다시 나눈다.",
    why: "나머지끼리의 곱이 나누는 식보다 차수가 낮지 않으면 그대로 나머지가 될 수 없음을 알아야 한다.",
    concepts: [1, 4],
    pre: [EXPAND],
    prompt:
      "두 다항식 $f(x)$, $g(x)$를 $@$로 나누었을 때의 나머지가 각각 $@$, $@$일 때, $f(x)g(x)$를 같은 식으로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "나누는 식 x²+px+q(p, q는 절댓값 1~3), 두 나머지 ax+b, cx+d(a, c는 절댓값 1~3, b, d는 1~4)",
      when: "구한 나머지의 x의 계수나 상수항이 0이면 뺀다. 두 나머지가 같거나 그 합이 답과 같으면 뺀다.",
      branch: "나머지의 곱의 이차항의 계수가 양수 / 음수",
      load: "구한 나머지의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(4), nonzero(3), nonzero(4)),
          "product-of-two-remainders",
        ) as Prod[],
      test(...s) {
        const { R, R1, R2 } = prod(s);
        if (R1.eq(R2)) return "두 나머지가 같음";
        const [e, c] = [R.at("x", 1), R.at("x", 0)];
        if (e.zero || c.zero) return "나머지의 항이 빠짐";
        if (Math.abs(e.n) > 30 || Math.abs(c.n) > 30) return "계수가 큼";
        if (R1.plus(R2).eq(R)) return "두 나머지의 합이 답과 같음";
        return false;
      },
      count: 10,
      // f, g를 맞바꾸거나 두 식에 함께 -1을 곱하거나 x를 -x로 바꾸면 같은 문항이다.
      twin: (p, q, a, b, c, d) => {
        const key = (s: number, a1: number, b1: number, c1: number, d1: number) => {
          const one = `${a1},${b1}`;
          const two = `${c1},${d1}`;
          return `${s}|${q}|${one < two ? `${one}|${two}` : `${two}|${one}`}`;
        };
        return least(
          key(p, a, b, c, d),
          key(p, -a, -b, -c, -d),
          key(-p, -a, b, -c, d),
          key(-p, a, -b, c, -d),
        );
      },
      audit(...s) {
        const [p, q] = s;
        const { D, R1, R2, R, bad } = prod(s);
        const m = times(E(R1.tex), E(R2.tex));
        const top = int(coef(m, "x", 2));
        // 대안: x² 대신 -px-q를 넣어 차수를 낮춘다.
        const low = plus(minus(m, scale(power(X0, 2), top)), scale(E(lin(-p, -q)), top));
        if (!same(low, E(R.tex))) return "대안의 값이 다름";
        if (same(E(bad.tex), E(R.tex))) return "오류의 값이 답과 같음";
        const [, r] = divide(m, E(D.tex));
        return !same(r, E(R.tex)) && "나머지가 다름";
      },
    },
    make(...s) {
      const [p, q, a, , c] = s;
      const { D, R1, R2, M, R, bad } = prod(s);
      const ac = a * c;
      return {
        branch: ac > 0 ? "나머지의 곱의 이차항의 계수가 양수" : "나머지의 곱의 이차항의 계수가 음수",
        slots: [D.tex, R1.tex, R2.tex],
        answer: `$${R.tex}$`,
        steps: [
          `$f(x)$, $g(x)$를 $${D.tex}$로 나누었을 때의 몫을 각각 $A(x)$, $B(x)$라 하면 $f(x)=(${D.tex})A(x)${tail(R1)}$, $g(x)=(${D.tex})B(x)${tail(R2)}$이다.`,
          [
            `두 식을 곱하면 $f(x)g(x)=(${D.tex})\\{(${D.tex})A(x)B(x)+(${R2.tex})A(x)+(${R1.tex})B(x)\\}+(${R1.tex})(${R2.tex})$이므로, 구하는 나머지는 $(${R1.tex})(${R2.tex})$를 $${D.tex}$로 나누었을 때의 나머지와 같다.`,
            `두 나눗셈의 식을 곱하였으나 $${D.tex}$의 배수인 부분을 묶지 않았다.`,
            `$${D.tex}$의 배수에 어떤 다항식을 곱해도 $${D.tex}$의 배수이므로, 곱에서 두 나머지의 곱만 남겨도 된다.`,
            `두 나머지를 곱하지 않고 더하여 나머지를 $${R1.plus(R2).tex}$로 보았다.`,
          ],
          [
            `$(${R1.tex})(${R2.tex})=${M.tex}$는 이차식이므로 그대로 나머지가 될 수 없다.`,
            `나머지끼리의 곱 $${M.tex}$를 구하였으나 다시 나누어야 하는지 따지지 않았다.`,
            `$(${R1.tex})(${R2.tex})$의 차수를 전개하지 않고 두 일차식의 곱으로 읽어 이차라고 보아도 된다.`,
            `$${M.tex}$를 그대로 나머지로 보았다.`,
          ],
          [
            `$${M.tex}$를 $${D.tex}$로 한 번 더 나누면 $${M.tex}=${head(ac, `(${D.tex})`)}${tail(R)}$이므로 나머지는 $${R.tex}$이다.`,
            `$${M.tex}$를 $${D.tex}$로 나누기 시작하였으나 나머지를 끝까지 구하지 않았다.`,
            `$x^2$에서 $${C(-p, -q).tex}$를 뺀 차가 $${D.tex}$이므로 $x^2$ 대신 $${C(-p, -q).tex}$를 넣어 차수를 낮추어도 된다.`,
            `$x^2$ 대신 $${C(p, q).tex}$를 넣어 나머지를 $${bad.tex}$로 구하였다.`,
          ],
          `따라서 구하는 나머지는 $${R.tex}$이다.`,
        ],
      };
    },
    check([d, r1, r2]) {
      const f = plus(times(E(d), X0), E(r1));
      const g = plus(times(E(d), E("x+1")), E(r2));
      const [, r] = divide(times(f, g), E(d));
      need(degree(r) === 1);
      const m = times(E(r1), E(r2));
      return res(r, [m], [m], [r]);
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 몫을 다시 다른 일차식으로 나눈 나머지를 알 때, 두 일차식의 곱으로 나눈 나머지를 구한다 — 둘째
   * 나눗셈의 식을 첫째에 넣는다. 공개한 응용 객관식은 문자를 바꾼 나눗셈과 몫과 나머지가 같은 나눗셈이다. */
  spec<Again>({
    key: "divide-the-quotient-again",
    format: "객관식",
    difficulty: "응용",
    title: "몫을 다시 나눈 나머지로 구하는 나머지",
    ability: "reasoning",
    plan: "몫의 나눗셈의 식을 처음 나눗셈의 식에 넣어 두 일차식의 곱의 배수인 부분을 묶는다.",
    why: "몫의 나머지에 처음 나누는 식을 곱한 것이 새 나머지에 들어감을 알아야 한다.",
    concepts: [1, 3],
    pre: [EXPAND],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $Q(x)$, 나머지가 $@$이고, $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain: "처음 나누는 식 x-a, 다음 나누는 식 x-b(a, b는 서로 다르고 절댓값 1~3), 두 나머지 r₁(절댓값 1~6), r₂(1~4)",
      when: "답의 상수항이 0이면 뺀다. 오답 넷이 서로 다른 식이 아니면 뺀다.",
      branch: "나머지의 상수항이 양수 / 음수",
      load: "나머지의 계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(6), nonzero(4)),
          "divide-the-quotient-again",
        ) as Again[],
      test(a, b, r1, r2) {
        if (a === b) return "두 나누는 식이 같음";
        if (!(r1 - a * r2)) return "상수항이 0";
        if (Math.abs(r1 - a * r2) > 20) return "계수가 큼";
        const R = C(r2, r1 - a * r2);
        if (!fourPolys(R, againWrong([a, b, r1, r2]).map(([w]) => w))) return "오답이 넷이 아님";
        return false;
      },
      count: 10,
      // b는 답에 쓰이지 않는다.
      twin: (a, _b, r1, r2) => `${a}|${r1}|${r2}`,
      audit(a, b, r1, r2) {
        // 몫의 나머지에 x만 곱한 잘못과 다음 나누는 식을 곱한 잘못을 식으로 따로 만든다.
        const w = againWrong([a, b, r1, r2]);
        if (!same(E(w[0][0].tex), plus(scale(X0, r2), n(r1)))) return "x만 곱한 값이 다름";
        if (!same(E(w[2][0].tex), plus(scale(E(lin(1, -b)), r2), n(r1))))
          return "다음 식을 곱한 값이 다름";
        return false;
      },
    },
    make(a, b, r1, r2) {
      const La = C(1, -a);
      const Lb = C(1, -b);
      const R = C(r2, r1 - a * r2);
      return {
        branch: r1 - a * r2 > 0 ? "나머지의 상수항이 양수" : "나머지의 상수항이 음수",
        slots: [La.tex, r1, Lb.tex, r2, La.times(Lb).tex],
        answer: `$${R.tex}$`,
        steps: [
          `$Q(x)$를 $${Lb.tex}$로 나누었을 때의 몫을 $S(x)$라 하면 $Q(x)=(${Lb.tex})S(x)${sgn(r2)}$이다.`,
          `이를 $f(x)=(${La.tex})Q(x)${sgn(r1)}$에 넣으면 $f(x)=(${La.tex})(${Lb.tex})S(x)${after(r2, `(${La.tex})`)}${sgn(r1)}$이다.`,
          `$${La.times(Lb).tex}=(${La.tex})(${Lb.tex})$이고 $${head(r2, `(${La.tex})`)}${sgn(r1)}=${R.tex}$는 일차식이므로 구하는 나머지는 $${R.tex}$이다.`,
        ],
        wrong: againWrong([a, b, r1, r2]).map(([w, why]): Wrong => [w.tex, why]),
      };
    },
    check([la, r1, lb, r2, ab]) {
      need(same(E(ab), times(E(la), E(lb))));
      const f = plus(times(E(la), plus(times(E(lb), X0), n(Number(r2)))), n(Number(r1)));
      const [, r] = divide(f, E(ab));
      return res(r);
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 근을 직접 넣기 어려운 이차식의 값이 0일 때, 식을 그 이차식으로 나눈 나머지로 식의 값을 구한다.
   * 공개한 응용 단답형은 나누어떨어지는 식에서 되찾는 나머지와 몫의 값을 함께 쓰는 나머지이다. */
  spec<[number, number, number, number, number]>({
    key: "value-from-a-quadratic-relation",
    format: "단답형",
    difficulty: "응용",
    title: "이차식의 값이 0일 때 나눗셈으로 구하는 식의 값",
    ability: "problem_solving",
    plan: "구할 식을 0이 되는 이차식으로 나누어 나눗셈의 식으로 쓰고, 그 이차식 자리에 0을 넣는다.",
    why: "x의 값을 구하지 않고 나눗셈의 식으로 식의 값을 줄일 수 있음을 알아야 한다.",
    concepts: [1],
    pre: [EXPAND, VALUE],
    prompt: "$@=0$일 때, $@$의 값을 구하시오.",
    args: [],
    more: {
      domain: "0이 되는 식 x²+px+q(p는 절댓값 1~4, q는 1~3), 몫 x²+sx+t(s는 절댓값 1~3, t는 1~4), 나머지 c(절댓값 1~9)",
      when: "x²+px+q=0의 근이 유리수이면 근을 넣어 바로 구하므로, 판별식이 제곱수가 아닌 양수인 것만 쓴다. 구할 식에 빠진 항이 있으면 뺀다.",
      branch: "식의 값이 양수 / 음수",
      load: "구할 식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(3), nonzero(3), nonzero(4), nonzero(9)),
          "value-from-a-quadratic-relation",
        ) as [number, number, number, number, number][],
      test(p, q, s, t, c) {
        const disc = p * p - 4 * q;
        if (disc <= 0 || squareRoot(disc) !== undefined) return "근이 유리수이거나 실수가 아님";
        if (s === p && t === q) return "몫이 나누는 식과 같음";
        const F = C(1, p, q).times(C(1, s, t)).plus(c);
        if ([3, 2, 1, 0].some((e) => F.at("x", e).zero)) return "항이 빠짐";
        if ([3, 2, 1, 0].some((e) => Math.abs(F.at("x", e).n) > 30)) return "계수가 큼";
        return false;
      },
      count: 10,
      // x를 -x로 바꾸거나 x+h로 옮긴 짝은 같은 문항이다. 두 이차식의 판별식과 꼭짓점 사이의 거리만 남는다.
      twin: (p, q, s, t, c) => `${p * p - 4 * q}|${Math.abs(s - p)}|${s * s - 4 * t}|${c}`,
    },
    make(p, q, s, t, c) {
      const D = C(1, p, q);
      const Q = C(1, s, t);
      const F = D.times(Q).plus(c);
      return {
        branch: c > 0 ? "식의 값이 양수" : "식의 값이 음수",
        slots: [D.tex, F.tex],
        answer: `$${c}$`,
        steps: [
          `$${F.tex}$를 $${D.tex}$로 나누면 몫이 $${Q.tex}$이고 나머지가 $${c}$이다.`,
          `따라서 $${F.tex}=(${D.tex})(${Q.tex})${sgn(c)}$이다.`,
          `$${D.tex}=0$이므로 $${F.tex}=0\\times(${Q.tex})${sgn(c)}=${c}$이다.`,
        ],
      };
    },
    check([d, f]) {
      const [, r] = divide(E(f), E(d));
      need(degree(r) <= 0);
      return res(int(r));
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 몫과 나머지를 알고 나누는 식을 구한다 — 나머지를 뺀 식이 몫으로 나누어떨어져야 한다는 조건으로
   * 모르는 계수부터 정한다. 공개한 응용 서술형은 함숫값을 뺀 식의 나눗셈과 함숫값 하나로 완성하는 삼차식이다. */
  spec<[number, number, number, number, number]>({
    key: "find-the-divisor",
    format: "서술형",
    difficulty: "응용",
    title: "몫과 나머지로 구하는 나누는 식",
    ability: "reasoning",
    plan: "나머지를 뺀 식이 몫으로 나누어떨어짐을 이용해 계수를 정하고, 그 식을 몫으로 나누어 나누는 식을 구한다.",
    why: "나눗셈의 식에서 나누는 식과 몫이 같은 자리에 있음을 알고 나머지의 차수 조건까지 확인해야 한다.",
    concepts: [1, 2],
    pre: [EXPAND, EQUATION],
    prompt:
      "다항식 $x^3@x^2+kx@$를 다항식 $g(x)$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. 상수 $k$의 값과 $g(x)$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "몫 x+u(u는 절댓값 1~3), 나누는 식 x²+px+q(p는 절댓값 1~3, q는 1~4), 나머지 bx+c(b는 절댓값 1~3, c는 1~4)",
      when: "x²의 계수나 상수항이 0이면 뺀다. 나머지에 x=-u를 넣은 값이 0이면 «나머지를 빼지 않은» 오류가 답을 내므로 뺀다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "k의 절댓값 20 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(4), nonzero(3), nonzero(4)),
          "find-the-divisor",
        ) as [number, number, number, number, number][],
      test(u, p, q, b, c) {
        const A = p + u;
        const D0 = q * u + c;
        const k = q + p * u + b;
        if (!A || !D0) return "항이 빠짐";
        if (Math.abs(k) > 20) return "k가 큼";
        if (c - b * u === 0) return "나머지를 빼지 않아도 같은 값";
        // x=u를 넣는 잘못이 우연히 같은 k를 내면 뺀다.
        if (b - (u ** 3 + A * u * u + D0 - c) / u === k) return "오류의 값이 답과 같음";
        return false;
      },
      count: 6,
      // 몫과 x²의 계수가 같으면 상수항이나 나머지만 다른 같은 계산이다(검토 20 — 160 · 162 · 168).
      twin: (u, p) => `${u}|${p}`,
      audit(u, p, q, b, c) {
        // 대안: g(x)=x²+mx+n으로 놓고 계수를 비교한다.
        const A = p + u;
        const D0 = q * u + c;
        const rhs = plus(times(E(lin(1, u)), E("x^2+mx+n")), E(lin(b, c)));
        const lhs = E(`x^3${sign1(A)}x^2+kx${sgn(D0)}`);
        const [m, nn, k] = ints(identity(minus(lhs, rhs)), ["m", "n", "k"]);
        if (m !== p || nn !== q || k !== q + p * u + b) return "대안의 값이 다름";
        // 오류: 나머지를 빼지 않으면 다른 k가 나온다.
        // 나머지를 빼지 않고 x=-u를 넣은 식은 k에 대한 일차식이다. 그 근이 정답과 같으면 오류가 답을 낸다.
        const wrongK = (at(put(lhs, "k", 0), "x", -u) as number) / u;
        return wrongK === k && "나머지를 빼지 않은 값이 답과 같음";
      },
    },
    make(u, p, q, b, c) {
      const Q = C(1, u);
      const g = C(1, p, q);
      const R = C(b, c);
      const A = p + u;
      const D0 = q * u + c;
      const k = q + p * u + b;
      const F = Q.times(g).plus(R);
      const lhs = `x^3${sign1(A)}x^2+(k${sgn(-b)})x${sgn(D0 - c)}`;
      const v0 = (-u) ** 3 + A * u * u + D0 - c;
      return {
        branch: u > 0 ? "몫의 상수항이 양수" : "몫의 상수항이 음수",
        slots: [sign1(A), sgn(D0), Q.tex, R.tex],
        answer: `$k=${k}$, $g(x)=${g.tex}$`,
        steps: [
          `나눗셈의 식으로 나타내면 $x^3${sign1(A)}x^2+kx${sgn(D0)}=(${Q.tex})g(x)${tail(R)}$이다.`,
          [
            `양변에서 나머지를 빼면 $${lhs}=(${Q.tex})g(x)$이므로 좌변은 $${Q.tex}$로 나누어떨어진다.`,
            `나머지를 이항하였으나 좌변이 $${Q.tex}$로 나누어떨어짐을 쓰지 않았다.`,
            `$g(x)=x^2+mx+n$으로 놓고 우변을 전개하여 양변의 계수를 비교해도 된다.`,
            `나머지를 빼지 않고 $x^3${sign1(A)}x^2+kx${sgn(D0)}$이 $${Q.tex}$로 나누어떨어진다고 보았다.`,
          ],
          [
            `이 등식에 $x=${-u}$를 대입하면 우변이 $0$이므로 $${v0 ? `${v0}${after(-u, `(k${sgn(-b)})`)}` : head(-u, `(k${sgn(-b)})`)}=0$이고, $k=${k}$이다.`,
            `$x=${-u}$를 대입한 식을 세웠으나 $k$를 구하지 않았다.`,
            `좌변을 $${Q.tex}$로 직접 나누어 나머지가 $0$이 되게 하는 $k$를 구해도 된다.`,
            `$${Q.tex}=0$이 되는 값을 $x=${u}$로 보고 대입하였다.`,
          ],
          [
            `$k=${k}$이면 좌변은 $${F.minus(R).tex}$이고, 이를 $${Q.tex}$로 나누면 몫이 $${g.tex}$이므로 $g(x)=${g.tex}$이다.`,
            `좌변을 $${Q.tex}$로 나누었으나 몫을 끝까지 구하지 않았다.`,
            `$(${Q.tex})(x^2+mx+n)$을 전개하여 좌변과 계수를 비교해도 된다.`,
            `나눌 때 몫의 상수항의 부호를 반대로 구하여 $g(x)=${C(1, p, -q).tex}$로 보았다.`,
          ],
          `$g(x)$는 이차식이고 나머지 $${R.tex}$는 일차식이므로 나머지의 차수가 나누는 식의 차수보다 낮다. 따라서 $k=${k}$, $g(x)=${g.tex}$이다.`,
        ],
      };
    },
    check([as, ds, q, r]) {
      const fm = minus(E(`x^3${as}x^2+kx${ds}`), E(r));
      const [z] = ints([E(q)], ["x"]);
      const [k] = ints([put(fm, "x", z)], ["k"]);
      const [g, rest] = divide(put(fm, "k", k), E(q));
      need(isNil(rest) && degree(g) > degree(E(r)));
      return res(`$k=${k}$, $g(x)=${showOf(g)}$`, [fm], [eq("k", k)], [g]);
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 서로 다른 두 다항식을 같은 식으로 나눈 나머지가 같다는 조건을 «두 식의 차가 나누어떨어진다»로 바꾸고,
   * 차의 꼴에서 몫을 x+s로 정해 계수를 비교한다. 공개한 심화하 객관식은 나누는 식의 인수로 다시 나눈 나머지와
   * 문자의 값에 관계없이 일정한 나머지이다. */
  spec<Twin2>({
    key: "equal-remainders-of-two-dividends",
    format: "객관식",
    difficulty: "심화하",
    title: "같은 식으로 나눈 나머지가 같은 두 다항식",
    ability: "problem_solving",
    plan: "두 식의 차가 나누는 식으로 나누어떨어짐을 쓰고, 차의 차수와 최고차항으로 몫의 꼴을 정해 계수를 비교한 뒤, 둘째 식을 한 번 나누어 공통인 나머지를 구한다.",
    why: "«나머지가 같다»를 «차가 나누어떨어진다»로 바꾸어 몫의 꼴을 정하고, 나누는 식과 차수가 같은 식은 그대로 나머지가 될 수 없음을 읽어야 한다.",
    concepts: [1, 2],
    pre: [EXPAND, EQUATION],
    prompt:
      "두 다항식 $x^3+ax^2@$, $x^2+bx@$를 $@$로 나누었을 때의 나머지가 서로 같다. 이 나머지를 $R(x)$라 할 때, 상수 $a$, $b$에 대하여 $a+b+R(1)$의 값은?",
    args: [],
    more: {
      domain: "나누는 식 (x-u)(x-v)(u<v, 절댓값 1~3), 차의 남은 인수 x+w(w는 -3~3), b는 절댓값 1~4, 둘째 식의 상수항은 1~5",
      when: "첫째 식의 일차항이나 상수항이 0이면 뺀다. 잘못대로 세운 연립방정식의 해가 정수가 아니면 그 보기를 쓸 수 없어 뺀다.",
      branch: "나누는 식의 두 근의 부호가 같음 / 다름",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), span(-3, 3), nonzero(4), nonzero(5)).filter(
            ([u, v]) => u < v,
          ),
          "equal-remainders-of-two-dividends",
        ) as Twin2[],
      test(...s) {
        const [, , w, b] = s;
        const { F1, F0, a } = twin2(s);
        if (!w) return "몫의 상수항이 0";
        if (s[0] + s[1] === 0) return "나누는 식의 일차항이 빠짐";
        if (!F1 || !F0) return "첫째 식의 항이 빠짐";
        if (a === 1) return "차의 이차항이 빠짐";
        // 나누는 식이 x=1에서 0이면 «둘째 식을 그대로 나머지로 본» 잘못이 같은 R(1)을 낸다.
        if (s[0] === 1 || s[1] === 1) return "R(1)이 나누지 않아도 같음";
        if (!fourNear(twin2Val(s, a, b), twin2Wrong(s))) return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 10,
      // 둘째 식의 상수항은 답에 쓰이지 않는다.
      twin: (u, v, w, b) => `${u}|${v}|${w}|${b}`,
      audit(...s) {
        const [u, v, , b, g0] = s;
        const { F1, F0, D, a } = twin2(s);
        const fs = `${more1(F1, "x")}${sgn(F0)}`;
        const [a2, b2] = twin2Check(fs, sgn(g0), D.tex);
        if (a2 !== a || b2 !== b) return "정답이 다름";
        // 나누는 식의 x의 계수의 부호를 반대로 본 잘못을 실제 나눗셈의 식으로 따로 푼다.
        const [a1, b1] = twin2Check(fs, sgn(g0), C(1, u + v, u * v).tex);
        if (twin2Val(s, a1, b1) !== twin2Wrong(s)[0][0]) return "부호를 반대로 본 값이 다름";
        // 공통인 나머지를 검산 쪽 도구로 둘째 식을 실제로 나누어 구한다.
        const [, r] = divide(E(C(1, b, g0).tex), E(D.tex));
        return a + b + int(put(r, "x", 1)) !== twin2Val(s, a, b) && "R(1)이 다름";
      },
    },
    make(...s) {
      const [u, v, w, b, g0] = s;
      const { a, F1, F0, D } = twin2(s);
      const m = u + v;
      const diff = `x^3+(a-1)x^2+(${F1}-b)x${sgn(F0 - g0)}`;
      const G = C(1, b, g0);
      const R = G.minus(D);
      const R1 = value(R, 1);
      return {
        branch: u * v > 0 ? "나누는 식의 두 근의 부호가 같음" : "나누는 식의 두 근의 부호가 다름",
        slots: [`${more1(F1, "x")}${sgn(F0)}`, sgn(g0), D.tex],
        answer: `$${a + b + R1}$`,
        steps: [
          `두 식을 $${D.tex}$로 나눈 나머지가 같으므로 두 식의 차 $${diff}$은 $${D.tex}$로 나누어떨어진다.`,
          `차는 최고차항의 계수가 $1$인 삼차식이므로 몫을 $x+s$로 놓으면 $${diff}=(${D.tex})(x+s)$이다.`,
          `우변을 전개하면 $x^3+(s${sgn(-m)})x^2+(${u * v}${more1(-m, "s")})x${more1(u * v, "s")}$이다.`,
          `상수항을 비교하면 $${co(u * v, "s")}=${F0 - g0}$에서 $s=${w}$이고, $x^2$의 계수를 비교하면 $a-1=${w - m}$, $x$의 계수를 비교하면 $${F1}-b=${u * v - m * w}$이다.`,
          `따라서 $a=${a}$, $b=${b}$이다. 둘째 식 $${G.tex}$은 나누는 식과 차수가 같으므로 그대로 나머지가 될 수 없고, $${G.tex}=(${D.tex})${tail(R)}$이므로 $R(x)=${R.tex}$, $R(1)=${R1}$이다.`,
          `따라서 $a+b+R(1)=${a}${sgn(b)}${sgn(R1)}=${a + b + R1}$이다.`,
        ],
        wrong: twin2Wrong(s),
      };
    },
    check([fs, gs, d]) {
      const [a, b] = twin2Check(String(fs), String(gs), String(d));
      const [, r] = divide(E(`x^2+(${b})x${gs}`), E(String(d)));
      return res(a + b + int(put(r, "x", 1)), [eq("a", a), eq("b", b)]);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 직접 나누기 어려운 높은 차수의 식에서 몫의 계수의 합을 «몫에 1을 넣은 값»으로 읽고, 나머지를 먼저
   * 구한 뒤 x=1을 넣는다. 공개한 심화하 단답형은 홀수 차수의 항이 없는 사차식의 몫과 부호를 바꾼 식과의 곱이다. */
  spec<[number, number, number]>({
    key: "coefficient-sum-of-a-quotient",
    format: "단답형",
    difficulty: "심화하",
    title: "몫의 계수의 합",
    ability: "problem_solving",
    plan: "나눗셈의 식에 나누는 식이 0이 되는 값을 넣어 나머지를 구하고, 다시 $x=1$을 넣어 몫의 계수의 합을 구한다.",
    why: "몫의 계수의 합이 몫에 1을 넣은 값임을 알고, 그 전에 모르는 나머지를 정해야 한다.",
    concepts: [1],
    pre: [VALUE, EXPAND],
    prompt:
      "다항식 $@$를 $@$로 나누었을 때의 몫을 $Q(x)$라 할 때, $Q(x)$의 모든 계수의 합을 구하시오.",
    args: [],
    more: {
      // 나누어지는 식에 상수항을 더하면 나머지만 바뀌고 몫은 그대로라, 상수항은 답에 닿지 않는 수가 된다. 두지 않는다.
      domain: "나누어지는 식 xⁿ+px(n은 4~7, p는 절댓값 1~5), 나누는 식 x-a(a는 -2, -1, 2, 3)",
      when: "a=1이면 몫의 계수의 합을 대입으로 구할 수 없어 쓰지 않는다. 나누어떨어지면 뺀다.",
      branch: "나누는 식의 상수항이 음수 / 양수",
      load: "aⁿ의 절댓값 243 이하, 답의 절댓값 200 이하",
      each: () =>
        spread(
          grid(span(4, 7), [-2, -1, 2, 3], nonzero(5)),
          "coefficient-sum-of-a-quotient",
        ) as [number, number, number][],
      test(k, a, p) {
        if (Math.abs(a ** k) > 243) return "거듭제곱이 큼";
        const r = a ** k + p * a;
        if (!r) return "나누어떨어짐";
        const ans = (1 + p - r) / (1 - a);
        if (Math.abs(ans) > 200 || Math.abs(r) > 300) return "값이 큼";
        return false;
      },
      count: 10,
      // 차수와 나누는 식이 같으면 일차항의 계수만 다른 같은 계산이다(검토 20 — 197 · 199 · 205, 198 · 200).
      twin: (k, a) => `${k}|${a}`,
    },
    make(k, a, p) {
      const F = X.pow(k).plus(C(p, 0));
      const L = C(1, -a);
      const r = a ** k + p * a;
      const f1 = 1 + p;
      const ans = (f1 - r) / (1 - a);
      return {
        branch: a > 0 ? "나누는 식의 상수항이 음수" : "나누는 식의 상수항이 양수",
        slots: [F.tex, L.tex],
        answer: `$${ans}$`,
        steps: [
          `나머지를 $r$이라 하면 $${F.tex}=(${L.tex})Q(x)+r$이고, 이 등식은 $x$에 대한 항등식이다.`,
          `$x=${a}$를 대입하면 $(${L.tex})Q(x)$가 $0$이 되므로 $r=${wrap(a)}^${k}${sgn(p * a)}=${r}$이다.`,
          `$Q(x)$의 모든 계수의 합은 $Q(1)$이다. $x=1$을 대입하면 $${f1}=${head(1 - a, "Q(1)")}${sgn(r)}$이다.`,
          `따라서 $Q(1)=${ans}$이다.`,
        ],
      };
    },
    check([f, l]) {
      const [q, r] = divide(E(f), E(l));
      return res(at(q, "x", 1), eq("r", int(r)));
    },
  }),

  /* ── 심화하 · 서술형 (1) ──
   * 새로운 것: 나누는 식 g(x)를 다시 다른 식으로 나눈 나머지를 알 때 f(x)의 나머지를 구한다 — g(x) 자리에 그
   * 나눗셈의 식을 넣으면 남는 «나머지×몫+나머지»를 다시 나눈다. 공개한 심화하 서술형은 곱하는 식을 수로 바꾸는
   * 나머지와 부호를 바꾼 조건이 정하는 나머지이다. */
  spec<[number, number, number, number, number, number, number]>({
    key: "divide-the-divisor-again",
    format: "서술형",
    difficulty: "심화하",
    title: "나누는 식을 다시 나눈 나머지로 구하는 나머지",
    ability: "reasoning",
    plan: "g(x)의 나눗셈의 식을 f(x)의 나눗셈의 식에 넣고, h(x)의 배수가 아닌 부분을 h(x)로 다시 나눈다.",
    why: "나누는 식을 그 나머지로 바꾸어 넣을 수 있음을 알고, 바꾼 뒤 남는 식의 차수를 다시 따져야 한다.",
    concepts: [1, 4],
    pre: [EXPAND],
    prompt:
      "다항식 $h(x)=@$에 대하여, 다항식 $f(x)$를 다항식 $g(x)$로 나누었을 때의 몫이 $@$, 나머지가 $@$이고, $g(x)$를 $h(x)$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $h(x)$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "h(x)=x²+px+q(p, q는 절댓값 1~3), g의 나머지 tx+e(t는 ±1, ±2, e는 절댓값 1~3), 몫 x+a(a는 1~3), 나머지 bx+c(b는 1~3, c는 1~4)",
      when: "구한 나머지의 x의 계수나 상수항이 0이면 뺀다. 구한 나머지가 f의 나머지와 같으면 «바꾸어 넣지 않은» 오류가 답을 내므로 뺀다.",
      branch: "g의 나머지의 x의 계수가 양수 / 음수",
      load: "구한 나머지의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), [-2, -1, 1, 2], nonzero(3), nonzero(3), nonzero(3), nonzero(4)),
          "divide-the-divisor-again",
        ) as [number, number, number, number, number, number, number][],
      test(p, q, t, e, a, b, c) {
        const h = C(1, p, q);
        const W = C(t, e).times(C(1, a)).plus(C(b, c));
        const [, R] = W.div(h);
        const [x1, x0] = [R.at("x", 1), R.at("x", 0)];
        if (x1.zero || x0.zero) return "나머지의 항이 빠짐";
        if (Math.abs(x1.n) > 30 || Math.abs(x0.n) > 30) return "계수가 큼";
        if (R.eq(C(b, c))) return "바꾸어 넣지 않아도 같은 나머지";
        return false;
      },
      count: 10,
      twin: (p, q, t, e, a, b, c) => `${p}|${q}|${t}|${e}|${a}|${b}|${c}`,
      audit(p, q, t, e, a, b, c) {
        const h = E(C(1, p, q).tex);
        const W = plus(times(E(lin(t, e)), E(lin(1, a))), E(lin(b, c)));
        const [, r] = divide(W, h);
        // 대안: x² 대신 -px-q를 넣는다.
        const low = plus(minus(W, scale(power(X0, 2), t)), scale(E(lin(-p, -q)), t));
        if (!same(low, r)) return "대안의 값이 다름";
        // 오류: x² 대신 px+q를 넣는다.
        const added = plus(minus(W, scale(power(X0, 2), t)), scale(E(lin(p, q)), t));
        return same(added, r) && "오류의 값이 답과 같음";
      },
    },
    make(p, q, t, e, a, b, c) {
      const h = C(1, p, q);
      const T = C(t, e);
      const Q = C(1, a);
      const R = C(b, c);
      const W = T.times(Q).plus(R);
      const [, Rem] = W.div(h);
      const added = W.minus(X.pow(2).times(t)).plus(C(p, q).times(t));
      return {
        branch: t > 0 ? "g의 나머지의 x의 계수가 양수" : "g의 나머지의 x의 계수가 음수",
        slots: [h.tex, Q.tex, R.tex, T.tex],
        answer: `$${Rem.tex}$`,
        steps: [
          `$g(x)$를 $h(x)$로 나누었을 때의 몫을 $S(x)$라 하면 $f(x)=g(x)(${Q.tex})${tail(R)}$, $g(x)=h(x)S(x)${tail(T)}$이다.`,
          [
            `둘째 식을 첫째 식에 넣으면 $f(x)=h(x)S(x)(${Q.tex})+(${T.tex})(${Q.tex})${tail(R)}$이고, $h(x)S(x)(${Q.tex})$는 $h(x)$로 나누어떨어지므로 구하는 나머지는 $(${T.tex})(${Q.tex})${tail(R)}$를 $h(x)$로 나누었을 때의 나머지와 같다.`,
            `$g(x)$를 나눗셈의 식으로 나타내었으나 첫째 식에 넣지 않았다.`,
            `$f(x)$에서 $h(x)$의 배수인 부분을 지우면 $g(x)$ 자리에 그 나머지 $${T.tex}$를 넣은 식이 남는다고 보아도 된다.`,
            `$g(x)$ 자리에 나머지를 넣는 것을 잊고 $f(x)$의 나머지를 $${R.tex}$로 보았다.`,
          ],
          [
            `$(${T.tex})(${Q.tex})${tail(R)}=${W.tex}$는 이차식이므로 그대로 나머지가 될 수 없다.`,
            `남는 식 $${W.tex}$를 구하였으나 그것이 나머지가 될 수 있는지 따지지 않았다.`,
            `남는 식을 전개하지 않고 일차식 두 개의 곱이 들어 있으므로 이차라고 보아도 된다.`,
            `$${W.tex}$를 그대로 나머지로 보았다.`,
          ],
          [
            `$${W.tex}$를 $h(x)$로 한 번 더 나누면 $${W.tex}=${head(t, `(${h.tex})`)}${tail(Rem)}$이므로 나머지는 $${Rem.tex}$이다.`,
            `$${W.tex}$를 $h(x)$로 나누기 시작하였으나 나머지를 끝까지 구하지 않았다.`,
            `$x^2$에서 $${C(-p, -q).tex}$를 뺀 차가 $h(x)$이므로 $x^2$ 대신 $${C(-p, -q).tex}$를 넣어 차수를 낮추어도 된다.`,
            `$x^2$ 대신 $${C(p, q).tex}$를 넣어 나머지를 $${added.tex}$로 구하였다.`,
          ],
          `따라서 구하는 나머지는 $${Rem.tex}$이다.`,
        ],
      };
    },
    check([h, q, r, t]) {
      const g = plus(times(E(h), X0), E(t));
      need(degree(E(r)) < degree(g));
      const f = plus(times(g, E(q)), E(r));
      const [, rem] = divide(f, E(h));
      need(degree(rem) === 1);
      const w = plus(times(E(t), E(q)), E(r));
      return res(rem, [w], [w], [rem]);
    },
  }),

  /* ── 심화하 · 서술형 (2) ──
   * 새로운 것: 삼차식으로 나눈 나머지를 그 이차 인수로 나눈 나머지와 함숫값 하나로 되찾는다 — 삼차식을 이차식으로
   * 나누어 인수를 찾고, 나머지를 «이차식의 상수배+알려진 나머지» 꼴로 놓는다. 공개한 심화하 객관식(나누는 식의
   * 인수로 다시 나눈 나머지)과 방향이 반대이다. */
  spec<[number, number, number, number, number, number]>({
    key: "remainder-by-a-product-from-its-factor",
    format: "서술형",
    difficulty: "심화하",
    title: "인수로 나눈 나머지로 되찾는 삼차식의 나머지",
    ability: "problem_solving",
    plan: "삼차식을 이차식으로 나누어 인수를 찾고, 나머지를 이차식의 상수배에 알려진 나머지를 더한 꼴로 놓아 함숫값으로 상수를 정한다.",
    why: "나머지의 차수와 꼴을 먼저 정하고, 남은 상수 하나를 정할 조건을 찾아야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고 $f(@)=@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "이차식 x²+px+q(p, q는 절댓값 1~3), 일차 인수 x-u(u는 절댓값 1~3), 알려진 나머지 αx+β(α는 1~3, β는 1~4), 구할 상수 s(1~3)",
      when: "이차식에 u를 넣은 값이 0이면 상수를 정할 수 없어 뺀다. 알려진 나머지에 u를 넣은 값이 0이면 «그 값을 빠뜨린» 오류가 답을 내므로 뺀다.",
      branch: "나머지의 이차항의 계수가 양수 / 음수",
      load: "함숫값의 절댓값 40 이하, 나머지의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(3), nonzero(4), nonzero(3)),
          "remainder-by-a-product-from-its-factor",
        ) as [number, number, number, number, number, number][],
      test(p, q, u, al, be, s) {
        const D = C(1, p, q);
        const Du = value(D, u);
        if (!Du) return "이차식이 u에서 0";
        if (al * u + be === 0) return "알려진 나머지가 u에서 0";
        const k = s * Du + al * u + be;
        if (Math.abs(k) > 40) return "함숫값이 큼";
        const R = D.times(s).plus(C(al, be));
        if ([1, 0].some((e) => R.at("x", e).zero)) return "나머지의 항이 빠짐";
        if ([2, 1, 0].some((e) => Math.abs(R.at("x", e).n) > 30)) return "계수가 큼";
        return false;
      },
      count: 10,
      twin: (p, q, u, al, be, s) => `${p}|${q}|${u}|${al}|${be}|${s}`,
      audit(p, q, u, al, be, s) {
        const D = C(1, p, q);
        const Du = value(D, u);
        const k = s * Du + al * u + be;
        // 오류: R(u)에서 알려진 나머지의 값을 빠뜨리면 다른 s가 나온다.
        if (k / Du === s) return "오류의 값이 답과 같음";
        // 대안: R=ax²+bx+c로 놓고 세 조건을 연립한다.
        const Rg = E("ax^2+bx+c");
        const rows = [
          ...identity(minus(minus(Rg, E(lin(al, be))), times(E(D.tex), E("l")))),
          minus(put(Rg, "x", u), n(k)),
        ];
        const [a] = ints(rows, ["a", "b", "c", "l"]);
        return a !== s && "대안의 값이 다름";
      },
    },
    make(p, q, u, al, be, s) {
      const D = C(1, p, q);
      const L = C(1, -u);
      const K = D.times(L);
      const r = C(al, be);
      const Du = value(D, u);
      const ru = al * u + be;
      const k = s * Du + ru;
      const R = D.times(s).plus(r);
      return {
        branch: s > 0 ? "나머지의 이차항의 계수가 양수" : "나머지의 이차항의 계수가 음수",
        slots: [D.tex, r.tex, u, k, K.tex],
        answer: `$${R.tex}$`,
        steps: [
          [
            `$${K.tex}$를 $${D.tex}$로 나누면 몫이 $${L.tex}$이고 나누어떨어지므로 $${K.tex}=(${D.tex})(${L.tex})$이다.`,
            `$${K.tex}$를 $${D.tex}$로 나누기 시작하였으나 몫을 끝까지 구하지 않았다.`,
            `$(${D.tex})(x+m)$을 전개하여 $${K.tex}$와 계수를 비교해도 된다.`,
            `$${K.tex}$를 $${D.tex}$로 나눈 몫을 $${C(1, u).tex}$로 구하였다.`,
          ],
          [
            `$f(x)$를 삼차식 $${K.tex}$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R(x)$라 하면 $R(x)$는 이차 이하의 식이고 $f(x)=(${D.tex})(${L.tex})Q(x)+R(x)$이다.`,
            `나눗셈의 식을 세웠으나 $R(x)$의 차수를 밝히지 않았다.`,
            `$R(x)=ax^2+bx+c$로 놓고 시작해도 된다.`,
            `$R(x)$를 일차식으로 놓았다.`,
          ],
          [
            `$(${D.tex})(${L.tex})Q(x)$는 $${D.tex}$로 나누어떨어지므로, $R(x)$를 $${D.tex}$로 나누었을 때의 나머지도 $${r.tex}$이다. $R(x)$는 이차 이하의 식이므로 $R(x)=s(${D.tex})${tail(r)}$ ($s$는 상수)로 놓을 수 있다.`,
            `$R(x)$를 $${D.tex}$로 나누었을 때의 나머지가 $${r.tex}$임을 썼으나 $R(x)$를 그 꼴로 나타내지 않았다.`,
            `$R(x)=ax^2+bx+c$를 $${D.tex}$로 나누었을 때의 나머지를 계수로 나타내어 $${r.tex}$와 비교해도 된다.`,
            `$R(x)$가 $${r.tex}$ 그 자체라고 보았다.`,
          ],
          [
            `$x=${u}$를 대입하면 $(${D.tex})(${L.tex})Q(x)$가 $0$이 되므로 $f(${u})=R(${u})=${head(Du, "s")}${sgn(ru)}$이고, $f(${u})=${k}$이므로 $s=${s}$이다.`,
            `$x=${u}$를 대입하여 $s$에 대한 식을 세웠으나 풀지 않았다.`,
            `$R(x)=ax^2+bx+c$로 놓은 경우에는 세 계수에 대한 연립방정식을 풀어도 된다.`,
            `$R(${u})$에서 $${r.tex}$에 $x=${u}$를 넣은 값을 빠뜨려 $${head(Du, "s")}=${k}$로 놓았다.`,
          ],
          `따라서 구하는 나머지는 $R(x)=${head(s, `(${D.tex})`)}${tail(r)}=${R.tex}$이다.`,
        ],
      };
    },
    check([d, r, u, k, K]) {
      const [quo, rest] = divide(E(K), E(d));
      need(isNil(rest));
      const Rg = E("ax^2+bx+c");
      const rows = [
        ...identity(minus(minus(Rg, E(r)), times(E(d), E("l")))),
        minus(put(Rg, "x", Number(u)), n(Number(k))),
      ];
      const [a, b, c] = ints(rows, ["a", "b", "c", "l"]);
      return res(
        plus(plus(scale(power(X0, 2), a), scale(X0, b)), n(c)),
        [quo],
        [E(K)],
        [E(r)],
        [eq("s", a)],
      );
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: 나누는 식에 문자가 들어 있어, 나머지가 상수가 될 조건이 그 문자에 대한 이차방정식이 된다 — 두 경우의
   * 나머지를 모두 구해 견준다. 공개한 심화중 객관식은 나누어떨어지게 하는 지수의 개수와 자신의 제곱을 나눈 나머지이다. */
  spec<Vary>({
    key: "constant-remainder-for-a-varying-divisor",
    format: "객관식",
    difficulty: "심화중",
    title: "나누는 식의 문자에 따라 상수가 되는 나머지",
    ability: "problem_solving",
    plan: "문자를 그대로 두고 나누어 나머지의 x의 계수를 문자에 대한 식으로 쓰고, 그것이 0이 되는 모든 경우의 나머지를 구해 견준다.",
    why: "나누는 식의 계수가 문자일 때도 나눗셈을 끝까지 하고, 조건을 만족시키는 경우를 빠짐없이 모아야 한다.",
    concepts: [1, 2],
    pre: [EXPAND, "m3-03-01-c4"],
    prompt:
      "다항식 $@$를 $x^2+kx@$로 나누었을 때의 나머지가 상수가 되도록 하는 실수 $k$에 대하여, 그때의 나머지가 될 수 있는 값 중 @ 것은?",
    args: [],
    more: {
      domain: "상수가 되게 하는 두 값 k₁<k₂(절댓값 1~4), 나누는 식의 상수항 m(절댓값 1~3), 나누어지는 식의 상수항 c(1~6)",
      when: "k₁+k₂나 x의 계수가 0이면 뺀다. 두 나머지 가운데 0이 있으면 뺀다.",
      branch: "두 k의 부호가 같음 / 다름",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), nonzero(3), nonzero(6)).filter(([k1, k2]) => k1 < k2),
          "constant-remainder-for-a-varying-divisor",
        ) as Vary[],
      test(...s) {
        const { A, B, r1, r2, M } = vary(s);
        if (!A || !B) return "항이 빠짐";
        if (!r1 || !r2) return "나머지가 0";
        if (!fourNear(M, varyWrong(s))) return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 10,
      // c는 두 나머지에 똑같이 더해질 뿐이라(답이 c만큼 옮겨 갈 뿐) 열쇠에 넣지 않는다.
      twin: (k1, k2, m) => `${k1}|${k2}|${m}`,
      audit(...s) {
        const [k1, k2, m, c] = s;
        const { F, A, M, big } = vary(s);
        const choose = (v: number[]) => (big ? Math.max(...v) : Math.min(...v));
        // k마다 실제로 나누어 나머지가 상수인 k를 찾고 그 나머지 중 묻는 것을 고른다.
        const found = range(-12, 12).flatMap((k) => {
          const [, r] = divide(E(F.tex), E(quad(k, m)));
          return isNil(coef(r, "x", 1)) ? [int(coef(r, "x", 0))] : [];
        });
        if (found.length !== 2 || choose(found) !== M) return "나머지 중 묻는 값이 다름";
        const w = varyWrong(s);
        if (w[0][0] !== found.find((r) => r !== M)) return "한 경우만 본 값이 다름";
        if (w[1][0] !== found[0] + found[1]) return "더한 값이 다름";
        // 상수항의 부호를 바꾼 잘못: 나머지가 c+m(A-k)
        const flip = [k1, k2].map((k) => 2 * c - (c - m * (A - k)));
        if (w[2][0] !== choose(flip)) return "부호를 바꾼 값이 다름";
        // 근의 부호를 바꾼 잘못: k=-k₁, -k₂일 때 나머지의 상수항 c-m(A-k)
        return w[3][0] !== choose([-k1, -k2].map((k) => c - m * (A - k))) && "근의 부호를 바꾼 값이 다름";
      },
    },
    make(...s) {
      const [k1, k2, m, c] = s;
      const { A, B, F, r1, r2, M, word } = vary(s);
      const xc = P.coef([1, -A, B - m], "k");
      const cc = P.coef([m, c - m * A], "k");
      return {
        branch: k1 * k2 > 0 ? "두 k의 부호가 같음" : "두 k의 부호가 다름",
        slots: [F.tex, sgn(m), word],
        answer: `$${M}$`,
        steps: [
          `$${F.tex}$를 $x^2+kx${sgn(m)}$로 나누면 몫은 $x${sgn(A)}-k$이고 나머지는 $(${xc.tex})x${tail(cc)}$이다.`,
          `나머지가 상수이려면 $x$의 계수가 $0$이어야 하므로 $${xc.tex}=0$에서 $k=${k1}$ 또는 $k=${k2}$이다.`,
          `$k=${k1}$일 때 나머지는 $${r1}$이고, $k=${k2}$일 때 나머지는 $${r2}$이다.`,
          `따라서 나머지가 될 수 있는 값 중 ${word} 것은 $${M}$이다.`,
        ],
        wrong: varyWrong(s),
      };
    },
    check([f, ms, w]) {
      const m = int(E(`0${ms}`));
      const found = range(-30, 30).flatMap((k) => {
        const [, r] = divide(E(String(f)), E(quad(k, m)));
        return isNil(coef(r, "x", 1)) ? [int(coef(r, "x", 0))] : [];
      });
      need(found.length === 2);
      need(w === "가장 큰" || w === "가장 작은");
      return res(w === "가장 큰" ? Math.max(...found) : Math.min(...found), found);
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: 몫과 나머지에 f(x) 자신의 함숫값이 들어 있다 — 두 함숫값을 미지수로 놓고 나눗셈의 식에 그 두 값을
   * 넣어 연립한다. 공개한 심화중 단답형은 합과 곱의 나머지로 구하는 제곱의 합의 나머지와 몫이 나머지의 제곱인
   * 사차식이다. */
  spec<[number, number, number, number, number, number]>({
    key: "quotient-referring-to-its-own-values",
    format: "단답형",
    difficulty: "심화중",
    title: "몫과 나머지에 자신의 함숫값이 든 나눗셈",
    ability: "problem_solving",
    plan: "몫과 나머지에 든 두 함숫값을 미지수로 놓고, 그 두 값을 나눗셈의 식에 넣어 연립한다.",
    why: "모르는 함숫값을 문자로 놓고, 어떤 값을 넣으면 한 미지수가 지워지는지 찾아야 한다.",
    concepts: [1],
    pre: [VALUE, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $x+f(@)$이고 나머지가 $@x+f(@)$이다. $f(@)$의 값을 구하시오.",
    args: [],
    more: {
      domain: "나누는 식 x²+px+q(p, q는 절댓값 1~3), 나머지의 x의 계수 u(절댓값 1~3), 몫에 든 f(s)와 나머지에 든 f(t)(s, t는 서로 다르고 절댓값 1~2), 묻는 값 f(v)(v는 -2~3)",
      when: "f(s)가 정수가 아니거나 0이면 뺀다. v가 s나 t이면 답이 미지수 하나의 값 그대로이므로 뺀다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "답의 절댓값 60 이하, 나머지의 상수항의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(2), nonzero(2), span(-2, 3)).filter(
            ([, , , s, t, v]) => s !== t && v !== s && v !== t,
          ),
          "quotient-referring-to-its-own-values",
        ) as [number, number, number, number, number, number][],
      test(p, q, u, s, t, v) {
        const D = C(1, p, q);
        const Dt = value(D, t);
        if (!Dt) return "나누는 식이 t에서 0";
        if (!value(D, s)) return "나누는 식이 s에서 0";
        const a = -t - (u * t) / Dt;
        if (!isInt(a) || !a) return "몫의 상수항이 정수가 아니거나 0";
        const b = a - value(D, s) * (s + a) - u * s;
        if (!b || Math.abs(b) > 40) return "나머지의 상수항";
        const F = D.times(C(1, a)).plus(C(u, b));
        if (Math.abs(value(F, v)) > 60) return "답이 큼";
        return false;
      },
      count: 10,
      // 묻는 자리 v는 열쇠에 넣지 않는다.
      twin: (p, q, u, s, t) => `${p}|${q}|${u}|${s}|${t}`,
    },
    make(p, q, u, s, t, v) {
      const D = C(1, p, q);
      const [Ds, Dt] = [value(D, s), value(D, t)];
      const a = -t - (u * t) / Dt;
      const b = a - Ds * (s + a) - u * s;
      const F = D.times(C(1, a)).plus(C(u, b));
      const ans = value(F, v);
      return {
        branch: a > 0 ? "몫의 상수항이 양수" : "몫의 상수항이 음수",
        slots: [D.tex, s, lead(u), t, v],
        answer: `$${ans}$`,
        steps: [
          `$f(${s})=a$, $f(${t})=b$로 놓으면 $f(x)=(${D.tex})(x+a)${more1(u, "x")}+b$이다.`,
          `$x=${t}$를 대입하면 $b=${head(Dt, `(${t}+a)`)}${sgn(u * t)}+b$이므로 $${head(Dt, `(${t}+a)`)}${sgn(u * t)}=0$에서 $a=${a}$이다.`,
          `$x=${s}$를 대입하면 $a=${head(Ds, `(${s}+a)`)}${sgn(u * s)}+b$이고, $a=${a}$이므로 $b=${b}$이다.`,
          `따라서 $f(x)=(${D.tex})(${C(1, a).tex})${tail(C(u, b))}$이고 $f(${v})=${ans}$이다.`,
        ],
      };
    },
    check([d, s, us, t, v]) {
      const f = plus(times(E(d), E("x+a")), E(`${us}x+b`));
      const [a, b] = ints(
        [minus(put(f, "x", Number(s)), E("a")), minus(put(f, "x", Number(t)), E("b"))],
        ["a", "b"],
      );
      const g = put(put(f, "a", a), "b", b);
      return res(at(g, "x", Number(v)), [eq("a", a), eq("b", b)]);
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 몫에 모르는 계수가 있고, f(x)가 다른 이차식으로 나누어떨어진다는 조건으로 그 계수를 정한다 — 나누어
   * 떨어지는 이차식을 인수분해하여 두 값을 대입한다. 공개한 심화중 서술형은 어떤 일차식의 제곱으로 나누어떨어지는
   * 삼차식과 두 이차식으로 나눈 나머지가 같은 사차식이다. */
  spec<[number, number, number, number, number, number]>({
    key: "quotient-from-a-divisibility",
    format: "서술형",
    difficulty: "심화중",
    title: "나누어떨어짐으로 정하는 몫의 계수",
    ability: "problem_solving",
    plan: "f(x)를 나눗셈의 식으로 쓰고, 나누어떨어지게 하는 이차식을 인수분해하여 두 값을 넣어 몫의 계수를 연립한다.",
    why: "두 나눗셈의 조건을 한 식에 모으고, 나누어떨어짐을 대입할 값으로 바꾸어야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $x^2+ax+b$이고 나머지가 $@$이다. $f(x)$가 $@$로 나누어떨어질 때, 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "나누는 식 x²+px+q(p, q는 절댓값 1~3), 몫의 계수 a, b(절댓값 1~3), 나누어떨어지게 하는 식 (x-u)(x-v)(u<v, 절댓값 1~3)",
      when: "나누는 식이 u나 v에서 0이면 뺀다. 나머지의 계수가 정수가 아니거나 0이면 뺀다. 나누는 식이 u에서 1이거나 나머지가 u에서 0이면 «그 값을 곱하지 않은» 오류가 답을 내므로 뺀다.",
      branch: "두 근의 부호가 같음 / 다름",
      load: "나머지의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(3), nonzero(3), nonzero(3)).filter(
            ([, , , , u, v]) => u < v,
          ),
          "quotient-from-a-divisibility",
        ) as [number, number, number, number, number, number][],
      test(p, q, a, b, u, v) {
        const D = C(1, p, q);
        const M = C(1, a, b);
        const [Du, Dv] = [value(D, u), value(D, v)];
        if (!Du || !Dv) return "나누는 식이 근에서 0";
        if (Du === 1) return "곱하는 수가 1";
        const [Ru, Rv] = [-Du * value(M, u), -Dv * value(M, v)];
        if (!Ru) return "나머지가 u에서 0";
        const e = (Ru - Rv) / (u - v);
        const h = Ru - e * u;
        if (!isInt(e) || !e || !h) return "나머지의 계수";
        if (Math.abs(e) > 40 || Math.abs(h) > 40) return "나머지가 큼";
        // 오류: 근의 부호를 바꾸어 대입하면 다른 값이 나와야 한다.
        const R = C(e, h);
        const got = solve2(
          [-u, -v].map((z) => {
            const Dz = value(D, z);
            return [z, 1, Dz ? -z * z - value(R, z) / Dz : NaN] as const;
          }),
        );
        if (got && got[0] === a && got[1] === b) return "오류의 값이 답과 같음";
        return false;
      },
      count: 10,
      // 나누는 식이 같거나 답이 같으면(나누어떨어지게 하는 식이 같을 때) 같은 계산을 되풀이한다.
      twin: (p, q, a, b, u, v) => [`d${p}|${q}|${u}|${v}`, `a${a}|${b}|${u}|${v}`],
      audit(p, q, a, b, u, v) {
        const D = C(1, p, q);
        const M = C(1, a, b);
        const [Ru, Rv] = [-value(D, u) * value(M, u), -value(D, v) * value(M, v)];
        const e = (Ru - Rv) / (u - v);
        const R = C(e, Ru - e * u);
        // 대안: f(x)=(x-u)(x-v)(x²+sx+t)로 놓고 계수를 비교한다.
        const f = plus(times(E(D.tex), E("x^2+ax+b")), E(R.tex));
        const E2 = E(C(1, -u).times(C(1, -v)).tex);
        const [a1, b1] = ints(identity(minus(f, times(E2, E("x^2+sx+t")))), ["a", "b", "s", "t"]);
        if (a1 !== a || b1 !== b) return "대안의 값이 다름";
        // 오류: x=u에서 나누는 식의 값을 곱하지 않은 식으로 풀면 다른 a, b가 나온다.
        const wrong = solve2([
          [u, 1, -u * u - value(R, u)],
          [v, 1, -v * v - value(R, v) / value(D, v)],
        ]);
        return !!wrong && wrong[0] === a && wrong[1] === b && "오류의 값이 답과 같음";
      },
    },
    make(p, q, a, b, u, v) {
      const D = C(1, p, q);
      const M = C(1, a, b);
      const [Du, Dv] = [value(D, u), value(D, v)];
      const [Ru, Rv] = [-Du * value(M, u), -Dv * value(M, v)];
      const e = (Ru - Rv) / (u - v);
      const R = C(e, Ru - e * u);
      const E2 = C(1, -u).times(C(1, -v));
      const inner = (z: number) => `(${z * z}${more1(z, "a")}+b)`;
      const line = (z: number, Dz: number) =>
        `$x=${z}$를 대입하면 $${head(Dz, inner(z))}${sgn(value(R, z))}=0$이므로 $${co(z, "a")}+b=${a * z + b}$이다.`;
      return {
        branch: u * v > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
        slots: [D.tex, R.tex, E2.tex],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          `나눗셈의 식으로 나타내면 $f(x)=(${D.tex})(x^2+ax+b)${tail(R)}$이다.`,
          [
            `$${E2.tex}=(${C(1, -u).tex})(${C(1, -v).tex})$이므로, $f(x)$가 이 식으로 나누어떨어지면 $f(x)=(${C(1, -u).tex})(${C(1, -v).tex})S(x)$이고 $f(${u})=0$, $f(${v})=0$이다.`,
            `나누어떨어지게 하는 식을 인수분해하였으나 대입할 값을 정하지 않았다.`,
            `$f(x)$를 $${E2.tex}$로 직접 나누어 나머지의 두 계수를 $0$으로 놓아도 된다.`,
            `$x=${-u}$, $x=${-v}$를 대입하였다.`,
          ],
          // 기준 2: 두 대입식을 모두 세워야 만점(하나면 부분 점수). 직접 나눈 풀이도 이 기준을 받는다(검토 11).
          [
            `${line(u, Du)} 또 ${line(v, Dv)}`,
            `두 값 가운데 하나만 대입하여 $a$, $b$에 대한 식을 세웠다.`,
            `$f(x)$를 $${E2.tex}$로 직접 나누어 나머지의 두 계수를 $0$으로 놓아 $a$, $b$에 대한 두 식을 얻어도 된다.`,
            `$${D.tex}$에 $x=${u}$를 넣은 값을 곱하지 않고 $${inner(u)}${sgn(value(R, u))}=0$으로 놓았다.`,
          ],
          `이 두 식은 $a$, $b$에 대한 연립일차방정식이다.`,
          [
            `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
            `두 식을 연립하였으나 $a$, $b$ 가운데 하나만 구하였다.`,
            `한 식에서 다른 식을 변끼리 빼어 $a$를 먼저 구해도 된다.`,
            `두 식을 변끼리 뺄 때 우변의 차의 부호를 반대로 계산하여 $a=${-a}$로 구하였다.`,
          ],
        ],
      };
    },
    check([d, r, e2]) {
      const f = plus(times(E(d), E("x^2+ax+b")), E(r));
      const [a, b] = ints(identity(minus(f, times(E(e2), E("x^2+sx+t")))), ["a", "b", "s", "t"]);
      const [u] = range(-9, 9).filter((z) => at(E(e2), "x", z) === 0);
      need(u !== undefined);
      return res(`$a=${a}$, $b=${b}$`, [E(e2)], [a * u + b], [eq("a", a), eq("b", b)]);
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: 나머지를 거듭제곱한 식을 일차식의 제곱으로 나눈 나머지 — 제곱 이상의 항이 모두 지워져 상수항과
   * 일차항만 남는다. 공개한 심화상 객관식은 제곱의 나머지가 자신의 배수인 식과 나누는 식에 든 문자로 나타낸
   * 나머지이다. */
  spec<Pow>({
    key: "power-of-a-remainder",
    format: "객관식",
    difficulty: "심화상",
    title: "일차식의 제곱으로 나눈 거듭제곱의 나머지",
    ability: "reasoning",
    plan: "세제곱으로 나눈 나머지를 다시 제곱으로 나누어 f(x)의 나머지를 되찾고, 그 나머지를 밑에 대한 식으로 고쳐 거듭제곱을 전개한다.",
    why: "나누는 식이 바뀌면 나머지를 다시 구해야 함을 읽고, 거듭제곱의 나머지가 나머지의 거듭제곱의 나머지와 같아 상수항과 일차항만 남는 까닭을 알아야 한다.",
    concepts: [1, 4],
    pre: [EXPAND],
    prompt:
      "다항식 $f(x)$를 $@$으로 나누었을 때의 나머지가 $@$일 때, $\\{f(x)\\}^{@}$을 $@$으로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain: "나누는 식 (x-h)²(h는 ±1 — h가 0이면 세제곱의 나머지에서 이차항만 지우면 되어 단계가 서지 않는다), 나머지에 h를 넣은 값 b(-1, ±2), 나머지의 x의 계수 a(b가 -1이면 절댓값 1~3, ±2이면 1~2), 지수 n(b가 -1이면 4~10의 짝수, ±2이면 3~5)",
      when: "b가 1이거나, -1이고 n이 홀수이면 오답이 정답과 같아져 쓰지 않는다. 나머지의 상수항이 0이면 뺀다.",
      branch: "나누는 식이 (x-1)³ / (x+1)³",
      load: "나머지의 계수의 절댓값 200 이하",
      each: () =>
        spread(
          grid([-1, 1], nonzero(3), [-2, -1, 2], span(3, 10)).filter(
            ([, a, b, k]) => (b === -1 ? k >= 4 && k % 2 === 0 : k <= 5 && Math.abs(a) <= 2),
          ),
          "power-of-a-remainder",
        ) as Pow[],
      test(...s) {
        const { ans, R, P3 } = pow(s);
        if ([2, 1, 0].some((e) => P3.at("x", e).zero)) return "발문의 나머지에 빠진 항";
        if ([1, 0].some((e) => ans.at("x", e).zero)) return "답의 항이 빠짐";
        if ([1, 0].some((e) => Math.abs(ans.at("x", e).n) > 200)) return "계수가 큼";
        if (R.at("x", 0).zero) return "나머지의 상수항이 0";
        if (!fourPolys(ans, powWrong(s).map(([w]) => w))) return "오답이 넷이 아님";
        return false;
      },
      count: 10,
      // x를 -x로 바꾸면 h와 a의 부호가 함께 바뀐다. 지수만 다른 것도 같은 계산이다. x를 -x로 바꾼 뒤 f의 부호를
      // 바꾼 짝(h와 b의 부호)도 같은 문항이다(마지막 검토 — 321/328 · 323/330). t=x∓1로 옮긴 나머지 b+at의 계수의
      // 절댓값과 지수로 가른다.
      twin: (h, a, b, k) => [least(`${h}|${a}|${b}`, `${-h}|${-a}|${b}`), `${Math.abs(b)}|${Math.abs(a)}|${k}`],
      audit(...s) {
        const [h, , , k] = s;
        const { ans, R, D, P3 } = pow(s);
        // 발문의 나머지를 (x-h)²으로 나눈 나머지가 R인지
        if (!same(divide(E(P3.tex), E(D))[1], E(R.tex))) return "되찾은 나머지가 다름";
        const [, r] = divide(power(E(R.tex), k), E(D));
        if (!same(r, E(ans.tex))) return "나머지가 다름";
        if (h) {
          // x²으로 나눌 때처럼 계산한 잘못을 실제로 x²으로 나누어 견준다.
          const [, w] = divide(power(E(R.tex), k), E("x^2"));
          if (!same(w, E(powWrong(s)[3][0].tex))) return "정리하지 않은 잘못의 값이 다름";
        }
        return false;
      },
    },
    make(...s) {
      const [h, a, b, k] = s;
      const { T, R, lin1, ans, D, cc, P3, D3 } = pow(s);
      const t = h ? "t" : "x";
      const body = `${b}${more1(a, t)}`;
      return {
        branch: h > 0 ? "나누는 식이 (x-1)³" : "나누는 식이 (x+1)³",
        slots: [D3, P3.tex, k, D],
        answer: `$${ans.tex}$`,
        steps: [
          `$f(x)=${D3}A(x)${tail(P3)}$이고 $${D3}$은 $${D}$의 배수이다. 또 $${P3.tex}=${head(cc, D)}${tail(R)}$이므로, $f(x)$를 $${D}$으로 나누었을 때의 나머지는 $${R.tex}$이다.`,
          `$f(x)=${D}Q(x)${tail(R)}$로 놓고 $\\{f(x)\\}^{${k}}$을 전개하면 $${D}$을 인수로 갖지 않는 항은 $(${R.tex})^{${k}}$에서만 나오므로, 구하는 나머지는 $(${R.tex})^{${k}}$을 $${D}$으로 나누었을 때의 나머지와 같다.`,
          ...(h ? [`$t=${T.tex}$로 놓으면 $${R.tex}=${body}$이고, 나누는 식은 $t^2$이다.`] : []),
          `$(${body})^{${k}}$을 전개하면 $${t}^2$ 이상의 항은 모두 $${t}^2$의 배수이다. 남는 상수항은 $${wrap(b)}^{${k}}=${b ** k}$이고, 일차항은 $${k}$개의 괄호 가운데 하나에서 $${co(a, t)}$를, 나머지 괄호에서 $${b}$를 골라 곱한 것을 모두 더한 $${k}\\times${wrap(a)}\\times${wrap(b)}^{${k - 1}}${t}=${co(lin1, t)}$이다.`,
          h
            ? `따라서 나머지는 $${b ** k}${more1(lin1, "t")}$이고, $t=${T.tex}$를 넣으면 $${ans.tex}$이다.`
            : `따라서 구하는 나머지는 $${ans.tex}$이다.`,
        ],
        wrong: powWrong(s).map(([w, why]): Wrong => [w.tex, why]),
      };
    },
    check([d3, p3, k, d]) {
      // (x-h)³이 (x-h)²의 배수이므로 f(x)의 나머지는 발문의 나머지를 (x-h)²으로 나눈 것이다.
      need(isNil(divide(E(d3), E(d))[1]));
      const [, rem] = divide(power(E(p3), Number(k)), E(d));
      need(degree(rem) === 1);
      return res(rem);
    },
  }),

  /* ── 심화상 · 단답형 (1) ──
   * 새로운 것: f(x)를 f(x)-kx로 나눈 나머지가 kx임을 보고 {f(x)}³의 나머지를 k³x³의 나머지로 바꾼 뒤, 그 나머지가
   * 상수가 되는 조건을 k에 대한 방정식으로 세워 경우를 나눈다(k=0은 조건에서 뺀다). 공개한 심화상 단답형은 두
   * 나머지를 갖는 차수가 가장 작은 다항식과 제곱을 대입한 식을 나누는 이차식이다. (검토 21 — 처음 판은 k=1로
   * 고정한 나눗셈 하나뿐이라 심화상에 못 미쳤다.) */
  spec<[number, number]>({
    key: "cube-over-shifted-self-is-constant",
    format: "단답형",
    difficulty: "심화상",
    title: "자신에서 kx를 뺀 식으로 나눈 나머지가 상수일 조건",
    ability: "reasoning",
    plan: "$f(x)$를 $f(x)-kx$로 나눈 나머지가 $kx$임을 써서 세제곱의 나머지를 $k^3x^3$의 나머지로 바꾸고, $x$의 계수가 0이 되는 $k$를 경우로 나누어 찾는다.",
    why: "나누는 식이 $f(x)$로 쓰여 있어도 그 나머지를 읽어 차수를 낮추고, 나머지가 상수라는 조건을 $k$에 대한 방정식으로 바꾸어 $k=0$인 경우를 가려야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, EQUATION],
    prompt:
      "이차식 $f(x)=@$에 대하여 다항식 $\\{f(x)\\}^3$을 $f(x)-kx$로 나누었을 때의 나머지가 상수가 되도록 하는 $0$이 아닌 상수 $k$의 값을 모두 구하시오.",
    args: [],
    more: {
      domain: "f(x)=x²+px+s²(p는 -4~4, s는 1~4)",
      when: "x를 -x로 바꾼 짝(p와 k의 부호가 함께 바뀜)은 같은 문항이다. |p|=s이면 한 근이 0이라 그 경우를 버려야 한다.",
      branch: "일차항의 계수가 양수 / 0 이하",
      load: "f의 계수의 절댓값 16 이하",
      each: () => spread(grid(span(-4, 4), span(1, 4)), "cube-over-shifted-self-is-constant") as [number, number][],
      count: 8,
      twin: (p, s) => least(`${p}|${s}`, `${-p}|${s}`),
    },
    make(p, s) {
      const q = s * s;
      const F = C(1, p, q);
      const ks = [p - s, p + s];
      const kept = ks.filter((k) => k !== 0);
      const kp = p ? `(k${sgn(-p)})` : "k";
      // p=0이면 괄호 없이 «x²-kx+9», «(k²-9)x»로 쓴다(검토 — «(-k)x», «{k²-9}»).
      const lin = p ? `(${p}-k)x` : "-kx";
      const coefK = p ? `\\{${kp}^2-${q}\\}` : `(k^2-${q})`;
      const answer = kept.map((k) => `$${k}$`).join(", ");
      return {
        branch: p > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 0 이하",
        slots: [F.tex],
        answer,
        steps: [
          `$f(x)-kx=x^2${lin.startsWith("-") ? lin : `+${lin}`}+${q}$는 이차식이고 $f(x)=\\{f(x)-kx\\}+kx$이므로, $\\{f(x)\\}^3$을 전개하면 $f(x)-kx$를 인수로 갖지 않는 항은 $k^3x^3$뿐이다. 따라서 구하는 나머지는 $k^3x^3$을 $f(x)-kx$로 나누었을 때의 나머지와 같다.`,
          `$x^2=\\{f(x)-kx\\}+${kp}x-${q}$이므로 $x^3=x\\cdot x^2$에서 $x^3$을 $f(x)-kx$로 나누었을 때의 나머지는 $${kp}x^2-${q}x$의 나머지, 곧 $${coefK}x-${q}${kp}$이다.`,
          `따라서 $\\{f(x)\\}^3$을 $f(x)-kx$로 나누었을 때의 나머지는 $k^3${coefK}x-${p ? `${q}k^3${kp}` : `${q}k^4`}$이고, 이것이 상수이려면 $k^3${coefK}=0$이어야 한다.`,
          p
            ? `$k\\ne0$이므로 $${kp}^2=${q}$이고, $k${sgn(-p)}=${s}$ 또는 $k${sgn(-p)}=${-s}$에서 $k=${p + s}$ 또는 $k=${p - s}$이다.${
                kept.length < 2 ? ` 이 가운데 $k=0$은 조건에 맞지 않으므로 $k=${kept[0]}$뿐이다.` : ""
              }`
            : `$k\\ne0$이므로 $k^2=${q}$이고, $k=${s}$ 또는 $k=${-s}$이다.`,
          `따라서 구하는 $k$의 값은 ${answer}이다.`,
        ],
      };
    },
    check([f]) {
      // 검산 쪽 도구로 k마다 실제로 나누어 나머지가 상수인 0이 아닌 k를 모은다.
      const fx = E(String(f));
      const ks = range(-12, 12).filter((k) => {
        if (!k) return false;
        const [, r] = divide(power(fx, 3), minus(fx, scale(X0, k)));
        return degree(r) <= 0;
      });
      need(ks.length >= 1);
      return res(ks.map((k) => `$${k}$`).join(", "));
    },
  }),

  /* ── 심화상 · 단답형 (2) ──
   * 새로운 것: 제곱의 나머지에서 거꾸로 처음 나머지를 되찾는다 — 계수에 대한 연립방정식이 합과 차의 제곱으로 풀려
   * 네 경우가 나오고, 그 모두에서 값을 견준다. 공개한 심화중 단답형(합과 곱으로 제곱의 합의 나머지)과 방향이
   * 반대이다. */
  spec<[number, number, number, number]>({
    key: "remainder-from-its-square",
    format: "단답형",
    difficulty: "심화상",
    title: "제곱의 나머지로 되찾는 나머지",
    ability: "problem_solving",
    plan: "나머지를 px+q로 놓아 제곱의 나머지를 계수로 나타내고, 합과 차의 제곱으로 연립방정식을 풀어 네 경우를 모두 견준다.",
    why: "제곱의 나머지로 처음 나머지가 하나로 정해지지 않음을 알고, 부호의 경우를 빠짐없이 나누어야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지를 $R(x)$라 할 때, $\\{f(x)\\}^2$을 같은 식으로 나누었을 때의 나머지가 $@$이다. 가능한 $R(@)$의 값 중 가장 큰 것을 구하시오.",
    args: [],
    more: {
      domain: "나누는 식 x²-c²(c는 1, 2), 한 나머지 ax+b(a는 절댓값 1~4, b는 1~8이고 c의 배수), 묻는 자리 t(절댓값 1~3, ±c가 아님)",
      when: "|b|=|a|c이면 경우가 겹쳐 뺀다.",
      branch: "나누는 식이 x²-1 / x²-4",
      load: "제곱의 나머지의 계수의 절댓값 80 이하",
      each: () =>
        spread(
          grid([1, 2], nonzero(4), nonzero(8), nonzero(3)).filter(
            ([c, , b, t]) => b % c === 0 && Math.abs(t) !== c,
          ),
          "remainder-from-its-square",
        ) as [number, number, number, number][],
      test(c, a, b) {
        if (Math.abs(b) === Math.abs(a) * c) return "경우가 겹침";
        const [U, V] = [2 * a * b, a * a * c * c + b * b];
        if (Math.abs(U) > 80 || V > 80) return "계수가 큼";
        return false;
      },
      // 상수배한 짝을 막으면 x²-4 갈래가 넷뿐이라 한 갈래 절반 이하를 지키는 수가 여덟이다.
      count: 8,
      // x를 -x로 바꾸면 x의 계수의 부호만 바뀐다. 묻는 자리 t는 열쇠에 넣지 않는다. 나머지 ax+b를 상수배한 것
      // (제곱의 나머지가 제곱수배)과 같은 문항의 다른 해 (b/c, ac)를 고른 것도 같은 계산이다(검토 18 — 385/387 ·
      // 386/390). 계수를 최대공약수로 나누어 견준다.
      twin: (c, a, b) => {
        const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
        const key = (p: number, q: number) => {
          const d = g(Math.abs(p), Math.abs(q));
          return `${c}|${Math.abs(p / d)}|${Math.abs(q / d)}`;
        };
        return least(key(a, b), key(b / c, a * c));
      },
    },
    make(c, a, b, t) {
      const D = `x^2-${c * c}`;
      const [U, V] = [2 * a * b, a * a * c * c + b * b];
      const [m, nn] = [Math.abs(a * c + b), Math.abs(a * c - b)];
      const sols: [number, number][] = [
        [a, b],
        [b / c, a * c],
        [-a, -b],
        [-b / c, -a * c],
      ];
      const vals = sols.map(([p, q]) => p * t + q);
      const best = Math.max(...vals);
      const cp = co(c, "p");
      const c2 = c === 1 ? "" : `${c * c}`;
      return {
        branch: c === 1 ? "나누는 식이 x²-1" : "나누는 식이 x²-4",
        slots: [D, C(U, V).tex, t],
        answer: `$${best}$`,
        steps: [
          `$R(x)=px+q$로 놓으면 $f(x)=(${D})Q(x)+px+q$이고, $\\{f(x)\\}^2$을 $${D}$로 나누었을 때의 나머지는 $(px+q)^2$을 나누었을 때의 나머지와 같다.`,
          `$(px+q)^2=p^2(${D})+2pqx+${c2}p^2+q^2$이므로 $2pq=${U}$, $${c2}p^2+q^2=${V}$이다.`,
          `두 식에서 $(${cp}+q)^2=${V}${sgn(c * U)}=${m * m}$, $(${cp}-q)^2=${V}${sgn(-c * U)}=${nn * nn}$이므로 $${cp}+q=${m}$ 또는 $${cp}+q=${-m}$이고, $${cp}-q=${nn}$ 또는 $${cp}-q=${-nn}$이다.`,
          `네 경우를 풀면 $(p, q)$는 ${sols.map(([p, q]) => `$(${p}, ${q})$`).join(", ")}이다.`,
          `이때 $R(${t})$의 값은 차례로 ${vals.map((v) => `$${v}$`).join(", ")}이므로 가장 큰 것은 $${best}$이다.`,
        ],
      };
    },
    check([d, uv, t]) {
      const c = squareRoot(-int(coef(E(String(d)), "x", 0)));
      const [U, V] = [int(coef(E(String(uv)), "x", 1)), int(coef(E(String(uv)), "x", 0))];
      need(c !== undefined && c > 0);
      const [m, nn] = [squareRoot(V + c! * U), squareRoot(V - c! * U)];
      need(m !== undefined && nn !== undefined && m > 0 && nn > 0);
      const vals: number[] = [];
      for (const s1 of [1, -1])
        for (const s2 of [1, -1]) {
          const p = (s1 * m! + s2 * nn!) / (2 * c!);
          const q = (s1 * m! - s2 * nn!) / 2;
          need(isInt(p) && isInt(q));
          const [, r] = divide(power(E(lin(p, q)), 2), E(String(d)));
          need(same(r, E(String(uv))));
          vals.push(p * Number(t) + q);
        }
      return res(Math.max(...vals));
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 두 나눗셈의 몫이 같다는 조건에서 차수를 견주어 몫이 상수임을 끌어낸 뒤 계수를 비교한다.
   * 마지막 검토 6 — 조건 해석이 «몫이 상수» 하나뿐이라 심화상에서 심화중으로 옮겼다. 공개한 심화중 서술형은 두
   * 이차식으로 나눈 나머지가 같은 사차식과 어떤 일차식의 제곱으로 나누어떨어지는 삼차식이다. */
  spec<[number, number, number, number, number, number, number]>({
    key: "same-quotient-for-two-divisors",
    format: "서술형",
    difficulty: "심화중",
    title: "두 이차식으로 나눈 몫이 같은 다항식",
    ability: "reasoning",
    plan: "두 나눗셈의 식을 빼어 몫에 일차식을 곱한 것이 일차 이하임을 보이고, 몫을 상수로 놓아 두 계수를 비교한다.",
    why: "몫을 모르는 채로 차수만으로 몫의 꼴을 정하고, 몫과 모르는 나머지를 한꺼번에 정해야 한다.",
    concepts: [1, 2],
    pre: [EXPAND, EQUATION],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫과 $@$로 나누었을 때의 몫이 서로 같고, 그때의 나머지가 차례로 $@$, $@x+k$이다. 상수 $k$의 값과 $f(x)$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 나누는 식 x²+p₁x+q₁, x²+p₂x+q₂(p는 -3~3이고 서로 다름, q는 절댓값 1~3이고 서로 다름), 첫 나머지 αx+β(α는 1~3, β는 1~4), 몫 s(1~3)",
      when: "둘째 나머지의 x의 계수나 k가 0이면 뺀다. f(x)에 빠진 항이 있으면 뺀다.",
      branch: "몫이 양수 / 음수",
      load: "f(x)의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(-3, 3), nonzero(3), span(-3, 3), nonzero(3), nonzero(3), nonzero(4), nonzero(3)).filter(
            ([p1, q1, p2, q2]) => p1 !== p2 && q1 !== q2,
          ),
          "same-quotient-for-two-divisors",
        ) as [number, number, number, number, number, number, number][],
      test(p1, q1, p2, q2, al, be, s) {
        const ga = al + s * (p1 - p2);
        const k = be + s * (q1 - q2);
        if (!ga || !k) return "둘째 나머지의 항이 빠짐";
        const F = C(1, p1, q1).times(s).plus(C(al, be));
        if ([1, 0].some((e) => F.at("x", e).zero)) return "f의 항이 빠짐";
        if ([2, 1, 0].some((e) => Math.abs(F.at("x", e).n) > 30)) return "계수가 큼";
        return false;
      },
      count: 10,
      // 두 나누는 식이 같으면 첫 나머지와 몫만 다른 같은 계산이다.
      twin: (p1, q1, p2, q2) => `${p1}|${q1}|${p2}|${q2}`,
      audit(p1, q1, p2, q2, al, be, s) {
        // 오류: 몫이 0인 경우만 보면 f(x)는 첫 나머지 그 자체가 되어 답과 다르다.
        const F = C(1, p1, q1).times(s).plus(C(al, be));
        if (F.eq(C(al, be))) return "몫이 0인 경우와 답이 같음";
        // 대안: 구한 f(x)를 둘째 식으로 실제로 나누어 몫과 나머지를 견준다.
        const [qq, r] = F.div(C(1, p2, q2));
        return (
          (!qq.eq(s) || !r.eq(C(al + s * (p1 - p2), be + s * (q1 - q2)))) && "둘째 나눗셈이 다름"
        );
      },
    },
    make(p1, q1, p2, q2, al, be, s) {
      const D1 = C(1, p1, q1);
      const D2 = C(1, p2, q2);
      const R1 = C(al, be);
      const ga = al + s * (p1 - p2);
      const k = be + s * (q1 - q2);
      const F = D1.times(s).plus(R1);
      const Dd = D1.minus(D2);
      const right = `${co(ga - al, "x")}+k${sgn(-be)}`;
      return {
        branch: s > 0 ? "몫이 양수" : "몫이 음수",
        slots: [D1.tex, D2.tex, R1.tex, lead(ga)],
        answer: `$k=${k}$, $f(x)=${F.tex}$`,
        steps: [
          `두 몫을 $Q(x)$라 하면 $f(x)=(${D1.tex})Q(x)${tail(R1)}=(${D2.tex})Q(x)${more1(ga, "x")}+k$이다.`,
          [
            `두 식을 변끼리 빼면 $(${Dd.tex})Q(x)=${right}$이다.`,
            `두 나눗셈의 식을 세웠으나 서로 빼지 않았다.`,
            `두 식에서 $f(x)$를 지우고 $Q(x)$가 든 항을 한쪽으로 모아도 된다.`,
            `두 나머지가 같아야 한다고 보았다.`,
          ],
          [
            `우변의 차수는 $1$ 이하이다. $${Dd.tex}$는 일차식이므로 $Q(x)$의 차수가 $1$ 이상이면 좌변의 차수가 $2$ 이상이 되어, $Q(x)$는 상수이다.`,
            `양변의 차수를 견주었으나 $Q(x)$가 상수임을 끌어내지 못하였다.`,
            `$Q(x)$의 최고차항을 양변에서 견주어 그 차수가 $0$임을 보여도 된다.`,
            `$Q(x)$를 일차식으로 놓았다.`,
          ],
          // 기준 3: Q(x)=s로 놓고 계수를 비교하여 s, k를 구한다(0인 경우를 따로 버리는 것은 요구하지 않는다 — 검토 12).
          [
            `$Q(x)=s$로 놓으면 $(${Dd.tex})s=${right}$이다. 양변의 계수를 비교하면 $${co(p1 - p2, "s")}=${ga - al}$, $${co(q1 - q2, "s")}=k${sgn(-be)}$이므로 $s=${s}$, $k=${k}$이다.`,
            `$Q(x)=s$로 놓았으나 계수를 비교하여 $s$, $k$를 모두 구하지는 못하였다.`,
            `$x$의 계수에서 $s$를 먼저 구하고 상수항에서 $k$를 구해도 된다.`,
            `상수항을 비교할 때 첫 나머지의 상수항 $${be}$${eulOf(be)} 빠뜨려 $k=${s * (q1 - q2)}$로 구하였다.`,
          ],
          `따라서 두 몫은 모두 상수 $${s}$이다.`,
          `따라서 $k=${k}$이고 $f(x)=${head(s, `(${D1.tex})`)}${tail(R1)}=${F.tex}$이다.`,
        ],
      };
    },
    check([d1, d2, r1, gs]) {
      const Q = E("ux+w");
      const one = plus(times(E(d1), Q), E(r1));
      const two = plus(times(E(d2), Q), E(`${gs}x+k`));
      const [u, w, k] = ints(identity(minus(one, two)), ["u", "w", "k"]);
      need(u === 0 && w !== 0);
      const f = put(put(one, "u", 0), "w", w);
      const second = E(`${gs}x+k`);
      return res(
        `$k=${k}$, $f(x)=${showOf(f)}$`,
        [minus(second, E(r1))],
        [minus(E(d1), E(d2))],
        [eq("s", w), eq("k", k)],
      );
    },
  }),
];
