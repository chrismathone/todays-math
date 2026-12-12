import type { ReasoningCase } from "../types";
import { fraction, mark, medium, numbers, read } from "./common";
import { point, segment, sentence } from "./geometry";

const measurements = [
  [
    ["두 길이", 13, 15],
    ["한 제곱", 89],
  ],
  [
    ["두 길이", 17, 10],
    ["제곱의 합", 311],
  ],
  [
    ["두 길이", 15, 20],
    ["제곱의 비", 10, 17],
  ],
  [
    ["합과 차", 42, 8, "길다"],
    ["한 제곱", 100],
  ],
  [
    ["합과 차", 54, 4, "짧다"],
    ["제곱의 합", 698],
  ],
  [
    ["합과 차", 51, 1, "길다"],
    ["제곱의 비", 5, 8],
  ],
  [
    ["합과 비", 56, 15, 13],
    ["한 제곱", 349],
  ],
  [
    ["합과 비", 55, 5, 6],
    ["제곱의 합", 405],
  ],
  [
    ["합과 비", 65, 8, 5],
    ["제곱의 비", 16, 1],
  ],
  [
    ["한 변과 차", 20, 7, "짧다"],
    ["한 제곱", 265],
  ],
  [
    ["한 변과 차", 20, 14, "길다"],
    ["제곱의 합", 1116],
  ],
  [
    ["한 변과 차", 35, 6, "짧다"],
    ["제곱의 비", 29, 17],
  ],
] as const;

const P = point("P"),
  Q = point("Q"),
  AB = segment("AB"),
  CD = segment("CD"),
  AD = segment("AD"),
  BC = segment("BC"),
  PQ = segment("PQ");
const pa = segment("PA"),
  pd = segment("PD"),
  qb = segment("QB"),
  qc = segment("QC");
const intro = `직사각형 $${point("ABCD")}$의 내부에 서로 다른 두 점 $${P}$, $${Q}$가 있고 $${PQ}\\parallel ${AB}$이다`;
const sum = `$${pa}$와 $${pd}$의 합은`;
const atQ = `$${qb}$와 $${qc}$를 각각 제곱한 두 수의`;
const ask = `$${qb}$와 $${qc}$의 길이를 각각 제곱한 값을 차례로 구하고, 두 점 사이의 거리를 몰라도 답이 정해지는 이유를 설명하시오`;

function firstPair([kind, m, n, r]: (typeof measurements)[number][0]) {
  if (kind === "두 길이")
    return {
      clue: `$${pa}=${m}$, $${pd}=${n}$이다`,
      a: m,
      d: n,
      proof: `두 길이 $${m}$, $${n}$에서 제곱의 차를 구한다.`,
    };
  if (kind === "합과 비") {
    const part = m / (n + r);
    return {
      clue: `${sum} $${m}$이고 $${pa}:${pd}=${n}:${r}$이다`,
      a: part * n,
      d: part * r,
      proof: `두 길이의 합 $${m}$을 $${n}:${r}$로 나눈다. 한 몫은 $${m}\\div(${n}+${r})=${part}$이므로 $${pa}=${part}\\times ${n}=${part * n}$이고 $${pd}=${part}\\times ${r}=${part * r}$이다.`,
    };
  }
  const longer = r === "길다";
  const delta = longer ? n : -n;
  const compare = `$${pd}$가 $${pa}$보다 $${n}$만큼 ${r}`;
  if (kind === "한 변과 차")
    return {
      clue: `$${pa}=${m}$이고 ${compare}`,
      a: m,
      d: m + delta,
      proof: `$${pa}=${m}$이고 $${pd}$가 이보다 $${n}$만큼 ${longer ? "길어서" : "짧으므로"} $${pd}=${m}${longer ? "+" : "-"}${n}=${m + delta}$이다.`,
    };
  const a = (m - delta) / 2;
  return {
    clue: `${sum} $${m}$이고 ${compare}`,
    a,
    d: m - a,
    proof: `합에서 차를 빼면 짧은 길이의 두 배가 된다. 따라서 $${longer ? pa : pd}=(${m}-${n})\\div 2=${(m - n) / 2}$이고 $${longer ? pd : pa}=${m}-${(m - n) / 2}=${(m + n) / 2}$이다.`,
  };
}

function make([first, second]: (typeof measurements)[number]): ReasoningCase {
  const { a, d, clue, proof } = firstPair(first);
  const confirmP =
    first[0] === "두 길이"
      ? ""
      : first[0] === "합과 비"
        ? `점 $${P}$에서의 두 길이는 $${a}+${d}=${first[1]}$이고 $${a}:${d}=${first[2]}:${first[3]}$이므로 처음 조건에 맞는다. `
        : `점 $${P}$에서의 두 길이는 ${first[0] === "합과 차" ? `$${a}+${d}=${first[1]}$이고` : `$${pa}=${a}$이고`} $${Math.max(a, d)}-${Math.min(a, d)}=${first[2]}$이므로 처음 조건에 맞는다. `;
  const gap = d * d - a * a;
  const [kind, m, n] = second;
  const large = gap > 0 ? qc : qb,
    small = gap > 0 ? qb : qc,
    diff = Math.abs(gap);
  const measured =
    kind === "한 제곱"
      ? `$${qb}$의 제곱은 $${m}$이다`
      : kind === "제곱의 합"
        ? `${atQ} 합은 $${m}$이다`
        : `${atQ} 비는 $${m}:${n}$이다`;
  let b: number, c: number, work: string, check: string;
  if (kind === "한 제곱") {
    b = m;
    c = m + gap;
    work = `$${qb}^2=${m}$이므로 $${qc}^2=${m}${gap > 0 ? "+" : "-"}${diff}=${c}$이다.`;
    check = `$${qc}^2-${qb}^2=${c}-${b}=${gap}$이므로 처음에 구한 차와 같다.`;
  } else if (kind === "제곱의 합") {
    b = (m - gap) / 2;
    c = m - b;
    work = `큰 제곱은 $${large}^2$이다. 두 제곱의 합에서 차를 빼면 작은 제곱의 두 배이므로 $${small}^2=(${m}-${diff})\\div 2=${Math.min(b, c)}$이다. 그러므로 $${large}^2=${m}-${Math.min(b, c)}=${Math.max(b, c)}$이다.`;
    check = `$${b}+${c}=${m}$이고 $${c}-${b}=${gap}$이므로 합과 차가 모두 맞는다.`;
  } else {
    const unit = gap / (n - m);
    b = m * unit;
    c = n * unit;
    work = `제곱의 비가 $${m}:${n}$이므로 큰 제곱과 작은 제곱의 차는 $${Math.max(m, n)}-${Math.min(m, n)}=${Math.abs(n - m)}$몫이다. 한 몫은 $${diff}\\div ${Math.abs(n - m)}=${unit}$이므로 $${qb}^2=${m}\\times ${unit}=${b}$이고 $${qc}^2=${n}\\times ${unit}=${c}$이다.`;
    check = `두 제곱을 $${unit}$으로 나누면 $${b}:${c}=${m}:${n}$이고 $${c}-${b}=${gap}$이므로 비와 차가 모두 맞는다.`;
  }
  const answer = `$${qb}^2=${b}$, $${qc}^2=${c}$`;
  return {
    parameters: { first, second },
    branch:
      kind === "한 제곱"
        ? "한 제곱에서 차만큼 옮기기"
        : kind === "제곱의 합"
          ? "두 제곱의 합과 차로 나누기"
          : "두 제곱의 비와 차로 나누기",
    content: `${intro}. ${clue}. ${measured}. ${ask}.`,
    answer,
    steps: [
      `$${PQ}\\parallel ${AB}$이므로 두 점에서 변 $${AB}$까지의 거리는 같다. 변 $${CD}$까지의 거리도 같다. 이 두 거리를 각각 $h$, $k$라 한다. $${P}$ 대신 $${Q}$에서 재어도 이 두 길이는 변하지 않는다.`,
      `점 $${P}$에서 변 $${AD}$까지의 거리를 $u$, 점 $${Q}$에서 변 $${BC}$까지의 거리를 $v$라 한다. 두 점에서 각 변에 수선을 그으면 꼭짓점에 이은 선분은 각각 작은 직사각형의 대각선이 된다.`,
      `피타고라스 정리에 따라 $${pa}^2=u^2+h^2$, $${pd}^2=u^2+k^2$이다. 마찬가지로 $${qb}^2=v^2+h^2$, $${qc}^2=v^2+k^2$이다.`,
      `각 쌍에서 앞의 식을 뒤의 식에서 빼면 $u^2$과 $v^2$이 각각 없어진다. 따라서 $${pd}^2-${pa}^2=k^2-h^2=${qc}^2-${qb}^2$이므로 $${PQ}$를 알 필요가 없다.`,
      `${proof} $${pd}^2-${pa}^2=${d}^2-${a}^2=${d * d}-${a * a}=${gap}$이므로 $${large}^2$이 $${small}^2$보다 $${diff}$만큼 크다.`,
      work,
      `${confirmP}${check} 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 점에서 변 $${AB}$까지, 또 변 $${CD}$까지의 거리가 각각 같은 이유를 밝히고 네 대각선의 제곱을 나타냈다.`,
        `$${PQ}\\parallel ${AB}$에서 두 점이 같은 높이에 있음을 밝혔다.`,
        `선분 $${PQ}$를 양쪽으로 늘여 변 $${AD}$와 $${BC}$까지 이은 뒤 양 끝에 생기는 네 직각삼각형을 이용했다.`,
        `두 점에서 변 $${AD}$까지의 거리도 같다고 보았다.`,
      ),
      mark(
        `두 쌍의 제곱을 같은 순서로 빼서 각각 $${gap}$이 되는 까닭을 보였다.`,
        `$${pa}=${a}$와 $${pd}=${d}$를 구해 그 제곱의 차를 계산했다.`,
        `점 $${P}$에서 마주 보는 두 꼭짓점까지의 거리의 제곱합이 같음을 쓴 뒤, $${P}$에서 $${Q}$로 옮길 때 점 $${point("B")}$와 점 $${point("C")}$까지 거리의 제곱이 같은 양만큼 변함을 보였다.`,
        "대각선의 길이 자체를 빼도 같은 차가 남는다고 보았다.",
      ),
      mark(
        `$${large}^2$이 더 큼을 이용해 두 제곱을 구하고 주어진 ${kind} 조건에 대입했다.`,
        `$${large}^2$과 $${small}^2$의 차 $${diff}$를 이용해 나머지 조건을 식으로 나타냈다.`,
        kind === "제곱의 비"
          ? `두 제곱을 $${m}x$, $${n}x$로 놓고 차를 이용하여 $x$를 구했다.`
          : `큰 제곱을 작은 제곱에 $${diff}$를 더한 식으로 나타내어 대입했다.`,
        kind === "제곱의 비"
          ? "주어진 제곱의 비를 다시 제곱해 사용했다."
          : `$${qb}^2$과 $${qc}^2$의 대소를 거꾸로 해석했다.`,
      ),
    ],
  };
}

export const parallelSquares = medium({
  id: "reasoning-m2-parallel-squares",
  section: "피타고라스 정리의 활용",
  geometryPoints: "ABCDPQ",
  title: "평행하게 놓인 두 점에서 변하지 않는 제곱의 차",
  insight:
    "네 선분을 작은 직사각형의 대각선으로 보고, 같은 길이의 제곱이 없어지도록 두 쌍의 차를 같은 순서로 구해야 한다.",
  cases: measurements.map(make),
  solve(content, figure) {
    const [, [left], [right]] = read(
      content,
      figure,
      intro,
      sentence(
        `$${pa}=#$, $${pd}=#$이다`,
        `${sum} $#$이고 $${pa}:${pd}=#:#$이다`,
        ...[`${sum} $#$이고`, `$${pa}=#$이고`].flatMap((start) =>
          ["길다", "짧다"].map(
            (end) => `${start} $${pd}$가 $${pa}$보다 $#$만큼 ${end}`,
          ),
        ),
      ),
      sentence(
        `$${qb}$의 제곱은 $##$이다`,
        `${atQ} 합은 $##$이다`,
        `${atQ} 비는 $#:#$이다`,
      ),
      ask,
    );
    const [a, b, c] = numbers(left);
    // Work with a common length unit, including fractional readings.
    let paUnits = a,
      pdUnits = b,
      unit = 1;
    if (left.includes(":")) {
      unit = b + c;
      paUnits = a * b;
      pdUnits = a * c;
    } else if (left.includes("만큼")) {
      const signed = left.endsWith("길다") ? b : -b;
      if (left.includes("합은")) {
        unit = 2;
        paUnits = a - signed;
        pdUnits = a + signed;
      } else pdUnits = a + signed;
    }
    if (Math.min(paUnits, pdUnits) <= 0)
      throw Error("두 길이가 모두 양수여야 합니다.");
    // In each row the two squared distances have the same horizontal
    // correction. Recover this common shift directly from the new record.
    const scale = unit * unit,
      start = paUnits ** 2,
      end = pdUnits ** 2;
    const [m, n] = numbers(right);
    let offset: number, parts: number;
    if (right.includes("비는")) {
      parts = n - m;
      offset = end * m - start * n;
    } else if (right.includes("합은")) {
      parts = 2;
      offset = m * scale - (start + end);
    } else {
      parts = 1;
      offset = m * scale - start;
    }
    const x = (start * parts + offset) * Math.sign(parts),
      y = (end * parts + offset) * Math.sign(parts);
    if (Math.min(x, y) <= 0) throw Error("두 제곱이 양수로 정해지지 않습니다.");
    const den = scale * Math.abs(parts);
    return `$${qb}^2=${fraction(x, den)}$, $${qc}^2=${fraction(y, den)}$`;
  },
});
