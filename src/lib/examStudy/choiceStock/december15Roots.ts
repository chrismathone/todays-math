import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_ROOT_CONSTRUCTIONS = [
  construction({
    key: "when-doubling-and-discarding-root-decimals-do-not-commute",
    title: "제곱근의 소수 부분을 버리는 순서를 바꾸면 값이 달라지는 때",
    grade: "중3",
    section: "제곱근의 뜻과 성질",
    difficulty: "심화중",
    basis:
      "정수 부분을 두 배 하는 결과와 두 배를 한 뒤 정수 부분을 취하는 결과가 달라지는 제곱근의 중간 경계를 적용한다.",
    stem: "$16$ 이상 $35$ 이하의 자연수 $n$으로 두 값을 만든다. 가는 $\\sqrt{n}$의 소수 부분을 버린 뒤 $2$배 한 값이다. 나는 $\\sqrt{4n}$의 소수 부분을 버린 값이다. 가와 나가 서로 다른 $n$은 몇 개인가?",
    answer: 9,
    distractors: [4, 5, 8, 11],
    solution:
      "나에서 소수 부분을 버리기 전의 값은 $2\\sqrt{n}$이다. $\\sqrt n$의 소수 부분이 $0.5$ 이상이면 나가 가보다 $1$ 크다. 정수 부분이 $4$이면 $4.5^2=20.25$ 이상 $25$ 미만인 자연수 $21$부터 $24$까지이다. 정수 부분이 $5$이면 $5.5^2=30.25$ 이상인 $31$부터 $35$까지이므로 모두 $4+5=9$개이다.",
    solve(stem) {
      const [low, high, scale, inside] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*뒤 \$(\d+)\$배.*\\sqrt\{(\d+)n\}/,
      );
      let count = 0;
      for (let n = low; n <= high; n++)
        if (
          scale * Math.floor(Math.sqrt(n)) !==
          Math.floor(Math.sqrt(inside * n))
        )
          count++;
      return count;
    },
  }),
  construction({
    key: "exactly-two-integer-square-root-iterations",
    title: "두 번까지 자연수이고 세 번째에는 아니게 되는 제곱근 계산",
    grade: "중3",
    section: "제곱근의 뜻과 성질",
    difficulty: "심화중",
    basis:
      "양의 제곱근을 거듭 취할 때 두 단계와 세 단계에서 필요한 거듭제곱 조건을 구별한다.",
    stem: "$2$ 이상 $10000$ 이하의 자연수 $n$에서 시작한다. 양의 제곱근을 한 번 취한 값과 두 번 취한 값은 모두 자연수이지만, 세 번 취한 값은 자연수가 아닌 $n$은 몇 개인가?",
    answer: 7,
    distractors: [2, 6, 8, 9],
    solution:
      "두 번 취한 결과가 자연수 $m$이면 처음 수는 $m^4$이다. 범위에 드는 $m$은 $2$부터 $10$까지다. 세 번째 결과가 자연수인 경우는 $m$이 제곱수인 $4,9$일 때이다. 따라서 $9$개 중 $2$개를 제외해 $7$개이다.",
    solve(stem) {
      const [low, high] = readNumbers(stem, /\$(\d+)\$ 이상 \$(\d+)\$ 이하/);
      let total = 0;
      for (let n = low; n <= high; n++) {
        const first = Math.sqrt(n),
          second = Math.sqrt(first);
        if (
          Number.isInteger(first) &&
          Number.isInteger(second) &&
          !Number.isInteger(Math.sqrt(second))
        )
          total++;
      }
      return total;
    },
  }),
  construction({
    key: "both-roots-in-an-asymmetric-open-interval",
    title: "서로 다른 두 근을 한 열린 구간 안에 두는 상수의 개수",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화중",
    basis:
      "근의 공식에서 중심과 퍼지는 거리를 구하고, 중심까지 더 가까운 구간 끝을 경계로 적용한다.",
    stem: "$k$는 정수이다. 이차방정식 $x^2-8x+k=0$의 서로 다른 두 실근이 모두 $1$보다 크고 $6$보다 작을 때, 가능한 $k$는 몇 개인가?",
    answer: 3,
    distractors: [2, 4, 5, 8],
    solution:
      "두 근은 $4\\pm\\sqrt{16-k}$이다. 작은 근이 $1$보다 크려면 근호의 값이 $3$보다 작아야 하고, 큰 근이 $6$보다 작으려면 $2$보다 작아야 한다. 서로 다른 두 근을 갖는 조건까지 합하면 $0<16-k<4$이다. 따라서 $12<k<16$이고 $k$는 $13,14,15$로 세 개이다.",
    solve(stem) {
      const [twiceAxis, low, high] = readNumbers(
        stem,
        /x\^2-(\d+)x\+k.*\$(\d+)\$보다 크고 \$(\d+)\$보다 작/,
      );
      const center = twiceAxis / 2;
      // The roots are positive, so their product k is positive and below high squared.
      let count = 0;
      for (let k = 1; k < high * high; k++) {
        const evaluate = (x: number) => x * x - twiceAxis * x + k;
        if (
          low < center &&
          center < high &&
          evaluate(center) < 0 &&
          evaluate(low) > 0 &&
          evaluate(high) > 0
        )
          count++;
      }
      return count;
    },
  }),
  construction({
    key: "one-shared-root-for-an-integer-linear-coefficient",
    title: "정수 계수를 조건으로 두 이차방정식의 공통근 고르기",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화중",
    basis:
      "첫 방정식의 두 근을 둘째 식에 각각 대입하고 정수 조건으로 가능한 값을 선택한다.",
    stem: "두 이차방정식 $2x^2-7x+3=0$, $3x^2+kx+9=0$이 공통인 근을 가진다. $k$가 정수일 때 $k$의 값은?",
    answer: -12,
    distractors: [-20, -19, -9, 12],
    solution:
      "첫 식의 두 근은 $(7\\pm\\sqrt{49-24})/4$에서 $1/2,3$이다. $1/2$를 둘째 식에 대입하면 $3/4+k/2+9=0$에서 $k=-39/2$로 정수가 아니다. $3$을 대입하면 $27+3k+9=0$이므로 $k=-12$이다.",
    solve(stem) {
      const [a, b, c, d, e] = readNumbers(
        stem,
        /\$(\d+)x\^2-(\d+)x\+(\d+)=0\$.*\$(\d+)x\^2\+kx\+(\d+)=0\$/,
      );
      const found = [];
      // A positive rational root of the first equation is between 1/a and the root sum b/a.
      for (let k = -Math.ceil((d * b) / a + e * a); k < 0; k++) {
        // Eliminating x² fixes the only possible common nonzero root.
        const numerator = d * c - a * e,
          denominator = a * k + d * b;
        if (
          denominator &&
          a * numerator ** 2 -
            b * numerator * denominator +
            c * denominator ** 2 ===
            0
        )
          found.push(k);
      }
      return found.length === 1 ? found[0] : NaN;
    },
  }),
  construction({
    key: "product-of-two-images-of-quadratic-roots",
    title: "두 근을 다른 이차식에 넣어 얻은 값의 곱",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화중",
    basis:
      "근마다 원래 등식으로 제곱항을 줄인 뒤 근의 공식에서 나타나는 두 값의 곱을 계산한다.",
    stem: "$2x^2-6x-4=0$의 두 근을 $a,b$라 한다. $P(x)=4x^2-10x-3$일 때 $P(a)P(b)$의 값은?",
    answer: 47,
    distractors: [17, 30, 64, 81],
    solution:
      "두 근에서는 $2x^2=6x+4$이므로 $P(x)=(12x+8)-10x-3=2x+5$이다. 근의 공식으로 두 근은 $(3\\pm\\sqrt{17})/2$이다. 따라서 $P(a),P(b)$는 $8+\\sqrt{17}$과 $8-\\sqrt{17}$이고, 그 곱은 $64-17=47$이다.",
    solve(stem) {
      const [a, b, c, d, e, f] = readNumbers(
        stem,
        /\$(\d+)x\^2-(\d+)x-(\d+)=0.*P\(x\)=(\d+)x\^2-(\d+)x-(\d+)/,
      );
      // After reduction P(x) = mx + q. Use the root sum and product of the original equation.
      const m = (d * b) / a - e,
        q = (d * c) / a - f;
      return m * m * (-c / a) + m * q * (b / a) + q * q;
    },
  }),
  construction({
    key: "align-the-midpoint-of-reciprocal-roots",
    title: "두 근의 역수에 같은 수를 더해 원래 가운데와 맞추기",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화중",
    basis:
      "근의 합과 곱에서 역수인 두 수의 합을 얻고, 더한 값이 두 수의 가운데를 이동시키는 양을 구한다.",
    stem: "$x^2-6x+4=0$의 두 근을 $a,b$라 한다. 두 수 $\\dfrac1a+t$, $\\dfrac1b+t$의 평균이 두 근 $a,b$의 평균과 같을 때, $4t$는?",
    answer: 9,
    distractors: [3, 6, 12, 18],
    solution:
      "근의 공식에서 두 근은 $3+\\sqrt5$, $3-\\sqrt5$이다. 합은 $6$, 곱은 $4$이고, 역수의 합은 $(a+b)/(ab)=6/4=3/2$이다. 옮긴 뒤 평균은 $3/4+t$이고 원래 평균은 $3$이므로 $t=9/4$, 따라서 $4t=9$이다.",
    solve(stem) {
      const [linear, constant, scale] = readNumbers(
        stem,
        /x\^2-(\d+)x\+(\d+)=0.*\$(\d+)t\$는/,
      );
      const half = linear / 2,
        radical = Math.sqrt(half ** 2 - constant);
      const reciprocalMean = (1 / (half + radical) + 1 / (half - radical)) / 2;
      const value = (half - reciprocalMean) * scale;
      return Math.abs(value - Math.round(value)) < 1e-9
        ? Math.round(value)
        : NaN;
    },
  }),
];
