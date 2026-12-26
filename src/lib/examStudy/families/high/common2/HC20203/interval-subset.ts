/**
 * HC20203 A3 — 이차부등식의 해의 집합 A 가 B={x ∣ x ≥ a}(또는 >, ≤, <)의 부분집합이 되는 정수 a 의 최댓값 · 최솟값
 * (응용 단답형 · 묶음 I «구간의 끝»). 두 근을 구해 A 를 구간으로 나타내고, 끝이 같을 때 포함되는지로 등호를 정한다.
 *
 * 같은 문항: 두 근을 평행이동한 것 — 답은 한 끝만 쓰므로 열쇠는 «B 의 방향 · A 의 끝 포함 · B 의 끝 포함»(여덟).
 * 흔한 잘못(끝이 같을 때를 거꾸로 판단)은 늘 답을 1 만큼 바꾼다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { QUAD_INEQ } from "./pre";

/** [p, q(두 근 p<q), A 의 끝 포함(0 열림 · 1 닫힘), B 의 꼴(0 ≥ · 1 > · 2 ≤ · 3 <)] */
type A = [number, number, number, number];
const REL = ["\\ge", ">", "\\le", "<"];
const A_REL = ["<", "\\le"];
export function answerA3(p: number, q: number, closed: number, b: number) {
  if (b === 0) return p;
  if (b === 1) return closed ? p - 1 : p;
  if (b === 2) return q;
  return closed ? q + 1 : q;
}
/** 끝이 같을 때의 판단을 거꾸로 한 답 */
export const flippedA3 = (p: number, q: number, closed: number, b: number) =>
  answerA3(p, q, 1 - closed, b) !== answerA3(p, q, closed, b)
    ? answerA3(p, q, 1 - closed, b)
    : b < 2
      ? answerA3(p, q, closed, b) - 1
      : answerA3(p, q, closed, b) + 1;
const PLAN: readonly A[] = [
  [-1, 4, 1, 0],
  [2, 5, 1, 1],
  [-3, 2, 0, 0],
  [-4, -1, 0, 1],
  [1, 6, 1, 2],
  [-2, 3, 1, 3],
  [-5, 1, 0, 2],
  [3, 7, 0, 3],
];

export const intervalSubset = spec<A>({
  key: "interval-subset",
  format: "단답형",
  difficulty: "응용",
  title: "이차부등식의 해의 집합을 포함하는 집합",
  ability: "reasoning",
  plan: "이차부등식을 풀어 A 를 구간으로 나타내고, A 의 끝이 B 에 들도록 a 의 범위를 정한다. 끝이 같을 때를 따로 본다.",
  why: "이차부등식의 해를 구간으로 바꾸고, 두 집합의 끝이 같을 때 포함되는지를 판단해 a 의 범위를 정한다.",
  concepts: [1, 8],
  pre: [QUAD_INEQ],
  bundle: "I",
  signed: true,
  prompt: [0, 1].flatMap((closed) =>
    REL.map(
      (r, b) =>
        `두 집합 $A=\\{x\\mid x^2+@x+@${A_REL[closed]}0\\}$, $B=\\{x\\mid x${r} a\\}$에 대하여 $A\\subset B$가 되도록 하는 정수 $a$의 ${b < 2 ? "최댓값" : "최솟값"}을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain: "두 근은 −5 ~ 7 의 정수, A 의 끝 포함 · B 의 꼴 여덟 가지",
    when: "두 근이 서로 다르고 일차항 · 상수항이 0 이 아니다.",
    branch: "끝이 같아도 포함됨 / 끝이 같으면 포함되지 않음",
    load: "인수분해되는 이차식",
    each: () => PLAN,
    test: (p, q) => (p + q === 0 || p * q === 0) && "계수가 0",
    count: 10,
    twin: (_p, _q, closed, b) => `${closed}:${b}`,
    same: (_p, _q, closed, b) => [`I:ray:${closed}:${b}`],
    // 바탕 판단(A 의 끝이 B 에 든다)에서 끝이 같을 때의 판단을 뺀 답
    drop: (p, q, closed, b) => flippedA3(p, q, closed, b),
  },
  make(p, q, closed, b) {
    const [bb, cc] = [-(p + q), p * q];
    const ans = answerA3(p, q, closed, b);
    const ends = closed ? `${p}\\le x\\le ${q}` : `${p}<x<${q}`;
    const lowSide = b < 2;
    const edge = lowSide ? p : q;
    const meets =
      (b === 0 || b === 2) ? true : !closed;
    return {
      branch: meets ? "끝이 같아도 포함됨" : "끝이 같으면 포함되지 않음",
      form: closed * 4 + b,
      slots: [bb, cc],
      answer: `$${ans}$`,
      steps: [
        `$x^2${bb < 0 ? bb : `+${bb}`}x${cc < 0 ? cc : `+${cc}`}=(x${p < 0 ? `+${-p}` : `-${p}`})(x${q < 0 ? `+${-q}` : `-${q}`})$이고, 두 근은 $x=${p}$, $x=${q}$이므로 $A=\\{x\\mid ${ends}\\}$이다.`,
        lowSide
          ? `$A\\subset B$이려면 $A$의 가장 왼쪽 끝 $${p}$ 근처의 수가 모두 $B$에 들어야 하므로 $a$는 $${edge}$보다 클 수 없다.`
          : `$A\\subset B$이려면 $A$의 가장 오른쪽 끝 $${q}$ 근처의 수가 모두 $B$에 들어야 하므로 $a$는 $${edge}$보다 작을 수 없다.`,
        meets
          ? `$a=${edge}$이면 ${closed ? `$x=${edge}$도 $x${REL[b]} ${edge}$를 만족시키므로` : `$A$에 $${edge}$가 들지 않으므로`} $A\\subset B$이다. 따라서 $a${lowSide ? "\\le" : "\\ge"} ${edge}$이고, 정수 $a$의 ${lowSide ? "최댓값" : "최솟값"}은 $${ans}$이다.`
          : `$a=${edge}$이면 $${edge}\\in A$이지만 $x=${edge}$는 $x${REL[b]} ${edge}$를 만족시키지 않으므로 $${edge}\\notin B$이다. 따라서 $a${lowSide ? "<" : ">"}${edge}$이고, 정수 $a$의 ${lowSide ? "최댓값" : "최솟값"}은 $${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [closed, b] = [Math.floor(form / 4), form % 4];
    const [bb, cc] = slots.map(int);
    const roots = range(-50, 50).filter((x) => x * x + bb * x + cc === 0);
    need(roots.length === 2);
    const [p, q] = roots;
    // A 의 점(끝 포함 여부대로)과 끝 안쪽의 점을 B 에 넣어 본다
    const pts = [p + 0.001, q - 0.001, (p + q) / 2, ...(closed ? [p, q] : [])];
    const inB = (x: number, a: number) =>
      b === 0 ? x >= a : b === 1 ? x > a : b === 2 ? x <= a : x < a;
    const ok = range(-60, 60).filter((a) => pts.every((x) => inB(x, a)));
    need(ok.length > 0 && ok.length < 121);
    return res(b < 2 ? Math.max(...ok) : Math.min(...ok), [p, q]);
  },
});
