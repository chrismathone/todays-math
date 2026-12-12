import type { ReasoningFamily } from "../types";
import { read } from "./shared";

const amount = String.raw`(\$(?:1\\,\\mathrm\{L\}\\ )?[1-9]\d{0,2}\\,\\mathrm\{mL\}\$)`;
function parse(text: string) {
  return text.match(/\d+/g)!.reduce((sum, n) => sum * 1000 + Number(n), 0);
}

export const solvePours: ReasoningFamily["solve"] = (content, figure) => {
  const [a, b, c, water, goal, end] = read(
    content,
    figure,
    new RegExp(
      String.raw`^가, 나, 다 통의 들이는 차례로 ${amount}, ${amount}, ${amount}입니다\. 가 통은 물이 가득 차 있고 나 통에는 ${amount}가 들어 있으며 다 통은 비어 있습니다\. 물을 버리거나 보태지 않고 두 번 옮겼습니다\. 한 번에 한 통에서 다른 통으로 물을 붓고, 붓는 통이 비거나 받는 통이 가득 찰 때까지 멈추지 않습니다\. 두 번 옮긴 뒤 ([가나다]) 통이 (가득 찼습니다|비었습니다)\. 처음 옮긴 양과 다음에 옮긴 양을 \$\\mathrm\{mL\}\$ 단위로 차례로 쓴 짝을 모두 구하고 이유를 설명하세요\.$`,
    ),
  );
  const capacity = [a, b, c].map(parse);
  const initial = [capacity[0], parse(water), 0];
  if (initial[1] > capacity[1])
    throw new Error("처음 물이 통의 들이를 넘습니다.");
  const index = "가나다".indexOf(goal);
  const records = new Set<string>();
  // Try all directed pairs twice. Conserve the total in the two jugs
  // and leave only what did not fit in the source.
  function visit(state: number[], sent: number[]) {
    if (sent.length === 2) {
      if (state[index] === (end === "비었습니다" ? 0 : capacity[index]))
        records.add(sent.join(", "));
      return;
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        if (i === j || !state[i] || state[j] === capacity[j]) continue;
        const sum = state[i] + state[j];
        const next = state.slice();
        next[i] = Math.max(0, sum - capacity[j]);
        next[j] = sum - next[i];
        visit(next, [...sent, state[i] - next[i]]);
      }
  }
  visit(initial, []);
  if (!records.size)
    throw new Error("조건을 만족하는 두 번의 이동이 없습니다.");
  return [...records]
    .map((s) => s.split(", ").map(Number))
    .sort(([a, b], [c, d]) => a - c || b - d)
    .map((t) => `$(${t.join(", ")})$`)
    .join(", ");
};

function mixed(value: number) {
  if (value < 1000) return `$${value}\\,\\mathrm{mL}$`;
  const litres = Math.floor(value / 1000),
    left = value % 1000;
  return `$${litres}\\,\\mathrm{L}${left ? `\\ ${left}\\,\\mathrm{mL}` : ""}$`;
}

export const solveOneDraw: ReasoningFamily["solve"] = (content, figure) => {
  const [a, b, c, d, draw] = read(
    content,
    figure,
    new RegExp(
      String.raw`^가, 나, 다, 라 병에 물이 차례로 ${amount}, ${amount}, ${amount}, ${amount} 들어 있습니다\. 빈 통에 네 병의 물을 한 병씩 남김없이 붓습니다\. 순서는 자유이고, 어느 한 병을 다 부은 직후에 딱 한 번 통에서 ${amount}를 덜어 냅니다\. 통이 넘치거나 덜어 낼 물이 모자라면 안 됩니다\. 쓸 수 있는 가장 작은 통의 들이를 구하고 그때 물을 덜기 전까지 고를 수 있는 병의 모임을 모두 찾아 설명하세요\. 같은 병들을 골랐다면 붓는 순서가 달라도 한 가지로 셉니다\.$`,
    ),
  );
  // Simulate all orders of the five events, dropping an order as soon
  // as the reservoir cannot supply the required withdrawal.
  const changes = [a, b, c, d].map(parse).concat(-parse(draw));
  let best = Infinity;
  const answers = new Set<string>();
  function play(order: number[], volume: number, peak: number) {
    if (order.length === changes.length) {
      if (peak < best) {
        best = peak;
        answers.clear();
      }
      if (peak === best)
        answers.add(
          order
            .slice(0, order.indexOf(4))
            .sort()
            .map((i) => "가나다라"[i])
            .join("·"),
        );
      return;
    }
    for (const [i, delta] of changes.entries()) {
      if (order.includes(i) || volume + delta < 0) continue;
      play([...order, i], volume + delta, Math.max(peak, volume + delta));
    }
  }
  play([], 0, 0);
  if (!answers.size) throw new Error("덜어 낼 물이 모자랍니다.");
  const choices = [...answers].sort(
    (a, b) => a.length - b.length || (a < b ? -1 : 1),
  );
  return `${mixed(best)}, ${choices.join(", ")}`;
};
