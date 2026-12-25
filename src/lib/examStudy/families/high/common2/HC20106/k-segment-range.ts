/**
 * 6-13 k 꼴 직선이 선분과 만나는 k 의 범위 (심화중 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 E «k 꼴 직선과 선분 — 나타내지 못하는 직선»의 바탕. 판단 둘이 얽힌다: ① 두 끝점을 넣은 좌변의 값이 k 의 일차식이 되고,
 * 직선이 선분과 만나려면 두 값의 곱이 0 이하다 — 두 끝점을 지날 때의 k 가 범위의 끝이다 ② 두 일차식의 k 의 계수(k 가 곱해진
 * 쪽 식에 끝점을 넣은 값)의 부호가 같으면 범위는 두 값 사이, 다르면 바깥이다. 다를 때는 k 가 곱해진 쪽 직선(이 식이 나타내지
 * 못하는 직선)이 선분과 만나, 그 점을 지나는 직선만 빠지며 범위가 두 구간으로 갈린다.
 * 갈래: 사이 / 바깥.
 * 막을 오해(`drop`): 늘 두 값 사이로(바깥 갈래) · 늘 바깥으로(사이 갈래) — 정답과 다르다.
 * 검산(`check`)은 부등식을 풀지 않는다: 두 끝점을 지나는 k 를 구하고, 두 값의 가운데 k 와 두 값 밖의 k 에서 직선이 선분과
 * 만나는지(두 끝점에서 식의 값의 부호)를 유리수로 직접 본다.
 * 같은 수: 두 식의 방향(묶음 E 의 열쇠 `ke:` — 6-14 와 함께 쓴다).
 */
import { E, eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  NORMALS,
  at,
  close,
  denOf,
  dirKey,
  ft,
  kLineText,
  lineText,
  pick,
  poly,
  scrub,
  span,
  type Line,
} from "./kit";
import { num, q as qn, qat, qtex, splitK, type Q, type QPt } from "./read";

const KEY = "k-segment-range";
/** 교점 (p, q) · k 가 없는 쪽 식의 법선 · k 가 곱해진 쪽 식의 법선 · 끝점 A · 끝점 B */
export type KArgs = [
  p: number,
  q: number,
  a: number,
  b: number,
  u: number,
  v: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
];
type Args = KArgs;
const BRANCH = ["두 값 사이", "두 값의 바깥"] as const;

const between = (lo: number, hi: number) => `$${ft(lo)}\\le k\\le ${ft(hi)}$`;
const outside = (lo: number, hi: number) =>
  `$k\\le ${ft(lo)}$ 또는 $k\\ge ${ft(hi)}$`;

export function kParts(...[p, q, a, b, u, v, x1, y1, x2, y2]: Args) {
  const F: Pt = [p, q];
  const A: Line = [a, b, -(a * p + b * q)];
  const B: Line = [u, v, -(u * p + v * q)];
  const P1: Pt = [x1, y1];
  const P2: Pt = [x2, y2];
  const [al1, be1, al2, be2] = [at(A, P1), at(B, P1), at(A, P2), at(B, P2)];
  const k1 = -al1 / be1;
  const k2 = -al2 / be2;
  const [lo, hi] = [Math.min(k1, k2), Math.max(k1, k2)];
  const split = be1 * be2 < 0;
  return { F, A, B, P1, P2, al1, be1, al2, be2, k1, k2, lo, hi, split };
}

export function kBad(...a: Args): string | false {
  const [p, q, n0, n1, m0, m1, x1, y1, x2, y2] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "교점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  if (n0 * m1 - m0 * n1 === 0) return "두 식이 만나지 않는다";
  if (x1 > x2 || (x1 === x2 && y1 >= y2)) return "끝점의 차례를 하나로";
  const { F, A, B, al1, be1, al2, be2, k1, k2 } = kParts(...a);
  if ((x2 - x1) * (F[1] - y1) - (y2 - y1) * (F[0] - x1) === 0)
    return "교점이 선분을 품은 직선 위에 있다";
  if (!be1 || !be2) return "끝점이 k 가 곱해진 쪽 직선 위에 있다";
  if (!al1 || !al2) return "끝점이 k 가 없는 쪽 직선 위에 있다";
  if (!A[2] || !B[2]) return "한 식에 상수항이 없다";
  return (
    ([A, B].some((l) => l.some((c) => Math.abs(c) > 9)) && "상수항이 크다") ||
    (close(k1, k2) && "두 끝점의 k 가 같다") ||
    // 끝점을 지나는 직선이 가로선 · 세로선이면 그 끝점의 한 좌표가 답에 들지 않는다
    ([k1, k2].some(
      (k) => close(A[0] + k * B[0], 0) || close(A[1] + k * B[1], 0),
    ) &&
      "끝점을 지나는 직선이 가로선이나 세로선이다") ||
    (![k1, k2].every((k) => denOf(k) <= 3 && Math.abs(k) <= 6) &&
      "k 가 복잡하다")
  );
}

/** 섞는 수(후보를 고르게 덜어 낸다) */
const mix = (xs: readonly number[]) =>
  xs.reduce((h, x) => Math.imul(h ^ (x + 97), 2654435761) >>> 0, 2166136261);

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const n of NORMALS)
        for (const m of NORMALS) {
          if (n[0] * m[1] - m[0] * n[1] === 0) continue;
          for (const x1 of span(-4, 4))
            for (const y1 of span(-4, 4))
              for (const x2 of span(x1, 4))
                for (const y2 of span(-4, 4)) {
                  const a: Args = [
                    p,
                    q,
                    n[0],
                    n[1],
                    m[0],
                    m[1],
                    x1,
                    y1,
                    x2,
                    y2,
                  ];
                  if (mix(a) % 23) continue;
                  yield a;
                }
        }
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !kBad(...a));
  return (pool = [0, 1].flatMap((s) =>
    pick(
      ok.filter((a) => (kParts(...a).split ? 1 : 0) === s),
      `${KEY}:${BRANCH[s]}`,
      1500,
    ),
  ));
};

export const kSegmentRange = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "k 꼴 직선이 선분과 만나는 k의 값의 범위",
  ability: "understanding",
  plan: "두 끝점을 넣은 좌변의 값을 k의 일차식으로 구해 두 값의 곱이 0 이하인 k를 구하되, 두 일차식의 k의 계수의 부호로 범위가 두 값 사이인지 바깥인지를 가르고, 바깥이면 나타내지 못하는 직선이 선분과 만나 그 점이 빠짐을 본다.",
  why: "두 끝점을 지날 때의 k를 구하는 판단과, 이 식이 나타내지 못하는 직선(k가 곱해진 쪽 직선)이 선분과 만나는지로 범위가 두 값 사이인지 바깥인지를 가르는 판단이 얽힌다.",
  concepts: [2, 3],
  pre: [],
  bundle: "k 꼴 직선과 선분",
  prompt: `두 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$에 대하여 직선 $@=0$이 선분 $\\overline{\\mathrm{AB}}$와 만나도록 하는 실수 $k$의 값의 범위를 구하시오.`,
  args: [],
  more: {
    domain:
      "교점은 좌표가 0 이 아니고 절댓값이 서로 다른 -3 ~ 3 의 정수. 두 식은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수. 끝점은 -4 ~ 4 의 정수",
    when: "두 식이 한 점에서 만난다. 끝점은 두 식 어느 직선 위에도 있지 않고, 교점은 선분을 품은 직선 위에 있지 않다. 두 끝점을 지날 때의 k 는 서로 다르고 분모 3 이하 · 절댓값 6 이하.",
    branch: BRANCH.join(" / "),
    load: "두 식의 계수 절댓값 9 이하, k 는 분모 3 이하 · 절댓값 6 이하",
    each: all,
    test: (...a) => kBad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = kParts(...a);
      return [`ke:${dirKey([A, B])}`];
    },
    count: 6,
    drop: (...a) => {
      const { lo, hi, split } = kParts(...a);
      return split ? between(lo, hi) : outside(lo, hi);
    },
    audit(...a) {
      // 다른 길: 나타내지 못하는 직선이 선분과 만나는지를 그 직선과 선분의 교점으로 본다
      const { B, P1, P2, split } = kParts(...a);
      const crosses = at(B, P1) * at(B, P2) < 0;
      return crosses === split
        ? false
        : "나타내지 못하는 직선과 선분의 만남이 갈래와 다르다";
    },
  },
  make(...a) {
    if (kBad(...a)) throw Error("성립하지 않는 조건");
    const { A, B, P1, P2, al1, be1, al2, be2, k1, k2, lo, hi, split } = kParts(
      ...a,
    );
    const [tA, tB] = [lineText(A), lineText(B)];
    const lin = (al: number, be: number) =>
      poly([
        [be, "k"],
        [al, ""],
      ]);
    const [f1, f2] = [lin(al1, be1), lin(al2, be2)];
    const answer = split ? outside(lo, hi) : between(lo, hi);
    const sign = (v: number) => (v > 0 ? "양수" : "음수");
    return scrub({
      branch: BRANCH[split ? 1 : 0]!,
      slots: [ft(P1[0]), ft(P1[1]), ft(P2[0]), ft(P2[1]), kLineText(A, B)],
      answer,
      steps: [
        `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이다.`,
        `좌변에 점 $\\mathrm{A}$를 넣으면 $${f1}$, 점 $\\mathrm{B}$를 넣으면 $${f2}$이다. 직선이 선분 $\\overline{\\mathrm{AB}}$와 만나려면 두 값의 부호가 다르거나 어느 하나가 $0$이어야 하므로 $(${f1})(${f2})\\le 0$이다.`,
        `직선은 $k=${ft(k1)}$일 때 점 $\\mathrm{A}$를, $k=${ft(k2)}$일 때 점 $\\mathrm{B}$를 지난다. 두 일차식의 $k$의 계수 $${ft(be1)}$, $${ft(be2)}$${
          split
            ? `는 부호가 다르므로 부등식의 해는 두 값의 바깥이다.`
            : `는 모두 ${sign(be1)}이므로 부등식의 해는 두 값 사이이다.`
        }`,
        split
          ? `두 끝점이 직선 $${tB}=0$의 서로 다른 쪽에 있어 이 직선이 선분과 만난다. 이 직선은 주어진 식으로 나타낼 수 없으므로, 그 만나는 점을 지나는 직선만 빠지고 범위는 두 구간으로 갈린다.`
          : `두 끝점이 직선 $${tB}=0$의 같은 쪽에 있어 이 직선은 선분과 만나지 않는다. 그래서 선분과 만나는 직선은 모두 주어진 식으로 나타난다.`,
        `따라서 ${answer}이다.`,
      ],
    });
  },
  check([x1, y1, x2, y2, text]) {
    const [A, B] = splitK(text!);
    const P1: QPt = [num(x1!), num(y1!)];
    const P2: QPt = [num(x2!), num(y2!)];
    const zero = qn(0);
    // 끝점을 지나는 k: A(P) + k B(P) = 0
    const root = (P: QPt) => qat(A, P).neg().div(qat(B, P));
    const [r1, r2] = [root(P1), root(P2)];
    const [lo, hi] = r1.cmp(r2) <= 0 ? [r1, r2] : [r2, r1];
    const meets = (k: Q) => {
      const f = (P: QPt) => qat(A, P).add(k.mul(qat(B, P)));
      return f(P1).mul(f(P2)).cmp(zero) <= 0;
    };
    const mid = lo.add(hi).div(qn(2));
    const outer = !meets(mid) && meets(hi.add(qn(1))) && meets(lo.sub(qn(1)));
    if (
      !outer &&
      !(meets(mid) && !meets(hi.add(qn(1))) && !meets(lo.sub(qn(1))))
    )
      throw Error("범위가 두 값 사이도 바깥도 아닙니다.");
    const answer = outer
      ? `$k\\le ${qtex(lo)}$ 또는 $k\\ge ${qtex(hi)}$`
      : `$${qtex(lo)}\\le k\\le ${qtex(hi)}$`;
    // 해설이 적는 두 일차식(끝점을 넣은 좌변)
    const lin = (P: QPt) => E(`(${qtex(qat(B, P))})k+(${qtex(qat(A, P))})`);
    return res(answer, [eq("k", r1), eq("k", r2)], lin(P1), lin(P2));
  },
});
