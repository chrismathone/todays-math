import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20704-formula-7202e0d286a9",
    grade: "중2",
    section: "삼각형의 두 변의 중점을 연결한 선분",
    difficulty: "심화상",
    title: "중점삼각형의 둘레로 원래 삼각형의 변 길이 후보를 모두 복원하기",
    insight:
      "중점삼각형의 둘레만 주어지므로 중점연결선의 성질로 원래 삼각형의 둘레를 먼저 역으로 복원해야 한다. 그다음 한 변의 길이, 자연수 조건, 삼각형의 성립 조건, $\\overline{\\mathrm{BC}}>\\overline{\\mathrm{CA}}$라는 대소 조건을 모두 결합하여 가능한 후보를 빠짐없이 찾아야 한다. 즉 조건 역복원과 후보의 완전성을 함께 요구한다.",
    prerequisites: ["m1-02-02-c5"],
    template:
      "삼각형 $\\mathrm{ABC}$의 세 변의 길이는 모두 자연수(cm)이고, $\\overline{\\mathrm{AB}}=[[c]]$ cm이다. 변 $\\overline{\\mathrm{AB}},\\overline{\\mathrm{AC}},\\overline{\\mathrm{BC}}$의 중점을 각각 $\\mathrm{D},\\mathrm{E},\\mathrm{F}$라 할 때, 삼각형 $\\mathrm{DEF}$의 둘레는 $[[p]]$ cm이다. 또 $\\overline{\\mathrm{BC}}>\\overline{\\mathrm{CA}}$이다. 이때 $\\overline{\\mathrm{BC}}$의 길이가 될 수 있는 값의 개수를 구하시오. 단, 삼각형 $\\mathrm{ABC}$의 둘레를 구하는 근거와 후보를 빠짐없이 찾았다는 근거를 함께 서술하시오.",
    parameters: ["c", "p"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "*", ["int", "2"], ["var", "p"]],
      },
    ],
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
              ["arithmetic", "*", ["int", "2"], ["var", "p"]],
              ["var", "c"],
            ],
            ["var", "x"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          [
            "arithmetic",
            "+",
            ["var", "c"],
            [
              "arithmetic",
              "-",
              [
                "arithmetic",
                "-",
                ["arithmetic", "*", ["int", "2"], ["var", "p"]],
                ["var", "c"],
              ],
              ["var", "x"],
            ],
          ],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "c"],
          [
            "arithmetic",
            "+",
            ["var", "x"],
            [
              "arithmetic",
              "-",
              [
                "arithmetic",
                "-",
                ["arithmetic", "*", ["int", "2"], ["var", "p"]],
                ["var", "c"],
              ],
              ["var", "x"],
            ],
          ],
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
              ["arithmetic", "*", ["int", "2"], ["var", "p"]],
              ["var", "c"],
            ],
            ["var", "x"],
          ],
          ["arithmetic", "+", ["var", "c"], ["var", "x"]],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["var", "x"],
          [
            "arithmetic",
            "-",
            [
              "arithmetic",
              "-",
              ["arithmetic", "*", ["int", "2"], ["var", "p"]],
              ["var", "c"],
            ],
            ["var", "x"],
          ],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "count",
    editions: [
      {
        values: [10, 16],
        answer: ["4"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "세 점 $\\mathrm{D},\\mathrm{E},\\mathrm{F}$는 각 변의 중점이므로 중점연결정리에 따라 $\\overline{\\mathrm{DE}}$는 $\\overline{\\mathrm{BC}}$의 절반, $\\overline{\\mathrm{EF}}$는 $\\overline{\\mathrm{AB}}$의 절반, $\\overline{\\mathrm{DF}}$는 $\\overline{\\mathrm{CA}}$의 절반이다.",
          "세 식을 더하면 삼각형 $\\mathrm{DEF}$의 둘레는 삼각형 $\\mathrm{ABC}$ 둘레의 절반이다. 따라서 삼각형 $\\mathrm{ABC}$의 둘레는 $16\\times2=32$ cm이고, $\\overline{\\mathrm{AB}}=10$ cm이므로 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=22$ cm이다.",
          "$\\overline{\\mathrm{BC}}=a$ cm라 하면 $\\overline{\\mathrm{CA}}=22-a$ cm이다. 조건 $\\overline{\\mathrm{BC}}>\\overline{\\mathrm{CA}}$에서 $a>11$이다. 삼각형이 되려면 가장 긴 변이 나머지 두 변의 합보다 작아야 하고, $a$가 가장 긴 변이므로 $a<10+(22-a)$에서 $a<16$이다.",
          "따라서 $11<a<16$이고, $a$는 자연수이므로 $12,13,14,15$이다. 경계인 $a=11$은 $\\overline{\\mathrm{CA}}$와 같아져 제외되고, $a=16$은 $\\overline{\\mathrm{CA}}=6$이어서 $6+10=16$이 되어 삼각형이 만들어지지 않으므로 제외된다.",
          "검산하면 $a=12$일 때 $\\overline{\\mathrm{CA}}=10$, $a=15$일 때 $\\overline{\\mathrm{CA}}=7$이고 두 경우 모두 세 변이 삼각형 조건을 만족한다. 후보는 $4$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 삼각형 $\\mathrm{DEF}$의 둘레가 삼각형 $\\mathrm{ABC}$ 둘레의 절반임을 밝히고 둘레 $32$ cm와 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=22$ cm를 구하면 $2$점",
            partial:
              "둘레 $32$ cm는 구했으나 중점연결정리를 쓴 근거가 없거나, 둘레는 맞고 두 변의 합 계산이 틀리면 $1$점",
            alternative:
              "세 중점연결선분을 각각 변의 절반으로 쓴 뒤 합하는 방식이면 $2$점",
            error:
              "삼각형 $\\mathrm{DEF}$의 둘레를 그대로 $\\mathrm{ABC}$의 둘레로 보거나 둘레를 $16\\div2$로 계산하는 오류",
          },
          {
            full: "$a>11$과 $a<16$을 모두 이끌어 범위 $11<a<16$을 쓰면 $2$점",
            partial:
              "두 부등식 중 하나만 옳거나 경계값의 포함 여부를 잘못 판단하면 $1$점",
            alternative:
              "$\\overline{\\mathrm{CA}}$를 $a$로 놓고 $\\overline{\\mathrm{BC}}$를 $22-\\overline{\\mathrm{CA}}$로 쓴 풀이 또는 표를 만들어 하나씩 확인한 풀이도 같은 기준으로 인정",
            error:
              "삼각형 조건을 $a<22$ 정도로만 쓰거나 $\\overline{\\mathrm{AB}}$를 합에서 빠뜨리는 오류, $a=11$을 포함하는 오류",
          },
          {
            full: "후보 $12,13,14,15$를 빠짐없이 쓰고 경계값 $11,16$이 제외되는 이유를 서술하면 $2$점",
            partial:
              "후보는 맞으나 제외 이유가 없거나 후보 한 개를 빠뜨리면 $1$점",
            alternative:
              "모든 자연수 후보를 나열해 조건을 하나씩 검사하는 풀이도 인정",
            error: "$a=16$을 삼각형이 되는 경우로 세어 $5$개로 답하는 오류",
          },
        ],
      },
      {
        values: [8, 15],
        answer: ["3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "세 점 $\\mathrm{D},\\mathrm{E},\\mathrm{F}$는 각 변의 중점이므로 중점연결정리에 따라 삼각형 $\\mathrm{DEF}$의 세 변은 각각 삼각형 $\\mathrm{ABC}$의 대응하는 변의 길이의 절반이다.",
          "따라서 삼각형 $\\mathrm{DEF}$의 둘레는 삼각형 $\\mathrm{ABC}$ 둘레의 절반이고, 삼각형 $\\mathrm{ABC}$의 둘레는 $15\\times2=30$ cm이다. $\\overline{\\mathrm{AB}}=8$ cm이므로 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=22$ cm이다.",
          "$\\overline{\\mathrm{BC}}=a$ cm라 하면 $\\overline{\\mathrm{CA}}=22-a$ cm이다. $\\overline{\\mathrm{BC}}>\\overline{\\mathrm{CA}}$에서 $a>11$이고, 가장 긴 변 $a$가 나머지 두 변의 합보다 작아야 하므로 $a<8+(22-a)$에서 $a<15$이다.",
          "따라서 $11<a<15$이고 자연수 $a$는 $12,13,14$이다. $a=11$은 두 변이 같아져 조건에 맞지 않고, $a=15$는 $\\overline{\\mathrm{CA}}=7$이어서 $7+8=15$가 되어 삼각형이 만들어지지 않으므로 제외된다.",
          "검산하면 $a=12$일 때 $\\overline{\\mathrm{CA}}=10$, $a=14$일 때 $\\overline{\\mathrm{CA}}=8$이고 모두 삼각형 조건을 만족한다. 후보는 $3$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 둘레의 관계를 밝히고 둘레 $30$ cm와 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=22$ cm를 구하면 $2$점",
            partial:
              "둘레 $30$ cm만 구하고 근거가 부족하거나 두 변의 합 계산이 틀리면 $1$점",
            alternative: "세 선분을 각각 절반으로 쓰고 합하는 풀이도 $2$점",
            error:
              "삼각형 $\\mathrm{DEF}$의 둘레 $15$ cm를 삼각형 $\\mathrm{ABC}$의 둘레로 착각하는 오류",
          },
          {
            full: "$a>11$과 $a<15$를 모두 이끌어 $11<a<15$를 쓰면 $2$점",
            partial: "한쪽 부등식만 옳거나 경계값의 포함 여부가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{CA}}$를 문자로 놓거나 표로 하나씩 검사한 풀이도 인정",
            error:
              "삼각형 조건에서 $\\overline{\\mathrm{AB}}=8$을 사용하지 않거나 $a=15$를 포함하는 오류",
          },
          {
            full: "후보 $12,13,14$를 빠짐없이 쓰고 $11,15$가 제외되는 이유를 서술하면 $2$점",
            partial:
              "후보는 맞으나 제외 이유가 없거나 후보 하나를 빠뜨리면 $1$점",
            alternative: "자연수를 모두 나열해 조건을 검사하는 풀이도 인정",
            error: "$a=15$를 세어 $4$개로 답하는 오류",
          },
        ],
      },
      {
        values: [12, 20],
        answer: ["5"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "세 점 $\\mathrm{D},\\mathrm{E},\\mathrm{F}$는 각 변의 중점이므로 중점연결정리에 따라 삼각형 $\\mathrm{DEF}$의 세 변은 각각 삼각형 $\\mathrm{ABC}$의 대응하는 변의 길이의 절반이다.",
          "세 변의 합도 절반이므로 삼각형 $\\mathrm{ABC}$의 둘레는 $20\\times2=40$ cm이다. $\\overline{\\mathrm{AB}}=12$ cm이므로 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=28$ cm이다.",
          "$\\overline{\\mathrm{BC}}=a$ cm라 하면 $\\overline{\\mathrm{CA}}=28-a$ cm이다. $\\overline{\\mathrm{BC}}>\\overline{\\mathrm{CA}}$에서 $a>14$이고, 가장 긴 변 $a$가 나머지 두 변의 합보다 작아야 하므로 $a<12+(28-a)$에서 $a<20$이다.",
          "따라서 $14<a<20$이고 자연수 $a$는 $15,16,17,18,19$이다. $a=14$는 $\\overline{\\mathrm{CA}}$와 같아져 제외되고, $a=20$은 $\\overline{\\mathrm{CA}}=8$이어서 $8+12=20$이 되어 삼각형이 만들어지지 않으므로 제외된다.",
          "검산하면 $a=15$일 때 $\\overline{\\mathrm{CA}}=13$, $a=19$일 때 $\\overline{\\mathrm{CA}}=9$이고 모두 삼각형 조건을 만족한다. 후보는 $5$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 둘레의 관계를 밝히고 둘레 $40$ cm와 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=28$ cm를 구하면 $2$점",
            partial:
              "둘레 $40$ cm만 구하고 근거가 부족하거나 두 변의 합 계산이 틀리면 $1$점",
            alternative: "세 선분을 각각 절반으로 쓰고 합하는 풀이도 $2$점",
            error:
              "둘레를 $20\\div2$로 계산하거나 삼각형 $\\mathrm{DEF}$의 둘레를 그대로 쓰는 오류",
          },
          {
            full: "$a>14$와 $a<20$을 모두 이끌어 $14<a<20$을 쓰면 $2$점",
            partial: "한쪽 부등식만 옳거나 경계값의 포함 여부가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{CA}}$를 문자로 놓거나 표로 하나씩 검사한 풀이도 인정",
            error:
              "삼각형 조건에서 $\\overline{\\mathrm{AB}}=12$를 사용하지 않거나 $a=14$ 또는 $a=20$을 포함하는 오류",
          },
          {
            full: "후보 $15,16,17,18,19$를 빠짐없이 쓰고 $14,20$이 제외되는 이유를 서술하면 $2$점",
            partial:
              "후보는 맞으나 제외 이유가 없거나 후보 하나를 빠뜨리면 $1$점",
            alternative: "자연수를 모두 나열해 조건을 검사하는 풀이도 인정",
            error: "$a=20$을 세어 $6$개로 답하거나 $a=14$를 세는 오류",
          },
        ],
      },
      {
        values: [6, 13],
        answer: ["2"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "세 점 $\\mathrm{D},\\mathrm{E},\\mathrm{F}$는 각 변의 중점이므로 중점연결정리에 따라 삼각형 $\\mathrm{DEF}$의 세 변은 각각 삼각형 $\\mathrm{ABC}$의 대응하는 변의 길이의 절반이다.",
          "세 변의 합도 절반이므로 삼각형 $\\mathrm{ABC}$의 둘레는 $13\\times2=26$ cm이다. $\\overline{\\mathrm{AB}}=6$ cm이므로 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=20$ cm이다.",
          "$\\overline{\\mathrm{BC}}=a$ cm라 하면 $\\overline{\\mathrm{CA}}=20-a$ cm이다. $\\overline{\\mathrm{BC}}>\\overline{\\mathrm{CA}}$에서 $a>10$이고, 가장 긴 변 $a$가 나머지 두 변의 합보다 작아야 하므로 $a<6+(20-a)$에서 $a<13$이다.",
          "따라서 $10<a<13$이고 자연수 $a$는 $11,12$이다. $a=10$은 $\\overline{\\mathrm{CA}}$와 같아져 제외되고, $a=13$은 $\\overline{\\mathrm{CA}}=7$이어서 $7+6=13$이 되어 삼각형이 만들어지지 않으므로 제외된다.",
          "검산하면 $a=11$일 때 $\\overline{\\mathrm{CA}}=9$, $a=12$일 때 $\\overline{\\mathrm{CA}}=8$이고 모두 삼각형 조건을 만족한다. 후보는 $2$개이다.",
        ],
        methods: [
          {
            full: "중점연결정리로 둘레의 관계를 밝히고 둘레 $26$ cm와 $\\overline{\\mathrm{BC}}+\\overline{\\mathrm{CA}}=20$ cm를 구하면 $2$점",
            partial:
              "둘레 $26$ cm만 구하고 근거가 부족하거나 두 변의 합 계산이 틀리면 $1$점",
            alternative: "세 선분을 각각 절반으로 쓰고 합하는 풀이도 $2$점",
            error:
              "삼각형 $\\mathrm{DEF}$의 둘레 $13$ cm를 삼각형 $\\mathrm{ABC}$의 둘레로 착각하는 오류",
          },
          {
            full: "$a>10$과 $a<13$을 모두 이끌어 $10<a<13$을 쓰면 $2$점",
            partial: "한쪽 부등식만 옳거나 경계값의 포함 여부가 틀리면 $1$점",
            alternative:
              "$\\overline{\\mathrm{CA}}$를 문자로 놓거나 표로 하나씩 검사한 풀이도 인정",
            error:
              "삼각형 조건에서 $\\overline{\\mathrm{AB}}=6$을 사용하지 않거나 $a=10$ 또는 $a=13$을 포함하는 오류",
          },
          {
            full: "후보 $11,12$를 빠짐없이 쓰고 $10,13$이 제외되는 이유를 서술하면 $2$점",
            partial:
              "후보는 맞으나 제외 이유가 없거나 후보 하나를 빠뜨리면 $1$점",
            alternative: "자연수를 모두 나열해 조건을 검사하는 풀이도 인정",
            error: "$a=13$을 세어 $3$개로 답하는 오류",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20704-formula-7b106334b674",
    grade: "중2",
    section: "삼각형의 두 변의 중점을 연결한 선분",
    difficulty: "심화중",
    title: "중점삼각형의 변이 정수가 되는 세 번째 변의 가능한 값 모두 구하기",
    insight:
      "중점연결 성질로 중점삼각형의 변이 원래 변의 절반임을 이용해 정수 조건(세 번째 변이 짝수)과 둘레 상한을 변환하고, 이를 삼각형이 존재할 조건(두 변의 차보다 크고 합보다 작음)과 결합해 후보를 빠짐없이 가려야 한다. 서로 독립적인 두 판단을 연결해야 한다.",
    prerequisites: ["m1-02-02-c5"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[m]]$, $\\overline{\\mathrm{AC}}=[[n]]$이고 $\\overline{\\mathrm{BC}}$의 길이 $x$는 자연수이다. 세 변의 중점을 이어 만든 삼각형의 세 변의 길이가 모두 자연수이고 그 둘레가 $[[l]]$ 이하일 때, 가능한 $x$의 값을 모두 구하시오. 답의 근거도 함께 쓰시오.",
    parameters: ["m", "n", "l"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "100"] }],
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
        ["<"],
        [
          ["call", "abs", [["arithmetic", "-", ["var", "m"], ["var", "n"]]]],
          ["var", "x"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["arithmetic", "+", ["var", "m"], ["var", "n"]],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "+", ["var", "m"], ["var", "n"]],
            ["var", "x"],
          ],
          ["arithmetic", "*", ["int", "2"], ["var", "l"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [10, 14, 17],
        answer: ["6", "8", "10"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "삼각형 $\\mathrm{ABC}$에서 두 변의 중점을 이은 선분은 나머지 한 변과 평행하고 길이는 그 절반이다. 따라서 중점삼각형의 세 변은 $\\frac{1}{2}\\overline{\\mathrm{AB}}=5$, $\\frac{1}{2}\\overline{\\mathrm{AC}}=7$, $\\frac{1}{2}\\overline{\\mathrm{BC}}=\\frac{x}{2}$이다.",
          "세 변이 모두 자연수이려면 $\\frac{x}{2}$가 자연수여야 하므로 $x$는 짝수이다.",
          "삼각형 $\\mathrm{ABC}$가 만들어지려면 가장 긴 변이 나머지 두 변의 합보다 작아야 하므로 $14-10<x<14+10$, 즉 $4<x<24$이다.",
          "둘레 조건은 $5+7+\\frac{x}{2}\\le 17$이므로 $\\frac{x}{2}\\le 5$, 즉 $x\\le 10$이다. 둘레가 $17$ 이하이므로 $x=10$도 포함된다.",
          "짝수 후보 $6$, $8$, $10$의 중점삼각형 변은 각각 $(5,7,3)$, $(5,7,4)$, $(5,7,5)$이고 모두 삼각형이 되며 둘레는 $15$, $16$, $17$이다. $x=4$는 $5+2$가 $7$과 같아 삼각형이 되지 않으므로 제외된다. 따라서 답은 $6$, $8$, $10$이다.",
        ],
        methods: [
          {
            full: "중점삼각형의 변이 $5$, $7$, $\\frac{x}{2}$임을 쓰고 $x$가 짝수임을 밝힘 ($2$점)",
            partial: "변의 길이는 옳게 구했으나 짝수 조건을 빠뜨림 ($1$점)",
            alternative:
              "중점삼각형 자체에 삼각형 조건 $7-5<\\frac{x}{2}<12$를 적용해도 인정",
            error:
              "변을 절반이 아니라 그대로 쓰거나 짝수 조건 없이 모든 자연수를 후보로 삼음",
          },
          {
            full: "삼각형 조건 $4<x<24$를 구함 ($2$점)",
            partial: "한쪽 경계만 쓰거나 경계값 $4$를 포함함 ($1$점)",
            alternative:
              "원래 삼각형 또는 중점삼각형 어느 쪽에서든 같은 범위를 얻으면 인정",
            error: "등호를 넣어 $x=4$를 후보로 남김",
          },
          {
            full: "둘레 조건으로 $x\\le 10$을 구하고 짝수 후보를 완전히 정리함 ($2$점)",
            partial:
              "부등식은 옳으나 후보 정리에서 하나를 빠뜨리거나 잘못 넣음 ($1$점)",
            alternative:
              "후보 $6$, $8$, $10$을 직접 대입해 조건 확인하는 풀이도 인정",
            error: "$x=10$을 등호 때문에 제외하거나 둘레를 $x$ 자체로 계산함",
          },
        ],
      },
      {
        values: [12, 18, 21],
        answer: ["8", "10", "12"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "중점연결 정리에 의해 중점삼각형의 세 변은 $6$, $9$, $\\frac{x}{2}$이다.",
          "세 변이 자연수가 되려면 $\\frac{x}{2}$가 자연수여야 하므로 $x$는 짝수이다.",
          "삼각형 $\\mathrm{ABC}$의 조건은 $18-12<x<18+12$이므로 $6<x<30$이다.",
          "둘레 조건 $6+9+\\frac{x}{2}\\le 21$에서 $\\frac{x}{2}\\le 6$, 즉 $x\\le 12$이다. 둘레가 $21$ 이하이므로 $x=12$도 포함된다.",
          "짝수 후보 $8$, $10$, $12$의 중점삼각형 변은 $(6,9,4)$, $(6,9,5)$, $(6,9,6)$이며 모두 삼각형이 되고 둘레는 $19$, $20$, $21$이다. $x=6$은 $6+3$이 $9$와 같아 삼각형이 되지 않으므로 제외된다. 따라서 답은 $8$, $10$, $12$이다.",
        ],
        methods: [
          {
            full: "중점삼각형의 변이 $6$, $9$, $\\frac{x}{2}$임을 쓰고 $x$가 짝수임을 밝힘 ($2$점)",
            partial: "변의 길이는 옳으나 짝수 조건이 없음 ($1$점)",
            alternative: "중점삼각형에 $9-6<\\frac{x}{2}<15$를 적용해도 인정",
            error: "절반 길이를 쓰지 않고 $12$, $18$을 그대로 사용함",
          },
          {
            full: "삼각형 조건 $6<x<30$을 구함 ($2$점)",
            partial: "한쪽 경계만 쓰거나 $x=6$을 포함함 ($1$점)",
            alternative: "어느 삼각형에서든 같은 범위를 얻으면 인정",
            error: "경계값 $6$을 후보에 넣음",
          },
          {
            full: "둘레 조건으로 $x\\le 12$를 구하고 짝수 후보를 완전히 정리함 ($2$점)",
            partial: "부등식은 옳으나 후보 정리에 누락이나 초과가 있음 ($1$점)",
            alternative: "후보를 직접 대입하여 둘레를 확인하는 풀이도 인정",
            error: "$x=12$를 제외하거나 중점삼각형 둘레를 $x$로 착각함",
          },
        ],
      },
      {
        values: [16, 6, 18],
        answer: ["12", "14"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "중점연결 정리에 의해 중점삼각형의 세 변은 $8$, $3$, $\\frac{x}{2}$이다.",
          "세 변이 자연수이려면 $\\frac{x}{2}$가 자연수여야 하므로 $x$는 짝수이다.",
          "삼각형 $\\mathrm{ABC}$의 조건은 $16-6<x<16+6$이므로 $10<x<22$이다.",
          "둘레 조건 $8+3+\\frac{x}{2}\\le 18$에서 $\\frac{x}{2}\\le 7$, 즉 $x\\le 14$이다. 둘레가 $18$ 이하이므로 $x=14$도 포함된다.",
          "짝수 후보 $12$, $14$의 중점삼각형 변은 $(8,3,6)$, $(8,3,7)$이며 모두 삼각형이 되고 둘레는 $17$, $18$이다. $x=10$은 $3+5$가 $8$과 같아 삼각형이 되지 않으므로 제외되고, $x=16$은 둘레가 $19$로 $18$을 넘는다. 따라서 답은 $12$, $14$이다.",
        ],
        methods: [
          {
            full: "중점삼각형의 변이 $8$, $3$, $\\frac{x}{2}$임을 쓰고 $x$가 짝수임을 밝힘 ($2$점)",
            partial: "변의 길이는 옳으나 짝수 조건이 없음 ($1$점)",
            alternative: "중점삼각형에 $8-3<\\frac{x}{2}<11$을 적용해도 인정",
            error: "변을 절반으로 줄이지 않고 $16$, $6$을 그대로 사용함",
          },
          {
            full: "삼각형 조건 $10<x<22$를 구함 ($2$점)",
            partial: "한쪽 경계만 쓰거나 $x=10$을 포함함 ($1$점)",
            alternative: "어느 삼각형에서든 같은 범위를 얻으면 인정",
            error: "$6<x<22$처럼 짧은 변과 긴 변의 차를 잘못 계산함",
          },
          {
            full: "둘레 조건으로 $x\\le 14$를 구하고 짝수 후보를 완전히 정리함 ($2$점)",
            partial: "부등식은 옳으나 후보 정리에 누락이나 초과가 있음 ($1$점)",
            alternative: "후보를 직접 대입하여 확인하는 풀이도 인정",
            error: "$x=14$를 제외하거나 $x=10$을 후보로 남김",
          },
        ],
      },
      {
        values: [20, 8, 22],
        answer: ["14", "16"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "중점연결 정리에 의해 중점삼각형의 세 변은 $10$, $4$, $\\frac{x}{2}$이다.",
          "세 변이 자연수이려면 $\\frac{x}{2}$가 자연수여야 하므로 $x$는 짝수이다.",
          "삼각형 $\\mathrm{ABC}$의 조건은 $20-8<x<20+8$이므로 $12<x<28$이다.",
          "둘레 조건 $10+4+\\frac{x}{2}\\le 22$에서 $\\frac{x}{2}\\le 8$, 즉 $x\\le 16$이다. 둘레가 $22$ 이하이므로 $x=16$도 포함된다.",
          "짝수 후보 $14$, $16$의 중점삼각형 변은 $(10,4,7)$, $(10,4,8)$이며 모두 삼각형이 되고 둘레는 $21$, $22$이다. $x=12$는 $4+6$이 $10$과 같아 삼각형이 되지 않으므로 제외되고, $x=18$은 둘레가 $23$으로 $22$를 넘는다. 따라서 답은 $14$, $16$이다.",
        ],
        methods: [
          {
            full: "중점삼각형의 변이 $10$, $4$, $\\frac{x}{2}$임을 쓰고 $x$가 짝수임을 밝힘 ($2$점)",
            partial: "변의 길이는 옳으나 짝수 조건이 없음 ($1$점)",
            alternative: "중점삼각형에 $10-4<\\frac{x}{2}<14$를 적용해도 인정",
            error: "변을 절반으로 줄이지 않고 $20$, $8$을 그대로 사용함",
          },
          {
            full: "삼각형 조건 $12<x<28$을 구함 ($2$점)",
            partial: "한쪽 경계만 쓰거나 $x=12$를 포함함 ($1$점)",
            alternative: "어느 삼각형에서든 같은 범위를 얻으면 인정",
            error: "경계값 $12$를 후보에 넣음",
          },
          {
            full: "둘레 조건으로 $x\\le 16$을 구하고 짝수 후보를 완전히 정리함 ($2$점)",
            partial: "부등식은 옳으나 후보 정리에 누락이나 초과가 있음 ($1$점)",
            alternative: "후보를 직접 대입하여 둘레를 확인하는 풀이도 인정",
            error:
              "$x=16$을 제외하거나 둘레 계산에서 $\\frac{x}{2}$ 대신 $x$를 더함",
          },
        ],
      },
    ],
  },
];

export const m207part1Wave2ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
