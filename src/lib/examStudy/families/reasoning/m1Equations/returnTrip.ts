import { unitNum } from "@/lib/elementary/format";
import { advanced } from "../m1Bridge/advanced";
import { expression } from "../m1Depth/linear";
import { operand } from "../m1Depth/shared";
import { mark, read } from "../m1Medium/shared";
import { fraction, gcd } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Outward speeds, the faster traveller's pause and the elapsed time
// BETWEEN meetings. Both turnaround instants occur among the boundary cases.
const givens = [
  [120, 40, 4, 14],
  [200, 50, 10, 18],
  [200, 40, 6, 11],
  [120, 40, 28, 63],
  [70, 40, 11, 27],
  [120, 60, 3, 10],
  [100, 40, 7, 15],
  [70, 60, 13, 25],
  [120, 90, 7, 22],
  [150, 120, 9, 21],
  [100, 60, 16, 13],
  [120, 80, 18, 8],
  [180, 120, 20, 20],
  [60, 40, 10, 12],
  [120, 40, 20, 21],
] as const;
const m = (n: number | string) => unitNum(n, "m");
const result = (length: string, place: string) =>
  `길의 길이 ${m(length)}, 도서관에서 ${m(place)}`;

function make([
  fast,
  slow,
  rest,
  interval,
]: (typeof givens)[number]): ReasoningCase {
  const speed = fast + slow;
  const free = interval - rest;
  const extra = fast * free;
  const tail = slow * interval;
  const out = expression([slow, tail]);
  const back = expression([fast, extra]);
  const trials: string[] = [
    `거리는 미터, 시간은 분 단위로 계산한다. 출발한 지 $x$분 후에 처음 만났다면 그동안 두 사람이 간 거리의 합이 길의 길이이다. 따라서 길의 길이는 $${fast}x+${slow}x=(${fast}+${slow})x=${speed}x$이다.`,
    `두 번째로 만날 때까지 흐른 시간은 $(x+${interval})$분이다. 수진이는 쉬지 않으므로 간 거리는 $${slow}(x+${interval})=${slow}x+${slow}\\times${interval}=${out}$이다.`,
    `민호가 더 빠르므로 수진이가 학교에 도착하기 전에 민호가 도서관에 먼저 도착한다. 첫 만남 뒤에는 서로 멀어지므로 다시 만나려면 민호가 도서관을 떠났거나 수진이가 도서관으로 돌아와야 한다. 수진이의 위치에 따라 학교에 도착할 때까지, 학교를 돌아오는 도중, 도서관으로 돌아온 순간으로 나누어 살핀다.`,
    `민호가 휴식을 마치고 움직였다면 실제로 이동한 시간은 $(x+${interval}-${rest})$분이다. 간 거리는 $${fast}(x+${interval}-${rest})=${fast}(${expression([1, free])})=${fast}x+${fast}\\times${operand(free)}=${back}$이다.`,
  ];
  let first = 0,
    length = 0,
    place = 0,
    branch = "";
  function accept(time: number, position: number, which: string) {
    if (first) throw Error("두 번째 만남 중복");
    first = time;
    length = speed * time;
    place = position;
    branch = which;
  }
  function calculate(coefficient: number, right: number) {
    const time = right / coefficient;
    trials.push(
      `양변을 $${coefficient}$로 나누면 $x=${right}\\div${coefficient}=${time}$이다.${time <= 0 ? " 첫 만남까지 걸린 시간은 양수이므로 불가능하다." : ` 길의 길이는 $${speed}\\times${time}=${speed * time}$, 두 번째로 만날 때까지 흐른 시간은 $${time}+${interval}=${time + interval}$분이다. 수진이가 간 거리는 $${slow}\\times${time + interval}=${slow * (time + interval)}$이다.`}`,
    );
    return time;
  }
  trials.push(
    `수진이가 학교까지 가는 도중이나 학교에 막 닿을 때 만난다면, 민호가 도서관에서 되돌아온 거리는 수진이가 도서관에서 출발해 간 거리와 같다. 따라서 $${back}=${speed}x+(${out})$이다.`,
    `오른쪽을 정리하면 $${back}=${speed + slow}x+${tail}$이다. 문자항과 상수항을 각각 모으면 $(${speed + slow}-${fast})x=${extra}-${tail}$, 곧 $${2 * slow}x=${extra - tail}$이다.`,
  );
  const one = calculate(2 * slow, extra - tail);
  if (one > 0) {
    const d = speed * one;
    const covered = slow * (one + interval);
    if (covered > d)
      trials.push(
        `$${covered}>${d}$이므로 수진이가 학교까지의 거리보다 더 갔다. 학교에 닿기 전이나 닿는 순간이라는 가정에 맞지 않는다.`,
      );
    else {
      trials.push(
        `$${covered}${covered === d ? "=" : "<"}${d}$이고 민호가 간 거리는 $${fast}\\times(${one + interval}-${rest})=${fast}\\times${one + free}=${fast * (one + free)}$이다. 도서관에서 돌아온 거리는 $${fast * (one + free)}-${d}=${covered}$이다. 따라서 ${covered === d ? "두 사람이 학교에 동시에 닿는다." : "민호가 학교에 도착하기 전에 수진이를 따라잡는다."}`,
      );
      accept(
        one,
        covered,
        covered === d ? "학교에 동시에 도착" : "되돌아와 추월",
      );
    }
  }

  trials.push(
    `수진이가 학교를 돌아 도서관으로 가는 도중이라면, 둘 다 편도 거리를 한 번씩 간 뒤 서로를 향해 간 거리를 합쳐 편도 거리를 한 번 더 채운다. 그러므로 $(${back})+(${out})=3\\times${speed}x$이다.`,
    `동류항을 모으면 $(${fast}+${slow})x+(${extra}+${tail})=${3 * speed}x$이다. 따라서 $${expression([speed, extra + tail])}=${3 * speed}x$이고 $(${3 * speed}-${speed})x=${extra + tail}$, 곧 $${2 * speed}x=${extra + tail}$이다.`,
  );
  const two = calculate(2 * speed, extra + tail);
  if (two > 0) {
    const d = speed * two;
    const covered = slow * (two + interval);
    trials.push(
      `학교를 돌아 도서관에 닿기 전이려면 수진이가 간 거리가 $${d}$보다 크고 $2\\times${d}=${2 * d}$보다 작아야 한다.`,
    );
    if (covered <= d)
      trials.push(
        `$${covered}${covered === d ? "=" : "<"}${d}$이므로 ${covered === d ? "학교에 닿는 순간으로 앞에서 이미 살폈다." : "아직 학교에 닿지 않았다."}`,
      );
    else if (covered >= 2 * d)
      trials.push(
        `$${covered}${covered === 2 * d ? "=" : ">"}${2 * d}$이므로 ${covered === 2 * d ? "도서관에 도착하는 순간은 따로 확인해야 한다." : "왕복 거리보다 더 길어 불가능하다."}`,
      );
    else {
      trials.push(
        `$${d}<${covered}<${2 * d}$이므로 수진이는 도서관까지 $${2 * d}-${covered}=${2 * d - covered}$만큼 남았다. 민호는 $${fast}\\times(${two + interval}-${rest})=${fast}\\times${two + free}=${fast * (two + free)}$만큼 이동했으므로 도서관에서 $${fast * (two + free)}-${d}=${2 * d - covered}$만큼 돌아왔다.`,
      );
      accept(two, 2 * d - covered, "학교를 돌아 마주침");
    }
  }

  trials.push(
    `수진이가 도서관으로 돌아오는 순간까지 민호가 그곳에 있는 경우도 있다. 수진이가 왕복했으므로 $${out}=2\\times${speed}x$이다. 따라서 $(${2 * speed}-${slow})x=${tail}$, 곧 $${2 * speed - slow}x=${tail}$이다.`,
  );
  const three = calculate(2 * speed - slow, tail);
  const d = speed * three;
  const clock = three + interval;
  const walk = clock - rest;
  trials.push(
    `민호가 도서관에 도착한 뒤 $${rest}$분이 지났는지를 확인한다. 출발한 지 $${clock}-${rest}=${walk}$분이 되는 때와 도서관에 도착하는 때를 비교하면 된다.`,
  );
  if (walk > 0) {
    trials.push(
      `쉬지 않고 $${walk}$분 동안 갈 수 있는 거리는 $${fast}\\times${walk}=${fast * walk}$이다. $${fast * walk}${fast * walk > d ? ">" : fast * walk === d ? "=" : "<"}${d}$이므로 ${fast * walk > d ? "민호는 이미 도서관을 떠났고 이 경우는 불가능하다." : fast * walk === d ? "두 번째로 만날 때 민호의 휴식이 끝난다." : "두 번째로 만날 때 민호는 아직 쉬는 중이다."}`,
    );
  } else
    trials.push(
      `민호는 도서관에 도착한 뒤에야 쉬기 시작했다. 출발부터 센 $${clock}$분도 휴식 시간 $${rest}$분을 넘지 않으므로 민호는 아직 도서관에 있다.`,
    );
  if (fast * walk <= d)
    accept(
      three,
      0,
      fast * walk === d ? "휴식이 끝나는 순간" : "휴식 중 도서관에 도착",
    );

  const time = first + interval;
  const covered = slow * time;
  const answer = result(String(length), String(place));
  return {
    parameters: { fast, slow, rest, interval },
    branch,
    content: `민호는 학교에서, 수진이는 도서관에서 동시에 출발해 두 곳을 잇는 같은 길을 왕복한다. 민호는 분속 ${m(fast)}, 수진이는 분속 ${m(slow)}로 간다. 수진이는 학교에서 바로 돌아서고 민호는 도서관에서 $${rest}$분 쉰다. 처음 만난 지 $${interval}$분 후 두 번째로 만났다. 길의 길이와 두 번째로 만난 곳에서 도서관까지의 거리를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      ...trials,
      `남은 경우에 $${first}$분 동안 두 사람이 간 거리의 합은 $${fast}\\times${first}+${slow}\\times${first}=${fast * first}+${slow * first}=${length}$이므로 첫 만남이 맞다. 두 번째 만남은 출발한 지 $${time}$분 후로, 간격은 $${time}-${first}=${interval}$분이다.`,
      place === 0
        ? `$${slow}\\times${time}=${covered}=2\\times${length}$이므로 수진이가 돌아온 순간에 만난다. 그전에는 민호가 도서관에서 기다리고 수진이는 그곳에 닿지 않았으므로 중간에 만남이 더 없다.`
        : covered <= length
          ? `민호가 돌아서기 전에는 서로 멀어지고 휴식 중에는 수진이가 도서관에서 멀어진다. 민호가 돌아선 뒤에는 매분 $${fast}-${slow}=${fast - slow}$만큼 간격이 줄어 처음으로 두 위치가 같아지는 순간에 두 번째로 만난다.`
          : `민호가 도서관을 떠나 수진이를 학교에 닿기 전에 따라잡았다면 더 빠른 민호가 수진이보다 먼저 학교에 닿았을 것이다. 실제로 민호가 학교까지 가려면 $${length}-${place}=${length - place}$만큼 더 가야 하는데 수진이는 이미 돌아섰다. 둘이 마주 오는 동안에는 매분 $${fast}+${slow}=${speed}$만큼 가까워지므로 중간에 다른 만남은 없다.`,
      `모든 경우에서 조건에 맞는 길이는 하나뿐이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫 만남까지 $x$분으로 놓아 길의 길이 $${speed}x$와 두 번째 만남까지 수진이가 간 거리 $${out}$을 구했다.`,
        `첫 만남까지 두 거리를 합쳐 $${speed}x$를 구했다.`,
        `길의 길이를 $d$미터로 두고 두 번째 만나는 시각을 출발 후 $(\\frac{d}{${speed}}+${interval})$분으로 나타냈다.`,
        `두 만남 사이의 $${interval}$분을 출발부터 잰 시간으로 보아 수진이가 간 거리를 $${tail}$로 고정했다.`,
      ),
      mark(
        `따라잡을 때와 서로 마주 올 때의 거리 관계로 $${2 * slow}x=${extra - tail}$와 $${2 * speed}x=${extra + tail}$을 얻고 수진이가 실제로 학교를 돌았는지 판정했다.`,
        `다시 출발한 경우 민호가 간 거리를 $${back}$로 나타냈다.`,
        `각 후보에서 두 사람이 도서관으로부터 떨어진 거리를 각각 계산하여 수진이의 방향에 맞게 $${length}$미터인 길에서 만나는지 확인했다.`,
        `수진이를 따라잡을 때도 두 사람이 간 거리의 합이 무조건 $${3 * speed}x$라고 했다.`,
      ),
      mark(
        `수진이가 도서관으로 돌아올 때까지 민호가 남아 있는 경우 $x=${three}$을 얻고 휴식 종료와 도착의 순서를 판단하여 ${answer}를 확인했다.`,
        `수진이가 $${clock}$분 만에 왕복한다면 길의 길이가 ${m(d)}임을 구했다.`,
        `민호의 도서관 도착 시각에 $${rest}$분을 더한 시각을 수진이의 도서관 귀환 시각 $${clock}$분과 직접 비교했다.`,
        `도서관에서 만날 수 있는지 살피면서 민호가 출발 직후부터 $${rest}$분간 쉬는 것으로 보았다.`,
      ),
    ],
  };
}

// Compute elapsed time between contacts on a common integer clock. Each
// possible leg has an affine duration in the road length. Recover that
// duration from two trial lengths, then check actual event order by cross
// multiplication. No assumed integrality of the solution or time is needed.
function solveRoute(u: number, v: number, pause: number, delay: number) {
  if (u <= v || u > 250) throw Error("두 사람의 속력을 확인해야 합니다.");
  const scale = u * v * (u - v) * (u + v);
  function durations(d: number) {
    const leave = d * (scale / u) + pause * scale;
    const turn = d * (scale / v);
    const met = d * (scale / (u + v));
    const start = Math.max(leave, turn);
    const gap = d * scale - u * (start - leave) - v * (start - turn);
    return [
      2 * turn - met,
      leave + (v * leave) / (u - v) - met,
      start + gap / (u + v) - met,
    ];
  }
  const base = durations(0),
    next = durations(1);
  for (const [index, start] of base.entries()) {
    const n = delay * scale - start;
    const k = next[index] - start;
    if (n <= 0 || k <= 0) continue;
    const factor = gcd(n, k);
    const length = n / factor,
      den = k / factor;
    // Compare waiting, catching up and crossing on the return trip.
    const leave = v * (length + u * pause * den);
    const turn = u * length;
    const leg = leave >= 2 * turn ? 0 : leave + v * length <= turn ? 1 : 2;
    if (index !== leg) continue;
    const travel = v * (length + delay * den * (u + v));
    const position = leg === 1 ? travel : 2 * length * (u + v) - travel;
    return result(fraction(length, den), fraction(position, den * (u + v)));
  }
  throw Error("두 만남의 시각이 맞지 않습니다.");
}

export const returnTrip = advanced({
  id: "reasoning-m1-equations-return",
  section: "일차방정식의 활용(거리, 속력, 시간)",
  title: "학교와 도서관 사이의 두 만남",
  insight:
    "두 만남의 시간 차로부터 편도 거리를 복원한다. 느린 사람이 돌아섰는지와 상대의 휴식이 끝났는지에 따라 거리 관계가 달라지므로 각 후보에서 이동 순서를 다시 검토해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, p, t] = read(
      content,
      figure,
      /^민호는 학교에서, 수진이는 도서관에서 동시에 출발해 두 곳을 잇는 같은 길을 왕복한다\. 민호는 분속 \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$, 수진이는 분속 \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$로 간다\. 수진이는 학교에서 바로 돌아서고 민호는 도서관에서 \$([1-9]\d?)\$분 쉰다\. 처음 만난 지 \$([1-9]\d?)\$분 후 두 번째로 만났다\. 길의 길이와 두 번째로 만난 곳에서 도서관까지의 거리를 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    return solveRoute(a, b, p, t);
  },
});
