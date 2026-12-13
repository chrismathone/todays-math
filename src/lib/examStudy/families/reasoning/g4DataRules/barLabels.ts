import type { ReasoningCase } from "../types";
import {
  bars,
  check,
  family,
  mark,
  numbers,
  range,
  read,
  values,
} from "./common";

// Lengths in chart order, the surviving subtotal, and the clue about two lost labels.
const charts = [
  [[6, 5, 10, 1, 8], "다섯 막대 전체", 120, "합", 44],
  [[9, 2, 8, 6, 10], "다섯 막대 전체", 175, "차", 10],
  [[2, 3, 6, 1, 7], "다섯 막대 전체", 95, "두 배"],
  [[9, 3, 6, 4, 8], "다섯 막대 전체", 150, "이웃"],
  [[7, 2, 10, 1, 8], "가장 긴 막대와 가장 짧은 막대", 44, "합", 36],
  [[8, 3, 4, 5, 7], "가장 긴 막대와 가장 짧은 막대", 55, "차", 10],
  [[5, 4, 2, 9, 8], "가장 긴 막대와 가장 짧은 막대", 22, "두 배"],
  [[5, 10, 6, 4, 8], "가장 긴 막대와 가장 짧은 막대", 42, "이웃"],
  [[10, 7, 6, 1, 3], "가장 긴 막대를 뺀 나머지", 34, "합", 26],
  [[10, 9, 2, 6, 4], "가장 긴 막대를 뺀 나머지", 63, "차", 12],
  [[2, 4, 10, 3, 8], "가장 긴 막대를 뺀 나머지", 85, "두 배"],
  [[7, 10, 9, 3, 4], "가장 긴 막대를 뺀 나머지", 115, "이웃"],
] as const;

const intro =
  "학생들이 한 사람당 한 종목씩 고른 결과를 막대그래프로 나타냈는데 종목 이름과 눈금에 적힌 수가 지워졌다";
const sizes =
  "다섯 막대는 모두 $0$에서 시작하고 한 칸이 나타내는 학생 수는 같다";
const order = "피구를 고른 학생보다 축구를 고른 학생이 더 많다";
const ask =
  "한 칸이 나타내는 학생 수를 구하고, 피구와 축구의 학생 수가 될 수 있는 짝을 모두 찾아 이유를 설명하시오";

function make([
  lengths,
  group,
  total,
  rule,
  amount,
]: (typeof charts)[number]): ReasoningCase {
  const sorted = [...lengths].sort((a, b) => a - b);
  const parts =
    group === "다섯 막대 전체"
      ? sorted
      : group === "가장 긴 막대와 가장 짧은 막대"
        ? [sorted[0], sorted[4]]
        : sorted.slice(0, 4);
  const sum = parts.reduce<number>((a, b) => a + b, 0);
  const scale = total / sum;
  const clue =
    rule === "합"
      ? `두 종목을 합하면 $${amount}$명이다`
      : rule === "차"
        ? `두 종목의 학생 수 차이는 $${amount}$명이다`
        : rule === "두 배"
          ? "축구를 고른 학생 수는 피구를 고른 학생 수의 두 배이다"
          : "축구 막대는 피구 막대의 바로 왼쪽에 있다";
  const gap = amount ? amount / scale : 0;
  check(Number.isInteger(scale) && Number.isInteger(gap));
  const search = amount
    ? `두 종목을 고른 학생 수의 ${rule === "합" ? "합을" : "차를"} 칸 수로 바꾸면 $${amount}\\div${scale}=${gap}$칸이다.`
    : rule === "두 배"
      ? "한 칸의 크기가 같으므로 축구 막대의 길이도 피구 막대의 두 배이다."
      : "피구 막대가 맨 왼쪽이면 그 왼쪽에 축구 막대가 올 수 없다. 나머지 네 자리의 바로 왼쪽을 살핀다.";
  const tests =
    rule === "이웃"
      ? lengths.slice(1).map((x, i) => {
          const y = lengths[i];
          return {
            x,
            y,
            keep: y > x,
            step: `피구가 ${x}칸이면 바로 왼쪽은 ${y}칸이다. $${y}${y > x ? ">" : "<"}${x}$이므로 ${y > x ? "조건에 맞는다" : "축구가 더 많을 수 없다"}.`,
          };
        })
      : sorted.slice(0, 4).map((x) => {
          const y = rule === "합" ? gap - x : rule === "차" ? x + gap : x * 2;
          const calc =
            rule === "합"
              ? `${gap}-${x}`
              : rule === "차"
                ? `${x}+${gap}`
                : `${x}\\times2`;
          const present = lengths.some((v) => v === y);
          const reason =
            y <= x
              ? "피구보다 길지 않아 제외한다"
              : present
                ? "실제로 이 길이의 막대가 있어 가능하다"
                : "이 길이의 막대가 없어 제외한다";
          return {
            x,
            y,
            keep: y > x && present,
            step: `피구가 ${x}칸이면 축구는 $${calc}=${y}$칸이어야 한다. ${reason}.`,
          };
        });
  const good = tests.filter((t) => t.keep).sort((a, b) => a.x - b.x);
  check(good.length === 2);
  const answer =
    `한 칸 $${scale}$명, ` +
    good
      .map(({ x, y }) => `피구 $${x * scale}$명과 축구 $${y * scale}$명`)
      .join(", ");
  const example = tests.find((t) => !t.keep)!;
  return {
    parameters: { lengths, group, total, rule, amount: amount ?? null },
    branch: rule,
    content: `${intro}. ${sizes}. 왼쪽부터 길이는 차례로 ${numbers(lengths)}칸이다. ${group}의 학생 수 합계는 $${total}$명이다. ${order}. ${clue}. ${ask}.`,
    answer,
    steps: [
      `모두 같은 기준선에서 시작하므로 막대가 길수록 학생 수가 많다. ${group}에 해당하는 길이의 합은 $${parts.join("+")}=${sum}$칸이다.`,
      `그 ${sum}칸이 ${total}명을 나타내므로 한 칸은 $${total}\\div${sum}=${scale}$명이다.`,
      `피구 막대는 축구 막대보다 짧아야 한다. ${search}`,
      ...(rule === "이웃"
        ? []
        : [
            `가장 긴 ${sorted[4]}칸짜리 막대는 피구일 수 없으므로 짧은 것부터 네 막대를 차례로 확인한다.`,
          ]),
      ...tests.map((t) => t.step),
      ...good.map(
        ({ x, y }) =>
          `길이가 ${x}칸과 ${y}칸일 때 피구는 $${x}\\times${scale}=${x * scale}$명, 축구는 $${y}\\times${scale}=${y * scale}$명이다.`,
      ),
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${group}의 ${sum}칸을 ${total}명과 연결해 한 칸이 ${scale}명임을 보였다.`,
        `더할 막대의 길이를 ${numbers(parts)}칸으로 골랐다.`,
        `한 칸에 ${scale}명씩 넣어 해당 막대들의 인원 합이 ${total}명임을 거꾸로 확인했다.`,
        `${total}명을 막대 개수로 나누어 눈금 한 칸의 수라고 했다.`,
      ),
      mark(
        `축구 쪽이 더 길고 ‘${clue}’도 맞으려면 피구가 ${numbers(good.map((p) => p.x))}칸이어야 함을 보였다.`,
        `피구 ${good[0].x}칸과 축구 ${good[0].y}칸이 두 조건에 맞음을 확인했다.`,
        `다섯 막대에 ${scale}명씩 세어 얻은 인원을 쓰고 축구에 해당할 막대부터 거꾸로 모두 짝지었다.`,
        `피구가 ${example.x}칸인 경우도 가능하다고 했다.`,
      ),
      mark(
        `두 짝의 길이에 각각 ${scale}명을 곱하여 종목에 맞게 학생 수로 바꾸었다.`,
        `피구가 ${good[0].x}칸일 때 축구 인원 ${good[0].y * scale}명을 구했다.`,
        `${scale}명씩 커지는 눈금표에서 각 짝의 끝에 해당하는 인원을 읽었다.`,
        `막대의 길이 ${good[0].x}칸을 그대로 ${good[0].x}명으로 적었다.`,
      ),
    ],
  };
}

export const barLabels = family({
  id: "reasoning-g4-data-bar-labels",
  section: bars,
  difficulty: "심화중",
  title: "이름이 지워진 두 종목의 막대",
  insight:
    "합계에 해당하는 막대만 골라 눈금을 알아낸 뒤 길이의 대소와 두 종목의 관계가 모두 맞는 짝을 빠짐없이 찾는다.",
  cases: charts.map(make),
  solve(content, figure) {
    const [, , [row], [group, n], , [sum, diff, double]] = read(
      content,
      figure,
      intro,
      sizes,
      /왼쪽부터 길이는 차례로 ((?:\$(?:[1-9]|10)\$, ){4}\$(?:[1-9]|10)\$)칸이다/,
      /(다섯 막대 전체|가장 긴 막대와 가장 짧은 막대|가장 긴 막대를 뺀 나머지)의 학생 수 합계는 \$([1-9]\d{1,2})\$명이다/,
      order,
      /(?:두 종목을 합하면 \$([1-9]\d?)\$명이다|두 종목의 학생 수 차이는 \$([1-9]\d?)\$명이다|축구를 고른 학생 수는 피구를 고른 학생 수의 (두 배)이다|축구 막대는 피구 막대의 바로 왼쪽에 있다)/,
      ask,
    );
    const cells = values(row);
    check(new Set(cells).size === 5);
    // Try actual student counts and assign the two labels in both orders.
    for (const size of range(1, +n)) {
      const counts = cells.map((x) => x * size);
      const all = counts.reduce((s, v) => s + v, 0),
        max = Math.max(...counts);
      const given =
        group === "다섯 막대 전체"
          ? all
          : group.includes("나머지")
            ? all - max
            : max + Math.min(...counts);
      if (given !== +n) continue;
      const matches: string[] = [];
      for (const p of [...counts].sort((a, b) => a - b))
        for (const f of counts)
          if (
            p < f &&
            (sum
              ? p + f === +sum
              : diff
                ? f - p === +diff
                : double
                  ? p + p === f
                  : counts.indexOf(p) === counts.indexOf(f) + 1)
          )
            matches.push(`피구 $${p}$명과 축구 $${f}$명`);
      check(matches.length);
      return `한 칸 $${size}$명, ${matches.join(", ")}`;
    }
    throw Error("합계에 맞는 눈금이 없습니다.");
  },
});
