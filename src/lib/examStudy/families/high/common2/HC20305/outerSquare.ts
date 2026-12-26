/**
 * 심화하 · 객관식 — 이차함수 h(x)=(x−p)²+q 와 (h∘f)(x)=(이차식)에서 조건에 맞는 일차함수 f 의 값 f(r)(설계 유형 4).
 * 결정적인 판단: ① (h∘f)(x)=(f(x)−p)²+q 이므로 (f(x)−p)² 은 주어진 식에서 q 를 뺀 완전제곱식이다 — f(x)−p 는 부호가 다른
 * 두 일차식이 되어 f 는 둘이다. ② 주어진 조건(f(0)>0 · 기울기의 부호)으로 하나를 버린다.
 * 묶음 «안쪽 · 바깥쪽 함수 구하기»에 더하는 판단: 바깥이 일차가 아니라 제곱 꼴이라 되돌리면 f 가 둘이고, 조건으로 고른다.
 * 오답(모두 실제 오해로 끝까지 푼 값): 조건으로 버려야 할 f · p 를 더하지 않음 · p 를 더하지 않고 뺌 · f(r) 대신 (h∘f)(r) ·
 * 완전제곱식으로 묶을 때 상수항의 부호를 틀림.
 */
import { coef, E, eq, int, n as num, need, put, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import {
  C,
  linText,
  pickFour,
  picksByMark,
  realValues,
  sgn,
  shift,
  steady,
} from "./kit";

const VERTEX = "m3-04-01-c15";
const COND = [
  "$f(0)>0$일 때",
  "직선 $y=f(x)$의 기울기가 양수일 때",
  "직선 $y=f(x)$의 기울기가 음수일 때",
];

/** h 의 p, q · f(x)=mx+n 의 m, n · 묻는 x 의 값 r · 조건 cond · 보일 오답의 차례 o */
type A = [
  p: number,
  q: number,
  m: number,
  n: number,
  r: number,
  cond: number,
  o: number,
];
type Base = [
  p: number,
  q: number,
  m: number,
  n: number,
  r: number,
  cond: number,
];
type Lin = [slope: number, intercept: number];

/** 두 후보 가운데 조건에 맞는 것 하나(꼭 하나가 아니면 undefined) */
function chooseBy(cond: number, cands: readonly Lin[]): Lin | undefined {
  const ok = cands.filter(([a, b]) =>
    cond === 0 ? b > 0 : cond === 1 ? a > 0 : a < 0,
  );
  return ok.length === 1 ? ok[0] : undefined;
}
const at = (f: Lin | undefined, x: number) => (f ? f[0] * x + f[1] : NaN);
/** f(x)−p 의 양의 기울기 꼴 L(x)=ax+c(a>0) */
function rootOf(p: number, m: number, n: number): Lin {
  const s = Math.sign(m);
  return [s * m, s * (n - p)];
}
function build(...[p, q, m, n, r, cond]: Base) {
  const h = C([1, -2 * p, p * p + q]);
  const Q = C([m * m, 2 * m * (n - p), (n - p) ** 2 + q]);
  const L = rootOf(p, m, n);
  const plusL: Lin = [L[0], p + L[1]];
  const minusL: Lin = [-L[0], p - L[1]];
  const chosen = chooseBy(cond, [plusL, minusL]);
  return { h, Q, L, plusL, minusL, chosen, slots: [h.tex, Q.tex, String(r)] };
}
/** 오해마다 끝까지 푼 값. 정수가 아니거나 조건이 하나를 못 고르면 NaN 이 남는다(보기에서 빠진다). */
function misreads(...base: Base): [number, string][] {
  const [p, q, m, n, r, cond] = base;
  const { L, plusL, minusL, chosen } = build(...base);
  const other = chosen === plusL ? minusL : plusL;
  const fp = `f(x)${sgn(-p)}`;
  return [
    [
      at(other, r),
      `조건을 따지지 않고 $f(x)=${linText(other[0], other[1])}$를 골랐다.`,
    ],
    [
      at(chooseBy(cond, [L, [-L[0], -L[1]]]), r),
      `$${fp}$를 $f(x)$로 보아 $${p}$를 더하지 않고 $f(x)$를 구했다.`,
    ],
    [
      at(
        chooseBy(cond, [
          [L[0], -p + L[1]],
          [-L[0], -p - L[1]],
        ]),
        r,
      ),
      `$${fp}=\\pm(${linText(L[0], L[1])})$에서 $f(x)$를 구할 때 $${p}$를 더하지 않고 뺐다.`,
    ],
    [
      (m * r + n - p) ** 2 + q,
      `$f(${r})$ 대신 $(h\\circ f)(${r})$의 값을 구했다.`,
    ],
    [
      at(
        chooseBy(cond, [
          [L[0], p - L[1]],
          [-L[0], p + L[1]],
        ]),
        r,
      ),
      `$(${fp})^2$을 완전제곱식으로 묶을 때 상수항의 부호를 틀려 $${fp}=\\pm(${linText(L[0], -L[1])})$로 보았다.`,
    ],
  ];
}
const answerOf = (...base: Base) => at(build(...base).chosen, base[4]);
/** 보기로 쓸 오답 — 정수이고 서로 다르며 정답과 다르고 절댓값 60 이하 */
const valuesOf = (...base: Base) =>
  realValues(
    answerOf(...base),
    misreads(...base).filter(([v]) => Math.abs(v) <= 60),
  );

/**
 * 인쇄된 h, 주어진 식, r 로 f 를 다시 구한다: f(x)=ax+b 로 놓고 계수를 견준다 — x² 의 계수에서 a=±√(…), x 의 계수에서
 * b 를 구하고 상수항이 맞는지 본 뒤 조건으로 고른다(저작의 «(f−p)² 로 묶기»와 다른 길).
 */
function solveSlots(slots: readonly string[], cond: number) {
  const h = E(slots[0]);
  const Q = E(slots[1]);
  const r = int(coef(E(slots[2]), "x", 0));
  const [h2, h1, h0] = [2, 1, 0].map((d) => int(coef(h, "x", d)));
  const [Q2, Q1, Q0] = [2, 1, 0].map((d) => int(coef(Q, "x", d)));
  need(h2 === 1, "h 의 이차항");
  const a = Math.round(Math.sqrt(Q2));
  need(a > 0 && a * a === Q2, "이차항이 제곱수가 아님");
  const cands: Lin[] = [];
  for (const s of [a, -a]) {
    // h(sx+b)=s²x²+(2sb+h1·s)x+(b²+h1·b+h0)
    const b = (Q1 / s - h1) / 2;
    if (Number.isInteger(b) && b * b + h1 * b + h0 === Q0) cands.push([s, b]);
  }
  need(cands.length === 2, "f 가 둘이 아님");
  const f = chooseBy(cond, cands);
  need(!!f, "조건이 하나를 고르지 못함");
  return { f: f!, ans: at(f, r), r };
}
function auditOf(...base: Base): string | false {
  const { slots } = build(...base);
  const [p, q, , , r, cond] = base;
  const s = solveSlots(slots, cond);
  if (s.ans !== answerOf(...base)) return "계수를 견준 값이 정답과 다름";
  // 오해의 값을 인쇄된 칸에서 따로 다시 구한다
  const h = E(slots[0]);
  const P = -int(coef(h, "x", 1)) / 2;
  const qq = int(coef(h, "x", 0)) - P * P;
  const [Q2, Q1] = [2, 1].map((d) => int(coef(E(slots[1]), "x", d)));
  const a = Math.sqrt(Q2);
  const c = Q1 / (2 * a);
  const other = [
    [a, P + c],
    [-a, P - c],
  ].find(([x, y]) => !(x === s.f[0] && y === s.f[1])) as Lin;
  const found = [
    at(other, r),
    at(
      chooseBy(cond, [
        [a, c],
        [-a, -c],
      ]),
      r,
    ),
    at(
      chooseBy(cond, [
        [a, -P + c],
        [-a, -P - c],
      ]),
      r,
    ),
    int(put(E(slots[1]), "x", num(r))),
    at(
      chooseBy(cond, [
        [a, P - c],
        [-a, P + c],
      ]),
      r,
    ),
  ];
  if (P !== p || qq !== q) return "h 를 다시 읽은 값이 다름";
  const said = misreads(...base);
  if (
    said.some(
      ([v], i) =>
        !(Number.isNaN(v) && Number.isNaN(found[i])) && v !== found[i],
    )
  )
    return "오답 설명과 값이 다름";
  if (found.includes(s.ans)) return "오해가 정답을 냄";
  return false;
}

export const outerSquare = spec<A>({
  key: "linear-inner-from-square-outer",
  format: "객관식",
  difficulty: "심화하",
  title: "바깥이 제곱 꼴인 합성에서 조건으로 고르는 일차함수",
  ability: "reasoning",
  plan: "(h∘f)(x)=(f(x)−p)²+q 로 놓고 주어진 식에서 q 를 뺀 완전제곱식으로 f(x)−p 의 두 일차식을 얻은 뒤, 조건으로 하나를 고른다.",
  why: "제곱 꼴을 되돌리면 부호가 다른 두 식이 나온다 — f 는 둘이고, 주어진 조건이 하나를 버린다.",
  concepts: [2],
  pre: [VERTEX],
  bundle: "안쪽 · 바깥쪽 함수 구하기",
  prompt: COND.map(
    (c) =>
      `일차함수 $f(x)$와 함수 $h(x)=@$가 모든 실수 $x$에 대하여 $(h\\circ f)(x)=@$를 만족시킨다. ${c}, $f(@)$의 값은?`,
  ),
  args: [],
  more: {
    domain:
      "h(x)=(x−p)²+q 의 p 는 −2 · −1 · 1 · 2 · 3, q 는 −3 · −2 · −1 · 1 · 2 · 4, f(x)=mx+n 의 m 은 ±1 · ±2 · ±3, n 은 −3 ~ 4, 묻는 x 의 값 r 은 −2 · −1 · 1 · 2 · 3, 조건 셋",
    when: "조건이 두 f 가운데 꼭 하나를 고른다. 오해로 끝까지 푼 값 가운데 정수이고 서로 다르며 정답과 다른 것이 넷 이상. 답이 발문에 보이지 않는다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "f(0) 의 부호로 고름 / 기울기의 부호로 고름",
    load: "주어진 식의 계수의 절댓값 60 이하 · 보기의 절댓값 60 이하",
    each: function* () {
      const bases = spread(
        grid(
          [-2, -1, 1, 2, 3],
          [-3, -2, -1, 1, 2, 4],
          [1, -1, 2, -2, 3, -3],
          [-3, -2, -1, 1, 2, 3, 4],
          [-2, -1, 1, 2, 3],
          [0, 1, 2],
        ),
        "h2-0305-outer-square",
      ) as Base[];
      for (const base of bases) {
        const [p, , m, n, , cond] = base;
        if (n === p) continue;
        // 조건은 참인 f 를 고른다
        if (cond === 0 && !(n > 0 && 2 * p - n < 0)) continue;
        if ((cond === 1 && m < 0) || (cond === 2 && m > 0)) continue;
        if (answerOf(...base) !== base[2] * base[4] + base[3]) continue;
        const vs = valuesOf(...base);
        if (vs.length < 4) continue;
        for (const o of picksByMark(
          vs.map(([v]) => v),
          answerOf(...base),
        ))
          yield [...base, o] as A;
      }
    },
    test: (p, q, m, n, r, cond, o) => {
      const base: Base = [p, q, m, n, r, cond];
      const { Q, slots } = build(...base);
      const v = answerOf(...base);
      const shown = pickFour(valuesOf(...base), o);
      const Qs = [0, 1, 2].map((e) => Q.at("x", e).n);
      return (
        (shown.length < 4 && "오답이 모자람") ||
        (Qs.some((x) => Math.abs(x) > 60) && "계수가 큼") ||
        (v === 0 && "답이 0") ||
        (echoes(`$${v}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t, cond).ans)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    audit: (p, q, m, n, r, cond) => auditOf(p, q, m, n, r, cond),
    twin: (p, q, m, n, r, cond) => `${p}|${q}|${m}|${n}|${r}|${cond}`,
    // 같은 h · 같은 f(부호를 함께 뒤집은 쌍은 조건만 바꾼 것)는 묻는 x 만 바꾼 같은 문항이다.
    same: (p, q, m, n) => [
      `h2f5:osq:${p}|${q}|${Math.abs(m)}|${Math.sign(m) * (n - p)}`,
      // fix305a 10: x 의 부호를 바꾼 f(−x) 는 합성한 식의 일차항의 부호만 바뀐 같은 문항이다(99 · 103)
      `h2f5:osqx:${p}|${q}|${Math.abs(m)}|${Math.abs(n - p)}`,
    ],
    count: 8,
    // 묶음에 더하는 판단: 제곱 꼴을 되돌려 나온 두 f 를 조건으로 고른다. 빼면 버려야 할 f 를 쓴다.
    drop: (p, q, m, n, r, cond) => `$${misreads(p, q, m, n, r, cond)[0]![0]}$`,
  },
  make(p, q, m, n, r, cond, o) {
    const base: Base = [p, q, m, n, r, cond];
    const { h, Q, L, plusL, minusL, chosen, slots } = build(...base);
    const v = answerOf(...base);
    const fp = `f(x)${sgn(-p)}`;
    const lt = linText(L[0], L[1]);
    const f1 = linText(plusL[0], plusL[1]);
    const f2 = linText(minusL[0], minusL[1]);
    const fc = linText(chosen![0], chosen![1]);
    const why =
      cond === 0
        ? `두 식에서 $f(0)$은 각각 $${plusL[1]}$, $${minusL[1]}$이고 $f(0)>0$이므로`
        : `기울기가 ${cond === 1 ? "양수" : "음수"}이므로`;
    const rest = C([m * m, 2 * m * (n - p), (n - p) ** 2]);
    return {
      branch: cond === 0 ? "f(0) 의 부호로 고름" : "기울기의 부호로 고름",
      form: cond,
      slots,
      answer: `$${v}$`,
      steps: [
        `$h(x)=${h.tex}=(${shift(p)})^2${sgn(q)}$이므로 $(h\\circ f)(x)=(${fp})^2${sgn(q)}$이다.`,
        `따라서 $(${fp})^2=${q === 0 || `${Q.tex}${sgn(-q)}` === rest.tex ? "" : `${Q.tex}${sgn(-q)}=`}${rest.tex}=(${lt})^2$이므로 $${fp}=${lt}$ 또는 $${fp}=-(${lt})$이다. 곧 $f(x)=${f1}$ 또는 $f(x)=${f2}$이다.`,
        `${why} $f(x)=${fc}$이다.`,
        `그러므로 $f(${r})=${v}$이다.`,
      ],
      wrong: pickFour(valuesOf(...base), o).map(
        ([x, because]) => [`$${x}$`, because] as const,
      ),
    };
  },
  check(slots, form) {
    // 인쇄된 h, 주어진 식에서 f(x)=ax+b 의 계수를 견주어 두 f 를 구하고 조건으로 고른다.
    const s = solveSlots(slots.map(String), form ?? 0);
    return res(num(s.ans), [eq("f(x)", E(linText(s.f[0], s.f[1])))]);
  },
});
