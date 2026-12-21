import {
  add,
  divide,
  family,
  grouping,
  list,
  m,
  mark,
  names,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const sharing = [
  family({
    key: "reserve-before-sharing",
    lesson: 1,
    difficulty: "심화하",
    title: "전시용을 먼저 덜어 내는 몫",
    insight:
      "전체를 나눌 때와 전시용을 덜고 나눌 때의 차이를 전시용만 따로 등분해 확인한다.",
    prerequisites: [p.subtract],
    prompt:
      "종이 배 $@$개 중 $@$개를 전시용으로 먼저 떼어 두고 나머지를 어린이 $@$명에게 남김없이 똑같이 나누어 준다. 전시용을 떼어 두지 않고 전부 나누었을 때보다 한 명이 몇 개 적게 받는지와 실제로 받는 수를 풀이와 함께 쓰시오.",
    editions: [
      [32, 8, 4],
      [35, 10, 5],
      [36, 12, 6],
      [40, 8, 8],
    ],
    answer: ([actual, change]) =>
      `한 명은 ${m(actual)}개를 받고, 모두 나눌 때보다 ${m(change)}개 적게 받는다.`,
    model([total, reserve, children]) {
      const available = total - reserve;
      const actual = available / children;
      const change = reserve / children;
      return [
        [actual, change],
        mark(
          `전시용을 빼면 나눌 종이 배는 ${sub(total, reserve)}개이다.`,
          "전시용을 실제로 나눌 전체에서 뺀다.",
          "그림을 그려 전시용에 선을 긋고 나머지를 센다.",
          "전시용까지 나눌 전체에 넣는다.",
        ),
        mark(
          `한 번씩 모두에게 주는 데 ${m(children)}개가 든다. ${list(grouping(available, children))}개까지 주면 한 명의 몫은 ${divide(available, children)}개이다.`,
          "한 차례에 필요한 종이 배 수를 나타낸다.",
          "어린이별 자리를 그리고 한 개씩 돌려 놓는다.",
          "어린이 수를 한 명의 몫으로 적는다.",
        ),
        mark(
          `전시용도 나누었다면 한 명에게 ${divide(reserve, children)}개씩 더 돌아간다. 모두 나눌 때의 몫은 ${add(actual, change)}개라서 실제 몫은 그보다 ${m(change)}개 적다.`,
          "전시용만 따로 똑같이 나눈다.",
          "전체를 나눈 몫과 실제 몫을 구해 차를 낸다.",
          "전시용의 개수를 한 명당 차이로 적는다.",
        ),
      ];
    },
    check([total, reserve, children]) {
      const rounds = range(1, 9).filter((q) => q * children <= total - reserve);
      const actual = rounds.length;
      const change = total / children - actual;
      requireCondition(
        actual * children + reserve === total && Number.isInteger(change),
      );
      return [
        [actual, change],
        sub(total, reserve),
        [divide(total - reserve, children), children],
        [change, add(actual, change)],
      ];
    },
  }),
  family({
    key: "guests-pair-with-hosts",
    lesson: 1,
    difficulty: "심화하",
    title: "짝이 생겼을 때의 몫",
    insight:
      "원래 몫을 짝마다 그대로 두고 한 짝 안의 몫을 반씩 나눠 사람 수 변화와 한 사람의 양을 연결한다.",
    prerequisites: [p.subtract, p.add],
    prompt:
      "창작 교실에서 어린이 $@$명이 색 종이 조각 $@$개를 남김없이 똑같이 나누어 가졌다. 그 뒤 어린이마다 짝이 한 명씩 왔다. 각 어린이는 자기 몫만 써서 짝과 서로 같은 수를 갖도록 조각을 나누었고 남은 조각은 없다. 교실에 있는 어린이는 모두 몇 명이고, 먼저 온 한 명의 몫은 몇 개 줄었는지 설명하시오.",
    editions: [
      [2, 16],
      [3, 18],
      [4, 24],
      [4, 32],
    ],
    answer: ([people, loss]) =>
      `어린이는 모두 ${m(people)}명이며, 먼저 온 한 명의 몫은 ${m(loss)}개 줄었다.`,
    model([children, total]) {
      const original = total / children;
      const newShare = original / 2;
      return [
        [children * 2, newShare],
        mark(
          `먼저 온 어린이마다 조각을 ${divide(total, children)}개 받았다. 짝이 생겨도 조각을 더 받지 않았으므로 한 짝에서 나눌 조각 수는 이와 같다.`,
          "먼저 온 어린이에게 주는 몫을 구한다.",
          "처음 조각을 어린이 수만큼 같은 묶음으로 그린다.",
          "처음부터 나중에 온 짝까지 넣어 나눈다.",
        ),
        mark(
          `한 짝에서 ${m(original)}개를 두 명이 똑같이 가지므로 한 명당 ${divide(original, 2)}개이다. 먼저 온 한 명이 준 조각 수는 ${sub(original, newShare)}개이다.`,
          "원래 몫을 두 사람의 몫으로 나눈다.",
          "짝이 준 수와 남긴 수가 같아지는 곳까지 세어 본다.",
          "짝이 온 뒤 조각의 전체 수가 늘었다고 본다.",
        ),
        mark(
          `먼저 온 어린이와 나중에 온 어린이의 수가 같으므로 모두 ${add(children, children)}명이다.`,
          "나중에 온 어린이 수도 알아낸다.",
          "두 사람짜리 짝을 하나씩 세어 전체 수를 찾는다.",
          "짝의 수를 어린이 수로 적는다.",
        ),
      ];
    },
    check([children, total]) {
      const after = total / (children + children);
      requireCondition(Number.isInteger(after));
      return [
        [2 * children, after],
        divide(total, children),
        [divide(2 * after, 2), sub(2 * after, after)],
        add(children, children),
      ];
    },
  }),
  family({
    key: "even-up-before-last-round",
    lesson: 1,
    difficulty: "심화중",
    title: "모자란 모둠부터 채우는 나눔",
    insight:
      "처음 몫의 차를 메우는 양과 나머지를 모두에게 나누는 양을 분리한다.",
    prerequisites: [p.subtract, p.add],
    prompt:
      "가 모둠 $@$명은 색종이를 한 명당 $@$장, 나 모둠 $@$명은 한 명당 $@$장 가지고 있다. 새 색종이 $@$장을 남김없이 나누어 주어 모두가 갖게 되는 색종이 수를 같게 했다. 가와 나 모둠의 어린이 한 명이 각각 새로 받은 수와 마지막 한 명의 몫을 설명하시오.",
    editions: [
      [2, 5, 3, 3, 21],
      [3, 6, 2, 3, 21],
      [2, 4, 4, 3, 16],
      [4, 5, 3, 2, 23],
    ],
    answer: ([left, right, end]) =>
      `한 명이 새로 받은 양은 가 ${m(left)}장, 나 ${m(right)}장이고, 마지막에는 한 명당 ${m(end)}장이다.`,
    model([a, left, b, right, stock]) {
      const gap = left - right;
      const equalize = b * gap;
      const remaining = stock - equalize;
      const each = remaining / (a + b);
      return [
        [each, each + gap, left + each],
        mark(
          `나 모둠은 한 명마다 ${sub(left, right)}장이 더 있어야 가 모둠과 같아진다. 나 모둠에 먼저 ${list(grouping(equalize, gap))}장까지 주면 ${m(equalize)}장을 쓴다.`,
          "가와 나에서 한 명이 가진 양의 차를 구한다.",
          "나 모둠 어린이별 부족분을 각각 표시해 합한다.",
          "한 명의 부족분만 새 색종이에서 뺀다.",
        ),
        mark(
          `남은 새 색종이는 ${sub(stock, equalize)}장이다. 이제 모두 ${add(a, b)}명에게 똑같이 더 주므로 한 명이 ${divide(remaining, a + b)}장씩 더 받는다.`,
          "처음 몫 차를 없앤 뒤의 남은 색종이를 구한다.",
          "나 모둠에 맞춰 준 뒤 모두에게 한 장씩 주는 횟수를 센다.",
          "두 모둠의 인원 대신 모둠 두 곳으로 나눈다.",
        ),
        mark(
          `가 모둠은 한 명이 ${m(each)}장, 나 모둠은 앞서 받은 장수까지 ${add(gap, each)}장을 새로 받았다. 가는 ${add(left, each)}장, 나는 ${add(right, gap + each)}장으로 마지막 몫이 같다.`,
          "나 모둠에 먼저 준 장수와 나중에 준 장수를 합친다.",
          "끝 몫에서 처음 가진 장수를 각각 빼 새로 받은 양을 확인한다.",
          "두 모둠이 새로 받은 장수까지 같다고 답한다.",
        ),
      ];
    },
    check([a, left, b, right, stock]) {
      const final = (stock + a * left + b * right) / (a + b);
      requireCondition(Number.isInteger(final) && final > left && left > right);
      return [
        [final - left, final - right, final],
        [sub(left, right), b * (left - right)],
        sub(stock, b * (left - right)),
        [add(left, final - left), add(left - right, final - left)],
      ];
    },
  }),
  family({
    key: "extra-children-from-delivery-gap",
    lesson: 1,
    difficulty: "심화중",
    title: "배송 차이에서 되찾는 두 인원",
    insight:
      "같은 인원에게 배정한 양을 서로 짝지어 지우면 더 온 인원에게 돌아간 양만 남는다.",
    prerequisites: [p.subtract],
    prompt:
      "가방 만들기 활동에서 가 모둠에는 이름표 $@$장, 나 모둠에는 $@$장을 남김없이 나누어 주었다. 두 모둠 모두 한 명이 받은 이름표의 수는 같다. 가 모둠은 나 모둠보다 $@$명이 더 많다. 한 명이 받은 이름표 수와 가, 나 모둠의 인원을 풀이와 함께 구하시오.",
    editions: [
      [21, 9, 4],
      [30, 15, 3],
      [28, 16, 3],
      [36, 18, 3],
    ],
    answer: ([each, a, b]) =>
      `한 명당 ${m(each)}장이고, 인원은 가 ${m(a)}명과 나 ${m(b)}명이다.`,
    model([left, right, extra]) {
      const gap = left - right;
      const each = gap / extra;
      const b = right / each;
      return [
        [each, b + extra, b],
        mark(
          `두 모둠에서 사람을 한 명씩 짝짓고 보면 짝지어진 두 사람의 이름표 수는 같다. 가 모둠에 더 있는 ${m(extra)}명에게 돌아간 이름표는 ${sub(left, right)}장이다.`,
          "두 모둠이 받은 총 이름표의 차를 구한다.",
          "두 모둠에 공통으로 있는 인원에게 돌아간 양을 그림에서 지운다.",
          "두 모둠의 이름표 수를 합해 더 있는 인원에게 준다.",
        ),
        mark(
          `더 있는 인원에게도 다른 사람과 같은 수를 주므로 한 명은 ${divide(gap, extra)}장씩 받았다.`,
          "이름표의 차가 더 있는 인원만의 몫이라는 점을 밝힌다.",
          "남은 이름표를 더 있는 사람에게 한 장씩 놓아 본다.",
          "더 있는 인원과 이름표 차를 거꾸로 놓고 나눈다.",
        ),
        mark(
          `나 모둠에서 ${m(each)}장씩 나누면 ${divide(right, each)}명이 받으므로 가 모둠은 ${add(b, extra)}명이다. 가 모둠도 ${divide(left, each)}명이 되어 인원 차와 맞는다.`,
          "한 명분씩 묶어 나 모둠의 인원을 구한다.",
          "가 모둠을 먼저 나누고 인원 차를 빼 나 모둠을 구한다.",
          "한 명이 받은 장수를 인원으로 적는다.",
        ),
      ];
    },
    check([left, right, extra]) {
      const b = (right * extra) / (left - right);
      const a = b + extra;
      const each = left / a;
      requireCondition(Number.isInteger(b) && Number.isInteger(each));
      return [
        [each, a, b],
        sub(left, right),
        divide(left - right, extra),
        [divide(right, each), divide(left, each)],
      ];
    },
  }),
  family({
    key: "fewest-single-transfers",
    lesson: 1,
    difficulty: "심화상",
    title: "모두 같은 몫이 되는 최소 옮김",
    insight:
      "전체에서 목표 몫을 정하고 반드시 나가야 하는 양으로 옮김 횟수의 하한과 달성 방법을 함께 보인다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "가, 나, 다 선반에 자석이 차례로 $@$개, $@$개, $@$개 있다. 한 번에 자석 한 개를 한 선반에서 다른 선반으로 직접 옮길 수 있다. 자석을 보태거나 빼지 않고 세 선반에 같은 수가 있게 할 때, 선반마다 놓일 수와 필요한 가장 적은 옮김 횟수, 그 횟수로 옮기는 방법을 설명하시오.",
    editions: [
      [13, 6, 5],
      [14, 4, 9],
      [4, 10, 10],
      [9, 3, 6],
    ],
    answer: ([target, moves]) =>
      `선반마다 ${m(target)}개가 놓이고, 가장 적은 옮김은 ${m(moves)}번이다.`,
    model([a, b, c]) {
      const counts = [a, b, c];
      const total = a + b + c;
      const target = total / 3;
      const above = counts.flatMap((value, i) => (value > target ? [i] : []));
      const below = counts.flatMap((value, i) => (value < target ? [i] : []));
      const moves = above.reduce((sum, i) => sum + counts[i] - target, 0);
      const transfers =
        above.length === 1
          ? below.map(
              (i) =>
                `${names[above[0]]}에서 ${names[i]}로 ${m(target - counts[i])}개`,
            )
          : above.map(
              (i) =>
                `${names[i]}에서 ${names[below[0]]}로 ${m(counts[i] - target)}개`,
            );
      return [
        [target, moves],
        mark(
          `자석은 모두 ${m(`${a}+${b}+${c}=${total}`)}개이다. 세 선반에 똑같이 두면 한 선반에 ${divide(total, 3)}개가 놓여야 한다.`,
          "자석의 전체 수를 구한다.",
          "자석을 세 곳에 한 개씩 놓는다고 생각해 목표를 찾는다.",
          "처음 자석이 가장 많은 선반을 기준으로 정한다.",
        ),
        mark(
          `${above.map((i) => `${names[i]}에는 목표보다 ${sub(counts[i], target)}개가 많다`).join(". ")}. ${below.map((i) => `${names[i]}에는 목표보다 ${sub(target, counts[i])}개가 모자란다`).join(". ")}. 많은 곳에서 자석이 적어도 ${m(moves)}개는 나와야 하고, 한 번에 한 개만 옮기므로 이보다 적게 옮길 수 없다.`,
          "목표보다 많은 곳에서 나가야 할 수를 알아낸다.",
          "부족한 선반이 받아야 하는 전체 수를 하한으로 설명한다.",
          "같은 자석을 내놓기와 받기에서 두 번 센다.",
        ),
        mark(
          `${transfers.join(", ")}를 바로 옮기면 모자라는 만큼 정확히 채운다. 이 방법은 ${m(moves)}번에 끝나므로 가장 적은 횟수이다.`,
          "남는 곳에서 부족한 곳으로 직접 옮긴다.",
          "화살표와 각각의 횟수를 표시해 같은 목표에 이르는지 확인한다.",
          "중간 선반부터 거쳐 보내며 그 방법이 최소라고 한다.",
        ),
      ];
    },
    check([a, b, c]) {
      const target = (a + b + c) / 3;
      requireCondition(Number.isInteger(target));
      const missing = [a, b, c].reduce(
        (sum, value) => sum + Math.max(0, target - value),
        0,
      );
      return [[target, missing], divide(a + b + c, 3), missing, missing];
    },
  }),
  family({
    key: "two-activities-roster-splits",
    lesson: 1,
    difficulty: "심화상",
    title: "두 활동의 인원을 나누는 경우",
    insight:
      "인원 합으로 짝을 정하고 각각의 등분 가능성, 한 명 몫의 비교를 차례로 적용한다.",
    prerequisites: [p.subtract, p.add],
    prompt:
      "가 활동에는 나무 조각 $@$개, 나 활동에는 $@$개가 있다. 어린이 $@$명은 두 활동 중 하나에만 참가한다. 각 활동에 적어도 두 명, 많아도 아홉 명이 참가하며 조각을 그 활동 안에서 남김없이 똑같이 나눈다. 한 명이 받는 조각은 두 개부터 아홉 개까지이고, 나 활동의 한 명이 가 활동의 한 명보다 적어도 $@$개 더 받는다. 가능한 인원을 가, 나 순서로 모두 쓰고 그때 한 명씩의 몫도 설명하시오.",
    editions: [
      [12, 24, 10, 2],
      [24, 36, 12, 2],
      [18, 45, 11, 3],
      [16, 18, 10, 4],
    ],
    answer: (values) =>
      range(0, values.length / 4 - 1)
        .map((i) => {
          const [a, b, x, y] = values.slice(i * 4, i * 4 + 4);
          return `가 ${m(a)}명, 나 ${m(b)}명일 때 한 명당 가 ${m(x)}개, 나 ${m(y)}개이다.`;
        })
        .join(" "),
    model([left, right, people, gap]) {
      const eligible = (stock: number, n: number) =>
        n >= 2 && n <= 9 && stock % n === 0 && stock / n >= 2 && stock / n <= 9;
      const first = range(2, 9).filter((a) => eligible(left, a));
      const pairs = first.map((a) => [a, people - a]);
      const exact = pairs.filter(([, b]) => eligible(right, b));
      const valid = exact.filter(([a, b]) => right / b - left / a >= gap);
      const describe = (a: number, b: number) => `가 ${m(a)}명과 나 ${m(b)}명`;
      return [
        valid.flatMap(([a, b]) => [a, b, left / a, right / b]),
        mark(
          `가 활동의 ${m(left)}개를 두 개부터 아홉 개씩 묶어 남김없이 나누면 인원 후보는 ${list(first)}명이다. ${first.map((a) => `한 명당 ${m(left / a)}개일 때 ${divide(left, left / a)}명이 된다`).join(". ")}. 전체 인원 ${m(people)}명에서 이를 차례로 빼 나 활동의 인원을 정한다.`,
          "가 활동에서 조각을 남김없이 나눌 수 있는 인원을 찾는다.",
          "가 활동의 인원과 한 명당 조각 수를 한 쌍씩 적어 본다.",
          "두 활동의 인원을 각각 정한 뒤 인원 합을 확인하지 않는다.",
        ),
        mark(
          `인원 짝은 ${pairs.map(([a, b]) => describe(a, b)).join(", ")}이다. ${pairs.map(([a, b]) => (eligible(right, b) ? `${describe(a, b)}이면 나의 몫은 ${divide(right, b)}개이다` : `${describe(a, b)}이면 나에서 정해진 범위의 몫으로 똑같이 나눌 수 없다`)).join(". ")}.`,
          "가의 인원에 맞는 나의 인원을 전체에서 빼서 구한다.",
          "두 활동에서 똑같이 나눌 수 있는 인원 목록을 따로 만들어 짝짓는다.",
          "가에서만 조각을 나눌 수 있으면 짝을 남긴다.",
        ),
        mark(
          `${exact
            .map(([a, b]) => {
              const x = left / a;
              const y = right / b;
              const pass = y - x >= gap;
              return `${describe(a, b)}이면 가의 몫은 ${m(x)}개, 나의 몫은 ${m(y)}개이다. ${y >= x ? `나는 가보다 ${sub(y, x)}개 더 받아` : `나는 가보다 ${sub(x, y)}개 적게 받아`} 조건에 ${pass ? "맞는다" : "맞지 않는다"}`;
            })
            .join(
              ". ",
            )}. 인원 합을 만족하는 짝을 모두 살폈으므로 이 밖의 답은 없다.`,
          "두 활동에서 한 명의 몫을 구해 비교한다.",
          "각 짝에서 나의 몫이 가의 몫에 필요한 차를 더한 수 이상인지 확인한다.",
          "나의 총 조각이 많다는 사실만으로 나의 한 명 몫도 더 크다고 정한다.",
        ),
      ];
    },
    check([left, right, people, gap]) {
      const exact: [number, number, number, number][] = [];
      const leftCounts: number[] = [];
      for (const a of range(2, 9)) {
        const x = left / a;
        if (!Number.isInteger(x) || x < 2 || x > 9) continue;
        leftCounts.push(a);
        const b = people - a;
        const y = right / b;
        if (b >= 2 && b <= 9 && Number.isInteger(y) && y >= 2 && y <= 9)
          exact.push([a, b, x, y]);
      }
      const valid = exact.filter(([, , x, y]) => y >= x + gap);
      requireCondition(valid.length > 0 && valid.length < exact.length);
      return [
        valid.flat(),
        leftCounts,
        exact.map(([, b]) => divide(right, b)),
        valid.flatMap(([, , x, y]) => [x, y]),
      ];
    },
  }),
];
