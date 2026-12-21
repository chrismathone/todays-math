import {
  angleBoundary,
  angleKind,
  angleParts,
  angleSum,
  d,
  divide,
  ds,
  family,
  missingAngle,
  n,
  proof,
  range,
  requireCondition,
  response,
  scored,
} from "./shared";

export const angleFamilies = [
  family({
    key: "straight-hinge-record",
    lesson: 4,
    difficulty: "심화하",
    title: "곧은 눈금선 반대쪽을 잰 각도 기록",
    insight:
      "바깥쪽 눈금을 안쪽 각으로 돌려 읽고 세 각을 완성해 직각과 비교한다.",
    prerequisites: [angleParts, missingAngle, angleBoundary],
    prompt:
      "삼각형의 첫째 꼭짓점에서 한 변을 꼭짓점 너머로 늘였다. 늘인 쪽과 다른 변이 이루는 각은 첫째 안쪽 각과 합하여 곧은 각 $180^\\circ$를 이룬다. 늘인 쪽의 각이 $@^\\circ$이고 둘째 안쪽 각이 $@^\\circ$이다. 안쪽 각 세 개를 차례로 구하고, 각의 크기로 분류한 이름을 쓰시오.",
    editions: [
      [105, 45],
      [80, 28],
      [126, 90],
      [145, 44],
    ],
    explain([outside, b]) {
      const a = 180 - outside,
        c = 180 - a - b;
      const big = Math.max(a, b, c);
      return response(
        `${ds([a, b, c])}, ${angleKind(big)}`,
        scored(
          `곧은 각에서 연장한 바깥쪽 각 ${d(outside)}를 빼면 첫째 안쪽 각은 ${d(a)}이다.`,
          "안쪽 각과 늘인 쪽 각의 합을 확인했다.",
          "두 각을 맞댄 모습에서 안쪽이 빈 부분임을 표시해도 된다.",
          "늘인 쪽의 각을 그대로 삼각형의 첫째 각으로 썼다.",
        ),
        scored(
          `둘째 안쪽 각은 ${d(b)}이므로 알고 있는 두 안쪽 각의 합은 ${d(a + b)}이다. 세 안쪽 각의 합에서 그 값을 빼면 셋째 안쪽 각은 ${d(c)}이다.`,
          "첫째 안쪽 각과 둘째 안쪽 각을 더했다.",
          "늘인 쪽의 각에서 둘째 안쪽 각을 빼도 셋째 각이 됨을 두 $180^\\circ$의 관계로 설명해도 된다.",
          "늘인 쪽 각을 안쪽 각들의 합에 다시 더했다.",
        ),
        scored(
          `세 안쪽 각 ${ds([a, b, c])} 중 가장 큰 각은 ${d(big)}이다. 이 각이 직각과 비교해 ${big < 90 ? "작으므로" : big === 90 ? "같으므로" : "크므로"} 이 삼각형은 ${angleKind(big)}이다.`,
          "세 안쪽 각 중 가장 큰 각을 찾았다.",
          "각 세 개를 하나씩 직각과 비교해도 된다.",
          "늘인 쪽 각의 크기로 삼각형을 분류했다.",
        ),
      );
    },
    check([outside, b]) {
      const c = outside - b,
        a = 180 - b - c;
      const largest = Math.max(a, b, c);
      requireCondition(a > 0 && c > 0);
      return proof(`${ds([a, b, c])}, ${angleKind(largest)}`, d(a), d(c), [
        d(largest),
        angleKind(largest),
      ]);
    },
  }),
  family({
    key: "ranked-angle-gaps",
    lesson: 4,
    difficulty: "심화하",
    title: "크기순 기록에 남은 각도 차",
    insight:
      "연속 두 차를 가장 작은 각 하나 기준으로 두 번 옮겨 크기순 세 각과 분류를 복원한다.",
    prerequisites: [angleSum, divide, angleBoundary],
    prompt:
      "삼각형 각도를 작은 것부터 적은 기록에서 각도는 지워지고 차만 남았다. 가운데 각은 가장 작은 각보다 $@^\\circ$ 크고, 가장 큰 각은 가운데 각보다 $@^\\circ$ 크다. 세 각의 크기를 작은 것부터 구하고 각의 크기로 분류한 이름을 쓰시오.",
    editions: [
      [12, 18],
      [18, 36],
      [18, 45],
      [9, 27],
    ],
    explain([first, second]) {
      const gap = first + second;
      const low = (180 - first - gap) / 3;
      const big = low + gap;
      return response(
        `${ds([low, low + first, big])}, ${angleKind(big)}`,
        scored(
          `가운데 각은 가장 작은 각보다 ${d(first)} 크다. 가장 큰 각은 가운데 각에서 ${d(second)} 더 커지므로 가장 작은 각보다는 ${d(gap)} 크다.`,
          "가운데 각과 가장 작은 각의 차를 찾았다.",
          "세 각을 길이가 다른 막대로 그려 가장 작은 막대 길이와 비교해도 된다.",
          "두 차의 기준이 처음부터 같다고 생각했다.",
        ),
        scored(
          `세 각의 합인 ${d(180)}에서 가운데 각의 더 큰 부분 ${d(first)}와 가장 큰 각의 더 큰 부분 ${d(gap)}를 빼면 ${d(3 * low)}이다. 가장 작은 각 세 개의 합이므로 셋으로 나눈 값은 ${d(low)}이다.`,
          "제거해야 할 두 부분의 합을 구했다.",
          "가운데 각을 기준으로 가장 작은 각과 가장 큰 각의 차를 각각 반영해도 된다.",
          "$180^\\circ$를 바로 세 등분했다.",
        ),
        scored(
          `가장 작은 각에서 각 차를 차례로 더하면 가운데 각은 ${d(low + first)}, 가장 큰 각은 ${d(big)}이다. 가장 큰 각을 직각과 비교하면 ${angleKind(big)}이다.`,
          "가장 큰 각까지 정확하게 계산했다.",
          "세 각을 모두 적고 $90^\\circ$ 이상인 각이 있는지 검사해도 된다.",
          "중간 크기의 각만 보고 삼각형 이름을 정했다.",
        ),
      );
    },
    check([first, second]) {
      const possible = range(1, 59)
        .map((x) => [x, x + first, x + first + second])
        .filter((r) => r[0] + r[1] + r[2] === 180);
      requireCondition(possible.length === 1);
      const [[a, b, c]] = possible;
      return proof(
        `${ds([a, b, c])}, ${angleKind(c)}`,
        d(c - a),
        [d(a * 3), d(a)],
        [d(c), angleKind(c)],
      );
    },
  }),
  family({
    key: "least-angle-transfer",
    lesson: 4,
    difficulty: "심화중",
    title: "둔각 도안에서 예각 도안으로 바꾸는 최소 이동",
    insight:
      "각의 합을 보존하면서 한 각을 줄이고 다른 각을 키울 때, 두 각이 동시에 예각이 되는 첫 이동량을 찾는다.",
    prerequisites: [angleParts, angleBoundary],
    prompt:
      "삼각형 도안의 첫째, 둘째, 셋째 각은 차례로 $@^\\circ$, $@^\\circ$, $@^\\circ$이다. 첫째 각에서 자연수 도만큼을 줄이고, 둘째 각을 줄인 양만큼 늘려 새 삼각형을 그린다. 셋째 각은 그대로 둔다. 새 도안을 예각삼각형으로 만들려면 적어도 몇 도를 옮겨야 하는지 새 세 각과 함께 쓰시오.",
    editions: [
      [110, 25, 45],
      [104, 55, 21],
      [125, 27, 28],
      [96, 70, 14],
    ],
    explain([a, b, c]) {
      const hit = a - 89;
      return response(
        `최소 ${d(hit)}, 새 세 각 ${ds([89, b + hit, c])}`,
        scored(
          `예각삼각형은 세 각이 모두 직각보다 작아야 한다. 첫째 각 ${d(a)}에서 ${d(a - 90)}를 옮기면 아직 ${d(90)}이고, 이보다 작은 양을 옮기면 첫째 각이 둔각이다.`,
          "첫째 각을 $90^\\circ$로 만드는 이동량을 구했다.",
          "첫째 각이 $90^\\circ$ 이상이면 예각삼각형이 될 수 없음을 먼저 적어도 된다.",
          "직각을 예각에 포함했다.",
        ),
        scored(
          `각도를 자연수 도씩 옮기므로 첫째 각을 예각으로 만드는 가장 작은 이동량은 ${d(hit)}이다. 이때 둘째 각은 ${d(b)}에서 ${d(hit)}만큼 커져 ${d(b + hit)}이다.`,
          "첫째 각이 $89^\\circ$가 되게 옮기는 양을 찾았다.",
          "$90^\\circ$에서 $1^\\circ$를 더 낮추려면 얼마를 옮겨야 하는지 계산해도 된다.",
          "둘째 각도 첫째 각처럼 같이 줄였다.",
        ),
        scored(
          `새 세 각은 순서대로 ${ds([89, b + hit, c])}이다. 세 각이 각각 $90^\\circ$보다 작고, 첫째에서 줄인 만큼을 둘째에 더해 세 각의 합은 그대로 $180^\\circ$이다. 따라서 ${d(hit)}를 옮기면 실제로 예각삼각형이 된다.`,
          "둘째와 셋째 각도 직각보다 작은지 확인했다.",
          "새 세 각의 합과 가장 큰 각의 크기를 따로 확인해도 된다.",
          "첫째 각만 예각인 것을 보고 분류를 끝냈다.",
        ),
      );
    },
    check([a, b, c]) {
      const moves = range(1, a - 1).filter(
        (v) => Math.max(a - v, b + v, c) < 90,
      );
      requireCondition(moves.length > 0 && a + b + c === 180);
      const [v] = moves;
      return proof(
        `최소 ${d(v)}, 새 세 각 ${ds([a - v, b + v, c])}`,
        [d(v - 1), d(90)],
        [d(v), d(b + v)],
        [ds([a - v, b + v, c]), d(180)],
      );
    },
  }),
  family({
    key: "one-reading-window",
    lesson: 4,
    difficulty: "심화중",
    title: "한 각도 눈금에서 달라지는 삼각형 분류",
    insight:
      "바뀌는 한 각이 커질수록 남은 각이 작아지는 관계로 양쪽 직각 경계를 찾아 표시값을 빠짐없이 분류한다.",
    prerequisites: [missingAngle, angleBoundary],
    prompt:
      "한 각이 $@^\\circ$로 고정된 삼각형 장치에서 둘째 각은 $@^\\circ$ 이상 $@^\\circ$ 이하의 자연수 도로 하나씩 바꿀 수 있다. 그때 셋째 각은 세 각의 합이 맞게 정해진다. 둘째 각의 표시값 중 예각삼각형, 직각삼각형, 둔각삼각형을 만드는 값의 개수를 각각 구하고 풀이를 쓰시오.",
    editions: [
      [30, 55, 99],
      [37, 49, 96],
      [48, 37, 102],
      [29, 60, 104],
    ],
    explain([a, lo, hi]) {
      const sum = 180 - a,
        first = sum - 90;
      const acute = 90 - first - 1,
        right = 2;
      const obtuse = first - lo + (hi - 90);
      return response(
        `예각 ${n(acute)}개, 직각 ${n(right)}개, 둔각 ${n(obtuse)}개`,
        scored(
          `고정된 각은 ${d(a)}라 직각이 아니다. 둘째와 셋째의 합은 ${d(sum)}이므로 셋째가 $90^\\circ$일 때 둘째는 ${d(first)}이다. 둘째 스스로 $90^\\circ$가 되는 때까지 포함하면 직각삼각형을 만드는 표시값은 ${ds([first, 90])} 두 가지이다.`,
          "셋째 각이 직각인 때의 둘째 각을 구했다.",
          "둘째 각이 직각인 때부터 셋째 각이 직각인 때까지 둘째 각을 줄여도 된다.",
          "직각삼각형이 되는 표시값을 $90^\\circ$ 한 가지로만 셌다.",
        ),
        scored(
          `둘째 각이 ${d(first)}보다 크면 셋째 각은 $90^\\circ$ 미만이다. 둘째 각도 $90^\\circ$ 미만이어야 하므로 ${d(first + 1)}부터 ${d(89)}까지의 ${n(acute)}가지가 예각삼각형이 된다.`,
          "예각이 되는 구간의 한쪽 경계를 찾았다.",
          "직각일 때의 표시 두 개 사이를 한 눈금씩 세어도 된다.",
          "예각 구간에 직각 두 경계를 더했다.",
        ),
        scored(
          `둘째 각이 ${d(lo)}부터 ${d(first - 1)}까지이면 셋째가 둔각이므로 ${n(first - lo)}가지이고, ${d(91)}부터 ${d(hi)}까지이면 둘째가 둔각이므로 ${n(hi - 90)}가지이다. 두 구간은 겹치지 않아 둔각삼각형을 만드는 값은 모두 ${n(obtuse)}가지이다.`,
          "둔각삼각형이 되는 두 구간 중 하나를 찾아 개수를 셌다.",
          "전체 눈금 개수에서 예각과 직각의 두 개수를 빼 검산해도 된다.",
          "둘째 각이 작으면 셋째 각도 작다고 생각했다.",
        ),
      );
    },
    check([a, lo, hi]) {
      const values = range(lo, hi);
      const bins = [0, 0, 0];
      for (const b of values) {
        const c = 180 - a - b;
        requireCondition(c > 0);
        const largest = Math.max(a, b, c);
        bins[largest < 90 ? 0 : largest === 90 ? 1 : 2]++;
      }
      const [ac, r, ob] = bins;
      return proof(
        `예각 ${n(ac)}개, 직각 ${n(r)}개, 둔각 ${n(ob)}개`,
        ds([90 - a, 90]),
        n(ac),
        n(ob),
      );
    },
  }),
  family({
    key: "two-display-triples",
    lesson: 4,
    difficulty: "심화상",
    title: "앞과 뒤 전시판에 나눌 네 장의 각도 카드",
    insight:
      "두 삼각형을 동시에 완성하는 카드 분할을 찾고, 가능한 분할에서 앞판의 가장 큰 각을 비교해 배치를 확정한다.",
    prerequisites: [angleSum, angleBoundary],
    prompt:
      "전시판 앞과 뒤에 삼각형을 하나씩 그린다. 두 삼각형 모두 한 각이 $@^\\circ$이다. 나머지 각에는 $@^\\circ$, $@^\\circ$, $@^\\circ$, $@^\\circ$ 카드 넉 장을 한 번씩 써야 한다. 앞의 삼각형은 예각삼각형이고 뒤의 삼각형은 둔각삼각형이다. 앞과 뒤에 둘 카드의 각도를 각각 작은 것부터 두 개씩 구하고, 왜 다른 배치는 안 되는지 쓰시오.",
    editions: [
      [30, 70, 80, 40, 110],
      [34, 65, 81, 43, 103],
      [38, 58, 84, 45, 97],
      [45, 62, 73, 30, 105],
    ],
    explain([a, b, c, d0, e]) {
      const need = 180 - a;
      const ac = [b, c],
        ob = [d0, e];
      return response(
        `앞 ${ds(ac)}, 뒤 ${ds(ob)}`,
        scored(
          `삼각형마다 고정된 각이 ${d(a)}이므로 두 카드의 각도 합은 각각 ${d(need)}여야 한다. 어떤 카드를 고르면 같은 판의 나머지 카드는 이 합에서 처음 값을 뺀 크기로 정해진다.`,
          "두 카드의 각도 합을 구했다.",
          "한 판마다 $180^\\circ$를 채우는 카드 두 장을 찾는 방법을 설명해도 된다.",
          "두 판을 구분하지 않고 네 카드 합만 확인했다.",
        ),
        scored(
          `네 카드에서 각 카드에 부족한 크기를 짝지으면 ${ds(ac)}끼리와 ${ds(ob)}끼리만 합이 ${d(need)}가 된다. 따라서 한 판에 놓은 짝을 정하면 다른 판에는 남은 짝만 놓을 수 있다.`,
          "합이 맞는 짝 한 개를 찾았다.",
          "네 카드 중 두 장을 고르는 모든 짝의 합을 표로 써도 된다.",
          "합이 맞는 짝을 찾고 남은 카드에 같은 카드를 다시 썼다.",
        ),
        scored(
          `앞에 놓는 두 카드는 고정된 각 ${d(a)}와 함께 모두 직각보다 작아야 해서 ${ds(ac)}가 된다. 뒤에는 ${ds(ob)}가 남고 이 중 ${d(e)}가 둔각이다. 두 짝을 바꾸면 앞판이 둔각삼각형이 되므로 이 배치만 맞는다.`,
          "둔각이 든 짝이 뒤로 가야 함을 확인했다.",
          "고정된 각까지 포함한 각의 최댓값을 두 짝에서 각각 구해도 된다.",
          "합만 맞으면 두 판에 서로 바꾸어 놓아도 된다고 생각했다.",
        ),
      );
    },
    check([a, b, c, d0, e]) {
      const cards = [b, c, d0, e];
      const all = cards
        .flatMap((x, i) =>
          cards.slice(i + 1).map((y, j) => ({
            x,
            y,
            rest: cards.filter((_, k) => k !== i && k !== i + 1 + j),
          })),
        )
        .filter(
          ({ x, y, rest: [z, w] }) => a + x + y === 180 && a + z + w === 180,
        );
      const result = all.filter(
        ({ x, y, rest }) => Math.max(a, x, y) < 90 && Math.max(a, ...rest) > 90,
      );
      requireCondition(all.length === 2 && result.length === 1);
      const [{ x, y, rest }] = result;
      return proof(
        `앞 ${ds([x, y])}, 뒤 ${ds(rest)}`,
        d(180 - a),
        [ds([x, y]), ds(rest)],
        [ds([x, y]), ds(rest), d(Math.max(...rest))],
      );
    },
  }),
  family({
    key: "widest-small-corner",
    lesson: 4,
    difficulty: "심화상",
    title: "둔각 도안에서 가장 작은 모서리를 넓히기",
    insight:
      "둔각의 위치를 두 방향으로 나눈 뒤 각 방향의 가장 작은 각이 가질 수 있는 최댓값과 동률 후보까지 판정한다.",
    prerequisites: [missingAngle, angleBoundary, "e3-1-3-2-c1"],
    prompt:
      "삼각형 표지에서 첫째 각은 $@^\\circ$이다. 둘째 각의 눈금은 $0^\\circ$부터 $@^\\circ$씩 나 있고, $@^\\circ$ 이상 $@^\\circ$ 이하의 눈금만 사용할 수 있다. 셋째 각은 합이 맞도록 정한다. 표지가 둔각삼각형이 되게 하면서 세 각 중 가장 작은 각을 가능한 한 크게 만들려고 한다. 가장 작은 각의 최댓값과, 그때 가능한 둘째 각을 모두 구하시오.",
    editions: [
      [42, 7, 17, 109],
      [43, 9, 18, 122],
      [46, 7, 20, 125],
      [37, 6, 30, 125],
    ],
    explain([a, step, lo, hi]) {
      const sum = 180 - a;
      const ticks = range(lo, hi).filter((v) => v % step === 0);
      const left = ticks.filter((v) => v < sum - 90);
      const right = ticks.filter((v) => v > 90 && v < sum);
      const leftTop = Math.min(a, left.at(-1)!);
      const rightTop = Math.min(a, sum - right[0]);
      const best = Math.max(leftTop, rightTop);
      const hits = [...left, ...right].filter(
        (v) => Math.min(a, v, sum - v) === best,
      );
      return response(
        `가장 작은 각의 최댓값 ${d(best)}, 둘째 각 ${ds(hits)}`,
        scored(
          `둘째와 셋째의 합은 ${d(sum)}이며 첫째 각 ${d(a)}는 예각이다. 셋째가 둔각일 때는 둘째가 ${d(sum - 90)}보다 작고, 둘째가 둔각일 때는 둘째가 $90^\\circ$보다 크다. 눈금 조건까지 적용하면 둘째 각은 앞의 경우 ${ds(left)}, 뒤의 경우 ${ds(right)}이다.`,
          "둔각이 될 수 있는 두 각 중 하나의 범위를 찾았다.",
          "둘째 각 눈금마다 셋째 각을 계산해 둔각인 위치에 따라 두 줄로 적어도 된다.",
          "$90^\\circ$인 둘째 각이나 셋째 각을 둔각에 넣었다.",
        ),
        scored(
          `셋째가 둔각인 줄에서는 둘째가 커질수록 작은 쪽 두 각 중 작은 것이 ${d(a)}에 이를 때까지 커진다. 그 줄의 가장 큰 둘째가 ${d(left.at(-1)!)}이므로 가장 작은 각을 ${d(leftTop)}까지 크게 할 수 있다. 둘째가 둔각인 줄에서는 둘째가 가장 작을 때 셋째가 ${d(sum - right[0])}로 가장 크므로 작은 각을 ${d(rightTop)}까지 크게 할 수 있다.`,
          "한 줄에서 가장 작은 각의 최댓값을 구했다.",
          "각 후보의 세 각 중 가장 작은 각을 따로 적어 그 수들을 비교해도 된다.",
          "두 줄에서 삼각형마다 가장 큰 각을 비교했다.",
        ),
        scored(
          `두 줄의 최댓값을 비교하면 목표 값은 ${d(best)}이다. 이를 만들려면 둘째와 셋째가 모두 ${d(best)} 이상이어야 하므로 앞에서 남긴 눈금 중 ${ds(hits)}에서만 목표를 이루며, 더 큰 값은 두 줄 모두에서 만들 수 없다.`,
          "목표 값에 해당하는 한 눈금을 찾았다.",
          "후보를 하나씩 넣어 최솟값이 같은 눈금을 모두 표시해도 된다.",
          "같은 최솟값을 만드는 다른 눈금을 확인하지 않았다.",
        ),
      );
    },
    check([a, step, lo, hi]) {
      const all = range(1, Math.floor(hi / step))
        .map((k) => k * step)
        .filter((v) => v >= lo && v < 180 - a);
      const byC = all.filter((v) => 180 - a - v > 90);
      const byB = all.filter((v) => v > 90);
      const outcome = all
        .filter((v) => Math.max(a, v, 180 - a - v) > 90)
        .map((v) => [v, Math.min(a, v, 180 - a - v)]);
      const best = Math.max(...outcome.map((row) => row[1]));
      const hits = outcome
        .filter((row) => row[1] === best)
        .map((row) => row[0]);
      requireCondition(byC.length > 0 && byB.length > 0);
      return proof(
        `가장 작은 각의 최댓값 ${d(best)}, 둘째 각 ${ds(hits)}`,
        [ds(byC), ds(byB)],
        [
          d(
            Math.max(
              ...outcome.filter((r) => byC.includes(r[0])).map((r) => r[1]),
            ),
          ),
          d(
            Math.max(
              ...outcome.filter((r) => byB.includes(r[0])).map((r) => r[1]),
            ),
          ),
        ],
        [d(best), ds(hits)],
      );
    },
  }),
];
