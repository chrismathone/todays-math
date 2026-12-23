/**
 * HC10403 행렬의 곱셈 — 심화하 · 심화중.
 *
 * 행렬의 곱셈과 한 번씩 곱해 나가는 거듭제곱, 곱할 수 있는 크기, 표의 곱에 앞 학년의 연립방정식, 이차방정식,
 * 인수분해, 자연수의 경우 세기를 더한다. 곱셈의 교환법칙, 단위행렬, 영행렬이 되는 곱, 되풀이되는 거듭제곱,
 * 결합법칙과 분배법칙은 다음 차시의 것이라 쓰지 않는다.
 */
import {
  coef,
  degree,
  E,
  eq,
  int,
  minus,
  need,
  put,
  rat,
  res,
  solve,
  times,
  type Sum,
} from "../../check";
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
import {
  FACTOR,
  INEQUALITY,
  LINEAR,
  MATRIX,
  SQUARE_ROOT,
  SYSTEM,
  TABLE,
} from "./names";

const tableM = (text: string): SM => readTable(text).rows.map((r) => r.cells);
const sizeOf = (m: M) => [m.length, m[0].length] as const;
const gcdOf = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcdOf(b, a % b);
/** 받침이 있으면 «이», 없으면 «가» */
const iga = (w: string) =>
  (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? "이" : "가";
/** `AB`, `B^2` 를 앞 행렬과 뒤 행렬의 이름으로 */
const factors = (x: string) =>
  x.endsWith("^2") ? ([x[0], x[0]] as const) : ([x[0], x[1]] as const);

export const m03b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "fourth-power-entry",
    format: "객관식",
    difficulty: "심화하",
    title: "두 거듭제곱의 조건으로 정하는 성분과 네제곱",
    ability: "reasoning",
    plan: "A^2의 (1, 1) 성분에서 t의 두 값을 구하고, A^3의 (1, 1) 성분의 부호로 하나를 고른 뒤 A^4=A^3A의 (1, 2) 성분을 계산한다.",
    why: "A^2의 조건만으로는 t가 두 값이어서 A^3의 성분을 t의 식으로 구해 부호를 따져야 하고, A^3의 성분의 부호가 t의 부호와 같다고 짐작하면 틀리는 경우가 있다.",
    concepts: [1, 3],
    pre: [MATRIX, SQUARE_ROOT],
    prompt: `행렬 $A=@$에 대하여 $A^2$의 $(1, 1)$ 성분이 $@$이고 $A^3$의 $(1, 1)$ 성분이 @일 때, $A^4$의 $(1, 2)$ 성분은? (단, $t$는 실수이다.)`,
    args: [
      [-3, 2, -2, 1],
      [1, 3, 2, 3],
      [3, -1, 2, 2],
      [-2, 3, 1, 4],
      [1, 2, -3, 2],
    ] as [a: number, b: number, t0: number, under: number][],
    make(a: number, b: number, t0: number, under: number) {
      const ab = a * b;
      const c = t0 * t0 + ab;
      const r = Math.abs(t0);
      // A^3 의 (1, 1) 성분은 t(t^2+3ab), A^4 의 (1, 2) 성분은 4at(t^2+ab)
      const third = (t: number) => t * (t * t + 3 * ab);
      need(
        third(r) !== 0 && Math.sign(third(r)) !== Math.sign(third(-r)),
        "A^3의 성분의 부호로 t가 갈리지 않습니다.",
      );
      const pos = third(t0) > 0;
      const A = [
        [t0, a],
        [b, t0],
      ];
      const A3 = pow(A, 3);
      const v = pow(A, 4)[0][1];
      const tk = (k: number) => `${co(k)}t`;
      const plusT = (k: number) => (k < 0 ? `${k}` : `+${k}`);
      const sq = `t^2${plusT(ab)}`;
      const sameSign = pos === t0 > 0;
      const flip = -v;
      const w3 = a * (3 * c - 2 * ab);
      return {
        branch: sameSign
          ? "A^3의 성분의 부호가 t의 부호와 같음"
          : "A^3의 성분의 부호가 t의 부호와 다름",
        slots: [
          mat([
            ["t", a],
            [b, "t"],
          ]),
          c,
          pos ? "양수" : "음수",
        ],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}${sq}&${tk(2 * a)}\\\\${tk(2 * b)}&${sq}\\end{pmatrix}$이므로 $${sq}=${c}$에서 $t^2=${r * r}$이고 $t=${-r}$ 또는 $t=${r}$이다.`,
          `$A^3=A^2A$의 $(1, 1)$ 성분은 $(${sq})t${a < 0 ? "-" : "+"}${tk(Math.abs(2 * a))}\\times ${wrap(b)}=t^3${ab * 3 < 0 ? "" : "+"}${tk(3 * ab)}$이다.`,
          `$t=${r}$이면 이 성분은 $${third(r)}$, $t=${-r}$이면 $${third(-r)}$이므로 ${pos ? "양수" : "음수"}인 것은 $t=${t0}$이다.`,
          `$A=${mat(A)}$에서 $A^3=${mat(A3)}$이므로 $A^4=A^3A$의 $(1, 2)$ 성분은 $${entryT(A3, A, 0, 1)}$이다.`,
          `따라서 $A^4$의 $(1, 2)$ 성분은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              flip,
              sameSign
                ? `$A^3$의 성분의 부호를 따지지 않고 $t=${-t0}$을 골랐다.`
                : `$A^3$의 $(1, 1)$ 성분의 부호가 $t$의 부호와 같다고 보아 $t=${-t0}$을 골랐다.`,
            ],
            [w3, `한 번 덜 곱하여 $A^3$의 $(1, 2)$ 성분을 구했다.`],
            [
              (2 * a * t0) ** 2,
              `$A^4$의 $(1, 2)$ 성분을 $A^2$의 $(1, 2)$ 성분 $${2 * a * t0}$의 제곱으로 구했다.`,
            ],
            [
              4 * b * t0 * c,
              `$A^4$의 $(1, 2)$ 성분 대신 $(2, 1)$ 성분을 읽었다.`,
            ],
            [
              4 * a * t0,
              `$A^4$의 $(1, 2)$ 성분을 $A^2$의 $(1, 2)$ 성분 $${2 * a * t0}$의 $2$배로 보았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([m, c, sign]) {
      const A = readM(m);
      const A2 = mMul(A, A);
      const A3 = mMul(A2, A);
      const A4 = mMul(A3, A);
      const at = (s: Sum, t: number) => num(put(s, "t", exact(t)));
      const f = (t: number) => at(A2[0][0], t) - Number(c);
      const [f0, f1, fm] = [f(0), f(1), f(-1)];
      const [qa, qb, qc] = [(f1 + fm) / 2 - f0, (f1 - fm) / 2, f0];
      need(qa !== 0, "t의 이차방정식이 아닙니다.");
      const D = qb * qb - 4 * qa * qc;
      need(D > 0, "t가 두 값이 아닙니다.");
      const ts = [-1, 1].map((e) => (-qb + e * Math.sqrt(D)) / (2 * qa));
      const want = sign.includes("양") ? 1 : -1;
      const ok = ts.filter((t) => Math.sign(at(A3[0][0], t)) === want);
      need(ok.length === 1, "조건에 맞는 t가 하나가 아닙니다.");
      const [t] = ok;
      return res(at(A4[0][1], t), [eq("t", exact(t))]);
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
        ["BA", "BC", "B^2"],
        [1, 0],
        [false, true, false],
        2,
      ],
      [
        [[1], [-2], [3]],
        [[2, 0, -1]],
        [
          [2, -1, 1],
          [0, 1, -2],
          [1, 3, 0],
        ],
        ["BC", "AB", "C^2"],
        [1, 0],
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
      const swapped = `${Q1}${P1}`;
      const err1 =
        !t1 && P1 !== Q1 && can(swapped)
          ? `ㄱ에서 $${swapped}$를 계산할 수 있으므로 순서를 바꾼 $${X}$도 계산할 수 있다고 보았다.`
          : t1
            ? !rowsColsSame
              ? `ㄱ에서 $${P1}$의 행의 수와 $${Q1}$의 열의 수를 견주어 계산할 수 없다고 판단했다.`
              : !sameSize
                ? `ㄱ에서 덧셈처럼 두 행렬의 크기가 같아야 곱할 수 있다고 보아 계산할 수 없다고 판단했다.`
                : ""
            : rowsColsSame
              ? `ㄱ에서 $${P1}$의 행의 수와 $${Q1}$의 열의 수가 같으면 곱할 수 있다고 보아 옳다고 판단했다.`
              : "";
      need(err1 !== "", "ㄱ의 흔한 오류가 없습니다.");
      // ㄱ의 잘못된 판단을 옳은 ㄴ, ㄷ의 곱에 그대로 쓰면 그 보기도 버리게 되는지 본다.
      // 버리게 되면 «ㄱ만 잘못 판단한» 오답의 까닭이 그 오답의 조합과 맞지 않는다.
      const ruleSays = (x: string) => {
        const [P, Q] = factors(x);
        if (t1 && !rowsColsSame) return size[P].length === size[Q][0].length;
        if (t1)
          return (
            size[P].length === size[Q].length &&
            size[P][0].length === size[Q][0].length
          );
        return true;
      };
      need(
        (!t2 || ruleSays(Y)) && (!t3 || ruleSays(Z)),
        "ㄱ의 잘못된 판단이 옳은 다른 보기도 버리게 합니다.",
      );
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
    title: "두 사람의 금액 사이에 놓이는 셋째 사람의 금액",
    ability: "problem_solving",
    plan: "3×2 행렬과 2×1 행렬의 곱을 성분으로 나타내고, 앞의 두 성분으로 연립방정식을 풀어 물건의 값을 구한 뒤, 셋째 성분을 n의 식으로 나타내 두 금액 사이에 놓이는 자연수 n을 모두 찾는다.",
    why: "곱의 각 성분이 한 사람이 낸 금액임을 읽어 물건의 값을 구해야 하고, 셋째 사람의 금액이 두 사람의 금액보다 많고 적다는 두 조건을 각각 부등식으로 바꾸어 자연수 n의 범위를 정해야 한다.",
    concepts: [1, 2, 4],
    pre: [TABLE, SYSTEM, INEQUALITY],
    prompt: `다음 표는 세 사람이 산 두 가지 물건의 개수를 나타낸 것이다.\n\n$@$\n\n표의 수를 차례대로 성분으로 하는 행렬을 $A$라 하고, @ 한 개의 값을 $x$원, @ 한 개의 값을 $y$원이라 할 때, $B=\\begin{pmatrix}x\\\\y\\end{pmatrix}$에 대하여 세 사람이 낸 금액을 차례로 성분으로 하는 행렬은 $AB=@$이다. @ 낸 금액이 @ 낸 금액보다 많고 @ 낸 금액보다 적을 때, 가능한 모든 $m$의 값의 합을 구하시오. (단, $n$은 자연수이다.)`,
    args: [
      [
        ["민서", "준호", "하윤"],
        ["도넛", "우유"],
        [
          [3, 2],
          [1, 4],
        ],
        2,
        1500,
        500,
      ],
      [
        ["지우", "하린", "시우"],
        ["김밥", "어묵"],
        [
          [2, 3],
          [4, 1],
        ],
        1,
        2500,
        1000,
      ],
      [
        ["서준", "예나", "유준"],
        ["공책", "연필"],
        [
          [5, 2],
          [3, 4],
        ],
        2,
        1200,
        500,
      ],
      [
        ["도윤", "수아", "이안"],
        ["사과", "귤"],
        [
          [4, 6],
          [2, 9],
        ],
        5,
        800,
        300,
      ],
      [
        ["은우", "지안", "로아"],
        ["빵", "주스"],
        [
          [2, 5],
          [4, 1],
        ],
        3,
        2200,
        600,
      ],
    ] as [
      people: string[],
      goods: string[],
      A: M,
      c: number,
      x: number,
      y: number,
    ][],
    make(
      people: string[],
      goods: string[],
      A: M,
      c: number,
      x: number,
      y: number,
    ) {
      const P = mul(A, [[x], [y]]).map((r) => r[0]);
      const [e1, e2] = A.map((r) => linT([r[0], r[1], 0]));
      need(P[0] !== P[1], "두 사람의 금액이 같습니다.");
      const [lo, hi] = P[0] < P[1] ? [0, 1] : [1, 0];
      const ms = (n: number) => c * x + n * y;
      const ns = Array.from({ length: 200 }, (_, k) => k + 1).filter(
        (n) => ms(n) > P[lo] && ms(n) < P[hi],
      );
      // 두 조건이 모두 n을 가른다: n=1은 아래 조건에서, 큰 n은 위 조건에서 빠지고, 남는 값이 둘 이상이다.
      need(ns.length >= 2 && ns[0] > 1, "두 조건이 모두 n을 가르지 않습니다.");
      // 셋째 행이 앞의 두 행의 합이나 차이면 값을 구하지 않고 금액만 더하거나 빼어 금액이 나온다.
      need(
        ns.every((n) =>
          [1, -1].every(
            (k) =>
              [c, n].some((u, j) => u !== A[0][j] + k * A[1][j]) &&
              [c, n].some((u, j) => u !== k * A[0][j] + A[1][j]),
          ),
        ),
        "셋째 사람의 개수가 앞의 두 사람의 합이나 차입니다.",
      );
      const v = ns.reduce((s, n) => s + ms(n), 0);
      const who = (k: number) => `${people[k]}${iga(people[k])}`;
      const cx = c * x;
      return {
        branch: `가능한 n이 ${ns.length}개`,
        slots: [
          table("사람", goods, [
            [people[0], A[0]],
            [people[1], A[1]],
            [people[2], [c, "n"]],
          ]),
          goods[0],
          goods[1],
          mat([[P[0]], [P[1]], ["m"]]),
          who(2),
          who(lo),
          who(hi),
        ],
        answer: `$${v}$`,
        steps: [
          `$A=\\begin{pmatrix}${A[0].join("&")}\\\\${A[1].join("&")}\\\\${c}&n\\end{pmatrix}$는 $3\\times 2$ 행렬, $B$는 $2\\times 1$ 행렬이므로 $AB=\\begin{pmatrix}${e1}\\\\${e2}\\\\${co(c)}x+ny\\end{pmatrix}$이다.`,
          `제$1$행, 제$2$행의 성분을 비교하면 $${e1}=${P[0]}$, $${e2}=${P[1]}$이고, 두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이다.`,
          `$m$은 $AB$의 $(3, 1)$ 성분이므로 $m=${cx}+${y}n$이다.`,
          `${people[2]}${iga(people[2])} 낸 금액은 ${people[lo]}${iga(people[lo])} 낸 금액 $${P[lo]}$원보다 많고 ${people[hi]}${iga(people[hi])} 낸 금액 $${P[hi]}$원보다 적으므로 $${P[lo]}<${cx}+${y}n<${P[hi]}$, 곧 $${frT((P[lo] - cx) / y)}<n<${frT((P[hi] - cx) / y)}$이다.`,
          `이를 만족시키는 자연수 $n$은 ${ns.map((n) => `$${n}$`).join(", ")}이고, 이때 $m$의 값은 차례로 ${ns.map((n) => `$${ms(n)}$`).join(", ")}이다.`,
          `따라서 가능한 모든 $m$의 값의 합은 $${ns.map(ms).join("+")}=${v}$이다.`,
        ],
      };
    },
    check([t, , , p, third, low, high]) {
      const tb = readTable(t);
      const A = tb.rows.map((r) => r.cells);
      const P = readM(p);
      const X = mMul(A, [[E("x")], [E("y")]]);
      const [x, y] = solve(
        [minus(X[0][0], P[0][0]), minus(X[1][0], P[1][0])],
        ["x", "y"],
      ).map((v) => int(rat(v)));
      // 이름 뒤에 «이», «가»가 붙어 있다.
      const who = (s: string) => {
        const k = tb.rows.findIndex(
          (r) => s.startsWith(r.name) && s.length === r.name.length + 1,
        );
        need(k >= 0, "사람의 이름을 찾을 수 없습니다.");
        return k;
      };
      need(who(third) === 2, "셋째 사람이 아닙니다.");
      const [lo, hi] = [who(low), who(high)].map((k) => int(P[k][0]));
      const third3 = put(put(X[2][0], "x", x), "y", y);
      const found: number[] = [];
      for (let n = 1; n <= 500; n++) {
        const m = num(put(third3, "n", exact(n)));
        if (m > lo && m < hi) found.push(m);
      }
      need(found.length > 0, "알맞은 n이 없습니다.");
      return res(
        found.reduce((s, m) => s + m, 0),
        [eq("x", x), eq("y", y)],
      );
    },
  }),
  spec({
    key: "outer-product-cube",
    format: "단답형",
    difficulty: "심화하",
    title: "두 거듭제곱의 성분으로 정하는 열 행렬과 행 행렬",
    ability: "reasoning",
    plan: "A=XY를 x, y의 식으로 나타내고, A^2의 (1, 2) 성분에서 py+qx의 값을, A^3의 (1, 1) 성분에서 y를 구한 뒤 x를 구해 A^3의 (2, 2) 성분을 계산한다.",
    why: "A^2와 A^3의 성분을 x, y의 식으로 계산해 공통인 식 py+qx로 묶어야 두 조건을 차례로 쓸 수 있다.",
    concepts: [1, 2, 3],
    pre: [MATRIX, SYSTEM],
    prompt: `두 행렬 $X=@$, $Y=@$에 대하여 $A=XY$라 하자. 행렬 $A^2$의 $(1, 2)$ 성분이 $@$이고, 행렬 $A^3$의 $(1, 1)$ 성분이 $@$일 때, 행렬 $A^3$의 $(2, 2)$ 성분을 구하시오.`,
    args: [
      [1, -2, 3, 4],
      [-1, 1, 4, 2],
      [1, 2, -2, 1],
      [2, 2, 4, -3],
      [-2, -1, 1, -2],
    ] as [p: number, q: number, x0: number, y0: number][],
    make(p: number, q: number, x0: number, y0: number) {
      const s = p * y0 + q * x0;
      need(s !== 0, "py+qx가 0입니다.");
      const [c2, c3] = [p * q * s, p * y0 * s * s];
      const A = mul([[p], [x0]], [[y0, q]]);
      const A2 = pow(A, 2);
      const v = pow(A, 3)[1][1];
      const yT = (k: number) => `${co(k)}y`;
      const wT = (t: string) => (t.startsWith("-") ? `(${t})` : t);
      const sT = linT([q, p, 0]);
      return {
        branch: s > 0 ? "py+qx가 양수" : "py+qx가 음수",
        slots: [mat([[p], ["x"]]), mat([["y", q]]), c2, c3],
        answer: `$${v}$`,
        steps: [
          `$A=XY=\\begin{pmatrix}${yT(p)}&${p * q}\\\\xy&${co(q)}x\\end{pmatrix}$이다.`,
          `$A^2=AA$의 $(1, 2)$ 성분은 $${yT(p)}\\times ${wrap(p * q)}+${wrap(p * q)}\\times ${wT(`${co(q)}x`)}=${p * q}(${sT})$이고, 이 값이 $${c2}$이므로 $${sT}=${s}$이다.`,
          `$A^2$의 $(1, 1)$ 성분은 $${yT(p)}\\times ${wT(yT(p))}+${wrap(p * q)}\\times xy=${yT(p)}(${sT})=${yT(p * s)}$이고, $(1, 2)$ 성분은 $${p * q * s}$이다.`,
          `$A^3=A^2A$의 $(1, 1)$ 성분은 $${yT(p * s)}\\times ${wT(yT(p))}+${wrap(p * q * s)}\\times xy=${yT(p * s)}(${sT})=${yT(p * s * s)}$이고, 이 값이 $${c3}$이므로 $y=${y0}$이다.`,
          `$${sT}=${s}$에서 $x=${x0}$이므로 $A=${mat(A)}$, $A^2=${mat(A2)}$이다.`,
          `$A^3=A^2A$의 $(2, 2)$ 성분은 $${entryT(A2, A, 1, 1)}$이다.`,
          `따라서 구하는 성분은 $${v}$이다.`,
        ],
      };
    },
    check([xm, ym, c2, c3]) {
      const A = mMul(readM(xm), readM(ym));
      const A2 = mMul(A, A);
      const A3 = mMul(A2, A);
      const L = minus(A2[0][1], E(c2));
      need(degree(L, "x") <= 1 && degree(L, "y") <= 1, "일차식이 아닙니다.");
      const cx = coef(L, "x", 1);
      need(
        degree(cx, "y") === 0 && num(cx) !== 0,
        "x를 y로 나타낼 수 없습니다.",
      );
      // L=0 을 x 에 대하여 풀어 넣으면 A^3 의 (1, 1) 성분의 조건은 y 의 일차방정식이다.
      const xOf = times(coef(L, "x", 0), exact(-1 / num(cx)));
      const G = minus(put(A3[0][0], "x", xOf), E(c3));
      need(degree(G, "y") === 1, "y가 하나로 정해지지 않습니다.");
      const [y] = solve([G], ["y"]);
      const yv = num(rat(y));
      const xv = num(put(xOf, "y", exact(yv)));
      const at = put(put(A3[1][1], "x", exact(xv)), "y", exact(yv));
      return res(num(at), [eq("x", exact(xv)), eq("y", exact(yv))]);
    },
  }),
  spec({
    key: "unknown-count-calories",
    format: "서술형",
    difficulty: "심화하",
    title: "금액의 차와 열량의 차로 정하는 두 반의 주문 수",
    ability: "problem_solving",
    plan: "AB의 제1열은 두 반의 금액, 제2열은 두 반의 열량의 합임을 읽어, 금액의 차와 열량의 차로 a, b의 연립방정식을 세워 풀고 두 반의 금액을 더한다.",
    why: "곱의 네 성분이 각각 어느 반의 무엇인지 가려 차의 등식을 바른 순서로 세워야 하고, 두 등식을 함께 풀어야 한다.",
    concepts: [1, 4],
    pre: [TABLE, SYSTEM],
    prompt: `다음 첫째 표는 두 반 사랑반, 믿음반에서 주문한 두 가지 음식의 개수를, 둘째 표는 음식 한 개의 값과 열량을 나타낸 것이다.\n\n$@$\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 하자. 믿음반이 낸 금액은 사랑반이 낸 금액보다 $@$원 많고, 사랑반이 주문한 음식의 열량의 합은 믿음반보다 $@$ kcal 많을 때, 두 반이 낸 금액의 합은 몇 원인지 행렬 $AB$를 이용하여 구하고, 그 과정을 서술하시오.`,
    args: [
      [["김밥", "라면"], 17, 9, 3, 10, [3000, 480, 4000, 520]],
      [["샌드위치", "샐러드"], 12, 17, 13, 9, [4500, 380, 6000, 240]],
      [["피자", "파스타"], 18, 17, 9, 11, [9000, 750, 8000, 620]],
      [["우동", "덮밥"], 5, 4, 8, 11, [5000, 450, 7000, 680]],
      [["국수", "만두"], 12, 17, 6, 3, [6000, 520, 5000, 410]],
    ] as [
      foods: string[],
      a: number,
      b: number,
      p: number,
      q: number,
      B: [number, number, number, number],
    ][],
    make(
      foods: string[],
      a: number,
      b: number,
      p: number,
      q: number,
      [m1, k1, m2, k2]: [number, number, number, number],
    ) {
      const A = [
        [a, p],
        [q, b],
      ];
      const B = [
        [m1, k1],
        [m2, k2],
      ];
      const P = mul(A, B);
      const D = P[1][0] - P[0][0];
      const K = P[0][1] - P[1][1];
      need(D > 0 && K > 0, "금액과 열량의 차의 부호가 맞지 않습니다.");
      const v = P[0][0] + P[1][0];
      // 두 등식: -m1 a + m2 b = r1, k1 a - k2 b = r2
      const r1 = D - m1 * q + m2 * p;
      const r2 = K - k2 * p + k1 * q;
      const solve2x = (s1: number, s2: number) => {
        const det = -m1 * -k2 - m2 * k1;
        return [(s1 * -k2 - m2 * s2) / det, (-m1 * s2 - k1 * s1) / det];
      };
      need(
        solve2x(r1, r2).every((u, k) => u === [a, b][k]),
        "연립방정식의 해가 맞지 않습니다.",
      );
      // 금액의 차를 거꾸로 세운 등식
      const r1x = -D - m1 * q + m2 * p;
      const [ax, bx] = solve2x(r1x, r2);
      // 열량의 차를 거꾸로 세운 등식
      const r2x = -K - k2 * p + k1 * q;
      const g = gcdOf(k1, m1);
      const [u1, u2] = [k1 / g, m1 / g];
      const bCoef = u1 * m2 - u2 * k2;
      const bRhs = u1 * r1 + u2 * r2;
      need(bRhs / bCoef === b, "소거한 식이 맞지 않습니다.");
      // 곱하는 수가 1인 식은 곱하지 않고 그대로 더한다.
      const addT =
        u1 === 1 && u2 === 1
          ? `두 식을 더하면`
          : u1 === 1
            ? `둘째 식의 양변에 $${u2}$를 곱하여 첫째 식에 더하면`
            : u2 === 1
              ? `첫째 식의 양변에 $${u1}$을 곱하여 둘째 식에 더하면`
              : `첫째 식의 양변에 $${u1}$을, 둘째 식의 양변에 $${u2}$를 곱하여 더하면`;
      const money = (i: number) =>
        i === 0 ? `${m1}a+${m2 * p}` : `${m1 * q}+${m2}b`;
      const kcal = (i: number) =>
        i === 0 ? `${k1}a+${k2 * p}` : `${k1 * q}+${k2}b`;
      const e1 = linT([-m1, m2, 0], "a", "b");
      const e2 = linT([k1, -k2, 0], "a", "b");
      return {
        branch:
          a > q
            ? "사랑반이 첫째 음식을 더 많이 주문함"
            : "믿음반이 첫째 음식을 더 많이 주문함",
        slots: [
          table("반", foods, [
            ["사랑반", ["a", `${p}`]],
            ["믿음반", [`${q}`, "b"]],
          ] as const),
          table(
            "음식",
            ["값(원)", "열량(kcal)"],
            B.map((r, k) => [foods[k], r] as const),
          ),
          D,
          K,
        ],
        answer: `$${v}$`,
        steps: [
          `$AB=\\begin{pmatrix}${money(0)}&${kcal(0)}\\\\${money(1)}&${kcal(1)}\\end{pmatrix}$이고, 제$1$행, 제$2$행은 차례로 사랑반, 믿음반의 것이며 제$1$열은 금액, 제$2$열은 열량의 합이다.`,
          row(
            `믿음반의 금액에서 사랑반의 금액을 빼면 $${D}$이므로 $(${money(1)})-(${money(0)})=${D}$, 곧 $${e1}=${r1}$이다.`,
            `두 반의 금액을 $a$, $b$의 식으로 나타냈으나 금액의 차의 등식을 세우지 못했다.`,
            [
              `사랑반의 금액에 $${D}$을 더한 것이 믿음반의 금액이라고 놓아도 $${e1}=${r1}$이다.`,
              `${r1}`,
            ],
            [
              `차를 거꾸로 하여 사랑반의 금액에서 믿음반의 금액을 뺀 것을 $${D}$으로 놓아 $${e1}=${r1x}$로 세웠다.`,
              `${r1x}`,
            ],
            `${r1}`,
          ),
          row(
            `사랑반의 열량의 합에서 믿음반의 열량의 합을 빼면 $${K}$이므로 $(${kcal(0)})-(${kcal(1)})=${K}$, 곧 $${e2}=${r2}$이다.`,
            `열량의 합의 식을 바르게 세웠으나 계산이 틀렸다.`,
            [
              `믿음반의 열량의 합에 $${K}$을 더한 것이 사랑반의 열량의 합이라고 놓아도 $${e2}=${r2}$이다.`,
              `${r2}`,
            ],
            [
              `차를 거꾸로 하여 믿음반의 열량의 합에서 사랑반의 열량의 합을 뺀 것을 $${K}$으로 놓아 $${e2}=${r2x}$로 세웠다.`,
              `${r2x}`,
            ],
            `${r2}`,
          ),
          row(
            `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이고, 둘 다 자연수이므로 알맞다.`,
            `연립방정식을 세웠으나 $a$, $b$ 가운데 하나만 구했다.`,
            [
              `${addT} $a$가 없어져 $${co(bCoef)}b=${bRhs}$에서 $b=${b}$이고, 이것을 첫째 식에 넣으면 $a=${a}$이다.`,
              `${a};${b}`,
            ],
            [
              `금액의 차를 거꾸로 세운 식을 풀어 $a=${frT(ax)}$, $b=${frT(bx)}$로 구했다.`,
              `${frT(ax)};${frT(bx)}`,
            ],
            `${a};${b}`,
          ),
          `사랑반이 낸 금액은 $${m1}\\times ${a}+${m2 * p}=${P[0][0]}$, 믿음반이 낸 금액은 $${m1 * q}+${m2}\\times ${b}=${P[1][0]}$이다.`,
          `따라서 두 반이 낸 금액의 합은 $${P[0][0]}+${P[1][0]}=${v}$원이다.`,
        ],
      };
    },
    check([t1, t2, d, k]) {
      const P = mMul(tableM(t1), tableM(t2));
      const L1 = minus(minus(P[1][0], P[0][0]), E(d));
      const L2 = minus(minus(P[0][1], P[1][1]), E(k));
      const rhs = (L: Sum) => -num(put(put(L, "a", 0), "b", 0));
      const [a, b] = solve([L1, L2], ["a", "b"]).map((u) => num(rat(u)));
      need(
        [a, b].every((u) => Number.isInteger(u) && u > 0),
        "주문 수가 자연수가 아닙니다.",
      );
      const at = (s: Sum) => num(put(put(s, "a", a), "b", b));
      const v = at(P[0][0]) + at(P[1][0]);
      return res(v, [rhs(L1)], [rhs(L2)], [eq("a", a), eq("b", b)]);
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
      // 기준 1의 흔한 오류대로 얻은 b. 그 b로 a와 세제곱까지 끝까지 계산해 답과 달라야 한다.
      const slipB = pos ? V : r;
      const slipA = U / (p + slipB);
      need(
        Math.abs(
          pow(
            [
              [p, slipA],
              [0, slipB],
            ],
            3,
          )[0][1] - v,
        ) > 1e-9,
        "기준 1의 흔한 오류대로 해도 답이 나옵니다.",
      );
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
            // 양수 하나만 구하는 오류는 b 가 양수인 문항에서 답에 닿으므로 쓰지 않는다.
            pos
              ? [
                  `$b^2=${V}$에서 제곱근을 구하지 않고 $b=${V}$로 놓았다.`,
                  `${slipB}`,
                ]
              : [`$b^2=${V}$에서 양수인 $b=${r}$만 구했다.`, `${slipB}`],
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
        // 오답은 a+b, a-b 의 부호를 고른 값에서 바로 계산한다. 설명과 값이 한 자리에서 나온다.
        wrong: wrongs(
          v,
          [
            ...(
              [
                [-1, 1, `$a+b$의 부호 조건만 거꾸로 적용하여`],
                [1, -1, `$a-b$의 부호 조건만 거꾸로 적용하여`],
                [-1, -1, `두 부호 조건을 모두 거꾸로 적용하여`],
              ] as [number, number, string][]
            ).map(([fs, fd, why]): [number, string] => {
              const S1 = fs * (posSum ? s : -s);
              const D1 = fd * (gt ? d : -d);
              const [x, y] = [(S1 + D1) / 2, (S1 - D1) / 2];
              return [
                E1(x, y),
                `${why} $a+b=${S1}$, $a-b=${D1}$로 놓고 풀어 $a=${x}$, $b=${y}$로 구했다.`,
              ];
            }),
            [
              E1(s, d),
              // 두 양수가 a+b, a-b 의 옳은 값이면 부호를 따지지 않은 것이 아니다.
              posSum && gt
                ? `$a+b$, $a-b$의 값 $${s}$, $${d}$을 $a$, $b$의 값으로 보았다.`
                : `제곱근의 부호를 따지지 않은 값 $${s}$, $${d}$을 $a$, $b$의 값으로 보았다.`,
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
          [1300, 1400, 1100],
          [1500, 1300, 1600],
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
          [1500, 1400, 1500],
          [1800, 1700, 1900],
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
          [1000, 1000, 1100],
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
          [1900, 2100, 1700],
          [1700, 1700, 1700],
          [2300, 2500, 2500],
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
      const opp = form ? "적은" : "많은";
      const at = (k: number) => stores[k];
      const choice = (k: number, u: number) => `가게 ${at(k)}, $${u}$원`;
      const best = (vs: readonly number[]) => vs.indexOf(pick(...vs));
      // 오답의 값은 그 설명대로 계산한 금액에서 나온다(가게와 금액을 한 자리에서 정한다).
      const allFee = raw.map((t) => t + F);
      const kAll = best(allFee);
      const kWorst = pay.indexOf((form ? Math.min : Math.max)(...pay));
      const kCheap = raw.indexOf(Math.min(...raw));
      const list: [string, number, string][] = [
        raw[win] < N
          ? [
              choice(win, raw[win]),
              raw[win],
              `가게 ${at(win)}를 바르게 골랐으나 배송비를 더하지 않았다.`,
            ]
          : [
              choice(win, v + F),
              v + F,
              `가게 ${at(win)}를 바르게 고른 뒤, 붙지 않는 배송비를 더했다.`,
            ],
        [
          choice(rawWin, rawPick),
          rawPick,
          `배송비를 따지지 않고 산 금액만 견주어 가게 ${at(rawWin)}를 골랐다.`,
        ],
        ...[0, 1, 2]
          .filter((k) => raw[k] < N)
          .map((k): [string, number, string] => {
            const dropped = pay.map((u, l) => (l === k ? raw[l] : u));
            const kd = best(dropped);
            return [
              choice(kd, dropped[kd]),
              dropped[kd],
              `가게 ${at(k)}의 배송비를 빠뜨려 내는 금액이 가장 ${word} 가게를 ${at(kd)}로 보았다.`,
            ];
          }),
        [
          choice(kAll, allFee[kAll]),
          allFee[kAll],
          `산 금액이 $${N}$원 이상인 가게에도 배송비를 더하여 가게 ${at(kAll)}를 골랐다.`,
        ],
        [
          choice(kWorst, pay[kWorst]),
          pay[kWorst],
          `내는 금액을 바르게 구했으나 가장 ${opp} 가게 ${at(kWorst)}를 골랐다.`,
        ],
        ...(form
          ? [
              [
                choice(kCheap, raw[kCheap]),
                raw[kCheap],
                `배송비를 빠뜨리고, 산 금액이 가장 적은 가게 ${at(kCheap)}를 골랐다.`,
              ] as [string, number, string],
            ]
          : []),
      ];
      const seen = new Set<string>([choice(win, v)]);
      const once = list.filter(([c]) => !seen.has(c) && seen.add(c));
      // 정답이 보기 가운데 가장 크거나 가장 작으면 풀지 않고 고를 수 있으므로 양쪽에 오답을 둔다.
      const pickFour = () => {
        for (let a = 0; a < once.length; a++)
          for (let b = a + 1; b < once.length; b++)
            for (let c = b + 1; c < once.length; c++)
              for (let d = c + 1; d < once.length; d++) {
                const four = [a, b, c, d].map((i) => once[i]);
                if (four.some((w) => w[1] > v) && four.some((w) => w[1] < v))
                  return four;
              }
        return undefined;
      };
      const four = pickFour();
      need(!!four, "정답의 양쪽에 오는 서로 다른 오답 넷이 없습니다.");
      const wrong = four!.map(([c, , why]) => [c, why] as [string, string]);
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
    title: "제곱의 세 성분과 대소 조건으로 정하는 행렬",
    ability: "reasoning",
    plan: "A^2의 (2, 1), (1, 2) 성분에서 a+c와 b를 구하고, (2, 2) 성분에서 c의 두 값을 얻은 뒤 (1, 1) 성분과 (2, 2) 성분의 대소로 하나를 골라 (1, 1) 성분을 계산한다.",
    why: "주어진 세 성분으로는 c가 두 값으로 남고 (1, 1) 성분이 주어지지 않아, 두 경우의 a를 모두 구해 대소 조건으로 한쪽을 버려야 한다.",
    concepts: [1, 3],
    pre: [SQUARE_ROOT, SYSTEM],
    prompt: `행렬 $A=\\begin{pmatrix}a&b\\\\1&c\\end{pmatrix}$에 대하여 $A^2$의 $(1, 2)$ 성분이 $@$, $(2, 1)$ 성분이 $@$, $(2, 2)$ 성분이 $@$이고, $(1, 1)$ 성분은 $(2, 2)$ 성분보다 @. $A^2$의 $(1, 1)$ 성분을 구하고, 그 과정을 서술하시오. (단, $a$, $b$, $c$는 실수이다.)`,
    args: [
      [-1, 2, 3],
      [-4, 1, 3],
      [2, 3, -3],
      [-5, -3, 4],
      [3, 2, -2],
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
      const big = a * a > c * c;
      need(a * a !== c * c, "(1, 1) 성분과 (2, 2) 성분이 같습니다.");
      // 버릴 c 는 대소 조건을 거꾸로 만족시켜야 한다(조건이 c 를 가른다).
      need(
        aOther * aOther > t * t !== big && aOther * aOther !== t * t,
        "대소 조건이 c를 가르지 않습니다.",
      );
      const slipB = Q / T;
      const word = big ? "크다" : "작다";
      return {
        branch: c > 0 ? "양수 c를 택함" : "음수 c를 택함",
        slots: [Q, R, T, word],
        answer: `$${P}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}a^2+b&ab+bc\\\\a+c&b+c^2\\end{pmatrix}$이므로 $b(a+c)=${Q}$, $a+c=${R}$, $b+c^2=${T}$이다.`,
          row(
            R === 1
              ? `$a+c=${R}$을 $b(a+c)=${Q}$에 넣으면 $b=${b}$이다.`
              : `$a+c=${R}$을 $b(a+c)=${Q}$에 넣으면 $${co(R)}b=${Q}$이므로 $b=${b}$이다.`,
            `성분을 비교한 세 등식을 세웠으나 $b$의 값을 구하지 못했다.`,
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
            `$b+c^2=${T}$에서 $c^2=${T - b}$이므로 $c=${t}$ 또는 $c=-${t}$이다.`,
            `$c^2$의 값을 구했으나 $c$의 값을 하나만 구했다.`,
            [
              `$c^2-${t * t}=0$에서 $(c-${t})(c+${t})=0$이므로 $c=${t}$ 또는 $c=-${t}$이다.`,
              `${t};${-t}`,
            ],
            [`$b$를 옮기지 않고 $c^2=${T}$으로 놓았다.`, `c^2=${T}`],
            `${t};${-t}`,
          ),
          row(
            `$(1, 1)$ 성분 $a^2+b$와 $(2, 2)$ 성분 $b+c^2$의 대소는 $a^2$과 $c^2$의 대소와 같다. $c=${other}$이면 $a=${aOther}$이고 $a^2=${aOther * aOther}$이 $c^2=${t * t}$보다 ${big ? "작아서" : "커서"} 조건에 맞지 않으므로 버리고, $c=${c}$이면 $a=${a}$이고 $a^2=${a * a}$이 $c^2=${t * t}$보다 ${big ? "크므로" : "작으므로"} 맞는다.`,
            `$c$의 두 값에 대하여 $a$를 구했으나 대소 조건으로 하나를 고르지 못했다.`,
            [
              `두 경우의 $(1, 1)$ 성분 $a^2+b$를 직접 구해 $(2, 2)$ 성분 $${T}$과 견주어도 $c=${c}$, $a=${a}$이다.`,
              `${a};${c}`,
            ],
            [
              `대소를 거꾸로 보아 $c=${other}$, $a=${aOther}$를 골랐다.`,
              `${aOther};${other}`,
            ],
            `${a};${c}`,
          ),
          `$A^2$의 $(1, 1)$ 성분은 $a^2+b=${wrap(a)}^2+${wrap(b)}=${P}$이다.`,
          `따라서 $A^2$의 $(1, 1)$ 성분은 $${P}$이다.`,
        ],
      };
    },
    check([q, r, t, word]) {
      const A: SM = [
        [E("a"), E("b")],
        [exact(1), E("c")],
      ];
      const P = mMul(A, A);
      const R = Number(r);
      need(R !== 0, "a+c가 0입니다.");
      const b = Number(q) / R;
      const c2 = Number(t) - b;
      need(c2 > 0, "c가 두 값이 아닙니다.");
      const found: [number, number, number][] = [];
      for (const sg of [1, -1]) {
        const c = sg * Math.sqrt(c2);
        const a = R - c;
        const at = (x: SM[number][number]) =>
          num(put(put(put(x, "a", exact(a)), "b", exact(b)), "c", exact(c)));
        const same =
          Math.abs(at(P[0][1]) - Number(q)) < 1e-9 &&
          Math.abs(at(P[1][0]) - R) < 1e-9 &&
          Math.abs(at(P[1][1]) - Number(t)) < 1e-9;
        const ok = word.includes("크")
          ? at(P[0][0]) > at(P[1][1])
          : at(P[0][0]) < at(P[1][1]);
        if (same && ok) found.push([a, c, at(P[0][0])]);
      }
      need(found.length === 1, "조건에 맞는 행렬이 하나가 아닙니다.");
      const [[a, c, v]] = found;
      return res(
        v,
        [eq("b", exact(b))],
        [Math.sqrt(c2)],
        [eq("a", exact(a)), eq("c", exact(c))],
      );
    },
  }),
  spec({
    key: "unknown-counts-sold",
    format: "서술형",
    difficulty: "심화중",
    title: "이익의 등식과 두 조건으로 정하는 판매 개수",
    ability: "problem_solving",
    plan: "AB의 두 성분의 차로 x, y의 일차방정식 하나를 세워 자연수인 순서쌍을 모두 찾고, 원가의 합의 조건과 개수의 대소 조건으로 하나를 고른다.",
    why: "등식이 하나뿐이어서 자연수인 쌍이 여럿 나오므로, 원가의 합의 조건과 개수의 대소 조건을 차례로 써야 하나로 정해진다.",
    concepts: [1, 4],
    pre: [TABLE, LINEAR],
    idle: {
      slots: [3],
      why: "원가의 합의 기준은 이웃한 두 순서쌍의 원가의 합 사이에 있어 조금 바꾸어도 남는 순서쌍이 그대로이다.",
    },
    prompt: `다음 첫째 표는 어느 가게에서 하루 동안 팔린 세 가지 상품의 개수를, 둘째 표는 상품 한 개의 판매가와 원가를 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 하자. 행렬 $AB$의 $(1, 1)$ 성분에서 $(1, 2)$ 성분을 뺀 값은 $@$이고, $(1, 2)$ 성분은 $@$ @이다. @ @보다 많이 팔렸을 때, @, @의 개수의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        ["연필", "공책", "자"],
        5,
        [
          [800, 500],
          [1500, 1000],
          [1200, 700],
        ],
        14,
        6,
        16200,
        "이상",
      ],
      [
        ["우유", "주스", "빵"],
        10,
        [
          [1000, 600],
          [1500, 1000],
          [2000, 1100],
        ],
        13,
        9,
        27000,
        "이상",
      ],
      [
        ["양말", "모자", "장갑"],
        3,
        [
          [3000, 1800],
          [9000, 6000],
          [8000, 5000],
        ],
        7,
        9,
        82000,
        "이하",
      ],
      [
        ["사과", "배", "감"],
        20,
        [
          [1500, 900],
          [3000, 2000],
          [1000, 600],
        ],
        10,
        7,
        34000,
        "이상",
      ],
      [
        ["볼펜", "형광펜", "필통"],
        2,
        [
          [1200, 700],
          [1800, 1000],
          [5000, 3200],
        ],
        18,
        10,
        29200,
        "이하",
      ],
    ] as [
      goods: string[],
      k: number,
      B: M,
      x0: number,
      y0: number,
      T: number,
      op: string,
    ][],
    make(
      goods: string[],
      k: number,
      B: M,
      x0: number,
      y0: number,
      T: number,
      op: string,
    ) {
      const [a, b, m3] = B.map((r) => r[0] - r[1]);
      const G = a * x0 + b * y0 + m3 * k;
      const r = G - m3 * k;
      const g = gcdOf(a, gcdOf(b, r));
      const [a1, b1, r1] = [a / g, b / g, r / g];
      const sols: [number, number][] = [];
      for (let y = 1; b1 * y < r1; y++)
        if ((r1 - b1 * y) % a1 === 0) sols.push([(r1 - b1 * y) / a1, y]);
      const cost = ([x, y]: readonly number[]) =>
        B[0][1] * x + B[1][1] * y + B[2][1] * k;
      const fits = (p: readonly number[]) =>
        op === "이상" ? cost(p) >= T : cost(p) <= T;
      const more = x0 > y0;
      const ordered = ([x, y]: readonly number[]) => (more ? x > y : x < y);
      const S1 = sols.filter(fits);
      const S2 = sols.filter(ordered);
      const both = S1.filter(ordered);
      need(
        both.length === 1 && both[0][0] === x0 && both[0][1] === y0,
        "두 조건으로 하나가 정해지지 않습니다.",
      );
      // 조건 하나만 쓰면 하나로 정해지지 않아야 두 조건을 모두 써야 한다.
      need(S1.length >= 2 && S2.length >= 2, "조건 하나로 정해집니다.");
      const wrongOrder = S1.filter(([x, y]) => (more ? x < y : x > y));
      need(wrongOrder.length > 0, "대소를 거꾸로 본 쌍이 없습니다.");
      // 흔한 오류: y만 자연수로 보고 x가 자연수인지 확인하지 않음
      const yOnly = Math.ceil(r1 / b1) - 1;
      need(yOnly !== sols.length, "y만 센 수가 순서쌍의 수와 같습니다.");
      const step = cost([x0 - b1, y0 + a1]) - cost([x0, y0]);
      const pairT = (ps: readonly (readonly number[])[]) =>
        ps.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
      const pairV = (ps: readonly (readonly number[])[]) =>
        ps.map(([x, y]) => `${x},${y}`).join(";") || "없음";
      const [X, Y] = goods;
      const e = linT([a, b, 0]);
      const eR = linT([a1, b1, 0]);
      return {
        branch: more ? "첫째 상품이 더 많이 팔림" : "둘째 상품이 더 많이 팔림",
        slots: [
          table("상품", goods, [["개수", ["x", "y", `${k}`]]]),
          table(
            "상품",
            ["판매가", "원가"],
            B.map((row0, l) => [goods[l], row0] as const),
          ),
          G,
          T,
          op,
          `${more ? X : Y}${iga(more ? X : Y)}`,
          more ? Y : X,
          X,
          Y,
        ],
        answer: `$${x0 + y0}$`,
        steps: [
          `$A=\\begin{pmatrix}x&y&${k}\\end{pmatrix}$는 $1\\times 3$ 행렬, $B$는 $3\\times 2$ 행렬이므로 $AB=\\begin{pmatrix}${linT([B[0][0], B[1][0], B[2][0] * k])}&${linT([B[0][1], B[1][1], B[2][1] * k])}\\end{pmatrix}$이고, 두 성분은 차례로 판매가의 합과 원가의 합이다.`,
          row(
            `$(1, 1)$ 성분에서 $(1, 2)$ 성분을 빼면 $${linT([a, b, m3 * k])}=${G}$이므로 $${e}=${r}$, 곧 $${eR}=${r1}$이다.`,
            `두 성분의 차를 $x$, $y$의 식으로 나타냈으나 등식을 정리하지 못했다.`,
            [
              `상품 한 개의 판매가에서 원가를 뺀 값 $${a}$, $${b}$, $${m3}$에 개수를 곱하여 더해도 $${e}=${r}$이다.`,
              `${r}`,
            ],
            [
              `${goods[2]}의 개수 $${k}$를 곱하지 않고 한 개의 값만 빼어 $${e}=${G - m3}$으로 놓았다.`,
              `${G - m3}`,
            ],
            `${r}`,
          ),
          row(
            `$x$, $y$는 자연수이므로 $${eR}=${r1}$을 만족시키는 순서쌍 $(x, y)$는 ${pairT(sols)}의 $${sols.length}$개이다.`,
            `자연수인 순서쌍을 찾았으나 일부를 빠뜨렸다.`,
            [
              `$x=\\frac{${r1}-${co(b1)}y}{${a1}}$가 자연수가 되는 $y$를 $1$부터 차례로 넣어 찾아도 $${sols.length}$개이다.`,
              `${sols.length}`,
            ],
            [
              `$y$만 자연수인지 보고 $x$가 자연수인지 확인하지 않아 $${yOnly}$개로 셌다.`,
              `${yOnly}`,
            ],
            `${sols.length}`,
          ),
          row(
            `원가의 합은 차례로 ${sols.map((p) => `$${cost(p)}$`).join(", ")}이므로 $${T}$ ${op}인 것은 ${pairT(S1)}이다.`,
            `순서쌍마다 원가의 합을 구했으나 조건에 맞는 것을 고르지 못했다.`,
            [
              `$x$가 $${b1}$ 줄고 $y$가 $${a1}$ 늘 때마다 원가의 합이 $${Math.abs(step)}$씩 ${step > 0 ? "커지므로" : "작아지므로"} 한 쌍의 원가의 합에서 차례로 견주어도 ${pairT(S1)}이다.`,
              pairV(S1),
            ],
            [
              `부등호의 방향을 거꾸로 보아 원가의 합이 $${T}$ ${op === "이상" ? "이하" : "이상"}인 쌍을 골랐다.`,
              pairV(sols.filter((p) => !fits(p))),
            ],
            pairV(S1),
          ),
          row(
            `이 가운데 ${more ? X : Y}${iga(more ? X : Y)} ${more ? Y : X}보다 많이 팔린 것은 $x=${x0}$, $y=${y0}$뿐이다.`,
            `원가의 조건에 맞는 쌍을 구했으나 개수의 대소 조건으로 하나를 고르지 못했다.`,
            [
              `개수의 대소 조건을 먼저 써서 ${pairT(S2)}을 남긴 뒤 원가의 조건을 써도 $x=${x0}$, $y=${y0}$이다.`,
              `${x0},${y0}`,
            ],
            [
              `개수의 대소를 거꾸로 보아 ${pairT(wrongOrder)}을 골랐다.`,
              pairV(wrongOrder),
            ],
            `${x0},${y0}`,
          ),
          `따라서 ${X}, ${Y}의 개수의 합은 $${x0}+${y0}=${x0 + y0}$이다.`,
        ],
      };
    },
    check([t1, t2, G, T, op, more, less]) {
      const names = readTable(t1).columns;
      const AB = mMul(tableM(t1), tableM(t2));
      const L = minus(minus(AB[0][0], AB[0][1]), E(G));
      const [ca, cb] = ["x", "y"].map((l) => num(coef(L, l, 1)));
      const c0 = num(put(put(L, "x", 0), "y", 0));
      need(ca > 0 && cb > 0, "개수의 계수가 양수가 아닙니다.");
      const sols: [number, number][] = [];
      for (let y = 1; cb * y < -c0; y++) {
        const x = (-c0 - cb * y) / ca;
        if (Number.isInteger(x) && x > 0) sols.push([x, y]);
      }
      const cost = ([x, y]: [number, number]) =>
        num(put(put(AB[0][1], "x", x), "y", y));
      const up = op.trim() === "이상";
      const fit = sols.filter((p) =>
        up ? cost(p) >= Number(T) : cost(p) <= Number(T),
      );
      const big = names.findIndex((w) => more.startsWith(w));
      const small = names.indexOf(less.trim());
      need(
        [0, 1].includes(big) && [0, 1].includes(small) && big !== small,
        "대소 조건의 상품을 읽을 수 없습니다.",
      );
      const pick = fit.filter((p) => p[big] > p[small]);
      need(pick.length === 1, "조건에 맞는 순서쌍이 하나가 아닙니다.");
      const [[x, y]] = pick;
      const r = -c0;
      return res(x + y, [r], [sols.length], sols.map(cost), [
        eq("x", x),
        eq("y", y),
      ]);
    },
  }),
];
