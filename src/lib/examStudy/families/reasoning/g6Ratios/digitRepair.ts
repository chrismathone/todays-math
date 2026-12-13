import { divisors, gcd, lcm } from "@/lib/elementary/math";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, range, readPrompt, requireResults } from "../upper/shared";

type Copy = [first: number, second: number, place: "일" | "십"];
const copies: Copy[] = [
  [46, 69, "일"],
  [38, 95, "일"],
  [48, 32, "일"],
  [36, 48, "일"],
  [45, 75, "일"],
  [64, 80, "일"],
  [18, 15, "십"],
  [16, 10, "십"],
  [56, 42, "십"],
  [36, 45, "십"],
  [64, 16, "십"],
  [24, 28, "십"],
];

function digitRepair([first, second, place]: Copy): ReasoningCase {
  const tens = place === "십";
  const factor = gcd(first, second);
  const p = first / factor,
    q = second / factor;
  const common = divisors(factor);
  const low = tens ? 10 + (first % 10) : first - (first % 10),
    high = tens ? low + 80 : low + 9;
  const stride = tens ? lcm(p, 10) : p;
  const lower = first - low,
    higher = high - first;
  const down = Math.floor(lower / stride),
    up = Math.floor(higher / stride);
  const rows = range(-down, up)
    .filter((i) => i !== 0)
    .map((i) => {
      const x = first + i * stride,
        times = x / p,
        y = times * q;
      const inRange = y >= 10 && y <= 99;
      const sameTens = Math.floor(y / 10) === Math.floor(second / 10);
      const sameOnes = y % 10 === second % 10;
      const valid = inRange && (sameTens || sameOnes);
      const why = !inRange
        ? `$${y}$는 두 자리 수가 아니므로 제외한다.`
        : valid
          ? `$${second}$에서 ${sameTens ? "일" : "십"}의 자리 숫자만 바뀌므로 가능하다.`
          : `$${second}$와 비교하면 십의 자리와 일의 자리가 모두 바뀌므로 제외한다.`;
      const op = i < 0 ? "-" : "+";
      const by = Math.abs(i);
      const getX =
        by === 1
          ? `${first}${op}${stride}=${x}`
          : `${first}${op}${stride}\\times${by}=${first}${op}${stride * by}=${x}`;
      return { x, y, times, valid, why, getX };
    });
  const valid = requireResults(rows.filter((row) => row.valid));
  const miss = rows.find((row) => !row.valid)!;
  const sample = valid[0];
  const answer = valid.map((row) => `$${row.x}:${row.y}$`).join(", ");
  const checkLimit = (n: number, steps: number) =>
    steps === 0
      ? `$${n}<${stride}$`
      : `$${n}=${stride}\\times${steps}${n % stride ? "+" + (n % stride) : ""}$`;
  const interval = tens
    ? `일의 자리 숫자 $${first % 10}$가 그대로이면 처음 전항과의 차는 $10$의 배수이기도 하다. $10$의 배수를 작은 수부터 쓰면 ${numbers(range(1, stride / 10).map((i) => i * 10))}이다. 이 중 처음으로 $${p}$로 나누어떨어지는 수는 $${stride}$이므로 가능한 차는 $${stride}$의 배수이다.`
    : `십의 자리 숫자 $${Math.floor(first / 10)}$가 그대로이므로 전항이 달라지는 범위 안에서 $${p}$씩 줄이거나 늘리면 된다.`;
  return printed({
    parameters: { first, second, place },
    branch: tens
      ? "일의 자리와 배수 조건을 함께 맞추는 경우"
      : "십의 자리를 두고 같은 묶음을 찾는 경우",
    content: `비 $${first}:${second}$에서 전항은 ${place}의 자리 숫자만, 후항은 두 자리 중 한 자리의 숫자만 각각 원래와 다른 숫자로 바꾼다. 바꾼 두 수도 모두 두 자리 자연수이다.\n\n처음과 비율이 같은 비를 빠짐없이 구하고, 다른 비는 만들 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `두 숫자를 따로 고르면 비율이 달라질 수 있다. 처음 비의 두 항을 같은 수로 나누어 비율을 유지하면, 전항을 정했을 때 후항을 어떻게 고쳐야 하는지 알 수 있다.`,
      `$${first}$와 $${second}$의 공약수는 ${numbers(common)}이다. 가장 큰 공약수 $${factor}$로 나누면 $${first}\\div${factor}=${p}$, $${second}\\div${factor}=${q}$이므로 $${first}:${second}=${p}:${q}$이다.`,
      `$${p}$와 $${q}$의 공약수는 $1$뿐이다. 같은 비율의 자연수의 비를 가장 간단히 하면 언제나 $${p}:${q}$이므로, 거꾸로 두 항에 같은 자연수를 곱하면 원래의 비를 얻는다. 전항은 $${p}$의 배수이고 처음 전항도 이 수의 배수이므로 두 전항의 차도 $${p}$의 배수이다.`,
      interval,
      `전항은 $${low}$ 이상 $${high}$ 이하이다. 줄일 수 있는 양은 많아야 $${first}-${low}=${lower}$이고, ${checkLimit(lower, down)}이므로 ${down ? `$${stride}$씩 $${down}$번까지 줄일 수 있다` : "줄이는 경우는 없다"}. 늘릴 수 있는 양은 많아야 $${high}-${first}=${higher}$이고, ${checkLimit(higher, up)}이므로 ${up ? `$${stride}$씩 $${up}$번까지 늘릴 수 있다` : "늘리는 경우는 없다"}.`,
      `원래 숫자는 그대로 둘 수 없다. 각 전항을 $${p}$로 나눈 몫을 $${q}$에 곱하면 후항이 정해진다.`,
      ...rows.map(
        (row) =>
          `전항이 $${row.getX}$이면 $${row.x}\\div${p}=${row.times}$이므로 후항은 $${q}\\times${row.times}=${row.y}$이다. ${row.why}`,
      ),
      `남은 비의 두 항을 각각 같은 수로 나누면 ${valid.map(({ x, y, times }) => `$${x}\\div${times}=${p}$, $${y}\\div${times}=${q}$`).join("이고, ")}이다. 모두 $${p}:${q}$로 돌아가고 전항에서도 ${place}의 자리만 바뀌었다.`,
      `따라서 만들 수 있는 비는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `공약수 $${factor}$로 두 항을 나누어 $${p}:${q}$를 얻고 전항과 후항이 각각 $${p}$와 $${q}$의 같은 배가 되는 이유를 밝힌다.`,
        partial: `처음 비를 $${p}:${q}$로 고치지만 전항을 정할 때의 조건으로 연결하지 못한다.`,
        alternative: `후항은 전항을 $${first}$로 나누고 $${second}$를 곱한 값이므로, 약분한 뒤 전항이 $${p}$의 배수여야 함을 보인다.`,
        error: `$${first}$와 $${second}$에 같은 수를 더하면 비율이 유지된다고 본다.`,
      },
      {
        full: `전항은 $${low}$부터 $${high}$ 사이로 한정되고 차는 $${stride}$의 배수임을 이용하여 ${numbers(rows.map((r) => r.x))}만 조사하면 됨을 보인다.`,
        partial: `전항에서 ${place}의 자리만 바뀐 $${sample.x}$를 찾지만 나머지도 모두 살펴본 근거가 없다.`,
        alternative: `전항의 ${place}의 자리에 올 수 있는 숫자를 하나씩 넣고 $${p}$로 나누어떨어지는 수를 골라 $${first}$만 제외한다.`,
        error: `전항을 $${first}$ 그대로 두어도 된다고 보아 고치기 전의 비를 포함한다.`,
      },
      {
        full: `대응하는 후항을 빠짐없이 계산하고 $${miss.y}$를 제외한 근거와 남은 비의 두 자리 조건 및 비율을 확인한다.`,
        partial: `전항 $${sample.x}$에 맞는 후항 $${sample.y}$를 찾았으나 $${miss.x}:${miss.y}$를 제외할 근거를 쓰지 않는다.`,
        alternative: `후항 $${second}$의 한 자리만 바꾼 두 자리 수부터 모은 뒤, 각각 $${q}$로 나누고 $${p}$를 곱해 전항의 ${place}의 자리만 달라졌는지 확인한다.`,
        error: `$${miss.x}:${miss.y}$도 비율은 같으므로 ${miss.y >= 10 && miss.y <= 99 ? "후항에서 숫자가 두 개 바뀌어도" : "후항이 두 자리 수가 아니어도"} 된다고 본다.`,
      },
    ],
  });
}

export const digitRepairFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-digit-repair",
  grade: "초6",
  section: "2-4-1 비의 성질 알아보기",
  difficulty: "심화중",
  title: "두 자리 수로 적은 비",
  insight:
    "전항에서 바꿀 수 있는 자리에 따라 가능한 차의 간격을 정하고, 대응하는 후항에서 숫자가 정확히 한 자리만 달라지는지 다시 확인한다.",
  cases: copies.map(digitRepair),
  solve(content, figure) {
    const [a, b, place] = readPrompt(
      content,
      /^비 \$([1-9]\d):([1-9]\d)\$에서 전항은 (일|십)의 자리 숫자만, 후항은 두 자리 중 한 자리의 숫자만 각각 원래와 다른 숫자로 바꾼다\. 바꾼 두 수도 모두 두 자리 자연수이다\.\n\n처음과 비율이 같은 비를 빠짐없이 구하고, 다른 비는 만들 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    const index = place === "일" ? 1 : 0;
    const found: string[] = [];
    for (let x = 10; x < 100; x++) {
      const s = String(x);
      if (s[index] === a[index] || s[1 - index] !== a[1 - index]) continue;
      for (let y = 10; y < 100; y++) {
        const t = String(y);
        if (
          Number(t[0] === b[0]) + Number(t[1] === b[1]) === 1 &&
          x * Number(b) === y * Number(a)
        )
          found.push(`$${x}:${y}$`);
      }
    }
    return requireResults(found).join(", ");
  },
};
