import assert from "node:assert/strict";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export function readNumbers(text: string, pattern: RegExp) {
  const match = pattern.exec(text);
  assert(match, "검산에 필요한 조건을 발문에서 찾을 수 없습니다.");
  return match.slice(1).map(Number);
}

export const border = m3({
  code: "m3-inset-square-half",
  section: "근호를 포함한 식의 계산",
  difficulty: "심화중",
  title: "남은 넓이가 절반인 정사각형 테두리",
  insight:
    "넓이 비의 제곱근을 길이 비로 해석하고, 양쪽 테두리의 폭을 분리해 경곗값과 정확히 비교한다.",
  content: m`넓이가 $72$인 정사각형 판의 네 변에서 같은 폭만큼 안쪽으로 들어가 각 변에 평행한 선을 그었다. 가운데 남은 정사각형의 넓이는 판 넓이의 절반이다. 테두리의 폭을 구하고, 폭이 $1$보다 큰지 어림값 없이 설명하시오.`,
  expected: m`폭은 $3\sqrt{2}-3$이고 $1$보다 크다.`,
  steps: [
    m`바깥 정사각형의 한 변은 $\sqrt{72}=6\sqrt{2}$이다.`,
    m`안쪽 넓이는 $72\div2=36$이므로 안쪽 한 변은 $6$이다. 변의 길이는 양수이므로 양의 제곱근을 택한다.`,
    m`바깥 변에 수직으로 판을 가로지르면 같은 폭의 테두리를 양쪽에서 한 번씩 지나므로 변의 길이 차는 폭의 두 배이다.`,
    m`따라서 폭은 $(6\sqrt{2}-6)\div2=3\sqrt{2}-3$이다. 이 폭으로 줄이면 안쪽 변이 실제로 $6$이 된다.`,
    m`$3\sqrt{2}$와 $4$는 양수이고 $18>16$이므로 $3\sqrt{2}>4$이다. 따라서 폭은 $1$보다 크다.`,
  ],
  methods: [
    mark(
      m`안쪽 길이 $6$을 구하고 양쪽 폭을 빼어 폭 $3\sqrt{2}-3$을 구한다.`,
      m`두 정사각형 중 한 변의 길이만 바르게 구한다.`,
      "안쪽과 바깥쪽의 길이의 비로 폭을 구한다.",
      "두 변 길이의 차 전체를 한쪽 폭으로 쓴다.",
    ),
    mark(
      m`양수의 제곱을 비교해 $18>16$을 얻고 폭이 $1$보다 큼을 설명한다.`,
      m`비교를 $3\sqrt{2}$와 $4$의 대소로 바꾼다.`,
      "폭이 경곗값일 때 안쪽 넓이와 주어진 넓이를 직접 비교한다.",
      "제곱근을 반올림해 정확한 대소의 근거로 쓴다.",
    ),
  ],
  calculate(text) {
    const [area, limit] = readNumbers(
      text,
      /넓이가 \$(\d+)\$.*넓이는 판 넓이의 절반.*폭이 \$(\d+)\$/u,
    );
    const inside = Math.sqrt(area / 2);
    const residual = inside + 2 * limit;
    assert(
      Number.isInteger(inside) && inside % 2 === 0 && area > residual ** 2,
    );
    return {
      answer:
        m`폭은 $` +
        inside / 2 +
        m`\sqrt{2}-` +
        inside / 2 +
        "$이고 $" +
        limit +
        "$보다 크다.",
      facts: [
        [inside / 2 + m`\sqrt{2}-` + inside / 2],
        [area / 4 + ">" + (residual / 2) ** 2],
      ],
    };
  },
});

export const reciprocal = m3({
  code: "m3-conjugate-reciprocal-threshold",
  section: "근호를 포함한 식의 계산",
  difficulty: "심화상",
  title: "두 근호의 차와 합이 만드는 엄격한 경계",
  insight:
    "양수인 비의 역수를 취해 비교 방향을 확인하고, 유리화 뒤 연속한 두 정수 사이에서 엄격한 경계를 찾는다.",
  content: m`자연수 $n$에 대하여 $\dfrac{1}{n}<\dfrac{\sqrt{7}-\sqrt{5}}{\sqrt{7}+\sqrt{5}}$가 되도록 하려 한다. 이를 만족하는 가장 작은 $n$을 구하시오. 우변을 소수로 어림하지 말고, 바로 앞 자연수가 조건을 만족하지 않는 이유도 설명하시오.`,
  expected: "가장 작은 자연수는 $12$이다.",
  steps: [
    m`$\sqrt{7}>\sqrt{5}$이므로 우변이 양수이다. 양변의 역수를 취하면 부등호의 방향이 바뀌어 $n>\dfrac{\sqrt{7}+\sqrt{5}}{\sqrt{7}-\sqrt{5}}$이다.`,
    m`역수의 분자와 분모에 $\sqrt{7}+\sqrt{5}$를 곱하면 분모는 $7-5=2$가 된다.`,
    m`분자는 $(\sqrt{7}+\sqrt{5})^2=12+2\sqrt{35}$이므로 역수는 $6+\sqrt{35}$이다.`,
    m`$25<35<36$이므로 $5<\sqrt{35}<6$이다. 따라서 $11<6+\sqrt{35}<12$이다.`,
    m`$12$는 역수보다 크고 $11$은 역수보다 작다. $11$ 이하의 모든 자연수도 조건을 만족하지 않으므로 가장 작은 값은 $12$이다.`,
  ],
  methods: [
    mark(
      m`양수의 역수 비교로 부등호 방향을 바꾸고 우변의 역수를 $6+\sqrt{35}$로 나타낸다.`,
      "역수를 취한 뒤 부등호의 방향을 바르게 쓴다.",
      "양의 분모를 교차로 곱한 뒤 같은 근호식으로 정리한다.",
      "역수를 취해도 부등호 방향이 같다고 본다.",
    ),
    mark(
      m`$25<35<36$에서 경계 양옆의 정수를 확인해 $12$가 최소이고 $11$은 탈락함을 보인다.`,
      "만족하는 값은 구했지만 직전 자연수를 배제하지 못한다.",
      "두 경곗값을 각각 원래 부등식에 넣고 양수의 제곱을 비교한다.",
      "경곗값을 반올림한 정수가 정답이라고 본다.",
    ),
  ],
  calculate(text) {
    const [a, b, c, d] = readNumbers(
      text,
      /\\sqrt\{(\d+)\}-\\sqrt\{(\d+)\}\}\{\\sqrt\{(\d+)\}\+\\sqrt\{(\d+)\}/u,
    );
    assert(a === c && b === d && a - b === 2);
    const qualifies = (n: number) => (n - 1) ** 2 * a > (n + 1) ** 2 * b;
    assert(!qualifies(1)); // Both sides before squaring are nonnegative.
    let n = 2;
    while (!qualifies(n)) n++;
    const root = Math.floor(Math.sqrt(a * b));
    assert(root ** 2 < a * b && a * b < (root + 1) ** 2);
    return {
      answer: "가장 작은 자연수는 $" + n + "$이다.",
      facts: [
        [(a + b) / 2 + m`+\sqrt{` + a * b + "}"],
        [root ** 2 + "<" + a * b + "<" + (root + 1) ** 2],
      ],
    };
  },
});

export const stretch = m3({
  code: "m3-graph-display-procedures",
  section: "이차함수와 그래프",
  difficulty: "심화중",
  title: "같은 포물선을 그리는 서로 다른 화면 조정",
  insight:
    "그래프의 함숫값과 원래 표시점의 이동을 구별해, 화면에서 겹치는 두 조정도 대응점으로 가려낼 수 있음을 설명한다.",
  content: m`그래프 $y=3x^2$의 각 점을 화면에 옮겼다. 가는 각 점의 $x$좌표만 $2$배 하고, 나는 $y$좌표만 $\frac{1}{4}$배 한다. 다는 $x$좌표를 $\frac{1}{2}$배 하고 $y$좌표를 $\frac{1}{8}$배 한다. 옮긴 그래프가 $(4,12)$를 지난다. 가능한 방법을 모두 고르고, 원래 점 $(2,12)$에 표시를 붙여 두었다면 옮긴 표시점의 좌표로 방법을 하나로 정할 수 있는지 설명하시오.`,
  expected:
    "가는 $(4,12)$, 나는 $(2,3)$으로 표시점을 옮긴다. 가능한 방법은 가와 나이며 표시점으로 구별할 수 있다.",
  steps: [
    "화면의 $x$좌표가 $4$인 점에 대응하는 원래 점의 $x$좌표를 방법마다 찾는다.",
    "가에서는 원래 $x=2$가 화면의 $x=4$로 옮겨진다. 높이는 그대로이므로 화면의 높이는 $3\\times2^2=12$이다.",
    m`나에서는 원래 $x=4$가 그대로이고 높이는 $3\times4^2\div4=12$이다. 다에서는 원래 $x=8$이 대응하고 높이는 $3\times8^2\div8=24$이다.`,
    m`따라서 가와 나만 $(4,12)$를 지난다. 실제로 가의 식은 $y=3(x/2)^2$이고 나의 식은 $y=3x^2\div4$여서 같은 그래프이다.`,
    m`그러나 원래 점 $(2,12)$의 표시가 가에서는 $(4,12)$이고 나에서는 $(2,3)$이다. 표시가 어느 위치에 있는지 보면 두 방법을 구별할 수 있다.`,
  ],
  methods: [
    mark(
      "방법별로 화면의 $x=4$에 대응하는 입력을 찾고 높이 $12$, $12$, $24$를 확인한다.",
      "두 방법의 화면 높이를 바르게 구한다.",
      "세 화면의 식을 각각 만들어 점을 대입한다.",
      "세 방법에서 화면 입력과 원래 입력을 모두 같게 놓는다.",
    ),
    mark(
      "같은 그래프에 남는 두 방법에서 표시점 $(4,12)$와 $(2,3)$이 달라 방법을 구별할 수 있음을 설명한다.",
      "한 방법의 표시점만 맞힌다.",
      "두 방법이 표시점의 가로와 세로 중 어느 쪽을 보존하는지 비교한다.",
      "그래프가 같으므로 표시점도 같다고 단정한다.",
    ),
  ],
  calculate(text) {
    const [a, x1, y2, x3, y3, x, y, p, q] = readNumbers(
      text,
      /\$y=(\d+)x\^2\$.*\$x\$좌표만 \$(\d+)\$배.*\\frac\{1\}\{(\d+)\}.*\\frac\{1\}\{(\d+)\}.*\\frac\{1\}\{(\d+)\}.*\$\((\d+),(\d+)\)\$를 지난다.*\$\((\d+),(\d+)\)\$/u,
    );
    assert.equal(a * p ** 2, q);
    const ordinates = [
      a * (x / x1) ** 2,
      (a * x ** 2) / y2,
      (a * (x * x3) ** 2) / y3,
    ];
    assert.deepEqual(
      ordinates.map((v) => v === y),
      [true, true, false],
    );
    const markers = [
      m`(` + p * x1 + "," + q + ")",
      "(" + p + "," + q / y2 + ")",
    ];
    return {
      answer:
        "가는 $" +
        markers[0] +
        "$, 나는 $" +
        markers[1] +
        "$으로 표시점을 옮긴다. 가능한 방법은 가와 나이며 표시점으로 구별할 수 있다.",
      facts: [[String(ordinates[2])], markers],
    };
  },
});

export const meeting = m3({
  code: "m3-opposite-parabola-one-crossing",
  section: "이차함수와 그래프",
  difficulty: "심화상",
  title: "두 포물선이 한 점에서 만나는 수평 이동",
  insight:
    "한 교점이라는 조건을 두 제곱의 합이 갖는 하한과 등호 조건으로 해석해 이동 방향 두 가지를 모두 복원한다.",
  content: m`포물선 $y=x^2$를 $x$축에 대하여 대칭이동한 뒤 $x$축 방향으로 $p$만큼, $y$축 방향으로 $8$만큼 평행이동한다. 옮긴 포물선이 처음 포물선과 정확히 한 점에서 만나도록 하는 모든 실수 $p$와 각각의 교점을 구하시오.`,
  expected: "$p=-4$이면 교점은 $(-2,4)$이고, $p=4$이면 교점은 $(2,4)$이다.",
  steps: [
    "옮긴 포물선은 $y=-(x-p)^2+8$이므로 교점의 가로 좌표는 $x^2+(x-p)^2=8$을 만족한다.",
    m`$x^2+(x-p)^2=2(x-\frac p2)^2+\frac{p^2}{2}$이고 제곱항은 $x=\frac p2$에서만 $0$이다.`,
    m`$\frac{p^2}{2}<8$이면 $\frac p2$의 양쪽에서 한 점씩 만나고, $\frac{p^2}{2}>8$이면 만날 수 없다.`,
    m`따라서 교점이 하나려면 $\frac{p^2}{2}=8$이어야 한다. $p^2=16$이므로 $p$는 $-4$ 또는 $4$이다.`,
    m`$x=\frac p2$, $y=x^2$이므로 교점은 각각 $(-2,4)$, $(2,4)$이다. 두 경우 모두 제곱항이 $0$인 곳에서만 두 그래프의 높이가 같다.`,
  ],
  methods: [
    mark(
      m`교점 조건을 $2(x-\frac p2)^2+\frac{p^2}{2}=8$로 바꾸고 꼭짓점에서만 제곱항이 사라짐을 설명한다.`,
      "교점 조건인 두 제곱의 합을 적는다.",
      "두 그래프의 높이 차가 가장 작은 위치를 평균 가로 좌표로 찾는다.",
      "평행이동의 가로 방향 부호를 틀린 식으로 시작한다.",
    ),
    mark(
      m`$p^2=16$에서 두 이동량을 얻어 교점 $(-2,4)$, $(2,4)$를 모두 확인한다.`,
      "이동량 하나와 그 교점을 찾는다.",
      "둘의 높이가 같은 서로 다른 두 점은 대칭 위치라는 사실을 이용한다.",
      "음수인 가로 이동은 허용되지 않는다고 본다.",
    ),
  ],
  calculate(text) {
    const [height] = readNumbers(
      text,
      /y=x\^2.*x\$축에 대하여 대칭이동.*\$y\$축 방향으로 \$(\d+)\$/u,
    );
    // Along the height difference, the roots come in pairs x and p-x.
    // One root forces equal horizontal offsets, which are half of p.
    const x = Math.sqrt(height / 2);
    assert(Number.isInteger(x));
    const p = 2 * x;
    const points = [
      "(-" + x + "," + x ** 2 + ")",
      "(" + x + "," + x ** 2 + ")",
    ];
    return {
      answer:
        "$p=-" +
        p +
        "$이면 교점은 $" +
        points[0] +
        "$이고, $p=" +
        p +
        "$이면 교점은 $" +
        points[1] +
        "$이다.",
      facts: [[m`\frac{p^2}{2}`], ["p^2=" + p ** 2, ...points]],
    };
  },
});

export const twoSums = m3({
  code: "m3-quadratic-even-odd-readings",
  section: "이차함수 y=ax^2+bx+c의 그래프",
  difficulty: "심화중",
  title: "마주 보는 입력에서 합과 차로 계수 되살리기",
  insight:
    "입력의 부호를 반대로 한 두 함숫값의 합과 차에서 각각 사라지는 항을 찾아 기록의 정합성을 판단한다.",
  content:
    "이차함수 $f(x)=ax^2+bx+c$에서 $f(1)+f(-1)=10$, $f(2)+f(-2)=22$, $f(2)-f(-2)=12$이다. 이 식을 구하고, 네 번째 기록 $f(1)-f(-1)=4$가 앞 기록들과 함께 성립할 수 있는지 설명하시오.",
  expected:
    "$f(x)=2x^2+3x+3$이다. $f(1)-f(-1)=6$이므로 네 번째 기록은 성립할 수 없다.",
  steps: [
    "입력의 부호가 바뀌어도 제곱항과 상수항은 그대로이고, 일차항의 부호만 바뀐다.",
    "두 합의 조건은 $2a+2c=10$, $8a+2c=22$이다.",
    "둘째 식에서 첫째 식을 빼면 $6a=12$이므로 $a=2$, 첫째 식에서 $c=3$이다.",
    "차를 구하면 제곱항과 상수항이 사라진다. $f(2)-f(-2)=4b=12$이므로 $b=3$이다.",
    "이 식에서는 $f(1)-f(-1)=2b=6$이다. 앞의 세 식으로 계수가 하나씩 정해지므로 네 번째 기록을 만족하는 다른 이차함수도 없다.",
  ],
  methods: [
    mark(
      "합에서 일차항을 없애 $a=2$, $c=3$을 유일하게 얻는다.",
      "두 합에 대한 식을 올바르게 세운다.",
      "합을 반으로 나눈 값 두 개를 비교한다.",
      "음수 입력의 제곱항까지 음수가 된다고 본다.",
    ),
    mark(
      "차로부터 $b=3$을 구하고 $f(1)-f(-1)=2b=6$으로 기록을 판정한다.",
      "$b=3$을 구했으나 네 번째 기록을 확인하지 않는다.",
      "두 함숫값을 따로 계산한 뒤 빼도 된다.",
      "함숫값 차를 입력에 상관없이 일정하다고 본다.",
    ),
  ],
  calculate(text) {
    const [sum1, sum2, diff2, claim] = readNumbers(
      text,
      /f\(1\)\+f\(-1\)=(\d+).*f\(2\)\+f\(-2\)=(\d+).*f\(2\)-f\(-2\)=(\d+).*f\(1\)-f\(-1\)=(\d+)/u,
    );
    const y2 = (sum2 + diff2) / 2;
    const yNeg2 = sum2 - y2;
    const b = (y2 - yNeg2) / 4;
    const y1 = sum1 / 2 + b;
    const a = (y2 - y1 - b) / 3;
    const c = y1 - a - b;
    const diff1 = y1 - (a - b + c);
    assert(diff1 !== claim);
    return {
      answer:
        "$f(x)=" +
        a +
        "x^2+" +
        b +
        "x+" +
        c +
        "$이다. $f(1)-f(-1)=" +
        diff1 +
        "$이므로 네 번째 기록은 성립할 수 없다.",
      facts: [
        ["a=" + a, "c=" + c],
        ["b=" + b, "2b=" + diff1],
      ],
    };
  },
});

export const signs = m3({
  code: "m3-quadratic-sign-only-samples",
  section: "이차함수 y=ax^2+bx+c의 그래프",
  difficulty: "심화상",
  title: "부호만 남은 네 측정값으로 계수 제한하기",
  insight:
    "대칭 입력의 부호 조건에서 상수를 위아래로 제한하고 정수 간격을 이용해 선형 항이 사라져야 함을 증명한다.",
  content:
    "정수 $b,c$에 대하여 $f(x)=x^2+bx+c$이다. $f(-2)$와 $f(2)$는 모두 양수이고 $f(-1)$과 $f(1)$은 모두 음수이다. 가능한 순서쌍 $(b,c)$를 모두 구하고, $b$가 다른 정수일 수 없는 이유를 설명하시오.",
  expected: "가능한 순서쌍은 $(0,-3)$, $(0,-2)$이다.",
  steps: [
    m`$x=-2,2$에서의 두 값 중 작은 값은 $4+c-2|b|$이다. 두 값 모두 양수이려면 정수 $c$에 대하여 $c\ge 2|b|-3$이다.`,
    m`$x=-1,1$에서의 두 값 중 큰 값은 $1+c+|b|$이다. 두 값 모두 음수이려면 $c\le -|b|-2$이다.`,
    m`따라서 $2|b|-3\le -|b|-2$이고 $3|b|\le1$이다. $b$는 정수이므로 $b=0$이다.`,
    m`$b=0$이면 $-3\le c\le -2$이므로 $c$는 $-3$ 또는 $-2$이다.`,
    "두 경우에 $4+c$는 각각 $1$과 $2$로 양수이고, $1+c$는 각각 $-2$와 $-1$로 음수이다. 따라서 두 순서쌍이 모두 성립한다.",
  ],
  methods: [
    mark(
      m`두 부호 조건을 $c\ge 2|b|-3$, $c\le -|b|-2$로 바꾸어 $3|b|\le1$을 얻는다.`,
      "양수 또는 음수 조건 중 한 쌍만 올바르게 정리한다.",
      "먼저 $b$의 부호를 나눈 뒤 같은 정수 범위를 찾아도 된다.",
      "엄격한 부등호에서 함숫값이 $0$인 경우를 허용한다.",
    ),
    mark(
      m`$b=0$, $-3\le c\le -2$를 얻고 두 후보의 부호를 다시 확인한다.`,
      "가능한 순서쌍 중 하나만 확인한다.",
      "후보를 넣어 대칭값 두 쌍을 한 번씩 계산한다.",
      "끝점 중 하나를 범위에서 빼버린다.",
    ),
  ],
  calculate(text) {
    const [r1, r, s1, s] = readNumbers(
      text,
      /f\(-(\d+)\).*\$f\((\d+)\)\$는 모두 양수.*f\(-(\d+)\).*\$f\((\d+)\)\$은 모두 음수/u,
    );
    assert(r1 === r && s1 === s && r > s);
    const bound = (r ** 2 - s ** 2 - 2) / (r + s);
    const result: string[] = [];
    for (let b = -Math.floor(bound); b <= Math.floor(bound); b++)
      for (let c = 1 - r ** 2; c <= -1 - s ** 2; c++) {
        const f = (x: number) => x * x + b * x + c;
        if (f(-r) > 0 && f(r) > 0 && f(-s) < 0 && f(s) < 0)
          result.push("(" + b + "," + c + ")");
      }
    assert.deepEqual(result, ["(0,-3)", "(0,-2)"]);
    return {
      answer: "가능한 순서쌍은 $" + result.join("$, $") + "$이다.",
      facts: [
        [r + s + m`|b|\le` + (r ** 2 - s ** 2 - 2)],
        [m`` + (1 - r ** 2) + m`\le c\le ` + (-1 - s ** 2)],
      ],
    };
  },
});

export const openWindow = m3({
  code: "m3-extrema-open-end-attainment",
  section: "이차함수의 최댓값과 최솟값",
  difficulty: "심화상",
  title: "한쪽 끝을 뺀 구간에 최솟값이 존재하는 때",
  insight:
    "구간 밖에 놓인 끝의 높이는 도달할 수 없음을 구별하고, 같은 높이가 닫힌 끝에서 다시 나타나는 경계를 판단한다.",
  content: m`이차함수 $f(x)=9-(x-2)^2$에서 $0<x\le t$인 부분을 생각한다. $t$는 양수이다. 이 부분에서 최댓값과 최솟값이 모두 존재하도록 하는 $t$의 범위를 구하시오. 그 범위에서 최댓값과 최솟값도 각각 구하시오.`,
  expected: "$t\\ge4$이다. 최댓값은 $9$이고 최솟값은 $9-(t-2)^2$이다.",
  steps: [
    "그래프의 축은 $x=2$이고 높이는 축에서 멀어질수록 낮아진다.",
    m`$0<t<4$이면 구간 안에서 모두 $|x-2|<2$이다. 따라서 $f(x)>5$인데, $0$에 가까운 양의 $x$를 택하면 높이도 $5$에 얼마든지 가까워지므로 최솟값이 없다.`,
    m`$t\ge4$이면 오른쪽 끝 $x=t$는 구간에 들어 있고, 축에서 $t-2$만큼 떨어져 있다.`,
    m`왼쪽의 모든 점은 축까지 거리가 $2$보다 작고, 오른쪽에서는 $x=t$가 가장 멀다. $t-2\ge2$이므로 최솟값은 $f(t)=9-(t-2)^2$이다.`,
    m`이때 꼭짓점의 입력 $x=2$도 허용되어 최댓값은 $9$이다. $t=4$에서도 $x=4$에서 최솟값 $5$를 실제로 얻는다.`,
  ],
  methods: [
    mark(
      m`$0<t<4$에서는 모든 높이가 $5$보다 크지만 $0$에 가까운 양의 입력에서 높이가 $5$에 가까워져 최솟값이 없음을 설명한다.`,
      m`$0$이 제외됨과 $f(0)=5$를 확인한다.`,
      "임의의 입력보다 높이가 더 낮은 양의 입력을 직접 정한다.",
      "구간에서 뺀 $x=0$을 최솟값을 만드는 입력으로 쓴다.",
    ),
    mark(
      m`$t\ge4$에서 오른쪽 끝과 꼭짓점이 포함됨을 확인하고 $9-(t-2)^2$와 $9$를 구한다.`,
      "끝점과 꼭짓점 중 하나의 높이만 올바르게 구한다.",
      "높이 $5$에 대한 포물선의 대칭 위치를 이용한다.",
      "$t=4$에서는 양 끝의 높이가 같다는 이유로 최솟값이 없다고 한다.",
    ),
  ],
  calculate(text) {
    const [h, p] = readNumbers(text, /f\(x\)=(\d+)-\(x-(\d+)\)\^2.*0<x\\le t/u);
    const cross = 2 * p;
    const f = (x: number) => h - (x - p) ** 2;
    assert.equal(f(cross), f(0));
    assert(f(cross - 1) > f(0) && f(cross + 1) < f(0));
    return {
      answer:
        m`$t\ge` +
        cross +
        "$이다. 최댓값은 $" +
        h +
        "$이고 최솟값은 $" +
        h +
        "-(t-" +
        p +
        ")^2$이다.",
      facts: [
        ["0<t<" + cross, String(f(0))],
        [m`t\ge` + cross, h + "-(t-" + p + ")^2"],
      ],
    };
  },
});

export const deviation = m3({
  code: "m3-extrema-output-deviation",
  section: "이차함수의 최댓값과 최솟값",
  difficulty: "심화중",
  title: "양쪽 높이에서 영에 같은 거리로 닿는 입력",
  insight:
    "정수 입력으로 얻는 제곱수만 남기고, 목표 높이 바로 위와 아래를 비교해 같은 오차를 내는 모든 입력을 구한다.",
  content: m`$x$는 정수이고 $f(x)=(x-2)^2-\frac{25}{2}$이다. $f(x)$와 $0$의 거리의 최솟값과 그때의 $x$를 모두 구하시오. 가장 작은 함숫값을 구하는 것과 왜 답이 다른지도 설명하시오.`,
  expected: m`거리의 최솟값은 $\frac{7}{2}$이고, 가능한 $x$는 $-2$, $-1$, $5$, $6$이다.`,
  steps: [
    m`거리 $|f(x)|$는 제곱수 $(x-2)^2$와 $\frac{25}{2}$의 차의 절댓값이다.`,
    m`정수 $x$에서 $(x-2)^2$는 음이 아닌 정수의 제곱이다. $\frac{25}{2}$ 바로 아래의 제곱은 $9$, 바로 위의 제곱은 $16$이다.`,
    m`$\frac{25}{2}-9=16-\frac{25}{2}=\frac{7}{2}$이다. $9$보다 작거나 $16$보다 큰 제곱은 그만큼보다 더 멀리 있다.`,
    "$|x-2|=3$ 또는 $|x-2|=4$이므로 가능한 $x$는 $-2$, $-1$, $5$, $6$이다.",
    m`가장 작은 함숫값은 꼭짓점의 $-\frac{25}{2}$이다. 이는 $0$에서 $\frac{25}{2}$만큼 떨어져 있으므로 거리를 가장 작게 만드는 값과 다르다.`,
  ],
  methods: [
    mark(
      m`$\frac{25}{2}$를 끼운 두 제곱 $9$, $16$의 차가 각각 $\frac{7}{2}$이고 바깥쪽 제곱은 더 멀다고 설명한다.`,
      "목표값을 끼우는 두 제곱 중 하나만 찾는다.",
      "두 제곱 사이의 중점을 구해 거리가 같음을 보인다.",
      "함숫값이 낮을수록 $0$에 가깝다고 본다.",
    ),
    mark(
      m`$|x-2|=3$과 $|x-2|=4$에서 각 입력을 모두 구하고 꼭짓점은 제외한다.`,
      "두 거리 중 하나에 해당하는 입력만 짝으로 구한다.",
      "대칭축 양쪽에서 같은 거리의 입력을 표시한다.",
      "제곱근의 양의 값만 남긴다.",
    ),
  ],
  calculate(text) {
    const [p, n, d] = readNumbers(
      text,
      /\(x-(\d+)\)\^2-\\frac\{(\d+)\}\{(\d+)\}/u,
    );
    const root = Math.floor(Math.sqrt(n / d));
    const nearby = [root, root + 1];
    const distances = nearby.map((k) => Math.abs(d * k * k - n));
    const best = Math.min(...distances);
    const inputs = nearby
      .flatMap((k, i) => (distances[i] === best ? [p - k, p + k] : []))
      .sort((a, b) => a - b);
    assert.equal(inputs.length, 4);
    const distance = m`\frac{` + best + "}{" + d + "}";
    return {
      answer:
        "거리의 최솟값은 $" +
        distance +
        "$이고, 가능한 $x$는 $" +
        inputs.join("$, $") +
        "$이다.",
      facts: [
        [distance, String(root ** 2), String((root + 1) ** 2)],
        nearby.map((k) => "|x-" + p + "|=" + k),
      ],
    };
  },
});

export const equalCards = m3({
  code: "m3-radical-balance-four-cards",
  section: "근호를 포함한 식의 계산",
  difficulty: "심화상",
  title: "두 종류의 근호 계수를 맞춰 네 카드 나누기",
  insight:
    "네 카드의 합에서 각 묶음의 목표를 먼저 정하고, 제곱근이 서로 다를 때 두 항을 다른 계수로 상쇄할 수 없음을 설명한다.",
  content: m`가, 나, 다, 라 네 카드에 적힌 수는 차례로 $\sqrt{8}+\sqrt{27}$, $\sqrt{8}-\sqrt{3}$, $\sqrt{50}-\sqrt{27}$, $\sqrt{50}+\sqrt{3}$이다. 두 장씩 두 묶음으로 나누어 각 묶음의 카드에 적힌 수의 합이 같게 하려 한다. 가능한 묶음을 모두 구하고, 다른 짝이 불가능한 이유를 설명하시오.`,
  expected: m`가와 다, 나와 라를 묶는 경우만 가능하고 두 묶음의 합은 각각 $7\sqrt{2}$이다.`,
  steps: [
    m`각 카드의 수를 간단히 하면 $2\sqrt{2}+3\sqrt{3}$, $2\sqrt{2}-\sqrt{3}$, $5\sqrt{2}-3\sqrt{3}$, $5\sqrt{2}+\sqrt{3}$이다.`,
    m`네 수의 합은 $14\sqrt{2}$이므로 두 묶음의 합이 같으려면 각각 $7\sqrt{2}$여야 한다.`,
    m`정수 $p,q$에 대하여 $p\sqrt{2}+q\sqrt{3}=7\sqrt{2}$이고 $q\ne0$이라 하면 $\sqrt{6}=\frac{2(7-p)}{q}$이다. 왼쪽은 무리수이고 오른쪽은 유리수여서 불가능하다.`,
    m`따라서 $q=0$이고 $p=7$이어야 한다. $\sqrt{2}$의 계수는 $2$와 $5$를 하나씩 짝지어야 하고, $\sqrt{3}$의 계수는 $3$과 $-3$ 또는 $-1$과 $1$끼리 만나야 한다.`,
    m`가와 다의 합, 나와 라의 합은 모두 $7\sqrt{2}$이다. 두 종류 계수의 조건을 동시에 만족하는 다른 짝은 없다.`,
  ],
  methods: [
    mark(
      m`근호를 각각 간단히 하고 전체 합 $14\sqrt{2}$에서 한 묶음의 목표 $7\sqrt{2}$를 구한다.`,
      "서로 다른 근호를 합치지 않고 카드의 수를 간단히 한다.",
      "전체 합을 구할 때 같은 근호가 상쇄되는 카드끼리 잠시 모아도 된다.",
      "근호 안의 수를 더하고 새 근호를 씌운다.",
    ),
    mark(
      m`$\sqrt{6}$이 무리수이므로 $q=0$임을 보이고 계수가 각각 $7$과 $0$이 되는 짝 가·다, 나·라가 유일함을 보인다.`,
      "두 묶음을 올바르게 골랐으나 다른 묶음을 배제할 근거가 없다.",
      "가와 짝지을 나머지 세 장을 각각 대입해 서로 같은 수인지 비교한다.",
      "두 근호 중 한쪽 계수만 맞으면 두 묶음의 합이 같다고 본다.",
    ),
  ],
  calculate(text) {
    const cards = [
      ...text.matchAll(/\$\\sqrt\{(\d+)\}([+-])\\sqrt\{(\d+)\}\$/gu),
    ].map(([, a, sign, b]) => [
      Math.sqrt(Number(a) / 2),
      Math.sqrt(Number(b) / 3) * (sign === "-" ? -1 : 1),
    ]);
    assert(cards.length === 4 && cards.flat().every(Number.isInteger));
    const matches = [1, 2, 3].filter((pair) => {
      const other = [1, 2, 3].filter((i) => i !== pair);
      return [0, 1].every(
        (j) =>
          cards[0][j] + cards[pair][j] ===
          cards[other[0]][j] + cards[other[1]][j],
      );
    });
    assert.deepEqual(matches, [2]);
    const sum = cards[0][0] + cards[2][0];
    assert.equal(cards[0][1] + cards[2][1], 0);
    return {
      answer:
        "가와 다, 나와 라를 묶는 경우만 가능하고 두 묶음의 합은 각각 $" +
        sum +
        m`\sqrt{2}$이다.`,
      facts: [
        [2 * sum + m`\sqrt{2}`, sum + m`\sqrt{2}`],
        [m`\sqrt{6}`, "q=0"],
      ],
    };
  },
});
