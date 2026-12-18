import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20602-formula-8eedf3f8b47e",
    grade: "중2",
    section: "삼각형의 닮음 조건",
    difficulty: "심화중",
    title: "겹친 각을 낀 두 변의 비로 닮음이 되는 정수 길이 짝 세기",
    insight:
      "공통각 $\\angle \\mathrm{A}$를 끼인각으로 하는 $\\mathrm{SAS}$ 닮음에서 대응 순서가 $\\mathrm{D}\\leftrightarrow\\mathrm{C}$, $\\mathrm{E}\\leftrightarrow\\mathrm{B}$로 교차한다. 학생은 비례식을 정수 관계로 바꿔 약수·배수 구조로 해를 모두 찾아야 한다. 또 두 점이 변의 내부에 있어야 한다는 범위 조건으로 후보를 걸러야 하므로 비례 판단과 범위 판단이 결합되고 후보의 완전성도 확인해야 한다.",
    prerequisites: ["m2-06-01-c3", "m1-01-03-c2"],
    template:
      "$\\triangle \\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[p]]$, $\\overline{\\mathrm{AC}}=[[q]]$이다. 점 $\\mathrm{D}$는 선분 $\\mathrm{AB}$ 위에, 점 $\\mathrm{E}$는 선분 $\\mathrm{AC}$ 위에 있으며 두 점 모두 양 끝점이 아니다. 두 선분 $\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{AE}}$의 길이는 모두 정수이고 $\\triangle \\mathrm{ADE}\\backsim\\triangle \\mathrm{ACB}$이다. 이때 가능한 $(\\overline{\\mathrm{AD}},\\overline{\\mathrm{AE}})$의 짝의 개수를 구하시오. 닮음 조건과 대응변의 비, 점의 위치 조건을 이용한 풀이 근거도 함께 쓰시오.",
    parameters: ["p", "q"],
    domains: [
      { name: "x", low: ["int", "1"], high: ["int", "40"] },
      { name: "y", low: ["int", "1"], high: ["int", "40"] },
    ],
    conditions: [
      [
        "compare",
        ["<="],
        [
          ["var", "x"],
          ["arithmetic", "-", ["var", "p"], ["int", "1"]],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["var", "y"],
          ["arithmetic", "-", ["var", "q"], ["int", "1"]],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "*", ["var", "x"], ["var", "p"]],
          ["arithmetic", "*", ["var", "y"], ["var", "q"]],
        ],
      ],
    ],
    score: ["int", "1"],
    reduction: "count",
    editions: [
      {
        values: [12, 18],
        answer: ["3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "꼭짓점 $\\mathrm{A}$는 공통이고 $\\triangle \\mathrm{ADE} \\backsim \\triangle \\mathrm{ACB}$에서 꼭짓점 $\\mathrm{D}$와 $\\mathrm{C}$, $\\mathrm{E}$와 $\\mathrm{B}$가 각각 대응한다. 끼인각 $\\angle \\mathrm{A}$가 같으므로 대응하는 두 변의 길이의 비가 같아야 하며 $\\frac{\\overline{\\mathrm{AD}}}{\\overline{\\mathrm{AC}}}=\\frac{\\overline{\\mathrm{AE}}}{\\overline{\\mathrm{AB}}}$이다.",
          "값을 대입하면 $\\frac{\\overline{\\mathrm{AD}}}{18}=\\frac{\\overline{\\mathrm{AE}}}{12}$이므로 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=18:12=3:2$이다. $3$과 $2$가 서로소이고 두 길이가 정수이므로 자연수 $m$에 대하여 $\\overline{\\mathrm{AD}}=3m$, $\\overline{\\mathrm{AE}}=2m$이다.",
          "두 점이 양 끝점이 아니므로 $0<3m<12$, $0<2m<18$이며 등호는 들어가지 않는다. 첫째 조건에서 $m<4$, 둘째 조건에서 $m<9$이므로 더 강한 조건은 $m<4$이다.",
          "남는 후보는 $m=1$, $2$, $3$이고 짝은 $(3,2)$, $(6,4)$, $(9,6)$이다. $m=4$이면 $\\overline{\\mathrm{AD}}=12$로 점 $\\mathrm{D}$가 점 $\\mathrm{B}$와 겹쳐 끝점이 되므로 탈락하고, $m$이 $5$ 이상이면 $\\overline{\\mathrm{AD}}$가 $12$보다 커서 선분 $\\mathrm{AB}$ 밖에 놓이므로 탈락한다.",
          "검산하면 $\\frac{3}{18}=\\frac{2}{12}$, $\\frac{6}{18}=\\frac{4}{12}$, $\\frac{9}{18}=\\frac{6}{12}$이고 세 짝의 길이는 모두 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{AC}}$ 안쪽에 있다. 따라서 가능한 짝의 개수는 $3$이다.",
        ],
        methods: [
          {
            full: "대응 관계(D와 C, E와 B)를 바르게 쓰고 끼인각 A 공통과 비례식 AD/AC=AE/AB를 세워 AD:AE=$3$:$2$를 얻으면 $2$점",
            partial:
              "비례식은 세웠으나 대응 관계 설명이 없거나, 비의 계산에서 사소한 실수가 있으면 $1$점",
            alternative:
              "닮음비를 k로 두고 AD=$18$k, AE=$12$k로 놓아 같은 비를 얻는 풀이도 $2$점",
            error:
              "대응을 AD/AB=AE/AC로 잘못 잡아 비를 $2$:$3$으로 얻으면 $0$점 또는 $1$점",
          },
          {
            full: "$3$과 $2$가 서로소이므로 AD=$3$m, AE=$2$m(m은 자연수)로 정수 조건을 처리하면 $2$점",
            partial:
              "AD=$3$m, AE=$2$m으로 두었으나 m이 자연수인 이유나 서로소 설명이 없으면 $1$점",
            alternative:
              "AD=$3$, $6$, $9$, ... 와 같이 $3$의 배수와 대응하는 $2$의 배수를 짝지어 나열하는 풀이도 $2$점",
            error:
              "AD와 AE를 각각 독립적인 정수로 보아 비를 무시하고 개수를 세면 $0$점",
          },
          {
            full: "양 끝점이 아니므로 $3$m<$12$, $2$m<$18$(등호 제외)을 세워 m=$1$, $2$, $3$만 남기고 m=$4$가 탈락하는 이유를 쓰면 $2$점",
            partial:
              "m<$4$까지 구했으나 m=$4$ 탈락 이유가 없거나 한쪽 조건만 검토하면 $1$점",
            alternative:
              "AD=$3$, $6$, $9$, $12$, $15$, ... 를 직접 조사하여 $12$ 이상이 탈락함을 보이는 풀이도 $2$점",
            error: "$3$m≤$12$로 등호를 포함해 m=$4$를 넣어 $4$개로 답하는 오류",
          },
        ],
      },
      {
        values: [20, 30],
        answer: ["6"],
        branch: "조건을 만족하는 경우 6가지",
        steps: [
          "꼭짓점 $\\mathrm{A}$는 공통이고 $\\triangle \\mathrm{ADE} \\backsim \\triangle \\mathrm{ACB}$에서 꼭짓점 $\\mathrm{D}$와 $\\mathrm{C}$, $\\mathrm{E}$와 $\\mathrm{B}$가 각각 대응한다. 끼인각 $\\angle \\mathrm{A}$가 같으므로 대응하는 두 변의 길이의 비가 같아야 하며 $\\frac{\\overline{\\mathrm{AD}}}{\\overline{\\mathrm{AC}}}=\\frac{\\overline{\\mathrm{AE}}}{\\overline{\\mathrm{AB}}}$이다.",
          "값을 대입하면 $\\frac{\\overline{\\mathrm{AD}}}{30}=\\frac{\\overline{\\mathrm{AE}}}{20}$이므로 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=30:20=3:2$이다. $3$과 $2$가 서로소이고 두 길이가 정수이므로 자연수 $m$에 대하여 $\\overline{\\mathrm{AD}}=3m$, $\\overline{\\mathrm{AE}}=2m$이다.",
          "두 점이 양 끝점이 아니므로 $0<3m<20$, $0<2m<30$이며 등호는 들어가지 않는다. 첫째 조건에서 $m\\leq6$, 둘째 조건에서 $m\\leq14$이므로 더 강한 조건은 $m\\leq6$이다.",
          "남는 후보는 $m=1$, $2$, $3$, $4$, $5$, $6$이고 짝은 $(3,2)$, $(6,4)$, $(9,6)$, $(12,8)$, $(15,10)$, $(18,12)$이다. 이때 $\\overline{\\mathrm{AD}}$의 최댓값은 $18$로 $20$보다 작고 $\\overline{\\mathrm{AE}}$의 최댓값은 $12$로 $30$보다 작다. $m=7$이면 $\\overline{\\mathrm{AD}}=21$로 $20$보다 커서 탈락하고, $m$이 $8$ 이상이면 더 커지므로 모두 탈락한다.",
          "검산하면 $\\frac{18}{30}=\\frac{12}{20}$ 등 여섯 짝 모두 두 비가 같고 두 점이 각각 선분의 내부에 있다. 따라서 가능한 짝의 개수는 $6$이다.",
        ],
        methods: [
          {
            full: "대응 관계를 바르게 쓰고 AD/AC=AE/AB에서 AD:AE=$3$:$2$를 얻으면 $2$점",
            partial:
              "비례식은 맞으나 대응 설명이 없거나 계산에서 사소한 실수가 있으면 $1$점",
            alternative:
              "닮음비를 k로 두고 AD=$30$k, AE=$20$k로 놓아 같은 비를 얻는 풀이도 $2$점",
            error:
              "AD/AB=AE/AC로 대응을 잘못 잡아 비를 $2$:$3$으로 얻는 오류는 $0$점 또는 $1$점",
          },
          {
            full: "서로소인 $3$과 $2$를 이용해 AD=$3$m, AE=$2$m(m은 자연수)로 정수 조건을 처리하면 $2$점",
            partial:
              "매개변수는 세웠으나 자연수 조건이나 서로소 근거가 빠지면 $1$점",
            alternative:
              "AD=$3$, $6$, $9$, ... 와 AE=$2$, $4$, $6$, ... 을 짝지어 나열하는 풀이도 $2$점",
            error:
              "비를 무시하고 AD, AE를 따로 세어 개수를 구하는 오류는 $0$점",
          },
          {
            full: "$3$m<$20$, $2$m<$30$(등호 제외)에서 m≤$6$을 얻고 m=$1$부터 $6$까지 남기며 m=$7$이 탈락하는 이유를 쓰면 $2$점",
            partial:
              "m≤$6$까지는 구했으나 탈락 후보 설명이 없거나 한쪽 조건만 검토하면 $1$점",
            alternative:
              "AD=$3$, $6$, ... , $18$, $21$의 값을 직접 조사하여 $21$이 $20$보다 큼을 보이는 풀이도 $2$점",
            error: "$2$m<$30$만 적용해 m≤$14$로 답을 $14$개로 구하는 오류",
          },
        ],
      },
      {
        values: [15, 10],
        answer: ["3"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "꼭짓점 $\\mathrm{A}$는 공통이고 $\\triangle \\mathrm{ADE} \\backsim \\triangle \\mathrm{ACB}$에서 꼭짓점 $\\mathrm{D}$와 $\\mathrm{C}$, $\\mathrm{E}$와 $\\mathrm{B}$가 각각 대응한다. 끼인각 $\\angle \\mathrm{A}$가 같으므로 대응하는 두 변의 길이의 비가 같아야 하며 $\\frac{\\overline{\\mathrm{AD}}}{\\overline{\\mathrm{AC}}}=\\frac{\\overline{\\mathrm{AE}}}{\\overline{\\mathrm{AB}}}$이다.",
          "값을 대입하면 $\\frac{\\overline{\\mathrm{AD}}}{10}=\\frac{\\overline{\\mathrm{AE}}}{15}$이므로 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=10:15=2:3$이다. $2$와 $3$이 서로소이고 두 길이가 정수이므로 자연수 $m$에 대하여 $\\overline{\\mathrm{AD}}=2m$, $\\overline{\\mathrm{AE}}=3m$이다.",
          "두 점이 양 끝점이 아니므로 $0<2m<15$, $0<3m<10$이며 등호는 들어가지 않는다. 첫째 조건에서 $m\\leq7$, 둘째 조건에서 $m\\leq3$이므로 더 강한 조건은 $m\\leq3$이다.",
          "남는 후보는 $m=1$, $2$, $3$이고 짝은 $(2,3)$, $(4,6)$, $(6,9)$이다. $m=4$이면 $\\overline{\\mathrm{AE}}=12$로 $\\overline{\\mathrm{AC}}=10$보다 커서 선분 $\\mathrm{AC}$ 밖에 놓이므로 탈락하고, $m$이 $5$ 이상이면 $\\overline{\\mathrm{AE}}$가 더 커지므로 모두 탈락한다.",
          "검산하면 $\\frac{2}{10}=\\frac{3}{15}$, $\\frac{4}{10}=\\frac{6}{15}$, $\\frac{6}{10}=\\frac{9}{15}$이고 $\\overline{\\mathrm{AD}}$는 $15$보다, $\\overline{\\mathrm{AE}}$는 $10$보다 작다. 따라서 가능한 짝의 개수는 $3$이다.",
        ],
        methods: [
          {
            full: "대응 관계를 바르게 쓰고 AD/AC=AE/AB에서 AD:AE=$2$:$3$을 얻으면 $2$점",
            partial:
              "비례식은 맞으나 대응 설명이 없거나 비 계산에 사소한 실수가 있으면 $1$점",
            alternative:
              "닮음비를 k로 두고 AD=$10$k, AE=$15$k로 놓아 같은 비를 얻는 풀이도 $2$점",
            error:
              "AD/AB=AE/AC로 잘못 대응시켜 비를 $3$:$2$로 얻는 오류는 $0$점 또는 $1$점",
          },
          {
            full: "서로소인 $2$와 $3$을 이용해 AD=$2$m, AE=$3$m(m은 자연수)로 정수 조건을 처리하면 $2$점",
            partial:
              "매개변수는 세웠으나 자연수 조건이나 서로소 근거가 빠지면 $1$점",
            alternative:
              "AD=$2$, $4$, $6$, ... 와 AE=$3$, $6$, $9$, ... 를 짝지어 나열하는 풀이도 $2$점",
            error: "비를 무시하고 AD, AE를 따로 세는 오류는 $0$점",
          },
          {
            full: "$2$m<$15$와 $3$m<$10$(등호 제외)을 모두 세우고 더 강한 조건 m≤$3$을 선택해 m=$4$가 탈락하는 이유까지 쓰면 $2$점",
            partial:
              "두 조건 중 하나만 검토하거나 m=$4$ 탈락 이유가 없으면 $1$점",
            alternative:
              "AE=$3$, $6$, $9$, $12$의 값을 직접 조사하여 $12$가 $10$보다 큼을 보이는 풀이도 $2$점",
            error: "AB=$15$만 보고 $2$m<$15$로 m≤$7$, 즉 $7$개로 답하는 오류",
          },
        ],
      },
      {
        values: [14, 21],
        answer: ["4"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\triangle \\mathrm{ADE}\\backsim\\triangle \\mathrm{ACB}$에서 꼭짓점 $\\mathrm{A}$, $\\mathrm{D}$, $\\mathrm{E}$는 각각 $\\mathrm{A}$, $\\mathrm{C}$, $\\mathrm{B}$에 대응한다. 따라서 $\\overline{\\mathrm{AD}}$는 $\\overline{\\mathrm{AC}}$에, $\\overline{\\mathrm{AE}}$는 $\\overline{\\mathrm{AB}}$에 대응하고, 대응변의 길이의 비는 일정하다.",
          "대응변의 비를 식으로 쓰면 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AE}}:\\overline{\\mathrm{AB}}$이다. 여기에 $\\overline{\\mathrm{AC}}=21$, $\\overline{\\mathrm{AB}}=14$를 넣으면 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=21:14=3:2$이다. 두 길이가 모두 정수이므로 어떤 자연수 $m$에 대하여 $\\overline{\\mathrm{AD}}=3m$, $\\overline{\\mathrm{AE}}=2m$으로 나타낼 수 있다.",
          "점 $\\mathrm{D}$는 선분 $\\mathrm{AB}$ 위에서 양 끝점이 아니므로 $0<\\overline{\\mathrm{AD}}<14$이다. 점 $\\mathrm{E}$도 같은 이유로 $0<\\overline{\\mathrm{AE}}<21$이다. 즉 $3m<14$, $2m<21$이어야 한다. $3m=14$를 만족하는 자연수 $m$은 없으므로 양끝을 포함하는지에 따라 결과가 달라지지 않지만, 문제의 조건대로 끝점은 제외한다.",
          "후보를 하나씩 조사한다. $m=1$이면 $(3,2)$, $m=2$이면 $(6,4)$, $m=3$이면 $(9,6)$, $m=4$이면 $(12,8)$이고, 네 경우 모두 $\\overline{\\mathrm{AD}}<14$, $\\overline{\\mathrm{AE}}<21$을 만족한다. $m=5$이면 $\\overline{\\mathrm{AD}}=15$로 $14$보다 크므로 탈락하고, $m\\ge5$인 모든 자연수는 $3m\\ge15$이므로 같은 이유로 탈락한다. $m=1,2,3,4$ 외의 후보는 없다.",
          "검산하면 네 짝은 모두 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=3:2$이고 두 점의 위치 조건을 만족한다. 서로 다른 짝은 $4$개이므로 답은 $4$이다.",
        ],
        methods: [
          {
            full: "[$2$점] 대응 관계($\\mathrm{D}$↔$\\mathrm{C}$, $\\mathrm{E}$↔$\\mathrm{B}$)를 바르게 잡고 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=3:2$를 유도하여 $\\overline{\\mathrm{AD}}=3m$, $\\overline{\\mathrm{AE}}=2m$으로 나타낸다.",
            partial:
              "[$1$점] 대응변의 비 식은 세웠으나 비를 정리하는 과정에서 계산 실수를 하거나, 정수 조건을 $m$으로 나타내지 못한다.",
            alternative:
              "닮음비 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AE}}:\\overline{\\mathrm{AB}}$를 이용하여 $14\\overline{\\mathrm{AD}}=21\\overline{\\mathrm{AE}}$로 정리해도 같은 점수를 준다.",
            error:
              "$\\mathrm{D}$를 $\\mathrm{B}$에 대응시켜 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AE}}=2:3$으로 놓는 오류가 있다. 이 경우 이후 판단이 옳으면 방법점수를 인정하되 대응 항목은 $0$점이다.",
          },
          {
            full: "[$2$점] 두 점의 위치 조건 $3m<14$, $2m<21$을 세우고, 양 끝점이 제외되는 것을 반영하여 자연수 $m$의 범위를 바르게 구한다.",
            partial:
              "[$1$점] 한쪽 조건만 사용하거나 끝점 포함 여부를 잘못 처리한다.",
            alternative:
              "$\\overline{\\mathrm{AD}}$의 가능한 값 $1$부터 $13$ 중 $3$의 배수만 골라 $\\overline{\\mathrm{AE}}$를 구하는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{AE}}<21$만 사용하여 $m=1$부터 $10$까지로 보고 $10$개로 답하는 오류가 있다.",
          },
          {
            full: "[$2$점] $m=1,2,3,4$의 네 짝을 모두 나열하고 $m=5$ 이상이 탈락하는 이유를 $3m\\ge15>14$로 제시한다.",
            partial:
              "[$1$점] 짝은 나열했으나 탈락하는 후보의 이유를 쓰지 않거나, 한 짝을 빠뜨린다.",
            alternative:
              "표를 만들어 $m$의 값에 따른 $\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{AE}}$를 비교하는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{AD}}=15$인 $m=5$를 포함하여 $5$개로 답하는 오류가 있다.",
          },
        ],
      },
    ],
  },
];

export const m206part1ExtraWave5ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
