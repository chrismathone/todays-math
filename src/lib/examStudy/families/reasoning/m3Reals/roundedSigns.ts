import type { ReasoningCase } from "../types";
import { coefficient, linear, mark, read, reals, root, signed } from "./shared";

// Two table headings and the coefficients of z. If rounding alone fixes
// its sign, a further printed expression tests what the table cannot settle.
const givens = [
  [2, 21, 1, 1, -6],
  [5, 11, 3, 1, -10],
  [6, 7, 1, 3, -10],
  [2, 29, 1, -1, 4],
  [5, 12, 2, -1, -1],
  [2, 6, 1, -3, 6, -3, 4],
  [2, 11, -1, 1, -2, -2, 3],
  [3, 24, -4, 1, 2],
  [3, 19, -1, 2, -7],
  [2, 14, -1, -1, 5],
  [2, 10, -2, -1, 6],
  [5, 6, -1, -4, 12],
] as const;

const signTest = (s: number, expr: string) =>
  `$${expr}${s > 0 ? ">" : s < 0 ? "<" : "="}0$`;
const twentieths = (n: number) => String(n / 20);
const bound = (closed: boolean) => (closed ? "\\le " : "<");

function make([p, q, a, b, c, h = 0, d = 0]: readonly [
  number,
  number,
  number,
  number,
  number,
  number?,
  number?,
]): ReasoningCase {
  const parameters: Record<string, number> = { p, q, a, b, c };
  if (h) {
    parameters.h = h;
    parameters.d = d;
  }
  const x = Math.round(10 * Math.sqrt(p)),
    y = Math.round(10 * Math.sqrt(q));
  const printedX = (x / 10).toFixed(1),
    printedY = (y / 10).toFixed(1);
  const table = `\\begin{array}{c|cc}n&${p}&${q}\\\\ \\hline \\sqrt{n}&${printedX}&${printedY}\\end{array}`;
  const expr = linear([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ]);
  // Use twentieths through the entire error calculation, including open ends.
  const radius = Math.abs(a) + Math.abs(b);
  const center = 2 * (a * x + b * y + 10 * c);
  const lo = twentieths(center - radius),
    hi = twentieths(center + radius);
  const left = a > 0 && b > 0,
    right = a < 0 && b < 0;
  const interval = `$${lo}${bound(left)}z${bound(right)}${hi}$`;
  const expand = (a: number, x: number) =>
    `${coefficient(a)}${a === 1 || a === -1 ? "" : "\\times "}${twentieths(x)}`;
  const start = (a: number, x: number) => 2 * x - Math.sign(a);
  const xe = start(a, x),
    ye = start(b, y);
  const lowValue = `${expand(a, xe)}${b > 0 ? "+" : ""}${expand(b, ye)}${signed(c)}`;
  const tx = a > 0 ? "+" : "-",
    ty = b > 0 ? "+" : "-";
  const domain = `$0${bound(left)}t${bound(right)}0.1$`;
  // For the actual roots compare a positive sum or difference with k.
  const target = linear([
    [1, "z"],
    [h, "x"],
    [d, ""],
  ]);
  const aa = a + h,
    cc = c + d;
  const k = Math.abs(cc),
    direction = -Math.sign(cc);
  const u = direction * aa,
    v = direction * b;
  const s = linear([
    [u, root(p)],
    [v, root(q)],
  ]);
  const sqX = aa * aa * p,
    sqY = b * b * q;
  const same = aa * b > 0;
  const size = Math.abs(k * k - sqX - sqY);
  const radical = `${2 * Math.abs(aa * b)}${root(p * q)}`;
  const square = 4 * aa * aa * b * b * p * q;
  const cmp = Math.sign(square - size * size);
  const vs = (s: number) => (s > 0 ? ">" : "<");
  const compare = same ? cmp : -cmp;
  const exact = direction * compare;
  const sign = signTest(exact, target);
  const answer = `${interval}, 실제로는 ${sign}`;
  function limits() {
    const fx = linear([
      [aa, "x"],
      [b, "y"],
      [cc, ""],
    ]);
    const witness = (up: boolean) => {
      const i = x * 10 + (up === aa > 0 ? 4 : -5),
        j = y * 10 + (up === b > 0 ? 4 : -5);
      return `$(x,y)=(${i / 100},${j / 100})$이면 $${target}=${(aa * i + b * j + 100 * cc) / 100}$이다.`;
    };
    return `끝의 $0$이 빠지므로 ${signTest(+lo < 0 ? -1 : 1, "z")}은 확실하다. 그러나 $${target}=${fx}$의 부호는 두 어림값만으로 정할 수 없다. 반올림 결과가 같아도 ${witness(true)} ${witness(false)}`;
  }
  const rangeNote = h
    ? limits()
    : +lo < 0 && +hi > 0
      ? "이 범위에는 양수와 음수가 모두 있으므로 반올림 결과만으로는 실제 부호가 정해지지 않는다."
      : "이 범위는 한쪽 끝에 $0$을 포함하므로 반올림 결과만으로는 실제 값이 $0$인지 가릴 수 없다.";
  return {
    parameters,
    branch: left
      ? "작은 끝만 포함"
      : right
        ? "큰 끝만 포함"
        : "양 끝 모두 제외",
    content: `제곱근표의 일부이다. 양의 제곱근을 소수 둘째 자리에서 반올림했다. $${table}$ 같은 방법으로 반올림하면 차례로 표의 두 값이 되는 양수 $x$, $y$를 각각 임의로 고른다. $z=${expr}$의 범위를 구하고, $x=${root(p)}$, $y=${root(q)}$일 때는 $${target}$의 부호를 제곱을 이용하여 설명하시오.`,
    answer,
    steps: [
      `반올림할 때 경계가 되는 차는 $0.1\\div 2=0.05$이다. 두 수 모두 작은 쪽 경계에서는 올려서 표의 값이 되고 큰 쪽 경계에서는 그다음 값이 된다.`,
      `따라서 $${twentieths(2 * x - 1)}\\le x<${twentieths(2 * x + 1)}$, $${twentieths(2 * y - 1)}\\le y<${twentieths(2 * y + 1)}$이다. 표에 적힌 수를 그대로 대입하면 $z=${expand(a, 2 * x)}${b > 0 ? "+" : ""}${expand(b, 2 * y)}${signed(c)}=${twentieths(center)}$이다.`,
      `각 항을 작게 하려면 양의 계수에는 작은 끝을, 음의 계수에는 큰 끝을 쓴다. 작은 쪽 경계는 $${lowValue}=${lo}$이다. 두 항을 반대 끝으로 옮기면 $${radius}\\times 0.1=${twentieths(2 * radius)}$만큼 커져 큰 쪽 경계는 $${hi}$이다.`,
      `두 수 중 하나라도 그 수의 큰 끝을 써야 한다면 해당 경곗값은 나올 수 없다. 두 경계 중 ${left ? "작은 쪽만 가능하다" : right ? "큰 쪽만 가능하다" : "어느 쪽도 가능하지 않다"}.`,
      `실제로 $x=${twentieths(xe)}${tx}t$, $y=${twentieths(ye)}${ty}t$로 놓으면 ${domain}에서 두 수의 반올림 결과가 각각 $${printedX}$, $${printedY}$이다. 이때 $z=${lo === "0" ? "" : lo + "+"}${radius}t$이다. 따라서 ${interval} 안의 어느 값이든 작은 쪽 경계와의 차를 $${radius}$로 나눈 수를 $t$로 택하면 얻어진다.`,
      `${rangeNote} 실제 근을 대입하면 $s=${s}$일 때 $${target}=${direction > 0 ? `s-${k}` : `${k}-s`}$이다. ${same ? "두 항이 모두 양수이므로" : `양의 항과 음의 항의 절댓값을 각각 제곱하면 $${u > 0 ? sqX : sqY}>${u > 0 ? sqY : sqX}$이므로`} $s>0$이다.`,
      `두 양수 $s$와 $${k}$의 대소는 제곱하여 비교할 수 있다. 두 항의 제곱은 차례로 $${aa * aa}\\times ${p}=${sqX}$, $${b * b}\\times ${q}=${sqY}$이다. 두 항의 곱의 두 배가 $${2 * aa * b}${root(p * q)}$이므로 $s^2=${sqX + sqY}${same ? "+" : "-"}${radical}$이다.`,
      `$${k}^2=${k * k}$이고 $s^2-${k * k}=${same ? `${radical}-${size}` : `${size}-${radical}`}$이다. 여기서 $(${radical})^2=${4 * aa * aa * b * b}\\times ${p * q}=${square}$이고 $${size}^2=${size * size}$이다.`,
      `$${square}${vs(cmp)}${size * size}$이므로 $${radical}${vs(cmp)}${size}$이다. 따라서 $s^2${vs(compare)}${k * k}$, $s${vs(compare)}${k}$이고 $${target}${vs(exact)}0$이다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${printedX}$와 $${printedY}$의 반올림 범위에서 양 끝의 포함 여부를 구별한다.`,
        `$x$의 작은 쪽 경계 $${twentieths(2 * x - 1)}$를 구한다.`,
        `이웃한 두 어림값의 한가운데를 각각 구해 경계를 정한다.`,
        `$y=${twentieths(2 * y + 1)}$도 반올림하면 $${printedY}$라고 한다.`,
      ),
      mark(
        `계수의 부호를 반영해 ${interval}의 모든 값이 가능함을 보인다.`,
        `$z$의 작은 쪽 경계 $${lo}$를 계산한다.`,
        `표의 값에서 두 수를 각각 $0.05$만큼 바꿀 때의 오차와 끝을 따진다.`,
        `어림값을 참값으로 보고 $z$를 $${twentieths(center)}$로 고정한다.`,
      ),
      mark(
        `양수끼리 제곱해 $${square}${vs(cmp)}${size * size}$에서 $${target}${vs(exact)}0$을 얻는다.`,
        `두 항의 제곱의 합 $${sqX + sqY}$을 구한다.`,
        `한 근을 반대편으로 옮긴 뒤 두 변의 부호부터 확인하고 제곱한다.`,
        `$s$를 제곱할 때 두 항의 곱의 두 배인 $${2 * aa * b}${root(p * q)}$ 부분을 빠뜨린다.`,
      ),
    ],
  };
}

// Compare u+v√d with 0. Squaring is safe only when the terms have opposite signs.
function surdSign(u: number, v: number, d: number) {
  if (u * v >= 0) return Math.sign(u || v);
  return Math.sign(u) * Math.sign(u * u - v * v * d);
}

export const roundedSigns = reals({
  id: "reasoning-m3-rounded-signs",
  title: "제곱근표의 두 어림값으로 알 수 있는 범위와 실제 부호",
  difficulty: "심화중",
  insight:
    "반올림 구간에서 계수에 따라 포함되는 끝을 고르고, 실제 제곱근을 넣은 식은 양수끼리의 제곱을 비교해 판정해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, q, r, s, ax, by, constant, target, extra, offset] = read(
      content,
      figure,
      /^제곱근표의 일부이다\. 양의 제곱근을 소수 둘째 자리에서 반올림했다\. \$\\begin\{array\}\{c\|cc\}n&([1-9]\d?)&([1-9]\d?)\\\\ \\hline \\sqrt\{n\}&([1-9]\.\d)&([1-9]\.\d)\\end\{array\}\$ 같은 방법으로 반올림하면 차례로 표의 두 값이 되는 양수 \$x\$, \$y\$를 각각 임의로 고른다\. \$z=(-?[2-9]?)x([+-][2-9]?)y([+-][1-9]\d?)\$의 범위를 구하고, \$x=\\sqrt\{\1\}\$, \$y=\\sqrt\{\2\}\$일 때는 \$(z(?:([+-][2-9])x([+-][1-9]\d?))?)\$의 부호를 제곱을 이용하여 설명하시오\.$/,
    );
    const a = ax === "-" ? -1 : Number(ax || 1);
    const b = by === "+" ? 1 : by === "-" ? -1 : Number(by);
    const c = Number(constant);
    const ends = (heading: number, value: string) => {
      const h = 2 * Number(value.replace(".", ""));
      if ((h - 1) ** 2 > 400 * heading || (h + 1) ** 2 <= 400 * heading)
        throw Error("제곱근표의 반올림 값이 맞지 않습니다.");
      return [h - 1, h + 1];
    };
    if (+p >= +q) throw Error("제곱근표의 서로 다른 두 수가 필요합니다.");
    const x = ends(+p, r),
      y = ends(+q, s);
    const corners = x.flatMap((i) => y.map((j) => a * i + b * j + 20 * c));
    const low = Math.min(...corners),
      high = Math.max(...corners);
    const range = `$${twentieths(low)}${bound(low === corners[0])}z${bound(high === corners[0])}${twentieths(high)}$`;
    // Separate the y term first. No product of the two roots is used.
    const xTerm = a + Number(extra || 0),
      rest = c + Number(offset || 0);
    const first = surdSign(rest, xTerm, +p);
    const sign =
      first * b >= 0
        ? Math.sign(b)
        : first *
          surdSign(
            rest * rest + xTerm * xTerm * +p - b * b * +q,
            2 * xTerm * rest,
            +p,
          );
    return `${range}, 실제로는 ${signTest(sign, target)}`;
  },
});
