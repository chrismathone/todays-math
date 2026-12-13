import type { ReasoningCase } from "../types";
import {
  coefficient,
  fraction,
  linear,
  mark,
  read,
  reals,
  root,
  signed,
} from "./shared";

type Given =
  | { form: "sum" | "inverse"; a: number; b: number; c: number }
  | { form: "square"; p: number; q: number; d: number }
  | { form: "product"; p: number; q: number; u: number; v: number };

// Reciprocal denominators change sign to the left of zero. Thus positivity
// is essential to both kinds of problem, including every maximum.
const givens: readonly Given[] = [
  { form: "sum", a: 1, c: 0, b: 2 },
  { form: "sum", a: 1, c: 3, b: 4 },
  { form: "sum", a: 1, c: -4, b: 7 },
  { form: "sum", a: 4, c: 0, b: 9 },
  { form: "sum", a: 2, c: 1, b: 5 },
  { form: "sum", a: 9, c: -2, b: 1 },
  { form: "inverse", a: 1, c: 9, b: 16 },
  { form: "inverse", a: 3, c: 12, b: 5 },
  { form: "square", p: 1, q: 5, d: 22 },
  { form: "square", p: 2, q: 6, d: 11 },
  { form: "product", p: 1, q: 1, u: 1, v: 25 },
  { form: "product", p: 2, q: 1, u: 3, v: 5 },
];

function answerText(
  reciprocal: boolean,
  rational: boolean,
  x: string,
  value: string,
) {
  const word = reciprocal ? "최댓값" : "최솟값";
  return `${rational ? "유리수" : "무리수"}일 때 $x=${x}$에서 ${word}은 $${value}$이다. ${rational ? "무리수" : "유리수"}일 때는 ${word}이 없다`;
}

function expand(given: Given) {
  if (given.form === "square") {
    const { p, q, d } = given;
    return {
      a: p * p,
      b: q * q - d,
      c: 2 * p * q,
      expression: `(${coefficient(p)}x+${q})^2-${d}`,
      detail: `제곱을 풀면 $${coefficient(p * p)}x^2+${2 * p * q}x+${q * q}-${d}$`,
    };
  }
  if (given.form === "product") {
    const { p, q, u, v } = given;
    return {
      a: p * u,
      b: q * v,
      c: p * v + q * u,
      expression: `(${coefficient(p)}x+${q})(${coefficient(u)}x+${v})`,
      detail: `곱을 풀면 $${coefficient(p * u)}x^2+${coefficient(p * v)}x+${coefficient(q * u)}x+${q * v}$`,
    };
  }
  return { ...given, expression: "", detail: "" };
}

function make(given: Given): ReasoningCase {
  const { a, b, c, expression, detail } = expand(given);
  const reciprocal = given.form !== "sum";
  const polynomial = linear([
    [a, "x^2"],
    [c, "x"],
    [b, ""],
  ]);
  const formula = reciprocal
    ? `\\frac{x}{${expression || polynomial}}`
    : `\\frac{${polynomial}}{x}`;
  const n = a * b,
    k = Math.floor(Math.sqrt(n)),
    rational = k * k === n;
  const r = rational ? String(k) : root(n);
  const best = rational ? String(2 * k + c) : `2${r}${c ? signed(c) : ""}`;
  const point = rational ? fraction(k, a) : a === 1 ? r : `\\frac{${r}}{${a}}`;
  const extremum = reciprocal ? `\\frac{1}{${best}}` : best;
  const answer = answerText(reciprocal, rational, point, extremum);
  const word = reciprocal ? "최댓값" : "최솟값";
  const ax = `${coefficient(a)}x`;
  const shift = c ? signed(c) : "";
  const sum = `z+\\frac{${n}}{z}`;
  const original = `${ax}${shift}+\\frac{${b}}{x}`;
  const newX = a === 1 ? "w" : `\\frac{w}{${a}}`;
  const sign = reciprocal ? `$r>0$이고 $${c}>0$이므로 $s$는 양수이다. ` : "";
  const rearranged = reciprocal
    ? `분모의 각 항을 $x$로 나누면 원래 식은 $s=${original}$의 역수이다.`
    : `분자의 각 항을 $x$로 나누면 원래 식은 $s=${original}$이다.`;
  const shiftStep =
    a === 1
      ? `$z=x$로 놓으면`
      : `$z=${ax}$로 놓으면 $\\frac{${b}}{x}=\\frac{${a}\\times ${b}}{${ax}}=\\frac{${n}}{z}$이므로`;
  const improve = rational
    ? [
        `이제 임의의 양의 무리수 $x$를 택하면 $z$도 무리수이다. ${a === 1 ? "" : `$z$가 유리수라면 $${a}$로 나누어 $x$도 유리수가 되기 때문이다. `}$z$와 $${r}$ 사이의 수 $w=\\frac{z+${r}}{2}$를 택한다. $w$가 유리수라면 $z=2w-${r}$도 유리수이므로 $w$는 양의 무리수이다.`,
        `$z$를 $w$로 바꾸기 전의 합에서 바꾼 뒤의 합을 빼면 $(z-w)+\\frac{${n}(w-z)}{zw}$이다. 이는 $\\frac{(z-w)(zw-${n})}{zw}$와 같다.`,
        `$z>${r}$이면 $z>w>${r}$이므로 $z-w>0$, $zw>${r}^2=${n}$이다. $z<${r}$이면 $0<z<w<${r}$이므로 $z-w<0$, $zw<${n}$이다. 두 경우 모두 분자는 양수이고 분모도 양수이므로 합은 반드시 작아진다.`,
      ]
    : [
        `이제 임의의 양의 유리수 $x$를 택하면 두 수 $z$, $t=\\frac{${n}}{z}$ 모두 양의 유리수이다. $z=t$이면 $z^2=${n}$이 되어 불가능하다. 두 수의 곱은 $zt=${n}$이므로 합을 줄이기 위해 두 수의 평균 $w=\\frac{z+t}{2}$를 택한다. 이 수도 양의 유리수이다.`,
        `$4w^2=(z+t)^2=z^2+2zt+t^2$이다. 여기서 $4zt$를 빼면 $4w^2-${4 * n}=(z-t)^2>0$이다. 따라서 $w^2>${n}$이다.`,
        `양수 $w$로 나누면 $\\frac{${n}}{w}<w$이므로 $w+\\frac{${n}}{w}<2w=z+t$이다. 곧 $z$를 $w$로 바꾸면 합이 반드시 작아진다.`,
      ];
  return {
    parameters: given,
    branch: rational
      ? "무리수를 유지하며 가운데로 이동"
      : "두 유리수의 평균으로 이동",
    content: `양의 실수 $x$에 대하여 식 $${formula}$의 값을 생각한다. $x$가 유리수인 경우와 무리수인 경우로 나누어 ${word}이 있는지 판단하시오. 있으면 그 값과 그때의 $x$를 구하고, 없으면 어떤 $x$에서든 조건을 지키면서 더 ${reciprocal ? "큰" : "작은"} 값을 만드는 방법을 설명하시오.`,
    answer,
    steps: [
      ...(detail ? [`${detail}이므로 분모는 $${polynomial}$이다.`] : []),
      `${rearranged} 곱이 일정한 두 항의 합에 주목한다. ${shiftStep} $s=${sum}${shift}$이고 $z>0$이다.`,
      `두 항이 같으면 $z=\\frac{${n}}{z}$에서 $z^2=${n}$이다. 이때의 양수 $r=${r}$과 비교한다. $z(${sum}-2r)=z^2-2rz+${n}$이고 이는 $(z-r)^2$이므로 음수가 아니다.`,
      `$z>0$이므로 $${sum}\\ge 2r$이다. 등호는 $z=r$일 때만 성립한다. ${sign}$s$의 가장 작은 값은 $2r${shift}${rational ? `=${best}` : ""}$이다. ${reciprocal ? "이 값이 양수이므로 역수는 이때 가장 크다." : ""}`.trim(),
      `$${ax}=${r}$에서 $x=${point}$이다. ${rational ? `$${k}^2=${n}$이므로 이 값은 유리수이다.` : `$${k}^2<${n}<${k + 1}^2$이므로 $r$은 무리수이다. 이때 $x$가 유리수이면 $${ax}=r$도 유리수가 되므로 $x$는 무리수이다.`} 실제로 이 값을 대입하면 $z=r$이고 $\\frac{${n}}{z}=r$이므로 원래 식의 값은 $${extremum}$이다.`,
      ...improve,
      `새로 택하는 $x=${newX}$도 양의 ${rational ? "무리수" : "유리수"}이다. ${a === 1 ? "" : `양의 정수 $${a}$로 나누어도 유리수인지 무리수인지는 변하지 않기 때문이다. `}상수항은 그대로이므로 $s$도 작아진다. ${reciprocal ? "두 값이 모두 양수이므로 역수는 커진다. " : ""}언제나 이와 같이 바꿀 수 있으므로 이 경우에는 ${word}이 없다.`,
      `따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `$z=${ax}$로 놓고 $${sum}$의 두 항의 곱이 $${n}$임을 이용한다.`,
        `식을 $${original}$${reciprocal ? "의 역수" : ""}로 바꾼다.`,
        `$z=\\frac{${b}}{x}$일 때도 같은 곱을 얻는다.`,
        `분수를 나누어 쓸 때 $${b}$도 $x$로 나누어야 함을 놓친다.`,
      ),
      mark(
        `제곱을 이용해 한계를 보이고 $x=${point}$에서 ${word}을 얻음을 확인한다.`,
        `$(z-r)^2\\ge 0$에서 $r^2=${n}$을 이용한다.`,
        `$s$를 정해 $x$의 이차방정식을 만들고 양의 중근이 생기는 값을 찾는다.`,
        `$x=${point}$에서 값을 구했지만 다른 수와 비교하지 않는다.`,
      ),
      mark(
        `다른 경우에 새 양수 $${newX}$도 ${rational ? "무리수" : "유리수"}인 이유를 밝힌다.`,
        rational
          ? `$z$와 $${k}$ 사이의 수를 택한다.`
          : `$z$와 $\\frac{${n}}{z}$의 평균을 구한다.`,
        rational
          ? `$${k}$에서 $z$까지 거리의 삼분의 일만큼 옮겨 무리수를 만든다.`
          : `$z$와 $\\frac{${n}}{z}$ 사이를 삼등분하는 유리수로도 합이 줄어듦을 보인다.`,
        `해당 조건에서 쓸 수 없는 $x=${point}$로 바꾼다.`,
      ),
      mark(
        `$z$를 $w$로 바꾸면 합이 꼭 작아져 ${word}이 없음을 증명한다.`,
        `처음 합과 새 합 $w+\\frac{${n}}{w}$의 크기를 비교한다.`,
        `두 합의 차에 양수 $zw$를 곱하여 부호를 직접 판정한다.`,
        `앞서 얻은 $${extremum}$에 닿지 못한다는 이유만으로 ${word}이 없다고 한다.`,
      ),
    ],
  };
}

export const domainExtremum = reals({
  id: "reasoning-m3-domain-extremum",
  title: "양의 실수를 유리수와 무리수로 나누었을 때의 끝값",
  difficulty: "심화상",
  insight:
    "제곱을 이용해 등호가 성립하는 수의 종류를 찾고, 그 수가 빠진 경우에는 허용되는 새 수로 언제나 더 나은 값을 만들 수 있음을 보여야 한다.",
  cases: givens.map(make),

  solve(content, figure) {
    const [top, bottom, goal, order] = read(
      content,
      figure,
      /^양의 실수 \$x\$에 대하여 식 \$\\frac\{([x0-9+()^-]{1,20})\}\{([x0-9+()^-]{1,20})\}\$의 값을 생각한다\. \$x\$가 유리수인 경우와 무리수인 경우로 나누어 (최댓값|최솟값)이 있는지 판단하시오\. 있으면 그 값과 그때의 \$x\$를 구하고, 없으면 어떤 \$x\$에서든 조건을 지키면서 더 (큰|작은) 값을 만드는 방법을 설명하시오\.$/,
    );
    const reverse = top === "x";
    if (
      (!reverse && bottom !== "x") ||
      reverse !== (goal === "최댓값") ||
      reverse !== (order === "큰")
    )
      throw Error("식과 구하는 끝값을 확인해야 합니다.");
    // Recover the coefficients by evaluating the printed polynomial at
    // three points, without expanding factors or consulting authored cases.
    const expression = reverse ? bottom : top;
    const poly =
      /^([2-9]|[1-9]\d)?x\^2(?:([+-])([2-9]|[1-9]\d)?x)?\+([1-9]\d?)$/.exec(
        expression,
      );
    const squared = /^\(([2-9])?x\+([1-9]\d?)\)\^2-([1-9]\d?)$/.exec(
      expression,
    );
    const factors = /^\(([2-9])?x\+([1-9]\d?)\)\(([2-9])?x\+([1-9]\d?)\)$/.exec(
      expression,
    );
    const at = (x: number) => {
      if (poly)
        return (
          Number(poly[1] || 1) * x * x +
          (poly[2] ? Number(poly[2] + (poly[3] || "1")) * x : 0) +
          Number(poly[4])
        );
      if (reverse && squared)
        return (
          (Number(squared[1] || 1) * x + Number(squared[2])) ** 2 -
          Number(squared[3])
        );
      if (reverse && factors)
        return (
          (Number(factors[1] || 1) * x + Number(factors[2])) *
          (Number(factors[3] || 1) * x + Number(factors[4]))
        );
      throw Error("주어진 다항식을 읽을 수 없습니다.");
    };
    const b = at(0),
      a = (at(1) + at(-1)) / 2 - b,
      c = (at(1) - at(-1)) / 2;
    if (b <= 0 || (reverse && c < 0 && c * c >= 4 * a * b))
      throw Error("양수에서 식의 조건이 맞지 않습니다.");
    // A value t of the direct expression means ax²+(c−t)x+b=0.
    // Its first positive root occurs at the positive double root.
    // A reduced rational root of ax²=b must have denominator dividing a.
    let den = 1;
    while (den <= a && !Number.isInteger(Math.sqrt((b * den * den) / a))) den++;
    const rational = den <= a;
    const x = rational
      ? fraction(Math.sqrt((b * den * den) / a), den)
      : a > 1
        ? `\\frac{${root(a * b)}}{${a}}`
        : root(b);
    const delta = Math.sqrt(4 * a * b);
    const t = rational
      ? String(c + delta)
      : linear([
          [2, root(a * b)],
          [c, ""],
        ]);
    const value = reverse ? (t === "1" ? "1" : `\\frac{1}{${t}}`) : t;
    return answerText(reverse, rational, x, value);
  },
});
