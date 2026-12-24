/**
 * 6-6 k 의 값에 관계없이 항상 지나는 점 (기본 · 객관식 · 그림 없음). 설계 §2.
 *
 * 판단 하나: 주어진 식을 k 에 대하여 정리해 (A)+k(B)=0 으로 쓰고, k 의 값에 관계없이 성립하려면 A=0, B=0 이어야 하므로
 * 두 식을 연립한다(k 에 대한 항등식).
 * 갈래: k 가 곱해진 쪽이 두 문자의 식 / 한 문자의 식(x=c 꼴 · y=c 꼴 — 한 좌표가 바로 정해진다).
 * 막을 오해: 상수항을 옮길 때 부호(`drop` 은 k 쪽 상수항만 바꾼 점). 보기의 짜임은 `choiceSet` — 첫 묶음 검토 1 · 2 에서
 * «부호를 모두 바꾼 점과 맞바꾼 점을 함께 가진 보기가 정답뿐» · «k 에 한 값만 넣어 좌표 하나로 고른다»가 나와 다시 짰다.
 * 같은 수: 두 식의 법선 방향의 짝(평행이동 · 대칭 · 배수 · 맞바꿈을 지운다) — 6-7 · 6-8 과 함께 돌린다.
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  NORMALS,
  at,
  close,
  dirKey,
  eliminate,
  ft,
  isInt,
  kLineText,
  overlapKeys,
  lineText,
  meet,
  pick,
  poly,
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

type Pick = { pt: Pt; why: string };
/** `βy=r` 에서 y 를 얻은 글 — 계수가 1 이면 식을 한 번만 적는다. */
const solvedFor = (c: number, v: "x" | "y", r: number) =>
  `${c === 1 ? "" : `$${poly([[c, v]])}=${ft(r)}$에서 `}$${v}=${ft(r / c)}$`;
/**
 * 한 좌표만 맞는 오답 — x=p 를 L=0 에 넣어 y 에 대하여 풀 때 x 의 항을 옮기며 부호를 바꾸지 않음(βy = αp − γ).
 * `how` 는 x=p 를 얻은 길(없으면 앞에서 구한 값).
 */
function oneX(L: Line, F: Pt, how = ""): Pick | null {
  const [al, be, ga] = L;
  if (!al || !be) return null;
  const r = al * F[0] - ga;
  return {
    pt: [F[0], r / be],
    why: `${how}$x=${ft(F[0])}$를 $${lineText(L)}=0$에 넣어 $y$에 대하여 풀 때 $x$의 항 $${ft(al * F[0])}$를 옮기며 부호를 바꾸지 않아 ${solvedFor(be, "y", r)}를 얻었다.`,
  };
}
/** 한 좌표만 맞는 오답 — y=q 를 L=0 에 넣어 x 에 대하여 풀 때 y 의 항을 옮기며 부호를 바꾸지 않음(αx = βq − γ) */
function oneY(L: Line, F: Pt, how = ""): Pick | null {
  const [al, be, ga] = L;
  if (!al || !be) return null;
  const r = be * F[1] - ga;
  return {
    pt: [r / al, F[1]],
    why: `${how}$y=${ft(F[1])}$를 $${lineText(L)}=0$에 넣어 $x$에 대하여 풀 때 $y$의 항 $${ft(be * F[1])}$를 옮기며 부호를 바꾸지 않아 ${solvedFor(al, "x", r)}를 얻었다.`,
  };
}
/**
 * k 가 곱해진 쪽이 한 문자의 식(x=c 꼴)이면 x 는 바로 나온다. 그때 «y 를 먼저 구한» 오답은 k 에 x 를 없애는 값을 넣어
 * y 를 구하는 길로 적는다(k 에 두 값을 넣는 풀이). `v` 는 없앨 문자의 자리.
 */
function viaK(A: Line, B: Line, v: 0 | 1): string {
  const k0 = -A[v] / B[v];
  const rest: Line = [A[0] + k0 * B[0], A[1] + k0 * B[1], A[2] + k0 * B[2]];
  const w = 1 - v;
  const val = -rest[2] / rest[w];
  const name = w ? "y" : "x";
  return `$k=${ft(k0)}$을 넣은 $${lineText(rest)}=0$에서 $${name}=${ft(val)}$를 구하고, `;
}
const hashOf = (a: Args) =>
  Math.abs(a.reduce((s, v, i) => s * 31 + (v + 7) * (i + 3), 17)) % 997;
/**
 * 보기의 넷(총괄 결정 2 — 첫 묶음 검토 1 · 2): x좌표만 맞는 오답 하나 · y좌표만 맞는 오답 하나와, 상수항의 부호를 한쪽만 바꾼
 * 두 점 · 두 좌표를 맞바꾼 점 · 남은 한 좌표만 맞는 오답 가운데 둘. 정답의 부호를 모두 바꾼 점은 쓰지 않는다(부호만 다른 짝이
 * 하나뿐이 된다). 재검토 3: 두 좌표가 각각 다른 보기와 겹치는 보기가 정답 말고도 있어야 한다 — 그런 넷이 없는 직선은 쓰지 않는다.
 * 맞는 짜임이 여럿이면 조건마다 다른 것을 고른다.
 */
export function choiceSet(...a: Args): Pick[] | null {
  const { F, A, B } = fixedParts(...a);
  const s = slips(...a);
  if (!s.kOnly || !s.freeOnly) return null;
  const h = hashOf(a);
  const order = h % 2 ? [B, A] : [A, B];
  const real = (x: Pick | null): x is Pick => !!x;
  // k 쪽이 x=c 꼴(B 의 y 계수 0)이면 x 는 바로, y 는 x 를 A 에 넣어 — «y 를 먼저» 는 k 에 x 를 없애는 값을 넣은 길.
  const xs = !B[1]
    ? [oneX(A, F)].filter(real)
    : !B[0]
      ? [oneX(A, F, viaK(A, B, 1))].filter(real)
      : order.map((L) => oneX(L, F)).filter(real);
  const ys = !B[0]
    ? [oneY(A, F)].filter(real)
    : !B[1]
      ? [oneY(A, F, viaK(A, B, 0))].filter(real)
      : [...order].reverse().map((L) => oneY(L, F)).filter(real);
  const X: Pick = {
    pt: s.kOnly,
    why: `$k$가 곱해진 항을 모을 때 상수항의 부호를 반대로 하여 $${lineText(A)}=0$, $${lineText(neg(B))}=0$을 풀었다.`,
  };
  const nX: Pick = {
    pt: s.freeOnly,
    why: `$k$가 없는 항을 모을 때 상수항의 부호를 반대로 하여 $${lineText(neg(A))}=0$, $${lineText(B)}=0$을 풀었다.`,
  };
  const sw: Pick = {
    pt: s.swap,
    why: `구한 점 $(${ft(F[0])}, ${ft(F[1])})$의 $x$좌표와 $y$좌표를 맞바꾸어 답했다.`,
  };
  const ok = (p: Pick) => p.pt.every((c) => isInt(c) && Math.abs(c) <= 9);
  const found: Pick[][] = [];
  for (const x of xs)
    for (const y of ys) {
      // 나머지 둘: 상수항 부호를 한쪽만 바꾼 두 점 · 맞바꾼 점 · 남은 한 좌표만 맞는 오답 가운데
      const rest = [X, nX, sw, ...xs.filter((o) => o !== x), ...ys.filter((o) => o !== y)];
      for (let i = 0; i < rest.length; i++)
        for (let j = i + 1; j < rest.length; j++) {
          const out = [x, y, rest[i], rest[j]];
          const pts = [F, ...out.map((o) => o.pt)];
          if (!out.every(ok)) continue;
          if (pts.some((p, u) => pts.some((r, v) => v > u && samePt(p, r)))) continue;
          // 짝(부호를 모두 바꾼 점)과 맞바꾼 점을 함께 가진 보기가 정답 하나뿐이면 풀지 않고 고른다.
          const both = pts.filter(
            (p) =>
              pts.some((r) => samePt(r, [-p[0], -p[1]])) &&
              pts.some((r) => !samePt(r, p) && samePt(r, [p[1], p[0]])),
          );
          if (both.length === 1 && samePt(both[0], F)) continue;
          // 정답과 부호만 다른 보기가 하나뿐이면 그 짝으로 정답을 좁힌다(붙임 3) — 그런 보기는 두 개 이상이거나 없어야 한다.
          const signed = out.filter(
            (o) => Math.abs(o.pt[0]) === Math.abs(F[0]) && Math.abs(o.pt[1]) === Math.abs(F[1]),
          );
          if (signed.length === 1) continue;
          // 재검토 3: x좌표도 y좌표도 다른 보기와 겹치는 보기가 정답 하나뿐이면 풀지 않고 고른다 — 오답 하나 이상도 그래야 한다.
          const shared = pts.filter(
            (p) =>
              pts.some((r) => r !== p && close(r[0], p[0])) &&
              pts.some((r) => r !== p && close(r[1], p[1])),
          );
          if (shared.length < 2) continue;
          found.push(out);
        }
    }
  // 짜임을 문항마다 달리한다(찾은 것 가운데 하나를 조건의 지문으로 고른다).
  return found.length ? found[h % found.length] : null;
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
    test: (...a) => bad(...a) || (!choiceSet(...a) && "보기 다섯을 짤 수 없다"),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = fixedParts(...a);
      // 항상 지나는 점이 같으면 두 식의 짝이 달라도 같은 점을 지나는 직선의 모임이다(검토 8 — 1 과 44). 6-7 · 6-8 과 함께 돌린다.
      return [`fp:${dirKey([A, B])}`, `fF:${a[0]},${a[1]}`, ...overlapKeys(0, A, B)];
    },
    count: 10,
    drop: (...a) => {
      const x = slips(...a).kOnly!;
      return `$(${ft(x[0])}, ${ft(x[1])})$`;
    },
    audit(...a) {
      const { F, A, B } = fixedParts(...a);
      // 다른 길: k=0, k=1 을 넣은 두 직선의 교점 = 항상 지나는 점
      const k1: Line = [A[0] + B[0], A[1] + B[1], A[2] + B[2]];
      const G = meet(A, k1);
      if (!G || !samePt(G, F)) return "k=0, k=1 의 두 직선의 교점이 다르다";
      // 오답을 글대로: 그 점이 설명의 식을 만족하는지
      const set = choiceSet(...a)!;
      for (const c of set) {
        const fits = [
          at(A, c.pt) === 0 && at(neg(B), c.pt) === 0,
          at(neg(A), c.pt) === 0 && at(B, c.pt) === 0,
          samePt(c.pt, [F[1], F[0]]),
          // 한 좌표만 맞는 오답: 그 식에 넣었을 때 옮긴 항의 부호만 틀린 값
          [A, B].some(
            (L) =>
              (c.pt[0] === F[0] && L[1] * c.pt[1] === L[0] * F[0] - L[2]) ||
              (c.pt[1] === F[1] && L[0] * c.pt[0] === L[1] * F[1] - L[2]),
          ),
        ];
        if (!fits.some(Boolean)) return "오답이 설명대로 나오지 않는다";
      }
      return false;
    },
  },
  make(...a) {
    const { F, A, B } = fixedParts(...a);
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const set = choiceSet(...a);
    if (!set) throw Error("보기를 짤 수 없다");
    const P = (x: Pt) => `$(${ft(x[0])}, ${ft(x[1])})$`;
    const [tA, tB] = [lineText(A), lineText(B)];
    const wrong: Wrong[] = set.map((c) => [P(c.pt), c.why]);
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
