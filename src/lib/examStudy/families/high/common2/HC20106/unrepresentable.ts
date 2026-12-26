/**
 * 6-4 k 꼴의 방정식이 나타낼 수 없는 직선 (응용 · 객관식 · 그림 없음). 설계 §2.
 *
 * 판단 둘: ① 주어진 식을 k 에 대하여 정리해 (A)+k(B)=0 으로 쓴다 ② 이 식은 두 직선의 교점을 지나는 직선 가운데 B=0 하나만
 * 나타내지 못한다 — B=0 위의 점 가운데 A=0 위에 있지 않은 점을 넣으면 k 가 무엇이든 A 의 값만 남아 0 이 되지 않는다.
 * 보기 다섯은 모두 교점을 지난다(교점을 지나지 않는 직선은 그것도 나타낼 수 없는 직선이라 보기로 쓰지 않는다):
 * 정답 B=0 · k=0 의 직선 A=0(두 식의 쓰임을 바꿈) · y 의 계수가 0 이 되는 k 의 직선 x=p · x 의 계수가 0 이 되는 k 의 직선 y=q ·
 * 상수항이 0 이 되는 k 의 직선(원점을 지남) — 뒤의 셋은 «계수가 0 이 되면 직선이 아니다»는 오해다.
 * 갈래는 하나(나타낼 수 없는 직선이 기울어짐)다. 설계의 «x=c · y=c 꼴» 갈래는 축에 평행한 보기 하나가 정답과 겹쳐, 교점을 지나고
 * 오해로 고를 까닭이 있는 보기가 넷이 되지 않는다. 그래서 다섯까지만 고른다.
 * 같은 수: 두 식의 방향(6-6 의 열쇠와 따로).
 */
import { E, res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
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
import { qlineEq, splitK } from "./read";

const KEY = "unrepresentable";
/** 교점 (p, q) · k 가 없는 쪽 식의 법선 · k 가 곱해진 쪽 식의 법선 */
type Args = [p: number, q: number, a: number, b: number, u: number, v: number];

function parts(...[p, q, a, b, u, v]: Args) {
  const F: Pt = [p, q];
  const A: Line = [a, b, -(a * p + b * q)];
  const B: Line = [u, v, -(u * p + v * q)];
  // 오해의 k: y 의 계수 · x 의 계수 · 상수항이 0
  const ky = -b / v;
  const kx = -a / u;
  const k0 = -A[2] / B[2];
  const lines = {
    A: norm(A),
    B: norm(B),
    X: norm(plus(A, B, ky)),
    Y: norm(plus(A, B, kx)),
    O: norm(plus(A, B, k0)),
  };
  return { F, A, B, ky, kx, k0, lines };
}
const sameLine = (l: Line, m: Line) => l.every((x, i) => close(x, m[i]));

function bad(...a: Args): string | false {
  const [p, q, n0, n1, m0, m1] = a;
  if (!p || !q) return "교점이 축 위에 있다";
  if (n0 * m1 - m0 * n1 === 0) return "두 식이 만나지 않는다";
  if (!(n0 * p + n1 * q) || !(m0 * p + m1 * q)) return "한 식에 상수항이 없다";
  const { A, B, lines, ky, kx, k0 } = parts(...a);
  const all = Object.values(lines);
  return (
    (all.some((l, i) => all.some((m, j) => j > i && sameLine(l, m))) && "보기가 겹친다") ||
    ([A, B].some((l) => l.some((c) => Math.abs(c) > 9)) && "상수항이 크다") ||
    (all.some((l) => l.some((c) => Math.abs(c) > 12)) && "보기의 계수가 크다") ||
    ([ky, kx, k0].some((k) => !isInt(k * 6)) && "오해의 k 가 복잡하다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const n of NORMALS)
        for (const m of NORMALS) {
          if (n[0] * m[1] - m[0] * n[1] === 0) continue;
          yield [p, q, n[0], n[1], m[0], m[1]];
        }
    }
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= pick([...candidates()].filter((a) => !bad(...a)), KEY, 3000));

export const unrepresentable = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "k 꼴의 방정식이 나타낼 수 없는 직선",
  ability: "understanding",
  plan: "주어진 식을 k에 대하여 정리해 k가 없는 쪽 식과 k가 곱해진 쪽 식으로 나누고, k가 곱해진 쪽 직선은 어떤 k로도 나타나지 않음을 본다.",
  why: "k에 대하여 정리하는 판단과, 그 꼴이 두 직선의 교점을 지나는 직선 가운데 k가 곱해진 쪽 직선만 나타내지 못한다는 판단이 든다.",
  concepts: [2],
  pre: [],
  bundle: "나타낼 수 없는 직선",
  prompt: `$k$의 값이 실수 전체에서 변할 때, 방정식 $@=0$이 나타내는 직선이 될 수 없는 것은?`,
  args: [],
  more: {
    domain:
      "교점은 좌표가 0 이 아니고 절댓값이 서로 다른 -3 ~ 3 의 정수. 두 식은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수",
    when: "두 식이 한 점에서 만나 k 가 어떤 값이어도 x, y 의 계수가 함께 0 이 되지 않는다. 두 식 모두 상수항이 있다. 보기 다섯이 서로 다르고 모두 교점을 지난다.",
    branch: "나타낼 수 없는 직선이 기울어짐",
    load: "두 식의 계수 절댓값 9 이하, 보기의 계수 절댓값 12 이하, 오해의 k 는 분모 6 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = parts(...a);
      return [`nr:${dirKey([A, B])}`];
    },
    // 갈래가 하나라 그 절반(다섯)에서 멈춘다.
    count: 10,
    audit(...a) {
      const { F, A, B, ky, kx, k0, lines } = parts(...a);
      // 다른 길: 보기마다 그 k 의 직선이 교점을 지나고, 정답 직선 위의 다른 점은 어떤 k 에서도 지나지 않는다.
      for (const [k, l] of [
        [0, lines.A],
        [ky, lines.X],
        [kx, lines.Y],
        [k0, lines.O],
      ] as const) {
        if (!sameLine(norm(plus(A, B, k)), l)) return "오답의 k 로 그 직선이 나오지 않는다";
        if (!close(at(l, F), 0)) return "오답의 직선이 교점을 지나지 않는다";
      }
      const R: Pt = [F[0] + B[1], F[1] - B[0]];
      if (!close(at(B, R), 0) || close(at(A, R), 0)) return "정답 직선 위의 다른 점이 바르지 않다";
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const { A, B, ky, kx, k0, lines } = parts(...a);
    const [tA, tB] = [lineText(A), lineText(B)];
    const L = (l: Line) => `$${lineText(l)}=0$`;
    const kText = (c0: number, ck: number) =>
      poly([
        [ck, "k"],
        [c0, ""],
      ]);
    const R: Pt = [a[0] + B[1], a[1] - B[0]];
    const wrong: Wrong[] = [
      [
        L(lines.A),
        `$k$가 없는 쪽 식 $${tA}=0$을 나타낼 수 없는 직선으로 보았다. 이 직선은 $k=0$일 때 나타난다.`,
      ],
      [
        L(lines.X),
        `$y$의 계수 $${kText(A[1], B[1])}$가 $0$이 되는 $k=${ft(ky)}$에서는 직선이 되지 않는다고 보았다. 이때 식은 ${L(lines.X)}으로 직선이다.`,
      ],
      [
        L(lines.Y),
        `$x$의 계수 $${kText(A[0], B[0])}$가 $0$이 되는 $k=${ft(kx)}$에서는 직선이 되지 않는다고 보았다. 이때 식은 ${L(lines.Y)}으로 직선이다.`,
      ],
      [
        L(lines.O),
        `상수항 $${kText(A[2], B[2])}$가 $0$이 되는 $k=${ft(k0)}$에서는 직선이 되지 않는다고 보았다. 이때 식은 원점을 지나는 직선 ${L(lines.O)}이다.`,
      ],
    ];
    return scrub({
      branch: "나타낼 수 없는 직선이 기울어짐",
      slots: [kLineText(A, B)],
      answer: L(lines.B),
      steps: [
        `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이다.`,
        `직선 $${tB}=0$ 위의 점 $(${ft(R[0])}, ${ft(R[1])})$은 직선 $${tA}=0$ 위에 있지 않다. 이 점을 넣으면 $k$의 값에 관계없이 $${ft(at(A, R))}+k\\times 0=${ft(at(A, R))}$이므로 이 식이 나타내는 직선은 이 점을 지나지 않는다.`,
        `따라서 직선 ${L(lines.B)}은 나타낼 수 없다. 나머지는 $k=0$이면 ${L(lines.A)}, $k=${ft(ky)}$이면 ${L(lines.X)}, $k=${ft(kx)}$이면 ${L(lines.Y)}, $k=${ft(k0)}$이면 ${L(lines.O)}으로 나타난다.`,
      ],
      wrong,
    });
  },
  check([text]) {
    const [, B] = splitK(text);
    // 답은 k 가 곱해진 쪽 식에만 닿는다. 해설 첫 줄이 발문의 식을 k 에 대하여 바르게 옮겼는지를 중간값으로 견준다.
    return res(`$${qlineEq(B)}$`, E(text));
  },
});
