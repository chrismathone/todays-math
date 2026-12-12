import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
  systemSection,
} from "./common";

// First rows: px+ey=m and gx+(fh)y=n. The unordered right sides do not
// determine the order of a and b until uniqueness in BOTH systems is used.
const pairs = [
  [2, 1, 13, 4, 1, 1, 23, 1, 39, 33],
  [3, 1, 20, 5, 1, -1, 28, 1, 40, 24],
  [4, -1, 29, 2, 1, 1, 19, 1, 57, 42],
  [3, -1, 26, 4, 1, -1, 35, -1, 140, 20],
  [4, -1, 38, 2, 1, 1, 22, -1, 114, 6],
  [2, 1, 15, 3, 1, -1, 20, -1, 40, 8],
  [3, 1, 23, 1, 2, 1, 11, 1, 46, 26],
  [2, 1, 20, 1, 3, -1, 3, 1, 80, 52],
  [4, -1, 41, 1, 3, 1, 20, 1, 108, 60],
  [2, -1, 22, 1, 4, -1, 4, -1, 138, 12],
  [3, -1, 26, 1, 5, 1, 14, -1, 52, 12],
  [4, 1, 33, 1, 2, -1, 6, -1, 60, 24],
] as const;

const ask =
  "공통인 해와 가능한 $(a,b)$를 모두 구하고, 다른 순서가 불가능한 이유를 설명하시오";
const row = (a: number, b: number, m: number) =>
  `${coefficient(a)}x${b > 0 ? "+" : ""}${coefficient(b)}y=${m}`;

function make([
  p,
  e,
  m,
  g,
  h,
  f,
  n,
  sigma,
  high,
  low,
]: (typeof pairs)[number]): ReasoningCase {
  const q = f * h,
    op = sigma > 0 ? "+" : "-",
    join = e === f ? "-" : "+";
  const left = p * h - e * f * g,
    right = m * h - e * f * n;
  const x = right / left,
    y = e * (m - p * x);
  const sum = (high + low) / (x + sigma * y),
    diff = (high - low) / (x - sigma * y);
  const big = (sum + diff) / 2,
    small = (sum - diff) / 2;
  const trials = [
    [big, small, high, low],
    [small, big, low, high],
  ].map(([a, b, r, s]) => {
    const first = p * sigma * b === e * a,
      second = g * sigma * a === q * b;
    const check = `$(a,b)=(${a},${b})$이면 $r=${a}\\times${x}${op}${b}\\times${y}=${r}$, $s=${b}\\times${x}${op}${a}\\times${y}=${s}$이다.`;
    return { a, b, r, s, first, second, check };
  });
  const bad = trials.find((z) => z.first || z.second),
    ok = trials.find((z) => !z.first && !z.second);
  if (!bad || !ok || x <= y || y <= 0 || !Number.isInteger(small))
    throw Error("해가 한 쌍인지 구별할 두 후보가 필요합니다.");
  const name = bad.first ? "가" : "나";
  const scale = bad.first ? bad.a / p : bad.b / g;
  const base = bad.first ? row(p, e, m) : row(g, q, n);
  const duplicate = bad.first
    ? row(bad.a, sigma * bad.b, bad.r)
    : row(bad.b, sigma * bad.a, bad.s);
  const { a, b } = ok;
  const answer = `$(x,y)=(${x},${y})$, $(a,b)=(${a},${b})$`;
  return {
    parameters: { p, e, m, g, q, n, sigma, high, low },
    branch: bad.first
      ? "가에서 같은 식이 되는 순서 제외"
      : "나에서 같은 식이 되는 순서 제외",
    content: `연립방정식 (가)는 $${row(p, e, m)}$, $ax${op}by=r$이고 (나)는 $${row(g, q, n)}$, $bx${op}ay=s$이다. $r$, $s$에 들어갈 두 수는 순서와 관계없이 $${high}$, $${low}$이다. 두 연립방정식은 각각 해가 한 쌍이고 그 해가 서로 같다. ${ask}.`,
    answer,
    steps: [
      `공통인 해는 (가)와 (나)의 네 식을 모두 만족해야 한다. 이 중 $a$, $b$와 우변의 두 수가 들어갈 순서에 관계없이 풀 수 있는 첫 식끼리 먼저 연립한다.`,
      `${h === 1 ? `각 연립방정식의 첫 식에서 $y$의 계수는 $${e}$, $${q}$이다.` : `(가)의 첫 식을 $${h}$배 하면 $${row(p * h, e * h, m * h)}$이므로 (나)의 첫 식과 $y$의 계수의 절댓값이 같다.`} ${e === f ? "앞 식에서 뒤 식을 빼면" : "두 식을 더하면"} $(${p * h}${join}${g})x=${m * h}${join}${n}$이다. 따라서 $x=${right}\\div${factor(left)}=${x}$이다.`,
      `(가)의 첫 식에서 $${e === 1 ? "" : "-"}y=${m}-${p}\\times${x}=${e * y}$이므로 $y=${y}$이다. (나)의 첫 식도 $${g}\\times${x}${f === 1 ? "+" : "-"}${h}\\times${y}=${n}$으로 맞는다.`,
      `두 번째 식들에 이 해를 넣으면 $${coefficient(x)}a${op}${coefficient(y)}b=r$, $${coefficient(x)}b${op}${coefficient(y)}a=s$이다. 우변의 두 수가 어느 식에 들어갔는지 몰라도 합은 같고 차는 부호만 바뀐다.`,
      `두 식을 더하면 $(${x}${op}${y})(a+b)=${high}+${low}$이므로 $a+b=${high + low}\\div${x + sigma * y}=${sum}$이다. 앞 식에서 뒤 식을 빼면 $(${x}${sigma > 0 ? "-" : "+"}${y})(a-b)=r-s$이다. $${high}-${low}=${high - low}$이므로 $r-s$는 $${high - low}$ 또는 $-${high - low}$이다. 따라서 $a-b$는 $${high - low}\\div${x - sigma * y}=${diff}$ 또는 $-${diff}$이다.`,
      `합에 차의 크기를 더하면 큰 수의 두 배이고 합에서 차의 크기를 빼면 작은 수의 두 배이다. 두 수는 $(${sum}+${diff})\\div2=${big}$, $(${sum}-${diff})\\div2=${small}$이다. 따라서 두 순서만 검사하면 된다.`,
      `${bad.check} 그런데 (${name})에서 첫 식 $${base}$을 $${scale}$배 하면 둘째 식 $${duplicate}$이 된다. 첫 식에서 $x$를 아무 수로 정해도 $y$가 하나씩 정해져 해가 무수히 많다. 따라서 이 순서는 제외한다.`,
      `${ok.check} 이제 해가 더 없는지 확인한다. 각 연립방정식에서 첫 식에 둘째 식의 $x$의 계수를 곱하고 둘째 식에 첫 식의 $x$의 계수를 곱한 뒤 앞에서 뒤를 빼면 $x$가 없어진다.`,
      `남은 $y$의 계수는 (가)에서 $${a}\\times${factor(e)}-${p}\\times${factor(sigma * b)}=${a * e - p * sigma * b}$, (나)에서 $${b}\\times${factor(q)}-${g}\\times${factor(sigma * a)}=${b * q - g * sigma * a}$이다. 두 값 모두 $0$이 아니므로 각각 $y$가 하나로 정해지고 첫 식에서 $x$도 하나로 정해진다.`,
      `이 순서에서만 두 연립방정식의 해가 각각 한 쌍이고 서로 같으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 연립방정식의 첫 식이 반드시 함께 성립함을 이용해 $x=${x}$, $y=${y}$를 얻고 두 식에 맞음을 확인했다.`,
        `공통인 해를 구하려고 $${row(p, e, m)}$과 $${row(g, q, n)}$을 골랐다.`,
        `(가)의 첫 식에서 $y=${e === 1 ? `${m}-${p}x` : `${p}x-${m}`}$로 정리한 뒤 (나)의 첫 식에 대입했다.`,
        `두 연립방정식의 해가 같다는 조건을 두 식의 우변이 같다는 뜻으로 읽어 서로 다른 두 수 $${high}$, $${low}$가 주어졌는데도 $r=s$로 두었다.`,
      ),
      mark(
        `해를 대입해 $a+b=${sum}$과 $a-b=\\pm${diff}$임을 구하고 두 순서를 빠짐없이 찾았다.`,
        `대입한 두 식을 더해 $a+b=${sum}$을 구했다.`,
        `$(r,s)=(${high},${low})$, $(${low},${high})$인 두 경우로 나누어 $a$, $b$에 관한 두 식을 직접 풀었다.`,
        `두 수가 적힌 순서만 보고 $r=${high}$로 고정했다.`,
      ),
      mark(
        `(${name})에서 첫 식의 $${scale}$배가 둘째 식이 되는 순서를 제외하고 나머지 순서에서 두 해가 각각 한 쌍뿐임을 확인했다.`,
        `$(a,b)=(${bad.a},${bad.b})$에서 (${name})의 두 식이 같은 조건임을 확인했다.`,
        `각 후보에서 첫 식을 $y$에 대해 정리해 둘째 식에 대입하고 한쪽에서는 항이 모두 사라지지만 다른 쪽에서는 두 경우 모두 $x=${x}$만 남는다고 보였다.`,
        `$x=${x}$, $y=${y}$를 대입하면 네 식에 모두 맞는다는 이유만으로 $(a,b)=(${bad.a},${bad.b})$도 남겼다.`,
      ),
    ],
  };
}

export const samePair = medium({
  id: "reasoning-m2-bridge-same-pair",
  section: systemSection,
  title: "두 연립방정식의 공통 해와 오른쪽 두 수의 순서",
  insight:
    "공통인 해를 대입한 뒤에는 두 수의 순서를 바꾸어도 네 식이 모두 성립한다. 그중 한 순서는 두 식이 같은 조건이 되어 해가 한 쌍이라는 요구를 어긴다.",
  cases: pairs.map(make),
  solve(content, figure) {
    const [first, record] = read(
      content,
      figure,
      /연립방정식 \(가\)는 \$([2-9])x([+-])y=([1-9]\d?)\$, \$ax([+-])by=r\$이고 \(나\)는 \$([2-9]?)x([+-])([2-9]?)y=([1-9]\d?)\$, \$bx\4ay=s\$이다/,
      /\$r\$, \$s\$에 들어갈 두 수는 순서와 관계없이 \$([1-9]\d{0,2})\$, \$([1-9]\d{0,2})\$이다/,
      "두 연립방정식은 각각 해가 한 쌍이고 그 해가 서로 같다",
      ask,
    );
    const [p, e, m, sign, g, q, n] = [
      Number(first[0]),
      Number(first[1] + "1"),
      Number(first[2]),
      Number(first[3] + "1"),
      Number(first[4] || 1),
      Number(first[5] + (first[6] || 1)),
      Number(first[7]),
    ];
    const [u, v] = record.map(Number);
    // Eliminate x in the first rows. For each ordering of the right sides,
    // solve directly for both coefficients with a shared integer denominator.
    const d = p * q - e * g,
      y = p * n - g * m,
      x = q * m - e * n;
    if (!d || x * x === y * y || u === v)
      throw Error("공통 해 또는 계수의 순서를 가릴 수 없습니다.");
    const den = x * x - y * y;
    const answers = [];
    for (const [r, s] of [
      [u, v],
      [v, u],
    ]) {
      const a = d * (r * x - sign * s * y),
        b = d * (s * x - sign * r * y);
      if (p * sign * b === e * a || g * sign * a === q * b) continue;
      answers.push(`$(a,b)=(${ratio(a, den)},${ratio(b, den)})$`);
    }
    if (answers.length !== 1) throw Error("한 순서만 남아야 합니다.");
    return `$(x,y)=(${ratio(x, d)},${ratio(y, d)})$, ${answers[0]}`;
  },
});
