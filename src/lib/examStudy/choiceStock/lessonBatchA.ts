import { readNumbers } from "../families/multipleChoice/shared";
import { construction } from "./constructions";

export const LESSON_BATCH_A = [
  construction({
    key: "same-prime-written-with-two-bases",
    title: "두 밑에서 센 지수와 실제 소인수 개수 구별",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화하",
    basis:
      "밑을 같은 소수로 통일한 뒤 처음 지수의 합과 실제 소인수의 개수를 비교한다.",
    stem: "$2^a\\times4^b=2^{18}$이고 $a+b=11$이다. $a,b$가 자연수일 때 $a-b$의 값은?",
    answer: -3,
    distractors: [3, 4, 7, -7],
    solution:
      "$4$ 하나는 $2$ 두 개의 곱이므로 왼쪽에서 곱한 $2$는 $a+2b$개이다. $a+2b=18$에서 $a+b=11$을 빼면 $b=7$이다. $a=4$이므로 차는 $-3$이다.",
    solve(stem) {
      const [power, total] = readNumbers(stem, /2\^\{(\d+)\}.*a\+b=(\d+)/);
      for (let a = 1; a < total; a++) {
        const b = total - a;
        if (2 ** a * 4 ** b === 2 ** power) return a - b;
      }
      return NaN;
    },
  }),
  construction({
    key: "expression-value-from-a-single-combination",
    title: "문자를 각각 모르고도 두 식의 차 읽기",
    grade: "중1",
    section: "문자의 사용과 식의 값",
    difficulty: "심화하",
    basis:
      "두 식에 대입할 값이 일부만 주어졌을 때 필요한 식 전체를 주어진 식의 배수로 나타낸다.",
    stem: "$2a+3b=22$일 때, $(5a+7b+3)-(a+b-2)$의 값은?",
    answer: 49,
    distractors: [39, 44, 45, 71],
    solution:
      "괄호 앞의 뺄셈에 주의하여 정리하면 $4a+6b+5=2(2a+3b)+5$이다. $2a+3b=22$를 대입하면 $49$이다.",
    solve(stem) {
      const [p, q, value, a, b, c, d, e, f] = readNumbers(
        stem,
        /(\d+)a\+(\d+)b=(\d+).*\((\d+)a\+(\d+)b\+(\d+)\)-\((\d*)a\+(\d*)b-(\d+)\)/,
      );
      const first = (x: number, y: number) => a * x + b * y + c;
      const second = (x: number, y: number) => (d || 1) * x + (e || 1) * y - f;
      const atA = first(value / p, 0) - second(value / p, 0);
      const atB = first(0, value / q) - second(0, value / q);
      return Math.abs(atA - atB) < 1e-9 ? atA : NaN;
    },
  }),
  construction({
    key: "read-repeated-leaf-as-two-observations",
    title: "중복 잎을 포함해 두 점수 묶음의 평균 차 계산",
    grade: "중1",
    section: "줄기와 잎 그림",
    difficulty: "심화하",
    basis:
      "잎의 중복을 유지하면서 지정된 두 줄기의 자료 개수와 값을 따로 읽어 평균을 비교한다.",
    stem: "줄기는 십의 자리, 잎은 일의 자리이다. 줄기 $2$의 잎은 $1,3,3,9$이고 줄기 $3$의 잎은 $0,2,7$이다. 줄기 $3$의 자료 평균에서 줄기 $2$의 자료 평균을 빼면?",
    answer: 9,
    distractors: [7, 8, 10, 12],
    solution:
      "줄기 $2$의 네 값은 $21,23,23,29$로 평균은 $96/4=24$이다. 줄기 $3$의 세 값은 $30,32,37$로 평균은 $99/3=33$이다. 따라서 차는 $33-24=9$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, g, h, i] = readNumbers(
        stem,
        /줄기 \$(\d+)\$의 잎은 \$(\d+),(\d+),(\d+),(\d+)\$이고 줄기 \$(\d+)\$의 잎은 \$(\d+),(\d+),(\d+)\$/,
      );
      return 10 * (f - a) + (g + h + i) / 3 - (b + c + d + e) / 4;
    },
  }),
  construction({
    key: "distinct-integers-minimum-in-frequency-table",
    title: "계급별 서로 다른 정수 자료의 최소 합",
    grade: "중1",
    section: "도수분포표",
    difficulty: "심화하",
    basis:
      "계급의 하한부터 서로 다른 자료를 배치하고 지정된 최댓값을 적용한다.",
    stem: "서로 다른 정수 자료가 여섯 개 있다. $10$ 이상 $15$ 미만인 계급의 도수는 $3$, $15$ 이상 $20$ 미만인 계급의 도수는 $2$, $20$ 이상 $25$ 미만인 계급의 도수는 $1$이다. 전체 최댓값이 $23$일 때 여섯 자료 합의 최솟값은?",
    answer: 87,
    distractors: [84, 83, 85, 90],
    solution:
      "첫 계급에서 가장 작은 서로 다른 정수 세 개는 $10,11,12$이고 둘째 계급에서는 $15,16$이다. 셋째 계급의 한 값은 전체 최댓값 $23$이다. 합은 $87$이다.",
    solve(stem) {
      const [loA, hiA, nA, loB, hiB, nB, loC, hiC, nC, max] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 미만인 계급의 도수는 \$(\d+)\$, \$(\d+)\$ 이상 \$(\d+)\$ 미만인 계급의 도수는 \$(\d+)\$, \$(\d+)\$ 이상 \$(\d+)\$ 미만인 계급의 도수는 \$(\d+)\$.*최댓값이 \$(\d+)\$/,
      );
      let best = Infinity;
      for (let mask = 0; mask < 1 << (max - loA); mask++) {
        const sample = [max];
        for (let k = 0; k < max - loA; k++)
          if (mask & (1 << k)) sample.push(loA + k);
        if (
          [
            [loA, hiA, nA],
            [loB, hiB, nB],
            [loC, hiC, nC],
          ].every(
            ([lo, hi, n]) =>
              sample.filter((v) => lo <= v && v < hi).length === n,
          )
        )
          best = Math.min(
            best,
            sample.reduce((sum, value) => sum + value, 0),
          );
      }
      return best;
    },
  }),
  construction({
    key: "cone-axes-swapped-from-one-triangle",
    title: "같은 직각삼각형에서 회전축을 바꾼 두 원뿔 비교",
    grade: "중1",
    section: "회전체",
    difficulty: "심화하",
    basis:
      "회전축과 밑면 반지름의 역할이 서로 바뀌는 점을 이용해 두 원뿔의 크기를 비교한다.",
    stem: "직각을 끼는 두 변의 길이가 $5$, $12$인 한 직각삼각형을 각각의 직각변을 축으로 한 바퀴씩 돌려 원뿔 두 개를 만든다. 밑면이 더 넓은 쪽의 높이를 밑면이 더 좁은 쪽의 높이에서 빼면?",
    answer: 7,
    distractors: [5, 12, -7, 17],
    solution:
      "길이가 $5$인 변이 축이면 반지름은 $12$, 높이는 $5$이다. 길이가 $12$인 변이 축이면 반지름은 $5$, 높이는 $12$이다. 밑면이 좁은 쪽과 넓은 쪽의 높이 차는 $12-5=7$이다.",
    solve(stem) {
      const sides = readNumbers(stem, /길이가 \$(\d+)\$, \$(\d+)\$인/);
      const cones = sides.map((height, i) => ({
        height,
        areaFactor: sides[1 - i] ** 2,
      }));
      cones.sort((a, b) => a.areaFactor - b.areaFactor);
      return cones[0].height - cones[1].height;
    },
  }),
  construction({
    key: "inverse-work-rate-with-stopped-taps",
    title: "일부 수도꼭지가 멈춘 뒤 반비례 관계 복원",
    grade: "중1",
    section: "반비례 관계 y=a/x의 그래프",
    difficulty: "심화하",
    basis: "수도꼭지 수와 시간의 반비례 관계를 중간에 남은 작업량에 적용한다.",
    stem: "같은 양의 물을 분당 내는 수도꼭지 $6$개를 함께 틀면 빈 물통을 $20$분에 채운다. 빈 물통에 처음 $8$분 동안은 $6$개를 모두 틀고, 이후 그중 $2$개를 잠근 뒤 남은 수도꼭지로 끝까지 채운다. 처음부터 몇 분이 걸리는가?",
    answer: 26,
    distractors: [18, 20, 28, 30],
    solution:
      "남은 물은 수도꼭지 $6$개로 $12$분 동안 채울 양이다. 같은 양을 채우는 데 수도꼭지 수와 시간은 반비례하므로 $4$개로 채우는 시간은 $6\\times12\\div4=18$분이다. 처음 $8$분을 합하면 $26$분이다.",
    solve(stem) {
      const [n, t, partial, repeatedN, stopped] = readNumbers(
        stem,
        /수도꼭지 \$(\d+)\$개.*\$(\d+)\$분에 채운다.*처음 \$(\d+)\$분.*\$(\d+)\$개를 모두.*\$(\d+)\$개를 잠근/,
      );
      if (n !== repeatedN) return NaN;
      let volume = 0;
      for (let minute = 1; minute <= n * t; minute++) {
        volume += minute <= partial ? n : n - stopped;
        if (volume === n * t) return minute;
      }
      return NaN;
    },
  }),
  construction({
    key: "negative-pair-product-under-order",
    title: "음수 두 수의 순서 제약에서 곱의 최댓값",
    grade: "중2",
    section: "부등식",
    difficulty: "심화하",
    basis:
      "음수의 절댓값을 양수로 바꾸어 크기 조건을 함께 적용한 뒤 허용된 곱을 비교한다.",
    stem: "정수 $a,b$에 대하여 $a<b<0$이고 $a+b=-8$이다. $|a|\\ge2|b|$일 때 가능한 $ab$의 최댓값은?",
    answer: 12,
    distractors: [7, 15, 16, 24],
    solution:
      "$a,b$가 모두 음수이므로 $|a|+|b|=8$이다. 또 $|a|\\ge2|b|$이므로 $3|b|\\le8$이다. 따라서 $b=-1$이면 $a=-7$, $b=-2$이면 $a=-6$으로 두 경우뿐이다. 곱 $7,12$ 중 최댓값은 $12$이다.",
    solve(stem) {
      const [sum, ratio] = readNumbers(
        stem,
        /a\+b=(-\d+).*\|a\|\\ge(\d+)\|b\|/,
      );
      let greatest = -Infinity;
      for (let b = sum + 1; b < 0; b++) {
        const a = sum - b;
        if (a < b && Math.abs(a) >= ratio * Math.abs(b))
          greatest = Math.max(greatest, a * b);
      }
      return greatest;
    },
  }),
  construction({
    key: "sum-and-difference-hidden-in-system",
    title: "합과 차가 묶인 연립방정식에서 두 해의 곱",
    grade: "중2",
    section: "연립방정식의 풀이",
    difficulty: "심화하",
    basis: "같은 합을 묶음째 대입하고 차를 복원한 뒤 두 미지수를 결정한다.",
    stem: "두 자연수 $x,y$는 $x+y=17$, $3(x+y)-2(x-y)=37$을 만족한다. $xy$의 값은?",
    answer: 60,
    distractors: [35, 65, 72, 91],
    solution:
      "둘째 식에 $x+y=17$을 넣으면 $51-2(x-y)=37$이므로 $x-y=7$이다. 두 식을 더하면 $2x=24$이고 $x=12$, $y=5$이다. 곱은 $60$이다.",
    solve(stem) {
      const [s, m, n, k] = readNumbers(
        stem,
        /x\+y=(\d+).*?(\d+)\(x\+y\)-(\d+)\(x-y\)=(\d+)/,
      );
      for (let x = 1; x < s; x++) {
        const y = s - x;
        if (m * (x + y) - n * (x - y) === k) return x * y;
      }
      return NaN;
    },
  }),
  construction({
    key: "two-receipts-with-opposite-price-changes",
    title: "두 가격이 반대로 바뀐 뒤 영수증 비교",
    grade: "중2",
    section: "연립방정식의 활용(가격, 개수, 증감, 도형)",
    difficulty: "심화하",
    basis:
      "바뀐 가격의 영향을 각 구입 개수만큼 반영해 두 영수증을 같은 시점의 식으로 맞춘다.",
    stem: "가 과자 $3$봉지와 나 과자 $2$봉지는 합해 $14000$원이었다. 이후 한 봉지 가격이 가는 $500$원 오르고 나는 $1000$원 내렸다. 바뀐 가격으로 가 $2$봉지와 나 $4$봉지를 사면 $17000$원이다. 바뀐 나 과자 한 봉지 가격은?",
    answer: 3000,
    distractors: [2000, 2500, 4000, 5000],
    solution:
      "이전의 가와 나 과자 가격을 각각 $x,y$원이라 하자. $3x+2y=14000$이고 $2(x+500)+4(y-1000)=17000$이므로 $x+2y=10000$이다. 두 식을 빼면 $2x=4000$이고 $x=2000$, $y=4000$이다. 바뀐 나 과자 가격은 $3000$원이다.",
    solve(stem) {
      const [a, b, total, up, down, c, d, now] = readNumbers(
        stem,
        /\$(\d+)\$봉지와 나 과자 \$(\d+)\$봉지는 합해 \$(\d+)\$원.*가는 \$(\d+)\$원 오르고 나는 \$(\d+)\$원 내렸다.*가 \$(\d+)\$봉지와 나 \$(\d+)\$봉지를 사면 \$(\d+)\$/,
      );
      const firstNow = total + a * up - b * down;
      return (a * now - c * firstNow) / (a * d - c * b);
    },
  }),
  construction({
    key: "parallelogram-three-angle-ratio-by-diagonal",
    title: "평행사변형 대각선 아래 위 각의 대응과 비",
    grade: "중2",
    section: "평행사변형의 성질",
    difficulty: "심화하",
    basis:
      "마주 보는 변의 평행과 이웃한 내각의 합으로 대각선에 의해 나뉜 각의 비를 적용한다.",
    choiceUnit: "^\\circ",
    stem: "평행사변형 $ABCD$의 $\\angle DAB=75^\\circ$이고, 대각선 $AC$에 대하여 $\\angle BCA$는 $\\angle BAC$의 $2$배이다. $\\angle ACD$의 크기는?",
    answer: 25,
    distractors: [35, 50, 75, 105],
    solution:
      "$\\angle ABC=180^\\circ-75^\\circ=105^\\circ$이다. 삼각형 $ABC$에서 남은 두 각의 합은 $75^\\circ$이고 비가 $1:2$이므로 $\\angle BAC=25^\\circ$이다. $AB$와 $CD$가 평행이므로 엇각인 $\\angle ACD$도 $25^\\circ$이다.",
    solve(stem) {
      const [a, ratio] = readNumbers(
        stem,
        /angle DAB=(\d+)\^\\circ.*의 \$(\d+)\$배/,
      );
      // BCA equals DAC and ACD equals BAC by parallel lines.
      return a / (1 + ratio);
    },
  }),
];
