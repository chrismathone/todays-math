/**
 * 공통수학2 새 판 A묶음 — 유리함수 · 무리함수 · 집합 · 명제 · 도형의 방정식 · 함수 17유형.
 *
 * 처음 판의 생성기(`gap/commonA.ts` · `commonB.ts`)는 고치지 않는다. 여기서는 막힌 까닭만 바로잡는다.
 */
import { cTex, nCr, nPr } from "../../h1Perm";
import { eul, gwa, ro } from "../../josa";
import {
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qNeg,
  qTex,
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
  names.map((n) => fact(p, n));
const total = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
const first = (branch: string): FivePatch => ({ branch, mistakes: "first" });
/** 발문의 한 토막을 바꾼다 — 처음 판의 글에 없으면 던진다. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from))
    throw new Error(`처음 판의 글에서 못 찾음: ${from}`);
  return text.replace(from, () => to);
};
/** 발문이 품은 보기 다섯을 바꾼다. */
const withChoices = (content: string, five: readonly string[]) =>
  [content.split("\n①")[0]!, ...five.map((x, i) => `${"①②③④⑤"[i]} ${x}`)].join(
    "\n",
  );

/**
 * 셈하지 않고 지워지는 값은 뒤로 미룬다 — 0이 맨 뒤, 그 앞이 열두 배 넘게 먼 값,
 * 그 앞이 정답은 양수인데 음수인 값(`positive`)이다. 같은 등급끼리는 적은 차례를 지킨다.
 */
function near(answer: number, xs: readonly Pair[], positive = false): Wrongs {
  const rank = ([v]: Pair) => {
    if (typeof v === "string") return 0;
    const x = typeof v === "number" ? v : v.n / v.d;
    const r = Math.abs(x / answer);
    if (x === 0) return 3;
    if (r > 12 || r < 1 / 12) return 2;
    return positive && answer > 0 && x < 0 ? 1 : 0;
  };
  return xs.toSorted((a, b) => rank(a) - rank(b));
}

/** 음수를 괄호로 묶는다 — 분수는 큰 괄호로 */
const inParen = (x: Q) =>
  x.n >= 0 ? qTex(x) : x.d === 1 ? `(${x.n})` : `\\left(${qTex(x)}\\right)`;

// ── H1-006 유리함수의 그래프의 평행이동 ──
function shiftRational(p: HighProblem): FivePatch {
  const [k, a, b, hidden] = facts(p, "k", "a", "b", "hidden") as [
    number,
    number,
    number,
    number,
  ];
  const [f, g] = [
    ...p.content.matchAll(
      /y=\\dfrac\{(-?\d*)x([+-](?:\d+|c))\}\{x([+-]\d+)\}/g,
    ),
  ].map((m) => ({
    r: m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]),
    c: Number(m[2]),
    p: -Number(m[3]),
  })) as [
    { r: number; c: number; p: number },
    { r: number; c: number; p: number },
  ];
  if (g.p - f.p !== a || g.r - f.r !== b)
    throw new Error("H1-006: 식을 잘못 읽었다");
  const ans = num(p);
  if (hidden) {
    const c = k - g.r * g.p;
    return {
      branch: "c까지 구하기",
      mistakes: near(ans, [
        [a + b + f.c, "분자의 상수항은 평행이동해도 변하지 않는다고 보았다"],
        [a + b + k, "나누고 남은 상수를 그대로 c로 보았다"],
        [a + b + k + g.r * g.p, "통분할 때 상수항의 부호를 바꾸지 않았다"],
        [-a - b + c, "평행이동한 방향을 거꾸로 했다"],
        [a + b, "c의 값을 더하지 않았다"],
        [a + b - k - g.r * g.p, "나누고 남은 상수의 부호를 반대로 썼다"],
      ]),
    };
  }
  const [ask] = read(/대하여 \$([^$]*)\$의 값/, p.content) as [string];
  const at = (x: number, y: number) =>
    ask === "ab" ? x * y : ask === "a+b" ? x + y : x - y;
  return {
    branch: ask,
    mistakes: near(ans, [
      [at(-a, b), "점근선 x=p를 두 그래프에서 모두 x=-p로 잘못 읽었다"],
      [at(g.p + f.p, b), "두 점근선의 x의 값을 빼지 않고 더했다"],
      [at(a, g.r + f.r), "두 점근선의 y의 값을 빼지 않고 더했다"],
      [at(-g.p - f.p, b), "옮긴 그래프의 점근선 x=p만 x=-p로 잘못 읽었다"],
      [at(-a, -b), "평행이동한 방향을 거꾸로 했다"],
      [at(a, g.c - f.c), "식을 고치지 않고 분자의 상수항의 차를 b로 보았다"],
      [ask === "ab" ? a + b : a * b, "구하는 식을 잘못 보고 셈했다"],
    ]),
  };
}

// ── H1-013 여집합이 든 연산 ──
function complementSets(p: HighProblem): FivePatch {
  const mode = fact(p, "mode");
  const [X] = read(/집합 \$([AB])\$의 모든 원소의 합/, p.content) as [string];
  const Y = X === "A" ? "B" : "A";
  const sets = [...p.content.matchAll(/\\\{([\d, ]+)\\\}/g)].map((m) =>
    m[1]!.split(",").map(Number),
  ) as [number[], number[], number[]];
  const minus = (s: number[], t: number[]) => s.filter((x) => !t.includes(x));
  const ans = num(p);
  if (mode === 2) {
    const [U, out, onlyY] = sets;
    const [large, small] = [Math.max(...onlyY), Math.min(...onlyY)];
    return {
      branch: "전체집합을 준 꼴",
      mistakes: near(ans, [
        [total(U) - total(out), `A∪B에서 ${Y}-${X}의 원소를 빼지 않았다`],
        [total(U) - total(onlyY), "(A∪B)^C의 원소를 빼지 않았다"],
        [total(out) + total(onlyY), `집합 ${X} 대신 그 여집합의 원소를 더했다`],
        [
          ans + large,
          `${Y}-${X}의 원소 가운데 ${large}${eul(String(large))} 빼지 않았다`,
        ],
        [
          ans + small,
          `${Y}-${X}의 원소 가운데 ${small}${eul(String(small))} 빼지 않았다`,
        ],
      ]),
    };
  }
  const [s, t] = sets;
  // 여집합 기호로 뒤집는 법칙 대신 원소로 따진다 — 연산 법칙은 다음 차시다.
  const [l1, ...rest] = p.solution.split("\n") as [string, ...string[]];
  const [E, P, R] = read(
    /^\$([^$]*)\$의 여집합은 \$[^$]*\$, 즉 \$([AB])-([AB])\$이다\.$/,
    l1,
  ) as [string, string, string];
  const solution = [
    `$${E}$에 속하지 않는 원소는 $${P}$에 속하고 $${R}$에 속하지 않으므로 $${P}-${R}$의 원소이다.`,
    ...rest,
  ].join("\n");
  const out = s.filter((x) => t.includes(x));
  return {
    branch: mode === 0 ? "교집합과 차집합을 모으는 꼴" : "합집합에서 빼는 꼴",
    solution,
    mistakes:
      mode === 0
        ? near(ans, [
            [total(out), `집합 ${X} 대신 그 여집합의 원소를 더했다`],
            [total(minus(t, s)), "A∩B의 원소를 빠뜨렸다"],
            [total(minus(s, t)), `${X}-${Y}의 원소를 빠뜨렸다`],
            [
              total(t),
              `둘째 조건에서 ${X}에 속하지 않는 원소를 가려내지 않고 모두 더했다`,
            ],
            [
              total(s),
              `첫째 조건에서 ${X}에 속하지 않는 원소를 가려내지 않고 모두 더했다`,
            ],
          ])
        : near(ans, [
            [total(s), `A∪B에서 ${Y}-${X}의 원소를 빼지 않았다`],
            [total(t), `둘째 조건의 집합의 원소를 모두 ${X}의 원소로 보았다`],
            [
              total(minus(s, t)) + total(minus(t, s)),
              `집합 ${X} 대신 그 여집합의 원소를 더했다`,
            ],
            [total(minus(s, t)), `집합 ${X} 대신 ${Y}-${X}의 원소를 더했다`],
          ]),
  };
}

// ── H1-014 무리함수의 그래프의 성질 ──
/** 분수가 든 집합 · 좌표의 괄호를 분수의 높이에 맞춘다 */
const wide = (s: string) =>
  s
    .replace(
      /\\\{([^$]*?\\dfrac\{\d+\}\{\d+\})\\\}/g,
      (_, x: string) => `\\left\\{${x}\\right\\}`,
    )
    .replace(
      /\$\(([^$()]*\\dfrac[^$()]*)\)\$/g,
      (_, x: string) => `$\\left(${x}\\right)$`,
    );
function rootProperties(p: HighProblem): FivePatch {
  const [b, c] = facts(p, "b", "c") as [number, number];
  const wantTrue = /대한 설명으로 옳은 것은/.test(p.content);
  const lines = p.solution.split("\n").map((l) => {
    const [mark, why] = [l[0]!, l.slice(1).trim()];
    const ok = (mark === p.answer) === wantTrue;
    let text = why;
    if (b > 0 && /지나는 사분면은/.test(why)) {
      const root = Math.sqrt(b);
      const y = root + c;
      const tail = Number.isInteger(root) ? `=${y}` : "";
      text = why.replace(
        "뻗고, 지나는",
        `뻗고, $x=0$일 때 $y=\\sqrt{${b}}${c > 0 ? "+" : ""}${c}${tail}${y > 0 ? ">" : "<"}0$이므로 지나는`,
      );
    }
    return `${mark} ${ok ? "옳다" : "옳지 않다"}. ${text}`;
  });
  return {
    branch: wantTrue ? "옳은 것" : "옳지 않은 것",
    mistakes: "built-in",
    content: wide(p.content),
    solution: wide(
      [
        ...lines,
        `따라서 ${wantTrue ? "옳은" : "옳지 않은"} 것은 ${p.answer}이다.`,
      ].join("\n"),
    ),
  };
}

// ── H1-016 두 문자 식의 곱의 최솟값 ──
function amGmProduct(p: HighProblem): FivePatch {
  if (p.distractors) return first("최솟값에 근호가 남는 꼴");
  const [a, b, s, t] = facts(p, "a", "b", "p", "r") as [
    number,
    number,
    number,
    number,
  ];
  const root = Math.sqrt(a * b * s * t);
  const k = a * s + b * t;
  return {
    branch: "최솟값이 자연수인 꼴",
    mistakes: [
      [4 * root, "두 식의 최솟값을 따로 구하여 곱했다"],
      [(a + b) * (s + t), "두 문자의 값이 같을 때 최소라고 보았다"],
      [k + root, "산술평균과 기하평균의 관계에서 2를 곱하지 않았다"],
      [2 * root, "전개하여 나온 상수항을 더하지 않았다"],
      [k, "전개하여 나온 상수항만 답했다"],
    ],
  };
}

// ── H1-021 삼각형의 모양 ──
function triangleShape(p: HighProblem, variant: number): FivePatch {
  const built: FivePatch = { branch: "삼각형의 모양", mistakes: "built-in" };
  if (variant !== 103) return built;
  // 직각삼각형인 보기가 정답뿐이면 어느 각이 직각인지 따지지 않아도 된다.
  const isosceles = (x: string, y: string) =>
    `$\\overline{${x}}=\\overline{${y}}$인 이등변삼각형`;
  const rightAt = (v: string) => `$\\angle ${v}=90^{\\circ}$인 직각삼각형`;
  return {
    ...built,
    content: swap(
      swap(p.content, isosceles("AB", "AC"), rightAt("B")),
      isosceles("AB", "BC"),
      rightAt("C"),
    ),
  };
}

// ── H1-030 배수의 집합 ──
function multiplesSets(p: HighProblem): FivePatch {
  const [N, a, b, c, mode] = facts(p, "N", "a", "b", "c", "mode") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const cnt = (...ks: number[]) => {
    let n = 0;
    for (let x = 1; x <= N; x += 1) if (ks.every((k) => x % k === 0)) n += 1;
    return n;
  };
  const by = (k: number) => Math.floor(N / k);
  const [ab, ac, bc, abc] = [cnt(a, b), cnt(a, c), cnt(b, c), cnt(a, b, c)];
  const inner = ab + ac - abc; // A_a∩(A_b∪A_c)
  const outer = by(a) + bc - abc; // A_a∪(A_b∩A_c)
  const ans = num(p);
  if (ans !== (mode < 2 ? inner : outer))
    throw new Error("H1-030: 원소의 개수를 잘못 셌다");
  return {
    branch: mode < 2 ? "합집합과의 교집합" : "교집합과의 합집합",
    mistakes: near(
      ans,
      mode < 2
        ? [
            [ab + ac, "두 집합에 모두 속하는 원소를 두 번 셌다"],
            [ab + ac - 2 * abc, "두 집합에 모두 속하는 원소를 두 번 뺐다"],
            [
              by(a * b) + by(a * c) - by(a * b * a * c),
              "공배수를 최소공배수가 아니라 두 수의 곱의 배수로 보았다",
            ],
            [outer, "교집합과 합집합의 기호를 서로 바꾸어 보았다"],
            [by(b) + by(c) - bc, `${a}의 배수라는 조건을 빠뜨렸다`],
            [ab, `${a}${gwa(String(a))} ${c}의 공배수를 빠뜨렸다`],
            [ac, `${a}${gwa(String(a))} ${b}의 공배수를 빠뜨렸다`],
            [abc, "합집합이 아니라 교집합의 원소의 개수를 구했다"],
          ]
        : [
            [by(a) + bc, "두 집합에 모두 속하는 원소를 두 번 셌다"],
            [by(a) + bc - 2 * abc, "두 집합에 모두 속하는 원소를 두 번 뺐다"],
            [by(a), `${b}${gwa(String(b))} ${c}의 공배수를 빠뜨렸다`],
            [
              by(a) + by(b * c) - by(a * b * c),
              "공배수를 최소공배수가 아니라 두 수의 곱의 배수로 보았다",
            ],
            [inner, "교집합과 합집합의 기호를 서로 바꾸어 보았다"],
          ],
      true,
    ),
  };
}

// ── H1-033 그래프를 보고 무리함수의 상수 찾기 ──
function rootGraph(p: HighProblem): FivePatch {
  const [a, b, k, s] = facts(p, "a", "b", "k", "s") as [
    number,
    number,
    number,
    number,
  ];
  const h = -b / a;
  const [x1, y1] = read(/그래프가 점 \$\((-?\d+), (-?\d+)\)\$/, p.solution).map(
    Number,
  ) as [number, number];
  const dy = Math.abs(y1 - k);
  const raw = dy / (x1 - h); // 제곱하지 않고 정한 a
  const sq = dy * dy; // x좌표의 차로 나누지 않은 a
  const lin = `x${h > 0 ? "-" : "+"}${Math.abs(h)}`;
  const solution = p.solution
    .replace(
      /양변을 제곱하면 \$a=(-?\d+)\$이므로 \$a=\1\$/,
      "양변을 제곱하면 $a=$1$",
    )
    .replace(
      `$(${lin})=${lin}$이므로`,
      () =>
        `$y=${s < 0 ? "-" : ""}\\sqrt{${lin}}${k > 0 ? "+" : ""}${k}$이므로`,
    );
  return {
    branch: `${s < 0 ? "아래" : "위"} · ${a > 0 ? "오른쪽" : "왼쪽"}으로 뻗는 그래프`,
    ...(solution === p.solution ? {} : { solution }),
    mistakes: near(
      num(p),
      [
        [raw - raw * h + k, "양변을 제곱하지 않고 a의 값을 정했다"],
        [a - h + k, "a(x-p)를 전개할 때 상수항에 a를 곱하지 않았다"],
        [a - b + k, "시작하는 점의 x좌표의 부호를 바꾸지 않고 식에 넣었다"],
        [a + b - k, "시작하는 점의 y좌표의 부호를 반대로 넣었다"],
        [-a - b + k, "그래프가 뻗는 방향을 반대로 보아 a의 부호를 틀렸다"],
        [a + b, "c의 값을 더하지 않았다"],
        [sq - sq * h + k, "제곱한 뒤 두 점의 x좌표의 차로 나누지 않았다"],
      ],
      true,
    ),
  };
}

// ── H1-034 삼각형을 이루지 않는 세 직선 ──
function noTriangle(p: HighProblem): FivePatch {
  const [x, r, c, product] = facts(p, "p", "r", "c", "product") as [
    number,
    number,
    number,
    number,
  ];
  const vals = [...p.solution.matchAll(/에서 \$a=([^$]*)\$/g)].map((m) => {
    const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(m[1]!);
    return f ? q(Number(`${f[1]}${f[2]}`), Number(f[3])) : q(Number(m[1]));
  }) as [Q, Q, Q];
  const [v1, v2, v3] = vals;
  if (vals.length !== 3 || qTex(v3) !== qTex(q(-(r + c), x)))
    throw new Error("H1-034: a의 값을 잘못 읽었다");
  const op = (...xs: Q[]) => xs.reduce(product ? qMul : qAdd);
  const ans = op(v1, v2, v3);
  const word = product ? "곱" : "합";
  const expr = vals
    .map((v, i) => (i === 0 ? qTex(v) : inParen(v)))
    .join(product ? "\\times " : "+");
  const solution = p.solution
    .split("\n")
    .map((l) =>
      l.startsWith("따라서 구하는")
        ? `따라서 구하는 ${word}은 $${expr}=${qTex(ans)}$이다.`
        : l,
    )
    .join("\n");
  const parallel: Pair[] = [
    [op(v1, v3), "둘째 직선과 평행한 경우를 빠뜨렸다"],
    [op(v2, v3), "첫째 직선과 평행한 경우를 빠뜨렸다"],
  ];
  return {
    branch: word,
    solution,
    mistakes: near(ans.n / ans.d, [
      [op(v1, v2), "세 직선이 한 점에서 만나는 경우를 빠뜨렸다"],
      ...(product
        ? ([
            [
              op(v1, v2, qNeg(v3)),
              "교점을 지나는 조건에서 이항할 때 부호를 바꾸지 않았다",
            ],
            // 세 값이 모두 음수면 하나를 빠뜨린 곱이 늘 양수라 부호만으로 답이 드러난다.
            ...(vals.every((v) => v.n < 0)
              ? ([
                  [
                    op(qDiv(q(1), v1), v2, v3),
                    "첫째 직선의 기울기를 분자와 분모를 바꾸어 읽었다",
                  ],
                  [
                    op(v1, qDiv(q(1), v2), v3),
                    "둘째 직선의 기울기를 분자와 분모를 바꾸어 읽었다",
                  ],
                ] as const)
              : []),
            ...parallel,
            [[v1, v2, v3].reduce(qAdd), "곱이 아니라 합을 구했다"],
          ] as const)
        : ([
            [
              op(qNeg(v1), qNeg(v2), v3),
              "셋째 직선의 기울기를 -a가 아니라 a로 보았다",
            ],
            [
              op(v1, v2, qNeg(v3)),
              "교점을 지나는 조건에서 이항할 때 부호를 바꾸지 않았다",
            ],
            ...parallel,
            [v3, "한 직선과 평행한 두 경우를 빠뜨렸다"],
          ] as const)),
    ]),
  };
}

// ── H1-035 두 축을 거치는 꺾인 길이 ──
function twoAxesPath(p: HighProblem): FivePatch {
  const [ax, ay, bx, by] = read(
    /\$A\((-?\d+), (-?\d+)\)\$, \$B\((-?\d+), (-?\d+)\)\$/,
    p.content,
  ).map(Number) as [number, number, number, number];
  const [axis] = read(/\$([xy])\$축 위의 점 \$P\$/, p.content) as [string];
  // A는 P가 있는 축에, B는 Q가 있는 축에 대하여 대칭이동한다.
  const [A, B] = [
    [ax, ay],
    [bx, by],
  ] as [[number, number], [number, number]];
  const flip = ([x, y]: [number, number], over: string): [number, number] =>
    over === "x" ? [x, -y] : [-x, y];
  const [A2, B2] = [flip(A, axis), flip(B, axis === "x" ? "y" : "x")];
  const gap = (s: [number, number], t: [number, number]) =>
    [Math.abs(s[0] - t[0]), Math.abs(s[1] - t[1])] as const;
  const dist = (s: [number, number], t: [number, number]) => {
    const [dx, dy] = gap(s, t);
    return surdTex(surd(0, 1, dx * dx + dy * dy));
  };
  if (`$${dist(A2, B2)}$` !== p.answer)
    throw new Error("H1-035: 좌표를 잘못 읽었다");
  return {
    branch: "두 축을 거치는 꺾인 길이",
    mistakes: [
      [dist(A, B2), "점 A를 대칭이동하지 않고 점 B만 대칭이동했다"],
      [dist(A2, B), "점 B를 대칭이동하지 않고 점 A만 대칭이동했다"],
      [dist(A, B), "대칭이동하지 않고 두 점 A, B 사이의 거리를 구했다"],
      [
        total(gap(A2, B2)),
        "대칭이동한 두 점의 x좌표의 차와 y좌표의 차를 더했다",
      ],
    ],
  };
}

// ── H1-074 원소의 곱이 배수인 부분집합 ──
function multipleProductSubsets(p: HighProblem): FivePatch {
  const [size, k, u, w] = facts(p, "size", "k", "p", "r") as [
    number,
    number,
    number,
    number,
  ];
  const A = read(/집합 \$A=\\\{([\d, ]+)\\\}\$/, p.content)[0]!
    .split(",")
    .map(Number);
  const sizes = [
    size,
    A.filter((x) => x % u !== 0).length,
    A.filter((x) => x % w !== 0).length,
    A.filter((x) => x % u !== 0 && x % w !== 0).length,
  ] as const;
  /** 원소가 least 개 이상인 부분집합의 개수 */
  const count = (n: number, least: number) => {
    let c = 0;
    for (let i = least; i <= n; i += 1) c += nCr(n, i);
    return c;
  };
  const at = (least: number) => {
    const [t, x, y, z] = sizes.map((n) => count(n, least)) as [
      number,
      number,
      number,
      number,
    ];
    return { t, x, y, z, v: t - x - y + z };
  };
  const { t, x, y, z, v } = at(k);
  if (v !== num(p)) throw new Error("H1-074: 부분집합의 개수를 잘못 셌다");
  const low = Array.from({ length: k }, (_, i) => i);
  const lines = p.solution.split("\n");
  lines[0] = `집합 $A$의 부분집합 가운데 원소가 ${low.map((i) => `$${i}$개`).join(", ")}인 것은 각각 ${low.map((i) => `$${cTex(size, i)}=${nCr(size, i)}$`).join(", ")}(개)이므로 원소가 $${k}$개 이상인 것은 $2^{${size}}-(${low.map((i) => nCr(size, i)).join("+")})=${t}$(개)`;
  if (z > 0)
    lines[lines.length - 1] =
      `둘 다 아닌 $${z}$개는 앞의 두 경우에서 두 번 세었으므로 한 번 빼면, 구하는 개수는 $${t}-(${x}+${y}-${z})=${v}$`;
  return {
    branch: `${u * w}의 배수, ${k}개 이상`,
    solution: lines.join("\n"),
    mistakes: near(
      v,
      [
        ...(z > 0
          ? ([[t - x - y, "둘 다 아닌 부분집합을 두 번 뺐다"]] as const)
          : []),
        [at(0).v, `원소가 ${k}개 이상이라는 조건 (가)를 빠뜨렸다`],
        [
          at(k + 1).v,
          `n(X)≥${k}${eul(String(k))} n(X)>${k}${ro(String(k))} 보았다`,
        ],
        [t - y, `원소의 곱이 ${w}의 배수인 조건만 생각했다`],
        [t - x, `원소의 곱이 ${u}의 배수인 조건만 생각했다`],
        [t - z, `원소의 곱이 ${u} 또는 ${w}의 배수이면 된다고 보았다`],
      ],
      true,
    ),
  };
}

// ── H1-075 절댓값이 든 유리함수와 직선의 교점 ──
function absRationalCrossings(p: HighProblem): FivePatch {
  const [c, a, b, N] = facts(p, "p", "a", "b", "N") as [
    number,
    number,
    number,
    number,
  ];
  const ts = Array.from({ length: N }, (_, i) => i + 1);
  /** (ax+b)/(x-c)=t 의 근 — 없으면 빈 배열 */
  const roots = (t: number) => (t === a ? [] : [(b + t * c) / (t - a)]);
  const solve = (t: number) => [...new Set([...roots(t), ...roots(-t)])];
  const count = (keep: (x: number) => boolean) =>
    total(ts.map((t) => solve(t).filter(keep).length));
  const ans = num(p);
  if (count((x) => x >= 0) !== ans)
    throw new Error("H1-075: 교점의 개수를 잘못 셌다");
  const plain = total(ts.map((t) => roots(t).filter((x) => x >= 0).length));
  const al = Math.abs(a);
  return {
    branch: `x축과 ${b * a < 0 ? "만나는" : "만나지 않는"} 꼴`,
    mistakes: near(
      ans,
      [
        [count(() => true), "정의역을 살피지 않고 x<0인 부분의 교점까지 셌다"],
        [ans + 1, `점근선인 직선 y=${al}에서 교점을 하나 더 셌다`],
        [plain, "절댓값 기호를 빠뜨린 그래프로 교점을 셌다"],
        [count((x) => x > 0), "그래프가 시작하는 y축 위의 점을 세지 않았다"],
        [count((x) => x > c), `0≤x<${c}인 부분의 교점을 빠뜨렸다`],
        [count((x) => x >= 0 && x < c), `x>${c}인 부분의 교점을 빠뜨렸다`],
      ],
      true,
    ),
  };
}

// ── H1-077 충분조건과 필요조건 ──
const NOT = "\\sim ";
const neg = (l: string) => (l.startsWith(NOT) ? l.slice(NOT.length) : NOT + l);
type Said = { x: string; y: string; kind: string };
function saidIn(text: string): Said[] {
  return [
    ...text.matchAll(
      /\$((?:\\sim )?[pqr])\$[은는] \$((?:\\sim )?[pqr])\$이기 위한 (필요충분|충분|필요)조건/g,
    ),
  ].map((m) => ({ x: m[1]!, y: m[2]!, kind: m[3]! }));
}
/** 보기의 조합이나 ㄱ을 바꾸는 변형 */
function chainText(
  p: HighProblem,
  variant: number,
): Pick<HighProblem, "content" | "answer"> {
  // ㄷ이 옳으면 ㄴ도 옳으므로 ㄷ만 있고 ㄴ이 없는 보기는 풀지 않고 지워진다.
  if (variant === 4)
    return {
      content: withChoices(p.content, [
        "ㄱ",
        "ㄱ, ㄴ",
        "ㄱ, ㄹ",
        "ㄴ, ㄷ",
        "ㄱ, ㄴ, ㄹ",
      ]),
      answer: "③",
    };
  // ㄱ이 발문에 준 조건을 앞뒤만 바꾼 말이었다.
  if (variant === 5)
    return {
      content: withChoices(
        swap(
          p.content,
          "ㄱ. $\\sim q$는 $\\sim p$이기 위한 필요충분조건이다.",
          "ㄱ. $r$은 $\\sim p$이기 위한 필요조건이다.",
        ),
        ["ㄱ, ㄴ", "ㄱ, ㄷ", "ㄴ, ㄷ", "ㄱ, ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ"],
      ),
      answer: "④",
    };
  return { content: p.content, answer: p.answer };
}

function conditionChain(first: HighProblem, variant: number): FivePatch {
  const p = { ...first, ...chainText(first, variant) };
  const [head, tail] = p.content.split("<보기>\n") as [string, string];
  type Step = { from: string; to: string; both: boolean; turned: boolean };
  const given = saidIn(head.replace("<보기>", "")).map(({ x, y, kind }) => ({
    from: kind === "필요" ? y : x,
    to: kind === "필요" ? x : y,
    both: kind === "필요충분",
  }));
  if (given.length !== 2) throw new Error("H1-077: 조건을 못 읽었다");
  const arrow = (both: boolean) =>
    both ? "\\Leftrightarrow " : "\\Rightarrow ";
  const forms = ({ from, to, both }: (typeof given)[number]): Step[] => [
    { from, to, both, turned: false },
    ...(both ? [{ from: to, to: from, both, turned: false }] : []),
    { from: neg(to), to: neg(from), both, turned: true },
    ...(both ? [{ from: neg(from), to: neg(to), both, turned: true }] : []),
  ];
  // 두 조건을 잇는다 — 대우로 바꾸는 것이 적은 쪽을 먼저 쓴다.
  const links = forms(given[0]!).flatMap((s) =>
    forms(given[1]!).flatMap((t) => {
      const turned = [s, t].flatMap((e, i) =>
        e.turned ? [{ step: e, name: i === 0 ? "앞" : "뒤" }] : [],
      );
      return [
        ...(s.to === t.from ? [{ way: [s, t] as const, turned }] : []),
        ...(t.to === s.from ? [{ way: [t, s] as const, turned }] : []),
      ];
    }),
  );
  const best = links.toSorted((m, n) => m.turned.length - n.turned.length)[0];
  if (!best || best.turned.length > 1)
    throw new Error("H1-077: 조건을 잇지 못했다");
  const [s, t] = best.way;
  const chain = `${s.from}${arrow(s.both)}${s.to}${arrow(t.both)}${t.to}`;
  const back = `${neg(t.to)}${arrow(t.both)}${neg(s.to)}${arrow(s.both)}${neg(s.from)}`;
  const said = given
    .map((g) => `$${g.from}${arrow(g.both)}${g.to}$`)
    .join(", ");
  const turn = best.turned[0];
  const line = turn
    ? `주어진 조건은 ${said}이다. ${turn.name}의 것을 대우 $${turn.step.from}${arrow(turn.step.both)}${turn.step.to}$${ro(turn.step.to)} 바꾸어 이으면 $${chain}$이고, 그 대우는 $${back}$이다.`
    : `주어진 조건은 ${said}이다. 이어 쓰면 $${chain}$이고, 그 대우는 $${back}$이다.`;
  const edges = new Map<string, string[]>();
  const add = (x: string, y: string) =>
    edges.set(x, [...(edges.get(x) ?? []), y]);
  for (const g of given) for (const f of forms(g)) add(f.from, f.to);
  const holds = (x: string, y: string, seen = new Set<string>()): boolean => {
    if (x === y) return true;
    seen.add(x);
    return (edges.get(x) ?? []).some((z) => !seen.has(z) && holds(z, y, seen));
  };
  const right: string[] = [];
  const items = tail
    .split("\n")
    .filter((l) => /^[ㄱㄴㄷㄹ]\. /.test(l))
    .map((l) => {
      const [{ x, y, kind }] = saidIn(l) as [Said];
      const [f, g] = kind === "필요" ? [y, x] : [x, y];
      const [go, come] = [holds(f, g), holds(g, f)];
      const both = kind === "필요충분";
      const ok = both ? go && come : go;
      if (ok) {
        right.push(l[0]!);
        return `${l[0]}. $${f}${arrow(both)}${g}$이므로 옳다.`;
      }
      // 참인 쪽을 먼저 말하고 알 수 없는 쪽을 뒤에 둔다.
      const [u, w] = go ? [f, g] : [g, f];
      if (!holds(u, w)) throw new Error("H1-077: 어느 쪽도 참이 아니다");
      return `${l[0]}. $${u}\\Rightarrow ${w}$이지만 $${w}\\Rightarrow ${u}$인지는 알 수 없으므로 항상 옳은 것은 아니다.`;
    });
  const chosen = tail.split("\n").find((l) => l.startsWith(p.answer))!;
  if (chosen.slice(1).trim() !== right.join(", "))
    throw new Error(`H1-077: 답이 맞지 않는다 ${chosen} · ${right.join(", ")}`);
  return {
    branch: given.some((g) => g.both) ? "필요충분조건이 든 꼴" : "두 고리",
    mistakes: "built-in",
    content: p.content,
    answer: p.answer,
    solution: [
      line,
      ...items,
      `따라서 알맞은 것은 ${right.join(", ")}이다.`,
    ].join("\n"),
  };
}

// ── H1-079 되풀이되는 함수의 역함수 ──
function periodicFunction(p: HighProblem): FivePatch {
  const [m, s, t, u, v] = facts(p, "m", "s", "t", "u", "v") as [
    number,
    number,
    number,
    number,
    number,
  ];
  const [cycles] = read(/즉 \$f\$는 (.*)의 차례로/, p.solution) as [string];
  const f = new Map<number, number>();
  for (const [, body] of cycles.matchAll(/\$([^$]*)\$/g)) {
    const xs = body!.split("\\to ").map(Number);
    xs.slice(1).forEach((y, i) => f.set(xs[i]!, y));
  }
  const g = new Map([...f].map(([x, y]) => [y, x]));
  const go = (h: Map<number, number>, n: number, x: number) => {
    let y = x;
    for (let i = 0; i < n; i += 1) y = h.get(y)!;
    return y;
  };
  const [gu, gv] = [go(g, s, u), go(g, t, v)];
  if (gu + gv !== num(p)) throw new Error("H1-079: 함수를 잘못 읽었다");
  return {
    branch: `X의 원소 ${f.size}개, f^${m}=I`,
    mistakes: near(gu + gv, [
      [go(f, s, u) + go(f, t, v), "g 대신 f로 옮겼다"],
      [
        go(g, s - 1, u) + go(g, t - 1, v),
        "처음 수를 첫 번째로 세어 두 값을 모두 한 번씩 덜 옮겼다",
      ],
      [go(f, s, u) + gv, "첫째 값만 g 대신 f로 옮겼다"],
      [gu + go(f, t, v), "둘째 값만 g 대신 f로 옮겼다"],
      [
        gu + v,
        `${t}${eul(String(t))} ${m}의 배수로 잘못 보아 둘째 값을 항등함수의 값으로 셈했다`,
      ],
      [
        u + gv,
        `${s}${eul(String(s))} ${m}의 배수로 잘못 보아 첫째 값을 항등함수의 값으로 셈했다`,
      ],
      [go(g, s - 1, u) + gv, "첫째 값을 한 번 덜 옮겼다"],
      [gu + go(g, t - 1, v), "둘째 값을 한 번 덜 옮겼다"],
      [go(g, s + 1, u) + go(g, t + 1, v), "두 값을 모두 한 번씩 더 옮겼다"],
      [u + v, "두 합성함수를 모두 항등함수로 보았다"],
    ]),
  };
}

// ── H1-084 대소 조건이 있는 일대일함수의 개수 ──
function orderedInjections(p: HighProblem): FivePatch {
  const [m, n, mode] = facts(p, "m", "n", "mode") as [number, number, number];
  const ans = num(p);
  const all = nPr(n, m);
  const used = [2, 3, 3, 4][mode]!;
  const rest = m - used;
  const left = n - used;
  const ways = ans / (rest === 0 ? 1 : nPr(left, rest));
  const some: Pair[] = [[all, "조건 (가)를 빠뜨리고 일대일함수를 모두 셌다"]];
  if (mode === 1)
    some.push([all / 2, "조건 (가)의 부등호 두 개 가운데 하나만 썼다"]);
  if (mode === 2)
    some.push(
      [all / 2, "조건 (가)의 부등식 두 개 가운데 하나만 썼다"],
      [ans / 2, "나머지 두 함숫값을 서로 바꾸는 2가지를 곱하지 않았다"],
      [all / 4, "두 부등식을 따로따로 보아 2로 두 번 나누었다"],
    );
  if (mode === 3)
    some.push(
      [all / 2, "조건 (가)의 부등식 두 개 가운데 하나만 썼다"],
      [
        nCr(n, 2) ** 2,
        "둘째 부등식의 함숫값을 고를 때 이미 쓴 두 원소를 빼지 않았다",
      ],
      [ans / 2, "어느 두 원소를 먼저 고르는지는 상관없다고 보아 2로 나누었다"],
      [
        nCr(n, 2) + nCr(n - 2, 2),
        "두 부등식을 정하는 방법의 수를 곱하지 않고 더했다",
      ],
    );
  if (rest > 0)
    some.push([
      ways * n ** rest,
      "남은 원소의 함숫값을 정할 때 조건 (나)를 빠뜨렸다",
    ]);
  if (rest > 1)
    some.push(
      [ways * left ** rest, "남은 원소끼리는 함숫값이 같아도 된다고 보았다"],
      [
        ways * nCr(left, rest),
        "남은 원소의 함숫값을 고르기만 하고 짝 짓는 차례를 세지 않았다",
      ],
    );
  if (rest > 0)
    some.push(
      [ways, "남은 원소의 함숫값을 정하는 방법을 세지 않았다"],
      [ways + ans / ways, "두 단계의 방법의 수를 곱하지 않고 더했다"],
    );
  return {
    branch: ["대소 하나", "셋을 한 줄로", "하나가 둘보다 작음", "대소 두 쌍"][
      mode
    ]!,
    mistakes: near(ans, some, true),
  };
}

// ── H1-085 내분점으로 만든 삼각형의 무게중심 ──
function innerTriangleCentroid(p: HighProblem): FivePatch {
  const [m, n, back] = facts(p, "m", "n", "back") as [number, number, number];
  const pts = [...p.content.matchAll(/[ABC]?\((-?\d+), (-?\d+)\)/g)].map(
    (x) => [Number(x[1]), Number(x[2])] as const,
  );
  const add = ([x, y]: readonly [number, number]) => x + y;
  const [A, B, G] = pts as [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
  if (back) {
    const c = [0, 1].map((i) => 3 * G[i]! - A[i]! - B[i]!) as [number, number];
    if (add(c) !== num(p)) throw new Error("H1-085: 좌표를 잘못 읽었다");
    return {
      branch: "무게중심에서 꼭짓점 찾기",
      mistakes: near(
        num(p),
        [
          [3 * add(G) - add(A), "점 B의 좌표를 빼지 않았다"],
          [c[0], "a의 값만 구했다"],
          [c[0] - c[1], "a+b가 아니라 a-b를 구했다"],
          [add(G) - add(A) - add(B), "무게중심의 좌표에 3을 곱하지 않았다"],
          [3 * add(G), "두 점 A, B의 좌표를 빼지 않았다"],
        ],
        true,
      ),
    };
  }
  const C = G;
  const sum = add(A) + add(B) + add(C);
  const [a, b] = [0, 1].map((i) => q(A[i]! + B[i]! + C[i]!, 3)) as [Q, Q];
  const ans = qAdd(a, b);
  if (qTex(ans) !== p.answer.slice(1, -1))
    throw new Error("H1-085: 좌표를 잘못 읽었다");
  return {
    branch: "무게중심의 좌표",
    mistakes: near(
      ans.n / ans.d,
      [
        [sum, "세 꼭짓점의 좌표의 합을 3으로 나누지 않았다"],
        [a, "a의 값만 구했다"],
        [
          q(n * add(A) + m * add(B), m + n),
          "무게중심이 아니라 점 D의 좌표를 구했다",
        ],
        [b, "b의 값만 구했다"],
        [qAdd(a, qNeg(b)), "a+b가 아니라 a-b를 구했다"],
        [q(sum, 2), "세 점의 좌표의 합을 3이 아니라 2로 나누었다"],
        [
          q(sum * (m + n), 3),
          `내분점의 좌표를 구할 때 ${m + n}${ro(String(m + n))} 나누지 않았다`,
        ],
      ],
      true,
    ),
  };
}

// ── H1-087 원 위의 점과 직선 위의 두 점으로 만든 정삼각형 ──
function equilateralOnLine(p: HighProblem): FivePatch {
  const [i, j, mode, diag] = facts(p, "i", "j", "mode", "diag") as [
    number,
    number,
    number,
    number,
  ];
  if (mode !== 2) return first(mode === 0 ? "넓이의 최댓값" : "넓이의 최솟값");
  const unit = diag ? 2 : 1; // 길이의 단위의 제곱
  const [H, h] = [unit * (j + i) ** 2, unit * (j - i) ** 2]; // 높이의 제곱
  const ans = q(H * h, 3);
  if (qTex(ans) !== p.answer.slice(1, -1))
    throw new Error("H1-087: 넓이의 곱을 잘못 셈했다");
  return {
    branch: "최댓값과 최솟값의 곱",
    mistakes: near(
      ans.n / ans.d,
      [
        [
          q(3 * H * h, 16),
          "높이를 정삼각형의 한 변의 길이로 보고 넓이를 구했다",
        ],
        [q(4 * H * h, 3), "삼각형의 넓이에서 1/2을 곱하지 않았다"],
        [
          q(H * unit * j * j, 3),
          "높이의 최솟값을 원의 중심과 직선 사이의 거리로 보았다",
        ],
        [q(H * h, 9), "√3×√3을 3이 아니라 1로 셈했다"],
        [
          surdTex(surd(0, H + h, 3, 3)),
          "최댓값과 최솟값의 곱이 아니라 합을 구했다",
        ],
      ],
      true,
    ),
  };
}

export const BOOK: FiveBook = {
  "H1-006": { section: "유리함수(1)", patch: shiftRational },
  "H1-013": { section: "여집합과 차집합", patch: complementSets },
  "H1-014": { section: "무리함수(2)", patch: rootProperties },
  "H1-016": {
    section: "산술기하평균, 코시-슈바르츠의 부등식",
    patch: amGmProduct,
  },
  "H1-021": {
    section: "두 점 사이의 거리(1)",
    patch: triangleShape,
    drop: {
      4: "v2와 세 변의 제곱(2, 18, 20)과 답이 같다",
      7: "v0과 세 변의 제곱(26, 26, 52)과 답이 같다",
    },
    extra: [103, 108],
  },
  "H1-030": {
    section: "배수의 집합의 연산, 대칭차집합",
    target: "유한집합의 원소의 개수",
    patch: multiplesSets,
    drop: {
      4: "v0과 풀이의 꼴과 답(28)이 같다",
      9: "v3과 풀이의 꼴 · 공통인 집합(10의 배수) · 답(10)이 같다",
    },
    extra: [104, 113],
  },
  "H1-033": { section: "무리함수(1)", patch: rootGraph },
  "H1-034": { section: "두 직선의 위치관계", patch: noTriangle },
  "H1-035": {
    section: "대칭이동",
    patch: twoAxesPath,
    drop: {
      0: "이미 연 v1과 대칭점의 좌표의 차(9, 9)와 답이 같다",
      4: "이미 연 v1과 대칭점의 좌표의 차(9, 9)와 답이 같다",
    },
    extra: [104],
  },
  "H1-041": {
    section: "원의 접선의 방정식(2)",
    patch: () => first("축에 수직인 접선이 있는 꼴"),
    drop: { 7: "v1의 원과 점을 함께 평행이동한 것이라 풀이가 같다" },
    extra: [111],
  },
  "H1-074": {
    section: "집합 사이의 포함관계",
    patch: multipleProductSubsets,
    drop: {
      3: "3의 배수가 15뿐이라 조건 (나)가 15를 원소로 가진다는 말과 같다",
      5: "5의 배수가 10뿐이라 조건 (나)가 10을 원소로 가진다는 말과 같다",
      7: "2의 배수가 모두 6의 배수라 조건 (나)가 6 또는 12를 원소로 가진다는 말과 같다",
    },
    extra: [102, 104],
  },
  "H1-075": {
    section: "유리함수(2)",
    patch: absRationalCrossings,
    shortOnly: {
      6: "v2의 그래프를 가로로만 늘인 것이라 g의 값이 모두 같다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
    },
    extra: [102],
  },
  "H1-077": { section: "충분조건과 필요조건", patch: conditionChain },
  "H1-079": {
    section: "역함수(1)",
    patch: periodicFunction,
    drop: { 7: "v0과 함수가 같고 합성한 횟수만 다르다" },
    shortOnly: {
      3: "g 대신 f로 옮겨도 답이 같다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
      8: "v5와 함수가 같다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
    },
    extra: [100, 110],
  },
  "H1-084": {
    section: "여러 가지 함수(2)",
    patch: orderedInjections,
    drop: { 8: "v6과 원소의 개수 · 조건의 꼴 · 답이 같다" },
    shortOnly: {
      2: "v1과 두 조건이 같고 Y의 원소만 하나 많다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
    },
    extra: [101],
  },
  "H1-085": { section: "삼각형의 무게중심", patch: innerTriangleCentroid },
  "H1-087": {
    section: "원과 직선의 위치 관계",
    patch: equilateralOnLine,
    drop: { 6: "v4와 거리(4√2) · 반지름의 길이(√2) · 답이 같다" },
    shortOnly: {
      7: "v0의 거리와 반지름의 길이를 3배 한 것이다. 단답형이 이미 열려 있어 객관식만 내지 않는다",
    },
    extra: [113],
  },
};
