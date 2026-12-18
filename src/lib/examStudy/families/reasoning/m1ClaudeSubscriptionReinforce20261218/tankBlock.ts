import { written } from "../foundations/shared";
import type { ReasoningCase } from "../types";
import {
  cm,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  tex,
} from "./shared";

// 중1 기둥의 겉넓이와 부피 · 심화상. The water volume is recovered backwards
// from the final depth. Whether the bar is under water has to be decided twice:
// once for the final depth and once for the unknown depth before the pour.
const question = prompt(
  tex`밑면의 가로의 길이가 $@\,\mathrm{cm}$, 세로의 길이가 $@\,\mathrm{cm}$인 직육면체 모양의 수조에 물이 들어 있다. 이 수조의 바닥에 밑면의 가로의 길이가 $@\,\mathrm{cm}$, 세로의 길이가 $@\,\mathrm{cm}$이고 높이가 $@\,\mathrm{cm}$인 직육면체 모양의 쇠막대를 세워 넣었다. 그 뒤 물을 $@\,\mathrm{cm}^3$ 더 부었더니 물의 높이가 $@\,\mathrm{cm}$가 되었다. 쇠막대를 넣은 직후의 물의 높이를 구하시오. 단, 수조는 충분히 높고 수조의 두께와 쇠막대가 뜨는 것은 생각하지 않으며, 두 때 각각 쇠막대가 물에 모두 잠기는지 판단한 근거를 포함하여 답의 근거를 쓰시오.`,
);

type Givens = {
  a: number;
  b: number;
  p: number;
  q: number;
  t: number;
  v: number;
  d: number;
};

function solve({ a, b, p, q, t, v, d }: Givens) {
  const base = a * b;
  const bar = p * q;
  const free = base - bar;
  requireCondition(p < a && q < b && free > 0);
  const finalUnder = d >= t;
  const water = finalUnder ? base * d - bar * t : free * d;
  const before = water - v;
  const fill = free * t;
  const beforeUnder = before > fill;
  const depthNumerator = beforeUnder ? before + bar * t : before;
  const depthDenominator = beforeUnder ? base : free;
  requireCondition(before > 0 && depthNumerator % depthDenominator === 0);
  return {
    base,
    bar,
    free,
    finalUnder,
    water,
    before,
    fill,
    beforeUnder,
    depth: depthNumerator / depthDenominator,
  };
}

function explain(g: Givens) {
  const { a, b, p, q, t, v, d } = g;
  const s = solve(g);
  const answer = tex`$${cm(s.depth)}$`;
  const finalText = s.finalUnder
    ? tex`물의 높이 $${cm(d)}$가 쇠막대의 높이 $${cm(t)}$ 이상이므로 마지막에는 쇠막대가 모두 잠겨 있다. 이때 물과 쇠막대가 차지하는 부피가 $${s.base}\times${d}=${s.base * d}$이고 쇠막대의 부피가 $${s.bar}\times${t}=${s.bar * t}$이므로 물의 부피는 $${s.base * d}-${s.bar * t}=${s.water}\,\mathrm{cm}^3$이다.`
    : tex`물의 높이 $${cm(d)}$가 쇠막대의 높이 $${cm(t)}$보다 낮으므로 마지막에는 쇠막대의 윗부분이 물 밖에 나와 있다. 이때 물은 바닥에서 쇠막대의 밑면을 뺀 넓이 $${s.free}\,\mathrm{cm}^2$ 위에 높이 $${cm(d)}$로 차 있으므로 물의 부피는 $${s.free}\times${d}=${s.water}\,\mathrm{cm}^3$이다.`;
  const beforeText = s.beforeUnder
    ? tex`$${s.before}>${s.fill}$이므로 처음에도 쇠막대가 모두 잠겨 있다. 물의 높이를 $h\,\mathrm{cm}$라 하면 $${s.base}h-${s.bar * t}=${s.before}$이므로 $${s.base}h=${s.before + s.bar * t}$, $h=${s.depth}$이다. 실제로 $${s.depth}>${t}$이므로 판단과 맞는다.`
    : tex`$${s.before}\le${s.fill}$이므로 처음에는 물이 쇠막대의 윗면까지 차지 않는다. 물의 높이를 $h\,\mathrm{cm}$라 하면 $${s.free}h=${s.before}$이므로 $h=${s.depth}$이다. 실제로 $${s.depth}\le${t}$이므로 판단과 맞는다.`;
  return {
    branch: s.finalUnder
      ? s.beforeUnder
        ? "두 때 모두 잠김"
        : "나중에만 잠김"
      : "두 때 모두 잠기지 않음",
    ...response(
      answer,
      tex`수조의 바닥의 넓이는 $${a}\times${b}=${s.base}\,\mathrm{cm}^2$이고 쇠막대의 밑넓이는 $${p}\times${q}=${s.bar}\,\mathrm{cm}^2$이다. 쇠막대가 서 있는 부분에는 물이 들어갈 수 없으므로, 물의 높이가 쇠막대보다 낮을 때 물이 차는 바닥의 넓이는 $${s.base}-${s.bar}=${s.free}\,\mathrm{cm}^2$이다. 기둥 모양의 부피는 밑넓이와 높이의 곱이다.`,
      mark(
        finalText,
        tex`마지막 상태의 물의 부피를 구했으나 쇠막대가 잠겼는지 판단하지 않고 식을 세웠다.`,
        tex`물의 높이를 쇠막대의 높이 아래와 위로 나누어 두 직육면체의 부피를 더해도 된다.`,
        tex`쇠막대의 부피를 빼지 않고 $${s.base}\times${d}$를 물의 부피로 본다.`,
      ),
      mark(
        tex`더 부은 물이 $${v}\,\mathrm{cm}^3$이므로 쇠막대를 넣은 직후의 물의 부피는 $${s.water}-${v}=${s.before}\,\mathrm{cm}^3$이다.`,
        tex`처음 물의 부피를 구하는 방향은 맞으나 계산이 틀렸다.`,
        tex`처음 물의 높이를 $h$로 두고 더 부은 물만큼의 부피 변화를 식으로 세워도 된다.`,
        tex`더 부은 물의 부피를 더해 처음 물의 부피로 쓴다.`,
      ),
      mark(
        tex`물이 쇠막대의 윗면 높이까지 차려면 $${s.free}\times${t}=${s.fill}\,\mathrm{cm}^3$가 필요하다. ${beforeText}`,
        tex`처음 물의 부피는 맞으나 그때 쇠막대가 잠기는지 판단하지 않고 한 가지 식으로만 높이를 구했다.`,
        tex`물의 높이가 쇠막대보다 낮다고 가정해 구한 값이 쇠막대의 높이를 넘는지 확인한 뒤 다시 구해도 된다.`,
        tex`처음 물의 부피를 수조의 바닥 넓이 $${s.base}$로 바로 나눈다.`,
      ),
      tex`따라서 쇠막대를 넣은 직후의 물의 높이는 $${cm(s.depth)}$이다.`,
    ),
  };
}

const editions: readonly Givens[] = [
  { a: 20, b: 15, p: 10, q: 6, t: 12, v: 1380, d: 15 },
  { a: 24, b: 10, p: 8, q: 5, t: 10, v: 600, d: 8 },
  { a: 20, b: 15, p: 10, q: 6, t: 12, v: 600, d: 16 },
  { a: 30, b: 20, p: 15, q: 10, t: 8, v: 3300, d: 12 },
];

const cases: ReasoningCase[] = editions.map((g) => ({
  parameters: { ...g },
  content: question.print([g.a, g.b, g.p, g.q, g.t, g.v, g.d]),
  ...explain(g),
}));

export const tankBlock = written({
  id: "reasoning-m1-csr1218-tank-bar-depth-backward",
  grade: "중1",
  section: "기둥의 겉넓이와 부피",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["e6-1-6-2-c4", "m1-03-06-c4"],
  title: "쇠막대를 넣은 수조의 물 높이를 거꾸로 구하며 잠김 두 번 판단하기",
  insight:
    "마지막 물의 높이에서 쇠막대가 잠겼는지를 먼저 가려 물의 부피를 되찾고, 더 부은 물을 뺀 뒤에는 그 부피로 다시 쇠막대가 잠기는지를 판단해야 한다. 두 판단 중 하나라도 빠지면 바닥 넓이를 잘못 골라 높이가 달라진다.",
  cases,
  inspect(content) {
    const [a, b, p, q, t, v, d] = question.parse(content);
    requireCondition(
      [a, b, p, q, t, v, d].every((x) => x > 0) && p < a && q < b,
    );
    // Independent check: raise the starting depth in steps of 1/600 cm and
    // simulate pouring, comparing the final depth exactly.
    const water = (h: number) =>
      h <= t ? (a * b - p * q) * h : a * b * h - p * q * t;
    const steps = 600;
    let found: number | undefined;
    for (let k = 1; k <= 100 * steps; k++) {
      const h = k / steps;
      if (water(h) + v === water(d)) {
        found = h;
        break;
      }
    }
    requireCondition(found !== undefined && Number.isInteger(found));
    const before = water(d) - v;
    return proof(
      tex`$${cm(found!)}$`,
      [tex`=${water(d)}\,\mathrm{cm}^3$이다`],
      [tex`=${before}\,\mathrm{cm}^3$이다`],
      [tex`$h=${found}$이다`],
    );
  },
});
