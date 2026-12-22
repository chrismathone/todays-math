import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, range, response } from "../../lessons/shared";
import { exactSqrt } from "../../../advanced/remainingExact";
import {
  isZero,
  matAdd,
  matMul,
  Q,
  q,
  readMatrix,
  toFrac,
  whole,
  type Cells,
} from "../exact";
import {
  add,
  frac,
  integers,
  lead,
  matrix,
  matrixOf,
  mul,
  num,
  plusTerm,
  poly,
  term,
  type Frac,
  type Matrix,
} from "../tex";

/** 단위행렬의 실수배는 E로 쓴다. */
const scalar = (v: Frac) => (v.n === 0 ? "O" : `${lead(v)}E`);
const listed = (names: readonly string[]) => `$${names.join("$, $")}$`;
const shift = (m: number, n: number) =>
  `A^2${m === 0 ? "" : `${m > 0 ? "-" : "+"}${Math.abs(m) === 1 ? "" : Math.abs(m)}A`}${n > 0 ? "+" : "-"}${Math.abs(n) === 1 ? "" : Math.abs(n)}E`;

/** t는 0이 아닌 해의 크기이고 없으면 null */
function make(p: number, r: number, m: number, n: number, t: Frac | null) {
  const pr = p * r;
  const half = frac(m, 2);
  const need = add(mul(half, half), frac(-n));
  const disc = m * m - 4 * n;
  requireCondition(p !== 0 && n !== 0 && disc !== 0);
  requireCondition(
    t ? num(mul(frac(pr), mul(t, t))) === num(need) : pr * need.n <= 0,
  );
  const root = Math.round(Math.sqrt(Math.abs(disc)));
  const scalars =
    disc > 0 ? [frac(m - root, 2), frac(m + root, 2)].map(scalar) : [];
  requireCondition(disc < 0 || root * root === disc);
  const others = t
    ? [t, mul(t, frac(-1))].map((s) =>
        matrixOf([half, mul(s, frac(p)), mul(s, frac(r)), half]),
      )
    : [];
  const all = [...scalars, ...others];
  requireCondition(all.length > 0);
  const answer = `행렬 $A$는 ${listed(all)}의 $${all.length}$개이다.`;
  const P = matrixOf([frac(0), frac(p), frac(r), frac(0)]);
  const characteristic = poly(integers(1, -m, n));
  const form = matrix(["x", term(p, "t"), term(r, "t"), "x"]);
  const top = `${characteristic}${plusTerm(pr, "t^2")}`;
  const cross = m === 0 ? "2x" : `(2x${m > 0 ? "-" : "+"}${Math.abs(m)})`;
  return {
    parameters: { upper: p, lower: r, trace: m, constant: n },
    branch:
      disc < 0
        ? "단위행렬의 실수배가 없음"
        : t
          ? "두 종류의 행렬이 모두 있음"
          : "단위행렬의 실수배만 있음",
    content: `성분이 실수인 이차정사각행렬 $A$와 행렬 $P=${P}$에 대하여 $AP=PA$이고 $${shift(m, n)}=O$이다. 이를 만족하는 행렬 $A$를 모두 구하고, 빠진 행렬이 없는 이유를 설명하시오. (단, $E$는 단위행렬, $O$는 영행렬이다.)`,
    ...response(
      answer,
      mark(
        `$A=${matrix(["x", "y", "z", "w"])}$라 하면 $AP=${matrix([term(r, "y"), term(p, "x"), term(r, "w"), term(p, "z")])}$, $PA=${matrix([term(p, "z"), term(p, "w"), term(r, "x"), term(r, "y")])}$이다. 오른쪽 위 성분에서 $w=x$이고, $y=${term(p, "t")}$라 하면 왼쪽 위 성분에서 $z=${term(r, "t")}$이다. 따라서 $A=${form}$이고 이 꼴의 행렬은 모두 $AP=PA$를 만족한다.`,
        `$AP$와 $PA$의 성분을 비교하여 $w=x$를 구하였다.`,
        `$A=xE+tP$로 놓을 수 있음을 성분 비교로 보여도 된다.`,
        `$P$와 곱의 순서를 바꿀 수 있는 행렬은 단위행렬의 실수배뿐이라고 하였다.`,
      ),
      mark(
        `$${shift(m, n)}$의 왼쪽 위 성분은 $${top}$이고 오른쪽 위 성분은 $${p === 1 ? "" : p === -1 ? "-" : p}${cross}t$이다. 두 성분이 모두 $0$이어야 하므로 $${top}=0$이고 $${cross}t=0$이다. 두 식이 성립하면 나머지 두 성분도 $0$이다. 따라서 $t=0$인 경우와 $t\\ne 0$인 경우로 나눈다.`,
        `행렬의 등식에서 $x$와 $t$에 대한 한 식을 바르게 얻었다.`,
        `$P^2=${scalar(frac(pr))}$임을 이용하여 $A^2$을 $E$와 $P$로 나타내어도 된다.`,
        `행렬의 등식을 인수분해하고 한 인수가 반드시 영행렬이라고 하였다.`,
      ),
      mark(
        disc > 0
          ? `$t=0$이면 $A=xE$이고 $${characteristic}=0$에서 $x=${num(frac(m - root, 2))}$ 또는 $x=${num(frac(m + root, 2))}$이다. 이 경우의 행렬은 ${listed(scalars)}이다.`
          : `$t=0$이면 $${characteristic}=0$이어야 한다. 이 이차방정식의 판별식은 $${m * m}-4\\times ${n}=${disc}<0$이므로 실수 $x$가 없다. 이 경우의 행렬은 없다.`,
        `$t=0$일 때 $x$에 대한 이차방정식을 세웠다.`,
        `이차방정식의 좌변을 완전제곱식으로 고쳐 실수인 해를 판단해도 된다.`,
        disc > 0
          ? `$x$의 값만 구하고 행렬 $xE$로 나타내지 않았다.`
          : `실수인 성분이라는 조건을 확인하지 않고 허수를 성분으로 썼다.`,
      ),
      mark(
        t
          ? `$t\\ne 0$이면 $x=${num(half)}$이고 이를 $${top}=0$에 대입하면 $${lead(frac(pr))}t^2=${num(need)}$이다. 따라서 $t=${num(t)}$ 또는 $t=${num(mul(t, frac(-1)))}$이고 행렬은 ${listed(others)}이다.`
          : `$t\\ne 0$이면 $x=${num(half)}$이고 이를 $${top}=0$에 대입하면 ${pr === 0 ? `좌변이 $${num(mul(need, frac(-1)))}$이 되어 모순이므로` : `$${lead(frac(pr))}t^2=${num(need)}$이다. 실수 $t$에 대하여 좌변은 음수이고 우변은 양수이므로`} 이 경우의 행렬은 없다.`,
        `$t\\ne 0$일 때 $x=${num(half)}$임을 구하였다.`,
        `$${top}=0$에 $x=${num(half)}$를 넣기 전에 완전제곱식으로 고쳐도 된다.`,
        `$t\\ne 0$인 경우를 조사하지 않았다.`,
      ),
      `$t=0$인 경우와 $t\\ne 0$인 경우는 모든 실수 $t$를 나눈 것이고 구한 행렬은 두 조건을 모두 만족한다. 따라서 ${answer}`,
    ),
  };
}

export const commutingQuadratic = written({
  id: "reasoning-h1-matrix-commuting-quadratic",
  grade: "공통수학1",
  section: "행렬의 곱셈의 성질",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-03-01-c5", "h1-02-08-c1", "h1-04-02-c2", "h1-04-03-c1"],
  title: "곱의 순서를 바꿀 수 있는 행렬의 이차식과 모든 해",
  insight:
    "행렬의 이차식은 수의 이차방정식처럼 인수만 보고 풀 수 없다. 교환 조건으로 행렬의 꼴을 줄이고, 성분에서 두 경우를 나누어 단위행렬의 실수배가 아닌 해까지 찾아야 한다.",
  cases: [
    make(1, 4, 6, 5, frac(1)),
    make(2, 2, 2, -3, frac(1)),
    make(4, 1, 4, 3, frac(1, 2)),
    make(1, 9, 2, -8, frac(1)),
    make(1, -1, 7, 10, null),
    make(3, 0, 3, -4, null),
    make(2, -1, -1, -6, null),
    make(1, -1, 2, 5, frac(2)),
    make(2, -2, 4, 13, frac(3, 2)),
    make(1, -4, 2, 5, frac(1)),
  ],
  inspect(content) {
    const [printed, sign, trace, signN, constant] = read(
      content,
      /^성분이 실수인 이차정사각행렬 \$A\$와 행렬 \$P=(\\begin\{pmatrix\}[^$]+\\end\{pmatrix\})\$에 대하여 \$AP=PA\$이고 \$A\^2([+-])(\d*)A([+-])(\d*)E=O\$이다\. 이를 만족하는 행렬 \$A\$를 모두 구하고, 빠진 행렬이 없는 이유를 설명하시오\. \(단, \$E\$는 단위행렬, \$O\$는 영행렬이다\.\)$/,
    );
    const cells = readMatrix(printed).map((s) => {
      requireCondition(/^(?:0|-?[1-9]\d?)$/.test(s));
      return q(Number(s));
    });
    const P = cells as unknown as Cells;
    requireCondition(isZero(P[0]) && isZero(P[3]) && !isZero(P[1]));
    const m = q(Number(trace || 1) * (sign === "-" ? 1 : -1));
    const n = q(Number(constant || 1) * (signN === "+" ? 1 : -1));
    const E: Cells = [q(1), q(0), q(0), q(1)];
    const holds = (A: Cells) =>
      matAdd(matMul(A, P), matMul(P, A), -1).every(isZero) &&
      matAdd(
        matAdd(matMul(A, A), A.map((c) => c.mul(m)) as unknown as Cells, -1),
        E.map((c) => c.mul(n)) as unknown as Cells,
      ).every(isZero);
    // A의 네 성분을 직접 쓰면 (a+d-m)b=0, (a+d-m)c=0, (a-d)(a+d-m)=0이다.
    // 단위행렬의 실수배가 아닌 해는 a+d=m, ad-bc=n을 만족하고, 교환 조건에서
    // a=d, c=b·P21/P12이므로 b²=(m²/4-n)·P12/P21만 남는다.
    const half = m.div(q(2));
    const quarter = half.sq().sub(n);
    const scalars: Q[] = [];
    if (quarter.cmp(q(0)) > 0) {
      const s = exactSqrt(quarter);
      scalars.push(half.sub(s), half.add(s));
    }
    requireCondition(!isZero(quarter));
    const others: Cells[] = [];
    if (!isZero(P[2])) {
      const square = quarter.mul(P[1]).div(P[2]);
      if (square.cmp(q(0)) > 0) {
        const s = exactSqrt(square);
        // 인쇄 차례는 P의 양수배가 먼저이다.
        const first = s.mul(q(P[1].cmp(q(0))));
        for (const b of [first, first.neg()])
          others.push([half, b, b.mul(P[2]).div(P[1]), half]);
      }
    }
    const found: Cells[] = [
      ...scalars.map((s) => E.map((c) => c.mul(s)) as unknown as Cells),
      ...others,
    ];
    requireCondition(found.length > 0 && found.every(holds));
    // 가까운 반정수 격자에서 빠진 해가 없는지도 따로 조사한다.
    const known = new Set(found.map((A) => A.join()));
    for (const a of range(-8, 14))
      for (const b of range(-12, 12)) {
        const upper = new Q(b, 2);
        const A: Cells = [
          new Q(a, 2),
          upper,
          upper.mul(P[2]).div(P[1]),
          new Q(a, 2),
        ];
        requireCondition(holds(A) === known.has(A.join()));
      }
    const scalarNames = scalars.map((s) => scalar(toFrac(s)));
    const otherNames = others.map((A) =>
      matrixOf(A.map(toFrac) as unknown as Matrix),
    );
    const names = [...scalarNames, ...otherNames];
    const answer = `행렬 $A$는 ${listed(names)}의 $${names.length}$개이다.`;
    // 답이 같아도 P가 다르면 줄인 꼴과 성분의 식이 달라진다.
    const [upper, lower] = [whole(P[1]), whole(P[2])];
    const shape = matrix(["x", term(upper, "t"), term(lower, "t"), "x"]);
    const reduced = `${poly([frac(1), toFrac(m.neg()), toFrac(n)])}${plusTerm(upper * lower, "t^2")}`;
    return proof(
      answer,
      ["$w=x$", `$A=${shape}$`],
      `$${reduced}=0$`,
      scalarNames.length ? listed(scalarNames) : "이 경우의 행렬은 없다.",
      otherNames.length ? listed(otherNames) : "이 경우의 행렬은 없다.",
    );
  },
});
