import { eulReul, eunNeun, iGa } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals } from "./shared";

// Print c√d and f√g, the maximum run, and the full sum R + k√s.
const givens = [
  [2, 2, 2, 3, 3, 284, 24, 6],
  [1, 6, -2, 3, 2, 210, -1, 7200],
  [3, 2, 1, 6, 4, 240, 36, 3],
  [2, 2, -2, 5, 2, 304, -32, 10],
  [2, 2, 1, 6, 3, 208, 1, 3072],
  [1, 2, 2, 3, 3, 140, 24, 6],
  [2, 2, -1, 10, 3, 272, -1, 5120],
  [1, 8, -2, 10, 2, 384, -64, 5],
  [1, 3, -1, 5, 2, 144, -1, 3840],
  [1, 5, 1, 6, 4, 184, 1, 1920],
  [1, 3, -1, 7, 2, 156, -12, 21],
  [1, 2, 1, 14, 3, 152, 24, 7],
] as const;

function make([
  c,
  d,
  f,
  g,
  h,
  total,
  k,
  s,
]: (typeof givens)[number]): ReasoningCase {
  const a = times(c, root(d)),
    b = times(f, root(g));
  const sign = k < 0 ? "-" : "+";
  const printed = `${total}${sign}${times(Math.abs(k), root(s))}`;
  const A = c * c * d,
    B = f * f * g;
  let factor = Math.floor(Math.sqrt(d * g));
  while ((d * g) % (factor * factor)) factor--;
  const base = (d * g) / (factor * factor),
    rad = root(base);
  const cross = 2 * c * Math.abs(f) * factor;
  const target = Math.abs(k) * Math.sqrt(s / base);
  const t = target / cross,
    blocks = t + 1;
  const rest = (total - t * (A + B)) / 4;
  const xs = Array.from({ length: Math.floor(rest / A) + 1 }, (_, i) => i);
  const remainders = xs.map((x) => rest - A * x);
  const pairs = xs
    .filter((x) => remainders[x] % B === 0)
    .map((x) => [x, remainders[x] / B]);
  const larger = Math.ceil(blocks / 2),
    smaller = blocks - larger;
  const layouts =
    larger === smaller
      ? [[larger, smaller]]
      : [
          [larger, smaller],
          [smaller, larger],
        ];
  const answers: number[][] = [];
  const verified = new Set<number>();
  let example = "";
  const choices = layouts.map(([p, q]) => {
    const cap = (h - 1) * p,
      other = (h - 1) * q;
    const bad: string[] = [];
    const ok: number[][] = [];
    for (const [x, y] of pairs) {
      if (x > cap || y > other) {
        const why = x > cap ? `x=${x}>${cap}` : `y=${y}>${other}`;
        bad.push(`$(${x},${y})$에서 $${why}$이므로 제외한다.`);
        example = `$(p,q)=(${p},${q})$에서 $${why}$인데도 횟수 $(${p + x},${q + y})$${eulReul(q + y)} 남겼다.`;
      } else {
        ok.push([x, y]);
        answers.push([p + x, q + y]);
        verified.add(x);
      }
    }
    const add = ok.map(
      ([x, y]) => `$(${p}+${x},${q}+${y})=(${p + x},${q + y})$`,
    );
    return `$(p,q)=(${p},${q})$이면 $x\\le ${cap}$, $y\\le ${other}$이다. ${bad.join(" ")}${bad.length ? " " : ""}${tuples(ok)}에서 횟수는 ${ok.length > 1 ? "차례로 " : ""}${add.join(", ")}이다.`;
  });
  const answer = tuples(answers.sort(([x, y], [u, v]) => x - u || y - v));
  const checks = pairs
    .filter(([x]) => verified.has(x))
    .map(
      ([x, y]) =>
        `$(${x},${y})$에서 $${4 * A * x}+${4 * B * y}+${(A + B) * t}=${total}$이다.`,
    );
  const simplify =
    factor === 1
      ? ""
      : `=${times(c * f, root(`${factor}^2\\times ${base}`))}=${times(c * f * factor, rad)}`;
  const givenRad =
    s === base
      ? `주어진 합은 $${printed}$이다.`
      : `$${root(s)}=${root(`${target}^2\\times ${base}`)}=${target}${rad}$이다.`;
  const floor = Math.floor(Math.sqrt(base));
  return {
    parameters: { c, d, f, g, h, total, k, s },
    branch:
      t % 2
        ? "두 수의 묶음 수가 같음"
        : answers.length === 3
          ? "첫 수에 따라 가능한 짝의 수가 다름"
          : "각 첫 수에서 한 짝만 가능",
    content: `두 수 $a=${a}$, $b=${b}$만 한 줄로 나열하되 같은 수는 연속해서 $${h}$번까지 쓴다. 이웃한 두 수의 합을 제곱하여 모든 이웃한 쌍에 대해 더한 값은 $${printed}$이다. $a$와 $b$를 쓴 횟수를 순서쌍으로 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 수가 다를 때만 근호가 남으므로 이웃한 쌍을 나눈다. $a$끼리, $b$끼리, 서로 다른 쌍의 수를 차례로 $x,y,t$라 한다. $a^2=${c}^2\\times ${d}=${A}$, $b^2=${Math.abs(f)}^2\\times ${g}=${B}$이므로 같은 수끼리의 합의 제곱은 $4a^2=${4 * A}$, $4b^2=${4 * B}$이다.`,
      `서로 다른 두 수의 곱은 $ab=${times(c * f, root(`${d}\\times ${g}`))}${simplify}$이다. 분배법칙으로 $(a+b)^2=a^2+ab+ba+b^2$이므로 $(a+b)^2=${A + B}${sign}${cross}${rad}$이다.`,
      `따라서 전체 합은 $${4 * A}x+${4 * B}y+${A + B}t${sign}${cross}t${rad}$이다. ${givenRad} 두 식에서 정수인 항을 한쪽에 모으면 $(${cross}t-${target})${rad}$${eunNeun(base)} 정수이다.`,
      `$${floor}^2<${base}<${floor + 1}^2$이고 분모가 $1$보다 큰 기약분수는 제곱해도 약분되지 않으므로 $${rad}$${eunNeun(base)} 무리수이다. 괄호 안의 정수가 $0$이 아니면 그 정수로 나누어 $${rad}$${iGa(base)} 유리수가 되므로 $${cross}t=${target}$, 곧 $t=${target}\\div ${cross}=${t}$이다.`,
      `나머지 항에서 $${4 * A}x+${4 * B}y=${total}-${A + B}\\times ${t}=${4 * rest}$이다. $4$로 나누면 $${A}x+${B}y=${rest}$이다. 두 개수는 음수가 아니므로 $x$는 $0$부터 $${xs.length - 1}$까지이다.`,
      `차례로 $${B}y=${rest}-${A}x$의 값은 $${remainders.join(",")}$이다. $0$을 포함한 $${B}$의 배수만 골라 $${B}$로 나누면 $(x,y)$의 후보는 ${tuples(pairs)}이다.`,
      `같은 수가 이어진 부분과 홀로 나온 수를 각각 한 묶음으로 센다. 수가 $${t}$번 바뀌므로 묶음은 $${t}+1=${blocks}$개이다. $a,b$의 묶음 수를 $p,q$라 하면 번갈아 나오므로 ${t % 2 ? `$p=q=${larger}$이다.` : `첫 수의 묶음은 $${larger}$개, 다른 수의 묶음은 $${smaller}$개이다.`}`,
      `묶음마다 첫 수를 뺀 나머지는 바로 앞과 같은 쌍을 하나씩 만든다. 따라서 횟수는 $(p+x,q+y)$이고 한 묶음에 더 넣을 수 있는 수는 $${h}-1=${h - 1}$개까지이다.`,
      ...choices,
      `거꾸로 두 수의 묶음을 번갈아 놓고 하나씩 쓴다. $a$의 묶음에 $x$개, $b$의 묶음에 $y$개를 앞에서부터 한 묶음에 $${h - 1}$개까지 더 넣으면 위의 한도 안에서 모두 만들 수 있다.`,
      `정수인 항의 합은 ${checks.join(" ")} 근호 항도 $${sign === "-" ? "-" : ""}${cross}\\times ${t}${rad}=${sign === "-" ? "-" : ""}${target}${rad}$이므로 전체 합이 주어진 값과 같다. 따라서 구하는 횟수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `세 종류의 합을 전개하고 $${rad}$${iGa(base)} 무리수임을 이용해 $t=${t}$임을 보였다.`,
        partial: `서로 다른 수가 이웃하면 $(a+b)^2=${A + B}${sign}${cross}${rad}$임을 구했다.`,
        alternative: `각 수의 제곱을 양 끝은 한 번, 나머지는 두 번씩 더하고 $2ab=${sign === "-" ? "-" : ""}${cross}${rad}$의 횟수를 구했다.`,
        error: `$ab=${times(c * f * factor, rad)}$${eulReul(base)} 한 번만 더하여 수가 바뀐 횟수를 잘못 셌다.`,
      },
      {
        full: `$${A}x+${B}y=${rest}$에서 $0$을 허용해 $${pairs.length}$가지 후보를 모두 찾았다.`,
        partial: `전체 합의 정수인 항에서 $${A + B}\\times ${t}$를 뺐다.`,
        alternative: `$y$를 $0$부터 $${Math.floor(rest / B)}$까지 바꾸어 $${rest}-${B}y$가 $${A}$의 배수인지 조사했다.`,
        error: `$${t}$쌍에서는 근호만 남는다고 보고 $${4 * A}x+${4 * B}y=${total}$로 놓았다.`,
      },
      {
        full: `$${blocks}$묶음으로 나누고 한 묶음에 $${h}$개까지 넣어 $${answers.length}$가지의 가능성을 보였다.`,
        partial: `$${t}$번 바뀌면 두 수의 묶음 수가 $${larger}$개와 $${smaller}$개임을 보였다.`,
        alternative: `첫 수별로 $${blocks}$묶음의 길이를 $1$부터 $${h}$까지 바꾸어 $${printed}$${iGa(s)} 되는 모든 경우를 찾았다.`,
        error: example,
      },
    ],
  };
}

export const neighbourSquares = radicals({
  id: "reasoning-m3-neighbour-squares",
  title: "이웃한 두 수의 합의 제곱으로 나열한 횟수 복원하기",
  difficulty: "심화상",
  insight:
    "근호가 남는 쌍의 수로 같은 수가 이어지는 묶음을 복원해야 한다. 두 수가 바뀌는 횟수와 연속해서 쓸 수 있는 한도를 함께 만족해야 실제 나열이 가능하다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [coef, u, sign, next, v, limit, value, op, mult, rad] = read(
      content,
      figure,
      /^두 수 \$a=([2-9]?)\\sqrt\{([1-9]\d?)\}\$, \$b=(-?)([2-9]?)\\sqrt\{([1-9]\d?)\}\$만 한 줄로 나열하되 같은 수는 연속해서 \$([2-5])\$번까지 쓴다\. 이웃한 두 수의 합을 제곱하여 모든 이웃한 쌍에 대해 더한 값은 \$([1-9]\d{0,2})([+-])([2-9]|[1-9]\d)?\\sqrt\{([1-9]\d{0,3})\}\$이다\. \$a\$와 \$b\$를 쓴 횟수를 순서쌍으로 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const a = Number(coef || 1) ** 2 * Number(u),
      b = Number(next || 1) ** 2 * Number(v);
    const total = Number(value),
      target = Number(mult || 1) ** 2 * Number(rad);
    if (
      (sign === "-") !== (op === "-") ||
      Number.isInteger(Math.sqrt(a * b)) ||
      Number.isInteger(Math.sqrt(target))
    )
      throw Error("남는 근호와 부호를 확인해야 합니다.");
    // Append one letter at a time. For each prefix keep the actual
    // integer sum and the number of ±2√(ab) contributions, without
    // extracting a common radical, factoring totals or counting blocks.
    type Prefix = {
      i: number;
      j: number;
      last: number;
      run: number;
      sum: number;
      mixed: number;
    };
    let nextLayer: Prefix[] = [0, 1].map((last) => ({
      i: 1 - last,
      j: last,
      last,
      run: 1,
      sum: 0,
      mixed: 0,
    }));
    const found = new Map<string, number[]>();
    while (nextLayer.length) {
      const unique = new Map<string, Prefix>();
      for (const prev of nextLayer)
        for (const last of [0, 1]) {
          const same = prev.last === last;
          if (same && prev.run === +limit) continue;
          const sum = prev.sum + (same ? 4 * (last ? b : a) : a + b);
          const mixed = prev.mixed + Number(!same);
          const squared = 4 * a * b * mixed * mixed;
          if (sum > total || squared > target) continue;
          const i = prev.i + 1 - last,
            j = prev.j + last;
          if (sum === total) {
            if (squared === target) found.set(`${i},${j}`, [i, j]);
            continue;
          }
          const run = same ? prev.run + 1 : 1;
          unique.set(`${i},${last},${run},${sum},${mixed}`, {
            i,
            j,
            last,
            run,
            sum,
            mixed,
          });
        }
      nextLayer = [...unique.values()];
    }
    if (!found.size) throw Error("주어진 합을 만드는 나열이 없습니다.");
    return tuples([...found.values()].sort(([x, y], [u, v]) => x - u || y - v));
  },
});
