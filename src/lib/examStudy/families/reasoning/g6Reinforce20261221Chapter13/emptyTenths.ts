import {
  decimalTask,
  h,
  hundredths as u,
  list,
  m,
  mark,
  paragraph,
  proof,
  range,
  sum,
} from "./shared";

export const emptyTenths = [
  decimalTask(4, {
    key: "prefilled-liter",
    title: "일 리터까지 채운 병 위의 남은 물",
    difficulty: "심화하",
    insight:
      "자연수 부분 한 몫을 먼저 확보하고 남은 전체가 십분의 일 리터씩 주기에는 모자라지만 백분의 일 리터로는 나뉨을 설명한다.",
    prerequisites: ["e4-2-3-1-c2", "e5-2-4-1-c2"],
    prompt:
      "물 $@$리터를 $@$개의 병에 똑같이 나누려 한다. 모든 병에 먼저 일 리터씩 담고 나머지를 다시 똑같이 나누어 모두 사용한다. 남은 물로 모든 병에 $0.1$리터씩 더 줄 수 없는 까닭과, 병 한 개에 최종적으로 담기는 양을 설명하시오.",
    givens: [
      [4.24, 4],
      [5.35, 5],
      [8.32, 8],
      [6.48, 6],
    ],
    explain([a, n]) {
      const rest = u(a) - 100 * n,
        tenth = n / 10,
        one = rest / n;
      return paragraph(
        `${m(h(100 + one))}리터`,
        "모든 병에 일 리터씩 담았으므로 한 병의 일의 자리에는 이미 일이 들어간다.",
        mark(
          `병에 처음 담긴 물은 모두 ${m(n)}리터이다. 남은 물은 ${m(`${a}-${n}=${h(rest)}`)}리터이다.`,
          "처음에 나누어 준 전체 물의 양을 구했다.",
          "리터 단위의 양을 먼저 병에 나누고 아직 남은 양을 구한다.",
          "원래 양에서 병 하나에 들어간 일 리터만 뺐다.",
        ),
        mark(
          `한 병에 ${m(0.1)}리터씩 더 주려면 총 ${m(`${n}\\times0.1=${tenth}`)}리터가 필요하다. 남은 물이 그보다 적어 한 병의 소수 첫째 자리는 ${m(0)}이다.`,
          "모든 병에 십분의 일 리터씩 더 주는 데 필요한 양을 구했다.",
          "남은 양을 십분의 일 리터 단위로 세면 그 개수가 병 수보다 적음을 설명한다.",
          "한 병의 첫째 자리가 영이면 물이 전혀 남지 않았다고 보았다.",
        ),
        mark(
          `남은 물을 ${m(0.01)}리터 단위로 바꾸어 ${m(`${rest}\\div${n}=${one}`)}개씩 나누면 한 병에 최종 ${m(h(100 + one))}리터가 담긴다.`,
          "남은 물을 더 작은 단위로 바꾸어 몫을 구했다.",
          "원래 양을 병 개수로 직접 나누어 소수 첫째 자리에 영을 쓰고 둘째 자리를 구한다.",
          "첫째 자리의 영을 지워 둘째 자리 값을 열 배로 읽었다.",
        ),
        "소수 첫째 자리의 영은 그 자리 단위가 한 병에 돌아가지 않았다는 뜻이다. 남은 물은 소수 둘째 자리에서 모두 나뉘었다.",
      );
    },
    check([a, n]) {
      const share = range(101, 109).find((k) => n * k === u(a))!;
      return proof(
        `${m(h(share))}리터`,
        m(`${a}-${n}=${h(n * (share - 100))}`),
        [m(`${n}\\times0.1=${n / 10}`), 0],
        m(h(share)),
      );
    },
  }),
  decimalTask(4, {
    key: "hundredths-carry",
    title: "한 장에는 없던 소수 첫째 자리 묶음",
    difficulty: "심화하",
    insight:
      "등분한 조각의 비어 있는 소수 첫째 자리가 여러 조각의 합에서도 빈다는 생각을 백분의 일 단위의 받아올림으로 판단한다.",
    prerequisites: ["e4-2-3-1-c2", "e4-2-3-6-c2"],
    prompt:
      "길이 $@$미터인 계속 이어진 띠를 남김없이 $@$조각으로 똑같이 자른다. 그중 $@$조각을 겹치지 않게 끝과 끝을 이어 붙인다. 한 조각의 길이와 이어 붙인 띠의 길이를 구하고, 한 조각의 소수 첫째 자리가 영이면 이어 붙인 띠의 소수 첫째 자리도 반드시 영인지 이번 경우를 설명하시오.",
    givens: [
      [4.12, 4, 3],
      [5.3, 5, 3],
      [8.56, 8, 4],
      [6.12, 6, 4],
    ],
    explain([a, n, k]) {
      const piece = u(a) / n,
        small = piece % 100,
        allSmall = small * k,
        made = Math.floor(allSmall / 10),
        joined = piece * k;
      return paragraph(
        `한 조각 ${m(h(piece))}미터, 이어 붙인 띠 ${m(h(joined))}미터`,
        "조각마다 길이가 같다. 한 조각의 소수 자리와 여러 조각을 합친 뒤의 소수 자리를 구별한다.",
        mark(
          `${m(0.01)}미터 단위로 ${m(`${u(a)}\\div${n}=${piece}`)}이므로 한 조각은 ${m(h(piece))}미터이다. 한 조각의 소수 부분은 ${m(0.01)}미터가 ${m(small)}개이므로 소수 첫째 자리는 ${m(0)}이다.`,
          "한 조각의 길이를 정확히 구했다.",
          "일 미터씩 나누고 남은 길이만 따로 나눈다.",
          "몫의 빈 소수 첫째 자리를 생략했다.",
        ),
        mark(
          `조각을 ${m(k)}개 이으면 소수 부분에서 ${m(0.01)}미터 단위가 ${m(`${small}\\times${k}=${allSmall}`)}개 모인다. 열 개마다 소수 첫째 자리 한 단위로 바꾸면 ${m(made)}개의 ${m(0.1)}미터 단위가 생긴다.`,
          "모은 백분의 일 미터 단위의 개수를 구했다.",
          "한 조각의 소수 부분을 조각 수만큼 직접 더하여 소수 첫째 자리가 생기는지 확인한다.",
          "각 조각의 소수 첫째 자리의 영만 보아 합에서도 항상 영이라고 했다.",
        ),
        mark(
          `자연수 부분까지 합치면 ${m(`${h(piece)}\\times${k}=${h(joined)}`)}미터이다. 이 경우 이어 붙인 띠의 소수 첫째 자리 숫자는 ${m(made)}이다.`,
          "이어 붙인 띠의 길이를 알맞게 계산했다.",
          "한 조각의 길이를 여러 번 더하여 두 번째 결과를 확인한다.",
          "이어 붙이는 조각 수 대신 처음 전체 조각 수를 곱했다.",
        ),
        "따라서 한 조각에서 소수 첫째 자리가 영이라는 사실만으로 이어 붙인 띠의 그 자리를 정할 수 없다.",
      );
    },
    check([a, n, k]) {
      const piece = u(a) / n;
      const joined = sum(Array.from({ length: k }, () => piece));
      const hundredths = joined - Math.floor(piece / 100) * 100 * k;
      return proof(
        `한 조각 ${m(h(piece))}미터, 이어 붙인 띠 ${m(h(joined))}미터`,
        [m(h(piece)), 0],
        m(`${piece % 100}\\times${k}=${hundredths}`),
        m(`${h(piece)}\\times${k}=${h(joined)}`),
      );
    },
  }),
  decimalTask(4, {
    key: "printed-batch-total",
    title: "두 자리 조건에 맞는 제조 총량 찾기",
    difficulty: "심화중",
    insight:
      "몫의 일과 소수 첫째 자리 조건으로 총량의 가능한 구간을 좁히고 그 안에서 소수 둘째 자리에서 끝나는 몫인지 검산한다.",
    prerequisites: ["e6-1-3-1-c3", "e4-2-3-2-c1"],
    prompt:
      "$@$개의 같은 통에 원료를 남김없이 똑같이 담았다. 통 하나의 무게는 원료만 잰 값으로, 일의 자리는 $@$이고 소수 첫째 자리가 영이다. 소수 둘째 자리에서 처음 나누어떨어졌다. 인쇄된 총량의 후보는 $@$킬로그램, $@$킬로그램, $@$킬로그램이다. 맞는 총량과 한 통의 원료 무게를 구하고, 다른 인쇄 기록은 왜 맞지 않는지 설명하시오.",
    givens: [
      [4, 2, 8, 8.28, 8.3],
      [5, 1, 5.43, 5.25, 5.5],
      [8, 1, 8.57, 8.08, 8.8],
      [6, 2, 12.66, 12.24, 12.29],
    ],
    explain([n, whole, ...totals]) {
      const lower = whole * n,
        upper = ((whole * 10 + 1) * n) / 10;
      const inRange = totals.filter((a) => lower < a && a < upper);
      const match = inRange.find((a) => u(a) % n === 0)!;
      const share = u(match) / n;
      const out = totals.filter((a) => !inRange.includes(a));
      const fine = inRange.filter((a) => a !== match);
      const misses = [
        out.length ? `${list(out)}킬로그램은 이 범위에 들지 않는다.` : "",
        fine.length
          ? `${list(fine)}킬로그램은 ${m(0.01)}킬로그램 단위의 개수가 ${m(n)}으로 나누어떨어지지 않는다.`
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      return paragraph(
        `총량 ${m(match)}킬로그램, 한 통 ${m(h(share))}킬로그램`,
        "소수 첫째 자리가 영이고 소수 둘째 자리까지 있어야 하므로 한 통의 무게는 그 일의 자리 수보다 조금만 크다.",
        mark(
          `한 통의 무게는 ${m(whole)}킬로그램보다 크고 ${m((10 * whole + 1) / 10)}킬로그램보다 작다. 통 수를 곱하면 전체는 ${m(lower)}킬로그램 초과, ${m(upper)}킬로그램 미만이다.`,
          "한 통에 해당하는 가능한 무게 구간을 밝혔다.",
          "첫째 자리가 영인 한 통의 소수 둘째 자리 후보를 적고 각각 통 수를 곱해 본다.",
          "소수 둘째 자리가 처음 나타나야 하는 조건에서 정수 무게도 포함했다.",
        ),
        mark(
          `${misses} ${m(match)}킬로그램은 범위 안에 있고, 이 무게의 ${m(0.01)}킬로그램 단위 개수 ${m(u(match))}를 통 수로 나눌 수 있다.`,
          "범위 밖의 후보를 제외했다.",
          "모든 총량 후보를 각각 세로로 나누어 몫의 자리를 비교한다.",
          "가능한 범위 안에 들어온 후보가 모두 맞다고 보았다.",
        ),
        mark(
          `${m(`${u(match)}\\div${n}=${share}`)}이므로 한 통은 ${m(h(share))}킬로그램이다. 이 값에 통 수를 곱하면 ${m(match)}킬로그램으로 돌아온다.`,
          "알맞은 총량을 통의 수로 바르게 나누었다.",
          "한 통 몫을 후보로 놓고 곱셈으로 세 총량 중 무엇이 되는지 확인한다.",
          "몫의 소수 첫째 자리를 비웠거나 다른 자리에 영을 썼다.",
        ),
        "따라서 자리 조건과 소수 둘째 자리에서 끝나는 조건을 모두 만족하는 인쇄 기록은 하나뿐이다.",
      );
    },
    check([n, whole, ...totals]) {
      const totalsUnits = totals.map(u);
      const k = range(100 * whole + 1, 100 * whole + 9).find((i) =>
        totalsUnits.includes(i * n),
      )!;
      return proof(
        `총량 ${m(h(k * n))}킬로그램, 한 통 ${m(h(k))}킬로그램`,
        [m(whole * n), m(((whole * 10 + 1) * n) / 10)],
        m(h(k * n)),
        m(h(k)),
      );
    },
  }),
  decimalTask(4, {
    key: "double-order",
    title: "두 배 많은 주문에 맞춘 몫과 최소 보충량",
    difficulty: "심화중",
    insight:
      "같은 전체에 사람 수가 두 배이면 몫이 절반이 됨을 쓰고, 영인 소수 첫째 자리가 바뀌는 경계까지의 개인 부족분을 전체로 되돌린다.",
    prerequisites: ["e6-1-3-1-c3", "e5-2-4-1-c2"],
    prompt:
      "길이 $@$미터인 끈을 처음에는 $@$명에게 똑같이 나누려 했지만 인원이 두 배로 늘었다. 준비한 끈을 그대로 모두 나누면 한 사람의 몫은 얼마이고, 왜 소수 첫째 자리에 영이 필요한가? 늘어난 모든 사람의 몫을 $1.1$미터로 만들려면 전체에 최소 몇 미터를 더해야 하는지 설명하시오.",
    givens: [
      [8.48, 4],
      [10.3, 5],
      [12.96, 6],
      [16.32, 8],
    ],
    explain([total, initial]) {
      const n = 2 * initial,
        old = u(total) / initial,
        current = u(total) / n,
        shortage = 110 - current;
      return paragraph(
        `한 사람 ${m(h(current))}미터, 최소 ${m(h(shortage * n))}미터 보충`,
        "같은 전체를 두 배의 사람에게 나누면 처음에 한 사람이 받을 몫을 두 명이 반씩 갖는 셈이다.",
        mark(
          `처음 한 몫은 ${m(`${total}\\div${initial}=${h(old)}`)}미터이다. 늘어난 사람은 ${m(n)}명이므로 지금의 한 몫은 절반인 ${m(h(current))}미터이다.`,
          "늘어난 인원이나 처음 한 몫을 구했다.",
          "처음 몫을 거치지 않고 전체 끈을 늘어난 사람 수로 직접 나눈다.",
          "인원이 두 배가 되었으므로 몫도 두 배가 된다고 생각했다.",
        ),
        mark(
          `한 사람에게 일 미터를 주고 남는 양은 한 사람당 ${m(h(current - 100))}미터로 ${m(0.1)}미터보다 작다. 그러므로 소수 첫째 자리는 ${m(0)}이고 뒤에 소수 둘째 자리를 쓴다. 이 영을 지우면 ${m(h(current - 100))}미터를 ${m((current - 100) / 10)}미터로 읽게 된다.`,
          "한 몫이 일 미터와 두 번째 기준 사이에 있음을 밝혔다.",
          "일 미터씩 준 뒤의 전체 나머지를 사람 수로 나누어 소수 첫째 자리에는 단위가 한 개도 돌아가지 않음을 보인다.",
          "소수 첫째 자리의 영을 보고 계산이 끝났다고 생각했다.",
        ),
        mark(
          `한 사람에게 ${m(`1.1-${h(current)}=${h(shortage)}`)}미터가 더 필요하다. ${m(n)}명 모두에게 이만큼씩 보충하려면 ${m(`${n}\\times${h(shortage)}=${h(n * shortage)}`)}미터가 필요하다.`,
          "한 사람이 더 받아야 할 길이를 구했다.",
          "목표 몫에 늘어난 인원수를 곱한 뒤 처음 끈 길이를 뺀다.",
          "보충할 길이를 늘어나기 전 인원만큼만 셌다.",
        ),
        "이보다 조금이라도 덜 보충하면 모두에게 목표 길이를 줄 양이 모자란다.",
      );
    },
    check([total, initial]) {
      const n = initial * 2,
        current = u(total) / n,
        extra = n * 110 - u(total);
      return proof(
        `한 사람 ${m(h(current))}미터, 최소 ${m(h(extra))}미터 보충`,
        [n, m(h(current))],
        [0, m(h(current - 100))],
        m(`${n}\\times${h(extra / n)}=${h(extra)}`),
      );
    },
  }),
  decimalTask(4, {
    key: "tenths-crossings",
    title: "여러 무게 구간에서 처음 값의 영이 사라지는 때",
    difficulty: "심화상",
    insight:
      "일의 자리가 여러 값일 수 있으므로 각 빈 소수 첫째 자리 구간에서 첫 일할 경계를 넘는 동일한 끝자리 조건을 찾고 범위를 다시 교차한다.",
    prerequisites: ["e4-2-3-1-c2", "e5-2-4-1-c2"],
    prompt:
      "어떤 원료의 처음 무게는 $0.04$킬로그램의 자연수 배이며 $@$킬로그램 이상 $@$킬로그램 이하이다. 네 통에 똑같이 나누면 한 통의 소수 첫째 자리는 영이고, 소수 둘째 자리에서 처음으로 나누어떨어진다. 원료를 $@$킬로그램 더하고 같은 네 통에 다시 똑같이 나누면 소수 첫째 자리 숫자가 일이 된다. 가능한 처음 무게를 모두 쓰고 다른 무게가 안 되는 이유를 설명하시오.",
    givens: [
      [4.24, 8.16, 0.16],
      [8.28, 12.32, 0.12],
      [3.92, 8.28, 0.2],
      [8.2, 12.16, 0.24],
    ],
    explain([low, high, added]) {
      const extra = u(added) / 4,
        digits = range(10 - extra, 9);
      const solutions = range(Math.floor(low / 4), Math.floor(high / 4))
        .flatMap((i) => digits.map((d) => 4 * (100 * i + d)))
        .filter((amount) => u(low) <= amount && amount <= u(high));
      const values = list(solutions.map(h));
      return paragraph(
        `${values}킬로그램`,
        "처음의 경우 한 통은 백분의 일 킬로그램 단위로 나타낼 수 있고, 영이 아닌 소수 둘째 자리 숫자만 남아 있다.",
        mark(
          `더한 원료를 네 통에 나누면 한 통의 몫은 ${m(`${added}\\div4=${h(extra)}`)}킬로그램 늘어난다.`,
          "추가분을 전체 통 수로 나누는 식을 썼다.",
          "추가분을 백분의 일 킬로그램의 개수로 바꾸어 네 통에 나눈다.",
          "추가한 원료 전체를 한 통의 증가량으로 사용했다.",
        ),
        mark(
          `소수 첫째 자리 숫자가 일이 되려면 늘어난 뒤 백분의 일 단위가 열 개 이상이 되어야 한다. 처음 소수 둘째 자리 숫자에 ${m(extra)}를 더해 열 이상이 되는 경우는 ${list(digits)}뿐이다.`,
          "한 통에서 소수 첫째 자리의 숫자가 바뀌는 경계가 십분의 일임을 밝혔다.",
          "소수 둘째 자리의 숫자 일부터 구까지 각각 증가량을 더하여 확인한다.",
          "처음 첫째 자리 숫자가 영이라는 이유로 둘째 자리도 영으로 두었다.",
        ),
        mark(
          `가능한 일의 자리마다 이 끝자리들을 붙여 한 통의 처음 무게를 만든 뒤 네 배한다. 그중 정해진 전체 무게 범위에 드는 값은 ${values}킬로그램이다.`,
          "어느 한 일의 자리에서 끝자리를 붙이고 전체 무게를 하나 이상 구했다.",
          "주어진 전체 무게를 $0.04$킬로그램씩 늘리며 나누기 전후의 소수 첫째 자리 숫자를 표로 확인한다.",
          "한 가지 일의 자리만 고려하거나 범위를 벗어난 값을 포함했다.",
        ),
        "모든 가능한 일의 자리와 둘째 자리 숫자를 검토했으므로 이 밖의 무게는 조건을 만족하지 못한다.",
      );
    },
    check([low, high, added]) {
      const extra = u(added) / 4;
      const matches = range(u(low) / 4, u(high) / 4).filter(
        (i) =>
          i % 100 > 0 &&
          i % 100 < 10 &&
          Math.floor((i + extra) / 10) % 10 === 1,
      );
      const values = list(matches.map((i) => h(i * 4)));
      return proof(
        `${values}킬로그램`,
        m(`${added}\\div4=${h(extra)}`),
        m(10 - extra),
        values,
      );
    },
  }),
  decimalTask(4, {
    key: "complement-bags",
    title: "네 봉지에서 두 모둠의 빈 자리 만들기",
    difficulty: "심화상",
    insight:
      "어느 두 봉지를 고르면 다른 두 봉지가 정해짐을 이용하고, 다른 모둠 인원에 따라 같은 몫의 자리 조건이 다른 전체 무게 범위를 만든다는 점을 쓴다.",
    prerequisites: ["e4-2-3-6-c1", "e5-2-4-1-c2"],
    prompt:
      "내용물의 무게가 각각 $@$킬로그램, $@$킬로그램, $@$킬로그램, $@$킬로그램인 봉지가 있다. 네 명인 가 모둠에 봉지 두 개, 다섯 명인 나 모둠에 나머지 두 개를 준다. 각 모둠에서 내용물을 모두 모아 남김없이 똑같이 나눈다. 두 모둠 모두 한 명 몫의 일의 자리 숫자는 일, 소수 첫째 자리 숫자는 영이고 소수 둘째 자리에서 처음 나누어떨어진다. 가에 줄 봉지 두 개와 그때 각 모둠의 한 명 몫을 모두 찾아 설명하시오.",
    givens: [
      [2.07, 2.09, 2.17, 3.23],
      [2.03, 2.13, 2.17, 3.32],
      [1.99, 2.07, 2.09, 3.16],
      [1.7, 2.57, 2.58, 2.62],
    ],
    explain(values) {
      const weights = values.map(u),
        all = sum(weights);
      const pairs = weights.flatMap((a, i) =>
        weights.slice(i + 1).map((b) => ({ a, b, ga: a + b, na: all - a - b })),
      );
      const first = pairs.filter(
        ({ ga }) => ga >= 404 && ga <= 436 && ga % 4 === 0,
      );
      const valid = first.filter(
        ({ na }) => na >= 505 && na <= 545 && na % 5 === 0,
      );
      const pairName = ({ a, b }: { a: number; b: number }) =>
        m(`${h(a)}+${h(b)}`);
      const candidates = list(first.map(({ ga }) => h(ga)));
      const answer = valid
        .map(
          ({ a, b, ga, na }) =>
            `가의 봉지 ${m(h(a))}킬로그램과 ${m(h(b))}킬로그램, 한 명 몫은 가 ${m(h(ga / 4))}킬로그램과 나 ${m(h(na / 5))}킬로그램`,
        )
        .join(" 또는 ");
      const totals = first
        .map(
          (pair) =>
            `${pairName(pair)}를 가에 주면 나의 총량은 ${m(h(pair.na))}킬로그램이다.`,
        )
        .join(" ");
      return paragraph(
        answer,
        "두 모둠에서 한 사람 몫이 가질 수 있는 범위는 같지만 인원이 다르기 때문에 모둠 전체의 무게 범위가 다르다.",
        mark(
          `한 명 몫은 ${m(1.01)}킬로그램부터 ${m(1.09)}킬로그램까지이다. 네 몫의 합은 ${m(4.04)}킬로그램부터 ${m(4.36)}킬로그램까지, 다섯 몫의 합은 ${m(5.05)}킬로그램부터 ${m(5.45)}킬로그램까지이다.`,
          "한 명 몫이 가질 수 있는 구간을 구했다.",
          "각각 가능한 아홉 몫에 네 명과 다섯 명을 곱해 두 가지 목록을 만든다.",
          "소수 첫째 자리가 영인 정수 한 킬로그램도 가능한 값으로 보았다.",
        ),
        mark(
          `가에 줄 두 봉지를 한 쌍씩 조합하면 모두 여섯 쌍이다. 그 합은 킬로그램으로 ${list(pairs.map(({ ga }) => h(ga)))}이다. 범위에 맞고 ${m(0.01)}킬로그램 단위의 개수가 네 명에게 나누어떨어지는 합은 ${candidates}킬로그램이다.`,
          "가에 줄 수 있는 무게 범위 안의 봉지 조합을 하나 이상 찾았다.",
          "첫 봉지의 순서를 앞에서부터 정하고 그 뒤에 있는 봉지와 한 번씩만 짝짓는다.",
          "순서만 바꾼 같은 두 봉지를 별도 조합으로 세었다.",
        ),
        mark(
          `${totals} 그중 나의 범위에 있고 백분의 일 단위로 다섯 모둠원에게 정확히 나뉘는 조합에서 각 합을 모둠 인원으로 나누면 ${answer}이다.`,
          "가의 후보에서 나의 남은 총량을 알아냈다.",
          "나에 줄 두 봉지를 먼저 골라 다섯 명의 몫을 확인한 뒤 남는 두 봉지를 가에 준다.",
          "가 모둠이 조건을 만족하면 나 모둠도 자동으로 조건을 만족한다고 생각했다.",
        ),
        "가에 줄 봉지 조합을 모두 비교하고 각각 남는 두 봉지도 확인했으므로 더 가능한 배치는 없다.",
      );
    },
    check(values) {
      const weights = values.map(u),
        all = sum(weights);
      const matches: string[] = [];
      const validForA: number[] = [];
      for (const i of range(0, 2))
        for (const j of range(i + 1, 3)) {
          const ga = (weights[i] + weights[j]) / 4,
            na = (all - 4 * ga) / 5;
          if (!range(101, 109).includes(ga)) continue;
          validForA.push(ga * 4);
          if (range(101, 109).includes(na))
            matches.push(
              `가의 봉지 ${m(values[i])}킬로그램과 ${m(values[j])}킬로그램, 한 명 몫은 가 ${m(h(ga))}킬로그램과 나 ${m(h(na))}킬로그램`,
            );
        }
      const answer = matches.join(" 또는 ");
      return proof(answer, [m(4.04), m(5.05)], list(validForA.map(h)), answer);
    },
  }),
];
