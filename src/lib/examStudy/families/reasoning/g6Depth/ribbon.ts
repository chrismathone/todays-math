import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  lcm,
  numbers,
  range,
  readPrompt,
  requireResults,
} from "../upper/shared";
import { reduced } from "./measures";
import { printed } from "./print";

type Length = [number, number];
type Ribbon = [
  [Length, Length, Length],
  cut: Length,
  margin: Length,
  rule: "first" | "last" | "single",
  left: boolean,
  strict: boolean,
];

const ribbons: Ribbon[] = [
  [
    [
      [1, 12],
      [1, 8],
      [7, 8],
    ],
    [1, 3],
    [1, 8],
    "last",
    true,
    false,
  ],
  [
    [
      [1, 4],
      [7, 12],
      [3, 4],
    ],
    [3, 8],
    [1, 12],
    "last",
    true,
    true,
  ],
  [
    [
      [3, 10],
      [1, 2],
      [5, 6],
    ],
    [2, 5],
    [1, 10],
    "last",
    false,
    false,
  ],
  [
    [
      [1, 6],
      [5, 6],
      [8, 9],
    ],
    [1, 2],
    [1, 9],
    "last",
    false,
    true,
  ],
  [
    [
      [1, 12],
      [1, 8],
      [3, 4],
    ],
    [1, 3],
    [1, 8],
    "single",
    true,
    false,
  ],
  [
    [
      [1, 6],
      [3, 5],
      [7, 10],
    ],
    [1, 2],
    [1, 10],
    "single",
    true,
    true,
  ],
  [
    [
      [1, 12],
      [5, 12],
      [2, 3],
    ],
    [3, 8],
    [1, 4],
    "single",
    false,
    false,
  ],
  [
    [
      [1, 8],
      [5, 8],
      [11, 12],
    ],
    [1, 2],
    [1, 12],
    "single",
    false,
    true,
  ],
  [
    [
      [1, 4],
      [5, 6],
      [7, 8],
    ],
    [1, 3],
    [1, 8],
    "first",
    true,
    false,
  ],
  [
    [
      [1, 4],
      [1, 2],
      [7, 12],
    ],
    [3, 8],
    [1, 12],
    "first",
    true,
    true,
  ],
  [
    [
      [1, 8],
      [5, 6],
      [11, 12],
    ],
    [1, 2],
    [1, 12],
    "first",
    false,
    false,
  ],
  [
    [
      [1, 8],
      [5, 6],
      [7, 8],
    ],
    [5, 12],
    [1, 4],
    "first",
    false,
    true,
  ],
];

const metre = (n: string) => `$${n}\\,\\mathrm{m}$`;
const fraction = ([n, d]: Length) => `\\frac{${n}}{${d}}`;

function ribbonCase([
  lengths,
  cut,
  margin,
  rule,
  left,
  strict,
]: Ribbon): ReasoningCase {
  const restriction = {
    first: "맨 처음 만든 깃발 안에는 이음매가 없어야 합니다.",
    last: "마지막으로 만든 깃발 안에는 이음매가 없어야 합니다.",
    single: "한 깃발 안에 이음매가 두 개 들어가면 안 됩니다.",
  }[rule];
  const side = left ? "왼쪽" : "오른쪽";
  const compare = strict ? "초과" : "이상";
  const inputs = [...lengths, cut, margin];
  const d = inputs.reduce((old, [, den]) => lcm(old, den), 1);
  const spans = inputs.map(([n, den]) => (d / den) * n);
  const [a, b, c, unit, limit] = spans;
  const total = a + b + c,
    flags = Math.floor(total / unit),
    tail = total % unit;
  const cuts = range(1, flags).map((n) => n * unit);
  const labels = ["가", "나", "다"];
  const positions = [
    ...new Set([a, b, c, total - a, total - b, total - c]),
  ].sort((u, v) => u - v);
  const seams = positions.map((position) => {
    const right = cuts.findIndex((n) => n > position);
    const free = right < 0 || cuts.includes(position);
    const edge = free ? 0 : right + 1;
    const distance = free
      ? 0
      : left
        ? position - right * unit
        : cuts[right] - position;
    const ok = free || (strict ? distance > limit : distance >= limit);
    const measure = left
      ? `${position}-${right * unit}`
      : `${cuts[right]}-${position}`;
    const work = free
      ? `왼쪽에서 $${position}$칸 뒤는 ${cuts.includes(position) ? "자르는 선과 일치한다" : "자투리에 있다"}.`
      : `왼쪽에서 $${position}$칸 뒤는 $${edge}$번째 깃발 안이다. ${side} 끝에서 $${measure}=${distance}$칸이므로 거리 조건에 ${ok ? "맞는다" : "맞지 않는다"}.`;
    return { position, edge, ok, work };
  });
  const orders = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ].map(([i, j, k]) => {
    const x = seams.find((s) => s.position === spans[i])!;
    const y = seams.find((s) => s.position === spans[i] + spans[j])!;
    const off =
      rule === "single"
        ? x.edge !== 0 && x.edge === y.edge
        : [x.edge, y.edge].includes(rule === "first" ? 1 : flags);
    const bad = !x.ok || !y.ok;
    const order = [labels[i], labels[j], labels[k]].join("→");
    const why = bad
      ? `왼쪽에서 $${x.ok ? y.position : x.position}$칸 뒤의 이음매는 거리 조건에 맞지 않는다.`
      : off
        ? rule === "single"
          ? `한 깃발에 이음매가 두 개 들어간다.`
          : `${rule === "first" ? "첫" : "마지막"} 깃발에 이음매가 들어간다.`
        : `거리와 이음매 수 조건에 모두 맞는다.`;
    return {
      order,
      x,
      y,
      off,
      bad,
      work: `${order} 순서면 이음매는 $${x.position}$칸, $${x.position}+${spans[j]}=${y.position}$칸 뒤에 있다. ${why}`,
    };
  });
  const valid = orders.filter((r) => !r.off && !r.bad);
  const counter = orders.find((r) => r.off && !r.bad)!;
  const distanceError = seams.find((s) => !s.ok)!;
  const answer = `$${flags}$장, ${valid.map((r) => r.order).join(", ")}`;
  const common = inputs.map(
    (length, i) =>
      `$${fraction(length)}=\\frac{${length[0]}\\times${d / length[1]}}{${length[1]}\\times${d / length[1]}}=\\frac{${spans[i]}}{${d}}$`,
  );
  return printed({
    parameters: { lengths, cut, margin, rule, left, strict },
    branch: rule,
    content:
      `폭이 같은 띠 가, 나, 다의 길이는 각각 ${lengths.map((r) => metre(fraction(r))).join(", ")}입니다. 세 띠의 끝을 겹치지 않게 맞대어 한 줄로 잇고 왼쪽 끝부터 ${metre(fraction(cut))}씩 빈틈없이 잘라 깃발을 최대한 많이 만듭니다. ` +
      `자르는 선에 놓인 이음매와 자투리의 이음매는 세지 않습니다. ${restriction} 깃발 안의 각 이음매는 그 깃발의 ${side} 끝에서 ${metre(fraction(margin))} ${compare} 떨어져 있어야 합니다. ` +
      `깃발 수와 왼쪽부터 띠를 잇는 순서를 가능한 대로 모두 구하고, 빠짐없이 찾은 과정을 설명하세요.`,
    answer,
    steps: [
      `띠의 순서가 바뀌어도 전체 길이와 자르는 곳은 같다. 깃발 한 장이 몇 번 들어가는지와 두 이음매의 위치를 같은 눈금으로 알아보기 위해 ${metre(`\\frac{1}{${d}}`)}를 한 칸으로 잡는다.`,
      `띠 가, 나, 다의 길이를 통분하면 차례로 ${common.slice(0, 3).join(", ")}이므로 ${numbers([a, b, c])}칸이다. 한 장의 길이와 거리 조건도 ${common[3]}, ${common[4]}이므로 각각 $${unit}$칸, $${limit}$칸이다.`,
      `전체는 $${a}+${b}+${c}=${total}$칸이다. 조각의 크기를 같게 했으므로 $\\frac{${total}}{${d}}\\div\\frac{${unit}}{${d}}=${total}\\div${unit}=${reduced(total, unit)}$이다. $${total}=${unit}\\times${flags}+${tail}$이므로 온전한 깃발은 $${flags}$장이고 $${tail}$칸이 남는다.`,
      `왼쪽 끝에서 ${numbers(cuts)}칸 뒤를 자른다. 이음매가 깃발 안에 있으면 그 깃발의 ${side} 끝에서 $${limit}$칸 ${compare} 떨어져야 한다. 정확히 $${limit}$칸인 곳은 ${strict ? "쓸 수 없다" : "쓸 수 있다"}.`,
      `첫 이음매는 왼쪽 끝에서 첫 띠의 길이만큼 떨어져 있다. 둘째 이음매는 왼쪽 끝에서 앞 두 띠의 길이를 더한 만큼 떨어져 있다. 따라서 이음매가 올 수 있는 곳은 ${numbers(positions)}칸 뒤이다.`,
      ...seams.map((s) => s.work),
      `첫 띠를 하나 정할 때마다 남은 두 띠의 순서가 두 가지이므로 $3\\times2=6$가지가 전부이다. ${restriction.replace("합니다.", "한다.").replace("됩니다.", "된다.")}`,
      ...orders.map((r) => r.work),
      `완성한 $${flags}$장과 자투리를 합하면 ${metre(`\\frac{${unit}\\times${flags}+${tail}}{${d}}=\\frac{${total}}{${d}}`)}로 전체 길이와 맞고 자투리 $${tail}$칸은 한 장의 $${unit}$칸보다 짧다. 따라서 깃발 수와 가능한 순서는 ${answer}로 정해진다.`,
    ],
    methods: [
      {
        full: `분모를 $${d}$로 맞추어 전체를 $${total}$칸, 한 장을 $${unit}$칸으로 나타내고 분자끼리 나눈 몫에서 완성되는 장수와 자투리 $${tail}$칸을 구한다.`,
        partial: `전체 길이를 ${metre(`\\frac{${total}}{${d}}`)}로 모았지만 한 장과 같은 크기의 눈금으로 나누지 못한다.`,
        alternative: `종이띠 그림에 ${metre(fraction(cut))}씩 표시하고 각 경계에 해당하는 분수를 같은 분모로 고쳐 온전한 깃발을 센다.`,
        error: `전체 길이의 분자 $${total}$를 통분하기 전 한 장 길이의 분자 $${cut[0]}$로 나눈다.`,
      },
      {
        full: `절단선과 자투리는 제외한 뒤 이음매가 놓일 수 있는 ${numbers(positions)}칸 뒤에서 ${side} 끝까지의 거리를 각각 구해 $${limit}$칸 ${compare}인지 가린다.`,
        partial: `${valid[0].order}에서 두 이음매의 위치 $${valid[0].x.position}$칸, $${valid[0].y.position}$칸만 구한다.`,
        alternative: `각 깃발에서 ${side} 끝으로부터 허용되는 눈금만 먼저 칠한 뒤 두 이음매를 표시하여 비교한다.`,
        error: `왼쪽에서 $${distanceError.position}$칸 뒤의 이음매를 ${side} 끝의 거리 조건을 만족한다고 잘못 넣는다.`,
      },
      {
        full: `앞 두 띠를 고르는 여섯 경우를 모두 나누고 ${counter.order}처럼 거리는 맞아도 이음매 수 조건에 맞지 않는 순서를 제외하여 완성 길이를 검산한다.`,
        partial: `${valid[0].order}처럼 가능한 순서를 일부만 확인하고 다른 순서를 빠뜨린다.`,
        alternative: `첫 띠의 길이와 전체 $${total}$칸에서 마지막 띠의 길이를 뺀 값으로 두 이음매를 정해 서로 다른 첫 띠와 마지막 띠의 짝을 모두 검사한다.`,
        error: `${counter.order}의 두 위치가 거리 조건에 맞는다는 이유만으로 ${rule === "single" ? "두 이음매가 같은 깃발에 들어가는 점" : `${rule === "first" ? "첫" : "마지막"} 깃발 안에 이음매가 있는 점`}을 놓친다.`,
      },
    ],
  });
}

export const ribbon: ReasoningFamily = {
  id: "reasoning-g6-ribbon-seams",
  grade: "초6",
  section: "2-1-2 분모가 다른 (분수)÷(분수) 알아보기",
  title: "세 띠로 깃발을 만들 때 이음매가 놓이는 자리",
  difficulty: "심화상",
  insight:
    "분수 길이를 한 눈금으로 통분해 온전한 깃발과 자투리를 나누고, 이음매의 위치를 깃발마다 다른 기준점에서 재어 여섯 순서를 판별해야 한다.",
  cases: ribbons.map(ribbonCase),
  solve(content, figure) {
    const values = readPrompt(
      content,
      /^폭이 같은 띠 가, 나, 다의 길이는 각각 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{m\}\$, \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{m\}\$, \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{m\}\$입니다\. 세 띠의 끝을 겹치지 않게 맞대어 한 줄로 잇고 왼쪽 끝부터 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{m\}\$씩 빈틈없이 잘라 깃발을 최대한 많이 만듭니다\. 자르는 선에 놓인 이음매와 자투리의 이음매는 세지 않습니다\. (맨 처음 만든 깃발 안에는 이음매가 없어야 합니다|마지막으로 만든 깃발 안에는 이음매가 없어야 합니다|한 깃발 안에 이음매가 두 개 들어가면 안 됩니다)\. 깃발 안의 각 이음매는 그 깃발의 (왼쪽|오른쪽) 끝에서 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{m\}\$ (이상|초과) 떨어져 있어야 합니다\. 깃발 수와 왼쪽부터 띠를 잇는 순서를 가능한 대로 모두 구하고, 빠짐없이 찾은 과정을 설명하세요\.$/,
      figure,
    );
    const [a, b, c, d, e, f, g, h, rule, side, j, k, op] = values;
    const scales = [+b, +d, +f, +h, +k];
    const numerators = [+a, +c, +e, +g, +j];
    if (numerators.some((v, i) => v >= scales[i]))
      throw new Error("띠의 길이와 간격을 확인하세요.");
    const common = scales.reduce((x, y) => x * y);
    const amounts = numerators.map((v, i) => v * (common / scales[i]));
    const width = amounts[3],
      gap = amounts[4];
    if (gap >= width) throw new Error("이음매를 놓을 수 없는 거리입니다.");
    const total = amounts[0] + amounts[1] + amounts[2];
    const count = Math.floor(total / width);
    if (!count) throw new Error("깃발을 만들 수 없습니다.");
    const result: string[] = [];
    for (const first of [0, 1, 2])
      for (const second of [0, 1, 2]) {
        if (first === second) continue;
        const order = [first, second, 3 - first - second];
        // Slice actual strips from the left. Cross a strip end only when
        // this particular flag still needs material, ignoring the offcut.
        let index = 0,
          available = amounts[first],
          valid = true;
        for (let flag = 1; flag <= count && valid; flag++) {
          let needed = width,
            seams = 0;
          while (needed > available) {
            needed -= available;
            if (available) {
              seams++;
              const distance = side === "왼쪽" ? width - needed : needed;
              if (distance < gap || (op === "초과" && distance === gap))
                valid = false;
            }
            available = amounts[order[++index]];
          }
          available -= needed;
          if (
            rule.startsWith("한")
              ? seams > 1
              : seams > 0 && flag === (rule.startsWith("맨") ? 1 : count)
          )
            valid = false;
        }
        if (valid) result.push(order.map((i) => "가나다"[i]).join("→"));
      }
    return `$${count}$장, ${requireResults(result).join(", ")}`;
  },
};
