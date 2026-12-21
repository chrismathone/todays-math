import {
  angleParts,
  angleSum,
  cm,
  d,
  divide,
  ds,
  family,
  mm,
  multiply,
  n,
  ns,
  proof,
  range,
  requireCondition,
  response,
  scored,
  subtractLengths,
} from "./shared";

export const equilateralFamilies = [
  family({
    key: "inlaid-outline",
    lesson: 3,
    difficulty: "심화하",
    title: "작은 정삼각형을 붙인 장식의 바깥 둘레",
    insight:
      "각 조각의 세 변이 모두 같은 길이임을 이용해 합한 뒤 맞붙은 한 구간의 두 복사본을 제거한다.",
    prerequisites: [subtractLengths],
    prompt:
      "한 변이 $@\\,\\mathrm{cm}$인 정삼각형 종이와 한 변이 $@\\,\\mathrm{cm}$인 정삼각형 종이가 있다. 작은 종이의 한 변 전체를 큰 종이의 한 변 가운데에 맞붙였다. 두 종이가 겹치지 않고 만나는 곳은 그 붙인 부분뿐이다. 두 종이를 붙인 모양의 바깥 테두리 길이를 모두 더하고, 붙인 길이를 어떻게 처리했는지 설명하시오.",
    editions: [
      [4, 9],
      [5, 11],
      [6, 13],
      [8, 15],
    ],
    explain([small, big]) {
      const pa = 3 * small,
        pb = 3 * big;
      const result = pa + pb - 2 * small;
      return response(
        cm(result),
        scored(
          `정삼각형은 세 변의 길이가 모두 같다. 작은 종이의 둘레는 ${cm(pa)}, 큰 종이의 둘레는 ${cm(pb)}이다.`,
          "두 정삼각형 중 하나의 둘레를 구했다.",
          "각 종이의 같은 길이 세 개를 더해도 된다.",
          "한 변의 길이만 종이의 둘레라고 했다.",
        ),
        scored(
          `작은 변 전체인 ${cm(small)}만큼이 바깥 테두리에서 사라진다. 작은 종이와 큰 종이의 두 둘레를 더하면 그 붙인 부분은 두 번 세어지므로 각각에서 한 번씩 빼야 한다.`,
          "붙은 곳의 길이가 작은 변의 길이임을 찾았다.",
          "바깥으로 나온 조각만 따로 표시해도 된다.",
          "공통 부분이 보이지 않으므로 둘레의 합에서 한 번만 뺐다.",
        ),
        scored(
          `두 둘레를 더한 ${cm(pa + pb)}에서 ${cm(2 * small)}를 빼면 바깥 테두리 길이는 ${cm(result)}이다.`,
          "두 둘레를 더한 뒤 공통 부분을 한 번 뺐다.",
          "큰 종이에서 서로 붙은 길이를 빼고 작은 종이의 나머지 두 변을 더해도 된다.",
          "붙이고 나서 큰 종이의 한 변 전체가 보이지 않는다고 판단했다.",
        ),
      );
    },
    check([s, b]) {
      const outside = b - s + b + b + s + s;
      return proof(cm(outside), [cm(3 * s), cm(3 * b)], cm(s), [
        cm(2 * s),
        cm(outside),
      ]);
    },
  }),
  family({
    key: "sixty-scale-start",
    lesson: 3,
    difficulty: "심화하",
    title: "눈금이 영에서 시작하지 않는 삼각 자",
    insight:
      "정삼각형의 각으로 빠진 끝 눈금을 복원한 다음, 눈금의 차로 나눠진 두 각을 따로 설명한다.",
    prerequisites: [angleSum, angleParts, "e4-1-2-2-c3"],
    prompt:
      "정삼각형 자의 한 꼭짓점을 각도기의 중심에 놓았다. 이 꼭짓점의 두 변 중 안쪽 눈금이 작은 쪽은 $@^\\circ$ 눈금을 지난다. 두 변 사이에 그은 선은 같은 눈금 줄의 $@^\\circ$를 지난다. 두 변 중 눈금이 큰 쪽의 눈금과, 그은 선으로 나뉜 각 중 작은 각의 실제 크기를 각각 구하시오.",
    editions: [
      [12, 41],
      [18, 54],
      [25, 40],
      [32, 74],
    ],
    explain([start, middle]) {
      const end = start + 60;
      const left = middle - start,
        right = end - middle;
      const small = Math.min(left, right);
      return response(
        `큰 쪽 눈금 ${d(end)}, 작은 각 ${d(small)}`,
        scored(
          `정삼각형의 세 각은 크기가 같고 합이 $180^\\circ$이므로 한 각은 ${d(60)}이다. 그래서 두 변이 지나는 눈금 차는 ${d(60)}이다.`,
          "정삼각형의 각 세 개가 같음을 썼다.",
          "$60^\\circ$짜리 각 세 개가 삼각형의 각의 합이 됨을 확인해도 된다.",
          "눈금의 시작 위치에 따라 정삼각형의 각이 바뀐다고 했다.",
        ),
        scored(
          `작은 쪽 변이 지나는 ${d(start)} 눈금에 ${d(60)}를 더하면 큰 쪽 변이 지나는 눈금은 ${d(end)}이다.`,
          "작은 쪽 변의 눈금에 더할 크기를 찾았다.",
          "큰 쪽 눈금에서 작은 쪽 눈금을 빼서 $60^\\circ$가 되는지 확인해도 된다.",
          "큰 쪽 눈금을 $60^\\circ$라고 했다.",
        ),
        scored(
          `그은 선이 지나는 ${d(middle)} 눈금을 기준으로 두 눈금 간격을 구하면 두 각은 ${ds([left, right])}이다. 그중 작은 각의 실제 크기는 ${d(small)}이다.`,
          "두 각 중 하나의 실제 크기를 구했다.",
          "먼저 한쪽 각을 구하고 $60^\\circ$에서 그 값을 빼 다른 각을 구해도 된다.",
          "선이 지나는 눈금의 수를 그대로 실제 각으로 썼다.",
        ),
      );
    },
    check([start, middle]) {
      const low = middle - start;
      const high = 60 - low;
      requireCondition(low > 0 && high > 0 && low !== high);
      return proof(
        `큰 쪽 눈금 ${d(middle + high)}, 작은 각 ${d(Math.min(low, high))}`,
        d(60),
        d(middle + high),
        [ds([low, high]), d(Math.min(low, high))],
      );
    },
  }),
  family({
    key: "shared-stick-chain",
    lesson: 3,
    difficulty: "심화중",
    title: "정삼각형 띠에 실제로 필요한 연결 막대",
    insight:
      "처음 세 개와 새 조각마다 두 개인 막대 수를 구분하고, 붙어 있는 수와 공유 없이 만들 때의 부족분을 복원한다.",
    prerequisites: [divide, multiply],
    prompt:
      "길이가 같은 막대로 정삼각형을 하나 만든 뒤 그 끝 정삼각형에 새 정삼각형을 차례로 붙였다. 새 정삼각형을 붙일 때 끝에 있던 것과 한 변 전체를 공유하고 다른 정삼각형과는 변을 공유하지 않는다. 공유한 변에는 막대 한 개만 쓴다. 막대 $@$개를 남김없이 썼을 때 정삼각형이 몇 개인지, 모두 떼어 똑같은 크기의 정삼각형을 따로 만들려면 막대가 몇 개 더 필요한지 구하시오.",
    editions: [[11], [15], [19], [25]],
    explain([total]) {
      const extra = (total - 3) / 2,
        count = extra + 1;
      return response(
        `정삼각형 ${n(count)}개, 막대 ${n(extra)}개 더 필요`,
        scored(
          `첫 정삼각형은 같은 길이의 막대 세 개로 만든다. 새 정삼각형은 한 변을 나누어 쓰므로 새 막대 두 개만 필요하다.`,
          "정삼각형 한 개에 변이 세 개임을 썼다.",
          "끝에 한 조각을 붙인 앞뒤의 막대 개수를 비교해도 된다.",
          "붙일 때마다 새 막대가 세 개씩 필요하다고 보았다.",
        ),
        scored(
          `전체 ${n(total)}개에서 첫 정삼각형의 세 개를 빼면 ${n(total - 3)}개이다. 두 개씩 묶으면 새로 붙인 정삼각형은 ${n(extra)}개이고, 처음 만든 것을 다시 세면 전체는 ${n(count)}개이다.`,
          "처음에 쓴 세 막대를 제외했다.",
          "막대 세 개로 시작하여 두 개씩 더하며 전체 개수에 이를 때까지 세어도 된다.",
          "나머지에서 찾은 새 조각 수를 전체 조각 수로 썼다.",
        ),
        scored(
          `붙여 놓았을 때보다 모든 조각을 떼면 공유 변마다 막대가 한 개 더 필요하다. 새로 붙인 횟수가 ${n(extra)}이므로 ${n(extra)}개 더 필요하다. 따로 만들 때의 막대 수 ${n(3 * count)}개에서 원래 ${n(total)}개를 빼도 같은 값이다.`,
          "공유 변에서 막대 한 개가 더 필요함을 알았다.",
          "이웃한 조각의 경계마다 표시하고 공유 변의 수만큼 잃는 막대를 세어도 된다.",
          "양쪽 삼각형 모두에 새 막대를 넣어 공유 변마다 두 개가 필요하다고 했다.",
        ),
      );
    },
    check([total]) {
      const matches = range(2, total).filter((k) => 3 * k - (k - 1) === total);
      requireCondition(matches.length === 1);
      const [count] = matches;
      const extra = 3 * count - total;
      return proof(
        `정삼각형 ${n(count)}개, 막대 ${n(extra)}개 더 필요`,
        "새 막대 두 개",
        [n(extra), n(count)],
        [n(extra), n(3 * count)],
      );
    },
  }),
  family({
    key: "saw-kerf-choices",
    lesson: 3,
    difficulty: "심화중",
    title: "두 번 자르며 없어지는 길이까지 생각한 정삼각형",
    insight:
      "세 변의 합을 세 등분하기 전에 두 절단에서 없어지는 길이를 빼고, 세 가지 도구 중 길이가 정확히 나뉘는 것을 고른다.",
    prerequisites: [divide, "e4-1-3-5-c1"],
    prompt:
      "길이가 $@\\,\\mathrm{mm}$인 나무 띠를 두 번 잘라 정삼각형의 세 변을 만들려고 한다. 날 세 가지는 한 번 자를 때마다 띠의 길이를 각각 $@\\,\\mathrm{mm}$, $@\\,\\mathrm{mm}$, $@\\,\\mathrm{mm}$씩 없앤다. 두 번 모두 같은 날로 자르고, 얻은 세 토막은 남기거나 더 자르지 않고 모두 쓴다. 세 토막의 길이가 똑같고 자연수 밀리미터가 되게 하는 날과 한 변의 길이를 구하시오.",
    editions: [
      [62, 1, 2, 3],
      [73, 1, 2, 3],
      [78, 1, 2, 3],
      [92, 2, 3, 4],
    ],
    explain([total, a, b, c]) {
      const widths = [a, b, c];
      const remains = widths.map((v) => total - 2 * v);
      const at = remains.findIndex((v) => v % 3 === 0);
      const side = remains[at] / 3;
      return response(
        `한 번에 ${mm(widths[at])} 없애는 날, 한 변 ${mm(side)}`,
        scored(
          `두 번을 같은 날로 자르므로 없어진 전체 길이는 날에 따라 ${ns(widths.map((v) => 2 * v))} 밀리미터이다. 원래 길이 ${mm(total)}에서 각각 빼면 세 토막을 합한 길이는 차례로 ${ns(remains)} 밀리미터이다.`,
          "한 날을 쓸 때 두 번 자르며 없어지는 길이를 구했다.",
          "날마다 한 번 자를 때 없어지는 길이를 원래 길이에서 두 번 빼도 된다.",
          "잘라 만든 토막이 세 개이므로 날이 없애는 길이도 세 번 뺐다.",
        ),
        scored(
          `정삼각형은 세 변의 길이가 같고 각 변의 길이가 자연수 밀리미터여야 한다. 따라서 남은 전체 길이를 셋으로 나누었을 때 나머지가 없어야 한다. 세 경우의 나머지는 차례로 ${ns(remains.map((v) => v % 3))}이다.`,
          "남은 전체 길이를 셋으로 나누어야 한다는 것을 설명했다.",
          "같은 길이의 토막 세 개가 만드는 길이를 곱셈으로 찾아 남은 길이와 맞춰도 된다.",
          "나머지가 있는 계산에서 몫만 세 변에 배정했다.",
        ),
        scored(
          `나머지가 없는 길이는 ${mm(remains[at])}뿐이다. 따라서 ${mm(widths[at])}씩 없애는 날을 쓰고, 세 토막은 각각 ${mm(side)}가 되게 자른다. 토막 세 개의 길이와 날이 두 번 없앤 길이를 합하면 처음의 ${mm(total)}가 된다.`,
          "나누어떨어지는 한 변의 길이를 구했다.",
          "세 변과 두 절단 틈을 차례대로 그려 합을 확인해도 된다.",
          "날이 없앤 길이를 세 변의 길이에 포함했다.",
        ),
      );
    },
    check([total, a, b, c]) {
      const widths = [a, b, c];
      const possible = widths.flatMap((v) =>
        range(1, total)
          .filter((s) => s + s + s + v + v === total)
          .map((s) => [v, s]),
      );
      requireCondition(possible.length === 1);
      const [[blade, side]] = possible;
      return proof(
        `한 번에 ${mm(blade)} 없애는 날, 한 변 ${mm(side)}`,
        ns(widths.map((v) => total - 2 * v)),
        ns(widths.map((v) => (total - 2 * v) % 3)),
        [mm(blade), mm(side)],
      );
    },
  }),
  family({
    key: "two-wire-reserves",
    lesson: 3,
    difficulty: "심화상",
    title: "두 꾸러미에 남길 철사를 지키는 정삼각형",
    insight:
      "한 변이 길어질 때 두 재고의 남는 길이가 서로 다른 폭으로 줄어든다. 두 허용 구간을 따로 구해 공통 최댓값을 찾는다.",
    prerequisites: [divide, multiply],
    prompt:
      "가 철사 $@\\,\\mathrm{cm}$로 정삼각형 테두리 두 개를, 나 철사 $@\\,\\mathrm{cm}$로 정삼각형 테두리 한 개를 만든다. 세 테두리의 한 변은 모두 같은 자연수 센티미터 길이이다. 가에는 $@\\,\\mathrm{cm}$ 이상 $@\\,\\mathrm{cm}$ 이하, 나에는 $@\\,\\mathrm{cm}$ 이상 $@\\,\\mathrm{cm}$ 이하의 철사가 남아야 한다. 한 변의 길이를 가장 길게 할 때 그 길이와 가, 나에 각각 남는 길이를 구하시오.",
    editions: [
      [86, 61, 2, 14, 16, 22],
      [99, 72, 3, 15, 21, 27],
      [114, 80, 6, 18, 23, 29],
      [129, 91, 3, 15, 25, 31],
    ],
    explain([a, b, al, ah, bl, bh]) {
      const left = range(Math.ceil((a - ah) / 6), Math.floor((a - al) / 6));
      const right = range(Math.ceil((b - bh) / 3), Math.floor((b - bl) / 3));
      const both = left.filter((v) => right.includes(v));
      const best = both.at(-1)!;
      const ar = a - 6 * best,
        br = b - 3 * best;
      return response(
        `한 변 ${cm(best)}, 가 ${cm(ar)}, 나 ${cm(br)}`,
        scored(
          `가는 같은 길이의 변 여섯 개를 써야 한다. 남겨야 하는 길이를 빼면 쓸 수 있는 길이는 ${cm(a - ah)} 이상 ${cm(a - al)} 이하이므로 여섯 변에 똑같이 쓸 수 있는 한 변 길이는 ${ns(left)} 센티미터이다.`,
          "가에는 같은 길이의 변 여섯 개가 필요함을 찾았다.",
          "한 변 길이를 하나씩 넣어 남는 철사가 범위에 들어오는지 확인해도 된다.",
          "두 정삼각형에 같은 변이 세 개만 필요하다고 계산했다.",
        ),
        scored(
          `나는 같은 길이의 변 세 개를 쓴다. 쓸 수 있는 길이는 ${cm(b - bh)} 이상 ${cm(b - bl)} 이하이므로 한 변 길이는 ${ns(right)} 센티미터이다.`,
          "나에서 사용할 철사의 전체 길이 범위를 찾았다.",
          "쓸 길이를 세 센티미터씩 늘려도 남길 범위를 지킬 수 있는지 조사해도 된다.",
          "가에서 구한 한 변 길이 후보를 그대로 나에도 적용했다.",
        ),
        scored(
          `두 목록에 다 들어 있는 길이는 ${ns(both)} 센티미터이다. 그중 가장 긴 ${cm(best)}를 고르면 가에는 ${cm(a)}에서 ${cm(6 * best)}를 뺀 ${cm(ar)}, 나에는 ${cm(b)}에서 ${cm(3 * best)}를 뺀 ${cm(br)}가 남아 두 조건을 지킨다.`,
          "두 목록의 공통 길이를 하나 찾았다.",
          "가와 나에 남는 길이를 함께 적은 표에서 조건을 지키는 가장 큰 길이를 골라도 된다.",
          "한 쪽의 최대 길이를 다른 쪽 확인 없이 답으로 썼다.",
        ),
      );
    },
    check([a, b, al, ah, bl, bh]) {
      const all = range(1, Math.max(a, b));
      const left = all.filter((s) => al <= a - 6 * s && a - 6 * s <= ah);
      const right = all.filter((s) => bl <= b - 3 * s && b - 3 * s <= bh);
      const both = left.filter((s) => right.includes(s));
      requireCondition(
        both.length > 0 &&
          left.some((s) => !right.includes(s)) &&
          right.some((s) => !left.includes(s)),
      );
      const v = both.at(-1)!;
      return proof(
        `한 변 ${cm(v)}, 가 ${cm(a - 6 * v)}, 나 ${cm(b - 3 * v)}`,
        ns(left),
        ns(right),
        [ns(both), cm(a - 6 * v), cm(b - 3 * v)],
      );
    },
  }),
  family({
    key: "turn-instructions",
    lesson: 3,
    difficulty: "심화상",
    title: "정삼각형 자와 직각 자로 만든 회전 기록",
    insight:
      "두 종류의 각을 반대 방향으로 더하는 횟수 후보를 조직하고, 한 바퀴씩 차이가 나는 방향 기록도 함께 찾아낸다.",
    prerequisites: [angleSum, angleParts, "e3-1-2-2-c4"],
    prompt:
      "방향 표시판을 같은 한 자리에서 돌린다. 정삼각형 자를 한 번 쓰면 그 자의 꼭짓점 각만큼 시계 방향으로, 직각 자를 한 번 쓰면 직각만큼 시계 반대 방향으로 돌린다. 두 자를 각각 적어도 한 번 쓰고 합해서 $@$번 썼더니 최종 방향이 처음부터 시계 방향으로 $@^\\circ$ 돌린 방향과 같았다. 한 바퀴를 더 돌리거나 덜 돌려도 최종 방향은 같다. 정삼각형 자를 쓴 횟수를 모두 구하시오.",
    editions: [
      [7, 120],
      [8, 180],
      [9, 240],
      [14, 330],
    ],
    explain([total, target]) {
      const counts = range(1, total - 1);
      const measure = counts.map((x) => {
        const net = 60 * x - 90 * (total - x);
        return ((net % 360) + 360) % 360;
      });
      const hits = counts.filter((x) => measure[x - 1] === target);
      return response(
        hits.map((x) => n(x) + "번").join(", "),
        scored(
          `정삼각형의 세 각은 같고 합은 $180^\\circ$이므로 정삼각형 자 한 번은 시계 방향 ${d(60)}이다. 직각 자 한 번은 시계 반대 방향 ${d(90)}이다. 정삼각형 자를 쓴 횟수가 정해지면 전체 ${n(total)}번에서 빼 나머지 횟수를 구할 수 있다.`,
          "정삼각형 자의 한 각을 구했다.",
          "각 자가 한 번 움직이는 크기와 방향을 표로 정리해도 된다.",
          "두 자가 같은 방향으로 돌린다고 계산했다.",
        ),
        scored(
          `정삼각형 자를 ${ns(counts)}번 쓴 경우만 가능하다. 두 자가 돌린 각에서 같은 크기만큼 상쇄한다. 남은 각에서 한 바퀴인 $360^\\circ$를 필요한 만큼 빼서 한 바퀴보다 작게 만든다. 시계 반대 방향이 남았다면 그 크기를 한 바퀴에서 빼 시계 방향으로 나타낸다. 아무 각도도 남지 않는 방향은 처음 방향이다. 처음 경우에는 시계 방향 ${d(60)}와 반대 방향 ${d(90 * (total - 1))}가 상쇄되어 시계 방향 ${d(measure[0])}와 같다. 같은 방법으로 나머지를 구하면 최종 시계 방향 각은 차례로 ${ds(measure)}이다.`,
          "한 가지 횟수에서 상쇄되는 회전을 계산했다.",
          "원을 그려 $60^\\circ$씩 앞으로, $90^\\circ$씩 뒤로 표시하여 마지막 방향을 읽어도 된다.",
          "두 자 중 하나를 한 번도 쓰지 않은 경우도 넣었다.",
        ),
        scored(
          `이 중 ${d(target)}와 같은 최종 방향인 횟수는 ${ns(hits)}번이다. ${hits.map((x) => `정삼각형 자 ${n(x)}번에서 시계 방향 ${d(60 * x)}, 직각 자 ${n(total - x)}번에서 반대 방향 ${d(90 * (total - x))}`).join("이고, ")}를 돌리며, 서로 반대인 만큼 상쇄하고 완전히 돈 바퀴를 빼면 모두 처음에서 시계 방향으로 ${d(target)}인 곳에 도착한다.`,
          "최종 방향이 맞는 한 가지 횟수를 찾았다.",
          "방향 차에서 $360^\\circ$씩 빼거나 더하면 처음 요구한 각과 같아지는지 확인해도 된다.",
          "회전량이 한 바퀴만큼 다른 두 기록 중 하나를 제외했다.",
        ),
      );
    },
    check([total, target]) {
      const rows = range(1, total - 1).map((k) => {
        // Work in twelve equal 30-degree sectors on a circular dial.
        let slot = 0;
        for (let i = 0; i < k; i++) slot = (slot + 2) % 12;
        for (let i = k; i < total; i++) slot = (slot + 9) % 12;
        return slot * 30;
      });
      const hits = range(1, total - 1).filter((k) => rows[k - 1] === target);
      requireCondition(hits.length > 0);
      return proof(
        hits.map((k) => n(k) + "번").join(", "),
        [d(60), d(90)],
        ds(rows),
        [d(target), ns(hits)],
      );
    },
  }),
];
