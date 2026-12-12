import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  applicationSection,
  mark,
  medium,
  ratio,
  read,
} from "../m2Bridge/common";

// Sampling interval, whether the first reading is one interval after departure,
// two observations about the list and its sum. No count or speed is given.
const logs = [
  [2, 1, "양끝", 1080, "차", 840, 4320],
  [3, 0, "가운데", 630, "차", 1080, 4410],
  [4, 1, "양끝", 2040, "배수", 33, 9180],
  [2, 0, "가운데둘", 1260, "배수", 8, 5040],
  [3, 1, "양끝", 1680, "뒤합", 630, 5880],
  [4, 0, "가운데둘", 2400, "뒤합", 480, 12000],
  [3, 0, "양끝", 1500, "차", 1200, 6750],
  [2, 1, "가운데둘", 1600, "차", 1440, 8000],
  [4, 0, "양끝", 1400, "배수", 13, 4900],
  [5, 1, "가운데", 1500, "배수", 9, 13500],
  [3, 0, "양끝", 1500, "뒤합", 420, 6000],
  [2, 1, "가운데", 700, "뒤합", 420, 6300],
] as const;

const metres = (n: number | string) => unitNum(n, "m");
const intro = "출발지에서 목적지까지 일정한 속력으로 걸었다";
const centers = {
  양끝: "첫 기록과 마지막 기록의 합은",
  가운데: "기록은 홀수 개이고 시간순으로 한가운데에 있는 수는",
  가운데둘: "기록은 짝수 개이고 시간순으로 한가운데에 있는 두 수의 합은",
};
const ask =
  "전체 거리와 도착까지 걸린 시간을 구하고, 두 값이 하나씩 정해지는 이유를 설명하시오";

function make([
  gap,
  offset,
  mode,
  middle,
  clue,
  amount,
  total,
]: (typeof logs)[number]): ReasoningCase {
  const pair = mode === "가운데" ? middle * 2 : middle;
  const count = (2 * total) / pair;
  const span = count - 1;
  const change =
    clue === "차"
      ? amount
      : clue === "배수"
        ? pair - 2 * (pair / (amount + 1))
        : (span * (pair - amount)) / (span - 1);
  const stride = change / span;
  const last = (pair - change) / 2,
    start = last + change;
  const speed = stride / gap,
    length = start + offset * stride;
  if (
    ![count, speed, last].every(Number.isInteger) ||
    count < 4 ||
    !(last > 0 && last <= stride) ||
    (mode !== "양끝" && Boolean(count % 2) !== (mode === "가운데"))
  ) {
    throw Error("남은 거리 기록의 개수와 마지막 거리를 확인하세요.");
  }
  const time = ratio(length, speed);
  const answer = `전체 거리 ${metres(length)}, 걸린 시간 $${time}$분`;
  const other =
    clue === "차"
      ? `첫 기록은 마지막 기록보다 $${amount}$만큼 크다`
      : clue === "배수"
        ? `첫 기록은 마지막 기록의 $${amount}$배이다`
        : `맨 뒤 두 기록의 합은 $${amount}$이다`;
  const recover =
    clue === "차"
      ? `첫 기록에서 마지막 기록을 빼면 $${amount}$이다. 이 차를 두 기록의 합에서 빼면 마지막 기록의 두 배가 남는다. 따라서 마지막 기록은 $(${pair}-${amount})\\div 2=${last}$이고 첫 기록은 $${last}+${amount}=${start}$이다.`
      : clue === "배수"
        ? `첫 기록이 마지막 기록의 $${amount}$배이므로 두 기록의 합은 마지막 기록의 $${amount}+1=${amount + 1}$배이다. 따라서 마지막 기록은 $${pair}\\div ${amount + 1}=${last}$이고 첫 기록은 $${last}\\times ${amount}=${start}$이다.`
        : `첫 기록과 마지막 기록의 합에서 맨 뒤 두 기록의 합을 빼면 첫 기록과 끝에서 두 번째 기록의 차가 남는다. 그 차는 $${pair}-${amount}=${pair - amount}$이고, 그 사이에는 기록 간격이 $${count}-2=${count - 2}$개 있다.`;
  const verify =
    clue === "차"
      ? `$${start}-${last}=${amount}$`
      : clue === "배수"
        ? `$${last}\\times ${amount}=${start}$`
        : `$${last + stride}+${last}=${amount}$`;
  const items = Array.from({ length: count }, (_, i) => start - i * stride);
  const checkMiddle =
    mode === "가운데"
      ? `가운데 한 수는 $${middle}$`
      : mode === "가운데둘"
        ? `가운데 두 수의 합은 $${items[count / 2 - 1]}+${items[count / 2]}=${middle}$`
        : `양 끝의 합은 $${start}+${last}=${middle}$`;
  const where = offset
    ? `첫 기록은 출발 후 $${gap}$분에 적었으므로 그 전에 걸은 거리까지 더해야 한다. 전체 거리는 $${start}+${stride}=${length}$이다.`
    : `출발 순간에 처음 적었으므로 첫 기록 $${start}$가 바로 전체 거리이다.`;
  return {
    parameters: { gap, offset, mode, middle, clue, amount, total },
    branch: { 차: "양 끝의 차", 배수: "양 끝의 배수", 뒤합: "뒤의 두 기록" }[
      clue
    ],
    content: `${intro}. ${offset ? `출발한 지 $${gap}$분 후부터 같은 시간 간격으로` : `출발 순간부터 $${gap}$분 간격으로`} 도착 직전까지 남은 거리를 $\\mathrm{m}$ 단위로 적되 도착 순간에는 적지 않았다. 적은 수의 합은 $${total}$이다. ${centers[mode]} $${middle}$이다. ${other}. ${ask}.`,
    answer,
    steps: [
      `출발 후 $t$분까지 걸은 거리는 분속에 $t$를 곱한 값이다. 전체 거리에서 이 값을 빼면 남은 거리가 되므로, 기록할 때마다 같은 거리만큼 줄어든다. 길이의 단위는 $\\mathrm{m}$로 둔다.`,
      `첫 기록과 마지막 기록을 짝지은 뒤 양쪽에서 한 칸씩 안으로 옮기면, 앞의 수가 줄어든 만큼 뒤의 수가 늘어난다. 따라서 이렇게 짝지은 두 수의 합은 항상 같다. 가운데 한 수가 남으면 그 수를 자신과 짝지을 수 있다.`,
      `${mode === "가운데" ? `가운데 수를 두 번 더한 $${middle}\\times 2=${pair}$가` : `${mode === "가운데둘" ? "가운데 두 수" : "양 끝 두 수"}의 합 $${middle}$이`} 한 쌍의 합이다. 원래 기록 밑에 순서를 거꾸로 한 기록을 놓고 위아래로 더하면 각 칸의 합이 모두 $${pair}$이다.`,
      `두 줄 전체의 합은 $${total}\\times 2=${2 * total}$이다. 따라서 기록은 $${2 * total}\\div ${pair}=${count}$개이고, 첫 기록부터 마지막 기록까지 간격은 $${count}-1=${span}$개이다.`,
      recover,
      clue === "뒤합"
        ? `한 간격에 줄어드는 거리는 $${pair - amount}\\div ${count - 2}=${stride}$이다. 맨 뒤 두 기록의 합에서 이 차를 빼면 마지막 기록의 두 배이므로 마지막 기록은 $(${amount}-${stride})\\div 2=${last}$이다. 첫 기록은 $${pair}-${last}=${start}$이다.`
        : `첫 기록부터 마지막 기록까지 $${start}-${last}=${change}$만큼 줄었으므로 한 간격에 줄어든 거리는 $${change}\\div ${span}=${stride}$이다.`,
      `$${gap}$분에 $${stride}$만큼 걸었으므로 분속은 $${stride}\\div ${gap}=${speed}$이다. ${where} 따라서 걸린 시간은 $${length}\\div ${speed}=${time}$분이다.`,
      `실제로 전체 거리에서 출발 후 $t$분 동안 간 거리를 뺀 식은 $${length}-${speed}t$이다. $t=${offset * gap}$부터 $${gap}$분 간격으로 대입하면 ${items.map((x) => `$${x}$`).join(", ")}이다. ${checkMiddle}이고 ${verify}이므로 두 단서가 맞는다. 합도 $${items.join("+")}=${total}$이다.`,
      `마지막 기록을 적은 시각은 출발 후 $${span + offset}\\times ${gap}=${(span + offset) * gap}$분이다. 이때 $${last}>0$이고 $${last}${last === stride ? "=" : "<"}${stride}$이므로 ${last === stride ? "바로 다음 기록 시각에 도착한다. 도착 순간은 기록하지 않는다" : "다음 기록 시각 전에 도착한다"}. 더 적을 기록은 없고 각 값이 하나로 정해지므로 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `같은 시간 동안 남은 거리가 같은 양만큼 줄어듦을 이용하여 짝의 합 $${pair}$와 기록 수 $${count}$를 구했다.`,
        `양 끝에서 같은 칸만큼 옮긴 두 기록의 합도 $${pair}$임을 밝혔다.`,
        `평균보다 큰 기록과 작은 기록이 $${ratio(pair, 2)}$에서 같은 거리만큼 떨어짐을 보여 $${total}$을 평균으로 나누었다.`,
        `한 쌍의 합 $${pair}$로 한 줄의 합 $${total}$만 나누고 그 몫을 기록 수로 삼았다.`,
      ),
      mark(
        `${verify}에 해당하는 단서로 한 간격의 이동 거리 $${stride}$와 첫 기록 $${start}$를 구했다.`,
        clue === "뒤합"
          ? `두 합의 차 $${pair - amount}$가 첫 기록부터 끝에서 두 번째까지의 감소량임을 밝혔다.`
          : `양 끝의 합과 ${clue === "차" ? "차" : "배수 관계"}로 마지막 기록 $${last}$를 구했다.`,
        `마지막 기록을 $r$, 한 간격의 이동 거리를 $d$로 두고 $2r+${span}d=${pair}$와 $${clue === "뒤합" ? `2r+d=${amount}` : clue === "차" ? `${span}d=${amount}` : `r+${span}d=${amount}r`}$를 함께 풀었다.`,
        `${clue === "뒤합" ? "맨 뒤 두 기록의 합을 뺀 값" : "양 끝 기록의 차"}을 $${clue === "뒤합" ? count - 2 : span}$ 대신 기록 수 $${count}$로 나누었다.`,
      ),
      mark(
        `첫 기록의 시각과 분속 $${speed}$를 반영하여 전체 거리와 걸린 시간을 구하고 마지막 $${last}$ 이후의 기록이 없음을 확인했다.`,
        `한 간격의 이동 거리 $${stride}$에서 분속 $${speed}$를 구했다.`,
        `마지막 기록까지의 $${(span + offset) * gap}$분에 남은 길을 걷는 $${ratio(last, speed)}$분을 더한 뒤 분속을 곱해 전체 거리를 구했다.`,
        offset
          ? `처음 $${gap}$분 동안 간 $${stride}$를 빼고 첫 기록 $${start}$를 전체 거리로 삼았다.`
          : `마지막에 $${last}$가 남았는데도 마지막 기록 시각인 $${span * gap}$분에 도착했다고 보았다.`,
      ),
    ],
  };
}

export const distanceLog = medium({
  id: "reasoning-m2-context-distance-log",
  section: applicationSection,
  title: "목적지까지 남은 거리의 기록",
  insight:
    "일정한 간격으로 적은 남은 거리를 양쪽에서 짝지어 기록 수를 먼저 알아내고, 첫 기록 시각과 마지막에 남은 거리까지 구별해야 한다.",
  cases: logs.map(make),
  solve(content, figure) {
    const [, [timing], [sum], [center, value], [detail]] = read(
      content,
      figure,
      intro,
      /(출발 순간부터 \$[1-9]\$분 간격으로|출발한 지 \$[1-9]\$분 후부터 같은 시간 간격으로) 도착 직전까지 남은 거리를 \$\\mathrm\{m\}\$ 단위로 적되 도착 순간에는 적지 않았다/,
      /적은 수의 합은 \$([1-9]\d{0,4})\$이다/,
      /(첫 기록과 마지막 기록의 합은|기록은 홀수 개이고 시간순으로 한가운데에 있는 수는|기록은 짝수 개이고 시간순으로 한가운데에 있는 두 수의 합은) \$([1-9]\d{0,3})\$이다/,
      /(첫 기록은 마지막 기록보다 \$[1-9]\d{0,3}\$만큼 크다|첫 기록은 마지막 기록의 \$[1-9]\d{0,3}\$배이다|맨 뒤 두 기록의 합은 \$[1-9]\d{0,3}\$이다)/,
      ask,
    );
    const minutes = Number(timing.match(/\d+/)![0]),
      late = timing.startsWith("출발한 지");
    const single = center.startsWith("기록은 홀수"),
      two = center.endsWith("두 수의 합은");
    const n = (Number(sum) * (single ? 1 : 2)) / Number(value);
    if (!Number.isInteger(n) || n < 2 || (single && !(n % 2)) || (two && n % 2))
      throw Error("기록의 가운데와 개수가 맞지 않습니다.");
    // Accumulate the sum of distances D-i*s. The last observation supplies
    // a second equation p*D + q*s = z. Work in multiples of the determinant.
    const index = (i: number) => i + Number(late);
    let weight = 0;
    for (let i = 0; i < n; i++) weight += index(i);
    const k = Number(detail.match(/\d+/)![0]);
    const [p, q, z] = detail.startsWith("맨 뒤")
      ? [2, -index(n - 2) - index(n - 1), k]
      : detail.endsWith("배이다")
        ? [1 - k, k * index(n - 1) - index(0), 0]
        : [0, index(n - 1) - index(0), k];
    const den = n * q + p * weight,
      distance = Number(sum) * q + z * weight,
      moved = n * z - Number(sum) * p;
    if (!den || moved / den <= 0) throw Error("걸은 거리가 정해지지 않습니다.");
    const at = (i: number) => distance - moved * index(i);
    if (
      at(n - 1) / den <= 0 ||
      at(n) / den > 0 ||
      (single
        ? at((n - 1) / 2)
        : two
          ? at(n / 2 - 1) + at(n / 2)
          : at(0) + at(n - 1)) !==
        Number(value) * den
    )
      throw Error("마지막 기록이 맞지 않습니다.");
    return `전체 거리 ${metres(ratio(distance, den))}, 걸린 시간 $${ratio(minutes * distance, moved)}$분`;
  },
});
