/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판 x2의 새 유형 둘째 묶음(2026-12-25 이어받은 작업자).
 *
 * `x04new.ts`와 같은 기준이다. 유형마다 «결정적인 판단»이 하나씩 다르고, 한 유형은 열 문항까지다.
 * 역행렬 · 행렬식 · 케일리-해밀턴의 이름과 공식 · 일차변환은 쓰지 않는다. 검산(check)은 발문의 글만 읽고 다른 길로 구한다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM } from "./check";
import { row } from "./kit";
import { PRODUCT } from "./names";
import { draw, nonzero } from "./xkit";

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

export const x04new2: HighSpec[] = [productSquareFix];
