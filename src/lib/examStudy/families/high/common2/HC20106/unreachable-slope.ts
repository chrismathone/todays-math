/**
 * 6-5 k 꼴의 직선의 기울기(또는 y절편)가 될 수 없는 값 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «나타낼 수 없는 직선». 판단 둘: ① 묻는 값을 m(또는 t)이라 놓고 k 에 대한 일차방정식으로 바꾼다 ② k 의 계수가 0 이 되는
 * 값에서만 k 가 없다(그 값은 나타낼 수 없는 직선의 기울기 · y절편이다). 구한 k 에서 식이 직선이고 묻는 값이 정해지는지도 본다.
 * 갈래: 기울기를 묻는다 / y절편을 묻는다. 설계의 «나타낼 수 없는 직선이 수평(기울기 0)» 갈래는 답 0 이 발문의 «=0» 과 겹쳐
 * (`echoes`) 설 수 없어 y절편으로 바꿨다. 나타낼 수 없는 직선은 기울어진 직선이다.
 * 막을 오해(`drop`): k=0 의 직선(k 가 없는 쪽 식)의 기울기 · y절편을 답함 — 모든 문항에서 정답과 다르다.
 * 같은 수: 6-4 와 같은 열쇠(두 식의 방향) — 6-4 와 같은 식의 짝은 고르지 않는다.
 */
import { E, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  NORMALS,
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
import { qtex, splitK } from "./read";

const KEY = "unreachable-slope";
/** 교점 · 두 식의 법선 · 묻는 것(0 기울기, 1 y절편) */
type Args = [p: number, q: number, a: number, b: number, u: number, v: number, form: number];
const BRANCH = ["기울기를 묻는다", "y절편을 묻는다"] as const;

function parts(...[p, q, a, b, u, v, form]: Args) {
  const F: Pt = [p, q];
  const A: Line = [a, b, -(a * p + b * q)];
  const B: Line = [u, v, -(u * p + v * q)];
  // 묻는 자리: 기울기는 x 의 계수, y절편은 상수항(둘 다 y 의 계수로 나눈다)
  const i = form ? 2 : 0;
  const ans = -B[i] / B[1];
  const drop = -A[i] / A[1];
  // 답에서 남는 수 A[i] + A[1]·ans (0 이 아니어야 k 가 없다)
  const rest = A[i] + A[1] * ans;
  // y 의 계수가 0 이 되는 k 와 그때 묻는 자리의 계수
  const ky = -A[1] / B[1];
  const atKy = A[i] + ky * B[i];
  return { F, A, B, i, ans, drop, rest, ky, atKy };
}

function bad(...a: Args): string | false {
  const [p, q, n0, n1, m0, m1] = a;
  if (!p || !q) return "교점이 축 위에 있다";
  if (!n1 || !m1) return "수직인 직선이 있다";
  if (n0 * m1 - m0 * n1 === 0) return "두 식이 만나지 않는다";
  const { A, B, ans, drop, rest, atKy } = parts(...a);
  return (
    ((!A[2] || !B[2]) && "한 식에 상수항이 없다") ||
    ([A, B].some((l) => l.some((c) => Math.abs(c) > 9)) && "상수항이 크다") ||
    (close(rest, 0) && "모든 값이 나온다") ||
    (close(atKy, 0) && "y 의 계수가 0 이 되는 k 에서 묻는 자리도 0 이다") ||
    (close(drop, ans) && "k=0 의 직선의 값이 정답이다") ||
    // 재검토 1: 정답이 «y 의 계수가 0 이 되는 k» 와 같으면 그 k 를 답으로 적어도 맞는다
    (close(ans, parts(...a).ky) && "정답이 y 의 계수가 0 이 되는 k 와 같다") ||
    (close(ans, 0) && "답이 0 이다") ||
    (denOf(ans) > 3 && "답의 분모가 크다")
  );
}

function* candidates(): Generator<Args> {
  for (const form of [0, 1])
    for (const p of span(-3, 3))
      for (const q of span(-3, 3)) {
        if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
        for (const n of NORMALS)
          for (const m of NORMALS) {
            if (n[0] * m[1] - m[0] * n[1] === 0) continue;
            yield [p, q, n[0], n[1], m[0], m[1], form];
          }
      }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [
    ...pick(ok.filter((a) => !a[6]), `${KEY}:기울기`, 1500),
    ...pick(ok.filter((a) => a[6]), `${KEY}:y절편`, 1500),
  ]);
};

export const unreachableSlope = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "k 꼴의 직선의 기울기나 y절편이 될 수 없는 값",
  ability: "understanding",
  plan: "묻는 값을 문자로 놓아 k에 대한 일차방정식으로 바꾸고, k의 계수가 0이 되어 k가 없는 값을 찾는다.",
  why: "기울기나 y절편의 조건을 k에 대한 방정식으로 바꾸는 판단과, 해가 없는 경우를 고르는 판단이 든다.",
  concepts: [2],
  pre: [],
  bundle: "나타낼 수 없는 직선",
  prompt: [
    `$k$의 값이 실수 전체에서 변할 때, 직선 $@=0$의 기울기가 될 수 없는 값을 구하시오.`,
    `$k$의 값이 실수 전체에서 변할 때, 직선 $@=0$의 $y$절편이 될 수 없는 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "교점은 좌표가 0 이 아니고 절댓값이 서로 다른 -3 ~ 3 의 정수. 두 식은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수",
    when: "두 식이 한 점에서 만나 k 가 어떤 값이어도 x, y 의 계수가 함께 0 이 되지 않는다. y 의 계수가 0 이 되는 k 에서 (y절편을 물으면) 상수항이 0 이 아니다. 답은 0 이 아니다(발문의 «=0» 과 겹친다).",
    branch: BRANCH.join(" / "),
    load: "상수항의 절댓값 9 이하, 답의 분모 3 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = parts(...a);
      return [`nr:${dirKey([A, B])}`];
    },
    count: 8,
    drop: (...a) => `$${ft(parts(...a).drop)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const { A, B, i, ans, rest, ky, atKy } = parts(...a);
    const form = a[6];
    const [tA, tB] = [lineText(A), lineText(B)];
    const s = form ? "t" : "m";
    const whatI = form ? "$y$절편이" : "기울기가";
    const whatE = form ? "$y$절편은" : "기울기는";
    const part = (j: number, w: string) =>
      poly([
        [B[j], w],
        [A[j], ""],
      ]);
    const Y = part(1, "k");
    const N = part(i, "k");
    const kCoef = poly([
      [B[1], s],
      [B[i], ""],
    ]);
    const tail = poly([
      [A[1], s],
      [A[i], ""],
    ]);
    return scrub({
      branch: BRANCH[form],
      form,
      slots: [kLineText(A, B)],
      answer: `$${ft(ans)}$`,
      steps: [
        `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이고, ${form ? "상수항" : "$x$의 계수"}는 $${N}$, $y$의 계수는 $${Y}$이다.`,
        `$y$의 계수가 $0$이 되는 $k=${ft(ky)}$에서는 ${form ? "상수항" : "$x$의 계수"}가 $${ft(atKy)}$이므로 ${whatI} 없다. 그 밖의 $k$에서 ${whatE} $-\\dfrac{${N}}{${Y}}$이다.`,
        `${whatI} $${s}$가 되려면 $${N}=-${s}(${Y})$, 곧 $(${kCoef})k+(${tail})=0$이어야 한다. $k$의 계수 $${kCoef}$가 $0$이 아니면 $k$가 하나로 정해지고, 그 $k$는 $${ft(ky)}$가 아니다($k=${ft(ky)}$이면 좌변은 $${ft(atKy)}$, 우변은 $0$이다).`,
        `$${s}=${ft(ans)}$이면 $k$의 계수가 $0$이고 남는 항 $${tail}$의 값이 $${ft(rest)}$이므로 이 식을 만족하는 $k$가 없다.`,
        `따라서 ${whatI} 될 수 없는 값은 $${ft(ans)}$이다.`,
      ],
    });
  },
  check([text], form) {
    const [A, B] = splitK(text);
    const i = form ? 2 : 0;
    // 묻는 값 s 가 되는 k: (B_i + s·B_1)k + (A_i + s·A_1) = 0. k 의 계수가 0 인 s 에서 남는 항이 0 이 아니어야 해가 없다.
    const s = B[i].neg().div(B[1]);
    const rest = A[i].add(s.mul(A[1]));
    if (rest.eq(s.sub(s))) throw Error("모든 값이 나옵니다.");
    // 기울기는 상수항에 닿지 않는다. 해설 첫 줄이 발문의 식을 k 에 대하여 바르게 옮겼는지를 중간값으로 견준다.
    return res(`$${qtex(s)}$`, E(text));
  },
});
