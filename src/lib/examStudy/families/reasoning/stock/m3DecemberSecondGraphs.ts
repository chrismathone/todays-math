import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const graphs = "이차함수와 그래프";
const extrema = "이차함수의 최댓값과 최솟값";

export const spanRatio = m3({
  code: "m3-level-spans-ratio",
  section: graphs,
  difficulty: "심화중",
  title: "두 높이의 가로 좌표 차로 세 번째 높이 찾기",
  insight:
    "같은 높이에서 대칭인 두 입력의 차를 제곱근으로 나타내고, 차의 비를 제곱하여 높이 사이의 관계를 얻는다.",
  content: m`포물선 $y=(x-p)^2+q$에서 높이 $4$, $13$에 있는 점은 각각 두 개씩이다. 같은 높이에 있는 두 점의 $x$좌표 차를 큰 값에서 작은 값을 빼서 구한다. 높이 $13$에서 구한 차는 높이 $4$에서 구한 차의 $2$배이다. $q$를 구하고, 두 차의 합과 같은 차를 얻는 높이를 구하시오. 이 답을 얻을 때 $p$가 필요하지 않은 이유를 설명하시오.`,
  expected: "$q=1$이고, 두 차의 합을 얻는 높이는 $28$이다.",
  steps: [
    m`높이 $h$에서 두 입력은 축 $x=p$에서 각각 $\sqrt{h-q}$만큼 떨어져 있다.`,
    m`따라서 입력의 차는 $2\sqrt{h-q}$이고, 축이 어디로 움직여도 두 입력에서 같은 $p$가 빠진다.`,
    m`두 차의 비에서 $\sqrt{13-q}=2\sqrt{4-q}$이다. 양변은 양수이므로 제곱해서 $13-q=4(4-q)$를 얻고, $q=1$이다.`,
    m`차의 합은 작은 차의 $3$배이다. 새 높이를 $h$라 하면 $\sqrt{h-1}=3\sqrt{3}$이므로 $h-1=27$이다.`,
    m`따라서 높이는 $28$이다. 이 높이에서 구한 차가 양수이며 실제로 작은 차의 세 배이므로 답이 하나로 정해진다.`,
  ],
  methods: [
    mark(
      m`입력의 차가 $2\sqrt{h-q}$여서 $p$와 무관하고 $13-q=4(4-q)$에서 $q=1$임을 구한다.`,
      "같은 높이의 두 입력이 축에서 같은 거리임을 사용한다.",
      "축이 원점일 때 계산한 뒤 수평 이동으로 일반화한다.",
      "입력 차의 비와 높이 차의 비가 같다고 놓는다.",
    ),
    mark(
      m`작은 차의 세 배가 되는 높이에서 $h-1=27$을 얻고 $28$을 구한다.`,
      "두 차의 합이 작은 차의 세 배임을 확인한다.",
      "각 높이에서 입력의 차를 구해 더한 뒤 거꾸로 높이를 찾는다.",
      "서로 다른 두 높이를 더해 답을 정한다.",
    ),
  ],
  calculate(text) {
    const [low, high, ratio] = readNumbers(
      text,
      /높이 \$(\d+)\$, \$(\d+)\$.*차의 \$(\d+)\$배/u,
    );
    const lowDelta = (high - low) / (ratio ** 2 - 1);
    const q = low - lowDelta;
    const sumDelta = lowDelta * (ratio + 1) ** 2;
    assert(lowDelta > 0 && low > q);
    return {
      answer:
        "$q=" +
        q +
        "$이고, 두 차의 합을 얻는 높이는 $" +
        (q + sumDelta) +
        "$이다.",
      facts: [["q=" + q], ["h-" + q + "=" + sumDelta]],
    };
  },
});

export const clippedDisplay = m3({
  code: "m3-clipped-graph-table",
  section: graphs,
  difficulty: "심화상",
  title: "화면 위아래에서 잘린 높이가 정하는 계수",
  insight:
    "정확히 읽히는 두 점은 대칭축을 알려 주고, 잘린 세 높이는 서로 다른 부등식이므로 경계를 따로 확인한다.",
  content: m`양의 정수 $a$와 실수 $p,q$에 대하여 $y=a(x-p)^2+q$이다. 화면에는 실제 높이가 $0$ 이하이면 $0$, $30$ 이상이면 $30$, 그 사이이면 실제 높이가 표시된다. $x=0,1,2,3,4$에서 표시된 높이는 차례로 $30,5,0,5,30$이다. 가능한 $a$의 범위와 가장 작은 $a$에서의 꼭짓점을 구하시오.`,
  expected:
    "$a\\ge9$인 모든 정수가 가능하고, 가장 작은 $a$에서 꼭짓점은 $(2,-4)$이다.",
  steps: [
    "입력 $1$과 $3$의 높이는 잘리지 않아 실제 높이가 모두 $5$이다. 그러므로 축은 두 입력의 가운데인 $x=2$이다.",
    "두 입력은 축에서 거리가 $1$이므로 $a+q=5$, 즉 $q=5-a$이다.",
    m`가운데 표시가 $0$인 조건은 $q\le0$, 즉 $a\ge5$이다. 두 끝에서는 실제 높이가 $4a+q=3a+5$이고, 표시가 $30$이므로 이 높이가 $30$ 이상이어야 한다.`,
    m`따라서 $3a+5\ge30$이고 양의 정수 가운데 $a\ge9$인 값은 두 조건을 모두 만족한다. 반면 $a=8$이면 끝의 높이는 $29$여서 탈락한다.`,
    "가장 작은 $a=9$에서 $q=-4$이고 꼭짓점은 $(2,-4)$이다. 이때 끝의 높이 $32$는 화면에서 $30$으로 잘린다.",
  ],
  methods: [
    mark(
      "잘리지 않은 같은 높이 $5$로 축 $x=2$와 $q=5-a$를 정한다.",
      "실제 높이가 같은 두 입력을 찾는다.",
      "두 제곱항을 같게 놓고 가능한 축의 위치를 계산한다.",
      "화면에 표시된 $0$을 꼭짓점의 실제 높이라고 본다.",
    ),
    mark(
      m`$a\ge5$와 $3a+5\ge30$을 구분하여 $a\ge9$를 얻고 $(2,-4)$를 확인한다.`,
      "잘린 높이에서 조건 하나는 바르게 구한다.",
      "최소 후보와 바로 앞 후보를 대입하고 이후의 단조성을 설명한다.",
      "실제 높이 $30$을 등식으로만 처리한다.",
    ),
  ],
  calculate(text) {
    const [bottom, top, a, l, mid, r, b, left, y1, centre, y2, right] =
      readNumbers(
        text,
        /높이가 \$(\d+)\$ 이하이면 \$0\$, \$(\d+)\$.*x=(\d+),(\d+),(\d+),(\d+),(\d+).*높이는 차례로 \$(\d+),(\d+),(\d+),(\d+),(\d+)\$/u,
      );
    assert(left === top && right === top && y1 === y2 && centre === bottom);
    const axis = (l + r) / 2;
    const shift = (l - axis) ** 2;
    const edge = (a - axis) ** 2;
    assert(mid === axis && (b - axis) ** 2 === edge && edge > shift);
    const k = Math.max(
      1,
      Math.ceil((y1 - bottom) / shift),
      Math.ceil((top - y1) / (edge - shift)),
    );
    const vertex = "(" + axis + "," + (y1 - k * shift) + ")";
    return {
      answer:
        m`$a\ge` +
        k +
        "$인 모든 정수가 가능하고, 가장 작은 $a$에서 꼭짓점은 $" +
        vertex +
        "$이다.",
      facts: [
        ["x=" + axis, "q=" + y1 + "-a"],
        [m`a\ge` + k, vertex],
      ],
    };
  },
});

export const integerOutputs = m3({
  code: "m3-graph-erased-integer-inputs",
  section: graphs,
  difficulty: "심화중",
  title: "정수 입력을 지운 출력 기록으로 알 수 있는 이동",
  insight:
    "좌우 반대 이동이 정수 입력을 서로 바꾸어도 함숫값의 등장 횟수를 보존함을 보이고, 짝이 남은 기록으로 구별한다.",
  content: m`$p$는 $-2$, $-\frac{1}{2}$, $\frac{1}{2}$, $3$ 중 하나이다. 함수 $f(x)=(x-p)^2$에서 모든 정수 $x$에 대한 기록을 만들었다. 처음에는 입력을 지우고 함숫값과 각 값이 나온 횟수만 남겼다. 가장 작은 기록값은 $\frac{1}{4}$이다. 가능한 $p$를 모두 구하고, 기록의 다른 값이나 등장 횟수로 둘을 구별할 수 있는지 설명하시오. 나중에 $f(2)=\frac{9}{4}$라는 기록을 찾았을 때의 $p$도 구하시오.`,
  expected: m`처음에는 $p=-\frac{1}{2}$, $p=\frac{1}{2}$ 두 값이 가능하고, 등장 횟수로는 구별할 수 없다. $f(2)=\frac{9}{4}$이면 $p=\frac{1}{2}$이다.`,
  steps: [
    "이 포물선의 높이는 입력과 축 $x=p$ 사이 거리의 제곱이다.",
    m`$p=-2$ 또는 $p=3$이면 축 자체가 정수 입력이어서 기록에 $0$이 있다.`,
    m`$p=-\frac{1}{2}$ 또는 $p=\frac{1}{2}$이면 축에서 정수까지의 가장 가까운 거리는 $\frac{1}{2}$이므로 최솟값은 $\frac{1}{4}$이다.`,
    "한 축에서의 입력 $x$를 다른 축에서의 입력 $-x$와 짝지으면 거리가 그대로이다. 모든 정수에 이 짝을 한 번씩 잡을 수 있으므로 각 높이가 나온 횟수도 같다.",
    m`입력 $2$에서 왼쪽 축까지는 $\frac{5}{2}$, 오른쪽 축까지는 $\frac{3}{2}$이다. 제곱이 $\frac{9}{4}$인 것은 오른쪽 축뿐이므로 $p=\frac{1}{2}$이다.`,
  ],
  methods: [
    mark(
      m`정수인 축은 기록에 $0$을 남기고 반정수인 축은 가장 작은 기록값 $\frac{1}{4}$을 남긴다고 설명해 두 후보를 가린다.`,
      "꼭짓점의 입력이 정수인지 확인한다.",
      "축에 가까운 정수 두 개씩을 직접 대입한다.",
      "정수만 입력해도 실수 그래프의 꼭짓점에서 늘 최솟값을 얻는다고 본다.",
    ),
    mark(
      m`$x$와 $-x$의 짝으로 등장 횟수가 같음을 보이고 $f(2)=\frac{9}{4}$에서 $p=\frac{1}{2}$를 고른다.`,
      "두 후보 중 하나에서 입력 $2$의 높이를 맞힌다.",
      "두 축 사이의 한 칸 평행이동으로 정수 입력 전체가 대응된다고 설명한다.",
      "입력을 지운 최솟값의 부호로 축의 방향을 정한다.",
    ),
  ],
  calculate(text) {
    const [outerL, outerR, leastN, leastD, point, yN, yD] = readNumbers(
      text,
      /\$(-?\d+)\$, \$-\\frac\{1\}\{2\}\$, \$\\frac\{1\}\{2\}\$, \$(\d+)\$.*가장 작은 기록값은 \$\\frac\{(\d)\}\{(\d)\}\$.*f\((\d+)\)=\\frac\{(\d)\}\{(\d)\}/u,
    );
    const scale = 2;
    const axes = [scale * outerL, -1, 1, scale * outerR];
    const eligible = axes.filter((axis) => {
      const x = Math.round(axis / scale);
      return (scale * x - axis) ** 2 * leastD === leastN * scale ** 2;
    });
    assert.deepEqual(eligible, [-1, 1]);
    const identified = eligible.filter(
      (axis) => (scale * point - axis) ** 2 * yD === yN * scale ** 2,
    );
    assert.deepEqual(identified, [1]);
    return {
      answer:
        m`처음에는 $p=-\frac{1}{2}$, $p=\frac{1}{2}$ 두 값이 가능하고, 등장 횟수로는 구별할 수 없다. $f(` +
        point +
        m`)=\frac{` +
        yN +
        "}{" +
        yD +
        "}" +
        m`$이면 $p=\frac{1}{2}$이다.`,
      facts: [
        [m`\frac{` + leastN + "}{" + leastD + "}"],
        ["-x", m`\frac{` + yN + "}{" + yD + "}"],
      ],
    };
  },
});

export const movingMean = m3({
  code: "m3-graph-shift-from-moving-mean",
  section: graphs,
  difficulty: "심화상",
  title: "두 입력의 이동 평균이 만드는 포물선",
  insight:
    "두 입력의 중점과 양쪽 간격을 분리하여 평균 그래프의 이동을 구하고, 수직 이동만으로 높이 차를 판단할 수 없음을 보인다.",
  content: m`$f(x)=(x-3)^2+1$이다. 두 함숫값 $f(x-2)$와 $f(x+4)$의 평균을 $g(x)$라 한다. $f$의 그래프를 어느 방향으로 얼마나 평행이동하면 $g$가 되는지 구하시오. $g(x)$가 $f(x)$보다 낮은 $x$의 범위도 설명하시오.`,
  expected: m`왼쪽으로 $1$, 위로 $9$만큼 옮긴다. $x<-2$에서 $g(x)<f(x)$이다.`,
  steps: [
    "두 입력 $x-2$와 $x+4$의 중점은 $x+1$이고 각각 중점에서 $3$만큼 떨어져 있다.",
    "이 두 입력을 $f$에 대입하면 제곱 안의 수가 각각 $(x-2)-3$과 $(x-2)+3$이 된다.",
    "두 제곱의 평균에서 일차항이 상쇄되어 $g(x)=(x-2)^2+10=f(x+1)+9$이다. 따라서 그래프는 왼쪽으로 $1$, 위로 $9$만큼 이동한다.",
    "두 함수의 차는 $(x-2)^2-(x-3)^2+9$이다. 제곱의 차를 인수분해하면 $g(x)-f(x)=2x+4$이다.",
    "그러므로 높이가 같은 곳은 $x=-2$이고 $g(x)$가 더 낮은 범위는 $x<-2$이다. 위쪽 이동량만 보고 높이의 대소를 정할 수는 없다.",
  ],
  methods: [
    mark(
      "$g(x)=(x-2)^2+10=f(x+1)+9$를 얻어 왼쪽 $1$, 위 $9$만큼의 평행이동을 확인한다.",
      "두 입력의 중점과 그 중점에서 양쪽으로 떨어진 거리를 구한다.",
      "두 제곱을 전개해 평균을 낸 후 꼭짓점 형태로 바꾼다.",
      "입력의 평균에서의 함숫값을 두 함숫값의 평균과 같다고 놓는다.",
    ),
    mark(
      "$g(x)-f(x)=2x+4$를 구해 $x<-2$만 해당하고 $x=-2$는 제외함을 확인한다.",
      "두 함수의 높이가 같은 입력을 바르게 구한다.",
      "왼쪽으로 이동한 만큼의 높이 변화가 수직 이동보다 작은지 비교한다.",
      "위쪽으로 옮겼으므로 모든 입력에서 높다고 결론낸다.",
    ),
  ],
  calculate(text) {
    const [axis, height, l, r] = readNumbers(
      text,
      /f\(x\)=\(x-(\d+)\)\^2\+(\d+).*f\(x-(\d+)\).*f\(x\+(\d+)\)/u,
    );
    const linear = r - l;
    const constant = (axis + l) ** 2 / 2 + (axis - r) ** 2 / 2 - axis ** 2;
    const shift = linear / 2;
    const rise = (l + r) ** 2 / 4;
    assert(shift > 0 && linear > 0 && constant > 0);
    return {
      answer:
        "왼쪽으로 $" +
        shift +
        "$, 위로 $" +
        rise +
        "$만큼 옮긴다. $x<" +
        -constant / linear +
        "$에서 $g(x)<f(x)$이다.",
      facts: [
        ["(x-" + (axis - shift) + ")^2+" + (height + rise)],
        [linear + "x+" + constant, "x<" + -constant / linear],
      ],
    };
  },
});

export const separatedSquares = m3({
  code: "m3-extrema-fixed-total-separated",
  section: extrema,
  difficulty: "심화중",
  title: "중앙을 사용할 수 없는 두 수의 최소 제곱합",
  insight:
    "고정된 합 아래에서 제곱합을 두 수의 차의 제곱으로 바꾸고, 떨어져 있어야 하는 양쪽 경계를 모두 찾는다.",
  content: m`두 상자에 든 양을 각각 양수 $x,y$라 하고 $x+y=12$이다. 두 양의 차는 큰 쪽에서 작은 쪽을 빼서 구하며 $4$ 이상이어야 한다. $x^2+y^2$의 최솟값과 그때의 순서쌍 $(x,y)$를 모두 구하시오. 두 양을 같게 나누는 방법이 왜 답이 될 수 없는지 설명하시오.`,
  expected: "최솟값은 $80$이고 가능한 순서쌍은 $(4,8)$, $(8,4)$이다.",
  steps: [
    "확인할 차는 $|x-y|$이다. 이를 $d$라 두면 $d\\ge4$이다.",
    "두 제곱을 더하면 $(x+y)^2+(x-y)^2=2(x^2+y^2)$이다.",
    m`따라서 $x^2+y^2=72+\frac{d^2}{2}$이다. $d$가 음이 아니므로 이 값은 허용되는 가장 작은 $d=4$에서만 가장 작다.`,
    "합이 $12$이고 차가 $4$이면 큰 양은 $8$, 작은 양은 $4$이다. 두 양이 모두 양수이므로 두 순서쌍이 모두 가능하고 제곱합은 $16+64=80$이다.",
    "똑같이 $6$씩 나누면 차가 $0$이 된다. 제곱합은 줄어도 차가 $4$ 이상이라는 조건을 위반하므로 최솟값의 후보가 아니다.",
  ],
  methods: [
    mark(
      m`제곱합을 $72+\frac{d^2}{2}$로 바꾸고 $d\ge4$에서 $d=4$일 때만 최소임을 보인다.`,
      "합을 써서 제곱합을 하나의 이차식으로 나타낸다.",
      "$y=12-x$를 대입하고 축에서 허용되는 가장 가까운 두 입력을 찾는다.",
      "조건을 빼고 무조건 같은 양으로 나눈다.",
    ),
    mark(
      "경계에서 $(4,8)$, $(8,4)$ 두 순서쌍과 제곱합 $16+64=80$을 모두 구한다.",
      "순서쌍 하나 또는 최솟값만 정확히 구한다.",
      "합과 차로 큰 수와 작은 수를 먼저 구한 뒤 두 배치를 확인한다.",
      "두 수의 역할이 같은데도 한 순서쌍만 허용한다고 본다.",
    ),
  ],
  calculate(text) {
    const [total, gap] = readNumbers(
      text,
      /x\+y=(\d+).*빼서 구하며 \$(\d+)\$ 이상/u,
    );
    const lower = (total - gap) / 2;
    const upper = total - lower;
    assert(lower > 0 && upper > lower);
    const score = lower ** 2 + upper ** 2;
    const pair = (x: number, y: number) => "(" + x + "," + y + ")";
    return {
      answer:
        "최솟값은 $" +
        score +
        "$이고 가능한 순서쌍은 $" +
        pair(lower, upper) +
        "$, $" +
        pair(upper, lower) +
        "$이다.",
      facts: [[m`d\ge` + gap], [lower ** 2 + "+" + upper ** 2 + "=" + score]],
    };
  },
});

export const medianOfReadings = m3({
  code: "m3-extrema-median-shifted-inputs",
  section: extrema,
  difficulty: "심화상",
  title: "세 이차함숫값 중 가운데 값의 최솟값",
  insight:
    "가운데 값이 작으려면 세 입력 중 적어도 둘이 꼭짓점 가까이에 있어야 한다는 조건을 뒤집어 최솟값의 경계를 구한다.",
  content: m`실수 $x$에 대하여 함수 $f(t)=t^2$의 세 함숫값 $f(x)$, $f(x+2)$, $f(x+5)$를 기록한다. 값을 작은 것부터 나열할 때 가운데에 있는 값을 고른다. 같은 값도 각각 하나의 기록으로 센다. 이렇게 고른 값의 최솟값과 그때의 $x$를 모두 구하고 그 이유를 설명하시오.`,
  expected: "가운데 값의 최솟값은 $1$이고, 이때 $x=-1$뿐이다.",
  steps: [
    "가운데 값이 $1$보다 작으면 세 값 중 적어도 두 개가 $1$보다 작아야 한다.",
    "제곱이 $1$보다 작은 두 입력은 둘 다 $-1$과 $1$ 사이에 있어야 한다. 이 열린 구간에서 두 입력의 차는 $2$보다 작다.",
    "주어진 세 입력 사이의 차는 $2$, $3$, $5$이므로 그런 두 입력은 없다. 따라서 가운데 값은 $1$ 이상이다.",
    "가운데 값이 정확히 $1$이라면 닫힌 구간 $-1\\le t\\le1$에 적어도 두 입력이 들어가야 한다. 이때 차가 $2$인 $x$와 $x+2$만 구간에 함께 들어갈 수 있고 두 입력이 양 끝에 놓여야 한다.",
    "$x=-1$이면 세 값은 $1$, $1$, $16$이다. 가운데 값이 실제로 $1$이고, 두 입력이 양 끝을 채우는 다른 위치는 없다.",
  ],
  methods: [
    mark(
      "가운데 값이 $1$ 미만이면 두 입력이 열린 구간에 들어가 차가 $2$ 미만이어야 하지만 세 입력 사이 최소 차는 $2$임을 보인다.",
      "가운데 값이 작으려면 적어도 두 제곱이 작아야 함을 설명한다.",
      "두 입력의 절댓값 중 큰 값이 두 입력 거리의 절반 이상임을 보인다.",
      "제곱값이 가장 작은 입력 하나만으로 가운데 값을 정한다.",
    ),
    mark(
      "닫힌 구간에서 가능한 짝이 $x$와 $x+2$뿐이고 양 끝을 채워 $x=-1$일 때 값이 $1$, $1$, $16$이 됨을 보인다.",
      "후보 $x=-1$을 대입해 가운데 값만 확인한다.",
      "세 짝 각각에서 두 제곱 중 큰 값의 최솟값과 달성점을 구해 비교한다.",
      "같은 두 값을 하나로 줄여 기록의 순서를 정한다.",
    ),
  ],
  calculate(text) {
    const [u, v] = readNumbers(text, /f\(x\+(\d+)\).*f\(x\+(\d+)\)/u);
    const inputs = [0, u, v];
    const pairs = [
      [0, 1],
      [0, 2],
      [1, 2],
    ]
      .map(([a, b]) => ({
        centre: -(inputs[a] + inputs[b]) / 2,
        radius: (inputs[b] - inputs[a]) / 2,
      }))
      .sort((a, b) => a.radius - b.radius);
    const [best, second] = pairs;
    assert(best.radius < second.radius);
    const recorded = inputs
      .map((part) => (part + best.centre) ** 2)
      .sort((a, b) => a - b);
    assert.equal(recorded[1], best.radius ** 2);
    return {
      answer:
        "가운데 값의 최솟값은 $" +
        recorded[1] +
        "$이고, 이때 $x=" +
        best.centre +
        "$뿐이다.",
      facts: [
        [String(2 * best.radius)],
        ["x=" + best.centre, String(recorded[2])],
      ],
    };
  },
});
