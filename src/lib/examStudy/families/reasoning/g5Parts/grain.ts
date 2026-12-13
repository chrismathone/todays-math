import { fmtFrac } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  improper,
  measure,
  measurePattern,
  readMixed,
  regroup,
  timesCount,
  type Mixed,
} from "./common";

type Shipment = [
  counts: [number, number, number],
  weights: [Mixed, Mixed, Mixed],
];
const loads: Shipment[] = [
  [
    [2, 4, 7],
    [
      [1, 1, 7],
      [1, 2, 7],
      [1, 4, 7],
    ],
  ],
  [
    [3, 6, 2],
    [
      [2, 1, 9],
      [2, 4, 9],
      [2, 5, 9],
    ],
  ],
  [
    [8, 2, 4],
    [
      [3, 2, 7],
      [3, 3, 7],
      [3, 6, 7],
    ],
  ],
  [
    [4, 6, 8],
    [
      [1, 2, 11],
      [1, 3, 11],
      [1, 4, 11],
    ],
  ],
  [
    [7, 9, 2],
    [
      [2, 1, 9],
      [2, 2, 9],
      [2, 8, 9],
    ],
  ],
  [
    [6, 3, 4],
    [
      [1, 4, 11],
      [1, 6, 11],
      [1, 7, 11],
    ],
  ],
  [
    [1, 6, 8],
    [
      [2, 1, 9],
      [2, 2, 9],
      [2, 5, 9],
    ],
  ],
  [
    [5, 8, 1],
    [
      [3, 3, 11],
      [3, 7, 11],
      [3, 10, 11],
    ],
  ],
  [
    [9, 3, 4],
    [
      [1, 2, 9],
      [1, 4, 9],
      [1, 5, 9],
    ],
  ],
  [
    [6, 1, 3],
    [
      [2, 2, 9],
      [2, 4, 9],
      [2, 7, 9],
    ],
  ],
  [
    [3, 8, 2],
    [
      [1, 4, 9],
      [1, 7, 9],
      [1, 8, 9],
    ],
  ],
  [
    [2, 1, 6],
    [
      [2, 1, 7],
      [2, 2, 7],
      [2, 6, 7],
    ],
  ],
];
const names = ["가", "나", "다"];
const where = (heavy: number, middle: number) =>
  `(${names[heavy]}, ${names[middle]})`;
const kg = (n: number, d: number) => `$${fmtFrac(n, d)}\\,\\mathrm{kg}$`;

function make([counts, weights]: Shipment): ReasoningCase {
  const d = weights[0][2];
  const [a, b, c] = weights.map(([w, n, q]) => {
    if (q !== d) throw Error("포대의 무게 단위가 다릅니다.");
    return w * d + n;
  });
  const [x, y, z] = counts,
    sum = x + y + z,
    low = a * sum;
  const extra = (n: number) => counts.map((v) => n * v);
  const tall = extra(c - a),
    mid = extra(b - a);
  const rows = counts.flatMap((_, h) =>
    counts.flatMap((_, m) =>
      h === m
        ? []
        : [
            {
              h,
              m,
              value: low + tall[h] + mid[m],
            },
          ],
    ),
  );
  const values = [...new Set(rows.map((r) => r.value))].sort((p, q) => p - q);
  const same = (v: number) => rows.filter((r) => r.value === v);
  const tied = values.filter((v) => same(v).length > 1);
  const overlaps = tied
    .map(
      (v) =>
        `${kg(v, d)}일 때 ${same(v)
          .map((r) => where(r.h, r.m))
          .join(", ")}`,
    )
    .join(" / ");
  const answer = `가능한 합은 ${values.map((v) => kg(v, d)).join(", ")}이다. ${tied.length ? `항상 구별할 수는 없다. 겹치는 경우는 ${overlaps}` : "항상 구별할 수 있다"}`;
  const proof = counts.map((_, h) => {
    const additions = rows
      .filter((r) => r.h === h)
      .map(
        ({ m, value }) =>
          `${where(h, m)}이면 $${low}+${tall[h]}+${mid[m]}=${low + tall[h]}+${mid[m]}=${value}$개이다.`,
      );
    return `가장 무거운 포대가 ${names[h]} 창고에 있으면 ${additions.join(" ")}`;
  });
  const check = same(tied[0] ?? values[0]).map(({ h, m, value }) => {
    const light = counts[3 - h - m],
      u = counts[h],
      v = counts[m];
    return `${where(h, m)}일 때 무거운 것부터 직접 세어도 $${c}\\times${u}+${b}\\times${v}+${a}\\times${light}=${c * u}+${b * v}+${a * light}=${c * u + b * v}+${a * light}=${value}$개이다.`;
  });
  const unit = `$${fraction(1, d)}\\,\\mathrm{kg}$`;
  const diff = (n: number) =>
    `$${fraction(n, d)}-${fraction(a, d)}=\\frac{${n}-${a}}{${d}}=${fraction(n - a, d)}$`;
  const summary = (n: number) =>
    counts.map((k) => `$${timesCount(n, d, k)}$`).join(", ");
  return {
    parameters: { counts, weights },
    branch: tied.length ? "overlapping-weights" : "distinguishable",
    content: `가, 나, 다 창고에서 쌀 포대를 차례로 $${x}$개, $${y}$개, $${z}$개 실었다. 한 포대의 무게는 창고마다 서로 다르고 같은 창고에서는 같다. 세 무게는 가벼운 것부터 ${weights.map((q) => measure(q, "kg")).join(", ")}이다.\n\n실은 쌀 포대의 무게의 합을 가능한 대로 모두 구하시오. 그 합만으로 각 창고의 포대 종류를 항상 구별할 수 있는지 설명하고, 구별할 수 없는 합마다 (가장 무거운 포대의 창고, 중간 무게 포대의 창고)를 모두 쓰시오.`,
    answer,
    steps: [
      `모두 가장 가벼운 포대라고 생각하면 어느 창고의 포대를 바꾸느냐에 따라 늘어나는 양만 달라진다. 먼저 한 포대의 무게를 가벼운 것부터 가분수로 고치면 ${weights.map((q) => `$${improper(q)}$`).join(", ")}이다.`,
      `포대는 $${x}+${y}+${z}=${x + y}+${z}=${sum}$개이다. 전부 가장 가볍다면 무게의 합은 $${timesCount(a, d, sum)}$킬로그램이다. 이제 ${unit}을 한 개로 세면 처음에 $${low}$개가 있다.`,
      `가장 무거운 포대로 하나 바꾸면 ${diff(c)}킬로그램이 늘어난다. 가, 나, 다 창고의 포대를 각각 전부 바꾼다면 늘어나는 무게는 차례로 ${summary(c - a)}킬로그램이다.`,
      `중간 무게 포대로 하나 바꾸면 ${diff(b)}킬로그램이 늘어난다. 가, 나, 다 창고별로 늘어나는 무게는 차례로 ${summary(b - a)}킬로그램이다.`,
      "가장 무거운 포대의 창고를 정하면 중간 무게 포대는 남은 두 창고 중 한 곳에 있고, 마지막 한 곳의 포대는 가장 가볍다. 이렇게 정한 두 창고를 괄호 안에 차례로 쓰고 늘어나는 개수만 더한다.",
      ...proof,
      `각 짝은 실제로 세 창고에 세 종류를 하나씩 배정한 것이다. ${check.join(" ")} 가장 무거운 포대의 창고마다 두 짝씩이므로 $3\\times2=6$가지 배치를 빠짐없이 살폈다.`,
      `서로 다른 개수를 작은 것부터 무게로 고치면 다음과 같다. ${values.map((v) => `${regroup(v, d)}이다.`).join(" ")}`,
      tied.length
        ? `한 합에 서로 다른 두 배치가 있으면 그 합만으로는 실제 배치를 알 수 없다. 따라서 ${answer}이다.`
        : `서로 다른 배치에서 같은 합이 나온 일이 없다. 따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `가장 가벼운 포대 $${sum}$개의 무게 $${fraction(low, d)}$킬로그램을 구하고 두 종류를 바꿀 때의 증가량을 ${unit} 단위로 계산한다.`,
        `가장 가벼운 포대 하나의 무게를 $${fraction(a, d)}$킬로그램으로 고치고 $${sum}$개분만 구한다.`,
        `첫 창고의 $${x}$개에 세 무게를 각각 곱한다. 다른 두 창고에도 같은 방법을 써서 창고별 무게를 미리 구한다.`,
        `가장 가벼운 포대 $${sum}$개의 무게에 나머지 두 종류의 무게를 차이로 고치지 않고 그대로 더한다.`,
      ),
      mark(
        `서로 다른 두 창고를 모두 짝지어 작은 합 ${kg(values[0], d)}부터 ${kg(values.at(-1)!, d)}까지 실제 배치를 대조한다. ${tied.length ? `${overlaps}인 경우를 모두 구한다.` : "여섯 합이 모두 다름을 밝힌다."}`,
        `가 창고의 포대가 가장 무거울 때의 합 ${kg(rows[0].value, d)}, ${kg(rows[1].value, d)}만 구한다.`,
        `가장 가벼운 포대의 창고를 고정한 뒤 나머지 두 창고의 포대를 맞바꾸어 합이 ${kg(values[0], d)}인 배치를 포함한 모든 경우를 찾는다.`,
        tied.length
          ? `${kg(tied[0], d)}인 두 배치 중 하나만 남기고 합이 겹치는 까닭을 놓친다.`
          : `${kg(rows[0].value, d)}을 얻는 배치에서 중간 무게 포대와 가장 무거운 포대의 창고를 바꾸어도 합이 같다고 본다.`,
      ),
    ],
  };
}
const weight = measurePattern("kg");
export const grain = fifth({
  id: "reasoning-g5-parts-grain",
  section: "2-2-1 (분수)×(자연수)의 계산",
  title: "세 창고에서 실은 쌀 포대",
  insight:
    "모두 가벼운 포대라고 본 무게에 두 창고에서 늘어날 무게만 더한다. 가장 무거운 포대와 중간 무게 포대의 창고를 빠짐없이 짝짓고 같은 합을 주는 배치가 있는지 확인한다.",
  cases: loads.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^가, 나, 다 창고에서 쌀 포대를 차례로 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개, \$([1-9]\d?)\$개 실었다\. 한 포대의 무게는 창고마다 서로 다르고 같은 창고에서는 같다\. 세 무게는 가벼운 것부터 ${weight}, ${weight}, ${weight}이다\.\n\n실은 쌀 포대의 무게의 합을 가능한 대로 모두 구하시오\. 그 합만으로 각 창고의 포대 종류를 항상 구별할 수 있는지 설명하고, 구별할 수 없는 합마다 \(가장 무거운 포대의 창고, 중간 무게 포대의 창고\)를 모두 쓰시오\.$`,
      ),
      figure,
    ).map(Number);
    const masses = [3, 6, 9].map((i) => readMixed(data, i));
    const scale = masses.reduce((p, t) => p * t[2], 1);
    const units = masses.map(([w, n, d]) => w * scale + n * (scale / d));
    if (units[0] >= units[1] || units[1] >= units[2])
      throw Error("한 포대의 무게 순서를 확인하세요.");
    // Assign actual weights in warehouse order. Each path uses every kind once.
    const totals = new Map<number, number[][]>();
    function place(assigned: number[], sum: number) {
      const warehouse = assigned.length;
      if (warehouse === 3) {
        const pair = [assigned.indexOf(2), assigned.indexOf(1)];
        totals.set(sum, [...(totals.get(sum) ?? []), pair]);
        return;
      }
      for (const i of units.keys())
        if (!assigned.includes(i))
          place([...assigned, i], sum + units[i] * data[warehouse]);
    }
    place([], 0);
    const all = [...totals.keys()].sort((a, b) => a - b);
    const conflicts = all.flatMap((v) => {
      const pairs = totals.get(v)!;
      if (pairs.length === 1) return [];
      const choices = pairs
        .sort(([a, b], [c, d]) => a - c || b - d)
        .map(([h, m]) => where(h, m));
      return [`${kg(v, scale)}일 때 ${choices.join(", ")}`];
    });
    const verdict = conflicts.length
      ? `항상 구별할 수는 없다. 겹치는 경우는 ${conflicts.join(" / ")}`
      : "항상 구별할 수 있다";
    return `가능한 합은 ${all.map((t) => kg(t, scale)).join(", ")}이다. ${verdict}`;
  },
});
