import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20504-formula-7571fbcd2a51",
    grade: "중2",
    section: "삼각형의 내심",
    difficulty: "심화중",
    title: "접선 길이 조건으로 가능한 변의 길이 모두 구하기",
    insight:
      "내접원의 접선 길이 공식으로 한 꼭짓점에서의 접선 길이를 변의 길이로 나타내고, 삼각형의 존재 조건과 한 꼭짓점의 접선 길이에 대한 하한 조건이라는 독립적인 두 판단을 연결해 가능한 값을 빠짐없이 가려내야 한다.",
    prerequisites: ["m1-02-02-c5"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{BC}}=[[a]]$이고 세 변의 길이의 합은 $[[p]]$이다. $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{AC}}$의 길이는 정수이고 $\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$이다. 내접원이 변 $\\overline{\\mathrm{BC}}$와 접하는 점을 $\\mathrm{D}$라 할 때, $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{CD}}$, 그리고 꼭짓점 $\\mathrm{A}$에서 내접원에 그은 접선의 길이가 모두 정수이고 $\\overline{\\mathrm{BD}}\\ge [[m]]$이다. 가능한 $\\overline{\\mathrm{AB}}$의 길이를 모두 구하시오. 답의 근거도 서술하시오.",
    parameters: ["a", "p", "m"],
    domains: [{ name: "c", low: ["int", "1"], high: ["var", "p"] }],
    conditions: [
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "p"], ["int", "2"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "c"],
          [
            "arithmetic",
            "-",
            ["arithmetic", "-", ["var", "p"], ["var", "a"]],
            ["var", "c"],
          ],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          [
            "call",
            "abs",
            [
              [
                "arithmetic",
                "-",
                ["arithmetic", "-", ["var", "p"], ["var", "a"]],
                ["arithmetic", "*", ["int", "2"], ["var", "c"]],
              ],
            ],
          ],
          ["var", "a"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["arithmetic", "-", ["var", "p"], ["var", "a"]],
          ["var", "a"],
        ],
      ],
      [
        "compare",
        [">="],
        [
          [
            "arithmetic",
            "-",
            [
              "arithmetic",
              "+",
              ["arithmetic", "*", ["int", "2"], ["var", "c"]],
              ["arithmetic", "*", ["int", "2"], ["var", "a"]],
            ],
            ["var", "p"],
          ],
          ["arithmetic", "*", ["int", "2"], ["var", "m"]],
        ],
      ],
    ],
    score: ["var", "c"],
    reduction: "values",
    editions: [
      {
        values: [10, 36, 2],
        answer: ["10", "11", "12"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$의 내접원이 세 변과 접할 때 한 꼭짓점에서 내접원에 그은 두 접선의 길이는 같다. 꼭짓점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에서의 접선 길이를 각각 $x$, $y$, $z$라 하면 세 변의 길이의 합은 $2(x+y+z)$이다. 합이 $36$이므로 $x+y+z=18$이다.",
          "$\\overline{\\mathrm{BC}}=y+z=10$이므로 $x=18-10=8$이다. 따라서 $\\overline{\\mathrm{AB}}=8+y$, $\\overline{\\mathrm{AC}}=8+z$이고 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=26$이다.",
          "$\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$이고 합이 $26$이므로 $\\overline{\\mathrm{AB}}$는 $13$보다 작은 정수이다. 즉 $\\overline{\\mathrm{AB}}\\le 12$이다. 또 $\\overline{\\mathrm{BD}}=y=\\overline{\\mathrm{AB}}-8\\ge 2$이므로 $\\overline{\\mathrm{AB}}\\ge 10$이다.",
          "후보는 $10$, $11$, $12$이며 양끝값을 모두 포함한다. 이때 $y=2,3,4$, $z=8,7,6$으로 모두 양의 정수이다. $\\overline{\\mathrm{AC}}=16,15,14$는 $\\overline{\\mathrm{AB}}$보다 크고, $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{BC}}$가 $\\overline{\\mathrm{AC}}$보다 크므로 삼각형이 성립한다.",
          "검산하면 $10+16+10=36$, $11+15+10=36$, $12+14+10=36$이다. 따라서 가능한 $\\overline{\\mathrm{AB}}$의 길이는 $10$, $11$, $12$이다.",
        ],
        methods: [
          {
            full: "접선 길이의 성질로 반둘레 $18$과 점 A에서의 접선 길이 $8$을 구하고, $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AB}}-8$, $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=26$으로 식을 세운다. ($2$점)",
            partial:
              "반둘레나 접선 길이 중 하나만 옳게 구했거나, 식을 세웠지만 $\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{AB}}$의 관계가 불완전하다. ($1$점)",
            alternative:
              "$x$, $y$, $z$ 대신 $\\overline{\\mathrm{BD}}=d$로 놓고 $\\overline{\\mathrm{AB}}=d+8$, $\\overline{\\mathrm{CD}}=10-d$로 정리해도 같은 점수를 준다.",
            error:
              "세 변의 합 $36$을 반둘레로 착각하여 $x=26$ 등으로 계산한다.",
          },
          {
            full: "$\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$에서 $\\overline{\\mathrm{AB}}\\le 12$, $\\overline{\\mathrm{BD}}\\ge 2$에서 $\\overline{\\mathrm{AB}}\\ge 10$을 모두 구한다. ($2$점)",
            partial:
              "상한과 하한 중 하나만 구했거나 $\\overline{\\mathrm{AB}}<13$을 $\\overline{\\mathrm{AB}}\\le 13$으로 처리했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AB}}=10,11,12,13,\\dots$를 차례로 조건에 대입하여 범위를 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=13$이면 $\\overline{\\mathrm{AC}}=13$이 되어 $\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$에 어긋남을 놓친다.",
          },
          {
            full: "후보 $10$, $11$, $12$가 $\\overline{\\mathrm{CD}}$와 $\\overline{\\mathrm{AC}}$의 조건, 삼각형 성립 조건을 만족하는지 확인하고 양끝값을 포함해 완전성을 서술한다. ($2$점)",
            partial:
              "후보는 맞게 적었으나 $\\overline{\\mathrm{CD}}$ 또는 삼각형 조건 확인이 빠졌다. ($1$점)",
            alternative:
              "세 변의 길이를 직접 구해 합 $36$과 삼각형 부등식을 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}\\ge 2$의 등호를 빼서 $\\overline{\\mathrm{AB}}=10$을 제외한다.",
          },
        ],
      },
      {
        values: [12, 40, 3],
        answer: ["11", "12", "13"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "내접원 밖의 한 점에서 그은 두 접선의 길이는 같다. 꼭짓점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에서의 접선 길이를 각각 $x$, $y$, $z$라 하면 세 변의 길이의 합이 $40$이므로 $x+y+z=20$이다.",
          "$\\overline{\\mathrm{BC}}=y+z=12$이므로 $x=8$이다. 따라서 $\\overline{\\mathrm{AB}}=8+y$, $\\overline{\\mathrm{AC}}=8+z$이고 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=28$이다.",
          "$\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$이므로 $\\overline{\\mathrm{AB}}$는 $14$보다 작은 정수이다. 즉 $\\overline{\\mathrm{AB}}\\le 13$이다. $\\overline{\\mathrm{BD}}=y=\\overline{\\mathrm{AB}}-8\\ge 3$에서 $\\overline{\\mathrm{AB}}\\ge 11$이다.",
          "후보는 $11$, $12$, $13$이며 양끝값을 포함한다. 이때 $y=3,4,5$, $z=9,8,7$로 모두 양의 정수이다. $\\overline{\\mathrm{AC}}=17,16,15$는 $\\overline{\\mathrm{AB}}$보다 크고 삼각형 성립 조건도 만족한다.",
          "검산하면 $11+17+12=40$, $12+16+12=40$, $13+15+12=40$이다. 따라서 가능한 $\\overline{\\mathrm{AB}}$의 길이는 $11$, $12$, $13$이다.",
        ],
        methods: [
          {
            full: "반둘레 $20$과 점 A에서의 접선 길이 $8$을 구하고 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AB}}-8$, $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=28$로 식을 세운다. ($2$점)",
            partial:
              "반둘레나 접선 길이 중 하나만 옳게 구했거나 식이 불완전하다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{BD}}=d$로 놓고 $\\overline{\\mathrm{AB}}=d+8$, $\\overline{\\mathrm{CD}}=12-d$로 나타내도 인정한다.",
            error: "세 변의 합 $40$을 반둘레로 착각한다.",
          },
          {
            full: "$\\overline{\\mathrm{AB}}\\le 13$과 $\\overline{\\mathrm{AB}}\\ge 11$을 모두 구한다. ($2$점)",
            partial:
              "상한과 하한 중 하나만 구했거나 $\\overline{\\mathrm{AB}}<14$를 정수 범위로 고치지 못했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AB}}=11,12,13,14$ 등을 차례로 대입해 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=14$이면 $\\overline{\\mathrm{AC}}=14$가 되어 조건에 어긋남을 놓친다.",
          },
          {
            full: "후보 $11$, $12$, $13$이 $\\overline{\\mathrm{CD}}$, $\\overline{\\mathrm{AC}}$, 삼각형 성립 조건을 만족함을 확인하고 양끝값 포함을 서술한다. ($2$점)",
            partial: "후보는 맞게 적었으나 확인이 일부 빠졌다. ($1$점)",
            alternative:
              "세 변의 길이를 구해 합 $40$과 삼각형 부등식을 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}\\ge 3$의 등호를 빼서 $\\overline{\\mathrm{AB}}=11$을 제외한다.",
          },
        ],
      },
      {
        values: [9, 30, 1],
        answer: ["7", "8", "9", "10"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "내접원이 변에 접하는 점을 이용하면 한 꼭짓점에서 그은 두 접선의 길이가 같다. 꼭짓점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에서의 접선 길이를 각각 $x$, $y$, $z$라 하면 세 변의 길이의 합이 $30$이므로 $x+y+z=15$이다.",
          "$\\overline{\\mathrm{BC}}=y+z=9$이므로 $x=6$이다. 따라서 $\\overline{\\mathrm{AB}}=6+y$, $\\overline{\\mathrm{AC}}=6+z$이고 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=21$이다.",
          "$\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$이고 합이 $21$이므로 $\\overline{\\mathrm{AB}}$는 $10.5$보다 작은 정수이다. 즉 $\\overline{\\mathrm{AB}}\\le 10$이다. $\\overline{\\mathrm{BD}}=y=\\overline{\\mathrm{AB}}-6\\ge 1$에서 $\\overline{\\mathrm{AB}}\\ge 7$이다.",
          "후보는 $7$, $8$, $9$, $10$이며 양끝값을 포함한다. 이때 $y=1,2,3,4$, $z=8,7,6,5$로 모두 양의 정수이다. $\\overline{\\mathrm{AC}}=14,13,12,11$은 $\\overline{\\mathrm{AB}}$보다 크고 삼각형 성립 조건도 만족한다.",
          "검산하면 $7+14+9=30$, $8+13+9=30$, $9+12+9=30$, $10+11+9=30$이다. 따라서 가능한 $\\overline{\\mathrm{AB}}$의 길이는 $7$, $8$, $9$, $10$이다.",
        ],
        methods: [
          {
            full: "반둘레 $15$와 점 A에서의 접선 길이 $6$을 구하고 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AB}}-6$, $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=21$로 식을 세운다. ($2$점)",
            partial:
              "반둘레나 접선 길이 중 하나만 옳게 구했거나 식이 불완전하다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{BD}}=d$로 놓고 $\\overline{\\mathrm{AB}}=d+6$, $\\overline{\\mathrm{CD}}=9-d$로 나타내도 인정한다.",
            error: "세 변의 합 $30$을 반둘레로 착각한다.",
          },
          {
            full: "$\\overline{\\mathrm{AB}}\\le 10$과 $\\overline{\\mathrm{AB}}\\ge 7$을 모두 구한다. ($2$점)",
            partial:
              "상한과 하한 중 하나만 구했거나 합이 홀수인 점을 처리하지 못해 상한을 틀렸다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AB}}=7,8,9,10,11$을 차례로 대입해 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=10.5$를 기준으로 삼아 $\\overline{\\mathrm{AB}}\\le 11$로 잘못 쓴다.",
          },
          {
            full: "후보 $7$, $8$, $9$, $10$이 모든 조건을 만족함을 확인하고 양끝값 포함을 서술한다. ($2$점)",
            partial: "후보는 맞게 적었으나 확인이 일부 빠졌다. ($1$점)",
            alternative:
              "세 변의 길이를 구해 합 $30$과 삼각형 부등식을 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}\\ge 1$의 등호를 빼서 $\\overline{\\mathrm{AB}}=7$을 제외한다.",
          },
        ],
      },
      {
        values: [14, 50, 5],
        answer: ["16", "17"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "내접원 밖의 한 점에서 내접원에 그은 두 접선의 길이는 같다. 꼭짓점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에서의 접선 길이를 각각 $x$, $y$, $z$라 하면 세 변의 길이의 합이 $50$이므로 $x+y+z=25$이다.",
          "$\\overline{\\mathrm{BC}}=y+z=14$이므로 $x=11$이다. 따라서 $\\overline{\\mathrm{AB}}=11+y$, $\\overline{\\mathrm{AC}}=11+z$이고 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=36$이다.",
          "$\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}$이므로 $\\overline{\\mathrm{AB}}$는 $18$보다 작은 정수이다. 즉 $\\overline{\\mathrm{AB}}\\le 17$이다. $\\overline{\\mathrm{BD}}=y=\\overline{\\mathrm{AB}}-11\\ge 5$에서 $\\overline{\\mathrm{AB}}\\ge 16$이다.",
          "후보는 $16$, $17$이며 양끝값을 포함한다. 이때 $y=5,6$, $z=9,8$로 모두 양의 정수이다. $\\overline{\\mathrm{AC}}=20,19$는 $\\overline{\\mathrm{AB}}$보다 크고 삼각형 성립 조건도 만족한다.",
          "검산하면 $16+20+14=50$, $17+19+14=50$이다. 따라서 가능한 $\\overline{\\mathrm{AB}}$의 길이는 $16$, $17$이다.",
        ],
        methods: [
          {
            full: "반둘레 $25$와 점 A에서의 접선 길이 $11$을 구하고 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AB}}-11$, $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=36$으로 식을 세운다. ($2$점)",
            partial:
              "반둘레나 접선 길이 중 하나만 옳게 구했거나 식이 불완전하다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{BD}}=d$로 놓고 $\\overline{\\mathrm{AB}}=d+11$, $\\overline{\\mathrm{CD}}=14-d$로 나타내도 인정한다.",
            error: "세 변의 합 $50$을 반둘레로 착각한다.",
          },
          {
            full: "$\\overline{\\mathrm{AB}}\\le 17$과 $\\overline{\\mathrm{AB}}\\ge 16$을 모두 구한다. ($2$점)",
            partial:
              "상한과 하한 중 하나만 구했거나 $\\overline{\\mathrm{AB}}<18$을 정수 범위로 고치지 못했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AB}}=16,17,18$ 등을 차례로 대입해 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=18$이면 $\\overline{\\mathrm{AC}}=18$이 되어 조건에 어긋남을 놓친다.",
          },
          {
            full: "후보 $16$, $17$이 모든 조건을 만족함을 확인하고 양끝값 포함을 서술한다. ($2$점)",
            partial: "후보는 맞게 적었으나 확인이 일부 빠졌다. ($1$점)",
            alternative:
              "세 변의 길이를 구해 합 $50$과 삼각형 부등식을 확인해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}\\ge 5$의 등호를 빼서 $\\overline{\\mathrm{AB}}=16$을 제외한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20509-formula-1b7dedebc5aa",
    grade: "중2",
    section: "평행선과 삼각형의 넓이",
    difficulty: "심화중",
    title: "사다리꼴의 대각선이 만드는 네 삼각형의 넓이 복원과 최댓값",
    insight:
      "대각선이 만드는 두 삼각형 $\\triangle \\mathrm{ABO}$와 $\\triangle \\mathrm{DCO}$의 넓이가 같다는 것과 높이가 같은 삼각형의 넓이의 비가 밑변의 비와 같다는 것을 독립적으로 판단해 연결해야 한다. 이로부터 네 넓이 사이의 관계 $s^2=xy$를 얻고, 사다리꼴 전체 넓이와 넓이가 모두 정수라는 조건으로 가능한 넓이 후보를 빠짐없이 찾은 뒤 최댓값을 가려내야 한다.",
    prerequisites: ["m2-05-08-c1", "m1-02-01-c4"],
    template:
      "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$인 사다리꼴 $\\mathrm{ABCD}$의 두 대각선의 교점을 $\\mathrm{O}$라 한다. 사다리꼴 $\\mathrm{ABCD}$의 넓이는 $[[t]]\\,\\mathrm{cm^2}$이다. $\\triangle \\mathrm{AOD}$, $\\triangle \\mathrm{ABO}$, $\\triangle \\mathrm{BOC}$, $\\triangle \\mathrm{DCO}$의 넓이가 모두 $\\mathrm{cm^2}$ 단위의 양의 정수이고 $\\triangle \\mathrm{AOD}$의 넓이가 $\\triangle \\mathrm{BOC}$의 넓이보다 작을 때, $\\triangle \\mathrm{ABO}$의 넓이로 가능한 값 중 가장 큰 값을 구하시오. 답의 근거도 서술하시오.",
    parameters: ["t"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "30"] },
      { name: "s", low: ["int", "1"], high: ["int", "50"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "s"], ["var", "s"]],
            ["var", "x"],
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
            "//",
            ["arithmetic", "*", ["var", "s"], ["var", "s"]],
            ["var", "x"],
          ],
          ["var", "x"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            [
              "arithmetic",
              "+",
              ["var", "x"],
              [
                "arithmetic",
                "//",
                ["arithmetic", "*", ["var", "s"], ["var", "s"]],
                ["var", "x"],
              ],
            ],
            ["arithmetic", "*", ["int", "2"], ["var", "s"]],
          ],
          ["var", "t"],
        ],
      ],
    ],
    score: ["var", "s"],
    reduction: "max",
    editions: [
      {
        values: [64],
        answer: ["15"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle \\mathrm{ABD}$와 $\\triangle \\mathrm{ACD}$는 밑변 $\\overline{\\mathrm{AD}}$가 같고 높이도 같아 넓이가 같다. 두 삼각형에서 공통인 $\\triangle \\mathrm{AOD}$를 빼면 $\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$이다. 이 넓이를 $b$, $\\triangle \\mathrm{AOD}$의 넓이를 $a$, $\\triangle \\mathrm{BOC}$의 넓이를 $c$로 둔다.",
          "높이가 같은 삼각형의 넓이의 비는 밑변의 비와 같으므로 $\\mathrm{AO}:\\mathrm{OC}=a:b=b:c$이다. 따라서 $a:b:c=m^2:mn:n^2$이고, $m$과 $n$은 서로소인 자연수이다. $a<c$이므로 $m<n$이다. 세 수 $m^2$, $mn$, $n^2$의 최대공약수가 $1$이므로 $a=km^2$, $b=kmn$, $c=kn^2$인 자연수 $k$가 있다.",
          "네 삼각형의 넓이의 합은 $k(m+n)^2=64$이다. $(m+n)^2$이 $64$의 약수이므로 $m+n$은 $2$, $4$, $8$ 중 하나이다. $m+n=2$이면 $m=n$이 되어 $a<c$에 어긋나므로 제외한다.",
          "$m+n=4$이면 $(m,n)=(1,3)$, $k=4$이고 $b=12$이다. $m+n=8$이면 $k=1$이고 $(m,n)=(1,7)$일 때 $b=7$, $(m,n)=(3,5)$일 때 $b=15$이다. 가능한 $b$는 $7$, $12$, $15$이다.",
          "가장 큰 값은 $15$이다. 이때 $(a,b,c)=(9,15,25)$이고 합은 $9+15+15+25=64$로 조건에 맞다. 또 $a<c$를 만족한다.",
        ],
        methods: [
          {
            full: "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$를 밝히고 $a:b:c=m^2:mn:n^2$ 또는 $b^2=ac$를 바르게 세운다. ($2$점)",
            partial:
              "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$만 밝히거나 비의 관계만 쓰고 식으로 연결하지 못했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AO}}:\\overline{\\mathrm{OC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{BC}}$를 이용한 닮음비에서 같은 결과를 얻으면 만점이다.",
            error:
              "$\\triangle \\mathrm{AOD}$와 $\\triangle \\mathrm{BOC}$의 넓이가 같다고 보거나 $a:b=m:n^2$처럼 비를 잘못 세운다.",
          },
          {
            full: "넓이의 합을 $k(m+n)^2=64$로 쓰고 $m+n=2$, $4$, $8$을 구하되 $m<n$과 서로소 조건을 적용한다. ($2$점)",
            partial:
              "합의 식은 맞으나 $m+n$의 가능한 값을 일부 빠뜨리거나 서로소 조건을 놓친다. ($1$점)",
            alternative:
              "$a$, $c$를 직접 정수쌍으로 나열해 $ac$가 제곱수인 경우를 모두 찾아도 완전하면 만점이다.",
            error:
              "$m=n$인 경우를 포함하거나 $m+n=8$에서 $(2,6)$, $(4,4)$처럼 서로소가 아닌 쌍을 넣는다.",
          },
          {
            full: "가능한 값 $7$, $12$, $15$를 모두 구하고 최댓값 $15$를 고른 뒤 $(9,15,25)$로 검산한다. ($2$점)",
            partial:
              "후보 중 일부만 구해 최댓값을 고르거나 검산이 없다. ($1$점)",
            alternative:
              "완전한 후보 목록과 비교를 근거로 최댓값을 설명하면 인정한다.",
            error: "$m+n=4$인 경우의 $b=12$만 보고 최댓값을 $12$로 답한다.",
          },
        ],
      },
      {
        values: [100],
        answer: ["24"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle \\mathrm{ABD}$와 $\\triangle \\mathrm{ACD}$는 밑변 $\\overline{\\mathrm{AD}}$가 같고 높이도 같아 넓이가 같다. 공통인 $\\triangle \\mathrm{AOD}$를 빼면 $\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$이다. 이 넓이를 $b$, $\\triangle \\mathrm{AOD}$의 넓이를 $a$, $\\triangle \\mathrm{BOC}$의 넓이를 $c$로 둔다.",
          "높이가 같은 삼각형의 넓이의 비는 밑변의 비와 같으므로 $\\mathrm{AO}:\\mathrm{OC}=a:b=b:c$이다. 따라서 $a:b:c=m^2:mn:n^2$이고, $m$과 $n$은 서로소인 자연수이다. $a<c$이므로 $m<n$이다. 세 수의 최대공약수가 $1$이므로 $a=km^2$, $b=kmn$, $c=kn^2$인 자연수 $k$가 있다.",
          "네 삼각형의 넓이의 합은 $k(m+n)^2=100$이다. $(m+n)^2$이 $100$의 약수이므로 $m+n$은 $2$, $5$, $10$ 중 하나이다. $m+n=2$이면 $m=n$이 되어 제외한다.",
          "$m+n=5$이면 $k=4$이고 $(m,n)=(1,4)$일 때 $b=16$, $(m,n)=(2,3)$일 때 $b=24$이다. $m+n=10$이면 $k=1$이고 $(m,n)=(1,9)$일 때 $b=9$, $(m,n)=(3,7)$일 때 $b=21$이다.",
          "가장 큰 값은 $24$이다. 이때 $(a,b,c)=(16,24,36)$이고 합은 $16+24+24+36=100$으로 조건에 맞다. 또 $a<c$를 만족한다.",
        ],
        methods: [
          {
            full: "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$를 밝히고 $a:b:c=m^2:mn:n^2$ 또는 $b^2=ac$를 바르게 세운다. ($2$점)",
            partial:
              "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$만 밝히거나 비의 관계만 쓰고 식으로 연결하지 못했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AO}}:\\overline{\\mathrm{OC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{BC}}$를 이용한 닮음비에서 같은 결과를 얻으면 만점이다.",
            error:
              "$\\triangle \\mathrm{AOD}$와 $\\triangle \\mathrm{BOC}$의 넓이가 같다고 보거나 비를 잘못 세운다.",
          },
          {
            full: "넓이의 합을 $k(m+n)^2=100$으로 쓰고 $m+n=5$, $10$을 구하되 $m<n$과 서로소 조건을 적용한다. ($2$점)",
            partial:
              "합의 식은 맞으나 $m+n$의 가능한 값을 빠뜨리거나 서로소 조건을 놓친다. ($1$점)",
            alternative:
              "$a$, $c$를 직접 정수쌍으로 나열해 $ac$가 제곱수인 경우를 모두 찾아도 완전하면 만점이다.",
            error:
              "$m+n=10$에서 $(2,8)$, $(4,6)$처럼 서로소가 아닌 쌍을 넣거나 $m+n=5$인 경우를 빠뜨린다.",
          },
          {
            full: "가능한 값 $9$, $16$, $21$, $24$를 구하고 최댓값 $24$를 고른 뒤 $(16,24,36)$으로 검산한다. ($2$점)",
            partial:
              "후보 중 일부만 구해 최댓값을 고르거나 검산이 없다. ($1$점)",
            alternative:
              "완전한 후보 목록과 비교를 근거로 최댓값을 설명하면 인정한다.",
            error: "$m+n=10$인 경우만 보고 최댓값을 $21$로 답한다.",
          },
        ],
      },
      {
        values: [72],
        answer: ["16"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle \\mathrm{ABD}$와 $\\triangle \\mathrm{ACD}$는 밑변 $\\overline{\\mathrm{AD}}$가 같고 높이도 같아 넓이가 같다. 공통인 $\\triangle \\mathrm{AOD}$를 빼면 $\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$이다. 이 넓이를 $b$, $\\triangle \\mathrm{AOD}$의 넓이를 $a$, $\\triangle \\mathrm{BOC}$의 넓이를 $c$로 둔다.",
          "높이가 같은 삼각형의 넓이의 비는 밑변의 비와 같으므로 $\\mathrm{AO}:\\mathrm{OC}=a:b=b:c$이다. 따라서 $a:b:c=m^2:mn:n^2$이고, $m$과 $n$은 서로소인 자연수이다. $a<c$이므로 $m<n$이다. 세 수의 최대공약수가 $1$이므로 $a=km^2$, $b=kmn$, $c=kn^2$인 자연수 $k$가 있다.",
          "네 삼각형의 넓이의 합은 $k(m+n)^2=72$이다. $(m+n)^2$이 $72$의 약수이므로 $m+n$은 $1$, $2$, $3$, $6$ 중 하나이다. 그런데 $m<n$인 자연수이므로 $m+n\\ge 3$이어서 $3$ 또는 $6$만 가능하다.",
          "$m+n=3$이면 $k=8$이고 $(m,n)=(1,2)$이므로 $b=16$이다. $m+n=6$이면 $k=2$이고 서로소이면서 $m<n$인 쌍은 $(1,5)$뿐이므로 $b=10$이다. $(2,4)$는 서로소가 아니어서 제외한다.",
          "가장 큰 값은 $16$이다. 이때 $(a,b,c)=(8,16,32)$이고 합은 $8+16+16+32=72$로 조건에 맞다. 또 $a<c$를 만족한다.",
        ],
        methods: [
          {
            full: "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$를 밝히고 $a:b:c=m^2:mn:n^2$ 또는 $b^2=ac$를 바르게 세운다. ($2$점)",
            partial:
              "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$만 밝히거나 비의 관계만 쓰고 식으로 연결하지 못했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AO}}:\\overline{\\mathrm{OC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{BC}}$를 이용한 닮음비에서 같은 결과를 얻으면 만점이다.",
            error:
              "$\\triangle \\mathrm{AOD}$와 $\\triangle \\mathrm{BOC}$의 넓이가 같다고 보거나 비를 잘못 세운다.",
          },
          {
            full: "넓이의 합을 $k(m+n)^2=72$로 쓰고 $m+n=3$, $6$을 구하되 $m<n$과 서로소 조건을 적용한다. ($2$점)",
            partial:
              "합의 식은 맞으나 $m+n$의 가능한 값을 빠뜨리거나 서로소 조건을 놓친다. ($1$점)",
            alternative:
              "$a$, $c$를 직접 정수쌍으로 나열해 $ac$가 제곱수인 경우를 모두 찾아도 완전하면 만점이다.",
            error: "$m+n=6$에서 $(2,4)$를 포함하거나 $m+n=2$를 포함한다.",
          },
          {
            full: "가능한 값 $10$, $16$을 구하고 최댓값 $16$을 고른 뒤 $(8,16,32)$로 검산한다. ($2$점)",
            partial:
              "후보 중 일부만 구해 최댓값을 고르거나 검산이 없다. ($1$점)",
            alternative:
              "완전한 후보 목록과 비교를 근거로 최댓값을 설명하면 인정한다.",
            error:
              "$m+n$이 큰 경우일수록 $b$가 커진다고 생각해 $10$으로 답한다.",
          },
        ],
      },
      {
        values: [81],
        answer: ["20"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle \\mathrm{ABD}$와 $\\triangle \\mathrm{ACD}$는 밑변 $\\overline{\\mathrm{AD}}$가 같고 높이도 같아 넓이가 같다. 공통인 $\\triangle \\mathrm{AOD}$를 빼면 $\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$이다. 이 넓이를 $b$, $\\triangle \\mathrm{AOD}$의 넓이를 $a$, $\\triangle \\mathrm{BOC}$의 넓이를 $c$로 둔다.",
          "높이가 같은 삼각형의 넓이의 비는 밑변의 비와 같으므로 $\\mathrm{AO}:\\mathrm{OC}=a:b=b:c$이다. 따라서 $a:b:c=m^2:mn:n^2$이고, $m$과 $n$은 서로소인 자연수이다. $a<c$이므로 $m<n$이다. 세 수의 최대공약수가 $1$이므로 $a=km^2$, $b=kmn$, $c=kn^2$인 자연수 $k$가 있다.",
          "네 삼각형의 넓이의 합은 $k(m+n)^2=81$이다. $(m+n)^2$이 $81$의 약수이므로 $m+n$은 $1$, $3$, $9$ 중 하나이다. $m<n$이므로 $m+n\\ge 3$이어서 $3$ 또는 $9$만 가능하다.",
          "$m+n=3$이면 $k=9$이고 $(m,n)=(1,2)$이므로 $b=18$이다. $m+n=9$이면 $k=1$이고 $(m,n)=(1,8)$, $(2,7)$, $(4,5)$가 모두 서로소이며 $b$는 각각 $8$, $14$, $20$이다.",
          "가장 큰 값은 $20$이다. 이때 $(a,b,c)=(16,20,25)$이고 합은 $16+20+20+25=81$로 조건에 맞다. 또 $a<c$를 만족한다.",
        ],
        methods: [
          {
            full: "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$를 밝히고 $a:b:c=m^2:mn:n^2$ 또는 $b^2=ac$를 바르게 세운다. ($2$점)",
            partial:
              "$\\triangle \\mathrm{ABO}=\\triangle \\mathrm{DCO}$만 밝히거나 비의 관계만 쓰고 식으로 연결하지 못했다. ($1$점)",
            alternative:
              "$\\overline{\\mathrm{AO}}:\\overline{\\mathrm{OC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{BC}}$를 이용한 닮음비에서 같은 결과를 얻으면 만점이다.",
            error:
              "$\\triangle \\mathrm{AOD}$와 $\\triangle \\mathrm{BOC}$의 넓이가 같다고 보거나 비를 잘못 세운다.",
          },
          {
            full: "넓이의 합을 $k(m+n)^2=81$로 쓰고 $m+n=3$, $9$를 구하되 $m<n$과 서로소 조건을 적용한다. ($2$점)",
            partial:
              "합의 식은 맞으나 $m+n$의 가능한 값을 빠뜨리거나 서로소 조건을 놓친다. ($1$점)",
            alternative:
              "$a$, $c$를 직접 정수쌍으로 나열해 $ac$가 제곱수인 경우를 모두 찾아도 완전하면 만점이다.",
            error:
              "$m+n=9$에서 $(3,6)$처럼 서로소가 아닌 쌍을 넣거나 $m+n=3$인 경우를 빠뜨린다.",
          },
          {
            full: "가능한 값 $8$, $14$, $18$, $20$을 구하고 최댓값 $20$을 고른 뒤 $(16,20,25)$로 검산한다. ($2$점)",
            partial:
              "후보 중 일부만 구해 최댓값을 고르거나 검산이 없다. ($1$점)",
            alternative:
              "완전한 후보 목록과 비교를 근거로 최댓값을 설명하면 인정한다.",
            error: "$m+n=3$인 경우의 $b=18$만 보고 최댓값을 $18$로 답한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20509-formula-513ded1274b2",
    grade: "중2",
    section: "평행선과 삼각형의 넓이",
    difficulty: "심화상",
    title: "변 위 두 분점이 만드는 삼각형의 넓이 비 조건에서 위치 복원",
    insight:
      "한 변의 분점 위치와 다른 변의 분점 위치가 서로 얽혀 두 번의 높이가 같은 삼각형의 넓이비를 연쇄 적용해야 한다. 넓이비 등식으로 후보를 모두 찾은 뒤, 다른 두 삼각형의 넓이 대소 조건으로 후보를 걸러야 한다. 후보의 완전성(양 끝점 제외, 약수 쌍 누락 방지)과 역으로 위치를 복원하는 과정이 함께 필요하다.",
    prerequisites: ["m1-02-02-c5"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 변 $\\overline{\\mathrm{BC}}$를 $[[n]]$등분하는 점 중 양 끝점을 제외한 점 가운데 $\\mathrm{B}$에서 $i$번째 점을 $\\mathrm{P}$라 하고, 변 $\\overline{\\mathrm{AC}}$를 $[[m]]$등분하는 점 중 양 끝점을 제외한 점 가운데 $\\mathrm{A}$에서 $j$번째 점을 $\\mathrm{Q}$라 한다. 삼각형 $\\mathrm{APQ}$의 넓이가 삼각형 $\\mathrm{ABC}$의 넓이의 $\\frac{[[p]]}{[[q]]}$배이고, 삼각형 $\\mathrm{CPQ}$의 넓이가 삼각형 $\\mathrm{ABP}$의 넓이보다 크지 않다. 이때 가능한 $(i,j)$를 모두 구하고, 답을 $100i+j$의 값으로 작은 것부터 나열하시오. 답의 근거를 높이가 같은 삼각형의 넓이비를 이용하여 설명하시오.",
    parameters: ["n", "m", "p", "q"],
    domains: [
      {
        name: "i",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "n"], ["int", "1"]],
      },
      {
        name: "j",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "m"], ["int", "1"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "*",
            [
              "arithmetic",
              "*",
              ["arithmetic", "-", ["var", "n"], ["var", "i"]],
              ["var", "j"],
            ],
            ["var", "q"],
          ],
          [
            "arithmetic",
            "*",
            ["arithmetic", "*", ["var", "p"], ["var", "n"]],
            ["var", "m"],
          ],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          [
            "arithmetic",
            "*",
            ["arithmetic", "-", ["var", "n"], ["var", "i"]],
            ["arithmetic", "-", ["var", "m"], ["var", "j"]],
          ],
          ["arithmetic", "*", ["var", "i"], ["var", "m"]],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "+",
      ["arithmetic", "*", ["int", "100"], ["var", "i"]],
      ["var", "j"],
    ],
    reduction: "values",
    editions: [
      {
        values: [5, 6, 1, 5],
        answer: ["202", "303"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$의 넓이를 $S$라 한다. 삼각형 $\\mathrm{APC}$와 삼각형 $\\mathrm{ABC}$는 꼭짓점 $\\mathrm{A}$에서 변 $\\overline{\\mathrm{BC}}$에 내린 높이가 같으므로 넓이의 비는 밑변의 길이의 비와 같다. $\\overline{\\mathrm{PC}}=\\frac{5-i}{5}\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{APC}$의 넓이는 $\\frac{5-i}{5}S$이다.",
          "삼각형 $\\mathrm{APQ}$와 삼각형 $\\mathrm{APC}$는 꼭짓점 $\\mathrm{P}$에서 변 $\\overline{\\mathrm{AC}}$에 내린 높이가 같다. $\\overline{\\mathrm{AQ}}=\\frac{j}{6}\\overline{\\mathrm{AC}}$이므로 삼각형 $\\mathrm{APQ}$의 넓이는 $\\frac{j}{6}\\times\\frac{5-i}{5}S$이다. 이 값이 $\\frac{1}{5}S$이므로 $j(5-i)=6$이다.",
          "점 $\\mathrm{P}$, $\\mathrm{Q}$는 양 끝점이 아니므로 $1\\le i\\le 4$, $1\\le j\\le 5$이다. $5-i$는 $1,2,3,4$ 중 하나이고 $6$의 약수여야 하므로 $1,2,3$이다. $5-i=1$이면 $j=6$이 되어 범위를 벗어난다. $5-i=2$이면 $(i,j)=(3,3)$, $5-i=3$이면 $(i,j)=(2,2)$이다.",
          "삼각형 $\\mathrm{CPQ}$의 넓이는 $\\frac{6-j}{6}\\times\\frac{5-i}{5}S$이고 삼각형 $\\mathrm{ABP}$의 넓이는 $\\frac{i}{5}S$이다. 따라서 조건은 $(6-j)(5-i)\\le 6i$이다. $(2,2)$에서는 좌변과 우변이 모두 $12$로 같으므로 등호가 성립하여 조건을 만족한다. $(3,3)$에서는 좌변 $6$이 우변 $18$보다 작으므로 만족한다.",
          "두 후보 모두 조건을 만족하고 다른 후보는 없다. 따라서 $(i,j)=(2,2),(3,3)$이고 $100i+j$의 값은 작은 것부터 $202$, $303$이다.",
        ],
        methods: [
          {
            full: "공통 높이를 이용해 삼각형 $\\mathrm{APC}$와 $\\mathrm{APQ}$의 넓이를 각각 $S$로 나타내고 $j(5-i)=6$을 얻는다.（$2$점）",
            partial:
              "한 단계의 넓이비만 옳게 쓰거나 식에 계산 착오가 있다.（$1$점）",
            alternative:
              "삼각형 $\\mathrm{AQB}$나 다른 삼각형을 거쳐 같은 식을 얻어도 인정한다.",
            error:
              "$\\overline{\\mathrm{PC}}$ 대신 $\\overline{\\mathrm{BP}}$의 비 $\\frac{i}{5}$를 사용한다.",
          },
          {
            full: "범위 $1\\le i\\le4$, $1\\le j\\le5$ 안에서 $(2,2)$, $(3,3)$을 빠짐없이 구하고 $j=6$인 경우를 제외한다.（$2$점）",
            partial: "후보를 하나만 구했거나 범위 확인이 없다.（$1$점）",
            alternative: "$i$를 하나씩 대입해 구해도 인정한다.",
            error: "양 끝점 $j=6$ 등 범위 밖 값을 포함한다.",
          },
          {
            full: "$(6-j)(5-i)\\le6i$로 정리해 두 후보를 검증하고 등호가 성립하는 $(2,2)$를 포함한다.（$2$점）",
            partial:
              "조건식은 옳으나 한 후보의 검증이 틀리거나 빠졌다.（$1$점）",
            alternative:
              "넓이 값을 직접 $S$의 배수로 계산해 비교해도 인정한다.",
            error: "등호가 성립하는 $(2,2)$를 제외한다.",
          },
        ],
      },
      {
        values: [6, 5, 1, 5],
        answer: ["302", "403"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$의 넓이를 $S$라 한다. 삼각형 $\\mathrm{APC}$와 삼각형 $\\mathrm{ABC}$는 꼭짓점 $\\mathrm{A}$에서 변 $\\overline{\\mathrm{BC}}$에 내린 높이가 같으므로 넓이의 비는 밑변의 비와 같다. $\\overline{\\mathrm{PC}}=\\frac{6-i}{6}\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{APC}$의 넓이는 $\\frac{6-i}{6}S$이다.",
          "삼각형 $\\mathrm{APQ}$와 삼각형 $\\mathrm{APC}$는 꼭짓점 $\\mathrm{P}$에서 변 $\\overline{\\mathrm{AC}}$에 내린 높이가 같고 $\\overline{\\mathrm{AQ}}=\\frac{j}{5}\\overline{\\mathrm{AC}}$이다. 따라서 삼각형 $\\mathrm{APQ}$의 넓이는 $\\frac{j}{5}\\times\\frac{6-i}{6}S$이고 이 값이 $\\frac{1}{5}S$이므로 $j(6-i)=6$이다.",
          "양 끝점을 제외하므로 $1\\le i\\le5$, $1\\le j\\le4$이다. $6-i$는 $1$부터 $5$까지의 값이고 $6$의 약수여야 하므로 $1,2,3$이다. $6-i=1$이면 $j=6$으로 범위 밖이다. $6-i=2$이면 $(i,j)=(4,3)$, $6-i=3$이면 $(i,j)=(3,2)$이다.",
          "삼각형 $\\mathrm{CPQ}$의 넓이는 $\\frac{5-j}{5}\\times\\frac{6-i}{6}S$이고 삼각형 $\\mathrm{ABP}$의 넓이는 $\\frac{i}{6}S$이다. 조건은 $(5-j)(6-i)\\le5i$이다. $(3,2)$에서는 좌변 $9$가 우변 $15$ 이하이고, $(4,3)$에서는 좌변 $4$가 우변 $20$ 이하이다.",
          "두 후보 모두 조건을 만족한다. 따라서 $(i,j)=(3,2),(4,3)$이고 $100i+j$의 값은 작은 것부터 $302$, $403$이다.",
        ],
        methods: [
          {
            full: "공통 높이를 이용해 $j(6-i)=6$을 올바르게 유도한다.（$2$점）",
            partial: "한 단계의 넓이비만 옳거나 계산 착오가 있다.（$1$점）",
            alternative: "다른 삼각형을 거치는 넓이비 풀이도 인정한다.",
            error: "등분 수 $5$와 $6$을 서로 바꿔 사용한다.",
          },
          {
            full: "범위 안에서 $(3,2)$, $(4,3)$을 빠짐없이 구하고 $j=6$을 제외한다.（$2$점）",
            partial: "후보 하나 누락 또는 범위 확인 누락.（$1$점）",
            alternative: "$i$ 대입 방식도 인정한다.",
            error: "$j=6$ 같은 양 끝점 값을 포함한다.",
          },
          {
            full: "$(5-j)(6-i)\\le5i$를 세워 두 후보를 검증한다.（$2$점）",
            partial: "조건식은 옳으나 검증이 일부 틀리거나 빠졌다.（$1$점）",
            alternative: "$S$의 배수로 넓이를 직접 비교해도 인정한다.",
            error: "부등호 방향을 반대로 적용한다.",
          },
        ],
      },
      {
        values: [7, 4, 1, 7],
        answer: ["301", "502"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$의 넓이를 $S$라 한다. 삼각형 $\\mathrm{APC}$와 삼각형 $\\mathrm{ABC}$는 꼭짓점 $\\mathrm{A}$에서 변 $\\overline{\\mathrm{BC}}$에 내린 높이가 같으므로 넓이의 비는 밑변의 비와 같다. $\\overline{\\mathrm{PC}}=\\frac{7-i}{7}\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{APC}$의 넓이는 $\\frac{7-i}{7}S$이다.",
          "삼각형 $\\mathrm{APQ}$와 삼각형 $\\mathrm{APC}$는 꼭짓점 $\\mathrm{P}$에서 변 $\\overline{\\mathrm{AC}}$에 내린 높이가 같고 $\\overline{\\mathrm{AQ}}=\\frac{j}{4}\\overline{\\mathrm{AC}}$이다. 삼각형 $\\mathrm{APQ}$의 넓이는 $\\frac{j}{4}\\times\\frac{7-i}{7}S$이고 이 값이 $\\frac{1}{7}S$이므로 $j(7-i)=4$이다.",
          "양 끝점을 제외하므로 $1\\le i\\le6$, $1\\le j\\le3$이다. $7-i$는 $4$의 약수여야 하므로 $1,2,4$이다. $7-i=1$이면 $j=4$로 범위 밖이다. $7-i=4$이면 $(i,j)=(3,1)$, $7-i=2$이면 $(i,j)=(5,2)$이다.",
          "삼각형 $\\mathrm{CPQ}$의 넓이는 $\\frac{4-j}{4}\\times\\frac{7-i}{7}S$이고 삼각형 $\\mathrm{ABP}$의 넓이는 $\\frac{i}{7}S$이다. 조건은 $(4-j)(7-i)\\le4i$이다. $(3,1)$에서는 좌변과 우변이 모두 $12$로 같으므로 등호가 성립하여 조건을 만족한다. $(5,2)$에서는 좌변 $4$가 우변 $20$보다 작아 만족한다.",
          "두 후보 모두 조건을 만족한다. 따라서 $(i,j)=(3,1),(5,2)$이고 $100i+j$의 값은 작은 것부터 $301$, $502$이다.",
        ],
        methods: [
          {
            full: "공통 높이를 이용해 $j(7-i)=4$를 올바르게 유도한다.（$2$점）",
            partial: "한 단계의 넓이비만 옳거나 계산 착오가 있다.（$1$점）",
            alternative: "다른 삼각형을 거치는 넓이비 풀이도 인정한다.",
            error: "$\\frac{1}{7}$ 대신 $\\frac{1}{4}$을 우변에 쓴다.",
          },
          {
            full: "범위 안에서 $(3,1)$, $(5,2)$를 빠짐없이 구하고 $j=4$를 제외한다.（$2$점）",
            partial: "후보 하나 누락 또는 범위 확인 누락.（$1$점）",
            alternative: "$i$ 대입 방식도 인정한다.",
            error: "$j=4$ 같은 양 끝점 값을 포함한다.",
          },
          {
            full: "$(4-j)(7-i)\\le4i$를 세워 검증하고 등호가 성립하는 $(3,1)$을 포함한다.（$2$점）",
            partial: "조건식은 옳으나 검증이 일부 틀리거나 빠졌다.（$1$점）",
            alternative: "$S$의 배수로 직접 비교해도 인정한다.",
            error: "등호가 성립하는 $(3,1)$을 제외한다.",
          },
        ],
      },
      {
        values: [7, 6, 2, 7],
        answer: ["303", "404"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$의 넓이를 $S$라 한다. 삼각형 $\\mathrm{APC}$와 삼각형 $\\mathrm{ABC}$는 높이가 같으므로 넓이의 비는 밑변의 비와 같다. $\\overline{\\mathrm{PC}}=\\frac{7-i}{7}\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{APC}$의 넓이는 $\\frac{7-i}{7}S$이다.",
          "삼각형 $\\mathrm{APQ}$와 삼각형 $\\mathrm{APC}$는 꼭짓점 $\\mathrm{P}$에서 변 $\\overline{\\mathrm{AC}}$에 내린 높이가 같고 $\\overline{\\mathrm{AQ}}=\\frac{j}{6}\\overline{\\mathrm{AC}}$이다. 삼각형 $\\mathrm{APQ}$의 넓이는 $\\frac{j}{6}\\times\\frac{7-i}{7}S$이고 이 값이 $\\frac{2}{7}S$이므로 $j(7-i)=12$이다.",
          "양 끝점을 제외하므로 $1\\le i\\le6$, $1\\le j\\le5$이다. $7-i$는 $1$부터 $6$까지의 값이고 $12$의 약수여야 하므로 $1,2,3,4,6$이다. $7-i=1$이면 $j=12$, $7-i=2$이면 $j=6$으로 범위 밖이다. $7-i=6$이면 $(1,2)$, $7-i=4$이면 $(3,3)$, $7-i=3$이면 $(4,4)$이다.",
          "삼각형 $\\mathrm{CPQ}$의 넓이는 $\\frac{6-j}{6}\\times\\frac{7-i}{7}S$이고 삼각형 $\\mathrm{ABP}$의 넓이는 $\\frac{i}{7}S$이다. 조건은 $(6-j)(7-i)\\le6i$이다. $(1,2)$에서는 좌변 $24$가 우변 $6$보다 크므로 삼각형 $\\mathrm{CPQ}$의 넓이가 더 커서 조건을 만족하지 못한다. $(3,3)$은 좌변 $12$가 우변 $18$ 이하이고, $(4,4)$는 좌변 $6$이 우변 $24$ 이하이다.",
          "따라서 $(i,j)=(3,3),(4,4)$이고 $100i+j$의 값은 작은 것부터 $303$, $404$이다.",
        ],
        methods: [
          {
            full: "공통 높이를 이용해 $j(7-i)=12$를 올바르게 유도한다.（$2$점）",
            partial: "한 단계의 넓이비만 옳거나 계산 착오가 있다.（$1$점）",
            alternative: "다른 삼각형을 거치는 넓이비 풀이도 인정한다.",
            error: "우변을 $\\frac{1}{7}$로 보아 $j(7-i)=6$으로 쓴다.",
          },
          {
            full: "범위 안에서 $(1,2)$, $(3,3)$, $(4,4)$를 빠짐없이 구하고 $j\\ge6$인 경우를 제외한다.（$2$점）",
            partial: "후보 하나 누락 또는 범위 확인 누락.（$1$점）",
            alternative: "$i$ 대입 방식도 인정한다.",
            error: "$j=6$ 같은 양 끝점 값을 포함한다.",
          },
          {
            full: "$(6-j)(7-i)\\le6i$로 검증하여 $(1,2)$를 제외하고 나머지 둘을 남긴다.（$2$점）",
            partial:
              "조건식은 옳으나 한 후보의 판정이 틀리거나 빠졌다.（$1$점）",
            alternative: "$S$의 배수로 직접 비교해도 인정한다.",
            error: "두 번째 조건을 확인하지 않고 $(1,2)$를 답에 포함한다.",
          },
        ],
      },
    ],
  },
];

export const m205part1Wave2ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
