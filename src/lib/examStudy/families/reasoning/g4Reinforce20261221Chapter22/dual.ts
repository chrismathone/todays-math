import {
  angleBoundary,
  angleKind,
  angleParts,
  angleSum,
  d,
  ds,
  family,
  isosceles,
  maxAngle,
  missingAngle,
  mm,
  n,
  proof,
  range,
  requireCondition,
  response,
  rightTriangle,
  sameBase,
  scored,
  unit,
} from "./shared";

const names = ["가", "나", "다", "라"];
const labels = (items: readonly number[]) =>
  items.map((i) => names[i]).join(", ");

export const dualFamilies = [
  family({
    key: "right-corner-leg-repair",
    lesson: 5,
    difficulty: "심화하",
    title: "직각을 유지하며 길이표를 맞추는 틀",
    insight:
      "각의 분류는 연결 부품에서 고정됨을 이해하고, 서로 다른 단위로 기록된 두 변을 같게 만드는 길이를 찾는다.",
    prerequisites: [unit, isosceles, rightTriangle],
    prompt:
      "삼각형 틀을 만들 때 막대 두 개를 직각 연결 부품에 꽂았다. 한 막대는 $@\\,\\mathrm{cm}$, 다른 막대는 $@\\,\\mathrm{mm}$이다. 세 번째 막대의 정확한 길이는 몰라도, 두 막대보다 더 길다는 사실은 확인했다. 직각은 그대로 두고 더 긴 쪽 막대를 잘라 길이가 같은 두 변을 만들려 한다. 처음 틀을 각의 크기와 변의 길이로 각각 분류하고, 얼마나 잘라야 새 틀이 직각이등변삼각형이 되는지 밀리미터로 구하시오. 자른 뒤에는 다시 세 번째 변을 맞추며 세 번째 변이 여전히 가장 길다.",
    editions: [
      [5, 58],
      [6, 47],
      [7, 82],
      [9, 71],
    ],
    explain([centi, b]) {
      const a = centi * 10;
      const diff = Math.abs(a - b);
      return response(
        `처음 직각삼각형, 같은 길이의 변 없음, ${mm(diff)} 절단`,
        scored(
          `직각 연결 부품이 만드는 각은 ${d(90)}이므로 처음 틀은 직각삼각형이다.`,
          "꽂은 두 변 사이에 직각이 있다는 것을 확인했다.",
          "두 남은 각을 합하면 $90^\\circ$라 각각 예각이라고 설명해도 된다.",
          "변의 길이 차로 직각 유무를 판단했다.",
        ),
        scored(
          `두 막대의 길이를 밀리미터로 맞추면 ${mm(a)}와 ${mm(b)}이다. 길이가 서로 다르고 세 번째 변은 두 변보다 길므로 같은 길이의 변은 없다.`,
          "두 막대를 같은 단위로 표현했다.",
          "두 길이를 모두 센티미터로 표현해도 된다.",
          "두 막대 기록의 숫자만 보고 길이를 비교했다.",
        ),
        scored(
          `더 긴 ${mm(Math.max(a, b))} 막대를 짧은 ${mm(Math.min(a, b))} 막대와 같게 하려면 ${mm(diff)}를 자른다. 새 모양은 직각을 그대로 가지면서 같은 길이의 두 변이 있으므로 직각이등변삼각형이다.`,
          "직각에 닿는 두 변의 길이 차를 구했다.",
          "자른 뒤 두 막대의 길이를 다시 비교하고 두 이름을 하나씩 설명해도 된다.",
          "가장 긴 세 번째 변만 잘라 같은 변을 만들려고 했다.",
        ),
      );
    },
    check([centi, b]) {
      const a = 10 * centi,
        diff = Math.max(a, b) - Math.min(a, b);
      return proof(
        `처음 직각삼각형, 같은 길이의 변 없음, ${mm(diff)} 절단`,
        d(90),
        [mm(a), mm(b)],
        [mm(diff), "직각이등변삼각형"],
      );
    },
  }),
  family({
    key: "angle-stop-window",
    lesson: 5,
    difficulty: "심화하",
    title: "부채 눈금으로 다르게 보이는 이등변 틀",
    insight:
      "크기가 같은 두 변과 마주 보는 각은 직각에 이르지 못함을 확인하여 두 기준의 이름을 독립적으로 정한다.",
    prerequisites: [isosceles, sameBase, angleParts, maxAngle],
    prompt:
      "길이가 같은 두 막대를 한 끝에서 이어 삼각형 틀을 만들었다. 그 다음에 단 세 번째 막대는 앞의 두 막대와 길이가 다르다. 같은 두 막대가 만나는 자리에서 한 막대의 방향에 $@^\\circ$ 표시가 있고 다른 막대의 방향에 $@^\\circ$ 표시가 있다. 두 방향 사이의 각 크기는 눈금 표시 차와 같다. 표시 차를 구하고 이 틀을 변의 길이와 각의 크기에 따라 각각 분류하시오.",
    editions: [
      [12, 90],
      [16, 106],
      [21, 117],
      [31, 115],
    ],
    explain([start, end]) {
      const hinge = end - start;
      const base = (180 - hinge) / 2;
      const k = angleKind(Math.max(hinge, base));
      return response(
        `표시 차 ${d(hinge)}, 이등변삼각형이자 ${k}`,
        scored(
          `연결한 두 변의 길이가 서로 같고 나머지 한 변은 다르므로 변의 길이로 분류하면 이등변삼각형이다. 나머지 한 변이 같지 않아 정삼각형에는 속하지 않는다.`,
          "길이가 같은 두 변을 짚었다.",
          "변 세 개의 같고 다른 관계를 먼저 적어도 된다.",
          "같은 변이 두 개 있다는 이유로 정삼각형 이름을 붙였다.",
        ),
        scored(
          `눈금 ${d(end)}에서 ${d(start)}를 빼면 같은 두 막대가 만나는 각은 ${d(hinge)}이다. 이 값은 각의 크기 분류에서 연결 부분에 사용할 실제 각도이다.`,
          "크게 표시된 눈금과 작게 표시된 눈금을 구별했다.",
          "작은 눈금부터 큰 눈금까지 눈금 차를 세어도 된다.",
          "막대가 향하는 두 눈금을 더했다.",
        ),
        scored(
          `나머지 두 각은 크기가 같아 ${d(180 - hinge)}를 반으로 나눈 ${d(base)}씩이고 두 각 모두 예각이다. 그러므로 ${d(hinge)}인 연결 각을 직각과 비교하여 ${k}으로 분류한다.`,
          "밑각이 둘 다 예각임을 확인했다.",
          "세 각 가운데 가장 큰 각을 찾아 직각과 견주어도 된다.",
          "같은 두 변이 있으면 직각이 반드시 있다고 생각했다.",
        ),
      );
    },
    check([start, end]) {
      const tip = end - start,
        base = (180 - tip) / 2;
      requireCondition(tip > 0 && tip < 180 && tip !== 60);
      const k = angleKind(Math.max(tip, base));
      return proof(
        `표시 차 ${d(tip)}, 이등변삼각형이자 ${k}`,
        "이등변삼각형",
        [d(start), d(end), d(tip)],
        [d(base), k],
      );
    },
  }),
  family({
    key: "hinge-production-filter",
    lesson: 5,
    difficulty: "심화중",
    title: "길이 검사와 각도 검사를 함께 통과하는 시제품",
    insight:
      "두 기준으로 합격한 후보의 집합을 각각 판정하고 두 검사에 모두 합격한 후보만 분류표에 올린다.",
    prerequisites: [isosceles, maxAngle, angleBoundary],
    prompt:
      "삼각형 시제품 가, 나, 다, 라에는 모두 $@\\,\\mathrm{mm}$ 막대를 하나씩 썼다. 그 막대 옆에서 연결한 막대는 가, 나, 다, 라 순서로 $@\\,\\mathrm{mm}$, $@\\,\\mathrm{mm}$, $@\\,\\mathrm{mm}$, $@\\,\\mathrm{mm}$이며 나머지 변은 연결한 두 막대보다 길다. 두 막대 사이의 각은 같은 순서로 $@^\\circ$, $@^\\circ$, $@^\\circ$, $@^\\circ$이다. 두 길이가 같으면서 둔각삼각형인 시제품의 이름과 둔각의 크기를 모두 쓰시오.",
    editions: [
      [50, 50, 53, 50, 54, 103, 116, 90, 90],
      [55, 58, 55, 55, 59, 112, 90, 109, 90],
      [64, 64, 68, 69, 64, 106, 117, 90, 123],
      [70, 75, 70, 74, 70, 90, 118, 124, 90],
    ],
    explain([fixed, b, c, e, f, h, i, j, k]) {
      const legs = [b, c, e, f],
        tips = [h, i, j, k];
      const bySide = range(0, 3).filter((at) => legs[at] === fixed);
      const byAngle = range(0, 3).filter((at) => tips[at] > 90);
      const found = bySide.filter((at) => byAngle.includes(at));
      const result = found
        .map((at) => `${names[at]} ${d(tips[at])}`)
        .join(", ");
      return response(
        result,
        scored(
          `세 번째 변은 나머지 두 변보다 항상 길다. 따라서 ${mm(fixed)}인 막대와 옆에 붙인 막대가 같은 시제품 ${labels(bySide)}에서만 길이가 같은 두 변이 생긴다.`,
          "세 번째 변은 길이가 같은 한 쌍에 들어갈 수 없음을 확인했다.",
          "각 시제품의 더 짧은 두 변의 길이를 한 줄씩 비교해도 된다.",
          "세 번째 변이 길다는 이유로 이등변삼각형이 없다고 했다.",
        ),
        scored(
          `두 막대 사이의 각은 모두 직각 이상이다. 나머지 두 각의 합은 $90^\\circ$ 이하라 두 각에서 둔각이 나올 수 없다. 두 막대 사이 각이 $90^\\circ$보다 큰 ${labels(byAngle)}만 둔각삼각형이다.`,
          "두 막대 사이에 둔각이 있는 시제품을 일부 찾았다.",
          "세 각의 합을 이용해 두 막대 사이의 각이 시제품마다 가장 큼을 확인해도 된다.",
          "직각 연결도 둔각에 넣었다.",
        ),
        scored(
          `길이 검사와 각 검사에서 모두 남은 시제품은 ${result}이다. 나머지는 길이가 같은 두 변이 없거나 두 막대 사이의 각이 직각이다.`,
          "한 가지 시제품에서 두 기준을 모두 확인했다.",
          "두 검사에 해당하는 표시를 하여 표시가 둘 다 있는 시제품을 찾아도 된다.",
          "두 검사 중 하나만 맞아도 답으로 골랐다.",
        ),
      );
    },
    check([fixed, b, c, e, f, h, i, j, k]) {
      const rows = [
        [b, h],
        [c, i],
        [e, j],
        [f, k],
      ];
      const side = rows.flatMap(([v], at) => (v === fixed ? [at] : []));
      const ang = rows.flatMap(([, v], at) => (v > 90 ? [at] : []));
      const result = rows
        .flatMap(([v, t], at) =>
          v === fixed && t > 90 ? [`${names[at]} ${d(t)}`] : [],
        )
        .join(", ");
      return proof(result, labels(side), labels(ang), result);
    },
  }),
  family({
    key: "same-base-catalog",
    lesson: 5,
    difficulty: "심화중",
    title: "한 밑각이 같은 틀과 직각 틀의 공통 표시",
    insight:
      "두 밑각의 동일성을 이용해 정해진 규격마다 꼭지각의 분류가 언제 바뀌는지 찾고, 길이와 각 기준을 구분해 규격을 센다.",
    prerequisites: [sameBase, angleSum, maxAngle],
    prompt:
      "같은 길이의 두 변을 가진 삼각형 틀을 한 밑각의 크기가 $@^\\circ$ 이상 $@^\\circ$ 이하인 자연수 도마다 한 개씩 만든다. 밑각은 길이가 같은 두 변과 마주 보는 각이다. 이 중 직각이등변삼각형을 만드는 밑각의 크기와, 이등변삼각형이면서 둔각삼각형인 틀의 개수를 구하시오. 두 기준에서 어떤 성질을 썼는지 설명하시오.",
    editions: [
      [39, 49],
      [36, 51],
      [42, 54],
      [31, 47],
    ],
    explain([lo, hi]) {
      const count = 45 - lo;
      return response(
        `직각이등변인 틀의 밑각 ${d(45)}, 둔각인 틀 ${n(count)}개`,
        scored(
          `모든 틀에는 길이가 같은 두 변이 있으므로 변의 길이 기준으로는 이등변삼각형이다. 두 밑각은 서로 같고, 하나가 $90^\\circ$이면 두 각의 합만 $180^\\circ$가 되어 삼각형이 되지 않으므로 직각이나 둔각은 밑각에 올 수 없다.`,
          "두 밑각이 같은 크기임을 설명했다.",
          "밑각이 $90^\\circ$보다 작다는 사실을 도안 범위에서 직접 확인해도 된다.",
          "길이가 같은 변 자체가 직각을 만든다고 생각했다.",
        ),
        scored(
          `꼭지각이 직각이면 두 밑각의 합은 ${d(90)}이다. 그 절반인 ${d(45)}가 직각이등변삼각형의 한 밑각이다. ${d(lo)}와 ${d(hi)} 사이에 있으므로 그 밑각을 가진 틀을 실제로 만들 수 있다.`,
          "꼭지각이 직각일 때 두 밑각의 합을 구했다.",
          "밑각 $45^\\circ$ 두 개와 꼭지각 $90^\\circ$를 더해 확인해도 된다.",
          "직각이등변삼각형의 한 밑각을 $90^\\circ$라고 했다.",
        ),
        scored(
          `한 밑각이 ${d(45)}보다 작으면 두 밑각의 합이 $90^\\circ$보다 작아 꼭지각은 $90^\\circ$보다 크다. 따라서 ${d(lo)} 이상 ${d(44)} 이하가 둔각삼각형 겸 이등변삼각형이고, 한 눈금에 한 틀이므로 ${n(count)}개이다.`,
          "꼭지각이 둔각이 되는 쪽의 범위를 정했다.",
          "밑각 눈금마다 꼭지각을 계산하여 직각보다 큰 것만 세어도 된다.",
          "밑각이 클수록 꼭지각도 커진다고 판단했다.",
        ),
      );
    },
    check([lo, hi]) {
      const rows = range(lo, hi).map((v) => [v, 180 - v - v]);
      const right = rows.filter(([, v]) => v === 90);
      const obtuse = rows.filter(([, v]) => v > 90);
      requireCondition(right.length === 1 && obtuse.length > 0);
      return proof(
        `직각이등변인 틀의 밑각 ${d(right[0][0])}, 둔각인 틀 ${n(obtuse.length)}개`,
        "길이가 같은 두 변",
        [d(90), d(right[0][0])],
        [d(lo), d(44), n(obtuse.length)],
      );
    },
  }),
  family({
    key: "restore-angle-and-side-records",
    lesson: 5,
    difficulty: "심화상",
    title: "별도로 보관한 각도표를 세 틀에 되돌리기",
    insight:
      "각도표 셋의 각 분류를 먼저 정하고, 고정된 직각 정보와 같은 두 변의 맞은편 위치로 남은 배치를 유일하게 정한다.",
    prerequisites: [sameBase, maxAngle, missingAngle],
    geometryPoints: "ABC",
    prompt:
      "삼각형 틀 가, 나, 다에 각각 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$를 표시했다. 가는 $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{CA}}$만 서로 길이가 같고, 나는 $\\overline{\\mathrm{CA}}$와 $\\overline{\\mathrm{AB}}$만 서로 길이가 같다. 다는 $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{AB}}$만 서로 길이가 같고 $\\angle\\mathrm{B}$는 직각이다. $\\angle\\mathrm{A}$와 $\\angle\\mathrm{B}$를 순서대로 적은 표가 섞였다. 첫 표에는 $@^\\circ$, $@^\\circ$, 둘째 표에는 $@^\\circ$, $@^\\circ$, 셋째 표에는 $@^\\circ$, $@^\\circ$가 적혀 있다. 가, 나, 다의 각도표를 찾아 각 틀을 변의 길이와 각의 크기에 따라 각각 분류하시오.",
    editions: [
      [52, 52, 74, 53, 45, 90],
      [45, 90, 39, 39, 96, 42],
      [88, 46, 45, 90, 47, 47],
      [54, 63, 38, 38, 45, 90],
    ],
    explain([a, b, c, e, f, g]) {
      const rows = [
        [a, b, 180 - a - b],
        [c, e, 180 - c - e],
        [f, g, 180 - f - g],
      ];
      const order = rows.findIndex((r) => r[0] === r[1]);
      const mids = rows.findIndex((r) => r[1] === r[2]);
      const right = rows.findIndex((r) => r[1] === 90 && r[0] === r[2]);
      const indexes = [order, mids, right];
      const kinds = indexes.map((i) => angleKind(Math.max(...rows[i])));
      const answer =
        indexes
          .map((i, x) => `${names[x]} ${n(i + 1)}번 표 ${kinds[x]}`)
          .join(", ") + ", 모두 이등변삼각형";
      return response(
        answer,
        scored(
          `각 표에서 $180^\\circ$에 이르기까지 남은 각을 구하면 세 각은 첫 표 ${ds(rows[0])}, 둘째 표 ${ds(rows[1])}, 셋째 표 ${ds(rows[2])}이다.`,
          "각도표 한 곳의 마지막 각을 구했다.",
          "처음 두 각을 $180^\\circ$에서 차례로 빼서 확인해도 된다.",
          "지워진 각도 없이 기록된 두 각의 크기만 사용했다.",
        ),
        scored(
          `가, 나, 다에는 모두 길이가 같은 변이 두 개 있으므로 이등변삼각형이다. 같은 변과 마주 보는 각이 같으므로 가는 처음 두 각이 같은 ${n(order + 1)}번 표, 나는 뒤쪽 두 각이 같은 ${n(mids + 1)}번 표이다. 다는 가운데 각이 직각이고 양쪽 각이 같은 ${n(right + 1)}번 표이다.`,
          "같은 위치의 두 각을 이용해 한 각도표를 맞췄다.",
          "각 표에서 같은 각의 자리를 표시한 후 가, 나, 다의 맞은편 변의 표시와 대조해도 된다.",
          "같은 각이 어느 자리에 있는지 구별하지 않았다.",
        ),
        scored(
          `각 표에서 가장 큰 각을 비교하면 가는 ${d(Math.max(...rows[order]))}로 ${kinds[0]}, 나는 ${d(Math.max(...rows[mids]))}로 ${kinds[1]}, 다는 ${d(90)}로 ${kinds[2]}이다. 각 표의 같은 두 각 위치가 서로 다르므로 다른 배치는 맞지 않는다.`,
          "한 각도표에서 가장 큰 각을 찾아 그 삼각형을 분류했다.",
          "세 표의 $90^\\circ$ 이상인 각 유무를 표로 적어도 된다.",
          "길이 분류가 모두 이등변삼각형이라는 이유로 각 분류도 같다고 했다.",
        ),
      );
    },
    check([a, b, c, e, f, g]) {
      const rows = [
        [a, b],
        [c, e],
        [f, g],
      ].map(([x, y]) => [x, y, 180 - x - y]);
      const assigned = [
        rows.findIndex(([x, y]) => x === y),
        rows.findIndex(([, y, z]) => y === z),
        rows.findIndex(([x, y, z]) => y === 90 && x === z),
      ];
      requireCondition(
        new Set(assigned).size === 3 && assigned.every((x) => x >= 0),
      );
      const kinds = assigned.map((i) => angleKind(Math.max(...rows[i])));
      return proof(
        assigned
          .map((i, x) => `${names[x]} ${n(i + 1)}번 표 ${kinds[x]}`)
          .join(", ") + ", 모두 이등변삼각형",
        rows.map(ds),
        assigned.map((i) => n(i + 1) + "번 표"),
        kinds,
      );
    },
  }),
  family({
    key: "paired-orders-cost",
    lesson: 5,
    difficulty: "심화상",
    title: "두 분류의 주문에 쓸 수 있는 가장 싼 제작비",
    insight:
      "자격을 두 기준으로 따진 뒤 같은 금형을 함께 쓸 수 없다는 제약에서 전체 비용의 최솟값을 비교한다.",
    prerequisites: [isosceles, maxAngle, angleBoundary],
    prompt:
      "삼각형 작업대 네 개 중 가, 나 작업대는 서로 같은 길이의 막대 두 개를 끼우고, 다, 라 작업대도 서로 같은 길이의 막대 두 개를 끼운다. 세 번째 변은 모든 작업대에서 같은 두 변보다 길다. 가 작업대는 끼운 두 변 사이의 각을 $90^\\circ$ 또는 $@^\\circ$로 만들 수 있고, 나 작업대는 $90^\\circ$로만 만들 수 있으며, 다 작업대는 $@^\\circ$로만, 라 작업대는 $@^\\circ$로만 만들 수 있다. 작업대 가, 나, 다, 라에서 삼각형 한 개를 만드는 비용은 각각 $@$원, $@$원, $@$원, $@$원이다. 직각이등변삼각형 하나와 둔각이등변삼각형 하나를 서로 다른 작업대에서 만들 때 비용 합이 가장 작은 작업대의 짝과 그 비용을 구하시오.",
    editions: [
      [108, 112, 117, 30, 56, 40, 53],
      [116, 124, 102, 35, 42, 57, 49],
      [101, 117, 125, 44, 59, 51, 53],
      [120, 103, 111, 48, 57, 66, 54],
    ],
    explain([a, b, c, qa, qb, qc, qd]) {
      const onlyDull = qc < qd ? "다" : "라";
      const dullCost = Math.min(qc, qd);
      const choices = [qa + dullCost, qb + qa, qb + dullCost];
      const best = Math.min(...choices);
      const winner =
        best === choices[0]
          ? `직각 가, 둔각 ${onlyDull}`
          : best === choices[1]
            ? "직각 나, 둔각 가"
            : `직각 나, 둔각 ${onlyDull}`;
      return response(
        `${winner}, ${n(best)}원`,
        scored(
          `모든 작업대는 같은 길이의 두 변을 만들므로 길이 기준은 이등변삼각형이다. 선택하는 연결 각이 $90^\\circ$이면 직각, $90^\\circ$보다 크면 둔각삼각형이 된다. 그래서 직각 주문은 가 또는 나, 둔각 주문은 연결 각을 ${d(a)}, ${d(b)}, ${d(c)}로 만들 수 있는 가, 다, 라에서 할 수 있다.`,
          "직각과 둔각 중 한 가지 주문이 가능한 작업대를 찾았다.",
          "작업대별로 선택할 수 있는 두 기준의 이름을 표에 써도 된다.",
          "가는 직각을 만들 수 있으므로 둔각 주문에는 쓸 수 없다고 했다.",
        ),
        scored(
          `직각에 가를 쓰면 나머지 둔각 주문은 다와 라 중 더 싼 ${onlyDull}에서 하며 비용 합은 ${n(choices[0])}원이다. 직각에 나를 쓰면 둔각 주문을 가에서 하거나 더 싼 ${onlyDull}에서 할 수 있고 합은 각각 ${n(choices[1])}원, ${n(choices[2])}원이다.`,
          "서로 다른 작업대를 쓰는 짝 하나의 비용을 구했다.",
          "서로 다른 작업대를 쓰는 모든 짝의 비용을 계산해도 된다.",
          "두 주문 모두 같은 작업대에 배정했다.",
        ),
        scored(
          `두 주문을 서로 다른 작업대에 배정한 비용을 비교하면 ${n(best)}원이 가장 작다. ${winner}로 하면 그 값을 만들 수 있다.`,
          "가장 작은 비용을 찾았다.",
          "직각 작업대를 고정한 경우마다 가장 싼 둔각 작업대를 선택하고 두 최솟값을 비교해도 된다.",
          "한 주문의 비용만 보고 전체 비용이 가장 작다고 했다.",
        ),
      );
    },
    check([a, b, c, qa, qb, qc, qd]) {
      const angles = [[90, a], [90], [b], [c]],
        prices = [qa, qb, qc, qd];
      const all = range(0, 3).flatMap((i) =>
        range(0, 3).flatMap((j) =>
          i !== j && angles[i].includes(90) && angles[j].some((v) => v > 90)
            ? [{ i, j, cost: prices[i] + prices[j] }]
            : [],
        ),
      );
      const best = Math.min(...all.map((r) => r.cost));
      const winners = all.filter((r) => r.cost === best);
      requireCondition(winners.length === 1);
      const [{ i, j }] = winners;
      return proof(
        `직각 ${names[i]}, 둔각 ${names[j]}, ${n(best)}원`,
        [d(a), d(b), d(c)],
        [n(qa + Math.min(qc, qd)), n(qb + qa), n(qb + Math.min(qc, qd))],
        [n(best), `직각 ${names[i]}, 둔각 ${names[j]}`],
      );
    },
  }),
];
