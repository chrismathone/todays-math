import type { ReasoningCase } from "../types";
import { mark, medium, numbers, read } from "./common";

// The two receipts are the evidence. Neither of the unknown rates lives here.
const receipts = [
  [10, 2000, ["분할", 3], 3600, 18, ["인화료 반값"]],
  [15, 4500, ["분할", 4], 9000, 12, ["일부 면제", 6]],
  [18, 3600, ["분할", 5], 7200, 24, ["전체 할인", 20]],
  [12, 3120, ["묶음", 4], 8880, 15, ["인화료 반값"]],
  [8, 2440, ["묶음", 3], 5320, 19, ["일부 면제", 7]],
  [20, 5800, ["묶음", 5], 21800, 14, ["전체 할인", 25]],
  [16, 2900, ["무료 인화", 5], 2400, 21, ["인화료 반값"]],
  [14, 4200, ["무료 인화", 3], 3600, 16, ["일부 면제", 7]],
  [25, 4600, ["무료 인화", 8], 3640, 30, ["전체 할인", 40]],
  [24, 5600, ["기본료 반값"], 4600, 32, ["인화료 반값"]],
  [30, 4700, ["기본료 반값"], 4150, 17, ["일부 면제", 8]],
  [9, 3360, ["기본료 반값"], 2310, 35, ["전체 할인", 30]],
] as const;

const rule =
  "사진관은 주문 한 건마다 기본요금에 장수에 따른 인화료를 더해 받는다. 기본요금과 한 장당 인화료는 각각 일정하며 원 단위로 나타내면 자연수이다";
const ask =
  "기본요금과 한 장당 인화료를 구하여 두 기록에 맞는지 확인하시오. 각 쿠폰을 쓸 때의 결제 금액을 구하고, 가장 적게 낼 수 있는 쿠폰을 모두 골라 그 이유를 설명하시오";

function make([
  n,
  total,
  change,
  quote,
  order,
  coupon,
]: (typeof receipts)[number]): ReasoningCase {
  const [trial, k] = change;
  let condition: string,
    reason: string,
    work: string,
    check: string,
    alternative: string,
    error: string;
  let base: number;
  if (trial === "분할") {
    condition = `같은 사진을 모두 $${k}$건으로 나누어 맡기면 합계는`;
    base = (quote - total) / (k - 1);
    reason = `같은 사진을 나누어 맡겨도 인화하는 장수는 같다. 인화료의 합은 변하지 않으므로 총액이 늘어난 것은 기본요금을 $${k}-1=${k - 1}$번 더 내기 때문이다.`;
    work = `늘어난 금액은 $${quote}-${total}=${quote - total}$원이므로 기본요금은 $${quote - total}\\div ${k - 1}=${base}$원이다.`;
    check = `나누어 맡길 때에도 인화료의 합은 $${total - base}$원이므로 $${k}\\times ${base}+${total - base}=${quote}$원이다.`;
    alternative = `한 건의 정상 요금을 $${k}$배 한 값에서 분할한 합계를 빼서 $${n * (k - 1)}$장에 해당하는 인화료를 먼저 구했다.`;
    error = `한 건에도 기본요금이 들어 있는데 차액을 $${k}$로 나누었다.`;
  } else if (trial === "묶음") {
    condition = `이와 같은 주문 $${k}$건을 모두 한 건으로 합쳐 맡기면 요금은`;
    const separate = k * total;
    base = (separate - quote) / (k - 1);
    reason = `장수가 다른 두 금액을 바로 빼면 인화료도 달라진다. 같은 주문을 $${k}$건 따로 맡기면 $${total}\\times ${k}=${separate}$원이므로 합쳐 맡길 때와 인화하는 장수가 같다.`;
    work = `합치면 기본요금이 $${k}-1=${k - 1}$번 줄어든다. 절약한 $${separate}-${quote}=${separate - quote}$원이 그만큼의 기본요금이므로 한 건의 기본요금은 $${separate - quote}\\div ${k - 1}=${base}$원이다.`;
    check = `한 건으로 합치면 $${n}\\times ${k}=${n * k}$장이므로 $${base}+${n * k}\\times ${(total - base) / n}=${quote}$원이 된다.`;
    alternative = `두 기록은 모두 한 건이므로 차액 $${quote - total}$원을 늘어난 $${n * (k - 1)}$장으로 나누어 한 장당 인화료부터 구했다.`;
    error = `합친 주문에도 기본요금이 한 번 붙는데 $${k}$번의 기본요금이 모두 사라진다고 보았다.`;
  } else if (trial === "무료 인화") {
    condition = `그 한 건에서 사진 $${k}$장의 인화료만 면제하면 요금은`;
    const unit = (total - quote) / k;
    base = total - n * unit;
    reason = `기본요금은 그대로이고 사진 $${k}$장의 인화료만 빠지므로 두 기록의 차는 그 $${k}$장의 인화료이다.`;
    work = `$${total}-${quote}=${total - quote}$원이 빠졌으므로 한 장당 인화료는 $${total - quote}\\div ${k}=${unit}$원이다. 기본요금은 $${total}-${n}\\times ${unit}=${base}$원이다.`;
    check = `인화료를 받는 사진은 $${n}-${k}=${n - k}$장이므로 $${base}+${n - k}\\times ${unit}=${quote}$원이다.`;
    alternative = `면제 후에도 돈을 낸 $${n - k}$장의 인화료를 두 번째 금액에서 빼서 기본요금을 구했다.`;
    error = `두 기록의 차를 면제한 장수 대신 돈을 낸 장수로 나누었다.`;
  } else {
    condition = "그 한 건에서 기본요금만 반값으로 낮추면 요금은";
    base = 2 * (total - quote);
    reason =
      "같은 사진의 인화료는 그대로이고 기본요금만 반으로 줄었다. 따라서 두 기록의 차가 기본요금의 절반이다.";
    work = `차액이 $${total}-${quote}=${total - quote}$원이므로 기본요금은 $${total - quote}\\times 2=${base}$원이다.`;
    check = `기본요금만 절반으로 줄이면 $${base}\\div 2+${total - base}=${quote}$원이 된다.`;
    alternative = `두 번째 금액을 두 배 한 뒤 정상 요금을 빼면 기본요금이 사라지고 $${n}$장의 인화료가 남는다.`;
    error = `차액 $${total - quote}$원을 기본요금 전체로 보았다.`;
  }
  const unit = (total - base) / n;
  const [kind, value] = coupon;
  const standard = base + order * unit;
  const left = order * unit;
  const discount =
    kind === "인화료 반값"
      ? left / 2
      : kind === "일부 면제"
        ? value * unit
        : (standard * value) / 100;
  const right = standard - discount;
  const offer =
    kind === "인화료 반값"
      ? "인화료만 반값으로 낮춘다"
      : kind === "일부 면제"
        ? `사진 $${value}$장의 인화료만 면제한다`
        : `정상 요금 전체에서 $${value}\\%$를 할인한다`;
  const reduction =
    kind === "인화료 반값"
      ? `인화료에서만 $${left}\\div 2=${discount}$원`
      : kind === "일부 면제"
        ? `인화료에서 $${value}\\times ${unit}=${discount}$원`
        : `기본요금까지 포함한 금액에서 $${standard}\\times\\frac{${value}}{100}=${discount}$원`;
  const decision =
    left === right
      ? "두 쿠폰의 혜택이 같아 어느 쪽을 써도 된다"
      : left < right
        ? "가 쿠폰이 더 유리하다"
        : "나 쿠폰이 더 유리하다";
  const answer = `기본요금 $${base}$원, 한 장당 인화료 $${unit}$원, 가 쿠폰 $${left}$원, 나 쿠폰 $${right}$원으로 ${decision}`;
  return {
    parameters: { n, total, change, quote, order, coupon },
    branch:
      trial === "분할"
        ? "장수를 유지한 주문 분할"
        : trial === "묶음"
          ? "장수를 맞춘 주문 합치기"
          : trial === "무료 인화"
            ? "면제된 장수로 인화료 복원"
            : "기본요금의 절반으로 복원",
    content: `${rule}. 사진 $${n}$장을 한 건으로 맡기면 정상 요금은 $${total}$원이다. ${condition} $${quote}$원이다. 새로 사진 $${order}$장을 한 건으로 맡기면서 가 쿠폰과 나 쿠폰 중 하나만 쓴다. 가 쿠폰은 기본요금을 면제하고, 나 쿠폰은 ${offer}. ${ask}.`,
    answer,
    steps: [
      reason,
      work,
      trial === "무료 인화"
        ? `사진 $x$장을 한 건으로 맡길 때 정상 요금을 $y$원이라 하면 $y=${unit}x+${base}$이다.`
        : `정상 요금에서 기본요금을 빼면 $${n}$장의 인화료는 $${total}-${base}=${total - base}$원이다. 한 장당 $${total - base}\\div ${n}=${unit}$원이므로 $x$장을 한 건으로 맡길 때 정상 요금은 $y=${unit}x+${base}$로 정해진다.`,
      `실제로 $${n}$장의 정상 요금은 $${unit}\\times ${n}+${base}=${total}$원이다. ${check} 두 기록이 모두 맞는다.`,
      `새 주문의 인화료는 $${unit}\\times ${order}=${left}$원이고 정상 요금은 $${left}+${base}=${standard}$원이다. 가 쿠폰은 기본요금만 면제하므로 $${left}$원을 낸다.`,
      `나 쿠폰은 ${reduction}을 빼 준다. 따라서 $${standard}-${discount}=${right}$원을 낸다.`,
      `두 결제 금액을 비교하면 $${left}${left === right ? "=" : left < right ? "<" : ">"}${right}$이다. 따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `두 기록에서 변하지 않는 부분을 찾아 기본요금이 $${base}$원인 이유를 설명했다.`,
        trial === "묶음"
          ? `따로 주문한 금액 $${total * k}$원을 구해 같은 장수로 맞추었다.`
          : `두 금액의 차 $${Math.abs(quote - total)}$원이 어느 항목의 변화인지 밝혔다.`,
        alternative,
        error,
      ),
      mark(
        `한 장당 $${unit}$원과 한 건당 $${base}$원을 구분하고 $${total}$원과 $${quote}$원을 모두 확인했다.`,
        `한 건의 정상 요금에서 인화료 $${total - base}$원을 분리했다.`,
        `기본요금과 장당 요금의 후보를 표로 만들고 두 요금 기록을 만족하는 줄이 하나뿐임을 확인했다.`,
        `사진 $${n}$장에 기본요금도 $${n}$번 붙였다.`,
      ),
      mark(
        `두 쿠폰을 따로 적용해 $${left}$원과 $${right}$원을 얻고 금액의 대소나 일치를 설명했다.`,
        `새 주문 $${order}$장의 정상 요금 $${standard}$원에서 한 쿠폰을 올바르게 적용했다.`,
        `결제액 대신 아끼는 금액 $${base}$원과 $${discount}$원을 비교하고 정상 요금에서 각각 뺐다.`,
        kind === "전체 할인"
          ? `나 쿠폰으로 인화료 $${left}$원에만 할인을 적용했다.`
          : `나 쿠폰을 쓰면서 기본요금 $${base}$원까지 면제했다.`,
      ),
    ],
  };
}

export const printCoupons = medium({
  id: "reasoning-m2-print-coupons",
  section: "일차함수의 활용(속력, 도형, 기타)",
  title: "두 주문 기록으로 요금을 복원해 쿠폰 고르기",
  insight:
    "주문 건수와 장수 중 무엇이 변했는지 가려서 기본요금과 장당 인화료를 분리하고, 각 쿠폰이 줄여 주는 부분을 따로 따져야 한다.",
  cases: receipts.map(make),
  solve(content, figure) {
    const [, , [qty, normal], [trial, other], [amount], [offer]] = read(
      content,
      figure,
      ...rule.split(". "),
      /사진 \$(\d{1,2})\$장을 한 건으로 맡기면 정상 요금은 \$(\d+)\$원이다/,
      /(같은 사진을 모두 \$\d{1,2}\$건으로 나누어 맡기면 합계는|이와 같은 주문 \$\d{1,2}\$건을 모두 한 건으로 합쳐 맡기면 요금은|그 한 건에서 사진 \$\d{1,2}\$장의 인화료만 면제하면 요금은|그 한 건에서 기본요금만 반값으로 낮추면 요금은) \$(\d+)\$원이다/,
      /새로 사진 \$(\d{1,2})\$장을 한 건으로 맡기면서 가 쿠폰과 나 쿠폰 중 하나만 쓴다/,
      /가 쿠폰은 기본요금을 면제하고, 나 쿠폰은 (인화료만 반값으로 낮춘다|사진 \$\d{1,2}\$장의 인화료만 면제한다|정상 요금 전체에서 \$\d{1,2}\\%\$를 할인한다)/,
      ...ask.split(". "),
    );
    const n = Number(qty),
      m = Number(amount);
    const [k] = numbers(trial),
      [a] = numbers(offer);
    if (
      (trial.startsWith("같은") && (k < 2 || k > n)) ||
      (trial.startsWith("이와") && k < 2) ||
      (trial.includes("면제") && k > n) ||
      (offer.startsWith("사진") && a > m)
    )
      throw Error("사진 수와 건수를 확인하세요.");
    // Exhaust the integer prices consistent with the first receipt. Replay the
    // transaction in the second receipt, not its change from the first one.
    const answers: string[] = [];
    for (let price = 1; price * n < Number(normal); price++) {
      const fee = Number(normal) - n * price;
      const charge = trial.startsWith("같은")
        ? k * fee + n * price
        : trial.startsWith("이와")
          ? fee + k * n * price
          : trial.includes("면제")
            ? fee + (n - k) * price
            : fee / 2 + n * price;
      if (charge !== Number(other)) continue;
      const first = price * m;
      const second = offer.startsWith("사진")
        ? fee + (m - a) * price
        : offer.startsWith("정상")
          ? ((fee + first) * (100 - a)) / 100
          : fee + m * (price / 2);
      const choice =
        first > second
          ? "나 쿠폰이 더 유리하다"
          : first < second
            ? "가 쿠폰이 더 유리하다"
            : "두 쿠폰의 혜택이 같아 어느 쪽을 써도 된다";
      answers.push(
        `기본요금 $${fee}$원, 한 장당 인화료 $${price}$원, 가 쿠폰 $${first}$원, 나 쿠폰 $${second}$원으로 ${choice}`,
      );
    }
    if (answers.length !== 1)
      throw Error("두 기록으로 요금을 정할 수 없습니다.");
    return answers[0];
  },
});
