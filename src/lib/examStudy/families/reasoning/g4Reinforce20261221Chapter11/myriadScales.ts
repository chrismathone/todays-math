import {
  div,
  eq,
  family,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  times,
  verified,
} from "./shared";

const lesson = 3;

export const myriadScales = [
  family({
    key: "one-million-in-branches",
    lesson,
    difficulty: "심화하",
    title: "백만 장의 팸플릿을 두 지점으로",
    insight:
      "전체에서 한 지점의 만 묶음 수를 뺀 뒤 두 지점의 꾸러미 규격이 다를 때 몫과 나머지를 해석한다.",
    prerequisites: [p.tenThousand, p.remainder],
    prompt:
      "팸플릿 백만 장을 두 지점으로 보낸다. 가 지점은 만 장 묶음만 $@$개 받는다. 나 지점은 남은 양을 전부 받되 십만 장 상자를 될 수 있는 대로 채우고, 상자 하나를 못 채우는 양만 만 장 묶음으로 받는다. 나 지점이 받을 두 종류의 개수를 구하고 설명하시오.",
    editions: [[23], [38], [46], [71]],
    answer: ([boxes, loose]) =>
      `십만 장 상자 ${m(boxes)}개, 만 장 묶음 ${m(loose)}개`,
    model([a]) {
      const b = 100 - a,
        boxes = Math.floor(b / 10),
        loose = b % 10;
      return [
        [boxes, loose],
        mark(
          `백만 장은 만 장 묶음 ${m(100)}개 분량이다.`,
          "전체를 만 장 묶음으로 바꾸어 본다.",
          "십만 장 상자 열 개를 각각 만 장 묶음 열 개로 풀어 설명한다.",
          "백만 장을 만 장 묶음 열 개로 본다.",
        ),
        mark(
          `가가 받는 몫을 빼면 나가 받는 양은 만 장 묶음 ${eq(`100-${a}`, b)}개이다.`,
          "가 지점이 받은 분량을 전체에서 뺀다.",
          "가 지점의 수를 장수로 고친 후 전체 장수에서 빼도 된다.",
          "나 지점도 가와 같은 양을 받는다고 본다.",
        ),
        mark(
          `십만 장은 만 장 묶음 열 개이다. 상자 ${m(boxes)}개에 ${m(boxes * 10)}묶음을 넣고 남은 ${m(loose)}묶음은 상자 하나를 못 채운다.`,
          "십만 장 상자에 만 장 묶음이 열 개 들어가는 것을 쓴다.",
          "열씩 묶어 보고 남는 묶음을 센다.",
          "상자 수와 남은 묶음 수를 바꾸어 적는다.",
        ),
      ];
    },
    check([a]) {
      const loose = 1000000 - a * 10000;
      const boxes = range(1, 10).filter((n) => n * 100000 <= loose).length;
      return verified(
        [boxes, (loose - boxes * 100000) / 10000],
        [100, loose / 10000, boxes],
      );
    },
  }),
  family({
    key: "one-load-two-stands",
    lesson,
    difficulty: "심화하",
    title: "같은 상자 수로 도착한 다른 양",
    insight:
      "상자 수가 같아도 한 상자의 단위에 따라 양이 달라진다는 점을 써서 서로 다른 조합의 차를 설명한다.",
    prerequisites: [p.tenThousand, p.tens, p.subtract],
    prompt:
      "가 창고에는 백만 장 상자 $@$개와 십만 장 상자 $@$개가 왔다. 나 창고에는 가와 같은 개수의 상자가 왔는데 모두 십만 장 상자이다. 두 창고에 온 종이의 차를 만 장 묶음 단위로 구하고, 상자 수가 같아도 양이 달라진 까닭을 설명하시오.",
    editions: [
      [2, 7],
      [3, 6],
      [4, 5],
      [6, 4],
    ],
    answer: ([n]) => `가 창고에 만 장 묶음 ${m(n)}개 분량이 더 왔다.`,
    model([big, small]) {
      const boxes = big + small;
      const gap = big * 90;
      return [
        [gap],
        mark(
          `두 곳에 온 상자는 각각 ${eq(`${big}+${small}`, boxes)}개이다. 가의 십만 장 상자 ${m(small)}개를 나의 같은 크기 상자와 짝지으면 그 양은 서로 같다.`,
          "두 곳의 상자 수가 같은 것을 확인한다.",
          "나의 상자를 가의 두 크기별 개수대로 나누어 비교한다.",
          "가의 두 종류를 더한 수를 묶음 총량으로 쓴다.",
        ),
        mark(
          `남은 상자의 짝마다 백만 장과 십만 장을 비교한다. 만 장 묶음으로 ${m(100)}개와 ${m(10)}개이므로 한 짝의 차이는 ${eq("100-10", 90)}묶음이다.`,
          "두 종류를 만 장 묶음 단위로 바꾼다.",
          "십만 장 상자 열 개가 백만 장 상자 한 개와 양이 같음을 이용한다.",
          "한 짝의 차이를 백만 장 분량으로 본다.",
        ),
        mark(
          `이런 짝이 ${m(big)}개이므로 가가 더 받은 양은 만 장 묶음 ${eq(`${big}${times}90`, gap)}개이다.`,
          "차이가 생기는 짝의 개수를 맞게 찾는다.",
          "두 창고의 총량을 각각 만 장 묶음으로 구해 빼어도 된다.",
          "차이가 없는 짝까지 모두 같은 차이로 센다.",
        ),
      ];
    },
    check([big, small]) {
      const a = big * 1000000 + small * 100000;
      const b = (big + small) * 100000;
      return verified([(a - b) / 10000], [big + small, 90, (a - b) / 10000]);
    },
  }),
  family({
    key: "three-scale-linked-order",
    lesson,
    difficulty: "심화중",
    title: "같은 횟수로 주문한 두 규격",
    insight:
      "같은 개수로 주문한 두 규격을 한 짝의 용량으로 묶고 별도 주문분을 제외해 역으로 짝의 수를 찾는다.",
    prerequisites: [p.tenThousand, p.inverse, p.subtract],
    prompt:
      "천만 장 상자와 백만 장 상자를 같은 개수씩, 십만 장 상자는 따로 $@$개 주문했다. 전체 주문량은 만 장 묶음으로 세면 $@$개이다. 천만 장 상자와 백만 장 상자를 각각 몇 개 주문했는지 구하고, 두 종류의 상자를 한 짝으로 세는 까닭을 설명하시오.",
    editions: [
      [3, 2230],
      [5, 3350],
      [7, 4470],
      [8, 5580],
    ],
    answer: ([n]) => `천만 장 상자와 백만 장 상자를 각각 ${m(n)}개 주문했다.`,
    model([small, total]) {
      const added = 10 * small,
        pairs = (total - added) / 1100;
      return [
        [pairs],
        mark(
          `십만 장 상자 하나는 만 장 묶음 열 개 분량이므로 따로 주문한 양은 ${eq(`${small}${times}10`, added)}묶음이다. 전체에서 이 양을 빼면 ${eq(`${total}-${added}`, total - added)}묶음이 남는다.`,
          "별도 주문분을 만 장 묶음 수로 바꾼다.",
          "전체에서 십만 장씩 차례로 빼어도 된다.",
          "십만 장 상자의 개수만 전체에서 뺀다.",
        ),
        mark(
          `같은 개수씩 주문했으므로 천만 장 상자와 백만 장 상자를 하나씩 짝지을 수 있다. 한 짝은 만 장 묶음 ${eq("1000+100", 1100)}개 분량이다.`,
          "두 큰 상자의 용량을 만 장 묶음 단위로 바꾼다.",
          "한 짝을 먼저 장수로 나타내고 만 장 묶음 수를 구한다.",
          "한 짝에 천만 장 상자만 넣는다.",
        ),
        mark(
          `남은 ${m(total - added)}묶음에는 ${m(1100)}묶음짜리 짝이 ${eq(`${total - added}${div}1100`, pairs)}개 있으므로 두 종류 모두 ${m(pairs)}개이다.`,
          "짝의 수가 각 규격 상자의 개수임을 밝힌다.",
          "짝 용량을 반복해서 더해 남은 묶음 수를 만들 수도 있다.",
          "한 종류의 상자 수에 짝의 수의 두 배를 쓴다.",
        ),
      ];
    },
    check([small, total]) {
      const pairs = only(
        range(1, 10).filter(
          (n) => n * 10000000 + n * 1000000 + small * 100000 === total * 10000,
        ),
      );
      return verified([pairs], [10 * small, 1100, pairs]);
    },
  }),
  family({
    key: "warehouse-unlabelled-crates",
    lesson,
    difficulty: "심화중",
    title: "두 기록에서 공통인 상자의 규격",
    insight:
      "두 수량표에서 달라진 십만 장 상자분을 떼고 한 상자의 값으로 되돌려 규격을 확인한다.",
    prerequisites: [p.tenThousand, p.inverse, p.subtract],
    prompt:
      "규격표가 떨어진 상자는 모두 한 상자에 든 양이 같다. 가 구역에는 그 상자 $@$개와 십만 장 상자 $@$개, 나 구역에는 그 상자 한 개와 십만 장 상자 $@$개가 있다. 가가 나보다 $@$만 장 더 많다. 규격표가 떨어진 상자가 만 장, 백만 장, 천만 장 중 어느 규격인지와 가 구역 전체의 장수를 만 단위로 구하시오.",
    editions: [
      [4, 5, 2, 330],
      [3, 6, 3, 32],
      [5, 3, 1, 4020],
      [6, 2, 8, 440],
    ],
    answer: ([size, total]) =>
      `한 상자에 ${m(size)}만 장, 가 구역 전체에 ${m(total)}만 장이 들어 있다.`,
    model([a, extraA, extraB, diff]) {
      const signed = (extraA - extraB) * 10;
      const rest = diff - signed,
        size = rest / (a - 1);
      const total = a * size + 10 * extraA;
      return [
        [size, total],
        mark(
          `십만 장은 만 장 묶음 열 개이다. 십만 장 상자 부분에서 ${signed >= 0 ? "가" : "나"}가 더 가진 양은 ${m(Math.abs(signed))}만 장이다.`,
          "십만 장 상자 부분에서 앞서는 구역을 찾는다.",
          "두 구역의 십만 장 상자분을 따로 써 본다.",
          "십만 장 상자를 만 장 한 묶음으로 센다.",
        ),
        mark(
          `십만 장 상자 때문에 생긴 ${m(Math.abs(signed))}만 장 차이를 ${signed >= 0 ? "빼" : "더해"} 보면, 규격표가 떨어진 상자끼리의 차이는 ${m(rest)}만 장이다.`,
          "전체 차이에 십만 장 부분을 더할지 뺄지 결정한다.",
          "양쪽에서 십만 장 상자분을 없앤 뒤 차를 구한다고 보아도 된다.",
          "십만 장 상자의 방향과 무관하게 같은 식으로 뺀다.",
        ),
        mark(
          `가에 그 상자가 ${m(a - 1)}개 더 있으므로 한 상자의 양은 ${eq(`${rest}${div}${a - 1}`, size)}만 장이다. 가 구역 전체에는 ${eq(`${a}${times}${size}+${10 * extraA}`, total)}만 장이 있다.`,
          "상자 전체 수 대신 두 곳의 상자 수 차를 쓴다.",
          "세 가지 규격을 각각 넣어 맞는 차이를 찾는다.",
          "가의 상자 전체로 차이를 나눈다.",
        ),
      ];
    },
    check([a, extraA, extraB, diff]) {
      const size = only(
        [1, 100, 1000].filter(
          (n) => a * n + 10 * extraA === n + 10 * extraB + diff,
        ),
      );
      return verified(
        [size, size + 10 * extraB + diff],
        [Math.abs(extraA - extraB) * 10, size * (a - 1), size],
      );
    },
  }),
  family({
    key: "crate-choices-with-total-count",
    lesson,
    difficulty: "심화상",
    title: "같은 수의 상자로 담은 세 규격",
    insight:
      "상자 수를 고정한 채 모두 십만 장이라고 보고 용량 차를 만 단위에서 비교해 백만 장과 만 장 상자의 개수를 찾는다.",
    prerequisites: [p.tenThousand, p.tens, p.subtract, p.inverse],
    prompt:
      "백만 장, 십만 장, 만 장 상자를 적어도 하나씩 써서 종이 $@$만 장을 빈 곳 없이 담는다. 쓴 상자는 모두 $@$개이다. 세 규격의 상자 수를 각각 구하고, 백만 장 상자를 한 개 더 쓰거나 한 개 덜 쓰면 십만 장과 만 장 상자만으로 전체를 맞출 수 없는 까닭을 설명하시오.",
    editions: [
      [253, 10],
      [346, 13],
      [462, 12],
      [585, 18],
    ],
    answer: ([big, mid, small]) =>
      `백만 장 ${m(big)}개, 십만 장 ${m(mid)}개, 만 장 ${m(small)}개`,
    model([total, count]) {
      const big = Math.floor(total / 100);
      const rest = total - big * 100,
        left = count - big;
      const low = rest - left,
        mid = low / 9,
        small = left - mid;
      const prevMax = (big - 1) * 100 + (left + 1) * 10;
      return [
        [big, mid, small],
        mark(
          `백만 장 상자 하나는 ${m(100)}만 장이다. ${m(big + 1)}개부터는 그것만으로도 전체를 넘는다. ${m(big - 1)}개만 쓰면 나머지를 모두 더 큰 십만 장 상자로 잡아도 ${m(prevMax)}만 장에 그치며, 백만 장 상자를 더 줄이면 이 한계도 낮아진다.`,
          "백만 장 상자가 몇 개부터 전체를 넘는지 찾는다.",
          "백만 장 상자 수별로 남은 상자들의 최대 용량을 확인한다.",
          "남은 상자의 최대 용량을 생각하지 않고 백만 장 상자의 개수를 정한다.",
        ),
        mark(
          `따라서 백만 장 상자는 ${m(big)}개이고 남은 ${m(left)}개로 ${m(rest)}만 장을 담는다. 남은 상자를 전부 만 장으로 보면 ${m(left)}만 장이므로 실제 필요한 양은 ${m(low)}만 장 더 많다.`,
          "백만 장 상자분을 빼 남은 양과 남은 상자 수를 구한다.",
          "남은 상자를 전부 십만 장으로 보고 얼마나 줄여야 할지 구해도 된다.",
          "큰 상자를 뺀 뒤에도 처음 상자 수를 그대로 쓴다.",
        ),
        mark(
          `만 장 상자를 십만 장 상자로 한 개 바꿀 때마다 ${m(9)}만 장이 늘어난다. ${eq(`${low}${div}9`, mid)}개를 바꾸고 만 장 상자 ${m(small)}개를 그대로 두면 된다.`,
          "상자를 하나 바꿀 때 느는 양이 구만 장인 것을 설명한다.",
          "남은 상자 수를 유지하며 두 규격을 하나씩 바꾸어 확인한다.",
          "바뀌는 두 규격의 차이 대신 십만 장을 그대로 나누는 수로 쓴다.",
        ),
      ];
    },
    check([total, count]) {
      const [big, mid, small] = only(
        range(1, count - 2)
          .flatMap((a) =>
            range(1, count - a - 1).map((b) => [a, b, count - a - b]),
          )
          .filter(([a, b, c]) => 100 * a + 10 * b + c === total),
      );
      return verified(
        [big, mid, small],
        [(big - 1) * 100 + (count - big + 1) * 10, total - big * 100, mid],
      );
    },
  }),
  family({
    key: "two-destinations-with-overage",
    lesson,
    difficulty: "심화상",
    title: "납품처 두 곳을 먼저 채울 상자 배치",
    insight:
      "큰 상자 두 개의 배치를 빠짐없이 가르고 양쪽의 부족분을 함께 보아, 더 필요한 작은 상자의 최소 수를 결정한다.",
    prerequisites: [p.tenThousand, p.remainder, p.subtract],
    prompt:
      "가 납품처는 적어도 $@$만 장, 나 납품처는 적어도 $@$만 장의 종이가 필요하다. 두 곳에 보낼 종이는 각각 필요량보다 $@$만 장을 넘게 많아서는 안 된다. 백만 장 상자 두 개를 반드시 모두 보내고, 나머지는 십만 장 상자를 필요한 만큼 쓴다. 상자는 열 수 없다. 두 곳에 보낼 십만 장 상자 수를 각각 구하고 백만 장 상자 두 개를 한 곳에 보낼 수 없는 까닭을 설명하시오.",
    editions: [
      [121, 134, 9],
      [142, 156, 8],
      [113, 179, 8],
      [164, 147, 7],
    ],
    answer: ([a, b]) => `십만 장 상자를 가에 ${m(a)}개, 나에 ${m(b)}개 보낸다.`,
    model([a, b, cap]) {
      const aa = Math.ceil((a - 100) / 10),
        bb = Math.ceil((b - 100) / 10);
      const deliverA = 100 + 10 * aa,
        deliverB = 100 + 10 * bb;
      return [
        [aa, bb],
        mark(
          `백만 장 상자 두 개는 ${m(200)}만 장이다. 가의 최대치는 ${m(a + cap)}만 장, 나의 최대치는 ${m(b + cap)}만 장으로 둘 다 그보다 작다. 따라서 각 곳에 백만 장 상자를 한 개씩 보내야 한다.`,
          "한쪽에 백만 장 상자 두 개를 보낼 때의 양을 구한다.",
          "큰 상자 배치 세 가지를 적고 양쪽 최대치로 걸러도 된다.",
          "백만 장 상자가 두 개이므로 모두 같은 곳에 보내도 된다고 본다.",
        ),
        mark(
          `백만 장을 뺀 뒤 가는 적어도 ${m(a - 100)}만 장, 나는 적어도 ${m(b - 100)}만 장이 더 필요하다. 십만 장씩 올려 잡으면 가에 ${m(aa)}개, 나에 ${m(bb)}개가 각각 처음 충분한 개수이다.`,
          "한 곳에서 필요한 나머지 용량을 맞게 구한다.",
          "각 곳의 총량을 백만 장부터 십만 장씩 세어 찾아도 된다.",
          "상자를 나누어 펴서 필요한 만큼만 보낼 수 있다고 생각한다.",
        ),
        mark(
          `보내는 양은 가에 ${m(deliverA)}만 장, 나에 ${m(deliverB)}만 장이다. 넘는 양은 각각 ${m(deliverA - a)}만 장과 ${m(deliverB - b)}만 장이다. 주어진 한도 ${m(cap)}만 장이 십만 장보다 작아 상자를 한 개라도 더 보내면 한도를 넘는다.`,
          "한 곳에서 초과량이 한도 안인지 확인한다.",
          "상자 하나를 덜 보낼 때 부족하고 하나를 더 보낼 때 넘는지 양쪽 모두 확인한다.",
          "최소 필요량만 확인하고 허용 초과량을 확인하지 않는다.",
        ),
      ];
    },
    check([a, b, cap]) {
      const [aa, bb] = only(
        range(0, 2).flatMap((big) =>
          range(0, 20).flatMap((x) =>
            range(0, 20).flatMap((y) => {
              const left = big * 100 + x * 10,
                right = (2 - big) * 100 + y * 10;
              return left >= a &&
                left <= a + cap &&
                right >= b &&
                right <= b + cap
                ? [[x, y]]
                : [];
            }),
          ),
        ),
      );
      return verified([aa, bb], [200, aa, 100 + 10 * aa]);
    },
  }),
];
