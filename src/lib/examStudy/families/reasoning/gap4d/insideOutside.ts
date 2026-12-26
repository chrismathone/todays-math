import { fig, type XY } from "../../../../middle/gap2/midV";
import { fit, polar, withCircle } from "../../../../middle/gap2/midW";
import {
  ang,
  answer,
  secondMark,
  checkDrawing,
  deg,
  m,
  mark,
  need,
  numbers,
  r,
  type Case,
  type ReasoningFamily,
} from "./shared";
import { arc, seg } from "../gap4/shared";
const lead = m`원 $${r("O")}$ 위에 네 점 $${r("A")}$, $${r("B")}$, $${r("C")}$, $${r("D")}$가 이 순서로 있다. 두 현 $${seg("AC")}$, $${seg("BD")}$의 교점을 $${r("E")}$라 하고, 두 현 $${seg("AB")}$, $${seg("DC")}$를 각각 $${r("B")}$, $${r("C")}$ 쪽으로 연장하여 만나는 점을 $${r("P")}$라 하자. $${ang("AED")}=${deg("#")}$, $${ang("APD")}=${deg("#")}$이다.`;
const form = (sum: boolean) =>
  m`${lead} 두 삼각형의 외각의 성질로 두 식을 세우고, ${sum ? "두 식을 더하는" : "두 식을 빼는"} 까닭을 밝혀 $${ang(sum ? "ABD" : "BAC")}$의 크기를 구하는 과정을 설명하시오.`;
function picture(x: number, y: number) {
  // 두 각이 고정하지 않는 호 AB와 CD는 같은 길이라는 추가 단서를 주지 않는다.
  const z = 180 - x - y;
  const at = (t: number) => polar(1, t);
  const A = at(270 - x),
    B = at(90 + y + 7),
    C = at(90 - y + 7),
    D = at(270 + x);
  function meet(a: XY, b: XY, c: XY, d: XY): XY {
    const [p, q] = [b[0] - a[0], b[1] - a[1]],
      [u, v] = [d[0] - c[0], d[1] - c[1]];
    const l = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / (p * v - q * u);
    return [a[0] + p * l, a[1] + q * l];
  }
  need(z > 7);
  const E = meet(A, C, B, D),
    P = meet(A, B, D, C);
  const f = fit(
    withCircle(
      fig({
        pts: { A, B, C, D, P, E, O: [0, 0] },
        segs: ["AP", "DP", "AE", "EC", "BE", "ED"],
        names: "ABCDEPO",
        sides: { A: 210, D: 330, P: 90, B: 140, C: 40, E: 90 },
        size: 267,
      }),
      "O",
      "A",
    ),
  );
  return {
    ...f,
    points: {
      ...(f.points as object),
      O: { ...(f.points as Record<string, object>).O, dot: true },
    },
    labels: { ...(f.labels as object), E: { text: "E", dx: 0, dy: -19 } },
  };
}
function item(sum: boolean): Case {
  const [x, y] = sum ? [88, 26] : [74, 33];
  const e = x + y,
    p = x - y,
    d = sum ? x : y,
    v = sum ? "x" : "y";
  const eq = `x+y=${e}`,
    ext = `x-y=${p}`;
  const twice = `2${v}=${2 * d}`;
  return {
    parameters: { e, p, sum },
    branch: sum ? "합으로 호 AD의 원주각 찾기" : "차로 호 BC의 원주각 찾기",
    content: form(sum).replace("#", String(e)).replace("#", String(p)),
    figureSpec: picture(x, y),
    answer: answer(deg(d)),
    steps: [
      m`$${ang("ABD")}=x^{\circ}$, $${ang("BAC")}=y^{\circ}$라 한다.`,
      m`$${ang("AED")}$는 삼각형 $${r("ABE")}$의 외각이므로 $${eq}$이다.`,
      m`호 $${arc("BC")}$에 대한 원주각이므로 $${ang("BDP")}=${ang("BAC")}=y^{\circ}$이다.`,
      m`삼각형 $${r("PBD")}$에서 $${ang("ABD")}$는 외각이므로 $x=${p}+y$이다. 즉 $${ext}$이다.`,
      sum
        ? m`두 식을 더하면 $y$가 없어지고 $x$가 두 번 남아 $2x=${e}+${p}$이므로 $${twice}$이다.`
        : m`첫째 식에서 둘째 식을 빼면 $x$가 없어지고 $y-(-y)=2y$이므로 $${twice}$이다.`,
      m`따라서 $${v}=${d}$이므로 구하는 각의 크기는 $${deg(d)}$이다.`,
    ],
    methods: [
      mark(
        m`같은 호의 원주각과 두 외각의 성질을 이용해 $${eq}$, $${ext}$의 두 식을 얻는다.`,
        "외각 하나를 근거와 함께 옳게 나타냈거나, 두 식은 맞지만 같은 호 또는 외각의 근거를 빠뜨리면 $1$점이다.",
        "변수의 이름이나 두 식의 순서를 바꾸어도 만점이다.",
        "두 교각을 모두 원주각의 합으로 나타냈다.",
      ),
      secondMark(
        m`두 식의 ${sum ? "합" : "차"}에서 어느 항이 없어지고 어느 항이 두 번 남는지 식이나 말로 보여 $${twice}$에서 $${deg(d)}$를 구한다.`,
        "결합 결과만 쓰고 소거 이유를 생략하면 $1$점이다.",
        `대입한 식이 두 식을 ${sum ? "더한" : "뺀"} 결과와 같음을 보여도 만점이다.`,
        "두 식을 결합한 결과를 그대로 각의 크기로 썼다.",
      ),
    ],
  };
}
function read(c: string) {
  const sum = c.includes("더하는");
  const [e, p] = numbers(c, form(sum)) as [number, number];
  // 두 현에 대한 호의 중심각은 교각의 합과 차다.
  const ad = e + p,
    bc = e - p;
  need(p > 0 && bc > 0 && ad + bc < 360);
  return { sum, x: ad / 2, y: bc / 2 };
}
export const insideOutsideReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-two-exterior-angles",
  grade: "중3",
  section: "원주각",
  title: "원 안과 밖의 두 교각에서 외각의 식을 더하거나 빼는 까닭",
  difficulty: "심화하",
  geometryPoints: "ABCDEPO",
  directSelectionOnly: true,
  insight:
    "같은 호의 원주각을 두 삼각형에 함께 쓰고, 두 식을 결합했을 때 어느 각이 없어지고 어느 각이 두 번 남는지 밝힌다.",
  cases: [item(false), item(true)],
  solve(c, f) {
    const { x, y, sum } = read(c);
    checkDrawing(f, picture(x, y));
    return answer(deg(sum ? x : y));
  },
  methodEvidence(c) {
    const { x, y, sum } = read(c);
    return [
      [`x+y=${x + y}`, `x-y=${x - y}`],
      [`2${sum ? "x" : "y"}=${2 * (sum ? x : y)}`],
    ];
  },
};
