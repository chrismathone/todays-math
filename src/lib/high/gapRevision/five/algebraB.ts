/**
 * 다섯 과목 새 판 — 대수 열 유형(거듭제곱근의 개수 · 등차수열 · 등비수열 · 여러 가지 수열의 합 · 귀납법 · 지수방정식).
 *
 * 오답은 이름 붙은 실수 하나로 끝까지 셈한 값이다. 수는 처음 판의 `facts` 와 발문에서 읽는다.
 */
import { eul, ro } from "../../josa";
import { type Q, q, qDiv, qMul } from "../../numbers";
import { evalAt } from "../../poly";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
} from "./shared";

type Pair = readonly [value: Wrong, why: string];
const facts = (p: HighProblem, ...names: string[]): number[] =>
  names.map((k) => fact(p, k));
/** 조건이 맞을 때만 드는 오답 */
const when = (ok: boolean, ...pairs: Pair[]): Pair[] => (ok ? pairs : []);

// ── AL-029 실수인 거듭제곱근의 개수 함수의 합 ──
/** 홀수 · 짝수인 n 에서 식의 값의 부호 `s` 에 따른 개수 */
type Count = (odd: boolean, s: number) => number;
const COUNT: Count = (odd, s) => (odd ? 1 : s + 1);
const MISCOUNT: readonly (readonly [Count, string])[] = [
  [
    (odd, s) => (odd && s < 0 ? 0 : COUNT(odd, s)),
    "n이 홀수일 때에도 음수의 실수인 n제곱근은 없다고 보았다",
  ],
  [
    (odd, s) => (!odd && s > 0 ? 1 : COUNT(odd, s)),
    "n이 짝수일 때 양수의 n제곱근 중 음수인 것을 빠뜨렸다",
  ],
  [
    (odd, s) => (!odd && s < 0 ? 2 : COUNT(odd, s)),
    "n이 짝수일 때 식의 값의 부호를 따지지 않고 음수에도 2개로 세었다",
  ],
  [
    (odd, s) => (odd && s > 0 ? 2 : COUNT(odd, s)),
    "n이 홀수일 때에도 양수이면 실수인 n제곱근을 2개로 세었다",
  ],
  [
    (odd, s) => (!odd && s < 0 ? 1 : COUNT(odd, s)),
    "n이 짝수일 때 음수의 실수인 n제곱근을 1개로 세었다",
  ],
  [
    (odd, s) => (!odd && s === 0 ? 0 : COUNT(odd, s)),
    "0의 n제곱근을 없는 것으로 세었다",
  ],
];

function countFunction(p: HighProblem): FivePatch {
  const [g0, g1, g2, N, total, find] = facts(
    p,
    "g0",
    "g1",
    "g2",
    "N",
    "total",
    "find",
  ) as [number, number, number, number, number, number];
  const upto = (count: Count, last: number) => {
    let s = 0;
    for (let n = 2; n <= last; n += 1)
      s += count(n % 2 === 1, Math.sign(evalAt([g0, g1, g2], n)));
    return s;
  };
  if (find === 0)
    return {
      branch: "합",
      mistakes: MISCOUNT.map(([c, why]) => [upto(c, N), why] as const),
    };
  const firstK = (count: Count): number => {
    for (let k = 2; k <= 60; k += 1) if (upto(count, k) === total) return k;
    return Number.NaN;
  };
  return {
    branch: "합이 주어진 k",
    mistakes: [
      ...MISCOUNT.map(([c, why]) => [firstK(c), why] as const),
      [firstK(COUNT) - 1, "합이 주어진 값이 되기 바로 앞의 n을 답했다"],
    ],
  };
}

// ── AL-031 두 항이 주어진 등차수열 ──
function arithTwoTerms(p: HighProblem): FivePatch {
  const [a, d, i, j, mode] = facts(p, "a", "d", "i", "j", "mode") as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (mode === 1) return { branch: "일반항", mistakes: "first" };
  if (mode === 3) throw new Error("AL-031: 부호가 바뀌는 항은 새 판에 없다");
  const m = fact(p, "m");
  const v = (n: number) => a + (n - 1) * d;
  if (mode === 0)
    return {
      branch: "항의 값",
      mistakes: [
        [v(i) + (m - 1) * d, `제${i}항을 첫째항으로 보았다`],
        [a + m * d, `첫째항에 공차를 ${m - 1}번이 아니라 ${m}번 더했다`],
        [
          v(m) - d,
          `첫째항을 구할 때 제${i}항에서 공차를 ${i - 1}번이 아니라 ${i}번 뺐다`,
        ],
        [
          v(i) + (i - 1) * d + (m - 1) * d,
          `첫째항을 구할 때 제${i}항에서 공차를 빼지 않고 더했다`,
        ],
        [(m - 1) * d, "첫째항을 더하지 않았다"],
      ],
    };
  return {
    branch: "항의 번호",
    mistakes: [
      [m - 1, "첫째항에 더한 공차의 개수를 답했다"],
      [m - i + 1, `제${i}항을 첫째항으로 보았다`],
      [
        m + 1,
        `첫째항을 구할 때 제${i}항에서 공차를 ${i - 1}번이 아니라 ${i}번 뺐다`,
      ],
      [m - i, `제${i}항에 더한 공차의 개수를 답했다`],
      [m - j + 1, `제${j}항을 첫째항으로 보았다`],
    ],
  };
}

// ── AL-036 귀납적으로 정의된 수열 ──
/** `5n+3` · `-2n` · `2` 의 [n의 계수, 상수항] */
function linear(s: string): [number, number] {
  const b = /([+-]?\d*)n/.exec(s);
  const c = /([+-]?\d+)$/.exec(s);
  const coef = b ? (/^[+-]?$/.test(b[1]!) ? `${b[1]}1` : b[1]!) : "0";
  return [Number(coef), c ? Number(c[1]) : 0];
}

function recursiveTerm(p: HighProblem): FivePatch {
  const [mode, a1, M] = facts(p, "mode", "a1", "M") as [number, number, number];
  let A = -1;
  let rest: string;
  if (mode === 3)
    [rest] = read(/a_\{n\+1\}\+a_\{n\}=([^$]+)\$/, p.content) as [string];
  else {
    const [coef, tail] = read(
      /a_\{n\+1\}=(-?\d*)a_\{n\}([^$]*)\$/,
      p.content,
    ) as [string, string];
    A = coef === "" ? 1 : coef === "-" ? -1 : Number(coef);
    rest = tail;
  }
  const [B, C] = linear(rest);
  const asked = [
    ...read(/만족시킬 때, \$([^$]+)\$/, p.content)[0]!.matchAll(/a_\{(\d+)\}/g),
  ].map((x) => Number(x[1]));
  type Step = (x: number, n: number) => number;
  const right: Step = (x, n) => A * x + B * n + C;
  const terms = (step: Step) => {
    const xs = [Number.NaN, a1];
    for (let n = 1; n <= M; n += 1) xs.push(step(xs[n]!, n));
    return xs;
  };
  const xs = terms(right);
  // 두 항의 합을 묻는 문항은 두 번호를 함께 옮긴다.
  const ask = (step: Step, move = 0) => {
    const ys = terms(step);
    return asked.reduce((s, k) => s + ys[k + move]!, 0);
  };
  const same: Pair = [
    ask((x) => right(x, 1)),
    "관계식의 n에 매번 1을 대입했다",
  ];
  const shift: Pair = [
    ask((x, n) => right(x, n + 1)),
    "다음 항을 구할 때 관계식의 n에 하나 큰 수를 대입했다",
  ];
  const less: Pair = [ask(right, -1), "관계식에 한 번 덜 대입했다"];
  const more: Pair = [ask(right, 1), "관계식에 한 번 더 대입했다"];
  const pair: Pair[] = [];
  if (asked.length === 2) {
    const [i, k] = asked as [number, number];
    pair.push([xs[k]!, `제${i}항을 더하지 않고 제${k}항만 답했다`]);
    if (xs[i]! < 0)
      pair.push([
        -xs[i]! + xs[k]!,
        `제${i}항의 음의 부호를 빠뜨리고 제${k}항에 더했다`,
      ]);
  }
  const common: Pair[] = [
    [same, shift, less, more],
    [
      [
        a1 * A ** (M - 1) + C,
        "상수항을 매번 더하지 않고 마지막에 한 번만 더했다",
      ] as const,
      [
        ask((x) => A * (x + C)),
        "앞의 항에 상수항을 먼저 더한 뒤 계수를 곱했다",
      ] as const,
      less,
      [ask((x) => A * x - C), "상수항의 부호를 반대로 셈했다"] as const,
    ],
    [
      same,
      shift,
      [
        ask((x, n) => A * x - B * n),
        "n이 든 항의 부호를 반대로 셈했다",
      ] as const,
      less,
    ],
    [
      [xs[M]! + xs[M - 1]!, `제${M}항과 제${M - 1}항의 합을 답했다`] as const,
      ...when(a1 < 0, [
        ask((x, n) => (n === 1 ? a1 + B + C : right(x, n))),
        `제2항을 구할 때 -(${a1})을 ${a1}으로 셈했다`,
      ]),
      less,
      more,
      same,
    ],
  ][mode]!;
  return {
    branch: [
      "n의 식을 더하는 꼴",
      "상수를 더하는 꼴",
      "계수와 n이 든 꼴",
      "이웃한 두 항의 합",
    ][mode]!,
    mistakes: [...pair, ...common],
  };
}

// ── AL-037 제곱의 역수 합 부등식의 귀납법 빈칸 ──
/** 처음 판의 생성기에 없는 부등식이다. 채운 번호에서만 발문을 새로 쓴다. */
const ODD_SQUARES = 100;

/** 1+1/3²+1/5²+…+1/(2n-1)² < 5/4-1/(4n) */
function oddSquares(): FivePatch {
  const inv = (s: string) => `\\dfrac{1}{${s}}`;
  const [ga, na, da] = ["가", "나", "다"].map(
    (x) => `\\boxed{\\text{(${x})}}`,
  ) as [string, string, string];
  const lhs = (v: string) =>
    `1+${inv("3^{2}")}+${inv("5^{2}")}+\\cdots +${inv(`(2${v}-1)^{2}`)}`;
  const rhs = (v: string) => `\\dfrac{5}{4}-${inv(`4${v}`)}`;
  const [now, next] = [rhs("k"), rhs("(k+1)")];
  const added = `${lhs("k")}+${na}`;
  const g = inv("4k(k+1)(2k+1)^{2}");
  const [u, w] = [7, 2];
  const value = (x: Q, f: Q, h: Q) => qDiv(qMul(x, h), f);
  const p = q(10, 9);
  const f = q(1, (2 * u + 1) ** 2);
  const gw = (four: number, power: number) =>
    q(1, four * w * (w + 1) * (2 * w + 1) ** power);
  return {
    branch: "홀수의 제곱의 역수의 합",
    content: [
      "다음은 $n\\ge 2$인 모든 자연수 $n$에 대하여 부등식",
      `$${lhs("n")}<${rhs("n")}$ $\\cdots$ ㉠`,
      "이 성립함을 수학적 귀납법으로 증명한 것이다.",
      `(ⅰ) $n=2$일 때, (좌변)$=${ga}$, (우변)$=\\dfrac{9}{8}$이므로 부등식 ㉠이 성립한다.`,
      `(ⅱ) $n=k$ $(k\\ge 2)$일 때, 부등식 ㉠이 성립한다고 가정하면 $${lhs("k")}<${now}$`,
      `이 부등식의 양변에 $${na}$를 더하면 $${added}<${now}+${na}$`,
      `이때 $\\left(${now}+${na}\\right)-\\left(${next}\\right)=-${da}<0$이므로 $${added}<${next}$`,
      "즉 $n=k+1$일 때도 부등식 ㉠이 성립한다.",
      "(ⅰ), (ⅱ)에서 부등식 ㉠은 $n\\ge 2$인 모든 자연수 $n$에 대하여 성립한다.",
      `위의 (가)에 알맞은 수를 $p$, (나), (다)에 알맞은 식을 각각 $f(k)$, $g(k)$라 할 때, $\\dfrac{p\\times g(${w})}{f(${u})}$의 값을 구하시오.`,
    ].join("\n"),
    answer: "$\\dfrac{5}{12}$",
    solution: [
      `$n=2$일 때 좌변은 $1+${inv("3^{2}")}=\\dfrac{10}{9}$이므로 (가)는 $\\dfrac{10}{9}$`,
      `$n=k+1$일 때 좌변의 마지막 항은 $${inv("(2k+1)^{2}")}$이므로 $f(k)=${inv("(2k+1)^{2}")}$`,
      `$-${inv("4k")}+${inv("(2k+1)^{2}")}+${inv("4(k+1)")}=\\dfrac{-(2k+1)^{2}+4k(k+1)}{4k(k+1)(2k+1)^{2}}=-${g}$이므로 $g(k)=${g}$`,
      `$p=\\dfrac{10}{9}$, $f(${u})=\\dfrac{1}{225}$, $g(${w})=\\dfrac{1}{600}$이므로 $\\dfrac{p\\times g(${w})}{f(${u})}=\\dfrac{10}{9}\\times \\dfrac{1}{600}\\times 225=\\dfrac{5}{12}$`,
    ].join("\n"),
    mistakes: [
      [value(p, f, gw(4, 1)), "(다)를 구할 때 통분한 분모에서 제곱을 빠뜨렸다"],
      [value(p, f, gw(1, 2)), "(다)를 구할 때 통분한 분모에서 4를 빠뜨렸다"],
      [
        value(q(5, 4), f, gw(4, 2)),
        "(가)에서 둘째 항의 분모를 3²이 아니라 2²으로 보았다",
      ],
      [
        value(p, q(1, (2 * u - 1) ** 2), gw(4, 2)),
        "(나)의 값을 구할 때 제k+1항이 아니라 제k항의 식에 수를 넣었다",
      ],
    ],
  };
}

function inductionBlank(p: HighProblem, variant: number): FivePatch {
  if (variant === ODD_SQUARES) return oddSquares();
  const [kind, u, w, ask] = facts(p, "kind", "u", "w", "ask") as [
    number,
    number,
    number,
    number,
  ];
  const value = (x: Q, f: Q, g: Q) =>
    [
      () => qMul(x, qMul(f, g)),
      () => qDiv(qMul(x, f), g),
      () => qDiv(qMul(x, g), f),
    ][ask]!();
  const s = kind === 1 ? 1 : 0; // 둘째 부등식은 k 자리에 k+1 이 든다.
  const x = kind === 1 ? q(1, 4) : q(5, 4);
  const f = q(1, (u + 1 + s) ** 2);
  const g = kind === 2 ? q(w * (w + 2)) : q(1, (w + s) * (w + 1 + s) ** 2);
  const late: Pair = [
    value(x, q(1, (u + s) ** 2), g),
    "(나)의 값을 구할 때 제k+1항이 아니라 제k항의 식에 수를 넣었다",
  ];
  if (kind === 2)
    return {
      branch: "3n/(2n+1)보다 크다",
      mistakes: [
        [value(q(1, 4), f, g), "(가)에서 좌변의 첫째항 1을 빠뜨렸다"],
        late,
        [
          value(x, f, q(w * w + 2 * w + 2)),
          "(다)를 구할 때 3(k+1)²의 상수항에는 3을 곱하지 않았다",
        ],
        [
          value(x, f, q((2 * w + 1) * (2 * w + 3) - (w + 1) ** 2)),
          "(다)를 구할 때 (k+1)²에 3을 곱하지 않았다",
        ],
      ],
    };
  return {
    branch: kind === 0 ? "2-1/n보다 작다" : "1-1/(n+1)보다 작다",
    mistakes: [
      kind === 0
        ? [value(q(1, 4), f, g), "(가)에서 좌변의 첫째항 1을 빠뜨렸다"]
        : [value(q(5, 4), f, g), "(가)에서 좌변이 1부터 시작한다고 보았다"],
      [
        value(kind === 0 ? q(3, 2) : q(1, 2), f, g),
        "(가)에 좌변이 아니라 우변의 값을 넣었다",
      ],
      late,
      [
        value(x, f, q(1, (w + s) * (w + 1 + s))),
        "(다)를 구할 때 통분한 분모에서 제곱을 빠뜨렸다",
      ],
    ],
  };
}

// ── AL-038 등차수열 각 항의 절댓값의 합 ──
function absoluteSum(p: HighProblem): FivePatch {
  const [a, d, N, ans] = facts(p, "a", "d", "N", "ans") as [
    number,
    number,
    number,
    number,
  ];
  const v = (n: number) => a + (n - 1) * d;
  const c = Math.floor(-a / d) + 1; // 부호가 바뀌기 직전의 항
  const part = (from: number, to: number) =>
    ((to - from + 1) * (v(from) + v(to))) / 2;
  const [front, back] = [Math.abs(part(1, c)), Math.abs(part(c + 1, N))];
  const [first, second] = a > 0 ? ["양수", "음수"] : ["음수", "양수"];
  return {
    branch: /공차가/.test(p.content) ? "첫째항과 공차" : "두 항",
    mistakes: [
      [
        Math.abs(front - back),
        "항마다 절댓값을 씌우지 않고 합을 모두 구한 뒤 절댓값을 씌웠다",
      ],
      [
        ans - 2 * Math.abs(v(c + 1)),
        `제${c + 1}항까지 ${first}라고 보고 부호가 바뀌는 자리를 한 항 뒤로 잡았다`,
      ],
      back > front
        ? [back, `${first}인 항의 합을 빠뜨리고 ${second}인 항만 더했다`]
        : [front, `${second}인 항의 합을 빠뜨리고 ${first}인 항만 더했다`],
      [
        front + Math.abs(((N - c) * (v(c + 1) + v(N + 1))) / 2),
        `제${N}항을 구할 때 첫째항에 공차를 ${N - 1}번이 아니라 ${N}번 더했다`,
      ],
      [
        front + Math.abs(((N - c - 1) * (v(c + 1) + v(N))) / 2),
        `제${c + 1}항부터 제${N}항까지의 항의 개수를 ${N - c - 1}${ro(String(N - c - 1))} 세었다`,
      ],
      [
        ans - 2 * Math.abs(v(c)),
        `제${c}항부터 ${second}라고 보고 부호가 바뀌는 자리를 한 항 앞으로 잡았다`,
      ],
    ],
  };
}

// ── AL-039 두 수 사이에 넣은 수의 개수 ──
/** `v=base^e` 인 자연수 `e` — 없으면 NaN */
function exponentOf(v: number, base: number): number {
  let [x, e] = [Math.abs(v), 0];
  while (x > 1 && x % base === 0) [x, e] = [x / base, e + 1];
  return x === 1 && e > 0 ? e : Number.NaN;
}

function insertedCount(p: HighProblem): FivePatch {
  const [n, x, y] = facts(p, "n", "x", "y") as [number, number, number];
  if (p.facts.K !== undefined) {
    const [base, K] = facts(p, "p", "K") as [number, number];
    const s = exponentOf(x, base) + exponentOf(y, base);
    return {
      branch: "넣은 수의 곱",
      mistakes: [
        [
          K / s,
          "짝지은 n개의 곱을 모두 곱하면 넣은 수의 곱의 제곱이 되는데, 제곱하지 않은 값과 같다고 두었다",
        ],
        [n - 2, "주어진 곱을 양 끝의 두 수까지 곱한 값으로 보았다"],
        [n + 2, "양 끝의 두 수까지 센 항의 개수를 답했다"],
        [n - 1, "짝지은 곱의 개수를 n이 아니라 n+1로 세었다"],
        [n + 1, "짝지은 곱의 개수를 n이 아니라 n-1로 세었다"],
      ],
    };
  }
  const irr = /공비가 \$\\sqrt/.test(p.content);
  const ratio =
    Math.max(Math.abs(x), Math.abs(y)) / Math.min(Math.abs(x), Math.abs(y));
  const base = [2, 3].find((b) => !Number.isNaN(exponentOf(ratio, b)))!;
  const per = irr ? 2 : 1; // √2 를 두 번 곱해야 2 가 된다.
  const [big, small] = y > x ? [y, x] : [x, y];
  const negative = /공비가 \$-/.test(p.content);
  const [eBig, eSmall] = [exponentOf(big, base), exponentOf(small, base)];
  return {
    branch: irr
      ? "공비가 근호"
      : /공비가/.test(p.content)
        ? "공비"
        : /=\d+\$일 때, \$n/.test(p.content)
          ? "항 하나"
          : "두 항의 관계",
    mistakes: [
      ...when(irr, [
        (n + 1) / 2 - 1,
        `공비를 ${base}${ro(String(base))} 보고 ${base}의 지수를 그대로 n+1로 두었다`,
      ]),
      ...when(!negative, [
        eBig * per - 1,
        `${big}${eul(String(big))} ${small}${ro(String(small))} 나누지 않고 ${base}의 거듭제곱으로 고쳤다`,
      ]),
      [n + 1, "공비를 곱한 횟수 n+1을 답했다"],
      [n + 2, "처음 수와 마지막 수까지 센 항의 개수를 답했다"],
      [
        (eBig + eSmall) * per - 1,
        `두 수를 ${base}의 거듭제곱으로 고친 뒤 지수를 빼지 않고 더했다`,
      ],
      [n - 1, "공비를 곱한 횟수에서 처음 수와 마지막 수의 2개를 뺐다"],
      [n - 2, "구한 n이 처음 수와 마지막 수까지 센 개수라고 보고 2를 더 뺐다"],
    ],
  };
}

// ── AL-041 분모의 유리화 ──
function rationalizeSum(p: HighProblem): FivePatch {
  const [x, d, N, m] = facts(p, "x", "d", "N", "m") as [
    number,
    number,
    number,
    number,
  ];
  const y = x + N * d;
  const [u, w] = [Math.sqrt(x / m), Math.sqrt(y / m)];
  if (/자연수 \$n\$의 값/.test(p.content)) {
    // √a_{n+1}=dV-√a₁ 로 푼 값
    const flipped = m * (w - 2 * u) ** 2;
    return {
      branch: "합이 주어진 n",
      mistakes: [
        [N + 1, "마지막에 남는 항을 제n+1항이 아니라 제n항으로 보았다"],
        ...when(w > 2 * u && flipped > x, [
          (flipped - x) / d,
          "첫째항의 제곱근을 이항할 때 부호를 바꾸지 않았다",
        ]),
        [
          (m * (w - u) ** 2) / d,
          "제n+1항과 첫째항의 차를 두 제곱근의 차의 제곱으로 셈했다",
        ],
        [N - 1, "제n+1항을 구할 때 첫째항에 공차를 n+1번 더했다"],
        [N + 2, "n+1의 값에서 1을 빼지 않고 더했다"],
      ],
    };
  }
  if (m !== 1) return { branch: "합", mistakes: "first" };
  const constant = x - d;
  const r = Math.sqrt(constant);
  return {
    branch: "합",
    mistakes: [
      [w - u, `분모를 유리화할 때 공차 ${d}${ro(String(d))} 나누지 않았다`],
      [q(w + u, d), "소거하고 남은 두 제곱근을 빼지 않고 더했다"],
      [q(w, d), "소거하고 남은 첫째항의 제곱근을 빼지 않았다"],
      ...when(constant > 0 && Number.isInteger(r) && /일반항/.test(p.content), [
        Number.isInteger(r) ? q(w - r, d) : 0,
        `첫째항을 일반항의 상수항인 ${constant}${ro(String(constant))} 보았다`,
      ]),
      [(w - u) * d, `1/${d}을 곱하지 않고 ${d}${eul(String(d))} 곱했다`],
    ],
  };
}

// ── AL-042 두 근의 제곱의 합 ──
function rootsSquareSum(p: HighProblem): FivePatch {
  const [b0, b1, c0, c1, m, N] = facts(p, "b0", "b1", "c0", "c1", "m", "N") as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  /** `(α+β)²+t·αβ` 를 `from` 부터 `to` 까지 더한 값 */
  const total = (t: number, from: number, to = N) => {
    let s = 0;
    for (let k = from; k <= to; k += 1)
      s += (b1 * k + b0) ** 2 + t * (c1 * k + c0);
    return s;
  };
  const e = b0 * b0 - 2 * c0;
  let solution = p.solution.replace("(k)^{2}", "k^{2}");
  if (m === 2) {
    const lines = solution.split("\n");
    const at = lines.findIndex((l) => l.startsWith("구하는 합에는"));
    if (at < 0) throw new Error("AL-042: 고칠 해설 줄이 없다");
    const [all, one] = [total(-2, 1), total(-2, 1, 1)];
    lines.splice(
      at,
      2,
      `구하는 합은 $k=1$부터의 합에서 $k=1$일 때의 값 $${one}$${eul(String(one))} 뺀 것이므로 $${all}-${one}=${all - one}$`,
    );
    solution = lines.join("\n");
  }
  return {
    branch: m === 1 ? "처음부터 더하는 합" : "중간부터 더하는 합",
    difficulty: "심화하",
    solution,
    mistakes: [
      ...when(m > 1, [
        total(-2, 1),
        `k=1부터의 합에서 k=${m - 1}까지의 합을 빼지 않았다`,
      ]),
      [total(-1, m), "두 근의 곱을 2배 하지 않고 뺐다"],
      [total(2, m), "두 근의 곱의 2배를 빼지 않고 더했다"],
      [total(0, m), "두 근의 합의 제곱에서 두 근의 곱의 2배를 빼지 않았다"],
      [total(-2, m + 1), `k=${m}일 때의 값까지 뺐다`],
      [total(-2, m) - e * (N - m), "상수항의 합을 상수 하나로 셈했다"],
    ],
  };
}

// ── AL-043 실수인 세제곱근 · 네제곱근의 개수의 합 ──
function countRealRoots(p: HighProblem): FivePatch {
  const [size, pos, zero] = facts(p, "size", "pos", "zero") as [
    number,
    number,
    number,
  ];
  const neg = size - pos - zero;
  const squares = [...p.content.matchAll(/\\sqrt\{\(-\d+\)\^\{2\}\}/g)].length;
  return {
    branch: zero ? "0이 든 목록" : "양수와 음수의 목록",
    mistakes: [
      [
        size - neg + 2 * pos + zero,
        "음수의 세제곱근 중 실수인 것은 없다고 보았다",
      ],
      [size + pos + zero, "양수의 네제곱근 중 음수인 것을 빠뜨렸다"],
      [
        size + 2 * (pos + neg) + zero,
        "음수의 네제곱근 중 실수인 것도 2개로 세었다",
      ],
      ...when(squares === 1, [
        size + 2 * (pos - 1) + zero,
        "음수의 제곱에 근호를 씌운 수를 음수로 보았다",
      ]),
      [
        size + 2 * pos + neg + zero,
        "음수의 네제곱근 중 실수인 것도 1개로 세었다",
      ],
    ],
  };
}

// ── AL-101 두 근의 역수가 지수에 있는 식 ──
/** 이 유형만 이틀 뒤에 따로 적재했다 — 저장된 행의 씨앗이 `FIVE_SEED` 와 다르다. */
const RECIPROCAL_SEED = 20261224;

function reciprocalRoots(p: HighProblem): FivePatch {
  const [a, t, m, n, k, product] = facts(
    p,
    "a",
    "t",
    "m",
    "n",
    "k",
    "product",
  ) as [number, number, number, number, number, number];
  const branch = product ? "곱" : "합";
  const [e, h] = [k / m, k / n];
  const [x, y] = [a ** e, a ** h];
  const [u, v] = [t ** m, t ** n];
  const op = (s: number, r: number) => (product ? s * r : s + r);
  const ans = op(x, y);
  const all: Pair[] = [
    product
      ? [x + y, "두 값을 곱하지 않고 더했다"]
      : [x * y, "두 값을 더하지 않고 곱했다"],
    [op(u, v), "치환한 t의 두 값을 그대로 셈했다"],
    [op(a * e, a * h), "거듭제곱을 밑과 지수의 곱으로 셈했다"],
    [op(x, x), "β가 든 거듭제곱도 α가 든 거듭제곱과 같은 값으로 보았다"],
    ...when(h > 1, [
      op(x, a),
      `${t ** k}${eul(String(t ** k))} ${v}의 거듭제곱으로 고칠 때 지수 ${h}${eul(String(h))} 빠뜨렸다`,
    ]),
    [x, "α가 든 거듭제곱의 값만 답했다"],
    [op(y, y), "α가 든 거듭제곱도 β가 든 거듭제곱과 같은 값으로 보았다"],
    [y, "β가 든 거듭제곱의 값만 답했다"],
  ];
  // 정답과 10배 넘게 먼 값은 보자마자 지워진다.
  const near = all.filter(
    ([z]) => Number(z) <= 10 * ans && 10 * Number(z) >= ans,
  );
  return {
    branch,
    mistakes: near,
  };
}

export const BOOK: FiveBook = {
  "AL-029": {
    section: "거듭제곱근의 뜻",
    patch: countFunction,
    shortOnly: {
      8: "v5와 짝수 n에서의 식의 값이 차례만 반대이고 더하는 끝 · 답이 같다",
    },
    extra: [108],
  },
  "AL-031": { section: "등차수열", patch: arithTwoTerms },
  "AL-036": { section: "수열의 귀납적 정의", patch: recursiveTerm },
  "AL-037": {
    section: "수학적 귀납법",
    patch: inductionBlank,
    drop: {
      2: "v5 와 같은 부등식이고, v5 의 증명은 v0 과 같다",
      3: "v0 과 부등식 · 증명 · 빈칸의 답이 같고 대입하는 수만 다르다",
      4: "v1 과 부등식 · 증명 · 빈칸의 답이 같고 대입하는 수만 다르다",
      5: "v0 의 n을 n+1로 바꾸고 양변에서 1을 뺀 부등식이라 증명이 같다",
      6: "v1 과 부등식 · 증명 · 빈칸의 답이 같고 대입하는 수만 다르다",
      7: "v5 와 같은 부등식이고, v5 의 증명은 v0 과 같다",
      8: "v0 과 부등식 · 증명 · 빈칸의 답이 같고 대입하는 수만 다르다",
      9: "v0 과 부등식 · 증명 · 빈칸의 답이 같고 대입하는 수만 다르다",
    },
    extra: [ODD_SQUARES],
  },
  "AL-038": { section: "등차수열의 합", patch: absoluteSum },
  "AL-039": {
    section: "등비수열",
    patch: insertedCount,
    drop: {
      8: "v7 과 공비만 다르고 마지막 수가 처음 수의 공비 12제곱배인 것과 답이 같다",
    },
    extra: [114],
  },
  "AL-041": { section: "여러 가지 수열의 합", patch: rationalizeSum },
  "AL-042": { section: "자연수의 거듭제곱의 합", patch: rootsSquareSum },
  "AL-043": {
    section: "거듭제곱근의 뜻",
    patch: countRealRoots,
    drop: { 4: "v3 과 양수 · 음수 · 0의 개수와 두 합이 모두 같다" },
    extra: [104],
  },
  "AL-101": {
    section: "지수방정식",
    seed: RECIPROCAL_SEED,
    patch: reciprocalRoots,
    drop: {
      6: "v3 과 방정식 · 두 거듭제곱의 값이 같고 곱과 합만 다르다",
      8: "v9 와 방정식 · 두 거듭제곱의 값이 같고 곱과 합만 다르다",
    },
    shortOnly: {
      4: "v2 와 밑 · 두 거듭제곱의 값 · 답이 같고 이차방정식은 v1 과 같다",
    },
    extra: [131, 136, 137],
  },
};
