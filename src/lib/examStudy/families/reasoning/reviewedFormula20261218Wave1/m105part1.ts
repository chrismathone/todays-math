import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m1-j10501-formula-9f1083e71614",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화상",
    title:
      "네 점의 중점 사이 거리로 가운데 선분을 복원하고 삼등분점과 중점 사이 거리의 최댓값 구하기",
    insight:
      "주어진 $\\overline{\\mathrm{MN}}$에서 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{CD}}$와 $\\overline{\\mathrm{BC}}$를 역으로 복원해야 한다. 이어 $\\overline{\\mathrm{AB}}<\\overline{\\mathrm{CD}}$와 정수 조건을 결합하여 가능한 $\\overline{\\mathrm{AB}}$의 후보를 빠짐없이 정해야 한다. 마지막으로 $\\overline{\\mathrm{PQ}}$가 $\\overline{\\mathrm{AB}}$에 따라 증가함을 보이고, 그 최댓값이 실제로 달성되는 배치를 확인해야 한다. 따라서 조건 역복원, 후보의 완전성, 최적값의 달성이 함께 필요하다.",
    prerequisites: ["m1-02-01-c6", "m1-02-02-c5", "m1-03-06-c4"],
    template:
      "한 직선 위에 네 점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$, $\\mathrm{D}$가 이 순서대로 놓여 있다. $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{CD}}$의 길이는 모두 자연수이고, $\\overline{\\mathrm{AD}}=[[s]]$, $\\overline{\\mathrm{AB}}<\\overline{\\mathrm{CD}}$이다. $\\overline{\\mathrm{AC}}$의 중점을 $\\mathrm{M}$, $\\overline{\\mathrm{BD}}$의 중점을 $\\mathrm{N}$이라 하면 $\\overline{\\mathrm{MN}}=[[k]]$이다. 또 $\\overline{\\mathrm{AC}}$의 삼등분점 중 점 $\\mathrm{A}$에 가까운 점을 $\\mathrm{P}$, $\\overline{\\mathrm{BD}}$의 중점을 $\\mathrm{Q}$라 하자. 조건을 만족하는 모든 배치에서 $\\overline{\\mathrm{PQ}}$의 길이가 가질 수 있는 가장 큰 값을 구하시오. 이때 $\\overline{\\mathrm{BC}}$의 길이를 구하는 과정, 가능한 $\\overline{\\mathrm{AB}}$의 길이가 모두 무엇인지 정하는 근거, 최댓값이 실제로 나오는 배치를 함께 서술하시오.",
    parameters: ["s", "k"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "100"] }],
    conditions: [
      [
        "compare",
        [">="],
        [
          [
            "arithmetic",
            "-",
            ["var", "s"],
            ["arithmetic", "*", ["int", "2"], ["var", "k"]],
          ],
          ["int", "1"],
        ],
      ],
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
        [">="],
        [
          [
            "arithmetic",
            "-",
            ["arithmetic", "*", ["int", "2"], ["var", "k"]],
            ["var", "x"],
          ],
          ["int", "1"],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          [
            "arithmetic",
            "-",
            ["arithmetic", "*", ["int", "2"], ["var", "k"]],
            ["var", "x"],
          ],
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
          [
            "arithmetic",
            "/",
            ["arithmetic", "+", ["var", "x"], ["var", "s"]],
            ["int", "2"],
          ],
          [
            "arithmetic",
            "/",
            [
              "arithmetic",
              "+",
              ["var", "x"],
              [
                "arithmetic",
                "-",
                ["var", "s"],
                ["arithmetic", "*", ["int", "2"], ["var", "k"]],
              ],
            ],
            ["int", "3"],
          ],
        ],
      ],
    ],
    reduction: "max",
    editions: [
      {
        values: [20, 7],
        answer: ["9"],
        branch: "조건을 만족하는 경우 6가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=c$로 두고 점 $\\mathrm{A}$의 위치를 $0$으로 잡으면 $\\mathrm{M}$의 위치는 $\\frac{a+b}{2}$, $\\mathrm{N}$의 위치는 $a+\\frac{b+c}{2}$이다.",
          "두 위치의 차는 $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$이다. 이 값이 $7$이므로 $a+c=14$이고, $a+b+c=20$에서 $\\overline{\\mathrm{BC}}=b=6$이다.",
          "$a$와 $c$는 자연수이고 $a+c=14$, $a<c$이다. $a=7$이면 $c=7$로 같아져 조건에 맞지 않으므로 제외하고, $a=1$부터 $a=6$까지가 모두 가능하다. 따라서 $\\overline{\\mathrm{AB}}$의 길이는 $1$, $2$, $3$, $4$, $5$, $6$이다.",
          "$\\mathrm{P}$의 위치는 $\\frac{a+6}{3}$, $\\mathrm{Q}$의 위치는 $a+\\frac{20-a}{2}=10+\\frac{a}{2}$이므로 $\\overline{\\mathrm{PQ}}=8+\\frac{a}{6}$이다. $a$가 커질수록 값이 커지므로 가능한 $a$ 중 가장 큰 $6$에서 최대이다.",
          "$a=6$, $b=6$, $c=8$이면 $\\mathrm{B}$, $\\mathrm{C}$, $\\mathrm{D}$의 위치는 $6$, $12$, $20$이다. $\\mathrm{M}$은 $6$, $\\mathrm{N}$은 $13$이므로 $\\overline{\\mathrm{MN}}=7$이 맞고, $\\mathrm{P}$는 $4$, $\\mathrm{Q}$는 $13$이므로 $\\overline{\\mathrm{PQ}}=9$이다.",
        ],
        methods: [
          {
            full: "항목 $1$($2$점): $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$를 세워 $a+c=14$, $\\overline{\\mathrm{BC}}=6$을 구한다.",
            partial:
              "$1$점: 중점의 위치는 바르게 썼으나 $a+c$ 계산이나 $\\overline{\\mathrm{BC}}$ 계산에서 하나가 틀린 경우.",
            alternative:
              "전체 길이에서 $\\overline{\\mathrm{AM}}$, $\\overline{\\mathrm{ND}}$를 빼고 겹치는 구간을 따져 $b$를 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{MN}}$을 $\\frac{b}{2}$로 보거나 $a+c=7$로 잘못 두는 오류.",
          },
          {
            full: "항목 $2$($2$점): $a+c=14$, $a<c$, 자연수 조건으로 $a=1$부터 $6$까지 모두 구하고 $a=7$이 제외되는 이유를 쓴다.",
            partial:
              "$1$점: 가능한 값을 $a=1$부터 $5$까지만 쓰거나 $a=6$ 또는 $a=7$ 처리를 빠뜨린 경우.",
            alternative:
              "$a$와 $c$의 순서쌍을 $(1,13)$부터 $(6,8)$까지 나열해도 인정한다.",
            error: "$a=7$을 포함하거나 $a=0$을 포함하는 오류.",
          },
          {
            full: "항목 $3$($2$점): $\\overline{\\mathrm{PQ}}=8+\\frac{a}{6}$를 구하고 $a=6$, $c=8$의 배치에서 최댓값 $9$를 확인한다.",
            partial:
              "$1$점: 식은 옳으나 실제 배치의 검산이 없거나, 배치만 옳고 식 근거가 부족한 경우.",
            alternative:
              "가능한 $a$ 값마다 $\\overline{\\mathrm{PQ}}$를 직접 계산해 비교해도 인정한다.",
            error:
              "$\\mathrm{P}$를 $\\mathrm{A}$에서 $\\frac{1}{3}$이 아닌 $\\frac{2}{3}$ 지점에 두는 오류.",
          },
        ],
      },
      {
        values: [25, 8],
        answer: ["32/3"],
        branch: "조건을 만족하는 경우 7가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=c$로 두고 점 $\\mathrm{A}$의 위치를 $0$으로 잡으면 $\\mathrm{M}$은 $\\frac{a+b}{2}$, $\\mathrm{N}$은 $a+\\frac{b+c}{2}$에 있다.",
          "두 위치의 차는 $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$이다. 이 값이 $8$이므로 $a+c=16$이고, $a+b+c=25$에서 $\\overline{\\mathrm{BC}}=b=9$이다.",
          "$a+c=16$, $a<c$이므로 $a=8$이면 $c=8$로 같아져 제외된다. $a=1$부터 $7$까지가 모두 가능하므로 $\\overline{\\mathrm{AB}}$의 길이는 $1$, $2$, $3$, $4$, $5$, $6$, $7$이다.",
          "$\\mathrm{P}$의 위치는 $\\frac{a+9}{3}$, $\\mathrm{Q}$의 위치는 $a+\\frac{25-a}{2}=\\frac{25}{2}+\\frac{a}{2}$이므로 $\\overline{\\mathrm{PQ}}=\\frac{19}{2}+\\frac{a}{6}$이다. $a$가 클수록 커지므로 $a=7$에서 최대이다.",
          "$a=7$, $b=9$, $c=9$이면 $\\mathrm{B}$, $\\mathrm{C}$, $\\mathrm{D}$의 위치는 $7$, $16$, $25$이다. $\\mathrm{M}$은 $8$, $\\mathrm{N}$은 $16$이므로 $\\overline{\\mathrm{MN}}=8$이 맞고, $\\mathrm{P}$는 $\\frac{16}{3}$, $\\mathrm{Q}$는 $16$이므로 $\\overline{\\mathrm{PQ}}=\\frac{32}{3}$이다.",
        ],
        methods: [
          {
            full: "항목 $1$($2$점): $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$를 세워 $a+c=16$, $\\overline{\\mathrm{BC}}=9$를 구한다.",
            partial:
              "$1$점: 중점의 위치는 바르게 썼으나 $a+c$ 또는 $\\overline{\\mathrm{BC}}$ 계산에서 하나가 틀린 경우.",
            alternative:
              "전체 길이에서 $\\overline{\\mathrm{AM}}$, $\\overline{\\mathrm{ND}}$를 빼고 겹치는 구간을 따져 $b$를 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{MN}}$을 $\\frac{b}{2}$로 보거나 $a+c=8$로 잘못 두는 오류.",
          },
          {
            full: "항목 $2$($2$점): $a=1$부터 $7$까지 모두 구하고 $a=8$이 제외되는 이유를 쓴다.",
            partial:
              "$1$점: 가능한 값을 일부만 쓰거나 $a=7$ 또는 $a=8$ 처리를 빠뜨린 경우.",
            alternative:
              "$(a,c)$ 순서쌍을 $(1,15)$부터 $(7,9)$까지 나열해도 인정한다.",
            error: "$a=8$을 포함하거나 $a=0$을 포함하는 오류.",
          },
          {
            full: "항목 $3$($2$점): $\\overline{\\mathrm{PQ}}=\\frac{19}{2}+\\frac{a}{6}$를 구하고 $a=7$, $c=9$의 배치에서 최댓값 $\\frac{32}{3}$를 확인한다.",
            partial:
              "$1$점: 식은 옳으나 실제 배치의 검산이 없거나, 배치만 옳고 식 근거가 부족한 경우.",
            alternative:
              "가능한 $a$ 값마다 $\\overline{\\mathrm{PQ}}$를 직접 계산해 비교해도 인정한다.",
            error:
              "$\\mathrm{P}$를 $\\mathrm{A}$에서 $\\frac{2}{3}$ 지점에 두는 오류.",
          },
        ],
      },
      {
        values: [30, 11],
        answer: ["14"],
        branch: "조건을 만족하는 경우 10가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=c$로 두고 점 $\\mathrm{A}$의 위치를 $0$으로 잡으면 $\\mathrm{M}$은 $\\frac{a+b}{2}$, $\\mathrm{N}$은 $a+\\frac{b+c}{2}$에 있다.",
          "두 위치의 차는 $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$이다. 이 값이 $11$이므로 $a+c=22$이고, $a+b+c=30$에서 $\\overline{\\mathrm{BC}}=b=8$이다.",
          "$a+c=22$, $a<c$이므로 $a=11$이면 $c=11$로 같아져 제외된다. $a=1$부터 $10$까지가 모두 가능하므로 $\\overline{\\mathrm{AB}}$의 길이는 $1$부터 $10$까지의 자연수이다.",
          "$\\mathrm{P}$의 위치는 $\\frac{a+8}{3}$, $\\mathrm{Q}$의 위치는 $a+\\frac{30-a}{2}=15+\\frac{a}{2}$이므로 $\\overline{\\mathrm{PQ}}=\\frac{37}{3}+\\frac{a}{6}$이다. $a$가 클수록 커지므로 $a=10$에서 최대이다.",
          "$a=10$, $b=8$, $c=12$이면 $\\mathrm{B}$, $\\mathrm{C}$, $\\mathrm{D}$의 위치는 $10$, $18$, $30$이다. $\\mathrm{M}$은 $9$, $\\mathrm{N}$은 $20$이므로 $\\overline{\\mathrm{MN}}=11$이 맞고, $\\mathrm{P}$는 $6$, $\\mathrm{Q}$는 $20$이므로 $\\overline{\\mathrm{PQ}}=14$이다.",
        ],
        methods: [
          {
            full: "항목 $1$($2$점): $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$를 세워 $a+c=22$, $\\overline{\\mathrm{BC}}=8$을 구한다.",
            partial:
              "$1$점: 중점의 위치는 바르게 썼으나 $a+c$ 또는 $\\overline{\\mathrm{BC}}$ 계산에서 하나가 틀린 경우.",
            alternative:
              "전체 길이에서 $\\overline{\\mathrm{AM}}$, $\\overline{\\mathrm{ND}}$를 빼고 겹치는 구간을 따져 $b$를 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{MN}}$을 $\\frac{b}{2}$로 보거나 $a+c=11$로 잘못 두는 오류.",
          },
          {
            full: "항목 $2$($2$점): $a=1$부터 $10$까지 모두 구하고 $a=11$이 제외되는 이유를 쓴다.",
            partial:
              "$1$점: 가능한 값을 일부만 쓰거나 $a=10$ 또는 $a=11$ 처리를 빠뜨린 경우.",
            alternative:
              "$(a,c)$ 순서쌍을 $(1,21)$부터 $(10,12)$까지 나열해도 인정한다.",
            error: "$a=11$을 포함하거나 $a=0$을 포함하는 오류.",
          },
          {
            full: "항목 $3$($2$점): $\\overline{\\mathrm{PQ}}=\\frac{37}{3}+\\frac{a}{6}$를 구하고 $a=10$, $c=12$의 배치에서 최댓값 $14$를 확인한다.",
            partial:
              "$1$점: 식은 옳으나 실제 배치의 검산이 없거나, 배치만 옳고 식 근거가 부족한 경우.",
            alternative:
              "가능한 $a$ 값마다 $\\overline{\\mathrm{PQ}}$를 직접 계산해 비교해도 인정한다.",
            error:
              "$\\mathrm{P}$를 $\\mathrm{A}$에서 $\\frac{2}{3}$ 지점에 두는 오류.",
          },
        ],
      },
      {
        values: [17, 5],
        answer: ["41/6"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=c$로 두고 점 $\\mathrm{A}$의 위치를 $0$으로 잡으면 $\\mathrm{M}$은 $\\frac{a+b}{2}$, $\\mathrm{N}$은 $a+\\frac{b+c}{2}$에 있다.",
          "두 위치의 차는 $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$이다. 이 값이 $5$이므로 $a+c=10$이고, $a+b+c=17$에서 $\\overline{\\mathrm{BC}}=b=7$이다.",
          "$a+c=10$, $a<c$이므로 $a=5$이면 $c=5$로 같아져 제외된다. $a=1$, $2$, $3$, $4$가 모두 가능하므로 $\\overline{\\mathrm{AB}}$의 길이는 $1$, $2$, $3$, $4$이다.",
          "$\\mathrm{P}$의 위치는 $\\frac{a+7}{3}$, $\\mathrm{Q}$의 위치는 $a+\\frac{17-a}{2}=\\frac{17}{2}+\\frac{a}{2}$이므로 $\\overline{\\mathrm{PQ}}=\\frac{37}{6}+\\frac{a}{6}$이다. $a$가 클수록 커지므로 $a=4$에서 최대이다.",
          "$a=4$, $b=7$, $c=6$이면 $\\mathrm{B}$, $\\mathrm{C}$, $\\mathrm{D}$의 위치는 $4$, $11$, $17$이다. $\\mathrm{M}$은 $\\frac{11}{2}$, $\\mathrm{N}$은 $\\frac{21}{2}$이므로 $\\overline{\\mathrm{MN}}=5$가 맞고, $\\mathrm{P}$는 $\\frac{11}{3}$, $\\mathrm{Q}$는 $\\frac{21}{2}$이므로 $\\overline{\\mathrm{PQ}}=\\frac{41}{6}$이다.",
        ],
        methods: [
          {
            full: "항목 $1$($2$점): $\\overline{\\mathrm{MN}}=\\frac{a+c}{2}$를 세워 $a+c=10$, $\\overline{\\mathrm{BC}}=7$을 구한다.",
            partial:
              "$1$점: 중점의 위치는 바르게 썼으나 $a+c$ 또는 $\\overline{\\mathrm{BC}}$ 계산에서 하나가 틀린 경우.",
            alternative:
              "전체 길이에서 $\\overline{\\mathrm{AM}}$, $\\overline{\\mathrm{ND}}$를 빼고 겹치는 구간을 따져 $b$를 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{MN}}$을 $\\frac{b}{2}$로 보거나 $a+c=5$로 잘못 두는 오류.",
          },
          {
            full: "항목 $2$($2$점): $a=1$, $2$, $3$, $4$를 모두 구하고 $a=5$가 제외되는 이유를 쓴다.",
            partial:
              "$1$점: 가능한 값을 일부만 쓰거나 $a=4$ 또는 $a=5$ 처리를 빠뜨린 경우.",
            alternative:
              "$(a,c)$ 순서쌍을 $(1,9)$, $(2,8)$, $(3,7)$, $(4,6)$으로 나열해도 인정한다.",
            error: "$a=5$를 포함하거나 $a=0$을 포함하는 오류.",
          },
          {
            full: "항목 $3$($2$점): $\\overline{\\mathrm{PQ}}=\\frac{37}{6}+\\frac{a}{6}$를 구하고 $a=4$, $c=6$의 배치에서 최댓값 $\\frac{41}{6}$을 확인한다.",
            partial:
              "$1$점: 식은 옳으나 실제 배치의 검산이 없거나, 배치만 옳고 식 근거가 부족한 경우.",
            alternative:
              "가능한 $a$ 값마다 $\\overline{\\mathrm{PQ}}$를 직접 계산해 비교해도 인정한다.",
            error:
              "$\\mathrm{P}$를 $\\mathrm{A}$에서 $\\frac{2}{3}$ 지점에 두는 오류.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m1-j10501-formula-c6dfa1ca6251",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화상",
    title:
      "같은 반직선 조건과 거리의 합의 배수 조건으로 가능한 점의 좌표 모두 구하기",
    insight:
      "반직선 $\\overrightarrow{\\mathrm{PA}}$와 $\\overrightarrow{\\mathrm{PB}}$가 같다는 조건은 점 $\\mathrm{P}$가 선분 $\\overline{\\mathrm{AB}}$ 바깥에 있다는 위치 조건으로 바꿔야 한다. 이때 $\\mathrm{P}$가 $\\mathrm{A}$ 쪽 바깥인지 $\\mathrm{B}$ 쪽 바깥인지에 따라 거리의 합 $\\overline{\\mathrm{PA}}+\\overline{\\mathrm{PB}}$를 나타내는 식이 달라진다. 두 경우를 각각 나누어 배수 조건과 거리 범위를 만족하는 정수 좌표를 빠짐없이 찾고 합쳐야 한다.",
    prerequisites: ["m1-02-01-c7", "m1-02-02-c1", "m1-02-01-c4"],
    template:
      "수직선 위에 두 점 $\\mathrm{A}$, $\\mathrm{B}$가 있고 그 좌표는 각각 $0$, $[[a]]$이다. 좌표가 정수인 점 $\\mathrm{P}$가 다음 조건을 모두 만족한다. (가) 반직선 $\\overrightarrow{\\mathrm{PA}}$와 반직선 $\\overrightarrow{\\mathrm{PB}}$는 같은 반직선이다. (나) $\\overline{\\mathrm{PA}}+\\overline{\\mathrm{PB}}$의 값은 $[[k]]$의 배수이다. (다) $\\overline{\\mathrm{PA}}\\le [[l]]$이다. 가능한 점 $\\mathrm{P}$의 좌표를 모두 구하시오. 답의 근거도 함께 쓰시오.",
    parameters: ["a", "k", "l"],
    domains: [{ name: "x", low: ["neg", ["int", "50"]], high: ["int", "50"] }],
    conditions: [
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "*",
            ["var", "x"],
            ["arithmetic", "-", ["var", "x"], ["var", "a"]],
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
              "+",
              ["call", "abs", [["var", "x"]]],
              [
                "call",
                "abs",
                [["arithmetic", "-", ["var", "x"], ["var", "a"]]],
              ],
            ],
            ["var", "k"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["call", "abs", [["var", "x"]]],
          ["var", "l"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [6, 4, 7],
        answer: ["-7", "-5", "-3", "-1", "7"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "점 $\\mathrm{P}$의 좌표를 $x$라 한다. 반직선 $\\overrightarrow{\\mathrm{PA}}$와 $\\overrightarrow{\\mathrm{PB}}$가 같으려면 $\\mathrm{A}$, $\\mathrm{B}$가 $\\mathrm{P}$에서 같은 쪽에 있어야 한다. 따라서 $\\mathrm{P}$는 선분 $\\mathrm{AB}$ 위에 있으면 안 되고, 양 끝점 $\\mathrm{A}$, $\\mathrm{B}$와 겹쳐도 반직선이 정해지지 않으므로 $x<0$ 또는 $x>6$이다.",
          "$x<0$이면 $\\overline{\\mathrm{PA}}=t$로 놓을 때 $\\overline{\\mathrm{PB}}=6+t$이고 합은 $6+2t=2(3+t)$이다. 이 값이 $4$의 배수이려면 $3+t$가 짝수여야 하므로 $t$는 홀수이다.",
          "(다)에서 $1\\le t\\le 7$이므로 $t=1,3,5,7$이다. 따라서 $x=-1,-3,-5,-7$이다. 경계인 $t=7$도 $\\overline{\\mathrm{PA}}\\le 7$을 만족하므로 포함한다.",
          "$x>6$이면 (다)에서 정수 $x\\le 7$이므로 $x=7$ 하나뿐이다. 이때 $\\overline{\\mathrm{PA}}+\\overline{\\mathrm{PB}}=7+1=8$이므로 $4$의 배수이다.",
          "검산하면 $x=-1,-3,-5,-7$에서 합은 각각 $8,12,16,20$으로 모두 $4$의 배수이다. $x=-2$ 같은 짝수 위치는 합이 $4$의 배수가 아니다. 따라서 답은 $-7,-5,-3,-1,7$이다.",
        ],
        methods: [
          {
            full: "(가)를 해석하여 $\\mathrm{P}$가 선분 $\\mathrm{AB}$ 밖에 있고 양 끝점도 제외됨을 밝혀 $x<0$ 또는 $x>6$을 얻는다. ($2$점)",
            partial:
              "선분 밖이라고만 쓰고 끝점 제외나 두 범위 구분이 없다. ($1$점)",
            alternative:
              "수직선 그림에서 $\\mathrm{A}$, $\\mathrm{B}$가 $\\mathrm{P}$의 같은 쪽에 있어야 한다고 설명한다. ($2$점)",
            error:
              "$\\mathrm{P}=\\mathrm{A}$ 또는 $\\mathrm{P}=\\mathrm{B}$를 포함하거나 선분 안쪽을 허용한다.",
          },
          {
            full: "$x<0$에서 합 $6+2t$를 세우고 $4$의 배수 조건과 $t\\le 7$로 $-1,-3,-5,-7$을 모두 구한다. ($2$점)",
            partial:
              "합은 바르게 세웠으나 일부 값을 빠뜨리거나 $t=7$을 빠뜨린다. ($1$점)",
            alternative:
              "$t=1$부터 $7$까지 합 $8,10,12,14,16,18,20$을 나열하여 $4$의 배수를 고른다. ($2$점)",
            error: "$t$가 짝수일 때 합이 $4$의 배수라고 판단한다.",
          },
          {
            full: "$x>6$에서 $x\\le 7$로 $x=7$을 찾고 합 $8$을 확인한다. ($2$점)",
            partial: "$x=7$을 찾았으나 합을 확인하지 않는다. ($1$점)",
            alternative:
              "$x=7$을 대입하여 직접 확인하고 $x=7$만 가능하다고 쓴다. ($2$점)",
            error: "$x>6$ 쪽을 아예 빠뜨리거나 $x=7$을 경계라서 제외한다.",
          },
        ],
      },
      {
        values: [5, 3, 8],
        answer: ["-8", "-5", "-2", "7"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "점 $\\mathrm{P}$의 좌표를 $x$라 한다. 반직선 $\\overrightarrow{\\mathrm{PA}}$와 $\\overrightarrow{\\mathrm{PB}}$가 같으려면 $\\mathrm{P}$는 선분 $\\mathrm{AB}$ 밖에 있어야 하고 끝점과도 겹치지 않아야 한다. 따라서 $x<0$ 또는 $x>5$이다.",
          "$x<0$에서 $\\overline{\\mathrm{PA}}=t$로 놓으면 $\\overline{\\mathrm{PB}}=5+t$이고 합은 $5+2t$이다. (다)에서 $1\\le t\\le 8$이다.",
          "$t=1,2,\\dots,8$에 대한 합은 $7,9,11,13,15,17,19,21$이다. 이 중 $3$의 배수는 $9,15,21$이므로 $t=2,5,8$이고 $x=-2,-5,-8$이다. 경계인 $t=8$도 포함한다.",
          "$x>5$이면 $x\\le 8$이므로 $x=6,7,8$이다. 합은 $2x-5$이므로 각각 $7,9,11$이다. 이 중 $3$의 배수는 $9$뿐이므로 $x=7$이다.",
          "따라서 답은 $-8,-5,-2,7$이다. $x=-1$ 같은 값은 합이 $7$이라 $3$의 배수가 아니므로 제외된다.",
        ],
        methods: [
          {
            full: "(가)를 해석하여 $x<0$ 또는 $x>5$를 얻고 끝점을 제외한다. ($2$점)",
            partial: "한쪽 범위만 쓰거나 끝점 제외가 없다. ($1$점)",
            alternative:
              "수직선 그림으로 두 점이 $\\mathrm{P}$의 같은 쪽에 있어야 함을 설명한다. ($2$점)",
            error:
              "$\\mathrm{P}$가 선분 $\\mathrm{AB}$ 안에 있는 경우를 포함한다.",
          },
          {
            full: "$x<0$에서 합 $5+2t$와 $t\\le 8$을 이용해 $-2,-5,-8$을 모두 구한다. ($2$점)",
            partial:
              "합은 세웠으나 값을 일부 빠뜨리거나 $t=8$을 빠뜨린다. ($1$점)",
            alternative:
              "$t=1$부터 $8$까지 합을 나열하고 $3$의 배수를 고른다. ($2$점)",
            error: "합을 $2t+5$ 대신 $2t$나 $t+5$로 계산한다.",
          },
          {
            full: "$x=6,7,8$의 합 $7,9,11$을 구해 $x=7$만 가능함을 보인다. ($2$점)",
            partial: "$x=7$만 쓰고 다른 값 확인이 없다. ($1$점)",
            alternative: "합 $2x-5$가 $3$의 배수인 조건을 직접 따진다. ($2$점)",
            error: "$x>5$ 쪽을 빠뜨린다.",
          },
        ],
      },
      {
        values: [8, 6, 10],
        answer: ["-8", "-5", "-2", "10"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "점 $\\mathrm{P}$의 좌표를 $x$라 한다. 반직선 $\\overrightarrow{\\mathrm{PA}}$와 $\\overrightarrow{\\mathrm{PB}}$가 같으려면 $\\mathrm{P}$는 선분 $\\mathrm{AB}$ 밖에 있고 양 끝점과 겹치지 않아야 하므로 $x<0$ 또는 $x>8$이다.",
          "$x<0$에서 $\\overline{\\mathrm{PA}}=t$로 놓으면 $\\overline{\\mathrm{PB}}=8+t$이고 합은 $8+2t$이다. (다)에서 $1\\le t\\le 10$이다.",
          "$t=1,2,\\dots,10$에 대한 합은 $10,12,14,16,18,20,22,24,26,28$이다. 이 중 $6$의 배수는 $12,18,24$이므로 $t=2,5,8$이고 $x=-2,-5,-8$이다.",
          "$x>8$이면 $x\\le 10$이므로 $x=9,10$이다. 합은 $2x-8$이므로 $x=9$일 때 $10$, $x=10$일 때 $12$이다. $6$의 배수는 $12$뿐이므로 $x=10$이고, 경계값이지만 (다)를 만족한다.",
          "따라서 답은 $-8,-5,-2,10$이다. $x=9$는 합이 $10$이라 $6$의 배수가 아니므로 제외된다.",
        ],
        methods: [
          {
            full: "(가)를 해석하여 $x<0$ 또는 $x>8$을 얻고 끝점을 제외한다. ($2$점)",
            partial: "한쪽 범위만 쓰거나 끝점 제외가 없다. ($1$점)",
            alternative:
              "그림이나 위치 관계로 두 점이 $\\mathrm{P}$의 같은 쪽에 있어야 함을 설명한다. ($2$점)",
            error: "$x=0$ 또는 $x=8$을 포함한다.",
          },
          {
            full: "$x<0$에서 합 $8+2t$와 $t\\le 10$을 이용해 $-2,-5,-8$을 모두 구한다. ($2$점)",
            partial: "합은 세웠으나 값을 일부 빠뜨린다. ($1$점)",
            alternative:
              "$t=1$부터 $10$까지 합을 나열하여 $6$의 배수를 고른다. ($2$점)",
            error:
              "$4$의 배수나 $3$의 배수와 혼동하여 $t=1,4,7,10$ 등을 고른다.",
          },
          {
            full: "$x=9,10$의 합 $10,12$를 구해 $x=10$만 가능함을 보인다. ($2$점)",
            partial: "$x=10$만 쓰고 $x=9$ 확인이 없다. ($1$점)",
            alternative: "합 $2x-8$이 $6$의 배수인 조건을 직접 따진다. ($2$점)",
            error: "$x=10$을 제외하거나 $x>8$ 쪽을 빠뜨린다.",
          },
        ],
      },
      {
        values: [9, 5, 12],
        answer: ["-8", "-3", "12"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "점 $\\mathrm{P}$의 좌표를 $x$라 한다. 반직선 $\\overrightarrow{\\mathrm{PA}}$와 $\\overrightarrow{\\mathrm{PB}}$가 같으려면 $\\mathrm{P}$는 선분 $\\mathrm{AB}$ 밖에 있고 양 끝점과 겹치지 않아야 하므로 $x<0$ 또는 $x>9$이다.",
          "$x<0$에서 $\\overline{\\mathrm{PA}}=t$로 놓으면 $\\overline{\\mathrm{PB}}=9+t$이고 합은 $9+2t$이다. (다)에서 $1\\le t\\le 12$이다.",
          "$t=1,2,\\dots,12$에 대한 합은 $11,13,15,17,19,21,23,25,27,29,31,33$이다. 이 중 $5$의 배수는 $15,25$이므로 $t=3,8$이고 $x=-3,-8$이다.",
          "$x>9$이면 $x\\le 12$이므로 $x=10,11,12$이다. 합은 $2x-9$이므로 각각 $11,13,15$이다. $5$의 배수는 $15$뿐이므로 $x=12$이고, 경계값이지만 (다)를 만족한다.",
          "따라서 답은 $-8,-3,12$이다. $t=13$은 합이 $35$로 $5$의 배수이지만 $\\overline{\\mathrm{PA}}\\le 12$를 넘으므로 제외된다.",
        ],
        methods: [
          {
            full: "(가)를 해석하여 $x<0$ 또는 $x>9$를 얻고 끝점을 제외한다. ($2$점)",
            partial: "한쪽 범위만 쓰거나 끝점 제외가 없다. ($1$점)",
            alternative:
              "그림이나 위치 관계로 두 점이 $\\mathrm{P}$의 같은 쪽에 있어야 함을 설명한다. ($2$점)",
            error: "선분 $\\mathrm{AB}$ 안의 점이나 끝점을 포함한다.",
          },
          {
            full: "$x<0$에서 합 $9+2t$와 $t\\le 12$를 이용해 $-3,-8$을 모두 구한다. ($2$점)",
            partial:
              "합은 세웠으나 한 값을 빠뜨리거나 $t\\le 12$ 확인이 없다. ($1$점)",
            alternative:
              "$t=1$부터 $12$까지 합을 나열하여 $5$의 배수를 고른다. ($2$점)",
            error: "$t=13$ 등 (다)를 넘는 값을 포함한다.",
          },
          {
            full: "$x=10,11,12$의 합 $11,13,15$를 구해 $x=12$만 가능함을 보인다. ($2$점)",
            partial: "$x=12$만 쓰고 다른 값 확인이 없다. ($1$점)",
            alternative: "합 $2x-9$가 $5$의 배수인 조건을 직접 따진다. ($2$점)",
            error: "$x=12$를 경계라서 제외하거나 $x>9$ 쪽을 빠뜨린다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m1-j10502-formula-0aae90b54b01",
    grade: "중1",
    section: "각",
    difficulty: "심화중",
    title:
      "세 직선이 한 점에서 만날 때 예각 조건과 배수 조건으로 각의 최솟값 복원",
    insight:
      "평각 $\\angle\\mathrm{AOD}$에서 세 각의 합이 $180^\\circ$임을 이용해 $\\angle\\mathrm{COD}$를 $\\angle\\mathrm{AOC}$의 여각 성질로 바꿔야 한다. 또 두 각이 각각 다른 수의 배수이고 $\\angle\\mathrm{AOB}<\\angle\\mathrm{BOC}$라는 순서 조건이 있어, 합이 큰 후보가 순서 조건 때문에 탈락하는 것을 확인하며 최댓값을 달성하는 경우를 찾아야 한다. 최적값의 달성과 후보의 완전성 점검이 필요하다.",
    prerequisites: ["m1-05-01-c4", "m1-05-01-c8"],
    template:
      "세 직선 $\\overleftrightarrow{\\mathrm{AD}}$, $\\overleftrightarrow{\\mathrm{BE}}$, $\\overleftrightarrow{\\mathrm{CF}}$가 한 점 $\\mathrm{O}$에서 만나고, 점 $\\mathrm{O}$를 시작점으로 하는 여섯 반직선 $\\overrightarrow{\\mathrm{OA}}$, $\\overrightarrow{\\mathrm{OB}}$, $\\overrightarrow{\\mathrm{OC}}$, $\\overrightarrow{\\mathrm{OD}}$, $\\overrightarrow{\\mathrm{OE}}$, $\\overrightarrow{\\mathrm{OF}}$가 이 순서로 한 바퀴 놓여 있다. 각 $\\angle\\mathrm{AOB}$, $\\angle\\mathrm{BOC}$, $\\angle\\mathrm{COD}$의 크기는 모두 $0^\\circ$보다 큰 자연수(도)이다. $\\angle\\mathrm{AOB}$는 $[[a]]^\\circ$의 배수이고 $\\angle\\mathrm{BOC}$는 $[[b]]^\\circ$의 배수이며, $\\angle\\mathrm{AOB}<\\angle\\mathrm{BOC}$이다. 또 $\\angle\\mathrm{AOC}$는 예각이다. 이때 $\\angle\\mathrm{COD}$의 크기가 될 수 있는 가장 작은 값을 구하고, 그 값이 최솟값임을 답의 근거와 함께 설명하시오.",
    parameters: ["a", "b"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "89"] },
      { name: "y", low: ["int", "1"], high: ["int", "89"] },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "+", ["var", "x"], ["var", "y"]],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "x"], ["var", "a"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "y"], ["var", "b"]],
          ["int", "0"],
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
    ],
    score: [
      "arithmetic",
      "-",
      ["arithmetic", "-", ["int", "180"], ["var", "x"]],
      ["var", "y"],
    ],
    reduction: "min",
    editions: [
      {
        values: [10, 14],
        answer: ["94"],
        branch: "조건을 만족하는 경우 11가지",
        steps: [
          "점 $\\mathrm{A}$, $\\mathrm{O}$, $\\mathrm{D}$가 한 직선 위에 있으므로 $\\angle\\mathrm{AOB}+\\angle\\mathrm{BOC}+\\angle\\mathrm{COD}=180^\\circ$이다. 따라서 $\\angle\\mathrm{COD}$는 $180^\\circ$에서 $\\angle\\mathrm{AOC}$를 뺀 값이고, $\\angle\\mathrm{AOC}$가 클수록 $\\angle\\mathrm{COD}$는 작아진다.",
          "$\\angle\\mathrm{AOB}=a^\\circ$, $\\angle\\mathrm{BOC}=b^\\circ$로 두면 $a$는 $10$의 배수, $b$는 $14$의 배수이고 $a<b$이다. $\\angle\\mathrm{AOC}=a+b$가 예각이므로 $a+b$는 $90$보다 작은 자연수, 곧 $a+b\\le 89$이다.",
          "$b$의 값마다 조건을 만족하는 가장 큰 $a$를 찾는다. $b=14$이면 $a=10$으로 합은 $24$, $b=28$이면 $a=20$으로 합은 $48$, $b=42$이면 $a=40$으로 합은 $82$이다.",
          "$b=56$이면 $a\\le 33$이므로 $a=30$이고 합은 $86$, $b=70$이면 $a\\le 19$이므로 $a=10$이고 합은 $80$이다. $b=84$이면 $a\\le 5$이어야 하는데 $10$의 배수가 없어 불가능하며, $b\\ge 98$은 $a+b\\le 89$에 어긋난다. 따라서 가능한 $b$를 모두 살폈고 $a+b$의 최댓값은 $86$이다.",
          "그러므로 $\\angle\\mathrm{COD}$의 최솟값은 $180^\\circ-86^\\circ=94^\\circ$이다. 이때 $a=30$, $b=56$은 $30<56$이고 합이 $86<90$이므로 모든 조건을 만족하여 실제로 달성된다.",
        ],
        methods: [
          {
            full: "일직선 위의 세 각의 합이 $180^\\circ$임을 이용해 $\\angle\\mathrm{COD}=180^\\circ-(a+b)$로 쓰고, $a+b$가 최대일 때 최소임을 밝힌다. ($2$점)",
            partial:
              "합이 $180^\\circ$임은 썼으나 최소가 되려면 $a+b$가 최대여야 한다는 연결이 없다. ($1$점)",
            alternative:
              "$\\angle\\mathrm{COD}$를 직접 $180^\\circ-\\angle\\mathrm{AOC}$로 두고 $\\angle\\mathrm{AOC}$를 최대로 만드는 풀이도 인정한다.",
            error:
              "예각 조건을 $a+b\\le 90$으로 써서 $90$을 포함하거나 직각을 허용한다.",
          },
          {
            full: "$a=10k$, $b=14m$, $a<b$, $a+b\\le 89$로 제한하고 $b=14,28,42,56,70,84$를 모두 검토하여 각 경우의 최대 합을 구한다. ($2$점)",
            partial:
              "조건은 바르게 세웠으나 $b$ 후보 일부를 빠뜨리거나 $b=84$ 불가능 확인이 없다. ($1$점)",
            alternative:
              "$a+b$가 $86$ 초과 $89$ 이하인 값 후보를 직접 따져 불가능함을 보이는 풀이도 인정한다.",
            error:
              "$b=42$에서 $a<b$ 때문에 $a=40$이 최대인데 $a=42$를 쓰거나, $b=56$에서 $a=40$을 써서 합 $96$으로 계산한다.",
          },
          {
            full: "최대 합 $86$을 찾고 $\\angle\\mathrm{COD}=94^\\circ$를 구한 뒤 $a=30$, $b=56$이 모든 조건을 만족함을 검산한다. ($2$점)",
            partial:
              "$86$ 또는 $94^\\circ$는 얻었으나 달성 가능 여부의 검산이나 최솟값 근거가 없다. ($1$점)",
            alternative:
              "표나 순서쌍 목록으로 정리하여 최댓값을 확인하는 풀이도 인정한다.",
            error: "합의 최댓값 $86$ 대신 $a+b=82$를 최댓값으로 오인한다.",
          },
        ],
      },
      {
        values: [12, 15],
        answer: ["93"],
        branch: "조건을 만족하는 경우 9가지",
        steps: [
          "점 $\\mathrm{A}$, $\\mathrm{O}$, $\\mathrm{D}$가 한 직선 위에 있으므로 $\\angle\\mathrm{AOB}+\\angle\\mathrm{BOC}+\\angle\\mathrm{COD}=180^\\circ$이다. 그래서 $\\angle\\mathrm{AOB}$와 $\\angle\\mathrm{BOC}$의 합이 클수록 $\\angle\\mathrm{COD}$는 작아진다.",
          "$\\angle\\mathrm{AOB}=a^\\circ$, $\\angle\\mathrm{BOC}=b^\\circ$로 두면 $a$는 $12$의 배수, $b$는 $15$의 배수이고 $a<b$이다. $\\angle\\mathrm{AOC}$가 예각이므로 $a+b\\le 89$이다.",
          "$b=15$이면 $a=12$로 합은 $27$, $b=30$이면 $a=24$로 합은 $54$, $b=45$이면 $a\\le 44$이므로 $a=36$으로 합은 $81$이다.",
          "$b=60$이면 $a\\le 29$이므로 $a=24$로 합은 $84$, $b=75$이면 $a\\le 14$이므로 $a=12$로 합은 $87$이다. $b\\ge 90$이면 $a+b\\le 89$를 만족할 수 없으므로 더 살필 후보가 없고, 합의 최댓값은 $87$이다.",
          "따라서 $\\angle\\mathrm{COD}$의 최솟값은 $180^\\circ-87^\\circ=93^\\circ$이다. $a=12$, $b=75$는 $12<75$이고 합이 $87<90$이므로 실제로 가능하다.",
        ],
        methods: [
          {
            full: "세 각의 합이 $180^\\circ$임을 이용해 $\\angle\\mathrm{COD}=180^\\circ-(a+b)$를 세우고 $a+b$를 최대로 만들면 된다고 설명한다. ($2$점)",
            partial:
              "식은 세웠으나 최소와 최대의 관계 설명이 부족하다. ($1$점)",
            alternative:
              "$\\angle\\mathrm{AOC}$를 하나의 값으로 보고 $180^\\circ-\\angle\\mathrm{AOC}$를 최소화하는 풀이도 인정한다.",
            error: "예각 조건에서 $a+b=90$을 허용한다.",
          },
          {
            full: "$a=12k$, $b=15m$, $a<b$, $a+b\\le 89$ 아래에서 $b=15,30,45,60,75$를 모두 검토하고 $b\\ge 90$이 불가능함을 밝힌다. ($2$점)",
            partial:
              "후보 검토는 했으나 $b\\ge 90$ 불가능 설명 또는 일부 경우가 빠졌다. ($1$점)",
            alternative:
              "$a+b$가 $87$ 초과 $89$ 이하인 값이 $3$의 배수 조건 등으로 불가능함을 보이는 풀이도 인정한다.",
            error:
              "$b=60$에서 $a=36$을 써서 합 $96$으로 계산하여 $89$ 이하 조건을 어긴다.",
          },
          {
            full: "최대 합 $87$, $\\angle\\mathrm{COD}=93^\\circ$를 구하고 $a=12$, $b=75$가 조건을 만족함을 검산한다. ($2$점)",
            partial: "값만 제시하고 검산 또는 최소성 근거가 없다. ($1$점)",
            alternative:
              "표로 각 $b$에서의 최대 합을 정리하여 비교하는 풀이도 인정한다.",
            error: "$b=60$, $a=24$의 합 $84$를 최댓값으로 오인한다.",
          },
        ],
      },
      {
        values: [15, 20],
        answer: ["105"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "점 $\\mathrm{A}$, $\\mathrm{O}$, $\\mathrm{D}$가 한 직선 위에 있으므로 $\\angle\\mathrm{AOB}+\\angle\\mathrm{BOC}+\\angle\\mathrm{COD}=180^\\circ$이다. $\\angle\\mathrm{COD}$를 가장 작게 하려면 앞의 두 각의 합을 가장 크게 해야 한다.",
          "$\\angle\\mathrm{AOB}=a^\\circ$, $\\angle\\mathrm{BOC}=b^\\circ$로 두면 $a$는 $15$의 배수, $b$는 $20$의 배수이고 $a<b$이다. $\\angle\\mathrm{AOC}$가 예각이므로 $a+b\\le 89$이다.",
          "$b=20$이면 $a=15$로 합은 $35$, $b=40$이면 $a=30$으로 합은 $70$, $b=60$이면 $a\\le 29$이므로 $a=15$로 합은 $75$이다. $b=80$이면 $a\\le 9$이어야 하는데 $15$의 배수가 없어 불가능하고, $b\\ge 100$도 불가능하다.",
          "$a+b$는 $5$의 배수이므로 $75$보다 큰 후보는 $80$과 $85$뿐이다. $80$은 $a=60$, $b=20$이고 $85$는 $a=45$, $b=40$이어서 모두 $a<b$에 어긋난다. 따라서 합의 최댓값은 $75$이다.",
          "그러므로 $\\angle\\mathrm{COD}$의 최솟값은 $180^\\circ-75^\\circ=105^\\circ$이다. $a=15$, $b=60$은 $15<60$이고 합이 $75<90$이므로 실제로 가능하다.",
        ],
        methods: [
          {
            full: "세 각의 합 $180^\\circ$로 $\\angle\\mathrm{COD}=180^\\circ-(a+b)$를 세우고 $a+b$의 최대가 필요함을 설명한다. ($2$점)",
            partial: "식만 있고 최소와 최대의 연결 설명이 없다. ($1$점)",
            alternative:
              "$\\angle\\mathrm{AOC}$의 최댓값을 먼저 구하는 풀이도 인정한다.",
            error: "예각의 범위를 $a+b\\le 90$으로 잘못 잡는다.",
          },
          {
            full: "$a=15k$, $b=20m$, $a<b$, $a+b\\le 89$ 아래에서 $b=20,40,60,80$을 검토하고 $75$ 초과 후보 $80$, $85$가 불가능함을 보인다. ($2$점)",
            partial:
              "$b$ 후보 일부만 검토하거나 $80$, $85$ 제외 근거가 부족하다. ($1$점)",
            alternative: "$b$별 가능한 $a$를 열거하는 풀이도 인정한다.",
            error:
              "$a<b$ 조건을 놓쳐 $a=60$, $b=20$ 또는 $a=45$, $b=40$을 허용한다.",
          },
          {
            full: "최대 합 $75$, $\\angle\\mathrm{COD}=105^\\circ$를 구하고 $a=15$, $b=60$이 조건을 만족함을 검산한다. ($2$점)",
            partial: "값은 맞으나 달성 여부나 최소성 근거가 빠졌다. ($1$점)",
            alternative: "표로 정리하여 비교하는 풀이도 인정한다.",
            error: "$b=40$, $a=30$의 합 $70$을 최댓값으로 오인한다.",
          },
        ],
      },
      {
        values: [9, 16],
        answer: ["91"],
        branch: "조건을 만족하는 경우 11가지",
        steps: [
          "점 $\\mathrm{A}$, $\\mathrm{O}$, $\\mathrm{D}$가 한 직선 위에 있으므로 $\\angle\\mathrm{AOB}+\\angle\\mathrm{BOC}+\\angle\\mathrm{COD}=180^\\circ$이다. 앞의 두 각의 합이 가장 클 때 $\\angle\\mathrm{COD}$가 가장 작다.",
          "$\\angle\\mathrm{AOB}=a^\\circ$, $\\angle\\mathrm{BOC}=b^\\circ$로 두면 $a$는 $9$의 배수, $b$는 $16$의 배수이고 $a<b$이다. $\\angle\\mathrm{AOC}$가 예각이므로 $a+b\\le 89$이다.",
          "$b=16$이면 $a=9$로 합은 $25$, $b=32$이면 $a=27$로 합은 $59$, $b=48$이면 $a=36$으로 합은 $84$이다. $b=64$이면 $a\\le 25$이므로 $a=18$로 합은 $82$이다.",
          "$b=80$이면 $a\\le 9$이므로 $a=9$이고 합은 $89$이다. 이 값은 예각 조건의 경계인 $89$를 포함하여 허용되며, $a+b$는 $89$보다 클 수 없으므로 최댓값은 $89$이다. $b\\ge 96$은 불가능하다.",
          "그러므로 $\\angle\\mathrm{COD}$의 최솟값은 $180^\\circ-89^\\circ=91^\\circ$이다. $a=9$, $b=80$은 $9<80$이고 합이 $89<90$이므로 실제로 가능하다.",
        ],
        methods: [
          {
            full: "세 각의 합 $180^\\circ$로 $\\angle\\mathrm{COD}=180^\\circ-(a+b)$를 세우고 $a+b$를 최대로 해야 함을 설명한다. ($2$점)",
            partial:
              "식은 있으나 최대 합과 최소 각의 연결이 불충분하다. ($1$점)",
            alternative:
              "$\\angle\\mathrm{AOC}$를 최대로 하는 관점의 풀이도 인정한다.",
            error: "예각 조건을 $a+b<89$로 잘못 써서 경계값 $89$를 제외한다.",
          },
          {
            full: "$a=9k$, $b=16m$, $a<b$, $a+b\\le 89$ 아래에서 $b=16,32,48,64,80$을 모두 검토하고 $b\\ge 96$이 불가능함을 밝힌다. ($2$점)",
            partial:
              "일부 $b$를 빠뜨리거나 $b=80$의 가능 여부 판단이 불완전하다. ($1$점)",
            alternative:
              "상한 $89$에서 시작해 달성 가능성을 확인하는 풀이도 인정한다.",
            error:
              "$b=80$에서 $a=9$를 버리거나 $a=18$을 써서 합 $98$로 계산한다.",
          },
          {
            full: "최대 합 $89$, $\\angle\\mathrm{COD}=91^\\circ$를 구하고 $a=9$, $b=80$이 조건을 만족함을 검산한다. ($2$점)",
            partial: "답은 맞으나 달성 여부 또는 최소성 근거가 없다. ($1$점)",
            alternative:
              "표 정리 또는 상한 $89$ 달성 확인으로 최소성을 보이는 풀이도 인정한다.",
            error: "$b=48$, $a=36$의 합 $84$를 최댓값으로 오인한다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m1-j10502-formula-1b8f369d1d0b",
    grade: "중1",
    section: "각",
    difficulty: "심화상",
    title:
      "수직 반직선의 위치 판별과 각의 이등분선으로 각 복원 후 최댓값 구하기",
    insight:
      "$\\overrightarrow{\\mathrm{OC}}$에 수직인 반직선 $\\overrightarrow{\\mathrm{OD}}$의 위치는 $x<90$인지 $x>90$인지에 따라 달라진다. 학생은 두 경우를 모두 빠짐없이 나누어 $\\angle\\mathrm{MOD}$와 $\\angle\\mathrm{BOD}$를 $x$로 나타내야 한다. 그다음 배수 조건과 부등식 조건을 결합해 가능한 $x$를 역으로 복원하고, 그 가운데 최댓값을 찾는다. 이때 큰 $x$가 실제로 두 조건을 모두 만족하는지 확인해야 한다.",
    prerequisites: ["m1-05-01-c8", "m1-01-01-c1", "m1-02-02-c5"],
    template:
      "직선 위의 두 점 $\\mathrm{A}$, $\\mathrm{B}$ 사이에 점 $\\mathrm{O}$가 있어 $\\angle\\mathrm{AOB}$는 평각이다. 직선의 한쪽에 반직선 $\\overrightarrow{\\mathrm{OC}}$를 그어 $\\angle\\mathrm{AOC}=x^\\circ$가 되게 한다. 이때 $x$는 $90$이 아닌 자연수이고 $x<180$이다. 같은 쪽에 $\\overrightarrow{\\mathrm{OC}}\\perp\\overrightarrow{\\mathrm{OD}}$가 되도록 반직선 $\\overrightarrow{\\mathrm{OD}}$를 긋고, $\\angle\\mathrm{AOC}$의 이등분선을 $\\overrightarrow{\\mathrm{OM}}$이라 하자. $\\angle\\mathrm{MOD}$의 크기는 도 단위로 $[[p]]$의 배수인 자연수이고, $\\angle\\mathrm{BOD}<[[q]]^\\circ$이다. 이때 가능한 $x$의 최댓값을 구하시오. $\\overrightarrow{\\mathrm{OD}}$의 위치가 달라지는 경우를 모두 나누어 따지고, 그 값이 조건을 만족하며 더 큰 값은 불가능한 근거를 서술하시오.",
    parameters: ["p", "q"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "179"] }],
    conditions: [
      [
        "compare",
        ["!="],
        [
          ["var", "x"],
          ["int", "90"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "x"], ["int", "2"]],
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
                ["<"],
                [
                  ["var", "x"],
                  ["int", "90"],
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
                      ["int", "90"],
                      ["arithmetic", "//", ["var", "x"], ["int", "2"]],
                    ],
                    ["var", "p"],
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
                [">"],
                [
                  ["var", "x"],
                  ["int", "90"],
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
                      "-",
                      ["int", "90"],
                      ["arithmetic", "//", ["var", "x"], ["int", "2"]],
                    ],
                    ["var", "p"],
                  ],
                  ["int", "0"],
                ],
              ],
              [
                "compare",
                ["<"],
                [
                  ["arithmetic", "-", ["int", "270"], ["var", "x"]],
                  ["var", "q"],
                ],
              ],
            ],
          ],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "max",
    editions: [
      {
        values: [10, 120],
        answer: ["160"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "$\\overrightarrow{\\mathrm{OA}}$에서 잰 각으로 $\\overrightarrow{\\mathrm{OC}}$는 $x^\\circ$이고 이등분선 $\\overrightarrow{\\mathrm{OM}}$은 $\\left(\\frac{x}{2}\\right)^\\circ$이다. $\\angle\\mathrm{MOD}$가 자연수이려면 $\\frac{x}{2}$가 정수여야 하므로 $x=2k$로 둔다.",
          "$\\overrightarrow{\\mathrm{OC}}\\perp\\overrightarrow{\\mathrm{OD}}$이고 같은 쪽이므로 $x<90$이면 $\\overrightarrow{\\mathrm{OD}}$는 $\\overrightarrow{\\mathrm{OA}}$에서 $(x+90)^\\circ$ 위치에 있다. $x>90$이면 $(x+90)^\\circ$가 $180^\\circ$를 넘어 같은 쪽에 놓이지 않으므로 $(x-90)^\\circ$ 위치에 있다.",
          "$x<90$일 때 $\\angle\\mathrm{MOD}=(x+90)-\\frac{x}{2}=90+k$, $\\angle\\mathrm{BOD}=180-(x+90)=90-x$이다. $90+k$가 $10$의 배수이면 $k$가 $10$의 배수, 곧 $x$가 $20$의 배수이다. $x<90$에서 가장 큰 값은 $x=80$이다.",
          "$x>90$일 때 $\\angle\\mathrm{MOD}=\\frac{x}{2}-(x-90)=90-k$, $\\angle\\mathrm{BOD}=180-(x-90)=270-x$이다. $270-x<120$에서 $x>150$이므로 $76\\le k\\le 89$이고, $90-k$가 $10$의 배수인 자연수이면 $k=80$, 곧 $x=160$이다.",
          "$x=160$이면 $\\angle\\mathrm{MOD}=10^\\circ$, $\\angle\\mathrm{BOD}=110^\\circ<120^\\circ$로 조건을 만족한다. $161$ 이상 $179$ 이하에는 $20$의 배수가 없으므로 더 큰 $x$는 불가능하고 최댓값은 $160$이다.",
        ],
        methods: [
          {
            full: "$\\overrightarrow{\\mathrm{OD}}$의 위치를 $x<90$, $x>90$ 두 경우로 나누고 각 경우의 $\\angle\\mathrm{MOD}$와 $\\angle\\mathrm{BOD}$를 $x$로 옳게 나타냄 ($2$점)",
            partial:
              "두 경우 중 하나만 옳게 나타내거나 $\\angle\\mathrm{MOD}$, $\\angle\\mathrm{BOD}$ 중 한 가지만 옳게 구함 ($1$점)",
            alternative:
              "각을 그림 위에서 $\\angle\\mathrm{COD}=90^\\circ$와 $\\angle\\mathrm{MOC}=\\frac{x}{2}^\\circ$의 합 또는 차로 구해도 동일하게 인정",
            error:
              "$\\overrightarrow{\\mathrm{OD}}$를 $x+90$ 위치 한 가지로만 보아 $x>90$인 경우를 빠뜨림",
          },
          {
            full: "$x$가 짝수이며 $20$의 배수임과 $\\angle\\mathrm{BOD}<120^\\circ$에서 $x>150$을 구하여 두 경우의 후보를 완전하게 제한함 ($2$점)",
            partial:
              "한 경우의 후보만 제한하거나 $x>150$ 또는 $20$의 배수 조건 중 하나만 사용 ($1$점)",
            alternative:
              "$\\angle\\mathrm{MOD}=10,20,30,\\dots$를 직접 대입하여 $x$를 구하는 방식도 모든 경우를 다루면 인정",
            error:
              "$x=170$ 등 $x>150$인 값 중 배수 조건을 확인하지 않고 최댓값으로 택함",
          },
          {
            full: "$x=160$에서 $\\angle\\mathrm{MOD}=10^\\circ$, $\\angle\\mathrm{BOD}=110^\\circ$를 검산하고 더 큰 값이 불가능한 이유를 서술함 ($2$점)",
            partial:
              "검산만 하고 더 큰 값이 불가능한 이유가 없거나 그 반대 ($1$점)",
            alternative:
              "$k$의 범위 $76\\le k\\le 89$에서 $10$의 배수가 $80$뿐임을 보이는 설명도 인정",
            error: "$x=180$ 등 $x<180$ 조건에 어긋나는 값을 후보에 포함",
          },
        ],
      },
      {
        values: [15, 150],
        answer: ["150"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "$\\overrightarrow{\\mathrm{OA}}$에서 잰 각으로 $\\overrightarrow{\\mathrm{OC}}$는 $x^\\circ$이고 $\\overrightarrow{\\mathrm{OM}}$은 $\\left(\\frac{x}{2}\\right)^\\circ$이다. $\\angle\\mathrm{MOD}$가 자연수이므로 $x=2k$로 둔다.",
          "$x<90$이면 $\\overrightarrow{\\mathrm{OD}}$는 $(x+90)^\\circ$ 위치에 있고, $x>90$이면 $(x-90)^\\circ$ 위치에 있다. 두 위치가 서로 다르므로 경우를 나누어 따진다.",
          "$x<90$일 때 $\\angle\\mathrm{MOD}=90+k$이고 $\\angle\\mathrm{BOD}=90-x$이다. $90+k$가 $15$의 배수이면 $k$가 $15$의 배수, 곧 $x$가 $30$의 배수이다. $x<90$에서 가장 큰 값은 $x=60$이다.",
          "$x>90$일 때 $\\angle\\mathrm{MOD}=90-k$, $\\angle\\mathrm{BOD}=270-x$이다. $270-x<150$에서 $x>120$이므로 $61\\le k\\le 89$이다. $90-k$가 $15$의 배수인 자연수이면 $k=75$, 곧 $x=150$이다.",
          "$x=150$이면 $\\angle\\mathrm{MOD}=15^\\circ$, $\\angle\\mathrm{BOD}=120^\\circ<150^\\circ$이다. 다음 $30$의 배수는 $180$인데 $x<180$에 어긋나므로 더 큰 값은 불가능하고 최댓값은 $150$이다.",
        ],
        methods: [
          {
            full: "$\\overrightarrow{\\mathrm{OD}}$의 두 위치를 구분하고 각 경우의 $\\angle\\mathrm{MOD}$, $\\angle\\mathrm{BOD}$를 옳게 나타냄 ($2$점)",
            partial: "한 경우만 옳게 나타냄 ($1$점)",
            alternative: "각의 합과 차를 그림으로 설명하는 풀이도 인정",
            error:
              "$x>90$일 때도 $\\angle\\mathrm{MOD}=90+\\frac{x}{2}$로 계산",
          },
          {
            full: "$x$가 $30$의 배수임과 $x>120$을 이용하여 두 경우의 후보를 완전하게 제한함 ($2$점)",
            partial:
              "배수 조건 또는 범위 조건 중 하나만 사용하거나 한 경우만 다룸 ($1$점)",
            alternative:
              "$\\angle\\mathrm{MOD}=15,30,45,\\dots$를 차례로 대입하여 $x$를 찾는 풀이도 인정",
            error: "$x=60$을 최댓값으로 답함(두 번째 경우를 빠뜨림)",
          },
          {
            full: "$x=150$을 검산하고 $180$이 조건에 어긋나 더 큰 값이 없음을 서술함 ($2$점)",
            partial: "검산 또는 불가능 근거 중 한 가지만 서술 ($1$점)",
            alternative:
              "$k=75$ 다음 $15$의 배수 $k=90$이 $x=180$이 됨을 설명하는 풀이도 인정",
            error:
              "$\\angle\\mathrm{BOD}=120^\\circ$를 $150^\\circ$ 이상으로 잘못 계산하여 $x=150$을 제외",
          },
        ],
      },
      {
        values: [8, 100],
        answer: ["76"],
        branch: "조건을 만족하는 경우 5가지",
        steps: [
          "$\\overrightarrow{\\mathrm{OA}}$에서 잰 각으로 $\\overrightarrow{\\mathrm{OC}}$는 $x^\\circ$이고 $\\overrightarrow{\\mathrm{OM}}$은 $\\left(\\frac{x}{2}\\right)^\\circ$이다. $\\angle\\mathrm{MOD}$가 자연수이려면 $x$가 짝수여야 하므로 $x=2k$로 둔다.",
          "$x<90$이면 $\\overrightarrow{\\mathrm{OD}}$는 $(x+90)^\\circ$ 위치, $x>90$이면 $(x-90)^\\circ$ 위치에 있다.",
          "$x>90$일 때 $\\angle\\mathrm{BOD}=270-x<100$에서 $x>170$이므로 $x$는 짝수 $172$, $174$, $176$, $178$이고 $k=86,87,88,89$이다. $\\angle\\mathrm{MOD}=90-k$는 $4,3,2,1$이다. 이 값 중 $8$의 배수가 없으므로 이 경우는 불가능하다.",
          "$x<90$일 때 $\\angle\\mathrm{BOD}=90-x<100^\\circ$는 항상 성립한다. $\\angle\\mathrm{MOD}=90+k$가 $8$의 배수이어야 하고 $k\\le 44$이므로 $90+k\\le 134$이다. $8$의 배수 중 $90+k$ 이하의 가장 큰 값은 $128$이고 이때 $k=38$이므로 $x=76$이다.",
          "$x=76$이면 $\\angle\\mathrm{MOD}=128^\\circ=8\\times 16$, $\\angle\\mathrm{BOD}=14^\\circ<100^\\circ$이다. $k=39$, $40$, $\\dots$, $44$이면 $90+k$는 $129$ 이상 $134$ 이하여서 $8$의 배수가 없으므로 더 큰 값은 불가능하고 최댓값은 $76$이다.",
        ],
        methods: [
          {
            full: "두 위치의 경우를 나누고 $x>90$에서 $x>170$을 유도하여 짝수 후보를 모두 제시함 ($2$점)",
            partial: "경우 나눔 또는 $x>170$ 중 한 가지만 옳음 ($1$점)",
            alternative:
              "$\\angle\\mathrm{MOD}$가 $8,16,\\dots$일 때 $x$를 역산하여 범위와 비교하는 풀이도 인정",
            error: "$x>90$인 경우를 가능하다고 보고 $x=178$ 등을 답으로 선택",
          },
          {
            full: "$x>90$ 경우에서 $\\angle\\mathrm{MOD}$가 $1$ 이상 $4$ 이하임을 보여 불가능함을 완전하게 밝히고, $x<90$ 경우에서 $8$의 배수 조건을 옳게 사용함 ($2$점)",
            partial: "한 경우만 완전하게 처리 ($1$점)",
            alternative:
              "$x<90$에서 $90+k$가 $8$의 배수인 값을 $128$, $120$, $\\dots$로 내려가며 찾는 풀이도 인정",
            error:
              "$\\angle\\mathrm{MOD}$가 자연수이기만 하면 된다고 보고 $8$의 배수 조건을 빠뜨림",
          },
          {
            full: "$x=76$에서 $\\angle\\mathrm{MOD}=128^\\circ$, $\\angle\\mathrm{BOD}=14^\\circ$를 검산하고 더 큰 짝수 $x$가 불가능한 근거를 서술함 ($2$점)",
            partial: "검산 또는 근거 중 한 가지만 서술 ($1$점)",
            alternative:
              "$k=39$ 이상 $44$ 이하에서 $90+k$가 $8$의 배수가 아님을 표로 보이는 풀이도 인정",
            error: "$x=88$ 등 $90$ 미만 큰 값을 배수 확인 없이 택함",
          },
        ],
      },
      {
        values: [12, 110],
        answer: ["84"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overrightarrow{\\mathrm{OA}}$에서 잰 각으로 $\\overrightarrow{\\mathrm{OC}}$는 $x^\\circ$이고 $\\overrightarrow{\\mathrm{OM}}$은 $\\left(\\frac{x}{2}\\right)^\\circ$이다. $\\angle\\mathrm{MOD}$가 자연수이므로 $x=2k$로 둔다.",
          "$x<90$이면 $\\overrightarrow{\\mathrm{OD}}$는 $(x+90)^\\circ$ 위치, $x>90$이면 $(x-90)^\\circ$ 위치에 있다.",
          "$x>90$일 때 $\\angle\\mathrm{BOD}=270-x<110$에서 $x>160$이므로 $x$는 짝수 $162$ 이상 $178$ 이하이고 $k$는 $81$ 이상 $89$ 이하이다. $\\angle\\mathrm{MOD}=90-k$는 $1$ 이상 $9$ 이하이므로 $12$의 배수가 없다. 따라서 이 경우는 불가능하다.",
          "$x<90$일 때 $\\angle\\mathrm{BOD}=90-x<110^\\circ$는 항상 성립한다. $\\angle\\mathrm{MOD}=90+k$가 $12$의 배수이고 $90+k\\le 134$이므로 가장 큰 값은 $132$이고 이때 $k=42$, 곧 $x=84$이다.",
          "$x=84$이면 $\\angle\\mathrm{MOD}=132^\\circ=12\\times 11$, $\\angle\\mathrm{BOD}=6^\\circ<110^\\circ$이다. $90+k$가 $133$ 또는 $134$이면 $12$의 배수가 아니므로 더 큰 값은 불가능하고 최댓값은 $84$이다.",
        ],
        methods: [
          {
            full: "두 위치의 경우를 나누고 $x>90$에서 $x>160$과 $\\angle\\mathrm{MOD}$의 범위를 옳게 구함 ($2$점)",
            partial: "경우 나눔 또는 범위 중 한 가지만 옳음 ($1$점)",
            alternative:
              "$\\angle\\mathrm{MOD}$를 $12$, $24$, $\\dots$로 두고 $x$를 역산하여 범위와 비교하는 풀이도 인정",
            error:
              "$x>90$인 경우에서 $\\angle\\mathrm{BOD}$를 $90-x$로 잘못 계산",
          },
          {
            full: "$x>90$ 경우가 불가능함을 완전하게 밝히고 $x<90$ 경우에서 $12$의 배수 조건으로 후보를 제한함 ($2$점)",
            partial: "한 경우만 완전하게 처리 ($1$점)",
            alternative:
              "$90+k$의 가능한 최댓값 $134$ 이하의 $12$의 배수를 직접 나열하는 풀이도 인정",
            error: "$x=88$ 등을 배수 확인 없이 최댓값으로 선택",
          },
          {
            full: "$x=84$에서 $\\angle\\mathrm{MOD}=132^\\circ$, $\\angle\\mathrm{BOD}=6^\\circ$를 검산하고 더 큰 값이 불가능한 근거를 서술함 ($2$점)",
            partial: "검산 또는 근거 중 한 가지만 서술 ($1$점)",
            alternative:
              "$k=43$, $44$에서 $90+k$가 $12$의 배수가 아님을 보이는 풀이도 인정",
            error:
              "$\\angle\\mathrm{MOD}=132^\\circ$를 $12$의 배수가 아니라고 판단하여 $x=72$를 답으로 씀",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m1-j10504-formula-d3f239f6bf76",
    grade: "중1",
    section: "공간에서 평면의 위치 관계",
    difficulty: "심화상",
    title: "평행한 면 사이의 세 거리 복원과 겉넓이 최댓값",
    insight:
      "세 쌍의 평행한 면 사이의 거리가 직육면체의 세 모서리 길이임을 스스로 연결해야 한다. 합과 차이 조건에서 가능한 후보를 빠짐없이 찾고, 대소 조건으로 걸러낸 뒤 각 후보의 겉넓이를 비교해 최댓값을 달성하는 경우를 골라야 한다.",
    prerequisites: ["m1-03-06-c4", "m1-02-02-c5"],
    template:
      "직육면체에는 서로 평행한 면의 쌍이 세 쌍 있다. 각 쌍에서 두 평행한 면 사이의 거리는 모두 자연수이고 서로 다르다. 세 거리의 합은 $[[s]]$이고, 가장 긴 거리와 가장 짧은 거리의 차는 $[[d]]$이다. 이 조건을 만족시키는 직육면체의 겉넓이가 될 수 있는 값 중 가장 큰 값을 구하시오. 평행한 두 면 사이의 거리가 그 면에 수직인 모서리의 길이와 같음을 이용하여 풀이 과정과 답의 근거를 쓰시오.",
    parameters: ["s", "d"],
    domains: [
      { name: "a", low: ["int", "1"], high: ["int", "20"] },
      { name: "b", low: ["int", "1"], high: ["int", "20"] },
      { name: "c", low: ["int", "1"], high: ["int", "20"] },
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
        ["<"],
        [
          ["var", "b"],
          ["var", "c"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "+", ["var", "a"], ["var", "b"]],
            ["var", "c"],
          ],
          ["var", "s"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "-", ["var", "c"], ["var", "a"]],
          ["var", "d"],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "*",
      ["int", "2"],
      [
        "arithmetic",
        "+",
        [
          "arithmetic",
          "+",
          ["arithmetic", "*", ["var", "a"], ["var", "b"]],
          ["arithmetic", "*", ["var", "b"], ["var", "c"]],
        ],
        ["arithmetic", "*", ["var", "c"], ["var", "a"]],
      ],
    ],
    reduction: "max",
    editions: [
      {
        values: [18, 8],
        answer: ["184"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "평행한 두 면 사이의 거리는 그 면에 수직인 모서리의 길이와 같다. 따라서 직육면체의 세 모서리 길이를 서로 다른 자연수 $a<b<c$로 둘 수 있다.",
          "가장 긴 거리와 가장 짧은 거리의 차가 $8$이므로 $c=a+8$이다. 세 길이의 합이 $18$이므로 $b=18-a-(a+8)=10-2a$로 정리된다. 이로써 세 모서리가 $a$ 하나로 표현된다.",
          "$a<b$에서 $a<10-2a$이므로 $3a<10$이고, $a$는 자연수이므로 $a$는 $3$ 이하이다. $b<c$에서 $10-2a<a+8$이므로 $3a>2$이고, $a$는 $1$ 이상이다. 양 끝값 $a=1$과 $a=3$도 조건을 만족하므로 $a$는 $1$, $2$, $3$이다.",
          "이때 세 모서리는 $(1,8,9)$, $(2,6,10)$, $(3,4,11)$이고 모두 서로 다른 자연수이며 합이 $18$이다. 겉넓이는 $2(ab+bc+ca)$이고 각각 $2\\times 89=178$, $2\\times 92=184$, $2\\times 89=178$이다.",
          "세 값을 비교하면 가장 큰 겉넓이는 $184$이다. 후보는 $a$의 범위에서 빠짐없이 나왔으므로 다른 직육면체에서 더 큰 값은 나오지 않는다.",
        ],
        methods: [
          {
            full: "모서리를 $a<b<c$로 두고 $c=a+8$, $b=10-2a$로 한 문자로 정리한다. 평행한 면 사이의 거리가 수직인 모서리의 길이임을 밝힌다. ($2$점)",
            partial:
              "모서리를 문자로 두었으나 식 하나만 옳거나, 거리와 모서리 길이의 관계를 밝히지 않은 경우. ($1$점)",
            alternative:
              "합이 $18$인 서로 다른 세 자연수를 직접 나열하고 최대와 최소의 차가 $8$인 것을 가려내는 풀이도 동일하게 인정한다.",
            error:
              "$b=10-2a$를 $b=18-2a$로 쓰는 계산 실수, 또는 서로 다르다는 조건을 빠뜨리는 오류.",
          },
          {
            full: "부등식으로 $a$가 $1$ 이상 $3$ 이하임을 구하고 양끝값을 포함하여 후보 세 개를 빠짐없이 쓴다. ($2$점)",
            partial:
              "범위는 옳으나 후보가 하나 빠지거나 양끝값을 제외한 경우. ($1$점)",
            alternative:
              "$a=1,2,3,\\dots$를 차례로 대입해 $a<b<c$가 깨지는 지점까지 확인하여 후보를 완전하게 찾는 풀이도 인정한다.",
            error:
              "$a=1$ 또는 $a=3$을 경계라는 이유로 제외한다. $a=4$를 넣어 $b=c$ 근처의 조건 위반을 확인하지 않는다.",
          },
          {
            full: "각 후보의 겉넓이 $178$, $184$, $178$을 옳게 계산하여 비교하고 검산한다. ($2$점)",
            partial:
              "계산 과정은 옳으나 한 후보의 값에 계산 실수가 있는 경우. ($1$점)",
            alternative:
              "세 면의 넓이 합에 $2$를 곱하는 대신 여섯 면의 넓이를 각각 더하는 풀이도 인정한다.",
            error:
              "겉넓이에 $2$를 곱하지 않고 $ab+bc+ca$인 $92$를 답으로 쓴다.",
          },
        ],
      },
      {
        values: [20, 9],
        answer: ["226"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "평행한 두 면 사이의 거리는 그 면에 수직인 모서리의 길이와 같으므로 세 모서리의 길이를 서로 다른 자연수 $a<b<c$로 둔다.",
          "가장 긴 거리와 가장 짧은 거리의 차가 $9$이므로 $c=a+9$이고, 합이 $20$이므로 $b=20-a-(a+9)=11-2a$이다.",
          "$a<b$에서 $3a<11$이므로 $a$는 $3$ 이하이다. $b<c$에서 $11-2a<a+9$이므로 $3a>2$이고 $a$는 $1$ 이상이다. 양 끝값 $a=1$과 $a=3$이 모두 가능하므로 $a$는 $1$, $2$, $3$이다.",
          "세 모서리는 $(1,9,10)$, $(2,7,11)$, $(3,5,12)$이다. $ab+bc+ca$는 각각 $109$, $113$, $111$이므로 겉넓이는 $218$, $226$, $222$이다.",
          "이 가운데 가장 큰 값은 $226$이다. 가능한 $a$의 값을 모두 확인했으므로 최댓값이 $226$임이 보장된다.",
        ],
        methods: [
          {
            full: "모서리를 $a<b<c$로 두고 $c=a+9$, $b=11-2a$로 정리한다. 거리와 모서리 길이의 관계를 밝힌다. ($2$점)",
            partial:
              "식 하나만 옳거나 거리와 모서리 길이의 관계를 밝히지 않은 경우. ($1$점)",
            alternative:
              "합이 $20$인 서로 다른 세 자연수 중 최대와 최소의 차가 $9$인 것을 직접 나열하는 풀이도 인정한다.",
            error:
              "$b=11-2a$를 $b=9-2a$로 쓰는 계산 실수, 또는 서로 다르다는 조건 누락.",
          },
          {
            full: "부등식으로 $a$가 $1$ 이상 $3$ 이하임을 구하고 양끝값을 포함하여 후보 세 개를 쓴다. ($2$점)",
            partial:
              "범위는 옳으나 후보가 빠지거나 양끝값을 제외한 경우. ($1$점)",
            alternative:
              "$a$에 값을 차례로 대입하여 조건이 성립하는 경우만 남기는 풀이도 인정한다.",
            error:
              "$a=1$ 또는 $a=3$을 제외한다. $a=4$를 넣고 $b$와 $a$의 크기 조건을 확인하지 않는다.",
          },
          {
            full: "겉넓이 $218$, $226$, $222$를 옳게 계산하고 비교하여 검산한다. ($2$점)",
            partial: "한 후보에서 계산 실수가 있으나 과정은 옳은 경우. ($1$점)",
            alternative: "여섯 면의 넓이를 각각 더하는 풀이도 인정한다.",
            error: "겉넓이에 $2$를 곱하지 않고 $113$을 답으로 쓴다.",
          },
        ],
      },
      {
        values: [24, 10],
        answer: ["334"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "평행한 두 면 사이의 거리는 수직인 모서리의 길이와 같으므로 세 모서리를 서로 다른 자연수 $a<b<c$로 둔다.",
          "가장 긴 거리와 가장 짧은 거리의 차가 $10$이므로 $c=a+10$이고, 합이 $24$이므로 $b=24-a-(a+10)=14-2a$이다.",
          "$a<b$에서 $3a<14$이므로 $a$는 $4$ 이하이다. $b<c$에서 $14-2a<a+10$이므로 $3a>4$이고 $a$는 $2$ 이상이다. 양 끝값 $a=2$와 $a=4$도 가능하므로 $a$는 $2$, $3$, $4$이다.",
          "세 모서리는 $(2,10,12)$, $(3,8,13)$, $(4,6,14)$이다. $ab+bc+ca$는 각각 $164$, $167$, $164$이고 겉넓이는 $328$, $334$, $328$이다.",
          "가능한 경우를 모두 확인했으므로 가장 큰 겉넓이는 $334$이다.",
        ],
        methods: [
          {
            full: "모서리를 $a<b<c$로 두고 $c=a+10$, $b=14-2a$로 정리한다. 거리와 모서리 길이의 관계를 밝힌다. ($2$점)",
            partial: "식 하나만 옳거나 관계를 밝히지 않은 경우. ($1$점)",
            alternative:
              "합이 $24$인 서로 다른 세 자연수 중 최대와 최소의 차가 $10$인 것을 직접 나열하는 풀이도 인정한다.",
            error:
              "$b=14-2a$를 $b=12-2a$로 쓰는 계산 실수, 또는 서로 다르다는 조건 누락.",
          },
          {
            full: "부등식으로 $a$가 $2$ 이상 $4$ 이하임을 구하고 양끝값을 포함하여 후보 세 개를 쓴다. ($2$점)",
            partial:
              "범위는 옳으나 후보가 빠지거나 양끝값을 제외한 경우. ($1$점)",
            alternative:
              "$a$에 값을 차례로 대입하여 조건이 성립하는 경우를 찾는 풀이도 인정한다.",
            error:
              "$a=1$을 포함하여 $b=12$와 $c=11$로 $b<c$ 조건 위반을 놓친다. 또는 $a=2$, $a=4$를 제외한다.",
          },
          {
            full: "겉넓이 $328$, $334$, $328$을 옳게 계산하고 비교하여 검산한다. ($2$점)",
            partial: "한 후보에서 계산 실수가 있으나 과정은 옳은 경우. ($1$점)",
            alternative: "여섯 면의 넓이를 각각 더하는 풀이도 인정한다.",
            error: "겉넓이에 $2$를 곱하지 않고 $167$을 답으로 쓴다.",
          },
        ],
      },
      {
        values: [22, 7],
        answer: ["298"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "평행한 두 면 사이의 거리는 수직인 모서리의 길이와 같으므로 세 모서리를 서로 다른 자연수 $a<b<c$로 둔다.",
          "가장 긴 거리와 가장 짧은 거리의 차가 $7$이므로 $c=a+7$이고, 합이 $22$이므로 $b=22-a-(a+7)=15-2a$이다.",
          "$a<b$에서 $3a<15$이므로 $a$는 $4$ 이하이다. $b<c$에서 $15-2a<a+7$이므로 $3a>8$이고 $a$는 $3$ 이상이다. 양 끝값 $a=3$과 $a=4$가 모두 가능하므로 $a$는 $3$, $4$이다.",
          "세 모서리는 $(3,9,10)$, $(4,7,11)$이다. $ab+bc+ca$는 각각 $147$, $149$이고 겉넓이는 $294$, $298$이다.",
          "가능한 경우를 모두 확인했으므로 가장 큰 겉넓이는 $298$이다.",
        ],
        methods: [
          {
            full: "모서리를 $a<b<c$로 두고 $c=a+7$, $b=15-2a$로 정리한다. 거리와 모서리 길이의 관계를 밝힌다. ($2$점)",
            partial: "식 하나만 옳거나 관계를 밝히지 않은 경우. ($1$점)",
            alternative:
              "합이 $22$인 서로 다른 세 자연수 중 최대와 최소의 차가 $7$인 것을 직접 나열하는 풀이도 인정한다.",
            error:
              "$b=15-2a$를 $b=14-2a$로 쓰는 계산 실수, 또는 서로 다르다는 조건 누락.",
          },
          {
            full: "부등식으로 $a$가 $3$ 이상 $4$ 이하임을 구하고 양끝값을 포함하여 후보 두 개를 쓴다. ($2$점)",
            partial:
              "범위는 옳으나 후보가 빠지거나 양끝값을 제외한 경우. ($1$점)",
            alternative:
              "$a$에 값을 차례로 대입하여 조건이 성립하는 경우를 찾는 풀이도 인정한다.",
            error:
              "$a=2$ 또는 $a=5$까지 후보에 넣고 $a<b<c$ 조건 위반을 확인하지 않는다.",
          },
          {
            full: "겉넓이 $294$, $298$을 옳게 계산하고 비교하여 검산한다. ($2$점)",
            partial: "한 후보에서 계산 실수가 있으나 과정은 옳은 경우. ($1$점)",
            alternative: "여섯 면의 넓이를 각각 더하는 풀이도 인정한다.",
            error: "겉넓이에 $2$를 곱하지 않고 $149$를 답으로 쓴다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m1-j10507-formula-aaa1ed7faa91",
    grade: "중1",
    section: "합동",
    difficulty: "심화중",
    title:
      "둘레와 두 변의 차가 정해진 삼각형이 주어진 삼각형과 합동이 되는 변의 길이 결정",
    insight:
      "변의 길이가 x로 표현된 삼각형이 기준 삼각형과 합동이 되려면 대응 순서가 정해져 있지 않으므로 세 변의 길이 집합이 같아야 한다. 학생은 x가 기준 삼각형의 어느 변에 대응하는지 경우를 나누어 모든 후보를 찾고, 셋째 변이 조건을 만족하는지와 삼각형이 만들어지는지를 따로 확인해야 한다. 후보를 하나만 찾고 멈추면 오답이 된다.",
    prerequisites: ["m1-05-06-c6", "m1-05-06-c8", "m1-03-06-c4"],
    template:
      "삼각형 $\\triangle \\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=x$ cm, $\\overline{\\mathrm{BC}}=(x+[[k]])$ cm이고 둘레의 길이는 $[[s]]$ cm이다. 단, $x$는 자연수이다. 삼각형 $\\triangle \\mathrm{DEF}$의 세 변의 길이는 각각 $[[b]]$ cm, $[[c]]$ cm, $[[d]]$ cm이다. 두 삼각형이 서로 합동이 되도록 하는 $x$의 값을 모두 구하시오. 대응하는 꼭짓점의 순서는 정해져 있지 않다. 풀이 과정에서 $x$가 대응할 수 있는 변을 나누어 따져 보고, 답의 근거를 함께 쓰시오.",
    parameters: ["s", "k", "b", "c", "d"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "30"] }],
    conditions: [
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "+",
            ["var", "x"],
            ["arithmetic", "+", ["var", "x"], ["var", "k"]],
          ],
          [
            "arithmetic",
            "-",
            [
              "arithmetic",
              "-",
              ["var", "s"],
              ["arithmetic", "*", ["int", "2"], ["var", "x"]],
            ],
            ["var", "k"],
          ],
        ],
      ],
      [
        "compare",
        [">"],
        [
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
                ["var", "s"],
                ["arithmetic", "*", ["int", "2"], ["var", "x"]],
              ],
              ["var", "k"],
            ],
          ],
          ["arithmetic", "+", ["var", "x"], ["var", "k"]],
        ],
      ],
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "+",
            ["arithmetic", "+", ["var", "x"], ["var", "k"]],
            [
              "arithmetic",
              "-",
              [
                "arithmetic",
                "-",
                ["var", "s"],
                ["arithmetic", "*", ["int", "2"], ["var", "x"]],
              ],
              ["var", "k"],
            ],
          ],
          ["var", "x"],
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
              ["var", "x"],
              ["arithmetic", "+", ["var", "x"], ["var", "k"]],
            ],
            [
              "arithmetic",
              "-",
              [
                "arithmetic",
                "-",
                ["var", "s"],
                ["arithmetic", "*", ["int", "2"], ["var", "x"]],
              ],
              ["var", "k"],
            ],
          ],
          [
            "arithmetic",
            "+",
            ["arithmetic", "+", ["var", "b"], ["var", "c"]],
            ["var", "d"],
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
              ["arithmetic", "**", ["var", "x"], ["int", "2"]],
              [
                "arithmetic",
                "**",
                ["arithmetic", "+", ["var", "x"], ["var", "k"]],
                ["int", "2"],
              ],
            ],
            [
              "arithmetic",
              "**",
              [
                "arithmetic",
                "-",
                [
                  "arithmetic",
                  "-",
                  ["var", "s"],
                  ["arithmetic", "*", ["int", "2"], ["var", "x"]],
                ],
                ["var", "k"],
              ],
              ["int", "2"],
            ],
          ],
          [
            "arithmetic",
            "+",
            [
              "arithmetic",
              "+",
              ["arithmetic", "**", ["var", "b"], ["int", "2"]],
              ["arithmetic", "**", ["var", "c"], ["int", "2"]],
            ],
            ["arithmetic", "**", ["var", "d"], ["int", "2"]],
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
              ["arithmetic", "**", ["var", "x"], ["int", "3"]],
              [
                "arithmetic",
                "**",
                ["arithmetic", "+", ["var", "x"], ["var", "k"]],
                ["int", "3"],
              ],
            ],
            [
              "arithmetic",
              "**",
              [
                "arithmetic",
                "-",
                [
                  "arithmetic",
                  "-",
                  ["var", "s"],
                  ["arithmetic", "*", ["int", "2"], ["var", "x"]],
                ],
                ["var", "k"],
              ],
              ["int", "3"],
            ],
          ],
          [
            "arithmetic",
            "+",
            [
              "arithmetic",
              "+",
              ["arithmetic", "**", ["var", "b"], ["int", "3"]],
              ["arithmetic", "**", ["var", "c"], ["int", "3"]],
            ],
            ["arithmetic", "**", ["var", "d"], ["int", "3"]],
          ],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [21, 2, 5, 7, 9],
        answer: ["5", "7"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "둘레의 길이가 $21$ cm이므로 $\\overline{\\mathrm{CA}}=21-x-(x+2)=19-2x$ cm이다. 따라서 $\\triangle \\mathrm{ABC}$의 세 변의 길이는 $x$ cm, $(x+2)$ cm, $(19-2x)$ cm이다.",
          "두 삼각형이 합동이 되려면 세 변의 길이가 각각 같아야 하므로(SSS 합동) 세 변의 길이가 $5$ cm, $7$ cm, $9$ cm와 일치해야 한다. 대응 순서가 정해져 있지 않으므로 $x$는 $5$, $7$, $9$ 중 어느 것에 대응해도 되지만, $x$와 $x+2$는 서로 $2$만큼 차이 나는 두 변이어야 한다.",
          "$5$, $7$, $9$에서 차가 $2$인 두 변의 쌍은 $5$와 $7$, $7$과 $9$뿐이다. $5$와 $9$는 차가 $4$이므로 조건에 맞지 않는다. 따라서 $x$의 후보는 $5$와 $7$이다. $x=9$이면 $x+2=11$이 되어 주어진 변의 길이에 없으므로 제외된다.",
          "검산하면 $x=5$일 때 세 변은 $5$, $7$, $9$이고, $x=7$일 때 세 변은 $7$, $9$, $5$이다. 두 경우 모두 둘레가 $21$ cm이고 세 변의 길이가 $\\triangle \\mathrm{DEF}$와 같으므로 SSS 합동이다.",
          "따라서 구하는 $x$의 값은 $5$, $7$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{CA}}=19-2x$를 바르게 구한다. ($2$점)",
            partial: "식을 세웠으나 계산 실수가 있다. ($1$점)",
            alternative:
              "세 변의 합이 $21$임을 이용해 $x$와 $x+2$의 쌍을 먼저 찾아도 인정한다.",
            error: "둘레를 $x+(x+2)$로만 계산하여 셋째 변을 구하지 않는다.",
          },
          {
            full: "SSS 합동 조건을 이용해 차가 $2$인 변의 쌍 $5$와 $7$, $7$과 $9$를 모두 찾아 $x$의 후보를 나눈다. ($2$점)",
            partial: "쌍을 하나만 찾는다. ($1$점)",
            alternative:
              "$x$를 $5$, $7$, $9$에 각각 대응시켜 $x+2$가 목록에 있는지 확인해도 인정한다.",
            error: "$x=9$를 후보에 넣거나 $x=7$을 빠뜨린다.",
          },
          {
            full: "$x=5$와 $x=7$ 각각에 대해 세 변이 $5$, $7$, $9$가 됨을 검산한다. ($2$점)",
            partial: "한 값만 검산한다. ($1$점)",
            alternative: "둘레 합과 변의 길이 일치를 표로 정리해도 인정한다.",
            error: "합동 순서를 $x=5$로만 고정하여 $x=7$을 놓친다.",
          },
        ],
      },
      {
        values: [24, 2, 6, 8, 10],
        answer: ["6", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "둘레의 길이가 $24$ cm이므로 $\\overline{\\mathrm{CA}}=24-x-(x+2)=22-2x$ cm이다. 따라서 세 변은 $x$ cm, $(x+2)$ cm, $(22-2x)$ cm이다.",
          "SSS 합동이 되려면 세 변이 $6$ cm, $8$ cm, $10$ cm와 일치해야 한다. 대응 순서가 정해져 있지 않으므로 $x$와 $x+2$는 이 세 길이 중 차가 $2$인 두 변에 대응해야 한다.",
          "$6$, $8$, $10$에서 차가 $2$인 쌍은 $6$과 $8$, $8$과 $10$뿐이다. $6$과 $10$은 차가 $4$이므로 조건에 맞지 않는다. 따라서 후보는 $x=6$과 $x=8$이다.",
          "검산하면 $x=6$일 때 세 변은 $6$, $8$, $10$이고, $x=8$일 때 세 변은 $8$, $10$, $6$이다. 두 경우 모두 둘레가 $24$ cm이며 세 변이 $\\triangle \\mathrm{DEF}$와 같아 SSS 합동이다.",
          "따라서 구하는 $x$의 값은 $6$, $8$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{CA}}=22-2x$를 바르게 구한다. ($2$점)",
            partial: "식은 세웠으나 계산 실수가 있다. ($1$점)",
            alternative:
              "세 변의 합이 $24$임을 이용해 먼저 쌍을 찾아도 인정한다.",
            error: "셋째 변을 구하지 않고 $x$와 $x+2$만으로 둘레를 계산한다.",
          },
          {
            full: "차가 $2$인 쌍 $6$과 $8$, $8$과 $10$을 모두 찾아 후보를 나눈다. ($2$점)",
            partial: "쌍을 하나만 찾는다. ($1$점)",
            alternative:
              "$x$를 $6$, $8$, $10$에 각각 대응시켜 확인해도 인정한다.",
            error: "$x=10$을 후보에 넣는다.",
          },
          {
            full: "$x=6$과 $x=8$ 모두 세 변이 $6$, $8$, $10$이 됨을 검산한다. ($2$점)",
            partial: "한 값만 검산한다. ($1$점)",
            alternative: "표로 세 변과 둘레를 정리해도 인정한다.",
            error: "대응 순서를 한 가지로만 보아 $x=8$을 놓친다.",
          },
        ],
      },
      {
        values: [23, 3, 5, 8, 10],
        answer: ["5"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "둘레의 길이가 $23$ cm이므로 $\\overline{\\mathrm{CA}}=23-x-(x+3)=20-2x$ cm이다. 따라서 세 변은 $x$ cm, $(x+3)$ cm, $(20-2x)$ cm이다.",
          "SSS 합동이 되려면 세 변이 $5$ cm, $8$ cm, $10$ cm와 일치해야 한다. 대응 순서가 정해져 있지 않으므로 $x$와 $x+3$은 이 중 차가 $3$인 두 변에 대응해야 한다.",
          "$5$, $8$, $10$에서 두 변의 차를 모두 따지면 $8$과 $5$는 차가 $3$이고, $10$과 $8$은 차가 $2$, $10$과 $5$는 차가 $5$이다. 따라서 차가 $3$인 쌍은 $5$와 $8$뿐이고, 더 작은 변이 $x$이므로 $x=5$ 하나만 남는다.",
          "검산하면 $x=5$일 때 $\\overline{\\mathrm{AB}}=5$ cm, $\\overline{\\mathrm{BC}}=8$ cm, $\\overline{\\mathrm{CA}}=10$ cm이고 둘레가 $23$ cm이다. 세 변이 $\\triangle \\mathrm{DEF}$와 같으므로 SSS 합동이다.",
          "따라서 구하는 $x$의 값은 $5$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{CA}}=20-2x$를 바르게 구한다. ($2$점)",
            partial: "식은 세웠으나 계산 실수가 있다. ($1$점)",
            alternative:
              "세 변의 합이 $23$임을 이용해 먼저 쌍을 찾아도 인정한다.",
            error: "$x+3$을 $x+2$로 잘못 읽는다.",
          },
          {
            full: "가능한 모든 쌍의 차를 확인하여 차가 $3$인 쌍이 $5$와 $8$뿐임을 밝히고 $x=5$만 후보로 남긴다. ($2$점)",
            partial:
              "$x=5$는 찾았으나 다른 쌍이 없는 이유를 쓰지 않는다. ($1$점)",
            alternative:
              "$x$를 $5$, $8$, $10$에 각각 대응시켜 $x+3$이 목록에 있는지 확인해도 인정한다.",
            error: "$x=8$이라 보고 $x+3=11$이 목록에 없음을 확인하지 않는다.",
          },
          {
            full: "$x=5$일 때 세 변이 $5$, $8$, $10$이 됨을 검산한다. ($2$점)",
            partial: "둘레 또는 변의 길이 중 하나만 확인한다. ($1$점)",
            alternative: "둘레와 세 변의 일치를 표로 정리해도 인정한다.",
            error: "답이 두 개라고 가정하여 임의의 값을 추가한다.",
          },
        ],
      },
      {
        values: [27, 3, 6, 9, 12],
        answer: ["6", "9"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "둘레의 길이가 $27$ cm이므로 $\\overline{\\mathrm{CA}}=27-x-(x+3)=24-2x$ cm이다. 따라서 세 변은 $x$ cm, $(x+3)$ cm, $(24-2x)$ cm이다.",
          "SSS 합동이 되려면 세 변이 $6$ cm, $9$ cm, $12$ cm와 일치해야 한다. 대응 순서가 정해져 있지 않으므로 $x$와 $x+3$은 차가 $3$인 두 변에 대응해야 한다.",
          "$6$과 $9$는 차가 $3$이고, $9$와 $12$도 차가 $3$이다. $6$과 $12$는 차가 $6$이므로 해당하지 않는다. 따라서 후보는 $x=6$과 $x=9$이다.",
          "검산하면 $x=6$일 때 세 변은 $6$, $9$, $12$이고, $x=9$일 때 세 변은 $9$, $12$, $6$이다. 두 경우 모두 둘레가 $27$ cm이고 세 변이 $\\triangle \\mathrm{DEF}$와 같아 SSS 합동이다.",
          "따라서 구하는 $x$의 값은 $6$, $9$이다.",
        ],
        methods: [
          {
            full: "$\\overline{\\mathrm{CA}}=24-2x$를 바르게 구한다. ($2$점)",
            partial: "식은 세웠으나 계산 실수가 있다. ($1$점)",
            alternative:
              "세 변의 합이 $27$임을 이용해 먼저 쌍을 찾아도 인정한다.",
            error: "셋째 변을 구하지 않고 $x$와 $x+3$만 더한다.",
          },
          {
            full: "차가 $3$인 쌍 $6$과 $9$, $9$와 $12$를 모두 찾고 $6$과 $12$는 제외하여 후보를 나눈다. ($2$점)",
            partial: "쌍을 하나만 찾는다. ($1$점)",
            alternative:
              "$x$를 $6$, $9$, $12$에 각각 대응시켜 확인해도 인정한다.",
            error: "$x=12$를 후보에 넣는다.",
          },
          {
            full: "$x=6$과 $x=9$ 모두 세 변이 $6$, $9$, $12$가 됨을 검산한다. ($2$점)",
            partial: "한 값만 검산한다. ($1$점)",
            alternative: "표로 세 변과 둘레를 정리해도 인정한다.",
            error: "대응 순서를 한 가지로만 보아 $x=9$를 놓친다.",
          },
        ],
      },
    ],
  },
];

export const m105part1Wave1ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
