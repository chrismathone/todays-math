/** 기출 «고르는 형식» 보강 — 중3 (2026-12-22). 틀과 약속은 `chooseShared.ts`. */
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
} from "./chooseShared";
import {
  attempt,
  intNonzero,
  pickDistinct,
  poly,
  shuffle,
  signed,
} from "./m1Shared";
import { eulReul, eunNeun, iGa, waGwa } from "./m2Josa";
import { q } from "./textbookArithmetic";
import type { TypeEntry } from "./types";

const def = (
  section: string,
  id: string,
  title: string,
  difficulty: "기본" | "응용",
  make: (rng: Rng) => Body,
) => chooseDef("중3", section, id, title, difficulty, make);

const coin = (rng: Rng) => rng() < 0.5;
const RIGHT = (want: boolean) => (want ? "옳은" : "옳지 않은");
const rt = (n: number | string) => `\\sqrt{${n}}`;
const SQUAREFREE = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23];

/** $p\cdot 1+\ldots$ 꼴의 일차식 — 항의 이름과 정수 계수. */
function linear(terms: readonly (readonly [number, string])[]): string {
  let out = "";
  for (const [k, s] of terms) {
    if (k === 0) continue;
    const a = Math.abs(k);
    const body = s === "" ? String(a) : a === 1 ? s : `${a}${s}`;
    out += `${k < 0 ? "-" : out ? "+" : ""}${body}`;
  }
  return out || "0";
}
/** 정답 하나와 서로 다른 오답 넷 — 부호를 잘못 정한 결과부터 쓴다. */
function withWrongs(
  answer: string,
  wrongs: readonly string[],
): Pick<Body, "answer" | "distractors"> | null {
  const list = [...new Set(wrongs)].filter((w) => w !== answer);
  return list.length < 4
    ? null
    : { answer: M(answer), distractors: list.slice(0, 4).map(M) };
}

// ── 제곱근의 뜻 ──────────────────────────────────────────────────────

const SQUARE_ROOT: readonly Maker[] = [
  (rng, ok) => {
    const n = intBetween(rng, 3, 13);
    return {
      t: `제곱근 ${M(n * n)}${eunNeun(n * n)} ${M(ok ? n : `\\pm ${n}`)}이다.`,
      ok,
      why: `제곱근 ${M(n * n)}${eunNeun(n * n)} ${M(rt(n * n))}이므로 ${M(n)}이다.`,
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 3, 13);
    return {
      t: `${M(n * n)}의 제곱근은 ${M(ok ? `\\pm ${n}` : n)}이다.`,
      ok,
      why: `제곱하여 ${M(n * n)}${iGa(n * n)} 되는 수는 ${M(n)}, ${M(-n)}이다.`,
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 2, 12);
    return {
      t: `${M(`(-${n})^2`)}의 제곱근은 ${M(ok ? `\\pm ${n}` : -n)}이다.`,
      ok,
      why: `${M(`(-${n})^2=${n * n}`)}이므로 제곱근은 ${M(`\\pm ${n}`)}이다.`,
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 2, 9);
    return ok
      ? {
          t: `${M(-n * n)}의 제곱근은 없다.`,
          ok,
          why: "제곱하여 음수가 되는 수는 없으므로 음수의 제곱근은 없다.",
        }
      : {
          t: `${M(-n * n)}의 음의 제곱근은 ${M(-n)}이다.`,
          ok,
          why: "제곱하여 음수가 되는 수는 없으므로 음수의 제곱근은 없다.",
        };
  },
  topic(
    [["$0$의 제곱근은 $0$ 하나뿐이다.", "제곱하여 $0$이 되는 수는 $0$뿐이다."]],
    [
      [
        "$0$의 제곱근은 없다.",
        "제곱하여 $0$이 되는 수는 $0$이므로 $0$의 제곱근은 $0$이다.",
      ],
    ],
  ),
  (rng, ok) => {
    const n = intBetween(rng, 2, 4);
    const k = n ** 4;
    return {
      t: `${M(rt(k))}의 제곱근은 ${M(ok ? `\\pm ${n}` : `\\pm ${n * n}`)}이다.`,
      ok,
      why: `${M(`${rt(k)}=${n * n}`)}이므로 제곱근은 ${M(`\\pm ${n}`)}이다.`,
    };
  },
  topic(
    [
      [
        "양수의 제곱근은 $2$개이다.",
        "양수의 제곱근은 절댓값이 같은 양수와 음수의 $2$개이다.",
      ],
    ],
    [
      [
        "모든 수의 제곱근은 $2$개이다.",
        "$0$의 제곱근은 $1$개이고 음수의 제곱근은 없다.",
      ],
    ],
  ),
  topic(
    [
      [
        "양수의 두 제곱근의 합은 $0$이다.",
        "두 제곱근은 절댓값이 같고 부호가 반대이므로 합이 $0$이다.",
      ],
    ],
    [
      [
        "양수 $a$의 두 제곱근의 곱은 $a$이다.",
        "두 제곱근은 $\\sqrt{a}$, $-\\sqrt{a}$이므로 곱은 $-a$이다.",
      ],
    ],
  ),
  (rng, ok) => {
    const n = pick(rng, [2, 3, 5, 6, 7, 10]);
    return {
      t: `${M(rt(n))}${eunNeun(n)} ${M(ok ? n : n * n)}의 제곱근이다.`,
      ok,
      why: `${M(`(${rt(n)})^2=${n}`)}이므로 ${M(rt(n))}${eunNeun(n)} ${M(n)}의 제곱근이다.`,
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 2, 9);
    const sq = (n * n) / 100;
    return {
      t: `${M(sq)}의 음의 제곱근은 ${M(ok ? -n / 10 : -n / 100)}이다.`,
      ok,
      why: `${M(`(${-n / 10})^2=${sq}`)}이므로 음의 제곱근은 ${M(-n / 10)}이다.`,
    };
  },
];

// ── 근호를 없애는 식 ─────────────────────────────────────────────────

function rangeRoots(rng: Rng): Body {
  return attempt(400, () => {
    const lo = intBetween(rng, -3, 4);
    const hi = lo + intBetween(rng, 2, 5);
    // 항마다 (k x + c) 의 제곱근 — 구간에서 부호가 정해진 것만
    const cand = shuffle(rng, [
      [1, -lo],
      [1, -hi],
      [-1, hi],
      [-1, lo],
      [1, -(hi + intBetween(rng, 1, 3))],
      [1, 0],
      [2, -2 * lo],
    ] as [number, number][]);
    const terms = cand
      .map(([k, c]) => {
        const [u, v] = [k * lo + c, k * hi + c];
        const s = u >= 0 && v >= 0 ? 1 : u <= 0 && v <= 0 ? -1 : 0;
        return { k, c, s };
      })
      .filter((t) => t.s !== 0)
      .slice(0, 3);
    if (
      terms.length < 3 ||
      new Set(terms.map((t) => `${Math.abs(t.k)},${t.c * Math.sign(t.k)}`))
        .size < 3
    )
      return null;
    if (!terms.some((t) => t.s < 0) || !terms.some((t) => t.s > 0)) return null;
    const signs = [1, pick(rng, [1, -1]), pick(rng, [1, -1])];
    const result = (flip: (i: number) => number) => {
      const k = terms.reduce(
        (a, t, i) => a + signs[i]! * t.s * flip(i) * t.k,
        0,
      );
      const c = terms.reduce(
        (a, t, i) => a + signs[i]! * t.s * flip(i) * t.c,
        0,
      );
      return linear([
        [k, "x"],
        [c, ""],
      ]);
    };
    const inner = (k: number, c: number) =>
      c === 0
        ? k === 1
          ? "x"
          : `(${linear([[k, "x"]])})`
        : `(${linear(
            k > 0
              ? [
                  [k, "x"],
                  [c, ""],
                ]
              : [
                  [c, ""],
                  [k, "x"],
                ],
          )})`;
    const expr = terms
      .map(
        (t, i) =>
          `${i === 0 ? "" : signs[i]! < 0 ? "-" : "+"}${rt(`${inner(t.k, t.c)}^2`)}`,
      )
      .join("");
    const right = result(() => 1);
    const wrong = [
      [-1, 1, 1],
      [1, -1, 1],
      [1, 1, -1],
      [-1, -1, 1],
      [1, -1, -1],
      [-1, 1, -1],
    ].map((f) => result((i) => f[i]!));
    const ans = withWrongs(right, wrong);
    if (!ans || right === "0") return null;
    const shown = (t: (typeof terms)[number]) =>
      linear(
        t.k > 0
          ? [
              [t.k, "x"],
              [t.c, ""],
            ]
          : [
              [t.c, ""],
              [t.k, "x"],
            ],
      );
    const ends = terms
      .filter((t) => t.c !== 0 || lo < 0 || hi > 0)
      .map((t) => M(`${shown(t)}${t.s > 0 ? ">" : "<"}0`));
    return {
      content: `${M(`${lo}<x<${hi}`)}일 때, ${M(expr)}을 간단히 하시오.`,
      ...ans,
      solution: `${ends.join(", ")}이므로\n${M(`${expr}=${terms.map((t, i) => `${i === 0 ? "" : signs[i]! < 0 ? "-" : "+"}${t.s > 0 ? (t.c === 0 && t.k > 0 ? shown(t) : `(${shown(t)})`) : `\\{-(${shown(t)})\\}`}`).join("")}=${right}`)}이다.`,
      facts: {
        lo,
        hi,
        ...Object.fromEntries(
          terms.flatMap((t, i) => [
            [`k${i}`, t.k],
            [`c${i}`, t.c],
            [`g${i}`, signs[i]!],
          ]),
        ),
      },
    };
  });
}

function rootGap(rng: Rng): Body {
  return attempt(400, () => {
    const n = pick(rng, SQUAREFREE);
    const f = Math.floor(Math.sqrt(n));
    const up = f + intBetween(rng, 1, 3);
    const down = f - intBetween(rng, 0, 2);
    if (down < 1) return null;
    const g = pick(rng, [1, -1]);
    const extra = pick(rng, [0, 1, -1]);
    const m = pick(
      rng,
      SQUAREFREE.filter((v) => v < 12),
    );
    const [first, second] = coin(rng) ? [up, down] : [down, up];
    const flip = coin(rng);
    const inner = (v: number) => (flip ? `(${v}-${rt(n)})` : `(${rt(n)}-${v})`);
    const s1 = first === up ? -1 : 1; // √n - v 의 부호
    const s2 = -s1;
    const value = (a: number, b: number) => {
      // a·(√n-first) + g·b·(√n-second) + extra·m
      const c = a + g * b;
      const k = -a * first - g * b * second + extra * m;
      const parts: [number, string][] = [
        [k, ""],
        [c, rt(n)],
      ];
      return linear(k < 0 && c > 0 ? parts.reverse() : parts);
    };
    const right = value(s1, s2);
    const ans = withWrongs(right, [
      value(-s1, s2),
      value(s1, -s2),
      value(-s1, -s2),
      linear([
        [up + down + extra * m, ""],
        [2, rt(n)],
      ]),
      linear([[up - down - extra * m, ""]]),
      linear([[up + down, ""]]),
    ]);
    if (!ans || right === "0") return null;
    const tail = extra === 0 ? "" : `${extra > 0 ? "+" : "-"}(-${rt(m)})^2`;
    const expr = `${rt(`${inner(first)}^2`)}${g > 0 ? "+" : "-"}${rt(`${inner(second)}^2`)}${tail}`;
    const plain = (v: number) =>
      v === up ? `(${v}-${rt(n)})` : `(${rt(n)}-${v})`;
    return {
      content: `${M(expr)}의 값을 구하시오.`,
      ...ans,
      solution: `${M(`${down}<${rt(n)}<${up}`)}이므로 ${M(`${rt(n)}-${down}>0`)}, ${M(`${rt(n)}-${up}<0`)}이다.\n${M(`${expr}=${plain(first)}${g > 0 ? "+" : "-"}${plain(second)}${extra === 0 ? "" : signed(extra * m)}=${right}`)}이다.`,
      facts: { n, first, second, g, tail: extra * m },
    };
  });
}

function signRoots(rng: Rng): Body {
  return attempt(400, () => {
    const mode = pick(rng, [0, 1, 2]);
    // 0: a>0>b, 1: a<0<b, 2: 둘 다 음수
    const [sa, sb] = [
      [1, -1],
      [-1, 1],
      [-1, -1],
    ][mode]! as [number, number];
    const given = ["$ab<0$, $a-b>0$", "$ab<0$, $a-b<0$", "$ab>0$, $a+b<0$"][
      mode
    ]!;
    const [ka, kb] = [pick(rng, [1, 2, 3, 4]), pick(rng, [1, 2, 3, 4])];
    const [ga, gb, gc] = [1, pick(rng, [1, -1]), pick(rng, [1, -1])];
    const neg = [coin(rng), coin(rng)];
    const third = mode === 2 ? "(a+b)^2" : coin(rng) ? "(a-b)^2" : "(b-a)^2";
    const [ca, cb] = mode === 0 ? [1, -1] : mode === 1 ? [-1, 1] : [-1, -1];
    const value = (x: number, y: number, z: number) =>
      linear([
        [ga * x * sa * ka + gc * z * ca, "a"],
        [gb * y * sb * kb + gc * z * cb, "b"],
      ]);
    const one = (k: number, v: string, n: boolean) =>
      `(${n ? "-" : ""}${k === 1 ? "" : k}${v})^2`;
    const show = (k: number, v: string, n: boolean) =>
      rt(k === 1 && !n ? `${v}^2` : one(k, v, n));
    const pm = (g: number) => (g > 0 ? "+" : "-");
    const expr = `${show(ka, "a", neg[0]!)}${pm(gb)}${show(kb, "b", neg[1]!)}${pm(gc)}${rt(third)}`;
    const right = value(1, 1, 1);
    const ans = withWrongs(right, [
      value(-1, 1, 1),
      value(1, -1, 1),
      value(1, 1, -1),
      value(-1, -1, 1),
      value(-1, 1, -1),
      value(1, -1, -1),
    ]);
    if (!ans || right === "0") return null;
    const t = (s: number, k: number, v: string) => linear([[s * k, v]]);
    const wrap = (s: string) => (s.startsWith("-") ? `(${s})` : s);
    const big = linear([
      [ca, "a"],
      [cb, "b"],
    ]);
    const signText = `${M(`a${sa > 0 ? ">" : "<"}0`)}, ${M(`b${sb > 0 ? ">" : "<"}0`)}`;
    return {
      content: `${given}일 때, ${M(expr)}을 간단히 하시오.`,
      ...ans,
      solution: `${given}이므로 ${signText}이다.\n${M(`${expr}=${t(sa, ka, "a")}${pm(gb)}${wrap(t(sb, kb, "b"))}${pm(gc)}(${big})=${right}`)}이다.`,
      facts: { mode, ka, kb, gb, gc },
    };
  });
}

// ── 실수 ─────────────────────────────────────────────────────────────

const DENSE: readonly Maker[] = [
  (rng, ok) => {
    const n = pick(rng, [2, 5, 6, 10, 11, 13]);
    const [a, b] = [M(rt(n)), M(rt(n + 1))];
    return {
      t: `${a}${waGwa(n)} ${b} 사이에는 ${ok ? "무수히 많은 유리수가 있다." : "유리수가 없다."}`,
      ok,
      why: "서로 다른 두 실수 사이에는 무수히 많은 유리수가 있다.",
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 2, 6);
    return {
      t: `${M(`\\dfrac{1}{${n + 1}}`)}과 ${M(`\\dfrac{1}{${n}}`)} 사이에는 ${ok ? "무수히 많은 무리수가 있다." : "무리수가 없다."}`,
      ok,
      why: "서로 다른 두 유리수 사이에는 무수히 많은 무리수가 있다.",
    };
  },
  topic(
    [
      [
        "수직선은 실수에 대응하는 점들로 완전히 메울 수 있다.",
        "실수에 대응하는 점들로 수직선을 완전히 메울 수 있다.",
      ],
    ],
    [
      [
        "수직선은 유리수에 대응하는 점들로 완전히 메울 수 있다.",
        "무리수에 대응하는 점이 빠지므로 유리수만으로는 수직선을 메울 수 없다.",
      ],
      [
        "수직선은 무리수에 대응하는 점들로 완전히 메울 수 있다.",
        "유리수에 대응하는 점이 빠지므로 무리수만으로는 수직선을 메울 수 없다.",
      ],
    ],
  ),
  topic(
    [
      [
        "모든 무리수는 각각 수직선 위의 한 점에 대응한다.",
        "모든 실수는 각각 수직선 위의 한 점에 대응한다.",
      ],
    ],
    [
      [
        "무리수에 대응하는 점은 수직선 위에 나타낼 수 없다.",
        "모든 실수는 각각 수직선 위의 한 점에 대응한다.",
      ],
    ],
  ),
  (rng, ok) => {
    const [a, b] = attempt(60, () => {
      const v = pickDistinct(rng, SQUAREFREE, 2).sort((x, y) => x - y) as [
        number,
        number,
      ];
      return Math.floor(Math.sqrt(v[1])) - Math.floor(Math.sqrt(v[0])) >= 1
        ? v
        : null;
    });
    const [lo, hi] = [Math.floor(Math.sqrt(a)) + 1, Math.floor(Math.sqrt(b))];
    const k = hi - lo + 1;
    return {
      t: `${M(rt(a))}보다 크고 ${M(rt(b))}보다 작은 정수는 ${M(ok ? k : k + 1)}개이다.`,
      ok,
      why: `${M(rt(a))}보다 크고 ${M(rt(b))}보다 작은 정수는 ${Array.from({ length: k }, (_, i) => M(lo + i)).join(", ")}의 ${M(k)}개이다.`,
    };
  },
  (rng, ok) => {
    const n = intBetween(rng, 1, 9);
    return {
      t: `${M(n)}보다 크고 ${M(n + 1)}보다 작은 ${ok ? "정수는 없다." : "무리수는 $1$개뿐이다."}`,
      ok,
      why: ok
        ? "이웃한 두 정수 사이에는 정수가 없다."
        : "서로 다른 두 정수 사이에는 무수히 많은 무리수가 있다.",
    };
  },
];
const REAL: readonly Maker[] = [
  topic(
    [
      [
        "순환소수는 모두 유리수이다.",
        "순환소수는 분수로 나타낼 수 있으므로 유리수이다.",
      ],
    ],
    [["무한소수는 모두 무리수이다.", "무한소수 중에서 순환소수는 유리수이다."]],
  ),
  topic(
    [
      [
        "$0$이 아닌 유리수와 무리수의 곱은 항상 무리수이다.",
        "곱이 유리수라면 무리수가 두 유리수의 몫이 되어 맞지 않는다.",
      ],
    ],
    [
      [
        "두 무리수의 곱은 항상 무리수이다.",
        "$\\sqrt{2}\\times\\sqrt{2}=2$는 유리수이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "유리수와 무리수의 합은 항상 무리수이다.",
        "합이 유리수라면 무리수가 두 유리수의 차가 되어 맞지 않는다.",
      ],
    ],
    [
      [
        "두 무리수의 합은 항상 무리수이다.",
        "$\\sqrt{2}+(-\\sqrt{2})=0$은 유리수이다.",
      ],
    ],
  ),
  (rng, ok) => {
    const n = intBetween(rng, 2, 9);
    const v = (n * n) / 100;
    return {
      t: `${M(rt(v))}${eunNeun(n * n)} ${ok ? "유리수" : "무리수"}이다.`,
      ok,
      why: `${M(`${rt(v)}=${n / 10}`)}이므로 유리수이다.`,
    };
  },
  topic(
    [
      [
        "유리수이면서 무리수인 수는 없다.",
        "실수는 유리수와 무리수로 나누어지고 둘에 함께 속하는 수는 없다.",
      ],
    ],
    [
      [
        "실수 중에는 유리수도 아니고 무리수도 아닌 수가 있다.",
        "유리수가 아닌 실수는 모두 무리수이다.",
      ],
    ],
  ),
  topic(
    [],
    [
      [
        "근호를 써서 나타낸 수는 모두 무리수이다.",
        "$\\sqrt{4}=2$는 유리수이다.",
      ],
    ],
  ),
];

const inequality: Maker = (rng, ok) => {
  const n = () => pick(rng, SQUAREFREE);
  const [a, b, c, d] = [n(), n(), intBetween(rng, 1, 5), intBetween(rng, 1, 7)];
  type N = [string, number];
  const [x, y]: [N, N] = pick(rng, [
    () => [
      [rt(a), Math.sqrt(a)],
      [String(d), d],
    ],
    () => [
      [`-${rt(a)}`, -Math.sqrt(a)],
      [String(-d), -d],
    ],
    () => [
      [`${c}+${rt(a)}`, c + Math.sqrt(a)],
      [`${c}+${rt(b)}`, c + Math.sqrt(b)],
    ],
    () => [
      [`${rt(a)}-${c}`, Math.sqrt(a) - c],
      [String(d), d],
    ],
    () => [
      [`${d}-${rt(a)}`, d - Math.sqrt(a)],
      [String(c), c],
    ],
    () => [
      [`${c}+${rt(a)}`, c + Math.sqrt(a)],
      [`${d}+${rt(a)}`, d + Math.sqrt(a)],
    ],
    () => [
      [rt(`\\dfrac{1}{${a}}`), 1 / Math.sqrt(a)],
      [`\\dfrac{1}{${d + 1}}`, 1 / (d + 1)],
    ],
    () => [
      [`${rt(a)}+${rt(b)}`, Math.sqrt(a) + Math.sqrt(b)],
      [`${rt(a)}+${c}`, Math.sqrt(a) + c],
    ],
  ] as (() => [N, N])[])();
  const gap = Math.abs(x[1] - y[1]);
  if (gap < 1e-6 || gap > 2) return null; // 한눈에 갈리는 쌍은 뺀다
  const [l, r] = coin(rng) ? [x, y] : [y, x];
  const right = l[1] < r[1] ? "<" : ">";
  return {
    t: M(`${l[0]}${ok ? right : right === "<" ? ">" : "<"}${r[0]}`),
    ok,
    why: M(`${l[0]}${right}${r[0]}`),
  };
};

// ── 근호 계산 ────────────────────────────────────────────────────────

const RADICALS: readonly Maker[] = (
  [
    (r) => {
      const [a, b] = pickDistinct(r, [2, 3, 5, 7], 2) as [number, number];
      return [`${rt(a)}\\times${rt(b)}`, rt(a * b), rt(a + b)];
    },
    (r) => {
      const [a, k] = [pick(r, [2, 3, 5, 6, 7]), pick(r, [2, 3, 5])];
      return [`${rt(a * k)}\\div${rt(a)}`, rt(k), rt(a * k - a)];
    },
    (r) => {
      const [n, a, b] = [
        pick(r, [2, 3, 5, 6]),
        intBetween(r, 2, 4),
        intBetween(r, 2, 4),
      ];
      return [
        `${rt(n * a * a)}+${rt(n * b * b)}`,
        `${a + b}${rt(n)}`,
        rt(n * a * a + n * b * b),
      ];
    },
    (r) => {
      const [n, a, b] = [
        pick(r, [2, 3, 5, 6]),
        intBetween(r, 4, 6),
        intBetween(r, 2, 3),
      ];
      return [
        `${rt(n * a * a)}-${rt(n * b * b)}`,
        linear([[a - b, rt(n)]]),
        rt(n * a * a - n * b * b),
      ];
    },
    (r) => {
      const [n, k] = [pick(r, [2, 3, 5, 6, 7]), intBetween(r, 2, 5)];
      return [
        `\\dfrac{${k * n}}{${rt(n)}}`,
        `${k}${rt(n)}`,
        `${k * n}${rt(n)}`,
      ];
    },
    (r) => {
      const [a, b, c] = pickDistinct(r, [2, 3, 5, 7], 3) as [
        number,
        number,
        number,
      ];
      return [
        `${rt(a)}(${rt(b)}+${rt(c)})`,
        `${rt(a * b)}+${rt(a * c)}`,
        `${rt(a * b)}+${rt(c)}`,
      ];
    },
    (r) => {
      const [n, k] = [pick(r, [2, 3, 5]), intBetween(r, 2, 6)];
      return [rt(n * k * k), `${k}${rt(n)}`, `${k * k}${rt(n)}`];
    },
    (r) => {
      const [n, a, b] = [
        pick(r, [2, 3, 5]),
        intBetween(r, 2, 6),
        intBetween(r, 2, 6),
      ];
      return [
        `${a}${rt(n)}\\times ${b}${rt(n)}`,
        String(a * b * n),
        `${a * b}${rt(n)}`,
      ];
    },
  ] as ((r: Rng) => [string, string, string])[]
).map((f) => (rng, ok) => {
  const [l, right, wrong] = f(rng);
  if (right === wrong) return null;
  return { t: M(`${l}=${ok ? right : wrong}`), ok, why: M(`${l}=${right}`) };
});

// ── 특수각의 삼각비 ──────────────────────────────────────────────────

/** $a+b\sqrt2+c\sqrt3+d\sqrt6$ — 계수는 유리수다. */
type Surd = Record<1 | 2 | 3 | 6, { n: number; d: number }>;
const KEYS = [1, 2, 3, 6] as const;
const zero = (): Surd => ({ 1: q(0), 2: q(0), 3: q(0), 6: q(0) });
const mono = (k: 1 | 2 | 3 | 6, n: number, d = 1): Surd => ({
  ...zero(),
  [k]: q(n, d),
});
const plus = (x: Surd, y: Surd, s = 1): Surd =>
  Object.fromEntries(
    KEYS.map((k) => [
      k,
      q(x[k].n * y[k].d + s * y[k].n * x[k].d, x[k].d * y[k].d),
    ]),
  ) as Surd;
function times(x: Surd, y: Surd): Surd {
  let out = zero();
  for (const i of KEYS)
    for (const j of KEYS) {
      if (x[i].n === 0 || y[j].n === 0) continue;
      const g =
        i === 1 ? 1 : j === 1 ? 1 : i === j ? i : i === 6 ? j : j === 6 ? i : 1;
      out = plus(
        out,
        mono(((i * j) / (g * g)) as 1, x[i].n * y[j].n * g, x[i].d * y[j].d),
      );
    }
  return out;
}
/** 항이 하나인 수의 역수. */
function inverse(x: Surd): Surd {
  const k = KEYS.find((v) => x[v].n !== 0)!;
  return mono(k, x[k].d, x[k].n * k);
}
const value = (x: Surd) =>
  KEYS.reduce((v, k) => v + (x[k].n / x[k].d) * Math.sqrt(k), 0);
function surdTex(x: Surd): string {
  let out = "";
  // 양수인 항을 앞에 쓴다 — `-1/2+√3/3` 보다 `√3/3-1/2`
  const order = [...KEYS].sort(
    (i, j) => Number(x[i].n < 0) - Number(x[j].n < 0),
  );
  for (const k of order) {
    const { n, d } = x[k];
    if (n === 0) continue;
    const a = Math.abs(n);
    const top = k === 1 ? String(a) : `${a === 1 ? "" : a}${rt(k)}`;
    out += `${n < 0 ? "-" : out ? "+" : ""}${d === 1 ? top : `\\dfrac{${top}}{${d}}`}`;
  }
  return out || "0";
}
type Fn = "sin" | "cos" | "tan";
const TRIG: Record<Fn, Partial<Record<number, Surd>>> = {
  sin: {
    0: zero(),
    30: mono(1, 1, 2),
    45: mono(2, 1, 2),
    60: mono(3, 1, 2),
    90: mono(1, 1),
  },
  cos: {
    0: mono(1, 1),
    30: mono(3, 1, 2),
    45: mono(2, 1, 2),
    60: mono(1, 1, 2),
    90: zero(),
  },
  tan: { 0: zero(), 30: mono(3, 1, 3), 45: mono(1, 1), 60: mono(3, 1) },
};
type Term = { f: Fn; a: number };
const term = (rng: Rng): Term => {
  const f = pick(rng, ["sin", "cos", "tan"] as const);
  return {
    f,
    a: pick(rng, f === "tan" ? [0, 30, 45, 60] : [0, 30, 45, 60, 90]),
  };
};
const T = (t: Term) => `\\${t.f} ${t.a}^\\circ`;
const val = (t: Term) => TRIG[t.f][t.a]!;
/** 사인과 코사인을 바꾸어 읽은 잘못 — 탄젠트는 $30^\circ$와 $60^\circ$를 바꾼다. */
const slip = (t: Term): Term =>
  t.f === "tan"
    ? { f: "tan", a: t.a === 30 ? 60 : t.a === 60 ? 30 : t.a === 45 ? 0 : 45 }
    : { f: t.f === "sin" ? "cos" : "sin", a: t.a };
type TrigCalc = { tex: string; v: Surd; bad: Surd };
const nonzero = (t: Term) => value(val(t)) !== 0;
const TRIG_FORMS: readonly ((rng: Rng) => TrigCalc | null)[] = [
  (r) => {
    const [a, b] = [term(r), term(r)];
    return {
      tex: `${T(a)}+${T(b)}`,
      v: plus(val(a), val(b)),
      bad: plus(val(slip(a)), val(b)),
    };
  },
  (r) => {
    const [a, b] = [term(r), term(r)];
    return {
      tex: `${T(a)}-${T(b)}`,
      v: plus(val(a), val(b), -1),
      bad: plus(val(a), val(slip(b)), -1),
    };
  },
  (r) => {
    const [a, b, c, d] = [term(r), term(r), term(r), term(r)];
    const s = pick(r, [1, -1]);
    const same = (x: Term, y: Term) =>
      Math.abs(value(val(x)) - value(val(y))) < 1e-9;
    if (
      [a, b, c, d].some((t) => !nonzero(t)) ||
      (same(a, c) && same(b, d)) ||
      (same(a, d) && same(b, c))
    )
      return null;
    const calc = (x: Term) =>
      plus(times(val(x), val(b)), times(val(c), val(d)), s);
    return {
      tex: `${T(a)}\\times${T(b)}${s > 0 ? "+" : "-"}${T(c)}\\times${T(d)}`,
      v: calc(a),
      bad: calc(slip(a)),
    };
  },
  (r) => {
    const [a, b, k] = [term(r), term(r), intBetween(r, 2, 4)];
    if (!nonzero(b) || !nonzero(a) || value(val(b)) === 1 || T(a) === T(b))
      return null;
    const w = times(mono(1, k), times(val(a), inverse(val(b))));
    return {
      tex: `${k}${T(a)}\\div${T(b)}`,
      v: w,
      bad: times(mono(1, k), times(val(a), val(b))),
    };
  },
  (r) => {
    const f = pick(r, ["sin", "cos"] as const);
    const x = { f, a: pick(r, [30, 45, 60]) } as Term;
    const one = mono(1, 1);
    return {
      tex: `(1+${T(x)})(1-${T(x)})`,
      v: plus(one, times(val(x), val(x)), -1),
      bad: plus(one, val(x), -1),
    };
  },
  (r) => {
    const [a, b] = [term(r), term(r)];
    return {
      tex: `${T(a)}\\times${T(b)}`,
      v: times(val(a), val(b)),
      bad: times(val(slip(a)), val(b)),
    };
  },
];
function trigCalc(rng: Rng, f: (rng: Rng) => TrigCalc | null): TrigCalc | null {
  const c = f(rng);
  if (!c) return null;
  if (KEYS.some((k) => c.v[k].d > 12)) return null;
  const bad = [c.bad, plus(zero(), c.v, -1), plus(c.v, mono(1, 1))].find(
    (w) => Math.abs(value(w) - value(c.v)) > 1e-9,
  )!;
  return { ...c, bad };
}
const trigMakers: readonly Maker[] = TRIG_FORMS.map((f) => (rng, ok) => {
  const c = trigCalc(rng, f);
  return (
    c && {
      t: M(`${c.tex}=${surdTex(ok ? c.v : c.bad)}`),
      ok,
      why: M(`${c.tex}=${surdTex(c.v)}`),
    }
  );
});

// ── 이차식 · 이차방정식 ──────────────────────────────────────────────

const quadraticOrNot: Maker = (rng, ok) => {
  const [a, b, c, k] = [
    intBetween(rng, 2, 6),
    intNonzero(rng, -7, 7),
    intNonzero(rng, -9, 9),
    intBetween(rng, 1, 5),
  ];
  const eq = "이차방정식이다.";
  const not = "이차방정식이 아니다.";
  const [t, why]: [string, string] = ok
    ? pick(rng, [
        () => [
          `${poly(a, b, 0)}=${c}`,
          `${M(`${poly(a, b, -c)}=0`)}이므로 ${eq}`,
        ],
        () => [
          `(x+${k})(x-${k + 1})=${linear([[b, "x"]])}`,
          `${M(`${poly(1, -1 - b, -k * (k + 1))}=0`)}이므로 ${eq}`,
        ],
        () => [
          `${linear([
            [b, "x"],
            [c, ""],
          ])}=${a}x^{2}`,
          `${M(`${poly(-a, b, c)}=0`)}이므로 ${eq}`,
        ],
        () => [
          `${a}x^{2}=(x+${k})^{2}`,
          `${M(`${poly(a - 1, -2 * k, -k * k)}=0`)}이므로 ${eq}`,
        ],
      ] as (() => [string, string])[])()
    : pick(rng, [
        () => [`${poly(a, b, c)}`, `등식이 아니므로 ${not}`],
        () => [
          `${poly(a, b, 0)}=${a}(x^{2}${signed(c)})`,
          `정리하면 ${M(
            `${linear([
              [b, "x"],
              [-a * c, ""],
            ])}=0`,
          )}이므로 ${not}`,
        ],
        () => [`x^{2}(x+${k})=${c}`, `${M("x^{3}")}의 항이 있으므로 ${not}`],
        () => [
          `(x+${k})(x-${k})=x^{2}${signed(b)}x`.replace(/([+-])1x$/, "$1x"),
          `정리하면 ${M(
            `${linear([
              [-b, "x"],
              [-k * k, ""],
            ])}=0`,
          )}이므로 ${not}`,
        ],
        () => [`${a}x${signed(c)}=${k}`, `가장 큰 차수가 $1$이므로 ${not}`],
        () => [
          `\\dfrac{${a}}{x^{2}}=${k}`,
          `분모에 ${M("x")}가 있으므로 ${not}`,
        ],
      ] as (() => [string, string])[])();
  return { t: M(t), ok, why };
};

const rootCheck: Maker = (rng, ok) => {
  const [r, s] = [intNonzero(rng, -5, 5), intBetween(rng, -5, 5)];
  const a = pick(rng, [1, 1, 1, 2, 3]);
  const at = ok ? r : -r;
  const f = (x: number) => a * (x - r) * (x - s);
  if (!ok && f(at) === 0) return null;
  const [B, C] = [-a * (r + s), a * r * s];
  const form = intBetween(rng, 0, 2);
  const eq =
    form === 1 && s !== 0 && a === 1
      ? `(x${signed(-r)})(x${signed(-s)})=0`
      : form === 2 && C !== 0 && B !== 0
        ? `${poly(a, 0, 0)}=${linear([
            [-B, "x"],
            [-C, ""],
          ])}`
        : `${poly(a, B, C)}=0`;
  const sides = (x: number) =>
    form === 2 && C !== 0 && B !== 0 && eq.indexOf("(") < 0
      ? [a * x * x, -B * x - C]
      : [f(x), 0];
  const [u, v] = sides(at);
  return {
    t: M(`${eq}\\quad[${at}]`),
    ok,
    why: `${M(`x=${at}`)}${eulReul(at)} 대입하면 (좌변)$=${u}$, (우변)$=${v}$이므로 ${ok ? "해이다." : "해가 아니다."}`,
  };
};

const FACTORS: readonly Maker[] = (
  [
    (r) => {
      const [m, n] = [intNonzero(r, -7, 7), intNonzero(r, -7, 7)];
      if (m === n || m === -n) return null;
      const f = (a: number, b: number) =>
        `(x${signed(Math.max(a, b))})(x${signed(Math.min(a, b))})`;
      return [poly(1, m + n, m * n), f(m, n), f(-m, -n)];
    },
    (r) => {
      const [a, b] = [pick(r, [1, 2, 3, 4, 5]), pick(r, [1, 3, 5, 7])];
      if (a === b) return null;
      const x = a === 1 ? "x" : `${a}x`;
      return [
        `${a === 1 ? "" : a * a}x^{2}-${b * b}`,
        `(${x}+${b})(${x}-${b})`,
        `(${x}-${b})^{2}`,
      ];
    },
    (r) => {
      const [k, s] = [intBetween(r, 2, 8), pick(r, [1, -1])];
      return [
        poly(1, 2 * s * k, k * k),
        `(x${signed(s * k)})^{2}`,
        `(x${signed(s * k * k)})^{2}`,
      ];
    },
    (r) => {
      const [a, b] = pickDistinct(r, [2, 3, 5, 7], 2) as [number, number];
      return [`${a * b}x^{2}y-${a}xy`, `${a}xy(${b}x-1)`, `${a}xy(${b}x-y)`];
    },
    (r) => {
      const [a, m, n] = [
        pick(r, [2, 3, 5]),
        intNonzero(r, -5, 5),
        intNonzero(r, -5, 5),
      ];
      if (m === n || n % a === 0 || m === -n) return null;
      // (x+m)(ax+n)
      return [
        poly(a, a * m + n, m * n),
        `(x${signed(m)})(${a}x${signed(n)})`,
        `(x${signed(-m)})(${a}x${signed(-n)})`,
      ];
    },
    (r) => {
      const [a, b] = pick(r, [
        ["a", "b"],
        ["m", "n"],
      ] as const);
      return [`${a}(x+y)+${b}(x+y)`, `(${a}+${b})(x+y)`, `${a}${b}(x+y)`];
    },
    (r) => {
      const [k, m] = [pick(r, [2, 3, 5]), intBetween(r, 2, 5)];
      return [
        `${k}x^{2}-${k * m * m}`,
        `${k}(x+${m})(x-${m})`,
        `${k}(x-${m})^{2}`,
      ];
    },
  ] as ((r: Rng) => [string, string, string] | null)[]
).map((f) => (rng, ok) => {
  const v = f(rng);
  return (
    v && { t: M(`${v[0]}=${ok ? v[1] : v[2]}`), ok, why: M(`${v[0]}=${v[1]}`) }
  );
});

// ── 이차함수 ─────────────────────────────────────────────────────────

type Coef = { n: number; d: number };
const cv = (c: Coef) => c.n / c.d;
const sq = (c: Coef) => {
  const a = Math.abs(c.n);
  return `y=${c.n < 0 ? "-" : ""}${c.d > 1 ? `\\dfrac{${a}}{${c.d}}` : a === 1 ? "" : a}x^{2}`;
};
function manyParabolas(rng: Rng): Body {
  const J = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ"];
  const list = attempt(200, () => {
    const abs = pickDistinct(
      rng,
      [
        q(1, 4),
        q(1, 3),
        q(1, 2),
        q(2, 3),
        q(1),
        q(3, 2),
        q(2),
        q(3),
        q(4),
        q(5),
      ],
      4,
    );
    const s = () => (coin(rng) ? 1 : -1);
    const base = abs.map((c) => ({ n: c.n * s(), d: c.d }));
    const twin = { n: -base[0]!.n, d: base[0]!.d };
    const all = shuffle(rng, [...base, twin]);
    const down = all.filter((c) => c.n < 0).length;
    const w = all.map((c) => Math.abs(cv(c)));
    // 폭이 가장 넓은 · 좁은 것은 하나여야 한다
    const uniq = (v: number) => w.filter((x) => x === v).length === 1;
    return (down === 2 || down === 3) &&
      uniq(Math.max(...w)) &&
      uniq(Math.min(...w))
      ? all
      : null;
  });
  const w = list.map((c) => Math.abs(cv(c)));
  const narrow = J[w.indexOf(Math.max(...w))]!;
  const wide = J[w.indexOf(Math.min(...w))]!;
  const down = list.filter((c) => c.n < 0).length;
  const downs = J.filter((_, i) => list[i]!.n < 0).join(", ");
  const ups = J.filter((_, i) => list[i]!.n > 0).join(", ");
  const pair = [0, 1, 2, 3, 4].flatMap((i) =>
    [0, 1, 2, 3, 4]
      .filter((j) => j > i && cv(list[i]!) === -cv(list[j]!))
      .map((j) => `${J[i]}, ${J[j]}`),
  )[0]!;
  const want = coin(rng);
  return oneOf(
    rng,
    `다음 <보기>의 이차함수의 그래프에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.\n<보기>\n${list.map((c, i) => `${J[i]}. ${M(sq(c))}`).join("\n")}`,
    [
      topic(
        [["꼭짓점의 좌표는 모두 같다.", "꼭짓점은 모두 원점이다."]],
        [["꼭짓점의 좌표는 모두 다르다.", "꼭짓점은 모두 원점이다."]],
      ),
      topic(
        [
          [
            "모든 그래프는 $y$축을 축으로 한다.",
            "$y=ax^{2}$의 그래프의 축은 모두 $y$축이다.",
          ],
        ],
        [
          [
            "모든 그래프는 $x$축을 축으로 한다.",
            "$y=ax^{2}$의 그래프의 축은 모두 $y$축이다.",
          ],
        ],
      ),
      (_r, ok) => ({
        t: `위로 볼록한 그래프는 ${M(ok ? down : 5 - down)}개이다.`,
        ok,
        why: `$x^{2}$의 계수가 음수인 것은 ${downs}의 ${M(down)}개이다.`,
      }),
      (_r, ok) => ({
        t: `그래프의 폭이 가장 좁은 것은 ${ok ? narrow : wide}이다.`,
        ok,
        why: `$x^{2}$의 계수의 절댓값이 가장 큰 것은 ${narrow}이다.`,
      }),
      (_r, ok) => ({
        t: `그래프의 폭이 가장 넓은 것은 ${ok ? wide : narrow}이다.`,
        ok,
        why: `$x^{2}$의 계수의 절댓값이 가장 작은 것은 ${wide}이다.`,
      }),
      (_r, ok) => {
        const other = [narrow, wide].sort().join(", ");
        return {
          t: `${ok ? pair : other}의 그래프는 $x$축에 대하여 서로 대칭이다.`,
          ok,
          why: `$x^{2}$의 계수의 절댓값이 같고 부호가 반대인 것은 ${pair}이다.`,
        };
      },
      (_r, ok) => ({
        t: `$x>0$일 때, $x$의 값이 증가하면 $y$의 값도 증가하는 것은 ${ok ? ups : downs}이다.`,
        ok,
        why: `$x^{2}$의 계수가 양수인 것을 찾으면 ${ups}이다.`,
      }),
    ],
    want,
    Object.fromEntries(
      list.flatMap((c, i) => [
        [`n${i}`, c.n],
        [`d${i}`, c.d],
      ]),
    ),
  );
}

function vertexTalk(rng: Rng): Body {
  const a = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const [h, k] = [intNonzero(rng, -4, 4), intNonzero(rng, -7, 7)];
  const [b, c] = [-2 * a * h, a * h * h + k];
  const std = (A: number, H: number, K: number) =>
    `y=${A === 1 ? "" : A === -1 ? "-" : A}(x${signed(-H)})^{2}${K === 0 ? "" : signed(K)}`;
  return box(
    rng,
    `이차함수 ${M(`y=${poly(a, b, c)}`)}의 그래프에 대한 설명으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?`,
    [
      (_r, ok) => ({
        t: `꼭짓점의 좌표는 ${M(`(${ok ? h : -h}, ${k})`)}이다.`,
        ok,
        why: `${M(std(a, h, k))}이므로 꼭짓점의 좌표는 ${M(`(${h}, ${k})`)}이다.`,
      }),
      (_r, ok) => ({
        t: `축의 방정식은 ${M(`x=${ok ? h : -h}`)}이다.`,
        ok,
        why: `${M(std(a, h, k))}이므로 축의 방정식은 ${M(`x=${h}`)}이다.`,
      }),
      (_r, ok) => ({
        t: `${a > 0 === ok ? "아래로" : "위로"} 볼록한 포물선이다.`,
        ok,
        why: `$x^{2}$의 계수가 ${a > 0 ? "양수이므로 아래로" : "음수이므로 위로"} 볼록하다.`,
      }),
      (r, ok) => {
        const left = coin(r);
        const rising = a > 0 !== left;
        const range = `$x${left ? "<" : ">"}${h}$일 때, `;
        const say = (v: boolean) =>
          `$x$의 값이 증가하면 $y$의 값은 ${v ? "증가" : "감소"}한다.`;
        return {
          t: range + say(ok === rising),
          ok,
          why: `축이 $x=${h}$이고 ${a > 0 ? "아래로" : "위로"} 볼록하므로 ${range}${say(rising)}`,
        };
      },
      (_r, ok) => ({
        t: `${M(std(-a, h, ok ? -k : k))}의 그래프와 $x$축에 대하여 서로 대칭이다.`,
        ok,
        why: `$x$축에 대칭인 그래프의 식은 $y$의 부호를 바꾼 ${M(std(-a, h, -k))}이다.`,
      }),
      (_r, ok) =>
        c === 0
          ? null
          : {
              t: `$y$축과 만나는 점의 좌표는 ${M(`(0, ${ok ? c : k === c ? -c : k})`)}이다.`,
              ok,
              why: `$x=0$일 때 $y=${c}$이므로 $y$축과 만나는 점의 좌표는 ${M(`(0, ${c})`)}이다.`,
            },
      (_r, ok) => ({
        t: `${M(`y=${poly(a, 0, 0)}`)}의 그래프를 $x$축의 방향으로 ${M(ok ? h : -h)}만큼, $y$축의 방향으로 ${M(k)}만큼 평행이동한 것이다.`,
        ok,
        why: `${M(std(a, h, k))}이므로 $x$축의 방향으로 ${M(h)}만큼, $y$축의 방향으로 ${M(k)}만큼 평행이동한 것이다.`,
      }),
    ],
    pick(rng, [4, 5] as const),
    { a, h, k },
  );
}

const X = "x\\,\\mathrm{cm}";
const cm = (v: string | number) => `${v}\\,\\mathrm{cm}`;
const SITUATIONS: readonly Maker[] = (
  [
    [
      true,
      () => [
        `한 변의 길이가 ${M(X)}인 정사각형의 넓이 $y\\,\\mathrm{cm}^2$`,
        "y=x^{2}",
      ],
    ],
    [
      true,
      (r) => {
        const k = intBetween(r, 1, 6);
        return [
          `반지름의 길이가 ${M(cm(`(x+${k})`))}인 원의 넓이 $y\\,\\mathrm{cm}^2$`,
          `y=\\pi(x+${k})^{2}`,
        ];
      },
    ],
    [
      true,
      () => [
        `반지름의 길이가 ${M(X)}인 구의 겉넓이 $y\\,\\mathrm{cm}^2$`,
        "y=4\\pi x^{2}",
      ],
    ],
    [
      true,
      (r) => {
        const k = intBetween(r, 1, 8);
        return [
          `밑변의 길이가 ${M(cm("2x"))}, 높이가 ${M(cm(`(x+${k})`))}인 삼각형의 넓이 $y\\,\\mathrm{cm}^2$`,
          `y=x^{2}+${k === 1 ? "" : k}x`,
        ];
      },
    ],
    [
      true,
      () => [
        "꼭짓점이 $x$개인 다각형의 대각선의 개수 $y$",
        "y=\\dfrac{x(x-3)}{2}",
      ],
    ],
    [
      true,
      (r) => {
        const h = intBetween(r, 3, 12);
        return [
          `밑면의 반지름의 길이가 ${M(X)}이고 높이가 ${M(cm(h))}인 원기둥의 부피 $y\\,\\mathrm{cm}^3$`,
          `y=${h}\\pi x^{2}`,
        ];
      },
    ],
    [
      true,
      (r) => {
        const k = intBetween(r, 5, 15);
        return [
          `둘레의 길이가 ${M(cm(2 * k))}이고 가로의 길이가 ${M(X)}인 직사각형의 넓이 $y\\,\\mathrm{cm}^2$`,
          `y=-x^{2}+${k}x`,
        ];
      },
    ],
    [
      false,
      () => [
        `한 모서리의 길이가 ${M(X)}인 정육면체의 부피 $y\\,\\mathrm{cm}^3$`,
        "y=x^{3}",
      ],
    ],
    [
      false,
      (r) => {
        const v = pick(r, [3, 4, 5, 60, 70, 80]);
        return [
          `시속 ${M(`${v}\\,\\mathrm{km}`)}로 $x$시간 동안 간 거리 $y\\,\\mathrm{km}$`,
          `y=${v}x`,
        ];
      },
    ],
    [
      false,
      () => [
        "꼭짓점이 $x$개인 다각형의 한 꼭짓점에서 그을 수 있는 대각선의 개수 $y$",
        "y=x-3",
      ],
    ],
    [
      false,
      () => [
        `반지름의 길이가 ${M(X)}인 원의 둘레의 길이 $y\\,\\mathrm{cm}$`,
        "y=2\\pi x",
      ],
    ],
    [
      false,
      (r) => {
        const [p, w] = [intBetween(r, 5, 12) * 100, pick(r, [10000, 20000])];
        return [
          `$1$권에 ${M(p)}원인 공책 $x$권을 사고 ${M(w)}원을 냈을 때의 거스름돈 $y$원`,
          `y=${w}-${p}x`,
        ];
      },
    ],
    [
      false,
      (r) => {
        const s = intBetween(r, 2, 9) * 6;
        return [
          `넓이가 ${M(`${s}\\,\\mathrm{cm}^2`)}이고 가로의 길이가 ${M(X)}인 직사각형의 세로의 길이 $y\\,\\mathrm{cm}$`,
          `y=\\dfrac{${s}}{x}`,
        ];
      },
    ],
  ] as [boolean, (r: Rng) => [string, string]][]
).map(([is, f]) => (rng, ok) => {
  if (is !== ok) return null;
  const [t, eq] = f(rng);
  return {
    t,
    ok,
    why: `${M(eq)}이므로 이차함수${is ? "이다." : "가 아니다."}`,
  };
});

// ── 등록 ─────────────────────────────────────────────────────────────

const ROOT = "제곱근의 뜻과 성질";
const IRR = "무리수와 실수";
const TRG = "삼각비의 값";
const EQ = "이차방정식의 풀이";
const QF = "이차함수와 그래프";
const four = (rng: Rng) => pick(rng, [4, 5] as const);

export const M3_CHOOSE: TypeEntry[] = [
  def(ROOT, "M3-003", "제곱근의 뜻에 대한 설명 고르기", "기본", (rng) => {
    const want = coin(rng);
    return oneOf(
      rng,
      `다음 중 제곱근에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
      SQUARE_ROOT,
      want,
    );
  }),
  def(QF, "M3-010", "여러 이차함수의 그래프 견주기", "기본", manyParabolas),
  def(
    ROOT,
    "M3-023",
    "문자의 범위가 주어진 제곱근 식 정리",
    "응용",
    rangeRoots,
  ),
  def(IRR, "M3-031", "실수와 수직선에 대한 설명 고르기", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 실수에 대한 설명으로 옳지 않은 것을 고르시오.",
      DENSE,
      false,
    ),
  ),
  def(TRG, "M3-033", "특수각의 삼각비 계산이 옳지 않은 것", "기본", (rng) =>
    oneOf(rng, "다음 중 옳지 않은 것을 고르시오.", trigMakers, false),
  ),
  def(
    "이차함수 y=ax^2+bx+c의 그래프",
    "M3-034",
    "이차함수의 그래프의 설명 보기에서 고르기",
    "응용",
    vertexTalk,
  ),
  def(EQ, "M3-039", "이차방정식인 것 보기에서 고르기", "기본", (rng) =>
    box(
      rng,
      "이차방정식인 것만을 <보기>에서 있는 대로 고른 것은?",
      Array(10).fill(quadraticOrNot),
      four(rng),
    ),
  ),
  def(IRR, "M3-044", "두 실수의 대소 관계 고르기", "기본", (rng) => {
    const want = coin(rng);
    return oneOf(
      rng,
      `다음 중 두 실수의 대소 관계가 ${RIGHT(want)} 것을 고르시오.`,
      Array(12).fill(inequality),
      want,
    );
  }),
  def(TRG, "M3-045", "삼각비 계산 결과의 크기 비교", "응용", (rng) => {
    const five = attempt(400, () => {
      const list = pickDistinct(rng, TRIG_FORMS, 5).map((f) =>
        trigCalc(rng, f),
      );
      if (list.some((c) => !c)) return null;
      const vs = (list as TrigCalc[])
        .map((c) => value(c.v))
        .sort((a, b) => a - b);
      return vs.every((v, i) => i === 0 || v - vs[i - 1]! > 0.03)
        ? (list as TrigCalc[])
        : null;
    });
    const big = coin(rng);
    const best = five.reduce((a, b) =>
      big === value(b.v) > value(a.v) ? b : a,
    );
    return oneOf(
      rng,
      `다음 중 계산 결과가 가장 ${big ? "큰" : "작은"} 것을 고르시오.`,
      five.map(
        (c) => (_r, ok) =>
          ok === (c === best)
            ? { t: M(c.tex), ok, why: M(`${c.tex}=${surdTex(c.v)}`) }
            : null,
      ),
      true,
    );
  }),
  def(QF, "M3-048", "이차함수인 상황 보기에서 고르기", "응용", (rng) =>
    box(
      rng,
      "$y$가 $x$에 대한 이차함수인 것만을 <보기>에서 있는 대로 고른 것은?",
      SITUATIONS,
      four(rng),
    ),
  ),
  def(EQ, "M3-049", "[ ] 안의 수가 해인 이차방정식", "기본", (rng) => {
    const want = coin(rng);
    return oneOf(
      rng,
      `다음 중 [ ] 안의 수가 주어진 이차방정식의 해${want ? "인" : "가 아닌"} 것을 고르시오.`,
      Array(12).fill(rootCheck),
      want,
    );
  }),
  def(ROOT, "M3-051", "제곱근의 뜻 보기에서 고르기", "응용", (rng) =>
    box(
      rng,
      "제곱근에 대한 설명으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?",
      SQUARE_ROOT,
      four(rng),
    ),
  ),
  def("인수분해", "M3-062", "바르게 인수분해한 식 고르기", "기본", (rng) =>
    oneOf(rng, "다음 중 인수분해를 바르게 한 것을 고르시오.", FACTORS, true),
  ),
  def(TRG, "M3-064", "특수각의 삼각비 계산이 옳은 것", "기본", (rng) =>
    oneOf(rng, "다음 중 옳은 것을 고르시오.", trigMakers, true),
  ),
  def(QF, "M3-066", "이차함수가 아닌 상황 고르기", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 $y$가 $x$에 대한 이차함수가 아닌 것을 고르시오.",
      SITUATIONS,
      false,
    ),
  ),
  def(
    "근호를 포함한 식의 계산",
    "M3-068",
    "근호 계산이 옳지 않은 것",
    "기본",
    (rng) => oneOf(rng, "다음 중 옳지 않은 것을 고르시오.", RADICALS, false),
  ),
  def(
    ROOT,
    "M3-069",
    "두 문자의 부호 조건으로 제곱근 식 정리",
    "응용",
    signRoots,
  ),
  def(
    IRR,
    "M3-074",
    "유리수 · 무리수 · 실수의 설명 보기에서 고르기",
    "응용",
    (rng) =>
      box(
        rng,
        "실수에 대한 설명으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?",
        [...REAL, ...DENSE],
        four(rng),
      ),
  ),
  def(ROOT, "M3-079", "무리수의 차의 제곱이 든 제곱근 식", "응용", rootGap),
];
