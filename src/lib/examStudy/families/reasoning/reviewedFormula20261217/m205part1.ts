import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-j20509-formula-a1a91dbebb39",
    grade: "중2",
    section: "평행선과 삼각형의 넓이",
    difficulty: "심화중",
    title: "사다리꼴의 옆변 위의 점이 만드는 세 삼각형의 넓이 비교",
    insight:
      "넓이 비교 조건이 두 개이므로 각각 위치 $x$에 대한 부등식으로 바꿔야 하고 두 해집합의 공통부분에서 경계값의 포함 여부를 판단해야 한다. 거리 비 해석, 전체에서 빼기, 부등식 처리가 연결된다.",
    prerequisites: ["m2-05-08-c1", "m1-03-06-c4", "m1-02-02-c5"],
    template:
      "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$인 사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AD}}=[[p]]\\,\\mathrm{cm}$, $\\overline{\\mathrm{BC}}=[[q]]\\,\\mathrm{cm}$이고 두 평행선 사이의 거리는 $24\\,\\mathrm{cm}$이다. 변 $\\overline{\\mathrm{DC}}$를 $12$등분하는 점 중 양 끝점을 제외한 $11$개를 $\\mathrm{D}$에서 가까운 순서로 $\\mathrm{P}_1,\\mathrm{P}_2,\\cdots,\\mathrm{P}_{11}$이라 한다. 점 $\\mathrm{P}_x$에 대하여 $\\triangle \\mathrm{P}_x\\mathrm{AD}$의 넓이가 $\\triangle \\mathrm{P}_x\\mathrm{BC}$의 넓이보다 작고, $\\triangle \\mathrm{P}_x\\mathrm{AB}$의 넓이가 두 삼각형 $\\triangle \\mathrm{P}_x\\mathrm{AD}$, $\\triangle \\mathrm{P}_x\\mathrm{BC}$의 넓이의 합보다 크도록 하는 점 $\\mathrm{P}_x$는 모두 몇 개인지 구하고 그 이유를 설명하시오.",
    parameters: ["p", "q"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "11"] }],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "*", ["var", "p"], ["var", "x"]],
          [
            "arithmetic",
            "*",
            ["var", "q"],
            ["arithmetic", "-", ["int", "12"], ["var", "x"]],
          ],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          [
            "arithmetic",
            "*",
            ["arithmetic", "-", ["var", "p"], ["var", "q"]],
            ["arithmetic", "-", ["var", "x"], ["int", "6"]],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "count",
    editions: [
      {
        values: [3, 9],
        answer: ["2"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{P}_x$는 $\\overline{\\mathrm{DC}}$를 $x:(12-x)$로 나누고 $x$는 $1$ 이상 $11$ 이하의 정수이다. 점 $\\mathrm{D}$는 직선 $\\mathrm{AD}$ 위에, 점 $\\mathrm{C}$는 직선 $\\mathrm{BC}$ 위에 있고 두 직선 사이의 거리가 $24\\,\\mathrm{cm}$이므로 $\\mathrm{P}_x$에서 직선 $\\mathrm{AD}$까지의 거리는 $24\\times\\frac{x}{12}=2x$이다. 직선 $\\mathrm{BC}$까지의 거리는 $24\\times\\frac{12-x}{12}=2(12-x)$이다.",
          "밑변을 $\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{BC}}$로 잡으면 $\\triangle \\mathrm{P}_x\\mathrm{AD}=\\frac{1}{2}\\times 3\\times 2x=3x$이고 $\\triangle \\mathrm{P}_x\\mathrm{BC}=\\frac{1}{2}\\times 9\\times 2(12-x)=108-9x$이다. 첫째 조건은 $3x<108-9x$이므로 $12x<108$에서 $x<9$이다. $x=9$이면 두 넓이가 모두 $27$이어서 부등호가 성립하지 않으므로 제외된다.",
          "사다리꼴의 넓이는 $\\frac{1}{2}\\times(3+9)\\times 24=144$이다. $\\mathrm{P}_x$가 변 $\\overline{\\mathrm{DC}}$ 위에 있으므로 $\\triangle \\mathrm{P}_x\\mathrm{AD}$, $\\triangle \\mathrm{P}_x\\mathrm{AB}$, $\\triangle \\mathrm{P}_x\\mathrm{BC}$가 사다리꼴을 빈틈없이 채운다. 따라서 $\\triangle \\mathrm{P}_x\\mathrm{AB}=144-3x-(108-9x)=36+6x$이다.",
          "둘째 조건은 $36+6x>3x+(108-9x)$이고 우변을 정리하면 $108-6x$이므로 $12x>72$에서 $x>6$이다. $x=6$이면 $\\triangle \\mathrm{P}_6\\mathrm{AB}=72$이고 두 삼각형의 넓이의 합도 $18+54=72$로 같아 제외된다.",
          "두 조건의 공통 범위는 $6<x<9$이므로 정수 $x$는 $7$, $8$이다. $x=7$이면 $21<45$이고 $\\triangle \\mathrm{P}_7\\mathrm{AB}=78$, 두 넓이의 합은 $66$이어서 $78>66$이다. $x=8$이면 $24<36$이고 $\\triangle \\mathrm{P}_8\\mathrm{AB}=84$, 두 넓이의 합은 $60$이어서 $84>60$이다. 따라서 조건에 맞는 점은 $2$개이다.",
        ],
        methods: [
          {
            full: "$2$점: 거리의 비 $x:(12-x)$를 근거로 두 거리 $2x$, $2(12-x)$를 구하고 $\\triangle \\mathrm{P}_x\\mathrm{AD}=3x$, $\\triangle \\mathrm{P}_x\\mathrm{BC}=108-9x$를 모두 옳게 쓴다.",
            partial:
              "$1$점: 거리 $2x$, $2(12-x)$는 옳게 구했으나 한 삼각형의 넓이식에서 밑변이나 계수를 잘못 쓴다.",
            alternative:
              "높이를 직접 구하지 않고 $\\triangle \\mathrm{P}_x\\mathrm{AD}$와 $\\triangle \\mathrm{P}_x\\mathrm{BC}$가 $\\overline{\\mathrm{DP}_x}:\\overline{\\mathrm{P}_x\\mathrm{C}}$에 비례하는 높이를 가진다는 논증으로 같은 식을 얻어도 full이다.",
            error:
              "$\\mathrm{P}_x$까지의 거리를 $x$ 또는 $12-x$로 그대로 써서 높이로 사용하는 오류가 있다.",
          },
          {
            full: "$2$점: 사다리꼴의 넓이 $144$에서 두 삼각형을 빼 $\\triangle \\mathrm{P}_x\\mathrm{AB}=36+6x$를 얻고 두 조건을 $x<9$, $x>6$으로 정리한다.",
            partial:
              "$1$점: $\\triangle \\mathrm{P}_x\\mathrm{AB}=36+6x$까지는 옳으나 부등식을 정리하다가 한 범위를 잘못 구한다.",
            alternative:
              "둘째 조건을 두 삼각형의 넓이의 합 $108-6x$가 사다리꼴 넓이의 절반인 $72$보다 작다는 뜻으로 보고 $x>6$을 얻어도 full이다.",
            error:
              "세 삼각형이 사다리꼴을 채운다는 근거 없이 $\\triangle \\mathrm{P}_x\\mathrm{AB}$를 계산하거나 사다리꼴의 넓이를 $\\frac{1}{2}\\times 3\\times 9\\times 24$처럼 잘못 계산한다.",
          },
          {
            full: "$2$점: $6<x<9$에서 경계값 $x=6$, $x=9$가 등호가 되어 제외됨을 확인하고 $x=7$, $8$을 모두 찾아 $2$개라고 쓴다.",
            partial:
              "$1$점: 공통 범위는 옳게 구했으나 경계값 처리나 정수 나열에서 하나를 빠뜨리거나 포함한다.",
            alternative:
              "수직선 또는 표에서 $x=1$부터 $11$까지 두 조건을 직접 확인하여 $7$, $8$만 남는 것을 보여도 full이다.",
            error:
              "부등호의 등호를 포함하여 $x=6$ 또는 $x=9$를 답에 넣어 $4$개로 세는 오류가 있다.",
          },
        ],
      },
      {
        values: [2, 10],
        answer: ["3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "점 $\\mathrm{P}_x$는 $\\overline{\\mathrm{DC}}$를 $x:(12-x)$로 나누고 $x$는 $1$ 이상 $11$ 이하의 정수이다. 두 평행선 사이의 거리가 $24\\,\\mathrm{cm}$이므로 $\\mathrm{P}_x$에서 직선 $\\mathrm{AD}$까지의 거리는 $24\\times\\frac{x}{12}=2x$이고 직선 $\\mathrm{BC}$까지의 거리는 $2(12-x)$이다.",
          "따라서 $\\triangle \\mathrm{P}_x\\mathrm{AD}=\\frac{1}{2}\\times 2\\times 2x=2x$이고 $\\triangle \\mathrm{P}_x\\mathrm{BC}=\\frac{1}{2}\\times 10\\times 2(12-x)=120-10x$이다. 첫째 조건은 $2x<120-10x$이므로 $12x<120$에서 $x<10$이다. $x=10$이면 두 넓이가 모두 $20$이어서 제외된다.",
          "사다리꼴의 넓이는 $\\frac{1}{2}\\times(2+10)\\times 24=144$이다. 세 삼각형 $\\triangle \\mathrm{P}_x\\mathrm{AD}$, $\\triangle \\mathrm{P}_x\\mathrm{AB}$, $\\triangle \\mathrm{P}_x\\mathrm{BC}$가 사다리꼴을 채우므로 $\\triangle \\mathrm{P}_x\\mathrm{AB}=144-2x-(120-10x)=24+8x$이다.",
          "둘째 조건은 $24+8x>2x+(120-10x)$이고 우변은 $120-8x$이므로 $16x>96$에서 $x>6$이다. $x=6$이면 $\\triangle \\mathrm{P}_6\\mathrm{AB}=72$이고 두 넓이의 합도 $12+60=72$로 같아 제외된다.",
          "공통 범위는 $6<x<10$이므로 정수 $x$는 $7$, $8$, $9$이다. $x=9$이면 $18<30$이고 $\\triangle \\mathrm{P}_9\\mathrm{AB}=96$, 두 넓이의 합은 $48$이어서 $96>48$이다. $x=7$과 $x=8$도 같은 방식으로 두 조건을 만족한다. 따라서 조건에 맞는 점은 $3$개이다.",
        ],
        methods: [
          {
            full: "$2$점: 거리 $2x$, $2(12-x)$를 비례로 구하고 $\\triangle \\mathrm{P}_x\\mathrm{AD}=2x$, $\\triangle \\mathrm{P}_x\\mathrm{BC}=120-10x$를 옳게 쓴다.",
            partial:
              "$1$점: 두 거리는 옳으나 한 삼각형의 밑변을 바꾸어 쓰거나 계수를 틀린다.",
            alternative:
              "두 삼각형의 높이가 $\\overline{\\mathrm{DP}_x}:\\overline{\\mathrm{P}_x\\mathrm{C}}$와 같은 비를 이룬다는 비례 논증으로 넓이식을 얻어도 full이다.",
            error: "높이를 $x$, $12-x$로 쓰고 $24$를 곱하지 않는 오류가 있다.",
          },
          {
            full: "$2$점: 사다리꼴의 넓이 $144$를 이용해 $\\triangle \\mathrm{P}_x\\mathrm{AB}=24+8x$를 얻고 두 조건을 $x<10$, $x>6$으로 정리한다.",
            partial:
              "$1$점: $\\triangle \\mathrm{P}_x\\mathrm{AB}$의 식은 옳으나 한 부등식을 풀 때 계산 오류가 있다.",
            alternative:
              "두 삼각형의 넓이의 합 $120-8x$가 $72$보다 작다는 조건으로 바꾸어 $x>6$을 얻어도 full이다.",
            error:
              "$\\triangle \\mathrm{P}_x\\mathrm{AB}$를 구할 때 $144$에서 두 삼각형 중 하나만 빼는 오류가 있다.",
          },
          {
            full: "$2$점: 경계값 $x=6$, $x=10$이 등호가 되어 제외됨을 확인하고 $x=7$, $8$, $9$를 찾아 $3$개라고 쓴다.",
            partial:
              "$1$점: 공통 범위를 구했으나 경계값을 잘못 처리하거나 정수를 하나 빠뜨린다.",
            alternative:
              "$x=1$부터 $11$까지 표로 직접 두 조건을 점검해 $7$, $8$, $9$만 남음을 보여도 full이다.",
            error:
              "$x=6$ 또는 $x=10$을 포함하여 개수를 $4$ 또는 $5$로 세는 오류가 있다.",
          },
        ],
      },
      {
        values: [1, 11],
        answer: ["4"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "점 $\\mathrm{P}_x$는 $\\overline{\\mathrm{DC}}$를 $x:(12-x)$로 나누고 $x$는 $1$ 이상 $11$ 이하의 정수이다. 평행선 사이의 거리가 $24\\,\\mathrm{cm}$이므로 $\\mathrm{P}_x$에서 직선 $\\mathrm{AD}$까지의 거리는 $2x$이고 직선 $\\mathrm{BC}$까지의 거리는 $2(12-x)$이다.",
          "그러므로 $\\triangle \\mathrm{P}_x\\mathrm{AD}=\\frac{1}{2}\\times 1\\times 2x=x$이고 $\\triangle \\mathrm{P}_x\\mathrm{BC}=\\frac{1}{2}\\times 11\\times 2(12-x)=132-11x$이다. 첫째 조건은 $x<132-11x$이므로 $12x<132$에서 $x<11$이다. $x=11$이면 두 넓이가 모두 $11$이어서 제외된다.",
          "사다리꼴의 넓이는 $\\frac{1}{2}\\times(1+11)\\times 24=144$이다. $\\mathrm{P}_x$가 변 $\\overline{\\mathrm{DC}}$ 위에 있어 세 삼각형이 사다리꼴을 채우므로 $\\triangle \\mathrm{P}_x\\mathrm{AB}=144-x-(132-11x)=12+10x$이다.",
          "둘째 조건은 $12+10x>x+(132-11x)$이고 우변은 $132-10x$이므로 $20x>120$에서 $x>6$이다. $x=6$이면 $\\triangle \\mathrm{P}_6\\mathrm{AB}=72$이고 두 넓이의 합도 $6+66=72$로 같아 제외된다.",
          "공통 범위는 $6<x<11$이므로 정수 $x$는 $7$, $8$, $9$, $10$이다. $x=10$이면 $10<22$이고 $\\triangle \\mathrm{P}_{10}\\mathrm{AB}=112$, 두 넓이의 합은 $32$이어서 $112>32$이다. 나머지 세 값도 같은 방식으로 두 조건을 만족한다. 따라서 조건에 맞는 점은 $4$개이다.",
        ],
        methods: [
          {
            full: "$2$점: 두 거리 $2x$, $2(12-x)$를 비례로 구하고 $\\triangle \\mathrm{P}_x\\mathrm{AD}=x$, $\\triangle \\mathrm{P}_x\\mathrm{BC}=132-11x$를 옳게 쓴다.",
            partial:
              "$1$점: 거리는 옳으나 한 삼각형의 넓이식에서 밑변과 높이를 잘못 대응시킨다.",
            alternative:
              "높이의 비가 $x:(12-x)$임을 이용해 두 넓이를 비례식으로 표현하는 논증도 full이다.",
            error:
              "밑변 $\\overline{\\mathrm{AD}}$를 $1\\,\\mathrm{cm}$ 대신 $11\\,\\mathrm{cm}$로 바꾸어 두 식을 서로 뒤바꾸어 쓴다.",
          },
          {
            full: "$2$점: 사다리꼴의 넓이 $144$를 이용해 $\\triangle \\mathrm{P}_x\\mathrm{AB}=12+10x$를 얻고 두 조건을 $x<11$, $x>6$으로 정리한다.",
            partial:
              "$1$점: $\\triangle \\mathrm{P}_x\\mathrm{AB}$의 식은 옳으나 한 부등식의 정리에서 부호나 계산 오류가 있다.",
            alternative:
              "둘째 조건을 두 삼각형의 넓이의 합 $132-10x$가 $72$보다 작다는 뜻으로 바꾸어 $x>6$을 얻어도 full이다.",
            error:
              "부등식 $12+10x>132-10x$를 풀면서 $20x>144$처럼 상수항을 잘못 옮긴다.",
          },
          {
            full: "$2$점: 경계값 $x=6$, $x=11$이 등호가 되어 제외됨을 확인하고 $x=7$, $8$, $9$, $10$을 찾아 $4$개라고 쓴다.",
            partial:
              "$1$점: 공통 범위는 옳으나 정수를 하나 빠뜨리거나 경계값을 포함한다.",
            alternative:
              "수직선에 두 범위를 겹쳐 그리고 정수를 나열하거나 $x=1$부터 $11$까지 직접 확인해도 full이다.",
            error:
              "$x$의 가능한 범위를 $1$ 이상 $11$ 이하로만 보고 $x=11$을 포함해 $5$개로 센다.",
          },
        ],
      },
      {
        values: [10, 2],
        answer: ["1"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{P}_x$는 $\\overline{\\mathrm{DC}}$를 $x:(12-x)$로 나누고 $x$는 $1$ 이상 $11$ 이하의 정수이다. 평행선 사이의 거리가 $24\\,\\mathrm{cm}$이므로 $\\mathrm{P}_x$에서 직선 $\\mathrm{AD}$까지의 거리는 $2x$이고 직선 $\\mathrm{BC}$까지의 거리는 $2(12-x)$이다.",
          "이번에는 $\\overline{\\mathrm{AD}}=10\\,\\mathrm{cm}$, $\\overline{\\mathrm{BC}}=2\\,\\mathrm{cm}$이므로 $\\triangle \\mathrm{P}_x\\mathrm{AD}=\\frac{1}{2}\\times 10\\times 2x=10x$이고 $\\triangle \\mathrm{P}_x\\mathrm{BC}=\\frac{1}{2}\\times 2\\times 2(12-x)=24-2x$이다. 첫째 조건은 $10x<24-2x$이므로 $12x<24$에서 $x<2$이다. $x=2$이면 두 넓이가 모두 $20$이어서 제외된다.",
          "사다리꼴의 넓이는 $\\frac{1}{2}\\times(10+2)\\times 24=144$이다. 세 삼각형이 사다리꼴을 채우므로 $\\triangle \\mathrm{P}_x\\mathrm{AB}=144-10x-(24-2x)=120-8x$이다.",
          "둘째 조건은 $120-8x>10x+(24-2x)$이고 우변은 $24+8x$이므로 $96>16x$에서 $x<6$이다. 이 범위는 첫째 조건 $x<2$에 포함되므로 더 강한 조건은 첫째 조건이다.",
          "두 조건을 모두 만족하는 정수는 $x=1$뿐이다. 이때 $\\triangle \\mathrm{P}_1\\mathrm{AD}=10$, $\\triangle \\mathrm{P}_1\\mathrm{BC}=22$, $\\triangle \\mathrm{P}_1\\mathrm{AB}=112$이다. $10<22$이고 두 넓이의 합이 $32$이므로 $112>32$이다. 따라서 조건에 맞는 점은 $1$개이다.",
        ],
        methods: [
          {
            full: "$2$점: 두 거리 $2x$, $2(12-x)$를 구하고 $\\triangle \\mathrm{P}_x\\mathrm{AD}=10x$, $\\triangle \\mathrm{P}_x\\mathrm{BC}=24-2x$를 옳게 쓴다.",
            partial:
              "$1$점: 거리는 옳으나 두 밑변의 길이를 서로 바꾸어 한 넓이식이 틀린다.",
            alternative:
              "$\\overline{\\mathrm{AD}}:\\overline{\\mathrm{BC}}=5:1$과 높이의 비 $x:(12-x)$를 곱해 두 넓이의 비를 세우는 논증도 full이다.",
            error:
              "$\\overline{\\mathrm{AD}}$와 $\\overline{\\mathrm{BC}}$의 길이를 앞 판본과 같다고 보고 $3x$, $108-9x$ 등을 그대로 쓴다.",
          },
          {
            full: "$2$점: 사다리꼴의 넓이 $144$를 이용해 $\\triangle \\mathrm{P}_x\\mathrm{AB}=120-8x$를 얻고 두 조건을 $x<2$, $x<6$으로 정리한다.",
            partial:
              "$1$점: $\\triangle \\mathrm{P}_x\\mathrm{AB}$의 식은 옳으나 한 범위를 잘못 정리하거나 부등호 방향을 틀린다.",
            alternative:
              "두 삼각형의 넓이의 합 $24+8x$가 $72$보다 작다는 조건으로 바꾸어 $x<6$을 얻어도 full이다.",
            error:
              "둘째 조건에서 앞 판본처럼 $x>6$이라고 결론짓는 오류가 있다.",
          },
          {
            full: "$2$점: 두 범위의 공통부분이 $x<2$임을 보이고 $x=2$가 등호가 되어 제외됨을 확인해 $x=1$ 하나를 찾아 $1$개라고 쓴다.",
            partial:
              "$1$점: 공통 범위는 구했으나 경계값 $x=2$의 처리나 정수 판단에 오류가 있다.",
            alternative:
              "$x=1$일 때 세 넓이를 직접 계산하여 두 조건을 확인하고 $x=2$ 이상은 첫째 조건이 깨짐을 보여도 full이다.",
            error:
              "첫째 조건과 둘째 조건의 범위를 합쳐서 $x<6$으로 보고 $5$개로 센다.",
          },
        ],
      },
    ],
  },
];

export const m205part1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
