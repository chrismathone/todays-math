/**
 * 6-7 항상 지나는 점 — 과정 (기본 · 서술형 · 그림 없음). 설계 §2.
 *
 * 6-6 의 서술형. 판단 하나: 주어진 식을 k 에 대하여 정리하고, k 의 값에 관계없이 성립하려면 두 식이 모두 0 이어야 한다(항등식).
 * 갈래는 6-6 과 같다(k 가 곱해진 쪽이 두 문자의 식 / 한 문자의 식). 후보는 6-6 의 것을 같이 쓰고, 같은 수 열쇠도 같아 6-6 과
 * 같은 식의 짝은 고르지 않는다.
 * 막을 오해: k 쪽 상수항의 부호(첫 기준) · 두 식의 상수항을 옮길 때 부호(둘째 기준). 두 오해의 점이 모든 문항에서 정답과 다르다
 * (6-6 의 `bad` — 보기 다섯이 서로 다르다).
 * k 에 서로 다른 두 값을 넣은 두 직선의 교점을 구하고 그 점에서 식이 k 에 관계없이 성립함을 보인 풀이도 만점이다.
 */
import { eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import {
  dirKey,
  eliminate,
  ft,
  kLineText,
  lineText,
  overlapKeys,
  scrub,
  type Line,
} from "./kit";
import { all, bad, fixedParts, slips, type Args } from "./fixed-point";
import { lineSum, qmeet, qpt, splitK } from "./read";

const KEY = "fixed-point-proof";
const neg = (l: Line): Line => [l[0], l[1], -l[2]];

export const fixedPointProof = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "k의 값에 관계없이 항상 지나는 점 — 과정",
  ability: "reasoning",
  plan: "주어진 식을 k에 대하여 정리하고, k의 값에 관계없이 성립하려면 k가 없는 쪽 식과 k가 곱해진 쪽 식이 모두 0이어야 함을 써서 두 식을 연립한다.",
  why: "k에 대한 항등식의 뜻을 쓰는 한 번의 판단이다.",
  concepts: [3],
  pre: [],
  bundle: "항상 지나는 점",
  prompt: `직선 $@=0$이 실수 $k$의 값에 관계없이 항상 지나는 점의 좌표를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "6-6 과 같다",
    when: "6-6 과 같다. 두 식이 한 점에서 만나므로 k 가 어떤 값이어도 x, y 의 계수가 함께 0 이 되지 않는다.",
    branch: "k 가 곱해진 쪽이 두 문자의 식 / 한 문자의 식(x=c · y=c 꼴)",
    load: "6-6 과 같다",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = fixedParts(...a);
      // 항상 지나는 점이 6-6 과 같으면 비슷한 문항이다(검토 8).
      return [`fp:${dirKey([A, B])}`, `fF:${a[0]},${a[1]}`, ...overlapKeys(0, A, B)];
    },
    count: 8,
    drop: (...a) => {
      const x = slips(...a).both!;
      return `$(${ft(x[0])}, ${ft(x[1])})$`;
    },
    audit(...a) {
      const { F, A, B } = fixedParts(...a);
      // 다른 길: k=0 과 k=1 의 두 직선이 그 점에서 만난다.
      const one: Line = [A[0] + B[0], A[1] + B[1], A[2] + B[2]];
      const at = (l: Line, p: Pt) => l[0] * p[0] + l[1] * p[1] + l[2];
      if (at(A, F) !== 0 || at(one, F) !== 0) return "k=0, k=1 의 두 직선이 그 점을 지나지 않는다";
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const { F, A, B } = fixedParts(...a);
    const s = slips(...a);
    const [tA, tB] = [lineText(A), lineText(B)];
    const P = (x: Pt) => `(${ft(x[0])}, ${ft(x[1])})`;
    const C1: Marked = [
      `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이므로, 실수 $k$의 값에 관계없이 성립하려면 $${tA}=0$, $${tB}=0$이어야 한다.`,
      "$k$에 대하여 정리했으나 두 식 가운데 하나의 항을 틀렸다.",
      `$k$에 서로 다른 두 값을 넣어 얻은 두 직선의 식을 세워도 된다. 이 풀이는 두 식을 바르게 세우면 이 기준이 만점이고, 두 식 가운데 하나의 항을 틀렸으면 $1$점이다.`,
      `$k$가 곱해진 항을 모을 때 상수항의 부호를 반대로 하여 $${lineText(neg(B))}=0$으로 놓으면 점 $${P(s.kOnly!)}$을 얻는다. 이 답안은 이 기준에서 부분 점수를 받고, 그 식으로 다음 기준을 바르게 풀었으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
      undefined,
      { evidence: `$(${tA})+k(${tB})=0$, $${tA}=0$, $${tB}=0$` },
    ];
    const solved = eliminate(A, B);
    const C2: Marked = [
      solved,
      "두 식을 연립했으나 계산이나 부호를 틀려 좌표를 잘못 구했다. 연립한 과정 없이 $x$, $y$의 값만 쓴 답안은 이 기준에서 $0$점이다.",
      `$k$에 두 값을 넣은 두 직선의 교점으로 구하고, 그 점에서 두 식 $${tA}$, $${tB}$의 값이 모두 $0$임을 보이거나 그 점을 주어진 식에 넣어 $k$의 값에 관계없이 $0$이 됨을 보이면 이 기준은 만점이다. 이 확인을 빠뜨렸으면 $1$점이다.`,
      `두 식의 상수항을 옮길 때 부호를 바꾸지 않아 점 $${P(s.both!)}$을 얻었다. 이 답안은 이 기준에서 부분 점수를 받고, 답의 기준은 $0$점이다.`,
      undefined,
      { evidence: solved },
    ];
    return scrub({
      branch:
        B[0] && B[1]
          ? "k 가 곱해진 쪽이 두 문자의 식"
          : "k 가 곱해진 쪽이 한 문자의 식",
      slots: [kLineText(A, B)],
      answer: `$${P(F)}$`,
      steps: [
        C1,
        `두 식 $${tA}=0$, $${tB}=0$을 연립한다.`,
        C2,
        `$x=${ft(F[0])}$, $y=${ft(F[1])}$이면 $${tA}$와 $${tB}$의 값이 모두 $0$이므로, 주어진 식은 $k$의 값에 관계없이 성립한다.`,
        `따라서 항상 지나는 점의 좌표는 $${P(F)}$이다.`,
      ],
    });
  },
  check([text]) {
    const [A, B] = splitK(text);
    const F = qmeet(A, B);
    return res(`$${qpt(F)}$`, [lineSum(A), lineSum(B)], [eq("x", F[0]), eq("y", F[1])]);
  },
});
