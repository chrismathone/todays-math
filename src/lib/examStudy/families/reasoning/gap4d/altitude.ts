import { fig, type XY } from "../../../../middle/gap2/midV";
import { fit, withCircle } from "../../../../middle/gap2/midW";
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
  seg,
  square,
  tri,
  type Case,
  type ReasoningFamily,
} from "./shared";

import { arc } from "../gap4/shared";
const start = m`원 $${r("O")}$ 위의 두 점 $${r("C")}$와 $${r("D")}$는 지름 $${seg("AB")}$를 포함하는 직선의 서로 다른 쪽에 있다. 점 $${r("B")}$에서 현 $${seg("CD")}$에 내린 수선의 발을 $${r("H")}$라 하자.`;
const similar = m`두 삼각형 $${r("BCH")}$와 $${r("BAD")}$가 닮은 까닭을 쓰고,`;
const straight = m`${start} $${seg("AB")}=#$, $${seg("AC")}=#$, $${seg("AD")}=#$이다. ${similar} $${seg("BH")}$의 길이를 구하는 과정을 설명하시오.`;
const inverse = m`${start} $${seg("BC")}=#$, $${seg("BD")}=#$, $${seg("BH")}=#$이다. ${similar} 지름 $${seg("AB")}$의 길이를 구하는 과정을 설명하시오.`;
function drawing(d: number, p: number, q: number, back: boolean) {
  const on = (x: number, k: number): XY => [
    d - (x * x) / d,
    k * x * Math.sqrt(1 - (x * x) / (d * d)),
  ];
  const C = on(p, 1),
    D = on(q, -1);
  const [u, v] = [D[0] - C[0], D[1] - C[1]];
  const t = ((d - C[0]) * u - C[1] * v) / (u * u + v * v);
  const H: XY = [C[0] + t * u, C[1] + t * v];
  const spec = fit(
    withCircle(
      fig({
        pts: { O: [d / 2, 0], A: [0, 0], B: [d, 0], C, D, H },
        segs: [
          "AB",
          "AC",
          "AD",
          "CH",
          "HD",
          "BH",
          ...(back ? ["BC", "BD"] : []),
        ],
        rights: [["C", "H", "B"]],
        names: "OABCDH",
        sides: { A: 180, B: 0, C: 90, D: 270, H: 180 },
        size: 223,
      }),
      "O",
      "A",
    ),
  );
  const points = spec.points as Record<string, object>;
  return {
    ...spec,
    points: { ...points, O: { ...points.O, dot: true } },
    labels: {
      ...(spec.labels as object),
      O: { text: "O", dx: -7, dy: 16 },
      H: { text: "H", dx: back ? -15 : 16, dy: back ? -4 : 4, font_size: 15 },
    },
  };
}
function item(back: boolean): Case {
  const [d, a, b, p, q, h] = back
    ? ([145, 116, 100, 87, 105, 63] as const)
    : ([125, 35, 100, 120, 75, 72] as const);
  const ask = back ? "AB" : "BH",
    v = back ? d : h;
  const relation = m`${tri("BCH")}\sim${tri("BAD")}`;
  const proportion = `${seg("BH")}:${seg("BD")}=${seg("BC")}:${seg("BA")}`;
  return {
    branch: back
      ? "두 현과 높이에서 지름 찾기"
      : "두 직각변을 복원한 뒤 높이 찾기",
    parameters: {
      back,
      first: back ? p : d,
      second: back ? q : a,
      third: back ? h : b,
    },
    content: (back ? inverse : straight)
      .replace("#", String(back ? p : d))
      .replace("#", String(back ? q : a))
      .replace("#", String(back ? h : b)),
    answer: answer(String(v)),
    figureSpec: drawing(d, p, q, back),
    steps: [
      m`지름에 대한 원주각이므로 $${ang("ADB")}=${ang("ACB")}=${deg(90)}$이다.`,
      m`같은 호 $${arc("BD")}$에 대한 원주각이므로 $${ang("BCD")}=${ang("BAD")}$이다. 같은 방법으로 $${ang("BDC")}=${ang("BAC")}$이다.`,
      m`두 각 $${ang("BCD")}$와 $${ang("BDC")}$가 모두 예각이므로 $${r("H")}$는 $${r("C")}$와 $${r("D")}$ 사이에 있다.`,
      m`그러므로 $${ang("BCH")}=${ang("BAD")}$이고 $${ang("BHC")}=${ang("BDA")}=${deg(90)}$이므로 $${relation}$이다.`,
      ...(back
        ? []
        : [
            m`피타고라스 정리에 의하여 $${seg("BC")}=\sqrt{${d}^{2}-${a}^{2}}=${p}$, $${seg("BD")}=\sqrt{${d}^{2}-${b}^{2}}=${q}$이다.`,
          ]),
      m`닮은 두 삼각형의 대응변으로 비례식을 세우면 $${proportion}$이다.`,
      m`따라서 $${seg(ask)}=\dfrac{${p}\times${q}}{${back ? h : d}}$이므로 $${seg(ask)}=${v}$이다.`,
    ],
    methods: [
      mark(
        m`같은 호에 대한 원주각과 두 직각을 근거로 $${relation}$임을 밝힌다.`,
        "크기가 같은 각은 맞게 짚었으나 그 까닭을 빠뜨렸다.",
        "같은 호의 원주각으로 다른 한 쌍의 예각이 같음을 보여도 만점이다.",
        "빗변과 직각변을 같은 위치의 변이라고 보았다.",
      ),
      secondMark(
        m`$${proportion}$에 변의 길이를 넣어 $${seg(ask)}=${v}$임을 보인다.`,
        "대응변은 맞게 짝지었으나 비례식에서 대각선 방향의 두 수를 곱하지 못했다.",
        m`$${tri("BDH")}\sim${tri("BAC")}$에서 같은 비례식을 얻어도 만점이다.`,
        "닮음비의 한쪽만 뒤집었다.",
      ),
    ],
  };
}
function read(c: string) {
  const back = c.includes("지름 $" + seg("AB") + "$의 길이");
  const [a, b, h] = numbers(c, back ? inverse : straight) as [
    number,
    number,
    number,
  ];
  // 두 직각삼각형의 길이를 복원하고, BCD의 넓이를 밑변 CD로 나누어 검산한다.
  const p = back ? a : square(a * a - b * b),
    q = back ? b : square(a * a - h * h);
  const d = back ? (p * q) / h : a;
  need(Number.isInteger(d) && d > Math.max(p, q));
  const u = square(d * d - p * p),
    v = square(d * d - q * q);
  const twice = (p * q * (p * v + q * u)) / (d * d);
  const chord = Math.hypot((p * p - q * q) / d, (p * u + q * v) / d);
  const altitude = Math.round(twice / chord);
  need(Math.abs(twice - altitude * chord) < 1e-6 && (!back || altitude === h));
  return { back, p, q, d, altitude };
}
export const altitudeReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-chord-altitude",
  grade: "중3",
  section: "원주각",
  title: "같은 호에 대한 원주각으로 수선과 지름의 길이 잇기",
  difficulty: "심화하",
  geometryPoints: "OABCDH",
  directSelectionOnly: true,
  insight:
    "지름에 대한 직각과 같은 호에 대한 원주각을 각각 짚으면 지름을 빗변으로 하는 삼각형과 수선을 한 변으로 하는 삼각형의 닮음을 밝힐 수 있다.",
  cases: [item(false), item(true)],
  solve(c, f) {
    const { d, p, q, back, altitude } = read(c);
    checkDrawing(f, drawing(d, p, q, back));
    return answer(String(back ? d : altitude));
  },
  methodEvidence(c) {
    const { back, d, altitude } = read(c);
    return [
      [m`${tri("BCH")}\sim${tri("BAD")}`],
      [`${seg(back ? "AB" : "BH")}=${back ? d : altitude}`],
    ];
  },
};
