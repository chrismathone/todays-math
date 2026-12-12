import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  applicationSection,
  mark,
  medium,
  read,
  signed,
} from "../m2Bridge/common";

// Continuous motion, two prescribed instants, bucket sizes, permitted
// levels (including the two endpoint flags) and which orders to report.
const operations = [
  ["급수", 2, 2, 7, 6, 14, 23, true, true, "모두"],
  ["급수", 3, 1, 6, 8, 12, 26, false, true, "모두"],
  ["급수", 4, 1, 5, 7, 18, 31, true, false, "모두"],
  ["급수", 3, 2, 7, 9, 17, 30, true, true, "하나"],
  ["급수", 2, 3, 10, 8, 11, 27, true, false, "하나"],
  ["급수", 4, 2, 8, 12, 19, 38, false, false, "하나"],
  ["배수", 3, 1, 7, 7, 14, 25, true, true, "모두"],
  ["배수", 5, 1, 4, 10, 21, 36, true, false, "모두"],
  ["배수", 2, 2, 8, 7, 16, 33, false, false, "모두"],
  ["배수", 2, 1, 7, 5, 10, 23, true, true, "하나"],
  ["배수", 4, 2, 6, 11, 22, 41, false, true, "하나"],
  ["배수", 3, 2, 9, 8, 16, 34, false, false, "하나"],
] as const;

const litres = (n: string | number) => unitNum(n, "L");
const requests = {
  모두: "두 순서 모두 가능한 $x$의 범위를 구하고 그 이유를 설명하시오",
  하나: "한 가지 순서만 가능한 $x$의 범위를 그때 먼저 쓸 통과 함께 구하고 그 이유를 설명하시오",
};
const timing =
  "시작부터 두 번째 작업 직후까지 두 작업의 직전과 직후를 모두 포함한다";
const sign = (closed: boolean) => (closed ? "\\le " : "<");
function interval(
  a: number,
  b: number,
  left: boolean,
  right: boolean,
  letter = "x",
) {
  if (a > b || (a === b && !(left && right)))
    throw Error("물의 양에 맞는 범위가 없습니다.");
  return a === b
    ? `$${letter}=${a}$`
    : `$${a}${sign(left)}${letter}${sign(right)}${b}$`;
}

function make([
  action,
  rate,
  first,
  last,
  small,
  big,
  limit,
  empty,
  full,
  request,
]: (typeof operations)[number]): ReasoningCase {
  const fill = action === "급수",
    both = request === "모두";
  const flow = fill ? rate : -rate,
    before = first * flow,
    next = (last - first) * flow;
  const actionText = fill ? "넣는다" : "뺀다";
  const bucketText = fill
    ? "수조에서 한 통 가득 물을 뜬다"
    : "가득 찬 한 통의 물을 수조에 붓는다";
  const rule = interval(0, limit, empty, full, "y");
  const calc = (n: number) => `x${signed(n)}`;
  function using(one: number, two: number) {
    const after = before + (fill ? -one : one);
    const end = after + next;
    const final = end + (fill ? -two : two);
    const points = [0, before, after, end, final];
    const low = Math.min(...points),
      high = Math.max(...points);
    const lo = -low,
      hi = limit - high;
    const range = interval(lo, hi, empty, full);
    return {
      one,
      lo,
      hi,
      range,
      low,
      high,
      work: `${litres(one)} 통부터 쓰면 첫 작업 직후에는 $${calc(before)}${signed(after - before)}=${calc(after)}$이다. 두 번째 작업 직전에는 $${calc(after)}${signed(next)}=${calc(end)}$이고 직후에는 $${calc(end)}${signed(final - end)}=${calc(final)}$이다.`,
      bound: `처음 양 $x$까지 포함해 비교하면 가장 적을 때는 $${calc(low)}$, 가장 많을 때는 $${calc(high)}$이다. 따라서 $0${sign(empty)}${calc(low)}$, $${calc(high)}${sign(full)}${limit}$이다. 앞 식의 양변에 $${lo}$를 더하면 $${lo}${sign(empty)}x$이다. 뒤 식의 양변에서 $${high}$를 빼면 $x${sign(full)}${limit}-${high}=${hi}$이다. 두 식을 합치면 ${range}이다.`,
    };
  }
  const a = using(small, big),
    b = using(big, small);
  const [left, right] = a.lo < b.lo ? [a, b] : [b, a];
  if (!(
    0 < left.lo &&
    left.lo < right.lo &&
    right.hi > left.hi &&
    right.hi < limit
  ))
    throw Error("두 통의 작업 범위를 확인하세요.");
  const overlap = interval(right.lo, left.hi, empty, full);
  const answer = both
    ? overlap
    : `${litres(left.one)} 통 먼저 ${interval(left.lo, right.lo, empty, !empty)}, ${litres(right.one)} 통 먼저 ${interval(left.hi, right.hi, !full, full)}`;
  const explain = both
    ? `두 순서에 모두 맞으려면 작은 쪽 한계는 $${left.lo}$와 $${right.lo}$ 중 큰 값인 $${right.lo}$이고, 큰 쪽 한계는 $${left.hi}$와 $${right.hi}$ 중 작은 값인 $${left.hi}$이다. 따라서 겹치는 범위는 ${overlap}이다.`
    : `$${left.lo}<${right.lo}<${left.hi}<${right.hi}$이므로 두 범위가 겹치는 ${overlap}에서는 두 통 중 어느 쪽부터 써도 된다. 이 부분을 빼야 한 순서만 남는다. 두 범위 중 하나에 들어가면서 $${right.lo}$보다 작을 때는 ${litres(left.one)} 통부터, $${left.hi}$보다 클 때는 ${litres(right.one)} 통부터 쓰는 순서만 가능하다.`;
  const edges = [...new Set([left.lo, right.lo, left.hi, right.hi])];
  function check(x: number) {
    const tests = [a, b].map((p) => {
      const min = x + p.low,
        max = x + p.high;
      const good =
        (empty ? min >= 0 : min > 0) && (full ? max <= limit : max < limit);
      return { good, pair: `$(${min},${max})$` };
    });
    const ok = tests.filter((v) => v.good).length;
    return `$x=${x}$이면 ${tests[0].pair}, ${tests[1].pair}이므로 ${ok === 0 ? "둘 다 불가능하다" : ok === 2 ? "둘 다 가능하다" : `${litres(tests[0].good ? small : big)} 통을 먼저 쓸 때만 가능하다`}`;
  }
  return {
    parameters: {
      action,
      rate,
      first,
      last,
      small,
      big,
      limit,
      empty,
      full,
      request,
    },
    branch: both ? "두 범위가 겹치는 부분" : "한쪽만 가능한 두 부분",
    content: `처음 물의 양이 ${litres("x")}인 수조에${fill ? "" : "서"} 매분 ${litres(rate)}씩 일정하게 물을 ${actionText}. 시작한 지 $${first}$분 후와 $${last}$분 후에 한 번씩 순간적으로 ${bucketText}. ${litres(small)} 통과 ${litres(big)} 통을 한 번씩 쓴다. ${timing}. 물이 모자라거나 넘치지 않아야 하며 매 순간 물의 양 ${litres("y")}는 ${rule} 범위에 있어야 한다. ${requests[request]}.`,
    answer,
    steps: [
      `처음부터 첫 작업 직전까지와 두 작업 사이에 물의 양은 일정하게 ${fill ? "늘어나" : "줄어들어"} 중간에 양 끝보다 더 많거나 적을 수 없다. 따라서 처음 양과 두 작업 직전 및 직후의 양만 조사하면 된다. 물의 양은 $\\mathrm{L}$ 단위로 계산한다.`,
      `첫 작업 전까지 $t$분 후의 양은 $x${signed(flow)}t$이므로 $t=${first}$일 때 $x${fill ? "+" : "-"}${rate}\\times ${first}=${calc(before)}$이다. 두 작업 사이에는 $${last}-${first}=${last - first}$분 동안 $${rate}\\times ${last - first}=${Math.abs(next)}$만큼 ${fill ? "늘어난다" : "줄어든다"}.`,
      a.work,
      a.bound,
      b.work,
      b.bound,
      explain,
      `각 순서에서 실제로 가장 적을 때의 양과 가장 많을 때의 양을 한 쌍으로 적어 경계를 확인한다. ${litres(small)} 통부터 쓴 경우와 ${litres(big)} 통부터 쓴 경우를 차례로 쓰면 다음과 같다. ${edges.slice(0, 2).map(check).join(". ")}.`,
      `${edges.slice(2).map(check).join(". ")}. 각 범위 안에서는 앞서 구한 가장 적은 양과 가장 많은 양이 모두 ${rule}에 맞으므로 도중에도 조건을 지킨다. 두 순서 외에는 없으므로 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `두 작업 사이의 변화 방향을 설명하고 $${first}$분과 $${last}$분의 작업 전후를 순서별로 구했다.`,
        `첫 작업 직전의 물의 양을 $${calc(before)}$로 나타냈다.`,
        `매분 일정하게 변한 양과 그때까지 쓴 통의 용량을 따로 합산하여 두 번째 작업 직후의 양이 어느 순서에서나 $${calc(before + next + (fill ? -1 : 1) * (small + big))}$임을 보였다.`,
        `$${last}$분을 첫 작업 뒤부터 센 시간으로 보고 두 작업 사이에 $${last * rate}$만큼 변한다고 보았다.`,
      ),
      mark(
        `각 순서에서 가장 적은 양과 가장 많은 양을 모두 제한하여 ${a.range}와 ${b.range}를 얻었다.`,
        `${litres(big)} 통부터 쓸 때의 가장 적은 양 $${calc(b.low)}$로 아래쪽 한계를 찾았다.`,
        `허용 범위 ${rule}에서 각 시각까지의 변화량을 빼고 같은 순서의 다섯 범위에 공통인 부분을 찾았다.`,
        `$x=${(left.lo + right.lo) / 2}$일 때 마지막 양만 보고 ${litres(right.one)} 통부터 써도 된다고 했다. 이 경우 도중에 계산한 물의 양은 $${(left.lo - right.lo) / 2}$가 된다.`,
      ),
      mark(
        `두 범위에서 ${overlap}을 ${both ? "골라" : "제외해"} 각 경계에서의 허용 여부까지 설명했다.`,
        `두 순서가 모두 가능한 부분의 아래쪽 한계 $${right.lo}$와 위쪽 한계 $${left.hi}$를 찾았다.`,
        `경계 $${edges.join(",")}$ 사이를 나누어 각 부분에서 가능한 순서 수가 ${both ? "둘" : "하나"}인 때를 경계와 따로 확인했다.`,
        both
          ? `${litres(right.one)} 통을 먼저 쓰면 안 되는 $${left.lo}<x<${right.lo}$까지 포함했다.`
          : `$${right.lo}<x<${left.hi}$에서 두 순서가 모두 가능한데도 이 범위를 포함했다.`,
      ),
    ],
  };
}

export const waterOrders = medium({
  id: "reasoning-m2-context-water-orders",
  section: applicationSection,
  title: "수조와 크기가 다른 두 물통",
  insight:
    "물의 양이 일정하게 변하는 동안과 한 통을 한꺼번에 옮기는 순간을 구별한 뒤, 두 순서에서 허용되는 처음 양의 범위를 비교해야 한다.",
  cases: operations.map(make),
  solve(content, figure) {
    const [
      [direction, rate, verb],
      [a, b, work],
      [small, big],
      ,
      [lo, hi, limit],
      [goal],
    ] = read(
      content,
      figure,
      /처음 물의 양이 \$x\\,\\mathrm\{L\}\$인 (수조에|수조에서) 매분 \$([1-9])\\,\\mathrm\{L\}\$씩 일정하게 물을 (넣는다|뺀다)/,
      /시작한 지 \$([1-9]\d?)\$분 후와 \$([1-9]\d?)\$분 후에 한 번씩 순간적으로 (수조에서 한 통 가득 물을 뜬다|가득 찬 한 통의 물을 수조에 붓는다)/,
      /\$([1-9]\d?)\\,\\mathrm\{L\}\$ 통과 \$([1-9]\d?)\\,\\mathrm\{L\}\$ 통을 한 번씩 쓴다/,
      timing,
      /물이 모자라거나 넘치지 않아야 하며 매 순간 물의 양 \$y\\,\\mathrm\{L\}\$는 \$0(\\le |<)y(\\le |<)([1-9]\d?)\$ 범위에 있어야 한다/,
      /(두 순서 모두 가능한 \$x\$의 범위를 구하고 그 이유를 설명하시오|한 가지 순서만 가능한 \$x\$의 범위를 그때 먼저 쓸 통과 함께 구하고 그 이유를 설명하시오)/,
    );
    const inflow = direction === "수조에";
    if (
      inflow !== (verb === "넣는다") ||
      inflow !== work.startsWith("수조에서") ||
      Number(a) >= Number(b) ||
      Number(small) >= Number(big)
    )
      throw Error("작업 방향, 시각과 물통 크기를 확인하세요.");
    // Each constraint can switch only at an integer initial volume. Sample
    // the integers and every open interval in between, in half litres.
    const valid = (v: number) =>
      (lo === "<" ? v > 0 : v >= 0) &&
      (hi === "<" ? v < 2 * Number(limit) : v <= 2 * Number(limit));
    function can(start: number, one: number, two: number) {
      let water = start;
      if (!valid(water)) return false;
      for (let t = 1; t <= Number(b); t++) {
        water += (inflow ? 2 : -2) * Number(rate);
        if (!valid(water)) return false;
        if (t === Number(a) || t === Number(b))
          water += (inflow ? -2 : 2) * (t === Number(a) ? one : two);
        if (!valid(water)) return false;
      }
      return true;
    }
    const both = goal.startsWith("두"),
      groups: { key: number; start: number; end: number }[] = [];
    for (let start = 0; start <= 2 * Number(limit); start++) {
      const ok = can(start, Number(small), Number(big)),
        rev = can(start, Number(big), Number(small));
      if (both ? !(ok && rev) : ok === rev) continue;
      const key = both ? 0 : Number(ok ? small : big);
      const previous = groups.at(-1);
      if (previous && previous.key === key && previous.end + 1 === start)
        previous.end = start;
      else groups.push({ key, start, end: start });
    }
    if (!groups.length) throw Error("가능한 처음 물의 양이 없습니다.");
    return groups
      .map(
        ({ key, start, end }) =>
          (key ? `${litres(key)} 통 먼저 ` : "") +
          interval(
            Math.floor(start / 2),
            Math.ceil(end / 2),
            start % 2 === 0,
            end % 2 === 0,
          ),
      )
      .join(", ");
  },
});
