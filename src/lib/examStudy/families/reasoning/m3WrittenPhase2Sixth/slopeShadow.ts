import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { angle, roman, segment } from "../m3Cyclic/shared";
import { diagram, illustrated } from "./geometry";

const tex = String.raw;
const [A, B, C, D, H] = Array.from("ABCDH", roman);
const [ab, ac, ad, cd, bh, ch] = ["AB", "AC", "AD", "CD", "BH", "CH"].map(
  segment,
);
const [cad, hbc] = ["CAD", "HBC"].map(angle);

function prompt(height: number, uphill: boolean) {
  return tex`그림과 같은 수직 단면에서 곧은 비탈은 오른쪽으로 갈수록 ${uphill ? "높아진다" : "낮아진다"}. 수직 기둥의 밑점은 $${A}$, 꼭대기는 $${B}$이다. 점 $${B}$를 지나 오른쪽 아래로 향하는 햇빛이 비탈과 만나는 점을 $${C}$라 한다. 점 $${D}$와 점 $${H}$는 점 $${C}$를 지나는 수직선 위에서 각각 $${A}$와 $${B}$와 같은 높이에 있다. $${ab}=${height}\,\mathrm{m}$, $\tan${cad}=\frac{1}{3}$, $\tan${hbc}=\frac{2}{3}$이다. 그림자 $${ac}$의 길이를 구하고, 기둥 높이와 광선이 내려온 높이의 관계를 설명하시오.`;
}

function figure(height: number, run: number, slopeChange: number) {
  return diagram(
    {
      A: [0, 0],
      B: [0, -height],
      C: [run, -slopeChange],
      D: [run, 0],
      H: [run, -height],
    },
    {
      AB: ["A", "B"],
      AC: ["A", "C"],
      AD: ["A", "D"],
      BC: ["B", "C"],
      BH: ["B", "H"],
      CD: ["C", "D"],
      ...(slopeChange > 0 ? { CH: ["C", "H"] } : { DH: ["D", "H"] }),
    },
    { A: "SW", B: "NW", C: slopeChange > 0 ? "E" : "SE", D: "E", H: "NE" },
    {
      atA: { vertex: "A", points: ["C", "D"], radius: 20 },
      atB: { vertex: "B", points: ["H", "C"], radius: 20 },
      rightD: { vertex: "D", points: ["A", "C"], right: true, radius: 10 },
    },
  );
}

function answerFor(factor: number) {
  return tex`그림자의 길이는 $${factor}\sqrt{10}\,\mathrm{m}$이다.`;
}

function make(height: number, uphill: boolean) {
  const factor = uphill ? height / 3 : height;
  const run = 3 * factor;
  const answer = answerFor(factor);
  return {
    parameters: { height, uphill },
    branch: uphill
      ? "광선의 낙차가 기둥보다 작음"
      : "광선의 낙차가 기둥보다 큼",
    content: prompt(height, uphill),
    figureSpec: figure(height, run, uphill ? factor : -factor),
    ...response(
      answer,
      tex`점 $${D}$와 점 $${H}$는 같은 수직선 위에 있으므로 두 수평 거리 $${ad}$와 $${bh}$는 같다. 이 공통 길이를 $x$라 한다.`,
      mark(
        tex`비탈이 수평선과 이루는 예각의 탄젠트가 $\frac{1}{3}$이므로 $${cd}=\frac{x}{3}$이다. 광선이 수평선과 이루는 예각의 탄젠트는 $\frac{2}{3}$이므로 광선이 내려온 높이는 $${ch}=\frac{2x}{3}$이다.`,
        "두 탄젠트 중 하나를 공통 수평 거리에 곱하여 대응하는 높이 차를 구했다.",
        "두 직각삼각형에 대응하는 높이와 밑변의 비를 각각 써도 된다.",
        "비탈을 따라 잰 그림자의 길이를 공통 수평 거리로 사용했다.",
      ),
      mark(
        uphill
          ? tex`점 $${C}$는 두 높이 사이에 있어 $${ch}+${cd}=${ab}$이다. 따라서 $\frac{2x}{3}+\frac{x}{3}=${height}$이고 $x=${run}$이다. 햇빛이 내려온 높이는 기둥보다 $${cd}$의 길이만큼 작다.`
          : tex`점 $${C}$는 기둥의 밑점보다 낮아 $${ch}-${cd}=${ab}$이다. 따라서 $\frac{2x}{3}-\frac{x}{3}=${height}$이고 $x=${run}$이다. 햇빛이 내려온 높이는 기둥보다 $${cd}$의 길이만큼 크다.`,
        "비탈의 방향을 보고 기둥 높이와 두 수직 거리의 관계를 바르게 정했다.",
        "기둥 밑점의 높이를 기준으로 비탈과 광선의 높이를 각각 나타내어 서로 같게 놓아도 된다.",
        "비탈이 올라가는지 내려가는지와 관계없이 두 수직 거리를 더했다.",
      ),
      mark(
        tex`수평 거리가 $${run}$이므로 $${cd}=${factor}$이다. 직각삼각형 $${roman("ADC")}$에서 피타고라스 정리를 쓰면 $${ac}^2=${run}^2+${factor}^2=10\times ${factor}^2$이다. 길이는 양수이므로 $${ac}=${factor}\sqrt{10}$이다.`,
        "직각삼각형의 빗변이 그림자라는 점을 밝혔다.",
        "피타고라스 정리로 밑변과 높이의 비가 삼 대 일일 때 빗변의 배율을 먼저 구해도 된다.",
        "수평 거리만 답으로 썼다.",
      ),
      answer,
    ),
  };
}

export const slopeShadow = illustrated({
  id: "reasoning-m3-lower-trig-slope-shadow",
  grade: "중3",
  section: "삼각비의 활용",
  difficulty: "심화하",
  geometryPoints: "ABCDH",
  directSelectionOnly: true,
  prerequisites: ["m3-05-01-c3", "m2-08-01-c1"],
  title: "비탈 방향에 따라 다르게 생기는 그림자",
  insight:
    "광선과 비탈은 같은 수평 거리에서 서로 다른 높이로 이동한다. 만나는 지점에서 두 높이를 비교할 때 비탈의 방향이 높이 변화의 합과 차를 가른다.",
  cases: [6, 9, 12, 15].flatMap((height) => [
    make(height, true),
    make(height, false),
  ]),
  inspect(content) {
    const height = Number(/=(\d+)\\,\\mathrm\{m\}\$/u.exec(content)?.[1]);
    const uphill = content.includes("갈수록 높아진다");
    requireCondition(
      height > 0 && height % 3 === 0 && content === prompt(height, uphill),
    );
    // Compare absolute heights on the horizontal axis. Integer intersection
    // is guaranteed by the stated ratios and the exact printed height.
    let run = 1;
    const incline = uphill ? 1 : -1;
    while (3 * height - 2 * run > incline * run) run++;
    requireCondition(3 * height - 2 * run === incline * run && run % 3 === 0);
    const factor = run / 3;
    const relation = uphill
      ? tex`$${ch}+${cd}=${ab}$`
      : tex`$${ch}-${cd}=${ab}$`;
    return {
      figure: figure(height, run, incline * factor),
      ...proof(
        answerFor(factor),
        [tex`$${cd}=\frac{x}{3}$`, tex`$${ch}=\frac{2x}{3}$`],
        [relation, `$x=${run}$`],
        [tex`$${cd}=${factor}$`, tex`$${ac}=${factor}\sqrt{10}$`],
      ),
    };
  },
});
