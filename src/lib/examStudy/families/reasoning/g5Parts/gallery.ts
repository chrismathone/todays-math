import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  partPattern,
  product,
  proper,
  reduce,
  type Part,
} from "./common";

type Exhibition = [
  landscapes: Part,
  amongLandscapes: Part,
  watercolours: Part,
  threshold: Part,
];
const records: Exhibition[] = [
  [
    [1, 3],
    [3, 5],
    [7, 9],
    [4, 5],
  ],
  [
    [3, 4],
    [3, 7],
    [3, 8],
    [2, 7],
  ],
  [
    [5, 6],
    [2, 7],
    [1, 3],
    [3, 7],
  ],
  [
    [3, 7],
    [8, 9],
    [5, 7],
    [2, 3],
  ],
  [
    [1, 5],
    [4, 9],
    [4, 5],
    [8, 9],
  ],
  [
    [7, 9],
    [5, 8],
    [5, 9],
    [3, 8],
  ],
  [
    [4, 5],
    [2, 7],
    [2, 5],
    [4, 7],
  ],
  [
    [3, 8],
    [8, 9],
    [7, 12],
    [5, 9],
  ],
  [
    [2, 3],
    [3, 7],
    [5, 9],
    [5, 7],
  ],
  [
    [5, 8],
    [4, 7],
    [3, 8],
    [2, 7],
  ],
  [
    [1, 4],
    [3, 5],
    [3, 4],
    [4, 5],
  ],
  [
    [5, 9],
    [7, 8],
    [5, 8],
    [3, 8],
  ],
];
function make([
  landscapes,
  amongLandscapes,
  watercolours,
  threshold,
]: Exhibition): ReasoningCase {
  const [a, d] = landscapes,
    [b, e] = amongLandscapes,
    [c, g] = watercolours,
    [p, q] = threshold;
  const portraits: Part = [d - a, d],
    painted: Part = [a * b, d * e],
    minimum: Part = [(d - a) * p, d * q];
  const base = lcm(lcm(d * e, d * q), g);
  const f = (v: number) => fraction(v, base);
  const all = c * (base / g),
    landscape = a * b * (base / (d * e)),
    need = (d - a) * p * (base / (d * q));
  const have = all - landscape;
  const high = Math.max(have, need),
    low = Math.min(have, need),
    gap = high - low;
  const verdict = have >= need ? "연다" : "열지 않는다";
  const answer = `별실을 ${verdict}. 차이는 $${fmtFrac(gap, base)}$`;
  const compare = have === need ? "=" : have > need ? ">" : "<";
  const why =
    have === need
      ? "기준과 정확히 같아 ‘이상’에 해당한다"
      : have > need
        ? "기준보다 많다"
        : "기준에 미치지 못한다";
  const finish = gap ? reduce(gap, base) : `${f(0)}=0`;
  return {
    parameters: { landscapes, amongLandscapes, watercolours, threshold },
    branch: have >= need ? "open" : "shortfall",
    content: `전시 작품은 풍경화와 인물화뿐이다. 풍경화는 전체의 $${fraction(a, d)}$이고 풍경화 가운데 수채화가 차지하는 부분은 $${fraction(b, e)}$이다. 수채화는 모두 합쳐 전체 작품의 $${fraction(c, g)}$이다. 인물화 중 수채화가 인물화의 $${fraction(p, q)}$ 이상이면 별실을 열고, 아니면 열지 않는다.\n\n별실을 여는지 판단하시오. 인물화 중 수채화 수와 별실을 여는 기준 수의 차이가 전체 작품 수의 얼마인지도 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `수채화 전체를 나타내는 분수는 모든 작품을 기준으로 하지만 별실을 여는 분수는 인물화만을 기준으로 한다. 두 분수를 바로 비교할 수 없으므로 실제 인물 수채화와 기준에 해당하는 수를 모두 전체 작품의 일부분으로 나타낸다.`,
      `풍경화는 전체의 $${fraction(a, d)}$이고 이 중 $${fraction(b, e)}$가 수채화이다. 따라서 풍경화이면서 수채화인 작품은 전체의 $${product(landscapes, amongLandscapes)}$이다.`,
      `풍경화가 아닌 작품은 모두 인물화이므로 인물화는 전체의 $1-${fraction(a, d)}=${fraction(d, d)}-${fraction(a, d)}=\\frac{${d}-${a}}{${d}}=${fraction(...portraits)}$이다. 이 중 $${fraction(p, q)}$에 해당하는 기준 수는 전체의 $${product(portraits, threshold)}$이다.`,
      `전체 수채화는 전체 작품의 $${expand(watercolours, base)}$이고 풍경화 중 수채화는 전체 작품의 $${expand(painted, base)}$이다. 수채화에서 풍경화인 것을 빼면 인물 수채화만 남는다.`,
      `실제 인물 수채화는 전체의 $${f(all)}-${f(landscape)}=\\frac{${all}-${landscape}}{${base}}=${f(have)}$이다. 기준 수는 전체의 $${expand(minimum, base)}$이다.`,
      `$${f(have)}${compare}${f(need)}$이므로 ${why}. 차이는 전체의 $${f(high)}-${f(low)}=\\frac{${high}-${low}}{${base}}=${finish}$이다.`,
      `실제로 풍경화와 인물화에서 수채화인 부분을 합하면 $${f(landscape)}+${f(have)}=\\frac{${landscape}+${have}}{${base}}=${f(all)}=${fraction(c, g)}$로 주어진 수채화 전체와 맞는다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `풍경 수채화를 전체의 $${fraction(...painted)}$로 구하고 전체 수채화에서 빼서 인물 수채화가 전체의 $${f(have)}$임을 보인다.`,
        `풍경화 중 수채화가 전체의 $${fraction(...painted)}$임을 계산한다.`,
        `전체 그림이 $${base}$점인 예를 들면 풍경화 $${(a * base) / d}$점 중 $${landscape}$점이 수채화이다. 이 수를 수채화 $${all}$점에서 뺀다.`,
        `풍경화 중에서만 따진 $${fraction(b, e)}$을 전체 작품 중 수채화의 몫인 $${fraction(c, g)}$에서 바로 뺀다.`,
      ),
      mark(
        `인물화의 $${fraction(p, q)}$를 전체의 $${f(need)}$로 바꾸어 실제 수와 비교하고 차이를 $${fmtFrac(gap, base)}$로 구한다.`,
        `인물화가 전체의 $${fraction(...portraits)}$임을 구하고 기준 수를 계산하지만 비교하지 않는다.`,
        `전체가 $${base}$점일 때 인물화 중 수채화가 아닌 그림이 $${((d - a) * base) / d - have}$점이다. 별실을 열 수 있는 최대 허용 수 $${((d - a) * base) / d - need}$점과 비교하고 차이를 전체 중의 분수로 나타낸다.`,
        `인물화에만 적용하는 기준 $${fraction(p, q)}$를 전체 수채화의 몫 $${fraction(c, g)}$와 직접 비교하여 반대 결론을 낸다.`,
      ),
    ],
  };
}
const part = partPattern;
export const gallery = fifth({
  id: "reasoning-g5-parts-gallery",
  section: "2-2-3 진분수의 곱셈",
  title: "전시회 별실을 여는 날",
  difficulty: "심화중",
  insight:
    "풍경화 중 수채화와 인물화에 적용하는 기준을 각각 진분수의 곱으로 구한다. 전체에서 같은 부분끼리 비교해야 실제 수가 기준과 꼭 같은 경우도 바르게 가려낼 수 있다.",
  cases: records.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^전시 작품은 풍경화와 인물화뿐이다\. 풍경화는 전체의 ${part}이고 풍경화 가운데 수채화가 차지하는 부분은 ${part}이다\. 수채화는 모두 합쳐 전체 작품의 ${part}이다\. 인물화 중 수채화가 인물화의 ${part} 이상이면 별실을 열고, 아니면 열지 않는다\.\n\n별실을 여는지 판단하시오\. 인물화 중 수채화 수와 별실을 여는 기준 수의 차이가 전체 작품 수의 얼마인지도 구하고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const [[a, b], [c, d], [e, f], [g, h]] = [0, 2, 4, 6].map((i) =>
      proper(data[i], data[i + 1]),
    );
    // Count the pieces *not* painted in watercolour and check the allowed cap.
    const size = b * d * f * h;
    const land = (size / b) * a,
      portraits = size - land;
    const other = (size / f) * (f - e),
      landOther = (land / d) * (d - c);
    const portraitOther = other - landOther,
      cap = (portraits / h) * (h - g);
    if (portraitOther < 0 || portraitOther > portraits)
      throw Error("풍경화와 인물화의 수가 맞지 않습니다.");
    return `별실을 ${portraitOther > cap ? "열지 않는다" : "연다"}. 차이는 $${fmtFrac(Math.abs(portraitOther - cap), size)}$`;
  },
});
