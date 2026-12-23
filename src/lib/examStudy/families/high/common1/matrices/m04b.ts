/**
 * HC10404 행렬의 곱셈의 성질 — 심화하 · 심화중.
 *
 * 역행렬, 행렬식, 케일리-해밀턴의 정리, 수학적 귀납법은 쓰지 않는다. 거듭제곱은 몇 번 곱해 단위행렬이나
 * 영행렬이 나오는 것을 직접 보이고 그 뒤를 묶어 센다.
 */
import {
  E,
  eq,
  identity,
  minus,
  need,
  put,
  rat,
  res,
  solve,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM, showM, type SM } from "./check";
import {
  boxed,
  entryT,
  eye,
  frT,
  isZero,
  linT,
  mat,
  mul,
  pow,
  row,
  same,
  sgn,
  sumT,
  total,
  wrap,
  wrongMats,
  wrongs,
  type M,
} from "./kit";
import { exact, num } from "./m02a";
import { co, pt, readPlace } from "./m03a";
import {
  EQUAL,
  FACTOR,
  MATRIX_POWER,
  PRODUCT,
  SQUARE_ROOT,
  SYSTEM,
} from "./names";

/** 처음으로 0이 아닌 성분 */
const nonzero = (m: M): [number, number, number] => {
  for (let i = 0; i < m.length; i++)
    for (let j = 0; j < m[i].length; j++)
      if (m[i][j] !== 0) return [i, j, m[i][j]];
  throw Error("영행렬입니다.");
};
/** 처음으로 0인 성분 */
const zeroAt = (m: M): [number, number] => {
  for (let i = 0; i < m.length; i++)
    for (let j = 0; j < m[i].length; j++) if (m[i][j] === 0) return [i, j];
  throw Error("0인 성분이 없습니다.");
};
/** 수만 든 행렬 */
const nums = (m: SM): number[][] => m.map((r) => r.map((v) => num(v)));
const zeroS = (m: SM) => nums(m).every((r) => r.every((v) => v === 0));
/** `(a-3)`, `(a+2)` */
const factorT = (r: number, letter = "a") =>
  r < 0 ? `(${letter}+${-r})` : `(${letter}-${r})`;
/** 문자 앞의 부호 붙은 계수. 1은 쓰지 않는다. */
const cE = (k: number) => `${k < 0 ? "-" : "+"}${co(Math.abs(k))}`;
/** 거듭제곱의 이름. 0제곱은 단위행렬 */
const powName = (r: number) => (r === 0 ? "E" : r === 1 ? "A" : `A^${r}`);
/** 정수 계수 이차식의 실근 */
function quadRoots(s: Sum, letter: string): number[] {
  const [c, b, a] = identity(s, letter).map((v) => num(v));
  need(a !== 0 && a !== undefined, "이차식이 아닙니다.");
  const D = b * b - 4 * a * c;
  need(D > 0, "서로 다른 두 실근이 아닙니다.");
  const r = Math.sqrt(D);
  return [(-b - r) / (2 * a), (-b + r) / (2 * a)];
}
const at2 = (s: Sum, vals: Record<string, number>) =>
  num(Object.entries(vals).reduce((t, [k, v]) => put(t, k, exact(v)), s));
/** 한 문자의 다항식(차수가 낮은 계수부터) */
type Poly = number[];
const pMul = (p: Poly, q: Poly): Poly =>
  Array.from({ length: p.length + q.length - 1 }, (_, e) =>
    p.reduce((t, u, a) => t + (q[e - a] ?? 0) * u, 0),
  );
const pAdd = (p: Poly, q: Poly): Poly =>
  Array.from(
    { length: Math.max(p.length, q.length) },
    (_, e) => (p[e] ?? 0) + (q[e] ?? 0),
  );
/** 다항식 성분의 이차정사각행렬의 곱 */
const pMatMul = (X: Poly[][], Y: Poly[][]): Poly[][] =>
  X.map((r) =>
    [0, 1].map((j) => pAdd(pMul(r[0], Y[0][j]), pMul(r[1], Y[1][j]))),
  );
/** 한 성분만 문자로 둔 행렬 */
const polyAt = (A: M, [hi, hj]: [number, number]): Poly[][] =>
  A.map((r, i) => r.map((v, j) => (i === hi && j === hj ? [0, 1] : [v])));
/** 다항식의 글. 차수가 높은 항부터 쓴다. */
const pT = (p: Poly, letter: string) => {
  const out = p
    .map((c, e) => [c, e] as const)
    .filter(([c]) => c !== 0)
    .reverse()
    .map(([c, e], k) => {
      const body =
        e === 0
          ? `${Math.abs(c)}`
          : `${Math.abs(c) === 1 ? "" : Math.abs(c)}${letter}${e > 1 ? `^${e}` : ""}`;
      return `${c < 0 ? "-" : k ? "+" : ""}${body}`;
    })
    .join("");
  return out || "0";
};
/** 끝의 0 계수를 뗀다 */
const trim = (p: Poly): Poly => {
  const q = p.slice();
  while (q.length > 1 && q[q.length - 1] === 0) q.pop();
  return q;
};
/** 정수 근 둘을 갖는 이차식의 두 근(작은 것부터). 아니면 생성을 멈춘다. */
const intRoots = (q: Poly): [number, number] => {
  need(q.length === 3, "이차식이 아닙니다.");
  const [c0, c1, c2] = q;
  const D = Math.sqrt(c1 * c1 - 4 * c2 * c0);
  const roots = [(-c1 - D) / (2 * c2), (-c1 + D) / (2 * c2)].sort(
    (u, w) => u - w,
  );
  need(
    roots.every((r) => Number.isInteger(r)) && roots[0] !== roots[1],
    "서로 다른 두 정수 근이 아닙니다.",
  );
  return roots as [number, number];
};

export const m04b: readonly HighSpec[] = [
  /* ── 심화하 ─────────────────────────────────────────────────────────── */
  spec({
    key: "zero-product-claims",
    format: "객관식",
    difficulty: "심화하",
    title: "영행렬이 아닌 두 행렬의 곱에 관한 참 거짓",
    ability: "reasoning",
    plan: "AB, BA를 직접 계산하고, A^2B는 결합법칙으로 A(AB)로 묶거나 A^2을 먼저 구해 판단한다.",
    why: "AB=O이어도 BA는 영행렬이 아닐 수 있고, A^2B는 묶는 방법에 따라 계산 없이 정해지기도 한다.",
    concepts: [1, 3, 5],
    pre: [PRODUCT],
    idle: {
      slots: [1],
      why: "BA=O이고 A^2=O인 짝에서는 B의 한 성분이 A의 0인 성분과만 곱해져, 그 성분을 바꾸어도 세 명제의 참 거짓이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $O$는 영행렬이다.)\n\n<보기>\nㄱ. $AB=O$\nㄴ. $BA=O$\nㄷ. $A^2B=O$`,
    args: [
      [
        [
          [3, 9],
          [-1, -3],
        ],
        [
          [-3, -9],
          [1, 1],
        ],
        1,
      ],
      [
        [
          [2, -1],
          [0, 0],
        ],
        [
          [0, 1],
          [0, 3],
        ],
        2,
      ],
      [
        [
          [0, 2],
          [0, -1],
        ],
        [
          [3, 1],
          [0, 0],
        ],
        3,
      ],
      [
        [
          [0, 0],
          [-2, 0],
        ],
        [
          [3, 0],
          [1, 0],
        ],
        4,
      ],
      [
        [
          [2, 1],
          [-4, -2],
        ],
        [
          [6, 3],
          [-12, -6],
        ],
        5,
      ],
    ] as [A: M, B: M, place: number][],
    make(A: M, B: M, place: number) {
      const [AB, BA, A2] = [mul(A, B), mul(B, A), mul(A, A)];
      const A2B = mul(A, AB);
      const t = [isZero(AB), isZero(BA), isZero(A2B)];
      const says = (name: string, m: M) => {
        if (isZero(m)) return `$${name}=${mat(m)}=O$이다.`;
        const [i, j, v] = nonzero(m);
        return `$${name}=${mat(m)}$에서 $${pt(i + 1, j + 1)}$ 성분이 $${v}$이므로 $${name}\\neq O$이다.`;
      };
      const zeroOnly = (k: string, name: string, m: M) => {
        const [i, j] = zeroAt(m);
        return `${k}에서 $${name}$의 $${pt(i + 1, j + 1)}$ 성분이 $0$인 것만 보고 $${name}=O$라고 판단했다.`;
      };
      // 한 보기의 오답 설명이 다른 명제의 판단에 기대면, 그 명제를 함께 잘못 판단한 묶음에서 서로 어긋난다.
      // 그래서 까닭은 그 명제 안의 계산 실수만 쓴다: 옳은 명제는 «같은 자리의 성분끼리 곱함»,
      // 옳지 않은 명제는 «0인 성분 하나만 본 것».
      const hadamard = (...ms: M[]) =>
        ms[0].map((r, i) =>
          r.map((_x, j) => ms.reduce((s, X) => s * X[i][j], 1)),
        );
      const elem: Record<string, M> = {
        AB: hadamard(A, B),
        BA: hadamard(B, A),
        "A^2B": hadamard(A, A, B),
      };
      const judge = (k: string, name: string, m: M, ok: boolean) => {
        if (ok) {
          need(
            !isZero(elem[name]),
            `${name}의 성분끼리 곱한 것이 영행렬입니다.`,
          );
          return `${k}에서 $${name}$을 같은 자리의 성분끼리 곱하여 $${mat(elem[name])}$로 구해 $${name}\\neq O$라고 판단했다.`;
        }
        need(
          m.some((r) => r.some((x) => x === 0)),
          `${name}에 0인 성분이 없어 흔한 오류를 적을 수 없습니다.`,
        );
        return zeroOnly(k, name, m);
      };
      const err1 = judge("ㄱ", "AB", AB, t[0]);
      const err2 = judge("ㄴ", "BA", BA, t[1]);
      const err3 = judge("ㄷ", "A^2B", A2B, t[2]);
      let why3: string;
      if (t[0]) why3 = "결합법칙에 의하여 $A^2B=A(AB)=AO=O$이다.";
      else if (isZero(A2)) why3 = `$A^2=${mat(A2)}=O$이므로 $A^2B=OB=O$이다.`;
      else {
        const [i, j, v] = nonzero(A2B);
        why3 = `결합법칙에 의하여 $A^2B=A(AB)=${mat(A2B)}$이고, $${pt(i + 1, j + 1)}$ 성분이 $${v}$이므로 $A^2B\\neq O$이다.`;
      }
      const claims: [string, boolean, string, string][] = [
        ["", t[0], says("AB", AB), err1],
        ["", t[1], says("BA", BA), err2],
        ["", t[2], why3, err3],
      ];
      const { answer, wrong } = boxed(claims, place);
      return {
        branch: t[0] ? "곱 AB가 영행렬" : "곱 AB가 영행렬이 아님",
        slots: [mat(A), mat(B)],
        answer,
        steps: [
          ...claims.map(
            (c, k) =>
              `${"ㄱㄴㄷ"[k]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[k]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([a, b]) {
      const [A, B] = [readM(a), readM(b)];
      const [AB, BA, A2] = [mMul(A, B), mMul(B, A), mMul(A, A)];
      const A2B = mMul(A, AB);
      const t = [zeroS(AB), zeroS(BA), zeroS(A2B)];
      const facts: number[] = [];
      if (!t[0]) facts.push(nonzero(nums(AB))[2]);
      if (!t[1]) facts.push(nonzero(nums(BA))[2]);
      if (!t[0] && !zeroS(A2)) {
        need(!t[2], "A^2B가 영행렬입니다.");
        facts.push(nonzero(nums(A2B))[2]);
      }
      return res(["ㄱ", "ㄴ", "ㄷ"].filter((_u, k) => t[k]).join(", "), facts);
    },
  }),
  spec({
    key: "involution-product-power",
    format: "객관식",
    difficulty: "심화하",
    title: "제곱이 단위행렬의 실수배가 되는 곱의 거듭제곱",
    ability: "problem_solving",
    plan: "AB를 x의 식으로 나타내고 (AB)^2=kE의 한 성분에서 x의 두 값을 구한 뒤, 다른 성분이 맞지 않는 값을 버리고, 지수의 홀짝에 따라 (AB)^n을 k의 거듭제곱과 AB 또는 E로 줄인다.",
    why: "(AB)^2=kE의 한 성분만으로는 x가 두 값으로 남아 나머지 성분으로 하나를 버려야 하고, 곱의 거듭제곱 (AB)^n은 A^nB^n과 다르므로 kE의 거듭제곱의 부호와 크기와 지수의 홀짝을 함께 따져야 한다.",
    concepts: [1, 2, 4],
    pre: [PRODUCT, MATRIX_POWER, FACTOR],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 $(AB)^2=@$일 때, 행렬 $(AB)^{@}$과 같은 행렬은? (단, $x$는 실수이고, $E$는 단위행렬이다.)`,
    args: [
      [
        [
          [-2, -1],
          [1, 0],
        ],
        -2,
        0,
        -1,
        15,
        [0, 1],
      ],
      [
        [
          [-2, -1],
          [1, 1],
        ],
        -1,
        0,
        -1,
        15,
        [0, 1],
      ],
      [
        [
          [0, 2],
          [1, -1],
        ],
        1,
        0,
        1,
        7,
        [0, 0],
      ],
      [
        [
          [0, -2],
          [1, 3],
        ],
        -1,
        1,
        1,
        6,
        [0, 0],
      ],
      [
        [
          [-1, 1],
          [1, 0],
        ],
        1,
        1,
        2,
        9,
        [0, 1],
      ],
    ] as [
      A: M,
      f: number,
      g: number,
      x0: number,
      n: number,
      by: [number, number],
    ][],
    make(
      A: M,
      f: number,
      g: number,
      x0: number,
      n: number,
      [bi, bj]: [number, number],
    ) {
      const Bx = (x: number): M => [
        [x, f],
        [g, x],
      ];
      const B = Bx(x0);
      const P = mul(A, B);
      const P2 = mul(P, P);
      const k = P2[0][0];
      const kEm = (s: number) => eye().map((r) => r.map((x) => s * x));
      need(
        k !== 0 && same(P2, kEm(k)) && !same(P, kEm(P[0][0])),
        "(AB)^2이 단위행렬의 실수배가 아니거나 AB가 단위행렬의 실수배입니다.",
      );
      // (AB)^2 의 (i, j) 성분을 x 의 다항식 [x^2, x, 1] 로. AB 의 성분은 x 의 일차식이다.
      const lin = (i: number, j: number): [number, number] =>
        j === 0 ? [A[i][0], A[i][1] * g] : [A[i][1], A[i][0] * f];
      const poly = (i: number, j: number) =>
        [0, 1].reduce(
          (s, t) => {
            const [a1, b1] = lin(i, t);
            const [a2, b2] = lin(t, j);
            return [s[0] + a1 * a2, s[1] + a1 * b2 + b1 * a2, s[2] + b1 * b2];
          },
          [0, 0, 0],
        );
      const want = (i: number, j: number) => (i === j ? k : 0);
      // 어느 성분으로 풀어도 x가 두 값으로 나와야 다른 성분으로 하나를 버리는 일이 생긴다.
      for (const [i, j] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ]) {
        const [p2, p1, p0] = poly(i, j);
        const c0 = p0 - want(i, j);
        need(
          (p2 === 0 && p1 === 0 && c0 === 0) ||
            (p2 !== 0 && p1 * p1 - 4 * p2 * c0 > 0),
          "x가 하나로 바로 정해지는 성분이 있습니다.",
        );
      }
      const [q2, q1, q0] = poly(bi, bj);
      const qc = q0 - want(bi, bj);
      const D = Math.sqrt(q1 * q1 - 4 * q2 * qc);
      const roots = [(-q1 - D) / (2 * q2), (-q1 + D) / (2 * q2)].sort(
        (u, w) => u - w,
      );
      need(
        roots.every((r) => Number.isInteger(r)) && roots.includes(x0),
        "고른 성분의 두 근이 정수가 아니거나 x를 품지 않습니다.",
      );
      const rej = roots[0] === x0 ? roots[1] : roots[0];
      const Pr = mul(A, Bx(rej));
      const Pr2 = mul(Pr, Pr);
      need(!same(Pr2, kEm(k)), "버릴 x도 조건을 만족시킵니다.");
      const fx = (r: number) => (r === 0 ? "x" : `(x${sgn(-r)})`);
      const PxT = mat(
        [0, 1].map((i) =>
          [0, 1].map((j) => linT([lin(i, j)[0], 0, lin(i, j)[1]])),
        ),
      );
      const odd = n % 2 === 1;
      const m = Math.floor(n / 2);
      const c = k ** m;
      const I = eye();
      const sc = (s: number, X: M) => X.map((r) => r.map((x) => s * x));
      const tail = odd ? P : I;
      const v = sc(c, tail);
      const [An, Bn] = [pow(A, n), pow(B, n)];
      const kE = k === 1 ? "E" : `${k === -1 ? "-" : k}E`;
      const powKE = k === 1 ? `E^{${m}}` : `(${kE})^{${m}}`;
      const cT = (s: number) => (s === 1 ? "" : s === -1 ? "-" : `${s}`);
      const named = (s: number) => `${cT(s)}${odd ? "AB" : "E"}`;
      const at = pt(bi + 1, bj + 1);
      // 절댓값이 2000 이상인 성분이 든 행렬은 보기로 쓰지 않는다.
      const small = (X: M, why: string): [M, string][] =>
        X.flat().every((u) => Math.abs(u) < 2000) ? [[X, why]] : [];
      return {
        branch: odd ? "지수가 홀수" : "지수가 짝수",
        slots: [
          mat(A),
          mat([
            ["x", f],
            [g, "x"],
          ]),
          kE,
          n,
        ],
        answer: `$${mat(v)}$`,
        steps: [
          `$AB=${PxT}$이다.`,
          `$(AB)^2$의 $${at}$ 성분은 $${linT([q2, q1, q0], "x^2", "x")}$이고 이것이 $${want(bi, bj)}$와 같으므로 $${linT([q2, q1, qc], "x^2", "x")}=0$, $${co(q2)}${fx(roots[0])}${fx(roots[1])}=0$에서 $x=${roots[0]}$ 또는 $x=${roots[1]}$이다.`,
          `$x=${rej}$이면 $AB=${mat(Pr)}$이고 $(AB)^2=${mat(Pr2)}$이므로 $(AB)^2=${kE}$를 만족시키지 않아 버린다. $x=${x0}$이면 $AB=${mat(P)}$이고 $(AB)^2=${mat(P2)}=${kE}$이므로 맞는다.`,
          odd
            ? `$${n}=2\\times ${m}+1$이므로 $(AB)^{${n}}=((AB)^2)^{${m}}AB=${powKE}AB=${named(c)}$이다.`
            : `$${n}=2\\times ${m}$이므로 $(AB)^{${n}}=((AB)^2)^{${m}}=${powKE}=${named(c)}$이다.`,
          `따라서 $(AB)^{${n}}=${mat(v)}$이다.`,
        ],
        wrong: wrongMats(v, [
          ...(odd
            ? [
                [
                  sc(c, Pr),
                  `버려야 할 $x=${rej}$를 택하여 $AB=${mat(Pr)}$로 놓고 $(AB)^{${n}}=${named(c)}$로 계산하였다.`,
                ] as [M, string],
              ]
            : []),
          ...small(
            mul(An, Bn),
            `$(AB)^{${n}}$을 $A^{${n}}B^{${n}}$으로 보았다.`,
          ),
          ...(k < 0
            ? [
                [
                  sc(-c, tail),
                  `$${kE}$를 ${m % 2 ? "홀수" : "짝수"} 번 곱한 것의 부호를 반대로 보아 $${powKE}=${cT(-c)}E$로 계산하였다.`,
                ] as [M, string],
              ]
            : []),
          ...(k !== 1
            ? [
                [
                  sc(k * m, tail),
                  `거듭제곱 $${powKE}$을 실수배 $${m}\\times ${wrap(k)}E$로 보아 $${named(k * m)}$로 계산하였다.`,
                ] as [M, string],
                [
                  sc(k, tail),
                  `$${powKE}$에서 지수를 $E$에만 붙여 $${kE}$로 보았다.`,
                ] as [M, string],
              ]
            : [
                [
                  sc(m, tail),
                  `거듭제곱 $E^{${m}}$을 실수배 $${m}E$로 보아 $${named(m)}$로 계산하였다.`,
                ] as [M, string],
              ]),
          odd
            ? ([
                sc(c, I),
                `$(AB)^{${n}}=((AB)^2)^{${m}}AB$에서 $AB$를 곱하지 않았다.`,
              ] as [M, string])
            : ([
                sc(c, P),
                `$${n}=2\\times ${m}$인데 $AB$를 한 번 더 곱하여 $(AB)^{${n}}=((AB)^2)^{${m}}AB$로 보았다.`,
              ] as [M, string]),
          ...small(
            mul(Bn, An),
            `$(AB)^{${n}}$을 $B^{${n}}A^{${n}}$으로 보았다.`,
          ),
          // 위의 오답이 모자랄 때만 쓰인다. 두 2×2 행렬의 BA도 (BA)^2=kE이다.
          ...(odd
            ? [
                [
                  sc(c, mul(B, A)),
                  `곱하는 순서를 바꾸어 $BA=${mat(mul(B, A))}$를 구해 $(BA)^{${n}}$을 계산하였다.`,
                ] as [M, string],
              ]
            : []),
        ]),
      };
    },
    check([a, b, kE, n]) {
      const km = /^(-?\d*)E$/.exec(kE.trim());
      need(!!km, "kE를 읽을 수 없습니다.");
      const k = km![1] === "" ? 1 : km![1] === "-" ? -1 : Number(km![1]);
      const Px = mMul(readM(a), readM(b));
      const Q = mMul(Px, Px);
      const eqs = [0, 1].flatMap((i) =>
        [0, 1].map((j) => minus(Q[i][j], E(i === j ? `${k}` : "0"))),
      );
      // 어느 성분에서 x의 후보를 얻든 네 성분을 모두 맞추는 값만 남긴다.
      const first = eqs.find((s) => identity(s, "x").some((v) => num(v) !== 0));
      need(first !== undefined, "x를 정할 수 없습니다.");
      const cs = identity(first!, "x").map((v) => num(v));
      const cands =
        cs[2] !== undefined && cs[2] !== 0
          ? quadRoots(first!, "x")
          : [-cs[0] / cs[1]];
      const good = cands.filter((x) =>
        eqs.every((s) => Math.abs(at2(s, { x })) < 1e-9),
      );
      need(good.length === 1, "x가 하나로 정해지지 않습니다.");
      const [x] = good;
      const base = Px.map((r) => r.map((u) => exact(at2(u, { x }))));
      let P = base;
      for (let i = 1; i < Number(n); i++) P = mMul(P, base);
      return res(showM(P), [eq("x", x)]);
    },
  }),
  spec({
    key: "zero-product-two-roots",
    format: "단답형",
    difficulty: "심화하",
    title: "곱이 영행렬이 되는 두 쌍 가운데 큰 값",
    ability: "problem_solving",
    plan: "AB의 네 성분을 0으로 놓아 a에 관한 이차방정식을 풀고, 근마다 b를 구해 나머지 성분까지 확인한 뒤 a+b를 견준다.",
    why: "곱이 영행렬이 되는 경우가 둘이므로 근마다 b를 따로 구하고 남은 성분도 0인지 확인해야 한다.",
    concepts: [3],
    pre: [PRODUCT, FACTOR],
    prompt: `두 행렬 $A=\\begin{pmatrix}a&@\\\\@&@\\end{pmatrix}$, $B=\\begin{pmatrix}@&b\\\\a&@\\end{pmatrix}$에 대하여 $AB=O$일 때, $a+b$의 최댓값을 구하시오. (단, $a$, $b$는 실수이고, $O$는 영행렬이다.)`,
    args: [
      [-3, -2, -1, 2],
      [-4, -1, -3, 2],
      [-2, -1, -1, -2],
      [4, 1, -3, 3],
      [-3, 1, 4, 2],
    ] as [p: number, q: number, s: number, u: number][],
    make(p: number, q: number, s: number, u: number) {
      const D = s * s + 4 * p * q;
      const r = Math.sqrt(D);
      const roots = [(-s - r) / 2, (-s + r) / 2];
      need(
        roots.every((a) => Number.isInteger(a) && a !== 0),
        "근이 0이 아닌 정수가 아닙니다.",
      );
      const bs = roots.map((a) => (-p * u) / a);
      need(
        bs.every((b) => Number.isInteger(b)),
        "b가 정수가 아닙니다.",
      );
      const sums = roots.map((a, i) => a + bs[i]);
      need(sums[0] !== sums[1], "두 값이 같습니다.");
      const v = Math.max(...sums);
      const k = sums.indexOf(v);
      const quad = `a^2${s ? `${s < 0 ? "-" : "+"}${co(Math.abs(s))}a` : ""}${sgn(-p * q)}`;
      const a22 = linT([1, 0, s], "a");
      const one = (a: number, b: number) =>
        `$a=${a}$이면 $${a}b${sgn(p * u)}=0$에서 $b=${b}$이고, $(2, 2)$ 성분은 $${q}\\times ${wrap(b)}+${wrap(a + s)}\\times ${wrap(u)}=0$이다.`;
      return {
        branch: k === 1 ? "큰 근에서 최대" : "작은 근에서 최대",
        slots: [p, q, a22, -p, u],
        answer: `$${v}$`,
        steps: [
          `$AB$의 $(1, 1)$ 성분은 $${co(-p)}a${cE(p)}a=0$이므로 $a$의 값에 관계없이 $0$이다.`,
          `$AB$의 $(2, 1)$ 성분 $${-q * p}+(${a22})a$가 $0$이므로 $${quad}=0$, $${factorT(roots[0])}${factorT(roots[1])}=0$에서 $a=${roots[0]}$ 또는 $a=${roots[1]}$이다.`,
          `$AB$의 $(1, 2)$ 성분은 $ab${sgn(p * u)}$, $(2, 2)$ 성분은 $${q}b+(${a22})\\times ${wrap(u)}$이다.`,
          one(roots[0], bs[0]),
          one(roots[1], bs[1]),
          `두 경우 모두 $AB=O$이고, $a+b$의 값은 $${roots[0]}${sgn(bs[0])}=${sums[0]}$ 또는 $${roots[1]}${sgn(bs[1])}=${sums[1]}$이다.`,
          `따라서 $a+b$의 최댓값은 $${v}$이다.`,
        ],
      };
    },
    check([p, q, d, mp, u]) {
      const A: SM = [
        [E("a"), E(p)],
        [E(q), E(d)],
      ];
      const B: SM = [
        [E(mp), E("b")],
        [E("a"), E(u)],
      ];
      const AB = mMul(A, B);
      need(
        at2(AB[0][0], { a: 7 }) === 0 && at2(AB[0][0], { a: -3 }) === 0,
        "(1, 1) 성분이 늘 0은 아닙니다.",
      );
      const roots = quadRoots(AB[1][0], "a");
      const sums = roots.map((a) => {
        const [b] = solve([put(AB[0][1], "a", exact(a))], ["b"]).map((v) =>
          num(rat(v)),
        );
        need(at2(AB[1][1], { a, b }) === 0, "(2, 2) 성분이 0이 아닙니다.");
        return a + b;
      });
      return res(
        Math.max(...sums),
        roots.map((a) => eq("a", a)),
      );
    },
  }),
  spec({
    key: "periodic-power-sum",
    format: "단답형",
    difficulty: "심화하",
    title: "세제곱이 단위행렬이나 그 음수인 행렬의 거듭제곱의 합",
    ability: "problem_solving",
    plan: "A^2과 A^3의 한 성분을 x의 식으로 나타내 A^3=E 또는 -E에서 x의 두 값을 얻고, 세제곱이 맞지 않는 값을 버린 뒤, 합이 영행렬이 되는 묶음을 찾아 남는 항만 더한다.",
    why: "세제곱의 한 성분만으로는 x가 두 값으로 남아 세제곱 전체를 견주어 하나를 버려야 하고, 되풀이되는 거듭제곱을 묶어 합이 영행렬이 되는 덩어리를 찾아야 긴 합을 줄일 수 있다.",
    concepts: [2, 4, 5],
    pre: [MATRIX_POWER, FACTOR],
    prompt: [
      `행렬 $A=@$에 대하여 $A^3=@$이고 $A+A^2+A^3+\\cdots+A^{@}=\\begin{pmatrix}p&q\\\\r&s\\end{pmatrix}$일 때, $p+q+r+s$의 값을 구하시오. (단, $x$는 실수이고, $E$는 단위행렬이다.)`,
      `행렬 $A=@$에 대하여 $A^3=@$이고 $A+A^3+A^5+\\cdots+A^{@}=\\begin{pmatrix}p&q\\\\r&s\\end{pmatrix}$일 때, $p+q+r+s$의 값을 구하시오. (단, $x$는 실수이고, $E$는 단위행렬이다.)`,
    ],
    args: [
      [
        [
          [-2, -3],
          [1, 1],
        ],
        [0, 0],
        31,
        [0, 1],
        1,
      ],
      [
        [
          [-1, 1],
          [-1, 0],
        ],
        [0, 0],
        50,
        [0, 1],
        1,
      ],
      [
        [
          [2, 1],
          [-3, -1],
        ],
        [0, 0],
        40,
        [1, 0],
        1,
      ],
      [
        [
          [3, 7],
          [-1, -2],
        ],
        [1, 1],
        27,
        [0, 1],
        1,
      ],
      [
        [
          [-2, -7],
          [1, 3],
        ],
        [1, 1],
        45,
        [0, 1],
        2,
      ],
    ] as [
      A: M,
      hide: [number, number],
      n: number,
      by: [number, number],
      step: number,
    ][],
    make(
      A: M,
      [hi, hj]: [number, number],
      n: number,
      [bi, bj]: [number, number],
      step: number,
    ) {
      const [A2, A3] = [mul(A, A), pow(A, 3)];
      const s = A3[0][0];
      need(
        same(A3, [
          [s, 0],
          [0, s],
        ]) && Math.abs(s) === 1,
        "세제곱이 단위행렬의 실수배가 아닙니다.",
      );
      const sE = s === 1 ? "E" : "-E";
      // x 의 다항식의 행렬로 A^2, A^3 을 계산한다.
      const x0 = A[hi][hj];
      const Ap = polyAt(A, [hi, hj]);
      const Ap2 = pMatMul(Ap, Ap);
      const Ap3 = pMatMul(Ap2, Ap);
      const xT = (p: Poly) => pT(p, "x");
      // 대각선 밖 성분으로 풀면 x가 두 값으로 나오고, 세제곱 전체로 하나를 버린다.
      need(bi !== bj, "대각선 밖의 성분이 아닙니다.");
      const q = trim(Ap3[bi][bj]);
      const roots = intRoots(q);
      const [, , c2] = q;
      need(roots.includes(x0), "고른 성분의 두 근이 x를 품지 않습니다.");
      const rej = roots[0] === x0 ? roots[1] : roots[0];
      const Ar = A.map((r, i) =>
        r.map((v, j) => (i === hi && j === hj ? rej : v)),
      );
      const Ar3 = pow(Ar, 3);
      need(!same(Ar3, A3), "버릴 x도 세제곱의 조건을 만족시킵니다.");
      const fx = (r: number) => (r === 0 ? "x" : `(x${sgn(-r)})`);
      const AxT = mat(Ap.map((r) => r.map(xT)));
      const sumOf = (list: M[]) =>
        list.reduce((x, y) => x.map((u, i) => u.map((w, j) => w + y[i][j])));
      // 합에 드는 거듭제곱의 지수
      const exps =
        step === 1
          ? Array.from({ length: n }, (_, k) => k + 1)
          : Array.from({ length: (n + 1) / 2 }, (_, k) => 2 * k + 1);
      need(
        step === 1 || (n % 2 === 1 && s === -1),
        "홀수 번째 거듭제곱의 합은 세제곱이 -E이고 끝이 홀수일 때만 씁니다.",
      );
      const T = step === 2 ? 3 : s === 1 ? 3 : 6;
      const [m, r] = [Math.floor(exps.length / T), exps.length % T];
      need(r !== 0, "나머지가 0입니다.");
      const S = sumOf(exps.slice(0, r).map((e) => pow(A, e)));
      const v = total(S);
      const sum3 = sumOf([A, A2, A3]);
      const odd3 = sumOf([A, A3, pow(A, 5)]);
      const head =
        step === 1
          ? Array.from({ length: r }, (_, k) => powName(k + 1)).join("+")
          : ["A", "A^3"].slice(0, r).join("+");
      const headVal =
        step === 1
          ? ["A", "A^2", "-E", "-A", "-A^2"].slice(0, r)
          : ["A", "-E"].slice(0, r);
      const sumName =
        step === 1 ? `A+A^2+\\cdots+A^{${n}}` : `A+A^3+\\cdots+A^{${n}}`;
      return {
        branch:
          step === 2
            ? "세제곱이 단위행렬의 음수이고 홀수 번째 거듭제곱의 합"
            : s === 1
              ? "세제곱이 단위행렬"
              : "세제곱이 단위행렬의 음수",
        form: step - 1,
        slots: [AxT, sE, n],
        answer: `$${v}$`,
        steps: [
          `$A^2=${mat(Ap2.map((u) => u.map(xT)))}$이고 $A^3=A^2A$의 $${pt(bi + 1, bj + 1)}$ 성분은 $${xT(Ap3[bi][bj])}$이다. $A^3=${sE}$이므로 이 성분은 $0$이고, $${xT(q)}=0$, $${co(c2)}${fx(roots[0])}${fx(roots[1])}=0$에서 $x=${roots[0]}$ 또는 $x=${roots[1]}$이다.`,
          `$x=${rej}$이면 $A^3=${mat(Ar3)}$이어서 $${sE}$가 아니므로 버린다. $x=${x0}$이면 $A=${mat(A)}$, $A^2=${mat(A2)}$, $A^3=A^2A=${mat(A3)}=${sE}$이므로 맞는다.`,
          step === 2
            ? `$A^5=A^3A^2=-A^2$, $A^6=E$이므로 $A^7=A$이고, 홀수 번째 거듭제곱은 $A$, $-E$, $-A^2$이 이 차례로 되풀이된다. $A+A^3+A^5=A-E-A^2=${mat(odd3)}=O$이므로 연이은 세 항의 합은 $O$이다.`
            : s === 1
              ? `$A+A^2+A^3=${mat(sum3)}=O$이므로 연이은 세 거듭제곱의 합 $A^k(A+A^2+A^3)$도 $O$이다.`
              : `$A^4=A^3A=-A$, $A^5=-A^2$, $A^6=E$이므로 $A^4+A^5+A^6=-(A+A^2+A^3)$이고, 연이은 여섯 거듭제곱의 합은 $O$이다.`,
          `$${sumName}$의 항은 $${exps.length}$개이고 $${exps.length}=${T}\\times ${m}+${r}$이므로 구하는 행렬은 $${head}${r > 1 && (step === 2 || r > 2) ? `=${headVal.join("+").replace(/\+-/g, "-")}` : ""}=${mat(S)}$이다.`,
          `따라서 $p+q+r+s=${sumT(S.flat())}=${v}$이다.`,
        ],
      };
    },
    check([a, sE, k], form) {
      const A = readM(a);
      const s = sE.trim() === "E" ? 1 : sE.trim() === "-E" ? -1 : NaN;
      need(!Number.isNaN(s), "세제곱의 값을 읽을 수 없습니다.");
      const A3 = mMul(mMul(A, A), A);
      const eqs = [0, 1].flatMap((i) =>
        [0, 1].map((j) => minus(A3[i][j], E(i === j ? `${s}` : "0"))),
      );
      // 이차식인 성분에서 x의 후보를 얻고, 네 성분을 모두 맞추는 값만 남긴다.
      const quad = eqs.find((u) => identity(u, "x").length === 3);
      need(quad !== undefined, "x의 후보를 얻을 성분이 없습니다.");
      const good = quadRoots(quad!, "x").filter((x) =>
        eqs.every((u) => Math.abs(at2(u, { x })) < 1e-9),
      );
      need(good.length === 1, "x가 하나로 정해지지 않습니다.");
      const [x] = good;
      const An = A.map((r) => r.map((u) => at2(u, { x })));
      const step = form + 1;
      need(
        step === 1 || Number(k) % 2 === 1,
        "홀수 번째 거듭제곱의 합의 끝 지수가 홀수가 아닙니다.",
      );
      let S = An.map((r) => r.map(() => 0));
      for (let e = 1; e <= Number(k); e += step)
        S = S.map((u, i) => u.map((w, j) => w + pow(An, e)[i][j]));
      return res(
        S.flat().reduce((p, w) => p + w, 0),
        [eq("x", x)],
      );
    },
  }),
  spec({
    key: "absorbing-pair",
    format: "서술형",
    difficulty: "심화하",
    title: "AB=A, BA=B인 두 행렬의 거듭제곱",
    ability: "reasoning",
    plan: "결합법칙으로 A^2=(AB)A=A(BA)=AB=A를 보이고, 같은 방법으로 B^2=B를 보인 뒤, (A+B)^2=2(A+B)로 A+B의 거듭제곱까지 줄여 식을 A+B의 실수배로 만든다.",
    why: "A와 B를 따로 알 수 없으므로 두 조건과 결합법칙만으로 거듭제곱을 줄이고, 합의 거듭제곱은 펼쳐서 AB, BA를 다시 줄여야 한다.",
    concepts: [5, 4],
    pre: [PRODUCT, MATRIX_POWER],
    idle: {
      slots: [2, 3, 4, 5],
      why: "A와 B의 거듭제곱은 지수에 관계없이 각각 A, B이므로 A, B의 지수를 바꾸어도 답이 그대로이다.",
    },
    prompt: [
      `두 이차정사각행렬 $A$, $B$가 $AB=A$, $BA=B$를 만족시키고 $A+B=@$일 때, 행렬 $(A+B)^{@}+A^{@}+B^{@}$의 모든 성분의 합을 구하고, 그 과정을 서술하시오.`,
      `두 이차정사각행렬 $A$, $B$가 $AB=A$, $BA=B$를 만족시키고 $A+B=@$일 때, 행렬 $(A+B)^{@}+A^{@}B^{@}+B^{@}A^{@}$의 모든 성분의 합을 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [
        [
          [5, 5],
          [-3, -3],
        ],
        0,
        3,
        [7, 4],
      ],
      [
        [
          [4, 8],
          [-1, -2],
        ],
        1,
        3,
        [3, 5, 3, 5],
      ],
      [
        [
          [6, 3],
          [-8, -4],
        ],
        0,
        4,
        [10, 6],
      ],
      [
        [
          [9, 3],
          [-21, -7],
        ],
        1,
        3,
        [4, 2, 4, 2],
      ],
      [
        [
          [14, 21],
          [-8, -12],
        ],
        0,
        4,
        [5, 9],
      ],
    ] as [S: M, form: number, p: number, ks: number[]][],
    make(S: M, form: number, p: number, ks: number[]) {
      const total0 = total(S);
      need(total0 !== 0, "A+B의 성분의 합이 0입니다.");
      need(p >= 2, "A+B의 지수가 2보다 작습니다.");
      const c = 2 ** (p - 1);
      const mult = c + 1;
      const v = mult * total0;
      // 조건이나 지수를 무시한 풀이(주어진 A+B 그대로, A+B 를 두 번, 지수만큼)가 답을 내지 않는다.
      // 주어진 A+B 그대로(1), A+B 를 두 번(2), (A+B)^p 를 p(A+B) 로(p+1), A^k+B^l 을 빠뜨림(c),
      // (A+B)^p 를 2^p(A+B) 로(2^p+1) 본 풀이가 답을 내지 않는다.
      need(
        ![1, 2, p + 1, 2 * p, c, 2 ** p + 1].includes(mult),
        "조건을 쓰지 않은 풀이가 답을 냅니다.",
      );
      const rest =
        form === 0
          ? `A^{${ks[0]}}+B^{${ks[1]}}`
          : `A^{${ks[0]}}B^{${ks[1]}}+B^{${ks[2]}}A^{${ks[3]}}`;
      const expr = `(A+B)^{${p}}+${rest}`;
      const cT = `${c}(A+B)`;
      const powStep =
        p === 2
          ? ""
          : p === 3
            ? ` 그러므로 $(A+B)^3=(A+B)^2(A+B)=2(A+B)^2=4(A+B)$이다.`
            : ` 그러므로 $(A+B)^3=(A+B)^2(A+B)=2(A+B)^2=4(A+B)$, $(A+B)^4=(A+B)^3(A+B)=4(A+B)^2=8(A+B)$이다.`;
      need(p <= 4, "A+B의 지수가 너무 큽니다.");
      return {
        branch: form === 0 ? "거듭제곱의 합" : "거듭제곱의 곱의 합",
        form,
        slots: [mat(S), p, ...ks],
        answer: `$${v}$`,
        steps: [
          row(
            `결합법칙에 의하여 $A^2=AA=(AB)A=A(BA)=AB=A$이고, $A^3=A^2A=AA=A$이므로 이와 같이 하면 $A$의 거듭제곱은 모두 $A$이다.`,
            `$A^2=A$는 보였으나 $A$의 거듭제곱이 모두 $A$임을 밝히지 않았다.`,
            [
              `$A(BA)$를 두 가지로 묶으면 $A(BA)=AB=A$이고 $A(BA)=(AB)A=AA$이므로 $A^2=A$이고, 거듭제곱은 모두 $A$이다.`,
              "A",
            ],
            [`$AB=A$에서 $B=E$라고 보았다.`, "B=E"],
            "A",
          ),
          row(
            `결합법칙에 의하여 $B^2=BB=(BA)B=B(AB)=BA=B$이고, 이와 같이 하면 $B$의 거듭제곱은 모두 $B$이다.`,
            `$B^2=B$는 보였으나 $B$의 거듭제곱이 모두 $B$임을 밝히지 않았다.`,
            [
              `$B(AB)$를 두 가지로 묶으면 $B(AB)=BA=B$이고 $B(AB)=(BA)B=BB$이므로 $B^2=B$이고, 거듭제곱은 모두 $B$이다.`,
              "B",
            ],
            [`$BA=B$에서 $A=E$라고 보았다.`, "A=E"],
            "B",
          ),
          row(
            `$(A+B)^2=A^2+AB+BA+B^2=A+A+B+B=2(A+B)$이다.${powStep}`,
            `$(A+B)^2=A^2+AB+BA+B^2$으로 펼쳤으나 $${cT}$${p === 2 ? "로" : "까지"} 정리하지 못했다.`,
            [
              `주어진 $A+B$를 직접 $${p}$번 곱해 같은 행렬 $${mat(S.map((r) => r.map((x) => c * x)))}$을 얻어도 된다.`,
              cT,
            ],
            [
              `$(A+B)^2=A^2+AB+BA+B^2$에서 $BA$를 $A$로 바꾸어 $(A+B)^2$을 $3A+B$로 보았다.`,
              "3A+B",
            ],
            cT,
          ),
          row(
            `$${expr}=${cT}+${form === 0 ? "A+B" : "AB+BA"}=${form === 0 ? "" : `${cT}+A+B=`}${mult}(A+B)$이므로 모든 성분의 합은 $${mult}\\times ${wrap(total0)}=${v}$이다.`,
            `$${expr}=${mult}(A+B)$까지 구했으나 성분의 합을 구하지 못했다.`,
            [
              `$${mult}(A+B)=${mat(S.map((r) => r.map((x) => mult * x)))}$의 모든 성분을 더해도 $${v}$이다.`,
              `${v}`,
            ],
            [
              form === 0
                ? `$A^{${ks[0]}}+B^{${ks[1]}}$를 빠뜨려 $${cT}$의 성분의 합 $${c * total0}$으로 놓았다.`
                : `$A^{${ks[0]}}B^{${ks[1]}}+B^{${ks[2]}}A^{${ks[3]}}$를 $2AB=2A$로 보아 $A+B$와 다른 행렬을 더했다.`,
              form === 0 ? `${c * total0}` : "2A",
            ],
            `${v}`,
          ),
          `따라서 구하는 합은 $${v}$이다.`,
        ],
      };
    },
    check([s, pp]) {
      const S = nums(readM(s));
      const p = Number(pp);
      need(Number.isInteger(p) && p >= 2, "지수를 읽을 수 없습니다.");
      const t = S.flat().reduce((x, y) => x + y, 0);
      const c = 2 ** (p - 1);
      return res(
        (c + 1) * t,
        [E("A")],
        [E("B")],
        [E(`${c}(A+B)`)],
        [(c + 1) * t],
      );
    },
  }),
  spec({
    key: "commuting-form",
    format: "서술형",
    difficulty: "심화하",
    title: "곱셈의 교환법칙이 성립하는 행렬의 꼴",
    ability: "problem_solving",
    plan: "AB=BA의 성분을 견주어 B의 꼴을 정하고, 주어진 두 합으로 남은 성분을 구한 뒤 B^2의 성분을 계산한다.",
    why: "교환법칙이 성립하는 조건이 B의 성분 사이의 관계를 정하고, 그 관계를 넣어야 두 조건만으로 B가 정해진다.",
    concepts: [1],
    pre: [PRODUCT, SYSTEM],
    idle: {
      slots: [0],
      why: "A의 대각선 밖의 0이 아닌 성분은 그 값에 관계없이 AB=BA에서 같은 꼴을 낳으므로 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=\\begin{pmatrix}x&y\\\\z&w\\end{pmatrix}$가 $AB=BA$를 만족시킨다. 행렬 $B$의 모든 성분의 합이 $@$이고, $B$의 제$1$@의 두 성분의 합이 $@$일 때, 행렬 $B^2$의 $@$ 성분을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [2, 3],
          [0, 2],
        ],
        7,
        5,
      ],
      [
        [
          [-1, 0],
          [2, -1],
        ],
        4,
        1,
      ],
      [
        [
          [3, -1],
          [0, 3],
        ],
        1,
        3,
      ],
      [
        [
          [1, 0],
          [-3, 1],
        ],
        9,
        7,
      ],
      [
        [
          [-2, 1],
          [0, -2],
        ],
        -5,
        -1,
      ],
    ] as [A: M, T: number, S: number][],
    make(A: M, T: number, S: number) {
      const upper = A[1][0] === 0;
      const [[p, q0], [q1]] = A;
      const q = upper ? q0 : q1;
      need(
        A[0][0] === A[1][1] && (upper ? A[1][0] : A[0][1]) === 0 && q !== 0,
        "A의 꼴이 아닙니다.",
      );
      const [x, o] = [T - S, 2 * S - T];
      need(x !== 0 && o !== 0, "성분이 0입니다.");
      const B = upper
        ? [
            [x, o],
            [0, x],
          ]
        : [
            [x, 0],
            [o, x],
          ];
      const [i, j] = upper ? [0, 1] : [1, 0];
      const B2 = mul(B, B);
      const v = B2[i][j];
      const other = upper ? "y" : "z";
      const zero = upper ? "z" : "y";
      const cmp = upper
        ? `$AB$의 $(1, 1)$ 성분 $${linT([p, q, 0], "x", "z")}$와 $BA$의 $(1, 1)$ 성분 $${co(p)}x$가 같으므로 $z=0$이고, $AB$의 $(1, 2)$ 성분 $${linT([p, q, 0], "y", "w")}$와 $BA$의 $(1, 2)$ 성분 $${linT([q, p, 0], "x", "y")}$가 같으므로 $w=x$이다.`
        : `$AB$의 $(1, 1)$ 성분 $${co(p)}x$와 $BA$의 $(1, 1)$ 성분 $${linT([p, q, 0], "x", "y")}$가 같으므로 $y=0$이고, $AB$의 $(2, 1)$ 성분 $${linT([q, p, 0], "x", "z")}$와 $BA$의 $(2, 1)$ 성분 $${linT([p, q, 0], "z", "w")}$가 같으므로 $w=x$이다.`;
      const form = upper
        ? `\\begin{pmatrix}x&y\\\\0&x\\end{pmatrix}`
        : `\\begin{pmatrix}x&0\\\\z&x\\end{pmatrix}`;
      return {
        branch: upper
          ? "A의 (1, 2) 성분이 0이 아님"
          : "A의 (2, 1) 성분이 0이 아님",
        slots: [mat(A), T, upper ? "행" : "열", S, pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          row(
            cmp,
            `$AB$와 $BA$를 구했으나 성분을 견주지 못했다.`,
            [
              `$AB-BA$의 성분을 모두 $0$으로 놓아도 $${zero}=0$, $w=x$이다.`,
              `${zero}=0;w=x`,
            ],
            [`$AB=BA$가 늘 성립한다고 보아 조건을 세우지 않았다.`, "늘"],
            `${zero}=0;w=x`,
          ),
          row(
            `$B=${form}$이므로 $2x+${other}=${T}$, $x+${other}=${S}$이고, 두 식을 빼면 $x=${x}$, $${other}=${o}$이다.`,
            `두 식 $2x+${other}=${T}$, $x+${other}=${S}$를 세웠으나 풀지 못했다.`,
            [
              `$${other}=${S}-x$를 $2x+${other}=${T}$에 넣어도 $x=${x}$, $${other}=${o}$이다.`,
              `${x};${o}`,
            ],
            [
              `두 식을 뺄 때 한 변만 순서를 바꾸어, 좌변은 첫째 식에서 둘째 식을, 우변은 둘째 식에서 첫째 식을 빼서 $x=${S - T}$로 놓았다.`,
              `${S - T}`,
            ],
            `${x};${o}`,
          ),
          row(
            `$B=${mat(B)}$이므로 $B^2$의 $${pt(i + 1, j + 1)}$ 성분은 $${entryT(B, B, i, j)}$이다.`,
            `$B$를 구했으나 $B^2$의 성분을 끝까지 계산하지 못했다.`,
            [
              `$B^2=${mat(B2)}$에서 $${pt(i + 1, j + 1)}$ 성분을 읽어도 $${v}$이다.`,
              `${v}`,
            ],
            [
              `$B^2$의 $${pt(i + 1, j + 1)}$ 성분을 $B$의 같은 자리의 성분의 제곱 $${wrap(o)}^2=${o * o}$으로 놓았다.`,
              `${o * o}`,
            ],
            `${v}`,
          ),
          `이때 $AB=BA=${mat(mul(A, B))}$로 조건을 모두 만족시킨다.`,
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([a, t, line, s, place]) {
      const A = readM(a);
      const B: SM = [
        [E("x"), E("y")],
        [E("z"), E("w")],
      ];
      const [AB, BA] = [mMul(A, B), mMul(B, A)];
      const rowSum = line.trim() === "행";
      need(rowSum || line.trim() === "열", "합을 읽을 수 없습니다.");
      const eqs = [
        ...AB.flatMap((r, i) => r.map((u, j) => minus(u, BA[i][j]))),
        minus(E("x+y+z+w"), E(t)),
        minus(E(rowSum ? "x+y" : "x+z"), E(s)),
      ].filter((e) => e.size);
      const [x, y, z, w] = solve(eqs, ["x", "y", "z", "w"]).map((v) =>
        num(rat(v)),
      );
      const [i, j] = readPlace(place);
      const Bn = [
        [x, y],
        [z, w],
      ];
      const other = rowSum ? y : z;
      return res(
        mul(Bn, Bn)[i][j],
        [eq(rowSum ? "z" : "y", 0), eq("w", E("x"))],
        [eq("x", x), eq(rowSum ? "y" : "z", other)],
        [mul(Bn, Bn)[i][j]],
      );
    },
  }),

  /* ── 심화중 ─────────────────────────────────────────────────────────── */
  spec({
    key: "cube-condition-power",
    format: "객관식",
    difficulty: "심화중",
    title: "세제곱의 조건으로 정한 행렬의 거듭제곱",
    ability: "problem_solving",
    plan: "A^3을 a로 나타내어 주어진 등식의 성분을 견주어 a를 정하고, 지수를 3으로 나눈 몫과 나머지로 A^n을 줄인다.",
    why: "한 성분에서 나온 두 값 가운데 다른 성분까지 맞는 것만 남기고, 그 뒤 세제곱의 부호를 몫의 짝홀에 맞추어야 한다.",
    concepts: [2, 4],
    pre: [MATRIX_POWER, EQUAL],
    prompt: `행렬 $A=@$가 $A^3=@$를 만족시킬 때, 실수 $a$의 값과 행렬 $A^{@}$을 바르게 짝지은 것은? (단, $E$는 단위행렬이다.)`,
    // 행렬은 a의 값을 넣은 것이고, at 은 a를 둔 대각 성분의 자리이다.
    args: [
      [
        [
          [-4, 3],
          [-7, 5],
        ],
        [0, 0],
        -1,
        50,
      ],
      [
        [
          [-1, 1],
          [-1, 0],
        ],
        [0, 0],
        1,
        40,
      ],
      [
        [
          [0, -1],
          [1, 1],
        ],
        [1, 1],
        -1,
        29,
      ],
      [
        [
          [-1, 3],
          [-1, 2],
        ],
        [1, 1],
        -1,
        34,
      ],
      [
        [
          [4, 7],
          [-3, -5],
        ],
        [1, 1],
        1,
        45,
      ],
    ] as [A: M, at: [number, number], s: number, n: number][],
    make(A: M, [ai, aj]: [number, number], s: number, n: number) {
      need(ai === aj, "a는 대각 성분에 둡니다.");
      const a = A[ai][aj];
      need(
        same(pow(A, 3), [
          [s, 0],
          [0, s],
        ]),
        "A^3이 맞지 않습니다.",
      );
      // a의 다항식으로 A^2, A^3 을 쓰고, 대각선 밖 성분에서 a의 두 값을 얻는다.
      const Ap = polyAt(A, [ai, aj]);
      const Ap2 = pMatMul(Ap, Ap);
      const Ap3 = pMatMul(Ap2, Ap);
      const aT = (p: Poly) => pT(p, "a");
      const q = trim(Ap3[0][1]);
      const roots = intRoots(q);
      need(roots.includes(a), "대각선 밖 성분의 두 근이 a를 품지 않습니다.");
      const rej = roots[0] === a ? roots[1] : roots[0];
      const Ar = A.map((r, i) =>
        r.map((u, j) => (i === ai && j === aj ? rej : u)),
      );
      const Ar3 = pow(Ar, 3);
      need(!same(Ar3, pow(A, 3)), "버릴 a도 세제곱의 조건을 만족시킵니다.");
      const fa = (r: number) => (r === 0 ? "a" : `(a${sgn(-r)})`);
      const shape = mat(Ap.map((r) => r.map(aT)));
      const [m, r] = [Math.floor(n / 3), n % 3];
      const sign = s === -1 && m % 2 === 1 ? -1 : 1;
      const X = (sg: number, k: number) =>
        `${sg < 0 ? "-" : ""}${powName(((k % 3) + 3) % 3)}`;
      const pair = (av: string, x: string) => `${av}, $A^{${n}}=${x}$`;
      const ar = `$a=${a}$`;
      const v = pair(ar, X(sign, r));
      const sE = s === 1 ? "E" : "-E";
      const both =
        roots[0] === -1 && roots[1] === 1
          ? `$a=\\pm 1$`
          : `$a=${roots[0]}$ 또는 $a=${roots[1]}$`;
      /** 실제 A^k 를 E, A, A^2 의 꼴로 */
      const powX = (k: number) =>
        X(s === -1 && Math.floor(k / 3) % 2 === 1 ? -1 : 1, k % 3);
      const list: [string, string][] = [
        [
          pair(`$a=${rej}$`, X(sign, r)),
          `대각선 밖의 성분에서 나온 $a=${rej}$를 $A^3$ 전체로 확인하지 않고 골랐고, $A^{${n}}$은 주어진 조건 $A^3=${sE}$를 그대로 써서 구하였다.`,
        ],
        ...(s === -1
          ? [
              [
                pair(ar, X(-sign, r)),
                sign < 0
                  ? `$-E$를 홀수 번 곱해도 $E$라고 보아 $(-E)^{${m}}=E$로 계산하였다.`
                  : `$-E$를 짝수 번 곱해도 $-E$라고 보아 $(-E)^{${m}}=-E$로 계산하였다.`,
              ] as [string, string],
            ]
          : m % 2 === 1
            ? [
                [
                  pair(ar, X(-sign, r)),
                  `$a=${a}$은 바르게 구했으나 거듭제곱을 계산할 때 $A^3$을 $-E$로 잘못 써서 $(-E)^{${m}}=-E$로 계산하였다.`,
                ] as [string, string],
              ]
            : []),
        ...(r
          ? [
              [
                pair(ar, X(sign, 0)),
                `$A^{${n}}=(A^3)^{${m}}${powName(r)}$에서 $${powName(r)}$${r === 1 ? "를" : "을"} 곱하지 않았다.`,
              ] as [string, string],
              [
                pair(ar, powX(3 * (m + 1))),
                `$${n}$을 $3$으로 나눈 몫을 올려 $A^{${n}}$을 $(A^3)^{${m + 1}}$로 보았다.`,
              ] as [string, string],
            ]
          : []),
        [
          pair(ar, powX(n - 1)),
          `$A^{${n}}$을 $A$를 $${n}$번 곱한 것이 아니라 $${n - 1}$번 곱한 것으로 보아 $A^{${n - 1}}$을 구하였다.`,
        ],
        [
          pair(ar, powX(m)),
          `$${n}$을 $3$으로 나눈 몫 $${m}$을 지수로 보아 $A^{${m}}$을 구하였다.`,
        ],
        [
          pair(both, X(sign, r)),
          `대각선 밖의 성분에서 나온 두 값을 모두 답으로 하여 버려야 할 값을 버리지 않았다.`,
        ],
      ];
      const seen = new Set([v]);
      const wrong = list
        .filter(([c]) => !seen.has(c) && seen.add(c))
        .slice(0, 4);
      need(wrong.length === 4, "오답이 넷이 아닙니다.");
      return {
        branch: s === 1 ? "세제곱이 단위행렬" : "세제곱이 단위행렬의 음수",
        slots: [shape, sE, n],
        answer: v,
        steps: [
          `$A^2=${mat(Ap2.map((u) => u.map(aT)))}$, $A^3=A^2A=${mat(Ap3.map((u) => u.map(aT)))}$이다.`,
          `$A^3=${sE}$의 $(1, 2)$ 성분은 $0$이므로 $${aT(q)}=0$, $${co(q[2])}${fa(roots[0])}${fa(roots[1])}=0$에서 $a=${roots[0]}$ 또는 $a=${roots[1]}$이다.`,
          `$a=${a}$이면 $A=${mat(A)}$이고 $A^3=${mat(pow(A, 3))}=${sE}$로 맞는다. $a=${rej}$이면 $A^3=${mat(Ar3)}$이어서 $${sE}$가 아니므로 버린다.`,
          `$${n}=3\\times ${m}${r ? `+${r}` : ""}$이므로 $A^{${n}}=(A^3)^{${m}}${r ? powName(r) : ""}$이고, $${s === 1 ? "E" : "(-E)"}^{${m}}=${sign < 0 ? "-" : ""}E$이므로 $A^{${n}}=${X(sign, r)}$이다.`,
          `따라서 바르게 짝지은 것은 ${v}이다.`,
        ],
        wrong,
      };
    },
    check([shape, sg, k]) {
      const A = readM(shape);
      const s = sg.trim() === "-E" ? -1 : 1;
      need(sg.trim() === "E" || sg.trim() === "-E", "부호를 읽을 수 없습니다.");
      const A3 = mMul(mMul(A, A), A);
      const ok = Array.from({ length: 21 }, (_, t) => t - 10).filter((a) =>
        A3.every((r, i) =>
          r.every((u, j) => at2(u, { a }) === (i === j ? s : 0)),
        ),
      );
      need(ok.length === 1, "a가 하나로 정해지지 않습니다.");
      const a = ok[0];
      const An = A.map((r) => r.map((u) => at2(u, { a })));
      const P = pow(An, Number(k));
      const names: [string, number[][]][] = [
        ["E", eye()],
        ["A", An],
        ["A^2", mul(An, An)],
      ];
      const hit = names.flatMap(([nm, X]) => [
        ...(same(X, P) ? [nm] : []),
        ...(same(
          X.map((r) => r.map((u) => -u)),
          P,
        )
          ? [`-${nm}`]
          : []),
      ]);
      need(hit.length === 1, "A^n을 보기의 꼴로 나타낼 수 없습니다.");
      return res(`$a=${a}$, $A^{${Number(k)}}=${hit[0]}$`);
    },
  }),
  spec({
    key: "nilpotent-integer-pair",
    format: "객관식",
    difficulty: "심화중",
    title: "제곱이 영행렬인 행렬의 정수 성분으로 만든 식의 최대 최소",
    ability: "problem_solving",
    plan: "A^2=O에서 y를 x로 나타내고, y가 정수일 조건을 x의 배수 조건으로 바꾼 뒤, 주어진 식을 x의 이차식으로 보아 꼭짓점 양쪽의 두 후보를 견준다.",
    why: "A^2=O가 등식 하나로 줄어드는 것을 찾고, 정수 조건으로 x를 배수로 좁힌 다음, 이차식의 최대 또는 최소를 꼭짓점이 아닌 정수 후보에서 찾아야 하므로 판단이 두 번 든다.",
    concepts: [3],
    pre: [PRODUCT, EQUAL],
    prompt: `행렬 $A=@$에 대하여 $A^2=O$를 만족시키는 두 정수 $x$, $y$가 있다. $@$의 @은? (단, $O$는 영행렬이다.)`,
    args: [
      [0, 12, 4, 3, 1, 2],
      [1, 16, 4, 3, -1, 0],
      [0, -32, 4, 3, 1, 4],
      [1, -50, 4, 3, -1, 1],
      [0, 50, 3, 2, 1, 3],
    ] as [
      form: number,
      k: number,
      p: number,
      q: number,
      sense: number,
      under: number,
    ][],
    make(
      form: number,
      k: number,
      p: number,
      q: number,
      sense: number,
      under: number,
    ) {
      const shape =
        form === 0
          ? `\\begin{pmatrix}x&y\\\\${k}&-x\\end{pmatrix}`
          : `\\begin{pmatrix}x&${k}\\\\y&-x\\end{pmatrix}`;
      const K = Math.abs(k);
      // y = -x^2/k 이다. 최댓값을 물으면 식이 위로 볼록, 최솟값을 물으면 아래로 볼록이 되도록 y 의 계수 부호를 정한다.
      // 계산은 최댓값의 세계(t, f)에서 하고, 최솟값이면 x 와 값의 부호를 함께 바꾼다: 최솟값 = -max f(t), x = -t.
      const sg = sense;
      const s = (k > 0 ? 1 : -1) * sg;
      const expr = `${p}x${s > 0 ? "+" : "-"}${q}y`;
      const word = sg > 0 ? "최댓값" : "최솟값";
      const f = (x: number) => p * x - (q * x * x) / K;
      let d = 1;
      while ((d * d) % K) d++;
      const primes: [number, number][] = [];
      for (let r = K, t = 2; r > 1; t++)
        for (; r % t === 0; r /= t) {
          const last = primes[primes.length - 1];
          if (last && last[0] === t) last[1]++;
          else primes.push([t, 1]);
        }
      const factT = primes
        .map(([b, e]) => (e === 1 ? `${b}` : `${b}^{${e}}`))
        .join("\\times ");
      const needT = primes
        .map(([b, e]) => `$${b ** Math.ceil(e / 2)}$`)
        .join(", ");
      const vx = (p * K) / (2 * q);
      need(!Number.isInteger(vx / d), "꼭짓점이 후보에 있습니다.");
      const lo = Math.floor(vx / d) * d;
      const hi = lo + d;
      need(lo > 0 && f(lo) !== f(hi), "두 후보의 값이 같습니다.");
      const tx = f(lo) > f(hi) ? lo : hi;
      const far = sg * (tx === lo ? hi : lo);
      const x = sg * tx;
      const v = sg * f(tx);
      const y = -(x * x) / k;
      need(Number.isInteger(v) && Number.isInteger(y), "답이 정수가 아닙니다.");
      const vert = (sg * (p * p * K)) / (4 * q);
      /** 실제 x 에서의 식의 값 */
      const F = (u: number) => sg * f(sg * u);
      // 다른 배수로 잘못 좁힌 값: 소인수 하나의 배수, |k| 의 배수
      // 실제 x 로 쓴 후보: 최댓값의 세계에서 고른 t 를 sg 배 한다.
      const near = (m: number) => {
        const l = Math.floor(vx / m) * m;
        return sg * (f(l) >= f(l + m) ? l : l + m);
      };
      const kx = near(K);
      const g = (t: number) => p * t - (t * t) / K;
      const gv = (() => {
        const l = Math.floor((p * K) / 2 / d) * d;
        return sg * Math.max(g(l), g(l + d));
      })();
      const smallP = primes.find(([b]) => b !== d && d % b === 0)?.[0];
      const [big, small] = sg > 0 ? ["크고", "작아진다"] : ["작고", "커진다"];
      const curve = `${p}x${sg > 0 ? "-" : "+"}${frT(q / K)}x^2`;
      const list: [number, string][] = [
        ...(Number.isInteger(vert)
          ? [
              [
                vert,
                `$y$가 정수라는 조건을 쓰지 않고 꼭짓점 $x=${frT(sg * vx)}$에서의 값 $${vert}$를 ${word}으로 놓았다.`,
              ] as [number, string],
            ]
          : []),
        [
          F(far),
          `꼭짓점의 한쪽에 있는 후보 $x=${far}$만 확인하여 $${expr}=${F(far)}$로 놓았다.`,
        ],
        [
          F(kx),
          `$x^2$이 $${K}$의 배수가 되는 조건을 $x$가 $${K}$의 배수인 것으로 보아 $x=${kx}$에서 $${F(kx)}$를 구하였다.`,
        ],
        ...(smallP && Number.isInteger(F(near(d / smallP)))
          ? [
              [
                F(near(d / smallP)),
                `$x^2$이 $${K}$의 배수가 되는 조건을 $x$가 $${d / smallP}$의 배수인 것으로 보아 $x=${near(d / smallP)}$에서 $${F(near(d / smallP))}$를 구하였다.`,
              ] as [number, string],
            ]
          : []),
        [
          gv,
          `$${q}y$의 계수 $${q}$를 빠뜨리고 $${p}x${s > 0 ? "+" : "-"}y$의 ${word}을 구하였다.`,
        ],
        [x, `식의 값이 아니라 그때의 $x$의 값 $${x}$를 답으로 하였다.`],
        [0, `$A^2=O$이면 $A=O$라고 보아 $x=0$, $y=0$으로 놓았다.`],
      ];
      return {
        branch:
          sg > 0 ? "위로 볼록한 식의 최댓값" : "아래로 볼록한 식의 최솟값",
        slots: [shape, expr, word],
        answer: `$${v}$`,
        steps: [
          `$A^2=\\begin{pmatrix}x^2${sgn(k)}y&0\\\\0&x^2${sgn(k)}y\\end{pmatrix}$이므로 $A^2=O$에서 $x^2${sgn(k)}y=0$, 곧 $y=${k < 0 ? "" : "-"}\\frac{x^2}{${K}}$이다.`,
          `$y$가 정수이려면 $x^2$이 $${K}$의 배수이어야 한다. $${K}=${factT}$이므로 $x$는 ${primes.length > 1 ? `${needT}의 배수, 곧 ` : ""}$${d}$의 배수이어야 하고, 이때 $x^2$은 $${K}$의 배수이다.`,
          `$${expr}=${curve}$은 $x=${frT(sg * vx)}$에서 가장 ${big}, $x$가 이 값에서 멀수록 ${small}.`,
          `$${frT(sg * vx)}$의 양쪽에서 가장 가까운 $${d}$의 배수는 $${sg * lo}$와 $${sg * hi}$이고, $x=${sg * lo}$일 때 $${expr}=${F(sg * lo)}$, $x=${sg * hi}$일 때 $${expr}=${F(sg * hi)}$이다.`,
          `$x=${x}$, $y=${y}$일 때 ${word} $${v}$를 가지므로 구하는 ${word}은 $${v}$이다.`,
        ],
        wrong: wrongs(v, list, under),
      };
    },
    check([shape, ex, wd]) {
      const A = readM(shape);
      const m = /^(\d+)x([+-])(\d+)y$/.exec(ex.trim());
      need(!!m, "식을 읽을 수 없습니다.");
      need(wd === "최댓값" || wd === "최솟값", "묻는 것을 읽을 수 없습니다.");
      const sg = wd === "최댓값" ? 1 : -1;
      const [p, q] = [Number(m![1]), Number(m![3]) * (m![2] === "-" ? -1 : 1)];
      const A2 = mMul(A, A);
      let top = -Infinity;
      for (let x = -300; x <= 300; x++) {
        const eqs = A2.flat()
          .map((u) => put(u, "x", exact(x)))
          .filter((u) => u.size);
        const t = eqs.find(
          (u) => num(put(u, "y", exact(1))) !== num(put(u, "y", exact(0))),
        );
        if (!t) continue;
        const [y] = solve([t], ["y"]).map((u) => num(rat(u)));
        if (!Number.isInteger(y)) continue;
        if (!eqs.every((u) => num(put(u, "y", exact(y))) === 0)) continue;
        top = Math.max(top, sg * (p * x + q * y));
      }
      need(Number.isFinite(top), "순서쌍이 없습니다.");
      return res(sg * top);
    },
  }),
  spec({
    key: "commuting-square-root",
    format: "단답형",
    difficulty: "심화중",
    title: "곱셈의 교환법칙과 제곱으로 정하는 행렬",
    ability: "problem_solving",
    plan: "AB=BA에서 B의 꼴을 정하고, B^2을 주어진 행렬과 견주어 나오는 두 행렬 B의 성분의 합을 견준다.",
    why: "교환법칙으로 B의 꼴을 줄인 뒤에도 제곱의 조건에서 B가 두 개 나오므로 둘을 모두 구해 견주어야 한다.",
    concepts: [1],
    pre: [PRODUCT, SQUARE_ROOT],
    idle: {
      slots: [0],
      why: "A의 두 대각선 성분이 같고 대각선 밖의 성분 하나만 0이 아니면, AB=BA인 B의 꼴은 A의 성분의 값에 관계없이 같다.",
    },
    prompt: `두 행렬 $A=@$, $M=@$에 대하여 $AB=BA$, $B^2=M$을 만족시키는 이차정사각행렬 $B$의 모든 성분의 합의 최댓값을 구하시오.`,
    args: [
      [
        [
          [2, 0],
          [3, 2],
        ],
        3,
        2,
      ],
      [
        [
          [-1, 2],
          [0, -1],
        ],
        2,
        -3,
      ],
      [
        [
          [1, 0],
          [-2, 1],
        ],
        4,
        -1,
      ],
      [
        [
          [3, -1],
          [0, 3],
        ],
        1,
        -5,
      ],
      [
        [
          [-2, 0],
          [1, -2],
        ],
        5,
        2,
      ],
    ] as [A: M, m: number, t: number][],
    make(A: M, m: number, t: number) {
      const upper = A[1][0] === 0;
      const [p] = A[0];
      need(
        A[1][1] === p && (upper ? A[0][1] : A[1][0]) !== 0,
        "A의 꼴이 아닙니다.",
      );
      const Bof = (x: number, w: number) =>
        upper
          ? [
              [x, w],
              [0, x],
            ]
          : [
              [x, 0],
              [w, x],
            ];
      const M0 = mul(Bof(m, t), Bof(m, t));
      const sums = [2 * m + t, -2 * m - t];
      need(sums[0] !== sums[1] && sums[0] !== 0, "두 합이 같거나 0입니다.");
      const v = Math.max(...sums);
      const o = upper ? "y" : "z";
      const zero = upper ? "z" : "y";
      const off = upper ? M0[0][1] : M0[1][0];
      return {
        branch: upper
          ? "A의 (1, 2) 성분이 0이 아님"
          : "A의 (2, 1) 성분이 0이 아님",
        slots: [mat(A), mat(M0)],
        answer: `$${v}$`,
        steps: [
          `$B=\\begin{pmatrix}x&y\\\\z&w\\end{pmatrix}$라 하면 $AB=BA$의 성분을 견주어 $${zero}=0$, $w=x$이다.`,
          `$B^2=${upper ? `\\begin{pmatrix}x^2&2xy\\\\0&x^2\\end{pmatrix}` : `\\begin{pmatrix}x^2&0\\\\2xz&x^2\\end{pmatrix}`}$이므로 $x^2=${m * m}$, $2x${o}=${off}$이다.`,
          `$x=${m}$이면 $${o}=${t}$이고, $x=${-m}$이면 $${o}=${-t}$이다.`,
          `$B$의 모든 성분의 합은 $2x+${o}$이므로 $${2 * m}${sgn(t)}=${sums[0]}$ 또는 $${-2 * m}${sgn(-t)}=${sums[1]}$이다.`,
          `따라서 구하는 최댓값은 $${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const A = nums(readM(a));
      const M0 = nums(readM(b));
      const found: number[] = [];
      for (let x = -9; x <= 9; x++)
        for (let y = -9; y <= 9; y++)
          for (let z = -9; z <= 9; z++)
            for (let w = -9; w <= 9; w++) {
              const B = [
                [x, y],
                [z, w],
              ];
              if (!same(mul(A, B), mul(B, A))) continue;
              if (!same(mul(B, B), M0)) continue;
              found.push(x + y + z + w);
            }
      need(found.length > 0, "B가 없습니다.");
      return res(Math.max(...found));
    },
  }),
  spec({
    key: "sum-zero-count",
    format: "단답형",
    difficulty: "심화중",
    title: "거듭제곱의 합이 영행렬이 되는 횟수",
    ability: "problem_solving",
    plan: "A^3이 E 또는 -E임을 보이고, 합 A+A^2+…+A^n이 처음 영행렬이 되는 n을 찾아 그 배수의 개수를 센다.",
    why: "합이 되풀이되는 길이를 찾은 뒤, 그 안에서 영행렬이 되는 것이 마지막 하나뿐임을 확인해야 개수를 셀 수 있다.",
    concepts: [2, 4, 5],
    pre: [MATRIX_POWER],
    prompt: `행렬 $A=@$에 대하여 $A+A^2+A^3+\\cdots+A^n=O$를 만족시키는 $@$ 이하의 자연수 $n$의 개수를 구하시오. (단, $O$는 영행렬이다.)`,
    args: [
      [
        [
          [0, -1],
          [1, -1],
        ],
        50,
      ],
      [
        [
          [-1, -3],
          [1, 2],
        ],
        83,
      ],
      [
        [
          [1, 1],
          [-3, -2],
        ],
        35,
      ],
      [
        [
          [2, -1],
          [7, -3],
        ],
        59,
      ],
      [
        [
          [-2, 7],
          [-1, 3],
        ],
        47,
      ],
    ] as [A: M, N: number][],
    make(A: M, N: number) {
      const A3 = pow(A, 3);
      const s = A3[0][0];
      need(
        same(A3, [
          [s, 0],
          [0, s],
        ]) && Math.abs(s) === 1,
        "세제곱이 맞지 않습니다.",
      );
      const T = s === 1 ? 3 : 6;
      const partial = Array.from({ length: T }, (_, r) =>
        Array.from({ length: r + 1 }, (_, k) => pow(A, k + 1)).reduce((x, y) =>
          x.map((u, i) => u.map((w, j) => w + y[i][j])),
        ),
      );
      need(
        partial.slice(0, -1).every((S) => !isZero(S)) && isZero(partial[T - 1]),
        "처음 영행렬이 되는 곳이 맞지 않습니다.",
      );
      const v = Math.floor(N / T);
      return {
        branch: s === 1 ? "세제곱이 단위행렬" : "세제곱이 단위행렬의 음수",
        slots: [mat(A), N],
        answer: `$${v}$`,
        steps: [
          `단위행렬을 $E$라 하면 $A^2=${mat(mul(A, A))}$, $A^3=A^2A=${mat(A3)}=${s === 1 ? "" : "-"}E$이다.`,
          s === 1
            ? `$A$, $A+A^2=${mat(partial[1])}$은 영행렬이 아니고, $A+A^2+A^3=${mat(partial[2])}=O$이다.`
            : `$A^4=-A$, $A^5=-A^2$, $A^6=E$이므로 합은 차례로 $A$, $${mat(partial[1])}$, $${mat(partial[2])}$, $${mat(partial[3])}$, $${mat(partial[4])}$로 영행렬이 아니고, 여섯째 합은 $A+A^2+A^3-(A+A^2+A^3)=O$이다.`,
          `연이은 ${s === 1 ? "세" : "여섯"} 거듭제곱의 합은 $O$이므로 $A+A^2+\\cdots+A^n=O$인 것은 $n$이 $${T}$의 배수일 때뿐이다.`,
          `$${N}$ 이하의 $${T}$의 배수는 $${T}\\times 1$부터 $${T}\\times ${v}$까지이므로 그 개수는 $${v}$이다.`,
        ],
      };
    },
    check([a, top]) {
      const A = nums(readM(a));
      let P = A;
      let S = A;
      let count = isZero(S) ? 1 : 0;
      for (let k = 2; k <= Number(top); k++) {
        P = mul(P, A);
        S = S.map((u, i) => u.map((w, j) => w + P[i][j]));
        if (isZero(S)) count++;
      }
      return res(count);
    },
  }),
  spec({
    key: "rank-one-power",
    format: "서술형",
    difficulty: "심화중",
    title: "A^2=kA인 행렬의 성분과 거듭제곱",
    ability: "problem_solving",
    plan: "A^2=kA의 성분을 견주어 a+b와 a에 관한 이차방정식을 세우고, a<b로 하나를 고른 뒤 A^n=k^(n-1)A로 줄인다.",
    why: "이차방정식의 두 근 가운데 조건에 맞는 것을 고르고, 거듭제곱을 되풀이해 줄이는 두 단계를 거쳐야 한다.",
    concepts: [4, 5],
    pre: [EQUAL, FACTOR, MATRIX_POWER],
    prompt: `행렬 $A=\\begin{pmatrix}a&@\\\\@&b\\end{pmatrix}$가 $A^2=@A$를 만족시키고 $a<b$일 때, 행렬 $A^{@}$의 $@$ 성분을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 실수이다.)`,
    args: [
      [3, 2, 1, 5, [1, 1]],
      [-2, -1, 3, 4, [0, 0]],
      [4, 5, -1, 4, [0, 0]],
      [5, 3, 2, 3, [1, 1]],
      [-3, 4, -1, 4, [0, 0]],
    ] as [k: number, p: number, q: number, n: number, at: [number, number]][],
    make(k: number, p: number, q: number, n: number, [i, j]: [number, number]) {
      // (1, 2), (2, 1) 성분은 발문에 수로 적혀 있어 a, b를 구하지 않고 kⁿ⁻¹배만 하면 답이 나온다.
      need(i === j, "묻는 성분이 발문에 수로 적힌 자리입니다.");
      const D = k * k - 4 * p * q;
      const r = Math.sqrt(D);
      const [r1, r2] = [(k - r) / 2, (k + r) / 2];
      need(
        Number.isInteger(r1) && r1 !== r2,
        "두 근이 서로 다른 정수가 아닙니다.",
      );
      const [a, b] = [r1, r2];
      const A = [
        [a, p],
        [q, b],
      ];
      const kn = k ** (n - 1);
      need(
        same(
          mul(A, A),
          A.map((u) => u.map((w) => k * w)),
        ),
        "A^2=kA가 아닙니다.",
      );
      const v = kn * A[i][j];
      need(v !== 0, "답이 0입니다.");
      const at = pt(i + 1, j + 1);
      return {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [p, q, k, n, at],
        answer: `$${v}$`,
        steps: [
          row(
            `$A^2$의 $(1, 2)$ 성분 $${co(p)}a${cE(p)}b$와 $${k}A$의 $(1, 2)$ 성분 $${k * p}$가 같으므로 $a+b=${k}$이다.`,
            `$A^2$의 $(1, 2)$ 성분을 구했으나 $${k}A$의 성분과 견주지 못했다.`,
            [
              `$A^2$의 $(2, 1)$ 성분 $${co(q)}a${cE(q)}b$와 $${k * q}$를 견주어도 $a+b=${k}$이다.`,
              `${k}`,
            ],
            [
              `$${k}A$의 $(1, 2)$ 성분을 $${k}$로 보아 $a+b=${frT(k / p)}$로 놓았다.`,
              frT(k / p),
            ],
            `${k}`,
          ),
          row(
            `$A^2$의 $(1, 1)$ 성분 $a^2${sgn(p * q)}$와 $${co(k)}a$가 같으므로 $a^2${k ? `${k < 0 ? "+" : "-"}${co(Math.abs(k))}a` : ""}${sgn(p * q)}=0$, $${factorT(r1)}${factorT(r2)}=0$에서 $a=${r1}$ 또는 $a=${r2}$이다. $b=${k}-a$이므로 $a=${r1}$이면 $b=${r2}$, $a=${r2}$이면 $b=${r1}$이고, $a<b$이므로 $a=${a}$, $b=${b}$이다.`,
            `$a$에 관한 이차방정식을 세웠으나 $a<b$로 하나를 고르지 못했다.`,
            [
              `$b=${k}-a$를 $a<b$에 넣으면 $a<${frT(k / 2)}$이므로 두 근 가운데 $a=${a}$이고 $b=${b}$이다.`,
              `${a};${b}`,
            ],
            [
              `$a<b$를 쓰지 않고 큰 근을 골라 $a=${r2}$, $b=${r1}$로 놓았다.`,
              `${r2};${r1}`,
            ],
            `${a};${b}`,
          ),
          `이때 $A=${mat(A)}$이고 $A^2=${mat(mul(A, A))}=${k}A$로 나머지 성분도 맞는다.`,
          row(
            n === 3
              ? `$A^3=A^2A=${k}A^2=${k ** 2}A$이다. 그러므로 $A^3$의 $${at}$ 성분은 $${kn}${i ? "b" : "a"}=${kn}\\times ${wrap(A[i][j])}=${v}$이다.`
              : `$A^3=A^2A=${k}A^2=${k ** 2}A$이고, 이와 같이 $A$를 한 번 곱할 때마다 $${k}$배가 되므로 $A^{${n}}=${wrap(k)}^{${n - 1}}A=${kn}A$이다. 그러므로 $A^{${n}}$의 $${at}$ 성분은 $${kn}${i ? "b" : "a"}=${kn}\\times ${wrap(A[i][j])}=${v}$이다.`,
            n === 3
              ? `$A^3=${k}A^2$까지 구했다.`
              : `$A^3=${k ** 2}A$까지 구했다.`,
            [
              `$A^{${n}}=A^2${n - 2 === 1 ? "A" : `A^{${n - 2}}`}$로 묶어 $A^2=${k}A$를 거듭 넣어도 $A^{${n}}=${kn}A$이므로 성분은 $${v}$이다.`,
              `${v}`,
            ],
            [
              `$A^{${n}}=${wrap(k)}^{${n}}A$로 보아 $${k ** n * A[i][j]}$으로 놓았다.`,
              `${k ** n * A[i][j]}`,
            ],
            `${v}`,
          ),
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([p, q, k, n, place]) {
      const [i, j] = readPlace(place);
      need(i === j, "묻는 성분이 발문에 수로 적힌 자리입니다.");
      const A: SM = [
        [E("a"), E(p)],
        [E(q), E("b")],
      ];
      const kk = num(E(k));
      const A2 = mMul(A, A);
      // (1, 2) 성분: pa+pb=kp 에서 a+b
      const lin = minus(A2[0][1], E(`(${kk})(${p})`));
      const c0 = at2(lin, { a: 0, b: 0 });
      const [ca, cb] = [
        at2(lin, { a: 1, b: 0 }) - c0,
        at2(lin, { a: 0, b: 1 }) - c0,
      ];
      need(ca !== 0 && ca === cb, "a+b를 정할 수 없습니다.");
      const sum = -c0 / ca;
      const quad = put(minus(A2[0][0], E(`(${kk})a`)), "b", E(`${sum}-a`));
      const roots = quadRoots(quad, "a");
      const good = roots.filter((a) => a < sum - a);
      need(good.length === 1, "a<b인 근이 하나가 아닙니다.");
      const a = good[0];
      const b = sum - a;
      const An = A.map((r) => r.map((u) => at2(u, { a, b })));
      need(
        same(
          mul(An, An),
          An.map((r) => r.map((u) => kk * u)),
        ),
        "A^2=kA가 아닙니다.",
      );
      const v = pow(An, Number(n))[i][j];
      return res(v, [eq("a+b", sum)], [eq("a", a), eq("b", b)], [v]);
    },
  }),
  spec({
    key: "nilpotent-shift-power",
    format: "서술형",
    difficulty: "심화중",
    title: "제곱이 영행렬인 행렬에 단위행렬을 더한 행렬의 거듭제곱",
    ability: "problem_solving",
    plan: "A^2=O의 성분에서 a+b=0과 a^2을 구해 a>0으로 a를 정하고, (A+E)를 곱할 때마다 A의 계수가 1씩 커짐을 이용한다.",
    why: "a의 부호를 조건으로 고른 뒤, A^2=O를 써서 (A+E)의 거듭제곱을 되풀이해 줄이는 두 단계가 필요하다.",
    concepts: [2, 3, 4],
    pre: [EQUAL, SQUARE_ROOT, MATRIX_POWER],
    prompt: `행렬 $A=\\begin{pmatrix}a&@\\\\@&b\\end{pmatrix}$가 $A^2=O$를 만족시키고 $a>0$일 때, 행렬 $(A+E)^{@}$의 $@$ 성분을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 실수이고, $E$는 단위행렬, $O$는 영행렬이다.)`,
    args: [
      [4, -1, 10, [0, 1]],
      [-9, 1, 7, [0, 0]],
      [2, -8, 5, [1, 0]],
      [-1, 1, 12, [1, 1]],
      [3, -12, 6, [0, 0]],
    ] as [p: number, q: number, n: number, at: [number, number]][],
    make(p: number, q: number, n: number, [i, j]: [number, number]) {
      const a = Math.sqrt(-p * q);
      need(Number.isInteger(a) && a > 0, "a가 양의 정수가 아닙니다.");
      const A = [
        [a, p],
        [q, -a],
      ];
      need(isZero(mul(A, A)), "A^2이 영행렬이 아닙니다.");
      const R = A.map((r, x) => r.map((u, y) => n * u + (x === y ? 1 : 0)));
      need(
        same(
          R,
          pow(
            A.map((r, x) => r.map((u, y) => u + (x === y ? 1 : 0))),
            n,
          ),
        ),
        "거듭제곱이 맞지 않습니다.",
      );
      const v = R[i][j];
      const at = pt(i + 1, j + 1);
      const d = i === j ? 1 : 0;
      return {
        branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [p, q, n, at],
        answer: `$${v}$`,
        steps: [
          row(
            `$A^2$의 $(1, 2)$ 성분 $${co(p)}a${cE(p)}b$가 $0$이므로 $a+b=0$이다.`,
            `$A^2$의 $(1, 2)$ 성분을 구했으나 $0$과 견주지 못했다.`,
            [
              `$A^2$의 $(2, 1)$ 성분 $${co(q)}a${cE(q)}b$가 $0$인 것으로도 $a+b=0$이다.`,
              "0",
            ],
            [`$A^2=O$이면 $A=O$라고 보아 모든 성분을 $0$으로 놓았다.`, "A=O"],
            "0",
          ),
          row(
            `$A^2$의 $(1, 1)$ 성분 $a^2${sgn(p * q)}$가 $0$이므로 $a=${a}$ 또는 $a=${-a}$이고, $a>0$이므로 $a=${a}$, $b=${-a}$이다.`,
            `$a^2=${a * a}$까지 구했다.`,
            [
              `$b=-a$를 $(2, 2)$ 성분 $${q * p}+b^2=0$에 넣어 $a^2=${a * a}$을 얻고 $a>0$으로 고르면 $a=${a}$, $b=${-a}$이다.`,
              `${a};${-a}`,
            ],
            [`$a>0$을 쓰지 않고 $a=${-a}$, $b=${a}$로 놓았다.`, `${-a};${a}`],
            `${a};${-a}`,
          ),
          `이때 $A=${mat(A)}$이고, $A^2$의 네 성분이 모두 $0$이 되어 $A^2=O$이다.`,
          row(
            `$(A+E)^2=A^2+2A+E=2A+E$이고, $(A+E)^3=(2A+E)(A+E)=2A^2+3A+E=3A+E$이다. 이와 같이 $A+E$를 한 번 곱할 때마다 $A^2=O$이므로 $A$의 계수가 $1$씩 커지고 $(A+E)^{${n}}=${n}A+E$이다. 그러므로 $(A+E)^{${n}}$의 $${at}$ 성분은 $${n}\\times ${wrap(A[i][j])}${d ? "+1" : ""}=${v}$이다.`,
            `$(A+E)^2=2A+E$까지 구했다.`,
            [
              `$A+E=${mat(A.map((r, x) => r.map((u, y) => u + (x === y ? 1 : 0))))}$을 거듭 곱해도 $(A+E)^{${n}}=${mat(R)}$이므로 성분은 $${v}$이다.`,
              `${v}`,
            ],
            [`$(A+E)^{${n}}=A^{${n}}+E=E$로 보아 $${d}$로 놓았다.`, `${d}`],
            `${v}`,
          ),
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([p, q, n, place]) {
      const [i, j] = readPlace(place);
      const A: SM = [
        [E("a"), E(p)],
        [E(q), E("b")],
      ];
      const A2 = mMul(A, A);
      const [bA] = solve([put(A2[0][1], "a", exact(1))], ["b"]).map((u) =>
        num(rat(u)),
      );
      need(bA === -1, "a+b=0이 아닙니다.");
      const roots = quadRoots(put(A2[0][0], "b", E("-a")), "a").filter(
        (a) => a > 0,
      );
      need(roots.length === 1, "a>0인 근이 하나가 아닙니다.");
      const a = roots[0];
      const An = A.map((r) => r.map((u) => at2(u, { a, b: -a })));
      need(isZero(mul(An, An)), "A^2이 영행렬이 아닙니다.");
      const v = pow(
        An.map((r, x) => r.map((u, y) => u + (x === y ? 1 : 0))),
        Number(n),
      )[i][j];
      return res(v, [0], [eq("a", a), eq("b", -a)], [v]);
    },
  }),
];
