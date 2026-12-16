import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";
import { situations } from "../m2Inequalities/common";

const tex = String.raw;

function answerFor(first: number, last: number) {
  return tex`$${first}\,\mathrm{cm}$ 이상 $${last}\,\mathrm{cm}$ 이하인 정수 길이`;
}

function make(
  base: number,
  height: number,
  error: number,
  low: number,
  high: number,
) {
  const rate = height / 2;
  const first = Math.floor(low / rate - base + error) + 1;
  const last = Math.floor(high / rate - base - error);
  const bounds = tex`$${ratio(2 * low - height * (base - error), height)}<x\le${ratio(2 * high - height * (base + error), height)}$`;
  return {
    parameters: { base, height, error, low, high },
    branch:
      low % rate === 0
        ? "아래 넓이의 정수 경계를 제외한다"
        : "아래 넓이의 경계가 정수가 아니다",
    content: tex`사다리꼴 $\mathrm{ABCD}$에서 서로 평행한 두 밑변은 $\overline{\mathrm{AB}}$와 $\overline{\mathrm{CD}}$이다. 아랫변 $\overline{\mathrm{AB}}$의 길이는 $${base}\,\mathrm{cm}$이고 높이는 $${height}\,\mathrm{cm}$이다. 윗변 $\overline{\mathrm{CD}}$의 목표 길이는 $x\,\mathrm{cm}$이고 $x$는 자연수이다. 실제 윗변 길이는 목표보다 $${error}\,\mathrm{cm}$ 짧은 길이부터 $${error}\,\mathrm{cm}$ 긴 길이까지 어느 값이든 될 수 있다. 가능한 모든 실제 윗변의 길이가 양수이고, 넓이가 항상 $${low}\,\mathrm{cm}^2$ 초과 $${high}\,\mathrm{cm}^2$ 이하가 되게 하는 목표 길이를 모두 구하시오.`,
    ...response(
      answerFor(first, last),
      mark(
        tex`아랫변과 높이가 고정되어 있으므로 실제 윗변이 길어질수록 넓이는 커진다. 따라서 가장 작은 넓이는 윗변의 길이가 $(x-${error})\,\mathrm{cm}$일 때, 가장 큰 넓이는 윗변의 길이가 $(x+${error})\,\mathrm{cm}$일 때 나온다.`,
        "실제 윗변에서 가장 짧거나 가장 긴 길이 중 하나를 바르게 나타냈다.",
        "윗변이 길어진 양에 높이의 절반을 곱한 만큼 넓이가 커짐을 보여도 된다.",
        "가능한 오차를 빼고 더하는 대신 목표 길이에서의 넓이만 따졌다.",
      ),
      "두 끝에서 넓이 조건을 만족하면 그 사이의 실제 윗변 길이에서도 만족한다.",
      mark(
        tex`가장 짧은 윗변도 양수여야 하므로 $x>${error}$이다. 가장 작은 넓이가 $${low}\,\mathrm{cm}^2$보다 크려면 $${rate}(${base}+x-${error})>${low}$이고, 가장 큰 넓이가 $${high}\,\mathrm{cm}^2$ 이하여야 하므로 $${rate}(${base}+x+${error})\le${high}$이다. 둘을 풀면 ${bounds}이다.`,
        "가장 작은 넓이 또는 가장 큰 넓이 중 하나를 부등식으로 바르게 나타냈다.",
        "두 넓이 한계를 실제 윗변 길이의 범위로 바꾼 뒤, 양쪽에서 오차만큼 안으로 좁혀도 된다.",
        "작은 넓이에는 긴 윗변을, 큰 넓이에는 짧은 윗변을 넣었다.",
      ),
      mark(
        tex`윗변이 양수라는 조건과 자연수 조건을 함께 적용하면 $x$는 $${first}$부터 $${last}$까지이다. 양쪽 끝의 목표 길이에서 가장 작은 넓이는 $${rate * (base + first - error)}\,\mathrm{cm}^2$, 가장 큰 넓이는 $${rate * (base + last + error)}\,\mathrm{cm}^2$이다. 그 사이의 모든 목표 길이도 두 넓이 조건을 만족한다.`,
        "구한 범위에서 목표 길이의 한쪽 정수 경계를 올바르게 골랐다.",
        "목표 길이의 범위 밖에서는 어느 한 방향의 오차가 넓이 조건을 위반함을 설명해도 된다.",
        "넓이 하한을 정확히 만드는 가장 짧은 실제 윗변을 허용했다.",
      ),
      `따라서 가능한 목표 길이는 ${answerFor(first, last)}이다.`,
    ),
  };
}

export const trapezoidCutTolerance = written({
  id: "reasoning-m2-lower-trapezoid-cut-tolerance",
  grade: "중2",
  section: situations,
  difficulty: "심화하",
  title: "오차가 있어도 넓이 조건을 지키는 사다리꼴",
  insight:
    "실제 윗변의 양 끝에서 넓이의 최솟값과 최댓값이 나오는 이유를 밝히고, 둘을 모두 만족하는 목표 길이를 정한다.",
  directSelectionOnly: true,
  prerequisites: ["m2-02-01-c6", "m2-02-01-c7", "m2-02-01-c8"],
  cases: [
    [16, 6, 2, 66, 94],
    [19, 8, 2, 103, 142],
    [21, 4, 3, 54, 76],
    [24, 10, 2, 146, 194],
    [23, 8, 3, 112, 156],
    [18, 6, 2, 73, 101],
    [22, 10, 3, 140, 196],
    [25, 4, 2, 63, 84],
  ].map(([base, height, error, low, high]) =>
    make(base, height, error, low, high),
  ),
  inspect(content) {
    const [base, height, error, otherError, low, high] = read(
      content,
      /^사다리꼴 \$\\mathrm\{ABCD\}\$에서 서로 평행한 두 밑변은 \$\\overline\{\\mathrm\{AB\}\}\$와 \$\\overline\{\\mathrm\{CD\}\}\$이다\. 아랫변 \$\\overline\{\\mathrm\{AB\}\}\$의 길이는 \$(\d+)\\,\\mathrm\{cm\}\$(?:이고|고) 높이는 \$(\d+)\\,\\mathrm\{cm\}\$이다\. 윗변 \$\\overline\{\\mathrm\{CD\}\}\$의 목표 길이는 \$x\\,\\mathrm\{cm\}\$이고 \$x\$는 자연수이다\. 실제 윗변 길이는 목표보다 \$(\d+)\\,\\mathrm\{cm\}\$ 짧은 길이부터 \$(\d+)\\,\\mathrm\{cm\}\$ 긴 길이까지 어느 값이든 될 수 있다\. 가능한 모든 실제 윗변의 길이가 양수이고, 넓이가 항상 \$(\d+)\\,\\mathrm\{cm\}\^2\$ 초과 \$(\d+)\\,\\mathrm\{cm\}\^2\$ 이하가 되게 하는 목표 길이를 모두 구하시오\.$/,
    ).map(Number);
    requireCondition(
      base > 0 &&
        height > 0 &&
        error > 0 &&
        error === otherError &&
        high > low &&
        high <= 500,
    );
    const valid = Array.from({ length: 2 * high }, (_, i) => i + 1).filter(
      (x) =>
        x > error &&
        height * (base + x - error) > 2 * low &&
        height * (base + x + error) <= 2 * high,
    );
    requireCondition(valid.length > 0);
    const first = valid[0];
    const last = valid[valid.length - 1];
    return {
      answer: answerFor(first, last),
      methods: [
        [tex`$(x-${error})\,\mathrm{cm}$`, tex`$(x+${error})\,\mathrm{cm}$`],
        [
          tex`$${ratio(2 * low - height * (base - error), height)}<x\le${ratio(2 * high - height * (base + error), height)}$`,
        ],
        [`$${first}$부터 $${last}$까지`],
      ],
    };
  },
});
