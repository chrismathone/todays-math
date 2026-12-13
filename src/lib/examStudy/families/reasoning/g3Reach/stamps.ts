import { n } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  decimal,
  decimals,
  mark,
  minus,
  plus,
  range,
  reach,
  read,
  times,
} from "./common";

type Given = readonly [startTenths: number, limitedDigit: number, ink: number];
const rolls: readonly Given[] = [
  [12, 2, 4],
  [27, 3, 4],
  [34, 4, 6],
  [51, 6, 8],
  [69, 7, 8],
  [14, 2, 4],
  [21, 3, 8],
  [36, 4, 8],
  [44, 5, 10],
  [57, 6, 10],
  [73, 8, 11],
  [18, 2, 11],
  [33, 4, 12],
  [48, 5, 11],
  [61, 7, 12],
  [79, 8, 11],
];

const result = (last: number, count: number) =>
  `마지막 수 ${decimal(last)}, 모두 ${n(count)}장`;
function countTenths(value: number) {
  const ones = Math.floor(value / 10),
    tail = value % 10;
  return `${decimal(value)}에서 자연수 부분 ${ones}만큼은 $0.1$이 ${times(10, ones)}개이고 낱개 ${tail}개까지 모두 ${plus(ones * 10, tail)}개이다.`;
}
function make([start, digit, ink]: Given): ReasoningCase {
  const base = digit * 10;
  const early = Number(start % 10 <= digit);
  const allowance = ink - early;
  const twice = base + digit;
  const stopBefore = allowance < digit + 2;
  const carryOn = allowance === 11;
  const last = stopBefore
    ? twice - 1
    : carryOn
      ? twice + 9
      : base + allowance - 2;
  const used = stopBefore ? early + digit : ink;
  const count = last - start + 1;
  const answer = result(last, count);
  const after = allowance - (digit + 2);
  const firstCards = range(start, base - 1)
    .map(decimal)
    .join(", ");
  const beforeDouble = range(base + 1, twice - 1)
    .map(decimal)
    .join(", ");
  const explain = stopBefore
    ? [
        `카드에 ${decimal(twice - 1)}까지 찍고 나면 더 찍을 수 있는 횟수는 ${minus(allowance, digit)}번이다. 바로 다음 ${decimal(twice)}에는 ${digit} 도장이 두 번 필요하므로 한 번이 부족하다.`,
      ]
    : [
        `자연수 ${digit}부터 ${decimal(twice)}까지는 ${plus(digit, 2)}번 찍는다. 그다음부터 ${decimal(base + 9)}까지는 ${digit} 도장이 왼쪽에만 한 번씩 필요하다.`,
        `더 찍을 수 있는 횟수는 ${minus(allowance, digit + 2)}번이므로 ` +
          (after === 0
            ? `${decimal(twice)}에서 이미 도장을 다 썼다.`
            : `오른쪽 숫자가 ${plus(digit, after)}인 ${decimal(base + digit + after)}까지 찍으면 도장을 다 쓴다.`),
        ...(carryOn
          ? [
              `그 뒤에는 왼쪽 숫자가 ${plus(digit, 1)}로 바뀐다. ${decimal(base + 10)}부터 ${decimal(last)}까지는 ${digit} 도장이 아예 필요 없으므로 이 카드들도 만들 수 있다. 그다음 ${decimal(last + 1)}에서야 오른쪽에 ${digit} 도장이 다시 필요하다.`,
            ]
          : [
              `그다음 ${decimal(last + 1)}도 왼쪽에 ${digit} 도장이 필요하므로 만들 수 없다.`,
            ]),
      ];
  return {
    parameters: { startTenths: start, limitedDigit: digit, ink },
    branch: stopBefore
      ? "두 번 찍는 카드 앞에서 멈춤"
      : carryOn
        ? "도장을 다 쓴 뒤에도 더 만듦"
        : "같은 왼쪽 숫자에서 도장을 다 씀",
    content: `${decimal(start)}부터 시작하여 $0.1$이 한 개씩 더 모인 수를 차례로 카드 한 장에 하나씩 도장으로 찍습니다. 자연수는 소수점 없이 씁니다. 숫자 ${digit} 도장은 모두 ${ink}번까지 찍을 수 있고 다른 도장은 얼마든지 찍을 수 있습니다. 카드를 건너뛰지 않고 가장 많이 만들 때 마지막 수와 만든 카드 수를 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `같은 크기의 $0.1$이 열 개 모이면 $1$이다. 따라서 소수점 오른쪽 숫자가 하나씩 커지다가 $9$ 다음에는 왼쪽 숫자가 하나 커진 자연수가 나온다. 한 카드에 같은 숫자가 두 번 나오면 같은 도장을 두 번 찍어야 한다.`,
      `처음부터 다음 자연수 바로 앞까지 찍는 수는 ${firstCards}이다. 왼쪽 숫자는 모두 ${digit - 1}이므로 오른쪽 숫자만 살피면 된다. ${early ? `${decimal(base - 10 + digit)}에서만 ${digit} 도장을 한 번 쓴다.` : `오른쪽 숫자가 ${start % 10}부터 시작하여 이미 ${digit}보다 크므로 ${digit} 도장을 쓰지 않는다.`} 따라서 앞으로 ${minus(ink, early)}번 더 찍을 수 있다.`,
      `이제 자연수 ${decimal(base)}를 찍는 한 장과 그 뒤 ${beforeDouble}에 해당하는 ${minus(digit, 1)}장은 각각 ${digit} 도장이 한 번씩 필요하므로 합해서 ${plus(1, digit - 1)}번을 쓴다. ${decimal(twice)}에서는 소수점 양쪽에 ${digit}을 한 번씩 찍어야 한다.`,
      ...explain,
      `만든 카드 수를 구하려면 처음과 끝이 각각 $0.1$이 몇 개 모인 수인지 세면 된다. ${countTenths(start)} ${countTenths(last)}`,
      `첫 카드 뒤로 ${minus(last, start)}장이 더 있으므로 첫 카드까지 합하면 ${plus(last - start, 1)}장이다.`,
      `실제로 ${decimal(last)}까지는 ${digit} 도장을 ${plus(early, used - early)}번 써서 ${ink}번을 넘지 않는다. 다음 카드까지 찍으려면 ${plus(used, stopBefore ? 2 : 1)}번이 되어 한도를 넘는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${firstCards}에 ${digit} 도장을 합해서 ${early}번 쓰고, ${decimal(base)}부터 ${decimal(twice - 1)}까지는 ${digit}번 더 쓴다고 계산한다.`,
        `${decimal(base - 1)} 다음 카드에 자연수 ${digit}을 찍는다고 밝힌다.`,
        `${decimal(start)}부터 차례로 수를 써서 ${digit}이 나온 자리에 표시하고 ${decimal(twice - 1)}까지 ${early + digit}곳을 센다.`,
        `소수점 왼쪽 숫자가 ${digit}인 카드에서도 오른쪽 숫자만 확인한다.`,
      ),
      mark(
        `${decimal(twice)}에 두 번 찍어야 함을 반영하여 ${decimal(last)}까지는 ${used}번으로 가능하고 ${decimal(last + 1)}까지는 ${ink}번을 넘는다고 보인다.`,
        `${decimal(twice)}에서 ${digit} 도장을 두 번 써야 함을 확인한다.`,
        `${digit} 도장을 찍는 자리만 따로 적어 ${ink + 1}번째에 해당하는 카드가 ${decimal(last + 1)}임을 구한다.`,
        carryOn
          ? `${decimal(base + 9)}에서 도장을 다 썼으니 ${decimal(base + 10)}도 찍을 수 없다고 본다.`
          : `${decimal(twice)}도 ${digit} 도장 한 번이면 된다고 센다.`,
      ),
      mark(
        `$0.1$이 ${start}개 모인 수부터 ${last}개 모인 수까지 양 끝을 넣어 ${count}장을 센다.`,
        `${decimal(start)}에서 ${decimal(last)}까지 $0.1$의 개수 차가 ${last - start}임을 구한다.`,
        `자연수 ${digit} 앞의 ${base - start}장과 ${digit}부터 마지막까지의 ${last - base + 1}장을 나누어 센 뒤 합한다.`,
        `처음 카드 한 장을 빼고 ${last - start}장이라고 쓴다.`,
      ),
    ],
  };
}

export const stamps = reach({
  id: "reasoning-g3-reach-stamps",
  section: decimals,
  title: "도장으로 찍는 번호 카드",
  difficulty: "심화중",
  insight:
    "소수점 양쪽에 같은 숫자가 나오면 한 장에 같은 도장을 두 번 써야 한다. 도장을 다 쓰고도 다음 수에 그 숫자가 없으면 계속할 수 있어 장수와 도장 횟수를 따로 세어야 한다.",
  cases: rolls.map(make),
  solve(content, figure) {
    const [ones, tenth, stamp, limit] = read(
      content,
      figure,
      /^\$([1-9])\.([1-9])\$부터 시작하여 \$0\.1\$이 한 개씩 더 모인 수를 차례로 카드 한 장에 하나씩 도장으로 찍습니다\. 자연수는 소수점 없이 씁니다\. 숫자 \$([1-9])\$ 도장은 모두 \$([1-9]\d?)\$번까지 찍을 수 있고 다른 도장은 얼마든지 찍을 수 있습니다\. 카드를 건너뛰지 않고 가장 많이 만들 때 마지막 수와 만든 카드 수를 구하고, 그 이유를 써 보세요\.$/,
    );
    let whole = +ones,
      tail = +tenth,
      budget = +limit;
    // Simulate each actual stamp, including whole-number cards, without
    // splitting the run at any of the author's instructional boundaries.
    for (let cards = 0; cards <= 10 * (Number(limit) + 1); cards++) {
      const digits = String(whole) + (tail ? String(tail) : "");
      budget -= [...digits].filter((d) => d === stamp).length;
      if (budget < 0) {
        if (cards === 0) throw new Error("첫 카드를 만들 수 없습니다.");
        return result(whole * 10 + tail - 1, cards);
      }
      tail++;
      if (tail === 10) {
        whole++;
        tail = 0;
      }
    }
    throw new Error("도장 횟수를 확인하세요.");
  },
});
