import { iGa } from "@/lib/middle/m2Josa";
import { list, mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Both signs of the outer absolute value are needed. One of the four
// candidates for x is zero or negative, and every case has three natural roots.
const givens = [
  [3, 3, 6, 3],
  [2, 4, 8, 4],
  [5, 7, 30, 15],
  [4, 7, 18, 10],
  [4, 5, 18, 14],
  [2, 7, 13, 7],
  [6, 5, 18, 12],
  [5, 6, 20, 15],
  [2, 5, 8, 2],
  [6, 8, 39, 15],
  [8, 8, 44, 20],
  [2, 6, 14, 4],
  [4, 9, 32, 12],
  [3, 10, 24, 12],
  [2, 12, 16, 8],
  [4, 11, 32, 20],
] as const;

function response(xs: number[], pairs: number[][]) {
  return `자연수인 해 ${list(xs)}, 차가 가장 작은 짝 ${tuples(pairs)}`;
}

function make([
  factor,
  offset,
  subtract,
  absolute,
]: (typeof givens)[number]): ReasoningCase {
  const work: string[] = [];
  const good: number[] = [];
  let rejected = 0;
  for (const raw of [absolute, -absolute]) {
    const sum = raw + subtract;
    const middle = sum / factor;
    const low = offset - middle,
      high = offset + middle;
    work.push(
      `바깥 절댓값 안의 수가 $${raw}$이면 $${factor}|x-${offset}|-${subtract}=${raw}$이다. 양변에 $${subtract}$를 더하면 $${factor}|x-${offset}|=${raw}+${subtract}=${sum}$이다. 양변을 $${factor}$로 나누면 $|x-${offset}|=${sum}\\div${factor}=${middle}$이다.`,
      `$${middle}$은 양수이므로 $x-${offset}=${middle}$ 또는 $x-${offset}=-${middle}$이다. 각각 양변에 $${offset}$을 더하면 $x=${middle}+${offset}=${high}$ 또는 $x=-${middle}+${offset}=${low}$이다.`,
    );
    for (const x of [high, low]) {
      if (x > 0) good.push(x);
      else {
        rejected = x;
        work.push(
          `$${x}$은 ${x === 0 ? "양수가 아니므로" : "음수이므로"} 자연수인 해에서 제외한다.`,
        );
      }
    }
  }
  const xs = good.sort((a, b) => a - b);
  const [u, v, w] = xs;
  const left = v - u,
    right = w - v;
  const pairs = [
    [u, v],
    [v, w],
  ].filter(([a, b]) => b - a === Math.min(left, right));
  const answer = response(xs, pairs);
  const check = xs.map((x) => {
    const d = Math.abs(x - offset),
      product = factor * d;
    return `$x=${x}$이면 $|${x}-${offset}|=|${x - offset}|=${d}$이고 $|${factor}\\times${d}-${subtract}|=|${product}-${subtract}|=|${product - subtract}|=${absolute}$이다.`;
  });
  return {
    parameters: { factor, offset, subtract, absolute },
    branch:
      left === right
        ? "두 간격이 같음"
        : left < right
          ? "작은 두 해"
          : "큰 두 해",
    content: `등식 $\\bigl|${factor}|x-${offset}|-${subtract}\\bigr|=${absolute}$의 자연수인 해를 모두 구하시오. 그중 차가 가장 작은 서로 다른 두 수를 작은 수부터 짝지어 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `절댓값이 $${absolute}$인 수는 $${absolute}$와 $-${absolute}$뿐이다. 따라서 바깥 절댓값 안의 수 $${factor}|x-${offset}|-${subtract}$가 이 두 수 중 어느 것인지에 따라 등식을 나눈다.`,
      ...work,
      `남은 후보를 처음 등식에 넣어 두 절댓값을 안쪽부터 확인한다. ${check.join(" ")}`,
      `자연수인 해는 $${u}<${v}<${w}$의 순서이다. 이웃한 두 수의 차는 $${v}-${u}=${left}$, $${w}-${v}=${right}$이다. 양 끝의 차 $${w}-${u}=${w - u}$은 두 양수의 합 $${left}+${right}=${w - u}$이므로 어느 쪽보다도 크다.`,
      `${left === right ? `두 간격이 모두 $${left}$이므로 두 짝을 모두 고른다.` : `$${Math.min(left, right)}<${Math.max(left, right)}$이므로 ${left < right ? "작은" : "큰"} 두 해를 고른다.`} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `바깥 절댓값 안의 수를 두 부호로 나누고 양변에 $${subtract}$를 더한 다음 $${factor}$로 나누어 $|x-${offset}|$의 값을 $${(subtract + absolute) / factor}$과 $${(subtract - absolute) / factor}$로 구했다.`,
        `$${factor}|x-${offset}|-${subtract}$가 $-${absolute}$일 수도 있음을 밝혔다.`,
        `두 수 $${factor}|x-${offset}|$, $${subtract}$의 차가 $${absolute}$이므로 앞의 수가 크거나 작은 두 경우를 직접 구했다.`,
        `바깥의 절댓값 기호만 지워 $${factor}|x-${offset}|-${subtract}=${absolute}$인 경우만 계산했다.`,
      ),
      mark(
        `두 경우에 안쪽 절댓값의 부호를 모두 고려하고 $${rejected}$을 제외해 ${list(xs)}만 남겼다.`,
        `$x-${offset}=-${(subtract + absolute) / factor}$에서 $x=${rejected}$을 구했다.`,
        `수직선에서 $${offset}$까지의 거리가 $${(subtract + absolute) / factor}$ 또는 $${(subtract - absolute) / factor}$인 수를 양쪽에서 찾고 양의 정수만 골랐다.`,
        `$x=${rejected}$일 때 등식이 참이므로 자연수인 해라고 보았다.`,
      ),
      mark(
        `차 $${left}$와 $${right}$를 비교하고 양 끝의 짝을 제외하여 ${tuples(pairs)}만 남겼다.`,
        `$${v}-${u}=${left}$을 계산해 가능한 차를 하나 구했다.`,
        `세 쌍의 차를 직접 구해 $${Math.min(left, right)}$${iGa(Math.min(left, right))} 되는 짝을 빠짐없이 찾았다.`,
        `$${u}$와 $${w}$가 만드는 차 $${w - u}$을 확인하고도 이 짝을 최소인 경우에 포함했다.`,
      ),
    ],
  };
}

export const folds = medium({
  id: "reasoning-m1-equations-folds",
  section: "등식의 성질",
  title: "자연수인 해들의 간격",
  insight:
    "두 절댓값에서 각각 어느 부호가 가능한지 확인하며 양변에 같은 수를 더하고 나눈다. 자연수가 아닌 해를 뺀 후 간격의 동점까지 비교해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, h, n, t] = read(
      content,
      figure,
      /^등식 \$\\bigl\|([2-9])\|x-([1-9]\d?)\|-([1-9]\d?)\\bigr\|=([1-9]\d?)\$의 자연수인 해를 모두 구하시오\. 그중 차가 가장 작은 서로 다른 두 수를 작은 수부터 짝지어 모두 쓰고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Farther right, even a unit multiplier already overshoots t.
    const xs: number[] = [];
    const pairs: number[][] = [];
    let best = Infinity;
    for (let x = 1; x <= h + n + t; x++) {
      if (Math.abs(p * Math.abs(x - h) - n) !== t) continue;
      for (const y of xs) {
        if (x - y < best) {
          pairs.length = 0;
          best = x - y;
        }
        if (x - y === best) pairs.push([y, x]);
      }
      xs.push(x);
    }
    if (!pairs.length) throw Error("서로 다른 자연수인 해가 부족합니다.");
    return response(xs, pairs);
  },
});
