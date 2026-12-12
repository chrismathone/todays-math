import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";
import { printed } from "../g6Depth/print";
import { reduced } from "../g6Depth/measures";

type Log = [pineFirst: number, moonFirst: number, pineNext: number];
const logs: Log[] = [
  [14, 22, 21],
  [15, 20, 27],
  [12, 24, 15],
  [16, 22, 28],
  [9, 10, 33],
  [15, 18, 39],
  [18, 15, 36],
  [19, 17, 57],
  [16, 12, 28],
  [24, 14, 32],
  [28, 13, 35],
  [24, 19, 44],
];

const people = (ns: number[]) => ns.map((n) => `$${n}$명`).join(", ");

function compare([a, b, c]: Log): ReasoningCase {
  const gain = c - a,
    byGain = b + gain,
    byScale = reduced(b * c, a);
  const lowerGain = a < b,
    exact = (b * c) % a === 0;
  const scale = reduced(c, a);
  const low = lowerGain ? byGain + 1 : Math.floor((b * c) / a) + 1;
  const high = lowerGain ? Math.ceil((b * c) / a) - 1 : byGain - 1;
  const greaterGain = lowerGain ? "달" : "솔";
  const greaterScale = lowerGain ? "솔" : "달";
  const list = people(range(low, high));
  const answer = `늘어난 인원이 더 많은 곳은 ${greaterGain} 전시실, 첫날의 몇 배인지 나타낸 수가 더 큰 곳은 ${greaterScale} 전시실, 달 전시실의 둘째 날 관람객 수는 ${list}`;
  const boundary = exact
    ? `$${byScale}$명일 때에는 두 몫이 같으므로 이 수도 뺀다.`
    : `$${Math.floor((b * c) / a)}<${byScale}<${Math.ceil((b * c) / a)}$이고 관람객 수는 자연수이므로 이 몫이 정확히 같아질 수는 없다.`;
  return printed({
    parameters: { pineFirst: a, moonFirst: b, pineNext: c },
    branch: `${lowerGain ? "늘어난 인원이 같은 쪽" : "몫이 같은 쪽"}이 아래이고 ${exact ? "두 동점" : "한 동점"}`,
    content: `첫날 관람객은 솔 전시실이 $${a}$명, 달 전시실이 $${b}$명이고 둘째 날 솔 전시실은 $${c}$명이다. 첫날보다 둘째 날에 관람객이 더 많이 늘어난 곳과 둘째 날 관람객이 첫날의 몇 배인지 나타낸 수가 더 큰 곳은 서로 다르다.\n\n각 비교에서 더 큰 쪽을 밝히고 달 전시실의 둘째 날 관람객 수로 가능한 값을 모두 구하시오. 다른 값이 될 수 없는 까닭도 설명하시오.`,
    answer,
    steps: [
      `달 전시실의 둘째 날 인원이 커질수록 첫날보다 늘어난 인원도, 첫날 인원으로 나눈 몫도 커진다. 따라서 두 비교에서 각각 솔 전시실과 같아지는 수를 찾으면 어느 쪽이 더 큰지 구별할 수 있다.`,
      `솔 전시실은 $${c}-${a}=${gain}$명 늘었다. 달 전시실도 그만큼 늘면 둘째 날에 $${b}+${gain}=${byGain}$명이다. 이 수보다 많아야 늘어난 인원이 솔 전시실보다 많다.`,
      `솔 전시실의 둘째 날 인원은 첫날의 $${c}\\div${a}=${scale}$배이다. 달 전시실에서 같은 몫이 되는 기준은 첫날 인원에 이 몫을 곱한 $${b}\\times${scale}=${b}\\times${c}\\div${a}=${b * c}\\div${a}=${byScale}$이다. 이 수보다 커야 달 전시실의 몫이 더 크다.`,
      `$${lowerGain ? byGain : byScale}<${lowerGain ? byScale : byGain}$이다. 두 수보다 작으면 솔 전시실이 두 비교에서 모두 앞서고, 두 수보다 크면 달 전시실이 모두 앞선다. 늘어난 인원이 같은 $${byGain}$명은 동점이라서 뺀다. ${boundary}`,
      `따라서 두 수 사이에 있는 ${list}만 남는다. 이때 달 전시실의 늘어난 인원은 가장 적게는 $${low}-${b}=${low - b}$명, 가장 많게는 $${high}-${b}=${high - b}$명이다. ${lowerGain ? `$${low - b}>${gain}$` : `$${high - b}<${gain}$`}이므로 ${greaterGain} 전시실에서 더 많이 늘었다.`,
      `달 전시실의 몫은 ${lowerGain ? "가장 커도" : "가장 작아도"} $${lowerGain ? high : low}\\div${b}=${reduced(lowerGain ? high : low, b)}$이다. 분모를 $${a}\\times${b}=${a * b}$로 맞추면 달 전시실의 이 몫은 $\\frac{${lowerGain ? high : low}}{${b}}=\\frac{${(lowerGain ? high : low) * a}}{${a * b}}$이고 솔 전시실의 몫은 $\\frac{${c}}{${a}}=\\frac{${c * b}}{${a * b}}$이다. $${(lowerGain ? high : low) * a}${lowerGain ? "<" : ">"}${c * b}$이므로 ${greaterScale} 전시실의 몫이 더 크다. 남은 수 모두에서 두 비교의 결과가 반대이다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      {
        full: `솔 전시실에서 늘어난 $${gain}$명을 달 전시실의 첫날 인원에 더해 증가 인원이 같은 때를 $${byGain}$명으로 찾는다.`,
        partial: `솔 전시실의 증가 인원 $${gain}$명을 구한다.`,
        alternative: `첫날 두 전시실의 차 $${Math.abs(a - b)}$명이 그대로 유지되도록 솔 전시실의 $${c}$명에서 그 차만큼 ${lowerGain ? "늘린다" : "줄인다"}.`,
        error: `첫날 인원이 $${a}$명과 $${b}$명으로 다른데도 둘째 날 $${c}$명이면 증가 인원도 같다고 본다.`,
      },
      {
        full: `솔 전시실에서 첫날의 몇 배인지 나타낸 수 $${scale}$에 달 전시실의 첫날 인원을 곱해 같은 몫이 되는 수 $${byScale}$를 구한다.`,
        partial: `솔 전시실의 둘째 날 인원을 첫날 인원으로 나누어 $${scale}$배를 얻는다.`,
        alternative: `첫날 인원을 양쪽 모두 $${a * b}$명으로 맞춰 비교하므로 달 전시실의 둘째 날 인원을 $${a}$배 한 수와 $${c * b}$를 비교한다.`,
        error: `달 전시실에도 첫날 $${a}$명을 기준으로 적용하여 몫이 같아지는 수를 $${c}$로 잘못 정한다.`,
      },
      {
        full: `동점과 두 비교의 결과가 같은 경우를 제외하고 ${list}에서 늘어난 인원은 ${greaterGain}, 몫은 ${greaterScale} 전시실이 앞섬을 확인한다.`,
        partial: `$${low}$명일 때 두 비교의 결과가 반대임을 확인한다.`,
        alternative: `달 전시실이 한 비교에서만 앞서도록 두 방향으로 나누어 한쪽은 불가능하고 다른 쪽은 $${low}$명부터 $${high}$명까지 모두 가능함을 보인다.`,
        error: `$${low - 1}$명이나 $${high + 1}$명도 된다며 동점 또는 같은 쪽이 두 번 앞서는 경우를 포함한다.`,
      },
    ],
  });
}

export const visitors: ReasoningFamily = {
  id: "reasoning-g6-reach-visitors",
  grade: "초6",
  difficulty: "심화중",
  section: "1-4-1 두 수 비교하기",
  title: "두 전시실의 관람객 기록",
  insight:
    "첫날 인원이 서로 달라 차로 비교할 때와 배로 비교할 때 순서가 달라질 수 있다. 두 비교에서 각각 같아지는 수가 자연수인지까지 따져야 한다.",
  cases: logs.map(compare),
  solve(content, figure) {
    const [a, b, c] = readPrompt(
      content,
      /^첫날 관람객은 솔 전시실이 \$([1-9]\d?)\$명, 달 전시실이 \$([1-9]\d?)\$명이고 둘째 날 솔 전시실은 \$([1-9]\d?)\$명이다\. 첫날보다 둘째 날에 관람객이 더 많이 늘어난 곳과 둘째 날 관람객이 첫날의 몇 배인지 나타낸 수가 더 큰 곳은 서로 다르다\.\n\n각 비교에서 더 큰 쪽을 밝히고 달 전시실의 둘째 날 관람객 수로 가능한 값을 모두 구하시오\. 다른 값이 될 수 없는 까닭도 설명하시오\.$/,
      figure,
    ).map(Number);
    if (c <= a) throw Error("솔 전시실의 관람객이 늘지 않았습니다.");
    const hits: number[] = [];
    // At and beyond b*(c+1), the moon room wins both comparisons.
    for (let m = 1; m < b * (c + 1); m++) {
      if ((c - a - (m - b)) * (b * c - a * m) < 0) hits.push(m);
    }
    const pine = c - a > requireResults(hits)[0] - b;
    return `늘어난 인원이 더 많은 곳은 ${pine ? "솔" : "달"} 전시실, 첫날의 몇 배인지 나타낸 수가 더 큰 곳은 ${pine ? "달" : "솔"} 전시실, 달 전시실의 둘째 날 관람객 수는 ${people(hits)}`;
  },
};
