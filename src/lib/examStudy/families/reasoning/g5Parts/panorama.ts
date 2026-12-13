import { gcd } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  tuple,
} from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { expand, reduce } from "./common";

type Three = [number, number, number];
const scenes: [totals: Three, lit: Three][] = [
  [
    [6, 9, 15],
    [1, 2, 11],
  ],
  [
    [8, 12, 20],
    [7, 11, 9],
  ],
  [
    [10, 15, 25],
    [9, 3, 18],
  ],
  [
    [9, 12, 21],
    [7, 9, 2],
  ],
  [
    [6, 15, 21],
    [5, 4, 12],
  ],
  [
    [12, 16, 20],
    [1, 5, 12],
  ],
  [
    [12, 18, 30],
    [3, 10, 16],
  ],
  [
    [12, 16, 28],
    [11, 3, 13],
  ],
  [
    [10, 15, 20],
    [1, 2, 12],
  ],
  [
    [8, 20, 24],
    [5, 17, 21],
  ],
  [
    [12, 20, 28],
    [1, 9, 10],
  ],
  [
    [15, 20, 30],
    [6, 3, 9],
  ],
];

function make([totals, lit]: [Three, Three]): ReasoningCase {
  const [a, b, c] = totals;
  const blocks = gcd(a, b);
  const [u, v, w] = totals.map((x) => x / blocks);
  if (!Number.isInteger(w)) throw Error("세 번째 줄의 묶음이 맞지 않습니다.");
  const small = a * v;
  const size = u * v;
  const multiples = (step: number) =>
    list(range(1, size / step).map((k) => k * step));
  const rows = range(0, blocks).map((k) => {
    const target = [u * k, v * k, w * k];
    const edits = target.map((x, j) => Math.abs(x - lit[j]));
    const subtractions = target.map(
      (x, j) => `$${Math.max(x, lit[j])}-${Math.min(x, lit[j])}=${edits[j]}$`,
    );
    const cost = edits[0] + edits[1] + edits[2];
    return {
      k,
      target,
      cost,
      edits,
      line: `$${k}$묶음이면 불이 켜질 칸 수는 $(${u}\\times${k}, ${v}\\times${k}, ${w}\\times${k})$이므로 ${tuple(target)}이다. 가, 나, 다에서 차례로 ${subtractions.join(", ")}칸을 바꾸므로 모두 $${edits.join("+")}=${edits[0] + edits[1]}+${edits[2]}=${cost}$번이다.`,
    };
  });
  const min = Math.min(...rows.map((r) => r.cost));
  const winners = rows.filter((r) => r.cost === min);
  const answer = `최소 $${min}$번, 마지막에 불이 켜진 칸 수 ${pairs(winners.map((r) => r.target))}`;
  return {
    parameters: { totals, lit },
    branch: winners.length === 1 ? "one-length" : "two-lengths",
    content: `길이가 같은 세 줄의 전광판이 있다. 가, 나, 다 줄은 각각 $${a}$칸, $${b}$칸, $${c}$칸으로 똑같이 나뉘어 있고, 차례로 $${lit[0]}$칸, $${lit[1]}$칸, $${lit[2]}$칸에 불이 켜져 있다.\n\n한 번에 한 칸을 켜거나 꺼서 줄마다 불이 켜진 부분의 길이의 합을 같게 하려 한다. 최소 몇 번 바꾸어야 하는지 구하고, 마지막에 불이 켜진 칸 수를 (가, 나, 다) 순서로 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `세 줄의 길이가 같으므로 불이 켜진 부분이 각 줄의 몇 분의 몇인지 나타내는 분수의 크기가 같아야 한다. 가와 나의 한 칸은 길이가 다르므로 두 줄을 같은 크기의 작은 칸으로 다시 나누어 생각한다.`,
      `가의 한 칸을 $${v}$등분하고 나의 한 칸을 $${u}$등분하면 $${a}\\times${v}=${b}\\times${u}=${small}$이다. 한 칸의 길이는 각 줄 전체의 $${expand([1, a], small)}$, $${expand([1, b], small)}$만큼이다.`,
      `온전한 칸만 켤 수 있어 작은 칸 수는 $${v}$의 배수이면서 $${u}$의 배수이다. $${v}$의 배수 ${multiples(v)}와 $${u}$의 배수 ${multiples(u)}에서 처음 겹치는 수는 $${size}$이다. 공배수는 모두 이 수의 배수이다.`,
      `작은 칸 $${size}$개가 한 묶음이면 한 줄은 $${small}\\div${size}=${blocks}$묶음이다. 한 묶음은 전체의 $${reduce(size, small)}$이고 가에서는 $${size}\\div${v}=${u}$칸, 나에서는 $${size}\\div${u}=${v}$칸이다. 다에서도 $${expand([1, blocks], c)}$이므로 $${w}$칸을 켜면 된다.`,
      `전부 끄는 경우부터 전부 켜는 경우까지 $0$묶음에서 $${blocks}$묶음까지 모두 만들 수 있다. 한 번 조작할 때마다 불이 켜진 칸 수가 한 칸만 바뀌므로 각 줄에서 현재와 목표의 차만큼은 꼭 바꾸어야 한다. 모자란 만큼만 켜거나 넘는 만큼만 끄면 그 횟수로 충분하다.`,
      ...rows.map((r) => r.line),
      ...winners.map(
        ({ target, edits, k }) =>
          `실제로 ${target.map((x, j) => `${["가", "나", "다"][j]}에서 $${edits[j]}$칸을 ${x > lit[j] ? "켜" : "끄"}${j < 2 ? "고" : "면"}`).join(", ")} $${target.map((x, j) => fraction(x, totals[j])).join("=")}=${fraction(k, blocks)}$로 세 줄에서 불이 켜진 길이가 모두 같다.`,
      ),
      `횟수를 작은 묶음 수부터 차례로 비교하면 ${list(rows.map((r) => r.cost))}이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 줄을 각각 $${small}$칸으로 나누어 작은 칸 $${size}$개씩 모아야 하는 이유를 밝힌다.`,
        `가와 나의 한 칸이 작은 칸 $${v}$개와 $${u}$개임을 알아낸다.`,
        `가에서 켤 수 있는 칸 수를 $0$부터 $${a}$까지 늘리며 각각 나의 $${b}$칸 중 온전한 칸으로 나타낼 수 있는지 찾는다.`,
        `전체 길이만 같으므로 가의 $${a}$칸과 나의 $${b}$칸에서 한 칸의 길이까지 같다고 본다.`,
      ),
      mark(
        `다에서 $${w}$칸이 한 묶음에 해당함을 확인하고 $0$부터 $${blocks}$묶음까지 빠짐없이 비교한다.`,
        `한 묶음의 칸 수가 ${tuple([u, v, w])}임을 구하고 몇 가지 경우만 든다.`,
        `세 줄을 모두 $${small * w}$칸으로 다시 나누어 작은 칸 $${size * w}$개씩을 한 묶음으로 본다.`,
        `가와 나만 같은 길이로 맞추고 다는 처음의 $${lit[2]}$칸으로 둔다.`,
      ),
      mark(
        `한 칸씩 바꿀 때 각 차의 합이 필요한 횟수이면서 충분함을 보이고 $${min}$번인 경우를 모두 구한다.`,
        `처음에 불이 켜진 칸 수가 ${tuple(lit)}일 때 목표 ${tuple(winners[0].target)}까지의 횟수를 구하지만 더 적게 바꿀 수 없는 이유가 부족하다.`,
        `줄별로 처음 켠 칸 중 그대로 둘 수 있는 수를 최대로 한 뒤 나머지를 끄고 새로 켜는 수를 합해 $${min}$번을 보인다.`,
        `처음 ${tuple(lit)}에서 켜는 수와 끄는 수를 서로 빼서 횟수를 센다.`,
      ),
    ],
  };
}

export const panorama = fifth({
  id: "reasoning-g5-parts-panorama",
  section: "1-4-1 크기가 같은 분수 알아보기",
  title: "세 줄 전광판",
  insight:
    "각 줄의 한 칸 길이가 달라 세 줄이 동시에 나타낼 수 있는 분수부터 좁혀야 한다. 한 칸씩 켜고 끄는 횟수의 한계를 구하고 같은 횟수가 되는 방법까지 확인한다.",
  cases: scenes.map(make),
  solve(text, figure) {
    const [a, b, c, x, y, z] = read(
      text,
      /^길이가 같은 세 줄의 전광판이 있다\. 가, 나, 다 줄은 각각 \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸으로 똑같이 나뉘어 있고, 차례로 \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸에 불이 켜져 있다\.\n\n한 번에 한 칸을 켜거나 꺼서 줄마다 불이 켜진 부분의 길이의 합을 같게 하려 한다\. 최소 몇 번 바꾸어야 하는지 구하고, 마지막에 불이 켜진 칸 수를 \(가, 나, 다\) 순서로 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (x > a || y > b || z > c || Math.max(a, b, c) > 48)
      throw Error("줄의 길이를 확인하세요.");
    // Search actual switch operations, stopping at the first reachable layer
    // with equal lighted lengths. Keep every such state in this layer.
    const encode = (i: number, j: number, k: number) =>
      (i * (b + 1) + j) * (c + 1) + k;
    let layer = [[x, y, z]];
    const seen = new Set([encode(x, y, z)]);
    for (let moves = 0; layer.length; moves++) {
      const hits = layer.filter(
        ([i, j, k]) => i * b === j * a && j * c === k * b,
      );
      if (hits.length) {
        hits.sort(([i], [r]) => i - r);
        return `최소 $${moves}$번, 마지막에 불이 켜진 칸 수 ${pairs(hits)}`;
      }
      const next: number[][] = [];
      for (const [i, j, k] of layer) {
        for (const [p, q, r] of [
          [i - 1, j, k],
          [i + 1, j, k],
          [i, j - 1, k],
          [i, j + 1, k],
          [i, j, k - 1],
          [i, j, k + 1],
        ]) {
          if (
            p < 0 ||
            p > a ||
            q < 0 ||
            q > b ||
            r < 0 ||
            r > c ||
            seen.has(encode(p, q, r))
          )
            continue;
          seen.add(encode(p, q, r));
          next.push([p, q, r]);
        }
      }
      layer = next;
    }
    throw Error("가능한 상태가 없습니다.");
  },
});
