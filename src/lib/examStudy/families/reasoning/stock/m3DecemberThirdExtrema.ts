import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "이차함수의 최댓값과 최솟값";

export const cappedBonus = m3({
  code: "m3-extrema-capped-linear-bonus",
  section,
  difficulty: "심화중",
  title: "보너스가 더 늘지 않는 입력에서 총점 최대화",
  insight:
    "보너스가 달라지는 경계를 찾아 두 구간에서 서로 다른 꼭짓점 식을 검토한다.",
  content: m`실수 $x$가 $0\le x\le8$일 때 기본 점수는 $16-(x-2)^2$이다. 여기에 보너스를 더한다. 보너스는 $x$의 $4$배이지만 $12$보다 커질 수 없어서, $4x$가 $12$를 넘으면 보너스는 $12$이다. 총점의 최댓값과 그때의 $x$를 구하시오. 두 구간에서 각각 어떤 입력을 확인해야 하는지 설명하시오.`,
  expected: "총점의 최댓값은 $27$이고 이때 $x=3$이다.",
  steps: [
    "보너스가 한도에 처음 닿는 곳은 $4x=12$를 만족하는 $x=3$이다.",
    m`$0\le x\le3$에서는 총점이 $16-(x-2)^2+4x=28-(x-4)^2$이다.`,
    "이 식의 꼭짓점에 해당하는 입력은 $4$이지만 이 구간 밖에 있다. 구간 안에서 $4$에 가장 가까운 입력은 $3$이므로 이 구간의 최댓값은 $28-1=27$이다.",
    m`$3\le x\le8$에서는 총점이 $28-(x-2)^2$이다. 이 식의 꼭짓점에 해당하는 입력은 $2$이고, 구간 안에서 $2$에 가장 가까운 입력 역시 $3$이다.`,
    "경계의 입력은 두 구간에 모두 들어 있고 총점은 양쪽에서 $27$이다. 어느 구간에서도 다른 입력에서는 거리가 더 크므로 최댓값을 얻는 입력은 $3$ 하나이다.",
  ],
  methods: [
    mark(
      "$x=3$을 경계로 나누어 총점을 $28-(x-4)^2$와 $28-(x-2)^2$로 나타낸다.",
      "보너스가 고정되는 $x=3$을 정확히 구한다.",
      "총점의 두 식을 각각 전개해도 된다.",
      "상한을 넘은 뒤에도 보너스를 $4x$로 계산한다.",
    ),
    mark(
      "각 꼭짓점 $4$, $2$가 대응 구간 밖이라 경계 $x=3$에서만 총점 $27$을 얻음을 보인다.",
      "한쪽 구간에서만 최대가 되는 입력을 확인한다.",
      "각 구간에서 경계로 갈수록 제곱 항이 감소한다는 사실을 사용한다.",
      "구간 밖의 꼭짓점 높이 $28$을 답으로 쓴다.",
    ),
  ],
  calculate(text) {
    const [right, top, axis, rate, cap] = readNumbers(
      text,
      /0\\le x\\le(\d+).*점수는 \$(\d+)-\(x-(\d+)\)\^2.*\$x\$의 \$(\d+)\$배이지만 \$(\d+)\$/u,
    );
    const hinge = cap / rate;
    const leftVertex = axis + rate / 2;
    assert(0 < axis && axis < hinge && hinge < leftVertex && hinge < right);
    const score = top - (hinge - axis) ** 2 + cap;
    return {
      answer: "총점의 최댓값은 $" + score + "$이고 이때 $x=" + hinge + "$이다.",
      facts: [
        ["x=" + hinge],
        [String(leftVertex), String(axis), String(score)],
      ],
    };
  },
});

export const weightedScores = m3({
  code: "m3-extrema-restore-score-weight",
  section,
  difficulty: "심화중",
  title: "총점이 가장 큰 입력에서 점수 가중치 복원",
  insight:
    "두 점수의 가중합을 완전제곱으로 나타내 꼭짓점 위치에서 알 수 없는 비중을 되찾는다.",
  content: m`두 과제의 점수는 각각 $20-(x-1)^2$과 $20-(x-7)^2$이다. 첫째 점수에 양의 정수 $w$를 곱하고 둘째 점수는 그대로 더하여 총점을 정한다. 실수 $x$ 전체에서 총점이 $x=3$일 때 가장 컸다. $w$와 총점의 최댓값을 구하고, 다른 $w$는 조건을 만족할 수 없는 이유를 설명하시오.`,
  expected: "$w=2$이고 총점의 최댓값은 $36$이다.",
  steps: [
    "총점에서 상수인 $20(w+1)$을 빼면 $-w(x-1)^2-(x-7)^2$가 남는다.",
    "총점을 가장 크게 하려면 두 제곱의 가중합 $w(x-1)^2+(x-7)^2$를 가장 작게 해야 한다.",
    m`이 가중합의 이차항과 일차항은 $(w+1)x^2-2(w+7)x$이다. 완전제곱으로 묶으면 축은 $x=\frac{w+7}{w+1}$이고 이차항 계수가 양수이어서 축에서만 값이 가장 작다.`,
    m`따라서 $\frac{w+7}{w+1}=3$이다. 이를 풀면 $w+7=3w+3$에서 $w=2$이고 다른 $w$는 같은 축을 만들 수 없다.`,
    "이때 $x=3$에서 첫째와 둘째 점수는 각각 $16$, $4$이다. 총점의 최댓값은 $2\\times16+4=36$이다.",
  ],
  methods: [
    mark(
      m`가중합의 이차항과 일차항을 정확히 구하고 축 $x=\frac{w+7}{w+1}$을 알아낸다.`,
      "두 점수의 가중합을 이차식으로 나타낸다.",
      "축이 $3$이므로 $x=3+t$로 대입해 $t$의 일차항이 없어야 함을 이용한다.",
      "두 과제의 꼭짓점 입력을 가중치와 관계없이 평균 낸다.",
    ),
    mark(
      "축 조건 $w+7=3w+3$에서 $w=2$가 유일함을 보이고 총점 $36$을 구한다.",
      "가중치 또는 총점 가운데 한 가지만 올바르게 구한다.",
      "축 후보를 비교한 뒤 $x=3$에서 각 점수에 직접 대입한다.",
      "첫째 점수에 곱한 가중치를 마지막 계산에서 빼먹는다.",
    ),
  ],
  calculate(text) {
    const [u, a, v, b, x] = readNumbers(
      text,
      /각각 \$(\d+)-\(x-(\d+)\)\^2\$과 \$(\d+)-\(x-(\d+)\)\^2.*x=(\d+)\$일 때/u,
    );
    const w = (b - x) / (x - a);
    assert(Number.isInteger(w) && w > 0 && a < x && x < b);
    const best = w * (u - (x - a) ** 2) + v - (x - b) ** 2;
    return {
      answer: "$w=" + w + "$이고 총점의 최댓값은 $" + best + "$이다.",
      facts: [[m`\frac{w+` + b + "}{w+1}"], ["w=" + w, String(best)]],
    };
  },
});

export const targetInterval = m3({
  code: "m3-extrema-total-two-target-errors",
  section,
  difficulty: "심화상",
  title: "두 목표 높이까지 거리의 합이 최소인 입력들",
  insight:
    "두 기준값 사이에서 거리의 합이 일정함을 판단하고, 그 높이 범위에 대응하는 두 입력 구간을 모두 복원한다.",
  content: m`함수 $f(x)=(x-3)^2+1$에서 $x$는 모든 실수이다. 같은 높이 $f(x)$에서 두 목표 높이 $5$, $17$까지의 거리를 각각 구하여 더한다. 합의 최솟값과 그때의 $x$의 범위를 모두 구하시오.`,
  expected: m`거리 합의 최솟값은 $12$이고, $-1\le x\le1$ 또는 $5\le x\le7$에서 얻는다.`,
  steps: [
    "함숫값을 $y$라 하면 두 거리의 합은 $|y-5|+|y-17|$이다.",
    m`$5\le y\le17$이면 두 거리가 바로 두 목표 사이의 거리 $12$를 나누므로 합이 $12$이다.`,
    "이 높이 구간 밖에서는 가까운 목표까지의 거리를 $d>0$이라 할 때 다른 목표까지의 거리가 $12+d$이므로 합이 $12+2d>12$이다.",
    m`따라서 $5\le (x-3)^2+1\le17$이어야 한다. 이를 고치면 $4\le(x-3)^2\le16$이고, 두 경계를 포함하여 $2\le |x-3|\le4$이다.`,
    m`축의 왼쪽에서는 $-1\le x\le1$, 오른쪽에서는 $5\le x\le7$이다. 양 구간의 끝에서도 높이는 두 목표 중 하나여서 거리 합 $12$를 얻는다.`,
  ],
  methods: [
    mark(
      m`$5\le y\le17$에서는 거리의 합이 $12$이고, 그 밖에서는 $12+2d>12$임을 보인다.`,
      "두 목표 사이에서 합이 $12$임을 설명한다.",
      "수직선에 두 목표를 표시하여 안팎에서 거리를 더한다.",
      "가운데 높이에서만 거리의 합이 가장 작다고 본다.",
    ),
    mark(
      m`$2\le |x-3|\le4$에서 $-1\le x\le1$ 또는 $5\le x\le7$을 구하며 경계를 포함한다.`,
      "함숫값의 조건을 제곱식의 범위로 올바르게 바꾼다.",
      "양 끝 높이와 만나는 입력 네 개를 구하고 포물선 모양으로 구간을 확인한다.",
      "양쪽 구간 사이의 꼭짓점까지 포함한다.",
    ),
  ],
  calculate(text) {
    const [axis, vertex, low, high] = readNumbers(
      text,
      /f\(x\)=\(x-(\d+)\)\^2\+(\d+).*목표 높이 \$(\d+)\$, \$(\d+)\$/u,
    );
    const radiusLow = Math.sqrt(low - vertex);
    const radiusHigh = Math.sqrt(high - vertex);
    assert(
      Number.isInteger(radiusLow) &&
        Number.isInteger(radiusHigh) &&
        radiusHigh > radiusLow &&
        radiusLow > 0,
    );
    const interval = (a: number, b: number) => a + m`\le x\le` + b;
    const left = interval(axis - radiusHigh, axis - radiusLow);
    const right = interval(axis + radiusLow, axis + radiusHigh);
    return {
      answer:
        "거리 합의 최솟값은 $" +
        (high - low) +
        "$이고, $" +
        left +
        "$ 또는 $" +
        right +
        "$에서 얻는다.",
      facts: [[String(high - low)], [left, right]],
    };
  },
});

export const balancedCorrection = m3({
  code: "m3-extrema-uniform-correction-balance",
  section,
  difficulty: "심화상",
  title: "위아래 오차의 최악을 줄이는 일정 보정",
  insight:
    "모든 입력에서의 오차가 두 극값 사이에 놓인다는 사실로 일정 보정량을 정하고, 한쪽 끝에서 더 큰 오차가 생기는 이유를 밝힌다.",
  content: m`$0\le x\le5$에서 측정기의 오차가 $e(x)=(x-2)^2-4$이다. 모든 입력의 오차에서 같은 실수 $k$를 빼서 보정한다. 이렇게 얻은 오차의 절댓값 중 가장 큰 값을 가능한 한 작게 하려 한다. 이때의 $k$와 보정 뒤 가장 큰 절댓값을 구하고, 더 작은 값으로 줄일 수 없는 이유를 설명하시오.`,
  expected: m`$k=\frac{1}{2}$일 때 가장 큰 절댓값이 $\frac{9}{2}$로 가장 작다.`,
  steps: [
    m`오차의 최솟값은 꼭짓점 $x=2$에서 $-4$이다. 구간에서 $2$와 가장 먼 곳은 $x=5$이므로 오차의 최댓값은 $3^2-4=5$이다.`,
    m`보정된 모든 오차는 $-4-k$와 $5-k$ 사이에 있다. 따라서 오차의 절댓값 중 가장 큰 값은 이 두 끝의 절댓값 가운데 큰 값이다.`,
    "두 끝의 차는 $(5-k)-(-4-k)=9$로 보정량과 무관하다. 두 끝이 모두 $0$에서 $\\frac{9}{2}$보다 가까우면 두 끝의 차가 $9$보다 작아져 불가능하다.",
    m`가장 큰 절댓값이 $\frac{9}{2}$에 도달하려면 두 끝이 정확히 $-\frac{9}{2}$와 $\frac{9}{2}$이어야 한다. 그래서 $5-k=\frac{9}{2}$에서 $k=\frac{1}{2}$가 유일하다.`,
    m`이때 두 끝은 실제로 구간에서 얻는 오차이고 다른 모든 오차는 그 사이에 있다. 따라서 보정 뒤 가장 큰 절댓값은 $\frac{9}{2}$이다.`,
  ],
  methods: [
    mark(
      "이차함수의 축과 끝점을 비교하여 오차의 양 끝 $-4$, $5$를 찾고 보정 뒤에도 폭이 $9$임을 설명한다.",
      "오차의 최댓값과 최솟값 중 하나를 올바르게 구한다.",
      "두 끝과 꼭짓점의 함숫값을 비교한다.",
      "오차가 가장 큰 입력을 양 끝 중 가까운 쪽으로 정한다.",
    ),
    mark(
      m`두 보정 오차의 차가 $9$이므로 각각 절댓값을 $\frac{9}{2}$보다 작게 할 수 없음을 보이고, $5-k=\frac{9}{2}$에서 $k=\frac{1}{2}$를 구한다.`,
      "일정한 오차 보정량이 두 끝의 가운데라는 사실만 올바르게 쓴다.",
      "보정량을 가운데보다 올리거나 내리면 한 끝의 절댓값이 커짐을 보인다.",
      "양의 오차가 모두 없어지도록 최댓값을 보정량으로 택한다.",
    ),
  ],
  calculate(text) {
    const [left, right, axis, shift] = readNumbers(
      text,
      /(\d+)\\le x\\le(\d+).*e\(x\)=\(x-(\d+)\)\^2-(\d+)/u,
    );
    assert(left < axis && axis < right);
    const values = [left, axis, right].map((x) => (x - axis) ** 2 - shift);
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const sum = hi + lo;
    const span = hi - lo;
    return {
      answer:
        m`$k=\frac{` +
        sum +
        m`}{2}$일 때 가장 큰 절댓값이 $\frac{` +
        span +
        "}{2}$로 가장 작다.",
      facts: [
        [String(lo), String(hi), String(span)],
        [m`k=\frac{` + sum + "}{2}", m`\frac{` + span + "}{2}"],
      ],
    };
  },
});
