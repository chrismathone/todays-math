import { fraction } from "../g5Bridge/common";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  countPart,
  improper,
  mixed,
  mixedPattern,
  partPattern,
  proper,
  readMixed,
  type Mixed,
  type Part,
} from "./common";

type Sale = [people: number, group: Part, units: Mixed];
const sales: Sale[] = [
  [16, [5, 8], [2, 1, 4]],
  [18, [2, 3], [3, 1, 9]],
  [28, [5, 7], [2, 1, 4]],
  [21, [1, 3], [2, 2, 7]],
  [22, [5, 11], [2, 1, 2]],
  [24, [3, 8], [2, 5, 12]],
  [36, [1, 2], [2, 1, 12]],
  [48, [1, 4], [1, 5, 6]],
  [33, [1, 3], [1, 10, 11]],
  [20, [3, 5], [3, 1, 10]],
  [40, [2, 5], [1, 3, 4]],
  [44, [1, 4], [1, 10, 11]],
];

function make([people, group, units]: Sale): ReasoningCase {
  const [w, n, d] = units;
  const large = (people / group[1]) * group[0],
    single = people - large;
  const top = w * d + n,
    total = (people / d) * top;
  const start = single + large * 2,
    extra = total - start;
  const limit = Math.floor(extra / 5);
  const candidates = range(0, limit).filter((k) => k % 2 === extra % 2);
  const cases = candidates.map((seven) => {
    const left = extra - seven * 5,
      four = left / 2,
      both = four + seven;
    const count = large - both;
    const calc = `$7$장씩 산 사람이 $${seven}$명이면 $${extra}-5\\times${seven}=${extra}-${seven * 5}=${left}$장이 남는다. $4$장씩 산 사람은 $${left}\\div2=${four}$명이다.`;
    if (both > large)
      return {
        proof: `${calc} 네 장이나 일곱 장을 산 사람 수만 $${four}+${seven}=${both}>${large}$이므로 불가능하다.`,
      };
    const peopleRow = [single, count, four, seven];
    const a = count * 2,
      b = four * 4,
      c = seven * 7;
    return {
      row: peopleRow,
      proof: `${calc} 네 장이나 일곱 장을 산 사람을 합하면 $${four}+${seven}=${both}$명이므로 $2$장씩 산 사람은 $${large}-${both}=${count}$명이다.`,
      check: `${tuple(peopleRow)}이면 $2$장 이상 산 사람이 $${count}+${four}+${seven}=${count + four}+${seven}=${large}$명이다. 입장권도 $${single}+2\\times${count}+4\\times${four}+7\\times${seven}=${single}+${a}+${b}+${c}=${single + a}+${b}+${c}=${single + a + b}+${c}=${total}$장으로 맞는다.`,
    };
  });
  const good = requireList(cases.flatMap((v) => (v.row ? [v.row] : [])));
  const answer = pairs(good);
  const filtered = good.length < cases.length;
  const parity = extra % 2 ? "홀수" : "짝수";
  const wrong = extra % 2 ? 0 : 1;
  return {
    parameters: { people, group, units },
    branch: filtered ? "too-many-buyers" : "all-parity-options",
    content: `수영장에서 $${people}$명이 입장권을 샀다. 한 사람이 산 장수는 $1$장, $2$장, $4$장, $7$장 중 하나이다. $2$장 이상 산 사람은 전체의 $${fraction(...group)}$이고 팔린 입장권의 장수는 전체 사람 수의 $${mixed(units)}$배이다.\n\n$1$장, $2$장, $4$장, $7$장씩 산 사람 수를 이 순서로 묶어 가능한 경우를 모두 쓰고 그 이유를 설명하시오. 해당하는 사람이 없는 자리에는 $0$으로 쓴다.`,
    answer,
    steps: [
      `한 장만 산 사람과 두 장 이상 산 사람으로 먼저 나누고 각자 살 수 있는 가장 적은 장수만 샀다고 생각한다. 실제로 더 팔린 장수를 알면 $4$장, $7$장씩 산 사람이 몇 명씩일 수 있는지 따질 수 있다.`,
      `$2$장 이상 산 사람은 $${countPart(people, group)}$명이다. 나머지 $${people}-${large}=${single}$명은 한 장씩 샀다.`,
      `입장권 장수가 사람 수의 몇 배인지 가분수로 고치면 $${improper(units)}$이다. 따라서 팔린 장수는 $${people}\\times${fraction(top, d)}=\\frac{${people}\\times${top}}{${d}}=\\frac{${people * top}}{${d}}=${people * top}\\div${d}=${total}$장이다.`,
      `한 장씩 산 사람 외에는 모두 두 장씩만 샀다면 $${single}+2\\times${large}=${single}+${2 * large}=${start}$장이다. 실제로는 $${total}-${start}=${extra}$장이 더 팔렸다.`,
      `두 장 대신 네 장을 사면 $4-2=2$장, 일곱 장을 사면 $7-2=5$장 더 산 셈이다. 일곱 장씩 산 사람이 $${limit}$명이면 $5\\times${limit}=${5 * limit}$장이 더 필요하다. $${limit + 1}$명이면 $5\\times${limit + 1}=${5 * (limit + 1)}>${extra}$이므로 그 이상은 불가능하다.`,
      `네 장씩 산 사람은 두 장씩 더 샀으므로 이들이 더 산 장수의 합은 짝수이다. $${extra}$장은 ${parity}이고 다섯 장을 더할 때마다 짝수와 홀수가 바뀌므로 일곱 장씩 산 사람 수도 ${parity}여야 한다. $0$명부터 $${limit}$명까지 이 조건에 맞는 수는 ${list(candidates)}뿐이다.`,
      ...cases.map((q) => q.proof),
      `남은 경우에는 각각 정해진 수만큼 사람을 나누어 그 장수대로 팔 수 있다. 한 장씩 산 사람을 합치면 $${large}+${single}=${people}$명이다.`,
      ...cases.flatMap((q) => (q.check ? [q.check] : [])),
      `따라서 가능한 경우는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `진분수와 대분수를 각각 $${people}$명에 곱하여 $2$장 이상 산 사람 $${large}$명과 팔린 입장권 $${total}$장을 구한다.`,
        `한 장만 산 사람 $${single}$명과 $2$장 이상 산 사람 $${large}$명을 구한다.`,
        `사람 수를 $${group[1]}$묶음으로 나누어 $${group[0]}$묶음을 세고 입장권은 $${people}\\times${w}=${people * w}$장과 $${countPart(people, [n, d])}$장을 더해 구한다.`,
        `전체 $${people}$명 대신 $2$장 이상 산 $${large}$명에 $${mixed(units)}$을 곱하여 총 장수를 구한다.`,
      ),
      mark(
        `더 팔린 $${extra}$장을 두 장씩 또는 다섯 장씩 나눈다. 일곱 장씩 산 사람이 ${list(candidates)}명인 경우를 살펴 인원과 장수가 모두 맞는 답이 ${answer}임을 밝힌다.`,
        `더 팔린 $${extra}$장으로 일곱 장씩 산 사람이 $${limit}$명 이하임을 보이지만 인원 구성을 끝내지 못한다.`,
        `네 장씩 산 사람을 $0$명부터 $${large}$명까지 정한다. 나머지 수 중 두 장씩 사는 사람과 일곱 장씩 사는 사람을 나누어 합이 $${total}$장인 경우를 모두 찾는다.`,
        filtered
          ? `일곱 장씩 산 사람이 $${candidates[0]}$명인 경우에 장수만 맞춰 $${large}$명보다 많은 인원을 쓴다.`
          : `일곱 장씩 산 사람이 $${wrong}$명일 때 남은 $${extra - 5 * wrong}$장을 두 장씩 나눌 수 있다고 본다.`,
      ),
    ],
  };
}

export const passes = fifth({
  id: "reasoning-g5-parts-passes",
  section: "2-2-2 (자연수)×(분수)의 계산",
  title: "수영장 입장권 판매 기록",
  insight:
    "전체 사람 수에 두 분수를 각각 곱해 인원과 장수를 구한다. 최소 장수를 빼면 두 장씩 또는 다섯 장씩 늘어나므로 홀짝을 따져 후보를 고르고 실제 인원으로 만들 수 있는지 확인한다.",
  cases: sales.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^수영장에서 \$([1-9]\d?)\$명이 입장권을 샀다\. 한 사람이 산 장수는 \$1\$장, \$2\$장, \$4\$장, \$7\$장 중 하나이다\. \$2\$장 이상 산 사람은 전체의 ${partPattern}이고 팔린 입장권의 장수는 전체 사람 수의 ${mixedPattern}배이다\.\n\n\$1\$장, \$2\$장, \$4\$장, \$7\$장씩 산 사람 수를 이 순서로 묶어 가능한 경우를 모두 쓰고 그 이유를 설명하시오\. 해당하는 사람이 없는 자리에는 \$0\$으로 쓴다\.$`,
      ),
      figure,
    ).map(Number);
    const all = data[0],
      [x, y] = proper(data[1], data[2]),
      [w, z, d] = readMixed(data, 3);
    const results: number[][] = [];
    // Count sold passes at face value. No residual-ticket model or parity shortcut.
    for (let ones = 0; ones <= all; ones++) {
      if ((all - ones) * y !== all * x) continue;
      for (let sevens = 0; sevens <= all - ones; sevens++) {
        for (let fours = 0; fours <= all - ones - sevens; fours++) {
          const twos = all - ones - sevens - fours;
          const sold = ones + 2 * twos + 4 * fours + 7 * sevens;
          if (sold * d === all * (w * d + z))
            results.push([ones, twos, fours, sevens]);
        }
      }
    }
    return pairs(requireList(results));
  },
});
