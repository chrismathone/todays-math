import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20701-formula-6511f5eb4be6",
    grade: "중2",
    section: "삼각형에서 평행선 사이의 선분의 길이의 비",
    difficulty: "심화중",
    title: "직선 위 위치를 나누어 두 연장 조각의 합에서 평행선의 길이 역추론",
    insight:
      "첫째 판단은 내부와 두 방향 연장선에서 모두 닮음이 성립함을 확인하는 것이다. 둘째 판단은 BD와 CE가 닮음비와 관계없이 AB:AC로 묶인다는 조각의 비를 찾아 미지수를 하나로 줄이는 것이다. 셋째 판단은 같은 BD에 대해 위치별로 AD가 달라지는 경계를 분리하고, 불가능하거나 퇴화한 경우를 배제해 후보가 완전함을 보이는 것이다. 판본에 따라 답이 두 개(내부와 B 쪽), 한 개(D=A 배제), 두 개(B 쪽과 A 쪽)로 달라진다.",
    prerequisites: ["m1-02-01-c7", "m1-03-06-c4"],
    template:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[p]]$, $\\overline{\\mathrm{AC}}=[[q]]$, $\\overline{\\mathrm{BC}}=[[r]]$이다. 직선 $\\mathrm{AB}$ 위에 점 $\\mathrm{A}$, $\\mathrm{B}$와 다른 점 $\\mathrm{D}$를 잡고, $\\mathrm{D}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선이 직선 $\\mathrm{AC}$와 만나는 점을 $\\mathrm{E}$라 한다. 점 $\\mathrm{D}$는 선분 $\\mathrm{AB}$의 내부에 있을 수도 있고, 어느 쪽 연장선 위에 있을 수도 있다. $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{CE}}=[[t]]$일 때 $\\overline{\\mathrm{DE}}$의 길이가 될 수 있는 값을 모두 구하고, 그 밖의 값은 없음을 설명하시오.",
    parameters: ["p", "q", "r", "t"],
    domains: [
      {
        name: "x",
        low: ["arithmetic", "*", ["neg", ["int", "3"]], ["var", "p"]],
        high: ["arithmetic", "*", ["int", "3"], ["var", "p"]],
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
            ["arithmetic", "+", ["var", "p"], ["var", "q"]],
            ["call", "abs", [["arithmetic", "-", ["var", "x"], ["var", "p"]]]],
          ],
          ["arithmetic", "*", ["var", "t"], ["var", "p"]],
        ],
      ],
      [
        "compare",
        ["!="],
        [
          ["var", "x"],
          ["int", "0"],
        ],
      ],
    ],
    score: [
      "arithmetic",
      "/",
      ["arithmetic", "*", ["var", "r"], ["call", "abs", [["var", "x"]]]],
      ["var", "p"],
    ],
    reduction: "values",
    editions: [
      {
        values: [12, 8, 10, 10],
        answer: ["5", "15"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{D}$는 선분 $\\mathrm{AB}$의 내부, $\\mathrm{B}$ 쪽 연장선, $\\mathrm{A}$ 쪽 연장선 중 한 곳에 있다. 세 경우 모두 $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 동위각 또는 엇각이 같아 $\\triangle\\mathrm{ADE}\\sim\\triangle\\mathrm{ABC}$이다. 닮음비를 $k=\\dfrac{\\overline{\\mathrm{AD}}}{12}$라 하면 $\\overline{\\mathrm{AE}}=8k$, $\\overline{\\mathrm{DE}}=10k$이다.",
          "내부에서는 $0<k<1$이고 $\\overline{\\mathrm{BD}}=12(1-k)$, $\\overline{\\mathrm{CE}}=8(1-k)$이다. $\\mathrm{B}$ 쪽 연장선에서는 $k>1$이고 $\\overline{\\mathrm{BD}}=12(k-1)$, $\\overline{\\mathrm{CE}}=8(k-1)$이다. $\\mathrm{A}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=12(1+k)$, $\\overline{\\mathrm{CE}}=8(1+k)$이다. 세 경우 모두 $\\overline{\\mathrm{CE}}=\\dfrac{2}{3}\\overline{\\mathrm{BD}}$가 성립한다.",
          "조건 $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{CE}}=10$에 대입하면 $\\overline{\\mathrm{BD}}+\\dfrac{2}{3}\\overline{\\mathrm{BD}}=\\dfrac{5}{3}\\overline{\\mathrm{BD}}=10$이므로 $\\overline{\\mathrm{BD}}=6$이다. 이 값은 위치와 관계없이 하나로 정해지므로 이제 위치별로 가능한지 따진다.",
          "내부이면 $\\overline{\\mathrm{AD}}=12-6=6$이어서 가능하고 $k=\\dfrac{1}{2}$이다. $\\mathrm{B}$ 쪽 연장선이면 $\\overline{\\mathrm{AD}}=12+6=18$이어서 가능하고 $k=\\dfrac{3}{2}$이다. $\\mathrm{A}$ 쪽 연장선이면 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AD}}+12>12$여야 하는데 $\\overline{\\mathrm{BD}}=6$이므로 불가능하다. 따라서 가능한 위치는 두 곳뿐이다.",
          "내부일 때 $\\overline{\\mathrm{DE}}=10\\times\\dfrac{1}{2}=5$이고, $\\mathrm{B}$ 쪽 연장선일 때 $\\overline{\\mathrm{DE}}=10\\times\\dfrac{3}{2}=15$이다. 검산하면 내부에서 $\\overline{\\mathrm{CE}}=8\\times\\dfrac{1}{2}=4$, 연장선에서 $\\overline{\\mathrm{CE}}=8\\times\\dfrac{1}{2}=4$이고 두 경우 모두 $6+4=10$이다. 따라서 가능한 값은 $5$와 $15$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: 세 위치 모두에서 평행에 의한 각의 크기 관계로 $\\triangle\\mathrm{ADE}\\sim\\triangle\\mathrm{ABC}$를 보이고, $\\overline{\\mathrm{CE}}=\\dfrac{2}{3}\\overline{\\mathrm{BD}}$가 위치와 관계없이 성립함을 근거와 함께 쓴다.",
            partial:
              "$1$점: 한 위치에서만 닮음과 비를 보이거나, 비 $\\dfrac{2}{3}$를 근거 없이 사용한다.",
            alternative:
              "평행선 사이의 선분의 비 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AE}}:\\overline{\\mathrm{AC}}$에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}$를 끌어내어도 같은 점수를 준다.",
            error:
              "$\\mathrm{A}$ 쪽 연장선에서 $\\overline{\\mathrm{BD}}=12(k-1)$로 써서 $\\overline{\\mathrm{BD}}=12(1+k)$를 놓치는 오류와, $\\overline{\\mathrm{CE}}$를 $\\overline{\\mathrm{AC}}-\\overline{\\mathrm{AE}}$로만 처리하는 오류가 있다.",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{BD}}+\\dfrac{2}{3}\\overline{\\mathrm{BD}}=10$을 세워 $\\overline{\\mathrm{BD}}=6$을 구한다.",
            partial:
              "$1$점: 식은 옳게 세웠으나 계산 실수로 $\\overline{\\mathrm{BD}}$가 틀린다.",
            alternative:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=3:2$로 보고 $\\overline{\\mathrm{BD}}=10\\times\\dfrac{3}{5}=6$으로 구해도 정답으로 인정한다.",
            error:
              "$\\dfrac{5}{3}\\overline{\\mathrm{BD}}=10$에서 $\\overline{\\mathrm{BD}}=\\dfrac{50}{3}$으로 곱셈과 나눗셈을 혼동하는 오류가 있다.",
          },
          {
            full: "$2$점: 세 위치를 모두 판정하여 내부와 $\\mathrm{B}$ 쪽 연장선은 가능하고 $\\mathrm{A}$ 쪽 연장선은 $\\overline{\\mathrm{BD}}>12$이어야 하므로 불가능함을 밝히며, 남은 위치가 전부임을 설명한다.",
            partial:
              "$1$점: 가능한 두 위치를 찾았으나 $\\mathrm{A}$ 쪽 연장선의 배제 이유가 빠졌다.",
            alternative:
              "수직선에서 $\\mathrm{A}$를 $0$, $\\mathrm{B}$를 $12$로 두고 $|12-t|=6$인 $t=6$, $t=18$을 구한 뒤 $t\\ne0,12$를 확인해도 인정한다.",
            error:
              "$\\mathrm{A}$ 쪽 연장선을 아예 검토하지 않거나 $\\overline{\\mathrm{AD}}=-6$을 길이로 허용하는 오류가 있다.",
          },
        ],
      },
      {
        values: [9, 6, 12, 15],
        answer: ["24"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{D}$가 선분 $\\mathrm{AB}$의 내부에 있든 어느 쪽 연장선 위에 있든 $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 대응하는 각이 같아 $\\triangle\\mathrm{ADE}\\sim\\triangle\\mathrm{ABC}$이다. 닮음비를 $k=\\dfrac{\\overline{\\mathrm{AD}}}{9}$라 하면 $\\overline{\\mathrm{AE}}=6k$, $\\overline{\\mathrm{DE}}=12k$이다.",
          "내부에서는 $\\overline{\\mathrm{BD}}=9(1-k)$, $\\overline{\\mathrm{CE}}=6(1-k)$이다. $\\mathrm{B}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=9(k-1)$, $\\overline{\\mathrm{CE}}=6(k-1)$이다. $\\mathrm{A}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=9(1+k)$, $\\overline{\\mathrm{CE}}=6(1+k)$이다. 어느 경우든 $\\overline{\\mathrm{CE}}=\\dfrac{2}{3}\\overline{\\mathrm{BD}}$이다.",
          "조건 $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{CE}}=15$에서 $\\dfrac{5}{3}\\overline{\\mathrm{BD}}=15$이므로 $\\overline{\\mathrm{BD}}=9$이다.",
          "내부이면 $\\overline{\\mathrm{AD}}=9-9=0$이 되어 $\\mathrm{D}$가 $\\mathrm{A}$와 겹치므로 제외한다. $\\mathrm{A}$ 쪽 연장선이면 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AD}}+9$에서 $9=\\overline{\\mathrm{AD}}+9$이므로 $\\overline{\\mathrm{AD}}=0$이 되어 역시 $\\mathrm{D}=\\mathrm{A}$이므로 제외한다. $\\mathrm{B}$ 쪽 연장선이면 $\\overline{\\mathrm{AD}}=9+9=18$이어서 가능하고 $k=2$이다.",
          "이때 $\\overline{\\mathrm{DE}}=12\\times2=24$이다. 검산하면 $\\overline{\\mathrm{AE}}=6\\times2=12$이므로 $\\overline{\\mathrm{CE}}=12-6=6$이고 $9+6=15$로 조건을 만족한다. 따라서 가능한 값은 $24$ 하나뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: 세 위치 모두에서 닮음을 보이고 $\\overline{\\mathrm{CE}}=\\dfrac{2}{3}\\overline{\\mathrm{BD}}$를 근거와 함께 쓴다.",
            partial:
              "$1$점: 한 위치에서만 닮음과 비를 보이거나 비를 근거 없이 사용한다.",
            alternative:
              "평행선 사이의 선분의 비로 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=9:6$을 보여도 인정한다.",
            error:
              "$\\overline{\\mathrm{DE}}=\\overline{\\mathrm{BC}}$로 보거나 비를 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{BC}}$로 잘못 적용하는 오류가 있다.",
          },
          {
            full: "$2$점: $\\dfrac{5}{3}\\overline{\\mathrm{BD}}=15$를 세워 $\\overline{\\mathrm{BD}}=9$를 구한다.",
            partial: "$1$점: 식은 옳으나 계산 실수로 값이 틀린다.",
            alternative:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=3:2$를 이용해 $\\overline{\\mathrm{BD}}=15\\times\\dfrac{3}{5}=9$로 구해도 인정한다.",
            error:
              "합 $15$를 $\\overline{\\mathrm{BD}}$ 자체로 보거나 $\\dfrac{5}{3}$를 $\\dfrac{3}{5}$으로 뒤집는 오류가 있다.",
          },
          {
            full: "$2$점: 내부와 $\\mathrm{A}$ 쪽 연장선에서는 모두 $\\overline{\\mathrm{AD}}=0$이 되어 $\\mathrm{D}=\\mathrm{A}$이므로 제외하고, $\\mathrm{B}$ 쪽 연장선만 가능함을 밝힌다.",
            partial:
              "$1$점: $\\mathrm{B}$ 쪽 연장선의 해를 찾았으나 다른 두 위치의 배제 이유가 하나 이상 빠졌다.",
            alternative:
              "수직선에서 $\\mathrm{A}$를 $0$, $\\mathrm{B}$를 $9$로 두고 $|9-t|=9$의 해 $t=0$, $t=18$ 중 $t=0$을 제외해도 인정한다.",
            error:
              "$\\mathrm{D}=\\mathrm{A}$인 해를 제외하지 않고 $\\overline{\\mathrm{DE}}=0$을 답에 포함하는 오류가 있다.",
          },
        ],
      },
      {
        values: [10, 15, 20, 40],
        answer: ["12", "52"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 점 $\\mathrm{D}$의 위치와 관계없이 동위각 또는 엇각이 같아 $\\triangle\\mathrm{ADE}\\sim\\triangle\\mathrm{ABC}$이다. 닮음비를 $k=\\dfrac{\\overline{\\mathrm{AD}}}{10}$이라 하면 $\\overline{\\mathrm{AE}}=15k$, $\\overline{\\mathrm{DE}}=20k$이다.",
          "내부에서는 $\\overline{\\mathrm{BD}}=10(1-k)$, $\\overline{\\mathrm{CE}}=15(1-k)$이다. $\\mathrm{B}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=10(k-1)$, $\\overline{\\mathrm{CE}}=15(k-1)$이다. $\\mathrm{A}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=10(1+k)$, $\\overline{\\mathrm{CE}}=15(1+k)$이다. 세 경우 모두 $\\overline{\\mathrm{CE}}=\\dfrac{3}{2}\\overline{\\mathrm{BD}}$이다.",
          "조건 $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{CE}}=40$에서 $\\dfrac{5}{2}\\overline{\\mathrm{BD}}=40$이므로 $\\overline{\\mathrm{BD}}=16$이다.",
          "내부이면 $\\overline{\\mathrm{BD}}<\\overline{\\mathrm{AB}}=10$이어야 하는데 $16>10$이므로 불가능하다. $\\mathrm{B}$ 쪽 연장선이면 $\\overline{\\mathrm{AD}}=10+16=26$이어서 가능하고 $k=\\dfrac{13}{5}$이다. $\\mathrm{A}$ 쪽 연장선이면 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AD}}+10$에서 $\\overline{\\mathrm{AD}}=6$이어서 가능하고 $k=\\dfrac{3}{5}$이다.",
          "$\\mathrm{B}$ 쪽에서는 $\\overline{\\mathrm{DE}}=20\\times\\dfrac{13}{5}=52$이고, $\\mathrm{A}$ 쪽에서는 $\\overline{\\mathrm{DE}}=20\\times\\dfrac{3}{5}=12$이다.",
          "검산하면 $\\mathrm{B}$ 쪽에서 $\\overline{\\mathrm{CE}}=15\\times\\dfrac{8}{5}=24$이고, $\\mathrm{A}$ 쪽에서 $\\overline{\\mathrm{CE}}=15\\times\\dfrac{8}{5}=24$이다. 두 경우 모두 $16+24=40$을 만족하므로 가능한 값은 $12$와 $52$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: 세 위치 모두에서 닮음을 보이고 $\\overline{\\mathrm{CE}}=\\dfrac{3}{2}\\overline{\\mathrm{BD}}$를 근거와 함께 쓴다.",
            partial:
              "$1$점: 한 위치에서만 닮음과 비를 보이거나 비를 근거 없이 사용한다.",
            alternative:
              "평행선 사이의 선분의 비로 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=10:15$를 보여도 인정한다.",
            error:
              "$\\overline{\\mathrm{CE}}$를 $\\overline{\\mathrm{AB}}$ 기준의 비 $\\dfrac{2}{3}$로 곱하는 등 비의 대응을 뒤집는 오류가 있다.",
          },
          {
            full: "$2$점: $\\dfrac{5}{2}\\overline{\\mathrm{BD}}=40$을 세워 $\\overline{\\mathrm{BD}}=16$을 구한다.",
            partial: "$1$점: 식은 옳으나 계산 실수로 값이 틀린다.",
            alternative:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=2:3$을 이용해 $\\overline{\\mathrm{BD}}=40\\times\\dfrac{2}{5}=16$으로 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}=40\\times\\dfrac{3}{5}=24$처럼 비의 대응을 거꾸로 쓰는 오류가 있다.",
          },
          {
            full: "$2$점: 내부는 $\\overline{\\mathrm{BD}}<10$ 때문에 불가능하고, $\\mathrm{B}$ 쪽과 $\\mathrm{A}$ 쪽 연장선은 모두 가능함을 판정하여 두 위치가 전부임을 설명한다.",
            partial:
              "$1$점: 두 가능한 위치를 찾았으나 내부의 배제 이유가 빠졌다.",
            alternative:
              "수직선에서 $\\mathrm{A}$를 $0$, $\\mathrm{B}$를 $10$으로 두고 $|10-t|=16$의 해 $t=-6$, $t=26$을 구해도 인정한다.",
            error:
              "$\\mathrm{A}$ 쪽 연장선에서 $\\overline{\\mathrm{AD}}=16+10=26$으로 계산하여 $\\mathrm{B}$ 쪽과 같은 위치로 처리하는 오류가 있다.",
          },
        ],
      },
      {
        values: [15, 10, 12, 5],
        answer: ["48/5", "72/5"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}$이므로 점 $\\mathrm{D}$가 어디에 있든 대응하는 각이 같아 $\\triangle\\mathrm{ADE}\\sim\\triangle\\mathrm{ABC}$이다. 닮음비를 $k=\\dfrac{\\overline{\\mathrm{AD}}}{15}$라 하면 $\\overline{\\mathrm{AE}}=10k$, $\\overline{\\mathrm{DE}}=12k$이다.",
          "내부에서는 $\\overline{\\mathrm{BD}}=15(1-k)$, $\\overline{\\mathrm{CE}}=10(1-k)$이다. $\\mathrm{B}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=15(k-1)$, $\\overline{\\mathrm{CE}}=10(k-1)$이다. $\\mathrm{A}$ 쪽 연장선에서는 $\\overline{\\mathrm{BD}}=15(1+k)$, $\\overline{\\mathrm{CE}}=10(1+k)$이다. 어느 경우든 $\\overline{\\mathrm{CE}}=\\dfrac{2}{3}\\overline{\\mathrm{BD}}$이다.",
          "조건 $\\overline{\\mathrm{BD}}+\\overline{\\mathrm{CE}}=5$에서 $\\dfrac{5}{3}\\overline{\\mathrm{BD}}=5$이므로 $\\overline{\\mathrm{BD}}=3$이다.",
          "내부이면 $\\overline{\\mathrm{AD}}=15-3=12$이어서 가능하고 $k=\\dfrac{4}{5}$이다. $\\mathrm{B}$ 쪽 연장선이면 $\\overline{\\mathrm{AD}}=15+3=18$이어서 가능하고 $k=\\dfrac{6}{5}$이다. $\\mathrm{A}$ 쪽 연장선이면 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{AD}}+15>15$여야 하는데 $\\overline{\\mathrm{BD}}=3$이므로 불가능하다.",
          "내부일 때 $\\overline{\\mathrm{DE}}=12\\times\\dfrac{4}{5}=\\dfrac{48}{5}$이고, $\\mathrm{B}$ 쪽 연장선일 때 $\\overline{\\mathrm{DE}}=12\\times\\dfrac{6}{5}=\\dfrac{72}{5}$이다.",
          "검산하면 내부에서 $\\overline{\\mathrm{CE}}=10\\times\\dfrac{1}{5}=2$이고, $\\mathrm{B}$ 쪽에서도 $\\overline{\\mathrm{CE}}=10\\times\\dfrac{1}{5}=2$이다. 두 경우 모두 $3+2=5$를 만족하므로 가능한 값은 $\\dfrac{48}{5}$과 $\\dfrac{72}{5}$뿐이다.",
        ],
        methods: [
          {
            full: "$2$점: 세 위치 모두에서 닮음을 보이고 $\\overline{\\mathrm{CE}}=\\dfrac{2}{3}\\overline{\\mathrm{BD}}$를 근거와 함께 쓴다.",
            partial:
              "$1$점: 한 위치에서만 닮음과 비를 보이거나 비를 근거 없이 사용한다.",
            alternative:
              "평행선 사이의 선분의 비로 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=15:10$을 보여도 인정한다.",
            error:
              "닮음비를 $\\overline{\\mathrm{BC}}$ 기준으로 잘못 잡아 $\\overline{\\mathrm{DE}}$와 $\\overline{\\mathrm{BC}}$의 길이를 같게 두는 오류가 있다.",
          },
          {
            full: "$2$점: $\\dfrac{5}{3}\\overline{\\mathrm{BD}}=5$를 세워 $\\overline{\\mathrm{BD}}=3$을 구한다.",
            partial: "$1$점: 식은 옳으나 계산 실수로 값이 틀린다.",
            alternative:
              "$\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CE}}=3:2$를 이용해 $\\overline{\\mathrm{BD}}=5\\times\\dfrac{3}{5}=3$으로 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{BD}}=5\\times\\dfrac{2}{5}=2$처럼 비를 뒤집어 $\\overline{\\mathrm{CE}}$의 값을 $\\overline{\\mathrm{BD}}$로 쓰는 오류가 있다.",
          },
          {
            full: "$2$점: 내부와 $\\mathrm{B}$ 쪽 연장선은 가능하고 $\\mathrm{A}$ 쪽 연장선은 $\\overline{\\mathrm{BD}}>15$이어야 하므로 불가능함을 밝히며, 두 위치가 전부임을 설명한다.",
            partial:
              "$1$점: 가능한 두 위치를 찾았으나 $\\mathrm{A}$ 쪽 연장선의 배제 이유가 빠졌다.",
            alternative:
              "수직선에서 $\\mathrm{A}$를 $0$, $\\mathrm{B}$를 $15$로 두고 $|15-t|=3$의 해 $t=12$, $t=18$을 구해도 인정한다.",
            error:
              "$\\mathrm{A}$ 쪽 연장선을 $\\overline{\\mathrm{AD}}=3-15=-12$로 계산하여 해로 인정하거나, 내부의 $k$를 $1$보다 크게 쓰는 오류가 있다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20706-formula-f460ff6dc8dd",
    grade: "중2",
    section: "닮은 도형의 넓이의 비와 부피의 비",
    difficulty: "심화상",
    title:
      "뒤집힌 정사각뿔 그릇에서 수면 넓이와 경과 시간이 모두 자연수가 되는 순간",
    insight:
      "서로 독립인 두 조건이 등장한다. 수면 넓이 조건은 제곱비에서 나오고 시간 조건은 세제곱비와 정비례에서 나온다. 각 조건이 요구하는 소인수는 서로 다르며, 어느 한 조건만으로는 답이 정해지지 않는다. 예를 들어 두 번째 판본에서 $h=4$는 시간 조건만, $h=6$은 넓이 조건만 만족한다. 따라서 이런 깊이를 빼야 하는 이유를 반드시 제시해야 한다. 또 분수가 자연수가 되는 조건을 '소인수가 있어야 한다'는 필요조건과 '그 배수이면 실제로 자연수가 된다'는 충분조건 양쪽으로 증명해야 한다. 마지막으로 깊이와 시각이 일대일로 대응한다는 점을 들어 목록이 완전함을 보여야 한다.",
    prerequisites: ["m1-01-01-c1", "m1-04-04-c1", "m1-01-04-c2"],
    template:
      "꼭짓점이 아래를 향하도록 뒤집어 놓은 정사각뿔 모양의 그릇이 있다. 그릇의 높이는 $[[p]]\\,\\mathrm{cm}$이고, 위쪽 입구인 정사각형의 한 변의 길이는 $[[q]]\\,\\mathrm{cm}$이다. 빈 그릇에 일정한 속도로 물을 넣었더니 넣기 시작한 지 정확히 $[[r]]$초 만에 그릇이 가득 찼다. 물을 넣기 시작한 후부터 가득 찰 때까지 다음 세 값이 동시에 모두 자연수가 되는 순간을 생각한다. 첫째는 $\\mathrm{cm}$ 단위로 잰 물의 깊이, 둘째는 초 단위로 잰 경과 시간, 셋째는 $\\mathrm{cm}^2$ 단위로 잰 수면의 넓이이다. 이러한 순간의 경과 시간을 모두 구하시오. 또 그 밖의 순간에는 세 값이 동시에 자연수가 될 수 없는 이유를 설명하시오.",
    parameters: ["p", "q", "r"],
    domains: [{ name: "h", low: ["int", "1"], high: ["var", "p"] }],
    conditions: [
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
              [
                "arithmetic",
                "*",
                ["arithmetic", "*", ["var", "q"], ["var", "q"]],
                ["var", "h"],
              ],
              ["var", "h"],
            ],
            ["arithmetic", "*", ["var", "p"], ["var", "p"]],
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
              ["var", "r"],
              ["arithmetic", "**", ["var", "h"], ["int", "3"]],
            ],
            ["arithmetic", "**", ["var", "p"], ["int", "3"]],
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
        ["var", "r"],
        ["arithmetic", "**", ["var", "h"], ["int", "3"]],
      ],
      ["arithmetic", "**", ["var", "p"], ["int", "3"]],
    ],
    reduction: "values",
    editions: [
      {
        values: [12, 8, 216],
        answer: ["27", "216"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "물의 깊이를 $h\\,\\mathrm{cm}$라 하면 물이 이루는 입체는 그릇과 꼭짓점을 공유하고 수면이 입구와 평행한 정사각뿔이다. 따라서 그릇 전체와 닮은 도형이며 닮음비는 $h:12$이다. 수면의 한 변은 $8\\times\\frac{h}{12}=\\frac{2h}{3}\\,\\mathrm{cm}$이다.",
          "넓이의 비는 닮음비의 제곱이므로 수면의 넓이는 $64\\times\\frac{h^2}{144}=\\frac{4h^2}{9}\\,\\mathrm{cm}^2$이다. 부피의 비는 닮음비의 세제곱인 $h^3:12^3$이고, 물을 일정한 속도로 넣으므로 경과 시간은 물의 부피에 정비례한다. 그래서 경과 시간은 $216\\times\\frac{h^3}{1728}=\\frac{h^3}{8}$초이다.",
          "깊이가 자연수여야 하므로 $h$는 $1$ 이상 $12$ 이하의 자연수이다. 넓이 $\\frac{4h^2}{9}$가 자연수이려면 $4h^2$이 $9$의 배수여야 한다. $4$에는 소인수 $3$이 없으므로 $h^2$이 $9$의 배수여야 한다. $h$의 소인수분해에 $3$이 없으면 $h^2$에도 $3$이 없으므로 $h$는 $3$의 배수이다. 거꾸로 $h=3k$이면 넓이는 $\\frac{4\\times9k^2}{9}=4k^2$이 되어 자연수이다.",
          "시간 $\\frac{h^3}{8}$이 자연수이려면 $h^3$이 $8$의 배수여야 한다. $h$가 홀수이면 $h^3$도 홀수이므로 $8$의 배수가 될 수 없고, 따라서 $h$는 짝수이다. 거꾸로 $h=2k$이면 시간은 $\\frac{8k^3}{8}=k^3$이 되어 자연수이다.",
          "두 조건을 함께 만족하는 $h$는 $2$의 배수이면서 $3$의 배수이므로 최소공배수 $6$의 배수이다. $1$ 이상 $12$ 이하에서는 $h=6$과 $h=12$뿐이다. 한 조건만 만족하는 깊이는 제외된다. 예를 들어 $h=3$이면 시간이 $\\frac{27}{8}$초이고, $h=4$이면 넓이가 $\\frac{64}{9}\\,\\mathrm{cm}^2$이므로 세 값이 동시에 자연수가 되지 못한다. 깊이가 자연수가 아닌 순간은 처음부터 조건에 맞지 않고, 깊이는 시간에 따라 계속 증가하므로 자연수 깊이마다 대응하는 순간은 하나뿐이다.",
          "검산하면 $h=6$일 때 시간은 $\\frac{216}{8}=27$초이고 수면의 한 변은 $4\\,\\mathrm{cm}$, 넓이는 $16\\,\\mathrm{cm}^2$이다. $h=12$일 때 시간은 $216$초이고 한 변은 $8\\,\\mathrm{cm}$, 넓이는 $64\\,\\mathrm{cm}^2$이다. 두 경우 모두 세 값이 자연수이므로 구하는 경과 시간은 $27$초와 $216$초이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $h:12$를 이용해 수면의 넓이를 $\\frac{4h^2}{9}$로, 경과 시간을 $\\frac{h^3}{8}$로 모두 바르게 나타낸다.",
            partial:
              "$1$점: 두 식 중 하나만 바르게 세우거나, 제곱과 세제곱의 적용은 맞으나 상수 계산이 틀린다.",
            alternative:
              "수면의 한 변을 먼저 구하지 않고 $\\frac{S}{64}=\\left(\\frac{h}{12}\\right)^2$으로 넓이를 구해도 같은 점수를 준다. 시간은 $\\frac{t}{216}=\\left(\\frac{h}{12}\\right)^3$으로 세워도 인정한다.",
            error:
              "시간을 $216\\times\\frac{h}{12}$처럼 깊이에 비례시키거나, 부피의 비에 닮음비의 제곱을 쓰는 오류가 자주 나온다.",
          },
          {
            full: "$2$점: 넓이 조건에서 $h$가 $3$의 배수이어야 함을, 시간 조건에서 $h$가 짝수이어야 함을 소인수 또는 홀짝으로 보이고 거꾸로 성립함도 보인다.",
            partial:
              "$1$점: 두 배수 조건은 맞게 얻었으나 필요성 또는 충분성의 근거가 한쪽 조건 이상에서 빠졌다.",
            alternative:
              "$h=1$부터 $12$까지 모든 값을 표로 대입해 두 값의 정수 여부를 판정해도 필요성과 충분성을 모두 보였다면 인정한다.",
            error:
              "$4h^2$이 $9$의 배수인 조건에서 $4$ 때문에 $h$가 짝수여야 한다고 쓰거나, $h^3$이 $8$의 배수라는 조건에서 $h$가 $8$의 배수여야 한다고 오해하는 경우가 있다.",
          },
          {
            full: "$2$점: 두 조건을 최소공배수 $6$으로 결합해 $h=6,12$를 얻고, 한 조건만 만족하는 깊이를 배제하며 깊이마다 순간이 하나뿐임을 설명한다.",
            partial:
              "$1$점: 가능한 깊이 목록은 맞으나 배제 사례나 완전성 설명이 빠졌다.",
            alternative:
              "$h$가 $6$의 배수라는 조건 대신 $h=6k$로 놓고 $1\\le6k\\le12$를 풀어 $k=1,2$를 얻어도 같은 점수를 준다.",
            error:
              "깊이가 자연수인 순간만 보고 시간이나 넓이가 자연수인지 확인하지 않거나, $h=12$의 가득 찬 순간을 빠뜨린다.",
          },
        ],
      },
      {
        values: [12, 8, 54],
        answer: ["54"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "물의 깊이를 $h\\,\\mathrm{cm}$라 하면 물이 이루는 정사각뿔은 그릇과 닮은 도형이고 닮음비는 $h:12$이다. 수면의 한 변은 $8\\times\\frac{h}{12}=\\frac{2h}{3}\\,\\mathrm{cm}$이므로 넓이는 $64\\times\\frac{h^2}{144}=\\frac{4h^2}{9}\\,\\mathrm{cm}^2$이다.",
          "부피의 비는 $h^3:12^3$이고, 물을 일정한 속도로 넣으므로 경과 시간은 부피에 정비례한다. 그래서 경과 시간은 $54\\times\\frac{h^3}{1728}=\\frac{h^3}{32}$초이다. 깊이가 자연수이므로 $h$는 $1$ 이상 $12$ 이하의 자연수이다.",
          "넓이 $\\frac{4h^2}{9}$가 자연수이려면 $h^2$이 $9$의 배수여야 한다. $h$에 소인수 $3$이 없으면 $h^2$에도 없으므로 $h$는 $3$의 배수이다. 거꾸로 $h=3k$이면 넓이는 $4k^2$이 되어 자연수이다.",
          "시간 $\\frac{h^3}{32}$이 자연수이려면 $h^3$이 $32$의 배수여야 한다. $h$가 홀수이면 $h^3$이 홀수이므로 불가능하고, 따라서 $h=2k$로 쓸 수 있다. 이때 시간은 $\\frac{8k^3}{32}=\\frac{k^3}{4}$이다. $k$가 홀수이면 $k^3$도 홀수여서 $4$의 배수가 될 수 없으므로 $k$는 짝수이고, 결국 $h$는 $4$의 배수이다. 거꾸로 $h=4m$이면 시간은 $\\frac{64m^3}{32}=2m^3$이 되어 자연수이다.",
          "두 조건을 함께 만족하는 $h$는 $3$과 $4$의 최소공배수 $12$의 배수이다. $1$ 이상 $12$ 이하에서는 $h=12$뿐이다. $h=4$와 $h=8$은 시간이 $2$초와 $16$초로 자연수이지만 넓이가 $\\frac{64}{9}\\,\\mathrm{cm}^2$와 $\\frac{256}{9}\\,\\mathrm{cm}^2$이므로 제외된다. $h=3,6,9$는 넓이가 자연수이지만 시간이 $\\frac{27}{32}$초, $\\frac{27}{4}$초, $\\frac{729}{32}$초이므로 제외된다. 깊이와 순간은 일대일로 대응하므로 가능한 순간은 하나뿐이다.",
          "검산하면 $h=12$일 때 시간은 $\\frac{1728}{32}=54$초이고 수면의 한 변은 $8\\,\\mathrm{cm}$, 넓이는 $64\\,\\mathrm{cm}^2$이다. 세 값이 모두 자연수이므로 그릇이 가득 차는 순간만 조건을 만족하고, 구하는 경과 시간은 $54$초이다.",
        ],
        methods: [
          {
            full: "$2$점: 수면의 넓이를 $\\frac{4h^2}{9}$로, 경과 시간을 $\\frac{h^3}{32}$로 모두 바르게 나타낸다.",
            partial:
              "$1$점: 두 식 중 하나만 맞거나, 시간의 상수 $54\\div1728$을 계산하는 과정에서 오류가 있다.",
            alternative:
              "$\\frac{t}{54}=\\left(\\frac{h}{12}\\right)^3$으로 세운 뒤 정리해도 같은 점수를 준다. 넓이도 $\\frac{S}{64}=\\left(\\frac{h}{12}\\right)^2$으로 세워도 인정한다.",
            error:
              "시간의 비를 $h:12$나 $h^2:12^2$으로 잡거나, $\\frac{54}{1728}$를 $\\frac{1}{8}$로 잘못 약분해 $\\frac{h^3}{8}$을 얻는 경우가 있다.",
          },
          {
            full: "$2$점: 넓이 조건에서 $h$가 $3$의 배수임을, 시간 조건에서 $h$가 $4$의 배수임을 필요성과 충분성까지 보인다.",
            partial:
              "$1$점: 두 배수 조건은 맞게 얻었으나 필요성 또는 충분성의 근거가 일부 빠졌다.",
            alternative:
              "$h=2k$로 치환해 $\\frac{k^3}{4}$을 만든 뒤 $k$의 홀짝을 따지는 대신, $h^3$의 소인수 $2$의 지수가 $5$ 이상이어야 한다는 논증도 인정한다.",
            error:
              "홀수가 불가능함만 보이고 $h$가 짝수이면 충분하다고 결론 내려 $h=2,6,10$을 남기는 오류가 자주 나온다.",
          },
          {
            full: "$2$점: 최소공배수 $12$로 결합해 $h=12$ 하나를 얻고, 한 조건만 만족하는 깊이를 배제하며 깊이마다 순간이 하나뿐임을 설명한다.",
            partial:
              "$1$점: $h=12$는 얻었으나 배제 사례나 완전성 설명이 빠졌다.",
            alternative:
              "$h=1$부터 $12$까지 모든 값의 넓이와 시간을 표로 확인해 하나만 남음을 보여도 인정한다.",
            error:
              "$h$가 $6$의 배수이면 충분하다고 보고 $h=6$을 포함시키거나, $h=6$에서 시간이 $\\frac{27}{4}$초임을 확인하지 않는 경우가 있다.",
          },
        ],
      },
      {
        values: [18, 9, 216],
        answer: ["8", "64", "216"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "물의 깊이를 $h\\,\\mathrm{cm}$라 하면 물이 이루는 정사각뿔은 그릇과 닮은 도형이고 닮음비는 $h:18$이다. 수면의 한 변은 $9\\times\\frac{h}{18}=\\frac{h}{2}\\,\\mathrm{cm}$이다. 넓이의 비는 닮음비의 제곱이므로 수면의 넓이는 $81\\times\\frac{h^2}{324}=\\frac{h^2}{4}\\,\\mathrm{cm}^2$이다.",
          "부피의 비는 $h^3:18^3$이고, 물을 일정한 속도로 넣으므로 경과 시간은 부피에 정비례한다. 그래서 경과 시간은 $216\\times\\frac{h^3}{5832}=\\frac{h^3}{27}$초이다. 깊이가 자연수이므로 $h$는 $1$ 이상 $18$ 이하의 자연수이다.",
          "넓이 $\\frac{h^2}{4}$가 자연수이려면 $h^2$이 $4$의 배수여야 한다. $h$가 홀수이면 $h^2$도 홀수이므로 불가능하고, 따라서 $h$는 짝수이다. 거꾸로 $h=2k$이면 넓이는 $k^2$이 되어 자연수이다.",
          "시간 $\\frac{h^3}{27}$이 자연수이려면 $h^3$이 $27$의 배수여야 한다. $h$의 소인수분해에 $3$이 없으면 $h^3$에도 $3$이 없으므로 $h$는 $3$의 배수이다. 거꾸로 $h=3k$이면 시간은 $\\frac{27k^3}{27}=k^3$이 되어 자연수이다.",
          "두 조건을 함께 만족하는 $h$는 $2$와 $3$의 최소공배수 $6$의 배수이므로 $1$ 이상 $18$ 이하에서 $h=6,12,18$이다. 한 조건만 만족하는 깊이는 제외된다. $h=4$이면 넓이는 $4\\,\\mathrm{cm}^2$이지만 시간이 $\\frac{64}{27}$초이고, $h=9$이면 시간은 $27$초이지만 넓이가 $\\frac{81}{4}\\,\\mathrm{cm}^2$이다. 깊이는 시간에 따라 계속 증가하므로 각 깊이에 대응하는 순간은 하나뿐이고, 가능한 순간은 이 세 깊이에 대응하는 순간뿐이다.",
          "검산하면 $h=6$일 때 시간은 $\\frac{216}{27}=8$초, 넓이는 $9\\,\\mathrm{cm}^2$이다. $h=12$일 때 시간은 $\\frac{1728}{27}=64$초, 넓이는 $36\\,\\mathrm{cm}^2$이다. $h=18$일 때 시간은 $216$초, 넓이는 $81\\,\\mathrm{cm}^2$이다. 세 경우 모두 세 값이 자연수이므로 구하는 경과 시간은 $8$초, $64$초, $216$초이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $h:18$로 수면의 넓이 $\\frac{h^2}{4}$와 경과 시간 $\\frac{h^3}{27}$을 모두 바르게 나타낸다.",
            partial:
              "$1$점: 두 식 중 하나만 맞거나, 한 변의 길이는 맞게 구했으나 넓이나 시간의 상수 계산이 틀린다.",
            alternative:
              "$\\frac{S}{81}=\\left(\\frac{h}{18}\\right)^2$과 $\\frac{t}{216}=\\left(\\frac{h}{18}\\right)^3$을 직접 세워도 같은 점수를 준다.",
            error:
              "닮음비를 $h:9$로 잘못 잡거나, 시간 식에서 $18^3=5832$ 계산을 틀리는 오류가 자주 나온다.",
          },
          {
            full: "$2$점: 넓이 조건에서 $h$가 짝수임을, 시간 조건에서 $h$가 $3$의 배수임을 필요성과 충분성까지 보인다.",
            partial:
              "$1$점: 두 배수 조건은 맞게 얻었으나 필요성 또는 충분성의 근거가 일부 빠졌다.",
            alternative:
              "$h$를 $6$으로 나눈 나머지에 따라 여섯 경우로 나누어 두 값의 정수 여부를 판정해도 인정한다.",
            error:
              "$\\frac{h^2}{4}$가 자연수이려면 $h$가 $4$의 배수여야 한다고 쓰거나, $\\frac{h^3}{27}$에서 $h$가 $27$의 배수여야 한다고 쓰는 오류가 있다.",
          },
          {
            full: "$2$점: 최소공배수 $6$으로 결합해 $h=6,12,18$을 빠짐없이 얻고, 한 조건만 만족하는 깊이를 배제하며 깊이마다 순간이 하나뿐임을 설명한다.",
            partial:
              "$1$점: 깊이 목록은 맞으나 배제 사례나 완전성 설명이 빠졌다.",
            alternative:
              "$h=6k$로 놓고 $1\\le6k\\le18$에서 $k=1,2,3$을 얻는 방식도 인정한다.",
            error:
              "가득 찬 순간 $h=18$을 빠뜨리거나 $h=9$처럼 시간만 자연수인 깊이를 포함시키는 경우가 있다.",
          },
        ],
      },
      {
        values: [24, 16, 1728],
        answer: ["27", "216", "729", "1728"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "물의 깊이를 $h\\,\\mathrm{cm}$라 하면 물이 이루는 정사각뿔은 그릇과 닮은 도형이고 닮음비는 $h:24$이다. 수면의 한 변은 $16\\times\\frac{h}{24}=\\frac{2h}{3}\\,\\mathrm{cm}$이다. 넓이의 비는 닮음비의 제곱이므로 수면의 넓이는 $256\\times\\frac{h^2}{576}=\\frac{4h^2}{9}\\,\\mathrm{cm}^2$이다.",
          "부피의 비는 $h^3:24^3$이고, 물을 일정한 속도로 넣으므로 경과 시간은 부피에 정비례한다. 그래서 경과 시간은 $1728\\times\\frac{h^3}{13824}=\\frac{h^3}{8}$초이다. 깊이가 자연수이므로 $h$는 $1$ 이상 $24$ 이하의 자연수이다.",
          "넓이 $\\frac{4h^2}{9}$가 자연수이려면 $4h^2$이 $9$의 배수여야 한다. $4$에는 소인수 $3$이 없으므로 $h^2$이 $9$의 배수여야 한다. $h$에 소인수 $3$이 없으면 $h^2$에도 없으므로 $h$는 $3$의 배수이다. 거꾸로 $h=3k$이면 넓이는 $4k^2$이 되어 자연수이다.",
          "시간 $\\frac{h^3}{8}$이 자연수이려면 $h^3$이 $8$의 배수여야 한다. $h$가 홀수이면 $h^3$도 홀수이므로 불가능하고, 따라서 $h$는 짝수이다. 거꾸로 $h=2k$이면 시간은 $\\frac{8k^3}{8}=k^3$이 되어 자연수이다.",
          "두 조건을 함께 만족하는 $h$는 $3$과 $2$의 최소공배수 $6$의 배수이므로 $1$ 이상 $24$ 이하에서 $h=6,12,18,24$이다. 한 조건만 만족하는 깊이는 제외된다. $h=9$이면 넓이는 $36\\,\\mathrm{cm}^2$이지만 시간이 $\\frac{729}{8}$초이고, $h=8$이면 시간은 $64$초이지만 넓이가 $\\frac{256}{9}\\,\\mathrm{cm}^2$이다. 각 깊이에 대응하는 순간은 하나뿐이므로 가능한 순간은 정확히 네 번이다.",
          "검산하면 $h=6$일 때 시간은 $\\frac{216}{8}=27$초, 넓이는 $16\\,\\mathrm{cm}^2$이다. $h=12$일 때 시간은 $\\frac{1728}{8}=216$초, 넓이는 $64\\,\\mathrm{cm}^2$이다. $h=18$일 때 시간은 $\\frac{5832}{8}=729$초, 넓이는 $144\\,\\mathrm{cm}^2$이다. $h=24$일 때 시간은 $1728$초, 넓이는 $256\\,\\mathrm{cm}^2$이다. 네 경우 모두 조건을 만족하므로 구하는 경과 시간은 $27$초, $216$초, $729$초, $1728$초이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $h:24$로 수면의 넓이 $\\frac{4h^2}{9}$와 경과 시간 $\\frac{h^3}{8}$을 모두 바르게 나타낸다.",
            partial:
              "$1$점: 두 식 중 하나만 맞거나, 한 변의 길이는 맞게 구했으나 넓이나 시간의 상수 계산이 틀린다.",
            alternative:
              "$\\frac{S}{256}=\\left(\\frac{h}{24}\\right)^2$과 $\\frac{t}{1728}=\\left(\\frac{h}{24}\\right)^3$을 직접 세워도 같은 점수를 준다.",
            error:
              "$24^3=13824$를 계산하지 못해 시간 식의 상수를 틀리거나, 한 변의 길이를 $\\frac{h}{24}$ 그대로 쓰는 오류가 자주 나온다.",
          },
          {
            full: "$2$점: 넓이 조건에서 $h$가 $3$의 배수임을, 시간 조건에서 $h$가 짝수임을 필요성과 충분성까지 보인다.",
            partial:
              "$1$점: 두 배수 조건은 맞게 얻었으나 필요성 또는 충분성의 근거가 일부 빠졌다.",
            alternative:
              "$h$를 $6$으로 나눈 나머지로 경우를 나누어 판정하거나, $h=1$부터 $24$까지 표로 대입해 확인해도 필요성과 충분성을 보였다면 인정한다.",
            error:
              "$h^3$이 $8$의 배수라는 조건에서 $h$가 $8$의 배수여야 한다고 쓰거나, $4h^2$이 $9$의 배수라는 조건에서 $4$를 이유로 짝수를 요구하는 경우가 있다.",
          },
          {
            full: "$2$점: 최소공배수 $6$으로 결합해 $h=6,12,18,24$를 빠짐없이 얻고, 한 조건만 만족하는 깊이를 배제하며 깊이마다 순간이 하나뿐임을 설명한다.",
            partial:
              "$1$점: 깊이 목록은 맞으나 배제 사례나 완전성 설명이 빠졌다.",
            alternative:
              "$h=6k$로 놓고 $1\\le6k\\le24$에서 $k=1,2,3,4$를 얻는 방식도 인정한다.",
            error:
              "가득 찬 순간 $h=24$를 빠뜨리거나, 시간만 자연수인 $h=8$ 또는 넓이만 자연수인 $h=9$를 포함시키는 경우가 있다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20706-formula-f6bf055ac509",
    grade: "중2",
    section: "닮은 도형의 넓이의 비와 부피의 비",
    difficulty: "심화중",
    title: "무게중심의 위치와 넓이 조건으로 평행선 위치를 역추론하기",
    insight:
      "서로 다른 세 판단을 연결해야 한다. 첫째, 무게중심을 지나는 평행선이 $\\overline{\\mathrm{AB}}$를 $2:1$로 나눈다는 사실을 닮음으로 유도해 위치 조건을 부등식으로 바꾼다. 둘째, 무게중심이 만드는 넓이 $\\frac{S}{3}$과 넓이의 비가 닮음비의 제곱이라는 성질을 비교해 하한을 얻는다. 셋째, 약분으로 자연수 조건을 해석해 후보를 거른다. 판본마다 자연수 조건이 후보를 제거하는지, 남는 값이 하나인지 둘인지가 달라진다. 경계값에서 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓이는 경우와 하한 직전 값을 배제하는 근거도 필요하다.",
    prerequisites: ["m2-07-05-c5", "m2-07-05-c6", "m1-01-03-c2"],
    template:
      "넓이가 $[[p]]$인 삼각형 $\\mathrm{ABC}$의 무게중심을 $\\mathrm{G}$라 한다. 변 $\\overline{\\mathrm{AB}}$를 $[[q]]$등분하는 점들 가운데 양 끝점 $\\mathrm{A}$, $\\mathrm{B}$를 제외한 한 점을 $\\mathrm{P}$로 정한다. 점 $\\mathrm{P}$를 지나고 $\\overline{\\mathrm{BC}}$에 평행한 직선이 $\\overline{\\mathrm{AC}}$와 만나는 점을 $\\mathrm{Q}$라 한다. 점 $\\mathrm{P}$의 위치가 다음 세 조건을 모두 만족한다. (가) 삼각형 $\\mathrm{APQ}$의 넓이는 자연수이다. (나) 점 $\\mathrm{G}$는 사다리꼴 $\\mathrm{PBCQ}$의 내부에 있으며 그 변 위에는 있지 않다. (다) 삼각형 $\\mathrm{APQ}$의 넓이는 삼각형 $\\mathrm{GBC}$의 넓이보다 크다. 삼각형 $\\mathrm{APQ}$의 넓이가 될 수 있는 값을 모두 구하고, 그 밖의 위치는 조건을 만족할 수 없음을 설명하시오.",
    parameters: ["p", "q"],
    domains: [
      {
        name: "k",
        low: ["int", "1"],
        high: ["arithmetic", "-", ["var", "q"], ["int", "1"]],
      },
    ],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["arithmetic", "*", ["int", "3"], ["var", "k"]],
          ["arithmetic", "*", ["int", "2"], ["var", "q"]],
        ],
      ],
      [
        "compare",
        [">"],
        [
          [
            "arithmetic",
            "*",
            ["arithmetic", "*", ["int", "3"], ["var", "k"]],
            ["var", "k"],
          ],
          ["arithmetic", "*", ["var", "q"], ["var", "q"]],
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
              ["arithmetic", "*", ["var", "p"], ["var", "k"]],
              ["var", "k"],
            ],
            ["arithmetic", "*", ["var", "q"], ["var", "q"]],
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
        ["arithmetic", "*", ["var", "p"], ["var", "k"]],
        ["var", "k"],
      ],
      ["arithmetic", "*", ["var", "q"], ["var", "q"]],
    ],
    reduction: "values",
    editions: [
      {
        values: [432, 24],
        answer: ["147"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{P}$를 $\\mathrm{A}$에서부터 $k$번째 등분점이라 하면 $k$는 $1$ 이상 $23$ 이하의 자연수이고 $\\overline{\\mathrm{AP}}:\\overline{\\mathrm{AB}}=k:24$이다. $\\overline{\\mathrm{PQ}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\triangle\\mathrm{APQ}$와 $\\triangle\\mathrm{ABC}$는 닮음비가 $k:24$인 닮은 삼각형이다. 넓이의 비는 $k^2:576$이므로 $\\triangle\\mathrm{APQ}$의 넓이는 $432\\times\\frac{k^2}{576}=\\frac{3k^2}{4}$이다.",
          "조건 (나)를 위해 $\\overline{\\mathrm{BC}}$의 중점을 $\\mathrm{M}$이라 하면 $\\mathrm{G}$는 $\\overline{\\mathrm{AM}}$ 위에 있고 $\\overline{\\mathrm{AG}}:\\overline{\\mathrm{GM}}=2:1$이다. $\\mathrm{G}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선이 $\\overline{\\mathrm{AB}}$와 만나는 점을 $\\mathrm{R}$이라 하면 $\\triangle\\mathrm{ARG}\\sim\\triangle\\mathrm{ABM}$이므로 $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3$이다. 이는 $\\frac{16}{24}$이므로 $\\mathrm{R}$은 $\\mathrm{A}$에서부터 $16$번째 등분점이다.",
          "$k=16$이면 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓이고, $k>16$이면 $\\mathrm{G}$가 $\\triangle\\mathrm{APQ}$ 안에 있어 사다리꼴 안에 있지 않다. $k<16$이면 $\\mathrm{G}$는 $\\overline{\\mathrm{PQ}}$보다 $\\overline{\\mathrm{BC}}$ 쪽에 있고, 삼각형 $\\mathrm{ABC}$의 내부점이므로 사다리꼴의 변 위에도 놓이지 않는다. 따라서 조건 (나)는 $k\\le15$와 같다.",
          "세 삼각형 $\\mathrm{GAB}$, $\\mathrm{GBC}$, $\\mathrm{GCA}$의 넓이는 모두 같으므로 $\\triangle\\mathrm{GBC}$의 넓이는 $432\\div3=144$이다. 조건 (다)는 $\\frac{3k^2}{4}>144$, 즉 $k^2>192$이다. $13^2=169<192<196=14^2$이므로 $k\\ge14$이고, 조건 (나)와 합하면 후보는 $k=14$, $k=15$이다.",
          "$3$과 $4$는 서로소이므로 $\\frac{3k^2}{4}$이 자연수이려면 $k^2$이 $4$의 배수, 즉 $k$가 짝수이어야 한다. $k=14$이면 넓이는 $\\frac{3\\times196}{4}=147$이고, $k=15$이면 $\\frac{675}{4}$로 자연수가 아니다.",
          "남는 위치는 $k=14$뿐이다. $k\\le13$은 (다)를 만족하지 못하며 예를 들어 $k=13$의 넓이는 $\\frac{507}{4}<144$이다. $k=16$ 이상은 (나)를 만족하지 못하고 $k=15$는 (가)를 만족하지 못한다. $k=14$에서는 $147>144$이고 $14<16$이므로 세 조건이 모두 성립하여, 구하는 넓이는 $147$이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $k:24$와 넓이의 비 $k^2:576$을 쓰고 $\\triangle\\mathrm{APQ}=\\frac{3k^2}{4}$까지 약분하여 구한 경우",
            partial:
              "$1$점: 닮음비 $k:24$는 옳게 세웠으나 약분 오류로 넓이 식이 틀렸거나 넓이의 비를 쓰지 않은 경우",
            alternative:
              "넓이의 비를 $\\left(\\frac{k}{24}\\right)^2$으로 쓰고 $432$에 곱해 같은 식을 얻는 풀이도 인정한다.",
            error:
              "넓이가 닮음비에 비례한다고 보아 $432\\times\\frac{k}{24}$로 계산하는 오류",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3$에서 $k=16$일 때 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓임을 밝혀 $k\\le15$를 얻고, $\\triangle\\mathrm{GBC}=144$로 $k^2>192$를 얻어 후보 $k=14$, $k=15$를 구한 경우",
            partial:
              "$1$점: (나)와 (다) 중 하나만 근거와 함께 처리했거나, $k=16$을 포함시켜 후보가 어긋난 경우",
            alternative:
              "좌표나 벡터로 $\\mathrm{G}$의 위치를 $\\overline{\\mathrm{AM}}$의 $\\frac{2}{3}$ 지점으로 잡아 $\\frac{k}{24}<\\frac{2}{3}$를 얻는 풀이, 또는 넓이비 $\\frac{3k^2}{4}\\div432>\\frac{1}{3}$로 (다)를 처리하는 풀이도 인정한다.",
            error:
              "경계 $k=16$에서 $\\mathrm{G}$가 변 위에 놓임을 놓치거나, $\\triangle\\mathrm{GBC}$의 넓이를 $\\frac{432}{2}$로 잘못 잡는 오류",
          },
          {
            full: "$2$점: $k$가 짝수이어야 한다는 근거를 밝히고 $k=14$는 $147$로 남기며 $k=15$는 $\\frac{675}{4}$로 제외한 경우",
            partial:
              "$1$점: 두 후보 중 하나만 판정했거나 짝수 조건의 근거 없이 결과만 쓴 경우",
            alternative:
              "$k=2m$으로 놓고 넓이를 $3m^2$으로 정리해 자연수임을 보이는 풀이도 인정한다.",
            error:
              "$\\frac{675}{4}$를 자연수로 보거나 $k$가 홀수일 때도 넓이가 자연수라고 판단하는 오류",
          },
        ],
      },
      {
        values: [450, 30],
        answer: ["162"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{P}$를 $\\mathrm{A}$에서부터 $k$번째 등분점이라 하면 $k$는 $1$ 이상 $29$ 이하의 자연수이고 $\\overline{\\mathrm{AP}}:\\overline{\\mathrm{AB}}=k:30$이다. 평행선에 의해 $\\triangle\\mathrm{APQ}$와 $\\triangle\\mathrm{ABC}$는 닮음비가 $k:30$인 닮은 삼각형이고 넓이의 비는 $k^2:900$이다. 따라서 $\\triangle\\mathrm{APQ}$의 넓이는 $450\\times\\frac{k^2}{900}=\\frac{k^2}{2}$이다.",
          "$\\overline{\\mathrm{BC}}$의 중점을 $\\mathrm{M}$이라 하면 $\\overline{\\mathrm{AG}}:\\overline{\\mathrm{GM}}=2:1$이다. $\\mathrm{G}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선이 $\\overline{\\mathrm{AB}}$와 만나는 점을 $\\mathrm{R}$이라 하면 $\\triangle\\mathrm{ARG}\\sim\\triangle\\mathrm{ABM}$이어서 $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3=20:30$이다. 그러므로 $\\mathrm{R}$은 $20$번째 등분점이다.",
          "$k=20$이면 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓여 사다리꼴의 변 위에 있게 되고, $k>20$이면 $\\mathrm{G}$가 $\\triangle\\mathrm{APQ}$ 안에 있어 사다리꼴 밖이다. $k<20$이면 $\\mathrm{G}$는 삼각형 $\\mathrm{ABC}$의 내부점이므로 사다리꼴의 내부에 있다. 따라서 조건 (나)는 $k\\le19$와 같다.",
          "$\\triangle\\mathrm{GBC}$의 넓이는 전체의 $\\frac{1}{3}$이므로 $450\\div3=150$이다. 조건 (다)는 $\\frac{k^2}{2}>150$, 즉 $k^2>300$이다. $17^2=289<300<324=18^2$이므로 $k\\ge18$이고, 후보는 $k=18$, $k=19$이다.",
          "$\\frac{k^2}{2}$이 자연수이려면 $k^2$이 짝수이어야 하므로 $k$는 짝수이다. $k=18$이면 넓이는 $\\frac{324}{2}=162$이고, $k=19$이면 $\\frac{361}{2}$로 자연수가 아니므로 제외된다.",
          "따라서 남는 위치는 $k=18$뿐이다. $k\\le17$은 (다)를 만족하지 못하며 $k=17$의 넓이 $\\frac{289}{2}=144.5$는 $150$보다 작다. $k\\ge20$은 (나)를 만족하지 못하고 $k=19$는 (가)를 만족하지 못한다. $k=18$에서는 $162>150$이고 $18<20$이므로 구하는 넓이는 $162$이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $k:30$과 넓이의 비 $k^2:900$을 쓰고 $\\triangle\\mathrm{APQ}=\\frac{k^2}{2}$까지 약분하여 구한 경우",
            partial:
              "$1$점: 닮음비는 옳으나 약분 오류로 넓이 식이 틀렸거나 넓이의 비를 쓰지 않은 경우",
            alternative:
              "넓이 비 $\\left(\\frac{k}{30}\\right)^2$을 $450$에 곱하는 풀이도 인정한다.",
            error:
              "넓이를 $450\\times\\frac{k}{30}$으로 계산하여 닮음비를 넓이에 그대로 적용하는 오류",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3$에서 $k=20$이 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓이는 경계임을 밝혀 $k\\le19$를 얻고, $\\triangle\\mathrm{GBC}=150$으로 $k^2>300$을 얻어 후보 $k=18$, $k=19$를 구한 경우",
            partial:
              "$1$점: (나)와 (다) 중 하나만 근거와 함께 처리했거나 경계 $k=20$을 포함시킨 경우",
            alternative:
              "$\\frac{k}{30}<\\frac{2}{3}$로 (나)를 처리하거나, 넓이비 $\\frac{k^2}{900}>\\frac{1}{3}$로 (다)를 처리하는 풀이도 인정한다.",
            error:
              "$k=20$을 조건 (나)에 포함시키거나 $17^2=289$를 $300$보다 크다고 오판하는 오류",
          },
          {
            full: "$2$점: $k$가 짝수이어야 하는 이유를 밝히고 $k=18$은 $162$로 남기며 $k=19$는 $\\frac{361}{2}$로 제외한 경우",
            partial:
              "$1$점: 한 후보만 판정했거나 짝수 조건의 근거 없이 결과만 제시한 경우",
            alternative:
              "$k=2m$으로 놓고 넓이가 $2m^2$이 됨을 보이는 풀이도 인정한다.",
            error: "홀수 $k$에서도 $\\frac{k^2}{2}$이 자연수라고 보는 오류",
          },
        ],
      },
      {
        values: [900, 30],
        answer: ["324", "361"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "점 $\\mathrm{P}$를 $\\mathrm{A}$에서부터 $k$번째 등분점이라 하면 $k$는 $1$ 이상 $29$ 이하의 자연수이고 $\\overline{\\mathrm{AP}}:\\overline{\\mathrm{AB}}=k:30$이다. $\\triangle\\mathrm{APQ}$와 $\\triangle\\mathrm{ABC}$는 닮음비가 $k:30$이므로 넓이의 비는 $k^2:900$이다. 따라서 $\\triangle\\mathrm{APQ}$의 넓이는 $900\\times\\frac{k^2}{900}=k^2$이다.",
          "$\\overline{\\mathrm{BC}}$의 중점을 $\\mathrm{M}$이라 하면 $\\overline{\\mathrm{AG}}:\\overline{\\mathrm{GM}}=2:1$이다. $\\mathrm{G}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선이 $\\overline{\\mathrm{AB}}$와 만나는 점을 $\\mathrm{R}$이라 하면 $\\triangle\\mathrm{ARG}\\sim\\triangle\\mathrm{ABM}$이어서 $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3=20:30$이므로 $\\mathrm{R}$은 $20$번째 등분점이다.",
          "$k=20$이면 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓이고 $k>20$이면 $\\mathrm{G}$가 $\\triangle\\mathrm{APQ}$ 안에 있어 사다리꼴 밖이다. $k<20$이면 $\\mathrm{G}$는 삼각형 $\\mathrm{ABC}$의 내부점이므로 사다리꼴의 내부에 있다. 그러므로 조건 (나)는 $k\\le19$와 같다.",
          "$\\triangle\\mathrm{GBC}$의 넓이는 $900\\div3=300$이므로 조건 (다)는 $k^2>300$이다. $17^2=289<300<324=18^2$이므로 $k\\ge18$이고, 후보는 $k=18$, $k=19$이다.",
          "이 판본에서는 넓이가 $k^2$이므로 모든 자연수 $k$에 대하여 조건 (가)가 저절로 성립한다. 따라서 두 후보가 모두 남으며 $k=18$이면 넓이는 $324$, $k=19$이면 넓이는 $361$이다.",
          "$k\\le17$은 (다)를 만족하지 못하며 $k=17$의 넓이 $289$는 $300$보다 작다. $k\\ge20$은 (나)를 만족하지 못한다. $324$와 $361$은 모두 $300$보다 크고 $18$, $19$는 모두 $20$보다 작으므로 구하는 넓이는 $324$, $361$이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $k:30$과 넓이의 비 $k^2:900$을 쓰고 $\\triangle\\mathrm{APQ}=k^2$까지 구한 경우",
            partial:
              "$1$점: 닮음비는 옳으나 넓이의 비를 쓰지 않았거나 계산 오류로 넓이 식이 틀린 경우",
            alternative:
              "전체 넓이 $900=30^2$을 이용해 단위 정사각수 관점으로 $k^2$을 곧바로 얻는 풀이도 인정한다.",
            error: "넓이를 $900\\times\\frac{k}{30}=30k$로 계산하는 오류",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3$에서 $k=20$이 경계임을 밝혀 $k\\le19$를 얻고, $\\triangle\\mathrm{GBC}=300$으로 $k^2>300$을 얻어 후보 $k=18$, $k=19$를 구한 경우",
            partial:
              "$1$점: (나)와 (다) 중 하나만 근거와 함께 처리했거나 경계 $k=20$을 포함시킨 경우",
            alternative:
              "$\\frac{k}{30}<\\frac{2}{3}$로 (나)를 처리하거나 $\\frac{k^2}{900}>\\frac{1}{3}$로 (다)를 처리하는 풀이도 인정한다.",
            error:
              "$17^2=289$를 $300$보다 큰 값으로 오판하여 $k=17$을 포함시키는 오류",
          },
          {
            full: "$2$점: 넓이 $k^2$이 항상 자연수이므로 (가)가 어떤 후보도 제외하지 않음을 밝히고 두 후보의 넓이 $324$, $361$을 모두 구한 경우",
            partial:
              "$1$점: 한 후보의 넓이만 구했거나 (가)의 성립 이유를 밝히지 않은 경우",
            alternative:
              "$k=18$, $k=19$를 직접 대입하여 $18^2=324$, $19^2=361$이 자연수임을 확인하는 풀이도 인정한다.",
            error:
              "앞 판본처럼 $k$가 짝수이어야 한다고 생각하여 $k=19$를 제외하는 오류",
          },
        ],
      },
      {
        values: [648, 36],
        answer: ["242"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "점 $\\mathrm{P}$를 $\\mathrm{A}$에서부터 $k$번째 등분점이라 하면 $k$는 $1$ 이상 $35$ 이하의 자연수이고 $\\overline{\\mathrm{AP}}:\\overline{\\mathrm{AB}}=k:36$이다. $\\triangle\\mathrm{APQ}$와 $\\triangle\\mathrm{ABC}$는 닮음비가 $k:36$이므로 넓이의 비는 $k^2:1296$이다. $1296=2\\times648$이므로 $\\triangle\\mathrm{APQ}$의 넓이는 $648\\times\\frac{k^2}{1296}=\\frac{k^2}{2}$이다.",
          "$\\overline{\\mathrm{BC}}$의 중점을 $\\mathrm{M}$이라 하면 $\\overline{\\mathrm{AG}}:\\overline{\\mathrm{GM}}=2:1$이다. $\\mathrm{G}$를 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선이 $\\overline{\\mathrm{AB}}$와 만나는 점을 $\\mathrm{R}$이라 하면 $\\triangle\\mathrm{ARG}\\sim\\triangle\\mathrm{ABM}$이어서 $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3=24:36$이므로 $\\mathrm{R}$은 $24$번째 등분점이다.",
          "$k=24$이면 $\\mathrm{G}$가 $\\overline{\\mathrm{PQ}}$ 위에 놓이고 $k>24$이면 $\\mathrm{G}$가 $\\triangle\\mathrm{APQ}$ 안에 있어 사다리꼴 밖이다. $k<24$이면 $\\mathrm{G}$는 삼각형 $\\mathrm{ABC}$의 내부점이므로 사다리꼴의 내부에 있다. 따라서 조건 (나)는 $k\\le23$과 같다.",
          "$\\triangle\\mathrm{GBC}$의 넓이는 $648\\div3=216$이므로 조건 (다)는 $\\frac{k^2}{2}>216$, 즉 $k^2>432$이다. $20^2=400<432<441=21^2$이므로 $k\\ge21$이고, 후보는 $k=21$, $k=22$, $k=23$이다.",
          "$\\frac{k^2}{2}$이 자연수이려면 $k$가 짝수이어야 한다. $k=21$과 $k=23$은 넓이가 각각 $\\frac{441}{2}$, $\\frac{529}{2}$로 자연수가 아니어서 제외되고, $k=22$이면 넓이는 $\\frac{484}{2}=242$이다.",
          "남는 위치는 $k=22$뿐이다. $k\\le20$은 (다)를 만족하지 못하며 $k=20$의 넓이는 $200<216$이다. $k\\ge24$는 (나)를 만족하지 못하고 $k=21$, $k=23$은 (가)를 만족하지 못한다. $k=22$에서는 $242>216$이고 $22<24$이므로 구하는 넓이는 $242$이다.",
        ],
        methods: [
          {
            full: "$2$점: 닮음비 $k:36$과 넓이의 비 $k^2:1296$을 쓰고 $\\triangle\\mathrm{APQ}=\\frac{k^2}{2}$까지 약분하여 구한 경우",
            partial:
              "$1$점: 닮음비는 옳으나 $\\frac{648}{1296}=\\frac{1}{2}$ 약분에서 실수했거나 넓이의 비를 쓰지 않은 경우",
            alternative:
              "넓이 비 $\\left(\\frac{k}{36}\\right)^2$을 $648$에 곱하는 풀이도 인정한다.",
            error:
              "넓이를 $648\\times\\frac{k}{36}=18k$로 계산하여 닮음비를 넓이에 그대로 적용하는 오류",
          },
          {
            full: "$2$점: $\\overline{\\mathrm{AR}}:\\overline{\\mathrm{AB}}=2:3$에서 $k=24$가 경계임을 밝혀 $k\\le23$을 얻고, $\\triangle\\mathrm{GBC}=216$으로 $k^2>432$를 얻어 후보 $k=21$, $22$, $23$을 구한 경우",
            partial:
              "$1$점: (나)와 (다) 중 하나만 근거와 함께 처리했거나 경계 $k=24$를 포함시킨 경우",
            alternative:
              "$\\frac{k}{36}<\\frac{2}{3}$로 (나)를 처리하거나 $\\frac{k^2}{1296}>\\frac{1}{3}$로 (다)를 처리하는 풀이도 인정한다.",
            error:
              "$k=24$를 (나)에 포함시키거나 $21^2=441$과 $20^2=400$ 중 어느 쪽이 $432$를 넘는지 잘못 판단하는 오류",
          },
          {
            full: "$2$점: $k$가 짝수이어야 한다는 근거를 밝히고 $k=21$, $k=23$은 제외하며 $k=22$는 $242$로 남긴 경우",
            partial:
              "$1$점: 세 후보 중 일부만 판정했거나 근거 없이 결과만 제시한 경우",
            alternative:
              "$k=2m$으로 놓고 넓이가 $2m^2$이 됨을 보이는 풀이도 인정한다.",
            error: "$k=21$ 또는 $k=23$에서도 넓이가 자연수라고 보는 오류",
          },
        ],
      },
    ],
  },
];

export const m207part1Round3ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
