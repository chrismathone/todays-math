import { n } from "@/lib/elementary/format";
import { numbers, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const weekdays = "월화수목금토";
type RecordLine = readonly [
  unit: number,
  previous: readonly number[],
  from: string,
  relative: "높은" | "낮은",
  count: number,
];
const records: readonly RecordLine[] = [
  [4, [24, 40, 12, 20], "월", "높은", 1],
  [3, [36, 12, 24, 33], "월", "낮은", 2],
  [5, [15, 35, 25, 40], "화", "높은", 2],
  [6, [66, 42, 72, 36], "화", "낮은", 2],
  [4, [44, 36, 16, 28], "수", "높은", 1],
  [7, [56, 28, 63, 49], "수", "낮은", 1],
  [3, [9, 24, 30, 36, 18], "월", "낮은", 4],
  [5, [50, 55, 30, 10, 40], "화", "높은", 4],
  [2, [20, 8, 4, 16, 14], "수", "낮은", 2],
  [6, [42, 12, 54, 36, 66], "수", "높은", 2],
  [4, [20, 8, 24, 48, 36], "목", "높은", 2],
  [7, [49, 77, 28, 42, 56], "목", "낮은", 4],
];
const at = (point: number) => `${n(point)}칸 위`;
const summary = (
  day: string,
  guess: number,
  actual: number[],
  verdict: string,
) =>
  `${day}요일의 세로줄에서 예상한 곳은 ${at(guess)}이고 실제로 가능한 곳은 ${actual.map(at).join(" 또는 ")}이다. ${verdict}`;

function rentals([
  unit,
  previous,
  from,
  relative,
  count,
]: RecordLine): ReasoningCase {
  const days = previous.length;
  const last = weekdays[days - 1],
    day = weekdays[days];
  const start = weekdays.indexOf(from),
    to = weekdays[start + 1];
  const cells = previous.map((value) => value / unit);
  const conversion = previous
    .map(
      (value, i) => `${weekdays[i]}요일은 $${value}\\div${unit}=${cells[i]}$칸`,
    )
    .join(", ");
  const sorted = [...cells].sort((a, b) => a - b);
  const higher = relative === "높은";
  const below = higher ? days - count : count;
  const low = sorted[below - 1],
    high = sorted[below];
  const hits = range(low + 1, high - 1);
  check(hits.length > 0 && hits.every(Number.isInteger));
  const first = cells[start],
    next = cells[start + 1];
  const gap = Math.abs(next - first);
  const up = next > first;
  const latest = cells.at(-1)!;
  const guess = up ? latest + gap : latest - gap;
  const possible = hits.includes(guess);
  const sole = hits.length === 1;
  const tie = cells.indexOf(guess);
  const branch = possible
    ? sole
      ? "예상만 가능"
      : "다른 결과도 가능"
    : tie >= 0
      ? "이미 쓰인 높이"
      : "더 높거나 낮은 점의 수가 맞지 않음";
  const verdict = possible
    ? sole
      ? "예상은 반드시 맞았다."
      : "예상은 맞았을 수도 있고 틀렸을 수도 있다."
    : "예상은 틀렸다.";
  const answer = summary(day, guess, hits, verdict);
  const compare = (value: number) => (higher ? value > guess : value < guess);
  const others = sorted.filter(compare);
  const checkGuess = possible
    ? sole
      ? `가능한 곳이 ${at(guess)} 하나뿐이다. 앞의 변화만으로는 다음 점을 정할 수 없다. 이번에는 실제 기록에 맞는 자리가 한 곳뿐이고 예상과 일치하므로 맞았음을 알 수 있다.`
      : `예상한 ${at(guess)}도 가능하지만 ${at(hits.find((v) => v !== guess)!)}도 가능하다. 앞의 변화가 그대로 이어졌다고 단정할 수 없다.`
    : tie >= 0
      ? `예상한 ${at(guess)}는 이미 ${weekdays[tie]}요일 점이 놓인 높이이다. 그보다 ${relative} 점이 ${n(count)}개여도 같은 높이에 점을 또 찍을 수 없으므로 예상은 맞지 않는다.`
      : `예상한 ${at(guess)}보다 ${relative} 점은 ${n(others.length)}개이다. ${n(count)}개여야 하므로 앞의 변화가 예상한 대로 이어지지 않았다.`;
  const ordered = higher ? sorted.slice(below) : sorted.slice(0, below);
  const same = higher ? low : high;
  const otherSide = higher ? high : low;
  const turn = higher ? "아래" : "위";
  const direction = higher ? "위" : "아래";
  const reference = `${from}요일에서 ${to}요일까지`;
  const example = hits[0];
  return {
    parameters: { unit, previous, from, relative, count },
    branch,
    content: `공원에서 하루에 빌려준 자전거 수를 꺾은선그래프로 그린다. 가로는 월요일부터 ${day}요일까지 하루씩, 세로는 $0$대부터 한 칸에 ${n(unit)}대이다. 월요일부터 ${last}요일까지 차례로 ${previous.map((x) => n(x) + "대").join(", ")}를 빌려주었다.\n\n민서는 ${last}요일에서 ${day}요일까지도 ${reference}와 같은 방향으로 같은 수만큼 변할 것으로 예상했다. 실제로 그린 점은 모두 가로 눈금선 위에 있고 높이가 서로 달랐다. ${day}요일 점보다 ${relative} 점은 꼭 ${n(count)}개였다.\n\n${day}요일에 예상한 점과 실제로 가능한 점은 각각 $0$대에서 위로 몇 칸인지 모두 구하시오. 예상이 맞았는지에 대해 주어진 기록으로 알 수 있는 것을 이유와 함께 설명하시오.`,
    answer,
    steps: [
      `각 요일의 세로줄과 자전거 수에 맞는 가로 눈금선이 만나는 곳에 점을 찍는다. 한 칸이 ${n(unit)}대이므로 자전거 수를 ${n(unit)}로 나누면 $0$대에서 위로 몇 칸인지 알 수 있다.`,
      `계산하면 ${conversion}이다. ${reference} $${Math.max(first, next)}-${Math.min(first, next)}=${gap}$칸 ${up ? "올라갔다" : "내려갔다"}.`,
      `${last}요일 점은 ${at(latest)}이다. 같은 방향으로 같은 칸 수만큼 움직이면 ${day}요일에 예상한 점은 $${latest}${up ? "+" : "-"}${gap}=${guess}$칸 위이다. 실제 점은 기록의 조건으로 따로 찾는다.`,
      `앞의 점을 낮은 것부터 늘어놓으면 높이가 차례로 ${numbers(sorted)}칸이다. ${day}요일 점보다 ${relative} 점은 ${n(count)}개이므로 ${numbers(ordered)}칸 높이의 점이 이에 해당한다.`,
      `${n(otherSide)}칸과 같은 높이이거나 그보다 ${direction}이면 ${relative} 점이 많아야 $${count}-1=${count - 1}$개이다. ${n(same)}칸보다 ${turn}이면 ${relative} 점이 적어도 $${count}+1=${count + 1}$개이고, ${n(same)}칸과 같은 높이는 이미 ${weekdays[cells.indexOf(same)]}요일에 썼다.`,
      `따라서 ${n(low)}칸과 ${n(high)}칸 사이의 눈금선만 남는다. 가장 낮은 자리는 $${low}+1=${low + 1}$칸, 가장 높은 자리는 $${high}-1=${high - 1}$칸이다. ${hits.map((v) => `$${v}\\times${unit}=${v * unit}$대`).join(", ")}일 때가 전부이다.`,
      `${day}요일의 세로줄에서 ${hits.map(at).join(" 또는 ")}에 점을 찍으면 기존 점과 높이가 겹치지 않고 ${relative} 점은 정확히 ${n(count)}개이다. ${checkGuess}`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `한 칸이 ${n(unit)}대임을 써서 ${from}요일과 ${to}요일의 높이 차 ${n(gap)}칸을 구하고 ${last}요일에서 같은 방향으로 옮겨 ${at(guess)}를 예상했다.`,
        `${reference} ${n(gap)}칸 ${up ? "올라감" : "내려감"}을 확인했다.`,
        `자전거 수의 차 $${Math.max(previous[start], previous[start + 1])}-${Math.min(previous[start], previous[start + 1])}=${gap * unit}$대를 구해 ${last}요일의 ${n(previous.at(-1)!)}대에서 ${up ? "늘려" : "줄여"} 얻은 ${n(guess * unit)}대를 칸 수로 바꾸었다.`,
        `${reference}의 차 ${n(gap * unit)}대를 ${n(gap * unit)}칸으로 잘못 옮겼다.`,
      ),
      mark(
        `${n(low)}칸과 ${n(high)}칸 사이의 눈금선만 가능한 이유를 밝히고 예상과 대조했다. ${verdict}`,
        `${at(example)}에 찍으면 그보다 ${relative} 점이 ${n(count)}개이고 높이가 겹치지 않음을 확인했다.`,
        `${day}요일의 세로줄을 따라 한 칸씩 살핀 뒤 기존 높이를 지우고 ${relative} 점이 ${n(count)}개인 ${hits.map(at).join(", ")}만 골라 ${at(guess)}와 비교했다.`,
        `${at(same)}에서도 ${relative} 점이 ${n(count)}개라고 하여 ${weekdays[cells.indexOf(same)]}요일 점과 높이가 같아지는 곳까지 포함했다.`,
      ),
    ],
  };
}

export const rental: ReasoningFamily = {
  id: "reasoning-g4-reach-rental",
  grade: "초4",
  difficulty: "심화중",
  section: "2-5-3 꺾은선그래프 그리기와 활용하기",
  title: "공원의 자전거 대여 기록",
  insight:
    "요일별 점의 높이 순서와 눈금이 만나는 자리를 살핀 뒤, 앞선 변화로 예상한 점과 실제 기록으로 정할 수 있는 점을 구별한다.",
  cases: records.map(rentals),
  solve(content, figure) {
    const [
      day,
      scale,
      last,
      list,
      before,
      after,
      from,
      to,
      actual,
      side,
      total,
      target,
    ] = read(
      content,
      /^공원에서 하루에 빌려준 자전거 수를 꺾은선그래프로 그린다\. 가로는 월요일부터 (금|토)요일까지 하루씩, 세로는 \$0\$대부터 한 칸에 \$([2-9])\$대이다\. 월요일부터 (목|금)요일까지 차례로 ((?:\$[1-9]\d?\$대, ){3,4}\$[1-9]\d?\$대)를 빌려주었다\.\n\n민서는 (목|금)요일에서 (금|토)요일까지도 (월|화|수|목)요일에서 (화|수|목|금)요일까지와 같은 방향으로 같은 수만큼 변할 것으로 예상했다\. 실제로 그린 점은 모두 가로 눈금선 위에 있고 높이가 서로 달랐다\. (금|토)요일 점보다 (높은|낮은) 점은 꼭 \$([1-4])\$개였다\.\n\n(금|토)요일에 예상한 점과 실제로 가능한 점은 각각 \$0\$대에서 위로 몇 칸인지 모두 구하시오\. 예상이 맞았는지에 대해 주어진 기록으로 알 수 있는 것을 이유와 함께 설명하시오\.$/,
      figure,
    );
    const counts = list.match(/\d+/g)!.map(Number);
    const i = weekdays.indexOf(from);
    check(
      day === after &&
        day === actual &&
        day === target &&
        weekdays[counts.length] === day,
    );
    check(last === before && weekdays[counts.length - 1] === last);
    check(
      i + 1 < counts.length && weekdays[i + 1] === to && +total < counts.length,
    );
    check(
      new Set(counts).size === counts.length &&
        counts.every((x) => x % +scale === 0),
    );
    // Use numbers of rentals throughout. Try every full grid line; any
    // number above the largest observation has either zero or all below.
    const forecast = counts.at(-1)! + counts[i + 1] - counts[i];
    check(forecast >= 0);
    const valid: number[] = [];
    for (let value = 0; value <= Math.max(...counts); value += +scale) {
      if (counts.includes(value)) continue;
      const compared = counts.filter((x) =>
        side === "높은" ? x > value : x < value,
      );
      if (compared.length === +total) valid.push(value);
    }
    check(valid.length);
    const conclusion = !valid.includes(forecast)
      ? "예상은 틀렸다."
      : valid.every((x) => x === forecast)
        ? "예상은 반드시 맞았다."
        : "예상은 맞았을 수도 있고 틀렸을 수도 있다.";
    return summary(
      day,
      forecast / +scale,
      valid.map((x) => x / +scale),
      conclusion,
    );
  },
};
