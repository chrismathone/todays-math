import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20503-formula-37a252df6cb2",
    grade: "중2",
    section: "삼각형의 외심",
    difficulty: "심화중",
    title: "외심에서 꼭짓점까지의 각을 이용한 각도 후보 결정",
    insight:
      "외심이 삼각형 내부에 있으려면 예각삼각형이어야 한다는 조건, 외심과 꼭짓점을 이은 이등변삼각형에서 얻는 ∠OAB=∠B+∠A−$90^{\\circ}$와 ∠OAC=$90^{\\circ}$−∠B 같은 각의 관계, 두 배수 조건을 서로 독립적으로 판단하고 결합해야 한다. 또 ∠B>∠C 조건으로 후보 범위를 줄이고 가능한 모든 값을 빠짐없이 찾아야 한다.",
    prerequisites: ["m1-02-01-c4", "m1-05-02-c3"],
    template:
      "$\\triangle \\mathrm{ABC}$의 외심 $\\mathrm{O}$가 삼각형의 내부에 있고 $\\angle \\mathrm{BOC}=[[m]]^\\circ$이다. 세 내각 $\\angle \\mathrm{A}$, $\\angle \\mathrm{B}$, $\\angle \\mathrm{C}$의 크기는 모두 자연수(도)이고 $\\angle \\mathrm{B}>\\angle \\mathrm{C}$이다. 또 $\\angle \\mathrm{OAB}$의 크기는 $[[s]]$의 배수이고 $\\angle \\mathrm{OAC}$의 크기는 $[[t]]$의 배수이다. 가능한 $\\angle \\mathrm{B}$의 크기를 모두 구하시오. (단, 외심 $\\mathrm{O}$에서 세 꼭짓점까지의 거리가 같음을 이용하여 답의 근거를 쓰시오.)",
    parameters: ["m", "s", "t"],
    domains: [{ name: "b", low: ["int", "1"], high: ["int", "178"] }],
    conditions: [
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "-",
            [
              "arithmetic",
              "-",
              ["int", "180"],
              ["arithmetic", "/", ["var", "m"], ["int", "2"]],
            ],
            ["var", "b"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "b"],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          [
            "arithmetic",
            "-",
            [
              "arithmetic",
              "-",
              ["int", "180"],
              ["arithmetic", "/", ["var", "m"], ["int", "2"]],
            ],
            ["var", "b"],
          ],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["var", "b"],
          [
            "arithmetic",
            "-",
            [
              "arithmetic",
              "-",
              ["int", "180"],
              ["arithmetic", "/", ["var", "m"], ["int", "2"]],
            ],
            ["var", "b"],
          ],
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
              "-",
              [
                "arithmetic",
                "+",
                ["var", "b"],
                ["arithmetic", "/", ["var", "m"], ["int", "2"]],
              ],
              ["int", "90"],
            ],
            ["var", "s"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "-", ["int", "90"], ["var", "b"]],
            ["var", "t"],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "b"],
    reduction: "values",
    editions: [
      {
        values: [80, 3, 4],
        answer: ["74", "86"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{OA}}$, $\\overline{\\mathrm{OB}}$, $\\overline{\\mathrm{OC}}$는 모두 외접원의 반지름이므로 길이가 같다. 따라서 $\\triangle \\mathrm{OAB}$, $\\triangle \\mathrm{OBC}$, $\\triangle \\mathrm{OCA}$는 모두 이등변삼각형이다. $\\angle \\mathrm{OAB}=\\angle \\mathrm{OBA}=x$, $\\angle \\mathrm{OAC}=\\angle \\mathrm{OCA}=y$, $\\angle \\mathrm{OBC}=\\angle \\mathrm{OCB}=z$로 둔다.",
          "$\\triangle \\mathrm{OBC}$에서 $\\angle \\mathrm{BOC}=80^\\circ$이므로 $z=(180-80)\\div 2=50$이다. 즉 $\\angle \\mathrm{OBC}=50^\\circ$이다.",
          "$\\triangle \\mathrm{ABC}$의 내각의 합은 $2x+2y+2z=180$이므로 $x+y+z=90$이다. 여기에 $z=50$을 넣으면 $x+y=40$이다.",
          "$x$는 $3$의 배수이고 $y=40-x$는 $4$의 배수이다. $40$이 $4$의 배수이므로 $x$도 $4$의 배수여야 하고, 따라서 $x$는 $12$의 배수이다. $x$, $y$는 양의 자연수이므로 $x=12,\\,24,\\,36$이고 $y=28,\\,16,\\,4$이다. $\\angle \\mathrm{B}=x+50$, $\\angle \\mathrm{C}=y+50$이므로 $\\angle \\mathrm{B}>\\angle \\mathrm{C}$는 $x>y$와 같고 $x=24,\\,36$만 남는다.",
          "외심이 내부에 있으면 세 내각이 모두 예각이므로 $\\angle \\mathrm{B}<90^\\circ$이어야 하는데, $x=24,\\,36$일 때 $\\angle \\mathrm{B}$는 각각 $74^\\circ$, $86^\\circ$로 조건을 만족한다. 검산하면 $x=24$일 때 $\\angle \\mathrm{C}=66^\\circ$, $\\angle \\mathrm{A}=40^\\circ$이고 $x=36$일 때 $\\angle \\mathrm{C}=54^\\circ$, $\\angle \\mathrm{A}=40^\\circ$이며 각각 합이 $180^\\circ$이다. 따라서 $\\angle \\mathrm{B}$는 $74^\\circ$, $86^\\circ$이다.",
        ],
        methods: [
          {
            full: "[식 세우기 $2$점] 이등변삼각형 세 개로 $x$, $y$, $z$를 두고 $z=50$, $x+y=40$을 얻는다.",
            partial: "이등변삼각형임을 말하고 $z=50$까지만 구하면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{A}=\\angle \\mathrm{OAB}+\\angle \\mathrm{OAC}=40^\\circ$를 외심의 성질이나 내각의 합으로 바로 얻어도 동일하게 인정한다.",
            error:
              "$\\angle \\mathrm{A}=80^\\circ$로 두거나 $x+y=50$으로 계산하면 식 세우기 점수를 받지 못한다.",
          },
          {
            full: "[후보 구하기 $2$점] $x$가 $12$의 배수임을 보이고 $(x,y)=(12,28),(24,16),(36,4)$를 빠짐없이 구한다.",
            partial:
              "후보를 일부만 구하거나 $x$가 $4$의 배수이면서 $3$의 배수라는 점을 놓쳐 후보가 틀리면 $1$점이다.",
            alternative:
              "$x=3,\\,6,\\,\\dots,\\,36$을 차례로 넣어 $y$가 $4$의 배수인지 확인하는 표 풀이도 인정한다.",
            error: "$x=0$이나 $y=0$을 후보에 넣거나 $x=48$ 이상을 넣는다.",
          },
          {
            full: "[조건 적용 $2$점] $\\angle \\mathrm{B}>\\angle \\mathrm{C}$에서 $x>y$를 이끌어 내고 $\\angle \\mathrm{B}=x+50<90^\\circ$를 확인하여 $x=24,\\,36$을 남긴다.",
            partial: "$x>y$만 적용하거나 예각 확인만 하면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{B}$, $\\angle \\mathrm{C}$를 직접 구하여 크기를 비교하고 합이 $180^\\circ$임을 검산하는 풀이도 인정한다.",
            error:
              "$\\angle \\mathrm{B}=x$로 착각하여 $x=24,\\,36$을 곧바로 답으로 쓴다.",
          },
        ],
      },
      {
        values: [70, 4, 3],
        answer: ["75", "87"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{OA}}$, $\\overline{\\mathrm{OB}}$, $\\overline{\\mathrm{OC}}$는 외접원의 반지름으로 길이가 같으므로 $\\triangle \\mathrm{OAB}$, $\\triangle \\mathrm{OBC}$, $\\triangle \\mathrm{OCA}$는 이등변삼각형이다. $\\angle \\mathrm{OAB}=\\angle \\mathrm{OBA}=x$, $\\angle \\mathrm{OAC}=\\angle \\mathrm{OCA}=y$, $\\angle \\mathrm{OBC}=\\angle \\mathrm{OCB}=z$로 둔다.",
          "$\\triangle \\mathrm{OBC}$에서 $z=(180-70)\\div 2=55$이므로 $\\angle \\mathrm{OBC}=55^\\circ$이다.",
          "$\\triangle \\mathrm{ABC}$의 내각의 합에서 $2x+2y+2z=180$이므로 $x+y+z=90$이고, $x+y=35$이다.",
          "$x$는 $4$의 배수이고 $y=35-x$는 $3$의 배수이다. $x=4,\\,8,\\,\\dots,\\,32$를 차례로 확인하면 $y$가 $3$의 배수인 경우는 $(x,y)=(8,27),(20,15),(32,3)$이다. $\\angle \\mathrm{B}=x+55$, $\\angle \\mathrm{C}=y+55$이므로 $\\angle \\mathrm{B}>\\angle \\mathrm{C}$는 $x>y$와 같고 $x=20,\\,32$만 남는다.",
          "이때 $\\angle \\mathrm{B}$는 $75^\\circ$, $87^\\circ$이고 모두 $90^\\circ$보다 작아 외심이 내부에 있다는 조건과 맞는다. 검산하면 $\\angle \\mathrm{A}=35^\\circ$이고 $\\angle \\mathrm{C}$는 각각 $70^\\circ$, $58^\\circ$이므로 세 각의 합이 $180^\\circ$이다. 따라서 $\\angle \\mathrm{B}$는 $75^\\circ$, $87^\\circ$이다.",
        ],
        methods: [
          {
            full: "[식 세우기 $2$점] 이등변삼각형의 밑각을 $x$, $y$, $z$로 두고 $z=55$, $x+y=35$를 얻는다.",
            partial: "$z=55$까지만 구하거나 $x+y+z=90$만 쓰면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{A}=35^\\circ$를 먼저 구하여 $x+y=35$를 얻는 풀이도 인정한다.",
            error: "$z=70$으로 두거나 $x+y=70$으로 계산한다.",
          },
          {
            full: "[후보 구하기 $2$점] $(x,y)=(8,27),(20,15),(32,3)$ 세 쌍을 빠짐없이 구한다.",
            partial:
              "후보를 일부만 구하거나 한 쌍에서 배수 조건이 어긋나면 $1$점이다.",
            alternative:
              "$y$를 $3$의 배수로 두고 $x=35-y$가 $4$의 배수인지 확인하는 풀이도 인정한다.",
            error: "$x$를 $3$의 배수, $y$를 $4$의 배수로 바꾸어 읽는다.",
          },
          {
            full: "[조건 적용 $2$점] $x>y$로 $x=20,\\,32$를 고르고 $\\angle \\mathrm{B}=x+55<90^\\circ$임을 확인한다.",
            partial: "$x>y$만 적용하거나 예각 확인만 하면 $1$점이다.",
            alternative:
              "각 후보의 $\\angle \\mathrm{B}$, $\\angle \\mathrm{C}$를 직접 구하여 비교하는 풀이도 인정한다.",
            error: "$x=8$을 남기거나 $\\angle \\mathrm{B}=x+35$로 계산한다.",
          },
        ],
      },
      {
        values: [100, 6, 4],
        answer: ["70", "82"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{OA}}$, $\\overline{\\mathrm{OB}}$, $\\overline{\\mathrm{OC}}$는 외접원의 반지름이므로 길이가 같다. 따라서 $\\triangle \\mathrm{OAB}$, $\\triangle \\mathrm{OBC}$, $\\triangle \\mathrm{OCA}$는 이등변삼각형이며 $\\angle \\mathrm{OAB}=\\angle \\mathrm{OBA}=x$, $\\angle \\mathrm{OAC}=\\angle \\mathrm{OCA}=y$, $\\angle \\mathrm{OBC}=\\angle \\mathrm{OCB}=z$로 둔다.",
          "$\\triangle \\mathrm{OBC}$에서 $z=(180-100)\\div 2=40$이다. 즉 $\\angle \\mathrm{OBC}=40^\\circ$이다.",
          "$\\triangle \\mathrm{ABC}$의 내각의 합에서 $x+y+z=90$이므로 $x+y=50$이다.",
          "$x$는 $6$의 배수이고 $y=50-x$는 $4$의 배수이다. $x=6,\\,12,\\,\\dots,\\,48$을 차례로 확인하면 $(x,y)=(6,44),(18,32),(30,20),(42,8)$이다. $\\angle \\mathrm{B}=x+40$, $\\angle \\mathrm{C}=y+40$이므로 $\\angle \\mathrm{B}>\\angle \\mathrm{C}$는 $x>y$와 같고 $x=30,\\,42$만 남는다.",
          "이때 $\\angle \\mathrm{B}$는 $70^\\circ$, $82^\\circ$이고 모두 $90^\\circ$보다 작다. 검산하면 $\\angle \\mathrm{A}=50^\\circ$이고 $\\angle \\mathrm{C}$는 각각 $60^\\circ$, $48^\\circ$이므로 세 각의 합이 $180^\\circ$이다. 따라서 $\\angle \\mathrm{B}$는 $70^\\circ$, $82^\\circ$이다.",
        ],
        methods: [
          {
            full: "[식 세우기 $2$점] 이등변삼각형의 밑각으로 $z=40$, $x+y=50$을 얻는다.",
            partial: "$z=40$까지만 구하면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{A}=50^\\circ$를 먼저 구하여 $x+y=50$을 얻는 풀이도 인정한다.",
            error: "$z=50$으로 쓰거나 $x+y=40$으로 계산한다.",
          },
          {
            full: "[후보 구하기 $2$점] $(x,y)=(6,44),(18,32),(30,20),(42,8)$ 네 쌍을 빠짐없이 구한다.",
            partial: "후보 중 한두 쌍을 놓치면 $1$점이다.",
            alternative:
              "$x$를 $6$의 배수로 나열하여 $y$가 $4$의 배수인지 확인하는 표 풀이도 인정한다.",
            error:
              "$x=48$, $y=2$를 후보에 넣거나 $x=12$, $y=38$을 배수로 착각한다.",
          },
          {
            full: "[조건 적용 $2$점] $x>y$로 $x=30,\\,42$를 고르고 $\\angle \\mathrm{B}<90^\\circ$를 확인한다.",
            partial: "$x>y$만 적용하거나 예각 확인만 하면 $1$점이다.",
            alternative:
              "각 후보에서 세 내각을 직접 구하여 비교하는 풀이도 인정한다.",
            error: "$x=6,\\,18$을 남기거나 $\\angle \\mathrm{B}=x$로 답한다.",
          },
        ],
      },
      {
        values: [60, 3, 2],
        answer: ["78", "84"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{OA}}$, $\\overline{\\mathrm{OB}}$, $\\overline{\\mathrm{OC}}$는 외접원의 반지름으로 길이가 같으므로 $\\triangle \\mathrm{OAB}$, $\\triangle \\mathrm{OBC}$, $\\triangle \\mathrm{OCA}$는 이등변삼각형이다. $\\angle \\mathrm{OAB}=\\angle \\mathrm{OBA}=x$, $\\angle \\mathrm{OAC}=\\angle \\mathrm{OCA}=y$, $\\angle \\mathrm{OBC}=\\angle \\mathrm{OCB}=z$로 둔다.",
          "$\\triangle \\mathrm{OBC}$에서 $z=(180-60)\\div 2=60$이다. $\\triangle \\mathrm{ABC}$의 내각의 합에서 $x+y+z=90$이므로 $x+y=30$이다.",
          "외심이 내부에 있으면 $\\angle \\mathrm{B}=x+60$이 $90^\\circ$보다 작아야 하므로 $x<30$이다.",
          "$x$는 $3$의 배수이고 $y=30-x$는 $2$의 배수이므로 $x$는 짝수이다. 따라서 $x$는 $6$의 배수이고 $(x,y)=(6,24),(12,18),(18,12),(24,6)$이다. $\\angle \\mathrm{B}>\\angle \\mathrm{C}$는 $x>y$와 같으므로 $x=18,\\,24$만 남는다.",
          "이때 $\\angle \\mathrm{B}$는 $78^\\circ$, $84^\\circ$이다. 검산하면 $\\angle \\mathrm{A}=30^\\circ$이고 $\\angle \\mathrm{C}$는 각각 $72^\\circ$, $66^\\circ$이므로 세 각의 합이 $180^\\circ$이다. 따라서 $\\angle \\mathrm{B}$는 $78^\\circ$, $84^\\circ$이다.",
        ],
        methods: [
          {
            full: "[식 세우기 $2$점] 이등변삼각형의 밑각으로 $z=60$, $x+y=30$을 얻고 $x<30$을 확인한다.",
            partial: "$z=60$ 또는 $x+y=30$ 중 하나만 얻으면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{A}=30^\\circ$를 먼저 구하여 $x+y=30$을 얻는 풀이도 인정한다.",
            error: "$z=30$으로 두거나 $x+y=60$으로 계산한다.",
          },
          {
            full: "[후보 구하기 $2$점] $x$가 $6$의 배수임을 보이고 $(x,y)=(6,24),(12,18),(18,12),(24,6)$을 빠짐없이 구한다.",
            partial:
              "후보를 일부만 구하거나 $x$가 짝수라는 점을 놓쳐 후보가 틀리면 $1$점이다.",
            alternative:
              "$x=3,\\,6,\\,\\dots,\\,27$을 차례로 넣어 $y$가 $2$의 배수인지 확인하는 풀이도 인정한다.",
            error: "$x=30$, $y=0$을 후보에 넣는다.",
          },
          {
            full: "[조건 적용 $2$점] $x>y$로 $x=18,\\,24$를 고르고 $\\angle \\mathrm{B}=78^\\circ$, $84^\\circ$를 구한다.",
            partial:
              "$x>y$만 적용하고 $\\angle \\mathrm{B}$의 값을 구하지 못하면 $1$점이다.",
            alternative:
              "각 후보에서 $\\angle \\mathrm{B}$와 $\\angle \\mathrm{C}$를 직접 구하여 비교하는 풀이도 인정한다.",
            error: "$x=6,\\,12$를 남기거나 $\\angle \\mathrm{B}=x$로 답한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20507-formula-07407979df03",
    grade: "중2",
    section: "직사각형, 마름모, 정사각형",
    difficulty: "심화중",
    title: "평행사변형의 대각선 길이 식에서 직사각형 조건 복원과 최댓값",
    insight:
      "대각선이 두 정수 미지수의 식으로 주어져 있어 직사각형이 되는 조건(두 대각선의 길이가 같음)을 먼저 방정식으로 복원해야 한다. 이 방정식은 두 미지수의 비를 정하므로 해가 하나로 정해지지 않고 후보가 여러 개 생긴다. 이어서 대각선 길이의 상한 조건 아래 가능한 후보를 빠짐없이 따져 최댓값이 실제로 달성되는지 확인해야 한다. 조건의 결합, 역으로 조건 복원, 최적값 달성이 함께 필요하다.",
    prerequisites: ["m2-05-06-c5", "m1-03-06-c4"],
    template:
      "평행사변형 $\\mathrm{ABCD}$에서 두 대각선의 길이가 $\\overline{\\mathrm{AC}}=[[a]]x+y$, $\\overline{\\mathrm{BD}}=x+[[b]]y$로 주어져 있다. 여기서 $x$, $y$는 $1$ 이상 $50$ 이하의 정수이다. $\\square\\mathrm{ABCD}$가 직사각형이고 $\\overline{\\mathrm{AC}}\\le [[c]]$일 때, 가능한 $\\overline{\\mathrm{AC}}$의 최댓값을 구하시오. 직사각형이 되는 조건을 이용한 근거와 후보를 빠짐없이 따진 과정을 함께 쓰시오.",
    parameters: ["a", "b", "c"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "50"] },
      { name: "y", low: ["int", "1"], high: ["int", "50"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["var", "a"], ["var", "x"]],
            ["var", "y"],
          ],
          [
            "arithmetic",
            "+",
            ["var", "x"],
            ["arithmetic", "*", ["var", "b"], ["var", "y"]],
          ],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["var", "a"], ["var", "x"]],
            ["var", "y"],
          ],
          ["var", "c"],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "+",
      ["arithmetic", "*", ["var", "a"], ["var", "x"]],
      ["var", "y"],
    ],
    reduction: "max",
    editions: [
      {
        values: [3, 2, 40],
        answer: ["40"],
        branch: "조건을 만족하는 경우 8가지",
        steps: [
          "평행사변형이 직사각형이 되려면 두 대각선의 길이가 같아야 하므로 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}$이다.",
          "$3x+y=x+2y$를 정리하면 $y=2x$이다.",
          "이때 $\\overline{\\mathrm{AC}}=3x+2x=5x$이다.",
          "$y=2x$가 $1$ 이상 $50$ 이하이므로 $x\\le 25$이고, $5x\\le 40$에서 $x\\le 8$이다. 따라서 $x$는 $1$ 이상 $8$ 이하의 정수이며 $\\overline{\\mathrm{AC}}$의 후보는 $5$, $10$, $\\cdots$, $40$이고 $40$은 조건에 포함된다.",
          "$x=8$, $y=16$일 때 $\\overline{\\mathrm{AC}}=3\\times 8+16=40$이고 $\\overline{\\mathrm{BD}}=8+2\\times 16=40$이므로 두 대각선의 길이가 같다. 따라서 최댓값은 $40$이다.",
        ],
        methods: [
          {
            full: "직사각형의 조건으로 두 대각선의 길이가 같음을 쓰고 $3x+y=x+2y$를 세워 $y=2x$를 얻으면 $2$점",
            partial:
              "대각선의 길이가 같다는 조건만 쓰고 식 정리가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}-\\overline{\\mathrm{BD}}=0$으로 놓고 정리해도 같은 점수",
            error:
              "마름모 조건인 대각선의 수직을 쓰거나 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}$ 없이 진행하면 $0$점",
          },
          {
            full: "$\\overline{\\mathrm{AC}}=5x$를 구하고 $x\\le 25$와 $x\\le 8$을 모두 따져 $x\\le 8$이 후보의 한계임을 밝히면 $2$점",
            partial:
              "$\\overline{\\mathrm{AC}}\\le 40$ 또는 $y\\le 50$ 중 한 조건만 반영하면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}$의 후보를 $5$의 배수로 나열해 $40$ 이하임을 확인해도 인정",
            error: "$40$이하 조건에서 등호를 빼 $35$로 답하는 오류",
          },
          {
            full: "$x=8$, $y=16$이 범위에 들고 두 대각선이 모두 $40$임을 검산하면 $2$점",
            partial: "값만 쓰고 $y$의 범위나 두 길이 확인이 빠지면 $1$점",
            alternative:
              "$x=8$ 대입 후 $y=16$이 $50$ 이하임을 확인하는 방식도 인정",
            error:
              "$x=25$를 대입해 $\\overline{\\mathrm{AC}}$ 조건을 확인하지 않는 오류",
          },
        ],
      },
      {
        values: [4, 3, 50],
        answer: ["44"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "평행사변형이 직사각형이 되려면 두 대각선의 길이가 같아야 하므로 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}$이다.",
          "$4x+y=x+3y$를 정리하면 $3x=2y$이다.",
          "$3$과 $2$는 서로소이므로 $x$는 $2$의 배수, $y$는 $3$의 배수이다. 따라서 자연수 $t$에 대하여 $x=2t$, $y=3t$로 나타낼 수 있고 $\\overline{\\mathrm{AC}}=4\\times 2t+3t=11t$이다.",
          "$11t\\le 50$에서 $t\\le 4$이고 $y=3t\\le 50$도 만족한다. 따라서 $t$는 $1$ 이상 $4$ 이하이며 $\\overline{\\mathrm{AC}}$의 후보는 $11$, $22$, $33$, $44$이다.",
          "$t=4$일 때 $x=8$, $y=12$이므로 $\\overline{\\mathrm{AC}}=4\\times 8+12=44$이고 $\\overline{\\mathrm{BD}}=8+3\\times 12=44$이다. 따라서 최댓값은 $44$이다.",
        ],
        methods: [
          {
            full: "대각선의 길이가 같음을 이용해 $3x=2y$를 얻으면 $2$점",
            partial: "조건은 썼으나 정리에서 계수 오류가 있으면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}-\\overline{\\mathrm{BD}}=0$으로 정리해도 인정",
            error: "$x=y$로 놓는 오류",
          },
          {
            full: "정수해를 $x=2t$, $y=3t$로 나타내고 $\\overline{\\mathrm{AC}}=11t$와 $t\\le 4$를 구하면 $2$점",
            partial: "정수 조건 없이 $x$, $y$의 비만 구하면 $1$점",
            alternative:
              "$x$가 $2$의 배수임을 이용해 $x=2$, $4$, $6$, $8$을 나열해도 인정",
            error:
              "$x=\\dfrac{2}{3}y$에서 정수 조건을 무시하고 $\\overline{\\mathrm{AC}}=50$으로 답하는 오류",
          },
          {
            full: "$x=8$, $y=12$가 범위에 들고 두 대각선이 모두 $44$임을 검산하면 $2$점",
            partial: "값은 맞으나 검산이 없으면 $1$점",
            alternative:
              "$t=5$에서 $\\overline{\\mathrm{AC}}=55$로 조건을 넘음을 밝혀도 인정",
            error: "후보를 $11$의 배수가 아닌 값에서 고르는 오류",
          },
        ],
      },
      {
        values: [5, 3, 60],
        answer: ["56"],
        branch: "조건을 만족하는 경우 8가지",
        steps: [
          "평행사변형이 직사각형이 되려면 두 대각선의 길이가 같아야 하므로 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}$이다.",
          "$5x+y=x+3y$를 정리하면 $4x=2y$이므로 $y=2x$이다.",
          "이때 $\\overline{\\mathrm{AC}}=5x+2x=7x$이다.",
          "$7x\\le 60$에서 $x\\le 8$이고 $y=2x\\le 16$이므로 $y$의 범위 $50$ 이하도 만족한다. 따라서 $x$는 $1$ 이상 $8$ 이하의 정수이며 $\\overline{\\mathrm{AC}}$의 후보는 $7$, $14$, $\\cdots$, $56$이다.",
          "$x=8$, $y=16$일 때 $\\overline{\\mathrm{AC}}=5\\times 8+16=56$이고 $\\overline{\\mathrm{BD}}=8+3\\times 16=56$이다. 따라서 최댓값은 $56$이다.",
        ],
        methods: [
          {
            full: "$5x+y=x+3y$를 세워 $y=2x$를 얻으면 $2$점",
            partial: "식은 세웠으나 정리가 틀리면 $1$점",
            alternative: "차를 $0$으로 놓는 풀이도 인정",
            error: "대각선이 서로 수직이라는 조건을 쓰는 오류",
          },
          {
            full: "$\\overline{\\mathrm{AC}}=7x$와 $x\\le 8$, $y\\le 50$ 확인을 모두 쓰면 $2$점",
            partial: "$x\\le 8$만 쓰고 $y$의 범위 확인이 없으면 $1$점",
            alternative:
              "$7$의 배수 후보를 나열해 $60$ 이하의 최대를 찾아도 인정",
            error: "$7x=60$으로 놓고 $x$를 정수로 처리하지 않는 오류",
          },
          {
            full: "$x=8$, $y=16$에서 두 대각선이 모두 $56$임을 검산하면 $2$점",
            partial: "값만 쓰고 확인이 없으면 $1$점",
            alternative: "$x=9$이면 $63$이 되어 $60$을 넘음을 밝혀도 인정",
            error: "$\\overline{\\mathrm{AC}}=60$으로 답하는 오류",
          },
        ],
      },
      {
        values: [4, 2, 70],
        answer: ["70"],
        branch: "조건을 만족하는 경우 10가지",
        steps: [
          "평행사변형이 직사각형이 되려면 두 대각선의 길이가 같아야 하므로 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}$이다.",
          "$4x+y=x+2y$를 정리하면 $3x=y$이다.",
          "이때 $\\overline{\\mathrm{AC}}=4x+3x=7x$이다.",
          "$y=3x\\le 50$에서 $x\\le 16$이고 $7x\\le 70$에서 $x\\le 10$이다. 따라서 $x$는 $1$ 이상 $10$ 이하의 정수이며 $\\overline{\\mathrm{AC}}$의 후보는 $7$, $14$, $\\cdots$, $70$이고 $70$은 조건에 포함된다.",
          "$x=10$, $y=30$일 때 $\\overline{\\mathrm{AC}}=4\\times 10+30=70$이고 $\\overline{\\mathrm{BD}}=10+2\\times 30=70$이다. 따라서 최댓값은 $70$이다.",
        ],
        methods: [
          {
            full: "$4x+y=x+2y$를 세워 $y=3x$를 얻으면 $2$점",
            partial: "조건은 맞으나 정리가 틀리면 $1$점",
            alternative: "차를 $0$으로 놓는 풀이도 인정",
            error: "$y=2x$로 잘못 정리하는 오류",
          },
          {
            full: "$\\overline{\\mathrm{AC}}=7x$와 $x\\le 10$, $x\\le 16$을 모두 따지면 $2$점",
            partial: "한 조건만 쓰면 $1$점",
            alternative: "$7$의 배수 후보를 나열해도 인정",
            error:
              "$\\overline{\\mathrm{AC}}\\le 70$에서 등호를 빼 $63$으로 답하는 오류",
          },
          {
            full: "$x=10$, $y=30$이 범위에 들고 두 대각선이 모두 $70$임을 검산하면 $2$점",
            partial: "값만 쓰고 검산이 없으면 $1$점",
            alternative: "$x=11$이면 $77$로 조건을 넘음을 밝혀도 인정",
            error: "$y=30$의 범위 확인을 빠뜨리는 오류",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20507-formula-69a9ed3a9d82",
    grade: "중2",
    section: "직사각형, 마름모, 정사각형",
    difficulty: "심화중",
    title:
      "대각선이 만드는 두 각으로 직사각형 또는 마름모가 되는 미지수 모두 구하기",
    insight:
      "평행사변형 $\\mathrm{ABCD}$에서 대각선 $\\mathrm{AC}$가 만드는 두 각 $\\angle \\mathrm{BAC}$, $\\angle \\mathrm{CAD}$만 주어진다. 엇각으로 $\\angle \\mathrm{BCA}=\\angle \\mathrm{CAD}$를 찾아야 한다. 마름모 판단은 $\\triangle \\mathrm{ABC}$가 이등변삼각형이 되는 조건에서, 직사각형 판단은 $\\angle \\mathrm{ABC}=90^\\circ$ 조건에서 나온다. 서로 독립인 두 판단을 각각 일차방정식으로 세워 풀고, 각이 실제로 존재하는지 확인한 뒤 후보를 합쳐야 한다. 정사각형이 되어 두 후보가 겹치는 경우도 있어 후보의 중복과 빠짐을 살펴야 한다.",
    prerequisites: ["m2-05-06-c2", "m1-03-06-c4", "m1-05-02-c3"],
    template:
      "평행사변형 $\\mathrm{ABCD}$의 대각선 $\\mathrm{AC}$에 대하여 $\\angle \\mathrm{BAC}=(2k+[[a]])^\\circ$, $\\angle \\mathrm{CAD}=([[b]]-k)^\\circ$이다. 여기서 $k$는 정수이고 두 각의 크기는 모두 $0^\\circ$보다 크며, $\\angle \\mathrm{ABC}$도 $0^\\circ$보다 크다. 이 평행사변형이 직사각형이거나 마름모(정사각형 포함)가 되도록 하는 $k$의 값을 모두 구하고, 그 이유를 설명하시오. 답의 근거를 서술하시오.",
    parameters: ["a", "b"],
    domains: [
      { name: "k", low: ["neg", ["int", "200"]], high: ["int", "200"] },
    ],
    conditions: [
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["int", "2"], ["var", "k"]],
            ["var", "a"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["arithmetic", "-", ["var", "b"], ["var", "k"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "+", ["var", "k"], ["var", "a"]],
            ["var", "b"],
          ],
          ["int", "180"],
        ],
      ],
      [
        "or",
        [
          [
            "compare",
            ["=="],
            [
              [
                "arithmetic",
                "+",
                ["arithmetic", "+", ["var", "k"], ["var", "a"]],
                ["var", "b"],
              ],
              ["int", "90"],
            ],
          ],
          [
            "compare",
            ["=="],
            [
              [
                "arithmetic",
                "+",
                ["arithmetic", "*", ["int", "2"], ["var", "k"]],
                ["var", "a"],
              ],
              ["arithmetic", "-", ["var", "b"], ["var", "k"]],
            ],
          ],
        ],
      ],
    ],
    score: ["var", "k"],
    reduction: "values",
    editions: [
      {
        values: [20, 50],
        answer: ["10", "20"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형의 내각 $\\angle \\mathrm{A}$는 $\\angle \\mathrm{BAC}$와 $\\angle \\mathrm{CAD}$를 합한 각이다. 따라서 $(2k+20)^\\circ+(50-k)^\\circ=(k+70)^\\circ$이다.",
          "직사각형은 한 내각이 $90^\\circ$인 평행사변형이므로 $k+70=90$에서 $k=20$이다. 이때 두 각은 $60^\\circ$, $30^\\circ$로 모두 $0^\\circ$보다 크다.",
          "마름모는 이웃한 두 변의 길이가 같은 평행사변형이다. 평행선의 엇각에 의해 $\\angle \\mathrm{DAC}=\\angle \\mathrm{BCA}$이므로, $\\angle \\mathrm{BAC}=\\angle \\mathrm{CAD}$이면 $\\angle \\mathrm{BAC}=\\angle \\mathrm{BCA}$가 되어 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BC}}$이다. 반대로 마름모이면 대각선이 $\\angle \\mathrm{A}$를 이등분한다. 따라서 마름모일 조건은 $2k+20=50-k$이고, $k=10$이며 두 각은 모두 $40^\\circ$이다.",
          "직사각형 조건과 마름모 조건은 각각 일차방정식 하나로 정해지므로 후보는 $k=20$, $k=10$ 둘뿐이다. 검산하면 $k=20$일 때 $\\angle \\mathrm{A}=90^\\circ$, $\\angle \\mathrm{ABC}=90^\\circ$이고, $k=10$일 때 $\\angle \\mathrm{A}=80^\\circ$, $\\angle \\mathrm{ABC}=100^\\circ$이다. 두 경우 모두 모든 각이 $0^\\circ$보다 크다.",
          "따라서 구하는 $k$의 값은 $10$, $20$이다.",
        ],
        methods: [
          {
            full: "$\\angle \\mathrm{A}=\\angle \\mathrm{BAC}+\\angle \\mathrm{CAD}=(k+70)^\\circ$를 세운다. ($2$점)",
            partial:
              "합의 개념은 쓰였으나 계산 실수로 $k$의 식이 틀렸다. ($1$점)",
            alternative:
              "$\\angle \\mathrm{ABC}=180^\\circ-\\angle \\mathrm{A}$를 이용해 $\\angle \\mathrm{ABC}$를 $k$의 식으로 나타내 풀어도 인정한다.",
            error:
              "두 각의 합 대신 두 각이 같다고 놓고 $\\angle \\mathrm{A}$를 구한다.",
          },
          {
            full: "직사각형 조건 $k+70=90$에서 $k=20$, 마름모 조건 $2k+20=50-k$에서 $k=10$을 모두 구하고 두 조건이 필요충분임을 밝힌다. ($2$점)",
            partial:
              "두 값 중 하나만 구했거나 이유 없이 두 값을 제시했다. ($1$점)",
            alternative:
              "마름모를 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BC}}$ 또는 대각선의 수직 조건으로 설명해도 인정한다.",
            error:
              "마름모 조건을 $\\angle \\mathrm{A}=90^\\circ$와 혼동하거나, 두 각의 크기가 같을 때 $k=20$이라고 한다.",
          },
          {
            full: "각 후보에서 두 각이 $0^\\circ$보다 크고 $\\angle \\mathrm{ABC}>0^\\circ$임을 검산한다. ($2$점)",
            partial: "한 후보만 검산했다. ($1$점)",
            alternative:
              "$k$의 범위를 부등식으로 먼저 구하고 후보가 그 범위 안에 있음을 보여도 인정한다.",
            error: "검산 없이 후보를 그대로 답으로 쓴다.",
          },
        ],
      },
      {
        values: [15, 60],
        answer: ["15"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "평행사변형의 내각 $\\angle \\mathrm{A}$는 $\\angle \\mathrm{BAC}$와 $\\angle \\mathrm{CAD}$를 합한 각이다. 따라서 $(2k+15)^\\circ+(60-k)^\\circ=(k+75)^\\circ$이다.",
          "직사각형은 한 내각이 $90^\\circ$인 평행사변형이므로 $k+75=90$에서 $k=15$이다.",
          "마름모는 대각선 $\\overline{\\mathrm{AC}}$가 $\\angle \\mathrm{A}$를 이등분하는 평행사변형이므로 $2k+15=60-k$이다. 이를 풀면 $k=15$이다.",
          "$k=15$일 때 $\\angle \\mathrm{BAC}=45^\\circ$, $\\angle \\mathrm{CAD}=45^\\circ$로 모두 $0^\\circ$보다 크다. 또 $\\angle \\mathrm{A}=90^\\circ$, $\\angle \\mathrm{ABC}=90^\\circ$이다. 두 조건을 동시에 만족하므로 정사각형이다.",
          "두 조건이 같은 값으로 모이므로 가능한 $k$의 값은 $15$ 하나뿐이다.",
        ],
        methods: [
          {
            full: "$\\angle \\mathrm{A}=(k+75)^\\circ$를 세운다. ($2$점)",
            partial: "합의 개념은 쓰였으나 계산 실수가 있다. ($1$점)",
            alternative:
              "$\\angle \\mathrm{ABC}=180^\\circ-\\angle \\mathrm{A}$를 이용해 풀어도 인정한다.",
            error: "두 각의 합 대신 한 각만 $\\angle \\mathrm{A}$로 본다.",
          },
          {
            full: "직사각형 조건 $k+75=90$과 마름모 조건 $2k+15=60-k$를 각각 풀어 두 경우 모두 $k=15$임을 구한다. ($2$점)",
            partial: "한 조건만 풀었다. ($1$점)",
            alternative:
              "마름모를 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BC}}$로 설명해도 인정한다.",
            error:
              "두 조건에서 각각 다른 값이 나와야 한다고 생각해 답을 두 개로 만든다.",
          },
          {
            full: "$k=15$에서 두 각이 $45^\\circ$로 양수임을 확인하고 정사각형임을 밝힌다. ($2$점)",
            partial: "검산은 했으나 정사각형임을 밝히지 못했다. ($1$점)",
            alternative:
              "$\\angle \\mathrm{A}=90^\\circ$와 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BC}}$를 함께 보여도 인정한다.",
            error: "같은 값 $15$를 중복해 쓰거나 다른 값을 더한다.",
          },
        ],
      },
      {
        values: [30, 45],
        answer: ["5", "15"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형의 내각 $\\angle \\mathrm{A}$는 $\\angle \\mathrm{BAC}$와 $\\angle \\mathrm{CAD}$를 합한 각이다. 따라서 $(2k+30)^\\circ+(45-k)^\\circ=(k+75)^\\circ$이다.",
          "직사각형은 한 내각이 $90^\\circ$인 평행사변형이므로 $k+75=90$에서 $k=15$이다. 이때 두 각은 $60^\\circ$, $30^\\circ$로 모두 $0^\\circ$보다 크다.",
          "마름모는 대각선 $\\overline{\\mathrm{AC}}$가 $\\angle \\mathrm{A}$를 이등분하는 평행사변형이다. 따라서 $2k+30=45-k$이고 $k=5$이며, 두 각은 모두 $40^\\circ$이다.",
          "직사각형 조건과 마름모 조건은 각각 일차방정식 하나로 정해지므로 후보는 $k=15$, $k=5$ 둘뿐이다. 검산하면 $k=15$일 때 $\\angle \\mathrm{A}=90^\\circ$, $\\angle \\mathrm{ABC}=90^\\circ$이고, $k=5$일 때 $\\angle \\mathrm{A}=80^\\circ$, $\\angle \\mathrm{ABC}=100^\\circ$이다. 두 경우 모두 조건을 만족한다.",
          "따라서 구하는 $k$의 값은 $5$, $15$이다.",
        ],
        methods: [
          {
            full: "$\\angle \\mathrm{A}=(k+75)^\\circ$를 세운다. ($2$점)",
            partial: "합의 개념은 쓰였으나 계산 실수가 있다. ($1$점)",
            alternative:
              "$\\angle \\mathrm{ABC}=180^\\circ-\\angle \\mathrm{A}$를 이용해 풀어도 인정한다.",
            error: "$\\angle \\mathrm{A}$를 두 각의 차로 계산한다.",
          },
          {
            full: "직사각형 조건에서 $k=15$, 마름모 조건 $2k+30=45-k$에서 $k=5$를 구하고 조건의 근거를 밝힌다. ($2$점)",
            partial: "한 값만 구했거나 근거가 없다. ($1$점)",
            alternative:
              "마름모를 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BC}}$로 설명해도 인정한다.",
            error: "마름모에서 $2k+30=90$으로 놓는다.",
          },
          {
            full: "두 후보에서 각의 크기가 모두 $0^\\circ$보다 크고 $\\angle \\mathrm{ABC}>0^\\circ$임을 검산한다. ($2$점)",
            partial: "한 후보만 검산했다. ($1$점)",
            alternative:
              "$k$의 범위를 먼저 구해 후보가 그 안에 있음을 보여도 인정한다.",
            error: "검산 없이 답을 쓴다.",
          },
        ],
      },
      {
        values: [18, 48],
        answer: ["10", "24"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형의 내각 $\\angle \\mathrm{A}$는 $\\angle \\mathrm{BAC}$와 $\\angle \\mathrm{CAD}$를 합한 각이다. 따라서 $(2k+18)^\\circ+(48-k)^\\circ=(k+66)^\\circ$이다.",
          "직사각형은 한 내각이 $90^\\circ$인 평행사변형이므로 $k+66=90$에서 $k=24$이다. 이때 두 각은 $66^\\circ$, $24^\\circ$로 모두 $0^\\circ$보다 크다.",
          "마름모는 대각선 $\\overline{\\mathrm{AC}}$가 $\\angle \\mathrm{A}$를 이등분하는 평행사변형이다. 따라서 $2k+18=48-k$이고 $k=10$이며, 두 각은 모두 $38^\\circ$이다.",
          "직사각형 조건과 마름모 조건은 각각 일차방정식 하나로 정해지므로 후보는 $k=24$, $k=10$ 둘뿐이다. 검산하면 $k=24$일 때 $\\angle \\mathrm{A}=90^\\circ$, $\\angle \\mathrm{ABC}=90^\\circ$이고, $k=10$일 때 $\\angle \\mathrm{A}=76^\\circ$, $\\angle \\mathrm{ABC}=104^\\circ$이다. 두 경우 모두 조건을 만족한다.",
          "따라서 구하는 $k$의 값은 $10$, $24$이다.",
        ],
        methods: [
          {
            full: "$\\angle \\mathrm{A}=(k+66)^\\circ$를 세운다. ($2$점)",
            partial: "합의 개념은 쓰였으나 계산 실수가 있다. ($1$점)",
            alternative:
              "$\\angle \\mathrm{ABC}=180^\\circ-\\angle \\mathrm{A}$를 이용해 풀어도 인정한다.",
            error:
              "상수항을 잘못 더해 $\\angle \\mathrm{A}$를 $(k+70)^\\circ$ 등으로 쓴다.",
          },
          {
            full: "직사각형 조건에서 $k=24$, 마름모 조건 $2k+18=48-k$에서 $k=10$을 구하고 조건의 근거를 밝힌다. ($2$점)",
            partial: "한 값만 구했거나 근거가 없다. ($1$점)",
            alternative:
              "마름모를 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BC}}$로 설명해도 인정한다.",
            error:
              "마름모 조건에서 두 각의 합이 $90^\\circ$라는 사실만으로 $k=24$를 마름모의 값으로 쓴다.",
          },
          {
            full: "두 후보에서 각의 크기가 모두 $0^\\circ$보다 크고 $\\angle \\mathrm{ABC}>0^\\circ$임을 검산한다. ($2$점)",
            partial: "한 후보만 검산했다. ($1$점)",
            alternative:
              "$k$의 범위를 먼저 구해 후보가 그 안에 있음을 보여도 인정한다.",
            error: "검산 없이 답을 쓴다.",
          },
        ],
      },
    ],
  },
];

export const m205part1Wave3ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
