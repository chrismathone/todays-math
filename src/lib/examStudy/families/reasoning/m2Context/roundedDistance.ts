import {
  advanced,
  applicationSection,
  coefficient,
  factor,
  mark,
  ratio,
  read,
} from "../m2Bridge/common";
import type { ReasoningCase } from "../types";

// Times from departure, each reporting rule, precision and displayed distance.
const reports = [
  [2, "버림", 10, 320, 3, "올림", 10, 280],
  [3, "올림", 10, 360, 5, "버림", 10, 270],
  [4, "반올림", 10, 590, 5, "올림", 10, 520],
  [4, "올림", 10, 910, 5, "반올림", 10, 850],
  [5, "반올림", 100, 700, 9, "반올림", 100, 400],
  [2, "버림", 100, 900, 6, "버림", 100, 600],
  [1, "올림", 100, 600, 5, "올림", 100, 300],
  [6, "반올림", 10, 620, 7, "버림", 100, 500],
  [3, "버림", 100, 500, 4, "반올림", 10, 530],
  [7, "버림", 100, 300, 8, "올림", 10, 330],
  [1, "올림", 10, 500, 3, "버림", 100, 400],
  [4, "반올림", 100, 500, 6, "올림", 10, 450],
] as const;
const intro =
  "목적지까지 일정한 속력으로 이동하면서 남은 거리를 $\\mathrm{m}$ 단위로 기록했다";
const ask =
  "출발부터 도착까지 걸린 시간을 $t$분이라 할 때 가능한 $t$의 범위를 구하고 그 범위의 모든 값이 가능한 이유를 설명하시오";
const record =
  /출발 후 \$([1-9]\d?)\$분에 남은 거리를 (올림|버림|반올림)하여 (십|백)의 자리까지 나타낸 수는 \$([1-9]\d{0,3})\$이다/;
const le = (included: boolean) => (included ? "\\le " : "<");

function observation(
  letter: string,
  time: number,
  rule: string,
  scale: number,
  value: number,
) {
  const ceil = rule === "올림",
    nearest = rule === "반올림";
  const low = value - (ceil ? scale : nearest ? scale / 2 : 0),
    high = low + scale;
  const calc = ceil
    ? `$${value}-${scale}=${low}$보다 크고 $${value}$ 이하이다`
    : nearest
      ? `$${value}-${scale / 2}=${low}$ 이상이고 $${value}+${scale / 2}=${high}$ 미만이다. 정확히 가운데에 걸리면 큰 쪽으로 반올림하기 때문이다`
      : `$${value}$ 이상이고 $${value}+${scale}=${high}$ 미만이다`;
  return {
    low,
    high,
    ceil,
    report: `출발 후 $${time}$분에 남은 거리를 ${rule}하여 ${scale === 10 ? "십" : "백"}의 자리까지 나타낸 수는 $${value}$이다`,
    work: `$${time}$분 후에 실제로 남은 거리를 $${letter}$라 하면, ${rule}한 결과가 $${value}$이므로 $${letter}$는 ${calc}. 따라서 $${low}${le(!ceil)}${letter}${le(ceil)}${high}$이다.`,
  };
}
function make([
  a,
  one,
  firstUnit,
  x,
  b,
  two,
  lastUnit,
  y,
]: (typeof reports)[number]): ReasoningCase {
  const early = observation("x", a, one, firstUnit, x),
    late = observation("y", b, two, lastUnit, y);
  const i = early.low,
    j = early.high,
    k = late.low,
    l = late.high,
    d = b - a;
  const lo = early.ceil && !late.ceil,
    hi = !early.ceil && late.ceil;
  const fast = j - k,
    slow = i - l;
  const lower = ratio(d * k, fast),
    first = ratio(b * fast + d * k, fast);
  const upper = slow > 0 ? ratio(d * l, slow) : "",
    last = slow > 0 ? ratio(b * slow + d * l, slow) : "";
  const answer = `$${first}${le(lo)}t${slow > 0 ? le(hi) + last : ""}$`;
  const left = `${k}(r+${d})${le(lo)}${j}r`;
  const right = `${i}r${le(hi)}${l}(r+${d})`;
  const whyLower = lo
    ? `$x=${j}$와 $y=${k}$가 모두 허용된다`
    : `${!early.ceil ? `$x=${j}$` : `$y=${k}$`}가 허용되지 않는다`;
  const whyUpper = hi
    ? `$x=${i}$와 $y=${l}$이 모두 허용된다`
    : `${early.ceil ? `$x=${i}$` : `$y=${l}$`}가 허용되지 않는다`;
  // A concrete interior journey also checks that neither rounded value
  // is being silently treated as the actual reading.
  let remaining = 1,
    speed = 0;
  for (; remaining < 100; remaining++) {
    speed = Math.floor(Math.max(i / (remaining + d), k / remaining)) + 1;
    if (speed * (remaining + d) < j && speed * remaining < l) break;
  }
  if (remaining === 100 || fast % d || slow % d)
    throw Error("어림값과 실제 이동을 확인하세요.");
  const arrival = b + remaining,
    length = speed * arrival;
  return {
    parameters: { a, one, firstUnit, x, b, two, lastUnit, y },
    branch:
      slow <= 0
        ? "늦어지는 데 한계가 없음"
        : lo || hi
          ? "한 끝만 가능한 시간"
          : "두 끝 모두 제외",
    content: `${intro}. ${early.report}. ${late.report}. ${ask}.`,
    answer,
    steps: [
      "기록한 수는 실제로 남은 거리가 아닐 수 있다. 먼저 각각의 기록이 나오는 실제 거리의 범위를 찾고 두 거리가 같은 속력으로 설명되는지 확인한다.",
      early.work,
      late.work,
      `두 번째 기록 후 도착까지 남은 시간을 $r=t-${b}$라고 하면 $y>0$이므로 $r>0$이다. 두 기록 사이에는 $${b}-${a}=${d}$분이 걸렸으므로 첫 기록 때는 $(r+${d})$분이 남았다. 분속이 $v$이면 $x=v(r+${d})$, $y=vr$이다.`,
      `첫 식에 $r$을 곱하고 둘째 식에 $r+${d}$를 곱하면 모두 $vr(r+${d})$가 된다. 따라서 $rx=(r+${d})y$이다. 왼쪽 값은 $x$의 범위에 $r$을 곱한 $${i}r${le(!early.ceil)}rx${le(early.ceil)}${j}r$ 안에 있다. 오른쪽 값은 $${k}(r+${d})${le(!late.ceil)}(r+${d})y${le(late.ceil)}${l}(r+${d})$ 안에 있다. 양수를 곱했으므로 부등호의 방향은 그대로이다.`,
      `두 범위가 겹치려면 둘째 범위의 왼쪽 끝이 첫째 범위의 오른쪽 끝을 넘을 수 없다. 이 두 끝이 같으면 $x=${j}$, $y=${k}$만 남는데 ${whyLower}. 따라서 $${left}$이어야 한다.`,
      `괄호를 풀면 $${k}r+${k * d}${le(lo)}${j}r$이다. 양변에서 $${k}r$을 빼면 $${k * d}${le(lo)}(${j}-${k})r=${fast}r$이다. $${fast}>0$이므로 양변을 $${fast}$로 나누면 $${k * d}\\div ${fast}=${lower}${le(lo)}r$이다.`,
      `첫째 범위의 왼쪽 끝과 둘째 범위의 오른쪽 끝도 비교해야 한다. 두 끝이 같을 때는 ${whyUpper}. 따라서 $${right}$이고, $${i}r${le(hi)}${l}r+${l * d}$의 양변에서 $${l}r$을 빼면 $(${i}-${l})r${le(hi)}${l * d}$이다.`,
      slow > 0
        ? `$${i}-${l}=${slow}>0$이므로 $r${le(hi)}${l * d}\\div ${slow}=${upper}$이다. $t=${b}+r$에서 두 끝은 $${b}+${lower}=${first}$와 $${b}+${upper}=${last}$이다.`
        : `$${i}-${l}=${slow}$이므로 양수 $r$에 대해 $${slow ? factor(slow) + "r\\le " : ""}0<${l * d}$이다. 이 비교는 항상 성립한다. 따라서 $t=${b}+r$에는 $${b}+${lower}=${first}$에서 정해지는 조건만 있다.`,
      `$t=${first}$이면 두 범위가 한쪽 끝에서만 닿는다. 두 거리가 $${j}$와 $${k}$이면 분속은 $(${j}-${k})\\div ${d}=${fast / d}$이고 $${fast / d}\\times ${lower}=${k}$이다. ${whyLower}. 따라서 이 시각은 ${lo ? "포함한다" : "제외한다"}.`,
      ...(slow > 0
        ? [
            `$t=${last}$이면 반대쪽 끝에서만 닿는다. 두 거리가 $${i}$와 $${l}$이면 분속은 $(${i}-${l})\\div ${d}=${slow / d}$이고 $${slow / d}\\times ${upper}=${l}$이다. ${whyUpper}. 따라서 이 시각은 ${hi ? "포함한다" : "제외한다"}.`,
          ]
        : []),
      `거꾸로 ${answer}이면 두 범위에서 왼쪽 끝 중 큰 값이 오른쪽 끝 중 작은 값보다 작거나, 같으면서 그 값이 양쪽에 모두 들어간다. 다르면 그 사이의 한가운데 값, 같으면 그 값을 $z$로 정한다. 따라서 $x=\\frac{z}{r}$, $y=\\frac{z}{r+${d}}$는 각 기록에 맞고 $rx=(r+${d})y$이다.`,
      `이 식에서 $r(x-y)=${coefficient(d)}y>0$이므로 $x>y$이다. 분속을 $v=(x-y)\\div ${d}$로 정하면 $vr=y$이고 $v(r+${d})=y+(x-y)=x$이다. 전체 거리를 $vt$로 정하면 출발 후 $${a}$분과 $${b}$분에 남은 거리는 각각 $v(t-${a})=x$, $v(t-${b})=y$가 되어 실제로 이동할 수 있다.`,
      `실제로 $t=${arrival}$일 때 분속을 $${speed}$로 정하면 전체 거리는 $${speed}\\times ${arrival}=${length}$이다. 두 번의 남은 거리는 $${length}-${speed}\\times ${a}=${length - speed * a}$, $${length}-${speed}\\times ${b}=${length - speed * b}$이므로 각각 ${one}하면 $${x}$, ${two}하면 $${y}$가 된다. 따라서 구하는 범위는 ${answer}이다.`,
    ],

    methods: [
      mark(
        `${one === two ? one : one + "과 " + two}의 기준에 따라 두 거리의 양 끝 $${i}$, $${j}$와 $${k}$, $${l}$의 포함 여부를 각각 밝혔다.`,
        `첫 기록이 $${x}$가 되도록 하는 거리가 $${i}$와 $${j}$ 사이임을 밝혔다.`,
        `각 경계의 수를 실제로 ${one === two ? one : one + "하거나 " + two}하여 $${x}$와 $${y}$로 기록되는 쪽을 확인했다.`,
        `두 번째 기록이 $${y}$라는 이유로 그때 남은 거리가 반드시 $${y}$라고 놓았다.`,
      ),
      mark(
        `두 시각에 공통인 속력에서 $rx=(r+${d})y$를 얻고, 양쪽 범위를 비교해 $${left}$와 $${right}$를 모두 세웠다.`,
        `첫 기록 후에는 둘째 기록 후보다 $${d}$분 더 남음을 식으로 나타냈다.`,
        `두 거리의 범위를 각각 $t-${a}$와 $t-${b}$로 나누어 분속의 범위를 구하고 공통인 분속이 있을 조건을 찾았다.`,
        `남은 거리를 출발 후 지난 시간 $${a}$분과 $${b}$분에 비례한다고 보았다.`,
      ),
      mark(
        `$t=${first}$일 때의 두 거리를 확인하고 ${slow > 0 ? `$t=${last}$의 포함 여부까지` : `$${i}-${l}=${slow}$에서 도착이 얼마든지 늦어질 수 있음을`} 밝혔다.`,
        `$${k * d}${le(lo)}${fast}r$에서 $t$의 아래쪽 한계 $${first}$를 구했다.`,
        `남은 시간 $${coefficient(d)}y\\div(x-y)$가 $y$를 늘리거나 $x$를 줄이면 길어진다는 사실과 $x>y$를 이용하여 두 경계를 조사했다.`,
        slow > 0
          ? `$${first}$와 $${last}$를 모두 포함하여 경계에서의 어림값을 확인하지 않았다.`
          : `두 거리의 차가 $0$에 얼마든지 가까워질 수 있는데도 $${i}-${l}=${slow}$를 실제로 이동한 양의 거리로 보았다.`,
      ),
      mark(
        `${answer}의 임의의 시각마다 속력과 전체 거리를 정하여 두 기록이 모두 가능함을 보였다.`,
        `분속 $${speed}$의 예로 $${arrival}$분에 실제로 도착할 수 있음을 보였다.`,
        `각 시각에 허용되는 두 분속 범위에서 공통인 양수 하나를 고르고 도착까지 거슬러 계산하여 $${a}$분, $${b}$분의 기록이 각각 맞음을 보였다.`,
        `$${arrival}$분에 도착하는 한 가지 경우만으로 나머지 모든 시각도 가능하다고 단정했다.`,
      ),
    ],
  };
}

export const roundedDistance = advanced({
  id: "reasoning-m2-context-rounded-distance",
  section: applicationSection,
  title: "두 시각의 거리 기록과 도착 시간",
  insight:
    "같은 속력으로 설명해야 하는 두 거리의 범위에서 각각 반대쪽 끝을 짝지어야 한다. 한계에 닿을 수 있는지와 그 사이의 모든 시각이 가능한지를 따로 밝혀야 한다.",
  cases: reports.map(make),
  solve(content, figure) {
    const [, earlier, later] = read(
      content,
      figure,
      intro,
      record,
      record,
      ask,
    );
    function bounds([when, rule, place, digits]: string[]) {
      const value = Number(digits),
        unit = place === "십" ? 10 : 100;
      if (value % unit || value <= unit)
        throw Error("기록의 자리와 크기를 확인하세요.");
      // All changes in the printed rounding rules occur at whole metres.
      // Round each whole metre and the intervening half metres directly.
      const round =
        rule === "올림" ? Math.ceil : rule === "버림" ? Math.floor : Math.round;
      let first = Infinity,
        last = -Infinity;
      for (let i = 2 * (value - unit); i <= 2 * (value + unit); i++) {
        if (round(i / (unit * 2)) * unit !== value) continue;
        first = Math.min(first, i);
        last = i;
      }
      return {
        when: Number(when),
        ends: [
          { n: Math.floor(first / 2), included: first % 2 === 0 },
          { n: Math.ceil(last / 2), included: last % 2 === 0 },
        ],
      };
    }
    const a = bounds(earlier),
      b = bounds(later);
    if (b.when <= a.when || a.ends[1].n <= b.ends[0].n)
      throw Error("남은 거리가 줄어들 수 없습니다.");
    // Extend each limiting trip straight to its finish. With a fixed
    // reading, the time is strictly monotone in the other reading.
    let unbounded = false;
    const ends = [];
    for (const p of a.ends)
      for (const q of b.ends) {
        if (p.n <= q.n) {
          unbounded = true;
          continue;
        }
        ends.push({
          num: b.when * p.n - a.when * q.n,
          den: p.n - q.n,
          ok: p.included && q.included,
        });
      }
    ends.sort((x, y) => x.num * y.den - y.num * x.den);
    const first = ends[0],
      last = ends.at(-1)!;
    return `$${ratio(first.num, first.den)}${le(first.ok)}t${unbounded ? "" : le(last.ok) + ratio(last.num, last.den)}$`;
  },
});
