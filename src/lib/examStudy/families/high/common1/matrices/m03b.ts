/**
 * HC10403 행렬의 곱셈 — 심화하 · 심화중.
 *
 * 행렬의 곱셈과 한 번씩 곱해 나가는 거듭제곱, 곱할 수 있는 크기, 표의 곱에 앞 학년의 연립방정식, 이차방정식,
 * 인수분해, 자연수의 경우 세기를 더한다. 곱셈의 교환법칙, 단위행렬, 영행렬이 되는 곱, 되풀이되는 거듭제곱,
 * 결합법칙과 분배법칙은 다음 차시의 것이라 쓰지 않는다.
 */
import { E, eq, int, minus, need, put, rat, res, solve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM, readTable, type SM } from "./check";
import {
  boxed,
  entryT,
  frT,
  linT,
  mat,
  mul,
  plugT,
  pow,
  row,
  table,
  wrap,
  wrongs,
  type M,
} from "./kit";
import { exact, num } from "./m02a";
import { co, pt, readPlace, sizeT } from "./m03a";
import { FACTOR, LINEAR, MATRIX, SQUARE_ROOT, SYSTEM, TABLE } from "./names";

const tableM = (text: string): SM => readTable(text).rows.map((r) => r.cells);
const sizeOf = (m: M) => [m.length, m[0].length] as const;
/** `AB`, `B^2` 를 앞 행렬과 뒤 행렬의 이름으로 */
const factors = (x: string) =>
  x.endsWith("^2") ? ([x[0], x[0]] as const) : ([x[0], x[1]] as const);

export const m03b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "fourth-power-entry",
    format: "객관식",
    difficulty: "심화하",
    title: "한 번씩 곱해 구하는 네제곱의 성분",
    ability: "calculation",
    plan: "A^2=AA, A^3=A^2A, A^4=A^3A를 차례로 구하고 A^4의 (1, 2) 성분을 읽는다.",
    why: "곱셈을 세 번 이어서 해야 하고, (1, 2) 성분이 곱할 때마다 어떻게 바뀌는지 계산으로 따라가야 한다.",
    concepts: [1, 3],
    pre: [MATRIX],
    prompt: `행렬 $A=@$에 대하여 행렬 $A^4$의 $(1, 2)$ 성분은?`,
    args: [
      [-3, 1, 2, 0],
      [-3, 1, -1, 1],
      [1, 3, 3, 2],
      [-2, -2, -1, 3],
      [-3, -3, 1, 4],
    ] as [p: number, a: number, q: number, under: number][],
    make(p: number, a: number, q: number, under: number) {
      const A = [
        [p, a],
        [0, q],
      ];
      const [A2, A3, A4] = [pow(A, 2), pow(A, 3), pow(A, 4)];
      const v = A4[0][1];
      return {
        branch:
          p * q > 0 ? "대각선 성분의 부호가 같음" : "대각선 성분의 부호가 다름",
        slots: [mat(A)],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=${mat(A2)}$이다.`,
          `$A^3=A^2A=${mat(A2)}${mat(A)}=${mat(A3)}$이다.`,
          `$A^4=A^3A$의 $(1, 2)$ 성분은 $A^3$의 제$1$행과 $A$의 제$2$열의 성분을 차례로 곱하여 더한 것이므로 $${entryT(A3, A, 0, 1)}$이다.`,
          `따라서 $A^4$의 $(1, 2)$ 성분은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [A3[0][1], `한 번 덜 곱하여 $A^3$의 $(1, 2)$ 성분을 구했다.`],
            [4 * a, `곱할 때마다 $(1, 2)$ 성분이 $${a}$씩 늘어난다고 보았다.`],
            [
              A2[0][1] ** 2,
              `$A^4$의 $(1, 2)$ 성분을 $A^2$의 $(1, 2)$ 성분의 제곱으로 구했다.`,
            ],
            [
              a * (p + q) ** 3,
              `$(1, 2)$ 성분이 곱할 때마다 $${p + q}$배가 된다고 보았다.`,
            ],
            [a ** 4, `성분마다 네제곱하였다.`],
          ],
          under,
        ),
      };
    },
    check([a]) {
      const A = readM(a);
      const A4 = mMul(mMul(mMul(A, A), A), A);
      return res(int(A4[0][1]));
    },
  }),
  spec({
    key: "product-claims",
    format: "객관식",
    difficulty: "심화하",
    title: "세 행렬의 곱에 대한 세 진술",
    ability: "reasoning",
    plan: "세 행렬의 크기를 읽어 곱할 수 있는지와 곱의 크기를 정하고, 곱의 한 성분을 계산해 각 진술을 따진다.",
    why: "진술마다 곱할 수 있는 크기의 조건, 곱의 크기, 곱의 성분의 정의를 다르게 써야 한다.",
    concepts: [1, 2],
    pre: [MATRIX],
    idle: {
      slots: [0, 1, 2, 5, 7, 8],
      why: "ㄷ에 쓰이지 않는 행과 열의 성분은 바꾸어도 세 진술의 참 거짓이 그대로이고, 옳지 않은 진술에 적힌 크기, 자리, 값은 다른 틀린 것으로 바꾸어도 옳지 않다.",
    },
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$를 계산할 수 있다.\nㄴ. 행렬 $@$는 $@$ 행렬이다.\nㄷ. 행렬 $@$의 $@$ 성분은 $@$이다.`,
    args: [
      [
        [
          [1, -2, 0],
          [3, 1, 2],
        ],
        [
          [2, 1],
          [0, -1],
          [1, 3],
        ],
        [[3], [-2]],
        ["BC", "AB", "BA"],
        [0, 2],
        [true, false, false],
        1,
      ],
      [
        [[2, -1]],
        [
          [1, 3],
          [-2, 1],
        ],
        [
          [0, 1, 2],
          [1, -1, 3],
        ],
        ["CB", "BC", "B^2"],
        [1, 0],
        [false, true, false],
        2,
      ],
      [
        [[1], [-2], [3]],
        [[2, 0, -1]],
        [
          [1, 2],
          [-3, 1],
        ],
        ["AB", "BA", "C^2"],
        [0, 1],
        [true, true, false],
        3,
      ],
      [
        [[1, 0, -2]],
        [
          [1, 2, 0],
          [-1, 1, 3],
          [2, -1, 1],
        ],
        [[2], [1], [-1]],
        ["AC", "BC", "B^2"],
        [2, 1],
        [true, false, true],
        4,
      ],
      [
        [
          [1, 2],
          [0, -1],
        ],
        [
          [2, -1, 1],
          [0, 3, -2],
        ],
        [
          [1, 0],
          [-1, 2],
          [2, 1],
        ],
        ["BA", "CB", "BC"],
        [1, 0],
        [false, true, true],
        5,
      ],
    ] as [
      A: M,
      B: M,
      C: M,
      names: [string, string, string],
      at: [number, number],
      truth: [boolean, boolean, boolean],
      slot: number,
    ][],
    make(
      A: M,
      B: M,
      C: M,
      [X, Y, Z]: [string, string, string],
      [i, j]: [number, number],
      [t1, t2, t3]: [boolean, boolean, boolean],
      slot: number,
    ) {
      const size: Record<string, M> = { A, B, C };
      const can = (x: string) => {
        const [P, Q] = factors(x);
        return size[P][0].length === size[Q].length;
      };
      const prod = (x: string) => {
        const [P, Q] = factors(x);
        return mul(size[P], size[Q]);
      };
      const sz = (m: M) => sizeT(m);
      // ㄱ
      need(can(X) === t1, "ㄱ의 참 거짓이 맞지 않습니다.");
      const [P1, Q1] = factors(X);
      const rowsColsSame = size[P1].length === size[Q1][0].length;
      const sameSize =
        size[P1].length === size[Q1].length &&
        size[P1][0].length === size[Q1][0].length;
      const err1 = t1
        ? !rowsColsSame
          ? `ㄱ에서 $${P1}$의 행의 수와 $${Q1}$의 열의 수를 견주어 계산할 수 없다고 판단했다.`
          : !sameSize
            ? `ㄱ에서 덧셈처럼 두 행렬의 크기가 같아야 곱할 수 있다고 보아 계산할 수 없다고 판단했다.`
            : ""
        : rowsColsSame
          ? `ㄱ에서 $${P1}$의 행의 수와 $${Q1}$의 열의 수가 같으면 곱할 수 있다고 보아 옳다고 판단했다.`
          : "";
      need(err1 !== "", "ㄱ의 흔한 오류가 없습니다.");
      // ㄴ
      need(can(Y), "ㄴ의 곱을 계산할 수 없습니다.");
      const PY = prod(Y);
      const [P2] = factors(Y);
      need(sz(size[P2]) !== sz(PY), "ㄴ의 흔한 오류가 참을 냅니다.");
      const said2 = t2 ? sz(PY) : sz(size[P2]);
      const err2 = t2
        ? `ㄴ에서 곱의 크기가 앞 행렬 $${P2}$의 크기와 같다고 보아 옳지 않다고 판단했다.`
        : `ㄴ에서 곱의 크기가 앞 행렬 $${P2}$의 크기와 같다고 보아 옳다고 판단했다.`;
      // ㄷ
      need(can(Z), "ㄷ의 곱을 계산할 수 없습니다.");
      const PZ = prod(Z);
      const [P3, Q3] = factors(Z);
      const v = PZ[i][j];
      need(j < PZ.length && i < PZ[0].length, "ㄷ의 바뀐 자리가 없습니다.");
      const slip = PZ[j][i];
      need(slip !== v, "ㄷ의 흔한 오류가 참을 냅니다.");
      const said3 = t3 ? v : slip;
      const err3 = t3
        ? `ㄷ에서 행과 열의 번호를 바꾸어 $${pt(j + 1, i + 1)}$ 성분 $${slip}$을 구하고 옳지 않다고 판단했다.`
        : `ㄷ에서 행과 열의 번호를 바꾸어 $${pt(j + 1, i + 1)}$ 성분을 구하고 옳다고 판단했다.`;
      const zName = Z.endsWith("^2") ? `${Z}=${P3}${Q3}` : Z;
      const claims: [string, boolean, string, string][] = [
        [
          "",
          t1,
          t1
            ? `$${P1}$의 열의 수와 $${Q1}$의 행의 수가 모두 $${size[P1][0].length}$이므로 $${X}$를 계산할 수 있다.`
            : `$${P1}$의 열의 수는 $${size[P1][0].length}$, $${Q1}$의 행의 수는 $${size[Q1].length}$이므로 $${X}$는 계산할 수 없다.`,
          err1,
        ],
        [
          "",
          t2,
          `$${P2}$는 $${sz(size[P2])}$ 행렬, $${factors(Y)[1]}$는 $${sz(size[factors(Y)[1]])}$ 행렬이므로 $${Y}$는 $${sz(PY)}$ 행렬이다.`,
          err2,
        ],
        [
          "",
          t3,
          `$${zName}$의 $${pt(i + 1, j + 1)}$ 성분은 $${P3}$의 제$${i + 1}$행과 $${Q3}$의 제$${j + 1}$열의 성분을 차례로 곱하여 더한 것이므로 $${entryT(size[P3], size[Q3], i, j)}$이다.`,
          err3,
        ],
      ];
      const { answer, wrong } = boxed(claims, slot);
      return {
        branch: t1 ? "ㄱ의 곱을 계산할 수 있음" : "ㄱ의 곱을 계산할 수 없음",
        slots: [
          mat(A),
          mat(B),
          mat(C),
          X,
          Y,
          said2,
          Z,
          pt(i + 1, j + 1),
          said3,
        ],
        answer,
        steps: [
          `$A$는 $${sz(A)}$ 행렬, $B$는 $${sz(B)}$ 행렬, $C$는 $${sz(C)}$ 행렬이다. 두 행렬의 곱은 앞 행렬의 열의 수와 뒤 행렬의 행의 수가 같을 때만 계산할 수 있고, 그 곱의 행의 수는 앞 행렬의 행의 수, 열의 수는 뒤 행렬의 열의 수이다.`,
          ...claims.map(
            (c, k) =>
              `${"ㄱㄴㄷ"[k]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[k]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([a, b, c, x, y, s, z, t, w]) {
      const size: Record<string, SM> = {
        A: readM(a),
        B: readM(b),
        C: readM(c),
      };
      const parts = (u: string) => {
        const m = /^([ABC])(?:\^2|([ABC]))$/.exec(u.trim());
        need(!!m, `곱을 읽을 수 없습니다. ${u}`);
        return [size[m![1]], size[m![2] ?? m![1]]] as const;
      };
      const ok = (u: string) => {
        const [p, q] = parts(u);
        return p[0].length === q.length;
      };
      const g = ok(x);
      const [p2, q2] = parts(y);
      const [r, cc] = s.split("\\times").map((u) => Number(u.trim()));
      const nn = ok(y) && p2.length === r && q2[0].length === cc;
      const [p3, q3] = parts(z);
      const [i, j] = readPlace(t);
      const d = int(mMul(p3, q3)[i][j]) === Number(w);
      return res(
        ["ㄱ", "ㄴ", "ㄷ"].filter((_u, k) => [g, nn, d][k]).join(", "),
      );
    },
  }),
  spec({
    key: "unknown-prices",
    format: "단답형",
    difficulty: "심화하",
    title: "낸 금액의 행렬로 구하는 물건의 값",
    ability: "problem_solving",
    plan: "개수의 행렬과 값의 행렬의 곱을 성분으로 계산하고, 낸 금액과 같다고 놓아 연립방정식을 푼다.",
    why: "곱의 각 성분이 한 사람이 낸 금액임을 읽어 식을 세우고, 두 식을 함께 풀어야 한다.",
    concepts: [1, 4],
    pre: [TABLE, SYSTEM],
    prompt: `다음 표는 두 사람이 산 두 가지 물건의 개수를 나타낸 것이다.\n\n$@$\n\n표의 수를 차례대로 성분으로 하는 행렬을 $A$라 하고, @ 한 개의 값을 $x$원, @ 한 개의 값을 $y$원이라 할 때, $B=\\begin{pmatrix}x\\\\y\\end{pmatrix}$에 대하여 두 사람이 낸 금액을 차례로 성분으로 하는 행렬은 $AB=@$이다. $x+y$의 값을 구하시오.`,
    args: [
      [
        ["민서", "준호"],
        ["도넛", "우유"],
        [
          [3, 2],
          [1, 4],
        ],
        1500,
        900,
      ],
      [
        ["지우", "하린"],
        ["김밥", "어묵"],
        [
          [2, 3],
          [4, 1],
        ],
        2500,
        1000,
      ],
      [
        ["서준", "예나"],
        ["공책", "연필"],
        [
          [5, 2],
          [3, 4],
        ],
        1200,
        600,
      ],
      [
        ["도윤", "수아"],
        ["사과", "귤"],
        [
          [4, 6],
          [2, 9],
        ],
        800,
        300,
      ],
      [
        ["은우", "지안"],
        ["빵", "주스"],
        [
          [2, 5],
          [3, 2],
        ],
        2200,
        1400,
      ],
    ] as [people: string[], goods: string[], A: M, x: number, y: number][],
    make(people: string[], goods: string[], A: M, x: number, y: number) {
      const P = mul(A, [[x], [y]]);
      const [e1, e2] = [
        linT([A[0][0], A[0][1], 0]),
        linT([A[1][0], A[1][1], 0]),
      ];
      return {
        branch:
          A[0][0] * A[1][1] > A[0][1] * A[1][0]
            ? "첫 사람이 첫 물건을 더 많이"
            : "첫 사람이 둘째 물건을 더 많이",
        slots: [
          table(
            "사람",
            goods,
            A.map((r, k) => [people[k], r] as const),
          ),
          goods[0],
          goods[1],
          mat(P),
        ],
        answer: `$${x + y}$`,
        steps: [
          `$A=${mat(A)}$이므로 $AB=\\begin{pmatrix}${e1}\\\\${e2}\\end{pmatrix}$이다.`,
          `$AB=${mat(P)}$이므로 같은 자리의 성분을 비교하면 $${e1}=${P[0][0]}$, $${e2}=${P[1][0]}$이다.`,
          `두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이다.`,
          `따라서 $x+y=${x}+${y}=${x + y}$이다.`,
        ],
      };
    },
    check([t, , , p]) {
      const A = tableM(t);
      const P = readM(p);
      const X = mMul(A, [[E("x")], [E("y")]]);
      const [x, y] = solve(
        [minus(X[0][0], P[0][0]), minus(X[1][0], P[1][0])],
        ["x", "y"],
      ).map((v) => int(rat(v)));
      return res(x + y, [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "outer-product-cube",
    format: "단답형",
    difficulty: "심화하",
    title: "열 행렬과 행 행렬의 곱의 세제곱",
    ability: "calculation",
    plan: "A=XY를 먼저 계산하고, A^2=AA, A^3=A^2A를 차례로 구해 묻는 성분을 읽는다.",
    why: "2×1 행렬과 1×2 행렬의 곱이 2×2 행렬임을 읽고, 그 행렬의 거듭제곱을 이어서 계산해야 한다.",
    concepts: [1, 2, 3],
    pre: [MATRIX],
    prompt: `두 행렬 $X=@$, $Y=@$에 대하여 $A=XY$일 때, 행렬 $A^3$의 $@$ 성분을 구하시오.`,
    args: [
      [
        [1, -1],
        [2, 4],
        [0, 1],
      ],
      [
        [2, 1],
        [2, -1],
        [1, 1],
      ],
      [
        [3, -1],
        [2, 3],
        [0, 0],
      ],
      [
        [-1, 2],
        [1, 2],
        [1, 0],
      ],
      [
        [1, 3],
        [2, -2],
        [0, 1],
      ],
    ] as [x: number[], y: number[], at: [number, number]][],
    make(x: number[], y: number[], [i, j]: [number, number]) {
      const X = x.map((v) => [v]);
      const Y = [y];
      const A = mul(X, Y);
      const A2 = pow(A, 2);
      const v = pow(A, 3)[i][j];
      return {
        branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
        slots: [mat(X), mat(Y), pt(i + 1, j + 1)],
        answer: `$${v}$`,
        steps: [
          `$X$는 $2\\times 1$ 행렬, $Y$는 $1\\times 2$ 행렬이므로 $A=XY$는 $2\\times 2$ 행렬이고 $A=${mat(A)}$이다.`,
          `$A^2=AA=${mat(A)}${mat(A)}=${mat(A2)}$이다.`,
          `$A^3=A^2A$의 $${pt(i + 1, j + 1)}$ 성분은 $A^2$의 제$${i + 1}$행과 $A$의 제$${j + 1}$열의 성분을 차례로 곱하여 더한 것이므로 $${entryT(A2, A, i, j)}$이다.`,
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([x, y, t]) {
      const [i, j] = readPlace(t);
      const A = mMul(readM(x), readM(y));
      return res(int(mMul(mMul(A, A), A)[i][j]));
    },
  }),
  spec({
    key: "unknown-count-calories",
    format: "서술형",
    difficulty: "심화하",
    title: "금액의 합으로 정한 주문 수와 열량의 합",
    ability: "problem_solving",
    plan: "AB의 (i, 1) 성분이 그 반이 낸 금액이므로 이것으로 모르는 주문 수를 구하고, 같은 행의 (i, 2) 성분으로 열량의 합을 구한다.",
    why: "곱의 두 성분이 각각 무엇을 뜻하는지 가려, 한 성분으로 모르는 수를 구한 뒤 다른 성분을 계산해야 한다.",
    concepts: [1, 4],
    pre: [TABLE, LINEAR],
    idle: {
      slots: [0],
      why: "묻지 않는 반의 주문 수는 바꾸어도 답이 그대로이다.",
    },
    prompt: `다음 첫째 표는 두 반 사랑반, 믿음반에서 주문한 두 가지 음식의 개수를, 둘째 표는 음식 한 개의 값과 열량을 나타낸 것이다.\n\n$@$\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 하자. 행렬 $AB$의 $@$ 성분이 $@$일 때, @이 주문한 음식의 열량의 합은 몇 kcal인지 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        ["김밥", "라면"],
        [
          [12, 8],
          [10, 15],
        ],
        [1, 0],
        [
          [3000, 480],
          [4000, 520],
        ],
      ],
      [
        ["샌드위치", "샐러드"],
        [
          [7, 6],
          [9, 14],
        ],
        [0, 0],
        [
          [4500, 380],
          [6000, 240],
        ],
      ],
      [
        ["피자", "파스타"],
        [
          [5, 11],
          [8, 6],
        ],
        [1, 1],
        [
          [9000, 750],
          [8000, 620],
        ],
      ],
      [
        ["우동", "덮밥"],
        [
          [13, 11],
          [16, 9],
        ],
        [0, 1],
        [
          [5000, 450],
          [7000, 680],
        ],
      ],
      [
        ["국수", "만두"],
        [
          [8, 9],
          [14, 20],
        ],
        [0, 0],
        [
          [6000, 520],
          [5000, 410],
        ],
      ],
    ] as [foods: string[], A: M, at: [number, number], B: M][],
    make(foods: string[], A: M, [i, c]: [number, number], B: M) {
      const classes = ["사랑반", "믿음반"];
      const a = A[i][c];
      const o = 1 - c;
      const shown = A.map((r, k) =>
        r.map((v, l) => (k === i && l === c ? "a" : `${v}`)),
      );
      const P = mul(A, B);
      const M1 = P[i][0];
      const v = P[i][1];
      const rest = A[i][o] * B[o][0];
      const slipA = M1 / B[c][0];
      const slipV = B[0][1] + B[1][1];
      const termA = `${B[c][0]}a`;
      const lhs = c === 0 ? `${termA}+${rest}` : `${rest}+${termA}`;
      const terms = [0, 1]
        .map((l) => (l === c ? termA : `${A[i][l]}\\times ${B[l][0]}`))
        .join("+");
      return {
        branch:
          c === 0 ? "첫째 음식의 주문 수를 모름" : "둘째 음식의 주문 수를 모름",
        slots: [
          table(
            "반",
            foods,
            shown.map((r, k) => [classes[k], r] as const),
          ),
          table(
            "음식",
            ["값(원)", "열량(kcal)"],
            B.map((r, k) => [foods[k], r] as const),
          ),
          pt(i + 1, 1),
          M1,
          classes[i],
        ],
        answer: `$${v}$`,
        steps: [
          `$AB$의 제$${i + 1}$행의 두 성분은 ${classes[i]}이 주문한 음식의 값의 합과 열량의 합이다.`,
          row(
            `$AB$의 $${pt(i + 1, 1)}$ 성분은 $${terms}=${lhs}$이므로 $${lhs}=${M1}$이고, $${termA}=${M1 - rest}$에서 $a=${a}$이다.`,
            `$AB$의 $${pt(i + 1, 1)}$ 성분으로 등식을 세웠으나 $a$의 값을 구하지 못했다.`,
            [
              `${classes[i]}이 낸 금액에서 ${foods[o]}의 값 $${A[i][o]}\\times ${B[o][0]}=${rest}$을 빼면 ${foods[c]}의 값의 합이 $${M1 - rest}$이므로 $a=${a}$이다.`,
              `${a}`,
            ],
            [
              `${foods[o]}의 값을 빼지 않고 $${termA}=${M1}$으로 놓아 $a=${frT(slipA)}$를 얻었다.`,
              `${frT(slipA)}`,
            ],
            `${a}`,
          ),
          row(
            `$a=${a}$이므로 $AB$의 $${pt(i + 1, 2)}$ 성분은 $${entryT(A, B, i, 1)}$이다.`,
            `$a$의 값을 구했으나 $AB$의 $${pt(i + 1, 2)}$ 성분을 계산하지 못했다.`,
            [
              `음식마다 열량의 합 $${A[i][0]}\\times ${B[0][1]}=${A[i][0] * B[0][1]}$, $${A[i][1]}\\times ${B[1][1]}=${A[i][1] * B[1][1]}$을 따로 구해 더해도 $${v}$이다.`,
              `${v}`,
            ],
            [
              `주문 수를 곱하지 않고 두 음식의 열량만 더하여 $${slipV}$를 얻었다.`,
              `${slipV}`,
            ],
            `${v}`,
          ),
          `$AB$의 $${pt(i + 1, 2)}$ 성분은 ${classes[i]}이 주문한 음식의 열량의 합이다.`,
          `따라서 ${classes[i]}이 주문한 음식의 열량의 합은 $${v}$ kcal이다.`,
        ],
      };
    },
    check([t1, t2, place, m1, who]) {
      const T1 = readTable(t1);
      const i = T1.rows.findIndex((r) => r.name === who);
      const [pi, pj] = readPlace(place);
      need(i === pi && pj === 0, "묻는 반과 주어진 성분의 행이 다릅니다.");
      const P = mMul(tableM(t1), tableM(t2));
      const [q] = solve([minus(P[i][0], E(m1))], ["a"]);
      const a = rat(q);
      const v = int(put(P[i][1], "a", a));
      return res(v, [eq("a", int(a))], [v]);
    },
  }),
  spec({
    key: "square-root-integer",
    format: "서술형",
    difficulty: "심화하",
    title: "제곱의 두 성분과 정수 조건으로 정하는 행렬",
    ability: "reasoning",
    plan: "A^2의 (2, 2) 성분에서 b의 두 값을 얻고, (1, 2) 성분에서 각각의 a를 구해 정수가 아닌 쪽을 버린 뒤 A^3의 (1, 2) 성분을 계산한다.",
    why: "제곱이 주어져 b가 두 값으로 나오므로 정수 조건으로 하나를 골라야 하고, 고른 행렬로 세제곱을 계산해야 한다.",
    concepts: [1, 3],
    pre: [SQUARE_ROOT, LINEAR],
    prompt: `행렬 $A=\\begin{pmatrix}@&a\\\\0&b\\end{pmatrix}$에 대하여 행렬 $A^2$의 $(1, 2)$ 성분이 $@$, $(2, 2)$ 성분이 $@$일 때, 행렬 $A^3$의 $(1, 2)$ 성분을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 정수이다.)`,
    args: [
      [-3, 2, 3],
      [-4, 3, -1],
      [1, -4, 2],
      [2, -5, 3],
      [1, 6, -1],
    ] as [p: number, b: number, a: number][],
    make(p: number, b: number, a: number) {
      const U = a * (p + b);
      const V = b * b;
      const r = Math.abs(b);
      const other = -b;
      const aOther = U / (p + other);
      need(!Number.isInteger(aOther), "버릴 쪽의 a가 정수입니다.");
      const A = [
        [p, a],
        [0, b],
      ];
      const A2 = pow(A, 2);
      const v = pow(A, 3)[0][1];
      const pos = b > 0;
      return {
        branch: pos ? "양수 b를 택함" : "음수 b를 택함",
        slots: [p, U, V],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}${p * p}&${co(p)}a+ab\\\\0&b^2\\end{pmatrix}$이므로 $(1, 2)$ 성분은 $a(${linT([1, 0, p], "b")})$, $(2, 2)$ 성분은 $b^2$이다.`,
          row(
            `$b^2=${V}$이므로 $b=${r}$ 또는 $b=-${r}$이다.`,
            `$(2, 2)$ 성분으로 $b^2=${V}$을 세웠으나 $b$의 값을 구하지 못했다.`,
            [
              `$b^2-${V}=0$에서 $(b-${r})(b+${r})=0$이므로 $b=${r}$ 또는 $b=-${r}$이다.`,
              `${r};${-r}`,
            ],
            [`$b^2=${V}$에서 $b=${r}$만 구했다.`, `${r}`],
            `${r};${-r}`,
          ),
          row(
            `$b=${other}$이면 $a(${p}${other < 0 ? other : `+${other}`})=${U}$에서 $a=${frT(aOther)}$이므로 정수가 아니어서 버린다. $b=${b}$이면 $a(${p}${b < 0 ? b : `+${b}`})=${U}$에서 $a=${a}$이다.`,
            `$b$의 두 값에 대해 $a$를 구했으나 정수 조건으로 하나를 고르지 못했다.`,
            [
              `$a=\\frac{${U}}{${p}+b}$가 정수가 되려면 $${p}+b$가 $${U}$의 약수여야 하는데, $${p + other}$는 약수가 아니고 $${p + b}$는 약수이므로 $b=${b}$, $a=${a}$이다.`,
              `${a};${b}`,
            ],
            [
              `정수 조건을 확인하지 않고 $b=${other}$를 택하여 $a=${frT(aOther)}$로 구했다.`,
              `${frT(aOther)};${other}`,
            ],
            `${a};${b}`,
          ),
          `$A=${mat(A)}$이므로 $A^2=${mat(A2)}$이고, $A^3=A^2A$의 $(1, 2)$ 성분은 $${entryT(A2, A, 0, 1)}$이다.`,
          `따라서 $A^3$의 $(1, 2)$ 성분은 $${v}$이다.`,
        ],
      };
    },
    check([p, U, V]) {
      const A: SM = [
        [E(p), E("a")],
        [exact(0), E("b")],
      ];
      const P = mMul(A, A);
      const found: [number, number][] = [];
      for (let b = -30; b <= 30; b++) {
        if (num(put(P[1][1], "b", exact(b))) !== Number(V)) continue;
        const k = put(P[0][1], "b", exact(b));
        const [a] = solve([minus(k, E(U))], ["a"]);
        const av = num(rat(a));
        if (Number.isInteger(av)) found.push([av, b]);
      }
      need(found.length === 1, "정수인 a, b가 하나로 정해지지 않습니다.");
      const [[a, b]] = found;
      const A3 = mMul(mMul(A, A), A);
      return res(
        int(put(put(A3[0][1], "a", exact(a)), "b", exact(b))),
        [eq("b", b), eq("b", -b)],
        [eq("a", a), eq("b", b)],
      );
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "symmetric-square-cases",
    format: "객관식",
    difficulty: "심화중",
    title: "제곱이 주어진 대칭 꼴 행렬의 성분",
    ability: "reasoning",
    plan: "A^2에서 a^2+b^2과 2ab를 읽어 (a+b)^2과 (a-b)^2을 구하고, 두 부등식 조건으로 a+b와 a-b의 부호를 정해 a, b를 구한다.",
    why: "제곱한 값에서 a+b와 a-b가 두 값씩 나오므로 조건 둘을 써서 네 경우 가운데 하나를 골라야 한다.",
    concepts: [1, 3],
    pre: [SQUARE_ROOT, SYSTEM],
    prompt: `행렬 $A=\\begin{pmatrix}a&b\\\\b&a\\end{pmatrix}$에 대하여 $A^2=@$일 때, $@$의 값은? (단, $a$, $b$는 $@$, $@$인 실수이다.)`,
    args: [
      [-3, -2, [3, 2], 0],
      [1, -3, [3, 2], 1],
      [4, -1, [2, 3], 2],
      [5, -2, [2, 1], 3],
      [-3, -4, [1, -3], 4],
    ] as [a: number, b: number, coef: [number, number], under: number][],
    make(a: number, b: number, [al, be]: [number, number], under: number) {
      const S = a * a + b * b;
      const P = 2 * a * b;
      const s = Math.abs(a + b);
      const d = Math.abs(a - b);
      const gt = a > b;
      const posSum = a + b > 0;
      const E1 = (x: number, y: number) => al * x + be * y;
      const v = E1(a, b);
      const expr = linT([al, be, 0], "a", "b");
      return {
        branch: posSum ? "a+b가 양수" : "a+b가 음수",
        slots: [
          mat([
            [S, P],
            [P, S],
          ]),
          expr,
          gt ? "a>b" : "a<b",
          posSum ? "a+b>0" : "a+b<0",
        ],
        answer: `$${v}$`,
        steps: [
          `$A^2=\\begin{pmatrix}a^2+b^2&2ab\\\\2ab&a^2+b^2\\end{pmatrix}$이므로 $a^2+b^2=${S}$, $2ab=${P}$이다.`,
          `$(a+b)^2=a^2+b^2+2ab=${S + P}$이고 $(a-b)^2=a^2+b^2-2ab=${S - P}$이다.`,
          `$${posSum ? "a+b>0" : "a+b<0"}$이므로 $a+b=${posSum ? s : -s}$이고, $${gt ? "a>b" : "a<b"}$이므로 $a-b=${gt ? d : -d}$이다. 부호가 반대인 값은 조건에 맞지 않아 버린다.`,
          `두 식을 연립하면 $a=${a}$, $b=${b}$이다.`,
          `따라서 $${expr}=${plugT([
            [al, a],
            [be, b],
          ])}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              E1(b, a),
              `$a-b$의 부호를 거꾸로 잡아 $a=${b}$, $b=${a}$로 구했다.`,
            ],
            [
              E1(-a, -b),
              `$a+b$의 부호를 거꾸로 잡아 $a=${-a}$, $b=${-b}$로 구했다.`,
            ],
            [
              E1(-b, -a),
              `$a+b$와 $a-b$의 부호를 모두 거꾸로 잡아 $a=${-b}$, $b=${-a}$로 구했다.`,
            ],
            [
              E1(s, d),
              `$a+b$, $a-b$의 값 $${s}$, $${d}$을 $a$, $b$의 값으로 보았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([sq, ex, c1, c2]) {
      const Q = readM(sq);
      const S = num(Q[0][0]);
      const P = num(Q[0][1]);
      const cond = (t: string, a: number, b: number) => {
        const m = /^(a\+b|a)([<>])(0|b)$/.exec(t.trim());
        need(!!m, "조건을 읽을 수 없습니다.");
        const l = m![1] === "a" ? a : a + b;
        const r = m![3] === "b" ? b : 0;
        return m![2] === ">" ? l > r : l < r;
      };
      const found: [number, number][] = [];
      for (const sp of [1, -1])
        for (const dp of [1, -1]) {
          const s = sp * Math.sqrt(S + P);
          const d = dp * Math.sqrt(S - P);
          const a = (s + d) / 2;
          const b = (s - d) / 2;
          if (cond(c1, a, b) && cond(c2, a, b)) found.push([a, b]);
        }
      need(found.length === 1, "a, b가 하나로 정해지지 않습니다.");
      const [[a, b]] = found;
      const A: SM = [
        [exact(a), exact(b)],
        [exact(b), exact(a)],
      ];
      const sq2 = mMul(A, A);
      need(
        sq2.every((r, i) => r.every((x, j) => num(x) === num(Q[i][j]))),
        "제곱이 주어진 행렬과 다릅니다.",
      );
      return res(num(put(put(E(ex), "a", exact(a)), "b", exact(b))));
    },
  }),
  spec({
    key: "delivery-fee-store",
    format: "객관식",
    difficulty: "심화중",
    title: "배송비를 따져 고르는 가게",
    ability: "problem_solving",
    plan: "1×3 행렬과 3×3 행렬의 곱으로 세 가게의 금액을 구하고, 기준에 못 미치는 가게에 배송비를 더한 뒤 견준다.",
    why: "곱의 각 성분이 한 가게에서 산 금액임을 읽고, 배송비 조건을 가게마다 따로 적용한 뒤에 비교해야 한다.",
    concepts: [1, 2, 4],
    pre: [TABLE],
    idle: {
      slots: [2, 3],
      why: "배송비를 내지 않는 가게의 금액에는 배송비가 쓰이지 않고, 배송비 기준은 세 가게의 금액과 떨어져 있어 조금 바꾸어도 배송비를 내는 가게가 그대로이다.",
    },
    prompt: [
      `다음 첫째 표는 어느 동아리에서 사려는 세 가지 물건의 개수를, 둘째 표는 세 가게 가, 나, 다에서 파는 물건 한 개의 값을 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n한 가게에서 세 가지 물건을 모두 사는데, 산 금액의 합이 $@$원보다 적으면 배송비 $@$원을 더 낸다. 두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 할 때, 행렬 $AB$를 이용하여 세 가게 가운데 내는 금액이 가장 적은 가게와 그 가게에서 내는 금액을 바르게 짝지은 것은?`,
      `다음 첫째 표는 어느 동아리에서 사려는 세 가지 물건의 개수를, 둘째 표는 세 가게 가, 나, 다에서 파는 물건 한 개의 값을 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n한 가게에서 세 가지 물건을 모두 사는데, 산 금액의 합이 $@$원보다 적으면 배송비 $@$원을 더 낸다. 두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 할 때, 행렬 $AB$를 이용하여 세 가게 가운데 내는 금액이 가장 많은 가게와 그 가게에서 내는 금액을 바르게 짝지은 것은?`,
    ],
    args: [
      [
        0,
        ["공책", "볼펜", "지우개"],
        [4, 6, 5],
        [
          [1200, 1200, 1200],
          [1400, 1300, 1100],
          [1300, 1500, 1600],
        ],
        20000,
        2000,
      ],
      [
        0,
        ["물감", "붓", "도화지"],
        [3, 5, 4],
        [
          [1700, 1700, 1700],
          [1500, 1500, 1400],
          [1800, 1900, 1700],
        ],
        20000,
        1500,
      ],
      [
        0,
        ["색연필", "풀", "가위"],
        [6, 4, 5],
        [
          [900, 1100, 900],
          [1900, 1900, 1900],
          [1700, 1600, 1600],
        ],
        22000,
        2500,
      ],
      [
        1,
        ["테이프", "파일", "자"],
        [5, 3, 6],
        [
          [1000, 1100, 1000],
          [2300, 1700, 1700],
          [1400, 1400, 1400],
        ],
        20000,
        2000,
      ],
      [
        1,
        ["수첩", "형광펜", "클립"],
        [4, 5, 3],
        [
          [2100, 1900, 1700],
          [1700, 1700, 1700],
          [2500, 2300, 2500],
        ],
        24000,
        3000,
      ],
    ] as [
      form: number,
      goods: string[],
      x: number[],
      B: M,
      N: number,
      F: number,
    ][],
    make(
      form: number,
      goods: string[],
      x: number[],
      B: M,
      N: number,
      F: number,
    ) {
      const stores = ["가", "나", "다"];
      const raw = mul([x], B)[0];
      const pay = raw.map((t) => t + (t < N ? F : 0));
      const pick = form ? Math.max : Math.min;
      const v = pick(...pay);
      const win = pay.indexOf(v);
      need(
        pay.filter((u) => u === v).length === 1,
        "가게가 하나로 정해지지 않습니다.",
      );
      const rawPick = pick(...raw);
      const rawWin = raw.indexOf(rawPick);
      need(rawWin !== win, "배송비가 고르는 가게를 바꾸지 않습니다.");
      const word = form ? "많은" : "적은";
      const third = [0, 1, 2].find((k) => k !== win && k !== rawWin)!;
      const choice = (k: number, u: number) => `가게 ${stores[k]}, $${u}$원`;
      // 보기는 가게와 금액의 짝이다. 같은 짝은 한 번만 쓰고 앞에서부터 넷을 쓴다.
      const list: [string, string][] = [
        [
          choice(rawWin, rawPick),
          `배송비를 따지지 않고 산 금액만 견주어 가게 ${stores[rawWin]}를 골랐다.`,
        ],
        [
          choice(rawWin, pay[rawWin]),
          `산 금액이 가장 ${word} 가게 ${stores[rawWin]}를 고른 뒤 배송비를 더했다.`,
        ],
        ...(raw[win] < N
          ? [
              [
                choice(win, raw[win]),
                `가게 ${stores[win]}를 바르게 골랐으나 배송비를 더하지 않았다.`,
              ] as [string, string],
            ]
          : [
              [
                choice(win, v + F),
                `산 금액이 $${N}$원 이상인 가게 ${stores[win]}에도 배송비를 더했다.`,
              ] as [string, string],
            ]),
        [
          choice(third, pay[third]),
          `내는 금액을 잘못 견주어 가게 ${stores[third]}를 골랐다.`,
        ],
        ...(raw[third] < N
          ? [
              [
                choice(third, raw[third]),
                `배송비를 더하지 않고 가게 ${stores[third]}의 금액을 골랐다.`,
              ] as [string, string],
            ]
          : []),
        ...(raw[rawWin] >= N
          ? [
              [
                choice(rawWin, rawPick + F),
                `산 금액이 $${N}$원 이상인 가게 ${stores[rawWin]}에도 배송비를 더했다.`,
              ] as [string, string],
            ]
          : []),
      ];
      const seen = new Set<string>();
      const wrong = list
        .filter(([c]) => !seen.has(c) && seen.add(c))
        .slice(0, 4);
      need(wrong.length === 4, "서로 다른 오답이 넷이 아닙니다.");
      return {
        branch: form ? "가장 많은 금액" : "가장 적은 금액",
        form,
        slots: [
          table("물건", goods, [["개수", x]]),
          table(
            "물건",
            stores,
            B.map((r, k) => [goods[k], r] as const),
          ),
          N,
          F,
        ],
        answer: choice(win, v),
        steps: [
          `$A=${mat([x])}$는 $1\\times 3$ 행렬, $B=${mat(B)}$는 $3\\times 3$ 행렬이므로 $AB$는 $1\\times 3$ 행렬이고, 그 성분은 차례로 가게 가, 나, 다에서 산 금액의 합이다.`,
          `$AB$의 성분은 ${[0, 1, 2].map((k) => `$${entryT([x], B, 0, k)}$`).join(", ")}이다.`,
          `산 금액이 $${N}$원보다 적은 가게는 배송비 $${F}$원을 더하므로 가게 가, 나, 다에서 내는 금액은 차례로 ${pay.map((u) => `$${u}$`).join(", ")}원이다.`,
          `산 금액만 보면 가게 ${stores[rawWin]}가 가장 ${form ? "많지만" : "적지만"}, 배송비를 따지면 내는 금액이 가장 ${word} 가게는 ${stores[win]}이다.`,
          `따라서 구하는 짝은 가게 ${stores[win]}와 $${v}$원이다.`,
        ],
        wrong,
      };
    },
    check([t1, t2, N, F], form) {
      const raw = mMul(tableM(t1), tableM(t2))[0].map((u) => int(u));
      const pay = raw.map((t) => t + (t < Number(N) ? Number(F) : 0));
      const v = form ? Math.max(...pay) : Math.min(...pay);
      need(
        pay.filter((u) => u === v).length === 1,
        "가게가 하나로 정해지지 않습니다.",
      );
      const names = readTable(t2).columns;
      return res(`가게 ${names[pay.indexOf(v)]}, $${v}$원`, raw);
    },
  }),
  spec({
    key: "cube-real-root",
    format: "단답형",
    difficulty: "심화중",
    title: "세제곱의 성분으로 정하는 실수",
    ability: "reasoning",
    plan: "A^3의 (1, 2) 성분을 a의 삼차식으로 나타내고, 인수분해해 남은 이차식이 실근을 갖지 않음을 보인 뒤 A^2의 (1, 1) 성분을 구한다.",
    why: "삼차방정식을 세워 정수 근 하나를 찾아 인수분해하고, 나머지 인수에서 다른 실근이 없음을 판별식으로 확인해야 한다.",
    concepts: [1, 3],
    pre: [FACTOR],
    prompt: `행렬 $A=\\begin{pmatrix}@&a\\\\a&@\\end{pmatrix}$에 대하여 행렬 $A^3$의 $(1, 2)$ 성분이 $@$일 때, 행렬 $A^2$의 $(1, 1)$ 성분을 구하시오. (단, $a$는 실수이다.)`,
    args: [
      [1, 2],
      [2, -3],
      [1, -4],
      [3, 1],
      [2, 2],
    ] as [p: number, a: number][],
    make(p: number, a: number) {
      const T = a ** 3 + 3 * p * p * a;
      const v = p * p + a * a;
      const quad = `a^2${a < 0 ? "-" : "+"}${co(Math.abs(a))}a+${a * a + 3 * p * p}`;
      return {
        branch: a > 0 ? "양수 근" : "음수 근",
        slots: [p, p, T],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}a^2+${p * p}&${2 * p}a\\\\${2 * p}a&a^2+${p * p}\\end{pmatrix}$이다.`,
          `$A^3=A^2A$의 $(1, 2)$ 성분은 $(a^2+${p * p})a+${2 * p}a\\times ${wrap(p)}=a^3+${3 * p * p}a$이므로 $a^3+${3 * p * p}a${T < 0 ? `+${-T}` : `-${T}`}=0$이다.`,
          `$a=${a}$을 넣으면 성립하므로 $(a${a < 0 ? `+${-a}` : `-${a}`})(${quad})=0$이다.`,
          `$${quad}=0$의 판별식은 $${wrap(a)}^2-4\\times ${a * a + 3 * p * p}<0$이므로 실근이 없고, 실수 $a$는 $${a}$뿐이다.`,
          `따라서 $A^2$의 $(1, 1)$ 성분은 $${wrap(a)}^2+${p * p}=${v}$이다.`,
        ],
      };
    },
    check([p, q, T]) {
      const A: SM = [
        [E(p), E("a")],
        [E("a"), E(q)],
      ];
      const f = mMul(mMul(A, A), A)[0][1];
      const at = (a: number) => num(put(f, "a", exact(a))) - Number(T);
      // 실근의 개수는 부호가 바뀌는 곳을 촘촘히 세어 확인하고, 그 근이 정수인지 본다.
      let changes = 0;
      for (let k = -4000; k < 4000; k++) {
        const [u, w] = [at(k / 50), at((k + 1) / 50)];
        if (u === 0 || u * w < 0) changes++;
      }
      const roots: number[] = [];
      for (let a = -80; a <= 80; a++) if (at(a) === 0) roots.push(a);
      need(
        changes === 1 && roots.length === 1,
        "실근이 하나로 정해지지 않습니다.",
      );
      return res(int(put(mMul(A, A)[0][0], "a", exact(roots[0]))), [
        eq("a", roots[0]),
      ]);
    },
  }),
  spec({
    key: "size-pairs-max",
    format: "단답형",
    difficulty: "심화중",
    title: "성분의 개수로 정하는 행렬의 크기",
    ability: "reasoning",
    plan: "B를 n×k, C를 k×r 행렬로 놓고 성분의 개수 조건을 자연수 k, r의 일차방정식으로 세운 뒤 모든 짝에서 kr의 최댓값을 찾는다.",
    why: "곱할 수 있는 크기에서 B, C의 행의 수를 정하고, 자연수 해를 빠짐없이 세어 그 가운데 최댓값을 골라야 한다.",
    concepts: [2],
    pre: [LINEAR],
    idle: {
      slots: [0],
      why: "A의 크기만 쓰이므로 성분의 값은 바꾸어도 답이 그대로이다.",
    },
    prompt: `행렬 $A=@$와 두 행렬 $B$, $C$에 대하여 두 곱 $AB$, $BC$를 모두 계산할 수 있다. 행렬 $AB$의 성분의 개수와 행렬 $BC$의 성분의 개수의 합이 $@$일 때, 행렬 $C$의 성분의 개수의 최댓값을 구하시오.`,
    args: [
      [
        [
          [1, -1, 2],
          [0, 3, 1],
        ],
        24,
      ],
      [
        [
          [2, 1],
          [-1, 0],
          [3, -2],
        ],
        26,
      ],
      [[[4, -2, 1]], 20],
      [[[3], [-1]], 18],
      [[[-2], [1], [2]], 25],
    ] as [A: M, N: number][],
    make(A: M, N: number) {
      const [m, n] = sizeOf(A);
      const pairs: [number, number][] = [];
      for (let k = 1; m * k < N; k++) {
        const r = (N - m * k) / n;
        if (Number.isInteger(r) && r > 0) pairs.push([k, r]);
      }
      need(pairs.length >= 3, "자연수 짝이 셋보다 적습니다.");
      const v = Math.max(...pairs.map(([k, r]) => k * r));
      return {
        branch:
          pairs.filter(([k, r]) => k * r === v).length > 1
            ? "최댓값이 두 번 나옴"
            : "최댓값이 한 번 나옴",
        slots: [mat(A), N],
        answer: `$${v}$`,
        steps: [
          `$A$는 $${m}\\times ${n}$ 행렬이고 $AB$를 계산할 수 있으므로 $B$의 행의 수는 $${n}$이다. $B$를 $${n}\\times k$ 행렬이라 하면 $BC$를 계산할 수 있으므로 $C$의 행의 수는 $k$이다. $C$를 $k\\times r$ 행렬이라 하면 $k$, $r$는 자연수이다.`,
          `$AB$는 $${m}\\times k$ 행렬, $BC$는 $${n}\\times r$ 행렬이므로 $${linT([m, n, 0], "k", "r")}=${N}$이다.`,
          `이를 만족시키는 자연수의 짝 $(k, r)$는 ${pairs.map(([k, r]) => `$(${k}, ${r})$`).join(", ")}이다.`,
          `$C$의 성분의 개수 $kr$는 차례로 ${pairs.map(([k, r]) => `$${k * r}$`).join(", ")}이다.`,
          `따라서 $C$의 성분의 개수의 최댓값은 $${v}$이다.`,
        ],
      };
    },
    check([a, N]) {
      const [m, n] = [readM(a).length, readM(a)[0].length];
      let best = 0;
      for (let k = 1; k <= 60; k++)
        for (let r = 1; r <= 60; r++)
          if (m * k + n * r === Number(N)) best = Math.max(best, k * r);
      need(best > 0, "가능한 크기가 없습니다.");
      return res(best);
    },
  }),
  spec({
    key: "square-given-whole",
    format: "서술형",
    difficulty: "심화중",
    title: "제곱 전체가 주어진 행렬의 성분",
    ability: "reasoning",
    plan: "A^2의 (2, 1), (1, 2) 성분에서 a+c와 b를 구하고, (2, 2) 성분에서 c의 두 값을 얻은 뒤 (1, 1) 성분으로 하나를 고른다.",
    why: "성분 넷 가운데 셋으로는 c가 두 값으로 남으므로 남은 성분으로 맞지 않는 쪽을 버려야 한다.",
    concepts: [1, 3],
    pre: [SQUARE_ROOT, SYSTEM],
    prompt: `행렬 $A=\\begin{pmatrix}a&b\\\\1&c\\end{pmatrix}$에 대하여 $A^2=@$일 때, $a-c$의 값을 구하고, 그 과정을 서술하시오. (단, $a$, $b$, $c$는 실수이다.)`,
    args: [
      [2, 3, 1],
      [-1, 2, 3],
      [3, -2, -1],
      [1, -3, 2],
      [-4, 1, -2],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const A = [
        [a, b],
        [1, c],
      ];
      const S = pow(A, 2);
      const [[P, Q], [R, T]] = S;
      need(R !== 0, "a+c가 0입니다.");
      const t = Math.abs(c);
      const other = -c;
      const aOther = R - other;
      need(aOther * aOther + b !== P, "다른 c도 (1, 1) 성분을 만족시킵니다.");
      const slipB = Q / T;
      return {
        branch: c > 0 ? "양수 c를 택함" : "음수 c를 택함",
        slots: [mat(S)],
        answer: `$${a - c}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}a^2+b&ab+bc\\\\a+c&b+c^2\\end{pmatrix}$이므로 $a^2+b=${P}$, $b(a+c)=${Q}$, $a+c=${R}$, $b+c^2=${T}$이다.`,
          row(
            `$a+c=${R}$을 $b(a+c)=${Q}$에 넣으면 $${co(R)}b=${Q}$이므로 $b=${b}$이다.`,
            `성분을 비교한 네 등식을 세웠으나 $b$의 값을 구하지 못했다.`,
            [
              `$(1, 2)$ 성분 $ab+bc$를 $(2, 1)$ 성분 $a+c$로 나누어도 $b=${frT(Q / R)}$이다.`,
              `${b}`,
            ],
            [
              `$(1, 2)$ 성분을 $(2, 2)$ 성분으로 나누어 $b=${frT(slipB)}$로 구했다.`,
              `${frT(slipB)}`,
            ],
            `${b}`,
          ),
          row(
            `$b+c^2=${T}$에서 $c^2=${T - b}$이므로 $c=${t}$ 또는 $c=-${t}$이다. $c=${other}$이면 $a=${aOther}$이고 $a^2+b=${aOther * aOther + b}$가 되어 $${P}$와 달라 버린다. $c=${c}$이면 $a=${a}$이고 $a^2+b=${P}$로 맞는다.`,
            `$c$의 두 값을 구했으나 $(1, 1)$ 성분으로 하나를 고르지 못했다.`,
            [
              `$a=${R}-c$를 $a^2+b=${P}$에 넣으면 $(${R}-c)^2=${P - b}$이고, $c=${t}$, $c=-${t}$ 가운데 이를 만족시키는 것은 $c=${c}$뿐이다.`,
              `${a};${c}`,
            ],
            [
              `$(1, 1)$ 성분으로 확인하지 않고 $c=${other}$, $a=${aOther}$로 구했다.`,
              `${aOther};${other}`,
            ],
            `${a};${c}`,
          ),
          `이때 $A=${mat(A)}$이면 $A^2=${mat(S)}$로 조건과 같다.`,
          `따라서 $a-c=${a}-${wrap(c)}=${a - c}$이다.`,
        ],
      };
    },
    check([sq]) {
      const S = readM(sq);
      const A: SM = [
        [E("a"), E("b")],
        [exact(1), E("c")],
      ];
      const P = mMul(A, A);
      const R = num(S[1][0]);
      const b = num(S[0][1]) / R;
      const found: [number, number][] = [];
      for (const sg of [1, -1]) {
        const c = sg * Math.sqrt(num(S[1][1]) - b);
        const a = R - c;
        const at = (x: SM[number][number]) =>
          num(put(put(put(x, "a", exact(a)), "b", exact(b)), "c", exact(c)));
        if (
          P.every((r, i) =>
            r.every((x, j) => Math.abs(at(x) - num(S[i][j])) < 1e-9),
          )
        )
          found.push([a, c]);
      }
      need(found.length === 1, "a, c가 하나로 정해지지 않습니다.");
      const [[a, c]] = found;
      return res(a - c, [eq("b", b)], [eq("a", a), eq("c", c)]);
    },
  }),
  spec({
    key: "unknown-counts-sold",
    format: "서술형",
    difficulty: "심화중",
    title: "판매액과 원가의 합으로 정하는 판매 개수",
    ability: "problem_solving",
    plan: "1×3 행렬과 3×2 행렬의 곱의 두 성분을 판매액의 합과 원가의 합으로 놓아 x, y의 연립방정식을 세우고 푼다.",
    why: "곱의 두 성분이 각각 무엇을 뜻하는지 읽어 두 식을 세워야 하고, 구한 값이 자연수인지 확인해야 한다.",
    concepts: [1, 4],
    pre: [TABLE, SYSTEM],
    prompt: `다음 첫째 표는 어느 가게에서 하루 동안 팔린 세 가지 상품의 개수를, 둘째 표는 상품 한 개의 판매가와 원가를 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 할 때, $AB=@$이다. 이 가게에서 하루 동안 팔린 @, @의 개수의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        ["연필", "공책", "자"],
        [12, 8, 5],
        [
          [800, 500],
          [1500, 1000],
          [1200, 700],
        ],
      ],
      [
        ["우유", "주스", "빵"],
        [15, 6, 10],
        [
          [1000, 600],
          [1500, 1000],
          [2000, 1100],
        ],
      ],
      [
        ["양말", "모자", "장갑"],
        [4, 9, 3],
        [
          [3000, 1800],
          [12000, 7000],
          [8000, 5000],
        ],
      ],
      [
        ["사과", "배", "감"],
        [14, 10, 20],
        [
          [1500, 900],
          [3000, 2000],
          [1000, 600],
        ],
      ],
      [
        ["볼펜", "형광펜", "필통"],
        [7, 11, 2],
        [
          [1200, 700],
          [1800, 1000],
          [5000, 3200],
        ],
      ],
    ] as [goods: string[], x: number[], B: M][],
    make(goods: string[], [x, y, k]: number[], B: M) {
      const P = mul([[x, y, k]], B)[0];
      const [R, C] = P;
      const e1 = linT([B[0][0], B[1][0], 0]);
      const e2 = linT([B[0][1], B[1][1], 0]);
      const r1 = R - B[2][0] * k;
      const r2 = C - B[2][1] * k;
      const det = B[0][0] * B[1][1] - B[1][0] * B[0][1];
      need(det !== 0, "연립방정식의 해가 하나가 아닙니다.");
      // 흔한 오류: 셋째 상품의 금액을 개수를 곱하지 않고 한 개 값만 뺌
      const s1 = R - B[2][0];
      const s2 = C - B[2][1];
      const sx = (s1 * B[1][1] - B[1][0] * s2) / det;
      const sy = (B[0][0] * s2 - s1 * B[0][1]) / det;
      return {
        branch: x > y ? "첫째 상품이 더 많이 팔림" : "둘째 상품이 더 많이 팔림",
        slots: [
          table("상품", goods, [["개수", ["x", "y", `${k}`]]]),
          table(
            "상품",
            ["판매가", "원가"],
            B.map((r, l) => [goods[l], r] as const),
          ),
          mat([P]),
          goods[0],
          goods[1],
        ],
        answer: `$${x + y}$`,
        steps: [
          `$A=\\begin{pmatrix}x&y&${k}\\end{pmatrix}$는 $1\\times 3$ 행렬, $B=${mat(B)}$는 $3\\times 2$ 행렬이므로 $AB$는 $1\\times 2$ 행렬이고, 두 성분은 판매가의 합과 원가의 합이다.`,
          row(
            `$AB=\\begin{pmatrix}${e1}+${B[2][0] * k}&${e2}+${B[2][1] * k}\\end{pmatrix}$이므로 $${e1}=${r1}$, $${e2}=${r2}$이다.`,
            `$AB$의 두 성분을 $x$, $y$의 식으로 나타냈으나 주어진 행렬과 비교한 등식을 하나만 세웠다.`,
            [
              `판매가의 합 $${R}$에서 ${goods[2]}의 판매가 $${k}\\times ${B[2][0]}$을 빼고, 원가의 합 $${C}$에서 ${goods[2]}의 원가 $${k}\\times ${B[2][1]}$을 빼도 $${e1}=${r1}$, $${e2}=${r2}$이다.`,
              `${r1};${r2}`,
            ],
            [
              `${goods[2]}의 개수 $${k}$를 곱하지 않고 한 개의 값만 빼어 $${e1}=${s1}$, $${e2}=${s2}$로 놓았다.`,
              `${s1};${s2}`,
            ],
            `${r1};${r2}`,
          ),
          row(
            `두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이고, 둘 다 자연수이므로 알맞다.`,
            `연립방정식을 세웠으나 $x$, $y$ 가운데 하나만 구했다.`,
            [
              `두 식에 $x=${x}$, $y=${y}$를 넣어 보면 모두 성립한다.`,
              `${x};${y}`,
            ],
            [
              `${goods[2]}의 개수를 곱하지 않은 식을 풀어 $x=${frT(sx)}$, $y=${frT(sy)}$로 구했다.`,
              `${frT(sx)};${frT(sy)}`,
            ],
            `${x};${y}`,
          ),
          `이때 $AB=${mat([P])}$로 주어진 행렬과 같다.`,
          `따라서 ${goods[0]}, ${goods[1]}의 개수의 합은 $${x}+${y}=${x + y}$이다.`,
        ],
      };
    },
    check([t1, t2, p]) {
      const AB = mMul(tableM(t1), tableM(t2));
      const P = readM(p);
      const [x, y] = solve(
        [minus(AB[0][0], P[0][0]), minus(AB[0][1], P[0][1])],
        ["x", "y"],
      ).map((v) => int(rat(v)));
      need(x > 0 && y > 0, "개수가 자연수가 아닙니다.");
      const zero = (s: SM[number][number]) =>
        num(put(put(s, "x", exact(0)), "y", exact(0)));
      const r1 = num(P[0][0]) - zero(AB[0][0]);
      const r2 = num(P[0][1]) - zero(AB[0][1]);
      return res(x + y, [r1, r2], [eq("x", x), eq("y", y)]);
    },
  }),
];
