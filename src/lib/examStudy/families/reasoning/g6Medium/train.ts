import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Trip = [bridgeCm: number, signSeconds: number, bridgeSeconds: number];
const cm = (n: string | number) => unitNum(n, "cm");

function trip(whole: boolean, [bridge, sign, time]: Trip): ReasoningCase {
  const front = whole ? time - sign : time + sign;
  const perSecond = bridge / front;
  const train = sign * perSecond;
  const observed = time * perSecond;
  const start = whole ? "맨 앞" : "맨 뒤";
  const end = whole ? "맨 뒤" : "맨 앞";
  const answer = `$1$초 동안 간 거리 ${cm(perSecond)}, 열차의 길이 ${cm(train)}`;
  return {
    parameters: { bridge: bridge / 100, sign, time, start, end },
    branch: whole
      ? "맨 앞이 들어가서 맨 뒤가 나올 때까지"
      : "열차 전체가 다리 위에 있는 동안",
    content: `모형 열차가 곧은 선로를 따라 일정한 빠르기로 달린다. 열차의 맨 앞이 표지판에 이른 때부터 맨 뒤가 같은 표지판에 이르기까지 $${sign}$초가 걸렸다.\n\n길이가 ${unitNum(bridge / 100, "m")}인 다리에서 열차의 ${whole ? "맨 앞이" : "맨 뒤가"} 입구에 이른 때부터 ${whole ? "맨 뒤가" : "맨 앞이"} 출구에 이르기까지 $${time}$초가 걸렸다. 열차가 $1$초 동안 간 거리와 열차의 길이를 각각 센티미터로 구하고, 두 시간에 모두 맞는 이유를 설명하시오.`,
    answer,
    steps: [
      `열차의 맨 앞이 표지판에 이른 순간에 맨 뒤는 열차 길이만큼 뒤에 있다. 따라서 맨 뒤가 표지판까지 오는 $${sign}$초 동안 열차는 자기 길이만큼 움직인다.`,
      `빠르기가 일정하므로 다리의 입구나 출구에서도 맨 앞이 먼저 지난 뒤 $${sign}$초가 지나면 맨 뒤가 같은 곳에 이른다. 다리 길이만큼 가는 시간을 알려면 맨 앞이 입구에서 출구까지 가는 시간만 따로 구해야 한다.`,
      whole
        ? `잰 시간에는 맨 앞이 출구에 이른 뒤 맨 뒤가 나올 때까지의 $${sign}$초가 더 들어 있다. 맨 앞이 다리 길이만큼 가는 시간은 $${time}-${sign}=${front}$초이다.`
        : `맨 뒤가 입구에 이르러 시간을 재기 시작했을 때 맨 앞은 이미 입구에서 $${sign}$초 동안 움직인 뒤이다. 맨 앞이 다리 길이만큼 가는 시간은 $${time}+${sign}=${front}$초이다.`,
      `$1\\,\\mathrm{m}$는 $100\\,\\mathrm{cm}$이므로 다리 길이는 ${cm(`${bridge / 100}\\times100=${bridge}`)}이다. 이 거리를 걸린 시간으로 나누면 $1$초 동안 간 거리는 ${cm(`${bridge}\\div${front}=${perSecond}`)}이다.`,
      `표지판을 지나는 $${sign}$초 동안 간 거리가 열차의 길이이므로 ${cm(`${perSecond}\\times${sign}=${train}`)}이다. 실제로 이 길이를 가는 데 $${train}\\div${perSecond}=${sign}$초가 걸린다.`,
      whole
        ? `다리에서 맨 뒤가 출구에 이를 때까지 맨 앞은 다리 길이에 열차 길이를 더한 ${cm(`${bridge}+${train}=${observed}`)}를 간다.`
        : `맨 뒤가 입구에 이르면 맨 앞은 다리 위에서 열차 길이만큼 나아가 있다. 출구까지 남은 거리는 ${cm(`${bridge}-${train}=${observed}`)}이다.`,
      `이 거리를 가는 데 $${observed}\\div${perSecond}=${time}$초가 걸려 다리에서 잰 시간과도 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `표지판을 지나는 $${sign}$초가 열차 길이만큼 가는 시간이며 다리 양 끝에서도 같음을 설명한다.`,
        `맨 앞과 맨 뒤가 같은 지점을 지나는 시각이 $${sign}$초 차이 남을 밝힌다.`,
        `다리 입구에 맨 앞과 맨 뒤가 각각 이른 때의 모습을 그려 두 위치가 열차 길이만큼 떨어졌음을 나타낸다.`,
        `표지판을 지나는 $${sign}$초 동안 다리 길이 전체를 달린 것으로 본다.`,
      ),
      mark(
        `${start}에서 재기 시작해 ${end}에서 멈춘 시간을 해석하여 맨 앞이 다리만큼 가는 시간을 $${front}$초로 구한다.`,
        `다리에서 잰 $${time}$초에 표지판 통과 시간을 반영해야 함을 알아낸다.`,
        `맨 뒤가 입구에서 출구까지 가는 시간을 기준으로 $${time}$초에서 $${sign}$초를 ${whole ? "뺀다" : "더한다"}.`,
        `잰 시간을 그대로 다리 길이로 나누거나 $${time}$초 동안 맨 앞이 다리 길이만큼 간 것으로 본다.`,
      ),
      mark(
        `다리 길이 ${cm(bridge)}를 $${front}$초로 나누어 $1$초 동안 간 거리를 구하고 열차 길이와 두 시간까지 검산한다.`,
        `센티미터로 단위를 맞추고 $1$초 동안 간 거리를 ${cm(perSecond)}로 구한다.`,
        `시간을 한 칸에 $1$초인 띠로 표시하고 다리 길이에 해당하는 $${front}$칸과 열차 길이에 해당하는 $${sign}$칸을 비교한다.`,
        `다리에서 잰 $${time}$초 동안 움직인 ${cm(observed)}를 열차의 길이로 쓴다.`,
      ),
    ],
  };
}

export const trainFamily = sixth({
  id: "reasoning-g6-train-crossing",
  section: "1-4-4 비율이 사용되는 경우",
  title: "다리에서 잰 시간과 열차의 길이",
  insight:
    "표지판에서 맨 앞과 맨 뒤가 지나는 시간 차를 다리에도 적용하여 같은 부분이 다리 길이만큼 간 시간을 찾은 뒤 $1$초 동안 간 거리로 열차 길이를 복원한다.",
  cases: [
    ...(
      [
        [216, 3, 15],
        [275, 4, 15],
        [208, 5, 18],
        [308, 6, 20],
        [210, 4, 19],
        [204, 7, 24],
        [224, 5, 13],
        [304, 3, 19],
      ] satisfies Trip[]
    ).map((t) => trip(true, t)),
    ...(
      [
        [192, 4, 8],
        [368, 5, 11],
        [315, 3, 12],
        [221, 6, 7],
        [279, 4, 5],
        [266, 7, 12],
        [242, 5, 6],
        [234, 3, 15],
      ] satisfies Trip[]
    ).map((t) => trip(false, t)),
  ],
  solve(content, figure) {
    const [seconds, width, start, end, elapsed] = readPrompt(
      content,
      /^모형 열차가 곧은 선로를 따라 일정한 빠르기로 달린다\. 열차의 맨 앞이 표지판에 이른 때부터 맨 뒤가 같은 표지판에 이르기까지 \$([1-9]\d?)\$초가 걸렸다\.\n\n길이가 \$([1-9]\.\d{1,2})\\,\\mathrm\{m\}\$인 다리에서 열차의 (맨 앞이|맨 뒤가) 입구에 이른 때부터 (맨 뒤가|맨 앞이) 출구에 이르기까지 \$([1-9]\d?)\$초가 걸렸다\. 열차가 \$1\$초 동안 간 거리와 열차의 길이를 각각 센티미터로 구하고, 두 시간에 모두 맞는 이유를 설명하시오\.$/,
      figure,
    );
    if (start === end) throw Error("관찰한 열차의 양 끝을 확인하세요.");
    // Try each distance per second and trace the front and rear positions.
    const span = Math.round(Number(width) * 100);
    for (let speed = 1; speed <= span; speed++) {
      const length = speed * Number(seconds);
      let front = start === "맨 앞이" ? 0 : length;
      for (let i = 0; i < Number(elapsed); i++) front += speed;
      const back = front - length;
      if ((end === "맨 뒤가" ? back : front) === span)
        return `$1$초 동안 간 거리 ${cm(speed)}, 열차의 길이 ${cm(length)}`;
    }
    throw Error("측정한 시간과 다리 길이가 맞지 않습니다.");
  },
});
