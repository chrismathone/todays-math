import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";
import { printed } from "../g6Depth/print";

const places = ["가", "나", "다"];
const rules = {
  가: "가 작업실에서 보낸다",
  다: "다 작업실에서 받는다",
  나: "나 작업실이 보내거나 받아야 한다",
};
// Stock is measured in hundredths of a kilogram while working with
// remainders. Only the given kilogram readings are saved on the case.
type Sand = [
  a: number,
  b: number,
  cOrTotal: number,
  total: boolean,
  perClock: number,
  bag: number,
  rule: keyof typeof rules,
  greatest: boolean,
];
const shipments: Sand[] = [
  [493, 289, 216, false, 38, 43, "가", false],
  [224, 157, 483, true, 15, 16, "가", false],
  [316, 274, 374, false, 32, 37, "가", true],
  [167, 349, 817, true, 22, 26, "가", true],
  [104, 263, 160, false, 18, 17, "다", false],
  [233, 229, 736, true, 26, 29, "다", false],
  [497, 415, 448, false, 42, 47, "다", true],
  [373, 437, 1234, true, 44, 40, "다", true],
  [490, 240, 227, false, 33, 23, "나", false],
  [360, 290, 923, true, 46, 24, "나", false],
  [366, 236, 405, false, 37, 43, "나", true],
  [218, 186, 663, true, 22, 40, "나", true],
];
const kg = (value: number | string) => unitNum(value, "kg");
const weight = (n: number) => kg(n / 100);
const route = (from: number, to: number) =>
  `${places[from]}에서 ${places[to]}로`;
type Move = { from: number; to: number; left: number[] };
const statement = (clocks: number, sent: number, moves: Move[]) =>
  `모두 $${clocks}$개, 보낸 양 ${weight(sent)}, 남은 양(가, 나, 다 차례)은 ${moves.map((v) => `${route(v.from, v.to)} 보낼 때 ${v.left.map(weight).join(", ")}`).join(" 또는 ")}`;
const divide = (n: number, d: number) =>
  `${d}\\times${Math.floor(n / d)}+${n % d}`;

function workshop([
  a,
  b,
  reading,
  total,
  perClock,
  bag,
  rule,
  greatest,
]: Sand): ReasoningCase {
  const c = total ? reading - a - b : reading;
  const stock = [a, b, c];
  const whole = stock.map((n) => Math.floor(n / perClock));
  const rem = stock.map((n) => n % perClock);
  const original = whole.reduce((s, n) => s + n);
  const scrap = rem.reduce((s, n) => s + n);
  const most = original + 1;
  const given = total
    ? `세 작업실에 있는 색 모래는 모두 ${weight(reading)}이다. 가에는 ${weight(a)}, 나에는 ${weight(b)}이 있다`
    : `세 작업실에 색 모래가 각각 ${weight(a)}, ${weight(b)}, ${weight(c)} 있다`;
  const directions =
    rule === "가"
      ? [
          [0, 1],
          [0, 2],
        ]
      : rule === "다"
        ? [
            [0, 2],
            [1, 2],
          ]
        : [
            [0, 1],
            [1, 0],
            [1, 2],
            [2, 1],
          ];
  const options = directions.map(([from, to]) => ({
    from,
    to,
    max: Math.floor(stock[from] / bag),
    low: perClock - rem[to],
    high: rem[from],
  }));
  const upper = Math.max(...options.map((v) => v.max));
  const trials = range(1, upper);
  if (greatest) trials.reverse();
  const work: string[] = [],
    checks: string[] = [];
  const moves: Move[] = [];
  let selected = 0;
  for (const k of trials) {
    const sent = k * bag;
    const spare = sent % perClock;
    const attempt = options.map(({ from, to, max, low, high }) => {
      const move = route(from, to);
      if (k > max) return `${move}는 $${k}>${max}$이므로 봉지 수가 모자란다.`;
      if (spare < low)
        return `${move}는 $${spare}<${low}$이므로 따로 남는 부분으로는 받는 쪽에서 한 개를 더 만들 수 없다.`;
      if (spare > high)
        return `${move}는 $${spare}>${high}$이므로 보내는 쪽에서 온전한 묶음을 하나 더 풀어야 한다.`;
      const after = stock.slice();
      after[from] -= sent;
      after[to] += sent;
      const made = after.map((n) => Math.floor(n / perClock));
      const left = after.map((n) => n % perClock);
      const convert = left
        .map((n) => kg(`${n}\\times0.01=${n / 100}`))
        .join(", ");
      checks.push(
        `${move} 보내면 ${places[from]}에는 $${stock[from]}-${sent}=${after[from]}=${divide(after[from], perClock)}$단위, ${places[to]}에는 $${stock[to]}+${sent}=${after[to]}=${divide(after[to], perClock)}$단위의 모래가 있다. 다른 곳은 그대로이므로 가, 나, 다 차례로 완성한 수를 더하면 $${made.join("+")}=${most}$개이다. 같은 차례로 남는 양은 ${convert}이다.`,
      );
      moves.push({ from, to, left });
      return `${move}는 $${k}$봉지를 보낼 수 있고 $${spare}$단위가 $${low}$단위 이상 $${high}$단위 이하이므로 맞는다.`;
    });
    work.push(
      `$${k}$봉지는 $${bag}\\times${k}=${sent}=${divide(sent, perClock)}$이므로 따로 남는 부분은 $${spare}$단위이다. ${attempt.join(" ")}`,
    );
    if (moves.length) {
      selected = k;
      break;
    }
  }
  const amount = selected * bag;
  const answer = statement(most, amount, requireResults(moves));
  const example = options.find(
    (v) => v.from === moves[0].from && v.to === moves[0].to,
  )!;
  const examplePath = route(example.from, example.to);
  const kind = greatest ? "많은" : "적은";
  return printed({
    parameters: {
      a: a / 100,
      b: b / 100,
      reading: reading / 100,
      total,
      perClock: perClock / 100,
      bag: bag / 100,
      rule,
      greatest,
    },
    branch: {
      가: "보내는 곳 고정",
      나: "보내거나 받는 두 방향 비교",
      다: "받는 곳 고정",
    }[rule],
    content: `가, 나, 다 ${given}. 세 곳 모두 모래시계 한 개에 색 모래를 ${weight(perClock)}씩 쓴다.\n\n만들기 전에 한 곳에서 다른 한 곳으로 딱 한 번, ${weight(bag)}씩 꼭 채운 봉지를 한 봉지 이상 보낸다. ${rules[rule]}. 세 곳에서 완성할 수 있는 모래시계는 모두 최대 몇 개인지 구하시오. 이때 보내는 양이 가장 ${kind} 방법을 모두 찾아 보내는 곳과 받는 곳, 보낸 양과 각 작업실에 남는 양을 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `모래를 한곳에 다 모을 수 없으므로 각 작업실에서 완성할 수 있는 개수와 남는 양을 먼저 구한다. ${total ? `다에 있는 모래는 ${kg(`${reading / 100}-${a / 100}-${b / 100}=${c / 100}`)}이다. ` : ""}${kg(0.01)}을 한 단위로 세면 소수점을 두 자리 옮겨 같은 크기의 단위끼리 나눌 수 있다.`,
      `모래시계 한 개에는 $${perClock / 100}\\div0.01=${perClock}$단위, 한 봉지에는 $${bag / 100}\\div0.01=${bag}$단위가 든다. 모래시계는 온전한 한 개씩만 셀 수 있으므로 나눗셈의 몫에서 자연수 부분만 센다.`,
      ...stock.map(
        (n, i) =>
          `${places[i]}에는 $${n / 100}\\div0.01=${n}$단위가 있다. $${n}=${divide(n, perClock)}$이고 $${rem[i]}<${perClock}$이므로 $${whole[i]}$개를 만들면 $${rem[i]}$단위가 남는다.`,
      ),
      `보내기 전에는 $${whole.join("+")}=${original}$개를 만들 수 있다. 세 곳의 나머지를 모두 모으면 $${rem.join("+")}=${scrap}=${divide(scrap, perClock)}$이므로 두 개를 더 만들 양은 된다.`,
      `그러나 한 번 보내면 두 곳의 양만 바뀐다. 두 곳의 나머지는 각각 $${perClock}$단위보다 작으므로 합해도 $${perClock}\\times2=${2 * perClock}$단위보다 적다. 두 곳을 합쳐 더 만들 수 있는 모래시계는 많아야 한 개이므로 전체는 최대 $${original}+1=${most}$개이다.`,
      `보낸 양을 $${perClock}$단위짜리 묶음과 따로 남는 부분으로 나눈다. 온전한 묶음만 옮기면 보내는 곳에서 덜 만드는 수와 받는 곳에서 더 만드는 수가 같아 합은 그대로이다. 한 개가 늘 수 있는지는 따로 남는 부분이 결정한다.`,
      `이 부분이 보내는 곳의 처음 나머지보다 크면 온전한 묶음 하나를 더 풀어야 한다. 받는 곳이 한 개를 더 만들어도 합은 늘지 않는다. 따라서 이 부분이 보내는 곳의 나머지 이하여야 하고, 받는 곳의 나머지와 더해 $${perClock}$단위 이상이어야 한다. 두 조건이 다 맞으면 정확히 한 개가 늘어난다.`,
      ...options.map(
        ({ from, to, max, low, high }) =>
          `${route(from, to)}는 $${stock[from]}=${divide(stock[from], bag)}$이므로 최대 $${max}$봉지까지 보낼 수 있다. 따로 남는 부분은 받는 곳에 모자라는 $${perClock}-${rem[to]}=${low}$단위 이상이고 보내는 곳에 남는 $${high}$단위 이하여야 한다.`,
      ),
      `한 봉지의 양이 같으므로 ${greatest ? `보낼 수 있는 가장 많은 $${upper}$봉지부터 한 봉지씩 줄이면서` : "한 봉지부터 한 봉지씩 늘리면서"} 처음 $${most}$개가 되는 양을 찾는다.`,
      ...work,
      `따라서 $${selected}$봉지를 보낸다. 보낸 양을 킬로그램으로 되돌리면 ${kg(`${amount}\\times0.01=${amount / 100}`)}이다.`,
      ...checks,
      `$${most}$개를 실제로 만들 수 있고 $${selected}$봉지보다 ${greatest ? "많이" : "적게"} 보내는 경우는 모두 제외했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${kg(0.01)}을 한 단위로 하여 세 곳에서 만들 수 있는 $${original}$개와 나머지 $${rem.join(", ")}$단위를 구한다.`,
        partial: `가에서 $${whole[0]}$개를 만들고 ${weight(rem[0])}이 남는 것을 구한다.`,
        alternative: `소수점을 옮기지 않고 각 작업실의 모래를 ${weight(perClock)}으로 나누어 몫의 자연수 부분을 구하고 쓴 양을 빼 남은 양을 구한다.`,
        error: `가의 나머지 $${rem[0]}$단위를 ${kg(rem[0])}으로 적어 처음 모래보다 많이 남긴다.`,
      },
      {
        full: `두 곳만 양이 바뀌므로 $${most}$개를 넘을 수 없음을 보이고, ${examplePath} 보낼 때 따로 남는 부분이 $${example.low}$단위 이상 $${example.high}$단위 이하일 조건을 양쪽에서 설명한다.`,
        partial: `두 작업실의 나머지 합이 $${2 * perClock}$단위보다 작아 한 개까지만 늘 수 있음을 밝힌다.`,
        alternative: `${examplePath} 보낼 때 보내는 곳에서 만드는 수를 하나씩 줄여 보며 받는 곳에서 몇 개를 채워야 전체가 $${most}$개가 되는지 구하고 필요한 모래의 양을 비교한다.`,
        error: `세 곳의 나머지 $${scrap}$단위를 한데 모아 $${original + 2}$개까지 만들 수 있다고 본다.`,
      },
      {
        full: `허용된 모든 방향의 봉지 수를 확인하고 $${selected}$봉지보다 ${greatest ? "많이" : "적게"} 보내면 $${most}$개를 완성할 수 없음을 보인다.`,
        partial: `${examplePath} $${selected}$봉지를 보내면 한 개가 늘어남을 보인다.`,
        alternative: `각 방향으로 한 봉지부터 가능한 마지막 봉지까지 직접 옮겨 각 작업실의 몫을 구하고 합이 $${most}$개일 때 보낸 양을 비교한다.`,
        error: `${weight(bag)}씩 꼭 채우는 조건을 빼고 부족한 모래만 덜어 보낸다.`,
      },
      {
        full: `${weight(amount)}을 보내는 가능한 방향을 빠짐없이 쓰고 작업실별 완성 수와 남은 양을 원래 단위로 확인한다.`,
        partial: `${examplePath} 보낼 때 가에 남는 ${weight(moves[0].left[0])}을 구한다.`,
        alternative: `각 곳에서 완성한 수에 ${weight(perClock)}을 곱한 뒤 남은 양을 더하여 보낸 뒤의 세 무게와 맞는지 확인한다.`,
        error: `보낸 모래 중 따로 남는 부분 ${weight(amount % perClock)}을 받는 곳의 마지막 나머지로 바로 쓴다.`,
      },
    ],
  });
}

export const sand: ReasoningFamily = {
  id: "reasoning-g6-bridge-sand",
  grade: "초6",
  difficulty: "심화상",
  section: "2-2-5 나누어 주고 남는 양 알아보기",
  title: "모래를 한 번만 보내서 완성하는 모래시계",
  insight:
    "세 곳의 나머지를 모두 모을 수 없음을 밝히고, 보내는 양 중 완전한 묶음을 제외한 부분으로 한 개가 늘어나는 조건을 찾아 양쪽 작업실에서 확인해야 한다.",
  cases: shipments.map(workshop),
  solve(content, figure) {
    const [a, b, c, all, x, y, each, parcel, direction, choice] = readPrompt(
      content,
      /^가, 나, 다 세 작업실에(?: 색 모래가 각각 \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$, \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$, \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$ 있다| 있는 색 모래는 모두 \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$이다\. 가에는 \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$, 나에는 \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$이 있다)\. 세 곳 모두 모래시계 한 개에 색 모래를 \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$씩 쓴다\.\n\n만들기 전에 한 곳에서 다른 한 곳으로 딱 한 번, \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{kg\}\$씩 꼭 채운 봉지를 한 봉지 이상 보낸다\. (가 작업실에서 보낸다|다 작업실에서 받는다|나 작업실이 보내거나 받아야 한다)\. 세 곳에서 완성할 수 있는 모래시계는 모두 최대 몇 개인지 구하시오\. 이때 보내는 양이 가장 (많은|적은) 방법을 모두 찾아 보내는 곳과 받는 곳, 보낸 양과 각 작업실에 남는 양을 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    const units = (s: string) => {
      const [int, fraction = ""] = s.split(".");
      return 100 * Number(int) + Number(fraction.padEnd(2, "0"));
    };
    const initial = all
      ? [units(x), units(y), units(all) - units(x) - units(y)]
      : [a, b, c].map(units);
    const q = units(each),
      u = units(parcel);
    if (!q || !u || Math.min(...initial) <= 0 || Math.max(...initial) >= 1000)
      throw Error("모래의 양을 확인하세요.");
    const largest = choice === "많은";
    // Move each whole shipment directly. Repack all three stocks
    // independently, without using the bounds for the remainders.
    let count = -1,
      amount = 0;
    const moves: Move[] = [];
    for (let from = 0; from < 3; from++)
      for (let to = 0; to < 3; to++) {
        if (from === to) continue;
        if (direction.startsWith("가") && from !== 0) continue;
        if (direction.startsWith("다") && to !== 2) continue;
        if (direction.startsWith("나") && from !== 1 && to !== 1) continue;
        for (let sent = u; sent <= initial[from]; sent += u) {
          const stock = initial.slice();
          stock[from] -= sent;
          stock[to] += sent;
          const possible = stock.reduce((n, v) => n + Math.floor(v / q), 0);
          if (
            possible > count ||
            (possible === count && (largest ? sent > amount : sent < amount))
          ) {
            count = possible;
            amount = sent;
            moves.length = 0;
          }
          if (possible === count && sent === amount)
            moves.push({ from, to, left: stock.map((v) => v % q) });
        }
      }
    return statement(count, amount, requireResults(moves));
  },
};
