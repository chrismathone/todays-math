/**
 * 1-17 삼각형의 모양 판정 — 서술 (응용 · 서술형 · 그림 ○ 삼각형). 설계 §1 #17.
 *
 * 묶음 «삼각형의 모양 판정»(1-9 와 같은 판단). 서술형이라 과정을 채점한다: 세 변의 길이의 제곱 → 같은 두 변과 피타고라스
 * 정리의 역 → 직각인 꼭짓점 · 같은 두 변을 밝힌 결론. 갈래: 직각삼각형 / 이등변삼각형 / 직각이등변삼각형.
 *
 * 같은 수: 1-9 와 같은 삼각형의 열쇠(`triKey`)를 함께 쓴다 — 앞 유형이 고른 삼각형은 고르지 않는다. 1-9 는 좌표의 절댓값
 * 2 ~ 6 에서 고르므로 여기서는 7 까지 넓힌다.
 * 흔한 오류(채점 줄의 오류 칸): 한 변의 제곱에서 좌표의 차 대신 합을 씀(그 변으로 모양이 달라지는 조건만 고른다) · 같은 두 변 · 직각을 놓침 · 직각이등변의
 * 직각을 놓침 / 직각삼각형을 가장 긴 변이 아닌 변으로 견줌 / 이등변의 같은 두 변을 잘못 짝지음 · 직각인 꼭짓점을 빗변의 끝점으로.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { shapeOf } from "./triangle-shape";
import { P, clear, d2, drawnOf, figure, numbersOk, pick, triKey, wr } from "./kit";

const KEY = "triangle-shape-written";
type Args = [ax: number, ay: number, bx: number, by: number, cx: number, cy: number];
const R = [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7];
const NAMES = ["A", "B", "C"] as const;
const BRANCH = ["직각삼각형", "이등변삼각형", "직각이등변삼각형"];
const opposite = (i: number) => NAMES.filter((_, j) => j !== i).join("");
const legs = (i: number) =>
  NAMES.filter((_, j) => j !== i)
    .map((n) => [NAMES[i]!, n].sort().join(""))
    .sort();
const ptsOf = (...a: Args): Pt[] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];
const area2 = ([a, b, c]: readonly Pt[]) =>
  (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0]);
/** 세 제곱 s(꼭짓점 i 의 맞은편)로 정한 모양 */
const shapeOfSq = (s: readonly number[]) => ({
  right: [0, 1, 2].find((i) => s[i] === s[(i + 1) % 3]! + s[(i + 2) % 3]!),
  apex: [0, 1, 2].find((i) => s[(i + 1) % 3] === s[(i + 2) % 3]),
});
function answerOf(right: number | undefined, apex: number | undefined) {
  const angle = (i: number) => `$\\angle ${P(NAMES[i]!)}=90^{\\circ}$`;
  if (right !== undefined && apex !== undefined) return `${angle(right)}인 직각이등변삼각형`;
  if (right !== undefined) return `${angle(right)}인 직각삼각형`;
  if (apex === undefined) return "직각삼각형도 이등변삼각형도 아닌 삼각형";
  const [u, v] = legs(apex);
  return `$\\overline{${P(u!)}}=\\overline{${P(v!)}}$인 이등변삼각형`;
}
const branchOf = (right?: number, apex?: number) =>
  right !== undefined && apex !== undefined ? 2 : right !== undefined ? 0 : 1;

/** 한 변의 제곱을 좌표의 합으로 구한 오류 — 모양이 달라지는 첫 변 */
function sumSlip(ps: readonly Pt[]) {
  const { s, right, apex } = shapeOf(ps);
  for (const i of [2, 0, 1]) {
    const [u, v] = [ps[(i + 1) % 3]!, ps[(i + 2) % 3]!];
    const w = (u[0] + v[0]) ** 2 + (u[1] + v[1]) ** 2;
    const t = s.map((x, j) => (j === i ? w : x));
    const got = shapeOfSq(t);
    if (got.right !== right || got.apex !== apex) return { i, w, got };
  }
  return undefined;
}

export const triangleShapeWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "삼각형의 모양 판정 — 과정 서술",
  ability: "reasoning",
  plan: "세 변의 길이의 제곱을 구하고, 같은 것이 있는지와 두 제곱의 합이 나머지 제곱과 같은지를 보아 모양을 정한다.",
  why: "세 변의 길이의 제곱을 견주는 두 판단(같은 변 · 피타고라스 정리의 역)의 근거를 적고, 직각인 꼭짓점이나 같은 두 변을 밝혀 결론을 쓴다.",
  concepts: [4, 2],
  pre: [],
  bundle: "삼각형의 모양 판정",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$가 어떤 삼각형인지 판정하고, 그 과정을 서술하시오. 길이가 같은 두 변이나 직각인 꼭짓점이 있으면 함께 밝히시오.`,
  args: [],
  more: {
    domain: "꼭짓점의 좌표는 절댓값 2 ~ 7 의 정수",
    when: "세 점이 한 직선 위에 있지 않다. 직각삼각형이거나 이등변삼각형이다. 축에 나란한 변이 없다. 좌표의 합으로 구한 한 변의 제곱으로 모양이 달라지는 변이 있다.",
    branch: BRANCH.join(" / "),
    load: "변의 길이의 제곱은 130 이하",
    each: () => {
      const out: Args[] = [];
      for (const ax of R)
        for (const ay of R)
          for (const bx of R)
            for (const by of R)
              for (const cx of R)
                for (const cy of R) {
                  const ps: Pt[] = [
                    [ax, ay],
                    [bx, by],
                    [cx, cy],
                  ];
                  if (!area2(ps) || !clear(ps)) continue;
                  const { s, right, apex } = shapeOf(ps);
                  if (right === undefined && apex === undefined) continue;
                  if (s.some((v) => v > 130)) continue;
                  if ([0, 1, 2].some((i) => ps[i]![0] === ps[(i + 1) % 3]![0] || ps[i]![1] === ps[(i + 1) % 3]![1]))
                    continue;
                  out.push([ax, ay, bx, by, cx, cy]);
                }
      return pick(out, KEY, 6000);
    },
    test: (...a) => {
      const ps = ptsOf(...a);
      if (!sumSlip(ps)) return "좌표의 합으로 구해도 모양이 같다";
      // 재검토 8: 세 변 모두를 합으로 구한 답안도 정답과 같은 모양이 되면 안 된다(91)
      const { right, apex } = shapeOf(ps);
      const all = [0, 1, 2].map((i) => {
        const [u, v] = [ps[(i + 1) % 3]!, ps[(i + 2) % 3]!];
        return (u[0] + v[0]) ** 2 + (u[1] + v[1]) ** 2;
      });
      const got = shapeOfSq(all);
      if (got.right === right && got.apex === apex) return "세 변을 모두 좌표의 합으로 구해도 모양이 같다";
      // 재검토 17: 축의 수가 제 점의 좌표로 읽혀야 한다(81 · 91 · 93)
      if (!numbersOk({ dots: ps.map((at, i) => ({ at, name: NAMES[i]! })), polygons: [ps] }))
        return "축의 수가 다른 점선이나 축에 붙는다";
      return false;
    },
    twin: (...a) => triKey(ptsOf(...a)),
    same: (...a) => [triKey(ptsOf(...a))],
    count: 10,
    drop: (...a) => {
      const { right, apex } = shapeOf(ptsOf(...a));
      return BRANCH[branchOf(right, apex)]!;
    },
    audit: (...a) => {
      // 다른 길: 꼭짓점마다 두 변의 내적과 길이로 판정한 모양
      const ps = ptsOf(...a);
      const { right, apex } = shapeOf(ps);
      for (let i = 0; i < 3; i++) {
        const [o, p, q] = [ps[i]!, ps[(i + 1) % 3]!, ps[(i + 2) % 3]!];
        const dot = (p[0] - o[0]) * (q[0] - o[0]) + (p[1] - o[1]) * (q[1] - o[1]);
        if ((dot === 0) !== (right === i)) return "내적으로 본 직각이 다르다";
        if ((d2(o, p) === d2(o, q)) !== (apex === i)) return "길이로 본 꼭지각이 다르다";
      }
      return false;
    },
  },
  make(...a) {
    const ps = ptsOf(...a);
    const { s, right, apex } = shapeOf(ps);
    const slip = sumSlip(ps)!;
    const sideText = (i: number) => {
      const [u, v] = [ps[(i + 1) % 3]!, ps[(i + 2) % 3]!];
      return `$\\overline{${P(opposite(i))}}^2=(${v[0]}-${wr(u[0])})^2+(${v[1]}-${wr(u[1])})^2=${s[i]}$`;
    };
    const lines = [2, 0, 1].map(sideText).join(", ");
    // 둘째 줄: 같은 두 변
    let same: string;
    let sameSlip: string;
    if (apex !== undefined) {
      const [u, v] = legs(apex);
      same = `$\\overline{${P(u!)}}^2=\\overline{${P(v!)}}^2=${s[(apex + 1) % 3]}$이므로 $\\overline{${P(u!)}}=\\overline{${P(v!)}}$이다.`;
      if (right !== undefined)
        sameSlip = `길이가 같은 두 변을 보지 않아 ${answerOf(right, undefined)}이라 했다.`;
      else {
        // 같은 두 변을 잘못 짝지음 — 꼭지각이 아닌 꼭짓점의 두 변을 같다고 적음
        const k = [0, 1, 2].find((i) => i !== apex)!;
        const [p, q] = legs(k);
        sameSlip = `같은 값의 제곱을 잘못 옮겨 $\\overline{${P(p!)}}=\\overline{${P(q!)}}$라 하고, $\\overline{${P(p!)}}=\\overline{${P(q!)}}$인 이등변삼각형이라 했다.`;
      }
    } else {
      same = `세 변의 길이의 제곱 $${s[2]}$, $${s[0]}$, $${s[1]}$이 모두 다르므로 길이가 같은 두 변은 없다.`;
      // 재검토 15: 서로 다른 두 제곱을 같다고 본 오류 — 가장 가까운 두 제곱
      const [i, j] = [
        [0, 1],
        [1, 2],
        [0, 2],
      ].reduce((m, t) => (Math.abs(s[t[0]!]! - s[t[1]!]!) < Math.abs(s[m[0]!]! - s[m[1]!]!) ? t : m)) as [number, number];
      const [ni, nj] = [opposite(i), opposite(j)];
      sameSlip = `서로 다른 두 제곱 $\\overline{${P(ni)}}^2=${s[i]}$, $\\overline{${P(nj)}}^2=${s[j]}$을 같다고 보아 $\\overline{${P(ni)}}=\\overline{${P(nj)}}$인 이등변삼각형이라 했다.`;
    }
    // 셋째 줄: 피타고라스 정리의 역
    const big = [0, 1, 2].reduce((m, i) => (s[i]! > s[m]! ? i : m), 0);
    let pyth: string;
    let pythSlip: string;
    if (right !== undefined) {
      const [u, v] = legs(right);
      pyth = `$\\overline{${P(u!)}}^2+\\overline{${P(v!)}}^2=${s[(right + 1) % 3]! + s[(right + 2) % 3]!}=\\overline{${P(opposite(right))}}^2$이므로 피타고라스 정리의 역에 의하여 $\\angle ${P(NAMES[right]!)}=90^{\\circ}$이다.`;
      if (apex !== undefined)
        pythSlip = `길이가 같은 두 변만 보고 피타고라스 정리의 역을 보지 않아 ${answerOf(undefined, apex)}이라 했다.`;
      // 재검토 15: 기준 2 의 판단(같은 두 변 없음)은 바르고 빠진 것은 이 기준이다 — 흔한 오류를 여기로 옮겼다
      else
        pythSlip = `길이가 같은 두 변이 없으므로 피타고라스 정리의 역을 보지 않고 ${answerOf(undefined, undefined)}이라 했다.`;
    } else {
      pyth = `가장 긴 변의 길이의 제곱은 $${s[big]}$이고 나머지 두 변의 길이의 제곱의 합은 $${s[(big + 1) % 3]! + s[(big + 2) % 3]!}$이므로 직각삼각형이 아니다.`;
      pythSlip = `피타고라스 정리의 역을 보지 않고 같은 두 변의 끼인각을 직각으로 여겨 ${answerOf(apex, apex)}이라 했다.`;
    }
    const answer = answerOf(right, apex);
    return {
      branch: BRANCH[branchOf(right, apex)]!,
      slots: [...a],
      answer,
      steps: [
        `세 변의 길이의 제곱을 구하여, 같은 두 제곱이 있는지와 두 제곱의 합이 나머지 제곱과 같은지를 차례로 본다.`,
        [
          `세 변의 길이의 제곱을 구하면 ${lines}이다.`,
          "세 변 가운데 두 변의 길이의 제곱만 바르게 구했다.",
          "세 변의 길이를 근호로 나타내어 견주어도 된다.",
          `$\\overline{${P(opposite(slip.i))}}^2$을 구할 때 좌표의 차 대신 합을 써서 $${slip.w}$로 얻고, 그 값으로 ${answerOf(slip.got.right, slip.got.apex)}이라 했다.`,
          undefined,
          { evidence: "두 점 사이의 거리의 공식으로 구한 세 변의 길이의 제곱" },
        ],
        [
          same,
          apex !== undefined
            ? "같은 두 제곱을 찾았으나 어느 두 변의 길이가 같은지 밝히지 못했다."
            : "세 제곱 가운데 두 쌍만 견주었다.",
          "세 변의 길이를 근호로 나타내어 견주어도 된다.",
          sameSlip,
          [0],
          { evidence: "세 변의 길이의 제곱을 견준 같은 두 변의 판정" },
        ],
        [
          pyth,
          "피타고라스 정리의 역을 썼으나 가장 긴 변을 가리지 않고 견주었다.",
          "꼭짓점마다 만나는 두 변의 길이의 제곱의 합을 맞은편 변의 길이의 제곱과 견주어도 된다.",
          pythSlip,
          [0],
          { evidence: "가장 긴 변의 길이의 제곱과 나머지 두 변의 길이의 제곱의 합의 비교" },
        ],
        `따라서 삼각형 $${P("ABC")}$는 ${answer}이다.`,
      ],
      figure: figure({
        dots: [
          { at: ps[0]!, name: "A" },
          { at: ps[1]!, name: "B" },
          { at: ps[2]!, name: "C" },
        ],
        polygons: [ps],
      }),
    };
  },
  check(slots, _form, _choices, g) {
    const v = slots.map(int);
    const ps: Pt[] = [
      [v[0]!, v[1]!],
      [v[2]!, v[3]!],
      [v[4]!, v[5]!],
    ];
    need(!!area2(ps), "세 점이 한 직선 위에 있습니다.");
    need(
      ["A", "B", "C"].every((n) => g.names.includes(n)) && g.marks.length === 3,
      "그림에 세 꼭짓점이 없습니다.",
    );
    // 다른 길: 꼭짓점마다 두 변의 내적이 0 이면 직각, 두 변의 길이의 제곱이 같으면 그 꼭짓점이 꼭지각.
    let right: number | undefined;
    let apex: number | undefined;
    for (let i = 0; i < 3; i++) {
      const [o, p, q] = [ps[i]!, ps[(i + 1) % 3]!, ps[(i + 2) % 3]!];
      const [u, w] = [
        [p[0] - o[0], p[1] - o[1]],
        [q[0] - o[0], q[1] - o[1]],
      ];
      if (u[0]! * w[0]! + u[1]! * w[1]! === 0) right = i;
      if (u[0]! ** 2 + u[1]! ** 2 === w[0]! ** 2 + w[1]! ** 2) apex = i;
    }
    need(right !== undefined || apex !== undefined, "직각삼각형도 이등변삼각형도 아닙니다.");
    const sq = [d2(ps[0]!, ps[1]!), d2(ps[1]!, ps[2]!), d2(ps[2]!, ps[0]!)];
    const sorted = [...sq].sort((x, y) => x - y);
    return withGraph(
      res(
        answerOf(right, apex),
        sq,
        apex !== undefined ? [sq.find((x, i) => sq.indexOf(x) !== i)!] : sq,
        [right !== undefined ? sorted[0]! + sorted[1]! : sorted[2]!],
      ),
      drawnOf({
        dots: [
          { at: ps[0]!, name: "A" },
          { at: ps[1]!, name: "B" },
          { at: ps[2]!, name: "C" },
        ],
        polygons: [ps],
      }),
    );
  },
});
