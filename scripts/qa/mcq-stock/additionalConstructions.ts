import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const ADDITIONAL_CONSTRUCTIONS = [
  construction({
    key: "equal-remainders-and-offset-multiple",
    title: "같은 나머지를 남기는 수에 다른 배수 조건 적용",
    grade: "중1",
    section: "공배수와 최소공배수",
    difficulty: "심화하",
    basis:
      "공통 나머지를 빼서 공배수를 찾고 별도의 배수 조건으로 후보를 고른다.",
    stem: "$50$ 이상 $180$ 이하인 자연수 $n$을 $6$으로 나누어도, $8$로 나누어도 나머지가 $4$이다. $n+2$가 $7$의 배수일 때, $n$은?",
    answer: 124,
    distractors: [120, 100, 148, 172],
    solution:
      "$n-4$는 $6$과 $8$의 공배수이다. 두 수의 최소공배수는 $24$이므로 범위 안의 $n$은 $52,76,100,124,148,172$이다. 각각에 $2$를 더한 수 중 $7$의 배수는 $126$뿐이므로 $n=124$이다.",
    solve(stem) {
      const [lo, hi, a, b, remainder, offset, divisor] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*\$(\d+)\$으로 나누어도, \$(\d+)\$로 나누어도 나머지가 \$(\d+)\$.*n\+(\d+)\$가 \$(\d+)\$의 배수/,
      );
      const matches = [];
      for (let n = lo; n <= hi; n++)
        if (
          n % a === remainder &&
          n % b === remainder &&
          (n + offset) % divisor === 0
        )
          matches.push(n);
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  construction({
    key: "largest-interior-from-two-exterior",
    title: "두 외각의 차와 나머지 내각으로 가장 큰 내각 결정",
    grade: "중1",
    section: "삼각형의 내각과 외각",
    difficulty: "심화하",
    basis:
      "세 번째 내각을 외각으로 바꿔 나머지 외각 두 개의 합과 차를 이용한다.",
    choiceUnit: "^\\circ",
    stem: "삼각형 $ABC$에서 $\\angle C=54^\\circ$이다. 꼭짓점 $A$와 $B$에서 각각 하나씩 잡은 외각의 크기의 차는 $32^\\circ$이다. 이 삼각형에서 가장 큰 내각의 크기는?",
    answer: 79,
    distractors: [47, 54, 70, 101],
    solution:
      "$C$에서의 외각은 $180^\\circ-54^\\circ=126^\\circ$이다. 세 외각의 합이 $360^\\circ$이므로 나머지 두 외각의 합은 $234^\\circ$이다. 차가 $32^\\circ$이므로 두 외각은 $133^\\circ$, $101^\\circ$이다. 이에 대응하는 두 내각은 $47^\\circ$, $79^\\circ$이므로 가장 큰 내각은 $79^\\circ$이다.",
    solve(stem) {
      const [c, gap] = readNumbers(
        stem,
        /angle C=(\d+)\^\\circ.*차는 \$(\d+)\^\\circ/,
      );
      // Supplementary angles preserve the magnitude of the difference.
      const larger = (180 - c + gap) / 2;
      return larger < 180 - c ? Math.max(c, larger) : NaN;
    },
  }),
  construction({
    key: "parity-rule-used-twice",
    title: "홀짝에 따라 다른 함수 규칙을 두 번 거꾸로 읽기",
    grade: "중2",
    section: "함수와 함숫값",
    difficulty: "심화하",
    basis:
      "첫 결과의 홀짝이 두 번째 계산을 결정한다는 점을 사용해 가능한 입력을 찾는다.",
    stem: "자연수에 다음 규칙을 적용한다. 짝수이면 $2$배 한 뒤 $1$을 빼고, 홀수이면 $2$를 더한다. 처음 수에 이 규칙을 한 번 적용하고, 그 결과에 같은 규칙을 한 번 더 적용하면 $21$이 된다. 가능한 처음 수를 모두 더하면?",
    answer: 27,
    distractors: [10, 17, 19, 29],
    solution:
      "규칙을 한 번 적용한 수는 언제나 홀수이다. 두 번째에는 $2$를 더하므로 첫 결과는 $19$이다. 처음 수가 짝수이면 $2n-1=19$에서 $n=10$이고, 처음 수가 홀수이면 $n+2=19$에서 $n=17$이다. 두 수 모두 해당하는 홀짝 조건을 만족하므로 합은 $27$이다.",
    solve(stem) {
      const [multiplier, subtract, add, target] = readNumbers(
        stem,
        /짝수이면 \$(\d+)\$배 한 뒤 \$(\d+)\$을 빼고, 홀수이면 \$(\d+)\$를 더한다.*적용하면 \$(\d+)\$이 된다/,
      );
      const step = (n: number) => (n % 2 ? n + add : multiplier * n - subtract);
      let total = 0;
      for (let n = 1; n <= target; n++)
        if (step(step(n)) === target) total += n;
      return total;
    },
  }),
  construction({
    key: "radicals-cancel-to-an-integer",
    title: "곱을 전개한 뒤 무리수 항이 사라지는 조건",
    grade: "중3",
    section: "근호를 포함한 식의 계산",
    difficulty: "심화하",
    basis:
      "근호를 정리하고 동류항을 모아 무리수 부분을 소거한 뒤 남은 정수를 구한다.",
    stem: "$a$가 정수이고 $(\\sqrt{12}+a)(\\sqrt{27}-7)+\\sqrt{75}$의 값도 정수이다. 이 식의 값은?",
    answer: -3,
    distractors: [3, 18, -21, 39],
    solution:
      "근호를 정리하면 $(2\\sqrt3+a)(3\\sqrt3-7)+5\\sqrt3$이다. 전개하면 $(18-7a)+(3a-9)\\sqrt3$이다. $a$는 정수이고 $\\sqrt3$은 무리수이므로 $3a-9=0$이어야 한다. $a=3$이므로 식의 값은 $18-21=-3$이다.",
    solve(stem) {
      const [x, y, n, z] = readNumbers(
        stem,
        /sqrt\{(\d+)\}\+a\).*sqrt\{(\d+)\}-(\d+)\).*sqrt\{(\d+)\}/,
      );
      const coefficients = [x, y, z].map((value) => Math.sqrt(value / 3));
      if (!coefficients.every(Number.isInteger)) return NaN;
      const [p, q, r] = coefficients;
      const a = (p * n - r) / q;
      return Number.isInteger(a) ? Math.sqrt(x * y) - n * a : NaN;
    },
  }),
  construction({
    key: "frequency-additions-constrained-from-two-sides",
    title: "가장 큰 도수와 누적 비율로 추가 자료 수 결정",
    grade: "중1",
    section: "도수분포표",
    difficulty: "심화중",
    basis:
      "최대 도수 조건의 하한과 전체에서 차지하는 비율 조건의 상한을 함께 구한다.",
    stem: "기록은 $0$ 이상 $10$ 미만부터 계급의 크기가 $10$씩인 네 계급에 모두 속한다. 작은 계급부터 도수는 $4$, $7$, $5$, $3$이다. 새 기록을 모두 셋째 계급에 추가했더니 셋째 계급의 도수만 가장 크고, $20$ 미만인 기록은 전체의 절반 이상이었다. 추가한 기록은 몇 개인가?",
    answer: 3,
    distractors: [1, 2, 4, 7],
    solution:
      "추가한 수를 $n$이라 하면 셋째 계급의 도수는 $5+n$이다. 이 수가 $7$보다 커야 하므로 적어도 $3$개를 추가했다. $20$ 미만인 기록은 계속 $4+7=11$개이므로 전체는 그 두 배인 $22$개 이하여야 한다. 처음에 $19$개였으므로 최대 $3$개까지 추가할 수 있다. 따라서 추가한 기록은 $3$개이다.",
    solve(stem) {
      const [first, second, third, fourth] = readNumbers(
        stem,
        /도수는 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$, \$(\d+)\$/,
      );
      const matches = [];
      for (let n = 1; n <= first + second; n++) {
        const frequencies = [first, second, third + n, fourth];
        const total = frequencies.reduce((sum, value) => sum + value, 0);
        if (
          frequencies[2] > Math.max(first, second, fourth) &&
          (first + second) * 2 >= total
        )
          matches.push(n);
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  construction({
    key: "equal-support-ropes-share-a-ground-anchor",
    title: "두 기둥의 같은 줄 길이에서 공통 고정점 찾기",
    grade: "중2",
    section: "피타고라스 정리의 활용",
    difficulty: "심화중",
    basis:
      "같은 빗변이 있는 두 직각삼각형을 비교하고 바닥의 두 길이의 합을 이용한다.",
    stem: "평평한 바닥에 높이 $12$ m인 가 기둥과 높이 $16$ m인 나 기둥이 수직으로 서 있다. 두 기둥의 밑점 사이는 $14$ m이다. 밑점을 잇는 선분의 내부에 있는 점 $P$에서 두 기둥의 꼭대기까지 각각 줄을 곧게 연결했더니 줄의 길이가 같았다. $P$에서 가 기둥의 밑점까지의 거리는 몇 m인가?",
    answer: 11,
    distractors: [3, 4, 7, 10],
    solution:
      "가 기둥 밑점에서 $P$까지의 거리를 $x$라 하면 나 기둥 쪽 거리는 $14-x$이다. 피타고라스 정리에 따라 두 줄 길이의 제곱이 같으므로 $12^2+x^2=16^2+(14-x)^2$이다. $x^2$을 양변에서 빼면 $28x=308$이므로 $x=11$이다.",
    solve(stem) {
      const [short, tall, between] = readNumbers(
        stem,
        /높이 \$(\d+).*높이 \$(\d+).*밑점 사이는 \$(\d+)/,
      );
      const groundDifference = ((tall + short) * (tall - short)) / between;
      return (between + groundDifference) / 2;
    },
  }),
  construction({
    key: "quartiles-after-two-opposite-shifts",
    title: "양 끝 자료를 서로 다르게 바꾼 뒤 사분위수 구하기",
    grade: "중3",
    section: "상자그림",
    difficulty: "심화중",
    basis:
      "처음의 위아래 묶음을 옮긴 뒤 다시 정렬하여 새 사분위수의 순서를 확인한다.",
    stem: "작은 것부터 $2,4,6,7,8,10,13$인 일곱 자료가 있다. 처음 배열의 첫 세 자료에는 각각 $3$을 더하고, 마지막 세 자료에서는 각각 $2$를 뺀다. 가운데 자료는 그대로 둔다. 새 자료를 정렬하고, 중앙값을 제외한 아래쪽과 위쪽 세 자료의 중앙값을 각각 제1사분위수와 제3사분위수로 정할 때, 두 사분위수의 차는?",
    answer: 3,
    distractors: [4, 5, 6, 7],
    solution:
      "바뀐 자료는 처음 순서대로 $5,7,9,7,6,8,11$이다. 다시 정렬하면 $5,6,7,7,8,9,11$이다. 아래쪽과 위쪽 세 자료의 가운데는 각각 $6$, $9$이므로 차는 $3$이다.",
    solve(stem) {
      const values = readNumbers(
        stem,
        /부터 \$(\d+),(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\$/,
      );
      const [up, down] = readNumbers(
        stem,
        /각각 \$(\d+)\$을 더하고.*각각 \$(\d+)\$를 뺀다/,
      );
      const shifted = values.map(
        (value, i) => value + (i < 3 ? up : i > 3 ? -down : 0),
      );
      const rank = (i: number) =>
        shifted.find(
          (value) =>
            shifted.filter((other) => other < value).length <= i &&
            shifted.filter((other) => other <= value).length > i,
        );
      return (rank(5) ?? NaN) - (rank(1) ?? NaN);
    },
  }),
  construction({
    key: "variance-of-two-merged-groups",
    title: "평균이 다른 두 묶음의 통계로 전체 분산 복원",
    grade: "중3",
    section: "대푯값과 산포도",
    difficulty: "심화중",
    basis:
      "두 묶음의 평균을 전체 평균에 맞춰 다시 잡고, 묶음 안과 묶음 사이의 편차를 함께 반영한다.",
    stem: "가와 나는 각각 $3$개씩 모은 자료 묶음이다. 가의 평균은 $4$, 분산은 $\\dfrac{2}{3}$이고, 나의 평균은 $10$, 분산은 $\\dfrac{8}{3}$이다. 여섯 자료 전부를 한 묶음으로 보았을 때 분산이 $\\dfrac{k}{3}$이면 $k$는?",
    answer: 32,
    distractors: [5, 27, 37, 64],
    solution:
      "전체 평균은 $(4+10)\\div2=7$이다. 가에서 원래 편차를 $d$라 하면 전체 평균에 대한 편차는 $d-3$이다. 가의 원래 편차 합은 $0$이라서 제곱을 펼쳤을 때 일차항의 합은 $0$이고, 제곱의 합은 $2+3\\times9=29$가 된다. 나도 편차에 $3$을 더하면 제곱의 합은 $8+3\\times9=35$이다. 전체 분산은 $(29+35)\\div6=32/3$이므로 $k=32$이다.",
    solve(stem) {
      const [
        count,
        meanA,
        numeratorA,
        divisorA,
        meanB,
        numeratorB,
        divisorB,
        scale,
      ] = readNumbers(
        stem,
        /각각 \$(\d+)\$개씩.*가의 평균은 \$(\d+)\$, 분산은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$.*나의 평균은 \$(\d+)\$, 분산은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$.*분산이 \$\\dfrac\{k\}\{(\d+)\}/,
      );
      const sum = count * (meanA + meanB);
      const squareSumA = count * (numeratorA / divisorA + meanA ** 2);
      const squareSumB = count * (numeratorB / divisorB + meanB ** 2);
      const variance =
        (squareSumA + squareSumB) / (2 * count) - (sum / (2 * count)) ** 2;
      const answer = Math.round(scale * variance);
      return Math.abs(scale * variance - answer) < 1e-9 ? answer : NaN;
    },
  }),
  construction({
    key: "unpainted-faces-around-one-vertex",
    title: "한 꼭짓점에 닿는 면을 칠한 뒤 공유 모서리로 정다면체 고르기",
    grade: "중1",
    section: "정다면체",
    difficulty: "심화상",
    basis:
      "삼각형 면을 가진 세 정다면체에서 색칠한 면과 안 칠한 면이 만나는 모서리를 구별한다.",
    stem: "모든 면이 정삼각형인 정다면체에서 꼭짓점 하나를 골라 그 꼭짓점에 닿는 면을 모두 칠했다. 칠한 면의 변에 해당하지 않는 모서리는 $20$개이다. 칠하지 않은 면은 몇 개인가?",
    answer: 15,
    distractors: [5, 8, 20, 25],
    solution:
      "선택한 꼭짓점에 닿는 면이 $q$개라면, 그 꼭짓점에 붙은 모서리 $q$개는 양쪽 면이 모두 칠해진다. 칠한 삼각형마다 선택한 꼭짓점 맞은편의 변 하나는 칠하지 않은 면과 맞닿으므로 한쪽만 칠해진 모서리도 $q$개이다. 정사면체, 정팔면체, 정이십면체의 전체 모서리 수는 각각 $6,12,30$이고 $q$는 각각 $3,4,5$이다. 양쪽 모두 안 칠한 모서리는 각각 $0,4,20$개이므로 정이십면체이고, 안 칠한 면은 $20-5=15$개이다.",
    solve(stem) {
      const [unpaintedEdges] = readNumbers(
        stem,
        /칠한 면의 변에 해당하지 않는 모서리는 \$(\d+)\$개/,
      );
      const choices = [
        [4, 3],
        [8, 4],
        [20, 5],
      ].filter(
        ([faces, painted]) =>
          3 * (faces - painted) === 2 * unpaintedEdges + painted,
      );
      return choices.length === 1 ? choices[0][0] - choices[0][1] : NaN;
    },
  }),
  construction({
    key: "first-draw-color-controls-replacement",
    title: "첫 공 색에 따라 달라지는 반환 규칙에서 두 빨간 공",
    grade: "중2",
    section: "확률의 계산",
    difficulty: "심화상",
    basis:
      "첫 공을 돌려놓는 조건에 따라 뒤 두 번의 표본 수가 달라져 세 순서의 확률을 따로 더한다.",
    stem: "상자에 빨간 공 $4$개와 파란 공 $3$개가 있다. 공을 한 개씩 모두 세 번 뽑는다. 첫 번째에 뽑은 공이 빨간색이면 그 공을 돌려놓고, 파란색이면 돌려놓지 않는다. 두 번째에 뽑은 공은 색과 관계없이 돌려놓지 않는다. 세 번 중 빨간 공을 뽑은 횟수가 정확히 두 번일 확률이 $\\dfrac{k}{245}$일 때 $k$는?",
    answer: 122,
    distractors: [80, 82, 110, 126],
    solution:
      "가능한 색의 순서는 빨강-빨강-파랑, 빨강-파랑-빨강, 파랑-빨강-빨강이다. 처음 두 순서의 확률은 각각 $\\dfrac47\\times\\dfrac47\\times\\dfrac36=\\dfrac8{49}$, $\\dfrac47\\times\\dfrac37\\times\\dfrac46=\\dfrac8{49}$이다. 세 번째 순서의 확률은 $\\dfrac37\\times\\dfrac46\\times\\dfrac35=\\dfrac6{35}$이다. 더하면 $\\dfrac{122}{245}$이므로 $k=122$이다.",
    solve(stem) {
      const [red, blue, scale] = readNumbers(
        stem,
        /빨간 공 \$(\d+)\$개와 파란 공 \$(\d+)\$개.*dfrac\{k\}\{(\d+)\}/,
      );
      const balls = Array.from({ length: red + blue }, (_, i) => i);
      let replacedFirst = 0;
      let removedFirst = 0;
      for (const first of balls) {
        const next =
          first < red ? balls : balls.filter((ball) => ball !== first);
        let successes = 0;
        for (const second of next) {
          for (const third of next) {
            const reds = [first, second, third].filter(
              (ball) => ball < red,
            ).length;
            if (second !== third && reds === 2) successes++;
          }
        }
        if (first < red) replacedFirst += successes;
        else removedFirst += successes;
      }
      const n = balls.length;
      const numerator = (n - 2) * replacedFirst + n * removedFirst;
      const k = (scale * numerator) / (n * n * (n - 1) * (n - 2));
      return Number.isSafeInteger(k) ? k : NaN;
    },
  }),
  construction({
    key: "crossing-chords-and-three-inscribed-angles",
    title: "교차하는 두 현과 원주각 관계로 남은 각 구하기",
    grade: "중3",
    section: "원주각의 활용",
    difficulty: "심화상",
    basis:
      "교차한 현의 각을 호의 중심각으로 옮기고 세 원주각 관계를 이용해 나머지 호를 결정한다.",
    choiceUnit: "^\\circ",
    stem: "한 원 위에 네 점 $A,B,C,D$가 이 순서대로 놓여 있다. 두 현 $AC$와 $BD$의 교점을 $E$라 한다. $\\angle AEB=80^\\circ$이고, $\\angle BAC$는 $\\angle CBD$의 $2$배이며, $\\angle ADB$는 $\\angle CBD$보다 $8^\\circ$ 작다. $\\angle ACD$의 크기는?",
    answer: 12,
    distractors: [24, 36, 44, 80],
    solution:
      "$\\angle CBD=t$라 하면 순서대로 이어지는 호 $AB,BC,CD$의 중심각은 각각 $2(t-8^\\circ)$, $4t$, $2t$이다. 두 현의 교차각 $\\angle AEB$는 마주 보는 호 $AB$와 $CD$의 중심각의 합의 절반이므로 $80^\\circ=(t-8^\\circ)+t$에서 $t=44^\\circ$이다. 세 호의 중심각을 합하면 $72^\\circ+176^\\circ+88^\\circ=336^\\circ$이다. 남은 호 $DA$의 중심각은 $24^\\circ$이므로 $\\angle ACD=12^\\circ$이다.",
    solve(stem) {
      const [crossing, ratio, gap] = readNumbers(
        stem,
        /angle AEB=(\d+)\^\\circ.*의 \$(\d+)\$배.*보다 \$(\d+)\^\\circ/,
      );
      // E's exterior angle in triangle AED is AEB. The angles at A and D
      // there are CBD and ADB. Then use AEB's triangle to find ABD = ACD.
      const cbd = (crossing + gap) / 2;
      return 180 - crossing - ratio * cbd;
    },
  }),
  construction({
    key: "common-root-and-gap-between-other-roots",
    title: "공통 정수 해와 서로 다른 해의 차를 만족하는 두 식",
    grade: "중3",
    section: "이차방정식의 풀이",
    difficulty: "심화상",
    basis:
      "공통 해와 나머지 해의 차로 가능한 계수를 찾고, 같은 계수는 한 번만 센다.",
    stem: "두 이차방정식 $x^2-18x+a=0$, $x^2-bx+24=0$은 각각 서로 다른 두 양의 정수 해를 갖고, 두 식에 공통인 해가 하나 있다. 각 방정식에서 그 공통 해를 뺀 나머지 해 두 개의 차의 절댓값은 $7$이다. 가능한 모든 서로 다른 $b$의 값을 더하면?",
    answer: 36,
    distractors: [7, 11, 25, 47],
    solution:
      "공통 해를 $r$, 다른 해를 $s$라 하고 $(x-r)(x-s)=x^2-(r+s)x+rs$로 전개해 계수를 비교한다. 첫째 식의 다른 해는 $18-r$, 둘째 식의 다른 해는 $24/r$이다. $r<18$이며 $r$은 $24$의 약수이므로 $1,2,3,4,6,8,12$가 후보이다. 각각에서 두 다른 해의 차의 절댓값은 $7,4,7,8,8,7,4$이다. 따라서 $r=1,3,8$이다. 둘째 식에서 두 해를 더하면 $b$이므로 $b$는 각각 $25,11,11$이다. 서로 다른 값의 합은 $25+11=36$이다.",
    solve(stem) {
      const [sum, product, gap] = readNumbers(
        stem,
        /x\^2-(\d+)x\+a=0.*x\^2-bx\+(\d+)=0.*절댓값은 \$(\d+)\$/,
      );
      const possible = new Set<number>();
      for (let r = 1; r < sum; r++) {
        for (let other = 1; other <= product; other++) {
          const firstOther = sum - r;
          if (
            r * other === product &&
            other !== r &&
            firstOther !== r &&
            (firstOther - other) ** 2 === gap ** 2
          )
            possible.add(r + other);
        }
      }
      return [...possible].reduce((total, b) => total + b, 0);
    },
  }),
];
