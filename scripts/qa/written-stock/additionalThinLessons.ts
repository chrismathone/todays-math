import assert from "node:assert/strict";
import { mark, task } from "./thinLessons";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const bareGeometry = (visible: string) =>
  visible
    .replace(/\\mathrm\{([A-Z]+)\}/gu, "$1")
    .replace(/\\(?:overline|overleftrightarrow)\{([A-Z]+)\}/gu, "$1");

const changedDivision = task({
  code: "m1-division-swapped-or-doubled",
  grade: "중1",
  section: "유리수의 나눗셈",
  title: "두 잘못된 나눗셈 기록에서 원래 몫 복원",
  anchors: ["m1-02-05-c1", "m1-02-05-c4"],
  cues: [
    [/나누는 수/, /두 배/, /순서|서로 바꿔/],
    [/원래 몫/, /어느 기록/],
    [/미만|보다 작/, /기록/],
  ],
  shape: {
    givens:
      "한 계산에서는 나누는 수를 두 배로 했고 다른 계산에서는 두 수의 순서를 바꿨으며 원래 나누는 수에 범위가 있다",
    unknown: "원래 몫, 나누는 수, 각 기록에 해당하는 바꿈",
    reasoning:
      "각 기록에 두 배 조건을 가정해 원래 몫을 복구하고 나누는 수의 상한으로 유일한 배정을 고른다.",
  },
  distinction:
    "02의 역수 문형은 나누는 수와 그 역수에 같은 피제수를 적용한다. 이 문형은 두 기록의 이름이 지워져 두 가정을 모두 복원하고 범위 조건을 적용해야 한다.",
  insight:
    "순서를 뒤집은 몫과 원래 몫은 역수이고, 나누는 수를 두 배로 하면 몫은 반이 된다.",
  content:
    "$-2$를 양의 유리수로 나누는 계산에서, 한 기록은 나누는 수만 두 배로 바꾼 계산의 몫이고 다른 기록은 나누어지는 수와 나누는 수의 순서를 서로 바꾼 계산의 몫이다. 두 기록은 $-\\frac{3}{4}$와 $-\\frac{2}{3}$이며 어느 기록이 어느 계산인지는 표시되어 있지 않다. 원래 나누는 수가 $\\frac{3}{2}$ 미만일 때, 원래 몫과 나누는 수를 구하고 두 기록이 각각 어느 계산에 해당하는지 설명하시오.",
  expected:
    "원래 몫은 $-\\frac{3}{2}$이고 나누는 수는 $\\frac{4}{3}$이다. $-\\frac{3}{4}$는 나누는 수를 두 배로 했을 때의 몫, $-\\frac{2}{3}$는 두 수의 순서를 바꿨을 때의 몫이다.",
  steps: [
    "나누는 수를 두 배로 하면 몫은 반이 된다. 또 나눗셈에서 두 수의 순서를 바꾸면 몫은 원래 몫의 역수이다.",
    "$-\\frac{3}{4}$가 나누는 수를 두 배로 했을 때의 몫이라면 원래 몫은 $-\\frac{3}{2}$이고, 그 역수는 다른 기록인 $-\\frac{2}{3}$이다. 이때 원래 나누는 수는 $(-2)\\div(-\\frac{3}{2})=\\frac{4}{3}$이다.",
    "$-\\frac{2}{3}$가 나누는 수를 두 배로 했을 때의 몫이라면 원래 몫은 $-\\frac{4}{3}$이고, 그 역수는 다른 기록인 $-\\frac{3}{4}$이다. 이때 원래 나누는 수는 $(-2)\\div(-\\frac{4}{3})=\\frac{3}{2}$이다.",
    "원래 나누는 수는 $\\frac{3}{2}$ 미만이므로 $\\frac{4}{3}$만 가능하다.",
    "실제로 $(-2)\\div\\frac{8}{3}=-\\frac{3}{4}$이고 $\\frac{4}{3}\\div(-2)=-\\frac{2}{3}$이므로 두 기록과 맞는다.",
  ],
  methods: [
    mark(
      "두 배로 한 기록을 각각 가정해 원래 몫 $-\\frac{3}{2}$와 $-\\frac{4}{3}$을 찾고 역수 관계를 확인한다.",
      "원래 몫 후보 하나를 구한다.",
      "순서를 바꾼 기록의 역수부터 구해도 된다.",
      "나누는 수가 두 배이면 몫도 두 배라고 판단한다.",
    ),
    mark(
      "원래 나누는 수 후보 $\\frac{4}{3}$과 $\\frac{3}{2}$를 비교해 미만 조건에 맞는 $\\frac{4}{3}$과 기록의 순서를 밝힌다.",
      "나누는 수 후보를 구했지만 조건을 적용하지 못한다.",
      "나누는 수 후보를 두 원래 몫과 각각 곱하여 피제수를 확인한다.",
      "$\\frac{3}{2}$도 미만에 포함한다.",
    ),
  ],
  calculate(visible) {
    const given = /^\$-(\d+)\$를/u.exec(visible);
    const fractions = [
      ...visible.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/gu),
    ];
    assert(given && fractions.length === 3 && visible.includes("미만"));
    const [[a, b], [c, d], [capTop, capBottom]] = fractions.map((token) => [
      Number(token[1] + token[2]),
      Number(token[3]),
    ]);
    assert(a < 0 && c < 0 && capTop > 0);
    const dividend = Number(given[1]);
    // The reversed reading fixes the original divisor directly. Check its
    // corresponding doubled-divisor reading without rounding any fraction.
    const options = [
      { top: -dividend * a, bottom: b, index: 0 },
      { top: -dividend * c, bottom: d, index: 1 },
    ];
    assert.equal(2 * a * c, b * d);
    const possible = options.filter(
      ({ top, bottom }) => top * capBottom < capTop * bottom,
    );
    assert.equal(possible.length, 1);
    const { top, bottom, index } = possible[0];
    const frac = (n: number, m: number) =>
      `\\frac{${n / gcd(n, m)}}{${m / gcd(n, m)}}`;
    const quotient = `-${frac(dividend * bottom, top)}`;
    const divisor = frac(top, bottom);
    const doubledText = fractions[1 - index][0];
    const reversedText = fractions[index][0];
    return {
      answer: `원래 몫은 $${quotient}$이고 나누는 수는 $${divisor}$이다. ${doubledText}는 나누는 수를 두 배로 했을 때의 몫, ${reversedText}는 두 수의 순서를 바꿨을 때의 몫이다.`,
      facts: [
        [quotient, "역수"],
        [divisor, fractions[2][0].slice(1, -1)],
      ],
    };
  },
});

const commonPerpendicular = task({
  code: "m1-lines-shared-perpendicular",
  grade: "중1",
  section: "두 직선의 위치 관계",
  title: "같은 직선에 수직인 모서리들의 위치 관계",
  anchors: ["m1-05-03-c2", "m1-05-03-c4", "m1-05-03-c6"],
  cues: [
    [/직육면체/, /수직/],
    [/평행/, /꼬인 위치/],
    [/같은 직선/, /한 평면|같은 평면/],
  ],
  shape: {
    givens:
      "바닥과 천장 꼭짓점의 대응이 정해지고, 동일한 모서리를 만나는 후보 직선이 주어짐",
    unknown:
      "수직인 후보 전부, 기준선과 평행·꼬인 위치의 분류, 공통 수직선에 대한 명제의 참·거짓",
    reasoning:
      "공통 수직 여부와 공면 여부를 따로 검토하고 꼭짓점 세 개가 만드는 평면으로 반례를 설명한다.",
  },
  distinction:
    "02의 층별 문형은 방향에 따라 두 층의 직선 쌍 수를 센다. 여기서는 공통 수직선이 있어도 두 직선이 다른 평면에 놓일 수 있음을 모서리로 증명한다.",
  insight:
    "같은 직선에 수직인 두 공간 직선이 같은 평면에 있는지는 별도로 확인해야 한다.",
  content:
    "직육면체의 바닥 꼭짓점을 둘레를 따라 $A,B,C,D$, 각 꼭짓점 바로 위의 천장 꼭짓점을 차례로 $E,F,G,H$라 한다. 직선 $AB$는 직선 $AD$에 수직이다. 직선 $DC$, $DH$, $GH$ 중 직선 $AD$에 수직인 것을 모두 고르고, 그 각각이 직선 $AB$와 평행인지 꼬인 위치인지 판별하시오. 수아의 주장 ‘같은 직선에 수직인 두 직선은 항상 평행이다.’를 한 평면에 함께 놓이는지 살펴 판단하시오.",
  expected:
    "직선 $DC$와 직선 $DH$가 직선 $AD$에 수직이다. 직선 $DC$는 직선 $AB$와 평행하고, 직선 $DH$는 직선 $AB$와 꼬인 위치이다. 수아의 주장은 틀리다.",
  steps: [
    "바닥의 직사각형에서 직선 $DC$는 직선 $AD$와 점 $D$에서 직각으로 만난다. 같은 직사각형의 마주 보는 두 변이 놓인 직선 $AB$와 $DC$는 평행이다.",
    "직선 $DH$는 바닥에 수직인 모서리를 지나므로 직선 $AD$와 점 $D$에서 직각으로 만난다.",
    "천장의 직선 $GH$는 바닥의 직선 $AD$와 만나지 않으므로 직선 $AD$에 수직이 아니다.",
    "직선 $AB$와 $DH$를 함께 포함하는 평면이 있다면 그 평면은 세 점 $A,B,D$를 지난다. 세 점이 한 직선에 놓여 있지 않으므로 이 평면은 바닥 평면이다.",
    "그러나 점 $H$는 바닥 평면 밖에 있다. 따라서 직선 $AB$와 $DH$는 꼬인 위치이고 두 직선이 모두 $AD$에 수직이므로 수아의 주장은 틀리다.",
  ],
  methods: [
    mark(
      "직선 $DC$와 $DH$가 점 $D$에서 $AD$와 직각으로 만나며 $GH$와 $AD$는 만나지 않음을 설명한다.",
      "수직인 두 직선을 모두 고르지만 근거가 빠져 있다.",
      "바닥과 옆면의 직사각형에서 각각 직각을 확인한다.",
      "방향이 직각으로 보인다는 이유로 만나지 않는 두 직선을 수직으로 본다.",
    ),
    mark(
      "직선 $DC$와 $AB$가 평행이고 $DH$와 $AB$가 꼬인 위치임을 바닥 평면과 점 $H$로 설명하여 주장을 반박한다.",
      "두 분류를 맞혔지만 평면에 관한 근거가 없다.",
      "직선 $AB$와 점 $D$가 바닥 평면을 정한다고 설명한다.",
      "수직인 직선끼리는 공간에서도 항상 평행하다고 본다.",
    ),
  ],
  calculate(visible) {
    visible = bareGeometry(visible);
    assert(visible.includes("$A,B,C,D$") && visible.includes("$E,F,G,H$"));
    const options =
      /직선 \$([A-H]{2})\$, \$([A-H]{2})\$, \$([A-H]{2})\$ 중/u.exec(visible);
    assert(options && visible.includes("직선 $AB$는 직선 $AD$에 수직"));
    const vertex = ["000", "100", "110", "010", "001", "101", "111", "011"];
    const edges = options.slice(1).filter((edge) => edge.includes("D"));
    const classified = edges.map((edge) => {
      const point = vertex[edge.charCodeAt(edge[0] === "D" ? 1 : 0) - 65];
      const atD = vertex[3];
      assert.equal(point[1], atD[1]);
      return { edge, parallel: point[2] === atD[2] };
    });
    const parallel = classified.find((row) => row.parallel)!.edge;
    const skew = classified.find((row) => !row.parallel)!.edge;
    return {
      answer: `직선 $${parallel}$와 직선 $${skew}$가 직선 $AD$에 수직이다. 직선 $${parallel}$는 직선 $AB$와 평행하고, 직선 $${skew}$는 직선 $AB$와 꼬인 위치이다. 수아의 주장은 틀리다.`,
      facts: [
        [parallel, skew, "직각"],
        ["평행", "꼬인 위치", "바닥 평면"],
      ],
    };
  },
});

const splitTriangleArea = task({
  code: "m2-parallel-height-from-split-areas",
  grade: "중2",
  section: "평행선과 삼각형의 넓이",
  title: "두 삼각형의 넓이로 밑변의 나눈 점 복원",
  anchors: ["m2-05-09-c1", "m2-05-09-c3", "m2-05-09-c4"],
  cues: [
    [/평행선|두 직선/, /삼각형/, /넓이/],
    [/두 직선 사이|평행선 사이/, /길이/],
    [/꼭짓점.*서로 바꾸|두 꼭짓점.*바꾸/, /거리|높이/],
  ],
  shape: {
    givens:
      "평행선 한쪽의 나뉜 밑변 전체와 반대쪽 두 꼭짓점으로 만든 삼각형들의 넓이",
    unknown: "평행선 사이 거리, 각 밑변의 길이, 꼭짓점을 서로 바꿨을 때 넓이",
    reasoning:
      "높이가 같으므로 넓이를 합쳐 높이를 역산하고, 어느 꼭짓점이 어느 밑변과 짝이 되어도 넓이를 보존하는지 판단한다.",
  },
  distinction:
    "02의 심화하는 사다리꼴 두 대각선이 만드는 조각을 비교한다. 이 문제는 한 직선 위의 밑변을 나눈 점과 두 개의 넓이로 평행선 사이 거리를 되찾는다.",
  insight:
    "밑변의 합이 주어지고 높이가 같으면 넓이의 합으로 높이를 먼저 되찾을 수 있다.",
  content:
    "서로 평행한 두 직선 중 아래 직선 위에 점 $A,P,B$가 이 순서로 있다. 선분 $AB$의 길이는 $12$센티미터이다. 위 직선 위에 서로 다른 두 점 $C,D$가 있다. 삼각형 $APC$의 넓이는 $16$제곱센티미터이고 삼각형 $PBD$의 넓이는 $32$제곱센티미터이다. 두 직선 사이의 거리와 선분 $AP$, $PB$의 길이를 구하시오. 두 삼각형에서 위쪽 꼭짓점 $C$와 $D$를 서로 바꾸면 각각의 넓이가 달라지는지도 설명하시오.",
  expected:
    "두 직선 사이의 거리는 $8$센티미터이고, 선분 $AP$, $PB$의 길이는 각각 $4$센티미터, $8$센티미터이다. 꼭짓점을 바꿔도 각각의 넓이는 같다.",
  steps: [
    "점 $C,D$는 위 직선 위에 있다. 두 직선은 평행하므로 $C$에서 직선 $AB$에 내린 수선과 $D$에서 직선 $AB$에 내린 수선의 길이는 같다. 이 길이가 두 삼각형의 높이이다.",
    "밑변 $AP$와 $PB$의 길이를 더하면 $12$센티미터이다. 두 삼각형의 넓이를 더한 $16+32=48$은 밑변이 $12$이고 같은 높이를 가진 삼각형의 넓이와 같다.",
    "따라서 두 직선 사이의 거리는 $48\\times2\\div12=8$센티미터이다.",
    "각 삼각형의 밑변의 길이는 넓이의 두 배를 높이로 나누어 구한다. $AP=16\\times2\\div8=4$, $PB=32\\times2\\div8=8$이다.",
    "꼭짓점 $C$와 $D$를 바꾸어도 각 삼각형의 밑변은 그대로이고, 높이는 여전히 두 평행선 사이의 거리이다. 따라서 각각의 넓이도 같다.",
  ],
  methods: [
    mark(
      "높이가 같은 두 삼각형의 밑변을 합쳐 넓이 $48$에서 평행선 사이의 거리 $8$을 구한다.",
      "두 높이가 같음을 설명하거나 넓이의 합을 구한다.",
      "두 넓이의 비에서 밑변의 비를 먼저 구한 뒤 한 삼각형으로 높이를 구한다.",
      "두 삼각형의 높이를 서로 다른 값으로 놓는다.",
    ),
    mark(
      "밑변 $AP$가 $4$, $PB$가 $8$임을 구하고 꼭짓점을 바꿔도 각 높이와 넓이가 같음을 설명한다.",
      "두 밑변의 길이 또는 꼭짓점을 바꾼 뒤의 넓이 중 하나만 설명한다.",
      "밑변이 같은 두 삼각형의 평행선 성질을 각각 적용한다.",
      "꼭짓점을 바꾸면 넓이도 서로 바뀐다고 판단한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /\$(\d+)\$센티미터이다\..*\$(\d+)\$제곱센티미터이고.*\$(\d+)\$제곱센티미터이다/u.exec(
        visible,
      );
    assert(m && visible.includes("서로 평행한"));
    const [base, first, second] = m.slice(1).map(Number);
    const left = (base * first) / (first + second);
    const right = base - left;
    const height = (2 * first) / left;
    assert.equal(right * height, 2 * second);
    return {
      answer: `두 직선 사이의 거리는 $${height}$센티미터이고, 선분 $AP$, $PB$의 길이는 각각 $${left}$센티미터, $${right}$센티미터이다. 꼭짓점을 바꿔도 각각의 넓이는 같다.`,
      facts: [
        [String(first + second), String(height)],
        [String(left), String(right), "높이"],
      ],
    };
  },
});

const dieAndBags = task({
  code: "m2-probability-restore-die-threshold",
  grade: "중2",
  section: "확률의 계산",
  title: "빨간 공의 확률로 주머니 선택 규칙 복원",
  anchors: ["m2-09-04-c1", "m2-09-04-c2", "m2-09-04-c3"],
  cues: [
    [/주사위/, /주머니/],
    [/빨간.*확률/, /k/],
    [/파란.*확률/, /어느 쪽|비교/],
  ],
  shape: {
    givens: "주사위 결과의 경계에 따라 고르는 두 주머니와 전체 빨간색 확률",
    unknown: "선택 경계와 두 주머니에서 각각 파란 공을 뽑을 확률",
    reasoning:
      "서로 겹치지 않는 두 경로의 확률을 곱해 더하고 빨간색 확률로 경계를 복원해 파란색 경로를 비교한다.",
  },
  distinction:
    "02는 정해진 규칙에서 한 사람만 성공할 확률이나 복원 여부에 따른 확률을 계산한다. 이 문제에서는 구한 전체 확률을 조건으로 삼아 알려지지 않은 선택 규칙을 복원한다.",
  insight:
    "선택한 주머니가 다르면 경우가 겹치지 않으므로 경로별 확률을 더해 전체 확률을 만든다.",
  content:
    "주머니 $A$에는 빨간 공 $2$개와 파란 공 $1$개, 주머니 $B$에는 빨간 공 $1$개와 파란 공 $3$개가 있다. 각 눈이 나올 가능성이 같은 주사위를 한 번 던져 눈이 $k$ 이하이면 $A$, 그보다 크면 $B$에서 공 한 개를 뽑는다. 각 주머니에서 그 주머니 안의 모든 공은 뽑힐 가능성이 같다. $k$는 $1$ 이상 $5$ 이하인 자연수이고, 빨간 공이 나올 확률은 $\\frac{19}{36}$이다. $k$를 구하고 주사위를 던지는 처음부터 따졌을 때 $A$를 골라 파란 공을 뽑을 확률과 $B$를 골라 파란 공을 뽑을 확률 중 어느 쪽이 더 큰지 비교하시오.",
  expected:
    "$k=4$이다. $A$에서 파란 공을 뽑을 확률은 $\\frac{2}{9}$, $B$에서 파란 공을 뽑을 확률은 $\\frac{1}{4}$이므로 $B$ 쪽이 더 크다.",
  steps: [
    "$A$를 고를 확률은 $\\frac{k}{6}$이고, 나머지 경우에 $B$를 고르므로 그 확률은 $\\frac{6-k}{6}$이다.",
    "$A$와 $B$에서 빨간 공을 뽑는 경우는 서로 겹치지 않는다. 한 주머니 안의 빨간 공 비율에 그 주머니를 고를 확률을 곱해서 더하면 $\\frac{k}{6}\\times\\frac{2}{3}+\\frac{6-k}{6}\\times\\frac{1}{4}=\\frac{5k+18}{72}$이다.",
    "$\\frac{5k+18}{72}=\\frac{19}{36}=\\frac{38}{72}$이므로 $5k+18=38$이고 $k=4$이다.",
    "$A$를 골라 파란 공이 나올 확률은 $\\frac{4}{6}\\times\\frac{1}{3}=\\frac{2}{9}$이다. $B$를 골라 파란 공이 나올 확률은 $\\frac{2}{6}\\times\\frac{3}{4}=\\frac{1}{4}$이다.",
    "$\\frac{2}{9}=\\frac{8}{36}$이고 $\\frac{1}{4}=\\frac{9}{36}$이므로 $B$에서 파란 공을 뽑을 확률이 더 크다.",
  ],
  methods: [
    mark(
      "빨간 공을 뽑는 두 경로의 확률을 더해 $\\frac{5k+18}{72}=\\frac{19}{36}$을 세우고 $k=4$를 구한다.",
      "빨간 공을 뽑는 두 경로 중 한 경로의 확률을 세운다.",
      "두 주머니에서 같은 수의 가상 칸에 공을 배치해 주사위 눈별 빨간 칸을 세어도 된다.",
      "두 주머니를 고를 확률이 항상 같다고 본다.",
    ),
    mark(
      "파란 공 경로의 확률 $\\frac{2}{9}$과 $\\frac{1}{4}$을 비교해 $B$ 쪽이 더 큼을 밝힌다.",
      "파란 공 경로의 확률 하나를 구한다.",
      "두 확률을 분모 $36$으로 통일해 비교한다.",
      "주머니 선택 가능성을 고려하지 않고 주머니 안의 공 비율만 비교한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /빨간 공 \$(\d+)\$개와 파란 공 \$(\d+)\$개.*빨간 공 \$(\d+)\$개와 파란 공 \$(\d+)\$개.*확률은 \$\\frac\{(\d+)\}\{(\d+)\}\$/u.exec(
        visible,
      );
    assert(m && visible.includes("$1$ 이상 $5$ 이하"));
    const [redA, blueA, redB, blueB, target, denominator] = m
      .slice(1)
      .map(Number);
    const a = redA + blueA;
    const b = redB + blueB;
    const total = 6 * a * b;
    const hits = [1, 2, 3, 4, 5].filter(
      (k) =>
        (k * redA * b + (6 - k) * redB * a) * denominator === target * total,
    );
    assert.equal(hits.length, 1);
    const [k] = hits;
    const left = k * blueA * b;
    const right = (6 - k) * blueB * a;
    const frac = (count: number) => {
      const common = gcd(count, total);
      return `\\frac{${count / common}}{${total / common}}`;
    };
    return {
      answer: `$k=${k}$이다. $A$에서 파란 공을 뽑을 확률은 $${frac(left)}$, $B$에서 파란 공을 뽑을 확률은 $${frac(right)}$이므로 $${left > right ? "A" : "B"}$ 쪽이 더 크다.`,
      facts: [
        [`k=${k}`, `\\frac{${target}}{${denominator}}`],
        [frac(left), frac(right)],
      ],
    };
  },
});

const tangentRadius = task({
  code: "m3-tangent-radius-and-contact-chord",
  grade: "중3",
  section: "원의 접선",
  title: "접선과 원까지의 거리로 반지름과 접점 사이 길이 복원",
  anchors: ["m3-06-02-c2", "m3-06-02-c3", "m3-06-02-c6"],
  cues: [
    [/접선/, /원 밖|원 바깥/],
    [/반지름/, /접점.*길이/],
    [/두 접점|접점 사이/, /중심|수직/],
  ],
  shape: {
    givens:
      "같은 외부 점에서 그은 접선의 길이와 외부 점에서 중심 방향으로 잰 원까지의 거리",
    unknown: "반지름과 두 접점 사이 거리",
    reasoning:
      "접선과 반지름의 직각으로 반지름을 역산하고 대칭과 두 가지 넓이 표현으로 접점 사이 거리를 구한다.",
  },
  distinction:
    "02의 접선 길이 문형은 반지름을 주고 두 접선의 길이 합을 구한다. 이 문형은 반지름을 구할 값으로 두고 접선의 길이와 접점 사이 길이를 구별한다.",
  insight:
    "중심과 외부 점을 잇는 직선이 두 접점을 가른다는 사실을 이용해 접점 사이 길이를 높이의 두 배로 계산한다.",
  content:
    "중심이 $O$인 원 밖의 점 $P$에서 이 원에 그은 두 접선의 접점을 $A,B$라 한다. 선분 $PO$가 원과 만나는 점을 $Q$라 하면 $PA=12$, $PQ=8$이다. 원의 반지름과 두 접점 사이의 길이 $AB$를 구하시오. 두 접점이 중심과 외부 점을 잇는 직선을 기준으로 대칭인 이유도 설명하시오.",
  expected:
    "반지름은 $5$이고, 두 접점 사이의 길이 $AB$는 $\\frac{120}{13}$이다.",
  steps: [
    "접점 $A$에서 $OA$와 $PA$는 수직이다. 반지름을 $r$로 놓으면 $OP=OQ+QP=r+8$이다.",
    "직각삼각형 $OAP$에서 $(r+8)^2=r^2+12^2$이다. 정리하면 $16r=80$이므로 $r=5$이고 $OP=13$이다.",
    "두 직각삼각형 $OAP$, $OBP$는 빗변 $OP$를 공유하고 반지름 $OA$, $OB$의 길이가 같다. 따라서 합동이며 $OP$를 사이에 두고 서로 대칭이다.",
    "삼각형 $OAP$의 넓이는 $\\frac{1}{2}\\times5\\times12=30$이다. $OP$를 밑변으로 보면 $A$에서 직선 $OP$까지의 거리는 $30\\times2\\div13=\\frac{60}{13}$이다.",
    "두 접점은 직선 $OP$를 기준으로 대칭이므로 $AB$는 이 거리의 두 배인 $\\frac{120}{13}$이다.",
  ],
  methods: [
    mark(
      "접점에서의 직각과 $OP=r+8$을 이용하여 반지름 $5$와 $OP=13$을 구한다.",
      "직각삼각형과 빗변을 바르게 찾는다.",
      "$(OP-OQ)(OP+OQ)=PA^2$을 사용해도 된다.",
      "$PQ$를 반지름 또는 빗변으로 사용한다.",
    ),
    mark(
      "두 직각삼각형의 합동으로 대칭을 설명하고 넓이로 높이를 구해 $AB=\\frac{120}{13}$을 얻는다.",
      "대칭을 설명하거나 접점에서 중심선까지의 거리를 구한다.",
      "대칭축에 내린 수선과 그 양쪽 삼각형의 넓이를 비교해도 된다.",
      "한 접점에서 중심선까지의 거리를 그대로 $AB$로 사용한다.",
    ),
  ],
  calculate(visible) {
    visible = bareGeometry(visible);
    const m = /\$PA=(\d+)\$, \$PQ=(\d+)\$/u.exec(visible);
    assert(m && visible.includes("선분 $PO$가 원과 만나는 점"));
    const [tangent, gap] = m.slice(1).map(Number);
    const radius = (tangent ** 2 - gap ** 2) / (2 * gap);
    const centerToOutside = radius + gap;
    const numerator = 2 * radius * tangent;
    assert(Number.isInteger(radius) && radius > 0);
    assert.equal(tangent ** 2 + radius ** 2, centerToOutside ** 2);
    const fraction = `\\frac{${numerator}}{${centerToOutside}}`;
    return {
      answer: `반지름은 $${radius}$이고, 두 접점 사이의 길이 $AB$는 $${fraction}$이다.`,
      facts: [
        [String(radius), String(centerToOutside)],
        ["대칭", fraction],
      ],
    };
  },
});

const restoredSpread = task({
  code: "m3-variance-restore-two-records",
  grade: "중3",
  section: "대푯값과 산포도",
  title: "평균과 분산으로 지운 두 점수 복원",
  anchors: ["m3-07-01-c4", "m3-07-01-c6", "m3-07-01-c8"],
  cues: [
    [/평균/, /분산/, /지운|지워|남은/],
    [/두 점수|두 값/, /구하/],
    [/복원|기록/, /맞는지|옳은지|만족하는지/],
  ],
  shape: {
    givens:
      "기록 일부가 지워진 다섯 수의 평균과 분산, 남은 세 수와 경쟁하는 복원안",
    unknown: "누락 점수 두 개, 복원안이 평균과 분산 중 무엇을 만족하는지",
    reasoning:
      "평균에서 편차의 합을 복원해 두 누락 편차가 서로 반대임을 얻고 분산으로 크기를 정한다.",
  },
  distinction:
    "02의 심화하는 평균과 같은 두 값을 더했을 때 분산을 비교한다. 이 문제에서는 평균이 같은 복원안을 분산으로 걸러 누락된 원래 값 두 개를 찾아야 한다.",
  insight:
    "남은 편차의 합이 영이면 누락된 편차들은 서로 반대이고, 편차 제곱의 합으로 두 편차의 크기를 결정할 수 있다.",
  content:
    "정수 점수 다섯 개의 평균은 $10$, 분산은 $\\frac{32}{5}$였다. 두 점수가 지워져 $7,11,12$만 남았고 같은 점수가 여러 번 나올 수 있다. 지워진 두 점수를 작은 것부터 구하시오. 준호는 두 점수를 $8,12$로 복원했는데, 이 복원안이 주어진 평균과 분산을 각각 만족하는지 설명하시오.",
  expected:
    "지워진 점수는 $7,13$이다. 준호의 복원안은 평균 $10$을 만족하지만 분산이 $\\frac{22}{5}$이므로 주어진 분산은 만족하지 않는다.",
  steps: [
    "점수 다섯 개의 합은 $10\\times5=50$이다. 남은 점수의 합은 $7+11+12=30$이므로 지워진 두 점수의 합은 $20$이다.",
    "두 점수의 평균이 $10$이므로 $10$을 기준으로 한 두 편차는 서로 반대이다.",
    "모든 편차 제곱의 합은 $\\frac{32}{5}\\times5=32$이다. 남은 세 점수의 편차 제곱의 합은 $(-3)^2+1^2+2^2=14$이므로 지워진 두 점수의 편차 제곱의 합은 $18$이다.",
    "두 편차는 제곱하면 같은 값이 된다. 각 제곱은 $18\\div2=9$이므로 두 편차는 $-3,3$이다. 따라서 지워진 점수는 $7,13$이다.",
    "준호의 두 점수 $8,12$도 합이 $20$이어서 평균은 $10$이다. 그러나 두 편차의 제곱을 더하면 $(-2)^2+2^2=8$이므로 분산은 $(14+8)\\div5=\\frac{22}{5}$이다. 주어진 분산과 다르다.",
  ],
  methods: [
    mark(
      "지워진 점수의 합 $20$과 편차 제곱의 합 $18$을 구해 원래 두 점수 $7,13$을 구한다.",
      "지워진 두 점수의 합 또는 편차 제곱의 합을 정확히 구한다.",
      "두 점수를 $10$보다 같은 만큼 작은 값과 큰 값으로 두고 제곱을 구한다.",
      "편차의 합이 영이면 두 편차 모두 영이라고 판단한다.",
    ),
    mark(
      "복원안의 평균 $10$과 분산 $\\frac{22}{5}$을 계산하여 평균 조건만 만족함을 설명한다.",
      "복원안의 평균 또는 분산 하나를 정확히 검사한다.",
      "남은 세 점수는 같으므로 지워진 두 점수의 편차 제곱 합만 비교한다.",
      "복원안의 평균이 같으면 분산도 같다고 판단한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /평균은 \$(\d+)\$, 분산은 \$\\frac\{(\d+)\}\{(\d+)\}\$.*\$(\d+),(\d+),(\d+)\$만 남았고.*두 점수를 \$(\d+),(\d+)\$로 복원/u.exec(
        visible,
      );
    assert(m && visible.includes("다섯 개") && visible.includes("같은 점수"));
    const [center, varianceNumerator, count, a, b, c, proposedA, proposedB] = m
      .slice(1)
      .map(Number);
    assert.equal(count, 5);
    const unchanged = [a, b, c];
    const sum = unchanged.reduce((total, score) => total + score, 0);
    const squareSum = (values: number[]) =>
      values.reduce((total, value) => total + (value - center) ** 2, 0);
    const target = center * count - sum;
    const possible = [];
    for (
      let x = center - Math.floor(Math.sqrt(varianceNumerator));
      x <= center;
      x++
    ) {
      const y = target - x;
      if (y >= x && squareSum([...unchanged, x, y]) === varianceNumerator)
        possible.push([x, y]);
    }
    assert.equal(possible.length, 1);
    assert.equal(proposedA + proposedB, target);
    const restored = possible[0].join(",");
    const alternative = `\\frac{${squareSum([...unchanged, proposedA, proposedB])}}{${count}}`;
    return {
      answer: `지워진 점수는 $${restored}$이다. 준호의 복원안은 평균 $${center}$을 만족하지만 분산이 $${alternative}$이므로 주어진 분산은 만족하지 않는다.`,
      facts: [
        [
          String(target),
          String(varianceNumerator - squareSum(unchanged)),
          restored,
        ],
        [String(center), alternative],
      ],
    };
  },
});

export const additionalThinLessonTasks = [
  changedDivision,
  commonPerpendicular,
  splitTriangleArea,
  dieAndBags,
  tangentRadius,
  restoredSpread,
] as const;
