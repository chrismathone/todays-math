import {
  borrows,
  eq,
  family,
  list,
  m,
  mark,
  only,
  p,
  requireCondition,
  subtractColumns,
} from "./shared";

const lesson = 3;

export const singleBorrowFamilies = [
  family({
    key: "reserve-before-unpacking",
    lesson,
    difficulty: "심화하",
    title: "먼저 남겨 놓는 예비 물품",
    insight:
      "남길 예비분을 재고에서 먼저 떼어 실제 쓸 수 있는 양과 요청량을 비교한다.",
    prerequisites: [p.story, p.compare, p.group],
    prompt:
      "학교에 이름표가 $@$장 있다. 다음 주를 위해 $@$장을 남겨 놓고, 이번 주에 $@$장을 보내려고 한다. 예비분에 손대지 않고 보낼 수 있는지 판단하고, 보낸다면 얼마나 남는지, 못 보낸다면 얼마나 모자라는지 설명하시오.",
    editions: [
      [642, 218, 403],
      [572, 231, 358],
      [736, 285, 425],
      [815, 304, 534],
    ],
    answer: ([avail, gap, enough]) =>
      `보낼 수 있는 양은 ${m(avail)}장이다. ${enough ? `${m(gap)}장이 더 남는다.` : `${m(gap)}장이 모자란다.`}`,
    explain([stock, reserve, request]) {
      const useful = stock - reserve,
        gap = Math.abs(useful - request),
        ok = useful >= request;
      return [
        [useful, gap, Number(ok)],
        mark(
          `다음 주 몫을 먼저 떼어 놓으므로 지금 쓸 수 있는 수는 ${m(stock)}에서 ${m(reserve)}을 뺀 값이다. ${subtractColumns(stock, reserve)} 쓸 수 있는 이름표는 ${eq(`${stock}-${reserve}`, useful)}장이다.`,
          "예비분을 먼저 분리하는 식을 세운다.",
          "출고 목록에서 다음 주 몫을 따로 표시한다.",
          "처음 재고 전체로 요청을 받을 수 있다고 판단한다.",
        ),
        mark(
          `쓸 수 있는 ${m(useful)}장과 요청받은 ${m(request)}장을 비교하면 ${ok ? "쓸 수 있는 쪽이 더 많다" : "요청받은 쪽이 더 많다"}. 따라서 ${ok ? "보낼 수 있다" : "전부 보낼 수 없다"}.`,
          "예비분을 뺀 수를 요청량과 비교한다.",
          "요청량과 예비분의 합을 전체 재고와 비교한다.",
          "요청량을 예비분 자체와 비교한다.",
        ),
        mark(
          `두 양의 차는 ${eq(`${Math.max(useful, request)}-${Math.min(useful, request)}`, gap)}장이다. 이 수가 ${ok ? "예비분과 별도로 더 남는" : "예비분에 손대지 않을 때 모자라는"} 양이다.`,
          "차이가 여유인지 부족인지 구별한다.",
          "전체 재고와 예비분·요청량의 합 사이의 차를 구해도 된다.",
          "예비분까지 더 남는 양에 포함한다.",
        ),
      ];
    },
    check([stock, reserve, request]) {
      const delta = stock - (reserve + request);
      requireCondition(borrows(stock, reserve) <= 1 && delta !== 0);
      return [
        [request + delta, Math.abs(delta), Number(delta >= 0)],
        eq(`${stock}-${reserve}`, request + delta),
        m(request + delta),
        eq(
          `${Math.max(request + delta, request)}-${Math.min(request + delta, request)}`,
          Math.abs(delta),
        ),
      ];
    },
  }),
  family({
    key: "return-check-by-inverse",
    lesson,
    difficulty: "심화하",
    title: "어느 봉투가 반납된 물량인가",
    insight:
      "출고 뒤 남은 양에 도로 더해 처음 기록과 맞는 봉투를 고르고 뺄셈으로 확인한다.",
    prerequisites: [p.inverse, p.place, p.compare],
    prompt:
      "종이띠가 처음에 $@$장 있었고, 봉투 한 개를 내보낸 뒤 $@$장이 남았다. 내보낸 봉투의 장수 후보는 $@$장과 $@$장이다. 어느 봉투를 내보냈는지, 두 후보를 남은 양에 더한 결과로 판단하고 처음 양에서 빼 보아 설명하시오.",
    editions: [
      [684, 461, 213, 223],
      [742, 524, 218, 228],
      [863, 531, 322, 332],
      [953, 715, 238, 228],
    ],
    answer: ([a]) => `${m(a)}장 든 봉투`,
    explain([start, left, a, b]) {
      const sent = start - left;
      return [
        [sent],
        mark(
          `나간 것을 되돌리면 남은 양과 합쳐 처음 양이 되어야 한다. 첫 후보를 돌려놓으면 ${eq(`${left}+${a}`, left + a)}장이다.`,
          "남은 양과 첫 후보를 더하는 까닭을 적는다.",
          "처음 양에서 첫 후보를 빼 남은 양과 맞춰도 된다.",
          "후보를 남은 양에서 다시 뺀다.",
        ),
        mark(
          `둘째 후보를 돌려놓으면 ${eq(`${left}+${b}`, left + b)}장이다. 처음 기록 ${m(start)}장과 맞는 것은 ${m(sent)}장 든 봉투뿐이다.`,
          "두 후보를 같은 기준으로 비교한다.",
          "두 후보를 모두 넣어 보는 그림이나 수식을 써도 된다.",
          "처음 수와 비교하지 않고 후보끼리만 비교한다.",
        ),
        mark(
          `처음 양에서 선택한 봉투를 빼면 ${eq(`${start}-${sent}`, left)}이다. ${subtractColumns(start, sent)} 남았다는 기록과 같다.`,
          "나간 양을 뺀 뒤 실제 남은 양을 확인한다.",
          "처음 수에서 남은 수를 직접 빼서 선택을 검산한다.",
          "더한 관계와 뺀 관계에서 처음 수의 역할을 바꾼다.",
        ),
      ];
    },
    check([start, left, a, b]) {
      const exactly = only([a, b].filter((x) => start - x === left));
      requireCondition(borrows(start, exactly) <= 1);
      return [
        [exactly],
        eq(`${left}+${a}`, left + a),
        eq(`${left}+${b}`, left + b),
        eq(`${start}-${exactly}`, left),
      ];
    },
  }),
  family({
    key: "opposing-stock-gaps",
    lesson,
    difficulty: "심화중",
    title: "처음 더 많았던 점포의 뒤집힌 순서",
    insight:
      "처음 재고의 차이와 나간 양의 차이를 따로 구하여 남은 양의 역전을 설명한다.",
    prerequisites: [p.story, p.same, p.compare],
    prompt:
      "가게 가와 나에 천 조각이 각각 $@$장, $@$장 있었다. 가에서 $@$장, 나에서 $@$장이 팔렸다. 처음에 더 많았던 곳이 나중에도 더 많은지, 처음 재고의 차이와 팔린 양의 차이를 비교해 설명하고 두 곳에 남은 수를 쓰시오.",
    editions: [
      [673, 566, 348, 224],
      [763, 654, 392, 244],
      [694, 583, 269, 168],
      [826, 715, 384, 253],
    ],
    answer: ([a, b, gap]) =>
      `가 ${m(a)}장, 나 ${m(b)}장, ${a > b ? "가" : "나"}가 ${m(gap)}장 더 남았다.`,
    explain([a, b, x, y]) {
      const initial = a - b,
        sold = x - y,
        left = a - x,
        right = b - y,
        gap = Math.abs(left - right);
      return [
        [left, right, gap],
        mark(
          `처음에는 가가 ${eq(`${a}-${b}`, initial)}장 더 많았다. 나와 같은 수만큼 팔릴 때까지는 이 차이가 그대로이다.`,
          "처음 가가 앞선 차이를 구한다.",
          "두 가게에 처음부터 똑같이 있던 부분을 제외해도 된다.",
          "처음 재고만 보고 나중의 순서를 결정한다.",
        ),
        mark(
          `하지만 가는 나보다 ${eq(`${x}-${y}`, sold)}장 더 팔았다. 이 수는 처음의 차이 ${m(initial)}장보다 ${sold > initial ? "크므로 순서가 바뀐다" : "작으므로 순서는 그대로이다"}. 두 차이의 차는 ${eq(`${Math.max(sold, initial)}-${Math.min(sold, initial)}`, gap)}장이다.`,
          "더 많이 팔린 양을 처음 차이와 대조한다.",
          "두 가게에서 같은 판매 수를 먼저 빼고 가의 추가 판매만 반영한다.",
          "판매가 많을수록 재고도 더 많이 남는다고 생각한다.",
        ),
        mark(
          `가에는 ${eq(`${a}-${x}`, left)}장이 남는다. ${subtractColumns(a, x)} 나에는 ${eq(`${b}-${y}`, right)}장이 남으므로 ${left > right ? "가" : "나"}가 ${m(gap)}장 더 많이 남았음을 확인할 수 있다.`,
          "남은 두 양을 구하여 순서와 차이를 확인한다.",
          "남은 양 한쪽과 앞에서 구한 차로 다른 쪽을 확인한다.",
          "각 가게에서 다른 가게의 판매량을 뺀다.",
        ),
      ];
    },
    check([a, b, x, y]) {
      const left = a - x,
        right = b - y;
      requireCondition(
        left !== right && borrows(a, x) <= 1 && borrows(b, y) <= 1,
      );
      return [
        [left, right, Math.abs(left - right)],
        eq(`${a}-${b}`, a - b),
        eq(`${x}-${y}`, x - y),
        eq(`${a}-${x}`, left),
      ];
    },
  }),
  family({
    key: "separated-reading-counter",
    lesson,
    difficulty: "심화중",
    title: "이어 하지 않은 두 번의 검사",
    insight:
      "중간에 추가한 양을 복원해 연속 구간의 차이를 분리하고 전체 검사량을 검산한다.",
    prerequisites: [p.three, p.inverse, p.story],
    prompt:
      "공방에서 검사할 종이 $@$장으로 첫 검사를 시작했다. 첫 검사를 마쳤을 때 검사하지 않은 종이는 $@$장이었고, 여기에 새 종이 $@$장을 더해 두 번째 검사를 했다. 두 번째 검사가 끝나니 $@$장이 남았다. 두 검사에서 확인한 장수를 각각 구하고 어느 쪽에서 얼마나 더 많이 검사했는지 설명하시오.",
    editions: [
      [782, 451, 123, 368],
      [756, 412, 138, 370],
      [876, 521, 144, 452],
      [864, 543, 134, 412],
    ],
    answer: ([x, y, gap]) =>
      `첫 검사 ${m(x)}장, 두 번째 검사 ${m(y)}장, ${x > y ? "첫" : "두 번째"} 검사에서 ${m(gap)}장 더 했다.`,
    explain([start, first, added, last]) {
      const x = start - first,
        second = first + added,
        y = second - last,
        gap = Math.abs(x - y);
      return [
        [x, y, gap],
        mark(
          `첫 검사를 할 때에는 종이를 더 넣지 않았다. 처음과 첫 검사 직후의 차가 검사한 수이므로 ${eq(`${start}-${first}`, x)}장이다.`,
          "첫 검사에서 연속된 앞뒤 수를 고른다.",
          "첫 검사에서 본 종이와 남은 종이를 합쳐 처음 수를 확인한다.",
          "두 번째까지 끝난 뒤의 수를 처음에서 뺀다.",
        ),
        mark(
          `두 번째 검사 직전에는 남은 종이에 새 종이를 더해 ${eq(`${first}+${added}`, second)}장이 있었다. 그중 ${m(last)}장이 남았으므로 ${eq(`${second}-${last}`, y)}장을 검사했다. ${subtractColumns(second, last)}`,
          "새 종이를 보탠 뒤의 시작 수를 먼저 정한다.",
          "두 번째 검사에서 본 종이와 검사하지 않은 종이를 나누어 그린다.",
          "첫 검사 직후 수를 두 번째 검사 직전 수로 그대로 쓴다.",
        ),
        mark(
          `두 수를 비교하면 차는 ${eq(`${Math.max(x, y)}-${Math.min(x, y)}`, gap)}장이다. 검사를 모두 마치면서 줄어든 장수는 ${eq(`${x}+${y}`, x + y)}장으로, 처음 종이와 새 종이를 더해 남은 양을 뺀 ${eq(`${start}+${added}-${last}`, x + y)}장과 같다.`,
          "검사량의 차와 두 검사의 합을 대조한다.",
          "처음 양과 추가한 양에서 검사량 두 개를 빼 마지막 기록을 확인한다.",
          "추가한 수를 검사한 수에 곧바로 더한다.",
        ),
      ];
    },
    check([start, first, added, last]) {
      const all = start + added - last;
      const x = start - first,
        y = all - x;
      requireCondition(
        x > 0 &&
          y > 0 &&
          x !== y &&
          borrows(start, first) <= 1 &&
          borrows(first + added, last) <= 1,
      );
      return [
        [x, y, Math.abs(x - y)],
        eq(`${start}-${first}`, x),
        eq(`${first + added}-${last}`, y),
        eq(`${start}+${added}-${last}`, all),
      ];
    },
  }),
  family({
    key: "ordered-inventory-pickups",
    lesson,
    difficulty: "심화상",
    title: "받아내림 기록을 지키는 인수 순서",
    insight:
      "첫 인수 뒤 보관량과 두 차례의 받아내림 횟수를 적용하여 순서가 있는 후보를 검토한다.",
    prerequisites: [p.count, p.compare, p.three],
    prompt:
      "도서실에 책 $@$권이 있다. 두 번에 나누어 책을 보낸다. 발송량 후보는 $@$권, $@$권, $@$권이며, 서로 다른 두 후보를 골라 적힌 수만큼 차례로 보낸다. 첫 발송 뒤 적어도 $@$권은 남아야 한다. 첫 발송의 뺄셈에는 받아내림이 없고, 둘째 발송의 뺄셈에는 받아내림이 한 번이어야 한다. 가능한 모든 발송 순서와 그때 최종 남는 책을 설명하시오.",
    editions: [
      [879, 209, 257, 324, 609],
      [857, 120, 215, 256, 625],
      [793, 172, 181, 313, 552],
      [965, 152, 302, 358, 626],
    ],
    answer: (ns) =>
      ns
        .filter((_, i) => i % 3 === 0)
        .map(
          (x, i) =>
            `${m(x)}권을 보낸 뒤 ${m(ns[3 * i + 1])}권을 보내면 ${m(ns[3 * i + 2])}권이 남는다.`,
        )
        .join(" "),
    explain([stock, a, b, c, floor]) {
      const steps = [a, b, c].map((x) => ({
        x,
        n: stock - x,
        k: borrows(stock, x),
      }));
      const valid = steps.filter((r) => r.n >= floor && r.k === 0);
      const rounds = valid.flatMap((r) =>
        [a, b, c]
          .filter((y) => y !== r.x)
          .map((y) => ({
            x: r.x,
            n: r.n,
            y,
            rest: r.n - y,
            k: borrows(r.n, y),
          })),
      );
      const found = rounds.filter((r) => r.k === 1);
      return [
        found.flatMap((r) => [r.x, r.y, r.rest]),
        mark(
          `첫 발송 후보를 하나씩 빼 보면 ${steps.map((r) => `${eq(`${stock}-${r.x}`, r.n)}에서 ${m(r.k)}번`).join(", ")} 받아내린다. 첫 발송 뒤의 수가 ${m(floor)} 이상이고 내림이 없는 첫 발송은 ${list(valid.map((r) => r.x))}권이다.`,
          "첫 발송 후보마다 보관량과 받아내림을 구별한다.",
          "첫 발송에서 각 자리 숫자와 보관 기준을 표에 적는다.",
          "첫 발송 조건 중 하나만 검사한다.",
        ),
        mark(
          `남은 후보 중 이미 보낸 것은 다시 보내지 않는다. ${rounds.map((r) => `${m(r.x)}권을 먼저 보낸 뒤 ${m(r.y)}권을 보내면 ${eq(`${r.n}-${r.y}`, r.rest)}권이 남고 ${m(r.k)}번 받아내린다. ${subtractColumns(r.n, r.y)}`).join(" ")}`,
          "첫 조건을 통과한 각 경우에 둘째 발송을 하나씩 붙인다.",
          "모든 순서를 먼저 적고 두 번째 세로셈을 비교한다.",
          "같은 후보가 두 번 발송되는 경우를 넣는다.",
        ),
        mark(
          `둘째 발송에서 한 번 받아내리는 순서의 최종 책 수는 ${list(found.map((r) => r.rest))}권이다. 첫 발송과 둘째 발송 후보를 차례로 모두 살폈으므로 이 밖의 순서는 없다.`,
          "둘째 발송 조건을 적용하고 남는 수를 밝힌다.",
          "최종 답에 포함된 순서를 처음부터 다시 검산한다.",
          "차만 같으면 순서도 같다고 본다.",
        ),
      ];
    },
    check([stock, a, b, c, floor]) {
      const pairs = [a, b, c].flatMap((x) =>
        [a, b, c]
          .filter(
            (y) =>
              y !== x &&
              x + y <= stock &&
              stock - x >= floor &&
              borrows(stock, x) === 0 &&
              borrows(stock - x, y) === 1,
          )
          .map((y) => [x, y, stock - (x + y)]),
      );
      requireCondition(pairs.length > 0 && pairs.length < 4);
      const [first, next, left] = pairs[0];
      return [
        pairs.flat(),
        m(floor),
        eq(`${stock - first}-${next}`, left),
        m(left),
      ];
    },
  }),
  family({
    key: "compatible-discount-pairs",
    lesson,
    difficulty: "심화상",
    title: "짝지어 쓸 수 있는 두 할인권",
    insight:
      "서로 다른 할인권을 묶어 총 할인액을 구한 뒤 가격 범위와 한 번 내림이 가능한 짝을 셈한다.",
    prerequisites: [p.count, p.three, p.compare, p.chain],
    prompt:
      "공책 묶음의 값은 $@$원이다. 첫 주머니의 할인권은 $@$원, $@$원, $@$원이고 둘째 주머니의 할인권은 $@$원과 $@$원이다. 각 주머니에서 한 장씩 선택해 두 할인액을 합한 뒤 공책 값에서 한 번에 뺀다. 낼 돈이 $@$원부터 $@$원까지이고 뺄셈에서 받아내림이 꼭 한 번인 할인권 짝을 모두 구하고, 빠짐없이 찾은 방법과 낼 돈을 쓰시오.",
    editions: [
      [845, 104, 145, 167, 124, 183, 520, 589],
      [866, 103, 146, 178, 125, 184, 530, 610],
      [876, 115, 146, 183, 134, 172, 540, 635],
      [968, 126, 147, 196, 128, 183, 590, 700],
    ],
    answer: (ns) =>
      ns
        .filter((_, i) => i % 3 === 0)
        .map(
          (x, i) =>
            `${m(x)}원권과 ${m(ns[3 * i + 1])}원권이면 ${m(ns[3 * i + 2])}원을 낸다.`,
        )
        .join(" "),
    explain([price, a, b, c, d, e, lo, hi]) {
      const all = [a, b, c].flatMap((x) =>
        [d, e].map((y) => ({ x, y, off: x + y, rest: price - x - y })),
      );
      const inside = all.filter((r) => r.rest >= lo && r.rest <= hi);
      const selected = inside.filter((r) => borrows(price, r.off) === 1);
      return [
        selected.flatMap((r) => [r.x, r.y, r.rest]),
        mark(
          `첫 주머니의 각 할인권에 둘째 주머니의 두 할인권을 하나씩 붙인다. 총 할인액은 ${all.map((r) => eq(`${r.x}+${r.y}`, r.off)).join(", ")}이다.`,
          "두 주머니에서 한 장씩 고르는 짝을 모두 만든다.",
          "첫 주머니의 할인권 하나마다 둘째 주머니의 두 금액을 한 줄씩 쓴다.",
          "같은 주머니에서 둘을 고른다.",
        ),
        mark(
          `공책 값에서 각 할인액을 빼면 ${all.map((r) => eq(`${price}-${r.off}`, r.rest)).join(", ")}원을 낸다. ${m(lo)}원부터 ${m(hi)}원까지에 속하는 낼 돈은 ${list(inside.map((r) => r.rest))}원이다.`,
          "총 할인액하고 낼 돈을 각각 구분하고 범위를 적용한다.",
          "낼 돈의 범위를 먼저 총 할인액의 범위로 바꿔도 된다.",
          "총 할인액에 낼 돈의 범위를 적용한다.",
        ),
        mark(
          `${inside.map((r) => `${m(r.rest)}원을 내는 계산에서는 ${m(borrows(price, r.off))}번 받아내린다. ${subtractColumns(price, r.off)}`).join(" ")} 따라서 한 번 받아내리는 경우의 낼 돈은 ${list(selected.map((r) => r.rest))}원이다. 앞에서 찾은 할인권 짝을 그대로 쓰면 된다.`,
          "범위 안에 남은 모든 짝에서 내림 횟수를 확인한다.",
          "빼는 수의 낱개와 십 묶음을 차례로 비교해도 된다.",
          "낸 돈의 끝자리만 보고 횟수를 결정한다.",
        ),
      ];
    },
    check([price, a, b, c, d, e, lo, hi]) {
      const all = [a, b, c].flatMap((x) =>
        [d, e].map((y) => [x, y, price - x - y]),
      );
      const inside = all.filter(([, , n]) => n >= lo && n <= hi);
      const found = inside.filter(([x, y]) => borrows(price, x + y) === 1);
      requireCondition(
        found.length > 0 &&
          found.length < inside.length &&
          inside.length < all.length,
      );
      const rest = found[0][2];
      return [found.flat(), eq(`${a}+${d}`, a + d), m(lo), m(rest)];
    },
  }),
];
