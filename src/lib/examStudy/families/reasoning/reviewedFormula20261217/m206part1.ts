import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-j20602-formula-0c3b9c75affa",
    grade: "중2",
    section: "삼각형의 닮음 조건",
    difficulty: "심화상",
    title: "겹친 삼각형의 각 조건으로 정수 변의 길이 가능값 찾기",
    insight:
      "각 조건에서 대응 순서를 직접 판단해야 한다. 닮음비로 얻은 식의 정수 조건과 삼각형의 변 사이 부등식이라는 독립된 두 조건을 결합해야 한다. 후보가 빠짐없이 나왔는지 확인하는 완전성 검토도 필요하다.",
    prerequisites: ["m2-06-01-c3", "m2-06-01-c5", "m2-06-01-c6", "m1-02-02-c5"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[p]]$, $\\overline{\\mathrm{AC}}=[[q]]$이다. 변 $\\overline{\\mathrm{AC}}$ 위에 두 점 $\\mathrm{A}$, $\\mathrm{C}$와 다른 점 $\\mathrm{D}$를 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$가 되도록 잡았더니 $\\overline{\\mathrm{AD}}$의 길이가 자연수가 되었다. $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{BD}}$의 길이도 모두 자연수일 때, 가능한 $\\overline{\\mathrm{BC}}$의 길이를 모두 구하고 그 이유를 닮음을 이용하여 설명하시오.",
    parameters: ["p", "q"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "+", ["var", "p"], ["var", "q"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "p"],
          ["var", "q"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "p"], ["var", "p"]],
            ["var", "q"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["call", "abs", [["arithmetic", "-", ["var", "q"], ["var", "p"]]]],
          ["var", "x"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["arithmetic", "+", ["var", "p"], ["var", "q"]],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "x"], ["var", "p"]],
            ["var", "q"],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [6, 9],
        answer: ["6", "9", "12"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "삼각형 $\\triangle\\mathrm{ABD}$와 $\\triangle\\mathrm{ACB}$에서 $\\angle\\mathrm{A}$는 공통이고 조건에서 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$이다. 두 쌍의 대응각이 각각 같으므로 AA 닮음이고 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$이다. 대응 순서는 $\\mathrm{A}\\to\\mathrm{A}$, $\\mathrm{B}\\to\\mathrm{C}$, $\\mathrm{D}\\to\\mathrm{B}$이다.",
          "닮은 도형에서 대응변의 길이의 비는 일정하므로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CB}}$이다. 닮음비는 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=6:9=2:3$이다.",
          "$\\overline{\\mathrm{AD}}:6=6:9$에서 $\\overline{\\mathrm{AD}}=\\frac{6^2}{9}=4$이다. $0<4<9$이므로 점 $\\mathrm{D}$는 변 $\\overline{\\mathrm{AC}}$ 위의 두 끝점과 다른 안쪽 점이고, $\\overline{\\mathrm{AD}}$는 자연수 조건도 만족한다. 이때 $\\overline{\\mathrm{DC}}=9-4=5$이다.",
          "$\\overline{\\mathrm{BC}}=x$라 두면 $\\overline{\\mathrm{BD}}:x=2:3$에서 $\\overline{\\mathrm{BD}}=\\frac{2x}{3}$이다. 이 값이 자연수이려면 $2x$가 $3$의 배수이어야 한다. $2$와 $3$은 서로소이므로 $x$가 $3$의 배수이어야 한다.",
          "삼각형 $\\mathrm{ABC}$가 만들어지려면 $9-6<x<9+6$, 즉 $3<x<15$이어야 한다. 양 끝값 $3$과 $15$는 세 점이 한 직선 위에 놓이는 경우여서 제외한다. 이 범위의 $3$의 배수는 $6,9,12$이다.",
          "각 후보를 확인한다. $x=6,9,12$일 때 $\\overline{\\mathrm{BD}}=4,6,8$이고 $\\overline{\\mathrm{DC}}=5$이다. 삼각형 $\\mathrm{BCD}$에서 $4+5>6$, $6+5>9$, $8+5>12$가 모두 성립하고 닮음의 구성에서 점 $\\mathrm{D}$도 실제로 존재한다. 따라서 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $6,9,12$이다.",
        ],
        methods: [
          {
            full: "$2$점: 공통각 $\\angle\\mathrm{A}$와 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$를 근거로 AA 닮음 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$를 쓰고 대응 순서 $\\mathrm{A}\\to\\mathrm{A}$, $\\mathrm{B}\\to\\mathrm{C}$, $\\mathrm{D}\\to\\mathrm{B}$를 바르게 밝힌다.",
            partial:
              "$1$점: 닮음 결론은 썼으나 공통각 또는 같은 각의 근거 하나를 빠뜨리거나 대응 순서를 쓰지 않았다.",
            alternative:
              "접선과 현의 각 같은 외부 개념 없이, 두 각이 같다는 사실에서 나머지 한 각도 같다고 보이고 세 각이 모두 같다는 논증도 인정한다.",
            error:
              "$\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ABC}$처럼 꼭짓점 순서를 틀려 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}$ 대신 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AC}}$로 세운다.",
          },
          {
            full: "$2$점: 닮음비 $2:3$으로 $\\overline{\\mathrm{AD}}=4$와 $\\overline{\\mathrm{BD}}=\\frac{2}{3}\\overline{\\mathrm{BC}}$를 구하고, $2$와 $3$이 서로소임을 이용해 $\\overline{\\mathrm{BC}}$가 $3$의 배수임을 이끈다.",
            partial:
              "$1$점: $\\overline{\\mathrm{AD}}=4$ 또는 $\\overline{\\mathrm{BD}}=\\frac{2}{3}\\overline{\\mathrm{BC}}$ 중 하나만 맞거나 배수 조건의 이유가 없다.",
            alternative:
              "$\\overline{\\mathrm{BC}}=3k$로 두고 $\\overline{\\mathrm{BD}}=2k$가 되어 $k$가 자연수임을 보이는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}=\\frac{3}{2}\\overline{\\mathrm{BC}}$로 비를 거꾸로 써서 조건을 $2$의 배수로 잘못 해석한다.",
          },
          {
            full: "$2$점: $3<\\overline{\\mathrm{BC}}<15$와 $3$의 배수 조건을 결합해 $6,9,12$를 빠짐없이 구하고, $\\overline{\\mathrm{DC}}=5$를 이용한 삼각형 $\\mathrm{BCD}$ 검산까지 쓴다.",
            partial:
              "$1$점: 범위나 배수 조건 중 하나만 쓰거나 후보 일부를 빠뜨리거나 검산이 없다.",
            alternative:
              "후보 $6,9,12$를 각각 대입해 삼각형 $\\mathrm{ABD}$의 변의 길이 $6,4,\\overline{\\mathrm{BD}}$가 삼각형 조건을 만족함을 확인하는 검산도 인정한다.",
            error:
              "경계값 $3$ 또는 $15$를 포함하거나 $\\overline{\\mathrm{BC}}=3$인 경우를 후보에 넣는다.",
          },
        ],
      },
      {
        values: [10, 25],
        answer: ["20", "25", "30"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "삼각형 $\\triangle\\mathrm{ABD}$와 $\\triangle\\mathrm{ACB}$에서 $\\angle\\mathrm{A}$는 공통이고 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$이다. 두 쌍의 대응각이 같으므로 AA 닮음이고 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$이다. 대응 순서는 $\\mathrm{A}\\to\\mathrm{A}$, $\\mathrm{B}\\to\\mathrm{C}$, $\\mathrm{D}\\to\\mathrm{B}$이다.",
          "대응변의 길이의 비가 같으므로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CB}}$이다. 닮음비는 $10:25=2:5$이다.",
          "$\\overline{\\mathrm{AD}}=\\frac{10^2}{25}=4$이다. $0<4<25$이므로 점 $\\mathrm{D}$는 변 $\\overline{\\mathrm{AC}}$ 안쪽에 놓이고 $\\overline{\\mathrm{DC}}=25-4=21$이다.",
          "$\\overline{\\mathrm{BC}}=x$라 두면 $\\overline{\\mathrm{BD}}=\\frac{2x}{5}$이다. 이 값이 자연수이려면 $2x$가 $5$의 배수이어야 한다. $2$와 $5$는 서로소이므로 $x$가 $5$의 배수이어야 한다.",
          "삼각형 $\\mathrm{ABC}$의 조건은 $25-10<x<25+10$, 즉 $15<x<35$이다. 끝값 $15$와 $35$는 삼각형이 되지 않아 제외한다. 이 범위의 $5$의 배수는 $20,25,30$이다.",
          "각 후보에서 $\\overline{\\mathrm{BD}}=8,10,12$이다. 삼각형 $\\mathrm{BCD}$의 세 변은 $(8,21,20)$, $(10,21,25)$, $(12,21,30)$이고 $8+21>20$, $10+21>25$, $12+21>30$이 모두 성립한다. 따라서 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $20,25,30$이다.",
        ],
        methods: [
          {
            full: "$2$점: 공통각 $\\angle\\mathrm{A}$와 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$로 AA 닮음 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$를 쓰고 대응 순서를 바르게 밝힌다.",
            partial:
              "$1$점: 닮음 결론은 있으나 근거가 되는 두 각 중 하나가 빠지거나 대응 순서가 없다.",
            alternative:
              "두 삼각형의 남은 한 각도 같음을 먼저 보이고 세 각이 각각 같다고 서술하는 논증도 인정한다.",
            error:
              "$\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ABC}$로 써서 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}$의 대응을 놓친다.",
          },
          {
            full: "$2$점: 닮음비 $2:5$로 $\\overline{\\mathrm{AD}}=4$와 $\\overline{\\mathrm{BD}}=\\frac{2}{5}\\overline{\\mathrm{BC}}$를 구하고, $2$와 $5$가 서로소임을 이용해 $\\overline{\\mathrm{BC}}$가 $5$의 배수임을 이끈다.",
            partial:
              "$1$점: $\\overline{\\mathrm{AD}}$ 또는 $\\overline{\\mathrm{BD}}$의 식 중 하나만 옳거나 $\\frac{2x}{5}$가 자연수일 조건에서 서로소 이유를 쓰지 않는다.",
            alternative:
              "$\\overline{\\mathrm{BC}}=5k$로 두어 $\\overline{\\mathrm{BD}}=2k$로 나타내는 풀이도 인정한다.",
            error:
              "$2x$가 $5$의 배수이니 $x$가 $10$의 배수라고 잘못 결론짓는다.",
          },
          {
            full: "$2$점: $15<\\overline{\\mathrm{BC}}<35$와 $5$의 배수 조건을 결합해 $20,25,30$을 구하고 $\\overline{\\mathrm{DC}}=21$로 삼각형 $\\mathrm{BCD}$를 검산한다.",
            partial:
              "$1$점: 범위 또는 배수 조건 중 하나만 쓰거나 후보 일부를 빠뜨리거나 검산이 없다.",
            alternative:
              "$\\overline{\\mathrm{BD}}$의 범위 $6<\\overline{\\mathrm{BD}}<14$를 먼저 구해 $\\overline{\\mathrm{BD}}=8,10,12$에서 $\\overline{\\mathrm{BC}}$를 되돌려 구하는 풀이도 인정한다.",
            error:
              "범위를 $10<x<40$처럼 $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{AC}}$를 잘못 계산해 후보에 $15$나 $35$를 넣는다.",
          },
        ],
      },
      {
        values: [12, 16],
        answer: ["8", "12", "16", "20", "24"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "삼각형 $\\triangle\\mathrm{ABD}$와 $\\triangle\\mathrm{ACB}$에서 $\\angle\\mathrm{A}$가 공통이고 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$이므로 AA 닮음이다. 따라서 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$이고 대응 순서는 $\\mathrm{A}\\to\\mathrm{A}$, $\\mathrm{B}\\to\\mathrm{C}$, $\\mathrm{D}\\to\\mathrm{B}$이다.",
          "닮음비는 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=12:16=3:4$이다. 대응변의 비에서 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}$이므로 $\\overline{\\mathrm{AD}}=\\frac{12^2}{16}=9$이다.",
          "$0<9<16$이므로 점 $\\mathrm{D}$는 변 $\\overline{\\mathrm{AC}}$ 안쪽에 있고 $\\overline{\\mathrm{DC}}=16-9=7$이다. $\\overline{\\mathrm{BC}}=x$라 하면 $\\overline{\\mathrm{BD}}=\\frac{3x}{4}$이다.",
          "$\\overline{\\mathrm{BD}}$가 자연수이려면 $3x$가 $4$의 배수이어야 한다. $3$과 $4$는 서로소이므로 $x$는 $4$의 배수이다.",
          "삼각형 $\\mathrm{ABC}$의 조건은 $16-12<x<16+12$, 즉 $4<x<28$이다. 끝값 $4$와 $28$은 삼각형이 되지 않으므로 제외한다. 이 범위의 $4$의 배수는 $8,12,16,20,24$이다.",
          "각 후보에서 $\\overline{\\mathrm{BD}}=6,9,12,15,18$이고 $\\overline{\\mathrm{DC}}=7$이다. 삼각형 $\\mathrm{BCD}$에서 $6+7>8$, $9+7>12$, $12+7>16$, $15+7>20$, $18+7>24$가 모두 성립한다. 삼각형 $\\mathrm{ABD}$에서도 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AD}}=21$이 $\\overline{\\mathrm{BD}}$의 최댓값 $18$보다 크다. 따라서 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $8,12,16,20,24$이다.",
        ],
        methods: [
          {
            full: "$2$점: 공통각과 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$로 AA 닮음 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$를 쓰고 대응 순서를 정확히 밝힌다.",
            partial:
              "$1$점: 닮음 결론은 썼으나 대응 순서가 틀리거나 같은 각의 근거가 부족하다.",
            alternative:
              "$\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}$와 끼인각 $\\angle\\mathrm{A}$ 공통으로 SAS 닮음을 확인하는 논증도 인정한다.",
            error:
              "닮음비를 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{BC}}$로 잘못 잡아 $\\overline{\\mathrm{AD}}$ 값이 틀어진다.",
          },
          {
            full: "$2$점: 닮음비 $3:4$로 $\\overline{\\mathrm{AD}}=9$와 $\\overline{\\mathrm{BD}}=\\frac{3}{4}\\overline{\\mathrm{BC}}$를 구하고, $3$과 $4$가 서로소임을 이용해 $\\overline{\\mathrm{BC}}$가 $4$의 배수임을 이끈다.",
            partial:
              "$1$점: $\\overline{\\mathrm{AD}}=9$ 또는 $\\overline{\\mathrm{BD}}$의 식 중 하나만 옳거나 배수 조건의 이유가 없다.",
            alternative:
              "$\\overline{\\mathrm{BC}}=4k$로 두어 $\\overline{\\mathrm{BD}}=3k$로 나타내는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}=\\frac{4}{3}\\overline{\\mathrm{BC}}$로 비를 거꾸로 써서 $3$의 배수로 해석한다.",
          },
          {
            full: "$2$점: $4<\\overline{\\mathrm{BC}}<28$과 $4$의 배수 조건을 결합해 $8,12,16,20,24$를 빠짐없이 구하고, $\\overline{\\mathrm{DC}}=7$을 이용해 삼각형 $\\mathrm{BCD}$를 검산한다.",
            partial:
              "$1$점: 범위 또는 배수 조건 중 하나만 쓰거나 후보 일부를 빠뜨리거나 검산이 없다.",
            alternative:
              "$\\overline{\\mathrm{BC}}=4k$에서 $4<4k<28$로 $k=2,3,4,5,6$을 구하는 풀이도 인정한다.",
            error: "끝값 $4$를 포함하거나 $28$을 넣어 후보를 일곱 개로 쓴다.",
          },
        ],
      },
      {
        values: [4, 16],
        answer: ["16"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형 $\\triangle\\mathrm{ABD}$와 $\\triangle\\mathrm{ACB}$에서 $\\angle\\mathrm{A}$가 공통이고 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$이므로 AA 닮음이다. 따라서 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$이고 대응 순서는 $\\mathrm{A}\\to\\mathrm{A}$, $\\mathrm{B}\\to\\mathrm{C}$, $\\mathrm{D}\\to\\mathrm{B}$이다.",
          "닮음비는 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=4:16=1:4$이다. 대응변의 비에서 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}$이므로 $\\overline{\\mathrm{AD}}=\\frac{4^2}{16}=1$이다.",
          "$0<1<16$이므로 점 $\\mathrm{D}$는 변 $\\overline{\\mathrm{AC}}$ 안쪽에 있고 $\\overline{\\mathrm{DC}}=16-1=15$이다. $\\overline{\\mathrm{BC}}=x$라 하면 $\\overline{\\mathrm{BD}}=\\frac{x}{4}$이다.",
          "$\\overline{\\mathrm{BD}}$가 자연수이려면 $x$가 $4$의 배수이어야 한다. 삼각형 $\\mathrm{ABC}$의 조건은 $16-4<x<16+4$, 즉 $12<x<20$이다.",
          "이 범위에서 $4$의 배수는 $16$ 하나뿐이다. 끝값 $12$와 $20$은 세 점이 한 직선 위에 놓여 삼각형이 되지 않으므로 제외한다.",
          "$x=16$이면 $\\overline{\\mathrm{BD}}=4$이고 $\\overline{\\mathrm{DC}}=15$이다. 삼각형 $\\mathrm{BCD}$에서 $4+15=19>16$이므로 성립하고, 삼각형 $\\mathrm{ABD}$의 세 변 $4,1,4$도 $1+4>4$로 성립한다. 따라서 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $16$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: 공통각과 $\\angle\\mathrm{ABD}=\\angle\\mathrm{ACB}$로 AA 닮음 $\\triangle\\mathrm{ABD}\\sim\\triangle\\mathrm{ACB}$를 쓰고 대응 순서를 정확히 밝힌다.",
            partial:
              "$1$점: 닮음 결론은 있으나 대응 순서가 없거나 두 각의 근거 중 하나가 빠진다.",
            alternative:
              "$\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}$와 공통각 $\\angle\\mathrm{A}$로 SAS 닮음을 말하는 논증도 인정한다.",
            error:
              "닮음비 $1:4$를 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AC}}$에 적용해 $\\overline{\\mathrm{AD}}=4$로 잘못 구한다.",
          },
          {
            full: "$2$점: 닮음비 $1:4$로 $\\overline{\\mathrm{AD}}=1$과 $\\overline{\\mathrm{BD}}=\\frac{1}{4}\\overline{\\mathrm{BC}}$를 구하고 $\\overline{\\mathrm{BC}}$가 $4$의 배수임을 이끈다.",
            partial:
              "$1$점: $\\overline{\\mathrm{AD}}=1$ 또는 $\\overline{\\mathrm{BD}}$의 식 중 하나만 옳거나 배수 조건의 이유가 없다.",
            alternative:
              "$\\overline{\\mathrm{BC}}=4k$로 두어 $\\overline{\\mathrm{BD}}=k$로 나타내는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}=4\\overline{\\mathrm{BC}}$로 비를 거꾸로 쓴다.",
          },
          {
            full: "$2$점: $12<\\overline{\\mathrm{BC}}<20$과 $4$의 배수 조건을 결합해 $16$ 하나만 남기고, $\\overline{\\mathrm{DC}}=15$로 삼각형 $\\mathrm{BCD}$를 검산한다.",
            partial:
              "$1$점: 범위 또는 배수 조건 중 하나만 쓰거나 끝값 처리 이유가 없거나 검산이 없다.",
            alternative:
              "$\\overline{\\mathrm{BC}}=4k$에서 $12<4k<20$이므로 $3<k<5$, 즉 $k=4$를 구하는 풀이도 인정한다.",
            error:
              "끝값 $12$ 또는 $20$을 포함해 $\\overline{\\mathrm{BC}}=12,16,20$으로 답한다.",
          },
        ],
      },
    ],
  },
];

export const m206part1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
