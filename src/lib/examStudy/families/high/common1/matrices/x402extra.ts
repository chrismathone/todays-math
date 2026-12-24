/**
 * HC10402 행렬의 덧셈, 뺄셈, 실수배 — 확장 판의 새 구조. 공개한 유형에 없는 짜임만 둔다.
 */
import { E, eq, int, need, put, rat, res, solve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { span } from "../grid";
import { entryEqs, readM } from "./check";
import { linT, mat, type M } from "./kit";
import { combine } from "./m02a";
import { MATRIX, SYSTEM } from "./names";
import { digits, nz, signPair, steady } from "./xkit";

/** −k~k의 정수 넷으로 만든 2×2 행렬 */
const m2 = (salt: string, t: number, k: number): M => {
  const d = digits(salt, t, 4, 2 * k + 1).map((v) => v - k);
  return [d.slice(0, 2), d.slice(2, 4)];
};

const threeScalars = spec({
  key: "three-scalars-combination",
  format: "단답형",
  difficulty: "심화하",
  title: "세 행렬의 실수배의 합이 주어진 행렬일 때의 세 수",
  ability: "problem_solving",
  plan: "xA+yB+zC를 성분마다 정리해 네 등식을 세우고, 세 등식을 연립해 x, y, z를 구한 뒤 남은 등식에 맞는지 본다.",
  why: "모르는 수가 셋이고 등식이 넷이라, 세 등식으로 구한 값이 남은 등식도 만족시키는지 따져야 한다.",
  concepts: [1, 3],
  pre: [MATRIX, SYSTEM],
  prompt: `네 행렬 $A=@$, $B=@$, $C=@$, $D=@$에 대하여 $xA+yB+zC=D$를 만족시키는 실수 $x$, $y$, $z$에 대하여 $x+y+z$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "2×2 행렬 A, B, C의 성분은 −2~2, x, y, z는 ±1~4",
    when: "성분의 네 등식 가운데 세 등식으로 x, y, z가 하나로 정해지고, 어느 성분이든 세 문자 가운데 하나는 있다.",
    branch: "문자가 하나뿐인 등식이 있음 / 없음",
    load: "세 문자의 연립일차방정식 하나",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("three-scalars-combination:xyz", t, 3, 8).map((v) => nz(v, 4));
        return [
          m2("three-scalars-combination:A", t, 2),
          m2("three-scalars-combination:B", t, 2),
          m2("three-scalars-combination:C", t, 2),
          d[0],
          d[1],
          d[2],
        ] as [M, M, M, number, number, number];
      }),
    // A, B, C와 x, y, z의 이름을 함께 바꾼 것, 부호를 함께 바꾼 것은 같은 문항이다.
    twin: (A: M, B: M, C: M, x: number, y: number, z: number) =>
      [x, y, z]
        .map(Math.abs)
        .sort((u, w) => u - w)
        .join(","),
    // 열쇠가 |x|, |y|, |z|의 모임이라 조건이 넉넉하지 않다(3,000개에서 넷).
    count: 4,
  },
  make(A: M, B: M, C: M, x: number, y: number, z: number) {
    const D = combine([
      [x, A],
      [y, B],
      [z, C],
    ]);
    const cells = [0, 1, 2, 3].map((k) => {
      const [i, j] = [Math.floor(k / 2), k % 2];
      return [A[i][j], B[i][j], C[i][j], D[i][j]] as const;
    });
    need(
      cells.every(([a, b, c]) => a || b || c),
      "세 문자가 다 없는 성분이 있습니다.",
    );
    const line = ([a, b, c]: readonly number[]) => {
      const s = linT([a, b, 0], "x", "y");
      const z3 = linT([c, 0], "z");
      return a || b ? (c ? `${s}${c > 0 ? "+" : ""}${z3}` : s) : z3;
    };
    const eqs = cells.map((c) => `${line(c)}=${c[3]}`);
    // 세 등식으로 x, y, z가 정해지는 묶음을 찾는다(앞의 것부터).
    const det3 = (r: (readonly number[])[]) =>
      r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) -
      r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) +
      r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]);
    const pick = [
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
    ].find((g) => det3(g.map((k) => cells[k])) !== 0);
    need(!!pick, "x, y, z가 하나로 정해지지 않습니다.");
    // 남은 등식은 해가 있는지(네 등식이 함께 맞는지)를 본다 — D의 그 성분을 바꾸면 해가 없어진다.
    const rest = [0, 1, 2, 3].find((k) => !pick!.includes(k))!;
    const single = cells.some(([a, b, c]) => [a, b, c].filter((v) => v !== 0).length === 1);
    const v = x + y + z;
    return {
      branch: single ? "문자가 하나뿐인 등식이 있음" : "문자가 하나뿐인 등식이 없음",
      slots: [mat(A), mat(B), mat(C), mat(D)],
      answer: `$${v}$`,
      steps: [
        `$xA+yB+zC=${mat([
          [line(cells[0]), line(cells[1])],
          [line(cells[2]), line(cells[3])],
        ])}$이다.`,
        `이 행렬이 $D$와 같으므로 같은 자리의 성분을 비교하면 $${eqs.join("$, $")}$이다.`,
        `$${pick!.map((k) => eqs[k]).join("$, $")}$을 연립하여 풀면 $x=${x}$, $y=${y}$, $z=${z}$이다.`,
        `이 값을 남은 등식 $${eqs[rest]}$의 좌변에 넣으면 $${cells[rest][3]}$이 되어 이 등식도 만족시킨다.`,
        `따라서 $x+y+z=${x}${y < 0 ? "" : "+"}${y}${z < 0 ? "" : "+"}${z}=${v}$이다.`,
      ],
    };
  },
  check([a, b, c, d]) {
    const list = entryEqs("xA+yB+zC=D", {
      A: readM(a),
      B: readM(b),
      C: readM(c),
      D: readM(d),
    }).flat();
    const [x, y, z] = solve(list, ["x", "y", "z"]).map(rat);
    const v = int(put(put(put(E("x+y+z"), "x", x), "y", y), "z", z));
    return res(v, [eq("x", x), eq("y", y), eq("z", z)]);
  },
});

/** 발문의 수 하나를 바꾸어도 답이 그대로인 조건은 고르지 않는다(`steady`를 제 `test`에 잇는다). */
const firm = (s: HighSpec): HighSpec => {
  const moved = steady(s);
  const lone = s.format === "객관식" ? signPair(s) : (): string | false => false;
  const test = s.more!.test;
  return {
    ...s,
    more: { ...s.more!, test: (...a: never[]) => test?.(...a) || lone(...a) || moved(...a) },
  };
};

export const x402Extra: readonly HighSpec[] = [threeScalars].map(firm);
