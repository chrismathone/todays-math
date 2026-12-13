import type { ReasoningCase } from "../types";
import { coefficient, mark, medium, operand, read, signed } from "./shared";

// The hypothesis fixes only the sign of the term of greater magnitude.
// The coefficient on the other root may or may not undo this advantage.
type Claim = readonly [number, number, string, number, number, boolean];
const claims: readonly Claim[] = [
  [49, 9, "x+y>0", 1, 2, true],
  [36, 9, "x+y>0", 1, -2, true],
  [16, 81, "x+y>0", 3, 1, true],
  [64, 9, "x-y>0", 1, -3, true],
  [9, 100, "x-y>0", 3, 1, false],
  [4, 36, "x-y>0", 3, -1, true],
  [81, 16, "x+y<0", 1, 2, false],
  [4, 49, "x+y<0", 4, 1, false],
  [9, 121, "x+y<0", 3, -1, true],
  [144, 25, "x-y<0", 1, 2, false],
  [64, 16, "x-y<0", 1, -2, false],
  [9, 64, "x-y<0", 2, -1, false],
];

function make([
  squareX,
  squareY,
  condition,
  a,
  b,
  positive,
]: Claim): ReasoningCase {
  const r = Math.sqrt(squareX);
  const s = Math.sqrt(squareY);
  const sign = condition[1] === "+" ? 1 : -1;
  const desired = condition[3] === ">" ? 1 : -1;
  const left = condition.slice(0, 3);
  const expression = `${coefficient(a)}x${b > 0 ? "+" : ""}${coefficient(b)}y`;
  const goal = positive ? "최솟값" : "최댓값";
  const label = positive ? "양수" : "음수";
  const fixedX = r > s;
  const fixed = fixedX ? "x" : "y";
  const free = fixedX ? "y" : "x";
  const value = desired * (fixedX ? r : sign * s);
  const fixedTerm = fixedX ? "x" : sign === 1 ? "y" : "-y";
  const scale = fixedX ? b : a;
  const size = fixedX ? s : r;
  const variable = (positive ? -1 : 1) * Math.sign(scale) * size;
  const x = fixedX ? value : variable;
  const y = fixedX ? variable : value;
  const extreme = a * x + b * y;
  const other = extreme - 2 * variable * scale;
  const valid = positive ? extreme > 0 : extreme < 0;
  const answer = `${goal}은 $${extreme}$이고 이때 $(x,y)=(${x},${y})$이다. 주장은 ${valid ? "옳다" : "옳지 않다"}`;
  const calculation = (u: number, v: number) =>
    `${a === 1 ? u : `${a}\\times ${operand(u)}`}${b > 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : `${Math.abs(b)}\\times `}${operand(v)}`;
  return {
    parameters: { squareX, squareY, condition, a, b, positive },
    branch: valid
      ? "끝값에서도 부호 유지"
      : extreme === 0
        ? "영이 되는 반례"
        : "부호가 바뀌는 반례",
    content: `실수 $x$는 $${squareX}$의 제곱근이고 $y$는 $${squareY}$의 제곱근이다. $${condition}$일 때 $${expression}$의 ${goal}과 그때의 $(x,y)$를 구하시오. 이를 이용하여 “$${expression}$의 값은 항상 ${label}이다.”라는 주장이 옳은지 판단하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `주장이 항상 맞으려면 $${expression}$의 값이 ${positive ? "가장 작을" : "가장 클"} 때에도 ${label}여야 한다. 먼저 두 제곱근의 부호 중 조건으로 정해지는 것을 찾는다.`,
      `$${r}^2=(-${r})^2=${squareX}$이고 $${s}^2=(-${s})^2=${squareY}$이다. 양수의 제곱근은 두 개씩이므로 $x=\\pm ${r}$, $y=\\pm ${s}$이다.`,
      `$${left}$에서 두 항의 절댓값은 차례로 $${r}$, $${s}$이다. $${Math.max(r, s)}>${size}$이므로 두 항의 부호가 달라도 절댓값이 더 큰 항 $${fixedTerm}$의 부호가 합의 부호가 된다.`,
      `따라서 $${condition}$이려면 $${fixedTerm}$의 부호가 ${desired > 0 ? "양" : "음"}이어야 하므로 $${fixed}=${value}$이다. 이때 $${free}$는 $-${size}$와 $${size}$ 중 어느 쪽이어도 된다.`,
      `$${free}$의 계수가 $${scale}$이므로 $${free}$가 ${variable < 0 ? "작을수록" : "클수록"} $${expression}$의 값은 ${positive ? "작아진다" : "커진다"}. 따라서 $${free}=${variable}$일 때 ${goal}을 갖는다.`,
      `이때 $${expression}=${calculation(x, y)}=${extreme}$이다. 나머지 경우에는 $${calculation(fixedX ? x : -x, fixedX ? -y : y)}=${other}$이므로 두 값을 비교해도 같은 결과를 얻는다.`,
      `실제로 $${operand(x)}^2=${squareX}$, $${operand(y)}^2=${squareY}$이고 $${left}=${x}${signed(sign * y)}=${x + sign * y}${desired > 0 ? ">" : "<"}0$이다. ${valid ? `${goal}이 ${label}이므로 두 경우 모두 주장을 만족한다.` : `이 짝에서 식의 값은 $${extreme}$이므로 ${label}가 아니다. 이 한 가지 예로 주장이 틀렸음을 알 수 있다.`}`,
      `따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `두 제곱근의 절댓값을 비교하여 $${fixed}=${value}$만 가능함을 보인다.`,
        `$x=\\pm ${r}$, $y=\\pm ${s}$임을 쓴다.`,
        `네 짝을 $${condition}$에 대입하여 두 짝만 남긴다.`,
        `$${condition}$만으로 두 항 모두 ${desired > 0 ? "양수" : "음수"}라고 정한다.`,
      ),
      mark(
        `$${free}=${variable}$일 때 ${goal} $${extreme}$을 얻는 근거를 쓴다.`,
        `$${expression}$의 값 하나를 바르게 구한다.`,
        `두 값 $${extreme}$과 $${other}$를 직접 비교한다.`,
        `$${free}$의 계수 $${scale}$의 부호를 반대로 본다.`,
      ),
      mark(
        valid
          ? `${goal} $${extreme}$의 부호가 나머지 경우에도 유지됨을 보인다.`
          : `$(${x},${y})$가 가정을 만족하지만 결론을 깨는 이유를 밝힌다.`,
        `$(${x},${y})$가 처음 조건을 만족함을 확인한다.`,
        `가능한 두 짝을 표에 쓰고 $${expression}$의 부호를 모두 표시한다.`,
        extreme === 0
          ? `$0$을 ${label}로 분류한다.`
          : `한 가지 예에서 성립하므로 항상 ${label}라고 한다.`,
      ),
    ],
  };
}

export const rootClaim = medium({
  id: "reasoning-m3-root-claim",
  section: "제곱근의 뜻과 성질",
  title: "두 제곱근에 관한 주장을 끝값으로 판단하기",
  insight:
    "두 제곱근의 부호 중 어느 것이 정해지는지 찾고, 남은 선택이 식의 부호까지 바꿀 수 있는지 확인해야 한다.",
  cases: claims.map(make),
  solve(content, figure) {
    const [xx, yy, op, relation, , a, sign, b, goal, label] = read(
      content,
      figure,
      /^실수 \$x\$는 \$([1-9]\d{0,2})\$의 제곱근이고 \$y\$는 \$([1-9]\d{0,2})\$의 제곱근이다\. \$x([+-])y([<>])0\$일 때 \$(([2-9]?)x([+-])([2-9]?)y)\$의 (최솟값|최댓값)과 그때의 \$\(x,y\)\$를 구하시오\. 이를 이용하여 “\$\5\$의 값은 항상 (양수|음수)이다\.”라는 주장이 옳은지 판단하고 그 이유를 설명하시오\.$/,
    );
    const min = goal === "최솟값";
    if (min !== (label === "양수"))
      throw Error("주장을 검증할 끝값이 다릅니다.");
    // Enumerate both signs directly, including when the two magnitudes tie.
    const possible = [];
    for (const x of [-Math.sqrt(+xx), Math.sqrt(+xx)]) {
      for (const y of [-Math.sqrt(+yy), Math.sqrt(+yy)]) {
        if (!Number.isInteger(x) || !Number.isInteger(y))
          throw Error("정수인 제곱근이 필요합니다.");
        const test = op === "+" ? x + y : x - y;
        if (relation === ">" ? test <= 0 : test >= 0) continue;
        const first = +(a || 1) * x;
        const second = +(b || 1) * y;
        possible.push({
          x,
          y,
          result: sign === "+" ? first + second : first - second,
        });
      }
    }
    possible.sort((a, b) => (min ? a.result - b.result : b.result - a.result));
    const best = possible[0];
    if (!best || possible[1]?.result === best.result)
      throw Error("한 짝으로 정해지지 않습니다.");
    const correct = possible.every(({ result }) =>
      label === "양수" ? result > 0 : result < 0,
    );
    return `${goal}은 $${best.result}$이고 이때 $(x,y)=(${best.x},${best.y})$이다. 주장은 ${correct ? "옳다" : "옳지 않다"}`;
  },
});
