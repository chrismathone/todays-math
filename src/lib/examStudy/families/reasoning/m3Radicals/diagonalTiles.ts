import { eulReul, euroRo, waGwa } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import { gcd, tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals } from "./shared";

// Tile area, width and height multipliers, signed difference k√d,
// and the number of tiles whose interiors meet one diagonal.
const givens = [
  [8, 1, 1, -36, 2, 27],
  [27, 1, 1, 36, 3, 24],
  [7, 2, 1, 1, 448, 24],
  [20, 2, 1, -24, 5, 36],
  [12, 2, 3, -12, 3, 6],
  [2, 1, 4, -1, 72, 18],
  [18, 3, 1, 54, 2, 36],
  [5, 4, 3, 1, 320, 8],
  [7, 1, 1, -1, 252, 24],
  [3, 1, 1, 1, 972, 24],
  [12, 1, 2, 1, 192, 12],
  [45, 3, 2, 36, 5, 12],
] as const;

const divisors = (n: number) =>
  Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0);
const multiple = (k: number) => (k === 1 ? "" : `의 $${k}$배`);

function make([
  area,
  a,
  b,
  k,
  d,
  count,
]: (typeof givens)[number]): ReasoningCase {
  const distance = times(Math.abs(k), root(d)),
    side = root(area);
  const square = k * k * d,
    delta = Math.sqrt(square / area);
  const signed = k > 0 ? delta : -delta;
  const relation = `${times(a, "m")}-${times(b, "n")}`;
  const order = k > 0 ? "길다" : "짧다";
  const common = gcd(count, delta);
  const gs = divisors(common);
  const trials = gs.map((g) => {
    const numerator = b * (count + g) + signed;
    const m = numerator / (a + b),
      n = count + g - m;
    const actual = Number.isInteger(m) ? gcd(m, n) : null;
    return { g, numerator, m, n, actual };
  });
  const failures = trials.filter((t) => t.actual === null);
  const integral = trials.filter((t) => t.actual !== null);
  const wrong = integral.find((t) => t.g !== t.actual);
  const good = integral.filter((t) => t.g === t.actual);
  const example = good.at(-1)!;
  const answer = tuples(good.map((t) => [t.m, t.n]));
  const substitutions = integral.map(({ g, numerator, m, n, actual }) => {
    const ds = divisors(m).filter((t) => n % t === 0);
    const result =
      g === actual
        ? `최대공약수 $${g}$가 맞는다.`
        : `최대공약수 $${actual}$이 $${g}$과 달라 제외한다.`;
    return `$g=${g}$에서 $m=${numerator}\\div ${a + b}=${m}$, $n=${count}+${g}-${m}=${n}$이다. 공약수가 $${ds.join(",")}$이므로 ${result}`;
  });
  const verify = good.map(
    ({ m, n, g }) =>
      `$(${m},${n})$에서 $${a * m}-${b * n}=${signed}$, $${m}+${n}-${g}=${count}$이다.`,
  );
  const lengthStep =
    Math.abs(k) === 1
      ? `$${distance}\\div ${side}=\\sqrt{${d}\\div ${area}}=${root(delta * delta)}=${delta}$이다.`
      : `$${distance}=${root(`${Math.abs(k)}^2\\times ${d}`)}=${root(square)}$이다. 따라서 $${root(square)}\\div ${side}=\\sqrt{${square}\\div ${area}}=${root(delta * delta)}=${delta}$이다.`;
  return {
    parameters: { area, a, b, k, d, count },
    branch: wrong
      ? "정수인 후보도 최대공약수로 제외"
      : good.some((t) => t.m === t.n)
        ? "정사각형인 배열도 가능"
        : "가로와 세로가 다른 배열만 가능",
    content: `넓이가 $${area}$인 정사각형 타일을 가로와 세로로 빈틈없이 놓아 직사각형을 만들었다. 가로 길이${multiple(a)}는 세로 길이${multiple(b)}보다 $${distance}$만큼 ${order}. 한 대각선이 내부를 지나는 타일은 $${count}$장이다. 가능한 가로와 세로의 타일 수를 순서쌍으로 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가로가 $m$칸, 세로가 $n$칸이면 두 길이는 $m${side}$, $n${side}$이다. 칸 수를 비교하기 위해 주어진 차를 타일 한 변으로 나눈다.`,
      `${lengthStep} $${times(a, "m")}$이 $${times(b, "n")}$보다 ${k > 0 ? "크므로" : "작으므로"} $${relation}=${signed}$이다.`,
      `첫 타일에서 출발한 대각선은 세로선 $m-1$개와 가로선 $n-1$개를 지난다. 두 선의 교점에서는 한 장만 더 지나므로 중복한 횟수만큼 뺀다.`,
      `왼쪽 아래에서 가로로 $j$칸 갔을 때 대각선의 높이는 닮음비로 $n\\times\\frac{j}{m}$칸이다. 높이가 정수일 때 두 선의 교점을 지난다.`,
      `$m,n$의 최대공약수가 $g$이면 $\\frac{n}{m}$을 약분한 분모는 $\\frac{m}{g}$이다. 분자와 서로소이므로 $j$가 이 분모의 배수일 때만 높이가 정수가 된다. $j=\\frac{m}{g}k$에서 $0<j<m$이면 $0<k<g$이므로 이런 정수 $k$는 $g-1$개이다.`,
      `따라서 내부를 지나는 타일 수는 $1+(m-1)+(n-1)-(g-1)$, 곧 $m+n-g=${count}$이다. $g$는 $m,n$의 약수이므로 ${count === delta ? `두 식에서 얻은 $${count}$을 나눈다.` : `$${count}$${waGwa(count)} $${delta}$의 공약수이다. 두 수의 최대공약수는 $${common}$이다.`} 그러므로 $g=${gs.join(",")}$만 가능하다.`,
      `${b === 1 ? `$m+n=${count}+g$에` : `$m+n=${count}+g$의 양변을 $${b}$배 한 식에`} $${relation}=${signed}$을 더하면 $${a + b}m=${times(b, `(${count}+g)`)}${signed > 0 ? "+" : ""}${signed}$이다. 위의 순서로 오른쪽을 계산하면 $${trials.map((t) => t.numerator).join(",")}$이다. ${failures.length ? `$${a + b}$의 배수가 아닌 $${failures.map((t) => t.numerator).join(",")}$${eulReul(failures.at(-1)!.numerator)} 제외한다.` : "모두 나누어떨어지므로 실제 최대공약수를 확인한다."}`,
      ...substitutions,
      `${verify.join(" ")} 두 짝 모두 양의 정수이므로 그대로 타일을 놓을 수 있고 길이 차도 $${delta}${side}=${root(square)}$${euroRo(square)} 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `타일 한 변 $${side}$${euroRo(area)} 나누고 두 길이의 배수를 비교해 $${relation}=${signed}$을 얻었다.`,
        partial: `넓이 $${area}$에서 한 변의 길이 $${side}$${eulReul(area)} 구했다.`,
        alternative: `길이 차의 제곱 $${square}$을 $${area}$로 나눈 뒤 양수와 음수 중 알맞은 부호를 골랐다.`,
        error: `$${distance}$${eulReul(d)} 타일 한 변이 아닌 넓이 $${area}$로 나누었다.`,
      },
      {
        full: `안쪽 꼭짓점 $g-1$개를 증명하고 $m+n-g=${count}$을 세웠다.`,
        partial: `$${example.m}$칸과 $${example.n}$칸인 배열에서 대각선이 안쪽 꼭짓점 $${example.g - 1}$개를 지남을 보였다.`,
        alternative: `대각선을 $g$등분하여 한 구간에 $\\frac{m}{g}+\\frac{n}{g}-1$장씩 모두 $${count}$장임을 보였다.`,
        error: `꼭짓점에서 한 번만 다음 칸으로 들어가는 점을 놓쳐 항상 $m+n-1=${count}$이라고 보았다.`,
      },
      {
        full: `$${common}$의 약수 중 실제 최대공약수인 $${good.map((t) => t.g).join(",")}$${eulReul(example.g)} 남기고 두 조건을 검산했다.`,
        partial: `$g=${good[0].g}$인 경우 $(${good[0].m},${good[0].n})$${eulReul(good[0].n)} 찾았다.`,
        alternative: `대각선은 모든 행과 열을 지나므로 $m,n\\le ${count}$에서 길이에 맞는 짝별로 통과 칸을 직접 셌다.`,
        error: wrong
          ? `$(${wrong.m},${wrong.n})$의 최대공약수를 $${wrong.actual}$이 아닌 $${wrong.g}$로 보았다.`
          : `$g=${failures[0].g}$에서 $${failures[0].numerator}\\div ${a + b}$를 반올림해 장수로 썼다.`,
      },
    ],
  };
}

export const diagonalTiles = radicals({
  id: "reasoning-m3-diagonal-tiles",
  title: "근호로 주어진 길이와 대각선이 지난 타일 수로 배열 찾기",
  difficulty: "심화상",
  insight:
    "길이의 차를 한 변으로 나눈 뒤 대각선이 꼭짓점을 지나는 횟수를 밝혀야 한다. 두 조건의 공약수 중 실제 배열의 최대공약수와 맞는 것만 남는다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [square, p, q, scale, base, order, total] = read(
      content,
      figure,
      /^넓이가 \$([1-9]\d?)\$인 정사각형 타일을 가로와 세로로 빈틈없이 놓아 직사각형을 만들었다\. 가로 길이(?:의 \$([2-9])\$배)?는 세로 길이(?:의 \$([2-9])\$배)?보다 \$([2-9]|[1-9]\d)?\\sqrt\{([1-9]\d{0,2})\}\$만큼 (길다|짧다)\. 한 대각선이 내부를 지나는 타일은 \$([1-9]\d?)\$장이다\. 가능한 가로와 세로의 타일 수를 순서쌍으로 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const a = Number(p || 1),
      b = Number(q || 1),
      distance = Number(scale || 1) ** 2 * Number(base);
    const pairs: number[][] = [];
    // Every column and every row is visited at least once. Count distinct
    // crossing times as integer multiples of 1/(m n), including time zero.
    for (let m = 1; m <= +total; m++)
      for (let n = 1; n <= +total; n++) {
        const change = a * m - b * n;
        if (
          change > 0 !== (order === "길다") ||
          change * change * Number(square) !== distance
        )
          continue;
        const times = new Set<number>();
        for (let i = 0; i < m; i++) times.add(i * n);
        for (let j = 0; j < n; j++) times.add(j * m);
        if (times.size === +total) pairs.push([m, n]);
      }
    if (!pairs.length)
      throw Error("길이와 대각선 조건에 맞는 배열이 없습니다.");
    return tuples(pairs);
  },
});
