/**
 * HC10404 행렬의 곱셈의 성질 — 심화상.
 *
 * 판단이 둘 이상 겹치게 했다. 교환법칙이 성립하는지를 가린 뒤 거듭제곱을 줄이거나, 조건에서 성분을 정한 뒤
 * 거듭제곱의 꼴을 찾는다. 역행렬, 행렬식, 케일리-해밀턴의 정리, 수학적 귀납법은 쓰지 않는다.
 */
import { E, eq, minus, need, put, rat, res, trySolve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM, type SM } from "./check";
import {
  add,
  boxed,
  eye,
  frT,
  isZero,
  kx,
  mat,
  mul,
  pow,
  row,
  same,
  sgn,
  sub,
  wrap,
  wrongMats,
  type M,
} from "./kit";
import { exact, num } from "./m02a";
import { co, pt, readPlace } from "./m03a";
import { EQUAL, MATRIX_POWER, PRODUCT, SYSTEM } from "./names";

/** 문자 앞의 부호 붙은 계수. 1은 쓰지 않는다. */
const cE = (k: number) => `${k < 0 ? "-" : "+"}${co(Math.abs(k))}`;
/** 거듭제곱의 이름. 0제곱은 단위행렬 */
const powName = (r: number) => (r === 0 ? "E" : r === 1 ? "A" : `A^${r}`);
const nums = (m: SM): number[][] => m.map((r) => r.map((v) => num(v)));
const scalar = (m: M) => m[0][1] === 0 && m[1][0] === 0 && m[0][0] === m[1][1];
/** `pA+qB` */
const combT = (p: number, q: number) => `${co(p)}A${cE(q)}B`;

export const m04c: readonly HighSpec[] = [
  spec({
    key: "period-commute-claims",
    format: "객관식",
    difficulty: "심화상",
    title: "세제곱이 단위행렬이나 그 음수인 행렬과 곱셈의 교환법칙",
    ability: "reasoning",
    plan: "AB와 BA를 견주어 ㄱ을 가리고, A^3을 구해 지수를 3으로 나눈 나머지로 ㄴ을 줄이며, ㄷ은 A^n(E+A+A^2)으로 묶어 E+A+A^2을 계산한다.",
    why: "교환법칙이 성립하지 않아도 거듭제곱이 단위행렬의 실수배가 되면 B와 바꾸어 곱할 수 있고, 연이은 세 거듭제곱의 합은 A^3의 부호에 따라 달라진다.",
    concepts: [1, 2, 4, 5],
    pre: [PRODUCT, MATRIX_POWER],
    idle: {
      slots: [1],
      why: "AB와 BA가 다른 B의 성분을 조금 바꾸어도 AB와 BA는 여전히 다르므로 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $O$는 영행렬이다.)\n\n<보기>\nㄱ. $(A+B)^2=A^2+2AB+B^2$\nㄴ. $A^{@}B=BA^{@}$\nㄷ. $A^{@}+A^{@}+A^{@}=O$`,
    args: [
      [
        [
          [1, -1],
          [1, 0],
        ],
        [
          [1, 2],
          [0, 1],
        ],
        21,
        10,
        1,
      ],
      [
        [
          [0, -1],
          [1, -1],
        ],
        [
          [2, 0],
          [1, 1],
        ],
        20,
        13,
        2,
      ],
      [
        [
          [0, 1],
          [-1, 1],
        ],
        [
          [2, 1],
          [-1, 3],
        ],
        17,
        16,
        3,
      ],
      [
        [
          [-1, 1],
          [-1, 0],
        ],
        [
          [1, 0],
          [2, -1],
        ],
        15,
        11,
        4,
      ],
      [
        [
          [-2, 1],
          [-3, 1],
        ],
        [
          [-5, 2],
          [-6, 1],
        ],
        22,
        19,
        5,
      ],
    ] as [A: M, B: M, n1: number, n2: number, place: number][],
    make(A: M, B: M, n1: number, n2: number, place: number) {
      const [A2, A3] = [mul(A, A), pow(A, 3)];
      const s = A3[0][0];
      need(
        same(A3, kx(s, eye())) && Math.abs(s) === 1,
        "세제곱이 단위행렬의 실수배가 아닙니다.",
      );
      const [AB, BA] = [mul(A, B), mul(B, A)];
      const comm = same(AB, BA);
      const [q, r] = [Math.floor(n1 / 3), n1 % 3];
      const sign = s === -1 && q % 2 === 1 ? -1 : 1;
      const An = pow(A, n1);
      const t2 = same(mul(An, B), mul(B, An));
      const T = add(add(eye(), A), A2);
      const t3 = isZero(add(add(pow(A, n2), pow(A, n2 + 1)), pow(A, n2 + 2)));
      need(t3 === (s === 1), "ㄷ이 A^3의 부호와 맞지 않습니다.");
      const Ar = r === 0 ? eye() : r === 1 ? A : A2;
      const name = `${sign < 0 ? "-" : ""}${powName(r)}`;
      let why2: string;
      if (r === 0)
        why2 = `$A^{${n1}}=${name}$이므로 $A^{${n1}}B=${sign < 0 ? "-" : ""}B=BA^{${n1}}$이다.`;
      else if (comm)
        why2 = `$AB=BA$이므로 $A^{${n1}}B=A^{${n1 - 1}}(AB)=A^{${n1 - 1}}BA$와 같이 $B$를 한 칸씩 앞으로 옮길 수 있어 $A^{${n1}}B=BA^{${n1}}$이다.`;
      else if (r === 1)
        why2 = `$AB\\neq BA$이므로 $A^{${n1}}B\\neq BA^{${n1}}$이다.`;
      else {
        need(!same(mul(Ar, B), mul(B, Ar)), "A^2B와 BA^2이 같습니다.");
        why2 = `$A^2B=${mat(mul(A2, B))}$, $BA^2=${mat(mul(B, A2))}$이므로 $A^{${n1}}B\\neq BA^{${n1}}$이다.`;
      }
      need(t2 === (r === 0 || comm), "ㄴ의 판단이 맞지 않습니다.");
      const claims: [string, boolean, string, string][] = [
        [
          "",
          comm,
          `$(A+B)^2=A^2+AB+BA+B^2$이므로 ㄱ은 $AB=BA$일 때만 옳다. $AB=${mat(AB)}$, $BA=${mat(BA)}$이므로 $AB${comm ? "=" : "\\neq "}BA$이다.`,
          comm
            ? "ㄱ에서 행렬의 곱셈에서는 교환법칙이 성립하지 않으므로 $(A+B)^2\\neq A^2+2AB+B^2$이라고 판단했다."
            : "ㄱ에서 $(A+B)^2=A^2+2AB+B^2$이 수의 계산처럼 늘 성립한다고 보았다.",
        ],
        [
          "",
          t2,
          `단위행렬을 $E$라 하면 $A^2=${mat(A2)}$, $A^3=A^2A=${mat(A3)}=${s < 0 ? "-" : ""}E$이다. $${n1}=3\\times ${q}${r ? `+${r}` : ""}$이므로 $A^{${n1}}=${name}$이다. ${why2}`,
          t2
            ? comm || r !== 0
              ? `ㄴ에서 행렬의 곱셈에서는 교환법칙이 성립하지 않으므로 $A^{${n1}}B\\neq BA^{${n1}}$이라고 판단했다.`
              : `ㄴ에서 $AB\\neq BA$이므로 $A^{${n1}}B\\neq BA^{${n1}}$이라고 판단했다.`
            : `ㄴ에서 $${n1}$을 $3$으로 나눈 나머지를 $0$으로 잘못 구하여 $A^{${n1}}$이 $E$ 또는 $-E$라고 보았다.`,
        ],
        [
          "",
          t3,
          s === 1
            ? `$A^{${n2}}+A^{${n2 + 1}}+A^{${n2 + 2}}=A^{${n2}}(E+A+A^2)$이고 $E+A+A^2=${mat(T)}=O$이므로 주어진 식이 성립한다.`
            : `$A^{${n2}}+A^{${n2 + 1}}+A^{${n2 + 2}}=A^{${n2}}(E+A+A^2)$이고 $E+A+A^2=${mat(T)}=2A$이므로 주어진 식의 좌변은 $2A^{${n2 + 1}}$이다. $A^3=-E$이므로 $A$의 거듭제곱은 $\\pm E$, $\\pm A$, $\\pm A^2$ 가운데 하나이고 영행렬이 아니다.`,
          t3
            ? `ㄷ에서 $A^{${n2}}+A^{${n2 + 1}}+A^{${n2 + 2}}$을 $A^{${3 * n2 + 3}}$으로 보아 영행렬이 아니라고 판단했다.`
            : "ㄷ에서 $A^3=-E$를 $A^3=E$로 잘못 보아 $E+A+A^2=O$라고 판단했다.",
        ],
      ];
      const { answer, wrong } = boxed(claims, place);
      return {
        branch: s === 1 ? "세제곱이 단위행렬" : "세제곱이 단위행렬의 음수",
        slots: [mat(A), mat(B), n1, n1, n2, n2 + 1, n2 + 2],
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
    check([a, b, k1, k2, e1, e2, e3]) {
      const A = nums(readM(a));
      const B = nums(readM(b));
      need(k1 === k2, "ㄴ의 두 지수가 다릅니다.");
      const [m1, m2, m3] = [e1, e2, e3].map(Number);
      need(m2 === m1 + 1 && m3 === m1 + 2, "ㄷ의 지수가 연이은 수가 아닙니다.");
      const A3 = pow(A, 3);
      need(
        scalar(A3) && Math.abs(A3[0][0]) === 1,
        "세제곱이 단위행렬의 실수배가 아닙니다.",
      );
      const n = Number(k1);
      const S = add(A, B);
      const t = [
        same(mul(S, S), add(add(mul(A, A), kx(2, mul(A, B))), mul(B, B))),
        same(mul(pow(A, n), B), mul(B, pow(A, n))),
        isZero(add(add(pow(A, m1), pow(A, m2)), pow(A, m3))),
      ];
      return res(["ㄱ", "ㄴ", "ㄷ"].filter((_u, k) => t[k]).join(", "), [n]);
    },
  }),
  spec({
    key: "commuting-cube-identity",
    format: "객관식",
    difficulty: "심화상",
    title: "곱셈의 교환법칙이 성립하는 두 행렬의 세제곱의 합과 차",
    ability: "problem_solving",
    plan: "AB=BA를 써서 합 또는 차의 제곱을 전개해 주어진 A^2+B^2에서 AB를 구하고, 세제곱을 전개하여 A^3+B^3 또는 A^3-B^3을 주어진 행렬로 나타낸 뒤 계산한다.",
    why: "A와 B를 따로 알 수 없으므로 교환법칙으로 제곱을 전개해 AB를 끌어내는 판단, 세제곱의 전개식을 정리하는 판단, 그 식을 주어진 행렬로 계산하는 판단이 함께 필요하다.",
    concepts: [1, 5, 4],
    pre: [PRODUCT, MATRIX_POWER],
    prompt: [
      `두 이차정사각행렬 $A$, $B$가 $AB=BA$, $A+B=@$, $A^2+B^2=@$를 만족시킬 때, 행렬 $A^3+B^3$과 같은 행렬은?`,
      `두 이차정사각행렬 $A$, $B$가 $AB=BA$, $A-B=@$, $A^2+B^2=@$를 만족시킬 때, 행렬 $A^3-B^3$과 같은 행렬은?`,
    ],
    args: [
      [
        0,
        [
          [-2, 1],
          [1, -2],
        ],
        [
          [-2, 2],
          [2, -2],
        ],
      ],
      [
        0,
        [
          [2, 2],
          [0, 2],
        ],
        [
          [-3, 2],
          [0, -3],
        ],
      ],
      [
        0,
        [
          [-2, -1],
          [1, -2],
        ],
        [
          [2, 4],
          [-4, 2],
        ],
      ],
      [
        1,
        [
          [1, 1],
          [0, 1],
        ],
        [
          [2, 4],
          [0, 2],
        ],
      ],
      [
        1,
        [
          [2, 3],
          [-3, 2],
        ],
        [
          [2, -2],
          [2, 2],
        ],
      ],
    ] as [form: number, M: M, N: M][],
    make(form: number, M: M, N: M) {
      need(
        same(mul(M, N), mul(N, M)),
        "AB가 A+B와 곱셈에 대하여 바꿀 수 없습니다.",
      );
      const sg = form ? 1 : -1;
      const M2 = mul(M, M);
      const M3 = mul(M2, M);
      const NM = mul(N, M);
      const v = add(M3, kx(3 * sg, NM));
      const op = form ? "-" : "+";
      const S = `A${op}B`;
      const name = `A^3${op}B^3`;
      // 주는 것은 A^2+B^2 = (S)^2 ∓ 2AB = M^2 + 2·sg·N
      const Q = add(M2, kx(2 * sg, N));
      const twoN = sub(M2, Q).map((r) => r.map((x) => -sg * x));
      // 흔한 오류: AB 를 구할 때 2 로 나누지 않음(N 대신 2N), 부호를 반대로(N 대신 -N)
      return {
        branch: form ? "세제곱의 차" : "세제곱의 합",
        form,
        slots: [mat(M), mat(Q)],
        answer: `$${mat(v)}$`,
        steps: [
          `$AB=BA$이므로 $(${S})^2=A^2${op}2AB+B^2$이고, $(${S})^2=${mat(M2)}$이므로 $${form ? "-" : ""}2AB=${mat(M2)}-${mat(Q)}$, 곧 $2AB=${mat(twoN)}$, $AB=${mat(N)}$이다.`,
          `$(${S})^3=(${S})(A^2${op}2AB+B^2)=A^3${op}3A^2B+3AB^2${op}B^3$이다.`,
          `그러므로 $${name}=(${S})^3${form ? "+" : "-"}3AB(${S})$이다.`,
          `$(${S})^3=${mat(M3)}$, $AB(${S})=${mat(NM)}$이다.`,
          `따라서 $${name}=${mat(M3)}${form ? "+" : "-"}3${mat(NM)}=${mat(v)}$이다.`,
        ],
        wrong: wrongMats(v, [
          [
            add(M3, kx(3 * sg, N)),
            `$${name}=(${S})^3${form ? "+" : "-"}3AB$로 보아 $${S}$를 곱하지 않았다.`,
          ],
          [
            add(M3, kx(6 * sg, NM)),
            `$AB$를 구할 때 $2$로 나누지 않아 $AB=${mat(twoN)}$로 보았다.`,
          ],
          [
            add(M3, kx(-3 * sg, NM)),
            `$(${S})^2$의 전개에서 $2AB$의 부호를 반대로 하여 $AB=${mat(kx(-1, N))}$로 보았다.`,
          ],
          [
            add(M3, kx(sg, NM)),
            `$(${S})^3$을 전개할 때 $A^2B$, $AB^2$의 계수를 $${form ? "-1" : "1"}$, $1$로 보았다.`,
          ],
          [M3, `$(${S})^3=${name}$으로 보았다.`],
          [mul(M, Q), `$${name}=(${S})(A^2+B^2)$으로 보았다.`],
        ]),
      };
    },
    check([m, q], form) {
      const M = nums(readM(m));
      const Q = nums(readM(q));
      // AB=BA 이므로 (A±B)^2 = A^2 ± 2AB + B^2 → ±2AB = M^2 - Q
      const sg = form ? -1 : 1;
      const N = sub(mul(M, M), Q).map((r) => r.map((x) => (sg * x) / 2));
      need(
        same(mul(M, N), mul(N, M)),
        "AB가 A+B와 곱셈에 대하여 바꿀 수 없습니다.",
      );
      // 합: (A+B)(A^2-AB+B^2) = M(M^2-3N), 차: (A-B)(A^2+AB+B^2) = M(M^2+3N)
      const k = form ? 3 : -3;
      return res(`$${mat(mul(M, add(mul(M, M), kx(k, N))))}$`);
    },
  }),
  spec({
    key: "anticommuting-power",
    format: "단답형",
    difficulty: "심화상",
    title: "AB+BA=O인 두 행렬의 합의 거듭제곱",
    ability: "problem_solving",
    plan: "주어진 등식을 AB+BA=O로 바꾸고, B^2=kE에서 y를 x로 나타내어 넣은 이차방정식의 정수인 근을 고른 뒤, (A+B)^2이 단위행렬의 실수배임을 보여 지수를 2로 나누어 줄인다.",
    why: "(A+B)^2=A^2+B^2이 AB+BA=O와 같다는 판단, 두 조건을 합친 이차방정식에서 정수가 아닌 근을 버리는 판단, 제곱이 단위행렬의 실수배인 행렬의 거듭제곱을 줄이는 판단이 모두 필요하다.",
    concepts: [1, 2, 4],
    pre: [PRODUCT, EQUAL, MATRIX_POWER],
    prompt: `두 행렬 $A=@$, $B=\\begin{pmatrix}x&y\\\\1&-x\\end{pmatrix}$가 $(A+B)^2=A^2+B^2$, $B^2=@E$를 만족시킬 때, 행렬 $(A+B)^{@}$의 $@$ 성분을 구하시오. (단, $x$, $y$는 정수이고, $E$는 단위행렬이다.)`,
    args: [
      [
        [
          [-1, -2],
          [3, 1],
        ],
        1,
        5,
        [0, 1],
      ],
      [
        [
          [2, 1],
          [3, -2],
        ],
        1,
        3,
        [0, 1],
      ],
      [
        [
          [-2, -2],
          [-3, 2],
        ],
        -1,
        4,
        [0, 0],
      ],
      [
        [
          [-2, 4],
          [-3, 2],
        ],
        1,
        3,
        [1, 0],
      ],
      [
        [
          [1, 4],
          [-3, -1],
        ],
        3,
        3,
        [0, 1],
      ],
    ] as [A: M, k: number, n: number, at: [number, number]][],
    make(A: M, k: number, n: number, [i, j]: [number, number]) {
      const [[p, q], [r]] = A;
      need(
        A[1][1] === -p && p !== 0 && q !== 0 && r !== 0,
        "A의 꼴이 아닙니다.",
      );
      // AB+BA=(2px+q+ry)E, y=k-x^2 → r x^2 - 2p x - (q+rk) = 0
      const [qa, qb, qc] = [r, -2 * p, -(q + r * k)];
      const D = qb * qb - 4 * qa * qc;
      need(D > 0 && Number.isInteger(Math.sqrt(D)), "근이 유리수가 아닙니다.");
      const roots = [-1, 1].map((s) => (-qb + s * Math.sqrt(D)) / (2 * qa));
      const good = roots.filter((u) => Number.isInteger(u));
      need(good.length === 1, "정수인 근이 하나가 아닙니다.");
      const x = good[0];
      const fr = roots.find((u) => u !== x)!;
      need(Number.isInteger(r * fr), "인수분해의 계수가 정수가 아닙니다.");
      const y = k - x * x;
      const B = [
        [x, y],
        [1, -x],
      ];
      need(isZero(add(mul(A, B), mul(B, A))), "AB+BA가 영행렬이 아닙니다.");
      const S = add(A, B);
      const S2 = mul(S, S);
      const c = S2[0][0];
      need(
        same(S2, kx(c, eye())) && Math.abs(c) > 1,
        "(A+B)^2이 맞지 않습니다.",
      );
      const m = Math.floor(n / 2);
      const R = pow(S, n);
      const v = R[i][j];
      need(v !== 0, "답이 0입니다.");
      const at = pt(i + 1, j + 1);
      const quad = `${co(qa)}x^2${qb ? `${cE(qb)}x` : ""}${sgn(qc)}`;
      const fac = `(x${sgn(-x)})(${co(r)}x${sgn(-r * fr)})`;
      const cT = c < 0 ? `(${c})` : `${c}`;
      const tail =
        m === 1
          ? n % 2
            ? `$(A+B)^3=(A+B)^2(A+B)=${c}(A+B)$이다.`
            : ""
          : n % 2
            ? `$${n}=2\\times ${m}+1$이므로 $(A+B)^{${n}}=((A+B)^2)^{${m}}(A+B)=${cT}^{${m}}(A+B)=${c ** m}(A+B)$이다.`
            : `$${n}=2\\times ${m}$이므로 $(A+B)^{${n}}=((A+B)^2)^{${m}}=${cT}^{${m}}E=${c ** m}E$이다.`;
      need(tail !== "", "지수가 2입니다.");
      return {
        branch: n % 2 ? "지수가 홀수" : "지수가 짝수",
        slots: [mat(A), k, n, at],
        answer: `$${v}$`,
        steps: [
          `$(A+B)^2=A^2+AB+BA+B^2$이므로 주어진 등식에서 $AB+BA=O$이다.`,
          `$B^2=\\begin{pmatrix}x^2+y&0\\\\0&x^2+y\\end{pmatrix}=${k === 1 ? "" : k === -1 ? "-" : k}E$이므로 $y=${k}-x^2$이다.`,
          `$AB+BA=\\begin{pmatrix}${co(2 * p)}x${sgn(q)}${cE(r)}y&0\\\\0&${co(2 * p)}x${sgn(q)}${cE(r)}y\\end{pmatrix}$이므로 $${co(2 * p)}x${sgn(q)}${cE(r)}y=0$이다. 여기에 $y=${k}-x^2$을 넣으면 $${quad}=0$, $${fac}=0$이므로 $x=${x}$ 또는 $x=${frT(fr)}$이고, $x$는 정수이므로 $x=${x}$, $y=${y}$이다. 이때 $AB+BA=O$이다.`,
          `$A+B=${mat(S)}$이고 $(A+B)^2=${mat(S2)}=${c}E$이다.`,
          tail,
          n % 2
            ? `따라서 구하는 성분은 $${c ** m}\\times ${wrap(S[i][j])}=${v}$이다.`
            : `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([a, kk, nn, place]) {
      const A = nums(readM(a));
      const k = num(E(kk));
      // x 는 정수, y=k-x^2 도 정수. AB+BA=O 를 직접 견주어 맞는 x 를 모두 찾는다.
      const hits: number[] = [];
      for (let x = -30; x <= 30; x++) {
        const B = [
          [x, k - x * x],
          [1, -x],
        ];
        if (isZero(add(mul(A, B), mul(B, A)))) hits.push(x);
      }
      need(hits.length === 1, "x가 하나로 정해지지 않습니다.");
      const x = hits[0];
      const S = add(A, [
        [x, k - x * x],
        [1, -x],
      ]);
      const [i, j] = readPlace(place);
      return res(pow(S, Number(nn))[i][j], [eq("x", x)]);
    },
  }),
  spec({
    key: "involution-power-count",
    format: "단답형",
    difficulty: "심화상",
    title: "A^nB^n=(AB)^n이 성립하는 횟수",
    ability: "problem_solving",
    plan: "A^2=E, B^2=E로 A^nB^n을 n의 짝홀에 따라 정리하고, AB를 거듭 곱해 처음 E가 되는 지수를 찾은 뒤 짝홀마다 조건을 세어 더한다.",
    why: "(AB)^n이 A^nB^n과 다르다는 판단, AB의 거듭제곱이 되풀이되는 길이를 찾는 판단, 짝홀로 나누어 세는 판단이 모두 필요하다.",
    concepts: [1, 2, 4],
    pre: [PRODUCT, MATRIX_POWER],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 $A^nB^n=(AB)^n$을 만족시키는 $@$ 이하의 자연수 $n$의 개수를 구하시오.`,
    args: [
      [
        [
          [-2, -3],
          [1, 2],
        ],
        [
          [1, 3],
          [0, -1],
        ],
        59,
      ],
      [
        [
          [-1, -2],
          [0, 1],
        ],
        [
          [-1, 0],
          [1, 1],
        ],
        47,
      ],
      [
        [
          [-2, -1],
          [3, 2],
        ],
        [
          [-1, -1],
          [0, 1],
        ],
        36,
      ],
      [
        [
          [-3, -4],
          [2, 3],
        ],
        [
          [-1, -3],
          [0, 1],
        ],
        60,
      ],
      [
        [
          [-1, -1],
          [0, 1],
        ],
        [
          [0, 1],
          [1, 0],
        ],
        29,
      ],
    ] as [A: M, B: M, N: number][],
    make(A: M, B: M, N: number) {
      need(
        same(mul(A, A), eye()) && same(mul(B, B), eye()),
        "A^2, B^2이 단위행렬이 아닙니다.",
      );
      const P = mul(A, B);
      let c = 0;
      for (let k = 1; k <= 12 && !c; k++) if (same(pow(P, k), eye())) c = k;
      need([3, 4, 6].includes(c), "AB의 거듭제곱이 되풀이되지 않습니다.");
      const L = c === 4 ? 4 : 6;
      const zero = Math.floor(N / L);
      const one = Math.floor((N - 1) / L) + 1;
      const v = zero + one;
      const ok = (n: number) => same(mul(pow(A, n), pow(B, n)), pow(P, n));
      need(ok(N + 1), "N+1이 조건을 만족시키지 않습니다.");
      const P2 = mul(P, P);
      const P3 = mul(P2, P);
      // 한 주기 안의 거듭제곱이 서로 다른지 확인한다(그래야 «E 인 것», «AB 인 것»이 나머지 하나씩으로 정해진다).
      const cycle = Array.from({ length: c }, (_, k) => pow(P, k + 1));
      need(
        new Set(cycle.map((X) => JSON.stringify(X))).size === c,
        "한 주기 안의 거듭제곱이 서로 다르지 않습니다.",
      );
      const word = c === 3 ? "세" : c === 4 ? "네" : "여섯";
      const names =
        c === 4
          ? ["AB", "-E", "-AB", "E"]
          : c === 3
            ? ["AB", "(AB)^2", "E"]
            : ["AB", "(AB)^2", "-E", "-AB", "-(AB)^2", "E"];
      const rems = names.map((_, k) => (k + 1) % c);
      // 이미 행렬로 계산해 보인 거듭제곱은 다시 적지 않는다.
      const shown = c === 4 ? 1 : 2;
      const table = names
        .map((nm, k) => [nm, `(AB)^${k + 1}`, k] as const)
        .filter(([nm, self, k]) => k > shown && nm !== self)
        .map(([nm, , k]) => `$(AB)^{${k + 1}}=${nm}$`)
        .join(", ");
      const shownT =
        c === 4
          ? `$AB=${mat(P)}$, $(AB)^2=${mat(P2)}=-E$`
          : c === 3
            ? `$AB=${mat(P)}$, $(AB)^2=${mat(P2)}$, $(AB)^3=${mat(P3)}=E$`
            : `$AB=${mat(P)}$, $(AB)^2=${mat(P2)}$, $(AB)^3=${mat(P3)}=-E$`;
      const powers = table ? `${shownT}이므로 ${table}이다.` : `${shownT}이다.`;
      const repeat = `곧 $AB$를 $${c}$번 곱할 때마다 $E$가 되므로 이 ${word} 행렬이 이 차례로 되풀이되고, ${word} 행렬은 서로 다르다. 그러므로 $(AB)^n$은 $n$을 $${c}$로 나눈 나머지가 ${rems
        .map((x) => `$${x}$`)
        .join(
          ", ",
        )}일 때 차례로 ${names.map((nm) => `$${nm}$`).join(", ")}이다.`;
      const evenRule =
        c === 3
          ? `$n$을 $3$으로 나눈 나머지가 $0$인 짝수, 곧 $6$의 배수`
          : `$n$은 $${c}$의 배수`;
      const oddRule =
        c === 3
          ? `$n$을 $3$으로 나눈 나머지가 $1$인 홀수, 곧 $6$으로 나눈 나머지가 $1$인 수`
          : `$n$을 $${c}$로 나눈 나머지가 $1$인 수`;
      return {
        branch: `AB를 ${c === 3 ? "세" : c === 4 ? "네" : "여섯"} 번 곱하면 단위행렬`,
        slots: [mat(A), mat(B), N],
        answer: `$${v}$`,
        steps: [
          `단위행렬을 $E$라 하면 $A^2=${mat(mul(A, A))}=E$, $B^2=${mat(mul(B, B))}=E$이므로 $n$이 짝수이면 $A^nB^n=E$, $n$이 홀수이면 $A^nB^n=AB$이다.`,
          `${powers} ${repeat}`,
          `$n$이 짝수이면 $(AB)^n=E$이어야 하고, 위에서 $E$인 것은 나머지가 $0$일 때뿐이므로 ${evenRule}이다.`,
          `$n$이 홀수이면 $(AB)^n=AB$이어야 하고, 위에서 $AB$인 것은 나머지가 $1$일 때뿐이므로 ${oddRule}이다.`,
          `$${N}$ 이하에서 $${L}$의 배수는 $${zero}$개, $${L}$로 나눈 나머지가 $1$인 수는 $${one}$개이다.`,
          `따라서 구하는 개수는 $${zero}+${one}=${v}$이다.`,
        ],
      };
    },
    check([a, b, top]) {
      const A = nums(readM(a));
      const B = nums(readM(b));
      need(
        same(mul(A, A), eye()) && same(mul(B, B), eye()),
        "A^2, B^2이 단위행렬이 아닙니다.",
      );
      const P = mul(A, B);
      let [An, Bn, Pn] = [eye() as M, eye() as M, eye() as M];
      let count = 0;
      for (let n = 1; n <= Number(top); n++) {
        [An, Bn, Pn] = [mul(An, A), mul(Bn, B), mul(Pn, P)];
        if (same(mul(An, Bn), Pn)) count++;
      }
      return res(count);
    },
  }),
  spec({
    key: "complementary-idempotent",
    format: "서술형",
    difficulty: "심화상",
    title: "합이 단위행렬이고 곱이 영행렬인 두 행렬의 일차결합의 거듭제곱",
    ability: "reasoning",
    plan: "B=E-A로 바꾸어 A^2=A, B^2=B, BA=O를 보이고, (pA+qB)^n=p^nA+q^nB로 줄인다. A+B=E로 A를 x로 나타낸 뒤 A^2=A의 성분에서 x를 구해 A, B를 정하고 성분을 계산한다.",
    why: "A+B=E와 주어진 일차결합만으로는 한 성분 x가 남아 A, B가 정해지지 않으므로 AB=O에서 얻은 A^2=A로 x를 정해야 하고, 거듭제곱의 꼴도 두 조건으로 정해야 하므로 조건을 두 번 쓴다.",
    concepts: [2, 3, 4, 5],
    pre: [PRODUCT, MATRIX_POWER],
    prompt: `두 이차정사각행렬 $A$, $B$가 $A+B=E$, $AB=O$를 만족시키고 $@=@$일 때, 행렬 $(@)^{@}$의 $@$ 성분을 구하고, 그 과정을 서술하시오. (단, $x$는 실수이고, $E$는 단위행렬, $O$는 영행렬이다.)`,
    args: [
      [
        [
          [-1, -2],
          [1, 2],
        ],
        [1, -1],
        2,
        -1,
        7,
        [0, 1],
      ],
      [
        [
          [3, -3],
          [2, -2],
        ],
        [2, -1],
        -1,
        2,
        6,
        [1, 0],
      ],
      [
        [
          [2, -1],
          [2, -1],
        ],
        [1, 3],
        3,
        1,
        5,
        [1, 0],
      ],
      [
        [
          [-2, -6],
          [1, 3],
        ],
        [1, -2],
        -2,
        1,
        6,
        [1, 0],
      ],
      [
        [
          [4, 2],
          [-6, -3],
        ],
        [3, 1],
        1,
        -2,
        7,
        [0, 1],
      ],
    ] as [
      A: M,
      uw: [number, number],
      p: number,
      q: number,
      n: number,
      at: [number, number],
    ][],
    make(
      A: M,
      [u, w]: [number, number],
      p: number,
      q: number,
      n: number,
      [i, j]: [number, number],
    ) {
      const B = sub(eye(), A);
      need(same(mul(A, A), A) && isZero(mul(A, B)), "A^2=A, AB=O가 아닙니다.");
      need(u !== w, "주어진 식으로 A, B가 정해지지 않습니다.");
      const N = add(kx(u, A), kx(w, B));
      const [pn, qn] = [p ** n, q ** n];
      const v = pn * A[i][j] + qn * B[i][j];
      const X = add(kx(p, A), kx(q, B));
      need(
        same(pow(X, n), add(kx(pn, A), kx(qn, B))),
        "거듭제곱이 맞지 않습니다.",
      );
      // kA = N - wE (k = u - w). 대각선 밖의 한 성분 x 를 감춰 AB=O 없이는 A가 정해지지 않게 한다.
      const k = u - w;
      need(Math.abs(k) !== 1, "나누는 수가 1입니다.");
      const kA = sub(N, kx(w, eye()));
      // 묻는 성분은 p^nA+q^nB의 성분이고 A=(N-wE)/k 이므로, x를 감춘 자리가 아니면 x 없이 답이 나온다.
      need(i !== j && pn !== qn, "묻는 성분이 x와 무관합니다.");
      const [hi, hj]: [number, number] = [i, j];
      const x0 = N[hi][hj];
      const [m, c] = [kA[hi][hi], kA[hj][hi]];
      need(m !== 0 && c !== 0, "x를 정할 성분이 0입니다.");
      need(m * m + x0 * c === k * m, "x의 식이 맞지 않습니다.");
      // 감춘 성분 자리에 x 가 들어간 행렬
      const withX = (Q: M) =>
        mat(
          Q.map((r, a) =>
            r.map((t, b) => (a === hi && b === hj ? "x" : `${t}`)),
          ),
        );
      const swapped = qn * A[i][j] + pn * B[i][j];
      need(swapped !== v, "오류가 답에 닿습니다.");
      need(n * p !== pn || n * q !== qn, "오류가 답에 닿습니다.");
      const given = combT(u, w);
      const ex = combT(p, q);
      const at = pt(i + 1, j + 1);
      const right = combT(pn, qn);
      return {
        // 묻는 성분은 늘 x를 감춘 대각선 밖의 성분이다. 계수의 거듭제곱에서 부호를 따지는지로 가른다.
        branch:
          p < 0 || q < 0
            ? "대각선 밖의 성분, 음수인 계수의 거듭제곱"
            : "대각선 밖의 성분, 양수인 계수의 거듭제곱",
        slots: [given, withX(N), ex, n, at],
        answer: `$${v}$`,
        steps: [
          row(
            `$B=E-A$이므로 $A^2=A(E-B)=A-AB=A$, $B^2=(E-A)B=B-AB=B$, $BA=(E-A)A=A-A^2=O$이다.`,
            `$B=E-A$를 써서 $A^2=A-AB$로 바꾸었으나 $A^2=A$, $B^2=B$, $BA=O$를 모두 보이지 못했다.`,
            [
              `$AB=O$를 성분으로 풀어 $x$, $A$, $B$를 구한 뒤 세 곱을 직접 확인하거나 $(${ex})^{${n}}$을 직접 계산해도 바르면 이 기준의 $2$점을 준다.`,
              "A;B;O",
            ],
            [`$AB=O$이므로 $A=O$ 또는 $B=O$라고 보았다.`, "A=O"],
            "A;B;O",
          ),
          row(
            `$(${ex})^2=${co(p * p)}A^2${cE(p * q)}(AB+BA)${cE(q * q)}B^2=${combT(p * p, q * q)}$이고, $(${ex})^3=(${combT(p * p, q * q)})(${ex})=${combT(p ** 3, q ** 3)}$이다. 이와 같이 $${ex}$를 한 번 곱할 때마다 $A$, $B$의 계수에 각각 $${p}$, $${q}$가 곱해지므로 $(${ex})^{${n}}=${right}$이다.`,
            `$(${ex})^2=${combT(p * p, q * q)}$까지 구했다.`,
            [
              `$A$, $B$를 먼저 구해 $${ex}$를 숫자 행렬로 나타낸 뒤 직접 거듭 곱하여 $(${ex})^{${n}}$을 구해도 된다. 이 풀이에서는 곱한 결과가 바르면 이 기준의 $2$점을 준다.`,
              right,
            ],
            [
              `계수를 거듭제곱하지 않고 $(${ex})^{${n}}=${combT(n * p, n * q)}$로 보았다.`,
              combT(n * p, n * q),
            ],
            right,
          ),
          row(
            `$B=E-A$를 주어진 등식에 넣어 정리하면 $${co(k)}A=${withX(kA)}$이다. $A^2=A$에서 $(${co(k)}A)^2=${k}(${co(k)}A)$이고, 그 $${pt(hi + 1, hi + 1)}$ 성분에서 $${wrap(m)}^2${cE(c)}x=${wrap(k)}\\times ${wrap(m)}$이므로 $x=${x0}$, $A=${mat(A)}$, $B=E-A=${mat(B)}$이다. 그러므로 $(${ex})^{${n}}=${right}$의 $${at}$ 성분은 $${pn}\\times ${wrap(A[i][j])}+${wrap(qn)}\\times ${wrap(B[i][j])}=${v}$이다.`,
            `$AB=O$로 $x=${x0}$를 구했으나 성분을 끝까지 계산하지 못했다.`,
            [
              `$AB=O$의 성분을 견주어 $x=${x0}$를 얻고 $${ex}=${mat(X)}$를 $${n}$번 곱한 행렬에서 $${at}$ 성분을 읽어도 $${v}$이다.`,
              `${v}`,
            ],
            [
              `$${pn}$과 $${wrap(qn)}$을 바꾸어 $A$, $B$에 곱하여 $${swapped}$로 놓았다.`,
              `${swapped}`,
            ],
            `${v}`,
          ),
          `이때 구한 $A$, $B$를 곱하면 $AB=O$이므로 조건을 모두 만족시킨다.`,
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([g, n0, ex, k, place]) {
      const raw = readM(n0);
      const coef = (t: string) => {
        const s = E(t);
        const p = num(put(put(s, "A", 1), "B", 0));
        const q = num(put(put(s, "A", 0), "B", 1));
        need(num(put(put(s, "A", 0), "B", 0)) === 0, "식을 읽을 수 없습니다.");
        return [p, q];
      };
      const [u, w] = coef(g);
      need(u !== w, "A, B가 정해지지 않습니다.");
      const [p, q] = coef(ex);
      // uA + w(E-A) = N → A = (N - wE)/(u-w). N 의 x 는 AB=O 를 만족시키는 값 하나여야 한다.
      const build = (x: number) => {
        const N = raw.map((r) => r.map((t) => num(put(t, "x", exact(x)))));
        const A = N.map((r, a) =>
          r.map((t, b) => (t - (a === b ? w : 0)) / (u - w)),
        );
        const B = A.map((r, a) => r.map((t, b) => (a === b ? 1 : 0) - t));
        return { A, B };
      };
      const good = Array.from({ length: 601 }, (_, t) => t - 300).filter(
        (x) => {
          const { A, B } = build(x);
          return isZero(mul(A, B));
        },
      );
      need(good.length === 1, "x가 하나로 정해지지 않습니다.");
      const [x] = good;
      const { A, B } = build(x);
      const [i, j] = readPlace(place);
      const n = Number(k);
      const X = add(kx(p, A), kx(q, B));
      const v = pow(X, n)[i][j];
      // (pA+qB)^n=p^nA+q^nB의 묻는 성분이 x에 따라 달라지지 않으면 AB=O로 x를 정하지 않아도 답이 나온다.
      const byX = (t: number) => {
        const M = build(t);
        return p ** n * M.A[i][j] + q ** n * M.B[i][j];
      };
      need(byX(x + 1) !== byX(x), "묻는 성분이 x와 무관합니다.");
      return res(
        v,
        [E("A"), E("B")],
        [E(combT(p ** 3, q ** 3)), E(combT(p ** n, q ** n))],
        [eq("x", x), v],
      );
    },
  }),
  spec({
    key: "commuting-integer-max",
    format: "서술형",
    difficulty: "심화상",
    title: "곱셈의 교환법칙이 성립하게 하는 정수 성분",
    ability: "problem_solving",
    plan: "주어진 등식을 AB=BA로 바꾸어 성분을 견주고, z가 정수가 되는 x를 모두 찾은 뒤 x+y+z를 견준다.",
    why: "등식이 AB=BA와 같다는 판단, 정수 조건으로 x의 후보를 음수까지 모두 찾는 판단, 후보마다 값을 견주는 판단이 모두 필요하다.",
    concepts: [1],
    pre: [PRODUCT, SYSTEM],
    prompt: `두 행렬 $A=\\begin{pmatrix}@&x\\\\y&@\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\\\@&z\\end{pmatrix}$가 $(A+B)^2=A^2+2AB+B^2$을 만족시킬 때, $x+y+z$의 최댓값을 구하고, 그 과정을 서술하시오. (단, $x$, $y$, $z$는 정수이다.)`,
    args: [
      [-1, 5, -3, 1, -3],
      [2, -1, -2, 1, -3],
      [3, -1, 2, 1, -1],
      [-3, 1, -2, -1, 3],
      [1, -4, 3, -1, 3],
    ] as [a1: number, a2: number, b1: number, b2: number, b3: number][],
    make(a1: number, a2: number, b1: number, b2: number, b3: number) {
      const d = a2 - a1;
      const k = b3 / b2;
      need(Number.isInteger(k), "y가 x의 정수배가 아닙니다.");
      const divs: number[] = [];
      for (let x = -Math.abs(d); x <= Math.abs(d); x++)
        if (x && d % x === 0) divs.push(x);
      const sol = divs.map((x) => {
        const [y, z] = [k * x, b1 + (b2 * d) / x];
        const A = [
          [a1, x],
          [y, a2],
        ];
        const B = [
          [b1, b2],
          [b3, z],
        ];
        need(same(mul(A, B), mul(B, A)), "AB와 BA가 다릅니다.");
        return { x, y, z, t: x + y + z };
      });
      const v = Math.max(...sol.map((s) => s.t));
      need(
        sol.filter((s) => s.t === v).length === 1,
        "최댓값이 하나가 아닙니다.",
      );
      const best = sol.find((s) => s.t === v)!;
      need(best.x < 0, "최댓값이 음수인 x에서 나오지 않습니다.");
      // A=B 이거나 A, B 의 하나가 단위행렬의 실수배이면 교환법칙이 저절로 성립해 조건이 일하지 않는다.
      need(
        sol.every(
          (s) =>
            !same(
              [
                [a1, s.x],
                [s.y, a2],
              ],
              [
                [b1, b2],
                [b3, s.z],
              ],
            ) &&
            !scalar([
              [b1, b2],
              [b3, s.z],
            ]),
        ),
        "교환법칙이 저절로 성립하는 경우가 있습니다.",
      );
      const pos = divs.filter((x) => x > 0);
      const top = sol[sol.length - 1].t;
      need(top !== v, "가장 큰 x에서 최댓값이 나옵니다.");
      const list = (xs: number[]) => xs.map((x) => `$${x}$`).join(", ");
      const bd = b2 * d;
      const zT = `${b1}${bd < 0 ? "-" : "+"}\\frac{${Math.abs(bd)}}{x}`;
      const tT = `${1 + k === 0 ? "" : `${co(1 + k)}x`}${1 + k === 0 ? b1 : sgn(b1)}${bd < 0 ? "-" : "+"}\\frac{${Math.abs(bd)}}{x}`;
      return {
        branch: b2 === 1 ? "B의 (1, 2) 성분이 1" : "B의 (1, 2) 성분이 -1",
        slots: [a1, a2, b1, b2, b3],
        answer: `$${v}$`,
        steps: [
          row(
            `$(A+B)^2=A^2+AB+BA+B^2$이므로 주어진 등식은 $AB=BA$와 같다. $AB$의 $(1, 1)$ 성분 $${a1 * b1}${cE(b3)}x$와 $BA$의 $(1, 1)$ 성분 $${a1 * b1}${cE(b2)}y$가 같으므로 $y=${co(k)}x$이다.`,
            `$(A+B)^2$을 전개하여 $AB=BA$를 얻었다.`,
            [
              `$AB$와 $BA$의 $(2, 2)$ 성분을 견주어도 $y=${co(k)}x$이다.`,
              `y=${k}x`,
            ],
            [
              `$(A+B)^2=A^2+2AB+B^2$이 늘 성립한다고 보아 조건을 쓰지 않았다.`,
              "늘",
            ],
            `y=${k}x`,
          ),
          row(
            `$AB$의 $(1, 2)$ 성분 $${a1 * b2}+xz$와 $BA$의 $(1, 2)$ 성분 $${co(b1)}x${sgn(b2 * a2)}$가 같으므로 $xz=${co(b1)}x${sgn(bd)}$이다. $x=0$이면 좌변은 $0$, 우변은 $${bd}$이 되어 맞지 않으므로 $x\\neq 0$이고, 곧 $z=${zT}$이다. $z$가 정수이려면 $x$의 절댓값이 $${Math.abs(d)}$의 약수이어야 하므로 $x$는 ${list(divs)} 가운데 하나이다.`,
            `$xz=${co(b1)}x${sgn(bd)}$를 세웠으나 $x\\neq 0$을 밝히지 못했거나 $x$의 후보를 모두 구하지 못했다.`,
            [
              `$(2, 1)$ 성분을 견준 $y(${b1}-z)=${-b3 * d}$에 $y=${co(k)}x$를 넣어도 $z=${zT}$이므로 $x$는 ${list(divs)} 가운데 하나이다.`,
              divs.join(";"),
            ],
            [`$x$를 $${Math.abs(d)}$의 양의 약수에서만 찾았다.`, pos.join(";")],
            divs.join(";"),
          ),
          row(
            `$x$의 값에 따라 $(x, y, z)$와 $x+y+z$의 값은 ${sol.map((s) => `$(${s.x}, ${s.y}, ${s.z})$일 때 $${s.t}$`).join(", ")}이다. 그러므로 최댓값은 $x=${best.x}$일 때의 $${v}$이다.`,
            `$x$의 값마다 $y$, $z$를 구했다.`,
            [
              `$x+y+z=${tT}$에 $x$의 값을 차례로 넣어 견주어도 최댓값은 $${v}$이다.`,
              `${v}`,
            ],
            [
              `가장 큰 $x$인 $x=${divs[divs.length - 1]}$에서 최댓값을 얻는다고 보아 $${top}$으로 놓았다.`,
              `${top}`,
            ],
            `${v}`,
          ),
          `이때 $A=${mat([
            [a1, best.x],
            [best.y, a2],
          ])}$, $B=${mat([
            [b1, b2],
            [b3, best.z],
          ])}$이고 $AB=BA=${mat(
            mul(
              [
                [a1, best.x],
                [best.y, a2],
              ],
              [
                [b1, b2],
                [b3, best.z],
              ],
            ),
          )}$이다.`,
          `따라서 $x+y+z$의 최댓값은 $${v}$이다.`,
        ],
      };
    },
    check([a1, a2, b1, b2, b3]) {
      const A: SM = [
        [E(a1), E("x")],
        [E("y"), E(a2)],
      ];
      const B: SM = [
        [E(b1), E(b2)],
        [E(b3), E("z")],
      ];
      const [AB, BA] = [mMul(A, B), mMul(B, A)];
      const diff = AB.flatMap((r, i) => r.map((u, j) => minus(u, BA[i][j])));
      const found: { x: number; y: number; z: number }[] = [];
      for (let x = -60; x <= 60; x++) {
        if (!x) continue;
        const eqs = diff
          .map((e) => put(e, "x", exact(x)))
          .filter((e) => e.size);
        // yz 가 든 식은 남은 식으로 y, z 를 구한 뒤 넣어 확인한다.
        const linear = eqs.filter((e) =>
          [...e.keys()].every((key) => key.split("|")[1].length <= 1),
        );
        const got = trySolve(linear, ["y", "z"]);
        if (!Array.isArray(got)) continue;
        const [y, z] = (got as unknown[]).map((v) => num(rat(v as never)));
        if (
          !eqs.every(
            (e) => num(put(put(e, "y", exact(y)), "z", exact(z))) === 0,
          )
        )
          continue;
        if (Number.isInteger(y) && Number.isInteger(z)) found.push({ x, y, z });
      }
      need(found.length > 0, "x, y, z가 없습니다.");
      const t = found.map((s) => s.x + s.y + s.z);
      const v = Math.max(...t);
      const k = found[0].y / found[0].x;
      return res(
        v,
        [eq("y", E(`${k}x`))],
        found.map((s) => s.x),
        [v],
      );
    },
  }),
];
