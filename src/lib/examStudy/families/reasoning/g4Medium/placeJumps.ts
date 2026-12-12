import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Jump = readonly [
  start: number,
  end: number,
  count: number,
  small: number,
  large: number,
  turn: "첫 번째" | "두 번째" | "마지막",
  fixed: number,
  place: "만" | "십만",
];

const jumps: readonly Jump[] = [
  [21000, 37000, 5, 2000, 5000, "첫 번째", 2000, "만"],
  [34000, 43000, 6, 1000, 2000, "두 번째", 1000, "만"],
  [45000, 55000, 6, 1000, 3000, "마지막", 3000, "만"],
  [65000, 50000, 6, 1000, 4000, "첫 번째", 1000, "만"],
  [79000, 61000, 5, 2000, 6000, "두 번째", 2000, "만"],
  [89000, 73000, 5, 2000, 8000, "마지막", 2000, "만"],
  [180000, 210000, 6, 3000, 7000, "첫 번째", 3000, "십만"],
  [288000, 308000, 6, 2000, 6000, "두 번째", 2000, "십만"],
  [384000, 412000, 5, 4000, 8000, "마지막", 4000, "십만"],
  [511000, 487000, 6, 2000, 6000, "첫 번째", 2000, "십만"],
  [623000, 587000, 6, 4000, 8000, "두 번째", 4000, "십만"],
  [713000, 686000, 5, 3000, 7000, "마지막", 3000, "십만"],
];

function jumping([
  start,
  end,
  count,
  small,
  large,
  turn,
  fixed,
  place,
]: Jump): ReasoningCase {
  const up = end > start;
  const unit = place === "만" ? 10000 : 100000;
  const digit = Math.floor(start / unit);
  const border = (up ? digit + 1 : digit) * unit;
  const distance = Math.abs(start - end);
  const s = small / 1000,
    l = large / 1000;
  const extra = distance / 1000 - count * s;
  const bigCount = extra / (l - s);
  const littleCount = count - bigCount;
  const slot = turn === "첫 번째" ? 0 : turn === "두 번째" ? 1 : count - 1;
  const freeSmall = littleCount - Number(fixed === small);
  const freeLarge = bigCount - Number(fixed === large);
  check(Number.isInteger(bigCount) && freeSmall > 0 && freeLarge > 0);
  const littleSteps = Array.from({ length: freeSmall }, () => s);
  const bigSteps = Array.from({ length: freeLarge }, () => l);
  function show(early: boolean) {
    const order = early
      ? [...bigSteps, ...littleSteps]
      : [...littleSteps, ...bigSteps];
    order.splice(slot, 0, fixed / 1000);
    let current = start / 1000;
    const values: number[] = [];
    const sums = order.map((move) => {
      const before = current;
      current += up ? move : -move;
      values.push(current);
      return `$${before}${up ? "+" : "-"}${move}=${current}$`;
    });
    const i = values.findIndex((x) =>
      up ? x * 1000 >= border : x * 1000 < border,
    );
    check(i > 0 && current * 1000 === end);
    return {
      step: i + 1,
      line: `정해진 간격은 그대로 두고 나머지 자리에 ${early ? "큰" : "작은"} 간격부터 넣으면 천 단위로 ${sums.join(", ")}이다. $${i}$번째의 $${values[i - 1] * 1000}$까지는 ${place}의 자리 숫자가 $${digit}$이고 $${i + 1}$번째의 $${values[i] * 1000}$에서 처음 $${digit + (up ? 1 : -1)}$로 바뀐다.`,
    };
  }
  const early = show(true),
    late = show(false);
  check(early.step < late.step);
  const answer = `작은 간격은 $${littleCount}$번, 큰 간격은 $${bigCount}$번이고, 가장 이르면 $${early.step}$번째, 가장 늦으면 $${late.step}$번째`;
  return {
    parameters: { start, end, count, small, large, turn, fixed, place },
    branch: `${turn} 간격이 정해진 ${up ? "올려" : "내려"} 세기`,
    content: `$${start}$에서 시작하여 한 번에 $${small}$ 또는 $${large}$씩 ${up ? "더하며" : "빼며"} 뛰어 센다. 모두 $${count}$번 뛰어 $${end}$이 되었고, ${turn}에는 $${fixed}$만큼 뛰었다.\n\n두 간격으로 각각 몇 번 뛰었는지 구하시오. ${place}의 자리 숫자가 가장 빨리 바뀌도록 뛰어 센 경우와 가장 늦게 바뀌도록 뛰어 센 경우에 각각 몇 번째에 처음 바뀌는지 구하고, 두 순서를 실제로 만들어 그 이유를 설명하시오.`,
    answer,
    steps: [
      `뛰는 순서만 바꾸면 전체 뛴 거리가 그대로이므로 마지막 수는 달라지지 않는다. 먼저 처음 수와 마지막 수의 차 $${Math.max(start, end)}-${Math.min(start, end)}=${distance}$에서 두 간격을 쓴 횟수를 구한다.`,
      `$1000$을 한 묶음으로 보면 전체 차는 $${distance / 1000}$묶음이고 두 간격은 $${s}$묶음과 $${l}$묶음이다. 모두 작은 간격으로 뛰면 $${s}\\times${count}=${s * count}$묶음이므로 $${distance / 1000}-${s * count}=${extra}$묶음이 모자란다.`,
      `작은 간격 한 번을 큰 간격으로 바꾸면 $${l}-${s}=${l - s}$묶음 더 뛴다. 큰 간격은 $${extra}\\div${l - s}=${bigCount}$번, 작은 간격은 $${count}-${bigCount}=${littleCount}$번이다.`,
      `${turn}에는 $${fixed}$만큼 뛰었다. 이 한 번을 빼면 작은 간격은 $${fixed === small ? `${littleCount}-1=` : ""}${freeSmall}$번, 큰 간격은 $${fixed === large ? `${bigCount}-1=` : ""}${freeLarge}$번 남는다. ${place}의 자리 숫자는 ${up ? `$${border}$에 닿거나 그보다 커질 때` : `$${border}$보다 작아질 때`} 처음 바뀐다.`,
      `뒤에 있는 큰 간격과 앞에 있는 작은 간격을 맞바꾸면 두 차례 사이에는 더 멀리 가고, 두 간격을 모두 쓴 뒤의 수는 같다. 따라서 정해진 자리를 빼고 큰 간격부터 놓으면 가장 일찍, 작은 간격부터 놓으면 가장 늦게 ${place}의 자리가 바뀐다.`,
      early.line,
      late.line,
      `두 순서 모두 ${turn}에 $${fixed}$만큼 뛰었고 $${littleCount}+${bigCount}=${count}$번 만에 $${end}$에 이르렀다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 수의 차 $${distance}$을 두 간격으로 채우려면 $${large}$씩 $${bigCount}$번, $${small}$씩 $${littleCount}$번 뛰어야 함을 설명한다.`,
        `모두 작은 간격으로 뛸 때의 $${s * count}$묶음과 실제 차 $${distance / 1000}$묶음을 비교한다.`,
        `큰 간격을 한 번씩 늘리고 작은 간격을 한 번씩 줄이면서 $${count}$번 만에 $${end}$에 이르는 경우를 찾는다.`,
        `처음 수 $${start}$도 뛴 횟수에 넣어 간격을 $${count - 1}$개만 센다.`,
      ),
      mark(
        `${turn}의 간격을 지키고 큰 간격과 작은 간격을 앞세운 두 순서를 만들어 ${place}의 자리 숫자가 처음 달라지는 때를 확인한다.`,
        `$${border}$을 기준으로 한 순서에서 처음 달라지는 때를 맞게 찾아낸다.`,
        `${turn} 자리를 고정하고 각 차례까지 갈 수 있는 가장 큰 수와 가장 작은 수를 나란히 써서 두 때를 확인한다.`,
        `${turn}에도 $${fixed === small ? large : small}$만큼 뛸 수 있다고 생각해 바뀌는 때를 정한다.`,
      ),
      mark(
        `정해지지 않은 자리에서 큰 간격을 앞으로 옮기면 같은 횟수에 간 거리가 줄지 않음을 설명하여 $${early.step}$번째보다 이르거나 $${late.step}$번째보다 늦을 수 없음을 보인다.`,
        `큰 간격을 앞쪽에 놓으면 일찍 바뀌는 이유만 설명한다.`,
        `남은 큰 간격 $${freeLarge}$번을 놓을 수 있는 자리를 모두 조사해 두 때를 벗어나는 경우가 없음을 보인다.`,
        up
          ? `$${border}$과 같아지는 경우만 세고 한 번에 그 수보다 커지는 경우를 놓친다.`
          : `$${border}$에 닿은 순간 이미 ${place}의 자리 숫자가 바뀌었다고 본다.`,
      ),
    ],
  };
}

export const placeJumpsFamily = medium({
  id: "reasoning-g4-place-jumps",
  section: "1-1-6 수 뛰어서 세기",
  title: "뛰어 세는 순서에 따라 달라지는 자리 바뀜",
  insight:
    "처음과 끝에서 두 간격을 쓴 횟수를 알아낸 뒤, 정해진 차례를 지키면서 높은 자리의 숫자가 가장 일찍 또는 늦게 달라지는 순서를 만들어야 한다.",
  cases: jumps.map(jumping),
  solve(content, figure) {
    const [initial, low, high, op, n, target, index, forced, place] = read(
      content,
      /^\$([1-9]\d{4,5})\$에서 시작하여 한 번에 \$([1-9]000)\$ 또는 \$([1-9]000)\$씩 (더하며|빼며) 뛰어 센다\. 모두 \$([4-6])\$번 뛰어 \$([1-9]\d{4,5})\$(?:이|가) 되었고, (첫 번째|두 번째|마지막)에는 \$([1-9]000)\$만큼 뛰었다\.\n\n두 간격으로 각각 몇 번 뛰었는지 구하시오\. (만|십만)의 자리 숫자가 가장 빨리 바뀌도록 뛰어 센 경우와 가장 늦게 바뀌도록 뛰어 센 경우에 각각 몇 번째에 처음 바뀌는지 구하고, 두 순서를 실제로 만들어 그 이유를 설명하시오\.$/,
      figure,
    );
    check(+low < +high && [low, high].includes(forced));
    const size = +n;
    const slot = index === "첫 번째" ? 1 : index === "두 번째" ? 2 : size;
    const column = place === "만" ? 5 : 6;
    const original = initial.at(-column);
    check(original);
    // Read the digit itself after every jump of every possible sequence.
    const times: number[] = [];
    const smallCounts = new Set<number>();
    for (let mask = 0; mask < 2 ** size; mask++) {
      let value = +initial,
        first = 0,
        small = 0;
      for (let i = 1; i <= size; i++) {
        const step = (mask >> (i - 1)) & 1 ? high : low;
        if (i === slot && step !== forced) break;
        value += op === "더하며" ? +step : -Number(step);
        if (step === low) small++;
        if (
          !first &&
          String(value).padStart(column, "0").at(-column) !== original
        )
          first = i;
        if (i === size && first && value === +target) {
          times.push(first);
          smallCounts.add(small);
        }
      }
    }
    check(times.length && smallCounts.size === 1);
    const [little] = smallCounts;
    return `작은 간격은 $${little}$번, 큰 간격은 $${size - little}$번이고, 가장 이르면 $${Math.min(...times)}$번째, 가장 늦으면 $${Math.max(...times)}$번째`;
  },
});
