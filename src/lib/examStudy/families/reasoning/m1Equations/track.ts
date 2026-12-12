import { unitNum } from "@/lib/elementary/format";
import { fraction } from "../middle/shared";
import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Lap, two speeds and the time at which only the second runner turns.
// At an exact meeting, the coincident positions count once, not once per leg.
const givens = [
  [560, 130, 55, 2],
  [540, 90, 45, 3],
  [420, 145, 90, 1],
  [540, 110, 90, 5],
  [480, 120, 80, 3],
  [480, 110, 80, 3],
  [600, 100, 50, 4],
  [360, 105, 75, 2],
  [600, 50, 150, 1],
  [560, 70, 120, 1],
  [360, 95, 150, 1],
  [600, 70, 110, 4],
  [360, 120, 135, 2],
  [450, 110, 140, 3],
  [480, 90, 150, 2],
  [420, 90, 120, 2],
] as const;

const m = (n: number | string) => unitNum(n, "m");
const answerText = (time: string, at: string) =>
  `출발한 지 $${time}$분 후, 출발점에서 ${m(at)}`;
function make([lap, min, ji, turn]: (typeof givens)[number]): ReasoningCase {
  const total = (min + ji) * turn;
  const ahead = total % lap;
  const prior = total >= lap;
  const minFast = min > ji;
  const fast = minFast ? "민서" : "지우";
  const diff = Math.abs(min - ji);
  const gap = minFast ? lap - ahead : ahead || lap;
  const need = gap + (prior ? 0 : lap);
  const more = need / diff;
  const time = turn + more;
  const distance = time * min;
  const walkedBack = ji * more - ji * turn;
  const full = Math.floor(distance / lap);
  const pos = distance % lap;
  const answer = answerText(String(time), String(pos));
  const status =
    total < lap
      ? "아직 만나지 않음"
      : total === lap
        ? "방향 전환과 동시에 만남"
        : "이미 한 번 만남";
  const proof =
    walkedBack < 0
      ? `앞으로 간 거리가 처음에 반대로 간 거리보다 $${-walkedBack}$만큼 짧다. 따라서 출발점에서 앞으로 잰 거리는 $${lap}-${-walkedBack}=${pos}$이다.`
      : `$${walkedBack}=${Math.floor(walkedBack / lap)}\\times${lap}+${pos}$이므로 지우도 출발점에서 앞으로 ${m(pos)}인 곳에 있다.`;
  return {
    parameters: { lap, min, ji, turn },
    branch: `${status} · ${fast}의 추월`,
    content: `한 바퀴가 ${m(lap)}인 트랙에서 민서와 지우가 같은 곳에서 동시에 반대 방향으로 출발했다. 민서는 분속 ${m(min)}, 지우는 분속 ${m(ji)}로 계속 달리되, 출발한 지 $${turn}$분 후 지우만 즉시 방향을 바꾼다. 출발 후 두 번째로 만나는 때와 출발점에서 민서의 방향으로 그곳까지 가는 데 필요한 가장 짧은 거리를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `거리는 모두 미터 단위로 계산한다. 서로 반대 방향으로 달리면 두 사람이 간 거리를 합쳐 한 바퀴가 될 때마다 만난다. 방향을 바꾸기 전까지 몇 번 만났는지를 먼저 알아야 한다.`,
      `$${turn}$분 동안 민서는 $${min}\\times${turn}=${min * turn}$, 지우는 $${ji}\\times${turn}=${ji * turn}$만큼 갔다. 합은 $${min * turn}+${ji * turn}=${total}$이다.`,
      total < lap
        ? `$${total}<${lap}$이므로 아직 만나지 않았다. 지우가 있는 곳에서 민서가 달리는 방향으로 출발점을 거쳐 민서에게 가는 거리는 $${total}$이다.`
        : total === lap
          ? `합이 한 바퀴의 길이 $${lap}$과 같으므로 방향을 바꾸는 순간 처음 만난다. 이때 두 사람은 같은 곳에 있으므로 그 순간을 두 번 세지 않는다.`
          : `두 바퀴는 $2\\times${lap}=${2 * lap}$이고 $${lap}<${total}<${2 * lap}$이므로 이미 한 번 만났다. 지우가 온 길을 되짚은 뒤 민서가 간 길을 따르면 민서에게 닿는다. 이 길에서 한 바퀴를 빼면 두 사람 사이에 남는 거리는 $${total}-${lap}=${ahead}$이다.`,
      `이제는 같은 방향이므로 $1$분마다 ${fast}가 $${Math.max(min, ji)}-${Math.min(min, ji)}=${diff}$만큼 더 간다. ${!ahead ? `다시 만나려면 ${fast}가 한 바퀴인 $${lap}$만큼 더 가야 한다.` : minFast ? `앞으로 민서에서 지우까지는 나머지 $${lap}-${ahead}=${gap}$이므로 민서가 이만큼 더 가면 만난다.` : `지우에서 민서까지가 $${ahead}$이므로 지우가 이만큼 더 가면 만난다.`}`,
      prior
        ? `이미 한 번 만났으므로 이 간격을 처음 따라잡을 때가 두 번째 만남이다. 방향을 바꾼 뒤 $x$분이 걸렸다면 $${diff}x=${gap}$이므로 $x=${gap}\\div${diff}=${more}$이다.`
        : `간격 $${gap}$을 따라잡으면 첫 만남이고 그 뒤 다시 만나려면 한 바퀴를 더 앞서야 한다. 방향을 바꾼 뒤 $x$분이 걸렸다면 $${diff}x=${gap}+${lap}=${need}$이므로 $x=${need}\\div${diff}=${more}$이다.`,
      `걸린 시간은 $${turn}+${more}=${time}$분이다. 민서가 달린 거리는 $${min}\\times${time}=${distance}$이고 $${distance}=${full}\\times${lap}+${pos}$이므로 완전히 돈 바퀴만큼 빼면 $${pos}$이 남는다.${pos === 0 ? " 곧 만난 곳이 출발점이다." : ""}`,
      `지우가 방향을 바꾼 뒤 달린 거리는 $${ji}\\times${more}=${ji * more}$이다. 민서의 방향을 앞으로 보면 처음에 반대로 간 거리까지 반영한 값은 $${ji * more}-${ji * turn}=${walkedBack}$이다. ${proof}`,
      `두 사람의 위치가 같고 그 전에 만난 횟수는 한 번뿐이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `방향을 바꾸기까지의 두 거리의 합 $${total}$과 한 바퀴 $${lap}$을 비교하여 그때까지 ${prior ? "한 번 만났음" : "만나지 않았음"}을 밝혔다.`,
        `방향을 바꿀 때까지 각자 간 거리 $${min * turn}$과 $${ji * turn}$을 구했다.`,
        `반대 방향으로 달릴 때 첫 만남까지 걸릴 시간 $\\frac{${lap}}{${min + ji}}$분을 $${turn}$분과 비교하고 두 번째 만남은 아직임을 확인했다.`,
        `방향을 바꾸기 전부터 속력의 차를 써서 두 사람이 서로 다가간 거리를 $${diff * turn}$이라고 했다.`,
      ),
      mark(
        `같은 방향으로 달릴 때 ${fast}가 총 $${need}$만큼 더 가야 함을 보이고 추가 시간 $${more}$분을 구했다.`,
        `방향 전환 뒤 매분 $${diff}$만큼의 거리 차가 생김을 설명했다.`,
        `지우의 방향 전환 전까지의 두 거리의 합 $${total}$에 이후 매분 $${min - ji}$을 더한 값이 한 바퀴의 정수배가 되는 순간을 차례로 셌다.`,
        !ahead
          ? `방향을 바꾸던 $${turn}$분 후의 만남을 돌아선 뒤 다시 세었다.`
          : prior
            ? `이미 한 번 만난 것을 놓쳐 $${gap + lap}$만큼 더 가야 한다고 했다.`
            : `처음 간격 $${gap}$만 따라잡고 한 바퀴 더 앞서야 함을 놓쳤다.`,
      ),
      mark(
        `출발 후 $${time}$분에 두 사람의 위치를 따로 구해 출발점에서 ${m(pos)}인 곳임을 확인했다.`,
        `민서가 모두 ${m(distance)}를 달렸음을 구했다.`,
        `지우가 처음 반대로 간 거리 $${ji * turn}$을 빼고 트랙을 온전히 돈 부분을 가려낸 뒤 민서의 위치와 비교했다.`,
        `방향을 바꾸기 전의 $${turn}$분을 제외하고 출발 후 $${more}$분에 만난다고 했다.`,
      ),
    ],
  };
}

export const track = medium({
  id: "reasoning-m1-equations-track",
  section: "일차방정식의 활용(거리, 속력, 시간)",
  title: "두 친구의 트랙 달리기",
  insight:
    "방향을 바꿀 때까지의 만남 횟수와 두 위치를 함께 추적한다. 같은 방향이 되면 빠른 사람이 앞질러야 하는 거리가 어느 쪽이 빠른지와 이미 만났는지에 따라 달라진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [length, a, b, t] = read(
      content,
      figure,
      /^한 바퀴가 \$([1-9]\d{1,2})\\,\\mathrm\{m\}\$인 트랙에서 민서와 지우가 같은 곳에서 동시에 반대 방향으로 출발했다\. 민서는 분속 \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$, 지우는 분속 \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$로 계속 달리되, 출발한 지 \$([1-9]\d?)\$분 후 지우만 즉시 방향을 바꾼다\. 출발 후 두 번째로 만나는 때와 출발점에서 민서의 방향으로 그곳까지 가는 데 필요한 가장 짧은 거리를 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // If positions agree modulo the lap, the signed distance between
    // runners is an integer. Test both actual positions at those instants,
    // without predicting the leader or which lap the meeting belongs to.
    let met = 0;
    for (const [rate, base, direction] of [
      [a + b, 0, -1],
      [Math.abs(a - b), t, 1],
    ]) {
      if (!rate) continue;
      const stop = base === 0 ? Math.min(t * rate, 2 * length) : 2 * length;
      for (let tick = 1; tick <= stop; tick++) {
        const clock = base * rate + tick;
        const p = a * clock;
        const q = b * (direction * tick - base * rate);
        if ((p - q) % (length * rate) === 0 && ++met === 2)
          return answerText(
            fraction(clock, rate),
            fraction(p % (length * rate), rate),
          );
      }
    }
    throw Error("두 번째 만남이 정해지지 않습니다.");
  },
});
