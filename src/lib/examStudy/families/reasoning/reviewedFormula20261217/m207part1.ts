import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-j20703-formula-0d27f1525f4f",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화중",
    title: "네 평행선에서 정수 길이 조건을 만족하는 중간 선분",
    insight:
      "네 평행선의 세 구간 비 해석, 정수 길이가 되기 위한 배수 조건, 총길이 제한의 세 판단을 결합한다. 가능한 값을 빠짐없이 구해야 하므로 경우의 완전성이 필요하다.",
    prerequisites: ["m1-01-04-c2", "m1-01-03-c2", "m1-04-04-c1"],
    template:
      "서로 평행한 네 직선이 위에서부터 차례로 놓여 있다. 한 직선과 만나는 점을 위에서부터 $\\mathrm{A},\\mathrm{B},\\mathrm{C},\\mathrm{D}$라 하고 다른 직선과 만나는 점을 위에서부터 $\\mathrm{E},\\mathrm{F},\\mathrm{G},\\mathrm{H}$라 하자. $\\overline{\\mathrm{AB}}=[[p]]$, $\\overline{\\mathrm{CD}}=[[q]]$, $\\overline{\\mathrm{EF}}=[[r]]$이고 $\\overline{\\mathrm{BC}}$의 길이는 자연수이다. $\\overline{\\mathrm{FG}}$, $\\overline{\\mathrm{GH}}$의 길이도 자연수이고 $\\overline{\\mathrm{EH}}\\le[[s]]$일 때, 가능한 $\\overline{\\mathrm{BC}}$의 길이를 모두 구하고 그 이유를 설명하시오.",
    parameters: ["p", "q", "r", "s"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "*", ["var", "s"], ["var", "p"]],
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
            ["arithmetic", "*", ["var", "r"], ["var", "q"]],
            ["var", "p"],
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
            ["arithmetic", "*", ["var", "r"], ["var", "x"]],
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
            ["var", "r"],
            [
              "arithmetic",
              "+",
              ["arithmetic", "+", ["var", "p"], ["var", "x"]],
              ["var", "q"],
            ],
          ],
          ["arithmetic", "*", ["var", "s"], ["var", "p"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [6, 9, 4, 20],
        answer: ["3", "6", "9", "12", "15"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "평행한 네 직선이 두 직선을 자르므로 대응하는 구간의 길이의 비는 모두 같다. $\\overline{\\mathrm{BC}}=x$라 하면 $x$는 자연수이고 $6:x:9=4:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$가 성립한다.",
          "양 끝 구간에서 $6:9=4:\\overline{\\mathrm{GH}}$이므로 $6\\times\\overline{\\mathrm{GH}}=36$이고 $\\overline{\\mathrm{GH}}=6$이다. 이 값은 자연수이므로 $\\overline{\\mathrm{GH}}$에서는 $x$에 대한 제한이 생기지 않는다.",
          "가운데 구간에서 $6:x=4:\\overline{\\mathrm{FG}}$이므로 $6\\times\\overline{\\mathrm{FG}}=4x$이고 $\\overline{\\mathrm{FG}}=\\dfrac{2x}{3}$이다.",
          "$\\dfrac{2x}{3}$가 자연수이려면 $3$이 $2x$를 나누어야 한다. $\\gcd(2,3)=1$이므로 $3$이 $x$를 나누고, $x=3k$($k$는 자연수)로 쓸 수 있다. 이때 $\\overline{\\mathrm{FG}}=2k$이므로 반대로 $x=3k$이면 항상 자연수가 된다.",
          "$\\overline{\\mathrm{EH}}=4+2k+6\\le20$에서 $2k\\le10$이므로 $k\\le5$이다. 따라서 $k=1,2,3,4,5$이고 $x=3,6,9,12,15$이다.",
          "검산하면 $x=15$일 때 $\\overline{\\mathrm{FG}}=10$, $\\overline{\\mathrm{EH}}=4+10+6=20$으로 조건을 만족한다. 다음 배수 $x=18$은 $\\overline{\\mathrm{FG}}=12$, $\\overline{\\mathrm{EH}}=22$로 범위를 넘는다. 따라서 가능한 길이는 $3,6,9,12,15$이다.",
        ],
        methods: [
          {
            full: "$6:x:9=4:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$를 대응 순서에 맞게 세워 $\\overline{\\mathrm{GH}}=6$, $\\overline{\\mathrm{FG}}=\\dfrac{2x}{3}$를 구하면 $2$점이다.",
            partial:
              "세 구간의 비가 같다는 식은 세웠으나 $\\overline{\\mathrm{GH}}$나 $\\overline{\\mathrm{FG}}$ 중 하나만 바르게 구하면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{EF}}:\\overline{\\mathrm{AB}}=2:3$이라는 비율을 이용해 $\\overline{\\mathrm{FG}}=\\dfrac{2}{3}x$, $\\overline{\\mathrm{GH}}=\\dfrac{2}{3}\\times9$로 구해도 $2$점이다.",
            error:
              "$6:x=\\overline{\\mathrm{FG}}:4$처럼 대응 순서를 뒤집어 $\\overline{\\mathrm{FG}}=\\dfrac{3x}{2}$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\gcd(2,3)=1$을 근거로 $x$가 $3$의 배수임을 보이고 $x=3k$일 때 $\\overline{\\mathrm{FG}}=2k$가 자연수임도 확인하면 $2$점이다.",
            partial:
              "$\\dfrac{2x}{3}$가 자연수여야 한다는 점은 썼으나 $x$가 $3$의 배수라는 이유를 밝히지 않거나 필요조건만 쓰면 $1$점이다.",
            alternative:
              "$x$를 $3$으로 나눈 나머지 $0,1,2$를 직접 따져 나머지가 $0$일 때만 가능하다고 보여도 $2$점이다.",
            error:
              "$2x$가 $3$의 배수라는 것만 보고 $x$가 $2$의 배수라고 결론짓거나 $\\dfrac{2x}{3}$을 약분 없이 $x$가 짝수일 때로 판단하는 오류가 흔하다.",
          },
          {
            full: "$4+\\dfrac{2x}{3}+6\\le20$에서 $x\\le15$를 구하고 $3$의 배수와 합쳐 $3,6,9,12,15$를 빠짐없이 쓰면 $2$점이다.",
            partial:
              "상한 $x\\le15$는 구했으나 경계값 $15$나 일부 값을 빠뜨리면 $1$점이다.",
            alternative:
              "$x=3k$를 대입해 $k\\le5$를 구한 뒤 $x=3k$로 되돌려 같은 답을 내도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{EH}}$에 $\\overline{\\mathrm{GH}}=6$을 더하지 않고 $4+\\dfrac{2x}{3}\\le20$으로 계산해 $x\\le24$로 쓰는 오류가 흔하다.",
          },
        ],
      },
      {
        values: [8, 12, 6, 21],
        answer: ["4", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행한 네 직선이 두 직선을 자르므로 대응하는 구간의 길이의 비가 같다. $\\overline{\\mathrm{BC}}=x$라 하면 $x$는 자연수이고 $8:x:12=6:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$가 성립한다.",
          "양 끝 구간에서 $8:12=6:\\overline{\\mathrm{GH}}$이므로 $8\\times\\overline{\\mathrm{GH}}=72$이고 $\\overline{\\mathrm{GH}}=9$이다. 이 값은 자연수이므로 추가 제한이 없다.",
          "가운데 구간에서 $8:x=6:\\overline{\\mathrm{FG}}$이므로 $8\\times\\overline{\\mathrm{FG}}=6x$이고 $\\overline{\\mathrm{FG}}=\\dfrac{3x}{4}$이다.",
          "$\\dfrac{3x}{4}$가 자연수이려면 $4$가 $3x$를 나누어야 한다. $\\gcd(3,4)=1$이므로 $4$가 $x$를 나누고, $x=4k$($k$는 자연수)로 쓸 수 있다. 이때 $\\overline{\\mathrm{FG}}=3k$이므로 반대로 $x=4k$이면 항상 자연수가 된다.",
          "$\\overline{\\mathrm{EH}}=6+3k+9\\le21$에서 $3k\\le6$이므로 $k\\le2$이다. 따라서 $k=1,2$이고 $x=4,8$이다.",
          "검산하면 $x=8$일 때 $\\overline{\\mathrm{FG}}=6$, $\\overline{\\mathrm{EH}}=6+6+9=21$로 경계값이 허용된다. 다음 배수 $x=12$는 $\\overline{\\mathrm{FG}}=9$, $\\overline{\\mathrm{EH}}=24$로 범위를 넘는다. 따라서 가능한 길이는 $4,8$이다.",
        ],
        methods: [
          {
            full: "$8:x:12=6:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$를 바르게 세워 $\\overline{\\mathrm{GH}}=9$, $\\overline{\\mathrm{FG}}=\\dfrac{3x}{4}$를 구하면 $2$점이다.",
            partial:
              "비례식은 세웠으나 $\\overline{\\mathrm{GH}}$와 $\\overline{\\mathrm{FG}}$ 중 하나만 바르게 구하면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{EF}}:\\overline{\\mathrm{AB}}=3:4$를 비율로 보고 $\\overline{\\mathrm{FG}}=\\dfrac{3}{4}x$, $\\overline{\\mathrm{GH}}=\\dfrac{3}{4}\\times12$로 구해도 $2$점이다.",
            error:
              "$8:x=\\overline{\\mathrm{FG}}:6$처럼 대응을 뒤집어 $\\overline{\\mathrm{FG}}=\\dfrac{4x}{3}$으로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\gcd(3,4)=1$을 근거로 $x$가 $4$의 배수임을 보이고 $x=4k$일 때 $\\overline{\\mathrm{FG}}=3k$가 자연수임도 확인하면 $2$점이다.",
            partial:
              "분수가 자연수여야 한다는 점은 썼으나 $x$가 $4$의 배수라는 이유가 없거나 필요조건만 쓰면 $1$점이다.",
            alternative:
              "$x$를 $4$로 나눈 나머지 $0,1,2,3$을 모두 따져 나머지가 $0$일 때만 가능하다고 보여도 $2$점이다.",
            error:
              "$3x$가 $4$의 배수라는 것만 보고 $x$가 $3$의 배수라고 쓰거나 $x$가 짝수이면 충분하다고 판단하는 오류가 흔하다.",
          },
          {
            full: "$6+\\dfrac{3x}{4}+9\\le21$에서 $x\\le8$을 구하고 $4$의 배수와 합쳐 $4,8$을 빠짐없이 쓰면 $2$점이다.",
            partial: "상한 $x\\le8$은 구했으나 경계값 $8$을 빼면 $1$점이다.",
            alternative:
              "$x=4k$를 대입해 $k\\le2$를 구한 뒤 되돌려 같은 답을 내도 $2$점이다.",
            error:
              "등호가 포함된 조건에서 $\\overline{\\mathrm{EH}}=21$인 경우를 제외하거나 $\\overline{\\mathrm{GH}}=9$를 더하지 않는 오류가 흔하다.",
          },
        ],
      },
      {
        values: [10, 15, 4, 16],
        answer: ["5", "10", "15"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "평행한 네 직선이 두 직선을 자르므로 대응하는 구간의 길이의 비가 같다. $\\overline{\\mathrm{BC}}=x$라 하면 $x$는 자연수이고 $10:x:15=4:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$가 성립한다.",
          "양 끝 구간에서 $10:15=4:\\overline{\\mathrm{GH}}$이므로 $10\\times\\overline{\\mathrm{GH}}=60$이고 $\\overline{\\mathrm{GH}}=6$이다. 이 값은 자연수이므로 추가 제한이 없다.",
          "가운데 구간에서 $10:x=4:\\overline{\\mathrm{FG}}$이므로 $10\\times\\overline{\\mathrm{FG}}=4x$이고 $\\overline{\\mathrm{FG}}=\\dfrac{2x}{5}$이다.",
          "$\\dfrac{2x}{5}$가 자연수이려면 $5$가 $2x$를 나누어야 한다. $\\gcd(2,5)=1$이므로 $5$가 $x$를 나누고, $x=5k$($k$는 자연수)로 쓸 수 있다. 이때 $\\overline{\\mathrm{FG}}=2k$이므로 반대로 $x=5k$이면 항상 자연수가 된다.",
          "$\\overline{\\mathrm{EH}}=4+2k+6\\le16$에서 $2k\\le6$이므로 $k\\le3$이다. 따라서 $k=1,2,3$이고 $x=5,10,15$이다.",
          "검산하면 $x=15$일 때 $\\overline{\\mathrm{FG}}=6$, $\\overline{\\mathrm{EH}}=4+6+6=16$으로 조건을 만족한다. 다음 배수 $x=20$은 $\\overline{\\mathrm{FG}}=8$, $\\overline{\\mathrm{EH}}=18$로 범위를 넘는다. 따라서 가능한 길이는 $5,10,15$이다.",
        ],
        methods: [
          {
            full: "$10:x:15=4:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$를 바르게 세워 $\\overline{\\mathrm{GH}}=6$, $\\overline{\\mathrm{FG}}=\\dfrac{2x}{5}$를 구하면 $2$점이다.",
            partial:
              "비례식은 세웠으나 $\\overline{\\mathrm{GH}}$와 $\\overline{\\mathrm{FG}}$ 중 하나만 바르게 구하면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{EF}}:\\overline{\\mathrm{AB}}=2:5$를 비율로 보고 $\\overline{\\mathrm{FG}}=\\dfrac{2}{5}x$, $\\overline{\\mathrm{GH}}=\\dfrac{2}{5}\\times15$로 구해도 $2$점이다.",
            error:
              "$10:x=\\overline{\\mathrm{FG}}:4$처럼 대응을 뒤집어 $\\overline{\\mathrm{FG}}=\\dfrac{5x}{2}$로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\gcd(2,5)=1$을 근거로 $x$가 $5$의 배수임을 보이고 $x=5k$일 때 $\\overline{\\mathrm{FG}}=2k$가 자연수임도 확인하면 $2$점이다.",
            partial:
              "분수가 자연수여야 한다는 점은 썼으나 $x$가 $5$의 배수라는 이유가 없거나 필요조건만 쓰면 $1$점이다.",
            alternative:
              "$x$를 $5$로 나눈 나머지 $0,1,2,3,4$를 모두 따져 나머지가 $0$일 때만 가능하다고 보여도 $2$점이다.",
            error:
              "$2x$가 $5$의 배수라는 것만 보고 $x$가 $2$의 배수라고 쓰거나 $10$의 배수라고 결론짓는 오류가 흔하다.",
          },
          {
            full: "$4+\\dfrac{2x}{5}+6\\le16$에서 $x\\le15$를 구하고 $5$의 배수와 합쳐 $5,10,15$를 빠짐없이 쓰면 $2$점이다.",
            partial: "상한 $x\\le15$는 구했으나 경계값 $15$를 빼면 $1$점이다.",
            alternative:
              "$x=5k$를 대입해 $k\\le3$을 구한 뒤 되돌려 같은 답을 내도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{GH}}=6$을 더하지 않고 $4+\\dfrac{2x}{5}\\le16$으로 계산해 $x\\le30$이라 쓰는 오류가 흔하다.",
          },
        ],
      },
      {
        values: [9, 6, 12, 32],
        answer: ["3", "6", "9"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "평행한 네 직선이 두 직선을 자르므로 대응하는 구간의 길이의 비가 같다. $\\overline{\\mathrm{BC}}=x$라 하면 $x$는 자연수이고 $9:x:6=12:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$가 성립한다.",
          "양 끝 구간에서 $9:6=12:\\overline{\\mathrm{GH}}$이므로 $9\\times\\overline{\\mathrm{GH}}=72$이고 $\\overline{\\mathrm{GH}}=8$이다. 이 값은 자연수이므로 추가 제한이 없다.",
          "가운데 구간에서 $9:x=12:\\overline{\\mathrm{FG}}$이므로 $9\\times\\overline{\\mathrm{FG}}=12x$이고 $\\overline{\\mathrm{FG}}=\\dfrac{4x}{3}$이다.",
          "$\\dfrac{4x}{3}$가 자연수이려면 $3$이 $4x$를 나누어야 한다. $\\gcd(4,3)=1$이므로 $3$이 $x$를 나누고, $x=3k$($k$는 자연수)로 쓸 수 있다. 이때 $\\overline{\\mathrm{FG}}=4k$이므로 반대로 $x=3k$이면 항상 자연수가 된다.",
          "$\\overline{\\mathrm{EH}}=12+4k+8\\le32$에서 $4k\\le12$이므로 $k\\le3$이다. 따라서 $k=1,2,3$이고 $x=3,6,9$이다.",
          "검산하면 $x=9$일 때 $\\overline{\\mathrm{FG}}=12$, $\\overline{\\mathrm{EH}}=12+12+8=32$로 조건을 만족한다. 다음 배수 $x=12$는 $\\overline{\\mathrm{FG}}=16$, $\\overline{\\mathrm{EH}}=36$으로 범위를 넘는다. 따라서 가능한 길이는 $3,6,9$이다.",
        ],
        methods: [
          {
            full: "$9:x:6=12:\\overline{\\mathrm{FG}}:\\overline{\\mathrm{GH}}$를 바르게 세워 $\\overline{\\mathrm{GH}}=8$, $\\overline{\\mathrm{FG}}=\\dfrac{4x}{3}$를 구하면 $2$점이다.",
            partial:
              "비례식은 세웠으나 $\\overline{\\mathrm{GH}}$와 $\\overline{\\mathrm{FG}}$ 중 하나만 바르게 구하면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{EF}}:\\overline{\\mathrm{AB}}=4:3$을 비율로 보고 $\\overline{\\mathrm{FG}}=\\dfrac{4}{3}x$, $\\overline{\\mathrm{GH}}=\\dfrac{4}{3}\\times6$으로 구해도 $2$점이다.",
            error:
              "$9:x=\\overline{\\mathrm{FG}}:12$처럼 대응을 뒤집어 $\\overline{\\mathrm{FG}}=\\dfrac{3x}{4}$으로 쓰는 오류가 흔하다.",
          },
          {
            full: "$\\gcd(4,3)=1$을 근거로 $x$가 $3$의 배수임을 보이고 $x=3k$일 때 $\\overline{\\mathrm{FG}}=4k$가 자연수임도 확인하면 $2$점이다.",
            partial:
              "분수가 자연수여야 한다는 점은 썼으나 $x$가 $3$의 배수라는 이유가 없거나 필요조건만 쓰면 $1$점이다.",
            alternative:
              "$x$를 $3$으로 나눈 나머지 $0,1,2$를 모두 따져 나머지가 $0$일 때만 가능하다고 보여도 $2$점이다.",
            error:
              "$4x$가 $3$의 배수라는 것만 보고 $x$가 $4$의 배수라고 결론짓는 오류가 흔하다.",
          },
          {
            full: "$12+\\dfrac{4x}{3}+8\\le32$에서 $x\\le9$를 구하고 $3$의 배수와 합쳐 $3,6,9$를 빠짐없이 쓰면 $2$점이다.",
            partial: "상한 $x\\le9$는 구했으나 경계값 $9$를 빼면 $1$점이다.",
            alternative:
              "$x=3k$를 대입해 $k\\le3$을 구한 뒤 되돌려 같은 답을 내도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{EF}}=12$나 $\\overline{\\mathrm{GH}}=8$ 중 하나를 총길이에 더하지 않아 상한이 틀어지는 오류가 흔하다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j20705-formula-8ea3b5349cb6",
    grade: "중2",
    section: "삼각형의 무게중심",
    difficulty: "심화중",
    title: "두 중선의 길이로 정해지는 변의 길이의 개수",
    insight:
      "중선의 길이를 무게중심까지의 거리로 바꾸는 판단, 삼각형 ABG가 존재하면 삼각형 ABC가 반드시 만들어진다는 역방향의 확인, 중점에 의한 짝수 조건과 이등변 배제 조건의 결합이 모두 필요하다. 후보를 나열한 뒤 제외 이유까지 따져야 하므로 단순 계산으로 끝나지 않는다.",
    prerequisites: ["m2-07-04-c1", "m1-02-02-c5", "m1-02-02-c1"],
    template:
      "삼각형 $\\mathrm{ABC}$의 무게중심을 $\\mathrm{G}$라 하자. 꼭짓점 $\\mathrm{A}$에서 변 $\\overline{\\mathrm{BC}}$의 중점으로 그은 중선의 길이는 $3\\times[[p]]$ cm이고, 꼭짓점 $\\mathrm{B}$에서 변 $\\overline{\\mathrm{AC}}$의 중점으로 그은 중선의 길이는 $3\\times[[q]]$ cm이다. 변 $\\overline{\\mathrm{AB}}$의 중점을 $\\mathrm{M}$이라 할 때, $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{AM}}$의 길이가 모두 자연수이고 $\\overline{\\mathrm{AB}}$의 길이가 $\\overline{\\mathrm{AG}}$, $\\overline{\\mathrm{BG}}$ 중 어느 것과도 다르다. 이러한 삼각형 $\\mathrm{ABC}$가 존재하도록 하는 $\\overline{\\mathrm{AB}}$의 길이는 모두 몇 가지인지 구하고, 그 과정을 설명하시오.",
    parameters: ["p", "q"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: [
          "arithmetic",
          "+",
          ["arithmetic", "*", ["int", "2"], ["var", "p"]],
          ["arithmetic", "*", ["int", "2"], ["var", "q"]],
        ],
      },
    ],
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
          ["var", "x"],
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["int", "2"], ["var", "p"]],
            ["arithmetic", "*", ["int", "2"], ["var", "q"]],
          ],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["var", "x"],
          [
            "call",
            "abs",
            [
              [
                "arithmetic",
                "-",
                ["arithmetic", "*", ["int", "2"], ["var", "p"]],
                ["arithmetic", "*", ["int", "2"], ["var", "q"]],
              ],
            ],
          ],
        ],
      ],
      [
        "compare",
        ["!="],
        [
          ["var", "x"],
          ["arithmetic", "*", ["int", "2"], ["var", "p"]],
        ],
      ],
      [
        "compare",
        ["!="],
        [
          ["var", "x"],
          ["arithmetic", "*", ["int", "2"], ["var", "q"]],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "count",
    editions: [
      {
        values: [4, 6],
        answer: ["5"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "무게중심은 각 중선을 꼭짓점 쪽에서 $2:1$로 나누므로 $\\overline{\\mathrm{AG}}=\\frac{2}{3}\\times 12=8$, $\\overline{\\mathrm{BG}}=\\frac{2}{3}\\times 18=12$이다. 변 $\\overline{\\mathrm{AB}}$의 길이를 $x$로 나타낸다.",
          "삼각형 $\\mathrm{ABG}$의 세 변의 길이는 $8$, $12$, $x$이다. 한 변은 나머지 두 변의 길이의 차보다 크고 합보다 작아야 하므로 $12-8<x<12+8$, 곧 $4<x<20$이다. 등호가 들어가면 세 점이 한 직선 위에 놓여 삼각형이 되지 않으므로 등호는 넣지 않는다.",
          "이 범위가 충분조건인지 확인한다. $4<x<20$이면 변의 길이가 $8$, $12$, $x$인 삼각형 $\\mathrm{ABG}$가 만들어진다. $\\overline{\\mathrm{AB}}$의 중점 $\\mathrm{M}$에서 반직선 $\\mathrm{MG}$ 위에 $\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 잡으면 $\\overline{\\mathrm{CG}}:\\overline{\\mathrm{GM}}=2:1$이므로 $\\mathrm{G}$는 삼각형 $\\mathrm{ABC}$의 무게중심이 되고, 중선의 길이는 처음 조건과 같게 된다. 따라서 존재 조건은 $4<x<20$ 하나이다.",
          "$\\overline{\\mathrm{AM}}=\\frac{x}{2}$가 자연수이므로 $x=2k$($k$는 자연수)로 쓸 수 있다. $4<2k<20$에서 $2<k<10$이므로 $k=3,4,\\ldots,9$이고, $x$의 후보는 $6,8,10,12,14,16,18$로 일곱 개이다.",
          "$\\overline{\\mathrm{AB}}$는 $\\overline{\\mathrm{AG}}=8$, $\\overline{\\mathrm{BG}}=12$와 모두 달라야 한다. $8$과 $12$는 둘 다 후보 안에 들어 있으므로 제외한다. 남는 값은 $6,10,14,16,18$이다.",
          "검산하면 후보 일곱 개에서 제외한 두 개를 뺀 $7-2=5$와 남은 값의 개수가 같다. 남은 다섯 값은 모두 $4$보다 크고 $20$보다 작은 짝수이며 $8$이나 $12$가 아니다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AG}}=8$, $\\overline{\\mathrm{BG}}=12$를 구하고 $12-8<x<12+8$에서 $4<x<20$을 옳게 쓰면 $2$점이다.",
            partial:
              "$\\overline{\\mathrm{AG}}$, $\\overline{\\mathrm{BG}}$는 옳게 구했으나 범위에서 한쪽 끝만 쓰거나 등호를 포함하면 $1$점이다.",
            alternative:
              "삼각형 $\\mathrm{ABG}$ 대신 $\\overline{\\mathrm{AG}}-\\overline{\\mathrm{BG}}$의 절댓값과 두 길이의 합으로 $x$의 범위를 쓴 경우도 같은 점수를 준다.",
            error:
              "중선의 길이 $12$, $18$을 그대로 $\\overline{\\mathrm{AG}}$, $\\overline{\\mathrm{BG}}$로 쓰거나 $\\frac{1}{3}$을 곱해 $4<x<10$ 같은 범위를 얻는 오류가 있다.",
          },
          {
            full: "$\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 잡아 $\\mathrm{G}$가 중선을 $2:1$로 나누므로 무게중심임을 보이고 범위의 모든 값이 가능함을 쓰면 $2$점이다.",
            partial:
              "점 $\\mathrm{C}$를 잡을 수 있다고만 쓰고 $\\mathrm{G}$가 무게중심이 되는 이유를 쓰지 않으면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{AB}}$의 중점 $\\mathrm{M}$ 대신 $\\mathrm{A}$, $\\mathrm{B}$에서 $\\overline{\\mathrm{AG}}$, $\\overline{\\mathrm{BG}}$를 연장해 중점을 만들어 $\\mathrm{C}$를 구성하는 논증도 인정한다.",
            error:
              "삼각형 $\\mathrm{ABG}$가 있으면 삼각형 $\\mathrm{ABC}$가 당연히 있다고만 쓰고 구성 근거를 생략한다.",
          },
          {
            full: "$x=2k$로 후보 $6,8,10,12,14,16,18$을 빠짐없이 쓰고 $8$, $12$를 제외해 $5$를 얻으면 $2$점이다.",
            partial:
              "후보는 옳게 썼으나 $8$과 $12$ 중 하나만 제외하면 $1$점이다.",
            alternative:
              "후보의 개수 $7$에서 제외한 $2$를 빼는 방식과 남은 값을 직접 나열하는 방식을 모두 인정한다.",
            error: "$4$나 $20$을 후보에 포함하거나 홀수를 후보에 넣는다.",
          },
        ],
      },
      {
        values: [3, 7],
        answer: ["4"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "중선의 길이가 $9$, $21$이므로 무게중심이 꼭짓점 쪽에서 $2:1$로 나누는 성질에 따라 $\\overline{\\mathrm{AG}}=\\frac{2}{3}\\times 9=6$, $\\overline{\\mathrm{BG}}=\\frac{2}{3}\\times 21=14$이다. 변 $\\overline{\\mathrm{AB}}$의 길이를 $x$로 나타낸다.",
          "삼각형 $\\mathrm{ABG}$의 세 변이 $6$, $14$, $x$이므로 $14-6<x<14+6$, 곧 $8<x<20$이다. 두 변의 차와 같거나 합과 같으면 세 점이 한 직선 위에 놓이므로 양 끝은 포함하지 않는다.",
          "역으로 $8<x<20$인 $x$에 대하여 삼각형 $\\mathrm{ABG}$를 그리고 $\\overline{\\mathrm{AB}}$의 중점 $\\mathrm{M}$에서 반직선 $\\mathrm{MG}$ 위에 $\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 정한다. $\\mathrm{G}$가 중선 $\\overline{\\mathrm{CM}}$을 $2:1$로 나누므로 삼각형 $\\mathrm{ABC}$의 무게중심이 되어 주어진 중선의 길이가 유지된다.",
          "$\\overline{\\mathrm{AM}}=\\frac{x}{2}$가 자연수이므로 $x=2k$이다. $8<2k<20$에서 $4<k<10$이므로 $k=5,6,7,8,9$이고 후보는 $10,12,14,16,18$이다.",
          "$\\overline{\\mathrm{AG}}=6$은 범위 $8<x<20$ 밖이라 후보와 겹치지 않는다. $\\overline{\\mathrm{BG}}=14$는 후보 안에 있으므로 제외한다. 남는 값은 $10,12,16,18$이다.",
          "검산하면 $5-1=4$이고, 남은 네 값은 모두 $8$보다 크고 $20$보다 작은 짝수이며 $6$이나 $14$가 아니다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AG}}=6$, $\\overline{\\mathrm{BG}}=14$를 구하고 $14-6<x<14+6$에서 $8<x<20$을 옳게 쓰면 $2$점이다.",
            partial:
              "$\\overline{\\mathrm{AG}}$, $\\overline{\\mathrm{BG}}$는 옳으나 하한을 $0$이나 $6$으로 쓰는 등 범위가 불완전하면 $1$점이다.",
            alternative:
              "큰 변 $\\overline{\\mathrm{BG}}=14$를 기준으로 $x+6>14$와 $x<14+6$을 따로 세워 같은 범위를 얻는 논증도 인정한다.",
            error:
              "하한을 $14-6$이 아니라 $14+6$ 또는 $6$으로 잘못 쓰는 오류가 있다.",
          },
          {
            full: "$\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 잡고 $\\mathrm{G}$가 중선을 $2:1$로 나누는 점이므로 무게중심임을 쓰면 $2$점이다.",
            partial:
              "삼각형 $\\mathrm{ABC}$가 존재한다고만 쓰고 $\\mathrm{G}$가 무게중심인 근거가 없으면 $1$점이다.",
            alternative:
              "삼각형 $\\mathrm{ABG}$의 두 변을 연장해 $\\mathrm{BC}$, $\\mathrm{AC}$의 중점을 구성하는 논증도 인정한다.",
            error:
              "부등식 범위만 쓰고 그 범위의 모든 값이 실제 삼각형을 만든다는 확인을 생략한다.",
          },
          {
            full: "짝수 후보 $10,12,14,16,18$을 쓰고 범위 밖인 $6$은 따로 제외하지 않으며 $14$만 제외해 $4$를 얻으면 $2$점이다.",
            partial:
              "후보는 옳으나 $14$를 제외하지 않았거나 $6$을 후보에 넣으면 $1$점이다.",
            alternative:
              "후보 $5$에서 $1$을 빼는 방식과 직접 나열하는 방식을 모두 인정한다.",
            error:
              "$\\overline{\\mathrm{AG}}=6$도 후보에서 제외해야 한다고 보고 개수를 $3$으로 쓰는 오류가 있다.",
          },
        ],
      },
      {
        values: [6, 2],
        answer: ["2"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "중선의 길이가 $18$, $6$이므로 $\\overline{\\mathrm{AG}}=\\frac{2}{3}\\times 18=12$, $\\overline{\\mathrm{BG}}=\\frac{2}{3}\\times 6=4$이다. 변 $\\overline{\\mathrm{AB}}$의 길이를 $x$로 나타낸다.",
          "삼각형 $\\mathrm{ABG}$의 세 변이 $12$, $4$, $x$이므로 $12-4<x<12+4$, 곧 $8<x<16$이다. 여기서 $x$가 $4$보다 크다는 조건만으로는 부족하고, $12-4$를 하한으로 써야 한다.",
          "이 범위의 $x$에 대하여 삼각형 $\\mathrm{ABG}$를 만든 뒤, $\\overline{\\mathrm{AB}}$의 중점 $\\mathrm{M}$에서 반직선 $\\mathrm{MG}$ 위에 $\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 잡는다. $\\mathrm{G}$가 중선 $\\overline{\\mathrm{CM}}$을 $2:1$로 나누므로 삼각형 $\\mathrm{ABC}$의 무게중심이 되고, 삼각형 $\\mathrm{ABC}$는 반드시 존재한다.",
          "$\\overline{\\mathrm{AM}}=\\frac{x}{2}$가 자연수이므로 $x=2k$이다. $8<2k<16$에서 $4<k<8$이므로 $k=5,6,7$이고 후보는 $10,12,14$이다.",
          "$\\overline{\\mathrm{AG}}=12$는 후보 안에 있으므로 제외하고, $\\overline{\\mathrm{BG}}=4$는 범위 밖이라 제외할 값이 없다. 남는 값은 $10,14$이다.",
          "검산하면 $3-1=2$이고, 두 값 모두 $8$보다 크고 $16$보다 작은 짝수이며 $12$나 $4$가 아니다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AG}}=12$, $\\overline{\\mathrm{BG}}=4$를 구하고 $12-4<x<12+4$에서 $8<x<16$을 옳게 쓰면 $2$점이다.",
            partial:
              "두 길이는 옳으나 $\\overline{\\mathrm{AG}}$와 $\\overline{\\mathrm{BG}}$의 차를 거꾸로 계산하거나 한쪽 범위만 쓰면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{AG}}$가 가장 긴 변이므로 $4+x>12$와 $x<12+4$로 나누어 같은 범위를 얻는 논증도 인정한다.",
            error:
              "하한을 $4$ 또는 $0$으로 쓰고 후보를 $6$, $8$까지 넓히는 오류가 있다.",
          },
          {
            full: "$\\mathrm{C}$를 $\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$이 되게 잡아 $\\mathrm{G}$가 무게중심임을 보이고 범위가 충분조건임을 쓰면 $2$점이다.",
            partial:
              "$\\mathrm{C}$의 구성은 썼으나 $\\mathrm{G}$가 $2:1$로 나누는 점이라는 설명이 없으면 $1$점이다.",
            alternative:
              "중점 $\\mathrm{M}$을 이용한 구성 대신 삼각형의 합동이나 평행사변형을 이용한 구성도 타당하면 인정한다.",
            error: "존재 확인 없이 부등식에서 곧바로 후보를 세는 풀이이다.",
          },
          {
            full: "짝수 후보 $10,12,14$를 쓰고 $12$만 제외하며 $\\overline{\\mathrm{BG}}=4$는 범위 밖임을 확인해 $2$를 얻으면 $2$점이다.",
            partial:
              "후보는 옳으나 $12$를 제외하지 않았거나 범위 밖인 값을 제외 대상으로 세면 $1$점이다.",
            alternative:
              "후보를 직접 나열하든 개수 $3$에서 $1$을 빼든 모두 인정한다.",
            error: "$16$을 후보에 넣거나 $12$를 제외하지 않아 $3$으로 답한다.",
          },
        ],
      },
      {
        values: [7, 9],
        answer: ["11"],
        branch: "조건을 만족하는 경우 11가지",
        steps: [
          "중선의 길이가 $21$, $27$이므로 $\\overline{\\mathrm{AG}}=\\frac{2}{3}\\times 21=14$, $\\overline{\\mathrm{BG}}=\\frac{2}{3}\\times 27=18$이다. 변 $\\overline{\\mathrm{AB}}$의 길이를 $x$로 나타낸다.",
          "삼각형 $\\mathrm{ABG}$의 세 변이 $14$, $18$, $x$이므로 $18-14<x<18+14$, 곧 $4<x<32$이다. 양 끝값은 세 점이 한 직선 위에 놓이게 하므로 포함하지 않는다.",
          "역으로 이 범위의 $x$에 대하여 삼각형 $\\mathrm{ABG}$를 만들고 $\\overline{\\mathrm{AB}}$의 중점 $\\mathrm{M}$에서 반직선 $\\mathrm{MG}$ 위에 $\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 잡는다. $\\mathrm{G}$가 중선 $\\overline{\\mathrm{CM}}$을 $2:1$로 나누므로 삼각형 $\\mathrm{ABC}$의 무게중심이 되어 주어진 중선의 길이가 성립한다.",
          "$\\overline{\\mathrm{AM}}=\\frac{x}{2}$가 자연수이므로 $x=2k$이다. $4<2k<32$에서 $2<k<16$이므로 $k=3,4,\\ldots,15$이고 후보는 $6,8,\\ldots,30$으로 $15-3+1=13$개이다.",
          "$\\overline{\\mathrm{AG}}=14$와 $\\overline{\\mathrm{BG}}=18$은 모두 짝수이고 범위 안에 있어 후보에 들어 있다. 두 값을 제외하면 $13-2=11$이다.",
          "검산하면 남은 값은 $6,8,10,12,16,20,22,24,26,28,30$으로 모두 열한 개이며, 모두 $4$보다 크고 $32$보다 작은 짝수이고 $14$나 $18$이 아니다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AG}}=14$, $\\overline{\\mathrm{BG}}=18$을 구하고 $18-14<x<18+14$에서 $4<x<32$를 옳게 쓰면 $2$점이다.",
            partial:
              "두 길이는 옳으나 범위의 한쪽 끝만 맞거나 등호를 포함하면 $1$점이다.",
            alternative:
              "절댓값 $|18-14|<x<18+14$로 쓴 풀이도 같은 점수를 준다.",
            error:
              "상한을 $18$이나 $14$로 잘못 쓰거나 합 대신 차를 사용하는 오류가 있다.",
          },
          {
            full: "$\\overline{\\mathrm{MC}}=3\\overline{\\mathrm{GM}}$인 점 $\\mathrm{C}$를 잡고 $\\mathrm{G}$가 $2:1$로 나누는 점이므로 무게중심임을 보이면 $2$점이다.",
            partial:
              "점 $\\mathrm{C}$를 잡았으나 무게중심이 되는 이유를 쓰지 않으면 $1$점이다.",
            alternative:
              "무게중심의 성질을 역으로 이용한 다른 구성이 타당하면 인정한다.",
            error:
              "부등식만 쓰고 삼각형 $\\mathrm{ABC}$의 존재를 확인하지 않는다.",
          },
          {
            full: "짝수 후보 $13$개를 세고 $14$와 $18$을 모두 제외해 $11$을 얻으면 $2$점이다.",
            partial:
              "후보 $13$개는 옳으나 $14$, $18$ 중 하나만 제외하면 $1$점이다.",
            alternative:
              "남은 값을 직접 나열해 $11$개임을 확인한 풀이도 인정한다.",
            error:
              "$6$부터 $30$까지의 개수를 $\\frac{30-6}{2}$인 $12$로 세고 끝값 하나를 빠뜨린다.",
          },
        ],
      },
    ],
  },
];

export const m207part1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
