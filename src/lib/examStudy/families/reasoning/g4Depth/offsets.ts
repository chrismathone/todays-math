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
  | "같음"
  | "큼"
  | "작음"
  | "차"
  | "차 미만"
  | "큰 쪽 미만"
  | "작은 쪽 미만"
  | "같거나 차"
  | "늘어난 양"
  | "줄어든 양"
  | "큰 변화";
type Offset = readonly [
  tensChange: number,
  onesChange: number,
  rule: Observation,
  amount: number,
  above?: number,
];

// Each comparison changes what information survives the two copying errors.
// An open interval has a witness at each excluded endpoint.
const conditions: readonly Offset[] = [
  [3, -10, "같음", 0],
  [-2, 30, "늘어난 양", 2],
  [4, -24, "큼", 8],
  [-3, 10, "줄어든 양", 2],
  [3, -20, "작음", 20],
  [-7, 20, "큰 변화", 2],
  [6, -18, "차", 30],
  [-6, 15, "같거나 차", 15],
  [3, -11, "차 미만", 8],
  [-5, 28, "차 미만", 12, 4],
  [4, -15, "큰 쪽 미만", 20],
  [-3, 23, "큰 쪽 미만", 16, 4],
  [4, -26, "작은 쪽 미만", 12],
  [-6, 17, "작은 쪽 미만", 27, 9],
];

type Band = readonly [number, number];
const divide = (x: number, y: number) => `$${x}\\div${y}=${x / y}$`;

function compare([tensChange, onesChange, rule, amount, above]: Offset) {
  const up = tensChange > 0;
  const b = Math.abs(onesChange);
  const max = 9 * b;
  const increase = up ? "몇십" : "일의 자리";
  const decrease = up ? "일의 자리" : "몇십";
  if (rule === "늘어난 양" || rule === "줄어든 양" || rule === "큰 변화") {
    const either = rule === "큰 변화";
    const tensBigger = either || (rule === "늘어난 양") === up;
    const onesBigger = either || !tensBigger;
    const observation = either
      ? `두 부분 곱에서 바뀐 양을 비교하니 큰 양이 작은 양의 ${amount}배였습니다.`
      : `잘못 계산한 두 부분 곱을 각각 바른 부분 곱과 비교하니 ${rule}이 ${rule === "늘어난 양" ? "줄어든 양" : "늘어난 양"}의 ${amount}배였습니다.`;
    const reason = [
      ...(either
        ? []
        : [
            `${rule === "늘어난 양" ? increase : decrease} 쪽에서 바뀐 양이 더 크다.`,
          ]),
      ...(tensBigger
        ? [
            `몇십 쪽이 더 많이 바뀌면 그 양을 ${amount}로 나누어 일의 자리 쪽에서 바뀐 양을 구한다.`,
          ]
        : []),
      ...(onesBigger
        ? [
            `일의 자리 쪽이 더 많이 바뀌면 몇십 쪽에서 바뀐 양에 ${amount}를 곱한다.`,
          ]
        : []),
      ...(either
        ? ["어느 쪽이 더 많이 바뀌었는지 모르므로 두 방법을 모두 살핀다."]
        : []),
    ].join(" ");
    return {
      observation,
      reason,
      limit: tensBigger ? max * amount : max / amount,
      bound: tensBigger
        ? `몇십 쪽은 일의 자리 쪽의 ${amount}배까지 가능하므로 ${times(max, amount)}까지 살핀다.`
        : `몇십 쪽에서 바뀐 양의 ${amount}배가 이보다 클 수 없으므로 몇십 쪽은 ${divide(max, amount)}까지 살핀다.`,
      needed(x: number) {
        const targets = [
          ...(tensBigger ? [x / amount] : []),
          ...(onesBigger ? [x * amount] : []),
        ];
        return {
          wanted: targets
            .map((y) => (y < x ? divide(x, amount) : times(x, amount)))
            .join(" 또는 "),
          fits: (y: number) => targets.includes(y),
        };
      },
      check(inc: number, dec: number) {
        return `${times(Math.min(inc, dec), amount)}이므로 ${inc > dec ? "늘어난" : "줄어든"} 양이 ${inc > dec ? "줄어든" : "늘어난"} 양의 ${amount}배이다.`;
      },
      error: either
        ? "늘어난 양이 더 큰 경우만 살피고 반대쪽이 더 큰 경우를 빠뜨린다."
        : `${rule}이 더 커야 하는데 반대로 다른 쪽을 ${amount}배로 본다.`,
      branch: either ? "either-multiple" : "given-multiple",
    };
  }
  const more = rule === "큼" || rule === "큰 쪽 미만";
  const less = rule === "작음" || rule === "작은 쪽 미만";
  const open = rule.endsWith("미만");
  const same = rule === "같거나 차";
  const observation =
    "두 줄의 자리를 맞춰 더해 보니 바른 곱" +
    (rule === "같음"
      ? "과 같았습니다."
      : same
        ? `과 같거나 바른 곱과의 차가 ${amount}였습니다.`
        : (more || less
            ? `보다 ${more ? "컸" : "작았"}고 차는 `
            : "과의 차는 ") +
          (open
            ? `${above ? `${above}보다 크고 ` : ""}${amount}보다 작았습니다.`
            : `${amount}${[2, 4, 5, 9].includes(amount % 10) ? "였습니다" : "이었습니다"}.`));
  const high = open ? amount - 1 : amount;
  const low = open ? (above ?? 0) + 1 : amount;
  const bands: Band[] = [];
  if (rule === "같음") bands.push([0, 0]);
  else if (open && !above && !more && !less) bands.push([-high, high]);
  else {
    if (!(more || less) || more === up) bands.push([-high, -low]);
    if (same) bands.push([0, 0]);
    if (!(more || less) || more !== up) bands.push([low, high]);
  }
  const slack = Math.max(0, ...bands.map(([start]) => -start));
  const amountText = open ? `${low}부터 ${high}까지의 수만큼` : `${amount}만큼`;
  const reason = [
    "두 줄을 더하면 늘어난 양과 줄어든 양 가운데 서로 같은 만큼은 지워진다.",
    ...(open
      ? [
          `차가 ${amount}보다 작으므로 많아야 $${amount}-1=${high}$이다.${above ? ` 또 ${above}보다 크므로 적어도 $${above}+1=${low}$이다.` : ""}`,
        ]
      : []),
    rule === "같음"
      ? "두 줄에서 바뀐 양이 같아야 한다."
      : more || less
        ? `${more ? increase : decrease} 쪽에서 바뀐 양이 ${more ? decrease : increase} 쪽보다 ${amountText} 커야 한다.`
        : same
          ? `두 양이 같을 때와 한쪽이 다른 쪽보다 ${amount}만큼 클 때를 모두 살핀다.`
          : open && !above
            ? `두 줄에서 바뀐 양이 같거나 그 차가 ${high}까지여야 한다.`
            : `어느 쪽이 더 큰지 모르므로 한쪽이 다른 쪽보다 ${amountText} 큰 두 방향을 모두 살핀다.`,
  ].join(" ");
  return {
    observation,
    reason,
    limit: max + slack,
    bound: slack
      ? `몇십 쪽은 이보다 ${slack}만큼 더 바뀔 수 있어 $${max}+${slack}=${max + slack}$까지 살피면 된다.`
      : "몇십 쪽은 이보다 더 많이 바뀔 수 없다.",
    needed(x: number) {
      const target = (delta: number) =>
        delta === 0
          ? String(x)
          : `$${x}${delta < 0 ? "-" : "+"}${Math.abs(delta)}=${x + delta}$`;
      return {
        wanted: bands
          .map(([l, h]) =>
            l === h ? target(l) : `${target(l)}부터 ${target(h)}까지`,
          )
          .join(" 또는 "),
        fits: (y: number) => bands.some(([l, h]) => x + l <= y && y <= x + h),
      };
    },
    check(inc: number, dec: number) {
      return inc === dec
        ? "두 양이 같아 바른 곱과 같다."
        : `따라서 바른 곱보다 $${Math.max(inc, dec)}-${Math.min(inc, dec)}=${Math.abs(inc - dec)}$만큼 더 ${inc > dec ? "크다" : "작다"}.`;
    },
    error:
      rule === "같음"
        ? "두 줄을 모두 잘못 썼으므로 합도 반드시 틀린다고 본다."
        : same
          ? `차가 ${amount}인 경우만 고르고 두 변화가 서로 지워질 때를 빠뜨린다.`
          : open
            ? `차가 꼭 ${above ?? amount}인 경우까지 허용한다.`
            : rule === "차"
              ? `${increase} 쪽이 더 크게 바뀐 경우만 남기고 반대쪽을 빠뜨린다.`
              : `차가 ${amount}이면 어느 쪽이 더 큰지에 관계없이 고른다.`,
    branch:
      rule === "같음" || same
        ? "cancel"
        : above
          ? "between"
          : more || less
            ? "one-direction"
            : "both-directions",
  };
}

function make(condition: Offset): ReasoningCase {
  const [tensChange, onesChange, rule, amount, above] = condition;
  const up = tensChange > 0;
  const a = Math.abs(tensChange),
    b = Math.abs(onesChange);
  const plan = compare(condition);
  const limit = Math.floor(plan.limit / (10 * a));
  const available = range(0, 9).map((u) => b * u);
  const rows = range(1, limit).map((t) => {
    const { wanted, fits } = plan.needed(10 * a * t);
    const digits = range(0, 9).filter((u) => fits(b * u));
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
  const check = hits.map((m) => {
    const x = a * (m - (m % 10)),
      y = b * (m % 10);
    const inc = up ? x : y,
      dec = up ? y : x;
    return `${m}일 때 늘어난 양은 ${times(up ? a : b, up ? m - (m % 10) : m % 10)}, 줄어든 양은 ${times(up ? b : a, up ? m % 10 : m - (m % 10))}이다. ${plan.check(inc, dec)}`;
  });
  return {
    parameters: {
      tensChange,
      onesChange,
      rule,
      amount,
      ...(above ? { above } : {}),
    },
    branch: plan.branch,
    content: `어떤 세 자리 수에 두 자리 수를 곱하려고 합니다. 몇십을 곱하는 줄에는 처음 세 자리 수보다 ${a} ${up ? "큰" : "작은"} 수를, 일의 자리 숫자를 곱하는 줄에는 처음 세 자리 수보다 ${b} ${up ? "작은" : "큰"} 수를 잘못 썼습니다. ${plan.observation} 곱하려던 두 자리 수를 모두 찾고 처음 수를 몰라도 되는 까닭을 설명하세요.`,
    answer,
    steps: [
      `곱셈은 같은 수를 여러 번 더한 것이다. 처음 수보다 ${a} ${up ? "큰" : "작은"} 수를 쓰면 한 번 더할 때마다 ${a}만큼씩 차이가 쌓인다. 십의 자리 숫자가 1이면 10번이므로 몇십 쪽의 부분 곱은 ${times(a, 10)}만큼 ${up ? "늘어난다" : "줄어든다"}. 십의 자리 숫자가 1씩 커질 때마다 이만큼씩 더 바뀐다.`,
      `일의 자리 숫자가 0부터 9까지일 때는 반대로 ${b}씩 ${up ? "줄어드는" : "늘어나는"} 양이 차례로 ${numbers(available)}이다. ${plan.reason}`,
      `일의 자리 쪽은 아무리 많이 바뀌어도 ${times(b, 9)}만큼이다. ${plan.bound} 십의 자리 숫자가 ${limit + 1}이면 벌써 ${times(a, 10 * (limit + 1))}이므로 1부터 ${limit}까지만 확인하면 된다.`,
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
        error: `${sample}에서 일의 자리 쪽의 변화를 무시하고 몇십 쪽에서 바뀐 양 ${a * tens}만 살핀다.`,
      },
      {
        full: `${answer}에서 각각 늘고 줄어든 양을 비교해 두 부분 곱의 변화가 주어진 기록과 같은지 확인한다.`,
        partial: `${sample}에서 몇십 쪽이 ${a * tens}, 일의 자리 쪽이 ${b * loose}만큼 바뀜을 구한다.`,
        alternative: `처음 수가 무엇이든 변화량이 같음을 보인 뒤 200을 예로 들어 ${200 + tensChange}에 몇십을, ${200 + onesChange}에 일의 자리 숫자를 곱해 두 부분 곱이 바뀐 양을 확인한다.`,
        error: plan.error,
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
      possibleGap,
      sign,
      above,
      amount,
      comparison,
      relative,
      factor,
    ] = read(
      content,
      figure,
      /^어떤 세 자리 수에 두 자리 수를 곱하려고 합니다\. 몇십을 곱하는 줄에는 처음 세 자리 수보다 \$([1-9]\d?)\$ (큰|작은) 수를, 일의 자리 숫자를 곱하는 줄에는 처음 세 자리 수보다 \$([1-9]\d?)\$ (큰|작은) 수를 잘못 썼습니다\. (?:두 줄의 자리를 맞춰 더해 보니 바른 (곱과 같았습니다|곱과 같거나 바른 곱과의 차가 \$([1-9]\d{0,2})\$(?:이었습니다|였습니다)|(?:곱보다 (컸|작았)고 차는|곱과의 차는) (?:\$([1-9]\d{0,2})\$보다 크고 )?\$([1-9]\d{0,2})\$(이었습니다|였습니다|보다 작았습니다))|(두 부분 곱에서 바뀐 양을 비교하니 큰 양이 작은 양의|잘못 계산한 두 부분 곱을 각각 바른 부분 곱과 비교하니 늘어난 양이 줄어든 양의|잘못 계산한 두 부분 곱을 각각 바른 부분 곱과 비교하니 줄어든 양이 늘어난 양의) \$([2-9])\$배였습니다)\. 곱하려던 두 자리 수를 모두 찾고 처음 수를 몰라도 되는 까닭을 설명하세요\.$/,
    );
    const open = comparison === "보다 작았습니다";
    if (
      tensDirection === onesDirection ||
      (above && (!open || Number(above) >= Number(amount)))
    )
      throw new Error("두 줄의 변화와 차의 범위를 확인하세요.");
    // Recompute the two written products, their sum, and the correct products
    // for every possible original. No inferred digit bounds are shared.
    const candidates: number[] = [];
    for (let multiplier = 10; multiplier <= 99; multiplier++) {
      const [left, right] = String(multiplier).split("").map(Number);
      let works = true;
      for (let original = 100; original <= 999; original++) {
        const tens =
          tensDirection === "큰" ? original + Number(a) : original - Number(a);
        const units =
          onesDirection === "큰" ? original + Number(b) : original - Number(b);
        const first = tens * left * 10,
          second = units * right;
        if (relative) {
          const changes = [
            first - original * left * 10,
            second - original * right,
          ];
          const gain = Math.max(...changes),
            loss = -Math.min(...changes);
          works =
            gain > 0 &&
            loss > 0 &&
            (relative.includes("늘어난 양이")
              ? gain === loss * Number(factor)
              : relative.includes("줄어든 양이")
                ? loss === gain * Number(factor)
                : Math.max(gain, loss) ===
                  Math.min(gain, loss) * Number(factor));
        } else {
          const obtained = first + second;
          const correct = original * multiplier;
          const distance = Math.abs(obtained - correct);
          works =
            record === "곱과 같았습니다"
              ? distance === 0
              : possibleGap
                ? distance === 0 || distance === Number(possibleGap)
                : !(
                    (sign === "컸" && obtained <= correct) ||
                    (sign === "작았" && obtained >= correct)
                  ) &&
                  (open
                    ? distance < Number(amount) &&
                      (!above || distance > Number(above))
                    : distance === Number(amount));
        }
        if (!works) break;
      }
      if (works) candidates.push(multiplier);
    }
    return numbers(nonempty(candidates));
  },
};
