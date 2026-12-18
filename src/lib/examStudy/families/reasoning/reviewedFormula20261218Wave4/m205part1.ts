import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20503-formula-d2e0b6673d92",
    grade: "중2",
    section: "삼각형의 외심",
    difficulty: "심화중",
    title: "직각삼각형의 외심과 두 변까지의 거리로 직각변 결정",
    insight:
      "외심이 빗변의 중점이라는 사실로 빗변의 길이를 외접원의 반지름에서 복원하고, 외심에서 각 직각변까지의 거리가 그 변의 대변 길이의 절반이라는 판단을 따로 연결해야 한다. 두 거리가 모두 자연수라는 조건과 거리의 합이 일정 값 이상이라는 조건을 함께 만족하는 후보를 빠뜨리지 않고 모두 찾아야 한다.",
    prerequisites: ["m2-05-02-c1", "m2-05-02-c2"],
    template:
      "$\\angle \\mathrm{C}=90^\\circ$인 직각삼각형 $\\mathrm{ABC}$의 외접원의 반지름의 길이가 $[[r]]$이고 외심을 $\\mathrm{O}$라 하자. 두 변 $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BC}}$의 길이는 모두 자연수이고 $\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BC}}$이다. 또 $\\mathrm{O}$에서 두 직선 $\\mathrm{AC}$, $\\mathrm{BC}$까지의 거리가 모두 자연수이고 그 합이 $[[k]]$ 이상일 때, 가능한 $\\overline{\\mathrm{AC}}$의 길이를 모두 구하시오. (단, 답의 근거를 외심의 성질을 이용하여 쓰시오.)",
    parameters: ["r", "k"],
    domains: [
      { name: "a", low: ["int", "1"], high: ["int", "100"] },
      { name: "b", low: ["int", "1"], high: ["int", "100"] },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "a"],
          ["var", "b"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["var", "a"], ["var", "a"]],
            ["arithmetic", "*", ["var", "b"], ["var", "b"]],
          ],
          [
            "arithmetic",
            "*",
            ["arithmetic", "*", ["int", "4"], ["var", "r"]],
            ["var", "r"],
          ],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "a"], ["int", "2"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "b"], ["int", "2"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        [">="],
        [
          [
            "arithmetic",
            "/",
            ["arithmetic", "+", ["var", "a"], ["var", "b"]],
            ["int", "2"],
          ],
          ["var", "k"],
        ],
      ],
    ],
    score: ["var", "a"],
    reduction: "values",
    editions: [
      {
        values: [25, 30],
        answer: ["14", "30"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "직각삼각형의 외심 $\\mathrm{O}$는 빗변 $\\overline{\\mathrm{AB}}$의 중점이다. 따라서 $\\overline{\\mathrm{OA}}=\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=25$이고 $\\overline{\\mathrm{AB}}$의 길이는 $50$이다.",
          "$\\mathrm{O}$는 $\\overline{\\mathrm{AB}}$의 중점이고 $\\overline{\\mathrm{OC}}$를 이용한 이등변삼각형의 성질과 중점연결정리에 의해 $\\mathrm{O}$에서 직선 $\\mathrm{AC}$까지의 거리는 $\\overline{\\mathrm{BC}}$의 절반이고, 직선 $\\mathrm{BC}$까지의 거리는 $\\overline{\\mathrm{AC}}$의 절반이다. 두 거리가 자연수이므로 $\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BC}}$는 모두 짝수이다.",
          "피타고라스 정리에 의해 $\\overline{\\mathrm{AC}}^2+\\overline{\\mathrm{BC}}^2=2500$이다. 두 변을 각각 $2a$, $2b$로 놓으면 $a^2+b^2=625$이고 $a<b$이므로 $a$는 $1$ 이상 $17$ 이하이다. 이 범위에서 $625-a^2$이 완전제곱수인 경우는 $a=7$, $a=15$뿐이다. 따라서 $(\\overline{\\mathrm{AC}},\\overline{\\mathrm{BC}})$의 후보는 $(14,48)$, $(30,40)$이다.",
          "두 거리의 합은 $\\dfrac{\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BC}}}{2}$이다. 첫째 후보에서는 $31$, 둘째 후보에서는 $35$이고 둘 다 $30$ 이상이므로 두 후보 모두 조건을 만족한다.",
          "검산하면 $14^2+48^2$과 $30^2+40^2$ 모두 $2500$이다. 따라서 가능한 $\\overline{\\mathrm{AC}}$의 길이는 $14$, $30$이다.",
        ],
        methods: [
          {
            full: "외심이 빗변의 중점임을 이용해 $\\overline{\\mathrm{AB}}=50$을 얻고, 외심에서 두 직각변까지의 거리가 각각 다른 직각변의 절반임을 근거와 함께 쓰면 $2$점이다.",
            partial:
              "$\\overline{\\mathrm{AB}}=50$만 쓰거나 거리가 변의 절반이라고 근거 없이 쓰면 $1$점이다.",
            alternative:
              "외심에서 각 변에 내린 수선의 발이 그 변의 중점임을 이용해 같은 결론을 얻으면 인정한다.",
            error: "외접원의 반지름 $25$를 빗변의 길이로 착각하는 오류가 있다.",
          },
          {
            full: "$\\overline{\\mathrm{AC}}^2+\\overline{\\mathrm{BC}}^2=2500$에서 두 변이 짝수이고 $\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BC}}$인 후보 $(14,48)$, $(30,40)$을 빠짐없이 구하고 다른 후보가 없는 이유를 쓰면 $2$점이다.",
            partial:
              "두 후보 중 하나만 구했거나 후보는 모두 구했으나 완전성의 근거가 없으면 $1$점이다.",
            alternative:
              "피타고라스 수 $(7,24,25)$, $(15,20,25)$를 두 배 하여 구하되 다른 경우가 없음을 확인하면 인정한다.",
            error:
              "$(10,24)$, $(30,40)$처럼 빗변이 $50$이 아닌 후보를 섞거나 $AC<BC$ 조건을 무시한다.",
          },
          {
            full: "두 후보의 거리의 합 $31$, $35$를 구해 $30$ 이상 조건을 확인하면 $2$점이다.",
            partial: "거리의 합을 한 후보에서만 확인하면 $1$점이다.",
            alternative: "각 거리를 따로 계산하여 더하는 풀이도 인정한다.",
            error:
              "거리의 합을 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BC}}$로 계산한다.",
          },
        ],
      },
      {
        values: [25, 33],
        answer: ["30"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "직각삼각형의 외심 $\\mathrm{O}$는 빗변 $\\overline{\\mathrm{AB}}$의 중점이므로 $\\overline{\\mathrm{AB}}=50$이다.",
          "$\\mathrm{O}$에서 두 직각변까지의 거리는 각각 다른 직각변의 절반이다. 따라서 거리가 자연수이려면 두 직각변이 모두 짝수여야 하고, 두 거리의 합은 $\\dfrac{\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BC}}}{2}$이다.",
          "피타고라스 정리와 $\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BC}}$를 이용하면 후보는 $(14,48)$, $(30,40)$뿐이다. 반으로 줄인 두 변의 제곱의 합이 $625$인 경우를 모두 조사하면 다른 후보는 없다.",
          "후보 $(14,48)$의 거리의 합은 $31$이고 $33$보다 작아 조건에 맞지 않는다. 후보 $(30,40)$의 거리의 합은 $35$이고 $33$ 이상이다.",
          "검산하면 $30^2+40^2$은 $2500$이고 두 거리는 $20$, $15$이다. 따라서 가능한 $\\overline{\\mathrm{AC}}$의 길이는 $30$이다.",
        ],
        methods: [
          {
            full: "외심이 빗변의 중점임을 이용해 $\\overline{\\mathrm{AB}}=50$을 얻고, 거리가 각각 다른 직각변의 절반임을 쓰면 $2$점이다.",
            partial:
              "$\\overline{\\mathrm{AB}}=50$만 쓰거나 거리의 관계를 근거 없이 쓰면 $1$점이다.",
            alternative: "수선의 발이 변의 중점임을 이용한 풀이도 인정한다.",
            error:
              "반지름 $25$를 빗변으로 쓰거나 거리를 변의 길이와 같다고 착각한다.",
          },
          {
            full: "후보 $(14,48)$, $(30,40)$을 빠짐없이 구하고 다른 후보가 없음을 쓰면 $2$점이다.",
            partial: "후보 하나만 구했거나 완전성의 근거가 없으면 $1$점이다.",
            alternative: "피타고라스 수를 두 배 하는 풀이도 인정한다.",
            error:
              "홀수인 변을 포함한 후보를 남기거나 $AC<BC$ 조건을 무시한다.",
          },
          {
            full: "거리의 합 $31$, $35$를 구하고 $33$ 이상인 후보만 택하면 $2$점이다.",
            partial:
              "합은 구했으나 조건 비교가 틀렸거나 한 후보만 확인하면 $1$점이다.",
            alternative: "각 거리를 따로 구해 더하는 풀이도 인정한다.",
            error: "부등호 방향을 거꾸로 적용하여 $14$를 답으로 쓴다.",
          },
        ],
      },
      {
        values: [13, 17],
        answer: ["10"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "직각삼각형의 외심 $\\mathrm{O}$는 빗변 $\\overline{\\mathrm{AB}}$의 중점이므로 $\\overline{\\mathrm{AB}}=26$이다.",
          "$\\mathrm{O}$에서 직선 $\\mathrm{AC}$, $\\mathrm{BC}$까지의 거리는 각각 $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{AC}}$의 절반이다. 따라서 두 직각변은 모두 짝수이고, 절반의 길이를 $a$, $b$로 놓으면 $a^2+b^2=169$이다.",
          "$a<b$이므로 $a$는 $1$ 이상 $9$ 이하이다. 이 범위에서 $169-a^2$이 완전제곱수인 경우는 $a=5$뿐이므로 $b=12$이다. 따라서 $\\overline{\\mathrm{AC}}=10$, $\\overline{\\mathrm{BC}}=24$이다.",
          "두 거리는 $12$와 $5$로 자연수이고 합은 $17$이므로 $17$ 이상 조건을 만족한다.",
          "검산하면 $10^2+24^2$은 $676$이고 $26^2$도 $676$이다. 따라서 가능한 $\\overline{\\mathrm{AC}}$의 길이는 $10$이다.",
        ],
        methods: [
          {
            full: "외심이 빗변의 중점임을 이용해 $\\overline{\\mathrm{AB}}=26$을 얻고, 거리가 각각 다른 직각변의 절반임을 쓰면 $2$점이다.",
            partial:
              "$\\overline{\\mathrm{AB}}=26$만 쓰거나 거리의 관계를 근거 없이 쓰면 $1$점이다.",
            alternative: "각 변의 중점과 외심을 이용한 풀이도 인정한다.",
            error: "반지름 $13$을 빗변의 길이로 착각한다.",
          },
          {
            full: "후보가 $(10,24)$뿐임을 완전성의 근거와 함께 쓰면 $2$점이다.",
            partial:
              "$(10,24)$를 구했으나 다른 후보가 없는 이유가 없으면 $1$점이다.",
            alternative:
              "피타고라스 수 $(5,12,13)$을 두 배 하는 풀이도 인정한다.",
            error: "$(5,12)$를 그대로 직각변으로 사용한다.",
          },
          {
            full: "두 거리 $12$, $5$와 합 $17$을 구하고 조건을 확인하면 $2$점이다.",
            partial: "거리를 구했으나 합의 확인이 없으면 $1$점이다.",
            alternative:
              "합을 $\\dfrac{\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BC}}}{2}$로 계산하는 풀이도 인정한다.",
            error: "거리를 $10$과 $24$로 쓴다.",
          },
        ],
      },
      {
        values: [17, 23],
        answer: ["16"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "직각삼각형의 외심 $\\mathrm{O}$는 빗변 $\\overline{\\mathrm{AB}}$의 중점이므로 $\\overline{\\mathrm{AB}}=34$이다.",
          "$\\mathrm{O}$에서 두 직각변까지의 거리는 각각 다른 직각변의 절반이다. 따라서 두 직각변은 모두 짝수이고, 절반의 길이를 $a$, $b$로 놓으면 $a^2+b^2=289$이다.",
          "$a<b$이므로 $a$는 $1$ 이상 $12$ 이하이다. 이 범위에서 $289-a^2$이 완전제곱수인 경우는 $a=8$뿐이므로 $b=15$이다. 따라서 $\\overline{\\mathrm{AC}}=16$, $\\overline{\\mathrm{BC}}=30$이다.",
          "두 거리는 $15$와 $8$로 자연수이고 합은 $23$이므로 $23$ 이상 조건을 만족한다.",
          "검산하면 $16^2+30^2$은 $1156$이고 $34^2$도 $1156$이다. 따라서 가능한 $\\overline{\\mathrm{AC}}$의 길이는 $16$이다.",
        ],
        methods: [
          {
            full: "외심이 빗변의 중점임을 이용해 $\\overline{\\mathrm{AB}}=34$를 얻고, 거리가 각각 다른 직각변의 절반임을 쓰면 $2$점이다.",
            partial:
              "$\\overline{\\mathrm{AB}}=34$만 쓰거나 거리의 관계를 근거 없이 쓰면 $1$점이다.",
            alternative: "수선의 발이 변의 중점임을 이용한 풀이도 인정한다.",
            error: "반지름 $17$을 빗변의 길이로 착각한다.",
          },
          {
            full: "후보가 $(16,30)$뿐임을 완전성의 근거와 함께 쓰면 $2$점이다.",
            partial:
              "$(16,30)$을 구했으나 다른 후보가 없는 이유가 없으면 $1$점이다.",
            alternative:
              "피타고라스 수 $(8,15,17)$을 두 배 하는 풀이도 인정한다.",
            error: "$(8,15)$를 그대로 직각변으로 사용한다.",
          },
          {
            full: "두 거리 $15$, $8$과 합 $23$을 구하고 조건을 확인하면 $2$점이다.",
            partial: "거리를 구했으나 합의 확인이 없으면 $1$점이다.",
            alternative:
              "합을 $\\dfrac{\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BC}}}{2}$로 계산하는 풀이도 인정한다.",
            error: "거리를 $16$과 $30$으로 쓴다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20506-formula-badd3d3a1e35",
    grade: "중2",
    section: "평행사변형이 되는 조건",
    difficulty: "심화중",
    title: "대각선 위의 두 점이 만드는 평행사변형의 위치 조건과 넓이 조건",
    insight:
      "BEDF가 평행사변형이 될 조건(대각선이 서로 다른 것을 이등분)을 위치 관계 x+y=p로 바꾸는 판단과, 높이가 같은 삼각형의 넓이 비로 넓이를 x에 대한 식으로 바꾸어 정수 조건과 상한 조건을 함께 만족하는 후보를 걸러 내는 판단이 서로 독립적이다. 두 조건을 결합해 가능한 x를 빠짐없이 찾아야 하고, 후보의 완전성도 설명해야 한다.",
    prerequisites: ["m2-05-05-c4", "m2-05-05-c7", "m1-02-01-c4"],
    template:
      "평행사변형 $\\mathrm{ABCD}$의 대각선 $\\overline{\\mathrm{AC}}$의 길이는 $[[p]]\\,\\mathrm{cm}$이고 넓이는 $[[s]]\\,\\mathrm{cm}^2$이다. 선분 $\\overline{\\mathrm{AC}}$ 위의 서로 다른 두 점 $\\mathrm{E}$, $\\mathrm{F}$를 $\\mathrm{A}$에서 $\\mathrm{E}$, $\\mathrm{F}$까지의 거리가 각각 $x\\,\\mathrm{cm}$, $y\\,\\mathrm{cm}$이고 $x<y$인 정수가 되도록 잡는다. 여기서 $\\mathrm{E}$, $\\mathrm{F}$는 $\\mathrm{A}$, $\\mathrm{C}$와 다른 점이다. $\\square\\mathrm{BEDF}$가 평행사변형이 되고, 그 넓이가 자연수이면서 $[[t]]\\,\\mathrm{cm}^2$ 이하가 되도록 하는 $x$의 값을 모두 구하시오. 답의 근거도 서술하시오.",
    parameters: ["p", "s", "t"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "p"], ["int", "1"]],
      },
      {
        name: "y",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "p"], ["int", "1"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["var", "y"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "+", ["var", "x"], ["var", "y"]],
          ["var", "p"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            [
              "arithmetic",
              "*",
              ["var", "s"],
              ["arithmetic", "-", ["var", "y"], ["var", "x"]],
            ],
            ["var", "p"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          [
            "arithmetic",
            "*",
            ["var", "s"],
            ["arithmetic", "-", ["var", "y"], ["var", "x"]],
          ],
          ["arithmetic", "*", ["var", "t"], ["var", "p"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [15, 20, 12],
        answer: ["3", "6"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형 $\\mathrm{ABCD}$의 두 대각선의 교점을 $\\mathrm{O}$라 하면 $\\mathrm{O}$는 $\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BD}}$의 중점이다. $\\square\\mathrm{BEDF}$의 대각선 $\\overline{\\mathrm{BD}}$의 중점이 $\\mathrm{O}$이므로, 두 대각선이 서로 다른 것을 이등분할 때 평행사변형이 된다는 조건에 따라 $\\overline{\\mathrm{EF}}$의 중점도 $\\mathrm{O}$일 때에만 평행사변형이 된다.",
          "$\\mathrm{O}$는 $\\overline{\\mathrm{AC}}$의 중점이므로 $\\mathrm{A}$에서 $\\mathrm{O}$까지의 거리는 $\\frac{15}{2}\\,\\mathrm{cm}$이다. $\\overline{\\mathrm{EF}}$의 중점까지의 거리는 $\\frac{x+y}{2}$이므로 $x+y=15$이다. $x<y$인 정수이므로 $x$는 $1$ 이상 $7$ 이하이고, 이때 $y$는 $8$ 이상 $14$ 이하라서 $\\mathrm{E}$, $\\mathrm{F}$는 $\\mathrm{A}$, $\\mathrm{C}$와 다른 점이다.",
          "점 $\\mathrm{B}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{AC}}$까지의 거리는 같고 이를 $h$라 하면 $\\square\\mathrm{ABCD}$의 넓이는 $\\overline{\\mathrm{AC}}$와 $h$의 곱이므로 $20\\,\\mathrm{cm}^2$이다. $\\square\\mathrm{BEDF}$의 넓이는 $\\overline{\\mathrm{EF}}$와 $h$의 곱이므로 두 넓이의 비는 $\\overline{\\mathrm{EF}}$와 $\\overline{\\mathrm{AC}}$의 길이의 비와 같다.",
          "$\\overline{\\mathrm{EF}}=15-2x$이므로 $\\square\\mathrm{BEDF}$의 넓이는 $\\frac{15-2x}{15}\\times 20=\\frac{4(15-2x)}{3}$이다. 이 값이 자연수이려면 $15-2x$가 $3$의 배수여야 하므로 $x$가 $3$의 배수여야 한다. $1$ 이상 $7$ 이하에서 후보는 $3$과 $6$뿐이다.",
          "$x=3$이면 넓이는 $12\\,\\mathrm{cm}^2$, $x=6$이면 $4\\,\\mathrm{cm}^2$이고 둘 다 $12$ 이하이다. 따라서 구하는 $x$의 값은 $3$, $6$이다.",
        ],
        methods: [
          {
            full: "$2$점: $x+y=15$를 중점 조건으로 이끌고 $x$의 범위 $1$ 이상 $7$ 이하를 정확히 구한다.",
            partial:
              "$1$점: $x+y=15$는 쓰지만 범위가 틀리거나 근거 없이 단정한다.",
            alternative:
              "$\\overline{\\mathrm{AE}}=\\overline{\\mathrm{FC}}$를 이용하여 $\\triangle\\mathrm{ABE}\\equiv\\triangle\\mathrm{CDF}$ 등으로 $\\overline{\\mathrm{BE}}$와 $\\overline{\\mathrm{DF}}$가 평행하고 길이가 같음을 보여도 만점이다.",
            error: "$x=y$인 경우를 허용하거나 $x$의 범위에서 $7$을 빠뜨린다.",
          },
          {
            full: "$2$점: 넓이를 $\\frac{4(15-2x)}{3}$로 나타낸다.",
            partial:
              "$1$점: 넓이의 비가 $\\overline{\\mathrm{EF}}$와 $\\overline{\\mathrm{AC}}$의 비임은 쓰지만 식 계산이 틀린다.",
            alternative:
              "$\\triangle\\mathrm{ABC}$의 넓이가 $10\\,\\mathrm{cm}^2$임을 이용하여 $\\triangle\\mathrm{BEF}$의 넓이를 구하고 $2$배 해도 인정한다.",
            error:
              "넓이를 $\\frac{15-2x}{15}\\times 10$으로 계산하여 $\\square\\mathrm{BEDF}$의 넓이를 절반으로 구한다.",
          },
          {
            full: "$2$점: 자연수 조건에서 $x$가 $3$의 배수임을 찾고 $x=3,6$의 넓이 $12$, $4$를 검산한다.",
            partial: "$1$점: 후보는 찾았으나 한 값만 구하거나 검산이 없다.",
            alternative:
              "$x=1$부터 $7$까지 넓이를 모두 계산하여 가려내도 인정한다.",
            error: "$12$ 이하 조건에서 $12$를 제외한다.",
          },
        ],
      },
      {
        values: [15, 20, 10],
        answer: ["6"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "평행사변형 $\\mathrm{ABCD}$의 두 대각선의 교점 $\\mathrm{O}$는 $\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BD}}$의 중점이다. $\\square\\mathrm{BEDF}$가 평행사변형이 되려면 대각선 $\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{EF}}$가 서로 다른 것을 이등분해야 하므로 $\\overline{\\mathrm{EF}}$의 중점이 $\\mathrm{O}$여야 한다.",
          "$\\mathrm{O}$가 $\\overline{\\mathrm{AC}}$의 중점이므로 $x+y=15$이다. $x<y$인 정수이므로 $x$는 $1$ 이상 $7$ 이하이다.",
          "$\\square\\mathrm{BEDF}$의 넓이는 $\\overline{\\mathrm{EF}}$와 점 $\\mathrm{B}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{AC}}$까지의 거리의 곱이므로 $\\frac{15-2x}{15}\\times 20=\\frac{4(15-2x)}{3}$이다.",
          "넓이가 자연수이려면 $x$가 $3$의 배수여야 하므로 $x=3$ 또는 $x=6$이다. $x=3$이면 넓이는 $12\\,\\mathrm{cm}^2$, $x=6$이면 $4\\,\\mathrm{cm}^2$이다.",
          "넓이가 $10\\,\\mathrm{cm}^2$ 이하인 경우는 $x=6$뿐이고 $x=3$은 $12$가 $10$보다 커서 제외된다. 따라서 구하는 $x$의 값은 $6$이다.",
        ],
        methods: [
          {
            full: "$2$점: $x+y=15$와 $x$의 범위 $1$ 이상 $7$ 이하를 근거와 함께 구한다.",
            partial: "$1$점: 결과만 쓰고 중점 조건의 근거가 없다.",
            alternative:
              "합동인 삼각형을 이용한 평행 조건으로 같은 결론에 이르러도 만점이다.",
            error:
              "$x+y=15$ 대신 $y=15-x$만 쓰고 $x<y$ 조건을 반영하지 않는다.",
          },
          {
            full: "$2$점: 넓이를 $\\frac{4(15-2x)}{3}$로 바르게 나타낸다.",
            partial: "$1$점: 넓이의 비를 쓰지만 계산 실수가 있다.",
            alternative: "$x$의 각 후보에 대해 넓이를 직접 구해도 인정한다.",
            error:
              "$\\square\\mathrm{BEDF}$의 넓이를 $\\square\\mathrm{ABCD}$의 넓이와 같다고 본다.",
          },
          {
            full: "$2$점: 자연수 조건으로 $x=3,6$을 찾고 $10$ 이하 조건으로 $x=3$을 제외한다.",
            partial:
              "$1$점: 두 후보를 찾지만 $10$ 이하 조건을 적용하지 않는다.",
            alternative: "가능한 $x$를 모두 계산하여 표로 정리해도 인정한다.",
            error: "넓이 $12$를 $10$ 이하로 판단한다.",
          },
        ],
      },
      {
        values: [16, 12, 6],
        answer: ["4", "6"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형 $\\mathrm{ABCD}$의 대각선의 교점 $\\mathrm{O}$는 $\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BD}}$의 중점이다. $\\square\\mathrm{BEDF}$가 평행사변형이 되려면 $\\overline{\\mathrm{EF}}$의 중점이 $\\mathrm{O}$와 일치해야 한다.",
          "$\\mathrm{O}$는 $\\mathrm{A}$에서 $8\\,\\mathrm{cm}$ 떨어져 있으므로 $\\frac{x+y}{2}=8$이고 $x+y=16$이다. $x<y$인 정수이므로 $x$는 $1$ 이상 $7$ 이하이다. 이때 $y$는 $9$ 이상 $15$ 이하이므로 $\\mathrm{E}$, $\\mathrm{F}$는 $\\mathrm{A}$, $\\mathrm{C}$와 다른 점이다.",
          "$\\square\\mathrm{BEDF}$의 넓이는 $\\overline{\\mathrm{EF}}$에 비례하므로 $\\frac{16-2x}{16}\\times 12=\\frac{3(8-x)}{2}$이다.",
          "넓이가 자연수이려면 $8-x$가 짝수여야 하므로 $x$는 짝수이다. $x=2$이면 $9$, $x=4$이면 $6$, $x=6$이면 $3$이다.",
          "넓이가 $6\\,\\mathrm{cm}^2$ 이하인 경우는 $x=4$, $x=6$이다. $x=2$는 넓이 $9$가 $6$보다 커서 제외된다. 따라서 구하는 $x$의 값은 $4$, $6$이다.",
        ],
        methods: [
          {
            full: "$2$점: $x+y=16$과 $x$의 범위 $1$ 이상 $7$ 이하를 근거와 함께 구한다.",
            partial: "$1$점: $x+y=16$만 쓰고 범위가 틀린다.",
            alternative:
              "$\\overline{\\mathrm{AE}}=\\overline{\\mathrm{CF}}$를 이용한 합동 증명도 인정한다.",
            error: "$\\mathrm{O}$까지의 거리를 $16$으로 잘못 쓴다.",
          },
          {
            full: "$2$점: 넓이를 $\\frac{3(8-x)}{2}$로 구한다.",
            partial: "$1$점: 비례 관계는 쓰지만 계산이 틀린다.",
            alternative:
              "$\\triangle\\mathrm{ABC}$의 넓이 $6\\,\\mathrm{cm}^2$를 이용하여 구해도 인정한다.",
            error: "$\\overline{\\mathrm{EF}}$를 $16-x$로 계산한다.",
          },
          {
            full: "$2$점: $x$가 짝수임을 찾고 $x=2,4,6$의 넓이 $9$, $6$, $3$을 검산한다.",
            partial:
              "$1$점: 짝수 조건은 찾았으나 일부 값의 넓이 검산이 틀린다.",
            alternative: "$x=1$부터 $7$까지 직접 계산해도 인정한다.",
            error: "$6$ 이하 조건에서 $6$을 제외하여 $x=4$를 빠뜨린다.",
          },
        ],
      },
      {
        values: [21, 14, 7],
        answer: ["6", "9"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형 $\\mathrm{ABCD}$의 대각선의 교점 $\\mathrm{O}$는 $\\overline{\\mathrm{AC}}$의 중점이며 $\\overline{\\mathrm{BD}}$의 중점이기도 하다. $\\square\\mathrm{BEDF}$가 평행사변형이 되려면 $\\overline{\\mathrm{EF}}$의 중점도 $\\mathrm{O}$여야 한다.",
          "$\\mathrm{A}$에서 $\\mathrm{O}$까지의 거리는 $\\frac{21}{2}\\,\\mathrm{cm}$이므로 $x+y=21$이다. $x<y$인 정수이므로 $x$는 $1$ 이상 $10$ 이하이다. 이때 $y$는 $11$ 이상 $20$ 이하이다.",
          "$\\square\\mathrm{BEDF}$의 넓이는 $\\overline{\\mathrm{EF}}$의 길이에 비례하므로 $\\frac{21-2x}{21}\\times 14=\\frac{2(21-2x)}{3}$이다.",
          "이 값이 자연수이려면 $21-2x$가 $3$의 배수여야 하므로 $x$는 $3$의 배수이다. $x=3$이면 $10$, $x=6$이면 $6$, $x=9$이면 $2$이다.",
          "넓이가 $7\\,\\mathrm{cm}^2$ 이하인 경우는 $x=6$, $x=9$이다. $x=3$은 넓이 $10$이 $7$보다 커서 제외된다. 따라서 구하는 $x$의 값은 $6$, $9$이다.",
        ],
        methods: [
          {
            full: "$2$점: $x+y=21$과 $x$의 범위 $1$ 이상 $10$ 이하를 근거와 함께 구한다.",
            partial: "$1$점: $x+y=21$만 쓰고 범위가 틀리거나 근거가 없다.",
            alternative:
              "합동인 삼각형으로 평행 조건을 보이는 풀이도 인정한다.",
            error: "$x$의 최댓값을 $9$나 $11$로 잘못 쓴다.",
          },
          {
            full: "$2$점: 넓이를 $\\frac{2(21-2x)}{3}$로 구한다.",
            partial: "$1$점: 비례식은 세우나 계산이 틀린다.",
            alternative:
              "$\\triangle\\mathrm{ABC}$의 넓이 $7\\,\\mathrm{cm}^2$를 이용하여 구해도 인정한다.",
            error: "$\\overline{\\mathrm{EF}}$를 $21-x$로 계산한다.",
          },
          {
            full: "$2$점: $x$가 $3$의 배수임을 찾고 $x=3,6,9$의 넓이 $10$, $6$, $2$를 검산한다.",
            partial: "$1$점: 후보를 모두 찾았으나 상한 조건 적용이 틀린다.",
            alternative: "가능한 $x$를 모두 계산하여 가려내도 인정한다.",
            error: "$7$ 이하 조건에서 $x=9$를 빠뜨린다.",
          },
        ],
      },
    ],
  },
];

export const m205part1Wave4ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
