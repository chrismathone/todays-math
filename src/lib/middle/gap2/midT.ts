/**
 * 중학 보강 4차 — 중2-1 식 · 부등식 · 함수 (midT).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M2-114 | 다항식의 곱셈과 나눗셈 | 문자로 쓴 요금의 한 사람당 평균 |
 * | M2-116 | 일차부등식의 풀이 | 소수 계수 부등식의 끝 정수 · 해가 주어진 부등식의 미정계수 |
 * | M2-119 | 연립방정식의 활용(농도, 비율, 합금) | 지원 · 합격 · 불합격의 남녀 비 · 두 반 평균의 가중평균 |
 * | M2-123 | 단항식의 곱셈과 나눗셈 | 부피가 같은 원기둥과 원뿔 · 직육면체와 사각뿔의 높이 |
 * | M2-125 | 일차부등식의 활용(농도) | 물을 일정하게 붓는 소금물 · 두 식품의 단백질 |
 * | M2-127 | 일차함수의 그래프와 연립방정식의 해 | 서로 다른 두 점에서 만나는 두 직선 · 해가 없는 연립방정식 |
 * | M2-129 | 일차함수의 식 구하기 | 문자로 쓴 함숫값의 차로 기울기 |
 * | M2-130 | 일차부등식의 활용(수, 평균, 정가) | 팔 수 없는 것을 뺀 판매 가격 |
 *
 * 모든 값은 생성기가 직접 셈한다. 실수의 이름은 셋까지 — 단답형으로 싣는다.
 */
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, lin, type Named, near } from "./midKit";
import { easy, elimLine, finish, fracTex, isInt, jo, texJo } from "./midS";
import { midGapEntry } from "./shared";

/** 식 안에 쓰는 유리수 — 음수면 괄호 */
const par = (v: number) => (v < 0 ? `(${fracTex(v)})` : fracTex(v));
/** 정수 뒤 «으로/로» — ㄹ 아닌 받침(0 · 3 · 6 으로 끝나는 읽기)만 «으로» */
const ro = (n: number) =>
  [0, 3, 6].includes(Math.abs(n) % 10) ? "으로" : "로";
const ceil10 = (v: number) => Math.ceil(v / 10 - 1e-9) * 10;
const floor10 = (v: number) => Math.floor(v / 10 + 1e-9) * 10;

// ───────────────────────── M2-114 한 사람당 평균 요금 ─────────────────────────

type AvgRow = {
  form: "two" | "three";
  /** 사람마다의 요금 — a 의 계수 · b 의 계수 */
  price: readonly (readonly [number, number])[];
  /** 사람 수 — x 의 계수 */
  count: readonly number[];
};
const WHO = {
  two: ["어른", "어린이"],
  three: ["어른", "청소년", "어린이"],
} as const;
const AB = [2, 5] as const;
const abTex = ([p, q]: readonly [number, number]) =>
  lin([
    [p, "a"],
    [q, "b"],
  ]);

function avgFrom(row: AvgRow): Built {
  const who = WHO[row.form];
  if (row.price.length !== who.length || row.count.length !== who.length)
    throw new Error("사람의 갈래 수");
  const K = row.count.reduce((s, k) => s + k, 0);
  const A = row.price.reduce((s, p, i) => s + p[0] * row.count[i]!, 0);
  const B = row.price.reduce((s, p, i) => s + p[1] * row.count[i]!, 0);
  if (A % K || B % K) throw new Error("평균의 계수가 정수가 아니다");
  const ans: [number, number] = [A / K, B / K];
  const val = ([p, q]: readonly [number, number]) => p * AB[0] + q * AB[1];
  const n = who.length;
  const mean: [number, number] = [
    row.price.reduce((s, p) => s + p[0], 0) / n,
    row.price.reduce((s, p) => s + p[1], 0) / n,
  ];
  // a 의 항도 b 의 항도 사람 수를 써야 맞게 — 한 문자라도 요금끼리의 평균과 같으면 막는다
  if (near(mean[0], ans[0]) || near(mean[1], ans[1]))
    throw new Error("한 문자의 항은 사람 수 없이도 맞는다");
  const core = "사람 수를 생각하지 않고 요금끼리 평균을 냄";
  const named: Named[] = [
    { name: core, v: val(mean) },
    { name: "전체 요금을 $x$로만 나눔", v: val([A, B]) },
  ];
  // 항이 둘인 요금은 괄호를 씌워 «원»이 식 전체에 붙게 한다
  const list = who
    .map((w, i) => {
      const t = abTex(row.price[i]!);
      return `${w} $${row.price[i]![1] === 0 ? t : `(${t})`}$원`;
    })
    .join(", ");
  const people = who.map((w, i) => `${w} $${lin([[row.count[i]!, "x"]])}$명`);
  const content = `어느 전시관의 한 사람당 입장료는 ${list}이다. ${people.slice(0, -1).join(", ")}과 ${people.at(-1)}이 함께 입장할 때, 한 사람당 평균 입장료를 $a$, $b$에 대한 식으로 나타내시오. (단, $a$, $b$, $x$는 자연수이다.)`;
  const parts = who.map((_, i) =>
    `${lin([[row.count[i]!, "x"]])}(${abTex(row.price[i]!)})`.replace(
      /^1x/,
      "x",
    ),
  );
  const expanded = who.flatMap((_, i) => [
    [row.count[i]! * row.price[i]![0], "ax"] as [number, string],
    [row.count[i]! * row.price[i]![1], "bx"] as [number, string],
  ]);
  const sol = [
    `입장한 사람은 모두 $${row.count.map((k) => lin([[k, "x"]])).join("+")}=${lin([[K, "x"]])}$(명)이다.`,
    `입장료의 합은 $${parts.join("+")}=${lin(expanded)}=${lin([
      [A, "ax"],
      [B, "bx"],
    ])}$(원)이다.`,
    `따라서 한 사람당 평균 입장료는 $(${lin([
      [A, "ax"],
      [B, "bx"],
    ])})\\div ${lin([[K, "x"]])}=${abTex(ans)}$(원)이다.`,
  ];
  return finish(
    `avg|${row.form}|${row.price.join(";")}|${row.count}`,
    `avg|${row.price.join(";")}|${row.count}`,
    row.form,
    val(ans),
    named,
    core,
    content,
    sol,
    `$${abTex(ans)}$`,
  );
}

const AVG_ROWS: readonly AvgRow[] = [
  {
    form: "two",
    price: [
      [8, 4],
      [4, 0],
    ],
    count: [3, 1],
  },
  {
    form: "two",
    price: [
      [6, 5],
      [2, 1],
    ],
    count: [1, 3],
  },
  {
    form: "two",
    price: [
      [10, 5],
      [4, 2],
    ],
    count: [2, 1],
  },
  {
    form: "three",
    price: [
      [9, 6],
      [6, 3],
      [3, 0],
    ],
    count: [1, 2, 3],
  },
  {
    form: "three",
    price: [
      [12, 6],
      [8, 2],
      [4, 2],
    ],
    count: [2, 1, 1],
  },
  {
    form: "three",
    price: [
      [11, 1],
      [7, 3],
      [3, 4],
    ],
    count: [1, 1, 2],
  },
];
export const AVG_CATALOG = fixedCatalog(AVG_ROWS, avgFrom);

// ───────────────────────── M2-116 일차부등식의 풀이 ─────────────────────────

type Op = "<" | "\\le" | ">" | "\\ge";
const flip: Record<Op, Op> = {
  "<": ">",
  "\\le": "\\ge",
  ">": "<",
  "\\ge": "\\le",
};
const opWord: Record<Op, string> = {
  "<": "<",
  "\\le": "\\le ",
  ">": ">",
  "\\ge": "\\ge ",
};
type DecRow = {
  form: "dec";
  A1: number;
  B1: number;
  A2: number;
  B2: number;
  op: Op;
};
type LetRow = {
  form: "letter";
  p: number;
  q: number;
  r: number;
  op: Op;
  a: number;
};
const dec = (n: number) => {
  const s = (Math.abs(n) / 10).toString();
  return `${n < 0 ? "-" : ""}${s}`;
};
/** 0.3x − 1.2 처럼 */
const decSide = (A: number, B: number) => {
  const xs = A === 10 ? "x" : A === -10 ? "-x" : `${dec(A)}x`;
  return B === 0 ? xs : `${xs}${B < 0 ? "-" : "+"}${dec(Math.abs(B))}`;
};
/** x 가 op 쪽 경계 L 일 때 묻는 끝 정수 */
function endInt(op: Op, L: number): number {
  if (op === "<") return isInt(L) ? L - 1 : Math.floor(L);
  if (op === "\\le") return Math.floor(L + 1e-9);
  if (op === ">") return isInt(L) ? L + 1 : Math.ceil(L);
  return Math.ceil(L - 1e-9);
}
const isUpper = (op: Op) => op === "<" || op === "\\le";

function ineqFrom(row: DecRow | LetRow): Built {
  if (row.form === "dec") {
    const { A1, B1, A2, B2, op } = row;
    const D = A1 - A2;
    if (D >= 0)
      throw new Error("x 의 계수를 모으면 음수여야 한다(부등호가 바뀌는 자리)");
    const R = B2 - B1;
    const L = R / D;
    const fop = flip[op];
    const ans = endInt(fop, L);
    const word = isUpper(fop) ? "가장 큰 정수" : "가장 작은 정수";
    const core = "음수로 나눌 때 부등호의 방향을 바꾸지 않음";
    const named: Named[] = [
      { name: core, v: endInt(op, L) },
      {
        name: "양변에 $10$을 곱할 때 상수항에는 곱하지 않음",
        v: endInt(fop, R / 10 / D),
      },
    ];
    const content = `일차부등식 $${decSide(A1, B1)}${opWord[op]}${decSide(A2, B2)}$${texJo(decSide(A2, B2), "을", "를")} 만족시키는 $x$의 값 중에서 ${word}를 구하시오.`;
    const sol = [
      `양변에 $10$을 곱하면 $${lin([
        [A1, "x"],
        [B1, ""],
      ])}${opWord[op]}${lin([
        [A2, "x"],
        [B2, ""],
      ])}$이다.`,
      `$x$를 포함한 항은 좌변으로, 상수항은 우변으로 이항하면 $${lin([[D, "x"]])}${opWord[op]}${R}$이다.`,
      `양변을 음수 $${D}$로 나누면 부등호의 방향이 바뀌어 $x${opWord[fop]}${fracTex(L)}$이다.`,
      `따라서 ${word}는 $${ans}$이다.`,
    ];
    return easy(
      finish(
        `ineq|dec|${A1}|${B1}|${A2}|${B2}|${op}`,
        `dec|${A1}|${B1}|${A2}|${B2}`,
        "dec",
        ans,
        named,
        core,
        content,
        sol,
      ),
    );
  }
  const { p, q, r, op, a } = row;
  const D = a - q;
  if (D >= 0) throw new Error("a − q 가 음수여야 한다(부등호가 바뀌는 자리)");
  const R = r - p;
  if (R === 0) throw new Error("상수항이 남아야 한다");
  const L = R / D;
  if (!isInt(L)) throw new Error("해의 경계는 정수");
  const fop = flip[op];
  const core = "$x$를 포함한 항을 이항할 때 부호를 바꾸지 않음";
  const named: Named[] = [
    { name: core, v: -q + R / L },
    { name: "상수항을 이항할 때 부호를 바꾸지 않음", v: q + (r + p) / L },
  ];
  const lhs = lin([
    [1, "ax"],
    [p, ""],
  ]);
  const rhs = lin([
    [q, "x"],
    [r, ""],
  ]);
  const content = `$x$에 대한 일차부등식 $${lhs}${opWord[op]}${rhs}$의 해가 $x${opWord[fop]}${L}$일 때, 상수 $a$의 값을 구하시오.`;
  const aq = `a${q < 0 ? "+" : "-"}${Math.abs(q)}`;
  const fr = `${R < 0 ? "-" : ""}\\dfrac{${Math.abs(R)}}{${aq}}`;
  const sol = [
    `이항하여 정리하면 $(${aq})x${opWord[op]}${R}$이다.`,
    `해가 $x${opWord[fop]}${L}$${ro(L)} 부등호의 방향이 바뀌었으므로 $${aq}<0$이고, 해는 $x${opWord[fop]}${fr}$이다.`,
    `$${fr}=${L}$에서 $${aq}=${D}$이므로 $a=${a}$이다.`,
  ];
  return finish(
    `ineq|letter|${p}|${q}|${r}|${op}|${a}`,
    `letter|${p}|${q}|${r}|${a}`,
    "letter",
    a,
    named,
    core,
    content,
    sol,
  );
}

const INEQ_ROWS: readonly (DecRow | LetRow)[] = [
  { form: "dec", A1: 3, B1: -12, A2: 8, B2: 5, op: "\\ge" },
  { form: "dec", A1: 2, B1: 7, A2: 6, B2: -3, op: ">" },
  { form: "dec", A1: -5, B1: 4, A2: 3, B2: 21, op: "<" },
  { form: "letter", p: -3, q: 2, r: -9, op: ">", a: -1 },
  { form: "letter", p: 1, q: 4, r: 7, op: "<", a: 2 },
  { form: "letter", p: -2, q: 1, r: 10, op: "\\ge", a: -2 },
];
export const INEQ_CATALOG = fixedCatalog(INEQ_ROWS, ineqFrom);

// ───────────────────────── M2-119 비율 · 가중평균 ─────────────────────────

type RatioRow = {
  form: "ratio";
  app: readonly [number, number];
  pass: readonly [number, number];
  fail: readonly [number, number];
  P: number;
};
type MeanRow = {
  form: "mean";
  n1: number;
  n2: number;
  M: number;
  d: number;
  ask: "A" | "B";
};

function rateFrom(row: RatioRow | MeanRow): Built {
  if (row.form === "ratio") {
    const [a, b] = row.app;
    const [c, d] = row.pass;
    const [e, f] = row.fail;
    const { P } = row;
    if ((P * c) % (c + d)) throw new Error("합격자를 비로 나누면 자연수");
    const pm = (P * c) / (c + d);
    const pf = P - pm;
    const t = (a * pf - b * pm) / (b * e - a * f);
    if (!isInt(t) || t <= 0) throw new Error("불합격자의 한 몫은 자연수");
    const ans = P + (e + f) * t;
    // 지원자의 남녀의 비를 b:a 로 거꾸로 맞춘 불합격자의 한 몫
    const tw = (b * pf - a * pm) / (a * e - b * f);
    const core = "지원자의 남녀의 비를 거꾸로 맞춤";
    const named: Named[] = [
      { name: core, v: P + (e + f) * tw },
      { name: "불합격자 수를 답함", v: (e + f) * t },
      { name: "남자 지원자 수를 답함", v: pm + e * t },
    ];
    const content = `어느 시험의 지원자의 남녀의 비는 $${a}:${b}$, 합격자의 남녀의 비는 $${c}:${d}$, 불합격자의 남녀의 비는 $${e}:${f}$이다. 합격자가 $${P}$명일 때, 지원자는 모두 몇 명인지 구하시오.`;
    const fm = (k: number, v: string) => (k === 1 ? v : `${k}${v}`);
    const x = ans / (a + b);
    if (!isInt(x)) throw new Error("지원자의 한 몫은 자연수");
    const sol = [
      `합격자 $${P}$명 중 남자는 $${P}\\times \\dfrac{${c}}{${c + d}}=${pm}$(명), 여자는 $${P}-${pm}=${pf}$(명)이다.`,
      `지원자 중 남자를 $${fm(a, "x")}$명, 여자를 $${fm(b, "x")}$명, 불합격자 중 남자를 $${fm(e, "y")}$명, 여자를 $${fm(f, "y")}$명이라 하면 $${fm(a, "x")}=${pm}+${fm(e, "y")}$, $${fm(b, "x")}=${pf}+${fm(f, "y")}$이다.`,
      `두 식을 정리하면 $${lin([
        [a, "x"],
        [-e, "y"],
      ])}=${pm}$, $${lin([
        [b, "x"],
        [-f, "y"],
      ])}=${pf}$이다.`,
      elimLine([a, -e, pm], [b, -f, pf]),
      `따라서 지원자는 $${a + b}\\times ${x}=${ans}$(명)이다.`,
    ];
    return finish(
      `rate|ratio|${row.app}|${row.pass}|${row.fail}|${P}`,
      `ratio|${row.app}|${row.pass}|${row.fail}|${P}`,
      "ratio",
      ans,
      named,
      core,
      content,
      sol,
    );
  }
  const { n1, n2, M, d, ask } = row;
  if (n1 === n2)
    throw new Error("두 반의 인원이 같으면 핵심 실수가 갈리지 않는다");
  const x = M - (n2 * d) / (n1 + n2);
  const y = x + d;
  if (!isInt(x)) throw new Error("평균은 자연수");
  const ans = ask === "A" ? x : y;
  const core = "전체 평균을 두 반 평균의 평균으로 봄";
  const named: Named[] = [
    { name: core, v: ask === "A" ? M - d / 2 : M + d / 2 },
    {
      name: ask === "A" ? "B반의 평균을 답함" : "A반의 평균을 답함",
      v: ask === "A" ? y : x,
    },
  ];
  const content = `A반 학생 $${n1}$명과 B반 학생 $${n2}$명이 같은 시험을 보았다. B반의 평균이 A반의 평균보다 $${d}$점 높고, 두 반 전체의 평균이 $${M}$점일 때, ${ask}반의 평균은 몇 점인지 구하시오.`;
  const sol = [
    `A반의 평균을 $x$점, B반의 평균을 $y$점이라 하면 $y=x+${d}$이다.`,
    `두 반의 점수의 합은 $${n1}x+${n2}y=${n1 + n2}\\times ${M}=${(n1 + n2) * M}$이다.`,
    `$y=x+${d}$${jo(d, "을", "를")} 대입하면 $${n1}x+${n2}(x+${d})=${(n1 + n2) * M}$, $${n1 + n2}x=${(n1 + n2) * M - n2 * d}$이므로 $x=${x}$, $y=${y}$이다.`,
    `따라서 ${ask}반의 평균은 $${ans}$점이다.`,
  ];
  return finish(
    `rate|mean|${n1}|${n2}|${M}|${d}|${ask}`,
    `mean|${n1}|${n2}|${M}|${d}`,
    "mean",
    ans,
    named,
    core,
    content,
    sol,
  );
}

const RATE_ROWS: readonly (RatioRow | MeanRow)[] = [
  { form: "ratio", app: [3, 2], pass: [5, 3], fail: [1, 1], P: 160 },
  { form: "ratio", app: [4, 3], pass: [3, 2], fail: [1, 2], P: 100 },
  { form: "ratio", app: [5, 4], pass: [2, 1], fail: [1, 2], P: 90 },
  { form: "mean", n1: 20, n2: 30, M: 72, d: 5, ask: "A" },
  { form: "mean", n1: 24, n2: 16, M: 80, d: 10, ask: "B" },
  { form: "mean", n1: 15, n2: 25, M: 64, d: 8, ask: "A" },
];
export const RATE_CATALOG = fixedCatalog(RATE_ROWS, rateFrom);

// ───────────────────────── M2-123 부피가 같은 두 입체의 높이 ─────────────────────────

/** 단항식 c · a^i · b^j */
type Mo = readonly [number, number, number];
const moTex = ([c, i, j]: Mo) =>
  lin([
    [
      c,
      `${i === 0 ? "" : i === 1 ? "a" : `a^{${i}}`}${j === 0 ? "" : j === 1 ? "b" : `b^{${j}}`}`,
    ],
  ]);
const moMul = (...ms: Mo[]): Mo =>
  ms.reduce<Mo>((s, m) => [s[0] * m[0], s[1] + m[1], s[2] + m[2]], [1, 0, 0]);
const moDiv = (m: Mo, n: Mo): Mo => {
  if (m[0] % n[0] || m[1] < n[1] || m[2] < n[2])
    throw new Error("단항식으로 나누어떨어지지 않는다");
  return [m[0] / n[0], m[1] - n[1], m[2] - n[2]];
};
const moVal = ([c, i, j]: Mo) => c * AB[0] ** i * AB[1] ** j;
const moP = (m: Mo) => (m[0] < 0 ? `(${moTex(m)})` : moTex(m));
/** 제곱 — 문자 하나(계수 1 · 차수 1)면 괄호 없이 */
const sq = (m: Mo) =>
  m[0] === 1 && m[1] + m[2] === 1 ? `${moTex(m)}^{2}` : `(${moTex(m)})^{2}`;
/** 단항식의 1/3 — 나누어떨어지면 단항식, 아니면 분수 */
const third = (m: Mo) =>
  m[0] % 3 === 0 ? moTex([m[0] / 3, m[1], m[2]]) : `\\dfrac{${moTex(m)}}{3}`;

/** π 를 수 바로 뒤에 — 계수(정수 또는 3분의 몇) · π · 문자 */
const piMo = (c: number, i: number, j: number) =>
  `${c === 1 ? "" : fracTex(c)}\\pi ${i === 0 && j === 0 ? "" : moTex([1, i, j])}`.trimEnd();
const piOf = (m: Mo, k = 1) => piMo(m[0] * k, m[1], m[2]);
const same = (m: Mo, n: Mo) => m[0] === n[0] && m[1] === n[1] && m[2] === n[2];

type ConeRow = { form: "cone"; R: Mo; H: Mo; r: Mo };
type PyrRow = {
  form: "pyr";
  box: readonly [Mo, Mo, Mo];
  base: readonly [Mo, Mo];
};

function volFrom(row: ConeRow | PyrRow): Built {
  if (row.form === "cone") {
    const { R, H, r } = row;
    if (same(R, r)) throw new Error("두 입체에 같은 길이가 있어 지워진다");
    const V = moMul(R, R, H);
    const h = moDiv(moMul([3, 0, 0], V), moMul(r, r));
    const core = "뿔의 부피에서 $\\dfrac{1}{3}$을 빠뜨림";
    const named: Named[] = [
      { name: core, v: moVal(V) / moVal(moMul(r, r)) },
      {
        name: "반지름의 길이를 제곱하지 않음",
        v: (3 * moVal(R) * moVal(H)) / moVal(r),
      },
    ];
    const content = `밑면의 반지름의 길이가 $${moTex(R)}$, 높이가 $${moTex(H)}$인 원기둥과 밑면의 반지름의 길이가 $${moTex(r)}$인 원뿔의 부피가 같을 때, 원뿔의 높이를 구하시오.`;
    const r2 = moMul(r, r);
    const sol = [
      `원기둥의 부피는 $\\pi\\times ${sq(R)}\\times ${moTex(H)}=${piOf(V)}$이다.`,
      `원뿔의 높이를 $h$라 하면 원뿔의 부피는 $\\dfrac{1}{3}\\times \\pi\\times ${sq(r)}\\times h=${piOf(r2, 1 / 3)}h$이다.`,
      `두 부피가 같으므로 $${piOf(r2, 1 / 3)}h=${piOf(V)}$에서 ${
        r2[0] % 3 === 0
          ? `$h=${moTex(V)}\\div ${moP([r2[0] / 3, r2[1], r2[2]])}=${moTex(h)}$이다.`
          : `양변에 $3$을 곱하면 $${piOf(r2)}h=${piOf(V, 3)}$이므로 $h=${moTex(moMul([3, 0, 0], V))}\\div ${moP(r2)}=${moTex(h)}$이다.`
      }`,
    ];
    return finish(
      `vol|cone|${R}|${H}|${r}`,
      `cone|${R}|${H}|${r}`,
      "cone",
      moVal(h),
      named,
      core,
      content,
      sol,
      `$${moTex(h)}$`,
    );
  }
  const [l, w, ht] = row.box;
  const [bl, bw] = row.base;
  if ([l, w, ht].some((m) => same(m, bl) || same(m, bw)))
    throw new Error("두 입체에 같은 길이가 있어 지워진다");
  const V = moMul(l, w, ht);
  const S = moMul(bl, bw);
  const h = moDiv(moMul([3, 0, 0], V), S);
  const core = "뿔의 부피에서 $\\dfrac{1}{3}$을 빠뜨림";
  const named: Named[] = [
    { name: core, v: moVal(V) / moVal(S) },
    {
      name: "뿔의 부피를 밑넓이와 높이의 곱의 $\\dfrac{1}{2}$로 봄",
      v: (2 * moVal(V)) / moVal(S),
    },
  ];
  const content = `가로의 길이, 세로의 길이, 높이가 각각 $${moTex(l)}$, $${moTex(w)}$, $${moTex(ht)}$인 직육면체와 가로의 길이가 $${moTex(bl)}$, 세로의 길이가 $${moTex(bw)}$인 직사각형을 밑면으로 하는 사각뿔의 부피가 같을 때, 사각뿔의 높이를 구하시오.`;
  const sol = [
    `직육면체의 부피는 $${moTex(l)}\\times ${moTex(w)}\\times ${moTex(ht)}=${moTex(V)}$이다.`,
    `사각뿔의 높이를 $h$라 하면 밑넓이가 $${moTex(bl)}\\times ${moTex(bw)}=${moTex(S)}$이므로 부피는 $\\dfrac{1}{3}\\times ${moTex(S)}\\times h$이다.`,
    `두 부피가 같으므로 $h=${moTex(V)}\\times 3\\div ${moP(S)}=${moTex(h)}$이다.`,
  ];
  return finish(
    `vol|pyr|${row.box.join(";")}|${row.base.join(";")}`,
    `pyr|${row.box.join(";")}|${row.base.join(";")}`,
    "pyr",
    moVal(h),
    named,
    core,
    content,
    sol,
    `$${moTex(h)}$`,
  );
}

const VOL_ROWS: readonly (ConeRow | PyrRow)[] = [
  { form: "cone", R: [2, 1, 0], H: [3, 0, 1], r: [3, 1, 0] },
  { form: "cone", R: [1, 1, 1], H: [4, 0, 1], r: [2, 1, 0] },
  { form: "cone", R: [3, 2, 0], H: [2, 0, 1], r: [1, 1, 0] },
  {
    form: "pyr",
    box: [
      [1, 1, 0],
      [2, 0, 1],
      [3, 1, 1],
    ],
    base: [
      [3, 1, 0],
      [1, 0, 1],
    ],
  },
  {
    form: "pyr",
    box: [
      [2, 2, 0],
      [3, 0, 1],
      [4, 1, 0],
    ],
    base: [
      [3, 1, 0],
      [2, 0, 1],
    ],
  },
  {
    form: "pyr",
    box: [
      [3, 1, 1],
      [2, 1, 0],
      [1, 0, 2],
    ],
    base: [
      [1, 1, 0],
      [3, 0, 1],
    ],
  },
];
export const VOL_CATALOG = fixedCatalog(VOL_ROWS, volFrom);

// ───────────────────────── M2-125 농도 · 함량의 부등식 ─────────────────────────

type SaltRow = { form: "salt"; p: number; W: number; r: number; q: number };
type FoodRow = { form: "food"; a: number; b: number; T: number; P: number };

function saltFrom(row: SaltRow | FoodRow): Built {
  if (row.form === "salt") {
    const { p, W, r, q } = row;
    const S = (p * W) / 100;
    if (!isInt(S) || q >= p)
      throw new Error("소금의 양은 자연수 · 농도는 낮아진다");
    // 물은 이어서 들어가므로 경계 그 자체가 답이다 — 자연수로 떨어지지 않으면 막는다(MID14a)
    const L = (100 * S - q * W) / (q * r);
    if (!isInt(L) || L <= 0) throw new Error("경계는 자연수 분");
    const ans = L;
    const core = "처음 소금물을 더하지 않고 넣은 물만 소금물로 봄";
    const named: Named[] = [
      { name: core, v: (100 * S) / (q * r) },
      {
        name: "소금의 양을 구할 때 $100$으로 나누지 않음",
        v: (100 * p * W - q * W) / (q * r),
      },
      { name: "넣은 물의 양을 답함", v: ans * r },
    ];
    const content = `농도가 $${p}\\,\\%$인 소금물 $${W}$ g이 있다. 여기에 물을 $1$분에 $${r}$ g씩 넣을 때, 소금물의 농도가 $${q}\\,\\%$ 이하가 되는 것은 물을 넣기 시작한 지 적어도 몇 분 후부터인지 구하시오.`;
    const sol = [
      `소금의 양은 $\\dfrac{${p}}{100}\\times ${W}=${S}$(g)이다.`,
      `$x$분 후 소금물의 양은 $(${W}+${r}x)$ g이고 농도가 $${q}\\,\\%$ 이하이려면 소금 $${S}$ g이 소금물의 $\\dfrac{${q}}{100}$ 이하이어야 하므로 $${S}\\le \\dfrac{${q}}{100}\\times (${W}+${r}x)$이다.`,
      `양변에 $100$을 곱하면 $${100 * S}\\le ${q * W}+${q * r}x$, $${q * r}x\\ge ${100 * S - q * W}$이므로 $x\\ge ${L}$이다.`,
      `따라서 적어도 $${ans}$분 후부터이다.`,
    ];
    return finish(
      `salt|salt|${p}|${W}|${r}|${q}`,
      `salt|${p}|${W}|${r}|${q}`,
      "salt",
      ans,
      named,
      core,
      content,
      sol,
    );
  }
  const { a, b, T, P } = row;
  if (a <= b) throw new Error("A 의 함량이 더 많다");
  const L = (100 * P - b * T) / (a - b);
  if (!isInt(L) || L <= 0 || L >= T)
    throw new Error("A 의 양은 0 과 T 사이의 자연수");
  const core = "$100$ g에 들어 있는 양을 $1$ g에 들어 있는 양으로 봄";
  const named: Named[] = [
    { name: core, v: (P - b * T) / (a - b) },
    {
      name: "식품 B의 양을 처음부터 $" + T + "$ g으로 둠",
      v: (100 * P - b * T) / a,
    },
    { name: "식품 B의 양을 답함", v: T - L },
  ];
  const content = `두 식품 A, B의 $100$ g에 들어 있는 단백질의 양은 각각 $${a}$ g, $${b}$ g이다. 두 식품을 합하여 $${T}$ g을 먹어서 단백질을 $${P}$ g 이상 얻으려고 할 때, 식품 A는 적어도 몇 g을 먹어야 하는지 구하시오.`;
  const sol = [
    `식품 A를 $x$ g 먹는다고 하면 식품 B는 $(${T}-x)$ g을 먹는다.`,
    `얻는 단백질은 $\\dfrac{${a}}{100}x+\\dfrac{${b}}{100}(${T}-x)$ g이므로 $\\dfrac{${a}}{100}x+\\dfrac{${b}}{100}(${T}-x)\\ge ${P}$이다.`,
    `양변에 $100$을 곱하면 $${a}x+${b}(${T}-x)\\ge ${100 * P}$, $${a - b}x\\ge ${100 * P - b * T}$이므로 $x\\ge ${L}$이다.`,
    `따라서 식품 A는 적어도 $${L}$ g을 먹어야 한다.`,
  ];
  return finish(
    `salt|food|${a}|${b}|${T}|${P}`,
    `food|${a}|${b}|${T}|${P}`,
    "food",
    L,
    named,
    core,
    content,
    sol,
  );
}

const SALT_ROWS: readonly (SaltRow | FoodRow)[] = [
  { form: "salt", p: 12, W: 300, r: 30, q: 8 },
  { form: "salt", p: 15, W: 200, r: 50, q: 6 },
  { form: "salt", p: 10, W: 400, r: 40, q: 5 },
  { form: "food", a: 20, b: 8, T: 500, P: 64 },
  { form: "food", a: 24, b: 9, T: 400, P: 69 },
  { form: "food", a: 30, b: 10, T: 300, P: 54 },
];
export const SALT_CATALOG = fixedCatalog(SALT_ROWS, saltFrom);

// ───────────────────────── M2-127 일치 · 평행 ─────────────────────────

/** same: ax + p y = s, q x + b y = u 가 일치 · none: ax + p y = s, q x + r y = b 가 해가 없음 */
type SameRow = {
  form: "same";
  p: number;
  s: number;
  q: number;
  u: number;
  ask: "sum" | "diff";
};
type NoneRow = { form: "none"; p: number; s: number; q: number; r: number };

function lineFrom(row: SameRow | NoneRow): Built {
  if (row.form === "same") {
    const { p, s, q, u, ask } = row;
    const m = s / u;
    const a = q * m;
    const b = p / m;
    if (!isInt(a) || !isInt(b) || a === 0 || b === 0)
      throw new Error("상수는 0 이 아닌 정수");
    // 곱은 두 부호를 함께 뒤집어도 같아 핵심 실수가 갈리지 않는다 — 합과 차만 묻는다
    const val = (x: number, y: number) => (ask === "sum" ? x + y : x - y);
    const ans = val(a, b);
    const core = "계수의 비를 맞출 때 상수항의 부호를 무시함";
    const named: Named[] = [
      { name: core, v: val(-a, -b) },
      { name: "$y$의 계수의 비를 거꾸로 맞춤", v: val(a, p * m) },
    ];
    const e1 = lin([
      [1, "ax"],
      [p, "y"],
    ]);
    const e2 = lin([
      [q, "x"],
      [1, "by"],
    ]);
    const content = `두 일차방정식 $${e1}=${s}$, $${e2}=${u}$의 그래프가 서로 다른 두 점에서 만날 때, 상수 $a$, $b$에 대하여 ${ask === "sum" ? "$a+b$" : "$a-b$"}의 값을 구하시오.`;
    const sol = [
      `서로 다른 두 직선은 많아야 한 점에서 만나므로, 두 그래프가 서로 다른 두 점에서 만나면 두 그래프는 일치한다.`,
      `따라서 $\\dfrac{a}{${q}}=\\dfrac{${p}}{b}=\\dfrac{${s}}{${u}}$이고 $\\dfrac{${s}}{${u}}=${fracTex(m)}$이다.`,
      `$a=${q}\\times ${par(m)}=${a}$, $b=${p}\\div ${par(m)}=${b}$이다.`,
      ask === "sum"
        ? `따라서 $a+b=${a}${b < 0 ? "" : "+"}${b}=${ans}$이다.`
        : `따라서 $a-b=${a}-${par(b)}=${ans}$이다.`,
    ];
    return finish(
      `line|same|${p}|${s}|${q}|${u}|${ask}`,
      `same|${p}|${s}|${q}|${u}`,
      "same",
      ans,
      named,
      core,
      content,
      sol,
    );
  }
  const { p, s, q, r } = row;
  const a = (q * p) / r;
  const bx = (s * r) / p;
  if (!isInt(a) || !isInt(bx) || a === 0)
    throw new Error("상수는 0 이 아닌 정수");
  const ans = a + bx;
  const core = "계수의 비를 맞출 때 부호를 무시함";
  const named: Named[] = [
    { name: core, v: -ans },
    { name: "$p$의 값만 답함", v: a },
  ];
  const e1 = lin([
    [1, "ax"],
    [p, "y"],
  ]);
  const e2 = lin([
    [q, "x"],
    [r, "y"],
  ]);
  const content = `연립방정식 $${e1}=${s}$, $${e2}=b$의 해가 없을 때, 상수 $a$의 값을 $p$, 상수 $b$가 될 수 없는 수를 $q$라 하자. $p+q$의 값을 구하시오.`;
  const sol = [
    `해가 없으려면 두 그래프가 평행해야 하므로 $\\dfrac{a}{${q}}=\\dfrac{${p}}{${r}}\\ne\\dfrac{${s}}{b}$이다.`,
    `$\\dfrac{a}{${q}}=\\dfrac{${p}}{${r}}$에서 $a=${a}$이다.`,
    `$\\dfrac{${p}}{${r}}=\\dfrac{${s}}{b}$이면 $b=${bx}$이고 이때 두 그래프가 일치해 해가 무수히 많으므로 $b$는 $${bx}$${jo(bx, "이", "가")} 될 수 없다.`,
    `따라서 $p=${a}$, $q=${bx}$이므로 $p+q=${a}${bx < 0 ? "" : "+"}${bx}=${ans}$이다.`,
  ];
  return finish(
    `line|none|${p}|${s}|${q}|${r}`,
    `none|${p}|${s}|${q}|${r}`,
    "none",
    ans,
    named,
    core,
    content,
    sol,
  );
}

const LINE_ROWS: readonly (SameRow | NoneRow)[] = [
  { form: "same", p: 4, s: 8, q: 3, u: -4, ask: "sum" },
  { form: "same", p: -6, s: 9, q: 2, u: 3, ask: "sum" },
  { form: "same", p: 3, s: -12, q: -2, u: 4, ask: "diff" },
  { form: "none", p: -2, s: 3, q: 6, r: 4 },
  { form: "none", p: 3, s: -2, q: -4, r: 6 },
  { form: "none", p: -6, s: 9, q: 4, r: 2 },
];
export const LINE_CATALOG = fixedCatalog(LINE_ROWS, lineFrom);

// ───────────────────────── M2-129 함숫값의 차로 기울기 ─────────────────────────

type DiffRow = {
  form: "diff";
  d: number;
  dy: number;
  x0: number;
  y0: number;
  xq: number;
};
type AbRow = { form: "ab"; d: number; dy: number; x0: number; y0: number };
const kPlus = (d: number) => `k+${d}`;

function slopeFrom(row: DiffRow | AbRow): Built {
  const { d, dy, x0, y0 } = row;
  const s = dy / d;
  if (!isInt(s) || s === 0) throw new Error("기울기는 0 이 아닌 정수");
  const head = `일차함수 $f(x)=ax+b$에서 $f(${kPlus(d)})-f(k)=${dy}$이고 $f(${x0})=${y0}$일 때,`;
  const s1 = `$f(${kPlus(d)})-f(k)=a(${kPlus(d)})+b-(ak+b)=${d}a$이므로 $${d}a=${dy}$, $a=${s}$이다.`;
  if (row.form === "diff") {
    const { xq } = row;
    // 묻는 자리가 «아는 자리 + 차»면 차를 그대로 더해도 맞는다 — 막는다(MID14a)
    if (xq === x0 + d || xq === x0 - d)
      throw new Error("묻는 자리가 아는 자리에서 차만큼 떨어져 있다");
    const ans = y0 + s * (xq - x0);
    const core = "함숫값의 차를 그대로 기울기로 봄";
    const named: Named[] = [
      { name: core, v: y0 + dy * (xq - x0) },
      {
        name: "기울기를 $x$의 값의 차를 함숫값의 차로 나눈 것으로 봄",
        v: y0 + (d / dy) * (xq - x0),
      },
    ];
    const b = y0 - s * x0;
    const content = `${head} $f(${xq})$의 값을 구하시오. (단, $a$, $b$, $k$는 상수이다.)`;
    const sol = [
      s1,
      `$f(${x0})=${y0}$에서 $${s}\\times ${par(x0)}+b=${y0}$이므로 $b=${b}$이다.`,
      `따라서 $f(${xq})=${s}\\times ${par(xq)}${b < 0 ? "" : "+"}${b}=${ans}$이다.`,
    ];
    return finish(
      `slope|diff|${d}|${dy}|${x0}|${y0}|${xq}`,
      `diff|${d}|${dy}|${x0}|${y0}`,
      "diff",
      ans,
      named,
      core,
      content,
      sol,
    );
  }
  const b = y0 - s * x0;
  const ans = s + b;
  const core = "함숫값의 차를 그대로 기울기로 봄";
  const named: Named[] = [
    { name: core, v: dy + (y0 - dy * x0) },
    { name: "$a$의 값만 답함", v: s },
  ];
  const content = `${head} $a+b$의 값을 구하시오. (단, $a$, $b$, $k$는 상수이다.)`;
  const sol = [
    s1,
    `$f(${x0})=${y0}$에서 $${s}\\times ${par(x0)}+b=${y0}$이므로 $b=${b}$이다.`,
    `따라서 $a+b=${s}${b < 0 ? "" : "+"}${b}=${ans}$이다.`,
  ];
  return finish(
    `slope|ab|${d}|${dy}|${x0}|${y0}`,
    `ab|${d}|${dy}|${x0}|${y0}`,
    "ab",
    ans,
    named,
    core,
    content,
    sol,
  );
}

const SLOPE_ROWS: readonly (DiffRow | AbRow)[] = [
  { form: "diff", d: 3, dy: 6, x0: 2, y0: 1, xq: 6 },
  { form: "diff", d: 2, dy: -8, x0: 1, y0: 3, xq: 4 },
  { form: "diff", d: 4, dy: 12, x0: -2, y0: 5, xq: 3 },
  { form: "ab", d: 2, dy: 6, x0: 2, y0: 4 },
  { form: "ab", d: 3, dy: -6, x0: 3, y0: -1 },
  { form: "ab", d: 5, dy: 10, x0: -2, y0: 1 },
];
export const SLOPE_CATALOG = fixedCatalog(SLOPE_ROWS, slopeFrom);

// ───────────────────────── M2-130 팔 수 없는 것을 뺀 판매 가격 ─────────────────────────

type SellRow = {
  form: "count" | "rate";
  N: number;
  c: number;
  lost: number;
  r: number;
};

function sellFrom(row: SellRow): Built {
  const { N, c, lost, r } = row;
  const k = row.form === "count" ? lost : (N * lost) / 100;
  if (!isInt(k) || k <= 0 || k >= N)
    throw new Error("팔 수 없는 개수는 자연수");
  const need = (N * c * (100 + r)) / 100;
  const L = need / (N - k);
  if (isInt(L / 10))
    throw new Error("경계가 10 원 단위면 버림 실수가 갈리지 않는다");
  const ans = ceil10(L);
  // 반올림해도 · 이익의 비율을 판매 금액에 붙여도 맞으면 막는다(MID14a)
  if (Math.round(L / 10) * 10 === ans)
    throw new Error("10원 단위로 반올림해도 맞는다");
  if (ceil10((N * c) / ((N - k) * (1 - r / 100))) === ans)
    throw new Error("이익의 비율을 판매 금액에 붙여도 맞는다");
  const core = "팔 수 없는 것을 빼지 않음";
  const named: Named[] = [
    { name: core, v: ceil10(need / N) },
    { name: "이익을 빼고 구입 금액만 넘김", v: ceil10((N * c) / (N - k)) },
    { name: "10원 단위로 올리지 않고 버림", v: floor10(L) },
  ];
  const [thing, eun, unit, broke] =
    row.form === "count"
      ? ["컵", "은", "개", `그중 $${lost}$개가 깨져서`]
      : ["사과", "는", "개", `그중 $${lost}\\,\\%$가 상해서`];
  const content = `어느 가게에서 ${thing} $${N}$${unit}를 한 ${unit}에 $${c}$원씩 사 왔는데, ${broke} 팔 수 없게 되었다. 나머지를 모두 같은 가격에 팔아 전체 구입 금액의 $${r}\\,\\%$ 이상의 이익을 얻으려고 할 때, 한 ${unit}의 판매 가격은 적어도 몇 원으로 정해야 하는지 구하시오. (단, 판매 가격은 $10$원 단위로 정한다.)`;
  const sol = [
    ...(row.form === "rate"
      ? [
          `팔 수 없는 ${thing}${eun} $${N}\\times \\dfrac{${lost}}{100}=${k}$(${unit})이다.`,
        ]
      : []),
    `팔 수 있는 ${thing}${eun} $${N}-${k}=${N - k}$(${unit})이다.`,
    `전체 구입 금액은 $${N}\\times ${c}=${N * c}$(원)이므로 판매 금액이 $${N * c}\\times \\dfrac{${100 + r}}{100}=${need}$(원) 이상이어야 한다.`,
    `한 ${unit}의 판매 가격을 $x$원이라 하면 $${N - k}x\\ge ${need}$이므로 $x\\ge ${isInt(L) ? L : `${fracTex(L)}=${(Math.floor(L * 10) / 10).toFixed(1)}\\cdots`}$이다.`,
    `따라서 $10$원 단위로 정하면 적어도 $${ans}$원으로 정해야 한다.`,
  ];
  return finish(
    `sell|${row.form}|${N}|${c}|${lost}|${r}`,
    `sell|${N}|${c}|${lost}|${r}`,
    row.form,
    ans,
    named,
    core,
    content,
    sol,
  );
}

const SELL_ROWS: readonly SellRow[] = [
  { form: "count", N: 200, c: 500, lost: 25, r: 25 },
  { form: "count", N: 150, c: 800, lost: 25, r: 15 },
  { form: "count", N: 120, c: 1000, lost: 18, r: 10 },
  { form: "rate", N: 400, c: 300, lost: 5, r: 30 },
  { form: "rate", N: 250, c: 600, lost: 8, r: 20 },
  { form: "rate", N: 300, c: 400, lost: 10, r: 20 },
];
export const SELL_CATALOG = fixedCatalog(SELL_ROWS, sellFrom);

/** 시험용 */
export const MID_T_TEST = {
  avgFrom,
  ineqFrom,
  rateFrom,
  volFrom,
  saltFrom,
  lineFrom,
  slopeFrom,
  sellFrom,
  near,
};

export const GAP2_MID_T: TypeEntry[] = [
  midGapEntry(
    "중2",
    "다항식의 곱셈과 나눗셈",
    "M2-114",
    "문자로 쓴 입장료의 한 사람당 평균",
    AVG_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차부등식의 풀이",
    "M2-116",
    "소수 계수 부등식의 끝 정수 · 해가 주어진 부등식의 미정계수",
    INEQ_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "연립방정식의 활용(농도, 비율, 합금)",
    "M2-119",
    "지원 · 합격 · 불합격의 남녀 비 · 두 반 평균",
    RATE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "단항식의 곱셈과 나눗셈",
    "M2-123",
    "부피가 같은 두 입체의 높이",
    VOL_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차부등식의 활용(농도)",
    "M2-125",
    "물을 붓는 소금물 · 두 식품의 단백질",
    SALT_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차함수의 그래프와 연립방정식의 해",
    "M2-127",
    "일치하는 두 직선 · 해가 없는 연립방정식의 상수",
    LINE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차함수의 식 구하기",
    "M2-129",
    "문자로 쓴 함숫값의 차로 구하는 기울기",
    SLOPE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차부등식의 활용(수, 평균, 정가)",
    "M2-130",
    "팔 수 없는 것을 뺀 판매 가격",
    SELL_CATALOG.pick,
  ),
];
