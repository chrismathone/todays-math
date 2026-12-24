/**
 * 1-15 세 점에서 같은 거리에 있는 점 — 과정 서술 (응용 · 서술형 · 그림 ○ 삼각형). 설계 §1 #15.
 *
 * 묶음 «세 점에서 같은 거리»(1-10 과 같은 판단). 서술형이라 과정(두 등식의 전개 · 연립)을 채점한다. 더해지는 것: 두 일차방정식을
 * 세우는 과정을 적는다 — `drop` 은 한 등식(PA=PB)만 쓰고 그 위의 점으로 선분 AB 의 중점을 답한 것이다.
 * 갈래: 1-10 과 같다(예각 · 직각 · 둔각).
 *
 * 같은 수: 삼각형의 열쇠(`triKey`) — 1-10 에서 고른 삼각형을 다시 고르지 않는다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  KIND,
  area2,
  centerOf,
  eqText,
  kindOf,
  lineOf,
  meet,
  ptsOf,
  SIDE2,
  solveLines,
  triangles,
  type Tri,
} from "./equidistant-three";
import { P, d2, drawnOf, figure, numbersOk, triKey, xy } from "./kit";

const KEY = "equidistant-three-written";
const gcdOf = (s: number, t: number): number => (t ? gcdOf(t, s % t) : Math.abs(s));

function slips(...a: Tri) {
  const ps = ptsOf(...a);
  const [l1, l2] = [lineOf(ps[0]!, ps[1]!), lineOf(ps[0]!, ps[2]!)];
  const c = centerOf(ps)!;
  // 기준 1: x, y 의 계수의 2 를 빠뜨림 → 그 식과 바른 둘째 식의 해
  const half1 = [l1[0] / 2, l1[1] / 2, l1[2]] as const;
  const p1 = meet(half1, l2)!;
  // 기준 2: 상수항을 옮길 때 부호를 바꾸지 않음
  const flip2 = [l2[0], l2[1], -l2[2]] as const;
  const p2 = meet(l1, flip2)!;
  return { ps, l1, l2, c, half1, p1, flip2, p2 };
}
const isInt = (p: Pt) => Number.isInteger(p[0]) && Number.isInteger(p[1]);

export const equidistantThreeWritten = spec<Tri>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "세 점에서 같은 거리에 있는 점 — 과정 서술",
  ability: "reasoning",
  plan: "구하는 점을 (x, y)로 놓고 PA²=PB², PA²=PC² 를 전개하여 이차항이 지워진 두 일차방정식을 세운 뒤 연립하여 푼다.",
  why: "같은 거리의 조건 둘을 일차방정식 둘로 바꾸고 연립한다. 이차항이 지워지는 까닭과 연립의 과정을 적는다.",
  concepts: [3],
  pre: [],
  bundle: "세 점에서 같은 거리",
  figure: { both: "세 점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$에서 같은 거리에 있는 점 $${P("P")}$의 좌표를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "세 점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "세 점이 한 직선 위에 있지 않고, 구하는 점의 좌표가 0 이 아닌 정수이다. 흔한 오류(계수 2 를 빠뜨림 · 상수항의 부호)로 구한 점이 정답과 다르다. 구하는 점의 두 좌표가 다르다(바꾸어 적은 오류가 드러나게).",
    branch: KIND.join(" / "),
    load: "구하는 점의 좌표의 절댓값 9 이하, 변의 길이의 제곱 100 이하",
    each: () => triangles(KEY, true),
    test: (...a) => {
      const s = slips(...a);
      const { ps, c } = s;
      const flat = [0, 1, 2].filter((i) => {
        const [p, q] = [ps[i]!, ps[(i + 1) % 3]!];
        return p[0] === q[0] || p[1] === q[1];
      }).length;
      return (
        (flat >= 1 && "축에 나란한 변이 있다(한 식이 바로 풀린다)") ||
        ((c[0] === 0 || c[1] === 0) && "구하는 점이 좌표축 위에 있다") ||
        (c[0] === c[1] && "두 좌표가 같다") ||
        ((Math.abs(c[0]) > 9 || Math.abs(c[1]) > 9) && "구하는 점이 멀다") ||
        ([0, 1, 2].some((i) => d2(ps[i]!, ps[(i + 1) % 3]!) > SIDE2) && "변이 길다") ||
        // 선분 AB 의 중점이 답이면(∠C 가 직각) 묶음에 더하는 판단을 빼도 답이 같다
        (ps[0]![0] + ps[1]![0] === 2 * c[0] && ps[0]![1] + ps[1]![1] === 2 * c[1] && "선분 AB 의 중점이 답이다") ||
        // 재검토 17: 축의 수가 제 점의 좌표로 읽혀야 한다(81)
        (!numbersOk({ dots: ps.map((at, i) => ({ at, name: "ABC"[i]! })), polygons: [ps] }) &&
          "축의 수가 다른 점선이나 축에 붙는다") ||
        ((!isInt(s.p1) || !isInt(s.p2)) && "흔한 오류의 점이 정수가 아니다") ||
        ((xy(...s.p1) === xy(...c) || xy(...s.p2) === xy(...c)) && "흔한 오류가 정답과 같다")
      );
    },
    // 같은 점을 묻는 객관식과만 함께 센다(둘레 · 모양은 다른 판단 — equidistant-three 의 주석)
    twin: (...a) => "o" + triKey(ptsOf(...a)),
    same: (...a) => ["o" + triKey(ptsOf(...a))],
    count: 10,
    drop: (...a) => {
      const ps = ptsOf(...a);
      return `$${xy((ps[0]![0] + ps[1]![0]) / 2, (ps[0]![1] + ps[1]![1]) / 2)}$`;
    },
    audit: (...a) => {
      const s = slips(...a);
      // 대안: PB²=PC² 와 PA²=PB² 로 연립해도 같은 점
      const lbc = lineOf(s.ps[1]!, s.ps[2]!);
      const alt = meet(s.l1, lbc);
      if (!alt || xy(...alt) !== xy(...s.c)) return "대안(다른 짝)의 점이 정답과 다르다";
      if (xy(...s.p1) === xy(...s.c)) return "기준 1 의 오류가 정답과 같다";
      if (xy(...s.p2) === xy(...s.c)) return "기준 2 의 오류가 정답과 같다";
      if (s.c[0] === s.c[1]) return "기준 3 의 오류가 정답과 같다";
      return false;
    },
  },
  make(...a) {
    const s = slips(...a);
    const L = solveLines(...a);
    const { ps, c } = s;
    return {
      branch: KIND[kindOf(ps)]!,
      slots: [...a],
      answer: `$${xy(c[0], c[1])}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("PA")}}=\\overline{${P("PB")}}=\\overline{${P("PC")}}$이므로 $\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2$, $\\overline{${P("PA")}}^2=\\overline{${P("PC")}}^2$이다.`,
        [
          L.ab,
          "$\\overline{\\mathrm{PA}}^2=\\overline{\\mathrm{PB}}^2$을 좌표로 세웠으나 전개하여 일차방정식으로 정리하지 못했다.",
          `세 등식 $\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2$, $\\overline{${P("PB")}}^2=\\overline{${P("PC")}}^2$, $\\overline{${P("PA")}}^2=\\overline{${P("PC")}}^2$ 가운데 서로 다른 둘을 골라 그 하나를 전개하여 일차방정식으로 정리해도 된다.`,
          `$x$, $y$의 계수의 $2$를 빠뜨려 $${eqText(...s.half1)}$로 정리하고 점 $${xy(...s.p1)}$을 얻었다.`,
          undefined,
          { evidence: "같은 거리의 등식 하나를 전개하여 얻은 일차방정식" },
        ],
        [
          L.ac,
          "$\\overline{\\mathrm{PA}}^2=\\overline{\\mathrm{PC}}^2$을 좌표로 세웠으나 전개하여 일차방정식으로 정리하지 못했다.",
          `세 등식 가운데 서로 다른 둘을 고른 풀이에서는 앞의 기준에서 쓰지 않은 다른 하나를 전개하여 일차방정식으로 정리해도 된다.`,
          `상수항을 옮길 때 부호를 바꾸지 않아 $${eqText(...s.flip2)}$로 정리하고 점 $${xy(...s.p2)}$을 얻었다.`,
          undefined,
          { evidence: "앞의 것과 다른 같은 거리의 등식을 전개하여 얻은 일차방정식" },
        ],
        [
          L.both,
          "한 문자를 소거하여 그 문자의 값은 구했으나 다른 문자의 값을 구하지 못했다.",
          "다른 짝의 등식에서 얻은 두 일차방정식을 연립해도 같은 점을 얻는다. 한 일차방정식을 한 문자에 대하여 풀어 다른 일차방정식에 대입해도 된다.",
          `연립하여 구한 값을 바꾸어 적어 점 $${xy(c[1], c[0])}$을 얻었다.`,
          undefined,
          { evidence: "두 일차방정식을 연립하여 구한 $x$, $y$의 값" },
        ],
        `따라서 점 $${P("P")}$의 좌표는 $${xy(c[0], c[1])}$이다.`,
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
      "그림에 세 점이 없습니다.",
    );
    // 다른 길: 격자점을 차례로 넣어 세 점까지의 거리의 제곱이 모두 같은 점을 찾는다.
    const hits: Pt[] = [];
    for (let x = -30; x <= 30; x++)
      for (let y = -30; y <= 30; y++) {
        const s = ps.map((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2);
        if (s[0] === s[1] && s[1] === s[2]) hits.push([x, y]);
      }
    need(hits.length === 1, "세 점에서 같은 거리에 있는 격자점이 하나가 아닙니다.");
    const [x, y] = hits[0]!;
    // 채점 줄 1, 2 의 중간값: PA²=PB², PA²=PC² 를 정리한 일차방정식의 우변(공약수로 나누고 첫 계수를 양수로)
    const right = (q: Pt) => {
      const [u, w, c] = [2 * (q[0] - ps[0]![0]), 2 * (q[1] - ps[0]![1]), q[0] ** 2 + q[1] ** 2 - ps[0]![0] ** 2 - ps[0]![1] ** 2];
      let g = 0;
      for (const t of [u, w, c]) g = t ? (g ? gcdOf(g, t) : Math.abs(t)) : g;
      return (c / g) * ((u || w) < 0 ? -1 : 1);
    };
    return withGraph(
      res(`$(${x}, ${y})$`, [right(ps[1]!)], [right(ps[2]!)], [x, y]),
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
