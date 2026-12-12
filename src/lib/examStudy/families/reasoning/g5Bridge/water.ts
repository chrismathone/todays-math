import type { ReasoningCase } from "../types";
import {
  fifth,
  mark,
  pairs,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import { lcm } from "../upper/shared";
import { fraction } from "./common";

type Amount = [numerator: number, denominator: number];
type Levels = [
  capacity: Amount,
  start: Amount,
  fill: Amount,
  drain: Amount,
  end: Amount,
];

type Experiment = [turns: 4 | 5, levels: Levels];
const experiments: Experiment[] = [
  [
    4,
    [
      [3, 4],
      [1, 6],
      [1, 4],
      [1, 3],
      [7, 12],
    ],
  ],
  [
    4,
    [
      [17, 18],
      [1, 9],
      [7, 18],
      [4, 9],
      [5, 6],
    ],
  ],
  [
    4,
    [
      [11, 12],
      [3, 4],
      [5, 12],
      [1, 3],
      [1, 6],
    ],
  ],
  [
    4,
    [
      [17, 22],
      [1, 2],
      [7, 22],
      [2, 11],
      [3, 11],
    ],
  ],
  [
    4,
    [
      [6, 7],
      [1, 2],
      [3, 14],
      [2, 7],
      [5, 14],
    ],
  ],
  [
    4,
    [
      [13, 20],
      [2, 5],
      [3, 20],
      [1, 4],
      [1, 5],
    ],
  ],
  [
    5,
    [
      [9, 10],
      [1, 10],
      [3, 10],
      [1, 2],
      [4, 5],
    ],
  ],
  [
    5,
    [
      [7, 12],
      [1, 12],
      [1, 6],
      [1, 4],
      [1, 2],
    ],
  ],
  [
    5,
    [
      [4, 5],
      [1, 4],
      [1, 5],
      [3, 10],
      [3, 4],
    ],
  ],
  [
    5,
    [
      [13, 14],
      [11, 14],
      [1, 2],
      [2, 7],
      [1, 7],
    ],
  ],
  [
    5,
    [
      [5, 6],
      [2, 3],
      [7, 18],
      [2, 9],
      [1, 6],
    ],
  ],
  [
    5,
    [
      [5, 6],
      [2, 3],
      [5, 12],
      [1, 4],
      [1, 12],
    ],
  ],
];

const litres = ([n, d]: Amount) => `$${fraction(n, d)}\\,\\mathrm{L}$`;
const describe = (route: string) =>
  [...route].map((op) => (op === "+" ? "붓기" : "덜기")).join(" → ");

function make([turns, levels]: Experiment): ReasoningCase {
  const [capacity, start, fill, drain, end] = levels;
  const base = levels.map(([, d]) => d).reduce(lcm);
  const [full, initial, add, take, goal] = levels.map(
    ([n, d]) => n * (base / d),
  );
  const convert = ([n, d]: Amount) => {
    const times = base / d;
    if (times === 1) return `$${fraction(n, d)}$이므로 $${n}$칸`;
    return `$${fraction(n, d)}=\\frac{${n}\\times${times}}{${d}\\times${times}}=${fraction(n * times, base)}$이므로 $${n * times}$칸`;
  };
  const part = (units: number) => (units === 0 ? "0" : fraction(units, base));
  const counts = range(0, turns);
  const pours = counts.find(
    (k) => initial + k * add === goal + (turns - k) * take,
  )!;
  // Order by the positions of the additions. There are at most six rows to check.
  let orders = [""];
  for (let i = 0; i < turns; i++)
    orders = orders.flatMap((word) => [word + "+", word + "-"]);
  const choices = orders.filter((word) => word.split("+").length - 1 === pours);
  const positions = choices.map((word) =>
    [...word].flatMap((op, i) => (op === "+" ? [i + 1] : [])),
  );
  const orderCount =
    pours === 1 || turns - pours === 1
      ? `한 번뿐인 ${pours === 1 ? "붓기" : "덜기"}를 $${turns}$자리 중 어디에 놓는지에 따라 $${turns}$가지가 있다.`
      : `앞에서부터 세어 붓기 $${pours}$번을 놓을 수 있는 자리는 ${pairs(positions)}이다. 나머지 자리는 모두 덜기이다.`;
  const valid: string[] = [];
  let overflow = "",
    shortage = "";
  const traces = choices.map((word) => {
    const written = describe(word);
    const lines: string[] = [];
    let level = initial;
    for (const op of word) {
      const next = op === "+" ? level + add : level - take;
      if (next > full) {
        overflow = written;
        lines.push(`$${level}+${add}=${next}>${full}$이므로 물이 넘친다.`);
        return `‘${written}’의 순서이면 ${lines.join(", ")}`;
      }
      if (next < 0) {
        shortage = written;
        lines.push(`$${level}<${take}$이므로 물이 모자라 덜 수 없다.`);
        return `‘${written}’의 순서이면 ${lines.join(", ")}`;
      }
      lines.push(`$${level}${op}${op === "+" ? add : take}=${next}$`);
      level = next;
    }
    if (level !== goal) throw Error("마지막 물의 양을 확인해야 합니다.");
    valid.push(word);
    return `‘${written}’의 순서이면 ${lines.join(", ")}이다. 모두 $0$칸 이상 $${full}$칸 이하이고 마지막은 $${goal}$칸이므로 가능하다.`;
  });
  const before = initial + valid[0].indexOf("-") * add;
  const after = before - take;
  const answer = valid.map(describe).join(" 또는 ");
  const by = base / end[1];
  const finalVolume =
    by === 1
      ? litres(end)
      : `$${fraction(goal, base)}=\\frac{${goal}\\div${by}}{${base}\\div${by}}=${fraction(...end)}\\,\\mathrm{L}$`;
  return {
    parameters: { turns, capacity, start, fill, drain, end },
    branch: `${turns}-moves-${pours}-pours`,
    content: `들이가 ${litres(capacity)}인 물통에 물이 ${litres(start)} 들어 있다. 한 번에 물을 ${litres(fill)} 붓거나 ${litres(drain)} 덜어 낼 수 있다. 물이 넘치거나 덜어 낼 물이 모자라서는 안 된다.\n\n이렇게 모두 $${turns}$번 한 뒤 물통에 남은 물은 ${litres(end)}이다. 붓기와 덜기를 한 순서를 가능한 대로 모두 쓰고 다른 순서는 안 되는 이유를 설명하시오.`,
    answer,
    steps: [
      `물을 부을 때와 덜어 낼 때의 양을 바로 비교하려면 같은 크기로 나누어 세어야 한다. 물의 양을 $\\mathrm{L}$ 단위로 나타내어 분모를 $${base}$로 맞추고 ${litres([1, base])}를 한 칸으로 센다.`,
      `물통의 들이는 ${convert(capacity)}이고 처음 물의 양은 ${convert(start)}이다. 한 번에 붓는 양은 ${convert(fill)}이고 덜어 내는 양은 ${convert(drain)}이다. 마지막 물의 양은 ${convert(end)}이다.`,
      `처음 물에 부은 물을 모두 더한 양은 마지막 물에 덜어 낸 물을 모두 다시 더한 양과 같다. $${turns}$번 중 붓기가 몇 번인지에 따라 이 두 양이 같은 경우를 찾는다.`,
      `붓기가 $0$번부터 $${turns}$번까지일 때 처음 양에 부은 양을 더하면 차례로 ${counts.map((k) => `$${initial}+${add}\\times${k}=${initial + add * k}$`).join(", ")}이다. 덜기는 거꾸로 $${turns}$번부터 $0$번까지이므로 마지막 양에 덜어 낸 양을 더하면 차례로 ${counts.map((k) => `$${goal}+${take}\\times${turns - k}=${goal + take * (turns - k)}$`).join(", ")}이다.`,
      `같은 자리에 같은 수가 나오는 곳은 두 값이 모두 $${initial + add * pours}$일 때뿐이다. 따라서 붓기는 $${pours}$번이고 덜기는 $${turns}-${pours}=${turns - pours}$(번)이다. ${orderCount}`,
      `한 번 부으면 $${add}$칸 늘고 한 번 덜어 내면 $${take}$칸 줄어든다. 매번 물의 양이 $0$칸부터 $${full}$칸까지인지 확인한다.`,
      ...traces,
      `예를 들어 ‘${describe(valid[0])}’의 순서에서 처음 덜어 낼 때 $${part(before)}-${part(take)}=\\frac{${before}-${take}}{${base}}=${part(after)}$이다. 남은 양에 덜어 낸 양을 더하면 $${part(after)}+${part(take)}=\\frac{${after}+${take}}{${base}}=${part(before)}$로 덜기 전의 양이 된다.`,
      `마지막 $${goal}$칸은 ${finalVolume}로 문제에서 요구한 마지막 물의 양과 같다. 모든 순서를 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `통분하여 들이 $${full}$칸, 처음 $${initial}$칸, 붓기 $${add}$칸, 덜기 $${take}$칸, 마지막 $${goal}$칸을 구하고 같은 한 칸의 크기를 설명한다.`,
        `붓는 양과 덜어 내는 양을 $${base}$로 통분하지만 처음과 마지막 양을 빠뜨린다.`,
        `눈금 한 칸을 ${litres([1, base * 2])}로 잡아 모든 양을 그 눈금 수로 나타낸다.`,
        `${litres(fill)}와 ${litres(drain)}의 분모가 다른데 분자만 바로 더하거나 뺀다.`,
      ),
      mark(
        `처음과 마지막 양을 연결하여 붓기 $${pours}$번, 덜기 $${turns - pours}$번만 가능한 이유를 설명한다.`,
        `붓기와 덜기의 횟수 합이 $${turns}$임을 쓰고 마지막이 $${goal}$칸인 순서 하나를 찾는다.`,
        `매번 물이 들어오거나 나가는 두 경우를 모두 그려 $${turns}$번 후 물이 $${goal}$칸인 길만 남긴다.`,
        `마지막 양 $${goal}$칸을 물이 늘거나 줄어든 양으로 본다.`,
      ),
      mark(
        `순서 $${choices.length}$가지에서 매번 남은 양을 확인해 ${answer}만 가능한 이유를 설명한다.`,
        `‘${describe(valid[0])}’의 $${turns}$번을 확인했으나 다른 순서를 모두 조사하지 않는다.`,
        `마지막 $${goal}$칸에서부터 거꾸로 붓기는 빼고 덜기는 더하여 $0$칸부터 $${full}$칸 사이의 양만 거쳐 $${initial}$칸이 되는 순서를 찾는다.`,
        `들이를 넘는 ‘${overflow}’나 물이 모자라는 ‘${shortage}’도 마지막 양만 맞으면 된다고 본다.`,
      ),
    ],
  };
}

export const water = fifth({
  id: "reasoning-g5-bridge-water",
  section: "1-5-3 진분수의 뺄셈",
  title: "물통에 남은 물",
  insight:
    "처음과 마지막 양을 통분하여 붓기와 덜기의 횟수를 제한하고, 매번 분수를 더하거나 뺀 직후의 양으로 순서를 가려야 한다.",
  cases: experiments.map(make),
  solve(content, figure) {
    const values = read(
      content,
      /^들이가 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{L\}\$인 물통에 물이 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{L\}\$ 들어 있다\. 한 번에 물을 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{L\}\$ 붓거나 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{L\}\$ 덜어 낼 수 있다\. 물이 넘치거나 덜어 낼 물이 모자라서는 안 된다\.\n\n이렇게 모두 \$([45])\$번 한 뒤 물통에 남은 물은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{L\}\$이다\. 붓기와 덜기를 한 순서를 가능한 대로 모두 쓰고 다른 순서는 안 되는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const [turns] = values.splice(8, 1);
    const scale = values.filter((_, i) => i % 2 === 1).reduce((x, y) => x * y);
    const [capacity, start, fill, drain, target] = [0, 2, 4, 6, 8].map(
      (i) => values[i] * (scale / values[i + 1]),
    );
    const answers: string[] = [];
    function walk(level: number, path: string[]) {
      if (level < 0 || level > capacity) return;
      if (path.length === turns) {
        if (level === target) answers.push(path.join(" → "));
        return;
      }
      walk(level + fill, [...path, "붓기"]);
      walk(level - drain, [...path, "덜기"]);
    }
    walk(start, []);
    return requireList(answers).join(" 또는 ");
  },
});
