import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const statistics = "대푯값과 산포도";
const scatter = "산점도와 상관관계";

export const DECEMBER_15_STATISTICS_AND_SCATTER_CONSTRUCTIONS = [
  construction({
    key: "compare-variance-after-replacing-two-overlapping-subsets-by-their-own-means",
    title: "평균으로 바꾸는 세 자료가 달라질 때 분산의 차",
    grade: "중3",
    section: statistics,
    difficulty: "심화중",
    basis:
      "일부 자료를 그 자료의 평균으로 통일해도 전체 평균은 같고, 선택한 묶음의 흩어짐만 사라진다.",
    stem: "자료가 $2,4,6,8,10,12$이다. 가는 처음 자료에서 $2,4,6$을 그 세 값의 평균으로 각각 바꾸었다. 나는 처음 자료에서 $2,4,12$를 그 세 값의 평균으로 각각 바꾸었다. 둘 다 그 밖의 값은 그대로 두었다. 나의 자료의 분산은 가의 자료의 분산보다 얼마만큼 작은가?",
    answer: 8,
    distractors: [6, 9, 12, 16],
    solution:
      "세 값의 합은 평균을 세 번 써도 같으므로 전체 평균은 두 자료 모두 $7$이다. 가는 세 값의 평균이 $4$이다. 바꾸기 전후 세 값의 편차 제곱의 합은 각각 $25+9+1=35$, $3\\cdot9=27$이므로 $8$ 줄었다. 나는 세 값의 평균이 $6$이다. 이때 편차 제곱의 합은 $25+9+25=59$에서 $3\\cdot1=3$으로 $56$ 줄었다. 따라서 나의 분산은 가의 분산보다 $(56-8)/6=8$ 작다.",
    solve(stem) {
      const [a, b, c, d, e, f, p, q, r, s, t, u] = readNumbers(
        stem,
        /자료가 \$(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\$.*\$(\d+),(\d+),(\d+)\$을.*\$(\d+),(\d+),(\d+)\$를/,
      );
      const data = [a, b, c, d, e, f];
      const variance = (subset: number[]) => {
        const meanOfSubset =
          subset.reduce((sum, x) => sum + x, 0) / subset.length;
        const modified = data.map((x) =>
          subset.includes(x) ? meanOfSubset : x,
        );
        const n = modified.length;
        const sum = modified.reduce((total, x) => total + x, 0);
        const squares = modified.reduce((total, x) => total + x ** 2, 0);
        return (n * squares - sum ** 2) / n ** 2;
      };
      return variance([p, q, r]) - variance([s, t, u]);
    },
  }),
  construction({
    key: "identify-the-value-repeated-in-a-data-set-from-the-mean-and-median-order",
    title: "기록을 반복해서 추가한 뒤 평균과 중앙값으로 반복값 가려내기",
    grade: "중3",
    section: statistics,
    difficulty: "심화중",
    basis:
      "평균을 만족하는 반복 횟수를 먼저 제한하고, 반복 횟수에 따라 가운데 자료가 어느 값이 되는지 비교한다.",
    stem: "처음 자료는 $1,2,4,6,9,10,16$이다. 이 가운데 값 하나를 골라 그 값과 같은 자료를 한 개 이상 추가했다. 처음 자료는 모두 남아 있다. 추가 후 평균은 $8$이고 중앙값은 평균보다 작았다. 추가한 자료의 값은?",
    answer: 16,
    distractors: [4, 6, 9, 10],
    solution:
      "처음 일곱 값의 합은 $48$이다. 값 $v$를 $k$개 추가했다고 하면 $48+kv=8(7+k)$이므로 $k(v-8)=8$이다. $k$는 양의 정수이므로 가능한 조합은 $v=9$를 $8$개, $v=10$을 $4$개, $v=16$을 $1$개 추가하는 경우이다. 세 조합의 중앙값은 차례로 $9$, $10$, $(6+9)/2=7.5$이다. 평균 $8$보다 작은 중앙값을 만드는 추가 자료의 값은 $16$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, g, expectedMean] = readNumbers(
        stem,
        /처음 자료는 \$(\d+),(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\$.*추가 후 평균은 \$(\d+)\$/,
      );
      const data = [a, b, c, d, e, f, g];
      const sum = data.reduce((total, x) => total + x, 0);
      const deficit = expectedMean * data.length - sum;
      if (deficit <= 0) return NaN;
      const answers = [];
      for (const x of data)
        for (let n = 1; n <= deficit; n++) {
          if (sum + n * x !== expectedMean * (data.length + n)) continue;
          const augmented = [
            ...data,
            ...Array.from({ length: n }, () => x),
          ].sort((left, right) => left - right);
          const middle =
            (augmented[Math.floor((augmented.length - 1) / 2)] +
              augmented[Math.floor(augmented.length / 2)]) /
            2;
          if (middle < expectedMean) answers.push(x);
        }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "find-when-repeating-one-group-overturns-the-combined-direction-of-point-pairs",
    title: "한 모둠의 관측을 반복할 때 전체 증가·감소 짝의 수 비교",
    grade: "중3",
    section: scatter,
    difficulty: "심화상",
    basis:
      "모둠 안에서 생기는 짝과 서로 다른 모둠을 잇는 짝의 변화가 다르고, 같은 가로값끼리의 짝은 제외한다.",
    stem: "가 모둠의 세 관측값은 $(1,16),(2,18),(3,20)$이고 나 모둠의 세 관측값은 $(4,6),(5,8),(6,11)$이다. 하나의 산점도에 가의 관측값은 각각 한 번, 나의 관측값은 각각 같은 횟수만큼 기록한다. 두 관측에서 가로값이 큰 쪽의 세로값이 더 크면 증가 짝, 더 작으면 감소 짝으로 센다. 가로값이 같은 짝은 세지 않고, 같은 위치에 기록한 관측도 별개의 기록이다. 전체에서 증가 짝이 감소 짝보다 많으려면 나의 관측값을 각각 최소 몇 번씩 기록해야 하는가?",
    answer: 3,
    distractors: [1, 2, 4, 6],
    solution:
      "가와 나 모두 모둠 안에서는 가로값이 증가하면 세로값도 증가한다. 나의 세 관측값을 각각 $n$회 기록하면 가 안의 증가 짝은 $3$개, 나 안의 증가 짝은 서로 다른 두 위치를 고르는 경우마다 $n^2$개씩이어서 $3n^2$개이다. 한 모둠에서 하나씩 고른 짝은 모두 감소 짝이다. 그 수는 $3\\cdot3n=9n$개이다. $n=1,2$이면 증가 짝과 감소 짝은 각각 $(6,9)$, $(15,18)$이고 $n=3$이면 $(30,27)$이다. 처음 증가 짝이 더 많은 경우는 $3$회이다.",
    solve(stem) {
      const points = [...stem.matchAll(/\((\d+),(\d+)\)/g)].map((match) =>
        match.slice(1).map(Number),
      );
      if (points.length !== 6) return NaN;
      const first = points.slice(0, 3);
      const second = points.slice(3);
      for (let n = 1; n <= first.length * second.length + 1; n++) {
        const observations = [
          ...first,
          ...Array.from({ length: n }, () => second).flat(),
        ];
        let balance = 0;
        for (let i = 0; i < observations.length; i++)
          for (let j = i + 1; j < observations.length; j++) {
            const [x, y] = observations[i];
            const [nextX, nextY] = observations[j];
            balance += Math.sign((nextX - x) * (nextY - y));
          }
        if (balance > 0) return n;
      }
      return NaN;
    },
  }),
  construction({
    key: "infer-the-least-linear-correction-that-reverses-all-scatter-orderings",
    title: "가로값에 비례해 세로값을 보정하여 모든 짝에서 순서 뒤집기",
    grade: "중3",
    section: scatter,
    difficulty: "심화상",
    basis:
      "두 점의 가로 차가 커질수록 보정 차도 커지므로, 이웃한 관측값 사이에서 필요한 보정을 각각 비교한다.",
    stem: "산점도에 $(1,4),(2,9),(4,14),(6,21),(8,23)$이 있다. 모든 점의 가로값 $x$는 그대로 두고, 세로값 $y$를 $y-kx$로 바꾼다. 임의의 두 점에서 가로값이 더 큰 쪽의 바뀐 세로값이 항상 더 작아지려면 자연수 $k$의 최솟값은?",
    answer: 6,
    distractors: [3, 4, 5, 8],
    solution:
      "가로값 순서에서 이웃한 두 점의 바뀐 세로값이 모두 내려가면, 이웃하지 않는 두 점 사이에서도 항상 내려간다. 이웃한 점으로 옮길 때 원래 세로값 증가량은 $5,5,7,2$이고 가로값 증가량은 $1,2,2,2$이다. 따라서 보정 후 모두 내려가려면 $k$가 $5$, $5/2$, $7/2$, $1$보다 각각 커야 한다. $k=5$이면 처음 두 값이 같으므로 자연수 최솟값은 $6$이다.",
    solve(stem) {
      const points = [...stem.matchAll(/\((\d+),(\d+)\)/g)].map((match) =>
        match.slice(1).map(Number),
      );
      if (points.length !== 5) return NaN;
      const upper =
        Math.max(...points.map(([, y]) => y)) -
        Math.min(...points.map(([, y]) => y)) +
        1;
      for (let k = 1; k <= upper; k++) {
        const corrected = points.map(([x, y]) => [x, y - k * x]);
        if (
          corrected.every(([x, y]) =>
            corrected.every(([u, v]) => u <= x || v < y),
          )
        )
          return k;
      }
      return NaN;
    },
  }),
];
