/**
 * 6-21 k 꼴 직선에 대한 참 · 거짓 (심화하 · 객관식 <보기> · 그림 없음). 설계 §2.
 *
 * 보기 셋이 저마다 다른 판단을 묻는다:
 * - ㄱ 정점: k 에 대하여 정리해 두 식을 연립한 교점이 k 의 값에 관계없이 지나는 점이다. 거짓 보기는 교점의 두 좌표를 맞바꾼
 *   점 · 부호를 바꾼 점(그 실수를 그대로 옮긴 것).
 * - ㄴ 나타낼 수 없는 직선: (A)+k(B)=0 은 교점을 지나는 직선 가운데 B=0 만 나타내지 못한다. 거짓 보기는 A=0(k=0 의 직선 —
 *   설계의 막을 오해 «나타낼 수 없는 직선을 k=0 의 직선으로»).
 * - ㄷ 기울기가 없는 k: y 의 계수가 0 이 되는 k 에서 직선은 x=c 꼴이다. 거짓 보기는 x 의 계수가 0 이 되는 k(그때는 y=c 꼴 —
 *   기울기가 0).
 * 갈래: 옳은 것이 하나 / 둘 이상(셋 다 옳은 것 포함). 옳은 것이 없는 것은 두지 않는다.
 * 오답 설명: 그 번호가 되는 데 필요한 잘못을 모두 적는다(HC20205 의 `boxes`).
 * 보기: 한 군데만 틀린 학생이 고를 번호 셋을 늘 보기에 둔다(총괄 HC20106e 6 — 셋을 다 틀려야 고르는 번호가 보기에 있고
 * 한 군데만 틀린 번호가 빠져 있었다). 넷째 오답은 `boxes` 의 차례대로.
 * 검산(`check`)은 보기마다 따로 판정한다: ㄱ 점을 넣은 두 식의 값이 모두 0 · ㄴ 그 직선이 교점을 지나고 B=0 과 같은 직선이 아니면
 * 나타낼 수 있다 · ㄷ 그 k 에서 y 의 계수가 0 이고 x 의 계수가 0 이 아니다.
 * 같은 수: 두 식의 방향(6-4 의 열쇠 `nr:` 를 함께 쓴다 — 같은 식이면 ㄴ 이 6-4 의 판단과 같다).
 */
import { E, need, res } from "../../check";
import { seat } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import { boxes } from "../HC20205/boxes";

/** 보기의 차례(지면은 이 차례로 선다) */
const ORDER = ["ㄱ", "ㄴ", "ㄷ", "ㄱ, ㄴ", "ㄱ, ㄷ", "ㄴ, ㄷ", "ㄱ, ㄴ, ㄷ"];
/**
 * `boxes` 의 오답 가운데 지면에 나갈 넷을 앞에 둔다: 한 군데만 뒤집은 번호(옳은 것이 하나면 둘 — «없음»은 보기가 아니다)를 모두
 * 넣고, 남은 자리는 정답 번호가 `target`(0 ~ 4)에 가장 가깝게 서는 것으로 채운다.
 */
function oneFlipFirst(
  ok: readonly boolean[],
  why: readonly string[],
  target: number,
) {
  const b = boxes(ok, why);
  const rows = b.wrong.map((w, i) => ({ w, one: b.flips[i]!.length === 1 }));
  const one = rows.filter((r) => r.one);
  const rest = rows.filter((r) => !r.one);
  const at = (t: string) => ORDER.indexOf(t);
  const rank = (chosen: readonly { w: readonly [string, string] }[]) =>
    [b.answer, ...chosen.map((r) => r.w[0])]
      .sort((x, y) => at(x) - at(y))
      .indexOf(b.answer);
  let best: typeof rows | undefined;
  const need = 4 - one.length;
  const pickFrom = (from: number, got: typeof rows) => {
    if (got.length === need) {
      const chosen = [...one, ...got];
      if (
        !best ||
        Math.abs(rank(chosen) - target) < Math.abs(rank(best) - target)
      )
        best = chosen;
      return;
    }
    for (let k = from; k < rest.length; k += 1)
      pickFrom(k + 1, [...got, rest[k]!]);
  };
  pickFrom(0, []);
  const chosen = best ?? one;
  return {
    answer: b.answer,
    wrong: [...chosen, ...rows.filter((r) => !chosen.includes(r))].map(
      (r) => r.w,
    ),
    /** 앞의 넷에 한 군데만 뒤집은 번호가 다 드는가 */
    held: one.length >= 2 && chosen.length === 4,
  };
}

import {
  NORMALS,
  at,
  close,
  dirKey,
  ft,
  isInt,
  kLineText,
  lineText,
  norm,
  pick,
  plus,
  poly,
  scrub,
  span,
  type Line,
} from "./kit";
import {
  lineOf,
  num,
  q as qn,
  qlineEq,
  qmeet,
  splitK,
  type QLine,
} from "./read";

const KEY = "k-line-statements";
/** 교점 (p, q) · k 가 없는 쪽 식의 법선 · k 가 곱해진 쪽 식의 법선 · ㄱ ㄴ ㄷ 의 참(1) · 거짓(0) · ㄱ 의 거짓 꼴(0 맞바꿈 · 1 부호) */
type Args = [
  p: number,
  q: number,
  a: number,
  b: number,
  u: number,
  v: number,
  t1: number,
  t2: number,
  t3: number,
  f: number,
];
const BRANCH = ["옳은 것이 하나", "옳은 것이 둘 이상"] as const;
const L = ["ㄱ", "ㄴ", "ㄷ"] as const;

function parts(...[p, q, a, b, u, v, t1, t2, t3, f]: Args) {
  const F: Pt = [p, q];
  const A: Line = [a, b, -(a * p + b * q)];
  const B: Line = [u, v, -(u * p + v * q)];
  const ky = -b / v;
  const kx = -a / u;
  const point: Pt = t1 ? F : f ? [-p, -q] : [q, p];
  const shown: Line = t2 ? norm(B) : norm(A);
  const c = t3 ? ky : kx;
  const at3 = norm(plus(A, B, c));
  return { F, A, B, ky, kx, point, shown, c, at3, ok: [!!t1, !!t2, !!t3] };
}

function bad(...a: Args): string | false {
  const [p, q, n0, n1, m0, m1, t1, t2, t3] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "교점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  if (n0 * m1 - m0 * n1 === 0) return "두 식이 만나지 않는다";
  if (!t1 && !t2 && !t3) return "옳은 것이 없다";
  const { A, B, ky, kx, point } = parts(...a);
  return (
    ([A, B].some((l) => l.some((c) => Math.abs(c) > 9)) && "상수항이 크다") ||
    (!A[2] || !B[2] ? "한 식에 상수항이 없다" : false) ||
    ([ky, kx].some((k) => !isInt(k * 3) || close(k, 0)) &&
      "기울기가 없어지는 k 가 복잡하다") ||
    (!t1 &&
      close(at(A, point), 0) &&
      "거짓 점이 k 가 없는 쪽 직선 위에 있다") ||
    (!t1 && close(at(B, point), 0) && "거짓 점이 k 가 곱해진 쪽 직선 위에 있다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const n of NORMALS)
        for (const m of NORMALS) {
          if (n[0] * m[1] - m[0] * n[1] === 0) continue;
          for (let mask = 1; mask < 8; mask++)
            for (const f of [0, 1]) {
              const t = [mask & 1, (mask >> 1) & 1, (mask >> 2) & 1];
              if (t[0] && f) continue;
              yield [p, q, n[0], n[1], m[0], m[1], t[0]!, t[1]!, t[2]!, f];
            }
        }
    }
}
/**
 * 검토를 지난 여덟의 조건(총괄 HC20106e 6 — 보기만 바꾼다). 처음에는 후보를 갈래마다 씨앗으로 섞어 골랐다(183f1780e) — 보기가
 * 바뀌면 고르는 쪽의 정답 번호 셈이 달라져 다른 조건이 뽑히므로 고른 조건을 적어 둔다.
 */
const KEEP: Args[] = [
  [-2, 1, 1, -1, 1, 1, 1, 1, 0, 0],
  [-3, 1, 2, 3, 1, -1, 0, 0, 1, 0],
  [-1, -2, 1, 3, 3, 1, 1, 1, 1, 0],
  [2, -3, 1, -2, 1, 1, 1, 0, 0, 0],
  [-3, -2, 1, -2, 1, 3, 1, 1, 0, 0],
  [-3, -1, 3, -1, 1, 3, 0, 1, 0, 0],
  [3, -2, 1, 2, 1, -2, 1, 0, 1, 0],
  [-2, -1, 1, 2, 1, 3, 0, 0, 1, 0],
];
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const many = (a: Args) => a[6] + a[7] + a[8] > 1;
  return (pool = [
    ...pick(
      ok.filter((a) => !many(a)),
      `${KEY}:${BRANCH[0]}`,
      3000,
    ),
    ...pick(ok.filter(many), `${KEY}:${BRANCH[1]}`, 3000),
  ]);
};

export const kLineStatements = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "k 꼴 직선에 대한 참 · 거짓",
  ability: "understanding",
  plan: "주어진 식을 k에 대하여 정리해 두 식으로 나누고, 두 식의 교점이 항상 지나는 점인지, k가 곱해진 쪽 직선만 나타낼 수 없는지, y의 계수가 0이 되는 k에서 기울기가 없는지를 보기마다 따져 본다.",
  why: "보기마다 판단이 다르다. 정점은 두 식의 교점으로, 나타낼 수 없는 직선은 k가 곱해진 쪽 식으로, 기울기가 없는 직선은 y의 계수가 0이 되는 k로 가린다.",
  concepts: [2, 3],
  pre: [],
  prompt: `$k$의 값이 실수 전체에서 변할 때, 방정식 $@=0$이 나타내는 직선에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $k$의 값에 관계없이 점 $(@, @)$를 지난다.\nㄴ. 직선 $@=0$은 이 방정식으로 나타낼 수 없다.\nㄷ. $k=@$일 때 이 직선은 기울기가 없다.`,
  args: [],
  more: {
    domain:
      "교점은 좌표가 0 이 아니고 절댓값이 서로 다른 -3 ~ 3 의 정수. 두 식은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수",
    when: "두 식이 한 점에서 만나 k 가 어떤 값이어도 x, y 의 계수가 함께 0 이 되지 않는다. 두 식 모두 상수항이 있다. 옳은 보기가 하나 이상이다. ㄱ 의 거짓 점은 두 식 어느 것 위에도 있지 않다.",
    branch: BRANCH.join(" / "),
    load: "두 식의 계수 절댓값 9 이하, ㄷ 의 k 는 분모 3 이하",
    each: () => KEEP.filter((a) => all().some((b) => b.join() === a.join())),
    test: (...a) => bad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = parts(...a);
      return [`nr:${dirKey([A, B])}`];
    },
    count: 8,
    audit(...a) {
      // 다른 길: ㄱ 은 k 두 값의 직선을 연립한 교점으로, ㄴ 은 그 직선을 나타내는 k 를 직접 찾아, ㄷ 은 그 k 의 식을 써서 본다
      const { F, A, B, point, shown, at3, ok, c } = parts(...a);
      const l0 = plus(A, B, 0);
      const l1 = plus(A, B, 1);
      const det = l0[0] * l1[1] - l1[0] * l0[1];
      const G: Pt = [
        (l0[1] * l1[2] - l1[1] * l0[2]) / det,
        (l1[0] * l0[2] - l0[0] * l1[2]) / det,
      ];
      if ((close(G[0], point[0]) && close(G[1], point[1])) !== ok[0])
        return "ㄱ 의 참이 다르다";
      if (!close(G[0], F[0]) || !close(G[1], F[1])) return "교점이 다르다";
      // shown = A + kB 인 k 가 있으면 나타낼 수 있다: x 의 계수를 맞춘 k 로 나머지 계수도 맞는지
      const found = span(-60, 60)
        .map((i) => i / 6)
        .some((k) => {
          const l = norm(plus(A, B, k));
          return l.every((x, i) => close(x, shown[i]!));
        });
      if (!found !== ok[1]) return "ㄴ 의 참이 다르다";
      const line = plus(A, B, c);
      if (
        (close(line[1], 0) && !close(line[0], 0)) !== ok[2] ||
        !close(norm(line)[0], at3[0])
      )
        return "ㄷ 의 참이 다르다";
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, q] = a;
    const { A, B, ky, kx, point, shown, c, at3, ok } = parts(...a);
    const [tA, tB] = [lineText(A), lineText(B)];
    const why: [string, string, string] = [
      ok[0]
        ? `ㄱ에서 두 식의 교점 $(${ft(p)}, ${ft(q)})$이 $k$의 값에 관계없이 지나는 점임을 놓쳤다.`
        : a[9]
          ? `ㄱ에서 교점의 부호를 바꾸어 점 $(${ft(-p)}, ${ft(-q)})$를 지난다고 보았다.`
          : `ㄱ에서 교점의 두 좌표를 맞바꾸어 점 $(${ft(q)}, ${ft(p)})$를 지난다고 보았다.`,
      ok[1]
        ? `ㄴ에서 $k$가 곱해진 쪽 직선 $${tB}=0$도 어떤 $k$에서 나타난다고 보았다.`
        : `ㄴ에서 $k$가 없는 쪽 직선 $${tA}=0$을 나타낼 수 없는 직선으로 보았다. 이 직선은 $k=0$일 때 나타난다.`,
      ok[2]
        ? `ㄷ에서 $k=${ft(ky)}$일 때 $y$의 계수가 $0$이 되어 식이 $${lineText(at3)}=0$ 꼴이 됨을 놓쳤다.`
        : `ㄷ에서 $x$의 계수가 $0$이 되는 $k=${ft(kx)}$에서 기울기가 없다고 보았다. 이때 식은 $${lineText(at3)}=0$으로 기울기가 $0$이다.`,
    ];
    const { answer, wrong, held } = oneFlipFirst(ok, why, seat(a));
    if (!held) throw Error("한 군데만 틀린 번호가 보기에 다 들지 않는다");
    const R: Pt = [p + B[1], q - B[0]];
    const lines = [
      ok[0]
        ? `ㄱ. 두 식 $${tA}=0$, $${tB}=0$을 연립하면 $x=${ft(p)}$, $y=${ft(q)}$이다. 이 점에서 두 식의 값이 모두 $0$이므로 주어진 식은 $k$의 값에 관계없이 성립한다. 옳다.`
        : `ㄱ. 점 $(${ft(point[0])}, ${ft(point[1])})$을 넣으면 좌변은 $${poly([
            [at(B, point), "k"],
            [at(A, point), ""],
          ])}$로 $k$의 값에 따라 달라지므로 항상 지나지는 않는다. 두 식을 연립한 교점 $(${ft(p)}, ${ft(q)})$이 항상 지나는 점이다. 옳지 않다.`,
      ok[1]
        ? `ㄴ. 직선 $${tB}=0$ 위의 점 $(${ft(R[0])}, ${ft(R[1])})$을 넣으면 $k$의 값에 관계없이 좌변이 $${ft(at(A, R))}$이므로 이 식이 나타내는 직선은 이 점을 지나지 않는다. 따라서 직선 $${lineText(shown)}=0$은 나타낼 수 없다. 옳다.`
        : `ㄴ. $k=0$이면 주어진 식은 $${lineText(shown)}=0$이므로 이 직선을 나타낸다. 옳지 않다.`,
      ok[2]
        ? `ㄷ. $k=${ft(c)}$이면 $y$의 계수가 $0$이 되어 식은 $${lineText(at3)}=0$이다. 이 직선은 세로선이라 기울기가 없다. 옳다.`
        : `ㄷ. $k=${ft(c)}$이면 $x$의 계수가 $0$이 되어 식은 $${lineText(at3)}=0$이다. 이 직선의 기울기는 $0$이다. 옳지 않다.`,
    ];
    return scrub({
      branch: BRANCH[ok.filter(Boolean).length > 1 ? 1 : 0]!,
      slots: [
        kLineText(A, B),
        ft(point[0]),
        ft(point[1]),
        lineText(shown),
        ft(c),
      ],
      answer,
      steps: [
        `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이다.`,
        ...lines,
        `따라서 옳은 것은 ${answer}이다.`,
      ],
      wrong: wrong as Wrong[],
    });
  },
  check([text, x0, y0, shownText, cText]) {
    need(!!text && !!x0 && !!y0 && !!shownText && !!cText);
    const [A, B] = splitK(text!);
    const zero = qn(0);
    const value = (
      l: QLine,
      P: readonly [ReturnType<typeof qn>, ReturnType<typeof qn>],
    ) => l[0].mul(P[0]).add(l[1].mul(P[1])).add(l[2]);
    const P = [num(x0!), num(y0!)] as const;
    const [vA, vB] = [value(A, P), value(B, P)];
    const ok1 = vA.cmp(zero) === 0 && vB.cmp(zero) === 0;
    // ㄴ: 교점을 지나고 B 와 같은 직선이 아니면 나타낼 수 있다
    const F = qmeet(A, B);
    const S = lineOf(shownText!);
    const isB =
      S[0].mul(B[1]).cmp(S[1].mul(B[0])) === 0 &&
      S[0].mul(B[2]).cmp(S[2].mul(B[0])) === 0 &&
      S[1].mul(B[2]).cmp(S[2].mul(B[1])) === 0;
    const ok2 = value(S, F).cmp(zero) !== 0 || isB;
    // ㄷ: 그 k 에서 y 의 계수가 0 이고 x 의 계수가 0 이 아니다
    const c = num(cText!);
    const xs = A[0].add(c.mul(B[0]));
    const ys = A[1].add(c.mul(B[1]));
    const ok3 = ys.cmp(zero) === 0 && xs.cmp(zero) !== 0;
    const ok = [ok1, ok2, ok3];
    need(ok.some(Boolean));
    const facts = [
      E(text!),
      ...(ok1 ? [] : [E(`${vA.n}+(${vB.n})k`)]),
      E(shownText!),
      // ㄷ: 그 k 의 직선(해설이 적는 식)
      E(qlineEq([xs, ys, A[2].add(c.mul(B[2]))]).replace(/=0$/, "")),
    ];
    return res(L.filter((_, n) => ok[n]).join(", "), ...facts);
  },
});
