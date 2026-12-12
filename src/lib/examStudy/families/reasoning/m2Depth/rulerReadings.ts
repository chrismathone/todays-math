import { tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { coefficient, ratio, readNumbers } from "./shared";

// Four time/length pairs. A ruler may have been used once, twice or three
// times. The readings can fall even when the actual length always rises.
const traces = [
  [1, 42, 3, 46, 5, 58, 7, 62],
  [2, 45, 4, 53, 6, 49, 9, 73],
  [3, 50, 5, 58, 9, 62, 11, 70],
  [4, 63, 6, 73, 10, 105, 13, 135],
  [1, 34, 3, 40, 9, 82, 11, 88],
  [1, 44, 3, 42, 6, 54, 11, 74],
  [4, 64, 7, 88, 9, 94, 12, 118],
  [3, 56, 5, 72, 11, 96, 15, 128],
  [2, 52, 5, 58, 9, 94, 12, 100],
  [1, 43, 5, 63, 7, 67, 9, 83],
  [4, 50, 7, 62, 13, 68, 16, 80],
  [3, 60, 7, 72, 10, 102, 13, 108],
  [2, 50, 7, 65, 9, 85, 14, 100],
  [4, 39, 6, 41, 8, 47, 13, 62],
  [4, 62, 9, 67, 13, 107, 18, 112],
  [2, 38, 5, 44, 8, 74, 12, 86],
] as const;

function make([
  a,
  u,
  b,
  v,
  c,
  w,
  d,
  z,
]: (typeof traces)[number]): ReasoningCase {
  const times = [a, b, c, d],
    readings = [u, v, w, z];
  // At least one same-ruler pair among the first three observations.
  const trials = [
    [0, 1],
    [0, 2],
    [1, 2],
  ].map(([i, j]) => {
    const m = (readings[j] - readings[i]) / (times[j] - times[i]);
    const formula = `\\frac{${readings[j]}-${readings[i]}}{${times[j]}-${times[i]}}=${m}`;
    const zeroes = times.map((t, k) => readings[k] - m * t);
    const levels = [...new Set(zeroes)].sort((l, r) => l - r);
    const [lo, hi] = levels;
    const start = (lo + hi) / 2,
      error = (hi - lo) / 2;
    const works = m > 0 && levels.length === 2 && start > 0;
    const once = zeroes.filter((t) => t === lo).length !== 2;
    const working =
      m <= 0
        ? `$m=${m}$이면 시간이 지나도 길이가 늘어나지 않으므로 제외한다.`
        : `$m=${m}$이면 네 기록에서 ${zeroes.map((value, k) => `$${readings[k]}-${m}\\times${times[k]}=${value}$`).join(", ")}이다. ${works ? `서로 다른 값이 $${lo}$, $${hi}$ 두 개이다.` : "서로 다른 값이 세 개 이상이므로 두 자로 설명할 수 없다."}`;
    return { m, start, error, working, formula, works, once, lo, hi };
  });
  const possible = trials.filter((t) => t.works).sort((l, r) => l.m - r.m);
  const rejected = trials.find((t) => !t.works);
  if (
    !rejected ||
    !possible.length ||
    new Set(trials.map((t) => t.m)).size !== 3
  )
    throw new Error("기울기 후보와 두 자의 기록을 확인하세요.");
  const answer = tuples(possible.map((t) => [t.start, t.m, t.error]));
  return {
    parameters: { a, u, b, v, c, w, d, z },
    branch:
      possible.length === 2
        ? "two-rates"
        : possible[0].once
          ? "three-on-one"
          : "two-each",
    content: `매분 일정한 길이씩 늘어나는 띠를 자 두 개로 재었다. 한 자는 실제보다 늘 같은 길이만큼 길게, 다른 자는 그만큼 짧게 잰다. 어느 자를 썼는지 적은 부분이 지워지고 (시작 후 지난 시간, 잰 길이)의 기록 $(${a},${u})$, $(${b},${v})$, $(${c},${w})$, $(${d},${z})$만 남았다. 시간의 단위는 분, 길이의 단위는 mm이다. 가능한 (처음 길이, 매분 늘어나는 길이, 자 한 개의 오차 크기)를 모두 구하고 빠진 것이 없음을 설명하시오.`,
    answer,
    steps: [
      `같은 자로 잰 두 길이를 빼면 자의 오차가 사라진다. 처음 세 번의 측정에 쓸 수 있는 자는 두 개뿐이므로 세 기록 중 적어도 두 개는 같은 자로 잰 것이다.`,
      `매분 늘어나는 길이를 $m$으로 놓는다. 같은 자로 쟀을 수 있는 두 시각의 짝은 $(${a},${b})$, $(${a},${c})$, $(${b},${c})$이다. 잰 길이의 차를 시간 차로 나누면 차례로 ${trials.map((t) => `$${t.formula}$`).join(", ")}이다.`,
      `처음 길이를 $s$, 오차의 크기를 $e$라 하면 $t$분 후 실제 길이는 $s+mt$이다. 따라서 잰 길이에서 $mt$를 빼면 어느 자를 썼는지에 따라 $s+e$ 또는 $s-e$만 남아야 한다.`,
      ...trials.map((t) => t.working),
      `두 값의 합은 $2s$, 큰 값에서 작은 값을 뺀 차는 $2e$이다. 따라서 합과 차를 각각 반으로 나누어 처음 길이와 오차의 크기를 구한다.`,
      ...possible.map(({ m, start, error, lo, hi }) => {
        const actual = times.map((t) => start + m * t);
        const checks = actual.map(
          (length, i) =>
            `$${length}${readings[i] > length ? "+" : "-"}${error}=${readings[i]}$`,
        );
        return `$m=${m}$이면 $s=(${hi}+${lo})\\div2=${start}$, $e=(${hi}-${lo})\\div2=${error}$이다. $${start}+${coefficient(m)}t$에 네 시각을 넣은 실제 길이는 $${actual.join(",")}$이다. 자의 오차를 반영하면 ${checks.join(", ")}이므로 네 기록이 모두 맞는다.`;
      }),
      `처음 세 기록에서 얻은 후보를 모두 검사했고 남은 후보마다 처음 길이와 오차가 하나씩 정해진다. 따라서 가능한 세 수의 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `세 시각 $${a},${b},${c}$ 중 같은 자로 잰 두 시각이 있음을 보이고 기울기의 후보가 $${trials.map((t) => t.m).join(",")}$임을 구했다.`,
        partial: `같은 자의 오차가 상쇄됨을 이용해 $${a}$분과 $${b}$분에서 $${trials[0].formula}$를 구했다.`,
        alternative: `$${a}$분에 쓴 자를 기준으로 $${b}$분, $${c}$분, $${d}$분에 같은 자를 썼는지 나누어 같은 자를 쓴 기록끼리 증가량을 비교했다.`,
        error: `$${a}$분에 잰 $${u}$ mm와 $${b}$분에 잰 $${v}$ mm는 반드시 같은 자를 쓴 결과라고 단정했다.`,
      },
      {
        full: `후보마다 잰 길이에서 $mt$를 빼고 서로 다른 값이 정확히 두 개인지와 길이가 증가하는지 확인하여 $m=${rejected.m}$ 등을 걸러냈다.`,
        partial: `$m=${possible[0].m}$에서 자에 따라 $${possible[0].lo}$, $${possible[0].hi}$가 남음을 확인했다.`,
        alternative: `기울기가 $${possible[0].m}$인 두 식을 세워 두 절편이 $${possible[0].lo}$, $${possible[0].hi}$일 때 네 기록을 모두 설명할 수 있음을 보이고 다른 기울기도 같은 방식으로 조사했다.`,
        error: `앞의 세 기록으로 정한 기울기가 $${d}$분의 길이 $${z}$ mm까지 자동으로 설명한다고 보았다.`,
      },
      {
        full: `두 자의 오차 크기가 같음을 이용해 두 값의 평균과 차의 절반을 계산하고 가능한 짝이 ${answer}임을 확인했다.`,
        partial: `$m=${possible[0].m}$인 경우 두 자로 잰 길이의 차 $${2 * possible[0].error}$ mm에서 오차 한 개의 크기를 구했다.`,
        alternative: `각 기록을 오차만큼 반대로 고쳐 실제 길이를 복원하고 첫 시각 $${a}$분에서 $${a}$분 동안 늘어난 양을 빼서 처음 길이를 구했다.`,
        error: `같은 시각에 두 자로 잰 값의 차 $${2 * possible[0].error}$ mm를 한 자의 오차로 보았다.`,
      },
    ],
  };
}

export const rulerReadings: ReasoningFamily = {
  id: "reasoning-m2-ruler-readings",
  grade: "중2",
  section: "일차함수의 활용(온도, 길이)",
  title: "어느 자로 쟀는지 지워진 네 번의 길이 기록",
  difficulty: "심화상",
  insight:
    "한 자를 몇 번 썼는지 몰라도 처음 세 기록에 같은 자를 쓴 짝이 있다. 그 짝으로 얻은 기울기마다 네 기록에서 처음 길이를 거슬러 구해 두 종류의 오차로 설명되는지 판단해야 한다.",
  cases: traces.map(make),
  solve(content, figure) {
    const input = readNumbers(
      content,
      figure,
      /^매분 일정한 길이씩 늘어나는 띠를 자 두 개로 재었다\. 한 자는 실제보다 늘 같은 길이만큼 길게, 다른 자는 그만큼 짧게 잰다\. 어느 자를 썼는지 적은 부분이 지워지고 \(시작 후 지난 시간, 잰 길이\)의 기록 \$\((\d+),(\d+)\)\$, \$\((\d+),(\d+)\)\$, \$\((\d+),(\d+)\)\$, \$\((\d+),(\d+)\)\$만 남았다\. 시간의 단위는 분, 길이의 단위는 mm이다\. 가능한 \(처음 길이, 매분 늘어나는 길이, 자 한 개의 오차 크기\)를 모두 구하고 빠진 것이 없음을 설명하시오\.$/,
    );
    const t = [input[0], input[2], input[4], input[6]],
      y = [input[1], input[3], input[5], input[7]];
    if (t.some((time, i) => i > 0 && time <= t[i - 1]))
      throw new Error("측정 시각을 확인하세요.");
    const found = [];
    // Label rulers relative to the first measurement. At a switched reading
    // the increment is m*dt - E, where E is twice the signed first error.
    for (let mask = 1; mask < 8; mask++) {
      const switched = [0, mask & 1, (mask >> 1) & 1, (mask >> 2) & 1];
      const j = switched.indexOf(1),
        k = j === 1 ? 2 : 1;
      const dt = t[k] - t[0] - (t[j] - t[0]) * switched[k];
      const span = Math.abs(dt);
      const m = Math.sign(dt) * (y[k] - y[0] - (y[j] - y[0]) * switched[k]);
      if (m <= 0) continue;
      const error = m * (t[j] - t[0]) - span * (y[j] - y[0]);
      const origin = 2 * (span * y[0] - m * t[0]) - error;
      if (origin <= 0 || !error) continue;
      if (
        y.some(
          (value, i) =>
            2 * span * value !==
            origin + 2 * m * t[i] + (1 - 2 * switched[i]) * error,
        )
      )
        continue;
      found.push({
        m,
        span,
        text: `$(${ratio(origin, 2 * span)},${ratio(m, span)},${ratio(Math.abs(error), 2 * span)})$`,
      });
    }
    if (!found.length) throw new Error("네 기록을 설명할 두 자가 없습니다.");
    return found
      .sort((l, r) => l.m * r.span - r.m * l.span)
      .map((r) => r.text)
      .join(", ");
  },
};
