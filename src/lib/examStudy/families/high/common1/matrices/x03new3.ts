/**
 * HC10403 행렬의 곱셈 — 확장 판 x2의 새 유형 셋째 묶음(2026-12-25 이어받은 작업자).
 *
 * `x03new.ts`와 같은 기준이다. 유형마다 «결정적인 판단»이 하나씩 다르고, 한 유형은 열 문항까지다.
 * 곱의 정의만 쓴다. 단위행렬 · 교환법칙 · 결합법칙 · 분배법칙 · 영행렬(HC10404)과 역행렬 · 행렬식(과목 밖)은
 * 쓰지 않는다. 검산(check)은 발문의 글만 읽고 다른 길로 구한다.
 */
import { coef, eq, int, need, plus, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { reduce, re, im } from "../equations/check";
import { mMul, readM } from "./check";
import { row } from "./kit";
import { COMPLEX_TIMES, FACTOR, IDENTITY, MATRIX } from "./names";
import { draw, nonzero, span } from "./xkit34";

/* ── 기본 · 단답형: 복소수 성분의 두 행렬의 곱의 모든 성분의 합(HC10202와 엮음) ──────── */

type Cx = readonly [number, number];
type CM = readonly [readonly [Cx, Cx], readonly [Cx, Cx]];
const cMul = ([a, b]: Cx, [c, d]: Cx, sq = -1): Cx => [
  a * c + sq * b * d,
  a * d + b * c,
];
const cAdd = ([a, b]: Cx, [c, d]: Cx): Cx => [a + c, b + d];
/** 복소수의 표기: 3, -i, 2i, 1+i, 3-2i */
function cxT([a, b]: Cx): string {
  if (b === 0) return `${a}`;
  const ip = b === 1 ? "i" : b === -1 ? "-i" : `${b}i`;
  if (a === 0) return ip;
  return `${a}${b > 0 ? "+" : ""}${ip}`;
}
/** 곱하거나 더하는 자리의 복소수: 두 부분이 다 있거나 음수이면 괄호 */
const cxP = (z: Cx) =>
  (z[0] && z[1]) || z[0] < 0 || (!z[0] && z[1] < 0) ? `(${cxT(z)})` : cxT(z);
const cmT = (m: CM) =>
  `\\begin{pmatrix}${cxT(m[0][0])}&${cxT(m[0][1])}\\\\${cxT(m[1][0])}&${cxT(m[1][1])}\\end{pmatrix}`;
/** 곱 XY의 성분 (sq: i²으로 쓰는 값) */
const cmMul = (x: CM, y: CM, sq = -1): Cx[][] =>
  [0, 1].map((r) =>
    [0, 1].map((c) =>
      cAdd(cMul(x[r][0], y[0][c], sq), cMul(x[r][1], y[1][c], sq)),
    ),
  );
const cSum = (m: readonly (readonly Cx[])[]): Cx =>
  m.flat().reduce(cAdd, [0, 0] as Cx);
const CP_ASK = ["$a+b$", "$ab$"] as const;
const cpAns = ([p, q]: Cx, form: number) => (form ? p * q : p + q);
const cpT = (m: CM): CM => [
  [m[0][0], m[1][0]],
  [m[0][1], m[1][1]],
];
/** 잘못된 풀이로 구한 (a, b): i²을 1로 · 같은 자리끼리 곱함 · BA · A의 행과 B의 행을 곱함 */
function cpSlips(A: CM, B: CM): Record<string, Cx> {
  const had = [0, 1].map((r) => [0, 1].map((c) => cMul(A[r][c], B[r][c])));
  const rows = [0, 1].map((r) =>
    [0, 1].map((c) => cAdd(cMul(A[r][0], B[c][0]), cMul(A[r][1], B[c][1]))),
  );
  return {
    iSq: cSum(cmMul(A, B, 1)),
    had: cSum(had),
    ba: cSum(cmMul(B, A)),
    rows: cSum(rows),
  };
}
function cpItem(A: CM, B: CM, form: number) {
  const P = cmMul(A, B);
  const z = cSum(P);
  const v = cpAns(z, form);
  const name = ["(1, 1)", "(1, 2)", "(2, 1)", "(2, 2)"];
  const add = (u: Cx, w: Cx) => `${cxT(u)}+${cxP(w)}`;
  const lines = [0, 1].flatMap((r) =>
    [0, 1].map((c) => {
      const [u, w] = [cMul(A[r][0], B[0][c]), cMul(A[r][1], B[1][c])];
      return `$${name[r * 2 + c]}$ 성분은 $${cxP(A[r][0])}\\times ${cxP(B[0][c])}+${cxP(A[r][1])}\\times ${cxP(B[1][c])}=${add(u, w)}=${cxT(P[r][c])}$이다.`;
    }),
  );
  const flat = P.flat();
  const steps = [
    `$AB$의 성분은 $A$의 행과 $B$의 열을 차례로 곱하여 더한다. 복소수의 곱에서는 $i^2=-1$이다.`,
    ...lines,
    `$AB$의 모든 성분의 합은 $${flat.map((t, i) => (i ? cxP(t) : cxT(t))).join("+")}=${cxT(z)}$이므로 $a=${z[0]}$, $b=${z[1]}$이다.`,
    `따라서 ${CP_ASK[form]}의 값은 $${form ? `${z[0] < 0 ? `(${z[0]})` : z[0]}\\times ${z[1] < 0 ? `(${z[1]})` : z[1]}` : `${z[0]}${z[1] < 0 ? "" : "+"}${z[1]}`}=${v}$이다.`,
  ];
  return {
    branch: form ? "실수부분과 허수부분의 곱" : "실수부분과 허수부분의 합",
    form,
    slots: [cmT(A), cmT(B)],
    answer: `$${v}$`,
    steps,
  };
}
const CP_PROMPT = CP_ASK.map(
  (ask) =>
    `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 모든 성분의 합의 실수부분을 $a$, 허수부분을 $b$라 할 때, ${ask}의 값을 구하시오. (단, $i=\\sqrt{-1}$)`,
);
/** 0~48 → 실수부분 · 허수부분 -3~3 */
const cpCell = (k: number): Cx => [Math.floor(k / 7) - 3, (k % 7) - 3];
const complexProduct = spec({
  key: "complex-entry-product-sum",
  format: "단답형",
  difficulty: "기본",
  title: "복소수 성분의 두 행렬의 곱의 모든 성분의 합",
  ability: "calculation",
  plan: "곱의 정의대로 AB의 네 성분을 구하되 복소수의 곱에서 i²=-1로 바꾸어 정리하고, 네 성분을 더해 실수부분과 허수부분을 읽는다.",
  why: "행렬의 곱을 행과 열로 맞추어 구하면서 성분끼리의 곱이 복소수의 곱이라 i²을 -1로 바꾸어야 한다.",
  concepts: [1],
  pre: [COMPLEX_TIMES],
  prompt: CP_PROMPT,
  args: [],
  more: {
    domain:
      "성분의 실수부분 · 허수부분 -3~3, A와 B에 허수인 성분이 둘씩 이상, 0인 성분 없음, 묻는 식 둘(a+b · ab)",
    when: "i²을 1로 본 풀이 · 같은 자리끼리 곱한 풀이 · BA로 구한 풀이 · A의 행과 B의 행을 곱한 풀이가 모두 정답과 다르다. 어느 성분의 실수부분이나 허수부분을 1만큼 바꾸어도 답이 바뀐다.",
    branch: "실수부분과 허수부분의 합 / 실수부분과 허수부분의 곱",
    load: "답의 절댓값 2 이상 60 이하, 발문에 답과 같은 수가 없음",
    each: () =>
      draw(
        "x03n3-complex-product",
        60000,
        ...Array(8).fill(span(0, 48)),
        [0, 1],
      ).map((a) => {
        const c = a.slice(0, 8).map(cpCell);
        return [
          [
            [c[0], c[1]],
            [c[2], c[3]],
          ],
          [
            [c[4], c[5]],
            [c[6], c[7]],
          ],
          a[8],
        ] as [CM, CM, number];
      }),
    test: (A: CM, B: CM, form: number) => {
      const cells = [...A.flat(), ...B.flat()];
      if (cells.some(([p, q]) => !p && !q)) return "0인 성분";
      if (
        A.flat().filter((z) => z[1]).length < 2 ||
        B.flat().filter((z) => z[1]).length < 2
      )
        return "허수인 성분이 적음";
      const z = cSum(cmMul(A, B));
      if (!z[0] || !z[1]) return "합이 실수이거나 순허수";
      const v = cpAns(z, form);
      if (Math.abs(v) < 2 || Math.abs(v) > 60) return "답의 크기";
      const nums = cells.flatMap(([p, q]) => [Math.abs(p), Math.abs(q)]);
      if (nums.includes(Math.abs(v))) return "발문에 답";
      const w = cpSlips(A, B);
      if (Object.values(w).some((x) => cpAns(x, form) === v))
        return "빠뜨려도 정답";
      // 어느 성분의 한 부분을 1만큼 바꾸어도 답이 바뀐다.
      for (let m = 0; m < 2; m++)
        for (let r = 0; r < 2; r++)
          for (let c = 0; c < 2; c++)
            for (let part = 0; part < 2; part++)
              for (const t of [-1, 1]) {
                const M = [A, B].map((X) =>
                  X.map((row) => row.map((e) => [...e] as [number, number])),
                );
                M[m][r][c][part] += t;
                const next = cpAns(
                  cSum(cmMul(M[0] as unknown as CM, M[1] as unknown as CM)),
                  form,
                );
                if (next === v) return "쓰이지 않는 성분";
              }
      return false;
    },
    // 두 행렬에 u, u⁻¹(u=±1, ±i)을 곱한 것 · 켤레 · 한 행렬의 부호 · 전치하여 순서를 바꾼 것(BᵀAᵀ)은 같은 문항이다.
    same: (A: CM, B: CM, form: number) => {
      const units: Cx[] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ];
      const inv = (u: Cx): Cx => [u[0], -u[1]];
      const map = (m: CM, f: (z: Cx) => Cx): CM =>
        m.map((row) => row.map(f)) as unknown as CM;
      const keys: string[] = [];
      for (const [X, Y] of [
        [A, B],
        [cpT(B), cpT(A)],
      ] as [CM, CM][])
        for (const u of units)
          for (const s of [1, -1])
            for (const conj of [false, true]) {
              const f = (z: Cx): Cx => (conj ? [z[0], -z[1]] : z);
              const X2 = map(X, (z) => f(cMul(cMul(z, u), [s, 0])));
              const Y2 = map(Y, (z) => f(cMul(z, inv(u))));
              keys.push(JSON.stringify([X2, Y2]));
            }
      return [`cps:${form}:${keys.sort()[0]}`];
    },
    count: 10,
  },
  make: (A: CM, B: CM, form: number) => cpItem(A, B, form),
  check([a, b], form) {
    const [A, B] = [readM(String(a)), readM(String(b))];
    need(
      A.length === 2 &&
        A[0].length === 2 &&
        B.length === 2 &&
        B[0].length === 2,
      "행렬을 읽지 못했습니다.",
    );
    need(form === 0 || form === 1, "묻는 식을 읽지 못했습니다.");
    // 성분을 i의 식으로 곱한 뒤 i²을 -1로 낮추어 모두 더한다.
    const total = mMul(A, B)
      .flat()
      .reduce((s: Sum, t) => plus(s, t), new Map() as Sum);
    const z = reduce(total);
    const [p, q] = [int(re(z)), int(im(z))];
    return res(form ? p * q : p + q, [eq("a", p), eq("b", q)]);
  },
});

/* ── 심화하 · 서술형: 곱이 x에 대한 항등식인 두 행렬의 정수 성분(HC10107과 엮음) ──────── */

/**
 * A=(x, a; b, x), B=(x, c; d, x)이면 AB=(x²+ad, (a+c)x; (b+d)x, x²+bc).
 * AB=(x²+p, qx; rx, x²+s)가 항등식이면 ad=p, a+c=q, b+d=r, bc=s. c=q-a, d=r-b를 넣어 두 식을 빼면
 * ar-bq=p-s이고, 이를 다시 넣으면 qb²-(qr-p+s)b+sr=0=(b-b₀)(qb-m), m=sr/b₀. 다른 근 m/q가 정수가 아니어야
 * «정수» 조건이 해를 하나로 정한다. 묻는 값(form): a+d · b+c.
 * 검토 2026-12-25: ab · cd 를 물으면 전치해서 곱해도 정답이었다(a 와 b, c 와 d 가 자리를 바꾼다). a+d · b+c 는 곱하는 순서를
 * 바꾸면 서로 맞바뀌고, 전치하면 발문의 계수 a+c · b+d 가 되어 정답과 다르다.
 */
type IdArgs = [a: number, b: number, c: number, d: number, form: number];
const ID_ASK = ["$a+d$", "$b+c$"] as const;
/** 곱하는 순서를 바꾸어(BA) 세운 식의 정수 해로 구한 묻는 값들 */
function idSwapped(p: number, q: number, r: number, s: number, form: number) {
  return idSolve(s, q, r, p).map(([a, b, c, d]) => (form ? b + c : a + d));
}
/** 정수 조건을 쓰지 않고 다른 해(b=m/q)로 구한 묻는 값 */
function idOther(
  p: number,
  q: number,
  r: number,
  s: number,
  b0: number,
  form: number,
) {
  const b = (s * r) / b0 / q;
  const d = r - b;
  const a = p / d;
  const c = q - a;
  return form ? b + c : a + d;
}
const idTerm = (k: number, t: string) =>
  k === 1 ? t : k === -1 ? `-${t}` : `${k}${t}`;
const idConst = (k: number) => (k < 0 ? `${k}` : `+${k}`);
const idRhs = (p: number, q: number, r: number, s: number) =>
  `\\begin{pmatrix}x^2${idConst(p)}&${idTerm(q, "x")}\\\\${idTerm(r, "x")}&x^2${idConst(s)}\\end{pmatrix}`;
const idW = (k: number) => (k < 0 ? `(${k})` : `${k}`);
/** 이차식 qb²-Kb+L의 표기 */
function idQuad(q: number, K: number, L: number) {
  const mid =
    K === 0 ? "" : K > 0 ? `-${idTerm(K, "b")}` : `+${idTerm(-K, "b")}`;
  return `${idTerm(q, "b^2")}${mid}${L === 0 ? "" : idConst(L)}`;
}
/** 분수의 표기 m/q(약분, 부호는 앞) */
function idFrac(m: number, q: number) {
  const g = gcdN(Math.abs(m), Math.abs(q));
  let [u, v] = [m / g, q / g];
  if (v < 0) [u, v] = [-u, -v];
  return v === 1 ? `${u}` : `${u < 0 ? "-" : ""}\\dfrac{${Math.abs(u)}}{${v}}`;
}
const gcdN = (x: number, y: number): number => (y ? gcdN(y, x % y) : x);
function idItem(a: number, b: number, c: number, d: number, form: number) {
  const [p, q, r, s] = [a * d, a + c, b + d, b * c];
  const m = (s * r) / b;
  const v = form ? b + c : a + d;
  const K = q * r - p + s;
  const ab = `$AB=\\begin{pmatrix}x^2+ad&(a+c)x\\\\(b+d)x&x^2+bc\\end{pmatrix}$`;
  const ba = `$BA=\\begin{pmatrix}x^2+bc&(a+c)x\\\\(b+d)x&x^2+ad\\end{pmatrix}$`;
  const sys = `ad=${p};a+c=${q};b+d=${r};bc=${s}`;
  const steps = [
    row(
      `$AB$의 $(1, 1)$ 성분은 $x^2+ad$, $(2, 2)$ 성분은 $x^2+bc$이므로 ${ab}이다.`,
      `$AB$의 네 성분 가운데 일부만 바르게 구했다.`,
      [`$B$의 두 열에 $A$를 각각 곱하여 구해도 같다.`, "ad;a+c;b+d;bc"],
      [`곱하는 순서를 바꾸어 ${ba}로 구했다.`, "bc;a+c;b+d;ad"],
      "ad;a+c;b+d;bc",
    ),
    row(
      `항등식이므로 계수를 견주면 $ad=${p}$, $a+c=${q}$, $b+d=${r}$, $bc=${s}$이다.`,
      `계수를 견주어 네 식 가운데 일부만 세웠다.`,
      [`$x=0$, $x=1$을 넣어 견주어도 같다.`, sys],
      [
        `$x=0$만 넣어 $ad=${p}$, $bc=${s}$의 두 식만 세웠다.`,
        `ad=${p};bc=${s}`,
      ],
      sys,
    ),
    row(
      `$c=${q}-a$, $d=${r}-b$를 넣으면 $a(${r}-b)=${p}$, $b(${q}-a)=${s}$이고, 빼면 $${idTerm(r, "a")}${q < 0 ? "+" : "-"}${idTerm(Math.abs(q), "b")}=${p - s}$이다. 다시 넣으면 $${idQuad(q, K, s * r)}=0$, 즉 $(b${idConst(-b)})(${idTerm(q, "b")}${idConst(-m)})=0$이므로 $b=${b}$ 또는 $b=${idFrac(m, q)}$이다. $b$는 정수이므로 $b=${b}$이다.`,
      `이차방정식의 해를 바르게 고르지 못했거나, 정수의 순서쌍을 일부만 늘어놓았다.`,
      [
        `$a$에 대한 이차방정식을 풀거나, 곱이 $ad$, $bc$인 정수의 순서쌍을 빠짐없이 늘어놓아 골라도 같다.`,
        `${b}`,
      ],
      [
        `정수 조건을 쓰지 않고 $b=${idFrac(m, q)}$인 경우도 함께 답으로 두었다.`,
        `${b};${idFrac(m, q)}`,
      ],
      `${b}`,
    ),
    row(
      `$b=${b}$이면 $d=${r}-${idW(b)}=${d}$이고 $ad=${p}$에서 $a=${a}$, $c=${q}-${idW(a)}=${c}$이다. 즉 $a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$이고, $${form ? "b+c" : "a+d"}=${form ? `${b}+${idW(c)}` : `${a}+${idW(d)}`}=${v}$이다.`,
      `$a$, $b$, $c$, $d$ 가운데 일부를 구했으나 ${ID_ASK[form]}의 값을 바르게 구하지 못했다.`,
      [
        form
          ? `$bc=${s}$에서 $c$만 구해 $b$에 더해도 같다.`
          : `$a$, $d$만 구해 더해도 같다.`,
        `${v}`,
      ],
      form
        ? [
            `$c=${q}-a$를 $c=a-${idW(q)}$로 잘못 옮겨 $b+c=${b}+${idW(-c)}=${b - c}$로 구했다.`,
            `${b - c}`,
          ]
        : [
            `$d=${r}-b$를 $d=b-${idW(r)}$로 잘못 옮겨 $d=${-d}$, $a=${-a}$, $a+d=${-v}$로 구했다.`,
            `${-v}`,
          ],
      `${v}`,
    ),
    `따라서 ${ID_ASK[form]}의 값은 $${v}$이다.`,
  ];
  return {
    branch: form ? "b+c의 값" : "a+d의 값",
    form,
    slots: [idRhs(p, q, r, s)],
    answer: `$${v}$`,
    steps,
  };
}
const ID_PROMPT = ID_ASK.map(
  (ask) =>
    `두 행렬 $A=\\begin{pmatrix}x&a\\\\b&x\\end{pmatrix}$, $B=\\begin{pmatrix}x&c\\\\d&x\\end{pmatrix}$에 대하여 등식 $AB=@$가 $x$에 대한 항등식이다. $a$, $b$, $c$, $d$가 모두 정수일 때, ${ask}의 값을 구하고, 그 과정을 서술하시오.`,
);
/** 정수 a, b(±60)를 모두 대어 항등식의 해를 찾는다. */
function idSolve(p: number, q: number, r: number, s: number) {
  const out: [number, number, number, number][] = [];
  for (let a = -60; a <= 60; a++)
    for (let b = -60; b <= 60; b++) {
      const [c, d] = [q - a, r - b];
      if (a * d === p && b * c === s) out.push([a, b, c, d]);
    }
  return out;
}
const productIdentity = spec({
  key: "product-identity-integer-entries",
  format: "서술형",
  difficulty: "심화하",
  title: "곱이 x에 대한 항등식인 두 행렬의 정수 성분",
  ability: "problem_solving",
  plan: "곱의 정의대로 AB를 구하고, 항등식이므로 성분마다 계수를 견주어 네 식을 세운 뒤, 두 문자를 없애 이차방정식을 풀고 정수 조건으로 해를 고른다.",
  why: "항등식의 뜻으로 성분마다 계수를 견주어야 네 식이 나오고, 그 식을 풀면 해가 둘이라 정수 조건으로 하나를 골라야 한다.",
  concepts: [1],
  pre: [IDENTITY, FACTOR],
  prompt: ID_PROMPT,
  args: [],
  more: {
    domain:
      "a, b, c, d ±1~6, a+c · b+d · ad · bc가 0이 아니고 ad≠bc, a≠b · c≠d, 다른 해의 b는 정수가 아님, 묻는 값 둘(a+d · b+c)",
    when: "a+d≠b+c 이고, 곱하는 순서를 바꾼 풀이 · 전치한 풀이(a+c · b+d) · 정수 조건을 빼고 다른 해로 구한 값 · 넷째 기준의 흔한 오류가 모두 정답과 다르다. 정수 해는 하나뿐이다.",
    branch: "a+d의 값 / b+c의 값",
    load: "답의 절댓값 1 이상 12 이하, 발문에 답과 같은 수가 없음",
    each: () =>
      draw(
        "x03n3-product-identity",
        20000,
        nonzero(6),
        nonzero(6),
        nonzero(6),
        nonzero(6),
        [0, 1],
      ).map((x) => x as IdArgs),
    test: (a: number, b: number, c: number, d: number, form: number) => {
      const [p, q, r, s] = [a * d, a + c, b + d, b * c];
      if (!q || !r || p === s) return "0인 계수 · 대각선이 같음";
      if (a === b || c === d) return "전치해도 같은 문자";
      const m = (s * r) / b;
      if (!Number.isInteger(m) || Number.isInteger(m / q))
        return "다른 해도 정수";
      const v = form ? b + c : a + d;
      if (Math.abs(v) < 1 || Math.abs(v) > 12) return "답의 크기";
      if (a + d === b + c) return "두 묻는 값이 같음";
      if (idSwapped(p, q, r, s, form).includes(v))
        return "순서를 바꾸어도 정답";
      if (Math.abs(idOther(p, q, r, s, b, form) - v) < 1e-9)
        return "다른 해로도 정답";
      if ([p, q, r, s, 2].some((t) => Math.abs(t) === Math.abs(v)))
        return "발문에 답";
      if (!Number.isInteger(p / d) || p / d !== a) return "a를 다시 구함";
      const sol = idSolve(p, q, r, s);
      if (sol.length !== 1) return "정수 해가 하나가 아님";
      return false;
    },
    // (a, b, c, d)를 (c, d, a, b)로 바꾸면(A 와 B 를 맞바꿈) b+c를 묻는 문항이 a+d를 묻는 문항이 된다. 네 문자의 부호를
    // 모두 바꾸거나 (d, c, b, a)로 바꾼 것(양변을 전치해 BᵀAᵀ 를 새 AB 로 읽음 — 묻는 값은 그대로)도 같은 문항이다.
    same: (a: number, b: number, c: number, d: number, form: number) => {
      const base = form ? [c, d, a, b] : [a, b, c, d];
      const keys: string[] = [];
      for (const [w, x, y, z] of [base, [base[3], base[2], base[1], base[0]]])
        for (const t of [1, -1])
          keys.push([w * t, x * t, y * t, z * t].join(","));
      return [`pid:${keys.sort()[0]}`];
    },
    count: 10,
  },
  make: (a: number, b: number, c: number, d: number, form: number) =>
    idItem(a, b, c, d, form),
  check([rhs], form) {
    const R = readM(String(rhs));
    need(R.length === 2 && R[0].length === 2, "행렬을 읽지 못했습니다.");
    need(form === 0 || form === 1, "묻는 값을 읽지 못했습니다.");
    const k = (t: Sum, e: number) => int(coef(t, "x", e));
    need(
      k(R[0][0], 2) === 1 &&
        k(R[1][1], 2) === 1 &&
        k(R[0][1], 2) === 0 &&
        k(R[1][0], 2) === 0,
      "이차항이 맞지 않습니다.",
    );
    // AB=(x²+ad, (a+c)x; (b+d)x, x²+bc)와 성분마다 견주어 정수 해를 모두 대어 본다.
    const p = k(R[0][0], 0);
    const [q, r, s] = [k(R[0][1], 1), k(R[1][0], 1), k(R[1][1], 0)];
    need(
      k(R[0][0], 1) === 0 &&
        k(R[1][1], 1) === 0 &&
        k(R[0][1], 0) === 0 &&
        k(R[1][0], 0) === 0,
      "일차항 · 상수항이 맞지 않습니다.",
    );
    const sol = idSolve(p, q, r, s);
    need(sol.length === 1, "정수 해가 하나가 아닙니다.");
    const [a, b, c, d] = sol[0];
    // 채점 줄마다의 중간값: 글자 성분의 곱 · 계수 비교 · 정수인 b · 나머지 세 문자
    const P = mMul(
      readM("\\begin{pmatrix}x&a\\\\b&x\\end{pmatrix}"),
      readM("\\begin{pmatrix}x&c\\\\d&x\\end{pmatrix}"),
    );
    return res(
      form ? b + c : a + d,
      [eq("", P[0][0]), eq("", P[1][1])],
      [eq("ad", p), eq("bc", s)],
      [eq("b", b)],
      [eq("a", a), eq("c", c), eq("d", d)],
    );
  },
});

/* ── 기본 · 서술형: A²을 잘못 구한 풀이를 찾아 고치기 ─────────────────────────── */

/**
 * A=(a, b; c, d)의 A²을 잘못 구한 풀이(e): 0 성분마다 제곱 · 1 행끼리 곱함(AAᵀ) · 2 열끼리 곱함(AᵀA).
 * 바른 A²의 모든 성분의 합 = (a+c)(a+b)+(b+d)(c+d).
 */
type Q4 = readonly [number, number, number, number];
const fxW = (k: number) => (k < 0 ? `(${k})` : `${k}`);
const fxSq = ([a, b, c, d]: Q4): Q4 => [
  a * a + b * c,
  a * b + b * d,
  c * a + d * c,
  c * b + d * d,
];
/** 잘못된 풀이의 네 성분과 그 계산 */
function fxWrong([a, b, c, d]: Q4, e: number): { v: Q4; t: string[] } {
  if (e === 0)
    return {
      v: [a * a, b * b, c * c, d * d],
      t: [a, b, c, d].map((x) => `${fxW(x)}^2`),
    };
  const [p, q] =
    e === 1
      ? [
          [a, b],
          [c, d],
        ]
      : [
          [a, c],
          [b, d],
        ];
  const dot = (x: number[], y: number[]) =>
    [
      x[0] * y[0] + x[1] * y[1],
      `${fxW(x[0])}\\times ${fxW(y[0])}+${fxW(x[1])}\\times ${fxW(y[1])}`,
    ] as const;
  const cells = [dot(p, p), dot(p, q), dot(q, p), dot(q, q)];
  return {
    v: cells.map((x) => x[0]) as unknown as Q4,
    t: cells.map((x) => x[1]),
  };
}
const fxM = (v: readonly (string | number)[]) =>
  `\\begin{pmatrix}${v[0]}&${v[1]}\\\\${v[2]}&${v[3]}\\end{pmatrix}`;
const FX_WHY = [
  "각 성분을 제곱하여 $A^2$을 구하였다",
  "$A$의 제$i$행과 제$j$행을 곱하여 더한 것을 $(i, j)$ 성분으로 보았다",
  "$A$의 제$i$열과 제$j$열을 곱하여 더한 것을 $(i, j)$ 성분으로 보았다",
];
const fxSum = (v: Q4) => v[0] + v[1] + v[2] + v[3];
function fxItem(A: Q4, e: number) {
  const [a, b, c, d] = A;
  const P = fxSq(A);
  const W = fxWrong(A, e);
  const s = fxSum(P);
  const tr = [
    `${fxW(a)}\\times ${fxW(a)}+${fxW(b)}\\times ${fxW(c)}`,
    `${fxW(a)}\\times ${fxW(b)}+${fxW(b)}\\times ${fxW(d)}`,
    `${fxW(c)}\\times ${fxW(a)}+${fxW(d)}\\times ${fxW(c)}`,
    `${fxW(c)}\\times ${fxW(b)}+${fxW(d)}\\times ${fxW(d)}`,
  ];
  const name = ["(1, 1)", "(1, 2)", "(2, 1)", "(2, 2)"];
  const sumT = (v: Q4) =>
    v.map((x, i) => (i && x < 0 ? `(${x})` : `${x}`)).join("+");
  const steps = [
    `$A$는 $2\\times 2$ 행렬이므로 $A^2=AA$를 계산할 수 있고 $A^2$도 $2\\times 2$ 행렬이다.`,
    row(
      `학생의 $(1, 2)$ 성분은 $${W.t[1]}=${W.v[1]}$로 계산한 것이므로 이 학생은 ${FX_WHY[e]}. $A^2=AA$이므로 $(i, j)$ 성분은 앞의 $A$의 제$i$행과 뒤의 $A$의 제$j$열을 곱하여 더해야 한다. 예를 들어 $(1, 2)$ 성분은 $${tr[1]}=${P[1]}$이다.`,
      `잘못된 곳은 찾았으나 바른 계산 방법을 쓰지 못했다.`,
      [`$(1, 2)$ 성분 대신 다른 성분으로 잘못된 점을 보여도 같다.`, "행과 열"],
      [`주어진 풀이를 그대로 맞다고 보았다.`, "맞음"],
      "행과 열",
    ),
    row(
      `바르게 구하면 ${name.map((n, i) => `$${n}$ 성분은 $${tr[i]}=${P[i]}$`).join(", ")}이므로 $A^2=${fxM(P)}$이다.`,
      `$A^2$의 네 성분 가운데 일부만 바르게 구했다.`,
      [
        `$A$에 $A$의 제$1$열과 제$2$열을 각각 곱하여 두 열을 구해도 같다. 성분의 합만 구할 때는 $A$의 열의 합과 행의 합을 바르게 구해 성분의 합을 얻는 식 $${fxW(a + c)}\\times ${fxW(a + b)}+${fxW(b + d)}\\times ${fxW(c + d)}$를 세워도 같다.`,
        P.join(";"),
      ],
      // 검토 2026-12-25: 학생의 풀이를 맞다고 본 실수는 기준 1 에만 둔다. 이 단계에서 새로 생기는 실수(한 항 빠뜨림)를 적는다.
      [
        `$(2, 2)$ 성분에서 $${fxW(c)}\\times ${fxW(b)}$를 빠뜨려 $${fxW(d)}\\times ${fxW(d)}=${d * d}$로 두었다.`,
        [P[0], P[1], P[2], d * d].join(";"),
      ],
      P.join(";"),
    ),
    row(
      `$A^2$의 모든 성분의 합은 $${sumT(P)}=${s}$이다.`,
      `네 성분을 더하는 계산을 마치지 못했다.`,
      [
        `$A$의 열의 합과 행의 합으로 $${fxW(a + c)}\\times ${fxW(a + b)}+${fxW(b + d)}\\times ${fxW(c + d)}=${s}$로 구해도 같다.`,
        `${s}`,
      ],
      P[1] + P[2] !== 0
        ? [
            `두 대각선 성분만 더하여 $${P[0]}+${fxW(P[3])}=${P[0] + P[3]}$로 구했다.`,
            `${P[0] + P[3]}`,
          ]
        : [
            `$(1, 2)$ 성분을 빠뜨리고 세 성분만 더하여 $${s - P[1]}$로 구했다.`,
            `${s - P[1]}`,
          ],
      `${s}`,
    ),
    `따라서 $A^2$의 모든 성분의 합은 $${s}$이다.`,
  ];
  return {
    branch: ["성분마다 제곱", "행끼리 곱함", "열끼리 곱함"][e],
    // 학생이 구한 값만 보인다(값에서 잘못된 계산 방법을 찾아내게 한다 · 식의 행렬은 지면 폭을 넘는다).
    slots: [fxM(A), fxM(W.v)],
    answer: `$${s}$`,
    steps,
  };
}
const fixSquare = spec({
  key: "wrong-square-fix",
  format: "서술형",
  difficulty: "기본",
  title: "행렬의 제곱을 잘못 구한 풀이를 찾아 고치기",
  ability: "understanding",
  plan: "학생이 구한 성분의 값이 어떤 짝의 곱에서 나왔는지 찾아 곱의 정의(앞 행렬의 행과 뒤 행렬의 열)와 견주어 잘못을 찾은 뒤, A²을 바르게 구해 성분을 더한다.",
  why: "A²=AA를 곱의 정의대로 행과 열을 맞추어 구해야 하고, 성분마다 제곱하거나 행끼리 · 열끼리 곱한 풀이가 왜 틀렸는지 말할 수 있어야 한다.",
  concepts: [1],
  pre: [MATRIX],
  prompt: `어떤 학생이 행렬 $A=@$에 대하여 $A^2=@$로 계산하였다. 이 학생의 계산에서 잘못된 점을 쓰고, $A^2$의 모든 성분의 합을 바르게 구하는 과정을 서술하시오.`,
  idle: {
    slots: [1],
    why: "둘째 자리는 잘못된 풀이를 보여 주는 글이라 답은 첫째 자리의 행렬만으로 정해진다.",
  },
  args: [],
  more: {
    domain:
      "A의 성분 ±1~5(0은 쓰지 않는다), 잘못된 풀이 셋(성분마다 제곱 · 행끼리 · 열끼리)",
    when: "잘못된 풀이의 (1, 2) 성분과 모든 성분의 합이 바른 값과 다르다. 어느 성분을 1만큼 바꾸어도 답이 바뀐다.",
    branch: "성분마다 제곱 / 행끼리 곱함 / 열끼리 곱함",
    load: "답의 절댓값 2 이상 80 이하, 발문에 답과 같은 수가 없음",
    each: () =>
      draw(
        "x03n3-wrong-square",
        20000,
        nonzero(5),
        nonzero(5),
        nonzero(5),
        nonzero(5),
        [0, 1, 2],
      ).map(([a, b, c, d, e]) => [[a, b, c, d] as Q4, e] as [Q4, number]),
    test: (A: Q4, e: number) => {
      const P = fxSq(A);
      const W = fxWrong(A, e);
      const s = fxSum(P);
      if (Math.abs(s) < 2 || Math.abs(s) > 80) return "답의 크기";
      const [a, b, c, d] = A;
      if ([...P, ...W.v, a + c, a + b, b + d, c + d].includes(0))
        return "0을 더하는 줄";
      if (W.v[1] === P[1] || fxSum(W.v) === s) return "틀린 풀이도 같음";
      if (W.v.every((x, i) => x === P[i])) return "틀린 풀이가 맞음";
      // 값만 보고 잘못된 방법을 하나로 가려낼 수 있어야 한다.
      for (const f of [0, 1, 2])
        if (f !== e && fxWrong(A, f).v.every((x, i) => x === W.v[i]))
          return "다른 잘못과 같은 값";
      if ([...A, ...W.v, 2].some((x) => Math.abs(x) === Math.abs(s)))
        return "발문에 답";
      for (let i = 0; i < 4; i++)
        for (const t of [-1, 1]) {
          const B = A.map((x, j) => (j === i ? x + t : x)) as unknown as Q4;
          if (fxSum(fxSq(B)) === s) return "쓰이지 않는 성분";
        }
      return false;
    },
    // 부호를 모두 바꾼 것 · 두 행과 두 열을 함께 바꾼 것은 A²의 성분의 합이 같다. 전치하면 행끼리와 열끼리가 바뀐다.
    same: (A: Q4, e: number) => {
      const [a, b, c, d] = A;
      const keys: string[] = [];
      for (const [m, f] of [
        [[a, b, c, d], e],
        [[d, c, b, a], e],
        [[a, c, b, d], e === 0 ? 0 : 3 - e],
        [[d, b, c, a], e === 0 ? 0 : 3 - e],
      ] as [number[], number][])
        for (const t of [1, -1])
          keys.push(`${f}:${m.map((x) => x * t).join(",")}`);
      return [`fxs:${keys.sort()[0]}`];
    },
    count: 10,
  },
  make: (A: Q4, e: number) => fxItem(A, e),
  check([m]) {
    const A = readM(String(m));
    need(A.length === 2 && A[0].length === 2, "행렬을 읽지 못했습니다.");
    // A²을 곱의 정의대로 한 번 곱한다.
    const P = mMul(A, A)
      .flat()
      .map((t) => int(t));
    const s = P[0] + P[1] + P[2] + P[3];
    return res(
      s,
      [eq("", P[1])],
      P.map((v) => eq("", v)),
      [eq("", s)],
    );
  },
});

export const x03new3: HighSpec[] = [complexProduct, productIdentity, fixSquare];
