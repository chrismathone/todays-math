import type { ReasoningCase } from "../types";
import { fraction } from "../g5Bridge/common";
import { fifth, list, mark, range, read, requireList } from "../g5Depth/common";
import { conversion, decimal, section, thousandths } from "./decimals";

type Point = string | [number, number];
const sets: Point[][] = [
  [[12, 25], "0.594", [3, 5], "0.486"],
  ["0.59", [17, 25], [29, 50], "0.676"],
  [[9, 20], "0.24", "0.46", [1, 4]],
  ["0.327", "0.424", [17, 40], [8, 25]],
  [[9, 20], [9, 25], "0.449", "0.355"],
  ["0.623", [21, 40], "0.527", [5, 8]],
  [[23, 40], "0.376", [3, 8], "0.576"],
  ["0.511", [11, 25], [11, 20], "0.419"],
  [[7, 20], "0.239", "0.335", [1, 4]],
  ["0.334", [21, 50], "0.411", [13, 40]],
  [[7, 20], "0.45", [21, 50], "0.376"],
  ["0.82", [4, 5], "0.73", [3, 4]],
];

const bySize = (a: number, b: number) => a - b;
const distance = (a: number, b: number) =>
  `$${Math.max(a, b)}-${Math.min(a, b)}=${Math.abs(a - b)}$`;
const pair = (gone: number, flag: number) =>
  `$(${decimal(gone)}, ${decimal(flag)})$`;
const answerOf = (radius: number, options: string[]) =>
  `거리 $${decimal(radius)}$, ${options.join(", ")}`;

// The authored end spans are even in thousandths, so no fourth decimal place is needed.
function ends(gone: number, left: number, right: number) {
  const span = right - left,
    mid = left + span / 2;
  if (!Number.isInteger(mid))
    throw Error("가운데를 작은 칸으로 바로 표시할 수 있어야 합니다.");
  const lower = Math.floor(mid / 10) * 10,
    upper = Math.ceil(mid / 10) * 10;
  const intro = `$${decimal(gone)}$을 지우면 양 끝의 위치는 $${left}$칸과 $${right}$칸이다. 둘 사이는 ${distance(right, left)}칸이고, 그 절반은 $${span}\\div2=${span / 2}$칸이므로 가운데는 $${left}+${span / 2}=${mid}$칸인 곳이다.`;
  if (lower === upper)
    return {
      flags: [mid],
      radius: span / 2,
      lines: [
        intro,
        `$${mid}$은 $10$의 배수이므로 바로 그 자리에 꽂을 수 있다. 양 끝까지 ${distance(left, mid)}칸, ${distance(mid, right)}칸으로 같고, 다른 어느 눈금으로 옮겨도 한쪽 거리가 늘어난다.`,
      ],
    };
  const lowLoss = right - lower,
    highLoss = upper - left;
  const best = Math.min(lowLoss, highLoss);
  const flags =
    lowLoss === highLoss
      ? [lower, upper]
      : [lowLoss < highLoss ? lower : upper];
  const describe = (pos: number, loss: number) =>
    `$${pos}$칸인 곳에서 양 끝까지는 ${distance(pos, left)}칸과 ${distance(pos, right)}칸이므로 더 먼 쪽까지 $${loss}$칸이다.`;
  return {
    radius: best,
    flags,
    lines: [
      intro,
      `$${lower}<${mid}<${upper}$이고 $${upper}-${lower}=10$이므로 가운데 양쪽에서 가장 가까운 눈금은 $${lower}$칸과 $${upper}$칸인 곳이다. ${describe(lower, lowLoss)} ${describe(upper, highLoss)}`,
      `더 왼쪽에서는 오른쪽 끝까지 $${lowLoss}$칸보다 멀고, 더 오른쪽에서는 왼쪽 끝까지 $${highLoss}$칸보다 멀다. ${lowLoss === highLoss ? "두 눈금에서 거리가 같으므로" : "두 거리 중 작은 쪽을 고르면"} ${list(flags)}칸인 곳에서 가장 먼 거리가 $${best}$칸으로 가장 짧다.`,
    ],
  };
}

function make(points: Point[]): ReasoningCase {
  const shown = points
    .map((x) =>
      typeof x === "string" ? `$${x}$` : `$${fraction(x[0], x[1])}$`,
    )
    .join(", ");
  const converted = points
    .filter((x): x is [number, number] => typeof x !== "string")
    .map(conversion);
  const places = points
    .map((x) => thousandths(typeof x === "string" ? x : conversion(x).value))
    .sort(bySize);
  const [a, b, c, d] = places;
  const first = ends(a, b, d),
    last = ends(d, a, c);
  const best = Math.min(first.radius, last.radius);
  const low = d - best,
    high = a + best;
  const middle = range(low, high).filter((n) => n % 10 === 0);
  const inside =
    low > high
      ? `두 끝 사이는 ${distance(a, d)}칸이다. 깃발에서 양쪽으로 $${best}$칸씩 닿아도 $${best}\\times 2=${best * 2}<${d - a}$이므로 두 끝을 모두 덮을 수 없다.`
      : `오른쪽 끝에서 $${best}$칸 안에 있으려면 깃발은 $${d}-${best}=${low}$칸인 곳보다 왼쪽에 있을 수 없다. 왼쪽 끝에서도 $${best}$칸 안에 있으려면 $${a}+${best}=${high}$칸인 곳보다 오른쪽에 있을 수 없다. ` +
        (middle.length
          ? `두 조건을 만족하는 $10$의 배수는 ${list(middle)}뿐이다.`
          : `그런데 $${Math.floor(low / 10) * 10}<${low}$이고 $${high}<${Math.ceil(high / 10) * 10}$이다. 서로 이웃한 두 눈금 사이여서 깃발을 꽂을 눈금이 없다.`);
  const candidates = [
    ...(first.radius === best ? first.flags.map((pos) => [a, pos]) : []),
    ...[b, c].flatMap((gone) => middle.map((pos) => [gone, pos])),
    ...(last.radius === best ? last.flags.map((pos) => [d, pos]) : []),
  ];
  const answer = answerOf(
    best,
    candidates.map(([gone, flag]) => pair(gone, flag)),
  );
  const checks = [...new Set(candidates.map((row) => row[1]))].map((pos) => {
    const gone = candidates.filter(([, p]) => p === pos).map(([x]) => x);
    const erased =
      gone.length === 4
        ? "어느 표시를 지워도"
        : `$${decimal(gone[0])}$을 지우면`;
    return `깃발을 $${decimal(pos)}$에 꽂으면 작은 수부터 차례로 네 표시까지의 거리는 ${places.map((n) => distance(n, pos) + "칸").join(", ")}이다. ${erased} 남은 세 거리 중 가장 긴 것은 $${best}$칸이다.`;
  });

  return {
    parameters: { points },
    branch: middle.length
      ? "all-removals"
      : low <= high
        ? "no-tick"
        : "outer-span",
    content: `수직선에 다음 네 수를 표시하였다.\n\n${shown}\n\n표시 하나를 지우고 $0$부터 $0.01$ 간격으로 매긴 눈금 하나에 깃발을 꽂는다. 깃발에서 남은 세 표시 중 가장 먼 표시까지의 거리를 되도록 짧게 하려고 한다.\n\n이때의 거리와 가능한 모든 짝을 소수로 쓰고 그 이유를 설명하시오. 짝은 지운 수, 깃발을 꽂은 눈금의 수 순서로 쓰시오.`,
    answer,
    steps: [
      `네 표시의 위치를 비교하기 위해 분수의 분모와 분자에 같은 수를 곱하여 소수로 바꾸면 ${converted.map((r) => r.proof).join(", ")}이다. 따라서 $${places.map(decimal).join("<")}$이다.`,
      `거리가 $0.001$인 구간을 한 칸이라 하면 $0$에서 네 표시까지는 차례로 ${list(places)}칸이다. 깃발을 꽂을 눈금의 간격은 $0.01=0.010$이므로 $10$칸마다 하나씩 있다.`,
      "표시 하나를 지우고 나면 가운데 표시는 양 끝 사이에 있다. 깃발이 어디에 있든 가운데 표시까지의 거리는 양 끝까지의 거리 중 더 긴 것보다 길 수 없다. 따라서 남은 양 끝까지의 거리만 비교하면 된다.",
      "두 끝의 한가운데에서 왼쪽으로 갈수록 오른쪽 끝이 더 멀어지고, 오른쪽으로 갈수록 왼쪽 끝이 더 멀어진다. 한가운데에 눈금이 없다면 그 양옆에 있는 눈금만 비교하면 된다.",
      ...first.lines,
      ...last.lines,
      `처음의 왼쪽 끝을 지울 때는 $${first.radius}$칸, 오른쪽 끝을 지울 때는 $${last.radius}$칸까지 줄일 수 있다. 두 경우를 통틀어 가장 짧은 거리는 $${best}$칸이다.`,
      `안쪽의 두 수 $${decimal(b)}$, $${decimal(c)}$ 중 하나를 지우면 처음 양 끝이 그대로 남는다. 만일 깃발에서 두 끝까지의 거리가 모두 $${best}$칸보다 짧다면 두 끝 사이에 있는 표시까지도 모두 그보다 가깝다. 그러면 안쪽 표시 대신 한쪽 끝을 지워도 $${best}$칸보다 짧아져 앞에서 구한 결과와 맞지 않는다. 따라서 같은 거리가 가능한지만 확인하면 된다.`,
      inside,
      ...checks,
      `한 칸이 $0.001$이므로 $${best}$칸의 거리는 $${fraction(best, 1000)}=${decimal(best)}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 분수를 소수로 바꾸어 네 수의 위치를 ${list(places)}칸으로 비교하고, 가운데 표시를 따로 따질 필요가 없는 까닭을 보인다.`,
        `같은 단위로 바꾸어 첫 위치 $${a}$칸과 마지막 위치 $${d}$칸을 찾았다.`,
        "네 수를 모두 분모가 $1000$인 분수로 고친 뒤 분자 순서대로 수직선에 놓아 양 끝을 정한다.",
        "분수의 분자만 보고 차례를 정하거나 가운데 표시가 양 끝보다 멀 수 있다고 본다.",
      ),
      mark(
        `양 끝을 하나씩 지웠을 때 각각 ${list(first.flags)}칸과 ${list(last.flags)}칸인 곳을 찾고 다른 눈금이 더 나을 수 없는 이유를 보인다.`,
        `한쪽 끝을 지운 경우에 양 끝의 가운데를 구하고 실제로 꽂을 수 있는 눈금과 비교했다.`,
        `$${a}$칸과 $${d}$칸 사이에 있는 $10$칸 간격의 눈금별로 양 끝까지의 거리를 표로 비교하고 바깥에서는 더 멀어짐을 설명한다.`,
        "가운데에 깃발을 꽂을 수 없는 경우에도 가운데까지의 거리로 답을 정한다.",
      ),
      mark(
        `안쪽 수를 지워도 $${best}$칸보다 짧아질 수 없음을 밝히고, ${middle.length ? "같은 거리가 되는 눈금도 찾아" : "같은 거리도 불가능함을 보여"} 가능한 짝 $${candidates.length}$개를 확인한다.`,
        `지운 수 한 가지와 눈금 하나를 골라 실제로 가장 먼 거리가 $${best}$칸임을 보였다.`,
        `각 눈금에서 네 표시까지의 거리를 짧은 것부터 늘어놓아 세 번째 거리를 비교하고, 그 거리보다 먼 표시가 있는지에 따라 지울 수 있는 표시를 가린다.`,
        middle.length
          ? "안쪽 표시를 지우면 두 끝이 남으니 언제나 불리하다고 단정한다."
          : "양 끝 사이의 길이만 비교하여 가능한 눈금과 지울 수 있는 표시를 빠뜨린다.",
      ),
    ],
  };
}

export const flags = fifth({
  id: "reasoning-g5-reach-flags",
  section,
  title: "수직선 위의 깃발",
  insight:
    "분수와 소수로 표시된 위치를 비교한 뒤, 지울 수에 따라 가장 먼 끝을 찾는다. 가운데가 눈금인지 확인하고 안쪽 표시를 지워도 같은 결과가 나오는 경우를 가린다.",
  cases: sets.map(make),
  solve(content, figure) {
    const [line] = read(
      content,
      /^수직선에 다음 네 수를 표시하였다\.\n\n((?:\$(?:\\frac\{[1-9]\d?\}\{[1-9]\d?\}|0\.\d{1,3})\$, ){3}\$(?:\\frac\{[1-9]\d?\}\{[1-9]\d?\}|0\.\d{1,3})\$)\n\n표시 하나를 지우고 \$0\$부터 \$0\.01\$ 간격으로 매긴 눈금 하나에 깃발을 꽂는다\. 깃발에서 남은 세 표시 중 가장 먼 표시까지의 거리를 되도록 짧게 하려고 한다\.\n\n이때의 거리와 가능한 모든 짝을 소수로 쓰고 그 이유를 설명하시오\. 짝은 지운 수, 깃발을 꽂은 눈금의 수 순서로 쓰시오\.$/,
      figure,
    );
    let fractions = 0;
    const ticks = line
      .split(", ")
      .map((item) => {
        if (item.startsWith("$0.")) return thousandths(item.slice(1, -1));
        fractions++;
        const [n, d] = item.match(/\d+/g)!.map(Number);
        if (1000 % d || n >= d) throw Error("표시할 분수를 확인합니다.");
        return (1000 * n) / d;
      })
      .sort(bySize);
    if (fractions !== 2 || new Set(ticks).size !== 4 || !ticks[0])
      throw Error("서로 다른 네 표시를 확인합니다.");
    let best = Infinity;
    const found: string[] = [];
    // Beyond one, moving left to one makes every distance smaller.
    for (const gone of ticks)
      for (let pos = 0; pos <= 1000; pos += 10) {
        const far = Math.max(
          ...ticks.filter((x) => x !== gone).map((x) => Math.abs(x - pos)),
        );
        if (far < best) {
          best = far;
          found.length = 0;
        }
        if (far === best) found.push(pair(gone, pos));
      }
    return answerOf(best, requireList(found));
  },
});
