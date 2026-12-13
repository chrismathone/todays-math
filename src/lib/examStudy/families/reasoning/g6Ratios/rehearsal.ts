import { reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";

type RecordLine = [
  actual: number,
  display: number,
  rule: "올림" | "반올림" | "버림",
];

// Each record has an attainable rounding boundary. The lower and upper
// limits are percentages of the plan, not of the known rehearsal time.
const records: RecordLine[] = [
  [20, 80, "올림"],
  [25, 110, "올림"],
  [40, 110, "올림"],
  [80, 170, "올림"],
  [20, 70, "버림"],
  [25, 90, "버림"],
  [40, 90, "버림"],
  [80, 150, "버림"],
  [20, 130, "반올림"],
  [25, 130, "반올림"],
  [40, 120, "반올림"],
  [50, 130, "반올림"],
];

function rehearsal([actual, display, rule]: RecordLine): ReasoningCase {
  const up = rule === "올림";
  const low = display - (up ? 10 : rule === "반올림" ? 5 : 0);
  const high = low + 10;
  const first = up
    ? Math.ceil((actual * 100) / high)
    : Math.floor((actual * 100) / high) + 1;
  const last = up
    ? Math.ceil((actual * 100) / low) - 1
    : Math.floor((actual * 100) / low);
  const plans = range(first, last);
  function locate(bound: number, larger: boolean) {
    const scaled = 100 * actual;
    const whole = Math.floor(scaled / bound),
      rem = scaled % bound;
    const included = larger ? up : !up;
    const next = larger
      ? rem || !included
        ? whole + 1
        : whole
      : !rem && !included
        ? whole - 1
        : whole;
    const calculation = rem
      ? `$${scaled}=${bound}\\times${whole}+${rem}$이고 $0<${rem}<${bound}$이므로 나눈 값은 $${whole}$보다 크고 $${whole}+1=${whole + 1}$보다 작다.`
      : `$${scaled}\\div${bound}=${whole}$이다. 경계와 같은 경우를 ${included ? "포함한다" : "제외한다"}.`;
    return `백분율이 정확히 $${bound}\\%$일 때 계획한 시간은 $${actual}\\div${bound / 100}=${scaled}\\div${bound}$로 구한다. ${calculation} 따라서 계획한 시간은 ${larger ? "적어도" : "많아야"} $${next}$분이다.`;
  }
  const gap = (time: number) => Math.abs(time - actual);
  const percent = (time: number) => (100 * gap(time)) / actual;
  const answer = plans.map((t) => `$${t}$분에 $${percent(t)}\\%$`).join(", ");
  const lower = up ? "초과" : "이상";
  const upper = up ? "이하" : "미만";
  const startCheck = (first - 1) * high;
  const endCheck = (last + 1) * low;
  const edge =
    startCheck === 100 * actual
      ? first - 1
      : endCheck === 100 * actual
        ? last + 1
        : first * high === 100 * actual
          ? first
          : last;
  const edgeRate = (100 * actual) / edge;
  const atEdge = plans.includes(edge);
  const rounding = up
    ? `$${display}-10=${low}$이고, 정확히 $${low}\\%$이면 그대로 $${low}\\%$가 된다. 기호 앞의 수가 $${low}$보다 크고 $${display}$보다 작으면 $${display}$까지 올리지만 $${display}\\%$ 자체는 그대로 둔다.`
    : rule === "버림"
      ? `$${display}+10=${high}$이고, 십의 자리 아래를 버리면 $${display}\\%$부터 다음 $10$의 배수인 $${high}\\%$ 직전까지만 기록에 맞는다.`
      : `십의 자리까지 반올림하므로 기호 앞의 수가 $${display}-5=${low}$이면 $${display}$까지 올린다. 반면 $${display}+5=${high}$이면 $${display}+10=${display + 10}$까지 올리므로 제외한다.`;
  return printed({
    parameters: { actual, display, rule },
    branch: {
      올림: "작은 쪽 경계를 제외하는 올림",
      버림: "큰 쪽 경계를 제외하는 버림",
      반올림: "중간에서 갈리는 반올림",
    }[rule],
    content: `계획한 합주 시간은 분 단위로 자연수이다. 실제로는 $${actual}$분 동안 합주했다. 계획한 시간에 대한 실제 시간의 백분율을 구한 뒤, 퍼센트 기호 앞의 수를 ${rule}하여 십의 자리까지 나타내니 $${display}\\%$였다.\n\n계획한 시간으로 가능한 값을 모두 구하시오. 각 경우에 두 시간의 차는 실제 시간의 몇 퍼센트인지 구하고, 다른 경우가 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `계획한 시간을 $100$으로 보았을 때 실제 시간에 해당하는 수를 어림한 기록이다. 실제 시간은 $${actual}$분으로 일정하므로 계획한 시간이 길수록 이 백분율은 작아진다.`,
      `${rounding} 따라서 어림하기 전의 백분율은 $${low}\\%$ ${lower}, $${high}\\%$ ${upper}이다.`,
      `계획한 시간에 대한 두 경계의 비율은 $${low}\\div100=${low / 100}$, $${high}\\div100=${high / 100}$이다. 계획한 시간에 이 두 수를 각각 곱하면 실제 시간과 직접 비교할 수 있다.`,
      `거꾸로 계획한 시간을 구할 때는 실제 시간을 비율로 나눈다. 나누어지는 수와 나누는 수에 모두 $100$을 곱해도 몫은 같다. $${actual}\\times100=${actual * 100}$, $${high / 100}\\times100=${high}$, $${low / 100}\\times100=${low}$이다.`,
      locate(high, true),
      locate(low, false),
      `계획이 $${first - 1}$분이면 큰 쪽 경계는 $${first - 1}\\times${high / 100}=${startCheck / 100}$분이다. 실제로는 $${actual}$분이므로 ${startCheck === 100 * actual ? "제외해야 하는 큰 쪽 경계와 같다" : "이 경계를 넘는다"}. 계획이 더 짧으면 백분율은 더 커져서 역시 안 된다.`,
      `계획이 $${last + 1}$분이면 작은 쪽 경계는 $${last + 1}\\times${low / 100}=${endCheck / 100}$분이다. 실제로는 $${actual}$분이므로 ${endCheck === 100 * actual ? "제외해야 하는 작은 쪽 경계와 같다" : "이 경계에 미치지 못한다"}. 계획이 더 길면 백분율은 더 작아져서 역시 안 된다.`,
      `남은 자연수는 $${first - 1}+1=${first}$부터 $${last + 1}-1=${last}$까지이다. 시간의 차를 백분율로 나타낼 때는 실제 시간 $${actual}$분을 $100$으로 본다.`,
      ...plans.map((t) => {
        const l = (t * low) / 100,
          h = (t * high) / 100;
        return `계획이 $${t}$분이면 두 경계는 $${t}\\times${low / 100}=${l}$분, $${t}\\times${high / 100}=${h}$분이다. $${l}${l === actual ? "=" : "<"}${actual}${h === actual ? "=" : "<"}${h}$이므로 기록에 맞는다. 차는 $${Math.max(t, actual)}-${Math.min(t, actual)}=${gap(t)}$분이고, $${gap(t)}\\div${actual}=\\frac{${gap(t)}}{${actual}}$이다. $\\frac{${gap(t)}}{${actual}}\\times100=\\frac{${gap(t)}\\times100}{${actual}}=\\frac{${gap(t) * 100}}{${actual}}=${percent(t)}$이므로 $${percent(t)}\\%$이다.`;
      }),
      `따라서 계획한 시간과 그때의 백분율을 짝지으면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `계획한 시간을 기준으로 삼아 $${low}\\%$ ${lower}, $${high}\\%$ ${upper}인 범위를 구하고 양 끝의 포함 여부를 설명한다.`,
        partial: `${rule}하기 전의 두 경계 $${low}\\%$, $${high}\\%$를 찾았으나 어느 쪽을 포함하는지 정하지 못한다.`,
        alternative: `$${edge}$분일 때 $${actual}\\div${edge}=${edgeRate / 100}$에서 $${edgeRate}\\%$를 얻고 그 수에 ${rule}을 적용하여 경계의 포함 여부를 확인한다.`,
        error: `$${edgeRate}\\%$일 때 계획한 시간 $${edge}$분을 ${atEdge ? "제외한다" : "포함한다"}.`,
      },
      {
        full: `계획이 길수록 백분율이 작아짐을 이용하여 $${first - 1}$분 이하와 $${last + 1}$분 이상을 제외하고 그 사이의 모든 자연수를 확인한다.`,
        partial: `$${first}$분이 될 수 있음을 보이지만 $${first - 1}$분보다 짧은 계획을 제외하지 못한다.`,
        alternative: `$${actual}$분을 큰 쪽 비율 $${high / 100}$과 작은 쪽 비율 $${low / 100}$로 각각 나누어 계획한 시간의 양 끝을 정하고, 경계에서의 ${rule} 결과를 따진다.`,
        error: `어림한 $${display}\\%$가 정확한 값이라고 보고 $${actual}$분을 $${display / 100}$로 나눈 값만 검토한다.`,
      },
      {
        full: `계획한 시간과 $${actual}$분의 차를 각각 구하고 실제 시간을 기준으로 바꾸어 $${percent(first)}\\%$부터 $${percent(last)}\\%$까지 각 결과를 계획과 짝짓는다.`,
        partial: `첫 경우의 차 $${gap(first)}$분을 구하지만 실제 시간에 대한 백분율로 나타내지 못한다.`,
        alternative: `실제 $${actual}$분을 $100$으로 보아 $1$분이 $${100 / actual}\\%$임을 구하고 각 차에 해당하는 백분율을 구한다.`,
        error: `계획한 시간이 $${first}$분일 때 차 $${gap(first)}$분을 실제 시간 대신 $${first}$분으로 나눈다.`,
      },
    ],
  });
}

export const rehearsalFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-rehearsal",
  grade: "초6",
  section: "1-4-5 백분율",
  difficulty: "심화중",
  title: "합주 일지에 남은 백분율",
  insight:
    "기록의 양쪽 경계에서 어림하는 방향을 따지고, 기준량이 커지면 백분율이 작아지는 까닭과 시간의 차를 나타낼 때 기준량이 달라지는 점을 함께 설명해야 한다.",
  cases: records.map(rehearsal),
  solve(content, figure) {
    const [time, mode, rate] = readPrompt(
      content,
      /^계획한 합주 시간은 분 단위로 자연수이다\. 실제로는 \$([1-9]\d?)\$분 동안 합주했다\. 계획한 시간에 대한 실제 시간의 백분율을 구한 뒤, 퍼센트 기호 앞의 수를 (올림|반올림|버림)하여 십의 자리까지 나타내니 \$([1-9]\d?0)\\%\$였다\.\n\n계획한 시간으로 가능한 값을 모두 구하시오\. 각 경우에 두 시간의 차는 실제 시간의 몇 퍼센트인지 구하고, 다른 경우가 없는 까닭을 설명하시오\.$/,
      figure,
    );
    const minutes = Number(time);
    // Simulate the entry on the register, by integer tens and the remainder.
    // Above ten times the actual duration even rounding up gives at most 10%.
    if (+rate <= 10) throw Error("계획의 범위가 정해지지 않습니다.");
    const output: string[] = [];
    for (let plan = 1; plan <= 10 * minutes; plan++) {
      const whole = Math.floor((10 * minutes) / plan);
      const rem = (10 * minutes) % plan;
      const raise =
        mode === "올림" ? rem !== 0 : mode === "반올림" && 2 * rem >= plan;
      if (10 * (whole + Number(raise)) !== +rate) continue;
      const numerator = Math.abs(100 * plan - 100 * minutes);
      const value =
        (numerator * 100) % minutes === 0
          ? String(numerator / minutes)
          : reduced(numerator, minutes);
      output.push(`$${plan}$분에 $${value}\\%$`);
    }
    return requireResults(output).join(", ");
  },
};
