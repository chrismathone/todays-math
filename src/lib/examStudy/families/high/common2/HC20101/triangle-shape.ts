/**
 * 1-9 세 점이 이루는 삼각형의 모양 판정 (응용 · 단답형 · 그림 ○ 삼각형). 설계 §1 #9.
 *
 * 묶음 «삼각형의 모양 판정». 판단: 세 변의 길이의 제곱을 구해 같은 것이 있는지(이등변), 두 제곱의 합이 나머지 제곱과
 * 같은지(직각 — 그 변의 대각이 직각)를 둘 다 본다. 어느 꼭짓점의 각인지, 어느 두 변이 같은지까지 답한다.
 * 갈래: 직각삼각형 / 이등변삼각형(직각이 아님) / 직각이등변삼각형. 격자점의 세 점은 정삼각형이 되지 않는다.
 *
 * 같은 수: 삼각형의 열쇠(`triKey`)를 삼각형을 주는 다른 유형과 함께 쓴다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, clear, d2, drawnOf, figure, pick, triKey, wr } from "./kit";

const KEY = "triangle-shape";
type Args = [ax: number, ay: number, bx: number, by: number, cx: number, cy: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
const NAMES = ["A", "B", "C"] as const;
/** 꼭짓점 i 의 맞은편 변 이름(글자를 차례대로) */
const opposite = (i: number) => NAMES.filter((_, j) => j !== i).join("");
/** 꼭짓점 i 를 끝으로 하는 두 변의 이름(글자를 차례대로, 변의 차례도 글자 차례) */
const legs = (i: number) =>
  NAMES.filter((_, j) => j !== i)
    .map((n) => [NAMES[i]!, n].sort().join(""))
    .sort();

/** 꼭짓점 i 의 맞은편 변의 길이의 제곱 */
const sq3 = (ps: readonly Pt[]) => [0, 1, 2].map((i) => d2(ps[(i + 1) % 3]!, ps[(i + 2) % 3]!));
/** 모양: 직각인 꼭짓점과 두 변이 같은 꼭짓점(맞은편이 아닌 두 변이 같은 꼭짓점) */
export function shapeOf(ps: readonly Pt[]) {
  const s = sq3(ps);
  const right = [0, 1, 2].find((i) => s[i] === s[(i + 1) % 3]! + s[(i + 2) % 3]!);
  const apex = [0, 1, 2].find((i) => s[(i + 1) % 3] === s[(i + 2) % 3]);
  return { s, right, apex };
}
const area2 = ([a, b, c]: readonly Pt[]) =>
  (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0]);
function answerOf(right: number | undefined, apex: number | undefined) {
  const angle = (i: number) => `$\\angle ${P(NAMES[i]!)}=90^{\\circ}$`;
  if (right !== undefined && apex !== undefined) return `${angle(right)}인 직각이등변삼각형`;
  if (right !== undefined) return `${angle(right)}인 직각삼각형`;
  const [u, v] = legs(apex!);
  return `$\\overline{${P(u!)}}=\\overline{${P(v!)}}$인 이등변삼각형`;
}
const BRANCH = ["직각삼각형", "이등변삼각형", "직각이등변삼각형"];
const ptsOf = (...a: Args): Pt[] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];

export const triangleShape = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "세 점이 이루는 삼각형의 모양",
  ability: "reasoning",
  plan: "세 변의 길이의 제곱을 구해, 같은 것이 있는지와 두 제곱의 합이 나머지 제곱과 같은지를 차례로 본다.",
  why: "세 변의 길이의 제곱을 견주는 두 판단(같은 변 · 피타고라스 정리의 역)을 함께 하고, 직각인 꼭짓점이나 같은 두 변을 가려 적는다.",
  concepts: [4, 2],
  pre: [],
  bundle: "삼각형의 모양 판정",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 길이가 같은 두 변이나 직각인 꼭짓점이 있으면 함께 밝혀, 변의 길이와 직각의 유무에 따라 어떤 삼각형인지 말하시오.`,
  args: [],
  more: {
    domain: "꼭짓점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "세 점이 한 직선 위에 있지 않다. 직각삼각형이거나 이등변삼각형이다. 축에 나란한 변이 둘이면(직각이 눈에 보임) 뺀다.",
    branch: BRANCH.join(" / "),
    load: "변의 길이의 제곱은 100 이하",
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
                  const { right, apex } = shapeOf(ps);
                  if (right === undefined && apex === undefined) continue;
                  out.push([ax, ay, bx, by, cx, cy]);
                }
      return pick(out, KEY);
    },
    test: (...a) => {
      const ps = ptsOf(...a);
      const { s } = shapeOf(ps);
      const flat = [0, 1, 2].filter((i) => {
        const [p, q] = [ps[i]!, ps[(i + 1) % 3]!];
        return p[0] === q[0] || p[1] === q[1];
      }).length;
      // 검토 3: 두 좌표 모두 차 대신 합을 써서 구한 모양이 정답과 같으면 버린다
      const sum3 = [0, 1, 2].map((i) => {
        const [u, v] = [ps[(i + 1) % 3]!, ps[(i + 2) % 3]!];
        return (u[0] + v[0]) ** 2 + (u[1] + v[1]) ** 2;
      });
      const wr3 = {
        right: [0, 1, 2].find((i) => sum3[i] === sum3[(i + 1) % 3]! + sum3[(i + 2) % 3]!),
        apex: [0, 1, 2].find((i) => sum3[(i + 1) % 3] === sum3[(i + 2) % 3]),
      };
      const { right, apex } = shapeOf(ps);
      return (
        (s.some((v) => v > 100) && "변이 길다") ||
        (flat >= 2 && "축에 나란한 두 변으로 직각이 보인다") ||
        (wr3.right === right && wr3.apex === apex && "좌표의 차 대신 합을 써도 같은 모양이다")
      );
    },
    twin: (...a) => triKey(ptsOf(...a)),
    same: (...a) => [triKey(ptsOf(...a))],
    count: 10,
    // 묶음에 더하는 판단(어느 꼭짓점 · 어느 변인지)을 빼면 모양의 이름만 답한다.
    drop: (...a) => {
      const { right, apex } = shapeOf(ptsOf(...a));
      return right !== undefined && apex !== undefined
        ? "직각이등변삼각형"
        : right !== undefined
          ? "직각삼각형"
          : "이등변삼각형";
    },
  },
  make(...a) {
    const ps = ptsOf(...a);
    const { s, right, apex } = shapeOf(ps);
    const side = (i: number) => {
      const [j, k] = [0, 1, 2].filter((t) => t !== i);
      const [u, v] = [ps[j!]!, ps[k!]!];
      return `$\\overline{${P(opposite(i))}}^2=(${v[0]}-${wr(u[0])})^2+(${v[1]}-${wr(u[1])})^2=${s[i]}$`;
    };
    // 변을 AB, BC, CA 차례로 적는다(꼭짓점 C, A, B 의 맞은편).
    const lines = [2, 0, 1].map(side).join(", ");
    const steps = [`세 변의 길이의 제곱을 구하면 ${lines}이다.`];
    if (apex !== undefined) {
      const [u, v] = legs(apex);
      steps.push(
        `$\\overline{${P(u!)}}^2=\\overline{${P(v!)}}^2=${s[(apex + 1) % 3]}$이므로 $\\overline{${P(u!)}}=\\overline{${P(v!)}}$이다.`,
      );
    } else {
      steps.push(`세 변의 길이의 제곱이 모두 다르므로 길이가 같은 두 변은 없다.`);
    }
    if (right !== undefined) {
      const [u, v] = legs(right);
      steps.push(
        `$\\overline{${P(u!)}}^2+\\overline{${P(v!)}}^2=${s[(right + 1) % 3]! + s[(right + 2) % 3]!}=\\overline{${P(opposite(right))}}^2$이므로 $\\angle ${P(NAMES[right]!)}=90^{\\circ}$이다.`,
      );
    } else {
      const big = [0, 1, 2].reduce((m, i) => (s[i]! > s[m]! ? i : m), 0);
      steps.push(
        `가장 긴 변의 길이의 제곱은 $${s[big]}$이고 나머지 두 변의 길이의 제곱의 합은 $${s[(big + 1) % 3]! + s[(big + 2) % 3]!}$이므로 직각삼각형이 아니다.`,
      );
    }
    steps.push(`따라서 삼각형 $${P("ABC")}$는 ${answerOf(right, apex)}이다.`);
    return {
      branch:
        right !== undefined && apex !== undefined
          ? BRANCH[2]!
          : right !== undefined
            ? BRANCH[0]!
            : BRANCH[1]!,
      slots: [...a],
      answer: answerOf(right, apex),
      steps,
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
    // 다른 길: 꼭짓점마다 두 변의 벡터의 내적이 0 이면 직각, 두 변의 길이의 제곱이 같으면 그 꼭짓점이 꼭지각.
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
    return withGraph(
      res(answerOf(right, apex)),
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
