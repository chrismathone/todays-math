/**
 * 다섯 과목 새 판 — 공통수학2 가운데 집합 · 명제 · 원 · 무리함수 · 역함수 열네 유형.
 *
 * 처음 판의 생성기는 `gap2/common1.ts` · `gap2/common2.ts` 다.
 */
import { nCr } from "../../h1Perm";
import { eul, ro } from "../../josa";
import {
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qSub,
  surd,
  surdTex,
} from "../../numbers";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
  type Wrongs,
} from "./shared";

type Pick = readonly [value: Wrong, why: string];

const facts = (p: HighProblem, ...names: string[]): number[] =>
  names.map((n) => fact(p, n));
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** 셈하지 않고 지워지는 값(부호가 다르거나 크기가 먼 것)을 뒤로 보낸다. 차례는 그대로 둔다. */
function nearFirst(
  answer: number,
  list: readonly (readonly [number, string])[],
  far = 8,
): Wrongs {
  const near = ([v]: readonly [number, string]) =>
    v * answer > 0 && v / answer <= far && v / answer >= 1 / far;
  return [...list.filter(near), ...list.filter((x) => !near(x))];
}
/** 정수인 값을 앞으로 */
const wholeFirst = (list: readonly (readonly [Q, string])[]): Wrongs => [
  ...list.filter(([v]) => v.d === 1),
  ...list.filter(([v]) => v.d !== 1),
];

// ── H1-001 합집합 · 교집합의 원소의 개수 ──
function unionCount(p: HighProblem): FivePatch {
  const [u, a, b, both, out, mode] = facts(
    p,
    "u",
    "a",
    "b",
    "both",
    "out",
    "mode",
  ) as [number, number, number, number, number, number];
  const noCap: Pick =
    u > a + b
      ? [
          u - a - b,
          "합집합의 원소의 개수를 셀 때 교집합의 원소의 개수를 빼지 않았다",
        ]
      : [
          a + b - u,
          "교집합을 생각하지 않고 두 집합의 원소의 개수의 합에서 전체의 개수를 뺐다",
        ];
  const twice: Pick = [
    out + both,
    "합집합의 원소의 개수를 셀 때 교집합의 원소의 개수를 두 번 뺐다",
  ];
  const union: Pick = [
    u - out,
    "합집합의 원소의 개수를 구하고 전체에서 빼지 않았다",
  ];
  return {
    branch: ["교집합을 준 것", "", "교집합의 여집합을 준 것", "신청한 학생"][
      mode
    ]!,
    mistakes:
      mode === 2
        ? [
            noCap,
            [both, "교집합의 원소의 개수를 답했다"],
            twice,
            union,
            [u - a, "집합 A의 여집합의 원소의 개수만 구했다"],
          ]
        : [
            noCap,
            // 큰 쪽의 여집합보다 많을 수 없다 — 그 안에 드는 오답을 하나 더 둔다.
            [
              u - Math.max(a, b),
              mode === 3
                ? `${a > b ? "도자기" : "목공"} 체험을 신청하지 않은 학생의 수를 답했다`
                : `집합 ${a > b ? "A" : "B"}의 여집합의 원소의 개수만 구했다`,
            ],
            twice,
            [u - both, "전체에서 교집합의 원소의 개수를 뺐다"],
            union,
          ],
  };
}

// ── H1-010 같은 집합과의 연산 ──
function sameUnion(p: HighProblem): FivePatch {
  const [u, r, mode] = facts(p, "u", "rest", "mode") as [
    number,
    number,
    number,
  ];
  const [listA, listB] = read(
    /\$A=\\\{([^}]*)\\\}\$, \$B=\\\{([^}]*)\\\}\$/,
    p.content,
  ) as [string, string];
  const [A, B] = [listA, listB].map((s) => s.split(", ").map(Number)) as [
    number[],
    number[],
  ];
  const c = A.filter((x) => B.includes(x)).length;
  const d = u - r;
  if (mode === 2) {
    const k = Number(read(/n\(X\)=(\d+)/, p.content)[0]);
    const list: [number, string][] = [
      [
        nCr(r - c, k - d - c),
        "두 집합에 모두 속하는 원소도 반드시 X에 속해야 한다고 보았다",
      ],
      [
        nCr(u - B.length, k - B.length),
        "집합 B의 원소가 모두 X에 속해야 한다고 보았다",
      ],
      [
        nCr(u - A.length, k - A.length),
        "집합 A의 원소가 모두 X에 속해야 한다고 보았다",
      ],
      [nCr(u, k), "두 합집합이 같다는 조건을 쓰지 않았다"],
      [2 ** r, "집합 X의 원소의 개수 조건을 쓰지 않았다"],
    ];
    return {
      branch: "원소의 개수까지 정한 것",
      mistakes: nearFirst(nCr(r, k - d), list),
    };
  }
  const cup = mode === 0;
  const must = cup ? "반드시 X에 속해야 한다" : "X에 속하지 않아야 한다";
  const all = cup ? "모두 X에 속해야 한다" : "모두 X에 속하지 않아야 한다";
  return {
    branch: cup ? "합집합" : "교집합",
    mistakes: nearFirst(2 ** r, [
      [2 ** (r - c), `두 집합에 모두 속하는 원소도 ${must}고 보았다`],
      [2 ** (u - A.length), `집합 A의 원소는 ${all}고 보았다`],
      [2 ** (u - B.length), `집합 B의 원소는 ${all}고 보았다`],
      [2 ** r - 1, "나머지 원소를 하나도 택하지 않는 경우를 빠뜨렸다"],
      [2 ** d, "한쪽에만 속하는 원소를 자유롭게 택하는 것으로 보았다"],
      [2 * r, "부분집합의 개수를 2의 거듭제곱이 아니라 2와의 곱으로 셈했다"],
      [2 ** (u - c), `두 집합에 모두 속하는 원소만 ${must}고 보았다`],
      [2 ** u, "조건을 쓰지 않고 U의 부분집합을 모두 세었다"],
    ]),
  };
}

// ── H1-017 약수의 집합 사이의 집합 ──
function divisorSets(p: HighProblem): FivePatch {
  const [a, b, mode] = facts(p, "a", "b", "mode") as [number, number, number];
  const count = (n: number) =>
    Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0)
      .length;
  const [nA, nB] = [count(a), count(b)];
  const free = nB - nA;
  const [all, part, sub] = [2 ** nB, 2 ** free, 2 ** nA];
  if (mode === 2)
    return {
      branch: "공통인 원소가 있는 것",
      mistakes: nearFirst(
        all - part,
        [
          [
            all - sub,
            "공통인 원소가 없는 집합의 개수를 A의 부분집합의 개수로 보았다",
          ],
          [nA * part, "A의 원소를 꼭 하나만 갖는 집합을 세었다"],
          [part, "A와 공통인 원소가 없는 집합의 개수를 답했다"],
          [all - 1, "공집합만 빼면 된다고 보았다"],
          [all, "A에 대한 조건을 쓰지 않고 B의 부분집합을 모두 세었다"],
        ],
        10,
      ),
    };
  return {
    branch: mode === 0 ? "A를 포함하는 것" : "A와 서로소인 것",
    mistakes: nearFirst(
      part,
      [
        [sub, "A의 부분집합의 개수를 구했다"],
        [2 * part, "A의 원소를 셀 때 약수 1을 빠뜨렸다"],
        [
          part - 1,
          mode === 0
            ? "X가 A와 같은 경우를 빠뜨렸다"
            : "X가 공집합인 경우를 빠뜨렸다",
        ],
        [part / 2, `B의 원소를 셀 때 ${b} 자신을 빠뜨렸다`],
        [
          2 * free,
          "부분집합의 개수를 2의 거듭제곱이 아니라 2와의 곱으로 셈했다",
        ],
        [free, "자유롭게 택할 수 있는 원소의 개수를 답했다"],
      ],
      10,
    ),
  };
}

// ── H1-066 원소의 합의 최솟값 ──
function minSum(p: HighProblem): FivePatch {
  const [u, k, m, total] = facts(p, "u", "k", "m", "total") as [
    number,
    number,
    number,
    number,
  ];
  const [listA, listB] = read(
    /\$A=\\\{([^}]*)\\\}\$, \$B=\\\{([^}]*)\\\}\$/,
    p.content,
  ) as [string, string];
  const [A, B] = [listA, listB].map((s) => s.split(", ").map(Number)) as [
    number[],
    number[],
  ];
  const U = Array.from({ length: u }, (_, i) => i + 1);
  const onlyA = A.filter((x) => !B.includes(x));
  const onlyB = B.filter((x) => !A.includes(x));
  const D = [...onlyA, ...onlyB];
  const outside = U.filter((x) => !A.includes(x) && !B.includes(x));
  /** `must` 를 모두 갖는 원소 k개인 집합의 원소의 합의 최솟값 */
  const least = (must: readonly number[]) =>
    sum(must) +
    sum(U.filter((x) => !must.includes(x)).slice(0, k - must.length));
  if (least([...D, m]) !== total) throw new Error("최솟값이 다르다");
  const list: [number, string][] = [
    [least(D), "조건 (다)를 쓰지 않았다"],
    ...(outside.length >= k - D.length
      ? ([
          [
            sum(D) + sum(outside.slice(0, k - D.length)),
            "남은 원소도 모두 두 집합에 속하지 않는 것으로 택했다",
          ],
        ] as [number, string][])
      : []),
    [
      least([...onlyA, m]),
      "조건 (나)에서 B에만 속하는 원소는 X에 없어도 된다고 보았다",
    ],
    [
      least([...onlyB, m]),
      "조건 (나)에서 A에만 속하는 원소는 X에 없어도 된다고 보았다",
    ],
    [sum(D) + m, "조건 (가)를 쓰지 않아 남은 원소를 넣지 않았다"],
    [
      least([...D, outside[outside.length - 1]!]),
      "조건 (다)에서 가장 작은 원소가 아니라 가장 큰 원소를 택했다",
    ],
    [least([m]), "조건 (나)를 쓰지 않았다"],
  ];
  const low = (k * (k + 1)) / 2;
  const lines = p.solution.split("\n");
  return {
    branch: "한 갈래",
    // 서로 다른 자연수 k개의 합이 될 수 없는 값은 셈하지 않고 지워진다.
    mistakes: list.filter(([v]) => v >= low),
    solution: [
      lines[0],
      "이 원소가 모두 $X$에 속하면 $A-X$와 $B-X$는 모두 $(A\\cap B)-X$와 같으므로 (나)가 성립한다.",
      `${lines[1]} ${lines[2]}`,
      ...lines.slice(3),
    ].join("\n"),
  };
}

// ── H1-080 합성함수의 역함수 ──
function inverseOfComposite(p: HighProblem): FivePatch {
  const [fa, fb, ga, gb, x, mode] = facts(
    p,
    "fa",
    "fb",
    "ga",
    "gb",
    "p",
    "mode",
  ) as [number, number, number, number, number, number];
  type Line = readonly [a: number, b: number];
  const [f, g]: Line[] = [
    [fa, fb],
    [ga, gb],
  ] as [Line, Line];
  const at = ([a, b]: Line, v: Q) => qAdd(qMul(q(a), v), q(b));
  const inv = ([a, b]: Line, y: Q) => qDiv(qSub(y, q(b)), q(a));
  /** 이항할 때 부호를 바꾸지 않은 역함수의 값 */
  const invMoved = ([a, b]: Line, y: Q) => qDiv(qAdd(y, q(b)), q(a));
  const minus = (v: Q) => qMul(q(-1), v);
  const P = q(x);
  const order = "합성함수의 역함수에서 합성의 순서를 바꾸지 않았다";
  if (mode === 0) {
    const mid = inv(g!, P);
    return {
      branch: "f와 g의 역함수의 합성",
      mistakes: wholeFirst([
        [inv(g!, at(f!, P)), order],
        [mid, "g의 역함수의 값만 구하고 f에 대입하지 않았다"],
        [at(f!, at(g!, P)), "g의 역함수 대신 g를 썼다"],
        ...(ga < 0
          ? ([
              [
                at(f!, minus(mid)),
                "g의 역함수의 값을 구할 때 음수로 나누면서 부호를 틀렸다",
              ],
            ] as const)
          : []),
        [at(f!, P), "g의 역함수를 빠뜨리고 f의 값만 구했다"],
        [
          at(f!, invMoved(g!, P)),
          "g의 역함수의 값을 구할 때 이항하면서 부호를 바꾸지 않았다",
        ],
      ]),
    };
  }
  if (mode === 1) {
    const mid = at(f!, P);
    return {
      branch: "g와 f의 합성",
      mistakes: wholeFirst([
        [at(f!, at(g!, P)), order],
        [mid, "f의 값만 구하고 g에 대입하지 않았다"],
        [inv(g!, mid), "g를 써야 할 자리에 g의 역함수를 그대로 썼다"],
        ...(ga < 0 && mid.n < 0
          ? ([
              [
                qAdd(minus(qMul(q(ga), mid)), q(gb)),
                "g에 대입할 때 음수끼리의 곱의 부호를 틀렸다",
              ],
            ] as const)
          : []),
        [at(g!, P), "맨 뒤의 f를 빠뜨리고 g의 값만 구했다"],
        [inv(f!, at(g!, mid)), "맨 앞의 f를 빠뜨려 f의 역함수가 남았다"],
      ]),
    };
  }
  if (mode !== 2) throw new Error(`보지 않은 꼴 ${mode}`);
  const mid = at(g!, P);
  const value = inv(f!, mid);
  return {
    branch: "f의 역함수와 g의 합성",
    mistakes: [
      [
        invMoved(f!, mid),
        "f의 역함수의 값을 구할 때 이항하면서 부호를 바꾸지 않았다",
      ],
      [mid, "g의 값만 구하고 f의 역함수에 대입하지 않았다"],
      ...(fa < 0
        ? ([
            [
              minus(value),
              "f의 역함수의 값을 구할 때 음수로 나누면서 부호를 틀렸다",
            ],
          ] as const)
        : []),
      [at(g!, inv(f!, P)), order],
      [at(f!, mid), "f의 역함수 대신 f를 썼다"],
    ],
  };
}

// ── H1-081 그래프와 직선으로 읽기 ──
function readGraph(p: HighProblem, variant: number): FivePatch {
  // f(d)=c, f(c)=b, f(b)=a 인 그래프에서 (f∘f∘f)(d)=a, (f∘f)^{-1}(b)=d
  if (variant === 103)
    return {
      branch: "합성함수와 역함수의 합",
      mistakes: [
        ["b+d", "f를 세 번이 아니라 두 번만 합성했다"],
        ["a+c", "역함수를 두 번이 아니라 한 번만 썼다"],
        ["b+c", "두 항에서 모두 f를 한 번 덜 합성했다"],
        ["c+d", "f를 세 번이 아니라 한 번만 썼다"],
      ],
    };
  return {
    branch: fact(p, "single") ? "합성함수의 역함수" : "합성함수와 역함수의 합",
    mistakes: "first",
  };
}

// ── H1-020 세 조건의 진리집합 ──
/** [주어진 명제에서 바로 나오는 포함관계, 고쳐 쓴 포함관계와 결론] */
const CHAIN: Readonly<Record<number, readonly [string, string]>> = {
  0: [
    "두 명제가 참이므로 $P^{C}\\subset Q^{C}$, $R\\subset P^{C}$이다.",
    "여집합의 포함관계에서 $Q\\subset P$, $P\\subset R^{C}$이므로 $Q\\subset R^{C}$이다.",
  ],
  7: [
    "두 명제가 참이므로 $Q\\subset P^{C}$, $R\\subset P$이다.",
    "$Q\\subset P^{C}$에서 $P\\subset Q^{C}$이고, $R\\subset P$이므로 $R\\subset Q^{C}$이다.",
  ],
  8: [
    "두 명제가 참이므로 $P\\subset Q$, $P^{C}\\subset R^{C}$이다.",
    "$P^{C}\\subset R^{C}$에서 $R\\subset P$이고, $P\\subset Q$이므로 $R\\subset Q$이다.",
  ],
  9: [
    "두 명제가 참이므로 $Q^{C}\\subset P^{C}$, $R^{C}\\subset Q^{C}$이다.",
    "여집합의 포함관계에서 $P\\subset Q$, $Q\\subset R$이므로 $P\\subset R$이다.",
  ],
};
function truthSetBox(p: HighProblem, variant: number): FivePatch {
  const chain = CHAIN[variant];
  if (!chain) throw new Error(`포함관계를 적어 두지 않은 변형 v${variant}`);
  return {
    branch: "한 갈래",
    mistakes: "built-in",
    solution: [...chain, ...p.solution.split("\n").slice(1)].join("\n"),
  };
}

// ── H1-061 두 조건의 진리집합 ──
/** 처음 판이 대우로 푼 변형의 첫 줄 — 진리집합의 포함관계로만 푼다. */
const DIRECT: Readonly<Record<number, string>> = {
  0: "명제 $q\\to \\sim p$가 참이므로 $Q\\subset P^{C}$이고, 여집합의 포함관계에서 $P\\subset Q^{C}$이다.",
  3: "명제 $\\sim q\\to \\sim p$가 참이므로 $Q^{C}\\subset P^{C}$이고, 여집합의 포함관계에서 $P\\subset Q$이다.",
  4: "명제 $\\sim q\\to p$가 참이므로 $Q^{C}\\subset P$이다.",
};
function truthSetOne(p: HighProblem, variant: number): FivePatch {
  const base = { branch: "한 갈래", mistakes: "built-in" } as const;
  const first = DIRECT[variant];
  if (!first) {
    if (p.solution.includes("대우")) throw new Error(`대우로 푼 v${variant}`);
    return base;
  }
  const rest = p.solution
    .split("\n")
    .slice(1)
    .map((line) =>
      variant === 4 && line.startsWith("④")
        ? "④ $Q^{C}\\subset P$이므로 항상 옳다."
        : line,
    );
  return { ...base, solution: [first, ...rest].join("\n") };
}

// ── H1-042 원과 직선이 만나는 정수 k의 개수 ──
function circleLine(p: HighProblem): FivePatch {
  const [a, b, R, m, s, count] = facts(p, "a", "b", "R", "p", "s", "count") as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const N = m * m + s * s;
  const M = R * N;
  const touch = !p.content.includes("서로 다른 두 점");
  /** 절댓값의 제곱이 `limit` 보다 작은(또는 같은) 정수의 개수 */
  const within = (limit: number, equal = touch) => {
    let top = 0;
    while (equal ? (top + 1) ** 2 <= limit : (top + 1) ** 2 < limit) top += 1;
    return 2 * top + 1;
  };
  if (within(M) !== count) throw new Error("정수의 개수가 다르다");
  const top = (count - 1) / 2;
  const square = Number.isInteger(Math.sqrt(M));
  return {
    branch: a || b ? "중심이 원점이 아닌 것" : "중심이 원점인 것",
    mistakes: [
      square && !touch
        ? [within(M, true), "직선이 원에 접하는 경우도 넣었다"]
        : [count + 2, "제곱근의 값을 어림할 때 올림한 정수까지 넣었다"],
      [within(R), "점과 직선 사이의 거리에서 분모를 빠뜨렸다"],
      [count - 1, "양의 정수와 음의 정수만 세고 0을 빠뜨렸다"],
      [within(R * R * N), "원의 방정식의 우변을 그대로 반지름의 길이로 보았다"],
      [within(R * N * N), "점과 직선 사이의 거리에서 분모의 근호를 빠뜨렸다"],
      [top + 1, "절댓값에서 음수인 경우를 빠뜨렸다"],
    ],
  };
}

// ── H1-051 분수식의 최솟값 ──
function fractionMinimum(p: HighProblem): FivePatch {
  const [h, n, m, B, split] = facts(p, "h", "n", "m", "B", "split") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const [ask] = read(/에 대하여 \$([^$]*)\$의 값/, p.content) as [string];
  const value = (a: number, b: number) =>
    ask === "ab" ? a * b : ask === "a+b" ? a + b : b - a;
  const [a, b] = [h + n, 2 * m * n + B];
  const answer = value(a, b);
  const list: [number, string][] = [
    [value(a, 2 * m * n), "최솟값을 구할 때 남은 상수항을 더하지 않았다"],
    [value(n, b), "등호가 성립하는 분모의 값을 그대로 x의 값으로 답했다"],
    [
      value(a, m * n + B),
      "산술평균과 기하평균의 관계에서 근호 앞의 2를 빠뜨렸다",
    ],
    [value(a, 2 * m * n - B), "남은 상수항의 부호를 반대로 했다"],
    [value(n - h, b), "x의 값을 구할 때 이항하면서 부호를 바꾸지 않았다"],
    [value(h + n * n, b), "등호가 성립하는 조건에서 제곱근을 구하지 않았다"],
  ];
  const patch: FivePatch = {
    branch: split ? "일차식과 분수식의 합" : "이차식을 일차식으로 나눈 것",
    mistakes: answer > 0 ? nearFirst(answer, list) : list,
  };
  if (m !== 1) return patch;
  // 분모와 같은 식을 한 덩어리로 보이게 괄호로 묶는다.
  const den = h > 0 ? `x-${h}` : `x+${-h}`;
  const solution = p.solution
    .replaceAll(`$x=${den}+`, `$x=(${den})+`)
    .replaceAll(`$${den}+\\dfrac`, `$(${den})+\\dfrac`);
  return { ...patch, solution, ...(split ? {} : { difficulty: "심화하" }) };
}

// ── H1-052 일반형 원의 중심과 반지름 ──
function generalCircle(p: HighProblem): FivePatch {
  const [a, b, r] = facts(p, "a", "b", "r") as [number, number, number];
  const [ask] = read(/일 때, \$([^$]*)\$의 값/, p.content) as [string];
  const value = (x: number, y: number, z: number) =>
    ask === "ab+r" ? x * y + z : ask === "a-b+r" ? x - y + z : x + y + z;
  const c = a * a + b * b - r * r;
  const moved = Math.sqrt(a * a + b * b + c);
  const both: Pick = [
    value(-a, -b, r),
    "중심의 좌표의 부호를 모두 반대로 적었다",
  ];
  const oneX: Pick = [value(-a, b, r), "중심의 x좌표의 부호를 반대로 적었다"];
  const square: Pick = [
    value(a, b, r * r),
    "반지름의 길이의 제곱을 반지름의 길이로 보았다",
  ];
  const twice: Pick = [
    value(2 * a, 2 * b, r),
    "x, y의 계수를 2로 나누지 않고 중심의 좌표로 보았다",
  ];
  return {
    branch: ask === "ab+r" ? "좌표의 곱" : "좌표의 합과 차",
    mistakes: [
      ...(ask === "ab+r" ? [oneX, square] : [both, square]),
      ...(Number.isInteger(moved)
        ? ([
            [value(a, b, moved), "상수항을 이항할 때 부호를 바꾸지 않았다"],
          ] as const)
        : []),
      twice,
      ...(ask === "ab+r" ? [] : [oneX]),
      [value(a, b, 0), "반지름의 길이를 더하지 않았다"],
      [value(a, -b, r), "중심의 y좌표의 부호를 반대로 적었다"],
    ],
  };
}

// ── H1-060 제한된 범위의 무리함수 ──
/** 변형마다 쓸 실수 — 알려 준 최댓값 · 최솟값과 어긋나지 않는 것만 골랐다. */
const ROOT_PICKS: Readonly<Record<number, string>> = {
  0: "split double count change",
  1: "coef change bare split",
  2: "double ends bare count",
  3: "late coef bare split",
  4: "coef zero split noConst",
  6: "sign known noConst split",
  7: "coef late abs split",
  8: "sign known split noRoot",
  9: "coef split count change",
  118: "sign known noConst split",
};
function rootOnInterval(p: HighProblem, variant: number): FivePatch {
  const [m, sg, lo, hi, u, w, c, outer] = facts(
    p,
    "m",
    "sg",
    "lo",
    "hi",
    "u",
    "w",
    "c",
    "outer",
  ) as [number, number, number, number, number, number, number, number];
  const diff = w - u * u;
  const dir = Math.sign(diff);
  const [xk, xo] = diff / m > 0 ? [lo, hi] : [hi, lo];
  const constant = u * u - m * xk;
  const known = sg * u + c;
  const knownIsMin = known < sg * Math.sqrt(w) + c;
  const [given, asked] = knownIsMin
    ? ["최솟값", "최댓값"]
    : ["최댓값", "최솟값"];
  const L = hi - lo;
  /** `c + sg√n` */
  const at = (n: number, add = c) =>
    [sg * Math.sqrt(n) + add, () => surdTex(surd(add, sg, n))] as const;
  const whole = (v: number) => [v, () => String(v)] as const;
  const split = [
    known + sg * dir * Math.sqrt(Math.abs(diff)),
    () => surdTex(surd(known, sg * dir, Math.abs(diff))),
  ] as const;
  const [letter] = read(/\(단, \$([ak])\$/, p.content) as [string];
  const all: Record<
    string,
    readonly [readonly [number, () => string], string]
  > = {
    coef: [
      at(u * u + dir * L),
      "근호 안의 값의 차를 구할 때 x의 계수를 곱하지 않았다",
    ],
    late: [
      at(constant + Math.sign(m) * xo),
      `x=${xo}${eul(String(xo))} 대입할 때 x의 계수의 크기를 곱하지 않았다`,
    ],
    abs: [
      at(u * u + dir * Math.abs(m) * Math.abs(hi - Math.abs(lo))),
      "정의역의 왼쪽 끝의 음의 부호를 빠뜨려 구간의 길이를 틀렸다",
    ],
    ends: [
      at(u * u + dir * Math.abs(m) * (hi + lo)),
      "구간의 길이를 양 끝의 수의 합으로 셈했다",
    ],
    count: [
      at(u * u + dir * Math.abs(m) * (L + 1)),
      `구간의 길이를 구간에 있는 정수의 개수인 ${L + 1}${ro(String(L + 1))} 보았다`,
    ],
    double: [
      at(2 * u + dir * Math.abs(m) * L),
      `${letter}의 값을 구할 때 ${u}의 제곱을 ${u}의 2배로 셈했다`,
    ],
    bare: [
      at(constant),
      `x의 값을 대입하지 않고 근호 안에 ${letter}의 값만 남겼다`,
    ],
    split: [
      split,
      `근호 안의 ${dir > 0 ? "합을 두 제곱근의 합으로" : "차를 두 제곱근의 차로"} 나누어 셈했다`,
    ],
    change: [
      whole(known + sg * diff),
      `근호를 생각하지 않고 ${given}${sg * diff > 0 ? "에" : "에서"} 근호 안의 값의 차를 그대로 ${sg * diff > 0 ? "더했다" : "뺐다"}`,
    ],
    zero: [whole(c), "x의 값이 0이면 근호 안의 값도 0이라고 보았다"],
    noConst: [
      at(w, 0),
      outer
        ? `${asked}을 구할 때 ${letter}의 값을 더하지 않았다`
        : `${asked}을 구할 때 근호 밖의 상수를 더하지 않았다`,
    ],
    sign: [
      at(w, known + sg * u),
      `${letter}의 값을 구할 때 이항하면서 부호를 바꾸지 않았다`,
    ],
    known: [at(w, known), `${letter}의 값을 ${given}과 같다고 보았다`],
    noRoot: [whole(sg * w + c), `${asked}을 구할 때 근호를 빠뜨렸다`],
  };
  const names = ROOT_PICKS[variant]?.split(" ");
  if (!names) throw new Error(`실수를 골라 두지 않은 변형 v${variant}`);
  return {
    branch: outer ? "근호 밖의 미지수" : "근호 안의 미지수",
    mistakes: names.map((name) => {
      const [[value, tex], why] = all[name]!;
      if (!Number.isFinite(value) || value > known !== knownIsMin)
        throw new Error(`v${variant} ${name}: ${given}과 어긋난다 (${value})`);
      return [tex(), why] as const;
    }),
  };
}

// ── H1-068 역함수의 그래프와 만날 조건 ──
const MEET_FIRST =
  "$f(x)$는 $x$의 값이 커지면 함숫값도 커지는 함수이므로 역함수의 그래프와는 직선 $y=x$ 위에서 만난다.";
function inverseTwoPoints(p: HighProblem, variant: number): FivePatch {
  if (variant === 139)
    return {
      branch: "만나지 않는 것",
      content:
        "함수 $f(x)=\\sqrt{x+k}+4$의 그래프와 그 역함수 $y=f^{-1}(x)$의 그래프가 만나지 않도록 하는 실수 $k$의 값의 범위를 구하시오.",
      answer: "$k<-\\dfrac{17}{4}$",
      difficulty: "심화하",
      solution: [
        MEET_FIRST,
        "$f(x)=x$에서 근호 부분을 $t=x-4$ $(t\\ge 0)$이라 하고 양변을 제곱하면 $t^{2}=t+4+k$",
        "정리하면 $t^{2}-t-k-4=0$이고, 이 이차방정식이 $0$ 이상인 실근을 갖지 않아야 한다.",
        "두 근의 합 $1$이 양수이므로 실근이 있으면 적어도 하나는 양수이다. 따라서 실근이 없어야 한다.",
        "판별식이 음수이므로 $1-4(-k-4)<0$에서 $k<-\\dfrac{17}{4}$",
      ].join("\n"),
      mistakes: [
        [
          "k\\le -\\dfrac{17}{4}",
          "한 점에서 만나는 경우도 만나지 않는 것으로 보았다",
        ],
        ["k>-\\dfrac{17}{4}", "판별식의 부호를 반대로 썼다"],
        ["k<-4", "판별식을 쓰지 않고 두 근의 곱이 양수라는 조건만 썼다"],
        ["-\\dfrac{17}{4}<k\\le -4", "서로 다른 두 점에서 만날 조건을 구했다"],
      ],
    };
  if (variant === 117)
    return {
      branch: "만나는 k의 최솟값",
      content:
        "함수 $f(x)=\\sqrt{2x+4}+k$의 그래프와 그 역함수 $y=f^{-1}(x)$의 그래프가 만나도록 하는 실수 $k$의 최솟값을 구하시오.",
      answer: "$-\\dfrac{5}{2}$",
      difficulty: "심화하",
      solution: [
        MEET_FIRST,
        "$f(x)=x$에서 근호 부분을 $t=x-k$ $(t\\ge 0)$이라 하고 양변을 제곱하면 $t^{2}=2(t+k+2)$",
        "정리하면 $t^{2}-2t-2k-4=0$이고, 이 이차방정식이 $0$ 이상인 실근을 가져야 한다.",
        "두 근의 합 $2$가 양수이므로 실근이 있으면 적어도 하나는 양수이다. 따라서 실근이 있으면 된다.",
        "판별식이 $0$ 이상이므로 $4-4(-2k-4)\\ge 0$에서 $k\\ge -\\dfrac{5}{2}$",
        "따라서 실수 $k$의 최솟값은 $-\\dfrac{5}{2}$",
      ].join("\n"),
      mistakes: [
        [-2, "두 근의 곱이 0인 경우만 생각했다"],
        [q(-3, 2), "k의 값이 아니라 만나는 점의 x좌표를 답했다"],
        [q(-9, 4), "근호 안의 식을 2로 묶은 뒤 2를 빠뜨렸다"],
        [-4, "판별식을 셈할 때 4를 곱하지 않았다"],
      ],
    };
  return {
    branch: fact(p, "inner")
      ? "두 점에서 만나는 것 — 근호 안의 k"
      : "두 점에서 만나는 것 — 근호 밖의 k",
    mistakes: "first",
    difficulty: "심화중",
  };
}

const SAME_SPLIT =
  "한쪽에만 속하는 원소와 나머지 원소의 개수가 같아 거꾸로 셈해도 정답이 나온다";
const SAME_COUNT =
  "A의 원소와 B에만 있는 원소의 개수가 같아 A의 부분집합의 개수로 셈해도 정답이 나온다";

export const BOOK: FiveBook = {
  "H1-001": {
    section: "유한집합의 원소의 개수",
    patch: unionCount,
    shortOnly: { 6: "v0과 교집합의 원소의 개수(9) · 풀이 · 답이 같다" },
  },
  "H1-004": {
    section: "집합 사이의 포함관계",
    patch: (p) => ({
      branch: fact(p, "nested") ? "집합을 원소로 갖는 집합" : "수의 집합",
      mistakes: "built-in",
    }),
    drop: {
      0: "15의 약수의 집합을 묻는 발문이 v8과 같다",
      3: "15의 약수의 집합을 묻는 발문이 v8과 같다",
    },
    extra: [100, 107],
  },
  "H1-010": {
    section: "합집합과 교집합",
    patch: sameUnion,
    drop: {
      5: "v2와 전체집합의 크기, 한쪽에만 속하는 원소의 개수, 풀이가 같다",
      3: SAME_SPLIT,
      6: SAME_SPLIT,
      7: "n(X)=6이면 X=U로 정해져 다른 조건이 하는 일이 없다",
      8: "v4와 전체집합의 크기, 한쪽에만 속하는 원소의 개수, 풀이가 같다",
    },
    shortOnly: { 0: SAME_SPLIT },
    // v111 은 두 집합에 모두 속하는 원소만 X 에서 빼도 같은 답이 나와 쓰지 않는다.
    extra: [101, 114],
  },
  "H1-017": {
    section: "합집합과 교집합",
    patch: divisorSets,
    drop: {
      4: SAME_COUNT,
      5: SAME_COUNT,
      6: "v0과 두 집합의 원소의 개수, 조건, 풀이가 같다",
      9: "v3과 두 집합의 원소의 개수, 조건, 풀이가 같다",
    },
    shortOnly: { 2: SAME_COUNT },
    extra: [100, 119, 133, 149],
  },
  "H1-020": { section: "명제 p→q", patch: truthSetBox },
  "H1-042": {
    section: "원과 직선의 위치 관계",
    patch: circleLine,
    shortOnly: {
      3: "v6과 반지름의 길이와 기울기의 크기가 같아 마지막 부등식과 답이 같다",
      7: "v0과 반지름의 길이와 거리의 분모가 같아 마지막 부등식과 답이 같다",
    },
  },
  "H1-051": {
    section: "산술기하평균, 코시-슈바르츠의 부등식",
    patch: fractionMinimum,
  },
  "H1-052": {
    section: "원의 방정식",
    patch: generalCircle,
    shortOnly: {
      4: "반지름의 길이가 1이라 제곱을 반지름의 길이로 보아도 정답이 나온다",
    },
  },
  "H1-060": {
    section: "무리함수(2)",
    patch: rootOnInterval,
    drop: { 5: "v3과 좌우만 뒤집혀 구간의 길이, 최댓값, 답이 같다" },
    shortOnly: { 2: "a의 값과 최솟값이 모두 2라 a의 값을 답해도 맞는다" },
    extra: [118],
  },
  "H1-061": {
    section: "명제 p→q",
    patch: truthSetOne,
    drop: { 8: "v0과 주어진 명제가 같아 발문이 같다" },
    extra: [123],
  },
  "H1-066": {
    section: "여집합과 차집합",
    patch: minSum,
    drop: {
      4: "B에만 속하는 원소가 본디 작은 수라 조건 (나)를 반만 써도 정답이 나온다",
      8: "v5와 정해진 원소와 남은 원소의 개수, 답이 같다",
      9: "B에만 속하는 원소가 본디 작은 수라 조건 (나)를 반만 써도 정답이 나온다",
    },
    extra: [188, 226, 309],
  },
  "H1-068": {
    section: "무리함수(2)",
    patch: inverseTwoPoints,
    drop: {
      1: "v7과 상수만 다르고 풀이가 같다",
      5: "v2와 상수만 다르고 풀이가 같다",
      6: "v7과 상수만 다르고 풀이가 같다",
      8: "v2와 상수만 다르고 풀이가 같다",
    },
    extra: [117, 127, 139, 246],
  },
  "H1-080": { section: "역함수(2)", patch: inverseOfComposite },
  "H1-081": {
    section: "역함수(2)",
    patch: readGraph,
    drop: {
      6: "v1과 발문, 그래프의 모양, 답이 같다",
      8: "v2와 발문, 그래프의 모양, 답이 같다",
    },
    extra: [103, 112],
  },
};
