import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Show = [
  ticks: number,
  shown: number,
  song: number,
  dance: number,
  music: number,
];
const names = ["연극", "노래", "춤", "연주", "마술"];
const group = (ids: number[]) => `(${ids.map((i) => names[i]).join(", ")})`;
function combinations(parts: number[][]) {
  return parts
    .slice()
    .sort(
      (a, b) => a.length - b.length || Number(a.join("")) - Number(b.join("")),
    )
    .map(group)
    .join(", ");
}

function show(
  combined: boolean,
  [ticks, shown, song, dance, music]: Show,
): ReasoningCase {
  const play = combined ? shown - song : shown;
  const tick = 100 / ticks;
  const danceRate = tick * dance,
    musicRate = tick * music;
  const known = play + song + danceRate + musicRate;
  const magic = 100 - known;
  const rates = [play, song, danceRate, musicRate, magic];
  const ids = [0, 1, 2, 3, 4];
  const large = ids.filter((i) => rates[i] >= 25);
  const pairs: number[][] = [];
  const trials = large.map((i) => {
    const target = 50 - rates[i];
    const partners = ids.filter((j) => j !== i && rates[j] === target);
    for (const j of partners) {
      if (rates[i] === 25 && j < i) continue;
      pairs.push([i, j].sort((a, b) => a - b));
    }
    return `${names[i]} 조각과 짝을 이루려면 $50\\%-${rates[i]}\\%=${target}\\%$가 필요하다. ${partners.length ? `이 비율인 다른 조각은 ${partners.map((j) => names[j]).join(", ")}이다.` : "나머지 조각 중에는 이 비율인 조각이 없다."}`;
  });
  const sides = pairs.map((pair) => {
    const others = ids.filter((i) => !pair.includes(i));
    return { pair, others, chosen: pair.includes(0) ? pair : others };
  });
  const choices = sides.map((s) => s.chosen);
  const sizes = new Set(choices.map((p) => p.length));
  const answer = `마술 $${magic}\\%$, 연극이 있는 쪽의 묶음 ${combinations(choices)}`;
  const addition = (set: number[]) =>
    `$${set.map((i) => rates[i] + "\\%").join("+")}=50\\%$`;
  return {
    parameters: { ticks, combined, shown, song, dance, music },
    branch:
      (combined ? "합에서 연극 비율을 찾아 " : "연극 비율을 바로 써서 ") +
      (sizes.size === 2
        ? "두 쪽 모두 가능"
        : sizes.has(2)
          ? "두 조각 쪽만 가능"
          : "세 조각 쪽만 가능"),
    content: `발표회 공연 시간을 연극, 노래, 춤, 연주, 마술로 나누어 원그래프를 그렸다. 원 둘레를 똑같이 $${ticks}$칸으로 나누고 모든 경계를 눈금에 맞췄다. ${combined ? "연극과 노래를 합하면" : "연극은"} $${shown}\\%$, 노래는 $${song}\\%$이고 춤은 $${dance}$칸, 연주는 $${music}$칸을 차지한다.\n\n다섯 조각을 따로 오려 순서를 바꿔도 된다. 조각을 더 자르지 않고 두 반원을 만들려고 한다. 반원 안에서 순서만 다른 것은 같은 경우로 본다. 마술의 백분율을 구하시오. 연극이 있는 반원에 들어갈 조각들을 경우별로 모두 쓰고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `한 반원은 원의 반이므로 전체의 $100\\%\\div2=50\\%$이다. 조각의 크기를 비교하려면 칸 수도 백분율로 바꾸어야 한다. 눈금 한 칸은 $100\\%\\div${ticks}=${tick}\\%$이다.`,
      ...(combined
        ? [
            `연극과 노래를 합한 비율에서 노래의 비율을 빼면 연극은 $${shown}\\%-${song}\\%=${play}\\%$이다.`,
          ]
        : []),
      `춤은 $${tick}\\%\\times${dance}=${danceRate}\\%$, 연주는 $${tick}\\%\\times${music}=${musicRate}\\%$이다. 네 조각의 합은 $${play}\\%+${song}\\%+${danceRate}\\%+${musicRate}\\%=${known}\\%$이므로 마술은 $100\\%-${known}\\%=${magic}\\%$이다.`,
      `어느 한 조각도 $50\\%$에 이르지 못하므로 양쪽에 적어도 두 조각씩 필요하다. 모두 다섯 조각이라 한쪽은 두 조각, 다른 쪽은 세 조각이다. 따라서 합이 $50\\%$인 두 조각을 모두 찾으면 된다.`,
      `두 조각이 모두 $25\\%$보다 작으면 합이 $50\\%$보다 작다. 그러므로 $25\\%$ 이상인 ${large.map((i) => names[i]).join(", ")} 조각을 하나씩 골라 짝을 찾는다.`,
      ...trials,
      ...sides.map(
        ({ pair, others, chosen }) =>
          `${group(pair)}의 합은 ${addition(pair)}이고 남은 ${group(others)}의 합도 ${addition(others)}이다. 따라서 실제로 두 반원을 만들 수 있고 연극이 있는 쪽은 ${group(chosen)}이다.`,
      ),
      `각 반원 안에서 순서를 바꾸어도 묶음은 같다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${combined ? `연극과 노래의 합에서 노래를 빼 연극이 $${play}\\%$임을 구하고, ` : ""}한 칸이 $${tick}\\%$임을 이용하여 춤과 연주의 비율을 구한 다음 마술의 비율을 전체에서 뺄셈으로 찾는다.`,
        `원 전체가 $${ticks}$칸이므로 한 칸이 $${tick}\\%$임을 구한다.`,
        `연극과 노래를 각각 $${play / tick}$칸, $${song / tick}$칸으로 바꾸어 남은 $${magic / tick}$칸을 백분율로 나타낸다.`,
        `춤의 $${dance}$칸을 그대로 $${dance}\\%$로 읽는다.`,
      ),
      mark(
        `두 조각과 세 조각으로 나뉘는 이유를 설명하고 $25\\%$ 이상인 조각에서 출발해 가능한 짝 ${combinations(pairs)}을 빠짐없이 찾는다.`,
        `한 반원은 $50\\%$이므로 ${names[large[0]]} 조각과 짝이 되려면 $${50 - rates[large[0]]}\\%$가 더 필요함을 구한다.`,
        `각 반원에 $${ticks / 2}$칸이 들어가도록 연극과 합칠 다른 조각을 한 개, 두 개씩 골라 모두 확인한다.`,
        `연극이 반드시 ${sizes.has(3) ? "두" : "세"} 조각 쪽에 있어야 한다고 단정한다.`,
      ),
      mark(
        `각 짝과 남은 조각이 모두 반원을 이루는지 확인하고 연극이 든 쪽을 골라 묶음을 정확히 정리한다.`,
        `${group(sides[0].pair)}의 합이 $50\\%$임을 확인하지만 남은 세 조각은 확인하지 않는다.`,
        `찾은 묶음과 그 밖의 조각을 원의 눈금에 차례로 놓아 각각 $${ticks / 2}$칸을 채우는지 확인한다.`,
        `${group(sides[0].chosen)}에서 순서만 뒤바꾼 경우를 새 묶음으로 센다.`,
      ),
    ],
  };
}

// Alternate individual and combined rates as well as the kinds of halves.
const performances: [basis: "연극" | "연극과 노래", ...Show][] = [
  ["연극", 40, 30, 10, 8, 7],
  ["연극과 노래", 40, 45, 35, 6, 7],
  ["연극", 40, 10, 40, 4, 5],
  ["연극과 노래", 50, 30, 10, 9, 15],
  ["연극", 20, 15, 40, 3, 4],
  ["연극과 노래", 50, 50, 38, 2, 6],
  ["연극", 40, 35, 15, 6, 11],
  ["연극과 노래", 50, 36, 22, 13, 14],
  ["연극", 50, 18, 32, 10, 6],
  ["연극과 노래", 20, 45, 15, 2, 5],
  ["연극", 20, 20, 20, 3, 7],
  ["연극과 노래", 50, 20, 10, 18, 2],
  ["연극", 50, 28, 16, 11, 6],
  ["연극과 노래", 20, 40, 30, 2, 7],
  ["연극", 40, 20, 20, 12, 3],
  ["연극과 노래", 20, 60, 25, 3, 3],
  ["연극", 50, 12, 34, 4, 2],
  ["연극과 노래", 50, 42, 26, 8, 4],
];

export const semicirclesFamily = sixth({
  id: "reasoning-g6-semicircle-groups",
  section: "1-5-4 원그래프로 나타내기",
  title: "원그래프의 조각으로 두 반원 만들기",
  insight:
    "눈금 수와 백분율을 한 가지 기준으로 바꾼 뒤, 다섯 조각을 반씩 나눌 때 두 조각인 쪽을 먼저 찾으면 세 조각인 쪽도 정해진다는 점을 이용한다.",
  cases: performances.map(([basis, ...row]) =>
    show(basis === "연극과 노래", row),
  ),
  solve(content, figure) {
    const [total, label, given, song, dance, music] = readPrompt(
      content,
      /^발표회 공연 시간을 연극, 노래, 춤, 연주, 마술로 나누어 원그래프를 그렸다\. 원 둘레를 똑같이 \$([1-9]\d{1,2})\$칸으로 나누고 모든 경계를 눈금에 맞췄다\. (연극과 노래를 합하면|연극은) \$([1-9]\d?)\\%\$, 노래는 \$([1-9]\d?)\\%\$이고 춤은 \$([1-9]\d?)\$칸, 연주는 \$([1-9]\d?)\$칸을 차지한다\.\n\n다섯 조각을 따로 오려 순서를 바꿔도 된다\. 조각을 더 자르지 않고 두 반원을 만들려고 한다\. 반원 안에서 순서만 다른 것은 같은 경우로 본다\. 마술의 백분율을 구하시오\. 연극이 있는 반원에 들어갈 조각들을 경우별로 모두 쓰고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    const [n, p, s, d, m] = [total, given, song, dance, music].map(Number);
    // Count grid intervals for every subset containing the play, with no
    // assumption about the number of pieces in either semicircle.
    const cells = [(n * p) / 100, (n * s) / 100, d, m];
    if (label === "연극과 노래를 합하면") cells[0] -= cells[1];
    const last = n - cells.reduce((sum, v) => sum + v, 0);
    if (!cells.every((x) => Number.isInteger(x) && x > 0) || last < 1)
      throw Error("눈금에 맞게 나눌 수 없습니다.");
    cells.push(last);
    const matches: number[][] = [];
    for (let mask = 1; mask < 32; mask += 2) {
      const selected = cells.map((_, i) => i).filter((i) => mask & (1 << i));
      if (2 * selected.reduce((sum, i) => sum + cells[i], 0) === n)
        matches.push(selected);
    }
    if (!matches.length) throw Error("반원을 만들 수 없습니다.");
    return `마술 $${(last * 100) / n}\\%$, 연극이 있는 쪽의 묶음 ${combinations(matches)}`;
  },
});
