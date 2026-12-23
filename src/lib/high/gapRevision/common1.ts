/**
 * 공통수학1 기출 보강 유형의 **새 판** — 2026-12-23 재검증에서 막힌 행을 대신할 문항을 낸다.
 *
 * 저장된 행과 처음 판의 생성기(`gap/commonA.ts` · `commonB.ts`)는 고치지 않는다. 고치면 이미 실린 행의
 * 재현이 깨진다. 발문의 수는 처음 판의 것을 그대로 쓰고(그래서 막힌 행과 1:1로 이어진다), 여기서는 막힌 까닭만 바로잡는다.
 *
 *  - 오답: 정답의 수를 흔들지 않는다. 이름 붙은 실수 하나마다 그 실수로 나오는 값을 셈하고 까닭을 같이 낸다.
 *  - 난도: 항의 수 · 점의 수 · 셈의 길이가 아니라 풀이의 단계로 다시 매긴다.
 *  - 범위: 경우의 수 차시의 색칠은 순열 기호와 계승 없이 곱의 법칙으로 푼다.
 *  - 해설: 삼차식의 계수를 정하는 식과 셈을 모두 보인다.
 *
 * 🔴 아직 등록부에 없다. 문제은행에 나가려면 고등 공통 담당이 등록해야 한다.
 */
import type { Difficulty } from "@/contracts/difficulty";
import { finishHighProblem } from "../generate";
import { generateHighGapProblem } from "../gap";
import { nCr, nPr } from "../h1Perm";
import { gwa, ro } from "../josa";
import { type Q, q, qAdd, qMul, qNeg, qTex } from "../numbers";
import { evalAt, factorParen, paren, polyTex } from "../poly";
import type { HighProblem } from "../types";

export const HIGH_GAP_REVISION_BOOK = "high-gap-r2-20261223";
const FIRST_BOOK = "high-gap-20261222";

/** 오답 하나 — 값과 그 값이 나오는 실수. */
export type Mistake = { value: string; why: string };
export type RevisedProblem = HighProblem & {
  distractors: readonly string[];
  mistakes: readonly Mistake[];
  /** 처음 판의 발문을 낳은 열쇠 — 되짚기용. */
  firstKey: string;
  /** 수만 바꾼 것을 한 갈래로 묶는 이름 — 고를 때 한 갈래로 몰리지 않게 본다. */
  branch: string;
};
/** 오답의 값 — 글자열은 이미 정규형인 식(근호)이다. */
export type Wrong = Q | number | string;
export type Patch = {
  mistakes: readonly (readonly [value: Wrong, why: string])[];
  solution?: string;
  difficulty?: Difficulty;
  branch: string;
};
/** [처음 판의 차시, 고치는 함수, 옮길 차시(없으면 그대로)] */
export type Revision = readonly [
  section: string,
  patch: (p: HighProblem) => Patch,
  target?: string,
];
/** 실수의 후보가 모자라거나 교과서 문항과 겹쳐 내지 않는 변형 */
export class UnusableVariant extends Error {}

export const read = (re: RegExp, text: string): string[] => {
  const m = re.exec(text);
  if (!m) throw new Error(`처음 판의 글에서 못 찾음: ${re.source}`);
  return m.slice(1);
};
const tex = (v: Wrong) => `$${typeof v === "object" ? qTex(v) : v}$`;
export const fact = (p: HighProblem, name: string): number => {
  const v = p.facts[name];
  if (v === undefined) throw new Error(`facts.${name} 이 없다`);
  return v;
};
const num = (p: HighProblem) => Number(p.answer.slice(1, -1));

// ── 011 순열의 수와 조합의 수의 합 ──
function permPlusComb(p: HighProblem): Patch {
  const [n, r, m, s] = ["n", "r", "m", "s"].map((k) => fact(p, k)) as [
    number,
    number,
    number,
    number,
  ];
  const answer = num(p);
  const mistakes: [number, string][] = [
    [nPr(n, r) + nPr(m, s), "조합의 수도 차례를 생각하여 순열로 셈했다"],
    [nCr(n, r) + nCr(m, s), "순열의 수도 차례를 생각하지 않고 조합으로 셈했다"],
    [nCr(n, r) + nPr(m, s), "순열과 조합의 뜻을 서로 바꾸었다"],
    [n ** r + nCr(m, s), "순열에서 같은 것을 다시 택할 수 있다고 보았다"],
    [nPr(n, r) + nPr(m, s) / s, "조합에서 s!이 아니라 s로 나누었다"],
    [nPr(n, r + 1) + nCr(m, s), "순열에서 곱하는 수를 하나 더 곱했다"],
    [nPr(n, r - 1) + nCr(m, s), "순열에서 곱하는 수를 하나 덜 곱했다"],
    [nPr(n, r) * nCr(m, s), "더할 두 수를 곱했다"],
  ];
  // 정답보다 터무니없이 큰 보기는 셈하지 않고도 지워진다 — 가까운 것을 먼저 쓴다.
  return {
    branch: "한 갈래",
    mistakes: [
      ...mistakes.filter(([v]) => v <= 20 * answer),
      ...mistakes.filter(([v]) => v > 20 * answer),
    ],
  };
}

// ── 022 항등식의 홀수 · 짝수 차수의 계수의 합 ──
function coefficientSums(p: HighProblem): Patch {
  const [n, s1, s2, a0] = ["n", "s1", "s2", "a0"].map((k) => fact(p, k)) as [
    number,
    number,
    number,
    number,
  ];
  const [v1, v2] = [s1 ** n, s2 ** n];
  const [odd, even] = [(v1 - v2) / 2, (v1 + v2) / 2];
  const [list] = read(/할? ?때, \$([^$]*)\$의 값/, p.content) as [string];
  const idx = [...list.matchAll(/a_\{(\d+)\}/g)].map((m) => Number(m[1]));
  const isOdd = idx.includes(1);
  const has0 = idx.includes(0);
  const half = isOdd ? odd : even;
  const fix = isOdd === has0 ? a0 * (isOdd ? 1 : -1) : 0;
  return {
    branch: `${isOdd ? "홀수" : "짝수"} 차수${fix ? ", 상수항 따로" : ""}`,
    difficulty: "응용",
    mistakes: [
      [2 * half + fix, "변끼리 더하거나 뺀 뒤 2로 나누지 않았다"],
      [
        (isOdd ? even : odd) + fix,
        "더할 것과 뺄 것을 바꾸어 다른 쪽 계수의 합을 구했다",
      ],
      ...(fix
        ? ([
            [half, "상수항을 따로 더하거나 빼지 않았다"],
            [half - fix, "상수항의 부호를 반대로 했다"],
          ] as const)
        : ([
            [
              isOdd ? half + a0 : half - a0,
              "상수항이 들어가는지를 잘못 가렸다",
            ],
          ] as const)),
      [v1, "x=1만 넣어 모든 계수의 합을 답했다"],
      [v2, "x=-1만 넣은 값을 답했다"],
      [-half + fix, "두 식을 빼는 차례를 바꾸었다"],
    ],
  };
}

// ── 024 이웃한 영역에 다른 색 칠하기 ──
function colorRegions(p: HighProblem): Patch {
  const [n, mode] = [fact(p, "n"), fact(p, "mode")];
  const answer = num(p);
  const [pairText, count] = read(
    /두 영역은 (.*?)의 \$(\d)\$쌍/,
    p.solution,
  ) as [string, string];
  const pairs = Number(count);
  const down = (k: number) =>
    Array.from({ length: k }, (_, i) => n - i).join("\\times ");
  const four = pairs * nPr(n, 4);
  const lines = [
    `이웃하지 않아 같은 색을 칠할 수 있는 두 영역은 ${pairText}의 $${pairs}$쌍이고, 어느 세 영역도 같은 색을 칠할 수 없으므로 적어도 $3$가지 색이 필요하다.`,
  ];
  const by = (k: number, rest: string) =>
    k === 1 ? rest : `${k}\\times ${rest}`;
  let doubles = 0;
  if (mode !== 0) {
    const m = /같은 색인 쌍이 둘이어야 하므로 (.*?)의 \$(\d)\$가지/.exec(
      p.solution,
    );
    if (!m) throw new Error("두 쌍이 같은 색인 경우를 못 읽었다");
    doubles = Number(m[2]);
    if (doubles === 0)
      throw new UnusableVariant("세 가지 색으로는 칠할 수 없다");
    lines.push(
      `$3$가지 색을 쓰려면 같은 색인 쌍이 둘이어야 하고, 두 쌍을 정하는 방법은 ${m[1]}의 $${doubles}$가지이다. 두 쌍과 남은 한 영역에 서로 다른 색을 차례로 정하면 곱의 법칙에 의하여 $${by(doubles, down(3))}=${doubles * nPr(n, 3)}$`,
    );
  }
  lines.push(
    `$4$가지 색을 쓰려면 한 쌍만 같은 색이어야 하고, 그 쌍을 정하는 방법은 $${pairs}$가지이다. 이 쌍과 남은 세 영역에 서로 다른 색을 차례로 정하면 곱의 법칙에 의하여 $${by(pairs, down(4))}=${four}$`,
  );
  if (mode === 2)
    lines.push(
      `$5$가지 색을 모두 쓰려면 다섯 영역의 색이 모두 달라야 하므로 $${down(5)}=${nPr(n, 5)}$`,
    );
  const three = doubles * nPr(n, 3);
  if (mode !== 0)
    lines.push(
      `세 경우는 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 방법의 수는 $${three}+${four}${mode === 2 ? `+${nPr(n, 5)}` : ""}=${answer}$`.replace(
        "세 경우는",
        mode === 2 ? "세 경우는" : "두 경우는",
      ),
    );
  const rest = answer - four;
  return {
    branch: ["네 가지 색만", "세 가지 또는 네 가지 색", "전부 또는 일부"][
      mode
    ]!,
    difficulty: "심화하",
    solution: lines.join("\n"),
    mistakes: [
      [
        nPr(n, 4) + rest,
        "같은 색을 칠할 한 쌍을 정하는 방법의 수를 곱하지 않았다",
      ],
      [(pairs - 1) * nPr(n, 4) + rest, "이웃하지 않는 쌍을 하나 빠뜨렸다"],
      [
        (10 - pairs) * nPr(n, 4) + rest,
        "이웃한 쌍의 수를 이웃하지 않는 쌍의 수로 썼다",
      ],
      ...(mode === 0
        ? ([
            [
              pairs * nCr(n, 4),
              "쓸 색만 고르고 어느 영역에 칠하는지는 세지 않았다",
            ],
            [nPr(n, 5), "다섯 영역을 모두 다른 색으로 칠했다"],
          ] as const)
        : ([
            [answer - three, "두 쌍이 각각 같은 색인 경우를 빠뜨렸다"],
            [three, "한 쌍만 같은 색인 경우를 빠뜨렸다"],
          ] as const)),
      [n * (n - 1) ** 4, "바로 앞에 칠한 영역의 색과만 다르면 된다고 보았다"],
    ],
  };
}

// ── 025 허근의 거듭제곱의 합 ──
function omegaSum(p: HighProblem): Patch {
  const mode = fact(p, "mode");
  const answer = num(p);
  if (mode === 3) {
    const L = fact(p, "L");
    const zero = /=0\$/.test(p.content.split("라 할 때,")[1]!);
    return {
      branch: zero ? "합이 0인 n의 개수" : "합이 1인 n의 개수",
      mistakes: [
        [
          Math.floor((L + (zero ? 0 : 1)) / 3),
          zero ? "합이 1이 되는 n을 세었다" : "합이 0이 되는 n을 세었다",
        ],
        [Math.floor((L + 2) / 3), "합이 1+ω가 되는 n을 세었다"],
        [L - answer, "조건에 맞지 않는 n을 세었다"],
        [Math.floor(L / 2), "두 개마다 되풀이된다고 보았다"],
        [Math.floor(L / 6), "여섯 개마다 되풀이된다고 보았다"],
        ...(zero
          ? ([
              [
                Math.ceil((L + 1) / 3),
                "항을 세 개씩 묶고 남은 항까지 한 묶음으로 세었다",
              ],
            ] as const)
          : ([[answer + 1, "자연수가 아닌 n=0까지 세었다"]] as const)),
      ],
    };
  }
  const N = fact(p, "N");
  const groups = Math.floor(N / 3);
  if (mode === 1) {
    const [ask] = read(/대하여 \$([^$]*)\$의 값/, p.content) as [string];
    const [ca, cb] = {
      "a+b": [1, 1],
      "2a+b": [2, 1],
      "a+3b": [1, 3],
      "a-3b": [1, -3],
    }[ask] as [number, number];
    const v = answer / (ca + cb);
    const at = (a: number, b: number) => ca * a + cb * b;
    return {
      branch: "aω+b로 나타내기",
      mistakes: [
        [
          at(-v, -v),
          v > 0
            ? "ω²=-ω-1을 써야 할 다른 항이 남는다고 보았다"
            : "ω²=ω+1로 부호를 잘못 옮겼다",
        ],
        [at(v, 0), "상수항을 빠뜨렸다"],
        [at(0, v), "ω의 항을 빠뜨렸다"],
        [at(v, -v), "상수항의 부호를 잘못 옮겼다"],
        [0, "모든 항이 세 개씩 묶여 사라진다고 보았다"],
        [at(v, v + groups), "세 항씩 묶은 합을 0이 아니라 1로 보았다"],
        [at(-v, v), "ω의 계수의 부호를 잘못 옮겼다"],
      ],
    };
  }
  return {
    branch: mode === 2 ? "부호가 번갈아 드는 합" : "합",
    mistakes: [
      [0, "남는 항 없이 모두 묶여 사라진다고 보았다"],
      [
        -answer,
        mode === 2
          ? "ω³=-1의 부호를 빠뜨렸다"
          : answer < 0
            ? "ω²+ω=-1의 부호를 빠뜨렸다"
            : "남는 항을 1이 아니라 ω+ω²으로 잘못 정했다",
      ],
      [groups + answer, "세 항씩 묶은 합을 0이 아니라 1로 보았다"],
      [2 * answer, "남는 항을 두 번 셈했다"],
      [groups, "묶음의 수를 답했다"],
    ],
  };
}

// ── 027 주사위의 눈으로 만든 식의 홀짝 ──
/** 홀수가 되는 경우의 수를 잘못 센 값 — 식마다 틀리기 쉬운 자리가 다르다. */
const PARITY: Record<string, readonly (readonly [number, string])[]> = {
  "ab+c": [
    [54, "ab가 짝수인 경우를 a, b가 모두 짝수인 경우로만 보았다"],
    [81, "ab가 홀수이고 c가 짝수인 경우를 빠뜨렸다"],
    [27, "ab가 짝수이고 c가 홀수인 경우를 빠뜨렸다"],
  ],
  "a+bc": [
    [54, "bc가 짝수인 경우를 b, c가 모두 짝수인 경우로만 보았다"],
    [81, "bc가 홀수이고 a가 짝수인 경우를 빠뜨렸다"],
    [27, "bc가 짝수이고 a가 홀수인 경우를 빠뜨렸다"],
  ],
  "a(b+c)": [
    [27, "b, c 중 어느 쪽이 홀수인지를 나누지 않았다"],
    [81, "b+c가 홀수인 조건을 b, c 중 적어도 하나가 홀수인 것으로 보았다"],
    [108, "a가 홀수인 조건을 쓰지 않았다"],
  ],
  "ab+bc": [
    [27, "a, c 중 어느 쪽이 홀수인지를 나누지 않았다"],
    [81, "a+c가 홀수인 조건을 a, c 중 적어도 하나가 홀수인 것으로 보았다"],
    [108, "b가 홀수인 조건을 쓰지 않았다"],
  ],
  "abc+a": [
    [27, "bc가 짝수인 경우를 b, c가 모두 짝수인 경우로만 보았다"],
    [54, "bc가 짝수인 경우를 b, c 중 하나만 짝수인 경우로만 보았다"],
    [108, "bc가 짝수인 조건을 쓰지 않았다"],
  ],
  "ab+bc+ca": [
    [54, "둘만 홀수인 경우에서 어느 둘인지를 정하지 않았다"],
    [81, "세 수가 모두 홀수인 경우를 빠뜨렸다"],
    [27, "둘만 홀수인 경우를 빠뜨렸다"],
  ],
  "(a+b)(b+c)": [
    [27, "b가 짝수인 경우를 빠뜨렸다"],
    [108, "a+b가 홀수인 조건만 썼다"],
    [81, "두 합 중 하나만 홀수인 경우까지 더했다"],
  ],
  "abc+a+b": [
    [108, "세 수가 모두 홀수인 경우를 빠뜨렸다"],
    [81, "a, b 중 어느 쪽이 홀수인지를 나누지 않았다"],
    [27, "abc가 짝수인 경우를 빠뜨렸다"],
  ],
  "a^{2}+b+c": [
    [54, "홀수가 하나인 경우에서 어느 것인지를 정하지 않았다"],
    [81, "세 수가 모두 홀수인 경우를 빠뜨렸다"],
    [27, "홀수가 하나인 경우를 빠뜨렸다"],
  ],
};
function diceParity(p: HighProblem): Patch {
  const [form] = read(/라 할 때, \$([^$]*)\$의 값이/, p.content) as [string];
  const wrong = PARITY[form];
  // abc+a+b+c 는 교과서 문항과 식 · 묻는 것이 같아 새 판에서 내지 않는다.
  if (!wrong) throw new UnusableVariant(`새 판에서 내지 않는 식: ${form}`);
  const odd = fact(p, "odd") === 1;
  const v = fact(p, "v");
  const say = (w: number) => (odd ? w : 216 - w);
  return {
    branch: `${form} ${odd ? "홀수" : "짝수"}`,
    mistakes: [
      ...wrong.map(([w, why]) => [say(w), why] as const),
      [say(216 - v), "식의 값이 홀수인 경우와 짝수인 경우를 바꾸었다"],
      [
        odd ? v / 27 : 8 - v / 27,
        "홀짝의 짝만 세고 눈이 세 가지씩인 것을 곱하지 않았다",
      ],
    ],
  };
}

// ── 029 허근이 분모에 든 식 ──
function omegaFractions(p: HighProblem): Patch {
  const [start, count, c, squared] = ["start", "count", "c", "squared"].map(
    (k) => fact(p, k),
  ) as [number, number, number, number];
  const ns = Array.from({ length: count }, (_, i) => start + i);
  const zero = ns.filter((n) => n % 3 === 0).length;
  const others = count - zero;
  // 배수인 항 하나의 값 h, 나머지 항들의 합 s 를 잘못 넣은 값
  const sum = (h: Q, s: Q | number) =>
    qAdd(qMul(q(zero), h), typeof s === "number" ? q(s) : s);
  const half = q(c, 2);
  const right = squared ? -others : (others / 2) * c;
  return {
    branch: squared ? "분자에 거듭제곱" : "분자가 상수",
    difficulty: "응용",
    mistakes: [
      [
        sum(half, -right),
        squared ? "1+ωⁿ=-ω²ⁿ의 부호를 빠뜨렸다" : "ω+ω²=-1의 부호를 빠뜨렸다",
      ],
      [sum(half, 0), "지수가 3의 배수가 아닌 항의 합을 0으로 보았다"],
      [sum(q(c), right), "지수가 3의 배수인 항에서 분모 1+1을 1로 보았다"],
      [sum(q(0), right), "지수가 3의 배수인 항을 빠뜨렸다"],
      [sum(half, 2 * right), "지수가 3의 배수가 아닌 항의 합을 두 번 더했다"],
      [q(count * c, 2), "ωⁿ을 모두 1로 보았다"],
    ],
  };
}

// ── 032 격자점 삼각형 ──
function latticeTriangles(p: HighProblem): Patch {
  const [n, bad] = [fact(p, "n"), fact(p, "bad")];
  const all = nCr(n, 3);
  const steps = p.solution
    .split("\n")
    .filter((l) => /^(?:가로|세로|비스듬한) 방향/.test(l));
  const each = steps.map((l) => {
    const [name] = read(/^(.*? 방향)/, l) as [string];
    return { name, sub: Number(read(/=(\d+)\$$/, l)[0]) };
  });
  const lines = steps
    .flatMap((l) => [...l.matchAll(/직선이 \$(\d+)\$개/g)])
    .reduce((s, m) => s + Number(m[1]), 0);
  const [m] = read(/\$(\d+)\$개의 점을 지나는/, steps[0]!) as [string];
  return {
    branch: `겹치는 방향 ${steps.length}, 점 ${n}개, 뺄 것 ${bad}`,
    difficulty: steps.length > 1 ? "심화하" : "응용",
    mistakes: [
      ...(each.length > 1
        ? each
            .toSorted((a, b) => a.sub - b.sub)
            .map(
              ({ name, sub }) =>
                [
                  all - bad + sub,
                  `${name}으로 한 직선 위에 있는 경우를 빠뜨렸다`,
                ] as const,
            )
        : []),
      [all, "한 직선 위에 있는 세 점을 빼지 않았다"],
      ...(lines > 1
        ? ([
            [all - bad + nCr(Number(m), 3), "직선 하나를 빠뜨리고 뺐다"],
          ] as const)
        : []),
      [all - lines, "점이 네 개 이상인 직선에서도 한 가지만 뺐다"],
      [nPr(n, 3) - bad, "세 점을 택하는 차례까지 세었다"],
      [all - 2 * bad, "빼야 할 경우를 두 번 뺐다"],
    ],
  };
}

// ── 045 나누어떨어지는 조건으로 정하는 삼차식 ──
function cubicByDivisibility(p: HighProblem): Patch {
  const [L, h, u, w, s, R, t] = ["lead", "step", "p", "o", "s", "R", "t"].map(
    (k) => fact(p, k),
  ) as [number, number, number, number, number, number, number];
  const answer = num(p);
  const chain = p.solution.includes("이 값을 $k$라");
  if (chain) {
    const at = (x: number) => L * (x - u) * (x - u - h) * (x - u - 2 * h);
    const k = R - at(s);
    return {
      branch: "세 함숫값이 같음",
      mistakes: [
        [at(t), "상수 k를 더하지 않았다"],
        [at(t) - k, "상수 k의 부호를 잘못 옮겼다"],
        [at(t) / L + (R - at(s) / L), "최고차항의 계수를 빠뜨렸다"],
        [at(t) + R, "나머지를 그대로 상수 k로 보았다"],
        [-at(t) + k, "인수의 부호를 하나 잘못 옮겼다"],
      ],
    };
  }
  const a = (-3 * L * (h + u + w)) / 2;
  const b = 3 * L * u * w - h * a - L * h * h;
  const c = R - (L * s ** 3 + a * s * s + b * s);
  const lead = L === 1 ? "" : String(L);
  const both = 3 * L * h;
  const target = polyTex([both * u * w, -both * (u + w), both]);
  const times = (v: number, body: string) =>
    v === 0
      ? ""
      : `${v < 0 ? "-" : "+"}${Math.abs(v) === 1 ? "" : `${Math.abs(v)}\\times `}${body}`;
  /** 상수항 앞까지 x 자리에 수를 넣은 식 */
  const put = (x: number) =>
    `${L === 1 ? "" : `${L}\\times `}${paren(x)}^{3}${times(a, `${paren(x)}^{2}`)}${times(b, paren(x))}`;
  const plain = (v: number) => (v === 0 ? "" : v < 0 ? `${v}` : `+${v}`);
  const sq = h * h === 1 ? "" : String(h * h);
  const hb = h === 1 ? "" : String(h);
  const factors = [u, w]
    .toSorted((x, y) => Math.abs(x) - Math.abs(y) || y - x)
    .map((r) => factorParen(r))
    .join("");
  const partS = R - c;
  const poly = [c, b, a, L];
  const wrong = (A: number, B: number, C: number) => evalAt([C, B, A, L], t);
  return {
    branch: "계수 비교",
    solution: [
      `$f(x)=${lead}x^{3}+ax^{2}+bx+c$라 하자. $f(x+${h})-f(x)$에서 $x^{3}$항은 지워지므로`,
      `$f(x+${h})-f(x)=${both}x^{2}+(${both * h}+${2 * h}a)x+${L * h ** 3}+${sq}a+${hb}b$`,
      `조건 (나)에서 이 이차식은 $${factors}$${ro(factors)} 나누어떨어지고 $x^{2}$의 계수가 $${both}$이므로 $${both}${factors}=${target}$${gwa(target)} 같다.`,
      `$x$의 계수를 비교하면 $${both * h}+${2 * h}a=${-both * (u + w) + 0}$에서 $a=${a}$`,
      `상수항을 비교하면 $${L * h ** 3}+${sq === "" ? "" : `${sq}\\times `}${sq === "" && a >= 0 ? a : paren(a)}+${hb}b=${both * u * w}$에서 $b=${b}$`,
      `조건 (가)에서 나머지정리에 의하여 $f(${s})=${R}$이고 $f(${s})=${s === 0 ? "c" : `${put(s)}+c=${partS}+c`}$이므로 $c=${c}$`,
      `따라서 $f(x)=${polyTex(poly)}$이므로 $f(${t})=${put(t)}${plain(c)}=${answer}$`,
    ].join("\n"),
    mistakes: [
      [answer - c, "상수항 c를 구하지 않고 0으로 두었다"],
      [wrong(a, b, -c), "상수항의 부호를 잘못 옮겼다"],
      [wrong(-a, b, c), "x²의 계수의 부호를 잘못 옮겼다"],
      [wrong(a, -b, c), "x의 계수의 부호를 잘못 옮겼다"],
      [answer - c + R, "나머지를 그대로 상수항으로 보았다"],
      [
        answer - c + R + partS,
        "상수항을 구할 때 이항하면서 부호를 바꾸지 않았다",
      ],
    ],
  };
}

// ── 067 순열의 수와 조합의 수를 계수로 가진 이차방정식 ──
function permCombQuadratic(p: HighProblem): Patch {
  const [n, r] = [fact(p, "n"), fact(p, "r")];
  const [ask] = read(/일 때, \$([^$]*)\$의 값/, p.content) as [string];
  const at = (N: number, R: number) =>
    ask === "nr" ? N * R : ask === "2n+r" ? 2 * N + R : N + R;
  const ratio = nPr(r, r);
  return {
    branch: `r=${r}`,
    mistakes: [
      [
        at(n - 1, r),
        "연속한 수의 곱에서 큰 수가 아니라 다음 수를 n으로 보았다",
      ],
      ratio === r
        ? [at(n, 1), "r!=2에서 r=1로 보았다"]
        : [at(n, ratio), "r!의 값을 그대로 r로 보았다"],
      [at(n + 1, r), "nPr를 n보다 하나 작은 수부터 곱한 것으로 보았다"],
      [at(n, r + 1), "r!을 r-1까지의 곱으로 보아 r을 하나 크게 정했다"],
      [at(n - r + 1, r), "연속한 수의 곱에서 가장 작은 수를 n으로 보았다"],
      [at(r, n), "n과 r의 값을 서로 바꾸었다"],
    ],
  };
}

// ── 082 세 문자의 대칭식과 역수 ──
function reciprocalSum(p: HighProblem): Patch {
  const [e1, p2, p3, mode] = ["e1", "p2", "p3", "mode"].map((k) =>
    fact(p, k),
  ) as [number, number, number, number];
  const e2 = (e1 * e1 - p2) / 2;
  const e3 = (p3 - e1 * (p2 - e2)) / 3;
  const value = (x2: Q, x3: Q, tail = -3): Q | null => {
    if (x3.n === 0) return null;
    const over = (a: Q) => qMul(a, q(x3.d, x3.n));
    return mode === 1
      ? over(q(e1))
      : mode === 0
        ? over(x2)
        : qAdd(qMul(q(e1), over(x2)), q(tail));
  };
  const [E2, E3] = [q(e2), q(e3)];
  const out: (readonly [Q | null, string])[] = [
    [
      value(E2, qNeg(E3)),
      "3xyz를 옮길 때 부호를 바꾸지 않아 xyz의 부호가 반대가 되었다",
    ],
    ...(mode === 1
      ? ([
          [q(e2, e3), "분자를 두 문자끼리의 곱의 합으로 보았다"],
          [value(E2, q(3 * e3)), "3xyz의 3으로 나누지 않았다"],
          [
            value(E2, q(p3 - e1 * (p2 + e2), 3)),
            "세제곱의 합의 식에서 두 문자끼리의 곱의 합을 빼지 않고 더했다",
          ],
          [q(e1), "분모를 통분한 뒤 xyz로 나누지 않았다"],
        ] as const)
      : ([
          [
            value(q(2 * e2), E3),
            "두 문자끼리의 곱의 합을 구할 때 2로 나누지 않았다",
          ],
          [value(E2, q(3 * e3)), "3xyz의 3으로 나누지 않았다"],
          ...(mode === 2
            ? ([
                [value(E2, E3, 0), "분수식마다 1을 빼는 것을 빠뜨렸다"],
                [value(E2, E3, 3), "분수식마다 1을 빼지 않고 더했다"],
              ] as const)
            : ([
                [q(e1, e3), "분자를 세 문자의 합으로 보았다"],
                [q(e3, e2), "분모와 분자를 바꾸었다"],
              ] as const)),
        ] as const)),
  ];
  return {
    branch: ["역수의 합", "두 문자 곱의 역수의 합", "이웃한 합의 분수식"][
      mode
    ]!,
    mistakes: out.flatMap(([v, why]) => (v ? [[v, why] as const] : [])),
  };
}

/** 유형 번호 → [처음 판의 차시, 새 판으로 고치는 함수] */
export const REVISED: Record<string, Revision> = {
  "H1-011": ["조합", permPlusComb],
  "H1-022": ["항등식", coefficientSums],
  "H1-024": ["경우의 수", colorRegions],
  "H1-025": ["허근의 성질 x³=1,x³=-1", omegaSum],
  "H1-027": ["경우의 수", diceParity],
  "H1-029": ["허근의 성질 x³=1,x³=-1", omegaFractions],
  "H1-032": ["조합", latticeTriangles],
  "H1-045": ["나머지와 인수정리(2)", cubicByDivisibility],
  "H1-067": ["조합", permCombQuadratic],
  "H1-082": ["곱셈공식의 변형", reciprocalSum],
};

/** 정답과도 서로도 겹치지 않는 앞의 넷. 넷에 못 미치면 던진다 — 모자란 자리를 아무 수로 채우지 않는다. */
export function fourMistakes(
  answer: string,
  mistakes: readonly (readonly [Wrong, string])[],
  where: string,
): Mistake[] {
  const seen = new Set([answer]);
  const four: Mistake[] = [];
  for (const [v, why] of mistakes) {
    if (typeof v === "number" && !Number.isSafeInteger(v)) continue;
    const value = tex(v);
    if (seen.has(value) || four.length === 4) continue;
    seen.add(value);
    four.push({ value, why });
  }
  if (four.length < 4)
    throw new UnusableVariant(`${where}: 실수로 나온 오답이 ${four.length}개`);
  return four;
}

/** 새 판 한 문항 — 처음 판의 같은 씨앗 · 같은 변형과 발문이 같다. */
export function generateHighGapRevision(
  id: string,
  seed: number,
  variant = 0,
  book: Record<string, Revision> = REVISED,
): RevisedProblem {
  const entry = book[id];
  if (!entry) throw new Error(`새 판이 없는 유형입니다: ${id}`);
  const [section, patch, target = section] = entry;
  const firstKey = `${FIRST_BOOK}|${section}|${id}`;
  const first = generateHighGapProblem(firstKey, seed, variant);
  const { mistakes, branch, ...fixed } = patch(first);
  const four = fourMistakes(first.answer, mistakes, `${id} v${variant}`);
  const p = finishHighProblem(
    {
      ...first,
      ...fixed,
      unitSection: target,
      rpmMinor: target,
      rpmBook: HIGH_GAP_REVISION_BOOK,
      distractors: four.map((m) => m.value),
    },
    `고등 보강 새 판 ${id}`,
  );
  return {
    ...p,
    distractors: p.distractors!,
    mistakes: four,
    firstKey,
    branch,
  };
}
