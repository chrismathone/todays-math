import type { ReasoningCase } from "../types";
import { lcm, numbers, range, readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Delivery = [
  sun: number,
  star: number,
  town: "솔" | "별",
  pack: number,
  stock: number,
];

function delivery(
  print: boolean,
  [a, b, town, pack, stock]: Delivery,
): ReasoningCase {
  const given = town === "솔" ? a : b;
  const common = lcm(given, pack);
  const scale = common / given;
  const lots = range(1, scale).map((i) => given * i);
  const unit = (a + b) * scale;
  const floor = Math.floor(stock / unit);
  const low = unit * floor;
  const high = low + unit;
  const chosen = print ? high : low;
  const groups = chosen / (a + b);
  const sol = groups * a;
  const star = groups * b;
  const packed = groups * given;
  const near = (print ? Math.ceil : Math.floor)(stock / (a + b));
  const change = print ? "더 찍는" : "남기는";
  const answer = `솔마을 $${sol}$장, 별마을 $${star}$장, ${change} 초대권 $${Math.abs(chosen - stock)}$장`;
  return {
    parameters: { stock, ratio: [a, b], town, pack, print },
    branch: print ? "더 찍어 모두 보내기" : "더 찍지 않고 최대한 보내기",
    content:
      `축제 초대권 $${stock}$장을 찍었다. 솔마을과 별마을에 보낼 초대권 수의 비는 $${a}:${b}$이다. ${town}마을에 보낼 초대권만 봉투마다 정확히 $${pack}$장씩 담아야 한다.\n\n` +
      (print
        ? "초대권을 최소한으로 더 찍어 한 장도 남기지 않고 보낸다. "
        : "더 찍지 않고 남는 초대권이 가장 적도록 보낸다. ") +
      `두 마을에 각각 보낼 장수와 ${change} 장수를 구하고, 그보다 적게 ${print ? "추가해서는" : "남겨서는"} 두 조건을 모두 지킬 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `먼저 두 마을에 보낼 장수의 비를 지켜야 한다. $${a}:${b}$는 가장 간단한 자연수의 비이므로 솔마을에 $${a}$장, 별마을에 $${b}$장씩 배정한 묶음을 만들어야 한다. 한 묶음은 모두 $${a}+${b}=${a + b}$장이다.`,
      `한 묶음에서 ${town}마을의 몫은 $${given}$장이다. 묶음을 하나씩 늘리면 이 마을의 장수는 ${numbers(lots)}장 순으로 늘어난다. 이 중 처음으로 봉투를 꼭 채우는 수는 $${pack}\\times${common / pack}=${common}$이다.`,
      `${town}마을의 장수는 $${given}$의 배수이면서 $${pack}$의 배수여야 한다. 두 수의 최소공배수가 $${common}$이므로 $${common}\\div${given}=${scale}$묶음씩 모을 때마다 봉투가 꼭 찬다. 그 사이의 묶음 수로는 봉투가 다 차지 않는다.`,
      `따라서 두 마을에 보낼 수 있는 전체 장수는 $${a + b}\\times${scale}=${unit}$의 배수이다. $${unit}\\times${floor}=${low}$이고 $${unit}\\times${floor + 1}=${high}$이므로 준비한 $${stock}$장은 이웃한 두 배수 사이에 있다.`,
      print
        ? `이미 찍은 초대권을 남길 수 없으므로 $${low}$장은 제외하고 바로 위의 $${high}$장을 보낸다. 더 찍어야 할 장수는 $${high}-${stock}=${high - stock}$장이다.`
        : `더 찍을 수 없어 $${high}$장은 보낼 수 없으므로 바로 아래의 $${low}$장을 보낸다. 남는 장수는 $${stock}-${low}=${stock - low}$장이다.`,
      `보낼 초대권은 $${chosen}\\div${a + b}=${groups}$묶음이다. 솔마을에는 $${a}\\times${groups}=${sol}$장, 별마을에는 $${b}\\times${groups}=${star}$장을 보낸다.`,
      `두 마을의 장수는 $${sol}:${star}=${a}:${b}$이고 합은 $${sol}+${star}=${chosen}$장이다. ${town}마을의 초대권은 $${packed}\\div${pack}=${packed / pack}$봉투에 꼭 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `비를 지키는 가장 작은 묶음은 $${a + b}$장이고 이때 ${town}마을 몫이 $${given}$장임을 보인다.`,
        `비의 두 항을 더하여 한 묶음에 $${a + b}$장이 필요함을 밝힌다.`,
        `${town}마을의 초대권부터 $${pack}$장씩 늘려 다른 마을의 몫도 자연수가 되는지 살핀다.`,
        `두 마을에 합하여 $${pack}$장씩 보내야 한다고 해석한다.`,
      ),
      mark(
        `${town}마을의 장수를 $${common}$의 배수로 좁혀 두 마을의 전체 장수가 $${unit}$의 배수여야 함을 보인다.`,
        `봉투가 처음 꼭 차는 ${town}마을의 장수 $${common}$장을 구한다.`,
        `비에 맞게 한 묶음씩 늘려 가며 봉투에 넣고 남는 장수가 $${scale}$묶음마다 되풀이되는 것을 확인한다.`,
        `비만 맞추어 $${near * (a + b)}$장을 보내면 ${town}마을의 $${near * given}$장 중 $${(near * given) % pack}$장이 남는 것을 놓친다.`,
      ),
      mark(
        `$${low}$장과 $${high}$장이 이웃한 두 후보인 이유를 밝히고 $${chosen}$장을 골라 두 마을의 몫과 봉투 수를 확인한다.`,
        `가능한 배분을 하나 찾고 ${change} 장수를 구하지만 더 나은 배분을 배제하지 않는다.`,
        `$${stock}$장부터 ${print ? "한 장씩 늘리며" : "한 장씩 줄이며"} 두 조건을 함께 만족하는 첫 전체 장수를 찾는다.`,
        `${print ? "남겨서는 안 되는데 아래쪽" : "더 찍을 수 없는데 위쪽"} 후보인 $${print ? low : high}$장을 고른다.`,
      ),
    ],
  };
}

export const invitationsFamily = sixth({
  id: "reasoning-g6-invitations",
  section: "2-4-5 비례배분",
  title: "봉투를 꼭 채워 보내는 초대권",
  insight:
    "한 마을의 몫에만 있는 묶음 조건을 두 마을의 전체 장수 조건으로 바꾼 뒤 준비한 장수의 어느 쪽에서 가장 가까운 수를 찾아야 하는지 판단한다.",
  cases: [
    ...(
      [
        [4, 3, "솔", 6, 104],
        [5, 6, "별", 10, 135],
        [9, 8, "솔", 4, 95],
        [5, 4, "별", 10, 78],
        [5, 3, "솔", 3, 130],
        [6, 7, "별", 3, 101],
        [8, 5, "솔", 10, 123],
        [2, 7, "별", 4, 91],
      ] satisfies Delivery[]
    ).map((facts) => delivery(false, facts)),
    ...(
      [
        [2, 5, "솔", 10, 107],
        [9, 2, "별", 6, 80],
        [7, 3, "솔", 6, 87],
        [8, 7, "별", 4, 87],
        [7, 5, "솔", 5, 102],
        [4, 7, "별", 6, 95],
        [4, 9, "솔", 6, 80],
        [3, 8, "별", 6, 135],
      ] satisfies Delivery[]
    ).map((facts) => delivery(true, facts)),
  ],
  solve(content, figure) {
    const [stock, p, q, town, pack, rule, change, action] = readPrompt(
      content,
      /^축제 초대권 \$([1-9]\d{1,2})\$장을 찍었다\. 솔마을과 별마을에 보낼 초대권 수의 비는 \$([1-9]):([1-9])\$이다\. (솔|별)마을에 보낼 초대권만 봉투마다 정확히 \$([2-9]|10)\$장씩 담아야 한다\.\n\n(초대권을 최소한으로 더 찍어 한 장도 남기지 않고 보낸다|더 찍지 않고 남는 초대권이 가장 적도록 보낸다)\. 두 마을에 각각 보낼 장수와 (더 찍는|남기는) 장수를 구하고, 그보다 적게 (추가해서는|남겨서는) 두 조건을 모두 지킬 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    const [n, a, b, size] = [stock, p, q, pack].map(Number);
    const up = rule.startsWith("초대권");
    if (up !== (change === "더 찍는") || up !== (action === "추가해서는"))
      throw Error("초대권 수의 조건이 모순됩니다.");
    // Distribute each nearby total directly. Adding (a+b)*size at a time
    // always permits a whole number of envelopes, even for unreduced ratios.
    for (let difference = 0; difference <= (a + b) * size; difference++) {
      const total = n + (up ? difference : -difference);
      if (total <= 0) break;
      const x = (total * a) / (a + b);
      const y = total - x;
      if (Number.isInteger(x) && (town === "솔" ? x : y) % size === 0)
        return `솔마을 $${x}$장, 별마을 $${y}$장, ${change} 초대권 $${difference}$장`;
    }
    throw Error("두 마을에 보낼 초대권이 부족합니다.");
  },
});
