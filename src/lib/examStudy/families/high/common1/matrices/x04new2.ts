/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판 x2의 새 유형 둘째 묶음(2026-12-25 이어받은 작업자).
 *
 * `x04new.ts`와 같은 기준이다. 유형마다 «결정적인 판단»이 하나씩 다르고, 한 유형은 열 문항까지다.
 * 역행렬 · 행렬식 · 케일리-해밀턴의 이름과 공식 · 일차변환은 쓰지 않는다. 검산(check)은 발문의 글만 읽고 다른 길로 구한다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM } from "./check";
import { row, wrongs } from "./kit";
import { PRODUCT } from "./names";
import { draw, nonzero, span } from "./xkit";

/* ── 기본 · 서술형: (AB)²=A²B²으로 계산한 잘못을 찾아 고치기 ───────────────────── */

type M2 = readonly [readonly [number, number], readonly [number, number]];
const mul = (x: M2, y: M2): M2 => [
  [x[0][0] * y[0][0] + x[0][1] * y[1][0], x[0][0] * y[0][1] + x[0][1] * y[1][1]],
  [x[1][0] * y[0][0] + x[1][1] * y[1][0], x[1][0] * y[0][1] + x[1][1] * y[1][1]],
];
const tr = (x: M2): M2 => [
  [x[0][0], x[1][0]],
  [x[0][1], x[1][1]],
];
const flat = (x: M2) => [x[0][0], x[0][1], x[1][0], x[1][1]];
const tot = (x: M2) => flat(x).reduce((s, v) => s + v, 0);
const mT = (x: M2) => `\\begin{pmatrix}${x[0][0]}&${x[0][1]}\\\\${x[1][0]}&${x[1][1]}\\end{pmatrix}`;
const w = (k: number) => (k < 0 ? `(${k})` : `${k}`);
const ent = (x: M2, y: M2, i: number, j: number) => `${w(x[i][0])}\\times ${w(y[0][j])}+${w(x[i][1])}\\times ${w(y[1][j])}`;
const NAME = ["(1, 1)", "(1, 2)", "(2, 1)", "(2, 2)"];
function psItem(A: M2, B: M2) {
  const P = mul(A, B);
  const Q = mul(B, A);
  const S = mul(P, P);
  const W = mul(mul(A, A), mul(B, B));
  const s = tot(S);
  const entries = [0, 1].flatMap((i) => [0, 1].map((j) => `$${NAME[i * 2 + j]}$ 성분은 $${ent(P, P, i, j)}=${S[i][j]}$`));
  const sumT = flat(S)
    .map((v, i) => (i && v < 0 ? `(${v})` : `${v}`))
    .join("+");
  const steps = [
    `$(AB)^2=(AB)(AB)=ABAB$이고 $A^2B^2=AABB$이다.`,
    row(
      `$AB=${mT(P)}$, $BA=${mT(Q)}$에서 $AB$의 $(1, 2)$ 성분은 $${P[0][1]}$, $BA$의 $(1, 2)$ 성분은 $${Q[0][1]}$로 $AB\\neq BA$이다. 가운데의 $BA$를 $AB$로 바꿀 수 없으므로 $(AB)^2=A^2B^2$으로 놓은 것이 잘못이다.`,
      `$(AB)^2=A^2B^2$이 잘못임은 썼으나 $AB\\neq BA$를 보이지 못했다.`,
      [`$AB$와 $BA$의 다른 성분을 견주어 $AB\\neq BA$를 보여도 같다.`, "AB≠BA"],
      [`행렬의 곱셈에서도 $(AB)^2=A^2B^2$이 늘 성립한다고 보았다.`, "같음"],
      "AB≠BA",
    ),
    row(
      `$(AB)^2$은 $AB$를 두 번 곱하므로 ${entries.join(", ")}이고 $(AB)^2=${mT(S)}$이다.`,
      `$(AB)^2$의 네 성분 가운데 일부만 바르게 구했다.`,
      [`$A(BA)B$의 차례로 곱해도 결합법칙에 의하여 같은 행렬이 나온다.`, flat(S).join(";")],
      [`$A^2B^2$으로 계산하여 $${mT(W)}$로 두었다.`, flat(W).join(";")],
      flat(S).join(";"),
    ),
    row(
      `$(AB)^2$의 모든 성분의 합은 $${sumT}=${s}$이다.`,
      `네 성분을 더하는 계산을 마치지 못했다.`,
      [`$(AB)^2$의 각 행의 합을 먼저 구해 더해도 $${S[0][0] + S[0][1]}${S[1][0] + S[1][1] < 0 ? "" : "+"}${S[1][0] + S[1][1]}=${s}$이다.`, `${s}`],
      [`학생의 행렬의 성분을 더하여 $${tot(W)}$로 구했다.`, `${tot(W)}`],
      `${s}`,
    ),
    `따라서 $(AB)^2$의 모든 성분의 합은 $${s}$이다.`,
  ];
  return {
    branch: P[0][1] > Q[0][1] ? "AB의 (1, 2) 성분이 더 큼" : "BA의 (1, 2) 성분이 더 큼",
    slots: [mT(A), mT(B), mT(W)],
    answer: `$${s}$`,
    steps,
  };
}
const productSquareFix = spec({
  key: "product-square-fix",
  format: "서술형",
  difficulty: "기본",
  title: "(AB)²을 A²B²으로 계산한 잘못을 찾아 고치기",
  ability: "understanding",
  plan: "(AB)²=ABAB와 A²B²=AABB를 견주어 가운데 BA와 AB가 같아야 함을 보고, AB와 BA를 구해 다름을 보인 뒤 (AB)²을 바르게 구한다.",
  why: "행렬의 곱셈은 교환법칙이 성립하지 않아 (AB)²=A²B²이 늘 성립하지는 않음을 AB와 BA로 보여야 하고, (AB)²을 AB를 두 번 곱해 구해야 한다.",
  concepts: [1],
  pre: [PRODUCT],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 어떤 학생이 $(AB)^2=A^2B^2$으로 놓고 $(AB)^2=@$로 계산하였다. 이 계산에서 잘못된 점을 쓰고, $(AB)^2$의 모든 성분의 합을 바르게 구하는 과정을 서술하시오.`,
  idle: { slots: [2], why: "셋째 자리는 학생이 잘못 구한 행렬이라 답은 두 행렬 A, B만으로 정해진다." },
  args: [],
  more: {
    domain: "A, B의 성분 ±1~3(0은 쓰지 않는다), AB≠BA",
    when: "AB와 BA의 (1, 2) 성분이 다르고, A²B²의 모든 성분의 합이 정답과 다르다. A, B의 어느 성분을 1만큼 바꾸어도 답이 바뀐다.",
    branch: "AB의 (1, 2) 성분이 더 큼 / BA의 (1, 2) 성분이 더 큼",
    load: "답의 절댓값 2 이상 200 이하, AB와 (AB)²에 0인 성분 없음, 발문에 답과 같은 수가 없음",
    each: () =>
      draw("x04n2-product-square-fix", 40000, ...Array(8).fill(nonzero(3))).map(
        (a) =>
          [
            [
              [a[0], a[1]],
              [a[2], a[3]],
            ],
            [
              [a[4], a[5]],
              [a[6], a[7]],
            ],
          ] as [M2, M2],
      ),
    test: (A: M2, B: M2) => {
      const P = mul(A, B);
      const Q = mul(B, A);
      const S = mul(P, P);
      const W = mul(mul(A, A), mul(B, B));
      const s = tot(S);
      if (P[0][1] === Q[0][1]) return "(1, 2) 성분이 같음";
      if ([...flat(P), ...flat(S), ...flat(W)].includes(0)) return "0인 성분";
      if (Math.abs(s) < 2 || Math.abs(s) > 200) return "답의 크기";
      if (tot(W) === s) return "잘못해도 정답";
      if ([...flat(A), ...flat(B), ...flat(W), 2].some((v) => Math.abs(v) === Math.abs(s))) return "발문에 답";
      for (let m = 0; m < 2; m++)
        for (let i = 0; i < 4; i++)
          for (const t of [-1, 1]) {
            const X = [flat(A), flat(B)].map((v) => [...v]);
            X[m][i] += t;
            const to = (v: number[]): M2 => [
              [v[0], v[1]],
              [v[2], v[3]],
            ];
            const P2 = mul(to(X[0]), to(X[1]));
            if (tot(mul(P2, P2)) === s) return "쓰이지 않는 성분";
          }
      return false;
    },
    // A, B의 부호 · 두 행렬을 전치하여 차례를 바꾼 것(BᵀAᵀ) · 두 행과 두 열을 함께 바꾼 것은 같은 문항이다.
    same: (A: M2, B: M2) => {
      const swap = (x: M2): M2 => [
        [x[1][1], x[1][0]],
        [x[0][1], x[0][0]],
      ];
      const keys: string[] = [];
      for (const [X, Y] of [
        [A, B],
        [tr(B), tr(A)],
        [swap(A), swap(B)],
        [swap(tr(B)), swap(tr(A))],
      ] as [M2, M2][])
        for (const sx of [1, -1])
          for (const sy of [1, -1]) keys.push(JSON.stringify([flat(X).map((v) => v * sx), flat(Y).map((v) => v * sy)]));
      return [`psf:${keys.sort()[0]}`];
    },
    count: 10,
  },
  make: (A: M2, B: M2) => psItem(A, B),
  check([a, b]) {
    const [A, B] = [readM(String(a)), readM(String(b))];
    need(A.length === 2 && A[0].length === 2 && B.length === 2 && B[0].length === 2, "행렬을 읽지 못했습니다.");
    // AB와 BA를 곱의 정의대로 구하고, (AB)²은 AB를 두 번 곱한다.
    const P = mMul(A, B);
    const Q = mMul(B, A);
    const S = mMul(P, P).flat().map((t) => int(t));
    const s = S.reduce((x, y) => x + y, 0);
    return res(s, [eq("", P[0][1]), eq("", Q[0][1])], S.map((v) => eq("", v)), [eq("", s)]);
  },
});

/* ── 응용 · 객관식: 해마다 같은 비율로 모이는 두 마을 — A²=A인 행렬의 거듭제곱 ──────── */

/**
 * 해마다 P, Q에 살던 주민의 k/10이 다음 해 P에 살고 나머지는 Q에 살면 1년 뒤 = AX, A=(1/10)(k, k; 10-k, 10-k).
 * A²=A이므로 n년 뒤 = AⁿX = AX: P는 k(x+y)/10, Q는 (10-k)(x+y)/10. form 0: Q · 1: P.
 */
type FlArgs = [k: number, x: number, y: number, n: number, form: number, under: number];
const FL_TOWN = ["$\\mathrm{Q}$", "$\\mathrm{P}$"] as const;
function flVals(k: number, x: number, y: number, n: number, form: number) {
  const T = x + y;
  const [p, q] = [(k * T) / 10, ((10 - k) * T) / 10];
  const v = form ? p : q;
  const trV = (k * x + (10 - k) * y) / 10; // 행과 열을 바꾼 행렬(Aᵀ도 제곱이 자신)의 두 성분이 같다
  return {
    v,
    p,
    q,
    wrong: [
      [form ? q : p, `${form ? "$\\mathrm{P}$" : "$\\mathrm{Q}$"} 대신 ${form ? "$\\mathrm{Q}$" : "$\\mathrm{P}$"}의 주민 수를 구했다.`],
      [trV, "옮겨 가는 비율을 행과 열을 바꾸어 행렬로 나타냈다."],
      [n * v, `$A^2=A$에서 $A^{${n}}=${n}A$로 보았다.`],
      [form ? x : y, `$A^{${n}}$을 단위행렬로 보아 주민 수가 올해와 같다고 보았다.`],
      [form ? (k * x) / 10 : ((10 - k) * y) / 10, `$1$년 뒤 ${form ? "$\\mathrm{P}$" : "$\\mathrm{Q}$"}의 주민을 ${form ? "$\\mathrm{P}$" : "$\\mathrm{Q}$"}에 살던 사람 가운데 그대로 남은 사람만으로 세었다.`],
    ] as [number, string][],
  };
}
function flItem(k: number, x: number, y: number, n: number, form: number, under: number) {
  const { v, p, q, wrong } = flVals(k, x, y, n, form);
  const A = `\\dfrac{1}{10}\\begin{pmatrix}${k}&${k}\\\\${10 - k}&${10 - k}\\end{pmatrix}`;
  const steps = [
    `올해 $\\mathrm{P}$, $\\mathrm{Q}$의 주민 수를 행렬 $X=\\begin{pmatrix}${x}\\\\${y}\\end{pmatrix}$로 나타내면 $1$년 뒤의 주민 수는 $AX$이고 $A=${A}$이다.`,
    `$A^2=\\dfrac{1}{100}\\begin{pmatrix}${k}\\times ${k}+${k}\\times ${10 - k}&${k}\\times ${k}+${k}\\times ${10 - k}\\\\${10 - k}\\times ${k}+${10 - k}\\times ${10 - k}&${10 - k}\\times ${k}+${10 - k}\\times ${10 - k}\\end{pmatrix}=\\dfrac{1}{100}\\begin{pmatrix}${10 * k}&${10 * k}\\\\${10 * (10 - k)}&${10 * (10 - k)}\\end{pmatrix}=A$이다.`,
    `$A^2=A$이므로 $A^3=A^2A=A^2=A$이고, 같은 방법으로 $A^{${n}}=A$이다. 따라서 $${n}$년 뒤의 주민 수는 $A^{${n}}X=AX=\\begin{pmatrix}${p}\\\\${q}\\end{pmatrix}$, 즉 $\\mathrm{P}$는 $${p}$명, $\\mathrm{Q}$는 $${q}$명이다.`,
    `따라서 $${n}$년 뒤 ${FL_TOWN[form]}의 주민 수는 $${v}$이다.`,
  ];
  return {
    branch: form ? "P의 주민 수" : "Q의 주민 수",
    form,
    slots: [`${k * 10}`, `${k * 10}`, `${x}`, `${y}`, `${n}`],
    answer: `$${v}$`,
    steps,
    wrong: wrongs(v, wrong, under),
  };
}
const FL_PROMPT = FL_TOWN.map(
  (t) =>
    `두 마을 $\\mathrm{P}$, $\\mathrm{Q}$에서 해마다 $\\mathrm{P}$에 살던 주민의 $@$%와 $\\mathrm{Q}$에 살던 주민의 $@$%가 다음 해에 $\\mathrm{P}$에 살고, 나머지 주민은 모두 다음 해에 $\\mathrm{Q}$에 산다. 올해 $\\mathrm{P}$, $\\mathrm{Q}$의 주민이 각각 $@$명, $@$명이고 두 마을 밖으로 나가거나 들어오는 사람이 없을 때, 올해부터 $@$년 뒤 ${t}의 주민 수는?`,
);
const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : a);
const idempotentTowns = spec({
  key: "idempotent-two-towns",
  format: "객관식",
  difficulty: "응용",
  title: "해마다 같은 비율로 모이는 두 마을의 몇 해 뒤 주민 수",
  ability: "problem_solving",
  plan: "1년 뒤의 주민 수를 AX로 나타내고 A²=A임을 계산해, 몇 해 뒤라도 Aⁿ=A이므로 1년 뒤의 주민 수와 같음을 쓴다.",
  why: "옮겨 가는 비율을 행렬로 세운 뒤, 두 열이 같아 A²=A가 되는 것을 보고 거듭제곱을 줄여야 한다.",
  concepts: [1],
  pre: [PRODUCT],
  prompt: FL_PROMPT,
  idle: { slots: [4], why: "A²=A라 몇 해 뒤인지와 상관없이 주민 수가 1년 뒤와 같다. 이것을 알아보는 것이 이 유형의 판단이다." },
  args: [],
  more: {
    domain: "P로 가는 비율 10~90 %(50 % 제외, 10 %씩), 주민 100~900명(100명씩), 몇 해 뒤 5~20, 묻는 마을 둘, 정답 자리 0~4",
    when: "다른 마을 · 행과 열을 바꾼 행렬 · Aⁿ=nA · Aⁿ=E · 남은 사람만 센 값이 모두 정답과 다르고, 다섯 가운데 서로 다른 넷이 정답 자리를 채운다.",
    branch: "Q의 주민 수 / P의 주민 수",
    load: "정답 30~1700명",
    each: () =>
      draw("x04n2-idempotent-towns", 40000, [1, 2, 3, 4, 6, 7, 8, 9], span(1, 9), span(1, 9), span(5, 20), [0, 1], span(0, 4)).map(
        ([k, x, y, n, form, under]) => [k, x * 100, y * 100, n, form, under] as FlArgs,
      ),
    test: (k: number, x: number, y: number, n: number, form: number, under: number) => {
      if (x === y) return "두 마을이 같음";
      const { v, wrong } = flVals(k, x, y, n, form);
      if (wrong.some(([u]) => u === v)) return "잘못해도 정답";
      const ws = [...new Set(wrong.map(([u]) => u))].filter((u) => u !== v && Number.isInteger(u) && u > 0);
      if (ws.length < 4) return "오답이 모자람";
      const small = ws.filter((u) => u < v).length;
      if (small < under || ws.length - small < 4 - under) return "정답 자리";
      if ([k * 10, x, y, n].includes(v)) return "발문에 답";
      return false;
    },
    // 두 마을의 이름을 바꾼 것 · 주민 수를 몇 배 한 것 · 몇 해 뒤인지만 다른 것은 같은 문항이다.
    same: (k: number, x: number, y: number, _n: number, form: number) => {
      const g = gcd2(x, y);
      const a = `${k}:${x / g},${y / g}:${form}`;
      const b = `${10 - k}:${y / g},${x / g}:${1 - form}`;
      return [`flt:${[a, b].sort()[0]}`];
    },
    count: 10,
  },
  make: (k: number, x: number, y: number, n: number, form: number, under: number) => flItem(k, x, y, n, form, under),
  check([m1, m2, px, py, pn], form) {
    const [a, b, x, y, n] = [m1, m2, px, py, pn].map((t) => int(String(t)));
    need(a > 0 && a < 100 && b > 0 && b < 100 && n >= 1 && n <= 40, "비율이나 햇수를 읽지 못했습니다.");
    need(form === 0 || form === 1, "묻는 마을을 읽지 못했습니다.");
    // 해마다 (P, Q) ← ((a·P+b·Q)/100, ((100-a)·P+(100-b)·Q)/100)을 n번 곱한다(분모는 따로 센다).
    let [P, Q, den] = [BigInt(x), BigInt(y), BigInt(1)];
    for (let i = 0; i < n; i++) {
      [P, Q] = [BigInt(a) * P + BigInt(b) * Q, BigInt(100 - a) * P + BigInt(100 - b) * Q];
      den *= BigInt(100);
    }
    const pick = form ? P : Q;
    need(pick % den === BigInt(0), "주민 수가 자연수가 아닙니다.");
    const P1 = (a * x + b * y) / 100;
    return res(Number(pick / den), [eq("", P1)]);
  },
});

export const x04new2: HighSpec[] = [productSquareFix, idempotentTowns];
