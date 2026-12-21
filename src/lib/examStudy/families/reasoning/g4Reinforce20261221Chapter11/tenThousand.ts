import {
  div,
  eq,
  family,
  list,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  times,
  verified,
} from "./shared";

const lesson = 1;

export const tenThousand = [
  family({
    key: "strip-deliveries",
    lesson,
    difficulty: "심화하",
    title: "포장 수가 적은 쪽의 종이띠",
    insight:
      "포장 수와 종이띠 수를 구별하고 두 종류의 포장을 천 장 봉투로 통일해 비교한다.",
    prerequisites: [p.exchange, p.subtract],
    prompt:
      "가게 가에 만 장 상자 $@$개와 천 장 봉투 $@$개가 왔고, 가게 나에는 천 장 봉투만 $@$개가 왔다. 어느 가게가 종이띠를 더 많이 받았는지 쓰고, 두 가게가 받은 포장의 개수와 종이띠의 장수를 각각 비교하시오.",
    editions: [
      [2, 3, 19],
      [3, 5, 32],
      [4, 2, 36],
      [2, 8, 21],
    ],
    answer: ([a, b, difference]) =>
      `가게 가가 ${m(difference)}장 더 받았고, 포장 수는 가가 ${m(a)}개, 나가 ${m(b)}개이다.`,
    model([boxes, bags, other]) {
      const packs = boxes + bags;
      const thousands = boxes * 10 + bags;
      const difference = (thousands - other) * 1000;
      return [
        [packs, other, difference],
        mark(
          `가게 가의 포장은 ${eq(`${boxes}+${bags}`, packs)}개이고, 나의 포장은 천 장 봉투 ${m(other)}개이다. 포장 자체는 나가 더 많이 받았다.`,
          "가게 가의 상자와 봉투 개수를 더한다.",
          "상자와 봉투를 한 개씩 세어 비교한다.",
          "가게 가의 상자를 물건 열 개로 세어 포장 수에 넣는다.",
        ),
        mark(
          `만 장 상자 하나는 천 장 봉투 열 개와 양이 같으므로, 가의 종이띠는 천 장 봉투 ${eq(`${boxes}${times}10+${bags}`, thousands)}개 분량이다.`,
          "만 장 상자를 천 장 봉투 단위로 바꾼다.",
          "두 가게가 받은 장수를 각각 셈한다.",
          "상자와 봉투에 들어 있는 종이띠 수를 같다고 본다.",
        ),
        mark(
          `천 장 봉투 분량 ${eq(`${thousands}-${other}`, thousands - other)}개만큼 가가 더 받았으므로 장수 차이는 ${m(difference)}장이다.`,
          "천 장 봉투 단위로 가와 나의 차이를 찾는다.",
          "두 가게의 실제 장수를 빼서 검산한다.",
          "포장 개수의 차이를 종이띠 장수의 차이로 답한다.",
        ),
      ];
    },
    check([boxes, bags, other]) {
      const left = boxes * 10000 + bags * 1000;
      const right = other * 1000;
      return verified(
        [bags + boxes, other, left - right],
        [bags + boxes, left / 1000, left - right],
      );
    },
  }),
  family({
    key: "opened-bundles",
    lesson,
    difficulty: "심화하",
    title: "봉인을 유지할 수 있는 상자",
    insight:
      "낱봉투의 부족을 먼저 확인하고 상자를 뜯는 순간 늘어나는 천 장 봉투 수로 최소 개봉을 결정한다.",
    prerequisites: [p.exchange, p.subtract],
    prompt:
      "작업대에 만 장씩 든 봉인 상자 $@$개와 천 장 봉투 $@$개가 있다. 주문에는 천 장 봉투 $@$개가 필요해 만 장 상자를 통째로 보낼 수 없다. 상자를 되도록 적게 열어 주문을 채운다면 열린 상자 수와 작업대에 남는 천 장 봉투 수를 구하고 설명하시오. 상자를 열면 천 장 봉투 열 개가 나온다.",
    editions: [
      [3, 4, 11],
      [3, 7, 22],
      [4, 3, 29],
      [5, 8, 20],
    ],
    answer: ([opened, remaining]) =>
      `상자를 ${m(opened)}개 열고 천 장 봉투가 ${m(remaining)}개 남는다.`,
    model([, loose, order]) {
      const shortage = order - loose;
      const opened = Math.ceil(shortage / 10);
      const prepared = opened * 10 + loose;
      const remaining = prepared - order;
      return [
        [opened, remaining],
        mark(
          `낱봉투를 먼저 쓰면 천 장 봉투 ${eq(`${order}-${loose}`, shortage)}개가 모자란다.`,
          "처음의 봉투를 주문에 쓴다.",
          "낱봉투를 주문 수에서 빼 필요한 새 봉투를 센다.",
          "이미 준비된 봉투를 빼지 않는다.",
        ),
        mark(
          `상자를 한 개 덜 열면 ${m((opened - 1) * 10)}개만 꺼내므로 부족하다. ${m(opened)}개를 열어야 ${m(opened * 10)}개를 꺼낼 수 있다.`,
          "상자 하나를 천 장 봉투 열 개로 바꾼다.",
          "봉투 열 개씩 이어서 세어 부족하지 않은 첫 지점을 찾는다.",
          "부족한 개수를 십으로 나눈 뒤 남은 부족분을 버린다.",
        ),
        mark(
          `준비된 봉투는 ${m(prepared)}개이므로 주문을 보내고 ${eq(`${prepared}-${order}`, remaining)}개가 남는다.`,
          "열지 않은 상자와 꺼낸 봉투를 구별한다.",
          "필요량보다 더 꺼낸 봉투만 센다.",
          "보내고 남은 봉투에 열지 않은 상자의 봉투도 넣는다.",
        ),
      ];
    },
    check([boxes, loose, order]) {
      const opened = range(1, boxes).find(
        (n) => n * 10000 + loose * 1000 >= order * 1000,
      )!;
      return verified(
        [opened, opened * 10 + loose - order],
        [order - loose, opened, opened * 10 + loose - order],
      );
    },
  }),
  family({
    key: "separate-seals",
    lesson,
    difficulty: "심화중",
    title: "나눠 봉인한 기록과 모아 봉인한 기록",
    insight:
      "각 작업대의 몫보다 남은 자루를 모았을 때 생기는 새 만 묶음에 주목해 공동 작업의 이득을 설명한다.",
    prerequisites: [p.exchange, p.remainder],
    prompt:
      "세 작업대에 천 장 자루가 각각 $@$개, $@$개, $@$개 있다. 각 작업대에서 자루 열 개마다 만 장 상자로 봉인하는 방법과, 모든 자루를 한곳에 모아 같은 방법으로 봉인하는 방법이 있다. 두 방법에서 생기는 만 장 상자 수를 각각 구하고, 한곳에 모았을 때 남는 자루 수와 상자 수 차이가 생기는 까닭을 설명하시오.",
    editions: [
      [18, 29, 34],
      [27, 47, 68],
      [26, 35, 51],
      [37, 28, 17],
    ],
    answer: ([local, pooled, loose]) =>
      `따로 하면 ${m(local)}상자, 모으면 ${m(pooled)}상자이며 자루 ${m(loose)}개가 남는다.`,
    model(values) {
      const counts = values.map((n) => Math.floor(n / 10));
      const left = values.map((n) => n % 10);
      const local = counts.reduce((a, b) => a + b);
      const extra = left.reduce((a, b) => a + b);
      const pooled = local + Math.floor(extra / 10);
      return [
        [local, pooled, extra % 10],
        mark(
          `천 장 자루 열 개가 만 장 상자 하나이다. 따로 봉인하면 상자가 차례로 ${list(counts)}개이므로 모두 ${m(local)}개이다.`,
          "각 작업대에서 완성한 상자 수를 적는다.",
          "각 작업대의 자루 수에서 열씩 묶을 수 있는 횟수를 센다.",
          "자루를 이미 모았다고 생각하여 각 작업대의 상자 수를 구하지 않는다.",
        ),
        mark(
          `따로 봉인하고 남은 자루는 차례로 ${list(left)}개로, 모두 ${eq(left.join("+"), extra)}개이다.`,
          "각 작업대의 남은 자루를 구한다.",
          "처음 자루 수에서 이미 봉인한 자루 수를 한꺼번에 뺀다.",
          "상자 수를 빼고 남은 값을 자루 수로 본다.",
        ),
        mark(
          `남은 자루를 모아 상자 ${m(pooled - local)}개를 더 만들고 자루 ${m(extra % 10)}개가 남는다. 따라서 처음부터 합쳐 봉인하면 상자가 ${m(pooled)}개이다.`,
          "남은 자루를 열 개씩 다시 묶는다.",
          "처음 자루를 합친 뒤 전체를 열 개씩 묶고 따로 했을 때와 비교한다.",
          "따로 남은 자루는 모아도 상자로 바꿀 수 없다고 본다.",
        ),
      ];
    },
    check(values) {
      const count = (sacks: number) =>
        range(1, sacks).filter((n) => n * 10000 <= sacks * 1000).length;
      const separate = values.map(count).reduce((a, b) => a + b);
      const all = values.reduce<number>((a, b) => a + b, 0);
      const together = count(all);
      return verified(
        [separate, together, all - 10 * together],
        [separate, all - 10 * separate, together],
      );
    },
  }),
  family({
    key: "paired-worktables",
    lesson,
    difficulty: "심화중",
    title: "한쪽 작업대가 더 만든 자루 수",
    insight:
      "합계와 두 작업대의 차를 같은 단위로 맞춰 차이 부분을 걷어 내고 두 양을 복원한다.",
    prerequisites: [p.exchange, p.share, p.subtract],
    prompt:
      "두 작업대에서 종이를 천 장씩 자루에 담아 모두 합쳤더니 만 장 상자 $@$개 분량과 천 장 자루 $@$개 분량이었다. 가 작업대가 나보다 만 장 상자 하나와 천 장 자루 $@$개에 해당하는 만큼 더 담았다. 가와 나가 각각 담은 천 장 자루 수를 구하고 설명하시오.",
    editions: [
      [5, 3, 3],
      [6, 4, 6],
      [7, 5, 1],
      [8, 6, 4],
    ],
    answer: ([a, b]) => `가 ${m(a)}자루, 나 ${m(b)}자루`,
    model([boxes, loose, extra]) {
      const total = boxes * 10 + loose;
      const difference = 10 + extra;
      const b = (total - difference) / 2;
      return [
        [b + difference, b],
        mark(
          `만 장은 천 장 자루 열 개 분량이므로 합계는 ${eq(`${boxes}${times}10+${loose}`, total)}자루이다.`,
          "만 장 상자 수를 천 장 자루 수로 바꾼다.",
          "만 장 상자와 자루를 모두 장수 단위로 먼저 계산한다.",
          "상자 수와 자루 수를 그대로 더한다.",
        ),
        mark(
          `가가 더 만든 양은 ${eq(`10+${extra}`, difference)}자루이다. 그 양을 합계에서 빼면 나가 만든 양 두 몫인 ${eq(`${total}-${difference}`, total - difference)}자루이다.`,
          "차이도 천 장 자루 수로 고친다.",
          "두 사람 몫을 나란히 적고 가에만 있는 차이 부분을 표시한다.",
          "차이를 빼기 전에 합계를 반으로 나눈다.",
        ),
        mark(
          `나의 몫은 ${eq(`${total - difference}${div}2`, b)}자루이고, 가의 몫은 ${eq(`${b}+${difference}`, b + difference)}자루이다.`,
          "같은 두 몫으로 나누어 나의 양을 구한다.",
          "합계에서 나의 양을 빼 가의 양을 구해도 된다.",
          "가와 나를 서로 바꾸어 적는다.",
        ),
      ];
    },
    check([boxes, loose, extra]) {
      const all = boxes * 10000 + loose * 1000;
      const [b] = only(
        range(0, all / 1000)
          .map((b) => [b])
          .filter(([b]) => all - b * 2000 === 10000 + extra * 1000),
      );
      const a = all / 1000 - b;
      return verified([a, b], [all / 1000, 2 * b, b]);
    },
  }),
  family({
    key: "dispatch-days",
    lesson,
    difficulty: "심화상",
    title: "셋째 날의 배수 기록 고르기",
    insight:
      "합계에서 둘째 날의 추가분을 분리하여 첫날 몫의 네 배와 다섯 배 후보를 만든 뒤 천 장 단위와 첫날 기록을 대조한다.",
    prerequisites: [p.exchange, p.inverse, p.remainder],
    prompt:
      "사흘 동안 천 장 자루만 출고했다. 둘째 날은 첫날보다 $@$자루 더 출고했고, 셋째 날은 첫날의 두 배 또는 세 배를 출고했다. 사흘 전체는 만 장 상자 $@$개 분량과 천 장 자루 $@$개 분량이다. 첫날에는 천 장 자루를 적어도 $@$개 출고했다. 셋째 날이 첫날의 몇 배였는지 판단하고 사흘의 자루 수를 나열하시오.",
    editions: [
      [3, 6, 3, 14],
      [2, 7, 7, 14],
      [1, 8, 1, 19],
      [4, 9, 4, 16],
    ],
    answer: ([factor, a, b, c]) =>
      `첫날의 ${m(factor)}배이며, 첫날부터 ${list([a, b, c])}자루이다.`,
    model([extra, boxes, loose, min]) {
      const total = boxes * 10 + loose;
      const base = total - extra;
      const candidates = [4, 5];
      const selected = only(
        candidates.filter((n) => base % n === 0 && base / n >= min),
      );
      const a = base / selected;
      const c = (selected - 2) * a;
      const reasons = candidates.map((n) =>
        base % n
          ? `${m(n)}몫으로 나누면 ${m(base % n)}자루가 남아 불가능하다.`
          : `${m(n)}몫으로 나누면 한 몫이 ${m(base / n)}자루로, 첫날 하한 ${m(min)}개${base / n >= min ? "를 만족한다" : "에 못 미친다"}.`,
      );
      return [
        [selected - 2, a, a + extra, c],
        mark(
          `상자 하나는 자루 열 개 분량이므로 사흘 합계는 ${eq(`${boxes}${times}10+${loose}`, total)}자루이다. 둘째 날에 더 보낸 것을 빼면 ${eq(`${total}-${extra}`, base)}자루가 첫날 몫의 반복으로 남는다.`,
          "합계를 천 장 자루 수로 바꾼다.",
          "첫날과 둘째 날에서 같은 양을 짝지어 셈한다.",
          "둘째 날의 추가분을 빼지 않고 같은 몫으로 나눈다.",
        ),
        mark(
          `셋째 날이 두 배이면 네 몫, 세 배이면 다섯 몫이다. ${reasons.join(" ")}`,
          "두 경우에 가능한 첫날 몫을 각각 구한다.",
          "하한부터 첫날 자루 수를 늘려 두 경우의 합계를 비교한다.",
          "셋째 날 배수를 곧 합계에 들어 있는 몫의 수로 본다.",
        ),
        mark(
          `가능한 첫날 양은 ${m(a)}자루이다. 둘째 날은 ${eq(`${a}+${extra}`, a + extra)}자루이고 셋째 날은 ${eq(`${a}${times}${selected - 2}`, c)}자루이다.`,
          "첫날 양으로 둘째 날 또는 셋째 날 양을 복원한다.",
          "세 날의 자루 수를 더해 처음 합계와 맞는지 확인한다.",
          "둘째 날의 추가분을 셋째 날에도 더한다.",
        ),
      ];
    },
    check([extra, boxes, loose, min]) {
      const total = boxes * 10 + loose;
      const [factor, a, b, c] = only(
        range(min, total)
          .flatMap((a) => [2, 3].map((f) => [f, a, a + extra, f * a]))
          .filter(([, a, b, c]) => a + b + c === total),
      );
      return verified([factor, a, b, c], [total - extra, a, c]);
    },
  }),
  family({
    key: "two-sealing-stations",
    lesson,
    difficulty: "심화상",
    title: "두 곳에서 각각 상자 하나만 만들기",
    insight:
      "각 작업대의 상자 개수로 새 자루의 상하한을 정하고, 합계와 배정 순서 조건의 교집합을 빠짐없이 찾는다.",
    prerequisites: [p.exchange, p.remainder, p.share],
    prompt:
      "가 작업대에는 천 장 자루 $@$개, 나 작업대에는 천 장 자루 $@$개가 있다. 새 자루 $@$개를 남김없이 두 작업대에 나누어 보낸다. 각 작업대가 자루 열 개씩 가능한 만큼 만 장 상자로 묶었을 때 두 곳에서 각각 상자가 하나만 생겨야 한다. 가가 새로 받는 자루가 나가 새로 받는 자루보다 많아야 할 때, 가가 받을 수 있는 새 자루 수를 모두 구하고 설명하시오.",
    editions: [
      [7, 2, 22],
      [5, 4, 19],
      [8, 3, 21],
      [6, 1, 23],
    ],
    answer: (values) => `가가 받을 수 있는 새 자루 수는 ${list(values)}개이다.`,
    model([a, b, total]) {
      const minA = 10 - a,
        maxA = 19 - a;
      const minB = 10 - b,
        maxB = 19 - b;
      const lo = Math.max(minA, total - maxB, Math.floor(total / 2) + 1);
      const hi = Math.min(maxA, total - minB);
      const matches = range(lo, hi);
      return [
        matches,
        mark(
          `상자가 꼭 하나라면 가지고 있는 자루가 ${m(10)}개 이상 ${m(19)}개 이하이다. 따라서 새로 받는 자루 수는 가가 ${m(minA)}개 이상 ${m(maxA)}개 이하, 나가 ${m(minB)}개 이상 ${m(maxB)}개 이하이다.`,
          "상자 하나에 해당하는 자루 수의 양 끝을 구한다.",
          "각 작업대에서 상자 하나와 상자 두 개가 되는 때를 찾는다.",
          "상자가 하나면 자루 수가 꼭 열 개라고 본다.",
        ),
        mark(
          `가가 받는 양은 나의 새 자루를 전체에서 뺀 수이므로 나의 범위는 가에게 ${m(total - maxB)}개 이상 ${m(total - minB)}개 이하라는 제한을 준다. 가가 더 받으려면 전체 ${m(total)}개의 절반보다 많아 ${m(Math.floor(total / 2) + 1)}개 이상이어야 한다.`,
          "나의 구간을 가의 구간으로 바꾸거나 가가 더 받는 하한을 찾는다.",
          "가의 후보마다 나가 받는 새 자루 수를 구하고 두 조건을 표시한다.",
          "기존 자루까지 포함해 어느 쪽이 더 받았는지 판단한다.",
        ),
        mark(
          `모든 제한을 같이 만족하는 수는 ${m(lo)}개 이상 ${m(hi)}개 이하이다. 이 사이의 자루 수는 ${list(matches)}개이다.`,
          "범위끼리 겹치는 두 끝 중 한 쪽을 맞게 찾는다.",
          "가의 후보를 작은 수부터 대입하여 조건을 만족하는 것을 모두 적는다.",
          "두 작업대 중 한쪽의 조건만 확인한다.",
        ),
      ];
    },
    check([a, b, total]) {
      const matches = range(0, total).filter(
        (n) =>
          n > total - n &&
          Math.floor((a + n) / 10) === 1 &&
          Math.floor((b + total - n) / 10) === 1,
      );
      return verified(matches, [19 - a, total - (10 - b), matches[0]]);
    },
  }),
];
