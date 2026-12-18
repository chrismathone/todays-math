import type { ReasoningCase, ReasoningFamily } from "../types";
import { mark, middleTwo, minus, need, plus, tex } from "./common";

/**
 * J20201 부등식 · 심화중. Two variables with independent ranges. The range of
 * px - qy needs a sign flip for -q and crossed endpoints (x smallest with y
 * largest), and each end is included only when both chosen ends are.
 */
interface Ranges {
  xl: number;
  xlIn: boolean;
  xr: number;
  xrIn: boolean;
  yl: number;
  ylIn: boolean;
  yr: number;
  yrIn: boolean;
  p: number;
  q: number;
}

const le = (inclusive: boolean) => (inclusive ? "\\le " : "<");
const ge = (inclusive: boolean) => (inclusive ? "\\ge " : ">");
const xRange = (r: Ranges) => `${r.xl}${le(r.xlIn)}x${le(r.xrIn)}${r.xr}`;
const yRange = (r: Ranges) => `${r.yl}${le(r.ylIn)}y${le(r.yrIn)}${r.yr}`;
const expression = (r: Ranges) => `${r.p}x-${r.q}y`;

function prompt(r: Ranges) {
  return tex`두 수 $x$, $y$의 범위가 각각 $${xRange(r)}$, $${yRange(r)}$이다. $A=${expression(r)}$일 때, $A$의 값의 범위를 구하고 $A$가 가질 수 있는 값 중 정수의 개수를 구하시오. 범위의 양 끝값이 어떤 $x$, $y$의 값에서 정해지는지와 양 끝값이 범위에 포함되는지를 근거와 함께 쓰시오.`;
}

function outcome(r: Ranges) {
  const lo = r.p * r.xl - r.q * r.yr;
  const hi = r.p * r.xr - r.q * r.yl;
  const loIn = r.xlIn && r.yrIn;
  const hiIn = r.xrIn && r.ylIn;
  const first = loIn ? lo : lo + 1;
  const last = hiIn ? hi : hi - 1;
  return { lo, hi, loIn, hiIn, first, last, count: last - first + 1 };
}

const rangeOfA = (r: Ranges) => {
  const o = outcome(r);
  return `${o.lo}${le(o.loIn)}A${le(o.hiIn)}${o.hi}`;
};
const scaledX = (r: Ranges) =>
  `${r.p * r.xl}${le(r.xlIn)}${r.p}x${le(r.xrIn)}${r.p * r.xr}`;
const scaledY = (r: Ranges) =>
  `${-r.q * r.yr}${le(r.yrIn)}-${r.q}y${le(r.ylIn)}${-r.q * r.yl}`;
const lowSum = (r: Ranges) =>
  `${plus(r.p * r.xl, -r.q * r.yr)}=${outcome(r).lo}`;
const highSum = (r: Ranges) =>
  `${plus(r.p * r.xr, -r.q * r.yl)}=${outcome(r).hi}`;
const countLine = (r: Ranges) => {
  const o = outcome(r);
  return `${minus(o.last, o.first)}+1=${o.count}`;
};

function answerOf(r: Ranges) {
  return tex`$A$의 값의 범위는 $${rangeOfA(r)}$이고, $A$가 가질 수 있는 정수는 $${outcome(r).count}$개이다.`;
}

function endSentence(r: Ranges, side: "low" | "high"): string {
  const o = outcome(r);
  const xEnd = side === "low" ? r.xl : r.xr;
  const xIn = side === "low" ? r.xlIn : r.xrIn;
  const yEnd = side === "low" ? r.yr : r.yl;
  const yIn = side === "low" ? r.yrIn : r.ylIn;
  const value = side === "low" ? o.lo : o.hi;
  const sum = side === "low" ? lowSum(r) : highSum(r);
  const most = side === "low" ? "가장 작을" : "가장 클";
  const becomes = side === "low" ? "가장 작아지는데" : "가장 커지는데";
  const xWord = side === "low" ? "가장 작은" : "가장 큰";
  const yWord = side === "low" ? "가장 큰" : "가장 작은";
  const head = tex`$A=${r.p}x+(-${r.q}y)$는 $${r.p}x$와 $-${r.q}y$가 모두 ${most} 때 ${becomes}, $-${r.q}y$는 $y$가 클수록 작아지므로 $x$의 ${xWord} 쪽과 $y$의 ${yWord} 쪽을 엇갈려 짝지어야 한다. 그 끝값은 $${sum}$이다.`;
  if (xIn && yIn)
    return (
      head +
      tex` $x=${xEnd}$와 $y=${yEnd}$는 모두 주어진 범위에 들어 있으므로 $A=${value}$인 경우가 실제로 있고, $${value}$는 범위에 포함된다.`
    );
  const missing = !xIn
    ? tex`$x=${xEnd}$는 주어진 범위에 들지 않으므로`
    : tex`$y=${yEnd}$는 주어진 범위에 들지 않으므로`;
  const both = !xIn && !yIn ? tex` $y=${yEnd}$도 마찬가지이다.` : "";
  return (
    head +
    tex` 그런데 ${missing} $A$는 $${value}$에 얼마든지 가까워질 수 있어도 $${value}$와 같아질 수는 없다.${both} 따라서 $${value}$는 범위에 포함되지 않는다.`
  );
}

function rangeCase(r: Ranges): ReasoningCase {
  const o = outcome(r);
  const answer = answerOf(r);
  const scaleX = tex`부등식의 양변에 같은 양수를 곱해도 부등호의 방향은 바뀌지 않으므로 $${xRange(r)}$의 각 변에 $${r.p}$를 곱하면 $${scaledX(r)}$이다.`;
  const scaleY = tex`음수를 곱하면 부등호의 방향이 바뀌므로 $${yRange(r)}$의 각 변에 $-${r.q}$를 곱하면 $${-r.q * r.yl}${ge(r.ylIn)}-${r.q}y${ge(r.yrIn)}${-r.q * r.yr}$이고, 작은 쪽부터 다시 쓰면 $${scaledY(r)}$이다.`;
  const range = tex`$x$와 $y$는 각자의 범위 안에서 끊김 없이 움직일 수 있으므로 $A$는 두 끝값 사이의 값을 빠짐없이 가진다. 따라서 $A$의 값의 범위는 $${rangeOfA(r)}$이다.`;
  const lowWhy = o.loIn
    ? tex`$${o.lo}$는 포함되므로 가장 작은 정수는 $${o.first}$이고`
    : tex`$${o.lo}$는 포함되지 않으므로 가장 작은 정수는 $${o.first}$이고`;
  const highWhy = o.hiIn
    ? tex`$${o.hi}$는 포함되므로 가장 큰 정수는 $${o.last}$이다.`
    : tex`$${o.hi}$는 포함되지 않으므로 가장 큰 정수는 $${o.last}$이다.`;
  const count = tex`${lowWhy}, ${highWhy} $${o.first}$부터 $${o.last}$까지의 정수를 모두 세면 $${countLine(r)}$이므로 $A$가 가질 수 있는 정수는 $${o.count}$개이다.`;
  const branch =
    o.loIn && o.hiIn
      ? "양 끝값 모두 포함"
      : o.loIn
        ? "작은 끝값만 포함"
        : o.hiIn
          ? "큰 끝값만 포함"
          : "양 끝값 모두 제외";
  return {
    parameters: { ...r },
    branch,
    content: prompt(r),
    answer,
    steps: [
      scaleX,
      scaleY,
      endSentence(r, "low"),
      endSentence(r, "high"),
      range,
      count,
    ],
    methods: [
      mark(
        tex`$x$의 범위에 양수 $${r.p}$를 곱해 $${scaledX(r)}$를 얻고, $y$의 범위에 음수 $-${r.q}$를 곱하면서 부등호의 방향을 바꾸어 $${scaledY(r)}$를 얻는다.`,
        "두 범위 가운데 하나만 바르게 바꾸었거나, 음수를 곱할 때 부등호의 방향을 바꾸었지만 끝값의 등호를 잘못 옮겼다.",
        "$-y$의 범위를 먼저 구한 뒤 양수를 곱해도 같은 범위를 얻으므로 인정한다.",
        "음수를 곱할 때 부등호의 방향을 그대로 두어 끝값의 크기 순서를 뒤집지 않았다.",
      ),
      mark(
        tex`가장 작은 값은 $x$의 작은 쪽과 $y$의 큰 쪽을 짝지은 $${lowSum(r)}$이고, 가장 큰 값은 $x$의 큰 쪽과 $y$의 작은 쪽을 짝지은 $${highSum(r)}$임을 밝힌다.`,
        "두 끝값 가운데 하나만 바르게 엇갈려 짝지었거나 짝은 옳지만 계산에서 부호를 하나 틀렸다.",
        "네 끝값의 짝을 모두 넣어 보고 가장 작은 값과 가장 큰 값을 고르는 풀이도 인정한다.",
        "범위의 끝값끼리 그대로 빼서 작은 값끼리, 큰 값끼리 짝지었다.",
      ),
      mark(
        tex`끝값에 쓰인 $x$, $y$의 값이 범위에 드는지로 포함 여부를 판단하여 $${rangeOfA(r)}$를 쓰고, 정수를 $${countLine(r)}$로 센다.`,
        "범위는 바르게 썼으나 끝값의 포함 여부를 하나 틀렸거나 정수를 세는 과정에서 한쪽 끝을 하나 더하거나 빠뜨렸다.",
        "범위에 드는 정수를 하나하나 나열하여 개수를 세어도 인정한다.",
        "등호가 없는 쪽의 끝값도 범위에 넣어 정수를 하나 더 셌다.",
      ),
    ],
  };
}

const editions: Ranges[] = [
  {
    xl: -2,
    xlIn: true,
    xr: 3,
    xrIn: false,
    yl: 1,
    ylIn: false,
    yr: 4,
    yrIn: true,
    p: 2,
    q: 3,
  },
  {
    xl: -1,
    xlIn: false,
    xr: 4,
    xrIn: true,
    yl: -2,
    ylIn: true,
    yr: 1,
    yrIn: false,
    p: 3,
    q: 2,
  },
  {
    xl: -3,
    xlIn: true,
    xr: 2,
    xrIn: true,
    yl: 2,
    ylIn: true,
    yr: 5,
    yrIn: true,
    p: 2,
    q: 5,
  },
  {
    xl: 1,
    xlIn: false,
    xr: 5,
    xrIn: false,
    yl: -3,
    ylIn: false,
    yr: 2,
    yrIn: false,
    p: 4,
    q: 3,
  },
  {
    xl: -4,
    xlIn: true,
    xr: 1,
    xrIn: false,
    yl: -1,
    ylIn: true,
    yr: 3,
    yrIn: false,
    p: 2,
    q: 5,
  },
  {
    xl: -2,
    xlIn: false,
    xr: 3,
    xrIn: true,
    yl: -1,
    ylIn: true,
    yr: 3,
    yrIn: true,
    p: 3,
    q: 4,
  },
];

const pattern =
  /^두 수 \$x\$, \$y\$의 범위가 각각 \$(-?\d+)(\\le |<)x(\\le |<)(-?\d+)\$, \$(-?\d+)(\\le |<)y(\\le |<)(-?\d+)\$이다\. \$A=(\d+)x-(\d+)y\$일 때, /;

function read(content: string): Ranges {
  const g = pattern.exec(content);
  need(g, "발문의 범위를 읽을 수 없습니다.");
  const r: Ranges = {
    xl: Number(g[1]),
    xlIn: g[2] === "\\le ",
    xrIn: g[3] === "\\le ",
    xr: Number(g[4]),
    yl: Number(g[5]),
    ylIn: g[6] === "\\le ",
    yrIn: g[7] === "\\le ",
    yr: Number(g[8]),
    p: Number(g[9]),
    q: Number(g[10]),
  };
  need(
    r.xl < r.xr && r.yl < r.yr && r.p >= 2 && r.q >= 2 && r.p <= 9 && r.q <= 9,
    "범위 또는 계수가 올바르지 않습니다.",
  );
  need(prompt(r) === content, "발문의 조건이 완전하지 않습니다.");
  return r;
}

export const crossedEndsRange: ReasoningFamily = {
  ...middleTwo,
  section: "부등식",
  difficulty: "심화중",
  id: "reasoning-m2-claude-sub-other-20261218-inequality-crossed-ends",
  title: "두 수의 범위에서 엇갈린 끝값으로 일차식의 범위와 정수 개수 정하기",
  insight:
    "두 수의 범위가 따로 주어지면 $A=px-qy$의 끝값은 같은 쪽 끝값끼리가 아니라 $x$의 한쪽 끝과 $y$의 반대쪽 끝을 엇갈려 짝지어야 정해진다. 음수를 곱할 때 부등호의 방향이 바뀌는 성질과, 끝값을 만드는 두 값이 모두 범위에 들어야 그 끝값이 포함된다는 판단을 함께 써야 정수의 개수를 바르게 셀 수 있다.",
  prerequisites: ["m1-02-02-c2", "m1-02-02-c6"],
  cases: editions.map(rangeCase),
  solve(content, figure) {
    need(figure === undefined, "그림이 없는 문항입니다.");
    const r = read(content);
    // Independent route: evaluate the four corner pairs and keep the extreme
    // values, then count integers by scanning instead of using a formula.
    const corners = [
      [r.xl, r.xlIn, r.yl, r.ylIn],
      [r.xl, r.xlIn, r.yr, r.yrIn],
      [r.xr, r.xrIn, r.yl, r.ylIn],
      [r.xr, r.xrIn, r.yr, r.yrIn],
    ] as const;
    const values = corners.map(([x, xi, y, yi]) => ({
      v: r.p * x - r.q * y,
      inc: xi && yi,
    }));
    const lo = Math.min(...values.map((c) => c.v));
    const hi = Math.max(...values.map((c) => c.v));
    const loIn = values.some((c) => c.v === lo && c.inc);
    const hiIn = values.some((c) => c.v === hi && c.inc);
    let count = 0;
    for (let n = lo - 1; n <= hi + 1; n++)
      if ((n > lo || (n === lo && loIn)) && (n < hi || (n === hi && hiIn)))
        count++;
    return tex`$A$의 값의 범위는 $${lo}${le(loIn)}A${le(hiIn)}${hi}$이고, $A$가 가질 수 있는 정수는 $${count}$개이다.`;
  },
  methodEvidence(content) {
    const r = read(content);
    return [
      [scaledX(r), scaledY(r)],
      [lowSum(r), highSum(r)],
      [rangeOfA(r), countLine(r)],
    ];
  },
};
