import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "이차함수의 최댓값과 최솟값";
const tex = String.raw;
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);
const asTerm = (n: number) => (n < 0 ? `(${n})` : String(n));
const square = (h: number) => `(x${signed(-h)})^2`;

function boundedAnswer(lowest: boolean, input: number, value: number) {
  return `${lowest ? "최솟값" : "최댓값"}은 $${value}$이다. 이 값은 $x=${input}$에서 얻는다.`;
}

function readBounded(content: string) {
  const [left, right, coefficient, shift, constant, name, first, second] = read(
    content,
    /^실수 \$x\$의 범위 \$(-?\d+)\\le x\\le (-?\d+)\$에서 \$y=(-?\d+)\(x([+-]\d+)\)\^2([+-]\d+)\$이다\. (최솟값|최댓값)의 후보는 \$(-?\d+)\$, \$(-?\d+)\$이다\. 실제로 어느 값인지 정하고 그때의 \$x\$를 구하시오\. 꼭짓점의 입력이 허용되는지와 제곱항 계수의 부호를 근거로 설명하시오\.$/,
  );
  const a = Number(coefficient);
  const h = -Number(shift);
  const k = Number(constant);
  const l = Number(left);
  const r = Number(right);
  const lowest = name === "최솟값";
  const at = (x: number) => a * (x - h) ** 2 + k;
  requireCondition(l < r && (lowest ? a > 0 : a < 0));
  const inputs = range(l, r);
  const best = (lowest ? Math.min : Math.max)(...inputs.map(at));
  const input = only(inputs.filter((x) => at(x) === best));
  requireCondition(
    first !== second && [first, second].map(Number).includes(best),
  );
  return { at, input, best, lowest, h };
}

const boundedCandidate: ReasoningFamily = {
  id: "reasoning-m3-basic-extrema-vertex-or-endpoint",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "꼭짓점의 포함 여부로 고르는 최댓값·최솟값",
  insight:
    "주어진 범위에서 꼭짓점의 입력을 사용할 수 있는지 확인한다. 제곱이 가장 작은 입력을 찾아 계수의 부호에 맞는 끝값을 구한다.",
  cases: [-4, -3, -2, -1, 1, 2, 3, 4].flatMap((h) =>
    [-2, 2].flatMap((a) =>
      [false, true].map((includes) => {
        const k = 13 + h;
        const distance = 1 + (Math.abs(h) % 3);
        const low = a > 0;
        const name = low ? "최솟값" : "최댓값";
        const direction = Math.sign(h);
        const endpoint = h + direction * distance;
        const other = includes
          ? h - direction * (Math.abs(h) % 2)
          : endpoint + direction * 2;
        const left = Math.min(other, endpoint);
        const right = Math.max(other, endpoint);
        const endpointValue = a * (endpoint - h) ** 2 + k;
        const candidatePair =
          h < 0 ? `$${endpointValue}$, $${k}$` : `$${k}$, $${endpointValue}$`;
        const input = includes ? h : endpoint;
        const value = includes ? k : endpointValue;
        const gap = input - h;
        return {
          parameters: { h, a, left, right },
          branch: includes ? "범위에 꼭짓점 포함" : "범위 밖에 꼭짓점",
          content: tex`실수 $x$의 범위 $${left}\le x\le ${right}$에서 $y=${a}${square(h)}${signed(k)}$이다. ${name}의 후보는 ${candidatePair}이다. 실제로 어느 값인지 정하고 그때의 $x$를 구하시오. 꼭짓점의 입력이 허용되는지와 제곱항 계수의 부호를 근거로 설명하시오.`,
          ...response(
            boundedAnswer(low, input, value),
            tex`제곱항의 계수는 $${a}$이다. $${square(h)}$의 값이 작을수록 함숫값은 더 ${a > 0 ? "작아진다" : "커진다"}.`,
            mark(
              includes
                ? tex`꼭짓점의 입력은 $x=${h}$이다. $${left}\le ${h}\le ${right}$이므로 허용되고, 이때 제곱이 가장 작은 값인 $0$이 된다.`
                : tex`꼭짓점의 입력은 $x=${h}$이다. 이 값은 $${left}\le x\le ${right}$에 속하지 않는다. 범위에서 $${h}$에 가장 가까운 입력은 ${h < 0 ? "오른쪽" : "왼쪽"} 끝인 $x=${input}$이다.`,
              "꼭짓점의 입력과 범위에 들어가는지를 바르게 판단했다.",
              "수직선에 범위와 꼭짓점의 입력을 표시하여 가장 가까운 값을 찾아도 된다.",
              "꼭짓점의 입력이 범위 밖이어도 사용할 수 있다고 보았다.",
            ),
            includes
              ? tex`어떤 실수에서도 제곱은 음수가 아니므로, 범위에 들어가는 $x=${h}$에서 제곱이 가장 작다.`
              : tex`$x$가 범위 안에서 그 끝보다 꼭짓점에서 더 멀어지면, 축까지의 거리가 $${distance}$보다 커져 제곱도 $${distance ** 2}$보다 커진다.`,
            mark(
              tex`가장 작은 제곱을 주는 입력을 대입하면 $y=${a}\times(${gap})^2${signed(k)}=${value}$이다. 이 값이 주어진 범위에서의 ${name}이다.`,
              "알맞은 입력을 대입하는 식을 쓰거나 제곱이 가장 작을 때의 대소 관계를 바르게 설명했다.",
              "그래프의 축과 볼록한 방향을 이용하여 해당 입력에서 끝값에 도달함을 보여도 된다.",
              "제곱항의 계수 부호에 따른 함숫값의 대소를 반대로 판단했다.",
            ),
            boundedAnswer(low, input, value),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { at, input, lowest } = readBounded(content);
    return boundedAnswer(lowest, input, at(input));
  },
  methodEvidence(content) {
    const { input, h, best } = readBounded(content);
    return [[`$x=${h}$`], [tex`\times(${input - h})^2`, `=${best}$`]];
  },
};

function pairedAnswer(shift: number, value: number, input: number) {
  return `$m=${shift}$이고, 두 함수는 $x=${input}$에서 공통으로 함숫값 $${value}$를 갖는다.`;
}

function readPaired(content: string) {
  const [a, offset, k, fName, gName] = read(
    content,
    /^실수 전체에서 \$f\(x\)=(-?\d+)\(x([+-]\d+)\)\^2([+-]\d+)\$, \$g\(x\)=m-f\(x\)\$이다\. \$m\$은 실수이다\. 함수 \$f\$의 (최솟값|최댓값)과 함수 \$g\$의 (최솟값|최댓값)이 서로 같다\. \$m\$과 공통인 함숫값, 그 값을 얻는 \$x\$를 구하고 이유를 설명하시오\.$/,
  );
  const h = -Number(offset);
  const at = (x: number) => Number(a) * (x - h) ** 2 + Number(k);
  const rising = at(h + 1) > at(h);
  const edge = (rising ? Math.min : Math.max)(at(h - 1), at(h), at(h + 1));
  requireCondition(fName === (rising ? "최솟값" : "최댓값") && gName !== fName);
  return { h, edge, shift: edge + at(h) };
}

const matchingOppositeExtrema: ReasoningFamily = {
  id: "reasoning-m3-basic-extrema-match-opposite-value",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "최댓값과 최솟값을 같게 만드는 상수",
  insight:
    "한 함수에서 뺄 값을 비교하면 두 함수의 대소가 반대가 된다. 부호가 다른 제곱항이 영인 같은 입력에서 두 끝값을 얻고, 같다는 조건을 등식으로 옮긴다.",
  cases: [-4, -3, -2, -1, 1, 2, 3, 4].flatMap((h) =>
    [-3, -2, 2, 3].map((a) => {
      const k = h > 0 ? h + 5 : h - 3;
      const fName = a > 0 ? "최솟값" : "최댓값";
      const gName = a > 0 ? "최댓값" : "최솟값";
      const shift = 2 * k;
      const term = asTerm(k);
      const equation = `m-${term}=${k}`;
      return {
        parameters: { h, a, k },
        branch:
          a > 0
            ? "최솟값을 다른 함수의 최댓값에 맞춤"
            : "최댓값을 다른 함수의 최솟값에 맞춤",
        content: tex`실수 전체에서 $f(x)=${a}${square(h)}${signed(k)}$, $g(x)=m-f(x)$이다. $m$은 실수이다. 함수 $f$의 ${fName}과 함수 $g$의 ${gName}이 서로 같다. $m$과 공통인 함숫값, 그 값을 얻는 $x$를 구하고 이유를 설명하시오.`,
        ...response(
          pairedAnswer(shift, k, h),
          tex`제곱인 $${square(h)}$의 값은 음수가 아니고, 실수 범위에 속하는 $x=${h}$에서만 $0$이다.`,
          mark(
            tex`계수 $${a}$의 부호가 ${a > 0 ? "양" : "음"}이므로 $f(x)$는 항상 $${k}$ ${a > 0 ? "이상" : "이하"}이다. $f(${h})=${k}$이므로 $f$의 ${fName}은 $${k}$이다.`,
            "제곱항이 영이 되는 입력을 찾아 적었다.",
            "그래프의 꼭짓점과 볼록한 방향으로 첫 함수의 끝값을 설명해도 된다.",
            "꼭짓점의 입력을 함숫값으로 적었다.",
          ),
          tex`같은 수 $m$에서 빼므로 $f(x)$가 ${a > 0 ? "작을" : "클"}수록 $g(x)$는 ${a > 0 ? "커" : "작아"}진다. 따라서 $g$도 $x=${h}$에서 ${gName} $m-${term}$를 갖는다.`,
          mark(
            tex`두 값이 같으므로 $${equation}$이다. 양변을 정리하면 $m=${k}+${term}=${shift}$이고, 대입하면 $g(${h})=${shift}-${term}=${k}$이다.`,
            "같은 입력에서 둘째 함수의 끝값을 구하거나 두 값이 같다는 등식을 바르게 세웠다.",
            "둘째 함수의 식을 꼭짓점이 드러나는 꼴로 정리하여 두 끝값을 비교해도 된다.",
            "첫째 함수와 둘째 함수의 대소 관계가 같은 방향이라고 보았다.",
          ),
          pairedAnswer(shift, k, h),
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { shift, edge, h } = readPaired(content);
    return pairedAnswer(shift, edge, h);
  },
  methodEvidence(content) {
    const { h, edge, shift } = readPaired(content);
    return [
      [`f(${h})=${edge}`],
      [`m-${asTerm(edge)}=${edge}`, `g(${h})=${shift}-${asTerm(edge)}=${edge}`],
    ];
  },
};

export const m3BasicQuadraticExtrema = [
  boundedCandidate,
  matchingOppositeExtrema,
];
