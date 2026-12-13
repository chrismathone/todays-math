import type { ReasoningCase } from "../types";
import {
  fraction,
  fractionOrder,
  list,
  mark,
  minus,
  n,
  plus,
  range,
  read,
  requireGivens,
  shares,
  sum,
  times,
} from "./common";
import { face, readFaces, type Face } from "./faces";

type Facts = readonly [
  denominator: number,
  cards: readonly Face[],
  marks: readonly number[],
];
const rounds: readonly Facts[] = [
  [7, [[5, 3], [26], [3, 1], [1, 3], [9], [39]], [4, 3, 1, 1, 1]],
  [9, [[3, 4], [15], [29], [10], [50], [5, 1]], [2, 1, 2, 1, 5]],
  [8, [[1, 1], [3, 2], [12], [5, 3], [42], [28]], [1, 2, 1, 5, 3]],
  [8, [[9], [45], [29], [3, 2], [5, 3], [13]], [1, 4, 3, 2, 4]],
  [6, [[22], [5, 5], [10], [1, 3], [33], [3, 1]], [2, 5, 2, 0, 4]],
  [9, [[13], [30], [52], [3, 4], [5, 1], [1, 2]], [2, 2, 5, 3, 3]],
  [7, [[41], [38], [26], [9], [1, 1], [3, 1]], [4, 4, 3, 2, 0]],
  [8, [[3, 1], [27], [15], [45], [5, 7], [12]], [2, 2, 1, 4, 4]],
  [7, [[3, 4], [9], [36], [1, 1], [3, 2], [37]], [3, 1, 4, 1, 3]],
  [8, [[3, 5], [28], [41], [10], [1, 4], [44]], [2, 2, 4, 1, 2]],
  [5, [[18], [27], [7], [17], [1, 1], [5, 4]], [3, 3, 2, 2, 1]],
  [9, [[3, 4], [11], [5, 6], [47], [10], [32]], [3, 1, 4, 4, 1]],
  [8, [[13], [29], [3, 7], [46], [10], [5, 4]], [1, 3, 3, 4, 1]],
  [9, [[50], [31], [1, 1], [5, 7], [33], [14]], [4, 3, 1, 4, 3]],
  [5, [[1, 1], [5, 1], [8], [17], [27], [16]], [1, 4, 1, 4, 4]],
  [9, [[11], [3, 5], [14], [3, 4], [5, 3], [47]], [1, 2, 1, 2, 4]],
];

type Pair = readonly [number, number];
const names = ["가", "나", "다", "라", "마", "바"];
const labels = (idx: number[]) => idx.map((i) => names[i]).join(", ");
const namePair = ([i, j]: Pair) =>
  `(${names[Math.min(i, j)]}, ${names[Math.max(i, j)]})`;
const group = (pairs: Pair[]) => pairs.map(namePair).sort().join("와 ");
const display = (solutions: Pair[][]) =>
  solutions.map(group).sort().join(" 또는 ");

function additions(xs: readonly number[]) {
  return xs
    .slice(1)
    .map((v, i) => plus(sum(xs.slice(0, i + 1)), v))
    .join(", ");
}

function make([denominator, cards, marks]: Facts): ReasoningCase {
  const d = denominator;
  const printed = cards.map((c) => face(c, d));
  const changes: string[] = [];
  const top = cards.map((c, i) => {
    if (c.length === 1) return c[0];
    const [w, r] = c;
    changes.push(
      `${names[i]} 카드의 ${printed[i]}에서 자연수 부분 ${w}은 ${fraction(1, d)}이 ${times(d, w)}개인 수이다. 여기에 ${r}개가 더 있으므로 ${plus(d * w, r)}개이다. 따라서 ${fraction(d * w + r, d)}이다.`,
    );
    return d * w + r;
  });
  const order = range(0, 5).sort((i, j) => top[i] - top[j]);
  const normal = names.map((_, i) => order.indexOf(i));
  const observed = [...marks, sum(normal) - sum(marks)];
  const extra: number[] = [],
    missing: number[] = [];
  const diff = names.map((name, i) => {
    const a = normal[i],
      b = observed[i];
    if (a === b) return `${name} 카드는 ${a}개로 같다`;
    const more = b > a;
    (more ? extra : missing).push(...Array<number>(Math.abs(b - a)).fill(i));
    return `${name} 카드는 ${more ? minus(b, a) : minus(a, b)}개 ${more ? "많다" : "적다"}`;
  });
  const chain = extra.length === 1;
  const shared = !chain && (extra[0] === extra[1] || missing[0] === missing[1]);
  const proof: string[] = [];
  const solutions: Pair[][] = [];
  // Track where each displaced dot went. In these tuples the first
  // card received the dot, the second would have won the comparison.
  function check(pairs: Pair[]) {
    const tally = [...normal];
    const note = pairs.map((pair) => {
      const [small, large] = pair;
      const take = minus(tally[large], 1);
      tally[large]--;
      const give = plus(tally[small], 1);
      tally[small]++;
      return `${namePair(pair)}에서는 ${n(`${top[small]}<${top[large]}`)}이므로 ${names[large]} 카드의 점은 ${take}개, ${names[small]} 카드의 점은 ${give}개가 된다.`;
    });
    requireGivens(tally.every((v, i) => v === observed[i]));
    proof.push(
      `${group(pairs)}에서 잘못 찍은 경우를 바른 기록에서부터 확인한다. ${note.join(" ")} 나머지는 그대로 두면 가, 나, 다, 라, 마, 바 차례로 ${list(tally, "개")}가 되어 기록과 맞는다.`,
    );
    solutions.push(pairs);
  }
  if (chain) {
    const bottom = extra[0],
      upper = missing[0];
    const between = order.slice(normal[bottom] + 1, normal[upper]);
    const outside = order.filter(
      (i) => top[i] < top[bottom] || top[i] > top[upper],
    );
    proof.push(
      `점은 ${names[bottom]} 카드에서만 $1$개 늘고 ${names[upper]} 카드에서만 $1$개 줄었다. 잘못 찍은 두 점을 서로 다른 네 카드에서 옮겼다면 두 카드에서 점이 하나씩 늘었을 것이다. 한 카드에서 두 점을 옮겼거나 한 카드로 두 점을 옮겼다면 그 카드의 점은 $2$개가 달라졌을 것이다. 두 경우 모두 기록과 다르므로 한 카드가 점을 한 번 받고 한 번 잃은 것이다.`,
    );
    proof.push(
      `잘못 찍은 점은 언제나 큰 수에서 작은 수로 옮겨 간다. ${names[upper]} 카드에서 점을 받은 카드가 다시 ${names[bottom]} 카드에 점을 내주어야 한다. 따라서 두 짝에 모두 든 카드의 수는 두 수 사이에 있다. 분자가 ${top[bottom]}보다 크고 ${top[upper]}보다 작은 카드는 ${labels(between)}뿐이다.${outside.length ? ` ${labels(outside)} 카드의 분자는 ${list(outside.map((i) => top[i]))}이므로 두 수 사이에 들지 않는다.` : ""}`,
    );
    for (const middle of between)
      check([
        [middle, upper],
        [bottom, middle],
      ]);
  } else {
    const [a, b] = extra,
      [c, e] = missing;
    proof.push(
      `바른 기록보다 늘어난 점을 모두 세면 ${a === b ? `${names[a]} 카드에서 $2$개` : `${names[a]} 카드와 ${names[b]} 카드에서 ${plus(1, 1)}개`}이다. 잘못 찍은 두 점이 모두 여기에 들어갔다. 따라서 점을 더 받으면서 잃기도 한 카드는 없다.`,
    );
    if (shared) {
      const single = a === b ? a : c;
      const others = a === b ? [c, e] : [a, b];
      proof.push(
        `${names[single]} 카드는 두 번 모두 점을 ${a === b ? "더 받았다" : "잃었다"}. 따라서 이 카드는 두 짝에 모두 들어간다. 같은 짝을 다시 비교하지 않으므로 상대는 점을 하나씩 ${a === b ? "잃은" : "더 받은"} ${names[others[0]]} 카드와 ${names[others[1]]} 카드여야 한다. 다른 짝은 만들 수 없다.`,
      );
      check([
        [a, c],
        [b, e],
      ]);
    } else {
      proof.push(
        `점을 더 받은 ${names[a]} 카드는 점을 잃은 ${names[c]} 카드 또는 ${names[e]} 카드와 짝을 이루어야 한다. 한 짝을 정하면 ${names[b]} 카드는 남은 카드와 짝을 이루므로 두 가지를 확인하면 된다.`,
      );
      for (const pairs of [
        [
          [a, c],
          [b, e],
        ],
        [
          [a, e],
          [b, c],
        ],
      ] as const) {
        const bad = pairs.find(([x, y]) => top[x] > top[y]);
        if (!bad) check([...pairs]);
        else {
          const [x, y] = bad;
          proof.push(
            `${group([...pairs])}라면 ${namePair(bad)}에서 ${names[y]} 카드의 점이 ${names[x]} 카드로 가야 한다. 그러나 ${n(`${top[y]}<${top[x]}`)}이므로 오히려 ${names[x]} 카드의 수가 더 크다. 작은 쪽에 잘못 찍어서 이렇게 될 수는 없다.`,
          );
        }
      }
    }
  }
  const answer = display(solutions);
  const first = names.findIndex((_, i) => cards[i].length === 2);
  const reason = chain
    ? `점이 그대로인 카드 중에서도 분자가 ${top[extra[0]]}과 ${top[missing[0]]} 사이인 카드는 두 짝에 모두 들어갈 수 있음을 밝힌다.`
    : `점이 늘어난 수가 모두 $2$개여서 점이 늘어난 카드와 줄어든 카드끼리만 짝이 됨을 밝힌다.`;
  return {
    parameters: { denominator, cards, marks },
    branch: chain
      ? "한 카드가 점을 한 번 받고 한 번 잃음"
      : shared
        ? "한 카드의 점이 두 개 달라짐"
        : "서로 다른 네 카드의 점이 달라짐",
    content: `가, 나, 다, 라, 마, 바 카드의 수는 차례로 ${printed.join(", ")}입니다. 두 장씩 만들 수 있는 모든 짝을 한 번씩 비교했습니다. 큰 수의 카드에 점을 하나씩 찍다가 두 번은 작은 쪽에 잘못 찍었습니다. 가, 나, 다, 라, 마 카드의 점은 차례로 ${list(marks, "개")}입니다. 잘못 찍은 두 짝으로 가능한 경우를 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `카드마다 그 카드의 수보다 작은 수와 비교할 때 점을 하나씩 받는 것이 바른 기록이다. 가분수와 대분수를 한 가지 꼴로 바꾸면 크기를 비교하기 쉽다. 분모가 모두 ${d}이므로 ${fraction(1, d)}의 개수를 세어 가분수로 나타낼 수 있다.`,
      ...changes,
      `분모가 같은 가분수는 분자가 클수록 크다. 분자를 작은 수부터 쓰면 ${n(order.map((i) => top[i]).join("<"))}이므로 카드의 순서는 ${labels(order)}이다.`,
      `맨 앞의 ${names[order[0]]} 카드에 적힌 수보다 작은 수는 없다. 뒤로 한 자리 갈 때마다 그 자리에 적힌 수보다 작은 수가 하나씩 늘어난다. 따라서 이 순서로 바르게 찍은 점은 ${list(range(0, 5), "개")}이다. 가, 나, 다, 라, 마, 바 순서로 다시 쓰면 ${list(normal, "개")}이다.`,
      `어느 쪽에 찍어도 한 짝에 한 점씩이므로 전체 점의 수는 같다. ${additions(range(0, 5))}이므로 모두 ${sum(normal)}개이다. 알려진 다섯 카드의 점은 ${additions(marks)}이므로 바 카드의 점은 ${minus(sum(normal), sum(marks))}개이다.`,
      `바르게 찍었을 때와 비교하면 ${diff.join(". ")}.`,
      "한 번 잘못 찍을 때마다 큰 수의 카드에서 점이 하나 줄고 작은 수의 카드에서 하나 늘어난다. 따라서 바른 기록에서 큰 쪽의 점 하나를 작은 쪽으로 옮기는 것과 같다.",
      ...proof,
      `작은 쪽에 잘못 찍은 두 점이 기록과 맞는 경우를 빠짐없이 확인했으므로 잘못 찍은 두 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `대분수를 가분수로 나타내고 분자를 비교하여 ${labels(order)} 순서로 크기가 커짐을 설명한다.`,
        `${printed[first]}을 ${fraction(top[first], d)}으로 바꾼다.`,
        `분모 ${d}만큼씩 묶어 가분수를 대분수로 바꾼 뒤 자연수 부분과 분수 부분을 차례로 비교한다.`,
        `${printed[first]}의 자연수 부분을 빼고 분수 부분의 분자를 그대로 가분수의 분자와 비교한다.`,
      ),
      mark(
        `각 수보다 작은 수가 몇 개인지 세어 바른 기록 ${list(normal, "개")}를 구하고 전체 ${sum(normal)}개에서 ${sum(marks)}개를 빼 바의 기록을 구한다.`,
        `가장 큰 수가 적힌 ${names[order[5]]} 카드에 바르게 찍을 점이 $5$개임을 설명한다.`,
        `${names[order[5]]} 카드를 넣은 다섯 짝부터 차례로 한 장씩 빼며 나머지 짝을 모두 적어 전체 점과 각 카드가 원래 받을 점을 센다.`,
        `잘못 찍은 두 짝에는 점이 없다고 보고 ${sum(normal)}개에서 두 개를 뺀다.`,
      ),
      mark(
        reason,
        `${names[extra[0]]} 카드가 점을 더 받았고 ${names[missing[0]]} 카드는 점을 잃었음을 찾는다.`,
        `큰 수부터 차례로 상대를 바꾸어 작은 쪽에 점을 주고 ${names[extra[0]]} 카드에 점이 ${observed[extra[0]]}개가 되는지와 다른 카드의 기록을 함께 확인한다.`,
        chain
          ? `점이 그대로인 카드를 모두 빼고 ${namePair([extra[0], missing[0]])} 한 짝만 고른다.`
          : `점이 늘어난 ${names[extra[0]]} 카드가 큰 쪽이었다고 본다.`,
      ),
      mark(
        `서로 다른 두 짝에서 작은 쪽에 각각 점을 주어 바 카드의 점까지 기록이 모두 맞는 경우가 ${solutions.length}가지임을 보인다.`,
        `${namePair(solutions[0][0])}에서 어느 카드에 잘못 찍었는지 밝힌다.`,
        `실제 기록 ${list(observed, "개")}에서 두 점을 큰 쪽으로 한 번씩 되돌려 모두 바른 기록이 되는 짝들을 빠짐없이 찾는다.`,
        `${namePair(solutions[0][0])}에서만 점을 두 번 옮겨도 된다고 본다.`,
      ),
    ],
  };
}

export const dots = shares({
  id: "reasoning-g3-shares-dots",
  section: fractionOrder,
  difficulty: "심화상",
  title: "카드에 찍힌 점",
  insight:
    "분수의 크기에 따라 각 카드가 받을 점의 수를 정하고, 두 번의 실수가 같은 카드에 미칠 수 있는 영향을 따져야 한다. 점의 수가 그대로인 경우도 살펴야 한다.",
  cases: rounds.map(make),
  solve(content, figure) {
    const [raw, ...marks] = read(
      content,
      figure,
      /^가, 나, 다, 라, 마, 바 카드의 수는 차례로 (.+?)입니다\. 두 장씩 만들 수 있는 모든 짝을 한 번씩 비교했습니다\. 큰 수의 카드에 점을 하나씩 찍다가 두 번은 작은 쪽에 잘못 찍었습니다\. 가, 나, 다, 라, 마 카드의 점은 차례로 \$([0-5])\$개, \$([0-5])\$개, \$([0-5])\$개, \$([0-5])\$개, \$([0-5])\$개입니다\. 잘못 찍은 두 짝으로 가능한 경우를 모두 구하고 이유를 설명하세요\.$/,
    );
    const values = readFaces(raw, 6).map((c) => {
      let { whole, numerator } = c;
      while (numerator >= c.denominator) {
        numerator -= c.denominator;
        whole++;
      }
      return { whole, numerator };
    });
    // Replay every comparison, assigning its one dot directly. The last
    // card's score is not a given and must not be looked up or supplied.
    const pairs: Pair[] = [];
    for (let i = 0; i < values.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = values[i],
          b = values[j];
        const cmp = a.whole - b.whole || a.numerator - b.numerator;
        requireGivens(cmp !== 0);
        pairs.push(cmp < 0 ? [i, j] : [j, i]);
      }
    }
    const answers: Pair[][] = [];
    for (let x = 1; x < pairs.length; x++)
      for (let y = 0; y < x; y++) {
        const tally = values.map(() => 0);
        pairs.forEach(([lo, hi], k) => {
          tally[k === x || k === y ? lo : hi]++;
        });
        if (marks.every((s, i) => Number(s) === tally[i]))
          answers.push([pairs[x], pairs[y]]);
      }
    requireGivens(answers.length > 0);
    return display(answers);
  },
});
