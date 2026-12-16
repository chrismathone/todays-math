import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_DIVISION_AND_EXPRESSION_CONSTRUCTIONS = [
  construction({
    key: "minimum-quotient-gap-after-the-divisor-changes-sign",
    title: "나누는 수의 부호가 바뀔 때 두 몫의 차 줄이기",
    grade: "중1",
    section: "유리수의 나눗셈",
    difficulty: "심화상",
    basis:
      "고친 분모가 양수가 되는 후보만 남긴 뒤 원래 몫과 고친 몫의 차를 비교한다.",
    stem: "$1$ 이상 $9$ 이하인 자연수 $n$에 대해 $-\\dfrac35$을 $-\\dfrac n{20}$으로 나눈다. 나누는 수에 $\\dfrac14$을 더해 다시 계산했을 때 몫의 부호가 반대로 되는 경우만 생각한다. 원래 몫에서 다시 계산한 몫을 뺀 값의 최솟값은?",
    answer: 10,
    distractors: [5, 8, 12, 15],
    solution:
      "원래 몫은 양수이다. 새 몫이 음수가 되려면 새로 나누는 수 $(5-n)/20$이 양수여야 하므로 $n=1,2,3,4$이다. 두 몫은 각각 $12/n$과 $-12/(5-n)$이다. 원래 몫에서 새 몫을 빼면 $n=1,4$일 때 $15$, $n=2,3$일 때 $10$이다. 따라서 최솟값은 $10$이다.",
    solve(stem) {
      const [low, high, a, b, d, p, q] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*-\\dfrac(\d)(\d).*n\{(\d+)\}.*\\dfrac(\d)(\d)\$을 더해/,
      );
      let least = Infinity;
      for (let n = low; n <= high; n++) {
        const changed = p * d - q * n;
        if (changed > 0)
          least = Math.min(
            least,
            (a * d) / (b * n) + (a * d * q) / (b * changed),
          );
      }
      return least;
    },
  }),
  construction({
    key: "split-a-fixed-volume-between-two-capacities-with-a-fixed-bottle-count",
    title: "서로 다른 두 병을 함께 써서 정해진 병 수로 옮겨 담기",
    grade: "중1",
    section: "유리수의 나눗셈",
    difficulty: "심화중",
    basis:
      "큰 병 한 개 분량을 작은 병 두 개로 바꿀 때 전체 병 수가 어떻게 달라지는지 따라간다.",
    stem: "주스 $15$ L를 $\\dfrac34$ L 병과 $\\dfrac32$ L 병에 나누어 담았더니 병을 모두 $16$개 사용했다. 병은 모두 가득 차고 남은 주스는 없었다. 작은 병에 담은 주스는 모두 몇 L인가?",
    answer: 9,
    distractors: [4, 6, 10, 12],
    solution:
      "큰 병에만 담으면 $15\\div(3/2)=10$병이다. 큰 병 한 병 분량을 작은 병 두 개에 담으면 전체 병 수가 하나 늘어난다. 전체를 $16$병으로 만들려면 큰 병 여섯 병 분량을 바꾸어야 한다. 따라서 작은 병에 담은 주스는 $6\\times(3/2)=9$ L이다.",
    solve(stem) {
      const [total, a, b, c, d, count] = readNumbers(
        stem,
        /주스 \$(\d+)\$ L를 \$\\dfrac(\d)(\d)\$ L 병과 \$\\dfrac(\d)(\d)\$ L 병.*모두 \$(\d+)\$개/,
      );
      const hits = [];
      for (let small = 1; small < count; small++) {
        if (small * a * d + (count - small) * c * b === total * b * d)
          hits.push((small * a) / b);
      }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  construction({
    key: "equal-nonzero-remainders-with-a-common-rational-cup-size",
    title: "두 주스를 같은 컵으로 나누어 남은 양이 같아지는 크기 찾기",
    grade: "중1",
    section: "유리수의 나눗셈",
    difficulty: "심화중",
    basis:
      "서로 같은 나머지를 지운 양의 차가 컵 크기의 배수여야 한다는 점으로 후보를 좁힌다.",
    stem: "두 통에 각각 $\\dfrac{19}{12}$ L와 $\\dfrac{29}{12}$ L의 주스가 있다. 두 통의 주스를 섞지 않고 같은 크기의 컵에 각각 가득 담을 수 있는 만큼 담는다. 컵 하나의 크기가 $\\dfrac n{12}$ L이고 $n$은 $2$ 이상 $10$ 이하인 자연수일 때, 두 통에 남은 양이 서로 같고 $0$이 아닌 모든 $n$을 더하면?",
    answer: 17,
    distractors: [7, 12, 15, 20],
    solution:
      "$1/12$ L를 한 단위로 보면 두 통에는 $19$와 $29$단위가 있다. $n$씩 나누고 남은 양이 같으려면 담기 전 차이인 $10$이 $n$의 배수여야 한다. 범위 안의 $10$의 약수는 $2,5,10$이고 $19$는 셋 중 어느 것으로도 나누어떨어지지 않는다. 따라서 나머지가 모두 양수인 세 경우의 합은 $17$이다.",
    solve(stem) {
      const [first, second, low, high] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\}\{12\}.*\\dfrac\{(\d+)\}\{12\}.*\$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let sum = 0;
      for (let n = low; n <= high; n++)
        if (first % n !== 0 && first % n === second % n) sum += n;
      return sum;
    },
  }),
  construction({
    key: "recover-two-digits-from-mirrored-place-value-readings",
    title: "자릿수가 다른 두 기록에서 새로운 세 자리 수 읽기",
    grade: "중1",
    section: "문자의 사용과 식의 값",
    difficulty: "심화상",
    basis:
      "같은 숫자라도 놓인 자리에 따라 달라지는 값을 식으로 표현하고 두 기록의 차에서 공통항을 지운다.",
    stem: "$a,b$는 각각 $0$이 아닌 한 자리 숫자이다. 숫자를 차례대로 $a,b,a$로 쓴 세 자리 수는 $b,a,a$로 쓴 세 자리 수보다 $180$ 크다. 처음 세 자리 수의 세 숫자의 합이 $16$일 때, $b,a,b$를 차례대로 쓴 세 자리 수는?",
    answer: 464,
    distractors: [446, 466, 646, 664],
    solution:
      "두 수를 식으로 쓰면 $101a+10b$와 $11a+100b$이다. 차가 $90(a-b)=180$이므로 $a-b=2$이다. 처음 수의 숫자 합 $2a+b=16$에서 $a=6,b=4$이다. 따라서 $b,a,b$를 차례대로 쓰면 $464$이다.",
    solve(stem) {
      const [gap, total] = readNumbers(
        stem,
        /수보다 \$(\d+)\$ 크다.*합이 \$(\d+)\$/,
      );
      const answers = [];
      for (let a = 1; a <= 9; a++)
        for (let b = 1; b <= 9; b++) {
          if (
            Number(`${a}${b}${a}`) - Number(`${b}${a}${a}`) === gap &&
            2 * a + b === total
          )
            answers.push(Number(`${b}${a}${b}`));
        }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "recover-board-width-and-spacing-after-splitting-one-row-into-two",
    title: "판을 두 줄로 나누었을 때 달라지는 간격과 끝 여백 세기",
    grade: "중1",
    section: "문자의 사용과 식의 값",
    difficulty: "심화상",
    basis:
      "같은 판을 다시 놓아도 폭의 합은 같고, 줄 수 변화가 안쪽 간격과 양끝 여백에 다르게 작용한다.",
    stem: "폭이 모두 $a$ cm인 판 $8$개를 한 줄에 놓았다. 같은 줄에서 이웃한 판 사이에는 $b$ cm, 한 줄의 양끝에는 각각 $5$ cm의 여백을 둔다. 한 줄의 폭은 판과 간격, 양끝 여백을 모두 포함한 $84$ cm이다. 같은 판을 한 개 이상씩 두 줄에 나누어 놓고 같은 간격과 여백 규칙을 쓰니 두 줄의 폭의 합이 $88$ cm였다. $a+b$는?",
    answer: 10,
    distractors: [4, 6, 8, 14],
    solution:
      "한 줄에는 판 사이 간격이 $7$개이고 여백이 $2$개이다. 두 줄에서는 판 사이 간격이 모두 $6$개이고 여백은 $4$개이다. 판 자체의 폭의 합은 같고, 두 줄에서 간격 한 개가 빠지며 여백 $10$ cm가 추가된다. 폭의 증가가 $4$ cm이므로 $b=6$이다. 처음 폭 $8a+7b+10=84$에서 $a=4$이고 합은 $10$이다.",
    solve(stem) {
      const [n, p, first, second] = readNumbers(
        stem,
        /판 \$(\d+)\$개.*각각 \$(\d+)\$ cm의 여백.*포함한 \$(\d+)\$ cm.*합이 \$(\d+)\$ cm/,
      );
      const changes = [];
      for (let split = 1; split < n; split++) {
        const gaps = split - 1 + (n - split - 1);
        const b = second - 4 * p - (first - 2 * p);
        const spacing = b / (gaps - (n - 1));
        changes.push((first - 2 * p - (n - 1) * spacing) / n + spacing);
      }
      return new Set(changes).size === 1 ? changes[0] : NaN;
    },
  }),
  construction({
    key: "recover-odd-grid-row-count-from-exactly-one-even-index",
    title: "짝수 행 또는 짝수 열에만 표시한 칸에서 행 수 되찾기",
    grade: "중1",
    section: "문자의 사용과 식의 값",
    difficulty: "심화상",
    basis:
      "문자로 나타낸 홀수 행·열의 개수를 각각 홀수 번호와 짝수 번호로 나누어 중복 없이 표현한다.",
    stem: "격자의 행은 $2a+1$개, 열은 $2b+1$개이고 두 개수의 합은 $14$이다. 행의 수는 열의 수보다 작고 $a,b$는 자연수이다. 행과 열에 각각 $1$부터 번호를 붙였다. 행 번호와 열 번호 중 정확히 하나만 짝수인 칸이 $22$개일 때, 행은 몇 개인가?",
    answer: 5,
    distractors: [3, 4, 7, 9],
    solution:
      "짝수 행은 $a$개, 홀수 행은 $a+1$개이고, 짝수 열은 $b$개, 홀수 열은 $b+1$개이다. 표시한 칸은 $a(b+1)+(a+1)b=2ab+a+b$개이다. 전체 행과 열의 수를 더해 $a+b=6$이고, $2ab+6=22$에서 $ab=8$이다. $a<b$이므로 $(a,b)=(2,4)$이고 행은 $5$개이다.",
    solve(stem) {
      const [total, marked] = readNumbers(
        stem,
        /두 개수의 합은 \$(\d+)\$.*칸이 \$(\d+)\$개/,
      );
      const answers = [];
      for (let rows = 3; 2 * rows < total; rows += 2) {
        let count = 0;
        for (let r = 1; r <= rows; r++)
          for (let c = 1; c <= total - rows; c++) if (r % 2 !== c % 2) count++;
        if (count === marked) answers.push(rows);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
];
