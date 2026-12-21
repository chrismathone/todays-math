import { point, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { line } from "../m3Cyclic/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";
import { withPointMarkers } from "./pointMarkers";

const [A, B, C, H, M, P] = "ABCHMP".split("").map(point);
const [AB, CM, CH, UV] = ["AB", "CM", "CH", "UV"].map(segment);
const ABLine = line("AB");

function print(d: number, m: number, r: number) {
  return `그림의 선분 $${AB}$는 수평이고 점 ${C}는 직선 $${ABLine}$의 위쪽에 있다. 선분 $${AB}$의 수직이등분선과 점 ${C} 사이의 거리는 $${d}$ 센티미터이고, 선분 $${AB}$의 중점과 점 ${C} 사이의 거리는 $${m}$ 센티미터이다. 그림의 선분 $${UV}$의 길이는 $${r}$ 센티미터이다. 점 ${A}, ${B}에서 같은 거리에 있고 점 ${C}에서 선분 $${UV}$의 길이만큼 떨어진 점 ${P}를 눈금 없는 자와 컴퍼스로 작도하는 방법을 설명하시오. 직선 $${ABLine}$의 위쪽에 있는 점만 허용할 때, 가능한 점 ${P}의 개수를 구하시오.`;
}

function figure(d: number, m: number, r: number) {
  const height = Math.sqrt(m * m - d * d);
  const spec = diagram(
    {
      A: [0, height],
      B: [26, height],
      C: [13 + d, 0],
      U: [0, height + 7],
      V: [r, height + 7],
    },
    { AB: ["A", "B"], UV: ["U", "V"] },
    { A: "W", B: "E", C: "NE", U: "W", V: "E" },
    {},
  );
  return withPointMarkers(spec, "C");
}

const result = (count: number) => `조건을 만족하는 점 ${P}는 $${count}$개이다.`;

function make(d: number, m: number, r: number) {
  const count = r < d ? 0 : r === d || r >= m ? 1 : 2;
  const position =
    r < d
      ? `반지름 $${r}$ 센티미터가 $${CH}$의 길이 $${d}$ 센티미터보다 짧아서 교점이 없다.`
      : r === d
        ? `반지름 $${r}$ 센티미터가 $${CH}$의 길이와 같아서 원은 수직이등분선과 ${H}에서만 만난다. ${H}는 직선 $${ABLine}$보다 위에 있다.`
        : `반지름이 $${CH}$의 길이보다 길어서 교점은 ${H}의 위아래에 하나씩 생긴다. $${CM}$의 길이 $${m}$ 센티미터에 비해 반지름 $${r}$ 센티미터가 ${r < m ? `짧아서 ${M}은 원 밖에 있다. ${M}은 ${H}보다 아래이므로 아래쪽 교점도 ${M}보다 위에 있다.` : r === m ? `같아서 아래쪽 교점이 ${M}이다. ${M}은 직선 $${ABLine}$ 위에 있어 셀 수 없다.` : `길어서 ${M}은 원 안에 있다. 아래쪽 교점은 ${M} 아래에 있어 셀 수 없다.`}`;
  return {
    parameters: { d, m, r },
    branch:
      r < d
        ? "만나지 않음"
        : r === d
          ? "접함"
          : r < m
            ? "위쪽에 두 교점"
            : r === m
              ? "경계에 교점"
              : "경계 너머에 교점",
    content: print(d, m, r),
    figureSpec: figure(d, m, r),
    ...response(
      result(count),
      "두 거리 조건을 각각 만족하는 점들을 그린 뒤 그 공통점을 찾는다.",
      mark(
        `점 ${A}와 ${B}에서 선분 $${AB}$의 길이를 컴퍼스로 옮겨 같은 반지름의 원을 그린다. 그런 다음, 위쪽과 아래쪽에서 생긴 두 교점을 눈금 없는 자로 잇는다. 이 직선은 선분 $${AB}$의 수직이등분선이다. 선분 $${AB}$의 양 끝을 포개는 접는 선에 해당하므로 두 끝점까지 거리가 같은 점은 정확히 이 직선 위에 있다.`,
        "첫 번째 거리 조건을 만족하는 점이 수직이등분선 위에 있음을 밝혔다.",
        "두 중심에서 그린 원의 공통 현을 이용해 수직이등분선을 만들어도 된다.",
        "선분 위의 중점 한 점만 두 끝점까지 거리가 같다고 했다.",
      ),
      mark(
        `컴퍼스로 선분 $${UV}$의 길이를 옮겨 점 ${C}를 중심으로 원을 그린다. 이 원과 수직이등분선이 만나는 점 중 직선 $${ABLine}$보다 위에 있는 점이 답의 후보이다.`,
        "점까지의 거리가 일정한 점을 원으로 나타냈다.",
        "원 전체를 그리지 않고 교점을 찾는 데 필요한 원호를 그려도 된다.",
        "중점에서 선분의 길이를 컴퍼스로 옮겼다.",
      ),
      `점 ${C}에서 수직이등분선에 내린 수선의 발을 ${H}, 선분 $${AB}$의 중점을 ${M}이라 한다. ${H}는 ${C}와 같은 높이에 있으므로 ${M}보다 위에 있다.`,
      mark(
        `${position} ${result(count)}`,
        "원과 수직이등분선이 만나는 수와 위쪽에 남는 수를 구별하였다.",
        `$${CH}$로 교점 수를, $${CM}$으로 경계의 위아래를 판단해도 된다.`,
        "수직이등분선 위의 교점 중 직선 위 또는 아래에 있는 점도 셌다.",
      ),
    ),
  };
}

const belowEnd = `직선 $${ABLine}$보다 아래에 있는 점만 허용할 때, 가능한 점 ${P}의 개수를 구하시오.`;
function belowPrompt(d: number, m: number, r: number) {
  return print(d, m, r).replace(
    `직선 $${ABLine}$의 위쪽에 있는 점만 허용할 때, 가능한 점 ${P}의 개수를 구하시오.`,
    belowEnd,
  );
}

function makeBelow(d: number, m: number, r: number) {
  const source = make(d, m, r);
  const position = `점 ${C}에서 수직이등분선에 내린 수선의 발 ${H}는 ${C}와 같은 높이에 있으므로 직선 $${ABLine}$보다 위쪽이다. ${r === d ? `반지름이 $${CH}$와 같으므로 원은 수직이등분선과 ${H}에서 접한다.` : `반지름이 $${CH}$보다 길어 수직이등분선 위의 교점이 둘 있다. 아래쪽 교점은 ${H}에서 밑변 중점 ${M} 쪽에 있다. $${CM}=${m}$ 센티미터가 반지름 $${r}$ 센티미터보다 길므로 ${M}은 원 밖에 있고 아래쪽 교점도 ${M}보다 위에 있다.`} 따라서 아래에 있는 교점은 없다.`;
  return {
    ...source,
    parameters: { d, m, r, below: true },
    branch: "작도한 교점 중 기준선 아래에 남는 점을 검사",
    content: belowPrompt(d, m, r),
    ...response(
      result(0),
      source.steps[0],
      source.methods[0],
      mark(
        `점 ${C}를 중심으로 선분 $${UV}$를 반지름으로 하는 원을 그린다. 두 조건을 모두 만족하는 점은 그 원과 수직이등분선의 교점이다. 그중 직선 $${ABLine}$보다 아래인 점만 고른다.`,
        "고정 거리 조건에 맞는 원의 중심과 반지름을 올바르게 찾았다.",
        "수직이등분선과 만나는 위치만 찾는 원호를 그려도 된다.",
        "원과 직선의 교점을 위아래 조건 없이 모두 세었다.",
      ),
      mark(
        position,
        "수직이등분선 위의 교점이 기준선의 어느 쪽인지 바르게 확인했다.",
        "선 아래의 수직이등분선 위 점은 중점보다 C에서 더 멀다는 사실로 반지름과 비교했다.",
        "원과 수직이등분선의 교점 수를 곧바로 답으로 세었다.",
      ),
      result(0),
    ),
  };
}

export const bisectorCircle = illustrated({
  id: "reasoning-m1-lower-bisector-circle",
  grade: "중1",
  section: "작도",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 거리 조건의 작도와 위쪽 교점의 개수",
  insight:
    "같은 거리 조건을 수직이등분선으로, 고정 거리 조건을 원으로 옮긴 뒤 수선의 발과 경계점에서 잰 거리로 가능한 교점을 가른다.",
  geometryPoints: "ABCHMPUV",
  prerequisites: ["m1-05-02-c10", "m1-05-02-c12"],
  cases: [
    make(3, 5, 2),
    make(4, 5, 4),
    make(5, 13, 8),
    make(6, 10, 10),
    make(8, 17, 20),
    make(7, 25, 10),
    make(9, 15, 9),
    make(8, 10, 13),
    makeBelow(5, 13, 5),
    makeBelow(6, 10, 8),
  ],
  inspect(content) {
    const below = content.endsWith(belowEnd);
    const [d, m, r] = readGivens(content, below ? belowPrompt : print);
    const centerHeight = Math.sqrt(m ** 2 - d ** 2);
    const offset = Math.sqrt(r ** 2 - d ** 2);
    const heights = new Set([centerHeight - offset, centerHeight + offset]);
    const count = [...heights].filter((value) =>
      below ? value < 0 : value > 0,
    ).length;
    return {
      figure: figure(d, m, r),
      ...proof(
        result(count),
        "수직이등분선",
        [C, `$${UV}$`, "원"],
        below ? ["아래에 있는 교점은 없다"] : [r, count],
      ),
    };
  },
});
