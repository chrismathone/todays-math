/** 기출 «고르는 형식» 보강 — 중1 (2026-12-22). 틀과 약속은 `chooseShared.ts`. */
import { intBetween, pick } from "../elementary/rng";
import type { Rng } from "../elementary/types";
import {
  box,
  chooseDef,
  M,
  oneOf,
  topic,
  type Body,
  type Maker,
  type Statement,
} from "./chooseShared";
import { attempt, intNonzero, pickDistinct, poly, shuffle } from "./m1Shared";
import { eunNeun, eulReul, euroRo } from "./m2Josa";
import {
  evaluate,
  q,
  render,
  texQ,
  type Expr,
  type Rational,
} from "./textbookArithmetic";
import type { TypeEntry } from "./types";

const def = (
  section: string,
  id: string,
  title: string,
  difficulty: "기본" | "응용",
  make: (rng: Rng) => Body,
) => chooseDef("중1", section, id, title, difficulty, make);

const coin = (rng: Rng) => rng() < 0.5;
const RIGHT = (want: boolean) => (want ? "옳은" : "옳지 않은");
const num = (r: Rational) => r.n / r.d;
const same = (a: Rational, b: Rational) => a.n === b.n && a.d === b.d;
const V = (n: number, d = 1, signed = false): Expr => ({
  kind: "value",
  value: q(n, d),
  signed,
});
const DEC = (tenths: number): Expr => ({
  kind: "value",
  value: q(tenths, 10),
  notation: "decimal",
});
const op = (kind: "add" | "sub" | "mul" | "div") => (left: Expr, right: Expr) =>
  ({ kind, left, right }) as Expr;
const add = op("add");
const sub = op("sub");
const mul = op("mul");
const div = op("div");
const pow = (base: Expr, exponent: number): Expr => ({
  kind: "pow",
  base,
  exponent,
});

// ── 곱셈 · 나눗셈 기호의 생략 ────────────────────────────────────────

type Omit = (
  a: string,
  b: string,
  n: number,
  m: number,
) => [lhs: string, right: string, wrong: string];

const F = (n: string, d: string) => `\\dfrac{${n}}{${d}}`;
const OMIT_PLAIN: readonly Omit[] = [
  (a, b, n) => [`${a}\\div ${b}\\times ${n}`, F(n + a, b), F(a, n + b)],
  (a, b, n) => [`${a}\\div(${b}\\div ${n})`, F(n + a, b), F(a, n + b)],
  (a, b, n) => [`${a}\\div(${b}\\times ${n})`, F(a, n + b), F(n + a, b)],
  (a, b, n) => [`${a}\\div ${b}\\div ${n}`, F(a, n + b), F(n + a, b)],
  (a, b, n) => [
    `${a}\\times ${a}\\times ${b}\\times(-${n})`,
    `-${n}${a}^{2}${b}`,
    `${a}^{2}${b}-${n}`,
  ],
  (a, b, n) => [
    `${b}\\times ${a}\\div(-${n})`,
    `-${F(a + b, String(n))}`,
    `-${F(String(n), a + b)}`,
  ],
  (a) => [`0.1\\times ${a}`, `0.1${a}`, `0.${a}`],
  (a, _b, n) => [
    `(-1)\\times ${a}\\div ${n}`,
    `-${F(a, String(n))}`,
    `-${F(String(n), a)}`,
  ],
];
const OMIT_MIXED: readonly Omit[] = [
  (a, b, n, m) => [
    `${a}\\times ${n}-${m}\\div ${b}`,
    `${n}${a}-${F(String(m), b)}`,
    F(`${n}${a}-${m}`, b),
  ],
  (a, b, n) => [
    `${a}+${b}\\div ${n}`,
    `${a}+${F(b, String(n))}`,
    F(`${a}+${b}`, String(n)),
  ],
  (a, b, n) => [
    `${n}\\div ${a}+${b}`,
    `${F(String(n), a)}+${b}`,
    F(String(n), `${a}+${b}`),
  ],
  (a, b, n, m) => [
    `(${a}+${b})\\times ${n}-c\\div ${m}`,
    `${n}(${a}+${b})-${F("c", String(m))}`,
    F(`${n}(${a}+${b})-c`, String(m)),
  ],
  (a, b, n) => [
    `${a}-${b}\\times ${n}\\div c`,
    `${a}-${F(n + b, "c")}`,
    F(`${a}-${n}${b}`, "c"),
  ],
  (a, b, n, m) => [
    `${a}\\div(-${n})-${b}\\times(${m}\\div c)`,
    `-${F(a, String(n))}-${F(m + b, "c")}`,
    `-${F(a, String(n))}-${F(b, `${m}c`)}`,
  ],
];

const omit =
  (f: Omit): Maker =>
  (rng, ok) => {
    const [a, b] = pick(rng, [
      ["a", "b"],
      ["x", "y"],
      ["b", "a"],
      ["y", "x"],
    ] as const);
    const [lhs, right, wrong] = f(
      a,
      b,
      intBetween(rng, 2, 9),
      intBetween(rng, 2, 9),
    );
    // 두 문자의 곱은 알파벳 순서로 쓴다
    const tidy = (s: string) => s.replace(/ba/g, "ab").replace(/yx/g, "xy");
    return {
      t: M(`${lhs}=${tidy(ok ? right : wrong)}`),
      ok,
      why: M(`${lhs}=${tidy(right)}`),
    };
  };

// ── 소수와 합성수 ────────────────────────────────────────────────────

const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) if (n % i === 0) return false;
  return true;
};
const countTo = (n: number, f: (k: number) => boolean) =>
  Array.from({ length: n }, (_, i) => i + 1).filter(f).length;

const PRIMES: readonly Maker[] = [
  topic(
    [
      [
        "소수 중에서 짝수는 $2$뿐이다.",
        "$2$보다 큰 짝수는 $2$를 약수로 가지므로 합성수이다.",
      ],
    ],
    [["모든 소수는 홀수이다.", "$2$는 짝수인 소수이다."]],
  ),
  topic(
    [
      [
        "가장 작은 소수는 $2$이다.",
        "$1$은 소수가 아니므로 가장 작은 소수는 $2$이다.",
      ],
    ],
    [
      [
        "가장 작은 소수는 $1$이다.",
        "$1$은 소수가 아니므로 가장 작은 소수는 $2$이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "모든 소수는 약수가 $2$개이다.",
        "소수의 약수는 $1$과 자기 자신의 $2$개이다.",
      ],
    ],
    [
      [
        "모든 소수는 약수가 $1$개이다.",
        "소수의 약수는 $1$과 자기 자신의 $2$개이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "가장 작은 합성수는 $4$이다.",
        "$1$은 합성수가 아니고 $2$, $3$은 소수이므로 가장 작은 합성수는 $4$이다.",
      ],
    ],
    [
      [
        "가장 작은 합성수는 $1$이다.",
        "$1$은 소수도 합성수도 아니다. 가장 작은 합성수는 $4$이다.",
      ],
      [
        "가장 작은 합성수는 $2$이다.",
        "$2$는 소수이다. 가장 작은 합성수는 $4$이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "$1$은 소수도 아니고 합성수도 아니다.",
        "$1$의 약수는 $1$개뿐이므로 소수도 합성수도 아니다.",
      ],
    ],
    [
      [
        "소수가 아닌 자연수는 모두 합성수이다.",
        "$1$은 소수도 합성수도 아니다.",
      ],
      ["모든 자연수는 소수이거나 합성수이다.", "$1$은 소수도 합성수도 아니다."],
    ],
  ),
  topic(
    [
      [
        "합성수의 약수는 $3$개 이상이다.",
        "합성수는 $1$과 자기 자신 말고도 약수가 있으므로 약수가 $3$개 이상이다.",
      ],
    ],
    [
      [
        "모든 합성수는 약수가 $3$개이다.",
        "합성수 $6$의 약수는 $1$, $2$, $3$, $6$의 $4$개이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "서로 다른 두 소수는 항상 서로소이다.",
        "서로 다른 두 소수의 공약수는 $1$뿐이다.",
      ],
    ],
    [
      [
        "소수와 합성수는 항상 서로소이다.",
        "소수 $2$와 합성수 $4$의 최대공약수는 $2$이다.",
      ],
      [
        "서로소인 두 자연수는 모두 소수이다.",
        "$4$와 $9$는 서로소이지만 모두 합성수이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "두 소수의 곱은 항상 합성수이다.",
        "두 소수의 곱은 그 소수를 약수로 가지므로 합성수이다.",
      ],
    ],
    [
      ["두 소수의 합은 항상 합성수이다.", "$2+3=5$이고 $5$는 소수이다."],
      ["두 소수의 곱은 항상 홀수이다.", "$2\\times3=6$은 짝수이다."],
    ],
  ),
  (rng, ok) => {
    const n = pick(rng, [10, 12, 15, 20, 25, 30]);
    const prime = coin(rng);
    const real = countTo(n, (k) => (prime ? isPrime(k) : k > 1 && !isPrime(k)));
    const said = ok ? real : real + 1; // $1$ 을 잘못 넣어 센 수
    const word = prime ? "소수" : "합성수";
    return {
      t: `${M(n)} 이하의 자연수 중에서 ${word}는 ${M(said)}개이다.`,
      ok,
      why: `${M(n)} 이하의 자연수 중에서 ${word}는 ${M(real)}개이다. $1$은 세지 않는다.`,
    };
  },
  (rng, ok) => {
    const p = pick(rng, [2, 3, 5, 7, 11, 13]);
    return ok
      ? {
          t: `${M(p)}의 배수 중에서 소수는 $1$개뿐이다.`,
          ok,
          why: `${M(p)}의 배수 중에서 소수는 ${M(p)}뿐이다.`,
        }
      : {
          t: `${M(p)}의 배수는 모두 합성수이다.`,
          ok,
          why: `${M(p)}${eunNeun(p)} ${M(p)}의 배수이지만 소수이다.`,
        };
  },
  (rng, ok) => {
    const says = coin(rng);
    const [n, a] = pick(rng, [
      [91, 7],
      [111, 3],
      [119, 7],
      [133, 7],
      [51, 3],
      [57, 3],
      [87, 3],
      [117, 3],
      [143, 11],
      [161, 7],
    ] as const);
    const p = pick(rng, [53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103]);
    const x = says === ok ? p : n; // «소수이다»가 참이거나 «합성수이다»가 거짓이면 소수
    return {
      t: `${M(x)}${eunNeun(x)} ${says ? "소수" : "합성수"}이다.`,
      ok,
      why:
        x === p
          ? `${M(p)}의 약수는 $1$과 ${M(p)}뿐이므로 소수이다.`
          : `${M(`${n}=${a}\\times${n / a}`)}이므로 합성수이다.`,
    };
  },
];

// ── 소인수분해 ───────────────────────────────────────────────────────

const factorTex = (f: readonly (readonly [number, number])[]) =>
  f.map(([p, e]) => (e === 1 ? String(p) : `${p}^{${e}}`)).join("\\times");

const factorization: Maker = (rng, ok) => {
  const ps = pickDistinct(rng, [2, 3, 5, 7, 11], pick(rng, [2, 2, 3])).sort(
    (a, b) => a - b,
  );
  const f = ps.map(
    (p) => [p, p <= 3 ? intBetween(rng, 1, 3) : pick(rng, [1, 1, 2])] as const,
  );
  const n = f.reduce((v, [p, e]) => v * p ** e, 1);
  if (n < 24 || n > 700) return null;
  const right = factorTex(f);
  let shown = right;
  if (!ok) {
    const twoes = f.findIndex(([p, e]) => p <= 3 && e >= 2);
    if (coin(rng) && twoes >= 0) {
      // 값은 같지만 밑이 소수가 아니다
      const [p, e] = f[twoes]!;
      const rest = f.map((x, i) => (i === twoes ? ([p, e - 2] as const) : x));
      const parts = rest.filter(([, k]) => k > 0);
      shown = [String(p * p), factorTex(parts)].filter(Boolean).join("\\times");
    } else {
      const i = intBetween(rng, 0, f.length - 1);
      const [p, e] = f[i]!;
      const g = f.map((x, k) =>
        k === i ? ([p, e === 1 ? 2 : e - 1] as const) : x,
      );
      shown = factorTex(g);
    }
  }
  return { t: M(`${n}=${shown}`), ok, why: M(`${n}=${right}`) };
};

// ── 유리수의 분류 ────────────────────────────────────────────────────

type Num = { tex: string; v: number; int: boolean };
const frac = (n: number, d: number): Num => ({
  tex: `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`,
  v: n / d,
  int: n % d === 0,
});

function rationalList(rng: Rng): Num[] {
  return attempt(300, () => {
    const s = () => (coin(rng) ? 1 : -1);
    const d = pick(rng, [2, 3, 4, 5]);
    const list: Num[] = [
      { tex: "0", v: 0, int: true },
      frac(s() * d * intBetween(rng, 2, 4), d),
      frac(s() * pick(rng, [1, 2, 3, 5, 7]), pick(rng, [4, 6, 8, 9])),
      ...[0, 1].map(() => {
        const t = s() * intBetween(rng, 11, 69);
        return { tex: String(t / 10), v: t / 10, int: t % 10 === 0 };
      }),
      ...pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2).map(
        (n) => {
          const v = s() * n;
          return { tex: String(v), v, int: true };
        },
      ),
    ];
    if (
      /\\dfrac\{(2|3)\}\{(4|6|8|9)\}/.test(list[2]!.tex) &&
      list[2]!.tex !== "\\dfrac{2}{9}" &&
      list[2]!.tex !== "\\dfrac{3}{8}"
    )
      return null;
    if (list.slice(3, 5).some((x) => x.int)) return null;
    if (new Set(list.map((x) => Math.abs(x.v))).size < 7) return null;
    const pos = list.filter((x) => x.v > 0).length;
    if (pos < 2 || pos > 4 || !list.some((x) => x.int && x.v > 0)) return null;
    return shuffle(rng, list);
  });
}

function classify(rng: Rng): Body {
  const list = rationalList(rng);
  const fake = list.find((x) => x.int && x.tex.includes("dfrac"))!;
  const count =
    (word: string, f: (x: Num) => boolean): Maker =>
    (r, ok) => {
      const hit = list.filter(f);
      const real = hit.length;
      // 분수 꼴의 정수를 잘못 가른 수가 있으면 그것을, 없으면 하나 많게
      const miss = f(fake) ? real - 1 : real + 1;
      const said = ok ? real : miss;
      if (said < 1) return null;
      return {
        t: `${word}${word.endsWith("수") ? "는" : "은"} ${M(said)}개이다.`,
        ok,
        why:
          real === 0
            ? `${word}는 없다.`
            : `${word}는 ${hit.map((x) => M(x.tex)).join(", ")}의 ${M(real)}개이다.`,
      };
    };
  const extreme =
    (word: string, score: (x: Num) => number): Maker =>
    (r, ok) => {
      const sorted = [...list].sort((a, b) => score(b) - score(a));
      const top = sorted[0]!;
      const said = ok ? top : sorted[1]!;
      return {
        t: `${word} 수는 ${M(said.tex)}이다.`,
        ok,
        why: `${word} 수는 ${M(top.tex)}이다.`,
      };
    };
  const want = coin(rng);
  return oneOf(
    rng,
    `다음 수에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.\n${list.map((x) => M(x.tex)).join(", ")}`,
    [
      count("자연수", (x) => x.int && x.v > 0),
      count("정수", (x) => x.int),
      count("정수가 아닌 유리수", (x) => !x.int),
      count("음의 정수", (x) => x.int && x.v < 0),
      count("양수", (x) => x.v > 0),
      extreme("가장 큰", (x) => x.v),
      extreme("가장 작은", (x) => -x.v),
      extreme("절댓값이 가장 큰", (x) => Math.abs(x.v)),
    ],
    want,
  );
}

const RATIONAL_TALK: readonly Maker[] = [
  (rng, ok) => {
    const d = pick(rng, [2, 3, 4, 5, 6]);
    const k = intBetween(rng, 2, 6);
    const neg = coin(rng);
    const tex = `${neg ? "-" : ""}\\dfrac{${d * k}}{${d}}`;
    const v = neg ? -k : k;
    return {
      t: `${M(tex)}${eunNeun(d * k)} ${ok ? `${neg ? "음" : "양"}의 정수` : "정수가 아닌 유리수"}이다.`,
      ok,
      why: `${M(`${tex}=${v}`)}이므로 ${neg ? "음" : "양"}의 정수이다.`,
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 2, 9);
    const real = 2 * n - 1;
    return {
      t: `절댓값이 ${M(n)}보다 작은 정수는 ${M(ok ? real : 2 * n - 2)}개이다.`,
      ok,
      why: `절댓값이 ${M(n)}보다 작은 정수는 ${M(-(n - 1))}부터 ${M(n - 1)}까지 $0$을 넣어 ${M(real)}개이다.`,
    };
  },
  topic(
    [
      [
        "모든 정수는 유리수이다.",
        "정수는 분수 꼴로 나타낼 수 있으므로 모두 유리수이다.",
      ],
    ],
    [
      [
        "정수 중에는 유리수가 아닌 수도 있다.",
        "정수는 분수 꼴로 나타낼 수 있으므로 모두 유리수이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "$0$은 정수이지만 양의 정수도 음의 정수도 아니다.",
        "정수는 양의 정수, $0$, 음의 정수로 이루어져 있다.",
      ],
    ],
    [
      ["양의 정수와 음의 정수를 통틀어 정수라고 한다.", "정수에는 $0$도 있다."],
      ["$0$은 유리수가 아니다.", "$0$은 정수이므로 유리수이다."],
    ],
  ),
  (rng, ok) => {
    const a = intBetween(rng, -6, 2);
    const k = intBetween(rng, 3, 7);
    return {
      t: `${M(a)}보다 크고 ${M(a + k)}보다 작은 정수는 ${M(ok ? k - 1 : k)}개이다.`,
      ok,
      why: `${M(a)}보다 크고 ${M(a + k)}보다 작은 정수는 ${M(a + 1)}부터 ${M(a + k - 1)}까지 ${M(k - 1)}개이다.`,
    };
  },
  topic(
    [
      [
        "유리수의 절댓값은 항상 $0$보다 크거나 같다.",
        "$0$의 절댓값은 $0$이고, $0$이 아닌 수의 절댓값은 양수이다.",
      ],
    ],
    [["유리수의 절댓값은 항상 $0$보다 크다.", "$0$의 절댓값은 $0$이다."]],
  ),
  (rng, ok) => {
    const t = intBetween(rng, 1, 9) * 10 + 5;
    return {
      t: `절댓값이 ${M(t / 10)}인 두 수에 대응하는 두 점 사이의 거리는 ${M((ok ? 2 * t : t) / 10)}이다.`,
      ok,
      why: `두 수는 ${M(-t / 10)}와 ${M(t / 10)}이므로 거리는 ${M((2 * t) / 10)}이다.`,
    };
  },
  topic(
    [
      [
        "음수는 절댓값이 클수록 작다.",
        "음수는 절댓값이 클수록 수직선에서 왼쪽에 있으므로 작다.",
      ],
    ],
    [
      [
        "음수는 절댓값이 클수록 크다.",
        "음수는 절댓값이 클수록 수직선에서 왼쪽에 있으므로 작다.",
      ],
    ],
  ),
  topic(
    [
      [
        "서로 다른 두 유리수 사이에는 무수히 많은 유리수가 있다.",
        "두 유리수의 한가운데 수를 계속 잡을 수 있으므로 무수히 많다.",
      ],
    ],
    [
      [
        "서로 다른 두 유리수 사이에는 항상 정수가 있다.",
        "$\\dfrac{1}{3}$과 $\\dfrac{1}{2}$ 사이에는 정수가 없다.",
      ],
    ],
  ),
];

// ── 유리수의 계산 ────────────────────────────────────────────────────

/** 식 하나 — 바른 값과 흔한 잘못에서 나오는 값. */
type Calc = { tex: string; v: Rational; bad: Rational; dec?: boolean };
const calc = (e: Expr, wrong: Expr, dec = false): Calc => ({
  tex: render(e),
  v: evaluate(e),
  bad: evaluate(wrong),
  dec,
});
const CALCS: readonly ((rng: Rng) => Calc)[] = [
  (r) => {
    const [a, b, c] = [
      intNonzero(r, -9, 9),
      intNonzero(r, -9, 9),
      intNonzero(r, -9, 9),
    ];
    const e = add(sub(V(a), V(b, 1, b < 0)), V(c, 1, c < 0));
    return calc(e, sub(V(a), add(V(b), V(c))));
  },
  (r) => {
    const [a, b, c] = [
      intBetween(r, 2, 6),
      pick(r, [2, 3, 4]),
      pick(r, [2, 3, 5]),
    ];
    return calc(
      mul(div(pow(V(-a), 2), V(-b)), V(c)),
      div(pow(V(-a), 2), mul(V(-b), V(c))),
    );
  },
  (r) => {
    const [a, b, c, d] = pickDistinct(r, [2, 3, 5, 7, 4, 9], 4);
    const n = pick(r, [2, 3, 4, 6]);
    return calc(
      mul(mul(V(-a!, b!), V(-c!, d!)), V(-n)),
      mul(mul(V(a!, b!), V(c!, d!)), V(n)),
    );
  },
  (r) => {
    const [a, b] = [intBetween(r, 2, 5), intBetween(r, 2, 6)];
    return calc(
      mul({ kind: "neg", child: pow(V(a), 2) }, V(-b)),
      mul(pow(V(-a), 2), V(-b)),
    );
  },
  (r) => {
    const [a, b, c] = [
      intBetween(r, 2, 12),
      intBetween(r, 2, 6),
      intBetween(r, 2, 5),
    ];
    return calc(sub(V(a), mul(V(b), V(c))), mul(sub(V(a), V(b)), V(c)));
  },
  (r) => {
    const d = pick(r, [2, 3, 4]);
    const [a, b] = [pick(r, [1, 3, 5, 7]), pick(r, [1, 5, 7])];
    const e = pick(r, [3, 4, 5, 6]);
    return calc(add(V(-a, d), V(b, e)), sub(V(-a, d), V(b, e)));
  },
  (r) => {
    const [a, n, d] = [
      intBetween(r, 2, 12),
      pick(r, [2, 3, 4]),
      pick(r, [3, 5, 7]),
    ];
    return calc(div(V(a), V(-n, d)), mul(V(a), V(-n, d)));
  },
  (r) => {
    const [a, b, c] = [
      intBetween(r, 11, 79),
      intBetween(r, 11, 79),
      intBetween(r, 11, 59),
    ];
    return calc(
      sub(sub(DEC(a), DEC(b)), DEC(c)),
      add(sub(DEC(a), DEC(b)), DEC(c)),
      true,
    );
  },
  (r) => {
    const [a, b, c] = [
      intBetween(r, 2, 12),
      intBetween(r, 2, 9),
      intBetween(r, 1, 6),
    ];
    const v = a - b - c;
    return {
      tex: `|-${a}|-|+${b}|-${c}`,
      v: q(v),
      bad: q(-a - b - c),
    };
  },
  (r) => {
    const [a, b, k] = [
      intBetween(r, 2, 9),
      intBetween(r, 2, 3),
      pick(r, [2, 4, 8]),
    ];
    return calc(
      div(sub(V(a), pow(V(-b), 3)), V(-k)),
      div(add(V(a), pow(V(-b), 3)), V(-k)),
    );
  },
];
const vTex = (v: Rational, dec?: boolean) =>
  dec ? String(v.n / v.d) : texQ(v);

function someCalc(rng: Rng, f: (rng: Rng) => Calc): Calc | null {
  const c = f(rng);
  const small = (v: Rational) => v.d <= 30 && Math.abs(v.n) <= 150;
  if (!small(c.v) || c.v.n === 0) return null;
  if (/\\dfrac\{(\d+)\}\{\1\}/.test(c.tex)) return null;
  return {
    ...c,
    bad: small(c.bad) && !same(c.bad, c.v) ? c.bad : q(-c.v.n, c.v.d),
  };
}
const calcMakers: readonly Maker[] = CALCS.map((f) => (rng, ok) => {
  const c = someCalc(rng, f);
  if (!c) return null;
  return {
    t: M(`${c.tex}=${vTex(ok ? c.v : c.bad, c.dec)}`),
    ok,
    why: M(`${c.tex}=${vTex(c.v, c.dec)}`),
  };
});

/** 다섯 식의 값(수)을 견주어 가장 큰 · 작은 것을 고른다. */
function extremeOf(
  rng: Rng,
  stem: (word: string) => string,
  items: readonly { t: string; v: number; why: string }[],
): Body {
  const big = coin(rng);
  const best = items.reduce((a, b) => (big === b.v > a.v ? b : a));
  const makers: Maker[] = items.map(
    (x) => (_r, ok) =>
      ok === (x === best) ? { t: x.t, ok, why: x.why } : null,
  );
  return oneOf(rng, stem(big ? "큰" : "작은"), makers, true);
}

// ── 수의 대소 ────────────────────────────────────────────────────────

const compare: Maker = (rng, ok) => {
  const n = (tex: string, v: number) => ({ tex, v });
  const f = (sg: number, d = pick(rng, [2, 3, 4, 5])) => {
    const k = intBetween(rng, 1, 3 * d);
    return k % d === 0 || (d === 4 && k % 2 === 0)
      ? n(String(sg * intBetween(rng, 1, 4)), NaN)
      : n(`${sg < 0 ? "-" : ""}\\dfrac{${k}}{${d}}`, (sg * k) / d);
  };
  const kind = intBetween(rng, 0, 5);
  const a = intBetween(rng, 1, 9);
  const b = intBetween(rng, 1, 9);
  const [x, y] =
    kind === 0
      ? [f(-1), f(-1)]
      : kind === 1
        ? [n(`\\left|-${a}\\right|`, a), n(String(b), b)]
        : kind === 2
          ? [n(`-(-${a})^{2}`, -a * a), n(String(-b), -b)]
          : kind === 3
            ? [n(String(-a), -a), n(String(-b), -b)]
            : kind === 4
              ? [f(-1), n(`-${a % 4}.${b}`, -(a % 4) - b / 10)]
              : [n(`\\left|-${a}\\right|`, a), n(`\\left|+${b}\\right|`, b)];
  if (Number.isNaN(x.v) || Number.isNaN(y.v) || Math.abs(x.v - y.v) < 1e-9)
    return null;
  const [l, r] = coin(rng) ? [x, y] : [y, x];
  const right = l.v < r.v ? "<" : ">";
  const shown = ok ? right : right === "<" ? ">" : "<";
  return {
    t: M(`${l.tex}${shown}${r.tex}`),
    ok,
    why: M(`${l.tex}${right}${r.tex}`),
  };
};

// ── 등식의 성질 ──────────────────────────────────────────────────────

const EQUALITY: readonly Maker[] = (
  [
    (a, b, n) => [
      `${a}=${b}`,
      `${a}+${n}=${b}+${n}`,
      `${a}+${n}=${b}-${n}`,
      `양변에 ${M(n)}${eulReul(n)} 더하면`,
    ],
    (a, b, n, m) => [
      `${F(a, String(m))}=${F(b, String(n))}`,
      `${n}${a}=${m}${b}`,
      `${m}${a}=${n}${b}`,
      `양변에 ${M(m * n)}${eulReul(m * n)} 곱하면`,
      true,
    ],
    (a, b, n, m) => [
      `${n}${a}=${m}${b}`,
      `${F(a, String(m))}=${F(b, String(n))}`,
      `${F(a, String(n))}=${F(b, String(m))}`,
      `양변을 ${M(m * n)}${euroRo(m * n)} 나누면`,
      true,
    ],
    (a, b, n) => [
      `${a}=${b}`,
      `-${F(a, String(n))}=-${F(b, String(n))}`,
      `-${F(a, String(n))}=${F(b, String(n))}`,
      `양변을 ${M(-n)}${euroRo(n)} 나누면`,
    ],
    (a, b, n, m) => [
      `${a}-${n + m}=${b}-${m}`,
      `${a}=${b}+${n}`,
      `${a}=${b}-${n}`,
      `양변에 ${M(n + m)}${eulReul(n + m)} 더하면`,
    ],
    (a, b, n) => [
      `${a}=${n}${b}`,
      `${a}+${n}=${n}(${b}+1)`,
      `${a}+1=${n}(${b}+1)`,
      `양변에 ${M(n)}${eulReul(n)} 더하면`,
    ],
    (a, b, n, m) => [
      `${n}${a}+${m}=${n}${b}+${m}`,
      `${a}=${b}`,
      `${a}=${n}${b}`,
      `양변에서 ${M(m)}${eulReul(m)} 빼고 ${M(n)}${euroRo(n)} 나누면`,
    ],
  ] as ((
    a: string,
    b: string,
    n: number,
    m: number,
  ) => [string, string, string, string, boolean?])[]
).map((f) => (rng, ok) => {
  const [a, b] = pick(rng, [
    ["a", "b"],
    ["x", "y"],
  ] as const);
  const n = intBetween(rng, 2, 9);
  const m = intBetween(rng, 2, 9);
  const [given, right, wrong, how, coprime] = f(a, b, n, m);
  if (n === m) return null;
  for (let k = 2; coprime && k <= 9; k += 1)
    if (n % k === 0 && m % k === 0) return null;
  return {
    t: `${M(given)}이면 ${M(ok ? right : wrong)}이다.`,
    ok,
    why: `${how} ${M(right)}이다.`,
  };
});

// ── 문자를 사용한 식 ─────────────────────────────────────────────────

const WORDS: readonly Maker[] = (
  [
    (r) => {
      const p = pick(r, [1, 2, 3, 4]);
      return [
        `정가가 $x$원인 물건을 ${M(`${p * 10}\\%`)} 할인하여 판 가격`,
        `${(10 - p) / 10}x`,
        `${p / 10}x`,
        "원",
      ];
    },
    () => ["$x$시간 $y$분", "(60x+y)", "(x+60y)", "분"],
    (r) => {
      const [m, n] = pickDistinct(r, [2, 3, 4, 5, 6, 7], 2) as [number, number];
      return [
        `$1$개에 $a$원인 사과 ${M(m)}개와 $1$개에 $b$원인 배 ${M(n)}개의 가격`,
        `(${m}a+${n}b)`,
        `${m + n}ab`,
        "원",
      ];
    },
    () => [
      "십의 자리의 숫자가 $a$, 일의 자리의 숫자가 $b$인 두 자리 자연수",
      "10a+b",
      "ab",
      "",
    ],
    (r) => {
      const v = pick(r, [3, 4, 5, 60, 70, 80]);
      return [
        `$x\\,\\mathrm{km}$를 시속 ${M(`${v}\\,\\mathrm{km}`)}로 갈 때 걸리는 시간`,
        `\\dfrac{x}{${v}}`,
        `${v}x`,
        "시간",
      ];
    },
    () => [
      "밑변의 길이가 $a\\,\\mathrm{cm}$, 높이가 $h\\,\\mathrm{cm}$인 삼각형의 넓이",
      "\\dfrac{ah}{2}",
      "ah",
      "cm2",
    ],
    () => [
      "가로의 길이가 $a\\,\\mathrm{cm}$, 세로의 길이가 $b\\,\\mathrm{cm}$인 직사각형의 둘레의 길이",
      "2(a+b)",
      "2ab",
      "cm",
    ],
    (r) => {
      const [m, k] = pick(r, [
        [10, 3],
        [5, 2],
        [4, 3],
        [7, 4],
        [8, 5],
      ] as const);
      return [
        `${M(m)}장에 $x$원인 색종이 ${M(k)}장의 가격`,
        `\\dfrac{${k}x}{${m}}`,
        `\\dfrac{${m}x}{${k}}`,
        "원",
      ];
    },
    (r) => {
      const [w, n] = [pick(r, [5000, 10000]), intBetween(r, 2, 6)];
      return [
        `$1$개에 $a$원인 빵 ${M(n)}개를 사고 ${M(w)}원을 냈을 때의 거스름돈`,
        `(${w}-${n}a)`,
        `(${n}a-${w})`,
        "원",
      ];
    },
    (r) => {
      const [n, k] = [intBetween(r, 2, 9), intBetween(r, 1, 9)];
      return [
        `어떤 수 $x$에 ${M(k)}${eulReul(k)} 더한 다음 ${M(n)}배 한 수`,
        `${n}(x+${k})`,
        `${n}x+${k}`,
        "",
      ];
    },
  ] as ((r: Rng) => [string, string, string, string])[]
).map((f) => (rng, ok) => {
  const [say, right, wrong, unit] = f(rng);
  const u =
    unit === "cm2"
      ? "\\,\\mathrm{cm}^2"
      : unit === "cm"
        ? "\\,\\mathrm{cm}"
        : "";
  const tail = u ? "" : unit;
  return {
    t: `${say}: ${M((ok ? right : wrong) + u)}${tail}`,
    ok,
    why: `${M(right + u)}${tail}`,
  };
});

// ── 정비례 · 반비례 ──────────────────────────────────────────────────

const up = (
  rng: Rng,
  ok: boolean,
  rising: boolean,
  range: string,
): Statement => {
  const say = ok === rising ? "증가" : "감소";
  return {
    t: `${range}$x$의 값이 증가하면 $y$의 값은 ${say}한다.`,
    ok,
    why: `${range}$x$의 값이 증가하면 $y$의 값은 ${rising ? "증가" : "감소"}한다.`,
  };
};
const quadrants = (ok: boolean, positive: boolean): Statement => {
  const say = (p: boolean) =>
    p ? "제$1$사분면과 제$3$사분면" : "제$2$사분면과 제$4$사분면";
  return {
    t: `${say(ok === positive)}을 지난다.`,
    ok,
    why: `${say(positive)}을 지난다.`,
  };
};

function directGraph(rng: Rng): Body {
  const d = pick(rng, [1, 2, 3, 4, 5]);
  const n = attempt(50, () => {
    const v = intNonzero(rng, -5, 5);
    return d > 1 && [2, 3, 5].some((k) => v % k === 0 && d % k === 0)
      ? null
      : v;
  });
  const abs = Math.abs(n);
  const eq = `y=${n < 0 ? "-" : ""}${d === 1 ? `${abs === 1 ? "" : abs}x` : `\\dfrac{${abs}}{${d}}x`}`;
  const want = coin(rng);
  return oneOf(
    rng,
    `정비례 관계 ${M(eq)}의 그래프에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
    [
      (r, ok) => {
        const k = pick(r, [-2, -1, 1, 2]);
        return {
          t: `점 ${M(`(${d * k}, ${ok ? n * k : -n * k})`)}${eulReul(n * k)} 지난다.`,
          ok,
          why: `$x=${d * k}$일 때 $y=${n * k}$이다.`,
        };
      },
      (_r, ok) => quadrants(ok, n > 0),
      topic(
        [
          [
            "원점을 지나는 직선이다.",
            "정비례 관계의 그래프는 원점을 지나는 직선이다.",
          ],
        ],
        [
          [
            "한 쌍의 매끄러운 곡선이다.",
            "정비례 관계의 그래프는 원점을 지나는 직선이다.",
          ],
        ],
      ),
      (r, ok) => up(r, ok, n > 0, ""),
      (r, ok) => {
        const near = coin(r);
        const m = intBetween(r, 1, 7);
        const mine = abs / d;
        if (Math.abs(m - mine) < 1e-9) return null;
        if (mine > m !== (near === ok)) return null;
        const other = `y=${m === 1 ? "" : m}x`;
        const where = (b: boolean) => (b ? "가깝다" : "멀다");
        return {
          t: `정비례 관계 ${M(other)}의 그래프보다 $y$축에 더 ${where(near)}.`,
          ok,
          why: `$x$의 계수의 절댓값이 클수록 그래프가 $y$축에 가깝다. ${M(eq)}의 그래프가 $y$축에 더 ${where(mine > m)}.`,
        };
      },
      (_r, ok) => ({
        t: `그래프 위의 원점이 아닌 점에서 ${M("\\dfrac{y}{x}")}의 값은 항상 ${M(texQ(q(ok ? n : -n, d)))}이다.`,
        ok,
        why: `${M(eq)}이므로 ${M(`\\dfrac{y}{x}=${texQ(q(n, d))}`)}이다.`,
      }),
    ],
    want,
  );
}

function inverseGraph(rng: Rng): Body {
  const k =
    pick(rng, [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 24]) *
    (coin(rng) ? 1 : -1);
  const eq = `y=${k < 0 ? "-" : ""}\\dfrac{${Math.abs(k)}}{x}`;
  const divs = Array.from({ length: Math.abs(k) }, (_, i) => i + 1).filter(
    (v) => k % v === 0,
  );
  const want = coin(rng);
  return oneOf(
    rng,
    `반비례 관계 ${M(eq)}의 그래프에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
    [
      (r, ok) => {
        const x = pick(r, divs) * (coin(r) ? 1 : -1);
        return {
          t: `점 ${M(`(${x}, ${ok ? k / x : -k / x})`)}${eulReul(k / x)} 지난다.`,
          ok,
          why: `$x=${x}$일 때 $y=${k / x}$이다.`,
        };
      },
      (_r, ok) => quadrants(ok, k > 0),
      topic(
        [
          [
            "원점을 지나지 않는다.",
            "$x=0$일 때의 $y$의 값이 없으므로 원점을 지나지 않는다.",
          ],
        ],
        [
          [
            "원점을 지난다.",
            "$x=0$일 때의 $y$의 값이 없으므로 원점을 지나지 않는다.",
          ],
        ],
      ),
      topic(
        [
          [
            "한 쌍의 매끄러운 곡선이다.",
            "반비례 관계의 그래프는 한 쌍의 매끄러운 곡선이다.",
          ],
        ],
        [["한 직선이다.", "반비례 관계의 그래프는 한 쌍의 매끄러운 곡선이다."]],
      ),
      (r, ok) => up(r, ok, k < 0, coin(r) ? "$x>0$일 때, " : "$x<0$일 때, "),
      (_r, ok) => ({
        t: `그래프 위의 점의 $x$좌표와 $y$좌표의 곱은 항상 ${M(ok ? k : -k)}이다.`,
        ok,
        why: `${M(eq)}이므로 ${M(`xy=${k}`)}이다.`,
      }),
      topic(
        [
          [
            "$x$축과 만나지 않는다.",
            "$y$의 값이 $0$이 될 수 없으므로 $x$축과 만나지 않는다.",
          ],
        ],
        [
          [
            "$x$축과 한 점에서 만난다.",
            "$y$의 값이 $0$이 될 수 없으므로 $x$축과 만나지 않는다.",
          ],
        ],
      ),
    ],
    want,
  );
}

function pickDirect(rng: Rng): Body {
  const a = () => intBetween(rng, 2, 9);
  const turn = shuffle(rng, [0, 1, 2, 3, 4]);
  let at = 0;
  const eqs: Maker = (r, ok) => {
    const [m, n] = [intBetween(r, 2, 9), intBetween(r, 1, 9)];
    const [t, why] = ok
      ? pick(r, [
          [`y=-${m}x`, `y=-${m}x`],
          [`y=\\dfrac{x}{${m}}`, `y=\\dfrac{1}{${m}}x`],
          [`y=0.${m}x`, `y=0.${m}x`],
          [`\\dfrac{y}{x}=${m}`, `y=${m}x`],
        ])
      : [
          [`y=${m}x+${n}`, ""],
          [`y=\\dfrac{${m}}{x}`, ""],
          [`xy=${m}`, ""],
          [`y=${m}`, ""],
          [`y=${m}-x`, ""],
        ][turn[at++ % turn.length]!]!; // 오답 넷이 서로 다른 꼴이 되게 돌려 쓴다
    return {
      t: M(t!),
      ok,
      why: ok
        ? `${M(why!)}이므로 $y=ax$ 꼴이다.`
        : `${M(t!)}에서 $y$를 $y=ax$ 꼴로 나타낼 수 없다.`,
    };
  };
  if (coin(rng))
    return oneOf(
      rng,
      "다음 중 $y$가 $x$에 정비례하는 것을 고르시오.",
      [eqs, eqs, eqs, eqs, eqs],
      true,
    );
  const S =
    (say: string, eq: string, ok: boolean): Maker =>
    (_r, want) =>
      want === ok
        ? {
            t: say,
            ok,
            why:
              M(eq) + (ok ? "이므로 정비례한다." : "이므로 정비례하지 않는다."),
          }
        : null;
  const [p, v, n, s, l, g, d] = [
    a() * 100,
    a() * 10,
    intBetween(rng, 3, 8),
    a() * 6,
    a() * 10,
    a(),
    a() * 20,
  ];
  const poly1 = [
    "",
    "",
    "",
    "정삼각형",
    "정사각형",
    "정오각형",
    "정육각형",
    "정칠각형",
    "정팔각형",
  ][n]!;
  return oneOf(
    rng,
    "다음 중 $y$가 $x$에 정비례하는 것을 고르시오.",
    [
      S(`$1$개에 ${M(p)}원인 과자 $x$개의 가격 $y$원`, `y=${p}x`, true),
      S(
        `시속 ${M(`${v}\\,\\mathrm{km}`)}로 $x$시간 동안 간 거리 $y\\,\\mathrm{km}$`,
        `y=${v}x`,
        true,
      ),
      S(
        `한 변의 길이가 $x\\,\\mathrm{cm}$인 ${poly1}의 둘레의 길이 $y\\,\\mathrm{cm}$`,
        `y=${n}x`,
        true,
      ),
      S(
        `넓이가 ${M(`${s}\\,\\mathrm{cm}^2`)}인 직사각형의 가로의 길이 $x\\,\\mathrm{cm}$와 세로의 길이 $y\\,\\mathrm{cm}$`,
        `y=\\dfrac{${s}}{x}`,
        false,
      ),
      S(
        `길이가 ${M(`${l}\\,\\mathrm{cm}`)}인 끈에서 $x\\,\\mathrm{cm}$를 잘라 내고 남은 길이 $y\\,\\mathrm{cm}$`,
        `y=${l}-x`,
        false,
      ),
      S(
        `나이가 $x$살인 동생보다 ${M(g)}살 많은 형의 나이 $y$살`,
        `y=x+${g}`,
        false,
      ),
      S(
        `${M(`${d}\\,\\mathrm{km}`)}를 시속 $x\\,\\mathrm{km}$로 갈 때 걸리는 시간 $y$시간`,
        `y=\\dfrac{${d}}{x}`,
        false,
      ),
      S(
        `우유 ${M(`${p}\\,\\mathrm{mL}`)}를 $x$명이 똑같이 나누어 마실 때 한 명이 마시는 양 $y\\,\\mathrm{mL}$`,
        `y=\\dfrac{${p}}{x}`,
        false,
      ),
    ],
    true,
  );
}

// ── 좌표평면 ─────────────────────────────────────────────────────────

const quadrantOf = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
const PLANE: readonly Maker[] = [
  topic(
    [
      [
        "원점의 좌표는 $(0, 0)$이다.",
        "$x$축과 $y$축이 만나는 점의 좌표는 $(0, 0)$이다.",
      ],
    ],
    [["원점은 제$1$사분면에 속한다.", "원점은 어느 사분면에도 속하지 않는다."]],
  ),
  (rng, ok) => {
    const a = intNonzero(rng, -6, 6);
    const onX = coin(rng);
    return {
      t: `점 ${M(onX ? `(${a}, 0)` : `(0, ${a})`)}${eunNeun(onX ? 0 : a)} ${onX === ok ? "$x$축" : "$y$축"} 위의 점이다.`,
      ok,
      why: onX
        ? "$y$좌표가 $0$이므로 $x$축 위의 점이다."
        : "$x$좌표가 $0$이므로 $y$축 위의 점이다.",
    };
  },
  (rng, ok) => {
    const [x, y] = [intNonzero(rng, -7, 7), intNonzero(rng, -7, 7)];
    const real = quadrantOf(x, y);
    const said = ok
      ? real
      : pick(
          rng,
          [1, 2, 3, 4].filter((k) => k !== real),
        );
    return {
      t: `점 ${M(`(${x}, ${y})`)}${eunNeun(y)} 제${M(said)}사분면 위의 점이다.`,
      ok,
      why: `$x$좌표가 ${x > 0 ? "양수" : "음수"}, $y$좌표가 ${y > 0 ? "양수" : "음수"}이므로 제${M(real)}사분면 위의 점이다.`,
    };
  },
  (rng, ok) => {
    const [a, b] = pickDistinct(rng, [-5, -4, -3, -2, 1, 2, 3, 4, 5, 6], 2) as [
      number,
      number,
    ];
    return {
      t: `두 점 ${M(`(${a}, ${b})`)}, ${M(`(${b}, ${a})`)}${eunNeun(a)} ${ok ? "서로 다른" : "같은"} 점이다.`,
      ok,
      why: "순서쌍은 두 수의 순서가 다르면 서로 다른 점을 나타낸다.",
    };
  },
  (rng, ok) => {
    const k = intBetween(rng, 1, 4);
    const isX = coin(rng);
    const positive = isX ? k === 1 || k === 4 : k <= 2;
    return {
      t: `제${M(k)}사분면 위의 점의 ${isX ? "$x$" : "$y$"}좌표는 ${ok === positive ? "양수" : "음수"}이다.`,
      ok,
      why: `제${M(k)}사분면 위의 점의 ${isX ? "$x$" : "$y$"}좌표는 ${positive ? "양수" : "음수"}이다.`,
    };
  },
  topic(
    [
      [
        "좌표축 위의 점은 어느 사분면에도 속하지 않는다.",
        "좌표축 위의 점은 어느 사분면에도 속하지 않는다.",
      ],
    ],
    [
      [
        "좌표평면 위의 모든 점은 네 사분면 중 어느 한 곳에 속한다.",
        "좌표축 위의 점은 어느 사분면에도 속하지 않는다.",
      ],
    ],
  ),
  topic(
    [
      [
        "$x$축 위의 점은 $y$좌표가 $0$이다.",
        "$x$축 위의 점의 좌표는 $(a, 0)$ 꼴이다.",
      ],
      [
        "$y$축 위의 점은 $x$좌표가 $0$이다.",
        "$y$축 위의 점의 좌표는 $(0, b)$ 꼴이다.",
      ],
    ],
    [
      [
        "$x$축 위의 점은 $x$좌표가 $0$이다.",
        "$x$축 위의 점의 좌표는 $(a, 0)$ 꼴이므로 $y$좌표가 $0$이다.",
      ],
      [
        "$y$축 위의 점은 $y$좌표가 $0$이다.",
        "$y$축 위의 점의 좌표는 $(0, b)$ 꼴이므로 $x$좌표가 $0$이다.",
      ],
    ],
  ),
];

const CELL = 24;
/** 눈금과 격자가 있는 좌표평면 위의 이름 붙은 점들 — FigureSpec v2. */
function planeSpec(
  pts: Record<string, readonly [number, number]>,
): Record<string, unknown> {
  const R = 5;
  const c = (R + 0.7) * CELL;
  const at = (x: number, y: number) => [c + x * CELL, c - y * CELL];
  const points: Record<string, unknown> = {
    xl: at(-R - 0.6, 0),
    xr: at(R + 0.6, 0),
    yb: at(0, -R - 0.6),
    yt: at(0, R + 0.6),
    O: at(0, 0),
  };
  const segments: Record<string, unknown> = {};
  for (let i = -R; i <= R; i += 1) {
    if (i === 0) continue;
    points[`v${i + R}a`] = at(i, -R);
    points[`v${i + R}b`] = at(i, R);
    points[`h${i + R}a`] = at(-R, i);
    points[`h${i + R}b`] = at(R, i);
    segments[`v${i + R}`] = {
      points: [`v${i + R}a`, `v${i + R}b`],
      stroke_width: 0.6,
    };
    segments[`h${i + R}`] = {
      points: [`h${i + R}a`, `h${i + R}b`],
      stroke_width: 0.6,
    };
  }
  segments.xAxis = { points: ["xl", "xr"], arrows: "end" };
  segments.yAxis = { points: ["yb", "yt"], arrows: "end" };
  const labels: Record<string, unknown> = {
    O: { text: "O", position: "SW" },
    xr: "$x$",
    yt: "$y$",
  };
  for (const [name, [x, y]] of Object.entries(pts)) {
    points[name] = { x: at(x, y)[0], y: at(x, y)[1], dot: true };
    labels[name] = name;
  }
  return { version: 2, points, segments, labels };
}

function readPoints(rng: Rng): Body {
  const names = ["A", "B", "C", "D", "E"];
  const pts = attempt(200, () => {
    const free = () => intNonzero(rng, -4, 4);
    const list = [
      ...[1, 1, -1, -1].map(
        (sx, i) =>
          [sx * Math.abs(free()), (i % 2 ? -1 : 1) * Math.abs(free())] as const,
      ),
      coin(rng) ? ([free(), 0] as const) : ([0, free()] as const),
    ];
    if (list.some(([x, y]) => Math.abs(x) === Math.abs(y))) return null;
    for (let i = 0; i < 5; i += 1)
      for (let j = 0; j < i; j += 1)
        if (
          Math.hypot(list[i]![0] - list[j]![0], list[i]![1] - list[j]![1]) < 2.2
        )
          return null;
    return shuffle(rng, list);
  });
  const wrongAt = intBetween(rng, 0, 4);
  const swap = coin(rng);
  const shown = pts.map(([x, y], i) =>
    i !== wrongAt
      ? [x, y]
      : swap
        ? [y, x]
        : [x === 0 ? 0 : -x, x === 0 ? -y : y],
  );
  const mark = ["①", "②", "③", "④", "⑤"];
  return {
    content: [
      "다음 그림의 좌표평면 위에 있는 다섯 점의 좌표를 나타낸 것으로 옳지 않은 것을 고르시오. (단, 모눈 한 칸의 길이는 $1$이다.)",
      ...shown.map(([x, y], i) => `${mark[i]} ${M(`${names[i]}(${x}, ${y})`)}`),
    ].join("\n"),
    answer: mark[wrongAt]!,
    solution: `점 ${M(names[wrongAt]!)}에서 $x$축과 $y$축에 각각 수선을 그어 만나는 점의 수를 읽으면 ${M(`${names[wrongAt]}(${pts[wrongAt]![0]}, ${pts[wrongAt]![1]})`)}이다.`,
    facts: Object.fromEntries([
      ["wrongAt", wrongAt],
      ...pts.flatMap(([x, y], i) => [
        [`x${i}`, x],
        [`y${i}`, y],
      ]),
    ]) as Record<string, number>,
    figureSpec: planeSpec(
      Object.fromEntries(pts.map((p, i) => [names[i]!, p])),
    ),
  };
}

/** 정수 눈금이 있는 수직선 위의 이름 붙은 점들 — FigureSpec v2. */
function lineSpec(
  vals: readonly number[],
  names: readonly string[],
): Record<string, unknown> {
  const R = 4;
  const u = 34;
  const x = (v: number) => (v + R + 0.7) * u;
  const points: Record<string, unknown> = {
    l: [x(-R - 0.6), 60],
    r: [x(R + 0.6), 60],
  };
  const segments: Record<string, unknown> = {
    axis: { points: ["l", "r"], arrows: "both" },
  };
  const labels: Record<string, unknown> = {};
  for (let i = -R; i <= R; i += 1) {
    points[`t${i + R}`] = [x(i), 55];
    points[`b${i + R}`] = [x(i), 65];
    segments[`k${i + R}`] = {
      points: [`t${i + R}`, `b${i + R}`],
      stroke_width: 1.1,
    };
    labels[`b${i + R}`] = { text: `$${i}$`, position: "S" };
  }
  vals.forEach((v, i) => {
    points[names[i]!] = { x: x(v), y: 60, dot: true };
    labels[names[i]!] = { text: names[i], position: "N" };
  });
  return { version: 2, points, segments, labels };
}

function lineReading(rng: Rng): Body {
  const names = ["A", "B", "C", "D", "E"];
  const half = attempt(300, () => {
    const h = pickDistinct(
      rng,
      Array.from({ length: 17 }, (_, i) => i - 8),
      5,
    ).sort((a, b) => a - b);
    const odd = h.filter((v) => v % 2).length;
    if (odd < 2 || odd > 3) return null;
    if (h.some((v, i) => i > 0 && v - h[i - 1]! < 2)) return null;
    if (new Set(h.map(Math.abs)).size < 5) return null;
    const pos = h.filter((v) => v > 0).length;
    return pos >= 2 && pos <= 3 ? h : null;
  });
  const tex = (h: number) =>
    h % 2 ? `${h < 0 ? "-" : ""}\\dfrac{${Math.abs(h)}}{2}` : String(h / 2);
  const count =
    (word: string, f: (h: number) => boolean): Maker =>
    (r, ok) => {
      const hit = half.filter(f);
      const said = ok
        ? hit.length
        : hit.length + (coin(r) && hit.length > 1 ? -1 : 1);
      return {
        t: `${word}를 나타내는 점은 ${M(said)}개이다.`,
        ok,
        why: hit.length
          ? `${word}는 ${hit.map((h) => M(tex(h))).join(", ")}의 ${M(hit.length)}개이다.`
          : `${word}는 없다.`,
      };
    };
  const byAbs = [...half].sort((a, b) => Math.abs(a) - Math.abs(b));
  const nameOf = (h: number) => names[half.indexOf(h)]!;
  const want = coin(rng);
  return {
    ...oneOf(
      rng,
      `다음 수직선 위의 다섯 점 $A$, $B$, $C$, $D$, $E$가 나타내는 수에 대한 설명으로 ${RIGHT(want)} 것을 고르시오. (단, 눈금 위에 있지 않은 점은 이웃한 두 눈금의 한가운데에 있다.)`,
      [
        count("양수", (h) => h > 0),
        count("정수", (h) => h % 2 === 0),
        count("정수가 아닌 유리수", (h) => h % 2 !== 0),
        (r, ok) => {
          const h = pick(
            r,
            half.filter((v) => v % 2),
          );
          const wrong = h < 0 ? h - 2 : h + 2;
          return {
            t: `점 ${M(nameOf(h))}가 나타내는 수는 ${M(tex(ok ? h : wrong))}이다.`,
            ok,
            why: `점 ${M(nameOf(h))}가 나타내는 수는 ${M(tex(h))}이다.`,
          };
        },
        (_r, ok) => ({
          t: `절댓값이 가장 작은 수를 나타내는 점은 ${M(nameOf(byAbs[ok ? 0 : 1]!))}이다.`,
          ok,
          why: `절댓값이 가장 작은 수는 점 ${M(nameOf(byAbs[0]!))}가 나타내는 ${M(tex(byAbs[0]!))}이다.`,
        }),
        (_r, ok) => ({
          t: `절댓값이 가장 큰 수를 나타내는 점은 ${M(nameOf(byAbs[ok ? 4 : 3]!))}이다.`,
          ok,
          why: `절댓값이 가장 큰 수는 점 ${M(nameOf(byAbs[4]!))}가 나타내는 ${M(tex(byAbs[4]!))}이다.`,
        }),
        (_r, ok) => {
          const d = half[4]! - half[0]!;
          const said = ok ? d : d + 2;
          return {
            t: `두 점 $A$, $E$ 사이의 거리는 ${M(tex(said))}이다.`,
            ok,
            why: `두 점 $A$, $E$ 사이의 거리는 ${M(tex(d))}이다.`,
          };
        },
      ],
      want,
      Object.fromEntries(half.map((h, i) => [`h${i}`, h])),
    ),
    figureSpec: lineSpec(
      half.map((h) => h / 2),
      names,
    ),
  };
}

// ── 다항식 · 일차식 · 일차방정식 ─────────────────────────────────────

function polyTalk(rng: Rng): Body {
  const nz = () =>
    pick(rng, [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
  const [p, r1, r0] = attempt(50, () => {
    const v = [nz(), nz(), nz()] as const;
    return v[1] < 0 || v[2] < 0 ? v : null;
  });
  const terms = (c: number, s: string) => `${c}${s}`;
  const want = coin(rng);
  return oneOf(
    rng,
    `다항식 ${M(poly(p, r1, r0))}에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
    [
      (_r, ok) => ({
        t: `상수항은 ${M(ok ? r0 : -r0)}이다.`,
        ok,
        why: `상수항은 ${M(r0)}이다.`,
      }),
      (_r, ok) => ({
        t: `$x$의 계수는 ${M(ok ? r1 : -r1)}이다.`,
        ok,
        why: `$x$의 계수는 ${M(r1)}이다.`,
      }),
      (_r, ok) => ({
        t: `$x^2$의 계수는 ${M(ok ? p : -p)}이다.`,
        ok,
        why: `$x^2$의 계수는 ${M(p)}이다.`,
      }),
      (_r, ok) => ({
        t: `항은 모두 ${M(ok ? 3 : 2)}개이다.`,
        ok,
        why: "상수항도 항이므로 항은 모두 $3$개이다.",
      }),
      (_r, ok) => ({
        t: `다항식의 차수는 ${M(ok ? 2 : 3)}이다.`,
        ok,
        why: "차수가 가장 큰 항이 $x^2$의 항이므로 차수는 $2$이다.",
      }),
      (_r, ok) => {
        const [b, c] = ok ? [r1, r0] : [Math.abs(r1), Math.abs(r0)];
        const list = (y: number, z: number) =>
          `${M(terms(p, "x^{2}"))}, ${M(terms(y, "x"))}, ${M(z)}`;
        return {
          t: `항은 ${list(b, c)}이다.`,
          ok,
          why: `항은 부호까지 넣어 ${list(r1, r0)}이다.`,
        };
      },
      (_r, ok) => {
        const v = p + r1 + r0;
        const w = 2 * p + r1 + r0;
        return {
          t: `$x=1$일 때의 식의 값은 ${M(ok ? v : w)}이다.`,
          ok,
          why: `$x=1$을 대입하면 식의 값은 ${M(v)}이다.`,
        };
      },
    ],
    want,
  );
}

const lin = (a: number, b: number) => poly(0, a, b);
const LINEAR: readonly Maker[] = (
  [
    (r) => {
      const [n, a, b] = [
        pick(r, [-5, -4, -3, -2, 2, 3, 4, 5]),
        intNonzero(r, 2, 6),
        intNonzero(r, -7, 7),
      ];
      return [`${n}(${lin(a, b)})`, lin(n * a, n * b), lin(n * a, b)];
    },
    (r) => {
      const [a, n] = [intBetween(r, 2, 9), intBetween(r, 2, 9)];
      return [
        `${a}x\\times(-${n})`,
        lin(-a * n, 0),
        lin(a - n === 0 ? 1 : a - n, 0),
      ];
    },
    (r) => {
      const [k, a, b] = [
        pick(r, [2, 3, 4, 5]),
        intNonzero(r, -5, 5),
        intNonzero(r, -6, 6),
      ];
      return [`(${lin(k * a, k * b)})\\div(-${k})`, lin(-a, -b), lin(-a, b)];
    },
    (r) => {
      const [a, b, c, d] = [
        intBetween(r, 2, 9),
        intNonzero(r, -9, 9),
        intBetween(r, 2, 9),
        intNonzero(r, -9, 9),
      ];
      return [
        `${lin(a, b)}-(${lin(c, d)})`,
        lin(a - c, b - d),
        lin(a - c, b + d),
      ];
    },
    (r) => {
      const [k, a, b] = [
        pick(r, [2, 3, 4, 5]),
        intNonzero(r, -4, 4),
        intNonzero(r, -5, 5),
      ];
      return [
        `\\dfrac{1}{${k}}(${lin(k * a, k * b)})`,
        lin(a, b),
        lin(a, k * b),
      ];
    },
    (r) => {
      const [k, m, a, b] = [
        pick(r, [2, 3, 5]),
        pick(r, [3, 4, 7]),
        intNonzero(r, -3, 3),
        intNonzero(r, -3, 3),
      ];
      if (k === m) return null;
      return [
        `(${lin(m * a, m * b)})\\div\\left(-\\dfrac{${m}}{${k}}\\right)`,
        lin(-k * a, -k * b),
        lin(-k * a, k * b),
      ];
    },
    (r) => {
      const [a, b, c, d] = [
        intBetween(r, 2, 5),
        intNonzero(r, -5, 5),
        intBetween(r, 2, 4),
        intNonzero(r, -5, 5),
      ];
      return [
        `${a}(${lin(1, b)})+${c}(${lin(-1, d)})`,
        lin(a - c, a * b + c * d),
        lin(a - c, b + d),
      ];
    },
  ] as ((r: Rng) => [string, string, string] | null)[]
).map((f) => (rng, ok) => {
  const v = f(rng);
  if (!v || v[1] === v[2] || v[1] === "0") return null;
  return { t: M(`${v[0]}=${ok ? v[1] : v[2]}`), ok, why: M(`${v[0]}=${v[1]}`) };
});

const dec = (t: number) => String(t / 10);
/** $\pm$계수를 소수로 쓴 일차식 — 계수는 열 배 한 정수로 받는다. */
const decLin = (a: number, b: number) =>
  `${a === 10 ? "" : a === -10 ? "-" : dec(a)}x${b === 0 ? "" : b < 0 ? dec(b) : `+${dec(b)}`}`;

function equationWith(rng: Rng, s: number, kind: number): string | null {
  const [a, c] = pickDistinct(rng, [-4, -3, -2, 2, 3, 4, 5, 6], 2) as [
    number,
    number,
  ];
  const b = intNonzero(rng, -8, 8);
  if (kind === 0) {
    const d = a * s + b - c * s;
    return d === 0 || Math.abs(d) > 40 ? null : `${lin(a, b)}=${lin(c, d)}`;
  }
  if (kind === 1) {
    const d = a * (s + b) - c * s;
    return d === 0 || Math.abs(d) > 40
      ? null
      : `${a}(${lin(1, b)})=${lin(c, d)}`;
  }
  if (kind === 2) {
    const d = a * s + b - c * s;
    return d === 0 || Math.abs(d) > 40
      ? null
      : `${decLin(a, b)}=${decLin(c, d)}`;
  }
  if (kind === 3) {
    const [m, n] = pick(rng, [
      [2, 3],
      [3, 4],
      [2, 5],
      [3, 6],
      [4, 6],
    ] as const);
    if (s % m || s % n || s === 0) return null;
    const d = s / m + b - s / n;
    return d === 0
      ? null
      : `\\dfrac{x}{${m}}${b < 0 ? b : `+${b}`}=\\dfrac{x}{${n}}${d < 0 ? d : `+${d}`}`;
  }
  const m = pick(rng, [2, 3, 4, 5]);
  if ((s + b) % m) return null;
  const d = (s + b) / m - c * s;
  return d === 0 || Math.abs(d) > 40
    ? null
    : `\\dfrac{${lin(1, b)}}{${m}}=${lin(c, d)}`;
}

// ── 등록 ─────────────────────────────────────────────────────────────

const LETTERS = "문자의 사용과 식의 값";
const PRIME = "소수와 거듭제곱";
const INT = "정수와 유리수";
const LAST = "유리수의 나눗셈";
const COORD = "순서쌍과 좌표평면(기본)";

export const M1_CHOOSE: TypeEntry[] = [
  def(
    LETTERS,
    "M1-002",
    "곱셈 · 나눗셈 기호의 생략이 옳지 않은 것",
    "기본",
    (rng) =>
      oneOf(
        rng,
        "다음 중 곱셈 기호 $\\times$와 나눗셈 기호 $\\div$를 생략하여 나타낸 것으로 옳지 않은 것을 고르시오.",
        [...OMIT_PLAIN, ...OMIT_MIXED].map(omit),
        false,
      ),
  ),
  def(PRIME, "M1-006", "소수와 합성수에 대한 설명 고르기", "기본", (rng) => {
    const want = coin(rng);
    return oneOf(
      rng,
      `소수와 합성수에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
      PRIMES,
      want,
    );
  }),
  def(
    "일차식의 뜻Ⅰ",
    "M1-007",
    "다항식의 항 · 계수 · 차수 설명 고르기",
    "기본",
    polyTalk,
  ),
  def(INT, "M1-009", "주어진 유리수의 분류 설명 고르기", "기본", classify),
  def(
    "정비례 관계 y=ax의 그래프",
    "M1-011A",
    "정비례 그래프의 성질 고르기",
    "기본",
    directGraph,
  ),
  def(
    "반비례 관계 y=a/x의 그래프",
    "M1-011B",
    "반비례 그래프의 성질 고르기",
    "기본",
    inverseGraph,
  ),
  def(LAST, "M1-013", "계산 결과가 가장 크거나 작은 것", "기본", (rng) => {
    const items = attempt(200, () => {
      const five = pickDistinct(rng, CALCS, 5).map((f) => someCalc(rng, f));
      if (five.some((c) => !c)) return null;
      const list = (five as Calc[]).map((c) => ({
        t: M(c.tex),
        v: num(c.v),
        why: M(`${c.tex}=${vTex(c.v, c.dec)}`),
      }));
      return new Set(list.map((x) => x.v)).size === 5 ? list : null;
    });
    return extremeOf(
      rng,
      (w) => `다음 중 계산 결과가 가장 ${w} 것을 고르시오.`,
      items,
    );
  }),
  def(COORD, "M1-015", "좌표평면에 대한 설명 고르기", "기본", (rng) => {
    const want = coin(rng);
    return oneOf(
      rng,
      `좌표평면에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
      PLANE,
      want,
    );
  }),
  def(PRIME, "M1-016", "소수와 합성수의 보기 고르기", "응용", (rng) =>
    box(
      rng,
      "소수와 합성수에 대한 설명으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?",
      PRIMES,
      pick(rng, [4, 5] as const),
    ),
  ),
  def(LETTERS, "M1-017", "문자를 사용한 식으로 옳지 않은 것", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 문자를 사용한 식으로 나타낸 것으로 옳지 않은 것을 고르시오.",
      WORDS,
      false,
    ),
  ),
  def(COORD, "M1-020", "그림에서 점의 좌표 읽기", "기본", readPoints),
  def(
    LETTERS,
    "M1-022",
    "기호의 생략이 옳은 것 보기에서 고르기",
    "응용",
    (rng) =>
      box(
        rng,
        "곱셈 기호 $\\times$와 나눗셈 기호 $\\div$를 생략하여 나타낸 것으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?",
        [...OMIT_PLAIN, OMIT_MIXED[2]!].map(omit),
        pick(rng, [4, 5] as const),
      ),
  ),
  def(
    "수의 대소관계",
    "M1-025",
    "두 수의 대소 관계가 옳지 않은 것",
    "기본",
    (rng) =>
      oneOf(
        rng,
        "다음 중 두 수의 대소 관계가 옳지 않은 것을 고르시오.",
        [compare, compare, compare, compare, compare],
        false,
      ),
  ),
  def(LETTERS, "M1-026", "덧셈 · 뺄셈이 섞인 식의 기호 생략", "응용", (rng) =>
    oneOf(
      rng,
      "다음 중 기호 $\\times$, $\\div$를 생략하여 나타낸 것으로 옳지 않은 것을 고르시오.",
      OMIT_MIXED.map(omit),
      false,
    ),
  ),
  def("등식의 성질", "M1-027", "등식의 성질을 잘못 쓴 것", "기본", (rng) =>
    oneOf(rng, "다음 중 옳지 않은 것을 고르시오.", EQUALITY, false),
  ),
  def(LAST, "M1-032", "유리수의 혼합 계산이 옳은 것", "기본", (rng) =>
    oneOf(rng, "다음 중 계산 결과가 옳은 것을 고르시오.", calcMakers, true),
  ),
  def("소인수분해", "M1-036", "소인수분해가 옳지 않은 것", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 소인수분해한 것으로 옳지 않은 것을 고르시오.",
      [
        factorization,
        factorization,
        factorization,
        factorization,
        factorization,
        factorization,
        factorization,
        factorization,
      ],
      false,
    ),
  ),
  def(LAST, "M1-037", "유리수의 혼합 계산이 옳지 않은 것", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 계산 결과가 옳지 않은 것을 고르시오.",
      calcMakers,
      false,
    ),
  ),
  def(
    "정비례 관계 y=ax의 그래프",
    "M1-040",
    "정비례하는 관계 고르기",
    "기본",
    pickDirect,
  ),
  def(INT, "M1-041", "정수와 유리수에 대한 설명 고르기", "기본", (rng) => {
    const want = coin(rng);
    return oneOf(
      rng,
      `정수와 유리수에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
      RATIONAL_TALK,
      want,
    );
  }),
  def(
    INT,
    "M1-042",
    "수직선 위의 점이 나타내는 수의 설명",
    "기본",
    lineReading,
  ),
  def("일차식의 뜻Ⅱ", "M1-043", "일차식의 계산이 옳은 것", "기본", (rng) =>
    oneOf(rng, "다음 중 계산 결과가 옳은 것을 고르시오.", LINEAR, true),
  ),
  def(
    "일차방정식의 풀이",
    "M1-045",
    "해가 가장 크거나 작은 일차방정식",
    "응용",
    (rng) => {
      const items = attempt(400, () => {
        const sols = pickDistinct(
          rng,
          [-12, -8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 12],
          5,
        );
        const eqs = sols.map((s, i) => equationWith(rng, s, i));
        if (eqs.some((e) => !e)) return null;
        return sols.map((s, i) => ({
          t: M(eqs[i]!),
          v: s,
          why: `해는 ${M(`x=${s}`)}이다.`,
        }));
      });
      return extremeOf(
        rng,
        (w) => `다음 일차방정식 중 해가 가장 ${w} 것을 고르시오.`,
        items,
      );
    },
  ),
];
