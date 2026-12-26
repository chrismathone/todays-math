/**
 * 6-18 두 직선과 x축(y축)으로 둘러싸인 삼각형의 넓이 (응용 · 단답형 · 그림 없음 — 그리면 교점이 보인다). 설계 §2.
 *
 * 묶음 «교점으로 만든 도형»의 첫 유형. 판단: 두 직선을 연립해 교점을 구하고, 축 위의 두 절편의 차를 밑변, 교점의 «축에서 먼 쪽»
 * 좌표(x축이면 y좌표, y축이면 x좌표)의 절댓값을 높이로 쓴다.
 * 갈래: x축 / y축.
 * 막을 오해: 높이로 교점의 다른 좌표를 씀 — 그 넓이가 모든 문항에서 정답과 다르다(`test`).
 * 흔한 실수: 밑변을 두 절편의 절댓값의 합으로 · ½ 을 빠뜨림 — 정답과 같으면 거른다.
 * 검산(`check`)은 밑변 · 높이를 쓰지 않는다: 세 꼭짓점(두 절편과 교점)의 좌표로 신발끈 공식을 쓴다.
 * 같은 수: 두 직선의 방향(`g:` — 6-20 과 함께 돌린다)과 묻는 축. 또 x 와 y 를 맞바꾸고 축 방향으로 옮긴 것(`sw:` — 축을 x축으로
 * 놓은 두 법선을 축에 대한 대칭 · 수직선에 대한 대칭까지 견주고 넓이를 붙인다. 총괄 HC20106e 4 — 87 과 90 이 그렇게 같았다).
 */
import { eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  NORMALS,
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  lineText,
  pick,
  scrub,
  span,
  wr,
  type Line,
} from "./kit";
import { lineOf, q as qn, qmeet, qtex, type QLine } from "./read";

const KEY = "meet-axis-area";
/** 축(0 x축 · 1 y축) · 교점 · 두 직선의 법선 차례 */
type Args = [axis: number, f0: number, f1: number, n1: number, n2: number];
const BRANCH = ["x축", "y축"] as const;

function parts(...[axis, f0, f1, n1, n2]: Args) {
  const F: Pt = [f0, f1];
  const line = (n: number): Line => {
    const N = NORMALS[n]!;
    return [N[0], N[1], -(N[0] * f0 + N[1] * f1)];
  };
  const [L1, L2] = [line(n1), line(n2)];
  // 축 위의 절편: x축이면 y=0 의 x, y축이면 x=0 의 y
  const cut = (l: Line) => -l[2] / l[axis]!;
  const [u, v] = [cut(L1), cut(L2)];
  const base = Math.abs(u - v);
  const height = Math.abs(axis === 0 ? f1 : f0);
  const area = (base * height) / 2;
  const other = (base * Math.abs(axis === 0 ? f0 : f1)) / 2;
  const sum = ((Math.abs(u) + Math.abs(v)) * height) / 2;
  return {
    F,
    L1,
    L2,
    u,
    v,
    base,
    height,
    area,
    other,
    sum,
    noHalf: base * height,
  };
}

function bad(...a: Args): string | false {
  const [, f0, f1, n1, n2] = a;
  if (!f0 || !f1 || Math.abs(f0) === Math.abs(f1))
    return "교점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  const N1 = NORMALS[n1]!;
  const N2 = NORMALS[n2]!;
  if (N1[0] * N2[1] - N2[0] * N1[1] === 0) return "두 직선이 만나지 않는다";
  const { L1, L2, u, v, area, other, sum } = parts(...a);
  return (
    ([L1, L2].some((l) => Math.abs(l[2]) > 9 || !l[2]) &&
      "상수항이 크거나 없다") ||
    ([u, v].some((t) => denOf(t) > 3) && "절편의 분모가 크다") ||
    (close(u, v) && "두 절편이 같다") ||
    ((denOf(area) > 2 || area > 30) && "넓이가 복잡하다") ||
    (close(other, area) && "높이로 다른 좌표를 써도 정답이다") ||
    (close(sum, area) && "절편의 절댓값의 합으로 해도 정답이다")
  );
}

/** x 와 y 를 맞바꾸고 축 방향으로 옮긴 것을 같은 문항으로 보는 열쇠 */
function swapKey(...a: Args): string {
  const { L1, L2, area } = parts(...a);
  // 축을 x축으로 놓은 법선
  const frame = (l: Line): [number, number] =>
    a[0] === 0 ? [l[0], l[1]] : [l[1], l[0]];
  const sign = ([x, y]: [number, number]): string => {
    const k = x < 0 || (x === 0 && y < 0) ? -1 : 1;
    return `${x * k},${y * k}`;
  };
  const forms = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].map(([sx, sy]) =>
    [L1, L2]
      .map((l) => {
        const [x, y] = frame(l);
        return sign([x * sx!, y * sy!]);
      })
      .sort()
      .join("|"),
  );
  return `sw:${forms.sort()[0]}:${ft(area)}`;
}
/**
 * 검토를 지난 아홉을 적어 둔다(총괄 HC20106e 4 — 90 을 빼고 채우지 않는다). 처음에는 교점 −4 ~ 4 · 법선 짝의 후보를 갈래마다
 * 씨앗으로 섞어 골랐다(183f1780e).
 */
const KEEP: Args[] = [
  [1, -1, -3, 3, 12],
  [0, -4, -1, 2, 7],
  [1, 1, -2, 0, 5],
  [0, 1, -3, 1, 13],
  [1, 3, -2, 5, 6],
  [1, -2, 4, 0, 1],
  [0, -2, -1, 0, 6],
  [1, 2, 1, 2, 8],
  [0, 2, 3, 3, 7],
];
function* candidates(): Generator<Args> {
  for (const axis of [0, 1])
    for (const f0 of span(-4, 4))
      for (const f1 of span(-4, 4))
        for (let n1 = 0; n1 < NORMALS.length; n1++)
          for (let n2 = n1 + 1; n2 < NORMALS.length; n2++)
            yield [axis, f0, f1, n1, n2];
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

export const meetAxisArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 직선과 좌표축으로 둘러싸인 삼각형의 넓이",
  ability: "calculation",
  plan: "두 직선을 연립해 교점을 구하고, 두 직선의 축 위의 절편의 차를 밑변, 교점의 축에서 먼 쪽 좌표의 절댓값을 높이로 하여 넓이를 구한다.",
  why: "교점을 연립으로 구하는 판단과, 삼각형의 높이가 교점의 어느 좌표인지 정하는 판단이 든다.",
  concepts: [1],
  pre: [],
  bundle: "교점으로 만든 도형",
  prompt: [
    `두 직선 $@=0$, $@=0$과 $x$축으로 둘러싸인 삼각형의 넓이를 구하시오.`,
    `두 직선 $@=0$, $@=0$과 $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "교점은 좌표가 0 이 아니고 두 좌표의 절댓값이 다른 -4 ~ 4 의 정수. 두 직선의 법선은 두 계수의 절댓값 3 이하의 서로소 정수(기울어진 직선)",
    when: "두 직선의 축 위의 절편이 서로 다르다. 높이로 교점의 다른 좌표를 쓴 넓이 · 밑변을 두 절편의 절댓값의 합으로 한 넓이가 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "절편의 분모 3 이하 · 넓이는 분모 2 이하이고 30 이하",
    each: () => KEEP.filter((a) => all().some((b) => b.join() === a.join())),
    test: (...a) => bad(...a),
    twin: (_x, f0, f1) => [`F:${f0},${f1}`],
    same: (...a) => {
      const { L1, L2 } = parts(...a);
      return [`g:${a[0]}:${dirKey([L1, L2])}`, swapKey(...a)];
    },
    count: 10,
    audit(...a) {
      // 다른 길: 세 꼭짓점의 신발끈 공식
      const [axis] = a;
      const { F, u, v, area } = parts(...a);
      const P: Pt = axis === 0 ? [u, 0] : [0, u];
      const Q: Pt = axis === 0 ? [v, 0] : [0, v];
      const s =
        Math.abs(
          (P[0] - F[0]) * (Q[1] - F[1]) - (Q[0] - F[0]) * (P[1] - F[1]),
        ) / 2;
      return close(s, area) ? false : "신발끈 공식의 넓이가 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [axis] = a;
    const { F, L1, L2, u, v, base, height, area } = parts(...a);
    const [lo, hi] = u < v ? [u, v] : [v, u];
    const ax = axis === 0 ? "x" : "y";
    const zero = axis === 0 ? "y" : "x";
    return scrub({
      branch: BRANCH[axis]!,
      form: axis,
      slots: [lineText(L1), lineText(L2)],
      answer: `$${ft(area)}$`,
      steps: [
        `두 식 $${lineText(L1)}=0$, $${lineText(L2)}=0$을 연립한다. ${eliminate(L1, L2)} 곧 두 직선의 교점은 $(${ft(F[0])}, ${ft(F[1])})$이다.`,
        `두 식에 $${zero}=0$을 넣으면 두 직선은 $${ax}$축과 각각 $${ax}=${ft(u)}$, $${ax}=${ft(v)}$에서 만난다.`,
        `삼각형의 밑변은 $${ax}$축 위의 두 점을 잇는 선분이므로 그 길이는 $${ft(hi)}-${wr(lo)}=${ft(base)}$이다. 높이는 교점에서 $${ax}$축까지의 길이, 곧 교점의 $${zero}$좌표의 절댓값 $${ft(height)}$이다.`,
        `따라서 넓이는 $\\dfrac{1}{2}\\times ${ft(base)}\\times ${ft(height)}=${ft(area)}$이다.`,
      ],
    });
  },
  check([l1, l2], form) {
    const [A, B] = [lineOf(l1!), lineOf(l2!)];
    const F = qmeet(A, B);
    const zero = qn(0);
    // 축과의 교점: x축(y=0)이면 (−c/a, 0), y축(x=0)이면 (0, −c/b)
    const axis: QLine = form === 0 ? [zero, qn(1), zero] : [qn(1), zero, zero];
    const [P, Q] = [qmeet(A, axis), qmeet(B, axis)];
    const s = P[0]
      .sub(F[0])
      .mul(Q[1].sub(F[1]))
      .sub(Q[0].sub(F[0]).mul(P[1].sub(F[1])));
    const area = (s.cmp(zero) < 0 ? s.neg() : s).div(qn(2));
    return res(`$${qtex(area)}$`, [eq("x", F[0]), eq("y", F[1])]);
  },
});
