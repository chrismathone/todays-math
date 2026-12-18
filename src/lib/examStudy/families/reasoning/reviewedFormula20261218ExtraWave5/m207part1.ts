import {
  createBoundedFormulaFamily,
  type BoundedFormulaBlueprint,
} from "../boundedFormulaFamily";

const definitions: readonly BoundedFormulaBlueprint[] = [
  {
    id: "reasoning-m2-j20702-formula-9daaa2e09587",
    grade: "중2",
    section: "삼각형의 각의 이등분선",
    difficulty: "심화상",
    normalizePointTags: true,
    title:
      "외각·내각 이등분선이 만드는 선분 DE가 정수가 되는 AC의 값 모두 구하기",
    insight:
      "AB와 BC의 길이가 고정된 상태에서 AC를 정수 미지수로 두고 삼각형의 존재 조건, 외각의 이등분선이 변 BC의 연장선과 만날 조건(AB가 AC보다 큼), 내각·외각 이등분선의 비로 얻은 DE의 길이가 정수가 될 조건을 모두 결합해야 한다. 각 후보를 빠짐없이 검토하여 완전성을 보여야 하며, 조건을 하나라도 빠뜨리면 오답이 생긴다.",
    prerequisites: ["m2-07-01-c2", "m2-07-01-c4"],
    template:
      "삼각형 $\\triangle\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=[[m]]$ cm, $\\overline{\\mathrm{BC}}=[[n]]$ cm이고 $\\overline{\\mathrm{AC}}$의 길이는 자연수 $x$ cm이다. $\\angle\\mathrm{A}$의 내각의 이등분선이 $\\overline{\\mathrm{BC}}$와 만나는 점을 $\\mathrm{D}$라 하고, $\\angle\\mathrm{A}$의 외각의 이등분선이 직선 $\\mathrm{BC}$와 만나는 점을 $\\mathrm{E}$라 하자. 조건 (가): 점 $\\mathrm{E}$가 존재하며 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있다. 조건 (나): $\\overline{\\mathrm{DE}}$의 길이가 자연수이다. 조건 (가), (나)를 모두 만족하는 $x$의 값을 모두 구하시오. 삼각형이 만들어질 조건, 점 $\\mathrm{E}$의 위치, $\\overline{\\mathrm{DE}}$의 길이를 $x$로 나타낸 과정을 근거로 쓰시오.",
    parameters: ["m", "n"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "100"] }],
    conditions: [
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["arithmetic", "+", ["var", "m"], ["var", "n"]],
        ],
      ],
      [
        "compare",
        [">"],
        [
          ["var", "x"],
          ["call", "abs", [["arithmetic", "-", ["var", "m"], ["var", "n"]]]],
        ],
      ],
      [
        "compare",
        ["<"],
        [
          ["var", "x"],
          ["var", "m"],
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
              [
                "arithmetic",
                "*",
                ["arithmetic", "*", ["int", "2"], ["var", "m"]],
                ["var", "n"],
              ],
              ["var", "x"],
            ],
            [
              "arithmetic",
              "-",
              ["arithmetic", "*", ["var", "m"], ["var", "m"]],
              ["arithmetic", "*", ["var", "x"], ["var", "x"]],
            ],
          ],
          ["int", "0"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [12, 10],
        answer: ["8"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형이 만들어지려면 한 변의 길이가 나머지 두 변의 길이의 차보다 크고 합보다 작아야 하므로 $12-10<x<12+10$, 곧 $2<x<22$이다. 또 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=12:x$이므로 $\\overline{\\mathrm{BD}}=\\frac{12}{12+x}\\times10=\\frac{120}{12+x}$이고, 점 $\\mathrm{D}$는 변 $\\mathrm{BC}$ 위에 있다.",
          "점 $\\mathrm{C}$를 지나 직선 $\\mathrm{AE}$와 평행한 직선이 변 $\\mathrm{AB}$와 만나는 점을 $\\mathrm{F}$라 하면, 외각을 이등분한 두 각은 크기가 같고 평행선에서 그 두 각은 각각 $\\angle\\mathrm{AFC}$(동위각), $\\angle\\mathrm{ACF}$(엇각)와 같으므로 $\\angle\\mathrm{AFC}=\\angle\\mathrm{ACF}$이고 $\\overline{\\mathrm{AF}}=\\overline{\\mathrm{AC}}=x$이다. 평행선 사이의 선분의 길이의 비에 의해 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BA}}:\\overline{\\mathrm{FA}}=12:x$이다. $x=12$이면 이등변삼각형이 되어 외각의 이등분선이 직선 $\\mathrm{BC}$와 평행하므로 점 $\\mathrm{E}$가 없다.",
          "$x<12$이면 $\\overline{\\mathrm{CE}}<\\overline{\\mathrm{BE}}$이므로 점 $\\mathrm{E}$는 점 $\\mathrm{B}$보다 점 $\\mathrm{C}$에 가까운 쪽, 곧 점 $\\mathrm{C}$ 너머의 연장선 위에 있고, 점 $\\mathrm{D}$가 변 $\\mathrm{BC}$ 위에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있다. $x>12$이면 $\\overline{\\mathrm{BE}}<\\overline{\\mathrm{CE}}$이어서 점 $\\mathrm{E}$가 점 $\\mathrm{B}$ 너머에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있지 않다. 따라서 조건 (가)에서 $3\\le x\\le 11$이고, 이때 $\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BE}}-10$을 $\\overline{\\mathrm{BE}}:(\\overline{\\mathrm{BE}}-10)=12:x$에 넣으면 $x\\times\\overline{\\mathrm{BE}}=12\\times\\overline{\\mathrm{BE}}-120$, 곧 $\\overline{\\mathrm{BE}}=\\frac{120}{12-x}$이다.",
          "$\\overline{\\mathrm{DE}}=\\overline{\\mathrm{BE}}-\\overline{\\mathrm{BD}}=\\frac{120}{12-x}-\\frac{120}{12+x}$이므로 후보를 차례로 넣으면 $x=3$일 때 $\\frac{40}{3}-8=\\frac{16}{3}$, $x=4$일 때 $15-\\frac{15}{2}=\\frac{15}{2}$, $x=5$일 때 $\\frac{120}{7}-\\frac{120}{17}=\\frac{1200}{119}$, $x=6$일 때 $20-\\frac{20}{3}=\\frac{40}{3}$, $x=7$일 때 $24-\\frac{120}{19}=\\frac{336}{19}$, $x=8$일 때 $30-6=24$, $x=9$일 때 $40-\\frac{40}{7}=\\frac{240}{7}$, $x=10$일 때 $60-\\frac{60}{11}=\\frac{600}{11}$, $x=11$일 때 $120-\\frac{120}{23}=\\frac{2640}{23}$이다. $x=3,4,5,6,7,9,10,11$일 때는 기약분수의 분모가 $1$이 아니어서 자연수가 아니므로 탈락한다.",
          "$x=8$이면 $\\overline{\\mathrm{BD}}=6$, $\\overline{\\mathrm{BE}}=30$이므로 $\\overline{\\mathrm{DE}}=24$로 자연수이다. 이 $x$의 값은 $3$ 이상 $11$ 이하라서 조건 (가)도 만족한다. 따라서 구하는 $x$의 값은 $8$뿐이다.",
        ],
        methods: [
          {
            full: "삼각형의 조건 $2<x<22$을 구하고, $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=12:x$에서 $x<12$일 때만 점 $\\mathrm{E}$가 점 $\\mathrm{C}$ 너머에 있음을 근거로 $3\\le x\\le 11$를 얻는다.",
            partial: "삼각형의 조건과 $x<12$ 중 하나만 옳게 쓰거나, 점 $\\mathrm{E}$의 위치를 까닭 없이 단정한다.",
            alternative: "$x=12$, $x>12$, $x<12$으로 나누어 점 $\\mathrm{E}$의 위치를 그림으로 비교해도 근거가 드러나면 인정한다.",
            error: "$x=12$에서도 점 $\\mathrm{E}$가 있다고 하거나, $x>12$인 경우도 후보에 넣는다.",
          },
          {
            full: "내각의 이등분선에서 $\\overline{\\mathrm{BD}}=\\frac{120}{12+x}$, 외각의 이등분선의 비(평행선 보조선으로 근거를 밝힘)에서 $\\overline{\\mathrm{BE}}=\\frac{120}{12-x}$을 구한다.",
            partial: "$\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{BE}}$ 중 하나만 옳게 구하거나, 외각의 이등분선의 비를 근거 없이 쓴다.",
            alternative: "$\\overline{\\mathrm{DC}}=\\frac{10x}{12+x}$, $\\overline{\\mathrm{CE}}=\\frac{10x}{12-x}$을 구해 더하는 풀이도 인정한다.",
            error: "외각의 이등분선의 비를 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{BC}}=12:x$로 쓴다.",
          },
          {
            full: "$3\\le x\\le 11$의 후보마다 $\\overline{\\mathrm{DE}}$를 구해 $x=8$만 자연수임을 밝히고 나머지를 탈락시킨다.",
            partial: "일부 후보만 조사하거나 답만 확인하고 나머지의 탈락 이유를 쓰지 않는다.",
            alternative: "표를 만들어 후보마다 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{BE}}$, $\\overline{\\mathrm{DE}}$를 정리해도 인정한다.",
            error: "분수를 약분하지 않고 판단하거나 $x=12$ 이상을 후보에 넣는다.",
          },
        ],
      },
      {
        values: [15, 12],
        answer: ["5"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형이 만들어지려면 한 변의 길이가 나머지 두 변의 길이의 차보다 크고 합보다 작아야 하므로 $15-12<x<15+12$, 곧 $3<x<27$이다. 또 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=15:x$이므로 $\\overline{\\mathrm{BD}}=\\frac{15}{15+x}\\times12=\\frac{180}{15+x}$이고, 점 $\\mathrm{D}$는 변 $\\mathrm{BC}$ 위에 있다.",
          "점 $\\mathrm{C}$를 지나 직선 $\\mathrm{AE}$와 평행한 직선이 변 $\\mathrm{AB}$와 만나는 점을 $\\mathrm{F}$라 하면, 외각을 이등분한 두 각은 크기가 같고 평행선에서 그 두 각은 각각 $\\angle\\mathrm{AFC}$(동위각), $\\angle\\mathrm{ACF}$(엇각)와 같으므로 $\\angle\\mathrm{AFC}=\\angle\\mathrm{ACF}$이고 $\\overline{\\mathrm{AF}}=\\overline{\\mathrm{AC}}=x$이다. 평행선 사이의 선분의 길이의 비에 의해 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BA}}:\\overline{\\mathrm{FA}}=15:x$이다. $x=15$이면 이등변삼각형이 되어 외각의 이등분선이 직선 $\\mathrm{BC}$와 평행하므로 점 $\\mathrm{E}$가 없다.",
          "$x<15$이면 $\\overline{\\mathrm{CE}}<\\overline{\\mathrm{BE}}$이므로 점 $\\mathrm{E}$는 점 $\\mathrm{B}$보다 점 $\\mathrm{C}$에 가까운 쪽, 곧 점 $\\mathrm{C}$ 너머의 연장선 위에 있고, 점 $\\mathrm{D}$가 변 $\\mathrm{BC}$ 위에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있다. $x>15$이면 $\\overline{\\mathrm{BE}}<\\overline{\\mathrm{CE}}$이어서 점 $\\mathrm{E}$가 점 $\\mathrm{B}$ 너머에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있지 않다. 따라서 조건 (가)에서 $4\\le x\\le 14$이고, 이때 $\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BE}}-12$를 $\\overline{\\mathrm{BE}}:(\\overline{\\mathrm{BE}}-12)=15:x$에 넣으면 $x\\times\\overline{\\mathrm{BE}}=15\\times\\overline{\\mathrm{BE}}-180$, 곧 $\\overline{\\mathrm{BE}}=\\frac{180}{15-x}$이다.",
          "$\\overline{\\mathrm{DE}}=\\overline{\\mathrm{BE}}-\\overline{\\mathrm{BD}}=\\frac{180}{15-x}-\\frac{180}{15+x}$이므로 후보를 차례로 넣으면 $x=4$일 때 $\\frac{180}{11}-\\frac{180}{19}=\\frac{1440}{209}$, $x=5$일 때 $18-9=9$, $x=6$일 때 $20-\\frac{60}{7}=\\frac{80}{7}$, $x=7$일 때 $\\frac{45}{2}-\\frac{90}{11}=\\frac{315}{22}$, $x=8$일 때 $\\frac{180}{7}-\\frac{180}{23}=\\frac{2880}{161}$, $x=9$일 때 $30-\\frac{15}{2}=\\frac{45}{2}$, $x=10$일 때 $36-\\frac{36}{5}=\\frac{144}{5}$, $x=11$일 때 $45-\\frac{90}{13}=\\frac{495}{13}$, $x=12$일 때 $60-\\frac{20}{3}=\\frac{160}{3}$, $x=13$일 때 $90-\\frac{45}{7}=\\frac{585}{7}$, $x=14$일 때 $180-\\frac{180}{29}=\\frac{5040}{29}$이다. $x=4,6,7,8,9,10,11,12,13,14$일 때는 기약분수의 분모가 $1$이 아니어서 자연수가 아니므로 탈락한다.",
          "$x=5$이면 $\\overline{\\mathrm{BD}}=9$, $\\overline{\\mathrm{BE}}=18$이므로 $\\overline{\\mathrm{DE}}=9$로 자연수이다. 이 $x$의 값은 $4$ 이상 $14$ 이하라서 조건 (가)도 만족한다. 따라서 구하는 $x$의 값은 $5$뿐이다.",
        ],
        methods: [
          {
            full: "삼각형의 조건 $3<x<27$을 구하고, $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=15:x$에서 $x<15$일 때만 점 $\\mathrm{E}$가 점 $\\mathrm{C}$ 너머에 있음을 근거로 $4\\le x\\le 14$를 얻는다.",
            partial: "삼각형의 조건과 $x<15$ 중 하나만 옳게 쓰거나, 점 $\\mathrm{E}$의 위치를 까닭 없이 단정한다.",
            alternative: "$x=15$, $x>15$, $x<15$으로 나누어 점 $\\mathrm{E}$의 위치를 그림으로 비교해도 근거가 드러나면 인정한다.",
            error: "$x=15$에서도 점 $\\mathrm{E}$가 있다고 하거나, $x>15$인 경우도 후보에 넣는다.",
          },
          {
            full: "내각의 이등분선에서 $\\overline{\\mathrm{BD}}=\\frac{180}{15+x}$, 외각의 이등분선의 비(평행선 보조선으로 근거를 밝힘)에서 $\\overline{\\mathrm{BE}}=\\frac{180}{15-x}$을 구한다.",
            partial: "$\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{BE}}$ 중 하나만 옳게 구하거나, 외각의 이등분선의 비를 근거 없이 쓴다.",
            alternative: "$\\overline{\\mathrm{DC}}=\\frac{12x}{15+x}$, $\\overline{\\mathrm{CE}}=\\frac{12x}{15-x}$을 구해 더하는 풀이도 인정한다.",
            error: "외각의 이등분선의 비를 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{BC}}=15:x$로 쓴다.",
          },
          {
            full: "$4\\le x\\le 14$의 후보마다 $\\overline{\\mathrm{DE}}$를 구해 $x=5$만 자연수임을 밝히고 나머지를 탈락시킨다.",
            partial: "일부 후보만 조사하거나 답만 확인하고 나머지의 탈락 이유를 쓰지 않는다.",
            alternative: "표를 만들어 후보마다 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{BE}}$, $\\overline{\\mathrm{DE}}$를 정리해도 인정한다.",
            error: "분수를 약분하지 않고 판단하거나 $x=15$ 이상을 후보에 넣는다.",
          },
        ],
      },
      {
        values: [10, 9],
        answer: ["5", "8"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "삼각형이 만들어지려면 한 변의 길이가 나머지 두 변의 길이의 차보다 크고 합보다 작아야 하므로 $10-9<x<10+9$, 곧 $1<x<19$이다. 또 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=10:x$이므로 $\\overline{\\mathrm{BD}}=\\frac{10}{10+x}\\times9=\\frac{90}{10+x}$이고, 점 $\\mathrm{D}$는 변 $\\mathrm{BC}$ 위에 있다.",
          "점 $\\mathrm{C}$를 지나 직선 $\\mathrm{AE}$와 평행한 직선이 변 $\\mathrm{AB}$와 만나는 점을 $\\mathrm{F}$라 하면, 외각을 이등분한 두 각은 크기가 같고 평행선에서 그 두 각은 각각 $\\angle\\mathrm{AFC}$(동위각), $\\angle\\mathrm{ACF}$(엇각)와 같으므로 $\\angle\\mathrm{AFC}=\\angle\\mathrm{ACF}$이고 $\\overline{\\mathrm{AF}}=\\overline{\\mathrm{AC}}=x$이다. 평행선 사이의 선분의 길이의 비에 의해 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BA}}:\\overline{\\mathrm{FA}}=10:x$이다. $x=10$이면 이등변삼각형이 되어 외각의 이등분선이 직선 $\\mathrm{BC}$와 평행하므로 점 $\\mathrm{E}$가 없다.",
          "$x<10$이면 $\\overline{\\mathrm{CE}}<\\overline{\\mathrm{BE}}$이므로 점 $\\mathrm{E}$는 점 $\\mathrm{B}$보다 점 $\\mathrm{C}$에 가까운 쪽, 곧 점 $\\mathrm{C}$ 너머의 연장선 위에 있고, 점 $\\mathrm{D}$가 변 $\\mathrm{BC}$ 위에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있다. $x>10$이면 $\\overline{\\mathrm{BE}}<\\overline{\\mathrm{CE}}$이어서 점 $\\mathrm{E}$가 점 $\\mathrm{B}$ 너머에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있지 않다. 따라서 조건 (가)에서 $2\\le x\\le 9$이고, 이때 $\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BE}}-9$를 $\\overline{\\mathrm{BE}}:(\\overline{\\mathrm{BE}}-9)=10:x$에 넣으면 $x\\times\\overline{\\mathrm{BE}}=10\\times\\overline{\\mathrm{BE}}-90$, 곧 $\\overline{\\mathrm{BE}}=\\frac{90}{10-x}$이다.",
          "$\\overline{\\mathrm{DE}}=\\overline{\\mathrm{BE}}-\\overline{\\mathrm{BD}}=\\frac{90}{10-x}-\\frac{90}{10+x}$이므로 후보를 차례로 넣으면 $x=2$일 때 $\\frac{45}{4}-\\frac{15}{2}=\\frac{15}{4}$, $x=3$일 때 $\\frac{90}{7}-\\frac{90}{13}=\\frac{540}{91}$, $x=4$일 때 $15-\\frac{45}{7}=\\frac{60}{7}$, $x=5$일 때 $18-6=12$, $x=6$일 때 $\\frac{45}{2}-\\frac{45}{8}=\\frac{135}{8}$, $x=7$일 때 $30-\\frac{90}{17}=\\frac{420}{17}$, $x=8$일 때 $45-5=40$, $x=9$일 때 $90-\\frac{90}{19}=\\frac{1620}{19}$이다. $x=2,3,4,6,7,9$일 때는 기약분수의 분모가 $1$이 아니어서 자연수가 아니므로 탈락한다.",
          "$x=5$이면 $\\overline{\\mathrm{BD}}=6$, $\\overline{\\mathrm{BE}}=18$이므로 $\\overline{\\mathrm{DE}}=12$로 자연수이다. $x=8$이면 $\\overline{\\mathrm{BD}}=5$, $\\overline{\\mathrm{BE}}=45$이므로 $\\overline{\\mathrm{DE}}=40$으로 자연수이다. 이 $x$의 값들은 $2$ 이상 $9$ 이하라서 조건 (가)도 만족한다. 따라서 구하는 $x$의 값은 $5$, $8$이다.",
        ],
        methods: [
          {
            full: "삼각형의 조건 $1<x<19$을 구하고, $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=10:x$에서 $x<10$일 때만 점 $\\mathrm{E}$가 점 $\\mathrm{C}$ 너머에 있음을 근거로 $2\\le x\\le 9$를 얻는다.",
            partial: "삼각형의 조건과 $x<10$ 중 하나만 옳게 쓰거나, 점 $\\mathrm{E}$의 위치를 까닭 없이 단정한다.",
            alternative: "$x=10$, $x>10$, $x<10$으로 나누어 점 $\\mathrm{E}$의 위치를 그림으로 비교해도 근거가 드러나면 인정한다.",
            error: "$x=10$에서도 점 $\\mathrm{E}$가 있다고 하거나, $x>10$인 경우도 후보에 넣는다.",
          },
          {
            full: "내각의 이등분선에서 $\\overline{\\mathrm{BD}}=\\frac{90}{10+x}$, 외각의 이등분선의 비(평행선 보조선으로 근거를 밝힘)에서 $\\overline{\\mathrm{BE}}=\\frac{90}{10-x}$을 구한다.",
            partial: "$\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{BE}}$ 중 하나만 옳게 구하거나, 외각의 이등분선의 비를 근거 없이 쓴다.",
            alternative: "$\\overline{\\mathrm{DC}}=\\frac{9x}{10+x}$, $\\overline{\\mathrm{CE}}=\\frac{9x}{10-x}$을 구해 더하는 풀이도 인정한다.",
            error: "외각의 이등분선의 비를 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{BC}}=10:x$로 쓴다.",
          },
          {
            full: "$2\\le x\\le 9$의 후보마다 $\\overline{\\mathrm{DE}}$를 구해 $x=5$, $x=8$만 자연수임을 밝히고 나머지를 탈락시킨다.",
            partial: "일부 후보만 조사하거나 답만 확인하고 나머지의 탈락 이유를 쓰지 않는다.",
            alternative: "표를 만들어 후보마다 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{BE}}$, $\\overline{\\mathrm{DE}}$를 정리해도 인정한다.",
            error: "분수를 약분하지 않고 판단하거나 $x=10$ 이상을 후보에 넣는다.",
          },
        ],
      },
      {
        values: [8, 6],
        answer: ["4"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "삼각형이 만들어지려면 한 변의 길이가 나머지 두 변의 길이의 차보다 크고 합보다 작아야 하므로 $8-6<x<8+6$, 곧 $2<x<14$이다. 또 내각의 이등분선의 성질에서 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=8:x$이므로 $\\overline{\\mathrm{BD}}=\\frac{8}{8+x}\\times6=\\frac{48}{8+x}$이고, 점 $\\mathrm{D}$는 변 $\\mathrm{BC}$ 위에 있다.",
          "점 $\\mathrm{C}$를 지나 직선 $\\mathrm{AE}$와 평행한 직선이 변 $\\mathrm{AB}$와 만나는 점을 $\\mathrm{F}$라 하면, 외각을 이등분한 두 각은 크기가 같고 평행선에서 그 두 각은 각각 $\\angle\\mathrm{AFC}$(동위각), $\\angle\\mathrm{ACF}$(엇각)와 같으므로 $\\angle\\mathrm{AFC}=\\angle\\mathrm{ACF}$이고 $\\overline{\\mathrm{AF}}=\\overline{\\mathrm{AC}}=x$이다. 평행선 사이의 선분의 길이의 비에 의해 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BA}}:\\overline{\\mathrm{FA}}=8:x$이다. $x=8$이면 이등변삼각형이 되어 외각의 이등분선이 직선 $\\mathrm{BC}$와 평행하므로 점 $\\mathrm{E}$가 없다.",
          "$x<8$이면 $\\overline{\\mathrm{CE}}<\\overline{\\mathrm{BE}}$이므로 점 $\\mathrm{E}$는 점 $\\mathrm{B}$보다 점 $\\mathrm{C}$에 가까운 쪽, 곧 점 $\\mathrm{C}$ 너머의 연장선 위에 있고, 점 $\\mathrm{D}$가 변 $\\mathrm{BC}$ 위에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있다. $x>8$이면 $\\overline{\\mathrm{BE}}<\\overline{\\mathrm{CE}}$이어서 점 $\\mathrm{E}$가 점 $\\mathrm{B}$ 너머에 있으므로 점 $\\mathrm{C}$는 $\\overline{\\mathrm{DE}}$ 위에 있지 않다. 따라서 조건 (가)에서 $3\\le x\\le 7$이고, 이때 $\\overline{\\mathrm{CE}}=\\overline{\\mathrm{BE}}-6$을 $\\overline{\\mathrm{BE}}:(\\overline{\\mathrm{BE}}-6)=8:x$에 넣으면 $x\\times\\overline{\\mathrm{BE}}=8\\times\\overline{\\mathrm{BE}}-48$, 곧 $\\overline{\\mathrm{BE}}=\\frac{48}{8-x}$이다.",
          "$\\overline{\\mathrm{DE}}=\\overline{\\mathrm{BE}}-\\overline{\\mathrm{BD}}=\\frac{48}{8-x}-\\frac{48}{8+x}$이므로 후보를 차례로 넣으면 $x=3$일 때 $\\frac{48}{5}-\\frac{48}{11}=\\frac{288}{55}$, $x=4$일 때 $12-4=8$, $x=5$일 때 $16-\\frac{48}{13}=\\frac{160}{13}$, $x=6$일 때 $24-\\frac{24}{7}=\\frac{144}{7}$, $x=7$일 때 $48-\\frac{16}{5}=\\frac{224}{5}$이다. $x=3,5,6,7$일 때는 기약분수의 분모가 $1$이 아니어서 자연수가 아니므로 탈락한다.",
          "$x=4$이면 $\\overline{\\mathrm{BD}}=4$, $\\overline{\\mathrm{BE}}=12$이므로 $\\overline{\\mathrm{DE}}=8$로 자연수이다. 이 $x$의 값은 $3$ 이상 $7$ 이하라서 조건 (가)도 만족한다. 따라서 구하는 $x$의 값은 $4$뿐이다.",
        ],
        methods: [
          {
            full: "삼각형의 조건 $2<x<14$을 구하고, $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=8:x$에서 $x<8$일 때만 점 $\\mathrm{E}$가 점 $\\mathrm{C}$ 너머에 있음을 근거로 $3\\le x\\le 7$를 얻는다.",
            partial: "삼각형의 조건과 $x<8$ 중 하나만 옳게 쓰거나, 점 $\\mathrm{E}$의 위치를 까닭 없이 단정한다.",
            alternative: "$x=8$, $x>8$, $x<8$으로 나누어 점 $\\mathrm{E}$의 위치를 그림으로 비교해도 근거가 드러나면 인정한다.",
            error: "$x=8$에서도 점 $\\mathrm{E}$가 있다고 하거나, $x>8$인 경우도 후보에 넣는다.",
          },
          {
            full: "내각의 이등분선에서 $\\overline{\\mathrm{BD}}=\\frac{48}{8+x}$, 외각의 이등분선의 비(평행선 보조선으로 근거를 밝힘)에서 $\\overline{\\mathrm{BE}}=\\frac{48}{8-x}$을 구한다.",
            partial: "$\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{BE}}$ 중 하나만 옳게 구하거나, 외각의 이등분선의 비를 근거 없이 쓴다.",
            alternative: "$\\overline{\\mathrm{DC}}=\\frac{6x}{8+x}$, $\\overline{\\mathrm{CE}}=\\frac{6x}{8-x}$을 구해 더하는 풀이도 인정한다.",
            error: "외각의 이등분선의 비를 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{BC}}=8:x$로 쓴다.",
          },
          {
            full: "$3\\le x\\le 7$의 후보마다 $\\overline{\\mathrm{DE}}$를 구해 $x=4$만 자연수임을 밝히고 나머지를 탈락시킨다.",
            partial: "일부 후보만 조사하거나 답만 확인하고 나머지의 탈락 이유를 쓰지 않는다.",
            alternative: "표를 만들어 후보마다 $\\overline{\\mathrm{BD}}$, $\\overline{\\mathrm{BE}}$, $\\overline{\\mathrm{DE}}$를 정리해도 인정한다.",
            error: "분수를 약분하지 않고 판단하거나 $x=8$ 이상을 후보에 넣는다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20703-formula-9cd75a0f46e8",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    normalizePointTags: true,
    title: "등분점 평행선의 길이가 모두 자연수가 되도록 아랫변 역복원",
    insight:
      "아랫변의 길이를 직접 주지 않고, 등분점을 지나는 모든 평행선의 길이가 자연수라는 조건 (가)에서 아랫변과 윗변의 차가 $n$의 배수임을 먼저 복원해야 한다. 그 뒤 특정 평행선의 길이가 $r$의 배수라는 조건 (나)와 길이 상한 조건 (다)를 결합해 가능한 값을 빠짐없이 찾아야 한다. 값이 하나가 아니므로 후보의 완전성도 확인해야 한다.",
    prerequisites: ["m1-01-04-c2", "m1-03-06-c4"],
    template:
      "사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AB}}\\parallel\\overline{\\mathrm{DC}}$이고 $\\overline{\\mathrm{AB}}=[[a]]$ cm, $\\overline{\\mathrm{DC}}$의 길이는 자연수이며 $\\overline{\\mathrm{AB}}$보다 길다. 변 $\\mathrm{AD}$를 $[[n]]$등분하는 점을 $\\mathrm{A}$에서 가까운 것부터 차례로 $\\mathrm{P}_1$, $\\mathrm{P}_2$, $\\cdots$라 하고(점 $\\mathrm{P}_k$의 $k$는 $[[n]]$보다 작은 자연수), 각 $\\mathrm{P}_k$를 지나 $\\overline{\\mathrm{AB}}$와 평행한 직선이 변 $\\mathrm{BC}$와 만나는 점을 $\\mathrm{Q}_k$라 한다. 다음 조건 (가), (나), (다)를 모두 만족할 때, $\\overline{\\mathrm{DC}}$의 길이로 가능한 값(cm)을 모두 구하시오. (가) 모든 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$의 길이가 자연수이다. (나) $\\overline{\\mathrm{P}_{[[p]]}\\mathrm{Q}_{[[p]]}}$의 길이가 $[[r]]$의 배수이다. (다) $\\overline{\\mathrm{DC}}$의 길이는 $[[m]]$ cm 이하이다. 답의 근거도 함께 쓰시오.",
    parameters: ["a", "n", "p", "r", "m"],
    domains: [{ name: "x", low: ["int", "1"], high: ["int", "200"] }],
    conditions: [
      [
        "compare",
        [">"],
        [
          ["var", "x"],
          ["var", "a"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "arithmetic",
            "%",
            ["arithmetic", "-", ["var", "x"], ["var", "a"]],
            ["var", "n"],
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
              ["var", "a"],
              [
                "arithmetic",
                "*",
                [
                  "arithmetic",
                  "//",
                  ["arithmetic", "-", ["var", "x"], ["var", "a"]],
                  ["var", "n"],
                ],
                ["var", "p"],
              ],
            ],
            ["var", "r"],
          ],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["<="],
        [
          ["var", "x"],
          ["var", "m"],
        ],
      ],
    ],
    score: ["var", "x"],
    reduction: "values",
    editions: [
      {
        values: [5, 4, 2, 3, 60],
        answer: ["13", "25", "37", "49"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "점 $\\mathrm{A}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선이 $\\overline{\\mathrm{DC}}$와 만나는 점을 $\\mathrm{E}$라 하면 사각형 $\\mathrm{ABCE}$는 평행사변형이므로 $\\overline{\\mathrm{EC}}=5$이고, $\\overline{\\mathrm{DE}}=\\overline{\\mathrm{DC}}-5$이다. 삼각형 $\\mathrm{ADE}$에서 평행선 사이의 선분의 길이의 비를 이용하면 $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}$ 중 삼각형 안에 있는 부분의 길이는 $\\overline{\\mathrm{DE}}$의 $\\frac{k}{4}$배이고, 나머지 부분은 $\\overline{\\mathrm{AB}}=5$와 같다. 따라서 $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}=5+\\frac{k}{4}(\\overline{\\mathrm{DC}}-5)$이다.",
          "$k=1$일 때 $\\overline{\\mathrm{P}_{1}\\mathrm{Q}_{1}}$이 자연수이려면 $\\overline{\\mathrm{DC}}-5$가 $4$의 배수여야 한다. $\\overline{\\mathrm{DC}}>5$이므로 자연수 $t$를 써서 $\\overline{\\mathrm{DC}}=5+4t$로 둘 수 있고, 이때 $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}=5+kt$이므로 $k=2,3$에서도 모두 자연수이다. 따라서 조건 (가)는 $\\overline{\\mathrm{DC}}=5+4t$인 자연수 $t$와 같은 뜻이다.",
          "조건 (다)에서 $5+4t\\le 60$이므로 $t\\le 13$이다. $t=14$이면 $\\overline{\\mathrm{DC}}$가 $61$이 되어 $60$을 넘으므로 제외되고, $t=13$이면 $57$로 허용된다. 따라서 $t$의 후보는 $1$부터 $13$까지의 자연수이다.",
          "조건 (나)에서 $\\overline{\\mathrm{P}_{2}\\mathrm{Q}_{2}}=5+2t$이다. $t=1,2,\\cdots,13$에 대한 값은 차례로 $7,9,11,13,15,17,19,21,23,25,27,29,31$이다. 이 중 $3$의 배수는 $t=2$일 때 $9$, $t=5$일 때 $15$, $t=8$일 때 $21$, $t=11$일 때 $27$뿐이다. 나머지 $t=1,3,4,6,7,9,10,12,13$은 값이 각각 $7,11,13,17,19,23,25,29,31$이고 모두 $3$으로 나누어떨어지지 않으므로 탈락한다.",
          "남은 $t=2,5,8,11$에 대해 $\\overline{\\mathrm{DC}}$는 $13,25,37,49$이다. 검산하면 $\\overline{\\mathrm{P}_{2}\\mathrm{Q}_{2}}$는 각각 $9,15,21,27$로 $3$의 배수이고, $\\overline{\\mathrm{DC}}$는 모두 $5$보다 크고 $60$ 이하이며, $\\overline{\\mathrm{P}_{1}\\mathrm{Q}_{1}}$은 $7,10,13,16$으로 자연수이다. 따라서 답은 $13,25,37,49$이다.",
        ],
        methods: [
          {
            full: "항목 $1$($2$점): $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}=5+\\frac{k}{4}(\\overline{\\mathrm{DC}}-5)$를 평행선 사이의 선분의 길이의 비로 근거와 함께 세운다.",
            partial:
              "$1$점: 식은 옳게 쓰나 보조선이나 닮음 근거가 없거나, $k=2$ 등 일부 경우에만 성립하는 식을 쓴다.",
            alternative:
              "대각선 $\\overline{\\mathrm{AC}}$를 이용해 두 삼각형으로 나누어 길이를 더해도 같은 식이면 만점이다.",
            error:
              "$\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}$를 $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{DC}}$의 단순한 평균으로만 계산하거나, $\\frac{k}{4}$ 대신 $\\frac{1}{4}$을 쓰는 오류이다.",
          },
          {
            full: "항목 $2$($2$점): $\\overline{\\mathrm{DC}}-5$가 $4$의 배수임을 보여 $\\overline{\\mathrm{DC}}=5+4t$로 두고, $\\overline{\\mathrm{DC}}\\le 60$에서 $1\\le t\\le 13$을 구한다.",
            partial:
              "$1$점: $4$의 배수 조건 또는 $t$의 범위 중 하나만 옳게 구한다. $t=14$를 포함하거나 $t=13$을 빠뜨리면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{DC}}$를 $5$ 초과 $60$ 이하의 수에서 $4$로 나눈 나머지가 $1$인 수로 직접 나열하는 풀이도 인정한다.",
            error:
              "$\\overline{\\mathrm{P}_{2}\\mathrm{Q}_{2}}$만 자연수이면 된다고 보고 $\\overline{\\mathrm{DC}}-5$를 $2$의 배수로만 제한하는 오류이다.",
          },
          {
            full: "항목 $3$($2$점): $5+2t$의 값을 후보별로 확인하여 $3$의 배수인 $t=2,5,8,11$만 남기고 나머지의 탈락 이유를 제시한다.",
            partial:
              "$1$점: 조건은 옳게 세우나 일부 후보를 빠뜨리거나 탈락 이유를 생략한다.",
            alternative:
              "$5+2t$가 $3$의 배수이므로 $t$를 $3$으로 나눈 나머지가 $2$라는 관계로 정리해도 인정한다.",
            error:
              "$\\overline{\\mathrm{DC}}$ 자체가 $3$의 배수여야 한다고 오해하거나 $t$가 $3$의 배수라고 놓는 오류이다.",
          },
        ],
      },
      {
        values: [7, 3, 1, 5, 70],
        answer: ["16", "31", "46", "61"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "점 $\\mathrm{A}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선이 $\\overline{\\mathrm{DC}}$와 만나는 점을 $\\mathrm{E}$라 하면 사각형 $\\mathrm{ABCE}$는 평행사변형이므로 $\\overline{\\mathrm{DE}}=\\overline{\\mathrm{DC}}-7$이다. 삼각형 $\\mathrm{ADE}$에서 평행선 사이의 선분의 길이의 비를 이용하면 $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}=7+\\frac{k}{3}(\\overline{\\mathrm{DC}}-7)$이다.",
          "$k=1$일 때 $\\overline{\\mathrm{P}_{1}\\mathrm{Q}_{1}}$이 자연수이려면 $\\overline{\\mathrm{DC}}-7$이 $3$의 배수여야 한다. 자연수 $t$를 써서 $\\overline{\\mathrm{DC}}=7+3t$로 두면 $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}=7+kt$이므로 $k=2$에서도 자연수이다. 따라서 조건 (가)는 $\\overline{\\mathrm{DC}}=7+3t$와 같은 뜻이다.",
          "조건 (다)에서 $7+3t\\le 70$이므로 $t\\le 21$이다. $t=21$이면 $\\overline{\\mathrm{DC}}=70$으로 양끝 조건에 따라 허용되고, 후보는 $t=1,2,\\cdots,21$이다.",
          "조건 (나)에서 $\\overline{\\mathrm{P}_{1}\\mathrm{Q}_{1}}=7+t$이다. 값은 $t=1$부터 $21$까지 $8$에서 $28$까지 하나씩 늘어난다. $5$의 배수는 $t=3$일 때 $10$, $t=8$일 때 $15$, $t=13$일 때 $20$, $t=18$일 때 $25$뿐이다. 나머지 $t=1,2,4,5,6,7,9,10,11,12,14,15,16,17,19,20,21$은 값이 각각 $8,9,11,12,13,14,16,17,18,19,21,22,23,24,26,27,28$이고 모두 $5$로 나누어떨어지지 않으므로 탈락한다.",
          "남은 $t=3,8,13,18$에 대해 $\\overline{\\mathrm{DC}}$는 $16,31,46,61$이다. 검산하면 $\\overline{\\mathrm{P}_{1}\\mathrm{Q}_{1}}$은 $10,15,20,25$로 $5$의 배수이고, $\\overline{\\mathrm{P}_{2}\\mathrm{Q}_{2}}$는 $13,23,33,43$으로 자연수이며, 모든 $\\overline{\\mathrm{DC}}$가 $7$보다 크고 $70$ 이하이다. 따라서 답은 $16,31,46,61$이다.",
        ],
        methods: [
          {
            full: "항목 $1$($2$점): $\\overline{\\mathrm{P}_{k}\\mathrm{Q}_{k}}=7+\\frac{k}{3}(\\overline{\\mathrm{DC}}-7)$를 근거와 함께 세운다.",
            partial:
              "$1$점: 식만 쓰고 근거가 없거나 일부 $k$에 대해서만 성립하는 식을 쓴다.",
            alternative:
              "대각선 $\\overline{\\mathrm{AC}}$를 이용한 두 삼각형의 닮음으로 같은 식을 얻으면 만점이다.",
            error:
              "등분 수 $3$ 대신 $2$를 쓰거나 $\\overline{\\mathrm{DC}}-7$ 대신 $\\overline{\\mathrm{DC}}$를 곱하는 오류이다.",
          },
          {
            full: "항목 $2$($2$점): $\\overline{\\mathrm{DC}}=7+3t$로 두고 $1\\le t\\le 21$을 구한다.",
            partial:
              "$1$점: $3$의 배수 조건 또는 범위 중 하나만 옳다. $t=21$을 빠뜨리면 $1$점이다.",
            alternative:
              "$\\overline{\\mathrm{DC}}$를 $3$으로 나눈 나머지가 $1$인 $8$ 이상 $70$ 이하의 수로 나열해도 인정한다.",
            error:
              "$\\overline{\\mathrm{DC}}$가 $3$의 배수여야 한다고 보는 오류이다.",
          },
          {
            full: "항목 $3$($2$점): $7+t$가 $5$의 배수인 $t=3,8,13,18$만 남기고 나머지 후보의 탈락 이유를 제시한다.",
            partial:
              "$1$점: 조건은 옳게 세우나 후보를 일부만 확인하거나 탈락 이유를 생략한다.",
            alternative:
              "$t$를 $5$로 나눈 나머지가 $3$이라는 관계로 정리해도 인정한다.",
            error:
              "$t$ 자체가 $5$의 배수라고 놓거나 $\\overline{\\mathrm{P}_{2}\\mathrm{Q}_{2}}$에 조건을 적용하는 오류이다.",
          },
        ],
      },
      {
        values: [4, 5, 3, 7, 80],
        answer: ["9", "44", "79"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "꼭짓점 $\\mathrm{A}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선을 그어 $\\overline{\\mathrm{DC}}$와 만나는 점을 $\\mathrm{E}$, $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$와 만나는 점을 $\\mathrm{R}_k$라 한다. 사각형 $\\mathrm{ABCE}$는 평행사변형이므로 $\\overline{\\mathrm{EC}}=\\overline{\\mathrm{AB}}=4$ cm이고, $\\overline{\\mathrm{DC}}=d$ cm라 하면 $\\overline{\\mathrm{DE}}=d-4$ cm이다. 사각형 $\\mathrm{ABQ}_k\\mathrm{R}_k$도 평행사변형이므로 $\\overline{\\mathrm{R}_k\\mathrm{Q}_k}=4$ cm이다.",
          "삼각형 $\\mathrm{ADE}$에서 $\\overline{\\mathrm{P}_k\\mathrm{R}_k}\\parallel\\overline{\\mathrm{DE}}$이고 $\\overline{\\mathrm{AP}_k}:\\overline{\\mathrm{AD}}=k:5$이므로 $\\overline{\\mathrm{P}_k\\mathrm{R}_k}=\\dfrac{k}{5}(d-4)$ cm이다. 따라서 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=4+\\dfrac{k(d-4)}{5}$ cm이다.",
          "조건 (가)에서 $k=1$일 때 $4+\\dfrac{d-4}{5}$가 자연수여야 하므로 $d-4$는 $5$의 배수이다. $d-4=5t$ ($t$는 자연수)로 두면 $d=4+5t$이고, 이때 $k=2,3,4$에서도 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=4+kt$로 자연수이므로 (가)가 성립한다. 조건 (다)에서 $4+5t\\le80$이므로 $t\\le15$이고, 후보는 $t=1,2,\\cdots,15$이다.",
          "조건 (나)에서 $\\overline{\\mathrm{P}_3\\mathrm{Q}_3}=4+3t$이다. $t=1,2,\\cdots,15$에 대한 값은 순서대로 $7,10,13,16,19,22,25,28,31,34,37,40,43,46,49$이다. 이 중 $7$의 배수는 $t=1$일 때 $7$, $t=8$일 때 $28$, $t=15$일 때 $49$뿐이다. 나머지 $t=2,3,4,5,6,7,9,10,11,12,13,14$는 값이 $7$의 배수가 아니므로 탈락한다.",
          "남은 $t=1,8,15$에서 $d=4+5t$는 각각 $9,44,79$이다. 검산하면 $d=9$일 때 $\\overline{\\mathrm{P}_3\\mathrm{Q}_3}=7$ cm, $d=44$일 때 $28$ cm, $d=79$일 때 $49$ cm이고 모두 $\\overline{\\mathrm{AB}}$보다 길며 $80$ cm 이하이다. 따라서 $\\overline{\\mathrm{DC}}$의 길이로 가능한 값은 $9$ cm, $44$ cm, $79$ cm이다.",
        ],
        methods: [
          {
            full: "[$2$점] 평행선을 그어 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=4+\\dfrac{k(d-4)}{5}$를 유도하고 (가)에서 $d=4+5t$를 얻는다.",
            partial:
              "[$1$점] 식 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=4+\\dfrac{k(d-4)}{5}$만 쓰거나, $d-4$가 $5$의 배수라는 조건에 이르지 못한다.",
            alternative:
              "사다리꼴의 중점연결 확장 성질이나 닮음비 $k:5$를 써서 같은 식을 얻으면 만점이다.",
            error:
              "$\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=\\dfrac{k}{5}d$로 쓰거나 $\\overline{\\mathrm{AB}}$의 $4$ cm를 더하지 않는다.",
          },
          {
            full: "[$2$점] (다)로 $t\\le15$를 구하고 $4+3t$가 $7$의 배수인 조건으로 $t=1,8,15$를 구하며 탈락 후보를 모두 확인한다.",
            partial:
              "[$1$점] $t=1,8,15$ 중 일부만 찾거나 탈락 이유를 일부 생략한다.",
            alternative:
              "$4+3t=7m$으로 놓고 $t=\\dfrac{7m-4}{3}$이 자연수인 $m$을 구해도 되고, $t\\le15$ 범위의 $15$개 값을 직접 조사해도 된다.",
            error:
              "$t\\le15$ 대신 $t<15$로 두어 $d=79$를 빠뜨리거나 $t=0$을 포함한다.",
          },
          {
            full: "[$2$점] $d=4+5t$로 $9,44,79$를 얻고 $\\overline{\\mathrm{P}_3\\mathrm{Q}_3}$가 $7,28,49$임을 검산한다.",
            partial:
              "[$1$점] 세 값을 구했으나 검산이 없거나 조건 (다) 확인이 없다.",
            alternative:
              "각 후보 $d$를 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$ 식에 직접 대입해 $k=1,2,3,4$ 모두 자연수임을 확인해도 된다.",
            error:
              "$t$ 값 $1,8,15$를 $\\overline{\\mathrm{DC}}$의 길이로 답한다.",
          },
        ],
      },
      {
        values: [6, 6, 4, 5, 90],
        answer: ["12", "42", "72"],
        branch: "조건을 만족하는 경우 3가지",
        steps: [
          "점 $\\mathrm{A}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선이 $\\overline{\\mathrm{DC}}$와 만나는 점을 $\\mathrm{E}$라 하면 사각형 $\\mathrm{ABCE}$는 평행사변형이므로 $\\overline{\\mathrm{EC}}=6$이고, $\\overline{\\mathrm{DC}}=x$ cm로 두면 $\\overline{\\mathrm{DE}}=x-6$이다. $\\overline{\\mathrm{AD}}$를 $6$등분했으므로 $\\overline{\\mathrm{AP}_k}:\\overline{\\mathrm{AD}}=k:6$이고, 삼각형 $\\mathrm{ADE}$에서 평행선 사이의 선분의 길이의 비를 이용하면 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$ 중 삼각형 안에 있는 부분의 길이는 $\\overline{\\mathrm{DE}}$의 $\\dfrac{k}{6}$배이고, 나머지 부분은 $\\overline{\\mathrm{AB}}=6$과 같다. 따라서 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=6+\\dfrac{k(x-6)}{6}$이다.",
          "$k=1$일 때 $\\overline{\\mathrm{P}_1\\mathrm{Q}_1}=6+\\dfrac{x-6}{6}$이 자연수이려면 $x-6$이 $6$의 배수여야 한다. $x>6$이므로 자연수 $t$를 써서 $x=6+6t$로 둘 수 있고, 이때 $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=6+kt$이므로 $k=2,3,4,5$에서도 모두 자연수이다. 따라서 조건 (가)는 $x=6+6t$인 자연수 $t$와 같은 뜻이다.",
          "조건 (다)에서 $6+6t\\le 90$이므로 $t\\le 14$이다. 등호 $x=90$이 포함되므로 $t=14$까지 후보에 넣는다. 따라서 $t$의 후보는 $1$부터 $14$까지의 자연수이고 $\\overline{\\mathrm{DC}}$의 후보는 $12,18,24,\\cdots,90$이다.",
          "조건 (나)에서 $\\overline{\\mathrm{P}_4\\mathrm{Q}_4}=6+4t$이다. $t=1,2,\\cdots,14$에 대한 값은 차례로 $10,14,18,22,26,30,34,38,42,46,50,54,58,62$이다. 이 중 $5$의 배수는 $t=1$일 때 $10$, $t=6$일 때 $30$, $t=11$일 때 $50$뿐이다. 나머지 $t$는 일의 자리가 $0$ 또는 $5$가 아니므로 탈락한다. $t=14$일 때 $\\overline{\\mathrm{DC}}=90$이지만 $62$는 $5$의 배수가 아니므로 탈락한다.",
          "검산하면 $t=1,6,11$에서 $\\overline{\\mathrm{DC}}=12,42,72$이고 모두 $6$보다 크며 $90$ 이하인 자연수이다. $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=6+kt$는 자연수이고 $\\overline{\\mathrm{P}_4\\mathrm{Q}_4}$는 각각 $10,30,50$이어서 모두 $5$의 배수이다. 따라서 가능한 $\\overline{\\mathrm{DC}}$의 길이는 $12$ cm, $42$ cm, $72$ cm이다.",
        ],
        methods: [
          {
            full: "[$2$점] $\\overline{\\mathrm{P}_k\\mathrm{Q}_k}=6+\\dfrac{k(x-6)}{6}$ 또는 같은 의미의 식을 평행선 사이의 선분의 길이의 비로 바르게 세운다.",
            partial:
              "[$1$점] 비례 관계는 쓰지만 식이 일부 틀리거나 $k$에 대한 일반식을 만들지 못하고 몇 개의 $k$에서만 확인한다.",
            alternative:
              "점 $\\mathrm{A}$에서 $\\overline{\\mathrm{DC}}$ 방향의 보조선을 그어 닮은 삼각형으로 같은 식을 얻으면 만점이다.",
            error:
              "$\\overline{\\mathrm{P}_k\\mathrm{Q}_k}$를 $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{DC}}$의 단순 평균이나 $\\dfrac{k}{6}x$로 두는 오류가 흔하다.",
          },
          {
            full: "[$2$점] (가)로부터 $x=6+6t$ ($t$는 자연수)를 이끌고 (다)로부터 $1\\le t\\le 14$를 구한다. 양끝 $x=90$을 포함한다.",
            partial:
              "[$1$점] $6$의 배수라는 조건만 쓰고 $t$의 범위를 틀리거나 $x=90$을 빠뜨린다.",
            alternative:
              "$x$를 $12,18,\\cdots,90$으로 직접 나열해 후보를 모두 만들면 만점이다.",
            error:
              "$k=1$ 조건만 쓰고 충분함을 확인하지 않거나 $x-6$이 $6$의 배수가 아닌 값을 후보에 넣는다.",
          },
          {
            full: "[$2$점] $6+4t$가 $5$의 배수가 되는 후보를 모두 조사하여 $t=1,6,11$을 얻고 나머지는 값으로 탈락시킨다.",
            partial:
              "[$1$점] 답 중 일부만 찾거나 후보를 조사하는 과정이 생략되어 근거가 부족하다.",
            alternative:
              "$x$가 $12$부터 $90$까지의 후보일 때 $\\overline{\\mathrm{P}_4\\mathrm{Q}_4}$를 하나씩 계산해 거르면 만점이다.",
            error: "$4t$가 $5$의 배수라고 잘못 놓아 $t=5,10$을 얻는다.",
          },
        ],
      },
    ],
  },
  {
    id: "reasoning-m2-j20704-formula-a274bc50b0f9",
    grade: "중2",
    section: "삼각형의 두 변의 중점을 연결한 선분",
    difficulty: "심화상",
    title:
      "사다리꼴의 두 대각선이 중점연결선에서 자르는 부분으로 두 밑변의 길이 후보 모두 구하기",
    insight:
      "사다리꼴 중점연결선의 길이로 두 밑변의 합을 얻고, 대각선이 중점연결선을 나누는 두 선분이 각각 밑변의 절반임을 삼각형의 중점연결 성질로 보여야 한다. 이를 이용해 두 대각선 사이의 선분 길이 조건을 밑변의 차로 바꾸고, 밑변 BC의 짝수 조건과 최대공약수 조건을 동시에 만족하는 후보를 빠짐없이 찾아야 한다. 합, 차, 약수 조건이 결합되어 하나의 값을 구하는 것이 아니라 가능한 값의 목록을 완전하게 검토해야 한다.",
    prerequisites: ["m1-01-03-c2", "m2-07-03-c4"],
    template:
      "사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AD}}\\parallel\\overline{\\mathrm{BC}}$이고 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$이다. 변 $\\mathrm{AB}$, $\\mathrm{DC}$의 중점을 각각 $\\mathrm{M}$, $\\mathrm{N}$이라 하고, 선분 $\\overline{\\mathrm{MN}}$이 대각선 $\\mathrm{AC}$, $\\mathrm{BD}$와 만나는 점을 각각 $\\mathrm{P}$, $\\mathrm{Q}$라 한다. 두 선분 $\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{BC}}$의 길이는 모두 자연수(cm)이고, 조건 (가) $\\overline{\\mathrm{MN}}=[[n]]$ cm, 조건 (나) $\\overline{\\mathrm{PQ}}\\geq [[m]]$ cm, 조건 (다) $\\overline{\\mathrm{MP}}$의 길이는 자연수(cm), 조건 (라) 두 길이 $\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{BC}}$의 최대공약수는 $[[g]]$를 모두 만족한다. 이때 $\\overline{\\mathrm{BC}}$의 길이(cm)가 될 수 있는 값을 모두 구하시오. 단, 삼각형의 두 변의 중점을 연결한 선분의 성질을 이용해 $\\overline{\\mathrm{MP}}$, $\\overline{\\mathrm{PQ}}$와 두 밑변의 길이 사이의 관계를 설명하고, 후보를 빠짐없이 찾았다는 근거를 함께 쓰시오.",
    parameters: ["n", "m", "g"],
    domains: [
      {
        name: "y",
        low: ["arithmetic", "+", ["var", "n"], ["int", "1"]],
        high: [
          "arithmetic",
          "-",
          ["arithmetic", "*", ["int", "2"], ["var", "n"]],
          ["int", "1"],
        ],
      },
    ],
    conditions: [
      [
        "compare",
        [">="],
        [
          ["arithmetic", "-", ["var", "y"], ["var", "n"]],
          ["var", "m"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          ["arithmetic", "%", ["var", "y"], ["int", "2"]],
          ["int", "0"],
        ],
      ],
      [
        "compare",
        ["=="],
        [
          [
            "call",
            "gcd",
            [
              [
                "arithmetic",
                "-",
                ["arithmetic", "*", ["int", "2"], ["var", "n"]],
                ["var", "y"],
              ],
              ["var", "y"],
            ],
          ],
          ["var", "g"],
        ],
      ],
    ],
    score: ["var", "y"],
    reduction: "values",
    editions: [
      {
        values: [18, 3, 4],
        answer: ["28", "32"],
        branch: "조건을 만족하는 경우 2가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{BC}}=b$로 두고 길이의 단위는 cm이다. 삼각형 $\\mathrm{ABC}$에서 $\\mathrm{M}$을 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선은 $\\overline{\\mathrm{AC}}$의 중점을 지난다. 이 직선은 $\\overline{\\mathrm{AD}}$에도 평행하므로 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{DC}}$의 중점 $\\mathrm{N}$을 지난다. 따라서 $\\overline{\\mathrm{MN}}\\parallel\\overline{\\mathrm{BC}}$이고 $\\mathrm{P}$는 $\\overline{\\mathrm{AC}}$의 중점이다.",
          "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{MP}}=\\frac{1}{2}b$이고, 삼각형 $\\mathrm{ABD}$에서 같은 방법으로 $\\mathrm{Q}$는 $\\overline{\\mathrm{BD}}$의 중점이며 $\\overline{\\mathrm{MQ}}=\\frac{1}{2}a$이다. $a<b$이므로 $\\mathrm{Q}$는 $\\mathrm{M}$과 $\\mathrm{P}$ 사이에 있어 $\\overline{\\mathrm{PQ}}=\\frac{b-a}{2}$이다. 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{PN}}=\\frac{1}{2}a$이므로 $\\overline{\\mathrm{MN}}=\\frac{a+b}{2}$이다.",
          "조건 (가)에서 $a+b=36$이므로 $a=36-b$이다. 조건 (나)에서 $b-a\\geq 6$이고 $a$를 대입하면 $2b-36\\geq 6$이므로 $b\\geq 21$이다. 같은 경우도 포함한다. $a$가 자연수이므로 $a\\geq 1$이고 $b\\leq 35$이다. 따라서 $21\\leq b\\leq 35$이다.",
          "조건 (다)에서 $\\frac{1}{2}b$가 자연수이므로 $b$는 짝수이다. 홀수 $21$, $23$, $25$, $27$, $29$, $31$, $33$, $35$는 $\\overline{\\mathrm{MP}}$가 자연수가 아니어서 탈락한다. $a$와 $b$의 공약수는 $a+b$와 $b$의 공약수와 같으므로 조건 (라)는 $36$과 $b$의 최대공약수가 $4$라는 뜻이다. 남은 짝수 $22$, $24$, $26$, $28$, $30$, $32$, $34$의 $36$과의 최대공약수는 차례로 $2$, $12$, $2$, $4$, $6$, $4$, $2$이다. 최대공약수가 $4$가 아닌 $22$, $24$, $26$, $30$, $34$는 탈락하고 $28$, $32$가 남는다.",
          "검산한다. $b=28$이면 $a=8$, $\\overline{\\mathrm{MP}}=14$, $\\overline{\\mathrm{PQ}}=10$이고 최대공약수는 $4$이다. $b=32$이면 $a=4$, $\\overline{\\mathrm{MP}}=16$, $\\overline{\\mathrm{PQ}}=14$이고 최대공약수는 $4$이다. 두 경우 모두 $\\overline{\\mathrm{AD}}<\\overline{\\mathrm{BC}}$와 모든 조건을 만족하므로 $\\overline{\\mathrm{BC}}$의 길이는 $28$ cm 또는 $32$ cm이다.",
        ],
        methods: [
          {
            full: "($2$점) 중점연결정리로 $\\overline{\\mathrm{MP}}=\\frac{b}{2}$, $\\overline{\\mathrm{MQ}}=\\frac{a}{2}$, $\\overline{\\mathrm{PQ}}=\\frac{b-a}{2}$, $a+b=36$을 모두 근거와 함께 유도한다.",
            partial:
              "($1$점) $\\overline{\\mathrm{MP}}=\\frac{b}{2}$와 $a+b=36$ 중 일부만 유도하거나, $\\mathrm{P}$, $\\mathrm{Q}$가 중점인 이유 없이 결과만 쓴다.",
            alternative:
              "평행선과 선분의 길이의 비나 사다리꼴 중점연결선 성질을 이용해 같은 관계를 설명하면 만점으로 인정한다.",
            error:
              "$\\overline{\\mathrm{PQ}}=\\frac{a+b}{2}$ 또는 $\\overline{\\mathrm{PQ}}=\\frac{b}{2}-a$로 쓰는 경우",
          },
          {
            full: "($2$점) 조건 (나)로 $b\\geq 21$, 조건 $a\\geq 1$로 $b\\leq 35$를 구해 $21\\leq b\\leq 35$를 얻는다. 양끝 포함을 밝힌다.",
            partial:
              "($1$점) 한쪽 범위만 구하거나, $b\\geq 21$에서 같은 경우를 빼고 $b>21$로 쓴다.",
            alternative:
              "$a$를 기준으로 $a\\leq 15$, $a\\geq 1$을 구한 뒤 $b=36-a$로 바꿔 같은 범위를 얻으면 인정한다.",
            error:
              "$\\overline{\\mathrm{PQ}}\\geq 3$을 $b-a\\geq 3$으로 쓰는 경우",
          },
          {
            full: "($2$점) 홀수 후보가 탈락하는 이유, 짝수 후보 $22$부터 $34$까지의 최대공약수를 모두 제시하고 $28$, $32$만 남기는 과정을 쓴다.",
            partial:
              "($1$점) 후보 일부의 탈락 이유가 빠지거나 최대공약수 계산이 한 개 틀리지만 방법은 옳다.",
            alternative:
              "$b=4k$, $a=36-4k$로 두고 $k$의 범위에서 $k$와 $9$가 서로소인 경우를 찾아 $k=7$, $8$을 얻으면 인정한다.",
            error:
              "$b$가 짝수라는 조건 (다)를 쓰지 않거나, 최대공약수가 $4$의 배수이면 된다고 보고 $24$를 남기는 경우",
          },
        ],
      },
      {
        values: [20, 2, 2],
        answer: ["22", "26", "34", "38"],
        branch: "조건을 만족하는 경우 4가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$, $\\overline{\\mathrm{BC}}=b$로 두고 길이의 단위는 cm이다. 삼각형 $\\mathrm{ABC}$에서 $\\mathrm{M}$을 지나 $\\overline{\\mathrm{BC}}$에 평행한 직선은 $\\overline{\\mathrm{AC}}$의 중점을 지난다. 이 직선은 $\\overline{\\mathrm{AD}}$에도 평행하므로 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{DC}}$의 중점 $\\mathrm{N}$을 지난다. 따라서 $\\overline{\\mathrm{MN}}\\parallel\\overline{\\mathrm{BC}}$이고 $\\mathrm{P}$는 $\\overline{\\mathrm{AC}}$의 중점이다.",
          "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{MP}}=\\frac{1}{2}b$이고, 삼각형 $\\mathrm{ABD}$에서 같은 방법으로 $\\mathrm{Q}$는 $\\overline{\\mathrm{BD}}$의 중점이며 $\\overline{\\mathrm{MQ}}=\\frac{1}{2}a$이다. $a<b$이므로 $\\mathrm{Q}$는 $\\mathrm{M}$과 $\\mathrm{P}$ 사이에 있어 $\\overline{\\mathrm{PQ}}=\\frac{b-a}{2}$이다. 삼각형 $\\mathrm{ACD}$에서 $\\overline{\\mathrm{PN}}=\\frac{1}{2}a$이므로 $\\overline{\\mathrm{MN}}=\\frac{a+b}{2}$이다.",
          "조건 (가)에서 $a+b=40$이므로 $a=40-b$이다. 조건 (나)에서 $b-a\\geq 4$이고 $a$를 대입하면 $2b-40\\geq 4$이므로 $b\\geq 22$이다. 같은 경우도 포함한다. $a\\geq 1$이므로 $b\\leq 39$이다. 따라서 $22\\leq b\\leq 39$이다.",
          "조건 (다)에서 $\\frac{1}{2}b$가 자연수이므로 $b$는 짝수이다. 홀수 $23$, $25$, $27$, $29$, $31$, $33$, $35$, $37$, $39$는 탈락한다. 조건 (라)는 $40$과 $b$의 최대공약수가 $2$라는 뜻이다. 짝수 $22$, $24$, $26$, $28$, $30$, $32$, $34$, $36$, $38$의 $40$과의 최대공약수는 차례로 $2$, $8$, $2$, $4$, $10$, $8$, $2$, $4$, $2$이다. 최대공약수가 $2$가 아닌 $24$, $28$, $30$, $32$, $36$은 탈락하고 $22$, $26$, $34$, $38$이 남는다.",
          "검산한다. $b=22$, $26$, $34$, $38$이면 $a$는 차례로 $18$, $14$, $6$, $2$이고 최대공약수는 모두 $2$이다. $\\overline{\\mathrm{PQ}}$는 차례로 $2$, $6$, $14$, $18$로 모두 $2$ 이상이다. $\\overline{\\mathrm{MP}}$는 차례로 $11$, $13$, $17$, $19$로 자연수이다. 따라서 $\\overline{\\mathrm{BC}}$의 길이는 $22$ cm, $26$ cm, $34$ cm, $38$ cm이다.",
        ],
        methods: [
          {
            full: "($2$점) 중점연결정리로 $\\overline{\\mathrm{MP}}=\\frac{b}{2}$, $\\overline{\\mathrm{MQ}}=\\frac{a}{2}$, $\\overline{\\mathrm{PQ}}=\\frac{b-a}{2}$, $a+b=40$을 근거와 함께 유도한다.",
            partial:
              "($1$점) 일부 관계만 유도하거나 $\\mathrm{P}$, $\\mathrm{Q}$가 중점인 이유 없이 결과만 쓴다.",
            alternative:
              "평행선과 선분의 길이의 비 또는 사다리꼴 중점연결선 성질로 같은 관계를 설명하면 만점으로 인정한다.",
            error:
              "$\\overline{\\mathrm{PQ}}=\\frac{a+b}{2}$ 또는 $\\overline{\\mathrm{MP}}=b$로 쓰는 경우",
          },
          {
            full: "($2$점) $b\\geq 22$와 $b\\leq 39$를 구해 $22\\leq b\\leq 39$를 얻고 양끝 포함을 밝힌다.",
            partial: "($1$점) 한쪽 범위만 구하거나 $b>22$로 쓴다.",
            alternative:
              "$a$의 범위 $1\\leq a\\leq 18$을 구한 뒤 $b=40-a$로 바꾸면 인정한다.",
            error: "$b-a\\geq 2$로 잘못 쓰는 경우",
          },
          {
            full: "($2$점) 홀수 후보의 탈락 이유와 짝수 후보 $22$부터 $38$까지의 최대공약수를 모두 제시하고 $22$, $26$, $34$, $38$을 남긴다.",
            partial:
              "($1$점) 후보 중 일부의 확인이 빠지거나 최대공약수 계산이 한 개 틀린다. 정답이 $3$개이면 부분점수로 처리한다.",
            alternative:
              "$b=2k$, $a=40-2k$로 두고 $k$와 $20$이 서로소인 경우를 찾아 $k=11$, $13$, $17$, $19$를 얻으면 인정한다.",
            error:
              "$4$의 배수와 $5$의 배수를 제외하지 않거나 $b=36$을 남기는 경우",
          },
        ],
      },
      {
        values: [15, 4, 6],
        answer: ["24"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{AD}}=a$ cm, $\\overline{\\mathrm{BC}}=b$ cm라 둔다. 삼각형 $\\mathrm{ABC}$에서 점 $\\mathrm{M}$은 변 $\\mathrm{AB}$의 중점이고 $\\overline{\\mathrm{MN}}\\parallel\\overline{\\mathrm{BC}}$이므로 점 $\\mathrm{P}$는 변 $\\mathrm{AC}$의 중점이다. 따라서 $\\overline{\\mathrm{MP}}=\\dfrac{b}{2}$이다. 삼각형 $\\mathrm{ABD}$에서도 점 $\\mathrm{Q}$는 변 $\\mathrm{BD}$의 중점이므로 $\\overline{\\mathrm{MQ}}=\\dfrac{a}{2}$이다.",
          "$\\overline{\\mathrm{PQ}}=\\overline{\\mathrm{MP}}-\\overline{\\mathrm{MQ}}$이므로 $\\overline{\\mathrm{PQ}}=\\dfrac{b-a}{2}$이다. 같은 방법으로 삼각형 $\\mathrm{DBC}$와 삼각형 $\\mathrm{DAC}$를 이용하면 $\\overline{\\mathrm{MN}}=\\overline{\\mathrm{MQ}}+\\overline{\\mathrm{QN}}$으로부터 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 얻는다. 조건 (가)에서 $a+b=30$이다.",
          "조건 (나)에서 $\\dfrac{b-a}{2}\\geq 4$이므로 $b-a\\geq 8$이다. $a=30-b$를 대입하면 $2b\\geq 38$이므로 $b\\geq 19$이다. 또 $a$는 자연수이므로 $b\\leq 29$이다. 조건 (다)에서 $\\dfrac{b}{2}$가 자연수이므로 $b$는 짝수이다. 따라서 후보는 $b=20, 22, 24, 26, 28$이고, $19$ 이상 $29$ 이하의 홀수는 $\\overline{\\mathrm{MP}}$가 자연수가 아니어서 탈락한다.",
          "후보마다 $a=30-b$를 구하여 최대공약수를 조사한다. $b=20$이면 $a=10$이고 최대공약수가 $10$이므로 탈락한다. $b=22$이면 $a=8$이고 최대공약수가 $2$이므로 탈락한다. $b=24$이면 $a=6$이고 최대공약수가 $6$이므로 남는다. $b=26$이면 $a=4$이고 최대공약수가 $2$이므로 탈락한다. $b=28$이면 $a=2$이고 최대공약수가 $2$이므로 탈락한다. 따라서 남는 후보는 $b=24$ 하나이다.",
          "검산한다. $a=6$, $b=24$이면 $a<b$이고 $a+b=30$이므로 $\\overline{\\mathrm{MN}}=15$이다. $\\overline{\\mathrm{PQ}}=9$로 $4$ 이상이고, $\\overline{\\mathrm{MP}}=12$로 자연수이며, 최대공약수는 $6$이다. 모든 조건을 만족하므로 $\\overline{\\mathrm{BC}}$의 길이는 $24$ cm이다.",
        ],
        methods: [
          {
            full: "[$2$점] 삼각형의 두 변의 중점을 연결한 선분의 성질로 $\\overline{\\mathrm{MP}}=\\dfrac{b}{2}$, $\\overline{\\mathrm{MQ}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{PQ}}=\\dfrac{b-a}{2}$, $a+b=30$을 모두 근거와 함께 유도하면 $2$점이다.",
            partial:
              "[$1$점] 관계식 중 일부만 유도하거나, 중점 연결 성질의 근거(점 $\\mathrm{P}$, $\\mathrm{Q}$가 중점인 이유)를 쓰지 않고 결과만 쓰면 $1$점이다.",
            alternative:
              "사다리꼴의 중점연결선의 길이 $\\dfrac{a+b}{2}$를 곧바로 쓰는 것은 근거를 밝히면 인정한다. $\\overline{\\mathrm{PQ}}$를 $\\overline{\\mathrm{MP}}-\\overline{\\mathrm{MQ}}$로 구하는 방식도 인정한다.",
            error:
              "$\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$로 바꾸어 쓰거나 $\\overline{\\mathrm{PQ}}=\\dfrac{a+b}{2}$로 쓰는 경우이다. 이 경우 득점은 $0$점이다.",
          },
          {
            full: "[$2$점] $b\\geq 19$, $b\\leq 29$, $b$는 짝수의 범위를 구하고, 후보 $20, 22, 24, 26, 28$을 모두 조사하여 탈락 이유를 $a$의 값과 최대공약수로 제시하면 $2$점이다.",
            partial:
              "[$1$점] 범위는 구했으나 후보 일부의 탈락 이유가 빠지거나, $19$ 이상이라는 경계(양끝 포함 조건 $b-a\\geq 8$)를 잘못 처리하면 $1$점이다.",
            alternative:
              "$b$가 $6$의 배수이고 $5$의 배수가 아님을 이용하여 $24$만 남기는 풀이도 인정한다. 단, $19$ 이상 $29$ 이하의 범위에서 다른 $6$의 배수가 없음을 밝혀야 한다.",
            error:
              "$\\overline{\\mathrm{PQ}}\\geq 4$를 $b-a>8$로 처리하여 경계값을 빼는 경우이다. $\\overline{\\mathrm{MP}}$가 자연수라는 조건을 쓰지 않아 홀수를 남기는 경우도 있다.",
          },
          {
            full: "[$2$점] $b=24$, $a=6$이 $\\overline{\\mathrm{MN}}=15$, $\\overline{\\mathrm{PQ}}=9$, $\\overline{\\mathrm{MP}}=12$, 최대공약수 $6$을 모두 만족함을 확인하면 $2$점이다.",
            partial:
              "[$1$점] 조건 일부만 확인하거나 $\\overline{\\mathrm{PQ}}$, $\\overline{\\mathrm{MP}}$의 값을 잘못 계산하면 $1$점이다.",
            alternative:
              "각 조건 (가)부터 (라)까지 순서대로 대입하여 표로 정리하는 방식도 인정한다.",
            error:
              "최대공약수 조건을 $\\overline{\\mathrm{MN}}$과 비교하여 확인하거나, $a<b$ 확인을 빠뜨리는 경우이다.",
          },
        ],
      },
      {
        values: [24, 5, 8],
        answer: ["40"],
        branch: "조건을 만족하는 경우 1가지",
        steps: [
          "$\\overline{\\mathrm{MN}}$은 $\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{BC}}$와 평행하다. $\\triangle \\mathrm{ABC}$에서 $\\mathrm{M}$이 $\\overline{\\mathrm{AB}}$의 중점이고 $\\overline{\\mathrm{MP}}\\parallel\\overline{\\mathrm{BC}}$이므로 $\\mathrm{P}$는 $\\overline{\\mathrm{AC}}$의 중점이고, 중점연결정리에 의해 $\\overline{\\mathrm{MP}}=\\dfrac{1}{2}\\overline{\\mathrm{BC}}$이다. 같은 방법으로 $\\triangle \\mathrm{ABD}$에서 $\\overline{\\mathrm{MQ}}=\\dfrac{1}{2}\\overline{\\mathrm{AD}}$이다.",
          "$\\overline{\\mathrm{AD}}=a$ cm, $\\overline{\\mathrm{BC}}=b$ cm라 하면 $a<b$이므로 $\\overline{\\mathrm{MQ}}$가 $\\overline{\\mathrm{MP}}$보다 짧아 점 $\\mathrm{Q}$는 $\\mathrm{M}$과 $\\mathrm{P}$ 사이에 있다. 따라서 $\\overline{\\mathrm{PQ}}=\\overline{\\mathrm{MP}}-\\overline{\\mathrm{MQ}}=\\dfrac{b-a}{2}$ cm이다. 또 $\\overline{\\mathrm{MN}}$은 사다리꼴의 두 변 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{DC}}$의 중점을 잇는 선분이므로 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$이다.",
          "조건 (가)에서 $a+b=48$이다. 조건 (나)에서 $\\dfrac{b-a}{2}\\geq 5$이므로 $b-a\\geq 10$이다. $a=48-b$를 대입하면 $2b\\geq 58$이므로 $b\\geq 29$이다. $a$가 자연수이므로 $b\\leq 47$이다. 따라서 $b$는 $29$ 이상 $47$ 이하의 자연수이다. 등호가 포함되므로 $b=29$도 범위에 속한다.",
          "조건 (라)에서 $a$와 $b$의 최대공약수가 $8$이므로 $b$는 $8$의 배수이다. $29$ 이상 $47$ 이하인 $8$의 배수는 $32$, $40$뿐이다. $b=32$이면 $a=16$이고 최대공약수가 $16$이므로 조건 (라)에 맞지 않아 탈락한다. $b=40$이면 $a=8$이고 최대공약수가 $8$이므로 남는다. 나머지 $b$ 값은 $8$의 배수가 아니므로 모두 탈락한다.",
          "검산한다. $a=8$, $b=40$이면 $a<b$이고 $\\overline{\\mathrm{MN}}=\\dfrac{8+40}{2}=24$ cm이다. $\\overline{\\mathrm{MP}}=20$ cm로 자연수이고 $\\overline{\\mathrm{PQ}}=\\dfrac{40-8}{2}=16$ cm로 $5$ cm 이상이다. 최대공약수도 $8$이다. 따라서 $\\overline{\\mathrm{BC}}$의 길이가 될 수 있는 값은 $40$ cm뿐이다.",
        ],
        methods: [
          {
            full: "[$2$점] 중점연결정리로 $\\overline{\\mathrm{MP}}=\\dfrac{b}{2}$, $\\overline{\\mathrm{MQ}}=\\dfrac{a}{2}$, $\\overline{\\mathrm{PQ}}=\\dfrac{b-a}{2}$, $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 근거와 함께 쓰고 $a+b=48$, $b-a\\geq 10$을 얻는다.",
            partial:
              "[$1$점] 관계식 일부만 옳게 쓰거나, 점 $\\mathrm{P}$, $\\mathrm{Q}$가 중점인 이유 또는 $\\mathrm{Q}$가 $\\mathrm{M}$, $\\mathrm{P}$ 사이에 있다는 설명이 빠진다.",
            alternative:
              "사다리꼴의 중점연결 성질 $\\overline{\\mathrm{MN}}=\\dfrac{a+b}{2}$를 쓰고, $\\overline{\\mathrm{PQ}}$를 $\\overline{\\mathrm{MN}}-\\overline{\\mathrm{MQ}}-\\overline{\\mathrm{PN}}$으로 구해도 인정한다.",
            error:
              "$\\overline{\\mathrm{PQ}}=\\dfrac{a+b}{2}$ 또는 $\\overline{\\mathrm{MP}}=\\dfrac{a}{2}$로 쓰거나 $b-a\\geq 10$ 대신 $b-a>10$으로 써서 $b=29$ 경계를 잘못 다룬다.",
          },
          {
            full: "[$2$점] $29\\leq b\\leq 47$과 $b$가 $8$의 배수임을 이용해 후보 $32$, $40$을 모두 찾고, $32$는 $a=16$이어서 최대공약수가 $16$이므로 탈락시키며 $40$이 남음을 쓴다.",
            partial:
              "[$1$점] 후보 $32$, $40$ 중 하나를 빠뜨리거나, $32$가 탈락하는 이유를 구체적인 값 없이 서술한다.",
            alternative:
              "$b$를 $a$의 식으로 보고 $a=8k$ 꼴로 두어 $a<19$인 $a=8$, $16$을 조사해도 인정한다.",
            error:
              "$b$를 짝수라고만 보고 조건 (다)만 적용하거나, 최대공약수가 $8$인 조건을 '$8$의 배수'로만 처리해 $b=32$를 남긴다.",
          },
          {
            full: "[$2$점] $a=8$, $b=40$에서 $\\overline{\\mathrm{MN}}=24$ cm, $\\overline{\\mathrm{MP}}=20$ cm, $\\overline{\\mathrm{PQ}}=16$ cm, 최대공약수 $8$로 네 조건을 모두 검산한다.",
            partial:
              "[$1$점] 검산 항목 중 일부만 확인하거나 계산 하나가 틀린다.",
            alternative:
              "조건 (가)부터 (라)까지 각각 대응하는 값을 표로 정리해도 인정한다.",
            error:
              "조건 (나)의 $\\overline{\\mathrm{PQ}}$를 $\\dfrac{a+b}{2}$로 확인하거나 최대공약수 확인을 생략한다.",
          },
        ],
      },
    ],
  },
];

export const m207part1ExtraWave5ReviewedFormulaFamilies = definitions.map(
  createBoundedFormulaFamily,
);
