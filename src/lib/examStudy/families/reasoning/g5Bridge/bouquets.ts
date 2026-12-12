import type { ReasoningCase } from "../types";
import { fifth, mark, read } from "../g5Depth/common";
import { firstCommon } from "./common";

type Flowers = [
  roses: number,
  roseBox: number,
  tulips: number,
  tulipBox: number,
];

const orders: Flowers[] = [
  [2, 10, 6, 9],
  [3, 9, 6, 14],
  [2, 14, 4, 6],
  [6, 15, 7, 14],
  [3, 9, 6, 8],
  [3, 15, 6, 8],
  [4, 6, 8, 10],
  [4, 6, 8, 14],
  [4, 10, 6, 9],
  [4, 14, 6, 9],
  [6, 8, 9, 15],
  [6, 8, 10, 15],
];

function supply(name: string, per: number, box: number) {
  const { first, proof } = firstCommon(per, box);
  const count = first / per;
  const boxes = first / box;
  const reason =
    boxes === 1
      ? `한 상자의 꽃이 꼭 맞으므로 상자를 하나 늘릴 때마다 꽃다발을 $${count}$개씩 더 만들 수 있다.`
      : `한 상자로는 $${box}=${per}\\times${Math.floor(box / per)}+${box % per}$이므로 꽃이 남는다. 처음으로 맞는 양은 $${first}\\div${box}=${boxes}$상자분이다.`;
  return {
    count,
    boxes,
    step: `${name}의 송이 수를 살핀다. ${proof} ${reason} $${first}\\div${per}=${count}$이므로 ${name}만 따지면 꽃다발 $${count}$개를 만들 때 처음으로 남는 꽃이 없다.`,
  };
}

function make([roses, roseBox, tulips, tulipBox]: Flowers): ReasoningCase {
  const rose = supply("장미", roses, roseBox);
  const tulip = supply("튤립", tulips, tulipBox);
  const { first: count, proof } = firstCommon(rose.count, tulip.count);
  const red = (count * roses) / roseBox;
  const yellow = (count * tulips) / tulipBox;
  const answer = `꽃다발 $${count}$개, 장미 $${red}$상자, 튤립 $${yellow}$상자`;
  return {
    parameters: { roses, roseBox, tulips, tulipBox },
    branch:
      rose.boxes === 1 || tulip.boxes === 1
        ? "one-box-fits"
        : "both-leave-flowers",
    content: `꽃다발 하나에 장미 $${roses}$송이와 튤립 $${tulips}$송이를 넣는다. 장미는 한 상자에 $${roseBox}$송이씩, 튤립은 한 상자에 $${tulipBox}$송이씩 들어 있고 상자째로만 살 수 있다.\n\n두 꽃을 모두 사서 한 송이도 남기지 않고 꽃다발을 만들려고 한다. 만들 수 있는 가장 적은 꽃다발 수와 이때 사야 하는 종류별 상자 수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "한 종류의 꽃을 다 쓰려면 송이 수가 한 상자에 든 송이 수의 배수여야 하고, 꽃다발 하나에 넣는 송이 수의 배수이기도 해야 한다. 꽃다발 하나에 쓰는 송이 수가 종류마다 다르므로 종류별로 만들 수 있는 꽃다발 수를 먼저 구한다.",
      rose.step,
      tulip.step,
      `각 꽃의 송이 수로 가능한 공배수는 그 최소공배수의 배수이다. 송이 수를 두 배, 세 배로 늘리면 꽃다발 수도 두 배, 세 배가 된다. 따라서 장미를 남기지 않는 꽃다발 수는 $${rose.count}$의 배수이고 튤립을 남기지 않는 꽃다발 수는 $${tulip.count}$의 배수이다.`,
      `한 꽃다발에 두 꽃이 모두 들어가므로 두 목록에 함께 있는 수가 필요하다. ${proof} 두 수의 최소공배수가 $${count}$이므로 이보다 적게 만들면 적어도 한 종류의 꽃이 남는다.`,
      `꽃다발 $${count}$개에 장미는 $${roses}\\times${count}=${roses * count}$(송이), 튤립은 $${tulips}\\times${count}=${tulips * count}$(송이)가 필요하다. 상자 수는 장미가 $${roses * count}\\div${roseBox}=${red}$, 튤립이 $${tulips * count}\\div${tulipBox}=${yellow}$이다.`,
      `실제로 $${roseBox}\\times${red}=${roses * count}$이고 $${tulipBox}\\times${yellow}=${tulips * count}$이므로 사 온 꽃을 모두 쓰게 된다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `각 꽃의 송이 수가 두 수의 공배수인 까닭을 밝히고 장미와 튤립을 따로 따져 꽃다발 수가 각각 $${rose.count}$의 배수와 $${tulip.count}$의 배수임을 보인다.`,
        `장미 $${rose.boxes}$상자로 꽃다발 $${rose.count}$개를 만드는 등 한 종류만 처음으로 남지 않는 경우를 찾는다.`,
        `상자 수를 하나씩 늘리면서 장미를 $${roses}$송이씩, 튤립을 $${tulips}$송이씩 나누어 남지 않을 때의 꽃다발 수를 두 줄로 적는다.`,
        `장미와 튤립의 송이 수가 같아야 한다고 보고 한 상자에 든 $${roseBox}$과 $${tulipBox}$의 최소공배수만 구한다.`,
      ),
      mark(
        `두 꽃을 함께 쓸 수 있는 첫 꽃다발 수가 $${count}$임을 보이고 두 상자 수 $${red}$, $${yellow}$를 확인한다.`,
        `꽃다발 $${count}$개를 만들 때 상자 수는 맞게 구하나 더 적게 만들 수 없는 이유를 빠뜨린다.`,
        `꽃다발 수를 한 개부터 늘려 필요한 송이 수를 각각 $${roseBox}$, $${tulipBox}$로 나누고 두 나머지가 처음으로 모두 $0$이 되는 때를 찾는다.`,
        `꽃다발 수로 가능한 $${rose.count}$과 $${tulip.count}$ 중 큰 수만 골라 다른 꽃이 남는지 살피지 않는다.`,
      ),
    ],
  };
}

export const bouquets = fifth({
  id: "reasoning-g5-bridge-bouquets",
  section: "1-2-5 공배수와 최소공배수",
  title: "졸업식 꽃다발 주문",
  difficulty: "심화중",
  insight:
    "종류별로 처음 남김없이 쓸 수 있는 송이 수를 꽃다발 수로 바꾼 다음, 두 종류의 꽃이 동시에 맞아떨어지는 첫 수를 찾아야 한다.",
  cases: orders.map(make),
  solve(content, figure) {
    const [r, t, boxR, boxT] = read(
      content,
      /^꽃다발 하나에 장미 \$([1-9]\d?)\$송이와 튤립 \$([1-9]\d?)\$송이를 넣는다\. 장미는 한 상자에 \$([1-9]\d?)\$송이씩, 튤립은 한 상자에 \$([1-9]\d?)\$송이씩 들어 있고 상자째로만 살 수 있다\.\n\n두 꽃을 모두 사서 한 송이도 남기지 않고 꽃다발을 만들려고 한다\. 만들 수 있는 가장 적은 꽃다발 수와 이때 사야 하는 종류별 상자 수를 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    // Buying enough for boxR * boxT bouquets always works, so this search is bounded.
    for (let k = 1; k <= boxR * boxT; k++) {
      const red = (k * r) / boxR;
      const yellow = (k * t) / boxT;
      if (Number.isInteger(red) && Number.isInteger(yellow))
        return `꽃다발 $${k}$개, 장미 $${red}$상자, 튤립 $${yellow}$상자`;
    }
    throw Error("꽃다발을 만들 수 없습니다.");
  },
});
