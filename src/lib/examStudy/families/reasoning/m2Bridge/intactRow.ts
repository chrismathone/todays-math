import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
  signed,
  systemSection,
} from "./common";

const reports = [
  [6, 4, 32, 20, "합", 6, "x", 2, 6],
  [5, -2, 32, 32, "합", 12, "x", 6, 5],
  [2, 4, 40, 38, "합", 13, "y", 8, 3],
  [4, -3, 18, 52, "합", 8, "y", 2, 5],
  [4, 2, 26, 28, "차", 2, "x", 2, 4],
  [6, -4, 36, 38, "차", 5, "x", 7, 5],
  [6, 3, 54, 30, "차", 3, "y", 3, 6],
  [5, -2, 20, 32, "차", 1, "y", 8, 4],
  [5, 3, 39, 66, "배", 2, "x", 3, 7],
  [4, -6, 20, 68, "배", 4, "x", 7, 6],
  [4, 6, 52, 74, "배", 5, "y", 3, 8],
  [4, -2, 44, 34, "배", 6, "y", 7, 4],
] as const;
const ask =
  "원래 해와 두 상수 $a$, $b$, 다현이가 잘못 읽은 계수의 값을 구하고, 이 값들이 하나씩 정해지는 이유를 설명하시오";

function make([
  p,
  q,
  m,
  n,
  type,
  d,
  wrong,
  u,
  v,
]: (typeof reports)[number]): ReasoningCase {
  const condition =
    type === "합" ? `x+y=${d}` : type === "차" ? `x-y=${d}` : `x=${d}y`;
  const sub = type === "합" ? `${d}-y` : type === "차" ? `${d}+y` : `${d}y`;
  const h = type === "합" ? -1 : type === "차" ? 1 : d,
    c = type === "배" ? 0 : d;
  const y = (m - p * c) / (p * h + q),
    x = c + h * y;
  const wrongX = wrong === "x";
  const k = wrongX ? (m - q * v) / u : (m - p * u) / v;
  const r = wrongX ? k : p,
    s = wrongX ? q : k;
  const div = x * v - u * y,
    top = n * v - n * y;
  const a = top / div,
    b = (n - a * x) / y;
  if (
    !Number.isInteger(a) ||
    !Number.isInteger(b) ||
    a * q === p * b ||
    a * s === r * b
  )
    throw Error("두 해가 각각 한 쌍이어야 합니다.");
  const wrongWork = wrongX
    ? `$${u}k${signed(q * v)}=${m}$이므로 $k=(${m}${signed(-q * v)})\\div${u}=${k}$`
    : `$${p * u}+${v}k=${m}$이므로 $k=(${m}-${p * u})\\div${v}=${k}$`;
  const answer = `$(x,y)=(${x},${y})$, $a=${a}$, $b=${b}$, 잘못 읽은 계수 $${k}$`;
  return {
    parameters: { p, q, m, n, type, d, wrong, u, v },
    branch:
      type === "합"
        ? "합에서 한 수를 빼기"
        : type === "차"
          ? "차에 한 수를 더하기"
          : "한 수를 다른 수의 배수로 바꾸기",
    content: `연립방정식 $${p}x${signed(q)}y=${m}$, $ax+by=${n}$의 원래 해에 대하여 $${condition}$이다. 다현이는 첫 식에서 $${wrong}$의 계수 하나만 다른 수로 잘못 읽고 나머지는 바르게 읽었다. 읽은 대로 정확히 풀어 얻은 해는 $(${u},${v})$이다. ${ask}.`,
    answer,
    steps: [
      `다현이가 잘못 읽은 것은 첫 식뿐이므로 원래 해와 다현이의 해가 모두 둘째 식에 맞는다. 둘째 식의 두 상수를 정하려면 두 해가 모두 필요하다. 먼저 $a$, $b$가 없는 원래 첫 식과 원래 해의 조건을 이용한다.`,
      `${type === "배" ? `조건 $x=${sub}$를 그대로` : `$${condition}$에서 $x=${sub}$로 정리한 뒤`} 첫 식에 대입하면 $${p}(${sub})${signed(q)}y=${m}$이다. 정리하면 $(${p * h}${signed(q)})y=${m}${signed(-p * c)}$이므로 $${coefficient(p * h + q)}y=${m - p * c}$이다.`,
      `$y=${m - p * c}\\div${factor(p * h + q)}=${y}$이고 $x=${type === "배" ? `${d}\\times${y}` : `${d}${signed(h * y)}`}=${x}$이다. 실제로 $${p}\\times${x}${signed(q)}\\times${y}=${m}$이고 $${type === "배" ? `${x}=${d}\\times${y}` : `${x}${type === "합" ? "+" : "-"}${y}=${d}`}$이다.`,
      `둘째 식에 두 해를 각각 넣으면 $${x}a+${y}b=${n}$, $${u}a+${v}b=${n}$이다. $b$를 없애기 위해 앞 식을 $${v}$배 하고 뒤 식을 $${y}$배 하면 $${x * v}a+${y * v}b=${n * v}$, $${u * y}a+${v * y}b=${n * y}$이다.`,
      `앞 식에서 뒤 식을 빼면 $(${x * v}-${u * y})a=${n * v}-${n * y}$이므로 $${coefficient(div)}a=${top}$이다. 따라서 $a=${top}\\div${factor(div)}=${a}$이고, $${x}a+${y}b=${n}$에서 $b=(${n}-${x}\\times${a})\\div${y}=${b}$이다.`,
      `잘못 읽은 $${wrong}$의 계수를 부호까지 포함하여 $k$로 놓는다. 다현이가 읽은 첫 식에 $x=${u}$, $y=${v}$를 넣으면 ${wrongWork}이다. 이 값은 원래 계수 $${wrongX ? p : q}$와 다르다.`,
      `원래 해와 다현이의 해를 둘째 식에 넣어 확인하면 $${a}\\times${x}+${b}\\times${y}=${n}$, $${a}\\times${u}+${b}\\times${v}=${n}$이다. 다현이가 읽은 첫 식도 $${r}\\times${u}${signed(s)}\\times${v}=${m}$으로 맞는다.`,
      `원래 연립방정식과 다현이가 읽은 연립방정식에서 각각 $x$를 없앤다. 첫 식은 $${a}$배 하고 둘째 식은 첫 식의 $x$의 계수만큼 곱한 뒤 앞 식에서 뒤 식을 뺀다. 남는 $y$의 계수는 원래 식에서 $${a}\\times${factor(q)}-${p}\\times${b}=${a * q - p * b}$, 잘못 읽은 식에서 $${a}\\times${factor(s)}-${r}\\times${b}=${a * s - r * b}$이다. 둘 다 $0$이 아니므로 각각 해가 한 쌍이다.`,
      `각 계산에서 나눈 수가 모두 $0$이 아니므로 다른 값은 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `원래 해의 조건 $${condition}$과 원래 첫 식을 연립하여 $x=${x}$, $y=${y}$를 구했다.`,
        `미지의 계수가 없는 첫 식에 $x=${sub}$를 대입했다.`,
        `원래 첫 식을 $x=\\frac{${m}${signed(-q)}y}{${p}}$로 정리해 $${condition}$에 대입했다.`,
        `잘못 읽어 얻은 해 $(${u},${v})$에도 $${condition}$이 성립한다고 가정했다.`,
      ),
      mark(
        `둘째 식은 바르게 읽었으므로 두 해를 모두 대입할 수 있음을 밝히고 $a=${a}$, $b=${b}$를 복원했다.`,
        `바르게 읽은 둘째 식에서 $${u}a+${v}b=${n}$을 얻었다.`,
        `두 식을 빼서 $(${x}-${u})a+(${y}-${v})b=0$을 얻고 한 상수를 다른 상수로 나타낸 뒤 둘째 식으로 값을 정했다.`,
        `다현이의 풀이 전체를 버려 $${x}a+${y}b=${n}$ 한 식으로 두 상수를 정했다.`,
      ),
      mark(
        `잘못 읽은 계수 $${k}$를 부호까지 구하고 두 연립방정식에 각각 한 쌍의 해만 있음을 확인했다.`,
        `다현이가 읽은 첫 식에 $x=${u}$, $y=${v}$를 대입하여 $k$에 대한 식을 세웠다.`,
        `$x=${u}$, $y=${v}$를 원래 첫 식에 넣었을 때 우변에서 좌변을 뺀 값 $${m - p * u - q * v}$을 $${wrongX ? u : v}$로 나누고 원래 계수 $${wrongX ? p : q}$에 더했다.`,
        `계수의 변화량 $${k - (wrongX ? p : q)}$을 잘못 읽은 계수 자체로 착각했다.`,
      ),
    ],
  };
}

export const intactRow = medium({
  id: "reasoning-m2-bridge-intact-row",
  title: "잘못 읽은 해와 원래 해가 함께 만족하는 식",
  section: systemSection,
  insight:
    "원래 해에만 적용할 수 있는 조건과 두 해가 같이 만족하는 식을 구분한다. 두 해를 정확히 읽은 둘째 식에 넣어야 두 상수를 각각 정할 수 있다.",
  cases: reports.map(make),
  solve(content, figure) {
    const [[fixed, yTerm, first, second, relation], [letter], [left, right]] =
      read(
        content,
        figure,
        /연립방정식 \$([2-9])x([+-][2-9])y=([1-9]\d?)\$, \$ax\+by=([1-9]\d?)\$의 원래 해에 대하여 \$(x[+-]y=[1-9]\d?|x=[2-9]y)\$이다/,
        /다현이는 첫 식에서 \$([xy])\$의 계수 하나만 다른 수로 잘못 읽고 나머지는 바르게 읽었다/,
        /읽은 대로 정확히 풀어 얻은 해는 \$\(([1-9]\d?),([1-9]\d?)\)\$이다/,
        ask,
      );
    const [p, q, m, n, u, v] = [fixed, yTerm, first, second, left, right].map(
      Number,
    );
    const error = m - p * u - q * v;
    if (!error) throw Error("계수를 다르게 읽은 해가 아닙니다.");
    const d = Number(relation.match(/\d+/)![0]);
    // Use the observed solution to remove b instead of obtaining the two
    // solutions first. The untouched equation is a(vx-uy)=n(v-y).
    // Here (X,Y)/D lies on px+qy=m and satisfies the given relation.
    const h = relation.includes("+") ? 1 : relation.includes("-") ? -1 : -d;
    const t = relation.endsWith("y") ? 0 : d;
    const D = p * h - q,
      X = m * h - q * t,
      Y = p * t - m;
    const den = v * X - u * Y;
    if (!D || !den)
      throw Error("해 또는 두 상수를 한 가지로 정할 수 없습니다.");
    const A = n * (v * D - Y),
      B = n * (X - u * D);
    const changesX = letter === "x";
    const axis = changesX ? u : v;
    const r = p * axis + (changesX ? error : 0),
      s = q * axis + (changesX ? 0 : error);
    if (p * B === q * A || r * B === s * A)
      throw Error("해가 한 쌍이 아닙니다.");
    return `$(x,y)=(${ratio(X, D)},${ratio(Y, D)})$, $a=${ratio(A, den)}$, $b=${ratio(B, den)}$, 잘못 읽은 계수 $${ratio(changesX ? r : s, axis)}$`;
  },
});
