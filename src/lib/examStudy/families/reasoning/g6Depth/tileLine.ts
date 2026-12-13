import { simplify } from "@/lib/elementary/math";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt } from "../upper/shared";
import { printed } from "./print";

type Comparison = "이상" | "초과" | "이하" | "미만";
type Reference = "all" | "white" | "length";
type TileLine = [
  total: number,
  blue: number,
  cap: number,
  tail: number,
  interval: number,
  numerator: number,
  denominator: number,
  comparison: Comparison,
  reference: Reference,
  width?: number,
];
const designs: TileLine[] = [
  [17, 7, 2, 1, 1, 1, 2, "이상", "all"],
  [23, 15, 5, 2, 2, 5, 2, "이상", "white"],
  [24, 17, 4, 4, 3, 6, 7, "이상", "length", 2],
  [19, 5, 3, 2, 1, 3, 4, "초과", "length", 5],
  [26, 4, 5, 4, 2, 1, 2, "초과", "white"],
  [22, 6, 4, 3, 3, 1, 2, "초과", "all"],
  [9, 7, 2, 2, 1, 3, 2, "이하", "white"],
  [22, 16, 2, 2, 2, 5, 6, "이하", "length", 3],
  [18, 15, 3, 2, 3, 5, 9, "이하", "all"],
  [15, 12, 3, 3, 1, 2, 3, "미만", "all"],
  [14, 6, 4, 3, 2, 3, 5, "미만", "length", 3],
  [13, 12, 3, 1, 3, 4, 3, "미만", "white"],
];

function compareFractions(a: number, b: number, p: number, q: number) {
  const left = a * q,
    right = p * b;
  const sign = left > right ? ">" : "<";
  return `$\\frac{${a}}{${b}}=\\frac{${left}}{${b * q}}${left === right ? "" : `${sign}\\frac{${right}}{${b * q}}`}=\\frac{${p}}{${q}}$`;
}

function tileLineCase([
  total,
  blue,
  cap,
  tail,
  interval,
  p,
  q,
  comparison,
  reference,
  width = 1,
]: TileLine): ReasoningCase {
  const measured = reference === "length";
  const basis = measured
    ? "줄의 전체 길이에 대한 파란 부분 길이"
    : reference === "white"
      ? "흰 타일 수에 대한 파란 타일 수"
      : "전체 타일 수에 대한 파란 타일 수";
  const given = `$\\frac{${p}}{${q}}$`;
  // Compare counts throughout the search, then check the original
  // reference quantity again on the constructed line.
  const white = measured ? (q - p) * width : q;
  const [num, den] = reference === "all" ? [p, q] : simplify(p, p + white);
  const target = `$\\frac{${num}}{${den}}$`;
  const conversion =
    reference === "all"
      ? []
      : [
          `확인할 때마다 새로 붙인 장수를 세므로 먼저 ${basis}의 비율이 ${given}일 때 전체 장수 중 파란 타일의 비율을 구한다.`,
          ...(measured
            ? [
                `흰 타일 한 장의 길이를 한 칸으로 놓는다. 파란 타일 한 장은 $${width}$칸이므로 전체 길이를 $${q}\\times${width}=${q * width}$칸으로 잡으면, 파란 부분은 $${p}\\times${width}=${p * width}$칸이고 흰 부분은 $${q * width}-${p * width}=${white}$칸이다.`,
                `파란 타일은 $${p * width}\\div${width}=${p}$장, 흰 타일은 $${white}$장에 해당한다.`,
              ]
            : [
                `흰 타일 수가 기준이므로 흰 타일 $${q}$장에 파란 타일 $${p}$장이 대응한다.`,
              ]),
          `전체 $${p}+${white}=${p + white}$장 중 파란 타일은 $${p}$장이므로 그 비율은 ${p === num ? target : `$\\frac{${p}}{${p + white}}=\\frac{${num}}{${den}}$`}이다. 흰 타일 수를 같게 맞춰 보면 파란 타일이 많을수록 ${measured ? "전체 길이 중 흰 부분의 비율과 전체 장수 중 흰 타일의 비율이 모두 작아진다" : "흰 타일 수에 대한 파란 타일 수의 비율이 커지고 전체에서 흰 타일이 차지하는 비율은 작아진다"}. 따라서 두 기준에서 파란 타일의 비율은 함께 커지므로 전체 장수에 대한 비율이 ${target} ${comparison}이면 된다.`,
        ];
  const high = comparison === "이상" || comparison === "초과";
  const strict = comparison === "초과" || comparison === "미만";
  const preferred = high ? "파란" : "흰",
    other = high ? "흰" : "파란";
  const extreme = high ? "가장 큰" : "가장 작은";
  const group = cap + 1;
  const checks = [];
  for (let i = interval; ; i += interval) {
    if (i > interval * cap * den * total)
      throw new Error("도달할 수 없는 목표입니다.");
    const forced = Math.floor((i + tail) / group);
    const extra = high ? i - forced : forced;
    const count = blue + extra,
      whole = total + i;
    const left = count * den,
      right = whole * num;
    const delta = high ? left - right : right - left;
    const hit = delta > 0 || (!strict && delta === 0);
    const rest = (i + tail) % group;
    const split = `$${tail}+${i}=${group}\\times${forced}${rest ? `+${rest}` : ""}$`;
    const plus =
      high && forced
        ? `파란 타일이 $${i}-${forced}=${extra}$장`
        : `파란 타일이 $${extra}$장`;
    const comparisonWork = compareFractions(count, whole, num, den);
    checks.push({
      i,
      count,
      whole,
      extra,
      equal: left === right,
      text: `$${i}$장을 더 붙이면 ${forced ? `${split}이므로 ${other} 타일은 적어도 $${forced}$장이다. 이만큼만 넣으면` : `앞의 $${tail}$장과 합쳐도 $${tail}+${i}=${tail + i}$장으로 연속해서 붙일 수 있는 $${cap}$장을 넘지 않는다. 모두 ${preferred} 타일로 놓으면`} 새로 붙인 ${plus}이어서 비율은 $\\frac{${blue}+${extra}}{${total}+${i}}=\\frac{${count}}{${whole}}$이다. 통분하면 ${comparisonWork}이다.`,
    });
    if (hit) break;
  }
  const last = checks[checks.length - 1];
  const pattern = range(1, last.i).map((n) =>
    (n + tail) % group === 0 ? other : preferred,
  );
  const actual = pattern
    .map((word) => (word === "파란" ? "파" : "흰"))
    .join("");
  const answer = `추가 $${last.i}$장, 전체 $${last.whole}$장`;
  const equal = checks.find((c) => c.equal)!;
  const finalWhite = last.whole - last.count;
  const finalBlue = last.count * width;
  const base = reference === "white" ? finalWhite : finalWhite + finalBlue;
  const verify =
    reference === "all"
      ? []
      : [
          `흰 타일은 $${last.whole}-${last.count}=${finalWhite}$장이다. ${measured ? `파란 부분은 $${last.count}\\times${width}=${finalBlue}$칸, 전체 길이는 $${finalBlue}+${finalWhite}=${base}$칸이다. ` : ""}${basis}의 비율을 처음 목표와 비교하면 ${compareFractions(finalBlue, base, p, q)}이므로 ‘${comparison}’ 조건에 맞는다.`,
        ];
  return printed({
    parameters: {
      total,
      blue,
      color: preferred,
      cap,
      tail,
      interval,
      reference,
      ...(measured ? { width } : {}),
      ratio: [p, q],
      comparison,
    },
    branch: comparison,
    content:
      `파란 타일과 흰 타일을 빈틈없이 한 줄로 붙이고 있습니다. 지금까지 붙인 $${total}$장 중 파란 타일은 $${blue}$장입니다. ` +
      `맨 끝에는 ${preferred} 타일이 정확히 $${tail}$장 이어져 있습니다. 줄 어디에서도 ${preferred} 타일은 연달아 $${cap}$장까지만 붙일 수 있습니다. ` +
      `${measured ? `파란 타일 한 장의 길이는 흰 타일 한 장의 $${width}$배입니다. ` : ""}이제부터 $${interval}$장씩 더 붙일 때마다 처음부터 붙인 ${basis}의 비율을 확인합니다. ` +
      `이 비율이 ${given} ${comparison}인 것을 가장 빨리 확인하려면 몇 장을 더 붙여야 하는지 구하고 그때의 전체 장수도 쓰세요. 실제로 이어 붙이는 방법 한 가지와 더 빠를 수 없는 까닭을 쓰세요.`,
    answer,
    steps: [
      ...conversion,
      `전체 장수를 기준으로 계산하면 확인할 때마다 기준량이 달라진다. 같은 장수를 추가한다면 ${preferred} 타일이 많을수록 파란 타일의 비율이 ${high ? "커지므로" : "작아지므로"} 매번 ${extreme} 비율을 살펴보면 된다.`,
      `맨 끝에 이미 붙인 ${preferred} 타일 $${tail}$장과 새 타일을 한 줄로 보아 앞에서부터 $${cap}+1=${group}$장씩 끊는다. 어느 묶음에나 ${other} 타일이 적어도 한 장은 있어야 한다. 이미 붙인 $${tail}$장은 모두 ${preferred} 타일이므로 필요한 ${other} 타일은 전부 새로 붙여야 한다.`,
      `각 묶음의 처음 $${cap}$장을 ${preferred} 타일로, 마지막 한 장을 ${other} 타일로 놓고 묶음이 안 되는 끝부분에는 ${preferred} 타일만 놓는다. 그러면 연달아 붙이는 제한을 지키면서 각 확인 시점에 필요한 만큼만 ${other} 타일을 쓰게 된다.`,
      `앞으로 $${interval}$장씩 더 붙인 뒤에만 확인한다. 이 방법으로 얻는 비율을 ${target}와 비교하기 위해 두 분모의 곱으로 통분한다.`,
      ...checks.map((row) => row.text),
      `$${equal.i}$장을 더 붙일 때 비율이 ${target}와 같다. ‘${comparison}’에는 같은 값이 ${strict ? "포함되지 않으므로 이때는 조건에 맞지 않는다" : "포함되므로 이때 조건에 맞는다"}. $${last.i}$장을 더 붙이기 전의 모든 확인 시점에는 ${extreme} 비율로도 조건을 만족하지 못한다.`,
      `파란 타일을 ‘파’, 흰 타일을 ‘흰’으로 적으면 추가하는 순서는 ‘${actual}’이다. 앞의 ${preferred} 타일 $${tail}$장을 이어 세어도 연속해서 붙인 ${preferred} 타일은 $${cap}$장을 넘지 않는다. 추가한 파란 타일은 $${last.extra}$장이고, $${last.i}=${interval}\\times${checks.length}$이므로 이때 확인할 수 있다.`,
      `전체 $${total}+${last.i}=${last.whole}$장 중 파란 타일이 $${blue}+${last.extra}=${last.count}$장이다. 장수로 구한 비율은 $\\frac{${last.count}}{${last.whole}}$로 앞의 계산과 같다.`,
      ...verify,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      reference === "all"
        ? {
            full: `처음 $${total}$장에 더 붙인 장수를 보태어 기준량을 구하고, 파란 타일도 처음 $${blue}$장과 새로 붙인 것의 합으로 세어 ${target}와 비교한다.`,
            partial: `전체 장수를 기준량으로 잡지만 처음 붙인 파란 타일 $${blue}$장을 빠뜨린다.`,
            alternative: `흰 타일의 비율이 $1-\\frac{${p}}{${q}}=\\frac{${q - p}}{${q}}$ ${high ? (strict ? "미만" : "이하") : strict ? "초과" : "이상"}인 첫 시점을 찾는다.`,
            error: `더 붙인 타일만 세어 그중 파란 타일의 비율이 ${target} ${comparison}이면 충분하다고 본다.`,
          }
        : {
            full: `${basis}의 비율 ${given}을 전체 장수에 대한 비율 ${target}로 바꾸고 크기를 비교하는 방향이 유지되는 까닭을 설명한다.`,
            partial: measured
              ? `파란 부분의 길이를 $${width}$로 나누어 장수를 구해야 함을 알지만 전체 장수를 복원하지 못한다.`
              : `기준인 흰 타일 $${q}$장과 파란 타일 $${p}$장을 찾지만 전체 장수와 연결하지 못한다.`,
            alternative: `확인할 때마다 ${measured ? `파란 타일 수에 $${width}$를 곱한 길이와 두 색의 길이의 합으로` : "파란 타일 수를 흰 타일 수로 나누어"} 지면에서 요구한 비율을 직접 계산하여 ${given}와 비교한다.`,
            error: measured
              ? `한 장의 길이가 $${width}$배인 점을 빠뜨리고 ${given}을 그대로 장수의 비율로 쓴다.`
              : `흰 타일 $${q}$장을 전체로 잘못 보아 파란 타일 수를 $${p + q}$ 대신 $${q}$로 나눈 값을 전체에 대한 비율로 쓴다.`,
          },
      {
        full: `추가 장수가 같으면 ${preferred} 타일을 가장 많이 쓸 때 목표에 유리함을 보이고, 앞의 $${tail}$장까지 포함해 $${group}$장당 적어도 한 장은 ${other} 타일이어야 함을 설명한다.`,
        partial: `${preferred} 타일을 최대한 많이 써야 함은 알지만 맨 끝의 $${tail}$장을 반영하지 못한다.`,
        alternative: `${other} 타일을 먼저 몇 장 쓸지 정하고 그 앞에 $${cap - tail}$장까지, 그 뒤 틈마다 $${cap}$장까지 ${preferred} 타일을 채울 수 있음을 보인다.`,
        error: `이미 $${tail}$장이 이어져 있는데도 처음에 ${preferred} 타일을 $${cap}$장 더 붙일 수 있다고 본다.`,
      },
      {
        full: `$${interval}$장씩 늘릴 때마다 가능한 ${extreme} 비율을 구해 이전 확인 시점을 모두 배제하고, $${equal.i}$장일 때 ${target}와 같은 경우를 ‘${comparison}’에 맞게 처리한다.`,
        partial: `$${last.i}$장 뒤에 $\\frac{${last.count}}{${last.whole}}$가 가능함을 구했지만 앞선 확인을 모두 따지지 못한다.`,
        alternative: `확인 시점마다 전체 장수에서 ${target} ${comparison}에 필요한 파란 타일 수를 구하고 연속 제한 아래 가능한 수와 비교한다.`,
        error: `$${equal.i}$장을 더 붙여 ${target}와 같을 때도 ${strict ? "목표를 달성했다고" : "목표에 미치지 못했다고"} 본다.`,
      },
      {
        full: `‘${actual}’처럼 실제로 붙일 수 있는 배열을 제시하고, $${last.whole}$장 중 파란 타일 $${last.count}$장과 확인 간격을 검산한다.`,
        partial: `$${last.extra}$장의 파란 타일이 더 필요하다는 계산은 보이지만 제한을 지키는 배열을 제시하지 못한다.`,
        alternative: `${preferred} 타일을 연속해서 놓는 장수와 ${other} 타일의 위치를 차례로 적고, 맨 끝 $${tail}$장과 만나는 부분도 점검한다.`,
        error: `파란 타일 $${last.extra}$장을 더한 뒤에도 처음의 $${total}$장을 분모로 쓴다.`,
      },
    ],
  });
}

export const tileLine: ReasoningFamily = {
  id: "reasoning-g6-tile-line",
  grade: "초6",
  section: "1-4-3 비율",
  difficulty: "심화상",
  title: "연속 제한이 있는 타일 줄의 첫 확인 시점",
  insight:
    "기준량이 늘어날 때마다 만들 수 있는 가장 유리한 비율의 한계를 찾고, 이미 이어진 색과 확인 간격까지 지키는 배열을 직접 만들어야 한다.",
  cases: designs.map(tileLineCase),
  solve(content, figure) {
    const [n0, b0, color, t0, c0, length0, k0, basis, p0, q0, op] = readPrompt(
      content,
      /^파란 타일과 흰 타일을 빈틈없이 한 줄로 붙이고 있습니다\. 지금까지 붙인 \$([1-9]\d?)\$장 중 파란 타일은 \$([1-9]\d?)\$장입니다\. 맨 끝에는 (파란|흰) 타일이 정확히 \$([1-9])\$장 이어져 있습니다\. 줄 어디에서도 \3 타일은 연달아 \$([1-9])\$장까지만 붙일 수 있습니다\. (?:파란 타일 한 장의 길이는 흰 타일 한 장의 \$([2-5])\$배입니다\. )?이제부터 \$([1-9])\$장씩 더 붙일 때마다 처음부터 붙인 (전체 타일 수에 대한 파란 타일 수|흰 타일 수에 대한 파란 타일 수|줄의 전체 길이에 대한 파란 부분 길이)의 비율을 확인합니다\. 이 비율이 \$\\frac\{([1-9])\}\{([1-9])\}\$ (이상|초과|이하|미만)인 것을 가장 빨리 확인하려면 몇 장을 더 붙여야 하는지 구하고 그때의 전체 장수도 쓰세요\. 실제로 이어 붙이는 방법 한 가지와 더 빠를 수 없는 까닭을 쓰세요\.$/,
      figure,
    );
    const [all, blue, tail, cap, interval, p, q] = [
      n0,
      b0,
      t0,
      c0,
      k0,
      p0,
      q0,
    ].map(Number);
    const increase = op === "이상" || op === "초과",
      strict = op === "초과" || op === "미만";
    const relative = basis.startsWith("흰");
    const width = Number(length0 || 1);
    const capped = color === "파란" ? blue : all - blue;
    if (
      blue >= all ||
      tail > cap ||
      capped < tail ||
      capped - tail > (all - capped) * cap ||
      Boolean(length0) !== basis.startsWith("줄") ||
      (!relative && p >= q)
    )
      throw new Error("처음 타일 줄이나 목표 비율을 확인하세요.");
    // Track the best blue count for each attainable trailing run. Among
    // prefixes with that same run any subsequent choices are identical.
    let best = new Map([[tail, blue]]);
    const span = interval * (cap + 1);
    // A whole span can always repeat the optimal block (opposite colour
    // followed by cap copies, or all uncapped). Either no span can improve
    // the comparison, or this adds at least one integer unit per span.
    const bound = (all * Math.max(p, q) * width + 1) * span;
    for (let added = 1; added <= bound; added++) {
      const next = new Map<number, number>();
      for (const [streak, seen] of best)
        for (const useBlue of [false, true]) {
          const run = useBlue === (color === "파란") ? streak + 1 : 0;
          if (run > cap) continue;
          const count = seen + Number(useBlue);
          const prev = next.get(run);
          if (prev === undefined || (increase ? count > prev : count < prev))
            next.set(run, count);
        }
      best = next;
      if (added % interval !== 0) continue;
      for (const count of best.values()) {
        const white = all + added - count;
        const part = count * width;
        const reference = relative ? white : part + white;
        const margin = (part * q - reference * p) * (increase ? 1 : -1);
        if (margin > 0 || (!strict && margin === 0))
          return `추가 $${added}$장, 전체 $${all + added}$장`;
      }
    }
    throw new Error("목표를 확인할 수 없습니다.");
  },
};
