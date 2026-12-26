import { fig, type XY } from "../../../../middle/gap2/midV";
import { fit, polar } from "../../../../middle/gap2/midW";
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
  root,
  seg,
  tri,
  type Case,
  type ReasoningFamily,
} from "./shared";

function picture(obtuse: boolean) {
  const a = obtuse ? 30 : 45,
    b = obtuse ? 120 : 45;
  const A = polar(obtuse ? Math.sqrt(3) : 1, 180),
    B = polar(obtuse ? 1 : Math.sqrt(2), 180 - a),
    C = polar(1, 180 - a - b);
  const O: XY = [0, 0];
  return fit(
    fig({
      pts: { O, A, B, C },
      segs: ["OA", "OB", "OC", "AB", "BC", "AC"],
      names: "OABC",
      sides: { A: 180, B: 105, C: 20, O: 290 },
      size: 223,
    }),
  );
}
const arrow = (n: string) => m`\overrightarrow{${r(n)}}`;
const head = m`점 $${r("O")}$에서 나가는 세 반직선 $${arrow("OA")}$, $${arrow("OB")}$, $${arrow("OC")}$가 이 순서로 놓여 있고 세 반직선은 한 평각 안에 있다. 세 삼각형 $${tri("OAB")}$, $${tri("OBC")}$, $${tri("OAC")}$의 넓이는 모두 같다.`;
const long = m`${head} $${ang("AOB")}=${deg(30)}$, $${ang("BOC")}=${deg(120)}$, $${seg("OA")}=#\sqrt{3}$이다. 두 둔각의 보각으로 높이를 구할 수 있는 까닭을 쓰고, $${seg("OB")}$와 $${seg("OC")}$의 길이를 구하는 과정을 설명하시오.`;
const short = m`${head} $${ang("AOB")}=${deg(45)}$, $${ang("BOC")}=${deg(45)}$이고 삼각형 $${r("OAC")}$의 넓이는 $#$이다. 세 길이의 비 $${seg("OA")}:${seg("OB")}:${seg("OC")}$가 어떻게 정해지는지 밝히고, $${seg("OB")}$의 길이를 구하는 과정을 설명하시오.`;
const claim = m`${seg("OA")}:${seg("OB")}:${seg("OC")}`;
const result = (wide: boolean, n: number) =>
  wide
    ? answer(`${seg("OB")}=${seg("OC")}=${n}`)
    : answer(m`${claim}=1:\sqrt{2}:1`) +
      ", " +
      answer(`${seg("OB")}=${root(n, 2)}`);
function item(wide: boolean): Case {
  const k = wide ? 7 : 8;
  const angle = wide ? 150 : 90;
  const a = wide ? m`\sqrt{3}` : "1",
    b = wide ? "1" : m`\sqrt{2}`;
  const ratio = `${claim}=${a}:${b}:1`;
  const formula = wide ? m`ab=\sqrt{3}bc=ac` : m`ab=bc=\sqrt{2}ac`;
  const reduce = wide ? m`a=\sqrt{3}c` : "a=c";
  return {
    branch: wide ? "둔각이 둘인 경우" : "직각과 넓이를 준 경우",
    parameters: { angle, k },
    content: (wide ? long : short).replace("#", String(wide ? k : (k * k) / 2)),
    answer: result(wide, k),
    figureSpec: picture(wide),
    steps: [
      m`$${seg("OA")}=a$, $${seg("OB")}=b$, $${seg("OC")}=c$라 하면 $${ang("AOC")}=${deg(angle)}$이다.`,
      wide
        ? m`둔각인 꼭짓점 쪽으로 밑변을 연장하여 높이를 구하면 직각삼각형에 쓰는 각은 그 둔각의 보각이다. 끼인각이 $120^{\circ}$, $150^{\circ}$일 때 보각은 각각 $60^{\circ}$, $30^{\circ}$이므로 세 넓이에 쓸 사인 값은 차례로 $\dfrac{1}{2}$, $\dfrac{\sqrt{3}}{2}$, $\dfrac{1}{2}$이다.`
        : m`처음 두 삼각형의 넓이는 $\dfrac{\sqrt{2}}{4}ab$, $\dfrac{\sqrt{2}}{4}bc$이고 마지막 삼각형의 넓이는 $\dfrac{1}{2}ac$이다.`,
      wide
        ? m`따라서 넓이는 차례로 $\dfrac{ab}{4}$, $\dfrac{\sqrt{3}bc}{4}$, $\dfrac{ac}{4}$이다.`
        : m`세 넓이에 $2\sqrt{2}$를 곱하면 차례로 $ab$, $bc$, $\sqrt{2}ac$가 된다.`,
      m`세 넓이가 같으므로 $${formula}$이다. 길이는 양수이므로 앞의 두 식에서 $b$로 나누면 $${reduce}$이다.`,
      wide
        ? m`또 $ab=ac$의 양변을 $a$로 나누면 $b=c$이다. 따라서 $${ratio}$이다.`
        : m`$bc=\sqrt{2}ac$에서 $b=\sqrt{2}a$이다. 따라서 $${ratio}$이다.`,
      wide
        ? m`$a=7\sqrt{3}$이므로 $${seg("OB")}=${seg("OC")}=7$이다.`
        : m`$\dfrac{1}{2}a^{2}=32$이므로 $a=8$이다. 따라서 $${seg("OB")}=8\sqrt{2}$이다.`,
    ],
    methods: [
      mark(
        m`${wide ? "밑변을 연장하면 둔각의 보각으로 높이를 구할 수 있음을 설명하고" : "각 끼인각과 두 변을 짝지어"} 세 넓이가 같다는 조건에서 $${formula}$를 얻는다.`,
        wide
          ? "보각을 쓰는 까닭을 생략하고 넓이 관계만 맞히면 $1$점이다."
          : "두 넓이는 옳게 나타냈으나 나머지 한 식에서 끼인각을 잘못 짝지었다.",
        "수선을 내려 높이를 구한 뒤 밑변과 높이의 곱을 비교해도 만점이다.",
        "넓이가 같으면 세 선분의 길이도 같다고 놓았다.",
      ),
      secondMark(
        m`공통인 길이를 약분하여 $${ratio}$의 비를 얻고 주어진 ${wide ? "길이" : "넓이"}로 실제 길이를 구한다.`,
        "한 쌍의 비는 찾았으나 나머지 길이와 연결하지 못했다.",
        "한 선분의 길이를 문자로 놓고 넓이 식에 대입해도 만점이다.",
        "끼인각의 사인 값 순서대로 길이의 비를 썼다.",
      ),
    ],
  };
}
function read(content: string) {
  const wide = content.includes("120");
  const [n] = numbers(content, wide ? long : short) as [number];
  // 세 넓이는 세 길이의 곱에 각 사인 값을 곱한 뒤 맞은편 길이로 나눈 것과 같다.
  const v = (d: number) => Math.sin((d * Math.PI) / 180);
  const [p, q, t] = wide ? ([120, 150, 30] as const) : ([45, 90, 45] as const);
  const x = v(p),
    y = v(q),
    z = v(t);
  const factor = wide
    ? (n * Math.sqrt(3)) / x
    : Math.sqrt((2 * n) / (x * z * y));
  const c = Math.round(factor * z);
  need(Math.abs(c - factor * z) < 1e-7);
  return { wide, c };
}
export const equalAreaReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-three-equal-areas",
  grade: "중3",
  section: "삼각비의 활용",
  title: "세 삼각형의 같은 넓이로 세 선분의 비 찾기",
  directSelectionOnly: true,
  geometryPoints: "OABC",
  difficulty: "심화하",
  insight:
    "세 삼각형의 넓이를 각각 쓰고 두 식에서 공통인 변을 찾아 약분하면 끼인각과 맞은편 선분을 짝지을 수 있다.",
  cases: [item(true), item(false)],
  solve(content, f) {
    const { wide, c } = read(content);
    checkDrawing(f, picture(wide));
    return result(wide, c);
  },
  methodEvidence(content) {
    const { wide } = read(content);
    return wide
      ? [[m`ab=\sqrt{3}bc=ac`], [m`\sqrt{3}:1:1`]]
      : [[m`ab=bc=\sqrt{2}ac`], [m`1:\sqrt{2}:1`]];
  },
};
