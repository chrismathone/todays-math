import { eulReul, euroRo, waGwa, iGa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { tuples } from "../middle/shared";
import { read } from "./shared";

// First k, last k, step, and the sum still visible on the table.
const givens = [
  [1, 79, 2, 4],
  [4, 164, 5, 6],
  [9, 435, 6, 6],
  [1, 113, 8, 6],
  [25, 193, 3, 7],
  [9, 319, 5, 6],
  [16, 250, 6, 8],
  [36, 722, 7, 12],
  [1, 97, 3, 4],
  [36, 436, 5, 8],
  [4, 394, 6, 8],
  [4, 522, 7, 10],
  [64, 358, 3, 7],
  [16, 436, 5, 9],
  [25, 355, 6, 10],
  [9, 618, 7, 9],
] as const;

function make([
  first,
  last,
  step,
  target,
]: (typeof givens)[number]): ReasoningCase {
  const end = last + step,
    r = Math.sqrt(first),
    s = Math.sqrt(end);
  const gap = s - r - target;
  // If a block contributes gap, its two (integral) boundary roots
  // must differ by gap. Check BOTH squared indices against the printed step.
  const candidates = Array.from({ length: s - r - gap + 1 }, (_, i) => r + i);
  const starts = candidates.filter((u) => (u * u - first) % step === 0);
  const valid = starts.filter((u) => ((u + gap) ** 2 - first) % step === 0);
  const blocks = valid.map((u) => [u * u, (u + gap) ** 2 - step]);
  const answer = tuples(blocks);
  const head = valid.includes(r),
    tail = valid.includes(s - gap);
  const test = starts
    .map(
      (u) =>
        `$u=${u}$일 때 $${(u + gap) ** 2}-${first}=${(u + gap) ** 2 - first}$`,
    )
    .join(", ");
  const check = valid
    .map(
      (u, i) =>
        `${tuples([blocks[i]])}에서는 $\\sqrt{${blocks[i][1]}+${step}}-\\sqrt{${u * u}}=${u + gap}-${u}=${gap}$이다.`,
    )
    .join(" ");
  const bad = candidates.find((u) => !valid.includes(u))!;
  return {
    parameters: { first, last, step, target },
    branch: head
      ? tail
        ? "either-end"
        : "head-only"
      : tail
        ? "tail-only"
        : "interior",
    content: `$k$의 값을 $${first}$부터 $${last}$까지 $${step}$씩 늘려 가며 $\\frac{${step}}{\\sqrt{k}+\\sqrt{k+${step}}}$의 값을 카드에 하나씩 적고 그 순서대로 놓았다. 한 장 이상이 연달아 놓인 부분을 한 군데 골라 모두 빼냈더니 남은 카드에 적힌 수의 합이 $${target}$이다. 빼낸 첫 카드와 마지막 카드의 $k$를 순서쌍으로 모두 구하고, 다른 경우가 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `이웃한 두 카드의 분모에는 같은 근호가 들어 있다. 이 근호가 서로 없어지도록 분자와 분모에 $\\sqrt{k+${step}}-\\sqrt{k}$를 곱한다. 두 근호의 크기가 달라 곱하는 수는 $0$이 아니다.`,
      `분모를 풀면 $k+${step}-\\sqrt{k(k+${step})}+\\sqrt{k(k+${step})}-k=${step}$이다. 따라서 한 장의 값은 $\\frac{${step}(\\sqrt{k+${step}}-\\sqrt{k})}{${step}}=\\sqrt{k+${step}}-\\sqrt{k}$이다.`,
      `처음 두 항을 더하면 $(\\sqrt{${first + step}}-\\sqrt{${first}})+(\\sqrt{${first + 2 * step}}-\\sqrt{${first + step}})=\\sqrt{${first + 2 * step}}-\\sqrt{${first}}$이다. 이처럼 가운데 항이 지워져 전체에서는 $\\sqrt{${last}+${step}}-\\sqrt{${first}}=${s}-${r}=${s - r}$만 남는다.`,
      `빼낸 첫 카드의 $k$를 $x$, 마지막 카드의 $k$에 $${step}$${eulReul(step)} 더한 수를 $y$라 한다. 연속해서 빼냈으므로 이 부분에서도 양 끝만 남는다. 남은 합이 $${target}$이므로 $\\sqrt y-\\sqrt x=${s - r}-${target}=${gap}$이다.`,
      `두 제곱근이 각각 정수임을 보이기 위해 합도 살핀다. 앞에서 구한 차에 합을 곱하면 $(\\sqrt y-\\sqrt x)(\\sqrt y+\\sqrt x)=y-x$이다. 따라서 $\\sqrt y+\\sqrt x=\\frac{y-x}{${gap}}$도 유리수이다. 합에 차를 더하면 $2\\sqrt y$, 합에서 차를 빼면 $2\\sqrt x$이다. 둘 다 유리수이므로 각각 $2$로 나누면 두 제곱근도 유리수이다.`,
      `분모가 $1$보다 큰 기약분수는 제곱해도 분자와 분모에 공통인 소인수가 없어 정수가 되지 않는다. $x,y$가 자연수이므로 $\\sqrt x$, $\\sqrt y$는 모두 자연수이다.`,
      `$\\sqrt x=u$로 놓으면 $\\sqrt y=u+${gap}$이다. $${first}\\le x<y\\le ${end}$에서 $${r}\\le u\\le ${s}-${gap}=${s - gap}$이다. 이 순서대로 $u^2-${first}$${eulReul(first)} 쓰면 $${candidates.map((u) => u * u - first).join(",")}$이다. $0$을 포함하여 $${step}$의 배수만 남기면 $u=${starts.join(",")}$이다.`,
      `끝에서도 $y-${first}$${iGa(first)} $${step}$의 배수여야 한다. 남은 $u$마다 $(u+${gap})^2-${first}$${eulReul(first)} 계산하면 ${test}이다. 따라서 $u=${valid.join(",")}$만 가능하다. $y>x$이고 두 수 모두 같은 간격에 맞으므로 $x$부터 $y-${step}$까지 실제로 한 장 이상을 빼낼 수 있다.`,
      `첫 카드의 $k$는 $x=u^2$, 마지막 카드의 $k$는 $y-${step}=(u+${gap})^2-${step}$${euroRo(step)} 정해진다. 이 순서쌍으로 빼낸 부분의 합을 다시 확인한다.`,
      check,
      `어느 경우에나 남은 합은 $${s - r}-${gap}=${target}$이다. 구하는 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `분모를 유리화한 뒤 이웃한 항을 지워 전체 합과 빼낸 합이 각각 $${s - r}$, $${gap}$임을 보였다.`,
        partial: `$k=${first}$인 카드의 값을 $\\sqrt{${first + step}}-${r}$${euroRo(r)} 나타냈다.`,
        alternative: `남은 카드의 앞부분과 뒷부분을 따로 더해 $(\\sqrt x-${r})+(${s}-\\sqrt y)=${target}$임을 보였다. 빈 부분의 합은 $0$으로 두었다.`,
        error: `마지막 카드에서 살아남는 근호를 $\\sqrt{${end}}$ 대신 $\\sqrt{${last}}$${euroRo(last)} 썼다.`,
      },
      {
        full: `차 $${gap}$${waGwa(gap)} 제곱의 차 $y-x$로 두 근호의 합이 유리수임을 보이고, 두 수가 각각 자연수임을 설명했다.`,
        partial: `두 근호의 합이 $\\frac{y-x}{${gap}}$임을 구했으나 각각 자연수라는 결론에 이르지 못했다.`,
        alternative: `$\\sqrt y=\\sqrt x+${gap}$의 양변을 제곱해 $${2 * gap}\\sqrt x=y-x-${gap * gap}$${eulReul(gap * gap)} 얻고 기약분수의 제곱을 이용했다.`,
        error: `두 무리수도 차가 $${gap}$일 수 있는데 제곱해서 자연수가 된다는 조건을 쓰지 않고 두 근호가 정수라고 단정했다.`,
      },
      {
        full: `$x$와 $y$가 모두 $${first}$에서 $${step}$씩 늘어나는 수인지 확인하고 끝을 $y-${step}$${euroRo(step)} 고쳐 $${valid.length}$가지 모두를 검산했다.`,
        partial: `${tuples([blocks[0]])}의 합은 확인했으나 가능한 시작값을 모두 점검하지 않았다.`,
        alternative: `$${first}$부터 $${end}$까지 $${step}$씩 늘어나는 수 중 제곱수만 골라 양의 제곱근의 차가 $${gap}$인 짝을 모두 찾았다.`,
        error: `$u=${bad}$일 때처럼 두 제곱수 중 적어도 하나가 카드의 간격에 맞지 않는 경우도 남겼다.`,
      },
    ],
  };
}

export const missingRun: ReasoningFamily = {
  id: "reasoning-m3-missing-run",
  grade: "중3",
  section: "근호를 포함한 식의 계산",
  title: "남은 합으로 연속해서 빠진 근호 카드 복원하기",
  difficulty: "심화상",
  insight:
    "연속한 부분의 양 끝을 복원하려면 분모를 유리화하고 두 근호의 차에서 각각이 자연수임을 증명한 뒤 양 끝이 모두 간격에 맞는지 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [first, last, step, target] = read(
      content,
      figure,
      /^\$k\$의 값을 \$([1-9]\d{0,2})\$부터 \$([1-9]\d{0,2})\$까지 \$([2-9]|10)\$씩 늘려 가며 \$\\frac\{\3\}\{\\sqrt\{k\}\+\\sqrt\{k\+\3\}\}\$의 값을 카드에 하나씩 적고 그 순서대로 놓았다\. 한 장 이상이 연달아 놓인 부분을 한 군데 골라 모두 빼냈더니 남은 카드에 적힌 수의 합이 \$([1-9]\d?)\$이다\. 빼낸 첫 카드와 마지막 카드의 \$k\$를 순서쌍으로 모두 구하고, 다른 경우가 없는 까닭을 설명하시오\.$/,
    ).map(Number);
    if (first >= last || (last - first) % step)
      throw new Error("카드의 간격 또는 합을 확인해야 합니다.");
    // Remove each possible run from the sum, card by card. A coefficient
    // vector keeps √8 and 2√2 in the same slot, with no rounded sums.
    const cards: [number, number][][] = [];
    for (let k = first; k <= last; k += step) {
      const terms: [number, number][] = [];
      for (const [rad, sign] of [
        [k, -1],
        [k + step, 1],
      ]) {
        let factor = Math.floor(Math.sqrt(rad));
        while (rad % (factor * factor)) factor--;
        terms.push([rad / (factor * factor), sign * factor]);
      }
      cards.push(terms);
    }
    const residual = new Map([[1, -target]]);
    function include(i: number, direction: number) {
      for (const [key, value] of cards[i]) {
        const next = (residual.get(key) ?? 0) + direction * value;
        if (next) residual.set(key, next);
        else residual.delete(key);
      }
    }
    for (let i = 0; i < cards.length; i++) include(i, 1);
    const result: number[][] = [];
    for (let i = 0; i < cards.length; i++) {
      for (let j = i; j < cards.length; j++) {
        include(j, -1);
        if (!residual.size) result.push([first + i * step, first + j * step]);
      }
      for (let j = i; j < cards.length; j++) include(j, 1);
    }
    if (!result.length)
      throw new Error("남은 합에 맞는 연속한 카드가 없습니다.");
    return tuples(result);
  },
};
