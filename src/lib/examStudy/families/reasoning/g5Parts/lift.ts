import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  measure,
  measurePattern,
  readMixed,
  reduce,
  type Mixed,
} from "./common";

const deliveries: Mixed[][] = [
  [
    [1, 1, 6],
    [1, 2, 3],
    [3, 1, 6],
    [3, 5, 6],
    [7, 1, 2],
  ],
  [
    [1, 1, 2],
    [1, 5, 6],
    [2, 1, 3],
    [3, 11, 12],
    [4, 11, 12],
  ],
  [
    [1, 3, 4],
    [3, 3, 8],
    [3, 1, 2],
    [3, 7, 8],
    [4, 3, 4],
  ],
  [
    [1, 1, 5],
    [1, 7, 10],
    [3, 1, 2],
    [3, 4, 5],
    [6, 4, 5],
  ],
  [
    [1, 1, 2],
    [1, 3, 4],
    [2, 1, 4],
    [3, 7, 8],
    [6, 3, 8],
  ],
  [
    [1, 11, 12],
    [2, 1, 6],
    [2, 7, 12],
    [2, 11, 12],
    [3, 3, 4],
  ],
  [
    [1, 1, 6],
    [2, 1, 2],
    [2, 5, 6],
    [3, 1, 6],
    [4, 1, 3],
  ],
  [
    [1, 1, 2],
    [2, 1, 6],
    [2, 1, 2],
    [3, 1, 3],
    [4, 5, 6],
  ],
  [
    [1, 3, 4],
    [2, 3, 4],
    [3, 1, 2],
    [3, 7, 8],
    [5, 5, 8],
  ],
  [
    [1, 3, 10],
    [1, 2, 5],
    [1, 9, 10],
    [3, 1, 2],
    [4, 4, 5],
  ],
  [
    [1, 1, 2],
    [2, 1, 4],
    [2, 11, 12],
    [3, 2, 3],
    [5, 1, 6],
  ],
  [
    [1, 5, 6],
    [2, 5, 6],
    [3, 5, 12],
    [3, 11, 12],
    [5, 3, 4],
  ],
];
const names = ["가", "나", "다", "라", "마"];
const order = (indices: number[]) => indices.map((i) => names[i]).join("·");
const show = (n: number, d: number) => `$${fmtFrac(n, d)}\\,\\mathrm{kg}$`;

function make(weights: Mixed[]): ReasoningCase {
  const base = weights.map((q) => q[2]).reduce(lcm);
  const fractional = weights.map(([, n, d]) => n * (base / d));
  const units = weights.map(([w], i) => w * base + fractional[i]);
  if (units.some((x, i) => i > 0 && x <= units[i - 1]))
    throw Error("짐의 순서를 확인하세요.");
  const kg = (x: number) => show(x, base);
  // Keep the running subtotal visible even in the four-item exclusion.
  const line = (ns: number[], top = false) => {
    const sums: string[] = [];
    const items = [...ns];
    while (items.length) {
      const expression = items.join("+");
      sums.push(top ? `\\frac{${expression}}{${base}}` : expression);
      if (items.length === 1) break;
      items.splice(0, 2, items[0] + items[1]);
    }
    return sums.join("=");
  };
  const sum = (indices: number[]) => {
    const ws = indices.map((i) => weights[i][0]);
    const ns = indices.map((i) => fractional[i]);
    const whole = ws.reduce((s, x) => s + x),
      top = ns.reduce((s, x) => s + x);
    const carry = Math.floor(top / base),
      rest = top % base;
    const value = whole * base + top;
    const regroup = carry
      ? `$${top}=${base}\\times${carry}+${rest}$이므로 $${carry}$을 올리고 $${whole}+${carry}=${whole + carry}$이 된다.`
      : `$${top}<${base}$이므로 받아올림은 없다.`;
    const leftover =
      rest === 0
        ? "남는 분수 부분은 없다."
        : `남는 분수 부분은 $${reduce(rest, base)}$이다.`;
    return {
      value,
      carry,
      top,
      work: `${order(indices)}의 자연수 부분의 합은 $${line(ws)}$, 분수 부분의 합은 $${line(ns, true)}$이다. ${regroup} ${leftover} 따라서 무게는 ${kg(value)}이다.`,
    };
  };
  const partners = [0, 1, 2, 3];
  const options = partners.map((p) => {
    const other = partners.filter((k) => k !== p);
    const pair = sum([p, 4]),
      triple = sum(other);
    const needed = Math.max(pair.value, triple.value);
    return {
      p,
      other,
      pair,
      triple,
      needed,
      comparison:
        pair.value === triple.value
          ? `두 번 모두 ${kg(needed)}이므로 이 무게까지 실을 수 있으면 된다.`
          : `$${fmtFrac(Math.min(pair.value, triple.value), base)}<${fmtFrac(needed, base)}$이므로 무거운 쪽인 ${kg(needed)}까지 실을 수 있어야 한다.`,
    };
  });
  const bound = options[1].needed;
  const example = options[1].triple;
  const alone = sum([0, 1, 2, 3]),
    crowded = sum([0, 1, 4]);
  if (Math.min(alone.value, crowded.value) <= bound)
    throw Error("다섯 짐을 나눌 때의 경계 오류");
  const best = Math.min(...options.map((o) => o.needed));
  const chosen = options.filter((o) => o.needed === best);
  const answer = `${kg(best)}, ${chosen.map((o) => `${order([o.p, 4])} 한 번과 ${order(o.other)} 한 번`).join(" 또는 ")}`;
  const displayed = weights.map((q) => measure(q, "kg")).join(", ");
  const check = chosen.map(
    (o) =>
      `${order([o.p, 4])}의 ${kg(o.pair.value)}과 ${order(o.other)}의 ${kg(o.triple.value)}은 모두 ${kg(best)}을 넘지 않고 다섯 짐을 한 번씩만 옮긴다.`,
  );
  const comparison =
    chosen.length === 1
      ? `두 번의 무게가 꼭 같아지는 경우가 있다. 여기서 한 번이라도 더 가볍게 나누면 다른 한 번은 그만큼 더 무거워진다.`
      : `가장 작은 수가 두 번 나온다. 두 짐을 싣는 쪽과 세 짐을 싣는 쪽 가운데 어느 쪽이 더 무거운지가 서로 뒤바뀐다.`;
  if (chosen.length === 1 && chosen[0].pair.value !== chosen[0].triple.value)
    throw Error("두 번의 무게를 확인하세요.");
  return {
    parameters: { weights },
    branch: chosen.length === 1 ? "exact-balance" : "two-best-loads",
    content: `가, 나, 다, 라, 마 다섯 짐의 무게는 차례로 ${displayed}이다. 짐을 쪼개지 않고 승강기 한 대로 두 번에 모두 옮긴다.\n\n한 번에 실을 수 있는 무게가 최소 몇 $\\mathrm{kg}$인 승강기가 필요한지 구하시오. 그때 짐을 나누는 방법을 모두 쓰고, 그보다 작은 무게로는 안 되는 이유를 설명하시오. 옮기는 순서는 구별하지 않는다.`,
    answer,
    steps: [
      "한 번에 실을 수 있는 무게는 두 번 중 더 무거운 짐의 무게만큼은 되어야 한다. 먼저 실제로 나누어 본 한 가지 방법과 비교하면 그보다 더 무거운 짐을 실어야 하는 경우를 뺄 수 있다.",
      `무게를 $\\mathrm{kg}$ 단위로 나타내고 분수 부분의 분모를 $${base}$로 맞춘다. 가부터 차례로 ${weights.map(([, n, d]) => `$${expand([n, d], base)}$`).join(", ")}이다. 자연수 부분까지 비교하면 가가 가장 가볍고 나, 다, 라, 마 순으로 점점 무거워진다.`,
      `나와 마를 함께 싣는 경우부터 살핀다. ${options[1].pair.work}`,
      `${options[1].triple.work} ${options[1].comparison}`,
      `마만 실으면 다른 네 짐을 함께 실어야 한다. ${alone.work} 이는 ${kg(bound)}보다 무겁다.`,
      `마와 함께 두 짐 이상을 실을 때는 가장 가벼운 가와 나를 골라도 다음과 같다. ${crowded.work} 이 역시 ${kg(bound)}보다 무겁다. 따라서 마와 꼭 한 짐만 함께 실어야 한다.`,
      ...options
        .filter((o) => o.p !== 1)
        .flatMap((o) => [o.pair.work, `${o.triple.work} ${o.comparison}`]),
      `마와 함께 싣는 짐이 가, 나, 다, 라일 때 필요한 무게는 차례로 ${options.map((o) => kg(o.needed)).join(", ")}이다. ${comparison}`,
      ...check,
      `네 경우와 처음에 제외한 경우까지 비교했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모 $${base}$로 통분한 뒤 나·마와 가·다·라의 두 무게를 받아올림까지 확인해 실제 가능한 한도 ${kg(bound)}를 구한다.`,
        `나·마의 합 ${kg(options[1].pair.value)}을 구하지만 다른 짐의 합을 확인하지 않는다.`,
        `각 짐을 ${kg(1)}짜리로 세어 나·마가 $${options[1].pair.value}$개, 나머지가 $${options[1].triple.value}$개에 해당함을 확인한다.`,
        `가·다·라의 분수 부분을 더한 $${fraction(example.top, base)}$에서 $${example.carry}$을 올리지 않아 세 짐의 합을 ${kg(example.value)}보다 작게 본다.`,
      ),
      mark(
        `마만 싣는 경우의 ${kg(alone.value)}과 마와 둘 이상을 싣는 경우의 가장 작은 무게 ${kg(crowded.value)}를 비교해 함께 실을 짐 수를 정한다.`,
        `마와 가·나를 함께 실으면 ${kg(crowded.value)}이 되어 무겁다는 것만 보인다.`,
        `마를 첫 번째에 둔 뒤 나머지 네 짐의 모든 묶음을 만들어 양쪽 합 중 하나가 ${kg(bound)}을 넘는 경우를 뺀다.`,
        `마만 싣는 경우 다른 네 짐의 합 ${kg(alone.value)}을 따지지 않는다.`,
      ),
      mark(
        `마와 짝지을 네 경우의 무거운 쪽을 비교하고 ${kg(best)}으로 되는 방법을 ${chosen.length === 1 ? "하나로 좁힌다." : "두 가지 모두 확인한다."}`,
        `마와 ${names[chosen[0].p]}를 함께 싣는 경우 ${kg(best)}까지 실으면 되는 것을 보인다.`,
        `각 묶음의 합을 확인하고 ${kg(best)}보다 적게 실을 때 모든 방법에서 한쪽이 한도를 넘게 됨을 보인다.`,
        `${chosen.length === 1 ? `나누는 순서만 바꿔 ${order(chosen[0].other)}부터 싣는 것도 다른 방법이라고 한다.` : `마와 ${names[chosen[1].p]}를 함께 싣는 경우에도 ${kg(best)}이면 충분함을 놓친다.`}`,
      ),
    ],
  };
}

const weight = measurePattern("kg");
export const lift = fifth({
  id: "reasoning-g5-parts-lift",
  section: "1-5-2 대분수의 덧셈",
  title: "승강기로 옮길 다섯 짐",
  insight:
    "두 번에 나눌 때 한 번의 한도가 두 합 모두에 적용된다. 실제 가능한 한도로 묶음의 크기를 제한하고 대분수의 받아올림까지 반영해 가장 작은 한도를 이루는 방법을 가린다.",
  cases: deliveries.map(make),
  solve(text, figure) {
    const values = read(
      text,
      new RegExp(
        String.raw`^가, 나, 다, 라, 마 다섯 짐의 무게는 차례로 ${Array(5).fill(weight).join(", ")}이다\. 짐을 쪼개지 않고 승강기 한 대로 두 번에 모두 옮긴다\.\n\n한 번에 실을 수 있는 무게가 최소 몇 \$\\mathrm\{kg\}\$인 승강기가 필요한지 구하시오\. 그때 짐을 나누는 방법을 모두 쓰고, 그보다 작은 무게로는 안 되는 이유를 설명하시오\. 옮기는 순서는 구별하지 않는다\.$`,
      ),
      figure,
    ).map(Number);
    const weights = [0, 3, 6, 9, 12].map((i) => readMixed(values, i));
    const scale = weights.reduce((s, p) => s * p[2], 1);
    const mass = weights.map(([w, n, d]) => (w * d + n) * (scale / d));
    const solutions: string[] = [];
    let minimum = Infinity;
    // Keep the last piece in the first ride. Every unordered division appears once.
    for (let bits = 0; bits < 15; bits++) {
      const groups: string[][] = [[], []];
      const sums = [0, 0];
      for (let i = 0; i < 5; i++) {
        const side = i === 4 || bits & (1 << i) ? 0 : 1;
        groups[side].push(names[i]);
        sums[side] += mass[i];
      }
      const heaviest = Math.max(...sums);
      if (heaviest < minimum) {
        solutions.length = 0;
        minimum = heaviest;
      }
      if (heaviest === minimum)
        solutions.push(groups.map((g) => g.join("·") + " 한 번").join("과 "));
    }
    return `${show(minimum, scale)}, ${solutions.join(" 또는 ")}`;
  },
});
