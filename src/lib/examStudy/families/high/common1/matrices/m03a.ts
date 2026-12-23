/**
 * HC10403 행렬의 곱셈 — 기본 · 응용.
 *
 * 두 행렬의 곱의 정의, 곱할 수 있는 두 행렬의 크기, 한 번씩 곱해 나가는 거듭제곱, 표를 행렬의 곱으로 계산하기만
 * 쓴다. 곱셈의 교환법칙이 성립하지 않는다는 것, 단위행렬, 영행렬이 되는 곱, 되풀이되는 거듭제곱, 결합법칙과
 * 분배법칙은 다음 차시(HC10404)의 것이라 쓰지 않는다.
 */
import { E, eq, int, minus, need, put, rat, res, solve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, mPow, readM, readTable, type SM } from "./check";
import {
  dotT,
  entryT,
  frT,
  linT,
  mat,
  mul,
  pow,
  row,
  sgn,
  table,
  wrap,
  wrongs,
  type M,
} from "./kit";
import { LINEAR, MATRIX, TABLE } from "./names";

/** 발문의 `$@$` 자리에 넣는 성분의 자리 */
export const pt = (i: number, j: number) => `(${i}, ${j})`;
export const readPlace = (t: string) => {
  const m = /^\((\d), (\d)\)$/.exec(t.trim());
  need(!!m, "성분의 자리를 읽을 수 없습니다.");
  return [Number(m![1]) - 1, Number(m![2]) - 1] as const;
};
/** 행렬의 크기 `2\times 3` */
export const sizeT = (m: M) => `${m.length}\\times ${m[0].length}`;
/** 문자 앞의 계수. 1, -1은 쓰지 않는다. */
export const co = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 표의 칸을 수의 행렬로 */
const tableM = (text: string): SM => readTable(text).rows.map((r) => r.cells);
/** 성분을 차례로 적는 글. `$2$, $-1$` */
const listT = (vs: readonly number[]) => vs.map((v) => `$${v}$`).join(", ");
const column = (m: M, j: number) => m.map((r) => r[j]);

export const m03a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "product-entry",
    format: "객관식",
    difficulty: "기본",
    title: "두 행렬의 곱의 한 성분",
    ability: "calculation",
    plan: "AB의 (i, j) 성분은 A의 제i행의 성분과 B의 제j열의 성분을 차례로 곱하여 더한 것이다.",
    why: "곱의 성분의 정의를 한 번 쓰면 된다.",
    concepts: [1],
    pre: [MATRIX],
    idle: {
      slots: [0, 1],
      why: "묻는 성분에 쓰이지 않는 행과 열의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $@$ 성분은?`,
    args: [
      [
        [
          [-1, -2],
          [3, 2],
        ],
        [
          [-2, 2],
          [4, -2],
        ],
        [0, 0],
        0,
      ],
      [
        [
          [3, 2],
          [3, -2],
        ],
        [
          [-3, 4],
          [-1, -2],
        ],
        [0, 1],
        3,
      ],
      [
        [
          [-1, 1],
          [3, 4],
        ],
        [
          [2, -1],
          [-2, 4],
        ],
        [1, 1],
        1,
      ],
      [
        [
          [2, 2],
          [3, -1],
        ],
        [
          [3, -2],
          [2, 3],
        ],
        [1, 0],
        2,
      ],
      [
        [
          [4, 3],
          [-3, -3],
        ],
        [
          [-2, 4],
          [3, 3],
        ],
        [0, 1],
        4,
      ],
    ] as [A: M, B: M, at: [number, number], under: number][],
    make(A: M, B: M, [i, j]: [number, number], under: number) {
      const v = mul(A, B)[i][j];
      const r = `제$${i + 1}$행`;
      const c = `제$${j + 1}$열`;
      return {
        branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [mat(A), mat(B), pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          `행렬 $AB$의 $${pt(i + 1, j + 1)}$ 성분은 $A$의 ${r}의 성분과 $B$의 ${c}의 성분을 차례로 곱하여 더한 것이다.`,
          `$A$의 ${r}의 성분은 ${listT(A[i])}이고, $B$의 ${c}의 성분은 ${listT(column(B, j))}이다.`,
          `따라서 구하는 성분은 $${entryT(A, B, i, j)}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              A[i][0] * B[j][0] + A[i][1] * B[j][1],
              `$A$의 ${r}과 $B$의 제$${j + 1}$행을 곱하였다.`,
            ],
            [
              A[0][i] * B[0][j] + A[1][i] * B[1][j],
              `$A$의 제$${i + 1}$열과 $B$의 ${c}을 곱하였다.`,
            ],
            [
              mul(B, A)[i][j],
              `곱하는 순서를 바꾸어 $B$의 ${r}과 $A$의 ${c}을 곱하였다.`,
            ],
            ...(i !== j
              ? ([
                  [
                    mul(A, B)[j][i],
                    `행과 열의 번호를 바꾸어 $${pt(j + 1, i + 1)}$ 성분을 구하였다.`,
                  ],
                ] as const)
              : []),
            [A[i][j] * B[i][j], "같은 자리의 성분끼리만 곱하였다."],
            [
              A[i][0] * B[0][j] - A[i][1] * B[1][j],
              "두 곱을 더하지 않고 빼었다.",
            ],
          ],
          under,
        ),
      };
    },
    check([a, b, t]) {
      const [i, j] = readPlace(t);
      return res(int(mMul(readM(a), readM(b))[i][j]));
    },
  }),
  spec({
    key: "computable-product",
    format: "객관식",
    difficulty: "기본",
    title: "계산할 수 있는 두 행렬의 곱",
    ability: "understanding",
    plan: "세 행렬의 크기를 읽고, 앞 행렬의 열의 수와 뒤 행렬의 행의 수가 같은 곱을 찾는다.",
    why: "곱할 수 있는 크기의 조건 하나를 보기마다 적용하면 된다.",
    concepts: [2],
    pre: [MATRIX],
    idle: {
      slots: [0, 1, 2],
      why: "계산할 수 있는지는 행렬의 크기로만 정해지므로 성분의 값은 바꾸어도 답이 그대로이다.",
    },
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 다음 중 계산할 수 있는 것은?`,
    args: [
      [
        [[2, -1]],
        [[3, 1]],
        [
          [1, 0, -2],
          [4, 1, 3],
        ],
        ["AC", "AB", "CB", "A^2", "B^2"],
      ],
      [
        [[-1, 3]],
        [[2], [0], [-3]],
        [[4, -2]],
        ["BC", "AB", "AC", "A^2", "B^2"],
      ],
      [
        [[1, 4]],
        [
          [2, -1, 0],
          [3, 1, -2],
        ],
        [[-3, 2]],
        ["CB", "BA", "AC", "A^2", "B^2"],
      ],
      [
        [[-2], [1]],
        [[3, 0, -1]],
        [
          [1, -1, 2],
          [0, 2, 1],
          [3, 1, 0],
        ],
        ["C^2", "BA", "CB", "A^2", "B^2"],
      ],
      [
        [[3], [-1]],
        [
          [1, -2],
          [0, 3],
          [2, 1],
        ],
        [[-2], [5]],
        ["BA", "AC", "CB", "A^2", "B^2"],
      ],
    ] as [A: M, B: M, C: M, choices: string[]][],
    make(A: M, B: M, C: M, choices: string[]) {
      const size: Record<string, M> = { A, B, C };
      const parts = (x: string) =>
        x.endsWith("^2") ? [x[0], x[0]] : [x[0], x[1]];
      const can = (x: string) => {
        const [p, q] = parts(x).map((L) => size[L]);
        return p[0].length === q.length;
      };
      need(can(choices[0]), "정답을 계산할 수 없습니다.");
      need(
        choices.slice(1).every((x) => !can(x)),
        "계산할 수 있는 오답이 있습니다.",
      );
      const shown = (x: string) =>
        x.endsWith("^2") ? `${x}=${x[0]}${x[0]}` : x;
      const why = (x: string) => {
        const [P, Q] = parts(x);
        const [p, q] = [size[P], size[Q]];
        if (P === Q)
          return `$${P}$의 행의 수는 $${p.length}$, 열의 수는 $${p[0].length}$이므로 $${shown(x)}$는 계산할 수 없다.`;
        return `$${P}$의 열의 수는 $${p[0].length}$, $${Q}$의 행의 수는 $${q.length}$이므로 $${x}$는 계산할 수 없다.`;
      };
      const reason = (x: string) => {
        const [P, Q] = parts(x);
        const [p, q] = [size[P], size[Q]];
        if (P === Q)
          return `$${P}$는 $${P}$ 자신과는 언제나 곱할 수 있다고 보았다.`;
        if (p.length === q[0].length)
          return `$${P}$의 행의 수와 $${Q}$의 열의 수가 같으면 곱할 수 있다고 보았다.`;
        if (p.length === q.length && p[0].length === q[0].length)
          return `덧셈처럼 두 행렬의 크기가 같으면 곱할 수 있다고 보았다.`;
        throw Error(`까닭을 댈 수 없는 오답 ${x}`);
      };
      const [P, Q] = parts(choices[0]);
      return {
        branch: P === Q ? "정사각행렬의 제곱" : "서로 다른 두 행렬의 곱",
        slots: [mat(A), mat(B), mat(C)],
        answer: `$${choices[0]}$`,
        steps: [
          `$A$는 $${sizeT(A)}$ 행렬, $B$는 $${sizeT(B)}$ 행렬, $C$는 $${sizeT(C)}$ 행렬이다.`,
          `두 행렬의 곱은 앞 행렬의 열의 수와 뒤 행렬의 행의 수가 같을 때만 계산할 수 있다.`,
          choices.slice(1).map(why).join(" "),
          P === Q
            ? `$${P}$의 행의 수와 열의 수가 모두 $${size[P][0].length}$이므로 $${shown(choices[0])}$는 계산할 수 있다.`
            : `$${P}$의 열의 수와 $${Q}$의 행의 수가 모두 $${size[P][0].length}$이므로 $${shown(choices[0])}$는 계산할 수 있다.`,
          `따라서 계산할 수 있는 것은 $${choices[0]}$이다.`,
        ],
        wrong: choices.slice(1).map((x) => [x, reason(x)] as [string, string]),
      };
    },
    check([a, b, c], _form, choices) {
      const size: Record<string, SM> = {
        A: readM(a),
        B: readM(b),
        C: readM(c),
      };
      const ok = choices.filter((t) => {
        const m = /^\$([ABC])(?:\^2|([ABC]))\$$/.exec(t.trim());
        need(!!m, `보기를 읽을 수 없습니다. ${t}`);
        const [p, q] = [size[m![1]], size[m![2] ?? m![1]]];
        return p[0].length === q.length;
      });
      need(ok.length === 1, "계산할 수 있는 보기가 하나가 아닙니다.");
      return res(ok[0]);
    },
  }),
  spec({
    key: "cube-entry",
    format: "단답형",
    difficulty: "기본",
    title: "행렬의 세제곱의 한 성분",
    ability: "calculation",
    plan: "A^2=AA를 먼저 구하고, A^3=A^2A의 (i, j) 성분을 A^2의 제i행과 A의 제j열로 계산한다.",
    why: "곱셈을 두 번 차례로 하면 된다.",
    concepts: [1, 3],
    pre: [MATRIX],
    prompt: `행렬 $A=@$에 대하여 행렬 $A^3$의 $@$ 성분을 구하시오.`,
    args: [
      [
        [
          [1, 2],
          [-1, 1],
        ],
        [0, 1],
      ],
      [
        [
          [2, -1],
          [1, 0],
        ],
        [1, 0],
      ],
      [
        [
          [0, 1],
          [-2, 3],
        ],
        [1, 1],
      ],
      [
        [
          [1, -2],
          [3, 1],
        ],
        [0, 0],
      ],
      [
        [
          [3, 1],
          [-1, 0],
        ],
        [0, 1],
      ],
    ] as [A: M, at: [number, number]][],
    make(A: M, [i, j]: [number, number]) {
      const A2 = pow(A, 2);
      const v = pow(A, 3)[i][j];
      return {
        branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [mat(A), pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=${mat(A)}${mat(A)}=${mat(A2)}$이다.`,
          `$A^3=A^2A$이므로 $A^3$의 $${pt(i + 1, j + 1)}$ 성분은 $A^2$의 제$${i + 1}$행의 성분과 $A$의 제$${j + 1}$열의 성분을 차례로 곱하여 더한 것이다.`,
          `따라서 구하는 성분은 $${entryT(A2, A, i, j)}$이다.`,
        ],
      };
    },
    check([a, t]) {
      const [i, j] = readPlace(t);
      return res(int(mPow(readM(a), 3)[i][j]));
    },
  }),
  spec({
    key: "sales-table-entry",
    format: "단답형",
    difficulty: "기본",
    title: "두 표를 곱한 행렬의 한 성분",
    ability: "problem_solving",
    plan: "두 표를 행렬로 나타내고, 묻는 성분을 앞 행렬의 행과 뒤 행렬의 열의 곱의 합으로 계산한다.",
    why: "표를 행렬로 옮기고 곱의 성분 하나를 계산하면 된다.",
    concepts: [1, 4],
    pre: [TABLE],
    idle: {
      slots: [0, 1],
      why: "묻는 성분에 쓰이지 않는 칸의 수는 바꾸어도 답이 그대로이다.",
    },
    prompt: `다음 첫째 표는 어느 가게에서 두 요일에 팔린 두 가지 물건의 개수를, 둘째 표는 물건 한 개의 값과 재료비를 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 할 때, 행렬 $AB$의 $@$ 성분을 구하시오.`,
    args: [
      [
        ["김밥", "라면"],
        ["토요일", "일요일"],
        [
          [30, 20],
          [40, 25],
        ],
        [
          [3000, 1200],
          [4000, 1500],
        ],
        [1, 0],
      ],
      [
        ["식빵", "쿠키"],
        ["월요일", "화요일"],
        [
          [12, 30],
          [15, 24],
        ],
        [
          [3500, 1400],
          [1500, 500],
        ],
        [0, 1],
      ],
      [
        ["떡볶이", "순대"],
        ["금요일", "토요일"],
        [
          [25, 18],
          [32, 20],
        ],
        [
          [4500, 1800],
          [5000, 2200],
        ],
        [1, 1],
      ],
      [
        ["우동", "만두"],
        ["수요일", "목요일"],
        [
          [16, 22],
          [20, 14],
        ],
        [
          [5500, 2000],
          [3000, 1100],
        ],
        [0, 0],
      ],
      [
        ["주스", "샌드위치"],
        ["토요일", "일요일"],
        [
          [40, 15],
          [36, 24],
        ],
        [
          [2500, 900],
          [4000, 1600],
        ],
        [1, 0],
      ],
    ] as [items: string[], days: string[], A: M, B: M, at: [number, number]][],
    make(
      items: string[],
      days: string[],
      A: M,
      B: M,
      [i, j]: [number, number],
    ) {
      const v = mul(A, B)[i][j];
      const what = ["값", "재료비"][j];
      return {
        branch: j === 0 ? "판매액" : "재료비",
        slots: [
          table(
            "요일",
            items,
            A.map((r, k) => [days[k], r] as const),
          ),
          table(
            "물건",
            ["값", "재료비"],
            B.map((r, k) => [items[k], r] as const),
          ),
          pt(i + 1, j + 1),
        ],
        answer: `$${v}$`,
        steps: [
          `첫째 표에서 $A=${mat(A)}$이고, 둘째 표에서 $B=${mat(B)}$이다.`,
          `$AB$의 $${pt(i + 1, j + 1)}$ 성분은 $A$의 제$${i + 1}$행과 $B$의 제$${j + 1}$열의 성분을 차례로 곱하여 더한 것으로, ${days[i]}에 팔린 물건의 ${what}의 합이다.`,
          `따라서 구하는 성분은 $${entryT(A, B, i, j)}$이다.`,
        ],
      };
    },
    check([t1, t2, t]) {
      const [i, j] = readPlace(t);
      return res(int(mMul(tableM(t1), tableM(t2))[i][j]));
    },
  }),
  spec({
    key: "column-product-unknowns",
    format: "서술형",
    difficulty: "기본",
    title: "곱이 주어진 열 행렬과 행렬의 성분",
    ability: "calculation",
    plan: "AX를 성분으로 계산한 뒤 주어진 행렬과 같은 자리의 성분을 비교해 a, b를 구한다.",
    why: "곱의 정의와 두 행렬이 같을 조건을 차례로 쓰면 된다.",
    concepts: [1],
    pre: [LINEAR, MATRIX],
    prompt: `두 행렬 $A=\\begin{pmatrix}a&@\\\\@&b\\end{pmatrix}$, $X=@$에 대하여 $AX=@$일 때, 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 3, 1, -1, 3, 2],
      [-1, 4, 2, 3, 2, -1],
      [3, -2, -2, 1, 1, 3],
      [-2, -1, 3, -2, -1, 2],
      [4, 1, -1, 2, 2, -3],
    ] as [a: number, b: number, p: number, q: number, x: number, y: number][],
    make(a: number, b: number, p: number, q: number, x: number, y: number) {
      const [u, w] = [a * x + p * y, q * x + b * y];
      const [e1, e2] = [linT([x, 0, p * y], "a"), linT([y, 0, q * x], "b")];
      const [s1, s2] = [linT([x, 0, q * y], "a"), linT([y, 0, p * x], "b")];
      /** 등식 kz+c=r 를 z=(r-c)/k 로 정리한 글. 분모는 양수로 쓴다. */
      const solvedT = (r: number, c: number, k: number) => {
        const [top, low] =
          k < 0 ? [`${-r}${sgn(-c)}`, -k] : [`${r}${sgn(c)}`, k];
        return low === 1 ? top : `\\frac{${top}}{${low}}`;
      };
      return {
        branch:
          u === 0 || w === 0 ? "성분이 0인 곱" : "성분이 모두 0이 아닌 곱",
        slots: [p, q, mat([[x], [y]]), mat([[u], [w]])],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          `$A$는 $2\\times 2$ 행렬, $X$는 $2\\times 1$ 행렬이므로 $AX$는 $2\\times 1$ 행렬이고, 그 성분은 $A$의 각 행과 $X$의 열을 곱하여 더한 것이다.`,
          row(
            `$AX=\\begin{pmatrix}a\\times ${wrap(x)}+${wrap(p)}\\times ${wrap(y)}\\\\${wrap(q)}\\times ${wrap(x)}+b\\times ${wrap(y)}\\end{pmatrix}$이므로 같은 자리의 성분을 비교하면 $${e1}=${u}$, $${e2}=${w}$이다.`,
            `$AX$를 계산했으나 같은 자리의 성분을 비교한 등식 가운데 하나만 세웠다.`,
            [
              `$A$의 제$1$행과 $X$의 곱, 제$2$행과 $X$의 곱을 따로 계산해도 $${e1}=${u}$, $${e2}=${w}$이다.`,
              `${e1};${e2}`,
            ],
            [
              `$A$의 행 대신 열을 $X$와 곱하여 $${s1}=${u}$, $${s2}=${w}$로 놓았다.`,
              `${s1};${s2}`,
            ],
            `${e1};${e2}`,
          ),
          row(
            `${x === 1 ? `$${e1}=${u}$에서 $a=${a}$이고` : `$${e1}=${u}$에서 $${co(x)}a=${u - p * y}$이므로 $a=${a}$이고`}, ${y === 1 ? `$${e2}=${w}$에서 $b=${b}$이다.` : `$${e2}=${w}$에서 $${co(y)}b=${w - q * x}$이므로 $b=${b}$이다.`}`,
            `두 등식을 세웠으나 $a$, $b$ 가운데 하나만 구했다.`,
            [
              `두 등식을 각각 문자에 대하여 정리하여 $a=${solvedT(u, -p * y, x)}$, $b=${solvedT(w, -q * x, y)}$로 계산해도 $a=${a}$, $b=${b}$이다.`,
              `${a};${b}`,
            ],
            [
              `상수항을 옮길 때 부호를 바꾸지 않아 $a=${frT((u + p * y) / x)}$, $b=${frT((w + q * x) / y)}$로 구했다.`,
              `${frT((u + p * y) / x)};${frT((w + q * x) / y)}`,
            ],
            `${a};${b}`,
          ),
          `이때 $AX=${mat([[u], [w]])}$로 주어진 행렬과 같다.`,
          `따라서 $a=${a}$, $b=${b}$이다.`,
        ],
      };
    },
    check([p, q, x, r]) {
      const A: SM = [
        [E("a"), E(p)],
        [E(q), E("b")],
      ];
      const P = mMul(A, readM(x));
      const R = readM(r);
      const [a, b] = solve(
        [minus(P[0][0], R[0][0]), minus(P[1][0], R[1][0])],
        ["a", "b"],
      ).map((v) => int(rat(v)));
      return res(
        `$a=${a}$, $b=${b}$`,
        [eq("", P[0][0]), eq("", P[1][0])],
        [eq("a", a), eq("b", b)],
      );
    },
  }),
  spec({
    key: "middle-size",
    format: "서술형",
    difficulty: "기본",
    title: "두 곱을 모두 계산할 수 있는 가운데 행렬의 크기",
    ability: "understanding",
    plan: "AB를 계산할 수 있으므로 B의 행의 수는 A의 열의 수, BC를 계산할 수 있으므로 B의 열의 수는 C의 행의 수이다.",
    why: "곱할 수 있는 크기의 조건을 두 번 쓰고, 곱의 크기를 읽으면 된다.",
    concepts: [2],
    pre: [MATRIX],
    idle: {
      slots: [0, 1],
      why: "행렬의 크기만 쓰이므로 성분의 값은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $C=@$와 행렬 $B$에 대하여 두 곱 $AB$, $BC$를 모두 계산할 수 있을 때, 행렬 $B$의 성분의 개수와 행렬 $BC$의 성분의 개수의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [1, -1, 2],
          [0, 3, 1],
        ],
        [[2], [-1]],
      ],
      [
        [[3, -2]],
        [
          [1, 0],
          [-2, 4],
          [3, 1],
        ],
      ],
      [
        [[2], [0], [-1]],
        [
          [1, 3, -2],
          [4, 0, 1],
        ],
      ],
      [
        [
          [1, 2],
          [-3, 0],
          [2, 1],
        ],
        [[4, -1, 2]],
      ],
      [
        [
          [2, 1],
          [0, -1],
          [3, 2],
        ],
        [
          [1, 0, -1],
          [2, 3, 1],
          [-2, 1, 0],
        ],
      ],
    ] as [A: M, C: M][],
    make(A: M, C: M) {
      const [m, k] = [A.length, A[0].length];
      const [r, s] = [C.length, C[0].length];
      need(m !== k && r !== k, "흔한 오류가 같은 크기를 냅니다.");
      const v = k * r + k * s;
      return {
        branch: k < r ? "B의 열이 더 많음" : "B의 행이 더 많음",
        slots: [mat(A), mat(C)],
        answer: `$${v}$`,
        steps: [
          `$A$는 $${sizeT(A)}$ 행렬, $C$는 $${sizeT(C)}$ 행렬이다. 두 행렬의 곱은 앞 행렬의 열의 수와 뒤 행렬의 행의 수가 같을 때만 계산할 수 있다.`,
          row(
            `$AB$를 계산할 수 있으므로 $B$의 행의 수는 $A$의 열의 수와 같은 $${k}$이고, $BC$를 계산할 수 있으므로 $B$의 열의 수는 $C$의 행의 수와 같은 $${r}$이다. 곧 $B$는 $${k}\\times ${r}$ 행렬이다.`,
            `$B$의 행의 수와 열의 수 가운데 하나만 바르게 구했다.`,
            [
              `$B$를 $p\\times q$ 행렬로 놓으면 $AB$에서 $p=${k}$, $BC$에서 $q=${r}$이다.`,
              `${k};${r}`,
            ],
            [
              `$A$의 행의 수를 $B$의 행의 수로 보아 $B$를 $${m}\\times ${r}$ 행렬로 놓았다.`,
              `${m};${r}`,
            ],
            `${k};${r}`,
          ),
          row(
            `$B$는 $${k}\\times ${r}$ 행렬, $C$는 $${r}\\times ${s}$ 행렬이므로 $BC$는 $${k}\\times ${s}$ 행렬이고, 성분의 개수는 $${k}\\times ${s}=${k * s}$이다.`,
            `$BC$의 크기를 구했으나 성분의 개수를 세지 못했다.`,
            [
              `$BC$의 행의 수는 $B$의 행의 수 $${k}$, 열의 수는 $C$의 열의 수 $${s}$이므로 성분은 $${k * s}$개이다.`,
              `${k * s}`,
            ],
            [
              `$BC$의 크기를 $C$와 같은 $${r}\\times ${s}$로 보아 성분의 개수를 $${r * s}$로 구했다.`,
              `${r * s}`,
            ],
            `${k * s}`,
          ),
          `$B$의 성분의 개수는 $${k}\\times ${r}=${k * r}$이다.`,
          `따라서 구하는 합은 $${k * r}+${k * s}=${v}$이다.`,
        ],
      };
    },
    check([a, c]) {
      const [A, C] = [readM(a), readM(c)];
      // AB, BC 를 모두 계산할 수 있는 B 의 크기를 모두 찾는다.
      const sizes: [number, number][] = [];
      for (let p = 1; p <= 6; p++)
        for (let q = 1; q <= 6; q++)
          if (A[0].length === p && q === C.length) sizes.push([p, q]);
      need(sizes.length === 1, "B의 크기가 하나로 정해지지 않습니다.");
      const [[p, q]] = sizes;
      const bc = p * C[0].length;
      return res(p * q + bc, [p, q], [bc]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "square-entry-unknown",
    format: "객관식",
    difficulty: "응용",
    title: "제곱의 한 성분이 주어진 행렬의 성분",
    ability: "calculation",
    plan: "A^2의 (1, 2) 성분을 A의 제1행과 제2열의 곱으로 a의 식으로 나타내고 주어진 값과 같다고 놓는다.",
    why: "모르는 성분이 든 행렬을 곱해 일차방정식을 세워야 하고, 어느 행과 열을 곱하는지 가려야 한다.",
    concepts: [1, 3],
    pre: [LINEAR, MATRIX],
    idle: {
      slots: [1],
      why: "A^2의 (1, 2) 성분에는 A의 (2, 1) 성분이 쓰이지 않으므로 그 값은 바꾸어도 답이 그대로이다.",
    },
    prompt: `행렬 $A=\\begin{pmatrix}a&@\\\\@&@\\end{pmatrix}$에 대하여 행렬 $A^2$의 $(1, 2)$ 성분이 $@$일 때, 실수 $a$의 값은?`,
    args: [
      [-5, 4, -1, 5, 0],
      [5, 4, 2, -3, 1],
      [3, -2, 4, 1, 2],
      [-3, -3, -1, 2, 3],
      [6, -4, -2, -4, 4],
    ] as [x: number, b: number, p: number, q: number, under: number][],
    make(x: number, b: number, p: number, q: number, under: number) {
      const T = p * (x + b);
      return {
        branch: p > 0 ? "곱해지는 성분이 양수" : "곱해지는 성분이 음수",
        slots: [p, q, b, T],
        answer: `$${x}$`,
        steps: [
          `$A^2=AA$의 $(1, 2)$ 성분은 $A$의 제$1$행의 성분 $a$, $${p}$를 제$2$열의 성분 $${p}$, $${b}$에 차례로 곱하여 더한 것이다.`,
          `따라서 $a\\times ${wrap(p)}+${wrap(p)}\\times ${wrap(b)}=${T}$이므로 $${linT([p, 0, p * b], "a")}=${T}$이다.`,
          `$${co(p)}a=${T - p * b}$이므로 $a=${x}$이다.`,
        ],
        wrong: wrongs(
          x,
          [
            [
              T / q - b,
              `$A^2$의 $(2, 1)$ 성분을 계산하여 $${linT([q, 0, q * b], "a")}=${T}$로 놓았다.`,
            ],
            [
              T / p,
              `$${wrap(p)}\\times ${wrap(b)}$를 빠뜨려 $${co(p)}a=${T}$로 놓았다.`,
            ],
            [
              T / p + b,
              `두 곱을 더하지 않고 빼어 $${linT([p, 0, -p * b], "a")}=${T}$로 놓았다.`,
            ],
            [
              (T - p * b) / q,
              `$A$의 제$1$행과 제$2$행을 곱하여 $${linT([q, 0, p * b], "a")}=${T}$로 놓았다.`,
            ],
            [
              (T - q * b) / p,
              `$A$의 제$1$열과 제$2$열을 곱하여 $${linT([p, 0, q * b], "a")}=${T}$로 놓았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([p, q, b, T]) {
      const A: SM = [
        [E("a"), E(p)],
        [E(q), E(b)],
      ];
      const P = mMul(A, A);
      return res(int(rat(solve([minus(P[0][1], E(T))], ["a"])[0])));
    },
  }),
  spec({
    key: "two-orders-scalar",
    format: "객관식",
    difficulty: "응용",
    title: "곱하는 순서에 따라 크기가 다른 두 곱",
    ability: "understanding",
    plan: "2×1 행렬과 1×2 행렬의 곱 AB는 2×2 행렬, BA는 1×1 행렬임을 읽고, AB의 성분으로 모르는 수를 구한 뒤 BA를 계산한다.",
    why: "곱하는 순서에 따라 곱의 크기가 달라짐을 읽어야 하고, 한 곱의 성분에서 구한 값을 다른 곱에 써야 한다.",
    concepts: [1, 2],
    pre: [LINEAR, MATRIX],
    prompt: `두 행렬 $A=\\begin{pmatrix}@\\\\@\\end{pmatrix}$, $B=\\begin{pmatrix}@&a\\end{pmatrix}$에 대하여 행렬 $AB$의 $(1, 2)$ 성분이 $@$일 때, 행렬 $BA$의 성분은?`,
    args: [
      [3, -1, -1, 2, 0],
      [-3, -1, -2, 4, 1],
      [4, 3, -2, 3, 2],
      [3, 5, 2, 4, 3],
      [5, -1, 3, -1, 4],
    ] as [p: number, k: number, q: number, a: number, under: number][],
    make(p: number, k: number, q: number, a: number, under: number) {
      const T = p * a;
      const v = q * p + k * a;
      return {
        branch: a > 0 ? "모르는 성분이 양수" : "모르는 성분이 음수",
        slots: [p, k, q, T],
        answer: `$${v}$`,
        steps: [
          `$A$는 $2\\times 1$ 행렬, $B$는 $1\\times 2$ 행렬이므로 $AB$는 $2\\times 2$ 행렬이고, $BA$는 $1\\times 1$ 행렬이다.`,
          `$AB$의 $(1, 2)$ 성분은 $A$의 제$1$행의 성분 $${p}$와 $B$의 제$2$열의 성분 $a$의 곱이므로 $${co(p)}a=${T}$, 곧 $a=${a}$이다.`,
          `$BA$의 성분은 $B$의 제$1$행의 성분 $${q}$, $${a}$를 $A$의 제$1$열의 성분 $${p}$, $${k}$에 차례로 곱하여 더한 것이므로 $${dotT([q, a], [p, k])}$이다.`,
          `따라서 $BA=\\begin{pmatrix}${v}\\end{pmatrix}$이고, 구하는 성분은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              q * p,
              `$BA$ 대신 $AB$의 $(1, 1)$ 성분 $${p}\\times ${wrap(q)}$를 구했다.`,
            ],
            [
              q * p + T,
              `$(2, 2)$ 성분이 주어진 것으로 잘못 읽어 $${co(k)}a=${T}$로 놓았다.`,
            ],
            [
              p * q + p * a + k * q + k * a,
              `$BA$의 성분을 $AB$의 모든 성분의 합으로 구했다.`,
            ],
            [
              q * p + k * (T - p),
              `$AB$의 $(1, 2)$ 성분을 곱하지 않고 더하여 $a${sgn(p)}=${T}$, $a=${T - p}$로 놓았다.`,
            ],
            [
              q * p - k * a,
              `$BA$의 성분을 구할 때 두 곱을 더하지 않고 빼었다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([p, k, q, T]) {
      const A: SM = [[E(p)], [E(k)]];
      const B: SM = [[E(q), E("a")]];
      const a = rat(solve([minus(mMul(A, B)[0][1], E(T))], ["a"])[0]);
      const BA = mMul(B, A);
      need(BA.length === 1 && BA[0].length === 1, "BA가 1×1 행렬이 아닙니다.");
      return res(int(put(BA[0][0], "a", a)));
    },
  }),
  spec({
    key: "both-orders-entries",
    format: "단답형",
    difficulty: "응용",
    title: "두 순서로 곱한 행렬의 성분의 합",
    ability: "calculation",
    plan: "2×3 행렬과 3×2 행렬의 곱 AB는 2×2, BA는 3×3 행렬임을 읽고 묻는 두 성분을 각각 계산한다.",
    why: "곱하는 순서에 따라 곱의 크기와 성분을 만드는 행과 열이 달라짐을 가려야 한다.",
    concepts: [1, 2],
    pre: [MATRIX],
    idle: {
      slots: [0, 1],
      why: "묻는 두 성분에 쓰이지 않는 행과 열의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $@$ 성분과 행렬 $BA$의 $@$ 성분의 합을 구하시오.`,
    args: [
      [
        [
          [1, -2, 3],
          [2, 0, -1],
        ],
        [
          [2, 1],
          [-1, 3],
          [0, -2],
        ],
        [0, 1],
        [2, 0],
      ],
      [
        [
          [3, 1, -1],
          [0, 2, 4],
        ],
        [
          [1, -2],
          [2, 1],
          [-3, 0],
        ],
        [1, 0],
        [0, 2],
      ],
      [
        [
          [-1, 2, 0],
          [3, 1, 2],
        ],
        [
          [2, 0],
          [1, -1],
          [-2, 3],
        ],
        [1, 1],
        [2, 2],
      ],
      [
        [
          [2, -1, 1],
          [1, 3, -2],
        ],
        [
          [0, 2],
          [-1, 1],
          [3, -1],
        ],
        [0, 0],
        [1, 2],
      ],
      [
        [
          [4, 0, -1],
          [-2, 1, 3],
        ],
        [
          [1, 1],
          [2, -3],
          [0, 2],
        ],
        [1, 1],
        [2, 1],
      ],
    ] as [A: M, B: M, s: [number, number], t: [number, number]][],
    make(A: M, B: M, [i, j]: [number, number], [k, l]: [number, number]) {
      const [x, y] = [mul(A, B)[i][j], mul(B, A)[k][l]];
      return {
        branch: k === l ? "BA의 대각선 위의 성분" : "BA의 대각선 밖의 성분",
        slots: [mat(A), mat(B), pt(i + 1, j + 1), pt(k + 1, l + 1)],
        answer: `$${x + y}$`,
        steps: [
          `$A$는 $2\\times 3$ 행렬, $B$는 $3\\times 2$ 행렬이므로 $AB$는 $2\\times 2$ 행렬이고 $BA$는 $3\\times 3$ 행렬이다.`,
          `$AB$의 $${pt(i + 1, j + 1)}$ 성분은 $A$의 제$${i + 1}$행과 $B$의 제$${j + 1}$열의 성분을 차례로 곱하여 더한 것이므로 $${entryT(A, B, i, j)}$이다.`,
          `$BA$의 $${pt(k + 1, l + 1)}$ 성분은 $B$의 제$${k + 1}$행과 $A$의 제$${l + 1}$열의 성분을 차례로 곱하여 더한 것이므로 $${entryT(B, A, k, l)}$이다.`,
          `따라서 구하는 합은 $${x}+${wrap(y)}=${x + y}$이다.`,
        ],
      };
    },
    check([a, b, s, t]) {
      const [A, B] = [readM(a), readM(b)];
      const [i, j] = readPlace(s);
      const [k, l] = readPlace(t);
      const BA = mMul(B, A);
      need(k < BA.length && l < BA[0].length, "BA에 없는 성분입니다.");
      return res(int(mMul(A, B)[i][j]) + int(BA[k][l]));
    },
  }),
  spec({
    key: "profit-from-tables",
    format: "단답형",
    difficulty: "응용",
    title: "두 표를 곱한 행렬로 구하는 이익",
    ability: "problem_solving",
    plan: "판매 개수와 판매가·원가의 표를 행렬로 곱하면 가게마다 판매액의 합과 원가의 합이 나오므로, 같은 행의 두 성분의 차를 구한다.",
    why: "곱의 각 성분이 무엇을 뜻하는지 읽고, 두 성분을 골라 빼야 한다.",
    concepts: [1, 4],
    pre: [TABLE],
    idle: {
      slots: [0],
      why: "묻지 않는 가게의 판매 개수는 바꾸어도 답이 그대로이다.",
    },
    prompt: `다음 첫째 표는 두 가게 갑, 을에서 하루 동안 팔린 세 가지 상품의 개수를, 둘째 표는 상품 한 개의 판매가와 원가를 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 할 때, 행렬 $AB$를 이용하여 가게 @의 하루 이익을 구하시오. (단, 이익은 팔린 상품의 판매가의 총합에서 원가의 총합을 뺀 값이다.)`,
    args: [
      [
        ["공책", "볼펜", "지우개"],
        [
          [20, 30, 10],
          [25, 15, 20],
        ],
        [
          [1500, 900],
          [1000, 600],
          [500, 300],
        ],
        1,
      ],
      [
        ["사과", "배", "귤"],
        [
          [40, 20, 60],
          [30, 25, 50],
        ],
        [
          [1200, 800],
          [2500, 1700],
          [400, 250],
        ],
        0,
      ],
      [
        ["우유", "빵", "과자"],
        [
          [35, 20, 40],
          [28, 30, 25],
        ],
        [
          [1300, 900],
          [2000, 1300],
          [1500, 1000],
        ],
        1,
      ],
      [
        ["모자", "양말", "장갑"],
        [
          [12, 30, 15],
          [10, 25, 18],
        ],
        [
          [15000, 9000],
          [3000, 1800],
          [8000, 5000],
        ],
        0,
      ],
      [
        ["커피", "녹차", "케이크"],
        [
          [50, 20, 15],
          [45, 25, 10],
        ],
        [
          [4000, 1500],
          [3500, 1200],
          [6000, 3500],
        ],
        1,
      ],
    ] as [items: string[], A: M, B: M, i: number][],
    make(items: string[], A: M, B: M, i: number) {
      const stores = ["갑", "을"];
      const P = mul(A, B);
      const v = P[i][0] - P[i][1];
      return {
        branch: i === 0 ? "제1행의 가게" : "제2행의 가게",
        slots: [
          table(
            "가게",
            items,
            A.map((r, k) => [stores[k], r] as const),
          ),
          table(
            "상품",
            ["판매가", "원가"],
            B.map((r, k) => [items[k], r] as const),
          ),
          stores[i],
        ],
        answer: `$${v}$`,
        steps: [
          `첫째 표에서 $A=${mat(A)}$이고, 둘째 표에서 $B=${mat(B)}$이다.`,
          `$AB$의 제$${i + 1}$행의 두 성분은 가게 ${stores[i]}에서 팔린 상품의 판매가의 합과 원가의 합이다.`,
          `$AB$의 $${pt(i + 1, 1)}$ 성분은 $${entryT(A, B, i, 0)}$이고, $${pt(i + 1, 2)}$ 성분은 $${entryT(A, B, i, 1)}$이다.`,
          `따라서 가게 ${stores[i]}의 하루 이익은 $${P[i][0]}-${P[i][1]}=${v}$원이다.`,
        ],
      };
    },
    check([t1, t2, store]) {
      const T1 = readTable(t1);
      const i = T1.rows.findIndex((r) => r.name === store);
      need(i >= 0, "표에 없는 가게입니다.");
      const P = mMul(tableM(t1), tableM(t2));
      return res(int(P[i][0]) - int(P[i][1]));
    },
  }),
  spec({
    key: "square-off-diagonal",
    format: "서술형",
    difficulty: "응용",
    title: "제곱의 두 성분이 주어진 행렬",
    ability: "calculation",
    plan: "A^2을 a, b의 식으로 나타내고 (1, 2), (2, 1) 성분에서 a, b를 구한 뒤 (1, 1) 성분을 계산한다.",
    why: "모르는 성분이 든 행렬을 곱해 두 등식을 세우고, 구한 값으로 다른 성분을 다시 계산해야 한다.",
    concepts: [1, 3],
    pre: [LINEAR, MATRIX],
    prompt: `행렬 $A=\\begin{pmatrix}@&a\\\\b&@\\end{pmatrix}$에 대하여 행렬 $A^2$의 $(1, 2)$ 성분이 $@$, $(2, 1)$ 성분이 $@$일 때, $A^2$의 $(1, 1)$ 성분을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 1, 2, -1],
      [-1, 4, -2, 3],
      [3, -1, 1, -4],
      [1, -3, 3, 2],
      [-2, -1, -3, 2],
    ] as [p: number, q: number, a: number, b: number][],
    make(p: number, q: number, a: number, b: number) {
      const s = p + q;
      need(s !== 0 && p !== q, "a, b가 정해지지 않습니다.");
      const [U, V] = [s * a, s * b];
      const v = p * p + a * b;
      const [ea, eb] = [U / p, V / q];
      return {
        branch: a * b > 0 ? "ab가 양수" : "ab가 음수",
        slots: [p, q, U, V],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}${p * p}+ab&${co(s)}a\\\\${co(s)}b&ab+${q * q}\\end{pmatrix}$이다.`,
          row(
            `$(1, 2)$ 성분에서 $${co(s)}a=${U}$이므로 $a=${a}$이고, $(2, 1)$ 성분에서 $${co(s)}b=${V}$이므로 $b=${b}$이다.`,
            `$A^2$을 계산했으나 $a$, $b$ 가운데 하나만 구했다.`,
            [
              `$(1, 2)$ 성분을 $${co(p)}a${q < 0 ? "-" : "+"}${co(Math.abs(q))}a$로 두고 정리해도 $a=${a}$이고, 같은 방법으로 $b=${b}$이다.`,
              `${a};${b}`,
            ],
            [
              `$(1, 2)$ 성분을 $${co(p)}a$, $(2, 1)$ 성분을 $${co(q)}b$로 하나의 곱만 보아 $a=${frT(ea)}$, $b=${frT(eb)}$로 구했다.`,
              `${frT(ea)};${frT(eb)}`,
            ],
            `${a};${b}`,
          ),
          row(
            `$(1, 1)$ 성분은 $${p * p}+ab=${p * p}+${wrap(a)}\\times ${wrap(b)}=${v}$이다.`,
            `$(1, 1)$ 성분을 $a$, $b$의 식으로 나타냈으나 값을 구하지 못했다.`,
            [
              `$A$의 제$1$행과 제$1$열을 곱하여 $${wrap(p)}\\times ${wrap(p)}+${wrap(a)}\\times ${wrap(b)}=${v}$로 계산해도 된다.`,
              `${v}`,
            ],
            [
              `$(1, 1)$ 성분에서 $ab$를 더하지 않고 빼어 $${p * p - a * b}$를 얻었다.`,
              `${p * p - a * b}`,
            ],
            `${v}`,
          ),
          `이때 $A=${mat([
            [p, a],
            [b, q],
          ])}$이면 $A^2$의 $(1, 2)$, $(2, 1)$ 성분이 $${U}$, $${V}$로 조건과 같다.`,
          `따라서 $A^2$의 $(1, 1)$ 성분은 $${v}$이다.`,
        ],
      };
    },
    check([p, q, U, V]) {
      const A: SM = [
        [E(p), E("a")],
        [E("b"), E(q)],
      ];
      const P = mMul(A, A);
      const [a, b] = solve(
        [minus(P[0][1], E(U)), minus(P[1][0], E(V))],
        ["a", "b"],
      ).map((x) => rat(x));
      const v = int(put(put(P[0][0], "a", a), "b", b));
      return res(v, [eq("a", int(a)), eq("b", int(b))], [v]);
    },
  }),
  spec({
    key: "cheaper-store-tables",
    format: "서술형",
    difficulty: "응용",
    title: "두 표를 곱해 고르는 더 싼 가게",
    ability: "problem_solving",
    plan: "물품의 개수와 가게별 값을 곱한 행렬의 (i, j) 성분은 i반이 j가게에서 살 때의 금액이므로, 행마다 작은 성분을 골라 더한다.",
    why: "2×3 행렬과 3×2 행렬의 곱을 계산하고, 각 성분의 뜻을 읽어 행마다 비교해야 한다.",
    concepts: [1, 2, 4],
    pre: [TABLE],
    prompt: `다음 첫째 표는 두 반 해님반, 달님반에서 사려는 세 가지 물품의 개수를, 둘째 표는 두 가게 가, 나에서 파는 물품 한 개의 값을 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 하자. 두 반이 각각 한 가게에서 필요한 물품을 모두 살 때, 반마다 금액이 더 적은 가게를 고르면 두 반이 내는 금액의 합은 얼마인지 행렬 $AB$를 이용하여 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        ["공책", "연필", "풀"],
        [
          [30, 40, 10],
          [25, 50, 20],
        ],
        [
          [1200, 1000],
          [500, 650],
          [800, 700],
        ],
      ],
      [
        ["색종이", "가위", "자"],
        [
          [20, 15, 30],
          [35, 10, 25],
        ],
        [
          [900, 1000],
          [2200, 1800],
          [600, 700],
        ],
      ],
      [
        ["물감", "붓", "도화지"],
        [
          [12, 24, 18],
          [20, 16, 10],
        ],
        [
          [3000, 3300],
          [1500, 1100],
          [2200, 2400],
        ],
      ],
      [
        ["볼펜", "형광펜", "수첩"],
        [
          [40, 20, 30],
          [30, 35, 15],
        ],
        [
          [700, 800],
          [1800, 1500],
          [1100, 1300],
        ],
      ],
      [
        ["파일", "테이프", "클립"],
        [
          [15, 30, 25],
          [28, 12, 20],
        ],
        [
          [2500, 2200],
          [800, 1100],
          [1600, 1500],
        ],
      ],
    ] as [items: string[], A: M, B: M][],
    make(items: string[], A: M, B: M) {
      const classes = ["해님반", "달님반"];
      const stores = ["가", "나"];
      const P = mul(A, B);
      need(
        P.every((r) => r[0] !== r[1]),
        "두 가게의 금액이 같습니다.",
      );
      const pick = P.map((r) => (r[0] < r[1] ? 0 : 1));
      // 두 반이 같은 가게를 고르면 한 열의 합만 보아도 답이 나온다.
      need(pick[0] !== pick[1], "두 반이 같은 가게를 고릅니다.");
      const low = P.map((r, i) => r[pick[i]]);
      const v = low[0] + low[1];
      const naive = column(B, 0).reduce((s, x) => s + x, 0);
      const naive2 = column(B, 1).reduce((s, x) => s + x, 0);
      const line = (i: number) =>
        row(
          `${classes[i]}이 가게 가, 나에서 살 때의 금액은 $AB$의 $${pt(i + 1, 1)}$, $${pt(i + 1, 2)}$ 성분으로 $${entryT(A, B, i, 0)}$, $${entryT(A, B, i, 1)}$이다. 가게 ${stores[pick[i]]}의 금액이 더 적으므로 ${classes[i]}이 내는 금액은 $${low[i]}$원이다.`,
          `${classes[i]}의 두 금액을 구했으나 더 적은 쪽을 고르지 못했다.`,
          [
            `${classes[i]}이 가게마다 물품별 금액 ${A[i].map((c, k) => `$${c}\\times ${B[k][0]}$`).join(", ")}처럼 따로 구해 더해도 두 금액은 $${P[i][0]}$, $${P[i][1]}$이다.`,
            `${P[i][0]};${P[i][1]}`,
          ],
          [
            `물품의 개수를 곱하지 않고 한 개의 값만 더하여 두 금액을 $${naive}$, $${naive2}$로 놓았다.`,
            `${naive};${naive2}`,
          ],
          `${P[i][0]};${P[i][1]}`,
        );
      return {
        branch: pick[0] === 0 ? "해님반이 가게 가" : "해님반이 가게 나",
        slots: [
          table(
            "반",
            items,
            A.map((r, k) => [classes[k], r] as const),
          ),
          table(
            "물품",
            ["가", "나"],
            B.map((r, k) => [items[k], r] as const),
          ),
        ],
        answer: `$${v}$`,
        steps: [
          `첫째 표에서 $A=${mat(A)}$, 둘째 표에서 $B=${mat(B)}$이다. $A$는 $2\\times 3$ 행렬, $B$는 $3\\times 2$ 행렬이므로 $AB$는 $2\\times 2$ 행렬이고, $AB$의 제$1$행, 제$2$행은 차례로 해님반, 달님반의 금액이고, 제$1$열, 제$2$열은 차례로 가게 가, 나에서 살 때의 금액이다.`,
          line(0),
          line(1),
          `$AB=${mat(P)}$이다.`,
          `따라서 두 반이 내는 금액의 합은 $${low[0]}+${low[1]}=${v}$원이다.`,
        ],
      };
    },
    check([t1, t2]) {
      const P = mMul(tableM(t1), tableM(t2)).map((r) => r.map((x) => int(x)));
      const low = P.map((r) => Math.min(...r));
      return res(low[0] + low[1], [P[0][0], P[0][1]], [P[1][0], P[1][1]]);
    },
  }),
];
