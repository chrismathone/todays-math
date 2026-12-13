import type { ReasoningCase } from "../types";
import {
  decimal,
  decimalOrder,
  list,
  mark,
  minus,
  n,
  notation,
  plus,
  read,
  requireGivens,
  shares,
} from "./common";

type Facts = readonly [
  cards: readonly number[],
  position: number,
  shown: number,
  left: number,
  right: number,
];
const rows: readonly Facts[] = [
  [[26, 19, 33, 21, 17], 1, 17, 3, 3],
  [[37, 28, 63, 23, 42], 5, 23, 2, 4],
  [[74, 33, 49, 41, 36], 1, 36, 3, 3],
  [[47, 31, 61, 44, 58], 4, 44, 3, 3],
  [[65, 84, 67, 71, 62], 2, 65, 4, 2],
  [[32, 16, 21, 34, 18], 4, 21, 3, 3],
  [[67, 92, 83, 51, 54], 2, 67, 4, 2],
  [[93, 56, 58, 65, 69], 3, 69, 4, 2],
  [[22, 36, 45, 29, 34], 1, 22, 2, 3],
  [[63, 59, 57, 74, 68], 5, 59, 3, 2],
  [[46, 88, 65, 86, 48], 2, 46, 2, 3],
  [[71, 26, 49, 44, 79], 4, 44, 3, 2],
  [[33, 25, 59, 28, 54], 2, 28, 3, 2],
  [[69, 43, 61, 49, 57], 3, 43, 3, 2],
  [[28, 55, 31, 33, 26], 3, 31, 2, 3],
  [[83, 42, 51, 46, 52], 3, 52, 3, 2],
];
const printRow = (values: readonly number[]) =>
  n(`(${values.map(notation).join(", ")})`);
const printOrders = (rows: number[][]) => rows.map(printRow).sort().join(", ");

function choose(values: number[], count: number): number[][] {
  if (!count) return [[]];
  return values.flatMap((v, i) =>
    choose(values.slice(i + 1), count - 1).map((rest) => [v, ...rest]),
  );
}

// Read each side from the outside towards the peak. With five records
// across the two readings exactly one of the four side entries is silent.
function orders(values: number[], count: number) {
  const [a, b, c] = values;
  if (count === values.length) return [values];
  if (values.length === 2) return [[b, a]];
  return [
    [a, c, b],
    [b, a, c],
    [b, c, a],
  ];
}
function increasing(row: number[]) {
  return row.filter((v, i) => row.slice(0, i).every((x) => x < v));
}

function make([cards, position, shown, left, right]: Facts): ReasoningCase {
  const sorted = [...cards].sort((a, b) => a - b);
  const peak = sorted[4];
  const others = sorted.filter((x) => x !== peak && x !== shown);
  const visible = left + right - 1;
  const distinct = Array.from(new Set(sorted.map((v) => Math.floor(v / 10))));
  const ties = distinct.flatMap((d) => {
    const digits = sorted
      .filter((v) => Math.floor(v / 10) === d)
      .map((v) => v % 10);
    return digits.length > 1
      ? [`왼쪽이 ${d}인 수는 오른쪽이 ${n(digits.join("<"))}인 순서이다.`]
      : [];
  });
  const options: number[][] = [];
  const proof: string[] = [];
  for (let p = left; p <= 6 - right; p++) {
    if (position === p) {
      proof.push(
        `${p}번째에는 ${decimal(shown)}이 있으므로 ${decimal(peak)}은 이 자리에 올 수 없다.`,
      );
      continue;
    }
    const inLeft = position < p;
    const near = inLeft ? p - 1 : 5 - p;
    const groups = choose(others, near - 1);
    const extra = left !== p ? "왼쪽" : "오른쪽";
    const length = left !== p ? p - 1 : 5 - p;
    proof.push(
      `가장 큰 수 ${decimal(peak)}이 ${p}번째이면 왼쪽에는 ${minus(p, 1)}개, 오른쪽에는 ${minus(5, p)}개가 놓인다. ${decimal(shown)}은 ${inLeft ? "왼쪽" : "오른쪽"}에 놓인다. ${near === 1 ? "이쪽에는 이 수만 놓인다." : `이쪽에 함께 놓을 ${minus(near, 1)}개를 나머지 ${others.map(decimal).join(", ")} 중에서 고른다.`}`,
    );
    if (visible === 4) {
      proof.push(
        `${extra}에서 읽으면 가장 큰 수까지 ${length + 1}개를 읽어 ${length}개만 적으므로 그쪽에서 한 수가 빠진다. ${length === 2 ? "그쪽 두 수는 큰 것부터 읽어야 뒤의 작은 수가 빠진다." : "그쪽 세 수 중 첫 수가 가장 크면 뒤의 두 수가 모두 빠진다. 가장 작은 수가 처음이면 나머지 둘은 큰 것부터 읽어야 하나만 빠진다. 가운데 크기의 수가 처음이면 가장 작은 수만 빠지므로 뒤의 두 수는 어느 순서로 읽어도 된다."} 반대쪽은 읽는 순서대로 커져야 한다.`,
      );
    }
    for (const group of groups) {
      const withShown = [shown, ...group].sort((a, b) => a - b);
      const rest = others.filter((v) => !group.includes(v));
      const l = inLeft ? withShown : rest,
        r = inLeft ? rest : withShown;
      const leftWays = orders(l, left - 1),
        rightWays = orders(r, right - 1);
      const trials = leftWays.flatMap((before) =>
        rightWays.map((after) => [...before, peak, ...[...after].reverse()]),
      );
      const good = trials.filter((row) => row[position - 1] === shown);
      options.push(...good);
      const describe = (v: number[]) =>
        v.length === 1 ? decimal(v[0]) : printRow(v);
      const targets = trials.map((row) => row[position - 1]);
      proof.push(
        `양 끝에서 ${decimal(peak)} 바로 앞까지 읽는 순서가 왼쪽은 ${leftWays.map(describe).join(" 또는 ")}, 오른쪽은 ${rightWays.map(describe).join(" 또는 ")}인 경우이다. 왼쪽에서 ${position}번째 수는 ${targets.length === 1 ? "" : "차례로 "}${targets.map(decimal).join(", ")}이므로 ${good.length === 0 ? `${decimal(shown)}과 맞는 줄이 없다.` : `${printOrders(good)}만 남는다.`}`,
      );
    }
  }
  const answer = printOrders(options);
  return {
    parameters: { cards, position, shown, left, right },
    branch:
      visible === 5
        ? "모든 수를 한쪽에서라도 적는 경우"
        : "어느 쪽에서도 적히지 않는 수가 있는 경우",
    content: `${cards.map(decimal).join(", ")}를 한 줄로 놓았습니다. 한쪽 끝부터 읽으며 첫 수와 그 뒤로 앞서 읽은 모든 수보다 큰 수만 적습니다. 왼쪽부터 읽으면 ${left}개, 오른쪽부터 읽으면 ${right}개를 적습니다. 왼쪽에서 ${position}번째 수가 ${decimal(shown)}일 때, 가능한 순서를 왼쪽부터 빠짐없이 쓰고 그 이유를 설명하세요.`,
    answer,
    steps: [
      `소수점 왼쪽 숫자가 작은 수부터 놓으면 왼쪽 숫자는 ${list(distinct)} 순으로 커진다. ${ties.join(" ")} 따라서 ${n(sorted.map(notation).join("<"))}이다.`,
      `어느 쪽에서 읽어도 ${decimal(peak)}은 가장 크므로 반드시 적고 그 뒤에는 더 큰 수가 없어 더는 적지 않는다. 따라서 이 수만 양쪽에서 다 적는다. 적은 수는 모두 ${plus(left, right)}개이고 두 번 적은 수를 한 번만 세면 ${minus(left + right, 1)}개이다.`,
      `왼쪽에서 ${left}개를 적으려면 ${decimal(peak)}은 왼쪽에서 빨라도 ${left}번째이다. 오른쪽에서 ${right}개를 적어야 하므로 오른쪽에 적어도 ${minus(right, 1)}개가 더 있어야 한다. 그러므로 왼쪽에서 늦어도 ${minus(5, right - 1)}번째이다.`,
      `${visible === 5 ? "모든 수를 적으므로 양 끝에서 가장 큰 수까지 각각 읽는 대로 커져야 한다." : `${minus(5, visible)}개는 어느 쪽에서도 적지 않는다. 가장 큰 수의 어느 쪽에서 이 수가 빠지는지 가려야 한다.`} 오른쪽 끝부터 읽는 순서는 줄에 놓을 때 거꾸로 쓴다.`,
      ...proof,
      ...options.map(
        (row) =>
          `${printRow(row)}에서 왼쪽부터 적으면 ${printRow(increasing(row))}로 ${left}개, 오른쪽부터 적으면 ${printRow(increasing([...row].reverse()))}로 ${right}개이다. ${position}번째 수도 ${decimal(shown)}으로 맞는다.`,
      ),
      `가장 큰 수의 자리와 그 양쪽에 놓을 수를 모두 살폈으므로 가능한 순서는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `소수점 양쪽을 차례로 비교해 ${decimal(peak)}만 두 번 적는 까닭과 이 수가 ${left}번째보다 앞이나 ${6 - right}번째보다 뒤에 올 수 없는 까닭을 밝힌다.`,
        `다섯 수의 크기를 바르게 비교하여 가장 큰 ${decimal(peak)}을 정한다.`,
        `다섯 자리에 ${decimal(peak)}을 한 번씩 놓고 각 끝에서 적을 수 있는 수가 ${left}개와 ${right}개에 못 미치는 자리를 지운다.`,
        `${decimal(peak)} 뒤에도 바로 앞의 수보다 크기만 하면 적는다고 본다.`,
      ),
      mark(
        `양 끝에서 적은 서로 다른 수가 ${visible}개임을 이용하여 ${visible === 5 ? "양쪽 모두 읽는 대로 커지는" : "한쪽에서만 한 수를 적지 않는"} 모든 순서를 찾는다.`,
        `오른쪽에서 읽어 ${decimal(peak)}까지 ${right}개를 적는 한 가지 순서를 만든다.`,
        `${decimal(shown)}을 ${position}번째에 둔 뒤 나머지 네 수를 한 번씩 놓는 방법을 첫 자리부터 갈라 양끝에서 읽어 본다.`,
        visible === 5
          ? "한쪽에서 큰 수 다음에 작은 수가 나와도 모두 적을 수 있다고 본다."
          : "양쪽에서 한 수씩 빠져도 된다고 본다.",
      ),
      mark(
        `${position}번째가 ${decimal(shown)}인 ${options.length}가지에 대해 실제로 양쪽에서 적는 수를 확인한다.`,
        `${printRow(options[0])}에서 왼쪽부터 적는 ${left}개를 찾는다.`,
        `각 줄을 뒤집어서도 처음부터 읽으며 새로 가장 큰 수에 표시해 ${right}개인지 확인한다.`,
        `오른쪽 끝에서 적은 순서를 왼쪽부터 그대로 옮긴다.`,
      ),
    ],
  };
}

export const records = shares({
  id: "reasoning-g3-shares-records",
  section: decimalOrder,
  difficulty: "심화상",
  title: "양쪽에서 읽은 다섯 수",
  insight:
    "양쪽에서 공통으로 적는 수의 자리를 제한한 뒤, 적히지 않은 수가 있다면 어느 쪽에 놓여야 하는지 가려야 한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const data = read(
      content,
      figure,
      /^\$(\d\.[1-9])\$, \$(\d\.[1-9])\$, \$(\d\.[1-9])\$, \$(\d\.[1-9])\$, \$(\d\.[1-9])\$(?:을|를) 한 줄로 놓았습니다\. 한쪽 끝부터 읽으며 첫 수와 그 뒤로 앞서 읽은 모든 수보다 큰 수만 적습니다\. 왼쪽부터 읽으면 \$([1-5])\$개, 오른쪽부터 읽으면 \$([1-5])\$개를 적습니다\. 왼쪽에서 \$([1-5])\$번째 수가 \$(\d\.[1-9])\$일 때, 가능한 순서를 왼쪽부터 빠짐없이 쓰고 그 이유를 설명하세요\.$/,
    );
    const numbers = data.slice(0, 5);
    const [l, r, pos] = data.slice(5, 8).map(Number);
    requireGivens(new Set(numbers).size === 5 && numbers.includes(data[8]));
    const matches: string[] = [];
    function tally(row: string[]) {
      let high = -1,
        count = 0;
      for (const v of row)
        if (Number(v) > high) {
          high = Number(v);
          count++;
        }
      return count;
    }
    function place(row: string[]) {
      if (row.length === 5) {
        if (tally(row) === l && tally([...row].reverse()) === r)
          matches.push(n(`(${row.join(", ")})`));
        return;
      }
      for (const v of numbers) {
        if (row.includes(v) || (row.length === pos - 1 && v !== data[8]))
          continue;
        place([...row, v]);
      }
    }
    place([]);
    requireGivens(matches.length > 0);
    return matches.sort().join(", ");
  },
});
