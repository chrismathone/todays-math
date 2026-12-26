/**
 * 6-2 두 직선의 교점을 지나고 기울기가 m 인 직선의 y절편 (기본 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «교점을 지나는 직선». 6-1 과 주어진 것이 다르다(한 점 대신 기울기). `drop` 은 기울기의 부호를 반대로 읽은 답이다.
 * 판단 하나: 교점이 정수면 연립해 교점을 구하고 y−q=m(x−p), 아니면 교점을 지나는 직선 (L1)+k(L2)=0 의 기울기
 * −(a1+ka2)/(b1+kb2) 를 m 과 같게 놓아 k 를 구한다.
 * 막을 오해: 기울기의 부호 — 교점이 정수면 y−q=−m(x−p), 아니면 기울기를 (a1+ka2)/(b1+kb2) 로 놓음. 모든 문항에서 그 답이
 * 정답과 다르다(`test`).
 * 같은 수: 교점 Q 와 기울기 m(원점을 고정한 축 뒤집기 — x 나 y 를 뒤집으면 m 의 부호가 바뀐다 · 배수). 두 직선의 기울기 짝과
 * 교점은 한 유형 안에서 한 번씩.
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  NORMALS,
  SLIP,
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  gcd,
  isInt,
  lineText,
  meet,
  norm,
  overlapKeys,
  pick,
  plus,
  pointSlopeText,
  poly,
  scrub,
  slopeOf,
  span,
  timesText,
  type Line,
} from "./kit";

/** 수 c 와 괄호 식의 곱 `-2(3-k)` · `(3-k)` · `-(3-k)` */
const coef = (c: number, inner: string) =>
  `${close(c, -1) ? "-" : close(c, 1) ? "" : ft(c)}(${inner})`;
import { R, lineOf, num, qmeet } from "./read";

const KEY = "meet-slope-intercept";
type Args = [
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  m: number,
];
const SLOPES = [-3, -2, -1, 1, 2, 3, -1 / 2, 1 / 2, -1 / 3, 1 / 3];

function solve(...[a1, b1, c1, a2, b2, c2, m]: Args) {
  const L1: Line = [a1, b1, c1];
  const L2: Line = [a2, b2, c2];
  const Q = meet(L1, L2);
  if (!Q) return null;
  if (close(slopeOf(L1), m) || close(slopeOf(L2), m)) return null;
  const fraction = !isInt(Q[0]) || !isInt(Q[1]);
  const ans = Q[1] - m * Q[0];
  // k 꼴: a1 + k·a2 = −m(b1 + k·b2) → k = −(a1 + m·b1)/(a2 + m·b2)
  const k = -(a1 + m * b1) / (a2 + m * b2);
  const M = norm(plus(L1, L2, k));
  // 막을 오해(기울기의 부호)
  const kBad = -(a1 - m * b1) / (a2 - m * b2);
  const miss = fraction
    ? Number.isFinite(kBad)
      ? -(c1 + kBad * c2) / (b1 + kBad * b2)
      : NaN
    : Q[1] + m * Q[0];
  // 흔한 실수(총괄 결정 5): 교점 맞바꿈 · 기울기 뒤집음(재검토 2 — 기울기 ±1 이면 답이 같다) · k 를 첫째 식에 곱함 ·
  // 상수항에 k 를 곱하지 않음
  const yOf = (l: Line | null) => (l && !close(l[1], 0) ? -l[2] / l[1] : NaN);
  const traps = [
    Q[0] - m * Q[1],
    Q[1] - Q[0] / m,
    yOf(SLIP.kOnFirst(L1, L2, k)),
    yOf(SLIP.kNotOnConst(L1, L2, k)),
  ];
  return { L1, L2, Q, fraction, ans, k, M, miss, traps };
}

function bad(...a: Args): string | false {
  const s = solve(...a);
  if (!s) return "두 직선이 만나지 않거나 한 직선의 기울기가 m 이다";
  return (
    (s.traps.some((t) => close(t, s.ans)) && "흔한 실수대로 풀어도 정답이다") ||
    (close(s.ans, 0) && "직선이 원점을 지난다") ||
    (denOf(s.ans) > 2 && "y절편의 분모가 크다") ||
    (Math.abs(s.ans) > 12 && "y절편이 크다") ||
    (!s.fraction && s.Q.some((v) => v === 0 || Math.abs(v) > 4) &&
      "교점이 축 위에 있거나 멀다") ||
    (s.fraction &&
      (denOf(s.k) > 2 || Math.abs(s.k) > 4 || close(s.k, 0)) &&
      "k 가 작은 수가 아니다") ||
    (s.fraction && s.Q.some((v) => Math.abs(v) > 5 || denOf(v) > 7) &&
      "교점이 멀거나 분모가 크다") ||
    (s.M.some((v) => Math.abs(v) > 15) && "구한 직선의 계수가 크다") ||
    (!Number.isFinite(s.miss) && "막을 오해의 답이 없다") ||
    (close(s.miss, s.ans) && "기울기의 부호를 바꾸어도 정답이다")
  );
}

function* candidates(): Generator<Args> {
  for (let i = 0; i < NORMALS.length; i++)
    for (let j = i + 1; j < NORMALS.length; j++)
      for (const qx of span(-3, 3))
        for (const qy of span(-3, 3)) {
          if (!qx || !qy) continue;
          const [n1, n2] = [NORMALS[i], NORMALS[j]];
          const c1 = -(n1[0] * qx + n1[1] * qy);
          const c2 = -(n2[0] * qx + n2[1] * qy);
          if (!c1 || !c2 || Math.abs(c1) > 9 || Math.abs(c2) > 9) continue;
          for (const m of SLOPES) yield [n1[0], n1[1], c1, n2[0], n2[1], c2, m];
        }
}
function* fractions(): Generator<Args> {
  const C = span(-7, 7).filter((c) => c);
  for (let i = 0; i < NORMALS.length; i++)
    for (let j = 0; j < NORMALS.length; j++) {
      if (i === j) continue;
      const [n1, n2] = [NORMALS[i], NORMALS[j]];
      const det = n1[0] * n2[1] - n2[0] * n1[1];
      if (Math.abs(det) <= 1) continue;
      for (const c1 of C)
        for (const c2 of C) {
          const Q = meet([n1[0], n1[1], c1], [n2[0], n2[1], c2])!;
          if (isInt(Q[0]) && isInt(Q[1])) continue;
          for (const m of SLOPES) yield [n1[0], n1[1], c1, n2[0], n2[1], c2, m];
        }
    }
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= [
    ...pick([...candidates()].filter((a) => !bad(...a)), `${KEY}:정수`, 1500),
    ...pick([...fractions()].filter((a) => !bad(...a)), `${KEY}:분수`, 1500),
  ]);

/** 교점과 기울기의 열쇠: 축 뒤집기(m 의 부호가 함께 바뀐다)와 배수를 지운다. */
function qmKey(Q: Pt, m: number): string {
  let best: string | null = null;
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const [x, y] = [sx * Q[0], sy * Q[1]];
    const d = denOf(x) * denOf(y) * 6;
    const g = gcd(Math.round(x * d), Math.round(y * d)) || 1;
    const t = `${(x * d) / g},${(y * d) / g};${ft(m * sx * sy)}`;
    if (best === null || t < best) best = t;
  }
  return best!;
}

export const meetSlopeIntercept = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "두 직선의 교점을 지나고 기울기가 주어진 직선의 y절편",
  ability: "calculation",
  plan: "두 직선의 교점을 연립방정식으로 구해 한 점과 기울기로 직선을 정하거나, 교점을 지나는 직선의 기울기를 k로 나타내어 주어진 기울기와 같게 놓는다.",
  why: "두 직선의 교점을 지나는 직선을 정하는 한 번의 판단이다. 교점이 정수가 아니면 교점을 지나는 직선의 꼴에서 기울기를 k로 나타내는 편이 간단하다.",
  concepts: [1, 2],
  pre: [],
  bundle: "교점을 지나는 직선",
  prompt: `두 직선 $@=0$, $@=0$의 교점을 지나고 기울기가 $@$인 직선의 $y$절편을 구하시오.`,
  args: [],
  more: {
    domain:
      "두 직선은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수, 상수항은 절댓값 9 이하. 기울기는 ±1 · ±2 · ±3 · ±1/2 · ±1/3",
    when: "두 직선이 한 점에서 만나고 어느 직선의 기울기도 m 이 아니다(그 직선이 답이면 교점을 지나는 직선의 꼴로 나타나지 않는다). y절편은 0 이 아니다.",
    branch: "교점이 정수(연립) / 교점이 정수가 아님(교점을 지나는 직선의 꼴)",
    load: "y절편의 분모 2 이하 · 절댓값 12 이하, 교점이 정수가 아니면 k 는 분모 2 이하 · 절댓값 4 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => {
      const s = solve(...a)!;
      // 구하는 직선이 같은 문항은 하나만(검토 9 — 두 문항의 답 직선이 같았다)
      return [
        `d:${dirKey([s.L1, s.L2])}`,
        `q:${ft(s.Q[0])},${ft(s.Q[1])}`,
        `M:${ft(a[6])},${ft(s.ans)}`,
      ];
    },
    same: (...a) => {
      const s = solve(...a)!;
      return [`qm:${qmKey(s.Q, a[6])}`, ...overlapKeys(2, s.L1, s.L2, s.M)];
    },
    count: 10,
    drop: (...a) => `$${ft(solve(...a)!.miss)}$`,
  },
  make(...a) {
    const s = solve(...a);
    if (!s) throw Error("성립하지 않는 조건");
    const m = a[6];
    const [qx, qy] = s.Q;
    const [a1, b1] = [a[0], a[1]];
    const [a2, b2] = [a[3], a[4]];
    const X = poly([
      [a1, ""],
      [a2, "k"],
    ]);
    const Y = poly([
      [b1, ""],
      [b2, "k"],
    ]);
    const end = `곧 $y=${poly([
      [m, "x"],
      [s.ans, ""],
    ])}$이므로 구하는 $y$절편은 $${ft(s.ans)}$이다.`;
    const steps = s.fraction
      ? [
          `직선 $${lineText(s.L2)}=0$의 기울기는 $${ft(slopeOf(s.L2))}$이므로 구하는 직선이 아니다. 따라서 구하는 직선은 실수 $k$에 대하여 $(${lineText(s.L1)})+k(${lineText(s.L2)})=0$으로 나타낼 수 있다. 이 식을 정리하면 $(${X})x+(${Y})y+(${poly([
            [a[2], ""],
            [a[5], "k"],
          ])})=0$이다.`,
          `기울기가 $${ft(m)}$이므로 $-\\dfrac{${X}}{${Y}}=${ft(m)}$에서 $${X}=${coef(-m, Y)}$, 곧 $${poly([
            [a2 + m * b2, "k"],
            [a1 + m * b1, ""],
          ])}=0$이므로 $k=${ft(s.k)}$이다.`,
          `$k=${ft(s.k)}$를 넣어 정리하면 $(${lineText(s.L1)})${timesText(s.k, lineText(s.L2))}=0$에서 $${lineText(s.M)}=0$, ${end}`,
        ]
      : [
          `두 식 $${lineText(s.L1)}=0$, $${lineText(s.L2)}=0$을 연립한다. ${eliminate(s.L1, s.L2)} 곧 두 직선의 교점은 $(${ft(qx)}, ${ft(qy)})$이다.`,
          `점 $(${ft(qx)}, ${ft(qy)})$을 지나고 기울기가 $${ft(m)}$인 직선은 $${pointSlopeText(s.Q, m)}$, ${end}`,
        ];
    return scrub({
      branch: s.fraction
        ? "교점이 정수가 아님(교점을 지나는 직선의 꼴)"
        : "교점이 정수(연립)",
      slots: [lineText(s.L1), lineText(s.L2), ft(m)],
      answer: `$${ft(s.ans)}$`,
      steps,
    });
  },
  check([l1, l2, m]) {
    const Q = qmeet(lineOf(l1), lineOf(l2));
    // 다른 길: y절편 = q − m·p
    return res(R(Q[1].sub(num(m).mul(Q[0]))));
  },
});
