import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { line, roman, segment } from "../m3Cyclic/shared";
import { illustrated } from "../m3WrittenPhase2Sixth/geometry";

const tex = String.raw;
const [O, S, P, Q, M] = Array.from("OSPQM", roman);
const [os, om, pm, op] = ["OS", "OM", "PM", "OP"].map(segment);
const [centers, common] = ["OS", "PQ"].map(line);

function prompt(radius: number, separation: number) {
  return tex`그림에서 중심이 각각 $${O}$, $${S}$인 두 원의 반지름은 모두 $${radius}$이다. 두 원은 서로 다른 두 점 $${P}$, $${Q}$에서 만나고, 선분 $${os}$의 길이는 $${separation}$이다. 점 $${P}$를 지나면서 두 원에서 길이가 같은 현을 만드는 직선을 모두 설명하고, 각 직선이 만드는 현의 길이를 구하시오. 두 원에서 같은 선분이 현이 되는 경우도 포함한다.`;
}

function figure(radius: number, half: number, height: number) {
  const scale = 95 / radius;
  const centerLabelOffset = 2 * half < radius ? 15 : -15;
  const horizontalClearance = Math.max(0, half * scale - 13);
  const arcClearance =
    Math.sqrt(95 ** 2 - horizontalClearance ** 2) - height * scale;
  return {
    version: 2,
    style: { padding: 18, font_size: 16 },
    points: {
      O: [-half * scale, 0],
      S: [half * scale, 0],
      P: [0, -height * scale],
      Q: [0, height * scale],
    },
    circles: {
      first: { center: "O", radius: 95 },
      second: { center: "S", radius: 95 },
    },
    segments: { OS: { points: ["O", "S"], dash: "5 4" } },
    labels: {
      O: { text: "O", dx: centerLabelOffset, dy: 16 },
      S: { text: "S", dx: -centerLabelOffset, dy: 16 },
      P: { text: "P", dx: 0, dy: -18 - arcClearance },
      Q: { text: "Q", dx: 0, dy: 22 + arcClearance },
    },
  };
}

function answerFor(parallel: number, perpendicular: number) {
  return tex`점 $${P}$를 지나고 $${centers}$와 평행한 직선에서는 현의 길이가 $${parallel}$이고, 직선 $${common}$에서는 현의 길이가 $${perpendicular}$이다.`;
}

function make(half: number, height: number, radius: number) {
  const answer = answerFor(2 * half, 2 * height);
  return {
    parameters: { radius, separation: 2 * half },
    branch: half > height ? "평행한 직선이 더 긴 현을 만듦" : "공통 현이 더 김",
    content: prompt(radius, 2 * half),
    figureSpec: figure(radius, half, height),
    ...response(
      answer,
      "두 중심과 현이 놓인 직선 사이의 거리를 비교해 가능한 직선을 찾는다.",
      mark(
        tex`두 원의 반지름이 같고 각 중심에서 현에 내린 수선은 현을 이등분한다. 피타고라스 정리에서 반지름의 제곱은 현의 절반 길이의 제곱과 중심에서 직선까지의 거리의 제곱을 더한 값이다. 따라서 두 현의 길이가 같은 것은 두 중심에서 직선까지의 거리가 같은 것과 동치이다. 중심 하나가 직선 위에 있으면 다른 중심도 위에 있어야 하는데, 두 원의 교점 $${P}$는 직선 $${centers}$ 위에 있지 않다.`,
        "현을 이등분하는 수선을 그어 반지름과 반현을 직각삼각형의 변으로 연결했다.",
        "빗변과 한 변이 같은 두 직각삼각형의 합동을 두 방향으로 적용해도 된다.",
        "반지름이 같으므로 모든 직선에서 현의 길이가 같다고 보았다.",
      ),
      mark(
        tex`두 중심이 후보 직선의 같은 쪽에 있으면 그 직선에서 같은 거리에 있으므로 중심을 잇는 직선은 후보 직선과 평행하다. 반대쪽에 있으면 후보 직선과 선분 $${os}$의 교점에서 양쪽에 생기는 직각삼각형은 한 예각과 그 맞은편 직각변이 각각 같으므로 합동이다. 따라서 후보 직선은 선분 $${os}$의 중점을 지난다. 후보 직선이 $${centers}$에 수직인 경우에도 두 수선의 길이가 같으므로 교점은 중점이다. 두 교점 $${P}$, $${Q}$는 각각 두 중심에서 같은 거리에 있으므로 직선 $${common}$은 선분 $${os}$의 수직이등분선이다. 따라서 반대쪽에 놓이는 경우의 후보는 $${common}$이다.`,
        "같은 쪽이면 평행하거나 반대쪽이면 중점을 지난다는 것 중 하나를 설명했다.",
        "두 중심을 지나는 후보 직선과 평행한 직선을 각각 그린 뒤, 두 평행선의 가운데를 지나는 직선으로 반대쪽 배치를 설명해도 된다.",
        "두 중심이 반대쪽에 있는 배치를 빠뜨렸다.",
      ),
      mark(
        tex`선분 $${os}$의 중점을 $${M}$이라 하면 $${om}=${half}$이다. 직각삼각형 $${roman("OMP")}$에서 $${op}=${radius}$이므로 $${pm}^2=${radius}^2-${half}^2=${height ** 2}$이다. 직선 $${common}$은 두 중심에서 거리가 모두 $${half}$이고, 두 원에서 길이가 $2\times${height}=${2 * height}$인 같은 현을 만든다. 점 $${P}$를 지나고 $${centers}$와 평행한 직선은 두 중심에서 거리가 모두 $${height}$이다. 이 거리와 반지름으로 구한 현의 절반 길이는 $${half}$이므로 각 현의 길이는 $2\times${half}=${2 * half}$이다.`,
        "두 후보 중 한 직선에서 두 원이 만드는 현의 길이를 근거와 함께 구했다.",
        "두 직선에서 중심까지의 거리를 쓴 뒤 각각 반현의 제곱을 구해도 된다.",
        "중심에서 직선까지의 거리를 현의 전체 길이로 보았다.",
      ),
      answer,
    ),
  };
}

export const equalCutsThroughIntersection = illustrated({
  id: "reasoning-m3-lower-chords-equal-cuts-through-intersection",
  grade: "중3",
  section: "원과 현",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "MOPQS",
  prerequisites: [
    "m1-05-05-c3",
    "m2-05-02-c6",
    "m2-08-01-c1",
    "m3-06-01-c2",
    "m3-06-01-c3",
  ],
  title: "두 원의 교점에서 같은 길이의 현을 만드는 직선",
  insight:
    "같은 반지름에서 현의 길이가 같으려면 두 중심이 직선에서 같은 거리에 있어야 한다. 중심들이 같은 쪽에 놓이면 평행선이고 반대쪽에 놓이면 두 중심의 중점을 지난다.",
  cases: [
    [3, 4, 5],
    [8, 6, 10],
    [5, 12, 13],
    [12, 9, 15],
    [8, 15, 17],
    [15, 8, 17],
    [7, 24, 25],
    [24, 7, 25],
  ].map(([half, height, radius]) => make(half, height, radius)),
  inspect(content) {
    const [radius, separation] = [...content.matchAll(/\$(\d+)\$/g)].map(
      (hit) => Number(hit[1]),
    );
    const half = separation / 2;
    const height = Math.sqrt(radius ** 2 - half ** 2);
    requireCondition(
      half > 0 &&
        Number.isInteger(half) &&
        height > 0 &&
        Number.isInteger(height) &&
        content === prompt(radius, separation),
    );
    return {
      figure: figure(radius, half, height),
      ...proof(
        answerFor(separation, 2 * height),
        ["수선은 현을 이등분", "거리의 제곱"],
        ["같은 쪽", "반대쪽", "중점을 지난다"],
        [tex`=${height ** 2}$`, tex`=${2 * height}$`, tex`=${separation}$`],
      ),
    };
  },
});
