import {
  add,
  family,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const weightComparisonFamilies = [
  family({
    key: "matched-scale-baskets",
    lesson: 4,
    difficulty: "심화하",
    title: "같은 바구니 두 개를 함께 내린 저울",
    insight:
      "양쪽의 같은 무게를 제거해도 차이가 유지된다. 수평을 이루던 두 쪽에서 원래 가벼운 물건과 차이를 찾는다.",
    prerequisites: [p.subtract],
    prompt:
      "빈 바구니 두 개의 무게가 같고, 모든 추의 무게도 서로 같습니다. 양팔저울 왼쪽에는 가 물건과 빈 바구니와 추 $@$개, 오른쪽에는 나 물건과 다른 빈 바구니와 추 $@$개를 올렸더니 수평이 되었습니다. 물건만 남기면 어느 쪽이 내려가는지와 두 물건의 무게 차가 추 몇 개와 같은지 구하세요.",
    editions: [
      [5, 2],
      [4, 8],
      [7, 2],
      [3, 9],
    ] as const,
    answer: ([side, gap]: [string, number]) =>
      `${side}쪽이 내려감, 추 ${n(gap)}개의 무게 차`,
    explain([left, right]) {
      const heavy = left > right ? "오른" : "왼";
      const gap = Math.abs(left - right);
      return [
        [heavy, gap],
        mark(
          `저울은 수평이므로 양쪽 전체가 같은 무게이다. 양쪽에서 무게가 같은 바구니 하나씩을 내리고, 추도 작은 개수에 맞춰 ${n(Math.min(left, right))}개씩 내리면 여전히 수평이다.`,
          "빈 바구니를 한 개씩 내려도 수평이 유지된다고 설명한다.",
          "양쪽에서 서로 같은 바구니와 추 묶음을 각각 지운다.",
          "바구니를 한쪽에서만 내린다.",
        ),
        mark(
          `${heavy}쪽 반대편에만 추 ${sub(Math.max(left, right), Math.min(left, right))}개가 남고 저울은 수평이다. 추를 더 얹었던 쪽의 물건은 그만큼 더 가볍다.`,
          "양쪽의 추 개수 차를 구한다.",
          "처음 수평인 상태에서 양쪽 추의 차만큼을 물건의 차로 읽는다.",
          "추가 많이 올라간 쪽의 물건이 더 무겁다고 판단한다.",
        ),
        mark(
          `남은 추 ${n(gap)}개를 내리고 두 물건만 놓으면 ${heavy}쪽 물건이 그만큼 더 무거우므로 ${heavy}쪽이 내려간다.`,
          "물건만 남길 때 어느 쪽이 내려가는지 찾는다.",
          "물건의 무게 차에 해당하는 추를 가벼운 쪽에 다시 올리면 수평이 됨을 설명한다.",
          "수평이던 처음 모습만 보고 물건의 무게도 같다고 한다.",
        ),
      ];
    },
    solve([left, right]) {
      const [side, gap] = only(
        range(1, Math.max(left, right)).flatMap((d) => [
          ...(right + d === left ? [["오른", d] as const] : []),
          ...(left + d === right ? [["왼", d] as const] : []),
        ]),
      );
      return [
        [side, gap],
        [
          [Math.min(left, right)],
          [sub(Math.max(left, right), Math.min(left, right))],
          [gap],
        ],
      ];
    },
  }),
  family({
    key: "swap-in-the-matching-blocks",
    lesson: 4,
    difficulty: "심화하",
    title: "추를 같은 블록으로 바꾸어 비교하기",
    insight:
      "추와 블록의 개수는 바로 비교할 수 없다. 알려진 균형으로 추를 같은 블록 묶음으로 바꾼다.",
    prerequisites: [p.add],
    prompt:
      "추 한 개와 서로 무게가 같은 블록 $@$개를 양팔저울에 올리면 수평입니다. 왼쪽 물건은 그런 추 $@$개와, 오른쪽 물건은 그런 블록 $@$개와 각각 무게가 같습니다. 물건만 양쪽에 올리면 어느 쪽이 내려가며 두 물건의 차는 블록 몇 개의 무게인지 구하세요.",
    editions: [
      [3, 4, 10],
      [2, 5, 13],
      [3, 5, 11],
      [4, 4, 21],
    ] as const,
    answer: ([side, gap]: [string, number]) =>
      `${side}쪽이 내려감, 블록 ${n(gap)}개의 무게 차`,
    explain([group, blocksA, blocksB]) {
      const left = group * blocksA,
        side = left > blocksB ? "왼" : "오른",
        gap = Math.abs(left - blocksB);
      return [
        [side, gap],
        mark(
          `추와 블록을 올려 수평이므로 추 한 개를 블록 ${n(group)}개로 바꾸어도 무게가 같다. 추와 블록을 섞어 센 개수는 바로 비교할 수 없다.`,
          "추 한 개와 같은 블록의 수를 읽는다.",
          "추 한 개마다 무게가 같은 블록 묶음을 대응시킨다.",
          "추 한 개와 블록 한 개를 같은 것으로 센다.",
        ),
        mark(
          `왼쪽은 추마다 블록 ${n(group)}개를 대응시키면 블록 ${mul(group, blocksA)}개와 무게가 같다. 오른쪽은 이미 블록 ${n(blocksB)}개 기준이다.`,
          "왼쪽을 블록으로 바꾸는 계산을 세운다.",
          "블록 묶음을 추의 개수만큼 늘어놓고 전체 블록을 센다.",
          "왼쪽의 추와 오른쪽의 블록 수만 비교한다.",
        ),
        mark(
          `같은 블록의 수가 많은 ${side}쪽이 내려간다. 차이는 ${sub(Math.max(left, blocksB), Math.min(left, blocksB))}개이다.`,
          "블록 수를 비교해 내려가는 쪽을 정한다.",
          "가벼운 쪽에 더하는 블록을 하나씩 세어 수평이 되는 개수를 찾는다.",
          "무거운 쪽에 블록을 더 올리면 수평이 된다고 한다.",
        ),
      ];
    },
    solve([group, count, right]) {
      const left = Array.from({ length: count }, () => range(1, group)).flat()
        .length;
      const bigger = Math.max(left, right),
        smaller = Math.min(left, right);
      return [
        [left > right ? "왼" : "오른", bigger - smaller],
        [[group], [mul(group, count), right], [sub(bigger, smaller)]],
      ];
    },
  }),
  family({
    key: "between-two-tilts",
    lesson: 4,
    difficulty: "심화중",
    title: "반대 방향으로 기운 두 저울 사이의 무게",
    insight:
      "추를 물건과 함께 올린 쪽과 내려간 쪽을 각각 읽어 숨은 물건 무게의 아래·위 경계를 구하고, 엄격한 두 경계를 적용한다.",
    prerequisites: [p.subtract],
    prompt:
      "모든 추의 무게는 같습니다. 물건의 무게는 그 추 몇 개의 무게와 꼭 같습니다. 처음에 왼쪽 접시에 물건과 추 $@$개, 오른쪽 접시에 추 $@$개를 올렸더니 왼쪽이 내려갔습니다. 같은 왼쪽 접시에 물건과 추 $@$개, 오른쪽 접시에 추 $@$개를 올렸더니 이번에는 오른쪽이 내려갔습니다. 물건의 무게가 추 몇 개의 무게와 같은지 구하세요.",
    editions: [
      [3, 8, 2, 9],
      [5, 12, 3, 12],
      [3, 12, 4, 15],
      [4, 15, 2, 15],
    ] as const,
    answer: (count: number) => `추 ${n(count)}개의 무게`,
    explain([l1, r1, l2, r2]) {
      const low = r1 - l1,
        high = r2 - l2;
      return [
        low + 1,
        mark(
          `첫 저울은 물건이 있는 왼쪽이 내려갔다. 양쪽에서 추 ${n(l1)}개씩을 뺀다고 생각하면 물건은 남은 추 ${sub(r1, l1)}개보다 무겁다.`,
          "처음에 내려간 쪽이 더 무거움을 바르게 읽는다.",
          "물건 옆의 추를 빼고도 첫 기울기가 유지되는 비교 대상을 그린다.",
          "왼쪽이 내려간 기록을 물건이 더 가볍다는 뜻으로 읽는다.",
        ),
        mark(
          `둘째 저울은 오른쪽이 내려갔다. 양쪽에서 추 ${n(l2)}개씩을 빼면 물건은 남은 추 ${sub(r2, l2)}개보다 가볍다.`,
          "둘째 기록에서 물건 무게의 위쪽 경계를 구한다.",
          "물건을 올린 쪽에 추를 더한 결과가 어느 기준보다 작은지 식으로 설명한다.",
          "두 번째의 추를 오른쪽에만 남은 원래 개수 그대로 비교한다.",
        ),
        mark(
          `물건은 추 ${n(low)}개보다는 무겁고 ${n(high)}개보다는 가볍다. 온전한 추 개수로는 ${n(low + 1)}개 한 가지뿐이다. 끝의 두 개수는 그중 한 저울을 수평으로 만들므로 제외한다.`,
          "두 수 사이의 온전한 개수를 찾는다.",
          "후보 추를 물건 대신 각각 올려 처음과 둘째의 기울기를 확인한다.",
          "저울이 수평이 되는 경계의 개수를 답에 넣는다.",
        ),
      ];
    },
    solve([l1, r1, l2, r2]) {
      const count = only(
        range(1, r2).filter((x) => x + l1 > r1 && x + l2 < r2),
      );
      return [count, [[sub(r1, l1)], [sub(r2, l2)], [count]]];
    },
  }),
  family({
    key: "two-balanced-receipts",
    lesson: 4,
    difficulty: "심화중",
    title: "나 상자를 거쳐 가와 다의 무게를 비교하기",
    insight:
      "각 균형에서 한쪽에 더 얹은 추를 물건과 분리해 이웃한 두 무게 차를 얻고, 방향이 같은지 다른지 판단한다.",
    prerequisites: [p.subtract, p.add],
    prompt:
      "모든 추의 무게가 같습니다. 양팔저울의 양쪽에 가 상자와 추 $@$개, 나 상자와 추 $@$개를 각각 얹으니 수평입니다. 다음에는 나 상자와 추 $@$개, 다 상자와 추 $@$개를 각각 얹으니 수평입니다. 가와 다 중 어느 상자가 더 무거운지와 그 차가 추 몇 개의 무게인지 구하세요.",
    editions: [
      [3, 9, 7, 4],
      [6, 3, 4, 9],
      [4, 9, 2, 5],
      [2, 7, 9, 2],
    ] as const,
    answer: ([name, gap]: [string, number]) =>
      `${name} 상자가 추 ${n(gap)}개 무게만큼 더 무거움`,
    explain([ta, tb, tc, td]) {
      const an = tb - ta,
        nc = td - tc,
        difference = an + nc;
      const d1 = Math.abs(an),
        d2 = Math.abs(nc);
      const outcome = difference > 0 ? "가" : "다";
      return [
        [outcome, Math.abs(difference)],
        mark(
          `첫 수평 기록에서는 적은 수의 추를 양쪽에서 똑같이 내려도 균형이 맞는다. ${an > 0 ? "나" : "가"} 쪽에만 추 ${sub(Math.max(ta, tb), Math.min(ta, tb))}개가 남으므로 ${an > 0 ? "가가 나" : "나가 가"}보다 그만큼 무겁다.`,
          "첫 비교에서 가와 나 중 더 무거운 상자를 고른다.",
          "양쪽에서 같은 추를 짝지어 제외하고 남은 추로 차를 설명한다.",
          "더 많은 추가 필요한 쪽의 상자를 더 무겁다고 본다.",
        ),
        mark(
          `둘째 기록에도 같은 방법을 쓰면 ${nc > 0 ? "다" : "나"} 쪽에 추 ${sub(Math.max(tc, td), Math.min(tc, td))}개가 남는다. 따라서 ${nc > 0 ? "나가 다" : "다가 나"}보다 그만큼 무겁다.`,
          "둘째 비교에서 나와 다의 무게 차를 구한다.",
          "한쪽의 상자를 무게와 추의 묶음으로 다시 그린다.",
          "첫째 기록에 나온 나 쪽의 추 개수를 그대로 쓴다.",
        ),
        mark(
          `가에서 다까지 나를 기준으로 차이를 이어 본다. ${an * nc > 0 ? `두 비교의 방향이 같으므로 두 차를 더한 ${add(d1, d2)}개` : `두 비교의 방향이 다르므로 큰 차에서 작은 차를 뺀 ${sub(Math.max(d1, d2), Math.min(d1, d2))}개`}가 두 상자의 무게 차이다. ${an * nc > 0 ? (an > 0 ? "가가 나보다 무겁고 나도 다보다 무거우므로 가가 더 무겁다." : "다가 나보다 무겁고 나도 가보다 무거우므로 다가 더 무겁다.") : `가와 다는 모두 나보다 ${an > 0 ? "무겁다" : "가볍다"}. 나를 기준으로 ${an > 0 ? "더 멀리 있는" : "더 가까운"} ${outcome}가 더 무겁다.`}`,
          "차를 더할지 뺄지에 대한 이유를 쓴다.",
          "나의 무게를 가운데에 표시하고 양쪽 상자의 차를 같은 눈금 위에서 비교한다.",
          "비교 방향을 살피지 않고 두 차를 무조건 더한다.",
        ),
      ];
    },
    solve([ta, tb, tc, td]) {
      const base = 20;
      const a = only(range(1, 40).filter((x) => x + ta === base + tb));
      const c = only(range(1, 40).filter((x) => base + tc === x + td));
      const d1 = Math.abs(a - base),
        d2 = Math.abs(c - base),
        gap = Math.abs(a - c);
      const calculation =
        a > base === c > base
          ? sub(Math.max(d1, d2), Math.min(d1, d2))
          : add(d1, d2);
      return [
        [a > c ? "가" : "다", gap],
        [
          [sub(Math.max(ta, tb), Math.min(ta, tb))],
          [sub(Math.max(tc, td), Math.min(tc, td))],
          [calculation],
        ],
      ];
    },
  }),
  family({
    key: "balance-with-unused-tag",
    lesson: 4,
    difficulty: "심화상",
    title: "무게표 한 장을 남기고 세 물건 비교하기",
    insight:
      "다의 후보를 하나씩 놓아 수평을 맞출 두 물건의 합을 구한다. 그 합을 만드는 짝을 두 비교에서 정해진 순서로 걸러 낸다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "가, 나, 다 물건의 무게표는 서로 무게가 같은 추 $@$개, $@$개, $@$개, $@$개 중 서로 다른 세 장입니다. 한 장은 쓰지 않습니다. 양팔저울에 가와 나를 한쪽에, 다와 추 $@$개를 다른 쪽에 올리니 수평입니다. 가가 나보다 무겁고, 다가 가보다 무겁습니다. 가, 나, 다 물건의 무게표를 차례로 구하세요.",
    editions: [
      [3, 7, 8, 10, 5],
      [4, 6, 9, 10, 5],
      [5, 9, 12, 14, 7],
      [2, 8, 11, 14, 5],
    ] as const,
    answer: (values: number[]) =>
      `가, 나, 다 차례로 추 ${list(values)}개의 무게`,
    explain([w, x, y, z, extra]) {
      const tags = [w, x, y, z];
      const sums = tags.map((c) => c + extra);
      const candidates = tags.flatMap((c) =>
        tags.flatMap((b, i) =>
          tags
            .slice(i + 1)
            .filter((a) => a + b === c + extra && a !== c && b !== c)
            .map((a) => [a, b, c]),
        ),
      );
      const values = only(candidates.filter(([a, , c]) => a < c));
      return [
        values,
        mark(
          `저울이 수평이므로 가와 나를 합한 무게는 다에 추 ${n(extra)}개를 더한 무게와 같다. 다가 ${list(tags)}개 분량일 때 가와 나의 합은 각각 ${tags.map((c) => add(c, extra)).join(", ")}개 분량이다.`,
          "다의 후보 하나에 추를 더해 필요한 합을 구한다.",
          "가와 나의 합에서 저울 맞은편에 추가된 추의 무게를 빼어 다의 후보와 비교한다.",
          "저울에 더 얹은 추를 빠뜨린다.",
        ),
        mark(
          `각 경우에 다에 쓴 표를 제외하고 나머지 중 서로 다른 두 장으로 정해진 합을 만들 수 있는지 본다. 가가 나보다 무거우므로 큰 쪽을 가에 둔다. 그러면 가, 나, 다의 후보는 ${candidates.map((row) => `(${list(row)})`).join(", ")}이다. 그 밖의 합 ${list(sums.filter((sum) => !candidates.some(([a, b]) => a + b === sum)))}의 경우에는 남은 표에서 짝을 만들 수 없다.`,
          "수평과 가가 나보다 무겁다는 조건을 맞춘 후보를 하나 찾는다.",
          "가와 나의 가능한 짝을 차례로 만들고, 그 합에서 추가된 추 개수를 빼 다의 표를 대조한다.",
          "다에 이미 붙인 표를 가나 나에도 써서 합을 맞춘다.",
        ),
        mark(
          `다의 무게가 가의 무게보다 커야 하므로 각 후보에서 첫째 값과 셋째 값을 비교한다. 이 조건까지 지키는 값은 차례로 ${list(values)}이다.`,
          "수평 후보에서 다가 가보다 무거운 경우를 고른다.",
          "다가 가장 가벼운 후보라면 가와 나보다 무거울 수 없는 점을 적용해 후보를 제외한다.",
          "가와 나의 순서만 맞으면 최종 후보로 남긴다.",
        ),
      ];
    },
    solve([w, x, y, z, extra]) {
      const tags = [w, x, y, z];
      const candidates = tags.flatMap((a) =>
        tags.flatMap((b) =>
          tags
            .filter(
              (c) =>
                new Set([a, b, c]).size === 3 && a + b === c + extra && a > b,
            )
            .map((c) => [a, b, c]),
        ),
      );
      const values = only(candidates.filter(([a, , c]) => c > a));
      return [
        values,
        [
          tags.map((c) => add(c, extra)),
          candidates.map((row) => list(row)),
          [list(values)],
        ],
      ];
    },
  }),
  family({
    key: "only-one-test-weight",
    lesson: 4,
    difficulty: "심화상",
    title: "한 번 더 달아 꼭 구별할 수 있는 추 묶음",
    insight:
      "첫 저울 기록과 총무게 기록의 교집합에서 남은 두 후보를 찾고, 한 번의 비교 결과가 달라지는 기준을 모두 구한다.",
    prerequisites: [p.subtract, p.add],
    prompt:
      "가 물건과 나 물건의 무게를 모두 같은 추 개수로 나타낼 수 있습니다. 두 물건 합은 추 $@$개이고, 나는 추 $@$개, $@$개, $@$개 중 한 무게와 같습니다. 가를 왼쪽, 추 $@$개를 오른쪽에 올렸더니 왼쪽이 내려갔습니다. 가를 왼쪽에 두고 오른쪽의 추 개수만 바꾸어 한 번 더 잽니다. 나올 수 있는 어느 결과에서든 가의 무게를 반드시 알아내려면 오른쪽에 추를 몇 개 놓을 수 있는지 모두 구하세요.",
    editions: [
      [18, 5, 8, 9, 9],
      [20, 4, 9, 12, 10],
      [23, 7, 11, 12, 11],
      [26, 8, 11, 15, 13],
    ] as const,
    answer: (counts: number[]) => `추 ${list(counts)}개`,
    explain([total, n1, n2, n3, test]) {
      const high = total - n1,
        low = total - n2;
      const valid = range(low, high);
      return [
        valid,
        mark(
          `나의 무게를 전체에서 빼면 가의 후보는 추 ${sub(total, n1)}개, ${sub(total, n2)}개, ${sub(total, n3)}개이다. 첫 기록에서 가는 추 ${n(test)}개보다 무거웠으므로 ${n(low)}개와 ${n(high)}개 두 후보만 남는다.`,
          "가의 후보를 구하거나 첫 비교로 탈락하는 후보를 찾는다.",
          "전체 추를 두 몫으로 갈라 나의 세 후보마다 남는 몫을 찾고 첫 저울의 기울기와 비교한다.",
          "가의 무게를 구할 때 나의 세 후보를 동시에 뺀다.",
        ),
        mark(
          `추를 ${n(low)}개보다 적게 놓으면 두 후보에서 모두 왼쪽이 내려간다. ${n(high)}개보다 많이 놓으면 둘 다 오른쪽이 내려간다. 그러면 어느 결과가 나와도 후보 하나를 고를 수 없다.`,
          "한쪽 끝을 벗어난 추 개수는 두 후보에서 결과가 같다고 설명한다.",
          "두 후보의 무게를 표시하고 그 밖의 기준선을 두 후보와 차례로 비교한다.",
          "두 후보보다 큰 추를 올리면 두 결과가 서로 다를 것이라고 생각한다.",
        ),
        mark(
          `추를 ${n(low)}개나 ${n(high)}개 놓으면 한 후보에서만 수평이 된다. 그 사이에서는 작은 후보일 때 오른쪽, 큰 후보일 때 왼쪽이 내려간다. 따라서 ${list(valid)}개는 모두 가능하다.`,
          "두 후보의 사이 또는 한쪽 끝의 가능성을 올바르게 판단한다.",
          "추를 한 개씩 바꾸며 두 후보에 대한 저울 결과를 나란히 기록한다.",
          "두 후보와 무게가 같은 경우에는 수평으로 구별할 수 있음을 놓친다.",
        ),
      ];
    },
    solve([total, n1, n2, n3, test]) {
      const candidates = range(1, total - 1).filter(
        (x) => [n1, n2, n3].some((value) => value + x === total) && x > test,
      );
      requireCondition(candidates.length === 2);
      const [low, high] = candidates;
      const valid = range(1, total).filter(
        (k) => Math.sign(low - k) !== Math.sign(high - k),
      );
      return [
        valid,
        [
          [sub(total, n1), sub(total, n2), sub(total, n3)],
          [low, high],
          [list(valid)],
        ],
      ];
    },
  }),
];
