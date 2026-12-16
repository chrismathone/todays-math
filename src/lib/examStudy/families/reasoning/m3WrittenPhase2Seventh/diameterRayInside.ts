import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { angle, deg, ray, roman, segment } from "../m3Cyclic/shared";

const tex = String.raw;
const [A, B, O, P, T] = Array.from("ABOPT", roman);
const [aob, apb] = ["AOB", "APB"].map(angle);
const [po, pt] = ["PO", "PT"].map(ray);

function prompt(circumference: number, central: number) {
  return tex`중심이 $${O}$이고 둘레의 길이가 $${circumference}$인 원 위에 두 점 $${A}$, $${B}$가 있다. $${aob}=${deg(central)}$이다. 점 $${P}$는 긴 호의 내부에서 움직인다. 점 $${A}$에서 긴 호를 따라 점 $${P}$까지 잰 길이를 $x$라 한다. 반직선 $${po}$가 $${apb}$의 내부에 놓이는 $x$의 범위를 구하시오. 이 범위에서 반직선 $${po}$가 그 각을 이등분할 때의 $x$도 구하시오.`;
}

function answerFor(lower: number, upper: number, middle: number) {
  return `범위는 $${lower}<x<${upper}$이고, 각을 이등분할 때는 $x=${middle}$이다.`;
}

function make(circumference: number, central: number) {
  const short = (circumference * central) / 360;
  const lower = circumference / 2 - short;
  const upper = circumference / 2;
  const middle = (lower + upper) / 2;
  const answer = answerFor(lower, upper, middle);
  return {
    parameters: { circumference, central },
    branch:
      central < 90 ? "짧은 호의 중심각이 예각" : "짧은 호의 중심각이 둔각",
    content: prompt(circumference, central),
    ...response(
      answer,
      "원의 중심을 향하는 방향을 확인하기 위해 각의 꼭짓점을 지나는 지름을 긋는다.",
      mark(
        tex`짧은 호의 길이는 원둘레와 중심각으로부터 $${circumference}\times\frac{${central}}{360}=${short}$이다. $${apb}$가 바라보는 호는 꼭짓점 $${P}$가 없는 이 짧은 호이다. 반직선 $${po}$가 원과 다시 만나는 점을 $${T}$라 하면 선분 $${segment("PT")}$는 지름이다. 반직선 $${pt}$가 $${apb}$ 안쪽으로 나가는 것은 점 $${T}$가 짧은 호의 내부에 놓이는 것과 같다.`,
        tex`점 $${T}$를 지름의 다른 끝으로 잡고 점 $${P}$가 없는 짧은 호를 골랐다.`,
        "각의 두 변 사이를 지나는 반직선이 원과 만나는 점들의 자취를 이용해도 된다.",
        "각의 꼭짓점이 포함된 긴 호를 각이 바라보는 호로 보았다.",
      ),
      mark(
        tex`짧은 호의 끝점들을 각각 원둘레를 따라 반 바퀴 옮기면 그 점에서 지름의 다른 끝이 된다. $${A}$에서 긴 호를 따라 잰 반 바퀴의 길이는 $${upper}$이다. 점 $${B}$까지 잰 긴 호의 길이는 $${circumference}-${short}=${circumference - short}$이므로, 점 $${B}$의 맞은편 점까지 잰 길이는 $${circumference - short}-${upper}=${lower}$이다. 짧은 호의 내부를 반 바퀴 옮긴 호의 내부에서만 조건을 만족하므로 $${lower}<x<${upper}$이다. 양 끝에서는 반직선이 각의 한 변과 겹친다.`,
        "두 끝값 중 하나를 구하거나 양 끝값을 제외하는 까닭을 설명했다.",
        "긴 호를 진행하는 방향에서 지름 반대쪽의 위치가 원둘레의 절반만큼 바뀐다는 식을 세워도 된다.",
        "두 끝값도 각의 내부에 있다고 보았다.",
      ),
      mark(
        tex`$${angle("APT")}$와 $${angle("TPB")}$의 크기는 각각 대응하는 짧은 호의 두 조각 길이에 비례한다. 따라서 두 각이 같으려면 점 $${T}$는 짧은 호의 중점이어야 한다. 반 바퀴 옮겨도 호의 길이는 같으므로 점 $${P}$는 두 끝값의 가운데인 $x=\frac{${lower}+${upper}}2=${middle}$에 놓인다.`,
        "두 원주각이 같으려면 짧은 호를 같은 길이로 나누어야 한다고 설명했다.",
        "두 각을 호의 길이가 나타나는 비례식으로 놓고 같아지는 값을 구해도 된다.",
        "긴 호의 중점을 구하여 조건을 만족한다고 보았다.",
      ),
      answer,
    ),
  };
}

export const diameterRayInside = written({
  id: "reasoning-m3-lower-inscribed-diameter-ray-inside",
  grade: "중3",
  section: "원주각",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABOPT",
  prerequisites: ["m1-06-04-c7", "m3-06-01-c1", "m3-06-03-c1"],
  title: "중심을 향한 반직선이 원주각의 안쪽에 놓이는 구간",
  insight:
    "중심을 향한 반직선은 지름 맞은편에서 원과 만난다. 그 점이 각이 바라보는 호 안에 놓여야 하므로 가능한 꼭짓점은 그 호를 반 바퀴 옮긴 곳에 있다.",
  cases: [
    [72, 40],
    [90, 56],
    [120, 54],
    [144, 65],
    [72, 110],
    [90, 128],
    [120, 108],
    [144, 135],
  ].map(([circumference, central]) => make(circumference, central)),
  inspect(content) {
    const [circumference] = [...content.matchAll(/\$(\d+)\$/g)].map((hit) =>
      Number(hit[1]),
    );
    const central = Number(content.match(/=(\d+)\^\{\\circ\}\$/)?.[1]);
    const short = (circumference * central) / 360;
    requireCondition(
      Number.isInteger(short) &&
        short > 0 &&
        short < circumference / 2 &&
        content === prompt(circumference, central),
    );
    const lower = circumference / 2 - short;
    const upper = circumference / 2;
    const middle = lower + short / 2;
    return proof(
      answerFor(lower, upper, middle),
      [tex`=${short}$`, "짧은 호의 내부"],
      [tex`$${lower}<x<${upper}$`, "한 변과 겹친다"],
      ["비례한다", tex`=${middle}$`],
    );
  },
});
