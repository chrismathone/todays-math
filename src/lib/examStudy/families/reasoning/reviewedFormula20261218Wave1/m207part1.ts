import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20702-formula-03c285e8886a",
    grade: "중2",
    section: "삼각형의 각의 이등분선",
    difficulty: "심화중",
    title:
      "내·외각 이등분선이 만드는 두 선분이 모두 정수가 되는 변의 길이 복원",
    insight:
      "내각의 이등분선의 비와 외각의 이등분선의 비를 각각 세워 두 길이가 모두 정수가 될 조건을 만든다. 여기에 삼각형이 성립할 조건과 두 비가 서로 다른 경우(AC가 AB와 같지 않음)를 함께 판단해야 한다. 후보를 빠뜨리지 않고 모두 찾아야 하므로 독립적인 두 판단을 연결해야 한다.",
    prerequisites: ["m1-02-01-c4", "m1-02-02-c1"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[m]]$, $\\overline{\\mathrm{BC}}=[[n]]$이고 $\\overline{\\mathrm{AC}}$의 길이는 자연수이다. 꼭짓점 $\\mathrm{A}$의 내각의 이등분선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{D}$, 외각의 이등분선이 직선 $\\overleftrightarrow{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하자. $\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{BE}}$의 길이가 모두 자연수가 되도록 하는 $\\overline{\\mathrm{AC}}$의 길이를 모두 구하시오. 답의 근거도 함께 쓰시오.",
    parameters: ["m", "n"],
    domains: [{ name: "c", low: ["int", "1"], high: ["int", "200"] }],
    conditions: [
      [
        "compare",
        ["!="],
        [
          ["var", "c"],
          ["var", "m"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["call", "abs", [["arithmetic", "-", ["var", "m"], ["var", "c"]]]],
          ["var", "n"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "n"],
          ["arithmetic", "+", ["var", "m"], ["var", "c"]],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "n"], ["var", "m"]],
            ["arithmetic", "+", ["var", "m"], ["var", "c"]],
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
            ["arithmetic", "*", ["var", "n"], ["var", "m"]],
            ["call", "abs", [["arithmetic", "-", ["var", "m"], ["var", "c"]]]],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "c"],
    reduction: "values",
    editions: [
      {
        values: [12, 10],
        answer: ["8", "18"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AC}}=x$로 두면 내각의 이등분선 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=12:x$이다. $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{DC}}=10$이므로 $\\overline{\\mathrm{BD}}=\\dfrac{120}{12+x}$이다.",
          "외각의 이등분선 성질에서 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{EC}}=12:x$이다. $x<12$이면 E는 $\\overline{\\mathrm{BC}}$의 C쪽 연장선 위에 있고 $\\overline{\\mathrm{BE}}=\\dfrac{120}{12-x}$이다. $x>12$이면 E는 B쪽 연장선 위에 있고 $\\overline{\\mathrm{BE}}=\\dfrac{120}{x-12}$이다. $x=12$이면 외각의 이등분선이 직선 $\\overleftrightarrow{\\mathrm{BC}}$와 평행하므로 E가 생기지 않는다.",
          "삼각형이 만들어지려면 $2<x<22$이어야 한다. 양끝값 $2$와 $22$는 포함되지 않는다. 따라서 $14<12+x<34$이고, $12+x$는 $120$의 약수이므로 $15$, $20$, $24$, $30$ 중 하나이다. 이때 $x=3$, $8$, $12$, $18$이고 $x=12$는 E가 없으므로 제외한다.",
          "$x=3$이면 $\\overline{\\mathrm{BE}}=\\dfrac{120}{9}$인데 $120$이 $9$로 나누어떨어지지 않으므로 자연수가 아니다. $x=8$이면 $\\overline{\\mathrm{BD}}=6$, $\\overline{\\mathrm{BE}}=30$이다. $x=18$이면 $\\overline{\\mathrm{BD}}=4$, $\\overline{\\mathrm{BE}}=20$이다.",
          "검산하면 $x=8$일 때 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=6:4$이고 이는 $12:8$과 같은 비이다. $x=18$일 때는 $4:6$이고 이는 $12:18$과 같은 비이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $8$, $18$이다.",
        ],
        methods: [
          {
            full: "$2$점: 내각과 외각의 이등분선 성질로 $\\overline{\\mathrm{BD}}=\\dfrac{120}{12+x}$, $\\overline{\\mathrm{BE}}=\\dfrac{120}{|12-x|}$ 또는 같은 뜻의 경우 나눈 식을 바르게 세운다.",
            partial:
              "$1$점: 두 식 중 하나만 옳거나, E의 위치에 따른 경우 나누기 없이 한쪽 경우만 쓴다.",
            alternative:
              "비례식 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=12:x$를 $\\overline{\\mathrm{BD}}=t$로 놓고 푸는 풀이도 같은 점수를 준다.",
            error:
              "외각 이등분선의 E를 $\\overline{\\mathrm{BC}}$ 위의 점으로 보고 $\\overline{\\mathrm{BE}}=\\dfrac{120}{12+x}$으로 쓰는 오류가 있다.",
          },
          {
            full: "$2$점: $2<x<22$와 $x\\ne12$를 밝히고 $12+x$가 $120$의 약수인 경우를 빠짐없이 찾아 $x=3,8,18$로 줄인다.",
            partial:
              "$1$점: 약수 후보 일부를 빠뜨리거나 $x\\ne12$ 또는 삼각형 조건 중 하나를 쓰지 않는다.",
            alternative:
              "$12-x$가 $120$의 약수인 경우를 먼저 찾은 뒤 $\\overline{\\mathrm{BD}}$ 조건으로 거르는 풀이도 인정한다.",
            error:
              "삼각형 조건의 양끝값 $2$, $22$를 포함하거나 $x=12$를 후보에 남긴다.",
          },
          {
            full: "$2$점: 후보마다 $\\overline{\\mathrm{BE}}$를 계산하여 $x=3$은 제외하고 $x=8$, $18$을 남기며 값을 검산한다.",
            partial:
              "$1$점: 후보 판정은 했으나 $\\overline{\\mathrm{BE}}$의 값 계산이나 검산이 부족하다.",
            alternative:
              "$\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{BE}}$가 자연수가 되는 조건을 약수 표로 정리해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}$만 확인하고 $x=3$을 정답에 넣는다.",
          },
        ],
      },
      {
        values: [12, 15],
        answer: ["6", "8", "18", "24"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overline{\\mathrm{AC}}=x$로 두면 내각의 이등분선 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=12:x$이다. $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{DC}}=15$이므로 $\\overline{\\mathrm{BD}}=\\dfrac{180}{12+x}$이다.",
          "외각의 이등분선 성질에서 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{EC}}=12:x$이다. $x<12$이면 $\\overline{\\mathrm{BE}}=\\dfrac{180}{12-x}$이고, $x>12$이면 $\\overline{\\mathrm{BE}}=\\dfrac{180}{x-12}$이다. $x=12$이면 E가 생기지 않으므로 제외한다.",
          "삼각형 조건에서 $3<x<27$이고 양끝값 $3$, $27$은 포함되지 않는다. 따라서 $15<12+x<39$이다. $12+x$는 $180$의 약수이므로 $18$, $20$, $30$, $36$ 중 하나이고, $x=6$, $8$, $18$, $24$이다.",
          "이 네 값은 모두 $x\\ne12$를 만족한다. $\\overline{\\mathrm{BE}}$는 순서대로 $30$, $45$, $30$, $15$로 모두 자연수이다. 이때 $\\overline{\\mathrm{BD}}$는 $10$, $9$, $6$, $5$이다.",
          "검산하면 $x=6$일 때 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=10:5$이고 이는 $12:6$과 같은 비이다. 다른 값도 같은 방법으로 확인된다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $6$, $8$, $18$, $24$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{BD}}=\\dfrac{180}{12+x}$과 $\\overline{\\mathrm{BE}}=\\dfrac{180}{|12-x|}$을 경우를 나누어 바르게 세운다.",
            partial:
              "$1$점: 한쪽 식만 옳거나 E의 위치에 따른 경우 나누기가 없다.",
            alternative:
              "$\\overline{\\mathrm{BD}}=t$로 놓고 비례식으로 $\\overline{\\mathrm{DC}}$, $x$를 표현하는 풀이도 인정한다.",
            error:
              "둘레나 $\\overline{\\mathrm{BC}}$ 전체를 $12+x$로 나누어 $\\dfrac{15}{12+x}$처럼 쓴다.",
          },
          {
            full: "$2$점: $3<x<27$, $x\\ne12$와 $12+x$가 $180$의 약수라는 조건으로 후보 $6,8,18,24$를 빠짐없이 구한다.",
            partial: "$1$점: 후보를 일부 빠뜨리거나 범위 조건을 쓰지 않는다.",
            alternative:
              "$\\overline{\\mathrm{BE}}$ 조건에서 $|12-x|$가 $180$의 약수인 경우를 먼저 찾아도 된다.",
            error:
              "$12+x=15$인 $x=3$이나 $12+x=45$인 $x=33$ 같은 범위 밖의 값을 넣는다.",
          },
          {
            full: "$2$점: 후보 각각의 $\\overline{\\mathrm{BE}}=30,45,30,15$를 확인하여 모두 조건을 만족함을 보인다.",
            partial:
              "$1$점: 일부 후보의 확인만 있거나 계산에 사소한 오류가 있다.",
            alternative:
              "$|12-x|$가 $6,4,6,12$로 모두 $180$의 약수임을 보이는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BE}}$를 확인하지 않고 일부 후보를 임의로 제외한다.",
          },
        ],
      },
      {
        values: [8, 12],
        answer: ["16"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AC}}=x$로 두면 내각의 이등분선 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=8:x$이다. $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{DC}}=12$이므로 $\\overline{\\mathrm{BD}}=\\dfrac{96}{8+x}$이다.",
          "외각의 이등분선 성질에서 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{EC}}=8:x$이다. $x<8$이면 $\\overline{\\mathrm{BE}}=\\dfrac{96}{8-x}$이고, $x>8$이면 $\\overline{\\mathrm{BE}}=\\dfrac{96}{x-8}$이다. $x=8$이면 외각의 이등분선이 $\\overline{\\mathrm{BC}}$와 평행하여 E가 생기지 않는다.",
          "삼각형 조건에서 $4<x<20$이고 양끝값 $4$, $20$은 포함되지 않는다. 따라서 $12<8+x<28$이다. $8+x$는 $96$의 약수이므로 $12$, $16$, $24$ 중 하나이고, $x=4$, $8$, $16$이다. 이 중 $x=4$는 범위의 끝값이므로 제외하고 $x=8$은 E가 없으므로 제외한다.",
          "남은 값은 $x=16$이다. 이때 $\\overline{\\mathrm{BD}}=4$이고 $\\overline{\\mathrm{BE}}=12$이므로 둘 다 자연수이다.",
          "검산하면 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=4:8$이고 이는 $8:16$과 같은 비이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $16$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{BD}}=\\dfrac{96}{8+x}$과 $\\overline{\\mathrm{BE}}=\\dfrac{96}{|8-x|}$을 경우를 나누어 바르게 세운다.",
            partial:
              "$1$점: 한쪽 식만 옳거나 E의 위치에 따른 경우 나누기가 없다.",
            alternative:
              "$\\overline{\\mathrm{BD}}=t$로 놓고 비례식을 풀어 $x$와의 관계를 얻는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BE}}$를 $\\overline{\\mathrm{BC}}$ 안의 선분으로 보고 $\\dfrac{96}{8+x}$으로 쓴다.",
          },
          {
            full: "$2$점: $4<x<20$과 $x\\ne8$, $8+x$가 $96$의 약수라는 조건으로 후보를 $x=16$으로 줄인다.",
            partial: "$1$점: $x=8$ 또는 $x=4$의 제외 사유 중 하나를 빠뜨린다.",
            alternative:
              "$|8-x|$가 $96$의 약수인 경우를 먼저 찾는 풀이도 인정한다.",
            error: "$x=8$이나 $x=4$를 정답 후보에 남긴다.",
          },
          {
            full: "$2$점: $x=16$에서 $\\overline{\\mathrm{BD}}=4$, $\\overline{\\mathrm{BE}}=12$를 계산하고 두 값이 자연수임을 확인한다.",
            partial: "$1$점: 한쪽 값만 계산하거나 검산이 없다.",
            alternative:
              "$8+x=24$와 $x-8=8$이 모두 $96$의 약수임을 보이는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BE}}$ 확인 없이 $\\overline{\\mathrm{BD}}$만으로 결론을 낸다.",
          },
        ],
      },
      {
        values: [10, 9],
        answer: ["5", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AC}}=x$로 두면 내각의 이등분선 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=10:x$이다. $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{DC}}=9$이므로 $\\overline{\\mathrm{BD}}=\\dfrac{90}{10+x}$이다.",
          "외각의 이등분선 성질에서 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{EC}}=10:x$이다. $x<10$이면 $\\overline{\\mathrm{BE}}=\\dfrac{90}{10-x}$이고, $x>10$이면 $\\overline{\\mathrm{BE}}=\\dfrac{90}{x-10}$이다. $x=10$이면 E가 생기지 않으므로 제외한다.",
          "삼각형 조건에서 $1<x<19$이고 양끝값 $1$, $19$는 포함되지 않는다. 따라서 $11<10+x<29$이다. $10+x$는 $90$의 약수이므로 $15$ 또는 $18$이고, $x=5$ 또는 $8$이다.",
          "$x=5$이면 $\\overline{\\mathrm{BD}}=6$, $\\overline{\\mathrm{BE}}=18$이다. $x=8$이면 $\\overline{\\mathrm{BD}}=5$, $\\overline{\\mathrm{BE}}=45$이다. 두 경우 모두 두 길이가 자연수이다.",
          "검산하면 $x=5$일 때 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=6:3$이고 이는 $10:5$와 같은 비이다. $x=8$일 때는 $5:4$이고 이는 $10:8$과 같은 비이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $5$, $8$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{BD}}=\\dfrac{90}{10+x}$과 $\\overline{\\mathrm{BE}}=\\dfrac{90}{|10-x|}$을 경우를 나누어 바르게 세운다.",
            partial:
              "$1$점: 한쪽 식만 옳거나 E의 위치에 따른 경우 나누기가 없다.",
            alternative:
              "$\\overline{\\mathrm{BD}}=t$, $\\overline{\\mathrm{DC}}=9-t$로 놓고 비례식을 푸는 풀이도 인정한다.",
            error:
              "외각의 이등분선의 교점 E를 $\\overline{\\mathrm{BC}}$ 위에 있다고 보고 $\\overline{\\mathrm{BE}}$에도 $10+x$를 쓴다.",
          },
          {
            full: "$2$점: $1<x<19$, $x\\ne10$과 $10+x$가 $90$의 약수라는 조건으로 후보 $5$, $8$을 빠짐없이 구한다.",
            partial:
              "$1$점: 약수 후보 일부를 빠뜨리거나 범위 조건을 쓰지 않는다.",
            alternative:
              "$|10-x|$가 $90$의 약수인 경우를 먼저 찾아 $\\overline{\\mathrm{BD}}$ 조건으로 거르는 풀이도 인정한다.",
            error:
              "$10+x=10$인 $x=0$이나 $10+x=30$인 $x=20$처럼 삼각형이 되지 않는 값을 넣는다.",
          },
          {
            full: "$2$점: 두 후보에서 $\\overline{\\mathrm{BE}}=18$, $45$를 계산하고 모두 조건을 만족함을 확인한다.",
            partial: "$1$점: 한 후보만 확인하거나 계산에 사소한 오류가 있다.",
            alternative:
              "$|10-x|$가 $5$, $2$로 모두 $90$의 약수임을 보이는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BE}}$를 확인하지 않고 한 후보를 제외한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20702-formula-08b6dd526373",
    grade: "중2",
    section: "삼각형의 각의 이등분선",
    difficulty: "심화중",
    title: "내각의 이등분선이 변 BC를 정수로 나눌 때 가능한 AB의 값",
    insight:
      "내각의 이등분선의 성질로 BD:DC=AB:AC를 세우고, 이를 BD가 정수라는 조건으로 바꿔 AB의 약수·배수 조건을 얻어야 한다. 여기에 삼각형이 성립할 조건과 AB가 AC보다 길다는 조건을 독립적으로 결합하여 가능한 값을 빠짐없이 찾아야 한다.",
    prerequisites: ["m1-03-06-c4"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{AC}}$의 길이는 모두 자연수이고 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=[[s]]$, $\\overline{\\mathrm{BC}}=[[n]]$, $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$이다. $\\angle \\mathrm{A}$의 이등분선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{D}$라 할 때, $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$의 길이도 모두 자연수이다. 가능한 $\\overline{\\mathrm{AB}}$의 길이를 모두 구하시오. 답의 근거도 서술하시오.",
    parameters: ["s", "n"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "100"] }],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["var", "s"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["arithmetic", "*", ["int", "2"], ["var", "x"]],
          ["var", "s"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          [
            "arithmetic",
            "-",
            ["arithmetic", "*", ["int", "2"], ["var", "x"]],
            ["var", "s"],
          ],
          ["var", "n"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "n"],
          ["var", "s"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "n"], ["var", "x"]],
            ["var", "s"],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [24, 16],
        answer: ["15", "18"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=x$라 두면 $\\overline{\\mathrm{AC}}=24-x$이다. $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$이므로 $x>24-x$에서 $x>12$이다. 두 변이 같은 경우는 조건에서 제외되므로 $x=12$는 들어가지 않는다.",
          "삼각형이 만들어지려면 가장 긴 변이 나머지 두 변의 길이의 합보다 작아야 한다. $\\overline{\\mathrm{AB}}$가 $\\overline{\\mathrm{AC}}$보다 길고 $\\overline{\\mathrm{BC}}=16$이므로 $x<(24-x)+16$이다. 정리하면 $x<20$이다. 따라서 $x$의 범위는 $12<x<20$이다.",
          "$\\angle \\mathrm{A}$의 이등분선에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}$이다. 따라서 $\\overline{\\mathrm{BD}}=16\\times\\dfrac{x}{24}=\\dfrac{2x}{3}$이다. 이 값이 자연수이려면 $x$가 $3$의 배수여야 한다.",
          "범위 $12<x<20$ 안의 $3$의 배수는 $15$, $18$뿐이다. $x=12$는 범위에서 빠지고 $x=21$은 범위를 넘는다. 후보가 이 둘뿐이므로 빠진 경우가 없다.",
          "검산한다. $x=15$이면 $\\overline{\\mathrm{AC}}=9$, $\\overline{\\mathrm{BD}}=10$, $\\overline{\\mathrm{DC}}=6$이다. $x=18$이면 $\\overline{\\mathrm{AC}}=6$, $\\overline{\\mathrm{BD}}=12$, $\\overline{\\mathrm{DC}}=4$이다. 두 경우 모두 $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{DC}}=16$이고 비가 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}$와 같다. 답은 $15$, $18$이다.",
        ],
        methods: [
          {
            full: "항목$1$($2$점): $x>12$와 $x<20$을 모두 구하여 범위 $12<x<20$을 쓴다.",
            partial:
              "$1$점: 두 조건 중 하나만 구하거나, 범위는 맞으나 삼각형 조건의 근거를 쓰지 않았다.",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 $y$로 두고 $x+y=24$를 이용해 같은 범위를 얻어도 만점이다.",
            error:
              "삼각형 조건 $x<20$을 빠뜨려 $21$ 이상의 값까지 후보에 넣는다.",
          },
          {
            full: "항목$2$($2$점): 각의 이등분선의 성질로 $\\overline{\\mathrm{BD}}=\\dfrac{2x}{3}$를 세우고 $x$가 $3$의 배수임을 이끈다.",
            partial:
              "$1$점: 비례식은 맞게 세웠으나 $\\overline{\\mathrm{BD}}$의 식 정리나 $3$의 배수 판단에서 오류가 있다.",
            alternative:
              "$\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=x:(24-x)$로 $\\overline{\\mathrm{DC}}$를 먼저 구해 $\\overline{\\mathrm{DC}}=\\dfrac{16(24-x)}{24}$에서 같은 결론을 얻어도 만점이다.",
            error:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}$를 $\\overline{\\mathrm{AC}}:\\overline{\\mathrm{AB}}$로 거꾸로 세운다.",
          },
          {
            full: "항목$3$($2$점): 범위 안의 후보 $15$, $18$을 모두 찾고 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$가 자연수임을 확인한다.",
            partial:
              "$1$점: 후보를 하나만 찾았거나 두 후보를 찾고 검산을 생략했다.",
            alternative:
              "$x=13,14,\\ldots,19$를 모두 대입하여 조건을 확인해도 만점이다.",
            error: "$x=12$나 $x=21$을 후보에 포함한다.",
          },
        ],
      },
      {
        values: [30, 20],
        answer: ["18", "21", "24"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=x$라 두면 $\\overline{\\mathrm{AC}}=30-x$이다. $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$에서 $x>30-x$이므로 $x>15$이다. $x=15$는 두 변이 같아지므로 제외된다.",
          "삼각형의 조건에서 $\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AC}}+\\overline{\\mathrm{BC}}$이므로 $x<(30-x)+20$이다. 정리하면 $2x<50$, 즉 $x<25$이다. 따라서 $15<x<25$이다.",
          "각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}=20\\times\\dfrac{x}{30}=\\dfrac{2x}{3}$이다. $\\overline{\\mathrm{BD}}$가 자연수이므로 $x$는 $3$의 배수이다. 이때 $\\overline{\\mathrm{DC}}=20-\\overline{\\mathrm{BD}}$도 자연수가 된다.",
          "범위 $15<x<25$ 안의 $3$의 배수는 $18$, $21$, $24$이다. $15$는 같은 길이라 제외되고 $27$은 범위를 넘으므로 후보는 이 셋으로 완전하다.",
          "검산한다. $x=18$이면 $\\overline{\\mathrm{BD}}=12$, $\\overline{\\mathrm{DC}}=8$이다. $x=21$이면 $\\overline{\\mathrm{BD}}=14$, $\\overline{\\mathrm{DC}}=6$이다. $x=24$이면 $\\overline{\\mathrm{BD}}=16$, $\\overline{\\mathrm{DC}}=4$이다. 세 경우 모두 합이 $20$이고 $\\overline{\\mathrm{AC}}$는 $12$, $9$, $6$이다. 답은 $18$, $21$, $24$이다.",
        ],
        methods: [
          {
            full: "항목$1$($2$점): $x>15$와 $x<25$를 모두 구하여 $15<x<25$를 쓴다.",
            partial: "$1$점: 한쪽 조건만 구했거나 삼각형 조건의 근거가 없다.",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 먼저 $y$로 두고 $x+y=30$으로 같은 범위를 얻어도 만점이다.",
            error: "$x<25$를 $x\\le 25$로 쓰거나 $x<20$으로 잘못 계산한다.",
          },
          {
            full: "항목$2$($2$점): $\\overline{\\mathrm{BD}}=\\dfrac{2x}{3}$를 세우고 $x$가 $3$의 배수임을 이끈다.",
            partial:
              "$1$점: 비례식은 옳으나 약분이나 배수 판단에서 오류가 있다.",
            alternative:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=x:(30-x)$로 $\\overline{\\mathrm{BD}}$를 구해도 만점이다.",
            error:
              "$\\overline{\\mathrm{BD}}$를 $20\\times\\dfrac{30-x}{30}$로 두어 비를 거꾸로 적용한다.",
          },
          {
            full: "항목$3$($2$점): 후보 $18$, $21$, $24$를 모두 찾고 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$의 값을 확인한다.",
            partial: "$1$점: 후보를 일부만 찾았거나 확인을 생략했다.",
            alternative: "$x=16,\\ldots,24$를 하나씩 대입하는 풀이도 만점이다.",
            error: "$x=15$를 포함하거나 $x=24$를 빠뜨린다.",
          },
        ],
      },
      {
        values: [36, 24],
        answer: ["21", "24", "27"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=x$라 두면 $\\overline{\\mathrm{AC}}=36-x$이다. $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$에서 $x>18$이다. $x=18$이면 두 변이 같으므로 포함하지 않는다.",
          "삼각형의 조건에서 $x<(36-x)+24$이므로 $2x<60$, 즉 $x<30$이다. 따라서 $18<x<30$이다.",
          "각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}=24\\times\\dfrac{x}{36}=\\dfrac{2x}{3}$이다. $\\overline{\\mathrm{BD}}$가 자연수이므로 $x$는 $3$의 배수이다.",
          "범위 $18<x<30$ 안의 $3$의 배수는 $21$, $24$, $27$이다. $18$과 $30$은 범위의 양끝이지만 둘 다 포함되지 않으므로 후보는 이 셋뿐이다.",
          "검산한다. $x=21$이면 $\\overline{\\mathrm{BD}}=14$, $\\overline{\\mathrm{DC}}=10$이다. $x=24$이면 $\\overline{\\mathrm{BD}}=16$, $\\overline{\\mathrm{DC}}=8$이다. $x=27$이면 $\\overline{\\mathrm{BD}}=18$, $\\overline{\\mathrm{DC}}=6$이다. 세 경우 모두 합이 $24$이다. 답은 $21$, $24$, $27$이다.",
        ],
        methods: [
          {
            full: "항목$1$($2$점): $x>18$과 $x<30$을 구하여 $18<x<30$을 쓴다.",
            partial: "$1$점: 한쪽 조건만 구했거나 근거를 쓰지 않았다.",
            alternative:
              "$\\overline{\\mathrm{AC}}$를 $y$로 두고 $x+y=36$을 이용해도 만점이다.",
            error: "삼각형 조건에서 $2x<60$을 $x<60$으로 쓴다.",
          },
          {
            full: "항목$2$($2$점): $\\overline{\\mathrm{BD}}=\\dfrac{2x}{3}$를 세우고 $x$가 $3$의 배수임을 이끈다.",
            partial: "$1$점: 비례식은 옳으나 계산이나 배수 판단에 오류가 있다.",
            alternative:
              "$\\overline{\\mathrm{DC}}$를 먼저 식으로 나타내어 같은 결론을 얻어도 만점이다.",
            error: "비례식의 전항과 후항을 바꿔 세운다.",
          },
          {
            full: "항목$3$($2$점): 후보 $21$, $24$, $27$을 모두 찾고 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$를 확인한다.",
            partial: "$1$점: 후보를 일부만 찾았거나 확인이 없다.",
            alternative: "$x=19,\\ldots,29$를 모두 대입해 확인해도 만점이다.",
            error: "$x=18$을 포함하거나 $x=27$을 빠뜨린다.",
          },
        ],
      },
      {
        values: [28, 21],
        answer: ["16", "20", "24"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=x$라 두면 $\\overline{\\mathrm{AC}}=28-x$이다. $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$에서 $x>14$이다. $x=14$는 두 변이 같으므로 제외된다.",
          "삼각형의 조건에서 $x<(28-x)+21$이므로 $2x<49$이다. $x$가 자연수이므로 $x\\le 24$이다. 따라서 $14<x\\le 24$이고 $x=24$는 포함된다. $x=24$이면 $\\overline{\\mathrm{AC}}=4$이고 $4+21=25$가 $24$보다 크므로 삼각형이 만들어진다.",
          "각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}=21\\times\\dfrac{x}{28}=\\dfrac{3x}{4}$이다. $3$과 $4$는 서로소이므로 $\\overline{\\mathrm{BD}}$가 자연수이려면 $x$가 $4$의 배수여야 한다.",
          "범위 $14<x\\le 24$ 안의 $4$의 배수는 $16$, $20$, $24$이다. $12$는 범위 밖이고 $28$은 범위를 넘으므로 후보는 완전하다.",
          "검산한다. $x=16$이면 $\\overline{\\mathrm{AC}}=12$, $\\overline{\\mathrm{BD}}=12$, $\\overline{\\mathrm{DC}}=9$이다. $x=20$이면 $\\overline{\\mathrm{AC}}=8$, $\\overline{\\mathrm{BD}}=15$, $\\overline{\\mathrm{DC}}=6$이다. $x=24$이면 $\\overline{\\mathrm{AC}}=4$, $\\overline{\\mathrm{BD}}=18$, $\\overline{\\mathrm{DC}}=3$이다. 세 경우 모두 합이 $21$이다. 답은 $16$, $20$, $24$이다.",
        ],
        methods: [
          {
            full: "항목$1$($2$점): $x>14$와 $x\\le 24$를 구하고 끝값 $24$가 포함됨을 밝힌다.",
            partial:
              "$1$점: 범위의 한쪽만 구했거나 $x<24$로 써서 끝값 $24$를 빠뜨린다.",
            alternative:
              "$2x<49$에서 $x<24.5$로 쓰고 자연수 조건으로 $x\\le 24$를 얻어도 만점이다.",
            error: "$2x<49$를 $x<24$로 잘못 정리하여 $24$를 제외한다.",
          },
          {
            full: "항목$2$($2$점): $\\overline{\\mathrm{BD}}=\\dfrac{3x}{4}$를 세우고 $x$가 $4$의 배수임을 이끈다.",
            partial: "$1$점: 비례식은 옳으나 $4$의 배수 판단이 없거나 틀리다.",
            alternative:
              "$\\overline{\\mathrm{DC}}=\\dfrac{21(28-x)}{28}$로부터 같은 결론을 얻어도 만점이다.",
            error: "$x$가 $3$의 배수라고 판단한다.",
          },
          {
            full: "항목$3$($2$점): 후보 $16$, $20$, $24$를 모두 찾고 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$를 확인한다.",
            partial: "$1$점: 후보를 일부만 찾았거나 확인이 없다.",
            alternative: "$x=15,\\ldots,24$를 모두 대입해 확인해도 만점이다.",
            error: "끝값 $24$를 빠뜨린다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20703-formula-e647457a3591",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    title: "사다리꼴의 등분점을 지나는 평행선의 길이 조건으로 위치 결정",
    insight:
      "사다리꼴의 평행선 길이를 두 밑변의 가중평균으로 표현한 뒤, 정수 길이 조건, 짝수 조건, 중점선보다 윗변에 가까운 조건을 동시에 만족하는 모든 등분점을 빠짐없이 가려내야 한다. 위치 x가 길이에 선형으로 들어가므로 후보의 완전성과 조건 결합이 모두 필요하다.",
    prerequisites: ["m1-03-06-c4"],
    template:
      "사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AB}}\\parallel\\overline{\\mathrm{DC}}$이고 $\\overline{\\mathrm{AB}}=[[a]]$ cm, $\\overline{\\mathrm{DC}}=[[b]]$ cm이다. 변 $\\overline{\\mathrm{AD}}$를 $[[s]]$등분한 점 중 양 끝점을 제외한 점을 $\\mathrm{A}$에서 가까운 순서로 $\\mathrm{P}_1,\\mathrm{P}_2,\\cdots$라 하자. 점 $\\mathrm{P}_k$를 지나 $\\overline{\\mathrm{AB}}$와 평행한 직선이 변 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{Q}_k$라 한다. $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$의 길이가 자연수이면서 짝수이고, $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$가 두 밑변의 길이의 평균보다 짧은 $k$의 값을 모두 구하시오. 답의 근거도 함께 쓰시오.",
    parameters: ["a", "b", "s"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "s"], ["int", "1"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "*", ["int", "2"], ["var", "x"]],
          ["var", "s"],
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
              "+",
              [
                "arithmetic",
                "*",
                ["var", "a"],
                ["arithmetic", "-", ["var", "s"], ["var", "x"]],
              ],
              ["arithmetic", "*", ["var", "b"], ["var", "x"]],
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
            [
              "arithmetic",
              "//",
              [
                "arithmetic",
                "+",
                [
                  "arithmetic",
                  "*",
                  ["var", "a"],
                  ["arithmetic", "-", ["var", "s"], ["var", "x"]],
                ],
                ["arithmetic", "*", ["var", "b"], ["var", "x"]],
              ],
              ["var", "s"],
            ],
            ["int", "2"],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [6, 21, 10],
        answer: ["4"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "대각선 $\\overline{\\mathrm{AC}}$를 긋고 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$와 만나는 점을 $\\mathrm{R}$라 한다. $\\overline{\\mathrm{AB}}\\parallel\\overline{\\mathrm{DC}}$이므로 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$는 두 밑변과 모두 평행하다.",
          "삼각형 $\\mathrm{ADC}$에서 $\\overline{\\mathrm{AP}_k}:\\overline{\\mathrm{AD}}=k:10$이므로 $\\overline{\\mathrm{P}_k\\mathrm{R}}=21\\times\\frac{k}{10}$이다. 삼각형 $\\mathrm{CAB}$에서 $\\overline{\\mathrm{CR}}:\\overline{\\mathrm{CA}}=(10-k):10$이므로 $\\overline{\\mathrm{RQ}_k}=6\\times\\frac{10-k}{10}$이다.",
          "두 길이를 더하면 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=6+1.5k$이다. 양 끝점을 제외했으므로 $k$는 $1$ 이상 $9$ 이하의 자연수이다.",
          "두 밑변의 길이의 평균은 $13.5$ cm이다. $6+1.5k<13.5$에서 $k<5$이므로 $k=1,2,3,4$이고, 길이는 순서대로 $7.5,\\ 9,\\ 10.5,\\ 12$이다. $k=5$는 길이가 평균과 같아지므로 제외한다.",
          "후보 중 자연수이면서 짝수인 길이는 $12$뿐이다. $7.5$와 $10.5$는 자연수가 아니고 $9$는 홀수이므로 조건에 맞지 않는다. 따라서 $k=4$이다.",
        ],
        methods: [
          {
            full: "길이 식 $6+1.5k$를 보조선이나 닮음으로 정확히 세워 $2$점을 준다.",
            partial:
              "$\\overline{\\mathrm{P}_k\\mathrm{R}}$와 $\\overline{\\mathrm{RQ}_k}$ 중 하나만 옳거나 합의 계산이 틀리면 $1$점을 준다.",
            alternative:
              "점 $\\mathrm{A}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 선을 긋는 풀이나 $\\overline{\\mathrm{AB}}+(\\overline{\\mathrm{DC}}-\\overline{\\mathrm{AB}})\\times\\frac{k}{10}$로 보이는 풀이도 동일하게 인정한다.",
            error:
              "$\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=21\\times\\frac{k}{10}$처럼 윗변 $\\overline{\\mathrm{AB}}$의 기여를 빠뜨리거나 $k$의 범위를 $1\\le k\\le 10$으로 잡는 오류가 있다.",
          },
          {
            full: "평균 $13.5$ cm와 엄격한 부등호를 써서 $k=1,2,3,4$로 제한하고 $k=5$가 제외됨을 밝히면 $2$점을 준다.",
            partial:
              "평균은 옳게 구했으나 $k=5$를 포함하거나 범위를 하나만 틀리게 잡으면 $1$점을 준다.",
            alternative:
              "길이를 $k=1$부터 $9$까지 모두 나열하여 평균보다 짧은 것을 고르는 풀이도 인정한다.",
            error: "'짧다'를 '짧거나 같다'로 읽어 $k=5$를 넣는다.",
          },
          {
            full: "후보 길이 $7.5,\\ 9,\\ 10.5,\\ 12$ 중 자연수이면서 짝수인 것이 $12$뿐임을 완전하게 검토하면 $2$점을 준다.",
            partial:
              "일부 후보만 검토했거나 $9$와 $12$를 구분하지 못하면 $1$점을 준다.",
            alternative:
              "$6+1.5k$가 자연수이려면 $k$가 짝수여야 한다는 점을 먼저 쓰고 $k=2,4$를 검토하는 풀이도 인정한다.",
            error: "자연수이기만 하면 된다고 보고 $9$를 답에 넣는다.",
          },
        ],
      },
      {
        values: [3, 18, 15],
        answer: ["1", "3", "5", "7"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "대각선 $\\overline{\\mathrm{AC}}$를 긋고 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$와 만나는 점을 $\\mathrm{R}$라 한다. 세 선분 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$, $\\overline{\\mathrm{DC}}$는 서로 평행하다.",
          "삼각형 $\\mathrm{ADC}$에서 $\\overline{\\mathrm{P}_k\\mathrm{R}}=18\\times\\frac{k}{15}=1.2k$이다. 삼각형 $\\mathrm{CAB}$에서 $\\overline{\\mathrm{CR}}:\\overline{\\mathrm{CA}}=(15-k):15$이므로 $\\overline{\\mathrm{RQ}_k}=3\\times\\frac{15-k}{15}=3-0.2k$이다.",
          "두 길이를 더하면 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=3+k$이다. 양 끝점을 제외했으므로 $k$는 $1$ 이상 $14$ 이하의 자연수이다.",
          "두 밑변의 길이의 평균은 $10.5$ cm이다. $3+k<10.5$에서 $k<7.5$이므로 $k$는 $1$부터 $7$까지의 자연수이다. 길이는 $4,\\ 5,\\ 6,\\ 7,\\ 8,\\ 9,\\ 10$이고 모두 자연수이다.",
          "이 중 짝수인 길이는 $4,\\ 6,\\ 8,\\ 10$이다. 길이 $3+k$가 짝수가 되려면 $k$가 홀수여야 하므로 $k=1,3,5,7$이다.",
        ],
        methods: [
          {
            full: "길이 식 $3+k$를 정확히 세우면 $2$점을 준다.",
            partial:
              "한쪽 삼각형의 비만 옳게 쓰거나 합에서 계산 실수를 하면 $1$점을 준다.",
            alternative:
              "$\\overline{\\mathrm{AB}}+(\\overline{\\mathrm{DC}}-\\overline{\\mathrm{AB}})\\times\\frac{k}{15}$로 보이는 풀이도 동일하게 인정한다.",
            error:
              "$\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=18\\times\\frac{k}{15}$로 쓰고 $\\overline{\\mathrm{AB}}$의 길이를 더하지 않는다.",
          },
          {
            full: "평균 $10.5$ cm와 부등식으로 $k\\le 7$을 구하면 $2$점을 준다.",
            partial:
              "평균은 옳으나 경계 처리가 틀려 $k\\le 8$로 쓰면 $1$점을 준다.",
            alternative:
              "$k=1$부터 $14$까지의 길이를 나열하여 고르는 풀이도 인정한다.",
            error: "평균을 $(3+18)\\div 2$ 대신 $18\\div 2$로 계산한다.",
          },
          {
            full: "길이가 짝수이려면 $k$가 홀수임을 보이고 $k=1,3,5,7$을 빠짐없이 쓰면 $2$점을 준다.",
            partial:
              "홀수 조건은 옳으나 하나를 빠뜨리거나 짝수인 $k$를 섞으면 $1$점을 준다.",
            alternative:
              "후보 $4,\\ 5,\\ 6,\\ 7,\\ 8,\\ 9,\\ 10$ 중 짝수를 직접 고르는 풀이도 인정한다.",
            error: "길이가 짝수인 것을 $k$가 짝수인 것으로 혼동한다.",
          },
        ],
      },
      {
        values: [9, 21, 8],
        answer: ["2"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "대각선 $\\overline{\\mathrm{AC}}$를 긋고 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$와 만나는 점을 $\\mathrm{R}$라 한다. $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$는 두 밑변과 평행하다.",
          "삼각형 $\\mathrm{ADC}$에서 $\\overline{\\mathrm{P}_k\\mathrm{R}}=21\\times\\frac{k}{8}$이다. 삼각형 $\\mathrm{CAB}$에서 $\\overline{\\mathrm{RQ}_k}=9\\times\\frac{8-k}{8}$이다.",
          "두 길이를 더하면 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=9+\\frac{12k}{8}=9+1.5k$이다. 양 끝점을 제외했으므로 $k$는 $1$ 이상 $7$ 이하의 자연수이다.",
          "두 밑변의 길이의 평균은 $15$ cm이다. $9+1.5k<15$에서 $k<4$이므로 $k=1,2,3$이고, 길이는 $10.5,\\ 12,\\ 13.5$이다. $k=4$는 길이가 평균과 같아지므로 제외한다.",
          "이 중 자연수이면서 짝수인 길이는 $12$뿐이다. $10.5$와 $13.5$는 자연수가 아니다. 따라서 $k=2$이다.",
        ],
        methods: [
          {
            full: "길이 식 $9+1.5k$를 정확히 세우면 $2$점을 준다.",
            partial:
              "한 부분의 길이만 옳게 구했거나 분수 계산에서 실수하면 $1$점을 준다.",
            alternative:
              "$\\overline{\\mathrm{AB}}+(\\overline{\\mathrm{DC}}-\\overline{\\mathrm{AB}})\\times\\frac{k}{8}$로 보이는 풀이도 인정한다.",
            error:
              "등분 수 $8$을 $\\overline{\\mathrm{AD}}$의 길이로 착각하거나 두 밑변의 차 $12$ 대신 $21$을 곱한다.",
          },
          {
            full: "평균 $15$ cm와 엄격한 부등호로 $k=1,2,3$을 얻고 $k=4$를 제외하면 $2$점을 준다.",
            partial: "평균은 옳으나 $k=4$를 포함하면 $1$점을 준다.",
            alternative:
              "$k=1$부터 $7$까지의 길이를 나열하여 비교하는 풀이도 인정한다.",
            error: "'짧다'를 '짧거나 같다'로 읽는다.",
          },
          {
            full: "후보 $10.5,\\ 12,\\ 13.5$를 모두 검토하여 $12$만 남기면 $2$점을 준다.",
            partial:
              "$12$를 찾았으나 다른 후보를 검토하지 않았으면 $1$점을 준다.",
            alternative:
              "$9+1.5k$가 자연수이려면 $k$가 짝수여야 한다는 점을 먼저 이용해도 된다.",
            error: "소수인 길이도 짝수로 센다.",
          },
        ],
      },
      {
        values: [7, 19, 12],
        answer: ["1", "3", "5"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "대각선 $\\overline{\\mathrm{AC}}$를 긋고 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$와 만나는 점을 $\\mathrm{R}$라 한다. 세 선분 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$, $\\overline{\\mathrm{DC}}$는 서로 평행하다.",
          "삼각형 $\\mathrm{ADC}$에서 $\\overline{\\mathrm{P}_k\\mathrm{R}}=19\\times\\frac{k}{12}$이다. 삼각형 $\\mathrm{CAB}$에서 $\\overline{\\mathrm{RQ}_k}=7\\times\\frac{12-k}{12}$이다.",
          "두 길이를 더하면 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=7+\\frac{12k}{12}=7+k$이다. 양 끝점을 제외했으므로 $k$는 $1$ 이상 $11$ 이하의 자연수이다.",
          "두 밑변의 길이의 평균은 $13$ cm이다. $7+k<13$에서 $k<6$이므로 $k$는 $1$부터 $5$까지의 자연수이다. $k=6$은 길이가 평균과 같아지므로 제외한다.",
          "길이 $7+k$가 짝수가 되려면 $k$가 홀수여야 하므로 $k=1,3,5$이다. 이때 길이는 $8,\\ 10,\\ 12$이고 모두 평균 $13$ cm보다 짧다.",
        ],
        methods: [
          {
            full: "길이 식 $7+k$를 정확히 세우면 $2$점을 준다.",
            partial:
              "한쪽 삼각형의 비만 옳거나 합에서 계산 실수를 하면 $1$점을 준다.",
            alternative:
              "$\\overline{\\mathrm{AB}}+(\\overline{\\mathrm{DC}}-\\overline{\\mathrm{AB}})\\times\\frac{k}{12}$로 보이는 풀이도 동일하게 인정한다.",
            error:
              "$\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=19\\times\\frac{k}{12}$로 쓰고 $\\overline{\\mathrm{AB}}$의 기여를 빠뜨린다.",
          },
          {
            full: "평균 $13$ cm와 엄격한 부등호로 $k\\le 5$를 구하고 $k=6$이 제외됨을 밝히면 $2$점을 준다.",
            partial: "평균은 옳으나 $k=6$을 포함하면 $1$점을 준다.",
            alternative:
              "$k=1$부터 $11$까지의 길이를 나열하여 고르는 풀이도 인정한다.",
            error: "평균을 $(7+19)\\div 2$ 대신 $19\\div 2$로 계산한다.",
          },
          {
            full: "짝수 조건에서 $k$가 홀수임을 보이고 $k=1,3,5$를 빠짐없이 쓰면 $2$점을 준다.",
            partial:
              "홀수 조건은 옳으나 하나를 빠뜨리거나 짝수인 $k$를 섞으면 $1$점을 준다.",
            alternative:
              "후보 길이 $8,\\ 9,\\ 10,\\ 11,\\ 12$ 중 짝수를 직접 고르는 풀이도 인정한다.",
            error: "길이가 짝수인 것을 $k$가 짝수인 것으로 혼동한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20705-formula-6246f614e36e",
    grade: "중2",
    section: "삼각형의 무게중심",
    difficulty: "심화상",
    normalizePointTags: true,
    title: "무게중심과 변 위의 분점으로 만든 삼각형 넓이의 정수 조건",
    insight:
      "무게중심이 중선을 $2$:$1$로 나눔을 이용해 삼각형 GBC의 넓이가 전체의 $1$/$3$임을 알아내고, 이를 분점 P에 의한 밑변의 비와 연결해 두 삼각형 GBP, GPC의 넓이를 모두 정수로 만드는 k를 완전하게 찾아야 한다. 여기에 삼각형 ABP와 APC의 넓이 대소 조건이 겹쳐 후보 누락과 조건 결합을 함께 판단해야 한다.",
    prerequisites: ["m1-02-01-c4"],
    template:
      "$\\triangle\\mathrm{ABC}$의 넓이는 $[[s]]$이고 무게중심은 $\\mathrm{G}$이다. 변 $\\mathrm{BC}$를 $[[n]]$등분하는 점 중 점 $\\mathrm{B}$에서 $k$번째 점을 $\\mathrm{P}$라 하자. 즉 $\\overline{\\mathrm{BP}}:\\overline{\\mathrm{PC}}=k:([[n]]-k)$이고 $k$는 $[[n]]$보다 작은 자연수이다. $\\triangle\\mathrm{GBP}$와 $\\triangle\\mathrm{GPC}$의 넓이가 모두 정수이고, $\\triangle\\mathrm{ABP}$의 넓이가 $\\triangle\\mathrm{APC}$의 넓이보다 작을 때, 가능한 $k$의 값을 모두 구하시오. 답의 근거도 쓰시오.",
    parameters: ["s", "n"],
    domains: [{ name: "k", low: ["int", "1"], high: ["int", "39"] }],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "k"],
          ["var", "n"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "s"], ["var", "k"]],
            ["arithmetic", "*", ["int", "3"], ["var", "n"]],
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
            [
              "arithmetic",
              "*",
              ["var", "s"],
              ["arithmetic", "-", ["var", "n"], ["var", "k"]],
            ],
            ["arithmetic", "*", ["int", "3"], ["var", "n"]],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "k"],
          ["arithmetic", "-", ["var", "n"], ["var", "k"]],
        ],
      ],
    ],
    score: ["var", "k"],
    reduction: "values",
    editions: [
      {
        values: [18, 12],
        answer: ["2", "4"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "무게중심 $\\mathrm{G}$는 세 중선을 각각 $2:1$로 나누므로 $\\triangle\\mathrm{GBC}$의 넓이는 $\\triangle\\mathrm{ABC}$ 넓이의 $\\frac{1}{3}$이다. 따라서 $\\triangle\\mathrm{GBC}$의 넓이는 $18\\div 3=6$이다.",
          "$\\triangle\\mathrm{GBP}$와 $\\triangle\\mathrm{GPC}$는 꼭짓점 $\\mathrm{G}$에서 변 $\\overline{\\mathrm{BC}}$에 내린 높이가 같으므로 넓이의 비가 밑변의 비 $k:(12-k)$와 같다. 그러므로 $\\triangle\\mathrm{GBP}=6\\times\\frac{k}{12}=\\frac{k}{2}$이고 $\\triangle\\mathrm{GPC}=6-\\frac{k}{2}$이다.",
          "$\\triangle\\mathrm{GBP}$의 넓이 $\\frac{k}{2}$가 정수이려면 $k$가 짝수여야 하고, 이때 $6-\\frac{k}{2}$도 저절로 정수이다. $1\\le k\\le 11$에서 짝수 후보는 $2,4,6,8,10$이다.",
          "$\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{APC}$는 꼭짓점 $\\mathrm{A}$에서 변 $\\overline{\\mathrm{BC}}$에 내린 높이가 같으므로 $\\triangle\\mathrm{ABP}<\\triangle\\mathrm{APC}$는 $\\overline{\\mathrm{BP}}<\\overline{\\mathrm{PC}}$, 즉 $k<12-k$와 같다. 따라서 $k<6$이며 $k=6$은 두 넓이가 같으므로 제외된다. 남는 값은 $2,4$이다.",
          "검산하면 $k=2$일 때 $\\triangle\\mathrm{GBP}=1$, $\\triangle\\mathrm{GPC}=5$, $\\triangle\\mathrm{ABP}=3$, $\\triangle\\mathrm{APC}=15$로 모두 조건에 맞는다. $k=4$일 때 $\\triangle\\mathrm{GBP}=2$, $\\triangle\\mathrm{GPC}=4$, $\\triangle\\mathrm{ABP}=6$, $\\triangle\\mathrm{APC}=12$로 조건에 맞는다. 홀수 $k$는 $\\triangle\\mathrm{GBP}$가 정수가 아니므로 불가능하다. 답은 $k=2,4$이다.",
        ],
        methods: [
          {
            full: "무게중심의 성질로 $\\triangle\\mathrm{GBC}=6$을 구하고, 높이가 같은 삼각형의 넓이의 비가 밑변의 비와 같음을 이용해 $\\triangle\\mathrm{GBP}=\\frac{k}{2}$, $\\triangle\\mathrm{GPC}=6-\\frac{k}{2}$를 바르게 나타낸다. $2$점",
            partial:
              "$\\triangle\\mathrm{GBC}=6$만 구했거나 비례식을 세웠으나 계산이 틀리면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}=18\\times\\frac{k}{12}$를 먼저 구하고 $\\triangle\\mathrm{GBP}=\\frac{1}{3}\\triangle\\mathrm{ABP}$로 연결해도 동일하게 인정",
            error:
              "$\\triangle\\mathrm{GBC}$를 $\\triangle\\mathrm{ABC}$의 $\\frac{1}{2}$로 잘못 보는 경우",
          },
          {
            full: "넓이가 정수가 될 조건에서 $k$가 짝수임을 이끌고, $1\\le k\\le 11$의 후보를 빠짐없이 나열한다. $2$점",
            partial:
              "짝수 조건은 맞으나 후보 나열에서 양끝 쪽 값($k=10$ 등)을 빠뜨리면 $1$점",
            alternative:
              "$k=1$부터 $k=11$까지 하나씩 대입해 정수 여부를 판별해도 인정",
            error:
              "$\\triangle\\mathrm{GBP}$만 보고 $\\triangle\\mathrm{GPC}$를 확인하지 않거나, $k$가 짝수라는 조건 없이 모든 $k$를 허용하는 경우",
          },
          {
            full: "$\\triangle\\mathrm{ABP}<\\triangle\\mathrm{APC}$를 $k<6$으로 바꾸고 $k=6$을 제외해 후보를 정리한다. $2$점",
            partial: "부등식은 세웠으나 $k=6$ 처리가 불분명하면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}=3\\times\\frac{k}{2}$와 $\\triangle\\mathrm{APC}$를 직접 계산해 비교해도 인정",
            error:
              "등호를 포함해 $k\\le 6$으로 처리하고 $k=6$을 답에 넣는 경우",
          },
        ],
      },
      {
        values: [15, 10],
        answer: ["2", "4"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "무게중심 $\\mathrm{G}$에 의해 $\\triangle\\mathrm{GBC}$의 넓이는 $\\triangle\\mathrm{ABC}$ 넓이의 $\\frac{1}{3}$이므로 $15\\div 3=5$이다.",
          "$\\triangle\\mathrm{GBP}$와 $\\triangle\\mathrm{GPC}$는 높이가 같으므로 넓이의 비가 $k:(10-k)$이다. 따라서 $\\triangle\\mathrm{GBP}=5\\times\\frac{k}{10}=\\frac{k}{2}$이고 $\\triangle\\mathrm{GPC}=5-\\frac{k}{2}$이다.",
          "$\\frac{k}{2}$가 정수이려면 $k$가 짝수여야 하고, 그러면 $5-\\frac{k}{2}$도 정수이다. $1\\le k\\le 9$에서 짝수 후보는 $2,4,6,8$이다.",
          "꼭짓점 $\\mathrm{A}$에서의 높이가 같으므로 $\\triangle\\mathrm{ABP}<\\triangle\\mathrm{APC}$는 $k<10-k$, 즉 $k<5$와 같다. $k=5$는 두 넓이가 같아 제외되지만 홀수이므로 어차피 후보가 아니다. 남는 값은 $2,4$이다.",
          "검산하면 $k=2$일 때 $\\triangle\\mathrm{GBP}=1$, $\\triangle\\mathrm{GPC}=4$, $\\triangle\\mathrm{ABP}=3$, $\\triangle\\mathrm{APC}=12$이다. $k=4$일 때 $\\triangle\\mathrm{GBP}=2$, $\\triangle\\mathrm{GPC}=3$, $\\triangle\\mathrm{ABP}=6$, $\\triangle\\mathrm{APC}=9$이다. 두 경우 모두 조건을 만족하고, $k=6,8$은 $\\triangle\\mathrm{ABP}$가 더 커서 제외된다. 답은 $k=2,4$이다.",
        ],
        methods: [
          {
            full: "$\\triangle\\mathrm{GBC}=5$를 구하고 밑변의 비를 이용해 $\\triangle\\mathrm{GBP}=\\frac{k}{2}$, $\\triangle\\mathrm{GPC}=5-\\frac{k}{2}$를 바르게 나타낸다. $2$점",
            partial:
              "$\\triangle\\mathrm{GBC}=5$만 맞거나 비례 관계만 바르게 세우면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}=15\\times\\frac{k}{10}$을 이용해 $\\frac{1}{3}$ 관계로 연결해도 인정",
            error:
              "$\\overline{\\mathrm{BP}}:\\overline{\\mathrm{PC}}$를 $k:10$으로 잘못 쓰는 경우",
          },
          {
            full: "넓이가 정수일 조건에서 $k$가 짝수임을 이끌고 $1\\le k\\le 9$의 후보 $2,4,6,8$을 모두 찾는다. $2$점",
            partial: "짝수 조건은 맞으나 후보 나열이 불완전하면 $1$점",
            alternative: "모든 $k$에 대입해 표로 판별해도 인정",
            error:
              "$\\triangle\\mathrm{GPC}$의 정수 조건을 따로 검토하지 않거나 홀수를 후보에 남기는 경우",
          },
          {
            full: "$\\triangle\\mathrm{ABP}<\\triangle\\mathrm{APC}$에서 $k<5$를 얻어 후보를 $2,4$로 줄인다. $2$점",
            partial: "부등식 방향만 맞고 후보 정리가 틀리면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{APC}$를 직접 계산해 비교해도 인정",
            error: "부등식 방향을 반대로 하여 $k>5$인 값을 고르는 경우",
          },
        ],
      },
      {
        values: [12, 8],
        answer: ["2"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "무게중심 $\\mathrm{G}$에 의해 $\\triangle\\mathrm{GBC}$의 넓이는 $\\triangle\\mathrm{ABC}$ 넓이의 $\\frac{1}{3}$이므로 $12\\div 3=4$이다.",
          "높이가 같은 $\\triangle\\mathrm{GBP}$와 $\\triangle\\mathrm{GPC}$의 넓이의 비는 밑변의 비 $k:(8-k)$와 같다. 따라서 $\\triangle\\mathrm{GBP}=4\\times\\frac{k}{8}=\\frac{k}{2}$이고 $\\triangle\\mathrm{GPC}=4-\\frac{k}{2}$이다.",
          "$\\frac{k}{2}$가 정수이려면 $k$가 짝수여야 하고, 이때 $4-\\frac{k}{2}$도 정수이다. $1\\le k\\le 7$에서 짝수 후보는 $2,4,6$이다.",
          "$\\triangle\\mathrm{ABP}<\\triangle\\mathrm{APC}$는 높이가 같으므로 $k<8-k$, 즉 $k<4$와 같다. $k=4$는 $\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{APC}$가 같아 제외된다. 따라서 남는 값은 $2$뿐이다.",
          "검산하면 $k=2$일 때 $\\triangle\\mathrm{GBP}=1$, $\\triangle\\mathrm{GPC}=3$, $\\triangle\\mathrm{ABP}=3$, $\\triangle\\mathrm{APC}=9$로 조건에 맞는다. $k=4$는 두 넓이가 모두 $6$으로 같아 부등호 조건을 만족하지 않고, $k=6$은 $\\triangle\\mathrm{ABP}$가 더 크다. 답은 $k=2$이다.",
        ],
        methods: [
          {
            full: "$\\triangle\\mathrm{GBC}=4$를 구하고 $\\triangle\\mathrm{GBP}=\\frac{k}{2}$, $\\triangle\\mathrm{GPC}=4-\\frac{k}{2}$를 바르게 나타낸다. $2$점",
            partial:
              "$\\triangle\\mathrm{GBC}=4$만 맞거나 비례식만 바르면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}=12\\times\\frac{k}{8}$을 구한 뒤 $\\frac{1}{3}$ 관계로 연결해도 인정",
            error:
              "$\\triangle\\mathrm{GBC}$를 $\\triangle\\mathrm{ABC}$의 $\\frac{1}{2}$로 보는 경우",
          },
          {
            full: "정수 조건에서 $k$가 짝수임을 이끌고 $1\\le k\\le 7$의 후보 $2,4,6$을 모두 찾는다. $2$점",
            partial: "짝수 조건은 맞으나 후보 나열이 불완전하면 $1$점",
            alternative: "$k=1$부터 $k=7$까지 대입하여 판별해도 인정",
            error: "홀수 $k$를 후보에 남기는 경우",
          },
          {
            full: "$k<4$를 얻고 $k=4$가 두 넓이가 같아 제외됨을 밝혀 후보를 $2$로 확정한다. $2$점",
            partial: "부등식은 세웠으나 $k=4$ 처리가 불분명하면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{APC}$를 직접 계산해 비교해도 인정",
            error: "$k\\le 4$로 보고 $k=4$를 답에 넣는 경우",
          },
        ],
      },
      {
        values: [45, 20],
        answer: ["4", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "무게중심 $\\mathrm{G}$에 의해 $\\triangle\\mathrm{GBC}$의 넓이는 $\\triangle\\mathrm{ABC}$ 넓이의 $\\frac{1}{3}$이므로 $45\\div 3=15$이다.",
          "높이가 같은 $\\triangle\\mathrm{GBP}$와 $\\triangle\\mathrm{GPC}$의 넓이의 비는 $k:(20-k)$이다. 따라서 $\\triangle\\mathrm{GBP}=15\\times\\frac{k}{20}=\\frac{3k}{4}$이고 $\\triangle\\mathrm{GPC}=15-\\frac{3k}{4}$이다.",
          "$\\frac{3k}{4}$가 정수이려면 $3k$가 $4$의 배수여야 한다. $3$과 $4$는 서로소이므로 $k$가 $4$의 배수여야 하고, 이때 $15-\\frac{3k}{4}$도 정수이다. $1\\le k\\le 19$에서 후보는 $4,8,12,16$이다.",
          "꼭짓점 $\\mathrm{A}$에서의 높이가 같으므로 $\\triangle\\mathrm{ABP}<\\triangle\\mathrm{APC}$는 $k<20-k$, 즉 $k<10$과 같다. 따라서 후보 중 $4,8$이 남고, $12,16$은 $\\triangle\\mathrm{ABP}$가 더 커서 제외된다.",
          "검산하면 $k=4$일 때 $\\triangle\\mathrm{GBP}=3$, $\\triangle\\mathrm{GPC}=12$, $\\triangle\\mathrm{ABP}=9$, $\\triangle\\mathrm{APC}=36$이다. $k=8$일 때 $\\triangle\\mathrm{GBP}=6$, $\\triangle\\mathrm{GPC}=9$, $\\triangle\\mathrm{ABP}=18$, $\\triangle\\mathrm{APC}=27$이다. 두 경우 모두 조건에 맞는다. $k=10$은 $4$의 배수가 아니며 두 넓이도 같으므로 이중으로 제외된다. 답은 $k=4,8$이다.",
        ],
        methods: [
          {
            full: "$\\triangle\\mathrm{GBC}=15$를 구하고 $\\triangle\\mathrm{GBP}=\\frac{3k}{4}$, $\\triangle\\mathrm{GPC}=15-\\frac{3k}{4}$를 바르게 나타낸다. $2$점",
            partial:
              "$\\triangle\\mathrm{GBC}=15$만 맞거나 비례식만 바르면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}=45\\times\\frac{k}{20}$를 구해 $\\frac{1}{3}$ 관계로 연결해도 인정",
            error:
              "$\\frac{15k}{20}$를 약분하지 못하거나 $\\frac{3k}{4}$를 $\\frac{k}{4}$로 잘못 계산하는 경우",
          },
          {
            full: "$3k$가 $4$의 배수임에서 $k$가 $4$의 배수임을 이끌고 $1\\le k\\le 19$의 후보 $4,8,12,16$을 모두 찾는다. $2$점",
            partial: "$4$의 배수 조건은 맞으나 후보가 불완전하면 $1$점",
            alternative: "$k=1$부터 $k=19$까지 대입하여 판별해도 인정",
            error:
              "짝수이기만 하면 된다고 보아 $k=2,6$ 등을 후보에 남기는 경우",
          },
          {
            full: "$k<10$을 얻어 후보를 $4,8$로 확정한다. $2$점",
            partial: "부등식 방향은 맞으나 후보 정리가 틀리면 $1$점",
            alternative:
              "$\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{APC}$를 직접 계산해 비교해도 인정",
            error: "부등식 방향을 반대로 하여 $12,16$을 답으로 고르는 경우",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20705-formula-9e78bc075927",
    grade: "중2",
    section: "삼각형의 무게중심",
    difficulty: "심화중",
    title: "무게중심과 중점연결 삼각형의 넓이가 만드는 약수·배수 조건",
    insight:
      "삼각형 GDE의 넓이 N/$12$와 사각형 ABDE의 넓이 $3$N/$4$를 각각 구해 자연수 조건으로 바꾸고, 여기에 삼각형 ABG와 삼각형 GCE... 의 넓이 합 N/$3$의 배수 조건과 상한 조건을 함께 만족하는 N의 개수를 빠짐없이 세어야 한다. 서로 독립인 두 넓이 판단을 연결하여 후보를 완전하게 센다.",
    prerequisites: ["m2-07-04-c1", "m2-07-04-c2"],
    template:
      "삼각형 $\\mathrm{ABC}$의 넓이가 $N$ $\\mathrm{cm}^2$이고 $N$은 자연수이다. 삼각형 $\\mathrm{ABC}$의 무게중심을 $\\mathrm{G}$, 변 $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{CA}}$의 중점을 각각 $\\mathrm{D}$, $\\mathrm{E}$라 하자. 삼각형 $\\mathrm{GDE}$의 넓이와 사각형 $\\mathrm{ABDE}$의 넓이가 모두 자연수이고, 사각형 $\\mathrm{GDCE}$의 넓이는 $[[p]]$의 배수이며, $N\\ge [[l]]$이고 사각형 $\\mathrm{ABDE}$의 넓이는 $[[m]]$ $\\mathrm{cm}^2$ 이하이다. 가능한 $N$의 개수를 구하고, 그 근거를 풀이 과정과 함께 서술하시오.",
    parameters: ["p", "l", "m"],
    domains: [{ name: "n", low: ["int", "1"], high: ["int", "1000"] }],
    conditions: [
      [
        "compare",
        [">="],
        [
          ["var", "n"],
          ["var", "l"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "n"], ["int", "12"]],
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
            ["arithmetic", "/", ["var", "n"], ["int", "3"]],
            ["var", "p"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["arithmetic", "*", ["int", "3"], ["var", "n"]],
          ["arithmetic", "*", ["int", "4"], ["var", "m"]],
        ],
      ],
    ],
    score: ["var", "n"],
    reduction: "count",
    editions: [
      {
        values: [8, 50, 150],
        answer: ["6"],
        branch: "조건을 만족하는 경우 6가지",
        steps: [
          "점 $\\mathrm{G}$는 중선 $\\overline{\\mathrm{AD}}$ 위에 있고 $\\overline{\\mathrm{DE}}$는 삼각형 $\\mathrm{ABC}$의 두 변의 중점을 이은 선분이므로 $\\overline{\\mathrm{DE}}$는 $\\overline{\\mathrm{AB}}$와 평행하고 길이는 절반이다. 따라서 삼각형 $\\mathrm{GDE}$와 삼각형 $\\mathrm{GAB}$는 닮음비가 $1:2$, 넓이의 비가 $1:4$이다.",
          "삼각형 $\\mathrm{GAB}$의 넓이는 삼각형 $\\mathrm{ABC}$ 넓이의 $\\frac{1}{3}$이므로 $\\frac{N}{3}$이고, 삼각형 $\\mathrm{GDE}$의 넓이는 $\\frac{N}{12}$이다. 삼각형 $\\mathrm{CDE}$는 삼각형 $\\mathrm{CAB}$와 닮음비 $1:2$이므로 넓이가 $\\frac{N}{4}$이다.",
          "사각형 $\\mathrm{ABDE}$의 넓이는 $N-\\frac{N}{4}$로 $\\frac{3N}{4}$이다. 점 $\\mathrm{G}$와 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$의 서로 반대쪽에 있으므로 사각형 $\\mathrm{GDCE}$의 넓이는 $\\frac{N}{4}+\\frac{N}{12}$로 $\\frac{N}{3}$이다.",
          "삼각형 $\\mathrm{GDE}$의 넓이가 자연수이려면 $N$은 $12$의 배수여야 한다. 이때 $\\frac{3N}{4}$도 자연수이므로 사각형 $\\mathrm{ABDE}$ 조건은 자동으로 성립한다. $\\frac{N}{3}$이 $8$의 배수이면 $N$은 $24$의 배수이고, $24$의 배수는 $12$의 배수이므로 $N$은 $24$의 배수이면 충분하다.",
          "범위는 $N\\ge 50$과 $\\frac{3N}{4}\\le 150$에서 $50\\le N\\le 200$이다. 이 범위의 $24$의 배수는 $72$, $96$, $120$, $144$, $168$, $192$이고 $48$은 너무 작고 $216$은 너무 크다. 예를 들어 $N=72$이면 세 넓이가 $6$, $54$, $24$로 모두 조건에 맞다. 따라서 가능한 $N$은 $6$개이다.",
        ],
        methods: [
          {
            full: "($2$점) 삼각형 $\\mathrm{GDE}$, 사각형 $\\mathrm{ABDE}$, 사각형 $\\mathrm{GDCE}$의 넓이를 $\\frac{N}{12}$, $\\frac{3N}{4}$, $\\frac{N}{3}$로 모두 올바르게 구하고 닮음 또는 무게중심 성질을 근거로 쓴다.",
            partial:
              "($1$점) 세 넓이 중 일부만 옳거나 값은 옳지만 근거가 없다.",
            alternative:
              "삼각형 $\\mathrm{ABC}$를 중선으로 나눈 여섯 개의 작은 삼각형의 넓이가 각각 $\\frac{N}{6}$임을 이용해 같은 값을 얻어도 만점이다.",
            error:
              "삼각형 $\\mathrm{GDE}$를 $\\frac{N}{6}$이나 $\\frac{N}{9}$로 잘못 계산한다.",
          },
          {
            full: "($2$점) 자연수 조건을 $N$이 $12$의 배수, $\\frac{N}{3}$이 $8$의 배수에서 $24$의 배수로 정리한다.",
            partial: "($1$점) $12$의 배수와 $24$의 배수 중 한 조건만 얻는다.",
            alternative:
              "최소공배수를 이용하거나 $N=24k$로 놓고 각 넓이가 자연수임을 확인해도 인정한다.",
            error:
              "$8$의 배수 조건을 $N$ 자체에 적용해 $N$이 $8$의 배수라고 한다.",
          },
          {
            full: "($2$점) 범위를 $50\\le N\\le 200$으로 바르게 정리하고 $24$의 배수를 빠짐없이 구한다.",
            partial:
              "($1$점) 범위는 옳으나 배수를 하나 빠뜨리거나 하나 더 넣는다.",
            alternative:
              "$24k$에서 $k$의 범위를 구해 $k=3,4,5,6,7,8$로 세어도 인정한다.",
            error: "$\\frac{3N}{4}\\le 150$을 $N\\le 150$으로 처리한다.",
          },
        ],
      },
      {
        values: [5, 100, 300],
        answer: ["5"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "점 $\\mathrm{G}$는 중선 $\\overline{\\mathrm{AD}}$ 위에 있고 $\\overline{\\mathrm{DE}}$는 $\\overline{\\mathrm{AB}}$와 평행하며 길이가 절반이다. 따라서 삼각형 $\\mathrm{GDE}$는 삼각형 $\\mathrm{GAB}$와 닮음비가 $1:2$이므로 넓이는 $\\frac{N}{3}$의 $\\frac{1}{4}$인 $\\frac{N}{12}$이다.",
          "삼각형 $\\mathrm{CDE}$의 넓이는 $\\frac{N}{4}$이므로 사각형 $\\mathrm{ABDE}$의 넓이는 $\\frac{3N}{4}$이다. 사각형 $\\mathrm{GDCE}$는 삼각형 $\\mathrm{CDE}$와 삼각형 $\\mathrm{GDE}$를 합친 도형이므로 넓이가 $\\frac{N}{3}$이다.",
          "삼각형 $\\mathrm{GDE}$의 넓이가 자연수이므로 $N$은 $12$의 배수이다. $\\frac{N}{3}$이 $5$의 배수이면 $N$은 $15$의 배수이다. $12$와 $15$의 최소공배수가 $60$이므로 $N$은 $60$의 배수이다.",
          "범위는 $N\\ge 100$과 $\\frac{3N}{4}\\le 300$에서 $100\\le N\\le 400$이다. 이 범위의 $60$의 배수는 $120$, $180$, $240$, $300$, $360$이고 $60$은 너무 작으며 $420$은 너무 크다.",
          "검산으로 $N=120$이면 세 넓이가 $10$, $90$, $40$이고 $N=360$이면 $30$, $270$, $120$이어서 모두 조건에 맞는다. 따라서 가능한 $N$은 $5$개이다.",
        ],
        methods: [
          {
            full: "($2$점) 세 넓이를 $\\frac{N}{12}$, $\\frac{3N}{4}$, $\\frac{N}{3}$로 올바르게 구하고 근거를 쓴다.",
            partial: "($1$점) 일부만 옳거나 근거가 없다.",
            alternative:
              "여섯 개의 작은 삼각형의 넓이가 같다는 성질로 구해도 인정한다.",
            error:
              "사각형 $\\mathrm{GDCE}$를 삼각형 $\\mathrm{CDE}$의 넓이만으로 계산해 $\\frac{N}{4}$로 쓴다.",
          },
          {
            full: "($2$점) $12$의 배수와 $15$의 배수 조건을 합쳐 $60$의 배수로 정리한다.",
            partial:
              "($1$점) $15$의 배수까지만 구하거나 최소공배수 계산이 틀린다.",
            alternative: "$N=60k$로 놓고 확인해도 인정한다.",
            error: "$12$와 $15$의 곱인 $180$의 배수로만 한정한다.",
          },
          {
            full: "($2$점) $100\\le N\\le 400$에서 $60$의 배수 $5$개를 빠짐없이 구한다.",
            partial: "($1$점) 범위는 옳으나 하나를 빠뜨리거나 더 넣는다.",
            alternative: "$k=2,3,4,5,6$으로 세어도 인정한다.",
            error: "$N\\le 300$으로 처리해 $360$을 빠뜨린다.",
          },
        ],
      },
      {
        values: [6, 30, 120],
        answer: ["4"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overline{\\mathrm{DE}}$가 $\\overline{\\mathrm{AB}}$와 평행하고 길이가 절반이며 점 $\\mathrm{G}$가 중선 $\\overline{\\mathrm{AD}}$를 $2:1$로 나누므로 삼각형 $\\mathrm{GDE}$와 삼각형 $\\mathrm{GAB}$의 닮음비는 $1:2$이다. 삼각형 $\\mathrm{GAB}$의 넓이가 $\\frac{N}{3}$이므로 삼각형 $\\mathrm{GDE}$의 넓이는 $\\frac{N}{12}$이다.",
          "삼각형 $\\mathrm{CDE}$의 넓이는 $\\frac{N}{4}$이므로 사각형 $\\mathrm{ABDE}$의 넓이는 $\\frac{3N}{4}$이고, 사각형 $\\mathrm{GDCE}$의 넓이는 $\\frac{N}{4}+\\frac{N}{12}$로 $\\frac{N}{3}$이다.",
          "삼각형 $\\mathrm{GDE}$ 조건에서 $N$은 $12$의 배수이다. 사각형 $\\mathrm{GDCE}$ 조건에서 $\\frac{N}{3}$이 $6$의 배수이므로 $N$은 $18$의 배수이다. $12$와 $18$의 최소공배수는 $36$이므로 $N$은 $36$의 배수이다.",
          "범위는 $N\\ge 30$과 $\\frac{3N}{4}\\le 120$에서 $30\\le N\\le 160$이다. 이 범위의 $36$의 배수는 $36$, $72$, $108$, $144$이고 $180$은 범위를 넘는다.",
          "검산으로 $N=36$이면 세 넓이가 $3$, $27$, $12$이고 $N=144$이면 $12$, $108$, $48$이어서 모두 조건에 맞는다. 따라서 가능한 $N$은 $4$개이다.",
        ],
        methods: [
          {
            full: "($2$점) 세 넓이를 $\\frac{N}{12}$, $\\frac{3N}{4}$, $\\frac{N}{3}$로 바르게 구하고 근거를 쓴다.",
            partial: "($1$점) 일부만 옳거나 근거가 없다.",
            alternative:
              "중선으로 나뉜 여섯 삼각형의 넓이를 이용해도 인정한다.",
            error:
              "삼각형 $\\mathrm{GDE}$를 삼각형 $\\mathrm{GAB}$와 넓이가 같다고 본다.",
          },
          {
            full: "($2$점) $12$의 배수와 $18$의 배수 조건에서 $36$의 배수를 얻는다.",
            partial: "($1$점) $18$의 배수까지만 구하거나 최소공배수가 틀린다.",
            alternative: "$N=36k$로 놓고 확인해도 인정한다.",
            error: "$12$와 $18$의 최소공배수를 $72$로 잘못 쓴다.",
          },
          {
            full: "($2$점) $30\\le N\\le 160$에서 $36$의 배수 $4$개를 모두 구한다.",
            partial: "($1$점) 범위는 옳으나 배수를 하나 빠뜨리거나 더 넣는다.",
            alternative: "$k=1,2,3,4$로 세어도 인정한다.",
            error: "$N\\ge 30$이므로 $36$을 제외한다.",
          },
        ],
      },
      {
        values: [7, 20, 210],
        answer: ["3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{DE}}$는 $\\overline{\\mathrm{AB}}$와 평행하고 길이가 절반이며 점 $\\mathrm{G}$는 중선 $\\overline{\\mathrm{AD}}$ 위에 있으므로 삼각형 $\\mathrm{GDE}$와 삼각형 $\\mathrm{GAB}$는 닮음비가 $1:2$이다. 삼각형 $\\mathrm{GAB}$의 넓이가 $\\frac{N}{3}$이므로 삼각형 $\\mathrm{GDE}$의 넓이는 $\\frac{N}{12}$이다.",
          "삼각형 $\\mathrm{CDE}$의 넓이는 $\\frac{N}{4}$이다. 따라서 사각형 $\\mathrm{ABDE}$의 넓이는 $\\frac{3N}{4}$이고, 사각형 $\\mathrm{GDCE}$의 넓이는 $\\frac{N}{3}$이다.",
          "$N$은 $12$의 배수여야 하고, $\\frac{N}{3}$이 $7$의 배수이므로 $N$은 $21$의 배수여야 한다. $12$와 $21$의 최소공배수가 $84$이므로 $N$은 $84$의 배수이다.",
          "범위는 $N\\ge 20$과 $\\frac{3N}{4}\\le 210$에서 $20\\le N\\le 280$이다. 이 범위의 $84$의 배수는 $84$, $168$, $252$이고 $336$은 범위를 넘는다.",
          "검산으로 $N=84$이면 세 넓이가 $7$, $63$, $28$이고 $N=252$이면 $21$, $189$, $84$여서 모두 조건에 맞는다. 따라서 가능한 $N$은 $3$개이다.",
        ],
        methods: [
          {
            full: "($2$점) 세 넓이를 $\\frac{N}{12}$, $\\frac{3N}{4}$, $\\frac{N}{3}$로 바르게 구하고 근거를 쓴다.",
            partial: "($1$점) 일부만 옳거나 근거가 없다.",
            alternative:
              "무게중심으로 나뉜 여섯 삼각형의 넓이가 같음을 이용해도 인정한다.",
            error:
              "사각형 $\\mathrm{GDCE}$의 넓이에 삼각형 $\\mathrm{GDE}$를 포함하지 않는다.",
          },
          {
            full: "($2$점) $12$의 배수와 $21$의 배수 조건에서 $84$의 배수를 얻는다.",
            partial: "($1$점) $21$의 배수까지만 구하거나 최소공배수가 틀린다.",
            alternative: "$N=84k$로 놓고 확인해도 인정한다.",
            error: "$12$와 $21$의 최소공배수를 $252$로 쓴다.",
          },
          {
            full: "($2$점) $20\\le N\\le 280$에서 $84$의 배수 $3$개를 모두 구한다.",
            partial: "($1$점) 범위는 옳으나 배수를 하나 빠뜨리거나 더 넣는다.",
            alternative: "$k=1,2,3$으로 세어도 인정한다.",
            error:
              "$\\frac{3N}{4}\\le 210$을 $N\\le 210$으로 처리해 $252$를 빠뜨린다.",
          },
        ],
      },
    ],
  },
];

export const m207part1Wave1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
