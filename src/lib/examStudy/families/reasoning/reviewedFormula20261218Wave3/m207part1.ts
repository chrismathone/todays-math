import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20701-formula-59743a81202a",
    grade: "중2",
    section: "삼각형에서 평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    title: "평행선 분할점의 정수 길이 조건과 둘레 비교로 가능한 위치 모두 찾기",
    insight:
      "$\\overline{\\mathrm{DE}}$와 $\\overline{\\mathrm{AE}}$가 동시에 자연수가 되는 두 나눗셈 조건을 최소공배수로 결합해야 한다. 여기에 사다리꼴과 작은 삼각형의 둘레 비교라는 대소 조건을 더해 후보를 걸러야 한다. 마지막으로 조건을 만족하는 값을 빠짐없이 나열하고 그 완전성을 보여야 한다.",
    prerequisites: ["m1-01-04-c2", "m1-02-02-c5"],
    template:
      "$\\triangle\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[a]]$ cm, $\\overline{\\mathrm{BC}}=[[b]]$ cm, $\\overline{\\mathrm{CA}}=[[c]]$ cm이다. 점 $\\mathrm{D}$는 $\\overline{\\mathrm{AB}}$ 위의 점으로 $\\mathrm{A}$, $\\mathrm{B}$가 아니다. $\\mathrm{D}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선이 $\\overline{\\mathrm{AC}}$와 만나는 점을 $\\mathrm{E}$라 한다. $\\overline{\\mathrm{AD}}=x$ cm는 자연수이고, 다음 두 조건을 모두 만족한다. (가) $\\overline{\\mathrm{DE}}$와 $\\overline{\\mathrm{AE}}$의 길이는 모두 자연수(cm)이다. (나) 사다리꼴 $\\mathrm{DBCE}$의 둘레는 $\\triangle\\mathrm{ADE}$의 둘레보다 길다. 가능한 $x$의 값을 모두 구하시오. 다른 값이 될 수 없는 이유를 포함하여 풀이 과정을 근거와 함께 서술하시오.",
    parameters: ["a", "b", "c"],
    domains: [
      {
        name: "x",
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
            "%",
            ["arithmetic", "*", ["var", "b"], ["var", "x"]],
            ["var", "a"],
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
            ["arithmetic", "*", ["var", "c"], ["var", "x"]],
            ["var", "a"],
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
            "+",
            [
              "arithmetic",
              "+",
              [
                "arithmetic",
                "+",
                ["arithmetic", "-", ["var", "a"], ["var", "x"]],
                ["var", "b"],
              ],
              [
                "arithmetic",
                "-",
                ["var", "c"],
                [
                  "arithmetic",
                  "/",
                  ["arithmetic", "*", ["var", "c"], ["var", "x"]],
                  ["var", "a"],
                ],
              ],
            ],
            [
              "arithmetic",
              "/",
              ["arithmetic", "*", ["var", "b"], ["var", "x"]],
              ["var", "a"],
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
                ["arithmetic", "+", ["var", "a"], ["var", "b"]],
                ["var", "c"],
              ],
              ["var", "x"],
            ],
            ["var", "a"],
          ],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [60, 40, 45],
        answer: ["12", "24", "36"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle\\mathrm{ADE}$와 $\\triangle\\mathrm{ABC}$는 닮음이고 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DE}}:\\overline{\\mathrm{BC}}=\\overline{\\mathrm{AE}}:\\overline{\\mathrm{AC}}$가 성립한다.",
          "$x:60=\\overline{\\mathrm{DE}}:40$에서 $\\overline{\\mathrm{DE}}=\\frac{2}{3}x$이고, $x:60=\\overline{\\mathrm{AE}}:45$에서 $\\overline{\\mathrm{AE}}=\\frac{3}{4}x$이다.",
          "(가)에서 $\\frac{2}{3}x$와 $\\frac{3}{4}x$가 모두 자연수여야 하므로 $x$는 $3$과 $4$의 공배수, 곧 $12$의 배수이다. 점 D는 A, B가 아니므로 $0<x<60$이고 후보는 $12,24,36,48$뿐이다. 다른 자연수는 두 길이 중 적어도 하나가 자연수가 아니므로 될 수 없다.",
          "$\\triangle\\mathrm{ADE}$의 둘레는 $x+\\frac{2}{3}x+\\frac{3}{4}x=\\frac{29}{12}x$이다. 사다리꼴 DBCE의 둘레는 $(60-x)+40+\\left(45-\\frac{3}{4}x\\right)+\\frac{2}{3}x=145-\\frac{13}{12}x$이다. (나)에서 $145-\\frac{13}{12}x>\\frac{29}{12}x$이므로 $x<\\frac{290}{7}$, 곧 $x<41.4$ 정도이다.",
          "후보를 검산하면 $x=12$일 때 $29$와 $132$, $x=24$일 때 $58$과 $119$, $x=36$일 때 $87$과 $106$으로 사다리꼴의 둘레가 더 길다. $x=48$일 때는 $116$과 $93$으로 사다리꼴의 둘레가 더 짧아 제외된다. 따라서 $x=12,24,36$이다.",
        ],
        methods: [
          {
            full: "($2$점) 닮음비로 $\\overline{\\mathrm{DE}}=\\frac{2}{3}x$, $\\overline{\\mathrm{AE}}=\\frac{3}{4}x$를 바르게 세운다.",
            partial:
              "($1$점) 닮음 또는 평행선 비례관계는 쓰지만 한 길이만 맞거나 계산 실수가 있다.",
            alternative:
              "$k=\\frac{x}{60}$로 놓고 $\\overline{\\mathrm{DE}}=40k$, $\\overline{\\mathrm{AE}}=45k$로 나타내도 같은 점수를 준다.",
            error:
              "$\\overline{\\mathrm{AD}}:\\overline{\\mathrm{DB}}$를 $\\overline{\\mathrm{DE}}:\\overline{\\mathrm{BC}}$와 같다고 놓는 오류가 있다. 닮음비는 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}$이다.",
          },
          {
            full: "($2$점) $x$가 $12$의 배수임을 설명하고 $0<x<60$에서 후보 $12,24,36,48$을 모두 구하며 다른 값이 불가능한 이유를 쓴다.",
            partial:
              "($1$점) 후보를 일부 빠뜨리거나, 후보만 나열하고 다른 값이 안 되는 이유가 없다.",
            alternative:
              "$x=3a$, $x=4b$ 꼴로 두고 최소공배수를 이용한 풀이도 인정한다.",
            error:
              "공약수와 공배수를 혼동하거나, 양끝 값 $60$을 후보에 넣는다.",
          },
          {
            full: "($2$점) 두 둘레 $\\frac{29}{12}x$와 $145-\\frac{13}{12}x$를 세우고 부등식을 풀어 후보를 걸러 $x=12,24,36$을 얻는다.",
            partial:
              "($1$점) 한 둘레만 맞거나 부등식은 맞게 풀었으나 후보 대입이 빠진다.",
            alternative: "후보 네 개를 직접 대입하여 둘레를 비교해도 만점이다.",
            error:
              "사다리꼴의 둘레에 $\\overline{\\mathrm{DE}}$를 빠뜨리거나, $\\overline{\\mathrm{CE}}$를 $\\frac{3}{4}x$로 착각한다.",
          },
        ],
      },
      {
        values: [48, 32, 36],
        answer: ["12", "24"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle\\mathrm{ADE}$와 $\\triangle\\mathrm{ABC}$는 닮음이고 대응하는 변의 길이의 비가 같다.",
          "$x:48=\\overline{\\mathrm{DE}}:32$에서 $\\overline{\\mathrm{DE}}=\\frac{2}{3}x$이고, $x:48=\\overline{\\mathrm{AE}}:36$에서 $\\overline{\\mathrm{AE}}=\\frac{3}{4}x$이다.",
          "두 길이가 모두 자연수이려면 $x$는 $12$의 배수이다. D는 A, B가 아니므로 $0<x<48$이고 후보는 $12,24,36$이다. 이 밖의 자연수는 $\\frac{2}{3}x$ 또는 $\\frac{3}{4}x$가 자연수가 되지 않는다.",
          "$\\triangle\\mathrm{ADE}$의 둘레는 $\\frac{29}{12}x$이고, 사다리꼴 DBCE의 둘레는 $(48-x)+32+\\left(36-\\frac{3}{4}x\\right)+\\frac{2}{3}x=116-\\frac{13}{12}x$이다. (나)에서 $116-\\frac{13}{12}x>\\frac{29}{12}x$이므로 $x<\\frac{232}{7}$, 곧 $x<33.1$ 정도이다.",
          "검산하면 $x=12$일 때 $29$와 $103$, $x=24$일 때 $58$과 $90$으로 사다리꼴의 둘레가 더 길다. $x=36$일 때는 $87$과 $77$로 사다리꼴의 둘레가 더 짧아 제외된다. 따라서 $x=12,24$이다.",
        ],
        methods: [
          {
            full: "($2$점) 닮음비로 $\\overline{\\mathrm{DE}}=\\frac{2}{3}x$, $\\overline{\\mathrm{AE}}=\\frac{3}{4}x$를 바르게 구한다.",
            partial: "($1$점) 비례식은 바르게 세우나 한 길이만 맞다.",
            alternative:
              "$k=\\frac{x}{48}$로 두고 $\\overline{\\mathrm{DE}}=32k$, $\\overline{\\mathrm{AE}}=36k$로 나타내도 인정한다.",
            error:
              "$\\overline{\\mathrm{AD}}:\\overline{\\mathrm{DB}}$를 닮음비로 사용한다.",
          },
          {
            full: "($2$점) $x$가 $12$의 배수임과 $0<x<48$에서 후보 $12,24,36$을 구하고 다른 값이 안 되는 이유를 쓴다.",
            partial:
              "($1$점) 후보는 맞으나 이유가 없거나, 후보를 하나 빠뜨린다.",
            alternative:
              "$3$의 배수이면서 $4$의 배수라는 조건을 따로 설명하는 풀이도 인정한다.",
            error: "$x=48$을 후보에 포함한다. D는 B가 아니므로 제외된다.",
          },
          {
            full: "($2$점) 두 둘레 $\\frac{29}{12}x$와 $116-\\frac{13}{12}x$를 세우고 비교하여 $x=12,24$를 얻는다.",
            partial: "($1$점) 둘레식은 맞으나 후보 걸러내기가 불완전하다.",
            alternative: "후보 $12,24,36$을 직접 대입하여 비교해도 만점이다.",
            error: "둘레 비교에서 부등호 방향을 반대로 쓴다.",
          },
        ],
      },
      {
        values: [40, 30, 25],
        answer: ["8", "16", "24"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle\\mathrm{ADE}$와 $\\triangle\\mathrm{ABC}$는 닮음이다.",
          "$x:40=\\overline{\\mathrm{DE}}:30$에서 $\\overline{\\mathrm{DE}}=\\frac{3}{4}x$이고, $x:40=\\overline{\\mathrm{AE}}:25$에서 $\\overline{\\mathrm{AE}}=\\frac{5}{8}x$이다.",
          "$\\frac{3}{4}x$와 $\\frac{5}{8}x$가 자연수이려면 $x$는 $4$의 배수이면서 $8$의 배수여야 하므로 $8$의 배수이다. D는 A, B가 아니므로 $0<x<40$이고 후보는 $8,16,24,32$이다. 다른 자연수는 두 길이가 동시에 자연수가 되지 못한다.",
          "$\\triangle\\mathrm{ADE}$의 둘레는 $x+\\frac{3}{4}x+\\frac{5}{8}x=\\frac{19}{8}x$이다. 사다리꼴 DBCE의 둘레는 $(40-x)+30+\\left(25-\\frac{5}{8}x\\right)+\\frac{3}{4}x=95-\\frac{7}{8}x$이다. (나)에서 $95-\\frac{7}{8}x>\\frac{19}{8}x$이므로 $x<\\frac{380}{13}$, 곧 $x<29.2$ 정도이다.",
          "검산하면 $x=8$일 때 $19$와 $88$, $x=16$일 때 $38$과 $81$, $x=24$일 때 $57$과 $74$로 사다리꼴의 둘레가 더 길다. $x=32$일 때는 $76$과 $67$로 더 짧아 제외된다. 따라서 $x=8,16,24$이다.",
        ],
        methods: [
          {
            full: "($2$점) 닮음비로 $\\overline{\\mathrm{DE}}=\\frac{3}{4}x$, $\\overline{\\mathrm{AE}}=\\frac{5}{8}x$를 바르게 구한다.",
            partial: "($1$점) 비례식은 맞으나 한 길이만 맞다.",
            alternative:
              "$k=\\frac{x}{40}$로 두고 $\\overline{\\mathrm{DE}}=30k$, $\\overline{\\mathrm{AE}}=25k$로 나타내도 인정한다.",
            error:
              "$\\overline{\\mathrm{AE}}$의 비율을 $\\frac{25}{30}$ 등 잘못된 대응변으로 계산한다.",
          },
          {
            full: "($2$점) $x$가 $8$의 배수임과 후보 $8,16,24,32$를 구하고 다른 값이 안 되는 이유를 쓴다.",
            partial: "($1$점) 후보 일부만 구하거나 이유가 빠진다.",
            alternative:
              "$\\frac{5}{8}x$가 자연수이면 $x$가 $8$의 배수가 됨을 이용한 풀이도 인정한다.",
            error: "$\\frac{3}{4}x$만 보고 $x$를 $4$의 배수로 처리한다.",
          },
          {
            full: "($2$점) 두 둘레 $\\frac{19}{8}x$와 $95-\\frac{7}{8}x$를 세우고 비교하여 $x=8,16,24$를 얻는다.",
            partial: "($1$점) 둘레식은 맞으나 후보 걸러내기가 불완전하다.",
            alternative: "후보를 직접 대입하여 비교해도 만점이다.",
            error:
              "사다리꼴의 둘레에서 $\\overline{\\mathrm{DB}}$ 또는 $\\overline{\\mathrm{CE}}$를 빠뜨린다.",
          },
        ],
      },
      {
        values: [30, 20, 24],
        answer: ["15"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle\\mathrm{ADE}$와 $\\triangle\\mathrm{ABC}$는 닮음이다.",
          "$x:30=\\overline{\\mathrm{DE}}:20$에서 $\\overline{\\mathrm{DE}}=\\frac{2}{3}x$이고, $x:30=\\overline{\\mathrm{AE}}:24$에서 $\\overline{\\mathrm{AE}}=\\frac{4}{5}x$이다.",
          "두 길이가 모두 자연수이려면 $x$는 $3$과 $5$의 공배수, 곧 $15$의 배수이다. D는 A, B가 아니므로 $0<x<30$이고 후보는 $15$뿐이다. $30$은 점 B에 해당하므로 제외되고, 다른 자연수는 조건 (가)를 만족하지 못한다.",
          "$\\triangle\\mathrm{ADE}$의 둘레는 $x+\\frac{2}{3}x+\\frac{4}{5}x=\\frac{37}{15}x$이다. 사다리꼴 DBCE의 둘레는 $(30-x)+20+\\left(24-\\frac{4}{5}x\\right)+\\frac{2}{3}x=74-\\frac{17}{15}x$이다. (나)에서 $74-\\frac{17}{15}x>\\frac{37}{15}x$이므로 $x<\\frac{185}{9}$, 곧 $x<20.6$ 정도이다.",
          "$x=15$일 때 $\\triangle\\mathrm{ADE}$의 둘레는 $37$이고 사다리꼴의 둘레는 $57$이므로 (나)를 만족한다. 따라서 $x=15$이다.",
        ],
        methods: [
          {
            full: "($2$점) 닮음비로 $\\overline{\\mathrm{DE}}=\\frac{2}{3}x$, $\\overline{\\mathrm{AE}}=\\frac{4}{5}x$를 바르게 구한다.",
            partial: "($1$점) 비례식은 맞으나 한 길이만 맞다.",
            alternative:
              "$k=\\frac{x}{30}$로 두고 $\\overline{\\mathrm{DE}}=20k$, $\\overline{\\mathrm{AE}}=24k$로 나타내도 인정한다.",
            error:
              "$\\overline{\\mathrm{AD}}:\\overline{\\mathrm{DB}}$를 닮음비로 쓴다.",
          },
          {
            full: "($2$점) $x$가 $15$의 배수이고 $0<x<30$이므로 후보가 $15$뿐임을 설명한다.",
            partial: "($1$점) $15$를 구하나 $30$을 제외하는 이유가 없다.",
            alternative: "$3$과 $5$의 최소공배수를 이용한 풀이도 인정한다.",
            error: "$x=30$을 후보에 포함한다.",
          },
          {
            full: "($2$점) 두 둘레 $\\frac{37}{15}x$와 $74-\\frac{17}{15}x$를 세우고 $x=15$가 (나)를 만족함을 확인한다.",
            partial: "($1$점) 둘레식은 맞으나 $x=15$의 검산이 없다.",
            alternative:
              "$x=15$를 직접 대입하여 $37$과 $57$을 비교해도 만점이다.",
            error: "사다리꼴의 둘레에서 $\\overline{\\mathrm{DE}}$를 빠뜨린다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20703-formula-00634945768c",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화중",
    title: "세 평행선에서 자연수 길이 조건을 만족하는 선분 모두 찾기",
    insight:
      "평행선 사이의 비례식을 세운 뒤 두 선분이 모두 자연수라는 정수 조건과 두 선분의 길이 차 조건을 함께 만족하는 후보를 빠짐없이 가려내야 한다. 비례식에서 얻은 관계로 정수 배수 구조를 판단하고, 부등 조건으로 후보를 걸러 완전성도 확인해야 하므로 한 번의 대입이나 식 하나로는 풀 수 없다.",
    prerequisites: ["m1-01-03-c2"],
    template:
      "서로 평행한 세 직선 $l$, $m$, $n$이 위에서부터 차례로 놓여 있다. 두 직선이 이 세 직선과 만나는 점을 각각 위에서부터 $\\mathrm{A},\\mathrm{B},\\mathrm{C}$와 $\\mathrm{D},\\mathrm{E},\\mathrm{F}$라 하자. $\\overline{\\mathrm{AC}}=[[s]]$, $\\overline{\\mathrm{DF}}=[[t]]$이고 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{DE}}$, $\\overline{\\mathrm{EF}}$의 길이는 모두 자연수이다. 또 $\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}\\ge [[k]]$일 때, 가능한 $\\overline{\\mathrm{AB}}$의 길이를 모두 구하시오. 답의 근거를 평행선 사이의 선분의 길이의 비를 이용하여 쓰시오.",
    parameters: ["s", "t", "k"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "40"] },
      { name: "y", low: ["int", "1"], high: ["int", "40"] },
    ],
    conditions: [
      [
        "compare",
        [">="],
        [
          ["var", "x"],
          ["int", "1"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["var", "x"],
          ["arithmetic", "-", ["var", "s"], ["int", "1"]],
        ],
      ],
      [
        "compare",
        [">="],
        [
          ["var", "y"],
          ["int", "1"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["var", "y"],
          ["arithmetic", "-", ["var", "t"], ["int", "1"]],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "*", ["var", "x"], ["var", "t"]],
          ["arithmetic", "*", ["var", "y"], ["var", "s"]],
        ],
      ],
      [
        "compare",
        [">="],
        [
          ["arithmetic", "-", ["var", "y"], ["var", "x"]],
          ["var", "k"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [12, 18, 2],
        answer: ["4", "6", "8", "10"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "세 직선 $l$, $m$, $n$이 서로 평행하므로 두 직선이 잘린 선분의 길이의 비는 같다. 따라서 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=\\overline{\\mathrm{AC}}:\\overline{\\mathrm{DF}}=12:18=2:3$이다.",
          "이 비례식에서 $\\overline{\\mathrm{DE}}=\\frac{3}{2}\\overline{\\mathrm{AB}}$이다. $\\overline{\\mathrm{DE}}$가 자연수이려면 $\\overline{\\mathrm{AB}}$가 $2$의 배수, 즉 짝수여야 한다.",
          "$\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}=\\frac{1}{2}\\overline{\\mathrm{AB}}$이므로 조건 $\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}\\ge 2$에서 $\\overline{\\mathrm{AB}}\\ge 4$이다. 등호가 성립하는 $\\overline{\\mathrm{AB}}=4$도 포함된다.",
          "$\\overline{\\mathrm{BC}}=12-\\overline{\\mathrm{AB}}$가 자연수이므로 $\\overline{\\mathrm{BC}}\\ge 1$이고, 따라서 $\\overline{\\mathrm{AB}}\\le 11$이다. $4$ 이상 $11$ 이하의 짝수는 $4,6,8,10$뿐이어서 후보가 빠짐없이 정해진다.",
          "검산하면 $\\overline{\\mathrm{AB}}=4$일 때 $\\overline{\\mathrm{DE}}=6$이고 $\\overline{\\mathrm{EF}}=12$이다. $\\overline{\\mathrm{AB}}=10$일 때 $\\overline{\\mathrm{DE}}=15$이고 $\\overline{\\mathrm{EF}}=3$으로 모두 자연수이다. 답은 $4,6,8,10$이다.",
        ],
        methods: [
          {
            full: "$2$점: 평행선 사이의 선분의 길이의 비로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=2:3$을 세우고 $\\overline{\\mathrm{DE}}=\\frac{3}{2}\\overline{\\mathrm{AB}}$로 나타낸다.",
            partial:
              "$1$점: 비례 관계는 쓰나 $\\overline{\\mathrm{AC}}:\\overline{\\mathrm{DF}}$를 약분하지 못하거나 식 변형이 불완전하다.",
            alternative:
              "$\\overline{\\mathrm{AB}}=2k$, $\\overline{\\mathrm{DE}}=3k$로 두고 $\\overline{\\mathrm{BC}}=12-2k$, $\\overline{\\mathrm{EF}}=18-3k$로 푸는 풀이도 동일하게 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}:\\overline{\\mathrm{BC}}=\\overline{\\mathrm{AC}}:\\overline{\\mathrm{DF}}$처럼 대응하지 않는 선분을 짝지어 비례식을 세운다.",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}$가 짝수, $\\overline{\\mathrm{AB}}\\ge 4$(등호 포함), $\\overline{\\mathrm{AB}}\\le 11$의 세 제한을 모두 얻는다.",
            partial:
              "$1$점: 제한 중 한두 가지를 빠뜨리거나 $\\overline{\\mathrm{AB}}\\ge 4$의 등호를 제외한다.",
            alternative:
              "$k$를 이용해 $k\\ge 2$, $k\\le 5$를 얻는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BC}}\\ge 1$ 조건을 쓰지 않아 $\\overline{\\mathrm{AB}}=12$ 등을 포함시킨다.",
          },
          {
            full: "$2$점: 가능한 값 $4,6,8,10$을 빠짐없이 나열하고 $\\overline{\\mathrm{EF}}$가 자연수임을 확인한다.",
            partial: "$1$점: 후보를 일부만 쓰거나 값은 맞지만 확인이 없다.",
            alternative:
              "표로 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{DE}}$, $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{EF}}$를 모두 채워 확인하는 방법도 인정한다.",
            error:
              "홀수인 $\\overline{\\mathrm{AB}}$도 후보에 넣거나 $\\overline{\\mathrm{AB}}=2$를 포함시킨다.",
          },
        ],
      },
      {
        values: [15, 20, 1],
        answer: ["3", "6", "9", "12"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "세 직선이 서로 평행하므로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=\\overline{\\mathrm{AC}}:\\overline{\\mathrm{DF}}=15:20=3:4$이다.",
          "따라서 $\\overline{\\mathrm{DE}}=\\frac{4}{3}\\overline{\\mathrm{AB}}$이다. $\\overline{\\mathrm{DE}}$가 자연수이려면 $\\overline{\\mathrm{AB}}$가 $3$의 배수여야 한다.",
          "$\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}=\\frac{1}{3}\\overline{\\mathrm{AB}}$이다. $\\overline{\\mathrm{AB}}$가 $3$의 배수이면 이 값은 항상 $1$ 이상이므로 조건 $\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}\\ge 1$은 추가 제한을 주지 않는다.",
          "$\\overline{\\mathrm{BC}}=15-\\overline{\\mathrm{AB}}\\ge 1$에서 $\\overline{\\mathrm{AB}}\\le 14$이다. $14$ 이하의 $3$의 배수는 $3,6,9,12$이다.",
          "검산하면 $\\overline{\\mathrm{AB}}=3$일 때 $\\overline{\\mathrm{DE}}=4$, $\\overline{\\mathrm{EF}}=16$이다. $\\overline{\\mathrm{AB}}=12$일 때 $\\overline{\\mathrm{DE}}=16$, $\\overline{\\mathrm{EF}}=4$로 모두 자연수이다. 답은 $3,6,9,12$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=3:4$를 세우고 $\\overline{\\mathrm{DE}}=\\frac{4}{3}\\overline{\\mathrm{AB}}$로 나타낸다.",
            partial: "$1$점: 비례식은 세웠으나 약분이나 변형에서 오류가 있다.",
            alternative:
              "$\\overline{\\mathrm{AB}}=3k$, $\\overline{\\mathrm{DE}}=4k$로 두는 풀이도 인정한다.",
            error:
              "비를 $4:3$으로 거꾸로 적어 $\\overline{\\mathrm{DE}}$를 $\\frac{3}{4}\\overline{\\mathrm{AB}}$로 쓴다.",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}$가 $3$의 배수, 부등 조건이 항상 성립함, $\\overline{\\mathrm{AB}}\\le 14$를 모두 얻는다.",
            partial:
              "$1$점: $3$의 배수 조건 또는 $\\overline{\\mathrm{BC}}\\ge 1$ 중 하나만 처리한다.",
            alternative: "$k\\le 4$를 얻는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}\\ge 1$에서 새로운 하한이 생긴다고 보고 값을 제외한다.",
          },
          {
            full: "$2$점: $3,6,9,12$를 빠짐없이 나열하고 $\\overline{\\mathrm{EF}}$가 자연수임을 확인한다.",
            partial: "$1$점: 후보 일부 누락 또는 확인 생략.",
            alternative: "표를 이용한 확인도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=15$를 포함시킨다. 이때 $\\overline{\\mathrm{BC}}$가 자연수가 아니다.",
          },
        ],
      },
      {
        values: [14, 21, 3],
        answer: ["6", "8", "10", "12"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "평행한 세 직선 $l$, $m$, $n$에서 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=\\overline{\\mathrm{AC}}:\\overline{\\mathrm{DF}}=14:21=2:3$이다.",
          "따라서 $\\overline{\\mathrm{DE}}=\\frac{3}{2}\\overline{\\mathrm{AB}}$이고, $\\overline{\\mathrm{DE}}$가 자연수이려면 $\\overline{\\mathrm{AB}}$가 짝수여야 한다.",
          "$\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}=\\frac{1}{2}\\overline{\\mathrm{AB}}\\ge 3$에서 $\\overline{\\mathrm{AB}}\\ge 6$이다. $\\overline{\\mathrm{AB}}=6$도 조건을 만족한다.",
          "$\\overline{\\mathrm{BC}}=14-\\overline{\\mathrm{AB}}\\ge 1$에서 $\\overline{\\mathrm{AB}}\\le 13$이다. $6$ 이상 $13$ 이하의 짝수는 $6,8,10,12$이다.",
          "검산하면 $\\overline{\\mathrm{AB}}=6$일 때 $\\overline{\\mathrm{DE}}=9$, $\\overline{\\mathrm{EF}}=12$이다. $\\overline{\\mathrm{AB}}=12$일 때 $\\overline{\\mathrm{DE}}=18$, $\\overline{\\mathrm{EF}}=3$으로 모두 자연수이다. 답은 $6,8,10,12$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=2:3$을 세우고 $\\overline{\\mathrm{DE}}=\\frac{3}{2}\\overline{\\mathrm{AB}}$로 나타낸다.",
            partial: "$1$점: 비례식만 쓰고 식 변형이 없거나 약분이 틀린다.",
            alternative:
              "$\\overline{\\mathrm{AB}}=2k$, $\\overline{\\mathrm{DE}}=3k$로 두는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{AC}}=14$와 $\\overline{\\mathrm{DF}}=21$의 대응을 바꾸어 비를 $3:2$로 둔다.",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}$가 짝수, $\\overline{\\mathrm{AB}}\\ge 6$(등호 포함), $\\overline{\\mathrm{AB}}\\le 13$을 모두 얻는다.",
            partial: "$1$점: 세 제한 중 일부만 얻거나 등호를 빠뜨린다.",
            alternative: "$k\\ge 3$, $k\\le 6$을 얻는 풀이도 인정한다.",
            error: "$\\overline{\\mathrm{AB}}>6$으로 처리하여 $6$을 제외한다.",
          },
          {
            full: "$2$점: $6,8,10,12$를 빠짐없이 쓰고 $\\overline{\\mathrm{EF}}$가 자연수임을 확인한다.",
            partial: "$1$점: 후보 일부 누락 또는 확인 생략.",
            alternative: "표로 정리하는 방법도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=14$를 포함시킨다. 이때 $\\overline{\\mathrm{BC}}=0$이어서 불가능하다.",
          },
        ],
      },
      {
        values: [18, 24, 2],
        answer: ["6", "9", "12", "15"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "세 직선이 평행하므로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=\\overline{\\mathrm{AC}}:\\overline{\\mathrm{DF}}=18:24=3:4$이다.",
          "따라서 $\\overline{\\mathrm{DE}}=\\frac{4}{3}\\overline{\\mathrm{AB}}$이고, $\\overline{\\mathrm{DE}}$가 자연수이려면 $\\overline{\\mathrm{AB}}$가 $3$의 배수여야 한다.",
          "$\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}=\\frac{1}{3}\\overline{\\mathrm{AB}}\\ge 2$에서 $\\overline{\\mathrm{AB}}\\ge 6$이다. $\\overline{\\mathrm{AB}}=6$도 포함된다.",
          "$\\overline{\\mathrm{BC}}=18-\\overline{\\mathrm{AB}}\\ge 1$에서 $\\overline{\\mathrm{AB}}\\le 17$이다. $6$ 이상 $17$ 이하의 $3$의 배수는 $6,9,12,15$이다.",
          "검산하면 $\\overline{\\mathrm{AB}}=6$일 때 $\\overline{\\mathrm{DE}}=8$, $\\overline{\\mathrm{EF}}=16$이다. $\\overline{\\mathrm{AB}}=15$일 때 $\\overline{\\mathrm{DE}}=20$, $\\overline{\\mathrm{EF}}=4$로 모두 자연수이다. 답은 $6,9,12,15$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{DE}}=3:4$를 세우고 $\\overline{\\mathrm{DE}}=\\frac{4}{3}\\overline{\\mathrm{AB}}$로 나타낸다.",
            partial: "$1$점: 비례식은 쓰나 약분이나 변형이 틀린다.",
            alternative:
              "$\\overline{\\mathrm{AB}}=3k$, $\\overline{\\mathrm{DE}}=4k$로 두는 풀이도 인정한다.",
            error: "비를 $4:3$으로 거꾸로 적는다.",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AB}}$가 $3$의 배수, $\\overline{\\mathrm{AB}}\\ge 6$(등호 포함), $\\overline{\\mathrm{AB}}\\le 17$을 모두 얻는다.",
            partial: "$1$점: 제한 일부만 얻거나 등호를 빠뜨린다.",
            alternative: "$k\\ge 2$, $k\\le 5$를 얻는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{DE}}-\\overline{\\mathrm{AB}}\\ge 2$를 $\\overline{\\mathrm{AB}}\\ge 2$로 잘못 계산한다.",
          },
          {
            full: "$2$점: $6,9,12,15$를 빠짐없이 쓰고 $\\overline{\\mathrm{EF}}$가 자연수임을 확인한다.",
            partial: "$1$점: 후보 일부 누락 또는 확인 생략.",
            alternative: "표로 확인하는 방법도 인정한다.",
            error:
              "$\\overline{\\mathrm{AB}}=3$을 포함시키거나 $\\overline{\\mathrm{AB}}=18$을 포함시킨다.",
          },
        ],
      },
    ],
  },
];

export const m207part1Wave3ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
