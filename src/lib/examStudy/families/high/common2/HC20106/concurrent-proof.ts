/**
 * 6-17 세 직선이 한 점에서 만날 조건 — 과정 (응용 · 서술형 · 그림 없음). 설계 §2.
 *
 * 묶음 «세 직선이 한 점에서». 6-16 에 더해지는 판단: 문자 a 가 두 직선에 들어 있어, 문자가 없는 직선 하나만으로는 교점이
 * 정해지지 않는다. a 가 든 두 식을 적당히 배하여 빼서 a 를 없앤 직선을 얻고, 그것과 문자가 없는 직선을 연립해 세 직선이
 * 만나는 점을 구한 뒤 a 를 정한다.
 * 갈래: a 가 x 의 계수에 듦(빼면 y 만 남는다) / a 가 상수항에 듦.
 * 막을 오해(`drop`): 빼는 식의 상수항의 부호를 바꾸지 않음 — 그 값이 모든 문항에서 정답과 다르다(`test`).
 * 흔한 실수: 구한 점의 x, y 를 맞바꾸어 넣음 — 정답과 같으면 거른다.
 * 구한 값에서 세 직선은 서로 다르고 어느 두 직선도 기울기가 같지 않다(총괄의 답 3). 이 짜임에서는 a 에 대한 방정식이 늘
 * 일차라 버리는 값이 없다(a 가 든 열이 하나라 세 직선의 계수로 만든 행렬식이 a 의 일차식).
 * 검산(`check`)은 빼지 않는다: 세 직선의 계수의 행렬식을 a=0, a=1 에서 재어 그 일차식의 근으로 a 를 구하고, 첫째 · 둘째 직선의
 * 교점이 셋째 직선 위에 있는지 본다.
 * 같은 수: 세 직선의 법선 방향과 a 의 자리 — 대칭 · 평행이동 · 배수를 지운다.
 */
import { eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import {
  NORMALS,
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  lineText,
  meet,
  pick,
  poly,
  scrub,
  span,
  type Line,
} from "./kit";
import {
  lineOf,
  q as qn,
  qat,
  qlineSum,
  qmeet,
  qtex,
  splitK,
  type QLine,
} from "./read";

const KEY = "concurrent-proof";
/**
 * place 0: a 가 x 의 계수(둘째 m2·ax+q2·y+c2, 셋째 m3·ax+q3·y+c3) · place 1: a 가 상수항(둘째 p2x+q2y+m2·a+c2, 셋째 …).
 * 세 직선이 만나는 점 (f0, f1) · 정답 a · 첫째 직선의 법선 차례 · 둘째 · 셋째의 a 가 없는 쪽(법선 차례 또는 y 의 계수) · a 의 계수
 */
type Args = [
  place: number,
  f0: number,
  f1: number,
  ans: number,
  n1: number,
  n2: number,
  n3: number,
  m2: number,
  m3: number,
];
const BRANCH = ["a 가 x 의 계수", "a 가 상수항"] as const;
const QS = [-3, -2, -1, 1, 2, 3];
const PAIRS: readonly Pt[] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];

function parts(...[place, f0, f1, ans, n1, n2, n3, m2, m3]: Args) {
  const F: Pt = [f0, f1];
  const N1 = NORMALS[n1]!;
  const L1: Line = [N1[0], N1[1], -(N1[0] * f0 + N1[1] * f1)];
  // a 가 없는 쪽(free)과 a 의 몫(unit) — 둘째 = free2 + a·unit2
  const side = (n: number, m: number) => {
    if (place === 0) {
      const qy = QS[n]!;
      const free: Line = [0, qy, -(m * ans * f0 + qy * f1)];
      const unit: Line = [m, 0, 0];
      return { free, unit };
    }
    const N = NORMALS[n]!;
    const free: Line = [N[0], N[1], -(N[0] * f0 + N[1] * f1) - m * ans];
    const unit: Line = [0, 0, m];
    return { free, unit };
  };
  const two = side(n2, m2);
  const three = side(n3, m3);
  const withA = (s: { free: Line; unit: Line }, a: number): Line => [
    s.free[0] + a * s.unit[0],
    s.free[1] + a * s.unit[1],
    s.free[2] + a * s.unit[2],
  ];
  const L2 = withA(two, ans);
  const L3 = withA(three, ans);
  // 둘째 식의 m3 배에서 셋째 식의 m2 배를 빼면 a 가 없어진다
  const Lc: Line = [0, 1, 2].map(
    (i) => m3 * two.free[i]! - m2 * three.free[i]!,
  ) as unknown as Line;
  // 막을 오해: 셋째 식의 상수항을 빼지 않고 더함
  const slipLine: Line = [Lc[0], Lc[1], m3 * two.free[2] + m2 * three.free[2]];
  /** 둘째 직선에 점 X 를 넣어 a 를 푼다 */
  const solveA = (X: Pt | null) => {
    if (!X) return NaN;
    const coef = two.unit[0] * X[0] + two.unit[1] * X[1] + two.unit[2];
    const rest = two.free[0] * X[0] + two.free[1] * X[1] + two.free[2];
    return close(coef, 0) ? NaN : -rest / coef;
  };
  const slip = solveA(meet(L1, slipLine));
  const swap = solveA([f1, f0]);
  return { F, L1, L2, L3, two, three, Lc, slipLine, slip, swap, solveA };
}

const text2 = (place: number, s: { free: Line; unit: Line }) =>
  place === 0
    ? poly([
        [s.unit[0], "ax"],
        [s.free[1], "y"],
        [s.free[2], ""],
      ])
    : poly([
        [s.free[0], "x"],
        [s.free[1], "y"],
        [s.unit[2], "a"],
        [s.free[2], ""],
      ]);

const parallel = (l: Line, m: Line) => close(l[0] * m[1] - m[0] * l[1], 0);

function bad(...a: Args): string | false {
  const [, f0, f1, ans] = a;
  // 만나는 점이 축 위면 한 좌표의 계수를 바꾸어도 그 점이 그대로라 변조가 통과한다
  if (!f0 || !f1) return "만나는 점이 축 위에 있다";
  const { L1, L2, L3, two, three, Lc, slipLine, slip, swap } = parts(...a);
  const lines = [L1, L2, L3];
  if (lines.some((l) => l.some((c) => Math.abs(c) > 9))) return "계수가 크다";
  if ([two, three].some((s) => s.free.some((c) => Math.abs(c) > 9)))
    return "계수가 크다";
  if (lines.some((l, i) => lines.some((m, j) => j > i && parallel(l, m))))
    return "기울기가 같은 두 직선이 있다";
  if (close(Lc[0], 0) && close(Lc[1], 0)) return "a 를 없앤 식이 직선이 아니다";
  if (parallel(L1, Lc)) return "a 를 없앤 직선이 첫째 직선과 만나지 않는다";
  if (close(two.free[2], 0) && close(three.free[2], 0)) return "상수항이 없다";
  if (close(slipLine[2], Lc[2])) return "막을 오해대로 해도 같은 식이다";
  return (
    (!Number.isFinite(slip) && "막을 오해대로 하면 a 가 정해지지 않는다") ||
    (close(slip, ans) && "막을 오해대로 해도 정답이다") ||
    (Number.isFinite(slip) && denOf(slip) > 6 && "막을 오해의 값이 복잡하다") ||
    (Number.isFinite(swap) &&
      close(swap, ans) &&
      "x, y 를 맞바꾸어 넣어도 정답이다") ||
    (f0 !== 0 &&
      close(parts(...a).solveA([-f0, f1]), ans) &&
      "x좌표의 부호를 잘못 구해도 정답이다") ||
    false
  );
}

function* candidates(): Generator<Args> {
  for (const place of [0, 1])
    for (const f0 of span(-3, 3))
      for (const f1 of span(-3, 3))
        for (const ans of [-4, -3, -2, -1, 1, 2, 3, 4])
          for (let n1 = 0; n1 < NORMALS.length; n1++)
            for (const [m2, m3] of PAIRS) {
              const top = place === 0 ? QS.length : NORMALS.length;
              for (let n2 = 0; n2 < top; n2++)
                for (let n3 = 0; n3 < top; n3++)
                  if (n2 !== n3)
                    yield [place, f0, f1, ans, n1, n2, n3, m2!, m3!];
            }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [0, 1].flatMap((s) =>
    pick(
      ok.filter((a) => a[0] === s),
      `${KEY}:${BRANCH[s]}`,
      1500,
    ),
  ));
};

export const concurrentProof = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "세 직선이 한 점에서 만날 조건 — 과정",
  ability: "reasoning",
  plan: "문자 a가 든 두 직선의 식을 배하여 빼서 a를 없앤 직선을 얻고, 문자가 없는 직선과 연립해 세 직선이 만나는 점을 구한 뒤, 그 점을 a가 든 직선에 넣어 a를 정한다.",
  why: "세 직선이 한 점에서 만나면 그 점이 두 식을 빼서 얻은 직선 위에도 있다는 판단이, 두 직선의 교점을 셋째 직선에 넣는 판단에 더해진다.",
  concepts: [1],
  pre: [],
  bundle: "세 직선이 한 점에서",
  prompt: `세 직선 $@=0$, $@=0$, $@=0$이 한 점에서 만날 때, 상수 $a$의 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "만나는 점은 좌표가 0 이 아닌 -3 ~ 3 의 정수. 정답 a 는 0 이 아닌 -4 ~ 4. 기울어진 직선의 법선은 두 계수의 절댓값 3 이하. a 의 계수 m2 · m3 는 1 ~ 3 의 서로소 쌍",
    when: "구한 a 에서 세 직선이 서로 다르고 어느 두 직선도 기울기가 같지 않다. a 를 없앤 직선이 첫째 직선과 한 점에서 만난다. 빼는 식의 상수항의 부호를 바꾸지 않은 풀이와 x, y 를 맞바꾸어 넣은 풀이는 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "계수 절댓값 9 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (_p, f0, f1) => [`F:${f0},${f1}`],
    same: (...a) => {
      const { L1, L2, L3 } = parts(...a);
      return [`cp:${a[0]}:${dirKey([L1, L2, L3])}`];
    },
    count: 8,
    drop: (...a) => `$${ft(parts(...a).slip)}$`,
    audit(...a) {
      // 다른 길: 첫째 · 둘째 직선의 교점이 셋째 직선 위에 있다
      const { F, L1, L2, L3 } = parts(...a);
      const X = meet(L1, L2);
      if (!X || !close(X[0], F[0]) || !close(X[1], F[1]))
        return "첫째 · 둘째 직선의 교점이 그 점이 아니다";
      if (!close(L3[0] * X[0] + L3[1] * X[1] + L3[2], 0))
        return "셋째 직선이 그 점을 지나지 않는다";
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [place, f0, f1, ans, , , , m2, m3] = a;
    const { F, L1, L2, L3, two, three, Lc, slipLine, slip, swap, solveA } =
      parts(...a);
    const sign = solveA([-f0, f1]);
    const [t1, t2, t3] = [lineText(L1), text2(place, two), text2(place, three)];
    const times = (k: number, name: string) =>
      k === 1 ? name : `${name}의 $${k}$배`;
    const tc = lineText(Lc);
    const C1: Marked = [
      `${times(m3, "둘째 식")}에서 ${times(m2, "셋째 식")}${m2 === 1 ? "을" : "를"} 빼면 $a$가 없어져 $${tc}=0$이다.`,
      "$a$를 없앴으나 한 항의 계수나 부호를 틀렸다.",
      "첫째 직선과 둘째 직선의 교점을 $a$의 식으로 나타낸 뒤 셋째 직선의 식에 넣어도 된다. 교점을 $a$의 식으로 바르게 나타냈으면 이 기준은 만점이다.",
      `셋째 식의 상수항의 부호를 바꾸지 않고 빼서 $${lineText(slipLine)}=0$으로 놓으면 $a=${ft(slip)}$을 얻는다. 이 답안은 이 기준에서 부분 점수를 받고, 그 식으로 다음 기준을 바르게 풀었으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
      undefined,
      { evidence: `$${tc}=0$` },
    ];
    const solved = eliminate(L1, Lc, ["첫째 직선의 식", "이 식"]);
    const C2: Marked = [
      solved,
      "두 식을 연립했으나 계산이나 부호를 틀려 좌표를 잘못 구했다. 앞의 식에서 바르게 이어 구했으면 만점이다.",
      "교점을 $a$의 식으로 나타낸 풀이에서는 셋째 직선의 식에 넣어 $a$의 일차방정식을 바르게 세웠으면 이 기준은 만점이다.",
      Number.isFinite(sign)
        ? `연립하면서 $x$좌표의 부호를 잘못 구해 점 $(${ft(-f0)}, ${ft(f1)})$을 얻으면 $a=${ft(sign)}$이 된다. 이 답안은 이 기준에서 부분 점수를 받고, 그 점으로 다음 기준을 바르게 풀었으면 다음 기준은 만점, 답의 기준은 $0$점이다.`
        : `연립하면서 $x$좌표의 부호를 잘못 구해 점 $(${ft(-f0)}, ${ft(f1)})$을 얻으면 $a$의 값이 정해지지 않는다.`,
      [0],
      { evidence: solved },
    ];
    const value =
      place === 0
        ? poly([
            [m2 * f0, "a"],
            [two.free[1] * f1 + two.free[2], ""],
          ])
        : poly([
            [m2, "a"],
            [two.free[0] * f0 + two.free[1] * f1 + two.free[2], ""],
          ]);
    const C3: Marked = [
      `둘째 직선의 식에 $x=${ft(f0)}$, $y=${ft(f1)}$을 넣으면 $${value}=0$이므로 $a=${ft(ans)}$이다.`,
      "점을 넣어 $a$의 일차방정식을 세웠으나 풀이를 틀렸다. 앞의 식에서 바르게 이어 구했으면 만점이다.",
      "셋째 직선의 식에 넣어 구해도 된다. 교점을 $a$의 식으로 나타낸 풀이에서는 그 일차방정식을 풀어 $a$를 구했으면 이 기준은 만점이다.",
      Number.isFinite(swap)
        ? `$x$, $y$의 값을 맞바꾸어 넣어 $a=${ft(swap)}$로 구했다.`
        : "$x$, $y$의 값을 맞바꾸어 넣어 $a$의 값을 정하지 못했다.",
      [1],
      { evidence: `$a=${ft(ans)}$` },
    ];
    return scrub({
      branch: BRANCH[place]!,
      slots: [t1, t2, t3],
      answer: `$${ft(ans)}$`,
      steps: [
        `세 직선의 식을 차례로 첫째 식 $${t1}=0$, 둘째 식 $${t2}=0$, 셋째 식 $${t3}=0$이라 한다.`,
        C1,
        `세 직선이 한 점에서 만나면 그 점은 둘째 · 셋째 직선 위에 있으므로 이 직선 위에도 있다. 따라서 그 점은 첫째 직선과 이 직선의 교점이다.`,
        C2,
        C3,
        `$a=${ft(ans)}$이면 세 직선은 $${lineText(L1)}=0$, $${lineText(L2)}=0$, $${lineText(L3)}=0$이고 모두 점 $(${ft(F[0])}, ${ft(F[1])})$을 지난다.`,
        `따라서 $a=${ft(ans)}$이다.`,
      ],
    });
  },
  check([t1, t2, t3]) {
    const L1 = lineOf(t1!);
    const [A2, B2] = splitK(t2!, "a");
    const [A3, B3] = splitK(t3!, "a");
    const at = (A: QLine, B: QLine, k: ReturnType<typeof qn>): QLine => [
      A[0].add(B[0].mul(k)),
      A[1].add(B[1].mul(k)),
      A[2].add(B[2].mul(k)),
    ];
    const det = (l: QLine, m: QLine, r: QLine) =>
      l[0]
        .mul(m[1].mul(r[2]).sub(m[2].mul(r[1])))
        .sub(l[1].mul(m[0].mul(r[2]).sub(m[2].mul(r[0]))))
        .add(l[2].mul(m[0].mul(r[1]).sub(m[1].mul(r[0]))));
    const [zero, one] = [qn(0), qn(1)];
    const d0 = det(L1, at(A2, B2, zero), at(A3, B3, zero));
    const d1 = det(L1, at(A2, B2, one), at(A3, B3, one));
    if (d1.eq(d0)) throw Error("행렬식이 a 의 일차식이 아닙니다.");
    const a = d0.neg().div(d1.sub(d0));
    const L2 = at(A2, B2, a);
    const L3 = at(A3, B3, a);
    const F = qmeet(L1, L2);
    if (!qat(L3, F).eq(zero))
      throw Error("세 직선이 한 점에서 만나지 않습니다.");
    // a 를 없앤 직선: 두 식의 a 의 몫(한 칸만 0 이 아니다)으로 배하여 뺀다
    const unit = (B: QLine) => B.find((c) => !c.eq(zero))!;
    const [u2, u3] = [unit(B2), unit(B3)];
    const Lc: QLine = [
      A2[0].mul(u3).sub(A3[0].mul(u2)),
      A2[1].mul(u3).sub(A3[1].mul(u2)),
      A2[2].mul(u3).sub(A3[2].mul(u2)),
    ];
    return res(
      `$${qtex(a)}$`,
      qlineSum(Lc),
      [eq("x", F[0]), eq("y", F[1])],
      eq("a", a),
    );
  },
});
