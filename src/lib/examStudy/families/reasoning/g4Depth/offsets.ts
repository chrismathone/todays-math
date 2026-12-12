import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  multiplication,
  nonempty,
  numbers,
  range,
  read,
  times,
} from "./shared";

type Observation =
  "같음" | "큼" | "작음" | "차" | "차 미만" | "큰 쪽 미만" | "작은 쪽 미만";
type Offset = readonly [
  tensChange: number,
  onesChange: number,
  rule: Observation,
  amount: number,
];

// Each row specifies two copying errors and what was observed about the total.
// The original three-digit number is deliberately unknown.
const conditions: readonly Offset[] = [
  [3, -10, "같음", 0],
  [-3, 20, "같음", 0],
  [4, -24, "큼", 8],
  [-3, 12, "큼", 6],
  [3, -20, "작음", 20],
  [-7, 20, "작음", 50],
  [6, -18, "차", 30],
  [-4, 25, "차", 15],
  [3, -11, "차 미만", 8],
  [-5, 28, "차 미만", 12],
  [4, -15, "큰 쪽 미만", 20],
  [-3, 23, "큰 쪽 미만", 16],
  [4, -26, "작은 쪽 미만", 12],
  [-6, 17, "작은 쪽 미만", 27],
];

function make([tensChange, onesChange, rule, amount]: Offset): ReasoningCase {
  const up = tensChange > 0;
  const a = Math.abs(tensChange),
    b = Math.abs(onesChange);
  const more = rule === "큼" || rule === "큰 쪽 미만";
  const less = rule === "작음" || rule === "작은 쪽 미만";
  const open = rule.endsWith("미만");
  const observation =
    rule === "같음"
      ? "바른 곱과 같았습니다"
      : more || less
        ? `바른 곱보다 ${more ? "컸" : "작았"}고 차는 ${amount}${open ? "보다 작았습니다" : "이었습니다"}`
        : `바른 곱과의 차는 ${amount}${open ? "보다 작았습니다" : "이었습니다"}`;
  // Enumerate the *required changes in the ones row*, then match them to
  // multiples of b. No assumption is made about which row dominates.
  const gap = open ? amount - 1 : amount;
  const low = more || less ? (more === up ? -gap : open ? 1 : gap) : -gap;
  const high = more || less ? (more === up ? (open ? -1 : -gap) : gap) : gap;
  const slack = Math.max(0, -low);
  const limit = Math.floor((9 * b + slack) / (10 * a));
  const available = range(0, 9).map((u) => b * u);
  const rows = range(1, limit).map((t) => {
    const x = 10 * a * t;
    const target = (delta: number) =>
      delta === 0
        ? String(x)
        : `$${x}${delta < 0 ? "-" : "+"}${Math.abs(delta)}=${x + delta}$`;
    const wanted =
      low === high
        ? target(low)
        : rule === "차"
          ? `${target(low)} 또는 ${target(high)}`
          : `${target(low)}부터 ${target(high)}까지`;
    const digits = range(0, 9).filter((u) =>
      rule === "차"
        ? [x + low, x + high].includes(b * u)
        : x + low <= b * u && b * u <= x + high,
    );
    const found = digits.map((u) => 10 * t + u);
    const conclusion = digits.length
      ? `일의 자리 숫자는 ${numbers(digits)}이다.`
      : "목록에 맞는 값이 없다.";
    return {
      found,
      work: `십의 자리 숫자가 ${t}이면 몇십 쪽은 ${times(a, 10 * t)}만큼 바뀐다. 일의 자리 쪽에서 필요한 양은 ${wanted}이다. ${conclusion}`,
    };
  });
  const hits = rows.flatMap((r) => r.found);
  if (hits.length < 2 || limit >= 9)
    throw new Error("부분 곱의 변화를 다시 확인하세요.");
  const answer = numbers(hits);
  const sample = hits[0],
    loose = sample % 10,
    tens = sample - loose;
  const large = up ? "몇십" : "일의 자리",
    small = up ? "일의 자리" : "몇십";
  const reason =
    rule === "같음"
      ? "두 줄에서 바뀐 양이 같아야 한다."
      : more || less
        ? `${more ? large : small} 쪽에서 바뀐 양이 ${more ? small : large} 쪽보다 ${open ? `1부터 ${gap}까지의 수만큼` : `${amount}만큼`} 커야 한다.`
        : open
          ? `두 줄에서 바뀐 양이 같거나 그 차가 ${gap}까지여야 한다.`
          : `어느 쪽이 더 큰지 모르므로 두 줄에서 바뀐 양의 차가 ${amount}인 두 방향을 모두 살핀다.`;
  const check = hits.map((m) => {
    const x = a * (m - (m % 10)),
      y = b * (m % 10);
    const inc = up ? x : y,
      dec = up ? y : x;
    return `${m}일 때 늘어난 양은 ${times(up ? a : b, up ? m - (m % 10) : m % 10)}, 줄어든 양은 ${times(up ? b : a, up ? m % 10 : m - (m % 10))}이다. ${inc === dec ? "두 양이 같아 바른 곱과 같다." : `따라서 바른 곱보다 $${Math.max(inc, dec)}-${Math.min(inc, dec)}=${Math.abs(inc - dec)}$만큼 더 ${inc > dec ? "크다" : "작다"}.`}`;
  });
  return {
    parameters: { tensChange, onesChange, rule, amount },
    branch:
      rule === "같음"
        ? "cancel"
        : more || less
          ? more === up
            ? "tens-lead"
            : "ones-lead"
          : "both-directions",
    content: `어떤 세 자리 수에 두 자리 수를 곱하려고 합니다. 몇십을 곱하는 줄에는 처음 세 자리 수보다 ${a} ${up ? "큰" : "작은"} 수를, 일의 자리 숫자를 곱하는 줄에는 처음 세 자리 수보다 ${b} ${up ? "작은" : "큰"} 수를 잘못 썼습니다. 두 줄의 자리를 맞춰 더한 결과는 ${observation}. 곱하려던 두 자리 수를 모두 찾고 처음 수를 몰라도 되는 까닭을 설명하세요.`,
    answer,
    steps: [
      `곱셈은 같은 수를 여러 번 더한 것이다. 처음 수보다 ${a} ${up ? "큰" : "작은"} 수를 쓰면 한 번 더할 때마다 ${a}만큼씩 차이가 쌓인다. 십의 자리 숫자가 1이면 10번이므로 몇십 쪽의 부분 곱은 ${times(a, 10)}만큼 ${up ? "늘어난다" : "줄어든다"}. 십의 자리 숫자가 1씩 커질 때마다 이만큼씩 더 바뀐다.`,
      `일의 자리 숫자가 0부터 9까지일 때는 반대로 ${b}씩 ${up ? "줄어드는" : "늘어나는"} 양이 차례로 ${numbers(available)}이다. 두 줄을 더하면 늘어난 만큼과 줄어든 만큼이 서로 지워진다. ${reason}`,
      `일의 자리 쪽은 아무리 많이 바뀌어도 ${times(b, 9)}만큼이다. 몇십 쪽은 이보다 ${slack ? `최대 ${slack}만큼 더 바뀔 수 있어 $${b * 9}+${slack}=${b * 9 + slack}$까지 살피면 된다` : "더 많이 바뀔 수 없다"}. 십의 자리 숫자가 ${limit + 1}이면 벌써 ${times(a, 10 * (limit + 1))}이므로 1부터 ${limit}까지만 확인하면 된다.`,
      ...rows.map((r) => r.work),
      ...check,
      `처음 수에 관계없이 각 줄에서 바뀐 양만으로 조건을 확인했다. 따라서 가능한 두 자리 수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `십의 자리 숫자가 1 커질 때마다 ${a * 10}씩, 일의 자리 숫자가 1 커질 때마다 ${b}씩 반대쪽으로 변하므로 처음 수가 필요 없음을 설명한다.`,
        partial: `몇십 쪽에서 ${a}을 10번 모으면 ${a * 10}이 된다는 것만 찾는다.`,
        alternative: `두 곱셈을 같은 수의 묶음 그림으로 나타내고 한 묶음에서 남거나 모자란 ${a}, ${b}만 따로 모아 비교한다.`,
        error: `십의 자리 숫자가 1일 때 바뀐 양을 ${a * 10}이 아닌 ${a}으로 센다.`,
      },
      {
        full: `일의 자리 쪽의 한계 ${b * 9}을 이용해 십의 자리 숫자를 ${limit}까지 좁히고 필요한 양과 ${b}씩 뛴 수를 모두 대조한다.`,
        partial: `십의 자리 숫자가 ${tens / 10}일 때 일의 자리 숫자 ${loose}이 맞음을 보이지만 다른 가능한 숫자를 확인하지 않는다.`,
        alternative: `일의 자리 숫자를 0에서 9까지 바꿔 가며 몇십 쪽에 필요한 양을 구하고 ${a * 10}씩 뛰어 세어 맞는지 살핀다.`,
        error: `두 줄에서 바뀐 양을 더해 ${sample}에서 차가 ${a * tens + b * loose}이라고 잘못 판단한다.`,
      },
      {
        full: `${answer}에서 각각 늘고 줄어든 양을 비교해 바른 곱과의 관계가 주어진 기록과 같은지 확인한다.`,
        partial: `${sample}에서 몇십 쪽이 ${a * tens}, 일의 자리 쪽이 ${b * loose}만큼 바뀜을 구한다.`,
        alternative: `처음 수가 무엇이든 변화량이 같음을 보인 뒤 200을 예로 들어 ${200 + tensChange}에 몇십을, ${200 + onesChange}에 일의 자리 숫자를 곱해 바른 곱과 비교한다.`,
        error:
          rule === "같음"
            ? `${sample}에서 두 줄을 모두 잘못 썼으므로 합도 반드시 틀린다고 본다.`
            : open
              ? `차가 꼭 ${amount}인 경우까지 허용한다.`
              : rule === "차"
                ? `${large} 쪽이 더 크게 바뀐 경우만 남기고 반대쪽을 빠뜨린다.`
                : `차가 ${amount}이면 어느 쪽이 더 큰지에 관계없이 고른다.`,
      },
    ],
  };
}

export const offsets: ReasoningFamily = {
  id: "reasoning-g4-offset-products",
  grade: "초4",
  section: multiplication,
  title: "두 줄을 다르게 잘못 쓴 곱셈",
  difficulty: "심화상",
  insight:
    "몇십을 곱한 줄과 일의 자리 숫자를 곱한 줄의 변화는 방향과 단위가 다르다. 처음 수가 사라지는 이유를 설명하고 두 변화가 만나는 경우를 빠짐없이 찾아야 한다.",
  cases: conditions.map(make),
  solve(content, figure) {
    const [
      a,
      tensDirection,
      b,
      onesDirection,
      record,
      sign,
      amount,
      comparison,
    ] = read(
      content,
      figure,
      /^어떤 세 자리 수에 두 자리 수를 곱하려고 합니다\. 몇십을 곱하는 줄에는 처음 세 자리 수보다 \$([1-9]\d?)\$ (큰|작은) 수를, 일의 자리 숫자를 곱하는 줄에는 처음 세 자리 수보다 \$([1-9]\d?)\$ (큰|작은) 수를 잘못 썼습니다\. 두 줄의 자리를 맞춰 더한 결과는 바른 (곱과 같았습니다|(?:곱보다 (컸|작았)고 차는|곱과의 차는) \$([1-9]\d{0,2})\$(이었습니다|보다 작았습니다))\. 곱하려던 두 자리 수를 모두 찾고 처음 수를 몰라도 되는 까닭을 설명하세요\.$/,
    );
    if (tensDirection === onesDirection)
      throw new Error("두 줄의 방향을 확인하세요.");
    // Directly perform the two printed multiplications for each possible
    // multiplier and every three-digit input. No error bounds or inverse rules.
    const candidates: number[] = [];
    for (let multiplier = 10; multiplier <= 99; multiplier++) {
      const [left, right] = String(multiplier).split("").map(Number);
      let works = true;
      for (let original = 100; original <= 999; original++) {
        const tens =
          tensDirection === "큰" ? original + Number(a) : original - Number(a);
        const units =
          onesDirection === "큰" ? original + Number(b) : original - Number(b);
        const obtained = tens * left * 10 + units * right;
        const correct = original * multiplier;
        const distance = Math.abs(obtained - correct);
        works =
          record === "곱과 같았습니다"
            ? distance === 0
            : !(
                (sign === "컸" && obtained <= correct) ||
                (sign === "작았" && obtained >= correct)
              ) &&
              (comparison === "이었습니다"
                ? distance === Number(amount)
                : distance < Number(amount));
        if (!works) break;
      }
      if (works) candidates.push(multiplier);
    }
    return numbers(nonempty(candidates));
  },
};
