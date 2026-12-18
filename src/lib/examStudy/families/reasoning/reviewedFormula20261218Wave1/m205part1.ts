import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20501-formula-585435414225",
    grade: "중2",
    section: "이등변삼각형의 성질",
    difficulty: "심화중",
    title: "밑변이 같은 두 이등변삼각형에서 꼭지각 복원",
    insight:
      "큰 이등변삼각형의 밑각과 안쪽 이등변삼각형 BCD의 밑각을 서로 다른 삼각형에서 각각 판단한 뒤, 외각이 아닌 내각의 차로 연결해 일차방정식을 세워 꼭지각을 거꾸로 복원해야 한다. 밑각이 정수가 되는 조건도 함께 확인한다.",
    prerequisites: ["m1-03-06-c4"],
    template:
      "$\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$인 이등변삼각형 $\\mathrm{ABC}$에서 꼭지각 $\\angle \\mathrm{A}$의 크기를 $x^\\circ$라 하고, 두 밑각의 크기는 모두 정수라 한다. 변 $\\overline{\\mathrm{AC}}$ 위에 점 $\\mathrm{D}$를 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{BC}}$가 되도록 잡았더니 $\\angle \\mathrm{ABD}=[[p]]^\\circ$이었다. 가능한 $x$의 값을 모두 구하고, 그 이유를 이등변삼각형의 성질을 이용하여 설명하시오.",
    parameters: ["p"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "178"] }],
    conditions: [
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "x"], ["int", "2"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "-",
            ["int", "180"],
            ["arithmetic", "*", ["int", "3"], ["var", "x"]],
          ],
          ["arithmetic", "*", ["int", "2"], ["var", "p"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [9],
        answer: ["54"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$이므로 두 밑각은 크기가 같다. 이 크기를 $b^\\circ$라 하면 삼각형의 내각의 합에서 $x+2b=180$이므로 $b=\\frac{180-x}{2}$이다.",
          "삼각형 $\\mathrm{BCD}$에서 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{BC}}$이므로 $\\angle \\mathrm{BDC}=\\angle \\mathrm{C}=b^\\circ$이다. 따라서 $\\angle \\mathrm{DBC}=180^\\circ-2b^\\circ$이고, 이것은 $x^\\circ$와 같다.",
          "점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$이다. 즉 $b=9+x$이고, 여기에 $b=\\frac{180-x}{2}$를 넣으면 $180-x=18+2x$이므로 $3x=162$, $x=54$이다.",
          "후보의 완전성: 변 $\\overline{\\mathrm{AC}}$ 위에서 점 $\\mathrm{B}$로부터 거리가 $\\overline{\\mathrm{BC}}$인 점은 $\\mathrm{C}$와 $\\mathrm{D}$뿐이고 $\\mathrm{D}$는 $\\mathrm{C}$와 다른 점이다. 위의 식은 일차식이어서 해가 하나뿐이므로 가능한 값은 $54$ 하나이다.",
          "검산: $x=54$이면 밑각은 $63^\\circ$로 정수이다. 삼각형 $\\mathrm{BCD}$의 세 각은 $63^\\circ$, $63^\\circ$, $54^\\circ$로 합이 $180^\\circ$이고, $\\angle \\mathrm{ABD}=63^\\circ-54^\\circ=9^\\circ$로 조건과 일치한다.",
        ],
        methods: [
          {
            full: "밑각을 $b$로 두고 $b=\\frac{180-x}{2}$를 구하며, $\\angle \\mathrm{DBC}=x^\\circ$임을 이등변삼각형 $\\mathrm{BCD}$의 성질로 보인다. ($2$점)",
            partial:
              "밑각의 표현과 $\\angle \\mathrm{DBC}=x^\\circ$ 중 하나만 옳게 구한다. ($1$점)",
            alternative:
              "밑각 $b$를 기준으로 $x=180-2b$로 쓰고 $\\angle \\mathrm{DBC}=180-2b$임을 이용해도 같은 점수를 준다.",
            error:
              "$\\angle \\mathrm{BDC}$를 $x^\\circ$로 보거나 $\\angle \\mathrm{DBC}$를 $\\angle \\mathrm{ABD}$와 같다고 가정하는 오류",
          },
          {
            full: "$\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$로 식을 세우고 풀어 $x=54$를 얻는다. ($2$점)",
            partial: "식은 옳게 세웠으나 계산 실수로 값이 틀리다. ($1$점)",
            alternative:
              "$b$에 대한 식 $b-(180-2b)=9$를 풀어 $b=63$을 얻고 $x=180-2\\times 63=54$로 구해도 인정한다.",
            error:
              "$\\angle \\mathrm{ABC}$를 $x^\\circ$로 착각하거나 $b-x$ 대신 $b+x$로 쓰는 오류",
          },
          {
            full: "해가 하나뿐인 이유와 점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 놓이는 조건, 밑각이 정수임을 검산한다. ($2$점)",
            partial:
              "밑각이 정수임이나 각의 합 검산 중 하나만 확인한다. ($1$점)",
            alternative:
              "세 각 $63^\\circ$, $63^\\circ$, $54^\\circ$의 합이 $180^\\circ$임을 확인하는 방식도 인정한다.",
            error: "검산 없이 답만 쓰거나 해가 하나뿐인 이유를 쓰지 않는 오류",
          },
        ],
      },
      {
        values: [12],
        answer: ["52"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$이므로 두 밑각은 같다. 이 크기를 $b^\\circ$라 하면 $x+2b=180$이므로 $b=\\frac{180-x}{2}$이다.",
          "삼각형 $\\mathrm{BCD}$에서 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{BC}}$이므로 $\\angle \\mathrm{BDC}=\\angle \\mathrm{C}=b^\\circ$이다. 그러므로 $\\angle \\mathrm{DBC}=180^\\circ-2b^\\circ=x^\\circ$이다.",
          "점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$이다. 즉 $b=12+x$이고 $b=\\frac{180-x}{2}$를 넣으면 $180-x=24+2x$이므로 $3x=156$, $x=52$이다.",
          "후보의 완전성: 변 $\\overline{\\mathrm{AC}}$ 위에서 $\\overline{\\mathrm{BC}}$와 같은 거리의 점은 $\\mathrm{C}$와 $\\mathrm{D}$뿐이고 $\\mathrm{D}$는 $\\mathrm{C}$가 아니다. 식이 일차식이므로 가능한 값은 $52$ 하나이다.",
          "검산: $x=52$이면 밑각은 $64^\\circ$로 정수이다. 삼각형 $\\mathrm{BCD}$의 세 각은 $64^\\circ$, $64^\\circ$, $52^\\circ$로 합이 $180^\\circ$이고, $\\angle \\mathrm{ABD}=64^\\circ-52^\\circ=12^\\circ$로 조건과 일치한다.",
        ],
        methods: [
          {
            full: "밑각을 $b$로 두고 $b=\\frac{180-x}{2}$를 구하며, $\\angle \\mathrm{DBC}=x^\\circ$임을 이등변삼각형 $\\mathrm{BCD}$의 성질로 보인다. ($2$점)",
            partial:
              "밑각의 표현과 $\\angle \\mathrm{DBC}=x^\\circ$ 중 하나만 옳게 구한다. ($1$점)",
            alternative:
              "$x=180-2b$로 쓰고 $\\angle \\mathrm{DBC}=180-2b$임을 이용해도 인정한다.",
            error:
              "$\\angle \\mathrm{BDC}$를 $x^\\circ$로 보거나 $\\angle \\mathrm{DBC}=\\angle \\mathrm{ABD}$라 가정하는 오류",
          },
          {
            full: "$\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$로 식을 세우고 풀어 $x=52$를 얻는다. ($2$점)",
            partial: "식은 옳게 세웠으나 계산 실수로 값이 틀리다. ($1$점)",
            alternative:
              "$b-(180-2b)=12$를 풀어 $b=64$를 얻고 $x=180-2\\times 64=52$로 구해도 인정한다.",
            error:
              "$b-x$ 대신 $b+x$로 쓰거나 $\\angle \\mathrm{ABC}$를 $x^\\circ$로 착각하는 오류",
          },
          {
            full: "해가 하나뿐인 이유와 점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 놓이는 조건, 밑각이 정수임을 검산한다. ($2$점)",
            partial:
              "밑각이 정수임이나 각의 합 검산 중 하나만 확인한다. ($1$점)",
            alternative:
              "세 각 $64^\\circ$, $64^\\circ$, $52^\\circ$의 합이 $180^\\circ$임을 확인하는 방식도 인정한다.",
            error: "검산 없이 답만 쓰거나 해가 하나뿐인 이유를 쓰지 않는 오류",
          },
        ],
      },
      {
        values: [15],
        answer: ["50"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$이므로 두 밑각은 같다. 이 크기를 $b^\\circ$라 하면 $x+2b=180$이므로 $b=\\frac{180-x}{2}$이다.",
          "삼각형 $\\mathrm{BCD}$에서 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{BC}}$이므로 $\\angle \\mathrm{BDC}=\\angle \\mathrm{C}=b^\\circ$이다. 그러므로 $\\angle \\mathrm{DBC}=180^\\circ-2b^\\circ=x^\\circ$이다.",
          "점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$이다. 즉 $b=15+x$이고 $b=\\frac{180-x}{2}$를 넣으면 $180-x=30+2x$이므로 $3x=150$, $x=50$이다.",
          "후보의 완전성: 변 $\\overline{\\mathrm{AC}}$ 위에서 $\\overline{\\mathrm{BC}}$와 같은 거리의 점은 $\\mathrm{C}$와 $\\mathrm{D}$뿐이고 $\\mathrm{D}$는 $\\mathrm{C}$가 아니다. 식이 일차식이므로 가능한 값은 $50$ 하나이다.",
          "검산: $x=50$이면 밑각은 $65^\\circ$로 정수이다. 삼각형 $\\mathrm{BCD}$의 세 각은 $65^\\circ$, $65^\\circ$, $50^\\circ$로 합이 $180^\\circ$이고, $\\angle \\mathrm{ABD}=65^\\circ-50^\\circ=15^\\circ$로 조건과 일치한다.",
        ],
        methods: [
          {
            full: "밑각을 $b$로 두고 $b=\\frac{180-x}{2}$를 구하며, $\\angle \\mathrm{DBC}=x^\\circ$임을 이등변삼각형 $\\mathrm{BCD}$의 성질로 보인다. ($2$점)",
            partial:
              "밑각의 표현과 $\\angle \\mathrm{DBC}=x^\\circ$ 중 하나만 옳게 구한다. ($1$점)",
            alternative:
              "$x=180-2b$로 쓰고 $\\angle \\mathrm{DBC}=180-2b$임을 이용해도 인정한다.",
            error:
              "$\\angle \\mathrm{BDC}$를 $x^\\circ$로 보거나 $\\angle \\mathrm{DBC}=\\angle \\mathrm{ABD}$라 가정하는 오류",
          },
          {
            full: "$\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$로 식을 세우고 풀어 $x=50$을 얻는다. ($2$점)",
            partial: "식은 옳게 세웠으나 계산 실수로 값이 틀리다. ($1$점)",
            alternative:
              "$b-(180-2b)=15$를 풀어 $b=65$를 얻고 $x=180-2\\times 65=50$으로 구해도 인정한다.",
            error:
              "$b-x$ 대신 $b+x$로 쓰거나 $\\angle \\mathrm{ABC}$를 $x^\\circ$로 착각하는 오류",
          },
          {
            full: "해가 하나뿐인 이유와 점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 놓이는 조건, 밑각이 정수임을 검산한다. ($2$점)",
            partial:
              "밑각이 정수임이나 각의 합 검산 중 하나만 확인한다. ($1$점)",
            alternative:
              "세 각 $65^\\circ$, $65^\\circ$, $50^\\circ$의 합이 $180^\\circ$임을 확인하는 방식도 인정한다.",
            error: "검산 없이 답만 쓰거나 해가 하나뿐인 이유를 쓰지 않는 오류",
          },
        ],
      },
      {
        values: [18],
        answer: ["48"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$이므로 두 밑각은 같다. 이 크기를 $b^\\circ$라 하면 $x+2b=180$이므로 $b=\\frac{180-x}{2}$이다.",
          "삼각형 $\\mathrm{BCD}$에서 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{BC}}$이므로 $\\angle \\mathrm{BDC}=\\angle \\mathrm{C}=b^\\circ$이다. 그러므로 $\\angle \\mathrm{DBC}=180^\\circ-2b^\\circ=x^\\circ$이다.",
          "점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$이다. 즉 $b=18+x$이고 $b=\\frac{180-x}{2}$를 넣으면 $180-x=36+2x$이므로 $3x=144$, $x=48$이다.",
          "후보의 완전성: 변 $\\overline{\\mathrm{AC}}$ 위에서 $\\overline{\\mathrm{BC}}$와 같은 거리의 점은 $\\mathrm{C}$와 $\\mathrm{D}$뿐이고 $\\mathrm{D}$는 $\\mathrm{C}$가 아니다. 식이 일차식이므로 가능한 값은 $48$ 하나이다.",
          "검산: $x=48$이면 밑각은 $66^\\circ$로 정수이다. 삼각형 $\\mathrm{BCD}$의 세 각은 $66^\\circ$, $66^\\circ$, $48^\\circ$로 합이 $180^\\circ$이고, $\\angle \\mathrm{ABD}=66^\\circ-48^\\circ=18^\\circ$로 조건과 일치한다.",
        ],
        methods: [
          {
            full: "밑각을 $b$로 두고 $b=\\frac{180-x}{2}$를 구하며, $\\angle \\mathrm{DBC}=x^\\circ$임을 이등변삼각형 $\\mathrm{BCD}$의 성질로 보인다. ($2$점)",
            partial:
              "밑각의 표현과 $\\angle \\mathrm{DBC}=x^\\circ$ 중 하나만 옳게 구한다. ($1$점)",
            alternative:
              "$x=180-2b$로 쓰고 $\\angle \\mathrm{DBC}=180-2b$임을 이용해도 인정한다.",
            error:
              "$\\angle \\mathrm{BDC}$를 $x^\\circ$로 보거나 $\\angle \\mathrm{DBC}=\\angle \\mathrm{ABD}$라 가정하는 오류",
          },
          {
            full: "$\\angle \\mathrm{ABC}=\\angle \\mathrm{ABD}+\\angle \\mathrm{DBC}$로 식을 세우고 풀어 $x=48$을 얻는다. ($2$점)",
            partial: "식은 옳게 세웠으나 계산 실수로 값이 틀리다. ($1$점)",
            alternative:
              "$b-(180-2b)=18$을 풀어 $b=66$을 얻고 $x=180-2\\times 66=48$로 구해도 인정한다.",
            error:
              "$b-x$ 대신 $b+x$로 쓰거나 $\\angle \\mathrm{ABC}$를 $x^\\circ$로 착각하는 오류",
          },
          {
            full: "해가 하나뿐인 이유와 점 $\\mathrm{D}$가 변 $\\overline{\\mathrm{AC}}$ 위에 놓이는 조건, 밑각이 정수임을 검산한다. ($2$점)",
            partial:
              "밑각이 정수임이나 각의 합 검산 중 하나만 확인한다. ($1$점)",
            alternative:
              "세 각 $66^\\circ$, $66^\\circ$, $48^\\circ$의 합이 $180^\\circ$임을 확인하는 방식도 인정한다.",
            error: "검산 없이 답만 쓰거나 해가 하나뿐인 이유를 쓰지 않는 오류",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20502-formula-a1e5a93972e2",
    grade: "중2",
    section: "직각삼각형의 합동",
    difficulty: "심화중",
    title: "각의 이등분선 위의 점과 같은 거리의 두 점의 위치 복원 및 최댓값",
    insight:
      "이등분선 위의 점에서 두 변까지의 거리가 같음(RHA 합동)과, PA=PB에서 RHS 합동으로 두 선분 DA, EB의 길이가 같음을 이끄는 것이 서로 독립적인 두 판단이다. 이어서 두 점이 D, E에 대해 같은 쪽에 있는지 반대쪽에 있는지 나누어 a+b=$2$t 조건을 복원해야 한다. 마지막으로 서로소 조건과 길이 제한을 함께 만족하는 후보 중에서 b-a의 최댓값을 구해야 하므로 후보를 빠짐없이 검토해야 한다.",
    prerequisites: ["m2-05-01-c10", "m1-01-03-c2"],
    template:
      "$\\angle \\mathrm{XOY}$의 이등분선 위에 점 $\\mathrm{P}$가 있다. $\\mathrm{P}$에서 반직선 $\\overrightarrow{\\mathrm{OX}}$, $\\overrightarrow{\\mathrm{OY}}$에 내린 수선의 발을 각각 $\\mathrm{D}$, $\\mathrm{E}$라 하고 $\\overline{\\mathrm{OD}}=[[t]]$이다. 점 $\\mathrm{A}$는 반직선 $\\overrightarrow{\\mathrm{OX}}$ 위에, 점 $\\mathrm{B}$는 반직선 $\\overrightarrow{\\mathrm{OY}}$ 위에 있고, 두 길이 $\\overline{\\mathrm{OA}}=a$, $\\overline{\\mathrm{OB}}=b$는 $1\\le a<b\\le [[n]]$인 서로소인 자연수이다. $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{PB}}$일 때, $b-a$의 최댓값을 구하고 그 근거를 서술하시오. (단, 점 $\\mathrm{A}$, $\\mathrm{B}$는 $\\mathrm{D}$, $\\mathrm{E}$와 일치할 수도 있다.)",
    parameters: ["t", "n"],
    domains: [
      { name: "a", low: ["int", "1"], high: ["int", "40"] },
      { name: "b", low: ["int", "1"], high: ["int", "40"] },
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
        ["<="],
        [
          ["var", "b"],
          ["var", "n"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "+", ["var", "a"], ["var", "b"]],
          ["arithmetic", "*", ["int", "2"], ["var", "t"]],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "call",
            "gcd",
            [
              ["var", "a"],
              ["var", "b"],
            ],
          ],
          ["int", "1"],
        ],
      ],
    ],
    score: ["arithmetic", "-", ["var", "b"], ["var", "a"]],
    reduction: "max",
    editions: [
      {
        values: [10, 15],
        answer: ["6"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{P}$가 $\\angle \\mathrm{XOY}$의 이등분선 위에 있으므로 $\\triangle \\mathrm{POD}$와 $\\triangle \\mathrm{POE}$는 빗변 $\\overline{\\mathrm{OP}}$가 공통이고 한 예각의 크기가 같은 직각삼각형이다. 따라서 RHA 합동이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$, $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=10$이다.",
          "$\\triangle \\mathrm{PDA}$와 $\\triangle \\mathrm{PEB}$는 빗변의 길이가 $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{PB}}$로 같고 다른 한 변도 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$로 같은 직각삼각형이므로 RHS 합동이다. 그러므로 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$이다. 점 $\\mathrm{A}$가 $\\mathrm{D}$와 일치하는 경우에도 같은 길이가 $0$이 되어 이 식에 포함된다.",
          "$\\overline{\\mathrm{DA}}=|a-10|$, $\\overline{\\mathrm{EB}}=|b-10|$이므로 $|a-10|=|b-10|$이다. $a<b$이므로 $a$와 $b$가 같을 수는 없고, 두 수는 $10$에서 같은 거리만큼 반대쪽에 있어야 한다. 따라서 $a+b=20$이다.",
          "$b\\le 15$이므로 $a=20-b\\ge 5$이고 $a<b$에서 $a<10$이다. $a$와 $b=20-a$가 서로소이려면 $a$와 $20$의 공약수가 $1$뿐이어야 한다. $b-a=20-2a$이므로 $a$가 작을수록 크다. $a=5$는 $b=15$이고 공약수가 $5$이므로 안 된다. $a=6$은 $b=14$이고 공약수가 $2$이므로 안 된다. $a=7$은 $b=13$이고 두 수의 공약수가 $1$뿐이다.",
          "검산하면 $7+13=20$이고 $1\\le 7<13\\le 15$이며 두 수는 서로소이다. 두 점은 $\\mathrm{D}$, $\\mathrm{E}$에서 각각 $3$만큼 떨어져 있어 조건을 만족한다. 따라서 $b-a$의 최댓값은 $6$이다.",
        ],
        methods: [
          {
            full: "[$2$점] $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$와 $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=10$을 합동 조건(RHA)과 함께 쓰고, RHS 합동으로 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$를 보인다.",
            partial:
              "[$1$점] 두 합동 중 하나만 근거와 함께 쓰거나, 결과만 쓰고 합동 조건이 빠진 경우",
            alternative:
              "점 $\\mathrm{P}$에서 두 변까지의 거리가 같다는 각의 이등분선 성질을 근거로 써도 인정한다. 좌표나 피타고라스 정리로 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$를 구해도 만점이다.",
            error:
              "직각삼각형 합동 조건에서 빗변이 같다는 사실만으로 합동이라고 하거나 합동 조건을 쓰지 않는 오류",
          },
          {
            full: "[$2$점] $|a-10|=|b-10|$에서 $a<b$이므로 $a+b=20$을 얻는다.",
            partial:
              "[$1$점] $a-10=b-10$으로 두어 $a=b$로 잘못 가지 않고 식은 세웠으나 $a<b$ 판단이 빠진 경우",
            alternative:
              "수직선에서 $10$을 기준으로 두 수가 대칭이라고 설명해도 인정한다.",
            error: "절댓값의 두 경우를 나누지 않고 $a=b$로 결론 내는 오류",
          },
          {
            full: "[$2$점] $a\\ge 5$, $a<10$이라는 범위와 서로소 조건으로 $a=5$, $6$을 제외하고 $a=7$, $b=13$을 찾는다.",
            partial:
              "[$1$점] 답은 맞지만 $a=5$ 또는 $a=6$을 제외한 이유가 빠진 경우, 또는 범위는 구했으나 서로소 검사가 불완전한 경우",
            alternative:
              "$b$를 $15$부터 줄여 가며 $b=15$, $14$, $13$을 차례로 검사하는 풀이도 인정한다.",
            error:
              "$b=15$를 포함하지 않아 $a=5$를 검사하지 않거나, $a=5$, $b=15$를 서로소로 보는 오류",
          },
        ],
      },
      {
        values: [12, 20],
        answer: ["14"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "점 $\\mathrm{P}$가 각의 이등분선 위에 있으므로 $\\triangle \\mathrm{POD}$와 $\\triangle \\mathrm{POE}$는 빗변이 공통이고 한 예각이 같은 직각삼각형이다. 따라서 RHA 합동이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$, $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=12$이다.",
          "$\\triangle \\mathrm{PDA}$와 $\\triangle \\mathrm{PEB}$는 빗변 $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{PB}}$이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$인 직각삼각형이므로 RHS 합동이다. 그러므로 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$이고, 점 $\\mathrm{A}$, $\\mathrm{B}$가 $\\mathrm{D}$, $\\mathrm{E}$와 일치하는 경우도 길이 $0$으로 포함된다.",
          "$|a-12|=|b-12|$이고 $a<b$이므로 두 수는 $12$를 기준으로 반대쪽에 있다. 따라서 $a+b=24$이다.",
          "$b\\le 20$이므로 $a\\ge 4$이다. $b-a=24-2a$이므로 $a$가 작을수록 크다. $a=4$이면 $b=20$이고 공약수가 $4$이므로 서로소가 아니다. $a=5$이면 $b=19$이고 두 수의 공약수는 $1$뿐이다.",
          "검산하면 $5+19=24$이고 $1\\le 5<19\\le 20$이며 두 수는 서로소이다. 두 점은 $\\mathrm{D}$, $\\mathrm{E}$에서 각각 $7$만큼 떨어져 있다. 따라서 $b-a$의 최댓값은 $14$이다.",
        ],
        methods: [
          {
            full: "[$2$점] $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=12$와 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$를 두 번의 직각삼각형 합동(RHA, RHS)으로 보인다.",
            partial:
              "[$1$점] 한 번의 합동만 근거를 갖추었거나, 합동 조건 설명이 불완전한 경우",
            alternative:
              "각의 이등분선 위의 점에서 두 변까지의 거리가 같다는 성질을 인용해도 인정한다.",
            error:
              "$\\overline{\\mathrm{OA}}=\\overline{\\mathrm{OB}}$를 바로 가정하는 오류",
          },
          {
            full: "[$2$점] $|a-12|=|b-12|$와 $a<b$에서 $a+b=24$를 얻는다.",
            partial:
              "[$1$점] 절댓값 식은 세웠으나 $a+b=24$ 도출이 빠졌거나 부호 판단 설명이 없는 경우",
            alternative:
              "수직선에서 $12$를 중점으로 하는 대칭으로 설명해도 인정한다.",
            error: "$a+b=12$ 또는 $b-a=12$처럼 기준값과 합을 혼동하는 오류",
          },
          {
            full: "[$2$점] $a\\ge 4$를 구하고 $a=4$를 서로소가 아니라는 이유로 제외한 뒤 $a=5$, $b=19$를 찾는다.",
            partial:
              "[$1$점] $a=5$를 답으로 썼으나 $a=4$를 제외한 이유가 빠진 경우",
            alternative: "$b=20$, $19$ 순으로 검사하는 풀이도 인정한다.",
            error: "상한 $b\\le 20$의 등호를 놓쳐 $a=4$를 검사하지 않는 오류",
          },
        ],
      },
      {
        values: [15, 22],
        answer: ["8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{P}$가 각의 이등분선 위에 있으므로 $\\triangle \\mathrm{POD}$와 $\\triangle \\mathrm{POE}$는 빗변이 공통이고 한 예각이 같은 직각삼각형이다. 따라서 RHA 합동이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$, $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=15$이다.",
          "$\\triangle \\mathrm{PDA}$와 $\\triangle \\mathrm{PEB}$는 빗변 $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{PB}}$이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$인 직각삼각형이므로 RHS 합동이다. 그러므로 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$이고, 일치하는 경우도 길이 $0$으로 포함된다.",
          "$|a-15|=|b-15|$이고 $a<b$이므로 두 수는 $15$를 기준으로 반대쪽에 있다. 따라서 $a+b=30$이다.",
          "$b\\le 22$이므로 $a\\ge 8$이다. $b-a=30-2a$이므로 $a$가 작을수록 크다. $a=8$은 $b=22$이고 공약수가 $2$이므로 안 된다. $a=9$는 $b=21$이고 공약수가 $3$이므로 안 된다. $a=10$은 $b=20$이고 공약수가 $10$이므로 안 된다. $a=11$은 $b=19$이고 두 수의 공약수가 $1$뿐이다.",
          "검산하면 $11+19=30$이고 $1\\le 11<19\\le 22$이며 두 수는 서로소이다. 두 점은 $\\mathrm{D}$, $\\mathrm{E}$에서 각각 $4$만큼 떨어져 있다. 따라서 $b-a$의 최댓값은 $8$이다.",
        ],
        methods: [
          {
            full: "[$2$점] $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=15$와 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$를 직각삼각형 합동 조건과 함께 보인다.",
            partial: "[$1$점] 하나만 보였거나 합동 조건 서술이 빠진 경우",
            alternative:
              "각의 이등분선 위의 점에서 두 변까지 거리가 같다는 성질을 인용해도 인정한다.",
            error: "RHS와 RHA 조건을 혼동하거나 대응하는 변을 잘못 짝짓는 오류",
          },
          {
            full: "[$2$점] $|a-15|=|b-15|$와 $a<b$에서 $a+b=30$을 얻는다.",
            partial:
              "[$1$점] 식은 세웠으나 두 수가 $15$의 반대쪽에 있다는 판단이 빠진 경우",
            alternative: "$15$를 중점으로 하는 대칭 설명도 인정한다.",
            error: "$a=b$로 결론 내거나 합을 $15$로 쓰는 오류",
          },
          {
            full: "[$2$점] $a\\ge 8$을 구하고 $a=8$, $9$, $10$을 서로소가 아니라는 이유로 모두 제외한 뒤 $a=11$, $b=19$를 찾는다.",
            partial:
              "[$1$점] 답은 맞지만 제외한 후보 중 하나 이상의 이유가 빠진 경우",
            alternative:
              "$b=22$, $21$, $20$, $19$ 순으로 검사하는 풀이도 인정한다.",
            error: "$a=10$, $b=20$ 같은 후보를 검사하지 않고 지나치는 오류",
          },
        ],
      },
      {
        values: [14, 22],
        answer: ["10"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "점 $\\mathrm{P}$가 각의 이등분선 위에 있으므로 $\\triangle \\mathrm{POD}$와 $\\triangle \\mathrm{POE}$는 빗변이 공통이고 한 예각이 같은 직각삼각형이다. 따라서 RHA 합동이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$, $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=14$이다.",
          "$\\triangle \\mathrm{PDA}$와 $\\triangle \\mathrm{PEB}$는 빗변 $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{PB}}$이고 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{PE}}$인 직각삼각형이므로 RHS 합동이다. 그러므로 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$이고, 일치하는 경우도 길이 $0$으로 포함된다.",
          "$|a-14|=|b-14|$이고 $a<b$이므로 두 수는 $14$를 기준으로 반대쪽에 있다. 따라서 $a+b=28$이다.",
          "$b\\le 22$이므로 $a\\ge 6$이다. $b-a=28-2a$이므로 $a$가 작을수록 크다. $a=6$은 $b=22$이고 공약수가 $2$이므로 안 된다. $a=7$은 $b=21$이고 공약수가 $7$이므로 안 된다. $a=8$은 $b=20$이고 공약수가 $4$이므로 안 된다. $a=9$는 $b=19$이고 두 수의 공약수가 $1$뿐이다.",
          "검산하면 $9+19=28$이고 $1\\le 9<19\\le 22$이며 두 수는 서로소이다. 두 점은 $\\mathrm{D}$, $\\mathrm{E}$에서 각각 $5$만큼 떨어져 있다. 따라서 $b-a$의 최댓값은 $10$이다.",
        ],
        methods: [
          {
            full: "[$2$점] $\\overline{\\mathrm{OE}}=\\overline{\\mathrm{OD}}=14$와 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{EB}}$를 직각삼각형 합동 조건과 함께 보인다.",
            partial: "[$1$점] 하나만 보였거나 합동 조건 서술이 빠진 경우",
            alternative:
              "각의 이등분선 위의 점에서 두 변까지 거리가 같다는 성질을 인용해도 인정한다.",
            error:
              "합동인 삼각형의 대응변을 잘못 짝지어 $\\overline{\\mathrm{DA}}=\\overline{\\mathrm{PE}}$처럼 쓰는 오류",
          },
          {
            full: "[$2$점] $|a-14|=|b-14|$와 $a<b$에서 $a+b=28$을 얻는다.",
            partial: "[$1$점] 식은 세웠으나 $a+b=28$ 도출 과정이 빠진 경우",
            alternative: "$14$를 중점으로 하는 대칭 설명도 인정한다.",
            error: "$a=b$로 결론 내거나 합을 $14$로 쓰는 오류",
          },
          {
            full: "[$2$점] $a\\ge 6$을 구하고 $a=6$, $7$, $8$을 서로소가 아니라는 이유로 모두 제외한 뒤 $a=9$, $b=19$를 찾는다.",
            partial:
              "[$1$점] 답은 맞지만 제외한 후보 중 하나 이상의 이유가 빠진 경우",
            alternative:
              "$b=22$, $21$, $20$, $19$ 순으로 검사하는 풀이도 인정한다.",
            error:
              "$a=7$, $b=21$에서 $7$이 소수라는 이유로 서로소라고 판단하는 오류",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20507-formula-a05b8ce59484",
    grade: "중2",
    section: "직사각형, 마름모, 정사각형",
    difficulty: "심화상",
    title:
      "둘레가 같은 직사각형과 마름모의 넓이 일치에서 가능한 변의 길이 결정",
    insight:
      "직사각형의 두 변의 합이 마름모 한 변의 두 배라는 조건으로 둘레 조건을 바꿔 쓰고, 평행사변형의 넓이를 밑변과 높이의 곱으로 놓은 뒤, 높이가 정수이면서 한 변의 길이보다 작다는 두 조건을 함께 만족하는 경우를 빠짐없이 찾아야 한다. 정사각형인 경우를 제외하는 판단과 후보의 완전성 확인이 필요하다.",
    prerequisites: ["m2-05-06-c8"],
    template:
      "한 변의 길이가 $[[s]]$인 마름모의 둘레와 같은 둘레를 가진 직사각형이 있다. 이 직사각형의 가로와 세로의 길이는 모두 자연수이고, 짧은 변(또는 두 변이 같을 때는 한 변)의 길이를 $x$라 하자. 이 마름모는 정사각형이 아니고, 한 변을 밑변으로 할 때의 높이 $h$가 자연수이다. 마름모와 직사각형의 넓이가 같을 때 가능한 $x$의 값을 모두 구하시오. 답의 근거도 서술하시오.",
    parameters: ["s"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "s"], ["int", "1"]],
      },
      {
        name: "h",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "s"], ["int", "1"]],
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
            ["var", "x"],
            [
              "arithmetic",
              "-",
              ["arithmetic", "*", ["int", "2"], ["var", "s"]],
              ["var", "x"],
            ],
          ],
          ["arithmetic", "*", ["var", "s"], ["var", "h"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [12],
        answer: ["6"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "마름모의 둘레는 $48$이므로 직사각형의 이웃한 두 변의 합은 $24$이다. 짧은 변을 $x$라 하면 다른 변은 $24-x$이고, $x$는 자연수이며 짧은 변이므로 $1$ 이상 $12$ 이하이다. 두 변이 같은 경우인 $12$도 후보에 포함된다.",
          "마름모의 넓이는 밑변 $12$와 높이 $h$의 곱이므로 $12h$이다. 직사각형의 넓이는 $x(24-x)$이므로 넓이 조건은 $12h=x(24-x)$이다.",
          "우변을 $24x-x^2$으로 바꾼다. $24x$는 $12$의 배수이므로 $12h$가 $12$의 배수이려면 $x^2$도 $12$의 배수여야 한다. $12=2^2\\times3$이므로 $x$는 $2$의 배수이면서 $3$의 배수이다. 따라서 $x$는 $6$의 배수이다.",
          "$1$ 이상 $12$ 이하의 $6$의 배수는 $6$과 $12$뿐이다. $x$가 $12$이면 직사각형이 정사각형이 되고 넓이는 $144$이다. 이때 마름모의 높이가 변의 길이 $12$와 같아야 하므로 마름모가 정사각형이 되어 조건에 어긋난다. 따라서 $x=12$는 제외한다.",
          "검산하면 $x=6$일 때 직사각형의 넓이는 $6\\times18=108$이고 $h=108\\div12=9$이다. $h$는 자연수이고 $12$보다 작아 마름모가 정사각형이 아니다. 따라서 가능한 $x$의 값은 $6$뿐이다.",
        ],
        methods: [
          {
            full: "둘레 조건으로 직사각형의 두 변을 $x$와 $24-x$로 놓고 $1\\le x\\le12$를 쓴다. 넓이 조건 $12h=x(24-x)$를 세운다. ($2$점)",
            partial:
              "두 변의 합 $24$ 또는 넓이 식 중 하나만 옳게 쓰거나, $x$의 범위가 틀리거나 빠진다. ($1$점)",
            alternative:
              "$x$의 값을 $1$부터 $12$까지 하나씩 넣어 넓이 $x(24-x)$를 구하는 방식으로 시작해도 같은 점수를 준다.",
            error:
              "마름모의 넓이를 변의 곱 $12\\times12$로 계산하거나 직사각형의 변의 합을 $48$로 잡는다.",
          },
          {
            full: "$12$가 $x^2$을 나눠야 함을 보이고 $x$가 $6$의 배수임을 이끈다. 범위 안의 후보 $6$, $12$를 모두 찾는다. ($2$점)",
            partial:
              "후보를 일부만 찾거나, $6$의 배수라는 결론만 쓰고 근거가 없다. ($1$점)",
            alternative:
              "$x$를 $1$부터 $12$까지 모두 넣어 $x(24-x)$가 $12$의 배수인지 직접 확인해 후보 $6$, $12$를 찾아도 만점이다.",
            error:
              "$x(24-x)$가 $12$의 배수라는 조건에서 $x$ 또는 $24-x$ 중 하나만 $12$의 배수라고 단정한다.",
          },
          {
            full: "$x=12$는 정사각형이 되어 제외하고 $x=6$에서 $h=9$를 확인한다. $h$가 자연수이고 $12$보다 작음을 검산한다. ($2$점)",
            partial:
              "$x=12$를 제외하는 이유와 $x=6$의 검산 중 하나만 한다. ($1$점)",
            alternative:
              "$x=12$일 때 $h=12$가 되어 마름모가 정사각형이 되므로 제외한다는 서술로 대신해도 같은 점수를 준다.",
            error: "$x=12$를 제외하지 않고 답에 $12$를 포함한다.",
          },
        ],
      },
      {
        values: [18],
        answer: ["6", "12"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "마름모의 둘레는 $72$이므로 직사각형의 이웃한 두 변의 합은 $36$이다. 짧은 변을 $x$라 하면 다른 변은 $36-x$이고, $x$는 $1$ 이상 $18$ 이하의 자연수이다. 두 변이 같은 경우인 $18$도 후보에 포함된다.",
          "마름모의 넓이는 $18h$이고 직사각형의 넓이는 $x(36-x)$이므로 $18h=x(36-x)$이다.",
          "우변을 $36x-x^2$으로 바꾼다. $36x$는 $18$의 배수이므로 $x^2$도 $18$의 배수여야 한다. $18=2\\times3^2$이므로 $x$는 $2$의 배수이면서 $3$의 배수이다. 따라서 $x$는 $6$의 배수이다.",
          "$1$ 이상 $18$ 이하의 $6$의 배수는 $6$, $12$, $18$이다. $x$가 $18$이면 마름모의 높이가 변의 길이 $18$과 같아야 하므로 마름모가 정사각형이 되어 제외한다.",
          "검산하면 $x=6$일 때 넓이는 $6\\times30=180$이고 $h=10$이다. $x=12$일 때 넓이는 $12\\times24=288$이고 $h=16$이다. 두 값 모두 자연수이고 $18$보다 작다. 따라서 가능한 $x$의 값은 $6$, $12$이다.",
        ],
        methods: [
          {
            full: "두 변을 $x$와 $36-x$로 놓고 $1\\le x\\le18$을 쓴다. 넓이 조건 $18h=x(36-x)$를 세운다. ($2$점)",
            partial:
              "두 변의 합 $36$ 또는 넓이 식 중 하나만 옳게 쓰거나 $x$의 범위가 틀리거나 빠진다. ($1$점)",
            alternative:
              "$x$에 $1$부터 $18$까지의 값을 넣어 넓이를 구하는 방식으로 시작해도 같은 점수를 준다.",
            error:
              "마름모의 둘레를 $18\\times2$로 계산하거나 직사각형의 변의 합을 $72$로 잡는다.",
          },
          {
            full: "$18$이 $x^2$을 나눠야 함을 보이고 $x$가 $6$의 배수임을 이끈다. 범위 안의 후보 $6$, $12$, $18$을 모두 찾는다. ($2$점)",
            partial: "후보를 일부만 찾거나 근거 없이 결론만 쓴다. ($1$점)",
            alternative:
              "가능한 $x$를 모두 대입해 $x(36-x)$가 $18$의 배수인지 직접 확인해도 만점이다.",
            error: "$x$가 $18$의 약수이거나 $9$의 배수라고 오해한다.",
          },
          {
            full: "$x=18$은 정사각형이 되어 제외하고 $x=6$, $12$에서 $h=10$, $16$을 확인한다. 두 값이 자연수이고 $18$보다 작음을 보인다. ($2$점)",
            partial: "$x=18$을 제외하는 이유와 검산 중 하나만 한다. ($1$점)",
            alternative:
              "$x=18$이면 높이가 $18$이 되어 마름모가 정사각형이 된다는 서술로 대신해도 같은 점수를 준다.",
            error: "$x=18$을 제외하지 않거나 $x=12$를 빠뜨린다.",
          },
        ],
      },
      {
        values: [20],
        answer: ["10"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "마름모의 둘레는 $80$이므로 직사각형의 이웃한 두 변의 합은 $40$이다. 짧은 변을 $x$라 하면 다른 변은 $40-x$이고, $x$는 $1$ 이상 $20$ 이하의 자연수이다. 두 변이 같은 경우인 $20$도 후보에 포함된다.",
          "마름모의 넓이는 $20h$이고 직사각형의 넓이는 $x(40-x)$이므로 $20h=x(40-x)$이다.",
          "우변을 $40x-x^2$으로 바꾼다. $40x$는 $20$의 배수이므로 $x^2$도 $20$의 배수여야 한다. $20=2^2\\times5$이므로 $x$는 $2$의 배수이면서 $5$의 배수이다. 따라서 $x$는 $10$의 배수이다.",
          "$1$ 이상 $20$ 이하의 $10$의 배수는 $10$과 $20$이다. $x$가 $20$이면 마름모의 높이가 변의 길이 $20$과 같아야 하므로 마름모가 정사각형이 되어 제외한다.",
          "검산하면 $x=10$일 때 직사각형의 넓이는 $10\\times30=300$이고 $h=300\\div20=15$이다. $h$는 자연수이고 $20$보다 작다. 따라서 가능한 $x$의 값은 $10$뿐이다.",
        ],
        methods: [
          {
            full: "두 변을 $x$와 $40-x$로 놓고 $1\\le x\\le20$을 쓴다. 넓이 조건 $20h=x(40-x)$를 세운다. ($2$점)",
            partial:
              "두 변의 합 $40$ 또는 넓이 식 중 하나만 옳게 쓰거나 $x$의 범위가 틀리거나 빠진다. ($1$점)",
            alternative:
              "$x$에 $1$부터 $20$까지의 값을 넣어 넓이를 구하는 방식으로 시작해도 같은 점수를 준다.",
            error:
              "직사각형의 변의 합을 $80$으로 잡거나 마름모의 넓이를 $20\\times20$으로 계산한다.",
          },
          {
            full: "$20$이 $x^2$을 나눠야 함을 보이고 $x$가 $10$의 배수임을 이끈다. 범위 안의 후보 $10$, $20$을 모두 찾는다. ($2$점)",
            partial: "후보를 일부만 찾거나 근거 없이 결론만 쓴다. ($1$점)",
            alternative:
              "가능한 $x$를 모두 대입해 $x(40-x)$가 $20$의 배수인지 직접 확인해도 만점이다.",
            error:
              "$x^2$이 $20$의 배수이면 $x$가 $20$의 약수라고 생각해 $2$, $4$, $5$ 등을 후보에 넣는다.",
          },
          {
            full: "$x=20$은 정사각형이 되어 제외하고 $x=10$에서 $h=15$를 확인한다. $h$가 자연수이고 $20$보다 작음을 보인다. ($2$점)",
            partial:
              "$x=20$을 제외하는 이유와 $x=10$의 검산 중 하나만 한다. ($1$점)",
            alternative:
              "$x=20$이면 높이가 $20$이 되어 마름모가 정사각형이 된다는 서술로 대신해도 같은 점수를 준다.",
            error: "$x=20$을 제외하지 않고 답에 $20$을 포함한다.",
          },
        ],
      },
      {
        values: [36],
        answer: ["6", "12", "18", "24", "30"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "마름모의 둘레는 $144$이므로 직사각형의 이웃한 두 변의 합은 $72$이다. 짧은 변을 $x$라 하면 다른 변은 $72-x$이고, $x$는 $1$ 이상 $36$ 이하의 자연수이다. 두 변이 같은 경우인 $36$도 후보에 포함된다.",
          "마름모의 넓이는 $36h$이고 직사각형의 넓이는 $x(72-x)$이므로 $36h=x(72-x)$이다.",
          "우변을 $72x-x^2$으로 바꾼다. $72x$는 $36$의 배수이므로 $x^2$도 $36$의 배수여야 한다. $36=6^2$이므로 $x$는 $6$의 배수이다.",
          "$1$ 이상 $36$ 이하의 $6$의 배수는 $6$, $12$, $18$, $24$, $30$, $36$이다. $x$가 $36$이면 마름모의 높이가 변의 길이 $36$과 같아야 하므로 마름모가 정사각형이 되어 제외한다.",
          "검산하면 $x=6$, $12$, $18$, $24$, $30$일 때 직사각형의 넓이는 각각 $396$, $720$, $972$, $1152$, $1260$이다. 이를 $36$으로 나눈 $h$는 $11$, $20$, $27$, $32$, $35$로 모두 자연수이고 $36$보다 작다. 따라서 가능한 $x$의 값은 $6$, $12$, $18$, $24$, $30$이다.",
        ],
        methods: [
          {
            full: "두 변을 $x$와 $72-x$로 놓고 $1\\le x\\le36$을 쓴다. 넓이 조건 $36h=x(72-x)$를 세운다. ($2$점)",
            partial:
              "두 변의 합 $72$ 또는 넓이 식 중 하나만 옳게 쓰거나 $x$의 범위가 틀리거나 빠진다. ($1$점)",
            alternative:
              "$x$에 값을 넣어 넓이를 구하는 방식으로 시작해도 같은 점수를 준다.",
            error:
              "직사각형의 변의 합을 $144$로 잡거나 마름모의 넓이를 $36\\times36$으로 계산한다.",
          },
          {
            full: "$36$이 $x^2$을 나눠야 함을 보이고 $x$가 $6$의 배수임을 이끈다. 범위 안의 후보 $6$, $12$, $18$, $24$, $30$, $36$을 모두 찾는다. ($2$점)",
            partial: "후보를 일부만 찾거나 근거 없이 결론만 쓴다. ($1$점)",
            alternative:
              "$x^2$이 $36$의 배수이면 $x$가 $6$의 배수라는 사실을 소인수분해로 설명해도 만점이다.",
            error:
              "$x$가 $36$의 약수 전체라고 오해해 $4$, $9$ 등을 후보에 넣거나 $6$의 배수 중 일부를 빠뜨린다.",
          },
          {
            full: "$x=36$은 정사각형이 되어 제외하고 나머지 다섯 값에서 $h=11$, $20$, $27$, $32$, $35$를 확인한다. 모두 자연수이고 $36$보다 작음을 보인다. ($2$점)",
            partial:
              "$x=36$을 제외하는 이유와 검산 중 하나만 하거나 검산 값 중 일부가 틀린다. ($1$점)",
            alternative:
              "$x=36$이면 높이가 $36$이 되어 마름모가 정사각형이 된다는 서술로 대신해도 같은 점수를 준다.",
            error: "$x=36$을 제외하지 않고 답에 $36$을 포함한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20508-formula-f8e03d4fb650",
    grade: "중2",
    section: "등변사다리꼴, 여러 가지 사각형",
    difficulty: "심화중",
    title: "대각선이 수직인 사각형의 중점 사각형으로 두 대각선 길이 복원하기",
    insight:
      "중점을 이은 사각형이 직사각형이 되려면 원래 사각형의 두 대각선이 수직이어야 함을 판단해야 한다. 또 그 직사각형의 두 변이 각각 두 대각선 길이의 절반임을 읽어 내야 한다. 이 두 판단을 합쳐 둘레와 넓이에서 두 대각선 길이를 역으로 복원하고, 두 값을 모두 찾아 구분해야 한다.",
    prerequisites: ["m2-05-07-c1", "m2-05-07-c4"],
    template:
      "사각형 $\\mathrm{ABCD}$에서 두 대각선 $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BD}}$는 서로 수직이고 길이는 모두 자연수이다. 네 변 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{CD}}$, $\\overline{\\mathrm{DA}}$의 중점을 차례로 $\\mathrm{E}$, $\\mathrm{F}$, $\\mathrm{G}$, $\\mathrm{H}$라 하자. 사각형 $\\mathrm{EFGH}$의 둘레는 $[[p]]$이고 넓이는 $[[a]]$이다. 두 대각선 $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BD}}$의 길이로 가능한 값을 모두 구하고, 그 근거를 쓰시오.",
    parameters: ["p", "a"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "100"] },
      { name: "y", low: ["int", "1"], high: ["int", "100"] },
    ],
    conditions: [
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
          ["arithmetic", "*", ["var", "x"], ["var", "y"]],
          ["arithmetic", "*", ["int", "4"], ["var", "a"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [16, 15],
        answer: ["6", "10"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$에서 두 점 $\\mathrm{E}$, $\\mathrm{F}$는 변의 중점이므로 $\\overline{\\mathrm{EF}}$는 $\\overline{\\mathrm{AC}}$와 평행하고 길이는 $\\overline{\\mathrm{AC}}$의 절반이다. 삼각형 $\\mathrm{ACD}$에서도 같은 방법으로 $\\overline{\\mathrm{HG}}$가 $\\overline{\\mathrm{AC}}$와 평행하고 길이가 절반임을 얻는다. 같은 방법으로 $\\overline{\\mathrm{EH}}$와 $\\overline{\\mathrm{FG}}$는 $\\overline{\\mathrm{BD}}$와 평행하고 길이는 $\\overline{\\mathrm{BD}}$의 절반이다. 따라서 사각형 $\\mathrm{EFGH}$는 평행사변형이다.",
          "$\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BD}}$가 수직이므로 평행사변형 $\\mathrm{EFGH}$의 이웃한 두 변도 수직이다. 한 각이 $90^\\circ$인 평행사변형이므로 $\\mathrm{EFGH}$는 직사각형이고 두 변의 길이는 $\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "$\\overline{\\mathrm{AC}}=a$, $\\overline{\\mathrm{BD}}=b$로 두면 둘레는 $2\\left(\\frac{a}{2}+\\frac{b}{2}\\right)$이므로 $a+b=16$이다. 넓이는 $\\frac{a}{2}\\times\\frac{b}{2}=15$이므로 $a\\times b=60$이다.",
          "$a+b=16$이고 $a$, $b$가 자연수이므로 각각 $1$ 이상 $15$ 이하이며 양 끝값도 후보에 포함된다. 곱이 $60$인 자연수 쌍은 $1$과 $60$, $2$와 $30$, $3$과 $20$, $4$와 $15$, $5$와 $12$, $6$과 $10$이고 합은 차례로 $61$, $32$, $23$, $19$, $17$, $16$이다. 합이 $16$인 쌍은 $6$과 $10$뿐이므로 이것이 후보의 전부이다.",
          "검산하면 $6+10=16$이어서 둘레가 $16$이고 $\\frac{6}{2}\\times\\frac{10}{2}=15$이어서 넓이가 $15$이다. 대각선의 길이가 $6$, $10$이고 서로 수직인 마름모를 그리면 조건을 만족하는 사각형이 실제로 있다. 따라서 두 대각선의 길이는 $6$과 $10$이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 $\\mathrm{EFGH}$의 두 쌍의 대변이 각각 평행하고 길이가 같음을 보이고 대각선이 수직이므로 직사각형임을 밝히며 변의 길이가 대각선의 절반임을 쓴다. 이 경우 $2$점이다.",
            partial:
              "직사각형이라는 결론이나 변의 길이가 절반이라는 사실 중 하나만 근거 없이 쓰거나 평행사변형까지만 보이면 $1$점이다.",
            alternative:
              "사각형 $\\mathrm{ABCD}$의 대각선 교점을 이용해 닮음이나 합동으로 $\\mathrm{EFGH}$가 직사각형임을 보여도 같은 점수를 준다.",
            error:
              "$\\overline{\\mathrm{EF}}$의 길이를 $\\overline{\\mathrm{AC}}$와 같다고 쓰거나 직사각형 근거 없이 정사각형으로 단정한다.",
          },
          {
            full: "$a+b=16$과 $a\\times b=60$을 둘레와 넓이에서 바르게 세운다. 이 경우 $2$점이다.",
            partial:
              "둘레식과 넓이식 중 하나만 바르게 세우거나 절반 계산 한 곳을 틀리면 $1$점이다.",
            alternative:
              "직사각형의 두 변을 $x$, $y$로 두고 $x+y=8$, $x\\times y=15$를 세운 뒤 $a=2x$, $b=2y$로 바꾸어도 인정한다.",
            error: "둘레를 $2ab$나 $a+b$의 두 배로 쓰거나 넓이를 $ab$로 쓴다.",
          },
          {
            full: "곱이 $60$인 자연수 쌍을 빠짐없이 나열하고 합이 $16$인 쌍이 $6$과 $10$뿐임을 확인한다. 이 경우 $2$점이다.",
            partial:
              "답은 맞지만 다른 후보를 확인하지 않았거나 후보를 하나 이상 빠뜨리면 $1$점이다.",
            alternative:
              "합이 $16$인 쌍을 먼저 나열하고 곱이 $60$인 쌍을 찾아도 인정한다.",
            error:
              "$6$과 $10$만 찾고 순서가 바뀐 경우를 다른 답으로 세거나 $1$과 $15$처럼 끝값 후보를 확인하지 않는다.",
          },
        ],
      },
      {
        values: [16, 12],
        answer: ["4", "12"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$와 $\\mathrm{ACD}$에서 중점연결정리를 쓰면 $\\overline{\\mathrm{EF}}$와 $\\overline{\\mathrm{HG}}$는 $\\overline{\\mathrm{AC}}$와 평행하고 길이가 $\\overline{\\mathrm{AC}}$의 절반이다. 같은 방법으로 $\\overline{\\mathrm{EH}}$와 $\\overline{\\mathrm{FG}}$는 $\\overline{\\mathrm{BD}}$와 평행하고 길이가 $\\overline{\\mathrm{BD}}$의 절반이다. 따라서 $\\mathrm{EFGH}$는 평행사변형이다.",
          "$\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BD}}$가 수직이므로 $\\mathrm{EFGH}$의 한 각이 $90^\\circ$이다. 따라서 $\\mathrm{EFGH}$는 직사각형이고 두 변의 길이는 $\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "$\\overline{\\mathrm{AC}}=a$, $\\overline{\\mathrm{BD}}=b$로 두면 둘레에서 $a+b=16$이고 넓이 $\\frac{a}{2}\\times\\frac{b}{2}=12$에서 $a\\times b=48$이다.",
          "$a+b=16$이므로 $a$, $b$는 각각 $1$ 이상 $15$ 이하의 자연수이고 양 끝값도 후보에 포함된다. 곱이 $48$인 자연수 쌍은 $1$과 $48$, $2$와 $24$, $3$과 $16$, $4$와 $12$, $6$과 $8$이고 합은 차례로 $49$, $26$, $19$, $16$, $14$이다. 합이 $16$인 쌍은 $4$와 $12$뿐이다.",
          "검산하면 $4+12=16$이어서 둘레가 $16$이고 $\\frac{4}{2}\\times\\frac{12}{2}=12$이어서 넓이가 $12$이다. 대각선의 길이가 $4$, $12$인 마름모를 그리면 조건을 만족하는 사각형이 실제로 있다. 따라서 두 대각선의 길이는 $4$와 $12$이다.",
        ],
        methods: [
          {
            full: "중점연결정리와 대각선의 수직 조건으로 $\\mathrm{EFGH}$가 직사각형이고 변의 길이가 대각선의 절반임을 보인다. 이 경우 $2$점이다.",
            partial:
              "평행사변형까지만 보이거나 직사각형이라는 결론만 근거 없이 쓰면 $1$점이다.",
            alternative:
              "대각선의 교점을 이용한 닮음이나 합동 설명도 인정한다.",
            error:
              "변의 길이를 대각선과 같게 쓰거나 $\\mathrm{EFGH}$를 마름모로 판단한다.",
          },
          {
            full: "$a+b=16$과 $a\\times b=48$을 바르게 세운다. 이 경우 $2$점이다.",
            partial: "둘레식과 넓이식 중 하나만 맞으면 $1$점이다.",
            alternative:
              "직사각형의 두 변을 $x$, $y$로 두고 $x+y=8$, $x\\times y=12$를 세워 $a=2x$, $b=2y$로 바꾸어도 인정한다.",
            error:
              "넓이를 $48$로 보고 $a\\times b=12$로 쓰거나 둘레를 $a+b=8$로 쓴다.",
          },
          {
            full: "곱이 $48$인 자연수 쌍을 모두 나열하고 합이 $16$인 쌍이 $4$와 $12$뿐임을 확인한다. 이 경우 $2$점이다.",
            partial: "답은 맞지만 후보를 일부만 확인하면 $1$점이다.",
            alternative:
              "합이 $16$인 쌍을 먼저 나열한 뒤 곱을 확인해도 인정한다.",
            error: "$6$과 $8$처럼 곱만 맞는 쌍을 답에 넣는다.",
          },
        ],
      },
      {
        values: [14, 12],
        answer: ["6", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$와 $\\mathrm{ACD}$에서 중점연결정리를 쓰면 $\\overline{\\mathrm{EF}}$와 $\\overline{\\mathrm{HG}}$는 $\\overline{\\mathrm{AC}}$와 평행하고 길이가 $\\overline{\\mathrm{AC}}$의 절반이다. 같은 방법으로 $\\overline{\\mathrm{EH}}$와 $\\overline{\\mathrm{FG}}$는 $\\overline{\\mathrm{BD}}$와 평행하고 길이가 $\\overline{\\mathrm{BD}}$의 절반이다. 따라서 $\\mathrm{EFGH}$는 평행사변형이다.",
          "두 대각선이 수직이므로 $\\mathrm{EFGH}$의 한 각이 $90^\\circ$이다. 따라서 $\\mathrm{EFGH}$는 직사각형이다.",
          "$\\overline{\\mathrm{AC}}=a$, $\\overline{\\mathrm{BD}}=b$로 두면 둘레에서 $a+b=14$이고 넓이 $\\frac{a}{2}\\times\\frac{b}{2}=12$에서 $a\\times b=48$이다.",
          "$a+b=14$이므로 $a$, $b$는 각각 $1$ 이상 $13$ 이하의 자연수이고 양 끝값도 후보에 포함된다. 곱이 $48$인 자연수 쌍은 $1$과 $48$, $2$와 $24$, $3$과 $16$, $4$와 $12$, $6$과 $8$이고 합은 차례로 $49$, $26$, $19$, $16$, $14$이다. 합이 $14$인 쌍은 $6$과 $8$뿐이다.",
          "검산하면 $6+8=14$이어서 둘레가 $14$이고 $\\frac{6}{2}\\times\\frac{8}{2}=12$이어서 넓이가 $12$이다. 대각선의 길이가 $6$, $8$인 마름모를 그리면 조건을 만족하는 사각형이 실제로 있다. 따라서 두 대각선의 길이는 $6$과 $8$이다.",
        ],
        methods: [
          {
            full: "중점연결정리와 수직 조건으로 $\\mathrm{EFGH}$가 직사각형이고 변의 길이가 대각선의 절반임을 보인다. 이 경우 $2$점이다.",
            partial: "평행사변형까지만 보이거나 결론만 쓰면 $1$점이다.",
            alternative: "닮음이나 합동을 이용한 설명도 인정한다.",
            error: "변의 길이를 대각선과 같게 쓴다.",
          },
          {
            full: "$a+b=14$와 $a\\times b=48$을 바르게 세운다. 이 경우 $2$점이다.",
            partial: "둘레식과 넓이식 중 하나만 맞으면 $1$점이다.",
            alternative:
              "직사각형의 두 변을 $x$, $y$로 두고 $x+y=7$, $x\\times y=12$를 세워도 인정한다.",
            error: "둘레를 $a+b=7$로 쓰거나 넓이를 $a\\times b=12$로 쓴다.",
          },
          {
            full: "곱이 $48$인 자연수 쌍을 모두 나열하고 합이 $14$인 쌍이 $6$과 $8$뿐임을 확인한다. 이 경우 $2$점이다.",
            partial: "답은 맞지만 후보를 일부만 확인하면 $1$점이다.",
            alternative:
              "합이 $14$인 쌍을 먼저 나열한 뒤 곱을 확인해도 인정한다.",
            error: "$4$와 $12$처럼 곱만 맞고 합이 다른 쌍을 답에 넣는다.",
          },
        ],
      },
      {
        values: [18, 20],
        answer: ["8", "10"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$와 $\\mathrm{ACD}$에서 중점연결정리를 쓰면 $\\overline{\\mathrm{EF}}$와 $\\overline{\\mathrm{HG}}$는 $\\overline{\\mathrm{AC}}$와 평행하고 길이가 $\\overline{\\mathrm{AC}}$의 절반이다. 같은 방법으로 $\\overline{\\mathrm{EH}}$와 $\\overline{\\mathrm{FG}}$는 $\\overline{\\mathrm{BD}}$와 평행하고 길이가 $\\overline{\\mathrm{BD}}$의 절반이다. 따라서 $\\mathrm{EFGH}$는 평행사변형이다.",
          "두 대각선이 수직이므로 $\\mathrm{EFGH}$의 한 각이 $90^\\circ$이다. 따라서 $\\mathrm{EFGH}$는 직사각형이고 두 변의 길이는 $\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "$\\overline{\\mathrm{AC}}=a$, $\\overline{\\mathrm{BD}}=b$로 두면 둘레에서 $a+b=18$이고 넓이 $\\frac{a}{2}\\times\\frac{b}{2}=20$에서 $a\\times b=80$이다.",
          "$a+b=18$이므로 $a$, $b$는 각각 $1$ 이상 $17$ 이하의 자연수이고 양 끝값도 후보에 포함된다. 곱이 $80$인 자연수 쌍은 $1$과 $80$, $2$와 $40$, $4$와 $20$, $5$와 $16$, $8$과 $10$이고 합은 차례로 $81$, $42$, $24$, $21$, $18$이다. 합이 $18$인 쌍은 $8$과 $10$뿐이다.",
          "검산하면 $8+10=18$이어서 둘레가 $18$이고 $\\frac{8}{2}\\times\\frac{10}{2}=20$이어서 넓이가 $20$이다. 대각선의 길이가 $8$, $10$인 마름모를 그리면 조건을 만족하는 사각형이 실제로 있다. 따라서 두 대각선의 길이는 $8$과 $10$이다.",
        ],
        methods: [
          {
            full: "중점연결정리와 수직 조건으로 $\\mathrm{EFGH}$가 직사각형이고 변의 길이가 대각선의 절반임을 보인다. 이 경우 $2$점이다.",
            partial: "평행사변형까지만 보이거나 결론만 쓰면 $1$점이다.",
            alternative: "닮음이나 합동을 이용한 설명도 인정한다.",
            error: "변의 길이를 대각선과 같게 쓴다.",
          },
          {
            full: "$a+b=18$과 $a\\times b=80$을 바르게 세운다. 이 경우 $2$점이다.",
            partial: "둘레식과 넓이식 중 하나만 맞으면 $1$점이다.",
            alternative:
              "직사각형의 두 변을 $x$, $y$로 두고 $x+y=9$, $x\\times y=20$을 세워도 인정한다.",
            error: "넓이를 $a\\times b=20$으로 쓰거나 둘레를 $a+b=9$로 쓴다.",
          },
          {
            full: "곱이 $80$인 자연수 쌍을 모두 나열하고 합이 $18$인 쌍이 $8$과 $10$뿐임을 확인한다. 이 경우 $2$점이다.",
            partial: "답은 맞지만 후보를 일부만 확인하면 $1$점이다.",
            alternative:
              "합이 $18$인 쌍을 먼저 나열한 뒤 곱을 확인해도 인정한다.",
            error: "$4$와 $20$처럼 곱만 맞고 합이 다른 쌍을 답에 넣는다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20508-formula-f9baf0a4f9ac",
    grade: "중2",
    section: "등변사다리꼴, 여러 가지 사각형",
    difficulty: "심화상",
    title: "평행사변형의 중점사각형 둘레로 대각선 쌍 복원하기",
    insight:
      "중점사각형의 한 변이 원래 대각선의 절반이라는 사실로 대각선의 합을 복원해야 한다. 이어서 대각선의 교점이 만드는 삼각형의 변 길이 조건을 별개로 판단해 후보를 걸러야 한다. 직사각형이 아니라는 조건은 두 대각선이 같지 않다는 뜻이므로 이것까지 연결해야 하고, 후보가 빠짐없이 나열되었는지도 확인해야 한다.",
    prerequisites: ["m2-05-07-c4", "m1-02-02-c5"],
    template:
      "평행사변형 $\\mathrm{ABCD}$의 네 변의 중점을 차례로 이어 만든 사각형의 둘레의 길이가 $[[m]]$이고 $\\overline{\\mathrm{AB}}=[[c]]$이다. 두 대각선 $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BD}}$의 길이는 모두 자연수이고 $\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BD}}$이다. 대각선의 교점을 $\\mathrm{O}$라 할 때, 가능한 $(\\overline{\\mathrm{AC}},\\overline{\\mathrm{BD}})$의 쌍의 개수를 구하시오. 답의 근거도 함께 쓰시오.",
    parameters: ["m", "c"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "40"] },
      { name: "y", low: ["int", "1"], high: ["int", "40"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "+", ["var", "x"], ["var", "y"]],
          ["var", "m"],
        ],
      ],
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
        ["<"],
        [
          ["arithmetic", "-", ["var", "y"], ["var", "x"]],
          ["arithmetic", "*", ["int", "2"], ["var", "c"]],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "*", ["int", "2"], ["var", "c"]],
          ["arithmetic", "+", ["var", "x"], ["var", "y"]],
        ],
      ],
    ],
    score: ["int", "1"],
    reduction: "count",
    editions: [
      {
        values: [20, 3],
        answer: ["2"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형 $\\mathrm{ABCD}$의 네 변의 중점을 차례로 이어 만든 사각형의 각 변은 삼각형의 중점연결정리에 의해 대각선 $\\overline{\\mathrm{AC}}$ 또는 $\\overline{\\mathrm{BD}}$와 평행하고 그 길이는 대각선의 절반이다. 마주 보는 두 변의 길이가 같으므로 둘레는 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}$와 같고, 따라서 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=20$이다.",
          "평행사변형의 두 대각선은 서로 다른 것을 이등분하므로 $\\triangle \\mathrm{ABO}$의 변은 $\\overline{\\mathrm{AB}}=3$, $\\overline{\\mathrm{AO}}=\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BO}}=\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "삼각형이 만들어지려면 가장 긴 변이 나머지 두 변의 합보다 작아야 한다. $\\overline{\\mathrm{BO}}$가 가장 길 수 있으므로 $\\overline{\\mathrm{BO}}-\\overline{\\mathrm{AO}}<3$이고, 양변에 $2$를 곱하면 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<6$이다. 합 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}$가 $20$으로 짝수이므로 두 길이의 차도 짝수이고, $\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BD}}$이므로 차는 양수이다. 따라서 차가 될 수 있는 값은 $2$, $4$뿐이다. 차가 $6$이면 세 점이 한 직선 위에 놓여 삼각형이 되지 않으므로 제외한다.",
          "차가 $2$이면 $(\\overline{\\mathrm{AC}},\\overline{\\mathrm{BD}})=(9,11)$이고, 차가 $4$이면 $(8,12)$이다. 두 경우 모두 합이 $20$이고 차가 $6$보다 작다.",
          "검산하면 $\\triangle \\mathrm{ABO}$의 세 변은 각각 $3$, $4.5$, $5.5$와 $3$, $4$, $6$이고 둘 다 가장 긴 변이 나머지 두 변의 합보다 작다. 따라서 가능한 쌍은 $2$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 중점사각형의 둘레가 두 대각선의 길이의 합임을 보이고 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=20$을 얻으면 $2$점",
            partial:
              "둘레가 대각선의 합이라는 사실만 쓰고 근거가 없거나, 합 $20$을 쓰고 이유가 불완전하면 $1$점",
            alternative:
              "중점사각형이 평행사변형임을 변의 평행과 길이로 보인 뒤 둘레를 계산해도 같은 점수",
            error:
              "둘레를 대각선 합의 절반으로 계산하여 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=10$으로 두는 오류",
          },
          {
            full: "$\\triangle \\mathrm{ABO}$에서 $\\overline{\\mathrm{AO}}$, $\\overline{\\mathrm{BO}}$를 대각선의 절반으로 놓고 삼각형 조건에서 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<6$을 얻으면 $2$점",
            partial:
              "삼각형 조건을 세웠으나 절반 처리나 부등호 방향이 틀렸으면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AO}}+\\overline{\\mathrm{AB}}>\\overline{\\mathrm{BO}}$를 직접 쓰는 풀이도 인정",
            error:
              "대각선의 길이를 절반으로 나누지 않고 $\\overline{\\mathrm{AB}}$와 바로 비교하거나 등호를 포함시켜 차 $6$을 허용하는 오류",
          },
          {
            full: "합이 짝수이므로 차도 짝수임을 이용하여 차 $2$, $4$를 빠짐없이 찾고 두 쌍을 구하면 $2$점",
            partial:
              "쌍을 일부만 찾거나 짝홀 근거 없이 나열하여 결과만 맞으면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 $1$부터 $9$까지 차례로 대입하여 조건을 검사하는 풀이도 인정",
            error:
              "차가 $6$인 $(7,13)$을 포함하거나 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}$ 경우를 넣는 오류",
          },
        ],
      },
      {
        values: [24, 4],
        answer: ["3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "중점연결정리에 의해 평행사변형 $\\mathrm{ABCD}$의 네 변의 중점을 이어 만든 사각형의 각 변은 대각선의 절반이고, 마주 보는 변끼리 길이가 같다. 따라서 둘레가 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}$이므로 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=24$이다.",
          "두 대각선이 서로 다른 것을 이등분하므로 $\\triangle \\mathrm{ABO}$에서 $\\overline{\\mathrm{AB}}=4$, $\\overline{\\mathrm{AO}}=\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BO}}=\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "삼각형의 변의 길이 조건에서 $\\overline{\\mathrm{BO}}-\\overline{\\mathrm{AO}}<4$이므로 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<8$이다. 합이 짝수이므로 차도 짝수이고, 차는 양수이므로 $2$, $4$, $6$이 가능하다. 차가 $8$이면 삼각형이 만들어지지 않으므로 제외한다.",
          "차가 $2$, $4$, $6$일 때 순서쌍은 각각 $(11,13)$, $(10,14)$, $(9,15)$이다.",
          "검산하면 $\\triangle \\mathrm{ABO}$의 세 변이 $4$, $5.5$, $6.5$와 $4$, $5$, $7$과 $4$, $4.5$, $7.5$가 되어 모두 가장 긴 변이 나머지 두 변의 합보다 작다. 따라서 가능한 쌍은 $3$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 둘레가 두 대각선의 합임을 보이고 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=24$를 얻으면 $2$점",
            partial: "합 $24$만 쓰고 근거가 부족하면 $1$점",
            alternative:
              "중점사각형이 평행사변형임을 보이고 변의 길이를 대각선으로 나타내는 풀이도 인정",
            error:
              "둘레를 대각선 합의 절반으로 잘못 보아 합을 $12$로 두는 오류",
          },
          {
            full: "$\\triangle \\mathrm{ABO}$의 변을 절반으로 나타내어 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<8$을 얻으면 $2$점",
            partial: "조건식은 세웠으나 절반 처리나 부등호가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AO}}+\\overline{\\mathrm{AB}}>\\overline{\\mathrm{BO}}$를 이용한 풀이도 인정",
            error: "차 $8$을 허용하여 $(8,16)$을 포함하는 오류",
          },
          {
            full: "차가 짝수임을 이용해 $2$, $4$, $6$의 세 쌍을 빠짐없이 구하면 $2$점",
            partial: "쌍을 하나 빠뜨리거나 짝홀 근거가 없으면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 차례로 대입하여 검사하는 풀이도 인정",
            error:
              "$\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BD}}$를 놓쳐 순서를 바꾼 쌍을 중복해서 세는 오류",
          },
        ],
      },
      {
        values: [25, 2],
        answer: ["2"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행사변형의 네 변의 중점을 차례로 이은 사각형의 각 변은 중점연결정리에 의해 대각선의 절반이고 마주 보는 변끼리 길이가 같다. 둘레가 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}$이므로 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=25$이다.",
          "$\\triangle \\mathrm{ABO}$에서 $\\overline{\\mathrm{AB}}=2$, $\\overline{\\mathrm{AO}}=\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BO}}=\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "삼각형의 변의 길이 조건에서 $\\overline{\\mathrm{BO}}-\\overline{\\mathrm{AO}}<2$이므로 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<4$이다. 합이 홀수이므로 두 자연수의 차도 홀수이고 차는 양수이므로 $1$, $3$이 가능하다. 차가 $5$ 이상인 경우는 조건에 맞지 않는다.",
          "차가 $1$이면 $(12,13)$, 차가 $3$이면 $(11,14)$이다.",
          "검산하면 $\\triangle \\mathrm{ABO}$의 세 변이 $2$, $6$, $6.5$와 $2$, $5.5$, $7$이 되어 모두 삼각형이 만들어진다. 차가 $3$일 때 $5.5+2=7.5$는 $7$보다 크므로 조건을 만족한다. 따라서 가능한 쌍은 $2$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 둘레가 두 대각선의 합임을 보이고 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=25$를 얻으면 $2$점",
            partial: "합 $25$만 쓰고 근거가 없으면 $1$점",
            alternative: "중점사각형이 평행사변형임을 이용하는 풀이도 인정",
            error:
              "합이 홀수인 것을 보고 계산을 포기하거나 둘레를 절반으로 계산하는 오류",
          },
          {
            full: "$\\triangle \\mathrm{ABO}$의 조건에서 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<4$를 얻으면 $2$점",
            partial: "조건식은 세웠으나 절반 처리나 부등호가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AO}}+\\overline{\\mathrm{AB}}>\\overline{\\mathrm{BO}}$를 이용한 풀이도 인정",
            error: "차가 $4$인 경우까지 포함하는 오류",
          },
          {
            full: "합이 홀수이므로 차도 홀수임을 이용해 $1$, $3$의 두 쌍을 빠짐없이 구하면 $2$점",
            partial: "한 쌍만 구하거나 홀수 근거 없이 결과만 맞으면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 $1$부터 $12$까지 대입하여 검사하는 풀이도 인정",
            error: "차를 짝수로 가정하여 쌍을 잘못 구하는 오류",
          },
        ],
      },
      {
        values: [30, 5],
        answer: ["4"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "중점연결정리에 의해 평행사변형의 네 변의 중점을 이은 사각형의 마주 보는 변은 길이가 같고 각 변은 대각선의 절반이다. 둘레가 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}$이므로 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=30$이다.",
          "$\\triangle \\mathrm{ABO}$에서 $\\overline{\\mathrm{AB}}=5$, $\\overline{\\mathrm{AO}}=\\frac{1}{2}\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BO}}=\\frac{1}{2}\\overline{\\mathrm{BD}}$이다.",
          "삼각형의 변의 길이 조건에서 $\\overline{\\mathrm{BO}}-\\overline{\\mathrm{AO}}<5$이므로 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<10$이다. 합이 짝수이므로 차도 짝수이고 차는 양수이므로 $2$, $4$, $6$, $8$이 가능하다. 차가 $10$이면 삼각형이 만들어지지 않으므로 제외한다.",
          "차가 $2$, $4$, $6$, $8$일 때 순서쌍은 각각 $(14,16)$, $(13,17)$, $(12,18)$, $(11,19)$이다.",
          "검산하면 $\\triangle \\mathrm{ABO}$의 세 변이 $5$, $7$, $8$과 $5$, $6.5$, $8.5$와 $5$, $6$, $9$와 $5$, $5.5$, $9.5$이고 모두 가장 긴 변이 나머지 두 변의 합보다 작다. 따라서 가능한 쌍은 $4$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 둘레가 두 대각선의 합임을 보이고 $\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BD}}=30$을 얻으면 $2$점",
            partial: "합 $30$만 쓰고 근거가 부족하면 $1$점",
            alternative:
              "중점사각형이 평행사변형임을 보이고 둘레를 대각선으로 나타내는 풀이도 인정",
            error: "둘레를 대각선 합의 절반으로 보아 합을 $15$로 두는 오류",
          },
          {
            full: "$\\triangle \\mathrm{ABO}$의 조건에서 $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{AC}}<10$을 얻으면 $2$점",
            partial: "조건식은 세웠으나 절반 처리나 부등호가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AO}}+\\overline{\\mathrm{AB}}>\\overline{\\mathrm{BO}}$를 이용한 풀이도 인정",
            error: "차 $10$을 허용하여 $(10,20)$을 포함하는 오류",
          },
          {
            full: "차가 짝수임을 이용해 $2$, $4$, $6$, $8$의 네 쌍을 빠짐없이 구하면 $2$점",
            partial: "쌍을 일부만 구하거나 짝홀 근거 없이 결과만 맞으면 $1$점",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 $1$부터 $14$까지 대입하여 검사하는 풀이도 인정",
            error: "차가 $0$인 $(15,15)$를 포함하거나 쌍을 중복해서 세는 오류",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20509-formula-90de6a9b0dd2",
    grade: "중2",
    section: "평행선과 삼각형의 넓이",
    difficulty: "심화상",
    title:
      "사다리꼴의 두 평행변 위의 점이 만드는 넓이 조건 복원과 사각형 넓이의 최댓값",
    insight:
      "두 평행변 사이의 거리가 일정하다는 점을 이용해 네 삼각형의 넓이를 모두 밑변 길이로 바꿔야 한다. 넓이 조건 하나에서 두 미지 위치 사이의 일차 관계를 거꾸로 복원해야 한다. 그다음 두 점이 변의 내부에 있고 정수 위치라는 범위 조건과 결합하여 가능한 후보를 빠짐없이 찾아야 한다. 마지막으로 후보 중 사각형 $\\mathrm{ABPQ}$의 넓이 비가 최대가 되는 경우를 찾고, 그 값이 실제로 달성됨을 보여야 한다. 이 문제는 조건 복원, 후보의 완전성, 최적값 달성을 모두 포함한다.",
    prerequisites: ["m2-05-08-c1", "m1-03-06-c4"],
    template:
      "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$인 사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AD}}=[[a]]$, $\\overline{\\mathrm{BC}}=[[b]]$이다. 점 $\\mathrm{P}$는 $\\overline{\\mathrm{BC}}$ 위에, 점 $\\mathrm{Q}$는 $\\overline{\\mathrm{AD}}$ 위에 있으며, 두 점 모두 양 끝점과 다르다. $\\overline{\\mathrm{BP}}$와 $\\overline{\\mathrm{AQ}}$의 길이는 모두 정수이다. $\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{PQD}$의 넓이의 합이 $\\triangle\\mathrm{PCD}$의 넓이의 $[[k]]$배일 때, 사각형 $\\mathrm{ABPQ}$의 넓이가 사다리꼴 $\\mathrm{ABCD}$의 넓이에서 차지하는 비율의 최댓값을 구하시오. 가능한 점의 위치를 빠짐없이 찾은 과정과 그 값이 최대인 이유를 근거로 함께 쓰시오.",
    parameters: ["a", "b", "k"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "b"], ["int", "1"]],
      },
      {
        name: "y",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "a"], ["int", "1"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["var", "x"],
            ["arithmetic", "-", ["var", "a"], ["var", "y"]],
          ],
          [
            "arithmetic",
            "*",
            ["var", "k"],
            ["arithmetic", "-", ["var", "b"], ["var", "x"]],
          ],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "/",
      ["arithmetic", "+", ["var", "x"], ["var", "y"]],
      ["arithmetic", "+", ["var", "a"], ["var", "b"]],
    ],
    reduction: "max",
    editions: [
      {
        values: [8, 12, 2],
        answer: ["3/5"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "사다리꼴의 높이를 $h$, $\\overline{\\mathrm{BP}}=p$, $\\overline{\\mathrm{AQ}}=q$로 둔다. $\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 두 평행선 사이의 거리는 일정하고, 세 삼각형의 높이는 모두 $h$이다.",
          "세 삼각형의 넓이는 $\\triangle\\mathrm{ABP}=\\frac{ph}{2}$, $\\triangle\\mathrm{PQD}=\\frac{(8-q)h}{2}$, $\\triangle\\mathrm{PCD}=\\frac{(12-p)h}{2}$이다. 조건에서 $p+(8-q)=2(12-p)$이므로 정리하면 $q=3p-16$이다.",
          "점 $\\mathrm{P}$, $\\mathrm{Q}$는 양 끝점과 다르고 길이가 정수이므로 $1\\le p\\le 11$, $1\\le q\\le 7$이다. $p\\le 5$이면 $q$가 $0$ 이하가 되어 맞지 않고, $p\\ge 8$이면 $q\\ge 8$이 되어 맞지 않는다.",
          "따라서 가능한 위치는 $(p,q)=(6,2)$, $(7,5)$ 두 가지뿐이다. 사각형 $\\mathrm{ABPQ}$는 평행한 두 변 $\\overline{\\mathrm{BP}}$, $\\overline{\\mathrm{AQ}}$를 가진 사다리꼴이므로 넓이는 $\\frac{(p+q)h}{2}$이고, 사다리꼴 $\\mathrm{ABCD}$의 넓이는 $\\frac{20h}{2}$이다.",
          "비율은 $\\frac{p+q}{20}$이다. $p+q$는 각각 $8$, $12$이므로 비율은 $\\frac{8}{20}$, $\\frac{12}{20}$이고, 두 후보 중 $p+q$가 큰 $p=7$, $q=5$일 때 최댓값 $\\frac{3}{5}$이다.",
        ],
        methods: [
          {
            full: "세 삼각형의 높이가 같음을 밝히고 넓이를 $p$, $q$로 나타내 $q=3p-16$을 얻으면 $2$점",
            partial:
              "높이가 같다는 근거 없이 식을 세우거나 식 정리 중 계산 실수가 있으면 $1$점",
            alternative:
              "밑변의 길이의 비로 넓이를 비교해 같은 관계식을 얻으면 만점",
            error:
              "$\\triangle\\mathrm{PQD}$의 밑변을 $q$로 잡거나 $\\triangle\\mathrm{PCD}$의 밑변을 $12-p$ 대신 $p$로 잡는 오류",
          },
          {
            full: "$1\\le p\\le 11$, $1\\le q\\le 7$을 이용해 $(6,2)$, $(7,5)$를 빠짐없이 찾고 나머지가 안 되는 이유를 쓰면 $2$점",
            partial: "두 후보 중 하나만 찾거나 제외 이유가 없으면 $1$점",
            alternative: "$p$를 $1$부터 차례로 대입하는 표로 확인해도 만점",
            error:
              "양 끝점을 허용해 $q=8$ 등을 후보에 넣거나 $q=0$을 허용하는 오류",
          },
          {
            full: "비율 $\\frac{p+q}{20}$를 구하고 두 후보를 비교해 $\\frac{3}{5}$이 최대인 이유를 쓰면 $2$점",
            partial:
              "비율은 구했으나 비교 근거가 없거나 한 후보의 값만 계산하면 $1$점",
            alternative:
              "사각형 $\\mathrm{ABPQ}$의 넓이를 전체에서 나머지 도형의 넓이를 빼서 구해도 만점",
            error:
              "$\\mathrm{ABPQ}$의 넓이를 $\\frac{(p+q)h}{2}$ 대신 $(p+q)h$로 계산하는 오류",
          },
        ],
      },
      {
        values: [10, 15, 2],
        answer: ["16/25"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "사다리꼴의 높이를 $h$, $\\overline{\\mathrm{BP}}=p$, $\\overline{\\mathrm{AQ}}=q$로 둔다. 평행선 사이의 거리는 일정하므로 세 삼각형의 높이는 모두 $h$이다.",
          "넓이는 $\\triangle\\mathrm{ABP}=\\frac{ph}{2}$, $\\triangle\\mathrm{PQD}=\\frac{(10-q)h}{2}$, $\\triangle\\mathrm{PCD}=\\frac{(15-p)h}{2}$이다. 조건에서 $p+(10-q)=2(15-p)$이므로 $q=3p-20$이다.",
          "양 끝점이 아니고 길이가 정수이므로 $1\\le p\\le 14$, $1\\le q\\le 9$이다. $p=7$이면 $q=1$, $p=8$이면 $q=4$, $p=9$이면 $q=7$이다. $p\\le 6$이면 $q$가 $0$ 이하이고 $p\\ge 10$이면 $q\\ge 10$이어서 맞지 않는다.",
          "따라서 후보는 $(p,q)=(7,1)$, $(8,4)$, $(9,7)$ 세 가지뿐이다. 사각형 $\\mathrm{ABPQ}$는 평행한 두 변 $\\overline{\\mathrm{BP}}$, $\\overline{\\mathrm{AQ}}$를 가진 사다리꼴이므로 넓이는 $\\frac{(p+q)h}{2}$이고, 사다리꼴 $\\mathrm{ABCD}$의 넓이는 $\\frac{25h}{2}$이다.",
          "비율은 $\\frac{p+q}{25}$이고 $p+q$는 $8$, $12$, $16$이다. 이 중 가장 큰 $p+q=16$일 때, 즉 $p=9$, $q=7$일 때 최댓값 $\\frac{16}{25}$이다.",
        ],
        methods: [
          {
            full: "높이가 같음을 밝히고 넓이를 식으로 나타내 $q=3p-20$을 얻으면 $2$점",
            partial:
              "높이가 같다는 근거 없이 식을 세우거나 정리에서 계산 실수가 있으면 $1$점",
            alternative:
              "밑변의 길이의 비로 넓이를 비교해 같은 관계식을 얻으면 만점",
            error:
              "$\\triangle\\mathrm{PQD}$의 밑변을 $10-q$ 대신 $q$로 잡는 오류",
          },
          {
            full: "$1\\le p\\le 14$, $1\\le q\\le 9$를 이용해 $(7,1)$, $(8,4)$, $(9,7)$을 빠짐없이 찾고 나머지가 안 되는 이유를 쓰면 $2$점",
            partial: "후보를 한두 개 빠뜨리거나 제외 이유가 없으면 $1$점",
            alternative: "$p$를 차례로 대입하는 표로 확인해도 만점",
            error:
              "$q=10$을 후보에 넣어 점 $\\mathrm{Q}$가 끝점 $\\mathrm{D}$와 일치하는 경우를 허용하는 오류",
          },
          {
            full: "비율 $\\frac{p+q}{25}$를 구하고 세 후보를 비교해 $\\frac{16}{25}$이 최대인 이유를 쓰면 $2$점",
            partial:
              "비율은 구했으나 비교 근거가 없거나 일부 후보만 비교하면 $1$점",
            alternative: "전체 넓이에서 나머지 도형의 넓이를 빼서 구해도 만점",
            error: "전체 넓이를 $\\frac{25h}{2}$ 대신 $25h$로 두는 오류",
          },
        ],
      },
      {
        values: [9, 14, 3],
        answer: ["17/23"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "사다리꼴의 높이를 $h$, $\\overline{\\mathrm{BP}}=p$, $\\overline{\\mathrm{AQ}}=q$로 둔다. 두 평행선 사이의 거리가 일정하므로 세 삼각형의 높이는 모두 $h$이다.",
          "넓이는 $\\triangle\\mathrm{ABP}=\\frac{ph}{2}$, $\\triangle\\mathrm{PQD}=\\frac{(9-q)h}{2}$, $\\triangle\\mathrm{PCD}=\\frac{(14-p)h}{2}$이다. 조건에서 $p+(9-q)=3(14-p)$이므로 $q=4p-33$이다.",
          "양 끝점이 아니고 길이가 정수이므로 $1\\le p\\le 13$, $1\\le q\\le 8$이다. $p=9$이면 $q=3$, $p=10$이면 $q=7$이다. $p\\le 8$이면 $q$가 $0$ 이하이고 $p\\ge 11$이면 $q\\ge 11$이어서 맞지 않는다.",
          "따라서 후보는 $(p,q)=(9,3)$, $(10,7)$ 두 가지뿐이다. 사각형 $\\mathrm{ABPQ}$는 평행한 두 변 $\\overline{\\mathrm{BP}}$, $\\overline{\\mathrm{AQ}}$를 가진 사다리꼴이므로 넓이는 $\\frac{(p+q)h}{2}$이고, 사다리꼴 $\\mathrm{ABCD}$의 넓이는 $\\frac{23h}{2}$이다.",
          "비율은 $\\frac{p+q}{23}$이고 $p+q$는 $12$, $17$이다. 큰 쪽인 $p=10$, $q=7$일 때 최댓값 $\\frac{17}{23}$이다.",
        ],
        methods: [
          {
            full: "높이가 같음을 밝히고 넓이를 식으로 나타내 $q=4p-33$을 얻으면 $2$점",
            partial:
              "높이가 같다는 근거 없이 식을 세우거나 배수 $3$을 적용하는 과정에서 계산 실수가 있으면 $1$점",
            alternative:
              "밑변의 길이의 비로 넓이를 비교해 같은 관계식을 얻으면 만점",
            error:
              "$2$배로 착각하거나 $3(14-p)$를 $3\\times14-p$로 전개하는 오류",
          },
          {
            full: "$1\\le p\\le 13$, $1\\le q\\le 8$을 이용해 $(9,3)$, $(10,7)$을 빠짐없이 찾고 나머지가 안 되는 이유를 쓰면 $2$점",
            partial: "후보 하나만 찾거나 제외 이유가 없으면 $1$점",
            alternative: "$p$를 차례로 대입하는 표로 확인해도 만점",
            error: "$q=9$ 등 끝점에 해당하는 값을 후보에 넣는 오류",
          },
          {
            full: "비율 $\\frac{p+q}{23}$를 구하고 두 후보를 비교해 $\\frac{17}{23}$이 최대인 이유를 쓰면 $2$점",
            partial:
              "비율은 구했으나 비교 근거가 없거나 한 후보만 계산하면 $1$점",
            alternative: "전체 넓이에서 나머지 도형의 넓이를 빼서 구해도 만점",
            error: "전체 넓이의 분모를 $9+14$가 아닌 다른 값으로 잡는 오류",
          },
        ],
      },
      {
        values: [12, 10, 1],
        answer: ["7/11"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "사다리꼴의 높이를 $h$, $\\overline{\\mathrm{BP}}=p$, $\\overline{\\mathrm{AQ}}=q$로 둔다. 여기서는 $\\overline{\\mathrm{AD}}$가 $\\overline{\\mathrm{BC}}$보다 길지만, 평행선 사이의 거리가 일정하므로 세 삼각형의 높이는 모두 $h$이다.",
          "넓이는 $\\triangle\\mathrm{ABP}=\\frac{ph}{2}$, $\\triangle\\mathrm{PQD}=\\frac{(12-q)h}{2}$, $\\triangle\\mathrm{PCD}=\\frac{(10-p)h}{2}$이다. 두 넓이의 합이 $\\triangle\\mathrm{PCD}$와 같으므로 $p+(12-q)=10-p$이고, 정리하면 $q=2p+2$이다.",
          "점 $\\mathrm{P}$는 $\\overline{\\mathrm{BC}}$ 위의 끝점이 아니므로 $1\\le p\\le 9$이고, 점 $\\mathrm{Q}$는 $\\overline{\\mathrm{AD}}$ 위의 끝점이 아니므로 $1\\le q\\le 11$이다. $p=1$, $2$, $3$, $4$일 때 $q=4$, $6$, $8$, $10$이고, $p=5$이면 $q=12$가 되어 범위를 벗어난다. $p$가 더 커져도 마찬가지이다.",
          "따라서 후보는 $(p,q)=(1,4)$, $(2,6)$, $(3,8)$, $(4,10)$ 네 가지뿐이다. 사각형 $\\mathrm{ABPQ}$의 넓이는 $\\frac{(p+q)h}{2}$이고, 사다리꼴 $\\mathrm{ABCD}$의 넓이는 $\\frac{22h}{2}$이므로 비율은 $\\frac{p+q}{22}$이다.",
          "$p+q$는 $5$, $8$, $11$, $14$이고 $p$가 커질수록 $p+q=3p+2$가 커지므로 $p=4$, $q=10$일 때 최댓값 $\\frac{14}{22}=\\frac{7}{11}$이다.",
        ],
        methods: [
          {
            full: "높이가 같음을 밝히고 넓이를 식으로 나타내 $q=2p+2$를 얻으면 $2$점",
            partial:
              "높이가 같다는 근거 없이 식을 세우거나 정리에서 계산 실수가 있으면 $1$점",
            alternative:
              "밑변의 길이의 비로 넓이를 비교해 같은 관계식을 얻으면 만점",
            error:
              "$\\overline{\\mathrm{AD}}=12$, $\\overline{\\mathrm{BC}}=10$의 값을 서로 바꾸어 대입하는 오류",
          },
          {
            full: "$1\\le p\\le 9$와 $1\\le q\\le 11$을 함께 이용해 네 후보를 빠짐없이 찾고 나머지가 안 되는 이유를 쓰면 $2$점",
            partial:
              "$p$의 범위를 빠뜨려 후보가 부족하거나 제외 이유가 없으면 $1$점",
            alternative: "$p$를 차례로 대입하는 표로 확인해도 만점",
            error:
              "$q$의 범위만 보고 $p$의 범위를 확인하지 않거나 $q=12$를 허용하는 오류",
          },
          {
            full: "비율 $\\frac{p+q}{22}$를 구하고 네 후보를 비교해 $\\frac{7}{11}$이 최대인 이유를 쓰면 $2$점",
            partial:
              "비율은 구했으나 비교 근거가 없거나 약분을 하지 않은 값만 쓰고 비교가 불충분하면 $1$점",
            alternative: "전체 넓이에서 나머지 도형의 넓이를 빼서 구해도 만점",
            error:
              "사다리꼴의 넓이를 $\\frac{(12+10)h}{2}$ 대신 다른 값으로 계산하는 오류",
          },
        ],
      },
    ],
  },
];

export const m205part1Wave1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
