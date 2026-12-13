import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  integerAnswers,
  interceptSection,
  list,
  mark,
  ratio,
  read,
  signed,
  sorted,
} from "./common";

// Fixed graph y=mx+c and a second graph y=ax+b translated by d*k.
const graphs = [
  [2, 4, 2, -6, 2],
  [-2, 6, -2, -2, 2],
  [-3, -6, 2, -7, 2],
  [1, 3, -2, -5, 2],
  [3, -6, 1, 7, -2],
  [-4, -8, -2, 2, -2],
  [-4, 4, -2, 7, -1],
  [2, -4, -2, 5, -2],
  [4, 8, 3, 1, 1],
  [2, 6, 1, -3, 2],
  [-3, -9, -2, -9, 1],
  [-4, 8, -2, 1, 2],
] as const;
const readOff = "두 그래프 $A$, $B$에서 각각 $x$절편과 $y$절편을 읽는다";
const order =
  "이 네 수는 서로 다르고, 작은 것부터 늘어놓으면 두 그래프의 절편이 번갈아 나온다";
const ask = "가능한 자연수 $k$를 모두 구하고 그 이유를 설명하시오";

function make([m, c, a, b, d]: (typeof graphs)[number]): ReasoningCase {
  const x = -c / m,
    lo = Math.min(x, c),
    hi = Math.max(x, c);
  const moved = `${coefficient(d)}k${signed(b)}`;
  const bottom = Math.min(-a * lo, -a * hi),
    top = Math.max(-a * lo, -a * hi);
  function inside(l: number, h: number) {
    const left = (d > 0 ? l : h) - b,
      right = (d > 0 ? h : l) - b;
    const ks = [];
    for (let k = Math.max(1, Math.floor(left / d) + 1); k < right / d; k++)
      ks.push(k);
    return { bound: `${ratio(left, d)}<k<${ratio(right, d)}`, ks };
  }
  const yRange = inside(lo, hi),
    xRange = inside(bottom, top);
  const common = xRange.ks.filter((k) => yRange.ks.includes(k));
  const ends = sorted(
    [lo, hi, bottom, top]
      .map((v) => (v - b) / d)
      .filter((k) => Number.isInteger(k) && k > 0),
  );
  const accepted = (ks: number[]) =>
    ks.filter((k) => !common.includes(k) && !ends.includes(k));
  const xOnly = accepted(xRange.ks),
    yOnly = accepted(yRange.ks);
  const valid = sorted([...xOnly, ...yOnly]);
  const answer = integerAnswers(valid);
  const example = valid[0],
    v = b + d * example;
  const sequence = [lo, hi, v, -v / a]
    .sort((u, w) => u - w)
    .map((value) => (value === -v / a ? ratio(-v, a) : String(value)))
    .join("<");
  const divide =
    d < 0 ? `$${d}$로 나눌 때 부등호를 모두 뒤집으면` : `$${d}$로 나누면`;
  const steps = [
    `그래프 $A$에서 $x=0$일 때 $y=${c}$이고, $y=0$일 때 $x=${-c}\\div${factor(m)}=${x}$이다. 두 절편을 작은 순서로 쓰면 $${lo}<${hi}$이다.`,
    `절편이 번갈아 나오려면 $A$의 두 절편 사이에 $B$의 절편이 정확히 하나 있어야 한다. 나머지 하나는 $${lo}$보다 작거나 $${hi}$보다 커야 한다.`,
    `거꾸로 이 조건이면 작은 수부터 그래프의 이름을 적은 순서가 $A,B,A,B$ 또는 $B,A,B,A$가 된다. 따라서 어느 그래프의 절편이 먼저 나오는지 따로 정할 필요가 없다.`,
    `평행이동한 그래프 $B$의 $y$절편을 $v$라고 하면 $v=${moved}$이다. $x$절편을 $u$라고 하면 $${coefficient(a)}u+v=0$이므로 $v=${coefficient(-a)}u$이다.`,
    `$y$절편이 사이에 있는 조건은 $${lo}<${moved}<${hi}$이다. 각 변에서 $${b}$를 빼고 ${divide} $${yRange.bound}$이다. 자연수 후보는 ${list(yRange.ks)}이다.`,
    `$x$절편이 사이에 있으려면 $${lo}<u<${hi}$이다. 각 변에 $${-a}$를 곱하면 ${-a < 0 ? "부등호가 뒤집힌다" : "부등호의 방향이 그대로이다"}. $${-a}\\times${factor(lo)}=${-a * lo}$, $${-a}\\times${factor(hi)}=${-a * hi}$이므로 $${bottom}<v<${top}$이다.`,
    `따라서 $${bottom}<${moved}<${top}$에서 $${xRange.bound}$를 얻는다. 이때 자연수 후보는 ${list(xRange.ks)}이다.`,
    common.length
      ? `두 목록에 공통으로 있는 ${list(common)}에서는 $B$의 절편 두 개가 모두 사이에 있으므로 제외한다.`
      : "두 목록에는 공통인 수가 없으므로 두 절편이 모두 사이에 있는 경우는 없다.",
    `$B$의 어느 한 절편이 $A$의 절편과 같아지는 경우도 제외해야 한다. $v$가 ${list(sorted([lo, hi, bottom, top]))} 중 하나일 때이므로, 이 수들에서 $${b}$를 빼고 $${d}$로 나눈다.`,
    ends.length
      ? `그중 자연수인 ${list(ends)}는 어느 것도 답이 될 수 없다.`
      : "이렇게 얻은 값 중 자연수가 없으므로 끝에서 절편이 같은 경우는 없다.",
    `예를 들어 $k=${example}$이면 $v=${d}\\times${example}${signed(b)}=${v}$, $u=${v}\\div${factor(-a)}=${ratio(-v, a)}$이므로 실제로 $${sequence}$의 순서가 된다.`,
    `남은 후보는 한 절편만 사이에 있고 다른 절편은 두 끝을 제외한 바깥에 있다. 따라서 가능한 자연수 $k$는 ${answer}이다.`,
  ];
  return {
    parameters: { m, c, a, b, d },
    branch:
      xOnly.length && yOnly.length
        ? "어느 절편도 사이에 올 수 있음"
        : xOnly.length
          ? "가로축 절편만 사이에 옴"
          : "세로축 절편만 사이에 옴",
    content: `일차함수 $y=${coefficient(m)}x${signed(c)}$의 그래프를 $A$라 한다. 일차함수 $y=${coefficient(a)}x${signed(b)}$의 그래프를 ${d > 0 ? "위" : "아래"}로 $${coefficient(Math.abs(d))}k$만큼 평행이동한 그래프를 $B$라 한다. ${readOff}. ${order}. ${ask}.`,
    steps,
    answer,
    methods: [
      mark(
        `$A$의 두 절편 $${lo}$와 $${hi}$를 구하고 그 사이에 $B$의 절편이 정확히 하나만 있어야 하는 이유를 밝혔다.`,
        `$A$의 $x$절편 $${x}$와 $y$절편 $${c}$를 구했다.`,
        `가능한 두 순서 $A,B,A,B$와 $B,A,B,A$를 나누어 각각 네 수의 대소 관계를 적었다.`,
        `반드시 $A$의 절편이 가장 작아야 한다고 보았다.`,
      ),
      mark(
        `$B$의 $y$절편을 $${moved}$로 나타내고 $${yRange.bound}$에 맞는 자연수 ${list(yRange.ks)}를 구했다.`,
        `이동한 뒤 $x=0$에서 $y=${moved}$를 얻었다.`,
        `$${lo}$와 $${hi}$에서 각각 $${b}$를 뺀 값과 이동량 $${coefficient(d)}k$를 비교했다.`,
        `이동 방향을 바꾸어 $y$절편을 $${coefficient(-d)}k${signed(b)}$로 놓았다.`,
      ),
      mark(
        `$v=${coefficient(-a)}u$를 이용해 $${bottom}<v<${top}$을 얻고 $x$절편 쪽 후보 ${list(xRange.ks)}를 구했다.`,
        `$B$의 $x$절편 $u$에 대해 $${coefficient(a)}u+v=0$을 세웠다.`,
        `$y=0$을 대입해 $x$절편을 $k$의 식으로 직접 나타내고 $${lo}$와 $${hi}$ 사이에 놓았다.`,
        `$x$절편의 변화량도 $y$절편과 같이 $${coefficient(d)}k$라고 보았다.`,
      ),
      mark(
        `두 목록의 공통 후보와 끝에서 같은 값이 되는 후보를 확인해 가능한 경우를 $${valid.length}$가지로 정했다.`,
        `$k=${example}$에서 $${sequence}$처럼 절편이 번갈아 나옴을 확인했다.`,
        `후보마다 네 절편을 직접 계산해 작은 것부터 배열하고 중복과 순서를 점검했다.`,
        common.length
          ? `$k=${common[0]}$에서 두 절편 모두 사이에 있는데도 답에 넣었다.`
          : `$x$절편이 사이에 있는 $k=${xOnly[0]}$만 확인하고 $y$절편이 사이에 있는 $k=${yOnly[0]}$를 빠뜨렸다.`,
      ),
    ],
  };
}

export const alternatingIntercepts = advanced({
  id: "reasoning-m2-functions-alternating-intercepts",
  section: interceptSection,
  title: "두 그래프의 절편이 번갈아 나오는 이동",
  insight:
    "네 수를 모두 정렬하기 전에 한 그래프의 절편 사이에 다른 그래프의 절편이 몇 개 들어가는지 따진다. 끝에서 같은 절편이 되는 경우와 두 절편 모두 안에 있는 경우를 구별해야 한다.",
  cases: graphs.map(make),
  solve(content, figure) {
    const [[s, t], [u, w, dir, factor]] = read(
      content,
      figure,
      /일차함수 \$y=(-?[2-9]|-?)x([+-][1-9]\d?)\$의 그래프를 \$A\$라 한다/,
      /일차함수 \$y=(-?[2-9]|-?)x([+-][1-9]\d?)\$의 그래프를 (위|아래)로 \$([2-9]?)k\$만큼 평행이동한 그래프를 \$B\$라 한다/,
      readOff,
      order,
      ask,
    );
    const coeff = (x: string) => (x === "-" ? -1 : Number(x || 1));
    const m = coeff(s),
      c = Number(t),
      a = coeff(u),
      b = Number(w),
      d = coeff(factor) * (dir === "위" ? 1 : -1);
    // Outside |b+d*k| <= |a*c| both moving intercepts have magnitude
    // greater than |c|, so the fixed pair would be consecutive.
    const valid: number[] = [];
    const scale = Math.abs(m * a);
    for (let k = 1; k * Math.abs(d) <= Math.abs(b) + Math.abs(a * c); k++) {
      const v = b + d * k;
      const ranked = [
        [-c * (scale / m), 0],
        [c * scale, 0],
        [-v * (scale / a), 1],
        [v * scale, 1],
      ].sort(([x], [y]) => x - y);
      if (
        ranked.every(
          ([x, g], i) =>
            !i || (x !== ranked[i - 1][0] && g !== ranked[i - 1][1]),
        )
      )
        valid.push(k);
    }
    return integerAnswers(valid);
  },
});
