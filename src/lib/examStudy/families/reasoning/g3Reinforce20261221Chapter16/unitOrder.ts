import {
  add,
  div,
  family,
  F,
  fraction,
  list,
  mark,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

const names = ["가", "나", "다"];

export const unitOrder = [
  family({
    key: "attendance-changes-before-the-cut",
    lesson: 5,
    difficulty: "심화하",
    title: "바뀐 출석에 맞추어 나눈 빵",
    insight:
      "빠진 사람과 합류한 사람을 반영한 뒤 분모와 한 사람의 몫이 반대 순서임을 이용한다.",
    prerequisites: [p.morePeople, p.subtract],
    prompt:
      "가와 나 모둠이 크기가 같은 빵을 하나씩 나눕니다. 명단에 가는 $@$명, 나는 $@$명이었는데, 자르기 전에 가에서는 $@$명이 빠지고 나에는 $@$명이 더 왔습니다. 남은 사람과 새로 온 사람만 자기 모둠의 빵을 똑같이 나눕니다. 한 사람이 받는 더 큰 몫의 모둠과 그 몫을 단위분수로 쓰고 이유를 설명하세요.",
    editions: [
      [8, 4, 3, 2],
      [9, 3, 2, 1],
      [8, 5, 2, 2],
      [10, 5, 1, 2],
    ],
    answer: ([i, d]) => `${names[i]} 모둠, ${fraction(1, d)}`,
    explain([a, b, leave, join]) {
      const x = a - leave;
      const y = b + join;
      return [
        [x < y ? 0 : 1, Math.min(x, y)],
        mark(
          `가의 실제 인원은 ${sub(a, leave)}명이고 나의 실제 인원은 ${add(b, join)}명이다. 빵을 자르기 전에 인원이 바뀌었으므로 이 수대로 나눈다.`,
          "한 모둠의 실제 인원을 정확히 구했다.",
          "명단에서 빠진 이름과 새 이름을 고쳐서 세어도 된다.",
          "처음 명단의 인원으로 빵을 나누었다.",
        ),
        mark(
          `자기 모둠의 빵 하나를 전체로 보고 한 사람이 한 조각씩 받는다. 가의 한 몫은 ${fraction(1, x)}, 나의 한 몫은 ${fraction(1, y)}이다.`,
          "한 사람은 한 조각이므로 분자가 일이라고 했다.",
          "모둠마다 전체가 빵 하나라고 밝혀도 된다.",
          "빵 두 개를 합친 것을 각 모둠의 전체로 보았다.",
        ),
        mark(
          `빵의 크기가 같으면 더 적은 인원으로 나눈 쪽의 한 조각이 더 크다. 분모 ${n(Math.min(x, y))}가 더 작은 ${x < y ? "가" : "나"} 모둠의 ${fraction(1, Math.min(x, y))}이 더 큰 몫이다.`,
          "작은 분모를 가진 모둠을 찾았다.",
          "같은 빵을 나눈 조각 하나씩을 떠올려 큰 쪽을 판별할 수 있다.",
          "인원이 더 많은 쪽의 한 몫이 더 크다고 했다.",
        ),
      ];
    },
    solve([a, b, leave, join]) {
      const parties = [
        range(1, a).slice(leave).length,
        range(1, b + join).length,
      ];
      const d = Math.min(...parties);
      return [
        [only([0, 1].filter((i) => parties[i] === d)), d],
        [
          [sub(a, leave), add(b, join)],
          parties.map((x) => fraction(1, x)),
          [n(d), fraction(1, d)],
        ],
      ];
    },
  }),
  family({
    key: "unit-label-and-actual-strip-length",
    lesson: 5,
    difficulty: "심화하",
    title: "분수가 더 큰 띠와 길이가 더 긴 조각",
    insight:
      "분모에서 읽은 분수의 크기와 서로 다른 전체에서 나온 실제 한 조각의 길이를 구분한다.",
    prerequisites: [p.reference, p.quotient],
    prompt: F`가 띠에는 같은 크기 칸이 $@$개, 나 띠에는 $@$개 있습니다. 두 띠의 작은 한 칸 크기는 같습니다. 가는 자기 띠를 똑같이 $@$조각으로, 나는 자기 띠를 똑같이 $@$조각으로 나누었습니다. 각 띠의 한 조각을 자기 띠 전체의 단위분수로 나타낼 때 더 큰 분수와, 실제로 칸 수가 더 많은 조각의 띠 이름을 차례로 구하고 이유를 설명하세요.`,
    editions: [
      [12, 20, 3, 4],
      [12, 30, 4, 5],
      [15, 42, 5, 6],
      [18, 48, 6, 8],
    ],
    answer: ([d, i]) => `${fraction(1, d)}, ${names[i]} 띠`,
    explain([a, b, x, y]) {
      const m = a / x,
        nCells = b / y;
      return [
        [Math.min(x, y), m > nCells ? 0 : 1],
        mark(
          `가에서 한 조각은 전체의 ${fraction(1, x)}, 나에서 한 조각은 전체의 ${fraction(1, y)}이다. 분수 자체를 비교할 때는 하나를 더 적게 나눈 ${fraction(1, Math.min(x, y))}이 더 크다.`,
          "한 조각을 분자가 일인 분수로 썼다.",
          "같은 크기의 단위 띠를 가정하고 단위분수를 비교할 수 있다.",
          "더 많은 조각으로 나눈 분수가 더 크다고 했다.",
        ),
        mark(
          `실제 띠 전체의 칸 수는 서로 다르다. 가의 한 조각은 ${div(a, x)}칸이고 나의 한 조각은 ${div(b, y)}칸이다.`,
          "한 띠의 실제 조각 칸 수를 구했다.",
          "각 띠의 전체 칸을 조각 수만큼 똑같이 묶어 볼 수 있다.",
          "두 띠의 전체 칸이 같다고 가정했다.",
        ),
        mark(
          `실제 한 칸의 크기는 두 띠에서 같아서 ${n(Math.max(m, nCells))}칸인 ${m > nCells ? "가" : "나"} 띠 조각이 더 길다. 전체 길이가 다르므로 분수의 순서와 실제 조각의 순서가 달라질 수 있다.`,
          "실제 긴 쪽을 칸 수를 근거로 골랐다.",
          "가의 한 조각에 나의 한 조각을 맞대고 남는 칸을 비교해도 된다.",
          "더 큰 단위분수를 가진 쪽의 실제 조각이 반드시 더 길다고 했다.",
        ),
      ];
    },
    solve([a, b, x, y]) {
      const m = only(range(1, a).filter((k) => k * x === a));
      const q = only(range(1, b).filter((k) => k * y === b));
      return [
        [1 / x > 1 / y ? x : y, m > q ? 0 : 1],
        [
          [fraction(1, x), fraction(1, y)],
          [div(a, x), div(b, y)],
          [n(Math.max(m, q))],
        ],
      ];
    },
  }),
  family({
    key: "largest-legal-sample-under-a-unit-limit",
    lesson: 5,
    difficulty: "심화중",
    title: "기준보다 작은 가장 큰 견본",
    insight:
      "단위분수의 비교로 나눌 수의 방향을 먼저 정하고 남김없이 자를 수 있는 조건을 적용한다.",
    prerequisites: [p.groups, p.quotient, p.sameOrder],
    prompt: F`작은 칸이 $@$개인 띠를 칸 중간은 자르지 않고 똑같이 나눕니다. 한 조각은 이 띠 전체의 $\frac{1}{@}$보다 작아야 합니다. 같은 조건에서 한 조각을 되도록 크게 자를 때 한 조각의 단위분수와 칸 수를 구하고 다른 선택보다 큰 이유를 설명하세요.`,
    editions: [
      [24, 4],
      [36, 6],
      [40, 5],
      [36, 4],
    ],
    answer: ([d, size]) => `${fraction(1, d)}, ${n(size)}칸`,
    explain([total, line]) {
      const d = range(line + 1, total).find((x) => total % x === 0)!;
      const checked = range(line + 1, d - 1).map(
        (x) =>
          `${n(x)}조각이면 ${n(Math.floor(total / x))}칸씩 주고 ${sub(total, Math.floor(total / x) * x)}칸이 남는다.`,
      );
      return [
        [d, total / d],
        mark(
          `같은 전체를 더 많이 나누어야 한 조각이 더 작다. 따라서 분모는 ${n(line)}보다 커야 하며, 그 범위에서 한 조각을 크게 하려면 가능한 분모 중 가장 작은 것을 찾아야 한다.`,
          "기준보다 큰 분모가 필요함을 확인했다.",
          "기준 분수의 한 조각과 나눌 수의 방향을 연결해도 된다.",
          "한 조각을 작게 하려고 조각 수를 줄였다.",
        ),
        mark(
          `${checked.join(" ")} ${n(d)}조각으로는 각 조각이 ${div(total, d)}칸이므로 칸을 더 쪼개지 않아도 된다.`,
          "조각 사이에 남는 칸이 없어야 한다는 조건을 적용했다.",
          "한 조각씩 같은 수의 칸을 주고 남는 칸을 세어도 된다.",
          "칸이 남는 후보도 똑같이 나눌 수 있다고 했다.",
        ),
        mark(
          `기준보다 크면서 같은 칸 수로 나눌 수 있는 첫 분모가 ${n(d)}이다. 그보다 더 많이 나누면 한 조각이 더 작으므로 답은 ${fraction(1, d)}, ${n(total / d)}칸이다.`,
          "단위분수와 칸 수 중 하나를 맞혔다.",
          "가능한 분모를 모두 구한 뒤 작은 것부터 골라도 된다.",
          "조건에 맞는 가장 큰 분모를 골랐다.",
        ),
      ];
    },
    solve([total, line]) {
      const options = range(1, total).flatMap((size) =>
        total % size === 0 && total / size > line ? [[total / size, size]] : [],
      );
      const [d, size] = options.at(-1)!;
      return [
        [d, size],
        [[n(line)], [div(total, d)], [fraction(1, d), n(size)]],
      ];
    },
  }),
  family({
    key: "guest-transfer-with-two-receipt-tests",
    lesson: 5,
    difficulty: "심화중",
    title: "새 몫 기록으로 옮긴 사람 찾기",
    insight:
      "같은 전체의 단위분수 순서를 참석 인원 순서로 번역하고, 분모 차를 별도로 검증한다.",
    prerequisites: [p.morePeople, p.subtract, p.denom],
    prompt:
      "크기가 같은 떡을 가, 나, 다 모둠에 하나씩 준비했습니다. 처음 인원은 가 $@$명, 나 $@$명, 다 $@$명입니다. 떡을 나누기 전에 다에서 $@$명이 한꺼번에 가 또는 나 중 한 모둠으로 옮겼습니다. 각 모둠은 자기 떡을 똑같이 나누었습니다. 가가 나보다 한 사람의 몫이 더 크고, 가와 다의 몫을 나타낸 단위분수의 분모 차는 $@$입니다. 옮겨 간 모둠과 세 모둠의 한 사람 몫을 가, 나, 다 순서대로 구하고 이유를 설명하세요.",
    editions: [
      [3, 6, 9, 2, 4],
      [4, 8, 10, 2, 2],
      [4, 9, 10, 3, 3],
      [5, 8, 11, 2, 2],
    ],
    answer: ([dest, ...counts]) =>
      `${names[dest]} 모둠, ${counts.map((x) => fraction(1, x)).join(", ")}`,
    explain([a, b, c, move, gap]) {
      const da = c - move;
      const options = [
        [a + move, b, da],
        [a, b + move, da],
      ];
      const [x, y, z] = only(
        options.filter(([x, y, z]) => x < y && Math.abs(x - z) === gap),
      );
      return [
        [x === a ? 1 : 0, x, y, z],
        mark(
          `가로 옮기면 인원은 ${list(options[0])}명이고 나로 옮기면 ${list(options[1])}명이다. 다의 인원은 어느 때나 ${sub(c, move)}명이다.`,
          "이동 뒤 한 모둠의 인원을 제대로 구했다.",
          "옮기는 사람을 떼어 두고 도착 모둠에만 더해도 된다.",
          "옮긴 사람을 다의 인원에서도 그대로 셌다.",
        ),
        mark(
          `같은 떡을 똑같이 나누었을 때 가의 한 몫이 나보다 크려면 가의 인원이 더 적어야 한다. 가와 다에서 인원이 큰 쪽에서 작은 쪽을 빼면 두 경우의 분모 차는 ${options.map(([r, , s]) => sub(Math.max(r, s), Math.min(r, s))).join(", ")}이다.`,
          "몫의 크기와 인원 수의 순서가 반대임을 설명했다.",
          "두 경우의 단위분수를 실제로 써서 분모를 비교할 수 있다.",
          "한 몫이 큰 쪽은 사람이 많다고 판단했다.",
        ),
        mark(
          `두 조건을 함께 만족하는 인원은 ${list([x, y, z])}명뿐이다. 따라서 다에서 ${x === a ? "나" : "가"}로 옮겼고 세 몫은 ${[x, y, z].map((k) => fraction(1, k)).join(", ")}이다.`,
          "옮긴 모둠 또는 단위분수 세 개를 옳게 썼다.",
          "탈락한 경우가 어기는 조건을 따로 설명할 수 있다.",
          "분모의 차만 보고 가와 나의 순서를 검사하지 않았다.",
        ),
      ];
    },
    solve([a, b, c, move, gap]) {
      const dest = only(
        [0, 1].filter((i) => {
          const people = [a, b, c - move];
          people[i] += move;
          return (
            1 / people[0] > 1 / people[1] &&
            Math.abs(people[0] - people[2]) === gap
          );
        }),
      );
      const counts = [a, b, c - move];
      counts[dest] += move;
      return [
        [dest, ...counts],
        [
          [sub(c, move)],
          [sub(Math.max(counts[0], counts[2]), Math.min(counts[0], counts[2]))],
          counts.map((x) => fraction(1, x)),
        ],
      ];
    },
  }),
  family({
    key: "protect-the-smallest-of-three-servings",
    lesson: 5,
    difficulty: "심화상",
    title: "가장 작은 몫을 크게 하는 배정",
    insight:
      "가장 작은 한 몫의 분모를 제한해 수용 가능한 총인원을 계산하고 최적 배정을 완성한다.",
    prerequisites: [p.morePeople, p.groups, p.subtract],
    prompt:
      "크기가 같은 떡이 한 판씩 있는 가, 나, 다 모둠에 모두 $@$명을 배정합니다. 각 모둠에는 적어도 두 명을 넣되 가는 많아야 $@$명, 나는 많아야 $@$명입니다. 다는 별도의 인원 제한이 없습니다. 각 모둠의 떡을 그 모둠 안에서 똑같이 나눌 때, 세 모둠 중 한 사람의 몫이 가장 작은 곳의 몫을 가능한 크게 하려 합니다. 세 모둠의 인원과 그 가장 작은 몫을 구하고 다른 배정으로 더 크게 만들 수 없는 이유를 설명하세요.",
    editions: [
      [16, 4, 5],
      [19, 4, 6],
      [21, 5, 7],
      [24, 6, 8],
    ],
    answer: ([a, b, c]) =>
      `${list([a, b, c])}명, ${fraction(1, Math.max(a, b, c))}`,
    explain([total, a, b]) {
      const c = total - a - b;
      return [
        [a, b, c],
        mark(
          `떡의 크기가 같으므로 더 많은 사람으로 나눈 곳의 한 조각이 더 작다. 따라서 가장 작은 몫을 크게 하려면 세 모둠 중 가장 많은 인원을 가능한 적게 해야 한다.`,
          "최소 몫과 최대 인원이 이어짐을 밝혔다.",
          "한 몫의 단위분수에서 분모가 지켜야 할 상한을 생각해도 된다.",
          "가장 작은 모둠의 인원만 줄이면 된다고 했다.",
        ),
        mark(
          `가와 나는 많이 넣어도 ${add(a, b)}명이다. 남은 ${n(`${total}-${a}-${b}=${c}`)}명은 적어도 다에 있어야 한다. 다의 인원을 ${sub(c, 1)}명 이하로 하면 세 곳의 합이 ${add(a, b, c - 1)}명 이하가 되어 인원을 다 배정하지 못한다.`,
          "가와 나의 인원 한도를 합했다.",
          "다를 한 명 줄였을 때 가와 나에 더 보낼 자리가 없음을 설명해도 된다.",
          "다의 인원도 가와 같은 제한을 받는다고 했다.",
        ),
        mark(
          `가에 ${n(a)}명, 나에 ${n(b)}명, 다에 ${n(c)}명을 두면 모두 배정되며 다가 가장 많다. 다에 딱 ${n(c)}명만 두려면 가와 나는 각각 한도까지 차야 하므로 이 배정이 정해진다. 가장 작은 몫은 ${fraction(1, c)}이다.`,
          "한도를 채운 배정이나 최적 몫을 정확히 썼다.",
          "인원 상한을 하나씩 올려 처음 배정되는 상한을 찾을 수 있다.",
          "가나 나에 빈자리를 남겨도 다의 최소 인원이 유지된다고 했다.",
        ),
      ];
    },
    solve([total, a, b]) {
      const options = range(2, a).flatMap((x) =>
        range(2, b).flatMap((y) =>
          total - x - y >= 2 ? [[x, y, total - x - y]] : [],
        ),
      );
      const best = Math.min(...options.map((rows) => Math.max(...rows)));
      return [
        only(options.filter((rows) => Math.max(...rows) === best)),
        [
          ["가장 많은 인원을 가능한 적게"],
          [add(a, b), add(a, b, best - 1)],
          [fraction(1, best)],
        ],
      ];
    },
  }),
  family({
    key: "both-unit-comparisons-among-divisible-cuts",
    lesson: 5,
    difficulty: "심화상",
    title: "조각 수와 실제 길이가 엇갈리는 절단",
    insight:
      "두 띠의 합 조각 수, 정확한 등분 가능성, 단위분수와 실제 길이의 두 비교를 모두 적용한다.",
    prerequisites: [p.reference, p.quotient, p.sameOrder],
    prompt:
      "작은 칸의 크기가 같은 가 띠에는 $@$칸, 나 띠에는 $@$칸이 있습니다. 칸을 더 쪼개지 않고 각 띠를 똑같이 두 조각 이상으로 나누며, 두 띠에서 나온 조각은 합해서 $@$개입니다. 가의 한 조각을 가 띠 전체의 단위분수로 나타낸 수는 나의 한 조각을 나 띠 전체의 단위분수로 나타낸 수보다 큽니다. 하지만 가의 실제 한 조각은 나의 실제 한 조각보다 짧습니다. 가능한 두 단위분수를 가, 나 순서로 짝지어 모두 쓰고 이유를 설명하세요.",
    editions: [
      [12, 30, 8],
      [12, 42, 10],
      [15, 48, 11],
      [24, 72, 15],
    ],
    answer: (pairs) =>
      range(0, pairs.length / 2 - 1)
        .map(
          (i) =>
            `(${fraction(1, pairs[2 * i])}, ${fraction(1, pairs[2 * i + 1])})`,
        )
        .join(", "),
    explain([a, b, total]) {
      const paired = range(2, Math.floor((total - 1) / 2)).map((x) => [
        x,
        total - x,
      ]);
      const divisions = paired.filter(([x, y]) => a % x === 0 && b % y === 0);
      const legal = divisions.filter(([x, y]) => a / x < b / y);
      const checks = paired.map(([x, y]) => {
        if (a % x !== 0)
          return `가가 ${n(x)}조각이면 ${n(Math.floor(a / x))}칸씩 주고 ${sub(a, x * Math.floor(a / x))}칸이 남는다.`;
        if (b % y !== 0)
          return `나가 ${n(y)}조각이면 ${n(Math.floor(b / y))}칸씩 주고 ${sub(b, y * Math.floor(b / y))}칸이 남는다.`;
        return `(${list([x, y])})에서는 ${div(a, x)}칸과 ${div(b, y)}칸씩 남김없이 나눈다.`;
      });
      return [
        legal.flat(),
        mark(
          `한 조각은 각 전체에서 하나씩 골랐으므로 단위분수이다. 가의 분수가 더 크려면 가의 조각 수가 나보다 적어야 한다. 각 띠가 두 조각 이상이고 합이 ${n(total)}개인 순서쌍은 ${paired.map((x) => `(${list(x)})`).join(", ")}이다.`,
          "분수의 크기와 분모 순서가 반대임을 적용했다.",
          "조각 수의 합을 유지하며 가의 조각 수를 작은 것부터 늘려도 된다.",
          "가에 더 많은 조각을 배정했다.",
        ),
        mark(
          `각 짝에서 가의 ${n(a)}칸과 나의 ${n(b)}칸을 각각 그 조각 수로 나눈다. ${checks.join(" ")} 두 띠가 모두 나머지 없이 나뉘는 짝은 ${divisions.map((x) => `(${list(x)})`).join(", ")}뿐이다.`,
          "한 띠에서 나누어떨어지지 않는 짝을 가렸다.",
          "두 띠에서 가능한 조각 수를 먼저 따로 찾아 합이 맞는 짝을 골라도 된다.",
          "조각 수의 합만 맞으면 칸을 더 쪼개도 된다고 했다.",
        ),
        mark(
          `남은 짝에서 실제 한 조각을 구하면 가와 나 순서로 ${divisions.map(([x, y]) => `${div(a, x)}칸과 ${div(b, y)}칸`).join(", ")}이다. 가가 더 짧은 짝만 남겨 단위분수로 쓰면 ${legal.map(([x, y]) => `${fraction(1, x)}와 ${fraction(1, y)}`).join(", ")}이다. 실제 한 조각 길이는 서로 다른 전체에서 구하므로 단위분수의 순서와 다를 수 있다.`,
          "두 실제 한 조각의 칸 수를 비교했다.",
          "두 길이를 각각 칸 수로 확인한 뒤 단위분수로 표시할 수 있다.",
          "단위분수의 순서가 실제 길이 순서와 같다고 했다.",
        ),
      ];
    },
    solve([a, b, total]) {
      const legal = range(1, a)
        .flatMap((i) =>
          range(1, b).flatMap((j) => {
            if (a % i !== 0 || b % j !== 0) return [];
            const x = a / i,
              y = b / j;
            return x >= 2 && x + y === total && 1 / x > 1 / y && i < j
              ? [[x, y]]
              : [];
          }),
        )
        .sort((x, y) => x[0] - y[0]);
      return [
        legal.flat(),
        [
          [n(total)],
          legal.flatMap((row) => row.map(n)),
          legal.flatMap(([x, y]) => [fraction(1, x), fraction(1, y)]),
        ],
      ];
    },
  }),
];
