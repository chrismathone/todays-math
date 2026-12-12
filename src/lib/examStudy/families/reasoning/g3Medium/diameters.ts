import { n } from "@/lib/elementary/format";
import { geometryLabel } from "@/lib/math/geometryNotation";
import type { ReasoningCase } from "../types";
import { circle, cm, mark, read, third } from "./common";

type Facts = readonly [
  centres: number,
  between: number,
  known: "AB" | "CD",
  diameter: number,
  order: "BC" | "CB",
];

// Both orders are realizable for every triple of lengths. The order of
// the two inner ends cannot be inferred from the measurements alone.
const facts: readonly Facts[] = [
  [13, 2, "AB", 8, "BC"],
  [14, 1, "AB", 10, "BC"],
  [17, 3, "AB", 12, "BC"],
  [20, 4, "AB", 16, "BC"],
  [12, 1, "CD", 8, "BC"],
  [16, 2, "CD", 14, "BC"],
  [19, 3, "CD", 10, "BC"],
  [22, 5, "CD", 18, "BC"],
  [10, 1, "AB", 6, "CB"],
  [12, 2, "AB", 10, "CB"],
  [14, 3, "AB", 12, "CB"],
  [16, 4, "AB", 14, "CB"],
  [11, 2, "CD", 8, "CB"],
  [13, 1, "CD", 12, "CB"],
  [15, 4, "CD", 16, "CB"],
  [18, 3, "CD", 20, "CB"],
];
const point = (key: string) => n(geometryLabel(key, "point"));
const line = (key: string) => n(geometryLabel(key, "segment"));
const sequence = (names: string) => [...names].map(point).join(", ");

function make([
  centres,
  between,
  known,
  diameter,
  order,
]: Facts): ReasoningCase {
  const overlap = order === "CB";
  const left = known === "AB";
  const given = line(known),
    target = line(left ? "CD" : "AB");
  const inside = line(left ? "OB" : "CP"),
    outside = line(left ? "AO" : "PD");
  const remaining = line(left ? "CP" : "OB");
  const radius = diameter / 2;
  const sum = overlap ? centres + between : centres - between;
  const other = sum - radius;
  const first = left ? radius : other;
  const second = left ? other : radius;
  const span = first + centres + second;
  const answer = `${target}의 길이는 ${cm(2 * other)}, ${line("AD")}의 길이는 ${cm(span)}`;
  return {
    parameters: { centres, between, known, diameter, order },
    branch: `두 지름이 ${overlap ? "겹칠" : "떨어질"} 때 ${left ? "오른쪽" : "왼쪽"} 지름 찾기`,
    content: `중심이 ${point("O")}인 원의 지름은 ${line("AB")}이고, 중심이 ${point("P")}인 원의 지름은 ${line("CD")}입니다. 여섯 점은 한 직선 위에 왼쪽부터 ${sequence("AO" + order + "PD")} 순서로 놓여 있습니다. ${line("OP")}의 길이는 ${cm(centres)}, ${line("BC")}의 길이는 ${cm(between)}, ${given}의 길이는 ${cm(diameter)}입니다. ${target}와 ${line("AD")}의 길이를 각각 구하고, 점의 순서에 따라 길이를 어떻게 더하거나 뺐는지 써 보세요.`,
    answer,
    steps: [
      `지름은 중심에서 길이가 같은 두 반지름으로 나뉜다. 두 중심 사이에는 각 원의 반지름이 하나씩 있으므로 먼저 ${given}의 길이를 반으로 나눈다. ${outside}와 ${inside}의 길이는 각각 ${cm(`${diameter}\\div2=${radius}`)}이다.`,
      `두 중심과 그 사이의 두 점은 왼쪽부터 ${sequence("O" + order + "P")} 순서이다. ` +
        (overlap
          ? `${line("OB")}와 ${line("CP")}가 모두 ${line("BC")}를 포함하므로 두 반지름의 길이를 더하면 이 부분을 두 번 세게 된다.`
          : `${line("OB")}와 ${line("CP")} 사이의 ${line("BC")}는 어느 쪽 반지름에도 들어 있지 않다.`),
      `따라서 두 반지름을 합친 길이는 ${line("OP")}의 길이에${overlap ? "" : "서"} ${line("BC")}의 길이를 ${overlap ? "더한" : "뺀"} ${cm(`${centres}${overlap ? "+" : "-"}${between}=${sum}`)}이다.`,
      `이 합에서 ${inside}의 길이를 빼면 ${remaining}의 길이는 ${cm(`${sum}-${radius}=${other}`)}이다. 구하는 지름 ${target}의 길이는 그 두 배인 ${cm(`${other}\\times2=${2 * other}`)}이다.`,
      `${line("AD")}를 두 중심에서 나누면 ${line("AO")}, ${line("OP")}, ${line("PD")}가 차례로 이어진다. 바깥쪽 두 반지름도 각각 같은 원의 안쪽 반지름과 길이가 같으므로 전체 길이는 ${cm(`${first}+${centres}+${second}=${span}`)}이다.`,
      ...(overlap
        ? [
            `겹친 부분을 빼면 ${line("OC")}의 길이는 ${cm(`${first}-${between}=${first - between}`)}, ${line("BP")}의 길이는 ${cm(`${second}-${between}=${second - between}`)}이다. 두 길이가 모두 $0$보다 크므로 점의 순서와 맞는다.`,
          ]
        : []),
      `두 지름을 더한 길이는 ${cm(`${first * 2}+${second * 2}=${2 * sum}`)}이다. ${overlap ? "두 번 센 부분을 한 번 빼면" : "두 지름 사이의 틈을 더하면"} ${cm(`${2 * sum}${overlap ? "-" : "+"}${between}=${span}`)}로 앞에서 구한 ${line("AD")}의 길이와 같다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${given}를 반으로 나누어 ${inside}와 ${outside}의 길이가 각각 ${cm(radius)}임을 설명한다.`,
        `지름 ${given}가 길이가 같은 반지름 두 개로 나뉨을 밝힌다.`,
        `${cm(radius)}인 선분 두 개를 이어 ${cm(diameter)}가 되는지 확인하고 중심 양쪽에 표시한다.`,
        `지름의 길이 ${cm(diameter)}를 ${inside}의 길이로 그대로 쓴다.`,
      ),
      mark(
        `점의 순서로 ${line("BC")}가 ${overlap ? "겹친 부분" : "두 지름 사이의 틈"}임을 설명하고 두 반지름의 합 ${cm(sum)}를 구한다.`,
        `${line("OB")}와 ${line("CP")}의 위치를 바르게 그리거나 말로 설명한다.`,
        `${line("OP")}의 길이에서 알고 있는 반지름 ${cm(radius)}를 먼저 빼고 ${cm(between)}를 ${overlap ? "더해" : "빼서"} 다른 반지름을 구한다.`,
        `${line("BC")}를 ${overlap ? "빈틈" : "겹친 부분"}으로 잘못 보아 두 반지름의 합을 ${cm(overlap ? centres - between : centres + between)}로 구한다.`,
      ),
      mark(
        `나머지 반지름 ${cm(other)}로 지름을 구하고 ${line("AD")}의 길이 ${cm(span)}를 두 지름과 비교해 확인한다.`,
        `${remaining}의 길이를 두 배로 하여 ${target}의 길이를 구한다.`,
        `두 지름의 길이에서 ${line("BC")}를 한 번 ${overlap ? "빼서" : "더해"} 전체 길이를 먼저 구하고 바깥쪽 반지름을 빼 ${line("OP")}가 ${cm(centres)}인지 확인한다.`,
        `두 지름만 더한 ${cm(2 * sum)}를 그대로 ${line("AD")}의 길이로 쓴다.`,
      ),
    ],
  };
}

export const diametersFamily = third({
  id: "reasoning-g3-inner-diameters",
  title: "두 원의 중심 사이에서 겹치거나 비는 길이",
  section: circle,
  geometryPoints: "ABCDOP",
  insight:
    "한 직선 위의 점 순서를 읽어 두 반지름에 함께 들어간 길이와 어느 쪽에도 들어가지 않은 길이를 구별한 뒤 전체 길이를 다른 방법으로 확인한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [first, last, op, bc, given, value, missing] = read(
      content,
      /^중심이 \$\\mathrm\{O\}\$인 원의 지름은 \$\\overline\{\\mathrm\{AB\}\}\$이고, 중심이 \$\\mathrm\{P\}\$인 원의 지름은 \$\\overline\{\\mathrm\{CD\}\}\$입니다\. 여섯 점은 한 직선 위에 왼쪽부터 \$\\mathrm\{A\}\$, \$\\mathrm\{O\}\$, \$\\mathrm\{([BC])\}\$, \$\\mathrm\{([BC])\}\$, \$\\mathrm\{P\}\$, \$\\mathrm\{D\}\$ 순서로 놓여 있습니다\. \$\\overline\{\\mathrm\{OP\}\}\$의 길이는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{BC\}\}\$의 길이는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{(AB|CD)\}\}\$의 길이는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$입니다\. \$\\overline\{\\mathrm\{(AB|CD)\}\}\$와 \$\\overline\{\\mathrm\{AD\}\}\$의 길이를 각각 구하고, 점의 순서에 따라 길이를 어떻게 더하거나 뺐는지 써 보세요\.$/,
      figure,
    );
    if (first === last || given === missing)
      throw new Error("지름 또는 점이 중복되었습니다.");
    // Lay out three consecutive pieces between the centres. Half-centimetre
    // steps are exhaustive because the measured diameter is in whole cm.
    const answers: string[] = [];
    for (let left = 0.5; left < Number(op) - Number(bc); left += 0.5) {
      const right = Number(op) - left - Number(bc);
      const ob = first === "B" ? left : left + Number(bc);
      const cp = last === "C" ? right : right + Number(bc);
      const measured = given === "AB" ? ob : cp;
      if (measured + measured !== Number(value)) continue;
      const unknown = given === "AB" ? cp : ob;
      const full = ob + left + Number(bc) + right + cp;
      answers.push(
        `${line(missing)}의 길이는 ${cm(unknown + unknown)}, ${line("AD")}의 길이는 ${cm(full)}`,
      );
    }
    if (answers.length !== 1)
      throw new Error("점의 순서와 길이가 맞지 않습니다.");
    return answers[0];
  },
});
