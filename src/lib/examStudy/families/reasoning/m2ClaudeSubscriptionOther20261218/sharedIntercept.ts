import type { ReasoningCase, ReasoningFamily } from "../types";
import { mark, middleTwo, need, tex } from "./common";

/**
 * J20402 일차함수의 그래프와 절편 · 심화중. Two lines y=ax+c and y=mx+b meet
 * only at one point of the x-axis: equal x-intercepts give b=mc/a, the
 * integer intercept makes a a signed divisor of c, the bound on b removes
 * small |a|, and a=m makes the two graphs the same line.
 */
interface Lines {
  c: number;
  m: number;
  bound: number;
}

const signed = (n: number) => (n < 0 ? `${n}` : `+${n}`);
const slope = (n: number) => (n === 1 ? "" : n === -1 ? "-" : `${n}`);
const first = (l: Lines) => `y=ax${signed(l.c)}`;
const second = (l: Lines) => `y=${slope(l.m)}x+b`;

function prompt(l: Lines) {
  return tex`정수 $a$와 상수 $b$에 대하여 두 일차함수 $${first(l)}$, $${second(l)}$의 그래프가 다음 조건을 모두 만족시킨다. (가) 두 그래프는 $x$축 위의 한 점에서만 만난다. (나) 두 그래프의 $x$절편은 정수이다. (다) $-${l.bound}\le b\le ${l.bound}$이다. 가능한 순서쌍 $(a,b)$를 모두 구하고, 조건을 만족시키지 않는 $a$의 값을 버린 근거를 함께 쓰시오.`;
}

/** x-intercept of y=ax+c as TeX in a. */
const firstIntercept = (l: Lines) =>
  l.c > 0 ? `-\\frac{${l.c}}{a}` : `\\frac{${-l.c}}{a}`;
/** x-intercept of y=mx+b as TeX in b. */
const secondIntercept = (l: Lines) =>
  l.m > 0
    ? l.m === 1
      ? "-b"
      : `-\\frac{b}{${l.m}}`
    : l.m === -1
      ? "b"
      : `\\frac{b}{${-l.m}}`;
const product = (l: Lines) => l.m * l.c;
const bFormula = (l: Lines) =>
  product(l) > 0
    ? `b=\\frac{${product(l)}}{a}`
    : `b=-\\frac{${-product(l)}}{a}`;

function divisors(n: number) {
  const out: number[] = [];
  for (let d = 1; d <= Math.abs(n); d++) if (n % d === 0) out.push(d);
  return out;
}
const candidateList = (l: Lines) =>
  divisors(l.c)
    .map((d) => `\\pm${d}`)
    .join(", ");

function analyse(l: Lines) {
  const rows = divisors(l.c)
    .flatMap((d) => [d, -d])
    .map((a) => {
      const b = (l.m * l.c) / a;
      const inRange = Math.abs(b) <= l.bound;
      return { a, b, inRange, same: a === l.m };
    });
  const kept = rows
    .filter((r) => r.inRange && !r.same)
    .sort((x, y) => x.a - y.a);
  return { rows, kept };
}

const pair = (a: number, b: number) => `(${a},${b})`;
function answerOf(l: Lines) {
  const { kept } = analyse(l);
  return tex`가능한 순서쌍 $(a,b)$는 ${kept.map((r) => `$${pair(r.a, r.b)}$`).join(", ")}로 모두 $${kept.length}$개이다.`;
}

const outList = (l: Lines) => {
  const out = analyse(l).rows.filter((r) => !r.inRange && r.a > 0);
  return `a=${out.map((r) => `\\pm${r.a}`).join(",\\ ")}`;
};
const sameLine = (l: Lines) => `y=${slope(l.m)}x${signed(l.c)}`;

function sharedCase(l: Lines): ReasoningCase {
  const { rows, kept } = analyse(l);
  const same = rows.find((r) => r.same);
  const intercepts = tex`$x$절편은 $y=0$일 때의 $x$의 값이다. $0=ax${signed(l.c)}$에서 첫째 그래프의 $x$절편은 $${firstIntercept(l)}$이고, $0=${slope(l.m)}x+b$에서 둘째 그래프의 $x$절편은 $${secondIntercept(l)}$이다.`;
  const meet = tex`두 그래프가 $x$축 위의 한 점에서 만나면 그 점은 두 그래프에서 모두 $y$좌표가 $0$인 점이므로 두 $x$절편이 같다. 따라서 $${firstIntercept(l)}=${secondIntercept(l)}$이고, 이 식을 $b$에 대하여 정리하면 $${bFormula(l)}$이다. 이때 $b$는 $a$의 값 하나에 하나로 정해진다.`;
  const divide = tex`조건 (나)에서 $${firstIntercept(l)}$의 값이 정수이려면 $a$는 $${Math.abs(l.c)}$의 약수이거나 그 약수에 음의 부호를 붙인 수여야 한다. 따라서 $a$의 후보는 $${candidateList(l)}$이다. 이 밖의 정수 $a$에서는 첫째 그래프의 $x$절편이 정수가 아니므로 버린다. 두 $x$절편이 같으므로 둘째 그래프의 $x$절편도 함께 정수가 된다.`;
  const bounds = tex`후보마다 $a$의 값을 $${bFormula(l)}$에 넣어 $b$를 구하면 ${rows
    .map((r) => `$a=${r.a}$일 때 $b=${r.b}$`)
    .join(
      ", ",
    )}이다. 조건 (다)에서 $b$는 $-${l.bound}$ 이상 $${l.bound}$ 이하이어야 하므로 버리는 값은 $${outList(l)}$이다.`;
  const sameText = same
    ? same.inRange
      ? tex`남은 후보 가운데 $a=${l.m}$이면 $b=${same.b}$이고 두 식이 모두 $${sameLine(l)}$가 되어 두 그래프가 겹친다. 이때 두 그래프는 무수히 많은 점에서 만나므로 한 점에서만 만난다는 조건 (가)에 어긋나서 버린다. 기울기가 서로 다른 나머지 후보에서는 두 그래프가 한 점에서만 만나고, 그 점이 공통인 $x$절편의 점이므로 조건 (가)를 만족시킨다.`
      : tex`$a=${l.m}$이면 두 그래프의 기울기가 같아 $b=${same.b}$일 때 두 식이 모두 $${sameLine(l)}$가 되어 겹치는데, 이 경우는 조건 (다)에서 이미 빠졌다. 남은 후보는 모두 기울기가 $${l.m}$와 다르므로 두 그래프가 한 점에서만 만나고, 그 점이 공통인 $x$절편의 점이므로 조건 (가)를 만족시킨다.`
    : tex`후보 가운데 $${l.m}$은 없으므로 남은 후보는 모두 기울기가 $${l.m}$와 달라 두 그래프가 한 점에서만 만나고, 그 점이 공통인 $x$절편의 점이므로 조건 (가)를 만족시킨다.`;
  const check = kept[0];
  const answer = answerOf(l);
  const verify = tex`예를 들어 $a=${check.a}$, $b=${check.b}$이면 두 그래프의 $x$절편은 모두 $${-l.c / check.a}$이다. 따라서 ${answer}`;
  return {
    parameters: { ...l },
    branch: same?.inRange
      ? "같은 직선이 조건 (가)로 빠지는 경우"
      : "같은 직선 후보가 조건 (다)로 먼저 빠지는 경우",
    content: prompt(l),
    answer,
    steps: [intercepts, meet, divide, bounds, sameText, verify],
    methods: [
      mark(
        tex`두 그래프의 $x$절편을 구하면 각각 $${firstIntercept(l)}$, $${secondIntercept(l)}$이고, $x$축 위에서 만나면 두 $x$절편이 같다는 식을 세워 정리하면 $${bFormula(l)}$이다.`,
        "두 $x$절편은 구했으나 같다는 식을 세우지 못했거나, 식은 세웠지만 $b$를 $a$로 나타내는 계산에서 부호를 틀렸다.",
        "만나는 점의 좌표를 $(t,0)$으로 놓고 두 식에 대입하여 $a$와 $b$를 $t$로 나타내는 풀이도 인정한다.",
        "만나는 점이 $x$축 위에 있다는 조건을 $y$절편이 같다는 뜻으로 읽었다.",
      ),
      mark(
        tex`조건 (나)에서 $a$의 후보를 모두 찾으면 $${candidateList(l)}$이고, 조건 (다)로 버리는 값은 $${outList(l)}$이다.`,
        "후보를 양의 약수만 찾았거나, 조건 (다)로 버릴 값 가운데 일부를 빠뜨렸다.",
        "$x$절편을 정수 $t$로 놓고 $a$와 $b$를 $t$로 나타낸 뒤 $t$의 범위를 정하는 풀이도 인정한다.",
        "음의 약수를 빠뜨려 순서쌍의 절반만 찾았다.",
      ),
      mark(
        tex`$a=${l.m}$이면 두 그래프가 같은 직선 $${sameLine(l)}$가 될 수 있음을 따져 조건 (가)와 맞는지 확인하고, 남은 순서쌍을 모두 쓴다.`,
        "남은 순서쌍은 바르게 썼으나 기울기가 같은 경우를 따지지 않았거나 그 까닭이 불완전하다.",
        "두 그래프의 기울기가 다르면 한 점에서만 만난다는 사실로 남은 후보를 한꺼번에 확인해도 인정한다.",
        "기울기가 같고 $y$절편도 같은 두 그래프를 한 점에서 만난다고 보았다.",
      ),
    ],
  };
}

const editions: Lines[] = [
  { c: 12, m: -3, bound: 20 },
  { c: 30, m: 5, bound: 30 },
  { c: -15, m: -5, bound: 15 },
  { c: 20, m: 4, bound: 10 },
  { c: 18, m: -2, bound: 12 },
  { c: 24, m: 6, bound: 16 },
];

const pattern =
  /^정수 \$a\$와 상수 \$b\$에 대하여 두 일차함수 \$y=ax([+-]\d+)\$, \$y=(-?\d*)x\+b\$의 그래프가 .* \(다\) \$-(\d+)\\le b\\le (\d+)\$이다\./;

function read(content: string): Lines {
  const g = pattern.exec(content);
  need(g, "발문의 식을 읽을 수 없습니다.");
  const m = g[2] === "" ? 1 : g[2] === "-" ? -1 : Number(g[2]);
  const l: Lines = { c: Number(g[1]), m, bound: Number(g[3]) };
  need(
    g[3] === g[4] && l.c !== 0 && Math.abs(l.c) <= 60 && l.m !== 0,
    "조건의 수를 확인하세요.",
  );
  need(prompt(l) === content, "발문의 조건이 완전하지 않습니다.");
  return l;
}

export const sharedXIntercept: ReasoningFamily = {
  ...middleTwo,
  section: "일차함수의 그래프와 절편",
  difficulty: "심화중",
  id: "reasoning-m2-claude-sub-other-20261218-shared-x-intercept",
  title: "x축 위의 한 점에서만 만나는 두 일차함수 그래프의 계수 짝 찾기",
  insight:
    "두 그래프가 $x$축 위에서 만난다는 말을 두 $x$절편이 같다는 식으로 바꾸어야 $a$와 $b$의 관계가 생긴다. 그 뒤 $x$절편이 정수라는 조건은 음의 약수까지 포함한 후보를 만들고, $b$의 범위는 절댓값이 작은 후보를 지우며, 기울기가 같은 후보는 두 그래프가 겹치는지 따로 판단해야 하므로 세 조건을 서로 다른 단계에서 써야 한다.",
  prerequisites: ["m1-01-02-c1", "m2-04-01-c4"],
  cases: editions.map(sharedCase),
  solve(content, figure) {
    need(figure === undefined, "그림이 없는 문항입니다.");
    const l = read(content);
    // Independent route: scan the common integer x-intercept t. Then a=-c/t
    // must be an integer, b=-mt, and the two lines must be different.
    const found: [number, number][] = [];
    for (let t = -Math.abs(l.c); t <= Math.abs(l.c); t++) {
      if (t === 0 || l.c % t !== 0) continue;
      const a = -l.c / t;
      const b = -l.m * t;
      const sameLine = a === l.m && b === l.c;
      if (Math.abs(b) <= l.bound && !sameLine && a !== l.m) found.push([a, b]);
    }
    found.sort((x, y) => x[0] - y[0]);
    return tex`가능한 순서쌍 $(a,b)$는 ${found.map(([a, b]) => `$${pair(a, b)}$`).join(", ")}로 모두 $${found.length}$개이다.`;
  },
  methodEvidence(content) {
    const l = read(content);
    return [
      [firstIntercept(l), secondIntercept(l), bFormula(l)],
      [candidateList(l), outList(l)],
      [sameLine(l)],
    ];
  },
};
