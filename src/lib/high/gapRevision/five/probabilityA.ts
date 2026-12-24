/**
 * 다섯 과목 새 판 — 확률과 통계 앞쪽 열여덟 유형(`gap2/probability.ts`).
 *
 * 발문을 바꾼 유형은 셋이다. PS-010(가운데 구간은 길이의 비로도 맞는다) · PS-015(중복순열을 쓰지 않던 발문에
 * 원소를 더했다) · PS-031(합만 되풀이하던 발문을 차 · 곱 · 배수로 바꿨다) — 모두 두 형식이 다 잠긴 발문이다.
 * 재검수 뒤 한 문항씩 더 바꿨다 — PS-003 v126 · PS-014 v8 · PS-033 v111(풀이가 겹치거나 잘못 풀어도 맞던 자리).
 */
import { nCr, nPr } from "../../h1Perm";
import { nHr } from "../../gap/probabilityGeometryB";
import { eul, ga, ro } from "../../josa";
import {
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
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
  type Wrongs,
} from "./shared";

type Pair = readonly [value: Wrong, why: string];

const num = (p: HighProblem) => Number(p.answer.slice(1, -1));
const facts = (p: HighProblem, ...names: string[]) =>
  names.map((k) => fact(p, k));
const factorial = (n: number) => nPr(n, n);

/** 정답과 크기가 열 배 넘게 다른 후보는 뒤로 보낸다. 차례는 그대로다. 글자열(근호)은 가깝다고 본다. */
function near(answer: number, list: readonly Pair[]): Wrongs {
  const close = ([v]: Pair) => {
    if (typeof v === "string") return true;
    const x = Math.abs((typeof v === "number" ? v : qValue(v)) / answer);
    return x <= 10 && x >= 0.1;
  };
  return [...list.filter(close), ...list.filter((x) => !close(x))];
}

const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error(`바꿀 글이 없다: ${from}`);
  return text.replace(from, () => to);
};

// ── PS-003 숫자를 중복하여 만든 자연수 ──
function repeatedDigits(p: HighProblem, v: number): FivePatch {
  const [n0, r, kind] = facts(p, "n", "r", "kind") as [number, number, number];
  const branch = ["자연수", "짝수", "홀수"][kind]!;
  if (v === 0 || v === 7) return { branch, mistakes: "first" };
  // 처음 판은 숫자가 여섯 개까지다 — v126 은 일곱 개로 늘려 v0 과 셈을 가른다.
  const seven = v === 126;
  const n = seven ? 7 : n0;
  if (kind === 0)
    return {
      branch,
      ...(seven
        ? {
            content:
              "$7$개의 숫자 $0, 2, 3, 5, 7, 8, 9$에서 중복을 허용하여 만들 수 있는 세 자리 자연수의 개수를 구하시오.",
            answer: "$294$",
            solution: [
              "백의 자리에는 $0$이 올 수 없으므로 $6$가지이다.",
              "나머지 $2$개의 자리에는 $7$개의 숫자에서 중복을 허용하여 $2$개를 택해 나열하면 되므로 ${}_{7}\\Pi_{2}=7^{2}=49$가지이다.",
              "따라서 구하는 개수는 $6\\times 49=294$",
            ].join("\n"),
          }
        : {}),
      mistakes: [
        [n ** r, "맨 앞자리에 0이 올 수 있다고 보았다"],
        [(n - 1) ** r, "모든 자리에 0이 올 수 없다고 보았다"],
        [
          (n - 1) * nPr(n - 1, r - 1),
          "한 번 쓴 숫자를 다시 쓸 수 없다고 보았다",
        ],
        [
          (n - 1) ** 2 * n ** (r - 2),
          "맨 앞자리 다음 자리에도 0이 올 수 없다고 보았다",
        ],
      ],
    };
  const [list] = read(/숫자 \$([^$]*)\$에서/, p.content) as [string];
  const last = list
    .split(", ")
    .filter((d) => Number(d) % 2 === (kind === 1 ? 0 : 1)).length;
  const mid = n ** (r - 2);
  const other = kind === 1 ? "홀수" : "짝수";
  return {
    branch,
    mistakes: [
      [n * mid * last, "맨 앞자리에 0이 올 수 있다고 보았다"],
      [
        (n - 1) * mid * (n - last),
        `${branch}가 아니라 ${other}의 개수를 구했다`,
      ],
      [last * (n - 1) ** (r - 1), "가운데 자리에도 0이 올 수 없다고 보았다"],
      [
        (kind === 1 ? n - 1 + (last - 1) * (n - 2) : last * (n - 2)) * mid,
        "일의 자리에 쓴 숫자는 맨 앞자리에 다시 올 수 없다고 보았다",
      ],
      [(n - 1) * n * mid, `${branch}라는 조건을 쓰지 않았다`],
    ],
  };
}

// ── PS-004 최단 거리로 가는 경우의 수 ──
const paths = (right: number, up: number) => nCr(right + up, up);

function shortestPaths(p: HighProblem): FivePatch {
  const [mode, w, h] = facts(p, "mode", "w", "h") as [number, number, number];
  const answer = num(p);
  const total = paths(w, h);
  if (mode === 0)
    return {
      branch: "직사각형 도로망",
      mistakes: near(answer, [
        [paths(w - 1, h), "오른쪽으로 가는 칸을 하나 덜 세었다"],
        [paths(w + 1, h), "오른쪽으로 가는 칸의 수 대신 세로 도로의 수를 썼다"],
        [w * h, "가로의 칸 수와 세로의 칸 수를 곱했다"],
        [paths(w, h - 1), "위쪽으로 가는 칸을 하나 덜 세었다"],
        [(w + 1) * (h + 1), "교차점의 개수를 세었다"],
      ]),
    };
  if (mode !== 3) return { branch: "점을 지나는 길", mistakes: "first" };
  // 해설에서 빠진 모퉁이마다 [가로 칸, 세로 칸, 그 도로를 지나는 경우의 수]를 읽는다
  const cuts = [
    ...p.solution.matchAll(
      /(왼쪽 위|오른쪽 아래)의 없는 도로를 지나는 것은 (?:처음|마지막) \$(\d+)\$칸을 모두 (위쪽|오른쪽)으로 가는 경우이고, 그 경우의 수는 \$(?:[^$]*=)?(\d+)\$/g,
    ),
  ].map(([, corner, len, dir, lost]) => ({
    corner: corner!,
    cw: dir === "오른쪽" ? w - Number(len) + 1 : 1,
    ch: dir === "위쪽" ? h - Number(len) + 1 : 1,
    tall: dir === "위쪽",
    lost: Number(lost),
  }));
  if (cuts.length !== fact(p, "cuts"))
    throw new Error("빠진 모퉁이를 다 못 읽었다");
  const lost = cuts.reduce((s, c) => s + c.lost, 0);
  if (total - lost !== answer) throw new Error("빠진 도로의 셈이 다르다");
  const ends = cuts.reduce(
    (s, c) => s + (c.tall ? paths(w, c.ch) : paths(c.cw, h)),
    0,
  );
  const inner = cuts.reduce(
    (s, c) => s + paths(c.cw, h - c.ch) * paths(w - c.cw, c.ch),
    0,
  );
  return {
    branch: cuts.length === 1 ? "모퉁이 하나가 빠진 도로망" : "모퉁이 둘",
    mistakes: near(answer, [
      [total, "없는 도로를 생각하지 않고 모든 경우를 세었다"],
      ...(cuts.length === 2
        ? cuts.map((c, i): Pair => [
            total - cuts[1 - i]!.lost,
            `${c.corner}의 없는 도로를 지나는 경우를 빼지 않았다`,
          ])
        : ([
            [total - ends, "없는 도로가 끝나는 교차점을 지나는 길을 모두 뺐다"],
            [
              total - inner,
              "빠진 모퉁이 안쪽의 교차점을 지나는 길을 모두 뺐다",
            ],
          ] as Pair[])),
      [lost, "없는 도로를 지나는 경우의 수를 답했다"],
      [total - cuts.length, "모퉁이의 꼭짓점을 지나는 길만 뺐다"],
    ]),
  };
}

// ── PS-007 이항정리의 계수 ──
function binomialCoefficient(p: HighProblem, v: number): FivePatch {
  const [n, k, a, b, two] = facts(p, "n", "k", "a", "b", "two") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const branch = two ? "문자가 둘인 식" : a === 1 ? "x+b 꼴" : "ax+b 꼴";
  const r = n - k;
  const C = nCr(n, r);
  if (v === 2)
    return {
      branch,
      mistakes: [
        [nCr(n, r + 1), "r의 값을 하나 크게 정했다"],
        [nCr(n - 1, r), "파스칼의 삼각형에서 한 줄 위의 수를 읽었다"],
        [1, "이항계수를 곱하지 않았다"],
        [nCr(n + 1, r), "파스칼의 삼각형에서 한 줄 아래의 수를 읽었다"],
      ],
    };
  const co = (i: number) => nCr(n, i) * a ** i * b ** (n - i);
  return {
    branch,
    ...(b > 1 && !two
      ? {
          solution: swap(p.solution, `(${b})^{r}`, `\\times ${b}^{r}`),
        }
      : {}),
    mistakes: near(co(k), [
      [C * a ** r * b ** k, "두 항의 지수를 서로 바꾸어 썼다"],
      ...(b > 1
        ? ([
            [
              C * a ** k * b * r,
              `상수항의 거듭제곱을 ${b}×${r}${ro(String(r))} 셈했다`,
            ],
          ] as Pair[])
        : []),
      ...(a > 1
        ? ([[C * b ** r, "x의 계수의 거듭제곱을 곱하지 않았다"]] as Pair[])
        : []),
      ...(b > 1
        ? ([[C * a ** k, "상수항의 거듭제곱을 곱하지 않았다"]] as Pair[])
        : []),
      [a ** k * b ** r, "이항계수를 곱하지 않았다"],
      [co(k + 1), `x의 지수가 ${k + 1}인 항의 계수를 구했다`],
      [
        co(k - 1),
        k === 1
          ? "상수항을 구했다"
          : `x의 지수가 ${k - 1}인 항의 계수를 구했다`,
      ],
    ]),
  };
}

// ── PS-009 이항계수의 합 ──
function binomialSums(p: HighProblem): FivePatch {
  if (fact(p, "form") === 0) return { branch: "한 줄의 합", mistakes: "first" };
  const [a, m, d] = facts(p, "a", "m", "d") as [number, number, number];
  const [whole, head] = [nCr(m + 1, d + 1), nCr(a, d + 1)];
  return {
    branch: "대각선의 합",
    mistakes: [
      [whole, `더해 준 ${a}C${d + 1}${eul(String(d + 1))} 다시 빼지 않았다`],
      [
        nCr(m, d + 1) - head,
        `마지막 항 ${m}C${m - d}${eul(String(m - d))} 더하지 않았다`,
      ],
      [
        nCr(m + 2, d + 1) - head,
        `되풀이하여 더한 결과를 ${m + 2}C${d + 1}${ro(String(d + 1))} 잘못 정했다`,
      ],
      [
        nCr(m + 1, d) - head,
        `되풀이하여 더한 결과를 ${m + 1}C${d}${ro(String(d))} 잘못 정했다`,
      ],
    ],
  };
}

// ── PS-010 일차함수인 확률밀도함수 ──
/** 새로 묻는 구간 — 구간의 길이의 비로는 정답이 나오지 않게 한쪽으로 치우친다. */
const INTERVAL: Record<number, readonly [number, number]> = {
  2: [0, 1],
  9: [2, 4],
};
function linearDensity(p: HighProblem, v: number): FivePatch {
  const [form, a, c, s0, t0] = facts(p, "form", "a", "c", "s", "t") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const [s, t] = INTERVAL[v]!;
  const g = (x: number) => (form === 1 ? a - x : form === 2 ? x + c : x);
  const k = q(2, a * (g(0) + g(a)));
  const [hs, ht] = [qMul(k, q(g(s))), qMul(k, q(g(t)))];
  const w = t - s;
  const answer = qMul(qAdd(hs, ht), q(w, 2));
  const ev = `\\mathrm{P}(${s}\\le X\\le ${t})`;
  return {
    branch: form === 1 ? "줄어드는 일차함수" : "늘어나는 일차함수",
    content: swap(p.content, `\\mathrm{P}(${s0}\\le X\\le ${t0})`, ev),
    answer: `$${qTex(answer)}$`,
    solution: [
      p.solution.split("\n")[0]!,
      `$f(${s})=${qTex(hs)}$, $f(${t})=${qTex(ht)}$이고, 구하는 확률은 $x=${s}$에서 $x=${t}$까지의 사다리꼴의 넓이와 같다.`,
      `따라서 $${ev}=\\dfrac{1}{2}\\times \\left(${qTex(hs)}+${qTex(ht)}\\right)\\times ${w}=${qTex(answer)}$`,
    ].join("\n"),
    mistakes: [
      [q(w, a), "확률밀도함수를 쓰지 않고 구간의 길이의 비를 구했다"],
      [
        qMul(ht, q(w)),
        "사다리꼴이 아니라 오른쪽 끝의 높이로 직사각형의 넓이를 구했다",
      ],
      [
        qMul(hs, q(w)),
        "사다리꼴이 아니라 왼쪽 끝의 높이로 직사각형의 넓이를 구했다",
      ],
      [qMul(q(2), answer), "사다리꼴의 넓이에서 1/2을 곱하지 않았다"],
      [qSub(q(1), answer), "구간의 바깥에 있을 확률을 구했다"],
    ],
  };
}

// ── PS-011 분수가 든 이항정리 ──
function fractionalBinomial(p: HighProblem, v: number): FivePatch {
  const [n, r, c] = facts(p, "n", "r", "c") as [number, number, number];
  if (fact(p, "find") === 1) {
    if (v !== 6) throw new Error("a를 찾는 발문은 v6 하나다");
    const C = nCr(n, r);
    const given = C * c ** r;
    return {
      branch: "계수를 주고 a 찾기",
      mistakes: [
        [c ** r, "a²의 값을 답했다"],
        [given / C / 2, "a²을 2a로 셈했다"],
        [2, "a의 지수를 4로 잘못 정하여 a⁴=16을 풀었다"],
        [given / n, "r을 1로 잘못 정하여 7a=336을 풀었다"],
      ],
    };
  }
  const C = nCr(n, r);
  const answer = num(p);
  const co = (i: number) => nCr(n, i) * c ** i;
  const [pw, down] = facts(p, "p", "v") as [number, number];
  const expo = (i: number) => pw * n - (pw + down) * i;
  const branch = c < 0 ? "빼는 식의 계수" : "더하는 식의 계수";
  if (v === 2)
    return {
      branch,
      mistakes: [
        [nCr(n, 1), "r을 1로 잘못 정하여 x의 지수가 5인 항의 계수를 구했다"],
        [nPr(n, r), "이항계수를 셈할 때 2!로 나누지 않았다"],
        [1, "이항계수를 곱하지 않았다"],
        [r, "계수가 아니라 r의 값을 답했다"],
      ],
    };
  const wrongR = (i: number): Pair => [
    co(i),
    `r을 ${i}${ro(String(i))} 잘못 정하여 ${expo(i) === 0 ? "상수항을" : `x의 지수가 ${expo(i)}인 항의 계수를`} 구했다`,
  ];
  const size = Math.abs(c);
  return {
    branch,
    ...(v === 5 ? { difficulty: "응용" as const } : {}),
    mistakes: near(answer, [
      ...(c < 0
        ? ([
            [
              -answer,
              r % 2
                ? "분수 앞의 음의 부호를 빠뜨렸다"
                : "음수를 짝수 번 곱한 값을 음수로 셈했다",
            ],
          ] as Pair[])
        : []),
      wrongR(r + 1),
      ...(size > 1
        ? ([[C * c ** (n - r), "두 항의 지수를 서로 바꾸어 썼다"]] as Pair[])
        : []),
      [C, "이항계수만 구하고 분수의 분자를 곱하지 않았다"],
      [c ** r, "이항계수를 곱하지 않았다"],
      ...(r > 1
        ? ([
            [C * c, "분수의 분자를 거듭제곱하지 않고 한 번만 곱했다"],
            [
              C * c * r,
              `분자의 거듭제곱을 ${size}×${r}${ro(String(r))} 셈했다`,
            ],
          ] as Pair[])
        : []),
      wrongR(r - 1),
      [C * c ** (r - 1), "분수의 분자를 한 번 덜 곱했다"],
    ]),
  };
}

// ── PS-013 같은 문자가 있는 나열 ──
const lettersOf = (p: HighProblem): number[] => {
  const [list] = read(/문자 \$([^$]*)\$/, p.content) as [string];
  const seen = new Map<string, number>();
  for (const x of list.split(", ")) seen.set(x, (seen.get(x) ?? 0) + 1);
  return [...seen.values()];
};
const multi = (counts: readonly number[]) =>
  counts.reduce(
    (x, c) => x / factorial(c),
    factorial(counts.reduce((a, b) => a + b, 0)),
  );

function repeatedLetters(p: HighProblem, v: number): FivePatch {
  const counts = lettersOf(p);
  const n = fact(p, "n");
  const answer = num(p);
  if (fact(p, "ends") === 1) {
    const branch = "양 끝이 정해진 나열";
    if (v === 1)
      return {
        branch,
        mistakes: [
          [12, "양 끝의 두 p의 자리를 바꾼 것을 다른 나열로 세었다"],
          [24, "남은 네 문자를 모두 다른 것으로 보고 나열했다"],
          [30, "양 끝에 놓은 p를 하나만 빼고 나머지를 나열했다"],
          [15, "여섯 자리에서 두 p의 자리를 정하는 경우의 수를 구했다"],
        ],
      };
    if (v < 100) return { branch, mistakes: "first" };
    const at = fact(p, "at");
    const rest = counts.map((c, i) => (i === at ? c - 2 : c));
    const [L] = read(/모두 \$([a-z])\$[이가] 오는/, p.content) as [string];
    return {
      branch,
      mistakes: [
        [2 * answer, `양 끝의 두 ${L}의 자리를 바꾼 것을 다른 나열로 세었다`],
        [multi(counts), "양 끝의 조건을 쓰지 않았다"],
        [
          multi(rest.map((c, i) => (i === at ? c + 1 : c))),
          `양 끝에 놓은 ${L}를 하나만 빼고 나머지를 나열했다`,
        ],
        [multi(counts) - answer, `양 끝에 모두 ${L}가 오는 경우를 뺐다`],
        [
          factorial(n - 2),
          `남은 ${n - 2}개의 문자를 모두 다른 것으로 보고 나열했다`,
        ],
      ],
    };
  }
  const all = factorial(n);
  if (counts.length === 2) {
    const [c1, c2] = counts as [number, number];
    const small = Math.min(c1, c2);
    return {
      branch: "두 종류의 문자",
      mistakes: [
        [answer * factorial(small), `${n}!을 ${small}!로 나누지 않았다`],
        [c1 * c2, "두 문자의 개수를 곱했다"],
        [n * c1, "전체 개수와 앞 문자의 개수를 곱했다"],
        [n * c2, "전체 개수와 뒤 문자의 개수를 곱했다"],
      ],
    };
  }
  const branch = "세 종류의 문자";
  if (v < 100) return { branch, mistakes: "first" };
  const max = Math.max(...counts);
  const others = counts.filter((_, i) => i !== counts.indexOf(max));
  return {
    branch,
    mistakes: near(answer, [
      [answer * 2, `${n}!을 2!로 한 번 덜 나누었다`],
      [
        multi([max, n - max]),
        `${max}개인 문자가 아닌 두 문자를 같은 것으로 보았다`,
      ],
      ...(others.includes(1)
        ? ([
            [
              multi(counts.filter((c) => c > 1)),
              "한 개뿐인 문자를 빼고 나머지만 나열했다",
            ],
          ] as Pair[])
        : ([[all / factorial(max), `${max}!로만 나누었다`]] as Pair[])),
      ...(max > 3
        ? ([
            [
              all / counts.reduce((a, b) => a * b, 1),
              "계승이 아니라 같은 문자의 개수로 나누었다",
            ],
          ] as Pair[])
        : ([
            [
              multi([n - 2, 2]),
              `${max}개인 문자와 2개인 한 문자를 같은 것으로 보았다`,
            ],
          ] as Pair[])),
    ]),
  };
}

// ── PS-014 줄지 않는 함수의 개수 ──
function risingFunctions(p: HighProblem, v: number): FivePatch {
  const lines = p.solution.split("\n");
  if (v === 1) {
    lines[1] =
      "$f(1)$의 값은 $f(2)$의 값 이하에서 택하고, $f(4)$, $f(5)$, $f(6)$의 값은 $f(3)$의 값 이상에서 중복을 허용하여 $3$개를 택하면 정해진다.";
    for (const [i, u] of [
      [2, 1],
      [3, 2],
      [4, 3],
    ] as const)
      lines[i] = swap(lines[i]!, `{}_{${u}}\\mathrm{H}_{1}`, String(u));
    return {
      branch: "이웃한 두 함숫값의 합",
      solution: lines.join("\n"),
      mistakes: [
        [78, "f(2)가 f(3)보다 큰 순서쌍까지 세어 두 배로 셈했다"],
        [15, "f(1)의 값을 정하는 경우의 수를 곱하지 않았다"],
        [21, "앞쪽과 뒤쪽의 경우의 수를 곱하지 않고 더했다"],
        [9, "순서쌍이 (3, 4)인 경우를 빠뜨렸다"],
      ],
    };
  }
  if (v !== 8) throw new Error(`PS-014 v${v}`);
  // 처음 발문의 f(4)=3 은 3H3 이라 중복조합의 두 수를 바꾸어도 맞는다 — f(4)=4 로 묻는다.
  return {
    branch: "한 함숫값",
    content: swap(p.content, "(가) $f(4)=3$", "(가) $f(4)=4$"),
    answer: "$80$",
    solution: [
      "조건 (나)에서 $f(1)$, $f(2)$, $f(3)$의 값은 $4$ 이하이고, $f(5)$의 값은 $4$ 이상이다.",
      "$1$부터 $4$까지의 $4$개에서 중복을 허용하여 $3$개를 택하면 크기순으로 앞쪽의 함숫값이 정해지므로 ${}_{4}\\mathrm{H}_{3}={}_{6}\\mathrm{C}_{3}=20$가지이다.",
      "$f(5)$의 값은 $4$, $5$, $6$, $7$ 중 하나이므로 $4$가지이다.",
      "따라서 구하는 함수의 개수는 $20\\times 4=80$",
    ].join("\n"),
    mistakes: [
      [60, "4H3을 3H4로 바꾸어 셈했다"],
      [24, "앞쪽과 뒤쪽의 경우의 수를 곱하지 않고 더했다"],
      [256, "앞쪽의 세 함숫값을 크기에 상관없이 중복순열로 세었다"],
      [210, "조건 (가)를 쓰지 않고 나머지 네 함숫값을 1부터 7까지에서 택했다"],
    ],
  };
}

// ── PS-015 조건이 있는 함수의 개수 ──
/**
 * 원소가 셋이라 중복순열을 쓰지 않던 발문에 원소 4, 5를 더한다.
 * Y 의 원소가 4개면 4²=2⁴ 이라 밑과 지수를 바꾸어도 맞으므로 원소 6까지 더한다.
 */
function restrictedFunctions(p: HighProblem): FivePatch {
  const n = fact(p, "n");
  const lines = p.solution.split("\n");
  const [k] = read(/의 \$(\d)\$개이다/, lines[0]!).map(Number) as [number];
  const [list] = read(/[은는] \$(\(.*\))\$의/, lines[0]!) as [string];
  // 순서를 생각하지 않고 센 쌍의 수
  const unordered = [...list.matchAll(/\((\d), (\d)\)/g)].filter(
    ([, a, b]) => Number(a) <= Number(b),
  ).length;
  const ban = fact(p, "ban");
  const more = n === 4 ? [4, 5, 6] : [4, 5];
  const e = more.length;
  const word = e === 3 ? "세" : "두";
  const answer = k * (n - 1) * n ** e;
  return {
    branch: "합과 제외 조건",
    content: swap(
      p.content,
      "X=\\{1, 2, 3\\}",
      `X=\\{1, 2, 3, ${more.join(", ")}\\}`,
    ),
    answer: `$${answer}$`,
    solution: [
      lines[0]!,
      lines[1]!,
      `나머지 ${word} 원소 ${more.map((x) => `$${x}$`).join(", ")}의 함숫값을 정하는 경우의 수는 $\{}_{${n}}\\Pi_{${e}}=${n}^{${e}}=${n ** e}$이다.`,
      `따라서 구하는 함수의 개수는 $${k}\\times ${n - 1}\\times ${n ** e}=${answer}$`,
    ].join("\n"),
    mistakes: [
      ...(e === 3
        ? ([
            [
              k * (n - 1) * e ** n,
              `나머지 세 원소의 함숫값을 정할 때 밑과 지수를 바꾸어 ${e}의 ${n}제곱으로 셈했다`,
            ],
          ] as Pair[])
        : []),
      [
        k * n ** (e + 1),
        `함숫값이 ${ban}${ga(String(ban))} 아니라는 조건을 쓰지 않았다`,
      ],
      [
        unordered * (n - 1) * n ** e,
        "합이 같은 두 함숫값의 순서를 바꾼 경우를 세지 않았다",
      ],
      [
        k * (n - 1) * nPr(n, e),
        `나머지 ${word} 원소의 함숫값이 서로 달라야 한다고 보았다`,
      ],
      [
        k * (n - 1) ** (e + 1),
        `나머지 ${word} 원소의 함숫값도 ${ban}${ga(String(ban))} 될 수 없다고 보았다`,
      ],
    ],
  };
}

// ── PS-019 이항분포의 평균 ──
const rootTex = (x: Q) => surdTex(surd(0, 1, x.n * x.d, x.d));

function binomialMean(p: HighProblem): FivePatch {
  const [n, pn, pd] = facts(p, "n", "pn", "pd") as [number, number, number];
  const pr = q(pn, pd);
  const no = qSub(q(1), pr);
  const mean = qMul(q(n), pr);
  const spread = qMul(mean, no);
  return {
    branch: "한 갈래",
    mistakes: near(qValue(mean), [
      [qMul(q(n), no), "사건이 일어나지 않을 확률을 곱했다"],
      [spread, "평균이 아니라 분산을 구했다"],
      [n, "시행 횟수를 답했다"],
      [qMul(mean, pr), "확률을 두 번 곱했다"],
      [qDiv(q(n), pr), "시행 횟수를 확률로 나누었다"],
      [rootTex(spread), "평균이 아니라 표준편차를 구했다"],
    ]),
  };
}

// ── PS-020 주머니에서 공 꺼내기 ──
function sameColour(p: HighProblem, v: number): FivePatch {
  const [mode, w, b, r] = facts(p, "mode", "w", "b", "r") as [
    number,
    number,
    number,
    number,
  ];
  const all = w + b;
  const T = nCr(all, r);
  if (v === 5 && mode === 1 && r === 2)
    return {
      branch: "적어도 한 개",
      mistakes: [
        [q(nCr(b, r), T), "두 공이 모두 파란 공일 확률을 답했다"],
        [
          q(2 * w, all),
          "두 공이 각각 노란 공일 확률을 더하고 겹치는 경우를 빼지 않았다",
        ],
        [
          q(all ** r - b ** r, all ** r),
          "꺼낸 공을 다시 넣는 것으로 보고 셈했다",
        ],
        [q(nCr(w, r), T), "두 공이 모두 노란 공일 확률을 구했다"],
      ],
    };
  if (v !== 102 || mode !== 0) throw new Error(`PS-020 v${v}`);
  return {
    branch: "모두 같은 색",
    mistakes: [
      [q(w * b, T), "두 공의 색이 서로 다를 확률을 구했다"],
      [q(nCr(w, r), T), "두 공이 모두 빨간 공일 확률만 구했다"],
      [q(nCr(b, r), T), "두 공이 모두 파란 공일 확률만 구했다"],
      [q(w ** r + b ** r, all ** r), "꺼낸 공을 다시 넣는 것으로 보고 셈했다"],
    ],
  };
}

// ── PS-021 확률밀도함수의 그래프 ──
function densityGraph(p: HighProblem, v: number): FivePatch {
  if (v === 0)
    return {
      branch: "꼭대기에서 끝까지",
      mistakes: [
        [q(2, 3), "삼각형의 넓이에서 1/2을 곱하지 않았다"],
        [q(1, 6), "k를 구할 때 1/2을 곱하지 않아 k의 값을 1/3로 잘못 구했다"],
        [q(1, 2), "k의 값을 구하지 않고 1로 보았다"],
        [q(2, 9), "k의 값에 구간의 길이의 비를 곱했다"],
      ],
    };
  if (v !== 1) throw new Error(`PS-021 v${v}`);
  return {
    branch: "원점에서 끝까지 한 선분",
    solution: swap(
      swap(
        p.solution,
        "$x$축으로 둘러싸인",
        "$x$축 및 직선 $x=6$으로 둘러싸인",
      ),
      "꺾인 점 사이에서 그래프는 선분이므로",
      "그래프는 원점과 점 $(6, k)$를 잇는 선분이므로",
    ),
    mistakes: [
      [q(1, 6), "그래프를 쓰지 않고 구간의 길이의 비를 구했다"],
      [
        q(1, 3),
        "사다리꼴이 아니라 오른쪽 끝의 높이로 직사각형의 넓이를 구했다",
      ],
      [q(5, 18), "사다리꼴이 아니라 왼쪽 끝의 높이로 직사각형의 넓이를 구했다"],
      [q(25, 36), "X의 값이 0 이상 5 이하일 확률을 구했다"],
    ],
  };
}

// ── PS-023 확률질량함수로 주어진 이항분포 ──
function massFunction(p: HighProblem): FivePatch {
  const [mode, n, pn, pd] = facts(p, "mode", "n", "pn", "pd") as [
    number,
    number,
    number,
    number,
  ];
  const pr = q(pn, pd);
  const no = qSub(q(1), pr);
  const mean = qMul(q(n), pr);
  const spread = qMul(mean, no);
  const other = qMul(q(n), no);
  const root = rootTex(spread);
  if (mode === 0)
    return {
      branch: "평균",
      mistakes: near(qValue(mean), [
        [other, "사건이 일어나지 않을 확률을 곱했다"],
        [spread, "평균이 아니라 분산을 구했다"],
        [n, "시행 횟수를 답했다"],
        [qMul(mean, pr), "확률을 두 번 곱했다"],
      ]),
    };
  if (mode !== 1) throw new Error("제곱의 평균은 고칠 것이 없다");
  return {
    branch: "분산",
    mistakes: near(qValue(spread), [
      [mean, "분산이 아니라 평균을 구했다"],
      [other, "사건이 일어날 확률을 곱하지 않았다"],
      [root, "분산이 아니라 표준편차를 구했다"],
      [qMul(mean, pr), "일어나지 않을 확률 대신 일어날 확률을 한 번 더 곱했다"],
    ]),
  };
}

// ── PS-024 거듭제곱의 나머지 ──
function powerRemainder(p: HighProblem): FivePatch {
  const [M, s, e] = facts(p, "M", "s", "e") as [number, number, number];
  const mod = M * M;
  const norm = (x: number) => ((x % mod) + mod) % mod;
  const first = s ** e;
  const sign = s ** (e - 1);
  const second = sign * e * M;
  const head = first + second;
  const answer = num(p);
  if (norm(head) !== answer) throw new Error("나머지의 셈이 다르다");
  const abs = Math.abs(head % mod);
  const flip: Pair = [norm(second - first), "상수항의 부호를 반대로 썼다"];
  const list: Pair[] = [
    ...(s < 0 ? [flip] : []),
    [norm(second), "이항정리로 전개한 식의 상수항을 빠뜨렸다"],
    ...(head < 0
      ? ([[abs, "음수인 나머지에서 부호만 떼고 답했다"]] as Pair[])
      : []),
    [norm(first - second), "둘째 항의 부호를 반대로 썼다"],
    [
      norm(first + sign * e * (M + s)),
      `둘째 항에서 ${M} 대신 ${M + s}${eul(String(M + s))} 곱했다`,
    ],
    [norm(first + sign * e), `둘째 항에서 ${M}${eul(String(M))} 곱하지 않았다`],
    ...(s > 0 ? [flip] : []),
  ];
  return {
    branch: s > 0 ? "1을 더한 밑" : "1을 뺀 밑",
    mistakes: near(
      answer,
      list.filter(([v]) => v !== 0),
    ),
  };
}

// ── PS-026 부분분수로 구하는 확률 ──
function telescopingMass(p: HighProblem, v: number): FivePatch {
  const [form, n, kind, j] = facts(p, "form", "n", "kind", "j") as [
    number,
    number,
    number,
    number,
  ];
  const branch = ["x(x+1) 꼴", "(x+1)(x+2) 꼴", "(2x-1)(2x+1) 꼴"][form]!;
  if (v === 2) return { branch, mistakes: "first" };
  const step = form === 2 ? 2 : 1;
  const left = (x: number) => (form === 2 ? 2 * x - 1 : x + form);
  const term = (x: number) => q(1, left(x) * (left(x) + step));
  const upTo = (lo: number, hi: number) => {
    let out = q(0);
    for (let x = lo; x <= hi; x += 1) out = qAdd(out, term(x));
    return out;
  };
  const S = upTo(1, n);
  const k = qDiv(q(1), S);
  const [lo, hi] = [
    [j, j],
    [1, j],
    [j, n],
  ][kind] as [number, number];
  const part = upTo(lo, hi);
  const answer = qMul(k, part);
  const [sym] = read(/단, \$([ak])\$/, p.content) as [string];
  // 지우고 남는 항을 잘못 잡은 합
  const early = qMul(qSub(q(1, left(1)), q(1, left(n))), q(1, step));
  const fromOne = qSub(q(1), q(1, left(n) + step));
  const list: Pair[] = [
    [part, `상수 ${sym}의 값을 곱하지 않았다`],
    [
      qDiv(part, early),
      "이웃한 항끼리 지우고 남는 마지막 항을 하나 앞의 것으로 잘못 잡았다",
    ],
    ...(form === 1
      ? ([
          [
            qDiv(part, fromOne),
            "이웃한 항끼리 지우고 남는 첫 항을 1로 잘못 잡았다",
          ],
        ] as Pair[])
      : []),
    ...(form === 2
      ? ([
          [qDiv(part, qMul(q(2), S)), "부분분수로 바꿀 때 1/2을 곱하지 않았다"],
        ] as Pair[])
      : []),
    ...(kind === 0
      ? ([
          [qMul(k, term(j - 1)), `X의 값이 ${j - 1}일 확률을 구했다`],
          [qMul(k, term(j + 1)), `X의 값이 ${j + 1}일 확률을 구했다`],
        ] as Pair[])
      : ([
          [qMul(k, term(j)), `X의 값이 ${j}일 확률만 구했다`],
          [qSub(q(1), answer), `X의 값이 ${j}보다 클 확률을 구했다`],
        ] as Pair[])),
    [qMul(S, part), `상수 ${sym} 대신 그 역수를 곱했다`],
  ];
  return {
    branch,
    difficulty: "응용",
    // 확률이 1을 넘는 값은 셈하지 않고 지워진다
    mistakes: near(
      qValue(answer),
      list.filter(([x]) => qValue(x as Q) < 1),
    ),
  };
}

// ── PS-030 거듭제곱의 합의 계수 ──
function sumOfPowers(p: HighProblem): FivePatch {
  const [r, a, b] = facts(p, "r", "a", "b") as [number, number, number];
  if (a > r) throw new Error("앞을 빼는 발문은 고칠 것이 없다");
  const whole = nCr(b + 1, r + 1);
  return {
    branch: "앞이 비지 않은 합",
    mistakes: [
      [nCr(b, r), "마지막 항의 전개식에서만 계수를 구했다"],
      [nCr(b + 1, r), `합을 ${b + 1}C${r}${ro(String(r))} 잘못 정했다`],
      [nCr(b + 2, r + 1), "더하는 항을 하나 더 있는 것으로 보았다"],
      [
        whole - 1,
        `${r}C${r}${eul(String(r))} 빠뜨리고 ${r + 1}C${r}부터 더했다`,
      ],
    ],
  };
}

// ── PS-031 두 주사위 ──
type Dice = { ask: string; count: number; line: string } & Pick<
  FivePatch,
  "branch" | "mistakes"
>;
/** 합이 7 · 8인 발문의 되풀이를 바꾼 물음. 합이 7일 확률은 한 눈이 나올 확률 1/6 과도 같다. */
const DICE: Record<number, Dice> = {
  1: {
    ask: "나오는 두 눈의 수의 합이 $5$ 이하일 확률을 구하시오.",
    branch: "눈의 수의 합의 범위",
    count: 10,
    line: "합이 $5$ 이하인 경우는 합이 $2$, $3$, $4$, $5$일 때이고, 그 경우의 수는 차례로 $1$, $2$, $3$, $4$이므로 모두 $1+2+3+4=10$가지이다.",
    mistakes: [
      [q(6, 36), "두 눈의 수를 서로 바꾼 경우를 세지 않았다"],
      [q(6, 21), "순서를 생각하지 않은 21가지가 같은 정도로 일어난다고 보았다"],
      [q(4, 11), "합이 2부터 12까지 같은 정도로 일어난다고 보았다"],
      [q(4, 36), "합이 5인 경우만 세었다"],
    ],
  },
  3: {
    ask: "나오는 두 눈의 수의 차가 $2$일 확률을 구하시오.",
    branch: "눈의 수의 차",
    count: 8,
    line: "차가 $2$인 경우는 $(1, 3), (2, 4), (3, 5), (4, 6), (3, 1), (4, 2), (5, 3), (6, 4)$의 $8$가지이다.",
    mistakes: [
      [q(4, 36), "두 눈의 수를 서로 바꾼 경우를 세지 않았다"],
      [q(4, 21), "순서를 생각하지 않은 21가지가 같은 정도로 일어난다고 보았다"],
      [q(1, 6), "차가 0부터 5까지 같은 정도로 일어난다고 보았다"],
      [q(10, 36), "차가 1인 경우를 세었다"],
    ],
  },
  6: {
    ask: "나오는 두 눈의 수의 곱이 $12$일 확률을 구하시오.",
    branch: "눈의 수의 곱",
    count: 4,
    line: "곱이 $12$인 경우는 $(2, 6), (3, 4), (4, 3), (6, 2)$의 $4$가지이다.",
    mistakes: [
      [q(2, 36), "두 눈의 수를 서로 바꾼 경우를 세지 않았다"],
      [q(2, 21), "순서를 생각하지 않은 21가지가 같은 정도로 일어난다고 보았다"],
      [q(6, 36), "주사위에 없는 눈 12가 나오는 (1, 12), (12, 1)까지 세었다"],
      [q(12, 36), "경우의 수 대신 곱 12를 36으로 나누었다"],
    ],
  },
  9: {
    ask: "나오는 두 눈의 수의 합이 $5$의 배수일 확률을 구하시오.",
    branch: "눈의 수의 합의 배수",
    count: 7,
    line: "합이 $5$의 배수인 경우는 합이 $5$ 또는 $10$일 때이다.\n합이 $5$인 경우는 $(1, 4), (2, 3), (3, 2), (4, 1)$의 $4$가지, 합이 $10$인 경우는 $(4, 6), (5, 5), (6, 4)$의 $3$가지이다.",
    mistakes: [
      [q(4, 36), "합이 10인 경우를 빠뜨렸다"],
      [q(4, 21), "순서를 생각하지 않은 21가지가 같은 정도로 일어난다고 보았다"],
      [q(2, 11), "합이 2부터 12까지 같은 정도로 일어난다고 보았다"],
      [q(8, 36), "(5, 5)를 두 번 세었다"],
    ],
  },
};

function diceSum(p: HighProblem, v: number): FivePatch {
  const d = DICE[v];
  if (d) {
    const answer = q(d.count, 36);
    const at = p.content.indexOf("나오는 두 눈");
    if (at < 0) throw new Error("발문의 앞을 못 읽었다");
    const raw = `\\dfrac{${d.count}}{36}`;
    return {
      branch: d.branch,
      content: p.content.slice(0, at) + d.ask,
      answer: `$${qTex(answer)}$`,
      solution: [
        p.solution.split("\n")[0]!,
        d.line,
        `각 경우가 일어날 가능성은 모두 같으므로 구하는 확률은 $${raw}${raw === qTex(answer) ? "" : `=${qTex(answer)}`}$`,
      ].join("\n"),
      mistakes: d.mistakes,
    };
  }
  const s = fact(p, "first");
  const count = 6 - Math.abs(s - 7);
  const half = Math.ceil(count / 2); // 순서를 생각하지 않은 쌍의 수
  return {
    branch: "눈의 수의 합",
    mistakes: [
      [q(half, 36), "두 눈의 수를 서로 바꾼 경우를 세지 않았다"],
      [
        q(half, 21),
        "순서를 생각하지 않은 21가지가 같은 정도로 일어난다고 보았다",
      ],
      ...(s % 2 === 0
        ? ([
            [q(count + 1, 36), `(${s / 2}, ${s / 2})를 두 번 세었다`],
          ] as Pair[])
        : []),
      [q(1, 11), "합이 2부터 12까지 같은 정도로 일어난다고 보았다"],
      [q(s, 36), `경우의 수 대신 합 ${s}${eul(String(s))} 36으로 나누었다`],
    ],
  };
}

// ── PS-033 서로 다른 항의 개수 ──
function termCount(p: HighProblem, v: number): FivePatch {
  const [n, has] = facts(p, "n", "has") as [number, number];
  if (!has) {
    const branch = "모든 항";
    if (v < 100) return { branch, mistakes: "first" };
    if (v === 111)
      return {
        branch: "문자가 넷인 식",
        content:
          "다항식 $(a+b+c+d)^{5}$의 전개식에서 서로 다른 항의 개수를 구하시오.",
        answer: "$56$",
        solution: [
          "전개식의 각 항은 계수를 빼면 $a^{k}b^{l}c^{m}d^{n}$ 꼴이고, $k$, $l$, $m$, $n$은 음이 아닌 정수이며 $k+l+m+n=5$이다.",
          "그러므로 서로 다른 항의 개수는 $4$개의 문자 $a$, $b$, $c$, $d$에서 중복을 허용하여 $5$개를 택하는 중복조합의 수와 같다.",
          "따라서 구하는 개수는 ${}_{4}\\mathrm{H}_{5}={}_{8}\\mathrm{C}_{5}={}_{8}\\mathrm{C}_{3}=56$",
        ].join("\n"),
        mistakes: [
          [nHr(5, 4), "5개에서 4개를 택하는 중복조합으로 바꾸어 셈했다"],
          [nCr(9, 5), "4H5를 8C5가 아니라 9C5로 바꾸어 셈했다"],
          [nHr(3, 5), "문자가 셋인 식으로 보고 3H5를 셈했다"],
          [4 * 5, "문자의 개수와 지수를 곱했다"],
        ],
      };
    return {
      branch,
      mistakes: [
        [nHr(n, 3), `${n}개에서 3개를 택하는 중복조합으로 바꾸어 셈했다`],
        [3 * n, "문자의 개수와 지수를 곱했다"],
        [n + 1, "문자가 둘인 식처럼 항이 지수보다 하나 많다고 보았다"],
        [nCr(n, 3), "중복조합이 아니라 조합의 수를 구했다"],
      ],
    };
  }
  const [L] = read(/문자 \$([a-z])\$/, p.content) as [string];
  return {
    branch: "정한 문자를 포함하는 항",
    mistakes: near(num(p), [
      [nHr(3, n), `문자 ${L}를 포함한다는 조건을 쓰지 않았다`],
      [nHr(3, n - 2), `문자 ${L}를 두 번 먼저 택한 것으로 셈했다`],
      [n + 1, `문자 ${L}를 포함하지 않는 항의 개수를 구했다`],
      [n, `문자 ${L}의 지수가 1인 항만 세었다`],
    ]),
  };
}

const SAME = (v: number) =>
  `v${v}의 발문에서 문자나 숫자의 이름만 바꾼 것이라 풀이가 같다`;

export const BOOK: FiveBook = {
  "PS-003": {
    section: "중복순열",
    patch: repeatedDigits,
    drop: { 5: SAME(0), 6: SAME(0), 9: SAME(7) },
    shortOnly: {
      3: "4의 제곱과 2의 네제곱이 같아 중복순열의 밑과 지수를 바꾸어도 맞는다",
    },
    extra: [124, 125, 126],
  },
  "PS-004": { section: "같은 것이 있는 순열", patch: shortestPaths },
  "PS-007": {
    section: "이항정리",
    patch: binomialCoefficient,
    drop: {
      1: "x의 계수와 상수항이 모두 2라 두 항의 지수를 바꾸어 써도 정답이 나온다",
    },
    shortOnly: { 2: "정답 5가 발문의 지수와 같다" },
    extra: [106],
  },
  "PS-009": { section: "이항계수의 성질", patch: binomialSums },
  "PS-010": { section: "연속확률변수", patch: linearDensity },
  "PS-011": {
    section: "이항정리",
    patch: fractionalBinomial,
    drop: {
      3: "v4와 4/x 앞의 부호만 다른 같은 전개식이다",
      8: "v3 · v4의 전개식에서 계수를 주고 4를 되묻는다",
    },
    extra: [127, 129],
  },
  "PS-013": {
    section: "같은 것이 있는 순열",
    patch: repeatedLetters,
    drop: {
      2: "양 끝에 p를 놓고 남는 문자가 v0의 발문과 같아 셈과 답이 같다",
      5: SAME(1),
      6: "양 끝에 a를 놓고 남는 문자가 v0의 발문과 같아 셈과 답이 같다",
      7: SAME(0),
      8: SAME(0),
    },
    extra: [104, 105, 108, 120, 132],
  },
  "PS-014": { section: "중복조합", patch: risingFunctions },
  "PS-015": { section: "중복순열", patch: restrictedFunctions },
  "PS-019": {
    section: "이항분포",
    patch: binomialMean,
    shortOnly: {
      5: "v4와 확률이 같고 시행 횟수만 달라 셈이 같다",
      6: "v2와 확률이 같고 시행 횟수만 두 배라 정답과 보기가 모두 두 배다",
      8: "확률이 1/2이라 일어나지 않을 확률을 곱해도 정답이 나온다",
    },
  },
  "PS-020": {
    section: "확률의 덧셈정리와 여사건의 확률",
    patch: sameColour,
    drop: { 8: "v5와 공의 색만 다르고 수와 물음이 같다" },
    // v103 은 두 색의 개수가 1 차이라 한 공의 비를 답해도 맞는다.
    extra: [102],
  },
  "PS-021": {
    section: "연속확률변수",
    patch: densityGraph,
    shortOnly: {
      0: "확률밀도함수를 쓰지 않고 구간의 길이의 비를 구해도 정답이 나온다",
    },
  },
  "PS-023": {
    section: "이항분포",
    patch: massFunction,
    shortOnly: {
      2: "v0과 확률이 같고 시행 횟수만 절반이라 정답과 보기가 모두 절반이다",
      7: "v6과 확률이 같고 시행 횟수만 달라 셈이 같다",
    },
  },
  "PS-024": {
    section: "이항정리",
    patch: powerRemainder,
    shortOnly: {
      5: "나머지가 발문의 밑 7과 같다",
      6: "나머지가 발문의 밑 9와 같다",
    },
  },
  "PS-026": {
    section: "확률변수와 확률분포",
    patch: telescopingMass,
    drop: {
      7: "v5와 분포가 같고 묻는 값만 다르다",
      10: "v2와 분포가 같고 묻는 범위만 다르다",
    },
    extra: [109, 123],
  },
  "PS-030": { section: "이항계수의 성질", patch: sumOfPowers },
  "PS-031": { section: "확률의 뜻", patch: diceSum },
  "PS-033": {
    section: "중복조합",
    patch: termCount,
    drop: { 6: SAME(4), 11: SAME(5), 14: SAME(5) },
    // v109 는 v101 과 마지막 셈 3H5 와 답이 같다 — 문자가 넷인 v111 을 낸다.
    extra: [101, 111, 123],
  },
};
