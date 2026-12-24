/**
 * 다섯 과목 새 판 — 대수 9유형(AL-006 · 011 · 012 · 013 · 018 · 022 · 030 · 040 · 044)과 미적분1 CA-044.
 */
import { eul, gwa } from "../../josa";
import {
  gcd,
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qSub,
  qTex,
  qValue,
  surd,
  surdTex,
} from "../../numbers";
import { linTex } from "../../poly";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
  type Wrongs,
} from "./shared";

type One = readonly [value: Wrong, why: string];

const facts = <K extends string>(p: HighProblem, ...names: K[]) =>
  Object.fromEntries(names.map((n) => [n, fact(p, n)])) as Record<K, number>;

/** 정답에서 `far` 배 넘게 먼 값은 뒤로 보낸다 — 셈하지 않고 지워진다. */
function nearFirst(
  answer: Q,
  all: readonly (readonly [Q, string])[],
  far = 10,
): Wrongs {
  const near = ([x]: readonly [Q, string]) => {
    const r = qValue(x) / qValue(answer);
    return r <= far && r >= 1 / far;
  };
  return [...all.filter(near), ...all.filter((m) => !near(m))];
}

/** 글을 갈아 끼운다 — 처음 판의 글에 없으면 던진다. */
function swap(text: string, pairs: readonly (readonly [string, string])[]) {
  return pairs.reduce((s, [from, to]) => {
    if (!s.includes(from)) throw new Error(`처음 판의 글에서 못 찾음: ${from}`);
    return s.replace(from, () => to);
  }, text);
}

// ── AL-006 매년 초 적립금의 원리합계 ──
/** 분자 ÷ 분모가 소수 첫째 자리까지로 떨어지면 그 글자, 아니면 버린다 */
const money = (top: number, bottom: number, why: string): One[] => {
  const x = Math.round((top * 10) / bottom);
  if (Math.abs((top * 10) / bottom - x) > 1e-9) return [];
  return [[x % 10 === 0 ? x / 10 : (x / 10).toFixed(1), why]];
};
const intFirst = (all: One[]): One[] => [
  ...all.filter(([v]) => typeof v === "number"),
  ...all.filter(([v]) => typeof v !== "number"),
];

function savings(p: HighProblem): FivePatch {
  const {
    r,
    n,
    p: pw,
    a,
    S,
    reverse,
  } = facts(p, "r", "n", "p", "a", "S", "reverse");
  if (reverse)
    return {
      branch: "매년 적립할 금액",
      mistakes: intFirst([
        ...money(
          S * r,
          pw - 100,
          "매년 말에 적립하는 것으로 보아 첫째항을 a로 두었다",
        ),
        ...money(
          S * 100,
          n * (100 + r),
          "적립한 돈마다 이자가 한 해 치만 붙는다고 보았다",
        ),
        ...money(
          S * 100,
          n * (100 + n * r),
          "적립한 돈마다 전체 기간의 이자가 단리로 붙는다고 보았다",
        ),
        ...money(
          S * r,
          100 + r,
          "a에 대하여 풀 때 거듭제곱에서 1을 뺀 수로 나누는 것을 빠뜨렸다",
        ),
        ...money(S, n, "이자를 생각하지 않고 원리합계를 햇수로 나누었다"),
      ]),
    };
  return {
    branch: "원리합계",
    mistakes: intFirst([
      ...money(
        a * (pw - 100),
        r,
        "매년 말에 적립하는 것으로 보아 첫째항을 매년 적립하는 금액으로 두었다",
      ),
      ...money(
        n * a * pw,
        100,
        "적립한 돈마다 이자가 전체 기간 동안 붙는다고 보았다",
      ),
      ...money(
        a * (200 * n + r * n * (n + 1)),
        200,
        "복리가 아니라 단리로 셈했다",
      ),
      [S + a, "항의 수를 하나 많게 세어 이자가 붙지 않은 한 해 치를 더했다"],
      ...money(
        a * (100 + r) * pw,
        100 * r,
        "등비수열의 합의 공식에서 거듭제곱에서 1을 빼지 않았다",
      ),
      [n * a, "이자를 생각하지 않고 적립한 돈만 더했다"],
    ]),
  };
}

// ── AL-011 지수가 이차식인 함수의 최대 · 최소 ──
const powQ = (b: Q, n: number): Q =>
  n >= 0 ? q(b.n ** n, b.d ** n) : q(b.d ** -n, b.n ** -n);
/** 거듭제곱을 밑과 지수의 곱으로 잘못 셈한 값 — 2^5 → 10, 2^{-4} → 1/8 */
function mulQ(b: Q, n: number): Q {
  if (n === 0) return q(1);
  const up = b.d === 1;
  const size = Math.max(b.n, b.d) * Math.abs(n);
  return up === n > 0 ? q(size) : q(1, size);
}

function quadExponent(p: HighProblem): FivePatch {
  const { bn, bd, s, v, c, lo, hi, ask } = facts(
    p,
    "bn",
    "bd",
    "s",
    "v",
    "c",
    "lo",
    "hi",
    "ask",
  );
  const b = q(bn, bd);
  const t = (x: number) => s * x * x - 2 * s * v * x + c;
  const top = c - s * v * v;
  const inside = v > lo && v < hi;
  /** t 의 값들에서 M, m 을 정해 물은 것을 셈한다 */
  const of = (ts: readonly number[], pow: (b: Q, n: number) => Q = powQ): Q => {
    const [x, y] = [pow(b, Math.min(...ts)), pow(b, Math.max(...ts))];
    const [M, m] = qValue(x) >= qValue(y) ? [x, y] : [y, x];
    return [qAdd(M, m), qMul(M, m), qDiv(M, m)][ask]!;
  };
  const real = inside ? [t(lo), t(hi), top] : [t(lo), t(hi)];
  const [low, high] = [Math.min(...real), Math.max(...real)];
  const answer = of(real);
  const M = powQ(b, b.d === 1 ? high : low);
  const m = powQ(b, b.d === 1 ? low : high);
  const all: [Q, string][] = [];
  if (inside) {
    const far = s > 0 ? high : low;
    const near = t(lo) === far ? t(hi) : t(lo);
    all.push([
      of([t(lo), t(hi)]),
      "구간의 양 끝에서만 값을 구하고 꼭짓점을 빠뜨렸다",
    ]);
    // 상수항을 잘못 적은 완전제곱식으로 양 끝의 값까지 셈한다. t의 값이 모두 같은 만큼 밀리므로
    // 몫 M/m 은 정답과 같아져 걸러진다.
    const moved = (by: number) => of(real.map((x) => x + by));
    all.push([
      moved(s * v * v),
      s > 0
        ? "완전제곱식으로 고칠 때 제곱하여 더한 수를 상수항에서 빼지 않았다"
        : "완전제곱식으로 고칠 때 제곱하여 뺀 수를 상수항에 더하지 않았다",
    ]);
    all.push([
      moved(2 * s * v * v),
      s > 0
        ? "완전제곱식으로 고칠 때 상수항에서 뺄 수를 더했다"
        : "완전제곱식으로 고칠 때 상수항에 더할 수를 뺐다",
    ]);
    all.push([
      mulFinal(),
      "밑이 같은 두 수를 지수로 정리한 뒤 거듭제곱을 밑과 지수의 곱으로 셈했다",
    ]);
    all.push([of(real, mulQ), "거듭제곱을 밑과 지수의 곱으로 셈했다"]);
    all.push([of([top, near]), "꼭짓점과 그에 가까운 쪽 끝에서만 값을 구했다"]);
  } else {
    all.push([
      of([...real, top]),
      "꼭짓점이 구간에 드는지 보지 않고 꼭짓점에서의 값을 썼다",
    ]);
    const other = (x: number) => s * (x + v) ** 2 + top;
    const wrong = [other(lo), other(hi)];
    if (-v > lo && -v < hi) wrong.push(top);
    all.push([of(wrong), "완전제곱식의 축의 부호를 반대로 보았다"]);
    if (lo < 0 && hi > 0)
      all.push([
        of([c, s > 0 ? high : low]),
        "구간의 끝이 아니라 x=0에서 최소라고 보았다",
      ]);
    all.push([of(real, mulQ), "거듭제곱을 밑과 지수의 곱으로 셈했다"]);
  }
  /** Mm · M/m 을 한 거듭제곱으로 모은 뒤의 셈 실수. M+m 은 모을 수 없어 정답을 그대로 돌려 걸러진다 */
  function mulFinal(): Q {
    if (ask === 1) return mulQ(b, low + high);
    if (ask === 2) return q(Math.max(bn, bd) * (high - low));
    return answer;
  }
  if (ask === 0) {
    if (low < 0)
      all.push([
        qAdd(powQ(b, Math.abs(low)), powQ(b, Math.abs(high))),
        "음의 지수에서 부호를 떼고 셈했다",
      ]);
    all.push([qSub(M, m), "더하지 않고 뺐다"]);
  } else if (ask === 1)
    all.push(
      [
        powQ(b, -(low + high)),
        b.d === 1
          ? "두 지수의 합의 부호를 반대로 했다"
          : "지수를 정리한 뒤 밑의 분자와 분모를 바꾸었다",
      ],
      [M, "m을 곱하지 않고 M의 값을 답했다"],
      [qDiv(M, m), "두 수를 곱하지 않고 나누었다"],
    );
  else
    all.push(
      [M, "m으로 나누지 않고 M의 값을 답했다"],
      [qMul(M, m), "m으로 나눌 때 역수로 바꾸지 않고 그대로 곱했다"],
    );
  return {
    branch: `${["합", "곱", "몫"][ask]}, 꼭짓점이 구간 ${inside ? "안" : "밖"}`,
    mistakes: nearFirst(answer, all),
  };
}

// ── AL-012 이동한 지수함수의 성질 ──
const conclusion = (p: HighProblem) =>
  `따라서 ${/옳지 않은 것은\?/.test(p.content) ? "옳지 않은" : "옳은"} 것은 ${p.answer}이다.`;

function movedExponential(p: HighProblem): FivePatch {
  const t = fact(p, "t");
  const solution = p.solution.replace(
    /^([①-⑤] )(\$[^$]*\$의 값은 \$0\$에 한없이 가까워지므로)/m,
    (_m, mark: string, rest: string) =>
      `${mark}$x$의 값이 한없이 ${t > 0 ? "작아" : "커"}지면 ${rest}`,
  );
  return {
    branch: /옳지 않은 것은\?/.test(p.content) ? "옳지 않은 것" : "옳은 것",
    mistakes: "built-in",
    solution: `${solution}\n${conclusion(p)}`,
  };
}

// ── AL-013 그래프로 미정계수 구하기 ──
const piTex = ({ n, d }: Q) => {
  const top = `${n === 1 ? "" : n}\\pi`;
  return d === 1 ? top : `\\dfrac{${top}}{${d}}`;
};
function trigGraph(p: HighProblem, variant: number): FivePatch {
  const branch = fact(p, "cos") ? "코사인" : "사인";
  // 처음 판의 행을 그대로 여는 변형은 보기를 건드리지 않는다.
  if (variant < 100) return { branch, mistakes: "first" };
  const { a, bn, bd, cn, cd, d, sg, cos } = facts(
    p,
    "a",
    "bn",
    "bd",
    "cn",
    "cd",
    "d",
    "sg",
    "cos",
  );
  if (!cos || sg !== 1) throw new Error("AL-013: 까닭을 적지 않은 꼴이다");
  const [b, c] = [q(bn, bd), q(cn, cd)];
  /** c(a+b+d) 를 π 로 나눈 값 */
  const at = (c0: Q, ...terms: Q[]) => piTex(qMul(c0, terms.reduce(qAdd)));
  if (`$${at(c, q(a), b, q(d))}$` !== p.answer)
    throw new Error("AL-013: 정답을 잘못 셈했다");
  return {
    branch,
    mistakes: [
      [
        at(qSub(q(2), c), q(a), b, q(d)),
        "최대가 되는 점의 x좌표를 대입한 식에서 c를 이항할 때 부호를 바꾸지 않았다",
      ],
      [
        at(c, q(2 * a), b, q(d)),
        "최댓값과 최솟값의 차를 2로 나누지 않고 a의 값으로 보았다",
      ],
      [at(c, q(a), b), "d의 값을 더하지 않았다"],
      [at(c, q(a + d), b, q(d)), "그래프의 최댓값을 그대로 a의 값으로 보았다"],
      [at(c, q(a), q(d)), "b의 값을 더하지 않았다"],
    ],
  };
}

// ── AL-018 등차수열의 합의 최댓값 ──
function maxSum(p: HighProblem): FivePatch {
  const { mode, a, d, N, S } = facts(p, "mode", "a", "d", "N", "S");
  const sum = (n: number, first = a, diff = d) =>
    (n * (2 * first + (n - 1) * diff)) / 2;
  const list: One[] = [];
  if (mode === 1) {
    const [i] = read(/a_\{(\d+)\}=/, p.content).map(Number) as [number];
    list.push([
      S - sum(i - 1),
      `첫째항을 구하지 않고 제${i}항을 첫째항으로 보았다`,
    ]);
  }
  if (mode === 2) {
    const [k] = read(/\$S_\{(\d+)\}=S_/, p.content).map(Number) as [number];
    list.push([sum(k), "합이 서로 같다고 한 두 합을 최댓값으로 보았다"]);
  }
  list.push(
    [sum(N - 1), "일반항을 a+nd로 두어 양수인 마지막 항을 빠뜨렸다"],
    [sum(N + 1), "처음으로 음수가 되는 항까지 더했다"],
    [S + (N * d) / 2, "합의 공식에서 공차에 n-1이 아니라 n을 곱했다"],
    [2 * S, "합의 공식에서 2로 나누지 않았다"],
    [sum(N, a, -d), "합을 구할 때 공차의 음의 부호를 빠뜨렸다"],
  );
  return {
    branch: ["첫째항과 공차", "두 항", "같은 두 합"][mode]!,
    mistakes: list,
  };
}

// ── AL-022 밑이 다른 두 로그로 다른 로그 나타내기 ──
/** `ab`, `a`, `b`, 상수의 계수 */
type AB = readonly [number, number, number, number];
const abTex = ([m, i, j, k]: AB) =>
  linTex(
    [
      [m, "ab"],
      [i, "a"],
      [j, "b"],
    ],
    k,
  );
const abAt = ([m, i, j, k]: AB, a: number, b: number) =>
  m * a * b + i * a + j * b + k;

function logInTwoLetters(p: HighProblem): FivePatch {
  const { u, v, w, e1, e2, cv, dv } = facts(
    p,
    "u",
    "v",
    "w",
    "e1",
    "e2",
    "cv",
    "dv",
  );
  const split = (x: number) =>
    [u, v, w].map((f) => {
      let [n, k] = [x, 0];
      while (n % f === 0) [n, k] = [n / f, k + 1];
      return k;
    }) as [number, number, number];
  const [C, D] = [split(cv), split(dv)];
  /** log_u v = a+x, log_u w = W 로 두었을 때 i + j·log_u v + k·log_u w */
  const line = ([i, j, k]: readonly number[], x: number, W: AB): AB => [
    k! * W[0],
    j! + k! * W[1],
    k! * W[2],
    i! + j! * x + k! * W[3],
  ];
  /** (a+x)(b+y) */
  const times = (x: number, y: number): AB => [1, y, x, x * y];
  type Frac = readonly [AB, AB];
  const frac = (x: number, W: AB, cap = 9): Frac => {
    const cut = ([i, j, k]: readonly number[]) => [
      i!,
      Math.min(j!, cap),
      Math.min(k!, cap),
    ];
    return [line(cut(D), x, W), line(cut(C), x, W)];
  };
  const [x, y] = [-e1, -e2];
  const right = frac(x, times(x, y));
  const lu = (n: number) => `log_${u} ${n}`;
  const all: [Frac, string][] = [
    [
      frac(x, [0, 1, 1, x + y]),
      `${lu(w)}${eul(String(w))} 두 로그의 곱이 아니라 합으로 보았다`,
    ],
    ...(e1
      ? ([[frac(0, times(0, y)), `${lu(v)}${eul(String(v))} a로 두었다`]] as [
          Frac,
          string,
        ][])
      : []),
    ...(e2
      ? ([
          [frac(x, times(x, 0)), `log_${v} ${w}${eul(String(w))} b로 두었다`],
        ] as [Frac, string][])
      : []),
    [
      frac(x, [0, 0, 1, y]),
      `밑을 바꾸지 않고 ${lu(w)}에 log_${v} ${w}의 식을 그대로 썼다`,
    ],
    ...(e1
      ? ([
          [
            frac(1, times(1, y)),
            "a의 식에서 1을 이항할 때 부호를 그대로 두었다",
          ],
        ] as [Frac, string][])
      : []),
    ...(e2
      ? ([
          [
            frac(x, times(x, 1)),
            "b의 식에서 1을 이항할 때 부호를 그대로 두었다",
          ],
        ] as [Frac, string][])
      : []),
    [
      frac(x, times(x, y), 1),
      "진수를 소인수분해한 뒤 거듭제곱의 지수를 로그 앞에 곱하지 않았다",
    ],
    [[right[1], right[0]], "밑의 변환에서 분자와 분모를 바꾸었다"],
  ];
  const tex = ([n, d]: Frac) => `\\dfrac{${abTex(n)}}{${abTex(d)}}`;
  if (`$${tex(right)}$` !== p.answer)
    throw new Error(`로그 전개가 정답과 다르다: ${tex(right)} ${p.answer}`);
  const fine = ([n, d]: Frac) =>
    [n, d].every(
      (f) => f.find((k) => k !== 0)! > 0 && f.slice(0, 3).some((k) => k !== 0),
    ) && [...n, ...d].reduce((g, k) => gcd(g, k), 0) === 1;
  // 두 점에서 값이 다 같으면 같은 식이다
  const at = ([n, d]: Frac) =>
    [
      [2.37, 3.91],
      [5.13, 1.77],
    ].map(([a, b]) => abAt(n, a!, b!) / abAt(d, a!, b!));
  const same = (f: Frac, g: Frac) =>
    at(f).every((z, i) => Math.abs(z - at(g)[i]!) < 1e-9);
  const kept: [Frac, string][] = [];
  for (const m of all)
    if (
      fine(m[0]) &&
      ![right, ...kept.map((k) => k[0])].some((f) => same(f, m[0]))
    )
      kept.push(m);

  const alpha = e1 ? "(a-1)" : "a";
  const W = `${alpha}${e2 ? "(b-1)" : "b"}`;
  const put = ([i, j, k]: readonly number[]) =>
    [
      i ? String(i) : "",
      j ? `${j === 1 ? "" : j}${alpha}` : "",
      k ? `${k === 1 ? "" : k}${W}` : "",
    ]
      .filter(Boolean)
      .join("+");
  const log = `\\log_{${cv}} ${dv}`;
  return {
    branch: ["그대로", "앞의 진수에 밑", "뒤의 진수에 밑", "두 진수에 밑"][
      e1 + 2 * e2
    ]!,
    mistakes: kept.map(([f, why]) => [tex(f), why] as const),
    solution: swap(p.solution, [
      [
        `대입하여 정리하면 $${log}=`,
        `대입하면 $${log}=\\dfrac{${put(D)}}{${put(C)}}=`,
      ],
    ]),
  };
}

// ── AL-030 거듭제곱근의 계산 ──
/** 변형마다 갈아 끼울 글 — [발문, 해설] */
const RADICAL: Record<
  number,
  readonly [
    content: readonly (readonly [string, string])[],
    solution: readonly (readonly [string, string])[],
  ]
> = {
  // 정답인 ⑤의 곱은 v8의 ②와 같아 다른 곱으로 바꾼다.
  0: [
    [
      [
        "$\\sqrt[3]{3}\\times \\sqrt[3]{72}=6$",
        "$\\sqrt[3]{5}\\times \\sqrt[3]{25}=5$",
      ],
    ],
    [
      ["$6$은 짝수이고 $6$은 양수이므로", "$n=6$은 짝수이고 $6>0$이므로"],
      [
        "$\\sqrt[3]{3}\\times \\sqrt[3]{72}=\\sqrt[3]{3\\times 72}=\\sqrt[3]{6^{3}}=6$",
        "$\\sqrt[3]{5}\\times \\sqrt[3]{25}=\\sqrt[3]{5\\times 25}=\\sqrt[3]{5^{3}}=5$",
      ],
    ],
  ],
  1: [
    [
      [
        "$\\sqrt[4]{2}\\times \\sqrt[4]{8}=2$",
        "$\\sqrt[3]{2}\\times \\sqrt[3]{32}=4$",
      ],
    ],
    [
      [
        "$\\sqrt[4]{2}\\times \\sqrt[4]{8}=\\sqrt[4]{2\\times 8}=\\sqrt[4]{2^{4}}=2$",
        "$\\sqrt[3]{2}\\times \\sqrt[3]{32}=\\sqrt[3]{2\\times 32}=\\sqrt[3]{4^{3}}=4$",
      ],
    ],
  ],
  5: [
    [["$\\sqrt[4]{2}\\times \\sqrt[4]{8}=2$", "$\\sqrt{\\sqrt[3]{2^{12}}}=4$"]],
    [
      [
        "$\\sqrt[4]{2}\\times \\sqrt[4]{8}=\\sqrt[4]{2\\times 8}=\\sqrt[4]{2^{4}}=2$",
        "$\\sqrt{\\sqrt[3]{2^{12}}}=\\sqrt[6]{2^{12}}=2^{2}=4$",
      ],
    ],
  ],
  // 해설의 마지막 줄만 더한다.
  8: [[], []],
  9: [
    [
      [
        "$\\dfrac{\\sqrt[4]{48}}{\\sqrt[4]{3}}=16$",
        "$\\dfrac{\\sqrt[3]{250}}{\\sqrt[3]{2}}=125$",
      ],
      [
        "$\\left(\\sqrt[4]{4}\\right)^{2}=4$",
        "$\\left(\\sqrt[6]{49}\\right)^{3}=49$",
      ],
    ],
    [
      [
        "$\\dfrac{\\sqrt[4]{48}}{\\sqrt[4]{3}}=\\sqrt[4]{\\dfrac{48}{3}}=\\sqrt[4]{16}=2$",
        "$\\dfrac{\\sqrt[3]{250}}{\\sqrt[3]{2}}=\\sqrt[3]{\\dfrac{250}{2}}=\\sqrt[3]{125}=5$",
      ],
      [
        "$\\left(\\sqrt[4]{4}\\right)^{2}=\\sqrt[4]{(2^{2})^{2}}=\\sqrt[4]{2^{4}}=2$",
        "$\\left(\\sqrt[6]{49}\\right)^{3}=\\sqrt[6]{(7^{2})^{3}}=\\sqrt[6]{7^{6}}=7$",
      ],
    ],
  ],
};

function radicalChoice(p: HighProblem, variant: number): FivePatch {
  const fix = RADICAL[variant];
  return {
    branch: /옳지 않은 것은\?/.test(p.content) ? "옳지 않은 것" : "옳은 것",
    mistakes: "built-in",
    ...(fix && {
      content: swap(p.content, fix[0]),
      solution: `${swap(p.solution, fix[1])}\n${conclusion(p)}`,
    }),
  };
}

// ── AL-040 원에 내접하는 두 삼각형 ──
type Spec = Record<string, Record<string, unknown>>;
/** 반지름을 물을 때 쓰이지 않는 원을 걷고 이름을 O · P · C₁ · C₂ 로 다시 붙인다 */
function twoCircleFigure(p: HighProblem): Record<string, unknown> {
  const s = structuredClone(p.figureSpec) as unknown as Spec;
  delete s.circles!.cir2;
  delete s.points!.cir2c;
  delete s.points!.n2;
  delete s.labels!.n2;
  for (const [key, text] of [
    ["O1", "$\\mathrm{O}$"],
    ["O2", "$\\mathrm{P}$"],
    ["n3", "$C_{2}$"],
  ] as const)
    s.labels![key] = { ...(s.labels![key] as object), text };
  return s;
}

function tangentCircles(p: HighProblem): FivePatch {
  const {
    L,
    p: x,
    r: y,
    r1,
    askRadius,
  } = facts(p, "L", "p", "r", "r1", "askRadius");
  const r2 = L - r1;
  const k = 4 * L * L - (x + y) ** 2;
  const cosT = q(x + y, 2 * L);
  const sinT = surdTex(surd(0, 1, k, 2 * L));
  const steps = [
    `두 식을 변끼리 빼면 $${2 * L * (y - x)}\\cos\\theta=${y * y - x * x}$이므로 $\\cos\\theta=${qTex(cosT)}$`,
    `$r^{2}=${L}^{2}+${x}^{2}-${2 * L * x}\\times ${qTex(cosT)}=${r1 * r1}$이므로 $r=${r1}$이고, $\\sin\\theta=\\sqrt{1-\\left(${qTex(cosT)}\\right)^{2}}=${sinT}$`,
  ];
  if (askRadius) {
    /** 길이 ÷ (2 sinθ) */
    const over = (side: number) => surdTex(surd(0, side * L, k, k));
    return {
      branch: "반지름의 길이",
      content: [
        "그림과 같이 점 $\\mathrm{O}$를 중심으로 하는 원 $C_{1}$과 원 $C_{1}$의 외부의 점 $\\mathrm{P}$가 있다. 두 점 $\\mathrm{O}$, $\\mathrm{P}$를 지나는 원 $C_{2}$가 원 $C_{1}$과 만나는 두 점을 $\\mathrm{A}$, $\\mathrm{B}$라 하자.",
        `$\\overline{\\mathrm{OP}}=${L}$, $\\overline{\\mathrm{PA}}=${x}$, $\\overline{\\mathrm{PB}}=${y}$일 때, 원 $C_{2}$의 반지름의 길이를 구하시오.`,
      ].join(" "),
      mistakes: [
        [over(2 * r1), "사인법칙에서 지름의 길이를 반지름의 길이로 보았다"],
        [over(L), "사인법칙에서 각 APO의 대변을 선분 OP로 보았다"],
        [over(x), "사인법칙에서 각 APO의 대변을 선분 PA로 보았다"],
        [q(r1 * L, x + y), "사인법칙에 사인 대신 코사인의 값을 넣었다"],
        [r1, "원 C_1의 반지름의 길이를 답했다"],
      ],
      solution: [
        "$\\overline{\\mathrm{OA}}=\\overline{\\mathrm{OB}}$이고 원 $C_{2}$에서 길이가 같은 현에 대한 원주각의 크기는 같으므로 $\\angle \\mathrm{APO}=\\angle \\mathrm{BPO}$이다. 이 각의 크기를 $\\theta$라 하자.",
        `원 $C_{1}$의 반지름의 길이를 $r$이라 하면 두 삼각형 $\\mathrm{AOP}$, $\\mathrm{BOP}$에서 코사인법칙에 의하여 $r^{2}=${L}^{2}+${x}^{2}-${2 * L * x}\\cos\\theta$, $r^{2}=${L}^{2}+${y}^{2}-${2 * L * y}\\cos\\theta$`,
        ...steps,
        `원 $C_{2}$의 반지름의 길이를 $R$이라 하면 삼각형 $\\mathrm{AOP}$에서 사인법칙에 의하여 $\\dfrac{${r1}}{\\sin\\theta}=2R$`,
        `따라서 $R=\\dfrac{${r1}}{2}\\div ${sinT}=${p.answer.slice(1)}`,
      ].join("\n"),
      figureSpec: twoCircleFigure(p),
    };
  }
  const lines = p.solution.split("\n");
  if (lines.length !== 6 || !lines[2]!.startsWith("두 식을 연립하면"))
    throw new Error("해설의 줄이 예상과 다르다");
  /** 길이 ÷ (2 sinθ) 꼴의 비 — side·sinθ/base */
  const part = (side: number, base: number) =>
    surdTex(surd(0, side, k, 2 * L * base));
  return {
    branch: "사인값",
    mistakes: [
      [part(1, 1), "구하는 각의 크기를 θ와 같다고 보았다"],
      [part(x, r1), "선분 O_2D의 길이 대신 선분 O_2A의 길이를 넣었다"],
      [part(r2, L), "사인법칙에서 θ의 대변을 선분 O_1O_2로 보았다"],
      [qMul(q(r2, r1), cosT), "sin θ의 값 대신 cos θ의 값을 넣었다"],
      [q(r2, r1), "sin θ를 곱하지 않고 두 변의 비를 답했다"],
    ],
    solution: [
      lines[0]!,
      lines[1]!,
      ...steps,
      `${lines[3]}이고, ${lines[4]}`,
      lines[5]!,
    ].join("\n"),
  };
}

// ── AL-044 지수의 역수 ──
function reciprocalExponents(p: HighProblem): FivePatch {
  if (fact(p, "mode") === 0) {
    const bs = read(
      /\$(\d+)\^\{x\}=(\d+)\^\{y\}=(\d+)\^\{z\}=\d+\$/,
      p.content,
    ).map(Number);
    const [expo] = read(/일 때, \$\d+\^\{(.*)\}\$의 값/, p.content) as [string];
    const es = [...expo.matchAll(/([+-]?)\\frac\{(\d+)\}\{[xyz]\}/g)].map(
      (m) => (m[1] === "-" ? -1 : 1) * Number(m[2]),
    );
    if (es.length !== 3) throw new Error("지수를 못 읽었다");
    const of = (
      base: readonly number[],
      e: readonly number[],
      pow: (b: number, n: number) => number = (b, n) => b ** n,
    ) =>
      base.reduce<Q>((acc, b, i) => {
        const x = q(pow(b, Math.abs(e[i]!)));
        return e[i]! > 0 ? qMul(acc, x) : qDiv(acc, x);
      }, q(1));
    const answer = of(bs, es);
    const xyz = ["x", "y", "z"];
    const all: [Q, string][] = [
      [
        of(bs, es, (b, n) => b * n),
        "분자의 수를 지수로 올리지 않고 밑에 곱했다",
      ],
      [of(bs, es.map(Math.sign)), "분자의 수를 모두 1로 보았다"],
    ];
    const big = es.flatMap((e, i) => (Math.abs(e) > 1 ? [i] : []));
    if (big.length > 1)
      for (const i of big)
        all.push([
          of(
            bs,
            es.map((e, j) => (j === i ? Math.sign(e) : e)),
          ),
          `${xyz[i]}가 분모인 항의 분자를 1로 보았다`,
        ]);
    for (const [i, j] of [
      [1, 2],
      [0, 1],
      [0, 2],
    ] as const) {
      const swapped = [...bs];
      [swapped[i], swapped[j]] = [bs[j]!, bs[i]!];
      all.push([
        of(swapped, es),
        `${xyz[i]}와 ${xyz[j]}에 대응하는 밑을 서로 바꾸어 넣었다`,
      ]);
    }
    const terms = es.map((e, i) => bs[i]! ** Math.abs(e));
    const plus = terms.filter((_, i) => es[i]! > 0);
    if (plus.length > 1) {
      const minus = terms.filter((_, i) => es[i]! < 0);
      all.push([
        q(
          plus.reduce((s, x) => s + x, 0),
          minus.reduce((s, x) => s * x, 1),
        ),
        "지수의 덧셈을 거듭제곱의 곱셈이 아니라 덧셈으로 바꾸었다",
      ]);
    }
    all.push([qDiv(q(1), answer), "곱할 수와 나눌 수를 서로 바꾸었다"]);
    return { branch: "거듭제곱의 값", mistakes: nearFirst(answer, all) };
  }
  const { a, t } = facts(p, "a", "t");
  const [A] = read(/^\$(\d+)\^\{x\}/, p.content).map(Number) as [number];
  const [g] = read(/=(\d+)\^\{\\frac/, p.solution).map(Number) as [number];
  const B = q(a * g ** t, A);
  const AB = qMul(q(A), B);
  const list: [Q, string][] = [
    [
      qDiv(AB, q(t)),
      `조건식의 우변 ${t}${eul(String(t))} ${g}의 거듭제곱으로 고치지 않았다`,
    ],
    [
      qDiv(AB, q(g * t)),
      `${g}의 ${t}제곱을 ${g}${gwa(String(g))} ${t}의 곱으로 셈했다`,
    ],
    [
      qSub(qAdd(q(A), B), q(t)),
      "역수의 덧셈과 뺄셈을 밑의 덧셈과 뺄셈으로 옮겼다",
    ],
    ...(B.d === 1
      ? []
      : ([
          [
            qDiv(qMul(q(A), q(B.n)), q(g ** t)),
            "분수인 밑의 분모를 빠뜨리고 셈했다",
          ],
          [qDiv(qDiv(q(A), B), q(g ** t)), "분수인 밑을 곱하지 않고 나누었다"],
          [qDiv(q(A), q(g ** t)), "분수인 밑을 곱하는 것을 빠뜨렸다"],
        ] as [Q, string][])),
    [
      qDiv(AB, q(g)),
      `조건식의 우변 ${t}${eul(String(t))} 지수로 쓰지 않고 ${g}로만 나누었다`,
    ],
    [AB, "조건식의 우변을 쓰지 않고 두 밑의 곱을 답했다"],
    [
      qSub(qAdd(q(A), B), q(g ** t)),
      `두 밑을 곱하지 않고 더한 뒤 ${g ** t}${eul(String(g ** t))} 뺐다`,
    ],
    [qMul(AB, q(g ** t)), "a로 나눈 식에서 우변을 나누지 않고 곱했다"],
  ];
  return {
    branch: "밑 구하기",
    // 답이 자연수인 물음이라 자연수인 오답을 먼저 쓴다
    mistakes: nearFirst(q(a), [
      ...list.filter(([x]) => x.d === 1 && x.n > 0),
      ...list.filter(([x]) => x.d !== 1 && x.n > 0),
    ]),
  };
}

// ── CA-044 극한의 성질 참거짓 ──
/** 거짓인 ㄷ 하나만 알면 정답만 남던 v113의 보기를 바꾼다 */
function limitChoices(p: HighProblem, variant: number) {
  if (variant !== 113) return {};
  const lines = [
    "① ㄱ, ㄴ",
    "② ㄴ, ㄹ",
    "③ ㄱ, ㄴ, ㄹ",
    "④ ㄱ, ㄷ, ㄹ",
    "⑤ ㄱ, ㄴ, ㄷ, ㄹ",
  ];
  if (!p.content.includes(`\n${p.answer} ㄱ, ㄴ, ㄹ\n`))
    throw new Error("CA-044: 옳은 것이 ㄱ, ㄴ, ㄹ이 아니다");
  return {
    content: `${p.content.split("\n①")[0]}\n${lines.join("\n")}`,
    answer: "③",
  };
}

function limitProperties(p: HighProblem, variant: number): FivePatch {
  const asked = new Map(
    p.content
      .split("\n")
      .flatMap((l) => (/^[ㄱ-ㅎ]\. /.test(l) ? [[l[0]!, l] as const] : [])),
  );
  const [lim, c] = read(/(\\lim_\{x\\to ([^}]*)\})/, p.content) as [
    string,
    string,
  ];
  const abs = "|f(x)|";
  const sq = "\\{f(x)\\}^{2}";
  const lines = p.solution.split("\n").map((line) => {
    if (line.startsWith("따라서"))
      return line.replace("알맞은 것은", "옳은 것은");
    const text = asked.get(line[0]!);
    if (!text) throw new Error(`보기에 없는 해설 줄: ${line}`);
    const isAbs = text.includes(abs);
    if (line.includes(`$${sq}=${abs}=1$`))
      return line.replace(`$${sq}=${abs}=1$`, () => `$${isAbs ? abs : sq}=1$`);
    if (line.includes("\\alpha^{2}")) {
      const head = `${line.slice(0, 3)}$${lim} f(x)=\\alpha$라 하자. `;
      return isAbs
        ? `${head}$x$의 값이 $${c}$에 충분히 가까울 때, $\\alpha>0$이면 $|f(x)|=f(x)$, $\\alpha<0$이면 $|f(x)|=-f(x)$이고, $\\alpha=0$이면 $|f(x)|$의 값도 $0$에 한없이 가까워진다. 즉 $${lim} |f(x)|=|\\alpha|$로 극한값이 존재한다.`
        : `${head}$${lim} ${sq}=${lim} f(x)\\times ${lim} f(x)=\\alpha^{2}$이므로 극한값이 존재한다.`;
    }
    const half =
      /^(.\. )(\$f\(x\)=\\dfrac\{1\}\{2\}[^$]*\$), (\$g\(x\)=\\dfrac\{1\}\{2\}[^$]*\$)(.*)$/.exec(
        line,
      );
    if (half) {
      const forF = new RegExp(
        `${/lim_\{x\\to [^}]*\} f\(x\)\$의 값도/.source}`,
      );
      return `${half[1]}${forF.test(text) ? half[2] : half[3]}${half[4]}`;
    }
    return line;
  });
  return {
    branch: "보기 고르기",
    mistakes: "built-in",
    ...limitChoices(p, variant),
    solution: lines.join("\n"),
  };
}

export const BOOK: FiveBook = {
  "AL-006": {
    section: "등비수열의 합",
    patch: savings,
    drop: {
      3: "v0과 이율 · 기간이 같고 적립금만 다르다",
      7: "v6과 이율 · 기간이 같고 적립금만 다르다",
      8: "v0과 이율 · 기간이 같고 적립금만 다르다",
    },
    extra: [102, 107, 113],
  },
  "AL-011": {
    section: "지수함수의 최대최소",
    patch: quadExponent,
    drop: {
      4: "v1과 지수가 같고 정의역이 축에 대하여 대칭이라 t의 범위와 묻는 것(Mm)이 같다",
      6: "v2와 정의역 · 밑 · 묻는 것이 같고 지수의 상수항만 다르다",
      8: "v1과 지수가 같고 정의역이 축에 대하여 대칭이라 t의 범위를 구하는 풀이가 같다",
    },
    extra: [100, 106],
  },
  "AL-012": { section: "지수함수의 뜻과 그래프", patch: movedExponential },
  "AL-013": {
    section: "삼각함수의 그래프(3)",
    patch: trigGraph,
    drop: { 4: "v0의 그래프를 아래로 6만큼 옮긴 것뿐이다" },
    extra: [103],
  },
  "AL-018": {
    section: "등차수열의 합",
    patch: maxSum,
    drop: {
      6: "v4와 같은 수열(첫째항 22, 공차 -4)이다",
      7: "v0과 같은 수열(첫째항 44, 공차 -3)이다",
    },
    extra: [103, 105],
  },
  "AL-022": {
    section: "로그의 성질(2)",
    patch: logInTwoLetters,
    drop: { 3: "v2와 주어진 두 식이 같아 해설의 앞 두 줄이 같다" },
    extra: [110],
  },
  "AL-030": { section: "거듭제곱근의 성질과 계산", patch: radicalChoice },
  "AL-040": {
    section: "사인법칙과 코사인법칙",
    patch: tangentCircles,
    drop: {
      7: "v2의 길이를 1.5배 한 것이고 답까지 같다",
      11: "v6의 길이를 두 배 한 것이고 답까지 같다",
      12: "v6의 길이를 두 배 한 것이라 각을 구하는 데까지 풀이가 같다",
    },
    extra: [118],
  },
  "AL-044": { section: "지수법칙의 응용", patch: reciprocalExponents },
  "CA-044": {
    section: "함수의 극한값의 계산",
    patch: limitProperties,
    drop: {
      7: "v3과 보기 넷 가운데 셋(합과 곱, 몫, 절댓값)이 같다",
      9: "v4와 보기 넷 가운데 셋(곱, 대소, 차)이 같고 옳은 것도 같다",
    },
    extra: [110, 113],
  },
};
