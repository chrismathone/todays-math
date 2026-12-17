import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-j20506-formula-86fe3abf10bb",
    grade: "중2",
    section: "평행사변형이 되는 조건",
    difficulty: "심화중",
    title: "사다리꼴 위 두 동점이 만드는 평행사변형 시각으로 속력 복원",
    insight:
      "PQCD 조건은 v+$1$이 p의 약수라는 필요조건만 준다. ABQP 조건은 P가 D에 먼저 도착하는지에 따라 시각의 식이 바뀐다. 멈춘 뒤의 식에서만 살아남는 후보가 있고, 멈춤을 무시한 식은 범위 밖의 시각을 답으로 만든다. 따라서 두 독립 조건의 결합과 경우의 완전성 판단이 모두 필요하다.",
    prerequisites: ["m1-03-06-c4", "m1-01-03-c2", "m1-02-02-c5"],
    template:
      "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$인 사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AD}}=[[p]]\\,\\mathrm{cm}$, $\\overline{\\mathrm{BC}}=[[q]]\\,\\mathrm{cm}$이다. 점 $\\mathrm{P}$는 $\\mathrm{A}$를 출발하여 $\\overline{\\mathrm{AD}}$ 위를 매초 $1\\,\\mathrm{cm}$의 속력으로 $\\mathrm{D}$까지 움직인다. 점 $\\mathrm{Q}$는 $\\mathrm{P}$와 동시에 $\\mathrm{C}$를 출발하여 $\\overline{\\mathrm{BC}}$ 위를 매초 $v\\,\\mathrm{cm}$의 속력으로 $\\mathrm{B}$까지 움직인다. 여기서 $v$는 자연수이고, 두 점은 각각 도착한 꼭짓점에서 멈춘다. 출발 후 $\\square\\mathrm{PQCD}$가 처음으로 평행사변형이 되는 시각과 $\\square\\mathrm{ABQP}$가 처음으로 평행사변형이 되는 시각은 모두 자연수 초였다. 가능한 $v$의 값을 모두 구하고, 그 이유를 설명하시오.",
    parameters: ["p", "q"],
    domains: [{ name: "v", low: ["int", "1"], high: ["var", "q"] }],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["var", "p"],
            ["arithmetic", "+", ["var", "v"], ["int", "1"]],
          ],
          ["int", "0"],
        ],
      ],
      [
        "or",
        [
          [
            "and",
            [
              [
                "compare",
                [">="],
                [
                  [
                    "arithmetic",
                    "*",
                    ["arithmetic", "+", ["var", "v"], ["int", "1"]],
                    ["var", "p"],
                  ],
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
                    ["var", "q"],
                    ["arithmetic", "+", ["var", "v"], ["int", "1"]],
                  ],
                  ["int", "0"],
                ],
              ],
            ],
          ],
          [
            "and",
            [
              [
                "compare",
                ["<"],
                [
                  [
                    "arithmetic",
                    "*",
                    ["arithmetic", "+", ["var", "v"], ["int", "1"]],
                    ["var", "p"],
                  ],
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
                    ["arithmetic", "-", ["var", "q"], ["var", "p"]],
                    ["var", "v"],
                  ],
                  ["int", "0"],
                ],
              ],
            ],
          ],
        ],
      ],
    ],
    score: ["var", "v"],
    reduction: "values",
    editions: [
      {
        values: [6, 20],
        answer: ["1", "2"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\overline{\\mathrm{PD}}\\parallel\\overline{\\mathrm{QC}}$이고 $\\overline{\\mathrm{AP}}\\parallel\\overline{\\mathrm{BQ}}$이다. 두 사각형 모두 평행한 한 쌍의 대변이 같은 방향에 놓이므로, 그 대변의 길이가 같을 때 평행사변형이 된다. 출발 후 $t$초에 두 점이 멈추기 전이라면 $\\overline{\\mathrm{AP}}=t$, $\\overline{\\mathrm{QC}}=vt$이다.",
          "$\\square\\mathrm{PQCD}$는 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}$일 때 평행사변형이므로 $6-t=vt$이고, 정리하면 $(v+1)t=6$, 곧 $t=\\dfrac{6}{v+1}$이다. $v\\ge1$이므로 $t<6$이어서 $\\mathrm{P}$는 아직 이동 중이다. 또 $\\overline{\\mathrm{QC}}=vt=\\dfrac{6v}{v+1}<6<20$이므로 $\\mathrm{Q}$도 이동 중이다. $\\overline{\\mathrm{PD}}$는 줄어들고 $\\overline{\\mathrm{QC}}$는 늘어나므로 두 길이가 같아지는 순간은 한 번뿐이다.",
          "$t$가 자연수이려면 $v+1$이 $6$의 약수이어야 한다. $v$가 자연수이므로 $v+1\\ge2$이고, $v+1\\in\\{2,3,6\\}$, 곧 $v\\in\\{1,2,5\\}$이다.",
          "$\\square\\mathrm{ABQP}$는 $\\overline{\\mathrm{AP}}=\\overline{\\mathrm{BQ}}$일 때 평행사변형이다. $\\mathrm{P}$가 이동 중이면 $t=20-vt$에서 $t=\\dfrac{20}{v+1}$이고, 이 식은 $\\dfrac{20}{v+1}\\le6$, 곧 $6(v+1)\\ge20$일 때만 쓸 수 있다. $6(v+1)<20$이면 $\\mathrm{P}$가 $6$초에 $\\mathrm{D}$에서 멈추므로 $6=20-vt$에서 $t=\\dfrac{14}{v}$이다. 이때 $vt=14<20$이어서 $\\mathrm{Q}$는 이동 중이다. $\\overline{\\mathrm{BQ}}-\\overline{\\mathrm{AP}}$는 계속 줄어들므로 이 순간도 한 번뿐이다.",
          "$v=5$이면 $6\\times6=36\\ge20$이므로 $t=\\dfrac{20}{6}=\\dfrac{10}{3}$초로 자연수가 아니어서 제외한다. $v=1$이면 $6\\times2=12<20$이므로 $t=\\dfrac{14}{1}=14$초이고, $v=2$이면 $6\\times3=18<20$이므로 $t=\\dfrac{14}{2}=7$초이며 둘 다 자연수이다. 따라서 가능한 $v$의 값은 $1$, $2$이다. 검산하면 $v=1$일 때 $3$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=3$이고 $14$초에 $\\overline{\\mathrm{AP}}=6$, $\\overline{\\mathrm{BQ}}=20-14=6$이다. $v=2$일 때 $2$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=4$이고 $7$초에 $\\overline{\\mathrm{AP}}=6$, $\\overline{\\mathrm{BQ}}=20-14=6$이다.",
        ],
        methods: [
          {
            full: "평행한 한 쌍의 대변이 같은 방향에 있으므로 길이가 같으면 평행사변형이 됨을 밝히고, $6-t=vt$에서 $t=\\dfrac{6}{v+1}$을 얻은 뒤 $v+1\\in\\{2,3,6\\}$, 곧 $v\\in\\{1,2,5\\}$까지 구하면 $2$점이다.",
            partial:
              "$6-t=vt$를 세우고 $t=\\dfrac{6}{v+1}$까지 구했으나 약수 조건으로 후보를 정리하지 못했거나 평행 관계의 근거가 빠지면 $1$점이다.",
            alternative:
              "$t$를 $1,2,3,4,5$로 직접 대입하여 $6-t=vt$를 만족하는 자연수 $v$를 찾아 $v\\in\\{1,2,5\\}$를 얻는 풀이도 허용한다. 단 $t=6$ 이상이 불가능한 이유를 써야 한다.",
            error:
              "$v+1=1$ 또는 $v=6$을 후보에 넣는다. $v+1=1$은 $v=0$이고 $v=6$이면 $t=\\dfrac{6}{7}$이 자연수가 아니다.",
          },
          {
            full: "$\\mathrm{P}$가 이동 중일 때 $t=\\dfrac{20}{v+1}$과 적용 조건 $6(v+1)\\ge20$, $\\mathrm{P}$가 멈춘 뒤의 $t=\\dfrac{14}{v}$와 그때 $\\mathrm{Q}$가 이동 중인 이유, 순간이 한 번뿐인 이유를 모두 쓰면 $2$점이다.",
            partial:
              "두 경우 중 한 경우의 식만 쓰거나, 두 식은 썼으나 적용 범위(경계 조건)가 없으면 $1$점이다.",
            alternative:
              "$\\mathrm{P}$가 멈추는 시각 $6$초에서 $\\overline{\\mathrm{AP}}$와 $\\overline{\\mathrm{BQ}}$를 비교하여 경우를 나누는 풀이도 허용한다.",
            error:
              "$v=1$, $v=2$에서도 $t=\\dfrac{20}{v+1}$을 그대로 써서 $10$초, $\\dfrac{20}{3}$초로 판정한다. 이 시각에는 $\\mathrm{P}$가 이미 멈춰 있어 $\\overline{\\mathrm{AP}}=t$가 성립하지 않는다.",
          },
          {
            full: "세 후보를 해당 경우의 식에 대입하여 $v=5$는 $\\dfrac{10}{3}$초로 제외하고 $v=1$은 $14$초, $v=2$는 $7$초로 채택하며 검산까지 바르게 쓰면 $2$점이다.",
            partial:
              "일부 후보의 판정이 빠졌거나 $\\mathrm{P}$가 멈춘 뒤의 경우를 잘못 처리하면 $1$점이다.",
            alternative:
              "$\\mathrm{P}$가 이동 중인지 멈췄는지를 시각의 크기로 비교하여 후보를 판정하는 풀이도 허용한다.",
            error:
              "$v=1$에서 $t=10$으로 자연수라 채택하고 $v=5$까지 포함해 답을 잘못 쓴다.",
          },
        ],
      },
      {
        values: [12, 20],
        answer: ["1", "3"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\overline{\\mathrm{PD}}\\parallel\\overline{\\mathrm{QC}}$이고 $\\overline{\\mathrm{AP}}\\parallel\\overline{\\mathrm{BQ}}$이다. 두 사각형은 평행한 한 쌍의 대변이 같은 방향에 놓이므로, 그 대변의 길이가 같을 때 평행사변형이 된다. 출발 후 $t$초에 멈추기 전이라면 $\\overline{\\mathrm{AP}}=t$, $\\overline{\\mathrm{QC}}=vt$이다.",
          "$\\square\\mathrm{PQCD}$에서 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}$이므로 $12-t=vt$이고, $t=\\dfrac{12}{v+1}$이다. 이 시각은 $12$초보다 이르고 $\\overline{\\mathrm{QC}}<12<20$이므로 두 점 모두 이동 중이다. $\\overline{\\mathrm{PD}}$는 줄고 $\\overline{\\mathrm{QC}}$는 늘어나므로 이 순간은 한 번뿐이다. $v+1\\ge2$이므로 $v+1\\in\\{2,3,4,6,12\\}$, 곧 $v\\in\\{1,2,3,5,11\\}$이다.",
          "$\\square\\mathrm{ABQP}$에서는 $\\overline{\\mathrm{AP}}=\\overline{\\mathrm{BQ}}$이다. $\\mathrm{P}$가 이동 중이면 $t=20-vt$에서 $t=\\dfrac{20}{v+1}$이고, 이 식은 $12(v+1)\\ge20$일 때 쓸 수 있다. $12(v+1)<20$이면 $\\mathrm{P}$가 먼저 멈추어 $20-vt=12$, 곧 $t=\\dfrac{8}{v}$이 된다. 그런데 $v\\ge1$이면 $12(v+1)\\ge24>20$이므로 모든 후보가 앞의 경우에 속하고, $\\mathrm{P}$가 멈춘 뒤에 평행사변형이 되는 경우는 없다.",
          "따라서 $t=\\dfrac{20}{v+1}$이 자연수이려면 $v+1$이 $20$의 약수이어야 한다. 앞의 후보에서 $v+1$은 $12$의 약수이므로 $12$와 $20$의 공약수여야 하고, 최대공약수 $4$의 약수 중 $2$ 이상인 $v+1\\in\\{2,4\\}$, 곧 $v\\in\\{1,3\\}$이다. 나머지 $v=2,5,11$에서는 시각이 $\\dfrac{20}{3}$, $\\dfrac{20}{6}$, $\\dfrac{20}{12}$초가 되어 자연수가 아니므로 제외한다.",
          "가능한 $v$의 값은 $1$, $3$이다. 검산하면 $v=1$일 때 $6$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=6$이고 $10$초에 $\\overline{\\mathrm{AP}}=10$, $\\overline{\\mathrm{BQ}}=20-10=10$이다. $v=3$일 때 $3$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=9$이고 $5$초에 $\\overline{\\mathrm{AP}}=5$, $\\overline{\\mathrm{BQ}}=20-15=5$이다.",
        ],
        methods: [
          {
            full: "$12-t=vt$에서 $t=\\dfrac{12}{v+1}$를 구하고 두 점이 이동 중임과 순간이 한 번뿐임을 밝힌 뒤 $v\\in\\{1,2,3,5,11\\}$을 얻으면 $2$점이다.",
            partial:
              "식 $t=\\dfrac{12}{v+1}$는 구했으나 약수 조건 처리가 불완전하거나 평행 관계의 근거가 없으면 $1$점이다.",
            alternative:
              "$t=1,2,3,4,6$을 직접 대입하여 $v$를 구하는 풀이도 허용한다. 이때 후보 $v=11$이 $t=1$에 해당함을 확인해야 한다.",
            error:
              "$12$의 약수 $12$를 $v$로 그대로 써서 $v\\in\\{1,2,3,4,6,12\\}$로 둔다. 약수 조건은 $v$가 아니라 $v+1$에 걸린다.",
          },
          {
            full: "$t=\\dfrac{20}{v+1}$과 적용 조건 $12(v+1)\\ge20$, 그리고 $\\mathrm{P}$가 멈춘 뒤의 식 $t=\\dfrac{8}{v}$이 쓰이지 않는 이유를 쓰면 $2$점이다.",
            partial:
              "$t=\\dfrac{20}{v+1}$만 쓰고 경계 조건 확인이 없으면 $1$점이다.",
            alternative:
              "$v=1$일 때 $12(v+1)=24>20$을 확인하여 $v\\ge1$ 전체에서 $\\mathrm{P}$가 이동 중임을 보이는 풀이도 허용한다.",
            error:
              "$\\mathrm{P}$가 멈춘 뒤의 식 $t=\\dfrac{8}{v}$을 후보에 적용하여 $v=1$에서 $8$초를 채택한다.",
          },
          {
            full: "두 시각이 모두 자연수일 조건을 $12$와 $20$의 공약수로 정리하여 $v+1\\in\\{2,4\\}$, 곧 $v\\in\\{1,3\\}$을 얻고, 제외된 후보의 이유와 검산까지 쓰면 $2$점이다.",
            partial:
              "후보를 하나씩 대입하여 판정했으나 일부 후보의 제외 이유가 없거나 검산이 빠지면 $1$점이다.",
            alternative:
              "다섯 후보를 모두 $\\dfrac{20}{v+1}$에 대입하여 자연수 여부를 직접 확인하는 풀이도 허용한다.",
            error:
              "$v=1$, $v=3$ 외에 $v=5$를 채택한다. $v=5$는 $\\dfrac{20}{6}$으로 자연수가 아니다.",
          },
        ],
      },
      {
        values: [10, 36],
        answer: ["1"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\overline{\\mathrm{PD}}\\parallel\\overline{\\mathrm{QC}}$이고 $\\overline{\\mathrm{AP}}\\parallel\\overline{\\mathrm{BQ}}$이다. 두 사각형은 평행한 한 쌍의 대변이 같은 방향에 놓이므로, 그 대변의 길이가 같은 순간에 평행사변형이 된다. 출발 후 $t$초에 멈추기 전이라면 $\\overline{\\mathrm{AP}}=t$, $\\overline{\\mathrm{QC}}=vt$이다.",
          "$\\square\\mathrm{PQCD}$에서 $10-t=vt$이므로 $t=\\dfrac{10}{v+1}$이다. 이 시각은 $10$초보다 이르고 $\\overline{\\mathrm{QC}}<10<36$이므로 두 점 모두 이동 중이며, 이 순간은 한 번뿐이다. $v+1\\ge2$이므로 $v+1\\in\\{2,5,10\\}$, 곧 $v\\in\\{1,4,9\\}$이다.",
          "$\\square\\mathrm{ABQP}$에서 $\\mathrm{P}$가 이동 중이면 $t=36-vt$에서 $t=\\dfrac{36}{v+1}$이다. 이 식은 $\\dfrac{36}{v+1}\\le10$, 곧 $10(v+1)\\ge36$, 즉 $v+1\\ge4$일 때만 쓸 수 있다. $v+1\\le3$이면 $\\mathrm{P}$가 $10$초에 멈추므로 $36-vt=10$에서 $t=\\dfrac{26}{v}$이고, 이때 $vt=26<36$이므로 $\\mathrm{Q}$는 이동 중이다.",
          "$v=4$이면 $10\\times5=50\\ge36$이므로 $t=\\dfrac{36}{5}$초이고, $v=9$이면 $t=\\dfrac{36}{10}$초이다. 둘 다 자연수가 아니어서 제외한다. $v=1$이면 $v+1=2<4$이므로 $\\dfrac{36}{2}=18$초는 $\\mathrm{P}$가 멈춘 뒤라 쓸 수 없고, 실제 시각은 $\\dfrac{26}{1}=26$초로 자연수이다.",
          "따라서 가능한 $v$의 값은 $1$뿐이다. 검산하면 $v=1$일 때 $5$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=5$이다. $26$초에 $\\overline{\\mathrm{AP}}=10$, $\\overline{\\mathrm{BQ}}=36-26=10$이며, $\\mathrm{Q}$는 $36$초에 멈추므로 그때까지 이동 중이다.",
        ],
        methods: [
          {
            full: "$10-t=vt$에서 $t=\\dfrac{10}{v+1}$을 구하고 평행 관계와 한 번뿐임을 밝힌 뒤 $v\\in\\{1,4,9\\}$를 얻으면 $2$점이다.",
            partial:
              "$t=\\dfrac{10}{v+1}$까지 구했으나 후보를 구하지 못했거나 평행 관계의 근거가 없으면 $1$점이다.",
            alternative:
              "$t=1,2,5$를 직접 대입하여 $v=9,4,1$을 얻는 풀이도 허용한다.",
            error:
              "$v+1=1$을 허용하여 $v=0$을 후보에 넣거나 $v=10$을 후보에 넣는다.",
          },
          {
            full: "$t=\\dfrac{36}{v+1}$과 조건 $v+1\\ge4$, $\\mathrm{P}$가 멈춘 뒤의 $t=\\dfrac{26}{v}$과 그때 $\\mathrm{Q}$가 이동 중임을 모두 쓰면 $2$점이다.",
            partial: "한 경우의 식만 쓰거나 경계 조건이 없으면 $1$점이다.",
            alternative:
              "$\\mathrm{P}$가 멈추는 $10$초 시점에 $\\overline{\\mathrm{BQ}}=36-10v$와 $\\overline{\\mathrm{AP}}=10$을 비교하여 경우를 나누는 풀이도 허용한다.",
            error:
              "$v=1$에서 $t=18$을 그대로 쓴다. $18$초에는 $\\overline{\\mathrm{AP}}=10$이고 $\\overline{\\mathrm{BQ}}=18$이므로 평행사변형이 아니다.",
          },
          {
            full: "$v=4,9$는 자연수가 아니어서 제외하고 $v=1$은 $26$초로 채택하며 검산까지 바르게 쓰면 $2$점이다.",
            partial: "일부 후보의 판정이나 검산이 빠졌으면 $1$점이다.",
            alternative:
              "세 후보를 해당 구간의 식에 각각 대입하여 판정하는 풀이도 허용한다.",
            error:
              "$v=4$에서 $\\dfrac{36}{5}$을 반올림하여 채택하거나 $v=1$을 $18$초로 계산하여 판정한다.",
          },
        ],
      },
      {
        values: [12, 40],
        answer: ["1", "2", "3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\overline{\\mathrm{PD}}\\parallel\\overline{\\mathrm{QC}}$이고 $\\overline{\\mathrm{AP}}\\parallel\\overline{\\mathrm{BQ}}$이다. 두 사각형은 평행한 한 쌍의 대변이 같은 방향에 놓이므로, 그 대변의 길이가 같을 때 평행사변형이 된다. 출발 후 $t$초에 멈추기 전이라면 $\\overline{\\mathrm{AP}}=t$, $\\overline{\\mathrm{QC}}=vt$이다.",
          "$\\square\\mathrm{PQCD}$에서 $12-t=vt$이므로 $t=\\dfrac{12}{v+1}$이다. 이 시각은 $12$초보다 이르고 $\\overline{\\mathrm{QC}}<12<40$이므로 두 점 모두 이동 중이며, 이 순간은 한 번뿐이다. $v+1\\ge2$이므로 $v+1\\in\\{2,3,4,6,12\\}$, 곧 $v\\in\\{1,2,3,5,11\\}$이다.",
          "$\\square\\mathrm{ABQP}$에서 $\\mathrm{P}$가 이동 중이면 $t=40-vt$에서 $t=\\dfrac{40}{v+1}$이고, 이 식은 $12(v+1)\\ge40$, 곧 $v+1\\ge4$일 때만 쓸 수 있다. $v+1\\le3$이면 $\\mathrm{P}$가 $12$초에 멈추므로 $40-vt=12$에서 $t=\\dfrac{28}{v}$이고, 이때 $vt=28<40$이므로 $\\mathrm{Q}$는 이동 중이다.",
          "$v+1\\ge4$인 후보는 $v=3,5,11$이다. $v=3$이면 $t=\\dfrac{40}{4}=10$초로 자연수이고, $v=5$이면 $\\dfrac{40}{6}$초, $v=11$이면 $\\dfrac{40}{12}$초로 자연수가 아니다. $v+1\\le3$인 후보는 $v=1,2$이며, $v=1$이면 $t=28$초, $v=2$이면 $t=14$초로 모두 자연수이다. 이 두 후보는 $\\mathrm{P}$가 멈춘 뒤의 식에서만 살아남는다.",
          "따라서 가능한 $v$의 값은 $1$, $2$, $3$이다. 검산하면 $v=1$일 때 $6$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=6$이고 $28$초에 $\\overline{\\mathrm{AP}}=\\overline{\\mathrm{BQ}}=12$이다. $v=2$일 때 $4$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=8$이고 $14$초에 $\\overline{\\mathrm{BQ}}=40-28=12=\\overline{\\mathrm{AP}}$이다. $v=3$일 때 $3$초에 $\\overline{\\mathrm{PD}}=\\overline{\\mathrm{QC}}=9$이고 $10$초에 $\\overline{\\mathrm{AP}}=10$, $\\overline{\\mathrm{BQ}}=40-30=10$이다.",
        ],
        methods: [
          {
            full: "$12-t=vt$에서 $t=\\dfrac{12}{v+1}$를 구하고 두 점이 이동 중임과 한 번뿐임을 밝힌 뒤 $v\\in\\{1,2,3,5,11\\}$을 얻으면 $2$점이다.",
            partial:
              "$t=\\dfrac{12}{v+1}$까지만 쓰거나 후보에 빠진 값이 있으면 $1$점이다.",
            alternative:
              "$t=1,2,3,4,6$을 직접 대입하여 $v$를 찾는 풀이도 허용한다.",
            error: "$12$의 약수를 $v$ 자체로 잘못 두거나 $v+1=1$을 허용한다.",
          },
          {
            full: "$t=\\dfrac{40}{v+1}$과 조건 $v+1\\ge4$, $\\mathrm{P}$가 멈춘 뒤의 $t=\\dfrac{28}{v}$과 그때 $\\mathrm{Q}$가 이동 중임을 모두 쓰면 $2$점이다.",
            partial: "한 경우의 식만 쓰거나 경계 조건이 없으면 $1$점이다.",
            alternative:
              "$\\mathrm{P}$가 멈추는 $12$초 시점에서 $\\overline{\\mathrm{BQ}}=40-12v$와 $\\overline{\\mathrm{AP}}=12$를 비교하여 경우를 나누는 풀이도 허용한다.",
            error:
              "$v=1,2$에서 $t=\\dfrac{40}{2}=20$, $t=\\dfrac{40}{3}$을 그대로 써서 제외한다. 이 시각에는 이미 $\\mathrm{P}$가 멈춰 있어 식이 성립하지 않는다.",
          },
          {
            full: "다섯 후보를 해당 구간의 식으로 판정하여 $v=1$, $2$, $3$을 채택하고 $v=5$, $11$을 제외하며 검산까지 쓰면 $2$점이다.",
            partial:
              "일부 후보의 판정이 빠졌거나 $\\mathrm{P}$가 멈춘 뒤의 경우를 잘못 처리하면 $1$점이다.",
            alternative:
              "각 후보에서 $12(v+1)$과 $40$의 대소를 비교한 뒤 알맞은 식에 대입하는 풀이도 허용한다.",
            error:
              "$v=3$만 답으로 쓰거나, $v=5$를 $\\dfrac{40}{6}$을 올림하여 채택한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j20508-formula-39f27bdaf205",
    grade: "중2",
    section: "등변사다리꼴, 여러 가지 사각형",
    difficulty: "심화상",
    title:
      "한 각이 60°인 등변사다리꼴의 변 길이 역추론과 변의 역할 경우 나누기",
    insight:
      "독립 조건 세 개를 결합한다. 각 조건은 $60^\\circ$ 밑각, 둘레, 특정 길이의 변이 존재한다는 것이다. 아랫변=윗변+다리를 증명하려면 평행선 보조선, 평행사변형, 등변사다리꼴의 밑각 성질, 정삼각형 판정을 연결해야 한다. 그다음 주어진 길이가 맡을 수 있는 역할을 세 경우로 완전하게 나누어야 한다. 경우마다 홀짝과 음수 배제가 다르게 작용하고, 한 판본에서는 두 경우가 같은 도형으로 겹친다. 역으로 모든 자연수 쌍이 실제 도형이 됨을 보여야 해의 전부가 확정된다.",
    prerequisites: ["m1-03-06-c4", "m1-02-01-c4"],
    template:
      "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이고 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$인 등변사다리꼴 $\\mathrm{ABCD}$에서 $\\angle \\mathrm{B}=60^\\circ$이다. 네 변의 길이는 모두 자연수이고 둘레의 길이는 $[[p]]$이며, 네 변 중 길이가 $[[m]]$인 변이 적어도 하나 있다. 가능한 $\\overline{\\mathrm{BC}}$의 길이를 모두 구하고, 그것이 전부임을 설명하시오.",
    parameters: ["p", "m"],
    domains: [
      { name: "a", low: ["int", "1"], high: ["var", "p"] },
      { name: "c", low: ["int", "1"], high: ["var", "p"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["int", "2"], ["var", "a"]],
            ["arithmetic", "*", ["int", "3"], ["var", "c"]],
          ],
          ["var", "p"],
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
              ["var", "m"],
            ],
          ],
          [
            "compare",
            ["=="],
            [
              ["var", "c"],
              ["var", "m"],
            ],
          ],
          [
            "compare",
            ["=="],
            [
              ["arithmetic", "+", ["var", "a"], ["var", "c"]],
              ["var", "m"],
            ],
          ],
        ],
      ],
    ],
    score: ["arithmetic", "+", ["var", "a"], ["var", "c"]],
    reduction: "values",
    editions: [
      {
        values: [40, 8],
        answer: ["16"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DC}}=c$라 한다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하면, $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이므로 $\\mathrm{E}$는 $\\overline{\\mathrm{BC}}$ 위에 있고 $\\mathrm{ABED}$는 두 쌍의 대변이 평행한 평행사변형이다. 따라서 $\\overline{\\mathrm{BE}}=a$, $\\overline{\\mathrm{DE}}=c$이다.",
          "동위각에서 $\\angle \\mathrm{DEC}=\\angle \\mathrm{B}=60^\\circ$이고, 등변사다리꼴의 두 밑각은 같으므로 $\\angle \\mathrm{C}=60^\\circ$이다. 삼각형 $\\mathrm{DEC}$의 두 각이 모두 $60^\\circ$이므로 나머지 각도 $60^\\circ$이고 정삼각형이다. 그러므로 $\\overline{\\mathrm{EC}}=c$이고 $\\overline{\\mathrm{BC}}=a+c$이다.",
          "둘레는 $a+(a+c)+2c=2a+3c$이므로 $2a+3c=40$이다. 거꾸로 자연수 $a$, $c$가 이 식을 만족하면, 길이 $a+c$인 밑변의 양 끝에서 $60^\\circ$로 길이 $c$인 변을 그려 윗변이 $a$인 등변사다리꼴을 만들 수 있다. 네 변의 길이는 $a$, $c$, $c$, $a+c$이므로 길이 $8$인 변은 윗변, 다리, 아랫변 중 하나이다.",
          "윗변이 $8$이면 $a=8$이고 $3c=40-16=24$에서 $c=8$이므로 $\\overline{\\mathrm{BC}}=16$이다. 다리가 $8$이면 $c=8$이고 $2a=40-24=16$에서 $a=8$이므로 앞의 사다리꼴과 같다. 아랫변이 $8$이면 $a+c=8$이고, $2a+3c=40$에서 $2(a+c)=16$을 빼면 $c=24$, $a=8-24=-16$이 되어 길이가 양수라는 조건에 어긋난다.",
          "따라서 조건을 만족하는 사다리꼴은 $(a,c)=(8,8)$ 하나뿐이고, 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $16$뿐이다. 검산하면 네 변은 $8$, $8$, $8$, $16$이고 합이 $40$이며 $8<16$이다.",
        ],
        methods: [
          {
            full: "$2$점: 평행선 보조선과 동위각, 밑각 성질로 정삼각형 $\\mathrm{DEC}$를 판정하여 $\\overline{\\mathrm{BC}}=a+c$를 증명하고 $2a+3c=40$을 세운다.",
            partial:
              "$1$점: $\\overline{\\mathrm{BC}}=a+c$의 근거가 없거나 판정이 불완전하지만 둘레 식은 맞게 세운 경우, 또는 증명은 맞으나 둘레 식을 세우지 못한 경우",
            alternative:
              "$\\mathrm{A}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{BC}}$에 수선을 내려 $\\angle \\mathrm{B}=\\angle \\mathrm{C}=60^\\circ$인 직각삼각형에서 밑 부분이 각각 $\\dfrac{c}{2}$임을 보이고 $\\overline{\\mathrm{BC}}=a+c$를 얻는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BC}}=2a+c$처럼 아랫변을 잘못 나타내거나 둘레를 $2a+2c$로 쓰는 경우",
          },
          {
            full: "$2$점: 길이 $8$인 변을 윗변, 다리, 아랫변의 세 경우로 나누어 $a=8$, $c=8$, $a+c=8$을 각각 대입하고 값을 정확히 구한다.",
            partial:
              "$1$점: 세 경우 중 일부만 다루거나 식은 바르게 세웠으나 계산이 틀린 경우",
            alternative:
              "$c$를 $a=\\dfrac{40-3c}{2}$로 정리해 $c$를 차례로 조사하며 길이 $8$인 변을 찾는 풀이도 인정한다.",
            error:
              "다리가 두 개라는 점을 놓쳐 둘레에 $c$를 한 번만 더하는 경우",
          },
          {
            full: "$2$점: $a=-16$이 양수가 아니라는 이유로 아랫변 경우를 배제하고, 윗변 경우와 다리 경우가 같은 사다리꼴임을 밝혀 해가 $16$뿐임을 보이며 작도 가능성과 둘레를 검산한다.",
            partial:
              "$1$점: 배제 이유나 중복 확인, 존재 확인 중 하나를 빠뜨린 경우",
            alternative:
              "$a+c=8$이면 $2a+3c=2(a+c)+c=16+c=40$에서 $c=24>8$이므로 $a<0$이라고 논증해도 인정한다.",
            error:
              "같은 사다리꼴을 서로 다른 해로 세거나 음수인 윗변을 그대로 인정하는 경우",
          },
        ],
      },
      {
        values: [40, 14],
        answer: ["14", "18"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DC}}=c$라 한다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하면, $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이므로 $\\mathrm{E}$는 $\\overline{\\mathrm{BC}}$ 위에 있고 $\\mathrm{ABED}$는 평행사변형이다. 따라서 $\\overline{\\mathrm{BE}}=a$, $\\overline{\\mathrm{DE}}=c$이다.",
          "동위각에서 $\\angle \\mathrm{DEC}=\\angle \\mathrm{B}=60^\\circ$이고, 등변사다리꼴의 밑각이 같아 $\\angle \\mathrm{C}=60^\\circ$이다. 삼각형 $\\mathrm{DEC}$는 정삼각형이므로 $\\overline{\\mathrm{EC}}=c$이고 $\\overline{\\mathrm{BC}}=a+c$이다. 둘레는 $2a+3c$이므로 $2a+3c=40$이다.",
          "자연수 $a$, $c$가 이 식을 만족하면 길이 $a+c$인 밑변 양 끝에서 $60^\\circ$로 길이 $c$인 변을 그려 윗변이 $a$인 등변사다리꼴을 만들 수 있다. 네 변은 $a$, $c$, $c$, $a+c$이므로 길이 $14$인 변은 윗변, 다리, 아랫변 중 하나이다.",
          "윗변이 $14$이면 $3c=40-28=12$에서 $c=4$이고 $\\overline{\\mathrm{BC}}=14+4=18$이다. 다리가 $14$이면 $2a=40-42=-2$이므로 $a$가 음수가 되어 불가능하다. 아랫변이 $14$이면 $a+c=14$이고 $2a+3c=40$에서 $2(a+c)=28$을 빼면 $c=12$, $a=2$이므로 $\\overline{\\mathrm{BC}}=14$이다.",
          "가능한 사다리꼴은 $(a,c)=(14,4)$와 $(2,12)$이며 아랫변이 각각 $18$, $14$로 서로 다르다. 따라서 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $14$, $18$이다. 검산하면 $14+4+4+18=40$, $2+12+12+14=40$이고 두 경우 모두 윗변이 아랫변보다 짧다.",
        ],
        methods: [
          {
            full: "$2$점: 평행선 보조선과 동위각, 밑각 성질로 정삼각형을 판정하여 $\\overline{\\mathrm{BC}}=a+c$를 증명하고 $2a+3c=40$을 세운다.",
            partial:
              "$1$점: $\\overline{\\mathrm{BC}}=a+c$를 근거 없이 쓰거나, 증명은 했으나 둘레 식이 틀린 경우",
            alternative:
              "$\\mathrm{A}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{BC}}$에 수선을 내려 $30^\\circ$, $60^\\circ$, $90^\\circ$ 직각삼각형으로 $\\overline{\\mathrm{BC}}=a+c$를 보이는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BC}}=a+2c$로 쓰거나 둘레를 $a+2c+a$로만 계산하는 경우",
          },
          {
            full: "$2$점: 길이 $14$인 변을 윗변, 다리, 아랫변의 세 경우로 나누어 $(a,c)=(14,4)$, 불가능, $(2,12)$를 정확히 구한다.",
            partial:
              "$1$점: 세 경우 중 일부만 다루거나 계산에 오류가 있는 경우",
            alternative:
              "$c$를 $1$부터 $12$까지 조사하고 $2a=40-3c$가 양의 짝수인 경우에서 길이 $14$인 변을 찾는 풀이도 인정한다.",
            error:
              "아랫변이 $14$인 경우에 $a=14-c$ 대신 $a=14$를 대입하는 경우",
          },
          {
            full: "$2$점: 다리가 $14$이면 $a=-1$이 되어 불가능함을 밝히고, 남은 두 사다리꼴이 서로 다름과 작도 가능성, 둘레를 검산하여 해의 전부임을 보인다.",
            partial:
              "$1$점: 배제 이유, 서로 다름의 확인, 존재 확인 중 일부가 빠진 경우",
            alternative:
              "$3c=42>40$이므로 $a$가 양수일 수 없다고 부등식으로 논증해도 인정한다.",
            error:
              "다리가 $14$인 경우를 확인하지 않고 해에 포함하거나, 두 해 중 하나만 답하는 경우",
          },
        ],
      },
      {
        values: [46, 8],
        answer: ["18", "19"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DC}}=c$라 한다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하면, $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이므로 $\\mathrm{E}$는 $\\overline{\\mathrm{BC}}$ 위에 있고 $\\mathrm{ABED}$는 평행사변형이다. 따라서 $\\overline{\\mathrm{BE}}=a$, $\\overline{\\mathrm{DE}}=c$이다.",
          "동위각에서 $\\angle \\mathrm{DEC}=\\angle \\mathrm{B}=60^\\circ$이고 밑각이 같아 $\\angle \\mathrm{C}=60^\\circ$이므로 삼각형 $\\mathrm{DEC}$는 정삼각형이다. 그러므로 $\\overline{\\mathrm{EC}}=c$, $\\overline{\\mathrm{BC}}=a+c$이고 둘레 조건은 $2a+3c=46$이다.",
          "자연수 $a$, $c$가 이 식을 만족하면 길이 $a+c$인 밑변 양 끝에서 $60^\\circ$로 길이 $c$인 변을 그려 등변사다리꼴을 만들 수 있다. 네 변은 $a$, $c$, $c$, $a+c$이므로 길이 $8$인 변은 윗변, 다리, 아랫변 중 하나이다.",
          "윗변이 $8$이면 $3c=46-16=30$에서 $c=10$이고 $\\overline{\\mathrm{BC}}=8+10=18$이다. 다리가 $8$이면 $2a=46-24=22$에서 $a=11$이고 $\\overline{\\mathrm{BC}}=11+8=19$이다. 아랫변이 $8$이면 $a+c=8$이고 $2a+3c=46$에서 $2(a+c)=16$을 빼면 $c=30$, $a=8-30=-22$가 되어 불가능하다.",
          "가능한 사다리꼴은 $(a,c)=(8,10)$과 $(11,8)$이며 서로 다르다. 따라서 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $18$, $19$이다. 검산하면 $8+10+10+18=46$, $11+8+8+19=46$이고 두 경우 모두 윗변이 아랫변보다 짧으며 길이 $8$인 변이 있다.",
        ],
        methods: [
          {
            full: "$2$점: 평행선 보조선과 동위각, 밑각 성질로 정삼각형을 판정하여 $\\overline{\\mathrm{BC}}=a+c$를 증명하고 $2a+3c=46$을 세운다.",
            partial:
              "$1$점: 관계를 근거 없이 쓰거나 둘레 식 한쪽만 맞게 세운 경우",
            alternative:
              "높이를 이용해 아랫변에서 양쪽으로 $\\dfrac{c}{2}$씩 튀어나옴을 보이고 $\\overline{\\mathrm{BC}}=a+c$를 구하는 풀이도 인정한다.",
            error:
              "둘레를 $2a+2c+a+c$처럼 중복 계산하거나 $46$을 잘못 대입하는 경우",
          },
          {
            full: "$2$점: 길이 $8$인 변을 세 경우로 나누어 $(a,c)=(8,10)$, $(11,8)$, 불가능한 경우를 각각 정확히 구한다.",
            partial:
              "$1$점: 세 경우 중 일부만 다루거나 계산에 오류가 있는 경우",
            alternative:
              "$c$를 $2$, $4$, $6$, $\\ldots$처럼 짝수로 차례로 조사해 길이 $8$인 변을 찾는 풀이도 인정한다.",
            error: "다리가 $8$인 경우의 $2a=22$를 $a=22$로 쓰는 경우",
          },
          {
            full: "$2$점: 아랫변이 $8$인 경우 $a=-22$로 배제하고 두 해가 서로 다른 사다리꼴임을 확인하며 둘레와 작도 가능성을 검산하여 완전성을 보인다.",
            partial:
              "$1$점: 배제 이유나 두 해의 구별, 존재 확인 중 일부가 빠진 경우",
            alternative:
              "$16+c=46$에서 $c=30$이 되고 $c>8$이므로 $a=8-c<0$이라는 논증도 인정한다.",
            error: "해를 하나만 찾고 다른 경우를 점검하지 않는 경우",
          },
        ],
      },
      {
        values: [45, 12],
        answer: ["19"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DC}}=c$라 한다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하면, $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이므로 $\\mathrm{E}$는 $\\overline{\\mathrm{BC}}$ 위에 있고 $\\mathrm{ABED}$는 평행사변형이다. 따라서 $\\overline{\\mathrm{BE}}=a$, $\\overline{\\mathrm{DE}}=c$이다.",
          "동위각에서 $\\angle \\mathrm{DEC}=\\angle \\mathrm{B}=60^\\circ$이고, 등변사다리꼴의 밑각이 같아 $\\angle \\mathrm{C}=\\angle \\mathrm{B}=60^\\circ$이므로 삼각형 $\\mathrm{DEC}$는 정삼각형이다. 그러므로 $\\overline{\\mathrm{EC}}=c$, $\\overline{\\mathrm{BC}}=a+c$이고 둘레 조건은 $2a+3c=45$이다.",
          "자연수 $a$, $c$가 이 식을 만족하면 길이 $a+c$인 밑변 양 끝에서 $60^\\circ$로 길이 $c$인 변을 그려 등변사다리꼴을 만들 수 있다. 네 변은 $a$, $c$, $c$, $a+c$이므로 길이 $12$인 변은 윗변, 다리, 아랫변 중 하나이다. 또 $45$가 홀수이고 $2a$가 짝수이므로 $3c$가 홀수여야 하고, $c$는 홀수이다.",
          "윗변이 $12$이면 $3c=45-24=21$에서 $c=7$이고 $\\overline{\\mathrm{BC}}=12+7=19$이다. 다리가 $12$이면 $2a=45-36=9$인데 $c=12$는 짝수여서 홀짝 조건에도 어긋나고 $a$도 자연수가 되지 못한다. 아랫변이 $12$이면 $a+c=12$이고 $2a+3c=45$에서 $2(a+c)=24$를 빼면 $c=21$, $a=12-21=-9$가 되어 불가능하다.",
          "따라서 조건을 만족하는 사다리꼴은 $(a,c)=(12,7)$ 하나뿐이고, 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $19$뿐이다. 검산하면 $12+7+7+19=45$이고 $12<19$이며 길이 $12$인 변이 있다.",
        ],
        methods: [
          {
            full: "$2$점: 평행선 보조선과 동위각, 밑각 성질로 정삼각형을 판정하여 $\\overline{\\mathrm{BC}}=a+c$를 증명하고 $2a+3c=45$를 세운다.",
            partial: "$1$점: 관계를 근거 없이 쓰거나 둘레 식만 맞게 세운 경우",
            alternative:
              "$\\mathrm{A}$, $\\mathrm{D}$에서 내린 수선의 발을 이용해 양 끝 조각이 각각 $\\dfrac{c}{2}$임을 보이고 $\\overline{\\mathrm{BC}}=a+c$를 얻는 풀이도 인정한다.",
            error:
              "밑각 성질 없이 $\\angle \\mathrm{C}=60^\\circ$를 가정하거나 $\\overline{\\mathrm{BC}}=a+c$를 둘레로 혼동하는 경우",
          },
          {
            full: "$2$점: 길이 $12$인 변을 세 경우로 나누어 $(a,c)=(12,7)$, $2a=9$, $(a,c)$ 중 $a=-9$를 각각 정확히 구한다.",
            partial:
              "$1$점: 세 경우 중 일부만 다루거나 계산에 오류가 있는 경우",
            alternative:
              "$3c=45-2a$에서 $c$가 홀수여야 한다는 홀짝 조건으로 먼저 후보를 줄인 뒤 길이 $12$인 변을 찾는 풀이도 인정한다.",
            error: "$2a=9$에서 $a=4.5$를 그대로 인정하는 경우",
          },
          {
            full: "$2$점: $2a=9$는 홀수라서 자연수 $a$가 없음을, $a=-9$는 음수임을 밝혀 배제하고 작도 가능성과 둘레를 검산하여 $19$가 전부임을 보인다.",
            partial: "$1$점: 배제 이유나 존재 확인 중 하나가 빠진 경우",
            alternative:
              "$c=12$가 짝수이면 $3c$도 짝수라 $45-3c$가 홀수가 되어 $2a$와 맞지 않는다는 논증도 인정한다.",
            error: "홀짝 조건을 보지 않고 소수 값 $a$를 허용하는 경우",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-j20508-formula-c5543e9ed985",
    grade: "중2",
    section: "등변사다리꼴, 여러 가지 사각형",
    difficulty: "심화중",
    title:
      "60° 등변사다리꼴의 둘레와 단위 정삼각형 조각 수로 변의 길이 복원하기",
    insight:
      "보조선으로 $\\overline{\\mathrm{BC}}=\\overline{\\mathrm{AD}}+\\overline{\\mathrm{AB}}$를 끌어내는 판단, 평행사변형과 정삼각형 조각 수를 각각 세어 $a(a+2b)$로 정리하는 판단, 둘레 식을 대입해 $a(p-2a)=q$로 만든 뒤 양수·짝홀 조건으로 후보를 배제하는 판단이 서로 연결되어야 한다. 판본에 따라 두 해가 모두 남거나, 한 근이 윗변의 양수 조건 또는 짝홀 조건으로만 제거되어 각 조건이 답을 실제로 바꾼다.",
    prerequisites: ["m1-03-03-c1", "m1-02-01-c4"],
    template:
      "$\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$인 등변사다리꼴 $\\mathrm{ABCD}$에서 $\\angle \\mathrm{B}=60^\\circ$이고, 네 변의 길이는 모두 자연수이며 둘레는 $[[p]]$이다. 이 사다리꼴을 세 선분 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{CD}}$, $\\overline{\\mathrm{BC}}$에 각각 평행한 직선들로 잘라 한 변의 길이가 $1$인 정삼각형들로 빈틈없이 나누었더니 정삼각형이 모두 $[[q]]$개 생겼다. 가능한 $\\overline{\\mathrm{BC}}$의 길이를 모두 구하고, 그 밖의 경우가 없는 이유를 설명하시오.",
    parameters: ["p", "q"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["var", "p"] },
      { name: "y", low: ["int", "1"], high: ["var", "p"] },
    ],
    conditions: [
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["int", "3"], ["var", "x"]],
            ["arithmetic", "*", ["int", "2"], ["var", "y"]],
          ],
          ["var", "p"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "*", ["var", "x"], ["var", "x"]],
            [
              "arithmetic",
              "*",
              ["arithmetic", "*", ["int", "2"], ["var", "x"]],
              ["var", "y"],
            ],
          ],
          ["var", "q"],
        ],
      ],
    ],
    score: ["arithmetic", "+", ["var", "x"], ["var", "y"]],
    reduction: "values",
    editions: [
      {
        values: [20, 48],
        answer: ["7", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "다리의 길이를 $\\overline{\\mathrm{AB}}=a$, 윗변의 길이를 $\\overline{\\mathrm{AD}}=b$로 둔다. 등변사다리꼴이므로 $\\overline{\\mathrm{CD}}=a$이고 $\\angle \\mathrm{C}=\\angle \\mathrm{B}=60^\\circ$이다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하면 $\\mathrm{ABED}$는 평행사변형이어서 $\\overline{\\mathrm{BE}}=b$, $\\overline{\\mathrm{DE}}=a$이다.",
          "동위각으로 $\\angle \\mathrm{DEC}=60^\\circ$이고 $\\angle \\mathrm{C}=60^\\circ$이므로 $\\triangle \\mathrm{DEC}$는 정삼각형이며 $\\overline{\\mathrm{EC}}=a$이다. 따라서 $\\overline{\\mathrm{BC}}=a+b$이고 둘레는 $a+b+(a+b)+a=3a+2b$이므로 $3a+2b=20$이다.",
          "조각 수를 센다. 평행사변형 $\\mathrm{ABED}$는 $\\overline{\\mathrm{AD}}$에 평행한 직선으로 $a$개의 띠로 나뉘고, 각 띠에는 위로 향한 삼각형과 아래로 향한 삼각형이 각각 $b$개씩 있어 $2ab$개이다. 정삼각형 $\\mathrm{DEC}$는 줄마다 $1, 3, 5, \\ldots, 2a-1$개이고 이 합은 $a^2$이다. 전체 조각 수는 $2ab+a^2=a(a+2b)=48$이다.",
          "둘레 식에서 $a+2b=20-2a$이므로 조각 수 식에 대입하면 $a(20-2a)=48$이다. 정리하면 $a^2-10a+24=0$이고 $(a-4)(a-6)=0$에서 $a=4$ 또는 $a=6$이다. 한편 $b$가 자연수이려면 $2b=20-3a\\ge 2$이어야 하므로 $a\\le 6$이고 $20-3a$가 짝수여야 해서 $a$는 짝수이다. 후보 $a=2, 4, 6$ 가운데 $a=2$는 $2\\times 16=32$로 맞지 않는다.",
          "$a=4$이면 $b=\\frac{20-12}{2}=4$이고 $\\overline{\\mathrm{BC}}=8$이다. $a=6$이면 $b=\\frac{20-18}{2}=1$이고 $\\overline{\\mathrm{BC}}=7$이다. 두 경우 모두 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이다. 검산하면 앞의 경우 둘레는 $4+4+8+4=20$, 조각 수는 $32+16=48$이고 뒤의 경우 둘레는 $1+7+6+6=20$, 조각 수는 $12+36=48$이다. 후보를 모두 검사했으므로 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $7$, $8$뿐이다.",
        ],
        methods: [
          {
            full: "점 $\\mathrm{D}$를 지나는 평행선으로 평행사변형 $\\mathrm{ABED}$와 정삼각형 $\\mathrm{DEC}$를 보여 $\\overline{\\mathrm{BC}}=a+b$를 이끌고, $3a+2b=20$을 세우면 만점이다.",
            partial:
              "$\\overline{\\mathrm{BC}}=a+b$를 근거 없이 쓰거나 둘레 식 $3a+2b=20$만 바르게 세운 경우 부분점수를 준다.",
            alternative:
              "두 점 $\\mathrm{A}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{BC}}$에 수선을 내려 직각삼각형에서 밑변이 $\\frac{a}{2}$임을 보이고 $\\overline{\\mathrm{BC}}=b+a$를 얻는 풀이도 인정한다.",
            error:
              "밑변을 $\\overline{\\mathrm{BC}}=2a+b$ 또는 $a+2b$로 잘못 쓰거나 $\\angle \\mathrm{C}=120^\\circ$로 판단하는 오류가 잦다.",
          },
          {
            full: "평행사변형 부분 $2ab$개와 정삼각형 부분 $a^2$개의 근거를 밝히고 $a(a+2b)=48$을 얻으면 만점이다.",
            partial:
              "두 부분 중 한쪽만 바르게 세었거나 줄별 합 $1+3+\\cdots+(2a-1)=a^2$의 근거가 없는 경우 부분점수를 준다.",
            alternative:
              "한 변이 $a+b$인 큰 정삼각형의 조각 수 $(a+b)^2$에서 한 변이 $b$인 작은 정삼각형의 조각 수 $b^2$을 빼어 $(a+b)^2-b^2=a(a+2b)$를 얻는 풀이도 인정한다.",
            error:
              "평행사변형 부분을 $ab$개로 세어 위로 향한 삼각형과 아래로 향한 삼각형을 하나로 보거나, 정삼각형 부분을 $a$개로 세는 오류가 잦다.",
          },
          {
            full: "$a(20-2a)=48$에서 $(a-4)(a-6)=0$을 얻고 $b$의 양수·짝홀 조건으로 후보를 검토해 $a=4$, $a=6$의 $\\overline{\\mathrm{BC}}=8$, $7$을 확정하면 만점이다.",
            partial:
              "$a=4$, $a=6$ 같은 해는 구했으나 $b$가 자연수인지 또는 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$인지의 확인이 없는 경우 부분점수를 준다.",
            alternative:
              "$a\\le 6$인 짝수 후보 $a=2, 4, 6$을 모두 대입하여 $32, 48, 48$을 확인하는 풀이도 인정한다.",
            error:
              "해를 하나만 구하고 멈추거나, $b$를 $\\frac{20-3a}{2}$로 계산하지 않고 $b=20-3a$로 쓰는 오류가 잦다.",
          },
        ],
      },
      {
        values: [20, 32],
        answer: ["9"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "다리의 길이를 $\\overline{\\mathrm{AB}}=a$, 윗변의 길이를 $\\overline{\\mathrm{AD}}=b$로 둔다. 등변사다리꼴이므로 $\\overline{\\mathrm{CD}}=a$이고 $\\angle \\mathrm{C}=\\angle \\mathrm{B}=60^\\circ$이다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선과 $\\overline{\\mathrm{BC}}$의 교점을 $\\mathrm{E}$라 하면 $\\mathrm{ABED}$는 평행사변형이므로 $\\overline{\\mathrm{BE}}=b$, $\\overline{\\mathrm{DE}}=a$이다.",
          "$\\angle \\mathrm{DEC}=\\angle \\mathrm{B}=60^\\circ$와 $\\angle \\mathrm{C}=60^\\circ$에서 $\\triangle \\mathrm{DEC}$는 정삼각형이고 $\\overline{\\mathrm{EC}}=a$이다. 그러므로 $\\overline{\\mathrm{BC}}=a+b$이고 둘레 조건은 $3a+2b=20$이다.",
          "평행사변형 $\\mathrm{ABED}$는 $a$개의 띠로 나뉘고 띠 하나에 $2b$개의 조각이 들어 있어 $2ab$개이다. 정삼각형 $\\mathrm{DEC}$는 $1+3+\\cdots+(2a-1)=a^2$개이다. 따라서 $2ab+a^2=a(a+2b)=32$이다.",
          "$a+2b=20-2a$를 대입하면 $a(20-2a)=32$이고 정리하면 $a^2-10a+16=0$, 즉 $(a-2)(a-8)=0$이다. 따라서 $a=2$ 또는 $a=8$인데, $a=8$이면 $2b=20-24=-4$가 되어 윗변의 길이가 음수이므로 사다리꼴이 만들어지지 않는다. 이 결과는 $2b=20-3a\\ge 2$에서 얻는 $a\\le 6$과도 일치한다.",
          "$a=2$이면 $b=\\frac{20-6}{2}=7$이고 $\\overline{\\mathrm{BC}}=2+7=9$이며 $\\overline{\\mathrm{AD}}=7<9$이다. 검산하면 둘레는 $7+9+2+2=20$이고 조각 수는 $2\\times 2\\times 7+2^2=28+4=32$이다. 짝수 후보 $a=2, 4, 6$에서 $a(20-2a)$는 $32, 48, 48$이므로 조건을 만족하는 것은 $a=2$뿐이다. 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $9$뿐이다.",
        ],
        methods: [
          {
            full: "평행선 보조선으로 평행사변형 $\\mathrm{ABED}$와 정삼각형 $\\mathrm{DEC}$를 밝혀 $\\overline{\\mathrm{BC}}=a+b$와 $3a+2b=20$을 모두 얻으면 만점이다.",
            partial:
              "둘레 식 $3a+2b=20$만 쓰거나 $\\overline{\\mathrm{BC}}=a+b$의 근거를 생략한 경우 부분점수를 준다.",
            alternative:
              "꼭짓점 $\\mathrm{A}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{BC}}$에 수선을 내려 직각삼각형의 밑변이 각각 $\\frac{a}{2}$임을 이용해 $\\overline{\\mathrm{BC}}=b+a$를 얻는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{BC}}=a+2b$로 쓰거나 둘레를 $2a+2b$로 계산해 윗변과 아랫변의 관계를 놓치는 오류가 잦다.",
          },
          {
            full: "평행사변형 부분의 $2ab$개와 정삼각형 부분의 $a^2$개를 근거와 함께 구해 $a(a+2b)=32$를 얻으면 만점이다.",
            partial:
              "한 부분의 개수만 맞거나 합의 근거가 없는 경우 부분점수를 준다.",
            alternative:
              "큰 정삼각형 $(a+b)^2$개에서 작은 정삼각형 $b^2$개를 빼어 $(a+b)^2-b^2=a(a+2b)$를 얻는 풀이도 인정한다.",
            error:
              "정삼각형 $\\mathrm{DEC}$의 조각 수를 $\\frac{a(a+1)}{2}$로 세어 위로 향한 것만 세거나 $a^2$을 빠뜨리는 오류가 잦다.",
          },
          {
            full: "$a(20-2a)=32$에서 $a=2$, $a=8$을 얻고 $a=8$이 $b<0$이어서 제외됨을 밝혀 $\\overline{\\mathrm{BC}}=9$를 확정하면 만점이다.",
            partial:
              "$a=2$, $a=8$을 구했으나 $a=8$을 제외하는 이유를 쓰지 않았거나 $\\overline{\\mathrm{BC}}$를 구하지 못한 경우 부분점수를 준다.",
            alternative:
              "짝수 후보 $a=2, 4, 6$을 직접 대입해 $32, 48, 48$을 확인하는 풀이도 인정한다.",
            error:
              "$a=8$이 식을 만족한다는 이유만으로 $\\overline{\\mathrm{BC}}=8+(-2)=6$처럼 음수 길이를 허용해 답을 더하는 오류가 잦다.",
          },
        ],
      },
      {
        values: [26, 84],
        answer: ["10"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "다리의 길이를 $\\overline{\\mathrm{AB}}=a$, 윗변의 길이를 $\\overline{\\mathrm{AD}}=b$로 둔다. 등변사다리꼴의 성질에서 $\\overline{\\mathrm{CD}}=a$이고 $\\angle \\mathrm{C}=\\angle \\mathrm{B}=60^\\circ$이다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{E}$라 하면 $\\mathrm{ABED}$는 평행사변형이므로 $\\overline{\\mathrm{BE}}=b$, $\\overline{\\mathrm{DE}}=a$이다.",
          "동위각으로 $\\angle \\mathrm{DEC}=60^\\circ$이고 $\\angle \\mathrm{C}=60^\\circ$이므로 $\\triangle \\mathrm{DEC}$는 정삼각형이며 $\\overline{\\mathrm{EC}}=a$이다. 따라서 $\\overline{\\mathrm{BC}}=a+b$이고 둘레는 $3a+2b=26$이다.",
          "평행사변형 부분은 $a$개의 띠에 띠마다 $2b$개씩 모두 $2ab$개이고, 정삼각형 부분은 $1+3+\\cdots+(2a-1)=a^2$개이다. 그러므로 조각 수는 $2ab+a^2=a(a+2b)=84$이다.",
          "둘레 식에서 $a+2b=26-2a$이므로 $a(26-2a)=84$이고, 정리하면 $a^2-13a+42=0$, 즉 $(a-6)(a-7)=0$이다. 따라서 $a=6$ 또는 $a=7$이다. 그런데 $2b=26-3a$는 짝수여야 하므로 $a$는 짝수이고, $2b\\ge 2$에서 $a\\le 8$이다.",
          "$a=7$이면 $2b=26-21=5$가 되어 $b=\\frac{5}{2}$로 자연수가 아니므로 제외된다. $a=6$이면 $b=\\frac{26-18}{2}=4$이고 $\\overline{\\mathrm{BC}}=6+4=10$이며 $\\overline{\\mathrm{AD}}=4<10$이다. 검산하면 둘레는 $4+10+6+6=26$이고 조각 수는 $2\\times 6\\times 4+6^2=48+36=84$이다. 짝수 후보 $a=2, 4, 6, 8$에서 $a(26-2a)$는 $44, 72, 84, 80$이므로 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $10$뿐이다.",
        ],
        methods: [
          {
            full: "평행사변형 $\\mathrm{ABED}$와 정삼각형 $\\mathrm{DEC}$로 $\\overline{\\mathrm{BC}}=a+b$를 보이고 $3a+2b=26$을 세우면 만점이다.",
            partial:
              "둘레 식만 바르게 세웠거나 $\\overline{\\mathrm{BC}}=a+b$의 이유를 쓰지 않은 경우 부분점수를 준다.",
            alternative:
              "$\\mathrm{A}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{BC}}$에 내린 수선의 발을 이용해 직각삼각형의 한 밑변이 $\\frac{a}{2}$임을 보이고 $\\overline{\\mathrm{BC}}=a+b$를 얻는 풀이도 인정한다.",
            error:
              "$\\angle \\mathrm{C}$를 $\\angle \\mathrm{A}$와 같다고 보거나 둘레를 $2a+b+\\overline{\\mathrm{BC}}$로만 쓰고 다리 하나를 빠뜨리는 오류가 잦다.",
          },
          {
            full: "$2ab$개와 $a^2$개의 근거를 밝히고 $a(a+2b)=84$를 정확히 얻으면 만점이다.",
            partial:
              "평행사변형 또는 정삼각형 중 한 부분만 바르게 세었거나 합의 근거를 생략한 경우 부분점수를 준다.",
            alternative:
              "큰 정삼각형에서 작은 정삼각형을 뺀 $(a+b)^2-b^2$으로 조각 수를 구하는 풀이도 인정한다.",
            error:
              "평행사변형 부분을 $ab$개로 세거나 정삼각형 부분을 $\\frac{a^2}{2}$로 잘못 계산하는 오류가 잦다.",
          },
          {
            full: "$(a-6)(a-7)=0$을 얻고 $a=7$이 $b=\\frac{5}{2}$여서 자연수가 아님을 밝혀 $a=6$, $\\overline{\\mathrm{BC}}=10$을 확정하면 만점이다.",
            partial:
              "$a=6$, $a=7$을 구했으나 $b$의 자연수 조건 검토가 없거나 $\\overline{\\mathrm{BC}}$를 구하지 못한 경우 부분점수를 준다.",
            alternative:
              "$a\\le 8$인 짝수 후보 $a=2, 4, 6, 8$을 모두 대입해 $44, 72, 84, 80$을 확인하는 풀이도 인정한다.",
            error:
              "$a=7$을 버리지 않고 $\\overline{\\mathrm{BC}}=7+\\frac{5}{2}$와 같은 자연수가 아닌 길이를 답에 포함하는 오류가 잦다.",
          },
        ],
      },
      {
        values: [28, 96],
        answer: ["10", "11"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "다리의 길이를 $\\overline{\\mathrm{AB}}=a$, 윗변의 길이를 $\\overline{\\mathrm{AD}}=b$로 둔다. 등변사다리꼴이므로 $\\overline{\\mathrm{CD}}=a$이고 두 밑각이 같아 $\\angle \\mathrm{C}=60^\\circ$이다. 점 $\\mathrm{D}$를 지나 $\\overline{\\mathrm{AB}}$에 평행한 직선과 $\\overline{\\mathrm{BC}}$의 교점을 $\\mathrm{E}$라 하면 평행사변형 $\\mathrm{ABED}$에서 $\\overline{\\mathrm{BE}}=b$, $\\overline{\\mathrm{DE}}=a$이다.",
          "동위각으로 $\\angle \\mathrm{DEC}=60^\\circ$이므로 $\\triangle \\mathrm{DEC}$는 두 밑각이 $60^\\circ$인 정삼각형이고 $\\overline{\\mathrm{EC}}=a$이다. 따라서 $\\overline{\\mathrm{BC}}=a+b$이고 둘레 조건은 $3a+2b=28$이다.",
          "평행사변형 $\\mathrm{ABED}$는 $a$개의 띠로 나뉘고 띠마다 $2b$개의 조각이 있어 $2ab$개이다. 정삼각형 $\\mathrm{DEC}$는 줄마다 $1, 3, \\ldots, 2a-1$개이고 합이 $a^2$이다. 그러므로 $2ab+a^2=a(a+2b)=96$이다.",
          "둘레 식에서 $a+2b=28-2a$이므로 $a(28-2a)=96$이고, 정리하면 $a^2-14a+48=0$, 즉 $(a-6)(a-8)=0$이다. 따라서 $a=6$ 또는 $a=8$이다. $b$가 자연수이려면 $2b=28-3a\\ge 2$이므로 $a\\le 8$이고 $28-3a$가 짝수여야 하므로 $a$는 짝수이다. 두 해 모두 이 범위에 들어가며, 나머지 짝수 후보 $a=2$, $a=4$는 $a(28-2a)$가 $48$, $80$이어서 제외된다.",
          "$a=6$이면 $b=\\frac{28-18}{2}=5$이고 $\\overline{\\mathrm{BC}}=11$이다. $a=8$이면 $b=\\frac{28-24}{2}=2$이고 $\\overline{\\mathrm{BC}}=10$이다. 두 경우 모두 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이다. 검산하면 앞의 경우 둘레는 $5+11+6+6=28$, 조각 수는 $60+36=96$이고 뒤의 경우 둘레는 $2+10+8+8=28$, 조각 수는 $32+64=96$이다. 가능한 $\\overline{\\mathrm{BC}}$의 길이는 $10$, $11$뿐이다.",
        ],
        methods: [
          {
            full: "평행선 보조선으로 $\\overline{\\mathrm{BC}}=a+b$를 근거와 함께 보이고 $3a+2b=28$을 세우면 만점이다.",
            partial:
              "둘레 식만 세웠거나 $\\overline{\\mathrm{BC}}=a+b$를 근거 없이 쓴 경우 부분점수를 준다.",
            alternative:
              "$\\mathrm{A}$, $\\mathrm{D}$에서 $\\overline{\\mathrm{BC}}$에 수선을 내려 직각삼각형의 밑변이 $\\frac{a}{2}$임을 이용해 $\\overline{\\mathrm{BC}}=b+a$를 보이는 풀이도 인정한다.",
            error:
              "사다리꼴의 아랫변을 $\\overline{\\mathrm{BC}}=b+2a$로 보거나 $\\triangle \\mathrm{DEC}$가 정삼각형인 이유를 밝히지 않고 변의 길이를 단정하는 오류가 잦다.",
          },
          {
            full: "두 부분의 조각 수 $2ab$, $a^2$을 근거와 함께 구해 $a(a+2b)=96$을 얻으면 만점이다.",
            partial:
              "한 부분만 바르게 세었거나 정삼각형 부분의 합 $a^2$의 근거가 없는 경우 부분점수를 준다.",
            alternative:
              "한 변이 $a+b$인 정삼각형의 조각 수에서 한 변이 $b$인 정삼각형의 조각 수를 빼어 $(a+b)^2-b^2$을 얻는 풀이도 인정한다.",
            error:
              "평행사변형 부분의 띠 수를 $b$로 보고 $2ab$ 대신 $2b^2$ 꼴로 세는 오류가 잦다.",
          },
          {
            full: "$(a-6)(a-8)=0$을 얻고 $b=5$, $b=2$의 자연수 조건과 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$를 확인해 $\\overline{\\mathrm{BC}}=11$, $10$ 두 값을 모두 확정하면 만점이다.",
            partial:
              "두 해 중 하나만 찾았거나 $b$의 계산 및 $\\overline{\\mathrm{BC}}$ 확인이 빠진 경우 부분점수를 준다.",
            alternative:
              "$a\\le 8$인 짝수 후보 $a=2, 4, 6, 8$을 모두 대입해 $48, 80, 96, 96$을 확인하는 풀이도 인정한다.",
            error:
              "먼저 찾은 $a=6$에서 멈추고 $a=8$을 확인하지 않아 답을 $11$ 하나로만 쓰는 오류가 잦다.",
          },
        ],
      },
    ],
  },
];

export const m205part1Round2ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
