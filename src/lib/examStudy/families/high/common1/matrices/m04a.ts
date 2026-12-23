/**
 * HC10404 행렬의 곱셈의 성질 — 기본 · 응용.
 *
 * 곱셈의 교환법칙이 성립하지 않는다는 것, 단위행렬, 영행렬이 아닌 두 행렬의 곱이 영행렬이 되는 경우, 되풀이되는
 * 거듭제곱, 결합법칙과 분배법칙을 쓴다. 역행렬, 행렬식, 케일리-해밀턴의 정리, 수학적 귀납법은 쓰지 않는다.
 * 되풀이되는 거듭제곱은 몇 번 곱해 단위행렬의 실수배가 나오는 것을 직접 보이고 그 뒤를 묶어 센다.
 */
import {
  E,
  eq,
  int,
  minus,
  need,
  put,
  rat,
  res,
  solve,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, mPow, readM, type SM } from "./check";
import {
  entryT,
  frT,
  kx,
  linT,
  mat,
  mul,
  pow,
  row,
  sgn,
  sub,
  total,
  wrap,
  wrongs,
  type M,
} from "./kit";
import { exact, num } from "./m02a";
import { co, pt, readPlace } from "./m03a";
import { ADD_RULES, LINEAR, MATRIX_POWER, PRODUCT, SCALAR } from "./names";

const I2: M = [
  [1, 0],
  [0, 1],
];
/** 수 행렬을 검산용 행렬로 */
const sm = (m: M): SM => m.map((r) => r.map((v) => exact(v)));
/** 제i행 */
const rowT = (i: number) => `제$${i + 1}$행`;
const colT = (j: number) => `제$${j + 1}$열`;
/** 문자 앞의 부호 붙은 계수. 1은 쓰지 않는다. `+`, `-3` */
const cE = (k: number) => `${k < 0 ? "-" : "+"}${co(Math.abs(k))}`;
/** cE로 쓴 계수를 읽는다. */
const readCE = (t: string) => {
  const s = t.trim();
  if (s === "+" || s === "") return 1;
  if (s === "-") return -1;
  const v = Number(s);
  need(Number.isInteger(v), "계수를 읽을 수 없습니다.");
  return v;
};

export const m04a: readonly HighSpec[] = [
  spec({
    key: "commutator-entry",
    format: "객관식",
    difficulty: "기본",
    title: "두 곱의 차 AB-BA의 성분",
    ability: "calculation",
    plan: "AB와 BA의 같은 자리의 성분을 각각 구해 뺀다.",
    why: "곱하는 순서에 따라 성분을 만드는 행과 열이 달라지는 것을 두 번의 계산으로 확인한다.",
    concepts: [1],
    pre: [PRODUCT],
    idle: {
      slots: [0, 1],
      why: "묻는 성분에 쓰이지 않는 행과 열의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB-BA$의 $@$ 성분은?`,
    args: [
      [
        [
          [-3, -2],
          [-1, 4],
        ],
        [
          [-3, 2],
          [4, 2],
        ],
        [0, 0],
        0,
      ],
      [
        [
          [-2, -2],
          [3, -2],
        ],
        [
          [2, -3],
          [1, -1],
        ],
        [0, 1],
        1,
      ],
      [
        [
          [3, 2],
          [4, -2],
        ],
        [
          [-3, 2],
          [-2, 3],
        ],
        [0, 0],
        2,
      ],
      [
        [
          [4, 1],
          [4, 2],
        ],
        [
          [-2, 4],
          [-3, -1],
        ],
        [1, 0],
        3,
      ],
      [
        [
          [-3, 1],
          [-3, -3],
        ],
        [
          [3, 4],
          [3, -2],
        ],
        [0, 0],
        4,
      ],
    ] as [A: M, B: M, at: [number, number], under: number][],
    make(A: M, B: M, [i, j]: [number, number], under: number) {
      const [AB, BA] = [mul(A, B), mul(B, A)];
      const v = AB[i][j] - BA[i][j];
      need(v !== 0, "두 곱의 성분이 같습니다.");
      const list: [number, string][] = [
        [-v, "$BA-AB$의 성분을 구하였다."],
        [0, "곱셈의 교환법칙이 성립한다고 보아 $AB=BA$로 놓았다."],
        [AB[i][j] + BA[i][j], "두 성분을 빼지 않고 더하였다."],
        [AB[i][j], "$BA$의 성분을 빼지 않았다."],
      ];
      if (i !== j)
        list.push([
          AB[j][i] - BA[j][i],
          `자리를 바꾸어 $${pt(j + 1, i + 1)}$ 성분을 구하였다.`,
        ]);
      return {
        branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [mat(A), mat(B), pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          `$AB$의 $${pt(i + 1, j + 1)}$ 성분은 $A$의 ${rowT(i)}과 $B$의 ${colT(j)}로 구하므로 $${entryT(A, B, i, j)}$이다.`,
          `$BA$의 $${pt(i + 1, j + 1)}$ 성분은 $B$의 ${rowT(i)}과 $A$의 ${colT(j)}로 구하므로 $${entryT(B, A, i, j)}$이다.`,
          `따라서 $AB-BA$의 $${pt(i + 1, j + 1)}$ 성분은 $${AB[i][j]}-${wrap(BA[i][j])}=${v}$이다.`,
        ],
        wrong: wrongs(v, list, under),
      };
    },
    check([a, b, t]) {
      const [i, j] = readPlace(t);
      const [A, B] = [readM(a), readM(b)];
      const [ab, ba] = [int(mMul(A, B)[i][j]), int(mMul(B, A)[i][j])];
      return res(ab - ba, [ab, ba]);
    },
  }),
  spec({
    key: "shift-product-entry",
    format: "객관식",
    difficulty: "기본",
    title: "단위행렬의 실수배를 뺀 행렬과의 곱",
    ability: "calculation",
    plan: "(A-kE)B=AB-kB로 펼쳐 AB의 성분에서 B의 같은 자리의 성분의 k배를 뺀다.",
    why: "분배법칙과 EB=B를 써서 한 번의 곱셈으로 줄인다.",
    concepts: [2, 5],
    pre: [PRODUCT, SCALAR],
    idle: {
      slots: [0, 1],
      why: "묻는 성분에 쓰이지 않는 행과 열의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$와 단위행렬 $E$에 대하여 행렬 $(A-@E)B$의 $@$ 성분은?`,
    args: [
      [
        [
          [-2, 2],
          [-3, 2],
        ],
        [
          [3, 1],
          [-1, 1],
        ],
        2,
        [0, 0],
        0,
      ],
      [
        [
          [3, -3],
          [1, -2],
        ],
        [
          [2, -2],
          [2, 4],
        ],
        2,
        [0, 0],
        1,
      ],
      [
        [
          [2, 3],
          [-2, -2],
        ],
        [
          [4, 4],
          [4, -2],
        ],
        4,
        [0, 0],
        2,
      ],
      [
        [
          [2, -3],
          [-1, -1],
        ],
        [
          [-2, -3],
          [1, -3],
        ],
        2,
        [0, 0],
        3,
      ],
      [
        [
          [4, 3],
          [-2, -2],
        ],
        [
          [-2, -1],
          [3, 4],
        ],
        3,
        [0, 0],
        4,
      ],
    ] as [A: M, B: M, k: number, at: [number, number], under: number][],
    make(A: M, B: M, k: number, [i, j]: [number, number], under: number) {
      const AB = mul(A, B);
      const v = AB[i][j] - k * B[i][j];
      const J = B[0][j] + B[1][j];
      return {
        branch: k * B[i][j] > 0 ? "빼는 성분이 양수" : "빼는 성분이 음수",
        slots: [mat(A), mat(B), k, pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          `분배법칙에 의하여 $(A-${k}E)B=AB-${k}EB$이고, $EB=B$이므로 $(A-${k}E)B=AB-${k}B$이다.`,
          `$AB$의 $${pt(i + 1, j + 1)}$ 성분은 $${entryT(A, B, i, j)}$이고, $B$의 $${pt(i + 1, j + 1)}$ 성분은 $${B[i][j]}$이다.`,
          `따라서 구하는 성분은 $${AB[i][j]}-${k}\\times ${wrap(B[i][j])}=${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [AB[i][j] - k * J, "단위행렬 $E$의 성분을 모두 $1$로 보았다."],
            [
              AB[i][j] - k,
              `$${k}E$를 수 $${k}$로 보아 $AB$의 성분에서 $${k}$를 빼었다.`,
            ],
            [
              mul(B, A)[i][j] - k * B[i][j],
              `곱하는 순서를 바꾸어 $B(A-${k}E)$를 계산하였다.`,
            ],
            [AB[i][j], `$${k}EB$를 빼지 않았다.`],
            [AB[i][j] + k * B[i][j], `$${k}EB$를 빼지 않고 더하였다.`],
          ],
          under,
        ),
      };
    },
    check([a, b, k, t]) {
      const [i, j] = readPlace(t);
      const [A, B] = [readM(a), readM(b)];
      const shifted = A.map((r, p) =>
        r.map((v, q) => (p === q ? E(`${num(v) - num(E(k))}`) : v)),
      );
      const ab = int(mMul(A, B)[i][j]);
      return res(int(mMul(shifted, B)[i][j]), [ab]);
    },
  }),
  spec({
    key: "zero-product-unknown",
    format: "단답형",
    difficulty: "기본",
    title: "곱이 영행렬이 되는 행렬의 미지수",
    ability: "calculation",
    plan: "AB의 제1행의 두 성분을 0으로 놓아 x, y를 구하고, 제2행도 0이 되는지 확인한다.",
    why: "영행렬이 아닌 두 행렬의 곱이 영행렬이 되는 것을 성분의 등식으로 확인한다.",
    concepts: [3],
    pre: [PRODUCT, LINEAR],
    prompt: `두 행렬 $A=@$, $B=\\begin{pmatrix}x&@\\\\@&y\\end{pmatrix}$에 대하여 $AB=O$일 때, $xy$의 값을 구하시오. (단, $O$는 영행렬이다.)`,
    args: [
      [
        [
          [2, 3],
          [4, 6],
        ],
        6,
        -2,
      ],
      [
        [
          [1, -2],
          [-3, 6],
        ],
        4,
        3,
      ],
      [
        [
          [3, 1],
          [-6, -2],
        ],
        -1,
        6,
      ],
      [
        [
          [-2, 4],
          [1, -2],
        ],
        2,
        1,
      ],
      [
        [
          [4, -2],
          [2, -1],
        ],
        1,
        6,
      ],
    ] as [A: M, r: number, s: number][],
    make(A: M, r: number, s: number) {
      const [[p, q]] = A;
      const [x, y] = [(-q * s) / p, (-p * r) / q];
      need(
        Number.isInteger(x) && Number.isInteger(y) && x !== 0 && y !== 0,
        "x, y가 0이 아닌 정수가 아닙니다.",
      );
      const B = [
        [x, r],
        [s, y],
      ];
      need(
        mul(A, B).every((u) => u.every((v) => v === 0)),
        "AB가 영행렬이 아닙니다.",
      );
      const k = A[1][0] / A[0][0];
      return {
        branch: k > 0 ? "제2행이 제1행의 양수배" : "제2행이 제1행의 음수배",
        slots: [mat(A), r, s],
        answer: `$${x * y}$`,
        steps: [
          `$AB$의 $(1, 1)$ 성분은 $${p}x${sgn(q * s)}$, $(1, 2)$ 성분은 $${p * r}${q < 0 ? "-" : "+"}${co(Math.abs(q))}y$이다.`,
          `두 성분이 $0$이므로 $x=${x}$, $y=${y}$이다.`,
          `이때 $A$의 제$2$행은 제$1$행의 $${frT(k)}$배이므로 $AB$의 제$2$행의 성분도 모두 $0$이 되어 $AB=O$이다.`,
          `따라서 $xy=${wrap(x)}\\times ${wrap(y)}=${x * y}$이다.`,
        ],
      };
    },
    check([a, r, s]) {
      const B: SM = [
        [E("x"), E(r)],
        [E(s), E("y")],
      ];
      const AB = mMul(readM(a), B);
      const [x, y] = solve([AB[0][0], AB[0][1]], ["x", "y"]).map((v) =>
        int(rat(v)),
      );
      const at = (t: Sum) => num(put(put(t, "x", exact(x)), "y", exact(y)));
      need(at(AB[1][0]) === 0 && at(AB[1][1]) === 0, "AB가 영행렬이 아닙니다.");
      return res(x * y, [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "swap-power-entry",
    format: "단답형",
    difficulty: "기본",
    title: "제곱이 단위행렬의 실수배인 행렬의 거듭제곱",
    ability: "calculation",
    plan: "A^2이 단위행렬의 실수배임을 구한 뒤, 지수를 2씩 묶어 A^n을 단위행렬이나 A의 실수배로 나타낸다.",
    why: "제곱을 한 번 계산해 되풀이되는 꼴을 찾고 남는 A를 따로 곱한다.",
    concepts: [2, 4],
    pre: [MATRIX_POWER],
    prompt: `행렬 $A=@$에 대하여 행렬 $A^{@}$의 $@$ 성분을 구하시오.`,
    args: [
      [2, 1, 6, [0, 0]],
      [1, -2, 5, [0, 1]],
      [-1, 3, 4, [1, 1]],
      [3, -1, 5, [1, 0]],
      [2, -1, 7, [0, 1]],
    ] as [a: number, b: number, n: number, at: [number, number]][],
    make(a: number, b: number, n: number, [i, j]: [number, number]) {
      const A = [
        [0, a],
        [b, 0],
      ];
      const c = a * b;
      const m = Math.floor(n / 2);
      const odd = n % 2 === 1;
      const P = pow(A, n);
      const v = P[i][j];
      need(v !== 0, "답이 0입니다.");
      const cm = c ** m;
      return {
        branch: odd ? "지수가 홀수" : "지수가 짝수",
        slots: [mat(A), n, pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          `단위행렬을 $E$라 하면 $A^2=AA=\\begin{pmatrix}${a}\\times ${wrap(b)}&0\\\\0&${b}\\times ${wrap(a)}\\end{pmatrix}=${c}E$이다.`,
          odd
            ? `$A^{${n}}=(A^2)^{${m}}A=(${c}E)^{${m}}A=${wrap(c)}^{${m}}A=${cm}A$이다.`
            : `$A^{${n}}=(A^2)^{${m}}=(${c}E)^{${m}}=${wrap(c)}^{${m}}E=${cm}E$이다.`,
          `따라서 $A^{${n}}$의 $${pt(i + 1, j + 1)}$ 성분은 $${odd ? `${cm}\\times ${wrap(A[i][j])}=${v}` : `${v}`}$이다.`,
        ],
      };
    },
    check([a, n, t]) {
      const [i, j] = readPlace(t);
      return res(int(mPow(readM(a), Number(n))[i][j]));
    },
  }),
  spec({
    key: "square-of-sum-gap",
    format: "서술형",
    difficulty: "기본",
    title: "두 행렬의 합의 제곱과 곱셈 공식의 차",
    ability: "reasoning",
    plan: "(A+B)^2을 분배법칙으로 펼쳐 A^2+2AB+B^2과의 차가 BA-AB임을 보이고, 그 성분을 계산한다.",
    why: "곱셈 공식이 교환법칙에 기대고 있음을 전개로 확인하고, 두 곱의 성분을 각각 구해야 한다.",
    concepts: [1, 5],
    pre: [PRODUCT, ADD_RULES],
    idle: {
      slots: [0, 1],
      why: "묻는 성분에 쓰이지 않는 행과 열의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $(A+B)^2-(A^2+2AB+B^2)$의 $@$ 성분을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [2, -1],
          [-3, -3],
        ],
        [
          [-1, 2],
          [-1, -1],
        ],
        [0, 0],
      ],
      [
        [
          [-3, -1],
          [-1, -1],
        ],
        [
          [-1, -1],
          [-3, -1],
        ],
        [0, 1],
      ],
      [
        [
          [-1, 2],
          [2, -1],
        ],
        [
          [-3, -1],
          [-3, 2],
        ],
        [1, 0],
      ],
      [
        [
          [-3, 2],
          [-3, 2],
        ],
        [
          [-1, 2],
          [-1, -3],
        ],
        [1, 1],
      ],
      [
        [
          [2, 2],
          [-1, -1],
        ],
        [
          [-1, -1],
          [-1, -3],
        ],
        [0, 1],
      ],
    ] as [A: M, B: M, at: [number, number]][],
    make(A: M, B: M, [i, j]: [number, number]) {
      const [AB, BA] = [mul(A, B), mul(B, A)];
      const [ab, ba] = [AB[i][j], BA[i][j]];
      const v = ba - ab;
      need(v !== 0, "두 곱의 성분이 같습니다.");
      const S = mul(
        A.map((r, p) => r.map((x, q) => x + B[p][q])),
        A.map((r, p) => r.map((x, q) => x + B[p][q])),
      );
      const T = sub(
        S,
        mul(A, A).map((r, p) =>
          r.map((x, q) => x + 2 * AB[p][q] + mul(B, B)[p][q]),
        ),
      );
      need(T[i][j] === v, "전개가 맞지 않습니다.");
      const at = pt(i + 1, j + 1);
      return {
        branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [mat(A), mat(B), at],
        answer: `$${v}$`,
        steps: [
          `분배법칙에 의하여 $(A+B)^2=(A+B)(A+B)=A^2+AB+BA+B^2$이므로 $(A+B)^2-(A^2+2AB+B^2)=BA-AB$이다.`,
          row(
            `$AB$의 $${at}$ 성분은 $A$의 ${rowT(i)}과 $B$의 ${colT(j)}로 구하므로 $${entryT(A, B, i, j)}$이다.`,
            `$AB$의 $${at}$ 성분을 구하는 식을 세웠으나 계산을 끝내지 못했다.`,
            [
              `$AB=${mat(AB)}$를 모두 구해 $${at}$ 성분을 읽어도 $${ab}$이다.`,
              `${ab}`,
            ],
            [
              `곱하는 순서를 바꾸어 $B$의 ${rowT(i)}과 $A$의 ${colT(j)}로 계산하여 $${ba}$로 놓았다.`,
              `${ba}`,
            ],
            `${ab}`,
          ),
          row(
            `$BA$의 $${at}$ 성분은 $B$의 ${rowT(i)}과 $A$의 ${colT(j)}로 구하므로 $${entryT(B, A, i, j)}$이다.`,
            `$BA$의 $${at}$ 성분을 구하는 식을 세웠으나 계산을 끝내지 못했다.`,
            [
              `$BA=${mat(BA)}$를 모두 구해 $${at}$ 성분을 읽어도 $${ba}$이다.`,
              `${ba}`,
            ],
            [
              `$BA$의 성분도 $A$의 ${rowT(i)}과 $B$의 ${colT(j)}로 계산하여 $${ab}$로 놓았다.`,
              `${ab}`,
            ],
            `${ba}`,
          ),
          row(
            `$BA-AB$의 $${at}$ 성분은 $${ba}-${wrap(ab)}=${v}$이다.`,
            `두 성분을 구했으나 빼는 순서를 정하지 못했다.`,
            [
              `$A+B=${mat(A.map((r, p) => r.map((x, q) => x + B[p][q])))}$를 제곱한 행렬의 $${at}$ 성분 $${S[i][j]}$에서 $A^2+2AB+B^2$의 $${at}$ 성분 $${S[i][j] - v}$를 빼도 $${v}$이다.`,
              `${v}`,
            ],
            [`$(A+B)^2=A^2+2AB+B^2$이 늘 성립한다고 보아 $0$으로 놓았다.`, "0"],
            `${v}`,
          ),
          `이처럼 $AB\\neq BA$이면 $(A+B)^2$과 $A^2+2AB+B^2$은 같지 않다.`,
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([a, b, t]) {
      const [i, j] = readPlace(t);
      const [A, B] = [readM(a), readM(b)];
      const [ab, ba] = [int(mMul(A, B)[i][j]), int(mMul(B, A)[i][j])];
      return res(ba - ab, [ab], [ba], [ba - ab]);
    },
  }),
  spec({
    key: "expand-with-identity",
    format: "서술형",
    difficulty: "기본",
    title: "단위행렬이 든 두 식의 곱의 성분",
    ability: "calculation",
    plan: "AE=EA=A를 써서 (A+pE)(A+qE)=A^2+(p+q)A+pqE로 펼치고, A^2의 성분을 구해 더한다.",
    why: "단위행렬은 어떤 정사각행렬과도 바꾸어 곱할 수 있어 수의 곱셈 공식처럼 펼칠 수 있다.",
    concepts: [2, 5],
    pre: [PRODUCT, MATRIX_POWER],
    idle: {
      slots: [0],
      why: "묻는 성분에 쓰이지 않는 A의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `행렬 $A=@$와 단위행렬 $E$에 대하여 행렬 $(A@E)(A@E)$의 $@$ 성분을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [2, 1],
          [-1, 3],
        ],
        1,
        -3,
        [0, 1],
      ],
      [
        [
          [1, -2],
          [2, 0],
        ],
        2,
        3,
        [0, 0],
      ],
      [
        [
          [0, 1],
          [3, -2],
        ],
        -1,
        4,
        [1, 1],
      ],
      [
        [
          [-2, 1],
          [3, 1],
        ],
        3,
        -2,
        [1, 1],
      ],
      [
        [
          [3, -1],
          [2, 1],
        ],
        -2,
        -1,
        [1, 0],
      ],
    ] as [A: M, p: number, q: number, at: [number, number]][],
    make(A: M, p: number, q: number, [i, j]: [number, number]) {
      const A2 = mul(A, A);
      const d = i === j ? 1 : 0;
      const v = A2[i][j] + (p + q) * A[i][j] + p * q * d;
      need(v !== 0, "답이 0입니다.");
      const direct = mul(
        A.map((r, x) => r.map((u, y) => u + (x === y ? p : 0))),
        A.map((r, x) => r.map((u, y) => u + (x === y ? q : 0))),
      );
      need(direct[i][j] === v, "전개가 맞지 않습니다.");
      const at = pt(i + 1, j + 1);
      const s = p + q;
      need(s !== 0, "A의 계수가 0입니다.");
      const sumT = `A^2${cE(s)}A${cE(p * q)}E`;
      const slip = d ? v - p * q : v + p * q;
      const times =
        Math.abs(s) === 1
          ? s < 0
            ? `-${wrap(A[i][j])}`
            : sgn(A[i][j])
          : `${s < 0 ? "-" : "+"}${Math.abs(s)}\\times ${wrap(A[i][j])}`;
      return {
        branch: d ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [mat(A), cE(p), cE(q), at],
        answer: `$${v}$`,
        steps: [
          `단위행렬 $E$는 $AE=EA=A$, $E^2=E$를 만족시킨다.`,
          row(
            `분배법칙에 의하여 $(A${cE(p)}E)(A${cE(q)}E)=A^2${cE(q)}AE${cE(p)}EA${cE(p * q)}E^2=${sumT}$이다.`,
            `분배법칙으로 $A^2${cE(q)}AE${cE(p)}EA${cE(p * q)}E^2$까지 펼쳤다.`,
            [
              `$A${cE(p)}E=${mat(A.map((r, x) => r.map((u, y) => u + (x === y ? p : 0))))}$, $A${cE(q)}E=${mat(A.map((r, x) => r.map((u, y) => u + (x === y ? q : 0))))}$을 먼저 구해 곱해도 같은 행렬이다.`,
              sumT,
            ],
            [
              `$${p * q}E$를 수 $${p * q}$로 보아 모든 성분에 $${p * q}$를 더하는 식으로 놓았다.`,
              `${sumT}J`,
            ],
            sumT,
          ),
          row(
            `$A^2$의 $${at}$ 성분은 $${entryT(A, A, i, j)}$이다.`,
            `$A^2$을 구했으나 $${at}$ 성분을 읽지 못했다.`,
            [
              `$A^2=${mat(A2)}$에서 $${at}$ 성분을 읽어도 $${A2[i][j]}$이다.`,
              `${A2[i][j]}`,
            ],
            [
              `$A^2$의 $${at}$ 성분을 $A$의 $${at}$ 성분의 제곱 $${wrap(A[i][j])}^2=${A[i][j] ** 2}$으로 놓았다.`,
              `${A[i][j] ** 2}`,
            ],
            `${A2[i][j]}`,
          ),
          row(
            `$${sumT}$의 $${at}$ 성분은 $${A2[i][j]}${times}${d ? sgn(p * q) : ""}=${v}$이다.`,
            `$A^2${cE(s)}A$의 $${at}$ 성분까지 구했다.`,
            [
              `$(A${cE(p)}E)(A${cE(q)}E)$를 직접 곱한 $${at}$ 성분도 $${v}$이다.`,
              `${v}`,
            ],
            d
              ? [
                  `$E$의 $${at}$ 성분을 $0$으로 보아 $${p * q}$를 더하지 않고 $${slip}$으로 놓았다.`,
                  `${slip}`,
                ]
              : [
                  `$${p * q}E$의 $${at}$ 성분을 $${p * q}$로 보아 $${slip}$으로 놓았다.`,
                  `${slip}`,
                ],
            `${v}`,
          ),
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([a, p, q, t]) {
      const [i, j] = readPlace(t);
      const A = readM(a);
      const shift = (k: number) =>
        A.map((r, x) => r.map((u, y) => (x === y ? E(`${num(u) + k}`) : u)));
      const [kp, kq] = [readCE(p), readCE(q)];
      const v = int(mMul(shift(kp), shift(kq))[i][j]);
      const poly = E(`A^2+(${kp + kq})A+(${kp * kq})E`);
      return res(v, [poly], [int(mMul(A, A)[i][j])], [v]);
    },
  }),
  spec({
    key: "cube-unit-power",
    format: "객관식",
    difficulty: "응용",
    title: "세제곱이 단위행렬이나 그 음수인 행렬의 거듭제곱",
    ability: "calculation",
    plan: "A^2, A^3을 차례로 구해 A^3이 E 또는 -E임을 보이고, 지수를 3으로 나눈 몫과 나머지로 A^n을 줄인다.",
    why: "세 번 곱해 단위행렬의 실수배가 나오는 것을 확인하고, -E일 때는 몫의 짝홀에 따라 부호가 바뀐다.",
    concepts: [2, 4],
    pre: [MATRIX_POWER],
    prompt: `행렬 $A=@$에 대하여 행렬 $A^{@}$과 같은 행렬은? (단, $E$는 단위행렬이다.)`,
    args: [
      [
        [
          [1, -3],
          [1, -2],
        ],
        20,
      ],
      [
        [
          [2, -3],
          [1, -1],
        ],
        16,
      ],
      [
        [
          [-2, 1],
          [-3, 1],
        ],
        31,
      ],
      [
        [
          [3, -7],
          [1, -2],
        ],
        23,
      ],
      [
        [
          [0, -1],
          [1, 1],
        ],
        33,
      ],
    ] as [A: M, n: number][],
    make(A: M, n: number) {
      const A3 = pow(A, 3);
      const t = A3[0][0];
      need(
        (t === 1 || t === -1) &&
          A3[0][1] === 0 &&
          A3[1][0] === 0 &&
          A3[1][1] === t,
        "세제곱이 단위행렬의 실수배가 아닙니다.",
      );
      const [m, r] = [Math.floor(n / 3), n % 3];
      const sign = t === -1 && m % 2 === 1 ? -1 : 1;
      const name = (k: number, s: number) =>
        `$${s < 0 ? "-" : ""}${["E", "A", "A^2"][((k % 3) + 3) % 3]}$`;
      const v = name(r, sign);
      const list: [string, string][] = [
        [
          name(r, -sign),
          t === -1
            ? `$(-E)^{${m}}$의 부호를 잘못 정하였다.`
            : `$A^3=-E$로 잘못 계산하여 부호를 바꾸었다.`,
        ],
        [
          name(r + 1, sign),
          `$${n}$을 $3$으로 나눈 나머지를 $${(r + 1) % 3}$로 잘못 구하였다.`,
        ],
        [
          name(r + 2, sign),
          `$${n}$을 $3$으로 나눈 나머지를 $${(r + 2) % 3}$로 잘못 구하였다.`,
        ],
        [name(m, sign), `$3$으로 나눈 몫 $${m}$을 지수로 보았다.`],
        [name(r + 1, -sign), `나머지와 부호를 모두 잘못 정하였다.`],
      ];
      const seen = new Set([v]);
      const wrong = list
        .filter(([c]) => !seen.has(c) && seen.add(c))
        .slice(0, 4);
      need(wrong.length === 4, "서로 다른 오답이 넷이 아닙니다.");
      const A2 = mul(A, A);
      return {
        branch: t === 1 ? "세제곱이 단위행렬" : "세제곱이 단위행렬의 음수",
        slots: [mat(A), n],
        answer: v,
        steps: [
          `$A^2=AA=${mat(A2)}$이고, $A^3=A^2A=${mat(A3)}=${t === 1 ? "" : "-"}E$이다.`,
          `$${n}=3\\times ${m}${r ? `+${r}` : ""}$이므로 $A^{${n}}=(A^3)^{${m}}${r ? (r === 1 ? "A" : "A^2") : ""}$이다.`,
          t === 1
            ? `$E^{${m}}=E$이므로 $A^{${n}}=${v.replaceAll("$", "")}$이다.`
            : `$(-E)^{${m}}=${sign < 0 ? "-" : ""}E$이므로 $A^{${n}}=${v.replaceAll("$", "")}$이다.`,
          `따라서 $A^{${n}}$과 같은 행렬은 ${v}이다.`,
        ],
        wrong,
      };
    },
    check([a, n]) {
      const A = readM(a);
      const P = mPow(A, Number(n));
      const unit: SM = sm(I2);
      const C = mPow(A, 3).map((r) => r.map((v) => num(v)));
      need(
        Math.abs(C[0][0]) === 1 &&
          C[0][1] === 0 &&
          C[1][0] === 0 &&
          C[1][1] === C[0][0],
        "세제곱이 단위행렬이나 그 음수가 아닙니다.",
      );
      const cands: [string, SM][] = [
        ["E", unit],
        ["A", A],
        ["A^2", mMul(A, A)],
      ];
      const key = (X: SM) => JSON.stringify(X.map((r) => r.map((v) => num(v))));
      const neg = (X: SM) => X.map((r) => r.map((v) => exact(-num(v))));
      const hit = cands.flatMap(([nm, X]) => [
        ...(key(X) === key(P) ? [`$${nm}$`] : []),
        ...(key(neg(X)) === key(P) ? [`$-${nm}$`] : []),
      ]);
      need(hit.length === 1, "보기의 꼴로 나타낼 수 없습니다.");
      return res(hit[0]);
    },
  }),
  spec({
    key: "unit-square-difference",
    format: "객관식",
    difficulty: "응용",
    title: "단위행렬의 실수배를 더하고 뺀 두 제곱의 차",
    ability: "calculation",
    plan: "A와 kE는 바꾸어 곱할 수 있으므로 (A+kE)^2-(A-kE)^2=4kA로 정리하여 성분을 구한다.",
    why: "단위행렬과의 곱은 순서를 바꿀 수 있어 수의 곱셈 공식이 그대로 성립함을 써야 계산이 줄어든다.",
    concepts: [2, 5],
    pre: [PRODUCT, SCALAR],
    idle: {
      slots: [0],
      why: "식을 정리하면 A의 실수배만 남으므로, (1, 1) 성분이 아닌 A의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `행렬 $A=@$와 단위행렬 $E$에 대하여 행렬 $(A+@E)^2-(A-@E)^2$의 $(1, 1)$ 성분은?`,
    args: [
      [
        [
          [-3, 3],
          [-2, 1],
        ],
        2,
        0,
      ],
      [
        [
          [-1, -3],
          [-2, 1],
        ],
        3,
        1,
      ],
      [
        [
          [3, 1],
          [3, 2],
        ],
        2,
        2,
      ],
      [
        [
          [1, -3],
          [-1, 4],
        ],
        2,
        3,
      ],
      [
        [
          [4, -2],
          [-3, 1],
        ],
        3,
        4,
      ],
    ] as [A: M, k: number, under: number][],
    make(A: M, k: number, under: number) {
      const a = A[0][0];
      const v = 4 * k * a;
      const ones = A[0][0] + A[0][1] + A[0][0] + A[1][0];
      return {
        branch: a > 0 ? "성분이 양수" : "성분이 음수",
        slots: [mat(A), k, k],
        answer: `$${v}$`,
        steps: [
          `$A(${k}E)=(${k}E)A=${k}A$, $(${k}E)^2=${k * k}E$이다.`,
          `$(A+${k}E)^2=A^2+${2 * k}A+${k * k}E$, $(A-${k}E)^2=A^2-${2 * k}A+${k * k}E$이다.`,
          `두 식을 빼면 $${4 * k}A$이다.`,
          `따라서 구하는 성분은 $${4 * k}\\times ${wrap(a)}=${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              0,
              `$(A+${k}E)^2=A^2+${k * k}E$, $(A-${k}E)^2=A^2+${k * k}E$로 보아 차를 영행렬로 놓았다.`,
            ],
            [
              2 * k * a,
              `$(A+${k}E)^2$에서 $${2 * k}A$만 남기고 $(A-${k}E)^2$의 $-${2 * k}A$를 빼지 않았다.`,
            ],
            [2 * k * ones, `단위행렬 $E$의 성분을 모두 $1$로 보아 계산하였다.`],
            [
              v + 2 * k * k,
              `$(A-${k}E)^2$을 $A^2-${2 * k}A-${k * k}E$로 펼쳤다.`,
            ],
            [4 * a, `$${k}E$를 $E$로 보아 $4A$의 성분을 구하였다.`],
          ],
          under,
        ),
      };
    },
    check([a, k1, k2]) {
      const A = readM(a);
      const shift = (s: number) =>
        A.map((r, x) => r.map((u, y) => (x === y ? E(`${num(u) + s}`) : u)));
      const P = mMul(shift(num(E(k1))), shift(num(E(k1))));
      const Q = mMul(shift(-num(E(k2))), shift(-num(E(k2))));
      return res(num(P[0][0]) - num(Q[0][0]));
    },
  }),
  spec({
    key: "distribute-given-products",
    format: "단답형",
    difficulty: "응용",
    title: "두 곱이 주어질 때 분배법칙으로 구하는 곱",
    ability: "calculation",
    plan: "A(pB+qC)=pAB+qAC로 펼쳐 주어진 두 곱으로 계산한다.",
    why: "B, C를 모르므로 곱을 직접 할 수 없고, 분배법칙과 실수배의 성질로 주어진 곱만 써야 한다.",
    concepts: [5],
    pre: [PRODUCT, SCALAR],
    prompt: `세 이차정사각행렬 $A$, $B$, $C$에 대하여 $AB=@$, $AC=@$일 때, 행렬 $A(@)$의 모든 성분의 합을 구하시오.`,
    args: [
      [
        [
          [1, 2],
          [0, -1],
        ],
        [
          [3, -1],
          [2, 1],
        ],
        2,
        -1,
      ],
      [
        [
          [2, -3],
          [1, 4],
        ],
        [
          [-1, 0],
          [2, 2],
        ],
        3,
        1,
      ],
      [
        [
          [0, 5],
          [-2, 1],
        ],
        [
          [1, 1],
          [-3, 4],
        ],
        -2,
        3,
      ],
      [
        [
          [3, 1],
          [1, -2],
        ],
        [
          [2, -4],
          [1, 0],
        ],
        1,
        -2,
      ],
      [
        [
          [-1, 2],
          [4, 1],
        ],
        [
          [0, 3],
          [-2, 1],
        ],
        2,
        2,
      ],
    ] as [P: M, Q: M, p: number, q: number][],
    make(P: M, Q: M, p: number, q: number) {
      const R = P.map((r, i) => r.map((v, j) => p * v + q * Q[i][j]));
      const v = total(R);
      const combo = `${co(p)}B${q < 0 ? "-" : "+"}${co(Math.abs(q))}C`;
      return {
        branch: q < 0 ? "두 곱의 차" : "두 곱의 합",
        slots: [mat(P), mat(Q), combo],
        answer: `$${v}$`,
        steps: [
          `분배법칙과 실수배의 성질에 의하여 $A(${combo})=${co(p)}AB${q < 0 ? "-" : "+"}${co(Math.abs(q))}AC$이다.`,
          `$${co(p)}AB${q < 0 ? "-" : "+"}${co(Math.abs(q))}AC=${mat(R)}$이다.`,
          `따라서 모든 성분의 합은 $${R.flat()
            .map((x, k) => (k === 0 ? `${x}` : sgn(x)))
            .join("")}=${v}$이다.`,
        ],
      };
    },
    check([p, q, combo]) {
      const m = /^(-?\d*)B([+-]\d*)C$/.exec(combo.trim());
      need(!!m, "식을 읽을 수 없습니다.");
      const c = (s: string) =>
        s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);
      const [P, Q] = [readM(p), readM(q)];
      const R = P.map((r, i) =>
        r.map((v, j) => c(m![1]) * num(v) + c(m![2]) * num(Q[i][j])),
      );
      return res(R.flat().reduce((s, x) => s + x, 0));
    },
  }),
  spec({
    key: "associate-shortcut",
    format: "단답형",
    difficulty: "응용",
    title: "결합법칙으로 줄이는 세 행렬의 곱",
    ability: "reasoning",
    plan: "결합법칙에 의하여 ABC=A(BC)이고, BC가 단위행렬의 실수배이므로 ABC는 A의 실수배이다.",
    why: "앞에서부터 곱하면 계산이 길지만, 뒤의 두 행렬을 먼저 곱하면 단위행렬의 실수배가 나와 한 번에 끝난다.",
    concepts: [2, 5],
    pre: [PRODUCT, SCALAR],
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 행렬 $ABC$의 모든 성분의 합을 구하시오.`,
    args: [
      [
        [
          [1, -2],
          [3, 0],
        ],
        [
          [2, 1],
          [1, 1],
        ],
        [
          [1, -1],
          [-1, 2],
        ],
      ],
      [
        [
          [2, 1],
          [-1, 3],
        ],
        [
          [3, 1],
          [2, 1],
        ],
        [
          [2, -2],
          [-4, 6],
        ],
      ],
      [
        [
          [-1, 2],
          [0, 1],
        ],
        [
          [1, 2],
          [1, 3],
        ],
        [
          [9, -6],
          [-3, 3],
        ],
      ],
      [
        [
          [3, -2],
          [1, 1],
        ],
        [
          [2, 3],
          [1, 2],
        ],
        [
          [-4, 6],
          [2, -4],
        ],
      ],
      [
        [
          [1, 1],
          [-2, -1],
        ],
        [
          [1, -1],
          [2, -1],
        ],
        [
          [-4, 4],
          [-8, 4],
        ],
      ],
    ] as [A: M, B: M, C: M][],
    make(A: M, B: M, C: M) {
      const BC = mul(B, C);
      const k = BC[0][0];
      need(
        BC[0][1] === 0 && BC[1][0] === 0 && BC[1][1] === k,
        "BC가 단위행렬의 실수배가 아닙니다.",
      );
      const v = k * total(A);
      need(total(mul(mul(A, B), C)) === v, "결합법칙과 맞지 않습니다.");
      return {
        branch: k > 0 ? "BC가 단위행렬의 양수배" : "BC가 단위행렬의 음수배",
        slots: [mat(A), mat(B), mat(C)],
        answer: `$${v}$`,
        steps: [
          `결합법칙에 의하여 $ABC=A(BC)$이다.`,
          `단위행렬을 $E$라 하면 $BC=${mat(BC)}=${co(k)}E$이다.`,
          `$A(BC)=A(${co(k)}E)=${co(k)}A=${mat(kx(k, A))}$이다.`,
          `따라서 모든 성분의 합은 $${kx(k, A)
            .flat()
            .map((x, i) => (i === 0 ? `${x}` : sgn(x)))
            .join("")}=${v}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      const P = mMul(mMul(readM(a), readM(b)), readM(c));
      const BC = mMul(readM(b), readM(c)).map((r) => r.map((x) => num(x)));
      const k = BC[0][0];
      need(
        BC[0][1] === 0 && BC[1][0] === 0 && BC[1][1] === k,
        "BC가 단위행렬의 실수배가 아닙니다.",
      );
      return res(
        P.flat().reduce((s, x) => s + num(x), 0),
        [E(`${k}E`)],
      );
    },
  }),
  spec({
    key: "difference-of-squares-unknown",
    format: "서술형",
    difficulty: "응용",
    title: "합과 차의 곱이 제곱의 차가 되는 조건",
    ability: "reasoning",
    plan: "(A+B)(A-B)를 펼치면 A^2-AB+BA-B^2이므로 등식이 성립할 조건은 AB=BA이고, 두 곱의 성분을 견주어 x를 구한다.",
    why: "곱셈 공식이 성립하는 조건을 전개로 찾아낸 뒤, 그 조건을 성분의 등식으로 바꾸어 풀어야 한다.",
    concepts: [1, 5],
    pre: [PRODUCT, LINEAR],
    prompt: `두 행렬 $A=\\begin{pmatrix}@&x\\\\@&@\\end{pmatrix}$, $B=@$에 대하여 $(A+B)(A-B)=A^2-B^2$일 때, 실수 $x$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        1,
        2,
        5,
        [
          [1, 2],
          [1, 3],
        ],
        4,
      ],
      [
        3,
        6,
        1,
        [
          [2, -1],
          [3, 1],
        ],
        -2,
      ],
      [
        1,
        4,
        -1,
        [
          [0, 3],
          [2, -1],
        ],
        6,
      ],
      [
        -1,
        -2,
        1,
        [
          [1, -2],
          [-1, 2],
        ],
        -4,
      ],
      [
        4,
        6,
        -2,
        [
          [3, 1],
          [2, 1],
        ],
        3,
      ],
    ] as [a: number, b: number, c: number, B: M, x: number][],
    make(a: number, b: number, c: number, B: M, x: number) {
      const A = [
        [a, x],
        [b, c],
      ];
      const [AB, BA] = [mul(A, B), mul(B, A)];
      need(
        JSON.stringify(AB) === JSON.stringify(BA),
        "AB와 BA가 같지 않습니다.",
      );
      const [[p, q], [r, s]] = B;
      const slip = r / (q * b);
      need(q * b !== 0 && slip !== x, "나누는 오류가 답을 냅니다.");
      const ab11 = linT([r, 0, a * p]);
      const ba11 = `${p * a + q * b}`;
      return {
        branch: x > 0 ? "x가 양수" : "x가 음수",
        slots: [a, b, c, mat(B)],
        answer: `$${x}$`,
        steps: [
          `분배법칙에 의하여 $(A+B)(A-B)=A^2-AB+BA-B^2$이므로, 등식이 성립하려면 $-AB+BA=O$, 곧 $AB=BA$이어야 한다.`,
          row(
            `$AB$의 $(1, 1)$ 성분은 $A$의 제$1$행과 $B$의 제$1$열로 구하므로 $${ab11}$이다.`,
            `$AB$의 $(1, 1)$ 성분을 구하는 식을 세웠으나 정리하지 못했다.`,
            [`$AB$를 모두 구해 $(1, 1)$ 성분을 읽어도 $${ab11}$이다.`, ab11],
            [
              `$A$의 제$1$행과 $B$의 제$1$행을 곱하여 $${linT([q, 0, a * p])}$로 놓았다.`,
              linT([q, 0, a * p]),
            ],
            ab11,
          ),
          row(
            `$BA$의 $(1, 1)$ 성분은 $B$의 제$1$행과 $A$의 제$1$열로 구하므로 $${entryT(B, A, 0, 0)}$이다.`,
            `$BA$의 $(1, 1)$ 성분을 구하는 식을 세웠으나 계산을 끝내지 못했다.`,
            [`$BA$를 모두 구해 $(1, 1)$ 성분을 읽어도 $${ba11}$이다.`, ba11],
            [
              `$BA$의 성분도 $A$의 제$1$행과 $B$의 제$1$열로 계산하여 $${ab11}$로 놓았다.`,
              ab11,
            ],
            ba11,
          ),
          row(
            `$${ab11}=${ba11}$이므로 $x=${x}$이다.`,
            `$(1, 1)$ 성분을 견준 등식을 세웠으나 풀지 못했다.`,
            [
              `$(1, 2)$ 성분을 견준 등식 $${linT([s, 0, a * q])}=${linT([p, 0, q * c])}$을 풀어도 $x=${x}$이다.`,
              `${x}`,
            ],
            [
              `$${co(r)}x=${q * b}$의 양변을 $${q * b}$로 나누어 $x=${frT(slip)}$로 놓았다.`,
              frT(slip),
            ],
            `${x}`,
          ),
          `$x=${x}$이면 $AB=BA=${mat(AB)}$로 나머지 성분도 모두 같다.`,
          `따라서 $x=${x}$이다.`,
        ],
      };
    },
    check([a, b, c, bm]) {
      const A: SM = [
        [E(a), E("x")],
        [E(b), E(c)],
      ];
      const B = readM(bm);
      const [AB, BA] = [mMul(A, B), mMul(B, A)];
      const eqs = AB.flatMap((r, i) => r.map((v, j) => minus(v, BA[i][j])));
      const usable = eqs.filter(
        (t) => num(put(t, "x", exact(1))) !== num(put(t, "x", exact(0))),
      );
      need(usable.length > 0, "x를 정할 수 없습니다.");
      const [x] = solve([usable[0]], ["x"]).map((v) => num(rat(v)));
      need(
        eqs.every((t) => num(put(t, "x", exact(x))) === 0),
        "AB와 BA가 같아지지 않습니다.",
      );
      return res(x, [AB[0][0]], [int(BA[0][0])], [eq("x", x)]);
    },
  }),
  spec({
    key: "zero-product-reversed",
    format: "서술형",
    difficulty: "응용",
    title: "곱이 영행렬인 두 행렬을 바꾸어 곱한 행렬",
    ability: "reasoning",
    plan: "AB=O의 제1열에서 a, b를 구한 뒤 BA를 계산하여, AB=O이어도 BA는 영행렬이 아닐 수 있음을 확인한다.",
    why: "영행렬이 아닌 두 행렬의 곱이 영행렬이 되는 조건으로 미지수를 정하고, 순서를 바꾼 곱을 다시 계산해야 한다.",
    concepts: [1, 3],
    pre: [PRODUCT, LINEAR],
    prompt: `두 행렬 $A=\\begin{pmatrix}a&@\\\\@&b\\end{pmatrix}$, $B=@$에 대하여 $AB=O$일 때, 행렬 $BA$의 $@$ 성분을 구하고, 그 과정을 서술하시오. (단, $O$는 영행렬이다.)`,
    args: [
      [2, 3, [2, -1], -3, [1, 0]],
      [-1, 2, [1, 2], 2, [0, 1]],
      [3, -4, [3, -2], 1, [0, 0]],
      [4, 1, [2, -1], -1, [0, 1]],
      [-2, -3, [1, -1], 3, [1, 1]],
    ] as [
      p: number,
      q: number,
      uw: [number, number],
      k: number,
      at: [number, number],
    ][],
    make(
      p: number,
      q: number,
      [u, w]: [number, number],
      k: number,
      [i, j]: [number, number],
    ) {
      const [a, b] = [(-p * w) / u, (-q * u) / w];
      need(
        Number.isInteger(a) && Number.isInteger(b),
        "a, b가 정수가 아닙니다.",
      );
      const A = [
        [a, p],
        [q, b],
      ];
      const B = [
        [u, k * u],
        [w, k * w],
      ];
      need(
        mul(A, B).every((r) => r.every((v) => v === 0)),
        "AB가 영행렬이 아닙니다.",
      );
      const BA = mul(B, A);
      const v = BA[i][j];
      need(v !== 0, "답이 0입니다.");
      // 흔한 오류: BA=O로 보아 B의 제1행과 A의 두 열로 식을 세움
      const [a2, b2] = [-k * q, -p / k];
      need(!(a2 === a && b2 === b), "흔한 오류가 답을 냅니다.");
      const at = pt(i + 1, j + 1);
      return {
        branch:
          k > 0 ? "B의 제2열이 제1열의 양수배" : "B의 제2열이 제1열의 음수배",
        slots: [p, q, mat(B), at],
        answer: `$${v}$`,
        steps: [
          `$AB=O$는 $AB$의 네 성분이 모두 $0$이라는 뜻이다.`,
          row(
            `$AB$의 $(1, 1)$ 성분은 $${co(u)}a${sgn(p * w)}$, $(2, 1)$ 성분은 $${q * u}${w < 0 ? "-" : "+"}${co(Math.abs(w))}b$이므로 $a=${a}$, $b=${b}$이다.`,
            `$AB$의 성분으로 등식을 세웠으나 $a$, $b$ 가운데 하나만 구했다.`,
            [
              `$B$의 제$2$열이 제$1$열의 $${k}$배이므로 $AB$의 제$2$열의 성분으로 등식을 세워도 $a=${a}$, $b=${b}$이다.`,
              `${a};${b}`,
            ],
            [
              `$BA=O$로 보아 $B$의 제$1$행과 $A$의 두 열로 등식을 세워 $a=${a2}$, $b=${frT(b2)}$로 구했다.`,
              `${a2};${frT(b2)}`,
            ],
            `${a};${b}`,
          ),
          row(
            `$A=${mat(A)}$이므로 $BA$의 $${at}$ 성분은 $${entryT(B, A, i, j)}$이다.`,
            `$a$, $b$를 넣은 $A$를 썼으나 $BA$의 성분을 끝까지 계산하지 못했다.`,
            [
              `$BA=${mat(BA)}$를 모두 구해 $${at}$ 성분을 읽어도 $${v}$이다.`,
              `${v}`,
            ],
            [`$AB=O$이므로 $BA=O$로 보아 $0$으로 놓았다.`, "0"],
            `${v}`,
          ),
          `이처럼 $A\\neq O$, $B\\neq O$이고 $AB=O$이어도 $BA\\neq O$일 수 있다.`,
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([p, q, bm, t]) {
      const [i, j] = readPlace(t);
      const A: SM = [
        [E("a"), E(p)],
        [E(q), E("b")],
      ];
      const B = readM(bm);
      const AB = mMul(A, B);
      const [a, b] = solve([AB[0][0], AB[1][0]], ["a", "b"]).map((v) =>
        num(rat(v)),
      );
      const at = (s: Sum) => num(put(put(s, "a", exact(a)), "b", exact(b)));
      need(
        AB.flat().every((s) => at(s) === 0),
        "AB가 영행렬이 되지 않습니다.",
      );
      const BA = mMul(B, A);
      const v = at(BA[i][j]);
      return res(v, [eq("a", a), eq("b", b)], [v]);
    },
  }),
];
