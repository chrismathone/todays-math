import type { ReasoningCase } from "../types";
import { mark, medium, numbers, read } from "./common";
import { point, sentence } from "./geometry";

const boxes = [
  [4, ["직접", 3, 7], ["같음", 8], "하나"],
  [5, ["직접", 3, 9], ["같음", 7], "모두"],
  [3, ["직접", 4, 8], ["합차", 10, 6], "하나"],
  [4, ["직접", 1, 5], ["합차", 8, 2], "모두"],
  [5, ["직접", 2, 6], ["배수", 3, 2], "하나"],
  [2, ["직접", 3, 8], ["배수", 2, 3], "모두"],
  [6, ["같음", 5], ["합차", 12, 4], "하나"],
  [4, ["같음", 6], ["합차", 10, 2], "모두"],
  [3, ["같음", 4], ["배수", 2, 3], "하나"],
  [5, ["같음", 3], ["배수", 3, 2], "모두"],
  [2, ["합차", 10, 4], ["배수", 2, 4], "하나"],
  [6, ["합차", 12, 4], ["배수", 4, 3], "모두"],
] as const;
const P = point("P"),
  Q = point("Q");
const route = `점 $${P}$에서 점 $${Q}$까지 윗면, 옆면 하나, 아랫면 순으로 겉면에 끈을 붙이며, 옆면은 앞면과 왼쪽 면 중에서 고른다`;
const choice = {
  하나: "두 경로 중 적어도 한 경로를 이을 수 있으면 된다",
  모두: "나중에 두 경로 중 어느 쪽을 택해도 이을 수 있어야 한다",
};
const ask =
  "두 경로에서 각각 최단 거리의 제곱을 구하시오. 끈은 한 가닥만 준비하며 남는 부분은 잘라 쓸 수 있다. 끈의 길이로 가능한 가장 작은 자연수를 구하고 그 이유를 설명하시오";

type Offsets = (typeof boxes)[number][1 | 2];
function describe(side: string, [form, a, b]: Offsets) {
  const prefix = `두 점에서 각각 그 점이 놓인 면의 ${side} 모서리까지 잰 거리`;
  if (form === "같음")
    return {
      text: `${prefix}는 모두 $${a}$이다`,
      sum: a + a,
      diff: 0,
      proof: `${side} 모서리까지의 두 거리는 모두 $${a}$이므로 합은 $${a}+${a}=${2 * a}$이고 차는 $0$이다.`,
    };
  if (form === "합차")
    return {
      text: `${prefix}의 합은 $${a}$이고 차는 $${b}$이다`,
      sum: a,
      diff: b,
      proof: `${side} 모서리까지의 두 거리는 합이 $${a}$이고 차가 $${b}$이다. 합에서 차를 빼면 짧은 거리의 두 배이므로 짧은 거리는 $(${a}-${b})\\div 2=${(a - b) / 2}$이고 긴 거리는 $${a}-${(a - b) / 2}=${(a + b) / 2}$이다. 어느 점이 모서리에서 더 먼지는 정해지지 않아도 두 거리의 합과 차는 같다.`,
    };
  const other = form === "직접" ? b : a * b;
  return {
    text:
      form === "직접"
        ? `${prefix}는 $${P}$, $${Q}$ 순으로 $${a}$, $${b}$이다`
        : `${prefix}는 $${P}$에서 $${a}$, $${Q}$에서 그 $${b}$배이다`,
    sum: a + other,
    diff: Math.abs(other - a),
    proof: `${side} 모서리까지의 두 거리는 $${a}$, $${form === "배수" ? `${a}\\times ${b}=` : ""}${other}$이다. 합은 $${a}+${other}=${a + other}$이고 차는 $${other}-${a}=${other - a}$이다.`,
  };
}

function make([
  height,
  front,
  left,
  need,
]: (typeof boxes)[number]): ReasoningCase {
  const f = describe("앞쪽", front),
    l = describe("왼쪽", left);
  function unfolded(
    side: string,
    across: string,
    depth: number,
    shift: number,
  ) {
    const along = height + depth;
    const square = along * along + shift * shift;
    const proof = `${side}을 거치도록 펼치면 이 면을 가로질러 두 모서리에 수직인 방향으로 잰 길이는 $${depth}+${height}=${along}$이다. 모서리와 나란한 방향으로 어긋난 길이는 ${across} 모서리까지의 두 거리의 차인 $${shift}$이다. ${shift ? `따라서 피타고라스 정리에 의해 최단 거리의 제곱은 $${along}^2+${shift}^2=${along * along}+${shift * shift}=${square}$이다.` : `어긋나지 않으므로 최단 거리의 제곱은 $${along}^2=${square}$이다.`}`;
    return { proof, square };
  }
  const first = unfolded("앞면", "왼쪽", f.sum, l.diff);
  const second = unfolded("왼쪽 면", "앞쪽", l.sum, f.diff);
  const shorter = first.square < second.square ? "앞면" : "왼쪽 면";
  const longer = first.square > second.square ? "앞면" : "왼쪽 면";
  const one = need === "하나";
  const bound = one
    ? Math.min(first.square, second.square)
    : Math.max(first.square, second.square);
  let cord = 1;
  while (cord * cord < bound) cord++;
  const answer = `최단 거리의 제곱은 앞면을 거치면 $${first.square}$, 왼쪽 면을 거치면 $${second.square}$이고 끈의 최소 길이는 $${cord}$`;
  return {
    parameters: { height, front, left, need },
    branch: one
      ? "짧은 길을 골라 끈 준비하기"
      : "어느 길에도 충분하게 끈 준비하기",
    content: `높이가 $${height}$인 직육면체의 윗면 내부에 점 $${P}$, 아랫면 내부에 점 $${Q}$가 있다. ${route}. ${f.text}. ${l.text}. ${choice[need]}. ${ask}.`,
    answer,
    steps: [
      `지나는 세 면을 모서리에서 펼치면 폭이 일정한 하나의 직사각형이 된다. 이 안에서 두 점을 선분으로 이으면 가장 짧고, 그 선분은 두 모서리를 차례로 지나며 펼친 직사각형을 벗어나지 않는다.`,
      "펼친 면에서 모서리에 수직인 방향으로는 위아래의 두 거리와 높이를 더한다. 모서리와 나란한 방향으로는 같은 쪽 끝을 기준으로 두 거리를 잰 것이므로 그 차만큼 어긋난다.",
      f.proof,
      l.proof,
      first.proof,
      second.proof,
      `$${Math.min(first.square, second.square)}<${Math.max(first.square, second.square)}$이므로 ${shorter}을 거치는 길이 더 짧다. ${one ? `한 길만 이으면 되므로 짧은 쪽인 ${shorter}` : `어느 길에도 쓸 수 있어야 하므로 긴 쪽인 ${longer}`}을 기준으로 정한다. 끈의 길이의 제곱이 $${bound}$ 이상이면 된다.`,
      `$${cord - 1}^2=${(cord - 1) ** 2}<${bound}$이고 $${cord}^2=${cord * cord}${bound === cord * cord ? "" : `>${bound}`}$이다. 따라서 길이 $${cord - 1}$인 끈은 부족하지만 $${cord}$이면 ${one ? "짧은 길을" : "두 길 중 어느 쪽이든"} 이을 수 있다. 구하는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `펼친 직사각형에서 선분이 두 모서리를 모두 건넘을 확인하고 수직 방향에 높이 $${height}$를 더했다.`,
        `앞면 또는 왼쪽 면을 지나도록 세 면을 펼쳤다.`,
        "두 모서리를 중심으로 윗면과 아랫면을 각각 옆면의 연장 부분에 옮겨 일직선이 되도록 이었다.",
        "공간에서 두 점을 바로 이어 상자 안을 통과했다.",
      ),
      mark(
        `두 방향의 합과 차를 맞게 짝지어 앞면에서 $${first.square}$, 왼쪽 면에서 $${second.square}$을 얻었다.`,
        `한 경로에서 모서리에 수직인 거리와 나란한 거리를 구했다.`,
        `두 점에서 같은 모서리에 내린 수선의 발 사이 거리를 구하고 다른 방향의 길이와 함께 직각삼각형을 그려 비교했다.`,
        "모서리에 나란한 방향에서도 두 거리를 더했다.",
      ),
      mark(
        `${one ? shorter : longer}을 기준으로 삼은 이유를 설명하고 $${cord - 1}$과 $${cord}$의 제곱을 대조했다.`,
        `${one ? "짧은" : "긴"} 쪽의 제곱 $${bound}$을 기준으로 골랐다.`,
        `작은 자연수부터 각 길이의 제곱이 ${one ? "어느 한쪽" : "두 쪽 모두"}의 조건을 만족하는지 비교했다.`,
        one
          ? "두 길을 모두 이을 수 있는 끈만 비교했다."
          : "짧은 경로에서만 충분한 끈을 택했다.",
      ),
    ],
  };
}

export const surfaceCord = medium({
  id: "reasoning-m2-surface-cord",
  section: "피타고라스 정리의 활용",
  geometryPoints: "PQ",
  title: "두 전개도에서 필요한 끈의 길이 정하기",
  insight:
    "펼친 모서리에 수직인 거리와 나란한 거리 중 어느 쪽에서 합이나 차를 쓸지 구분하고, 경로 선택 조건에 따라 비교 기준을 정해야 한다.",
  cases: boxes.map(make),
  solve(content, figure) {
    function offsets(side: string) {
      const edge = `두 점에서 각각 그 점이 놓인 면의 ${side} 모서리까지 잰 거리`;
      return sentence(
        `${edge}는 모두 $#$이다`,
        `${edge}의 합은 $#$이고 차는 $#$이다`,
        `${edge}는 $${P}$, $${Q}$ 순으로 $#$, $#$이다`,
        `${edge}는 $${P}$에서 $#$, $${Q}$에서 그 $#$배이다`,
      );
    }
    const [[box], , [front], [left], [use]] = read(
      content,
      figure,
      sentence(
        `높이가 $#$인 직육면체의 윗면 내부에 점 $${P}$, 아랫면 내부에 점 $${Q}$가 있다`,
      ),
      route,
      offsets("앞쪽"),
      offsets("왼쪽"),
      sentence(...Object.values(choice)),
      ...ask.split(". "),
    );
    function distances(text: string) {
      const [x, y] = numbers(text);
      if (text.includes("합은")) {
        if (x <= y) throw Error("두 점이 모두 면 내부에 있어야 합니다.");
        return [(x - y) / 2, (x + y) / 2];
      }
      if (text.includes("모두")) return [x, x];
      return [x, text.includes("배이다") ? x * y : y];
    }
    const [h] = numbers(box),
      [a, b] = distances(front),
      [c, d] = distances(left);
    // Compute both squares from the four individual edge distances.
    // Opposite products enter with opposite signs in the two nets.
    const common = h * h + a * a + b * b + c * c + d * d;
    const difference = 2 * (a * b - c * d);
    const viaFront = common + 2 * h * (a + b) + difference;
    const viaLeft = common + 2 * h * (c + d) - difference;
    const lengths = [viaFront, viaLeft].map((v) => Math.ceil(Math.sqrt(v)));
    const length =
      use === choice.하나 ? Math.min(...lengths) : Math.max(...lengths);
    return `최단 거리의 제곱은 앞면을 거치면 $${viaFront}$, 왼쪽 면을 거치면 $${viaLeft}$이고 끈의 최소 길이는 $${length}$`;
  },
});
