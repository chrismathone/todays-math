import { written } from "../foundations/shared";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const tex = String.raw;
function print(narrow: number, wide: number, height: number) {
  return `부피가 같은 두 원기둥 가, 나가 있다. 가, 나의 밑면의 반지름은 각각 $${narrow}$, $${wide}$ 센티미터이고, 넓은 밑면을 가진 나의 높이는 $${height}$ 센티미터이다. 가의 높이를 구하시오. 원기둥 하나를 포장할 때 옆면만 덮으면 어느 쪽에 종이가 덜 드는지, 두 밑면까지 모두 덮으면 어느 쪽에 종이가 덜 드는지 각각 판단하시오. 종이 넓이의 차도 각각 구하시오. 두 넓이가 같으면 같다고 쓰고, 종이는 빈틈이나 겹침 없이 붙인다.`;
}

function result(height: number, wallGap: number, totalGap: number) {
  const comparison =
    totalGap === 0
      ? "두 밑면도 덮으면 종이 넓이가 같다."
      : tex`두 밑면도 덮으면 ${totalGap > 0 ? "나" : "가"}에 $${Math.abs(totalGap)}\pi$ 제곱센티미터 덜 든다.`;
  return tex`가의 높이는 $${height}$ 센티미터이다. 옆면만 덮으면 나에 $${wallGap}\pi$ 제곱센티미터 덜 든다. ${comparison}`;
}

function make(narrow: number, wide: number, height: number) {
  const volume = wide ** 2 * height;
  const tall = volume / narrow ** 2;
  const wallNarrow = 2 * narrow * tall;
  const wallWide = 2 * wide * height;
  const wallGap = wallNarrow - wallWide;
  const baseGap = 2 * (wide ** 2 - narrow ** 2);
  const totalGap = wallGap - baseGap;
  const answer = result(tall, wallGap, totalGap);
  return {
    parameters: { narrow, wide, height },
    branch:
      totalGap > 0
        ? "모두 덮어도 나가 유리함"
        : totalGap < 0
          ? "모두 덮으면 가가 유리함"
          : "모두 덮으면 같음",
    content: print(narrow, wide, height),
    ...response(
      answer,
      "부피가 같다 해도 밑넓이가 다르면 높이는 다르다. 원기둥의 높이는 부피를 한 밑면의 넓이로 나눈 값이다.",
      mark(
        tex`나의 부피는 $${wide}^2\pi\times ${height}=${volume}\pi$ 세제곱센티미터이다. 가의 밑넓이는 $${narrow ** 2}\pi$ 제곱센티미터이므로 가의 높이는 $${volume}\pi\div(${narrow ** 2}\pi)=${tall}$ 센티미터이다.`,
        "나의 밑넓이와 높이에서 두 원기둥의 공통 부피를 구했다.",
        "부피가 같으므로 밑넓이의 비를 뒤집어 높이의 비를 구해도 된다.",
        "밑면 반지름의 비를 그대로 높이의 역비로 사용했다.",
      ),
      mark(
        tex`옆면을 펴면 밑면의 둘레를 가로로, 기둥의 높이를 세로로 하는 직사각형이다. 따라서 가의 옆넓이는 $2\pi\times ${narrow}\times ${tall}=${wallNarrow}\pi$, 나의 옆넓이는 $2\pi\times ${wide}\times ${height}=${wallWide}\pi$ 제곱센티미터이다. 옆면만 덮으면 나에 $${wallGap}\pi$ 제곱센티미터 덜 든다.`,
        "한 원기둥의 옆넓이를 밑면의 둘레와 높이로 구했다.",
        "같은 부피를 각 반지름으로 나눈 값을 비교해도 된다. 옆넓이는 그 값의 두 배이다.",
        "옆넓이를 밑면의 넓이와 높이의 곱으로 구했다.",
      ),
      "두 밑면에 종이를 더 붙이면 밑면이 더 큰 나에 종이가 더 많이 추가된다.",
      mark(
        tex`나의 두 밑넓이의 합은 가보다 $2(${wide}^2-${narrow}^2)\pi=${baseGap}\pi$ 제곱센티미터 더 크다. 이 차를 옆면에서 나가 절약한 $${wallGap}\pi$ 제곱센티미터와 비교한다. ${answer}`,
        "양쪽 기둥에서 두 밑면의 넓이를 함께 고려했다.",
        "두 원기둥의 겉넓이를 직접 구한 뒤 차를 구해도 된다.",
        "두 밑면 중 하나만 더하거나, 나에서 더 붙이는 종이와 덜 드는 종이를 합했다.",
      ),
    ),
  };
}

export const wrapBudget = written({
  id: "reasoning-m1-lower-cylinder-wrap-budget",
  grade: "중1",
  section: "기둥의 겉넓이와 부피",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "같은 부피에서 포장 범위에 따라 달라지는 비교",
  insight:
    "같은 부피에서 높이를 역산하고, 넓은 기둥에서 옆면에 아끼는 종이와 두 밑면에 더 들어가는 종이를 비교한다.",
  prerequisites: ["m1-06-05-c2", "m1-07-03-c11"],
  cases: [
    make(4, 8, 4),
    make(6, 12, 9),
    make(4, 8, 10),
    make(8, 12, 8),
    make(6, 9, 12),
    make(8, 16, 12),
    make(9, 12, 9),
    make(6, 18, 11),
  ],
  inspect(content) {
    const [narrow, wide, height] = readGivens(content, print);
    const tall = (wide / narrow) ** 2 * height;
    const wallGap = 2 * (narrow * tall - wide * height);
    const surface = (r: number, h: number) => 2 * r * (r + h);
    return proof(
      result(tall, wallGap, surface(narrow, tall) - surface(wide, height)),
      [tex`=${tall}$`],
      tex`$${wallGap}\pi$`,
      [tex`=${2 * (wide ** 2 - narrow ** 2)}\pi$`, "절약한"],
    );
  },
});
