import {
  eq,
  family,
  list,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  verified,
} from "./shared";

const lesson = 5;
const base = 10000;

export const trillion = [
  family({
    key: "trillion-vouchers-cashout",
    lesson,
    difficulty: "심화하",
    title: "조 단위 예산에 남은 억 단위",
    insight:
      "억 단위 약정액을 집계할 때 조를 풀어 쓰고 지출 후 같은 두 단위로 다시 나눈다.",
    prerequisites: [p.hundredMillion, p.exchange, p.subtract],
    prompt:
      "계획에 쓸 수 있는 전체 금액은 $@$조 $@$억 원이다. 이 가운데 $@$억 원을 지급하려 한다. 온전한 조 단위 금액에서 일조를 억 단위로 풀어야 하는지 판단하고 남는 금액을 조와 억 단위로 구하시오.",
    editions: [
      [3, 230, 760],
      [4, 650, 2180],
      [6, 1140, 740],
      [7, 1520, 860],
    ],
    answer: ([j, e, opened]) =>
      `${opened ? "풀어야 한다. " : "풀 필요가 없다. "}남는 금액은 ${m(j)}조 ${m(e)}억 원이다.`,
    model([j, e, sent]) {
      const open = Number(e < sent);
      const spendable = e + open * base;
      const left = spendable - sent;
      return [
        [j - open, left, open],
        mark(
          `일조는 일억이 ${m(base)}개 모인 수이다. 처음부터 억 단위로 잡힌 ${m(e)}억 원과 지급액 ${m(sent)}억 원을 비교하면 조 단위에서 ${open ? "한 번 풀어야 한다" : "따로 가져오지 않아도 된다"}.`,
          "원래 억 단위 값과 지급액을 비교한다.",
          "전체를 억 단위로 표현하여 어느 경우에 조가 줄어드는지 설명한다.",
          "항상 온전한 조를 하나 줄인다.",
        ),
        mark(
          `억 단위로 쓸 수 있는 금액은 ${m(spendable)}억 원이다. 여기서 지급액을 빼면 ${eq(`${spendable}-${sent}`, left)}억 원이 남는다.`,
          "일조를 풀어야 한다면 만 억을 보태거나, 필요 없다면 원래 억 단위를 쓴다.",
          "부족한 억 단위 금액만 일조에서 덜어도 된다.",
          "일조를 백 억으로 풀어 계산한다.",
        ),
        mark(
          `온전한 조 단위가 ${m(j - open)}조 원이고 낮은 부분은 ${m(left)}억 원이므로 이 둘을 합쳐 남는 금액을 쓴다.`,
          "풀어 쓴 조가 있는지 반영하여 조의 수를 정한다.",
          "남은 양과 지급액을 다시 더해 원래 예산인지 확인한다.",
          "억 단위만 답하고 보존된 조 단위를 버린다.",
        ),
      ];
    },
    check([j, e, sent]) {
      const initial = j * 1e12 + e * 1e8,
        paid = sent * 1e8;
      const remainder = initial - paid,
        jo = Math.floor(remainder / 1e12);
      const eok = (remainder % 1e12) / 1e8;
      return verified([jo, eok, j - jo], [sent, eok, jo]);
    },
  }),
  family({
    key: "whole-jo-boundaries",
    lesson,
    difficulty: "심화하",
    title: "조 단위 구간 사이에 세운 기준점",
    insight:
      "두 기록이 걸쳐 있는 조 단위의 경계를 하나씩 세어 위치를 정하고 첫 경계까지의 억 단위 거리를 구한다.",
    prerequisites: [p.hundredMillion, p.subtract],
    prompt:
      "기록 전시대에서 $@$조 $@$억부터 $@$조 $@$억까지의 수를 차례대로 살핀다. 그 안에서 억 묶음과 그 아래 묶음이 모두 영인 수만 표시한다. 양 끝을 포함하여 표시할 수를 모두 쓰고 시작 수에서 처음 표시할 수까지 얼마나 큰지도 억 단위로 설명하시오.",
    editions: [
      [2, 7300, 4, 110],
      [3, 9850, 6, 520],
      [5, 8460, 7, 2150],
      [8, 6790, 11, 360],
    ],
    answer: ([distance, ...values]) =>
      `표시할 수는 ${list(values)}조이다. 시작 수와 처음 표시의 차는 ${m(distance)}억이다.`,
    model([start, lower, end, tail]) {
      const first = start + 1,
        gap = base - lower;
      const marks = range(first, end);
      return [
        [gap, ...marks],
        mark(
          `시작 수에는 ${m(lower)}억이 더 있으므로 ${m(start)}조는 시작보다 작다. 처음 기준점은 다음 온전한 조인 ${m(first)}조이다.`,
          "시작 수가 온전한 조보다 큰지 확인한다.",
          "시작 수를 억 단위로 고쳐 처음 만의 배수가 되는 곳을 찾는다.",
          "맨 앞 조 숫자만 보고 시작과 같은 조도 넣는다.",
        ),
        mark(
          `끝 수에는 ${m(tail)}억이 붙어 있으므로 ${m(end)}조까지 지나지만 그다음 조는 지나지 않는다. 따라서 온전한 조 단위 수는 ${list(marks)}조이다.`,
          "마지막 기준점을 찾아 적는다.",
          "처음과 끝 사이를 일조씩 이어 세어도 된다.",
          "끝 수의 조 숫자보다 하나 큰 조까지 넣는다.",
        ),
        mark(
          `일조가 ${m(base)}억이므로 첫 기준점까지는 ${eq(`${base}-${lower}`, gap)}억이 더 필요하다.`,
          "일조를 억으로 환산한다.",
          "첫 기준점과 시작 값을 각각 억으로 바꾸어 차를 구한다.",
          "맨 앞자리 차이가 일조라고 하여 그 차를 그대로 답한다.",
        ),
      ];
    },
    check([start, lower, end, tail]) {
      const lo = start * base + lower,
        hi = end * base + tail;
      const marks = range(start, end + 1).filter(
        (n) => n * base >= lo && n * base <= hi,
      );
      return verified(
        [marks[0] * base - lo, ...marks],
        [marks[0], marks.at(-1)!, marks[0] * base - lo],
      );
    },
  }),
  family({
    key: "trillion-report-section-gap",
    lesson,
    difficulty: "심화중",
    title: "두 단위 기록의 차에서 빠진 억 묶음",
    insight:
      "차의 값이 주어진 경우 낱개는 양쪽에서 없어지고 만 묶음의 차를 분리해야 빠진 억 묶음을 정할 수 있다.",
    prerequisites: [p.hundredMillion, p.zero, p.subtract],
    prompt:
      "가 기록은 $@$조 $@$억 $@$만이고, 나 기록은 $@$조와 알 수 없는 억 묶음 수와 $@$만을 합한 수이다. 가가 나보다 $@$억 $@$만만큼 크다. 나의 억 묶음 수를 구하고, 나의 값을 숫자로 쓰면서 낮은 묶음에 영을 어떻게 채우는지 설명하시오.",
    editions: [
      [5, 24, 340, 5, 130, 7, 210],
      [6, 31, 180, 6, 140, 8, 40],
      [7, 13, 260, 7, 640, 4, 9620],
      [8, 22, 420, 8, 725, 5, 9695],
    ],
    answer: ([e, n]) => `억 묶음은 ${m(e)}개이며, 나의 값은 ${m(n)}이다.`,
    model([j, known, a, joB, b, eGap, mGap]) {
      const lower = a - b;
      const borrow = Number(lower < 0);
      const e = known + (j - joB) * base - eGap - borrow;
      const n = joB * 1e12 + e * 1e8 + b * 1e4;
      return [
        [e, n],
        mark(
          `만 묶음에서는 ${m(a)}에서 ${m(b)}를 빼야 한다. ${borrow ? `작은 쪽이 더 크므로 억 하나를 ${m(base)}만으로 풀어야 하고, 만 묶음 차는 ${eq(`${base}+${a}-${b}`, mGap)}이다.` : `그대로 빼면 차가 ${eq(`${a}-${b}`, mGap)}이다.`}`,
          "만 묶음에서 억 하나를 풀어야 하는지 판단한다.",
          "나에 차를 더할 때 만 묶음에서 받아올림이 발생하는지도 살펴볼 수 있다.",
          "만 묶음에서 뺄 수가 더 큰데도 억 묶음을 풀지 않는다.",
        ),
        mark(
          `조 부분이 같고, 가의 원래 억 묶음은 ${m(known)}개이다. 만 자리에서 푼 억 묶음 ${m(borrow)}개와 억 묶음 차 ${m(eGap)}개를 빼면 나의 억 묶음은 ${eq(`${known}-${borrow}-${eGap}`, e)}개이다.`,
          "억 단위 차를 어느 쪽에서 빼야 하는지 밝힌다.",
          "나의 억 묶음에 주어진 차와 올림을 더해 가의 기록을 만드는 방법을 쓴다.",
          "받아내림을 했는데도 원래 억 묶음 수에서 차만 뺀다.",
        ),
        mark(
          `조, 억, 만, 낱개 순이다. 억과 만은 각각 네 자리가 되도록 왼쪽에 영을 채우고 낱개 묶음은 모두 영으로 두면 ${m(n)}이다.`,
          "억이나 만 묶음의 빈 칸을 영으로 채운다.",
          "각 묶음에 해당하는 값을 모두 더하여 수를 써도 된다.",
          "영을 채우지 않고 묶음의 숫자를 이어 붙인다.",
        ),
      ];
    },
    check([j, known, a, joB, b, eGap, mGap]) {
      const original = j * 1e12 + known * 1e8 + a * 1e4;
      const restored = original - eGap * 1e8 - mGap * 1e4;
      const groups = String(restored).match(/^(\d+)(\d{4})(\d{4})(\d{4})$/)!;
      only(
        [groups].filter(
          (g) =>
            Number(g[1]) === joB && Number(g[3]) === b && Number(g[4]) === 0,
        ),
      );
      return verified(
        [Number(groups[2]), restored],
        [mGap, Number(groups[2]), restored],
      );
    },
  }),
  family({
    key: "trillion-storage-capacity",
    lesson,
    difficulty: "심화중",
    title: "예비 공간을 남기는 자료 보관 한도",
    insight:
      "미리 비워야 할 용량을 제외한 뒤 꾸러미 단위의 마지막으로 들어맞는 양과 그다음 양을 비교한다.",
    prerequisites: [p.hundredMillion, p.remainder, p.multiply],
    prompt:
      "자료 보관소의 전체 용량은 $@$조 $@$억 칸이다. 그중 $@$억 칸은 새 자료를 위해 계속 비워 둔다. 지금 보관할 자료는 한 꾸러미에 $@$억 칸을 쓰고, 꾸러미를 나누어 들일 수 없다. 지금 들일 수 있는 꾸러미의 최대 개수와, 미리 비워 둔 칸 외에 추가로 남는 칸 수를 억 단위로 구하시오.",
    editions: [
      [2, 1350, 2350, 3400],
      [3, 2150, 850, 4600],
      [2, 2700, 3200, 3700],
      [4, 1600, 700, 5500],
    ],
    answer: ([packs, unused]) =>
      `꾸러미를 최대 ${m(packs)}개 들이고, 예비 칸 외에 ${m(unused)}억 칸이 남는다.`,
    model([jo, eok, reserve, size]) {
      const capacity = jo * base + eok;
      const usable = capacity - reserve;
      const packs = Math.floor(usable / size);
      const used = packs * size;
      return [
        [packs, usable - used],
        mark(
          `일조는 ${m(base)}억이므로 전체는 ${m(capacity)}억 칸이다. 항상 비워 두는 칸을 먼저 제외하면 지금 쓸 수 있는 양은 ${eq(`${capacity}-${reserve}`, usable)}억 칸이다.`,
          "전체 용량을 억 칸 단위로 바꾼다.",
          "조와 억으로 예비 공간을 먼저 빼고 남은 양을 억으로 바꾼다.",
          "예비 칸도 지금 쓸 수 있는 칸으로 센다.",
        ),
        mark(
          `꾸러미 하나마다 ${m(size)}억 칸을 쓴다. 꾸러미 ${m(packs)}개를 들이면 ${m(used)}억 칸을 쓰지만 ${m(packs + 1)}개는 ${m(used + size)}억 칸이 필요해 지금 쓸 수 있는 양을 넘는다.`,
          "가능한 개수 또는 그다음 개수의 용량을 구한다.",
          "한 꾸러미씩 크기를 더하며 처음 용량을 넘기는 때를 확인한다.",
          "남은 공간이 조금이라도 있으면 한 꾸러미를 더 받을 수 있다고 본다.",
        ),
        mark(
          `최대로 채운 뒤에는 지금 쓸 수 있는 양에서 사용량을 빼 ${eq(`${usable}-${used}`, usable - used)}억 칸이 남는다. 이 양은 미리 비운 ${m(reserve)}억 칸과 별개이다.`,
          "사용 가능한 칸 수에서 실제 사용량을 뺀다.",
          "전체에서 사용량과 예비 칸을 각각 빼도 된다.",
          "미리 빼 둔 예비 칸을 다시 세어 남는 칸에 넣는다.",
        ),
      ];
    },
    check([jo, eok, reserve, size]) {
      const total = jo * 1e12 + eok * 1e8;
      const fit = range(0, 30)
        .filter((n) => (reserve + size * n) * 1e8 <= total)
        .at(-1)!;
      const unused = total / 1e8 - reserve - size * fit;
      return verified(
        [fit, unused],
        [total / 1e8 - reserve, (fit + 1) * size, unused],
      );
    },
  }),
  family({
    key: "jo-joint-allocation",
    lesson,
    difficulty: "심화상",
    title: "두 창고를 함께 다음 조에 올리는 배정",
    insight:
      "창고마다 조 경계를 넘는 범위와 억 묶음이 생기는 범위를 대조한 뒤, 가와 나의 배정량 합계가 고정된 조건을 겹쳐 본다.",
    prerequisites: [p.hundredMillion, p.carry, p.remainder, p.million],
    prompt:
      "가 창고의 재고는 $@$조 $@$억 $@$만 개이고, 나 창고는 $@$조 $@$억 $@$만 개이다. 천만 개짜리 새 꾸러미 $@$개를 모두 두 창고에 나누어 보낸다. 두 창고 모두 조 묶음이 하나씩 늘고, 조 묶음을 먼저 기록하고 나면 온전한 억 묶음이 없어야 한다. 가가 받을 수 있는 꾸러미 수를 모두 구하고 설명하시오.",
    editions: [
      [3, 9999, 5000, 4, 9998, 8000, 31],
      [4, 9998, 3000, 3, 9999, 6000, 26],
      [6, 9999, 2000, 7, 9997, 7500, 45],
      [7, 9997, 4500, 8, 9998, 7500, 47],
    ],
    answer: (values) => `가는 꾸러미를 ${list(values)}개 받을 수 있다.`,
    model([joA, eokA, manA, joB, eokB, manB, total]) {
      const a = (base - eokA) * base - manA;
      const b = (base - eokB) * base - manB;
      const [loA, loB] = [a, b].map((gap) => Math.ceil(gap / 1000));
      const [hiA, hiB] = [a, b].map(
        (gap) => Math.ceil((gap + base) / 1000) - 1,
      );
      const first = Math.max(loA, total - hiB);
      const last = Math.min(hiA, total - loB);
      const matches = range(first, last);
      return [
        matches,
        mark(
          `일조는 ${m(base)}억이고 일억은 ${m(base)}만이다. 가는 ${m(joA + 1)}조까지 ${m(base - eokA)}억에서 ${m(manA)}만을 뺀 ${m(a)}만 개가 부족하다. 나는 ${m(joB + 1)}조까지 ${m(base - eokB)}억에서 ${m(manB)}만을 뺀 ${m(b)}만 개가 부족하다.`,
          "한 창고에서 다음 조에 닿기까지 부족한 양을 구한다.",
          "기존의 낮은 두 묶음을 만 단위로 바꾸어 일조에서 바로 뺀다.",
          "만 묶음을 무시하여 억 묶음의 차만 구한다.",
        ),
        mark(
          `조를 채우고 나서 더 남는 양은 일억 미만이어야 한다. 그래서 보내는 양은 가에 ${m(a + base)}만 개 미만, 나에 ${m(b + base)}만 개 미만이다. 꾸러미 하나가 ${m(1000)}만 개이므로 필요량과 상한을 함께 적용하면 가는 ${m(loA)}개부터 ${m(hiA)}개, 나는 ${m(loB)}개부터 ${m(hiB)}개까지 받을 수 있다.`,
          "한 창고의 최대 또는 최소 꾸러미 수를 맞게 구한다.",
          "천만씩 더하여 최초로 조가 생기고 최초로 새 억이 생기는 양을 각각 확인한다.",
          "새 조 위로 억 묶음 하나가 생기는 경우까지 넣는다.",
        ),
        mark(
          `나에 보내는 꾸러미는 전체 ${m(total)}개에서 가에 보내는 수를 뺀 것이다. 나의 조건을 가의 수로 바꾸면 ${m(total - hiB)}개부터 ${m(total - loB)}개까지이다. 이 범위와 가의 범위가 겹치는 곳의 수인 ${list(matches)}개가 모두 가능하다.`,
          "전체 꾸러미 수를 사용해 두 창고의 배정을 연결한다.",
          "가에게 줄 수 있는 꾸러미 수마다 나에게 남는 수를 확인한다.",
          "가의 범위만 사용하고 나에 보내는 수를 확인하지 않는다.",
        ),
      ];
    },
    check([joA, eokA, manA, joB, eokB, manB, total]) {
      const stockA = joA * 1e12 + eokA * 1e8 + manA * 1e4;
      const stockB = joB * 1e12 + eokB * 1e8 + manB * 1e4;
      const targetA = (joA + 1) * 1e12,
        targetB = (joB + 1) * 1e12;
      const inBand = (value: number, target: number) =>
        value >= target && value < target + 1e8;
      const matches = range(0, total).filter(
        (n) =>
          inBand(stockA + n * 1e7, targetA) &&
          inBand(stockB + (total - n) * 1e7, targetB),
      );
      return verified(matches, [
        (targetA - stockA) / 1e4,
        (targetB + 1e8 - stockB) / 1e4,
        matches[0],
      ]);
    },
  }),
  family({
    key: "jo-total-with-two-rules",
    lesson,
    difficulty: "심화상",
    title: "세 지점 합계에 맞는 두 배 규칙",
    insight:
      "합계에서 나의 추가분을 걷어 낸 뒤 다가 받은 양의 두 규칙을 적용하고, 억 묶음의 나머지와 조 단위 하한으로 해를 거른다.",
    prerequisites: [p.hundredMillion, p.inverse, p.subtract, p.remainder],
    prompt:
      "세 지점 가, 나, 다가 받은 자료의 총량은 $@$조 $@$억 개이다. 나는 가와 같은 양을 받고 거기에 $@$억 개를 더 받았다. 다는 가가 받는 양의 두 배를 받았거나, 가와 같은 양에서 정확히 일조 개를 더 받았다. 세 지점의 양은 모두 온전한 억 개 묶음이고, 다는 $@$조 개 이상을 받았다. 가능한 가의 양과 다의 양을 조와 억으로 구하시오.",
    editions: [
      [5, 2804, 800, 2],
      [7, 3001, 1000, 3],
      [8, 1008, 1000, 4],
      [7, 8112, 2109, 3],
    ],
    answer: ([a, c]) =>
      `가 ${m(Math.floor(a / base))}조 ${m(a % base)}억 개, 다 ${m(Math.floor(c / base))}조 ${m(c % base)}억 개`,
    model([jo, eok, added, lower]) {
      const total = jo * base + eok;
      const repeated = total - added;
      const trials = [
        [repeated / 4, repeated / 2],
        [(repeated - base) / 3, (repeated - base) / 3 + base],
      ];
      const values = only(
        trials.filter(
          ([a, c]) => a > 0 && Number.isInteger(a) && c >= lower * base,
        ),
      );
      const why = trials.map(([a, c], i) => {
        const remainder = i === 0 ? repeated % 4 : (repeated - base) % 3;
        return Number.isInteger(a)
          ? `가가 ${m(a)}억 개, 다가 ${m(c)}억 개가 되어 다의 하한 ${m(lower * base)}억 개를 ${c >= lower * base ? "만족한다" : "만족하지 못한다"}.`
          : `같은 몫으로 나누면 ${m(remainder)}억이 남는다. 가의 양을 온전한 억 묶음으로 만들 수 없다.`;
      });
      return [
        values,
        mark(
          `일조는 ${m(base)}억이므로 총량은 ${m(total)}억이다. 나가 더 받은 양 ${m(added)}억을 먼저 빼면 같은 몫을 맞출 기준량 ${m(repeated)}억이 남는다.`,
          "전체를 억 묶음으로 바꾸고 나만 받은 양을 뺀다.",
          "세 지점이 공통으로 가지는 가의 양을 각각 표시한다.",
          "나의 추가분을 남겨 둔 채 같은 몫을 찾는다.",
        ),
        mark(
          `다가 가의 두 배를 받았다면 기준량에는 가의 몫이 네 번 들어 있다. ${why[0]} 다가 일조를 더 받았다면 기준량에서 ${m(base)}억을 더 빼고 가의 몫을 세 번 세어야 한다. ${why[1]}`,
          "한 가지 경우에서 같은 몫을 몇 번 세어야 하는지 구한다.",
          "가능한 가의 몫에서 두 다의 후보를 만들고 총량이 맞는지 대조한다.",
          "다가 가의 두 배인 경우에도 가의 몫을 세 번만 센다.",
        ),
        mark(
          `조건에 맞는 양은 가가 ${m(values[0])}억 개, 다가 ${m(values[1])}억 개이다. 각각 만 억씩 묶어 가는 ${m(Math.floor(values[0] / base))}조 ${m(values[0] % base)}억, 다는 ${m(Math.floor(values[1] / base))}조 ${m(values[1] % base)}억으로 나타낸다.`,
          "조건을 충족하는 경우를 선택한다.",
          "선택한 양을 나의 양, 전체의 합과 함께 검산한다.",
          "만 억이 넘는 부분을 조로 바꾸지 않는다.",
        ),
      ];
    },
    check([jo, eok, added, lower]) {
      const total = jo * base + eok;
      const candidates = [2, 3].flatMap((rule) => {
        const a = rule === 2 ? (total - added) / 4 : (total - added - base) / 3;
        return [Math.floor(a), Math.ceil(a)];
      });
      const results = [...new Set(candidates)]
        .flatMap((a) => [...new Set([a * 2, a + base])].map((c) => [a, c]))
        .filter(([a, c]) => c >= lower * base && c === total - a - (a + added));
      const result = only(results);
      return verified(result, [total - added, lower * base, result[1]]);
    },
  }),
];
