import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원주각";

export const maximalTriangleAreasByViewingAngle = m3({
  code: "m3-inscribed-two-viewing-angles-maximal-areas",
  section,
  difficulty: "심화상",
  geometryPoints: "ABHOP",
  title: "두 원주각에서 삼각형이 만들 수 있는 최대 넓이",
  insight:
    "원주각의 두 조건을 서로 다른 호의 위치로 해석하고, 각 호에서 가능한 높이의 최댓값이 달라지는 이유를 밝힌다.",
  content: m`반지름이 $10$인 원 위의 두 점 $\mathrm{A},\mathrm{B}$와 길이가 $10\sqrt{2}$인 현 $\overline{\mathrm{AB}}$가 있다. 원 위의 다른 점 $\mathrm{P}$를 택하여 삼각형 $\mathrm{ABP}$를 만든다. $\angle\mathrm{APB}=45^{\circ}$인 경우와 $\angle\mathrm{APB}=135^{\circ}$인 경우 각각 삼각형의 넓이의 최댓값을 구하고, 그때 $\mathrm{P}$가 놓이는 곳을 설명하시오.`,
  expected: m`$45^{\circ}$에서는 긴 호의 중점에서 최대 $50\sqrt{2}+50$, $135^{\circ}$에서는 짧은 호의 중점에서 최대 $50\sqrt{2}-50$이다.`,
  steps: [
    m`원의 중심을 $\mathrm{O}$라 하면 $\overline{\mathrm{OA}}^2+\overline{\mathrm{OB}}^2=100+100=200=\overline{\mathrm{AB}}^2$이므로 $\angle\mathrm{AOB}=90^{\circ}$이다. 짧은 호의 중심각은 $90^{\circ}$, 긴 호의 중심각은 $270^{\circ}$이다.`,
    m`원주각이 보는 호에는 꼭짓점이 들어 있지 않다. 따라서 $\angle\mathrm{APB}=45^{\circ}$이면 $\mathrm{P}$는 긴 호 안에 있고, $135^{\circ}$이면 짧은 호 안에 있다. 각 경우에 밑변은 동일한 현이므로 넓이의 변화는 현까지의 높이로 결정된다.`,
    m`현의 중점을 $\mathrm{H}$라 하면 반현의 길이는 $5\sqrt{2}$이다. 따라서 $\overline{\mathrm{OH}}=\sqrt{100-50}=5\sqrt{2}$이다. $\mathrm{O}$는 긴 호와 같은 쪽이고, 중심에서 현과 평행한 방향으로 옮겨도 현까지의 수직거리는 그대로이다.`,
    m`원 위의 점에서 중심을 지나는 현의 평행선까지의 수직거리는 반지름 $10$을 넘지 못한다. 등호는 현에 수직인 지름의 두 끝에서만 성립한다. 긴 호 쪽 끝은 현에서 가장 멀리 떨어져 높이가 $10+5\sqrt{2}$이고, 짧은 호 쪽 끝까지의 최대 높이는 $10-5\sqrt{2}$이다. 두 끝은 각각 그 호의 중점이다.`,
    m`넓이는 각각 $5\sqrt{2}(10+5\sqrt{2})=50\sqrt{2}+50$, $5\sqrt{2}(10-5\sqrt{2})=50\sqrt{2}-50$이다. 두 중점은 각도가 정해지는 호의 내부에 있어 두 최댓값을 모두 실제로 얻는다.`,
  ],
  methods: [
    mark(
      m`두 호의 중심각 $90^{\circ}$와 $270^{\circ}$를 구하고, 두 원주각에서 $\mathrm{P}$가 놓이는 호를 구별하며 $\overline{\mathrm{OH}}=\sqrt{100-50}=5\sqrt{2}$를 얻는다.`,
      "두 원주각에 대응하는 점의 위치 또는 현과 중심 사이의 거리를 바르게 구한다.",
      m`원주각 $45^{\circ}$가 보는 호의 중심각이 $90^{\circ}$라는 조건에서 먼저 시작한다.`,
      "원주각이 작을수록 관찰점이 짧은 호에 있어야 한다고 본다.",
    ),
    mark(
      m`각 호의 중점에서 높이가 각각 $10+5\sqrt{2}$, $10-5\sqrt{2}$로 가장 큼을 보이고 넓이 $50\sqrt{2}+50$, $50\sqrt{2}-50$을 구한다.`,
      "한쪽 호에서 높이가 가장 큰 위치나 최대 넓이 중 하나를 바르게 밝힌다.",
      "점에서 현까지의 거리를 현의 수직이등분선 위로 옮겨 반지름과 비교한다.",
      "두 호에서 모두 높이를 반지름과 같은 값으로 놓는다.",
    ),
  ],
  calculate(text) {
    const [r, coefficient, radical, acute, obtuse] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*길이가 \$(\d+)\\sqrt\{(\d+)\}\$.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}/u,
    );
    const half = coefficient / 2;
    const offsetSquared = r * r - half * half * radical;
    assert(
      offsetSquared === half * half * radical &&
        radical === 2 &&
        acute === 45 &&
        obtuse === 135,
    );
    // Compute the signed area from the two chord endpoints on y=0.
    // The circle's vertical coordinate ranges between d−r and d+r.
    const linear = r * half;
    const constant = offsetSquared;
    assert(r > Math.sqrt(offsetSquared));
    return {
      answer: m`$${acute}^{\circ}$에서는 긴 호의 중점에서 최대 $${linear}\sqrt{2}+${constant}$, $${obtuse}^{\circ}$에서는 짧은 호의 중점에서 최대 $${linear}\sqrt{2}-${constant}$이다.`,
      facts: [
        [
          m`${2 * acute}^{\circ}`,
          m`${2 * obtuse}^{\circ}`,
          m`\sqrt{${r * r}-${offsetSquared}}=${half}\sqrt{2}`,
        ],
        [
          m`${r}+${half}\sqrt{2}`,
          m`${r}-${half}\sqrt{2}`,
          m`${linear}\sqrt{2}+${constant}`,
          m`${linear}\sqrt{2}-${constant}`,
        ],
      ],
    };
  },
});

export const angleLociAndTwoPerpendiculars = m3({
  code: "m3-inscribed-two-loci-crossing-perpendiculars",
  section,
  difficulty: "심화상",
  geometryPoints: "ABHMP",
  title: "고정된 현을 서로 다른 각으로 보는 점을 두 직선에서 세기",
  insight:
    "같은 선분을 보는 두 각에 대응하는 원 둘을 먼저 찾고, 교점이 놓인 쪽으로 각의 크기와 개수를 구별한다.",
  content: m`선분 $\overline{\mathrm{AB}}$의 길이는 $12$이고 중점은 $\mathrm{M}$이다. 직선 $\overleftrightarrow{\mathrm{AB}}$ 위에 $\mathrm{A},\mathrm{B},\mathrm{H}$가 이 순서로 있고 $\overline{\mathrm{BH}}=3$이다. $\mathrm{M}$을 지나는 수직선과 $\mathrm{H}$를 지나는 수직선은 각각 $\overleftrightarrow{\mathrm{AB}}$에 수직이다. 각 수직선에서 $\angle\mathrm{APB}=30^{\circ}$가 되는 점 $\mathrm{P}$와 $\angle\mathrm{APB}=150^{\circ}$가 되는 점 $\mathrm{P}$의 개수를 각각 구하시오.`,
  expected: m`$\mathrm{M}$의 수직선에서는 $30^{\circ}$, $150^{\circ}$가 되는 점이 각각 $2$개이다. $\mathrm{H}$의 수직선에서는 각각 $4$개와 $0$개이다.`,
  steps: [
    m`조건에 맞는 점 $\mathrm{P}$가 있다면 세 점 $\mathrm{A},\mathrm{B},\mathrm{P}$를 지나는 원을 그릴 수 있다. 그 원에서 나타나는 원주각에 대응하는 호의 중심각은 $60^{\circ}$ 또는 $300^{\circ}$이다. 두 경우 모두 짧은 호의 중심각은 $60^{\circ}$이므로 중심과 $\mathrm{A},\mathrm{B}$가 만드는 삼각형은 정삼각형이다.`,
    m`따라서 반지름 $12$인 원 중 중심은 $\mathrm{M}$의 수직선 위에서 $\mathrm{M}$까지의 거리가 $6\sqrt{3}$인 양쪽 두 점뿐이다. 각 원에서는 중심과 같은 쪽에 있는 긴 호에서 $30^{\circ}$, 그 반대편의 짧은 호에서 $150^{\circ}$가 나온다.`,
    m`$\mathrm{M}$의 수직선은 각 원을 지름의 두 끝에서 만난다. 중심에서 $\overleftrightarrow{\mathrm{AB}}$까지 거리가 $6\sqrt{3}<12$이므로 각 원에서 두 교점은 직선의 반대쪽에 있다. 그중 하나가 긴 호, 하나가 짧은 호 위에 있다. 두 원의 공통점은 $\mathrm{A},\mathrm{B}$뿐이므로 이 네 점은 서로 다르다.`,
    m`$\mathrm{H}$의 수직선은 두 중심에서 각각 $\overline{\mathrm{MH}}=9$만큼 떨어져 있다. 반지름 $12$보다 거리가 작으므로 각 원에서 두 교점이 있고, 수직선에서 현의 반길이는 $\sqrt{12^2-9^2}=3\sqrt{7}$이다.`,
    m`$3\sqrt{7}<6\sqrt{3}$이므로 $\mathrm{H}$의 수직선에서 만나는 각 원의 두 교점은 모두 그 원의 중심과 같은 쪽에 놓인다. 따라서 $\mathrm{M}$의 수직선에서는 두 각이 각각 두 번 나오고, $\mathrm{H}$의 수직선에서는 $30^{\circ}$가 네 번 나오며 $150^{\circ}$는 나오지 않는다.`,
  ],
  methods: [
    mark(
      m`두 각이 같은 짧은 호의 중심각 $60^{\circ}$을 만들고, 반지름이 $12$이며 가능한 두 중심 거리 $6\sqrt{3}$을 구한다. $\mathrm{M}$의 수직선에서 각 원이 양쪽에서 한 번씩 만나는 이유를 설명한다.`,
      "두 각을 짧은 호의 중심각으로 바꾸거나 가능한 중심 두 곳을 구한다.",
      "두 원이 현에 대하여 대칭이라는 사실을 이용해 한쪽 원부터 세어도 된다.",
      m`각 $30^{\circ}$가 어디에서나 짧은 호 위의 점에서 나온다고 판단한다.`,
    ),
    mark(
      m`$\sqrt{12^2-9^2}=3\sqrt{7}$, $3\sqrt{7}<6\sqrt{3}$에서 $\mathrm{H}$의 수직선의 네 점이 모두 긴 호 위임을 구분하고 두 수직선의 답을 모두 구한다.`,
      "두 수직선 중 한 곳에서 교점의 개수와 각의 종류를 근거와 함께 밝힌다.",
      "높이의 제곱을 직접 비교해 교점이 현이 놓인 직선의 어느 쪽에 있는지 판정한다.",
      "수직선은 두 원과 항상 각 종류별로 같은 개수의 교점을 만든다고 본다.",
    ),
  ],
  calculate(text) {
    const [length, extra, small, large] = readNumbers(
      text,
      /길이는 \$(\d+)\$.*\\mathrm\{BH\}\}=(\d+)\$.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}/u,
    );
    assert(small === 30 && large === 150);
    const offset = length / 2 + extra;
    const centerY = (Math.sqrt(3) * length) / 2;
    const chordHalf = Math.sqrt(length * length - offset * offset);
    const counts = [0, offset].map((x) => {
      const vertical = Math.sqrt(length * length - x * x);
      const grades = [-centerY, centerY].flatMap((y) =>
        [y - vertical, y + vertical].map((pointHeight) =>
          pointHeight * y > 0 ? small : large,
        ),
      );
      return [small, large].map(
        (angle) => grades.filter((grade) => grade === angle).length,
      );
    });
    assert(
      0 < chordHalf && chordHalf < centerY && offset === 9 && length === 12,
    );
    return {
      answer: m`$\mathrm{M}$의 수직선에서는 $${small}^{\circ}$, $${large}^{\circ}$가 되는 점이 각각 $${counts[0][0]}$개이다. $\mathrm{H}$의 수직선에서는 각각 $${counts[1][0]}$개와 $${counts[1][1]}$개이다.`,
      facts: [
        [m`${2 * small}^{\circ}`, m`${length / 2}\sqrt{3}`],
        [
          m`\sqrt{${length}^2-${offset}^2}=3\sqrt{7}`,
          m`3\sqrt{7}<${length / 2}\sqrt{3}`,
        ],
      ],
    };
  },
});

export const cyclicPentagonRecordInterval = m3({
  code: "m3-inscribed-pentagon-record-feasibility-interval",
  section,
  difficulty: "심화상",
  geometryPoints: "ABCDE",
  title: "두 내각을 함께 고칠 수 있는 원에 내접한 오각형의 기록",
  insight:
    "연속한 호들의 합에서 새 각 기록에 해당하는 호의 변화를 찾고, 꼭짓점이 겹치지 않는 전체 범위를 증명한다.",
  content: m`한 원 위의 서로 다른 다섯 점이 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D},\mathrm{E}$ 순서로 놓여 있다. 이 순서로 이은 오각형의 내각을 $\mathrm{A}$부터 차례로 적은 기록이 $(105+t)^{\circ}$, $110^{\circ}$, $(95-t)^{\circ}$, $115^{\circ}$, $115^{\circ}$이다. 이 기록을 만족하는 배치를 그릴 수 있는 실수 $t$의 범위를 모두 구하시오. 범위의 양 끝에서 겹치게 되는 꼭짓점도 각각 쓰시오.`,
  expected: m`$-40<t<30$이다. $t=-40$에서는 $\mathrm{B},\mathrm{C}$가 겹치고, $t=30$에서는 $\mathrm{A},\mathrm{B}$가 겹친다.`,
  steps: [
    "서로 이웃한 꼭짓점 사이에서 다른 꼭짓점을 포함하지 않는 다섯 호의 중심각을 차례로 $a,b,c,d,e$도라 한다. 원주각이 보는 호는 자기 꼭짓점에 닿는 두 호를 뺀 나머지 호이므로, 각 꼭짓점에 닿는 두 호의 중심각의 합은 $360$에서 그 내각의 두 배를 뺀 값이다.",
    "따라서 다섯 식은 $e+a=150-2t$, $a+b=140$, $b+c=170+2t$, $c+d=130$, $d+e=130$이다. 마지막 두 식을 비교하면 $c=e$이다. 이를 첫 식에 대입하고 셋째 식과 비교하면 $b-a=20+4t$이다.",
    "이 식과 $a+b=140$을 이용하면 $a=60-2t$, $b=80+2t$이다. 나머지는 $c=90$, $d=40$, $e=90$으로 정해진다. 이 다섯 수의 합은 $360$이다.",
    "꼭짓점이 서로 다르고 주어진 순서로 놓이려면 각 호의 중심각이 양수여야 한다. 따라서 $60-2t>0$과 $80+2t>0$에서 $-40<t<30$이다. 이 범위에서는 양의 중심각을 한 원에서 차례로 표시하면 실제로 다섯 꼭짓점이 만들어지고, 위 다섯 식에 따라 기록에 적은 내각이 모두 나온다.",
    m`$t=-40$에서는 $b=0$이므로 $\mathrm{B},\mathrm{C}$가 겹치고, $t=30$에서는 $a=0$이므로 $\mathrm{A},\mathrm{B}$가 겹친다. 이 두 끝값은 서로 다른 점이라는 조건에 맞지 않는다.`,
  ],
  methods: [
    mark(
      "원주각과 그 꼭짓점에 닿는 두 호를 구별해 $e+a=150-2t$부터 다섯 식을 세우고, $a=60-2t$, $b=80+2t$를 구한다.",
      "두 호의 중심각의 합을 내각에서 구하여 식 두 개 이상을 바르게 세운다.",
      "꼭짓점 하나를 기준으로 다섯 호를 차례로 소거하여도 된다.",
      "원주각에 닿는 두 호의 중심각 합이 그 각의 두 배라고 본다.",
    ),
    mark(
      m`모든 호가 양수인 조건에서 $-40<t<30$을 찾고, $t=-40$에서 $b=0$, $t=30$에서 $a=0$으로 겹치는 두 쌍을 밝힌다.`,
      "범위 한쪽의 경계와 그때 겹치는 꼭짓점 또는 열린 범위만 맞힌다.",
      "복원한 다섯 호를 직접 원 위에 놓는 구성을 설명한다.",
      "길이가 영인 호를 허용하여 두 끝값을 범위에 넣는다.",
    ),
  ],
  calculate(text) {
    const [a, b, c, d, e] = readNumbers(
      text,
      /\$\((\d+)\+t\)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$\((\d+)-t\)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}/u,
    );
    // Express consecutive gaps as affine functions of the first gap,
    // then close the odd cycle. Repeat at t=0 and t=1 for exact slopes.
    const gapsAt = (t: number) => {
      const adjacent = [a + t, b, c - t, d, e].map((n) => 360 - 2 * n);
      const [p, q, r, s, u] = adjacent;
      const first = (p - u + s - r + q) / 2;
      const result = [first];
      for (const pair of [q, r, s, u]) result.push(pair - (result.at(-1) ?? 0));
      return result;
    };
    const gaps = gapsAt(0);
    const slopes = gapsAt(1).map((val, i) => val - gaps[i]);
    const low = -gaps[1] / slopes[1];
    const high = -gaps[0] / slopes[0];
    assert(slopes[0] < 0 && slopes[1] > 0 && low < high);
    assert(
      slopes.slice(2).every((slope) => slope === 0) &&
        gaps.every((gap) => gap > 0),
    );
    return {
      answer: m`$${low}<t<${high}$이다. $t=${low}$에서는 $\mathrm{B},\mathrm{C}$가 겹치고, $t=${high}$에서는 $\mathrm{A},\mathrm{B}$가 겹친다.`,
      facts: [
        [`a=${gaps[0]}${slopes[0]}t`, `b=${gaps[1]}+${slopes[1]}t`],
        [`${low}<t<${high}`, `t=${low}`, `t=${high}`],
      ],
    };
  },
});

export const pairedObserversForThreeChords = m3({
  code: "m3-inscribed-three-chords-complementary-observers",
  section,
  difficulty: "심화상",
  title: "세 현을 예각과 둔각으로 모두 볼 수 있는 관찰점 고르기",
  insight:
    "세 짧은 호에 속하는지를 함께 표시해, 모든 현에서 서로 다른 종류의 각을 보는 두 관찰점의 조합을 센다.",
  content:
    "원둘레를 같은 간격으로 $21$칸 나누어 시계 방향으로 $0$번부터 $20$번까지 표시점을 찍었다. 양 끝이 각각 $(0,9)$, $(7,16)$, $(14,2)$인 현 세 개를 그린다. 이 여섯 끝점을 제외한 표시점 중에서 관찰점을 고른다. 세 현 각각에 대하여 그 현을 예각으로 보는 관찰점도 있고 둔각으로 보는 관찰점도 있도록 하려면 최소 몇 점을 골라야 하는가를 설명하고, 그 최소 개수로 고르는 서로 다른 조합의 수를 구하시오.",
  expected:
    "관찰점은 최소 $2$개를 골라야 하고, 두 점을 고르는 조합은 $12$가지이다.",
  steps: [
    "세 현 모두 시계 방향으로 $9$칸 가는 호가 짧은 호이다. 어느 현이든 관찰점이 그 짧은 호에 놓이면 긴 호를 보므로 원주각이 둔각이고, 긴 호 위에 놓이면 그 반대로 예각이다. 따라서 한 관찰점에서 같은 현을 두 종류 각으로 볼 수는 없어 적어도 두 점이 필요하다.",
    "첫째, 둘째, 셋째 현을 정한 순서로 두고 각 관찰점이 속하는 짧은 호를 적는다. 끝점을 빼면 $1$번은 첫째와 셋째, $8$번은 첫째와 둘째, $15$번은 둘째와 셋째의 짧은 호에 속한다.",
    "나머지 허용 표시점에서 $3,4,5,6$번은 첫째에만, $10,11,12,13$번은 둘째에만, $17,18,19,20$번은 셋째에만 속한다. 이 목록들과 앞에서 확인한 세 표시점을 합하면 끝점을 뺀 $21-6=15$점을 모두 확인한 것이다.",
    "두 관찰점으로 조건을 만족하려면 모든 현에서 두 관찰점 중 정확히 하나가 짧은 호에 속해야 한다. 따라서 두 짧은 호에 속하는 점 하나를 고르면, 짝이 되는 점은 그 두 호에는 속하지 않고 남은 하나에만 속해야 한다. 예를 들어 $1$번을 고르면 둘째에만 속하는 네 점을 짝으로 고를 수 있다.",
    m`두 짧은 호에 속하는 점은 세 곳이고 어느 곳에서도 짝으로 고를 수 있는 점은 네 곳이다. 한 조합에는 두 짧은 호에 속하는 점이 하나뿐이라 서로 바꾸어 중복해서 세지 않는다. 따라서 실제로 두 점이면 충분하고 최소 조합의 수는 $3\cdot4=12$이다.`,
  ],
  methods: [
    mark(
      "짧은 호 위에서 둔각이 된다는 근거를 들어 $1$, $8$, $15$번의 두 호 소속과, 한 호에만 속하는 집단 $3,4,5,6$, $10,11,12,13$, $17,18,19,20$을 분류한다.",
      "짧은 호와 긴 호의 각 종류를 구분하고 관찰점 집단 중 일부를 바르게 찾는다.",
      "각 현을 예각으로 보는 점과 둔각으로 보는 점의 표를 만들어도 된다.",
      "현의 양 끝점을 관찰점의 후보에 포함한다.",
    ),
    mark(
      m`최소가 두 점인 이유와 각 호마다 두 관찰점의 소속이 반대여야 하는 이유를 설명해 $3\cdot4=12$가지를 빠짐없이 구한다.`,
      "두 점으로 조건을 만족하는 조합의 예를 보여 최소 개수를 맞힌다.",
      "허용된 모든 두 점의 조합을 중복 없이 검사해도 된다.",
      "조건을 만족하는 두 점의 순서를 바꾸어 두 번 센다.",
    ),
  ],
  calculate(text) {
    const [count, a, b, c, d, e, f] = readNumbers(
      text,
      /원둘레를 같은 간격으로 \$(\d+)\$칸.*\$\((\d+),(\d+)\)\$, \$\((\d+),(\d+)\)\$, \$\((\d+),(\d+)\)\$/u,
    );
    const chords = [
      [a, b],
      [c, d],
      [e, f],
    ];
    const signature = (i: number) =>
      chords.map(([x, y]) => (i - x + count) % count < (y - x + count) % count);
    assert(new Set(chords.flat()).size === 6);
    for (const [x, y] of chords) assert(2 * ((y - x + count) % count) < count);
    const points = Array.from({ length: count }, (_, i) => i)
      .filter((i) => !chords.flat().includes(i))
      .map((i) => ({ i, types: signature(i) }));
    let pairs = 0;
    for (const [u, point] of points.entries()) {
      for (const other of points.slice(u + 1)) {
        if (point.types.every((short, j) => short !== other.types[j])) pairs++;
      }
    }
    const singles = points.filter(
      ({ types }) => types.filter(Boolean).length === 1,
    );
    const groupSizes = chords.map(
      (_, j) => singles.filter(({ types }) => types[j]).length,
    );
    assert(pairs > 0 && groupSizes.every((n) => n === groupSizes[0]));
    return {
      answer: `관찰점은 최소 $2$개를 골라야 하고, 두 점을 고르는 조합은 $${pairs}$가지이다.`,
      facts: [
        chords.map((_, j) =>
          singles
            .filter(({ types }) => types[j])
            .map(({ i }) => i)
            .join(","),
        ),
        [m`${chords.length}\cdot${groupSizes[0]}=${pairs}`],
      ],
    };
  },
});
