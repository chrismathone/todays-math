import { eulReul, eunNeun, euroRo, iGa } from "@/lib/middle/m2Josa";
import { read, root } from "../m3Depth/shared";
import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals } from "./shared";

// The two signs belong to the printed radicals, not to putative answers.
const givens = [
  [0, 2, "+", 24, 8, "+", 3, 6],
  [0, 3, "-", 60, 12, "+", -4, 15],
  [1, 2, "-", 48, 18, "-", 0, 12],
  [-5, 2, "+", 56, 18, "-", 0, 14],
  [2, 5, "+", 60, 45, "-", -5, 15],
  [-3, 7, "-", 56, 112, "+", 3, 14],
  [2, 2, "+", 54, 8, "+", 7, 6],
  [-7, 2, "-", 40, 32, "-", -5, 10],
  [1, 3, "-", 54, 27, "-", -7, 6],
  [-1, 3, "+", 96, 12, "+", 6, 6],
  [1, 6, "-", 120, 150, "+", 8, 30],
  [-1, 5, "+", 90, 45, "-", -7, 10],
] as const;

function ratio(top: number, bottom: number) {
  return (
    (top * bottom < 0 ? "-" : "") + fraction(Math.abs(top), Math.abs(bottom))
  );
}

function shifted(a: number) {
  return a === 0 ? "x" : `x${a > 0 ? "+" : ""}${a}`;
}

function multiplier(a: number) {
  return a === 0 ? "x" : `(${shifted(a)})`;
}

const signed = (n: number) => (n < 0 ? `(${n})` : String(n));

function make([
  a,
  p,
  op,
  q,
  r,
  sign,
  b,
  s,
]: (typeof givens)[number]): ReasoningCase {
  const top = `${multiplier(a)}${root(p)}${op}${root(q)}`;
  const bottom = `${root(r)}${sign}${multiplier(b)}${root(s)}`;
  const d = s / p,
    k = Math.sqrt(q / s),
    l = Math.sqrt(r / p);
  const low = Math.floor(Math.sqrt(d));
  const rad = root(d);
  const value = (op === sign ? 1 : -1) * k;
  const product = value * l,
    diff = b - a;
  const slope = `${sign === "+" ? "" : "-"}vy${op === "+" ? "-" : "+"}${k}`;
  const divisors: number[] = [];
  for (let i = 1; i <= Math.abs(product); i++)
    if (product % i === 0) divisors.push(-i, i);
  const partners = divisors.map((u) => product / u);
  const gaps = divisors.map((u, i) => partners[i] - u);
  const hits = divisors
    .filter((_, i) => gaps[i] === diff)
    .sort((m, n) => m - n);
  const rejected = divisors.find((u) => product / u - u !== diff)!;
  const answer = hits.map((u) => `$(${u - a},${ratio(u, l)})$`).join(", ");
  const checks = hits.map((u) => {
    const x = u - a,
      v = product / u,
      y = ratio(u, l);
    return `$(u,v)=(${u},${v})$이면 $x=${a === 0 ? "" : `${u}-${signed(a)}=`}${x}$, $y=${ratio(u, l)}$이다. $${l}\\times ${u < 0 ? `(${y})` : y}=${u}$이고 $${v}\\times ${u < 0 ? `(${y})` : y}=${value}$이므로 두 조건이 모두 맞는다.`;
  });
  return {
    parameters: { a, p, op, q, r, sign, b, s },
    branch:
      hits.length === 1
        ? "두 인수의 절댓값이 같음"
        : value < 0
          ? "부호가 다른 두 인수"
          : "부호가 같은 두 인수",
    content: `정수 $x$에 대하여 $y=\\frac{${top}}{${bottom}}$이다. $y$가 유리수가 되는 순서쌍 $(x,y)$를 모두 구하고 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `분자와 분모에 섞인 근호를 줄이기 위해 두 식을 모두 $${root(p)}$${euroRo(p)} 나눈다. $u=${shifted(a)}$, $v=${shifted(b)}$로 놓으면 $u,v$는 정수이고 $v-u=${a === 0 ? "" : `${b}-${signed(a)}=`}${diff}$이다.`,
      `$${root(s)}\\div ${root(p)}=\\sqrt{${s}\\div ${p}}=${rad}$이다. 또 $${root(q)}\\div ${root(p)}=${root(q / p)}=${root(`${k}^2\\times ${d}`)}=${k}${rad}$이고 $${root(r)}\\div ${root(p)}=${root(r / p)}=${l}$이다.`,
      `$${low}^2<${d}<${low + 1}^2$이므로 $${rad}$${eunNeun(d)} 정수가 아니다. 분모가 $1$보다 큰 기약분수는 제곱해도 분자와 분모에 공통인 소인수가 없어 정수가 되지 않는다. 그러므로 $${rad}$${eunNeun(d)} 무리수이다.`,
      `새 분모는 $${l}${sign}v${rad}$이다. $v=0$이면 $${l}$이고 $v\\ne 0$일 때 분모가 $0$이면 $${rad}=${sign === "+" ? "-" : ""}\\frac{${l}}{v}$인 유리수가 되어 모순이다. 따라서 분모를 곱하면 $${l}y${sign}vy${rad}=u${op}${k}${rad}$이다.`,
      `같은 근호가 있는 항을 모으면 $u-${l}y=(${slope})${rad}$이다. $y$가 유리수이면 왼쪽과 괄호 안이 모두 유리수이다. 괄호 안이 $0$이 아니면 양변을 그 수로 나누어 $${rad}$까지 유리수가 되므로 불가능하다.`,
      `따라서 $${slope}=0$, $u-${l}y=0$이다. 즉 $vy=${value}$, $u=${l}y$이므로 $uv=${l}\\times ${signed(value)}=${product}$이다.`,
      `$u$는 $${product}$의 양수 또는 음수인 약수이다. 가능한 $u$는 $${divisors.join(",")}$이다. 이 순서로 $${product}$를 각각 나누면 $v$의 값은 $${partners.join(",")}$이다.`,
      `각 짝의 $v-u$는 차례로 $${gaps.join(",")}$이다. 이 차가 $${diff}$인 짝만 남기면 $u=${hits.join(",")}$이다. ${a === 0 ? "$x=u$이고" : `$x$는 $u$에서 $${a}$을 뺀 값이고`} $y$는 $u$를 $${l}$로 나눈 값이다.`,
      ...checks,
      `이때 $${l}y=u$, $vy=${value}$이므로 새 분모에 $y$를 곱하면 새 분자가 된다. 두 식에 다시 $${root(p)}$${eulReul(p)} 곱해도 이 관계가 유지된다. 따라서 구하는 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$${root(p)}$${euroRo(p)} 나누어 근호를 $${rad}$ 하나로 정리하고 분모가 $0$이 아님을 보였다.`,
        partial: `$${root(q)}\\div ${root(p)}=${k}${rad}$임을 구했다.`,
        alternative: `분자와 분모에서 공통인 $${root(p)}$${eulReul(p)} 묶어 약분하고 분모의 두 항의 제곱을 비교했다.`,
        error: `$${root(q)}$만 나누고 분모의 $${root(s)}$${eulReul(s)} 그대로 두었다.`,
      },
      {
        full: `$${rad}$${iGa(d)} 무리수임을 써서 $u=${l}y$, $vy=${value}$임을 증명했다.`,
        partial: `$u-${l}y=(${slope})${rad}$${eulReul(d)} 얻었다.`,
        alternative: `분모에서 근호 항의 부호를 바꾼 식을 곱한 뒤 무리수 항이 사라지려면 $uv=${product}$임을 보였다.`,
        error: `$x=${hits[0] - a}$에서 원래 분모가 무리수라는 이유로 $y$도 무리수라고 단정했다.`,
      },
      {
        full: `정수의 곱 $${product}$와 차 $${diff}$로 짝을 빠짐없이 찾고 원래 몫을 확인했다.`,
        partial: `$u=${hits[0]}$일 때 $x=${hits[0] - a}$임을 구했다.`,
        alternative: `$(u+v)^2=(v-u)^2+4uv=${diff ** 2 + 4 * product}$에서 합을 구하고 차와 함께 풀었다.`,
        error: `곱만 보고 차가 $${product / rejected - rejected}$인 짝 $(${rejected},${product / rejected})$도 남겼다.`,
      },
    ],
  };
}

export const rationalQuotient = radicals({
  id: "reasoning-m3-rational-quotient",
  difficulty: "심화중",
  title: "근호가 섞인 분수의 값이 유리수가 되는 정수",
  insight:
    "분자와 분모를 같은 근호로 나눈 뒤 남은 무리수가 유리수가 될 수 없음을 이용하면 두 정수의 곱과 차를 함께 알 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, P, op, Q, R, sign, b, S] = read(
      content,
      figure,
      /^정수 \$x\$에 대하여 \$y=\\frac\{(?:x|\(x([+-][1-9]\d?)\))\\sqrt\{([1-9]\d{0,2})\}([+-])\\sqrt\{([1-9]\d{0,2})\}\}\{\\sqrt\{([1-9]\d{0,2})\}([+-])(?:x|\(x([+-][1-9]\d?)\))\\sqrt\{([1-9]\d{0,2})\}\}\$이다\. \$y\$가 유리수가 되는 순서쌍 \$\(x,y\)\$를 모두 구하고 다른 경우가 없는 이유를 설명하시오\.$/,
    );
    const p = +P,
      q = +Q,
      r = +R,
      s = +S;
    const first = Number(a || 0),
      second = Number(b || 0);
    const pr = Math.sqrt(p * r),
      qs = Math.sqrt(q * s);
    if (
      !Number.isInteger(pr) ||
      !Number.isInteger(qs) ||
      Number.isInteger(Math.sqrt(p * s)) ||
      Number.isInteger(Math.sqrt(r * s))
    )
      throw Error("근호의 짝을 확인해야 합니다.");
    // Rationalize the raw fraction. The cross terms have irrational
    // magnitude √(ps) times a rational since √(qr)/√(ps)=√(pr)√(qs)/(ps).
    // Their magnitudes can agree only if |(x+a)(x+b)|=√(qr/ps).
    // Beyond this bound both factors exceed √max(q,r).
    const cap =
      Math.max(Math.abs(first), Math.abs(second)) +
      Math.ceil(Math.sqrt(Math.max(q, r)));
    const rows: string[] = [];
    for (let x = -cap; x <= cap; x++) {
      const A = x + first,
        B = (x + second) * (sign === "+" ? 1 : -1);
      const C = op === "+" ? 1 : -1;
      if (Math.sign(A * B) !== C || (A * B) ** 2 * p * s !== q * r) continue;
      rows.push(`$(${x},${ratio(A * pr - C * B * qs, r - B * B * s)})$`);
    }
    if (!rows.length) throw Error("유리수가 되는 정수가 없습니다.");
    return rows.join(", ");
  },
});
