import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  inequalities,
  less,
  mark,
  read,
  signed,
} from "./common";

// The ends of x and y need not be attained together. One open end is
// enough to make an apparent equality impossible.
const tests = [
  [3, 6, "[]", 5, 4, "[]", 2, 4, 42, false],
  [4, 2, "(]", 2, 4, "[]", 1, 3, 22, false],
  [4, 2, "[]", 2, 4, "(]", 2, 5, 30, false],
  [3, 6, "[)", 6, 3, "[]", -3, 1, 51, false],
  [4, 2, "[]", 2, 4, "[)", -2, 3, 22, false],
  [3, 6, "()", 6, 3, "[]", -1, 3, 33, false],
  [3, 6, "(]", 6, 3, "[)", -4, -1, 54, false],
  [4, 2, "[)", 5, 6, "(]", 3, 5, 28, false],
  [4, 2, "[)", 2, 4, "[]", 1, 2, 32, false],
  [4, 2, "[]", 5, 4, "(]", -2, -1, 14, false],
  [3, 6, "[]", 5, 4, "[]", -3, 1, 44, true],
  [4, 2, "[]", 2, 4, "[]", -5, -2, 24, false],
] as const;

const ask = "정수 $k$의 범위를 구하고 그 이유를 설명하시오";

function make([
  p,
  q,
  h,
  r,
  s,
  j,
  a,
  b,
  c,
  weak,
]: (typeof tests)[number]): ReasoningCase {
  const relation = less(weak);
  const expr = `(k${signed(-a)})x+(k${signed(-b)})y`;
  const xRange = `-${p}${less(h[0] === "[")}x${less(h[1] === "]")}${q}`;
  const yRange = `-${r}${less(j[0] === "[")}y${less(j[1] === "]")}${s}`;
  function boundary(low: boolean) {
    const u = low ? -p : q,
      v = low ? -r : s;
    const openX = low ? h[0] === "(" : h[1] === ")",
      openY = low ? j[0] === "(" : j[1] === ")";
    const allowed = weak || openX || openY;
    const constant = -a * u - b * v;
    const k = (c - constant) / (u + v);
    const edge = k + (allowed ? 0 : low ? 1 : -1);
    const out = edge + (low ? -1 : 1);
    // Actual, interior counterexample whenever a printed end is missing.
    const x = u + (openX ? (low ? 0.5 : -0.5) : 0),
      y = v + (openY ? (low ? 0.5 : -0.5) : 0);
    const total = (edge - a) * u + (edge - b) * v,
      fail = (out - a) * x + (out - b) * y;
    if (
      !Number.isInteger(k) ||
      (low ? edge >= a : edge <= b) ||
      (weak ? fail <= c : fail < c)
    )
      throw Error("양 끝의 정수와 범위 안의 반례를 확인하세요.");
    const slope = low ? "<" : ">";
    const change = low ? "작아질수록" : "커질수록";
    const limit = low ? "작은" : "큰";
    const strict = openX || openY;
    const direction = low
      ? "음수를 곱하면 부등호가 뒤집히므로"
      : "양수를 곱하면 부등호가 그대로이므로";
    const first = `${coefficient(edge - a)}x${less(!openX)}${edge - a}\\times${factor(u)}=${(edge - a) * u}`;
    const second = `${coefficient(edge - b)}y${less(!openY)}${edge - b}\\times${factor(v)}=${(edge - b) * v}`;
    const expansion = `${u + v}k${signed(constant)}`;
    return {
      edge,
      out,
      allowed,
      u,
      v,
      x,
      y,
      k,
      fail,
      total,
      expansion,
      steps: [
        `$k$가 ${low ? "$" + a + "$보다 작으면 두 계수가 모두 음수이므로" : "$" + b + "$보다 크면 두 계수가 모두 양수이므로"} $x$, $y$가 각각 ${change} 좌변은 커진다. 두 범위의 ${limit} 끝 $${u}$, $${v}$를 식에 넣은 값은 $(k${signed(-a)})\\times${factor(u)}+(k${signed(-b)})\\times${factor(v)}=${expansion}$이다. ${strict ? "이 두 끝을 동시에 택할 수는 없으므로 이 값은 비교의 기준으로만 쓴다." : "이 두 끝은 실제로 함께 택할 수 있다."}`,
        `$${expansion}=${c}$를 풀면 $${u + v}k=${c}-${factor(constant)}=${c - constant}$이므로 $k=${c - constant}\\div${factor(u + v)}=${k}$이다. ${allowed ? (weak ? "같아도 되므로 이 정수부터 확인한다." : `$${openX ? "x" : "y"}=${openX ? u : v}$가 허용되지 않아 두 끝에서의 등호가 실제로는 성립하지 않는다.`) : `$k=${k}$이면 $(x,y)=(${u},${v})$에서 좌변이 $${c}$가 되어 조건에 어긋난다. 따라서 이웃한 정수 $${edge}$를 확인한다.`}`,
        `$k=${edge}$이면 두 계수는 $${edge}-${factor(a)}=${edge - a}$, $${edge}-${factor(b)}=${edge - b}$이다. ${direction} $${first}$, $${second}$이다. 더하면 좌변은 $${(edge - a) * u}+${(edge - b) * v}=${total}$${strict ? "보다 작다" : " 이하이다"}. ${total < c ? `$${total}<${c}$이므로` : strict ? "실제로는 등호가 불가능하므로" : "등호도 허용되므로"} 주어진 부등식을 만족한다.`,
        `범위 안의 $(x,y)=(${x},${y})$에서 $k=${out}$이면 좌변은 $${out - a}\\times${factor(x)}+${factor(out - b)}\\times${factor(y)}=${fail}$이다. ${fail === c ? "등호가 허용되지 않으므로" : `$${fail}>${c}$이므로`} 조건을 어긴다. 같은 두 수에서 $x+y=${x}+${factor(y)}=${x + y}${slope}0$이므로 $k$가 더 ${change} 좌변은 더 커진다. 따라서 $k${low ? "\\le " : "\\ge "}${out}$은 모두 제외된다.`,
      ],
    };
  }
  const lo = boundary(true),
    hi = boundary(false);
  const answer = `$${lo.edge}\\le k\\le ${hi.edge}$인 모든 정수`;
  return {
    parameters: { p, q, h, r, s, j, a, b, c, weak },
    branch:
      lo.allowed && hi.allowed
        ? "두 기준값 모두 허용"
        : lo.allowed
          ? "작은 기준값만 허용"
          : hi.allowed
            ? "큰 기준값만 허용"
            : "두 기준값 모두 제외",
    content: `두 수 $x$, $y$의 범위는 $${xRange}$, $${yRange}$이다. 이 범위에서 $x$, $y$를 어떻게 택하더라도 $${expr}${relation}${c}$이다. ${ask}.`,
    answer,
    steps: [
      `좌변을 전개하면 $k(x+y)${a < 0 ? "+" : ""}${coefficient(-a)}x${b < 0 ? "+" : ""}${coefficient(-b)}y$이다. $x+y$의 부호에 따라 $k$가 커질 때 좌변이 커지기도 하고 작아지기도 한다. 그러므로 가능한 $k$의 양 끝을 각각 정한 뒤 그 사이도 확인해야 한다.`,
      ...lo.steps,
      ...hi.steps,
      `이제 $${lo.edge}\\le k\\le ${hi.edge}$인 정수와 주어진 범위 안의 임의의 $x$, $y$를 택한다. $x+y\\ge 0$이면 $k(x+y)\\le ${coefficient(hi.edge)}(x+y)$이므로 좌변은 $k=${hi.edge}$일 때보다 크지 않다. $x+y<0$이면 $k\\ge ${lo.edge}$에 음수 $x+y$를 곱하여 $k(x+y)\\le ${coefficient(lo.edge)}(x+y)$를 얻는다. 이때는 $k=${lo.edge}$일 때보다 크지 않다.`,
      `두 끝에서는 이미 모든 $x$, $y$에 대해 원래 부등식이 성립함을 확인했다. 사이의 정수도 빠짐없이 가능하고 바깥의 정수는 모두 제외되므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `작은 두 끝의 값 $${lo.expansion}$에서 $k=${lo.k}$를 찾고 등호의 가능성을 확인해 $k=${lo.edge}$에서 항상 성립함을 보였다.`,
        `$k<${a}$에서 음수인 두 계수의 부호를 반영해 $x$, $y$의 작은 끝을 비교했다.`,
        `$x+${p}$, $y+${r}$가 음수가 아닌 점을 이용해 $k=${lo.edge}$에서 두 끝의 값 $${lo.total}$과 실제 값의 차를 조사했다.`,
        `$k=${lo.edge}$에서 $x$의 계수가 $${lo.edge - a}$인데도 $x=${q}$인 쪽을 가장 불리하다고 판단했다.`,
      ),
      mark(
        `큰 두 끝에서 $${hi.expansion}$을 얻고 $k=${hi.edge}$에서 좌변을 $${hi.total}$과 비교하여 등호도 확인했다.`,
        `$k>${b}$에서 $x$, $y$의 큰 끝으로 $k=${hi.k}$를 계산했다.`,
        `$${q}-x$, $${s}-y$가 각각 $0$이 될 수 있는지 조사해 $k=${hi.edge}$에서 좌변을 제한했다.`,
        `$k=${hi.k}$에서 두 끝의 값이 $${c}$라는 사실만 보고 이 두 끝을 동시에 고를 수 있는지와 부등호를 확인하지 않았다.`,
      ),
      mark(
        `$k=${lo.out}$와 $k=${hi.out}$의 반례를 제시하고 바깥의 정수도 같은 반례로 배제한 뒤 $x+y$의 부호로 사이의 정수를 모두 확인했다.`,
        `$(x,y)=(${lo.x},${lo.y})$에서 $k=${lo.out}$이 불가능함을 확인했다.`,
        `고정한 $x$, $y$에서 주어진 부등식을 $k$에 대해 직접 풀어 $${lo.edge}$과 $${hi.edge}$를 모두 포함하면 그 사이도 포함함을 보이고 두 이웃 정수에서 반례를 들었다.`,
        `$x+y=${lo.x + lo.y}$일 때도 $k$를 줄이면 좌변이 작아진다고 보았다.`,
      ),
    ],
  };
}

export const universal = advanced({
  id: "reasoning-m2-reach-universal",
  section: inequalities,
  title: "항상 성립하는 부등식",
  insight:
    "끝의 수를 실제로 넣을 수 있는지에 따라 등호가 달라진다. 범위 안의 반례로 바깥 정수를 제외한 뒤에는 두 수의 합이 어느 부호이든 남은 정수에서 항상 성립함을 보여야 한다.",
  cases: tests.map(make),
  solve(content, figure) {
    const [limits, [sa, sb, op, cost]] = read(
      content,
      figure,
      /두 수 \$x\$, \$y\$의 범위는 \$-([2-9])(<|\\le )x(<|\\le )([2-9])\$, \$-([2-9])(<|\\le )y(<|\\le )([2-9])\$이다/,
      /이 범위에서 \$x\$, \$y\$를 어떻게 택하더라도 \$\(k([+-][1-9])\)x\+\(k([+-][1-9])\)y(<|\\le )([1-9]\d?)\$이다/,
      ask,
    );
    const [p, l, h, q, r, j, g, s] = limits;
    const a = Number(sa),
      b = Number(sb),
      c = Number(cost);
    const valid: number[] = [];
    // Both (1,1) and (-1,-1) belong to every permissible input, hence
    // |2k+a+b| <= c. For each k test all four limiting pairs. A zero
    // coefficient permits equality at an interior value of that variable.
    for (let k = -c - 10; k <= c + 10; k++) {
      const dx = k + a,
        dy = k + b;
      let ok = true;
      for (const x of [-Number(p), Number(q)])
        for (const y of [-Number(r), Number(s)]) {
          const value = dx * x + dy * y;
          const attainable =
            (!dx || (x < 0 ? l : h) !== "<") &&
            (!dy || (y < 0 ? j : g) !== "<");
          if (value > c || (value === c && op === "<" && attainable))
            ok = false;
        }
      if (ok) valid.push(k);
    }
    if (!valid.length) throw Error("조건을 만족하는 정수가 없습니다.");
    return `$${valid[0]}\\le k\\le ${valid.at(-1)}$인 모든 정수`;
  },
});
