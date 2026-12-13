import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  tuple,
} from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  improper,
  measure,
  measurePattern,
  mixed,
  mixedPattern,
  partPattern,
  product,
  proper,
  readMixed,
  regroup,
  triple,
  type Mixed,
  type Part,
} from "./common";

type PaintPlan = [
  cans: number,
  white: Mixed,
  studioA: Mixed,
  studioB: Mixed,
  share: Part,
];
const plans: PaintPlan[] = [
  [3, [1, 1, 2], [2, 3, 4], [2, 1, 2], [2, 5]],
  [5, [2, 1, 3], [1, 1, 2], [1, 1, 3], [2, 3]],
  [4, [1, 2, 3], [2, 1, 2], [3, 1, 4], [3, 5]],
  [3, [1, 1, 4], [1, 4, 5], [2, 1, 2], [1, 2]],
  [5, [1, 1, 3], [2, 1, 2], [2, 2, 5], [1, 3]],
  [4, [2, 1, 2], [3, 1, 2], [1, 2, 5], [1, 4]],
  [3, [1, 3, 5], [2, 3, 4], [3, 1, 2], [3, 4]],
  [3, [2, 4, 5], [1, 1, 2], [1, 3, 4], [1, 2]],
  [4, [1, 4, 5], [2, 1, 2], [2, 1, 4], [1, 3]],
  [5, [2, 1, 4], [1, 1, 2], [1, 1, 4], [2, 3]],
  [3, [1, 1, 5], [1, 1, 2], [3, 3, 4], [1, 3]],
  [3, [2, 2, 3], [1, 2, 3], [3, 1, 4], [1, 2]],
];
const litres = (n: number, d: number) => `$${fmtFrac(n, d)}\\,\\mathrm{L}$`;

function make([
  cans,
  white,
  studioA,
  studioB,
  share,
]: PaintPlan): ReasoningCase {
  const [w, n, d] = white,
    [p, q] = share;
  const before: Part = [w * d + n, d];
  const scale = d * q * lcm(studioA[2], studioB[2]);
  const unit = `$${fraction(1, scale)}\\,\\mathrm{L}$`;
  function perCan(studio: Mixed, name: string) {
    const [x, b, e] = studio;
    const factor: Part = [x * e + b, e];
    const all: Part = [before[0] * factor[0], d * e];
    const some: Part = [all[0] * p, all[1] * q];
    const amount = ([r, s]: Part) => r * (scale / s);
    const match = (v: Part) =>
      v[1] === scale ? "" : `$${expand(v, scale)}$이므로 `;
    const full = amount(all),
      partial = amount(some);
    return {
      full,
      partial,
      proof: `${name}에서는 $${improper(studio)}$배로 늘어난다. 흰 물감 한 통으로 만든 양은 $${product(before, factor)}$리터이다. 일부만 받는다면 $${triple(before, factor, share)}$리터이다.`,
      change: `${name}에서 전부 받으면 ${match(all)}$${full}$칸, 일부만 받으면 ${match(some)}$${partial}$칸이다.`,
    };
  }
  const a = perCan(studioA, "가"),
    b = perCan(studioB, "나");
  const choices = range(0, cans).map((i) => {
    const j = cans - i;
    const sum = (x: number, y: number) =>
      `$${x}\\times${i}+${y}\\times${j}=${x * i}+${y * j}=${x * i + y * j}$칸`;
    const first = a.partial * i + b.full * j,
      second = a.full * i + b.partial * j;
    const lower = Math.min(first, second);
    const reason =
      first === second
        ? "두 양이 같으므로"
        : `$${lower}<${Math.max(first, second)}$이므로`;
    const plan = [i, j];
    return {
      plan,
      first,
      second,
      lower,
      proof: `${tuple(plan)}일 때 가에서만 일부 받으면 ${sum(a.partial, b.full)}, 나에서만 일부 받으면 ${sum(a.full, b.partial)}이다. ${reason} 적어도 $${lower}$칸을 받는다.`,
    };
  });
  const guaranteed = choices.map((c) => c.lower);
  const best = Math.max(...guaranteed);
  const winners = choices.filter((c) => c.lower === best);
  const pack = pairs(winners.map((r) => r.plan));
  const example = winners[0];
  const answer = `${litres(best, scale)}, ${pack}`;
  const confirmation = winners.map(
    (r) =>
      `${tuple(r.plan)}만큼 보내면 두 경우에 각각 $${r.first}$칸과 $${r.second}$칸을 받아 모두 $${best}$칸 이상이다. ${r.first <= r.second ? "가" : "나"}에서 일부만 받는 경우 실제로 $${best}$칸이므로 이보다 더 많이 받을 수 있다고 확신할 수는 없다.`,
  );
  return {
    parameters: { cans, white, studioA, studioB, share },
    branch: winners.length > 1 ? "several-best-splits" : "unique-best-split",
    content: `한 통에 ${measure(white, "L")}씩 든 흰 물감 $${cans}$통을 통째로 가, 나 두 작업실에 보낸다. 모두 한 곳에 보내도 된다. 다른 색 물감을 섞으면 가에서는 받은 양의 $${mixed(studioA)}$배, 나에서는 받은 양의 $${mixed(studioB)}$배가 된다. 보낸 뒤 정해지는 한 곳에서는 만든 양의 $${fraction(p, q)}$만 받고 다른 곳에서는 전부 받는다.\n\n어느 쪽이 정해져도 꼭 받을 수 있는 가장 큰 양을 구하시오. 이를 보장하는 통 수를 (가, 나) 순서로 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "먼저 통 수를 정한 뒤에야 어느 작업실에서 일부만 받을지 알 수 있다. 한 가지 방법으로 보냈을 때 받을 수 있는 두 양 중 작은 양만큼은 어느 경우에도 꼭 받는다. 이 작은 양이 가장 큰 방법을 찾아야 한다.",
      `각 작업실에서 받은 양을 몇 배로 늘리므로 먼저 한 통을 보냈을 때의 양을 구한다. 흰 물감 한 통의 양을 리터 단위로 나타내면 $${improper(white)}$이다.`,
      a.proof,
      b.proof,
      `위 식의 약분하기 전 분수들을 같은 분모로 나타내기 위해 ${unit}를 한 칸으로 정한다. ${a.change} ${b.change}`,
      `가 작업실에 $0$통부터 $${cans}$통까지 보낼 수 있다. 그때마다 나 작업실은 나머지를 모두 받으므로 가능한 짝은 $${cans}+1=${cans + 1}$가지뿐이다. 각 짝에서 한 통으로 받을 양에 통 수를 곱해 더한다.`,
      ...choices.map((row) => row.proof),
      `각각 꼭 받을 수 있는 칸 수는 차례로 ${list(guaranteed)}이다. 이 중 가장 큰 수는 $${best}$이고 이 수가 나오는 짝은 ${pack}이다.`,
      ...confirmation,
      `$${best}$칸은 리터 단위로 ${regroup(best, scale)}이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `흰 물감 한 통 ${measure(white, "L")}에 두 작업실의 배수를 각각 곱하고, 일부만 받을 때도 계산하여 $${a.full}$칸, $${a.partial}$칸과 $${b.full}$칸, $${b.partial}$칸을 구한다.`,
        `두 작업실에서 전부 받을 때 한 통으로 얻는 양 ${litres(a.full, scale)}, ${litres(b.full, scale)}를 구한다.`,
        `한 통의 양에 보낸 통 수를 곱해 각 작업실이 받은 양부터 구한다. 색을 섞은 뒤 한 곳의 전량과 다른 곳의 $${fraction(p, q)}$만큼을 합한다. 흰 물감은 처음에 모두 $${fraction(before[0], d)}\\times${cans}$리터이다.`,
        `일부만 주는 작업실에서 색을 섞기 전 흰 물감 ${measure(white, "L")}의 $${fraction(p, q)}$만 받는다고 본다.`,
      ),
      mark(
        `모든 $${cans + 1}$가지 짝에서 두 양 중 작은 양을 비교하고, ${litres(best, scale)}를 꼭 받는 짝은 ${pack}뿐임을 보인다.`,
        `${tuple(example.plan)}일 때 $${example.first}$칸과 $${example.second}$칸을 바르게 구하지만 다른 짝과 비교하지 않는다.`,
        `두 곳에서 전부 받을 때의 합에서 더 많이 만든 곳의 양 중 $${fraction(q - p, q)}$를 빼면 가장 적게 받는 양이다. 이를 모든 짝에서 구해 $${best}$칸을 확보하는 짝을 찾는다.`,
        `${tuple(example.plan)}일 때 더 많이 받는 $${Math.max(example.first, example.second)}$칸을 항상 받을 수 있다고 잘못 판단한다.`,
      ),
    ],
  };
}

export const paint = fifth({
  id: "reasoning-g5-parts-paint",
  section: "2-2-4 여러 가지 분수의 곱셈",
  title: "두 작업실의 색 물감",
  insight:
    "한 통에서 만들 수 있는 양과 그중 일부만 받을 때의 양을 분수의 곱으로 나타낸다. 통 수를 먼저 정해야 하므로 각 배분에서 더 적게 받는 양을 먼저 정하고 그중 가장 큰 양을 고른다.",
  cases: plans.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^한 통에 ${measurePattern("L")}씩 든 흰 물감 \$([1-9]\d?)\$통을 통째로 가, 나 두 작업실에 보낸다\. 모두 한 곳에 보내도 된다\. 다른 색 물감을 섞으면 가에서는 받은 양의 ${mixedPattern}배, 나에서는 받은 양의 ${mixedPattern}배가 된다\. 보낸 뒤 정해지는 한 곳에서는 만든 양의 ${partPattern}만 받고 다른 곳에서는 전부 받는다\.\n\n어느 쪽이 정해져도 꼭 받을 수 있는 가장 큰 양을 구하시오\. 이를 보장하는 통 수를 \(가, 나\) 순서로 모두 쓰고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const [w, n, d] = readMixed(data, 0),
      [x, r, e] = readMixed(data, 4),
      [y, s, f] = readMixed(data, 7),
      [u, v] = proper(data[10], data[11]);
    const supply = w * d + n;
    const scale = d * e * f * v;
    // Treat all paint as delivered, then deduct the bigger of the two
    // possible shortages. Recompute from whole batches, never a generated row.
    let guaranteed = 0;
    const ways: number[][] = [];
    for (let i = 0; i <= data[3]; i++) {
      const j = data[3] - i;
      const left = i * supply * (x * e + r) * f;
      const right = j * supply * (y * f + s) * e;
      const loss = Math.max(left, right) * (v - u);
      const actual = (left + right) * v - loss;
      if (actual > guaranteed) {
        ways.length = 0;
        guaranteed = actual;
      }
      if (actual === guaranteed) ways.push([i, j]);
    }
    return `${litres(guaranteed, scale)}, ${pairs(ways)}`;
  },
});
