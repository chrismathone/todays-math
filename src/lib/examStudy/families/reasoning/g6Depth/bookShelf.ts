import type { ReasoningCase, ReasoningFamily } from "../types";
import { lcm, readPrompt, requireResults } from "../upper/shared";
import { printed } from "./print";

const measures = [
  "전체 권수에 대한 동화책 수",
  "전체 권수에 대한 과학책 수",
  "과학책 수에 대한 동화책 수",
  "동화책 수에 대한 과학책 수",
] as const;
type View = 0 | 1 | 2 | 3;
type Claim = `${"동화책" | "과학책"}을 ${"꽂은" | "꺼낸"}`;
type Log = [
  before: View,
  m: number,
  n: number,
  after: View,
  s: number,
  t: number,
  moved: number,
  claim: Claim,
];

const logs: Log[] = [
  [0, 2, 5, 1, 5, 13, 42, "동화책을 꽂은"],
  [0, 4, 7, 2, 2, 9, 50, "과학책을 꽂은"],
  [0, 2, 3, 3, 5, 6, 34, "과학책을 꽂은"],
  [1, 2, 3, 0, 5, 9, 57, "과학책을 꺼낸"],
  [1, 2, 5, 2, 6, 7, 48, "과학책을 꽂은"],
  [1, 2, 3, 3, 6, 7, 56, "과학책을 꺼낸"],
  [2, 2, 3, 0, 8, 9, 33, "과학책을 꺼낸"],
  [2, 3, 8, 1, 6, 7, 10, "과학책을 꽂은"],
  [2, 1, 8, 3, 2, 3, 55, "동화책을 꽂은"],
  [3, 6, 7, 0, 3, 5, 12, "과학책을 꺼낸"],
  [3, 6, 7, 1, 3, 8, 30, "동화책을 꽂은"],
  [3, 1, 2, 2, 6, 7, 44, "동화책을 꺼낸"],
];

function bookRatio(view: View, m: number, n: number) {
  const fiction = view === 0 || view === 2;
  const rest = view < 2 ? n - m : n;
  const [a, b] = fiction ? [m, rest] : [rest, m];
  const change =
    view < 2
      ? `$${n}$권을 한 묶음으로 보면 그중 ${fiction ? "동화책" : "과학책"}이 $${m}$권이므로 나머지 한 종류는 $${n}-${m}=${rest}$권이다.`
      : `${fiction ? "과학책" : "동화책"} $${n}$권에 ${fiction ? "동화책" : "과학책"} $${m}$권이 짝을 이룬다.`;
  return { a, b, change };
}

function shelfCase([i, m, n, j, s, t, moved, claim]: Log): ReasoningCase {
  const before = bookRatio(i, m, n),
    after = bookRatio(j, s, t);
  const { a, b } = before;
  const { a: c, b: d } = after;
  const views = [measures[i], measures[j]];
  const rows = [true, false].map((fiction) => {
    const still = fiction ? "과학책" : "동화책";
    const changed = fiction ? "동화책" : "과학책";
    const [x, y] = fiction ? [b, d] : [a, c];
    const common = lcm(x, y);
    const old = common / x,
      next = common / y;
    const p = fiction ? a : b,
      q = fiction ? c : d;
    const from = p * old,
      to = q * next;
    const gap = Math.abs(from - to);
    const action = `${changed}을 ${from < to ? "꽂은" : "꺼낸"}`;
    const times = Math.floor(moved / gap);
    const rem = moved % gap;
    const start = [a * old * times, b * old * times];
    const finish = [c * next * times, d * next * times];
    const initial = start[0] + start[1];
    const explain =
      `${changed}만 바뀌면 ${still} 수가 같다. $${x}$와 $${y}$의 최소공배수 $${common}$권에 맞추면 처음은 $${common}\\div${x}=${old}$묶음, 지금은 $${common}\\div${y}=${next}$묶음이다. ` +
      `${changed}은 처음 $${p}\\times${old}=${from}$권에서 지금 $${q}\\times${next}=${to}$권이 되므로 ${action} 경우의 차는 $${Math.max(from, to)}-${Math.min(from, to)}=${gap}$권이다.`;
    const decide = rem
      ? `$${moved}=${gap}\\times${times}+${rem}$이므로 이 차를 자연수 배 해도 정확히 $${moved}$권이 되지 않는다.`
      : `$${moved}\\div${gap}=${times}$이므로 이 묶음들을 모두 $${times}$배 한다. 처음 전체는 $(${common}+${from})\\times${times}=${initial}$권이다.`;
    return {
      still,
      changed,
      common,
      gap,
      action,
      times,
      rem,
      start,
      finish,
      initial,
      explain,
      decide,
    };
  });
  const possible = rows.filter((r) => !r.rem);
  const valid = possible[0],
    invalid = rows.find((r) => r.rem);
  const correct = possible.length === 1 && valid.action === claim;
  const answer =
    `민수의 판단은 ${correct ? "옳다" : "옳지 않다"}. ` +
    possible.map((r) => `${r.action} 경우 처음 $${r.initial}$권`).join(", ");
  function check(view: View, [f, g]: number[], num: number, den: number) {
    const part = view === 0 || view === 2 ? f : g;
    const base = view < 2 ? `${f}+${g}` : view === 2 ? g : f;
    return `$\\frac{${part}}{${base}}=\\frac{${num}}{${den}}$`;
  }
  return printed({
    parameters: {
      before: views[0],
      first: [m, n],
      after: views[1],
      last: [s, t],
      moved,
      claim,
    },
    branch:
      possible.length === 2
        ? "two-changes"
        : correct
          ? "only-claimed"
          : "only-other",
    content:
      `책장에 동화책과 과학책만 있습니다. 한 종류의 책만 $${moved}$권 새로 꽂거나 꺼냈습니다. ` +
      `처음에 ${views[0]}의 비율은 $\\frac{${m}}{${n}}$이고, 지금 ${views[1]}의 비율은 $\\frac{${s}}{${t}}$입니다. ` +
      `민수는 “${claim} 것이 확실해.”라고 했습니다. 민수의 판단이 옳은지 밝히고, 가능한 변화와 처음 전체 권수를 짝지어 모두 구한 과정을 쓰세요.`,
    answer,
    steps: [
      `두 기록은 기준량이나 비교하는 양이 서로 다르다. 같은 순서로 놓고 비교하기 위해 동화책 수와 과학책 수의 비로 바꾼다.`,
      `처음에는 ${before.change} 따라서 처음 비는 $${a}:${b}$이다. 지금은 ${after.change} 따라서 지금 비는 $${c}:${d}$이다.`,
      `한 종류의 책만 바뀌었으므로 다른 종류의 책 수는 그대로이다. 두 비가 모두 가장 간단한 자연수의 비이므로 그대로인 책 수는 처음과 지금의 그 책에 해당하는 두 수의 공배수이다. 가장 작은 공배수에 맞춘 뒤 책 수를 함께 몇 배 하면 가능한 경우가 모두 나온다.`,
      ...rows.flatMap((row) => [row.explain, row.decide]),
      ...possible.map(({ start, finish, action }) => {
        const [f, g] = start,
          [h, k] = finish;
        return `${action} 경우 (동화책, 과학책)은 처음 $(${f}, ${g})$권에서 지금 $(${h}, ${k})$권으로 바뀐다. 한 종류만 $${Math.max(f === h ? g : f, f === h ? k : h)}-${Math.min(f === h ? g : f, f === h ? k : h)}=${moved}$권 바뀌고, 처음 비율은 ${check(i, start, m, n)}, 지금 비율은 ${check(j, finish, s, t)}로 두 기록에 맞는다.`;
      }),
      `${possible.length === 2 ? `${possible.find((r) => r.action !== claim)!.action} 경우도 가능하므로 한 가지로 단정할 수 없다.` : `${valid.action} 경우만 두 기록과 바뀐 권수에 모두 맞는다.`} ${answer}이다.`,
    ],
    methods: [
      {
        full: `${views[0]}와 ${views[1]}의 기준량과 비교하는 양을 구별하여 동화책과 과학책의 비를 차례로 $${a}:${b}$와 $${c}:${d}$로 나타낸다.`,
        partial: `처음 비 $${a}:${b}$만 구하고 지금 비를 같은 순서로 바꾸지 못한다.`,
        alternative: `전체에서 동화책이 차지하는 몫을 처음 $\\frac{${a}}{${a + b}}$, 지금 $\\frac{${c}}{${c + d}}$로 통일하고 과학책의 몫도 표시한다.`,
        error: `두 비율을 곧바로 비교하여 기준량이나 비교하는 양이 다른데도 동화책 수의 변화만 판단한다.`,
      },
      {
        full: `변하지 않은 책을 과학책과 동화책으로 나누어 각각 $${rows[0].common}$권, $${rows[1].common}$권으로 맞추고 권수의 차가 $${rows[0].gap}$권, $${rows[1].gap}$권의 배수가 되는 이유를 보인다.`,
        partial: `${valid.still}이 그대로인 경우에만 최소 차 $${valid.gap}$권을 찾는다.`,
        alternative: `처음 $${a + b}$권, 지금 $${c + d}$권씩 묶은 표 두 개를 만들고 같은 종류의 수가 일치하는 줄끼리 짝지어 차이가 반복해서 늘어나는 양을 찾는다.`,
        error: `처음과 지금 전체 권수가 같다고 놓고 두 비를 비교한다. 그러면 전체도 $${moved}$권 바뀌어야 한다는 사실을 놓친다.`,
      },
      {
        full: `$${moved}$권을 바꿀 수 있는 경우를 모두 가려내고 실제 처음과 지금의 권수를 확인하여 ‘${claim} 것이 확실하다’는 판단을 ${correct ? "뒷받침한다" : "반박한다"}.`,
        partial: `처음 $${valid.initial}$권인 경우를 복원하지만 가능한 다른 변화의 검토나 민수의 판단에 대한 근거를 빠뜨린다.`,
        alternative: `두 종류 중 하나에만 $${moved}$권을 더하거나 빼어 두 기록의 비율로 돌아가는지 확인하고 가능한 경우가 더 없는 이유를 보인다.`,
        error: invalid
          ? `$${moved}$권을 $${invalid.gap}$권씩 묶으면 $${invalid.rem}$권이 남는데도 ${invalid.action} 경우가 가능하다고 본다.`
          : `${claim} 경우가 맞는다는 사실만으로 처음 $${possible.find((r) => r.action !== claim)!.initial}$권인 다른 경우를 놓친다.`,
      },
    ],
  });
}

export const bookShelf: ReasoningFamily = {
  id: "reasoning-g6-shelf-records",
  grade: "초6",
  section: "1-4-3 비율",
  difficulty: "심화상",
  title: "서로 다른 기준으로 적은 책장 기록",
  insight:
    "서로 다른 두 비율을 같은 순서로 바꾸고, 그대로인 책이 어느 종류인지에 따라 가능한 권수의 차가 달라짐을 이용해 주장을 검토해야 한다.",
  cases: logs.map(shelfCase),
  solve(content, figure) {
    const [n0, u, x0, y0, v, z0, w0, claim] = readPrompt(
      content,
      /^책장에 동화책과 과학책만 있습니다\. 한 종류의 책만 \$([1-9]\d{0,2})\$권 새로 꽂거나 꺼냈습니다\. 처음에 (전체 권수에 대한 동화책 수|전체 권수에 대한 과학책 수|과학책 수에 대한 동화책 수|동화책 수에 대한 과학책 수)의 비율은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$이고, 지금 (전체 권수에 대한 동화책 수|전체 권수에 대한 과학책 수|과학책 수에 대한 동화책 수|동화책 수에 대한 과학책 수)의 비율은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$입니다\. 민수는 “((?:동화책|과학책)을 (?:꽂은|꺼낸)) 것이 확실해\.”라고 했습니다\. 민수의 판단이 옳은지 밝히고, 가능한 변화와 처음 전체 권수를 짝지어 모두 구한 과정을 쓰세요\.$/,
      figure,
    );
    // Convert each reading to fiction / total. For each of four signed
    // changes, solve for the original total by comparing the two fractions.
    function share(view: string, x: number, y: number) {
      const whole = view.startsWith("전체") ? y : x + y;
      if (x >= whole) throw new Error("두 종류의 책이 있어야 합니다.");
      return [view.endsWith("동화책 수") ? x : whole - x, whole];
    }
    const [p, q] = share(u, +x0, +y0),
      [r, s] = share(v, +z0, +w0);
    const changes: { name: string; total: number }[] = [];
    for (const kind of ["동화책", "과학책"])
      for (const change of [+n0, -n0]) {
        const delta = kind === "동화책" ? change : 0;
        const total = (q * (r * change - s * delta)) / (p * s - q * r);
        if (
          !Number.isInteger(total) ||
          total <= 0 ||
          total + change <= 0 ||
          (total * p) % q !== 0
        )
          continue;
        const fiction = (total * p) / q + delta;
        if (
          fiction <= 0 ||
          fiction >= total + change ||
          fiction * s !== (total + change) * r
        )
          continue;
        changes.push({
          name: `${kind}을 ${change > 0 ? "꽂은" : "꺼낸"}`,
          total,
        });
      }
    const ok = changes.length === 1 && changes[0].name === claim;
    return (
      `민수의 판단은 ${ok ? "옳다" : "옳지 않다"}. ` +
      requireResults(changes)
        .map(({ name, total }) => `${name} 경우 처음 $${total}$권`)
        .join(", ")
    );
  },
};
