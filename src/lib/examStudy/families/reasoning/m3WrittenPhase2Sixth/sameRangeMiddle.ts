import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";

const tex = String.raw;

function prompt(a: number, b: number, c: number, d: number) {
  return `같은 단위로 잰 가와 나 자료에는 서로 다른 측정값이 세 개씩 있다. 각 자료의 값들을 작은 것부터 놓았을 때 이웃한 두 값의 차는 가에서 차례로 $${a}$, $${b}$이고 나에서 차례로 $${c}$, $${d}$이다. 두 자료의 분산을 비교하고 그 차의 절댓값을 구하시오. 실제 측정값이 주어지지 않아도 비교할 수 있는 까닭을 설명하시오.`;
}

function answerFor(diff: number) {
  return diff === 0
    ? "두 자료의 분산은 같고, 차의 절댓값은 $0$이다."
    : `${diff > 0 ? "가" : "나"} 자료의 분산이 더 크고, 차의 절댓값은 $${ratio(Math.abs(diff), 9)}$이다.`;
}

function make(h: number, a: number, b: number) {
  const sectionA = h + a;
  const sectionB = h + b;
  const numeratorA = 6 * h ** 2 + 2 * a ** 2;
  const numeratorB = 6 * h ** 2 + 2 * b ** 2;
  const diff = numeratorA - numeratorB;
  const answer = answerFor(diff);
  return {
    parameters: { a: sectionA, b: h - a, c: sectionB, d: h - b },
    branch:
      diff === 0
        ? "가운데 값이 양 끝의 중점에서 같은 거리"
        : diff > 0
          ? "가의 가운데 값이 더 멂"
          : "나의 가운데 값이 더 멂",
    content: prompt(sectionA, h - a, sectionB, h - b),
    ...response(
      answer,
      mark(
        tex`두 자료 모두 양 끝의 차는 $${2 * h}$이다. 각 자료에서 양 끝의 중점을 빼면 평균도 같은 만큼 내려가므로 편차와 분산은 그대로이다. 옮긴 자료의 양 끝은 모두 $-${h}$와 $${h}$이고, 가운데 값은 가에서 $${sectionA}-${h}=${a}$, 나에서 $${sectionB}-${h}=${b}$이다.`,
        "어느 한 자료에서 양 끝의 중점을 빼어 세 값의 위치를 맞췄다.",
        "두 자료의 최솟값을 각각 빼서 최소를 영으로 통일해도 된다.",
        "자료의 위치를 옮기면 분산도 옮긴 만큼 변한다고 보았다.",
      ),
      mark(
        tex`옮긴 자료의 가운데 값을 $t$라 하면 평균은 $\frac{-${h}+t+${h}}3=\frac{t}{3}$이다. 따라서 세 편차는 $-${h}-\frac{t}{3}$, $\frac{2t}{3}$, $${h}-\frac{t}{3}$이다. 양 끝의 편차 제곱을 더할 때 $t$가 한 번만 곱해진 항은 지워진다.`,
        "옮긴 자료의 평균을 구하고 편차를 하나 이상 바르게 나타냈다.",
        "최솟값을 영으로 통일했다면 그 기준에서 평균과 세 편차를 구해도 된다.",
        "양 끝의 중점을 평균으로 사용하여 가운데 값 때문에 생기는 평균 변화를 무시했다.",
      ),
      tex`세 편차를 제곱해 평균을 내면 $\frac{2\cdot ${h ** 2}}{3}+\frac{2t^2}{9}$이다. 첫 항은 두 자료에 공통이다. 따라서 가운데 값이 양 끝의 중점에서 멀수록 분산이 커지고, 거리가 같으면 분산도 같다.`,
      mark(
        tex`가의 분산은 $\frac{${numeratorA}}{9}$, 나의 분산은 $\frac{${numeratorB}}{9}$이다. 가의 분산에서 나의 분산을 빼면 $\frac{${numeratorA}-${numeratorB}}{9}=${ratio(diff, 9)}$이다. 이 차는 실제 측정값의 시작 위치와 관계없이, 주어진 두 간격쌍으로 정해진다.`,
        "중점에서 가운데 값까지의 거리를 비교하여 어느 자료의 분산이 큰지 또는 같은지 판단했다.",
        "최솟값을 영으로 통일한 두 자료의 평균과 분산을 각각 구하여 차를 비교해도 된다.",
        "양 끝의 차가 같으므로 분산도 같다고 판단했다.",
      ),
      answer,
    ),
  };
}

export const sameRangeMiddle = written({
  id: "reasoning-m3-lower-spread-same-range-middle",
  grade: "중3",
  section: "대푯값과 산포도",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c3", "m3-02-01-c3", "m3-02-01-c4"],
  title: "전체 폭이 같을 때 가운데 값의 위치로 분산 비교",
  insight:
    "위치를 옮겨도 편차는 그대로라 두 자료의 양 끝을 맞출 수 있다. 공통인 양 끝이 주는 제곱항을 지우면 가운데 값이 중점에서 얼마나 떨어졌는지가 분산을 결정한다.",
  cases: [
    [6, 3, 1],
    [7, -5, 2],
    [8, 4, -1],
    [7, 1, 4],
    [8, -2, -5],
    [9, 3, -6],
    [6, 2, -2],
    [9, -4, 4],
  ].map(([h, a, b]) => make(h, a, b)),
  inspect(content) {
    const [a, b, c, d] = [...content.matchAll(/\$(\d+)\$/g)].map((hit) =>
      Number(hit[1]),
    );
    requireCondition(
      a > 0 &&
        b > 0 &&
        c > 0 &&
        d > 0 &&
        a + b === c + d &&
        content === prompt(a, b, c, d),
    );
    // Use the lowest measurement as origin. Compute variance from its
    // definition, working with three times each deviation throughout.
    const scaledVariance = (p: number, q: number) => {
      const values = [0, p, p + q];
      const sum = values.reduce((s, x) => s + x, 0);
      return values.reduce((s, x) => s + (3 * x - sum) ** 2, 0) / 3;
    };
    const av = scaledVariance(a, b);
    const bv = scaledVariance(c, d);
    const h = (a + b) / 2;
    return proof(
      answerFor(av - bv),
      [`$-${h}$`, `$${a}-${h}=${a - h}$`, `$${c}-${h}=${c - h}$`],
      ["가운데 값을 $t$", tex`=\frac{t}{3}$`, tex`$\frac{2t}{3}$`],
      [
        tex`$\frac{${av}}{9}$`,
        tex`$\frac{${bv}}{9}$`,
        tex`=${ratio(av - bv, 9)}$`,
      ],
    );
  },
});
