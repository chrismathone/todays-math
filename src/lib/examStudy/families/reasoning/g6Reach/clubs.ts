import type { ReasoningCase, ReasoningFamily } from "../types";
import { printed } from "../g6Depth/print";
import { cm } from "../g6Depth/measures";
import { readPrompt, requireResults, tuples } from "../upper/shared";

type Camp = [
  students: number,
  len1: number,
  sea1: number,
  woods1: number,
  len2: number,
  sea2: number,
  woods2: number,
];
const groups: Camp[] = [
  [84, 42, 3, 10, 21, 7, 3],
  [72, 24, 2, 12, 18, 5, 3],
  [72, 18, 3, 6, 24, 5, 2],
  [72, 24, 7, 12, 12, 5, 4],
  [60, 30, 4, 10, 15, 5, 6],
  [48, 24, 9, 4, 12, 3, 4],
  [48, 12, 5, 3, 8, 4, 3],
  [90, 30, 6, 7, 45, 11, 14],
  [48, 16, 5, 7, 24, 5, 8],
  [60, 20, 10, 6, 12, 4, 3],
  [60, 15, 7, 6, 10, 3, 5],
  [72, 18, 7, 9, 36, 11, 10],
];
const names = ["바다반", "숲반", "별반"];
const prev = (i: number) => (i + 2) % 3;
const sum = (ns: number[]) => ns.reduce((s, n) => s + n, 0);
const reply = (least: number[], most: number[]) =>
  `가장 적을 때 $${sum(least)}$명 ${tuples([least])}, 가장 많을 때 $${sum(most)}$명 ${tuples([most])}`;

function transfer([
  students,
  len1,
  sea1,
  woods1,
  len2,
  sea2,
  woods2,
]: Camp): ReasoningCase {
  function read(when: string, length: number, a: number, b: number) {
    const rate = students / length,
      other = length - a - b;
    const lengths = [a, b, other];
    const counts = lengths.map((x) => x * rate);
    const work = lengths
      .map((x, i) => `${names[i]} $${x}\\times${rate}=${counts[i]}$명`)
      .join(", ");
    return {
      counts,
      text: `${when} 띠에서는 ${cm(1)}가 $${students}\\div${length}=${rate}$명을 나타낸다. 별반은 나머지 ${cm(`${length}-${a}-${b}=${other}`)}를 차지한다. 따라서 ${work}이다.`,
    };
  }
  const before = read("처음", len1, sea1, woods1),
    after = read("나중", len2, sea2, woods2);
  const initial = before.counts,
    final = after.counts;
  const diff = initial.map((v, i) => v - final[i]);
  // The three outgoing counts differ by the observed losses. Translate
  // them together until the smallest is zero, then until one club empties.
  const offsets = [0, diff[1], diff[1] + diff[2]];
  const least = offsets.map((n) => n - Math.min(...offsets));
  const order = [0, 1, 2].sort((i, j) => least[i] - least[j]);
  const [low, mid, high] = order;
  const remaining = initial.map((v, i) => v - least[i]);
  const extra = Math.min(...remaining);
  const most = least.map((n) => n + extra);
  const limit = remaining.indexOf(extra);
  const answer = reply(least, most);
  const explain = names.map((name, i) => {
    const a = initial[i],
      b = final[i],
      more = diff[i] > 0 ? i : prev(i),
      less = diff[i] > 0 ? prev(i) : i;
    return `${name}은 $${Math.max(a, b)}-${Math.min(a, b)}=${Math.abs(diff[i])}$명 ${diff[i] > 0 ? "줄었" : "늘었"}으므로 ${names[more]}에서 나간 수가 ${names[less]}에서 나간 수보다 $${Math.abs(diff[i])}$명 많다.`;
  });
  const verify = (out: number[]) =>
    names
      .map(
        (name, i) =>
          `${name} $${initial[i]}-${out[i]}+${out[prev(i)]}=${final[i]}$명`,
      )
      .join(", ");
  const spare = names
    .map((name, i) => `${name} $${initial[i]}-${least[i]}=${remaining[i]}$명`)
    .join(", ");
  return printed({
    parameters: {
      students,
      first: [len1, sea1, woods1],
      second: [len2, sea2, woods2],
    },
    branch: `${names[low]}에서 나가는 수가 가장 적음`,
    content: `캠프 참가자 $${students}$명이 각자 바다반, 숲반, 별반 중 한 반을 골랐다. 처음 띠그래프는 전체 길이가 ${cm(len1)}이고 바다반은 ${cm(sea1)}, 숲반은 ${cm(woods1)}이다. 반을 바꿀 기회를 한 번 준 뒤 같은 참가자로 그린 띠그래프는 전체 길이가 ${cm(len2)}이고 바다반은 ${cm(sea2)}, 숲반은 ${cm(woods2)}이다.\n\n처음 반에 그대로 있거나 바다반에서 숲반으로, 숲반에서 별반으로, 별반에서 바다반으로만 바꿀 수 있다. 반을 바꾼 사람이 가장 적을 때와 가장 많을 때 각각 몇 명인지 구하시오. 두 경우에 바다반, 숲반, 별반에서 나간 인원을 이 순서로 쓰고 그 까닭을 설명하시오.`,
    answer,
    steps: [
      `두 띠의 길이가 달라도 처음부터 끝까지가 각각 $${students}$명 전부를 나타낸다. 같은 길이가 나타내는 인원은 두 띠에서 다르므로 반별 인원으로 고쳐서 비교한다.`,
      before.text,
      after.text,
      `한 반의 나중 인원은 처음 인원에서 나간 수를 빼고 들어온 수를 더한 값이다. 들어온 수는 반을 바꿀 수 있는 순서에서 바로 앞 반에서 나간 수와 같다. 바다반으로 들어오는 사람은 별반에서 나간 사람이다. 따라서 한 반의 인원 변화로 두 반에서 나간 수의 차를 알 수 있다.`,
      ...explain,
      `나간 수가 가장 적은 곳은 ${names[low]}이다. 이 반보다 ${names[mid]}에서 $${least[mid]}$명, ${names[high]}에서 $${least[high]}$명 더 나가야 한다. ${names[low]}에서 나간 수가 $0$명이면 세 반에서 나간 수는 문제의 순서로 ${tuples([least])}이다. 한 명이라도 더 나가면 다른 두 반에서도 그만큼씩 더 나가야 차가 유지된다.`,
      `아무도 나가지 않는 반에서 이보다 적게 내보낼 수는 없다. 이때 옮긴 사람은 $${least.join("+")}=${sum(least)}$명이다. 각 반에서 정한 인원만큼 보내면 나중 인원은 ${verify(least)}으로 모두 맞는다.`,
      `세 반에서 한 명씩 더 보내면 각 반마다 나간 수와 들어온 수가 한 명씩 늘어 반별 인원은 그대로이다. 이 방법을 되풀이해도 같다. 한 사람은 한 번만 옮길 수 있으므로 각 반에서 더 보낼 수 있는 인원은 처음부터 남아 있던 ${spare}이다.`,
      `세 수 중 가장 작은 수는 $${extra}$이므로 세 반에서 각각 $${extra}$명씩 더 보낼 수 있다. 이보다 한 명씩 더 보내려면 ${names[limit]}에서만 $${least[limit]}+${extra}+1=${initial[limit] + 1}$명이 나가야 하므로 처음의 $${initial[limit]}$명을 넘는다.`,
      `각각 더 보낸 결과는 ${least.map((n, i) => `$${n}+${extra}=${most[i]}$명`).join(", ")}이고 합은 $${most.join("+")}=${sum(most)}$명이다. 처음 학생 중에서 그만큼씩 골라 보내면 ${verify(most)}으로 나중 인원이 모두 맞는다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 전체 길이에서 각각 ${cm(1)}당 $${students / len1}$명과 $${students / len2}$명을 구하여 세 반의 인원이 처음에는 ${tuples([initial])}, 나중에는 ${tuples([final])}임을 밝힌다.`,
        partial: `처음 띠에서 별반의 길이 ${cm(len1 - sea1 - woods1)}를 찾아 인원을 구한다.`,
        alternative: `처음 띠에서는 $\\frac{${sea1}}{${len1}}$과 $\\frac{${woods1}}{${len1}}$을, 나중 띠에서는 $\\frac{${sea2}}{${len2}}$와 $\\frac{${woods2}}{${len2}}$를 $${students}$명에 곱하고 나머지 학생을 별반에 넣는다.`,
        error: `두 띠의 길이가 다른데도 나중 띠의 ${cm(1)}도 $${students / len1}$명을 나타낸다고 본다.`,
      },
      {
        full: `각 반에서 들어온 수와 나간 수의 차를 구하고 ${names[low]}보다 ${names[mid]}과 ${names[high]}에서 각각 $${least[mid]}$명, $${least[high]}$명이 더 나가야 함을 보인다.`,
        partial: `바다반의 인원 변화 $${Math.abs(diff[0])}$명이 별반과 바다반에서 나간 수의 차임을 설명한다.`,
        alternative: `처음 바다반의 $${initial[0]}$명 중 나간 수를 정한 뒤 세 반을 차례로 따라가며 다음 반에서 나간 수를 인원 변화에 맞추어 찾는다.`,
        error: `${names[high]}에서 나간 사람을 세면서 다른 반에서 들어온 사람은 고려하지 않는다.`,
      },
      {
        full: `${names[low]}에서 나간 수가 $0$명일 때 나간 인원이 ${tuples([least])}인 경우가 실제로 가능하며 더 적게 옮길 수 없음을 보인다.`,
        partial: `나간 인원이 ${tuples([least])}인 경우를 직접 구성한다.`,
        alternative: `세 반 모두 나간 사람이 있으면 한 명씩 원래 반에 남겨도 인원이 같아지므로 한 반에서 아무도 나가지 않을 때까지 줄인다.`,
        error: `세 반에서 한 명씩 더 보낸 $${sum(least) + 3}$명도 나중 인원이 맞으므로 가장 적다고 본다.`,
      },
      {
        full: `처음 학생 중 남은 수로 더 보낼 수 있는 한계를 $${extra}$명씩으로 정하고 ${tuples([most])}에서 $${sum(most)}$명이 실제로 옮길 수 있음을 검산한다.`,
        partial: `${names[limit]}에서 나갈 수 있는 사람은 처음의 $${initial[limit]}$명뿐이라고 밝힌다.`,
        alternative: `각 반의 원래 사람을 모두 내보내는 경우를 하나씩 가정해 다른 반도 나간 수의 차를 지킬 수 있는지 확인한다.`,
        error: `${names[limit]}에 새로 들어온 사람까지 다시 내보내도 된다고 보아 $${sum(most)}$명보다 큰 답을 낸다.`,
      },
    ],
  });
}

export const clubs: ReasoningFamily = {
  id: "reasoning-g6-reach-clubs",
  grade: "초6",
  difficulty: "심화상",
  section: "1-5-1 띠그래프",
  title: "캠프에서 반을 바꾼 학생들",
  insight:
    "길이가 다른 띠를 실제 인원으로 읽어 나간 수의 차를 찾고, 세 반에서 똑같은 수를 더 보내도 각 반의 나중 인원이 유지되는 범위를 증명해야 한다.",
  cases: groups.map(transfer),
  solve(content, figure) {
    const [n, l, a, b, k, c, d] = readPrompt(
      content,
      /^캠프 참가자 \$([1-9]\d{0,2})\$명이 각자 바다반, 숲반, 별반 중 한 반을 골랐다\. 처음 띠그래프는 전체 길이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이고 바다반은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 숲반은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\. 반을 바꿀 기회를 한 번 준 뒤 같은 참가자로 그린 띠그래프는 전체 길이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이고 바다반은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 숲반은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\.\n\n처음 반에 그대로 있거나 바다반에서 숲반으로, 숲반에서 별반으로, 별반에서 바다반으로만 바꿀 수 있다\. 반을 바꾼 사람이 가장 적을 때와 가장 많을 때 각각 몇 명인지 구하시오\. 두 경우에 바다반, 숲반, 별반에서 나간 인원을 이 순서로 쓰고 그 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    const x = (n * a) / l,
      y = (n * b) / l,
      z = n - x - y;
    if (
      ![x, y, z, (n * c) / k, (n * d) / k].every(
        (v) => v > 0 && Number.isInteger(v),
      ) ||
      c + d >= k
    )
      throw Error("인원을 나타내는 길이가 아닙니다.");
    // Pick the students who stay in the first two groups. Only one count of
    // returnees can complete the first bar of the second graph.
    const hits: number[][] = [];
    for (let sea = 0; sea <= x; sea++) {
      const fromStars = (n * c) / k - sea;
      if (fromStars < 0 || fromStars > z) continue;
      for (let woods = 0; woods <= y; woods++) {
        if ((x - sea + woods) * k === n * d)
          hits.push([x - sea, y - woods, fromStars]);
      }
    }
    requireResults(hits);
    hits.sort((a, b) => sum(a) - sum(b));
    return reply(hits[0], hits.at(-1)!);
  },
};
