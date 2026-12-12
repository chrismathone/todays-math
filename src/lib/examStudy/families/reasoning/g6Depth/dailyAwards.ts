import type { ReasoningCase, ReasoningFamily } from "../types";
import { gcd, lcm } from "@/lib/elementary/math";
import { readPrompt, requireResults } from "../upper/shared";
import { printed } from "./print";

type RecordOfWork =
  | [source: "raw", counts: [number, number, number, number]]
  | [
      source: "days" | "first",
      ratios: [number, number, number, number, number, number],
    ];
type Award = [
  ...RecordOfWork,
  total: number,
  comparison: "equal" | "larger" | "smaller" | "team",
  change?: number,
];

// The same-day ratios alone do not tell us how much work was done on
// each day. A cross-day ratio can refer to all work or to just one class.
const awards: Award[] = [
  ["raw", [4, 2, 9, 15], 120, "equal"],
  ["days", [1, 2, 5, 1, 5, 4], 54, "equal"],
  ["first", [3, 1, 2, 3, 9, 4], 220, "equal"],
  ["raw", [10, 25, 8, 2], 210, "larger", 12],
  ["days", [2, 1, 1, 3, 3, 5], 96, "larger", 10],
  ["first", [3, 2, 3, 5, 4, 5], 240, "larger", 6],
  ["raw", [4, 1, 2, 4], 165, "smaller", 14],
  ["days", [1, 4, 2, 1, 5, 2], 105, "smaller", 14],
  ["first", [1, 3, 5, 3, 6, 5], 64, "smaller", 6],
  ["raw", [1, 2, 6, 2], 132, "team", 10],
  ["days", [1, 5, 2, 1, 2, 3], 60, "team", 6],
  ["first", [3, 1, 3, 5, 4, 3], 80, "team", 6],
];

function awardsCase([
  source,
  record,
  total,
  comparison,
  change = 0,
]: Award): ReasoningCase {
  const [p, q, r, s] = record;
  const [u, v] = record.length === 6 ? [record[4], record[5]] : [0, 0];
  const data =
    source === "raw"
      ? `가 반과 나 반은 첫날 각각 $${p}$개, $${q}$개, 이튿날 각각 $${r}$개, $${s}$개의 책갈피를 만들었습니다.`
      : `가 반과 나 반이 만든 책갈피 수의 비는 첫날 $${p}:${q}$, 이튿날 $${r}:${s}$입니다. ${source === "days" ? "두 반을 합쳐" : "가 반만 보면"} 첫날과 이튿날 만든 수의 비는 $${u}:${v}$입니다.`;
  const observation =
    comparison === "team"
      ? `두 방법에 따라 가 반이 받는 붙임딱지 수의 차는 $${change}$장입니다.`
      : `두 반이 이틀 동안 받는 붙임딱지 수의 차는 날마다 나눌 때가 한꺼번에 나눌 때${comparison === "equal" ? "와 같습니다" : `보다 $${change}$장 더 ${comparison === "larger" ? "큽니다" : "작습니다"}`}.`;
  const firstGcd = gcd(p, q),
    nextGcd = gcd(r, s);
  const a = p / firstGcd,
    b = q / firstGcd,
    c = r / nextGcd,
    d = s / nextGcd;
  const byDay = source === "days";
  const unit = lcm(byDay ? a + b : a, byDay ? c + d : c);
  const x = source === "raw" ? firstGcd : (u * unit) / (byDay ? a + b : a);
  const y = source === "raw" ? nextGcd : (v * unit) / (byDay ? c + d : c);
  const pooledA = x * a + y * c,
    pooledB = x * b + y * d;
  const once = (total * pooledA) / (pooledA + pooledB);
  const onceB = total - once;
  const original = Math.abs(once - onceB);
  const diff =
    original +
    (comparison === "larger" ? change : comparison === "smaller" ? -change : 0);
  const personal = comparison === "team";
  const least = personal ? once - change : (total - diff) / 2;
  const most = personal ? once + change : total - least;
  const basis =
    source === "raw"
      ? []
      : [
          `첫날의 한 몫과 이튿날의 한 몫이 같은 크기라고 할 수 없으므로 두 비의 수를 그대로 더할 수 없다. ${byDay ? "하루 전체" : "가 반"}에 해당하는 수 $${byDay ? a + b : a}$와 $${byDay ? c + d : c}$의 공배수 $${unit}$을 한 단위로 하여 두 날의 양을 같은 눈금으로 맞춘다.`,
          `실제 개수를 몰라도 이틀의 비가 같도록 ${byDay ? "두 반 전체를" : "가 반의 양을"} 첫날 $${u}\\times${unit}=${u * unit}$칸, 이튿날 $${v}\\times${unit}=${v * unit}$칸으로 놓을 수 있다. ${byDay ? "두 반 전체를 나누므로 각 비의 두 수를 더한 값으로" : "가 반의 양이므로 각 비의 앞의 수로"} 나누면 한 몫은 첫날 $${u * unit}\\div${byDay ? `(${a}+${b})` : a}=${x}$칸, 이튿날 $${v * unit}\\div${byDay ? `(${c}+${d})` : c}=${y}$칸이다.`,
          `가 반은 $${x}\\times${a}=${x * a}$칸과 $${y}\\times${c}=${y * c}$칸, 나 반은 $${x}\\times${b}=${x * b}$칸과 $${y}\\times${d}=${y * d}$칸이다.`,
        ];
  const bundle = lcm(a + b, c + d);
  const count = total / bundle,
    day1 = (bundle * a) / (a + b),
    day2 = (bundle * c) / (c + d);
  const shift = Math.abs(day1 - day2);
  const base = day2 * count;
  const grow = day1 > day2;
  const cases = [least, most].map((goal) => {
    const needed = Math.abs(base - goal);
    const n = Math.floor(needed / shift),
      rem = needed % shift;
    const first = bundle * n,
      second = total - first;
    const firstA = n * day1,
      lastA = (count - n) * day2;
    const other = total - goal;
    const ahead = goal > other ? "가" : "나";
    const delta = `${Math.max(goal, base)}-${Math.min(goal, base)}=${needed}`;
    const explanation =
      `가 반이 $${goal}$장을 받으려면 $${delta}$장만큼 ${grow ? "늘어야" : "줄어야"} 한다. ` +
      (rem
        ? `$${needed}=${shift}\\times${n}+${rem}$이므로 온전한 묶음으로는 맞출 수 없다.`
        : `$${needed}\\div${shift}=${n}$묶음을 첫날에 배정하면 되므로 첫날 $${bundle}\\times${n}=${first}$장, 이튿날 $${total}-${first}=${second}$장이다.`);
    const check = personal
      ? `가 반이 한꺼번에 받을 때와의 차는 $${Math.max(goal, once)}-${Math.min(goal, once)}=${change}$장`
      : `두 반의 차는 $${Math.max(goal, other)}-${Math.min(goal, other)}=${diff}$장`;
    return {
      rem,
      first,
      second,
      ahead,
      goal,
      explanation,
      verify: `첫날 $${first}$장, 이튿날 $${second}$장이면 가 반의 몫은 각각 $${day1}\\times${n}=${firstA}$장, $${day2}\\times(${count}-${n})=${lastA}$장이다. 가 반은 $${firstA}+${lastA}=${goal}$장, 나 반은 $${total}-${goal}=${other}$장으로 ${ahead} 반이 더 받는다. ${check}으로 기록에 맞는다.`,
    };
  });
  const possible = cases
    .filter((row) => row.rem === 0)
    .sort((x, y) => x.first - y.first);
  const answer = possible
    .map((row) => `($${row.first}$장, $${row.second}$장, ${row.ahead} 반)`)
    .join(", ");
  const hit = possible[0],
    miss = cases.find((row) => row.rem);
  return printed({
    parameters: {
      source,
      record,
      total,
      comparison,
      ...(comparison !== "equal" ? { change } : {}),
    },
    branch: comparison,
    content:
      data +
      ` 칭찬 붙임딱지 $${total}$장을 두 날에 나누어 배정하고, 날마다 그날의 책갈피 수의 비로 두 반에 남김없이 나누어 주었습니다. ` +
      `이틀 동안 각 반이 만든 수의 비로 전부를 한꺼번에 나누는 방법과 비교했습니다. ${observation} ` +
      `첫날과 이튿날에 각각 배정한 장수와 이틀 동안 실제로 더 많이 받은 반을 짝지어 가능한 경우를 모두 구하고 그 까닭을 설명하세요.`,
    answer,
    steps: [
      `한꺼번에 나누었을 때의 몫을 알아야 비교 기록에서 실제로 받은 장수를 찾을 수 있다. 먼저 이틀 동안 각 반이 만든 책갈피 수의 비를 구한다.`,
      ...basis,
      `이틀을 합치면 가 반은 $${x * a}+${y * c}=${pooledA}$${source === "raw" ? "개" : "칸"}, 나 반은 $${x * b}+${y * d}=${pooledB}$${source === "raw" ? "개" : "칸"}이다. 한꺼번에 나누면 가 반은 $${total}\\times\\frac{${pooledA}}{${pooledA}+${pooledB}}=\\frac{${total * pooledA}}{${pooledA + pooledB}}=${once}$장${personal ? "이다" : `이고 나 반은 $${total}-${once}=${onceB}$장이다. 두 반의 차는 $${Math.max(once, onceB)}-${Math.min(once, onceB)}=${original}$장이다`}.`,
      personal
        ? `가 반이 어느 방법으로 더 많이 받는지는 아직 모른다. 실제 받은 장수는 $${once}-${change}=${least}$장 또는 $${once}+${change}=${most}$장이다.`
        : `실제 두 반의 차는 ${comparison === "equal" ? `한꺼번에 나눌 때와 같은 $${original}$` : `$${original}${comparison === "larger" ? "+" : "-"}${change}=${diff}$`}장이다. 더 받은 반에서 차이만큼 덜어 내면 두 반의 몫이 같다. 적은 쪽은 $(${total}-${diff})\\div2=${least}$장, 많은 쪽은 $${total}-${least}=${most}$장이다. 가 반이 적게 받을 때와 많이 받을 때를 모두 살핀다.`,
      `날짜별로 가장 간단한 비를 쓰면 $${a}:${b}$와 $${c}:${d}$이다. 따라서 첫날 장수는 $${a}+${b}=${a + b}$의 배수이고 이튿날 장수는 $${c}+${d}=${c + d}$의 배수이다. 전체 $${total}$장도 두 수의 공배수이므로 전체에서 이튿날 몫을 뺀 첫날 장수는 $${c + d}$의 배수이기도 하다.`,
      `두 수의 최소공배수 $${bundle}$장을 한 묶음으로 세면 모두 $${total}\\div${bundle}=${count}$묶음이다. 한 묶음을 첫날에 나누면 가 반은 $${bundle}\\div${a + b}\\times${a}=${day1}$장, 이튿날에 나누면 $${bundle}\\div${c + d}\\times${c}=${day2}$장을 받는다.`,
      `비교를 위해 모두 이튿날 몫으로 놓으면 가 반은 $${day2}\\times${count}=${base}$장이다. 첫날 몫을 한 묶음씩 늘릴 때마다 이튿날 몫은 한 묶음씩 줄어 가 반이 받는 수는 $${Math.max(day1, day2)}-${Math.min(day1, day2)}=${shift}$장씩 ${grow ? "늘어난다" : "줄어든다"}.`,
      ...cases.map((row) => row.explanation),
      ...possible.map((row) => row.verify),
      `따라서 (첫날, 이튿날, 더 많이 받은 반) 순서로 쓴 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${source === "raw" ? "각 반의 개수를 더해" : byDay ? `날짜별 전체를 $${u}:${v}$로 맞추어` : `가 반의 양을 $${u}:${v}$로 맞추어`} 이틀을 합친 비 $${pooledA}:${pooledB}$와 같은 비를 찾고 한꺼번에 나눌 때 가 반의 $${once}$장을 구한다.`,
        partial: `첫날 $${a}:${b}$와 이튿날 $${c}:${d}$를 구별하지만 두 날의 서로 다른 양을 반영하지 못한다.`,
        alternative: `${source === "raw" ? `첫날 $${p}+${q}=${p + q}$칸과 이튿날 $${r}+${s}=${r + s}$칸의 띠를 그리고` : byDay ? `두 날의 전체를 $${u}:${v}$로 나타낸 띠를 그리고` : `가 반의 양이 $${u}:${v}$가 되도록 띠를 그린 뒤 날짜별 비에 맞게 나 반의 칸을 덧붙이고`} 가 반의 칸을 모두 칠해 전체에서 차지하는 비율을 구한다.`,
        error: `날짜별로 간단히 한 비에서 앞의 수끼리, 뒤의 수끼리 더하여 이틀의 비를 $${a + c}:${b + d}$로 본다.`,
      },
      {
        full: `${personal ? "가 반이 두 방법 중 어느 쪽에서 더 받을지" : "어느 반이 실제로 더 많이 받을지"} 두 경우 모두 고려해 가 반의 후보 $${least}$장과 $${most}$장을 구한다.`,
        partial: `가 반의 $${least}$장 또는 $${most}$장 중 한 가지만 구한다.`,
        alternative: personal
          ? `$${once}$장에서 양쪽으로 $${change}$장씩 떨어진 수를 수직선에 표시한다.`
          : `두 몫의 합 $${total}$에 차 $${diff}$를 보태고 똑같이 둘로 나누어 큰 쪽을 먼저 구한다.`,
        error: personal
          ? `$${change}$장이 두 반 사이의 차라고 생각한다.`
          : `한꺼번에 나누면 ${once > onceB ? "가" : "나"} 반이 더 받는다는 이유로 실제로도 반드시 그 반이 더 받는다고 본다.`,
      },
      {
        full: `두 날에 모두 맞는 $${bundle}$장 묶음을 사용하여 첫날에 한 묶음 더 배정할 때마다 가 반이 받는 붙임딱지 수가 $${shift}$장씩 ${grow ? "늘어나는" : "줄어드는"} 이유를 보인다.`,
        partial: `첫날 배정한 장수가 $${a + b}$의 배수임을 알지만 이튿날의 조건을 함께 적용하지 못한다.`,
        alternative: `첫날 장수를 $${a + b}$장씩 늘려 이튿날 몫이 $${c + d}$의 배수인 경우만 남기고 가 반이 받는 수를 매번 계산한다.`,
        error: `첫날 한 묶음에서 받는 $${day1}$장을 그대로 더하고 이튿날에 받을 $${day2}$장이 사라지는 점을 빠뜨린다.`,
      },
      {
        full: `가 반이 받을 두 후보를 모두 조사하여 ${miss ? "맞지 않는 후보를 제외하고" : "가능한 두 배분을 복원하고"} 날짜별 장수와 두 반의 실제 몫을 대조한다.`,
        partial: `첫날 $${hit.first}$장일 때 가 반이 $${hit.goal}$장을 받는다는 확인만 하고 다른 경우를 다루지 않는다.`,
        alternative: `나 반의 몫을 기준으로 각 배분을 직접 계산하고 합계 $${total}$장과 비교 기록을 확인한다.`,
        error: miss
          ? `가 반이 $${miss.goal}$장을 받도록 맞출 때 $${shift}$장씩 세면 $${miss.rem}$장이 남아도 허용한다.`
          : `첫날 $${hit.first}$장인 배분만 인정하고 첫날 $${possible[1].first}$장인 경우를 빠뜨린다.`,
      },
    ],
  });
}

export const dailyAwards: ReasoningFamily = {
  id: "reasoning-g6-daily-awards",
  grade: "초6",
  section: "2-4-5 비례배분",
  difficulty: "심화상",
  title: "날마다 나눈 몫과 한꺼번에 나눈 몫",
  insight:
    "두 날의 기준량을 맞춰 합친 비를 구하고, 같은 묶음을 어느 날에 배정하느냐에 따라 한 반의 몫이 달라지는 양으로 가능한 배분을 역으로 찾아야 한다.",
  cases: awards.map(awardsCase),
  solve(content, figure) {
    const [
      rawA,
      rawB,
      rawC,
      rawD,
      aa,
      bb,
      cc,
      dd,
      source,
      u0,
      v0,
      t0,
      same,
      change,
      direction,
      gap,
    ] = readPrompt(
      content,
      /^(?:가 반과 나 반은 첫날 각각 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개, 이튿날 각각 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개의 책갈피를 만들었습니다|가 반과 나 반이 만든 책갈피 수의 비는 첫날 \$([1-9]\d?):([1-9]\d?)\$, 이튿날 \$([1-9]\d?):([1-9]\d?)\$입니다\. (두 반을 합쳐|가 반만 보면) 첫날과 이튿날 만든 수의 비는 \$([1-9]\d?):([1-9]\d?)\$입니다)\. 칭찬 붙임딱지 \$([1-9]\d{0,2})\$장을 두 날에 나누어 배정하고, 날마다 그날의 책갈피 수의 비로 두 반에 남김없이 나누어 주었습니다\. 이틀 동안 각 반이 만든 수의 비로 전부를 한꺼번에 나누는 방법과 비교했습니다\. (?:두 반이 이틀 동안 받는 붙임딱지 수의 차는 날마다 나눌 때가 한꺼번에 나눌 때(?:(와 같습니다)|보다 \$([1-9]\d?)\$장 더 (큽니다|작습니다))|두 방법에 따라 가 반이 받는 붙임딱지 수의 차는 \$([1-9]\d?)\$장입니다)\. 첫날과 이튿날에 각각 배정한 장수와 이틀 동안 실제로 더 많이 받은 반을 짝지어 가능한 경우를 모두 구하고 그 까닭을 설명하세요\.$/,
      figure,
    );
    const [a, b, c, d, u, v, total] = [
      rawA || aa,
      rawB || bb,
      rawC || cc,
      rawD || dd,
      u0 || 0,
      v0 || 0,
      t0,
    ].map(Number);
    // Direct weighted shares, with weights reconstructed independently
    // from the daily total ratio or the two observations of class 가.
    const pooled = rawA
      ? (total * (a + c)) / (a + b + c + d)
      : source === "두 반을 합쳐"
        ? (total * (u * a * (c + d) + v * c * (a + b))) /
          ((u + v) * (a + b) * (c + d))
        : (total * (u + v) * a * c) / (u * c * (a + b) + v * a * (c + d));
    if (!Number.isInteger(pooled))
      throw new Error("한꺼번에 낱장으로 나눌 수 없습니다.");
    const delta =
      same || gap
        ? 0
        : direction === "큽니다"
          ? Number(change)
          : -Number(change);
    const results: string[] = [];
    for (let first = 1; first < total; first++) {
      const x = (first * a) / (a + b),
        y = ((total - first) * c) / (c + d);
      if (!Number.isInteger(x) || !Number.isInteger(y)) continue;
      const received = x + y,
        other = total - received;
      const match = gap
        ? Math.abs(pooled - received) === Number(gap)
        : Math.abs(received - other) - Math.abs(2 * pooled - total) === delta;
      if (!match) continue;
      if (received === other) throw new Error("두 반의 몫이 같습니다.");
      results.push(
        `($${first}$장, $${total - first}$장, ${received > other ? "가" : "나"} 반)`,
      );
    }
    return requireResults(results).join(", ");
  },
};
