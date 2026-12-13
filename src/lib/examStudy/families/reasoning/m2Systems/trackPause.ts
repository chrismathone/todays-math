import type { ReasoningCase } from "../types";
import {
  advanced,
  integerSpan,
  mark,
  rates,
  read,
  requireData,
  tuples,
} from "./common";

const records = [
  [360, 2, 20, 4, 2, true, 2, 0, 11],
  [480, 2, 15, 7, 4, true, 2, 1, 5],
  [600, 2, 12, 4, 4, true, 2, 2, 4],
  [600, 2, 12, 3, 4, true, 3, 0, 6],
  [360, 2, 18, 7, 4, true, 3, 1, 6],
  [720, 2, 24, 8, 3, true, 3, 2, 8],
  [840, 15, 10, 7, 4, false, 2, 0, 23],
  [900, 10, 10, 4, 4, false, 2, 1, 8],
  [900, 15, 10, 7, 4, false, 2, 2, 11],
  [960, 15, 12, 6, 4, false, 3, 0, 22],
  [1000, 10, 10, 6, 4, false, 3, 1, 16],
  [1080, 15, 12, 6, 4, false, 3, 2, 9],
] as const;
const times = ["이상", "이하", "초과"] as const;
const rule =
  "하늘이가 지우보다 빠르고 각자 달릴 때의 분속은 세 실험에서 일정하며 미터 단위로 자연수이다";
const count =
  "출발은 만남으로 세지 않으며, 한 사람이 멈춰 있을 때도 같은 위치에 있으면 만난 것으로 센다";
const ask =
  "가능한 경우를 (둘째 실험의 만남 순번, 하늘이의 분속, 지우의 분속, 셋째 실험의 첫 만남까지 걸린 시간)의 순서로 모두 구하고 이유를 설명하시오";
function make([
  length,
  t,
  h,
  start,
  rest,
  same,
  n,
  test,
  limit,
]: (typeof records)[number]): ReasoningCase {
  const fixed = length / t;
  const choice =
    n === 2 ? "두 번째 또는 세 번째" : "두 번째, 세 번째 또는 네 번째";
  const end = start + rest;
  const valid: number[][] = [];
  const stages = new Set<string>();
  const checks = integerSpan(2, n + 1).flatMap((j) => {
    const other = (j * length) / h;
    const sum = same ? fixed : other,
      diff = same ? other : fixed;
    const x = (sum + diff) / 2,
      y = (sum - diff) / 2;
    const gap = start * diff,
      remaining = gap - y * rest;
    const steps = [
      `$j=${j}$이면 $${same ? "x-y" : "x+y"}=${length}\\times ${j}\\div ${h}=${other}$이다. 두 식을 더하고 빼면 $x=(${sum}+${diff})\\div 2=${x}$, $y=(${sum}-${diff})\\div 2=${y}$이다.`,
    ];
    let time: number;
    if (gap >= length) {
      time = length / diff;
      stages.add("정지 전");
      steps.push(
        `셋째 실험에서 $${start}$분 동안의 달린 거리 차는 $${diff}\\times ${start}=${gap}\\ge ${length}$이다. 따라서 멈추기 전이나 멈추는 순간인 $${length}\\div ${diff}=${time}$분에 처음 만난다.`,
      );
    } else {
      steps.push(
        `셋째 실험에서 정지 직전까지 벌어진 거리는 $${diff}\\times ${start}=${gap}<${length}$이므로 아직 만나지 않았다. 정지한 동안 지우는 $${y}\\times ${rest}=${y * rest}$만큼 간다.`,
      );
      if (remaining <= 0) {
        stages.add(remaining === 0 ? "재출발 순간" : "정지 중");
        time = start + gap / y;
        steps.push(
          `하늘이가 앞선 거리 $${gap}$을 지우가 모두 따라잡을 수 있다. 간격이 처음 $0$이 되는 때는 $${start}+${gap}\\div ${y}=${time}$분으로 ${remaining === 0 ? "하늘이가 다시 뛰기 시작하는 순간이다." : "하늘이가 멈춰 있는 동안이다."}`,
        );
      } else {
        stages.add("재출발 뒤");
        time = end + (length - remaining) / diff;
        steps.push(
          `재출발할 때도 하늘이가 $${gap}-${y * rest}=${remaining}>0$만큼 앞섰다. 다시 간격이 커져 한 바퀴가 되는 $${end}+(${length}-${remaining})\\div ${diff}=${time}$분에 처음 만난다.`,
        );
      }
    }
    if ([time >= limit, time <= limit, time > limit][test])
      valid.push([j, x, y, time]);
    return steps;
  });
  const answer = tuples(valid);
  const [j, x, y, w] = valid[0];
  return {
    parameters: { length, t, h, start, rest, same, n, test, limit },
    branch: [...stages].sort().join(" · "),
    content: `둘레가 $${length}\\,\\mathrm{m}$인 원형 길에서 하늘이와 지우가 세 번 모두 같은 지점에서 동시에 출발한다. ${rule}. ${count}. 첫째 실험에서는 ${same ? "반대" : "같은"} 방향으로 쉬지 않고 달려 출발 후 $${t}$분에 처음 만났다. 둘째 실험에서는 ${same ? "같은" : "반대"} 방향으로 쉬지 않고 달렸고 출발 후 $${h}$분에 만난 것이 ${choice}였다. 셋째 실험에서는 같은 방향으로 달리되 하늘이만 출발 후 $${start}$분부터 $${rest}$분 동안 멈췄다가 다시 달렸다. 셋째 실험에서 출발부터 첫 만남까지 $${limit}$분 ${times[test]} 걸렸다. ${ask}.`,
    answer,
    steps: [
      `거리와 시간의 단위는 각각 미터와 분이다. 두 분속을 하늘이부터 $x$, $y$로 놓으면 $x>y>0$이다. 쉬지 않고 달릴 때 반대 방향이면 두 거리의 합이, 같은 방향이면 두 거리의 차가 한 바퀴씩 늘 때마다 한 번 만난다.`,
      `첫째 실험에서는 $${same ? "x+y" : "x-y"}=${length}\\div ${t}=${fixed}$이다. 둘째 실험에서 $j$번째 만났다면 $${h}(${same ? "x-y" : "x+y"})=${length}j$이다.`,
      `셋째 실험에서는 하늘이가 간 거리에서 지우가 간 거리를 뺀 값을 살핀다. 처음에는 분당 $x-y$만큼 증가한다. 멈추기 전에 이 값이 $${length}$에 도달하면 그때가 첫 만남이다.`,
      `정지할 때까지 만나지 않았다면 정지 중에는 분당 $y$만큼 줄어 처음 $0$이 될 때 만난다. 재출발 순간까지 양수로 남으면 그 뒤 다시 늘어 $${length}$가 될 때 처음 만난다.`,
      ...checks,
      `순번별로 얻은 두 속력은 모두 양의 정수이고 하늘이가 더 빠르다. 첫 만남이 $${limit}$분과 같을 때는 ${test === 2 ? "제외한다" : "포함한다"}.`,
      `첫 만남까지 $${limit}$분 ${times[test]} 걸린 경우만 남기면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 바퀴마다 만나는 원리로 $${same ? "x+y" : "x-y"}=${fixed}$와 $${h}(${same ? "x-y" : "x+y"})=${length}j$를 세웠다.`,
        `첫째 실험에서 $${t}$분에 해당하는 속력의 ${same ? "합" : "차"} $${fixed}$를 구했다.`,
        `둘째 실험에서 연속된 만남 사이가 $${h}\\div j$분임을 이용해 두 식을 세웠다.`,
        `출발을 첫 만남으로 세어 $${length}j$ 대신 $${length}(j-1)$을 사용했다.`,
      ),
      mark(
        `순번 $2$부터 $${n + 1}$까지 각각 연립하여 분속의 후보 $${n}$쌍을 구하고 빠르기와 정수 조건을 확인했다.`,
        `$j=${j}$에서 두 분속 $${x}$와 $${y}$를 구했다.`,
        `첫째 식에서 한 분속을 정리하여 $${h}$분에 해당하는 둘째 식에 대입하고 가능한 순번을 모두 조사했다.`,
        `$j=${j}$에서 속력의 합 $${x + y}$를 그대로 하늘이의 분속으로 삼았다.`,
      ),
      mark(
        `처음 $${start}$분간의 거리 차를 둘레와 비교하고 정지 중에는 지우의 이동량 $${rest}y$로 첫 만남이 있는지 판정했다.`,
        `하늘이가 멈출 때까지의 거리 차를 $${start}(x-y)$로 계산했다.`,
        `처음부터 $${end}$분까지 두 누적 거리의 차를 구간별로 적어 처음 한 바퀴 또는 다시 영이 되는 때를 찾았다.`,
        `하늘이가 멈춘 $${rest}$분 동안에도 간격이 계속 늘어난다고 보았다.`,
      ),
      mark(
        `필요한 경우 재출발 뒤 남은 간격을 반영해 첫 만남 시간을 구하고 $${limit}$분 ${times[test]} 조건으로 $${valid.length}$가지를 남겼다.`,
        `순번 $${j}$의 경우 셋째 실험의 첫 만남 시간이 $${w}$분임을 구했다.`,
        `거리 차가 처음 $${length}$ 또는 다시 $0$에 도달하는 시각들을 시간 순으로 비교해 제한을 적용했다.`,
        `정확히 $${limit}$분 걸린 경우를 ${test === 2 ? "포함했다" : "제외했다"}.`,
      ),
    ],
  };
}

export const trackPause = advanced({
  id: "reasoning-m2-systems-track-pause",
  section: rates,
  title: "원형 길에서 멈춘 시간과 첫 만남",
  insight:
    "만난 횟수에 따라 달라지는 두 속력을 복원하고 누가 누구를 따라잡는지 구간별로 판단해야 한다. 멈춘 사이에 처음 만났다면 다시 출발한 뒤의 만남은 답이 될 수 없다.",
  cases: records.map(make),
  solve(content, figure) {
    const [[L], , , [dir, T], [other, H, which], [S, R], [W, op]] = read(
      content,
      figure,
      /둘레가 \$([1-9]\d{2,3})\\,\\mathrm\{m\}\$인 원형 길에서 하늘이와 지우가 세 번 모두 같은 지점에서 동시에 출발한다/,
      rule,
      count,
      /첫째 실험에서는 (반대|같은) 방향으로 쉬지 않고 달려 출발 후 \$([1-9]\d?)\$분에 처음 만났다/,
      /둘째 실험에서는 (반대|같은) 방향으로 쉬지 않고 달렸고 출발 후 \$([1-9]\d?)\$분에 만난 것이 (두 번째 또는 세 번째|두 번째, 세 번째 또는 네 번째)였다/,
      /셋째 실험에서는 같은 방향으로 달리되 하늘이만 출발 후 \$([1-9]\d?)\$분부터 \$([1-9]\d?)\$분 동안 멈췄다가 다시 달렸다/,
      /셋째 실험에서 출발부터 첫 만남까지 \$([1-9]\d?)\$분 (이상|이하|초과) 걸렸다/,
      ask,
    );
    const [l, t, h, s, r, w] = [L, T, H, S, R, W].map(Number);
    requireData(dir !== other && l % t === 0);
    const max = which.includes("네 번째") ? 4 : 3;
    const answers: number[][] = [];
    // Bound the faster speed by the opposite-direction record. Enumerate
    // laps from the distances run, then test the three possible meetings.
    for (let x = 1; x < (dir === "반대" ? l / t : (max * l) / h); x++) {
      const y = dir === "반대" ? l / t - x : x - l / t;
      if (y <= 0 || y >= x) continue;
      const j = (h * (other === "반대" ? x + y : x - y)) / l;
      if (!Number.isInteger(j) || j < 2 || j > max) continue;
      const first = l / (x - y),
        catchUp = (s * x) / y,
        pass = (l + r * x) / (x - y);
      const moment = Math.min(
        first <= s ? first : Infinity,
        catchUp <= s + r ? catchUp : Infinity,
        pass >= s + r ? pass : Infinity,
      );
      if (
        op === "이상" ? moment >= w : op === "이하" ? moment <= w : moment > w
      )
        answers.push([j, x, y, moment]);
    }
    requireData(answers.length);
    return tuples(answers.sort(([i], [j]) => i - j));
  },
});
