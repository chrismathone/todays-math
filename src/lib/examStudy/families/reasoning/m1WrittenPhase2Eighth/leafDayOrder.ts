import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { leafFigure, readLeafColumns, stemRows } from "./leafData";

const tex = String.raw;
const headers = ["줄기", "잎"];
const places = ["세 번째", "네 번째"] as const;
const prompt =
  /월요일과 화요일에 같은 학생이 공을 멀리 던지기를 했다\. 하루에 네 번씩 던졌고, 두 날 모두 던진 순서대로 기록이 계속 커졌다\. 그림은 두 날의 거리를 합쳐 나타낸 줄기와 잎 그림이다\. \$2\\mid4\$는 \$24\$ m를 뜻한다\. 화요일의 첫 기록은 월요일의 첫 기록보다 \$(\d+)\$ m 길고 월요일의 두 번째 기록보다 짧다\. 화요일의 두 번째 기록은 월요일의 (세 번째|네 번째) 기록과 같다\. 화요일의 세 번째 기록은 월요일의 마지막 기록보다 \$(\d+)\$ m 길다\. 월요일과 화요일의 기록을 각각 던진 순서대로 쓰고, 순서가 하나로 정해지는 이유를 설명하시오\./u;

function conclusion(monday: number[], tuesday: number[]) {
  return (
    "월요일의 기록은 " +
    list(monday) +
    " m, 화요일의 기록은 " +
    list(tuesday) +
    " m이다."
  );
}

function make(
  start: number,
  offsets: readonly number[],
  equalLast: boolean,
): ReasoningCase {
  const [a, b, c, d, e, f, g] = offsets.map((offset) => start + offset);
  const monday = [a, c, d, e];
  const tuesday = [b, equalLast ? e : d, f, g];
  const combined = [...monday, ...tuesday].sort((left, right) => left - right);
  const ordinal = places[equalLast ? 1 : 0];
  const result = conclusion(monday, tuesday);
  const readRecords = tex`줄기와 잎을 이어 읽으면 작은 기록부터 ${list(combined)} m이다. $${tuesday[1]}$ m를 나타내는 잎은 두 개이므로 그 거리를 기록한 던지기는 두 번이다.`;
  const first =
    "월요일과 화요일의 첫 기록은 각각 그날 가장 작다. 화요일 첫 기록이 월요일 첫 기록보다 크고 월요일 두 번째 기록보다 작으므로, 가장 작은 두 기록은 차례로 월요일 첫 기록과 화요일 첫 기록이다.";
  const last =
    "화요일 세 번째 기록이 월요일 마지막 기록보다 크고 화요일 네 번째 기록은 그보다 더 크므로, 가장 큰 두 기록은 차례로 화요일 세 번째와 네 번째 기록이다.";
  const restore = tex`가운데 남은 기록은 월요일 두 번째부터 네 번째까지와 화요일 두 번째 기록이다. 화요일 두 번째는 월요일 ${ordinal} 기록과 같으므로 두 번 나온 $${tuesday[1]}$ m를 두 날에 한 번씩 준다. 나머지 가운데 기록은 월요일 기록의 크기순을 지켜 넣는다. 화요일 첫 기록은 월요일 첫 기록보다 $${b}-${a}=${b - a}$ m 길고, 화요일 세 번째 기록은 월요일 마지막 기록보다 $${f}-${e}=${f - e}$ m 길다. 주어진 차이를 만족하며 다른 배치는 없다.`;
  return {
    parameters: { start, offsets: [...offsets], equalLast },
    branch: equalLast
      ? "월요일 마지막 기록과 화요일 두 번째가 같음"
      : "두 날의 가운데 기록이 같음",
    content: tex`월요일과 화요일에 같은 학생이 공을 멀리 던지기를 했다. 하루에 네 번씩 던졌고, 두 날 모두 던진 순서대로 기록이 계속 커졌다. 그림은 두 날의 거리를 합쳐 나타낸 줄기와 잎 그림이다. $2\mid4$는 $24$ m를 뜻한다. 화요일의 첫 기록은 월요일의 첫 기록보다 $${b - a}$ m 길고 월요일의 두 번째 기록보다 짧다. 화요일의 두 번째 기록은 월요일의 ${ordinal} 기록과 같다. 화요일의 세 번째 기록은 월요일의 마지막 기록보다 $${f - e}$ m 길다. 월요일과 화요일의 기록을 각각 던진 순서대로 쓰고, 순서가 하나로 정해지는 이유를 설명하시오.`,
    figureSpec: leafFigure(headers, stemRows(combined)),
    answer: result,
    steps: [readRecords, first, last, restore, result],
    methods: [
      mark(
        readRecords,
        "반복된 잎을 서로 다른 두 번의 던지기로 읽었거나 반복된 기록의 값을 찾았다.",
        "각 줄기에서 잎을 작은 것부터 읽고 줄기가 작은 행부터 이어 여덟 기록을 얻었다.",
        "같은 잎을 하나 지우고 일곱 번의 던지기로 읽었다.",
      ),
      mark(
        first + " " + last,
        "두 날의 첫 기록 두 개 또는 화요일 마지막 기록 두 개의 순서를 이유와 함께 정했다.",
        "두 날의 각 순서를 문자로 표시하고, 주어진 대소 관계를 연결하여 가장 작은 두 자리와 가장 큰 두 자리를 정했다.",
        "합친 그림에서 앞의 네 기록은 월요일, 뒤의 네 기록은 화요일로 배정했다.",
      ),
      mark(
        restore,
        "두 번 나온 거리를 월요일과 화요일에 한 번씩 배정했다.",
        "전체 기록의 네 자리를 월요일로 고르는 경우를 비교해 두 날이 모두 증가하고 제시된 대소 관계와 같다는 조건에 맞는 배치만 남겼다.",
        "같은 값이 두 번 나오므로 두 번 모두 한 날에 던졌다고 판단했다.",
      ),
    ],
  };
}

function solvePrinted(task: string, figure?: Record<string, unknown>) {
  const [firstGap, ordinal, lastGap] = read(task, undefined, prompt);
  const tiedIndex = places.indexOf(ordinal as (typeof places)[number]) + 2;
  if (Number(firstGap) < 1 || Number(lastGap) < 1)
    throw Error("기록 차이를 확인해야 합니다.");
  const [values] = readLeafColumns(figure, headers);
  if (values.length !== 8) throw Error("던진 횟수를 확인해야 합니다.");
  const distinct = new Map<string, { monday: number[]; tuesday: number[] }>();
  const increasing = (day: number[]) =>
    day.every((value, i) => i === 0 || value > day[i - 1]);
  for (let mask = 0; mask < 256; mask++) {
    const monday = values.filter((_, i) => (mask & (1 << i)) !== 0);
    if (monday.length !== 4 || !increasing(monday)) continue;
    const tuesday = values.filter((_, i) => (mask & (1 << i)) === 0);
    if (
      increasing(tuesday) &&
      tuesday[0] - monday[0] === Number(firstGap) &&
      tuesday[0] < monday[1] &&
      tuesday[1] === monday[tiedIndex] &&
      tuesday[2] - monday[3] === Number(lastGap)
    ) {
      distinct.set(JSON.stringify([monday, tuesday]), { monday, tuesday });
    }
  }
  const [result] = distinct.values();
  if (!result || distinct.size !== 1)
    throw Error("두 날의 기록을 하나로 정할 수 없습니다.");
  return result;
}

export const leafDayOrder: ReasoningFamily = {
  id: "reasoning-m1-phase2-leaf-day-order",
  grade: "중1",
  section: "줄기와 잎 그림",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "합친 줄기와 잎 그림에서 두 날의 기록 순서 복원",
  insight:
    "두 날의 대소 관계로 합친 기록의 앞뒤를 확정하고, 반복된 잎이 양쪽에서 한 번씩 나온다는 사실로 가운데 기록을 분리한다.",
  cases: [12, 19, 27, 35, 43].flatMap((start, index) =>
    [false, true].flatMap((equalLast) =>
      [3, 5].map((lastGap) =>
        make(start, [0, index + 1, 6, 10, 13, 13 + lastGap, 22], equalLast),
      ),
    ),
  ),
  solve(task, figure) {
    const { monday, tuesday } = solvePrinted(task, figure);
    return conclusion(monday, tuesday);
  },
  methodEvidence(task, figure) {
    const { tuesday } = solvePrinted(task, figure);
    return [
      ["$" + tuesday[1] + "$ m", "두 개"],
      ["가장 작은 두 기록", "가장 큰 두 기록"],
      ["$" + tuesday[1] + "$ m를 두 날에 한 번씩", "다른 배치는 없다"],
    ];
  },
};
