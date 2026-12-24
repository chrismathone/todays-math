/**
 * 다섯 과목 새 판 — 대수 A: 시그마의 성질 · 등차수열 · 등비수열 · 거듭제곱근 · 여러 가지 수열의 합.
 *
 * 처음 판(`gap2/algebra.ts`)의 발문은 그대로 쓰고 오답을 이름 붙은 실수로 다시 짓는다.
 */
import { eul, ro } from "../../josa";
import {
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qNeg,
  qSub,
  qValue,
  surd,
  surdTex,
} from "../../numbers";
import { coefPrefix } from "../../pick";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
} from "./shared";

type Pair = readonly [value: Wrong, why: string];
type QPair = readonly [value: Q, why: string];

const facts = (p: HighProblem, ...names: string[]) =>
  names.map((n) => fact(p, n));
const qPow = (b: Q, n: number): Q =>
  n >= 0 ? q(b.n ** n, b.d ** n) : q(b.d ** -n, b.n ** -n);
const whole = (n: number, d: number, why: string): Pair[] =>
  n % d === 0 ? [[n / d, why]] : [];

/**
 * 셈하지 않고 지워지는 값(자릿수가 다르거나, 정답은 정수인데 분수인 값)을 뒤로 보낸다.
 * `signed` 가 아니면 정답과 부호가 다른 값도 뒤로 보낸다. 같은 무리 안의 차례는 그대로다.
 */
function ranked(ans: Q, list: readonly QPair[], signed = false): QPair[] {
  const a = qValue(ans);
  const tier = ([v]: QPair) => {
    const x = qValue(v);
    const far =
      x === 0 ||
      ((Math.abs(x / a) > 10 || Math.abs(x / a) < 0.1) && Math.abs(x - a) > 20);
    if (far) return 3;
    if (ans.d === 1 && v.d !== 1) return 2;
    return !signed && x * a < 0 ? 1 : 0;
  };
  return [0, 1, 2, 3].flatMap((t) => list.filter((m) => tier(m) === t));
}
const rankedInts = (
  ans: number,
  list: readonly (readonly [number, string])[],
) =>
  ranked(
    q(ans),
    list.map(([v, why]) => [q(v), why] as const),
  );

// ── AL-001 시그마의 성질 ──
function sigmaLinear(p: HighProblem): FivePatch {
  const [n, A, B, a, b, c, mode] = facts(
    p,
    "n",
    "A",
    "B",
    "p",
    "s",
    "c",
    "mode",
  ) as [number, number, number, number, number, number, number];
  const T = a * A + b * B + c * n;
  if (mode === 1) {
    const rest = T - a * A;
    return {
      branch: "한쪽 합 되찾기",
      mistakes: [
        [rest - c * n, "마지막에 b_k의 계수로 나누지 않았다"],
        ...whole(
          rest - c,
          b,
          "상수항을 항의 개수만큼 더하지 않고 한 번만 더했다",
        ),
        ...whole(
          T + a * A - c * n,
          b,
          "a_k의 합을 이항하며 부호를 바꾸지 않았다",
        ),
        ...whole(rest - c * (n - 1), b, "항의 개수를 하나 적게 세었다"),
        ...whole(
          rest + c * n,
          b,
          "상수항의 합을 이항하며 부호를 바꾸지 않았다",
        ),
      ],
    };
  }
  const once: readonly [number, string] = [
    a * A + b * B + c,
    "상수항을 항의 개수만큼 더하지 않고 한 번만 더했다",
  ];
  const skip: readonly [number, string] = [
    a * A + b * B,
    "상수항의 합을 빠뜨렸다",
  ];
  const less: readonly [number, string] = [
    T - c,
    "상수항을 더할 때 항의 개수를 하나 적게 세었다",
  ];
  const flip: readonly [number, string] = [
    a * A - b * B + c * n,
    "b_k 앞의 부호를 반대로 보았다",
  ];
  const swap: readonly [number, string] = [
    a * B + b * A + c * n,
    "a_k의 합과 b_k의 합을 서로 바꾸어 넣었다",
  ];
  if (mode === 2)
    return {
      branch: "두 결합의 합",
      mistakes: rankedInts(T, [
        once,
        swap,
        [
          2 * a * A + 2 * b * B + c * n,
          "두 식을 더하고 뺀 뒤 2로 나누지 않았다",
        ],
        skip,
        flip,
        less,
      ]),
    };
  return {
    branch: "두 합이 주어짐",
    mistakes: rankedInts(T, [
      once,
      flip,
      [
        A + Math.sign(b) * B + c * n,
        "a_k와 b_k의 계수를 시그마 밖에서 곱하지 않았다",
      ],
      skip,
      swap,
      less,
    ]),
  };
}

// ── AL-002 두 조건으로 등차수열의 항 ──
function arithTwoConditions(p: HighProblem): FivePatch {
  const [a, d, i, m] = facts(p, "a", "d", "i", "m") as [
    number,
    number,
    number,
    number,
  ];
  const ans = a + (m - 1) * d;
  const vi = a + (i - 1) * d;
  return {
    branch: i === 1 ? "첫째항이 주어짐" : "제i항이 주어짐",
    mistakes: rankedInts(ans, [
      ...(i === 1
        ? []
        : ([
            [vi + (m - 1) * d, `첫째항 자리에 주어진 제${i}항의 값을 넣었다`],
          ] as const)),
      [ans + d, `제${m}항까지 공차를 ${m}번 더했다`],
      ...(i === 1
        ? []
        : ([
            [
              vi + (i - 1) * d + (m - 1) * d,
              "첫째항을 구할 때 공차의 배수를 빼지 않고 더했다",
            ],
          ] as const)),
      [ans - d, `제${m}항까지 공차를 ${m - 2}번 더했다`],
      ...(Math.abs(a) === 1
        ? []
        : ([[(m - 1) * d, "첫째항을 더하지 않았다"]] as const)),
      [
        m * d,
        `첫째항을 더하지 않고 공차에 항의 번호 ${m}${eul(String(m))} 곱했다`,
      ],
      [a - (m - 1) * d, "공차의 부호를 반대로 했다"],
      [2 * a + (m - 1) * d, "첫째항을 두 번 더했다"],
    ]),
  };
}

// ── AL-004 부분합 두 개 → 공비 → 합 · 항 ──
function geomTwoSums(p: HighProblem): FivePatch {
  const [k, m, S1, S2, askTerm] = facts(p, "p", "m", "S1", "S2", "askTerm") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const rk = qSub(q(S2, S1), q(1));
  const rootOf = (x: number) =>
    Math.sign(x) * Math.round(Math.abs(x) ** (1 / k));
  const r = q(rootOf(rk.n), rootOf(rk.d));
  const geo = (n: number) => qDiv(qSub(qPow(r, n), q(1)), qSub(r, q(1)));
  const a = qDiv(q(S1), geo(k));
  const S = (n: number) => qMul(a, geo(n));
  const term = (n: number) => qMul(a, qPow(r, n - 1));
  const up = qAdd(S(m - 1), term(m + 1));
  const upWhy = `제${m}항을 첫째항에 공비를 ${m}번 곱한 값으로 보고 더했다`;
  if (askTerm) {
    const ans = term(m);
    return {
      branch: r.n < 0 ? "항 · 음수인 공비" : "항",
      mistakes: ranked(
        ans,
        [
          ...(r.n < 0
            ? ([
                [qNeg(ans), "음수인 공비의 거듭제곱에서 부호를 잘못 정했다"],
              ] as const)
            : []),
          [term(m + 1), `제${m}항까지 공비를 ${m}번 곱했다`],
          ...(m === 2 * k
            ? []
            : ([[S(m), `제${m}항 대신 제${m}항까지의 합을 구했다`]] as const)),
          [
            q(S2 - S1),
            m === 2 * k
              ? `제${2 * k}항까지의 합에서 제${k}항까지의 합을 뺀 값을 제${m}항으로 보았다`
              : `제${k + 1}항부터 제${2 * k}항까지의 합을 답했다`,
          ],
          [term(m - 1), `제${m}항까지 공비를 ${m - 2}번 곱했다`],
          [
            qMul(q(S1), qPow(r, m - 1)),
            `첫째항 자리에 제${k}항까지의 합을 넣었다`,
          ],
        ],
        r.n < 0,
      ),
    };
  }
  const ans = S(m);
  const line = qAdd(q(S1), q((S2 - S1) * (m - k), k));
  const lineWhy = `합이 항의 개수에 따라 일정하게 늘어난다고 보았다`;
  const noOne = qDiv(qMul(a, qPow(r, m)), qSub(r, q(1)));
  if (r.d !== 1)
    return {
      branch: "합 · 1보다 작은 공비",
      mistakes: ranked(ans, [
        [S(m + 1), `항의 개수를 ${m + 1}${ro(String(m + 1))} 세었다`],
        [up, upWhy],
        [line, lineWhy],
        [qDiv(a, qSub(q(1), r)), "합의 공식에서 공비의 거듭제곱을 빼지 않았다"],
      ]),
    };
  if (m === 3 * k)
    return {
      branch: "합 · 세 배의 항",
      mistakes: ranked(ans, [
        [
          q(S2 * S2, S1),
          `제${k}항, 제${2 * k}항, 제${m}항까지의 합이 등비수열을 이룬다고 보았다`,
        ],
        [qSub(ans, q(S2)), `제${2 * k + 1}항부터 제${m}항까지의 합만 구했다`],
        [term(m), `합 대신 제${m}항을 구했다`],
        [noOne, "합의 공식에서 1을 빼지 않았다"],
        [q(S1 + S2), "주어진 두 합을 더했다"],
      ]),
    };
  return {
    branch: "합",
    mistakes: ranked(ans, [
      [term(m), `합 대신 제${m}항을 구했다`],
      [up, upWhy],
      [qMul(ans, qSub(r, q(1))), "합의 공식에서 (공비)-1로 나누지 않았다"],
      [line, lineWhy],
      [noOne, "합의 공식에서 1을 빼지 않았다"],
    ]),
  };
}

// ── AL-005 등차중항과 등비중항 ──
function twoMeans(p: HighProblem): FivePatch {
  const [mode, a, b] = facts(p, "mode", "a", "b") as [number, number, number];
  const only: Pair = [b, "b의 값만 답했다"];
  const diff: Pair = [Math.abs(a - b), "a와 b의 합 대신 차를 구했다"];
  if (mode === 1) {
    const [k, g] = facts(p, "k", "g") as [number, number];
    // 다른 근 b=-gk/(2b) 의 부호를 빠뜨린 값
    const other = q(g * k, 2 * b);
    return {
      branch: "두 조건의 연립 · 등비중항 b",
      mistakes: [
        [k + g, `a, b, ${g}도 등차수열을 이룬다고 보았다`],
        [2 * b + k, "a를 구할 때 2로 나누지 않았다"],
        ...(other.d === 1 && (other.n + k) % 2 === 0
          ? ([
              [
                other.n + (other.n + k) / 2,
                "인수분해에서 부호를 반대로 보아 다른 근을 양수로 썼다",
              ],
            ] as const)
          : []),
        [a + b + g, `등비수열을 이루는 세 수 a, b, ${g}의 합을 구했다`],
        [k + a + b, `등차수열을 이루는 세 수 ${k}, a, b의 합을 구했다`],
        only,
      ],
    };
  }
  const g = Math.round(Math.sqrt(a * b));
  const both: Pair = [2 * g, `a, ${g}, b도 등차수열을 이룬다고 보았다`];
  const three: Pair = [
    a + g + b,
    `등비수열을 이루는 세 수 a, ${g}, b의 합을 구했다`,
  ];
  if (mode === 2)
    return {
      branch: "차례로 구하기",
      mistakes: [
        both,
        three,
        ...whole(a * a + 2 * g, a, `${g}의 제곱을 ${g}의 2배로 셈했다`),
        diff,
        [g * g, "a와 b의 합 대신 곱을 구했다"],
        only,
      ],
    };
  const [k, maxAsk] = facts(p, "k", "maxAsk") as [number, number];
  const b2 = q(-g * g, 2 * b);
  return {
    branch: maxAsk ? "최댓값" : "두 조건의 연립 · 등차중항 b",
    mistakes: [
      ...(maxAsk
        ? ([
            [
              qSub(qMul(q(3), b2), q(k)),
              "b의 값이 음수일 때의 합, 곧 최솟값을 답했다",
            ],
          ] as const)
        : []),
      both,
      three,
      only,
      diff,
      [3 * b, `등차수열을 이루는 세 수 a, b, ${k}의 합을 구했다`],
    ],
  };
}

// ── AL-010 거듭제곱근의 곱셈과 나눗셈 ──
/** `k`·`n`제곱근 `x` — n제곱인 약수는 밖으로 꺼내고 네제곱근 안의 제곱수는 제곱근으로 고친다. */
function rootTex(k: number, n: number, x: number): string {
  let [out, body] = [k, x];
  for (let t = 2; t ** n <= body; t += 1)
    while (body % t ** n === 0) {
      body /= t ** n;
      out *= t;
    }
  if (body === 1) return String(out);
  const half = Math.round(Math.sqrt(body));
  if (n === 4 && half * half === body) return surdTex(surd(0, out, half));
  return `${coefPrefix(out)}${n === 2 ? `\\sqrt{${body}}` : `\\sqrt[${n}]{${body}}`}`;
}
const ROOT_NAME: Readonly<Record<number, string>> = {
  3: "세제곱근",
  4: "네제곱근",
  5: "다섯제곱근",
};

function rootProduct(p: HighProblem): FivePatch {
  const n = fact(p, "n");
  const name = ROOT_NAME[n]!;
  if (p.facts.t !== undefined) {
    const [t, C] = facts(p, "t", "C") as [number, number];
    const power = t ** n;
    return {
      branch: "곱셈과 나눗셈",
      mistakes: [
        [
          n,
          `${power}${eul(String(power))} 거듭제곱으로 나타낸 뒤 밑 대신 지수를 답했다`,
        ],
        [rootTex(t, n, C), "나눗셈을 빠뜨리고 곱셈만 했다"],
        [surdTex(surd(0, 1, power)), `${name} 대신 제곱근을 구했다`],
        [rootTex(t, n, C * C), "나눗셈을 곱셈으로 보았다"],
        [
          q(power, n),
          `${name}을 구하는 것을 ${n}${ro(String(n))} 나누는 것으로 보았다`,
        ],
      ],
    };
  }
  const [m, s, c] = facts(p, "m", "s", "c") as [number, number, number];
  if (c < 0) return { branch: "동류항의 뺄셈", mistakes: "first" };
  const nested = p.content.includes("\\sqrt{\\sqrt[");
  const like = (k: number) => rootTex(k, n, m);
  return {
    branch: nested ? "거듭제곱근의 제곱근" : "동류항의 덧셈",
    mistakes: [
      ...(s === 1
        ? []
        : ([
            [
              like(1 + c),
              `${name} 안에서 꺼낸 수 ${s}${eul(String(s))} 빠뜨렸다`,
            ],
          ] as const)),
      [like(s + 1), `뒤 항의 계수 ${c}${eul(String(c))} 빠뜨렸다`],
      [like(s * c), "두 항의 계수를 더하지 않고 곱했다"],
      [rootTex(s + c, n, 2 * m), "계수를 더하면서 근호 안의 수까지 더했다"],
      ...(nested
        ? ([
            [
              like(s + 2 * c),
              "뒤 항에서 근호 안의 제곱의 지수 2를 계수로 꺼냈다",
            ],
          ] as const)
        : []),
      ...(n === 4
        ? ([
            [
              like(s * s + c),
              `네제곱근을 제곱근으로 보아 ${s}의 제곱을 밖으로 꺼냈다`,
            ],
          ] as const)
        : []),
      [like(s ** n + c), `${name} 안의 거듭제곱을 그대로 밖으로 꺼냈다`],
    ],
  };
}

// ── AL-017 같은 간격의 부분합 ──
function blockSums(p: HighProblem): FivePatch {
  const [k, A, B, C, mode] = facts(p, "p", "A", "B", "C", "mode") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const two = A + B;
  const last = `제${2 * k + 1}항부터 제${3 * k}항까지의 합`;
  const asBlock = `제${2 * k}항까지의 합을 제${k + 1}항부터 제${2 * k}항까지의 합으로 보았다`;
  const evenly = "같은 개수씩 묶은 합이 등차수열을 이룬다고 보았다";
  const total = two + C;
  // 묶음의 합이 줄어들면 답이 놓이는 범위가 좁다. 그 가까이의 오답을 먼저 쓴다.
  const shrinking: QPair[] =
    B < A
      ? [
          [
            q(two + B),
            `${last}을 제${k + 1}항부터 제${2 * k}항까지의 합과 같다고 보았다`,
          ],
          [
            q(two * B + C * C, B),
            `${last}을 구할 때 공비의 거듭제곱을 한 번 더 곱했다`,
          ],
        ]
      : [];
  if (mode === 2)
    return {
      branch: "마지막 묶음의 합",
      mistakes: ranked(q(C), [
        [q(total), `첫째항부터 제${3 * k}항까지의 합을 구했다`],
        [q(two * two, A), asBlock],
        [q(B), `제${k + 1}항부터 제${2 * k}항까지의 합을 답했다`],
        [q(2 * B - A), evenly],
        [q(C * C, B), "공비의 거듭제곱을 한 번 더 곱했다"],
      ]),
    };
  if (mode === 1)
    return {
      branch: "이어진 두 묶음의 합이 주어짐",
      mistakes: ranked(q(total), [
        ...(B > A
          ? ([
              [
                q(B * A + (B - A) ** 2, A),
                `제${k + 1}항부터 제${2 * k}항까지의 합을 첫째항부터 제${2 * k}항까지의 합으로 보았다`,
              ],
            ] as const)
          : []),
        [q(B + C), `첫째항부터 제${k}항까지의 합을 더하지 않았다`],
        [q(C), `${last}만 구했다`],
        [q(3 * B), evenly],
        [q(A + C), `제${k + 1}항부터 제${2 * k}항까지의 합을 더하지 않았다`],
      ]),
    };
  return {
    branch: "두 부분합이 주어짐",
    mistakes: ranked(q(total), [
      ...shrinking,
      [
        q(two * two, A),
        `제${k}항, 제${2 * k}항, 제${3 * k}항까지의 합이 등비수열을 이룬다고 보았다`,
      ],
      [q(total + A), `첫째항부터 제${k}항까지의 합을 두 번 더했다`],
      [q(C), `${last}만 구했다`],
      [q(A * A + two * A + two * two, A), asBlock],
      [q(A + two), "주어진 두 합을 더했다"],
      [q(3 * B), evenly],
    ]),
  };
}

// ── AL-019 S_n → a_n → 부분분수 ──
function partialFractions(p: HighProblem): FivePatch {
  const [A, B, N] = facts(p, "A", "B", "N") as [number, number, number];
  const D = 2 * A;
  const an = (n: number) => D * n + B - A;
  const [one, end] = [q(1, an(1)), q(1, an(N + 1))];
  const over = (x: Q) => qMul(q(1, D), x);
  // 1/1 꼴과 항이 하나인 식의 괄호를 걷는다.
  let solution = p.solution.replaceAll("\\dfrac{1}{1}", "1");
  if (B === 0)
    solution = solution.replace(
      /=\((\d*n\^\{2\})\)-\\\{(\d*\(n-1\)\^\{2\})\\\}=/,
      "=$1-$2=",
    );
  return {
    branch: B === 0 ? "일차항이 없는 합" : "일차항이 있는 합",
    solution,
    mistakes: [
      [
        over(qSub(one, q(1, an(N)))),
        `마지막에 남는 항을 제${N + 1}항이 아니라 제${N}항으로 보았다`,
      ],
      [qSub(one, end), "부분분수로 고칠 때 앞에 곱하는 수를 빠뜨렸다"],
      [over(qSub(q(1, an(2)), end)), "앞에 남는 항을 제2항으로 보았다"],
      [over(qAdd(one, end)), "남은 두 분수를 빼지 않고 더했다"],
      [
        q(N, (D + B) * (D * (N + 1) + B)),
        "합의 차를 전개할 때 상수를 빠뜨려 일반항을 잘못 구했다",
      ],
    ],
  };
}

// ── AL-020 상수항이 있는 S_n ──
function sumWithConstant(p: HighProblem): FivePatch {
  const [A, B, C, ans] = facts(p, "A", "B", "C", "ans") as [
    number,
    number,
    number,
    number,
  ];
  const [ask] = read(/일 때, \$([^$]*)\$의 값/, p.content) as [string];
  const rest = ask.split("+").length - 1;
  return {
    branch: "첫째항을 따로",
    // 더하는 항이 늘어도 풀이의 단계는 같다.
    difficulty: "응용",
    mistakes: [
      [ans - C, "제1항도 n이 2 이상일 때의 식에 넣어 구했다"],
      [
        ans + A * rest,
        "합의 차를 전개할 때 (n-1)의 제곱에서 나오는 상수를 빠뜨렸다",
      ],
      [ans + C * rest, "합의 차에서 상수항을 없애지 않고 남겼다"],
      [
        ans + 2 * A * rest,
        "합의 차를 전개할 때 (n-1)의 제곱에서 나오는 상수의 부호를 바꾸지 않았다",
      ],
      [ans - (A + B + C), "제1항을 더하지 않았다"],
    ],
  };
}

// ── AL-026 두 항의 비 ──
/**
 * 공비가 음수여도 구하는 항의 부호는 셈하지 않고 안다. 부호가 다른 오답을 둘까지만 앞에 둔다 —
 * 첫째는 부호만 반대인 값이다.
 */
function fewFlipped(ans: Q, list: readonly QPair[]): QPair[] {
  const [flip, ...rest] = list;
  const same = rest.filter(([v]) => v.n * ans.n > 0);
  const other = rest.filter(([v]) => v.n * ans.n <= 0);
  return [
    flip!,
    ...same.slice(0, 2),
    ...other.slice(0, 1),
    ...same.slice(2),
    ...other.slice(1),
  ];
}

function geomRatio(p: HighProblem, variant: number): FivePatch {
  const [i, j, k, m, V, rn, rd] = facts(
    p,
    "i",
    "j",
    "k",
    "m",
    "V",
    "rn",
    "rd",
  ) as [number, number, number, number, number, number, number];
  const r = q(rn, rd);
  const e = Math.abs(m - i);
  const forward = m > i;
  const times = (x: Q, n: number) => qMul(q(V), qPow(x, forward ? n : -n));
  const ans = times(r, e);
  const R = qPow(r, j - k);
  const act = forward ? "곱했다" : "나누었다";
  // 거듭제곱하는 정수 — 공비가 단위분수면 그 역수
  const unit = rd === 1 ? rn : rd * rn;
  const grows = (rd === 1) === forward;
  const mult = q(unit * e);
  const list = ranked(
    ans,
    [
      ...(rn < 0
        ? ([
            [
              qNeg(ans),
              e % 2 === 0
                ? "음수인 공비의 거듭제곱에서 부호를 음으로 셈했다"
                : "공비의 부호를 빠뜨리고 양수로 보았다",
            ],
            ...(rd > 1 && e > 1
              ? ([
                  [
                    forward
                      ? qMul(q(V), q(rn ** e, rd))
                      : qDiv(q(V), q(rn ** e, rd)),
                    "분수인 공비를 거듭제곱할 때 분모는 거듭제곱하지 않았다",
                  ],
                ] as const)
              : []),
          ] as const)
        : []),
      ...(forward
        ? []
        : ([[times(r, -e), "공비로 나누지 않고 곱했다"]] as const)),
      [qPow(r, m - i), `제${i}항의 값을 쓰지 않고 공비의 거듭제곱만 구했다`],
      [times(r, e + 1), `공비로 한 번 더 ${act}`],
      [times(r, e - 1), `공비로 한 번 덜 ${act}`],
      [times(R, 1), `주어진 두 항의 비를 그대로 한 번 ${act}`],
      [
        grows ? qMul(q(V), mult) : qDiv(q(V), mult),
        `공비의 ${rd === 1 ? "" : "역수의 "}거듭제곱을 셈할 때 지수 ${e}${eul(String(e))} 그대로 곱했다`,
      ],
      ...(forward
        ? ([[times(r, -e), "공비를 곱하지 않고 나누었다"]] as const)
        : []),
      ...(rn < 0
        ? []
        : ([[times(R, e), "주어진 두 항의 비를 공비로 보았다"]] as const)),
    ],
    rn < 0,
  );
  return {
    branch: `${rn < 0 ? "음수인 공비" : "양수인 공비"} · ${forward ? "뒤의 항" : "앞의 항"}`,
    // «따라서 …이므로» 가 겹친 줄 — 짝이 이미 열린 변형(0 ~ 9)의 해설은 못 바꾼다.
    ...(variant >= 100
      ? { solution: p.solution.replace(/^따라서 (\$[^$]*\$이므로)/m, "$1") }
      : {}),
    mistakes: rn < 0 ? fewFlipped(ans, list) : list,
  };
}

const SAME_AS_5 =
  "주어진 두 합의 비가 1:5로 v5와 같아 수만 비례하고 풀이가 같다";

export const BOOK: FiveBook = {
  "AL-001": { section: "시그마의 뜻과 성질", patch: sigmaLinear },
  "AL-002": { section: "등차수열", patch: arithTwoConditions },
  "AL-004": {
    section: "등비수열의 합",
    patch: geomTwoSums,
    drop: {
      7: "주어진 두 합이 v0과 비례하고 공비와 묻는 것이 같다",
      8: "주어진 두 합이 v6과 같아 공비와 첫째항을 구하는 풀이가 같다",
    },
    extra: [103, 119],
  },
  "AL-005": {
    section: "등비수열",
    patch: twoMeans,
    drop: { 8: "a의 값과 등비수열이 v2와 같아 뒤 절반의 셈과 답이 같다" },
    shortOnly: {
      7: "v6의 수를 모두 반으로 줄인 것이라 풀이가 같다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
    },
    extra: [108, 110],
  },
  "AL-010": {
    section: "거듭제곱근의 성질과 계산",
    patch: rootProduct,
    drop: {
      2: "마지막 식과 답이 v4와 같다",
      6: "마지막 식과 답이 v4와 같다",
    },
    extra: [106, 116],
  },
  "AL-017": {
    section: "등비수열의 합",
    patch: blockSums,
    drop: { 0: SAME_AS_5, 7: SAME_AS_5, 8: SAME_AS_5, 9: SAME_AS_5 },
    extra: [102, 106, 108, 111],
  },
  "AL-019": {
    section: "여러 가지 수열의 합",
    patch: partialFractions,
    drop: {
      4: "합의 식이 v3과 같고 마지막 항만 다르다",
      10: "합의 식이 v2와 같고 마지막 항만 다르다",
    },
    extra: [105, 115],
  },
  "AL-020": { section: "등차수열의 합", patch: sumWithConstant },
  "AL-026": {
    section: "등비수열",
    patch: geomRatio,
    shortOnly: {
      1: "공비의 부호를 빠뜨려도 정답이 나온다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
      9: "공비의 부호를 빠뜨려도 정답이 나온다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
      5: "v0과 두 항의 비(-8) · 공비를 곱하는 횟수(5)가 같다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
      8: "v6과 두 항의 비(625) · 공비를 곱하는 횟수(2)가 같다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
    },
    extra: [107, 116],
  },
};
