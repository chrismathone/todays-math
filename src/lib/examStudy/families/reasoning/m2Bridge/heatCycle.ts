import type { ReasoningCase } from "../types";
import {
  coefficient,
  lengthSection,
  mark,
  medium,
  ratio,
  read,
} from "./common";

// Only two observations on the rising part, the cooling rule, end record
// and threshold are printed. Neither the peak nor its time is given.
const runs = [
  [2, 25, 5, 34, "직접", 2, 13, "온도", 38, 31],
  [1, 30, 4, 36, "직접", 3, 16, "처음", 8, 26],
  [2, 24, 4, 32, "직접", 3, 16, "뒤 기록", 6, 44],
  [1, 22, 6, 32, "배수", 2, 13, "온도", 28, 28],
  [2, 36, 5, 45, "배수", 2, 16, "처음", 15, 27],
  [1, 20, 3, 24, "배수", 3, 17, "뒤 기록", 4, 34],
  [1, 28, 3, 36, "분할", 2, 14, "온도", 44, 40],
  [2, 46, 4, 54, "분할", 2, 24, "처음", 6, 38],
  [1, 23, 4, 41, "분할", 3, 17, "뒤 기록", 6, 53],
  [2, 32, 7, 57, "차이", 2, 14, "온도", 52, 42],
  [1, 38, 3, 48, "차이", 1, 18, "처음", 18, 23],
  [3, 26, 6, 38, "차이", 2, 19, "뒤 기록", 4, 46],
] as const;

const intro = "물을 가열하다가 곧바로 냉각하여 실험을 마쳤다";
const rule =
  "온도는 가열하는 동안에는 일정한 빠르기로 오르고 냉각하는 동안에는 일정한 빠르기로 내렸다";
const ask =
  "가열을 시작한 뒤 몇 분 만에 최고 온도에 이르렀는지와 최고 온도를 구하시오";

function make([
  a,
  u,
  b,
  v,
  cooling,
  k,
  total,
  reference,
  value,
  h,
]: (typeof runs)[number]): ReasoningCase {
  const rise = (v - u) / (b - a),
    start = u - rise * a;
  const [condition, drop, calc] = {
    직접: [
      `냉각하면 매분 $${k}$도씩 내려간다`,
      k,
      `문제에서 매분 $${k}$도씩 내려간다고 주어졌다`,
    ],
    배수: [
      `냉각할 때 매분 내리는 온도는 가열할 때 매분 오르는 온도의 $${k}$배이다`,
      rise * k,
      `매분 내리는 온도는 $${rise}\\times${k}=${rise * k}$도이다`,
    ],
    분할: [
      `냉각할 때 $${k}$분 동안 내리는 온도와 가열할 때 $1$분 동안 오르는 온도가 같다`,
      rise / k,
      `매분 내리는 온도는 $${rise}\\div${k}=${rise / k}$도이다`,
    ],
    차이: [
      `냉각할 때 매분 내리는 온도는 가열할 때 매분 오르는 온도보다 $${k}$도 작다`,
      rise - k,
      `매분 내리는 온도는 $${rise}-${k}=${rise - k}$도이다`,
    ],
  }[cooling] as [string, number, string];
  const end =
    reference === "온도"
      ? value
      : reference === "처음"
        ? start - value
        : v + value;
  const final =
    reference === "온도"
      ? `$${value}$도였다`
      : reference === "처음"
        ? `실험을 시작할 때보다 $${value}$도 낮았다`
        : `시작 후 $${b}$분일 때보다 $${value}$도 높았다`;
  const target =
    reference === "온도"
      ? String(end)
      : reference === "처음"
        ? `${start}-${value}=${end}`
        : `${v}+${value}=${end}`;
  const numerator = end - start + drop * total,
    t = numerator / (rise + drop);
  const peak = start + rise * t;
  const begin = h <= start ? 0 : (h - start) / rise;
  const finish = h <= end ? total : t + (peak - h) / drop;
  const answer = `시작 후 $${t}$분, 최고 $${peak}$도, 기준 온도 이상인 시간 $${finish - begin}$분`;
  return {
    parameters: { a, u, b, v, cooling, k, total, reference, value, h },
    branch:
      h <= start
        ? "냉각 중에만 기준 아래로 내려감"
        : h <= end
          ? "가열 중에 올라서 끝까지 유지"
          : "오를 때와 내릴 때 두 번 통과",
    content: `${intro}. ${rule}. 가열을 시작한 지 $${a}$분과 $${b}$분일 때 가열 중이었고 온도는 각각 $${u}$도와 $${v}$도였다. ${condition}. 시작 후 $${total}$분에 실험을 마칠 때 온도는 ${final}. ${ask}. 실험 중 온도가 $${h}$도 이상이었던 시간도 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가열을 멈춘 순간까지는 온도가 오르고 그 뒤에는 내려가므로 그 순간에 온도가 가장 높다. 먼저 가열 중의 두 기록으로 처음 온도를 거슬러 구한다.`,
      `매분 오르는 온도는 $\\frac{${v}-${u}}{${b}-${a}}=\\frac{${v - u}}{${b - a}}=${rise}$도이다. 처음 온도는 $${u}-${rise}\\times${a}=${start}$도이다. 실제로 시작 후 $${b}$분에는 $${start}+${rise}\\times${b}=${v}$도이다.`,
      `${calc}. 실험을 마칠 때 온도는 $${target}$도이다. 가열 시간이 $t$분이면 남은 $${total}-t$분 동안 냉각한다.`,
      `온도가 오른 만큼 더하고 내린 만큼 빼면 $${start}+${coefficient(rise)}t-${coefficient(drop)}(${total}-t)=${end}$이다. 괄호를 풀면 $${start}+${coefficient(rise)}t-${drop * total}+${coefficient(drop)}t=${end}$이므로 $${rise + drop}t=${end}-${start}+${drop * total}=${numerator}$이다.`,
      `따라서 $t=${numerator}\\div${rise + drop}=${t}$이다. $${b}<${t}<${total}$이므로 두 기록은 모두 가열 중에 얻었다. 최고 온도는 $${start}+${rise}\\times${t}=${peak}$도이고, 남은 $${total}-${t}=${total - t}$분 동안 식히면 $${peak}-${drop}\\times${total - t}=${end}$도로 마지막 기록과 일치한다.`,
      h <= start
        ? `처음부터 $${start}${h === start ? "=" : " > "}${h}$이고 가열 중에는 계속 오르므로 실험을 시작한 순간부터 기준 온도 이상이다.`
        : `처음 온도가 $${start}$도이고 $${start}<${h}<${peak}$이므로 가열 중에 처음 기준에 이른다. 그 시각은 시작 후 $(${h}-${start})\\div${rise}=${begin}$분이다. 실제로 $${start}+${rise}\\times${begin}=${h}$이다.`,
      h <= end
        ? `냉각을 마쳐도 $${end}${h === end ? "=" : " > "}${h}$이므로 시작 후 $${total}$분까지 내내 기준 온도 이상이다.`
        : `$${end}<${h}<${peak}$이므로 냉각 중에 기준까지 내려온다. 냉각 시작 후 $(${peak}-${h})\\div${drop}=${finish - t}$분, 즉 실험 시작 후 $${t}+${finish - t}=${finish}$분이다. 이때 $${peak}-${drop}\\times${finish - t}=${h}$이고 그 뒤에는 기준보다 낮다.`,
      `오를 때와 내릴 때 각각 같은 온도를 두 번 지나지 않는다. 기준 온도 이상인 시간은 $${finish}-${begin}=${finish - begin}$분이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가열 중 매분 $${rise}$도씩 올라 처음 온도가 $${start}$도임을 구하고 냉각 중에는 매분 $${drop}$도씩 내림을 적용했다.`,
        `두 시각 사이의 $${b - a}$분 동안 $${v - u}$도 오른 것으로 기울기를 구했다.`,
        `첫 기록을 기준으로 가열 중의 온도를 $${u}+${coefficient(rise)}(t-${a})$로 나타내고 냉각 중의 온도를 끝에서부터 거꾸로 나타냈다.`,
        `시작 후 $${a}$분일 때의 $${u}$도를 시작 온도로 보았다.`,
      ),
      mark(
        `냉각 시간을 $${total}-t$분으로 놓고 마지막 온도 $${end}$도에 맞는 시각 $${t}$분과 최고 온도 $${peak}$도를 구해 검산했다.`,
        `가열을 멈출 때의 온도를 $${start}+${coefficient(rise)}t$로 나타냈다.`,
        `계속 가열했다면 $${start + rise * total}$도가 되는데 냉각으로 바꾼 $1$분마다 $${rise + drop}$도씩 낮아짐을 이용했다.`,
        `가열한 시간을 빼지 않고 $${total}$분 내내 냉각한 것으로 계산했다.`,
      ),
      mark(
        `기준 $${h}$도와 처음 및 끝의 온도를 비교하여 시작 후 $${begin}$분부터 $${finish}$분까지임을 양쪽에서 확인했다.`,
        `기준 이상인 구간의 ${h <= start ? "끝" : "시작"}이 시작 후 $${h <= start ? finish : begin}$분임을 구했다.`,
        `가열 중 기준에 못 미친 $${begin}$분과 냉각 중 못 미친 $${total - finish}$분을 전체 $${total}$분에서 뺐다.`,
        h <= start
          ? `처음부터 $${h}$도 이상인데도 가열한 $${t}$분을 제외했다.`
          : h <= end
            ? `마칠 때도 $${h}$도 이상인데 냉각한 $${total - t}$분을 제외했다.`
            : `냉각할 때 기준에 이를 때까지의 $${finish - t}$분을 실험 시작부터 지난 시간으로 보았다.`,
      ),
    ],
  };
}

export const heatCycle = medium({
  id: "reasoning-m2-bridge-heat-cycle",
  section: lengthSection,
  title: "가열을 멈춘 시각과 기준 온도 이상인 시간",
  insight:
    "가열을 $1$분 더 하면 냉각 시간은 $1$분 줄어든다. 두 기록으로 처음 온도를 복원하고, 처음과 끝의 온도를 기준과 각각 비교해야 실험 중 실제로 해당하는 시간만 셀 수 있다.",
  cases: runs.map(make),
  solve(content, figure) {
    const [, , record, [how], [duration, final], , [threshold]] = read(
      content,
      figure,
      intro,
      rule,
      /가열을 시작한 지 \$([1-9]\d?)\$분과 \$([1-9]\d?)\$분일 때 가열 중이었고 온도는 각각 \$([1-9]\d?)\$도와 \$([1-9]\d?)\$도였다/,
      /(냉각하면 매분 \$[1-9]\$도씩 내려간다|냉각할 때 매분 내리는 온도는 가열할 때 매분 오르는 온도의 \$[2-9]\$배이다|냉각할 때 \$[2-9]\$분 동안 내리는 온도와 가열할 때 \$1\$분 동안 오르는 온도가 같다|냉각할 때 매분 내리는 온도는 가열할 때 매분 오르는 온도보다 \$[1-9]\$도 작다)/,
      /시작 후 \$([1-9]\d?)\$분에 실험을 마칠 때 온도는 (\$[1-9]\d?\$도였다|실험을 시작할 때보다 \$[1-9]\d?\$도 낮았다|시작 후 \$[1-9]\d?\$분일 때보다 \$[1-9]\d?\$도 높았다)/,
      ask,
      /실험 중 온도가 \$([1-9]\d?)\$도 이상이었던 시간도 구하고 그 이유를 설명하시오/,
    );
    const [a, b, u, v] = record.map(Number),
      k = Number(how.match(/\d+/)![0]),
      n = Number(duration);
    if (b <= a || b >= n || v <= u)
      throw Error("가열 중의 두 기록이 맞지 않습니다.");
    const [r, s] = final.match(/\d+/g)!.map(Number);
    if (s && r !== b) throw Error("비교하는 시각이 뒤 기록과 다릅니다.");
    // Scale temperatures to whole units, then work from durations on
    // either side of the peak: (P-start)/up + (P-end)/down = n.
    const part = how.includes("동안") ? k : 1;
    const d = (b - a) * part,
      up = (v - u) * part;
    const down = how.includes("냉각하면")
      ? d * k
      : how.includes("작다")
        ? up - d * k
        : how.includes("배")
          ? up * k
          : v - u;
    const start = d * u - a * up,
      end = s ? d * (v + s) : final.includes("낮았다") ? start - r * d : r * d;
    if (down <= 0) throw Error("온도가 내려가야 합니다.");
    const scale = up + down,
      peak = n * up * down + start * down + end * up;
    const when = peak - start * scale,
      h = Number(threshold) * d;
    if (when <= b * up * scale || when >= n * up * scale || h * scale > peak)
      throw Error("전환 시각이나 기준 온도를 확인하세요.");
    // Remove only the colder parts at the two ends.
    const kept =
      n * up * down - Math.max(0, h - start) * down - Math.max(0, h - end) * up;
    return `시작 후 $${ratio(when, up * scale)}$분, 최고 $${ratio(peak, d * scale)}$도, 기준 온도 이상인 시간 $${ratio(kept, up * down)}$분`;
  },
});
