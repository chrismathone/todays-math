import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { mixtures } from "../m2Reach/common";

function prompt(
  mass: number,
  e1: number,
  c1: number,
  e2: number,
  c2: number,
  e3: number,
) {
  return `물과 물에 잘 녹는 고체 한 종류로만 이루어진 용액을 $${mass}$그램씩 세 그릇에 나누어 담았다. 처음 용액에는 결정이 없었다. 세 그릇에서 같은 온도를 유지하며 물만 증발시킨다. 이 온도에서는 용액의 농도가 어떤 한계에 이르면, 그보다 더 녹을 수 없는 고체가 순수한 결정으로 나온다. 농도는 액체인 용액의 무게에 대한 그 속에 녹아 있는 고체 무게의 백분율이다. 첫 그릇에서는 물 $${e1}$그램이 증발하고 결정 $${c1}$그램이 생겼다. 둘째 그릇에서는 물 $${e2}$그램이 증발하고 결정 $${c2}$그램이 생겼다. 처음 농도와 한계 농도를 구하시오. 셋째 그릇에서 물 $${e3}$그램이 증발하면 결정이 몇 그램 생기는지도 구하시오.`;
}

const result = (start: number, limit: number, crystals: number) =>
  `처음 농도는 $${start}\\%$, 한계 농도는 $${limit}\\%$이고, 셋째 그릇에서 생기는 결정은 $${crystals}$그램이다.`;

function make(
  mass: number,
  salt: number,
  k: number,
  c1: number,
  c2: number,
  offset: number,
) {
  const threshold = mass - k * salt;
  const e1 = threshold + (k - 1) * c1;
  const e2 = threshold + (k - 1) * c2;
  const e3 = threshold + (k - 1) * offset;
  const m1 = mass - e1 - c1;
  const m2 = mass - e2 - c2;
  const water = mass - salt - e3;
  const answer = result((100 * salt) / mass, 100 / k, Math.max(0, offset));
  return {
    parameters: { mass, e1, c1, e2, c2, e3 },
    branch:
      offset > 0
        ? "셋째 그릇에서 결정이 생김"
        : "셋째 그릇에서 결정이 생기지 않음",
    content: prompt(mass, e1, c1, e2, c2, e3),
    ...response(
      answer,
      "물만 증발하므로 한 그릇의 고체는 액체에 녹아 있거나 결정으로 남아 있다.",
      mark(
        `처음 한 그릇에 들어 있던 고체의 무게를 $x$그램, 한계 농도를 비율로 나타낸 수를 $y$라 한다. 첫째와 둘째 그릇에서 액체로 남은 용액은 각각 $${mass}-${e1}-${c1}=${m1}$그램과 $${mass}-${e2}-${c2}=${m2}$그램이다. 두 그릇 모두 결정이 생겼으므로 남은 용액의 농도는 한계에 이르렀다. 녹은 고체와 결정의 무게를 더하면 처음 고체의 무게이므로 두 관계식은 $x=${c1}+${m1}y$, $x=${c2}+${m2}y$이다.`,
        "물과 결정을 모두 빼서 그릇 하나의 액체 무게를 구했다.",
        "증발 전후의 고체 무게를 그릇별로 표에 정리해도 된다.",
        "생긴 결정을 액체 무게에 넣어 농도를 계산했다.",
      ),
      mark(
        `두 식에서 $(${m1}-${m2})y=${c2}-${c1}$이므로 $y=\\frac{1}{${k}}$, $x=${salt}$이다. 처음 농도는 $\\frac{${salt}}{${mass}}\\times100=${(100 * salt) / mass}$ 퍼센트, 한계 농도는 $${100 / k}\\%$이다. 처음 농도가 한계보다 낮다. 두 그릇에 액체가 남았고 고체의 무게는 $${c1}+\\frac{${m1}}{${k}}=${salt}$, $${c2}+\\frac{${m2}}{${k}}=${salt}$이다. 두 값은 모두 처음 고체의 무게와 같다.`,
        "액체 무게와 결정 무게의 차이로 한계 농도에 해당하는 비율을 구했다.",
        "둘째 그릇에서 더 생긴 결정의 무게가 액체에 녹아 있는 고체가 줄어든 무게와 같음을 이용해도 된다.",
        "농도를 백분율로 바꿀 때 백을 곱하지 않았다.",
      ),
      "셋째 그릇에서는 녹을 수 있는 양을 먼저 구해야 결정이 생기는지 판단할 수 있다.",
      mark(
        `셋째 그릇에 남은 물은 $${mass}-${salt}-${e3}=${water}$그램으로 양수이다. 한계 농도가 $\\frac{1}{${k}}$이므로 한계에 이른 용액에서 물은 녹아 있는 고체의 $${k - 1}$배이다. 남은 물에 녹을 수 있는 고체는 최대 $${water}\\div${k - 1}=${salt - offset}$그램이다. ${offset > 0 ? `처음 고체가 이보다 많으므로 차이인 $${salt}-${salt - offset}=${offset}$그램이 결정이 된다.` : `처음 고체가 이보다 많지 않으므로 모두 녹을 수 있고 결정은 생기지 않는다.`} ${answer}`,
        "셋째 그릇에 남은 물의 무게로 녹을 수 있는 고체의 최대 무게를 구했다.",
        "처음 고체와 남은 물이 모두 액체에 있을 때의 농도를 한계 농도와 먼저 비교해도 된다.",
        "고체가 한계보다 적어도 음수의 결정이 나온다고 보았다.",
      ),
    ),
  };
}

export const crystalLimit = written({
  id: "reasoning-m2-lower-crystal-limit",
  grade: "중2",
  section: mixtures,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "증발 뒤 생긴 결정으로 한계 농도 구하기",
  insight:
    "액체로 남은 부분과 용액에서 분리된 결정을 따로 센다. 한계에 이른 두 기록으로 공통 농도를 복원하고 새로운 기록에서 한계에 닿는지 판단한다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(100, 12, 4, 3, 6, 4),
    make(120, 18, 5, 2, 7, -2),
    make(150, 24, 4, 4, 8, 0),
    make(125, 20, 5, 3, 9, 5),
    make(200, 30, 4, 5, 11, -3),
    make(100, 15, 5, 2, 8, 6),
    make(160, 24, 5, 5, 12, 7),
    make(180, 27, 4, 6, 10, -4),
  ],
  inspect(content) {
    const [mass, e1, c1, e2, c2, e3] = readGivens(content, prompt);
    const samples = [
      [e1, c1],
      [e2, c2],
    ];
    requireCondition(
      c2 > c1 &&
        e3 >= 0 &&
        samples.every(([e, c]) => e > 0 && c > 0 && mass > e + c),
    );
    const [salt, limit] = only(
      range(c2 + 1, mass - 1).flatMap((solid) => {
        const percent = (100 * (solid - c1)) / (mass - e1 - c1);
        return solid + e3 < mass &&
          solid * 100 < percent * mass &&
          percent < 100 &&
          (solid - c2) * (mass - e1 - c1) === (solid - c1) * (mass - e2 - c2)
          ? [[solid, percent]]
          : [];
      }),
    );
    const water = mass - salt - e3;
    const crystals = only(
      range(0, salt).filter((c) =>
        c === 0
          ? 100 * salt <= limit * (water + salt)
          : 100 * (salt - c) === limit * (water + salt - c),
      ),
    );
    return proof(
      result((100 * salt) / mass, limit, crystals),
      [`$x=${c1}+${mass - e1 - c1}y$`, `$x=${c2}+${mass - e2 - c2}y$`],
      `$x=${salt}$`,
      `$${mass}-${salt}-${e3}=${water}$`,
    );
  },
});
