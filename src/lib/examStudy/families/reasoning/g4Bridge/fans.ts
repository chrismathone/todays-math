import { degrees as deg, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Fan = readonly [
  red: number,
  blue: number,
  redApex: number,
  clue: "꼭지각" | "밑각" | "크다" | "작다",
  measure: number,
  space: "없음" | "꼭지각" | "밑각",
];
const fans: readonly Fan[] = [
  [3, 2, 100, "꼭지각", 120, "없음"],
  [2, 2, 140, "밑각", 40, "없음"],
  [2, 3, 120, "크다", 60, "없음"],
  [4, 3, 30, "작다", 60, "없음"],
  [2, 3, 36, "꼭지각", 72, "꼭지각"],
  [3, 5, 20, "밑각", 20, "꼭지각"],
  [2, 3, 40, "크다", 60, "꼭지각"],
  [4, 2, 40, "작다", 60, "꼭지각"],
  [2, 2, 84, "꼭지각", 108, "밑각"],
  [3, 2, 100, "밑각", 70, "밑각"],
  [3, 3, 90, "크다", 90, "밑각"],
  [3, 3, 36, "작다", 54, "밑각"],
];

function fromApex(color: string, vertex: number) {
  return `${color} 조각에서 두 밑각의 합은 $180^\\circ-${vertex}^\\circ=${180 - vertex}^\\circ$이므로 한 밑각은 $${180 - vertex}^\\circ\\div2=${(180 - vertex) / 2}^\\circ$이다.`;
}
function fan([red, blue, redApex, clue, measure, space]: Fan): ReasoningCase {
  const redBase = (180 - redApex) / 2;
  const larger = clue === "크다";
  const given =
    clue === "꼭지각" || clue === "밑각"
      ? `${clue}은 ${deg(measure)}이다`
      : `꼭지각은 한 밑각보다 ${deg(measure)} ${clue}`;
  const blueBase =
    clue === "꼭지각"
      ? (180 - measure) / 2
      : clue === "밑각"
        ? measure
        : (180 + (larger ? -measure : measure)) / 3;
  const blueApex = 180 - 2 * blueBase;
  const reason =
    clue === "꼭지각"
      ? fromApex("파란", blueApex)
      : clue === "밑각"
        ? `파란 조각은 두 밑각의 합이 $${measure}^\\circ+${measure}^\\circ=${2 * measure}^\\circ$이므로 꼭지각은 $180^\\circ-${2 * measure}^\\circ=${blueApex}^\\circ$이다.`
        : `파란 조각의 꼭지각${larger ? "에서" : "에"} ${deg(measure)}를 ${larger ? "빼면" : "더하면"} 세 각의 크기가 모두 밑각과 같아진다. 그 합은 $180^\\circ${larger ? "-" : "+"}${measure}^\\circ=${3 * blueBase}^\\circ$이다. 한 밑각은 $${3 * blueBase}^\\circ\\div3=${blueBase}^\\circ$이고 꼭지각은 $${blueBase}^\\circ${larger ? "+" : "-"}${measure}^\\circ=${blueApex}^\\circ$이다.`;
  const gap = space === "없음" ? 0 : space === "꼭지각" ? redApex : redBase;
  const target = 360 - gap;
  const minA = Math.min(redBase, redApex),
    minB = Math.min(blueBase, blueApex);
  const stepA = Math.abs(redApex - redBase),
    stepB = Math.abs(blueApex - blueBase);
  const least = red * minA + blue * minB,
    needed = target - least;
  const trials = range(0, Math.min(red, Math.floor(needed / stepA))).map(
    (x) => {
      const rest = needed - stepA * x;
      const y = Math.floor(rest / stepB);
      const start =
        x === 0
          ? `빨간 조각을 모두 작은 각으로 두면 파란 쪽에서 ${deg(needed)}를 더 채워야 한다.`
          : `빨간 조각 $${x}$장에서 큰 각을 고르면 $${stepA}^\\circ\\times${x}=${x * stepA}^\\circ$ 늘어난다. 더 필요한 각도는 $${needed}^\\circ-${x * stepA}^\\circ=${rest}^\\circ$이다.`;
      if (rest > blue * stepB)
        return {
          x,
          text: `${start} 파란 조각을 모두 바꾸어도 $${stepB}^\\circ\\times${blue}=${stepB * blue}^\\circ$뿐이므로 모자란다.`,
        };
      if (rest % stepB)
        return {
          x,
          text: `${start} 파란 조각 $${y}$장은 $${stepB}^\\circ\\times${y}=${stepB * y}^\\circ$로 모자라고 $${y + 1}$장은 $${stepB}^\\circ\\times${y + 1}=${stepB * (y + 1)}^\\circ$로 넘으므로 불가능하다.`,
        };
      const r = redApex > redBase ? x : red - x,
        b = blueApex > blueBase ? y : blue - y;
      const apexCount = (count: number, replaced: number, isBig: boolean) =>
        isBig
          ? `$${replaced}$장`
          : `$${count}-${replaced}=${count - replaced}$장`;
      const totalRed = r * redApex + (red - r) * redBase,
        totalBlue = b * blueApex + (blue - b) * blueBase;
      check(totalRed + totalBlue === target);
      return {
        x,
        text: `${start} ${y === 0 ? "이미 필요한 각도를 모두 채웠으므로 파란 조각은 모두 작은 각으로 둔다." : `$${rest}^\\circ\\div${stepB}^\\circ=${y}$이므로 파란 조각 $${y}$장을 바꾸면 된다.`} 꼭지각을 모은 조각은 빨간색 ${apexCount(red, x, redApex > redBase)}, 파란색 ${apexCount(blue, y, blueApex > blueBase)}이다.`,
        match: {
          r,
          b,
          pair: `$(${r}, ${b})$`,
          proof: `꼭지각을 빨간색 $${r}$장, 파란색 $${b}$장에서 고르면 빨간 쪽은 $${redApex}^\\circ\\times${r}+${redBase}^\\circ\\times${red - r}=${totalRed}^\\circ$, 파란 쪽은 $${blueApex}^\\circ\\times${b}+${blueBase}^\\circ\\times${blue - b}=${totalBlue}^\\circ$이다. ${gap ? "빈 각까지 더하면" : "더하면"} $${totalRed}^\\circ+${totalBlue}^\\circ${gap ? `+${gap}^\\circ` : ""}=360^\\circ$가 된다.`,
        },
      };
    },
  );
  const max = trials.at(-1)!.x;
  const matches = trials
    .flatMap((t) => (t.match ? [t.match] : []))
    .sort((s, t) => s.r - t.r);
  check(matches.length >= 2 && trials.length > matches.length);
  const mistake = matches.find((v) => v.r !== red - v.r)!;
  const answer = matches.map((v) => v.pair).join(", ");
  const redBig = redApex > redBase,
    blueBig = blueApex > blueBase;
  const blank = gap
    ? `빨간 조각의 ${space} 하나만큼의 빈틈만 남았다`
    : "빈틈이 없었다";
  return {
    parameters: { red, blue, redApex, clue, measure, space },
    branch:
      redBig && blueBig
        ? "두 색 모두 꼭지각이 큼"
        : !redBig && !blueBig
          ? "두 색 모두 밑각이 큼"
          : "한 색만 꼭지각이 큼",
    content: `이등변삼각형 모양의 종이 조각이 빨간색 $${red}$장, 파란색 $${blue}$장 있다. 길이가 같은 두 변 사이의 각을 꼭지각, 나머지 두 각을 밑각이라 한다. 빨간 조각의 꼭지각은 ${deg(redApex)}이고 파란 조각의 ${given}.\n\n모든 조각에서 꼭짓점을 하나씩 골라 한 점에 모았다. 조각을 겹치지 않게 놓았더니 그 점 둘레에 ${blank}. 꼭지각을 모은 조각 수를 빨간색, 파란색 순서로 짝지어 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `한 조각에서 고를 수 있는 각의 크기를 먼저 구한다. 길이가 같은 두 변과 마주 보는 두 밑각의 크기는 서로 같고 세 각의 합은 ${deg(180)}이다. ${fromApex("빨간", redApex)}`,
      reason,
      gap
        ? `한 점 둘레는 ${deg(360)}이고 빨간 조각의 ${space}만큼 비었으므로 모은 각의 합은 $360^\\circ-${gap}^\\circ=${target}^\\circ$이어야 한다.`
        : `한 점 둘레를 가득 채워야 하므로 모은 각의 합은 ${deg(360)}이어야 한다.`,
      `두 밑각이 같으므로 한 조각에서 고를 수 있는 크기는 두 가지뿐이다. 작은 각만 모은 뒤 색깔마다 몇 장을 큰 각으로 바꾸는지 따지면 빠짐없이 셀 수 있다. 빨간색은 ${redBig ? "밑각" : "꼭지각"}, 파란색은 ${blueBig ? "밑각" : "꼭지각"}이 더 작다. 그 합은 $${minA}^\\circ\\times${red}+${minB}^\\circ\\times${blue}=${least}^\\circ$이다.`,
      `더 필요한 크기는 $${target}^\\circ-${least}^\\circ=${needed}^\\circ$이다. 한 장을 큰 각으로 바꿀 때 빨간색은 $${minA + stepA}^\\circ-${minA}^\\circ=${stepA}^\\circ$, 파란색은 $${minB + stepB}^\\circ-${minB}^\\circ=${stepB}^\\circ$씩 늘어난다.`,
      max === red
        ? `빨간 조각은 $${red}$장뿐이므로 큰 각으로 바꿀 수 있는 것은 $0$장부터 $${red}$장까지이다.`
        : `빨간 조각을 $${max + 1}$장만 바꾸어도 $${stepA}^\\circ\\times${max + 1}=${stepA * (max + 1)}^\\circ$ 늘어 $${needed}^\\circ$를 넘는다. 따라서 $0$장부터 $${max}$장까지만 살핀다.`,
      ...trials.map((t) => t.text),
      ...matches.map((t) => t.proof),
      "고른 꼭짓점을 한 점에 놓고 바로 앞 조각의 변을 따라 다음 조각의 변을 맞대면 된다. 서로 맞댄 두 변의 길이가 달라도 각 조각은 고른 각 안쪽에만 놓이므로 겹치지 않는다.",
      `따라서 꼭지각을 모은 조각 수의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 밑각이 같은 이유를 밝히고 빨간색의 ${deg(redBase)}와 파란색의 ${deg(blueBase)}를 비롯한 각의 크기와 필요한 합 ${deg(target)}를 구한다.`,
        `빨간 조각에서 밑각 하나를 ${deg(redBase)}로 구한다.`,
        `빨간 조각과 파란 조각의 세 각을 각각 반 바퀴로 나타내어 빨간색의 두 밑각 ${deg(redBase)}씩과 파란색의 꼭지각 ${deg(blueApex)}, 밑각 ${deg(blueBase)}를 찾아낸다.`,
        `두 밑각의 합인 ${deg(2 * redBase)}를 한 밑각의 크기로 쓴다.`,
      ),
      mark(
        `작은 각만 모은 ${deg(least)}에서 ${deg(stepA)}와 ${deg(stepB)}씩 늘려 필요한 ${deg(needed)}를 만드는 방법을 빠짐없이 구한다.`,
        `큰 각으로 한 장을 바꿀 때 빨간색은 ${deg(stepA)}, 파란색은 ${deg(stepB)} 늘어남을 보인다.`,
        `큰 각만 모은 뒤 한 장씩 작은 각으로 바꾸어 합이 ${deg(target)}가 되는 곳을 찾는다.`,
        `빨간 조각을 큰 각으로 바꿀 때 작은 각 ${deg(minA)}를 빼지 않고 ${deg(minA + stepA)}를 그대로 더한다.`,
      ),
      mark(
        `큰 각이 어느 각인지 색별로 구별하고 ${answer}에서 실제로 합을 맞추어 조각을 놓을 수 있음을 보인다.`,
        `${matches[0].pair}에서 모은 각의 합을 확인했으나 다른 짝을 놓친다.`,
        `빨간 조각을 꼭지각으로 놓는 수를 $0$장부터 $${red}$장까지 정해 남은 각도에 맞게 파란 조각을 놓아 본다.`,
        `빨간 조각에서 꼭지각을 고른 $${mistake.r}$장 대신 밑각을 고른 $${red - mistake.r}$장을 센다.`,
      ),
    ],
  };
}

export const fansFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-fans",
  grade: "초4",
  section: "2-2-2 이등변삼각형의 성질",
  title: "두 색의 이등변삼각형으로 한 점 둘러싸기",
  difficulty: "심화상",
  insight:
    "각 색의 밑각과 꼭지각 중 작은 것을 구한 뒤 한 장을 바꿀 때 달라지는 각의 크기를 이용한다. 각도뿐 아니라 가진 조각 수와 실제 배치 가능성도 살핀다.",
  cases: fans.map(fan),
  solve(content, figure) {
    const [r, b, a, known, value, delta, way, missing] = read(
      content,
      /^이등변삼각형 모양의 종이 조각이 빨간색 \$([1-9])\$장, 파란색 \$([1-9])\$장 있다\. 길이가 같은 두 변 사이의 각을 꼭지각, 나머지 두 각을 밑각이라 한다\. 빨간 조각의 꼭지각은 \$([1-9]\d{0,2})\^\\circ\$이고 파란 조각의 (?:(꼭지각|밑각)은 \$([1-9]\d{0,2})\^\\circ\$이다|꼭지각은 한 밑각보다 \$([1-9]\d{0,2})\^\\circ\$ (크다|작다))\.\n\n모든 조각에서 꼭짓점을 하나씩 골라 한 점에 모았다\. 조각을 겹치지 않게 놓았더니 그 점 둘레에 (?:빨간 조각의 (꼭지각|밑각) 하나만큼의 빈틈만 남았다|빈틈이 없었다)\. 꼭지각을 모은 조각 수를 빨간색, 파란색 순서로 짝지어 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    // Trial all angles in sixths of a degree: the givens can only
    // introduce halves (two equal bases) or thirds (difference clue).
    const red = Number(a) * 6,
      base = (1080 - red) / 2;
    check(base > 0 && base !== red);
    const left = missing === "밑각" ? base : missing === "꼭지각" ? red : 0;
    const results: string[] = [];
    for (let y = 1; y < 540; y++) {
      const x = 1080 - y - y;
      if (x === y) continue;
      if (
        known
          ? (known === "밑각" ? y : x) !== Number(value) * 6
          : x - y !== (way === "크다" ? 6 : -6) * Number(delta)
      )
        continue;
      for (let i = 0; i <= +r; i++)
        for (let j = 0; j <= +b; j++) {
          let sum = left;
          for (let p = 0; p < +r; p++) sum += p < i ? red : base;
          for (let p = 0; p < +b; p++) sum += p < j ? x : y;
          if (sum === 2160) results.push(`$(${i}, ${j})$`);
        }
    }
    check(results.length);
    return results.join(", ");
  },
};
