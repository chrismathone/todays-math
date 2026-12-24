/**
 * 6-1 두 직선의 교점과 한 점을 지나는 직선의 y절편 (기본 · 객관식 · 그림 없음). 설계 `high-common2-hc20106-design-20261225.md` §2.
 *
 * 판단 하나: 교점을 지나는 직선을 정한다 — 교점이 정수면 두 식을 연립해 교점을 구하고 두 점을 지나는 직선으로, 교점이 정수가
 * 아니면 교점을 지나는 직선을 $(L_1)+k(L_2)=0$ 으로 놓고 점을 넣어 k 를 구한다.
 * 막을 오해: 교점이 정수면 교점의 x, y 좌표를 맞바꿈, 교점이 정수가 아니면 점을 넣은 식에서 k 의 부호를 반대로 구함 — 그 값이
 * 모든 문항에서 보기에 있고 정답과 다르다(`test`). 정답이 정수라 분모가 3 을 넘는 오답은 보기로 쓰지 않는다.
 * 같은 수: 교점 Q 와 점 P 의 배치를 원점을 고정한 축 뒤집기와 배수로 맞춘 열쇠(y절편은 x 를 뒤집어도 그대로 · y 를 뒤집으면
 * 부호만). 한 유형 안에서 두 직선의 기울기 짝과 교점은 한 번씩(`twin`).
 */
import { need, res } from "../../check";
import { seat, signSafe } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  FLIPS,
  NORMALS,
  SLIP,
  at,
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  interleave,
  isInt,
  lineText,
  meet,
  norm,
  overlapKeys,
  pick,
  placeKey,
  plus,
  pointSlopeText,
  poly,
  samePt,
  scrub,
  slopeOf,
  span,
  through,
  throughOrNull,
  timesText,
  wr,
  xIntOf,
  yIntOf,
  type Line,
} from "./kit";
import { R, lineOf, num, qmeet, qthrough, qyint } from "./read";

const KEY = "meet-point-intercept";
type Args = [
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  px: number,
  py: number,
];

/** 문항에 쓰는 값: 교점 · 구하는 직선 · k · 오답 */
function solve(...[a1, b1, c1, a2, b2, c2, px, py]: Args) {
  const L1: Line = [a1, b1, c1];
  const L2: Line = [a2, b2, c2];
  const Q = meet(L1, L2);
  const Pp: Pt = [px, py];
  if (!Q || samePt(Q, Pp) || close(Q[0], px)) return null;
  const M = through(Q, Pp);
  const [v1, v2] = [at(L1, Pp), at(L2, Pp)];
  if (close(v1, 0) || close(v2, 0)) return null;
  const k = -v1 / v2;
  const ans = yIntOf(M);
  const fraction = !isInt(Q[0]) || !isInt(Q[1]);
  // 오답: 값 · 까닭(설명대로 끝까지 계산한 값)
  const wrong: { v: number; why: string }[] = [];
  const put = (v: number, why: () => string) => {
    if (Number.isFinite(v)) wrong.push({ v, why: why() });
  };
  // 막을 오해: 교점이 정수면 교점의 두 좌표를 맞바꿈, 아니면 점을 넣은 식에서 k 의 부호를 반대로 구함(교점을 구하지 않는 길)
  const swap: Pt = [Q[1], Q[0]];
  const swapLine =
    fraction || samePt(swap, Pp) || close(swap[0], px)
      ? null
      : through(swap, Pp);
  const swapped = swapLine ? yIntOf(swapLine) : NaN;
  put(
    swapped,
    () =>
      `교점의 $x$좌표와 $y$좌표를 맞바꾸어 점 $(${ft(swap[0])}, ${ft(swap[1])})$과 점 $(${px}, ${py})$을 지나는 직선의 $y$절편을 구했다.`,
  );
  const raw = plus(L1, L2, -k);
  const flipped =
    close(raw[0], 0) && close(raw[1], 0) ? NaN : yIntOf(norm(raw));
  const family = `$(${lineText(L1)})+k(${lineText(L2)})=0$`;
  put(
    flipped,
    () =>
      `${family}에 점 $(${px}, ${py})$을 넣은 식 $${poly([
        [v1, ""],
        [v2, "k"],
      ])}=0$에서 $k$의 부호를 반대로 하여 $k=${ft(-k)}$로 놓고 직선 $${lineText(norm(raw))}=0$의 $y$절편을 구했다.`,
  );
  const miss = fraction ? flipped : swapped;
  put(
    xIntOf(M),
    () => `구한 직선 $${lineText(M)}=0$의 $x$절편 $${ft(xIntOf(M))}$을 답했다.`,
  );
  put(
    slopeOf(M),
    () =>
      `구한 직선 $${lineText(M)}=0$의 기울기 $${ft(slopeOf(M))}$를 $y$절편으로 답했다.`,
  );
  const inv = SLIP.invSlope(Q, Pp);
  if (inv !== null)
    put(
      py - inv * px,
      () =>
        `교점 $(${ft(Q[0])}, ${ft(Q[1])})$과 점 $(${px}, ${py})$의 $x$좌표의 차를 $y$좌표의 차로 나눈 $${ft(inv)}$을 기울기로 놓고 $y$절편을 구했다.`,
    );
  // 정답이 정수이므로 분모가 큰 오답은 계산하지 않고 지워진다 — 분모 3 이하만 보기로 쓴다.
  const seen = new Set<string>([ft(ans)]);
  const distinct = wrong.filter(
    (w) =>
      denOf(w.v) <= 3 &&
      Math.abs(w.v) <= 15 &&
      !seen.has(ft(w.v)) &&
      seen.add(ft(w.v)),
  );
  // 흔한 실수(총괄 결정 5): 교점 맞바꿈 · 점의 부호 · 기울기 뒤집음 · k 를 첫째 식에 곱함 · 상수항에 k 를 곱하지 않음
  const yOf = (l: Line | null) =>
    l && !close(l[1], 0) ? -l[2] / l[1] : NaN;
  const traps = [
    yOf(throughOrNull(SLIP.swap(Q), Pp)),
    ...SLIP.signs(Pp).map((r) => yOf(throughOrNull(Q, r))),
    inv === null ? NaN : py - inv * px,
    yOf(SLIP.kOnFirst(L1, L2, k)),
    yOf(SLIP.kNotOnConst(L1, L2, k)),
  ];
  return { L1, L2, Q, Pp, M, k, v1, v2, ans, fraction, swapped, miss, distinct, traps };
}

function bad(...a: Args): string | false {
  const s = solve(...a);
  if (!s) return "교점이 없거나 점이 교점 · 두 직선 위에 있거나 세로선이다";
  const { Q, M, k, ans, fraction, miss, distinct, traps } = s;
  return (
    (traps.some((t) => close(t, ans)) && "흔한 실수대로 풀어도 정답이다") ||
    (close(Q[0] + s.Pp[0], 0) &&
      "두 점의 x좌표의 합이 0 이라 y절편이 두 y좌표의 평균이다") ||
    (!Number.isFinite(ans) && "y절편이 없다") ||
    (!isInt(ans) && "y절편이 정수가 아니다") ||
    (Math.abs(ans) > 10 && "y절편이 크다") ||
    (close(ans, 0) && "직선이 원점을 지난다") ||
    (!Number.isFinite(slopeOf(M)) && "세로선") ||
    (denOf(slopeOf(M)) > 3 && "기울기의 분모가 크다") ||
    (M.some((v) => Math.abs(v) > 15) && "구한 직선의 계수가 크다") ||
    (!fraction && (Q.some((v) => Math.abs(v) > 4) || Q.some((v) => v === 0)) &&
      "교점이 축 위에 있거나 멀다") ||
    (fraction && (!isInt(k) || Math.abs(k) > 3) && "k 가 작은 정수가 아니다") ||
    (fraction && Q.some((v) => Math.abs(v) > 5) && "교점이 멀다") ||
    (fraction && Q.some((v) => close(v, 0)) &&
      "교점이 축 위에 있어 한 문자의 계수를 바꾸어도 교점이 그대로다") ||
    (fraction && Q.some((v) => denOf(v) > 7) && "교점의 분모가 크다") ||
    (!Number.isFinite(miss) && "막을 오해로 직선을 정할 수 없다") ||
    (close(miss, ans) && "막을 오해대로 풀어도 정답이다") ||
    (!distinct.some((w) => close(w.v, miss)) && "막을 오해의 값이 보기에 없다") ||
    (distinct.length < 4 && "서로 다른 오답이 넷이 안 된다")
  );
}

function* candidates(): Generator<Args> {
  const R2 = span(-4, 4);
  // 교점이 정수: 교점과 두 기울기를 고르고 상수항을 정한다.
  for (let i = 0; i < NORMALS.length; i++)
    for (let j = i + 1; j < NORMALS.length; j++)
      for (const qx of span(-3, 3))
        for (const qy of span(-3, 3)) {
          if (!qx || !qy) continue;
          const [n1, n2] = [NORMALS[i], NORMALS[j]];
          const c1 = -(n1[0] * qx + n1[1] * qy);
          const c2 = -(n2[0] * qx + n2[1] * qy);
          if (Math.abs(c1) > 9 || Math.abs(c2) > 9 || !c1 || !c2) continue;
          for (const px of R2)
            for (const py of R2) {
              if (px === qx) continue;
              yield [n1[0], n1[1], c1, n2[0], n2[1], c2, px, py];
            }
        }
}
function* fractions(): Generator<Args> {
  const R2 = span(-4, 4);
  const C = span(-7, 7).filter((c) => c);
  for (let i = 0; i < NORMALS.length; i++)
    for (let j = 0; j < NORMALS.length; j++) {
      if (i === j) continue;
      const [n1, n2] = [NORMALS[i], NORMALS[j]];
      const det = n1[0] * n2[1] - n2[0] * n1[1];
      if (!det || Math.abs(det) === 1) continue;
      for (const c1 of C)
        for (const c2 of C) {
          const Q = meet([n1[0], n1[1], c1], [n2[0], n2[1], c2])!;
          if (isInt(Q[0]) && isInt(Q[1])) continue;
          if (Q.some((v) => Math.abs(v) > 5)) continue;
          for (const px of R2)
            for (const py of R2) {
              const v1 = n1[0] * px + n1[1] * py + c1;
              const v2 = n2[0] * px + n2[1] * py + c2;
              if (!v1 || !v2 || v1 % v2 !== 0 || Math.abs(v1 / v2) > 3)
                continue;
              yield [n1[0], n1[1], c1, n2[0], n2[1], c2, px, py];
            }
        }
    }
}
const cheap = (a: Args) => {
  const s = solve(...a);
  return !!s && isInt(s.ans) && !close(s.ans, 0) && Math.abs(s.ans) <= 10;
};
let pool: Args[] | undefined;
/** 주어진 점의 x좌표가 양수인 것과 음수인 것을 번갈아 둔다(검토 11 — 열 문항이 모두 음수였다). */
const mixed = (list: Args[], salt: string) =>
  interleave(
    pick(list.filter((a) => a[6] > 0), `${salt}:양`, 750),
    pick(list.filter((a) => a[6] < 0), `${salt}:음`, 750),
  );
const all = () =>
  (pool ??= [
    ...mixed([...candidates()].filter(cheap), `${KEY}:정수`),
    ...mixed([...fractions()].filter(cheap), `${KEY}:분수`),
  ]);

const prompt = `두 직선 $@=0$, $@=0$의 교점과 점 $(@, @)$을 지나는 직선의 $y$절편은?`;

export const meetPointIntercept = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "두 직선의 교점과 한 점을 지나는 직선의 y절편",
  ability: "calculation",
  plan: "두 직선의 교점을 연립방정식으로 구하거나, 교점을 지나는 직선을 첫째 식과 둘째 식의 k배의 합이 0인 꼴로 놓고 주어진 점을 넣어 k를 구한 뒤 직선의 y절편을 읽는다.",
  why: "두 직선의 교점을 지나는 직선을 정하는 한 번의 판단이다. 교점이 정수가 아니면 교점을 지나는 직선의 꼴에 점을 넣어 k 를 구하는 편이 간단하다.",
  concepts: [1, 2],
  pre: [],
  bundle: "교점을 지나는 직선",
  prompt,
  args: [],
  more: {
    domain:
      "두 직선은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수, 상수항은 절댓값 9 이하. 점은 -4 ~ 4 의 정수 좌표",
    when: "두 직선이 한 점에서 만나고, 주어진 점이 교점도 두 직선 위의 점도 아니며, 구하는 직선이 x=c 꼴이 아니다. y절편은 0 이 아닌 정수.",
    branch: "교점이 정수(연립) / 교점이 정수가 아님(교점을 지나는 직선의 꼴)",
    load: "y절편의 절댓값 10 이하, 기울기의 분모 3 이하, 교점이 정수가 아니면 k 는 절댓값 3 이하의 정수",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => {
      const s = solve(...a)!;
      return [`d:${dirKey([s.L1, s.L2])}`, `q:${ft(s.Q[0])},${ft(s.Q[1])}`];
    },
    same: (...a) => {
      const s = solve(...a)!;
      return [`qp:${placeKey([s.Q, s.Pp], FLIPS)}`, ...overlapKeys(1, s.L1, s.L2, s.M)];
    },
    count: 10,
    drop: (...a) => `$${ft(solve(...a)!.miss)}$`,
    audit(...a) {
      const s = solve(...a)!;
      // 다른 길: (L1)+k(L2)=0 에 점을 넣은 직선의 y절편 = 두 점을 지나는 직선의 y절편
      const F = plus(s.L1, s.L2, s.k);
      if (!close(-F[2] / F[1], s.ans)) return "k 꼴로 구한 y절편이 다르다";
      // 막을 오해를 다른 길로: 맞바꾼 교점 (q, p) 과 점을 지나는 직선의 y절편 = py − (기울기)·px,
      // k 의 부호를 반대로 한 직선의 y절편 = −(c1 − k·c2)/(b1 − k·b2)
      const again = s.fraction
        ? -(s.L1[2] - s.k * s.L2[2]) / (s.L1[1] - s.k * s.L2[1])
        : a[7] -
          ((a[7] - s.Q[0]) / (a[6] - s.Q[1])) * a[6];
      if (!close(again, s.miss)) return "막을 오해의 값을 다시 구한 값이 다르다";
      return false;
    },
  },
  make(...a) {
    const s = solve(...a);
    if (!s) throw Error("성립하지 않는 조건");
    const [px, py] = s.Pp;
    const [qx, qy] = s.Q;
    const m = slopeOf(s.M);
    const tail = `곧 $y=${poly([
      [m, "x"],
      [s.ans, ""],
    ])}$이므로 구하는 $y$절편은 $${ft(s.ans)}$이다.`;
    const steps = s.fraction
      ? [
          `두 직선의 교점을 지나는 직선 가운데 직선 $${lineText(s.L2)}=0$이 아닌 것은 실수 $k$에 대하여 $(${lineText(s.L1)})+k(${lineText(s.L2)})=0$으로 나타낼 수 있다. 점 $(${px}, ${py})$은 직선 $${lineText(s.L2)}=0$ 위에 있지 않으므로 구하는 직선도 이 꼴이다.`,
          `$(${lineText(s.L1)})+k(${lineText(s.L2)})=0$에 $x=${px}$, $y=${py}$를 넣으면 $${poly([
            [s.v1, ""],
            [s.v2, "k"],
          ])}=0$이므로 $k=${ft(s.k)}$이다.`,
          `$k=${ft(s.k)}$를 넣어 정리하면 $(${lineText(s.L1)})${timesText(s.k, lineText(s.L2))}=0$에서 $${lineText(s.M)}=0$, ${tail}`,
        ]
      : [
          `두 식 $${lineText(s.L1)}=0$, $${lineText(s.L2)}=0$을 연립한다. ${eliminate(s.L1, s.L2)} 곧 두 직선의 교점은 $(${ft(qx)}, ${ft(qy)})$이다.`,
          `두 점 $(${ft(qx)}, ${ft(qy)})$, $(${px}, ${py})$을 지나는 직선의 기울기는 $\\dfrac{${py}-${wr(qy)}}{${px}-${wr(qx)}}=${ft(m)}$이다.`,
          `이 직선의 방정식은 $${pointSlopeText(s.Pp, m)}$, ${tail}`,
        ];
    const wrong: Wrong[] = s.distinct.map((w) => [`$${ft(w.v)}$`, w.why]);
    return scrub(
      signSafe(
        {
          branch: s.fraction
            ? "교점이 정수가 아님(교점을 지나는 직선의 꼴)"
            : "교점이 정수(연립)",
          slots: [lineText(s.L1), lineText(s.L2), px, py],
          answer: `$${ft(s.ans)}$`,
          steps,
          wrong,
        },
        seat(a),
      ),
    );
  },
  check([l1, l2, px, py]) {
    const [L1, L2] = [lineOf(l1), lineOf(l2)];
    const Q = qmeet(L1, L2);
    const Pp = [num(px), num(py)] as const;
    need(!(Q[0].eq(Pp[0]) && Q[1].eq(Pp[1])), "점이 교점입니다.");
    return res(R(qyint(qthrough(Q, Pp))));
  },
});
