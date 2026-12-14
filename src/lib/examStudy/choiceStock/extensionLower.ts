import { readNumbers } from "../families/multipleChoice/shared";
import { construction } from "./constructions";

export const EXTENSION_LOWER = [
  construction({
    key: "equation-revision-swaps-unknown-constants",
    title: "상수의 차를 복원해 두 상수를 바꾼 방정식의 해 구하기",
    grade: "중1",
    section: "일차방정식의 활용(해의 응용)",
    difficulty: "심화하",
    basis:
      "기존 해를 대입해 상수 각각이 아닌 차를 알아내고, 그 차로 바뀐 방정식을 푼다.",
    stem: "$4(x-2)+a=2x+b$의 해는 $x=5$이다. 방정식을 $4(x+2)+b=2x+a$로 바꾸었을 때 그 해는?",
    answer: -5,
    distractors: [-6, -4, -3, 5],
    solution:
      "처음 식에 $x=5$를 대입하면 $12+a=10+b$이므로 $b-a=2$이다. 바뀐 식은 $2x=a-b-8=-10$이므로 $x=-5$이다.",
    solve(stem) {
      const [m, d, n, start, mm, dd, nn] = readNumbers(
        stem,
        /\$(\d+)\(x-(\d+)\)\+a=(\d+)x\+b\$의 해는 \$x=(\d+)\$.*\$(\d+)\(x\+(\d+)\)\+b=(\d+)x\+a\$/,
      );
      if (m === n || mm === nn) return NaN;
      // Setting a to zero preserves the original constant difference.
      const b = m * (start - d) - n * start;
      for (let x = -100; x <= 100; x++)
        if (mm * (x + dd) + b === nn * x) return x;
      return NaN;
    },
  }),
  construction({
    key: "distinct-equation-solutions-with-a-fixed-gap",
    title: "두 방정식 해의 순서가 바뀌는 두 경우",
    grade: "중1",
    section: "일차방정식의 활용(해의 응용)",
    difficulty: "심화하",
    basis:
      "두 해를 같은 매개변수로 나타내고 절댓값 조건의 두 방향을 모두 적용한다.",
    stem: "두 방정식 $4(x+2)=3x+a$와 $5(x-1)=2x+2a$의 해의 차의 절댓값이 $5$이다. 가능한 자연수 $a$를 모두 더하면?",
    answer: 58,
    distractors: [14, 29, 44, 73],
    solution:
      "첫째 방정식의 해는 $a-8$, 둘째의 해는 $(2a+5)/3$이다. 차의 절댓값이 $5$이므로 $|a-29|=15$이다. 따라서 $a=14$ 또는 $a=44$이고 합은 $58$이다.",
    solve(stem) {
      const [m, n, p, q, r, s, k, gap] = readNumbers(
        stem,
        /\$(\d+)\(x\+(\d+)\)=(\d+)x\+a\$와 \$(\d+)\(x-(\d+)\)=(\d+)x\+(\d+)a\$.*절댓값이 \$(\d+)\$/,
      );
      let sum = 0;
      const slope = q - s - k * (m - p);
      const intercept = -(q - s) * m * n - (m - p) * q * r;
      if (!slope || m === p || q === s) return NaN;
      const bound = Math.ceil(
        (Math.abs(intercept) + gap * Math.abs((m - p) * (q - s))) /
          Math.abs(slope),
      );
      for (let a = 1; a <= bound; a++) {
        const first = (a - m * n) * (q - s);
        const second = (k * a + q * r) * (m - p);
        if (Math.abs(first - second) === gap * Math.abs((m - p) * (q - s)))
          sum += a;
      }
      return sum;
    },
  }),
  construction({
    key: "cyclic-interior-angle-built-from-a-diagonal",
    title: "원에 내접한 사각형에서 대각선이 가른 두 각 합치기",
    grade: "중3",
    section: "원주각의 활용",
    difficulty: "심화하",
    basis:
      "대각선을 기준으로 같은 꼭짓점의 각을 나누고, 원주각이 받는 호의 길이 관계로 각을 복원한다.",
    choiceUnit: "^\\circ",
    stem: "원에 내접하는 볼록사각형 $ABCD$에서 $\\angle ADC=60^\\circ$, $\\angle BAC=24^\\circ$, $\\angle ACD=31^\\circ$이다. $\\angle BCD$의 크기는?",
    answer: 67,
    distractors: [36, 55, 60, 84],
    solution:
      "원에 내접한 사각형의 마주 보는 각의 합은 $180^\\circ$이므로 $\\angle ABC=120^\\circ$이다. 삼각형 $ABC$에서 $\\angle ACB=36^\\circ$이다. 대각선 $AC$는 볼록사각형 내부에 있으므로 $\\angle BCD=36^\\circ+31^\\circ=67^\\circ$이다.",
    solve(stem) {
      const [d, a, c] = readNumbers(
        stem,
        /angle ADC=(\d+)\^\\circ.*angle BAC=(\d+)\^\\circ.*angle ACD=(\d+)\^\\circ/,
      );
      const arcAB = 2 * d - 2 * a;
      const arcAD = 2 * c;
      return (arcAB + arcAD) / 2;
    },
  }),
  construction({
    key: "midpoint-of-arc-on-a-semicircle",
    title: "반원의 일부 호를 이등분한 뒤 원주각 합치기",
    grade: "중3",
    section: "원주각의 활용",
    difficulty: "심화하",
    basis: "지름이 만드는 직각과 한 호를 이등분했을 때의 원주각을 연결한다.",
    choiceUnit: "^\\circ",
    stem: "$AB$를 지름으로 하는 원에서 점 $C$가 $A,B$와 다른 점이고 $\\angle CAB=32^\\circ$이다. $B$를 지나지 않는 호 $AC$의 중점이 $D$일 때, $\\angle DAB$의 크기는?",
    answer: 61,
    distractors: [29, 45, 58, 64],
    solution:
      "지름 $AB$에 대한 원주각 $\\angle ACB$는 직각이므로 $\\angle ABC=58^\\circ$이다. 호 $DC$는 호 $AC$의 절반이므로 $\\angle DAC=29^\\circ$이다. $\\angle DAB=\\angle DAC+\\angle CAB=61^\\circ$이다.",
    solve(stem) {
      const [angle] = readNumbers(stem, /angle CAB=(\d+)\^\\circ/);
      const arcBC = 2 * angle;
      const arcAD = (180 - arcBC) / 2;
      return (180 - arcAD) / 2;
    },
  }),
  construction({
    key: "diameter-symmetry-of-a-perpendicular-chord",
    title: "지름이 현을 수직이등분할 때 양쪽 원주각",
    grade: "중3",
    section: "원주각의 활용",
    difficulty: "심화하",
    basis:
      "지름이 만드는 직각으로 한 각을 찾고, 지름에 대한 현의 대칭으로 다른 쪽 각을 찾는다.",
    choiceUnit: "^\\circ",
    stem: "$AB$가 지름인 원에서 현 $CD$가 지름 $AB$와 수직으로 만난다. $C,D$는 지름 위에 놓이지 않는다. $\\angle BAC=28^\\circ$일 때 $\\angle CBD$의 크기는?",
    answer: 124,
    distractors: [56, 62, 90, 118],
    solution:
      "$\\angle ACB=90^\\circ$이므로 $\\angle CBA=62^\\circ$이다. 지름 $AB$는 현 $CD$를 수직이등분하므로 $C,D$는 $AB$에 대해 대칭이다. 따라서 $\\angle ABD=62^\\circ$이고 $\\angle CBD=124^\\circ$이다.",
    solve(stem) {
      const [a] = readNumbers(stem, /angle BAC=(\d+)\^\\circ/);
      // BC and BD cut equal arcs out of the two semicircles.
      return (360 - 2 * (2 * a)) / 2;
    },
  }),
  construction({
    key: "radical-coefficient-in-a-half-open-range",
    title: "정수인 근호의 계수 범위로 원래 수 찾기",
    grade: "중3",
    section: "근호를 포함한 식의 계산",
    difficulty: "심화하",
    basis:
      "동류 근호로 정리한 뒤 제곱수 조건과 양 끝의 포함 여부를 함께 적용한다.",
    stem: "자연수 $n,k$가 $\\sqrt{12n}+\\sqrt{27}=k\\sqrt3$, $8\\le k<16$을 만족한다. 가능한 모든 $n$의 값을 더하면?",
    answer: 86,
    distractors: [50, 70, 81, 135],
    solution:
      "식의 양변을 $\\sqrt3$으로 나누면 $2\\sqrt n+3=k$이다. $k$가 정수이면 $\\sqrt n$이 유리수이고, 자연수의 제곱근이 유리수이면 정수이다. 범위에 맞는 $\\sqrt n$은 $3,4,5,6$이므로 가능한 $n$의 합은 $9+16+25+36=86$이다.",
    solve(stem) {
      const [a, b, d, lo, hi] = readNumbers(
        stem,
        /sqrt\{(\d+)n\}\+\\sqrt\{(\d+)\}=k\\sqrt\{?(\d+)\}?\$, \$(\d+)\\le k<(\d+)/,
      );
      let sum = 0;
      for (let k = lo; k < hi; k++) {
        const rest = k * Math.sqrt(d) - Math.sqrt(b);
        const value = rest ** 2 / a;
        if (rest > 0 && Math.abs(value - Math.round(value)) < 1e-9)
          sum += Math.round(value);
      }
      return sum;
    },
  }),
  construction({
    key: "signs-from-product-sum-and-ratio",
    title: "세 곱의 부호와 합으로 세 수의 부호 복원",
    grade: "중1",
    section: "유리수의 곱셈",
    difficulty: "심화하",
    basis:
      "두 곱의 부호에서 세 번째 곱의 부호를 정한 뒤 총합을 이용해 가능한 부호를 고른다.",
    stem: "정수 $a,b,c$의 절댓값은 각각 $3,4,6$이고 $c>0$이다. $ab$와 $bc$의 부호가 서로 다르고 $ab+bc+ca=-6$일 때 $a+b+c$는?",
    answer: 7,
    distractors: [-7, 1, 5, 13],
    solution:
      "$ab$와 $bc$의 부호가 다르므로 $a$와 $c$도 서로 반대 부호이다. $c=6$이므로 $a=-3$이다. 그러면 $ab+bc+ca=3b-18=-6$이므로 $b=4$이다. 세 수의 합은 $7$이다.",
    solve(stem) {
      const [a, b, c, target] = readNumbers(
        stem,
        /각각 \$(\d+),(\d+),(\d+)\$.*ab\+bc\+ca=(-?\d+)/,
      );
      const results = [-a, a].flatMap((x) =>
        [-b, b]
          .filter((y) => x * y * y * c < 0 && x * y + y * c + c * x === target)
          .map((y) => x + y + c),
      );
      return results.length === 1 ? results[0] : NaN;
    },
  }),
  construction({
    key: "paired-parabolas-with-mirrored-linear-coefficients",
    title: "서로 대칭인 두 포물선의 관측값으로 두 계수 구하기",
    grade: "중3",
    section: "이차함수 y=ax^2+bx+c의 그래프",
    difficulty: "심화하",
    basis:
      "일차항의 부호가 반대인 두 함수의 관측값에서 서로 다른 계수 관계를 얻는다.",
    stem: "$f(x)=x^2+bx+c$, $g(x)=x^2-bx+c$이다. $f(3)+g(1)=34$이고 $f(2)=15$일 때, $f(-1)-g(3)$의 값은?",
    answer: -10,
    distractors: [-12, -8, 8, 10],
    solution:
      "$f(3)+g(1)=10+2b+2c=34$이므로 $b+c=12$이다. $f(2)=4+2b+c=15$이므로 $2b+c=11$이다. 따라서 $b=-1$, $c=13$이고 $f(-1)=15$, $g(3)=25$이므로 차는 $-10$이다.",
    solve(stem) {
      const [p, q, sum, r, value, s, t] = readNumbers(
        stem,
        /f\((-?\d+)\)\+g\((-?\d+)\)=(-?\d+).*f\((-?\d+)\)=(-?\d+).*f\((-?\d+)\)-g\((-?\d+)\)/,
      );
      const rhs = sum - p ** 2 - q ** 2 - 2 * (value - r ** 2);
      const b = rhs / (p - q - 2 * r);
      // The constant cancels in the requested difference.
      return s ** 2 - t ** 2 + (s + t) * b;
    },
  }),
];
