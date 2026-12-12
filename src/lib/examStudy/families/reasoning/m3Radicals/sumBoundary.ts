import { euroRo, waGwa } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import type { ReasoningCase } from "../types";
import { radicals, testRelation, type Relation } from "./shared";

// u = px + h, v = k - px. Each comparison has an unshifted,
// negatively shifted and positively shifted version.
const givens = [
  [1, 0, 15, "\\ge", 27],
  [2, 0, 29, "\\le", 49],
  [3, 0, 50, ">", 98],
  [3, 0, 60, "<", 96],
  [1, -1, 14, "\\ge", 25],
  [3, -2, 36, "\\le", 64],
  [1, -1, 12, ">", 18],
  [2, -4, 35, "<", 57],
  [2, 5, 36, "\\ge", 81],
  [3, 3, 48, "\\le", 75],
  [1, 7, 12, ">", 33],
  [3, 3, 32, "<", 62],
] as const;

function interval(lo: number, hi: number) {
  return lo === hi ? `$x=${lo}$` : `$${lo}\\le x\\le ${hi}$`;
}

function make([p, h, k, sign, t]: (typeof givens)[number]): ReasoningCase {
  const px = times(p, "x");
  const u = px + (h < 0 ? String(h) : h ? `+${h}` : "");
  const v = `${k}-${px}`;
  const sum = k + h,
    gap = t - sum;
  const lo = Math.ceil(-h / p),
    hi = Math.floor(k / p);
  const domain = interval(lo, hi);
  const middle = sign === ">" || sign === "\\ge";
  // The central band is where the original holds (>, ≥), or fails (<, ≤).
  const strict = sign === ">" || sign === "\\le";
  const bound = sum * sum - gap * gap;
  const limit = Math.floor(Math.sqrt(bound - Number(strict)));
  const left = k - h - limit,
    right = k - h + limit;
  const first = Math.ceil(left / (2 * p)),
    last = Math.floor(right / (2 * p));
  const band = interval(first, last);
  const outside = `${interval(lo, first - 1)} 또는 ${interval(last + 1, hi)}`;
  const answer = `원래 해는 ${middle ? band : outside}이고 잘못 바꾸면 ${middle ? "해가 없다" : domain + "의 정수가 모두 해가 된다"}`;
  const d = `${2 * p}x-${k - h}`;
  const compare = strict ? ">" : "\\ge";
  const reversed = strict ? "<" : "\\le";
  const ties = [first - 1, first, last, last + 1].filter(
    (x) => (2 * p * x + h - k) ** 2 === bound,
  );
  const check = (x: number) => {
    const a = p * x + h,
      b = k - p * x;
    const product = 4 * a * b;
    const op = product === gap ** 2 ? "=" : product > gap ** 2 ? ">" : "<";
    return `$x=${x}$이면 $(u,v)=(${a},${b})$이고 $4uv=4\\times ${a}\\times ${b}=${product}${op === "=" ? "" : op + gap ** 2}$이다.`;
  };
  const boundary = ties.length
    ? `$x=${ties.join(",")}$일 때는 양변이 같으므로 원래 부등식의 해에 ${sign.length > 1 ? "포함한다" : "포함하지 않는다"}.`
    : "경계에서 양변이 같아지는 정수는 없다.";
  return {
    parameters: { p, h, k, sign, t },
    branch: `${middle ? "가운데 구간" : "양 끝 구간"}에서 ${ties.length ? (sign.length > 1 ? "등호 포함" : "등호 제외") : "제곱수 사이"}`,
    content: `부등식 $${root(u)}+${root(v)}${sign}${root(t)}$의 정수 해를 모두 구하시오. 왼쪽 두 근호가 모두 실수인 범위에서 근호 안의 수끼리 먼저 더하고 근호를 씌우면 해가 어떻게 달라지는지 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 근호 안의 수를 $u=${u}$, $v=${v}$로 놓는다. $u\\ge 0$, $v\\ge 0$에서 $${-h}\\le ${px}\\le ${k}$이므로 정수의 범위는 ${domain}이다.`,
      `합 $u+v=${sum}$은 일정하다. 두 근호의 합도 일정한지 확인하기 위해 제곱하면 $(\\sqrt u+\\sqrt v)^2=u+\\sqrt{uv}+\\sqrt{uv}+v$이다. 따라서 왼쪽의 제곱은 $${sum}+2\\sqrt{uv}$이다.`,
      `잘못 바꾼 값은 $${root(sum)}$이다. $u,v$가 모두 양수이면 $2\\sqrt{uv}>0$이므로 실제 합이 더 크고, 하나가 $0$이면 두 값이 같다. $${sum}<${t}$이므로 바꾼 부등식은 ${domain}에서 ${middle ? "한 번도 성립하지 않는다" : "항상 성립한다"}.`,
      `원래 부등식의 양변은 음수가 아니므로 제곱해도 대소가 그대로이다. ${middle ? "부등식을 만족하는" : "먼저 부등식을 만족하지 않는"} 경우에는 $${sum}+2\\sqrt{uv}${compare} ${t}$이다. $${sum}$을 빼면 $2\\sqrt{uv}${compare} ${gap}$이고 양변을 다시 제곱하면 $4uv${compare} ${gap ** 2}$이다.`,
      `곱 대신 차를 쓰면 정수의 범위를 바로 구할 수 있다. 분배법칙으로 $(u+v)^2=u^2+2uv+v^2$이고 $(u-v)^2=u^2-2uv+v^2$이다. 두 식을 빼면 $4uv=${sum}^2-(u-v)^2$이다.`,
      `따라서 $(u-v)^2${reversed} ${sum ** 2}-${gap ** 2}=${bound}$이다. $u-v=${d}$는 정수이다. $${limit}^2=${limit ** 2}$, $${limit + 1}^2=${(limit + 1) ** 2}$이므로 $-${limit}\\le ${d}\\le ${limit}$이다.`,
      `각 변에 $${k - h}$을 더하면 $${left}\\le ${2 * p}x\\le ${right}$이다. $${2 * p}$로 나누어 정수만 남기면 ${band}이다. 그러므로 처음 범위에서 ${middle ? "이 구간을 택한다" : "이 구간을 빼면 " + outside + "만 남는다"}.`,
      `모든 제곱은 음수가 아닌 두 수를 비교한 것이므로 거꾸로도 성립한다. 경계 양쪽에서 처음 두 근호 안의 수로 확인한다. ${check(first - 1)} ${check(first)}`,
      `${check(last)} ${check(last + 1)} ${boundary}`,
      `실제로 $x=${first}$일 때 두 근호 안의 수는 $${p * first + h}$, $${k - p * first}$이다. 합의 제곱은 $${sum}+2${root((p * first + h) * (k - p * first))}${compare} ${t}$이지만 잘못 바꾼 값의 제곱은 $${sum}<${t}$이다.`,
      `따라서 ${answer}.`,
    ],
    methods: [
      {
        full: `${domain}을 구하고 합의 제곱에서 $2\\sqrt{uv}$를 빠뜨리면 해가 달라짐을 보였다.`,
        partial: `두 근호의 조건에서 $${-h}\\le ${px}\\le ${k}$를 얻었다.`,
        alternative: `큰 정사각형을 넓이의 합이 $${sum}$인 정사각형 둘과 넓이 $\\sqrt{uv}$인 직사각형 둘로 나누었다.`,
        error: `$x=${first}$에서도 두 양의 근호를 $${root(sum)}$${euroRo(sum)} 합쳤다.`,
      },
      {
        full: `$4uv${compare} ${gap ** 2}$에서 차의 제곱을 이용하여 ${band}을 얻었다.`,
        partial: `양변의 부호를 확인하여 $2\\sqrt{uv}${compare} ${gap}$까지 구했다.`,
        alternative: `$x=${lo}$부터 $${hi}$까지 두 근호 안의 수를 직접 곱해 네 배와 $${gap ** 2}$을 비교했다.`,
        error: `$2\\sqrt{uv}$에서 $2$를 제곱하지 않아 $2uv${compare} ${gap ** 2}$로 잘못 비교했다.`,
      },
      {
        full: `$${first}$${waGwa(first)} $${last}$ 양쪽을 확인하고 원래 해와 바꾼 뒤의 해를 구별했다.`,
        partial: `$x=${first}$에서 $4uv=${4 * (p * first + h) * (k - p * first)}$임을 확인했다.`,
        alternative: `$${d}$가 $${2 * p}$씩 증가하므로 양 끝에서 가운데까지 제곱의 변화를 추적했다.`,
        error: ties.length
          ? `$x=${ties[0]}$에서 등호가 성립하는데 해에 ${sign.length > 1 ? "넣지 않았다" : "넣었다"}.`
          : `$x=${last + 1}$에서 $4uv<${gap ** 2}$임을 놓쳐 경계를 한 칸 옮겼다.`,
      },
    ],
  };
}

export const sumBoundary = radicals({
  id: "reasoning-m3-sum-boundary",
  difficulty: "심화중",
  title: "두 근호를 잘못 합쳤을 때 달라지는 정수 해",
  insight:
    "근호 안의 합은 일정해도 곱은 바뀐다. 합을 제곱해 빠진 항을 찾아야 어느 정수에서 부등식의 참과 거짓이 뒤바뀌는지 결정할 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [scale, shift, cap, op, target] = read(
      content,
      figure,
      /^부등식 \$\\sqrt\{([2-9]?)x([+-][1-9]\d?)?\}\+\\sqrt\{([1-9]\d?)-\1x\}(<|>|\\le|\\ge)\\sqrt\{([1-9]\d?)\}\$의 정수 해를 모두 구하시오\. 왼쪽 두 근호가 모두 실수인 범위에서 근호 안의 수끼리 먼저 더하고 근호를 씌우면 해가 어떻게 달라지는지 그 이유를 설명하시오\.$/,
    );
    const p = Number(scale || 1),
      h = Number(shift || 0),
      k = Number(cap),
      t = Number(target);
    if (t <= k + h || k + h <= 0)
      throw Error("근호 안의 합과 기준값을 확인해야 합니다.");
    const all: number[] = [],
      found: number[] = [];
    // Move √u to the right. Since t>u+v, compare v to (√t-√u)²,
    // i.e. 2√(tu) to t+u-v. Both sides are nonnegative.
    for (let x = -99; x <= 99; x++) {
      const u = p * x + h,
        v = k - p * x;
      if (u < 0 || v < 0) continue;
      all.push(x);
      if (testRelation(4 * t * u, op as Relation, (t + u - v) ** 2))
        found.push(x);
    }
    if (!found.length || all.length === found.length)
      throw Error("참과 거짓이 나뉘지 않습니다.");
    const parts: string[] = [];
    for (let i = 0; i < found.length; i++) {
      const from = found[i];
      while (found[i + 1] === found[i] + 1) i++;
      parts.push(interval(from, found[i]));
    }
    const changed = testRelation(k + h, op as Relation, t)
      ? interval(all[0], all[all.length - 1]) + "의 정수가 모두 해가 된다"
      : "해가 없다";
    return `원래 해는 ${parts.join(" 또는 ")}이고 잘못 바꾸면 ${changed}`;
  },
});
