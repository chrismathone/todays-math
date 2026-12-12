import { gcd } from "@/lib/elementary/math";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  lcm,
  numbers,
  range,
  readPrompt,
  requireResults,
  tuples,
} from "../upper/shared";
import { printed } from "./print";

type Tickets = [
  known: "가" | "나",
  a: number,
  b: number, // known class : class with a torn label
  numerator: number,
  denominator: number, // 가 morning : afternoon, 나 morning / all tickets
  e: number,
  f: number, // smaller : larger for the other class
  period: "오전" | "오후",
  clue: "lead" | "gap" | "both",
  count: number,
];

const records: Tickets[] = [
  ["가", 3, 2, 5, 1, 3, 5, "오전", "lead", 80],
  ["나", 5, 2, 3, 7, 3, 5, "오전", "lead", 18],
  ["가", 5, 2, 1, 4, 3, 5, "오후", "lead", 70],
  ["나", 5, 3, 5, 48, 1, 2, "오후", "lead", 52],
  ["가", 2, 5, 1, 3, 1, 2, "오전", "gap", 51],
  ["나", 5, 4, 4, 9, 1, 2, "오전", "gap", 40],
  ["가", 5, 2, 1, 4, 1, 5, "오후", "gap", 77],
  ["나", 5, 4, 5, 36, 3, 5, "오후", "gap", 10],
  ["가", 3, 4, 2, 1, 1, 4, "오전", "both", 52],
  ["나", 4, 3, 2, 21, 1, 2, "오전", "both", 40],
  ["가", 5, 4, 3, 2, 1, 5, "오후", "both", 32],
  ["나", 2, 3, 1, 15, 1, 2, "오후", "both", 22],
];

function festivalCase([
  known,
  a,
  b,
  num,
  den,
  e,
  f,
  period,
  clue,
  count,
]: Tickets): ReasoningCase {
  const other = known === "가" ? "나" : "가";
  const am = period === "오전";
  const opposite = am ? "오후" : "오전";
  const record =
    clue === "lead"
      ? `두 반을 합하면 ${period}권이 ${opposite}권보다 $${count}$장 많습니다.`
      : clue === "gap"
        ? `두 반의 ${period}권 장수의 차는 $${count}$장입니다.`
        : `두 반의 ${period}권은 합해서 $${count}$장입니다.`;

  const fraction = known === "나";
  const condition = fraction
    ? `${known} 반의 오전권은 두 반의 체험권 전체의 $\\frac{${num}}{${den}}$입니다.`
    : `${known} 반의 오전권과 오후권의 비는 $${num}:${den}$입니다.`;
  let c = num,
    d = den;
  const opening: string[] = [];
  if (fraction) {
    const all = lcm(a + b, den);
    const klass = (all / (a + b)) * a;
    const morning = (all / den) * num;
    const later = klass - morning;
    const scale = gcd(morning, later);
    c = morning / scale;
    d = later / scale;
    opening.push(
      `오전권의 비율은 두 반의 전체를 기준으로 주어졌다. 같은 기준으로 비교하면 ${known} 반 전체의 몫은 $\\frac{${a}}{${a}+${b}}=\\frac{${a}}{${a + b}}$이고 오전권의 몫은 $\\frac{${num}}{${den}}$이다.`,
      `전체를 똑같이 $${all}$칸으로 나누어 보면 ${known} 반은 $${all}\\div${a + b}\\times${a}=${klass}$칸, 그중 오전권은 $${all}\\div${den}\\times${num}=${morning}$칸이다. 오후권은 $${klass}-${morning}=${later}$칸이므로 오전권과 오후권의 비는 $${morning}:${later}${scale === 1 ? "" : `=${c}:${d}`}$이다.`,
    );
  }
  // All three ratios in the authored questions are reduced. Find the
  // smallest whole allocation that can actually be split on both sides.
  const unit = range(1, (c + d) * (e + f)).find(
    (n) => (n * a) % (c + d) === 0 && (n * b) % (e + f) === 0,
  )!;
  const classA = unit * a;
  const classB = unit * b;
  const total = classA + classB;
  const left = classA / (c + d),
    right = classB / (e + f);
  const x = left * c,
    y = left * d,
    small = right * e,
    large = right * f;
  const demand =
    clue === "both"
      ? `${period}권의 합`
      : clue === "gap"
        ? `두 반의 ${period}권 장수 차이`
        : `${period}권 수에서 ${opposite}권 수를 뺀 차이`;
  const rows = ["오전", "오후"].map((more, i) => {
    const [u, v] = i === 0 ? [large, small] : [small, large];
    const p = am ? x : y,
      q = am ? u : v;
    const lead = (am ? y : x) + (am ? v : u);
    const result =
      clue === "lead" ? p + q - lead : clue === "gap" ? Math.abs(p - q) : p + q;
    const calculation =
      clue === "lead"
        ? `(${p}+${q})-(${am ? y : x}+${am ? v : u})=${p + q}-${lead}`
        : clue === "gap"
          ? `${Math.max(p, q)}-${Math.min(p, q)}`
          : `${p}+${q}`;
    const times = Math.floor(count / result);
    const rem = count % result;
    const group = [x * times, y * times, u * times, v * times];
    const [m, n, s, t] = group;
    const [first, second] = am ? [m, s] : [n, t];
    const check =
      clue === "lead"
        ? `(${first}+${second})-(${am ? n : m}+${am ? t : s})=${first + second}-${lead * times}`
        : clue === "gap"
          ? `${Math.max(first, second)}-${Math.min(first, second)}`
          : `${first}+${second}`;
    return { more, u, v, result, calculation, times, rem, group, check };
  });
  const valid = rows.filter((row) => !row.rem);
  const answer = valid
    .map(
      ({ more, times }) =>
        `${other} 반 ${more}권이 더 많을 때 전체 $${total * times}$장`,
    )
    .join(", ");
  const first = valid[0],
    invalid = rows.find((row) => row.rem);
  const pairList = tuples(range(1, unit).map((n) => [a * n, b * n]));
  return printed({
    parameters: {
      known,
      classes: [a, b],
      ...(fraction ? { morningOfAll: [num, den] } : { sessions: [num, den] }),
      unordered: [e, f],
      period,
      clue,
      count,
    },
    branch: clue,
    content:
      `축제 체험권을 ${known} 반과 ${other} 반에 $${a}:${b}$의 비로 나누어 주었습니다. 두 반은 받은 체험권을 각각 오전권과 오후권으로 나누었습니다. ` +
      `${condition} ${other} 반은 적은 쪽과 많은 쪽의 비가 $${e}:${f}$인데 어느 쪽이 더 많은지는 기록에 없습니다. ` +
      `${record} ${other} 반에서 장수가 더 많은 쪽과 두 반의 전체 체험권 장수를 짝지어 가능한 경우를 모두 쓰고, 빠짐없이 찾은 까닭을 설명하세요.`,
    answer,
    steps: [
      ...opening,
      `두 반에 나누어 준 뒤에도 각 반에서 오전권과 오후권을 낱장으로 나눌 수 있어야 한다. 세 비는 모두 가장 간단한 자연수의 비이므로 ${known} 반은 $${c}+${d}=${c + d}$장씩, ${other} 반은 $${e}+${f}=${e + f}$장씩 묶여야 한다.`,
      `처음 나눈 비가 $${a}:${b}$이므로 $${a}$장과 $${b}$장을 한 쌍으로 하여 한 쌍씩 늘린다. (${known} 반, ${other} 반)의 장수는 ${pairList} 순이다. 두 반의 묶음이 처음으로 모두 맞는 때는 $${unit}$쌍일 때이다.`,
      `이때의 $${classA}+${classB}=${total}$장을 한 벌로 본다. 한 벌씩 빼도 두 반의 비와 각 반이 묶이는 조건이 유지된다. 한 벌보다 적은 장수로는 두 조건을 함께 맞출 수 없었으므로 언제나 온전한 벌로 나누어진다.`,
      `한 벌에서 ${known} 반은 $${classA}\\div${c + d}=${left}$묶음이므로 오전권 $${left}\\times${c}=${x}$장, 오후권 $${left}\\times${d}=${y}$장이다. ${other} 반은 $${classB}\\div${e + f}=${right}$묶음이므로 적은 쪽이 $${right}\\times${e}=${small}$장, 많은 쪽이 $${right}\\times${f}=${large}$장이다.`,
      ...rows.map(
        ({ more, u, v, result, calculation, times, rem }) =>
          `${other} 반에 ${more}권이 더 많으면 오전권 $${u}$장, 오후권 $${v}$장이다. 한 벌에서 ${demand}${clue === "both" ? "은" : "는"} $${calculation}=${result}$장이다. ` +
          (rem
            ? `$${count}=${result}\\times${times}+${rem}$이므로 온전한 벌로는 이 기록을 만들 수 없다.`
            : `$${count}\\div${result}=${times}$이므로 전체는 $${total}\\times${times}=${times * total}$장이다.`),
      ),
      ...valid.flatMap(({ more, group, check, times, u, v }) => {
        const [m, n, s, t] = group;
        const ratioCheck = fraction
          ? `${known} 반의 오전권은 전체의 $\\frac{${m}}{${m + n + s + t}}=\\frac{${num}}{${den}}$이다.`
          : `${known} 반의 오전권과 오후권의 비는 $${m}:${n}=${c}:${d}$이다.`;
        return [
          `${other} 반에 ${more}권이 더 많은 경우에는 한 벌의 각 장수를 $${times}$배 한다. ${known} 반의 오전권과 오후권은 각각 $${x}\\times${times}=${m}$장, $${y}\\times${times}=${n}$장이고 ${other} 반은 각각 $${u}\\times${times}=${s}$장, $${v}\\times${times}=${t}$장이다.`,
          `두 반의 합계는 ${known} 반이 $${m}+${n}=${m + n}$장, ${other} 반이 $${s}+${t}=${s + t}$장이다. 처음 배분한 비는 $${m + n}:${s + t}=${a}:${b}$이다. ${ratioCheck} ${other} 반도 적은 쪽과 많은 쪽의 비가 $${Math.min(s, t)}:${Math.max(s, t)}=${e}:${f}$이고 $${check}=${count}$로 기록에 맞는다.`,
        ];
      }),
      `어느 쪽이 더 많은지에 따라 두 경우를 모두 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `처음 배분의 $${a}:${b}$와 각 반의 $${c + d}$장, $${e + f}$장 묶음 조건을 함께 적용하여 모든 배분이 $${total}$장씩 묶이는 이유를 보인다.`,
        partial: `한 반의 묶음이나 두 반의 첫 배분 ${tuples([[classA, classB]])}만 찾고 더 작은 단위나 남는 장수를 배제하지 못한다.`,
        alternative: `${known} 반을 $${c + d}$장씩 늘리면서 ${other} 반의 몫이 자연수이면서 $${e + f}$의 배수가 되는 때와 반복 간격을 찾는다.`,
        error: `두 반에 $${a}$장과 $${b}$장만 주어도 각각 오전권과 오후권으로 비에 맞게 나눌 수 있다고 본다.`,
      },
      {
        full: `${known} 반은 ${tuples([[x, y]])}로 나누고 ${other} 반은 ${tuples(
          [
            [large, small],
            [small, large],
          ],
        )} 두 순서로 나누어 ${demand}${clue === "both" ? "이" : "가"} 각각 ${numbers(rows.map((r) => r.result))}장임을 밝힌다.`,
        partial: `${other} 반에 ${first.more}권이 더 많은 경우의 $${first.result}$장만 올바르게 구한다.`,
        alternative: `전체에 대한 각 반의 몫에 그 반에서 ${period}권이 차지하는 몫을 곱한다. ${other} 반은 $\\frac{${e}}{${e + f}}$와 $\\frac{${f}}{${e + f}}$ 두 가지를 모두 조사한다.`,
        error: `적은 쪽이 $${small}$장이라는 사실만으로 ${other} 반 오전권이 항상 $${small}$장이라고 정한다.`,
      },
      {
        full: `두 경우 모두 기록 $${count}$장과 대조하여 ${valid.length === 1 ? "나누어떨어지지 않는 경우를 제외하고" : "가능한 두 배분을 각각 복원하고"} 실제 장수로 비와 기록을 검산한다.`,
        partial: `$${count}\\div${first.result}=${first.times}$로 한 경우의 벌 수를 정했으나 전체와 기록을 대조하지 않는다.`,
        alternative: `각 순서에 대해 전체 장수에 대한 ${demand}의 비로 비례식을 세우고 네 몫이 모두 자연수인지 확인한다.`,
        error: invalid
          ? `$${count}$장을 $${invalid.result}$장씩 묶으면 $${invalid.rem}$장이 남는데도 $${invalid.times}$벌로 답한다.`
          : `기록에 맞는 두 배분 중 전체가 $${total * first.times}$장인 경우만 남긴다.`,
      },
    ],
  });
}

export const festival: ReasoningFamily = {
  id: "reasoning-g6-festival-tickets",
  grade: "초6",
  section: "2-4-5 비례배분",
  title: "오전권과 오후권의 순서가 지워진 배분표",
  difficulty: "심화상",
  insight:
    "두 단계의 비례배분을 모두 할 수 있는 가장 작은 묶음을 찾고, 빠진 순서에 따라 달라지는 합이나 차를 이용해 가능한 전체를 복원해야 한다.",
  cases: records.map(festivalCase),
  solve(content, figure) {
    const [
      known,
      other,
      a0,
      b0,
      c0,
      d0,
      part,
      base,
      e0,
      f0,
      lead,
      opposite,
      excess,
      diff,
      gap,
      sum,
      both,
    ] = readPrompt(
      content,
      /^축제 체험권을 (가|나) 반과 (가|나) 반에 \$([1-9]):([1-9])\$의 비로 나누어 주었습니다\. 두 반은 받은 체험권을 각각 오전권과 오후권으로 나누었습니다\. \1 반의 (?:오전권과 오후권의 비는 \$([1-9]):([1-9])\$|오전권은 두 반의 체험권 전체의 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$)입니다\. \2 반은 적은 쪽과 많은 쪽의 비가 \$([1-9]):([1-9])\$인데 어느 쪽이 더 많은지는 기록에 없습니다\. (?:두 반을 합하면 (오전|오후)권이 (오전|오후)권보다 \$([1-9]\d{0,2})\$장 많습니다|두 반의 (오전|오후)권 장수의 차는 \$([1-9]\d{0,2})\$장입니다|두 반의 (오전|오후)권은 합해서 \$([1-9]\d{0,2})\$장입니다)\. \2 반에서 장수가 더 많은 쪽과 두 반의 전체 체험권 장수를 짝지어 가능한 경우를 모두 쓰고, 빠짐없이 찾은 까닭을 설명하세요\.$/,
      figure,
    );
    const [a, b, e, f] = [a0, b0, e0, f0].map(Number);
    const c = part ? Number(part) * (a + b) : Number(c0);
    const d = part ? a * Number(base) - c : Number(d0);
    if (known === other || d <= 0 || e >= f || (lead && lead === opposite))
      throw new Error("배분표의 구분이 맞지 않습니다.");
    // Use the product of denominators as a reference total, without finding
    // a minimum bundle. Rescale all four shares by the observed fraction.
    const count = Number(excess || gap || both);
    const morning = (lead || diff || sum) === "오전";
    const solutions: string[] = [];
    for (const more of ["오전", "오후"]) {
      const morningPart = more === "오전" ? f : e;
      const left = a * (e + f),
        right = b * (c + d);
      const shares = [
        left * c,
        left * d,
        right * morningPart,
        right * (e + f - morningPart),
      ];
      const ref = shares.reduce((s, x) => s + x, 0);
      const i = morning ? 0 : 1;
      const chosen = shares[i] + shares[i + 2];
      const observed = gap
        ? Math.abs(shares[i] - shares[i + 2])
        : excess
          ? 2 * chosen - ref
          : chosen;
      if (observed <= 0 || shares.some((n) => (n * count) % observed !== 0))
        continue;
      solutions.push(
        `${other} 반 ${more}권이 더 많을 때 전체 $${(ref * count) / observed}$장`,
      );
    }
    return requireResults(solutions).join(", ");
  },
};
