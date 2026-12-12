import type { ReasoningCase } from "../types";
import { algebra, list, mark, read } from "./shared";

const leading = "$x^2$의 계수";
const difference = "$x^2$의 계수와 상수항의 차의 절댓값";
const givens = [
  [18, 11, leading],
  [24, 14, leading],
  [26, 17, difference],
  [23, 15, leading],
  [29, 18, difference],
  [32, 20, leading],
  [35, 22, difference],
  [33, 23, difference],
  [27, 11, difference],
  [31, 12, leading],
  [36, 15, leading],
  [38, 14, difference],
  [41, 15, leading],
  [43, 18, difference],
  [51, 19, difference],
  [52, 17, leading],
] as const;

function make([sum, limit, goal]: (typeof givens)[number]): ReasoningCase {
  const remainder = sum - limit;
  const r = Math.min(remainder - 3, limit - 1);
  const small = remainder - r;
  const p = Math.floor((small - 1) / 2),
    q = small - p;
  const best = p * q + r * limit;
  const values =
    goal === leading
      ? [p * r, p * limit, q * r, q * limit]
      : [q * limit - p * r, Math.abs(q * r - p * limit)];
  const results = list([...new Set(values)].sort((a, b) => a - b));
  const answer = `최댓값은 $${best}$, 가능한 값은 ${results}`;
  return {
    parameters: { sum, limit, goal },
    branch:
      r < limit - 1
        ? "작은 두 수가 먼저 정해짐"
        : small % 2
          ? "큰 두 수와 홀수인 나머지 합"
          : "큰 두 수와 짝수인 나머지 합",
    content: `서로 다른 네 자연수 $a,b,c,d$의 합은 $${sum}$이고 가장 큰 수는 $${limit}$이다. $(ax+b)(cx+d)$를 전개할 때 $x$의 계수의 최댓값을 구하시오. 그때 ${goal}${goal === leading ? "로" : "으로"} 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `전개식은 $acx^2+(ad+bc)x+bd$이다. 일차항의 계수는 네 수를 두 쌍으로 나누어 각 쌍의 곱을 더한 값이다. 먼저 같은 네 수에서 어떤 짝이 가장 큰 값을 주는지 비교한다.`,
      `네 수를 $p<q<r<${limit}$의 순서로 쓰면 가장 큰 수의 짝은 세 가지이다. $s=pq+${limit}r$로 놓고 나머지 두 경우의 값을 각각 뺀다.`,
      `$s-(pr+${limit}q)=(r-q)(${limit}-p)>0$이고 $s-(qr+${limit}p)=(r-p)(${limit}-q)>0$이다. 각각 두 인수가 모두 양수이므로 가장 큰 두 수를 반드시 한 쌍으로 묶어야 한다.`,
      `$p+q+r=${sum}-${limit}=${remainder}$이다. $p+q\\ge 1+2=3$이므로 $r\\le ${remainder}-3=${remainder - 3}$이고, 서로 다르므로 $r\\le ${limit - 1}$도 성립한다.`,
      `$r$가 두 한계보다 모두 작으면 $p+q>3$이고 $r+1<${limit}$이다. $p>1$이면 $p$를 $1$ 줄이고 $r$를 $1$ 늘린다. 순서와 합은 그대로이고 $pq$는 $q$만큼 줄고 $${limit}r$의 값은 $${limit}$만큼 늘어 $s$는 $${limit}-q>0$만큼 커진다.`,
      `$p=1$이면 $q>2$이므로 대신 $q$를 $1$ 줄이고 $r$를 $1$ 늘릴 수 있다. 이때도 $s$는 $${limit}-1=${limit - 1}$만큼 커진다. 따라서 최댓값을 얻으려면 $r=${r}$이어야 한다.`,
      small === 3
        ? `남은 합은 $p+q=${remainder}-${r}=3$이다. 서로 다른 자연수이므로 $p=1$, $q=2$로 정해진다.`
        : `이제 $p+q=${remainder}-${r}=${small}$이다. $q-p\\ge 3$이면 두 수를 $p+1$, $q-1$로 바꾸어도 순서가 유지된다. 곱은 $(p+1)(q-1)-pq=q-p-1>0$만큼 커진다.`,
      ...(small > 3
        ? [
            `따라서 차는 $1$ 또는 $2$이다. 합과 차를 더하면 $2q$이므로 합이 ${small % 2 ? "홀수" : "짝수"}인 지금은 $q-p=${q - p}$이다. $q=(${small}+${q - p})\\div 2=${q}$, $p=${small}-${q}=${p}$이다.`,
          ]
        : []),
      `실제로 $${p}<${q}<${r}<${limit}$이고 $${p}+${q}+${r}+${limit}=${sum}$이다. $(a,b,c,d)=(${p},${limit},${r},${q})$일 때 $ad+bc=${p * q}+${limit * r}=${best}$이므로 이 값이 최대이다.`,
      `$a,d$를 작은 두 수로 정해도 된다. 두 괄호를 맞바꾸면 $ad$와 $bc$가 서로 바뀌고 전개식은 그대로이기 때문이다. $a$와 $c$를 각 쌍에서 하나씩 고르면 남은 두 수가 각각 $d$와 $b$가 된다.`,
      `따라서 순서를 무시한 $ac,bd$의 짝은 $(${p}\\times ${r},${q}\\times ${limit})=(${p * r},${q * limit})$ 또는 $(${p}\\times ${limit},${q}\\times ${r})=(${p * limit},${q * r})$이다. ${goal === leading ? `각 짝에서 각 쌍 안에서 두 수를 동시에 맞바꾸면 두 값 모두 $ac$가 된다.${p * limit === q * r ? ` 겹치는 $${p * limit}$는 한 번만 센다.` : ""}` : `차의 절댓값은 각각 $|${p * r}-${q * limit}|=${values[0]}$, $|${p * limit}-${q * r}|=${values[1]}$이다.`}`,
      `따라서 일차항의 계수의 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${limit}$의 세 짝을 비교해 가장 큰 값이 $pq+${limit}r$임을 보였다.`,
        `전개하여 $ad+bc$를 구했다.`,
        `작은 수와 큰 수가 섞인 쌍에서 두 수를 바꿀 때의 이득을 계산했다.`,
        `$${limit}$에 가장 작은 수를 곱하는 배치가 유리하다고 보았다.`,
      ),
      mark(
        `합 $${remainder}$와 서로 다른 조건을 지키며 $r$를 늘릴 수 있는지 증명했다.`,
        `$r\\le ${remainder - 3}$과 $r\\le ${limit - 1}$을 얻었다.`,
        `각 $r$에서 두 작은 수의 곱의 최댓값을 구해 $${limit}r$에 더한 값을 비교했다.`,
        `$r=${r + 1}$도 가능하다고 보아 ${r === limit - 1 ? `$${limit}$을 두 번 사용했다` : `작은 두 수의 합을 $2$로 정했다`}.`,
      ),
      mark(
        `$p+q=${small}$에서 $(${p},${q})$만 최댓값 $${best}$을 만듦을 보였다.`,
        `$${p},${q},${r},${limit}$의 합을 확인했다.`,
        `$4pq=(p+q)^2-(q-p)^2$에서 가능한 최소 차 $${q - p}$를 구했다.`,
        `두 작은 수의 곱을 키우려고 $p=q$를 허용했다.`,
      ),
      mark(
        `$ac$와 $bd$를 함께 구해 ${results}을 빠짐없이 얻었다.`,
        `$ac=${p * r}$인 실제 배치를 만들었다.`,
        `$ad=${p * q}$, $bc=${r * limit}$인 두 쌍에서 순서를 바꾸어 직접 전개했다.`,
        `최댓값을 만들 때 $ac=${p * q}$도 가능하다고 보았다.`,
      ),
    ],
  };
}

export const largestCoefficient = algebra({
  id: "reasoning-m3-reach-largest-coefficient",
  section: "다항식의 곱셈",
  title: "네 자연수로 만든 곱에서 가장 큰 일차항의 계수",
  difficulty: "심화상",
  insight:
    "같은 네 수를 곱할 때의 짝을 먼저 비교하고, 합과 순서를 유지하며 수를 바꾸어 더 큰 값이 나오는 경우를 제외한 뒤 남은 계수의 조합까지 복원해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [s, l, goal] = read(
      content,
      figure,
      /^서로 다른 네 자연수 \$a,b,c,d\$의 합은 \$([1-9]\d?)\$이고 가장 큰 수는 \$([1-9]\d?)\$이다\. \$\(ax\+b\)\(cx\+d\)\$를 전개할 때 \$x\$의 계수의 최댓값을 구하시오\. 그때 (\$x\^2\$의 계수|\$x\^2\$의 계수와 상수항의 차의 절댓값)(?:으로|로) 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const limit = +l;
    if (
      limit > 40 ||
      content.includes("계수으로") ||
      content.includes("절댓값로")
    )
      throw Error("조건의 범위나 조사를 확인해야 합니다.");
    // Exhaust ordered coefficients. For each product extract the three
    // coefficients by evaluation at 0, 1 and -1, including either pairing.
    let max = -1;
    const ends = new Set<number>();
    for (let a = 1; a <= limit; a++)
      for (let b = 1; b <= limit; b++)
        for (let c = 1; c <= limit; c++) {
          const d = +s - a - b - c;
          if (
            d < 1 ||
            Math.max(a, b, c, d) !== limit ||
            new Set([a, b, c, d]).size !== 4
          )
            continue;
          const y = (x: number) => (a * x + b) * (c * x + d);
          const linear = (y(1) - y(-1)) / 2;
          if (linear < max) continue;
          if (linear > max) ends.clear();
          max = linear;
          const quadratic = y(1) - linear - y(0);
          ends.add(goal === leading ? quadratic : Math.abs(quadratic - y(0)));
        }
    if (!ends.size) throw Error("서로 다른 네 자연수가 없습니다.");
    return `최댓값은 $${max}$, 가능한 값은 ${list([...ends].sort((a, b) => a - b))}`;
  },
});
