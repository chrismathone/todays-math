import {
  add,
  equality,
  family,
  mark,
  mul,
  n,
  p,
  quotient,
  requireCondition,
  sub,
} from "./shared";

export const withRemainder = [
  family({
    key: "collect-a-display-sample-after-bundling",
    lesson: 3,
    difficulty: "심화하",
    title: "낱개가 모자랄 때만 포장 열기",
    insight:
      "포장을 유지할 수 있는 조건을 나머지에서 판단하고, 모자라는 경우 한 포장을 열어 남은 수를 다시 확인한다.",
    prerequisites: [p.group, p.subtract],
    prompt:
      "전시용 카드 $@$장을 한 봉투에 $@$장씩 넣어 꽉 찬 봉투를 최대한 만들었습니다. 봉투를 보낸 뒤가 아니라, 지금 카드 $@$장을 낱개 견본으로 따로 떼어 두어야 합니다. 처음 남은 낱개부터 쓰고 부족할 때만 봉투를 엽니다. 견본을 뺀 뒤 그대로 보낼 수 있는 꽉 찬 봉투의 수와 견본으로 쓰고도 남은 낱개 수를 구하시오.",
    editions: [
      [38, 6, 5],
      [46, 7, 3],
      [59, 8, 7],
      [71, 9, 5],
    ],
    answer: ([opened, bags, left]) =>
      "봉투 " +
      n(opened) +
      "개를 열고, 꽉 찬 봉투 " +
      n(bags) +
      "개와 낱개 " +
      n(left) +
      "장이 남는다.",
    explain([a, d, sample]) {
      const count = quotient(a, d);
      const rest = a % d;
      const opened = rest < sample ? 1 : 0;
      const loose = rest + opened * d;
      return [
        [opened, count - opened, loose - sample],
        mark(
          "꽉 찬 봉투 " +
            n(count) +
            "개에 " +
            mul(d, count) +
            "장을 넣으면 " +
            sub(a, count * d) +
            "장이 남는다. 나머지는 " +
            n(rest + "<" + d) +
            "이므로 처음에는 봉투를 더 채울 수 없다.",
          "처음 몫과 나머지 중 하나만 구했다.",
          "봉투만큼 덜어 내어 나머지를 확인해도 된다.",
          "낱개도 처음 봉투 수에 넣었다.",
        ),
        mark(
          rest < sample
            ? "처음 남은 " +
                n(rest) +
                "장으로는 견본 " +
                n(sample) +
                "장을 만들 수 없다. 한 봉투를 열면 낱개가 " +
                add(rest, d) +
                "장이 된다. 이 수는 견본에 필요한 수 이상이므로 한 봉투면 충분하다."
            : "처음 남은 " +
                n(rest) +
                "장이 견본 " +
                n(sample) +
                "장 이상이다. 낱개 " +
                n(loose) +
                "장에서 견본을 떼어 낼 수 있으므로 봉투는 한 개도 열지 않는다.",
          "낱개와 견본을 비교했으나 열어야 하는 봉투 수를 정하지 못했다.",
          "견본의 자리를 처음 낱개로 채워 부족한 수를 보아도 된다.",
          "처음 나머지의 크기와 관계없이 봉투를 열었다.",
        ),
        mark(
          "보낼 봉투는 " +
            sub(count, opened) +
            "개이고 견본을 빼고 남은 낱개는 " +
            sub(loose, sample) +
            "장이다. 남은 낱개가 한 봉투 분량보다 작으므로 더 보낼 봉투는 없다.",
          "보낼 봉투 수와 남은 낱개 중 하나만 구했다.",
          "견본을 뺀 전체 수를 다시 나누어 확인해도 된다.",
          "열어 견본을 꺼낸 봉투도 꽉 찬 봉투로 셌다.",
        ),
      ];
    },
    solve([a, d, sample]) {
      const before = quotient(a, d);
      const stock = a - sample;
      const after = quotient(stock, d);
      const opened = before - after;
      requireCondition(
        a % d > 0 && sample < d && (opened === 0 || opened === 1),
      );
      return [
        [opened, after, stock % d],
        [
          [mul(d, before), sub(a, d * before)],
          [a % d, sample, opened ? add(a % d, d) : n(a % d)],
          [sub(before, opened), sub((a % d) + d * opened, sample)],
        ],
      ];
    },
  }),
  family({
    key: "the-most-bags-versus-the-most-cards",
    lesson: 3,
    difficulty: "심화하",
    title: "봉투는 더 많지만 더 적게 보내는 때",
    insight:
      "완성한 묶음 수와 실제 묶인 물량을 구별해 두 기준에서 각각 더 나은 포장을 고른다.",
    prerequisites: [p.group, p.inverse],
    prompt:
      "채색 카드 $@$장을 보냅니다. 가 방법은 봉투 하나에 $@$장, 나 방법은 봉투 하나에 $@$장씩 넣습니다. 두 방법 모두 꽉 찬 봉투를 최대한 많이 만들어 보내고, 남은 카드는 보내지 않습니다. 봉투를 더 많이 보내는 방법과 카드를 더 많이 보내는 방법을 각각 고르고, 두 방법이 보내는 카드 수의 차를 구하시오.",
    editions: [
      [44, 5, 7],
      [52, 6, 7],
      [64, 5, 7],
      [69, 5, 8],
    ],
    answer: ([bags, cards, gap]) =>
      "봉투가 많은 방법은 " +
      (bags === 0 ? "가" : "나") +
      ", 보낸 카드가 많은 방법은 " +
      (cards === 0 ? "가" : "나") +
      ", 카드 수 차는 " +
      n(gap) +
      "장",
    explain([a, d, e]) {
      const q = quotient(a, d);
      const r = quotient(a, e);
      const first = a - (a % d);
      const second = a - (a % e);
      const gap = Math.abs(first - second);
      return [
        [q > r ? 0 : 1, first > second ? 0 : 1, gap],
        mark(
          "가 방법의 나눗셈은 " +
            equality(a, d) +
            "이고 나머지 " +
            n(a % d) +
            "장은 " +
            n(d) +
            "장보다 적다. 그러므로 꽉 찬 봉투 " +
            n(q) +
            "개에 " +
            n(first) +
            "장을 보낸다.",
          "가 방법의 봉투 수와 카드 수 중 하나를 구했다.",
          "보낼 카드는 처음 수에서 가 방법의 나머지를 빼도 된다.",
          "가 방법의 남은 카드까지 보냈다.",
        ),
        mark(
          "나 방법의 나눗셈은 " +
            equality(a, e) +
            "이고 나머지 " +
            n(a % e) +
            "장은 " +
            n(e) +
            "장보다 적다. 그러므로 꽉 찬 봉투 " +
            n(r) +
            "개에 " +
            n(second) +
            "장을 보낸다.",
          "나 방법의 봉투 수와 카드 수 중 하나를 구했다.",
          "봉투에 넣을 수 있는 수를 반복해서 빼도 된다.",
          "꽉 차지 않은 봉투도 보냈다.",
        ),
        mark(
          "봉투는 " +
            n(Math.max(q, r)) +
            "개를 보내는 " +
            (q > r ? "가" : "나") +
            " 방법이 더 많다. 카드는 " +
            n(Math.max(first, second)) +
            "장을 보내는 " +
            (first > second ? "가" : "나") +
            " 방법이 더 많다. 카드 수의 차는 " +
            sub(Math.max(first, second), Math.min(first, second)) +
            "장이다.",
          "두 기준 중 하나에서만 올바른 방법을 골랐다.",
          "실제로 보낸 수 대신 나머지가 적은 방법을 골라 비교해도 된다.",
          "봉투가 더 많다는 이유만으로 보낸 카드도 더 많다고 했다.",
        ),
      ];
    },
    solve([a, d, e]) {
      const counts = [d, e].map((size) => {
        let remaining = a;
        let count = 0;
        while (remaining >= size) {
          remaining -= size;
          count++;
        }
        return { count, remaining, sent: count * size };
      });
      const [x, y] = counts;
      requireCondition(
        x.count !== y.count &&
          x.remaining !== y.remaining &&
          x.remaining > 0 &&
          y.remaining > 0,
      );
      return [
        [
          x.count > y.count ? 0 : 1,
          x.remaining < y.remaining ? 0 : 1,
          Math.abs(x.remaining - y.remaining),
        ],
        [
          [equality(a, d), x.sent],
          [equality(a, e), y.sent],
          [sub(Math.max(x.sent, y.sent), Math.min(x.sent, y.sent))],
        ],
      ];
    },
  }),
];
