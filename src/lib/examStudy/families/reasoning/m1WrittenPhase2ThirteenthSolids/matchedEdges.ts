import { written } from "../foundations/shared";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const tex = String.raw;
function print(difference: number) {
  return `곧은 각기둥과 각뿔의 모형을 하나씩 만든다. 모서리마다 막대를 하나씩 쓰니 두 모형에 들어간 막대 수가 같다. 두 모형의 면 수는 $${difference}$개 차이가 난다. 모형마다 밑면은 몇 각형이고 면이 더 많은 모형은 어느 것인지 구하시오. 꼭짓점 수도 각각 구하여 면이 더 많은 쪽에 꼭짓점도 더 많은지 설명하시오.`;
}

function result(prism: number, pyramid: number) {
  return `각기둥의 밑면은 $${prism}$각형이고 각뿔의 밑면은 $${pyramid}$각형이다. 면은 각뿔에 더 많고, 꼭짓점은 각기둥에 더 많다. 꼭짓점은 각기둥에 $${2 * prism}$개, 각뿔에 $${pyramid + 1}$개 있다.`;
}

function make(difference: number) {
  const group = difference + 1;
  const prism = 2 * group;
  const pyramid = 3 * group;
  const answer = result(prism, pyramid);
  return {
    parameters: { difference },
    branch: "공통 모서리 수를 여섯 개씩 묶음",
    content: print(difference),
    ...response(
      answer,
      "각기둥의 모서리는 두 밑면의 변과 옆모서리에서 센다. 각뿔의 모서리는 밑면의 변과 꼭대기로 잇는 옆모서리에서 센다.",
      mark(
        tex`밑면의 변 하나당 각기둥에는 막대가 $3$개, 각뿔에는 $2$개 필요하다. 같은 막대 수는 $6$의 배수이므로 $6$개씩 $k$ 묶음으로 나누면 밑면의 변 수는 각기둥이 $2k$, 각뿔이 $3k$이다.`,
        "두 종류에서 밑면의 변 하나에 대응하는 모서리 수를 각각 구했다.",
        "각기둥 밑면의 변 수와 각뿔 밑면의 변 수의 비가 $2:3$임을 먼저 구해도 된다.",
        "막대 수가 같으므로 두 밑면의 변 수가 같다고 했다.",
      ),
      mark(
        tex`각기둥의 면은 밑면 두 개와 옆면 $2k$개로 $2k+2$개이다. 각뿔의 면은 밑면 한 개와 옆면 $3k$개로 $3k+1$개이다. 각기둥의 밑면에도 변이 적어도 $3$개 있어야 하므로 $k$는 $2$ 이상이다. 각뿔의 면이 더 많고, 차는 $(3k+1)-(2k+2)=k-1$이다. 따라서 $k-1=${difference}$, $k=${group}$이므로 밑면의 변 수는 $${prism}$, $${pyramid}$이다.`,
        "각기둥과 각뿔의 옆면 및 밑면을 구별해 면 수를 식으로 나타냈다.",
        "막대가 $6$개 늘어날 때 면 수의 차가 한 개씩 늘어남을 이용해도 된다.",
        "옆면의 수만 빼서 두 모형의 전체 면 수의 차를 구했다.",
      ),
      "꼭짓점을 셀 때에는 각기둥의 두 밑면과 각뿔의 꼭대기를 구별한다.",
      mark(
        tex`각기둥의 두 밑면에는 꼭짓점이 $2\times ${prism}=${2 * prism}$개 있고 각뿔에는 밑면의 꼭짓점과 꼭대기를 합하여 $${pyramid}+1=${pyramid + 1}$개 있다. ${answer}`,
        "한 모형의 꼭짓점을 밑면과 꼭대기의 구조에 맞게 구했다.",
        "각기둥과 각뿔의 꼭짓점 수 차가 $k-1$임을 먼저 구해도 된다.",
        "각뿔 꼭대기의 꼭짓점을 빠뜨렸다.",
      ),
    ),
  };
}

const equalFaceEnd =
  "어느 모형에 모서리가 더 많은지 밝히고, 각 모형의 밑면의 변 수와 꼭짓점 수를 모두 구하시오.";
const equalFacePrompt = (difference: number) =>
  `곧은 각기둥과 각뿔의 모형을 하나씩 만든다. 두 모형의 면 수가 같고 모서리 수는 $${difference}$개 차이가 난다. ${equalFaceEnd}`;
const equalFaceAnswer = (prism: number, pyramid: number) =>
  `모서리는 각기둥에 더 많다. 각기둥은 밑면이 $${prism}$각형이고 꼭짓점이 $${2 * prism}$개이다. 각뿔은 밑면이 $${pyramid}$각형이고 꼭짓점이 $${pyramid + 1}$개이다.`;

function equalFaceCase(difference: number) {
  const prism = difference + 2,
    pyramid = prism + 1;
  const faces =
    "각기둥의 밑면이 $x$각형이면 두 밑면과 $x$개의 옆면이 있다. 각뿔은 밑면이 하나이므로 면 수를 같게 하려면 옆면이 하나 더 많아야 한다. 따라서 각뿔의 밑면은 $(x+1)$각형이다.";
  const edges = tex`각기둥의 모서리는 두 밑면의 변과 옆모서리를 합하여 $3x$개이다. 각뿔은 한 밑면의 변과 꼭대기에 잇는 변을 합하여 $2(x+1)$개이다. 차이는 $3x-2(x+1)=x-2$개이고 밑면에서 $x\ge3$이므로 각기둥에 더 많다. 따라서 $x-2=${difference}$에서 $x=${prism}$이다.`;
  const vertices = tex`각기둥은 두 밑면의 꼭짓점을 합하여 $2\times${prism}=${2 * prism}$개이다. 각뿔은 밑면의 꼭짓점에 꼭대기를 더해 $${pyramid}+1=${pyramid + 1}$개이다.`;
  const answer = equalFaceAnswer(prism, pyramid);
  return {
    parameters: { difference, equalFaces: true },
    branch: "면 수가 같은 조건에서 밑면 변 수의 차가 고정됨",
    content: equalFacePrompt(difference),
    ...response(
      answer,
      "모형의 면 수를 셀 때 옆면 개수와 밑면 개수를 구별한다.",
      mark(
        faces,
        "밑면 개수 차이에서 두 밑면의 변 수 관계를 얻었다.",
        "두 모형의 면 수를 각각 문자로 쓰고 같게 놓았다.",
        "면 수가 같으므로 밑면의 변 수도 같다고 보았다.",
      ),
      mark(
        edges,
        "각 모형의 모서리 수 중 하나를 올바르게 나타냈다.",
        "가능한 두 밑면의 쌍마다 모서리 수를 계산하고 차이가 일정하게 바뀜을 확인했다.",
        "각기둥의 두 밑면을 하나로 세었다.",
      ),
      mark(
        vertices,
        "어느 한 모형의 꼭짓점 수를 바르게 구했다.",
        "밑면 각각과 꼭대기 위치를 표시하여 꼭짓점을 분리해 셌다.",
        "각뿔의 꼭대기를 세지 않았다.",
      ),
      answer,
    ),
  };
}

export const matchedEdges = written({
  id: "reasoning-m1-lower-prism-pyramid-matched-edges",
  grade: "중1",
  section: "다면체",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "같은 막대 수에서 각기둥과 각뿔의 밑면 복원하기",
  insight:
    "두 모형에 공통으로 들어간 막대를 여섯 개씩 묶으면 밑면의 변 수와 면 수의 차를 같은 묶음 수로 표현할 수 있다.",
  prerequisites: ["m1-07-01-c4", "m1-07-01-c5"],
  cases: [1, 2, 3, 4, 5, 6, 7, 8].flatMap((difference) => [
    make(difference),
    equalFaceCase(difference + 1),
  ]),
  inspect(content) {
    if (content.endsWith(equalFaceEnd)) {
      const [diff] = readGivens(content, equalFacePrompt);
      const matches = Array.from({ length: diff + 3 }, (_, i) => i + 3).filter(
        (prism) => 3 * prism - 2 * (prism + 1) === diff,
      );
      if (matches.length !== 1)
        throw Error("밑면의 변 수가 하나로 정해져야 합니다.");
      const prism = matches[0];
      return proof(
        equalFaceAnswer(prism, prism + 1),
        "$(x+1)$각형",
        [`$x-2=${diff}$`, `$x=${prism}$`],
        [`=${2 * prism}$`, `=${prism + 2}$`],
      );
    }
    const [difference] = readGivens(content, print);
    const edges = 6 * (difference + 1);
    const prism = edges / 3;
    const pyramid = edges / 2;
    return proof(
      result(prism, pyramid),
      ["$6$", "$2k$", "$3k$"],
      ["=k-1$", prism, pyramid],
      [2 * prism, pyramid + 1],
    );
  },
});
