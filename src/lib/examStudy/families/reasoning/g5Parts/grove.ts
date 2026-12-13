import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, list, mark, read, requireList, tuple } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  measure,
  measurePattern,
  readMixed,
  takeAway,
  regroup,
  type Mixed,
} from "./common";

type Gaps = [Mixed, Mixed, Mixed];
const records: Gaps[] = [
  [
    [5, 1, 3],
    [4, 3, 4],
    [2, 2, 3],
  ],
  [
    [7, 1, 4],
    [4, 1, 2],
    [3, 5, 8],
  ],
  [
    [7, 2, 5],
    [4, 1, 2],
    [3, 7, 10],
  ],
  [
    [7, 1, 2],
    [5, 11, 12],
    [3, 3, 4],
  ],
  [
    [9, 1, 5],
    [7, 1, 2],
    [4, 3, 5],
  ],
  [
    [9, 4, 9],
    [5, 1, 2],
    [4, 13, 18],
  ],
  [
    [9, 1, 6],
    [6, 2, 3],
    [5, 1, 2],
  ],
  [
    [9, 3, 8],
    [6, 3, 4],
    [5, 1, 2],
  ],
  [
    [10, 1, 10],
    [7, 4, 5],
    [5, 1, 2],
  ],
  [
    [10, 1, 6],
    [8, 11, 12],
    [7, 1, 4],
  ],
  [
    [10, 2, 5],
    [8, 2, 3],
    [7, 8, 15],
  ],
  [
    [6, 7, 18],
    [4, 5, 6],
    [3, 4, 9],
  ],
];
const answerRow = (row: number[], base: number) =>
  `$(${row.map((x) => fmtFrac(x, base)).join(", ")})$`;

function make(gaps: Gaps): ReasoningCase {
  const [full, next, third] = gaps;
  const base = gaps.map((x) => x[2]).reduce(lcm);
  const [all, long, other] = gaps.map(([w, n, d]) => base * w + n * (base / d));
  if (!(
    all > long &&
    long > other &&
    other * 2 >= all &&
    all % base < long % base &&
    all % base < other % base
  ))
    throw Error("키 차이의 차례를 확인하세요.");
  const centre = other * 2 === all;
  const small = all - long,
    rest = all - other;
  const unit = fraction(1, base);
  const toTicks = ([w, n, d]: Mixed) => {
    const p = n * (base / d);
    return `분수 부분이 $${expand([n, d], base)}$이므로 $${w}\\times${base}+${p}=${w * base}+${p}=${w * base + p}$칸`;
  };
  const choices = centre ? [other] : [rest, other];
  const possibilities = [small, long]
    .flatMap((x) =>
      choices.map((y) => {
        const lo = Math.min(x, y),
          hi = Math.max(x, y);
        const between = hi - lo,
          last = all - hi;
        const row = [lo, between, last];
        const shorter = all - lo;
        const ordered = [lo, hi, all, between, shorter, last].sort(
          (a, b) => b - a,
        );
        return {
          row,
          show: answerRow(row, base),
          explanation: `두 차를 $${x}$칸과 $${y}$칸으로 잡으면 작은 나무부터 이웃한 키 차이는 $${lo}$칸, $${hi}-${lo}=${between}$칸, $${all}-${hi}=${last}$칸이다. 한 그루씩 건너뛴 차는 $${lo}+${between}=${hi}$칸, $${between}+${last}=${shorter}$칸이다. 여섯 차이는 큰 것부터 ${list(ordered)}칸이므로 기록과 맞는다.`,
        };
      }),
    )
    .sort((a, b) => a.row[0] - b.row[0] || a.row[1] - b.row[1]);
  const answer = possibilities.map((q) => q.show).join(", ");
  const used = [...new Set(possibilities.flatMap((x) => x.row))].sort(
    (p, q) => p - q,
  );
  const convert = (n: number) =>
    `$${n}$칸을 $\\mathrm{m}$ 단위로 나타내면 ${regroup(n, base)}이다.`;
  return {
    parameters: { gaps },
    branch: centre ? "central-tree" : "four-positions",
    content: `키가 서로 다른 나무 네 그루 중에서 두 그루씩 짝지어 키 차이를 모두 재었다. 여섯 값을 큰 것부터 차례로 적었더니 처음 세 값은 ${gaps.map((q) => measure(q, "m")).join(", ")}이다. 같은 값도 나온 횟수만큼 적었다.\n\n네 그루를 키가 작은 순서로 세웠을 때 이웃한 두 그루의 키 차이 세 개를 차례로 묶어 $\\mathrm{m}$ 단위로 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "가장 큰 차는 키가 가장 작은 나무와 가장 큰 나무 사이에서 나온다. 가운데 두 나무끼리의 차보다 큰 차는 양 끝끼리의 차, 키가 가장 작은 나무와 셋째 나무의 차, 둘째 나무와 가장 큰 나무의 차로 이미 세 개이다. 그러므로 기록의 둘째와 셋째 값은 모두 양 끝 중 하나와 가운데 나무 사이의 차이다.",
      `가운데 나무 한 그루에서 양 끝까지의 두 차를 더하면 가장 큰 차가 된다. 이를 확인하기 위해 $${unit}\\,\\mathrm{m}$를 한 칸으로 센다. 가장 큰 차는 ${toTicks(full)}, 둘째로 큰 차는 ${toTicks(next)}, 셋째로 큰 차는 ${toTicks(third)}이다.`,
      `$${long}+${other}=${long + other}>${all}$이다. 따라서 두 기록은 가운데 나무 한 그루에서 나온 것이 아니라 가운데 두 그루에서 하나씩 나온 것이다. 각각 반대쪽 끝까지의 차는 전체 차에서 해당 기록을 빼면 된다.`,
      `둘째 값과 짝을 이루는 차를 $\\mathrm{m}$ 단위로 구한다. ${takeAway(full, next, base)} 칸으로는 $${all}-${long}=${small}$칸이다.`,
      `셋째 값의 짝도 같은 방법으로 구한다. ${takeAway(full, third, base)} 칸으로는 $${all}-${other}=${rest}$칸이다.`,
      `따라서 키가 가장 작은 나무와의 키 차이는 가운데 한 그루에서는 $${small}$칸 또는 $${long}$칸이다. ${centre ? `다른 한 그루에서는 $${other}+${other}=${all}$로 어느 쪽에서 재도 $${other}$칸이다.` : `다른 한 그루에서는 $${rest}$칸 또는 $${other}$칸이다.`} 두 차를 각각 하나씩 고른 뒤 작은 값부터 놓는다.`,
      ...possibilities.map((p) => p.explanation),
      `모든 경우 이웃한 차가 각각 $0$보다 크고 합은 $${all}$칸이다. 가장 작은 나무의 키를 $1\\,\\mathrm{m}$로 정하고 이 차를 순서대로 더하면 각각 실제로 가능한 네 키가 된다.`,
      ...used.map(convert),
      `가운데 두 나무가 양 끝에서 떨어진 정도를 빠짐없이 살폈으므로 가능한 이웃한 키 차이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가운데 둘끼리의 차는 가장 큰 세 차 안에 들 수 없고 $${long}$칸과 $${other}$칸은 서로 다른 가운데 나무에 속함을 보인다.`,
        `가장 큰 차 $${all}$칸이 양 끝의 차임을 보이고 둘째 값이 어느 한쪽 끝과의 차임을 밝힌다.`,
        `키가 가장 작은 나무와의 차 두 개, 가장 큰 나무와의 차 두 개를 모아 한 그루마다 합이 $${all}$칸이 되도록 짝짓는다.`,
        `가운데 두 나무끼리의 키 차이가 $${long}$칸일 수 있다고 본다.`,
      ),
      mark(
        `전체에서 두 대분수를 각각 받아내려 빼서 짝이 되는 $${small}$칸과 $${rest}$칸을 찾고 양쪽을 모두 비교한다.`,
        `$${all}$칸에서 $${long}$칸을 빼고 $${small}$칸인 한쪽 경우만 찾는다.`,
        `공통분모 $${base}$의 가분수로 바꾸어 분자끼리 뺀 뒤 얻은 두 수를 각각 원래 분자에 다시 더해 본다.`,
        `$${long}$칸과 $${other}$칸이 모두 키가 가장 작은 나무와의 차라고 미리 정한다.`,
      ),
      mark(
        `${centre ? `$${other}$칸의 두 선택이 겹침을 반영하여` : `두 그루마다 양쪽에서 잰 값을 하나씩 골라`} 이웃한 차를 모두 복원하고 큰 세 차가 제시한 순서로 나옴을 보인다.`,
        `이웃한 차가 ${tuple(possibilities[0].row)}칸일 때 주어진 세 차를 확인한다.`,
        `첫 나무보다 $${small}$칸 큰 경우부터 살피고, 이웃한 세 차를 거꾸로 늘어놓아도 여섯 차가 같아짐을 이용한다.`,
        centre
          ? `$${other}$칸인 같은 차를 두 번 골라 같은 배열을 두 가지로 센다.`
          : `거꾸로 놓은 ${tuple(possibilities.at(-1)!.row)}칸을 같은 답으로 보아 지운다.`,
      ),
    ],
  };
}

const length = measurePattern("m");
export const grove = fifth({
  id: "reasoning-g5-parts-grove",
  section: "1-5-4 대분수의 뺄셈",
  title: "나무 네 그루의 키",
  insight:
    "여섯 차 중 큰 세 차만 보고 공통으로 쓰인 나무를 판별한다. 대분수의 차로 나머지 거리를 되찾고, 양 끝을 바꾸어도 같은 값이 되는 경우를 구별해야 한다.",
  cases: records.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^키가 서로 다른 나무 네 그루 중에서 두 그루씩 짝지어 키 차이를 모두 재었다\. 여섯 값을 큰 것부터 차례로 적었더니 처음 세 값은 ${length}, ${length}, ${length}이다\. 같은 값도 나온 횟수만큼 적었다\.\n\n네 그루를 키가 작은 순서로 세웠을 때 이웃한 두 그루의 키 차이 세 개를 차례로 묶어 \$\\mathrm\{m\}\$ 단위로 모두 구하고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const qs = [0, 3, 6].map((k) => readMixed(data, k));
    const scale = qs.reduce((s, q) => s * q[2], 1);
    const [width, second, third] = qs.map(
      ([w, n, d]) => (w * d + n) * (scale / d),
    );
    if (!(width > second && second >= third && second + third > width))
      throw Error("서로 다른 네 키가 정해지지 않습니다.");
    // Both middle heights must have a reported gap to at least one end.
    // Rebuild the complete six comparisons, including repeated distances.
    const choices = [
      ...new Set([second, third, width - second, width - third]),
    ].sort((a, b) => a - b);
    const found: string[] = [];
    for (const a of choices)
      for (const b of choices) {
        if (a >= b) continue;
        const heights = [0, a, b, width];
        const differences = heights
          .flatMap((h, i) => heights.slice(i + 1).map((k) => k - h))
          .sort((x, y) => y - x);
        if (
          differences[0] === width &&
          differences[1] === second &&
          differences[2] === third
        )
          found.push(answerRow([a, b - a, width - b], scale));
      }
    return requireList(found).join(", ");
  },
});
