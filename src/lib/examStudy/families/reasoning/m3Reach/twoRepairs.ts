import type { ReasoningCase } from "../types";
import { algebra, mark, operand, pairs, read } from "./shared";

const givens = [
  [4, 20],
  [6, 27],
  [8, 40],
  [10, 65],
  [12, 84],
  [6, 33],
  [4, 32],
  [10, 45],
  [6, 3],
  [14, 35],
  [10, 15],
  [16, 16],
  [12, 24],
  [14, 7],
  [20, 40],
  [18, 63],
] as const;

function make([step, change]: (typeof givens)[number]): ReasoningCase {
  const h = step / 2,
    square = h * h,
    share = change / h;
  const plus = share - h,
    minus = h - share,
    last = h + share;
  const canAdd = plus > 0;
  const valid = [Math.abs(plus), last].map((a) => [
    a,
    (a === last ? -1 : 1) * change + (a / 2) ** 2,
  ]);
  const answer = `${pairs(valid)}, $a$는 ${canAdd ? "늘릴 수도 줄일 수도 있다" : "반드시 줄여야 한다"}`;
  return {
    parameters: { step, change },
    branch: canAdd ? "두 수정 방향 모두 가능" : "줄이는 방향에서 두 가지",
    content: `자연수 $a,b$에 대하여 $x^2+ax+b$에서 $a$만 $${step}$만큼 바꾸니 완전제곱식이 되었다. 처음 식에서 $b$만 $${change}$만큼 바꾸어도 완전제곱식이 되었다. 각각 더했는지 뺐는지는 알려지지 않았다. 가능한 $(a,b)$를 모두 구하고 $a$를 줄였다고 단정할 수 있는지 설명하시오.`,
    answer,
    steps: [
      `$x^2+ux+v$가 완전제곱식이면 $(x+t)^2=x^2+2tx+t^2$에서 $t=u\\div 2$이므로 $v=(u\\div 2)^2$이다. 이 등식이 성립하면 거꾸로 제곱으로 묶을 수 있다.`,
      `같은 원래 식에서 한 항씩 바꾸었으므로 두 번의 조건에 모두 들어가는 $b$를 비교한다. 상수항만 바꿀 때 필요한 변화량은 $b$와 $\\frac{a^2}{4}$의 차의 절댓값이다.`,
      `따라서 $b-\\frac{a^2}{4}$은 $${change}$ 또는 $-${change}$이다. 한편 $a$만 바꾸면 상수항 $b$는 그대로이고 일차항의 계수의 절반이 $${step}\\div 2=${h}$만큼 변한다.`,
      `$a$를 늘린 경우 $b=(\\frac{a}{2}+${h})^2$이다. 전개하면 $b-\\frac{a^2}{4}=${h}a+${square}>0$이다. 따라서 $${h}a+${square}=${change}$에서 $a=(${change}-${square})\\div ${h}=${plus}$이다. ${canAdd ? "자연수이므로 남긴다." : "음수이므로 제외한다."}`,
      `자연수 조건은 처음의 두 수에만 있으므로 바뀐 일차항의 계수는 음수여도 된다. $a$를 줄인 경우 $b=(\\frac{a}{2}-${h})^2$이므로 $b-\\frac{a^2}{4}=${square}-${h}a$이다. 이 값이 $${change}$이면 $a=(${square}-${change})\\div ${h}=${minus}$이다. ${canAdd ? "음수이므로 제외한다." : "자연수이므로 남긴다."}`,
      `그 값이 $-${change}$이면 $a=(${square}+${change})\\div ${h}=${last}$이므로 이 경우도 남긴다. 각각 처음의 두 조건을 다시 확인한다.`,
      ...valid.map(([a, b], i) => {
        const up = canAdd && i === 0;
        const u = a + (up ? step : -step);
        return `$a=${a}$에서 $b=${a / 2}^2${i ? "-" : "+"}${change}=${b}$이다. $a$를 바꾸면 $${a}${up ? "+" : "-"}${step}=${u}$이고 $${operand(u / 2)}^2=${b}$이므로 $(x${u > 0 ? "+" : ""}${u / 2})^2$이 된다. 대신 $b$를 바꾸면 $${b}${i ? "+" : "-"}${change}=${(a / 2) ** 2}=${a / 2}^2$이므로 $(x+${a / 2})^2$이 된다.`;
      }),
      `늘리거나 줄이는 경우를 빠짐없이 조사했고 각 $a$에서 $b$가 정해진다. 따라서 가능한 순서쌍은 ${answer}.`,
    ],
    methods: [
      mark(
        `원래 상수항과 $\\frac{a^2}{4}$의 차가 $\\pm ${change}$임을 밝혔다.`,
        `$x^2+ax+b$ 자체가 완전제곱식일 조건을 썼다.`,
        `$a=2t$로 놓고 $b+${change}=t^2$ 또는 $b-${change}=t^2$을 얻었다.`,
        `$a$와 $b$를 동시에 바꾼 식 하나만 사용했다.`,
      ),
      mark(
        `두 방향에서 제곱을 전개하고 음수 $${Math.min(plus, minus)}$를 제외했다.`,
        `$a$를 $${step}$만큼 줄이면 $b=(\\frac{a}{2}-${h})^2$임을 구했다.`,
        `상수항의 차를 합과 차의 곱으로 바꿔 $${h}$의 배수로 정리했다.`,
        canAdd
          ? `$a$를 줄이는 경우만 따져 $a=${plus}$를 놓쳤다.`
          : `바꾼 일차항의 계수까지 양수라고 가정해 $a=${minus}$를 놓쳤다.`,
      ),
      mark(
        `두 쌍에서 $b$를 복원하고 $a$를 ${canAdd ? "늘린 예와 줄인 예를 모두 확인했다" : "반드시 줄인 이유를 보였다"}.`,
        `$a=${last}$에서 $b=${valid[1][1]}$를 확인했다.`,
        `각 수정에서 바뀐 일차항의 계수의 제곱이 상수항의 $4$배인지 확인했다.`,
        `$a=${last}$일 때 $b$를 구하면서 $${change}$를 더했다.`,
      ),
    ],
  };
}

export const twoRepairs = algebra({
  id: "reasoning-m3-reach-two-repairs",
  section: "인수분해",
  title: "두 번의 수정으로 만든 완전제곱식",
  difficulty: "심화중",
  insight:
    "원래 식을 기준으로 서로 다른 두 수정의 조건을 세우고, 바뀐 일차항의 계수와 처음 계수에서 허용되는 부호를 구별해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [step, change] = read(
      content,
      figure,
      /^자연수 \$a,b\$에 대하여 \$x\^2\+ax\+b\$에서 \$a\$만 \$([1-9]\d?)\$만큼 바꾸니 완전제곱식이 되었다\. 처음 식에서 \$b\$만 \$([1-9]\d{0,2})\$만큼 바꾸어도 완전제곱식이 되었다\. 각각 더했는지 뺐는지는 알려지지 않았다\. 가능한 \$\(a,b\)\$를 모두 구하고 \$a\$를 줄였다고 단정할 수 있는지 설명하시오\.$/,
    ).map(Number);
    // An integral square of an integer or half-integer has an integer root.
    // In two distinct squares differing by change the larger root cannot
    // exceed change. Test both signed linear factors, including the negative.
    const hits: number[][] = [];
    let increased = false;
    for (let t = 1; t <= change; t++)
      for (const b of [t * t - change, t * t + change]) {
        if (b < 1 || !Number.isInteger(Math.sqrt(b))) continue;
        const a = 2 * t;
        const possible = [2 * Math.sqrt(b), -2 * Math.sqrt(b)].filter(
          (x) => Math.abs(x - a) === step,
        );
        if (!possible.length) continue;
        if (possible.some((x) => x > a)) increased = true;
        hits.push([a, b]);
      }
    if (!hits.length) throw Error("두 수정을 모두 만족하는 경우가 없습니다.");
    return `${pairs(hits)}, $a$는 ${increased ? "늘릴 수도 줄일 수도 있다" : "반드시 줄여야 한다"}`;
  },
});
