import { fig } from "../../../../middle/gap2/midV";
import { fit, withCircle } from "../../../../middle/gap2/midW";
import {
  answer,
  secondMark,
  checkDrawing,
  m,
  mark,
  need,
  numbers,
  r,
  root,
  seg,
  type Case,
  type ReasoningFamily,
} from "./shared";

const pi = (n: number) => `${n}\\pi`;
const lead = m`원 $${r("O")}$에 외접하는 등변사다리꼴 $${r("ABCD")}$에서 $${seg("AD")}\parallel${seg("BC")}$, $${seg("AD")}=#$, $${seg("BC")}=#$이다. 이 사다리꼴의 높이가 원의 지름과 같은 까닭을 쓰고,`;
const disk = lead + " 이 원의 넓이를 구하는 과정을 설명하시오.";
const rim =
  lead +
  " 사다리꼴 안에서 원의 내부를 제외한 부분의 넓이를 구하는 과정을 설명하시오.";
function draw(u: number, v: number) {
  const h = Math.sqrt(u * v);
  const f = fit(
    withCircle(
      fig({
        pts: {
          A: [-u / 2, h],
          D: [u / 2, h],
          B: [-v / 2, 0],
          C: [v / 2, 0],
          O: [0, h / 2],
          T: [0, 0],
        },
        segs: ["AB", "BC", "CD", "DA"],
        names: "ABCDO",
        sides: { O: 90, A: 140, D: 40 },
        size: 208,
      }),
      "O",
      "T",
    ),
  );
  const points = f.points as Record<string, object>;
  return { ...f, points: { ...points, O: { ...points.O, dot: true } } };
}
function item(outer: boolean): Case {
  const u = outer ? 8 : 6,
    v = outer ? 32 : 18,
    h = outer ? "16" : root(6, 3);
  const side = (u + v) / 2,
    base = (v - u) / 2,
    radius = outer ? "8" : root(3, 3),
    area = pi((u * v) / 4);
  const length = `${seg("AB")}=${side}`;
  const height = `${seg("AH")}=${h}`;
  return {
    parameters: { u, v },
    branch: outer ? "전체에서 빼는 넓이" : "원의 넓이",
    content: (outer ? rim : disk)
      .replace("#", String(u))
      .replace("#", String(v)),
    answer: answer(outer ? `320-${area}` : area),
    figureSpec: draw(u, v),
    steps: [
      m`한 점에서 원에 그은 두 접선의 길이는 같으므로 $${seg("AB")}+${seg("CD")}=${seg("AD")}+${seg("BC")}=${u + v}$이다.`,
      m`두 옆변의 길이가 같으므로 $${length}$이다. 두 점 $${r("A")}$, $${r("D")}$에서 밑변 $${seg("BC")}$에 내린 수선의 발을 차례로 $${r("H")}$, $${r("K")}$라 한다.`,
      m`양끝의 두 직각삼각형이 합동이고 $${seg("HK")}=${u}$이므로 $${seg("BH")}=\dfrac{${v}-${u}}{2}=${base}$이다.`,
      m`피타고라스 정리에 의하여 $${seg("AH")}=\sqrt{${side}^{2}-${base}^{2}}=${h}$이다.`,
      m`중심에서 두 밑변의 접점으로 그은 두 반지름은 각각 평행한 두 밑변에 수직이고 서로 반대 방향이다. 따라서 두 접점을 이은 지름의 길이는 사다리꼴의 높이와 같다.`,
      m`원의 반지름의 길이는 $${radius}$이므로 원의 넓이는 $${area}$이다.`,
      ...(outer
        ? [
            m`사다리꼴의 넓이는 $\dfrac{1}{2}\times(8+32)\times16=320$이므로 구하는 넓이는 $320-64\pi$이다.`,
          ]
        : []),
    ],
    methods: [
      mark(
        m`외접사각형의 성질과 등변 조건으로 $${length}$${outer ? "을" : "를"} 얻고 $${height}$의 관계를 보인다.`,
        "옆변의 길이는 구했으나 두 밑변의 차를 나누는 데서 틀렸다.",
        "옆변을 나눈 두 접선의 길이의 곱이 반지름의 제곱임을 보여도 만점이다.",
        "밑변의 길이의 차를 통째로 직각변으로 썼다.",
      ),
      secondMark(
        outer
          ? m`평행한 두 접선에 수직인 반지름으로 높이가 지름인 까닭을 설명한다($1$점). 반지름이 $8$이므로 사다리꼴의 넓이에서 원의 넓이를 빼 $\dfrac{(8+32)\times16}{2}-${area}=320-64\pi$를 구한다($1$점).`
          : m`평행한 두 접선에 수직인 반지름으로 높이가 지름인 까닭을 설명한다($1$점). 반지름 $3\sqrt{3}$에서 원의 넓이 $${area}$를 구한다($1$점).`,
        "지름에 대한 설명과 요구한 넓이 계산 중 하나만 맞히면 $1$점이다.",
        "요구한 까닭을 보인 뒤 다른 보조선이나 식으로 같은 결론을 옳게 이끌어도 만점이다.",
        "높이를 반지름으로 사용했다.",
      ),
    ],
  };
}
function read(c: string) {
  const outer = c.includes("제외한");
  const [u, v] = numbers(c, outer ? rim : disk) as [number, number];
  need(v > u);
  // 중심 O와 한 옆변의 거리가 h/2인 조건으로 검산한다.
  const h = Math.sqrt(u * v),
    leg = Math.hypot(h, (v - u) / 2);
  const distance = (h * (u + v)) / (4 * leg);
  need(
    Math.abs(distance - h / 2) < 1e-9 &&
      Math.abs(distance * distance - Math.round(distance * distance)) < 1e-8,
  );
  return { outer, u, v, leg, h, diskArea: pi(Math.round(distance * distance)) };
}
export const tangentReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-trapezoid-diameter",
  grade: "중3",
  section: "원의 접선",
  title: "외접하는 등변사다리꼴의 두 밑변과 원의 넓이",
  difficulty: "심화하",
  geometryPoints: "ABCDOHK",
  directSelectionOnly: true,
  insight:
    "접선의 길이가 같은 쌍을 찾아 옆변을 구하고 평행한 두 밑변의 접점을 잇는 선분이 왜 한 지름을 이루는지 설명한다.",
  cases: [item(false), item(true)],
  solve(c, f) {
    const { u, v, h, outer, diskArea } = read(c);
    checkDrawing(f, draw(u, v));
    return answer(outer ? `${((u + v) * h) / 2}-${diskArea}` : diskArea);
  },
  methodEvidence(c) {
    const { leg, diskArea } = read(c);
    return [[`${seg("AB")}=${leg}`], [diskArea]];
  },
};
