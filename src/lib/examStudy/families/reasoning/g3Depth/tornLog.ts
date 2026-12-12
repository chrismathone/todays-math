import type { ReasoningCase } from "../types";
import { minus, plus, range, times } from "./shared";

// Positions refer to the surviving lines, before the missing line is
// inserted. All 16 masks differ, independently of the printed numbers.
type Log = readonly [
  lines: number,
  i: number,
  high: number,
  j: number,
  low: number,
  k: number,
  quotient: number,
];
const logs: readonly Log[] = [
  [4, 0, 7, 2, 1, 3, 3],
  [5, 1, 3, 3, 1, 2, 4],
  [4, 1, 5, 3, 1, 2, 5],
  [6, 1, 5, 4, 1, 5, 6],
  [5, 0, 5, 3, 2, 1, 7],
  [6, 1, 5, 3, 1, 0, 8],
  [5, 2, 2, 4, 1, 0, 6],
  [6, 2, 3, 4, 1, 3, 10],
  [6, 0, 4, 4, 1, 3, 11],
  [5, 1, 4, 3, 1, 4, 3],
  [6, 1, 4, 5, 2, 4, 4],
  [6, 1, 3, 4, 1, 2, 5],
  [6, 0, 6, 3, 2, 5, 6],
  [6, 2, 6, 4, 1, 1, 7],
  [5, 1, 5, 4, 2, 2, 8],
  [6, 1, 4, 3, 1, 5, 9],
];

const record = ([q, r]: readonly (number | null)[]) =>
  `$${q ?? "\\square"}\\cdots ${r ?? "\\square"}$`;

function make([lines, i, high, j, low, k, quotient]: Log): ReasoningCase {
  const visible = range(0, lines - 1).map((t) => [
    t === k ? quotient : null,
    t === i ? high : t === j ? low : null,
  ]);
  const gap = j - i;
  const outside = high + gap - low,
    inside = outside + 1;
  const candidates = range(1, lines - 1).map((cut) => {
    const shifted = (p: number) => (p < cut ? p : p + 1);
    const between = i < cut && cut <= j;
    const d = between ? inside : outside;
    const rem: number[] = [],
      qs: number[] = [];
    rem[shifted(i)] = high;
    for (let t = shifted(i); t > 0; t--)
      rem[t - 1] = rem[t] === 0 ? d - 1 : rem[t] - 1;
    for (let t = shifted(i); t < lines; t++)
      rem[t + 1] = rem[t] === d - 1 ? 0 : rem[t] + 1;
    qs[shifted(k)] = quotient;
    for (let t = shifted(k); t > 0; t--)
      qs[t - 1] = qs[t] - Number(rem[t] === 0);
    for (let t = shifted(k); t < lines; t++)
      qs[t + 1] = qs[t] + Number(rem[t + 1] === 0);
    const q = qs[cut],
      r = rem[cut];
    const restored = qs.map((n, t) => record([n, rem[t]]));
    const changes = range(1, lines)
      .filter((t) => rem[t] === 0)
      .map((t) =>
        t <= shifted(k)
          ? `${t + 1}번째에서 한 줄 위로 가면 몫은 ${minus(qs[t], 1)}이다.`
          : `${t + 1}번째로 내려오면 몫은 ${plus(qs[t - 1], 1)}이다.`,
      );
    return { cut, d, q, r, restored, missing: restored[cut], between, changes };
  });
  const group = (d: number) =>
    candidates.filter((t) => t.d === d).sort((a, b) => a.q - b.q || a.r - b.r);
  const answer = [outside, inside]
    .map(
      (d) =>
        `나누는 수가 ${d}일 때 ${group(d)
          .map((t) => t.missing)
          .join(", ")}`,
    )
    .join(" / ");
  const example = group(inside)[0]!;
  return {
    parameters: { visible },
    branch: i > 0 && j < lines - 1 ? "both-sides" : "one-side",
    content: `위에서부터 1씩 커지는 수를 모두 같은 수로 나누어 한 줄에 한 번씩 몫과 나머지를 적었습니다. 나누어떨어져도 나머지 자리에 0을 썼습니다. 첫 줄과 끝 줄은 그대로 두고 중간 한 줄을 잘라 냈습니다. 남은 줄은 위에서부터 ${visible.map(record).join(", ")}입니다. $\\square$는 가려진 자리이며 안의 수는 서로 다를 수 있습니다. 나누는 수와 잘라 낸 줄의 기록을 짝지어 가능한 경우를 모두 구하고 그 까닭을 설명하세요.`,
    answer,
    steps: [
      `기록에서 $\\cdots$ 앞은 몫, 뒤는 나머지이다. 나누어지는 수가 1 커질 때 나머지도 1 커지다가 나누는 수에 닿으면 나머지는 0으로 돌아가고 몫이 1 커진다.`,
      `남은 줄의 ${i + 1}번째와 ${j + 1}번째에서 나머지는 ${high}에서 ${low}로 작아졌다. 따라서 그 사이에 0으로 돌아온 적이 있다. 남은 줄로는 ${minus(j + 1, i + 1)}칸 떨어져 있고, 잘라 낸 줄이 그 사이에 있으면 ${plus(gap, 1)}칸 떨어져 있었다.`,
      `나머지 ${high}가 있었으므로 나누는 수는 적어도 ${plus(high, 1)}이다. 처음 0이 되기까지 적어도 한 칸, 다음 0까지 다시 적어도 ${high + 1}칸이 필요하다. 합하면 적어도 ${plus(1, high + 1)}칸으로 ${gap + 1}칸보다 길어 딱 한 번만 0으로 돌아왔다.`,
      `0으로 돌아올 때는 나머지를 계속 1씩 늘린 수에서 나누는 수만큼 한 번 뺀 것과 같다. 잘린 줄이 두 표시 밖이면 ${plus(high, gap)}에서 ${low}가 남아야 하므로 나누는 수는 ${minus(high + gap, low)}이다. 사이에 있으면 ${plus(high, gap + 1)}에서 ${low}가 남아야 하므로 ${minus(high + gap + 1, low)}이다.`,
      `남은 줄 사이에 한 줄을 되넣을 곳은 ${minus(lines, 1)}곳이다. 첫 나머지 위쪽에 ${i}곳, 두 나머지 사이에 ${gap}곳, 둘째 나머지 아래쪽에 ${lines - 1 - j}곳이다. 나머지 ${high}인 곳을 기준으로 나머지를 앞뒤로 이어 쓴다. 0의 바로 위에는 나누는 수보다 1 작은 나머지가 온다. 남은 줄의 ${k + 1}번째에 적힌 몫 ${quotient}에서부터 몫을 채운다. 거꾸로 갈 때에는 나머지 0에서 바로 윗줄로 갈 때만 몫을 1 줄인다.`,
      ...candidates.map(
        (t) =>
          `남은 줄의 ${t.cut}번째 다음에 한 줄을 넣으면 두 표시 ${t.between ? "사이" : "밖"}이므로 나누는 수는 ${t.d}이다. ${t.changes.join(" ")} 위에서부터 ${t.restored.join(", ")}이다. 넣은 줄은 ${plus(t.cut, 1)}번째인 ${t.missing}이고, 실제로 ${times(t.d, t.q)}, ${plus(t.d * t.q, t.r)}이므로 ${t.d * t.q + t.r}을 나눈 기록이다.`,
      ),
      `각 경우에 넣은 줄을 다시 빼면 남아 있는 몫 ${quotient}와 두 나머지 ${high}, ${low}의 자리가 모두 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 나머지 ${high}, ${low}를 읽고 그 사이가 ${gap}칸 또는 ${gap + 1}칸이어서 0으로 딱 한 번 돌아옴을 보인다.`,
        partial: `몫과 나머지를 구별하여 ${high}에서 ${low}로 가는 도중에 0으로 돌아옴을 알아낸다.`,
        alternative: `나누는 수를 ${high + 1}부터 하나씩 늘려 나머지를 직접 적고, ${high + gap + 1}보다 크면 나머지가 작아질 수 없음을 보인다.`,
        error: `$\\cdots$ 앞의 ${quotient}를 나머지로 읽어 0으로 돌아오는 곳을 잘못 정한다.`,
      },
      {
        full: `빠진 자리가 두 나머지 사이일 때 ${inside}, 밖일 때 ${outside}가 되는 까닭을 설명하고 가능한 ${lines - 1}곳을 모두 찾는다.`,
        partial: `잘린 줄이 두 표시 사이인 경우에 나누는 수 ${inside}를 바르게 구한다.`,
        alternative: `나누는 수마다 0부터 나누는 수보다 하나 작은 수까지 반복해 적고 두 표시를 남길 수 있는 자리만 고른다.`,
        error: `빠진 한 줄을 세지 않아 나누는 수가 반드시 ${outside}라고 한다.`,
      },
      {
        full: `몫 ${quotient}의 자리를 지키면서 빠진 줄의 몫과 나머지를 모두 복원하고 표기 순서를 확인한다.`,
        partial: `나누는 수가 ${inside}일 때 ${example.missing}처럼 쓸 수 있는 까닭을 설명한다.`,
        alternative: `몫 ${quotient}인 줄의 원래 수를 구하고 위아래로 1씩 바꾼 수를 직접 나누어 남은 기록과 잘린 줄을 확인한다.`,
        error: `나머지가 0으로 돌아와도 몫을 그대로 두어 모든 기록의 몫을 ${quotient}라고 적는다.`,
      },
    ],
  };
}

export const tornCases = logs.map(make);
