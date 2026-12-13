import { n } from "@/lib/elementary/format";
import { numbers } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const places = ["천", "백", "십", "일"] as const;
type Place = (typeof places)[number];
type Note = readonly [
  left: number,
  right: number,
  first: Place,
  second: Place,
  together: boolean,
  offset: number,
];

const notes: readonly Note[] = [
  [2, 7, "천", "백", true, 1],
  [8, 3, "천", "백", true, -4],
  [6, 4, "십", "일", true, 3],
  [2, 5, "십", "일", true, -2],
  [3, 8, "천", "십", false, 1],
  [5, 4, "천", "십", false, -2],
  [5, 6, "백", "일", false, 2],
  [4, 3, "백", "일", false, -1],
  [7, 3, "천", "일", true, 1],
  [6, 2, "백", "십", false, -2],
  [8, 5, "백", "십", true, -4],
  [3, 6, "천", "일", false, 5],
];

function uncover([
  left,
  right,
  first,
  second,
  together,
  offset,
]: Note): ReasoningCase {
  const up = offset > 0,
    gap = Math.abs(offset);
  const pairs = together
    ? [
        [0, 1],
        [1, 2],
        [2, 3],
      ]
    : [
        [0, 2],
        [0, 3],
        [1, 3],
      ];
  const positions = pairs
    .map(([i, j]) => `(${places[i]}, ${places[j]})`)
    .join(", ");
  const rows = pairs.map(([i, j]) => {
    const visible = [left, right];
    const tail = places.map((_, k) =>
      k === i || k === j ? 0 : visible.shift()!,
    );
    const a = tail[places.indexOf(first)],
      b = tail[places.indexOf(second)];
    const total = a + b,
      lead = total + offset;
    const intro = `${places[i]}의 자리와 ${places[j]}의 자리에 $0$을 쓰면 천의 자리부터 ${numbers(tail)}이다. ${first}의 자리 숫자와 ${second}의 자리 숫자의 합은 $${a}+${b}=${total}$이다.`;
    const operation = `$${total}${up ? "+" : "-"}${gap}=${lead}$`;
    if (lead < 1 || lead > 9) {
      const why =
        lead > 9
          ? `${operation}이므로 한 자리에 쓸 수 있는 가장 큰 숫자 $9$보다 크다.`
          : lead === 0
            ? `${operation}이므로 만의 자리에 $0$이 와서 다섯 자리 수가 되지 않는다.`
            : `가장 작은 숫자 $0$을 써도 차는 $${total}-0=${total}$이다. 이 차가 ${n(gap)}보다 작으므로 ${n(total)}보다 ${n(gap)} 작은 숫자는 없다.`;
      return { text: `${intro} ${why}`, tail };
    }
    const value = Number(`${lead}${tail.join("")}`);
    return {
      text: `${intro} 만의 자리 숫자는 ${operation}이므로 원래 수는 ${n(value)}이다.`,
      tail,
      value,
      lead,
      total,
    };
  });
  const hits = rows
    .filter((r) => r.value !== undefined)
    .sort((a, b) => a.value! - b.value!);
  check(hits.length === 2);
  const answer = hits
    .map((r) => `(${n(r.value!)}, ${n(r.lead! * 10000)})`)
    .join(", ");
  const wrong = rows.find((r) => !r.value)!;
  return {
    parameters: { left, right, first, second, together, offset },
    branch: up
      ? "만의 자리 숫자가 너무 큰 경우를 제외"
      : "만의 자리 숫자가 너무 작은 경우를 제외",
    content: `다섯 자리 수에서 만의 자리 숫자와 $0$ 두 개를 가렸다. 보이는 두 숫자는 왼쪽부터 ${n(left)}, ${n(right)}이다. 두 $0$은 서로 ${together ? "이웃한다" : "떨어져 있다"}.\n\n만의 자리 숫자는 ${first}의 자리 숫자와 ${second}의 자리 숫자의 합보다 ${n(gap)} ${up ? "크다" : "작다"}. (원래 수, 만의 자리 숫자가 나타내는 값)의 짝을 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `다섯 자리 수에는 만이 적어도 한 묶음 있으므로 맨 왼쪽에 쓸 수 있는 숫자는 $1$부터 $9$까지이다. 따라서 가린 두 $0$은 천, 백, 십, 일의 자리 중 두 곳에 있다.`,
      together
        ? `두 $0$이 이웃해야 하므로 왼쪽 $0$을 천, 백, 십의 자리에 차례로 놓고 바로 오른쪽에도 $0$을 놓는다. 두 자리는 ${positions}뿐이다.`
        : `두 $0$ 사이에 다른 숫자가 있어야 한다. 왼쪽 $0$이 천의 자리에 있으면 오른쪽 $0$은 십 또는 일의 자리에, 백의 자리에 있으면 일의 자리에만 올 수 있다. 십의 자리부터는 두 $0$을 띄워 놓을 수 없다. 따라서 두 자리는 ${positions}뿐이다.`,
      `빈 자리에 $0$을 남겨 두고 나머지 두 자리에 왼쪽부터 ${n(left)}, ${n(right)}을 쓰면 각 자리의 숫자가 정해진다. 만의 자리 숫자를 정할 때는 지정된 두 자리의 숫자 자체를 더한다.`,
      ...rows.map((r) => r.text),
      ...hits.map((r) => {
        const zeroPlaces = places.filter((_, i) => r.tail[i] === 0);
        return `${n(r.value!)}의 ${zeroPlaces[0]}의 자리와 ${zeroPlaces[1]}의 자리에 있는 두 $0$은 서로 ${together ? "이웃한다" : "떨어져 있다"}. 두 $0$과 맨 앞 숫자를 가리면 ${n(left)}, ${n(right)}이 차례로 남는다. 만의 자리 숫자 ${n(r.lead!)}은 ${first}의 자리와 ${second}의 자리 숫자의 합 ${n(r.total!)}보다 $${Math.max(r.total!, r.lead!)}-${Math.min(r.total!, r.lead!)}=${gap}$만큼 ${up ? "크다" : "작다"}. 만이 ${n(r.lead!)}묶음이므로 만의 자리 숫자가 나타내는 값은 $10000\\times${r.lead}=${r.lead! * 10000}$이다.`;
      }),
      `따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 $0$의 위치를 ${positions}로 빠짐없이 나누고 ${n(left)}, ${n(right)}의 순서를 지켰다.`,
        `두 $0$을 ${places[pairs[0][0]]}의 자리와 ${places[pairs[0][1]]}의 자리에 놓아 천의 자리부터 ${numbers(rows[0].tail)}을 얻었다.`,
        `${n(left)}, ${n(right)}이 보이는 두 자리를 먼저 골라 남은 두 곳이 서로 ${together ? "이웃하는" : "떨어진"} 배치만 남겼다.`,
        `눈에 보이는 ${n(left)}, ${n(right)}의 순서까지 바꾸어 썼다.`,
      ),
      mark(
        `${first}의 자리와 ${second}의 자리의 숫자를 더해 ${n(gap)}을 ${up ? "더하고" : "빼고"} 만의 자리에 올 수 없는 경우를 제외했다.`,
        `천의 자리부터 ${numbers(hits[0].tail)}인 경우에 만의 자리 숫자 ${n(hits[0].lead!)}을 구했다.`,
        `만의 자리에 $1$부터 $9$까지 써 보고 ${n(gap)}만큼 거꾸로 ${up ? "줄인" : "늘린"} 수가 두 숫자의 합과 맞는지 확인했다.`,
        `천의 자리부터 ${numbers(wrong.tail)}인 경우에도 다섯 자리 수가 된다고 보았다.`,
      ),
      mark(
        `남은 두 수에서 만의 자리 숫자가 나타내는 값을 각각 구해 두 짝 ${answer}이 맞음을 확인했다.`,
        `${n(hits[0].value!)}에서 만의 자리 숫자가 나타내는 값을 구했다.`,
        `각 수의 천의 자리부터 일의 자리까지를 모두 $0$으로 바꾸어 ${n(hits[0].lead! * 10000)}, ${n(hits[1].lead! * 10000)}을 얻었다.`,
        `${n(hits[1].value!)}의 만의 자리 숫자가 나타내는 값을 숫자 그대로 ${n(hits[1].lead!)}이라고 썼다.`,
      ),
    ],
  };
}

export const coveredDigits: ReasoningFamily = {
  id: "reasoning-g4-reach-covered-digits",
  grade: "초4",
  section: "1-1-2 다섯 자리 수 알아보기",
  difficulty: "심화중",
  title: "종이띠로 가린 숫자",
  insight:
    "빈 자리의 영이 보이는 두 숫자의 자리를 정한다. 두 자리의 숫자로 정한 맨 앞 숫자가 실제로 만의 자리에 올 수 있는지 확인하고 그 값을 구한다.",
  cases: notes.map(uncover),
  solve(content, figure) {
    const [a, b, relation, first, second, amount, direction] = read(
      content,
      /^다섯 자리 수에서 만의 자리 숫자와 \$0\$ 두 개를 가렸다\. 보이는 두 숫자는 왼쪽부터 \$([1-9])\$, \$([1-9])\$이다\. 두 \$0\$은 서로 (이웃한다|떨어져 있다)\.\n\n만의 자리 숫자는 ([천백십일])의 자리 숫자와 ([천백십일])의 자리 숫자의 합보다 \$([1-9])\$ (크다|작다)\. \(원래 수, 만의 자리 숫자가 나타내는 값\)의 짝을 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    const i = "천백십일".indexOf(first),
      j = "천백십일".indexOf(second);
    check(i < j);
    // Guess the leading digit and the two VISIBLE slots. Check the
    // difference from the digit sum, never insert the author's zero pairs.
    const found: string[] = [];
    for (let head = 1; head <= 9; head++)
      for (let x = 3; x >= 0; x--)
        for (let y = 3; y > x; y--) {
          const digits = [0, 0, 0, 0];
          digits[x] = +a;
          digits[y] = +b;
          if (digits.join("").includes("00") !== (relation === "이웃한다"))
            continue;
          const change = head - digits[i] - digits[j];
          if (change !== (direction === "크다" ? +amount : -Number(amount)))
            continue;
          const original = Number(String(head) + digits.join(""));
          found.push(`($${original}$, $${original - (original % 10000)}$)`);
        }
    check(found.length);
    return found.join(", ");
  },
};
