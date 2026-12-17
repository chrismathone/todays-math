import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20505-formula-8a405d0fd7bd",
    grade: "중2",
    section: "평행사변형의 성질",
    difficulty: "심화중",
    title: "두 내접원의 접점 사이 거리로 평행사변형의 대각선 길이 복원하기",
    insight:
      "평행사변형의 대변 성질과 내접원의 접선의 길이를 연결해야 두 접점 사이 거리가 대각선 길이와 무관하게 $|\\overline{\\mathrm{AB}}-\\overline{\\mathrm{AD}}|$임을 알 수 있다. 차만 주어지므로 어느 변이 더 긴지에 따라 두 경우가 생긴다. 각 경우의 대각선 길이를 따로 구한 뒤 삼각형이 실제로 만들어지는지 판정해야 하고, 판본에 따라 두 경우가 모두 남거나 하나만 남으며 경계에서 퇴화하는 경우도 있다.",
    prerequisites: ["m2-05-04-c12", "m1-05-07-c1", "m1-03-06-c4"],
    template:
      "평행사변형 $\\mathrm{ABCD}$의 둘레의 길이는 $[[p]]$이다. 대각선 $\\overline{\\mathrm{AC}}$를 긋고, $\\triangle \\mathrm{ABC}$의 내접원이 $\\overline{\\mathrm{AC}}$에 접하는 점을 $\\mathrm{P}$, $\\triangle \\mathrm{ACD}$의 내접원이 $\\overline{\\mathrm{AC}}$에 접하는 점을 $\\mathrm{Q}$라 한다. $\\overline{\\mathrm{PQ}}=[[q]]$, $\\overline{\\mathrm{AP}}=[[r]]$일 때, $\\overline{\\mathrm{AC}}$의 길이가 될 수 있는 값을 모두 구하시오. 또 그 값만 가능한 이유를 풀이 과정과 함께 설명하시오.",
    parameters: ["p", "q", "r"],
    domains: [
      {
        name: "x",
        low: ["int", "1"],
        high: ["arithmetic", "//", ["var", "p"], ["int", "2"]],
      },
      {
        name: "y",
        low: ["int", "1"],
        high: ["arithmetic", "//", ["var", "p"], ["int", "2"]],
      },
      {
        name: "z",
        low: ["int", "1"],
        high: ["arithmetic", "//", ["var", "p"], ["int", "2"]],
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
            ["int", "2"],
            ["arithmetic", "+", ["var", "x"], ["var", "y"]],
          ],
          ["var", "p"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["call", "abs", [["arithmetic", "-", ["var", "x"], ["var", "y"]]]],
          ["var", "q"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "-",
            ["arithmetic", "+", ["var", "x"], ["var", "z"]],
            ["var", "y"],
          ],
          ["arithmetic", "*", ["int", "2"], ["var", "r"]],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "z"],
          ["arithmetic", "+", ["var", "x"], ["var", "y"]],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["arithmetic", "+", ["var", "y"], ["var", "z"]],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "y"],
          ["arithmetic", "+", ["var", "x"], ["var", "z"]],
        ],
      ],
    ],
    score: ["var", "z"],
    reduction: "values",
    editions: [
      {
        values: [40, 4, 7],
        answer: ["10", "18"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{AD}}=b$, $\\overline{\\mathrm{AC}}=c$로 둔다. 평행사변형의 대변은 길이가 같으므로 $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=a$이고, $\\triangle \\mathrm{ABC}$와 $\\triangle \\mathrm{CDA}$는 세 변이 각각 같은 합동이다. 둘레가 $40$이므로 $2(a+b)=40$에서 $a+b=20$이다.",
          "$\\triangle \\mathrm{ABC}$의 내접원에서 꼭짓점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에서 접점까지의 길이를 $s$, $t$, $u$라 하면 $s+t=a$, $t+u=b$, $s+u=c$이다. 첫째 식과 셋째 식을 더하고 둘째 식을 빼면 $2s=a+c-b$이므로 $\\overline{\\mathrm{AP}}=\\dfrac{a+c-b}{2}$이다. $\\triangle \\mathrm{ACD}$는 변이 $b$, $a$, $c$이므로 같은 방법으로 $\\overline{\\mathrm{AQ}}=\\dfrac{b+c-a}{2}$이다.",
          "두 점 $\\mathrm{P}$, $\\mathrm{Q}$는 모두 $\\overline{\\mathrm{AC}}$ 위에 있고 $\\overline{\\mathrm{AP}}-\\overline{\\mathrm{AQ}}=\\dfrac{a+c-b}{2}-\\dfrac{b+c-a}{2}=a-b$이다. 따라서 $\\overline{\\mathrm{PQ}}=|a-b|=4$이다. $a+b=20$과 연립하면 두 변의 길이는 $12$와 $8$이다.",
          "어느 변이 긴지는 정해져 있지 않으므로 두 경우로 나눈다. $a=12$, $b=8$이면 $\\dfrac{12+c-8}{2}=7$에서 $c+4=14$이므로 $c=10$이다. $a=8$, $b=12$이면 $\\dfrac{8+c-12}{2}=7$에서 $c-4=14$이므로 $c=18$이다.",
          "삼각형 조건을 확인한다. $c=10$이면 세 변 $12$, $8$, $10$에서 $12<8+10=18$이고, $c=18$이면 세 변 $8$, $12$, $18$에서 $18<8+12=20$이므로 두 경우 모두 삼각형이 만들어진다.",
          "검산한다. $c=10$이면 $\\overline{\\mathrm{AQ}}=\\dfrac{8+10-12}{2}=3$이고 $\\overline{\\mathrm{PQ}}=7-3=4$이다. $c=18$이면 $\\overline{\\mathrm{AQ}}=\\dfrac{12+18-8}{2}=11$이고 $\\overline{\\mathrm{PQ}}=11-7=4$이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $10$ 또는 $18$이다.",
        ],
        methods: [
          {
            full: "$2$점: 접선의 길이로 $\\overline{\\mathrm{AP}}=\\dfrac{a+c-b}{2}$와 $\\overline{\\mathrm{AQ}}=\\dfrac{b+c-a}{2}$를 모두 유도하고, 그 차로 $\\overline{\\mathrm{PQ}}=|a-b|=4$를 보인 경우",
            partial:
              "$1$점: $\\overline{\\mathrm{AP}}$와 $\\overline{\\mathrm{AQ}}$ 중 하나만 바르게 유도했거나, 두 식은 세웠으나 $\\overline{\\mathrm{PQ}}=|a-b|$를 연결하지 못한 경우",
            alternative:
              "합동인 $\\triangle \\mathrm{CDA}$에서 $\\overline{\\mathrm{CQ}}=\\overline{\\mathrm{AP}}$임을 이용해 $\\overline{\\mathrm{AQ}}=c-7$로 놓고 $\\overline{\\mathrm{PQ}}=|14-c|=4$를 세워도 full로 인정한다.",
            error:
              "$\\overline{\\mathrm{PQ}}=a-b$로만 적어 절댓값을 빠뜨리거나, 접선 길이식에서 $b$와 $c$의 위치를 바꿔 $\\overline{\\mathrm{AP}}=\\dfrac{b+c-a}{2}$로 쓰는 오류",
          },
          {
            full: "$2$점: $a+b=20$과 $|a-b|=4$에서 $12$와 $8$을 구하고 두 경우를 나누어 $c=10$, $c=18$을 모두 구한 경우",
            partial:
              "$1$점: 두 변은 구했으나 한 경우만 계산했거나, 두 경우를 세웠으나 한 경우의 $c$ 계산이 틀린 경우",
            alternative:
              "$\\overline{\\mathrm{AP}}+\\overline{\\mathrm{AQ}}=c$를 이용해 $|14-c|=4$로 $c=10$ 또는 $18$을 구한 뒤 변의 길이를 확인하는 풀이도 full로 인정한다.",
            error:
              "차가 $4$라는 조건에서 $a=12$, $b=8$만 택해 $c=10$에서 멈추는 오류, 또는 $\\dfrac{a+c-b}{2}=7$에서 분모 $2$를 곱하지 않고 $a+c-b=7$로 쓰는 오류",
          },
          {
            full: "$2$점: 두 경우를 삼각형의 변의 길이 조건과 비교해 $12<18$, $18<20$으로 모두 가능함을 보이고 $\\overline{\\mathrm{PQ}}=4$ 검산까지 한 경우",
            partial:
              "$1$점: 삼각형 조건이나 검산 중 하나만 한 경우, 또는 비교는 했으나 부등호 방향이 틀린 경우",
            alternative:
              "가장 긴 변이 나머지 두 변의 합보다 작다는 말 대신 세 부등식을 모두 쓰는 방식도 full로 인정한다.",
            error:
              "조건을 확인하지 않고 두 값을 쓰거나, $c=18$에서 $12+8=20$ 대신 $12+18$과 비교하는 오류",
          },
        ],
      },
      {
        values: [40, 4, 3],
        answer: ["10"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{AD}}=b$, $\\overline{\\mathrm{AC}}=c$로 둔다. 대변의 길이가 같으므로 $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=a$이고 두 삼각형 $\\triangle \\mathrm{ABC}$, $\\triangle \\mathrm{CDA}$는 합동이다. 둘레가 $40$이므로 $a+b=20$이다.",
          "$\\triangle \\mathrm{ABC}$에서 꼭짓점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에서 접점까지의 길이를 $s$, $t$, $u$라 하면 $s+t=a$, $t+u=b$, $s+u=c$이다. 이 식에서 $s=\\dfrac{a+c-b}{2}$이므로 $\\overline{\\mathrm{AP}}=\\dfrac{a+c-b}{2}$이다. $\\triangle \\mathrm{ACD}$에서는 $\\overline{\\mathrm{AQ}}=\\dfrac{b+c-a}{2}$이다.",
          "두 길이의 차는 $\\overline{\\mathrm{AP}}-\\overline{\\mathrm{AQ}}=a-b$이고 두 점이 모두 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\overline{\\mathrm{PQ}}=|a-b|=4$이다. $a+b=20$과 연립하면 두 변의 길이는 $12$와 $8$이다.",
          "$a=12$, $b=8$이면 $\\dfrac{12+c-8}{2}=3$에서 $c+4=6$이므로 $c=2$이다. $a=8$, $b=12$이면 $\\dfrac{8+c-12}{2}=3$에서 $c-4=6$이므로 $c=10$이다.",
          "$c=2$이면 세 변 $12$, $8$, $2$에서 $8+2=10<12$이므로 삼각형이 만들어지지 않아 제외한다. $c=10$이면 세 변 $8$, $12$, $10$에서 $12<8+10=18$이므로 삼각형이 만들어진다.",
          "검산한다. $c=10$이면 $\\overline{\\mathrm{AQ}}=\\dfrac{12+10-8}{2}=7$이고 $\\overline{\\mathrm{PQ}}=7-3=4$이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $10$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: 접선의 길이로 $\\overline{\\mathrm{AP}}$와 $\\overline{\\mathrm{AQ}}$를 변의 길이로 나타내고 $\\overline{\\mathrm{PQ}}=|a-b|=4$를 보인 경우",
            partial:
              "$1$점: 두 접점 길이 중 하나만 바르게 나타냈거나, 차를 구했으나 절댓값 또는 같은 선분 위의 점이라는 근거를 쓰지 않은 경우",
            alternative:
              "합동에서 $\\overline{\\mathrm{AQ}}=c-3$으로 놓고 $\\overline{\\mathrm{PQ}}=|c-6|=4$를 세워 $c=2$ 또는 $10$을 얻는 풀이도 full로 인정한다.",
            error:
              "$\\overline{\\mathrm{AP}}=\\dfrac{a+b-c}{2}$처럼 $\\mathrm{A}$ 대신 $\\mathrm{C}$에서의 접선 길이를 쓰는 오류",
          },
          {
            full: "$2$점: 두 변 $12$, $8$을 구하고 두 경우에서 $c=2$와 $c=10$을 모두 구한 경우",
            partial:
              "$1$점: 한 경우만 풀었거나 방정식 전개에서 계산 오류가 있으나 두 경우의 구조는 세운 경우",
            alternative:
              "$|c-6|=4$에서 후보 $c=2$, $c=10$을 얻은 뒤 각각에 맞는 변의 길이를 정하는 순서도 full로 인정한다.",
            error:
              "$12+c-8=6$을 $c=-2$로 계산하거나 $\\overline{\\mathrm{AP}}=3$을 $a+c-b=3$으로 쓰는 오류",
          },
          {
            full: "$2$점: $c=2$를 $8+2<12$로 제외하고 $c=10$이 $12<18$로 가능함을 보이며 $\\overline{\\mathrm{PQ}}=4$를 검산한 경우",
            partial: "$1$점: 제외 또는 확인 중 한 쪽만 근거를 쓴 경우",
            alternative:
              "$\\overline{\\mathrm{AP}}=3>c=2$는 접점이 선분 밖에 놓이는 모순이라고 보이는 논증도 제외 근거로 인정한다.",
            error:
              "$c=2$에서 부등식을 비교하지 않고 두 값을 모두 답으로 쓰는 오류",
          },
        ],
      },
      {
        values: [40, 6, 12],
        answer: ["18"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{AD}}=b$, $\\overline{\\mathrm{AC}}=c$로 둔다. 평행사변형에서 $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=a$이므로 $\\triangle \\mathrm{ABC}$와 $\\triangle \\mathrm{CDA}$는 합동이다. 둘레가 $40$이므로 $a+b=20$이다.",
          "$\\triangle \\mathrm{ABC}$의 내접원에서 세 꼭짓점에서 접점까지의 길이를 $s$, $t$, $u$라 하면 $s+t=a$, $t+u=b$, $s+u=c$이므로 $\\overline{\\mathrm{AP}}=s=\\dfrac{a+c-b}{2}$이다. $\\triangle \\mathrm{ACD}$에서도 같은 방법으로 $\\overline{\\mathrm{AQ}}=\\dfrac{b+c-a}{2}$이다.",
          "두 길이의 차는 $\\overline{\\mathrm{AP}}-\\overline{\\mathrm{AQ}}=a-b$이고 두 점이 모두 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\overline{\\mathrm{PQ}}=|a-b|=6$이다. $a+b=20$과 연립하면 두 변은 $13$과 $7$이다.",
          "$a=13$, $b=7$이면 $\\dfrac{13+c-7}{2}=12$에서 $c+6=24$이므로 $c=18$이다. $a=7$, $b=13$이면 $\\dfrac{7+c-13}{2}=12$에서 $c-6=24$이므로 $c=30$이다.",
          "$c=18$이면 세 변 $13$, $7$, $18$에서 $18<13+7=20$이므로 삼각형이 만들어진다. $c=30$이면 $30>7+13=20$이므로 삼각형이 만들어지지 않아 제외한다.",
          "검산한다. $c=18$이면 $\\overline{\\mathrm{AQ}}=\\dfrac{7+18-13}{2}=6$이고 $\\overline{\\mathrm{PQ}}=12-6=6$이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $18$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{AP}}$와 $\\overline{\\mathrm{AQ}}$를 변의 길이로 나타내고 $\\overline{\\mathrm{PQ}}=|a-b|=6$을 근거와 함께 보인 경우",
            partial:
              "$1$점: 두 식 중 하나만 바르게 유도했거나, 차가 $6$이라는 결론만 쓰고 근거가 없는 경우",
            alternative:
              "$\\overline{\\mathrm{AP}}+\\overline{\\mathrm{AQ}}=c$로 $\\overline{\\mathrm{AQ}}=c-12$를 두고 $|24-c|=6$을 세우는 풀이도 full로 인정한다.",
            error:
              "접선 길이를 $s+t=a$, $t+u=b$, $s+u=c$에서 연립할 때 부호를 잘못 처리해 $\\dfrac{a+b-c}{2}$를 얻는 오류",
          },
          {
            full: "$2$점: 두 변 $13$, $7$을 구하고 두 경우에서 $c=18$, $c=30$을 모두 구한 경우",
            partial:
              "$1$점: 한 경우만 구했거나 두 경우 중 하나에서 계산 오류가 있는 경우",
            alternative:
              "$|24-c|=6$에서 $c=18$ 또는 $30$을 먼저 구하고 각각에 맞는 $a$, $b$를 정하는 풀이도 full로 인정한다.",
            error:
              "$\\overline{\\mathrm{AP}}=12$를 $a+c-b=12$로 쓰고 $c$를 $12-6=6$으로 구하는 오류",
          },
          {
            full: "$2$점: $c=30$을 $30>20$으로 제외하고 $c=18$이 $18<20$으로 가능함을 보이며 $\\overline{\\mathrm{PQ}}=6$을 검산한 경우",
            partial: "$1$점: 제외 근거나 검산 중 하나만 쓴 경우",
            alternative:
              "$\\overline{\\mathrm{AC}}<\\overline{\\mathrm{AB}}+\\overline{\\mathrm{BC}}=20$을 먼저 세워 $30$을 걸러내는 풀이도 full로 인정한다.",
            error: "$c=30$을 제외하지 않고 두 값을 모두 답으로 쓰는 오류",
          },
        ],
      },
      {
        values: [36, 2, 8],
        answer: ["14"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AB}}=a$, $\\overline{\\mathrm{AD}}=b$, $\\overline{\\mathrm{AC}}=c$로 둔다. 대변의 길이가 같으므로 $\\overline{\\mathrm{BC}}=b$, $\\overline{\\mathrm{CD}}=a$이고 $\\triangle \\mathrm{ABC}$와 $\\triangle \\mathrm{CDA}$는 합동이다. 둘레가 $36$이므로 $2(a+b)=36$에서 $a+b=18$이다.",
          "$\\triangle \\mathrm{ABC}$의 내접원에서 세 꼭짓점에서 접점까지의 길이를 $s$, $t$, $u$라 하면 $s+t=a$, $t+u=b$, $s+u=c$이므로 $\\overline{\\mathrm{AP}}=\\dfrac{a+c-b}{2}$이다. $\\triangle \\mathrm{ACD}$에서는 $\\overline{\\mathrm{AQ}}=\\dfrac{b+c-a}{2}$이다.",
          "두 길이의 차는 $\\overline{\\mathrm{AP}}-\\overline{\\mathrm{AQ}}=a-b$이고 두 점이 모두 $\\overline{\\mathrm{AC}}$ 위에 있으므로 $\\overline{\\mathrm{PQ}}=|a-b|=2$이다. $a+b=18$과 연립하면 두 변은 $10$과 $8$이다.",
          "$a=10$, $b=8$이면 $\\dfrac{10+c-8}{2}=8$에서 $c+2=16$이므로 $c=14$이다. $a=8$, $b=10$이면 $\\dfrac{8+c-10}{2}=8$에서 $c-2=16$이므로 $c=18$이다.",
          "$c=14$이면 세 변 $10$, $8$, $14$에서 $14<10+8=18$이므로 삼각형이 만들어진다. $c=18$이면 $8+10=18$로 두 변의 합이 대각선과 같아 세 점이 한 직선 위에 놓이므로 삼각형이 만들어지지 않아 제외한다.",
          "검산한다. $c=14$이면 $\\overline{\\mathrm{AQ}}=\\dfrac{8+14-10}{2}=6$이고 $\\overline{\\mathrm{PQ}}=8-6=2$이다. 따라서 $\\overline{\\mathrm{AC}}$의 길이는 $14$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: $\\overline{\\mathrm{AP}}$와 $\\overline{\\mathrm{AQ}}$를 변의 길이로 나타내고 $\\overline{\\mathrm{PQ}}=|a-b|=2$를 근거와 함께 보인 경우",
            partial:
              "$1$점: 접선 길이식 하나만 바르게 유도했거나, 두 식은 썼으나 차와 $\\overline{\\mathrm{PQ}}$의 관계를 설명하지 못한 경우",
            alternative:
              "합동을 이용해 $\\overline{\\mathrm{AQ}}=c-8$로 놓고 $|16-c|=2$를 세워 $c=14$ 또는 $18$을 얻는 풀이도 full로 인정한다.",
            error: "둘레를 $a+b=36$으로 쓰고 $2$로 나누지 않는 오류",
          },
          {
            full: "$2$점: $a+b=18$과 $|a-b|=2$에서 $10$, $8$을 구하고 두 경우에서 $c=14$, $c=18$을 모두 구한 경우",
            partial:
              "$1$점: 한 경우만 구했거나 두 경우 중 하나에서 계산 오류가 있는 경우",
            alternative:
              "$|16-c|=2$에서 두 후보를 먼저 얻고 변의 길이를 대응시키는 풀이도 full로 인정한다.",
            error:
              "차가 $2$인 두 수를 $9$와 $7$처럼 합 $18$이 되지 않게 잡는 오류",
          },
          {
            full: "$2$점: $c=18$을 $8+10=18$이라 삼각형이 되지 않아 제외하고, $c=14$가 $14<18$로 가능함을 보이며 $\\overline{\\mathrm{PQ}}=2$를 검산한 경우",
            partial:
              "$1$점: 제외 이유에서 경계 상황인 $8+10=18$을 처리하지 못했거나 검산이 빠진 경우",
            alternative:
              "합이 $18$로 같으면 세 점이 일직선이라 삼각형이 아니라는 설명도 full로 인정한다.",
            error:
              "$18<18$이 아닌데도 $18\\le18$로 보아 삼각형이 만들어진다고 판단하는 오류",
          },
        ],
      },
    ],
  },
];

export const m205part1Round4ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
