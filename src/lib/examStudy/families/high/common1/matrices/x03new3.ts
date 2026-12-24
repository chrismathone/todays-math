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
import { COMPLEX_TIMES, FACTOR, IDENTITY } from "./names";
import { draw, nonzero, span } from "./xkit";

/* ── 기본 · 단답형: 복소수 성분의 두 행렬의 곱의 모든 성분의 합(HC10202와 엮음) ──────── */

type Cx = readonly [number, number];
type CM = readonly [readonly [Cx, Cx], readonly [Cx, Cx]];
const cMul = ([a, b]: Cx, [c, d]: Cx, sq = -1): Cx => [a * c + sq * b * d, a * d + b * c];
const cAdd = ([a, b]: Cx, [c, d]: Cx): Cx => [a + c, b + d];
/** 복소수의 표기: 3, -i, 2i, 1+i, 3-2i */
function cxT([a, b]: Cx): string {
  if (b === 0) return `${a}`;
  const ip = b === 1 ? "i" : b === -1 ? "-i" : `${b}i`;
  if (a === 0) return ip;
  return `${a}${b > 0 ? "+" : ""}${ip}`;
}
/** 곱하거나 더하는 자리의 복소수: 두 부분이 다 있거나 음수이면 괄호 */
const cxP = (z: Cx) => (z[0] && z[1]) || z[0] < 0 || (!z[0] && z[1] < 0) ? `(${cxT(z)})` : cxT(z);
const cmT = (m: CM) => `\\begin{pmatrix}${cxT(m[0][0])}&${cxT(m[0][1])}\\\\${cxT(m[1][0])}&${cxT(m[1][1])}\\end{pmatrix}`;
/** 곱 XY의 성분 (sq: i²으로 쓰는 값) */
const cmMul = (x: CM, y: CM, sq = -1): Cx[][] =>
  [0, 1].map((r) => [0, 1].map((c) => cAdd(cMul(x[r][0], y[0][c], sq), cMul(x[r][1], y[1][c], sq))));
const cSum = (m: readonly (readonly Cx[])[]): Cx => m.flat().reduce(cAdd, [0, 0] as Cx);
const CP_ASK = ["$a+b$", "$ab$"] as const;
const cpAns = ([p, q]: Cx, form: number) => (form ? p * q : p + q);
const cpT = (m: CM): CM => [
  [m[0][0], m[1][0]],
  [m[0][1], m[1][1]],
];
/** 잘못된 풀이로 구한 (a, b): i²을 1로 · 같은 자리끼리 곱함 · BA · A의 행과 B의 행을 곱함 */
function cpSlips(A: CM, B: CM): Record<string, Cx> {
  const had = [0, 1].map((r) => [0, 1].map((c) => cMul(A[r][c], B[r][c])));
  const rows = [0, 1].map((r) => [0, 1].map((c) => cAdd(cMul(A[r][0], B[c][0]), cMul(A[r][1], B[c][1]))));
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
    domain: "성분의 실수부분 · 허수부분 -3~3, A와 B에 허수인 성분이 둘씩 이상, 0인 성분 없음, 묻는 식 둘(a+b · ab)",
    when: "i²을 1로 본 풀이 · 같은 자리끼리 곱한 풀이 · BA로 구한 풀이 · A의 행과 B의 행을 곱한 풀이가 모두 정답과 다르다. 어느 성분의 실수부분이나 허수부분을 1만큼 바꾸어도 답이 바뀐다.",
    branch: "실수부분과 허수부분의 합 / 실수부분과 허수부분의 곱",
    load: "답의 절댓값 2 이상 60 이하, 발문에 답과 같은 수가 없음",
    each: () =>
      draw("x03n3-complex-product", 60000, ...Array(8).fill(span(0, 48)), [0, 1]).map((a) => {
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
      if (A.flat().filter((z) => z[1]).length < 2 || B.flat().filter((z) => z[1]).length < 2) return "허수인 성분이 적음";
      const z = cSum(cmMul(A, B));
      if (!z[0] || !z[1]) return "합이 실수이거나 순허수";
      const v = cpAns(z, form);
      if (Math.abs(v) < 2 || Math.abs(v) > 60) return "답의 크기";
      const nums = cells.flatMap(([p, q]) => [Math.abs(p), Math.abs(q)]);
      if (nums.includes(Math.abs(v))) return "발문에 답";
      const w = cpSlips(A, B);
      if (Object.values(w).some((x) => cpAns(x, form) === v)) return "빠뜨려도 정답";
      // 어느 성분의 한 부분을 1만큼 바꾸어도 답이 바뀐다.
      for (let m = 0; m < 2; m++)
        for (let r = 0; r < 2; r++)
          for (let c = 0; c < 2; c++)
            for (let part = 0; part < 2; part++)
              for (const t of [-1, 1]) {
                const M = [A, B].map((X) => X.map((row) => row.map((e) => [...e] as [number, number])));
                M[m][r][c][part] += t;
                const next = cpAns(cSum(cmMul(M[0] as unknown as CM, M[1] as unknown as CM)), form);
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
      const map = (m: CM, f: (z: Cx) => Cx): CM => m.map((row) => row.map(f)) as unknown as CM;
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
    need(A.length === 2 && A[0].length === 2 && B.length === 2 && B[0].length === 2, "행렬을 읽지 못했습니다.");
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
 * «정수» 조건이 해를 하나로 정한다. 묻는 값(form): ab · cd.
 */
type IdArgs = [a: number, b: number, c: number, d: number, form: number];
const ID_ASK = ["$ab$", "$cd$"] as const;
const idTerm = (k: number, t: string) => (k === 1 ? t : k === -1 ? `-${t}` : `${k}${t}`);
const idConst = (k: number) => (k < 0 ? `${k}` : `+${k}`);
const idRhs = (p: number, q: number, r: number, s: number) =>
  `\\begin{pmatrix}x^2${idConst(p)}&${idTerm(q, "x")}\\\\${idTerm(r, "x")}&x^2${idConst(s)}\\end{pmatrix}`;
const idW = (k: number) => (k < 0 ? `(${k})` : `${k}`);
/** 이차식 qb²-Kb+L의 표기 */
function idQuad(q: number, K: number, L: number) {
  const mid = K === 0 ? "" : K > 0 ? `-${idTerm(K, "b")}` : `+${idTerm(-K, "b")}`;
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
  const v = form ? c * d : a * b;
  const K = q * r - p + s;
  const ab = `$AB=\\begin{pmatrix}x^2+ad&(a+c)x\\\\(b+d)x&x^2+bc\\end{pmatrix}$`;
  const ba = `$BA=\\begin{pmatrix}x^2+bc&(a+c)x\\\\(b+d)x&x^2+ad\\end{pmatrix}$`;
  const sys = `ad=${p};a+c=${q};b+d=${r};bc=${s}`;
  const steps = [
    row(
      `$AB$의 $(1, 1)$ 성분은 $x\\times x+a\\times d=x^2+ad$, $(1, 2)$ 성분은 $x\\times c+a\\times x=(a+c)x$, $(2, 1)$ 성분은 $b\\times x+x\\times d=(b+d)x$, $(2, 2)$ 성분은 $b\\times c+x\\times x=x^2+bc$이므로 ${ab}이다.`,
      `$AB$의 네 성분 가운데 일부만 바르게 구했다.`,
      [`$A$에 $B$의 제$1$열과 제$2$열을 각각 곱하여 $AB$의 두 열을 구해도 ${ab}이다.`, "ad;a+c;b+d;bc"],
      [`곱하는 순서를 바꾸어 ${ba}로 구했다.`, "bc;a+c;b+d;ad"],
      "ad;a+c;b+d;bc",
    ),
    row(
      `등식이 $x$에 대한 항등식이므로 성분마다 같은 차수의 항의 계수를 견주면 $ad=${p}$, $a+c=${q}$, $b+d=${r}$, $bc=${s}$이다.`,
      `계수를 견주어 네 식 가운데 일부만 세웠다.`,
      [`항등식은 모든 $x$에서 성립하므로 $x=0$과 $x=1$을 넣어 견주어도 같은 네 식을 얻는다.`, sys],
      [`$x=0$만 넣어 $ad=${p}$, $bc=${s}$의 두 식만 세웠다.`, `ad=${p};bc=${s}`],
      sys,
    ),
    row(
      `$c=${q}-a$, $d=${r}-b$를 넣으면 $a(${r}-b)=${p}$, $b(${q}-a)=${s}$이고, 두 식을 빼면 $${idTerm(r, "a")}${q < 0 ? "+" : "-"}${idTerm(Math.abs(q), "b")}=${p - s}$이다. 이를 정리하여 넣으면 $${idQuad(q, K, s * r)}=0$, 즉 $(b${idConst(-b)})(${idTerm(q, "b")}${idConst(-m)})=0$이므로 $b=${b}$ 또는 $b=${idFrac(m, q)}$이다. $b$는 정수이므로 $b=${b}$이다.`,
      `$b$에 대한 이차방정식을 세웠으나 해를 바르게 고르지 못했다.`,
      [`$a$를 먼저 남겨 $a$에 대한 이차방정식을 풀고 정수인 해를 골라도 $a=${a}$, $b=${b}$이다.`, `${b}`],
      [`정수 조건을 쓰지 않고 $b=${idFrac(m, q)}$인 경우도 함께 답으로 두었다.`, `${b};${idFrac(m, q)}`],
      `${b}`,
    ),
    row(
      `$b=${b}$이면 $d=${r}-${idW(b)}=${d}$이고 $ad=${p}$에서 $a=${a}$, $c=${q}-${idW(a)}=${c}$이다. 즉 $a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$이고, $${form ? "cd" : "ab"}=${idW(form ? c : a)}\\times ${idW(form ? d : b)}=${v}$이다.`,
      `$a$, $b$, $c$, $d$를 구했으나 ${ID_ASK[form]}의 값을 바르게 구하지 못했다.`,
      [
        form
          ? `$d=${r}-b$이므로 $cd=c(${r}-b)=${idTerm(r, "c")}-bc=${idTerm(r, "c")}${idConst(-s)}$에 $c=${c}$를 넣어도 $${r * c}${idConst(-s)}=${v}$이다.`
          : `$b=${r}-d$이므로 $ab=a(${r}-d)=${idTerm(r, "a")}-ad=${idTerm(r, "a")}${idConst(-p)}$에 $a=${a}$를 넣어도 $${r * a}${idConst(-p)}=${v}$이다.`,
        `${v}`,
      ],
      [`곱하는 순서를 바꾼 풀이대로 ${form ? "$ab$" : "$cd$"}의 값 $${form ? a * b : c * d}$를 답으로 썼다.`, `${form ? a * b : c * d}`],
      `${v}`,
    ),
    `따라서 ${ID_ASK[form]}의 값은 $${v}$이다.`,
  ];
  return {
    branch: form ? "cd의 값" : "ab의 값",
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
    domain: "a, b, c, d ±1~6, a+c · b+d · ad · bc가 0이 아니고 ad≠bc, 다른 해의 b는 정수가 아님, 묻는 값 둘(ab · cd)",
    when: "곱하는 순서를 바꾼 풀이가 정답과 다른 값을 내고(ab≠cd), 정수 조건을 빼면 해가 둘이다. 정수 해는 하나뿐이다.",
    branch: "ab의 값 / cd의 값",
    load: "답의 절댓값 2 이상 36 이하, 발문에 답과 같은 수가 없음",
    each: () =>
      draw("x03n3-product-identity", 20000, nonzero(6), nonzero(6), nonzero(6), nonzero(6), [0, 1]).map((x) => x as IdArgs),
    test: (a: number, b: number, c: number, d: number, form: number) => {
      const [p, q, r, s] = [a * d, a + c, b + d, b * c];
      if (!q || !r || p === s) return "0인 계수 · 대각선이 같음";
      const m = (s * r) / b;
      if (!Number.isInteger(m) || Number.isInteger(m / q)) return "다른 해도 정수";
      const v = form ? c * d : a * b;
      if (Math.abs(v) < 2 || Math.abs(v) > 36) return "답의 크기";
      if (a * b === c * d) return "순서를 바꾸어도 정답";
      if ([p, q, r, s, 2].some((t) => Math.abs(t) === Math.abs(v))) return "발문에 답";
      if (!Number.isInteger(p / d) || p / d !== a) return "a를 다시 구함";
      const sol = idSolve(p, q, r, s);
      if (sol.length !== 1) return "정수 해가 하나가 아님";
      return false;
    },
    // (a, b, c, d)를 (c, d, a, b)로 바꾸면 cd를 묻는 문항이 ab를 묻는 문항이 된다. 네 문자의 부호를 모두 바꾸거나
    // (b, a, d, c)로 바꾼 것(전치)도 같은 문항이다.
    same: (a: number, b: number, c: number, d: number, form: number) => {
      const base = form ? [c, d, a, b] : [a, b, c, d];
      const keys: string[] = [];
      for (const [w, x, y, z] of [base, [base[1], base[0], base[3], base[2]]])
        for (const t of [1, -1]) keys.push([w * t, x * t, y * t, z * t].join(","));
      return [`pid:${keys.sort()[0]}`];
    },
    count: 10,
  },
  make: (a: number, b: number, c: number, d: number, form: number) => idItem(a, b, c, d, form),
  check([rhs], form) {
    const R = readM(String(rhs));
    need(R.length === 2 && R[0].length === 2, "행렬을 읽지 못했습니다.");
    need(form === 0 || form === 1, "묻는 값을 읽지 못했습니다.");
    const k = (t: Sum, e: number) => int(coef(t, "x", e));
    need(k(R[0][0], 2) === 1 && k(R[1][1], 2) === 1 && k(R[0][1], 2) === 0 && k(R[1][0], 2) === 0, "이차항이 맞지 않습니다.");
    // AB=(x²+ad, (a+c)x; (b+d)x, x²+bc)와 성분마다 견주어 정수 해를 모두 대어 본다.
    const p = k(R[0][0], 0);
    const [q, r, s] = [k(R[0][1], 1), k(R[1][0], 1), k(R[1][1], 0)];
    need(k(R[0][0], 1) === 0 && k(R[1][1], 1) === 0 && k(R[0][1], 0) === 0 && k(R[1][0], 0) === 0, "일차항 · 상수항이 맞지 않습니다.");
    const sol = idSolve(p, q, r, s);
    need(sol.length === 1, "정수 해가 하나가 아닙니다.");
    const [a, b, c, d] = sol[0];
    // 채점 줄마다의 중간값: 글자 성분의 곱 · 계수 비교 · 정수인 b · 나머지 세 문자
    const P = mMul(readM("\\begin{pmatrix}x&a\\\\b&x\\end{pmatrix}"), readM("\\begin{pmatrix}x&c\\\\d&x\\end{pmatrix}"));
    return res(
      form ? c * d : a * b,
      [eq("", P[0][0]), eq("", P[1][1])],
      [eq("ad", p), eq("bc", s)],
      [eq("b", b)],
      [eq("a", a), eq("c", c), eq("d", d)],
    );
  },
});

export const x03new3: HighSpec[] = [complexProduct, productIdentity];
