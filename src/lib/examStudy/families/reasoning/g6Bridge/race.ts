import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt } from "../upper/shared";
import { reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";

type Race = [
  gap: number,
  denominator: number,
  relativeToRun: boolean,
  measured: "코스" | "달린" | "남은",
  metres: number,
  back: boolean,
  shift: number,
];
const races: Race[] = [
  [1, 5, false, "코스", 80, false, 14],
  [2, 7, false, "코스", 105, true, 45],
  [1, 5, true, "코스", 90, false, 20],
  [1, 7, true, "코스", 112, true, 8],
  [2, 9, false, "달린", 98, false, 35],
  [2, 5, false, "달린", 54, true, 55],
  [1, 6, true, "달린", 108, false, 10],
  [1, 3, true, "달린", 63, true, 37],
  [1, 9, false, "남은", 16, false, 6],
  [3, 8, false, "남은", 45, true, 83],
  [3, 4, true, "남은", 48, false, 52],
  [1, 5, true, "남은", 25, true, 24],
];

const m = (n: number | string) => unitNum(n, "m");
function raceCase([
  p,
  q,
  relativeToRun,
  measured,
  metres,
  back,
  shift,
]: Race): ReasoningCase {
  const base = relativeToRun ? "연우가 달린 거리" : "코스 전체 길이";
  const known = {
    코스: "코스 전체 길이",
    달린: "연우가 달린 거리",
    남은: "연우에게 남은 거리",
  }[measured];
  const move = back ? "민재의 출발선만 뒤로" : "연우의 출발선만 앞으로";
  const fast = relativeToRun ? q + p : q;
  const slow = fast - p;
  const parts = { 코스: fast, 달린: slow, 남은: p }[measured];
  const each = metres / parts;
  const course = fast * each,
    ran = slow * each,
    left = p * each;
  const equal = back ? (course / slow) * fast - course : left;
  const first = shift < equal;
  const winner = first ? "민재" : "연우",
    other = first ? "연우" : "민재";
  const minjae = course + (back ? shift : 0),
    yeonu = course - (back ? 0 : shift);
  const winLength = first ? minjae : yeonu,
    otherLength = first ? yeonu : minjae;
  const winParts = first ? fast : slow,
    otherParts = first ? slow : fast;
  const unit = winLength / winParts;
  const travelled = unit * otherParts;
  const rest = otherLength - travelled;
  const answer = `먼저 도착한 사람은 ${winner}, ${other}에게 남은 거리는 ${m(rest)}, 비율은 $${reduced(rest, otherLength)}$`;
  return printed({
    parameters: {
      fraction: [p, q],
      relativeToRun,
      measured,
      metres,
      back,
      shift,
    },
    branch: `${back ? "민재의 거리 늘리기" : "연우의 거리 줄이기"} ${winner} 우승`,
    content: `민재와 연우가 곧은 길에서 두 번 경주한다. 두 사람은 매번 동시에 출발하며 각자 두 경주 내내 같은 빠르기로 달린다. 첫 경주에서는 같은 선에서 출발했다. 민재가 먼저 결승선에 닿았을 때 ${base}를 기준으로 한 연우의 남은 거리의 비율은 $\\frac{${p}}{${q}}$이고 ${known}는 ${m(metres)}였다.\n\n두 번째에는 결승선을 그대로 두고 ${move} ${m(shift)} 옮겼다. 먼저 도착한 사람과 그때 다른 사람에게 남은 거리를 구하시오. 남은 거리가 그 사람이 두 번째에 달려야 할 전체 거리의 얼마인지 기약분수로 나타내고 까닭을 설명하시오.`,
    answer,
    steps: [
      `두 사람의 빠르기가 각각 일정하므로 같은 시간 동안 달리는 거리의 비는 출발선을 바꾸어도 같다. 이 비를 구하려면 첫 경주에서 남은 거리 $${p}$칸을 어느 길이와 비교했는지 살펴야 한다.`,
      relativeToRun
        ? `연우가 달린 거리가 $${q}$칸이다. 여기에 남은 거리를 더하면 민재가 달린 코스 전체는 $${q}+${p}=${fast}$칸이다.`
        : `민재가 달린 코스 전체가 $${q}$칸이다. 여기에서 남은 거리를 빼면 연우가 달린 거리는 $${q}-${p}=${slow}$칸이다.`,
      `두 사람이 같은 시간에 달린 거리의 비는 민재와 연우의 순서로 $${fast}:${slow}$이다. 첫 경주에서 ${known}가 $${parts}$칸이므로 한 칸은 ${m(`${metres}\\div${parts}=${each}`)}이다.`,
      `코스 전체는 ${m(`${each}\\times${fast}=${course}`)}, 연우가 달린 거리는 ${m(`${each}\\times${slow}=${ran}`)}이다. 남은 거리는 ${m(`${course}-${ran}=${left}`)}이므로 처음 비율도 $\\frac{${left}}{${relativeToRun ? ran : course}}=\\frac{${p}}{${q}}$로 맞는다.`,
      back
        ? `연우가 코스 전체를 달리는 동안 민재는 ${m(`${course}\\div${slow}\\times${fast}=${course / slow}\\times${fast}=${course + equal}`)}를 달릴 수 있다. 따라서 민재의 출발선을 ${m(`${course + equal}-${course}=${equal}`)} 뒤로 옮기면 동시에 도착한다.`
        : `민재가 코스 전체를 달리는 동안 연우는 ${m(ran)}를 달린다. 따라서 연우의 출발선을 첫 경주에서 남은 거리인 ${m(equal)}만큼 앞으로 옮기면 동시에 도착한다.`,
      `실제로 옮긴 거리는 ${m(shift)}로, 동시에 도착할 때의 ${m(equal)}보다 ${first ? "짧다" : "길다"}. 따라서 ${back ? `민재가 달릴 거리가 그때보다 더 ${first ? "짧아" : "길어"}` : `연우가 달릴 거리가 그때보다 더 ${first ? "길어" : "짧아"}`} ${winner}가 먼저 도착한다.`,
      `두 번째에 민재가 달릴 거리는 ${back ? m(`${course}+${shift}=${minjae}`) : m(course)}, 연우가 달릴 거리는 ${back ? m(course) : m(`${course}-${shift}=${yeonu}`)}이다. ${winner}가 도착할 때까지의 거리로 비를 맞추면 한 칸은 ${m(`${winLength}\\div${winParts}=${unit}`)}이다.`,
      `그동안 ${other}는 ${m(`${unit}\\times${otherParts}=${travelled}`)}를 달려 ${m(`${otherLength}-${travelled}=${rest}`)}가 남는다. 실제로 두 사람이 달린 거리의 비도 $${first ? winLength : travelled}:${first ? travelled : winLength}=${fast}:${slow}$이다.`,
      `이번에는 ${other}가 달려야 할 전체 거리 ${m(otherLength)}가 기준이므로 $${rest}\\div${otherLength}=\\frac{${rest}}{${otherLength}}=${reduced(rest, otherLength)}$이다. 따라서 답을 정리하면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `첫 비율의 기준이 ${base}임을 구별하고 같은 시간 동안 달리는 거리의 비 $${fast}:${slow}$와 코스 길이 ${m(course)}를 구한다.`,
        partial: `${base}를 $${q}$칸으로 놓고 남은 $${p}$칸을 표시한다.`,
        alternative: `주어진 ${m(metres)}에서 출발해 첫 경주에서 달린 두 거리 ${m(course)}, ${m(ran)}를 복원한 뒤 같은 시간의 비를 구한다.`,
        error: `$${q}$칸을 ${relativeToRun ? "코스 전체 길이" : "연우가 달린 거리"}로 해석해 남은 $${p}$칸을 잘못 처리한다.`,
      },
      {
        full: `동시에 도착하는 이동 거리 ${m(equal)}와 실제 ${m(shift)}를 비교하고 ${winner}가 앞서는 이유를 보인다.`,
        partial: `출발선을 옮긴 뒤 두 사람이 달릴 거리를 ${m(minjae)}, ${m(yeonu)}로 바르게 정한다.`,
        alternative: `각자 달려야 할 거리를 같은 시간에 달릴 수 있는 ${m(fast)}, ${m(slow)}씩 나누어 필요한 시간을 비교한다.`,
        error: `${back ? "민재의 거리를 늘려야 하는데 연우의 거리에서" : "연우의 거리를 줄여야 하는데 민재의 거리에서"} ${m(shift)}를 뺀다.`,
      },
      {
        full: `${winner}가 결승선에 닿을 때 ${other}가 달린 ${m(travelled)}를 찾아 남은 ${m(rest)}를 ${m(otherLength)}와 비교하고 원래 비를 확인한다.`,
        partial: `남은 ${m(rest)}를 구하지만 ${other}의 전체 거리를 기준으로 비율을 구하지 못한다.`,
        alternative: `${other}가 달린 거리의 비율 $\\frac{${travelled}}{${otherLength}}$를 먼저 구해 $1$에서 뺀다.`,
        error: `남은 거리 ${m(rest)}를 먼저 도착한 ${winner}가 달린 ${m(winLength)}로 나눈다.`,
      },
    ],
  });
}
export const race: ReasoningFamily = {
  id: "reasoning-g6-bridge-start-lines",
  grade: "초6",
  difficulty: "심화중",
  section: "1-4-3 비율",
  title: "출발선을 옮긴 두 번째 경주",
  insight:
    "남은 거리와 달린 거리를 구별해 같은 시간에 가는 거리의 비를 복원하고, 출발선을 옮긴 뒤 먼저 도착한 시점과 새 기준량을 다시 정해야 한다.",
  cases: races.map(raceCase),
  solve(content, figure) {
    const [basis, gap, base, known, n, move, shift] = readPrompt(
      content,
      /^민재와 연우가 곧은 길에서 두 번 경주한다\. 두 사람은 매번 동시에 출발하며 각자 두 경주 내내 같은 빠르기로 달린다\. 첫 경주에서는 같은 선에서 출발했다\. 민재가 먼저 결승선에 닿았을 때 (연우가 달린 거리|코스 전체 길이)를 기준으로 한 연우의 남은 거리의 비율은 \$\\frac\{([1-9])\}\{([1-9]\d?)\}\$이고 (코스 전체 길이|연우가 달린 거리|연우에게 남은 거리)는 \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$였다\.\n\n두 번째에는 결승선을 그대로 두고 (민재의 출발선만 뒤로|연우의 출발선만 앞으로) \$([1-9]\d?)\\,\\mathrm\{m\}\$ 옮겼다\. 먼저 도착한 사람과 그때 다른 사람에게 남은 거리를 구하시오\. 남은 거리가 그 사람이 두 번째에 달려야 할 전체 거리의 얼마인지 기약분수로 나타내고 까닭을 설명하시오\.$/,
      figure,
    );
    // Work in units of 1/scale m, compare travel times by cross-products.
    const speedA = +base + (basis.startsWith("연우") ? +gap : 0);
    const speedB = speedA - +gap;
    const scale = known.startsWith("코스")
      ? speedA
      : known.includes("달린")
        ? speedB
        : +gap;
    const length = +n * speedA;
    const a = length + (move.startsWith("민재") ? +shift * scale : 0);
    const b = length - (move.startsWith("연우") ? +shift * scale : 0);
    if (speedB <= 0 || b <= 0)
      throw Error("출발선과 결승선의 위치를 확인하세요.");
    const difference = a * speedB - b * speedA;
    if (!difference)
      throw Error("두 사람이 동시에 도착하여 먼저 도착한 사람이 없습니다.");
    const [name, other, speed, distance] =
      difference < 0
        ? (["민재", "연우", speedA, b] as const)
        : (["연우", "민재", speedB, a] as const);
    const remaining = Math.abs(difference);
    return `먼저 도착한 사람은 ${name}, ${other}에게 남은 거리는 ${m(reduced(remaining, scale * speed))}, 비율은 $${reduced(remaining, distance * speed)}$`;
  },
};
