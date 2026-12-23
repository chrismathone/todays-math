/**
 * HC10224 연립일차부등식(2).
 *
 * 문자가 든 연립일차부등식을 거꾸로 푼다: 해가 주어질 때의 상수, 해를 가질(갖지 않을) 조건, 해가 하나일
 * 조건, 정수인 해의 개수나 범위가 주어질 때 끝점의 범위, 그리고 과부족 · 금액 · 개수의 활용.
 * 수가 정해진 부등식을 앞으로 푸는 것은 HC10223 에 있고, 절댓값과 이차부등식은 쓰지 않는다.
 */
import {
  E,
  coef,
  degree,
  eq,
  minus,
  n,
  need,
  only,
  plus,
  res,
  times,
  val,
  type Q,
  type Sum,
} from "../../check";
import { spec, type HighLessonSpecs } from "../../spec";
import {
  boundaryAt,
  chain,
  cutsOf,
  fill,
  grid,
  integers,
  letterRange,
  pieces,
  pointOnly,
  q,
  rat,
  sameRegion as same,
  sign,
  size,
  solve,
  sweep,
  truthAt,
  writeRegion,
  zeroOf,
  type Chain,
  type Region as Found,
} from "./check";
import {
  F,
  apart,
  cx,
  fadd,
  flip,
  fless,
  fdiv,
  feq,
  fmul,
  fsub,
  fv,
  ints,
  ivT,
  join,
  lin,
  meet,
  meetAll,
  num,
  ordered,
  regionT,
  rs,
  single,
  strict,
  texts,
  toggle,
  total,
  type Frac,
  type Region,
  type Rel,
} from "./kit";
import {
  boxForLetter,
  closed,
  compareForLetter,
  endAt,
  endForm,
  endT,
  fsweep,
  isUp,
  letterFor,
  linT,
  parts,
  solT,
  solRel,
  solveForLetter,
  solveT,
  solveText,
  xRegion,
  type Lin,
  type Parts,
} from "./lin";

/**
 * 두 부등식을 한 채점 줄에 푸는 짧은 글. 이 줄은 채점 기준에 두 번 실리므로
 * 별책 한 쪽에 들도록 «이항하여 정리하면»을 줄여 쓴다.
 */
function briefBoth(...lines: [L: Lin, label: string, name: string][]) {
  return lines
    .map(([L, label, name], i) => {
      const P = parts(L);
      const end = i === lines.length - 1 ? "이다." : "이고,";
      const ax = `$${cx(P.A)}${rs(P.rel)}${P.B ? lin(P.B, P.K, name) : P.K}$`;
      if (P.A === 1) return `${label} 부등식은 정리하면 ${ax}${end}`;
      const by =
        P.A < 0 ? `음수 $${P.A}$로 나누면 방향이 바뀌어` : `$${P.A}$로 나누면`;
      return `${label} 부등식은 ${ax}로 정리되고 양변을 ${by} $${solT(L, name)}$${end}`;
    })
    .join(" ");
}

const SOLVE = "h1-02-23-c2";
const AXB = "h1-02-23-c3";
const SYSTEM = "h1-02-23-c4";
const CHAIN = "h1-02-23-c5";
const RANGE = "h1-02-23-c6";
const ON_LINE = "m2-02-02-c4";
const NATURAL = "m2-02-03-c1";
const GIVEN = "m2-02-03-c2";
const LETTER = "m2-02-03-c4";
const COUNT = "m2-02-03-c5";
const APPLY = "m2-02-04-c1";
const TWO_KINDS = "m2-02-05-c1";
const WHOLE = "m2-02-05-c3";
const CHEAPER = "m2-02-05-c4";

/* ── 검산 쪽 도구 (발문의 글만 읽는다) ─────────────────────────────────────── */

/** 문자가 든 일차부등식 하나의 경계: 양변이 같아지는 x 를 문자의 식으로 */
function endOf(text: string): Sum {
  const c = chain(text);
  const d = minus(c.sides[0].base, c.sides[1].base);
  return times(rat(q(-1).div(val(coef(d, "x", 1)))), coef(d, "x", 0));
}
/** 읽어 둔 부등식들에 문자의 값을 넣어 푼 해. `solve` 와 같되 값마다 글을 다시 읽지 않는다. */
function solveRead(
  list: readonly Chain[],
  letters: Readonly<Record<string, Sum>>,
) {
  const filled = list.map((c) => fill(c, letters));
  return sweep(cutsOf(filled), (x) => filled.every((c) => truthAt(c, x)));
}
/**
 * 문자 l 의 값에 따라 해가 바뀔 수 있는 점: x 의 계수가 0 이 되는 곳, 끝점이 정수를 지나는 곳,
 * 두 끝점이 만나는 곳. 끝점이 문자의 일차식이 아니면 undefined(그때는 촘촘한 점으로 판정한다).
 */
function letterCuts(
  list: readonly Chain[],
  l: string,
  lo = -12,
  hi = 12,
  whole = true,
) {
  /** x 의 계수 αl+β 와 상수항 γl+δ */
  const ends: [Q, Q, Q, Q][] = [];
  const two = (p: Sum): [Q, Q] => [val(coef(p, l, 1)), val(coef(p, l, 0))];
  for (const c of list) {
    if (c.sides.length !== 2 || c.sides.some((s) => s.groups.length))
      return undefined;
    const d = minus(c.sides[0].base, c.sides[1].base);
    if (degree(d, "x") > 1) return undefined;
    const [A, C] = [coef(d, "x", 1), coef(d, "x", 0)];
    if (degree(A, l) > 1 || degree(C, l) > 1) return undefined;
    ends.push([...two(A), ...two(C)]);
  }
  const zero = q(0);
  const out: Q[] = [];
  /** 일차식 s·l + t = 0 의 근을 범위 안에서 모은다 */
  const add = (s: Q, t: Q) => {
    if (s.eq(zero)) return;
    const z = t.neg().div(s);
    const v = Number(z.n) / Number(z.d);
    if (v >= lo && v <= hi && !out.some((w) => w.eq(z))) out.push(z);
  };
  for (const [al, be, ga, de] of ends) {
    add(al, be);
    if (whole)
      for (let k = -60; k <= 60; k++)
        add(ga.add(al.mul(q(k))), de.add(be.mul(q(k))));
  }
  for (const [a1, b1, g1, d1] of ends)
    for (const [a2, b2, g2, d2] of ends) {
      // (γ1 l + δ1)(α2 l + β2) − (γ2 l + δ2)(α1 l + β1) = 0
      if (!g1.mul(a2).sub(g2.mul(a1)).eq(zero)) return undefined;
      add(
        g1.mul(b2).add(d1.mul(a2)).sub(g2.mul(b1)).sub(d2.mul(a1)),
        d1.mul(b2).sub(d2.mul(b1)),
      );
    }
  return out.map(rat);
}
/** 상수 l 에 대한 조건의 범위(값을 넣어 푼 해로 판정). 바뀔 수 있는 점을 알면 그 점들로, 모르면 1/den 간격으로 */
function letterRangeOf(
  texts: readonly string[],
  test: (r: Found, v: Sum) => boolean,
  l = "a",
  den = 6,
  lo = -12,
  hi = 12,
) {
  const list = texts.map(chain);
  const at = (v: Sum) => test(solveRead(list, { [l]: v }), v);
  const cuts = letterCuts(list, l, lo, hi);
  return cuts ? sweep(cuts, at) : letterRange(at, lo, hi, den);
}
/** 상수 a 에 대한 조건의 범위. 경계를 찾는 창은 lo ~ hi 이고 그 밖으로는 조건이 이어진다고 본다. */
const aRange = (
  list: readonly string[],
  test: (r: Found) => boolean,
  den = 6,
  lo = -12,
  hi = 12,
) => letterRangeOf(list, test, "a", den, lo, hi);
/** 해의 끝점들 */
const endsOf = (r: Found) =>
  r.flatMap((iv) => [iv.lo?.v, iv.hi?.v].filter((v) => !!v)) as Sum[];
/** 두 부등식에 든 a, b 를, 연립한 해가 주어진 해와 같아지도록 정한다. */
function twoLetters(t1: string, t2: string, given: Found) {
  const ends = endsOf(given);
  const found = ends.flatMap((e1) =>
    ends.flatMap((e2) =>
      boundaryAt(t1, "a", e1).flatMap((a) =>
        boundaryAt(t2, "b", e2).map((b) => ({ a, b })),
      ),
    ),
  );
  return only(found.filter((v) => same(solve([t1, t2], v), given)));
}
/** 정수의 범위 lo..hi 를 늘어놓은 글 */
const listT = (z: readonly number[]) => z.join(", ");

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

const SYS = `$\\begin{cases}@\\\\ @\\end{cases}$`;
const sumT = (a: number, b: number) => `${a}${b < 0 ? b : `+${b}`}`;
/** 문자의 범위의 글 */
const aT = (r: Region, name = "a") => regionT(r, name);
/** 등호를 바꾼 범위(끝점이 같을 때를 거꾸로 따진 것) */
const toggled = (r: Region): Region =>
  r.map(({ lo, hi }) => ({
    ...(lo && { lo: { ...lo, in: !lo.in } }),
    ...(hi && { hi: { ...hi, in: !hi.in } }),
  }));
/** 문자가 든 항의 부호를 잘못 옮긴 부등식 */
const letterSlip = ([x, l, c, r, X, C]: Lin): Lin => [x, -l, c, r, X, C];
/** 상수항의 부호를 잘못 옮긴 부등식 */
const constSlip = ([x, l, c, r, X, C]: Lin): Lin => [x, l, -c, r, X, C];
/** 음수로 나누면서 부등호를 뒤집지 않은 해 */
const keptRegion = (L: Lin | Parts, v: Frac | number = 0): Region => {
  const p = "A" in L ? L : parts(L);
  return single(p.rel, endAt(p, v));
};
/** 두 해의 공통부분이 있는가 */
const meets = (p: Region, r: Region) => meet(p, r).length > 0;
const up = (r: Rel) => r === ">" || r === "\\ge";
/**
 * 끝점의 조건 E (rel) t 를 문자에 대하여 풀다가 흔히 하는 잘못 하나와 그 결과.
 * 상수항이 있으면 그 부호를, 없으면 분모를 곱하는 것을, 그것도 없으면 음수로 나눌 때의 방향을 틀린다.
 */
function forLetterSlip(L: Lin, rel: Rel, t: Frac): [Region, string] {
  const { A, B, K } = parts(L);
  const [b, k, d] = A < 0 ? [-B, -K, -A] : [B, K, A];
  const rr = b < 0 ? flipRel(rel) : rel;
  if (k)
    return [
      single(rr, fdivN(fadd(fmul(F(d), t), F(k)), b)),
      "끝점의 조건을 $a$에 대하여 풀면서 상수항의 부호를 바꾸지 않고 옮겨",
    ];
  if (d !== 1)
    return [
      single(rr, fdivN(t, b)),
      `끝점의 조건에서 분모 $${d}$를 곱하는 것을 빠뜨려`,
    ];
  need(b < 0, "끝점의 조건을 푸는 데 틀릴 걸음이 없습니다.");
  return [
    single(rel, fdivN(t, b)),
    `음수 $${b}$로 나누면서 부등호의 방향을 바꾸지 않아`,
  ];
}
/**
 * 끝점의 조건 E (rel) t 를 문자에 대하여 풀다가 멈춘 상태 — 조건을 세우는 것은 앞 기준의 몫이므로
 * 이 기준 안에서 덜 한 상태(첫 걸음만 한 것)를 쓴다.
 */
function forLetterPartial(L: Lin, t: Frac | number): string {
  const { b, k, d } = endForm(L);
  const steps = (d !== 1 ? 1 : 0) + (k ? 1 : 0) + (b !== 1 ? 1 : 0);
  if (steps >= 2 && d !== 1)
    return `양변에 분모 $${d}$를 곱했으나 $a$의 범위를 끝까지 구하지 못했다.`;
  if (steps >= 2)
    return `상수항을 옮겼으나 $a$의 계수로 나누어 범위를 구하지 못했다.`;
  // 한 걸음으로 끝나는 꼴 — 경계값까지만 구한 상태
  return `$a$의 경계값 $${num(letterFor(L, t))}$은 구했으나 부등호의 방향과 등호를 정하지 못했다.`;
}
const endOf2 = (v: Frac, inside: boolean) => ({
  v: fv(v),
  t: num(v),
  in: inside,
});
const fdivN = (a: Frac, b: number) => F(a.n, a.d * b);
const flipRel = (r: Rel): Rel =>
  r === "<" ? ">" : r === ">" ? "<" : r === "\\le" ? "\\ge" : "\\le";

/**
 * letter-sign-reciprocal-end 의 a<0 갈래: 첫째 ax (>, ≥) p (p<0), 둘째는 아래 끝.
 * a>0 이면 두 해가 모두 아래 끝, a=0 이면 0 (>, ≥) p 가 늘 참이라 정수가 끝없이 많다.
 */
function negative(p: number, rel: Rel, L2: Lin, count: number) {
  need(up(rel) && isUp(L2) && p < 0, "a<0 갈래의 꼴이 아닙니다.");
  const t = endAt(L2);
  // 둘째 부등식의 해에 속하는 가장 작은 정수
  const m = closed(L2) || t.d !== 1 ? Math.ceil(fv(t)) : fv(t) + 1;
  const top = m + count - 1;
  need(top >= 2, "끝점의 범위가 1보다 커야 합니다.");
  const want = Array.from({ length: count }, (_, i) => m + i);
  const fr = flip(rel);
  const open = strict(fr);
  const q = -p;
  // open: top < q/(-a) ≤ top+1 → -q/top < a ≤ -q/(top+1). closed: top ≤ q/(-a) < top+1 → -q/top ≤ a < -q/(top+1)
  const r: Region = [
    { lo: endOf2(F(-q, top), !open), hi: endOf2(F(-q, top + 1), open) },
  ];
  const R2 = xRegion(L2);
  const probe = fsweep(
    [F(-q, top), F(-q, top + 1), F(0)],
    (v) =>
      v.n < 0 && ints(meet(single(fr, fdiv(F(p), v)), R2)).length === count,
  );
  need(regionT(probe) === regionT(r), "범위가 맞지 않습니다.");
  const [l1, l2] = open ? ["<", "\\le "] : ["\\le ", "<"];
  const E = `-\\dfrac{${q}}{a}`;
  return {
    branch: open ? "음수 a · 끝점을 포함하지 않음" : "음수 a · 끝점을 포함",
    slots: [`ax${rs(rel)}${p}`, linT(L2), count],
    answer: aT(r),
    steps: [
      solveT(L2, "둘째 부등식"),
      `$a>0$이면 첫째 부등식의 양변을 양수 $a$로 나누어 $x${rs(rel)}${E}$이므로, 두 해가 모두 아래 끝만 있어 공통부분에 속하는 정수가 끝없이 많다. $a=0$이면 첫째 부등식은 $0${rs(rel)}${p}$가 되어 모든 실수 $x$에 대하여 성립하므로, 공통부분은 둘째 부등식의 해 전체이고 정수가 끝없이 많다. 따라서 $a<0$이어야 한다.`,
      `$a<0$이므로 첫째 부등식 $ax${rs(rel)}${p}$의 양변을 음수 $a$로 나누면 부등호의 방향이 바뀌어 $x${rs(fr)}${E}$이다.`,
      `둘째 부등식의 해에 속하는 정수는 작은 것부터 $${m}, ${m + 1}, ${m + 2}, \\cdots$이므로, 정수 $x$가 $${count}$개이려면 공통부분에 속하는 정수가 $${listT(want)}$이어야 한다. 곧 $${top}$은 첫째 부등식의 해에 속하고 $${top + 1}$은 속하지 않아야 하므로 $${top}${l1}${E}${l2}${top + 1}$이다.`,
      `$${top}${l1}${E}$의 양변에 양수 $-a$를 곱하면 $${cx(-top, "a")}${l1}${q}$이므로 $a${open ? ">" : "\\ge "}${num(F(-q, top))}$이고, $${E}${l2}${top + 1}$의 양변에 양수 $-a$를 곱하면 $${q}${l2}${cx(-(top + 1), "a")}$이므로 $a${open ? "\\le " : "<"}${num(F(-q, top + 1))}$이다.`,
      `따라서 구하는 범위는 ${aT(r)}이다.`,
    ],
  };
}

/* ── 문항 ───────────────────────────────────────────────────────────────── */

export const i24: HighLessonSpecs = {
  lesson: "HC10224",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "system-given-common-part",
      format: "객관식",
      difficulty: "기본",
      title: "공통부분이 주어진 연립일차부등식의 두 상수",
      ability: "calculation",
      plan: "두 부등식을 각각 풀어 끝점을 상수의 식으로 나타내고, 해의 방향을 보고 주어진 해의 왼쪽 끝과 오른쪽 끝에 짝지어 상수를 구한다.",
      why: "끝점의 식을 주어진 끝점과 같게 놓는 일을 두 번 하면 된다.",
      concepts: [1],
      pre: [SYSTEM, GIVEN, LETTER],
      prompt: `연립부등식 ${SYS}의 해가 $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
      args: [
        [[3, 1, -2, ">", 1, 0], [1, -1, 0, "\\le", -1, 5], 4, 3, 4],
        [[1, 1, 0, "\\ge", 3, -4], [2, -1, 1, ">", 1, 0], 2, -1, 3],
        [[4, -1, 0, "<", 1, 2], [1, 1, 3, "\\ge", -1, 0], 7, -5, 2],
        [[2, -2, 1, ">", 5, -2], [3, -1, 0, "\\ge", 1, 4], 3, -10, 1],
        [[1, -1, -1, "\\le", -2, 0], [5, -1, 0, ">", 2, -3], -4, -6, 0],
      ] as [L1: Lin, L2: Lin, a: number, b: number, under: number][],
      make(L1: Lin, L2: Lin, a: number, b: number, under: number) {
        const [e1, e2] = [endAt(L1, a), endAt(L2, b)];
        const r = meet(xRegion(L1, a), xRegion(L2, b));
        need(
          r.length === 1 && !!r[0].lo && !!r[0].hi && isUp(L1) !== isUp(L2),
          "양쪽이 막힌 해가 아닙니다.",
        );
        const box = ivT(r[0]);
        const v = a + b;
        /** 잘못 구한 a, b 와 그 합을 보이는 오답 */
        const slip = (a2: Frac, b2: Frac, why: string): [Frac, string] => [
          fadd(a2, b2),
          `${why} $a=${num(a2)}$, $b=${num(b2)}$로 구해 $a+b=${num(a2)}${b2.n < 0 ? "" : "+"}${num(b2)}=${num(fadd(a2, b2))}$을 답으로 골랐다.`,
        ];
        const list: [Frac, string][] = [
          slip(
            letterFor(L1, e2),
            letterFor(L2, e1),
            `두 부등식의 끝점을 주어진 해의 끝점과 거꾸로 짝지어 $${endT(L1, "a")}=${num(e2)}$, $${endT(L2, "b")}=${num(e1)}$으로 놓고`,
          ),
          slip(F(-a), F(b), "상수 $a$가 든 항을 이항하면서 부호를 바꾸지 않아"),
          slip(F(a), F(-b), "상수 $b$가 든 항을 이항하면서 부호를 바꾸지 않아"),
          ...(L1[2]
            ? [
                slip(
                  letterFor(constSlip(L1), e1),
                  F(b),
                  "첫째 부등식의 상수항을 이항하면서 부호를 바꾸지 않아",
                ),
              ]
            : []),
          ...(L2[2]
            ? [
                slip(
                  F(a),
                  letterFor(constSlip(L2), e2),
                  "둘째 부등식의 상수항을 이항하면서 부호를 바꾸지 않아",
                ),
              ]
            : []),
          slip(
            F(-a),
            F(-b),
            "두 상수가 든 항을 이항하면서 모두 부호를 바꾸지 않아",
          ),
          ...[
            [L1, e1, "첫째"],
            [L2, e2, "둘째"],
          ].flatMap(([L, e, which]) => {
            const { A, B, K } = parts(L as Lin);
            const got = fdivN(fsub(e as Frac, F(K)), B);
            return A === 1
              ? []
              : [
                  which === "첫째"
                    ? slip(
                        got,
                        F(b),
                        "첫째 부등식을 정리한 뒤 $x$의 계수로 나누는 것을 빠뜨려",
                      )
                    : slip(
                        F(a),
                        got,
                        "둘째 부등식을 정리한 뒤 $x$의 계수로 나누는 것을 빠뜨려",
                      ),
                ];
          }),
        ];
        return {
          branch: isUp(L1) ? "첫째가 왼쪽 끝" : "첫째가 오른쪽 끝",
          slots: [linT(L1, "a"), linT(L2, "b"), box],
          answer: `$${v}$`,
          steps: [
            solveT(L1, "첫째 부등식", "a"),
            solveT(L2, "둘째 부등식", "b"),
            `첫째 부등식의 해는 $${solT(L1, "a")}$ 꼴이므로 그 끝점은 주어진 해의 ${isUp(L1) ? "왼쪽" : "오른쪽"} 끝 $${num(e1)}$와 같고, 둘째 부등식의 끝점은 ${isUp(L2) ? "왼쪽" : "오른쪽"} 끝 $${num(e2)}$와 같다.`,
            `$${endT(L1, "a")}=${num(e1)}$에서 $a=${a}$이고, $${endT(L2, "b")}=${num(e2)}$에서 $b=${b}$이다.`,
            `따라서 $a+b=${sumT(a, b)}=${v}$이다.`,
          ],
          wrong: ordered(v, list, under),
        };
      },
      check([t1, t2, given]) {
        const { a, b } = twoLetters(t1, t2, solve([given]));
        return res(plus(a, b), [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "system-has-solution-range",
      format: "객관식",
      difficulty: "기본",
      title: "연립일차부등식이 해를 갖도록 하는 상수의 범위",
      ability: "understanding",
      plan: "두 부등식을 풀어 한쪽 끝점을 상수의 식으로 나타내고, 두 해가 겹치도록 끝점의 크기를 비교한다. 끝점이 같을 때는 두 부등식에 모두 등호가 있는지로 정한다.",
      why: "끝점의 크기를 비교하는 부등식 하나를 세우고 끝점이 같은 경우를 한 번 따지면 된다.",
      concepts: [2],
      pre: [SYSTEM, LETTER, SOLVE],
      prompt: `연립부등식 ${SYS}의 해가 존재하도록 하는 상수 $a$의 값의 범위는?`,
      args: [
        [
          [2, -1, 0, "\\ge", 1, 1],
          [3, 0, -1, "\\le", 1, 7],
        ],
        [
          [1, 1, 0, ">", 3, 0],
          [2, 0, 1, "\\ge", 1, -1],
        ],
        [
          [3, -2, 0, "<", 1, 4],
          [5, 0, 0, ">", 2, 9],
        ],
        [
          [1, -1, 2, "\\le", 3, 0],
          [4, 0, -3, "<", 1, 3],
        ],
        [
          [2, 1, -3, "\\ge", 4, 0],
          [1, 0, 4, "\\ge", -1, 0],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        need(isUp(L1) !== isUp(L2), "두 해가 마주 보아야 합니다.");
        const t = endAt(L2);
        const R2 = xRegion(L2);
        const has = (L: Lin, v: Frac) => meets(xRegion(L, v), R2);
        const range = (L: Lin, test = (v: Frac) => has(L, v)) =>
          fsweep([letterFor(L, t)], test);
        const r = range(L1);
        const answer = aT(r);
        const both = closed(L1) && closed(L2);
        const lower = isUp(L1);
        const rel: Rel = lower ? (both ? "\\le" : "<") : both ? "\\ge" : ">";
        const solved = solveForLetter(L1, rel, t);
        /** 잘못 옮긴 부등식의 끝점으로 세운 조건 */
        const endCond = (S: Lin) =>
          `끝점을 $${endT(S)}$로 보고 $${endT(S)}${rs(rel)}${num(t)}$를 풀었다.`;
        const slips: [string, string][] = [
          [
            aT(toggled(r)),
            "두 끝점이 같을 때 해가 있는지를 거꾸로 따져 등호를 잘못 정했다.",
          ],
          [
            aT(range(L1, (v) => !has(L1, v))),
            "두 해의 공통부분이 없을 조건을 구해 부등호의 방향이 반대가 되었다.",
          ],
          [
            aT(range(letterSlip(L1))),
            `상수 $a$가 든 항을 이항하면서 부호를 바꾸지 않아 ${endCond(letterSlip(L1))}`,
          ],
          ...(L1[2]
            ? [
                [
                  aT(range(constSlip(L1))),
                  `첫째 부등식의 상수항을 이항하면서 부호를 바꾸지 않아 ${endCond(constSlip(L1))}`,
                ] as [string, string],
              ]
            : []),
          ...(parts(L1).A < 0
            ? [
                [
                  aT(
                    fsweep([letterFor(L1, t)], (v) =>
                      meets(keptRegion(L1, v), R2),
                    ),
                  ),
                  "음수로 나누면서 부등호의 방향을 바꾸지 않았다.",
                ] as [string, string],
              ]
            : []),
          [
            aT(toggled(range(L1, (v) => !has(L1, v)))),
            "공통부분이 없을 조건을 구하고, 두 끝점이 같을 때의 등호도 거꾸로 따졌다.",
          ],
        ];
        return {
          branch: both ? "두 끝점 모두 포함" : "한쪽 끝점이 빠짐",
          slots: [linT(L1), linT(L2)],
          answer,
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `두 해가 겹치려면 $${endT(L1)}$가 $${num(t)}$보다 ${lower ? (both ? "작거나 같아야" : "작아야") : both ? "크거나 같아야" : "커야"} 한다. 두 끝점이 같으면 ${both ? `두 부등식에 모두 등호가 있어 $x=${num(t)}$가 해가 되므로 같아도 된다` : `${closed(L1) ? "둘째" : "첫째"} 부등식에 등호가 없어 공통부분이 없으므로 같으면 안 된다`}.`,
            solved.text,
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([t1, t2]) {
        const r = aRange([t1, t2], (s) => s.length > 0);
        return res(writeRegion(r, "a"), [endOf(t2)]);
      },
    }),
    spec({
      key: "single-point-solution-letter",
      format: "단답형",
      difficulty: "기본",
      title: "해가 오직 한 개인 연립일차부등식의 상수",
      ability: "understanding",
      plan: "두 부등식의 해가 서로 반대쪽으로 열려 있고 모두 끝점을 포함함을 보고, 두 끝점이 같을 때 해가 하나뿐임을 이용해 상수를 구한다.",
      why: "해가 하나뿐인 경우를 끝점이 같은 경우로 옮기면 일차방정식 하나가 된다.",
      concepts: [2],
      pre: [SYSTEM, ON_LINE, LETTER],
      prompt: `연립부등식 ${SYS}의 해가 오직 한 개일 때, 상수 $a$의 값을 구하시오.`,
      args: [
        [
          [3, -1, 0, "\\ge", 1, 2],
          [1, 0, 5, "\\ge", 3, -1],
        ],
        [
          [1, 2, 0, "\\le", 4, 1],
          [2, 0, 3, "\\le", 1, 0],
        ],
        [
          [5, -1, 0, "\\le", 2, 3],
          [4, 0, -1, "\\ge", 2, 3],
        ],
        [
          [1, 1, 0, "\\ge", 4, -2],
          [1, 0, 6, "\\le", 3, 0],
        ],
        [
          [2, -1, 4, "\\le", 5, 0],
          [3, 0, 2, "\\le", 1, -2],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        need(
          isUp(L1) !== isUp(L2) && closed(L1) && closed(L2),
          "등호가 있고 마주 보는 두 해여야 합니다.",
        );
        const t = endAt(L2);
        const a = letterFor(L1, t);
        const r = meet(xRegion(L1, a), xRegion(L2));
        need(
          r.length === 1 && feq(F(r[0].lo!.v), F(r[0].hi!.v)),
          "한 점이 아닙니다.",
        );
        return {
          branch: isUp(L1) ? "문자가 왼쪽 끝" : "문자가 오른쪽 끝",
          slots: [linT(L1), linT(L2)],
          answer: `$${num(a)}$`,
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `두 해는 서로 반대쪽으로 열려 있고 두 부등식에 모두 등호가 있으므로, 두 끝점이 같을 때 공통부분이 $x=${num(t)}$ 하나뿐이다. 두 끝점이 다르면 해가 없거나 무수히 많다.`,
            `따라서 $${endT(L1)}=${num(t)}$에서 $a=${num(a)}$이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const list = [t1, t2].map(chain);
        const a = only(
          (letterCuts(list, "a", -20, 20, false) ?? grid(-20, 20, 6)).filter(
            (v) => pointOnly(solveRead(list, { a: v })),
          ),
        );
        return res(a, [endOf(t2)]);
      },
    }),
    spec({
      key: "price-total-count",
      format: "단답형",
      difficulty: "기본",
      title: "전체 금액의 범위로 정하는 물건 개수의 가짓수",
      ability: "problem_solving",
      plan: "한 물건의 개수를 x로 놓아 다른 물건의 개수를 나타내고, 전체 금액의 범위를 A≤B≤C 꼴의 부등식으로 세워 풀어 자연수를 센다.",
      why: "부등식 하나를 세워 각 변을 정리하고 자연수를 세면 된다.",
      concepts: [4],
      pre: [CHAIN, TWO_KINDS, WHOLE],
      prompt: `한 개에 $@$원인 사과와 한 개에 $@$원인 배를 합하여 $@$개 사려고 한다. 전체 금액이 $@$원 이상 $@$원 이하가 되도록 할 때, 살 수 있는 배의 개수는 모두 몇 가지인지 구하시오.`,
      args: [
        [500, 800, 15, 9000, 10000],
        [700, 1200, 20, 17000, 19600],
        [300, 1000, 12, 6000, 8000],
        [600, 900, 25, 18000, 20000],
        [400, 1500, 10, 8000, 13000],
      ] as [pa: number, pb: number, N: number, lo: number, hi: number][],
      make(pa: number, pb: number, N: number, lo: number, hi: number) {
        const g = pb - pa;
        const base = pa * N;
        const [l, u] = [F(lo - base, g), F(hi - base, g)];
        const z = ints([
          {
            lo: { v: fv(l), t: num(l), in: true },
            hi: { v: fv(u), t: num(u), in: true },
          },
        ]);
        need(
          z[0] >= 1 && z[z.length - 1] <= N - 1,
          "개수의 범위를 벗어납니다.",
        );
        return {
          branch: l.d === 1 ? "아래 끝이 자연수" : "아래 끝이 분수",
          slots: [pa, pb, N, lo, hi],
          answer: `$${z.length}$가지`,
          steps: [
            `배를 $x$개 산다고 하면 사과는 $(${N}-x)$개이므로 $${lo}\\le ${pa}(${N}-x)+${pb}x\\le ${hi}$이다.`,
            `괄호를 풀어 정리하면 $${lo}\\le ${base}+${g}x\\le ${hi}$이고, 각 변에서 $${base}$을 빼면 $${lo - base}\\le ${g}x\\le ${hi - base}$이다.`,
            `각 변을 $${g}$으로 나누면 $${num(l)}\\le x\\le ${num(u)}$이다.`,
            `$x$는 자연수이므로 $x=${listT(z)}$이고, 살 수 있는 배의 개수는 $${z.length}$가지이다.`,
          ],
        };
      },
      check([pa, pb, N, lo, hi]) {
        const [A, B, M, L, H] = [pa, pb, N, lo, hi].map(Number);
        const z = Array.from({ length: M + 1 }, (_, x) => x).filter((x) => {
          const cost = A * (M - x) + B * x;
          return L <= cost && cost <= H;
        });
        return res(z.length, [n(L - A * M, B - A), n(H - A * M, B - A)]);
      },
    }),
    spec({
      key: "common-part-one-side-range",
      format: "서술형",
      difficulty: "기본",
      title: "공통부분이 한 부등식의 해와 같을 때의 상수의 범위",
      ability: "reasoning",
      plan: "두 부등식의 해가 같은 쪽으로 열려 있으므로 공통부분은 더 안쪽 끝점에서 정해짐을 보고, 주어진 해가 나오도록 끝점의 크기를 비교한다. 끝점이 같을 때 공통부분이 주어진 해와 같은지를 따로 본다.",
      why: "같은 쪽으로 열린 두 해의 공통부분을 정하고 끝점이 같은 경우를 한 번 따지면 된다.",
      concepts: [2],
      pre: [SYSTEM, ON_LINE, LETTER],
      prompt: `연립부등식 ${SYS}의 해가 $@$일 때, 상수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [3, -1, 2, "\\ge", 1, 0],
          [1, 0, -4, ">", -1, 0],
        ],
        [
          [1, 1, 0, ">", 4, 0],
          [2, 0, 1, "\\le", 0, 7],
        ],
        [
          [4, -2, 0, "\\le", 2, 6],
          [5, 0, 3, "<", 2, 0],
        ],
        [
          [1, -1, -1, ">", 3, 0],
          [3, 0, 0, "<", 1, 4],
        ],
        [
          [5, 1, 0, ">", 2, 0],
          [2, 0, -3, "\\ge", 0, 1],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        need(isUp(L1) === isUp(L2), "같은 쪽으로 열린 해여야 합니다.");
        const t = endAt(L2);
        const R2 = xRegion(L2);
        const lower = isUp(L2);
        const within = (L: Lin, v: Frac) =>
          regionT(meet(xRegion(L, v), R2)) === regionT(R2);
        const r = fsweep([letterFor(L1, t)], (v) => within(L1, v));
        const answer = aT(r);
        // 끝점이 같아도 되는가: 주어진 해가 끝점을 포함하는데 첫째가 포함하지 않을 때만 안 된다.
        const eqOk = !(closed(L2) && !closed(L1));
        const rel: Rel = lower ? (eqOk ? "\\le" : "<") : eqOk ? "\\ge" : ">";
        const solved = solveForLetter(L1, rel, t);
        const slipR1 = aT(
          fsweep([letterFor(letterSlip(L1), t)], (v) =>
            within(letterSlip(L1), v),
          ),
        );
        apart(answer, slipR1, "첫째 줄의 오류");
        apart(answer, aT(toggled(r)), "둘째 줄의 오류");
        const [slipR3, slipWhy] = forLetterSlip(L1, rel, t);
        apart(answer, aT(slipR3), "셋째 줄의 오류");
        const near = lower ? "왼쪽" : "오른쪽";
        return {
          branch: eqOk ? "끝점이 같아도 됨" : "끝점이 같으면 안 됨",
          slots: [linT(L1), linT(L2), solT(L2)],
          answer,
          steps: [
            `두 부등식을 각각 풀어 해의 끝점을 견준다.`,
            [
              `${solveT(L1, "첫째 부등식")} ${solveT(L2, "둘째 부등식")}`,
              `두 부등식 가운데 하나만 풀었다.`,
              `$x$항을 우변으로, 나머지 항을 좌변으로 모아 정리해도 같은 끝점을 얻는다.`,
              `$a$가 든 항을 이항하면서 부호를 바꾸지 않아 범위를 ${slipR1}로 구했다.`,
            ],
            [
              `두 해가 모두 ${lower ? "오른쪽" : "왼쪽"}으로 열려 있으므로 공통부분은 끝점이 더 ${near === "왼쪽" ? "오른쪽" : "왼쪽"}에 있는 쪽의 해이다. 공통부분이 $${solT(L2)}$이려면 $${endT(L1)}$가 $${num(t)}$보다 ${lower ? (eqOk ? "작거나 같아야" : "작아야") : eqOk ? "크거나 같아야" : "커야"} 하고, 두 끝점이 같을 때 공통부분은 ${eqOk ? `$${solT(L2)}$ 그대로이므로 같아도 된다` : `$x=${num(t)}$를 포함하지 않아 주어진 해와 다르므로 같으면 안 된다`}.`,
              `끝점의 크기를 비교하는 식은 세웠으나 끝점이 같은 경우를 따지지 않았다.`,
              `경계인 $a$의 값을 넣어 공통부분을 직접 구해 보고 등호를 정해도 된다.`,
              `끝점이 같은 경우를 거꾸로 따져 범위를 ${aT(toggled(r))}로 구했다.`,
            ],
            [
              solved.text,
              forLetterPartial(L1, t),
              `$a$의 경계값 $${num(letterFor(L1, t))}$를 먼저 구하고 그 양쪽의 값을 넣어 범위를 정해도 된다.`,
              `${slipWhy} 범위를 ${aT(slipR3)}로 구했다.`,
            ],
            `따라서 상수 $a$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2, given]) {
        const want = solve([given]);
        const r = aRange([t1, t2], (s) => same(s, want));
        return res(writeRegion(r, "a"), [endOf(t1)], [endOf(t2)], endsOf(r));
      },
    }),
    spec({
      key: "natural-number-two-conditions",
      format: "서술형",
      difficulty: "기본",
      title: "두 조건을 함께 만족시키는 자연수",
      ability: "problem_solving",
      plan: "말로 된 두 조건을 각각 일차부등식으로 나타내 연립하고, 공통부분에서 자연수를 모두 찾는다. «크지 않다»는 등호를 포함한다.",
      why: "조건을 식으로 옮겨 연립부등식 하나를 풀면 된다.",
      concepts: [4],
      pre: [SYSTEM, NATURAL, APPLY],
      prompt: `자연수 $x$의 $@$배에서 $@$를 뺀 수는 $x$에 $@$를 더한 수보다 크고, $x$의 $@$배에 $@$를 더한 수는 $@$에서 $x$를 뺀 수보다 크지 않다. 이를 만족시키는 자연수 $x$를 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [3, 5, 7, 2, 3, 30],
        [4, 2, 9, 3, 1, 29],
        [5, 3, 10, 2, 5, 29],
        [2, 1, 8, 4, 2, 62],
        [6, 4, 6, 2, 1, 22],
      ] as [p: number, q: number, r: number, s: number, u: number, w: number][],
      make(p: number, q: number, r: number, s: number, u: number, w: number) {
        const [e1, e2] = [F(q + r, p - 1), F(w - u, s + 1)];
        need(e2.d === 1, "둘째 끝점이 자연수여야 오류가 갈립니다.");
        const pick = (lo: Frac, loIn: boolean, hi: Frac, hiIn: boolean) =>
          ints([{ lo: endOf2(lo, loIn), hi: endOf2(hi, hiIn) }]).filter(
            (v) => v >= 1,
          );
        const z = pick(e1, false, e2, true);
        const show = (list: number[]) => list.map((v) => `$${v}$`).join(", ");
        const answer = show(z);
        const slip1 = show(pick(e1, false, e2, false));
        const slip2 = show(pick(F(r - q, p - 1), false, e2, true));
        const low = Math.floor(fv(e1));
        need(low >= 1, "내림한 수가 자연수여야 합니다.");
        const slip3 = show(pick(F(low), true, e2, true));
        apart(answer, slip1, "첫째 줄의 오류");
        apart(answer, slip2, "둘째 줄의 오류");
        apart(answer, slip3, "셋째 줄의 오류");
        const [one, two] = [`${cx(p)}-${q}>x+${r}`, `${cx(s)}+${u}\\le ${w}-x`];
        return {
          branch: e1.d === 1 ? "첫째 끝점이 자연수" : "첫째 끝점이 분수",
          slots: [p, q, r, s, u, w],
          answer,
          steps: [
            [
              `두 조건을 식으로 나타내면 $${one}$, $${two}$이다. 둘째 조건의 «크지 않다»는 작거나 같다는 뜻이다.`,
              `두 조건 가운데 하나만 식으로 나타냈다.`,
              `두 조건을 하나씩 식으로 나타내고 바로 풀어 나가도 된다.`,
              `«크지 않다»를 «작다»로 읽어 둘째 조건을 등호 없이 세워 ${slip1}를 답으로 했다.`,
            ],
            [
              `$${one}$에서 ${p - 1 === 1 ? "" : `$${cx(p - 1)}>${q + r}$이므로 `}$x>${num(e1)}$이고, $${two}$에서 $${cx(s + 1)}\\le ${w - u}$이므로 $x\\le ${num(e2)}$이다.`,
              `두 부등식 가운데 하나만 풀었다.`,
              `$x$항을 오른쪽으로 모아 정리해도 같은 해를 얻는다.`,
              `첫째 식의 상수항을 이항하면서 부호를 바꾸지 않아 $${cx(p - 1)}>${r - q}$로 정리해 ${slip2}를 답으로 했다.`,
            ],
            `두 해의 공통부분은 $${num(e1)}<x\\le ${num(e2)}$이다.`,
            [
              `이 범위에 속하는 자연수는 $x=${listT(z)}$이다.`,
              `공통부분은 구했으나 자연수를 찾지 못했다.`,
              `공통부분을 수직선 위에 나타내고 그 안의 자연수를 찾아도 된다.`,
              `$x>${num(e1)}$에서 $${low}$도 해에 넣어 ${slip3}를 답으로 했다.`,
            ],
            `따라서 구하는 자연수 $x$는 ${answer}이다.`,
          ],
        };
      },
      check([p, q, r, s, u, w]) {
        const [P, Q, R, S, U, W] = [p, q, r, s, u, w].map(Number);
        const z = Array.from({ length: 500 }, (_, i) => i + 1).filter(
          (x) => P * x - Q > x + R && S * x + U <= W - x,
        );
        return res(
          z.map((v) => `$${v}$`).join(", "),
          [E(`${P}x-${Q}`), E(`${S}x+${U}`)],
          [n(Q + R, P - 1), n(W - U, S + 1)],
          [z[0], z[z.length - 1]],
        );
      },
    }),

    /* ── 응용 ── */
    spec({
      key: "integer-count-lower-letter",
      format: "객관식",
      difficulty: "응용",
      title: "정수인 해의 개수가 주어질 때 아래 끝점의 범위",
      ability: "reasoning",
      plan: "수만 있는 부등식의 해에서 가장 큰 정수를 찾아 공통부분에 들어갈 정수를 정하고, 들어갈 정수 가운데 가장 작은 것은 해에 속하고 그보다 1 작은 정수는 속하지 않도록 끝점의 범위를 정한다.",
      why: "들어갈 정수를 정하는 판단과 끝점의 등호를 정하는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개일 때, 상수 $a$의 값의 범위는?`,
      args: [
        [[2, -1, 0, ">", 1, 1], [3, 0, -2, "\\le", 1, 5], 3],
        [[3, 1, 0, "\\ge", 1, 2], [1, 0, 1, "<", 0, 5], 4],
        [[1, -1, 3, ">", -1, 0], [4, 0, 0, "<", 1, 6], 2],
        [[1, 1, 0, "\\le", 4, 0], [2, 0, -1, "\\le", 1, 1], 5],
        [[5, -1, -2, ">", 3, 0], [3, 0, 0, "\\le", 1, 9], 3],
      ] as [L1: Lin, L2: Lin, count: number][],
      make(L1: Lin, L2: Lin, count: number) {
        need(isUp(L1) && !isUp(L2), "문자가 아래 끝에 있어야 합니다.");
        const R2 = xRegion(L2);
        const t = endAt(L2);
        const m = closed(L2) || t.d !== 1 ? Math.floor(fv(t)) : fv(t) - 1;
        const low = m - count;
        const want = Array.from({ length: count }, (_, i) => low + 1 + i);
        const box = (lo: number, li: boolean, hi: number, hiIn: boolean) =>
          boxForLetter(L1, lo, li, hi, hiIn).region;
        const [loIn, hiIn] = closed(L1) ? [false, true] : [true, false];
        const solved = boxForLetter(L1, low, loIn, low + 1, hiIn);
        const exact = fsweep(
          [letterFor(L1, low), letterFor(L1, low + 1)],
          (v) => ints(meet(xRegion(L1, v), R2)).length === count,
        );
        need(
          regionT(exact) === regionT(solved.region),
          "끝점의 범위가 맞지 않습니다.",
        );
        const answer = aT(exact);
        const slips: [string, string][] = [
          [
            aT(box(low, !loIn, low + 1, !hiIn)),
            "끝점이 정수일 때 그 정수가 해에 속하는지를 거꾸로 따졌다.",
          ],
          [
            aT(solveForLetter(L1, closed(L1) ? "\\le" : "<", low + 1).region),
            `$${low + 1}$이 해에 속할 조건만 따지고 $${low}$가 해에 속하지 않을 조건을 빠뜨렸다.`,
          ],
          [
            aT(box(low + 1, loIn, low + 2, hiIn)),
            `둘째 부등식의 해에 속하는 가장 큰 정수를 $${m + 1}$로 잡아 $${low + 1}${closed(L1) ? "<" : "\\le "}${endT(L1)}${closed(L1) ? "\\le " : "<"}${low + 2}$로 세웠다.`,
          ],
          [aT(box(low, true, low + 1, true)), "두 끝을 모두 등호로 썼다."],
          [aT(box(low, false, low + 1, false)), "두 끝에서 모두 등호를 뺐다."],
        ];
        const [l1, l2] = closed(L1) ? ["<", "\\le "] : ["\\le ", "<"];
        return {
          branch: closed(L1) ? "끝점을 포함" : "끝점을 포함하지 않음",
          slots: [linT(L1), linT(L2), count],
          answer,
          steps: [
            solveT(L2, "둘째 부등식"),
            solveT(L1, "첫째 부등식"),
            `둘째 부등식의 해에 속하는 정수는 큰 것부터 $${m}, ${m - 1}, ${m - 2}, \\cdots$이므로, 정수 $x$가 $${count}$개이려면 공통부분에 속하는 정수가 $${listT(want)}$이어야 한다.`,
            `곧 $${low + 1}$은 첫째 부등식의 해에 속하고 $${low}$는 속하지 않아야 하므로 $${low}${l1}${endT(L1)}${l2}${low + 1}$이다.`,
            ...(solved.text ? [solved.text] : []),
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([t1, t2, count]) {
        const k = Number(count);
        const r = aRange([t1, t2], (s) => integers(s).length === k);
        return res(writeRegion(r, "a"), [endOf(t2)]);
      },
    }),
    spec({
      key: "chairs-student-range",
      format: "객관식",
      difficulty: "응용",
      title: "의자에 나누어 앉는 학생 수의 범위",
      ability: "problem_solving",
      plan: "의자의 수를 x로 놓아 학생 수를 나타내고, 마지막 의자에 앉는 학생이 1명 이상 몇 명 이하인 것을 A<B≤C 꼴의 부등식으로 세운다. 의자의 수는 자연수이므로 그 값마다 학생 수를 구한다.",
      why: "마지막 의자의 인원을 부등식으로 옮기는 판단과 자연수를 고르는 판단이 있다.",
      concepts: [4],
      pre: [CHAIN, APPLY, WHOLE],
      prompt: `학생들이 긴 의자에 나누어 앉으려고 한다. 한 의자에 $@$명씩 앉으면 $@$명이 앉지 못하고, 한 의자에 $@$명씩 앉으면 아무도 앉지 않는 의자가 $@$개 생긴다. 학생 수가 될 수 있는 수를 모두 나열한 것은? (단, 한 의자에 $@$명씩 앉을 때 학생이 앉은 의자 가운데 마지막 의자에는 $1$명 이상이 앉고, 나머지 의자에는 모두 $@$명씩 앉는다.)`,
      args: [
        [4, 5, 6, 2],
        [5, 3, 7, 1],
        [3, 8, 5, 3],
        [6, 4, 8, 2],
        [4, 7, 7, 1],
      ] as [p1: number, m: number, p2: number, k: number][],
      make(p1: number, m: number, p2: number, k: number) {
        const D = p2 - p1;
        const [lo, hi] = [F(m + p2 * k, D), F(m + p2 * (k + 1), D)];
        const xsOf = (a: Frac, aIn: boolean, b: Frac, bIn: boolean) =>
          ints([{ lo: endOf2(a, aIn), hi: endOf2(b, bIn) }]);
        const xs = xsOf(lo, true, hi, false);
        need(xs.length >= 2 && xs[0] > k + 1, "의자의 수가 모자랍니다.");
        const people = (list: number[], c = m) => list.map((x) => p1 * x + c);
        const show = (vs: number[]) => vs.map((v) => `$${v}$`).join(", ");
        const s = people(xs);
        const answer = show(s);
        /** 의자의 수 목록과 학생 수의 식으로 만든 오답: 처음과 끝의 학생 수를 계산으로 보인다. */
        const slip = (
          list: number[],
          why: string,
          f: (x: number) => [string, number] = (x) => [
            `${p1}\\times ${x}+${m}`,
            p1 * x + m,
          ],
        ): [string, string] => {
          if (!list.length) return ["", ""];
          const shown = (x: number) => {
            const [e, v] = f(x);
            return `$${e}=${v}$`;
          };
          const said =
            list.length > 1
              ? `${shown(list[0])}부터 ${shown(list[list.length - 1])}까지`
              : shown(list[0]);
          return [
            show(list.map((x) => f(x)[1])),
            `${why} 학생 수를 ${said}로 구했다.`,
          ];
        };
        const slips: [string, string][] = [
          slip(
            xsOf(lo, true, hi, true),
            `마지막 의자에 아무도 앉지 않는 경우까지 넣어 $x\\le ${num(hi)}$로 보고`,
          ),
          slip(
            xsOf(F(m, D), true, F(m + p2, D), false),
            `아무도 앉지 않는 의자의 수를 빼지 않고 $${p2}(x-1)<${p1}x+${m}\\le ${p2}x$로 세워`,
          ),
          ...(lo.d !== 1
            ? [
                slip(
                  xsOf(F(Math.floor(fv(lo))), true, hi, false),
                  `$x\\ge ${num(lo)}$에서 가장 작은 자연수를 $${Math.floor(fv(lo))}$로 잡아`,
                ),
              ]
            : []),
          ...(hi.d !== 1
            ? [
                slip(
                  xsOf(lo, true, F(Math.ceil(fv(hi))), true),
                  `$x<${num(hi)}$에서 가장 큰 자연수를 $${Math.ceil(fv(hi))}$로 잡아`,
                ),
              ]
            : []),
          slip(
            xs,
            `마지막 의자에도 $${p2}$명이 앉는다고 보고 $${p2}(x-${k})$명으로 놓아`,
            (x) => [`${p2}\\times (${x}-${k})`, p2 * (x - k)],
          ),
          slip(
            xsOf(F(m + p2 * (k - 1), D), true, F(m + p2 * k, D), false),
            `학생이 앉은 의자의 수를 한 개 많게 잡아 $${p2}(x-${k})<${p1}x+${m}\\le ${p2}(x-${k - 1})$로 세워`,
          ),
          slip(
            xsOf(lo, false, hi, false),
            `마지막 의자에 $${p2}$명이 모두 앉는 경우를 빼 $x>${num(lo)}$로 보고`,
          ),
          slip(
            xsOf(F(p2 * k - m, D), true, F(p2 * (k + 1) - m, D), false),
            `앉지 못한 학생 수를 더하지 않고 빼서 $(${p1}x-${m})$명으로 놓아`,
            (x) => [`${p1}\\times ${x}-${m}`, p1 * x - m],
          ),
        ].filter(([v]) => v.length > 0);
        return {
          branch: lo.d === 1 ? "아래 끝이 자연수" : "아래 끝이 분수",
          slots: [p1, m, p2, k, p2, p2],
          answer,
          steps: [
            `의자의 수를 $x$라 하면 학생 수는 $(${p1}x+${m})$명이다.`,
            `한 의자에 $${p2}$명씩 앉으면 학생이 앉은 의자는 $(x-${k})$개이고, 그중 마지막 의자에는 $1$명 이상 $${p2}$명 이하가 앉으므로 $${p2}(x-${k + 1})<${p1}x+${m}\\le ${p2}(x-${k})$이다.`,
            `$${p2}(x-${k + 1})<${p1}x+${m}$에서 $${cx(D)}<${m + p2 * (k + 1)}$이므로 $x<${num(hi)}$이고, $${p1}x+${m}\\le ${p2}(x-${k})$에서 $${m + p2 * k}\\le ${cx(D)}$이므로 $x\\ge ${num(lo)}$이다.`,
            `$x$는 자연수이므로 $x=${listT(xs)}$이다.`,
            `따라서 학생 수가 될 수 있는 수는 ${xs.map((x) => `$${p1}\\times ${x}+${m}=${p1 * x + m}$`).join(", ")}에서 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([p1, m, p2, k, p2b, p2c]) {
        const [P1, M, P2, K] = [p1, m, p2, k].map(Number);
        need(Number(p2b) === P2 && Number(p2c) === P2, "인원이 다릅니다.");
        const xs = Array.from({ length: 400 }, (_, i) => i + 1).filter((x) => {
          const s = P1 * x + M;
          return x - K >= 1 && P2 * (x - K - 1) + 1 <= s && s <= P2 * (x - K);
        });
        return res(xs.map((x) => `$${P1 * x + M}$`).join(", "), [
          xs[0],
          xs[xs.length - 1],
        ]);
      },
    }),
    spec({
      key: "chain-with-letters-given-solution",
      format: "단답형",
      difficulty: "응용",
      title: "A<B≤C 꼴의 부등식에 든 두 상수",
      ability: "calculation",
      plan: "A<B≤C 꼴을 두 부등식 A<B, B≤C로 나누어 각각 풀고, 해의 방향을 보고 주어진 해의 끝점과 짝지어 두 상수를 구한다.",
      why: "부등식을 둘로 나누는 판단과 끝점을 짝짓는 판단이 있다.",
      concepts: [1],
      pre: [CHAIN, GIVEN, LETTER],
      prompt: `부등식 $@$의 해가 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
      args: [
        [[1, 1, 0, "<", 3, -1], "\\le", [2, 1, 0], -3, 3],
        [[2, -1, 0, "\\le", 1, 3], "<", [4, 1, 0], -1, 6],
        [[3, 1, 0, "<", 1, -2], "\\le", [2, 1, 0], -8, 1],
        [[1, -1, 0, "\\le", 3, 1], "<", [1, 1, 0], 3, 11],
        [[4, 1, 0, "<", 2, 5], "\\le", [5, -1, 0], -3, -2],
      ] as [
        left: Lin,
        rel: Rel,
        right: readonly [x: number, l: number, c: number],
        a: number,
        b: number,
      ][],
      make(
        left: Lin,
        rel: Rel,
        right: readonly [number, number, number],
        a: number,
        b: number,
      ) {
        const [, , , , xm, cm] = left;
        const mid = linT([xm, 0, cm, "<", 0, 0]).split("<")[0];
        const rightT = linT(
          [right[0], right[1], right[2], "<", 0, 0],
          "b",
        ).split("<")[0];
        const P1 = parts(left);
        const P2: Parts = {
          A: xm - right[0],
          B: right[1],
          K: right[2] - cm,
          rel,
        };
        const t1 = linT(left);
        const t2 = `${mid}${rs(rel)}${rightT}`;
        const [e1, e2] = [endAt(P1, a), endAt(P2, b)];
        const r = meet(xRegion(P1, a), xRegion(P2, b));
        need(
          r.length === 1 && !!r[0].lo && !!r[0].hi && isUp(P1) !== isUp(P2),
          "양쪽이 막힌 해가 아닙니다.",
        );
        return {
          branch: isUp(P1)
            ? "왼쪽 부등식이 왼쪽 끝"
            : "왼쪽 부등식이 오른쪽 끝",
          slots: [`${t1}${rs(rel)}${rightT}`, ivT(r[0])],
          answer: `$${a * b}$`,
          steps: [
            `주어진 부등식은 두 부등식 $${t1}$, $${t2}$를 함께 만족시키는 것이다.`,
            solveText(t1, P1, "부등식"),
            solveText(t2, P2, "부등식", "b"),
            `두 해의 공통부분이 $${ivT(r[0])}$이므로 $${endT(P1)}=${num(e1)}$에서 $a=${a}$이고, $${endT(P2, "b")}=${num(e2)}$에서 $b=${b}$이다.`,
            `따라서 $ab=${a}\\times ${b < 0 ? `(${b})` : b}=${a * b}$이다.`,
          ],
        };
      },
      check([text, given]) {
        const [t1, t2] = pieces(text);
        const { a, b } = twoLetters(t1, t2, solve([given]));
        return res(times(a, b), [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "both-ends-letter-no-solution",
      format: "단답형",
      difficulty: "응용",
      title: "두 끝점이 모두 상수의 식인 연립부등식의 해가 없을 조건",
      ability: "reasoning",
      plan: "두 부등식을 풀어 두 끝점을 모두 상수의 식으로 나타내고, 아래 끝이 위 끝보다 크거나 같아 공통부분이 없도록 하는 부등식을 상수에 대하여 푼다. 끝점이 같을 때는 등호로 정한다.",
      why: "어느 쪽이 아래 끝인지 정하는 판단과 끝점이 같을 때를 따지는 판단이 있다.",
      concepts: [2],
      pre: [SYSTEM, LETTER, SOLVE],
      prompt: `연립부등식 ${SYS}의 해가 없도록 하는 상수 $a$의 값의 범위를 구하시오.`,
      args: [
        [
          [3, -2, 1, "\\ge", 2, 0],
          [2, -1, 0, "<", 1, 3],
        ],
        [
          [3, -1, 0, ">", 1, 2],
          [1, -2, 0, "\\le", 0, 1],
        ],
        [
          [2, -1, 0, "\\ge", 1, 0],
          [4, -3, 0, "\\le", 2, 2],
        ],
        [
          [1, 1, 0, ">", 3, 0],
          [3, -2, 0, "\\ge", 2, 3],
        ],
        [
          [2, -1, -1, "\\le", -1, 0],
          [1, -1, 0, ">", 0, 2],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        need(isUp(L1) !== isUp(L2), "두 해가 마주 보아야 합니다.");
        const [low, high] = isUp(L1) ? [L1, L2] : [L2, L1];
        const both = closed(L1) && closed(L2);
        const solved = compareForLetter(low, both ? ">" : "\\ge", high);
        const { b: b1, k: k1, d: d1 } = endFormOf(low);
        const { b: b2, k: k2, d: d2 } = endFormOf(high);
        const cut = F(d1 * k2 - d2 * k1, d2 * b1 - d1 * b2);
        const r = fsweep([cut], (v) => !meets(xRegion(L1, v), xRegion(L2, v)));
        need(regionT(r) === regionT(solved.region), "범위가 맞지 않습니다.");
        return {
          branch: both ? "두 끝점 모두 포함" : "한쪽 끝점이 빠짐",
          slots: [linT(L1), linT(L2)],
          answer: aT(r),
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `해가 없으려면 아래 끝 $${endT(low)}$가 위 끝 $${endT(high)}$보다 ${both ? "커야 한다. 두 끝점이 같으면 두 부등식에 모두 등호가 있어 그 점 하나가 해가 되기 때문이다" : "크거나 같아야 한다. 두 끝점이 같아도 한쪽에 등호가 없어 공통부분이 없기 때문이다"}.`,
            solved.text,
            `따라서 구하는 범위는 ${aT(r)}이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const r = aRange([t1, t2], (s) => s.length === 0);
        return res(writeRegion(r, "a"), [endOf(t1), endOf(t2)]);
      },
    }),
    spec({
      key: "plan-cost-comparison",
      format: "서술형",
      difficulty: "응용",
      title: "세 요금제 가운데 한 요금제가 가장 적게 드는 이용 횟수",
      ability: "problem_solving",
      plan: "이용 횟수를 x로 놓아 세 요금을 x의 식으로 나타내고, 한 요금이 다른 두 요금보다 모두 적다는 조건을 연립부등식으로 세워 풀어 자연수를 센다. 요금이 같은 경우는 넣지 않는다.",
      why: "두 비교를 각각 부등식으로 세우는 판단과 같은 경우를 빼는 판단이 있다.",
      concepts: [4],
      pre: [SYSTEM, CHEAPER, WHOLE],
      prompt: `한 달 이용 요금이 A 요금제는 $1$회에 $@$원, B 요금제는 기본 요금 $@$원에 $1$회에 $@$원, C 요금제는 기본 요금 $@$원에 $1$회에 $@$원이다. 한 달에 $x$회 이용할 때, B 요금제의 요금이 A 요금제와 C 요금제의 요금보다 모두 적게 되도록 하는 자연수 $x$의 개수를 구하고, 그 과정을 서술하시오.`,
      args: [
        [3000, 10000, 2000, 25000, 1000],
        [5000, 12000, 3000, 30000, 1500],
        [4000, 15000, 2500, 41000, 500],
        [6000, 20000, 3500, 50000, 1000],
        [2500, 8000, 1500, 24000, 500],
      ] as [h: number, f: number, g: number, F2: number, G: number][],
      make(h: number, f: number, g: number, F2: number, G: number) {
        const [e1, e2] = [F(f, h - g), F(F2 - f, g - G)];
        need(e1.d === 1 && e2.d === 1, "끝점이 자연수여야 오류가 갈립니다.");
        const [lo, hi] = [fv(e1), fv(e2)];
        const count = hi - lo - 1;
        need(count >= 2, "자연수가 모자랍니다.");
        apart(`${count}`, `${hi - 1}`, "첫째 줄의 오류");
        apart(`${count}`, `${count + 1}`, "둘째 줄의 오류");
        return {
          branch: count % 2 ? "개수가 홀수" : "개수가 짝수",
          slots: [h, f, g, F2, G],
          answer: `$${count}$`,
          steps: [
            `한 달에 $x$회 이용할 때 요금은 A 요금제가 $${h}x$원, B 요금제가 $(${f}+${g}x)$원, C 요금제가 $(${F2}+${G}x)$원이다.`,
            [
              `B 요금제의 요금이 A 요금제의 요금보다 적으려면 $${f}+${g}x<${h}x$이고, $${h - g}x>${f}$이므로 $x>${lo}$이다.`,
              `B 요금제와 A 요금제의 요금을 비교하는 식은 세웠으나 풀지 못했다.`,
              `요금이 같아지는 $x=${lo}$를 먼저 구하고 그보다 클 때 B 요금제의 요금이 더 적음을 확인해도 된다.`,
              `기본 요금을 빠뜨려 $${g}x<${h}x$로 세워 $x>0$으로 보고 개수를 $${hi - 1}$로 구했다.`,
            ],
            [
              `B 요금제의 요금이 C 요금제의 요금보다 적으려면 $${f}+${g}x<${F2}+${G}x$이고, $${g - G}x<${F2 - f}$이므로 $x<${hi}$이다.`,
              `B 요금제와 C 요금제의 요금을 비교하는 식은 세웠으나 풀지 못했다.`,
              `요금이 같아지는 $x=${hi}$를 먼저 구하고 그보다 작을 때 B 요금제의 요금이 더 적음을 확인해도 된다.`,
              `요금이 같은 경우도 넣어 $x\\le ${hi}$로 보고 개수를 $${count + 1}$로 구했다.`,
            ],
            `두 조건을 함께 만족시키는 범위는 $${lo}<x<${hi}$이다.`,
            [
              `$x$는 자연수이므로 $x=${count <= 5 ? listT(Array.from({ length: count }, (_, i) => lo + 1 + i)) : `${lo + 1}, ${lo + 2}, \\cdots, ${hi - 1}`}$이고, 그 개수는 $${hi - 1}-${lo + 1}+1=${count}$이다.`,
              `범위는 구했으나 자연수의 개수를 세지 못했다.`,
              `범위에 속하는 자연수를 모두 늘어놓고 세어도 된다.`,
              `$x>${lo}$에서 $${lo}$도 세어 개수를 $${count + 1}$로 구했다.`,
            ],
          ],
        };
      },
      check([h, f, g, F2, G]) {
        const [H, Fb, Gb, Fc, Gc] = [h, f, g, F2, G].map(Number);
        const z = Array.from({ length: 2000 }, (_, i) => i + 1).filter(
          (x) => Fb + Gb * x < H * x && Fb + Gb * x < Fc + Gc * x,
        );
        return res(
          z.length,
          [n(Fb, H - Gb)],
          [n(Fc - Fb, Gb - Gc)],
          [z.length],
        );
      },
    }),
    spec({
      key: "no-integer-solution-range",
      format: "서술형",
      difficulty: "응용",
      title: "정수인 해가 하나도 없도록 하는 상수의 범위",
      ability: "reasoning",
      plan: "수만 있는 부등식의 해에 속하는 가장 큰 정수 M을 찾고, M이 문자가 든 부등식의 해에 속하지 않으면 그보다 작은 정수도 속하지 않음을 이용해 끝점의 범위를 정한다. 끝점이 M과 같을 때는 등호로 정한다.",
      why: "따질 정수를 가장 큰 것 하나로 줄이는 판단과 끝점의 등호를 정하는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 존재하지 않도록 하는 상수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [3, -1, 0, ">", 1, 1],
          [2, 0, 1, "\\le", 0, 5],
        ],
        [
          [1, 1, 0, "\\le", 3, 0],
          [3, 0, 0, "<", 1, -4],
        ],
        [
          [4, -1, 2, "\\ge", 1, 0],
          [1, 0, 4, "<", -1, 6],
        ],
        [
          [5, 2, 0, ">", 2, 0],
          [2, 0, 5, "\\le", 1, 3],
        ],
        [
          [1, -3, 0, ">", -1, 0],
          [4, 0, -1, "<", 2, 6],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        need(isUp(L1) && !isUp(L2), "문자가 아래 끝에 있어야 합니다.");
        const R2 = xRegion(L2);
        const t = endAt(L2);
        const M = closed(L2) || t.d !== 1 ? Math.floor(fv(t)) : fv(t) - 1;
        const none = (L: Lin, v: Frac) => {
          const s = meet(xRegion(L, v), R2);
          return !s.length || ints(s).length === 0;
        };
        const rel: Rel = closed(L1) ? ">" : "\\ge";
        const solved = solveForLetter(L1, rel, M);
        const r = fsweep([letterFor(L1, M)], (v) => none(L1, v));
        need(regionT(r) === regionT(solved.region), "범위가 맞지 않습니다.");
        const answer = aT(r);
        const S = letterSlip(L1);
        const slip1 = aT(fsweep([letterFor(S, M)], (v) => none(S, v)));
        const slip2 = aT(toggled(r));
        const [slip3, why3] = forLetterSlip(L1, rel, F(M));
        apart(answer, slip1, "첫째 줄의 오류");
        apart(answer, slip2, "둘째 줄의 오류");
        apart(answer, aT(slip3), "셋째 줄의 오류");
        return {
          branch: closed(L1) ? "끝점을 포함" : "끝점을 포함하지 않음",
          slots: [linT(L1), linT(L2)],
          answer,
          steps: [
            [
              briefBoth([L2, "둘째", "a"], [L1, "첫째", "a"]),
              `두 부등식 가운데 하나만 풀었다.`,
              `$x$항을 우변으로 모아 풀어도 끝점이 같다.`,
              `$a$가 든 항의 부호를 바꾸지 않고 옮겨 범위를 ${slip1}로 구했다.`,
            ],
            `첫째 부등식의 해는 오른쪽으로 열려 있으므로 둘째 부등식의 해에서 가장 큰 정수만 보면 된다. 끝점이 그 정수와 같으면 그 정수는 해에 ${closed(L1) ? "속한다" : "속하지 않는다"}.`,
            [
              `$${solT(L2)}$에 속하는 가장 큰 정수 $${M}$이 첫째 부등식의 해에 속하지 않아야 하므로 $${endT(L1)}${rs(rel)}${M}$이다.`,
              `가장 큰 정수 $${M}$은 찾았으나 조건을 세우지 못했다.`,
              `경계값을 넣어 보고 등호를 정해도 된다.`,
              `끝점이 $${M}$과 같을 때를 거꾸로 따져 범위를 ${slip2}로 구했다.`,
            ],
            [
              solved.text,
              forLetterPartial(L1, M),
              `경계값 $${num(letterFor(L1, M))}$의 양쪽을 넣어 보아도 된다.`,
              `${why3} 범위를 ${aT(slip3)}로 구했다.`,
            ],
            `따라서 상수 $a$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const hi = solve([t2])[0].hi!;
        const near = Math.floor(size(hi.v));
        const top = !hi.in && size(hi.v) === near ? near - 1 : near;
        const r = aRange(
          [t1, t2],
          (s) => !s.length || integers(s).length === 0,
        );
        return res(
          writeRegion(r, "a"),
          [endOf(t1)],
          [endOf(t2), top],
          endsOf(r),
        );
      },
    }),

    /* ── 심화하 ── */
    spec({
      key: "solution-inside-interval",
      format: "객관식",
      difficulty: "심화하",
      title: "연립부등식의 해가 주어진 범위 안에 있을 조건",
      ability: "understanding",
      plan: "해가 존재할 조건과 해가 주어진 범위 안에 들 조건을 따로 세운다. 두 조건 모두 끝점이 같을 때 등호를 따져 정하고, 두 범위의 공통부분을 상수에 대하여 푼다.",
      why: "해가 존재할 조건과 범위 안에 들 조건을 함께 세우고, 두 끝에서 등호를 각각 따져야 한다.",
      concepts: [2],
      pre: [SYSTEM, ON_LINE, LETTER],
      prompt: `연립부등식 ${SYS}의 해가 존재하고, 그 해가 모두 부등식 $@$를 만족시키도록 하는 상수 $a$의 값의 범위는?`,
      args: [
        [
          [3, -1, 0, "\\ge", 1, 1],
          [2, 0, -1, "<", 0, 7],
          [-2, false],
        ],
        [
          [1, 1, 0, "<", 3, 0],
          [3, 0, 2, "\\le", 1, 8],
          [-1, true],
        ],
        [
          [2, -1, 3, "\\ge", -1, 0],
          [4, 0, 1, "\\le", 2, 5],
          [0, true],
        ],
        [
          [3, -4, 0, ">", 1, 0],
          [5, 0, 0, "<", 2, 6],
          [-3, false],
        ],
        [
          [4, 1, 0, "\\ge", 2, -1],
          [3, 0, -2, "<", 1, 4],
          [-2, true],
        ],
      ] as [L1: Lin, L2: Lin, J: readonly [number, boolean]][],
      make(L1: Lin, L2: Lin, J: readonly [number, boolean]) {
        need(isUp(L1) && !isUp(L2), "문자가 아래 끝에 있어야 합니다.");
        const [p, pIn] = J;
        const t = endAt(L2);
        need(fv(t) > p, "위 끝은 범위 안에 있어야 합니다.");
        const R2 = xRegion(L2);
        const Jr: Region = [{ lo: endOf2(F(p), pIn) }];
        const inside = (s: Region) => regionT(meet(s, Jr)) === regionT(s);
        const ok = (L: Lin, v: Frac) => {
          const s = meet(xRegion(L, v), R2);
          return s.length > 0 && inside(s);
        };
        const cuts = [letterFor(L1, p), letterFor(L1, t)];
        const r = fsweep(cuts, (v) => ok(L1, v));
        // 존재: E < t (두 부등식에 모두 등호가 있으면 E ≤ t), 범위 안: E > p (끝점을 포함하는 해가 열린 끝에 닿으면 안 된다)
        const hiIn = closed(L1) && closed(L2);
        const loIn = pIn || !closed(L1);
        const solved = boxForLetter(L1, p, loIn, t, hiIn);
        need(regionT(r) === regionT(solved.region), "범위가 맞지 않습니다.");
        const answer = aT(r);
        const box = (li: boolean, hi2: boolean) =>
          aT(boxForLetter(L1, p, li, t, hi2).region);
        const slips: [string, string][] = [
          [
            box(!loIn, hiIn),
            `끝점이 $${p}$와 같을 때 해가 범위 안에 드는지를 거꾸로 따져 그쪽 등호를 잘못 정했다.`,
          ],
          [
            box(loIn, !hiIn),
            `끝점이 $${num(t)}$와 같을 때 해가 존재하는지를 거꾸로 따져 그쪽 등호를 잘못 정했다.`,
          ],
          [
            box(!loIn, !hiIn),
            "두 끝에서 끝점이 같은 경우를 모두 거꾸로 따져 두 등호를 모두 잘못 정했다.",
          ],
          [
            aT(solveForLetter(L1, loIn ? "\\ge" : ">", p).region),
            "해가 범위 안에 들 조건만 세우고 해가 존재할 조건을 빠뜨렸다.",
          ],
          [
            aT(solveForLetter(L1, hiIn ? "\\le" : "<", t).region),
            "해가 존재할 조건만 세우고 해가 범위 안에 들 조건을 빠뜨렸다.",
          ],
        ];
        const jT = `x${pIn ? "\\ge " : ">"}${p}`;
        return {
          branch: loIn ? "아래 끝이 같아도 됨" : "아래 끝이 같으면 안 됨",
          slots: [linT(L1), linT(L2), jT],
          answer,
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `해가 존재하려면 $${endT(L1)}$가 $${num(t)}$보다 ${hiIn ? "작거나 같아야" : "작아야"} 하고, 두 끝점이 같을 때는 ${hiIn ? "두 부등식에 모두 등호가 있어 해가 존재하므로 같아도 된다" : "한쪽에 등호가 없어 해가 없으므로 같으면 안 된다"}.`,
            `해가 모두 $${jT}$를 만족시키려면 $${endT(L1)}$가 $${p}$보다 ${loIn ? "크거나 같아야" : "커야"} 한다. 두 끝점이 같을 때는 ${loIn ? (pIn ? `$x=${p}$가 범위에 속하므로 같아도 된다` : `해가 $${p}$를 포함하지 않으므로 같아도 된다`) : `해가 $x=${p}$를 포함하는데 $${p}$는 범위에 속하지 않으므로 같으면 안 된다`}.`,
            `두 조건을 함께 쓰면 $${p}${loIn ? "\\le " : "<"}${endT(L1)}${hiIn ? "\\le " : "<"}${num(t)}$이다.`,
            ...(solved.text ? [solved.text] : []),
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([t1, t2, J]) {
        const Jr = solve([J]);
        const r = aRange([t1, t2], (s) => s.length > 0 && inRange(s, Jr));
        return res(writeRegion(r, "a"), [endOf(t2), ...endsOf(Jr)]);
      },
    }),
    spec({
      key: "mixture-concentration-range",
      format: "객관식",
      difficulty: "심화하",
      title: "두 소금물을 섞은 농도의 범위로 정하는 소금물의 양",
      ability: "problem_solving",
      plan: "섞은 소금물의 양과 소금의 양을 x의 식으로 나타내고, 농도의 범위를 A≤B≤C 꼴의 부등식으로 세운다. 분모의 소금물의 양이 x에 따라 바뀌므로 양변에 곱해 정리하고, 전체 양의 제한에서 나온 범위와 공통부분을 잡는다.",
      why: "소금의 양과 섞은 소금물의 양을 모두 x로 나타내는 판단, 농도의 범위를 연립부등식으로 나누는 판단, 양의 제한이 위 끝을 바꾸는지 견주는 판단이 있다.",
      concepts: [4],
      pre: [CHAIN, APPLY, "m2-02-07-c2"],
      prompt: `$@\\%$의 소금물 $@\\,\\mathrm{g}$에 $@\\%$의 소금물을 $x\\,\\mathrm{g}$ 섞어 농도가 $@\\%$ 이상 $@\\%$ 이하이고 양이 $@\\,\\mathrm{g}$ 이하인 소금물을 만들려고 한다. $x$의 값의 범위는?`,
      args: [
        [4, 200, 10, 6, 8, 560],
        [5, 300, 15, 7, 10, 580],
        [3, 100, 12, 5, 9, 250],
        [6, 400, 16, 8, 12, 900],
        [2, 250, 8, 4, 6, 600],
      ] as [
        p1: number,
        B: number,
        p2: number,
        c: number,
        d: number,
        W: number,
      ][],
      make(p1: number, B: number, p2: number, c: number, d: number, W: number) {
        need(p1 < c && c < d && d < p2, "농도의 차례가 맞지 않습니다.");
        const cap = F(W - B);
        const range = (lo: Frac, hi: Frac, strictLo = false) => {
          // 보기의 범위가 한 점이거나 비면 잘못한 풀이로도 그 보기가 나오지 않는다.
          need(
            fless(lo, hi),
            "보기의 범위는 왼쪽 끝이 오른쪽 끝보다 작아야 합니다.",
          );
          return `$${num(lo)}${strictLo ? "<" : "\\le "}x\\le ${num(hi)}$`;
        };
        /** 농도에서 나온 범위에 양의 제한을 겹친 범위 */
        const capped = (lo: Frac, hi: Frac, strictLo = false) =>
          range(lo, fless(cap, hi) ? cap : hi, strictLo);
        const [lo, hi] = [F((c - p1) * B, p2 - c), F((d - p1) * B, p2 - d)];
        need(
          fless(lo, cap) && fless(cap, hi),
          "양의 제한이 위 끝을 바꾸어야 합니다.",
        );
        const answer = range(lo, cap);
        const salt = (p1 * B) / 100;
        need(Number.isInteger(salt), "소금의 양이 자연수여야 합니다.");
        const capT = `$${B}+x\\le ${W}$에서 $x\\le ${W - B}$이므로`;
        const slips: [string, string][] = [
          [
            range(lo, hi),
            `양이 $${W}\\,\\mathrm{g}$ 이하라는 조건을 빠뜨리고 농도의 조건 $${c}(${B}+x)\\le ${salt * 100}+${p2}x\\le ${d}(${B}+x)$만 풀었다.`,
          ],
          [
            capped(F((c - p1) * B, p2), F((d - p1) * B, p2)),
            `섞은 뒤 소금물의 양을 처음 소금물의 양으로 보아 $${c}\\times ${B}\\le ${salt * 100}+${p2}x\\le ${d}\\times ${B}$로 세우고, ${capT} 두 범위를 겹쳤다.`,
          ],
          [
            capped(F(c * B, p2 - c), F(d * B, p2 - d)),
            `처음 소금물에 든 소금을 빠뜨려 $${c}(${B}+x)\\le ${p2}x\\le ${d}(${B}+x)$로 세우고, ${capT} 두 범위를 겹쳤다.`,
          ],
          [
            capped(lo, hi, true),
            `농도의 «이상»을 등호 없이 써서 $x>${num(lo)}$로 보았다.`,
          ],
          [
            range(fadd(lo, F(B)), F(W)),
            `섞은 뒤 소금물 전체의 양을 구해 $${B}+${num(lo)}=${num(fadd(lo, F(B)))}$부터 $${W}$까지를 답했다.`,
          ],
        ];
        return {
          branch: lo.d === 1 ? "아래 끝이 자연수" : "아래 끝이 분수",
          slots: [p1, B, p2, c, d, W],
          answer,
          steps: [
            `섞은 소금물의 양은 $(${B}+x)\\,\\mathrm{g}$이고, 그 속의 소금의 양은 $\\left(${salt}+\\dfrac{${p2}}{100}x\\right)\\mathrm{g}$이다.`,
            `농도가 $${c}\\%$ 이상 $${d}\\%$ 이하이므로 $\\dfrac{${c}}{100}(${B}+x)\\le ${salt}+\\dfrac{${p2}}{100}x\\le \\dfrac{${d}}{100}(${B}+x)$이고, 각 변에 $100$을 곱하면 $${c}(${B}+x)\\le ${salt * 100}+${p2}x\\le ${d}(${B}+x)$이다.`,
            `$${c}(${B}+x)\\le ${salt * 100}+${p2}x$에서 $${(c - p1) * B}\\le ${p2 - c}x$이므로 $x\\ge ${num(lo)}$이다.`,
            `$${salt * 100}+${p2}x\\le ${d}(${B}+x)$에서 $${p2 - d}x\\le ${(d - p1) * B}$이므로 $x\\le ${num(hi)}$이다.`,
            `양이 $${W}\\,\\mathrm{g}$ 이하이므로 $${B}+x\\le ${W}$에서 $x\\le ${W - B}$이고, $${W - B}<${num(hi)}$이므로 위 끝은 $${W - B}$이다.`,
            `따라서 $${num(lo)}\\le x\\le ${W - B}$이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([p1, B, p2, c, d, W]) {
        const [P1, M, P2, C, D, V] = [p1, B, p2, c, d, W].map(Number);
        const mix = [
          `${C * M}+${C}x\\le ${P1 * M}+${P2}x`,
          `${P1 * M}+${P2}x\\le ${D * M}+${D}x`,
        ];
        const r = solve([...mix, `${M}+x\\le ${V}`]);
        // 농도만의 위 끝도 풀이에 나온다 — 양의 제한에 가려도 농도의 수를 읽게 한다.
        return res(writeRegion(r), endsOf(r), endsOf(solve(mix)));
      },
    }),
    spec({
      key: "moving-window-integer-letters",
      format: "단답형",
      difficulty: "심화하",
      title: "정수인 해의 개수와 가장 큰 정수로 정하는 정수 a의 합",
      ability: "reasoning",
      plan: "a가 정수이므로 첫째 부등식의 끝점은 정수이고 가장 작은 정수를 a로 나타낸다. 가장 큰 정수가 주어진 수이려면 둘째 부등식의 끝점이 그 수와 다음 정수 사이의 어디에 있어야 하는지 등호까지 정해 a의 범위를 구하고, 가장 작은 정수부터 주어진 수까지의 개수로 a의 범위를 하나 더 얻어 두 범위에 함께 드는 정수 a를 모은다.",
      why: "정수 a에서 한 끝점이 정수임을 보는 판단, 가장 큰 정수가 정해지는 끝점의 자리를 등호까지 정하는 판단, 개수 조건이 a의 범위를 더 줄이는지 보는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, RANGE],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개 이상이고, 그 가운데 가장 큰 것이 $@$이 되도록 하는 모든 정수 $a$의 값의 합을 구하시오.`,
      args: [
        [1, 1, 3, ">", "\\le", -4, 5, 2, 3],
        [-1, -1, 5, "\\ge", "<", -2, -7, 2, -2],
        [1, -1, 4, ">", "<", -1, 4, 4, 1],
        [-1, 1, 4, "\\ge", "\\le", 4, 5, 3, 2],
        [1, -1, 3, "\\ge", "\\le", 9, 10, 3, 5],
      ] as [
        s1: number,
        s2: number,
        q: number,
        r1: Rel,
        r2: Rel,
        p: number,
        r: number,
        count: number,
        top: number,
      ][],
      make(
        s1: number,
        s2: number,
        q: number,
        r1: Rel,
        r2: Rel,
        p: number,
        r: number,
        count: number,
        M: number,
      ) {
        // 첫째: x - s1·a (r1) p → x (r1) s1·a + p, 둘째: q·x - s2·a (r2) r → x (r2) (s2·a + r)/q
        const L1: Lin = [1, -s1, 0, r1, 0, p];
        const L2: Lin = [q, -s2, 0, r2, 0, r];
        need(
          isUp(L1) && !isUp(L2),
          "첫째는 아래 끝, 둘째는 위 끝이어야 합니다.",
        );
        // 가장 작은 정수는 s1·a + low
        const low = p + (strict(r1) ? 1 : 0);
        const st = strict(r2);
        // 가장 큰 정수가 M: 등호가 있으면 M ≤ E < M+1, 없으면 M < E ≤ M+1 (E = (s2·a + r)/q)
        // → q·M - r (≤ 또는 <) s2·a (< 또는 ≤) q·(M+1) - r
        const [bl, bu] = [q * M - r, q * (M + 1) - r];
        const lRel = st ? "<" : "\\le ";
        const uRel = st ? "\\le " : "<";
        const inTop = (a: number) => {
          const v = s2 * a;
          return (st ? v > bl : v >= bl) && (st ? v <= bu : v < bu);
        };
        // 개수: M - (s1·a + low) + 1 ≥ count → s1·a ≤ M - low - count + 1
        const cap = M - low - count + 1;
        const inCount = (a: number) => s1 * a <= cap;
        const range = Array.from({ length: 401 }, (_, i) => i - 200);
        const byTop = range.filter(inTop);
        const as = byTop.filter(inCount);
        // 저작이 구한 a 를 값을 넣어 센 것과 맞춘다.
        const brute = range.filter((a) => {
          const bottom = s1 * a + low;
          const U = (s2 * a + r) / q;
          const top = st ? Math.ceil(U) - 1 : Math.floor(U);
          return top === M && top - bottom + 1 >= count;
        });
        need(listT(as) === listT(brute), "정수 a 가 맞지 않습니다.");
        need(as.length >= 2, "정수인 상수가 모자랍니다.");
        need(as.length < byTop.length, "개수 조건이 답을 가르지 않습니다.");
        const sum = as.reduce((x, y) => x + y, 0);
        need(![p, r, count, M, q].includes(sum), "답이 발문의 수와 같습니다.");
        const E = endT(L2);
        // s2·a 의 범위를 a 의 범위로
        const aRange =
          s2 > 0 ? `${bl}${lRel}a${uRel}${bu}` : `${-bu}${uRel}a${lRel}${-bl}`;
        const capT = s1 > 0 ? `a\\le ${cap}` : `a\\ge ${-cap}`;
        const bottom = lin(s1, low, "a");
        return {
          branch:
            s1 > 0
              ? "개수 조건이 a의 위 끝을 정함"
              : "개수 조건이 a의 아래 끝을 정함",
          slots: [linT(L1), linT(L2), count, M],
          answer: `$${sum}$`,
          steps: [
            `${solveT(L1, "첫째 부등식")} ${solveT(L2, "둘째 부등식")}`,
            `$a$가 정수이므로 첫째 부등식의 끝점 $${lin(s1, p, "a")}$는 정수이고, 해에 속하는 가장 작은 정수는 $${bottom}$이다.`,
            `해에 속하는 가장 큰 정수가 $${M}$이려면 ${st ? `$${M + 1}$은 해에 속하지 않고 $${M}$은 속해야 하므로` : `$${M}$은 해에 속하고 $${M + 1}$은 속하지 않아야 하므로`} $${M}${lRel}${E}${uRel}${M + 1}$이다. 각 변에 $${q}$를 곱하고 ${r > 0 ? `$${r}$를 빼면` : `$${-r}$를 더하면`} $${bl}${lRel}${lin(s2, 0, "a")}${uRel}${bu}$${s2 < 0 ? `이고, 각 변에 $-1$을 곱하면 $${aRange}$` : ""}이다. 이를 만족시키는 정수 $a$는 $${listT(byTop)}$이다.`,
            `정수 $x$는 $${bottom}$부터 $${M}$까지이므로 그 개수 $${M}-${bottom === "a" ? "a" : `(${bottom})`}+1=${lin(-s1, M - low + 1, "a")}$이 $${count}$ 이상이어야 한다. 곧 $${lin(-s1, M - low + 1, "a")}\\ge ${count}$이고 $${capT}$이다.`,
            `두 조건을 함께 만족시키는 정수 $a$는 $${listT(as)}$이므로 그 합은 $${as.join("+").replaceAll("+-", "-")}=${sum}$이다.`,
          ],
        };
      },
      check([t1, t2, count, top]) {
        const k = Number(count);
        const M = Number(top);
        const list = [t1, t2].map(chain);
        const as = Array.from({ length: 241 }, (_, i) => i - 120).filter(
          (v) => {
            const z = integers(solveRead(list, { a: n(v) }));
            return z.length >= k && Math.max(...z) === M;
          },
        );
        return res(
          as.reduce((x, y) => x + y, 0),
          [endOf(t1), endOf(t2)],
          as.map((v) => n(v)),
        );
      },
    }),
    spec({
      key: "letter-coefficient-given-solution",
      format: "단답형",
      difficulty: "심화하",
      title: "x의 계수에 상수가 든 연립부등식의 해가 주어질 때",
      ability: "understanding",
      plan: "수만 있는 부등식의 해가 주어진 해의 어느 쪽 끝을 정하는지 보고, 나머지 끝은 계수에 상수가 든 부등식에서 나와야 함을 이용한다. 그 해의 방향에서 x의 계수의 부호를 정하고 끝점을 같게 놓는다.",
      why: "어느 부등식이 어느 끝을 정하는지 가리는 판단과 x의 계수의 부호를 정하는 판단이 있다.",
      concepts: [1],
      pre: [SYSTEM, AXB, GIVEN],
      prompt: `연립부등식 ${SYS}의 해가 $@$일 때, 상수 $a$의 값을 구하시오.`,
      args: [
        [[-2, ">", 1, 4], [2, 0, 5, "\\ge", 1, 0], -1],
        [[3, "\\le", 2, -5], [3, 0, -1, "<", 1, 7], -2],
        [[1, "<", 3, 7], [1, 0, 4, ">", -1, 0], 5],
        [[-4, "\\ge", -1, 2], [2, 0, 0, "\\le", 1, 5], 2],
        [[5, ">", 2, -1], [4, 0, 0, ">", 1, -9], -4],
      ] as [
        L1: readonly [c: number, rel: Rel, X: number, C: number],
        L2: Lin,
        a: number,
      ][],
      make(L1: readonly [number, Rel, number, number], L2: Lin, a: number) {
        const [c, rel, X, C] = L1;
        const text = `${seq2([
          [1, "ax"],
          [c, ""],
        ])}${rs(rel)}${seq2([
          [X, "x"],
          [C, ""],
        ])}`;
        const P1: Parts = { A: a - X, B: 0, K: C - c, rel };
        need(P1.A !== 0, "계수가 0입니다.");
        const r = meet(xRegion(P1), xRegion(L2));
        need(
          r.length === 1 && !!r[0].lo && !!r[0].hi && isUp(P1) !== isUp(L2),
          "양쪽이 막힌 해가 아닙니다.",
        );
        const e = endAt(P1);
        const neg = P1.A < 0;
        const coefT = X ? `a${X > 0 ? `-${X}` : `+${-X}`}` : "a";
        const coefP = X ? `(${coefT})` : "a";
        const kOver = `${P1.K < 0 ? "-" : ""}\\dfrac{${Math.abs(P1.K)}}{${coefT}}`;
        return {
          branch: neg ? "계수가 음수" : "계수가 양수",
          slots: [text, linT(L2), ivT(r[0])],
          answer: `$${a}$`,
          steps: [
            solveT(L2, "둘째 부등식"),
            `주어진 해의 ${isUp(L2) ? "왼쪽" : "오른쪽"} 끝은 둘째 부등식에서 나오므로, 첫째 부등식의 해는 $${solT(P1)}$이어야 한다.`,
            `첫째 부등식 $${text}$를 이항하여 정리하면 $${coefP}x${rs(rel)}${P1.K}$이다. $${coefT}=0$이면 좌변이 $x$에 관계없이 $0$이 되어 해가 ${holdsNum(0, rel, P1.K) ? "모든 실수이므로" : "없으므로"} 주어진 해가 나오지 않는다.`,
            `해가 $x${rs(solRel(P1))}\\cdots$ 꼴이려면 ${neg ? `양변을 나눌 때 부등호의 방향이 바뀌어야 하므로 $${coefT}<0$` : `부등호의 방향이 그대로여야 하므로 $${coefT}>0$`}이고, 이때 해는 $x${rs(solRel(P1))}${kOver}$이다.`,
            `$${kOver}=${num(e)}$에서 $${coefT}=${P1.A}$이므로 $a=${a}$이고, 이것은 $${coefT}${neg ? "<" : ">"}0$을 만족시킨다.`,
          ],
        };
      },
      check([t1, t2, given]) {
        const want = solve([given]);
        const list = [t1, t2].map(chain);
        const a = only(
          (
            letterCuts(
              [...list, ...pieces(given).map(chain)],
              "a",
              -20,
              20,
              false,
            ) ?? grid(-20, 20, 6)
          ).filter((v) => same(solveRead(list, { a: v }), want)),
        );
        return res(a, [endOf(t2)]);
      },
    }),
    spec({
      key: "integer-set-two-letters",
      format: "서술형",
      difficulty: "심화하",
      title: "정수인 해가 주어질 때 두 끝점에 든 상수의 범위",
      ability: "reasoning",
      plan: "주어진 정수 가운데 가장 작은 것은 해에 속하고 그보다 1 작은 정수는 속하지 않도록, 가장 큰 것은 해에 속하고 그보다 1 큰 정수는 속하지 않도록 두 끝점의 범위를 각각 세운다. 끝점이 정수일 때는 등호로 정한다.",
      why: "두 끝에서 각각 끝점의 등호를 정하고 두 상수의 범위를 따로 구해야 한다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$뿐일 때, 두 상수 $a$, $b$의 값의 범위를 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [[3, -1, 0, "\\ge", 1, 1], [1, -1, 0, "<", -1, 0], -1, 2],
        [[5, -1, 0, "\\ge", 2, 0], [2, -1, 0, "\\le", 0, 3], 1, 3],
        [[1, 2, 0, "\\le", 4, 0], [3, 1, 0, "<", 1, 0], -3, -2],
        [[4, -1, -2, "\\ge", 1, 0], [1, -2, 0, "\\le", -2, 1], 0, 4],
        [[2, 1, 0, "\\ge", 4, -3], [3, -1, 0, ">", 1, 0], 2, 3],
      ] as [L1: Lin, L2: Lin, p: number, q: number][],
      make(L1: Lin, L2: Lin, p: number, q: number) {
        need(isUp(L1) !== isUp(L2), "두 해가 마주 보아야 합니다.");
        const set = Array.from({ length: q - p + 1 }, (_, i) => p + i);
        const sameSet = (z: number[]) => listT(z) === listT(set);
        // 문자가 아래 끝이면 p-1 은 빠지고 p 는 든다. 위 끝이면 q 는 들고 q+1 은 빠진다.
        const side = (L: Lin, name: string) => {
          const lower = isUp(L);
          const [lo, hi] = lower ? [p - 1, p] : [q, q + 1];
          const [li, hi2] = lower
            ? closed(L)
              ? [false, true]
              : [true, false]
            : closed(L)
              ? [true, false]
              : [false, true];
          const solved = boxForLetter(L, lo, li, hi, hi2, name);
          return { lower, lo, hi, li, hi2, solved };
        };
        const A = side(L1, "a");
        const Bs = side(L2, "b");
        const ra = A.solved.region;
        const rb = Bs.solved.region;
        // 저작이 구한 범위를 값을 넣어 맞춰 본다.
        const probe = (L: Lin, v: Frac, other: Region) =>
          sameSet(ints(meet(xRegion(L, v), other)));
        const fence = (lower: boolean): Region =>
          lower ? [{ hi: endOf2(F(q), true) }] : [{ lo: endOf2(F(p), true) }];
        need(
          regionT(
            fsweep([letterFor(L1, A.lo), letterFor(L1, A.hi)], (v) =>
              probe(L1, v, fence(A.lower)),
            ),
          ) === regionT(ra) &&
            regionT(
              fsweep([letterFor(L2, Bs.lo), letterFor(L2, Bs.hi)], (v) =>
                probe(L2, v, fence(Bs.lower)),
              ),
            ) === regionT(rb),
          "범위가 맞지 않습니다.",
        );
        const answer = `${aT(ra, "a")}, ${aT(rb, "b")}`;
        const slipA = `${aT(toggled(ra), "a")}, ${aT(rb, "b")}`;
        const slipB = `${aT(ra, "a")}, ${aT(toggled(rb), "b")}`;
        apart(answer, slipA, "셋째 줄의 오류");
        apart(answer, slipB, "넷째 줄의 오류");
        const S1 = letterSlip(L1);
        const S2 = letterSlip(L2);
        const slip1 = `${aT(boxForLetter(S1, A.lo, A.li, A.hi, A.hi2, "a").region, "a")}, ${aT(rb, "b")}`;
        const slip2 = `${aT(ra, "a")}, ${aT(boxForLetter(S2, Bs.lo, Bs.li, Bs.hi, Bs.hi2, "b").region, "b")}`;
        apart(answer, slip1, "첫째 줄의 오류");
        apart(answer, slip2, "둘째 줄의 오류");
        const box = (L: Lin, s: typeof A, name: string) =>
          `$${s.lo}${s.li ? "\\le " : "<"}${endT(L, name)}${s.hi2 ? "\\le " : "<"}${s.hi}$`;
        const line = (L: Lin, s: typeof A, name: string) =>
          `${s.lower ? "가장 작은" : "가장 큰"} 정수 $${s.lower ? p : q}$은 해에 속하고 $${s.lower ? p - 1 : q + 1}$은 속하지 않아야 하므로 ${box(L, s, name)}이다.`;
        need(
          !!A.solved.text && !!Bs.solved.text,
          "끝점의 범위를 푸는 걸음이 있어야 합니다.",
        );
        return {
          branch:
            closed(L1) === closed(L2)
              ? "두 끝의 등호가 같음"
              : "두 끝의 등호가 다름",
          slots: [linT(L1, "a"), linT(L2, "b"), listT(set)],
          answer,
          steps: [
            `두 부등식을 각각 풀고, 정수인 해의 양 끝에서 끝점의 범위를 정한다.`,
            [
              briefBoth([L1, "첫째", "a"], [L2, "둘째", "b"]),
              `두 부등식 가운데 하나만 풀었다.`,
              `$x$항을 우변으로 모아 풀어도 끝점이 같다.`,
              `$a$가 든 항의 부호를 바꾸지 않고 옮겨 ${slip1}로 답했다.`,
            ],
            [
              `${line(L1, A, "a")} 이를 $a$에 대하여 풀면 ${aT(ra, "a")}이다.`,
              `범위를 세웠으나 $a$에 대하여 풀지 못했다.`,
              `경계값을 넣어 보고 등호를 정해도 된다.`,
              `끝점이 정수일 때의 등호를 거꾸로 따져 ${slipA}로 답했다.`,
            ],
            [
              `${line(L2, Bs, "b")} 이를 $b$에 대하여 풀면 ${aT(rb, "b")}이다.`,
              `범위를 세웠으나 $b$에 대하여 풀지 못했다.`,
              `경계값을 넣어 보고 등호를 정해도 된다.`,
              `끝점이 정수일 때의 등호를 거꾸로 따져 ${slipB}로 답했다.`,
            ],
            `따라서 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2, list]) {
        const z = list.split(",").map((v) => Number(v.trim()));
        const [p, q] = [z[0], z[z.length - 1]];
        const want = listT(z);
        const lowerA = isRight(solve([t1], { a: 0 }));
        const fenceA = lowerA ? `x\\le ${q}` : `x\\ge ${p}`;
        const fenceB = lowerA ? `x\\ge ${p}` : `x\\le ${q}`;
        const ra = aRange(
          [t1, fenceA],
          (s) => s.length > 0 && listT(integers(s)) === want,
        );
        const rb = letterRangeOf(
          [t2, fenceB],
          (s) => s.length > 0 && listT(integers(s)) === want,
          "b",
        );
        return res(
          `${writeRegion(ra, "a")}, ${writeRegion(rb, "b")}`,
          [endOf(t1), endOf(t2)],
          endsOf(ra),
          endsOf(rb),
        );
      },
    }),
    spec({
      key: "group-ticket-advantage",
      format: "서술형",
      difficulty: "심화하",
      title: "더 큰 단체의 입장권을 사는 것이 유리한 인원",
      ability: "problem_solving",
      plan: "인원을 x로 놓아 그대로 살 때와 더 큰 단체의 입장권을 살 때의 금액을 나타내고, 뒤의 것이 더 적다는 부등식과 인원의 범위를 연립한다. 금액이 같은 경우는 유리하지 않으므로 넣지 않는다.",
      why: "할인율이 인원에 따라 달라지는 것을 가려 식을 세우는 판단과 인원의 범위를 함께 쓰는 판단이 있다.",
      concepts: [4],
      pre: [SYSTEM, CHEAPER, WHOLE],
      prompt: `어느 미술관의 입장료는 한 명에 $@$원이고, $@$명 이상의 단체는 입장료를 $@\\%$ 할인해 주고, $@$명 이상의 단체는 입장료를 $@\\%$ 할인해 준다. $@$명 이상 $@$명 미만인 단체가 $@$명의 단체 입장권을 사는 것이 더 유리한 경우의 인원수는 모두 몇 가지인지 구하고, 그 과정을 서술하시오.`,
      args: [
        [8000, 20, 10, 40, 25],
        [5000, 30, 20, 50, 35],
        [6000, 10, 10, 30, 20],
        [10000, 25, 15, 60, 30],
        [4000, 26, 5, 30, 20],
      ] as [P: number, N1: number, r1: number, N2: number, r2: number][],
      make(P: number, N1: number, r1: number, N2: number, r2: number) {
        const cross = F((100 - r2) * N2, 100 - r1);
        need(cross.d !== 1, "경계가 분수여야 합니다.");
        const inner = fv(cross) > N1;
        const from = inner ? Math.ceil(fv(cross)) : N1;
        const count = N2 - from;
        const own = (P * (100 - r1)) / 100;
        const big = ((P * (100 - r2)) / 100) * N2;
        need(
          Number.isInteger(own) && Number.isInteger(big),
          "금액이 자연수여야 합니다.",
        );
        const swapped = F((100 - r1) * N2, 100 - r2);
        const slip1 = Math.max(
          0,
          N2 - Math.max(N1, Math.floor(fv(swapped)) + 1),
        );
        const rateSlip = F(r2 * N2, r1);
        const slip2 = Math.max(
          0,
          N2 - Math.max(N1, Math.floor(fv(rateSlip)) + 1),
        );
        apart(`${count}`, `${slip1}`, "첫째 줄의 오류");
        apart(`${count}`, `${slip2}`, "둘째 줄의 오류");
        return {
          branch: inner
            ? "금액이 같아지는 인원이 경계"
            : "할인 기준 인원이 경계",
          slots: [P, N1, r1, N2, r2, N1, N2, N2],
          answer: `$${count}$가지`,
          steps: [
            [
              `인원을 $x$명이라 하면 $${N1}\\le x<${N2}$이고, 그대로 살 때는 한 명에 $${P}\\times \\dfrac{${100 - r1}}{100}=${own}$원이므로 $${own}x$원, $${N2}$명의 단체 입장권을 살 때는 $${P}\\times \\dfrac{${100 - r2}}{100}\\times ${N2}=${big}$원이다.`,
              `두 경우의 금액 가운데 하나만 바르게 나타냈다.`,
              `한 명의 입장료를 $1$로 놓고 할인된 비율만으로 금액을 비교해도 된다.`,
              `두 할인율을 바꾸어 적용해 금액을 나타내 $${slip1}$가지로 답했다.`,
            ],
            [
              `$${N2}$명의 단체 입장권을 사는 것이 더 유리하려면 $${big}<${own}x$이므로 $x>${num(cross)}$이다.`,
              `금액을 비교하는 부등식은 세웠으나 풀지 못했다.`,
              `금액이 같아지는 인원 $${num(cross)}$를 먼저 구하고 그보다 많을 때 유리함을 확인해도 된다.`,
              `할인된 금액 대신 할인 금액만으로 비교해 $x>${num(rateSlip)}$로 보고 $${slip2}$가지로 답했다.`,
            ],
            inner
              ? `$${N1}<${num(cross)}$이므로 $${N1}\\le x<${N2}$와 함께 쓰면 $${num(cross)}<x<${N2}$이다.`
              : `$${num(cross)}<${N1}$이므로 $${N1}\\le x<${N2}$와 함께 쓰면 $${N1}\\le x<${N2}$이다.`,
            [
              `$x$는 자연수이므로 $x=${count <= 5 ? listT(Array.from({ length: count }, (_, i) => from + i)) : `${from}, ${from + 1}, \\cdots, ${N2 - 1}`}$이고, 그 개수는 $${N2 - 1}-${from}+1=${count}$이다.`,
              `범위는 구했으나 자연수의 개수를 세지 못했다.`,
              `범위에 속하는 자연수를 모두 늘어놓고 세어도 된다.`,
              `$x<${N2}$에서 $${N2}$명도 세어 $${count + 1}$가지로 답했다.`,
            ],
            `따라서 더 유리한 경우의 인원수는 모두 $${count}$가지이다.`,
          ],
        };
      },
      check([P, N1, r1, N2, r2, N1b, N2b, N2c]) {
        const [p, n1, a, n2, b] = [P, N1, r1, N2, r2].map(Number);
        need(
          Number(N1b) === n1 && Number(N2b) === n2 && Number(N2c) === n2,
          "인원이 다릅니다.",
        );
        const z = Array.from({ length: n2 - n1 }, (_, i) => n1 + i).filter(
          (x) => p * (100 - b) * n2 < p * (100 - a) * x,
        );
        return res(
          z.length,
          [n((p * (100 - a)) / 100), n(((p * (100 - b)) / 100) * n2)],
          [n((100 - b) * n2, 100 - a)],
          [z.length],
        );
      },
    }),

    /* ── 심화중 ── */
    spec({
      key: "integer-sum-two-starts",
      format: "객관식",
      difficulty: "심화중",
      title: "정수인 해의 합이 주어질 때 범위가 두 갈래로 나뉘는 상수",
      ability: "reasoning",
      plan: "공통부분에 속하는 정수는 가장 큰 정수에서 끝나는 연속한 정수이므로 그 합이 주어진 수가 되는 시작점을 모두 찾는다. 음수에서 시작하면 서로 지워지는 수가 있어 시작점이 둘이 되고, 시작점마다 끝점의 범위를 세워 합친다.",
      why: "합이 같아지는 시작점이 둘임을 찾는 판단과 시작점마다 끝점의 등호를 정하는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, RANGE],
      prompt: `연립부등식 ${SYS}를 만족시키는 모든 정수 $x$의 값의 합이 $@$가 되도록 하는 상수 $a$의 값의 범위는?`,
      args: [
        [[2, -1, 0, ">", 0, 1], [3, 0, -2, "<", 1, 6], 5],
        [[3, 1, 0, "\\ge", 1, 0], [2, 0, 1, "\\le", 1, 5], 9],
        [[4, -1, 1, ">", 1, 0], [2, 0, 1, "\\le", 0, 11], 12],
        [[5, -2, 0, "\\ge", 1, -2], [3, 0, 0, "\\le", 1, 5], 2],
        [[1, -1, 0, ">", -2, 0], [4, 0, -3, "<", 2, 7], 7],
      ] as [L1: Lin, L2: Lin, S: number][],
      make(L1: Lin, L2: Lin, S: number) {
        need(isUp(L1) && !isUp(L2), "문자가 아래 끝에 있어야 합니다.");
        const t = endAt(L2);
        const m = closed(L2) || t.d !== 1 ? Math.floor(fv(t)) : fv(t) - 1;
        const sumFrom = (k: number) => ((m - k + 1) * (k + m)) / 2;
        const ks = Array.from({ length: 80 }, (_, i) => m - i).filter(
          (k) => sumFrom(k) === S,
        );
        need(ks.length === 2 && ks[0] >= 2, "시작점이 둘이어야 합니다.");
        const [k1, k2] = ks;
        const R2 = xRegion(L2);
        const [li, hi2] = closed(L1) ? [false, true] : [true, false];
        const part = (k: number, L: Lin = L1) =>
          boxForLetter(L, k - 1, li, k, hi2);
        const [s1, s2] = [part(k1), part(k2)];
        const r = join(s1.region, s2.region);
        const probe = fsweep(
          [k1 - 1, k1, k2 - 1, k2].map((v) => letterFor(L1, v)),
          (v) => total(ints(meet(xRegion(L1, v), R2))) === S,
        );
        need(regionT(probe) === regionT(r), "범위가 맞지 않습니다.");
        const run = (k: number) => {
          const z = Array.from({ length: m - k + 1 }, (_, i) => k + i);
          return z.length <= 5 ? listT(z) : `${k}, ${k + 1}, \\cdots, ${m}`;
        };
        const plusT = (k: number) =>
          Array.from({ length: m - k + 1 }, (_, i) => k + i)
            .map((v, i) => (i && v >= 0 ? `+${v}` : `${v}`))
            .join("");
        const [l1, l2] = closed(L1) ? ["<", "\\le "] : ["\\le ", "<"];
        const answer = aT(r);
        const S1 = letterSlip(L1);
        const slips: [string, string][] = [
          [
            aT(s1.region),
            `합이 $${S}$가 되는 경우를 $${run(k1)}$ 하나만 찾았다.`,
          ],
          [
            aT(s2.region),
            `음수에서 시작하는 $${run(k2)}$만 찾고 $${run(k1)}$인 경우를 빠뜨렸다.`,
          ],
          [
            aT(toggled(r)),
            "끝점이 정수와 같을 때 그 정수가 해에 속하는지를 거꾸로 따져 등호를 잘못 정했다.",
          ],
          [
            aT(join(part(k1, S1).region, part(k2, S1).region)),
            `첫째 부등식에서 $a$가 든 항을 이항하면서 부호를 바꾸지 않아 끝점을 $${endT(S1)}$로 보고 $${k1 - 1}${l1}${endT(S1)}${l2}${k1}$, $${k2 - 1}${l1}${endT(S1)}${l2}${k2}$를 풀었다.`,
          ],
          [
            aT(join(toggled(s1.region), s2.region)),
            `$${run(k1)}$인 경우에만 끝점이 정수와 같을 때의 등호를 거꾸로 따졌다.`,
          ],
        ];
        return {
          branch: closed(L1) ? "끝점을 포함" : "끝점을 포함하지 않음",
          slots: [linT(L1), linT(L2), S],
          answer,
          steps: [
            solveT(L2, "둘째 부등식"),
            solveT(L1, "첫째 부등식"),
            `둘째 부등식의 해에 속하는 가장 큰 정수는 $${m}$이고 첫째 부등식의 해는 오른쪽으로 열려 있으므로, 공통부분에 속하는 정수는 $${m}$에서 끝나는 연속한 정수이다.`,
            `그 합이 $${S}$인 것은 ${k1 === m ? `$${S}$ 하나뿐인 경우이고` : `$${plusT(k1)}=${S}$인 $${run(k1)}$이고`}, 또 $${k2}$부터 $${k1 - 1}$까지의 합이 $0$이므로 $${run(k2)}$의 합도 $${S}$이다. 가장 작은 정수가 $1$ 이상이면 그것이 작을수록 합이 커지고, $0$ 이하이면 그것이 작을수록 합이 작아지므로 이 밖의 경우는 없다.`,
            `정수인 해가 $${run(k1)}$이려면 $${k1}$은 첫째 부등식의 해에 속하고 $${k1 - 1}$은 속하지 않아야 하므로 $${k1 - 1}${l1}${endT(L1)}${l2}${k1}$이다. ${s1.text}`,
            `정수인 해가 $${run(k2)}$이려면 $${k2}$는 첫째 부등식의 해에 속하고 $${k2 - 1}$은 속하지 않아야 하므로 $${k2 - 1}${l1}${endT(L1)}${l2}${k2}$이다. ${s2.text}`,
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([t1, t2, S]) {
        const s = Number(S);
        const r = aRange([t1, t2], (z) => total(integers(z)) === s);
        return res(writeRegion(r, "a"), [endOf(t2), ...endsOf(r)]);
      },
    }),
    spec({
      key: "walk-run-time-range",
      format: "객관식",
      difficulty: "심화중",
      title: "걷다가 뛰어서 걸리는 시간의 범위로 정하는 걸어간 거리",
      ability: "problem_solving",
      plan: "걸어간 거리를 x로 놓고 걸은 시간과 뛴 시간의 합을 x의 식으로 나타낸다. 분이 섞인 시간을 시간 단위로 바꾸어 A≤B≤C 꼴로 세우고, 걸어간 거리가 0보다 크고 전체 거리보다 작다는 조건과 함께 쓴다.",
      why: "시간의 단위를 맞추는 판단, 분모를 없애 정리하는 판단, 거리의 조건과 함께 쓰는 판단이 있다.",
      concepts: [4],
      pre: [CHAIN, APPLY, "m2-02-06-c1"],
      prompt: `$@\\,\\mathrm{km}$ 떨어진 두 지점 A, B 사이를 A에서 출발하여 처음에는 시속 $@\\,\\mathrm{km}$의 속력으로 걷다가 도중에 시속 $@\\,\\mathrm{km}$의 속력으로 뛰어서 B에 도착하려고 한다. 걸리는 시간이 $@$시간 $@$분 이상 $@$시간 $@$분 이하이고 걸어간 거리가 $x\\,\\mathrm{km}$일 때, $x$의 값의 범위는?`,
      args: [
        [12, 4, 6, [2, 15], [3, 20]],
        [10, 3, 6, [2, 20], [3, 40]],
        [9, 4, 8, [1, 40], [2, 30]],
        [15, 5, 10, [1, 57], [3, 6]],
        [8, 4, 12, [1, 10], [2, 10]],
      ] as [
        D: number,
        v1: number,
        v2: number,
        T1: [number, number],
        T2: [number, number],
      ][],
      make(
        D: number,
        v1: number,
        v2: number,
        [h1, m1]: [number, number],
        [h2, m2]: [number, number],
      ) {
        need(v1 < v2, "걷는 쪽이 느려야 합니다.");
        const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
        const L = (v1 * v2) / gcd(v1, v2);
        const [cw, cr] = [L / v1, L / v2];
        const g = cw - cr;
        const span = (a: Frac, b: Frac, w = v1, r = v2): Region => {
          const LL = (w * r) / gcd(w, r);
          const gg = LL / w - LL / r;
          const p = fdivN(fsub(fmul(F(LL), a), F((LL / r) * D)), gg);
          const q2 = fdivN(fsub(fmul(F(LL), b), F((LL / r) * D)), gg);
          return gg > 0
            ? [{ lo: endOf2(p, true), hi: endOf2(q2, true) }]
            : [{ lo: endOf2(q2, true), hi: endOf2(p, true) }];
        };
        const road: Region = [
          { lo: endOf2(F(0), false), hi: endOf2(F(D), false) },
        ];
        const [T1, T2] = [F(60 * h1 + m1, 60), F(60 * h2 + m2, 60)];
        const raw = span(T1, T2);
        const r = meet(raw, road);
        need(
          r.length === 1 && fv(F(0)) < raw[0].lo!.v,
          "범위가 맞지 않습니다.",
        );
        const capped = raw[0].hi!.v >= D;
        const answer = regionT(r);
        const dec = (h: number, m: number) => fadd(F(h), F(m, 100));
        const decT = (h: number, m: number) =>
          m ? `${h}.${String(m).padStart(2, "0")}` : `${h}`;
        const body = (w: number, r2: number) =>
          `\\dfrac{x}{${w}}+\\dfrac{${D}-x}{${r2}}`;
        const slips: [string, string][] = [
          [
            regionT(meet(span(dec(h1, m1), dec(h2, m2)), road)),
            `$${h2}$시간 $${m2}$분을 $${decT(h2, m2)}$시간처럼 분을 소수점 아래의 수로 보아 $${decT(h1, m1)}\\le ${body(v1, v2)}\\le ${decT(h2, m2)}$로 세웠다.`,
          ],
          // 양의 제한이 위 끝을 정하면 거리를 바꾼 식은 아래 끝이 늘 0 에 걸린다 — 그때는 끝의 등호를 틀린 쪽을 쓴다.
          raw[0].hi!.v >= D
            ? [
                regionT(
                  meet(raw, [
                    { lo: endOf2(F(0), false), hi: endOf2(F(D), true) },
                  ]),
                ),
                `처음부터 끝까지 걸어도 된다고 보아 등호를 넣어 $x\\le ${D}$로 두었다.`,
              ]
            : [
                regionT(meet(span(T1, T2, v2, v1), road)),
                `걸어간 거리와 뛰어간 거리를 바꾸어 $${num(T1)}\\le ${body(v2, v1)}\\le ${num(T2)}$로 세웠다.`,
              ],
          [
            regionT(
              meet(
                [
                  {
                    lo: endOf2(fmul(F(v1), T1), true),
                    hi: endOf2(fmul(F(v1), T2), true),
                  },
                ],
                road,
              ),
            ),
            `뛰어간 시간을 빠뜨리고 걸은 시간만으로 $${num(T1)}\\le \\dfrac{x}{${v1}}\\le ${num(T2)}$를 세웠다.`,
          ],
          [
            regionT(
              r.map(({ lo, hi }) => ({
                lo: { ...lo!, in: false },
                hi: { ...hi!, in: false },
              })),
            ),
            "«이상», «이하»를 등호 없이 썼다.",
          ],
          ...(capped
            ? [
                [
                  regionT(raw),
                  `걸어간 거리가 전체 거리보다 짧아야 함을 빠뜨려 $x\\le \\dfrac{${num(fmul(F(L), T2))}-${cr * D}}{${g}}$까지로 보았다.`,
                ] as [string, string],
              ]
            : []),
        ];
        const timeT = (h: number, m: number) =>
          m ? `$${h}$시간 $${m}$분` : `$${h}$시간`;
        const lo = raw[0].lo!.t;
        const hiT = raw[0].hi!.t;
        return {
          branch:
            L === v2
              ? "뛰는 속력으로 분모를 맞춤"
              : "두 속력의 최소공배수로 분모를 맞춤",
          slots: [D, v1, v2, h1, m1, h2, m2],
          answer,
          steps: [
            `걸어간 거리가 $x\\,\\mathrm{km}$이면 뛰어간 거리는 $(${D}-x)\\,\\mathrm{km}$이므로 걸리는 시간은 $\\left(\\dfrac{x}{${v1}}+\\dfrac{${D}-x}{${v2}}\\right)$시간이다.`,
            `${timeT(h1, m1)}은 $${num(T1)}$시간, ${timeT(h2, m2)}은 $${num(T2)}$시간이므로 $${num(T1)}\\le \\dfrac{x}{${v1}}+\\dfrac{${D}-x}{${v2}}\\le ${num(T2)}$이다.`,
            `각 변에 $${L}$을 곱하면 $${num(fmul(F(L), T1))}\\le ${cx(cw)}+${cr === 1 ? "" : cr}(${D}-x)\\le ${num(fmul(F(L), T2))}$이고, 정리하면 ${g === 1 ? `$${lo}\\le x\\le ${hiT}$이다` : `$${num(fsub(fmul(F(L), T1), F(cr * D)))}\\le ${cx(g)}\\le ${num(fsub(fmul(F(L), T2), F(cr * D)))}$이고, 각 변을 $${g}$로 나누면 $${lo}\\le x\\le ${hiT}$이다`}.`,
            `걸어간 거리는 $0$보다 크고 전체 거리 $${D}\\,\\mathrm{km}$보다 작아야 하므로 $0<x<${D}$이다.`,
            capped
              ? `$${hiT}\\ge ${D}$이므로 두 범위의 공통부분은 ${answer}이다.`
              : `$${hiT}<${D}$이므로 두 범위의 공통부분은 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([D, v1, v2, h1, m1, h2, m2]) {
        need(Number(m1) < 60 && Number(m2) < 60, "분이 60보다 작아야 합니다.");
        const body = `\\dfrac{x}{${v1}}+\\dfrac{${D}-x}{${v2}}`;
        const time = [
          `${body}\\ge \\dfrac{${60 * Number(h1) + Number(m1)}}{60}`,
          `${body}\\le \\dfrac{${60 * Number(h2) + Number(m2)}}{60}`,
        ];
        const r = solve([...time, "x>0", `x<${D}`]);
        // 시간만으로 정한 위 끝도 풀이에 나온다 — 거리의 제한에 가려도 시간의 수를 읽게 한다.
        return res(writeRegion(r), endsOf(r), endsOf(solve(time)));
      },
    }),
    spec({
      key: "solution-but-no-integer",
      format: "단답형",
      difficulty: "심화중",
      title: "해는 있지만 정수인 해는 없도록 하는 상수의 범위",
      ability: "reasoning",
      plan: "해가 존재할 조건과 수만 있는 부등식의 해에 속하는 정수 가운데 끝점에 가장 가까운 것이 해에 들지 않을 조건을 따로 세운다. 두 조건 모두 끝점이 같을 때의 등호를 따져 한 부등식으로 모으고 상수에 대하여 푼다.",
      why: "해가 존재할 조건과 정수인 해가 없을 조건을 함께 세우고, 두 끝에서 등호를 각각 정해야 한다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `연립부등식 ${SYS}의 해는 존재하지만 정수인 해는 존재하지 않도록 하는 상수 $a$의 값의 범위를 구하시오.`,
      args: [
        [
          [3, -1, 0, "\\ge", 1, 1],
          [3, 0, 0, "<", 1, 7],
        ],
        [
          [1, 1, 0, ">", 4, 0],
          [3, 0, 0, "\\ge", 1, -3],
        ],
        [
          [4, -2, 0, ">", 1, 3],
          [5, 0, -1, "\\le", 1, 9],
        ],
        [
          [5, -1, 0, "\\le", 2, 0],
          [4, 0, 0, ">", 1, -5],
        ],
        [
          [1, -1, -2, "\\ge", -1, 0],
          [3, 0, 0, "\\le", -1, 9],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        const lower = isUp(L1);
        need(lower !== isUp(L2), "두 해가 마주 보아야 합니다.");
        const t = endAt(L2);
        need(t.d !== 1, "수만 있는 부등식의 끝점이 분수여야 합니다.");
        const m = lower ? Math.floor(fv(t)) : Math.ceil(fv(t));
        const both = closed(L1) && closed(L2);
        const solved = lower
          ? boxForLetter(L1, m, !closed(L1), t, both)
          : boxForLetter(L1, t, both, m, !closed(L1));
        const R2 = xRegion(L2);
        const probe = fsweep([letterFor(L1, m), letterFor(L1, t)], (v) => {
          const s = meet(xRegion(L1, v), R2);
          return s.length > 0 && ints(s).length === 0;
        });
        need(
          regionT(probe) === regionT(solved.region),
          "범위가 맞지 않습니다.",
        );
        const E = endT(L1);
        const box = lower
          ? `${m}${closed(L1) ? "<" : "\\le "}${E}${both ? "\\le " : "<"}${num(t)}`
          : `${num(t)}${both ? "\\le " : "<"}${E}${closed(L1) ? "<" : "\\le "}${m}`;
        return {
          branch: both ? "끝점이 같아도 해가 있음" : "끝점이 같으면 해가 없음",
          slots: [linT(L1), linT(L2)],
          answer: aT(solved.region),
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `해가 존재하려면 $${E}$가 $${num(t)}$보다 ${lower ? (both ? "작거나 같아야" : "작아야") : both ? "크거나 같아야" : "커야"} 하고, 두 끝점이 같을 때는 ${both ? `두 부등식에 모두 등호가 있어 $x=${num(t)}$가 해이므로 같아도 된다` : "한쪽에 등호가 없어 해가 없으므로 같으면 안 된다"}.`,
            `둘째 부등식의 해에 속하는 정수 가운데 ${lower ? "가장 큰" : "가장 작은"} 것은 $${m}$이고, 첫째 부등식의 해는 ${lower ? "오른쪽" : "왼쪽"}으로 열려 있으므로 $${m}$이 첫째 부등식의 해에 속하지 않으면 다른 정수도 속하지 않는다. 따라서 정수인 해가 없으려면 $${m}$이 첫째 부등식의 해에 속하지 않아야 하고, 끝점이 $${m}$과 같을 때는 $${m}$이 해에 ${closed(L1) ? "속하므로 같으면 안 된다" : "속하지 않으므로 같아도 된다"}.`,
            `두 조건을 함께 쓰면 $${box}$이다. ${solved.text}`,
          ],
        };
      },
      check([t1, t2]) {
        const r = aRange(
          [t1, t2],
          (s) => s.length > 0 && integers(s).length === 0,
          12,
        );
        return res(writeRegion(r, "a"), [endOf(t2), ...endsOf(r)]);
      },
    }),
    spec({
      key: "two-coefficient-letters",
      format: "단답형",
      difficulty: "심화중",
      title: "두 부등식의 x의 계수가 모두 상수인 연립부등식의 해가 주어질 때",
      ability: "understanding",
      plan: "두 부등식의 해 가운데 어느 것이 주어진 해의 어느 끝을 정하는지 모르므로, 부등식마다 두 끝을 차례로 맞추어 계수의 값을 구하고 계수의 부호와 등호가 맞는지 확인하여 하나를 고른다.",
      why: "부등식마다 어느 끝을 정하는지 가리는 판단과 계수의 부호로 나누는 판단이 두 번 있다.",
      concepts: [1],
      pre: [SYSTEM, AXB, GIVEN],
      prompt: `두 상수 $a$, $b$에 대하여 연립부등식 ${SYS}의 해가 $@$일 때, $a+b$의 값을 구하시오.`,
      args: [
        [4, ">", -18, ">", 2, -3],
        [3, "\\le", 4, "<", -1, 2],
        [-6, "<", -10, "\\ge", 3, 2],
        [6, "\\ge", -25, "\\ge", -2, 5],
        [12, ">", 21, "<", -4, -3],
      ] as [p: number, r1: Rel, q: number, r2: Rel, a: number, b: number][],
      make(p: number, r1: Rel, q: number, r2: Rel, a: number, b: number) {
        const sol = (c: Frac, rel: Rel, k: number): Region =>
          single(c.n > 0 ? rel : flipRel(rel), fdiv(F(k), c));
        const J = meet(sol(F(a), r1, p), sol(F(b), r2, q));
        need(
          J.length === 1 && !!J[0].lo && !!J[0].hi,
          "해가 양쪽으로 막혀야 합니다.",
        );
        const [lo, hi] = [J[0].lo!, J[0].hi!];
        const [loF, hiF] = [fdiv(F(p), F(a)), fdiv(F(q), F(b))].sort(
          (x, y) => fv(x) - fv(y),
        );
        const cands = (k: number) => [fdiv(F(k), loF), fdiv(F(k), hiF)];
        const hits = cands(p).flatMap((ca) =>
          cands(q).filter(
            (cb) =>
              regionT(meet(sol(ca, r1, p), sol(cb, r2, q))) === regionT(J),
          ),
        );
        need(hits.length === 1, "계수가 하나로 정해지지 않습니다.");
        const [loRel, hiRel] = [lo.in ? "\\ge " : ">", hi.in ? "\\le " : "<"];
        const over = (k: number, name: string) =>
          `${k < 0 ? "-" : ""}\\dfrac{${Math.abs(k)}}{${name}}`;
        const pick = (name: string, k: number, rel: Rel, value: number) => {
          const sides = [
            { end: lo, f: loF, rr: loRel, lower: true },
            { end: hi, f: hiF, rr: hiRel, lower: false },
          ].map(({ end: e, f, rr, lower }) => {
            const sgn = lower === up(rel) ? 1 : -1;
            const sr = sgn > 0 ? ">" : "<";
            if (e.in === strict(rel))
              return `해가 $x${rr}${e.t}$일 수는 없다. 부등식 $${name}x${rs(rel)}${k}$에 등호가 ${strict(rel) ? "없기" : "있기"} 때문이다.`;
            const c = fdiv(F(k), f);
            const ok = Math.sign(fv(c)) === sgn;
            return `해가 $x${rr}${e.t}$이려면 $${name}${sr}0$이고 $${over(k, name)}=${e.t}$이어야 하므로 $${name}=${num(c)}$인데, 이것은 $${name}${sr}0$을 ${ok ? "만족시킨다" : "만족시키지 않는다"}.`;
          });
          return `부등식 $${name}x${rs(rel)}${k}$의 해는 $${name}>0$이면 $x${rs(rel)}${over(k, name)}$, $${name}<0$이면 $x${rs(flipRel(rel))}${over(k, name)}$이다. ${sides.join(" ")} 따라서 $${name}=${value}$이다.`;
        };
        const v = a + b;
        return {
          branch:
            strict(r1) === strict(r2)
              ? "부호로 짝이 정해짐"
              : "등호로 짝이 정해짐",
          slots: [`ax${rs(r1)}${p}`, `bx${rs(r2)}${q}`, ivT(J[0])],
          answer: `$${v}$`,
          steps: [
            `$a=0$이면 첫째 부등식은 $x$에 관계없이 참이거나 거짓이 되어 해가 모든 실수이거나 없으므로 $a\\ne 0$이고, 같은 까닭으로 $b\\ne 0$이다. 따라서 두 부등식의 해는 하나가 $x${loRel}${lo.t}$, 다른 하나가 $x${hiRel}${hi.t}$이어야 한다.`,
            pick("a", p, r1, a),
            pick("b", q, r2, b),
            `따라서 $a+b=${sumT(a, b)}=${v}$이다.`,
          ],
        };
      },
      check([t1, t2, given]) {
        const { a, b } = twoLetters(t1, t2, solve([given]));
        return res(plus(a, b), [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "coefficient-letter-no-solution-cases",
      format: "서술형",
      difficulty: "심화중",
      title: "x의 계수에 상수가 든 연립부등식의 해가 없을 조건",
      ability: "reasoning",
      plan: "x의 계수가 양수, 0, 음수인 세 경우로 나누어 첫째 부등식의 해를 구한다. 계수가 0이면 등호가 있는지로 참과 거짓을 정하고, 나머지 두 경우는 둘째 부등식의 해와 마주 보는 쪽에서만 해가 없을 수 있음을 따져 범위를 모은다.",
      why: "계수의 부호로 경우를 나누는 판단, 계수가 0인 경우를 따로 보는 판단, 끝점이 같을 때 등호를 정하는 판단이 있다.",
      concepts: [1],
      pre: [SYSTEM, AXB, LETTER],
      prompt: `연립부등식 ${SYS}의 해가 없도록 하는 상수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, "<", [2, 0, 3, "\\le", 1, 2]],
        [-2, "\\le", [3, 0, 0, "<", 1, -12]],
        [3, "\\le", [3, 0, -1, "<", 1, 1]],
        [-1, "<", [4, 0, 3, "\\le", 2, -5]],
        [2, "<", [1, 0, -2, "\\le", 0, -1]],
      ] as [k: number, rel: Rel, L2: Lin][],
      make(k: number, rel: Rel, L2: Lin) {
        const c = endAt(L2);
        const R2 = xRegion(L2);
        const coefT = `a${k > 0 ? `-${k}` : `+${-k}`}`;
        const endTx = `a${k > 0 ? `+${k}` : `-${-k}`}`;
        const text = `ax+${k * k}${rs(rel)}${cx(k)}+a^2`;
        const R1 = (v: Frac, flipPos = false, wrongZero = false): Region => {
          const A = fsub(v, F(k));
          if (A.n === 0) return holdsNum(0, rel, 0) !== wrongZero ? [{}] : [];
          const pos = A.n > 0;
          return single(pos && !flipPos ? rel : flipRel(rel), fadd(v, F(k)));
        };
        const bound = fsub(c, F(k));
        const cuts = [F(k), bound];
        const none = (f: (v: Frac) => Region) =>
          fsweep(cuts, (v) => meet(f(v), R2).length === 0);
        const r = none((v) => R1(v));
        const answer = aT(r);
        const zeroSlip = aT(none((v) => R1(v, false, true)));
        const flipSlip = aT(none((v) => R1(v, true)));
        const togSlip = aT(
          r.map((iv) => ({
            ...(iv.lo && {
              lo:
                Math.abs(iv.lo.v - fv(bound)) < 1e-12
                  ? { ...iv.lo, in: !iv.lo.in }
                  : iv.lo,
            }),
            ...(iv.hi && {
              hi:
                Math.abs(iv.hi.v - fv(bound)) < 1e-12
                  ? { ...iv.hi, in: !iv.hi.in }
                  : iv.hi,
            }),
          })),
        );
        apart(answer, zeroSlip, "계수가 0인 경우의 오류");
        apart(answer, flipSlip, "계수가 양수인 경우의 오류");
        apart(answer, togSlip, "계수가 음수인 경우의 오류");
        const caseText = (sgn: ">" | "<", rr: Rel) => {
          const head = `$a${sgn}${k}$이면 $${coefT}${sgn}0$이므로 양변을 $${coefT}$로 나누면 ${sgn === "<" ? "부등호의 방향이 바뀌어 " : ""}$x${rs(rr)}${endTx}$이다.`;
          if (up(rr) === up(solRel(L2)))
            return `${head} 이 해는 둘째 부등식의 해 $${solT(L2)}$와 같은 쪽으로 열려 있으므로 공통부분이 항상 있다.`;
          const both = !strict(rr) && closed(L2);
          const condRel: Rel = up(rr)
            ? both
              ? ">"
              : "\\ge"
            : both
              ? "<"
              : "\\le";
          const caseR = meet(single(condRel, bound), single(sgn, F(k)));
          return `${head} 둘째 부등식의 해 $${solT(L2)}$와 공통부분이 없으려면 $${endTx}${rs(condRel)}${num(c)}$이어야 하고, 끝점이 같을 때는 ${both ? "두 부등식에 모두 등호가 있어 해가 있으므로 같으면 안 된다" : "한쪽에 등호가 없어 해가 없으므로 같아도 된다"}. $${endTx}${rs(condRel)}${num(c)}$에서 $a${rs(condRel)}${num(bound)}$이고, $a${sgn}${k}$와 함께 쓰면 ${caseR.length ? `${aT(caseR)}이다` : "이를 만족시키는 $a$는 없다"}.`;
        };
        const zeroText = strict(rel)
          ? `첫째 부등식을 만족시키는 $x$가 없다. 따라서 $a=${k}$일 때 연립부등식의 해는 없다.`
          : `모든 실수 $x$가 첫째 부등식을 만족시킨다. 따라서 $a=${k}$일 때 연립부등식의 해는 둘째 부등식의 해와 같아 해가 있다.`;
        return {
          branch: strict(rel)
            ? "계수가 0이면 해가 없음"
            : "계수가 0이면 해가 있음",
          slots: [text, linT(L2)],
          answer,
          steps: [
            solveT(L2, "둘째 부등식"),
            `첫째 부등식 $${text}$에서 이항하여 정리하면 $(${coefT})x${rs(rel)}a^2-${k * k}$이고, $a^2-${k * k}=(${coefT})(${endTx})$이므로 $(${coefT})x${rs(rel)}(${coefT})(${endTx})$이다.`,
            [
              `$a=${k}$이면 첫째 부등식의 양변이 모두 $0$이 되어, 부등호에 등호가 ${strict(rel) ? "없으므로" : "있으므로"} ${zeroText}`,
              `$a=${k}$인 경우를 따로 보았으나 해가 있는지 판단하지 못했다.`,
              `$a=${k}$를 처음 부등식에 넣어 $x$가 없어지는 것을 보고 참과 거짓을 정해도 된다.`,
              `$a=${k}$일 때 ${strict(rel) ? "모든 실수가 해라고" : "해가 없다고"} 보아 ${zeroSlip}로 답했다.`,
            ],
            [
              caseText(">", rel),
              `$a>${k}$일 때 해는 구했으나 둘째 부등식의 해와 견주지 못했다.`,
              `두 해를 수직선에 나타내어 공통부분이 있는지 확인해도 된다.`,
              `$a>${k}$일 때도 부등호의 방향을 바꾸어 ${flipSlip}로 답했다.`,
            ],
            [
              caseText("<", flipRel(rel)),
              `$a<${k}$일 때 부등호의 방향을 바꾸어 해는 구했으나 해가 없을 조건을 세우지 못했다.`,
              `끝점이 같아지는 $a$의 값을 넣어 공통부분이 있는지 확인하여 등호를 정해도 된다.`,
              `끝점이 같은 경우를 거꾸로 따져 ${togSlip}로 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const r = aRange([t1, t2], (s) => s.length === 0);
        const c = chain(t1);
        const d = minus(c.sides[0].base, c.sides[1].base);
        const k = zeroOf(coef(d, "x", 1), "a");
        need(!!k, "계수가 0이 되는 값을 찾을 수 없습니다.");
        return res(writeRegion(r, "a"), [eq("a", k!)], [endOf(t2)], endsOf(r));
      },
    }),
    spec({
      key: "production-max-profit",
      format: "서술형",
      difficulty: "심화중",
      title: "재료와 작업 시간의 제한 아래 이익이 가장 큰 생산",
      ability: "problem_solving",
      plan: "제품 A의 개수를 x로 놓고 재료와 작업 시간의 제한을 각각 x에 대한 부등식으로 세워 연립한다. 자연수인 x의 범위를 정한 뒤, 이익을 x의 식으로 나타내어 x가 커질 때 이익이 늘어나는지 줄어드는지 보고 범위의 끝에서 고른다.",
      why: "두 제한을 연립하는 판단, 끝점이 분수일 때 정수로 정하는 판단, 이익이 커지는 쪽 끝을 고르는 판단이 있다.",
      concepts: [4],
      pre: [SYSTEM, TWO_KINDS, CHEAPER],
      prompt: `어느 공장에서 두 제품 A, B를 합하여 $@$개 만들려고 한다. 제품 A 한 개를 만드는 데는 재료 $@\\,\\mathrm{kg}$, 작업 시간 $@$시간이 들고 이익은 $@$원이며, 제품 B 한 개를 만드는 데는 재료 $@\\,\\mathrm{kg}$, 작업 시간 $@$시간이 들고 이익은 $@$원이다. 재료는 $@\\,\\mathrm{kg}$ 이하, 작업 시간은 $@$시간 이하로 쓸 수 있을 때, 제품 A의 개수를 정하는 방법의 수와 얻을 수 있는 이익의 최댓값을 차례로 구하고, 그 과정을 서술하시오.`,
      args: [
        [20, [3, 2, 5000], [1, 4, 3000], 41, 66],
        [30, [2, 1, 4000], [1, 3, 6000], 49, 61],
        [25, [4, 2, 7000], [2, 5, 4000], 81, 95],
        [40, [3, 1, 2000], [2, 3, 5000], 95, 95],
        [36, [5, 3, 9000], [2, 6, 6000], 130, 170],
      ] as [
        N: number,
        A: [number, number, number],
        B: [number, number, number],
        M: number,
        H: number,
      ][],
      make(
        N: number,
        [p1, h1, r1]: [number, number, number],
        [p2, h2, r2]: [number, number, number],
        M: number,
        H: number,
      ) {
        need(p1 > p2 && h1 < h2 && r1 !== r2, "제한의 방향이 맞지 않습니다.");
        const U = F(M - p2 * N, p1 - p2);
        const Lw = F(h2 * N - H, h2 - h1);
        const [u, l] = [Math.floor(fv(U)), Math.ceil(fv(Lw))];
        need(l <= u && l >= 1 && u < N, "범위가 맞지 않습니다.");
        const gain = (x: number) => r1 * x + r2 * (N - x);
        const best = r1 > r2 ? u : l;
        const P = gain(best);
        /** x 의 범위 lo..hi 에서 이익이 커지는 쪽(또는 거꾸로 본 쪽) 끝을 골랐을 때의 답 */
        const said = (lo: number, hi: number, reverse = false) =>
          `$${hi - lo + 1}$가지, $${gain(r1 > r2 !== reverse ? hi : lo)}$원`;
        const answer = said(l, u);
        // 잘못된 풀이 셋과 그 결과
        const slipMat = said(l, Math.min(Math.floor(M / p1), N - 1));
        const upFrac = U.d !== 1;
        need(upFrac || Lw.d !== 1, "분수인 끝점이 없습니다.");
        const slipRound = upFrac
          ? said(l, Math.ceil(fv(U)))
          : said(Math.floor(fv(Lw)), u);
        const slipEnd = said(l, u, true);
        apart(answer, slipMat, "재료 식의 오류");
        apart(answer, slipRound, "정수로 정하는 오류");
        apart(answer, slipEnd, "끝을 고르는 오류");
        const xs = Array.from({ length: u - l + 1 }, (_, i) => l + i);
        const d = r1 - r2;
        return {
          branch: r1 > r2 ? "A가 많을수록 이익" : "A가 적을수록 이익",
          slots: [N, p1, h1, r1, p2, h2, r2, M, H],
          answer,
          steps: [
            `제품 A를 $x$개 만들면 제품 B는 $(${N}-x)$개 만든다.`,
            [
              `재료의 제한에서 $${p1}x+${p2 === 1 ? "" : p2}(${N}-x)\\le ${M}$이고, 정리하면 ${p1 - p2 === 1 ? `$x\\le ${num(U)}$이다` : `$${cx(p1 - p2)}\\le ${M - p2 * N}$이고, 양변을 $${p1 - p2}$로 나누면 $x\\le ${num(U)}$이다`}. 작업 시간의 제한에서 $${h1 === 1 ? "" : h1}x+${h2}(${N}-x)\\le ${H}$이고, 정리하면 $${cx(h1 - h2)}\\le ${H - h2 * N}$이고, 양변을 음수 $${h1 - h2}$로 나누면 부등호의 방향이 바뀌어 $x\\ge ${num(Lw)}$이다.`,
              `두 제한 가운데 하나만 식으로 세워 풀었다.`,
              `B만 $${N}$개 만들 때를 기준으로, A를 하나 늘릴 때마다 재료가 $${p1 - p2}\\,\\mathrm{kg}$씩, 작업 시간이 $${h2 - h1}$시간씩 바뀜을 써서 세워도 된다.`,
              `재료의 식에 제품 B의 재료를 빠뜨려 ${slipMat}으로 답했다.`,
            ],
            [
              `두 범위의 공통부분은 $${num(Lw)}\\le x\\le ${num(U)}$이고, $x$는 자연수이므로 $x=${xs.length <= 5 ? listT(xs) : `${l}, ${l + 1}, \\cdots, ${u}`}$이다. 따라서 방법은 $${xs.length}$가지이다.`,
              `두 범위의 공통부분은 구했으나 자연수인 $x$를 정하지 못했다.`,
              `공통부분에 속하는 자연수를 수직선에서 세어도 된다.`,
              `분수인 끝점을 ${upFrac ? `올려 $x$의 최댓값을 $${Math.ceil(fv(U))}$` : `내려 $x$의 최솟값을 $${Math.floor(fv(Lw))}$`}로 잡아 ${slipRound}으로 답했다.`,
            ],
            [
              `이익은 $${r1}x+${r2}(${N}-x)=${d}x+${r2 * N}$(원)이므로 $x$가 ${d > 0 ? "클수록 커진다" : "작을수록 커진다"}. 따라서 $x=${best}$일 때 이익이 가장 크고, 그 값은 $${d}\\times ${best}+${r2 * N}=${P}$(원)이다.`,
              `이익을 $x$의 식으로 나타냈으나 어느 끝에서 가장 큰지 정하지 못했다.`,
              `범위의 두 끝 $x=${l}$, $x=${u}$에서 이익을 각각 구해 견주어도 된다.`,
              `이익이 커지는 쪽을 거꾸로 보아 $x=${r1 > r2 ? l : u}$를 골라 ${slipEnd}으로 답했다.`,
            ],
            `따라서 방법은 $${xs.length}$가지이고, 이익의 최댓값은 $${P}$원이다.`,
          ],
        };
      },
      check([N, p1, h1, r1, p2, h2, r2, M, H]) {
        const [n0, a1, b1, c1, a2, b2, c2, m0, k0] = [
          N,
          p1,
          h1,
          r1,
          p2,
          h2,
          r2,
          M,
          H,
        ].map(Number);
        const xs = Array.from({ length: n0 + 1 }, (_, i) => i).filter(
          (x) => a1 * x + a2 * (n0 - x) <= m0 && b1 * x + b2 * (n0 - x) <= k0,
        );
        const gains = xs.map((x) => c1 * x + c2 * (n0 - x));
        const best = Math.max(...gains);
        const at = xs[gains.indexOf(best)];
        return res(
          `$${xs.length}$가지, $${best}$원`,
          [n(m0 - a2 * n0, a1 - a2)],
          [n(b2 * n0 - k0, b2 - b1), xs[0], xs[xs.length - 1]],
          [at, best],
        );
      },
    }),

    /* ── 심화상 ── */
    spec({
      key: "integer-letter-both-ends",
      format: "객관식",
      difficulty: "심화상",
      title: "두 끝점이 모두 움직일 때 정수인 해의 개수로 정하는 정수 상수",
      ability: "reasoning",
      plan: "두 끝점이 모두 상수에 따라 움직이므로 해의 길이를 상수의 식으로 나타낸다. 길이가 ℓ인 범위에 속하는 정수는 ℓ-1개 이상 ℓ+1개 이하이므로 이것으로 정수인 상수의 후보를 줄이고, 후보마다 해를 구해 정수의 개수를 확인한다.",
      why: "해의 길이로 후보를 줄이는 판단, 끝점이 정수가 되는지가 상수에 따라 달라짐을 보는 판단, 후보마다 끝점의 등호를 따지는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `정수 $a$에 대하여 연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개일 때, 모든 $a$의 값의 합은?`,
      args: [
        [[2, -1, 0, "\\ge", 1, 0], [2, -1, -6, "<", 0, 0], 2, 3],
        [[2, -2, 2, ">", 0, 0], [3, -1, 0, "<", 0, 12], 2, 4],
        [[2, 1, 1, "\\ge", 0, 0], [3, -1, 0, "\\le", 0, 5], 2, 1],
        [[5, -1, 1, ">", 3, 0], [2, -1, 0, "\\le", 1, 2], 3, 2],
        [[2, 1, -1, "\\ge", 1, 0], [2, 1, 0, "<", 0, 5], 4, 0],
      ] as [L1: Lin, L2: Lin, count: number, under: number][],
      make(L1: Lin, L2: Lin, count: number, under: number) {
        need(isUp(L1) && !isUp(L2), "아래 끝과 위 끝이 하나씩이어야 합니다.");
        /** 정수 a 가운데 정수인 해가 count 개인 것. 끝없이 이어지면 undefined */
        const found = (A: Lin, B: Lin, k = count) => {
          const out: number[] = [];
          for (let v = -40; v <= 40; v++)
            if (ints(meet(xRegion(A, v), xRegion(B, v))).length === k)
              out.push(v);
          return out.length && out[0] > -40 && out[out.length - 1] < 40
            ? out
            : undefined;
        };
        const as = found(L1, L2);
        need(!!as && as.length >= 2, "정수인 상수가 둘 이상이어야 합니다.");
        const v = total(as!);
        const [e1, e2] = [endForm(L1), endForm(L2)];
        const D = (e1.d * e2.d) / gcdN(e1.d, e2.d);
        const [P, Q] = [
          (D / e2.d) * e2.b - (D / e1.d) * e1.b,
          (D / e2.d) * e2.k - (D / e1.d) * e1.k,
        ];
        need(P !== 0, "길이가 상수에 따라 바뀌어야 합니다.");
        const lenT =
          D === 1 ? lin(P, Q, "a") : `\\dfrac{${lin(P, Q, "a")}}{${D}}`;
        // (count-1)·D ≤ P a + Q ≤ (count+1)·D
        const [c1, c2] = [F(D * (count - 1) - Q, P), F(D * (count + 1) - Q, P)];
        const [aLo, aHi] = P > 0 ? [c1, c2] : [c2, c1];
        const cands = Array.from(
          { length: Math.floor(fv(aHi)) - Math.ceil(fv(aLo)) + 1 },
          (_, i) => Math.ceil(fv(aLo)) + i,
        );
        need(
          cands.length <= 6 && as!.every((x) => cands.includes(x)),
          "후보가 맞지 않습니다.",
        );
        const at = (x: number) => {
          const s = meet(xRegion(L1, x), xRegion(L2, x));
          const z = ints(s);
          need(s.length > 0, "후보에서 해가 없습니다.");
          return `$a=${x}$이면 해는 $${ivT(s[0])}$이고 정수인 해는 ${z.length ? `$${listT(z)}$로 $${z.length}$개` : "$0$개"}`;
        };
        // 0 은 합에 적지 않는다(«-1+0» 꼴을 피한다). 모두 0 이면 0 하나.
        const terms = as!.filter((x) => x !== 0);
        const sumT = terms.length
          ? terms.map((x, i) => (i && x >= 0 ? `+${x}` : `${x}`)).join("")
          : "0";
        const tog = (L: Lin): Lin => [
          L[0],
          L[1],
          L[2],
          toggle(L[3]),
          L[4],
          L[5],
        ];
        const list: [number, string][] = [];
        /** 잘못 고른 a 의 값들과 그 합을 보이는 오답. 합을 계산으로 쓸 수 없는(값이 하나뿐인) 것은 쓰지 않는다. */
        const add = (z: number[] | undefined, why: string, S?: Lin) => {
          if (!z || !z.length) return;
          if (z.length === 1) {
            // 값이 하나면 그 값에서의 끝점을 계산으로 보인다.
            if (S)
              list.push([
                z[0],
                `${why} $a=${z[0]}$일 때만 끝점 $${endT(S)}=${num(endAt(S, z[0]))}$에서 정수인 해가 $${count}$개라고 보고 $${z[0]}$를 답으로 골랐다.`,
              ]);
            return;
          }
          // 0 은 더하지 않는다. 0 이 아닌 값이 하나뿐이면 «0+1» 처럼 0 을 앞에 둔다(«-1+0» 꼴을 피한다).
          const nonzero = z.filter((x) => x);
          const order = nonzero.length > 1 ? nonzero : [0, ...nonzero];
          const sum = order
            .map((x, i) => (i && x >= 0 ? `+${x}` : `${x}`))
            .join("");
          list.push([
            total(z),
            `${why} $a=${listT(z)}$를 얻어 그 합을 $${sum}=${total(z)}$로 구했다.`,
          ]);
        };
        add(
          found(tog(L1), L2),
          "첫째 부등식의 해의 끝점이 정수일 때 그 정수가 해에 속하는지를 거꾸로 따져",
          L1,
        );
        add(
          found(L1, tog(L2)),
          "둘째 부등식의 해의 끝점이 정수일 때 그 정수가 해에 속하는지를 거꾸로 따져",
          L2,
        );
        add(
          found(tog(L1), tog(L2)),
          "두 끝점이 정수일 때 모두 등호를 거꾸로 따져",
        );
        add(
          cands.filter((x) => P * x + Q === D * count),
          `해의 길이 $${lenT}$가 $${count}$인 경우만 찾아`,
        );
        add(
          cands,
          "후보마다 정수인 해의 개수를 확인하지 않고 후보를 모두 더해",
        );
        add(
          found(letterSlip(L1), L2),
          "첫째 부등식에서 $a$가 든 항을 이항하면서 부호를 바꾸지 않아",
          letterSlip(L1),
        );
        add(
          found(L1, letterSlip(L2)),
          "둘째 부등식에서 $a$가 든 항을 이항하면서 부호를 바꾸지 않아",
          letterSlip(L2),
        );
        add(
          cands.filter(
            (x) => D * (count - 1) < P * x + Q && P * x + Q < D * (count + 1),
          ),
          `후보를 $${count - 1}<${lenT}<${count + 1}$로 등호 없이 좁히고 그 후보를 모두 더해`,
        );
        add(
          found(L1, L2, count + 1),
          `정수인 해가 $${count + 1}$개가 되는 경우를 찾아`,
        );
        if (count > 1)
          add(
            found(L1, L2, count - 1),
            `정수인 해가 $${count - 1}$개가 되는 경우를 찾아`,
          );
        return {
          branch: closed(L1) ? "아래 끝을 포함" : "아래 끝을 포함하지 않음",
          slots: [linT(L1), linT(L2), count],
          answer: `$${v}$`,
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `공통부분의 길이는 $${endT(L2)}-${wrapT(endT(L1))}=${lenT}$이다. 길이가 $\\ell$인 범위에 속하는 정수는 $\\ell-1$개 이상 $\\ell+1$개 이하이므로 $${count - 1}\\le ${lenT}\\le ${count + 1}$이어야 하고, 이를 풀면 $${num(aLo)}\\le a\\le ${num(aHi)}$이다. 따라서 정수 $a$의 후보는 $${listT(cands)}$이다.`,
            `${cands.map(at).join(", ")}이다.`,
            `따라서 정수인 해가 $${count}$개인 $a$는 $${listT(as!)}$이고, 그 합은 $${terms.length > 1 ? `${sumT}=` : ""}${v}$이다.`,
          ],
          wrong: ordered(v, list, under),
        };
      },
      check([t1, t2, count]) {
        const k = Number(count);
        const r = aRange([t1, t2], (s) => integers(s).length === k);
        need(
          r.length > 0 && r.every((iv) => iv.lo && iv.hi),
          "정수인 상수가 끝없이 이어집니다.",
        );
        const as = integers(r);
        need(as.length > 0, "정수인 상수가 없습니다.");
        return res(total(as), [endOf(t1)], [endOf(t2)], as);
      },
    }),
    spec({
      key: "budget-ratio-purchase",
      format: "객관식",
      difficulty: "심화상",
      title: "금액의 범위와 개수의 비율을 함께 만족시키는 구매",
      ability: "problem_solving",
      plan: "볼펜의 수를 x로 놓고 개수의 비율 조건, 개수의 차 조건, 금액의 범위를 각각 부등식으로 세운다. 금액의 식에서 x의 계수가 음수이므로 나눌 때 방향을 바꾸고, 아래 끝이 둘이므로 큰 쪽을 골라 공통부분에서 자연수를 고른다.",
      why: "비율 조건을 부등식으로 옮기는 판단, 음수로 나눌 때 방향을 바꾸는 판단, 두 아래 끝 가운데 어느 쪽이 공통부분을 정하는지 견주는 판단, 분수인 끝점에서 자연수를 정하는 판단이 있다.",
      concepts: [4],
      pre: [CHAIN, TWO_KINDS, WHOLE],
      prompt: [
        `한 자루에 $@$원인 볼펜과 한 권에 $@$원인 공책을 합하여 $@$개 사려고 한다. 전체 금액이 $@$원 이상 $@$원 이하이고, 공책의 수가 볼펜의 수의 $@$배보다 많으며, 공책의 수에서 볼펜의 수를 뺀 값이 $@$ 이하가 되도록 할 때, 살 수 있는 볼펜의 수를 모두 나열한 것은?`,
        `한 자루에 $@$원인 볼펜과 한 권에 $@$원인 공책을 합하여 $@$개 사려고 한다. 전체 금액이 $@$원 이상 $@$원 이하이고, 공책의 수가 볼펜의 수의 $@$배 이상이며, 공책의 수에서 볼펜의 수를 뺀 값이 $@$ 이하가 되도록 할 때, 살 수 있는 볼펜의 수를 모두 나열한 것은?`,
      ],
      args: [
        [600, 1000, 30, 25500, 28200, 2, 18, true],
        [800, 1500, 24, 30500, 33300, 3, 15, false],
        [700, 1100, 40, 39000, 41400, 3, 24, false],
        [400, 900, 25, 19400, 21600, 4, 20, true],
        [900, 1300, 36, 41300, 43600, 2, 17, false],
      ] as [
        p1: number,
        p2: number,
        N: number,
        B1: number,
        B2: number,
        k: number,
        D: number,
        more: boolean,
      ][],
      make(
        p1: number,
        p2: number,
        N: number,
        B1: number,
        B2: number,
        k: number,
        D: number,
        more: boolean,
      ) {
        need(p1 < p2, "볼펜이 더 싸야 합니다.");
        const g = p2 - p1;
        const [cost, hi] = [F(p2 * N - B2, g), F(p2 * N - B1, g)];
        // 공책 - 볼펜 = N - 2x ≤ D 에서 x ≥ (N - D)/2. 금액의 아래 끝과 견주어 큰 쪽이 아래 끝이다.
        const gap = F(N - D, 2);
        const binds = fless(cost, gap);
        const lo = binds ? gap : cost;
        const cap = F(N, k + 1);
        const show = (z: number[]) => z.map((v) => `$${v}$`).join(", ");
        const pick = (a: Frac, b: Frac, ratio: Region) =>
          show(
            ints(
              meetAll([{ lo: endOf2(a, true), hi: endOf2(b, true) }], ratio, [
                { lo: endOf2(F(0), false), hi: endOf2(F(N), false) },
              ]),
            ),
          );
        const ratioR = (strictR: boolean): Region =>
          single(strictR ? "<" : "\\le", cap);
        const answerZ = ints(
          meetAll(
            [{ lo: endOf2(lo, true), hi: endOf2(hi, true) }],
            ratioR(more),
            [{ lo: endOf2(F(0), false) }],
          ),
        );
        need(answerZ.length >= 2, "볼펜의 수가 둘 이상이어야 합니다.");
        // 차 조건이나 비율 조건을 지워도 답이 그대로면 그 조건은 발문에 있을 까닭이 없다.
        // 답은 한 구간이라 끝이 둘뿐이므로, 금액 조건은 두 끝 모두 견주어 지는 쪽으로 둔다
        // (아래 끝은 차 조건과, 위 끝은 비율 조건과 견준다).
        const without = (
          useGap: boolean,
          useRatio: boolean,
          useCost: boolean,
        ) =>
          Array.from({ length: N - 1 }, (_, i) => i + 1).filter((x) => {
            const paid = p1 * x + p2 * (N - x);
            return (
              (!useCost || (B1 <= paid && paid <= B2)) &&
              (!useRatio || (more ? N - x > k * x : N - x >= k * x)) &&
              (!useGap || N - 2 * x <= D)
            );
          });
        need(
          without(true, true, true).join() === answerZ.join() &&
            [without(false, true, true), without(true, false, true)].every(
              (z) => z.join() !== answerZ.join(),
            ) &&
            fless(cost, gap) &&
            fless(cap, hi),
          "차 조건이나 비율 조건을 지워도 답이 그대로입니다.",
        );
        const answer = show(answerZ);
        const costT = `$${num(lo)}\\le x\\le ${num(hi)}$`;
        const first = answerZ[0];
        const last = answerZ[answerZ.length - 1];
        const gapEq = `$${N}-2x\\le ${D}$`;
        const slips: [string, string][] = [
          [
            pick(lo, hi, [{}]),
            `공책의 수가 볼펜의 수의 $${k}$배라는 조건을 빠뜨리고 ${costT}만 썼다.`,
          ],
          binds
            ? [
                pick(cost, hi, ratioR(more)),
                `${gapEq}의 조건을 빠뜨려 $${num(cost)}\\le x${more ? "<" : "\\le "}${num(cap)}$인 자연수를 골랐다.`,
              ]
            : [
                pick(cost, fless(gap, hi) ? gap : hi, ratioR(more)),
                `${gapEq}를 풀면서 음수로 나눌 때 방향을 바꾸지 않아 $x\\le ${num(gap)}$로 보았다.`,
              ],
          [
            pick(lo, hi, ratioR(!more)),
            more
              ? `«보다 많다»를 «이상»으로 보아 등호를 넣어 $x\\le ${num(cap)}$와 ${costT}를 함께 썼다.`
              : `«이상»을 «보다 많다»로 보아 등호를 빼 $x<${num(cap)}$와 ${costT}를 함께 썼다.`,
          ],
          [
            pick(lo, hi, single(more ? "\\ge" : ">", cap)),
            `비율 조건의 부등호를 거꾸로 세워 $x${more ? "\\ge " : ">"}${num(cap)}$와 ${costT}를 함께 썼다.`,
          ],
          [
            show(answerZ.map((x) => N - x).reverse()),
            `볼펜의 수 대신 공책의 수 $${N}-${last}=${N - last}$부터 $${N}-${first}=${N - first}$까지를 답했다.`,
          ],
          ...(lo.d !== 1
            ? [
                [
                  pick(F(Math.floor(fv(lo))), hi, ratioR(more)),
                  `$x\\ge ${num(lo)}$에서 가장 작은 자연수를 $${Math.floor(fv(lo))}$로 잡아 $x\\ge ${Math.floor(fv(lo))}$로 보았다.`,
                ] as [string, string],
              ]
            : []),
        ].filter(([z]) => z.length > 0) as [string, string][];
        return {
          form: more ? 0 : 1,
          branch: more ? "보다 많다" : "이상",
          slots: [p1, p2, N, B1, B2, k, D],
          answer,
          steps: [
            `볼펜을 $x$자루 사면 공책은 $(${N}-x)$권이다.`,
            `공책의 수가 볼펜의 수의 $${k}$배${more ? "보다 많으므로" : " 이상이므로"} $${N}-x${more ? ">" : "\\ge "}${k}x$이고, 이항하여 정리하면 $${k + 1}x${more ? "<" : "\\le "}${N}$이므로 $x${more ? "<" : "\\le "}${num(cap)}$이다.`,
            `공책의 수에서 볼펜의 수를 뺀 값은 $(${N}-x)-x=${N}-2x$이므로 $${N}-2x\\le ${D}$이고, $-2x\\le ${D - N}$의 양변을 음수 $-2$로 나누면 $x\\ge ${num(gap)}$이다.`,
            `전체 금액은 $(${p1}x+${p2}(${N}-x))$원이므로 $${B1}\\le ${p1}x+${p2}(${N}-x)\\le ${B2}$이고, 정리하면 $${B1}\\le ${p2 * N}-${g}x\\le ${B2}$이다. 각 변에서 $${p2 * N}$을 빼면 $${B1 - p2 * N}\\le -${g}x\\le ${B2 - p2 * N}$이고, 각 변을 음수 $-${g}$로 나누면 부등호의 방향이 바뀌어 $${num(cost)}\\le x\\le ${num(hi)}$이다.`,
            `아래 끝 $${num(gap)}$과 $${num(cost)}$ 가운데 큰 것은 $${num(lo)}$이므로, 세 조건을 함께 쓰면 $${num(lo)}\\le x${more ? "<" : "\\le "}${num(cap)}$이고, $x$는 자연수이므로 $x=${listT(answerZ)}$이다.`,
            `따라서 살 수 있는 볼펜의 수는 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([p1, p2, N, B1, B2, k, D], form) {
        const [a, b, m, lo, hi, r, d] = [p1, p2, N, B1, B2, k, D].map(Number);
        const z = Array.from({ length: m - 1 }, (_, i) => i + 1).filter((x) => {
          const cost = a * x + b * (m - x);
          const ok = form === 0 ? m - x > r * x : m - x >= r * x;
          return lo <= cost && cost <= hi && ok && m - x - x <= d;
        });
        const g = b - a;
        return res(
          z.map((v) => `$${v}$`).join(", "),
          [n(m, r + 1)],
          [n(m - d, 2)],
          [n(b * m - hi, g), n(b * m - lo, g)],
          [z[0], z[z.length - 1]],
        );
      },
    }),
    spec({
      key: "letter-sign-reciprocal-end",
      format: "단답형",
      difficulty: "심화상",
      title: "x의 계수인 상수의 부호를 나누어 정하는 정수인 해의 개수",
      ability: "understanding",
      plan: "x의 계수 a의 부호로 경우를 나눈다. 둘째 부등식의 해와 같은 쪽으로 열리는 갈래는 정수가 끝없이 많고, a=0이면 해가 없거나 정수가 끝없이 많으므로 남는 갈래는 하나이다. 그 갈래에서 끝점을 분수 꼴로 나타내고, 정수인 해의 개수에서 끝점의 범위를 세운 뒤 두 부등식으로 나누어 양수 a 또는 -a를 곱해 a의 범위로 바꾼다.",
      why: "a의 부호에 따라 나누는 방향이 바뀌는 판단, 두 해가 같은 쪽으로 열려 정수가 끝없이 많은 갈래를 버리는 판단, a=0일 때를 따로 따지는 판단, 끝점의 등호를 정하는 판단, 상수로 나눈 꼴의 범위를 a의 범위로 바꾸는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, AXB, COUNT],
      prompt: `실수 $a$에 대하여 연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개일 때, $a$의 값의 범위를 구하시오.`,
      args: [
        // 첫째와 넷째는 둘째 부등식이 아래 끝이라 a<0 인 갈래에서 답이 나온다.
        [-10, "\\ge", [2, 0, -1, "\\ge", 0, 3], 3],
        [6, ">", [2, 0, 3, "\\le", 1, 7], 3],
        [10, "\\ge", [4, 0, 0, "<", 2, 12], 4],
        [-7, ">", [3, 0, 2, ">", 1, -4], 5],
        [9, "\\ge", [5, 0, -1, "\\le", 2, 12], 1],
      ] as [p: number, rel: Rel, L2: Lin, count: number][],
      make(p: number, rel: Rel, L2: Lin, count: number) {
        if (isUp(L2)) return negative(p, rel, L2, count);
        need(up(rel) && !isUp(L2), "아래 끝과 위 끝이 하나씩이어야 합니다.");
        const t = endAt(L2);
        const m = closed(L2) || t.d !== 1 ? Math.floor(fv(t)) : fv(t) - 1;
        const lo = m - count;
        need(lo >= 1, "끝점의 범위가 양수여야 합니다.");
        const want = Array.from({ length: count }, (_, i) => lo + 1 + i);
        const open = strict(rel);
        // open: lo ≤ p/a < lo+1 → p/(lo+1) < a ≤ p/lo. closed: lo < p/a ≤ lo+1 → p/(lo+1) ≤ a < p/lo
        const r: Region = [
          { lo: endOf2(F(p, lo + 1), !open), hi: endOf2(F(p, lo), open) },
        ];
        const R2 = xRegion(L2);
        const probe = fsweep(
          [F(p, lo + 1), F(p, lo), F(0)],
          (v) =>
            v.n > 0 &&
            ints(meet(single(rel, fdiv(F(p), v)), R2)).length === count,
        );
        need(regionT(probe) === regionT(r), "범위가 맞지 않습니다.");
        const [l1, l2] = open ? ["\\le ", "<"] : ["<", "\\le "];
        const E = `\\dfrac{${p}}{a}`;
        return {
          branch: open ? "끝점을 포함하지 않음" : "끝점을 포함",
          slots: [`ax${rs(rel)}${p}`, linT(L2), count],
          answer: aT(r),
          steps: [
            solveT(L2, "둘째 부등식"),
            `$a<0$이면 첫째 부등식의 양변을 음수 $a$로 나누어 $x${rs(flip(rel))}${E}$이므로, 두 해가 모두 위 끝만 있어 공통부분에 속하는 정수가 끝없이 많다. $a=0$이면 첫째 부등식의 좌변은 $x$에 관계없이 $0$이 되어 $${p}$보다 작으므로 해가 없다. 따라서 $a>0$이어야 한다.`,
            `$a>0$이므로 첫째 부등식 $ax${rs(rel)}${p}$의 양변을 $a$로 나누면 $x${rs(rel)}${E}$이다.`,
            `둘째 부등식의 해에 속하는 정수는 큰 것부터 $${m}, ${m - 1}, ${m - 2}, \\cdots$이므로, 정수 $x$가 $${count}$개이려면 공통부분에 속하는 정수가 $${listT(want)}$이어야 한다. 곧 $${lo + 1}$은 첫째 부등식의 해에 속하고 $${lo}$는 속하지 않아야 하므로 $${lo}${l1}${E}${l2}${lo + 1}$이다.`,
            `$${lo}${l1}${E}$에서 양변에 양수 $a$를 곱하면 ${lo === 1 ? `$a${open ? "\\le " : "<"}${p}$이고,` : `$${cx(lo, "a")}${l1}${p}$이므로 $a${open ? "\\le " : "<"}${num(F(p, lo))}$이고,`} $${E}${l2}${lo + 1}$에서 양변에 양수 $a$를 곱하면 $${p}${l2}${cx(lo + 1, "a")}$이므로 $a${open ? ">" : "\\ge "}${num(F(p, lo + 1))}$이다.`,
            `따라서 구하는 범위는 ${aT(r)}이다.`,
          ],
        };
      },
      check([t1, t2, count]) {
        const k = Number(count);
        // a 의 부호를 미리 정하지 않는다 — 끝없이 많은 정수 · 해가 없음도 그대로 센다.
        const r = letterRangeOf(
          [t1, t2],
          (s) => s.every((iv) => iv.lo && iv.hi) && integers(s).length === k,
          "a",
          12,
          -12,
          12,
        );
        return res(writeRegion(r, "a"), [endOf(t2), ...endsOf(r)]);
      },
    }),
    spec({
      key: "exactly-one-integer-union",
      format: "단답형",
      difficulty: "심화상",
      title: "정수인 해가 오직 하나가 되도록 하는 상수의 범위",
      ability: "reasoning",
      plan: "하나뿐인 정수인 해를 p로 놓고, 두 끝점 각각에 대하여 상수의 범위를 p의 식으로 세운다. 두 범위가 겹치는 정수 p를 모두 찾은 뒤 p마다 공통부분을 구해 합친다.",
      why: "정수인 해를 문자로 놓고 두 끝에서 조건을 세우는 판단, 두 범위가 겹칠 p를 찾는 판단, p마다 구한 범위를 합치는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 오직 하나뿐이도록 하는 상수 $a$의 값의 범위를 구하시오.`,
      args: [
        [
          [4, -1, 0, ">", 2, 0],
          [2, -1, 2, "\\le", 1, 0],
        ],
        // 두 끝점의 분모(첫째, 둘째)가 (2, 1) · (3, 1) · (3, 2) · (4, 1) · (5, 2)로 모두 다르다 —
        // 분모가 같으면 x 와 a 를 평행이동해 같은 문항이 된다.
        [
          [5, -1, 0, ">", 2, 0],
          [2, -1, 1, "\\le", 1, 0],
        ],
        [
          [5, -1, -1, ">", 2, 0],
          [3, -1, 0, "\\le", 1, 1],
        ],
        [
          [4, -1, -1, ">", 0, 0],
          [2, -1, 0, "\\le", 0, 0],
        ],
        [
          [6, -1, 1, ">", 1, 0],
          [3, -1, 2, "\\le", 1, 0],
        ],
      ] as [L1: Lin, L2: Lin][],
      make(L1: Lin, L2: Lin) {
        need(
          isUp(L1) && !closed(L1) && !isUp(L2) && closed(L2),
          "열린 아래 끝과 닫힌 위 끝이어야 합니다.",
        );
        const [e1, e2] = [endForm(L1), endForm(L2)];
        need(
          e1.b === 1 && e2.b === 1 && e1.d > e2.d,
          "끝점의 꼴이 맞지 않습니다.",
        );
        const [d1, k1, d2, k2] = [e1.d, e1.k, e2.d, e2.k];
        // p 에 대하여: [d1 p - d1 - k1, d1 p - k1) 와 [d2 p - k2, d2 p + d2 - k2)
        const pl = F(k1 - k2, d1 - d2);
        const ph = F(d1 + d2 + k1 - k2, d1 - d2);
        const ps = Array.from(
          { length: Math.ceil(fv(ph)) - Math.floor(fv(pl)) - 1 },
          (_, i) => Math.floor(fv(pl)) + 1 + i,
        );
        need(ps.length >= 2, "정수 p가 둘 이상이어야 합니다.");
        const piece = (p: number): Region => {
          const a = Math.max(d1 * p - d1 - k1, d2 * p - k2);
          const b = Math.min(d1 * p - k1, d2 * p + d2 - k2);
          return [{ lo: endOf2(F(a), true), hi: endOf2(F(b), false) }];
        };
        const r = ps.map(piece).reduce((x, y) => join(x, y));
        const probe = fsweep(
          ps
            .flatMap((p) => [
              d1 * p - d1 - k1,
              d1 * p - k1,
              d2 * p - k2,
              d2 * p + d2 - k2,
            ])
            .map((v) => F(v)),
          (v) => ints(meet(xRegion(L1, v), xRegion(L2, v))).length === 1,
        );
        need(regionT(probe) === regionT(r), "범위가 맞지 않습니다.");
        const P = (c: number, k: number) => lin(c, k, "p");
        const [lo1, hi1, lo2, hi2] = [
          P(d1, -d1 - k1),
          P(d1, -k1),
          P(d2, -k2),
          P(d2, d2 - k2),
        ];
        const answer = aT(r);
        return {
          branch: ps.length === 2 ? "p가 둘" : "p가 셋 이상",
          slots: [linT(L1), linT(L2)],
          answer,
          steps: [
            solveT(L1, "첫째 부등식"),
            solveT(L2, "둘째 부등식"),
            `하나뿐인 정수인 해를 $p$라 하면, $p$는 첫째 부등식의 해에 속하고 $p-1$은 속하지 않아야 하므로 $p-1\\le ${endT(L1)}<p$이고, 이를 $a$에 대하여 정리하면 $${lo1}\\le a<${hi1}$이다.`,
            `또 $p$는 둘째 부등식의 해에 속하고 $p+1$은 속하지 않아야 하므로 $p\\le ${endT(L2)}<p+1$이고, 이를 $a$에 대하여 정리하면 $${lo2}\\le a<${hi2}$이다.`,
            `두 범위가 겹쳐야 하므로 $${lo1}<${hi2}$이고 $${lo2}<${hi1}$이다. 이를 풀면 $${num(pl)}<p<${num(ph)}$이므로 정수 $p$는 $${listT(ps)}$이다.`,
            `${ps.map((p) => `$p=${p}$이면 $${d1 * p - d1 - k1}\\le a<${d1 * p - k1}$와 $${d2 * p - k2}\\le a<${d2 * p + d2 - k2}$의 공통부분은 ${aT(piece(p))}`).join("이고, ")}이다.`,
            `따라서 구하는 범위는 이들을 합친 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const r = aRange([t1, t2], (s) => integers(s).length === 1, 12);
        return res(writeRegion(r, "a"), endsOf(r));
      },
    }),
    spec({
      key: "two-moving-lower-ends",
      format: "서술형",
      difficulty: "심화상",
      title: "아래 끝이 둘인 연립부등식에서 정수인 해의 개수",
      ability: "reasoning",
      plan: "상수가 든 두 부등식의 해가 모두 오른쪽으로 열려 있으므로 두 끝점의 크기를 비교해 공통부분의 왼쪽 끝을 정한다. 정수인 해의 개수에서 왼쪽 끝의 범위를 세우고, 어느 끝점이 왼쪽 끝인지에 따라 경우를 나누어 상수의 범위를 구해 합친다.",
      why: "두 끝점의 크기를 비교해 경우를 나누는 판단, 정수의 개수에서 끝점의 범위를 정하는 판단, 경우마다 구한 범위를 합치는 판단이 있다.",
      concepts: [3],
      pre: [SYSTEM, COUNT, LETTER],
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\\\ @\\end{cases}$를 만족시키는 정수 $x$가 $@$개가 되도록 하는 상수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [2, -1, 0, ">", 1, 0],
          [4, -4, 3, ">", 2, 0],
          [3, 0, -2, "\\le", 2, 1],
          2,
        ],
        [
          [4, -1, -1, ">", 2, 0],
          [2, -2, 1, ">", 0, 0],
          [2, 0, 1, "<", 1, 4],
          1,
        ],
        [
          [3, 1, 0, ">", 2, 0],
          [2, 6, -1, ">", 0, 0],
          [4, 0, -3, "\\le", 1, 0],
          2,
        ],
        [
          [3, -1, 0, ">", 2, 0],
          [4, -6, 1, ">", 2, 0],
          [5, 0, -1, "<", 3, 3],
          1,
        ],
        [
          [3, -1, 0, ">", 2, 1],
          [2, -3, 0, ">", 1, 0],
          [3, 0, 1, "\\le", 1, 9],
          3,
        ],
      ] as [A: Lin, B: Lin, C: Lin, count: number][],
      make(A: Lin, B: Lin, C: Lin, count: number) {
        need(
          isUp(A) && isUp(B) && !closed(A) && !closed(B) && !isUp(C),
          "끝점의 꼴이 맞지 않습니다.",
        );
        const t = endAt(C);
        const m = closed(C) || t.d !== 1 ? Math.floor(fv(t)) : fv(t) - 1;
        const lo = m - count;
        const want = Array.from({ length: count }, (_, i) => lo + 1 + i);
        const ge = compareForLetter(A, "\\ge", B);
        const lt = compareForLetter(A, "<", B);
        const boxA = boxForLetter(A, lo, true, lo + 1, false);
        const boxB = boxForLetter(B, lo, true, lo + 1, false);
        const [rA, rB] = [
          meet(boxA.region, ge.region),
          meet(boxB.region, lt.region),
        ];
        need(
          rA.length > 0 && rB.length > 0,
          "두 경우가 모두 범위를 내야 합니다.",
        );
        const r = join(rA, rB);
        const RC = xRegion(C);
        const probe = fsweep(
          [
            letterFor(A, lo),
            letterFor(A, lo + 1),
            letterFor(B, lo),
            letterFor(B, lo + 1),
          ],
          (v) =>
            ints(meetAll(xRegion(A, v), xRegion(B, v), RC)).length === count,
        );
        need(regionT(probe) === regionT(r), "범위가 맞지 않습니다.");
        const answer = aT(r);
        const onlyB = aT(boxB.region);
        const togA = aT(
          join(
            meet(boxForLetter(A, lo, false, lo + 1, true).region, ge.region),
            meet(boxForLetter(B, lo, false, lo + 1, true).region, lt.region),
          ),
        );
        const oneCase = aT(rA);
        apart(answer, onlyB, "끝점을 비교하는 오류");
        apart(answer, togA, "끝점의 범위의 오류");
        apart(answer, oneCase, "경우를 합치는 오류");
        const [EA, EB] = [endT(A), endT(B)];
        /** 왼쪽 끝이 E 인 경우: 끝점의 범위를 풀고 경우의 조건과 함께 쓴다 */
        const caseT = (
          when: Region,
          E: string,
          b: { text: string; region: Region },
          got: Region,
        ) =>
          `${aT(when)}일 때 $${lo}\\le ${E}<${lo + 1}$${b.text ? `에서 ${aT(b.region)}` : ""}이므로 ${aT(got)}이다.`;
        return {
          branch: ge.region[0]?.lo
            ? "상수가 클 때 첫째 끝점이 왼쪽 끝"
            : "상수가 작을 때 첫째 끝점이 왼쪽 끝",
          slots: [linT(A), linT(B), linT(C), count],
          answer,
          steps: [
            `${solveT(A, "첫째 부등식")} ${solveT(B, "둘째 부등식")} ${solveT(C, "셋째 부등식")}`,
            `첫째와 둘째 부등식의 해가 모두 오른쪽으로 열려 있으므로 두 끝점 가운데 크거나 같은 쪽이 공통부분의 왼쪽 끝이다.`,
            [
              `$${EA}\\ge ${EB}$를 풀면 ${aT(ge.region)}이므로 이때 왼쪽 끝은 $${EA}$이고, ${aT(lt.region)}이면 $${EB}$이다.`,
              `두 끝점을 비교했으나 경우를 나누지 못했다.`,
              `두 끝점의 차의 부호로 경우를 나누어도 된다.`,
              `둘째 끝점만 왼쪽 끝으로 써서 ${onlyB}로 답했다.`,
            ],
            `첫째와 둘째 부등식의 공통부분을 $x>L$이라 하면, 가장 작은 정수인 해 $k$에 대하여 $k-1\\le L<k$이다.`,
            [
              `공통부분의 정수는 $x${rs(solRel(C))}${num(t)}$에 속하는 가장 큰 정수 $${want[want.length - 1]}$에서 끝나는 연속한 정수이므로, $${want.length}$개이면 $${listT(want)}$이다. 이렇게 되려면 $${lo}\\le L<${lo + 1}$이다.`,
              `정수인 해가 무엇인지는 정했으나 왼쪽 끝의 범위를 세우지 못했다.`,
              `왼쪽 끝에 $${lo}$, $${lo + 1}$을 넣어 등호를 정해도 된다.`,
              `왼쪽 끝이 정수일 때의 등호를 거꾸로 따져 ${togA}로 답했다.`,
            ],
            caseT(ge.region, EA, boxA, rA),
            caseT(lt.region, EB, boxB, rB),
            [
              `두 경우를 합치면 구하는 범위는 ${answer}이다.`,
              `두 경우의 범위는 각각 구했으나 합치지 못했다.`,
              `수직선에 나타내어 합쳐도 된다.`,
              `첫째 끝점이 왼쪽 끝인 경우의 범위 ${oneCase}만 답했다.`,
            ],
          ],
        };
      },
      check([t1, t2, t3, count]) {
        const k = Number(count);
        const r = aRange(
          [t1, t2, t3],
          (s) => integers(s).length === k,
          12,
          -6,
          6,
        );
        const s = zeroOf(minus(endOf(t1), endOf(t2)), "a");
        need(!!s, "두 끝점이 같아지는 값을 찾을 수 없습니다.");
        return res(writeRegion(r, "a"), [s!], [endOf(t3)], endsOf(r));
      },
    }),
    spec({
      key: "percent-change-divisible",
      format: "서술형",
      difficulty: "심화상",
      title: "늘고 준 비율로 정하는 작년 학생 수의 개수",
      ability: "problem_solving",
      plan: "작년 남학생 수를 x로 놓고 늘어난 수와 줄어든 수로 전체의 변화를 x의 식으로 나타내어 A≤B≤C 꼴로 푼다. 늘어나고 줄어든 학생 수가 자연수여야 하므로 x가 어떤 수의 배수인지 정하고, 범위 안의 배수를 센다.",
      why: "비율로 변화량을 세우는 판단, 이어진 부등식을 푸는 판단, 사람 수가 자연수라는 조건에서 배수를 정하는 판단이 있다.",
      concepts: [4],
      pre: [CHAIN, APPLY, WHOLE],
      prompt: `어느 학교의 작년 학생 수는 $@$명이었다. 올해는 작년보다 남학생 수가 $@\\%$ 늘고 여학생 수가 $@\\%$ 줄어, 전체 학생 수가 작년보다 $@$명 이상 $@$명 이하 늘었다. 작년 남학생 수가 될 수 있는 값은 모두 몇 개인지 구하고, 그 과정을 서술하시오.`,
      args: [
        [600, 5, 5, 6, 12],
        [800, 10, 5, 12, 28],
        [450, 4, 2, 3, 9],
        [700, 6, 4, 2, 10],
        [1000, 8, 2, 20, 45],
      ] as [N: number, r1: number, r2: number, p: number, q: number][],
      make(N: number, r1: number, r2: number, p: number, q: number) {
        const g1 = 100 / gcdN(100, r1);
        const g2 = 100 / gcdN(100, r2);
        need(N % g2 === 0, "작년 학생 수가 맞지 않습니다.");
        const G = (g1 * g2) / gcdN(g1, g2);
        const s = r1 + r2;
        const [lo, hi] = [F(100 * p + r2 * N, s), F(100 * q + r2 * N, s)];
        const multiples = (a: Frac, b: Frac, step: number) =>
          Array.from({ length: N + 1 }, (_, i) => i).filter(
            (x) => x % step === 0 && fv(a) <= x && x <= fv(b),
          );
        const xs = multiples(lo, hi, G);
        need(xs.length >= 2, "값이 둘 이상이어야 합니다.");
        const count = xs.length;
        const ans = `$${count}$개`;
        const slip1 = `$${
          Array.from({ length: N + 1 }, (_, i) => i).filter((x) => {
            // 늘고 준 학생 수가 자연수이므로 x 는 0 도 N 도 아니다.
            const d = r1 * x + r2 * (N - x);
            return (
              x > 0 && x < N && x % G === 0 && 100 * p <= d && d <= 100 * q
            );
          }).length
        }$개`;
        const slip2 = `$${multiples(F(p + r2 * N, s), F(q + r2 * N, s), G).length}$개`;
        const slip3 = `$${multiples(lo, hi, 1).length}$개`;
        const slip4 = `$${count - 1}$개`;
        apart(ans, slip1, "식을 세우는 오류");
        apart(ans, slip2, "부등식을 푸는 오류");
        apart(ans, slip3, "배수 조건의 오류");
        apart(ans, slip4, "세는 오류");
        const f1 = num(F(r1, 100));
        const f2 = num(F(r2, 100));
        const list =
          xs.length <= 5
            ? listT(xs)
            : `${xs[0]}, ${xs[1]}, \\cdots, ${xs[xs.length - 1]}`;
        return {
          branch:
            G === g1
              ? "남학생 쪽이 배수를 정함"
              : "두 조건을 함께 써서 배수를 정함",
          slots: [N, r1, r2, p, q],
          answer: ans,
          steps: [
            `작년 남학생 수를 $x$명이라 하면 작년 여학생 수는 $(${N}-x)$명이고, 올해 남학생은 $${f1}x$명 늘고 여학생은 $${f2}(${N}-x)$명 줄었다.`,
            [
              `전체 학생 수의 변화는 $${f1}x-${f2}(${N}-x)$명이다.`,
              `한쪽의 변화만 바르게 나타냈다.`,
              `올해의 학생 수에서 작년의 $${N}$을 빼서 나타내도 된다.`,
              `줄어든 여학생 수를 더하여 ${slip1}로 답했다.`,
            ],
            `$${p}\\le ${f1}x-${f2}(${N}-x)\\le ${q}$의 각 변에 $100$을 곱하면 $${100 * p}\\le ${s}x-${r2 * N}\\le ${100 * q}$이다.`,
            [
              `각 변에 $${r2 * N}$을 더한 뒤 $${s}$로 나누면 $${num(lo)}\\le x\\le ${num(hi)}$이다.`,
              `부등식은 세웠으나 $x$의 범위를 구하지 못했다.`,
              `두 부등식으로 나누어 풀어도 된다.`,
              `$${p}$와 $${q}$에 $100$을 곱하지 않아 ${slip2}로 답했다.`,
            ],
            `$${f1}x$와 $${f2}(${N}-x)$가 자연수이므로 $x$는 $${g1}$의 배수이고 $${N}-x$는 $${g2}$의 배수이다.`,
            [
              `${
                g1 === g2
                  ? `$${N}$이 $${g2}$의 배수이므로 두 조건은 $x$가 $${G}$의 배수인 것과 같다.`
                  : `$${N}$이 $${g2}$의 배수이므로 $x$는 $${g1}$과 $${g2}$의 공배수, 곧 $${G}$의 배수이다.`
              }`,
              `늘고 준 학생 수가 자연수임은 썼으나 $x$의 배수 조건을 정하지 못했다.`,
              `범위의 수를 넣어 늘고 준 학생 수가 자연수인지 확인해도 된다.`,
              `자연수 조건을 빠뜨려 범위의 자연수를 모두 세어 ${slip3}로 답했다.`,
            ],
            [
              `$${num(lo)}\\le x\\le ${num(hi)}$인 $${G}$의 배수는 $${list}$이므로 그 개수는 $${count}$이다.`,
              `범위 안의 배수를 찾았으나 일부를 빠뜨려 개수를 바르게 세지 못했다.`,
              `양 끝 배수의 차를 $${G}$로 나누고 $1$을 더해도 된다.`,
              `양 끝 배수의 차를 $${G}$로 나누기만 하여 ${slip4}로 답했다.`,
            ],
            `따라서 작년 남학생 수가 될 수 있는 값은 모두 $${count}$개이다.`,
          ],
        };
      },
      check([N, r1, r2, p, q]) {
        const [m, a, b, lo, hi] = [N, r1, r2, p, q].map(Number);
        const xs = Array.from({ length: m + 1 }, (_, i) => i).filter(
          (x) =>
            (a * x) % 100 === 0 &&
            (b * (m - x)) % 100 === 0 &&
            100 * lo <= a * x - b * (m - x) &&
            a * x - b * (m - x) <= 100 * hi,
        );
        const steps = xs.slice(1).map((x, i) => x - xs[i]);
        return res(
          `$${xs.length}$개`,
          [plus(times(n(a + b, 100), E("x")), n(-b * m, 100))],
          [n(100 * lo + b * m, a + b), n(100 * hi + b * m, a + b)],
          [steps[0]],
          [xs.length],
        );
      },
    }),
  ],
};
const gcdN = (x: number, y: number): number =>
  y ? gcdN(y, x % y) : Math.abs(x);
/** 빼는 식이 항 여럿이거나 음수로 시작하면 괄호로 묶는다 */
const wrapT = (t: string) =>
  t.startsWith("-") || (!t.startsWith("\\dfrac") && /[+-]/.test(t))
    ? `\\left(${t}\\right)`
    : t;
/** x 의 계수와 상수를 이어 쓴 글. 계수 1 인 문자 «ax» 도 받는다. */
const seq2 = (list: [number, string][]) =>
  list
    .filter(([c]) => c)
    .map(([c, l], i) => {
      const body = l
        ? `${Math.abs(c) === 1 ? (c < 0 ? "-" : "") : c}${l}`
        : `${c}`;
      return i && !body.startsWith("-") ? `+${body}` : body;
    })
    .join("") || "0";
const holdsNum = (l: number, r: Rel, k: number) =>
  r === "<" ? l < k : r === ">" ? l > k : r === "\\le" ? l <= k : l >= k;
/** 해가 오른쪽으로 열려 있는가(검산) */
const isRight = (r: Found) => r.length === 1 && !!r[0].lo && !r[0].hi;
/** 해가 범위 J 안에 드는가(검산) */
function inRange(s: Found, J: Found): boolean {
  const [j] = J;
  return s.every(
    (iv) =>
      !!iv.lo &&
      !!iv.hi &&
      (!j.lo ||
        sign(minus(iv.lo.v, j.lo.v)) > 0 ||
        (sign(minus(iv.lo.v, j.lo.v)) === 0 && (j.lo.in || !iv.lo.in))) &&
      (!j.hi ||
        sign(minus(j.hi.v, iv.hi.v)) > 0 ||
        (sign(minus(j.hi.v, iv.hi.v)) === 0 && (j.hi.in || !iv.hi.in))),
  );
}
const endFormOf = (L: Lin) => {
  const { A, B, K } = parts(L);
  const [b, k, d] = A < 0 ? [-B, -K, -A] : [B, K, A];
  return { b, k, d };
};
