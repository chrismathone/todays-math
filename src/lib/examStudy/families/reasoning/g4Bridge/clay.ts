import { fracLatex, unitNum } from "@/lib/elementary/format";
import { check, mark, read } from "../g4Medium/common";
import { range } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Action = "옮기기" | "꺼내기" | "넣기" | "꺼내고 넣기";
type Goal = "가장 작다" | "작다" | "크지 않다";
type Tray = readonly [
  ga: number,
  na: number,
  action: Action,
  x: number,
  y: number | null,
  goal: Goal,
  bound: number | null,
];
// Kilograms in sevenths. A transfer has one amount. The closest-pair
// question has no given bound. The other two questions reach their bound.
const trays: readonly Tray[] = [
  [57, 32, "옮기기", 5, null, "가장 작다", null],
  [36, 27, "옮기기", 1, null, "작다", 5],
  [50, 33, "옮기기", 2, null, "크지 않다", 3],
  [44, 33, "꺼내기", 4, 2, "가장 작다", null],
  [57, 41, "꺼내기", 5, 2, "작다", 5],
  [57, 40, "꺼내기", 5, 2, "크지 않다", 4],
  [36, 26, "넣기", 1, 5, "가장 작다", null],
  [43, 32, "넣기", 2, 5, "작다", 5],
  [50, 31, "넣기", 3, 6, "크지 않다", 4],
  [59, 26, "꺼내고 넣기", 4, 2, "가장 작다", null],
  [37, 27, "꺼내고 넣기", 2, 1, "작다", 5],
  [57, 34, "꺼내고 넣기", 3, 1, "크지 않다", 3],
];
const kg = (v: number) => unitNum(fracLatex(v, 7), "kg");
const whole = (v: number) => Math.floor(v / 7);
const pieces = (v: number) => `$${whole(v)}\\times7+${v % 7}=${v}$조각`;

function clay([ga, na, action, x, y, goal, bound]: Tray): ReasoningCase {
  const gap = ga - na;
  check(gap > 7 && ga % 7 < na % 7);
  const amount = y ?? x;
  const supply = action === "넣기",
    take = action === "꺼내기";
  const pace = take ? x - amount : supply ? amount - x : x + amount;
  check(pace > 0 && gap % pace !== 0);
  const change =
    action === "옮기기"
      ? `가에서 나로 ${kg(x)}을 옮긴다`
      : take
        ? `가에서 ${kg(x)}, 나에서 ${kg(amount)}을 꺼낸다`
        : supply
          ? `가에 ${kg(x)}, 나에 ${kg(amount)}을 더 넣는다`
          : `가에서 ${kg(x)}을 꺼내고 나에는 ${kg(amount)}을 더 넣는다`;
  const target =
    bound === null
      ? "가장 작을"
      : `${kg(bound)}보다 ${goal === "작다" ? "작을" : "크지 않을"}`;
  const reason = take
    ? `두 통에서 똑같이 $${amount}$조각씩 꺼내면 양의 차는 변하지 않는다. 가에서만 $${x}-${amount}=${pace}$조각을 더 꺼낸 셈이다.`
    : supply
      ? `두 통에 똑같이 $${x}$조각씩 넣으면 양의 차는 변하지 않는다. 나에만 $${amount}-${x}=${pace}$조각을 더 넣은 셈이다.`
      : `가 통은 $${x}$조각이 줄고 나 통은 $${amount}$조각이 늘어난다. 가에서 덜어 낸 만큼도 나 쪽이 따라잡으므로 나에만 $${x}+${amount}=${pace}$조각을 더 넣은 것과 양의 차가 같다.`;
  const crossing = Math.floor(gap / pace);
  const stop =
    bound === null ? crossing + 1 : Math.floor((gap + bound) / pace) + 1;
  const trials = range(1, stop).map((n) => {
    const change = n * pace;
    const more = gap > change ? "가" : "나";
    const delta = Math.abs(gap - change);
    const ok =
      bound === null
        ? n === crossing || n === crossing + 1
        : goal === "작다"
          ? delta < bound
          : delta <= bound;
    const text = `$${n}$번이면 나 쪽으로 $${pace}\\times${n}=${change}$조각만큼 달라져 ${more} 통에 $${Math.max(gap, change)}-${Math.min(gap, change)}=${delta}$조각이 더 많다.`;
    return { n, more, delta, ok, text };
  });
  const valid = trials.filter((t) => t.ok);
  const last = trials.at(-1)!;
  const wrong = trials.find((t) => !t.ok);
  check(valid.length >= 2 && wrong);
  check(
    bound === null
      ? valid[0].delta === last.delta
      : trials.some((t) => t.delta === bound),
  );
  const answer = valid
    .map(({ n, more, delta }) => `($${n}$번, ${more}, ${kg(delta)})`)
    .join(", ");
  const proof = valid.map(({ n, more, delta }) => {
    const a = ga + (supply ? x : -x) * n,
      b = na + (take ? -amount : amount) * n;
    check(Math.min(a, b) > 0 && Math.abs(a - b) === delta);
    return `$${n}$번이면 가 통은 $${x}\\times${n}=${x * n}$조각 ${supply ? "늘어" : "줄어"} $${ga}${supply ? "+" : "-"}${x * n}=${a}$조각이다. 나 통은 $${amount}\\times${n}=${amount * n}$조각 ${take ? "줄어" : "늘어"} $${na}${take ? "-" : "+"}${amount * n}=${b}$조각이다. ${more} 통에 $${Math.max(a, b)}-${Math.min(a, b)}=${delta}$조각, 곧 ${kg(delta)}이 더 많다.`;
  });
  return {
    parameters: { ga, na, action, x, y, goal, bound },
    branch:
      bound === null
        ? "엇갈리는 두 번에서 가장 가까움"
        : goal === "작다"
          ? "기준과 같을 때 제외"
          : "기준과 같을 때 포함",
    content: `가 통에는 찰흙이 ${kg(ga)}, 나 통에는 ${kg(na)} 있다. 매번 ${change}.\n\n두 통에 든 찰흙의 양의 차가 ${target} 때를 모두 찾으시오. (횟수, 더 많은 통, 양의 차) 순서로 쓰고 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 통이 더 많은지 바뀔 수 있으므로 처음에 가 통에 얼마나 더 있는지부터 구한다. ${kg(1)}을 한 조각으로 세면 $1=\\frac{7}{7}$이므로 ${kg(7)}은 일곱 조각이다.`,
      `${kg(ga)}에서 ${kg(na)}을 뺄 때 조각 수는 $${ga % 7}<${na % 7}$이므로 자연수 부분에서 $1$을 가져온다. 자연수 부분은 $${whole(ga)}-1-${whole(na)}=${whole(gap)}$이고 조각은 $${ga % 7}+7-${na % 7}=${gap % 7}$개이다. 따라서 처음 차이는 ${kg(gap)}, 곧 ${pieces(gap)}이다.`,
      reason,
      `처음에는 가 통에 $${gap}$조각이 더 많다. 한 번마다 나 쪽이 $${pace}$조각씩 따라잡으므로 처음 차이에 이르기 전까지는 가 통에 더 많고 그 뒤에는 나 통에 더 많다. ${bound === null ? "따라서 어느 쪽이 더 많은지 바뀌는 바로 앞과 뒤를 비교한다." : `기준 ${kg(bound)}은 $${bound}$조각이다. 이와 같으면 ${goal === "작다" ? "제외한다" : "포함한다"}.`}`,
      ...trials.map((t) => t.text),
      bound === null
        ? `$${crossing}$번과 $${crossing + 1}$번의 차가 모두 $${last.delta}$조각으로 가장 작다. 이보다 일찍 멈추면 가 쪽의 차가 더 크고, 한 번 더 하면 나 쪽의 차가 $${last.delta}+${pace}=${last.delta + pace}$조각이 되고 그 뒤에도 $${pace}$조각씩 더 벌어진다.`
        : `$${last.n}$번에는 나 통에 $${last.delta}$조각이 더 많아 $${last.delta}>${bound}$이다. 이후에는 나 쪽의 차가 $${pace}$조각씩 더 벌어지므로 ${valid.map((t) => `$${t.n}$번`).join(", ")}만 가능하다.`,
      `처음에 가에는 ${pieces(ga)}, 나에는 ${pieces(na)}이 있다. 실제 양으로 확인한다.`,
      ...proof,
      `따라서 가능한 경우는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${kg(7)}을 일곱 조각으로 바꿔 가 통에 처음 $${gap}$조각이 더 있음을 보인다.`,
        `$${ga % 7}$조각만으로 $${na % 7}$조각을 뺄 수 없어 자연수 부분에서 $1$을 가져와야 함을 밝힌다.`,
        `두 통의 양을 각각 $${ga}$조각과 $${na}$조각으로 바꾼 뒤 큰 수에서 작은 수를 뺀다.`,
        `분수 부분만 거꾸로 빼서 $${na % 7}-${ga % 7}=${(na % 7) - (ga % 7)}$조각으로 쓴다.`,
      ),
      mark(
        `두 통의 변화를 함께 반영하여 나 쪽이 한 번마다 $${pace}$조각씩 따라잡고 $${crossing + 1}$번부터 더 많아짐을 밝힌다.`,
        `가의 변화 $${x}$조각과 나의 변화 $${amount}$조각은 찾지만 차가 어떻게 달라지는지 설명하지 못한다.`,
        `두 통의 조각 수를 한 번씩 바꾼 표에서 더 많은 통이 가에서 나로 바뀌는 두 줄을 찾아 비교한다.`,
        `${take || supply ? "같은 방향" : "반대 방향"}으로 바뀌는 두 양에서 한 번의 변화를 잘못 ${take || supply ? "더해" : "빼서"} $${take || supply ? x + amount : Math.abs(x - amount)}$조각이라고 한다.`,
      ),
      mark(
        `차가 ${target} 때가 $${valid.length}$가지임을 밝히고 나 쪽이 더 많아진 뒤에는 차가 다시 줄지 않는 이유를 보인다.`,
        `$${valid[0].n}$번에서 ${valid[0].more} 통에 ${kg(valid[0].delta)}이 더 많음을 확인하지만 다른 답을 놓친다.`,
        `$${crossing}$번과 $${crossing + 1}$번에서 양쪽으로 한 번씩 더 살펴 차가 커지는지 확인하고 가능한 횟수를 가려낸다.`,
        `$${wrong.n}$번에 차가 $${wrong.delta}$조각인데도 된다고 본다.`,
      ),
    ],
  };
}

export const clayFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-clay",
  grade: "초4",
  section: "2-1-4 대분수의 뺄셈",
  title: "두 통의 찰흙 양이 가까워졌다 다시 벌어질 때",
  difficulty: "심화중",
  insight:
    "자연수 하나를 일곱 조각으로 바꾸어 처음 차이를 구한다. 한 번에 두 통의 양이 함께 달라지므로 어느 쪽이 더 많은지 바뀐 뒤에도 답이 생기는지 확인해야 한다.",
  cases: trays.map(clay),
  solve(content, figure) {
    const [first, second, action, bound, word] = read(
      content,
      /^가 통에는 찰흙이 \$([1-9]\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$, 나 통에는 \$([1-9]\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$ 있다\. 매번 ([^\n.]{1,110})\.\n\n두 통에 든 찰흙의 양의 차가 (?:가장 작을|\$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$보다 (작을|크지 않을)) 때를 모두 찾으시오\. \(횟수, 더 많은 통, 양의 차\) 순서로 쓰고 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    const changes = read(
      action,
      /^(?:가에서 나로 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$을 옮긴다|가에서 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$, 나에서 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$을 꺼낸다|가에 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$, 나에 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$을 더 넣는다|가에서 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$을 꺼내고 나에는 \$\\frac\{([1-6])\}\{7\}\\,\\mathrm\{kg\}\$을 더 넣는다)$/,
    );
    function amount(s: string) {
      const [units, part, total] = s.match(/\d+/g)!.map(Number);
      return units * total + part;
    }
    const [move, takeA, takeB, addA, addB, less, more] = changes;
    const changeA = addA ? +addA : -Number(move || takeA || less);
    const changeB = takeB ? -Number(takeB) : Number(move || addB || more);
    let a = amount(first),
      b = amount(second);
    check(a > b && changeB > changeA);
    // Update each tub separately. Once B is heavier by more than the
    // original difference and the threshold, all subsequent differences grow.
    const stop = Math.max(a - b, Number(bound || 0));
    const records: { count: number; leader: string; delta: number }[] = [];
    while (b - a <= stop) {
      a += changeA;
      b += changeB;
      if (Math.min(a, b) < 0) break;
      records.push({
        count: records.length + 1,
        leader: a > b ? "가" : a < b ? "나" : "같음",
        delta: Math.abs(a - b),
      });
    }
    const smallest = Math.min(...records.map((r) => r.delta));
    const valid = records.filter((r) =>
      !bound
        ? r.delta === smallest
        : word === "작을"
          ? r.delta < Number(bound)
          : r.delta <= Number(bound),
    );
    check(valid.length);
    return valid
      .map((r) => `($${r.count}$번, ${r.leader}, ${kg(r.delta)})`)
      .join(", ");
  },
};
