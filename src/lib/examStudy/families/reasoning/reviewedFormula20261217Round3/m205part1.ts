import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20507-formula-493ab34da729",
    grade: "중2",
    section: "직사각형, 마름모, 정사각형",
    difficulty: "심화상",
    title: "직사각형의 대각선 위의 점이 만드는 이등변삼각형에서 각의 역추론",
    insight:
      "같은 변의 쌍을 정하는 세 경우를 빠짐없이 나누어야 하고, 경우마다 점 $\\mathrm{P}$가 선분 $\\mathrm{OD}$ 안에 놓이는 범위가 $x<30$, $30<x<45$로 서로 다르다. 주어진 각에서 역으로 구한 값이 이 범위에 들어가는지 확인해야 하므로 판본에 따라 답이 두 개 또는 한 개가 된다. 식 하나만 세우면 답을 빠뜨리거나 불가능한 값을 포함하게 된다.",
    prerequisites: ["m1-03-06-c4", "m1-02-02-c5"],
    template:
      "직사각형 $\\mathrm{ABCD}$의 두 대각선의 교점을 $\\mathrm{O}$라 한다. 선분 $\\mathrm{OD}$ 위에 두 점 $\\mathrm{O}$, $\\mathrm{D}$와 다른 점 $\\mathrm{P}$를 잡았더니 삼각형 $\\mathrm{OCP}$가 이등변삼각형이 되었고 $\\angle \\mathrm{PCD}=[[p]]^{\\circ}$이었다. 가능한 $\\angle \\mathrm{DBC}$의 크기를 모두 구하고, 그 밖의 값은 될 수 없는 이유를 설명하시오.",
    parameters: ["p"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "89"] }],
    conditions: [
      [
        "or",
        [
          [
            "and",
            [
              [
                "compare",
                ["<"],
                [
                  ["var", "x"],
                  ["int", "30"],
                ],
              ],
              [
                "compare",
                ["=="],
                [
                  [
                    "arithmetic",
                    "-",
                    ["int", "90"],
                    ["arithmetic", "*", ["int", "3"], ["var", "x"]],
                  ],
                  ["var", "p"],
                ],
              ],
            ],
          ],
          [
            "and",
            [
              [
                "compare",
                [">"],
                [
                  ["var", "x"],
                  ["int", "30"],
                ],
              ],
              [
                "compare",
                ["<"],
                [
                  ["var", "x"],
                  ["int", "45"],
                ],
              ],
              [
                "compare",
                ["=="],
                [
                  [
                    "arithmetic",
                    "-",
                    ["arithmetic", "*", ["int", "3"], ["var", "x"]],
                    ["int", "90"],
                  ],
                  ["var", "p"],
                ],
              ],
            ],
          ],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [30],
        answer: ["20", "40"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "직사각형의 두 대각선은 길이가 같고 서로를 이등분하므로 $\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$이다. $\\angle \\mathrm{DBC}=x^{\\circ}$로 두면 삼각형 $\\mathrm{OBC}$가 이등변삼각형이므로 $\\angle \\mathrm{OCB}=x^{\\circ}$이고, 외각의 성질에 의해 $\\angle \\mathrm{COD}=2x^{\\circ}$이다. $\\angle \\mathrm{BCD}=90^{\\circ}$이므로 $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 선분 $\\mathrm{OD}$ 위에 있으므로 $\\angle \\mathrm{COP}=2x^{\\circ}$이다.",
          "$\\angle \\mathrm{PCD}=30^{\\circ}$이므로 $\\angle \\mathrm{OCP}=(90-x)^{\\circ}-30^{\\circ}=(60-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 $\\mathrm{O}$와 다르므로 $60-x>0$, 곧 $x<60$이다. 삼각형 $\\mathrm{OCP}$의 내각의 합에서 $\\angle \\mathrm{CPO}=180^{\\circ}-2x^{\\circ}-(60-x)^{\\circ}=(120-x)^{\\circ}$이다.",
          "이등변삼각형이 되려면 세 내각 중 두 각이 같아야 하므로 경우는 세 가지이다. 먼저 $\\angle \\mathrm{COP}=\\angle \\mathrm{OCP}$이면 $2x=60-x$에서 $3x=60$, 곧 $x=20$이다. 이 값은 $x<60$을 만족한다.",
          "다음으로 $\\angle \\mathrm{COP}=\\angle \\mathrm{CPO}$이면 $2x=120-x$에서 $3x=120$, 곧 $x=40$이다. 이 값도 $x<60$을 만족한다.",
          "마지막으로 $\\angle \\mathrm{OCP}=\\angle \\mathrm{CPO}$이면 $60-x=120-x$가 되어 등식이 성립하지 않는다. 이 경우는 $\\overline{\\mathrm{OP}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$를 뜻해 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치므로 조건에 맞지 않는다. 따라서 가능한 값은 $20^{\\circ}$와 $40^{\\circ}$뿐이다.",
          "검산하면 $x=20$일 때 $\\angle \\mathrm{OCP}=40^{\\circ}$, $\\angle \\mathrm{COP}=40^{\\circ}$, $\\angle \\mathrm{CPO}=100^{\\circ}$로 합이 $180^{\\circ}$이고 $\\angle \\mathrm{PCD}=70^{\\circ}-40^{\\circ}=30^{\\circ}$이다. $x=40$일 때 $\\angle \\mathrm{OCP}=20^{\\circ}$, $\\angle \\mathrm{COP}=80^{\\circ}$, $\\angle \\mathrm{CPO}=80^{\\circ}$로 합이 $180^{\\circ}$이고 $\\angle \\mathrm{PCD}=50^{\\circ}-20^{\\circ}=30^{\\circ}$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$를 대각선의 성질로 밝히고 $\\angle \\mathrm{COD}=2x^{\\circ}$, $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$를 모두 옳게 나타내면 $2$점이다.",
            partial:
              "두 각 중 하나만 옳게 나타내거나 대각선 성질을 근거로 쓰지 않았으면 $1$점이다.",
            alternative:
              "삼각형 $\\mathrm{OBC}$ 대신 삼각형 $\\mathrm{OCD}$의 이등변 성질과 내각의 합으로 $\\angle \\mathrm{COD}=2x^{\\circ}$를 구해도 $2$점이다.",
            error:
              "$\\angle \\mathrm{COD}$를 $x^{\\circ}$로 두거나 $\\angle \\mathrm{OCD}$를 $(180-2x)^{\\circ}$로 쓰는 오류가 자주 나타난다.",
          },
          {
            full: "$\\angle \\mathrm{OCP}=(60-x)^{\\circ}$와 $\\angle \\mathrm{CPO}=(120-x)^{\\circ}$를 구하고 같은 두 각에 따른 세 경우를 모두 나누며 $x<60$ 범위와 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치는 경우의 배제 이유를 쓰면 $2$점이다.",
            partial:
              "세 경우를 나누었으나 범위나 배제 이유 중 하나가 빠졌으면 $1$점이다.",
            alternative:
              "변의 길이로 $\\overline{\\mathrm{PO}}=\\overline{\\mathrm{PC}}$, $\\overline{\\mathrm{CO}}=\\overline{\\mathrm{CP}}$, $\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OP}}$로 나누어 같은 각 관계를 쓰는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OP}}$인 경우를 빠뜨리거나 두 경우만 보고 끝내는 오류가 자주 나타난다.",
          },
          {
            full: "$2x=60-x$와 $2x=120-x$를 각각 풀어 $x=20$, $x=40$을 얻고 두 값이 범위에 맞는지 확인하면 $2$점이다.",
            partial:
              "한 방정식만 옳게 풀었거나 두 값을 구하고 범위 확인을 생략했으면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{PCD}$를 $x$로 나타낸 식 $(90-3x)^{\\circ}$, $(3x-90)^{\\circ}$를 $30^{\\circ}$와 같다고 놓아 풀어도 같은 값이 나오므로 인정한다.",
            error:
              "이등변삼각형의 같은 각을 잘못 짝지어 $x=30$ 같은 값을 내는 오류가 자주 나타난다.",
          },
        ],
      },
      {
        values: [60],
        answer: ["10"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "직사각형의 두 대각선은 길이가 같고 서로를 이등분하므로 $\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$이다. $\\angle \\mathrm{DBC}=x^{\\circ}$로 두면 삼각형 $\\mathrm{OBC}$가 이등변삼각형이므로 $\\angle \\mathrm{OCB}=x^{\\circ}$이고, 외각의 성질에 의해 $\\angle \\mathrm{COD}=2x^{\\circ}$이다. $\\angle \\mathrm{BCD}=90^{\\circ}$이므로 $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 선분 $\\mathrm{OD}$ 위에 있으므로 $\\angle \\mathrm{COP}=2x^{\\circ}$이다.",
          "$\\angle \\mathrm{PCD}=60^{\\circ}$이므로 $\\angle \\mathrm{OCP}=(90-x)^{\\circ}-60^{\\circ}=(30-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 $\\mathrm{O}$와 다르므로 $30-x>0$, 곧 $x<30$이다. 삼각형 $\\mathrm{OCP}$의 내각의 합에서 $\\angle \\mathrm{CPO}=180^{\\circ}-2x^{\\circ}-(30-x)^{\\circ}=(150-x)^{\\circ}$이다.",
          "$\\angle \\mathrm{COP}=\\angle \\mathrm{OCP}$이면 $2x=30-x$에서 $3x=30$, 곧 $x=10$이다. 이 값은 $x<30$을 만족한다.",
          "$\\angle \\mathrm{COP}=\\angle \\mathrm{CPO}$이면 $2x=150-x$에서 $3x=150$, 곧 $x=50$이다. 그러나 $x=50$이면 $\\angle \\mathrm{OCP}=(30-50)^{\\circ}=-20^{\\circ}$가 되어 $x<30$에 어긋난다. 이 경우 점 $\\mathrm{P}$가 선분 $\\mathrm{OD}$ 위에 놓일 수 없으므로 불가능하다.",
          "$\\angle \\mathrm{OCP}=\\angle \\mathrm{CPO}$이면 $30-x=150-x$가 되어 등식이 성립하지 않는다. 이 경우는 $\\overline{\\mathrm{OP}}=\\overline{\\mathrm{OD}}$로 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치므로 조건에 맞지 않는다. 따라서 가능한 값은 $10^{\\circ}$뿐이다.",
          "검산하면 $x=10$일 때 $\\angle \\mathrm{OCP}=20^{\\circ}$, $\\angle \\mathrm{COP}=20^{\\circ}$, $\\angle \\mathrm{CPO}=140^{\\circ}$로 합이 $180^{\\circ}$이다. 또 $\\angle \\mathrm{OCD}=80^{\\circ}$이므로 $\\angle \\mathrm{PCD}=80^{\\circ}-20^{\\circ}=60^{\\circ}$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$를 대각선의 성질로 밝히고 $\\angle \\mathrm{COD}=2x^{\\circ}$, $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$를 모두 옳게 나타내면 $2$점이다.",
            partial:
              "두 각 중 하나만 옳게 나타내거나 대각선 성질을 근거로 쓰지 않았으면 $1$점이다.",
            alternative:
              "삼각형 $\\mathrm{OCD}$의 이등변 성질과 내각의 합으로 $\\angle \\mathrm{COD}=2x^{\\circ}$를 구해도 $2$점이다.",
            error:
              "외각의 성질을 쓰지 않고 $\\angle \\mathrm{COD}=x^{\\circ}$로 두는 오류가 자주 나타난다.",
          },
          {
            full: "$\\angle \\mathrm{OCP}=(30-x)^{\\circ}$와 $\\angle \\mathrm{CPO}=(150-x)^{\\circ}$를 구하고 세 경우를 모두 나누며 $x<30$ 범위와 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치는 경우의 배제 이유를 쓰면 $2$점이다.",
            partial:
              "세 경우를 나누었으나 범위나 배제 이유 중 하나가 빠졌으면 $1$점이다.",
            alternative:
              "변의 길이로 세 경우를 나누고 같은 각 관계를 쓰는 풀이도 인정한다.",
            error:
              "$\\angle \\mathrm{OCP}$를 $(90-x)^{\\circ}$로 두고 $\\angle \\mathrm{PCD}$를 빼지 않는 오류가 자주 나타난다.",
          },
          {
            full: "$2x=30-x$에서 $x=10$을 얻고, $2x=150-x$에서 얻은 $x=50$이 $x<30$에 어긋나 $\\angle \\mathrm{OCP}$가 음수가 되므로 버림을 설명하면 $2$점이다.",
            partial:
              "$x=10$만 구하고 $x=50$을 버린 이유를 쓰지 않았으면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{PCD}$를 $(3x-90)^{\\circ}$로 나타내 $x=50$을 얻은 뒤 $30<x<45$를 벗어남을 보여 버려도 인정한다.",
            error:
              "$x=50$을 범위 확인 없이 답에 포함하는 오류가 자주 나타난다.",
          },
        ],
      },
      {
        values: [45],
        answer: ["15"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "직사각형의 두 대각선은 길이가 같고 서로를 이등분하므로 $\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$이다. $\\angle \\mathrm{DBC}=x^{\\circ}$로 두면 삼각형 $\\mathrm{OBC}$가 이등변삼각형이므로 $\\angle \\mathrm{OCB}=x^{\\circ}$이고, 외각의 성질에 의해 $\\angle \\mathrm{COD}=2x^{\\circ}$이다. $\\angle \\mathrm{BCD}=90^{\\circ}$이므로 $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 선분 $\\mathrm{OD}$ 위에 있으므로 $\\angle \\mathrm{COP}=2x^{\\circ}$이다.",
          "$\\angle \\mathrm{PCD}=45^{\\circ}$이므로 $\\angle \\mathrm{OCP}=(90-x)^{\\circ}-45^{\\circ}=(45-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 $\\mathrm{O}$와 다르므로 $45-x>0$, 곧 $x<45$이다. 삼각형 $\\mathrm{OCP}$의 내각의 합에서 $\\angle \\mathrm{CPO}=180^{\\circ}-2x^{\\circ}-(45-x)^{\\circ}=(135-x)^{\\circ}$이다.",
          "$\\angle \\mathrm{COP}=\\angle \\mathrm{OCP}$이면 $2x=45-x$에서 $3x=45$, 곧 $x=15$이다. 이 값은 $x<45$를 만족한다.",
          "$\\angle \\mathrm{COP}=\\angle \\mathrm{CPO}$이면 $2x=135-x$에서 $3x=135$, 곧 $x=45$이다. 그러나 이때 $\\angle \\mathrm{OCP}=(45-45)^{\\circ}=0^{\\circ}$가 되어 점 $\\mathrm{P}$가 점 $\\mathrm{O}$와 겹치므로 조건에 맞지 않는다.",
          "$\\angle \\mathrm{OCP}=\\angle \\mathrm{CPO}$이면 $45-x=135-x$가 되어 등식이 성립하지 않는다. 이 경우는 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치므로 조건에 맞지 않는다. 따라서 가능한 값은 $15^{\\circ}$뿐이다.",
          "검산하면 $x=15$일 때 $\\angle \\mathrm{OCP}=30^{\\circ}$, $\\angle \\mathrm{COP}=30^{\\circ}$, $\\angle \\mathrm{CPO}=120^{\\circ}$로 합이 $180^{\\circ}$이다. 또 $\\angle \\mathrm{OCD}=75^{\\circ}$이므로 $\\angle \\mathrm{PCD}=75^{\\circ}-30^{\\circ}=45^{\\circ}$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$를 대각선의 성질로 밝히고 $\\angle \\mathrm{COD}=2x^{\\circ}$, $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$를 모두 옳게 나타내면 $2$점이다.",
            partial:
              "두 각 중 하나만 옳게 나타내거나 대각선 성질을 근거로 쓰지 않았으면 $1$점이다.",
            alternative:
              "삼각형 $\\mathrm{OCD}$의 이등변 성질과 내각의 합으로 $\\angle \\mathrm{COD}=2x^{\\circ}$를 구해도 $2$점이다.",
            error:
              "$\\angle \\mathrm{OCD}$를 $(90+x)^{\\circ}$로 잘못 쓰는 오류가 자주 나타난다.",
          },
          {
            full: "$\\angle \\mathrm{OCP}=(45-x)^{\\circ}$와 $\\angle \\mathrm{CPO}=(135-x)^{\\circ}$를 구하고 세 경우를 모두 나누며 $x<45$ 범위와 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치는 경우의 배제 이유를 쓰면 $2$점이다.",
            partial:
              "세 경우를 나누었으나 범위나 배제 이유 중 하나가 빠졌으면 $1$점이다.",
            alternative:
              "변의 길이로 세 경우를 나누고 같은 각 관계를 쓰는 풀이도 인정한다.",
            error:
              "$x<45$를 $x\\le 45$로 처리해 경계값을 포함시키는 오류가 자주 나타난다.",
          },
          {
            full: "$2x=45-x$에서 $x=15$를 얻고, $2x=135-x$에서 얻은 $x=45$가 $\\angle \\mathrm{OCP}=0^{\\circ}$가 되어 점 $\\mathrm{P}$가 점 $\\mathrm{O}$와 겹침을 들어 버리면 $2$점이다.",
            partial:
              "$x=15$만 구하고 $x=45$를 버린 이유를 쓰지 않았으면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{PCD}=(3x-90)^{\\circ}$로 $x=45$를 얻은 뒤 $30<x<45$를 벗어남을 보여 버려도 인정한다.",
            error: "$x=45$를 가능한 값으로 포함하는 오류가 자주 나타난다.",
          },
        ],
      },
      {
        values: [15],
        answer: ["25", "35"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "직사각형의 두 대각선은 길이가 같고 서로를 이등분하므로 $\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$이다. $\\angle \\mathrm{DBC}=x^{\\circ}$로 두면 삼각형 $\\mathrm{OBC}$가 이등변삼각형이므로 $\\angle \\mathrm{OCB}=x^{\\circ}$이고, 외각의 성질에 의해 $\\angle \\mathrm{COD}=2x^{\\circ}$이다. $\\angle \\mathrm{BCD}=90^{\\circ}$이므로 $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 선분 $\\mathrm{OD}$ 위에 있으므로 $\\angle \\mathrm{COP}=2x^{\\circ}$이다.",
          "$\\angle \\mathrm{PCD}=15^{\\circ}$이므로 $\\angle \\mathrm{OCP}=(90-x)^{\\circ}-15^{\\circ}=(75-x)^{\\circ}$이다. 점 $\\mathrm{P}$가 $\\mathrm{O}$와 다르므로 $75-x>0$, 곧 $x<75$이다. 삼각형 $\\mathrm{OCP}$의 내각의 합에서 $\\angle \\mathrm{CPO}=180^{\\circ}-2x^{\\circ}-(75-x)^{\\circ}=(105-x)^{\\circ}$이다.",
          "$\\angle \\mathrm{COP}=\\angle \\mathrm{OCP}$이면 $2x=75-x$에서 $3x=75$, 곧 $x=25$이다. 이 값은 $x<75$를 만족한다.",
          "$\\angle \\mathrm{COP}=\\angle \\mathrm{CPO}$이면 $2x=105-x$에서 $3x=105$, 곧 $x=35$이다. 이 값도 $x<75$를 만족한다.",
          "$\\angle \\mathrm{OCP}=\\angle \\mathrm{CPO}$이면 $75-x=105-x$가 되어 등식이 성립하지 않는다. 이 경우는 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치므로 조건에 맞지 않는다. 따라서 가능한 값은 $25^{\\circ}$와 $35^{\\circ}$뿐이다.",
          "검산하면 $x=25$일 때 $\\angle \\mathrm{OCP}=50^{\\circ}$, $\\angle \\mathrm{COP}=50^{\\circ}$, $\\angle \\mathrm{CPO}=80^{\\circ}$로 합이 $180^{\\circ}$이고 $\\angle \\mathrm{PCD}=65^{\\circ}-50^{\\circ}=15^{\\circ}$이다. $x=35$일 때 $\\angle \\mathrm{OCP}=40^{\\circ}$, $\\angle \\mathrm{COP}=70^{\\circ}$, $\\angle \\mathrm{CPO}=70^{\\circ}$로 합이 $180^{\\circ}$이고 $\\angle \\mathrm{PCD}=55^{\\circ}-40^{\\circ}=15^{\\circ}$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=\\overline{\\mathrm{OD}}$를 대각선의 성질로 밝히고 $\\angle \\mathrm{COD}=2x^{\\circ}$, $\\angle \\mathrm{OCD}=(90-x)^{\\circ}$를 모두 옳게 나타내면 $2$점이다.",
            partial:
              "두 각 중 하나만 옳게 나타내거나 대각선 성질을 근거로 쓰지 않았으면 $1$점이다.",
            alternative:
              "삼각형 $\\mathrm{OCD}$의 이등변 성질과 내각의 합으로 $\\angle \\mathrm{COD}=2x^{\\circ}$를 구해도 $2$점이다.",
            error:
              "$\\angle \\mathrm{COD}=x^{\\circ}$로 두는 오류가 자주 나타난다.",
          },
          {
            full: "$\\angle \\mathrm{OCP}=(75-x)^{\\circ}$와 $\\angle \\mathrm{CPO}=(105-x)^{\\circ}$를 구하고 세 경우를 모두 나누며 $x<75$ 범위와 점 $\\mathrm{P}$가 점 $\\mathrm{D}$와 겹치는 경우의 배제 이유를 쓰면 $2$점이다.",
            partial:
              "세 경우를 나누었으나 범위나 배제 이유 중 하나가 빠졌으면 $1$점이다.",
            alternative:
              "변의 길이로 세 경우를 나누고 같은 각 관계를 쓰는 풀이도 인정한다.",
            error:
              "두 경우만 다루고 한 값을 놓쳐 답을 하나만 쓰는 오류가 자주 나타난다.",
          },
          {
            full: "$2x=75-x$와 $2x=105-x$를 각각 풀어 $x=25$, $x=35$를 얻고 두 값 모두 범위에 맞음을 확인하면 $2$점이다.",
            partial:
              "한 방정식만 옳게 풀었거나 두 값을 구하고 범위 확인을 생략했으면 $1$점이다.",
            alternative:
              "$\\angle \\mathrm{PCD}$를 $(90-3x)^{\\circ}$, $(3x-90)^{\\circ}$로 나타내 $15^{\\circ}$와 같다고 놓아 풀어도 인정한다.",
            error:
              "$3x=75$를 $x=15$로 계산하는 등 나눗셈 오류가 자주 나타난다.",
          },
        ],
      },
    ],
  },
];

export const m205part1Round3ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
