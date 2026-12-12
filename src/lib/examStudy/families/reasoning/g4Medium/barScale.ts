import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type ScaleClue = readonly [
  blue: number,
  other: "빨간색" | "합계" | "차이",
  amount: number,
  scales: readonly number[],
  measure: "각각" | "합계",
  goal: "길게" | "짧게",
  limit: number,
];

// The five scales cover two different grid failures, one size failure
// and two legal drawings. The order of the reasoning depends on the goal.
const facts: readonly ScaleClue[] = [
  [40, "빨간색", 60, [4, 6, 8, 10, 20], "각각", "길게", 12],
  [60, "합계", 150, [6, 9, 12, 15, 30], "각각", "길게", 10],
  [72, "차이", 48, [6, 9, 10, 12, 24], "각각", "길게", 15],
  [56, "빨간색", 84, [4, 8, 12, 14, 28], "합계", "길게", 20],
  [90, "합계", 210, [6, 9, 12, 15, 30], "합계", "길게", 24],
  [144, "차이", 36, [9, 15, 16, 18, 36], "합계", "길게", 27],
  [24, "빨간색", 60, [3, 4, 5, 8, 12], "각각", "짧게", 3],
  [48, "합계", 120, [4, 8, 9, 16, 24], "각각", "짧게", 3],
  [60, "차이", 20, [4, 5, 8, 15, 20], "각각", "짧게", 4],
  [36, "빨간색", 48, [3, 4, 8, 9, 12], "합계", "짧게", 8],
  [48, "합계", 168, [6, 8, 16, 20, 24], "합계", "짧게", 8],
  [120, "차이", 60, [10, 15, 18, 24, 30], "합계", "짧게", 11],
];

function scaleCase([
  blue,
  other,
  amount,
  scales,
  measure,
  goal,
  limit,
]: ScaleClue): ReasoningCase {
  const red =
    other === "빨간색"
      ? amount
      : other === "합계"
        ? amount - blue
        : blue + amount;
  const long = goal === "길게";
  const sum = measure === "합계";
  const given =
    other === "빨간색"
      ? `빨간 우표는 $${amount}$장이다`
      : other === "합계"
        ? `파란 우표와 빨간 우표를 합하면 $${amount}$장이다`
        : `빨간 우표는 파란 우표보다 $${amount}$장 더 많다`;
  const known =
    other === "빨간색"
      ? `빨간 우표는 $${red}$장이다`
      : other === "합계"
        ? `빨간 우표는 전체에서 파란 우표를 빼면 되므로 $${amount}-${blue}=${red}$장이다`
        : `빨간 우표는 파란 우표보다 $${amount}$장 더 많으므로 $${blue}+${amount}=${red}$장이다`;
  const condition = `${sum ? "두 막대의 칸 수를 합하여" : "두 막대가 각각"} ${long ? `$${limit}$칸을 넘지 않아야` : `적어도 $${limit}$칸은 되어야`} 한다`;
  const sizes = scales.map((scale) => `$${scale}$장`).join(", ");
  const whole = scales.filter((s) => blue % s === 0 && red % s === 0);
  const misses = scales
    .filter((s) => !whole.includes(s))
    .map((s) => {
      const n = blue % s ? blue : red;
      const count = Math.floor(n / s);
      return `한 칸이 $${s}$장이면 ${n === blue ? "파란" : "빨간"} 우표 $${n}$장 중 $${s}\\times${count}=${count * s}$장을 채우고도 $${n}-${count * s}=${n % s}$장이 남는다. 한 칸을 더 채울 수 없으므로 막대 끝이 눈금선 사이에 온다.`;
    });
  const exact = whole.map((s) => {
    const x = blue / s,
      y = red / s;
    const length = sum ? x + y : long ? y : x;
    const ok = long ? length <= limit : length >= limit;
    const test = sum
      ? `합하면 $${x}+${y}=${length}$칸`
      : `${long ? "더 긴 빨간" : "더 짧은 파란"} 막대가 $${length}$칸`;
    return {
      s,
      x,
      y,
      ok,
      length,
      line: `한 칸이 $${s}$장이면 파란 막대는 $${blue}\\div${s}=${x}$칸, 빨간 막대는 $${red}\\div${s}=${y}$칸이다. ${test}이므로 $${limit}$칸에 관한 조건에 ${ok ? "맞는다" : "맞지 않는다"}.`,
    };
  });
  const good = exact.filter((row) => row.ok);
  check(misses.length === 2 && good.length === 2);
  const best = long ? good[0] : good[1];
  const next = long ? good[1] : good[0];
  const excluded = exact.find((row) => !row.ok)!;
  const answer = `한 칸에 $${best.s}$장, 파란 막대 $${best.x}$칸, 빨간 막대 $${best.y}$칸`;
  return {
    parameters: { blue, other, amount, scales, measure, goal, limit },
    branch: `${sum ? "두 막대의 칸 수 합" : "각 막대의 칸 수"}에 맞춰 가장 ${goal} 그리기`,
    content: `파란 우표는 $${blue}$장이고 ${given}. 두 색의 우표 수를 한 막대그래프에 그리려고 한다. 눈금 한 칸이 나타내는 양은 ${sizes} 중에서 고른다. 두 막대 모두 $0$에서 시작하여 눈금선에 꼭 맞게 끝나야 한다.\n\n${condition}. 두 막대를 될 수 있는 대로 ${goal} 그리려면 한 칸을 몇 장으로 해야 하는지와 두 막대의 칸 수를 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `${known}. 같은 그래프에서는 한 칸의 크기가 같으므로 $${blue}$장과 $${red}$장을 각각 같은 수만큼씩 묶어도 남는 우표가 없어야 한다.`,
      `한 칸이 나타내는 양이 ${long ? "작을수록 막대는 길어진다" : "클수록 막대는 짧아진다"}. 따라서 눈금선에 맞지 않는 경우를 먼저 빼고, 남은 경우에 칸 수 조건을 확인한다.`,
      ...misses,
      ...exact.map((e) => e.line),
      `조건에 맞는 두 눈금 중 $${best.s}$장이 $${next.s}$장보다 ${long ? "작으므로" : "크므로"} 두 막대를 모두 더 ${goal} 그릴 수 있다. 실제로 $${best.x}\\times${best.s}=${blue}$이고 $${best.y}\\times${best.s}=${red}$이므로 원래 두 색의 우표 수와 일치한다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 색 모두 남김없이 그릴 수 있는 눈금은 한 칸에 ${whole.map((s) => `$${s}$장`).join(", ")}임을 보인다.`,
        `파란 우표 $${blue}$장에 대해서만 눈금선에 맞는지를 모두 확인한다.`,
        `각 눈금의 장수만큼 거듭 더한 수를 쓰고 $${blue}$과 $${red}$이 모두 나오는 경우만 남긴다.`,
        `파란 막대만 눈금선에 맞는 $${scales.find((s) => blue % s === 0 && red % s !== 0)}$장도 허용한다.`,
      ),
      mark(
        `$${excluded.s}$장일 때의 $${excluded.length}$칸을 제외하고, $${best.s}$장과 $${next.s}$장을 비교하여 두 막대를 더 ${goal} 그리는 이유를 설명한다.`,
        `두 막대가 $${best.x}$칸과 $${best.y}$칸으로 조건에 맞음을 확인하나 다른 눈금과 비교하지 않는다.`,
        `남은 세 눈금으로 직접 막대를 그리고 ${sum ? "전체 칸 수" : "각 막대 길이"}가 조건에 맞는 그림끼리 길이를 비교한다.`,
        `눈금선에 맞는지만 보고 $${limit}$칸에 관한 조건을 어긴 $${excluded.s}$장을 선택한다.`,
      ),
    ],
  };
}

export const barScaleFamily = medium({
  id: "reasoning-g4-bar-scale",
  section: "1-5-2 막대그래프 그리기",
  title: "두 막대를 눈금선에 맞추는 가장 좋은 눈금",
  insight:
    "한 눈금이 두 수량을 모두 남김없이 나타내는지 판단한 뒤, 칸 수의 제한을 지키며 막대 길이를 비교해야 한다.",
  cases: facts.map(scaleCase),
  solve(content, figure) {
    const [a, red, total, more, list, what, cap, min, goal] = read(
      content,
      /^파란 우표는 \$([1-9]\d{1,2})\$장이고 (?:빨간 우표는 \$([1-9]\d{1,2})\$장이다|파란 우표와 빨간 우표를 합하면 \$([1-9]\d{1,2})\$장이다|빨간 우표는 파란 우표보다 \$([1-9]\d{1,2})\$장 더 많다)\. 두 색의 우표 수를 한 막대그래프에 그리려고 한다\. 눈금 한 칸이 나타내는 양은 ((?:\$[1-9]\d?\$장, ){4}\$[1-9]\d?\$장) 중에서 고른다\. 두 막대 모두 \$0\$에서 시작하여 눈금선에 꼭 맞게 끝나야 한다\.\n\n(두 막대의 칸 수를 합하여|두 막대가 각각) (?:\$([1-9]\d?)\$칸을 넘지 않아야|적어도 \$([1-9]\d?)\$칸은 되어야) 한다\. 두 막대를 될 수 있는 대로 (길게|짧게) 그리려면 한 칸을 몇 장으로 해야 하는지와 두 막대의 칸 수를 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    const scales = list.match(/\d+/g)!.map(Number);
    check(new Set(scales).size === scales.length);
    // Build both bars one cell at a time. Compare the legal drawings
    // by total coloured cells, without sorting scales or taking remainders.
    const drawings: { size: number; blue: number; red: number }[] = [];
    for (const size of scales) {
      let x = 1,
        y = 1;
      while (x * size < +a) x++;
      if (x * size !== +a) continue;
      const need = red ? +red : total ? +total : +more;
      const reading = (cells: number) =>
        red ? cells * size : total ? (cells + x) * size : (cells - x) * size;
      while (reading(y) < need) y++;
      if (reading(y) !== need) continue;
      const lengths = what.endsWith("각각") ? [x, y] : [x + y];
      if (lengths.some((n) => (cap ? n > +cap : n < +min))) continue;
      drawings.push({ size, blue: x, red: y });
    }
    check(drawings.length > 0);
    drawings.sort(
      (x, y) => (goal === "길게" ? -1 : 1) * (x.blue + x.red - y.blue - y.red),
    );
    const result = drawings[0];
    return `한 칸에 $${result.size}$장, 파란 막대 $${result.blue}$칸, 빨간 막대 $${result.red}$칸`;
  },
});
