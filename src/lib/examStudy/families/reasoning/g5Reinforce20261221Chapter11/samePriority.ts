import {
  family,
  list,
  mark,
  math,
  only,
  proof,
  range,
  requireCondition,
  response,
  result,
  tex,
} from "./shared";

const peak = family({
  key: "kiln-shelf-peak",
  lesson: 1,
  difficulty: "심화하",
  title: "마지막 수량보다 먼저 확인해야 할 선반 최대 수량",
  insight:
    "입고 직후의 누적 수와 마지막 수를 구별해 처음 필요한 빈자리를 정한다.",
  prerequisites: ["e4-1-6-1-c2", "e3-1-1-3-c1"],
  prompt:
    "도예실 선반에 그릇 $@$개가 있습니다. 그릇 $@$개를 올리고 $@$개를 내린 뒤, 다시 $@$개를 올리고 $@$개를 내립니다. 선반을 바꾸지 않고 순서대로 작업하려면 작업 시작 때 최소 몇 개의 빈자리가 있어야 하는지, 언제 그릇이 가장 많아지는지와 함께 풀이 과정과 답을 쓰시오.",
  editions: [
    [24, 19, 13, 8, 7],
    [28, 17, 9, 16, 12],
    [32, 24, 18, 11, 9],
    [35, 15, 6, 19, 16],
  ],
  explain([start, a, b, c, d]) {
    const first = start + a,
      down = first - b,
      second = down + c,
      end = second - d;
    const places = Math.max(first, second) - start;
    const when = first > second ? "처음 올린 직후" : "다시 올린 직후";
    return response(
      `${math(places)}개, ${when}`,
      mark(
        `처음 올린 직후에는 ${math(`${start}+${a}=${first}`)}개이다. 그릇을 내리면 ${math(`${first}-${b}=${down}`)}개가 된다.`,
        "처음 올린 직후의 수를 구했다.",
        "처음 수를 기준으로 얼마나 늘거나 줄었는지 기록해도 된다.",
        "처음 내리는 양까지 한 번에 빼고 첫 입고 직후를 빠뜨림",
      ),
      mark(
        `다시 올리면 ${math(`${down}+${c}=${second}`)}개이고 마지막에는 ${math(`${second}-${d}=${end}`)}개이다. 내릴 때는 수가 줄고 처음 수는 첫 입고 직후보다 작으므로 ${list([first, second])} 중 큰 쪽이 가장 많은 때이다.`,
        "다시 올린 직후의 수를 구했다.",
        "두 입고 직후의 차를 그 사이에 내리고 올린 양의 차로 구해도 된다.",
        "마지막 수량만으로 필요한 자리를 정함",
      ),
      mark(
        `가장 많은 때는 ${when}이다. 그때의 수에서 처음 놓여 있던 수를 빼면 ${math(`${Math.max(first, second)}-${start}=${places}`)}이므로 빈자리가 최소 ${math(places)}개 필요하다.`,
        "최대 수량이 나타나는 때를 골랐다.",
        "처음보다 늘어난 양 가운데 가장 큰 값을 사용해도 된다.",
        "최대 수량 전체를 처음 빈자리 수로 답함",
      ),
    );
  },
  check([start, a, b, c, d]) {
    const offsets = [0, a, a - b, a - b + c, a - b + c - d];
    const peak = Math.max(...offsets);
    const time = only(offsets.flatMap((n, i) => (n === peak ? [i] : [])));
    requireCondition(
      offsets.every((n) => start + n >= 0) && (time === 1 || time === 3),
    );
    return proof(
      `${math(peak)}개, ${time === 1 ? "처음 올린 직후" : "다시 올린 직후"}`,
      [result(start + offsets[1]), result(start + offsets[2])],
      [start + offsets[3], result(start + offsets[4])],
      peak,
    );
  },
});

const reverse = family({
  key: "sample-set-rewind",
  lesson: 1,
  difficulty: "심화하",
  title: "전시한 묶음 기록에서 처음 종자 수 되짚기",
  insight:
    "일부 용기의 전체량에서 한 용기의 몫을 먼저 찾은 뒤 나누기 전의 전체량을 복원한다.",
  prerequisites: ["e3-1-3-2-c1", "e4-1-3-5-c2"],
  prompt:
    "같은 종류의 씨앗을 병 $@$개에 남김없이 똑같이 담았습니다. 그중 병 $@$개에 든 씨앗만 꺼내어 전시하니 전시한 씨앗은 모두 $@$알이었습니다. 처음 씨앗이 몇 알이었는지와 처음 씨앗 수에서 전시 수를 구하는 순서를 풀이 과정과 함께 쓰시오.",
  editions: [
    [9, 4, 56],
    [11, 6, 108],
    [8, 3, 57],
    [13, 5, 85],
  ],
  explain([bottles, used, displayed]) {
    const each = displayed / used,
      total = each * bottles;
    return response(
      `${math(total)}알`,
      mark(
        `전시한 씨앗을 거꾸로 병에 담으면 병 ${math(used)}개에 똑같이 들어간다. 한 병에는 ${math(tex`${displayed}\div${used}=${each}`)}알이 들어 있었다.`,
        "전시한 병의 수로 나누는 식을 세웠다.",
        "한 병에 담긴 수에 전시한 병 수를 곱해 전시 수와 같게 해도 된다.",
        "전시한 수를 처음의 병 수로 나눔",
      ),
      mark(
        `처음에는 같은 양이 병 ${math(bottles)}개에 들어 있었으므로 처음 씨앗은 ${math(tex`${each}\times${bottles}=${total}`)}알이다.`,
        "한 병의 양에 처음의 병 수를 곱한다고 설명했다.",
        "전시하지 않은 병에도 같은 양이 들었다는 것을 이용해 전시하지 않은 양을 구해 더해도 된다.",
        "한 병의 씨앗 수를 처음 전체 수로 답함",
      ),
      mark(
        `처음 씨앗 수가 주어졌다면 ${math(tex`${total}\div${bottles}\times${used}`)}에서 왼쪽의 나눗셈으로 먼저 한 병의 ${math(each)}알을 구한다. 여기에 전시한 병 수를 곱하면 ${math(displayed)}알이 되어 기록과 일치한다.`,
        "나눗셈 뒤에 곱셈을 한다고 썼다.",
        "두 계산의 순서를 설명한 뒤 각각의 값으로 확인해도 된다.",
        "앞의 전체를 두 병 수의 곱으로 나눔",
      ),
    );
  },
  check([bottles, used, displayed]) {
    requireCondition(used < bottles);
    const each = only(
      range(1, displayed).filter((n) => n * used === displayed),
    );
    const total = displayed + (bottles - used) * each;
    return proof(`${math(total)}알`, result(each), result(total), [
      each,
      displayed,
    ]);
  },
});

const grossNet = family({
  key: "two-door-crate-log",
  lesson: 1,
  difficulty: "심화중",
  title: "두 문을 지난 전체와 창고의 순변화에서 입출고 수 복원",
  insight:
    "총이동량에는 두 방향 수가 모두 더해지고 재고에는 반대 방향으로 반영된다.",
  prerequisites: ["e4-1-6-4-c2", "e3-1-3-1-c1"],
  prompt:
    "공방 창고에 나무 상자가 처음에 $@$개 있었습니다. 아침에 한 번 상자를 들이고 오후에 한 번 상자를 내보내니 $@$개가 남았습니다. 문을 지난 상자는 들어온 것과 나간 것을 모두 합쳐 $@$개였습니다. 두 번의 이동 외에 수가 바뀌지 않았을 때 들인 상자 수와 내보낸 상자 수를 각각 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [48, 64, 52],
    [56, 44, 62],
    [43, 58, 75],
    [70, 52, 82],
  ],
  explain([start, end, moved]) {
    const gap = Math.abs(end - start),
      shared = (moved - gap) / 2;
    const incoming = shared + (end > start ? gap : 0),
      outgoing = moved - incoming;
    const larger = end > start ? "들인 수" : "내보낸 수";
    return response(
      `들인 상자 ${math(incoming)}개, 내보낸 상자 ${math(outgoing)}개`,
      mark(
        `재고 기록은 처음 수에 들인 수를 더하고 내보낸 수를 뺀 것이다. 처음 ${math(start)}개와 나중 ${math(end)}개의 차가 ${math(gap)}개이므로 ${larger}가 ${math(gap)}개 더 많다.`,
        "어느 방향의 상자가 더 많은지 판단했다.",
        "처음 수와 나중 수를 수직선에 표시해 늘거나 줄어든 양을 구해도 된다.",
        "문을 지난 상자의 합을 재고의 변화량으로 봄",
      ),
      mark(
        `문을 지난 ${math(moved)}개에서 많은 쪽의 초과분 ${math(gap)}개를 빼면 ${math(`${moved}-${gap}=${moved - gap}`)}개이다. 이제 두 방향의 수가 같으므로 두 방향에 각각 ${math(tex`${moved - gap}\div2=${shared}`)}개가 해당한다.`,
        "전체 이동 수에서 두 수의 차를 뺐다.",
        "두 방향의 수를 길이로 비교하여 같은 부분 두 개와 더 긴 부분을 나누어 보아도 된다.",
        "초과분을 빼지 않고 전체 이동량을 반으로 나눔",
      ),
      mark(
        `더 많은 ${larger}에 초과분을 되돌리면 ${math(`${shared}+${gap}=${shared + gap}`)}개이다. 들인 수와 내보낸 수의 합은 ${math(`${incoming}+${outgoing}=${moved}`)}이고 재고도 ${math(`${start}+${incoming}-${outgoing}=${end}`)}가 되어 두 기록에 맞는다.`,
        "작은 쪽 수에 차를 더해 큰 쪽 수를 구했다.",
        "두 수를 정한 뒤 합과 재고를 각각 대입해 검산해도 된다.",
        "들인 수와 내보낸 수의 방향을 바꿈",
      ),
    );
  },
  check([start, end, moved]) {
    const incoming = only(
      range(1, moved - 1).filter((n) => start + n - (moved - n) === end),
    );
    const outgoing = moved - incoming;
    return proof(
      `들인 상자 ${math(incoming)}개, 내보낸 상자 ${math(outgoing)}개`,
      Math.abs(incoming - outgoing),
      [
        result(Math.min(incoming, outgoing)),
        result(2 * Math.min(incoming, outgoing)),
      ],
      [math(`${incoming}+${outgoing}=${moved}`), result(end)],
    );
  },
});

const intermediate = family({
  key: "packing-middle-count",
  lesson: 1,
  difficulty: "심화중",
  title: "중간 수량 범위로 두 번의 포장 기준 찾기",
  insight:
    "두 번의 나눗셈에서 최종 한 상자에 속하는 수를 먼저 구하고 중간 봉지 수로 나누는 순서를 제한한다.",
  prerequisites: ["e3-1-3-2-c2", "e4-1-3-5-c2", "e4-1-6-5-c2"],
  prompt:
    "단추 $@$개를 먼저 봉지마다 같은 수로 담고, 다시 상자마다 같은 수의 봉지를 담았더니 상자 $@$개가 나왔습니다. 단추와 봉지는 남지 않았습니다. 한 봉지에는 $2$개부터 $7$개까지 담을 수 있고, 포장 중 봉지는 $@$개 이상 $@$개 이하였다고 합니다. 한 봉지의 단추 수와 한 상자의 봉지 수를 구하고 두 포장 기준이 하나로 정해지는 까닭을 쓰시오.",
  editions: [
    [120, 5, 35, 45],
    [180, 6, 33, 40],
    [150, 5, 47, 53],
    [210, 5, 29, 33],
  ],
  explain([total, boxes, low, high]) {
    const perBox = total / boxes;
    const bagsOfBox = range(2, 7).filter((n) => perBox % n === 0);
    const middle = bagsOfBox.map((n) => total / n);
    const perBag = only(
      bagsOfBox.filter((_, i) => low <= middle[i] && middle[i] <= high),
    );
    const bags = perBox / perBag;
    return response(
      `한 봉지 ${math(perBag)}개, 한 상자 ${math(bags)}봉지`,
      mark(
        `상자마다 같은 수의 봉지가 있고 봉지마다 단추 수가 같으므로 한 상자에는 ${math(tex`${total}\div${boxes}=${perBox}`)}개의 단추가 들어 있다.`,
        "한 상자에 든 단추 수를 계산하는 식을 세웠다.",
        "상자 수를 곱하면 전체가 되는 한 상자 단추 수를 찾아도 된다.",
        "상자 개수를 한 상자에 담을 봉지 수로 사용함",
      ),
      mark(
        `한 봉지 단추 수로 한 상자의 단추 ${math(perBox)}개를 나눌 때 남지 않아야 한다. ${math(2)}개부터 ${math(7)}개까지 차례로 나누어 보면 가능한 한 봉지 단추 수는 ${list(bagsOfBox)}개이다. 이 수들로 전체 ${math(total)}개를 각각 나누면 중간 봉지 수는 차례로 ${list(middle)}개이다.`,
        "한 상자의 단추 수를 남김없이 나누는 후보를 찾았다.",
        "후보를 한 봉지 수와 한 상자 봉지 수의 곱이 맞는지 조사해 골라도 된다.",
        "두 번 포장하는 전체 조건을 확인하지 않고 단추 총수만 나누어떨어지는 후보를 모두 남김",
      ),
      mark(
        `중간 봉지 수가 ${math(low)}개 이상 ${math(high)}개 이하이려면 한 봉지에 ${math(perBag)}개씩 담아야 한다. 한 상자에는 ${math(tex`${perBox}\div${perBag}=${bags}`)}봉지가 들어가며, ${math(tex`${total}\div${perBag}\div${bags}=${boxes}`)}로 상자 수도 확인된다.`,
        "범위에 들어가는 중간 봉지 수를 골랐다.",
        "범위에 든 봉지 수를 상자 수로 나누어 마지막 포장 수를 구해도 된다.",
        "봉지 수 범위를 한 상자의 단추 수에 적용함",
      ),
    );
  },
  check([total, boxes, low, high]) {
    const complete = range(2, 7).flatMap((size) =>
      total % size === 0 && (total / size) % boxes === 0
        ? [[size, total / size, total / size / boxes]]
        : [],
    );
    const [size, , bags] = only(
      complete.filter(([, mid]) => mid >= low && mid <= high),
    );
    return proof(
      `한 봉지 ${math(size)}개, 한 상자 ${math(bags)}봉지`,
      result(total / boxes),
      complete.map(([, mid]) => mid),
      [size, result(bags)],
    );
  },
});

const dockPairs = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
] as const;
const actionNames = ["가", "나", "다", "라"];
const pairLabel = (left: number, right: number) =>
  `${actionNames[left]}·${actionNames[right]}`;
const pairAnswer = (labels: string[]) =>
  `${math(labels.length)}가지 (${labels.join(", ")})`;

const schedules = family({
  key: "bounded-gallery-transfers",
  lesson: 1,
  difficulty: "심화상",
  title: "상한과 하한을 지키는 두 번의 반입 위치",
  insight:
    "반입 자리 조합을 빠짐없이 분류하고 중간 재고를 순서대로 추적해 탈락 시점을 찾는다.",
  prerequisites: ["e4-1-6-1-c2", "e3-1-1-3-c1"],
  prompt:
    "전시 준비실에 받침대 $@$개가 있습니다. 가, 나, 다, 라 순서로 옮기는 받침대는 각각 $@$, $@$, $@$, $@$개입니다. 같은 차례에는 그 수를 전부 들이거나 전부 내며, 네 차례 중 두 차례만 들입니다. 매 차례 직후 받침대가 $@$개 이상 $@$개 이하이도록 들이는 두 차례를 고르는 방법을 모두 쓰고, 몇 가지인지 풀이 과정과 함께 쓰시오.",
  editions: [
    [26, 10, 9, 6, 12, 19, 38],
    [24, 11, 13, 7, 6, 12, 32],
    [16, 3, 7, 10, 8, 6, 28],
    [25, 5, 11, 7, 10, 14, 38],
  ],
  explain([start, a, b, c, d, low, high]) {
    const rows = dockPairs.map(([left, right]) => {
      let stock = start;
      const counts = [a, b, c, d].map(
        (n, i) => (stock += i === left || i === right ? n : -n),
      );
      return {
        label: pairLabel(left, right),
        counts,
        violation: counts.findIndex((n) => n < low || high < n),
      };
    });
    const accepted = rows.filter((row) => row.violation === -1);
    const trace = (row: (typeof rows)[number]) =>
      `${row.label}에 들이면 차례로 ${list(row.counts.slice(0, row.violation === -1 ? 4 : row.violation + 1))}개${row.violation === -1 ? "가 되어 범위를 지킨다." : `가 되며 ${actionNames[row.violation]} 직후의 ${math(row.counts[row.violation])}개가 범위를 벗어난다.`}`;
    return response(
      pairAnswer(accepted.map((row) => row.label)),
      mark(
        `더 이른 반입이 가이면 가·나, 가·다, 가·라가 된다. 더 이른 반입이 나이면 나·다, 나·라가 되고, 더 이른 반입이 다이면 다·라만 나온다. 이 ${math(6)}가지가 반입 자리를 두 곳 고르는 모든 방법이다.`,
        "반입 자리의 짝을 네 가지 이상 중복 없이 썼다.",
        "네 차례를 표의 가로와 세로에 적고 이른 차례와 늦은 차례의 짝만 찾아도 된다.",
        "같은 두 반입 자리를 두 순서로 세거나 빠뜨림",
      ),
      mark(
        `차례대로 들이는 수는 더하고 내는 수는 뺀다. 가·나가 반입이면 나 직후까지는 ${math(`${start}+${a}+${b}=${start + a + b}`)}가 된다. ${rows.slice(0, 3).map(trace).join(" ")}`,
        "가에서 들이는 후보 중 적어도 한 가지의 중간 수량을 모두 확인했다.",
        "각 후보의 덧셈과 뺄셈을 하나의 연속된 식으로 쓰고 중간값을 표시해도 된다.",
        "마지막 수만 범위에 있으면 된다고 판단함",
      ),
      mark(
        `${rows.slice(3).map(trace).join(" ")} 매 차례 직후가 ${math(low)}개 이상 ${math(high)}개 이하인 경우는 ${accepted.map((row) => row.label).join(", ")}이므로 모두 ${math(accepted.length)}가지이다.`,
        "가에서 들이지 않는 후보의 재고를 일부 확인했다.",
        "범위를 처음 벗어난 차례에서 해당 후보의 검사를 멈추어도 된다.",
        "경계에 있는 수량을 허용하지 않음",
      ),
    );
  },
  check([start, a, b, c, d, low, high]) {
    const goods = [a, b, c, d];
    const accepted: string[] = [];
    for (let mask = 0; mask < 16; mask++) {
      const chosen = range(0, 3).filter((i) => mask & (1 << i));
      if (chosen.length !== 2) continue;
      const balances = goods.map(
        (_, i) =>
          start +
          goods
            .slice(0, i + 1)
            .reduce(
              (n, change, j) => n + (chosen.includes(j) ? change : -change),
              0,
            ),
      );
      if (balances.every((n) => low <= n && n <= high))
        accepted.push(pairLabel(chosen[0], chosen[1]));
    }
    accepted.sort();
    return proof(
      pairAnswer(accepted),
      ["가·나", "나·라", "다·라"],
      ["가·나", "가·다", "가·라", result(start + a + b)],
      ["나·다", "다·라", math(accepted.length)],
    );
  },
});

const calibration = family({
  key: "two-machine-calibration",
  lesson: 1,
  difficulty: "심화상",
  title: "두 가공 순서가 요구하는 가장 작은 공통 투입량",
  insight:
    "한 기계의 중간 몫에서 투입 후보를 만들고 다른 기계의 정확한 나눗셈과 출고 범위로 거른다.",
  prerequisites: ["e4-1-3-5-c1", "e4-1-6-3-c2", "e3-1-3-2-c1"],
  prompt:
    "두 장치에 같은 수의 조각을 각각 넣습니다. 가 장치는 넣은 수를 $@$로 나눈 다음 $@$배로 늘리며, 나온 조각 수가 $@$개 이상 $@$개 이하여야 합니다. 나 장치는 넣은 수를 $@$배로 늘린 다음 $@$로 나누며, 나온 조각 수가 $@$개 이상 $@$개 이하여야 합니다. 두 장치에서 나눗셈이 모두 나누어떨어지게 하려면 각각 최소 몇 개를 넣어야 하는지와 그때 두 장치에서 나오는 조각 수를 풀이 과정과 함께 쓰시오.",
  editions: [
    [8, 5, 21, 59, 6, 9, 21, 34],
    [5, 2, 17, 27, 2, 4, 13, 28],
    [5, 4, 13, 39, 2, 6, 15, 21],
    [6, 4, 9, 31, 6, 8, 24, 37],
  ],
  explain([d, m, low, high, k, b, lo, hi]) {
    const quotients = range(Math.ceil(low / m), Math.floor(high / m));
    const candidates = quotients.map((q) => q * d);
    const exact = candidates.filter((n) => (n * k) % b === 0);
    const size = exact.find((n) => lo <= (n * k) / b && (n * k) / b <= hi);
    requireCondition(size !== undefined);
    const first = (size / d) * m,
      second = (size * k) / b;
    return response(
      `각각 ${math(size)}개, 가 ${math(first)}개, 나 ${math(second)}개`,
      mark(
        `가의 나눗셈 몫은 자연수이며 그 몫을 ${math(m)}배한 값이 ${math(low)}개 이상 ${math(high)}개 이하여야 한다. 이 범위 안의 ${math(m)}배를 만드는 몫은 ${list(quotients)}이다. 각 몫에 ${math(d)}를 곱하면 넣을 수 있는 조각 수는 ${list(candidates)}개이다.`,
        "가의 출고 범위를 몫의 범위로 바꾸었다.",
        "가에 넣는 조각 수를 나누는 수씩 늘리면서 출고 범위를 확인해도 된다.",
        "범위에 든 출고량 전부를 투입 후보로 사용함",
      ),
      mark(
        `나에서는 투입 후보를 ${math(k)}배한 값 ${list(candidates.map((n) => n * k))}을 각각 ${math(b)}로 나눈다. 나누어떨어지는 투입량과 그 몫은 차례로 ${exact.map((n) => `${math(n)}개일 때 ${math((n * k) / b)}개`).join(", ")}이다.`,
        "나에 넣는 후보를 곱한 뒤 나누어떨어지는 경우를 일부 찾았다.",
        "나누어떨어질 때 몫에 나누는 수를 곱해 원래 값과 맞는지 보아도 된다.",
        "나에서 곱하기 전의 투입량을 먼저 나누어떨어짐 조건에 적용함",
      ),
      mark(
        `나의 출고 범위 ${math(lo)}개 이상 ${math(hi)}개 이하를 적용하면 가장 작은 투입량은 ${math(size)}개이다. 가에서는 ${math(tex`${size}\div${d}=${size / d}`)} 뒤에 ${math(tex`${size / d}\times${m}=${first}`)}를, 나에서는 ${math(tex`${size}\times${k}=${size * k}`)} 뒤에 ${math(tex`${size * k}\div${b}=${second}`)}를 계산한다.`,
        "나의 범위에 들어가는 가장 작은 후보를 골랐다.",
        "두 장치의 출력 범위를 동시에 만족하는 후보만 표시하고 가장 작은 것을 고를 수 있다.",
        "두 범위 중 하나만 만족하는 가장 작은 수를 고름",
      ),
    );
  },
  check([d, m, low, high, k, b, lo, hi]) {
    const firstValid = range(1, high * d).filter(
      (n) => n % d === 0 && low * d <= n * m && n * m <= high * d,
    );
    const secondExact = firstValid.filter((n) => (n * k) % b === 0);
    const accepted = secondExact.filter(
      (n) => lo * b <= n * k && n * k <= hi * b,
    );
    requireCondition(accepted.length > 0);
    const size = accepted[0],
      first = (size * m) / d,
      second = (size * k) / b;
    return proof(
      `각각 ${math(size)}개, 가 ${math(first)}개, 나 ${math(second)}개`,
      firstValid,
      secondExact.map((n) => (n * k) / b),
      [size, result(first), result(second)],
    );
  },
});

export const samePriority = [
  peak,
  reverse,
  grossNet,
  intermediate,
  schedules,
  calibration,
];
