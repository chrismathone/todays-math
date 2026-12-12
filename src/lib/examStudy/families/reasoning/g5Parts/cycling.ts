import { lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, list, mark, range, read, requireList } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  measure,
  measurePattern,
  readMixed,
  type Mixed,
} from "./common";

type Trip = [
  one: Mixed,
  two: Mixed,
  endOne: number,
  endTwo: number,
  denominator: number,
];
const trips: Trip[] = [
  [[1, 3, 8], [3, 3, 4], 4, 7, 5],
  [[3, 1, 5], [2, 3, 4], 8, 8, 6],
  [[2, 1, 3], [4, 5, 6], 6, 9, 7],
  [[5, 1, 3], [1, 3, 4], 11, 8, 8],
  [[2, 1, 3], [3, 5, 6], 9, 11, 9],
  [[4, 1, 8], [2, 1, 2], 12, 11, 10],
  [[3, 1, 2], [1, 5, 8], 6, 4, 5],
  [[1, 3, 8], [4, 3, 4], 6, 9, 6],
  [[4, 1, 4], [3, 5, 8], 8, 7, 7],
  [[2, 1, 4], [5, 5, 6], 8, 11, 8],
  [[3, 1, 6], [6, 2, 3], 10, 13, 9],
  [[5, 1, 3], [4, 5, 6], 13, 12, 10],
];
const km = (q: Mixed) => measure(q, "km");

function make([one, two, endOne, endTwo, denominator]: Trip): ReasoningCase {
  const [a, n, d] = one,
    [b, m, e] = two;
  const base = lcm(lcm(d, e), denominator);
  const p = n * (base / d),
    q = m * (base / e),
    step = base / denominator;
  const u = endOne - a,
    v = endTwo - b;
  const split = u !== v;
  const low = Math.ceil((base - q) / step),
    high = Math.ceil((base - p) / step);
  if (!(
    p < q &&
    1 < low &&
    low < high &&
    high < denominator &&
    u >= 2 &&
    (v === u || v === u + 1)
  ))
    throw Error("두 기록의 받아올림 범위를 확인하세요.");
  const threshold = (name: string, num: number, start: number) => {
    const prev = (start - 1) * step,
      at = start * step;
    return `${name}의 분수 부분이 $1$이 되려면 통분한 분자가 $${base}-${num}=${base - num}$만큼 더 필요하다. 원래 분자가 $${start - 1}$이면 $${start - 1}\\times${step}=${prev}$이고 $${num}+${prev}=${num + prev}<${base}$이다. $${start}$이면 $${start}\\times${step}=${at}$이고 $${num}+${at}=${num + at}${num + at === base ? "=" : ">"}${base}$이다. 따라서 $${start}$부터 받아올림이 있다.`;
  };
  const groups = split
    ? ([[u, range(low, high - 1)]] as const)
    : ([
        [u - 1, range(high, denominator - 1)],
        [u, range(1, low - 1)],
      ] as const);
  const answer = groups
    .flatMap(([w, values]) => values.map((i) => km([w, i, denominator])))
    .join(", ");
  const checks = groups.map(([w, values]) => {
    const first = w + a,
      second = w + b;
    const verify = values.map((i) => {
      const x = i * step;
      return `분자 $${i}$이면 $${i}\\times${step}=${x}$이므로 각자 분수 부분을 더하면 차례로 $${fraction(p, base)}+${fraction(x, base)}=\\frac{${p}+${x}}{${base}}=${fraction(p + x, base)}$, $${fraction(q, base)}+${fraction(x, base)}=\\frac{${q}+${x}}{${base}}=${fraction(q + x, base)}$이다.`;
    });
    const totals = `자연수 부분끼리 더하면 $${a}+${w}=${first}$, $${b}+${w}=${second}$이다. ${split ? `봄이의 합만 $1$이 올라가 $${first}$, $${second}+1=${endTwo}$이 된다.` : first === endOne ? `둘 다 올라가는 수가 없어 $${endOne}$, $${endTwo}$가 그대로 남는다.` : `둘 다 $1$이 올라가 $${first}+1=${endOne}$, $${second}+1=${endTwo}$가 된다.`}`;
    return [
      `함께 달린 거리의 자연수 부분이 $${w}$일 때 가능한 분자는 ${list(values)}이다.`,
      ...verify,
      totals,
    ];
  });
  return {
    parameters: { one, two, endOne, endTwo, denominator },
    branch: split ? "one-carry" : "both-or-neither",
    content: `한결이와 봄이는 자전거로 각각 ${km(one)}, ${km(two)}를 달린 뒤 만나 같은 거리를 더 달렸다. 각자 달린 전체 거리를 $\\mathrm{km}$ 단위로 나타내니 자연수 부분이 한결이는 $${endOne}$, 봄이는 $${endTwo}$이다.\n\n함께 달린 거리는 $\\mathrm{km}$ 단위로 분모가 $${denominator}$인 대분수로 나타낼 수 있다. 분모를 그대로 두고 가능한 대분수를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "두 대분수의 자연수 부분끼리 더한 값에 분수 부분에서 올라온 수를 더하면 마지막 자연수 부분이 된다. 두 진분수의 합은 $2$보다 작으므로 올라오는 수는 $0$ 또는 $1$뿐이다.",
      `각 기록에서 먼저 달린 거리의 자연수 부분을 빼면 한결이는 $${endOne}-${a}=${u}$, 봄이는 $${endTwo}-${b}=${v}$이다. 이 값에는 함께 달린 거리의 자연수 부분과 각자 받아올린 수만 들어 있다.`,
      split
        ? `$${v}-${u}=1$이므로 한결이는 받아올림이 없고 봄이만 $1$을 받아올렸다. 함께 달린 거리의 자연수 부분은 $${u}$이다.`
        : `두 값이 $${u}$로 같으므로 받아올린 수도 같다. 함께 달린 거리의 자연수 부분은 둘 다 받아올렸으면 $${u}-1=${u - 1}$이고, 둘 다 받아올리지 않았으면 $${u}$이다.`,
      `분수 부분을 분모 $${base}$로 맞추면 $${expand([n, d], base)}$, $${expand([m, e], base)}$이다. 함께 달린 거리의 분자는 $1$부터 $${denominator}-1=${denominator - 1}$까지이고 $${denominator}\\times${step}=${base}$이므로 통분할 때 분자에도 $${step}$을 곱한다.`,
      threshold("한결이", p, high),
      threshold("봄이", q, low),
      split
        ? `따라서 봄이에게만 받아올림이 생기려면 분자가 $${low}$부터 $${high}-1=${high - 1}$까지여야 한다. 이보다 작으면 둘 다 받아올리지 않고 이보다 크면 둘 다 받아올린다.`
        : `두 사람이 모두 받아올리려면 분자가 $${high}$부터 $${denominator - 1}$까지, 둘 다 받아올리지 않으려면 $1$부터 $${low}-1=${low - 1}$까지여야 한다. 그 사이에서는 봄이만 받아올리므로 제외한다.`,
      ...checks.flat(),
      `두 기록을 모두 만족하는지 확인했으므로 함께 달린 거리로 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 기록에서 먼저 달린 거리의 자연수 부분을 각각 빼고 $${u}$와 $${v}$의 관계로 ${split ? "봄이만 받아올린 경우" : "둘 다 받아올린 경우와 둘 다 받아올리지 않은 경우"}를 가려낸다.`,
        `한결이의 기록에서 $${endOne}-${a}=${u}$를 구하고 받아올림이 있을 수 있음을 알아낸다.`,
        `한결이의 합을 만들 수 있는 자연수 부분 $${u - 1}$, $${u}$를 각각 정하고 봄이의 $${endTwo}$와 맞는지 확인한다.`,
        `${split ? `봄이의 기록에서 얻은 $${v}$를 그대로 자연수 부분으로 쓴다.` : `두 기록에서 모두 $${u}$가 나와 그 값만 남기고 두 번 모두 받아올린 경우를 빠뜨린다.`}`,
      ),
      mark(
        `분모를 $${base}$로 맞춰 한결이와 봄이가 각각 분자 $${high}$, $${low}$부터 받아올림이 생김을 보이고 주어진 분모로 답을 쓴다.`,
        `분모가 $${denominator}$일 때 봄이가 받아올리는 첫 분자 $${low}$만 찾는다.`,
        `각 자연수 부분에 분모 $${denominator}$인 진분수를 차례로 붙여 두 대분수의 합을 각각 구하고 자연수 부분을 비교한다.`,
        `분자는 그대로 두고 분모만 $${denominator}$에서 $${base}$로 바꾸어 받아올림을 판단한다.`,
      ),
    ],
  };
}
const distance = measurePattern("km");
export const cycling = fifth({
  id: "reasoning-g5-parts-cycling",
  section: "1-5-2 대분수의 덧셈",
  title: "함께 달린 자전거 길",
  difficulty: "심화중",
  insight:
    "두 합의 자연수 부분에 들어 있는 받아올림을 구별하고, 분모가 정해진 대분수에서 각 기록이 바뀌는 첫 분자를 찾아 두 조건을 동시에 적용한다.",
  cases: trips.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^한결이와 봄이는 자전거로 각각 ${distance}, ${distance}를 달린 뒤 만나 같은 거리를 더 달렸다\. 각자 달린 전체 거리를 \$\\mathrm\{km\}\$ 단위로 나타내니 자연수 부분이 한결이는 \$([1-9]\d?)\$, 봄이는 \$([1-9]\d?)\$이다\.\n\n함께 달린 거리는 \$\\mathrm\{km\}\$ 단위로 분모가 \$([1-9]\d?)\$인 대분수로 나타낼 수 있다\. 분모를 그대로 두고 가능한 대분수를 모두 구하고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const first = readMixed(data, 0),
      second = readMixed(data, 3);
    const [i, j, d] = data.slice(6);
    const found: string[] = [];
    for (let ticks = d + 1; ticks < d * (Math.min(i, j) + 1); ticks++) {
      if (ticks % d === 0) continue;
      function whole([w, n, b]: Mixed) {
        return Math.floor(((w * b + n) * d + ticks * b) / (b * d));
      }
      if (whole(first) === i && whole(second) === j)
        found.push(km([Math.floor(ticks / d), ticks % d, d]));
    }
    return requireList(found).join(", ");
  },
});
