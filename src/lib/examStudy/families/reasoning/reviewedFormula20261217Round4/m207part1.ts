import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20701-formula-7cb6599be263",
    grade: "중2",
    section: "삼각형에서 평행선 사이의 선분의 길이의 비",
    difficulty: "심화중",
    title:
      "두 평행선으로 생긴 평행사변형과 작은 삼각형의 둘레 비교로 평행선 길이 복원",
    insight:
      "닮음 관계를 두 번 사용해야 한다. 첫 번째는 삼각형 ADE와 ABC, 두 번째는 EF가 AB와 평행해서 생기는 삼각형 EFC와 ABC이다. 여기에 평행사변형의 대변 성질로 길이를 옮기는 판단, 최대공약수를 이용한 배수 판단, 일차식의 차의 부호 판단이 이어진다. 판본마다 정수 조건만으로 남는 후보 중 일부가 둘레 조건에서 탈락한다. $3$번 판본에서는 경계값에서 두 둘레가 같아져 그 후보가 제외된다. 판본별 정답 개수는 $1$개, $2$개, $3$개, $5$개로 다르다.",
    prerequisites: ["m1-03-06-c4", "m1-02-02-c5", "m1-01-03-c2"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[p]]$, $\\overline{\\mathrm{BC}}=[[q]]$, $\\overline{\\mathrm{CA}}=[[r]]$이다. 변 $\\mathrm{AB}$의 내부에 점 $\\mathrm{D}$를 잡는다. $\\mathrm{D}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선이 $\\overline{\\mathrm{AC}}$와 만나는 점을 $\\mathrm{E}$라 하고, $\\mathrm{E}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{F}$라 한다. $\\overline{\\mathrm{AD}}$와 $\\overline{\\mathrm{DE}}$의 길이는 모두 자연수이고, 사각형 $\\mathrm{DBFE}$의 둘레는 삼각형 $\\mathrm{EFC}$의 둘레보다 길다. 이때 $\\overline{\\mathrm{DE}}$의 길이가 될 수 있는 값을 모두 구하고, 그 밖의 값은 없음을 풀이 과정과 함께 설명하시오.",
    parameters: ["p", "q", "r"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "p"], ["int", "1"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "q"], ["var", "x"]],
            ["var", "p"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "*",
            ["int", "2"],
            [
              "arithmetic",
              "+",
              ["arithmetic", "-", ["var", "p"], ["var", "x"]],
              [
                "arithmetic",
                "/",
                ["arithmetic", "*", ["var", "q"], ["var", "x"]],
                ["var", "p"],
              ],
            ],
          ],
          [
            "arithmetic",
            "/",
            [
              "arithmetic",
              "*",
              [
                "arithmetic",
                "+",
                ["arithmetic", "+", ["var", "p"], ["var", "q"]],
                ["var", "r"],
              ],
              ["arithmetic", "-", ["var", "p"], ["var", "x"]],
            ],
            ["var", "p"],
          ],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "/",
      ["arithmetic", "*", ["var", "q"], ["var", "x"]],
      ["var", "p"],
    ],
    reduction: "values",
    editions: [
      {
        values: [15, 10, 20],
        answer: ["6", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=x$라 하면 점 $\\mathrm{D}$가 변 $\\mathrm{AB}$의 내부에 있으므로 $1\\le x\\le 14$이다. $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{ADE}$와 삼각형 $\\mathrm{ABC}$는 닮음이고 닮음비는 $x:15$이다. 따라서 $\\overline{\\mathrm{DE}}=10\\times\\frac{x}{15}=\\frac{2x}{3}$이다.",
          "사각형 $\\mathrm{DBFE}$는 $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BF}}$이고 $\\overline{\\mathrm{DB}}\\parallel\\overline{\\mathrm{EF}}$이므로 평행사변형이다. 그러므로 $\\overline{\\mathrm{EF}}=\\overline{\\mathrm{DB}}=15-x$이고 $\\overline{\\mathrm{BF}}=\\overline{\\mathrm{DE}}=\\frac{2x}{3}$이다. 둘레는 $2\\left(15-x+\\frac{2x}{3}\\right)=30-\\frac{2x}{3}$이다.",
          "$\\overline{\\mathrm{EF}}\\parallel\\overline{\\mathrm{AB}}$이므로 삼각형 $\\mathrm{EFC}$와 삼각형 $\\mathrm{ABC}$는 닮음이다. 닮음비는 $\\overline{\\mathrm{CE}}:\\overline{\\mathrm{CA}}=\\overline{\\mathrm{DB}}:\\overline{\\mathrm{AB}}=(15-x):15$이다. 삼각형 $\\mathrm{ABC}$의 둘레가 $45$이므로 삼각형 $\\mathrm{EFC}$의 둘레는 $45\\times\\frac{15-x}{15}=45-3x$이다.",
          "$\\overline{\\mathrm{DE}}=\\frac{2x}{3}$가 자연수이려면 $2$와 $3$이 서로소이므로 $x$가 $3$의 배수여야 한다. $1\\le x\\le 14$이므로 후보는 $x=3,6,9,12$이다.",
          "사각형의 둘레가 더 길다는 조건은 $30-\\frac{2x}{3}>45-3x$이다. 정리하면 $\\frac{7x}{3}>15$이므로 $x>\\frac{45}{7}$이다. $x=3$이면 두 둘레는 $28$과 $36$, $x=6$이면 $26$과 $27$이므로 둘 다 제외된다. $x=9$이면 $24$와 $18$, $x=12$이면 $22$와 $9$이므로 조건을 만족한다.",
          "따라서 $x=9,12$이고 이에 대응하는 $\\overline{\\mathrm{DE}}$의 값은 $6$, $8$이다. 제외된 후보는 둘레의 대소 비교에서 탈락했고 $x$가 $3$의 배수가 아니면 $\\overline{\\mathrm{DE}}$가 자연수가 아니다. 따라서 가능한 값은 $6$, $8$뿐이다.",
        ],
        methods: [
          {
            full: "닮음을 써서 $\\overline{\\mathrm{DE}}=\\frac{2x}{3}$, 사각형 둘레 $30-\\frac{2x}{3}$, 삼각형 $\\mathrm{EFC}$의 둘레 $45-3x$를 모두 올바르게 구하면 $2$점이다.",
            partial:
              "세 식 중 한두 개만 올바르게 구하면 $1$점이다. 식 하나가 맞고 나머지가 빠졌거나 틀린 경우도 같다.",
            alternative:
              "평행선 사이의 선분의 비 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DE}}:\\overline{\\mathrm{BC}}$를 쓰거나, $t=\\frac{x}{15}$로 두고 $\\overline{\\mathrm{DE}}=10t$로 구해도 같은 점수를 준다. 삼각형 $\\mathrm{EFC}$의 둘레를 세 변의 합으로 직접 구해도 인정한다.",
            error:
              "사각형의 둘레를 $\\overline{\\mathrm{DB}}+\\overline{\\mathrm{DE}}$로만 쓰고 $2$배를 빠뜨린다. 또는 삼각형 $\\mathrm{EFC}$의 닮음비를 $(15-x):x$로 잘못 잡는다.",
          },
          {
            full: "$\\overline{\\mathrm{DE}}$가 자연수일 조건에서 $x$가 $3$의 배수임을 구하고 범위 $1\\le x\\le 14$와 함께 후보 $3,6,9,12$를 모두 나열하면 $2$점이다.",
            partial:
              "배수 조건은 구했으나 후보를 빠뜨리거나 $x$의 범위를 쓰지 않았으면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{DE}}=y$로 두고 $x=\\frac{3y}{2}$에서 $y$가 짝수여야 한다고 논증한 뒤 $x\\le 14$로 $y=2,4,6,8$을 얻어도 인정한다. 이후 둘레 조건과 연결하면 같은 답이 나온다.",
            error:
              "$x$가 $14$까지라는 범위를 놓쳐 $x=15$ 이상을 후보에 넣는다. 또는 $\\overline{\\mathrm{AD}}$는 자연수이면 되므로 $x$의 배수 조건은 필요 없다고 착각한다.",
          },
          {
            full: "$\\frac{7x}{3}-15>0$에서 경계값 $\\frac{45}{7}$를 구하고, 후보 $x=3,6$을 두 둘레 값으로 비교해 제외하며 $x=9,12$를 확인하면 $2$점이다.",
            partial:
              "경계값 또는 범위는 구했으나 제외 후보를 구체적인 둘레 값으로 비교하지 않았으면 $1$점이다.",
            alternative:
              "부등식을 풀지 않고 네 후보를 직접 대입하여 둘레를 비교해도 인정한다. 단 네 후보를 모두 비교해야 하며 다른 값이 없는 이유를 써야 한다.",
            error:
              "부등호 방향을 거꾸로 하여 $x<\\frac{45}{7}$로 쓰고 $\\overline{\\mathrm{DE}}=2,4$를 답으로 한다. 또는 경계값 $\\frac{45}{7}$ 자체를 후보에 넣는다.",
          },
        ],
      },
      {
        values: [12, 9, 15],
        answer: ["6"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=x$라 하면 점 $\\mathrm{D}$가 변 $\\mathrm{AB}$의 내부에 있으므로 $1\\le x\\le 11$이다. $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{ADE}$와 삼각형 $\\mathrm{ABC}$는 닮음비가 $x:12$인 닮음이다. 따라서 $\\overline{\\mathrm{DE}}=9\\times\\frac{x}{12}=\\frac{3x}{4}$이다.",
          "사각형 $\\mathrm{DBFE}$는 두 쌍의 대변이 각각 평행하므로 평행사변형이다. 그러므로 $\\overline{\\mathrm{EF}}=\\overline{\\mathrm{DB}}=12-x$이고 $\\overline{\\mathrm{BF}}=\\overline{\\mathrm{DE}}=\\frac{3x}{4}$이다. 둘레는 $2\\left(12-x+\\frac{3x}{4}\\right)=24-\\frac{x}{2}$이다.",
          "$\\overline{\\mathrm{EF}}\\parallel\\overline{\\mathrm{AB}}$이므로 삼각형 $\\mathrm{EFC}$와 삼각형 $\\mathrm{ABC}$는 닮음이다. 닮음비는 $\\overline{\\mathrm{CE}}:\\overline{\\mathrm{CA}}=\\overline{\\mathrm{DB}}:\\overline{\\mathrm{AB}}=(12-x):12$이다. 삼각형 $\\mathrm{ABC}$의 둘레가 $36$이므로 삼각형 $\\mathrm{EFC}$의 둘레는 $36\\times\\frac{12-x}{12}=36-3x$이다.",
          "$\\overline{\\mathrm{DE}}=\\frac{3x}{4}$가 자연수이려면 $3$과 $4$가 서로소이므로 $x$가 $4$의 배수여야 한다. $1\\le x\\le 11$이므로 후보는 $x=4,8$이다.",
          "조건은 $24-\\frac{x}{2}>36-3x$이고 정리하면 $\\frac{5x}{2}>12$이므로 $x>\\frac{24}{5}$이다. $x=4$이면 두 둘레는 $22$와 $24$이므로 사각형의 둘레가 더 짧아 제외된다. $x=8$이면 $20$과 $12$이므로 조건을 만족한다.",
          "따라서 $x=8$이고 $\\overline{\\mathrm{DE}}=\\frac{3\\times 8}{4}=6$이다. $\\overline{\\mathrm{DE}}=3$은 자연수 조건만으로는 가능하지만 둘레 조건에서 탈락한다. 따라서 가능한 값은 $6$ 하나뿐이다.",
        ],
        methods: [
          {
            full: "닮음을 써서 $\\overline{\\mathrm{DE}}=\\frac{3x}{4}$, 사각형 둘레 $24-\\frac{x}{2}$, 삼각형 $\\mathrm{EFC}$의 둘레 $36-3x$를 모두 올바르게 구하면 $2$점이다.",
            partial: "세 식 중 한두 개만 올바르게 구하면 $1$점이다.",
            alternative:
              "비례식 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DE}}:\\overline{\\mathrm{BC}}$를 쓰거나 $t=\\frac{x}{12}$로 두고 $\\overline{\\mathrm{DE}}=9t$로 구해도 인정한다. 삼각형 $\\mathrm{EFC}$의 둘레를 세 변의 합으로 직접 구해도 같은 점수를 준다.",
            error:
              "사각형의 둘레에서 $2$배를 빠뜨린다. 또는 $\\overline{\\mathrm{BF}}$를 $\\overline{\\mathrm{DE}}$가 아니라 $\\overline{\\mathrm{EF}}$와 같다고 쓴다.",
          },
          {
            full: "$\\overline{\\mathrm{DE}}$가 자연수일 조건에서 $x$가 $4$의 배수임을 구하고 범위 $1\\le x\\le 11$과 함께 후보 $4,8$을 구하면 $2$점이다.",
            partial:
              "배수 조건만 쓰고 후보를 완성하지 못했거나 범위를 쓰지 않았으면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{DE}}=y$로 두고 $x=\\frac{4y}{3}$에서 $y$가 $3$의 배수여야 한다고 논증한 뒤 $x\\le 11$로 $y=3,6$을 얻어도 인정한다.",
            error:
              "$x$가 $4$의 배수가 아니어도 된다고 보고 $x=1,2,\\ldots,11$을 모두 후보로 두거나 $x=12$를 후보에 넣는다.",
          },
          {
            full: "$\\frac{5x}{2}-12>0$에서 경계값 $\\frac{24}{5}$를 구하고 $x=4$를 둘레 $22$와 $24$로 비교해 제외하며 $x=8$이 가능함을 확인하면 $2$점이다.",
            partial:
              "경계값은 구했으나 제외 후보의 둘레 비교가 없거나 마지막 확인이 빠졌으면 $1$점이다.",
            alternative:
              "부등식 없이 두 후보를 직접 대입해 비교해도 인정한다. 후보가 두 개뿐이므로 둘 다 비교해야 한다.",
            error:
              "부등호 방향을 거꾸로 하여 $x=4$를 답으로 하고 $\\overline{\\mathrm{DE}}=3$이라 쓴다.",
          },
        ],
      },
      {
        values: [18, 12, 18],
        answer: ["6", "8", "10"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=x$라 하면 점 $\\mathrm{D}$가 변 $\\mathrm{AB}$의 내부에 있으므로 $1\\le x\\le 17$이다. $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{ADE}$와 삼각형 $\\mathrm{ABC}$는 닮음비가 $x:18$인 닮음이다. 따라서 $\\overline{\\mathrm{DE}}=12\\times\\frac{x}{18}=\\frac{2x}{3}$이다.",
          "사각형 $\\mathrm{DBFE}$는 평행사변형이므로 $\\overline{\\mathrm{EF}}=\\overline{\\mathrm{DB}}=18-x$이고 $\\overline{\\mathrm{BF}}=\\overline{\\mathrm{DE}}=\\frac{2x}{3}$이다. 둘레는 $2\\left(18-x+\\frac{2x}{3}\\right)=36-\\frac{2x}{3}$이다.",
          "$\\overline{\\mathrm{EF}}\\parallel\\overline{\\mathrm{AB}}$이므로 삼각형 $\\mathrm{EFC}$와 삼각형 $\\mathrm{ABC}$는 닮음비가 $(18-x):18$인 닮음이다. 삼각형 $\\mathrm{ABC}$의 둘레가 $48$이므로 삼각형 $\\mathrm{EFC}$의 둘레는 $48\\times\\frac{18-x}{18}=48-\\frac{8x}{3}$이다.",
          "$\\overline{\\mathrm{DE}}=\\frac{2x}{3}$가 자연수이려면 $x$가 $3$의 배수여야 한다. $1\\le x\\le 17$이므로 후보는 $x=3,6,9,12,15$이다.",
          "두 둘레의 차는 $\\left(36-\\frac{2x}{3}\\right)-\\left(48-\\frac{8x}{3}\\right)=2x-12$이다. 이 값이 $0$보다 커야 하므로 $x>6$이다. $x=3$이면 두 둘레는 $34$와 $40$이므로 제외된다. $x=6$이면 두 둘레가 모두 $32$로 같으므로 더 길다는 조건을 만족하지 않아 제외된다.",
          "$x=9$이면 $30$과 $24$, $x=12$이면 $28$과 $16$, $x=15$이면 $26$과 $8$이므로 모두 조건을 만족한다. 이때 $\\overline{\\mathrm{DE}}$는 차례로 $6$, $8$, $10$이다. 따라서 가능한 값은 $6$, $8$, $10$이다.",
        ],
        methods: [
          {
            full: "닮음을 써서 $\\overline{\\mathrm{DE}}=\\frac{2x}{3}$, 사각형 둘레 $36-\\frac{2x}{3}$, 삼각형 $\\mathrm{EFC}$의 둘레 $48-\\frac{8x}{3}$를 모두 올바르게 구하면 $2$점이다.",
            partial: "세 식 중 한두 개만 올바르게 구하면 $1$점이다.",
            alternative:
              "비례식 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DE}}:\\overline{\\mathrm{BC}}$를 쓰거나 $t=\\frac{x}{18}$로 두고 $\\overline{\\mathrm{DE}}=12t$로 구해도 인정한다. 삼각형 $\\mathrm{EFC}$의 세 변을 각각 구해 더해도 같은 점수를 준다.",
            error:
              "삼각형 $\\mathrm{ABC}$의 둘레를 $18+12+18$ 대신 $18+12$로 계산한다. 또는 사각형의 둘레에서 $2$배를 빠뜨린다.",
          },
          {
            full: "$x$가 $3$의 배수임을 구하고 범위 $1\\le x\\le 17$과 함께 후보 $3,6,9,12,15$를 모두 나열하면 $2$점이다.",
            partial:
              "배수 조건은 구했으나 후보를 일부 빠뜨리거나 범위를 쓰지 않았으면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{DE}}=y$로 두고 $x=\\frac{3y}{2}$에서 $y$가 짝수여야 한다고 논증한 뒤 $x\\le 17$로 $y=2,4,6,8,10$을 얻어도 인정한다.",
            error: "$x=18$까지 후보에 넣거나 $x=15$를 빠뜨린다.",
          },
          {
            full: "$2x-12>0$에서 $x>6$을 구하고, $x=6$에서 두 둘레가 같아 제외됨과 $x=3$의 비교를 쓴 뒤 $x=9,12,15$를 확인하면 $2$점이다.",
            partial:
              "경계값은 구했으나 등호 경우를 다루지 않았거나 제외 후보의 비교가 빠졌으면 $1$점이다.",
            alternative:
              "부등식 없이 다섯 후보를 모두 대입하여 두 둘레를 비교해도 인정한다.",
            error:
              "$x\\ge 6$으로 보고 $\\overline{\\mathrm{DE}}=4$를 답에 포함한다.",
          },
        ],
      },
      {
        values: [24, 16, 20],
        answer: ["6", "8", "10", "12", "14"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=x$라 하면 점 $\\mathrm{D}$가 변 $\\mathrm{AB}$의 내부에 있으므로 $1\\le x\\le 23$이다. $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{ADE}$와 삼각형 $\\mathrm{ABC}$는 닮음비가 $x:24$인 닮음이다. 따라서 $\\overline{\\mathrm{DE}}=16\\times\\frac{x}{24}=\\frac{2x}{3}$이다.",
          "사각형 $\\mathrm{DBFE}$는 평행사변형이므로 $\\overline{\\mathrm{EF}}=\\overline{\\mathrm{DB}}=24-x$이고 $\\overline{\\mathrm{BF}}=\\overline{\\mathrm{DE}}=\\frac{2x}{3}$이다. 둘레는 $2\\left(24-x+\\frac{2x}{3}\\right)=48-\\frac{2x}{3}$이다.",
          "$\\overline{\\mathrm{EF}}\\parallel\\overline{\\mathrm{AB}}$이므로 삼각형 $\\mathrm{EFC}$와 삼각형 $\\mathrm{ABC}$는 닮음비가 $(24-x):24$인 닮음이다. 삼각형 $\\mathrm{ABC}$의 둘레가 $60$이므로 삼각형 $\\mathrm{EFC}$의 둘레는 $60\\times\\frac{24-x}{24}=60-\\frac{5x}{2}$이다.",
          "$\\overline{\\mathrm{DE}}=\\frac{2x}{3}$가 자연수이려면 $x$가 $3$의 배수여야 한다. $1\\le x\\le 23$이므로 후보는 $x=3,6,9,12,15,18,21$이다.",
          "두 둘레의 차는 $\\left(48-\\frac{2x}{3}\\right)-\\left(60-\\frac{5x}{2}\\right)=\\frac{11x}{6}-12$이다. 이 값이 $0$보다 크려면 $x>\\frac{72}{11}$이어야 하고 이는 $6$보다 크고 $7$보다 작은 수이다. $x=3$이면 두 둘레는 $46$과 $\\frac{105}{2}$, $x=6$이면 $44$와 $45$이므로 둘 다 제외된다.",
          "$x=9$이면 $42$와 $\\frac{75}{2}$이므로 조건을 만족한다. 차는 $x$가 커질수록 커지므로 $x=12,15,18,21$도 모두 만족한다. 이에 대응하는 $\\overline{\\mathrm{DE}}$는 $6$, $8$, $10$, $12$, $14$이다. 따라서 가능한 값은 이 다섯 개뿐이다.",
        ],
        methods: [
          {
            full: "닮음을 써서 $\\overline{\\mathrm{DE}}=\\frac{2x}{3}$, 사각형 둘레 $48-\\frac{2x}{3}$, 삼각형 $\\mathrm{EFC}$의 둘레 $60-\\frac{5x}{2}$를 모두 올바르게 구하면 $2$점이다.",
            partial: "세 식 중 한두 개만 올바르게 구하면 $1$점이다.",
            alternative:
              "비례식 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DE}}:\\overline{\\mathrm{BC}}$를 쓰거나 $t=\\frac{x}{24}$로 두고 $\\overline{\\mathrm{DE}}=16t$로 구해도 인정한다. 삼각형 $\\mathrm{EFC}$의 세 변을 직접 구해 더해도 같은 점수를 준다.",
            error:
              "삼각형 $\\mathrm{ABC}$의 둘레를 $24+16+20$ 대신 $24+16$ 등으로 잘못 계산한다. 또는 사각형 둘레에서 $2$배를 빠뜨린다.",
          },
          {
            full: "$x$가 $3$의 배수임을 구하고 범위 $1\\le x\\le 23$과 함께 후보 $3,6,9,12,15,18,21$을 모두 나열하면 $2$점이다.",
            partial:
              "배수 조건은 구했으나 후보를 빠뜨리거나 범위를 쓰지 않았으면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{DE}}=y$로 두고 $x=\\frac{3y}{2}$에서 $y$가 짝수여야 한다고 논증한 뒤 $x\\le 23$으로 $y=2,4,\\ldots,14$를 얻어도 인정한다.",
            error: "$x=24$를 후보에 넣거나 $x=21$을 빠뜨린다.",
          },
          {
            full: "$\\frac{11x}{6}-12>0$에서 경계값 $\\frac{72}{11}$를 구하고 $x=3,6$의 둘레를 비교해 제외하며 $x=9$ 이상이 모두 가능함을 확인하면 $2$점이다.",
            partial:
              "경계값은 구했으나 제외 후보의 구체적인 비교나 가능한 후보의 확인이 빠졌으면 $1$점이다.",
            alternative:
              "부등식 없이 일곱 후보를 모두 대입해 두 둘레를 비교해도 인정한다.",
            error:
              "$\\frac{72}{11}$를 반올림하여 $x\\ge 7$로 쓰고 이를 $3$의 배수 조건과 결합하지 못한다. 또는 $x=6$을 가능한 후보로 포함한다.",
          },
        ],
      },
    ],
  },
];

export const m207part1Round4ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
