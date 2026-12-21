import {
  borrows,
  eq,
  family,
  list,
  m,
  mark,
  only,
  p,
  range,
  requireCondition,
  subtractColumns,
  tens,
  units,
} from "./shared";

const lesson = 4;

export const doubleBorrowFamilies = [
  family({
    key: "round-removal-and-return",
    lesson,
    difficulty: "심화하",
    title: "백 장 단위로 꺼내고 거슬러 놓기",
    insight:
      "빼려는 수보다 큰 몇백을 먼저 빼고 더 꺼낸 수를 되돌려 차가 같음을 설명한다.",
    prerequisites: [p.split, p.inverse, p.borrow],
    prompt:
      "보관함에 색지가 $@$장 있다. $@$장을 보내려고 하는데 처음에 꺼낼 때는 백 장 묶음으로만 꺼낼 수 있다. 필요한 만큼 보내고 남는 색지는 보관함으로 돌려놓는다. 처음에 최소 몇 장을 꺼내고 몇 장을 돌려놓아야 하는지, 마지막에 보관함에 남는 수가 그대로 빼서 구한 차와 같은지 설명하시오.",
    editions: [
      [602, 178],
      [704, 286],
      [802, 376],
      [905, 478],
    ],
    answer: ([out, back, left]) =>
      `${m(out)}장을 꺼내고 ${m(back)}장을 돌려놓으면 ${m(left)}장이 남는다.`,
    explain([stock, order]) {
      const out = Math.ceil(order / 100) * 100,
        back = out - order,
        left = stock - order;
      return [
        [out, back, left],
        mark(
          `${m(out - 100)}장만 꺼내면 필요한 ${m(order)}장보다 적다. 그다음 백 장 묶음까지 꺼내 ${m(out)}장을 만들면 주문을 채울 수 있으므로 그 수가 최소이다.`,
          "백 장 단위로 주문에 처음 닿는 수를 찾는다.",
          "백 장씩 보태다가 주문보다 적지 않은 첫 수를 찾아도 된다.",
          "주문과 가까운 몇백을 골라도 주문보다 적으면 안 된다는 점을 놓친다.",
        ),
        mark(
          `꺼낸 것 중 보내지 않는 것은 ${eq(`${out}-${order}`, back)}장이다. 보관함에서 처음에는 ${eq(`${stock}-${out}`, stock - out)}장이 남고, 다시 ${m(back)}장이 들어와 ${eq(`${stock - out}+${back}`, left)}장이 된다.`,
          "주문보다 더 꺼낸 양만 되돌린다.",
          "꺼낸 묶음에서 주문분을 제외해 남은 낱개를 센다.",
          "되돌리는 수까지 보관함에서 뺀다.",
        ),
        mark(
          `실제로 빠져나간 것은 주문한 ${m(order)}장뿐이다. 처음 수에서 바로 빼면 두 번 받아내린다. ${subtractColumns(stock, order)} 차는 ${eq(`${stock}-${order}`, left)}장으로 같다.`,
          "두 번 내림으로 구한 직접 뺄셈과 맞춰 본다.",
          "남은 색지에 보낸 양을 더해 처음 양을 확인한다.",
          "꺼낸 묶음 전체가 빠져나갔다고 생각한다.",
        ),
      ];
    },
    check([stock, order]) {
      const sent = range(1, Math.floor(stock / 100))
        .map((n) => n * 100)
        .find((n) => n >= order)!;
      requireCondition(borrows(stock, order) === 2 && sent > order);
      return [
        [sent, sent - order, stock - order],
        m(sent),
        eq(`${sent}-${order}`, sent - order),
        eq(`${stock}-${order}`, stock - order),
      ];
    },
  }),
  family({
    key: "double-posted-dispatch",
    lesson,
    difficulty: "심화하",
    title: "한 출고가 두 번 찍힌 장부",
    insight:
      "같은 출고 한 건을 되돌려 현재량을 고치고 장부를 다시 되감아 처음 재고를 확인한다.",
    prerequisites: [p.inverse, p.same, p.borrow],
    prompt:
      "공방에서 나무 조각 $@$개를 한 번 보냈다. 장부에는 같은 출고량을 두 번 빼서 $@$개가 남았다고 적혀 있다. 공방에 실제로 남은 수와 출고 전의 수를 구하시오. 출고 전 수에서 한 건만 빼서 실제 나간 뒤의 수를 확인하시오.",
    editions: [
      [178, 248],
      [286, 132],
      [198, 207],
      [267, 169],
    ],
    answer: ([stock, left]) =>
      `출고 전 ${m(stock)}개, 실제 남은 수 ${m(left)}개`,
    explain([sent, reading]) {
      const left = reading + sent,
        stock = left + sent;
      return [
        [stock, left],
        mark(
          `두 번 중 한 번은 장부에서만 더 빠졌다. 그 한 건을 도로 더해 실제 남은 수 ${eq(`${reading}+${sent}`, left)}개를 구한다.`,
          "잘못 빠진 출고 한 건만 먼저 돌려놓는다.",
          "장부에 두 번 들어간 같은 출고 표시를 하나 지워도 된다.",
          "실제 남은 수를 구할 때 두 건을 모두 되돌린다.",
        ),
        mark(
          `실제 남은 수에는 정말로 보낸 물량이 빠져 있다. 그 물량도 도로 합치면 출고 전에는 ${eq(`${left}+${sent}`, stock)}개가 있었다.`,
          "두 번째 덧셈이 출고 전으로 가는 것임을 구별한다.",
          "틀린 기록에 출고량 두 개를 더해 처음 수를 구한다.",
          "출고 전 수와 실제 남은 수를 같은 수라고 본다.",
        ),
        mark(
          `출고 전 수에서 ${m(sent)}개를 한 번만 빼면 된다. ${subtractColumns(stock, sent)} 따라서 ${eq(`${stock}-${sent}`, left)}개가 남아 복구한 장부와 맞는다.`,
          "두 자리에서 받아내리며 실제 출고 결과를 확인한다.",
          "실제 남은 양과 출고량의 합으로 처음 수를 확인한다.",
          "출고를 되돌린 후 다시 두 건을 뺀다.",
        ),
      ];
    },
    check([sent, reading]) {
      const stock = reading + 2 * sent,
        left = stock - sent;
      requireCondition(stock < 1000 && borrows(stock, sent) === 2);
      return [
        [stock, left],
        eq(`${reading}+${sent}`, left),
        eq(`${left}+${sent}`, stock),
        eq(`${stock}-${sent}`, left),
      ];
    },
  }),
  family({
    key: "two-shelves-reserve",
    lesson,
    difficulty: "심화중",
    title: "재고는 같아도 보관 조건이 다른 출고",
    insight:
      "총 출고량이 같은 두 계획에서 창고별로 남는 양을 구해 두 예비량 조건을 동시에 확인한다.",
    prerequisites: [p.three, p.same, p.borrow],
    prompt:
      "가 창고에 상자가 $@$개, 나 창고에 $@$개 있다. 주문 두 건은 $@$개와 $@$개이다. 가에서 첫 주문, 나에서 둘째 주문을 보내는 방법과, 가에서 두 주문을 모두 보내는 방법을 비교한다. 출고 뒤 가에는 $@$개 이상, 나에는 $@$개 이상이 남아야 한다. 가능한 방법과 그 방법에서 두 창고에 남는 수를 쓰고, 두 방법의 남은 전체는 왜 같은지 설명하시오.",
    editions: [
      [604, 702, 178, 286, 300, 410],
      [732, 605, 186, 279, 260, 420],
      [805, 704, 276, 188, 450, 480],
      [706, 603, 197, 268, 235, 410],
    ],
    answer: ([kind, a, b]) =>
      `${kind === 1 ? "두 창고에서 나누어 보내고" : "가에서 두 주문을 모두 보내고"} 가에 ${m(a)}개, 나에 ${m(b)}개 남는다.`,
    explain([a, b, x, y, minA, minB]) {
      const left = a - x,
        right = b - y,
        all = a - x - y,
        split = left >= minA && right >= minB;
      return [
        [split ? 1 : 2, split ? left : all, split ? right : b],
        mark(
          `나누어 보내면 가에는 ${eq(`${a}-${x}`, left)}개, 나에는 ${eq(`${b}-${y}`, right)}개가 남는다. 가의 뺄셈을 자리별로 확인한다. ${subtractColumns(a, x)} 두 예비량 ${m(minA)}개와 ${m(minB)}개를 함께 지킬 수 ${split ? "있다" : "없다"}.`,
          "나누어 보낼 때 양쪽에서 각 주문을 뺀다.",
          "두 창고에 주문을 보낸 뒤 남는 양을 나란히 기록한다.",
          "재고를 합한 뒤 하나의 기준만 확인한다.",
        ),
        mark(
          `가에서 모두 보내면 주문은 ${eq(`${x}+${y}`, x + y)}개이고, 가는 ${eq(`${a}-${x + y}`, all)}개가 남는다. 나에서 내보낸 상자는 없으므로 ${m(b)}개가 그대로 남는다. 이 방법은 두 예비량을 함께 ${split ? "채우지 못한다" : "채운다"}.`,
          "몰아서 보내는 방법에도 두 창고의 하한을 적용한다.",
          "가에서 첫 주문과 둘째 주문을 차례로 빼어도 된다.",
          "나에서 보내지 않았는데도 나의 재고에서 주문량을 뺀다.",
        ),
        mark(
          `나눠 보내고 남은 전체는 ${eq(`${left}+${right}`, left + right)}개이며, 가에서만 보내고 남은 전체는 ${eq(`${all}+${b}`, all + b)}개로 같다. 각각의 창고에 남는 수는 달라도 처음 전체와 보낸 전체가 두 방법에서 같기 때문이다.`,
          "각 창고 하한과 전체 보존을 구분한다.",
          "두 방법 모두 처음 전체에서 두 주문분만 빠지는 식을 써도 된다.",
          "전체가 같으면 각각 남는 수도 같다고 말한다.",
        ),
      ];
    },
    check([a, b, x, y, minA, minB]) {
      const rows = [
        [1, a - x, b - y],
        [2, a - (x + y), b],
      ];
      const chosen = only(rows.filter(([, g, n]) => g >= minA && n >= minB));
      requireCondition(borrows(a, x) === 2 && borrows(b, y) === 2);
      return [
        chosen,
        eq(`${a}-${x}`, a - x),
        eq(`${a}-${x + y}`, a - x - y),
        eq(`${a - x}+${b - y}`, a + b - x - y),
      ];
    },
  }),
  family({
    key: "equal-shelf-after-dispatch",
    lesson,
    difficulty: "심화중",
    title: "보내고 난 뒤 똑같이 남기는 이동",
    insight:
      "각 창고의 두 번 내림을 거쳐 남은 차이를 구하고 이동 한 묶음이 두 쪽에 작용함을 사용한다.",
    prerequisites: [p.same, p.split, p.borrow],
    prompt:
      "가에 상자가 $@$개, 나에 $@$개 있다. 가에서는 $@$개를 보내고 나에서는 $@$개를 보낸다. 두 곳에 남은 수가 같도록 한쪽에서 다른 쪽으로 상자를 옮긴다. 어느 쪽에서 몇 개를 옮기고 두 곳에 각각 몇 개가 남는지 설명하시오.",
    editions: [
      [604, 701, 178, 287],
      [705, 802, 268, 379],
      [812, 901, 358, 463],
      [515, 702, 267, 446],
    ],
    answer: ([direction, k, end]) =>
      `${direction ? "가에서 나로" : "나에서 가로"} ${m(k)}개, 각각 ${m(end)}개`,
    explain([a, b, x, y]) {
      const left = a - x,
        right = b - y,
        fromLeft = left > right,
        distance = Math.abs(left - right),
        k = distance / 2;
      const end = Math.min(left, right) + k;
      return [
        [Number(fromLeft), k, end],
        mark(
          `가에서는 ${eq(`${a}-${x}`, left)}개가 남는다. ${subtractColumns(a, x)} 나에서는 ${eq(`${b}-${y}`, right)}개가 남는다. ${subtractColumns(b, y)}`,
          "가와 나의 남은 개수를 구한다.",
          "각각 출고 뒤의 백·십·낱개 수를 정리한다.",
          "두 출고량을 서로 바꾸어 뺀다.",
        ),
        mark(
          `더 많은 곳은 ${fromLeft ? "가" : "나"}이며 차는 ${eq(`${Math.max(left, right)}-${Math.min(left, right)}`, distance)}개이다. 한 개를 옮길 때 많은 곳은 하나 줄고 적은 곳은 하나 늘므로 차는 두 개씩 줄어든다. ${eq(`${k}+${k}`, distance)}이므로 ${m(k)}개를 옮기면 차가 없어진다.`,
          "한 개를 옮길 때의 두 변화를 하나씩 센다.",
          "차이가 나는 부분을 두 곳이 똑같이 나누도록 짝지어도 된다.",
          "차이 전체를 옮겨 두 양의 크기만 바뀐다.",
        ),
        mark(
          `더 많았던 곳은 ${eq(`${Math.max(left, right)}-${k}`, end)}개, 더 적었던 곳은 ${eq(`${Math.min(left, right)}+${k}`, end)}개가 된다. 같은 수가 되므로 옮기는 방향과 수가 맞다.`,
          "이동 뒤 두 곳의 수가 같은지 확인한다.",
          "전체가 그대로인 점과 두 양이 같은 점을 함께 확인한다.",
          "한쪽의 이동 결과만 구하고 다른 쪽도 같다고 단정한다.",
        ),
      ];
    },
    check([a, b, x, y]) {
      const left = a - x,
        right = b - y,
        end = (a + b - x - y) / 2;
      requireCondition(
        Number.isInteger(end) &&
          left !== right &&
          borrows(a, x) === 2 &&
          borrows(b, y) === 2,
      );
      const k = Math.abs(end - left);
      return [
        [Number(left > right), k, end],
        eq(`${b}-${y}`, right),
        eq(`${k}+${k}`, Math.abs(left - right)),
        eq(`${Math.min(left, right)}+${k}`, end),
      ];
    },
  }),
  family({
    key: "shared-debit-with-two-limits",
    lesson,
    difficulty: "심화상",
    title: "두 창고에서 같이 지울 수 있는 양",
    insight:
      "두 예비량이 주는 공통 후보 구간을 구하고 각 창고의 낱개·십 묶음 내림 조건을 함께 적용한다.",
    prerequisites: [p.compare, p.inverse, p.borrow, p.count],
    prompt:
      "가 창고에 연필 $@$자루, 나 창고에 $@$자루가 있다. 두 창고에서 각각 같은 수를 꺼내며 그 수는 $@$부터 $@$까지이다. 꺼내고 나면 가에는 $@$자루 이상, 나에는 $@$자루 이하가 남아야 한다. 어느 창고에서든 뺄셈에 받아내림이 두 번 생기는 경우만 허용한다. 꺼낼 수 있는 수를 작은 순서로 모두 구하고 설명하시오.",
    editions: [
      [551, 667, 295, 304, 248, 371],
      [614, 737, 272, 282, 333, 464],
      [606, 730, 275, 283, 324, 454],
      [522, 716, 247, 253, 270, 468],
    ],
    answer: (ns) => `각 창고에서 ${list(ns)}자루를 꺼낼 수 있다.`,
    explain([a, b, start, end, minA, maxB]) {
      const hi = Math.min(end, a - minA),
        lo = Math.max(start, b - maxB),
        inside = range(lo, hi);
      const found = inside.filter(
        (n) => borrows(a, n) === 2 && borrows(b, n) === 2,
      );
      const test = (x: number, n: number) => {
        const u = Number(units(x) < units(n));
        const noTens = tens(x) - u >= tens(n);
        if (!u)
          return `낱개 ${m(units(x))}개에서 ${m(units(n))}개를 바로 뺄 수 있어 두 번 내리지 않는다`;
        if (noTens)
          return `십 묶음을 하나 내줘도 ${m(tens(x) - 1)}묶음에서 ${m(tens(n))}묶음을 바로 뺄 수 있어 한 번만 내린다`;
        return `낱개가 모자라고 십 묶음도 한 개를 내준 뒤 모자라 두 번 내린다`;
      };
      return [
        found,
        mark(
          `가에는 ${m(minA)}자루 이상 남겨야 하므로 ${eq(`${a}-${minA}`, a - minA)}자루까지 꺼낼 수 있다. 나는 ${m(maxB)}자루 이하여야 하므로 ${eq(`${b}-${maxB}`, b - maxB)}자루부터 꺼낼 수 있다. 처음 범위와 겹치는 후보는 ${m(lo)}부터 ${m(hi)}까지이다.`,
          "남은 수의 양쪽 조건을 꺼내는 수의 범위로 바꾼다.",
          "주어진 수를 각각 빼서 두 예비량 조건이 맞는 것에 표시한다.",
          "이상과 이하의 방향을 꺼내는 수에 그대로 적용한다.",
        ),
        mark(
          `낱개가 모자라면 십 묶음에서 하나를 내주고, 줄어든 십 묶음으로 뺄 수 없으면 백 묶음에서도 하나를 내준다. ${inside.map((n) => `${m(n)}을 빼면 가는 ${test(a, n)}. 나는 ${test(b, n)}.`).join(" ")}`,
          "낱개 조건과 하나 내준 뒤의 십 묶음 조건을 함께 검사한다.",
          "모든 후보에서 두 세로셈을 쓰고 받아내림을 표시한다.",
          "십 묶음 하나를 내주기 전의 숫자로 두 번째 내림을 판단한다.",
        ),
        mark(
          `두 창고에서 모두 두 번씩 내리는 수는 ${list(found)}이다. 이 수들은 남은 양의 범위도 통과했고 다른 수는 적어도 한 조건을 어겼으므로 모두 찾았다.`,
          "두 창고의 내림 조건에 모두 맞는 후보만 고른다.",
          "가와 나의 통과 목록을 따로 적어 공통 후보를 찾는다.",
          "어느 한쪽에서 두 번 내리는 수까지 포함한다.",
        ),
      ];
    },
    check([a, b, start, end, minA, maxB]) {
      const row = range(start, end).filter(
        (n) => a - n >= minA && b - n <= maxB,
      );
      const found = row.filter(
        (n) => borrows(a, n) === 2 && borrows(b, n) === 2,
      );
      requireCondition(found.length >= 2 && found.length < row.length);
      return [found, eq(`${a}-${minA}`, a - minA), m(found[0]), m(found[0])];
    },
  }),
  family({
    key: "best-lower-remaining-stock",
    lesson,
    difficulty: "심화상",
    title: "두 상점 중 적게 남는 쪽을 보호하기",
    insight:
      "공동 출고량을 보존해 나의 출고량을 구하고, 두 번 내림 조건을 통과한 배치의 작은 잔량을 비교한다.",
    prerequisites: [p.compare, p.inverse, p.borrow, p.count],
    prompt:
      "가 가게에 봉투 $@$장, 나 가게에 $@$장이 있다. 두 곳에서 합쳐 $@$장을 보낸다. 가가 보낼 수 있는 수는 $@$장, $@$장, $@$장 중 하나이고, 나가 나머지를 보낸다. 각 가게가 남은 수를 뺄셈으로 구할 때 두 곳 모두 받아내림이 두 번이어야 한다. 이 조건을 지키면서 남는 수가 더 적은 가게의 봉투를 가장 많이 남길 방법을 구하고, 보낼 수와 남을 수를 각각 설명하시오.",
    editions: [
      [552, 641, 581, 194, 288, 324],
      [630, 535, 543, 236, 276, 294],
      [701, 692, 495, 175, 198, 298],
      [714, 604, 511, 185, 196, 224],
    ],
    answer: ([x, y, left, right]) =>
      `가에서 ${m(x)}장, 나에서 ${m(y)}장을 보내 가에 ${m(left)}장, 나에 ${m(right)}장을 남긴다.`,
    explain([a, b, total, x, y, z]) {
      const rows = [x, y, z].map((g) => ({
        g,
        n: total - g,
        left: a - g,
        right: b - (total - g),
        c: borrows(a, g),
        d: borrows(b, total - g),
      }));
      const valid = rows.filter((r) => r.c === 2 && r.d === 2);
      const low = (r: (typeof rows)[number]) => Math.min(r.left, r.right);
      const best = valid.reduce((v, r) => (low(r) > low(v) ? r : v));
      return [
        [best.g, best.n, best.left, best.right],
        mark(
          `가의 출고량을 하나 고르면 나의 출고량은 전체에서 가의 몫을 뺀 값으로 정해진다. 차례로 ${rows.map((r) => eq(`${total}-${r.g}`, r.n)).join(", ")}장이다.`,
          "합계를 유지하며 나의 몫을 하나씩 연결한다.",
          "가와 나의 출고량을 더해 전체로 맞추어도 된다.",
          "나도 가와 똑같이 보낸다고 생각한다.",
        ),
        mark(
          `${rows.map((r) => `가가 ${m(r.g)}장을 보낼 때 가는 ${eq(`${a}-${r.g}`, r.left)}장, 나는 ${eq(`${b}-${r.n}`, r.right)}장이 남는다. 받아내림은 각각 ${m(r.c)}번, ${m(r.d)}번이다.`).join(" ")} 두 번씩 받아내리는 짝에서만 남는 수를 비교한다.`,
          "두 뺄셈을 각각 검사하고 하나라도 횟수가 다르면 제외한다.",
          "낱개가 모자라고 내어 준 뒤 십 묶음도 모자라는지 확인한다.",
          "두 가게의 받아내림 횟수를 합쳐 두 번인지 검사한다.",
        ),
        mark(
          `조건을 지킨 짝마다 더 적게 남은 가게의 장수는 ${list(valid.map(low))}장이다. 그중 가장 큰 ${m(low(best))}장이 남는 방법에서는 가가 ${m(best.g)}장, 나가 ${m(best.n)}장을 보낸다. 이때 가의 뺄셈은 다음과 같다. ${subtractColumns(a, best.g)} 나에서도 확인한다. ${subtractColumns(b, best.n)}`,
          "유효한 배치마다 작은 잔량을 뽑아 서로 비교한다.",
          "두 잔량 모두를 최대한 높이는 기준으로 두 후보를 비교한다.",
          "두 잔량의 합을 최대화하려고 한다.",
        ),
      ];
    },
    check([a, b, total, x, y, z]) {
      const possible = [x, y, z]
        .map((g) => [g, total - g, a - g, b - (total - g)])
        .filter(([g, n]) => borrows(a, g) === 2 && borrows(b, n) === 2);
      const score = (r: number[]) => Math.min(r[2], r[3]);
      const best = Math.max(...possible.map(score));
      requireCondition(possible.length === 2);
      const row = only(possible.filter((r) => score(r) === best));
      return [
        row,
        eq(`${total}-${x}`, total - x),
        eq(`${a}-${row[0]}`, row[2]),
        m(best),
      ];
    },
  }),
];
