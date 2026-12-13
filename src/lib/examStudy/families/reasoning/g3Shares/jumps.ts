import type { ReasoningCase } from "../types";
import {
  fraction,
  list,
  mark,
  minus,
  mixed,
  mixedNumbers,
  n,
  plus,
  range,
  read,
  requireGivens,
  shares,
  times,
  tuple,
} from "./common";

type Facts = readonly [
  denominator: number,
  whole: number,
  part: number,
  short: number,
  long: number,
];
const routes: readonly Facts[] = [
  [4, 1, 2, 1, 2],
  [4, 2, 2, 1, 2],
  [4, 3, 3, 2, 3],
  [6, 1, 2, 1, 2],
  [6, 1, 3, 1, 3],
  [6, 1, 4, 1, 2],
  [8, 1, 2, 1, 2],
  [9, 1, 3, 2, 3],
  [4, 2, 1, 1, 2],
  [4, 2, 2, 1, 3],
  [4, 3, 1, 2, 3],
  [5, 2, 1, 1, 3],
  [5, 3, 1, 2, 6],
  [6, 3, 1, 3, 4],
  [7, 3, 1, 2, 6],
  [7, 2, 2, 2, 6],
];
const display = (ways: number[][]) =>
  `${n(ways[0].length)}번, ${ways.map(tuple).sort().join(", ")}`;

function make([denominator, whole, part, short, long]: Facts): ReasoningCase {
  const full = denominator * whole;
  const target = full + part;
  const end = mixed(whole, part, denominator);
  const stops = range(1, whole).map((i) => denominator * i);
  const proof: string[] = [];
  let next = new Map<number, number[][]>([[target, [[]]]]);
  while (!next.has(0)) {
    const at = new Map<number, number[][]>();
    const lines: string[] = [];
    for (const [finish, suffixes] of next) {
      const possibilities: string[] = [];
      for (const distance of [short, long]) {
        if (distance > finish) {
          possibilities.push(`${distance}칸을 거슬러 가면 출발점을 지난다.`);
          continue;
        }
        const prior = finish - distance;
        if (stops.includes(prior)) {
          possibilities.push(
            `${minus(finish, distance)}은 자연수 눈금이라 뺀다.`,
          );
          continue;
        }
        possibilities.push(`${minus(finish, distance)}은 가능하다.`);
        at.set(prior, [
          ...(at.get(prior) ?? []),
          ...suffixes.map((row) => [distance, ...row]),
        ]);
      }
      lines.push(`${finish}칸째에서 거꾸로 세면 ${possibilities.join(" ")}`);
    }
    requireGivens(at.size > 0);
    const count = next.values().next().value![0].length + 1;
    const summary = at.has(0)
      ? `처음으로 출발점 ${0}이 나온다.`
      : `가능한 위치는 ${list([...at.keys()].sort((a, b) => a - b))}칸째뿐이다.`;
    proof.push(
      `도착까지 ${count}번 남은 위치를 찾는다. ${lines.join(" ")} ${summary}`,
    );
    next = at;
  }
  const paths = next.get(0)!;
  const minimum = paths[0].length;
  const answer = display(paths);
  const direct = range(1, minimum).find((length) =>
    range(0, length).some((q) => q * long + (length - q) * short === target),
  )!;
  const check = paths.map((row) => {
    let position = 0;
    const sums = row.map((jump) => {
      const calc = plus(position, jump);
      position += jump;
      return calc;
    });
    return `${tuple(row)} 순서로 뛰면 ${sums.join(", ")}이다. 자연수 눈금에 멈추지 않고 ${target}칸째에 닿는다.`;
  });
  return {
    parameters: { denominator, whole, part, short, long },
    branch:
      direct < minimum
        ? "자연수 눈금 때문에 횟수가 늘어남"
        : "가장 짧은 횟수에서 순서만 제한",
    content: `한 칸의 크기가 ${fraction(1, denominator)}인 수직선에서 $0$부터 오른쪽으로 한 번에 ${short}칸이나 ${long}칸씩 뛰어 ${end}에 도착하려고 합니다. 자연수가 적힌 눈금은 뛰어넘을 수 있지만 그 위에 내려서면 안 됩니다. 가장 적게 뛰는 횟수와 그때 뛰는 칸 수의 순서를 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `한 칸의 크기가 ${fraction(1, denominator)}이므로 전체 $1$은 ${denominator}칸이다. ${whole}은 ${times(denominator, whole)}칸이고, ${part}칸을 더 가면 ${plus(full, part)}칸이다. 따라서 ${end}은 ${fraction(target, denominator)}과 같아 도착점은 ${target}칸째이다.`,
      `자연수 눈금까지의 칸 수를 구하면 ${range(1, whole)
        .map((i) => times(denominator, i))
        .join(
          ", ",
        )}이다. ${list(stops)}칸째에는 멈출 수 없다. 그다음 자연수까지는 ${plus(full, denominator)}칸으로 도착점을 지난다.`,
      `매번 오른쪽으로만 뛰므로 한 번 뛰기 전의 위치는 도착한 곳에서 ${short}칸 또는 ${long}칸 왼쪽이다. 도착점에서 한 번씩 거꾸로 세면 출발점이 처음 나올 때까지 더 짧은 길을 빠짐없이 확인할 수 있다.`,
      ...proof,
      `그보다 적게 거슬러 갔을 때에는 출발점이 없었다. ${minimum}번 만에 처음으로 출발점에 닿는다. 같은 위치로 오는 두 길이 있으면 둘 다 남겨 두고, 거꾸로 센 칸 수를 끝에서부터 읽어 실제 순서를 확인한다.`,
      ...check,
      `모든 위치에서 두 가지 길이를 모두 살폈으므로 더 짧은 길도 빠진 순서도 없다. 따라서 가장 적은 횟수와 그때의 순서는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${end}을 ${fraction(target, denominator)}으로 바꾸고 도착점과 내려설 수 없는 ${list(stops)}칸째를 구별한다.`,
        `$1$이 ${denominator}칸이므로 ${whole}이 ${full}칸임을 설명한다.`,
        `출발점부터 ${denominator}칸마다 표시하고 마지막 표시에서 ${part}칸을 세어 목표를 잡는다.`,
        `자연수 부분 ${whole}을 그대로 칸 수로 읽어 ${whole + part}칸을 목표로 잡는다.`,
      ),
      mark(
        `${target}칸째에서 ${short}칸과 ${long}칸을 거슬러 가는 경우를 빠짐없이 살펴 ${minimum}번보다 적게는 안 됨을 보인다.`,
        `도착하기 한 번 전의 두 위치를 살펴 자연수인 경우를 뺀다.`,
        `출발점에서 가능한 다음 위치를 차례로 적어 ${target}칸째가 처음 나오는 횟수를 확인한다.`,
        `${denominator}칸째를 뛰어넘는 것까지 금지한다.`,
      ),
      mark(
        `${paths.length}가지에서 멈추는 칸을 차례로 구해 자연수 눈금을 피하고 ${end}에 닿음을 확인한다.`,
        `${tuple(paths[0])} 순서가 실제로 가능함을 확인한다.`,
        `${minimum}번 중 긴 쪽으로 뛸 자리를 모두 바꾸어 놓고 중간에 금지된 ${list(stops)}칸째를 밟는 순서를 뺀다.`,
        `같은 칸까지 같은 횟수로 오면 순서가 달라도 한 가지로만 센다.`,
      ),
    ],
  };
}

export const jumps = shares({
  id: "reasoning-g3-shares-jumps",
  section: mixedNumbers,
  difficulty: "심화상",
  title: "수직선 위의 뜀뛰기",
  insight:
    "대분수와 자연수의 위치를 같은 칸 수로 읽고, 뛰어넘어도 되는 눈금과 멈출 수 있는 눈금을 구별해야 한다. 같은 자리에 닿는 다른 순서도 찾아야 한다.",
  cases: routes.map(make),
  solve(content, figure) {
    const [d, a, b, c, r, s] = read(
      content,
      figure,
      /^한 칸의 크기가 \$\\frac\{1\}\{([2-9])\}\$인 수직선에서 \$0\$부터 오른쪽으로 한 번에 \$([1-9])\$칸이나 \$([1-9])\$칸씩 뛰어 \$([1-9])\\frac\{([1-9])\}\{([2-9])\}\$에 도착하려고 합니다\. 자연수가 적힌 눈금은 뛰어넘을 수 있지만 그 위에 내려서면 안 됩니다\. 가장 적게 뛰는 횟수와 그때 뛰는 칸 수의 순서를 모두 구하고 이유를 설명하세요\.$/,
    ).map(Number);
    requireGivens(r < d && d === s && a !== b);
    // Work forward. Each position keeps every equally short path to it.
    // Advancing the cell counter directly also locates the mixed number.
    const ways: number[][][] = [[[]]];
    let units = 0,
      tail = 0;
    for (let i = 1; units !== c || tail !== r; i++) {
      tail++;
      if (tail === d) {
        units++;
        tail = 0;
        ways.push([]);
        continue;
      }
      const routes = [a, b].flatMap((j) =>
        (ways[i - j] ?? []).map((path) => [...path, j]),
      );
      const fewest = routes.reduce((v, p) => Math.min(v, p.length), Infinity);
      ways.push(routes.filter((path) => path.length === fewest));
    }
    const last = ways[ways.length - 1];
    requireGivens(last.length > 0);
    return display(last);
  },
});
