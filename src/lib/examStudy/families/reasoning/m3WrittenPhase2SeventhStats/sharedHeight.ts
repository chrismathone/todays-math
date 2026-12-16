import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

const tex = String.raw;
type Givens = [
  left: number,
  right: number,
  a: number,
  b: number,
  peak: number,
  base: number,
];

function prompt([left, right, a, b, peak, base]: Givens) {
  return tex`실수 $x$의 범위가 $${left}\leq x\leq ${right}$일 때 $f(x)=${peak}-(x-${a})^2$, $g(x)=${base}+(x-${b})^2$이다. 두 함수가 모두 낼 수 있는 함숫값 중 가장 큰 값을 구하시오. 이때 두 함수에 넣는 입력은 서로 달라도 된다. 반대로 반드시 같은 입력을 넣어야 한다면 $f(x)=g(x)$인 모든 입력과 그중 가장 큰 공통 함숫값을 구하시오. 두 결과가 같은지 판단하고 그 까닭을 설명하시오.`;
}

function answerFor(common: number, inputs: number[], simultaneous: number) {
  return `입력이 서로 달라도 되면 가장 큰 공통 함숫값은 $${common}$이다. 같은 입력을 넣어 두 값이 일치하는 입력은 $${inputs.join(", ")}$이고, 그중 가장 큰 공통 함숫값은 $${simultaneous}$이다.`;
}

function make(h: number, d: number, r: number, base: number, short: boolean) {
  const a = h - d;
  const b = h + d;
  const left = h - r - Number(!short);
  const right = h + (short ? d : r);
  const peak = base + 2 * (r * r + d * d);
  const fMin = peak - (right - a) ** 2;
  const gMax = base + (b - left) ** 2;
  const common = Math.min(peak, gMax);
  const roots = short ? [h - r] : [h - r, h + r];
  const high = base + (r + d) ** 2;
  const second = base + (r - d) ** 2;
  const answer = answerFor(common, roots, high);
  return {
    parameters: { left, right, a, b, peak, base },
    branch: short
      ? "한 교점에서 두 공통 상한이 일치"
      : "두 교점과 꼭짓점에서 얻는 공통 상한",
    content: prompt([left, right, a, b, peak, base]),
    ...response(
      answer,
      mark(
        tex`두 꼭짓점의 입력 $${a}$, $${b}$는 모두 주어진 범위에 들어 있다. $f$는 꼭짓점에서 가장 큰 값 $${peak}$를 얻고, 그 꼭짓점에서 더 먼 오른쪽 끝에서 가장 작은 값 $f(${right})=${fMin}$을 얻는다. $g$는 꼭짓점에서 가장 작은 값 $${base}$를 얻고, 그 꼭짓점에서 더 먼 왼쪽 끝에서 가장 큰 값 $g(${left})=${gMax}$를 얻는다. 각 함수는 꼭짓점에서 더 먼 끝까지 움직이는 동안 그 사이의 모든 함숫값을 낸다.`,
        "한 함수의 꼭짓점과 더 먼 끝을 바르게 골라 최댓값과 최솟값을 구했다.",
        "입력 범위에서 각 제곱항의 최댓값과 최솟값을 먼저 구해도 된다.",
        "두 함수가 같은 쪽 끝에서 꼭짓점과 가장 멀다고 보았다.",
      ),
      mark(
        tex`$f$가 낼 수 있는 값은 $${fMin}\leq y\leq ${peak}$, $g$가 낼 수 있는 값은 $${base}\leq y\leq ${gMax}$이다. 두 범위가 겹치므로 입력을 따로 고를 때 가장 큰 공통 함숫값은 두 최댓값 중 작은 값인 $${common}$이다.`,
        "두 함수의 최댓값 중 작은 값을 구했으나 그 값이 두 범위에 모두 속하는지 확인하지 않았다.",
        "어느 함수에서 상한이 생기는지 밝히고 다른 함수에서 그 높이를 실제로 얻는 입력을 구해도 된다.",
        "한 함수의 최댓값이 더 크다는 이유로 그 값을 공통 함숫값으로 골랐다.",
      ),
      mark(
        tex`같은 입력을 쓰면 $(x-${a})^2+(x-${b})^2=${peak - base}$이다. $x-${h}$를 기준으로 두 제곱을 전개하면 일차항이 지워져 $2(x-${h})^2+${2 * d * d}=${peak - base}$, 즉 $(x-${h})^2=${r * r}$이다. 두 해는 $${h - r}$과 $${h + r}$이다. ${short ? tex`오른쪽 해 $${h + r}$은 오른쪽 끝 $${right}$보다 커서 제외한다.` : "두 해가 모두 입력 범위에 들어 있다."} $g(${h - r})=${high}$${short ? "이다." : tex`이고 $g(${h + r})=${second}$이므로 같은 입력에서 얻는 가장 큰 공통 함숫값은 $${high}$이다.`}`,
        "같은 입력에 대한 등식을 세워 두 해를 구했으나 범위 확인이나 공통 함숫값의 비교를 마치지 못했다.",
        "두 함수의 차를 전개하여 인수분해한 뒤 주어진 범위에 속하는 교점만 검사해도 된다.",
        "두 함수의 값 범위가 겹치는 높이에서는 언제나 같은 입력으로 두 값을 얻는다고 보았다.",
      ),
      `입력을 따로 고르면 각 함수가 그 높이에 이르는지만 보면 된다. 입력까지 같아야 하면 두 그래프의 교점에서만 그 높이를 얻는다. 여기서 ${short ? `왼쪽 끝의 교점이 $g$의 최댓값 $${common}$을 얻으므로 두 결과는 같다.` : `두 교점 중 가장 높은 값 $${high}$도 $${common}$보다 작으므로 두 결과는 다르다.`}`,
      answer,
    ),
  };
}

export const sharedHeight = written({
  id: "reasoning-m3-lower-extrema-shared-height",
  grade: "중3",
  section: "이차함수의 최댓값과 최솟값",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-04-01-c15", "m3-03-01-c7"],
  title: "입력을 따로 고를 때와 함께 고를 때의 공통 최고 높이",
  insight:
    "함숫값 범위의 공통 상한과 같은 입력에서 얻는 교점의 최고 높이를 구별한다.",
  cases: (
    [
      [9, 2, 3, 5],
      [12, 3, 5, 8],
      [14, 4, 5, 6],
      [16, 4, 6, 9],
    ] as const
  ).flatMap(([h, d, r, base]) => [
    make(h, d, r, base, true),
    make(h, d, r, base, false),
  ]),
  inspect(content) {
    const [left, right, peak, a, base, b] = read(
      content,
      /실수 \$x\$의 범위가 \$(\d+)\\leq x\\leq (\d+)\$일 때 \$f\(x\)=(\d+)-\(x-(\d+)\)\^2\$, \$g\(x\)=(\d+)\+\(x-(\d+)\)\^2\$이다\.[\s\S]+/,
    ).map(Number);
    requireCondition(
      left < a &&
        a < b &&
        b <= right &&
        content === prompt([left, right, a, b, peak, base]),
    );
    const f = (x: number) => peak - (x - a) ** 2;
    const g = (x: number) => base + (x - b) ** 2;
    const fv = [f(left), f(right), f(a)];
    const gv = [g(left), g(right), g(b)];
    const fMin = Math.min(...fv);
    const fMax = Math.max(...fv);
    const gMin = Math.min(...gv);
    const gMax = Math.max(...gv);
    const common = Math.min(fMax, gMax);
    const sum = a + b;
    const c = a * a + b * b - peak + base;
    const root = Math.sqrt(sum * sum - 2 * c);
    const roots = [(sum - root) / 2, (sum + root) / 2];
    const inputs = roots.filter((x) => left <= x && x <= right);
    const simultaneous = Math.max(...inputs.map(g));
    requireCondition(
      root > 0 &&
        roots.every(Number.isInteger) &&
        simultaneous <= common &&
        Number.isFinite(simultaneous),
    );
    return proof(
      answerFor(common, inputs, simultaneous),
      [tex`$f(${right})=${fMin}$`, tex`$g(${left})=${gMax}$`],
      [tex`$${fMin}\leq y\leq ${fMax}$`, tex`$${gMin}\leq y\leq ${gMax}$`],
      [
        tex`$(x-${a})^2+(x-${b})^2=${peak - base}$`,
        tex`$g(${roots[0]})=${simultaneous}$`,
      ],
    );
  },
});
