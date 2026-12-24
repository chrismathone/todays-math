/**
 * 다섯 과목 새 판 — 확률과 통계 둘째 묶음(경우의 수 · 확률 · 확률분포 · 표본평균 13유형).
 *
 * 오답은 모두 처음 판의 `facts` 와 발문에서 읽은 수로 셈한다.
 */
import { nCr, nPr, sum } from "../../h1Perm";
import { eul, eun, gwa, ro } from "../../josa";
import { type Q, q, qAdd, qEq, qMul, qSub, qValue } from "../../numbers";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
  type Wrongs,
} from "./shared";

type Pair = readonly [value: Q | number, why: string];

const range = (lo: number, hi: number): number[] =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
const nHr = (n: number, r: number): number =>
  r < 0 ? 0 : r === 0 ? 1 : n < 1 ? 0 : nCr(n + r - 1, r);
const facts = (p: HighProblem, ...names: string[]): number[] =>
  names.map((k) => fact(p, k));
const val = (x: Q | number): number => (typeof x === "number" ? x : qValue(x));

/** 0 과 1 사이의 확률만 남기고, 정답과 열 배 넘게 먼 값은 뒤로 돌린다. */
function probs(ans: Q, list: readonly Pair[]): Wrongs {
  return nearFirst(
    qValue(ans),
    list.filter(([x]) => val(x) > 0 && val(x) < 1),
  );
}
/** 양의 정수만 남기고, 정답과 열 배 넘게 먼 값은 뒤로 돌린다. */
function counts(ans: number, list: readonly Pair[]): Wrongs {
  return nearFirst(
    ans,
    list.filter(([x]) => Number.isSafeInteger(val(x)) && val(x) > 0),
  );
}
function nearFirst(ans: number, list: readonly Pair[]): Wrongs {
  const far = ([x]: Pair) => val(x) > 10 * ans || val(x) < ans / 10;
  return [...list.filter((m) => !far(m)), ...list.filter(far)] as Wrongs;
}
/** 처음 판의 글을 갈아 끼운다 — 찾는 글이 없으면 던진다. */
function swap(text: string, from: string | RegExp, to: string): string {
  const next = text.replace(from, () => to);
  if (next === text) throw new Error(`갈아 끼울 글이 없다: ${from}`);
  return next;
}
const answerInt = (p: HighProblem): number => Number(p.answer.slice(1, -1));

// ── PS-005 네 수의 합과 두 수의 대소 ──
function equationSolutions(p: HighProblem): FivePatch {
  const [kind, n, natural] = facts(p, "kind", "n", "natural") as [
    number,
    number,
    number,
  ];
  const s = natural ? n - 4 : n; // 1 씩 뺀 뒤의 합
  const all = nHr(4, s);
  const each = range(0, Math.floor(s / 2)).map((k) => s - 2 * k + 1);
  const same = sum(each);
  const [name, low] = [natural ? "자연수" : "음이 아닌 정수", natural ? 1 : 0];
  if (kind !== 1) throw new Error("PS-005: 다른 두 수를 묻는 발문만 고친다");
  return {
    branch: `두 수가 다르다, ${name}`,
    mistakes: counts(all - same, [
      [same, "두 수가 같은 순서쌍의 개수를 답했다"],
      [all, "조건 (나)를 빠뜨렸다"],
      [(all - same) / 2, "두 수 가운데 한쪽이 더 큰 경우만 세었다"],
      [all - each[0]!, `두 수가 모두 ${low}인 경우만 뺐다`],
      [all - sum(each.slice(1)), `두 수가 모두 ${low}인 경우를 빼지 않았다`],
    ]),
  };
}

// ── PS-006 확률분포표의 빈칸 — 빈칸 모두의 확률을 묻던 두 발문을 일부만 묻게 한다 ──
function missingProbability(p: HighProblem, variant: number): FivePatch {
  const ask = p.content.split("\n").slice(0, 2);
  const D = fact(p, "D");
  const a = q(fact(p, "A"), D);
  const note = "(단, $a$는 상수이다.)";
  const lines = p.solution.split("\n").slice(0, 2);
  if (variant === 3) {
    // 7/10 · a · 2a
    const known = qSub(q(1), qMul(q(3), a));
    const ans = qMul(q(2), a);
    return {
      branch: "빈칸 하나의 확률",
      content: [...ask, `$\\mathrm{P}(X=8)$의 값을 구하시오. ${note}`].join(
        "\n",
      ),
      answer: `$\\dfrac{${ans.n}}{${ans.d}}$`,
      solution: [
        ...lines,
        `따라서 $\\mathrm{P}(X=8)=2a=2\\times \\dfrac{${a.n}}{${a.d}}=\\dfrac{${ans.n}}{${ans.d}}$`,
      ].join("\n"),
      mistakes: probs(ans, [
        [a, "a의 값을 그대로 답했다"],
        [qMul(q(3), a), "빈칸 두 개의 확률의 합을 답했다"],
        [qMul(q(3, 2), a), "두 빈칸의 확률이 같다고 보고 합을 2로 나누었다"],
        [qMul(q(6), a), "3a의 값을 a의 값으로 잘못 썼다"],
        [known, "표에 적힌 확률을 그대로 답했다"],
      ]),
    };
  }
  if (variant === 5) {
    // 3/5 · a · a
    const known = qSub(q(1), qMul(q(2), a));
    const ans = qAdd(known, a);
    const tex = (x: Q) => `\\dfrac{${x.n}}{${x.d}}`;
    return {
      branch: "표에 적힌 확률과 빈칸의 합",
      content: [...ask, `$\\mathrm{P}(X\\le 4)$의 값을 구하시오. ${note}`].join(
        "\n",
      ),
      answer: `$${tex(ans)}$`,
      solution: [
        ...lines,
        `따라서 $\\mathrm{P}(X\\le 4)=\\mathrm{P}(X=3)+\\mathrm{P}(X=4)=${tex(known)}+${tex(a)}=${tex(ans)}$`,
      ].join("\n"),
      mistakes: probs(ans, [
        [known, "X=4일 때의 확률을 더하지 않았다"],
        [
          qMul(q(2), a),
          "부등호의 방향을 반대로 보아 X가 4 이상일 확률을 구했다",
        ],
        [a, "a의 값을 그대로 답했다"],
        [
          qAdd(known, qMul(q(1, 2), known)),
          "두 빈칸의 합을 1에서 빼지 않고 표에 적힌 확률과 같다고 놓았다",
        ],
      ]),
    };
  }
  throw new Error("PS-006: 고칠 발문이 아니다");
}

// ── PS-008 대소와 홀짝의 조건이 있는 함수 ──
function monotoneParity(p: HighProblem): FivePatch {
  const [mode, m, k, even] = facts(p, "mode", "m", "k", "even") as [
    number,
    number,
    number,
    number,
  ];
  const first = mode === 0;
  const r = m - 2;
  const rows = range(1, k)
    .map((v) => ({
      other: range(1, k).filter(
        (w) => (first ? w <= v : w >= v) && ((v + w) % 2 === 0) === !!even,
      ).length,
      room: first ? k - v + 1 : v,
    }))
    .filter((x) => x.other > 0);
  const ans = sum(rows.map((x) => x.other * nHr(x.room, r)));
  if (ans !== answerInt(p)) throw new Error("PS-008: 정답이 다르다");
  const all = nHr(k, m);
  const [near, far] = first ? ["f(2)", "f(1)"] : [`f(${m - 1})`, `f(${m})`];
  const end = first ? 1 : k;
  const lines = p.solution.split("\n");
  // 홀수일 때 끝값 하나는 짝이 없어 표에서 빠진다 — 그 까닭을 적는다.
  if (!even)
    lines.splice(
      2,
      0,
      `$${near}=${end}$이면 $${far}=${end}$뿐이라 합이 짝수이므로 조건을 만족시키지 않는다.`,
    );
  return {
    branch: `${first ? "처음" : "마지막"} 두 함숫값의 합이 ${even ? "짝수" : "홀수"}`,
    solution: lines.join("\n"),
    mistakes: counts(ans, [
      [all - ans, `두 함숫값의 합이 ${even ? "홀수" : "짝수"}인 경우를 세었다`],
      [all, "조건 (나)를 빠뜨렸다"],
      [
        sum(rows.map((x) => nHr(x.room, r))),
        `${near}의 값마다 ${far}의 값의 개수를 곱하지 않았다`,
      ],
      [
        sum(rows.map((x) => x.other * (r > x.room ? 0 : nCr(x.room, r)))),
        "나머지 함숫값을 중복을 허용하지 않고 골랐다",
      ],
      [all / 2, "합이 짝수인 경우와 홀수인 경우의 수가 같다고 보았다"],
      [
        sum(rows.map((x) => x.other * x.room ** r)),
        "나머지 함숫값의 대소를 생각하지 않고 중복순열로 세었다",
      ],
      [
        sum(rows.map((x) => x.other * nHr(x.room - 1, r))),
        `나머지 함숫값이 ${near}와 같은 경우를 빠뜨렸다`,
      ],
    ]),
  };
}

// ── PS-012 중복조합과 중복순열의 계산 ──
function repeatedSymbols(p: HighProblem): FivePatch {
  const [mode, n, r, a, b] = facts(p, "mode", "n", "r", "a", "b") as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (mode !== 1) throw new Error("PS-012: 뺄셈 발문만 고친다");
  const [h, pi] = [nHr(n, r), a ** b];
  const [big, small] = [Math.max(n, r), Math.min(n, r)];
  /** `4H7을 7C4로 셈했다` */
  const as = (s: string) =>
    `${n}H${r}${eul(String(r))} ${s}${ro(s.slice(-1))} 셈했다`;
  return {
    branch: "중복순열의 수에서 중복조합의 수를 뺀다",
    mistakes: counts(pi - h, [
      [pi - nCr(big, small), as(`${big}C${small}`)],
      [pi + h, "빼야 할 두 수를 더했다"],
      ...(r <= n
        ? ([[pi - nPr(n, r), as(`${n}P${r}`)]] as const)
        : ([
            [
              pi - nHr(n, r - n),
              `${n}종류를 모두 적어도 하나씩 택한다고 보고 ${as(`${n}H${r - n}`)}`,
            ],
          ] as const)),
      [pi - nHr(r, n), as(`${r}H${n}`)],
      [
        b ** a - h,
        `중복순열에서 밑과 지수를 바꾸어 ${b}의 ${a}제곱으로 셈했다`,
      ],
    ]),
  };
}

// ── PS-016 뽑은 수의 합이 배수일 확률 ──
function cardSumMultiple(p: HighProblem): FivePatch {
  const [N, m, draw, good] = facts(p, "N", "m", "draw", "good") as [
    number,
    number,
    number,
    number,
  ];
  const total = nCr(N, draw);
  const size = range(0, m - 1).map(
    (c) => range(1, N).filter((v) => v % m === c).length,
  );
  const c2 = (x: number) => (x < 2 ? 0 : nCr(x, 2));
  const c3 = (x: number) => (x < 3 ? 0 : nCr(x, 3));
  const ans = q(good, total);
  if (draw === 3) {
    const same = size.map(c3);
    const mixed = size[0]! * size[1]! * size[2]!;
    return {
      branch: "세 수의 합",
      mistakes: probs(ans, [
        [q(mixed, total), "세 수의 나머지가 모두 같은 경우를 빠뜨렸다"],
        [
          q(mixed + same[0]!, total),
          "나머지가 모두 1인 경우와 모두 2인 경우를 빠뜨렸다",
        ],
        [
          q(sum(same) + sum(size), total),
          "나머지가 서로 다른 세 수를 고르는 경우의 수를 곱하지 않고 더했다",
        ],
        [qSub(q(1), ans), `합이 ${m}의 배수가 아닐 확률을 구했다`],
        [q(sum(same), total), "세 수의 나머지가 서로 다른 경우를 빠뜨렸다"],
      ]),
    };
  }
  /** 나머지마다 수의 개수가 `s` 일 때, 합이 배수가 되는 경우의 수 — [같은 나머지, 다른 나머지] */
  const cases = (
    s: readonly number[],
  ): [zero: number, half: number, diff: number] => [
    c2(s[0]!),
    m % 2 === 0 ? c2(s[m / 2]!) : 0,
    sum(range(1, Math.ceil(m / 2) - 1).map((i) => s[i]! * s[m - i]!)),
  ];
  const [zero, half, diff] = cases(size);
  if (zero + half + diff !== good) throw new Error("PS-016: 정답이 다르다");
  const even = sum(cases(size.map(() => Math.floor(N / m))));
  return {
    branch: `두 수의 합이 ${m}의 배수`,
    mistakes: probs(ans, [
      [q(diff + half, total), `두 수가 모두 ${m}의 배수인 경우를 빠뜨렸다`],
      [
        q(good + diff, total),
        "나머지가 서로 다른 두 수를 고르는 경우를 차례를 바꾸어 두 번 세었다",
      ],
      [
        q(even, total),
        `나머지마다 수가 ${Math.floor(N / m)}개씩 있다고 보았다`,
      ],
      ...(half
        ? ([
            [q(zero + diff, total), `나머지가 모두 ${m / 2}인 경우를 빠뜨렸다`],
          ] as const)
        : []),
      [q(zero, total), `두 수가 모두 ${m}의 배수인 경우만 세었다`],
      [qSub(q(1), ans), `합이 ${m}의 배수가 아닐 확률을 구했다`],
    ]),
  };
}

// ── PS-017 치역의 크기와 대소 조건이 있는 함수를 고를 확률 ──
type NewCondition = Omit<FivePatch, "content" | "solution"> & {
  condition: string;
  /** 해설의 가운데 줄 */
  steps: readonly string[];
};
/** 공역의 크기만 다른 되풀이(v3 · v2 · v1 · v4)를 가르려고 조건 (나)를 바꾼 발문 */
const NEW_CONDITION: Readonly<Record<number, NewCondition>> = {
  6: {
    condition: "함수 $f$의 치역의 모든 원소의 합은 홀수이다.",
    branch: "치역의 원소의 합",
    answer: "$\\dfrac{1}{4}$",
    steps: [
      "함수 $f$의 개수는 ${}_{6}\\Pi_{3}=6^{3}=216$이다.",
      "치역의 두 원소의 합이 홀수이려면 하나는 홀수, 다른 하나는 짝수이어야 하므로 치역이 될 $2$개의 원소를 고르는 경우의 수는 $3\\times 3=9$이다.",
      "$3$개의 원소를 고른 $2$개의 값에 빠짐없이 대응시키는 경우의 수는 $2^{3}-2=6$이다.",
      "조건을 만족시키는 함수의 개수는 $9\\times 6=54$이다.",
      "따라서 구하는 확률은 $\\dfrac{54}{216}=\\dfrac{1}{4}$",
    ],
    mistakes: [
      [q(15 * 6, 216), "조건 (나)를 빠뜨렸다"],
      [q(6 * 6, 216), "치역의 원소의 합이 짝수인 경우를 세었다"],
      [q(9 * 8, 216), "함숫값이 모두 같은 경우를 빼지 않았다"],
      [q(18 * 6, 216), "치역이 될 두 값을 순서까지 생각하여 골랐다"],
    ],
  },
  9: {
    condition: "$f(1)=f(2)<f(4)$",
    branch: "두 함숫값이 같다",
    answer: "$\\dfrac{6}{125}$",
    difficulty: "심화하",
    steps: [
      "함수 $f$의 개수는 ${}_{5}\\Pi_{4}=5^{4}=625$이고, 치역이 될 $3$개의 원소를 고르는 경우의 수는 ${}_{5}\\mathrm{C}_{3}=10$이다.",
      "$f(1)=f(2)$이므로 치역의 원소가 $3$개이려면 $f(1)$, $f(3)$, $f(4)$의 값이 모두 달라야 하고, 고른 세 값을 하나씩 대응시키는 경우의 수는 $3!=6$이다.",
      "이 가운데 $f(1)$과 $f(4)$의 값을 서로 바꾸면 $f(1)<f(4)$인 경우와 $f(1)>f(4)$인 경우가 하나씩 짝 지어지므로, $f(1)<f(4)$인 경우의 수는 $\\dfrac{6}{2}=3$이다.",
      "조건을 만족시키는 함수의 개수는 $10\\times 3=30$이다.",
      "따라서 구하는 확률은 $\\dfrac{30}{625}=\\dfrac{6}{125}$",
    ],
    mistakes: [
      [q(60, 625), "f(1)<f(4)라는 조건을 쓰지 않았다"],
      [q(50, 625), "조건 (가)를 빠뜨렸다"],
      [q(150, 625), "f(1)=f(2)라는 조건을 쓰지 않고 f(2)<f(4)만 썼다"],
      [q(10, 625), "세 값의 크기의 순서가 하나로 정해진다고 보았다"],
    ],
  },
  10: {
    condition: "함수 $f$의 치역의 원소 중 가장 큰 수는 $4$이다.",
    branch: "치역의 가장 큰 수",
    answer: "$\\dfrac{1}{12}$",
    difficulty: "심화하",
    steps: [
      "함수 $f$의 개수는 ${}_{6}\\Pi_{4}=6^{4}=1296$이다.",
      "치역은 $4$와 $1$, $2$, $3$ 중 서로 다른 $2$개로 이루어지므로 치역을 정하는 경우의 수는 ${}_{3}\\mathrm{C}_{2}=3$이다.",
      "$4$개의 원소를 정한 $3$개의 값에 빠짐없이 대응시키는 경우의 수는 두 값만 쓰는 경우와 한 값만 쓰는 경우를 빼면 $3^{4}-3\\times (2^{4}-2)-3=36$이다.",
      "조건을 만족시키는 함수의 개수는 $3\\times 36=108$이다.",
      "따라서 구하는 확률은 $\\dfrac{108}{1296}=\\dfrac{1}{12}$",
    ],
    mistakes: [
      [q(4 * 36, 1296), "치역의 원소가 모두 4 이하인 경우를 세었다"],
      [
        q(10 * 36, 1296),
        "4가 아닌 두 원소를 4보다 큰 수까지 넣은 5개에서 골랐다",
      ],
      [q(3 * 81, 1296), "치역의 원소가 3개보다 적은 경우를 빼지 않았다"],
      [q(36, 1296), "치역을 정하는 경우의 수를 곱하지 않았다"],
    ],
  },
  13: {
    condition: "$f(1)+f(2)=7$",
    branch: "두 함숫값의 합",
    answer: "$\\dfrac{1}{54}$",
    steps: [
      "함수 $f$의 개수는 ${}_{6}\\Pi_{4}=6^{4}=1296$이다.",
      "$f(1)+f(2)=7$을 만족시키는 순서쌍 $(f(1), f(2))$는 $(1, 6), (2, 5), (3, 4), (4, 3), (5, 2), (6, 1)$의 $6$개이고, 두 값은 서로 다르다.",
      "치역의 원소가 $2$개이므로 $f(3)$, $f(4)$의 값은 각각 $f(1)$, $f(2)$의 값 중 하나이고, 그 경우의 수는 $2^{2}=4$이다.",
      "조건을 만족시키는 함수의 개수는 $6\\times 4=24$이다.",
      "따라서 구하는 확률은 $\\dfrac{24}{1296}=\\dfrac{1}{54}$",
    ],
    mistakes: [
      [q(12, 1296), "합이 7인 두 함숫값의 순서를 바꾼 경우를 세지 않았다"],
      [q(42, 1296), "치역의 두 원소의 합이 7인 함수를 모두 세었다"],
      [q(6, 1296), "f(3), f(4)의 값을 정하는 경우의 수를 곱하지 않았다"],
      [q(6 * 36, 1296), "조건 (가)를 빠뜨렸다"],
    ],
  },
};
function randomFunction(p: HighProblem, variant: number): FivePatch {
  const fresh = NEW_CONDITION[variant];
  if (fresh) {
    const { condition, steps, ...rest } = fresh;
    return {
      ...rest,
      content: swap(p.content, /\(나\) .*$/, `(나) ${condition}`),
      solution: steps.join("\n"),
    };
  }
  const [m, r, k, chain, strict] = facts(
    p,
    "m",
    "r",
    "k",
    "chain",
    "strict",
  ) as [number, number, number, number, number];
  const onto = (n: number) =>
    n < r ? 0 : r === 2 ? 2 ** n - 2 : 3 ** n - 3 * (2 ** n - 2) - 3;
  const [tot, eq] = [onto(m), onto(m - 1)];
  const less = (tot - eq) / 2;
  const c = nCr(k, r);
  const total = k ** m;
  const of = (per: number) => q(c * per, total);
  if (chain) {
    const [i, j, l] = read(/f\((\d)\)<f\((\d)\)\\le f\((\d)\)/, p.content) as [
      string,
      string,
      string,
    ];
    const rest = range(1, m).find((v) => ![i, j, l].includes(String(v)))!;
    return {
      branch: "세 함숫값의 대소",
      solution: swap(
        p.solution,
        `세 값을 $f(${i})$, $f(${j})$, $f(${rest})$에 하나씩 대응시키면서 $f(${i})<f(${j})$인 경우의 수는 $\\dfrac{3!}{2}=3$이다.`,
        `세 값을 $f(${i})$, $f(${j})$, $f(${rest})$에 하나씩 대응시키는 $3!$가지에서 $f(${i})$${gwa(`f(${i})`)} $f(${j})$의 값을 서로 바꾸면 $f(${i})<f(${j})$인 경우와 $f(${i})>f(${j})$인 경우가 하나씩 짝 지어진다. 따라서 $f(${i})<f(${j})$인 경우의 수는 $\\dfrac{3!}{2}=3$이다.`,
      ),
      mistakes: probs(of(6), [
        [of(3), `f(${j})=f(${l})인 경우를 빠뜨렸다`],
        [
          of(9),
          `f(${j})=f(${l})인 경우에 f(${i})<f(${j})${eul(`f(${j})`)} 따지지 않고 3!가지로 세었다`,
        ],
        [
          of(4),
          `f(${i})<f(${j})<f(${l})인 경우에 f(${rest})의 값을 정하는 3가지를 곱하지 않았다`,
        ],
        [of(tot), "조건 (나)를 빠뜨렸다"],
      ]),
    };
  }
  const [i, j] = read(/f\((\d)\)(?:<|\\le )f\((\d)\)/, p.content) as [
    string,
    string,
  ];
  const per = strict ? less : less + eq;
  const loose = (r ** m + (strict ? -1 : 1) * r ** (m - 1)) / 2;
  return {
    branch: `두 함숫값의 대소, 치역의 원소 ${r}개`,
    solution: swap(
      p.solution,
      `이고, $f(${i})<f(${j})$인 경우의 수는 $\\dfrac{${tot}-${eq}}{2}=${less}$이다.`,
      `이다.\n나머지 경우에서 $f(${i})$${gwa(`f(${i})`)} $f(${j})$의 값을 서로 바꾸면 $f(${i})<f(${j})$인 경우와 $f(${i})>f(${j})$인 경우가 하나씩 짝 지어지므로, $f(${i})<f(${j})$인 경우의 수는 $\\dfrac{${tot}-${eq}}{2}=${less}$이다.`,
    ),
    mistakes: probs(of(per), [
      [of(tot), "조건 (나)를 빠뜨렸다"],
      strict
        ? [of(less + eq), `f(${i})=f(${j})인 경우까지 넣었다`]
        : [of(less), `f(${i})=f(${j})인 경우를 빠뜨렸다`],
      [
        of(tot / 2),
        `f(${i})=f(${j})인 경우를 따로 세지 않고 전체를 반으로 나누었다`,
      ],
      [
        q(nPr(k, r) * per, total),
        "치역이 될 값을 고르는 경우의 수를 조합이 아니라 순열로 셈했다",
      ],
      [of(loose), `치역의 원소가 ${r}개보다 적은 경우를 빼지 않았다`],
      [q(per, total), "치역이 될 값을 고르는 경우의 수를 곱하지 않았다"],
    ]),
  };
}

// ── PS-018 정규분포의 확률 ──
const dec4 = (v: number): string => `0.${String(v).padStart(4, "0")}`;
function normalProbability(p: HighProblem): FivePatch {
  const [kind, lo] = facts(p, "kind", "lo") as [number, number];
  const table = new Map(
    [...p.content.matchAll(/(\d\.\d)&0\.(\d{4})/g)].map((m) => [
      Math.round(Number(m[1]) * 10),
      Number(m[2]),
    ]),
  );
  const z = Math.abs(lo);
  const t = table.get(z)!;
  // 표에서 바로 옆줄을 잘못 읽는다 — 아래 줄을 먼저 본다.
  const others = [...table.keys()]
    .filter((x) => x !== z)
    .sort((x, y) => Math.abs(x - z) - Math.abs(y - z));
  const row = (x: number) => `표에서 z=${(x / 10).toFixed(1)}의 값을 읽었다`;
  const list: [number, string][] = [];
  if (kind === 3)
    list.push(
      [t, "평균의 한쪽 확률만 구하고 2배 하지 않았다"],
      [5000 + t, "구간의 아래 끝을 생각하지 않고 위 끝 이하일 확률을 구했다"],
      ...others.map((x): [number, string] => [2 * table.get(x)!, row(x)]),
    );
  else if (kind === 2 && lo < 0)
    list.push(
      [t, "표의 값을 0.5에서 빼지 않고 그대로 답했다"],
      [5000 + t, "표의 값을 0.5에서 빼지 않고 더했다"],
      ...others
        .slice(0, 1)
        .map((x): [number, string] => [5000 - table.get(x)!, row(x)]),
      [
        2 * (5000 - t),
        "평균에서 같은 거리만큼 떨어진 양쪽의 확률을 모두 더했다",
      ],
    );
  else throw new Error("PS-018: 고칠 발문이 아니다");
  return {
    branch: kind === 3 ? "평균에 대하여 대칭인 구간" : "한쪽 끝",
    mistakes: list.map(([v, why]): [Wrong, string] => [dec4(v), why]),
  };
}

// ── PS-025 먼저 이기는 사람이 우승하는 경기 ──
function bestOf(p: HighProblem): FivePatch {
  const [need, wonA, wonB, pn, pd] = facts(
    p,
    "need",
    "wonA",
    "wonB",
    "pn",
    "pd",
  ) as [number, number, number, number, number];
  const [a, b] = [need - wonA, need - wonB];
  /** A 가 u 번 이기고 v 번 지는 확률 */
  const w = (u: number, v: number) =>
    q(pn ** u * (pd - pn) ** v, pd ** (u + v));
  const add = (f: (j: number) => Q, upTo: number) =>
    range(0, upTo).reduce((s, j) => qAdd(s, f(j)), q(0));
  const win = (j: number) => qMul(q(nCr(a - 1 + j, j)), w(a, j));
  const ans = add(win, b - 1);
  return {
    branch: `A는 ${a}번, B는 ${b}번 더 이겨야 우승`,
    mistakes: probs(ans, [
      [qSub(q(1), ans), "B가 우승할 확률을 구했다"],
      [win(0), `A가 남은 경기를 ${a}번 연속으로 이기는 경우만 셈했다`],
      [
        add((j) => w(a, j), b - 1),
        "A가 지는 경기의 차례를 정하는 경우의 수를 곱하지 않았다",
      ],
      [
        add((j) => qMul(q(nCr(a + j, j)), w(a, j)), b - 1),
        "A가 마지막 경기를 이겨야 함을 생각하지 않고 세었다",
      ],
      [add(win, b - 2), "마지막 경기까지 가는 경우를 빠뜨렸다"],
      [q(pn, pd), "A가 한 경기에서 이길 확률을 그대로 답했다"],
    ]),
  };
}

// ── PS-027 확률분포에서 표본평균의 확률 ──
const texToQ = (s: string): Q => {
  const m = /^\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(s);
  return m ? q(Number(m[1]), Number(m[2])) : q(Number(s));
};
function sampleMean(p: HighProblem): FivePatch {
  const [n, kind, lo, hi] = facts(p, "n", "kind", "lo", "hi") as [
    number,
    number,
    number,
    number,
  ];
  const [head, body] = read(
    /\}X&(.*?)&\\text\{합계\}\\\\\\hline \\mathrm\{P\}\(X=x\)&(.*?)&1\\end/,
    p.content,
  ) as [string, string];
  const xs = head.split("&").map(Number);
  const ps = body.split("&").map(texToQ);
  if (xs.length !== n || ps.length !== n)
    throw new Error("PS-027: 표가 다르다");
  const ok = (x2: number, edge = true) => {
    const e = edge ? 0 : 1;
    return kind === 0
      ? x2 === 2 * lo
      : kind === 1
        ? x2 >= 2 * lo + e
        : kind === 2
          ? x2 <= 2 * lo - e
          : x2 >= 2 * lo + e && x2 <= 2 * hi - e;
  };
  const at = range(0, n - 1);
  const pairs = (edge = true) =>
    at.flatMap((i) =>
      at.filter((j) => ok(xs[i]! + xs[j]!, edge)).map((j) => [i, j] as const),
    );
  const add = (list: readonly (readonly [number, number])[]) =>
    list.reduce((s, [i, j]) => qAdd(s, qMul(ps[i]!, ps[j]!)), q(0));
  const good = pairs();
  const ans = add(good);
  const single = at
    .filter((i) => ok(2 * xs[i]!))
    .reduce((s, i) => qAdd(s, ps[i]!), q(0));
  if (qEq(single, ans))
    throw new Error("PS-027: 표본평균을 X로 잘못 보아도 정답이 나온다");
  return {
    branch: ["한 값", "이상", "이하", "구간"][kind]!,
    mistakes: probs(ans, [
      [
        add(good.filter(([i, j]) => i <= j)),
        "두 값의 차례가 바뀐 경우를 세지 않았다",
      ],
      [single, "표본평균이 아니라 X가 그 범위에 있을 확률을 구했다"],
      [add(good.filter(([i, j]) => i !== j)), "두 값이 같은 경우를 빠뜨렸다"],
      [
        q(good.length, n * n),
        "모든 순서쌍이 나올 확률이 같다고 보고 개수로만 셈했다",
      ],
      ...(kind
        ? ([
            [add(pairs(false)), "등호가 성립하는 경우를 빠뜨렸다"],
            [qSub(q(1), ans), "조건을 만족시키지 않는 쪽의 확률을 구했다"],
          ] as const)
        : []),
    ]),
  };
}

// ── PS-029 두 표본평균의 확률이 같을 조건 ──
function twoMeans(p: HighProblem): FivePatch {
  const [form, m1, m2, s1, s2, r2, x0] = facts(
    p,
    "form",
    "m1",
    "m2",
    "s1",
    "s2",
    "r2",
    "x0",
  ) as [number, number, number, number, number, number, number];
  // Y 쪽의 z — 방향이 반대이거나(0) 같은 방향의 두 확률의 합이 1 이면(2) 부호가 바뀐다.
  const sign = form === 0 || form === 2 ? -1 : 1;
  const step = (scale: number) => m2 + (sign * (x0 - m1) * scale) / s1;
  const ans = step(s2);
  if (ans !== answerInt(p)) throw new Error("PS-029: 정답이 다르다");
  return {
    branch: [
      "확률이 같다, 방향 반대",
      "확률이 같다, 방향 같음",
      "합이 1, 방향 같음",
      "합이 1, 방향 반대",
    ][form]!,
    solution:
      form === 1
        ? swap(
            p.solution,
            "두 확률이 같고 표준정규분포 곡선은 직선 $z=0$에 대하여 대칭이므로",
            "두 확률이 같고 부등호의 방향이 같으므로",
          )
        : p.solution,
    mistakes: counts(ans, [
      [2 * m2 - ans, "표준화한 값의 부호를 반대로 했다"],
      [
        step(s2 * r2),
        "둘째 표본평균의 표준편차를 구할 때 표본의 크기의 제곱근으로 나누지 않았다",
      ],
      [step(s1), "표준화하지 않고 평균과의 차를 그대로 옮겼다"],
      [step(1), "표준화한 값에 표준편차를 곱하지 않고 평균에 더했다"],
      [m2, "두 확률이 모두 0.5라고 보아 평균을 답했다"],
    ]),
  };
}

// ── PS-032 부분집합의 순서쌍 ──
function subsetPairs(p: HighProblem): FivePatch {
  const [mode, u, k] = facts(p, "mode", "u", "k") as [number, number, number];
  if (mode === 3) return { branch: "세 집합", mistakes: "first" };
  const c = nCr(u, k);
  if (mode === 2) {
    const per = 2 ** k - 2;
    return {
      branch: "서로소인 두 집합",
      solution: swap(
        p.solution,
        "각각 $A$ 또는 $B$ 가운데 하나에만 속하고",
        "각각 $A$와 $B$ 가운데 하나에만 속하고",
      ),
      mistakes: counts(c * per, [
        [c * 2 ** k, "두 집합이 공집합이 아니라는 조건을 빠뜨렸다"],
        [c * (2 ** k - 1), "한 집합이 공집합인 경우만 뺐다"],
        [(c * per) / 2, "두 집합 A, B를 바꾼 것을 같은 것으로 보았다"],
        [per, "합집합의 원소를 고르는 경우의 수를 곱하지 않았다"],
        [c * (3 ** k - 2), "교집합이 공집합이라는 조건을 빠뜨렸다"],
      ]),
    };
  }
  const e = mode === 0 ? u - k : k; // 세 부분 가운데 하나에 넣는 원소의 개수
  const per = 3 ** e - 2 ** e;
  return {
    branch: mode === 0 ? "차집합의 크기" : "합집합의 크기",
    mistakes: counts(c * per, [
      [c * 3 ** e, "조건 (나)를 빠뜨렸다"],
      [c * 2 ** e, "교집합이 공집합인 경우를 세었다"],
      [c * (3 ** e - 1), "교집합이 공집합인 경우를 1가지로 보았다"],
      [per, "조건 (가)의 집합의 원소를 고르는 경우의 수를 곱하지 않았다"],
      [
        c * (4 ** e - 3 ** e),
        "나머지 원소가 조건 (가)의 집합에도 속할 수 있다고 보았다",
      ],
    ]),
  };
}

// ── PS-034 주사위의 눈으로 정한 이차방정식의 근 ──
function diceQuadratic(p: HighProblem): FivePatch {
  const [form, k, kind, n] = facts(p, "form", "k", "kind", "n") as [
    number,
    number,
    number,
    number,
  ];
  if (form === 2) throw new Error("PS-034: 고칠 발문이 아니다");
  // 판별식을 A·a² − B·b 로 놓았을 때 조건에 맞는 순서쌍의 개수
  const hit = (d: (a: number, b: number) => number, eq = kind === 1) =>
    range(1, 6).flatMap((a) =>
      range(1, 6).filter((b) => {
        const v = d(a, b);
        return (v === 0 && eq) || (kind === 2 ? v < 0 : v > 0);
      }),
    ).length;
  const B = form === 0 ? 4 * k : k;
  const real = (a: number, b: number) => a * a - B * b;
  if (hit(real) !== n) throw new Error("PS-034: 정답이 다르다");
  const edge =
    kind === 1
      ? "중근을 가지는 경우를 빠뜨렸다"
      : "중근을 가지는 경우까지 넣었다";
  const flip = [
    "서로 다른 두 실근을 가지지 않을 확률을 구했다",
    "허근을 가질 확률을 구했다",
    "실근을 가질 확률을 구했다",
  ][kind]!;
  return {
    branch: `${form ? "x의 계수 2a" : "x의 계수 a"}, ${["서로 다른 두 실근", "실근", "허근"][kind]}`,
    mistakes: probs(q(n, 36), [
      [q(hit(real, kind !== 1), 36), edge],
      [q(36 - n, 36), flip],
      ...(form === 0
        ? ([
            [
              q(
                hit((a, b) => a * a - k * b),
                36,
              ),
              "판별식에서 상수항에 곱하는 4를 빠뜨렸다",
            ],
            [
              q(
                hit((a, b) => a * a - 2 * k * b),
                36,
              ),
              "판별식에서 4를 곱할 자리에 2를 곱했다",
            ],
            [
              q(
                hit((a, b) => a - B * b),
                36,
              ),
              "판별식에서 x의 계수를 제곱하지 않았다",
            ],
          ] as const)
        : ([
            [
              q(
                hit((a, b) => 4 * a * a - k * b),
                36,
              ),
              "판별식에서 상수항에 곱하는 4를 빠뜨렸다",
            ],
            [
              q(
                hit((a, b) => a * a - 4 * k * b),
                36,
              ),
              "x의 계수의 반을 쓰면서 상수항에는 4를 그대로 곱했다",
            ],
          ] as const)),
    ]),
  };
}

// ── PS-036 크기 차례로 늘어놓은 자연수 ──
function rankOfNumber(p: HighProblem): FivePatch {
  const [kind, B, len, rank, num] = facts(
    p,
    "kind",
    "B",
    "len",
    "rank",
    "num",
  ) as [number, number, number, number, number];
  if (kind === 1) return { branch: "몇 번째 수", mistakes: "first" };
  const zero = kind === 0;
  const first = zero ? B - 1 : B;
  const shorter = range(1, len - 1).map((l) => first * B ** (l - 1));
  const lead = Number(String(num)[0]);
  const word = (l: number) => ["", "한", "두", "세", "네"][l]!;
  return {
    branch: zero ? "0이 있는 숫자, 차례" : "0이 없는 숫자, 차례",
    solution: p.solution.replace("$1$번째 수", "첫 번째 수"),
    mistakes: counts(rank, [
      [
        rank - sum(shorter),
        `${word(len - 1)} 자리 이하의 자연수를 세지 않았다`,
      ],
      ...(zero
        ? ([
            [
              rank + sum(range(1, len - 1).map((l) => B ** (l - 1))),
              `${word(len - 1)} 자리 이하의 자연수에 맨 앞자리가 0인 것까지 넣었다`,
            ],
          ] as const)
        : []),
      [
        rank + B ** (len - 1),
        zero
          ? `${word(len)} 자리 자연수에 맨 앞자리가 0인 것까지 넣었다`
          : `맨 앞자리가 ${lead}보다 작은 수가 아니라 ${lead} 이하인 수를 세었다`,
      ],
      [
        rank - 1,
        `${num}보다 작은 수만 세고 ${num}${eun(String(num))} 세지 않았다`,
      ],
      [rank - shorter[len - 2]!, `${word(len - 1)} 자리 자연수를 세지 않았다`],
    ]),
  };
}

const NO_REPEATED_COMBINATION =
  "치역의 원소가 2개인 함수는 조합과 2의 거듭제곱으로만 세어 중복조합을 쓰지 않는다";

export const BOOK: FiveBook = {
  "PS-005": { section: "중복조합", patch: equationSolutions },
  "PS-006": { section: "확률변수와 확률분포", patch: missingProbability },
  "PS-008": {
    section: "중복조합",
    patch: monotoneParity,
    drop: {
      6: NO_REPEATED_COMBINATION,
      10: NO_REPEATED_COMBINATION,
      11: NO_REPEATED_COMBINATION,
    },
    extra: [108, 118, 119],
  },
  "PS-012": { section: "중복조합", patch: repeatedSymbols },
  "PS-016": {
    section: "확률의 뜻",
    patch: cardSumMultiple,
    drop: { 4: "v1과 수와 물음이 같고 공이 카드로 바뀌었을 뿐이다" },
    shortOnly: {
      2: "나머지가 셋이니 1/3이라고 어림해도 정답이 나온다",
      7: "v2와 풀이와 답이 같고, 1/3이라고 어림해도 정답이 나온다",
    },
    extra: [122],
  },
  "PS-017": { section: "확률의 뜻", patch: randomFunction },
  "PS-018": { section: "정규분포", patch: normalProbability },
  "PS-025": {
    section: "독립시행의 확률",
    patch: bestOf,
    drop: {
      5: "이미 연 v6과 남은 승수 · 확률 · 셈 · 답이 모두 같다",
      7: "이미 연 v6과 남은 승수 · 확률 · 셈 · 답이 모두 같다",
      9: "v2와 종목만 다르고 셈과 답이 같다",
    },
    // v116 은 v127 과 A · B 만 바꾼 같은 상황이다.
    extra: [100, 127],
  },
  "PS-027": {
    section: "모평균과 표본평균",
    patch: sampleMean,
    drop: {
      6: "표본평균을 X로 잘못 보고 구한 확률도 1/2이라 틀린 풀이로 정답이 나온다",
      8: "v6과 셈과 답이 같고, 표본평균을 X로 잘못 보아도 정답이 나온다",
    },
    extra: [100, 117],
  },
  "PS-029": { section: "모평균과 표본평균", patch: twoMeans },
  "PS-032": {
    section: "중복순열",
    patch: subsetPairs,
    drop: {
      8: "v0과 전체집합의 원소만 다르고 셈과 답이 같다",
      9: "v4와 전체집합의 원소만 다르고 셈과 답이 같다",
    },
    extra: [106, 107],
  },
  "PS-034": { section: "확률의 뜻", patch: diceQuadratic },
  "PS-036": {
    section: "중복순열",
    patch: rankOfNumber,
    drop: { 2: "v8과 같은 숫자에서 바로 이웃한 차례를 묻는다" },
    extra: [105],
  },
};
