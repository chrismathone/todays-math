import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-j10501-formula-d4a0f14044c9",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화중",
    title: "등간격 점에서 중점이 점이 되는 선분의 길이 모으기",
    insight:
      "중점 조건과 길이의 배수 조건이 서로 독립적으로 주어지고, 두 조건을 한 번호 차의 배수 조건으로 합치는 판단이 필요하다. 조건 하나만 보면 틀리는 경우를 직접 배제하고 가능한 번호 차를 빠짐없이 찾아야 한다",
    prerequisites: ["m1-01-03-c2", "m1-01-04-c2", "m1-02-02-c5"],
    template:
      "한 직선 위에 $[[n]]$개의 점 $\\mathrm{A}_1$, $\\mathrm{A}_2$, $\\cdots$, $\\mathrm{A}_{[[n]]}$이 이 순서로 있고 이웃한 두 점 사이의 거리는 모두 $[[s]]$ cm이다. 이 점 중 서로 다른 두 점 $\\mathrm{A}_x$, $\\mathrm{A}_y$ ($x<y$)를 양 끝점으로 하는 선분 중에서, 그 중점이 주어진 $[[n]]$개의 점 중 하나이고 길이가 $[[k]]$ cm의 배수인 선분을 생각한다. 이런 선분의 길이를 서로 다른 값끼리만 모아 더한 값을 구하고, 가능한 경우를 빠뜨리지 않았음을 설명하시오.",
    parameters: ["n", "s", "k"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["var", "n"] },
      {
        name: "y",
        low: ["arithmetic", "+", ["var", "x"], ["int", "1"]],
        high: ["var", "n"],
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
            ["arithmetic", "+", ["var", "x"], ["var", "y"]],
            ["int", "2"],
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
              ["arithmetic", "-", ["var", "y"], ["var", "x"]],
              ["var", "s"],
            ],
            ["var", "k"],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "*",
      ["arithmetic", "-", ["var", "y"], ["var", "x"]],
      ["var", "s"],
    ],
    reduction: "sum_distinct",
    editions: [
      {
        values: [10, 3, 9],
        answer: ["18"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "두 점 $\\mathrm{A}_x$, $\\mathrm{A}_y$의 번호 차를 $d=y-x$라 하면 이웃한 두 점 사이의 거리가 $3$ cm이므로 선분 $\\overline{\\mathrm{A}_x\\mathrm{A}_y}$의 길이는 $3d$ cm이다. 점이 $10$개이므로 $d$의 범위는 $1\\le d\\le 9$이다.",
          "중점은 한 끝점에서 $\\frac{d}{2}$칸 떨어진 곳에 있고, 표시된 점은 정수 칸 위치에만 있다. 따라서 $\\frac{d}{2}$가 정수여야 하므로 $d$는 짝수이다. 이때 중점은 $\\mathrm{A}_{\\frac{x+y}{2}}$이다.",
          "길이가 $9$의 배수이면 어떤 자연수 $k$에 대하여 $3d=9k$이고, 양변을 $3$으로 나누면 $d=3k$이다. 그러므로 $d$는 $3$의 배수이다.",
          "두 조건을 함께 만족하는 $d$는 $2$와 $3$의 최소공배수 $6$의 배수이다. $1\\le d\\le 9$에서 가능한 값은 $d=6$ 하나뿐이다. 짝수인 $d=2,4,6,8$의 길이는 각각 $6$, $12$, $18$, $24$ cm이고 이 중 $9$의 배수는 $18$뿐이므로 빠진 경우가 없다.",
          "$d=6$이면 $x=1,2,3,4$이고 $y=7,8,9,10$이므로 선분은 $4$개이다. 예를 들어 $\\overline{\\mathrm{A}_1\\mathrm{A}_7}$의 중점은 $\\mathrm{A}_4$이고 길이는 $3\\times 6=18$ cm이다.",
          "$d=9$는 길이가 $27$ cm로 $9$의 배수이지만 홀수여서 중점이 표시된 점이 아니다. 따라서 서로 다른 길이는 $18$ cm 하나뿐이고 구하는 값은 $18$이다.",
        ],
        methods: [
          {
            full: "$2$점: 중점이 $\\frac{d}{2}$칸 위치에 있고 표시된 점이 되려면 $\\frac{d}{2}$가 정수여야 하므로 $d$가 짝수라고 정확히 설명한다.",
            partial:
              "$1$점: 중점의 위치를 $\\frac{d}{2}$칸으로 쓰지만 짝수 조건까지 연결하지 못하거나, 짝수라는 결론만 근거 없이 쓴다.",
            alternative:
              "번호의 합 $x+y$가 짝수이면 중점의 번호 $\\frac{x+y}{2}$가 정수라는 논증도 $2$점으로 인정한다.",
            error:
              "$d$가 홀수인 $d=3$, $d=9$를 중점이 존재한다는 이유로 포함한다.",
          },
          {
            full: "$2$점: $3d=9k$에서 $d=3k$를 얻어 $d$가 $3$의 배수임을 보이고, 짝수 조건과 합쳐 $d$가 $6$의 배수임을 구한다.",
            partial:
              "$1$점: $d$가 $3$의 배수라는 조건은 얻었으나 짝수 조건과 합치는 과정에서 $6$의 배수가 아닌 값을 남긴다.",
            alternative:
              "짝수 $d=2,4,6,8$의 길이 $6$, $12$, $18$, $24$ cm를 직접 나열하여 $9$의 배수를 찾는 방법도 $2$점으로 인정한다.",
            error:
              "길이 $3d$가 $9$의 배수이므로 $d$가 $9$의 배수여야 한다고 잘못 판단한다.",
          },
          {
            full: "$2$점: $1\\le d\\le 9$에서 $d=6$만 가능함을 밝히고 선분 $4$개의 길이가 모두 $18$ cm임을 구하며 $d=9$ 등 제외 이유를 쓴다.",
            partial:
              "$1$점: $d=6$은 찾았으나 범위 확인이나 제외한 경우의 이유가 부족하다.",
            alternative:
              "가능한 선분을 $\\overline{\\mathrm{A}_1\\mathrm{A}_7}$, $\\overline{\\mathrm{A}_2\\mathrm{A}_8}$, $\\overline{\\mathrm{A}_3\\mathrm{A}_9}$, $\\overline{\\mathrm{A}_4\\mathrm{A}_{10}}$로 직접 나열해도 $2$점으로 인정한다.",
            error:
              "같은 길이의 선분 $4$개를 서로 다른 길이로 보아 $18\\times 4=72$로 더한다.",
          },
        ],
      },
      {
        values: [14, 2, 6],
        answer: ["36"],
        branch: "조건을 만족하는 경우 10가지",
        steps: [
          "번호 차를 $d=y-x$라 하면 이웃한 점 사이의 거리가 $2$ cm이므로 선분의 길이는 $2d$ cm이다. 점이 $14$개이므로 $1\\le d\\le 13$이다.",
          "중점은 한 끝점에서 $\\frac{d}{2}$칸 떨어진 곳에 있다. 이 위치에 표시된 점이 있으려면 $\\frac{d}{2}$가 정수여야 하므로 $d$는 짝수이다.",
          "길이 $2d$가 $6$의 배수이면 어떤 자연수 $k$에 대하여 $2d=6k$이고, 양변을 $2$로 나누면 $d=3k$이다. 그러므로 $d$는 $3$의 배수이다.",
          "두 조건을 합치면 $d$는 $6$의 배수이고, $1\\le d\\le 13$에서 $d=6$, $d=12$가 가능하다. 짝수 $d=2,4,6,8,10,12$의 길이는 각각 $4$, $8$, $12$, $16$, $20$, $24$ cm이므로 $6$의 배수인 길이는 $12$와 $24$뿐이다.",
          "$d=6$이면 $x=1,2,\\cdots,8$이므로 선분은 $8$개이고 길이는 $12$ cm이다. $d=12$이면 $x=1,2$이므로 선분은 $2$개이고 길이는 $24$ cm이다. 예를 들어 $\\overline{\\mathrm{A}_1\\mathrm{A}_{13}}$의 중점은 $\\mathrm{A}_7$이다.",
          "$d=3$, $d=9$는 길이가 $6$ cm, $18$ cm로 $6$의 배수이지만 홀수여서 중점이 표시된 점이 아니다. 서로 다른 길이 $12$, $24$를 더하면 $12+24=36$이다.",
        ],
        methods: [
          {
            full: "$2$점: $d$가 짝수여야 중점이 $\\frac{d}{2}$칸 위치의 표시된 점이 됨을 정확히 설명한다.",
            partial:
              "$1$점: 중점의 위치는 썼으나 정수 칸이어야 한다는 이유를 밝히지 않는다.",
            alternative:
              "$x+y$가 짝수일 때만 $\\frac{x+y}{2}$가 번호가 된다는 논증도 $2$점으로 인정한다.",
            error:
              "홀수인 $d=3$, $d=9$를 제외하지 않고 길이 $6$, $18$을 답에 더한다.",
          },
          {
            full: "$2$점: $2d=6k$에서 $d=3k$를 얻고 짝수 조건과 합쳐 $d$가 $6$의 배수임을 구한다.",
            partial:
              "$1$점: $d$가 $3$의 배수라는 조건은 얻었으나 짝수 조건과의 결합이 불완전하다.",
            alternative:
              "짝수 $d$의 길이 $4$, $8$, $12$, $16$, $20$, $24$ cm를 나열해 $6$의 배수를 고르는 방법도 $2$점으로 인정한다.",
            error:
              "$2d$가 $6$의 배수이므로 $d$가 $6$의 배수여야 한다고 보아 같은 결론에 우연히 도달하는 잘못된 논리를 쓴다.",
          },
          {
            full: "$2$점: $d=6$, $d=12$를 모두 찾고 선분 수 $8$개, $2$개와 길이 $12$ cm, $24$ cm를 구하며 제외 이유를 밝힌다.",
            partial:
              "$1$점: $d=12$를 빠뜨리거나 선분 수와 길이 중 하나에 오류가 있다.",
            alternative:
              "$\\overline{\\mathrm{A}_1\\mathrm{A}_7}$, $\\overline{\\mathrm{A}_1\\mathrm{A}_{13}}$처럼 대표 선분의 길이로 서로 다른 값을 확인하는 방법도 $2$점으로 인정한다.",
            error:
              "$d$의 최댓값을 $14$로 착각하여 범위를 넘는 경우를 포함한다.",
          },
        ],
      },
      {
        values: [15, 5, 15],
        answer: ["90"],
        branch: "조건을 만족하는 경우 12가지",
        steps: [
          "번호 차를 $d=y-x$라 하면 이웃한 점 사이의 거리가 $5$ cm이므로 선분의 길이는 $5d$ cm이고, 점이 $15$개이므로 $1\\le d\\le 14$이다.",
          "중점이 표시된 점이 되려면 한 끝점에서 $\\frac{d}{2}$칸 떨어진 위치가 정수 칸이어야 한다. 그러므로 $d$는 짝수이다.",
          "길이 $5d$가 $15$의 배수이면 어떤 자연수 $k$에 대하여 $5d=15k$이고, 양변을 $5$로 나누면 $d=3k$이다. 따라서 $d$는 $3$의 배수이다.",
          "두 조건을 합치면 $d$는 $6$의 배수이고 $1\\le d\\le 14$에서 $d=6$, $d=12$가 가능하다. 짝수 $d=2,4,\\cdots,14$의 길이는 $10$, $20$, $30$, $40$, $50$, $60$, $70$ cm이며 $15$의 배수는 $30$과 $60$뿐이다.",
          "$d=6$이면 $x=1,2,\\cdots,9$이므로 선분은 $9$개이고 길이는 $30$ cm이다. $d=12$이면 $x=1,2,3$이므로 선분은 $3$개이고 길이는 $60$ cm이다. 예를 들어 $\\overline{\\mathrm{A}_1\\mathrm{A}_7}$의 중점은 $\\mathrm{A}_4$이다.",
          "$d=3$, $d=9$는 길이가 $15$ cm, $45$ cm로 $15$의 배수이지만 홀수여서 중점이 표시된 점이 아니다. 서로 다른 길이를 더하면 $30+60=90$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\frac{d}{2}$가 정수여야 중점이 표시된 점이 됨을 이용해 $d$가 짝수임을 정확히 설명한다.",
            partial:
              "$1$점: 중점이 $\\frac{d}{2}$칸에 있다는 사실만 쓰고 짝수 조건을 이끌어내지 못한다.",
            alternative:
              "번호의 합 $x+y$가 짝수라는 조건으로 바꾸어 설명해도 $2$점으로 인정한다.",
            error:
              "홀수인 $d=3$, $d=9$의 길이 $15$, $45$를 포함하여 합을 구한다.",
          },
          {
            full: "$2$점: $5d=15k$에서 $d=3k$를 얻고 짝수 조건과 결합하여 $d$가 $6$의 배수임을 구한다.",
            partial:
              "$1$점: $3$의 배수 조건까지만 정확하고 최소공배수로 합치는 과정에 오류가 있다.",
            alternative:
              "짝수 $d$에 대한 길이 $10$, $20$, $30$, $40$, $50$, $60$, $70$ cm를 나열해 $15$의 배수를 찾는 방법도 $2$점으로 인정한다.",
            error:
              "$5$와 $15$의 최대공약수를 잘못 구해 $d$가 $15$의 배수여야 한다고 판단한다.",
          },
          {
            full: "$2$점: $d=6$, $d=12$를 찾고 선분 수 $9$개, $3$개와 길이 $30$ cm, $60$ cm를 구하며 $d=15$가 범위 밖임을 확인한다.",
            partial:
              "$1$점: 가능한 $d$ 중 하나를 빠뜨리거나 선분 수 계산에 오류가 있다.",
            alternative:
              "선분 수를 세지 않고 서로 다른 길이만 구하더라도 가능한 $d$가 완전하면 $2$점으로 인정한다.",
            error:
              "선분 수를 합쳐 $9+3=12$개로 보고 길이의 합을 $12$로 곱하여 구한다.",
          },
        ],
      },
      {
        values: [19, 4, 6],
        answer: ["144"],
        branch: "조건을 만족하는 경우 21가지",
        steps: [
          "번호 차를 $d=y-x$라 하면 이웃한 점 사이의 거리가 $4$ cm이므로 선분의 길이는 $4d$ cm이다. 점이 $19$개이므로 $1\\le d\\le 18$이다.",
          "중점이 표시된 점이 되려면 $\\frac{d}{2}$칸이 정수 칸이어야 하므로 $d$는 짝수이다. 이때 중점은 $\\mathrm{A}_{\\frac{x+y}{2}}$이다.",
          "길이 $4d$가 $6$의 배수이면 어떤 자연수 $k$에 대하여 $4d=6k$이고, 양변을 $2$로 나누면 $2d=3k$이다. $2$와 $3$은 서로소이므로 $k$가 짝수이고 $d$는 $3$의 배수이다.",
          "두 조건을 합치면 $d$는 $6$의 배수이므로 $1\\le d\\le 18$에서 $d=6$, $12$, $18$이 가능하다. 짝수 $d=2,4,\\cdots,18$의 길이는 $8$, $16$, $24$, $32$, $40$, $48$, $56$, $64$, $72$ cm이며 $6$의 배수는 $24$, $48$, $72$뿐이다.",
          "$d=6$이면 $x=1,\\cdots,13$이므로 선분은 $13$개이고 길이는 $24$ cm이다. $d=12$이면 $x=1,\\cdots,7$이므로 $7$개이고 길이는 $48$ cm이다. $d=18$이면 $\\overline{\\mathrm{A}_1\\mathrm{A}_{19}}$ $1$개이고 길이는 $72$ cm이다.",
          "$d=3$, $9$, $15$는 길이가 $6$의 배수이지만 홀수여서 중점이 표시된 점이 아니다. 서로 다른 길이를 더하면 $24+48+72=144$이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\frac{d}{2}$가 정수여야 중점이 표시된 점이 됨을 이용해 $d$가 짝수임을 정확히 설명한다.",
            partial:
              "$1$점: 중점의 위치만 설명하고 짝수라는 결론을 연결하지 못한다.",
            alternative:
              "$x+y$가 짝수라는 조건으로 바꾸어 설명해도 $2$점으로 인정한다.",
            error: "홀수인 $d=3$, $9$, $15$를 중점 조건과 무관하게 포함한다.",
          },
          {
            full: "$2$점: $4d=6k$에서 $2d=3k$를 얻고 $2$와 $3$이 서로소임을 이용해 $d$가 $3$의 배수임을 보이며 짝수 조건과 합쳐 $6$의 배수를 구한다.",
            partial:
              "$1$점: $d$가 $3$의 배수라는 결론은 맞지만 근거가 없거나 짝수 조건과 합치지 못한다.",
            alternative:
              "짝수 $d$의 길이 $8$, $16$, $24$, $32$, $40$, $48$, $56$, $64$, $72$ cm를 나열해 $6$의 배수를 고르는 방법도 $2$점으로 인정한다.",
            error:
              "$4$가 $6$의 약수라고 착각하여 $d$를 $\\frac{3}{2}$의 배수로 두는 등 약수 관계를 잘못 쓴다.",
          },
          {
            full: "$2$점: $d=6$, $12$, $18$을 모두 찾고 각 길이 $24$, $48$, $72$ cm를 구하며 홀수 $d$를 제외한 이유를 쓴다.",
            partial: "$1$점: $d=18$을 빠뜨리거나 길이 계산에 오류가 있다.",
            alternative:
              "선분 수 $13$개, $7$개, $1$개를 구하지 않고 서로 다른 길이만 정확히 구해도 $2$점으로 인정한다.",
            error: "선분 수를 길이에 곱하여 같은 길이를 여러 번 더한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j10502-formula-54ded363fbd1",
    grade: "중1",
    section: "각",
    difficulty: "심화중",
    title: "맞꼭지각과 평각으로 두 미지수를 정하고 수선과의 각 구하기",
    insight:
      "맞꼭지각의 성질, 평각, 직각, 일차방정식의 풀이를 연결해야 한다. 평각의 식에서 y가 소거됨을 알아차려야 하고, 직각 반직선이 ∠AOD 안쪽에 있는지 바깥쪽에 있는지 크기 비교로 판단해야 한다.",
    prerequisites: ["m1-03-06-c4", "m1-03-03-c1"],
    template:
      "두 직선 $\\overleftrightarrow{\\mathrm{AB}}$와 $\\overleftrightarrow{\\mathrm{CD}}$가 점 $\\mathrm{O}$에서 만나고, 점 $\\mathrm{O}$를 시작점으로 하는 네 반직선 $\\overrightarrow{\\mathrm{OA}}$, $\\overrightarrow{\\mathrm{OC}}$, $\\overrightarrow{\\mathrm{OB}}$, $\\overrightarrow{\\mathrm{OD}}$가 이 순서로 놓여 있다. 두 자연수 $x$, $y$에 대하여 $\\angle\\mathrm{AOC}=([[p]]x+y)^\\circ$, $\\angle\\mathrm{BOD}=(x+[[q]]y+[[r]])^\\circ$, $\\angle\\mathrm{AOD}=([[s]]x-y)^\\circ$이다. 반직선 $\\overrightarrow{\\mathrm{OE}}$는 직선 $\\overleftrightarrow{\\mathrm{AB}}$와 수직이고 점 $\\mathrm{D}$와 직선 $\\overleftrightarrow{\\mathrm{AB}}$에 대하여 같은 쪽에 있다. 이때 $\\angle\\mathrm{DOE}$의 크기를 구하고, 그 과정을 설명하시오. (단, 각의 단위는 도이다.)",
    parameters: ["p", "q", "r", "s"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "90"] },
      { name: "y", low: ["int", "1"], high: ["int", "90"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["var", "p"], ["var", "x"]],
            ["var", "y"],
          ],
          [
            "arithmetic",
            "+",
            [
              "arithmetic",
              "+",
              ["var", "x"],
              ["arithmetic", "*", ["var", "q"], ["var", "y"]],
            ],
            ["var", "r"],
          ],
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
              ["arithmetic", "*", ["var", "p"], ["var", "x"]],
              ["var", "y"],
            ],
            [
              "arithmetic",
              "-",
              ["arithmetic", "*", ["var", "s"], ["var", "x"]],
              ["var", "y"],
            ],
          ],
          ["int", "180"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "-",
            ["arithmetic", "*", ["var", "s"], ["var", "x"]],
            ["var", "y"],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: [
      "call",
      "abs",
      [
        [
          "arithmetic",
          "-",
          ["int", "90"],
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["var", "p"], ["var", "x"]],
            ["var", "y"],
          ],
        ],
      ],
    ],
    reduction: "value",
    editions: [
      {
        values: [2, 2, 10, 4],
        answer: ["10"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "네 반직선이 $\\mathrm{A}$, $\\mathrm{C}$, $\\mathrm{B}$, $\\mathrm{D}$ 순서로 놓여 있으므로 $\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{BOD}$는 두 직선이 만나서 생기는 맞꼭지각이다. 또 세 점 $\\mathrm{C}$, $\\mathrm{O}$, $\\mathrm{D}$가 한 직선 위에 있으므로 $\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{AOD}$는 합이 평각이다.",
          "맞꼭지각의 크기가 같으므로 $2x+y=x+2y+10$이다. 양변에서 $x+y$를 빼면 $x=y+10$이 된다.",
          "평각의 식은 $(2x+y)+(4x-y)=180$이다. 괄호를 풀어 동류항을 묶으면 $y$가 소거되어 $6x=180$이므로 $x=30$이다. 이를 $x=y+10$에 넣으면 $y=20$이다.",
          "세 각을 구하면 $\\angle\\mathrm{AOC}=2\\times30+20=80^\\circ$, $\\angle\\mathrm{BOD}=30+2\\times20+10=80^\\circ$, $\\angle\\mathrm{AOD}=4\\times30-20=100^\\circ$이다. $x$, $y$는 자연수이고 $80^\\circ+100^\\circ=180^\\circ$이므로 모든 조건을 만족한다.",
          "$\\overrightarrow{\\mathrm{OE}}$는 직선 $\\overleftrightarrow{\\mathrm{AB}}$와 수직이므로 $\\angle\\mathrm{AOE}=90^\\circ$이다. 점 $\\mathrm{D}$와 같은 쪽에서 $\\overrightarrow{\\mathrm{OA}}$로부터 잰 각이 $\\angle\\mathrm{AOD}=100^\\circ$로 $90^\\circ$보다 크므로 $\\overrightarrow{\\mathrm{OE}}$는 $\\angle\\mathrm{AOD}$ 안쪽에 있다.",
          "따라서 $\\angle\\mathrm{DOE}=\\angle\\mathrm{AOD}-\\angle\\mathrm{AOE}=100^\\circ-90^\\circ=10^\\circ$이다.",
        ],
        methods: [
          {
            full: "맞꼭지각의 식 $2x+y=x+2y+10$과 평각의 식 $(2x+y)+(4x-y)=180$을 모두 바르게 세우고, 평각의 식에서 $y$가 소거됨을 쓰면 $2$점이다.",
            partial:
              "두 식 중 하나만 바르게 세우거나, 두 식을 세웠으나 $y$의 소거 언급이 없으면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{AOC}+\\angle\\mathrm{BOD}$ 대신 $\\angle\\mathrm{AOC}=\\angle\\mathrm{BOD}$와 $\\angle\\mathrm{AOC}+\\angle\\mathrm{AOD}=180^\\circ$를 이용하는 서술이면 같은 점수를 준다. 또한 $\\angle\\mathrm{BOD}+\\angle\\mathrm{AOD}=180^\\circ$처럼 맞꼭지각을 바꿔 쓴 평각 식도 인정한다.",
            error:
              "$\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{AOD}$의 합을 $90^\\circ$나 $360^\\circ$로 잘못 놓는 오류가 흔하다.",
          },
          {
            full: "$6x=180$에서 $x=30$, 이어서 $y=20$을 구하고 세 각 $80^\\circ$, $80^\\circ$, $100^\\circ$로 검산하면 $2$점이다.",
            partial:
              "$x$ 또는 $y$ 중 하나만 구했거나 계산 실수가 한 번 있으면 $1$점이다.",
            alternative:
              "$x=y+10$을 평각의 식에 대입해 $y$를 먼저 구한 뒤 $x$를 구하는 풀이도 인정한다.",
            error:
              "$2x+y=x+2y+10$에서 이항할 때 $10$의 부호를 틀려 $x=y-10$으로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\angle\\mathrm{AOE}=90^\\circ$와 $\\angle\\mathrm{AOD}=100^\\circ$를 비교해 $\\overrightarrow{\\mathrm{OE}}$가 $\\angle\\mathrm{AOD}$ 안쪽에 있음을 밝히고 $\\angle\\mathrm{DOE}=100^\\circ-90^\\circ=10^\\circ$를 구하면 $2$점이다.",
            partial:
              "$\\angle\\mathrm{AOE}=90^\\circ$는 썼으나 위치 판단 없이 차만 계산하면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOE}=90^\\circ$를 이용해 $\\angle\\mathrm{BOD}=80^\\circ$와 비교하여 $\\angle\\mathrm{DOE}=90^\\circ-80^\\circ=10^\\circ$로 구하는 풀이도 인정한다.",
            error:
              "$100^\\circ+90^\\circ=190^\\circ$ 또는 $180^\\circ-100^\\circ=80^\\circ$로 구하는 오류가 흔하다.",
          },
        ],
      },
      {
        values: [4, 4, 15, 5],
        answer: ["5"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "네 반직선이 $\\mathrm{A}$, $\\mathrm{C}$, $\\mathrm{B}$, $\\mathrm{D}$ 순서로 놓여 있으므로 $\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{BOD}$는 맞꼭지각이고 크기가 같다. 점 $\\mathrm{C}$, $\\mathrm{O}$, $\\mathrm{D}$가 한 직선 위에 있으므로 $\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{AOD}$의 합은 $180^\\circ$이다.",
          "맞꼭지각에서 $4x+y=x+4y+15$이다. 양변에서 $x+y$를 빼면 $3x=3y+15$이므로 $x=y+5$이다.",
          "평각에서 $(4x+y)+(5x-y)=180$이다. $y$가 소거되어 $9x=180$이므로 $x=20$이고, $x=y+5$에서 $y=15$이다.",
          "세 각은 $\\angle\\mathrm{AOC}=4\\times20+15=95^\\circ$, $\\angle\\mathrm{BOD}=20+4\\times15+15=95^\\circ$, $\\angle\\mathrm{AOD}=5\\times20-15=85^\\circ$이다. $x$, $y$는 자연수이고 $95^\\circ+85^\\circ=180^\\circ$이므로 조건을 만족한다.",
          "$\\angle\\mathrm{AOE}=90^\\circ$이고 $\\overrightarrow{\\mathrm{OE}}$와 $\\overrightarrow{\\mathrm{OD}}$는 직선 $\\overleftrightarrow{\\mathrm{AB}}$의 같은 쪽에 있다. $\\angle\\mathrm{AOD}=85^\\circ$는 $90^\\circ$보다 작으므로 $\\overrightarrow{\\mathrm{OD}}$가 $\\angle\\mathrm{AOE}$ 안쪽에 있다.",
          "따라서 $\\angle\\mathrm{DOE}=\\angle\\mathrm{AOE}-\\angle\\mathrm{AOD}=90^\\circ-85^\\circ=5^\\circ$이다.",
        ],
        methods: [
          {
            full: "맞꼭지각의 식 $4x+y=x+4y+15$와 평각의 식 $(4x+y)+(5x-y)=180$을 모두 바르게 세우고 평각의 식에서 $y$가 소거됨을 쓰면 $2$점이다.",
            partial:
              "두 식 중 하나만 바르게 세우거나 두 식을 세웠으나 각의 대응이 일부 틀리면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOD}+\\angle\\mathrm{AOD}=180^\\circ$로 맞꼭지각을 바꿔 쓴 평각의 식도 인정한다.",
            error:
              "$\\angle\\mathrm{AOD}$를 $(5x+y)^\\circ$로 옮겨 쓰는 오류가 흔하다.",
          },
          {
            full: "$9x=180$에서 $x=20$, $3x=3y+15$에서 $y=15$를 구하고 세 각 $95^\\circ$, $95^\\circ$, $85^\\circ$로 검산하면 $2$점이다.",
            partial:
              "$x$ 또는 $y$ 중 하나만 구했거나 계산 실수가 한 번 있으면 $1$점이다.",
            alternative:
              "$x=y+5$를 평각의 식에 대입해 $y$를 먼저 구하는 풀이도 인정한다.",
            error:
              "$3x=3y+15$를 $3$으로 나눌 때 $15$를 그대로 두어 $x=y+15$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\angle\\mathrm{AOD}=85^\\circ<90^\\circ$이므로 $\\overrightarrow{\\mathrm{OD}}$가 $\\angle\\mathrm{AOE}$ 안쪽에 있음을 밝히고 $\\angle\\mathrm{DOE}=90^\\circ-85^\\circ=5^\\circ$를 구하면 $2$점이다.",
            partial:
              "$\\angle\\mathrm{AOE}=90^\\circ$는 썼으나 위치 판단이 부족하면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOE}=90^\\circ$와 $\\angle\\mathrm{BOD}=95^\\circ$를 비교하여 $\\angle\\mathrm{DOE}=95^\\circ-90^\\circ=5^\\circ$로 구하는 풀이도 인정한다.",
            error:
              "앞 경우처럼 큰 각에서 $90^\\circ$를 빼는 방식을 그대로 적용해 $85^\\circ-90^\\circ$로 쓰는 오류가 흔하다.",
          },
        ],
      },
      {
        values: [5, 5, 12, 7],
        answer: ["3"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "두 직선이 점 $\\mathrm{O}$에서 만나고 반직선이 $\\mathrm{A}$, $\\mathrm{C}$, $\\mathrm{B}$, $\\mathrm{D}$ 순서이므로 $\\angle\\mathrm{AOC}=\\angle\\mathrm{BOD}$이다. 직선 $\\overleftrightarrow{\\mathrm{CD}}$ 위의 평각에서 $\\angle\\mathrm{AOC}+\\angle\\mathrm{AOD}=180^\\circ$이다.",
          "맞꼭지각에서 $5x+y=x+5y+12$이다. 양변에서 $x+y$를 빼면 $4x=4y+12$이므로 $x=y+3$이다.",
          "평각에서 $(5x+y)+(7x-y)=180$이다. $y$가 소거되어 $12x=180$이므로 $x=15$이고, $x=y+3$에서 $y=12$이다.",
          "세 각은 $\\angle\\mathrm{AOC}=5\\times15+12=87^\\circ$, $\\angle\\mathrm{BOD}=15+5\\times12+12=87^\\circ$, $\\angle\\mathrm{AOD}=7\\times15-12=93^\\circ$이다. $x$, $y$는 자연수이고 $87^\\circ+93^\\circ=180^\\circ$이므로 조건을 만족한다.",
          "$\\angle\\mathrm{AOE}=90^\\circ$이고 점 $\\mathrm{D}$와 같은 쪽에서 $\\angle\\mathrm{AOD}=93^\\circ$는 $90^\\circ$보다 크다. 그러므로 $\\overrightarrow{\\mathrm{OE}}$는 $\\angle\\mathrm{AOD}$ 안쪽에 있다.",
          "따라서 $\\angle\\mathrm{DOE}=\\angle\\mathrm{AOD}-\\angle\\mathrm{AOE}=93^\\circ-90^\\circ=3^\\circ$이다.",
        ],
        methods: [
          {
            full: "맞꼭지각의 식 $5x+y=x+5y+12$와 평각의 식 $(5x+y)+(7x-y)=180$을 모두 바르게 세우고 평각의 식에서 $y$가 소거됨을 쓰면 $2$점이다.",
            partial:
              "두 식 중 하나만 바르게 세우거나 각의 대응이 일부 틀리면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOD}+\\angle\\mathrm{AOD}=180^\\circ$를 이용한 평각의 식도 인정한다.",
            error:
              "$\\angle\\mathrm{BOD}$의 식에서 $12$를 빠뜨리고 $x+5y$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$12x=180$에서 $x=15$, $4x=4y+12$에서 $y=12$를 구하고 세 각 $87^\\circ$, $87^\\circ$, $93^\\circ$로 검산하면 $2$점이다.",
            partial:
              "$x$ 또는 $y$ 중 하나만 구했거나 계산 실수가 한 번 있으면 $1$점이다.",
            alternative:
              "$x=15$를 맞꼭지각의 식에 바로 대입해 $75+y=15+5y+12$에서 $y=12$를 구하는 풀이도 인정한다.",
            error: "$4x=4y+12$에서 $x=y+12$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\angle\\mathrm{AOD}=93^\\circ>90^\\circ$이므로 $\\overrightarrow{\\mathrm{OE}}$가 $\\angle\\mathrm{AOD}$ 안쪽에 있음을 밝히고 $\\angle\\mathrm{DOE}=93^\\circ-90^\\circ=3^\\circ$를 구하면 $2$점이다.",
            partial:
              "$\\angle\\mathrm{AOE}=90^\\circ$는 썼으나 위치 판단이 부족하면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOE}=90^\\circ$와 $\\angle\\mathrm{BOD}=87^\\circ$를 비교하여 $\\angle\\mathrm{DOE}=90^\\circ-87^\\circ=3^\\circ$로 구하는 풀이도 인정한다.",
            error:
              "큰 수와 작은 수의 순서를 바꿔 $90^\\circ-93^\\circ=-3^\\circ$로 쓰는 오류가 흔하다.",
          },
        ],
      },
      {
        values: [2, 3, 18, 3],
        answer: ["9"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{BOD}$는 두 직선이 만나서 생기는 맞꼭지각이므로 크기가 같다. $\\angle\\mathrm{AOC}$와 $\\angle\\mathrm{AOD}$는 직선 $\\overleftrightarrow{\\mathrm{CD}}$ 위에서 평각을 이루므로 합이 $180^\\circ$이다.",
          "맞꼭지각에서 $2x+y=x+3y+18$이다. 양변에서 $x+y$를 빼면 $x=2y+18$이다.",
          "평각에서 $(2x+y)+(3x-y)=180$이다. $y$가 소거되어 $5x=180$이므로 $x=36$이다. 이를 $x=2y+18$에 넣으면 $2y=18$이므로 $y=9$이다.",
          "세 각은 $\\angle\\mathrm{AOC}=2\\times36+9=81^\\circ$, $\\angle\\mathrm{BOD}=36+3\\times9+18=81^\\circ$, $\\angle\\mathrm{AOD}=3\\times36-9=99^\\circ$이다. $x$, $y$는 자연수이고 $81^\\circ+99^\\circ=180^\\circ$이므로 조건을 만족한다.",
          "$\\angle\\mathrm{AOE}=90^\\circ$이고 점 $\\mathrm{D}$와 같은 쪽에서 $\\angle\\mathrm{AOD}=99^\\circ$는 $90^\\circ$보다 크다. 따라서 $\\overrightarrow{\\mathrm{OE}}$는 $\\angle\\mathrm{AOD}$ 안쪽에 있다.",
          "그러므로 $\\angle\\mathrm{DOE}=\\angle\\mathrm{AOD}-\\angle\\mathrm{AOE}=99^\\circ-90^\\circ=9^\\circ$이다.",
        ],
        methods: [
          {
            full: "맞꼭지각의 식 $2x+y=x+3y+18$과 평각의 식 $(2x+y)+(3x-y)=180$을 모두 바르게 세우고 평각의 식에서 $y$가 소거됨을 쓰면 $2$점이다.",
            partial:
              "두 식 중 하나만 바르게 세우거나 각의 대응이 일부 틀리면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOD}+\\angle\\mathrm{AOD}=180^\\circ$를 이용한 평각의 식도 인정한다.",
            error:
              "$\\angle\\mathrm{BOD}$의 $3y$를 $y$로 옮겨 써서 $x+y+18$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$5x=180$에서 $x=36$, $x=2y+18$에서 $y=9$를 구하고 세 각 $81^\\circ$, $81^\\circ$, $99^\\circ$로 검산하면 $2$점이다.",
            partial:
              "$x$ 또는 $y$ 중 하나만 구했거나 계산 실수가 한 번 있으면 $1$점이다.",
            alternative:
              "$x=36$을 맞꼭지각의 식에 바로 대입해 $72+y=36+3y+18$에서 $y=9$를 구하는 풀이도 인정한다.",
            error:
              "$x=2y+18$에 $x=36$을 넣고 $y$의 계수 $2$로 나누는 것을 빠뜨려 $y=18$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\angle\\mathrm{AOD}=99^\\circ>90^\\circ$이므로 $\\overrightarrow{\\mathrm{OE}}$가 $\\angle\\mathrm{AOD}$ 안쪽에 있음을 밝히고 $\\angle\\mathrm{DOE}=99^\\circ-90^\\circ=9^\\circ$를 구하면 $2$점이다.",
            partial:
              "$\\angle\\mathrm{AOE}=90^\\circ$는 썼으나 위치 판단이 부족하면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{BOE}=90^\\circ$와 $\\angle\\mathrm{BOD}=81^\\circ$를 비교하여 $\\angle\\mathrm{DOE}=90^\\circ-81^\\circ=9^\\circ$로 구하는 풀이도 인정한다.",
            error:
              "$\\angle\\mathrm{DOE}$를 $\\angle\\mathrm{AOC}=81^\\circ$와 $90^\\circ$의 합이나 $180^\\circ-99^\\circ$로 구하는 오류가 흔하다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j10502-formula-c522684d358c",
    grade: "중1",
    section: "각",
    difficulty: "심화상",
    title: "평각 위 네 반직선에서 각의 종류와 배수 조건을 결합해 배치 수 세기",
    insight:
      "세 각의 종류 조건을 하나의 허용 영역으로 묶고, 경계값인 직각이 제외되는 이유를 판단해야 한다. 배수 조건으로 문자를 바꾼 뒤 차의 크기별로 경우를 나누어 완전하게 세어야 한다.",
    prerequisites: ["m1-02-01-c4", "m1-02-02-c1", "m1-02-02-c5"],
    template:
      "점 $\\mathrm{O}$를 지나는 직선 위의 두 점 $\\mathrm{A}$, $\\mathrm{B}$에 대하여 $\\angle\\mathrm{AOB}$는 평각이다. 직선 $\\mathrm{AB}$의 한쪽에 반직선 $\\overrightarrow{\\mathrm{OC}}$, $\\overrightarrow{\\mathrm{OD}}$가 있고 $\\overrightarrow{\\mathrm{OA}},\\overrightarrow{\\mathrm{OC}},\\overrightarrow{\\mathrm{OD}},\\overrightarrow{\\mathrm{OB}}$의 순서로 놓여 있다. $\\angle\\mathrm{AOC}=x^\\circ$, $\\angle\\mathrm{DOB}=y^\\circ$이고 $x$, $y$는 모두 $[[q]]$의 배수인 자연수이다. $\\angle\\mathrm{AOD}$와 $\\angle\\mathrm{COB}$는 모두 둔각이고 $\\angle\\mathrm{COD}$는 예각이며, $x$와 $y$의 차(큰 수에서 작은 수를 뺀 값)는 $[[p]]$ 이하이다. 가능한 순서쌍 $(x,y)$의 개수를 구하시오.",
    parameters: ["p", "q"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "89"] },
      { name: "y", low: ["int", "1"], high: ["int", "89"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "x"], ["var", "q"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "y"], ["var", "q"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "y"],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["arithmetic", "+", ["var", "x"], ["var", "y"]],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["call", "abs", [["arithmetic", "-", ["var", "x"], ["var", "y"]]]],
          ["var", "p"],
        ],
      ],
    ],
    score: ["int", "1"],
    reduction: "count",
    editions: [
      {
        values: [12, 5],
        answer: ["38"],
        branch: "조건을 만족하는 경우 38가지",
        steps: [
          "$\\angle\\mathrm{AOB}$가 평각이므로 $\\angle\\mathrm{AOD}=(180-y)^\\circ$, $\\angle\\mathrm{COB}=(180-x)^\\circ$이고, $\\angle\\mathrm{COD}=\\angle\\mathrm{AOB}-\\angle\\mathrm{AOC}-\\angle\\mathrm{DOB}$에서 $\\angle\\mathrm{COD}=(180-x-y)^\\circ$이다.",
          "$\\angle\\mathrm{AOD}$가 둔각이면 $180-y>90$이므로 $y<90$이다. 같은 방법으로 $\\angle\\mathrm{COB}$가 둔각이면 $x<90$이다. $\\angle\\mathrm{COD}$가 예각이면 $0<180-x-y<90$이므로 $90<x+y<180$이다. $x<90$, $y<90$이면 $x+y<180$은 저절로 성립하므로 남는 조건은 $x<90$, $y<90$, $x+y>90$이다. 합이 $90$이면 직각이므로 제외한다.",
          "$x=5a$, $y=5b$로 나타내면 $5a<90$에서 $a<18$이므로 $a$, $b$는 $1$ 이상 $17$ 이하의 자연수이다. $5(a+b)>90$에서 $a+b>18$이므로 $a+b\\ge 19$이다. 차의 조건 $5|a-b|\\le 12$에서 $|a-b|\\le 2.4$이므로 $|a-b|\\le 2$이다.",
          "차가 $0$이면 $a=b$이고 $2a\\ge 19$에서 $a\\ge 10$이므로 $a=10,11,\\dots,17$의 $8$개이다. 차가 $1$이면 작은 수를 $m$이라 할 때 $2m+1\\ge 19$에서 $m\\ge 9$이고 $m+1\\le 17$에서 $m\\le 16$이므로 $8$개이다. $x$가 큰 경우와 $y$가 큰 경우가 있으므로 $8\\times 2=16$개이다.",
          "차가 $2$이면 $2m+2\\ge 19$에서 $m\\ge 9$이고 $m+2\\le 17$에서 $m\\le 15$이므로 $7$개이고, 순서를 바꾸면 $7\\times 2=14$개이다. 차가 $3$ 이상이면 $5\\times 3=15>12$이므로 제외된다. 따라서 $8+16+14=38$이다. 검산으로 $(50,50)$은 $x+y=100>90$이고 차가 $0$이라 맞고, $(45,45)$는 $x+y=90$이라 직각이 되어 빠진다.",
        ],
        methods: [
          {
            full: "$\\angle\\mathrm{AOD}=(180-y)^\\circ$, $\\angle\\mathrm{COB}=(180-x)^\\circ$, $\\angle\\mathrm{COD}=(180-x-y)^\\circ$를 모두 세우고 $x<90$, $y<90$, $x+y>90$을 얻으며 $x+y=90$이 직각이라 제외됨을 밝히면 $2$점이다.",
            partial:
              "세 각의 식은 옳으나 부등식 일부를 빠뜨리거나, $x+y=90$을 포함시키면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{COD}$를 $\\angle\\mathrm{AOD}-x^\\circ$ 또는 $\\angle\\mathrm{COB}-y^\\circ$로 구해 같은 부등식에 이르면 $2$점이다.",
            error:
              "$\\angle\\mathrm{COD}=(x+y)^\\circ$로 잘못 쓰거나 예각 조건을 $x+y<90$으로 뒤집는다.",
          },
          {
            full: "$x=5a$, $y=5b$로 바꾸어 $1\\le a,b\\le 17$, $a+b\\ge 19$, $|a-b|\\le 2$를 모두 옳게 구하면 $2$점이다.",
            partial:
              "범위, 합의 하한, 차의 상한 중 하나를 잘못 정리하면 $1$점이다.",
            alternative:
              "문자를 바꾸지 않고 $x$, $y$ 자체에서 $5$의 배수 조건을 쓰며 $x+y\\ge 95$, $|x-y|\\le 10$을 얻어도 $2$점이다.",
            error:
              "$a+b>18$을 $a+b\\ge 18$로 쓰거나 $|a-b|\\le 2.4$를 $|a-b|\\le 3$으로 올림한다.",
          },
          {
            full: "차가 $0$, $1$, $2$인 경우를 순서까지 고려해 $8$, $16$, $14$개로 세고 차가 $3$ 이상이 불가능한 이유를 밝히면 $2$점이다.",
            partial:
              "경우를 나누었으나 순서를 바꾼 쌍을 빠뜨리거나 한 경우의 개수가 틀리면 $1$점이다.",
            alternative:
              "$a$의 값을 $9$부터 $17$까지 하나씩 정하고 가능한 $b$의 개수를 합하여 $38$을 얻어도 $2$점이다.",
            error:
              "차가 $1$, $2$인 경우에 순서를 바꾼 쌍을 세지 않아 $8+8+7=23$으로 답한다.",
          },
        ],
      },
      {
        values: [6, 6],
        answer: ["19"],
        branch: "조건을 만족하는 경우 19가지",
        steps: [
          "평각 $\\angle\\mathrm{AOB}$에서 $\\angle\\mathrm{AOD}=(180-y)^\\circ$, $\\angle\\mathrm{COB}=(180-x)^\\circ$이고, $\\angle\\mathrm{COD}=(180-x-y)^\\circ$이다.",
          "앞의 두 각이 둔각이면 $180-y>90$, $180-x>90$이므로 $x<90$, $y<90$이다. $\\angle\\mathrm{COD}$가 예각이면 $0<180-x-y<90$이므로 $90<x+y<180$이다. $x,y<90$에서 $x+y<180$은 저절로 성립하므로 따로 볼 필요가 없고, $x+y=90$은 직각이라 제외된다.",
          "$x=6a$, $y=6b$로 나타내면 $6a<90$에서 $a<15$이므로 $a$, $b$는 $1$ 이상 $14$ 이하의 자연수이다. $6(a+b)>90$에서 $a+b>15$이므로 $a+b\\ge 16$이다. 차의 조건 $6|a-b|\\le 6$에서 $|a-b|\\le 1$이다.",
          "차가 $0$이면 $a=b$이고 $2a\\ge 16$에서 $a\\ge 8$이므로 $a=8,9,\\dots,14$의 $7$개이다. 차가 $1$이면 작은 수 $m$에 대해 $2m+1\\ge 16$에서 $m\\ge 8$이고 $m+1\\le 14$에서 $m\\le 13$이므로 $6$개이다. 순서를 바꾸면 $6\\times 2=12$개이다.",
          "차가 $2$ 이상이면 $6\\times 2=12>6$이므로 불가능하다. 따라서 $7+12=19$이다. 검산으로 $(48,42)$는 $x+y=90$이라 제외되고, $(48,48)$과 $(48,54)$는 합이 각각 $96$, $102$이고 차가 $0$, $6$이라 모두 조건을 만족한다.",
        ],
        methods: [
          {
            full: "세 각을 $x$, $y$로 나타내고 $x<90$, $y<90$, $x+y>90$을 얻으며 $x+y=90$이 직각이라 제외됨을 밝히면 $2$점이다.",
            partial:
              "각의 식은 옳으나 부등식 일부가 빠지거나 합이 $90$인 경우를 포함시키면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{COD}=\\angle\\mathrm{AOD}-x^\\circ$로 구해 같은 조건에 이르면 $2$점이다.",
            error: "예각 조건을 $x+y<90$으로 반대로 세운다.",
          },
          {
            full: "$x=6a$, $y=6b$로 바꾸어 $1\\le a,b\\le 14$, $a+b\\ge 16$, $|a-b|\\le 1$을 모두 옳게 구하면 $2$점이다.",
            partial: "범위, 합의 하한, 차의 상한 중 하나가 틀리면 $1$점이다.",
            alternative:
              "$x$, $y$가 $6$의 배수인 채로 $x+y\\ge 96$, $|x-y|\\le 6$을 구해도 $2$점이다.",
            error: "$a+b>15$에서 $a+b\\ge 15$로 하여 직각인 경우를 넣는다.",
          },
          {
            full: "차가 $0$, $1$인 경우를 $7$, $12$개로 세고 차가 $2$ 이상이 불가능한 이유를 밝히면 $2$점이다.",
            partial:
              "순서를 바꾼 쌍을 빠뜨리거나 한 경우의 개수가 틀리면 $1$점이다.",
            alternative:
              "$a$의 값별로 가능한 $b$의 개수를 합하여 $19$를 얻어도 $2$점이다.",
            error: "차가 $1$인 경우를 $6$개로만 세어 $13$으로 답한다.",
          },
        ],
      },
      {
        values: [9, 4],
        answer: ["53"],
        branch: "조건을 만족하는 경우 53가지",
        steps: [
          "$\\angle\\mathrm{AOB}$가 평각이므로 $\\angle\\mathrm{AOD}=(180-y)^\\circ$, $\\angle\\mathrm{COB}=(180-x)^\\circ$, $\\angle\\mathrm{COD}=(180-x-y)^\\circ$이다.",
          "두 각 $\\angle\\mathrm{AOD}$, $\\angle\\mathrm{COB}$가 둔각이므로 $x<90$, $y<90$이다. $\\angle\\mathrm{COD}$가 예각이면 $0<180-x-y<90$에서 $x+y>90$이다. $x+y<180$은 $x,y<90$에서 저절로 성립하고, $x+y=90$이면 직각이므로 제외된다.",
          "$x=4a$, $y=4b$로 나타내면 $4a<90$에서 $a<22.5$이므로 $a$, $b$는 $1$ 이상 $22$ 이하의 자연수이다. $4(a+b)>90$에서 $a+b>22.5$이므로 $a+b\\ge 23$이다. 차의 조건 $4|a-b|\\le 9$에서 $|a-b|\\le 2.25$이므로 $|a-b|\\le 2$이다.",
          "차가 $0$이면 $2a\\ge 23$에서 $a\\ge 12$이므로 $a=12,\\dots,22$의 $11$개이다. 차가 $1$이면 작은 수 $m$에 대해 $2m+1\\ge 23$에서 $m\\ge 11$이고 $m+1\\le 22$에서 $m\\le 21$이므로 $11$개이며, 순서를 바꾸면 $22$개이다.",
          "차가 $2$이면 $2m+2\\ge 23$에서 $m\\ge 11$이고 $m+2\\le 22$에서 $m\\le 20$이므로 $10$개이며, 순서를 바꾸면 $20$개이다. 차가 $3$ 이상이면 $4\\times 3=12>9$이므로 제외된다. 따라서 $11+22+20=53$이다. 검산으로 $(44,44)$는 $\\angle\\mathrm{COD}=180^\\circ-88^\\circ=92^\\circ$로 둔각이라 제외되고, $(44,48)$은 $x+y=92$이고 차가 $4$라 조건에 맞는다.",
        ],
        methods: [
          {
            full: "세 각을 $x$, $y$로 나타내고 $x<90$, $y<90$, $x+y>90$을 모두 옳게 세우면 $2$점이다.",
            partial:
              "세 각의 식은 옳으나 부등식 하나를 빠뜨리거나 방향이 틀리면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{COD}=\\angle\\mathrm{COB}-y^\\circ$로 구해 같은 부등식에 이르면 $2$점이다.",
            error: "$x<90$을 $x\\le 90$으로 써서 $a=23$까지 포함시킨다.",
          },
          {
            full: "$x=4a$, $y=4b$로 바꾸어 $1\\le a,b\\le 22$, $a+b\\ge 23$, $|a-b|\\le 2$를 모두 옳게 구하면 $2$점이다.",
            partial: "범위, 합의 하한, 차의 상한 중 하나가 틀리면 $1$점이다.",
            alternative:
              "$x$, $y$가 $4$의 배수인 채로 $x+y\\ge 92$, $|x-y|\\le 8$을 구해도 $2$점이다.",
            error: "$a+b>22.5$를 $a+b\\ge 22$로 내림하여 구한다.",
          },
          {
            full: "차가 $0$, $1$, $2$인 경우를 $11$, $22$, $20$개로 세고 차가 $3$ 이상이 불가능한 이유를 밝히면 $2$점이다.",
            partial:
              "순서를 바꾼 쌍을 빠뜨리거나 한 경우의 개수가 틀리면 $1$점이다.",
            alternative:
              "$a$의 값별로 가능한 $b$의 개수를 합하여 $53$을 얻어도 $2$점이다.",
            error:
              "차가 $2$인 경우의 $m$의 범위를 $11$ 이상 $21$ 이하로 잡아 $22$개로 센다.",
          },
        ],
      },
      {
        values: [18, 9],
        answer: ["18"],
        branch: "조건을 만족하는 경우 18가지",
        steps: [
          "평각을 이용하면 $\\angle\\mathrm{AOD}=(180-y)^\\circ$, $\\angle\\mathrm{COB}=(180-x)^\\circ$, $\\angle\\mathrm{COD}=(180-x-y)^\\circ$이다.",
          "둔각 조건에서 $x<90$, $y<90$을 얻고, 예각 조건에서 $0<180-x-y<90$이므로 $x+y>90$을 얻는다. $x,y<90$이면 $x+y<180$이 저절로 성립한다. 합이 정확히 $90$이면 직각이므로 예각이 아니다.",
          "$x=9a$, $y=9b$로 나타내면 $9a<90$에서 $a<10$이므로 $a$, $b$는 $1$ 이상 $9$ 이하의 자연수이다. $9(a+b)>90$에서 $a+b>10$이므로 $a+b\\ge 11$이다. 차의 조건 $9|a-b|\\le 18$에서 $|a-b|\\le 2$이다.",
          "차가 $0$이면 $2a\\ge 11$에서 $a\\ge 6$이므로 $a=6,7,8,9$의 $4$개이다. 차가 $1$이면 작은 수 $m$에 대해 $2m+1\\ge 11$에서 $m\\ge 5$이고 $m+1\\le 9$에서 $m\\le 8$이므로 $4$개이며, 순서를 바꾸면 $8$개이다.",
          "차가 $2$이면 $2m+2\\ge 11$에서 $m\\ge 5$이고 $m+2\\le 9$에서 $m\\le 7$이므로 $3$개이며, 순서를 바꾸면 $6$개이다. 차가 $3$ 이상이면 $9\\times 3=27>18$이므로 제외된다. 따라서 $4+8+6=18$이다. 검산으로 $(45,45)$는 $x+y=90$이라 제외되고, $(54,54)$는 $x+y=108$이고 차가 $0$이라 조건을 만족한다.",
        ],
        methods: [
          {
            full: "세 각을 $x$, $y$로 나타내고 $x<90$, $y<90$, $x+y>90$을 얻으며 $x+y=90$이 직각이라 제외됨을 밝히면 $2$점이다.",
            partial:
              "각의 식은 옳으나 부등식 일부가 빠지거나 합이 $90$인 경우를 포함시키면 $1$점이다.",
            alternative:
              "$\\angle\\mathrm{COD}=\\angle\\mathrm{AOD}-x^\\circ$로 구해 같은 조건에 이르면 $2$점이다.",
            error:
              "$\\angle\\mathrm{COD}=(180-x)^\\circ-(180-y)^\\circ$처럼 보각끼리 빼서 $\\angle\\mathrm{COD}$를 잘못 구한다.",
          },
          {
            full: "$x=9a$, $y=9b$로 바꾸어 $1\\le a,b\\le 9$, $a+b\\ge 11$, $|a-b|\\le 2$를 모두 옳게 구하면 $2$점이다.",
            partial: "범위, 합의 하한, 차의 상한 중 하나가 틀리면 $1$점이다.",
            alternative:
              "$x$, $y$가 $9$의 배수인 채로 $x+y\\ge 99$, $|x-y|\\le 18$을 구해도 $2$점이다.",
            error: "$a<10$을 $a\\le 10$으로 써서 $x=90$인 경우를 포함시킨다.",
          },
          {
            full: "차가 $0$, $1$, $2$인 경우를 $4$, $8$, $6$개로 세고 차가 $3$ 이상이 불가능한 이유를 밝히면 $2$점이다.",
            partial:
              "순서를 바꾼 쌍을 빠뜨리거나 한 경우의 개수가 틀리면 $1$점이다.",
            alternative:
              "$a$의 값별로 가능한 $b$의 개수를 합하여 $18$을 얻어도 $2$점이다.",
            error:
              "차가 $1$, $2$인 경우에 순서를 바꾼 쌍을 세지 않아 $4+4+3=11$로 답한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j10505-formula-0dd50dee74ac",
    grade: "중1",
    section: "평행선",
    difficulty: "심화중",
    title: "두 평행선 사이의 꺾인 선과 위치 경우 나누기",
    insight:
      "보조선으로 엇각을 옮기는 판단, 같은 쪽과 반대쪽의 두 경우에서 서로 다른 각 관계 도출, 직각삼각형의 예각 조건으로 후보 배제, 절댓값 방정식 풀이를 결합한다",
    prerequisites: ["m1-05-02-c3", "m1-03-06-c4", "m1-02-02-c1", "m1-02-02-c5"],
    template:
      "평행한 두 직선 $l$, $m$ 사이에 점 $\\mathrm{P}$가 있고, 점 $\\mathrm{A}$는 $l$ 위에, 점 $\\mathrm{B}$는 $m$ 위에 있다. 점 $\\mathrm{P}$를 지나고 $l$에 수직인 직선을 $g$라 하고, $g$가 $l$, $m$과 만나는 점을 각각 $\\mathrm{C}$, $\\mathrm{D}$라 한다. 두 점 $\\mathrm{A}$, $\\mathrm{B}$는 $g$ 위에 있지 않고 세 점 $\\mathrm{A}$, $\\mathrm{P}$, $\\mathrm{B}$는 한 직선 위에 있지 않다. 두 점 $\\mathrm{A}$, $\\mathrm{B}$가 $g$의 같은 쪽에 있는지 반대쪽에 있는지는 알려져 있지 않다. 자연수 $x$에 대하여 $\\angle \\mathrm{PAC}=([[p]]x)^\\circ$, $\\angle \\mathrm{PBD}=(x+[[q]])^\\circ$, $\\angle \\mathrm{APB}=[[r]]^\\circ$이다. 이때 가능한 $x$의 값을 모두 구하고, 각 값에 대하여 두 점의 위치가 어느 경우인지 근거와 함께 설명하시오.",
    parameters: ["p", "q", "r"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "89"] }],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "*", ["var", "p"], ["var", "x"]],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "+", ["var", "x"], ["var", "q"]],
          ["int", "90"],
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
                [
                  "arithmetic",
                  "*",
                  ["arithmetic", "+", ["var", "p"], ["int", "1"]],
                  ["var", "x"],
                ],
                ["var", "q"],
              ],
              ["var", "r"],
            ],
          ],
          [
            "compare",
            ["=="],
            [
              [
                "call",
                "abs",
                [
                  [
                    "arithmetic",
                    "-",
                    [
                      "arithmetic",
                      "*",
                      ["arithmetic", "-", ["var", "p"], ["int", "1"]],
                      ["var", "x"],
                    ],
                    ["var", "q"],
                  ],
                ],
              ],
              ["arithmetic", "-", ["int", "180"], ["var", "r"]],
            ],
          ],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [2, 40, 151],
        answer: ["11", "37"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{P}$를 지나 $l$과 평행한 직선 $n$을 긋는다. $l\\parallel m$이므로 $n$도 $m$과 평행하다. $g$는 $n$과 점 $\\mathrm{P}$에서 만나 $n$을 두 반직선으로 나눈다. 엇각의 성질에 의해 $\\overline{\\mathrm{PA}}$가 $n$의 반직선과 이루는 각은 $\\angle \\mathrm{PAC}$와, $\\overline{\\mathrm{PB}}$가 $n$의 반직선과 이루는 각은 $\\angle \\mathrm{PBD}$와 각각 크기가 같다. 이 크기를 $\\alpha^\\circ=(2x)^\\circ$, $\\beta^\\circ=(x+40)^\\circ$로 둔다.",
          "두 점이 $g$의 같은 쪽에 있으면 $\\overline{\\mathrm{PA}}$는 $n$의 위쪽으로, $\\overline{\\mathrm{PB}}$는 아래쪽으로 같은 방향의 반직선에 대해 기울어 있다. 따라서 $\\angle \\mathrm{APB}=\\alpha+\\beta$이다. 반대쪽에 있으면 두 변은 $n$의 서로 반대 방향 반직선을 기준으로 놓이고, 한 방향으로 잰 각은 $180^\\circ+\\beta-\\alpha$, 다른 방향으로 잰 각은 $180^\\circ+\\alpha-\\beta$이다. 이 중 $180^\\circ$ 이하인 각이 $\\angle \\mathrm{APB}$이므로 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$이다.",
          "$g\\perp l$이므로 $\\triangle \\mathrm{APC}$와 $\\triangle \\mathrm{BPD}$는 직각삼각형이고 $\\angle \\mathrm{PAC}$, $\\angle \\mathrm{PBD}$는 예각이다. $0<2x<90$에서 $x\\le 44$이고 $0<x+40<90$에서 $x\\le 49$이므로 가능한 범위는 $1\\le x\\le 44$이다.",
          "같은 쪽이면 $2x+(x+40)=151$에서 $3x=111$이므로 $x=37$이다. $37\\le 44$이므로 가능하다. 반대쪽이면 $180-|2x-(x+40)|=151$에서 $|x-40|=29$이므로 $x-40=29$ 또는 $x-40=-29$이다. 따라서 $x=69$ 또는 $x=11$이다. $69>44$이므로 $\\angle \\mathrm{PAC}=138^\\circ$가 되어 예각이 아니므로 버리고 $x=11$만 남는다.",
          "검산한다. $x=37$이면 두 각은 $74^\\circ$, $77^\\circ$이고 합 $74+77=151$이므로 맞다. $x=11$이면 두 각은 $22^\\circ$, $51^\\circ$이고 $180-(51-22)=151$이므로 맞다. 두 점의 위치는 같은 쪽과 반대쪽뿐이고 두 경우를 모두 살폈으므로 답은 $x=37$ (같은 쪽), $x=11$ (반대쪽)이다.",
        ],
        methods: [
          {
            full: "점 $\\mathrm{P}$를 지나는 평행한 보조선 $n$과 엇각으로 두 각을 $\\mathrm{P}$로 옮기고, 같은 쪽의 $\\angle \\mathrm{APB}=\\alpha+\\beta$와 반대쪽의 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$를 모두 근거와 함께 세우면 $2$점이다.",
            partial:
              "두 경우 중 한 경우의 관계식만 바르게 세우거나, 두 식을 썼으나 엇각 근거가 빠지면 $1$점이다.",
            alternative:
              "$\\mathrm{P}$를 지나 $m$ 쪽에 평행선을 긋거나 동측내각의 합이 $180^\\circ$임을 이용해 같은 관계식을 얻어도 $2$점이다.",
            error:
              "반대쪽 경우에도 $\\angle \\mathrm{APB}=\\alpha+\\beta$를 그대로 쓰거나 절댓값 없이 $180^\\circ-(\\alpha-\\beta)$만 쓰는 오류가 있다.",
          },
          {
            full: "직각삼각형의 예각 조건으로 $1\\le x\\le 44$를 구하고, $3x+40=151$과 $|x-40|=29$를 풀어 후보 $x=37$, $x=69$, $x=11$을 얻으면 $2$점이다.",
            partial:
              "범위 또는 두 방정식의 풀이 중 한 가지만 바르게 하면 $1$점이다.",
            alternative:
              "절댓값을 쓰지 않고 $\\alpha\\ge\\beta$인 경우와 $\\alpha<\\beta$인 경우로 나누어 $x-40=29$, $40-x=29$를 푸는 풀이도 $2$점이다.",
            error:
              "$|x-40|=29$에서 $x=69$만 구하고 $x=11$을 빠뜨리거나, 범위를 $x+40<90$의 $x\\le 49$로 잘못 적용한다.",
          },
          {
            full: "$x=69$를 $\\angle \\mathrm{PAC}=138^\\circ$가 예각이 아니라는 이유로 배제하고, 두 경우 외 위치가 없음과 $74+77=151$, $180-(51-22)=151$의 대입 검산을 모두 쓰면 $2$점이다.",
            partial: "배제 이유 또는 대입 검산 중 하나가 빠지면 $1$점이다.",
            alternative:
              "$x=69$에서 $\\angle \\mathrm{PAC}$가 직각삼각형의 내각이 될 수 없다고 삼각형 내각의 합으로 배제해도 $2$점이다.",
            error:
              "$x=69$를 범위 확인 없이 답에 포함하거나, 각 값의 위치를 같은 쪽과 반대쪽으로 구분하지 않는다.",
          },
        ],
      },
      {
        values: [3, 20, 170],
        answer: ["5", "15"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{P}$를 지나 $l$과 평행한 직선 $n$을 긋는다. $l\\parallel m$이므로 $n$도 $m$과 평행하다. 엇각의 성질로 $\\overline{\\mathrm{PA}}$와 $n$의 반직선이 이루는 각은 $\\angle \\mathrm{PAC}$와, $\\overline{\\mathrm{PB}}$와 $n$의 반직선이 이루는 각은 $\\angle \\mathrm{PBD}$와 같다. 이 크기를 $\\alpha^\\circ=(3x)^\\circ$, $\\beta^\\circ=(x+20)^\\circ$로 둔다.",
          "두 점이 $g$의 같은 쪽에 있으면 $\\angle \\mathrm{APB}=\\alpha+\\beta$이다. 반대쪽에 있으면 한 방향으로 잰 각이 $180^\\circ+\\beta-\\alpha$, 다른 방향으로 잰 각이 $180^\\circ+\\alpha-\\beta$이고 둘 중 $180^\\circ$ 이하인 각이 $\\angle \\mathrm{APB}$이므로 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$이다.",
          "$\\triangle \\mathrm{APC}$, $\\triangle \\mathrm{BPD}$는 직각삼각형이므로 두 각은 예각이다. $0<3x<90$에서 $x\\le 29$이고 $0<x+20<90$에서 $x\\le 69$이다. 두 조건을 함께 만족하는 범위는 $1\\le x\\le 29$이다.",
          "같은 쪽이면 $3x+(x+20)=170$에서 $4x=150$이므로 $x=37.5$이다. 자연수가 아니므로 이 경우는 불가능하다. 반대쪽이면 $180-|3x-(x+20)|=170$에서 $|2x-20|=10$이므로 $2x-20=10$ 또는 $2x-20=-10$이다. 따라서 $x=15$ 또는 $x=5$이고 둘 다 $29$ 이하이므로 범위에 들어온다.",
          "검산한다. $x=15$이면 두 각은 $45^\\circ$, $35^\\circ$이고 $180-(45-35)=170$이므로 맞다. $x=5$이면 두 각은 $15^\\circ$, $25^\\circ$이고 $180-(25-15)=170$이므로 맞다. 두 경우 모두 $\\alpha\\ne\\beta$이므로 세 점 $\\mathrm{A}$, $\\mathrm{P}$, $\\mathrm{B}$는 한 직선 위에 있지 않다. 답은 $x=5$, $x=15$이고 모두 반대쪽이다.",
        ],
        methods: [
          {
            full: "평행한 보조선과 엇각으로 같은 쪽의 $\\angle \\mathrm{APB}=\\alpha+\\beta$와 반대쪽의 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$를 근거와 함께 세우면 $2$점이다.",
            partial:
              "한 경우의 식만 바르게 세우거나 두 식만 쓰고 엇각 근거가 없으면 $1$점이다.",
            alternative:
              "$\\mathrm{P}$에서 $m$ 쪽 방향으로 보조선을 이용하거나 동측내각을 이용해 같은 관계를 얻어도 $2$점이다.",
            error:
              "반대쪽 경우의 각을 $\\alpha-\\beta$ 자체로 두거나 $180^\\circ$에서 합 $\\alpha+\\beta$를 빼는 오류가 있다.",
          },
          {
            full: "범위 $1\\le x\\le 29$를 두 부등식에서 구하고, $4x+20=170$과 $|2x-20|=10$을 풀어 $x=37.5$, $x=15$, $x=5$를 얻으면 $2$점이다.",
            partial: "범위 또는 방정식 풀이 중 하나만 바르면 $1$점이다.",
            alternative:
              "$2x-20\\ge 0$인 경우와 $2x-20<0$인 경우로 나누어 풀어도 $2$점이다.",
            error:
              "$x+20<90$에서 $x\\le 29$라고 잘못 쓰거나 $|2x-20|=10$의 두 근 중 하나만 구한다.",
          },
          {
            full: "$x=37.5$를 자연수가 아니라는 이유로 배제하고, $x=15$, $x=5$를 범위와 대입으로 검산하며 두 값 모두 반대쪽임을 밝히면 $2$점이다.",
            partial: "배제 이유 또는 대입 검산 중 하나가 빠지면 $1$점이다.",
            alternative:
              "$\\alpha\\ne\\beta$로 세 점이 한 직선 위에 있지 않음을 확인하는 설명으로 완전성을 보여도 $2$점이다.",
            error:
              "$x=37.5$를 반올림해 답에 넣거나 두 값을 같은 쪽으로 잘못 분류한다.",
          },
        ],
      },
      {
        values: [4, 5, 173],
        answer: ["4"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{P}$를 지나 $l$과 평행한 직선 $n$을 긋는다. $n$은 $m$과도 평행하다. 엇각의 성질로 $\\overline{\\mathrm{PA}}$와 $n$의 반직선이 이루는 각은 $\\angle \\mathrm{PAC}$와, $\\overline{\\mathrm{PB}}$와 $n$의 반직선이 이루는 각은 $\\angle \\mathrm{PBD}$와 같다. 이 크기를 $\\alpha^\\circ=(4x)^\\circ$, $\\beta^\\circ=(x+5)^\\circ$로 둔다.",
          "같은 쪽이면 $\\angle \\mathrm{APB}=\\alpha+\\beta$이고, 반대쪽이면 한 방향으로 잰 각 $180^\\circ+\\beta-\\alpha$와 다른 방향으로 잰 각 $180^\\circ+\\alpha-\\beta$ 중 $180^\\circ$ 이하인 것이 $\\angle \\mathrm{APB}$이므로 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$이다.",
          "수선의 발 $\\mathrm{C}$, $\\mathrm{D}$ 때문에 두 각은 직각삼각형의 예각이다. $0<4x<90$에서 $x\\le 22$이고 $0<x+5<90$에서 $x\\le 84$이다. 따라서 가능한 범위는 $1\\le x\\le 22$이다.",
          "같은 쪽이면 $4x+(x+5)=173$에서 $5x=168$이므로 $x=33.6$이다. 자연수가 아니므로 불가능하다. 반대쪽이면 $180-|4x-(x+5)|=173$에서 $|3x-5|=7$이다. $3x-5=7$이면 $x=4$이고, $3x-5=-7$이면 $3x=-2$이므로 $x=-\\frac{2}{3}$로 자연수가 아니다. 따라서 $x=4$이고 $22$ 이하이다.",
          "검산한다. $x=4$이면 두 각은 $16^\\circ$, $9^\\circ$이고 $180-(16-9)=173$이므로 맞다. $\\alpha\\ne\\beta$이므로 세 점은 한 직선 위에 있지 않다. 같은 쪽은 자연수 해가 없고 반대쪽에서 $x=4$ 하나만 남으므로 답은 $x=4$ (반대쪽)이다.",
        ],
        methods: [
          {
            full: "평행한 보조선과 엇각으로 같은 쪽의 $\\angle \\mathrm{APB}=\\alpha+\\beta$와 반대쪽의 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$를 근거와 함께 세우면 $2$점이다.",
            partial: "한 경우의 식만 바르게 세우면 $1$점이다.",
            alternative:
              "동측내각의 합이 $180^\\circ$임을 이용한 각 계산으로 같은 관계식에 도달해도 $2$점이다.",
            error:
              "반대쪽 경우의 식에서 절댓값을 빠뜨려 $\\alpha<\\beta$인 경우를 놓친다.",
          },
          {
            full: "범위 $1\\le x\\le 22$를 구하고, $5x+5=173$과 $|3x-5|=7$을 풀어 $x=33.6$, $x=4$, $x=-\\frac{2}{3}$를 얻으면 $2$점이다.",
            partial: "범위 또는 두 방정식의 풀이 중 하나만 바르면 $1$점이다.",
            alternative:
              "$3x-5\\ge 0$과 $3x-5<0$으로 나누어 두 일차방정식을 푸는 풀이도 $2$점이다.",
            error:
              "$5x+5=173$을 $5x=168$로 바꾼 뒤 $x=33$으로 내림하거나 $|3x-5|=7$의 음수 해를 자연수로 취급한다.",
          },
          {
            full: "$x=33.6$과 $x=-\\frac{2}{3}$를 자연수가 아니라는 이유로 배제하고 $x=4$를 대입해 $180-(16-9)=173$으로 검산하며 위치가 반대쪽임을 밝히면 $2$점이다.",
            partial: "배제 이유 또는 검산 중 하나가 빠지면 $1$점이다.",
            alternative:
              "$x=4$에서 $\\alpha\\ne\\beta$로 세 점이 일직선이 아님을 확인하는 완전성 논증도 인정한다.",
            error:
              "같은 쪽 경우의 결과를 확인하지 않고 반대쪽만 답하거나 위치를 쓰지 않는다.",
          },
        ],
      },
      {
        values: [2, 10, 100],
        answer: ["30"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{P}$를 지나 $l$과 평행한 직선 $n$을 긋는다. $n$은 $m$과도 평행하다. 엇각의 성질로 $\\overline{\\mathrm{PA}}$와 $n$의 반직선이 이루는 각은 $\\angle \\mathrm{PAC}$와, $\\overline{\\mathrm{PB}}$와 $n$의 반직선이 이루는 각은 $\\angle \\mathrm{PBD}$와 같다. 이 크기를 $\\alpha^\\circ=(2x)^\\circ$, $\\beta^\\circ=(x+10)^\\circ$로 둔다.",
          "같은 쪽이면 $\\angle \\mathrm{APB}=\\alpha+\\beta$이다. 반대쪽이면 한 방향으로 잰 각 $180^\\circ+\\beta-\\alpha$와 다른 방향으로 잰 각 $180^\\circ+\\alpha-\\beta$ 중 $180^\\circ$ 이하인 각이 $\\angle \\mathrm{APB}$이므로 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$이다.",
          "$\\triangle \\mathrm{APC}$, $\\triangle \\mathrm{BPD}$는 직각삼각형이므로 두 각은 예각이다. $0<2x<90$에서 $x\\le 44$이고 $0<x+10<90$에서 $x\\le 79$이다. 따라서 가능한 범위는 $1\\le x\\le 44$이다.",
          "같은 쪽이면 $2x+(x+10)=100$에서 $3x=90$이므로 $x=30$이다. $30\\le 44$이므로 가능하다. 반대쪽이면 $180-|2x-(x+10)|=100$에서 $|x-10|=80$이므로 $x-10=80$ 또는 $x-10=-80$이다. 따라서 $x=90$ 또는 $x=-70$이다. $x=-70$은 자연수가 아니고, $x=90$은 $\\angle \\mathrm{PAC}=180^\\circ$가 되어 예각이 아니다. 따라서 반대쪽 경우는 불가능하다.",
          "검산한다. $x=30$이면 두 각은 $60^\\circ$, $40^\\circ$이고 합 $60+40=100$이므로 맞다. 두 각이 다르므로 세 점은 한 직선 위에 있지 않다. 두 경우를 모두 살폈고 같은 쪽에서만 해가 나오므로 답은 $x=30$ (같은 쪽)이다.",
        ],
        methods: [
          {
            full: "평행한 보조선과 엇각으로 같은 쪽의 $\\angle \\mathrm{APB}=\\alpha+\\beta$와 반대쪽의 $\\angle \\mathrm{APB}=180^\\circ-|\\alpha-\\beta|$를 근거와 함께 세우면 $2$점이다.",
            partial: "한 경우의 식만 바르게 세우면 $1$점이다.",
            alternative:
              "동측내각을 이용하거나 $\\mathrm{P}$에서 $m$ 방향 평행선을 이용해 같은 관계를 얻어도 $2$점이다.",
            error:
              "반대쪽 경우에도 $\\alpha+\\beta$를 그대로 쓰거나 $180^\\circ-\\alpha-\\beta$로 쓰는 오류가 있다.",
          },
          {
            full: "범위 $1\\le x\\le 44$를 구하고, $3x+10=100$과 $|x-10|=80$을 풀어 $x=30$, $x=90$, $x=-70$을 얻으면 $2$점이다.",
            partial: "범위 또는 두 방정식의 풀이 중 하나만 바르면 $1$점이다.",
            alternative:
              "절댓값을 두 경우로 나누어 $x-10=80$, $10-x=80$으로 푸는 풀이도 $2$점이다.",
            error:
              "$|x-10|=80$에서 $x=90$만 구하고 $x=-70$을 놓치거나 $3x=90$을 $x=3$으로 계산한다.",
          },
          {
            full: "$x=90$을 $\\angle \\mathrm{PAC}=180^\\circ$로 예각이 아니라는 이유로, $x=-70$을 자연수가 아니라는 이유로 배제하고 $60+40=100$으로 검산하며 같은 쪽임을 밝히면 $2$점이다.",
            partial: "배제 이유 또는 검산 중 하나가 빠지면 $1$점이다.",
            alternative:
              "$x=90$이 범위 $x\\le 44$를 벗어난다는 부등식 비교로 배제해도 $2$점이다.",
            error:
              "$x=90$을 범위 확인 없이 반대쪽 답으로 추가하거나 $x=30$의 위치를 쓰지 않는다.",
          },
        ],
      },
    ],
  },
];

export const m105part1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
