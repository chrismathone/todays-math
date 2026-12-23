/**
 * HC10105 다항식의 나눗셈(1) — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 칸마다 둔다. `args`는 비우고 `more`로 조건을 고른다. HC10104
 * 검토의 기준을 처음부터 따른다: 오답 설명은 그 보기의 값을 실제로 계산한 잘못이고, 채점의 오류는 정답에 이르지
 * 않으며 대안은 정답에 이른다. 차시 전체 «같은 수» 열쇠(`same.ts`의 `division`)로 공개한 문항 · 늘린 문항과 같은
 * 나눗셈을 다시 쓰지 않는다. 조립제법(HC10106) · 나머지정리(HC10108)는 쓰지 않는다 — 나누어떨어지는 부분을 떼어
 * 내고 남은 식을 다시 나누는 길로만 푼다.
 *
 * 검산(check)은 풀이와 다른 길로 값을 다시 구한다: 미지수는 정수를 모두 넣어 보고, 두 문자의 식은 y=1로 놓은
 * 한 문자 나눗셈에서 되찾고, 정수의 나눗셈은 수로 직접 나눈다.
 */
import {
  E,
  coef,
  degree,
  divide,
  eq,
  int,
  isNil,
  n,
  need,
  only,
  plus,
  put,
  range,
  res,
  scale,
  show,
  times,
  type Sum,
} from "../check";
import { signSafe, seat } from "../more";
import { P, p, sgn } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { tail } from "./kit";
import { division } from "./same";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const MINUS = "m2-01-07-c3";
const FACTOR = "m3-03-01-c5";
const EQUATION = "m2-02-01-c3";
const X = P.v("x");
const Y = P.v("y");
const ORDINAL = ["첫째", "둘째", "셋째", "넷째"];

/** 최고차항부터 맞추어 빼 나가는 과정을 문장으로 쓴다(`p05.ts`의 것과 같은 글). */
function trail(A: P, B: P): string {
  const lead = B.at("x", B.deg()).n;
  const parts: string[] = [];
  let rest = A;
  while (!rest.zero && rest.deg() >= B.deg()) {
    const e = rest.deg();
    const t = X.pow(e - B.deg()).times(rest.at("x", e)).over(lead);
    rest = rest.minus(t.times(B));
    const taken = t.eq(1) ? B.tex : `${t.eq(-1) ? "-" : t.tex}(${B.tex})`;
    parts.push(`${parts.length ? "여기에서" : `$${A.tex}$에서`} $${taken}$를 빼면 $${rest.tex}$`);
  }
  return `${parts.join("이 남고, ")}이 남는다.`;
}
/**
 * 긴 나눗셈을 하되 `step`째 뺄셈(0부터)에서 x^e의 항만 빼지 않고 더한다. 그 뒤는 바르게 나눈다.
 * [몫, 나머지, 더한 항]. 그 뺄셈에 x^e의 항이 없거나 최고차항이면 undefined.
 */
function slip(A: P, B: P, step: number, e: number): [P, P, P] | undefined {
  const d = B.deg();
  const lead = B.at("x", d).n;
  let rest = A;
  let quo = P.num(0);
  let term: P | undefined;
  for (let i = 0; !rest.zero && rest.deg() >= d && i < 8; i++) {
    const top = rest.deg();
    const t = X.pow(top - d).times(rest.at("x", top)).over(lead);
    const tb = t.times(B);
    let next = rest.minus(tb);
    if (i === step) {
      const c = tb.at("x", e);
      if (c.zero || e >= top) return undefined;
      term = X.pow(e).times(c);
      next = next.plus(term.times(2));
    }
    quo = quo.plus(t);
    rest = next;
  }
  return term ? [quo, rest, term] : undefined;
}
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))));
};
/** 계수의 절댓값이 모두 lim 이하(두 문자의 동차식은 y=1로 놓아 본다 — 항이 겹치지 않는다) */
const small = (f: P, lim: number) => {
  const g = f.put("y", 1);
  return span(0, g.deg()).every((e) => Math.abs(g.at("x", e).frac.n) <= lim);
};
/** 상수인 식의 값(0인 식도) */
const value = (s: Sum) => (isNil(s) ? 0 : int(s));
/** y=1로 놓은 한 문자 식에서 되찾은 두 문자의 동차식의 글(검산용) */
const homogeneous = (f: Sum, deg: number): string =>
  range(0, deg)
    .map((e) => `(${value(coef(f, "x", e))})x^${e}y^${deg - e}`)
    .join("+");
const times2 = (a: string, b: string) => `(${a})(${b})`;
/** 정답과 그 부호를 바꾼 값만 짝인 오답을 걷은 뒤(`signSafe`) 남는 오답의 수 */
const kept = (answer: number, wrong: Wrong[]) =>
  signSafe({ branch: "", slots: [], answer: `$${answer}$`, steps: [], wrong }, 0).wrong?.length ?? 0;
/** 괄호 앞에 붙는 계수(1은 쓰지 않고 -1은 부호만) */
const lead = (k: number) => (k === 1 ? "" : k === -1 ? "-" : String(k));
/** x를 -x로 바꾼 조건과 같은 열쇠 */
const either = (a: readonly number[], b: readonly number[]) => [a, b].map((w) => w.join(",")).sort()[0];

/* ── 기본 ─────────────────────────────────────────────────────────────── */

/** 두 문자 식을 일차식 x+my로 나눈 몫의 오답: 한 항의 부호 실수 · 나누는 식을 잘못 읽음 · 일찍 멈춤 */
function letterWrongs(m: number, a: number, b: number, r: number): { A: P; B: P; Q: P; wrong: Wrong[] } {
  const B = X.plus(Y.times(m));
  const Q = X.pow(2).plus(X.times(Y).times(a)).plus(Y.pow(2).times(b));
  const A = B.times(Q).plus(Y.pow(3).times(r));
  const list: Wrong[] = [];
  for (const step of [0, 1])
    for (const e of [2, 1, 0]) {
      const got = slip(A, B, step, e);
      if (got) list.push([got[0].tex, `${ORDINAL[step]} 뺄셈에서 $${got[2].tex}$를 빼지 않고 더했다.`]);
    }
  const misread = X.minus(Y.times(m));
  list.push([A.div(misread)[0].tex, `나누는 식을 $${misread.tex}$로 잘못 읽어 나누었다.`]);
  list.push([
    Q.minus(Y.pow(2).times(b)).tex,
    "남은 식이 $x$에 대한 일차식인데 나눗셈을 멈추어 몫의 마지막 항을 빠뜨렸다.",
  ]);
  return { A, B, Q, wrong: distinct(Q.tex, list) };
}

const twoLetterQuotient = spec({
  key: "two-letter-quotient",
  format: "객관식",
  difficulty: "기본",
  title: "x에 대한 다항식으로 보고 나눈 몫",
  ability: "calculation",
  plan: "y는 상수처럼 보고 x에 대한 내림차순으로 최고차항부터 맞추어 뺀다.",
  why: "문자가 둘이어도 기준 문자를 정하면 한 문자의 나눗셈과 같은 과정이다.",
  concepts: [1, 3],
  pre: [EXPAND, MINUS],
  prompt: "$@$를 $x$에 대한 다항식으로 보고 $@$로 나누었을 때의 몫은?",
  args: [],
  more: {
    domain: "나누는 식 x+my(m은 ±1~3), 몫 x²+axy+by²(a는 ±1~3, b는 ±1~4), 나머지 ry³(r은 ±1~6)",
    when: "나머지는 x를 포함하지 않는다. 실제 잘못으로 센 오답이 넷 이상이어야 한다.",
    // 몫에 xy의 항이 없으면(a=0) 뺄셈의 자리가 둘뿐이라 실제 잘못으로 센 오답이 모자라 a는 0이 아니다.
    branch: "나누는 식이 x+my 꼴(m>0) / x-my 꼴",
    load: "나누어지는 식의 계수의 절댓값 20 이하",
    each: () =>
      spread(grid([1, -1, 2, -2, 3, -3], nonzero(3), nonzero(4), nonzero(6)), "two-letter-quotient"),
    test: (m, a, b, r) => {
      const { A, wrong } = letterWrongs(m, a, b, r);
      return (wrong.length < 4 && "오답이 모자람") || (!small(A, 20) && "계수가 큼");
    },
    // y를 -y로 바꾸면 (m, a, b, r)이 (-m, -a, b, -r)이 된다.
    twin: (m, a, b, r) => either([m, a, b, r], [-m, -a, b, -r]),
    same: (m, a, b, r) => [`xy:${either([m, a, b, r], [-m, -a, b, -r])}`],
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(m: number, a: number, b: number, r: number) {
    const { A, B, Q, wrong } = letterWrongs(m, a, b, r);
    const R = Y.pow(3).times(r);
    return {
      branch: m > 0 ? "나누는 식이 x+my 꼴" : "나누는 식이 x-my 꼴",
      slots: [A.tex, B.tex],
      answer: `$${Q.tex}$`,
      steps: [
        `$y$는 상수처럼 보고 $x$에 대한 내림차순으로 정리하여 나눈다.`,
        trail(A, B),
        `남은 $${R.tex}$는 $x$를 포함하지 않아 $x$에 대한 차수가 나누는 식의 차수 $1$보다 낮으므로 나눗셈이 끝난다. 따라서 몫은 $${Q.tex}$이다.`,
      ],
      wrong,
    };
  },
  check([A, B]) {
    const [q, r] = divide(put(E(A), "y", 1), put(E(B), "y", 1));
    need(degree(q) === 2 && degree(r) <= 0);
    return res(E(homogeneous(q, 2)), E(`(${value(r)})y^3`));
  },
});

/** 몫의 상수항이 문자인 나눗셈: x의 계수를 먼저 견주어 c를 정한다. */
function blankValues(p0: number, q: number, c: number, u: number, v: number) {
  const k = q + p0 * c + u;
  const a = p0 + c;
  const b = q * c + v;
  const list: Wrong[] = [];
  const c1 = (k - q) / p0;
  if (Number.isInteger(c1))
    list.push([p0 + c1 + (q * c1 + v) + c1, "남은 식의 $x$의 계수를 나머지의 $x$의 계수와 견주지 않고 $0$으로 놓았다."]);
  list.push([a + b - c, "몫의 상수항과 $c$를 견줄 때 부호를 바꾸어 $c$의 부호가 반대가 되었다."]);
  list.push([a + q * c + c, "남은 식의 상수항을 나머지의 상수항과 견주지 않고 $0$으로 놓았다."]);
  list.push([a + b, "$a+b$의 값만 구하고 $c$를 더하지 않았다."]);
  list.push([1 + a + k + b, "$a+b+c$ 대신 나누어지는 식의 계수의 합을 구했다."]);
  return { k, a, b, answer: a + b + c, wrong: distinct(String(a + b + c), list) };
}

const blankCoefficients = spec({
  key: "blank-coefficients",
  format: "객관식",
  difficulty: "기본",
  title: "몫과 나머지가 주어진 나눗셈의 빈 계수",
  ability: "understanding",
  plan: "직접 나누어 몫과 나머지를 a, b로 나타내고, 주어진 몫 · 나머지와 견준다.",
  why: "직접 나눈 결과를 주어진 몫 · 나머지와 견주는 한 번의 과정이다.",
  concepts: [2],
  pre: [EXPAND, EQUATION],
  prompt:
    "$x^3+ax^2@+b$를 $@$로 나누었을 때의 몫이 $x+c$이고 나머지가 $@$이다. 세 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값은?",
  args: [],
  more: {
    domain: "나누는 식 x²+px+q(p는 ±1~3, q는 ±1~5), 몫 x+c(c는 ±1~4), 나머지 ux+v(u는 ±1~3, v는 ±1~6)",
    when: "발문의 x의 계수가 0이 아니다. 실제 잘못으로 센 오답이 넷 이상이어야 한다.",
    branch: "몫의 상수항이 양수 / 음수",
    load: "a, b의 절댓값 25 이하",
    each: () => spread(grid(nonzero(3), nonzero(5), nonzero(4), nonzero(3), nonzero(6)), "blank-coefficients"),
    test: (p0, q, c, u, v) => {
      const { k, a, b, wrong } = blankValues(p0, q, c, u, v);
      return (
        (k === 0 && "x의 항이 없음") ||
        (kept(a + b + c, wrong) < 4 && "오답이 모자람") ||
        ((Math.abs(a) > 25 || Math.abs(b) > 25) && "값이 큼")
      );
    },
    same: (p0, q, c, u, v) => [division(P.coef([1, p0, q]), X.plus(c), P.coef([u, v]))],
    count: 4,
  },
  make(p0: number, q: number, c: number, u: number, v: number) {
    const B = P.coef([1, p0, q]);
    const R = P.coef([u, v]);
    const { k, a, b, answer, wrong } = blankValues(p0, q, c, u, v);
    const term = X.times(k).tex;
    // 직접 나눈다(HC10105 0c11f377d 검토: 관계식의 우변을 미지수 c를 둔 채 전개해 견주는 것은 뒤 차시의 미정계수법).
    const A1 = P.v("a").minus(p0);
    const L = P.num(k - q).minus(A1.times(p0));
    const C0 = P.v("b").minus(A1.times(q));
    const mid = k - q === 0 ? "" : tail(X.times(k - q));
    return signSafe(
      {
        branch: c > 0 ? "몫의 상수항이 양수" : "몫의 상수항이 음수",
        slots: [k > 0 ? `+${term}` : term, B.tex, R.tex],
        answer: `$${answer}$`,
        steps: [
          `$x^3+ax^2${k > 0 ? "+" : ""}${term}+b$에서 $x(${B.tex})$를 빼면 $(${A1.tex})x^2${mid}+b$가 남고, 여기에서 $(${A1.tex})(${B.tex})$를 빼면 $(${L.tex})x${tail(C0)}$가 남는다.`,
          `남은 식은 일차 이하의 식이므로 나눗셈이 끝나고, 몫은 $x+${A1.tex}$, 나머지는 $(${L.tex})x${tail(C0)}$이다.`,
          `주어진 나머지 $${R.tex}$와 $x$의 계수를 견주면 $${L.tex}=${u}$이므로 $a=${a}$이다.`,
          `몫을 견주면 $c=${A1.tex}$이므로 $c=${c}$이고, 상수항을 견주면 $${C0.tex}=${v}$이므로 $b=${b}$이다. 따라서 $a+b+c=${answer}$이다.`,
        ],
        wrong,
      },
      seat([p0, q, c, u, v]),
    );
  },
  check([term, B, R]) {
    const k = value(coef(E(`0${term}`), "x", 1));
    const A = (t: number) => plus(times(E(B), E(`x+(${t})`)), E(R));
    const c = only(range(-30, 30).filter((t) => value(coef(A(t), "x", 1)) === k));
    return res(value(coef(A(c), "x", 2)) + value(coef(A(c), "x", 0)) + c, eq("c", c));
  },
});

/** 다항식의 나눗셈으로 네 자리 수를 두 자리 수로 나눈다(x=10). */
const integerDivision = spec({
  key: "integer-division-by-polynomial",
  format: "단답형",
  difficulty: "기본",
  title: "다항식의 나눗셈으로 구하는 정수의 몫",
  ability: "understanding",
  plan: "다항식을 나누어 관계식을 얻고 x=10을 넣은 뒤, 나머지가 나누는 수보다 작은지 확인한다.",
  why: "관계식에 수를 넣으면 정수의 나눗셈이 되는 것을 한 번 이용한다.",
  concepts: [1, 2],
  pre: [VALUE, MINUS],
  prompt: "다항식 $@$를 $@$로 나누었을 때의 몫과 나머지를 이용하여 $@$를 $@$로 나누었을 때의 몫을 구하시오.",
  args: [],
  more: {
    domain: "나누어지는 식의 계수는 각 자리의 숫자(최고차항 1~9, 나머지 1~9), 나누는 식 x+s(s는 1, 2, 3, -1, -2)",
    when: "x=10일 때 나머지가 0 이상이고 나누는 수보다 작아야 다항식의 몫이 정수의 몫이 된다.",
    branch: "나누는 식이 x+k / x-k",
    load: "네 자리 수",
    each: () =>
      spread(grid(span(1, 9), span(1, 9), span(1, 9), span(0, 9), [1, 2, 3, -1, -2]), "integer-division-by-polynomial"),
    test: (d3, d2, d1, d0, s) => {
      const r = d3 * (-s) ** 3 + d2 * s * s - d1 * s + d0;
      return !(r >= 0 && r < 10 + s) && "나머지가 범위 밖";
    },
    twin: (d3, d2, d1, d0, s) => `${d3}${d2}${d1}${d0}|${s}`,
    same: (d3, d2, d1, d0, s) => {
      const [Q, R] = P.coef([d3, d2, d1, d0]).div(X.plus(s));
      return [division(X.plus(s), Q, R)];
    },
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(d3: number, d2: number, d1: number, d0: number, s: number) {
    const A = P.coef([d3, d2, d1, d0]);
    const B = X.plus(s);
    const [Q, R] = A.div(B);
    const N = 1000 * d3 + 100 * d2 + 10 * d1 + d0;
    const d = 10 + s;
    const q10 = Q.put("x", 10).n;
    const r = R.zero ? 0 : R.n;
    return {
      branch: s > 0 ? "나누는 식이 x+k" : "나누는 식이 x-k",
      slots: [A.tex, B.tex, N, d],
      answer: `$${q10}$`,
      steps: [
        trail(A, B),
        `따라서 몫은 $${Q.tex}$, 나머지는 $${r}$이고 $${A.tex}=(${B.tex})(${Q.tex})${r ? tail(R) : ""}$이다.`,
        `$x=10$을 넣으면 $${N}=${d}\\times ${q10}${r ? `+${r}` : ""}$이고, $0\\le ${r}<${d}$이므로 이것이 $${N}$을 $${d}$로 나눈 정수의 나눗셈이다. 따라서 구하는 몫은 $${q10}$이다.`,
      ],
    };
  },
  check([A, B, N, d]) {
    need(value(put(E(A), "x", 10)) === int(N) && value(put(E(B), "x", 10)) === int(d));
    const [q] = divide(E(A), E(B));
    return res(Math.floor(int(N) / int(d)), q);
  },
});

/** 같은 식으로 나눈 두 결과를 일차결합한다. */
const combination = spec({
  key: "combination-of-two-divisions",
  format: "단답형",
  difficulty: "기본",
  title: "같은 식으로 나눈 두 다항식을 결합한 식의 몫과 나머지",
  ability: "understanding",
  plan: "두 관계식에 수를 곱해 더하고, 나누는 식으로 묶어 몫과 나머지를 읽는다.",
  why: "관계식을 더한 뒤 나머지의 차수를 확인하는 한 번의 과정이다.",
  concepts: [2, 3],
  pre: [EXPAND],
  prompt:
    "두 다항식 $f(x)$, $g(x)$를 $@$로 나누었을 때의 몫이 각각 $@$, $@$이고 나머지가 각각 $@$, $@$이다. $@$를 $@$로 나누었을 때의 몫과 나머지를 차례로 구하시오.",
  args: [],
  more: {
    domain: "나누는 식 x²+bx+c, 몫은 x+c(c는 ±1~5), 나머지는 ux+v, 곱하는 수의 짝 여섯",
    when: "결합한 몫과 나머지가 0이 아니고 나머지는 일차식이다(다시 나누지 않는다).",
    branch: "두 수의 부호가 같음 / 다름",
    load: "결합한 식의 계수의 절댓값 20 이하",
    each: () =>
      spread(
        grid(
          ["x^2+x-2", "x^2-3x+1", "x^2+2x+3", "x^2-x-4", "x^2+3", "x^2-2x-1"],
          nonzero(4),
          nonzero(4),
          ["x+3", "2x-1", "-x+4", "3x+2", "x-5", "-2x-3", "x+1", "2x+5"],
          ["x-2", "-x+3", "2x+1", "x+4", "-3x+1", "x-1", "3x-2", "-x-5"],
          [0, 1, 2, 3, 4, 5],
        ),
        "combination-of-two-divisions",
      ),
    test: (_b, c1, c2, r1, r2, w) => {
      const [s, t] = PAIRS[w];
      const R = p(r1).times(s).plus(p(r2).times(t));
      const Q = X.plus(c1).times(s).plus(X.plus(c2).times(t));
      return (
        (c1 === c2 && "같은 몫") ||
        ((R.zero || Q.zero || R.deg() < 1 || Q.deg() < 1) && "차수가 낮아짐") ||
        (Q.at("x", 0).zero && "몫이 단항식")
      );
    },
    same: (b, c1, c2, r1, r2) => [`cb:${b}|${[`${c1},${r1}`, `${c2},${r2}`].sort().join("|")}`],
    count: 4,
  },
  make(b: string, c1: number, c2: number, r1: string, r2: string, w: number) {
    const [s, t] = PAIRS[w];
    const [Q1, Q2] = [X.plus(c1), X.plus(c2)];
    const [R1, R2] = [p(r1), p(r2)];
    const Q = Q1.times(s).plus(Q2.times(t));
    const R = R1.times(s).plus(R2.times(t));
    const name = `${s === 1 ? "" : s}f(x)${t > 0 ? "+" : "-"}${Math.abs(t) === 1 ? "" : Math.abs(t)}g(x)`;
    const part = (k: number, f: string, first: boolean) =>
      `${k < 0 ? "-" : first ? "" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}(${f})`;
    return {
      branch: s * t > 0 ? "두 수의 부호가 같음" : "두 수의 부호가 다름",
      slots: [b, Q1.tex, Q2.tex, r1, r2, name, b],
      answer: `$${Q.tex}$, $${R.tex}$`,
      steps: [
        `$f(x)=(${b})(${Q1.tex})${tail(R1)}$, $g(x)=(${b})(${Q2.tex})${tail(R2)}$이다.`,
        `$${name}=(${b})\\{${part(s, Q1.tex, true)}${part(t, Q2.tex, false)}\\}${part(s, r1, false)}${part(t, r2, false)}=(${b})(${Q.tex})${tail(R)}$이다.`,
        `$${R.tex}$는 일차식으로 나누는 식보다 차수가 낮으므로 나머지가 될 수 있다. 따라서 몫은 $${Q.tex}$, 나머지는 $${R.tex}$이다.`,
      ],
    };
  },
  check([B, Q1, Q2, R1, R2, name, again]) {
    const m = /^(-?\d*)f\(x\)([+-]\d*)g\(x\)$/.exec(name);
    need(m !== null && again === B);
    const k = (t: string) => (t === "" || t === "+" ? 1 : t === "-" ? -1 : Number(t));
    const f = plus(times(E(B), E(Q1)), E(R1));
    const g = plus(times(E(B), E(Q2)), E(R2));
    const [q, r] = divide(plus(scale(f, k(m![1])), scale(g, k(m![2]))), E(B));
    return res(`${show(q)}, ${show(r)}`, r);
  },
});
/** 두 관계식에 곱하는 수의 짝 */
const PAIRS = [
  [2, 1],
  [3, 1],
  [2, -1],
  [1, -2],
  [3, -2],
  [2, 3],
] as const;

/** 두 문자의 식을 x에 대한 이차식으로 나눈다. */
const letterByQuadratic = spec({
  key: "two-letter-quadratic-divisor",
  format: "서술형",
  difficulty: "기본",
  title: "x에 대한 이차식으로 나눈 두 문자 식의 몫과 나머지",
  ability: "calculation",
  plan: "y를 상수처럼 보고 x에 대한 내림차순으로 나눈 뒤, 남은 식의 x에 대한 차수로 나눗셈이 끝났는지 판단한다.",
  why: "기준 문자를 정하고 차수를 그 문자로 세는 것이 한 문자 나눗셈과 다르다.",
  concepts: [1, 3],
  pre: [EXPAND, MINUS],
  prompt: "$@$를 $x$에 대한 다항식으로 보고 $@$로 나누었을 때의 몫과 나머지를 차례로 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "나누는 식 x²+mxy+ny²(m은 ±1, ±2, n은 ±1~3), 몫 x+ay(a는 ±1~3), 나머지 uxy²+vy³(u는 ±1~4, v는 ±1~5)",
    when: "나머지는 x에 대한 일차식이다(u는 0이 아님).",
    // 나누는 식에 xy의 항이 없으면(m=0) 둘째 뺄셈에 부호 실수의 자리가 없어 m은 0이 아니다.
    branch: "나누는 식의 y²의 계수가 양수 / 음수",
    load: "나누어지는 식의 계수의 절댓값 20 이하",
    each: () => spread(grid(nonzero(2), nonzero(3), nonzero(3), nonzero(4), nonzero(5)), "two-letter-quadratic-divisor"),
    test: (m, nn, a, u, v) => {
      const B = X.pow(2).plus(X.times(Y).times(m)).plus(Y.pow(2).times(nn));
      const A = B.times(X.plus(Y.times(a))).plus(X.times(Y.pow(2)).times(u)).plus(Y.pow(3).times(v));
      return (!small(A, 20) && "계수가 큼") || (!slip(A, B, 1, 1) && "부호 실수의 자리가 없음");
    },
    twin: (m, nn, a, u, v) => either([m, nn, a, u, v], [-m, nn, -a, u, -v]),
    same: (m, nn, a, u, v) => [`xq:${either([m, nn, a, u, v], [-m, nn, -a, u, -v])}`],
    count: 4,
  },
  make(m: number, nn: number, a: number, u: number, v: number) {
    const B = X.pow(2).plus(X.times(Y).times(m)).plus(Y.pow(2).times(nn));
    const Q = X.plus(Y.times(a));
    const R = X.times(Y.pow(2)).times(u).plus(Y.pow(3).times(v));
    const A = B.times(Q).plus(R);
    // 기준은 나눗셈의 세 단계(첫째 뺄셈 · 둘째 뺄셈 · 끝난 까닭)이다. 발문이 묻지 않은 검산에는 점수를 두지 않는다
    // (HC10105 0c11f377d 검토: 바르게 풀고도 7점 중 5점).
    const rest = A.minus(X.times(B));
    const second = Y.times(a);
    const wrongFirst = slip(A, B, 0, 1);
    const wrongLast = slip(A, B, 1, 1);
    return {
      branch: nn > 0 ? "나누는 식의 y²의 계수가 양수" : "나누는 식의 y²의 계수가 음수",
      slots: [A.tex, B.tex],
      answer: `$${Q.tex}$, $${R.tex}$`,
      steps: [
        `$y$는 상수처럼 보고 $x$에 대한 내림차순으로 정리하여 나눈다.`,
        [
          `$${A.tex}$에서 $x(${B.tex})$를 빼면 $${rest.tex}$가 남는다.`,
          `몫의 첫 항 $x$는 바르게 정했으나 뺀 결과의 한 항이 틀렸다.`,
          `$x$에 대한 내림차순의 세로셈으로 써도 된다.`,
          `첫째 뺄셈에서 $${wrongFirst ? wrongFirst[2].tex : "xy^2"}$를 빼지 않고 더하였다.`,
        ],
        [
          `여기에서 $${second.tex}(${B.tex})$를 빼면 $${R.tex}$가 남는다.`,
          `몫의 둘째 항 $${second.tex}$는 바르게 정했으나 뺀 결과의 한 항이 틀렸다.`,
          `남은 식의 최고차항을 나누는 식의 최고차항 $x^2$으로 나누어 몫의 둘째 항을 정해도 된다.`,
          `둘째 뺄셈에서 $${wrongLast ? wrongLast[2].tex : "xy^2"}$를 빼지 않고 더하였다.`,
        ],
        [
          `남은 $${R.tex}$는 $x$에 대한 일차식이고 나누는 식은 $x$에 대한 이차식이므로 나눗셈이 끝난다.`,
          `남은 식이 $x$에 대한 일차식임만 쓰고 나누는 식의 차수와 견주지 않았다.`,
          `남은 식에 $x^2$의 항이 없어 나누는 식의 최고차항 $x^2$으로 더 나눌 수 없다고 써도 된다.`,
          `$x$와 $y$의 차수를 더해 세어 $${R.tex}$를 삼차식으로 보고 나눗셈을 계속하였다.`,
        ],
        `따라서 몫은 $${Q.tex}$, 나머지는 $${R.tex}$이다.`,
      ],
    };
  },
  check([A, B]) {
    const [q, r] = divide(put(E(A), "y", 1), put(E(B), "y", 1));
    need(degree(q) === 1 && degree(r) === 1);
    const R = `(${value(coef(r, "x", 1))})xy^2+(${value(coef(r, "x", 0))})y^3`;
    // 첫째 뺄셈의 남은 식: 몫의 첫 항이 x이다(나누어지는 식과 나누는 식의 최고차항이 x³, x²).
    const rest = plus(E(A), scale(times(E("x"), E(B)), -1));
    return res(`$${homogeneous(q, 1)}$, $${R}$`, rest, E(R), E(R));
  },
});

/** 부피와 밑면의 두 변으로 높이를 구하고 겉넓이까지 구한다. */
const boxSurface = spec({
  key: "box-surface",
  format: "서술형",
  difficulty: "기본",
  title: "부피와 밑면의 두 변으로 구하는 높이와 겉넓이",
  ability: "problem_solving",
  plan: "밑넓이를 두 변의 곱으로 세워 부피를 나누고, 세 쌍의 면의 넓이로 겉넓이를 구한다.",
  why: "나눗셈으로 높이를 구한 뒤 그 식을 다시 써야 한다.",
  concepts: [1, 2],
  pre: [EXPAND, "m1-07-04-c2"],
  prompt:
    "부피가 $@$인 직육면체의 밑면의 가로와 세로의 길이가 각각 $@$, $@$일 때, 이 직육면체의 높이와 겉넓이를 $x$에 대한 식으로 차례로 나타내고, 그 과정을 서술하시오. (단, $x>@$)",
  args: [],
  more: {
    domain: "가로 x+a, 세로 x+b(a<b, a, b는 -2~5), 높이 kx+c(k는 1, 2, c는 -3~4)",
    when: "x가 주어진 수보다 크면 세 길이가 모두 양수이다.",
    branch: "높이의 x의 계수가 1 / 2",
    load: "부피의 계수의 절댓값 60 이하",
    each: () => spread(grid(span(-2, 5), span(-2, 5), [1, 2], span(-3, 4)).filter(([a, b]) => a < b), "box-surface"),
    test: (a, b, k, c) => {
      const V = X.plus(a).times(X.plus(b)).times(X.times(k).plus(c));
      return ((a === 0 || b === 0 || c === 0) && "길이가 x 하나") || (!small(V, 60) && "계수가 큼");
    },
    same: (a, b, k, c) => [division(X.plus(a).times(X.plus(b)), X.times(k).plus(c), P.num(0))],
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(a: number, b: number, k: number, c: number) {
    const [L, W, H] = [X.plus(a), X.plus(b), X.times(k).plus(c)];
    const base = L.times(W);
    const V = base.times(H);
    const S = base.plus(W.times(H)).plus(H.times(L)).times(2);
    const low = Math.max(0, -a, -b, Math.ceil(-c / k));
    return {
      branch: `높이의 x의 계수가 ${k}`,
      slots: [V.tex, L.tex, W.tex, low],
      answer: `$${H.tex}$, $${S.tex}$`,
      steps: [
        `직육면체의 부피는 (밑넓이)$\\times$(높이)이므로 높이는 부피를 밑넓이로 나눈 몫이다.`,
        [
          `밑넓이는 $(${L.tex})(${W.tex})=${base.tex}$이다.`,
          `밑넓이를 가로와 세로의 곱으로 세웠으나 전개한 식의 한 항이 틀렸다.`,
          `부피를 가로의 식으로 먼저 나누고 그 몫을 세로의 식으로 다시 나누어도 된다.`,
          `밑넓이를 가로와 세로의 합으로 보았다.`,
        ],
        [
          `${trail(V, base)} 나머지가 $0$이므로 높이는 $${H.tex}$이다.`,
          // 기준 1이 허용한 «두 번 나누기»도 여기서 점수를 잃지 않게 한다(0c11f377d 검토).
          `첫째 뺄셈까지만 바르게 했거나, 가로의 식으로 나눈 몫까지만 바르게 구하였다.`,
          `부피를 가로의 식으로 나눈 몫을 세로의 식으로 다시 나누어 나머지가 $0$이고 몫이 $${H.tex}$임을 보여도 된다.`,
          `마지막 뺄셈에서 상수항을 빼지 않고 더하여 나머지가 $0$이 아니게 되었다.`,
        ],
        [
          `겉넓이는 $2\\{${times2(L.tex, W.tex)}+${times2(W.tex, H.tex)}+${times2(H.tex, L.tex)}\\}=${S.tex}$이다.`,
          `세 쌍의 면 가운데 둘의 넓이를 바르게 전개하였다.`,
          `여섯 면의 넓이를 하나씩 전개하여 모두 더해도 된다.`,
          `세 면의 넓이의 합을 두 배 하지 않았다.`,
        ],
        `따라서 높이는 $${H.tex}$, 겉넓이는 $${S.tex}$이다.`,
      ],
    };
  },
  check([V, L, W, low]) {
    const base = times(E(L), E(W));
    const [h, r] = divide(E(V), base);
    need(isNil(r));
    // 세 길이가 모두 양수가 되는 x의 범위의 끝(정수로 올림)이 발문의 조건과 같아야 한다.
    const zero = (f: Sum) => -value(coef(f, "x", 0)) / value(coef(f, "x", 1));
    need(int(low) === Math.max(0, zero(E(L)), zero(E(W)), Math.ceil(zero(h))));
    const S = scale(plus(plus(base, times(E(W), h)), times(h, E(L))), 2);
    return res(`${show(h)}, ${show(S)}`, base, h, S);
  },
});

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/** 나누는 식의 인수로 나눈 나머지의 오답 */
function factorWrongs(s: number, t: number, u: number, v: number): Wrong[] {
  return distinct(String(u * s + v), [
    [u * t + v, `$x${sgn(-t)}$로 나눈 나머지를 구했다.`],
    [v, "나머지를 다시 나누지 않고 그 상수항을 답으로 썼다."],
    [u, "나머지를 나누는 식으로 다시 나눈 몫을 답으로 썼다."],
    [u * (s + t) + 2 * v, "두 인수로 각각 나눈 나머지를 더했다."],
    [v - u * s, `$${P.coef([u, v]).tex}$를 $${lead(u)}(x${sgn(-s)})$와 상수로 고칠 때 $${u * s}$를 더하지 않고 빼었다.`],
    [u * s, `$${P.coef([u, v]).tex}$에서 $${P.coef([u, 0]).tex}$만 $x${sgn(-s)}$로 나누고 상수항 $${v}$를 더하지 않았다.`],
  ]);
}
const divisorFactor = spec({
  key: "divisor-factor-remainder",
  format: "객관식",
  difficulty: "응용",
  title: "나누는 식의 인수로 나눈 나머지",
  ability: "reasoning",
  plan: "나누는 식을 인수분해해 관계식을 세우고, 나누어떨어지는 부분을 떼어 낸 뒤 나머지를 다시 나눈다.",
  why: "주어진 나눗셈과 묻는 나눗셈의 나누는 식이 달라 관계식을 다시 읽어야 한다.",
  concepts: [2, 4],
  pre: [FACTOR],
  prompt: "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
  args: [],
  more: {
    domain: "나누는 식 (x-s)(x-t)(s, t는 ±1~4, 서로 다름), 나머지 ux+v(u는 ±1~5, v는 ±1~9)",
    when: "실제 잘못으로 센 오답이 넷이어야 한다.",
    branch: "묻는 나머지가 양수 / 음수",
    load: "나머지의 절댓값 30 이하",
    each: () =>
      spread(grid(nonzero(4), nonzero(4), nonzero(5), nonzero(9)).filter(([s, t]) => s !== t), "divisor-factor-remainder"),
    test: (s, t, u, v) =>
      // 부호만 다른 짝을 걷은 뒤에도 넷이 남아야 한다.
      (kept(u * s + v, factorWrongs(s, t, u, v)) < 4 && "오답이 모자람") ||
      (u * s + v === 0 && "나누어떨어짐") ||
      (Math.abs(u * s + v) > 30 && "값이 큼"),
    // x를 -x로 바꾸면 (−s, −t, −u, v)이다.
    twin: (s, t, u, v) => either([s, t, u, v], [-s, -t, -u, v]),
    same: (s, t, u, v) => [`fr:${either([s, t, u, v], [-s, -t, -u, v])}`],
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(s: number, t: number, u: number, v: number) {
    const [S, T] = [X.minus(s), X.minus(t)];
    const B = S.times(T);
    const R = P.coef([u, v]);
    const r = u * s + v;
    return signSafe(
      {
        branch: r > 0 ? "묻는 나머지가 양수" : "묻는 나머지가 음수",
        slots: [B.tex, R.tex, S.tex],
        answer: `$${r}$`,
        steps: [
          `$${B.tex}=(${S.tex})(${T.tex})$이므로 몫을 $Q(x)$라 하면 $f(x)=(${S.tex})(${T.tex})Q(x)${tail(R)}$이다.`,
          `앞의 항은 $${S.tex}$로 나누어떨어지므로 $f(x)$를 $${S.tex}$로 나눈 나머지는 $${R.tex}$를 $${S.tex}$로 나눈 나머지와 같다.`,
          `$${R.tex}=${lead(u)}(${S.tex})${sgn(r)}$이므로 구하는 나머지는 $${r}$이다.`,
        ],
        wrong: factorWrongs(s, t, u, v),
      },
      seat([s, t, u, v]),
    );
  },
  check([B, R, S]) {
    // f(x)를 B로 나눈 몫을 0, 1, x로 바꾸어도 S로 나눈 나머지가 같아야 한다.
    const rests = ["0", "1", "x"].map((q) => value(divide(plus(times(E(B), E(q)), E(R)), E(S))[1]));
    need(rests.every((r) => r === rests[0]));
    return res(rests[0], E(R));
  },
});

/** 몫과 나머지가 같은 나눗셈의 오답 */
function equalWrongs(p0: number, q: number, k: number): Wrong[] {
  const right = p0 + k + (1 + q + p0 * k);
  const C = k * (1 + q);
  const list: Wrong[] = [[right - 1, "나머지를 몫과 같은 꼴로 보지 않고 상수 $k$로 놓았다."]];
  const k2 = C / q;
  if (Number.isInteger(k2)) list.push([p0 + k2 + q + p0 * k2, "관계식에서 나머지를 빠뜨리고 상수항을 견주었다."]);
  const k3 = C / (q - 1);
  if (q !== 1 && Number.isInteger(k3))
    list.push([p0 + k3 + q - 1 + p0 * k3, "나머지를 더하지 않고 빼어 $(x^2+px+q-1)(x+k)$ 꼴로 묶었다."]);
  list.push([p0 + (1 + q + p0 * k), "$x^2$의 계수를 견줄 때 $k$를 빠뜨려 $a$를 나누는 식의 $x$의 계수로 보았다."]);
  list.push([p0 + k - (1 + q + p0 * k), "$a+b$ 대신 $a-b$를 구했다."]);
  return distinct(String(right), list);
}
const quotientEqualsRemainder = spec({
  key: "quotient-equals-remainder",
  format: "객관식",
  difficulty: "응용",
  title: "몫과 나머지가 같은 나눗셈",
  ability: "reasoning",
  plan: "몫과 나머지가 같은 식이므로 둘을 x+k로 놓고, 나누어지는 식을 (나누는 식+1)(x+k)로 묶는다.",
  why: "몫의 꼴과 나머지의 차수를 함께 읽어 같은 식으로 놓아야 한다.",
  concepts: [2, 3],
  pre: [EXPAND, EQUATION],
  prompt: "$x^3+ax^2+bx@$를 $@$로 나누었을 때의 몫과 나머지가 서로 같을 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?",
  args: [],
  more: {
    domain: "나누는 식 x²+px+q(p는 ±1~3, q는 ±1~5에서 -1이 아님), 몫과 나머지 x+k(k는 ±1~4)",
    when: "나머지가 몫과 같으려면 일차식이어야 한다. 실제 잘못으로 센 오답이 넷 이상이어야 한다.",
    branch: "k가 양수 / 음수",
    load: "a, b의 절댓값 20 이하",
    each: () => spread(grid(nonzero(3), nonzero(5).filter((q) => q !== -1), nonzero(4)), "quotient-equals-remainder"),
    test: (p0, q, k) =>
      (kept(p0 + k + (1 + q + p0 * k), equalWrongs(p0, q, k)) < 4 && "오답이 모자람") ||
      (Math.abs(1 + q + p0 * k) > 20 && "값이 큼") ||
      (1 + q + p0 * k === 0 && "x의 항이 없음"),
    same: (p0, q, k) => [division(P.coef([1, p0, q]), X.plus(k), X.plus(k))],
    count: 4,
  },
  make(p0: number, q: number, k: number) {
    const B = P.coef([1, p0, q]);
    const K = X.plus(k);
    const A = B.plus(1).times(K);
    const C = k * (1 + q);
    const [a, b] = [p0 + k, 1 + q + p0 * k];
    return signSafe(
      {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [sgn(C), B.tex],
        answer: `$${a + b}$`,
        steps: [
          `삼차식을 이차식 $${B.tex}$로 나눈 몫은 $x$의 계수가 $1$인 일차식이고, 나머지는 일차 이하의 식이다. 몫과 나머지가 같으므로 둘 다 $x+k$ 꼴이다.`,
          `$x^3+ax^2+bx${sgn(C)}=(${B.tex})(x+k)+(x+k)=(${B.plus(1).tex})(x+k)$이다.`,
          `상수항을 견주면 $${q + 1}k=${C}$이므로 $k=${k}$이다. $(${B.plus(1).tex})(${K.tex})=${A.tex}$이므로 $a=${a}$, $b=${b}$이고 $a+b=${a + b}$이다.`,
        ],
        wrong: equalWrongs(p0, q, k),
      },
      seat([p0, q, k]),
    );
  },
  check([C, B]) {
    const A = (t: number) => times(plus(E(B), n(1)), E(`x+(${t})`));
    const k = only(range(-30, 30).filter((t) => value(coef(A(t), "x", 0)) === int(C)));
    // 정말 몫과 나머지가 같은지 나누어 본다.
    const [q, r] = divide(A(k), E(B));
    need(show(q) === show(r));
    return res(value(coef(A(k), "x", 2)) + value(coef(A(k), "x", 1)), eq("k", k));
  },
});

/** 나머지와 상수항으로 정하는 삼차식 */
const cubicFromConstant = spec({
  key: "cubic-from-remainder-and-constant",
  format: "단답형",
  difficulty: "응용",
  title: "나머지와 상수항으로 정하는 삼차식",
  ability: "reasoning",
  plan: "최고차항의 계수로 몫을 x+c로 놓고, 상수항을 견주어 c를 정한다.",
  why: "몫이 주어지지 않아 몫의 꼴을 차수로 정한 뒤 조건 하나로 결정해야 한다.",
  concepts: [2, 3],
  pre: [EXPAND, EQUATION],
  prompt:
    "$x^3$의 계수가 $1$인 삼차식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $f(x)$의 상수항이 $@$이다. $f(x)$를 구하시오.",
  args: [],
  more: {
    domain: "나누는 식 x²+px+q(p는 -3~3, q는 ±1~5), 몫 x+c(c는 ±1~5), 나머지 ux+v(u는 ±1~3, v는 ±1~6)",
    when: "나누는 식의 상수항이 0이 아니어야 c가 정해진다.",
    branch: "몫의 상수항이 양수 / 음수",
    load: "답의 계수의 절댓값 20 이하",
    each: () => spread(grid(span(-3, 3), nonzero(5), nonzero(5), nonzero(3), nonzero(6)), "cubic-from-remainder-and-constant"),
    test: (p0, q, c, u, v) => {
      const f = P.coef([1, p0, q]).times(X.plus(c)).plus(P.coef([u, v]));
      return (!small(f, 20) && "계수가 큼") || (q * c + v === 0 && "상수항이 0");
    },
    same: (p0, q, c, u, v) => [division(P.coef([1, p0, q]), X.plus(c), P.coef([u, v]))],
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(p0: number, q: number, c: number, u: number, v: number) {
    const B = P.coef([1, p0, q]);
    const R = P.coef([u, v]);
    const f = B.times(X.plus(c)).plus(R);
    const K = q * c + v;
    const right = P.v("c").times(q).plus(v).tex;
    return {
      branch: c > 0 ? "몫의 상수항이 양수" : "몫의 상수항이 음수",
      slots: [B.tex, R.tex, K],
      answer: `$${f.tex}$`,
      steps: [
        `$f(x)$는 $x^3$의 계수가 $1$인 삼차식이고 이차식으로 나누었으므로 몫은 $x+c$ 꼴이다. 따라서 $f(x)=(${B.tex})(x+c)${tail(R)}$이다.`,
        `우변의 상수항은 $${right}$이므로 $${right}=${K}$에서 $c=${c}$이다.`,
        `따라서 $f(x)=(${B.tex})(${X.plus(c).tex})${tail(R)}=${f.tex}$이다.`,
      ],
    };
  },
  check([B, R, K]) {
    const f = (t: number) => plus(times(E(B), E(`x+(${t})`)), E(R));
    const c = only(range(-30, 30).filter((t) => value(coef(f(t), "x", 0)) === int(K)));
    return res(f(c), eq("c", c));
  },
});

/** 두 일차식 x-y, x+y로 나눈 나머지로 정하는 두 계수 */
const letterUnknowns = spec({
  key: "two-letter-unknowns",
  format: "단답형",
  difficulty: "응용",
  title: "두 문자 식을 두 일차식으로 나눈 나머지로 정하는 계수",
  ability: "reasoning",
  plan: "x에 대한 다항식으로 보고 x-y, x+y로 각각 나누어 나머지를 a, b의 식으로 구한 뒤 두 식을 푼다.",
  why: "계수에 문자가 든 나눗셈을 두 번 하고 두 조건을 연립해야 한다.",
  concepts: [1, 2],
  pre: [EQUATION, MINUS],
  prompt:
    "두 상수 $a$, $b$에 대하여 $x^3+ax^2y+bxy^2@y^3$을 $x$에 대한 다항식으로 보고 $x-y$로 나누었을 때의 나머지는 $0$이고, $x+y$로 나누었을 때의 나머지는 $@y^3$이다. $ab$의 값을 구하시오.",
  args: [],
  more: {
    domain: "a, b는 ±1~5, y³의 계수 c=-a-b-1(0이 아님), d=a-b+c-1(0이 아님)",
    when: "x-y로 나눈 나머지가 0이 되도록 y³의 계수를 정한다.",
    branch: "x+y로 나눈 나머지의 계수가 양수 / 음수",
    load: "y³의 계수와 d의 절댓값 15 이하",
    each: () => spread(grid(nonzero(5), nonzero(5)), "two-letter-unknowns"),
    test: (a, b) => {
      const c = -a - b - 1;
      const d = a - b + c - 1;
      return ((c === 0 || d === 0) && "계수가 0") || ((Math.abs(c) > 15 || Math.abs(d) > 15) && "값이 큼");
    },
    same: (a, b) => [`tl:${a}|${b}`],
    count: 4,
  },
  make(a: number, b: number) {
    const c = -a - b - 1;
    const d = a - b + c - 1;
    const [A, Bb] = [P.v("a"), P.v("b")];
    const r1 = A.plus(Bb).plus(c + 1);
    const r2 = A.minus(Bb).plus(c - 1);
    return {
      branch: d > 0 ? "x+y로 나눈 나머지의 계수가 양수" : "x+y로 나눈 나머지의 계수가 음수",
      slots: [sgn(c), d],
      answer: `$${a * b}$`,
      steps: [
        `$y$는 상수처럼 보고 $x-y$로 나누면 몫은 $x^2+(a+1)xy+(a+b+1)y^2$이고 나머지는 $(${r1.tex})y^3$이다.`,
        `같은 방법으로 $x+y$로 나누면 몫은 $x^2+(a-1)xy+(b-a+1)y^2$이고 나머지는 $(${r2.tex})y^3$이다.`,
        `따라서 $${r1.tex}=0$, $${r2.tex}=${d}$이다. 두 식을 풀면 $a=${a}$, $b=${b}$이므로 $ab=${a * b}$이다.`,
      ],
    };
  },
  check([c, d]) {
    const found = range(-20, 20).flatMap((a) =>
      range(-20, 20)
        .filter((b) => {
          const f = E(`x^3+(${a})x^2+(${b})x+(${int(c)})`);
          return value(divide(f, E("x-1"))[1]) === 0 && value(divide(f, E("x+1"))[1]) === int(d);
        })
        .map((b) => [a, b]),
    );
    const [a, b] = only(found);
    return res(a * b, eq("a", a));
  },
});

/** 몫을 다시 나눈 결과로 (나누는 식)²으로 나눈 나머지를 구한다. */
const remainderBySquare = spec({
  key: "remainder-by-square-of-quadratic",
  format: "서술형",
  // e440649a5 재검토: 몫의 관계식을 넣어 묶는 판단 하나뿐인 새 유형이라 응용이다. 심화하인 two-divisions-in-a-row와는
  // 다른 판단이므로 한 묶음으로 세지 않는다.
  difficulty: "응용",
  title: "몫을 다시 나눈 결과로 구하는 제곱식으로 나눈 나머지",
  ability: "reasoning",
  plan: "몫의 관계식을 처음 관계식에 넣어 (나누는 식)²으로 묶고, 남은 식의 차수를 확인한다.",
  why: "두 관계식을 이어 한 식으로 만들고, 남은 식이 나머지가 될 수 있는지 차수로 판단해야 한다.",
  concepts: [2, 3],
  pre: [EXPAND],
  prompt:
    "다항식 $f(x)$를 $@$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $@$라 하자. $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)$를 $(@)^2$으로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "나누는 식 x²+px+q(p는 -2~2, q는 ±1~3), 나머지 ux+v(u는 ±1~3, v는 ±1~5), Q(x)의 나머지 sx+t(s는 ±1, ±2, t는 ±1~4)",
    when: "두 나머지 모두 일차식이다.",
    branch: "Q(x)를 나눈 나머지의 x의 계수가 양수 / 음수",
    load: "답의 계수의 절댓값 30 이하",
    each: () =>
      spread(grid(span(-2, 2), nonzero(3), nonzero(3), nonzero(5), nonzero(2), nonzero(4)), "remainder-by-square-of-quadratic"),
    test: (p0, q, u, v, s, t) =>
      !small(P.coef([1, p0, q]).times(P.coef([s, t])).plus(P.coef([u, v])), 30) && "계수가 큼",
    // x를 -x로 바꾸면 (p, u, s)의 부호가 바뀐다.
    twin: (p0, q, u, v, s, t) => either([p0, q, u, v, s, t], [-p0, q, -u, v, -s, t]),
    same: (p0, q, u, v, s, t) => [`sq:${either([p0, q, u, v, s, t], [-p0, q, -u, v, -s, t])}`],
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(p0: number, q: number, u: number, v: number, s: number, t: number) {
    const B = P.coef([1, p0, q]);
    const [R, R2] = [P.coef([u, v]), P.coef([s, t])];
    const ans = B.times(R2).plus(R);
    const rest = `(${B.tex})(${R2.tex})${tail(R)}`;
    return {
      branch: s > 0 ? "Q(x)를 나눈 나머지의 x의 계수가 양수" : "Q(x)를 나눈 나머지의 x의 계수가 음수",
      slots: [B.tex, R.tex, B.tex, R2.tex, B.tex],
      answer: `$${ans.tex}$`,
      steps: [
        `나눗셈의 관계식에서 $f(x)=(${B.tex})Q(x)${tail(R)}$이다.`,
        [
          `$Q(x)$를 $${B.tex}$로 나눈 몫을 $S(x)$라 하면 나머지가 $${R2.tex}$이므로 $Q(x)=(${B.tex})S(x)${tail(R2)}$이다.`,
          `$Q(x)$에 대한 관계식의 꼴은 세웠으나 나머지를 잘못 옮겼다.`,
          `$Q(x)$에서 $${B.tex}$로 나누어떨어지는 부분과 나머지 $${R2.tex}$를 나누어 써도 된다.`,
          `$Q(x)$의 관계식에서 나머지를 빠뜨려 $Q(x)=(${B.tex})S(x)$로 썼다.`,
        ],
        [
          `이것을 처음 식에 넣으면 $f(x)=(${B.tex})^2S(x)+(${B.tex})(${R2.tex})${tail(R)}$이고, 앞의 항은 $(${B.tex})^2$으로 나누어떨어지므로 남는 부분은 $${rest}=${ans.tex}$이다.`,
          `$Q(x)$의 식을 처음 관계식에 넣었으나 남는 부분을 전개하지 않았거나 전개에서 한 항이 틀렸다.`,
          `$f(x)$에서 $(${B.tex})^2S(x)$를 뺀 식을 바로 전개하여 남는 부분을 구해도 된다.`,
          `$(${B.tex})(${R2.tex})$도 $(${B.tex})^2$으로 나누어떨어진다고 보아 지웠다.`,
        ],
        [
          `$${ans.tex}$는 삼차식이므로 사차식 $(${B.tex})^2$보다 차수가 낮아 나머지가 될 수 있다.`,
          `남은 식이 삼차식임만 밝히고 나누는 식의 차수와 견주지 않았다.`,
          `$(${B.tex})^2$을 전개하지 않고 차수 $4$만 견주어도 된다.`,
          `남은 식을 다시 $${B.tex}$로 나누어 $${R.tex}$만 나머지로 보았다.`,
        ],
        `따라서 구하는 나머지는 $${ans.tex}$이다.`,
      ],
    };
  },
  check([B, R, B2, R2, B3]) {
    need(B2 === B && B3 === B);
    const b = E(B);
    const sq = times(b, b);
    // 처음 몫을 셋으로 바꾸어 만든 f(x)가 모두 조건을 지키고 같은 나머지를 내야 한다.
    const rests = ["1", "x", "x^2-1"].map((q) => {
      const f = plus(plus(times(sq, E(q)), times(b, E(R2))), E(R));
      const [Q1, r1] = divide(f, b);
      need(show(r1) === show(E(R)) && show(divide(Q1, b)[1]) === show(E(R2)));
      return divide(f, sq)[1];
    });
    need(rests.every((r) => show(r) === show(rests[0])));
    return res(rests[0], E(R2), rests[0], rests[0]);
  },
});

/** x^m+x^n을 x²-c로 나눈 나머지: 홀짝과 c의 부호로 가른다. */
function powerTerm(e: number, c: number): P {
  const k = c ** Math.floor(e / 2);
  return e % 2 ? X.times(k) : P.num(k);
}
function powerWrongs(m: number, nn: number, c: number): Wrong[] {
  const [o, e] = m % 2 ? [m, nn] : [nn, m];
  const right = powerTerm(m, c).plus(powerTerm(nn, c));
  const ko = c ** ((o - 1) / 2);
  const ke = c ** (e / 2);
  return distinct(right.tex, [
    [powerTerm(m, -c).plus(powerTerm(nn, -c)).tex, `나머지를 구할 때 $x^2$을 $${c}$가 아니라 $${-c}$로 바꾸었다.`],
    [P.num(ko + ke).tex, `홀수 차수의 항 $x^{${o}}$을 바꿀 때 남는 $x$를 빠뜨렸다.`],
    [X.times(ko * c).plus(ke).tex, `$x^{${o}}$을 바꿀 때 지수의 절반을 올림하여 $${c}$를 한 번 더 곱했다.`],
    [X.times(ko).plus(ke / c).tex, `$x^{${e}}$을 바꿀 때 $${c}$를 한 번 덜 곱했다.`],
  ]);
}
const powersByQuadratic = spec({
  key: "powers-by-x-squared-minus-c",
  format: "객관식",
  // x²을 상수로 바꾸는 한 가지 판단을 되풀이하므로 응용이다(0c11f377d 검토).
  difficulty: "응용",
  title: "x²-c로 나눈 거듭제곱의 나머지",
  ability: "reasoning",
  plan: "x^k을 x^{k-2}(x²-c)+cx^{k-2}로 써서 x²을 c로 바꾸어 가며 차수를 낮추고, 지수의 홀짝으로 나머지의 꼴을 가른다.",
  why: "지수의 홀짝에 따라 남는 꼴이 다르고, c의 부호에 따라 거듭제곱의 부호가 갈린다.",
  concepts: [1, 3],
  pre: ["m2-01-05-c1", MINUS],
  prompt: "$x^{@}+x^{@}$을 $@$로 나누었을 때의 나머지는?",
  args: [],
  more: {
    domain: "지수는 4~11에서 홀짝이 다른 둘(앞이 큼), 나누는 식 x²-c(c는 ±2, ±3)",
    when: "한 지수는 홀수, 다른 지수는 짝수여서 나머지에 일차항과 상수항이 모두 있다.",
    branch: "c가 양수 / 음수",
    load: "나머지의 계수의 절댓값 250 이하",
    each: () =>
      spread(grid(span(4, 11), span(4, 11), [2, -2, 3, -3]).filter(([m, nn]) => m > nn && (m + nn) % 2 === 1), "powers-by-x-squared-minus-c"),
    test: (m, nn, c) =>
      (Math.max(Math.abs(c) ** Math.floor(m / 2), Math.abs(c) ** Math.floor(nn / 2)) * Math.abs(c) > 250 && "값이 큼") ||
      (powerWrongs(m, nn, c).length < 4 && "오답이 모자람"),
    // 나누어지는 식이 같고 c의 부호만 다른 두 문항은 같은 판단이다(0c11f377d 검토 170 · 175, 172 · 173).
    same: (m, nn, c) => [`pw:${m},${nn},${Math.abs(c)}`],
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(m: number, nn: number, c: number) {
    const D = X.pow(2).minus(c);
    const right = powerTerm(m, c).plus(powerTerm(nn, c));
    const say = (e: number) => {
      const j = Math.floor(e / 2);
      const k = c ** j;
      const base = c < 0 ? `(${c})^{${j}}` : `${c}^{${j}}`;
      return e % 2
        ? `$x^{${e}}=x(x^2)^{${j}}$은 $${base}x=${X.times(k).tex}$로`
        : `$x^{${e}}=(x^2)^{${j}}$은 $${base}=${k}$로`;
    };
    return {
      branch: c > 0 ? "c가 양수" : "c가 음수",
      slots: [m, nn, D.tex],
      answer: `$${right.tex}$`,
      steps: [
        `$k\\ge 2$일 때 $x^k=x^{k-2}(${D.tex})${sgn(c)}x^{k-2}$이므로, $x^k$을 $${D.tex}$로 나눈 나머지는 $${D.tex}$로 나눈 $${c}x^{k-2}$의 나머지와 같다. 곧 나머지를 구할 때는 $x^2$을 $${c}$로 바꾸어 가며 차수를 낮추면 된다.`,
        `지수가 홀수이면 $x$ 하나가 남고, 짝수이면 상수가 된다. ${say(m)}, ${say(nn)} 바뀐다.`,
        `두 식을 더한 $${right.tex}$는 일차식이어서 나누는 식보다 차수가 낮으므로 구하는 나머지는 $${right.tex}$이다.`,
      ],
      wrong: powerWrongs(m, nn, c),
    };
  },
  check([m, nn, D]) {
    return res(divide(E(`x^{${m}}+x^{${nn}}`), E(D))[1]);
  },
});

/** 두 이차식으로 나눈 나머지로 세 번째 이차식으로 나눈 나머지를 구한다. */
function sharedValues(a: number, b: number, c: number, fa: number, u1: number, p0: number) {
  const fb = fa + u1 * (b - a);
  const fc = fa + p0 * (c - a);
  const u2 = (fc - fb) / (c - b);
  return { fb, fc, u2 };
}
const line = (x0: number, y0: number, slope: number) => P.coef([slope, y0 - slope * x0]);
const sharedFactors = spec({
  key: "remainder-by-shared-factors",
  format: "단답형",
  difficulty: "심화하",
  title: "인수를 나누어 가진 두 나눗셈으로 구하는 나머지",
  ability: "reasoning",
  plan: "주어진 두 나머지에서 일차식 x-a, x-c로 나눈 나머지를 각각 얻고, 구하는 나머지 px+q를 같은 일차식으로 나누어 견준다.",
  why: "나누는 식을 인수분해하여 두 나눗셈에서 서로 다른 인수로 나눈 나머지를 읽어 내고 연립해야 한다.",
  concepts: [2, 3, 4],
  pre: [FACTOR, EQUATION],
  prompt:
    "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
  args: [],
  more: {
    domain: "세 일차식 x-a, x-b, x-c(a, b, c는 ±1~3, 서로 다름), 나머지의 x의 계수는 ±1~3",
    when: "두 나머지의 x-b로 나눈 나머지가 같아야 f(x)가 있다. 세 나머지 모두 일차식이고 x-a, x-b, x-c로 나눈 나머지가 0이 아니다.",
    branch: "구하는 나머지의 x의 계수가 양수 / 음수",
    load: "나머지의 상수항의 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(3), nonzero(3), nonzero(6), nonzero(3), nonzero(3)).filter(
          ([a, b, c, fa, u1, p0]) => {
            if (a === b || b === c || a === c) return false;
            const { fb, fc, u2 } = sharedValues(a, b, c, fa, u1, p0);
            return Number.isInteger(u2) && u2 !== 0 && fb !== 0 && fc !== 0;
          },
        ),
        "remainder-by-shared-factors",
      ),
    test: (a, b, c, fa, u1, p0) => {
      const { fb, fc, u2 } = sharedValues(a, b, c, fa, u1, p0);
      const lines = [line(a, fa, u1), line(c, fc, u2), line(a, fa, p0)];
      return (
        (lines.some((l) => l.at("x", 0).zero || Math.abs(l.at("x", 0).n) > 20) && "상수항이 0이거나 큼") ||
        (new Set([fa, fb, fc]).size < 3 && "같은 값") ||
        // 세 점이 한 직선 위에 있으면 세 나머지가 모두 같아 답이 발문에 그대로 있다.
        (u1 === p0 && "나머지가 모두 같음")
      );
    },
    // x를 -x로 바꾸면 (−a, −b, −c, fa, −u1, −p)이다.
    twin: (a, b, c, fa, u1, p0) => either([a, b, c, fa, u1, p0], [-a, -b, -c, fa, -u1, -p0]),
    same: (a, b, c, fa, u1, p0) => [`sf:${either([a, b, c, fa, u1, p0], [-a, -b, -c, fa, -u1, -p0])}`],
    count: 8,
  },
  make(a: number, b: number, c: number, fa: number, u1: number, p0: number) {
    const { fb, fc, u2 } = sharedValues(a, b, c, fa, u1, p0);
    const [A, Bf, C] = [X.minus(a), X.minus(b), X.minus(c)];
    const [D1, D2, D3] = [A.times(Bf), Bf.times(C), A.times(C)];
    const [r1, r2, ans] = [line(a, fa, u1), line(c, fc, u2), line(a, fa, p0)];
    const pq = (k: number) => P.v("p").times(k).plus(P.v("q")).tex;
    const q0 = fa - p0 * a;
    return {
      branch: p0 > 0 ? "구하는 나머지의 x의 계수가 양수" : "구하는 나머지의 x의 계수가 음수",
      slots: [D1.tex, r1.tex, D2.tex, r2.tex, D3.tex],
      answer: `$${ans.tex}$`,
      steps: [
        `$${D1.tex}=(${A.tex})(${Bf.tex})$이므로 $f(x)=(${A.tex})(${Bf.tex})Q(x)${tail(r1)}$이다. 앞의 항은 $${A.tex}$로 나누어떨어지고 $${r1.tex}=${lead(u1)}(${A.tex})${sgn(fa)}$이므로, $f(x)$를 $${A.tex}$로 나눈 나머지는 $${fa}$이다.`,
        `$${D2.tex}=(${Bf.tex})(${C.tex})$이므로 같은 방법으로 $${r2.tex}=${lead(u2)}(${C.tex})${sgn(fc)}$에서 $f(x)$를 $${C.tex}$로 나눈 나머지는 $${fc}$이다.`,
        `$${D3.tex}=(${A.tex})(${C.tex})$로 나눈 나머지를 $px+q$라 하면 $f(x)=(${A.tex})(${C.tex})S(x)+px+q$이다. $px+q=p(${A.tex})${pq(a).startsWith("-") ? "" : "+"}${pq(a)}$이므로 $f(x)$를 $${A.tex}$로 나눈 나머지는 $${pq(a)}$이고, 같은 방법으로 $${C.tex}$로 나눈 나머지는 $${pq(c)}$이다.`,
        `따라서 $${pq(a)}=${fa}$, $${pq(c)}=${fc}$이고, 두 식을 풀면 $p=${p0}$, $q=${q0}$이다.`,
        `구하는 나머지는 $${ans.tex}$이다.`,
      ],
    };
  },
  check([D1, R1, D2, R2, D3]) {
    const roots = (d: string) => range(-9, 9).filter((t) => value(put(E(d), "x", t)) === 0);
    const [s1, s2, s3] = [roots(D1), roots(D2), roots(D3)];
    const b = only(s1.filter((t) => s2.includes(t)));
    const a = only(s1.filter((t) => t !== b));
    const c = only(s2.filter((t) => t !== b));
    need(s3.length === 2 && s3.includes(a) && s3.includes(c));
    const rest = (r: string, t: number) => value(divide(E(r), E(`x-(${t})`))[1]);
    // f(x)가 있으려면 두 나머지를 x-b로 나눈 나머지가 같아야 한다.
    need(rest(R1, b) === rest(R2, b));
    const [fa, fc] = [rest(R1, a), rest(R2, c)];
    need((fc - fa) % (c - a) === 0);
    const p0 = (fc - fa) / (c - a);
    return res(E(`(${p0})x+(${fa - p0 * a})`), eq("p", p0));
  },
});

/** 다항식의 나머지가 음수인 자연수의 나눗셈: 몫에서 1을 빌린다. */
function borrowStart(d: number, k: number, u: number, v: number): number | undefined {
  for (let N = 2; N <= 30; N++) {
    if (N < -u || u * N + v >= 0 || N * (N + u) + d + v < 0 || N + k - 1 < 1) continue;
    return N;
  }
  return undefined;
}
/** n에서 정수의 나눗셈이 몫 n+k-1, 나머지 n²+un+d+v인가 */
const borrowHolds = (d: number, k: number, u: number, v: number, t: number) => {
  const A = (t * t + d) * (t + k) + u * t + v;
  const B = t * t + d;
  const r = t * t + u * t + d + v;
  return A > 0 && r >= 0 && r < B && Math.floor(A / B) === t + k - 1;
};
const N_ = (f: P) => f.tex.replaceAll("x", "n");
const borrowQuotient = spec({
  key: "integer-quotient-with-borrow",
  format: "서술형",
  difficulty: "심화하",
  title: "다항식의 나머지가 음수일 때 자연수의 몫과 나머지",
  ability: "reasoning",
  plan: "다항식으로 나눈 뒤, 나머지가 음수이면 몫에서 1을 빌려 나머지를 고치고 그 범위를 확인한다.",
  why: "다항식의 나머지와 정수의 나머지의 조건이 달라, 나머지의 부호를 가른 뒤 고쳐 써야 한다.",
  concepts: [1, 2, 3],
  pre: [VALUE, MINUS],
  prompt:
    "$n$이 $@$ 이상인 자연수일 때, 자연수 $@$을 자연수 $@$로 나누었을 때의 몫과 나머지를 각각 $n$에 대한 식으로 나타내고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "나누는 수 n²+d(d는 1~5), 다항식의 몫 n+k(k는 -1, 2~4), 다항식의 나머지 un+v(u는 -1~-4, v는 -4~4)",
    when: "주어진 N 이상의 n에서 다항식의 나머지가 음수이고 고친 나머지가 0 이상이다. N-1에서는 고친 식이 맞지 않는다.",
    branch: "다항식의 나머지의 상수항이 0 이상 / 음수",
    load: "N은 2~30",
    // 몫이 n 하나가 되는 k=0 · 1(고친 몫 n)은 빼서 «(n)» 괄호가 생기지 않게 한다.
    each: () => spread(grid(span(1, 5), [-1, 2, 3, 4], [-1, -2, -3, -4], span(-4, 4)), "integer-quotient-with-borrow"),
    test: (d, k, u, v) => {
      const N = borrowStart(d, k, u, v);
      if (N === undefined) return "시작이 없음";
      if (!range(N, N + 40).every((t) => borrowHolds(d, k, u, v, t))) return "범위에서 맞지 않음";
      return (borrowHolds(d, k, u, v, N - 1) && "시작이 느슨함") || (d + v === 0 && "나머지의 상수항이 0");
    },
    same: (d, k, u, v) => [division(X.pow(2).plus(d), X.plus(k), P.coef([u, v]))],
    // 상수만 달라 판단이 같은 문항은 다섯까지(0c11f377d 검토). 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(d: number, k: number, u: number, v: number) {
    const N = borrowStart(d, k, u, v)!;
    const B = X.pow(2).plus(d);
    const Q = X.plus(k);
    const R = P.coef([u, v]);
    const A = B.times(Q).plus(R);
    const Q1 = Q.minus(1);
    const R1 = R.plus(B);
    const low = N * (N + u) + d + v;
    const nu = N_(X.plus(u));
    return {
      branch: v >= 0 ? "다항식의 나머지의 상수항이 0 이상" : "다항식의 나머지의 상수항이 음수",
      slots: [N, N_(A), N_(B)],
      answer: `$${N_(Q1)}$, $${N_(R1)}$`,
      steps: [
        `$${N_(A)}$을 $n$에 대한 다항식으로 보고 $${N_(B)}$로 나눈다. ${trail(A, B).replaceAll("x", "n")}`,
        [
          `따라서 다항식의 몫은 $${N_(Q)}$, 나머지는 $${N_(R)}$이고 $${N_(A)}=(${N_(B)})(${N_(Q)})${tail(R).replaceAll("x", "n")}$이다.`,
          `다항식의 몫 $${N_(Q)}$는 바르게 구했으나 나머지의 한 항이 틀렸다.`,
          // 처음부터 몫을 하나 작게 놓는 풀이도 다항식의 나눗셈을 한 것으로 본다(0c11f377d 검토).
          `$(${N_(B)})(${N_(Q)})$를 전개하여 $${N_(A)}$에서 빼어 남는 식을 구해도 되고, 처음부터 몫을 $${N_(Q1)}$로 놓아 $${N_(A)}-(${N_(B)})(${N_(Q1)})=${N_(R1)}$을 구해도 된다.`,
          `마지막 뺄셈에서 상수항을 빼지 않고 더하였다.`,
        ],
        [
          `그런데 $n\\ge ${N}$이면 $${N_(R)}\\le ${u * N + v}<0$이므로 $${N_(R)}$는 자연수의 나눗셈의 나머지가 될 수 없다. 몫에서 $1$을 빌려 쓰면 몫은 $${N_(Q1)}$, 나머지는 $${N_(R)}+(${N_(B)})=${N_(R1)}$이다.`,
          `다항식의 나머지가 음수임만 보이고 몫에서 $1$을 빌려 고치지 않았다.`,
          // e440649a5 재검토 2: 처음부터 바른 몫을 놓은 풀이는 «빌림»이 없으므로, 나머지가 범위 안임을 밝히면 된다.
          `처음부터 몫을 $${N_(Q1)}$로 놓은 풀이는 나머지가 $0$ 이상이고 나누는 수보다 작아 이것이 몫임을 밝히면 된다.`,
          `다항식의 나머지 $${N_(R)}$를 그대로 자연수의 나머지로 보았다.`,
        ],
        [
          `$${N_(R1)}=n(${nu})${tail(P.num(d + v))}$이고 $n\\ge ${N}$이면 $n(${nu})\\ge ${N}\\times ${N + u}$이므로 $${N_(R1)}\\ge ${low}$이다. 또 $(${N_(B)})-(${N_(R1)})=${N_(R.times(-1))}>0$이므로 $0\\le ${N_(R1)}<${N_(B)}$이다.`,
          `고친 나머지가 $0$ 이상임만 보이고 나누는 수보다 작음은 보이지 않았다.`,
          `$n=${N}$일 때 고친 나머지가 $0$ 이상이고 $n$이 $1$ 커질 때마다 고친 나머지가 커진다는 것으로 $0$ 이상임을 보여도 된다. 나누는 수보다 작음은 따로 보인다.`,
          `몫에서 $1$을 빌릴 때 $${N_(B)}$ 대신 $n^2$만 더하여 나머지를 $${N_(R.plus(X.pow(2)))}$으로 썼다.`,
        ],
        `따라서 몫은 $${N_(Q1)}$, 나머지는 $${N_(R1)}$이다.`,
      ],
    };
  },
  check([N, A, B]) {
    const [a, b] = [E(A), E(B)];
    const [q, r] = divide(a, b, "n");
    const q1 = plus(q, n(-1));
    const r1 = plus(r, b);
    const start = int(N);
    // 자연수로 직접 나누어 본다.
    for (const t of range(start, start + 30)) {
      const [av, bv] = [value(put(a, "n", t)), value(put(b, "n", t))];
      need(Math.floor(av / bv) === value(put(q1, "n", t)) && av % bv === value(put(r1, "n", t)));
    }
    const u = value(coef(r, "n", 1));
    const low = start * (start + u) + value(coef(r1, "n", 0));
    return res(`${show(q1, "n")}, ${show(r1, "n")}`, r, q1, low);
  },
});

export const x05Extra: readonly HighSpec[] = [
  twoLetterQuotient,
  blankCoefficients,
  integerDivision,
  combination,
  letterByQuadratic,
  boxSurface,
  divisorFactor,
  quotientEqualsRemainder,
  cubicFromConstant,
  letterUnknowns,
  remainderBySquare,
  powersByQuadratic,
  // remainder-by-shared-factors: 두 일차식의 나머지로 이차식의 나머지를 연립해 구하는 것은 나머지정리(HC10109)의
  // 활용이라 이 차시에서 뺀다(0c11f377d 검토). 구조는 HC10109에서 다시 쓸 수 있게 남겨 둔다.
  borrowQuotient,
];
/** 이 차시에서 뺀 새 구조(뒤 차시에서 다시 쓴다) */
export const x05Later: readonly HighSpec[] = [sharedFactors];
