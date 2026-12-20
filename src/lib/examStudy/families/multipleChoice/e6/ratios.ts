import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const ratioRows = [
  ["1-4-1", "심화중", "comparison"],
  ["1-4-1", "심화상", "comparison"],
  ["1-4-2", "심화중", "ratio"],
  ["1-4-2", "심화상", "ratio"],
  ["1-4-3", "심화상", "rate"],
  ["1-4-4", "심화중", "useRate"],
  ["1-4-4", "심화상", "useRate"],
  ["1-4-5", "심화상", "percent"],
  ["1-4-6", "심화상", "usePercent"],
  ["2-4-1", "심화상", "property"],
  ["2-4-2", "심화상", "simplify"],
  ["2-4-3", "심화상", "proportion"],
  ["2-4-4", "심화상", "extremes"],
] as const;
const ratios = ratioRows.map(([code, difficulty, type]) =>
  elementaryChoice("초6", code, {
    difficulty,
    version: "2",
    title:
      type === "comparison"
        ? "차와 비에 따라 달라지는 수 비교"
        : type === "percent" || type === "usePercent"
          ? "비교하는 양과 기준량을 맞춰 백분율로 역산"
          : type === "property" || type === "simplify"
            ? "크기가 같은 비의 항을 단위에 맞춰 간단히 나타내기"
            : "두 비교에서 기준량을 구별하고 같은 비를 유지하는 수 찾기",
    basis:
      "비의 두 항 중 기준량을 확인한 뒤 차이, 같은 비 또는 비율 제약을 함께 적용한다.",
    make(rng): NumericTask {
      const p = intBetween(rng, 3, type === "percent" ? 6 : 8),
        q = p + 1;
      const k = intBetween(rng, 4, 8),
        m = k + intBetween(rng, 2, 5);
      const high = difficulty === "심화상";
      if (type === "comparison") {
        const a = p * k,
          b = (p + 2) * k;
        const c = p * m,
          d = (p + 1) * m;
        return {
          parameters: { a, b, c, d },
          stem: `갑의 두 수는 $${a}$와 $${b}$이고, 을의 두 수는 $${c}$와 $${d}$입니다. ${high ? `작은 수를 기준으로 몇 배인지 비교하면 갑이 더 큽니다. 을의 작은 수를 그대로 두고 큰 수만 늘려 갑과 같은 배수가 되게 하려면 큰 수를 얼마 늘려야 합니까?` : `큰 수에서 작은 수를 뺀 차를 기준으로 비교합니다. 갑의 큰 수에 얼마를 더해야 갑의 차가 을의 차보다 정확히 $${k + m}$만큼 큽니까?`}`,
          answer: high ? m : 2 * m - k,
          distractors: high
            ? [m - 1, m + 1, 2 * m, p * m]
            : [2 * m - k - 1, 2 * m - k + 1, 2 * m - k + p, 2 * m - k + k + m],
          solution: high
            ? `갑은 작은 수가 $${p}\\times${k}$이고 큰 수는 $${p + 2}\\times${k}$입니다. 을의 작은 수는 $${p}\\times${m}$이므로 같은 배수가 되려면 큰 수는 $${p + 2}\\times${m}=${(p + 2) * m}$이어야 합니다. 현재는 $${d}$이므로 $${m}$만큼 늘립니다.`
            : `갑의 차는 $${b - a}$, 을의 차는 $${d - c}$입니다. 원하는 갑의 차는 $${d - c}+${k + m}=${k + 2 * m}$이므로 현재보다 $${2 * m - k}$만큼 늘려야 합니다.`,
        };
      }
      if (type === "ratio") {
        const first = p * k,
          second = q * k;
        const removed = intBetween(rng, 2, 6);
        const answer = high ? q * removed : first;
        return {
          parameters: { p, q, k, removed },
          stem: high
            ? `파란 구슬 $${first}$개와 빨간 구슬 $${second}$개를 한 상자에 두었습니다. 파란색과 빨간색의 개수의 비를 이 순서대로 가장 간단하게 쓰면 $${p}$ 대 $${q}$입니다. 파란 구슬을 $${p * removed}$개 더 넣은 뒤 두 색의 개수의 비가 처음과 같게 하려면 빨간 구슬은 몇 개 더 넣어야 합니까?`
            : `구슬 상자에는 파란색과 빨간색만 들어 있습니다. 파란색 개수와 빨간색 개수의 비가 이 순서대로 $${p}$ 대 $${q}$이고 전체는 $${first + second}$개입니다. 파란색은 몇 개입니까?`,
          answer,
          distractors: high
            ? [
                p * removed,
                q * removed + 1,
                second + (p + q) * removed,
                (p + q) * removed,
              ]
            : [second, first + 1, first - 1, first + second],
          solution: high
            ? `처음에는 파란색 $${p}$개와 빨간색 $${q}$개를 한 묶음으로 보면 $${k}$묶음입니다. 파란색을 $${p * removed}$개 더 넣으면 같은 묶음이 $${removed}$개 더 생겨야 합니다. 빨간색도 한 묶음에 $${q}$개씩 늘리므로 모두 $${q * removed}$개를 더 넣습니다.`
            : `파란색 $${p}$개와 빨간색 $${q}$개를 한 묶음으로 보면 한 묶음에 $${p + q}$개가 들어갑니다. 전체 $${first + second}$개는 $${k}$묶음입니다. 따라서 파란색은 $${p}\\times${k}=${first}$개입니다.`,
        };
      }
      if (type === "percent") {
        const first = 10 * k;
        const second = 2 * first;
        const a = (first * p) / 10;
        const passes = (second * (p + 3)) / 10;
        const rate = p * 10 + 20;
        return {
          parameters: { first, second, a, passes },
          stem: `갑 모둠은 검사한 물건 $${first}$개 중 $${a}$개가 통과했습니다. 을 모둠은 검사한 물건 $${second}$개 중 $${passes}$개가 통과했습니다. 두 모둠을 하나로 합친 통과율은 몇 퍼센트입니까?`,
          answer: rate,
          distractors: [10 * p, 10 * p + 15, 10 * p + 30, 10 * p + 40],
          solution: `전체 검사 수는 $${first + second}$개이고 통과 수는 $${a + passes}$개입니다. 전체 검사 수를 기준으로 통과 수의 비율을 구한 뒤 $100$을 곱하면 $${rate}$ 퍼센트입니다. 을 모둠에서 두 배 많은 물건을 검사했으므로 모둠별 백분율에 같은 비중을 주면 안 됩니다.`,
        };
      }
      if (type === "usePercent" || type === "rate" || type === "useRate") {
        const step = intBetween(rng, 3, 7);
        const part = 5 * step;
        const total = 20 * k;
        const group = k * step;
        const extra = intBetween(rng, 2, Math.min(5, k - 1));
        const another = group + extra * step;
        if (type === "rate")
          return {
            parameters: { total, group, extra },
            stem: `첫째 공장에서는 물건 $${total}$개 중 $${group}$개가 검사를 통과했습니다. 둘째 공장은 첫째보다 물건을 $${20 * extra}$개 더 검사했는데 두 공장의 통과 비율은 같습니다. 두 공장에서의 통과 물건 수의 합은 얼마입니까? 검사한 수를 기준으로 통과한 수의 비율을 비교합니다.`,
            answer: group + another,
            distractors: [
              group,
              another,
              group + another + extra,
              (total + group + another) * 2,
            ],
            solution: `첫째의 통과 비율은 $${group}\\div${total}$이고 검사한 물건 $20$개 중 $${step}$개에 해당합니다. 둘째에는 $20$개짜리 묶음이 $${extra}$개 더 있으므로 통과량은 $${another}$개, 두 공장의 합은 $${group + another}$개입니다.`,
          };
        const compare = type === "useRate" && !high;
        return {
          parameters: { group, total, extra },
          stem:
            type === "usePercent"
              ? `학교 행사에 신청한 학생 $${total}$명 중 $${group}$명이 자원봉사를 희망합니다. 신청자 수를 $${20 * extra}$명 늘립니다. 자원봉사 희망 비율을 백분율로 나타냈을 때 처음 백분율의 수에 $${part}$를 더한 비율이 되도록 하려면, 희망자가 모두 몇 명이어야 합니까?`
              : `학교 행사에 신청한 학생 $${total}$명 중 $${group}$명이 자원봉사를 희망합니다. ${compare ? `다른 행사에는 학생이 $${20 * extra}$명 더 신청했습니다. 자원봉사 희망 비율이 같은 경우 다른 행사에서 희망하는 학생은 몇 명입니까?` : `자원봉사 희망 비율을 그대로 유지하며 신청자 수를 $${20 * extra}$명 줄이려면 자원봉사 희망자는 몇 명 줄어야 합니까?`}`,
          answer:
            type === "usePercent"
              ? 2 * another
              : compare
                ? another
                : extra * step,
          distractors:
            type === "usePercent"
              ? [another, 2 * group, 2 * another + 1, 3 * another]
              : compare
                ? [group, another - 1, another + 1, 20 * extra + group]
                : [
                    extra * step - 1,
                    extra * step + 1,
                    20 * extra,
                    group + extra * step + 20 * extra,
                  ],
          solution:
            type === "usePercent"
              ? `처음 희망 비율은 $${group}\\div${total}\\times100=${part}$이므로 $${part}\\%$입니다. 백분율을 $${part}$만큼 높이면 $${2 * part}\\%$가 됩니다. 늘어난 신청자는 모두 $${total + 20 * extra}$명이므로 이 중 $${2 * part}\\%$는 $${total + 20 * extra}\\times\\dfrac{${2 * part}}{100}=${2 * another}$명입니다.`
              : `전체와 희망 학생 수의 비는 $${total}:${group}$이고 이를 줄이면 $20:${step}$입니다. 신청자가 $20$명씩 변할 때 희망자는 $${step}$명씩 변합니다. ${compare ? `따라서 희망자는 $${group}+${extra * step}=${another}$명입니다.` : `줄어드는 희망자는 $${extra * step}$명입니다.`}`,
        };
      }
      if (type === "property" || type === "simplify") {
        const a = p * k + (type === "simplify" ? p * m : 0);
        const b = q * k + (type === "simplify" ? q * m : 0);
        const answer = type === "simplify" ? p + q : p * m;
        return {
          parameters: { p, q, k, m },
          stem:
            type === "simplify"
              ? `화분 가와 나에는 씨앗이 각각 $${p * k}$개, $${q * k}$개 있습니다. 가에는 $${p * m}$개를, 나에는 $${q * m}$개를 더 넣습니다. 마지막에 두 씨앗 수의 비를 가장 간단한 자연수의 비로 나타냈을 때 두 항의 합은 얼마입니까?`
              : `가의 길이와 나의 길이의 비가 $${a}$ 대 $${b}$입니다. 두 길이의 비를 바꾸지 않으면서 나의 길이를 $${q * m}$ cm로 정했습니다. 가의 길이는 몇 cm입니까?`,
          answer,
          distractors:
            type === "simplify"
              ? [p, q, a + b, k * (p + q)]
              : [a, q * m, p * m + 1, p * (m + k)],
          solution:
            type === "simplify"
              ? `가와 나의 최종 씨앗 수는 $${a}$개, $${b}$개입니다. 양쪽을 공약수 $${k + m}$으로 나누면 $${p}$ 대 $${q}$입니다. 두 항은 연속하여 더 간단히 할 수 없으므로 합은 $${answer}$입니다.`
              : `비의 두 수를 $${k}$로 함께 나누면 $${p}$ 대 $${q}$가 됩니다. 나를 $${q * m}$으로 바꾸기 위해 두 항을 각각 $${m}$배 하면 가는 $${answer}$ cm입니다.`,
        };
      }
      const a = p * k,
        b = q * k,
        x = q * m,
        y = p * m;
      const adj = intBetween(rng, 2, 4);
      return {
        parameters: { a, b, x, y, adj },
        stem:
          type === "proportion"
            ? `비례식의 왼쪽은 $${a}$ 대 $${b}$입니다. 오른쪽에는 어떤 수와 $${x}$의 비를 이 순서대로 썼더니 비례식이 맞았습니다. 오른쪽 두 항의 합은 얼마입니까?`
            : `비례식의 네 항은 왼쪽부터 $${a}$, $${b}$, 어떤 수, $${x}$입니다. 어떤 수를 찾은 뒤 거기에 $${adj}$를 더했습니다. 이 덧셈의 값은 얼마입니까?`,
        answer: type === "proportion" ? x + y : y + adj,
        distractors:
          type === "proportion"
            ? [x, y, x + y + 1, x + y + a]
            : [y, y + 2 * adj, y + 3 * adj + p, y + adj + x],
        solution:
          type === "proportion"
            ? `왼쪽 두 항을 모두 $${k}$로 나누면 $${p}:${q}$입니다. 오른쪽의 둘째 항 $${x}$는 $${q}$의 $${m}$배이므로 첫째 항도 $${p}$의 $${m}$배인 $${y}$입니다. 오른쪽 두 항의 합은 $${x}+${y}=${x + y}$입니다.`
            : `비례식의 외항끼리의 곱과 내항끼리의 곱은 같습니다. 외항을 곱하면 $${a * x}$입니다. 이를 내항의 하나인 $${b}$로 나누면 다른 내항은 $${y}$입니다. 여기에 $${adj}$를 더하면 $${y + adj}$입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = numbers(stem);
      if (type === "ratio")
        return difficulty === "심화상" ? (e * d) / c : (a * c) / (a + b);
      if (type === "percent") return ((b + d) * 100) / (a + c);
      if (type === "comparison")
        return difficulty === "심화상" ? (b * c) / a - d : d - c + e - (b - a);
      if (type === "rate") return b + ((a + c) * b) / a;
      if (type === "usePercent") return ((a + c) * ((100 * b) / a + d)) / 100;
      if (type === "useRate") {
        if (type === "useRate" && difficulty === "심화중")
          return ((a + c) * b) / a;
        return (c * b) / a;
      }
      if (type === "property") return (a * c) / b;
      if (type === "simplify") {
        const p = a + c,
          q = b + d;
        for (let k = p; k >= 1; k--)
          if (p % k === 0 && q % k === 0) return (p + q) / k;
      }
      return (a * c) / b + (type === "proportion" ? c : d);
    },
  }),
);

const graphRows = [
  ["1-5-1", "심화중", "띠그래프"],
  ["1-5-1", "심화상", "띠그래프"],
  ["1-5-2", "심화상", "띠그래프"],
  ["1-5-3", "심화중", "원그래프"],
  ["1-5-3", "심화상", "원그래프"],
  ["1-5-4", "심화중", "원그래프"],
  ["1-5-4", "심화상", "원그래프"],
  ["1-5-5", "심화중", "비교"],
  ["1-5-5", "심화상", "비교"],
] as const;
type Part = { pct: number; text?: string; label?: string };
const strip = (segments: Part[]) => ({
  version: "elem-1",
  kind: "stripChart",
  segments,
  scale: true,
  width: 340,
});
const pie = (slices: Part[]) => ({
  version: "elem-1",
  kind: "pieChart",
  slices,
  center: true,
});
function readChart(
  figure: Record<string, unknown> | null,
  circle: boolean,
  labels: readonly string[],
) {
  const parts = figure?.[circle ? "slices" : "segments"];
  if (
    figure?.kind !== (circle ? "pieChart" : "stripChart") ||
    !Array.isArray(parts) ||
    parts.length !== labels.length ||
    parts.some(({ pct, text, label }, index) => {
      const expected = labels[index];
      return (
        !Number.isInteger(pct) ||
        pct <= 0 ||
        pct >= 100 ||
        (index === labels.length - 1 && labels.length === 3
          ? text !== expected
          : circle && labels.length === 3
            ? text !== `${expected} ${(pct * 18) / 5}°`
            : label !== expected)
      );
    }) ||
    parts.reduce((total, { pct }) => total + pct, 0) !== 100
  )
    throw Error("그래프 항목, 이름 및 전체 비율이 일치해야 합니다.");
  return parts.map(({ pct }) => Number(pct));
}
const graphs = graphRows.map(([code, difficulty, name]) =>
  elementaryChoice("초6", code, {
    difficulty,
    version: "2",
    ...(!["1-5-2", "1-5-4"].includes(code) && {
      figure: "elem-1" as const,
      figureKind: name === "띠그래프" ? "stripChart" : "pieChart",
    }),
    title:
      name === "비교"
        ? "띠그래프와 원그래프를 다른 전체의 자료와 함께 비교"
        : `${name}의 부분과 전체 관계에서 그릴 구역이나 실제 양 구하기`,
    basis:
      "그래프의 전체를 공통 기준으로 삼아 길이, 각도 또는 실제 양을 환산하고 다른 부분을 비교한다.",
    make(rng): NumericTask {
      const p = intBetween(rng, 3, 7);
      const q = p + intBetween(rng, 2, 4);
      const unit = intBetween(rng, 5, 12);
      const high = difficulty === "심화상";
      if (name === "비교") {
        const n = unit * 20,
          m = (unit + 5) * 20;
        const a = p * unit,
          b = q * (unit + 5);
        const k = high ? a + b : b - a;
        return {
          parameters: { n, m, p, q },
          stem: `갑 반 응답자는 $${n}$명이며, 갑 반의 띠그래프에서 찬성 구간의 길이는 전체의 $${5 * p}$%입니다. 그림은 응답자가 $${m}$명인 을 반의 원그래프입니다. 두 반에서 찬성한 사람 수의 ${high ? "합" : "차"}는 몇 명입니까?`,
          figureSpec: pie([
            { pct: 5 * q, label: "찬성" },
            { pct: 100 - 5 * q, label: "반대" },
          ]),
          answer: k,
          distractors: high
            ? [a, b, p + q, k + p + q]
            : [q - p, 5 * (q - p), a + b, b],
          solution: `갑 반은 전체 $${n}$명의 $${5 * p}\\%$가 찬성하여 $${n}\\times\\dfrac{${5 * p}}{100}=${a}$명입니다. 원그래프에서 을 반은 전체 $${m}$명의 $${5 * q}\\%$가 찬성하여 $${m}\\times\\dfrac{${5 * q}}{100}=${b}$명입니다. 두 반의 실제 인원을 ${high ? "더하면" : "비교하면"} $${high ? a : b}${high ? "+" : "-"}${high ? b : a}=${k}$명입니다.`,
        };
      }
      const circle = name === "원그래프";
      const draw = code === "1-5-2" || code === "1-5-4";
      const total = 20 * unit;
      const scale = circle ? 18 : 5;
      const rem = 20 - p - q;
      if (draw) {
        const answer = high ? (20 - p) * scale : rem * scale;
        return {
          parameters: { p, q, total },
          stem: `전체 자료 $${total}$개 중 가는 $${p * unit}$개, 나는 $${q * unit}$개, 나머지는 다입니다. 이를 ${name}로 그릴 때 가·나·다를 모두 표시합니다. ${high ? "가를 제외한 나와 다를 합친 구역" : "다의 구역"}의 ${circle ? "각도는 몇 도입니까?" : "길이는 전체 길이의 몇 퍼센트입니까?"}`,
          answer,
          distractors: high
            ? [p * scale, (20 - q) * scale, answer + scale, answer - scale]
            : [(20 - q) * scale, answer - scale, answer + scale, 20 * scale],
          solution: `전체를 스무 등분하면 가는 $${p}$부분, 나는 $${q}$부분입니다. 다는 남은 $${rem}$부분입니다. ${high ? `나와 다를 합하면 $${20 - p}$부분입니다. ` : ""}한 부분은 ${circle ? "$18$도" : "$5$ 퍼센트"}이므로 구역의 크기는 $${answer}$${circle ? "도" : " 퍼센트"}입니다.`,
        };
      }
      const a = p * unit,
        b = q * unit;
      const ans = high ? (20 - p - q) * unit : b - a;
      return {
        parameters: { total, p, q },
        stem: `그림의 ${name}는 전체 $${total}$개의 물품을 가, 나, 다 세 가지로 분류한 것입니다. ${high ? "다의 실제 물품은 몇 개입니까?" : "나의 실제 물품 수는 가보다 몇 개 많습니까?"}`,
        figureSpec: circle
          ? pie([
              { pct: 5 * p, text: `가 ${p * scale}°` },
              { pct: 5 * q, text: `나 ${q * scale}°` },
              { pct: 5 * rem, text: "다" },
            ])
          : strip([
              { pct: 5 * p, label: "가" },
              { pct: 5 * q, label: "나" },
              { pct: 5 * rem, text: "다" },
            ]),
        answer: ans,
        distractors: high
          ? [ans + unit, ans + a, ans + b, total]
          : [ans - 1, ans + 1, b, a + b],
        solution: `전체 물품 수는 $${total}$개입니다. 그림에서 가는 $${p * scale}$${circle ? "도" : "%"}, 나는 $${q * scale}$${circle ? "도" : "%"}입니다. 가는 $${total}\\times\\dfrac{${p * scale}}{${circle ? 360 : 100}}=${a}$개, 나는 $${total}\\times\\dfrac{${q * scale}}{${circle ? 360 : 100}}=${b}$개입니다. ${high ? `전체에서 둘을 빼면 다는 $${total}-${a}-${b}=${ans}$개입니다.` : `나에서 가를 빼면 $${b}-${a}=${ans}$개입니다.`}`,
      };
    },
    solve(stem, _choices, figure) {
      const [a, b, c] = numbers(stem);
      const high = difficulty === "심화상";
      if (name === "비교") {
        const [yes] = readChart(figure, true, ["찬성", "반대"]);
        return (c * yes + (high ? 1 : -1) * a * b) / 100;
      }
      const scale = name === "원그래프" ? 360 : 100;
      if (code === "1-5-2" || code === "1-5-4")
        return ((a - b - (high ? 0 : c)) * scale) / a;
      const [first, second] = readChart(figure, name === "원그래프", [
        "가",
        "나",
        "다",
      ]);
      return high
        ? ((100 - first - second) * a) / 100
        : ((second - first) * a) / 100;
    },
  }),
);

export const E6_RATIO_MCQ = [...ratios, ...graphs];
