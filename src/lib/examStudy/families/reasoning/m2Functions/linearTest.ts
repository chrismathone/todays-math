import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  list,
  mark,
  ratio,
  read,
  signed,
  tuples,
  valuesSection,
} from "./common";

// Cards, p, sign, q, h, r, input t, f(t), and requested input z.
// The original expression is ax(x+p) ± bx(x+q) + hx² + c(x+r).
const records = [
  [[-7, -5, -3, -1, 2, 4], -2, -1, -1, 2, -3, 0, 21, -2],
  [[-7, -5, -2, -1, 1, 4], -2, 1, -3, 3, -4, 0, 28, 3],
  [[-3, -2, -1, 1, 4, 7], 1, -1, 2, 3, 4, -4, 28, -2],
  [[-5, -3, -1, 1, 3], -1, -1, -2, 2, 4, 0, -12, -3],
  [[-6, -5, -4, -2, 1, 2], -2, 1, -1, 4, 3, 0, -6, 2],
  [[-3, -1, 1, 3, 5], 2, 1, 1, -4, 1, -1, -3, -2],
  [[-7, -3, -1, 3], -1, 1, -2, 4, -2, 2, 14, -2],
  [[-2, -1, 1, 3, 4, 5], -1, 1, 1, -3, 4, 1, 20, -3],
  [[-5, -4, -2, -1, 1], 3, -1, 2, -3, -3, 1, 15, -2],
  [[-7, -4, -1, 2], -1, -1, -3, 3, -2, 2, 14, -1],
  [[-3, -1, 1, 2, 3, 4], -1, 1, 1, -3, 3, 3, -3, 1],
  [[-4, -3, -1, 0, 1, 2], 1, -1, -3, 1, -2, -2, -2, 1],
] as const;
const signTerm = (n: number) => (n > 0 ? "+" : "") + coefficient(n);
const choose = "서로 다른 세 수 $a$, $b$, $c$를 다음 수 중에서 고른다";
const ask = "가능한 경우를 모두 구하고 그 이유를 설명하시오";

function make([
  raw,
  p,
  s,
  q,
  h,
  r,
  t,
  y,
  z,
]: (typeof records)[number]): ReasoningCase {
  const cards: number[] = [...raw];
  const expr = `ax(x${signed(p)})${signTerm(s)}bx(x${signed(q)})${signTerm(h)}x^2+c(x${signed(r)})`;
  const pair = `a${signTerm(s)}b`,
    linear = `${coefficient(p)}a${signTerm(s * q)}b`;
  const pairs = cards.flatMap((a) =>
    cards.filter((b) => a !== b && a + s * b === -h).map((b) => [a, b]),
  );
  const steps = [
    `괄호를 풀고 같은 차수끼리 모으면 $f(x)=(${pair}${signed(h)})x^2+(${linear}+c)x${signTerm(r)}c$이다.`,
    `일차함수이려면 $x^2$의 계수는 $0$이고 $x$의 계수는 $0$이 아니어야 한다. 따라서 $${pair}=${-h}$이고 $${linear}+c\\ne0$이다.`,
    `$a$를 주어진 수 중 하나로 고르면 $b=${coefficient(-s)}a${signed(-h * s)}$이다. $b$도 목록에 있고 $a$와 달라야 하므로 가능한 $(a,b)$는 ${tuples(pairs)}이다.`,
    `$u=${linear}$로 두면 $f(x)=(u+c)x${signTerm(r)}c$이다. 이제 각 쌍에서 $u$를 구해 함숫값 조건과 일차항의 계수를 확인한다.`,
  ];
  const condition =
    t === 0
      ? `${coefficient(r)}c=${y}`
      : t + r === 0
        ? `${coefficient(t)}u=${y}`
        : `${coefficient(t)}u${signTerm(t + r)}c=${y}`;
  steps.push(
    `$f(${t})=${y}$에서 $${condition}$이다. ` +
      (t === 0
        ? `입력이 $0$이므로 $c=${y}\\div${factor(r)}=${y / r}$로 정해진다.`
        : t + r === 0
          ? `$c$가 들어간 항이 사라져 $u=${y}\\div${factor(t)}=${y / t}$이다. 이때 $c$는 아직 정해지지 않는다.`
          : `따라서 $c=(${y}${signTerm(-t)}u)\\div${factor(t + r)}$이다.`),
  );
  const good: number[][] = [];
  let constant: number[] = [];
  for (const [a, b] of pairs) {
    const u = p * a + s * q * b;
    const lead = `$(a,b)=(${a},${b})$이면 $u=${p}\\times${factor(a)}${s * q > 0 ? "+" : "-"}${Math.abs(q)}\\times${factor(b)}=${u}$이다.`;
    if (t + r === 0 && t * u !== y) {
      steps.push(
        `${lead} $${t}\\times${factor(u)}=${t * u}\\ne${y}$이므로 제외한다.`,
      );
      continue;
    }
    const rest = cards.filter((n) => n !== a && n !== b);
    const cs = t + r === 0 ? rest : [(y - t * u) / (t + r)];
    const calc =
      t + r === 0
        ? `남은 수 ${list(rest)} 중에서 $c$를 고른다.`
        : t === 0
          ? `함숫값 조건에서 $c=${cs[0]}$이다.`
          : `$c=(${y}-${factor(t)}\\times${factor(u)})\\div${factor(t + r)}=${ratio(y - t * u, t + r)}$이다.`;
    if (!rest.includes(cs[0])) {
      steps.push(
        `${lead} ${calc} ${cards.includes(cs[0]) ? "이미 고른 수를 다시 쓸 수 없으므로" : "목록에 없는 수이므로"} 제외한다.`,
      );
      continue;
    }
    steps.push(`${lead} ${calc}`);
    for (const c of cs) {
      const k = u + c;
      if (!k) {
        constant = [a, b, c];
        steps.push(
          `$c=${c}$이면 $u+c=${u}${signed(c)}=0$이므로 $f(x)=${r * c}$이다. 함숫값 조건은 맞지만 일차함수가 아니다.`,
        );
        continue;
      }
      const value = k * z + r * c;
      steps.push(
        `$c=${c}$이면 $u+c=${u}${signed(c)}=${k}\\ne0$이다. 따라서 일차함수이고 $f(${z})=${k}\\times${factor(z)}${signed(r * c)}=${value}$이다.`,
      );
      good.push([a, b, c, value]);
    }
  }
  const answer = tuples(good);
  const [a, b, c, value] = good[0];
  return {
    parameters: { cards, p, s, q, h, r, t, y, z },
    branch:
      t === 0
        ? "상수항부터 결정"
        : t + r === 0
          ? "한 문자가 사라짐"
          : "두 계수를 함께 이용",
    content: `${choose}. ${list(cards)}. 일차함수 $f(x)=${expr}$에서 $f(${t})=${y}$이다. 답은 $(a,b,c,f(${z}))$ 꼴로 쓴다. ${ask}.`,
    steps: [
      ...steps,
      `가능한 모든 쌍에서 세 수가 서로 다르고 일차항이 남는 경우만 골랐으므로 답은 ${answer}이다.`,
    ],
    answer,
    methods: [
      mark(
        `동류항을 모아 $${pair}=${-h}$와 $${linear}+c\\ne0$을 모두 얻었다.`,
        `$x^2$의 계수 $${pair}${signed(h)}$가 $0$이어야 함을 썼다.`,
        `두 곱에서 나온 $x^2$항의 합을 $${coefficient(-h)}x^2$과 비교하고 남은 일차항의 계수를 따로 구했다.`,
        `일차항이 없어져도 $x^2$항만 사라지면 일차함수라고 보았다.`,
      ),
      mark(
        `$${pair}=${-h}$에 맞고 두 수가 서로 다른 $(a,b)$를 $${pairs.length}$개 모두 찾았다.`,
        `$(${a},${b})$가 $${pair}=${-h}$를 만족함을 확인했다.`,
        `$b$부터 정하고 $a=${coefficient(-s)}b${signed(-h)}$로 짝을 찾았다.`,
        s === 1
          ? `두 수의 합이 같다는 이유로 순서를 바꾼 쌍을 뺐다.`
          : `$a-b$와 $b-a$가 같다고 보고 $(${b},${a})$도 넣었다.`,
      ),
      mark(
        `$u=${linear}$로 놓거나 직접 대입해 $${condition}$을 얻고 각 쌍에 대해 남은 수 중 가능한 $c$를 빠짐없이 골랐다.`,
        `$(${a},${b})$일 때 $c=${c}$를 대입하여 $f(${t})=${y}$를 확인했다.`,
        `각 쌍마다 남은 수를 $c$에 넣고 처음 식에서 $f(${t})$를 직접 계산했다.`,
        t + r === 0
          ? `$c$의 계수가 $0$인데도 $c=0$이라고 단정했다.`
          : `$x=${t}$를 대입할 때 상수항 $${coefficient(r)}c$를 빠뜨렸다.`,
      ),
      mark(
        `${tuples([constant])}에서는 일차항이 사라짐을 보이고 나머지 가능한 경우마다 $f(${z})$를 계산했다.`,
        `${tuples([constant])}에서 함수가 상수 $${y}$로 정리됨을 확인했다.`,
        `$x^2$항이 사라진 뒤 $f(0)\\ne f(1)$인 경우만 남겨 처음 식에 $x=${z}$를 대입했다.`,
        `$(${a},${b},${c})$일 때 $f(${z})=${value}$ 대신 주어진 함숫값 $${y}$를 답에 썼다.`,
      ),
    ],
  };
}

export const linearTest = advanced({
  id: "reasoning-m2-functions-linear-test",
  section: valuesSection,
  title: "함숫값 기록을 만족하는 일차식",
  insight:
    "주어진 함숫값을 만드는 식 중에서 제곱항이 사라지고 일차항이 남는 경우만 골라야 한다. 대입하는 수에 따라 한 문자가 사라져 가능한 값을 다시 따져야 할 수도 있다.",
  cases: records.map(make),
  solve(content, figure) {
    const [
      ,
      [pack],
      [one, sign, two, square, last, input, recorded],
      [target],
    ] = read(
      content,
      figure,
      choose,
      /(\$(?:0|-?[1-9]\d?)\$(?:, \$(?:0|-?[1-9]\d?)\$){3,5})/,
      /일차함수 \$f\(x\)=ax\(x([+-][1-9])\)([+-])bx\(x([+-][1-9])\)([+-][2-9]?)x\^2\+c\(x([+-][1-9])\)\$에서 \$f\((0|-?[1-9])\)=(0|-?[1-9]\d?)\$이다/,
      /답은 \$\(a,b,c,f\((0|-?[1-9])\)\)\$ 꼴로 쓴다/,
      ask,
    );
    const cards = pack
      .split(", ")
      .map((v) => Number(v.slice(1, -1)))
      .sort((a, b) => a - b);
    if (new Set(cards).size !== cards.length || input === target)
      throw Error("수의 목록과 두 입력값을 확인하세요.");
    // In the printed expression no power exceeds two. Equal changes on
    // [-1,0] and [0,1] test for cancellation, a nonzero change rules out constants.
    const result: number[][] = [];
    for (const a of cards)
      for (const b of cards)
        for (const c of cards) {
          if (a === b || b === c || a === c) continue;
          const f = (x: number) =>
            a * x * (x + Number(one)) +
            (sign === "+" ? b : -b) * x * (x + Number(two)) +
            Number(square.length === 1 ? square + "1" : square) * x * x +
            c * (x + Number(last));
          if (f(Number(input)) !== Number(recorded)) continue;
          if (f(1) - f(0) === f(0) - f(-1) && f(1) !== f(0))
            result.push([a, b, c, f(Number(target))]);
        }
    if (!result.length) throw Error("조건에 맞는 일차함수가 없습니다.");
    return tuples(result);
  },
});
