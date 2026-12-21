import {
  family,
  mark,
  math,
  list,
  only,
  proof,
  range,
  requireCondition,
  response,
  result,
  tex,
} from "./shared";

const defects = family({
  key: "repeated-defect-stock",
  lesson: 2,
  difficulty: "심화하",
  title: "상자마다 빠진 수를 다시 반영하는 재고 정정",
  insight:
    "여러 상자에 반복되는 누락량만 합산하고 낱개의 입고와 사용은 한 번씩 반영한다.",
  prerequisites: ["e4-1-6-3-c2", "e4-1-6-4-c1"],
  prompt:
    "자석이 한 상자에 $@$개씩 들어 있다고 기록된 상자 $@$개와 낱개 자석 $@$개를 받았습니다. 살펴보니 모든 상자에 기록보다 $@$개씩 적게 들어 있었습니다. 받은 자석 중 $@$개를 썼습니다. 상자가 모두 찼다고 생각하고 적은 남은 수를 몇 개 줄여야 하는지와 실제 남은 수를 각각 풀이 과정과 함께 쓰시오.",
  editions: [
    [12, 5, 9, 2, 14],
    [15, 4, 16, 3, 19],
    [14, 7, 8, 4, 26],
    [18, 6, 11, 3, 25],
  ],
  explain([size, boxes, loose, defect, used]) {
    const book = size * boxes + loose - used,
      gap = defect * boxes,
      actual = book - gap;
    return response(
      `${math(gap)}개 줄여서 ${math(actual)}개`,
      mark(
        `기록대로라면 상자에 든 자석이 먼저 ${math(tex`${size}\times${boxes}=${size * boxes}`)}개이다. 낱개 ${math(loose)}개를 더하고 사용한 ${math(used)}개를 빼면 ${math(`${size * boxes}+${loose}-${used}=${book}`)}개이다.`,
        "기록상 상자에 든 전체 자석 수를 구했다.",
        "상자의 수량을 먼저 곱하고 낱개를 더한 뒤 사용분을 빼는 혼합식을 써도 된다.",
        "낱개로 받은 양을 상자마다 더함",
      ),
      mark(
        `빠진 수는 모든 상자에 ${math(defect)}개씩 반복되므로 ${math(tex`${defect}\times${boxes}=${gap}`)}개이다. 낱개로 받은 수와 사용한 수는 장부와 실제에서 같아서 차이에 영향을 주지 않는다.`,
        "한 상자의 누락 수에 상자 수를 곱하는 식을 세웠다.",
        "가득 찬 상자들의 전체 수와 실제 상자들의 전체 수를 따로 구해 빼도 된다.",
        "한 상자에서 빠진 수만 장부에서 뺌",
      ),
      mark(
        `따라서 장부의 남은 수를 ${math(gap)}개 줄여 ${math(`${book}-${gap}=${actual}`)}개로 고친다.`,
        "장부 수에서 빠진 자석 수를 빼야 한다고 설명했다.",
        "실제로 한 상자에 있는 양으로 최종 장부를 다시 계산해도 된다.",
        "장부 수에 누락분을 더함",
      ),
    );
  },
  check([size, boxes, loose, defect, used]) {
    const actualBoxes = (size - defect) * boxes;
    const actual = actualBoxes + loose - used;
    const gap = size * boxes + loose - used - actual;
    requireCondition(actual > 0 && defect < size);
    return proof(
      `${math(gap)}개 줄여서 ${math(actual)}개`,
      [result(size * boxes), result(size * boxes + loose - used)],
      result(gap),
      result(actual),
    );
  },
});

const transfers = family({
  key: "common-share-personal-transfer",
  lesson: 2,
  difficulty: "심화하",
  title: "공동 배분과 두 사람 사이 이동이 남기는 차이",
  insight:
    "공통 몫은 두 사람의 차를 바꾸지 않지만 한쪽에서 다른 쪽으로 건네면 양쪽 수가 함께 변한다.",
  prerequisites: ["e3-1-3-1-c1", "e4-1-6-4-c2"],
  prompt:
    "하늬에게 띠종이 $@$장, 나래에게 띠종이 $@$장이 있습니다. 하늬와 나래를 포함한 학생 $@$명이 새 띠종이 $@$장을 남김없이 똑같이 나누어 받았습니다. 그 뒤 하늬가 자기 띠종이 $@$장을 나래에게 주었습니다. 두 학생이 가진 띠종이 수를 각각 구하고, 누가 몇 장 더 가지는지 풀이 과정과 답을 쓰시오.",
  editions: [
    [34, 17, 6, 78, 5],
    [29, 22, 5, 85, 6],
    [41, 26, 8, 96, 4],
    [38, 31, 7, 98, 8],
  ],
  explain([a, b, people, total, moved]) {
    const q = total / people,
      first = a + q - moved,
      second = b + q + moved;
    const more = first > second ? "하늬" : "나래",
      gap = Math.abs(first - second);
    return response(
      `하늬 ${math(first)}장, 나래 ${math(second)}장, ${more}가 ${math(gap)}장 더 가진다.`,
      mark(
        `새 띠종이는 ${math(people)}명이 나누므로 각자 ${math(tex`${total}\div${people}=${q}`)}장씩 받는다. 이 몫을 두 사람에게 각각 더한다.`,
        "같은 몫을 받는 학생 수로 나눈다고 설명했다.",
        "한 사람 몫에 학생 수를 곱하면 배분한 전체량이 되는지 확인해도 된다.",
        "하늬와 나래 두 사람만 새 띠종이를 나눈다고 봄",
      ),
      mark(
        `옮긴 ${math(moved)}장은 하늬에게서 빠지고 나래에게 들어간다. 그러므로 하늬는 ${math(`${a}+${q}-${moved}=${first}`)}장, 나래는 ${math(`${b}+${q}+${moved}=${second}`)}장을 가진다.`,
        "한 학생의 마지막 수를 바르게 계산했다.",
        "공동 몫을 받기 전 두 사람 사이에서 같은 수를 옮긴 결과로 계산해도 된다.",
        "준 사람의 수만 줄이고 받은 사람의 수는 늘리지 않음",
      ),
      mark(
        `공동 몫을 똑같이 더하는 동안에는 처음 두 사람의 차이 ${math(a - b)}장이 그대로이다. 하늬가 준 뒤에는 하늬 쪽에서 ${math(moved)}장 줄고 나래 쪽에서 ${math(moved)}장 늘어, 마지막에는 ${more}가 ${math(gap)}장 더 가진다.`,
        "마지막 두 수의 대소와 차이 중 하나를 바르게 구했다.",
        "마지막 두 수에서 작은 수를 큰 수에서 빼어 차를 확인해도 된다.",
        "한쪽의 변화량만 처음 차에 반영함",
      ),
    );
  },
  check([a, b, people, total, moved]) {
    requireCondition(total % people === 0 && a > b && a - b !== moved * 2);
    const afterA = a - moved,
      afterB = b + moved;
    const share = only(range(1, total).filter((n) => n * people === total));
    const gap = Math.abs(afterB - afterA),
      more = afterA > afterB ? "하늬" : "나래";
    return proof(
      `하늬 ${math(afterA + share)}장, 나래 ${math(afterB + share)}장, ${more}가 ${math(gap)}장 더 가진다.`,
      result(share),
      [result(afterA + share), result(afterB + share)],
      [gap, more],
    );
  },
});

const mixed = family({
  key: "all-small-crate-baseline",
  lesson: 2,
  difficulty: "심화중",
  title: "작은 상자만 있다고 가정해 두 상자 종류의 수량 복원",
  insight:
    "낱개의 증감을 되돌려 상자 속 총수를 복원하고 큰 상자 한 개가 늘리는 차로 상자 구성을 정한다.",
  prerequisites: ["e4-1-6-3-c2", "e3-1-3-2-c1"],
  prompt:
    "동아리에서 작은 상자와 큰 상자를 합쳐 $@$상자를 받았습니다. 작은 상자에는 배지 $@$개, 큰 상자에는 배지 $@$개가 들어 있었습니다. 상자를 모두 열어 낱개 배지 $@$개와 합치고 흠집 있는 배지 $@$개를 빼니 쓸 수 있는 배지가 $@$개였습니다. 받은 작은 상자와 큰 상자가 각각 몇 상자인지 풀이 과정과 답을 쓰시오.",
  editions: [
    [9, 6, 10, 7, 5, 72],
    [8, 5, 12, 9, 4, 66],
    [11, 4, 9, 8, 6, 76],
    [10, 7, 13, 5, 6, 99],
  ],
  explain([count, small, big, loose, broken, final]) {
    const boxed = final + broken - loose,
      base = count * small,
      step = big - small,
      diff = boxed - base,
      large = diff / step;
    return response(
      `작은 상자 ${math(count - large)}개, 큰 상자 ${math(large)}개`,
      mark(
        `흠집 있어 뺀 배지를 되돌려 더하고, 따로 합친 낱개를 빼면 상자에 들어 있던 배지는 ${math(`${final}+${broken}-${loose}=${boxed}`)}개이다.`,
        "흠집 때문에 뺀 배지를 먼저 더했다.",
        "상자 속 배지에 낱개를 더하고 흠집분을 빼면 마지막 수가 된다는 관계를 거꾸로 따라가도 된다.",
        "흠집분을 다시 빼거나 낱개를 한 번 더 더함",
      ),
      mark(
        `모두 작은 상자라고 하면 배지는 ${math(tex`${small}\times${count}=${base}`)}개이다. 실제 상자 속은 ${math(`${boxed}-${base}=${diff}`)}개 더 많고 작은 상자를 큰 상자로 하나 바꿀 때마다 ${math(`${big}-${small}=${step}`)}개씩 늘어난다.`,
        "전부 작은 상자로 채웠을 때의 배지 수를 구했다.",
        "전부 큰 상자로 가정하고 작은 상자로 바꾸며 줄어드는 수를 보아도 된다.",
        "큰 상자로 바꿀 때 큰 상자의 배지 수만큼 그대로 늘어난다고 봄",
      ),
      mark(
        `따라서 큰 상자는 ${math(tex`${diff}\div${step}=${large}`)}개, 작은 상자는 ${math(`${count}-${large}=${count - large}`)}개이다. 큰 상자가 하나 달라질 때마다 배지 수가 ${math(step)}개씩 다르므로 다른 구성으로 ${math(boxed)}개를 만들 수 없다.`,
        "늘어난 수를 한 번 바꿀 때의 차이로 나누었다.",
        "가능한 상자 구성을 순서대로 적어 배지 수가 같은 경우가 하나임을 보여도 된다.",
        "늘어난 배지 수를 상자 수로 답함",
      ),
    );
  },
  check([count, small, big, loose, broken, final]) {
    const large = only(
      range(0, count).filter(
        (n) => (count - n) * small + n * big + loose - broken === final,
      ),
    );
    const boxed = (count - large) * small + large * big;
    return proof(
      `작은 상자 ${math(count - large)}개, 큰 상자 ${math(large)}개`,
      result(boxed),
      [
        result(count * small),
        result(big - small),
        result(boxed - count * small),
      ],
      [result(large), result(count - large)],
    );
  },
});

const fixedAttendance = family({
  key: "attendance-from-share-increase",
  lesson: 2,
  difficulty: "심화중",
  title: "개인 기록의 차이에서 공동 배분 인원 복원",
  insight:
    "개인 몫의 차에서 따로 받은 양과 사용량의 변화를 걷어 내고 전체 증가량을 몫 증가량과 연결한다.",
  prerequisites: ["e5-1-1-1-c1", "e3-1-3-2-c2"],
  prompt:
    "화요일에는 물감 통 $@$개를 모둠원들이 남김없이 똑같이 나누었습니다. 유나는 자기 몫에 $@$개를 따로 더 받아 $@$개를 썼습니다. 수요일에는 같은 모둠원들이 물감 통 $@$개를 남김없이 똑같이 나누었고, 유나는 자기 몫에 $@$개를 따로 더 받아 $@$개를 썼습니다. 빈 바구니에서 시작한 유나의 마지막 물감 통 수가 수요일에 화요일보다 $@$개 많았습니다. 모둠원 수와 화요일 유나의 마지막 물감 통 수를 풀이 과정과 함께 쓰시오.",
  editions: [
    [72, 6, 4, 108, 8, 3, 9],
    [84, 7, 3, 126, 5, 4, 4],
    [96, 3, 5, 160, 7, 3, 14],
    [90, 9, 4, 150, 7, 5, 3],
  ],
  explain([a, giveA, useA, b, giveB, useB, gap]) {
    const netA = giveA - useA,
      netB = giveB - useB;
    const shareIncrease = gap + netA - netB;
    const totalIncrease = b - a,
      people = totalIncrease / shareIncrease,
      share = a / people;
    const held = share + netA;
    return response(
      `모둠원 ${math(people)}명, 화요일 ${math(held)}개`,
      mark(
        `공동 배분을 빼고 보면 개인 변화는 화요일에 ${math(`${giveA}-${useA}`)}, 수요일에 ${math(`${giveB}-${useB}`)}이다. ${netB > netA ? `수요일 쪽이 배분과 별도로 ${math(netB - netA)}개 더 유리하므로 마지막 차이 ${math(gap)}개에서 그 수를 뺀다.` : `수요일 쪽이 배분과 별도로 ${math(netA - netB)}개 더 불리하므로 마지막 차이 ${math(gap)}개에 그 수를 더한다.`} 따라서 공동 배분 몫의 증가는 ${math(shareIncrease)}개이다.`,
        "각 날짜에서 따로 더 받은 수와 사용한 수의 관계를 비교했다.",
        "수요일과 화요일의 개인 변화가 같도록 맞춰 놓고 몫만 비교해도 된다.",
        "마지막 차이 전부를 나누어 받은 몫의 차이로 사용함",
      ),
      mark(
        `전체 공동 배분량은 ${math(`${b}-${a}=${totalIncrease}`)}개 늘었다. 모둠원 모두의 몫이 각각 ${math(shareIncrease)}개 늘었으므로 모둠원 수는 ${math(tex`${totalIncrease}\div${shareIncrease}=${people}`)}명이다.`,
        "배분한 물감의 전체 증가량을 구했다.",
        "한 사람 몫의 증가량을 몇 번 더하면 전체 증가량이 되는지 세어도 된다.",
        "개인 증가량을 화요일 공동 배분량에서 나눔",
      ),
      mark(
        `화요일 몫은 ${math(tex`${a}\div${people}=${share}`)}개이다. 따로 받은 수를 더하고 쓴 수를 빼면 ${math(`${share}+${giveA}-${useA}=${held}`)}개가 남는다.`,
        "모둠원 수를 이용하여 화요일 몫을 구했다.",
        "두 날의 마지막 수를 각각 계산해 주어진 차이와 맞는지 확인해도 된다.",
        "공동 몫을 구한 뒤 그날의 개인 증감을 반영하지 않음",
      ),
    );
  },
  check([a, giveA, useA, b, giveB, useB, gap]) {
    const people = only(
      range(1, a).filter(
        (n) =>
          a % n === 0 &&
          b % n === 0 &&
          b / n + giveB - useB - (a / n + giveA - useA) === gap,
      ),
    );
    const held = a / people + giveA - useA;
    return proof(
      `모둠원 ${math(people)}명, 화요일 ${math(held)}개`,
      b / people - a / people,
      [result(b - a), result(people)],
      [result(a / people), result(held)],
    );
  },
});

const budget = family({
  key: "minimum-craft-purchase",
  lesson: 2,
  difficulty: "심화상",
  title: "정확한 구매 수량과 조건부 할인을 함께 반영한 최소 비용",
  insight:
    "큰 봉지 수마다 낱개를 작은 봉지로 바꿔 최저 비용을 만들고 할인 적용 여부를 포함해 비교한다.",
  prerequisites: ["e4-1-3-6-c1", "e4-1-6-3-c2", "e4-1-6-5-c2"],
  prompt:
    "공예 장터에서 구슬을 정확히 $@$개 사려고 합니다. 작은 봉지는 $@$개에 교환표 $@$장, 큰 봉지는 $@$개에 교환표 $@$장, 낱개는 한 개에 교환표 $@$장이 듭니다. 큰 봉지를 두 봉지 이상 사면 전체 비용에서 교환표 $@$장을 한 번만 깎아 줍니다. 교환표를 가장 적게 내려면 크기별 봉지와 낱개를 각각 얼마나 사야 하는지와 교환표 수를 풀이 과정과 함께 쓰시오.",
  editions: [
    [34, 4, 18, 9, 63, 9, 10],
    [32, 4, 19, 7, 35, 9, 14],
    [33, 5, 53, 11, 119, 12, 17],
    [29, 5, 42, 9, 86, 12, 8],
  ],
  explain([need, small, sCost, large, lCost, unit, off]) {
    const rows = range(0, Math.floor(need / large)).map((big) => {
      const remaining = need - big * large,
        bags = Math.floor(remaining / small),
        loose = remaining % small;
      const discount = big >= 2 ? off : 0;
      return {
        big,
        remaining,
        bags,
        loose,
        discount,
        pay: big * lCost + bags * sCost + loose * unit - discount,
      };
    });
    const chosen = only(
      rows.filter(
        (row) => row.pay === Math.min(...rows.map((entry) => entry.pay)),
      ),
    );
    return response(
      `큰 봉지 ${math(chosen.big)}개, 작은 봉지 ${math(chosen.bags)}개, 낱개 ${math(chosen.loose)}개, 교환표 ${math(chosen.pay)}장`,
      mark(
        `낱개 ${math(small)}개의 비용은 ${math(tex`${small}\times${unit}=${small * unit}`)}장이고 작은 봉지는 ${math(sCost)}장이다. 따라서 큰 봉지 수를 정한 뒤 남은 개수는 작은 봉지를 가능한 한 많이 쓰고 나머지만 낱개로 사야 가장 싸다. 큰 봉지를 살 수 있는 수는 ${list(rows.map((r) => r.big))}개이다.`,
        "작은 봉지와 같은 수의 낱개 비용을 비교했다.",
        "낱개가 작은 봉지 한 개 분량 이상이면 교환하여 비용을 낮출 수 있음을 설명해도 된다.",
        "낱개와 작은 봉지의 전체 구슬 수를 맞추지 않고 가격만 비교함",
      ),
      mark(
        rows
          .map(
            ({ big, remaining, bags, loose, discount, pay }) =>
              `큰 봉지 ${math(big)}개를 사면 ${math(`${need}-${big * large}=${remaining}`)}개가 필요해 작은 봉지 ${math(bags)}개와 낱개 ${math(loose)}개를 산다. 이 경우 ${math(tex`${lCost}\times${big}+${sCost}\times${bags}+${unit}\times${loose}-${discount}=${pay}`)}장이다.`,
          )
          .join(" "),
        "큰 봉지 수에 따른 실제 구매 비용을 두 가지 이상 바르게 구했다.",
        "큰 봉지 수별 몫과 나머지, 할인 적용 뒤 비용을 표로 정리할 수 있다.",
        "큰 봉지 한 개에도 할인을 적용하거나 할인액을 봉지마다 뺌",
      ),
      mark(
        `큰 봉지 수별 최저 비용 중 ${math(chosen.pay)}장이 가장 작다. 이때 ${math(tex`${large}\times${chosen.big}+${small}\times${chosen.bags}+${chosen.loose}=${need}`)}이므로 구슬을 정확히 필요한 만큼 산다.`,
        "비교한 비용 중 가장 작은 값을 골랐다.",
        "같은 비용 이하가 나올 수 있는 후보를 모두 제거하며 최저를 찾아도 된다.",
        "정확한 개수를 넘겨 사는 방법을 답에 넣음",
      ),
    );
  },
  check([need, small, sCost, large, lCost, unit, off]) {
    requireCondition(sCost < small * unit);
    const all = range(0, Math.floor(need / large)).map((big) =>
      range(0, Math.floor((need - big * large) / small)).map((bags) => {
        const loose = need - big * large - bags * small;
        return {
          big,
          bags,
          loose,
          cost:
            lCost * big + sCost * bags + unit * loose - (big >= 2 ? off : 0),
        };
      }),
    );
    const costs = all.map((row) => Math.min(...row.map((x) => x.cost)));
    const { big, bags, loose, cost } = only(
      all.flat().filter((row) => row.cost === Math.min(...costs)),
    );
    return proof(
      `큰 봉지 ${math(big)}개, 작은 봉지 ${math(bags)}개, 낱개 ${math(loose)}개, 교환표 ${math(cost)}장`,
      [result(small * unit), sCost],
      costs.map(result),
      [cost, result(need)],
    );
  },
});

const groupMatch = family({
  key: "extra-table-equal-records",
  lesson: 2,
  difficulty: "심화상",
  title: "한 모둠이 더 있는 두 배분의 같은 결과에서 총량 복원",
  insight:
    "두 기록의 개인 증감을 걷어 낸 차를 한 모둠 증가와 연결해 전체 후보를 만들고 별도 기준으로 거른다.",
  prerequisites: ["e3-1-3-2-c1", "e4-1-6-4-c1", "e4-1-3-5-c1"],
  prompt:
    "두 활동에 쓸 종이 총수는 서로 같습니다. 가 활동은 $3$개 이상 $7$개 이하의 모둠에, 나 활동은 가보다 한 모둠 더 많은 모둠에 각 활동의 종이를 남김없이 똑같이 나눕니다. 그 뒤 가의 각 모둠은 종이 $@$장을 따로 받아 $@$장을 쓰고, 나의 각 모둠은 $@$장을 따로 받아 $@$장을 씁니다. 그 결과 두 활동의 어느 모둠이나 남은 종이 수가 같습니다. 각 활동의 처음 종이는 $@$장 이상 $@$장 이하였고, 나의 모둠은 처음 받은 몫을 봉투에 $@$장씩 담으면 남는 종이가 없습니다. 가의 모둠 수와 각 활동의 처음 종이 수를 풀이 과정과 함께 쓰시오.",
  editions: [
    [4, 2, 10, 2, 40, 146, 9],
    [6, 6, 12, 3, 74, 207, 6],
    [3, 3, 5, 2, 60, 217, 9],
    [6, 2, 10, 2, 98, 237, 3],
  ],
  explain([addA, useA, addB, useB, lo, hi, pack]) {
    const first = addA - useA,
      second = addB - useB,
      gap = second - first;
    const rows = range(3, 7).map((groups) => ({
      groups,
      share: groups * gap,
      total: groups * gap * (groups + 1),
    }));
    const bounded = rows.filter((r) => lo <= r.total && r.total <= hi);
    const found = only(bounded.filter((r) => r.share % pack === 0));
    return response(
      `가 ${math(found.groups)}모둠, 각 활동 ${math(found.total)}장`,
      mark(
        `따로 받고 쓴 수를 반영하면 가는 몫에서 ${math(`${addA}-${useA}=${first}`)}장, 나는 ${math(`${addB}-${useB}=${second}`)}장 늘어난다. 마지막 수가 같으므로 처음 가의 한 모둠 몫이 나의 한 모둠 몫보다 ${math(`${second}-${first}=${gap}`)}장 많았다.`,
        "가와 나에서 따로 받은 수와 쓴 수를 비교했다.",
        "같은 마지막 수에서 각 활동의 개인 변화를 되돌려 두 몫의 차를 구해도 된다.",
        "뒤에 늘어난 수가 더 큰 나의 처음 몫도 더 컸다고 판단함",
      ),
      mark(
        `가의 종이를 나처럼 나누려면 가의 각 모둠에서 ${math(gap)}장씩 덜어 나의 추가 한 모둠 몫을 만들면 된다. 따라서 가가 ${list(rows.map((r) => r.groups))}모둠일 때 나의 한 모둠 몫은 차례로 ${list(rows.map((r) => r.share))}장이다. 여기에 나의 모둠 수를 곱한 처음 종이 수는 차례로 ${list(rows.map((r) => r.total))}장이다.`,
        "가의 모든 모둠에서 덜어 낸 종이가 나의 한 모둠 몫이라고 설명했다.",
        "가의 모둠 수와 나의 한 모둠 몫의 관계를 반복 덧셈으로 나타내도 된다.",
        "추가 한 모둠의 몫을 만들 때 이미 더 늘어난 나의 모둠 수를 곱함",
      ),
      mark(
        `처음 종이 수의 범위에 드는 경우는 ${bounded.map((r) => `가 ${math(r.groups)}모둠일 때 나의 몫 ${math(r.share)}장`).join(", ")}이다. 이 가운데 나의 몫이 ${math(pack)}장씩 나누어떨어지는 것은 ${math(found.share)}장뿐이다. 그러므로 가는 ${math(found.groups)}모둠이고 처음 종이 수는 ${math(tex`${found.share}\times${found.groups + 1}=${found.total}`)}장이다.`,
        "처음 종이 수의 범위나 잔여 종이 조건 중 하나를 바르게 적용했다.",
        "묶음당 장수에 봉투 수를 곱해 나의 처음 몫이 될 수 있는지 확인해도 된다.",
        "나의 한 모둠 몫 대신 종이 총수에 봉투 조건을 적용함",
      ),
    );
  },
  check([addA, useA, addB, useB, lo, hi, pack]) {
    const options = (first: number, last: number) =>
      range(3, 7).flatMap((groups) =>
        range(first, last)
          .filter(
            (total) =>
              total % groups === 0 &&
              total % (groups + 1) === 0 &&
              total / groups + addA - useA ===
                total / (groups + 1) + addB - useB,
          )
          .map((total) => ({ groups, total, share: total / (groups + 1) })),
      );
    const all = options(1, 7 * 8 * (addB - useB - addA + useA));
    const valid = all.filter(
      (r) => lo <= r.total && r.total <= hi && r.share % pack === 0,
    );
    const { groups, total, share } = only(valid);
    return proof(
      `가 ${math(groups)}모둠, 각 활동 ${math(total)}장`,
      [result(addB - useB - addA + useA)],
      all.map((r) => r.total),
      [groups, share, result(total)],
    );
  },
});

export const onePriority = [
  defects,
  transfers,
  mixed,
  fixedAttendance,
  budget,
  groupMatch,
];
