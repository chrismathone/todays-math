import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  mark,
  ratio,
  read,
  signed,
  special,
} from "./common";

// The two displayed equations and the relation between the two values of k.
const givens: readonly [number, number, number, number, number][] = [
  [2, 2, -10, 2, 1],
  [-2, 1, 1, 3, -6],
  [2, 3, 24, 3, 8],
  [-3, 1, -4, 4, 3],
  [3, 2, -14, 4, -6],
  [-4, 2, -10, 3, 6],
  [3, -2, -4, 4, -9],
  [-3, -2, -4, 3, -8],
  [2, -1, -1, 2, 9],
  [-2, 2, -4, 3, -16],
  [2, -1, 2, 5, -4],
  [-3, 3, 3, 3, -4],
];
const casesOfK = "$k=r$일 때 해가 무수히 많고 $k=s$일 때 해가 없다";
const ask = "일 때 가능한 $(a,b,r,s)$를 모두 구하고 그 이유를 설명하시오";

function make([d, e, c, mult, f]: (typeof givens)[number]): ReasoningCase {
  const right = `${coefficient(e)}k${signed(c)}`;
  const relation = `r=${mult}s${signed(f)}`;
  const h = mult - 1;
  const steps = [
    `두 식의 $x$, $y$의 계수가 서로 자리를 바꾸므로 두 식을 더하면 $x+y$가, 빼면 $x-y$가 한 묶음으로 나타난다. 더한 식은 $(k-a${signed(d)})(x+y)=${right}+b$이고 첫째 식에서 둘째 식을 뺀 식은 $(k-a${signed(-d)})(x-y)=${right}-b$이다.`,
    `$k-a$가 $${d}$도 $${-d}$도 아니면 $x+y$와 $x-y$의 계수는 모두 $0$이 아니다. 각각 그 계수로 나누면 $x+y$와 $x-y$가 정해진다. 둘을 더하면 $2x$, 빼면 $2y$이므로 $x$, $y$가 하나씩 정해진다. 더한 식과 뺀 식을 다시 더하거나 빼서 양변을 $2$로 나누면 원래 두 식이 되므로 이렇게 구한 한 쌍은 반드시 해가 된다.`,
    `$k-a=${d}$이면 두 식의 좌변은 모두 $${d}x${signed(d)}y$이다. $b=${right}$이면 같은 식이고 그렇지 않으면 같은 좌변의 값이 서로 다른 두 수가 되어야 하므로 해가 없다. $k-a=${-d}$이면 첫째 식의 좌변은 $${-d}x${signed(d)}y$, 둘째 식의 좌변은 $${d}x${signed(-d)}y$이다. 둘째 식에 $-1$을 곱하면 좌변이 같아지므로 $-b=${right}$이어야 같은 식이고 그렇지 않으면 해가 없다.`,
    `같은 식이 되면 $x$의 계수가 $0$이 아니므로 $y$를 아무 수로 정해도 $x$가 정해져 해가 무수히 많다. 같은 $k$에서 해가 무수히 많으면서 동시에 없을 수는 없으므로 $r$과 $s$는 서로 달라야 하며 $a${signed(d)}$와 $a${signed(-d)}$를 한 번씩 써야 한다. $${relation}$에서 양변에 $-s$를 더하면 $r-s=${coefficient(h)}s${signed(f)}$이다.`,
  ];
  const candidates = [1, -1].map((sign) => {
    const z = sign * d,
      gap = 2 * z;
    const s = (gap - f) / h,
      r = s + gap,
      a = r - z;
    const pr = e * r + c,
      ps = e * s + c,
      b = sign * pr;
    const valid = ps !== -sign * b;
    if (!Number.isInteger(s)) throw Error("두 값의 관계를 확인하세요.");
    steps.push(
      `$r=a${signed(z)}$, $s=a${signed(-z)}$이면 $r-s=${z}-${factor(-z)}=${gap}$이다. 그러므로 $${coefficient(h)}s${signed(f)}=${gap}$에서 $${coefficient(h)}s=${gap}-${factor(f)}=${gap - f}$이고 $s=${gap - f}\\div${h}=${s}$이다. 따라서 $r=${mult}\\times${factor(s)}${signed(f)}=${r}$이고 $a=${r}-${factor(z)}=${a}$이다.`,
      `$k=${r}$이면 $k-a=${r}-${factor(a)}=${z}$이고 첫째 식의 오른쪽은 $${e}\\times${factor(r)}${signed(c)}=${pr}$이다. ${sign === 1 ? "두 식의 좌변이 같으므로" : `둘째 식의 양변에 $-1$을 곱하면 좌변이 같아지므로 $-b=${pr}$에서`} $b=${b}$이어야 한다. 실제로 두 식은 모두 $${z}x${signed(d)}y=${pr}$로 정리된다. 임의의 $y$에 대하여 $x=\\frac{${pr}${signed(-d)}y}{${z}}$로 정하면 두 식을 모두 만족하는 해를 얻으므로 해가 무수히 많다.`,
      `$k=${s}$이면 $k-a=${s}-${factor(a)}=${-z}$이고 첫째 식의 오른쪽은 $${e}\\times${factor(s)}${signed(c)}=${ps}$이다. ${sign === 1 ? `둘째 식에 $-1$을 곱하면 오른쪽은 $-b=(-1)\\times${factor(b)}=${-b}$이다.` : `둘째 식의 오른쪽은 $b=${b}$이다.`} 이때 두 식의 좌변은 모두 $${-z}x${signed(d)}y$이다. ${valid ? `두 우변을 비교하면 $${ps}\\ne ${-sign * b}$이다. 같은 좌변에 서로 다른 값이 올 수 없으므로 해가 없다. 따라서 이 경우는 조건에 맞는다.` : `두 우변도 $${ps}$로 같다. 이 값에서도 해가 무수히 많으므로 이 경우는 제외한다.`}`,
    );
    return { a, b, r, s, sign, valid, ps };
  });
  const kept = candidates.filter((p) => p.valid).sort((u, v) => u.a - v.a);
  const answer = kept
    .map(({ a, b, r, s }) => `$(${a},${b},${r},${s})$`)
    .join(", ");
  const [p, q] = candidates;
  if (!kept.length)
    throw Error("주어진 두 경우 중 적어도 하나는 가능해야 합니다.");
  const test = candidates.find((k) => !k.valid) ?? q;
  steps.push(
    `$r$과 $s$를 정하는 두 가지 순서를 모두 확인했으므로 가능한 $(a,b,r,s)$는 ${answer}이다.`,
  );
  return {
    parameters: { d, e, c, mult, f },
    branch:
      kept.length === 2
        ? "두 순서 모두 가능"
        : kept[0].sign === 1
          ? "그대로 두 식이 일치"
          : "부호를 바꾸어 일치",
    content: `두 상수 $a$, $b$에 대하여 연립방정식 $(k-a)x${signed(d)}y=${right}$, $${d}x+(k-a)y=b$가 있다. ${casesOfK}. $${relation}$${ask}.`,
    answer,
    steps,
    methods: [
      mark(
        `더한 식과 뺀 식에서 $k-a$가 $${d}$와 $${-d}$ 중 어느 것도 아니면 해가 한 쌍임을 보이고 두 예외에서 오른쪽 $${right}$와 $b$의 관계를 구별했다.`,
        `$k-a=${d}$일 때 두 식의 좌변이 $${d}x${signed(d)}y$로 같아짐을 알아냈다.`,
        `첫째 식에 $${d}$를, 둘째 식에 $k-a$를 곱해 빼면 $y$의 계수는 $${d * d}-(k-a)^2$이다. 이 값이 $0$이 아니면 $y$와 둘째 식의 $x$가 차례로 정해짐을 보였다.`,
        `$k-a=${-d}$에서 두 식의 좌변의 부호가 반대인데도 $b=${right}$이어야 한다고 보았다.`,
      ),
      mark(
        `$${relation}$과 $r-s=${2 * d}$ 또는 $r-s=${-2 * d}$를 함께 풀어 $(r,s)=(${p.r},${p.s}),(${q.r},${q.s})$를 구하고 각각의 $a$를 정했다.`,
        `$r=a${signed(d)}$인 순서에서 $${coefficient(h)}s=${2 * d - f}$까지 얻었다.`,
        `$r=a${signed(d)}$, $s=a${signed(-d)}$를 $${relation}$에 직접 넣어 $a=${p.a}$를 구하고 둘을 바꾸어 넣어 $a=${q.a}$도 얻었다.`,
        `$${relation}$에서 $r$이 반드시 $s$보다 크다고 생각하여 $r-s=${-2 * Math.abs(d)}$인 경우를 조사하지 않았다.`,
      ),
      mark(
        `$r=${p.r}$일 때 $b=${p.b}$, $r=${q.r}$일 때 $b=${q.b}$를 구하고 각각 $s=${p.s}$와 $s=${q.s}$에서 해가 없는지 확인하여 ${answer}를 남겼다.`,
        `$r=${test.r}$에서 해가 무수히 많으려면 $b=${test.b}$이어야 함을 보였다.`,
        `$k=${test.s}$일 때 왼쪽이 $0$이 되도록 두 식을 더하거나 빼서 오른쪽에 남는 수 $${test.ps}-${factor(-test.sign * test.b)}=${test.ps + test.sign * test.b}$가 $0$인지 판정하고 다른 순서도 조사했다.`,
        test.valid
          ? `$k=${test.s}$에서 왼쪽을 맞췄을 때 오른쪽이 $${test.ps}$와 $${-test.sign * test.b}$로 다른데도 해가 무수히 많다고 보았다.`
          : `$k=${test.r}$에서 두 식이 같아진다는 것만 보고 $k=${test.s}$에서도 같은 식이 되는 $a=${test.a}$를 남겼다.`,
      ),
    ],
  };
}

export const exceptionalValues = advanced({
  id: "reasoning-m2-reach-exceptional-values",
  section: special,
  title: "두 가지 해의 기록",
  insight:
    "해의 개수가 바뀔 수 있는 두 값에 서로 다른 역할을 주어야 한다. 한 값에서 두 식을 일치시킨 뒤에도 다른 값에서 같은 일이 생기지 않는지 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [[dy, ek, offset, dx], , [m, delta]] = read(
      content,
      figure,
      /두 상수 \$a\$, \$b\$에 대하여 연립방정식 \$\(k-a\)x([+-][2-9])y=(-?[2-9]?)k([+-][1-9]\d?)\$, \$(-?[2-9])x\+\(k-a\)y=b\$가 있다/,
      casesOfK,
      /\$r=([2-9])s([+-][1-9]\d?)\$일 때 가능한 \$\(a,b,r,s\)\$를 모두 구하고 그 이유를 설명하시오/,
    );
    const d = Number(dx),
      e = ek === "-" ? -1 : Number(ek || 1),
      c = Number(offset),
      mult = Number(m),
      f = Number(delta);
    if (Number(dy) !== d) throw Error("두 식의 계수가 맞지 않습니다.");
    // Dependent rows require (k-a)^2=d^2. With h=m-1, the relation
    // r-ms=f makes A=ha integral and bounds it by (m+1)|d|+|f|.
    // Search all A, and compare augmented rows by cross products.
    const h = mult - 1,
      offsetK = h * Math.abs(d),
      bound = (mult + 1) * Math.abs(d) + Math.abs(f);
    const results: string[] = [];
    for (let A = -bound; A <= bound; A++) {
      for (const R of [A - offsetK, A + offsetK]) {
        const S = 2 * A - R;
        if (R !== mult * S + h * f) continue;
        const z = (R - A) / h;
        const B = (z * (e * R + h * c)) / d;
        if (-z * (e * S + h * c) === d * B) continue;
        results.push(
          `$(${ratio(A, h)},${ratio(B, h)},${ratio(R, h)},${ratio(S, h)})$`,
        );
      }
    }
    if (!results.length) throw Error("두 기록이 동시에 성립하지 않습니다.");
    return results.join(", ");
  },
});
