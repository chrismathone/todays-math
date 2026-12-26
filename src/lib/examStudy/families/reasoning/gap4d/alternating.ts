import { fig } from "../../../../middle/gap2/midV";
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
  type Case,
  type ReasoningFamily,
} from "./shared";
import { line } from "../gap4/shared";
const edges = (s: string) =>
  s
    .split(" ")
    .map((n) => seg(n))
    .join("=");
const start = m`원 $${r("O")}$에 내접하는 팔각형 $${r("ABCDEFGH")}$에서 $${edges("AB CD EF GH")}=#\sqrt{2}$이고`;
const direct = m`${start.replace("#", "")} $${edges("BC DE FG HA")}=#$이다. $${ang("AOC")}$의 크기가 $${deg(90)}$인 까닭을 쓰고, 이 원의 반지름의 길이를 구하는 과정을 설명하시오.`;
const reverse = m`${start} $${edges("BC DE FG HA")}$이다. 이 원의 넓이가 $\dfrac{#}{2}\pi$일 때, $${ang("ABC")}$의 크기가 $${deg(135)}$인 까닭을 쓰고, 변 $${seg("BC")}$의 길이를 구하는 과정을 설명하시오.`;
function drawing(p: number, q: number) {
  const b = q / 2,
    a = b + p;
  const f = fit(
    withCircle(
      fig({
        pts: {
          O: [0, 0],
          A: [-a, b],
          B: [-b, a],
          C: [b, a],
          D: [a, b],
          E: [a, -b],
          F: [b, -a],
          G: [-b, -a],
          H: [-a, -b],
        },
        segs: ["AB", "BC", "CD", "DE", "EF", "FG", "GH", "HA"],
        names: "ABCDEFGHO",
        sides: {
          A: 160,
          B: 105,
          C: 75,
          D: 20,
          E: 340,
          F: 285,
          G: 255,
          H: 200,
          O: 90,
        },
        size: 200,
      }),
      "O",
      "A",
    ),
  );
  const points = f.points as Record<string, object>;
  return { ...f, points: { ...points, O: { ...points.O, dot: true } } };
}
function item(back: boolean): Case {
  const p = back ? 4 : 1,
    q = back ? 9 : 6,
    N = p * p + (p + q) ** 2;
  const side = seg("BC"),
    target = back ? q : 5;
  const fact = back
    ? m`${ang("ABC")}=${deg(135)}`
    : m`${ang("AOC")}=${deg(90)}`;
  const partial = back
    ? m`$${ang("AOC")}=${deg(90)}$까지만 보이면 $1$점이다.`
    : "중심각이 두 종류인 것은 썼으나 두 각의 합을 구한 근거를 빠뜨렸다.";
  const value = back ? m`(4+x)^{2}=${N - p * p}` : m`${seg("AC")}^{2}=50`;
  return {
    branch: back ? "원의 넓이에서 한 변을 거꾸로 찾기" : "두 현에서 반지름으로",
    parameters: { p, q },
    content: back
      ? reverse.replace("#", String(p)).replace("#", String(N))
      : direct.replace("#", String(q)),
    answer: answer(String(target)),
    figureSpec: drawing(p, q),
    steps: [
      m`한 변에 딸린 호가 반원 이상이라면 같은 길이의 다른 변 하나가 나머지 호를 전부 차지하여 여섯 변이 놓일 자리가 없다.`,
      m`길이가 같은 현에 대응하는 작은 호의 길이는 같다. $${ang("AOB")}=a$, $${ang("BOC")}=b$라 하면 $4(a+b)=${deg(360)}$이다.`,
      m`따라서 $a+b=${deg(90)}$이므로 $${ang("AOC")}=${deg(90)}$이다.`,
      m`각 변에 딸린 호가 반원보다 작으므로 중심 $${r("O")}$는 각 변을 지나는 직선에 대하여 나머지 꼭짓점들과 같은 쪽에 있다. 따라서 점 $${r("O")}$는 $${ang("ABC")}$의 내부에 있다.`,
      m`$${seg("OA")}=${seg("OB")}=${seg("OC")}$이므로 두 이등변삼각형의 밑각을 더하면 $${ang("ABC")}=${ang("ABO")}+${ang("OBC")}$이다.`,
      m`따라서 $${ang("ABC")}=\dfrac{${deg(180)}-a}{2}+\dfrac{${deg(180)}-b}{2}=\dfrac{${deg(360)}-${deg(90)}}{2}$이므로 $${ang("ABC")}=${deg(135)}$이다.`,
      m`점 $${r("A")}$에서 직선 $${line("BC")}$에 내린 수선의 발을 $${r("K")}$라 한다. $${ang("ABC")}$가 둔각이므로 $${r("K")}$는 $${r("B")}$ 쪽 연장선 위에 있어 $${ang("ABK")}=${deg(45)}$이다.`,
      m`직각이등변삼각형 $${r("ABK")}$에서 $${seg("AK")}=${seg("BK")}=${p}$이고 $${seg("CK")}=${side}+${p}$이다.`,
      ...(back
        ? [
            m`원의 반지름을 $u$라 하면 $\pi u^{2}=\dfrac{${N}}{2}\pi$이다. 직각삼각형 $${r("AOC")}$에서 $${seg("AC")}^{2}=2u^{2}=${N}$이다.`,
            m`$${side}=x$라 하면 직각삼각형 $${r("AKC")}$에서 $4^{2}+(4+x)^{2}=${N}$이므로 $${value}$이다.`,
            m`$4+x>0$이므로 $4+x=${p + q}$이다. 따라서 $x=${q}$이다.`,
          ]
        : [
            m`직각삼각형 $${r("AKC")}$에서 $${seg("AC")}^{2}=1^{2}+(6+1)^{2}$이므로 $${value}$이다.`,
            m`반지름을 $u$라 하면 직각삼각형 $${r("AOC")}$에서 $2u^{2}=50$이다.`,
            m`$u^{2}=25$이고 $u>0$이므로 반지름의 길이는 $5$이다.`,
          ]),
    ],
    methods: [
      mark(
        m`같은 길이의 현을 묶어${back ? " 두 중심각의 합이 직각임을 보이고 두 이등변삼각형의 밑각을 더해" : ""} $${fact}$임을 설명한다.`,
        m`${partial} 정팔각형이라고 놓아 $${deg(135)}$를 얻은 답은 이 기준에서 $0$점이다.`,
        "같은 길이의 호끼리 묶어 각을 설명해도 만점이다.",
        "두 종류의 현에 대응하는 중심각을 모두 같은 크기로 놓았다.",
      ),
      secondMark(
        m`수선을 이용해 $${value}$의 식을 세우고 ${back ? "변의 길이를" : "반지름을"} 구한다.`,
        "수선의 길이는 구했으나 연장한 부분을 빠뜨렸다.",
        "요구한 까닭을 보인 뒤 다른 보조선이나 식으로 같은 결론을 옳게 이끌어도 만점이다.",
        "두 현이 이루는 각을 직각으로 놓고 피타고라스 정리를 썼다.",
      ),
    ],
  };
}
// 원점으로부터 거리가 같은 조건을 두 꼭짓점의 좌표로 푼다.
function read(c: string) {
  const back = c.includes("넓이가");
  const [p, n] = (back ? numbers(c, reverse) : [1, ...numbers(c, direct)]) as [
    number,
    number,
  ];
  const R2 = back ? n / 2 : (p + n / 2) ** 2 + (n / 2) ** 2;
  const q = back ? square(2 * R2 - p * p) - p : n;
  need(q > 0);
  return { p, q, back, value: back ? q : square(R2) };
}
export const alternatingReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-alternating-chords",
  grade: "중3",
  section: "원과 현",
  title: "내접팔각형의 이웃한 두 현과 중심각",
  geometryPoints: "ABCDEFGHOK",
  difficulty: "심화중",
  directSelectionOnly: true,
  insight:
    "같은 길이의 현의 개수를 세면 각 중심각을 따로 구하지 않아도 이웃한 두 중심각의 합을 알 수 있다. 연장선에 내린 수선으로 대각선의 길이를 구한다.",
  cases: [item(false), item(true)],
  solve(content, f) {
    const { p, q, value } = read(content);
    checkDrawing(f, drawing(p, q));
    return answer(String(value));
  },
  methodEvidence(content) {
    const { back, p, q } = read(content);
    return back
      ? [[m`${ang("ABC")}=${deg(135)}`], [`(${p}+x)^{2}=${(p + q) ** 2}`]]
      : [
          [m`${ang("AOC")}=${deg(90)}`],
          [`${seg("AC")}^{2}=${p * p + (p + q) ** 2}`],
        ];
  },
};
