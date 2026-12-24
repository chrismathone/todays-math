/**
 * 6-6 k 의 값에 관계없이 항상 지나는 점 (기본 · 객관식 · 그림 없음). 설계 §2.
 *
 * 판단 하나: 주어진 식을 k 에 대하여 정리해 (A)+k(B)=0 으로 쓰고, k 의 값에 관계없이 성립하려면 A=0, B=0 이어야 하므로
 * 두 식을 연립한다(k 에 대한 항등식).
 * 갈래: k 가 곱해진 쪽이 두 문자의 식 / 한 문자의 식(x=c 꼴 · y=c 꼴 — 한 좌표가 바로 정해진다).
 * 막을 오해: 상수항을 옮길 때 부호 — 두 식의 상수항을 모두 그대로 옮기면 (−p, −q), 한쪽만 그러면 그 짝. 보기는 정답, 그
 * 부호를 바꾼 점, 한쪽 상수항만 부호를 바꾼 두 점(서로 부호만 다르다 — 붙임 3 나: 부호만 다른 짝이 둘), 두 좌표를 맞바꾼 점이다.
 * 같은 수: 두 식의 법선 방향의 짝(평행이동 · 대칭 · 배수 · 맞바꿈을 지운다) — 6-7 · 6-8 과 함께 돌린다.
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  NORMALS,
  at,
  dirKey,
  eliminate,
  ft,
  isInt,
  kLineText,
  lineText,
  meet,
  pick,
  samePt,
  scrub,
  span,
  type Line,
} from "./kit";
import { lineSum, qmeet, qpt, splitK } from "./read";

const KEY = "fixed-point";
/** 항상 지나는 점 (p, q), k 가 없는 쪽 식의 법선, k 가 곱해진 쪽 식의 법선 */
export type Args = [p: number, q: number, a: number, b: number, u: number, v: number];
const AXES: readonly Pt[] = [
  [1, 0],
  [0, 1],
];
/** 6-6 · 6-7 · 6-8 은 같은 수 열쇠(두 식의 방향)를 나눠 쓰므로 계수 4 까지의 법선을 더한다. */
const WIDE: readonly Pt[] = [
  ...NORMALS,
  [1, 4],
  [1, -4],
  [4, 1],
  [4, -1],
  [3, 4],
  [3, -4],
  [4, 3],
  [4, -3],
];
const lineAt = (n: Pt, F: Pt): Line => [n[0], n[1], -(n[0] * F[0] + n[1] * F[1])];
const neg = (l: Line): Line => [l[0], l[1], -l[2]];

export function fixedParts(...[p, q, a, b, u, v]: Args) {
  const F: Pt = [p, q];
  const A = lineAt([a, b], F);
  const B = lineAt([u, v], F);
  return { F, A, B };
}
/** 보기의 넷: 두 상수항을 그대로 옮김 · k 쪽 상수항만 · k 가 없는 쪽 상수항만 · 두 좌표를 맞바꿈 */
export function slips(...a: Args) {
  const { F, A, B } = fixedParts(...a);
  const both = meet(neg(A), neg(B));
  const kOnly = meet(A, neg(B));
  const freeOnly = meet(neg(A), B);
  const swap: Pt = [F[1], F[0]];
  return { both, kOnly, freeOnly, swap };
}

export function bad(...a: Args): string | false {
  const { F, A, B } = fixedParts(...a);
  const s = slips(...a);
  const pts = [s.both, s.kOnly, s.freeOnly, s.swap];
  if (pts.some((x) => !x)) return "두 식이 만나지 않는다";
  const all = [F, ...(pts as Pt[])];
  return (
    (!A[2] && "k 가 없는 쪽 식에 상수항이 없다") ||
    (!B[2] && "k 가 곱해진 쪽 식에 상수항이 없다") ||
    (Math.abs(A[2]) > 9 && "상수항이 크다") ||
    (Math.abs(B[2]) > 9 && "상수항이 크다") ||
    (all.some((x) => x.some((c) => !isInt(c) || Math.abs(c) > 9)) &&
      "보기의 좌표가 정수가 아니거나 크다") ||
    (all.some((x, i) => all.some((y, j) => j > i && samePt(x, y))) &&
      "보기가 겹친다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-4, 4))
    for (const q of span(-4, 4)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const n of WIDE)
        for (const m of [...WIDE, ...AXES]) {
          if (n[0] * m[1] - m[0] * n[1] === 0) continue;
          yield [p, q, n[0], n[1], m[0], m[1]];
        }
    }
}
let pool: Args[] | undefined;
export const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const axis = (a: Args) => a[4] === 0 || a[5] === 0;
  return (pool = [
    ...pick(ok.filter((a) => !axis(a)), `${KEY}:두 문자`, 1500),
    ...pick(ok.filter(axis), `${KEY}:한 문자`, 1500),
  ]);
};

export const fixedPoint = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "k의 값에 관계없이 항상 지나는 점",
  ability: "calculation",
  plan: "주어진 식을 k에 대하여 정리해 k가 없는 쪽 식과 k가 곱해진 쪽 식으로 나누고, 두 식이 모두 0이 되는 점을 연립방정식으로 구한다.",
  why: "k에 대한 항등식의 한 번의 판단이다. k에 대하여 정리한 두 일차식을 연립하면 항상 지나는 점이 나온다.",
  concepts: [3],
  pre: [],
  bundle: "항상 지나는 점",
  prompt: `직선 $@=0$이 실수 $k$의 값에 관계없이 항상 지나는 점의 좌표는?`,
  args: [],
  more: {
    domain:
      "항상 지나는 점은 좌표가 0 이 아니고 절댓값이 서로 다른 -4 ~ 4 의 정수. k 가 없는 쪽 식은 기울어진 직선(x, y 의 계수 절댓값 4 이하인 서로소 정수), k 가 곱해진 쪽 식은 기울어진 직선 또는 x=c · y=c 꼴",
    when: "두 식이 한 점에서 만나고(k 가 어떤 값이어도 x, y 의 계수가 함께 0 이 되지 않는다), 두 식 모두 상수항이 있다. 보기 다섯이 서로 다른 정수 좌표.",
    branch: "k 가 곱해진 쪽이 두 문자의 식 / 한 문자의 식(x=c · y=c 꼴)",
    load: "상수항의 절댓값 9 이하, 보기의 좌표 절댓값 9 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = fixedParts(...a);
      return [`fp:${dirKey([A, B])}`];
    },
    count: 10,
    drop: (...a) => {
      const x = slips(...a).kOnly!;
      return `$(${ft(x[0])}, ${ft(x[1])})$`;
    },
    audit(...a) {
      const { F, A, B } = fixedParts(...a);
      const s = slips(...a);
      // 다른 길: k=0, k=1 을 넣은 두 직선의 교점 = 항상 지나는 점
      const k1: Line = [A[0] + B[0], A[1] + B[1], A[2] + B[2]];
      const G = meet(A, k1);
      if (!G || !samePt(G, F)) return "k=0, k=1 의 두 직선의 교점이 다르다";
      // 오답을 글대로: 그 점이 부호를 바꾼 두 식을 만족하는지
      const off = (l: Line, x: Pt) => at(neg(l), x) !== 0;
      if (off(A, s.both!) || off(B, s.both!)) return "두 상수항 오답이 글과 다르다";
      if (at(A, s.kOnly!) !== 0 || off(B, s.kOnly!))
        return "k 쪽 상수항 오답이 글과 다르다";
      if (off(A, s.freeOnly!) || at(B, s.freeOnly!) !== 0)
        return "k 가 없는 쪽 상수항 오답이 글과 다르다";
      return false;
    },
  },
  make(...a) {
    const { F, A, B } = fixedParts(...a);
    const s = slips(...a);
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const P = (x: Pt) => `$(${ft(x[0])}, ${ft(x[1])})$`;
    const [tA, tB] = [lineText(A), lineText(B)];
    const [nA, nB] = [lineText(neg(A)), lineText(neg(B))];
    const wrong: Wrong[] = [
      [
        P(s.both!),
        `두 식의 상수항을 옮길 때 부호를 바꾸지 않아 $${nA}=0$, $${nB}=0$을 풀었다.`,
      ],
      [
        P(s.kOnly!),
        `$k$가 곱해진 항을 모을 때 상수항의 부호를 반대로 하여 $${tA}=0$, $${nB}=0$을 풀었다.`,
      ],
      [
        P(s.freeOnly!),
        `$k$가 없는 항을 모을 때 상수항의 부호를 반대로 하여 $${nA}=0$, $${tB}=0$을 풀었다.`,
      ],
      [P(s.swap), `구한 점 ${P(F)}의 $x$좌표와 $y$좌표를 맞바꾸어 답했다.`],
    ];
    return scrub({
      branch:
        B[0] && B[1]
          ? "k 가 곱해진 쪽이 두 문자의 식"
          : "k 가 곱해진 쪽이 한 문자의 식",
      slots: [kLineText(A, B)],
      answer: P(F),
      steps: [
        `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이다.`,
        `이 식이 실수 $k$의 값에 관계없이 성립하려면 $${tA}=0$, $${tB}=0$이어야 한다.`,
        `두 식을 연립한다. ${eliminate(A, B)}`,
        `따라서 항상 지나는 점의 좌표는 ${P(F)}이다.`,
      ],
      wrong,
    });
  },
  check([text]) {
    const [A, B] = splitK(text);
    // 두 식이 한 점에서 만나면 k 가 어떤 값이어도 x, y 의 계수가 함께 0 이 되지 않는다.
    const F = qmeet(A, B);
    return res(`$${qpt(F)}$`, lineSum(A), lineSum(B));
  },
});
