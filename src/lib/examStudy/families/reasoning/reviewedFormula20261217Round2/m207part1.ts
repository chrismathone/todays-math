import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-j20702-formula-504201193d2d",
    grade: "중2",
    section: "삼각형의 각의 이등분선",
    difficulty: "심화상",
    title:
      "내각·외각의 이등분선 정수 조건과 삼각형 조건을 결합한 최소 둘레의 결정",
    insight:
      "정수 조건 두 개와 삼각형의 조건이 서로 다른 방식으로 $m$을 제한한다. 판본에 따라 결정 조건이 달라진다. 배수 조건만 걸리는 경우, 삼각형 조건만 걸리는 경우, $\\gcd=2$ 때문에 배수 조건이 약해지는 경우, 두 조건이 함께 걸려 $m=h$가 실패하는 경우가 있다. 따라서 대입을 나열하는 것만으로는 끝나지 않는다. 최솟값의 하한 증명(둘레 $\\ge(2m+1)(p+q)$)과 실제 구성 사례를 모두 요구하며, 탐색 공간도 무한하므로 구조적 축소가 반드시 필요하다.",
    prerequisites: ["m1-01-03-c2", "m1-01-04-c2"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=[[p]]:[[q]]$이고, 세 변의 길이는 모두 자연수이다. $\\angle\\mathrm{A}$의 이등분선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{D}$, $\\angle\\mathrm{A}$의 외각의 이등분선이 직선 $\\mathrm{BC}$와 만나는 점을 $\\mathrm{E}$라 한다. $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$, $\\overline{\\mathrm{CE}}$의 길이도 모두 자연수일 때, 삼각형 $\\mathrm{ABC}$의 둘레의 길이의 최솟값을 구하시오. 또한 그보다 작은 둘레가 불가능한 이유와, 최솟값을 갖는 삼각형의 세 변의 길이를 함께 설명하시오. (단, $[[p]]$와 $[[q]]$는 서로소이다.)",
    parameters: ["p", "q"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "60"] },
      { name: "y", low: ["int", "1"], high: ["int", "120"] },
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
          [
            "arithmetic",
            "%",
            ["arithmetic", "*", ["var", "y"], ["var", "p"]],
            ["arithmetic", "+", ["var", "p"], ["var", "q"]],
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
            ["arithmetic", "*", ["var", "y"], ["var", "q"]],
            ["arithmetic", "-", ["var", "p"], ["var", "q"]],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          [
            "arithmetic",
            "*",
            ["var", "x"],
            ["arithmetic", "-", ["var", "p"], ["var", "q"]],
          ],
          ["arithmetic", "*", ["var", "y"], ["var", "q"]],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "*", ["var", "y"], ["var", "q"]],
          [
            "arithmetic",
            "*",
            ["var", "x"],
            ["arithmetic", "+", ["var", "p"], ["var", "q"]],
          ],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "+",
      ["var", "y"],
      [
        "arithmetic",
        "/",
        [
          "arithmetic",
          "*",
          ["var", "x"],
          ["arithmetic", "+", ["var", "p"], ["var", "q"]],
        ],
        ["var", "q"],
      ],
    ],
    reduction: "min",
    editions: [
      {
        values: [5, 2],
        answer: ["49"],
        branch: "조건을 만족하는 경우 51가지",
        steps: [
          "두 변의 비가 $5:2$이고 두 수가 서로소이므로 자연수 $g$에 대하여 $\\overline{\\mathrm{AB}}=5g$, $\\overline{\\mathrm{AC}}=2g$로 나타낸다. 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=5:2$이므로 $\\overline{\\mathrm{BC}}=a$라 하면 $\\overline{\\mathrm{BD}}=\\frac{5a}{7}$, $\\overline{\\mathrm{DC}}=\\frac{2a}{7}$이다.",
          "$5$와 $7$, $2$와 $7$은 각각 서로소이므로 두 길이가 자연수이려면 $a$가 $7$의 배수여야 한다. 따라서 자연수 $m$에 대하여 $a=7m$이고 $\\overline{\\mathrm{BD}}=5m$, $\\overline{\\mathrm{DC}}=2m$이다.",
          "$\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$이므로 외각의 이등분선은 $\\mathrm{C}$ 쪽으로 연장한 직선과 만나고 $\\mathrm{E}$는 $\\mathrm{C}$ 너머에 있다. 외각의 이등분선의 성질에서 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=5:2$이고 $\\overline{\\mathrm{BE}}=\\overline{\\mathrm{CE}}+7m$이므로 $2(\\overline{\\mathrm{CE}}+7m)=5\\overline{\\mathrm{CE}}$에서 $\\overline{\\mathrm{CE}}=\\frac{14m}{3}$이다. $14$와 $3$이 서로소이므로 $m$은 $3$의 배수여야 한다.",
          "삼각형이 되려면 $\\overline{\\mathrm{AB}}-\\overline{\\mathrm{AC}}<\\overline{\\mathrm{BC}}<\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}$이므로 $3g<7m<7g$이고, 이를 정리하면 $m<g<\\frac{7m}{3}$이다. $m=3$이면 $3<g<7$이므로 $g$의 최솟값은 $4$이다.",
          "둘레는 $5g+2g+7m=7(g+m)$이다. $m\\ge3$이고 $g\\ge m+1$이므로 $m=3$, $g=4$일 때 $7\\times7=49$로 가장 작다. $m\\ge6$이면 $g\\ge7$이어서 둘레가 $7\\times13=91$ 이상이므로 $49$보다 작은 둘레는 없다.",
          "검산하면 세 변은 $20$, $8$, $21$이고 $20-8=12<21<28$이어서 삼각형이 존재한다. $\\overline{\\mathrm{BD}}=15$, $\\overline{\\mathrm{DC}}=6$이므로 $15:6=5:2$이다. $\\overline{\\mathrm{CE}}=14$, $\\overline{\\mathrm{BE}}=35$이므로 $35:14=5:2$이다. 둘레는 $20+8+21=49$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AB}}=5g$, $\\overline{\\mathrm{AC}}=2g$와 $\\overline{\\mathrm{BD}}=\\frac{5a}{7}$, $\\overline{\\mathrm{DC}}=\\frac{2a}{7}$를 세우고 $5$, $2$가 $7$과 서로소임을 근거로 $a=7m$을 얻으면 만점이다.",
            partial:
              "비 $5:2$로 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$의 식은 세웠으나 $a$가 $7$의 배수여야 하는 이유를 서로소로 설명하지 못하면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{BD}}=5x$, $\\overline{\\mathrm{DC}}=2x$로 놓고 $a=7x$에서 $x$가 자연수여야 함을 보이는 풀이도 만점이다.",
            error:
              "$\\overline{\\mathrm{BC}}$를 $5+2$의 배수가 아니라 $5$나 $2$의 배수로 잡는 오류가 자주 나온다.",
          },
          {
            full: "$\\mathrm{E}$가 $\\mathrm{C}$ 너머에 있음을 밝히고 $\\overline{\\mathrm{BE}}=\\overline{\\mathrm{CE}}+7m$과 비 $5:2$로 $\\overline{\\mathrm{CE}}=\\frac{14m}{3}$를 구해 $m$이 $3$의 배수임을 결론지으면 만점이다.",
            partial:
              "$\\overline{\\mathrm{CE}}$의 식은 맞지만 $m$의 배수 조건을 빠뜨리거나 $\\mathrm{E}$의 위치 설명이 없으면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{CE}}=y$로 놓고 $(y+7m):y=5:2$를 풀어 같은 결과를 얻는 풀이도 허용한다.",
            error:
              "$\\overline{\\mathrm{CE}}$를 내분점처럼 $\\frac{2}{7}a$로 계산하거나 비의 차를 $7$로 잘못 잡는다.",
          },
          {
            full: "$m<g<\\frac{7m}{3}$을 얻고 $m=3$에서 $g\\ge4$임을 확인한 뒤 $7(g+m)\\ge49$와 $m\\ge6$일 때의 둘레를 비교해 최솟값 $49$를 증명하면 만점이다.",
            partial:
              "둘레 $7(g+m)$만 계산했거나 삼각형 조건을 쓰지 않아 $g$의 범위를 확인하지 못하면 부분점수이다.",
            alternative:
              "$g$를 먼저 정하고 $a$의 가능한 값을 비교하는 풀이도 근거가 완전하면 허용한다.",
            error:
              "삼각형 조건에서 $g>m$만 쓰고 $g<\\frac{7m}{3}$을 확인하지 않거나 $m=3$, $g=3$을 택한다.",
          },
        ],
      },
      {
        values: [3, 1],
        answer: ["20"],
        branch: "조건을 만족하는 경우 435가지",
        steps: [
          "두 변의 비가 $3:1$이므로 자연수 $g$에 대하여 $\\overline{\\mathrm{AB}}=3g$, $\\overline{\\mathrm{AC}}=g$이다. 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=3:1$이므로 $\\overline{\\mathrm{BC}}=a$일 때 $\\overline{\\mathrm{BD}}=\\frac{3a}{4}$, $\\overline{\\mathrm{DC}}=\\frac{a}{4}$이다.",
          "$\\overline{\\mathrm{DC}}$가 자연수이려면 $a$가 $4$의 배수여야 하므로 자연수 $m$에 대하여 $a=4m$이고 $\\overline{\\mathrm{BD}}=3m$, $\\overline{\\mathrm{DC}}=m$이다.",
          "$\\mathrm{E}$는 $\\mathrm{C}$ 너머에 있으므로 $\\overline{\\mathrm{BE}}=\\overline{\\mathrm{CE}}+4m$이다. 비 $3:1$에서 $\\overline{\\mathrm{BE}}=3\\overline{\\mathrm{CE}}$이므로 $3\\overline{\\mathrm{CE}}=\\overline{\\mathrm{CE}}+4m$이고 $\\overline{\\mathrm{CE}}=2m$이다. 이 값은 모든 자연수 $m$에서 자연수이므로 외각 조건은 $m$을 더 제한하지 않는다.",
          "삼각형의 조건에서 $2g<4m<4g$이므로 $m<g<2m$이다. $m=1$이면 $1<g<2$를 만족하는 자연수가 없어 불가능하다. $m=2$이면 $2<g<4$이므로 $g=3$이 가능하다.",
          "둘레는 $3g+g+4m=4(g+m)$이다. $m\\ge2$이고 $g\\ge m+1$이므로 $m=2$, $g=3$일 때 $4\\times5=20$으로 가장 작다. $m\\ge3$이면 $g\\ge4$이어서 둘레가 $4\\times7=28$ 이상이므로 $20$보다 작은 둘레는 없다.",
          "검산하면 세 변은 $9$, $3$, $8$이고 $9-3=6<8<12$이다. $\\overline{\\mathrm{BD}}=6$, $\\overline{\\mathrm{DC}}=2$이므로 $6:2=3:1$이고, $\\overline{\\mathrm{CE}}=4$, $\\overline{\\mathrm{BE}}=12$이므로 $12:4=3:1$이다. 둘레는 $9+3+8=20$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AB}}=3g$, $\\overline{\\mathrm{AC}}=g$와 $\\overline{\\mathrm{BD}}=\\frac{3a}{4}$, $\\overline{\\mathrm{DC}}=\\frac{a}{4}$에서 $a=4m$을 근거와 함께 얻으면 만점이다.",
            partial:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=3:1$까지만 세우고 $a$가 $4$의 배수임을 설명하지 못하면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{DC}}=x$로 놓아 $\\overline{\\mathrm{BD}}=3x$, $a=4x$로 나타내는 풀이도 허용한다.",
            error:
              "$a$를 $3$의 배수로 잡거나 $\\overline{\\mathrm{DC}}$의 자연수 조건을 확인하지 않는다.",
          },
          {
            full: "$\\mathrm{E}$의 위치를 밝히고 $3\\overline{\\mathrm{CE}}=\\overline{\\mathrm{CE}}+4m$에서 $\\overline{\\mathrm{CE}}=2m$을 구해 외각 조건이 새로운 제한을 주지 않음을 설명하면 만점이다.",
            partial:
              "$\\overline{\\mathrm{CE}}=2m$은 구했으나 위치 설명이나 제한이 없다는 결론이 빠지면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{CE}}=y$로 놓고 $(y+4m):y=3:1$을 푸는 풀이도 허용한다.",
            error:
              "$\\overline{\\mathrm{CE}}$를 $m$으로 잘못 두거나 $\\mathrm{E}$를 $\\mathrm{B}$ 쪽에 잡는다.",
          },
          {
            full: "$m<g<2m$을 얻고 $m=1$을 제외한 뒤 $m=2$, $g=3$에서 둘레 $20$이 최소임을 증명하면 만점이다.",
            partial:
              "둘레 $4(g+m)$만 계산했거나 $m=1$을 제외하는 이유가 없으면 부분점수이다.",
            alternative:
              "$m=1$, $m=2$, $m=3$을 직접 비교해 최솟값을 정하는 풀이도 허용한다.",
            error:
              "$m=1$, $g=2$를 택해 둘레를 $12$로 답한다. 이때 $2g=\\!4$와 $\\overline{\\mathrm{BC}}=4$가 같아 삼각형이 되지 않는다.",
          },
        ],
      },
      {
        values: [7, 3],
        answer: ["50"],
        branch: "조건을 만족하는 경우 44가지",
        steps: [
          "두 변의 비가 $7:3$이고 서로소이므로 자연수 $g$에 대하여 $\\overline{\\mathrm{AB}}=7g$, $\\overline{\\mathrm{AC}}=3g$이다. 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=7:3$이므로 $\\overline{\\mathrm{BC}}=a$일 때 $\\overline{\\mathrm{BD}}=\\frac{7a}{10}$, $\\overline{\\mathrm{DC}}=\\frac{3a}{10}$이다.",
          "$7$과 $10$, $3$과 $10$이 서로소이므로 $a$는 $10$의 배수이다. 자연수 $m$에 대하여 $a=10m$이고 $\\overline{\\mathrm{BD}}=7m$, $\\overline{\\mathrm{DC}}=3m$이다.",
          "$\\mathrm{E}$는 $\\mathrm{C}$ 너머에 있으므로 $\\overline{\\mathrm{BE}}=\\overline{\\mathrm{CE}}+10m$이다. 비 $7:3$에서 $3(\\overline{\\mathrm{CE}}+10m)=7\\overline{\\mathrm{CE}}$이므로 $\\overline{\\mathrm{CE}}=\\frac{30m}{4}=\\frac{15m}{2}$이다. 이 값이 자연수이려면 $m$이 짝수여야 한다.",
          "삼각형의 조건에서 $4g<10m<10g$이므로 $m<g<\\frac{5m}{2}$이다. $m=2$이면 $2<g<5$이므로 $g=3$, $g=4$가 가능하고 최솟값은 $g=3$이다.",
          "둘레는 $7g+3g+10m=10(g+m)$이다. $m\\ge2$이고 $g\\ge m+1$이므로 $m=2$, $g=3$일 때 $10\\times5=50$으로 가장 작다. $m\\ge4$이면 $g\\ge5$이어서 둘레가 $10\\times9=90$ 이상이므로 $50$보다 작은 둘레는 없다.",
          "검산하면 세 변은 $21$, $9$, $20$이고 $21-9=12<20<30$이다. $\\overline{\\mathrm{BD}}=14$, $\\overline{\\mathrm{DC}}=6$이므로 $14:6=7:3$이고, $\\overline{\\mathrm{CE}}=15$, $\\overline{\\mathrm{BE}}=35$이므로 $35:15=7:3$이다. $m=1$이면 $\\overline{\\mathrm{CE}}=\\frac{15}{2}$가 되어 제외된다. 둘레는 $21+9+20=50$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AB}}=7g$, $\\overline{\\mathrm{AC}}=3g$와 $\\overline{\\mathrm{BD}}=\\frac{7a}{10}$, $\\overline{\\mathrm{DC}}=\\frac{3a}{10}$에서 $a=10m$을 서로소를 근거로 얻으면 만점이다.",
            partial:
              "$\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{DC}}$의 식만 세우고 $a$가 $10$의 배수인 이유를 쓰지 못하면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{BD}}=7x$, $\\overline{\\mathrm{DC}}=3x$로 놓고 $a=10x$를 쓰는 풀이도 허용한다.",
            error:
              "$\\overline{\\mathrm{BC}}$를 $7$이나 $3$의 배수로 잘못 잡는다.",
          },
          {
            full: "$\\mathrm{E}$의 위치와 $\\overline{\\mathrm{CE}}=\\frac{15m}{2}$를 구하고 $m$이 짝수여야 함을 결론지으면 만점이다.",
            partial:
              "$\\overline{\\mathrm{CE}}$의 식은 맞지만 $m$이 짝수라는 조건을 빠뜨리면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{CE}}=y$로 놓고 $(y+10m):y=7:3$을 푸는 풀이도 허용한다.",
            error:
              "비의 차를 $10$으로 잡거나 $\\overline{\\mathrm{CE}}=\\frac{3a}{10}$로 계산한다.",
          },
          {
            full: "$m<g<\\frac{5m}{2}$를 얻고 $m=2$, $g=3$에서 $10(g+m)\\ge50$을 보이고 $m\\ge4$인 경우와 비교해 최소성을 증명하면 만점이다.",
            partial:
              "삼각형 조건과 둘레 중 하나만 사용했거나 $m=1$을 제외한 이유가 없으면 부분점수이다.",
            alternative:
              "$m=2$에서 $g=3$, $g=4$의 둘레 $50$, $60$을 직접 비교하는 풀이도 허용한다.",
            error:
              "$m=1$을 택해 둘레를 구하거나 $g=m$을 허용해 삼각형 조건의 부등호를 놓친다.",
          },
        ],
      },
      {
        values: [7, 1],
        answer: ["104"],
        branch: "조건을 만족하는 경우 10가지",
        steps: [
          "두 변의 비가 $7:1$이므로 자연수 $g$에 대하여 $\\overline{\\mathrm{AB}}=7g$, $\\overline{\\mathrm{AC}}=g$이다. 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=7:1$이므로 $\\overline{\\mathrm{BC}}=a$일 때 $\\overline{\\mathrm{BD}}=\\frac{7a}{8}$, $\\overline{\\mathrm{DC}}=\\frac{a}{8}$이다.",
          "$\\overline{\\mathrm{DC}}$가 자연수이려면 $a$가 $8$의 배수여야 하므로 자연수 $m$에 대하여 $a=8m$이고 $\\overline{\\mathrm{BD}}=7m$, $\\overline{\\mathrm{DC}}=m$이다.",
          "$\\mathrm{E}$는 $\\mathrm{C}$ 너머에 있으므로 $\\overline{\\mathrm{BE}}=\\overline{\\mathrm{CE}}+8m$이다. 비 $7:1$에서 $7\\overline{\\mathrm{CE}}=\\overline{\\mathrm{CE}}+8m$이므로 $\\overline{\\mathrm{CE}}=\\frac{8m}{6}=\\frac{4m}{3}$이다. 이 값이 자연수이려면 $m$이 $3$의 배수여야 한다.",
          "삼각형의 조건에서 $6g<8m<8g$이므로 $m<g<\\frac{4m}{3}$이다. $m=3$이면 $3<g<4$이므로 자연수 $g$가 없어 제외된다. $m=6$이면 $6<g<8$이므로 $g=7$이 가능하다.",
          "둘레는 $7g+g+8m=8(g+m)$이다. 가능한 가장 작은 $m=6$, $g=7$에서 $8\\times13=104$이다. $m=9$이면 $9<g<12$이므로 $g\\ge10$이고 둘레가 $8\\times19=152$ 이상이어서 $104$보다 작은 둘레는 없다.",
          "검산하면 세 변은 $49$, $7$, $48$이고 $49-7=42<48<56$이다. $\\overline{\\mathrm{BD}}=42$, $\\overline{\\mathrm{DC}}=6$이므로 $42:6=7:1$이고, $\\overline{\\mathrm{CE}}=8$, $\\overline{\\mathrm{BE}}=56$이므로 $56:8=7:1$이다. 둘레는 $49+7+48=104$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{AB}}=7g$, $\\overline{\\mathrm{AC}}=g$와 $\\overline{\\mathrm{BD}}=\\frac{7a}{8}$, $\\overline{\\mathrm{DC}}=\\frac{a}{8}$에서 $a=8m$을 근거와 함께 얻으면 만점이다.",
            partial:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=7:1$만 쓰고 $a$가 $8$의 배수임을 설명하지 못하면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{DC}}=x$, $\\overline{\\mathrm{BD}}=7x$로 놓고 $a=8x$를 쓰는 풀이도 허용한다.",
            error:
              "$a$를 $7$의 배수로 잡거나 $\\overline{\\mathrm{DC}}$의 자연수 조건을 확인하지 않는다.",
          },
          {
            full: "$\\mathrm{E}$의 위치와 $\\overline{\\mathrm{CE}}=\\frac{4m}{3}$를 구하고 $m$이 $3$의 배수임을 결론지으면 만점이다.",
            partial:
              "$\\overline{\\mathrm{CE}}=\\frac{8m}{6}$까지 구했으나 약분 후 배수 조건을 잘못 정하면 부분점수이다.",
            alternative:
              "$\\overline{\\mathrm{CE}}=y$로 놓고 $(y+8m):y=7:1$을 푸는 풀이도 허용한다.",
            error:
              "$\\frac{8m}{6}$에서 분모 $6$의 배수를 $m$에 요구해 $m$이 $6$의 배수라고 한다.",
          },
          {
            full: "$m<g<\\frac{4m}{3}$를 얻고 $m=3$이 제외되는 이유를 보인 뒤 $m=6$, $g=7$에서 $8(g+m)\\ge104$를 증명하면 만점이다.",
            partial:
              "배수 조건만으로 $m=3$을 택했거나, 삼각형 조건과 둘레 하한 중 하나만 쓰면 부분점수이다.",
            alternative:
              "$m=3$, $m=6$, $m=9$를 직접 비교해 최솟값을 정하는 풀이도 허용한다.",
            error:
              "$m=3$, $g=4$를 택하면 $\\overline{\\mathrm{AB}}=28$, $\\overline{\\mathrm{AC}}=4$, $\\overline{\\mathrm{BC}}=24$가 되어 $28-4=24$로 삼각형이 성립하지 않는데도 둘레 $56$이라고 답한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j20704-formula-8d5e64068375",
    grade: "중2",
    section: "삼각형의 두 변의 중점을 연결한 선분",
    difficulty: "심화중",
    title: "사다리꼴 중점연결선이 대각선에 의해 나뉜 조각 길이로 윗변 복원하기",
    insight:
      "공식 하나로 끝나지 않는다. 먼저 $\\overline{\\mathrm{MN}}\\parallel\\overline{\\mathrm{AD}}$에서 네 삼각형에 중점연결정리를 각각 적용해 $\\overline{\\mathrm{MP}},\\overline{\\mathrm{MQ}},\\overline{\\mathrm{QN}}$을 얻어야 한다. 다음으로 점의 순서 조건을 두 밑변의 대소 관계로 바꿔야 하고, 이 대소 관계가 경우 하나를 실제로 탈락시킨다. 마지막으로 길이가 주어진 조각이 끝 조각인지 가운데 조각인지 완전하게 나누고, 두 경우가 같은 값을 주는 경계도 판정해야 한다. 판본에 따라 답이 둘이거나, 한 경우가 대소 조건으로 탈락하거나, 두 경우가 일치한다.",
    prerequisites: ["m1-02-02-c5", "m1-03-06-c4"],
    template:
      "사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이고 $\\overline{\\mathrm{AD}}\\neq\\overline{\\mathrm{BC}}$이다. 두 변 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{DC}}$의 중점을 각각 $\\mathrm{M}$, $\\mathrm{N}$이라 하고, $\\overline{\\mathrm{MN}}$이 두 대각선 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{AC}}$와 만나는 점을 각각 $\\mathrm{P}$, $\\mathrm{Q}$라 한다. $\\overline{\\mathrm{MN}}=[[p]]$이고, 점 $\\mathrm{P}$는 점 $\\mathrm{Q}$보다 점 $\\mathrm{M}$에 더 가깝다. 두 점 $\\mathrm{P}$, $\\mathrm{Q}$가 $\\overline{\\mathrm{MN}}$을 세 부분으로 나눌 때, 세 부분 중 길이가 $[[q]]$인 것이 적어도 하나 있다. 이때 가능한 $\\overline{\\mathrm{AD}}$의 길이를 모두 구하고, 그 밖의 값은 불가능한 까닭을 설명하시오.",
    parameters: ["p", "q"],
    domains: [
      {
        name: "a",
        low: ["int", "1"],
        high: [
          "arithmetic",
          "-",
          ["arithmetic", "*", ["int", "2"], ["var", "p"]],
          ["int", "1"],
        ],
      },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "a"],
          [
            "arithmetic",
            "-",
            ["arithmetic", "*", ["int", "2"], ["var", "p"]],
            ["var", "a"],
          ],
        ],
      ],
      [
        "or",
        [
          [
            "compare",
            ["=="],
            [
              ["var", "a"],
              ["arithmetic", "*", ["int", "2"], ["var", "q"]],
            ],
          ],
          [
            "compare",
            ["=="],
            [
              ["arithmetic", "-", ["var", "p"], ["var", "a"]],
              ["var", "q"],
            ],
          ],
        ],
      ],
    ],
    score: ["var", "a"],
    reduction: "values",
    editions: [
      {
        values: [10, 3],
        answer: ["6", "7"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{BC}}=b$라 한다. 삼각형 $\\mathrm{ABD}$에서 $\\mathrm{M}$을 지나 $\\overline{\\mathrm{AD}}$에 평행한 직선은 $\\overline{\\mathrm{BD}}$의 중점 $\\mathrm{P}$를 지나므로 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$이다.",
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 이 직선은 $\\overline{\\mathrm{BC}}$와도 평행하다. 삼각형 $\\mathrm{ABC}$에서 이 직선은 $\\overline{\\mathrm{AC}}$의 중점 $\\mathrm{Q}$를 지나고 $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$이다. 삼각형 $\\mathrm{ACD}$에서 $\\mathrm{Q}$는 $\\overline{\\mathrm{AC}}$의 중점, $\\mathrm{N}$은 $\\overline{\\mathrm{CD}}$의 중점이므로 $\\overline{\\mathrm{QN}}\\parallel\\overline{\\mathrm{AD}}$이고 $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$이다. 평행선의 유일성에 따라 $\\mathrm{M}$, $\\mathrm{P}$, $\\mathrm{Q}$, $\\mathrm{N}$은 한 직선 위에 있고 $\\overline{\\mathrm{MN}}=\\overline{\\mathrm{MQ}}+\\overline{\\mathrm{QN}}=\\dfrac{a+b}{2}$이다.",
          "$\\overline{\\mathrm{MN}}=10$이므로 $\\dfrac{a+b}{2}=10$, 곧 $a+b=20$이다. $\\mathrm{P}$가 $\\mathrm{Q}$보다 $\\mathrm{M}$에 가까우면 $\\overline{\\mathrm{MP}}<\\overline{\\mathrm{MQ}}$이므로 $a<b$이다. $b=20-a$를 대입하면 $a<20-a$이므로 $a<10$이다.",
          "점은 $\\mathrm{M}$, $\\mathrm{P}$, $\\mathrm{Q}$, $\\mathrm{N}$ 순서이고 세 부분은 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{PQ}}=\\overline{\\mathrm{MQ}}-\\overline{\\mathrm{MP}}=\\dfrac{b-a}{2}=\\dfrac{20-2a}{2}=10-a$, $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$이다. 길이가 $3$인 부분은 양 끝 조각이거나 가운데 조각이다. 끝 조각이면 $\\dfrac{a}{2}=3$에서 $a=6$이고, 가운데 조각이면 $10-a=3$에서 $a=7$이다. 두 값 모두 $a<10$을 만족한다.",
          "검산한다. $a=6$이면 $b=14$이고 세 부분은 $3$, $4$, $3$이며 합은 $3+4+3=10$이다. $a=7$이면 $b=13$이고 세 부분은 $\\dfrac{7}{2}$, $3$, $\\dfrac{7}{2}$이며 합은 $\\dfrac{7}{2}+3+\\dfrac{7}{2}=10$이다. 두 경우 모두 $a<b$이므로 $\\mathrm{P}$가 $\\mathrm{M}$에 더 가깝다는 조건이 성립한다.",
          "따라서 가능한 $\\overline{\\mathrm{AD}}$의 길이는 $6$과 $7$이다. 세 부분의 길이는 $\\dfrac{a}{2}$와 $10-a$ 두 종류뿐이고 두 경우를 모두 풀었으므로 그 밖의 $a$에서는 길이가 $3$인 부분이 생기지 않는다.",
        ],
        methods: [
          {
            full: "$2$점: 세 삼각형 $\\mathrm{ABD}$, $\\mathrm{ABC}$, $\\mathrm{ACD}$에 중점연결정리를 쓰고 평행 조건으로 네 점이 한 직선 위에 있음을 밝혀 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$, $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$와 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 모두 얻는다.",
            partial:
              "$1$점: $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$만 쓰거나 조각 길이 일부만 근거와 함께 구한다.",
            alternative:
              "$\\overline{\\mathrm{AN}}$을 연장해 $\\overline{\\mathrm{BC}}$의 연장선과 만나는 점을 $\\mathrm{E}$라 하고 $\\triangle\\mathrm{AND}\\equiv\\triangle\\mathrm{ENC}$로 $\\overline{\\mathrm{BE}}=a+b$를 얻은 뒤 삼각형 $\\mathrm{ABE}$의 중점연결정리로 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 보이는 풀이도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{MP}}$를 $\\dfrac{b}{2}$로 바꿔 쓰거나 $\\overline{\\mathrm{MN}}=a+b$로 쓰는 오류이다.",
          },
          {
            full: "$2$점: $a<b$와 $a+b=20$에서 $a<10$을 얻고, 세 부분을 $\\dfrac{a}{2}$, $10-a$, $\\dfrac{a}{2}$로 바르게 정리한다.",
            partial:
              "$1$점: $a<b$를 얻었으나 가운데 조각을 정리하지 못했거나, 조각은 정리했으나 $a<10$의 근거가 없다.",
            alternative:
              "$a$ 대신 $\\overline{\\mathrm{MP}}=x$로 놓고 $x<5$와 가운데 조각 $10-2x$로 정리해도 같은 점수를 준다.",
            error:
              "부등호 방향을 거꾸로 하여 $a>b$로 쓰거나, 가운데 조각을 $\\dfrac{20-2a}{2}$에서 $20-a$로 잘못 계산한다.",
          },
          {
            full: "$2$점: 길이 $3$인 부분이 끝 조각이거나 가운데 조각임을 나누어 $a=6$과 $a=7$을 얻고 각각 $a<10$으로 확인한다.",
            partial:
              "$1$점: 두 경우 중 한 경우만 풀었거나 두 경우를 풀고도 범위 확인이 없다.",
            alternative:
              "가운데 조각 $10-a$와 끝 조각 $\\dfrac{a}{2}$를 모두 $3$과 비교하는 표나 수직선 해석도 허용한다.",
            error:
              "끝 조각을 $a=3$으로 두거나 가운데 조각을 $\\dfrac{b-a}{2}=3$에서 $b$를 넣지 못하고 멈춘다.",
          },
        ],
      },
      {
        values: [10, 6],
        answer: ["4"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{BC}}=b$라 한다. 삼각형 $\\mathrm{ABD}$에서 $\\mathrm{M}$을 지나 $\\overline{\\mathrm{AD}}$에 평행한 직선은 $\\overline{\\mathrm{BD}}$의 중점 $\\mathrm{P}$를 지나므로 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$이다.",
          "이 직선은 $\\overline{\\mathrm{BC}}$와도 평행하므로 삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AC}}$의 중점 $\\mathrm{Q}$를 지나고 $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$이다. 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$이고, 네 점이 한 직선 위에 있으므로 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$이다.",
          "$\\overline{\\mathrm{MN}}=10$이므로 $a+b=20$이다. $\\mathrm{P}$가 $\\mathrm{Q}$보다 $\\mathrm{M}$에 가까우므로 $\\dfrac{a}{2}<\\dfrac{b}{2}$, 곧 $a<b$이다. $b=20-a$를 대입하면 $a<10$이다. 세 부분은 $\\dfrac{a}{2}$, $\\dfrac{b-a}{2}=10-a$, $\\dfrac{a}{2}$이다.",
          "길이 $6$인 부분이 끝 조각이면 $\\dfrac{a}{2}=6$에서 $a=12$이다. 그러나 이 값은 $a<10$에 어긋난다. 이때 $b=8$이므로 $\\overline{\\mathrm{MP}}=6$, $\\overline{\\mathrm{MQ}}=4$가 되어 $\\mathrm{Q}$가 $\\mathrm{M}$에 더 가까워지고, 가운데 조각도 $10-12=-2$로 음수가 되어 성립할 수 없다.",
          "가운데 조각이면 $10-a=6$에서 $a=4$이고 $b=16$이다. 검산하면 세 부분은 $2$, $6$, $2$이고 합은 $2+6+2=10$이며 $a<b$이므로 조건을 모두 만족한다.",
          "따라서 가능한 $\\overline{\\mathrm{AD}}$의 길이는 $4$ 하나뿐이다. 끝 조각에서 나온 $12$는 점의 순서 조건에 어긋나 탈락하므로 그 밖의 값은 불가능하다.",
        ],
        methods: [
          {
            full: "$2$점: 세 삼각형의 중점연결정리와 평행 조건으로 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$, $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 근거와 함께 얻는다.",
            partial:
              "$1$점: 조각 길이 일부나 $\\overline{\\mathrm{MN}}$의 식만 근거와 함께 얻는다.",
            alternative:
              "$\\overline{\\mathrm{AN}}$을 연장해 합동인 삼각형을 만들고 삼각형 $\\mathrm{ABE}$에서 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 보이는 풀이도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{QN}}$을 $\\dfrac{b}{2}$로 쓰거나 네 점이 한 직선 위에 있는 근거 없이 $\\overline{\\mathrm{MN}}$을 더한다.",
          },
          {
            full: "$2$점: $a<b$, $a+b=20$에서 $a<10$을 얻고 세 부분을 $\\dfrac{a}{2}$, $10-a$, $\\dfrac{a}{2}$로 정리한다.",
            partial:
              "$1$점: $a<b$만 얻었거나 조각 식만 정리하고 $a<10$이 빠진다.",
            alternative:
              "$\\overline{\\mathrm{MP}}=x$로 놓고 $0<x<5$와 가운데 조각 $10-2x$로 정리해도 같은 점수를 준다.",
            error: "$a>b$로 쓰거나 가운데 조각을 $20-a$로 계산한다.",
          },
          {
            full: "$2$점: 끝 조각 후보 $a=12$를 $a<10$ 또는 점의 순서 조건으로 탈락시키고 가운데 조각에서 $a=4$를 얻어 확인한다.",
            partial:
              "$1$점: $a=4$만 얻고 $a=12$를 다루지 않았거나, $a=12$를 탈락시켰으나 $a=4$ 확인이 없다.",
            alternative:
              "$a=12$이면 가운데 조각이 음수가 된다는 이유로 탈락시켜도 인정한다.",
            error: "$a=12$를 걸러내지 않고 답을 $4$와 $12$로 쓴다.",
          },
        ],
      },
      {
        values: [12, 4],
        answer: ["8"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{BC}}=b$라 한다. 삼각형 $\\mathrm{ABD}$에서 $\\mathrm{M}$이 $\\overline{\\mathrm{AB}}$의 중점이고 $\\overline{\\mathrm{MP}}\\parallel\\overline{\\mathrm{AD}}$이므로 $\\mathrm{P}$는 $\\overline{\\mathrm{BD}}$의 중점이고 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$이다.",
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 삼각형 $\\mathrm{ABC}$에서 같은 직선이 $\\overline{\\mathrm{AC}}$의 중점 $\\mathrm{Q}$를 지나고 $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$이다. 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$이다. 네 점이 한 직선 위에 있으므로 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$이다.",
          "$\\overline{\\mathrm{MN}}=12$이므로 $a+b=24$이다. $\\mathrm{P}$가 $\\mathrm{Q}$보다 $\\mathrm{M}$에 가까우면 $a<b$이고, $b=24-a$를 대입하면 $a<12$이다. 세 부분은 $\\dfrac{a}{2}$, $\\dfrac{b-a}{2}=12-a$, $\\dfrac{a}{2}$이다.",
          "길이 $4$인 부분이 끝 조각이면 $\\dfrac{a}{2}=4$에서 $a=8$이다. 가운데 조각이면 $12-a=4$에서 역시 $a=8$이다. 두 경우가 같은 값으로 겹치므로 후보는 하나뿐이다. $8<12$이므로 범위 조건도 만족한다.",
          "검산한다. $a=8$이면 $b=16$이고 세 부분은 $4$, $4$, $4$이며 합은 $4+4+4=12$이다. $a<b$이므로 $\\mathrm{P}$가 $\\mathrm{Q}$보다 $\\mathrm{M}$에 가까운 조건도 성립한다.",
          "따라서 가능한 $\\overline{\\mathrm{AD}}$의 길이는 $8$ 하나뿐이다. 길이 $4$인 부분이 생길 수 있는 경우는 끝 조각과 가운데 조각 둘뿐이고 둘 다 같은 값을 주므로 그 밖의 값은 불가능하다.",
        ],
        methods: [
          {
            full: "$2$점: 세 삼각형의 중점연결정리와 평행 조건으로 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$, $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 얻는다.",
            partial:
              "$1$점: 일부 조각 길이나 $\\overline{\\mathrm{MN}}$의 식만 근거와 함께 얻는다.",
            alternative:
              "$\\overline{\\mathrm{AN}}$을 연장해 $\\overline{\\mathrm{BC}}$의 연장선과 만나는 점을 이용한 합동 풀이로 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 보여도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{MP}}=\\dfrac{b}{2}$로 혼동하거나 $\\overline{\\mathrm{MN}}=a+b$로 쓴다.",
          },
          {
            full: "$2$점: $a+b=24$, $a<b$에서 $a<12$를 얻고 세 부분을 $\\dfrac{a}{2}$, $12-a$, $\\dfrac{a}{2}$로 정리한다.",
            partial:
              "$1$점: $a<b$만 얻었거나 조각 식만 정리하고 $a<12$가 빠진다.",
            alternative:
              "$\\overline{\\mathrm{MP}}=x$로 놓고 $0<x<6$과 가운데 조각 $12-2x$로 정리해도 인정한다.",
            error: "$a+b=12$로 쓰거나 가운데 조각을 $24-a$로 계산한다.",
          },
          {
            full: "$2$점: 끝 조각과 가운데 조각의 두 경우가 모두 $a=8$을 주어 후보가 하나로 겹침을 밝히고 $a<12$를 확인한다.",
            partial:
              "$1$점: 한 경우만 풀었거나 두 경우를 풀었으나 겹침 판단과 확인이 없다.",
            alternative:
              "세 부분이 $4$, $4$, $4$로 같아지는 경우임을 직접 보여 $a=8$을 확인해도 인정한다.",
            error: "두 경우를 서로 다른 해로 착각하여 답을 두 개로 쓴다.",
          },
        ],
      },
      {
        values: [15, 4],
        answer: ["8", "11"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{BC}}=b$라 한다. 삼각형 $\\mathrm{ABD}$에서 $\\mathrm{M}$을 지나 $\\overline{\\mathrm{AD}}$에 평행한 직선은 $\\overline{\\mathrm{BD}}$의 중점 $\\mathrm{P}$를 지나므로 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$이다.",
          "이 직선은 $\\overline{\\mathrm{BC}}$와도 평행하므로 삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AC}}$의 중점 $\\mathrm{Q}$를 지나고 $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$이다. 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$이고, 네 점이 한 직선 위에 있으므로 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$이다.",
          "$\\overline{\\mathrm{MN}}=15$이므로 $a+b=30$이다. $\\mathrm{P}$가 $\\mathrm{Q}$보다 $\\mathrm{M}$에 가까우면 $a<b$이고, $b=30-a$를 대입하면 $a<15$이다. 세 부분은 $\\dfrac{a}{2}$, $\\dfrac{b-a}{2}=\\dfrac{30-2a}{2}=15-a$, $\\dfrac{a}{2}$이다.",
          "길이 $4$인 부분이 끝 조각이면 $\\dfrac{a}{2}=4$에서 $a=8$이고 $b=22$이다. 가운데 조각이면 $15-a=4$에서 $a=11$이고 $b=19$이다. 두 값 모두 $a<15$를 만족한다.",
          "검산한다. $a=8$이면 세 부분은 $4$, $7$, $4$이고 합은 $4+7+4=15$이다. $a=11$이면 세 부분은 $\\dfrac{11}{2}$, $4$, $\\dfrac{11}{2}$이고 합은 $\\dfrac{11}{2}+4+\\dfrac{11}{2}=15$이다. 두 경우 모두 $a<b$이므로 점의 순서 조건이 성립한다.",
          "따라서 가능한 $\\overline{\\mathrm{AD}}$의 길이는 $8$과 $11$이다. 세 부분의 길이는 $\\dfrac{a}{2}$와 $15-a$ 두 종류뿐이고 두 경우를 모두 풀었으므로 그 밖의 값에서는 길이가 $4$인 부분이 생기지 않는다.",
        ],
        methods: [
          {
            full: "$2$점: 세 삼각형의 중점연결정리와 평행 조건으로 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MQ}}=\\dfrac{b}{2}$, $\\overline{\\mathrm{QN}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 얻는다.",
            partial:
              "$1$점: 일부 조각 길이나 $\\overline{\\mathrm{MN}}$의 식만 근거와 함께 얻는다.",
            alternative:
              "$\\overline{\\mathrm{AN}}$을 연장해 $\\triangle\\mathrm{AND}\\equiv\\triangle\\mathrm{ENC}$를 이용하고 삼각형 $\\mathrm{ABE}$에서 중점연결정리를 쓰는 풀이도 $2$점이다.",
            error:
              "$\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 $15$와 연결하며 $a+b=15$로 쓴다.",
          },
          {
            full: "$2$점: $a+b=30$, $a<b$에서 $a<15$를 얻고 세 부분을 $\\dfrac{a}{2}$, $15-a$, $\\dfrac{a}{2}$로 정리한다.",
            partial:
              "$1$점: $a<b$만 얻었거나 조각 식만 정리하고 $a<15$가 빠진다.",
            alternative:
              "$\\overline{\\mathrm{MP}}=x$로 놓고 $0<x<\\dfrac{15}{2}$와 가운데 조각 $15-2x$로 정리해도 인정한다.",
            error: "가운데 조각을 $30-a$로 계산하거나 $a>b$로 쓴다.",
          },
          {
            full: "$2$점: 끝 조각에서 $a=8$, 가운데 조각에서 $a=11$을 얻고 각각 $a<15$를 확인하여 두 경우가 전부임을 밝힌다.",
            partial:
              "$1$점: 두 경우 중 하나만 풀었거나 두 값을 구하고 범위 확인이 없다.",
            alternative:
              "수직선에 세 조각을 그려 길이 $4$가 놓일 수 있는 위치를 나누는 풀이도 인정한다.",
            error:
              "가운데 조각 방정식에서 $15-a=4$를 $a=-11$로 계산하거나 한 경우를 빠뜨린다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j20706-formula-8127d3435f0c",
    grade: "중2",
    section: "닮은 도형의 넓이의 비와 부피의 비",
    difficulty: "심화중",
    title: "겉넓이의 합과 부피의 합으로 닮음비를 역추론하기",
    insight:
      "겉넓이 조건과 부피 조건은 서로 독립인 두 약수 조건이 되고, 어느 한 조건만 쓰면 다른 닮음비 후보가 남는다. 자연수 조건을 약수 조건으로 바꿀 때 최대공약수를 이용한 서로소 논증이 필요하고, $b$의 상한을 근거로 후보가 전부임을 보이는 완전성 단계가 들어 있다. 판본에 따라 답이 하나인 경우와 둘인 경우가 모두 나온다.",
    prerequisites: ["m1-01-03-c2", "m1-03-06-c4"],
    template:
      "서로 닮은 두 입체도형 가, 나가 있고, 나는 가보다 크다. 가와 나의 닮음비를 가장 간단한 자연수의 비로 나타내면 $a:b$이다. 가와 나의 겉넓이는 모두 자연수이고 그 합은 $[[p]]\\,\\mathrm{cm}^2$이다. 가와 나의 부피도 모두 자연수이고 그 합은 $[[q]]\\,\\mathrm{cm}^3$이다. 나의 부피가 될 수 있는 값을 모두 구하시오. 단, 닮음비 $a:b$로 가능한 경우가 그것뿐인 이유를 함께 설명하시오.",
    parameters: ["p", "q"],
    domains: [
      { name: "b", low: ["int", "2"], high: ["int", "30"] },
      {
        name: "a",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "b"], ["int", "1"]],
      },
    ],
    conditions: [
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
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["var", "p"],
            [
              "arithmetic",
              "+",
              ["arithmetic", "**", ["var", "a"], ["int", "2"]],
              ["arithmetic", "**", ["var", "b"], ["int", "2"]],
            ],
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
            ["var", "q"],
            [
              "arithmetic",
              "+",
              ["arithmetic", "**", ["var", "a"], ["int", "3"]],
              ["arithmetic", "**", ["var", "b"], ["int", "3"]],
            ],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "/",
      [
        "arithmetic",
        "*",
        ["var", "q"],
        ["arithmetic", "**", ["var", "b"], ["int", "3"]],
      ],
      [
        "arithmetic",
        "+",
        ["arithmetic", "**", ["var", "a"], ["int", "3"]],
        ["arithmetic", "**", ["var", "b"], ["int", "3"]],
      ],
    ],
    reduction: "values",
    editions: [
      {
        values: [26, 252],
        answer: ["250"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "닮음비가 $a:b$이므로 겉넓이의 비는 $a^2:b^2$, 부피의 비는 $a^3:b^3$이다. 나가 가보다 크므로 $a<b$이고, $a$와 $b$는 서로소인 자연수이다. 겉넓이를 $a^2k$, $b^2k$로 쓰면 $(a^2+b^2)k=26$이므로 $k=\\frac{26}{a^2+b^2}$이다. 같은 방법으로 부피는 $\\frac{252a^3}{a^3+b^3}$, $\\frac{252b^3}{a^3+b^3}$이다.",
          "$a$와 $b$가 서로소이면 $a^2+b^2$과 $a^2$의 최대공약수는 $a^2$과 $b^2$의 최대공약수와 같아 $1$이다. 그래서 $\\frac{26a^2}{a^2+b^2}$이 자연수이려면 $a^2+b^2$이 $26$의 약수여야 한다. 반대로 $a^2+b^2$이 $26$의 약수이면 두 겉넓이가 모두 자연수가 되므로 두 조건은 서로 같다. 부피도 같은 이유로 $a^3+b^3$이 $252$의 약수인 조건과 같다.",
          "$26$의 약수는 $1,2,13,26$이다. $a<b$이면 $a^2+b^2\\ge 5$이므로 $13$ 또는 $26$만 가능하다. $13=2^2+3^2$이고 $26=1^2+5^2$이며 다른 표현은 없다. 겉넓이 조건으로 남는 닮음비는 $2:3$과 $1:5$이다.",
          "$2:3$이면 $a^3+b^3=8+27=35$이고 $252=35\\times 7+7$이므로 $252$의 약수가 아니다. $1:5$이면 $a^3+b^3=1+125=126$이고 $252=126\\times 2$이므로 약수이다. 따라서 부피 조건까지 쓰면 닮음비는 $1:5$ 하나로 정해진다. 겉넓이 조건만으로는 두 후보가 남고, 부피 조건이 $2:3$을 제거한다.",
          "닮음비가 $1:5$이면 $k=\\frac{26}{26}=1$이므로 겉넓이는 $1\\,\\mathrm{cm}^2$, $25\\,\\mathrm{cm}^2$이다. 부피는 $252\\div 126=2$이므로 $2\\,\\mathrm{cm}^3$, $125\\times 2=250\\,\\mathrm{cm}^3$이다. 검산하면 $1+25=26$, $2+250=252$이고 $1:25$, $2:250=1:125$가 각각 $1^2:5^2$, $1^3:5^3$과 같다. 따라서 나의 부피는 $250\\,\\mathrm{cm}^3$이다.",
        ],
        methods: [
          {
            full: "$2$점: 겉넓이와 부피를 $\\frac{26a^2}{a^2+b^2}$, $\\frac{252b^3}{a^3+b^3}$ 등 합의 비례배분식으로 네 값 모두 바르게 나타낸다.",
            partial:
              "$1$점: 겉넓이의 비 $a^2:b^2$와 부피의 비 $a^3:b^3$은 썼지만 네 값의 식이 일부 빠지거나 틀렸다.",
            alternative:
              "비례상수 $k$, $m$을 두고 $(a^2+b^2)k=26$, $(a^3+b^3)m=252$를 푸는 방식도 같은 점수를 준다.",
            error:
              "겉넓이의 비를 $a:b$로 두거나 부피의 비를 $a^2:b^2$로 두어 합을 잘못 나눈다.",
          },
          {
            full: "$2$점: $\\gcd(a^2+b^2,a^2)=1$ 같은 서로소 논증으로 자연수 조건이 $a^2+b^2\\mid 26$, $a^3+b^3\\mid 252$와 필요충분임을 보인다.",
            partial:
              "$1$점: 약수 조건을 썼지만 서로소를 쓴 이유나 반대 방향 확인 중 하나가 빠졌다.",
            alternative:
              "$a^2$이 $a^2+b^2$으로 나누어진 약분 후의 분모가 $1$이 되어야 한다는 논증도 인정한다.",
            error:
              "$a$와 $b$가 서로소라는 이유 없이 $26a^2$이 $a^2+b^2$으로 나누어진다고 주장한다.",
          },
          {
            full: "$2$점: 겉넓이 후보 $2:3$, $1:5$를 구하고 부피 조건으로 $2:3$을 제거해 $1:5$와 나의 부피 $250\\,\\mathrm{cm}^3$을 구한다.",
            partial:
              "$1$점: 후보를 구했지만 $2:3$ 제거 근거나 부피 계산 중 하나가 부족하다.",
            alternative:
              "부피 조건에서 먼저 후보 $1:2$, $1:3$, $1:5$를 구한 뒤 겉넓이 조건으로 거르는 순서도 인정한다.",
            error:
              "$13$이나 $26$을 만드는 서로소 순서쌍 중 하나를 빠뜨리거나 $35$를 $252$의 약수로 착각한다.",
          },
        ],
      },
      {
        values: [50, 252],
        answer: ["224", "243"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "닮음비가 $a:b$이므로 겉넓이의 비는 $a^2:b^2$, 부피의 비는 $a^3:b^3$이고, $a<b$인 서로소 자연수이다. 겉넓이는 $\\frac{50a^2}{a^2+b^2}$, $\\frac{50b^2}{a^2+b^2}$이고, 부피는 $\\frac{252a^3}{a^3+b^3}$, $\\frac{252b^3}{a^3+b^3}$이다.",
          "$a$와 $b$가 서로소이면 $a^2+b^2$은 $a^2$, $b^2$과 각각 서로소이다. 그러므로 겉넓이가 모두 자연수일 조건은 $a^2+b^2$이 $50$의 약수인 것과 같다. 부피도 $a^3+b^3$이 $252$의 약수인 조건으로 바뀐다.",
          "$50$의 약수 $1,2,5,10,25,50$ 중 $a<b$이면 $a^2+b^2\\ge 5$이다. $5=1^2+2^2$, $10=1^2+3^2$, $25=3^2+4^2$, $50=1^2+7^2$이 서로소인 경우이다. $50=5^2+5^2$은 $a=b$이고 서로소가 아니므로 제외하고, $25=0^2+5^2$은 자연수가 아니다. 겉넓이 조건으로 $1:2$, $1:3$, $3:4$, $1:7$이 남는다.",
          "부피 조건을 확인한다. $1:2$이면 $1+8=9$이고 $252=9\\times 28$이므로 가능하다. $1:3$이면 $1+27=28$이고 $252=28\\times 9$이므로 가능하다. $3:4$이면 $27+64=91$이고 $252=91\\times 2+70$이므로 불가능하다. $1:7$이면 $1+343=344>252$이므로 불가능하다. 따라서 닮음비는 $1:2$ 또는 $1:3$이다.",
          "$1:2$이면 $k=10$이므로 겉넓이는 $10\\,\\mathrm{cm}^2$, $40\\,\\mathrm{cm}^2$이고, 부피는 $252\\div 9=28$이므로 $28\\,\\mathrm{cm}^3$, $8\\times 28=224\\,\\mathrm{cm}^3$이다. $1:3$이면 $k=5$이므로 겉넓이는 $5\\,\\mathrm{cm}^2$, $45\\,\\mathrm{cm}^2$이고, 부피는 $252\\div 28=9$이므로 $9\\,\\mathrm{cm}^3$, $27\\times 9=243\\,\\mathrm{cm}^3$이다. 두 경우 모두 $10+40=50$, $5+45=50$, $28+224=252$, $9+243=252$로 맞는다. 따라서 나의 부피는 $224\\,\\mathrm{cm}^3$ 또는 $243\\,\\mathrm{cm}^3$이다.",
        ],
        methods: [
          {
            full: "$2$점: 겉넓이와 부피를 합의 비례배분식으로 네 값 모두 바르게 나타낸다.",
            partial:
              "$1$점: 두 비는 바르게 썼으나 합 $50$, $252$를 나누는 식이 일부만 맞다.",
            alternative:
              "비례상수를 두고 $(a^2+b^2)k=50$, $(a^3+b^3)m=252$로 푸는 풀이도 인정한다.",
            error:
              "겉넓이의 합 $50$을 $a:b$로 나누거나 부피의 합에 $a^2$을 쓴다.",
          },
          {
            full: "$2$점: 서로소를 이용해 자연수 조건이 $a^2+b^2\\mid 50$, $a^3+b^3\\mid 252$와 필요충분임을 설명한다.",
            partial:
              "$1$점: 약수 조건은 썼지만 서로소를 쓰는 이유나 필요충분 확인이 빠졌다.",
            alternative:
              "약분한 분수의 분모가 $1$이어야 한다는 최대공약수 논증도 인정한다.",
            error:
              "$a^2+b^2$이 $50$의 약수이기만 하면 부피 조건도 자동으로 성립한다고 생각한다.",
          },
          {
            full: "$2$점: 겉넓이 후보 $1:2$, $1:3$, $3:4$, $1:7$을 완전하게 나열하고 부피 조건으로 $1:2$, $1:3$을 가려 $224$와 $243$을 구한다.",
            partial:
              "$1$점: 후보 나열은 맞지만 하나만 구했거나 부피 판정이 일부 틀렸다.",
            alternative:
              "부피 조건에서 $9$, $28$, $126$ 후보를 먼저 구한 뒤 겉넓이로 거르는 순서도 인정한다.",
            error:
              "$50=5^2+5^2$을 서로소 순서쌍으로 넣거나 $1:7$, $3:4$를 후보에서 빠뜨린다.",
          },
        ],
      },
      {
        values: [50, 455],
        answer: ["320"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "닮음비가 $a:b$이므로 겉넓이의 비는 $a^2:b^2$, 부피의 비는 $a^3:b^3$이며 $a<b$인 서로소 자연수이다. 겉넓이는 $\\frac{50a^2}{a^2+b^2}$, $\\frac{50b^2}{a^2+b^2}$이고, 부피는 $\\frac{455a^3}{a^3+b^3}$, $\\frac{455b^3}{a^3+b^3}$이다.",
          "$a$, $b$가 서로소이면 $\\gcd(a^2+b^2,a^2)=\\gcd(b^2,a^2)=1$이다. 따라서 겉넓이가 모두 자연수일 조건은 $a^2+b^2$이 $50$의 약수인 것과 같고, 부피가 모두 자연수일 조건은 $a^3+b^3$이 $455$의 약수인 것과 같다.",
          "$50$의 약수 중 $a^2+b^2$으로 쓸 수 있는 값은 $5,10,25,50$이고 서로소 순서쌍은 $(1,2)$, $(1,3)$, $(3,4)$, $(1,7)$이다. $(5,5)$는 $a=b$라 제외한다.",
          "부피 조건을 확인한다. $455=5\\times 7\\times 13$이다. $(1,2)$는 $9$이고 $455=9\\times 50+5$이므로 불가능하다. $(1,3)$은 $28$이고 $455=28\\times 16+7$이므로 불가능하다. $(3,4)$는 $27+64=91$이고 $455=91\\times 5$이므로 가능하다. $(1,7)$은 $344$이고 $455=344+111$이므로 불가능하다. 따라서 닮음비는 $3:4$ 하나뿐이다.",
          "$3:4$이면 $k=\\frac{50}{25}=2$이므로 겉넓이는 $9\\times 2=18\\,\\mathrm{cm}^2$, $16\\times 2=32\\,\\mathrm{cm}^2$이다. 부피는 $455\\div 91=5$이므로 $27\\times 5=135\\,\\mathrm{cm}^3$, $64\\times 5=320\\,\\mathrm{cm}^3$이다. 검산하면 $18+32=50$, $135+320=455$이다. 따라서 나의 부피는 $320\\,\\mathrm{cm}^3$이다.",
        ],
        methods: [
          {
            full: "$2$점: 합의 비례배분으로 겉넓이와 부피의 네 값을 식으로 바르게 나타낸다.",
            partial:
              "$1$점: 비는 맞지만 식 일부가 틀렸거나 도형 하나의 값만 나타냈다.",
            alternative: "비례상수 $k$, $m$을 쓴 풀이도 인정한다.",
            error: "부피의 합 $455$를 $a^2+b^2$으로 나눈다.",
          },
          {
            full: "$2$점: 서로소 논증으로 $a^2+b^2\\mid 50$, $a^3+b^3\\mid 455$가 필요충분임을 보인다.",
            partial: "$1$점: 약수 조건만 쓰고 서로소를 쓰는 이유가 없다.",
            alternative: "약분 후 분모가 $1$이어야 한다는 논증도 인정한다.",
            error:
              "$a$와 $b$가 서로소라는 조건을 쓰지 않고 $(a,b)$를 임의로 나눈다.",
          },
          {
            full: "$2$점: 겉넓이 후보를 완전하게 나열하고 부피 조건으로 $3:4$만 남음을 보여 $320$을 구한다.",
            partial:
              "$1$점: 후보는 구했지만 부피 판정이 일부 틀렸거나 최종 계산이 부족하다.",
            alternative:
              "$455$의 약수 $35$, $65$, $91$을 먼저 이용한 뒤 겉넓이 조건으로 거르는 순서도 인정한다.",
            error: "$1:3$의 $28$이나 $1:7$의 $344$를 $455$의 약수로 착각한다.",
          },
        ],
      },
      {
        values: [325, 455],
        answer: ["320", "351"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "닮음비가 $a:b$이므로 겉넓이의 비는 $a^2:b^2$, 부피의 비는 $a^3:b^3$이고, $a<b$인 서로소 자연수이다. 겉넓이는 $\\frac{325a^2}{a^2+b^2}$, $\\frac{325b^2}{a^2+b^2}$이고, 부피는 $\\frac{455a^3}{a^3+b^3}$, $\\frac{455b^3}{a^3+b^3}$이다.",
          "$a$와 $b$가 서로소이면 $a^2+b^2$은 $a^2$, $b^2$과 각각 서로소이고, $a^3+b^3$도 $a^3$, $b^3$과 각각 서로소이다. 그러므로 겉넓이가 모두 자연수일 조건은 $a^2+b^2$이 $325$의 약수인 것과 같고, 부피가 모두 자연수일 조건은 $a^3+b^3$이 $455$의 약수인 것과 같다.",
          "$325=5^2\\times 13$의 약수는 $1,5,13,25,65,325$이다. 이 중 서로소인 $a<b$의 제곱합으로 쓰이는 경우는 $5=1^2+2^2$, $13=2^2+3^2$, $25=3^2+4^2$, $65=1^2+8^2=4^2+7^2$, $325=1^2+18^2=6^2+17^2$이다. $325=10^2+15^2$은 서로소가 아니므로 제외한다.",
          "부피 조건을 확인한다. $1:2$는 $9$이고 $455=9\\times 50+5$이므로 불가능하다. $2:3$은 $35$이고 $455=35\\times 13$이므로 가능하다. $3:4$는 $91$이고 $455=91\\times 5$이므로 가능하다. $4:7$은 $407$이고 $455-407=48$이므로 불가능하다. $1:8$은 $513$, $1:18$은 $5833$, $6:17$은 $5129$로 모두 $455$보다 커서 불가능하다. 겉넓이 조건만 쓰면 여러 후보가 남고, 부피 조건으로 $2:3$과 $3:4$만 남는다.",
          "$2:3$이면 $k=\\frac{325}{13}=25$이므로 겉넓이는 $4\\times 25=100\\,\\mathrm{cm}^2$, $9\\times 25=225\\,\\mathrm{cm}^2$이고, 부피는 $455\\div 35=13$이므로 $8\\times 13=104\\,\\mathrm{cm}^3$, $27\\times 13=351\\,\\mathrm{cm}^3$이다. $3:4$이면 $k=\\frac{325}{25}=13$이므로 겉넓이는 $117\\,\\mathrm{cm}^2$, $208\\,\\mathrm{cm}^2$이고, 부피는 $455\\div 91=5$이므로 $135\\,\\mathrm{cm}^3$, $320\\,\\mathrm{cm}^3$이다. 두 경우 모두 $100+225=325$, $117+208=325$, $104+351=455$, $135+320=455$로 맞는다. 따라서 나의 부피는 $320\\,\\mathrm{cm}^3$ 또는 $351\\,\\mathrm{cm}^3$이다.",
        ],
        methods: [
          {
            full: "$2$점: 합 $325$와 $455$의 비례배분으로 겉넓이와 부피의 네 값을 바르게 나타낸다.",
            partial:
              "$1$점: 비는 맞지만 식 일부가 틀렸거나 도형 하나의 값만 나타냈다.",
            alternative:
              "비례상수 $k$, $m$을 써서 $(a^2+b^2)k=325$, $(a^3+b^3)m=455$로 푸는 풀이도 인정한다.",
            error: "겉넓이의 합과 부피의 합을 서로 바꿔 대입한다.",
          },
          {
            full: "$2$점: 서로소 논증으로 자연수 조건이 $a^2+b^2\\mid 325$, $a^3+b^3\\mid 455$와 필요충분임을 설명한다.",
            partial:
              "$1$점: 약수 조건은 썼지만 서로소를 쓴 근거나 필요충분 확인이 없다.",
            alternative: "약분 후 분모가 $1$이어야 한다는 논증도 인정한다.",
            error: "$10:15$처럼 서로소가 아닌 비를 후보에 넣는다.",
          },
          {
            full: "$2$점: 겉넓이 후보를 완전하게 나열하고 부피 조건으로 $2:3$, $3:4$만 남음을 보여 $351$과 $320$을 구한다.",
            partial: "$1$점: 후보 나열이 불완전하거나 두 답 중 하나만 구했다.",
            alternative:
              "부피 조건에서 $35$, $91$ 후보를 먼저 구한 뒤 겉넓이로 확인하는 순서도 인정한다.",
            error:
              "$4:7$의 $407$을 $455$의 약수로 보거나 $65$, $325$ 후보를 부피 조건으로 거르지 않는다.",
          },
        ],
      },
    ],
  },
];

export const m207part1Round2ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
