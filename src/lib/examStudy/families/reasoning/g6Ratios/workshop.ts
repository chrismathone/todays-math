import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt } from "../upper/shared";

type Workshop = [children: number, knot: number, braid: number, weave: number];
const events: Workshop[] = [
  [20, 30, 55, 45],
  [25, 52, 28, 48],
  [30, 80, 60, 30],
  [40, 40, 35, 55],
  [25, 48, 56, 40],
  [30, 40, 90, 60],
  [40, 80, 25, 20],
  [20, 60, 70, 65],
  [30, 70, 50, 90],
  [40, 45, 60, 50],
  [20, 60, 50, 55],
  [25, 64, 84, 24],
];

function workshop([children, ...rates]: Workshop): ReasoningCase {
  const names = ["매듭", "팔찌", "바구니"];
  const counts = rates.map((r) => (children * r) / 100);
  const [a, b, c] = counts;
  const total = a + b + c,
    extra = total - children;
  const smallest = Math.min(a, b, c);
  const rare = counts.indexOf(smallest);
  const rareObject = rare === 0 ? "매듭을" : names[rare] + "를";
  const others = names
    .filter((_, i) => i !== rare)
    .join(rare === 0 ? "와 " : "과 ");
  const half = Math.floor(extra / 2);
  const all = Math.min(half, smallest);
  const double = extra - 2 * all;
  const singles = counts.map((n, i) => n - all - (i === rare ? 0 : double));
  const limited = all < half;
  const answer = `세 가지 모두 $${all}$명, 두 가지만 $${double}$명`;
  const makeCounts = names.map(
    (name, i) =>
      `${name}의 경우 $${rates[i]}\\div100=${rates[i] / 100}$이므로 $${children}\\times${rates[i] / 100}=${counts[i]}$명이다.`,
  );
  const bound =
    extra % 2
      ? `$${extra}=2\\times${half}+1$이므로 두 번씩 더 센 사람은 많아야 $${half}$명이다. 남은 한 번으로는 한 사람을 두 번 더 셀 수 없다.`
      : `$${extra}\\div2=${half}$이므로 두 번씩 더 센 사람은 많아야 $${half}$명이다.`;
  return printed({
    parameters: { children, rates },
    branch: limited
      ? "가장 적은 작품의 인원이 한계인 경우"
      : double
        ? "한 번 더 센 사람이 남는 경우"
        : "모든 중복을 두 번씩 쓰는 경우",
    content: `공예 교실 참가자 $${children}$명은 매듭, 팔찌, 바구니 중 한 가지 이상을 완성했다. 전체 참가자 중 매듭을 완성한 비율은 $${rates[0]}\\%$, 팔찌는 $${rates[1]}\\%$, 바구니는 $${rates[2]}\\%$이다.\n\n세 가지를 모두 완성한 사람이 가장 많을 때, 세 가지를 모두 완성한 사람과 두 가지만 완성한 사람은 각각 몇 명인지 구하시오. 가능한 예를 들고 더 많아질 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `세 백분율의 기준은 모두 참가자 $${children}$명이다. 세 비율의 합이 $${rates[0]}\\%+${rates[1]}\\%+${rates[2]}\\%=${rates[0] + rates[1] + rates[2]}\\%$로 $100\\%$를 넘는 것은 여러 종류를 완성한 사람이 거듭 세어지기 때문이다.`,
      makeCounts.join(" "),
      `작품별 인원을 합하면 $${a}+${b}+${c}=${total}$명이다. 모두 한 종류 이상 완성했으므로 한 사람을 한 번씩 세면 $${children}$명이 된다. 따라서 더 센 횟수는 $${total}-${children}=${extra}$번이다.`,
      `두 가지만 완성한 사람은 $2-1=1$번, 세 가지를 모두 완성한 사람은 $3-1=2$번 더 세었다. ${bound} 실제로 $${half}+1=${half + 1}$명이 세 가지를 모두 완성하면 $2\\times${half + 1}=${2 * (half + 1)}$번을 더 세어야 하므로 $${extra}$번을 넘는다.`,
      `세 가지를 모두 완성한 사람은 ${names[rare]}도 완성했다. ${names[rare]}의 인원이 $${smallest}$명으로 가장 적으므로 $${smallest}$명도 넘을 수 없다. $${Math.min(half, smallest)}<${Math.max(half, smallest)}$이므로 두 조건에 모두 맞으려면 많아야 $${all}$명이다.`,
      `이 인원이 $${all}$명이면 더 센 횟수 중 $${all}\\times2=${all * 2}$번을 쓴다. 나머지 $${extra}-${all * 2}=${double}$번은 두 가지만 완성한 사람을 한 번씩 더 센 것이므로 그 인원은 $${double}$명으로 정해진다.`,
      double
        ? `실제로 $${all}$명이 세 가지를 모두 완성하고 다른 $${double}$명은 ${others}만 완성한 것으로 정한다. 이 두 작품에는 각각 $${all}+${double}=${all + double}$명씩, ${names[rare]}에는 $${all}$명이 들어간다.`
        : `실제로 $${all}$명이 세 가지를 모두 완성하고 나머지는 각각 한 가지만 완성한 것으로 정한다. 세 작품에 이미 $${all}$명씩 들어간다.`,
      `한 가지만 완성한 인원은 ${names.map((name, i) => `${name} $${counts[i]}-${counts[i] - singles[i]}=${singles[i]}$명`).join(", ")}이다. 이들은 모두 서로 다른 사람으로 정할 수 있다. 세 무리와 앞에서 정한 사람을 합하면 $${singles.join("+")}+${double}+${all}=${children}$명이다.`,
      `작품별 인원을 확인하면 ${names.map((name, i) => `${name} $${singles[i]}${i === rare ? "" : "+" + double}+${all}=${counts[i]}$명`).join(", ")}이다. 각각 $${children}$명으로 나누면 ${counts.map((count, i) => `$${count}\\div${children}=${rates[i] / 100}=${rates[i]}\\%$`).join(", ")}로 원래 기록에 맞는다.`,
      `이렇게 세 가지를 모두 완성한 사람이 가장 많은 예가 만들어진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `작품별 인원 $${a}$명, $${b}$명, $${c}$명을 구하고 한 사람당 한 번씩을 빼서 더 센 횟수 $${extra}$번을 구한다.`,
        partial: `참가자 $${children}$명을 기준으로 작품별 인원을 구했지만 합계 $${total}$명에 중복이 들어 있음을 설명하지 못한다.`,
        alternative: `세 백분율의 합에서 $100\\%$를 뺀 $${rates[0] + rates[1] + rates[2] - 100}\\%$에 해당하는 인원만큼 더 세었다고 해석한다.`,
        error: `$${total}$명을 서로 다른 사람 수라고 보아 기록이 잘못되었다고 판단한다.`,
      },
      {
        full: `한 사람을 두 번 더 센다는 데서 얻은 $${half}$명과 ${rareObject} 완성한 $${smallest}$명을 비교하고, $${all}$명일 때 두 가지만 완성한 사람이 $${double}$명임을 보인다.`,
        partial: `더 센 $${extra}$번 중 세 가지를 완성한 한 사람이 두 번을 차지한다는 점만 밝힌다.`,
        alternative: `세 가지를 완성한 사람이 $${all + 1}$명 이상이라면 ${limited ? `${names[rare]}의 인원 $${smallest}$명을 넘는다` : `작품별 인원의 합이 적어도 $${children}+2\\times${all + 1}=${children + 2 * (all + 1)}$명으로 $${total}$명을 넘는다`}는 모순으로 한계를 보인다.`,
        error: limited
          ? `$${half}$명이 모두 완성할 수 있다고 하여 ${names[rare]}의 인원이 $${smallest}$명뿐임을 놓친다.`
          : `${rareObject} 완성한 $${smallest}$명이 모두 세 가지를 완성할 수 있다고 보아 $${extra}$번보다 더 많이 중복시킨다.`,
      },
      {
        full: `세 가지 모두 $${all}$명과 두 가지만 $${double}$명을 정한 뒤 나머지 한 가지씩을 완성한 인원까지 배정하여 전체 인원과 세 기록이 모두 맞는 예를 보인다.`,
        partial: `한 가지만 완성한 사람이 $${children}-${all}-${double}=${children - all - double}$명임을 구하지만 작품별로 나누지 않는다.`,
        alternative: `$${children}$명의 이름을 한 줄씩 적고 각 작품에 표시하여 각 줄의 표시 수와 세 작품의 인원 $${a}$명, $${b}$명, $${c}$명을 함께 확인한다.`,
        error: `매듭을 완성한 $${a}$명을 그대로 매듭만 완성한 인원으로 쓰고, 세 가지를 모두 완성한 $${all}$명을 따로 센다.`,
      },
    ],
  });
}

export const workshopFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-workshop",
  grade: "초6",
  section: "1-4-5 백분율",
  difficulty: "심화상",
  title: "공예 교실의 세 작품",
  insight:
    "전체보다 큰 백분율의 합에서 중복 횟수를 알아내고, 작품별 인원으로 정해지는 한계까지 비교한 뒤 실제로 가능한 배정을 보여야 한다.",
  cases: events.map(workshop),
  solve(content, figure) {
    const [n, p, q, r] = readPrompt(
      content,
      /^공예 교실 참가자 \$([1-9]\d?)\$명은 매듭, 팔찌, 바구니 중 한 가지 이상을 완성했다\. 전체 참가자 중 매듭을 완성한 비율은 \$([1-9]\d?)\\%\$, 팔찌는 \$([1-9]\d?)\\%\$, 바구니는 \$([1-9]\d?)\\%\$이다\.\n\n세 가지를 모두 완성한 사람이 가장 많을 때, 세 가지를 모두 완성한 사람과 두 가지만 완성한 사람은 각각 몇 명인지 구하시오\. 가능한 예를 들고 더 많아질 수 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const [knot, band, basket] = [p, q, r].map(
      (percent) => (n * percent) / 100,
    );
    if (![knot, band, basket].every(Number.isInteger))
      throw Error("인원은 자연수여야 합니다.");
    // Enumerate the knot group. Outside it every participant needs a band
    // or a basket, so the two residual lists determine their intersection.
    for (let three = knot; three >= 0; three--) {
      for (let bothBand = 0; bothBand <= knot - three; bothBand++) {
        for (
          let bothBasket = 0;
          bothBasket <= knot - three - bothBand;
          bothBasket++
        ) {
          const restBand = band - three - bothBand,
            restBasket = basket - three - bothBasket;
          const overlap = restBand + restBasket - (n - knot);
          if (overlap < 0 || overlap > restBand || overlap > restBasket)
            continue;
          return `세 가지 모두 $${three}$명, 두 가지만 $${bothBand + bothBasket + overlap}$명`;
        }
      }
    }
    throw Error("모두 한 가지 이상 완성할 수 없습니다.");
  },
};
