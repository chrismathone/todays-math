import {
  add,
  columns,
  family,
  firstCarry,
  hasCarry,
  list,
  m,
  mark,
  mul,
  ones,
  prerequisite as p,
  range,
  requireCondition,
  sub,
  tens,
  tensAfter,
} from "./shared";

export const onesCarryFamilies = [
  family({
    key: "remove-test-pieces-from-each",
    lesson: 4,
    difficulty: "심화하",
    title: "꾸러미마다 덜 때 사라지는 올림",
    insight:
      "미리 빼는 낱개와 전체에서 빼는 낱개의 수를 연결하고 일의 자리의 올림이 사라지는지를 설명한다.",
    prerequisites: [p.split, p.subtract],
    prompt:
      "한 꾸러미에 $@$개씩 $@$꾸러미의 공깃돌이 있다. 한 꾸러미마다 검사에 쓸 공깃돌을 $@$개씩 먼저 덜어 낸다. 덜기 전의 전체와 덜고 난 뒤의 전체를 구하고, 곱하기 전 한 꾸러미에서 조금씩 덜면 왜 일의 자리에서 올리는 수가 달라지는지 설명하시오.",
    editions: [
      [16, 2, 2],
      [17, 3, 4],
      [24, 3, 2],
      [13, 5, 2],
    ],
    answer: ([before, after, a, b]) =>
      `덜기 전 ${m(before)}개, 덜고 난 뒤 ${m(after)}개, 일에서 올리는 수는 ${m(a)}에서 ${m(b)}으로 바뀐다.`,
    explain([n, k, lose]) {
      const left = n - lose,
        a = firstCarry(n, k),
        b = firstCarry(left, k);
      return [
        [n * k, left * k, a, b],
        mark(
          `${columns(n, k)} 처음에는 낱개에서 십으로 ${m(a)}를 올린다. 덜기 전에는 ${m(n * k)}개이다.`,
          "덜기 전 낱개의 곱을 바르게 구했다.",
          "세로 계산에서 올림과 전체를 나타내어도 된다.",
          "처음 십 묶음과 낱개에서 올린 십을 같은 출처로 보았다.",
        ),
        mark(
          `덜고 난 꾸러미는 ${sub(n, lose)}개로 ${m(left)}개이다. 십의 자리 숫자는 그대로이고 낱개는 ${mul(ones(left), k)}개가 된다. 따라서 십으로 올리는 수는 ${m(b)}이다. 십은 ${add(tens(n) * k, b)}묶음이다.`,
          "덜고 난 꾸러미 수 또는 바뀐 낱개 곱을 구했다.",
          "낱개를 덜고 나서 곱한 두 세로 계산을 비교해도 된다.",
          "한 꾸러미에서 뺀 만큼을 전체에서 한 번만 빼었다.",
        ),
        mark(
          `덜어 낸 것은 꾸러미마다 ${m(lose)}개로 모두 ${mul(lose, k)}개이다. 그래서 전체는 ${sub(n * k, lose * k)}로 ${m(left * k)}개가 된다. 낱개에서 올리는 수가 바뀐 까닭은 전체 낱개가 이만큼 줄어 십 묶음을 전과 같은 수만큼 만들 수 없기 때문이다.`,
          "덜어 낸 전체 또는 덜고 난 전체를 구했다.",
          "바뀐 꾸러미 수를 바로 곱해 검산해도 된다.",
          "덜어 낸 양을 꾸러미 하나의 크기로 썼다.",
        ),
      ];
    },
    solve([n, k, lose]) {
      const after = range(11, 99).filter(
        (a) =>
          a + lose === n && tens(a) === tens(n) && hasCarry(a, k, false, false),
      );
      requireCondition(after.length === 1 && hasCarry(n, k, true, false));
      return [
        [n * k, after[0] * k, firstCarry(n, k), 0],
        [n * k, after[0], after[0] * k],
      ];
    },
  }),
  family({
    key: "only-new-bundles-for-exchange",
    lesson: 4,
    difficulty: "심화하",
    title: "낱개에서 새로 만든 묶음만 교환하기",
    insight:
      "처음 있던 십 묶음과 낱개에서 생긴 십 묶음을 구별해 교환 조건과 남은 수를 판단한다.",
    prerequisites: [p.tens, p.subtract],
    prompt:
      "한 모둠당 카드 $@$장씩 $@$모둠이 모았다. 각 모둠 카드에서 십 장 묶음은 그대로 보관한다. 각 모둠의 남는 낱장만 모아 십 장씩 새로 묶고, 이 새 묶음 중 $@$묶음까지 다른 학교에 보낸다. 처음 보관한 묶음은 보내지 않는다. 몇 묶음을 보내고, 약속한 묶음 수에 비해 모자란 묶음은 몇 개인지, 남긴 카드가 몇 장인지 설명하시오.",
    editions: [
      [18, 3, 3],
      [19, 4, 2],
      [26, 3, 1],
      [17, 5, 4],
    ],
    answer: ([sent, short, left]) =>
      `${m(sent)}묶음을 보내고 약속보다 ${m(short)}묶음 모자라며, ${m(left)}장이 남는다.`,
    explain([n, k, target]) {
      const old = tens(n) * k,
        loose = ones(n) * k,
        fresh = tens(loose),
        sent = Math.min(fresh, target),
        total = n * k;
      return [
        [sent, target - sent, total - 10 * sent],
        mark(
          `기존 묶음은 ${mul(tens(n), k)}개이고 낱장은 ${mul(ones(n), k)}장이다. 이 낱장에서 십 장씩 ${m(fresh)}묶음을 새로 만들고 ${m(ones(loose))}장이 남는다.`,
          "기존 묶음 수와 새 묶음 수 중 하나를 맞게 구했다.",
          "십 묶음을 올리는 모습으로 새 묶음을 표시해도 된다.",
          "처음 묶음까지 새로 생긴 묶음으로 셌다.",
        ),
        mark(
          `보낼 수 있는 것은 새 묶음 ${m(fresh)}개뿐이므로 약속한 ${m(target)}개와 비교해 ${m(sent)}묶음을 보낸다. 모자란 묶음은 ${sub(target, sent)}로 ${m(target - sent)}개이다.`,
          "새 묶음과 약속한 수를 비교했다.",
          "약속한 양 이상을 보낼 수 없다는 조건을 사용해도 된다.",
          "처음 보관하던 묶음에서 부족한 양을 꺼내 보냈다.",
        ),
        mark(
          `십 묶음은 처음의 ${m(old)}개와 새로 만들고 보내지 않은 ${m(fresh - sent)}개이다. 낱장 ${m(ones(loose))}장까지 합쳐 ${m(total - 10 * sent)}장이 남는다. 전체 ${m(total)}장에서 보낼 ${m(10 * sent)}장을 빼도 같은 값이 된다.`,
          "보내고 남은 십 묶음 또는 낱장을 맞게 밝혔다.",
          "정확한 곱에서 보낸 장수만 빼도 된다.",
          "새로 묶고도 보내지 않은 모든 장수를 빼었다.",
        ),
      ];
    },
    solve([n, k, target]) {
      requireCondition(hasCarry(n, k, true, false));
      const loose = (n - tens(n) * 10) * k,
        available = range(0, target)
          .filter((j) => 10 * j <= loose)
          .at(-1)!;
      return [
        [available, target - available, n * k - available * 10],
        [Math.floor(loose / 10), available, n * k - available * 10],
      ];
    },
  }),
  family({
    key: "split-destination-carry-log",
    lesson: 4,
    difficulty: "심화중",
    title: "나누어 보낸 두 곳의 묶음 수 복원",
    insight:
      "가의 낱개 모형으로 꾸러미 수 후보를 줄이고 전체 개수 및 나의 올림 기록으로 교차 판정한다.",
    prerequisites: [p.split, p.subtract, p.tables],
    prompt:
      "가와 나에 같은 크기인 카드 $@$장짜리 꾸러미를 모두 $@$개 보냈다. 각 곳에 적어도 한 꾸러미를 보냈다. 가에서는 낱장만 모아 십 장 묶음을 $@$개 만들었고, 묶이지 않은 낱장은 $@$장 이하이다. 나에서는 낱장만 모아 십 장 묶음을 $@$개 만들었다. 각 곳의 전체 장수를 구하는 곱셈은 일의 자리에서만 올림이 있다. 가와 나에 간 꾸러미 수와 전체 장수를 각각 구하고 설명하시오.",
    editions: [
      [17, 8, 2, 8, 3],
      [16, 9, 3, 6, 1],
      [14, 8, 1, 6, 2],
      [16, 7, 1, 8, 2],
    ],
    answer: ([a, b, x, y]) =>
      `가 ${m(a)}꾸러미 ${m(x)}장, 나 ${m(b)}꾸러미 ${m(y)}장`,
    explain([n, total, carryA, looseA, carryB]) {
      const u = ones(n);
      const candidates = range(1, total - 1).filter(
        (a) =>
          u * a >= 10 * carryA &&
          u * a <= 10 * carryA + looseA &&
          hasCarry(n, a, true, false),
      );
      const found = candidates.find(
        (a) =>
          hasCarry(n, total - a, true, false) &&
          firstCarry(n, total - a) === carryB,
      )!;
      const other = total - found;
      return [
        [found, other, n * found, n * other],
        mark(
          `가의 낱장은 십 묶음 ${m(carryA)}개와 남은 낱장 ${m(looseA)}장 이하이므로 ${m(10 * carryA)}장부터 ${m(10 * carryA + looseA)}장까지이다. 꾸러미마다 낱장이 ${m(u)}장이다. 가에 한 꾸러미부터 ${m(total - 1)}꾸러미까지 보낼 때 낱장 수는 차례로 ${list(range(1, total - 1).map((a) => u * a))}장이다. 낱장 범위와 올림이 일에만 있다는 조건에 맞는 가의 꾸러미 후보는 ${list(candidates)}개이다.`,
          "가의 낱장 수 범위를 바르게 밝혔다.",
          "꾸러미 하나씩 낱장을 더해 범위에 들어오는지 확인해도 된다.",
          "가의 새 묶음 수를 꾸러미 수로 보았다.",
        ),
        mark(
          `가의 후보를 전체 ${m(total)}개에서 빼면 나의 꾸러미 수는 ${list(candidates.map((a) => total - a))}개이다. ${candidates.map((a) => `가가 ${m(a)}개일 때 나는 낱장 ${mul(u, total - a)}장을 모아 십 묶음 ${m(firstCarry(n, total - a))}개를 올린다.`).join(" ")} 나의 기록과 두 자리 곱의 조건을 함께 만족하려면 나는 ${m(other)}개, 가는 ${m(found)}개이다.`,
          "가의 한 후보에서 나의 낱개 올림을 바르게 확인했다.",
          "나의 후보를 구하고 두 수의 합이 맞는지 확인해도 된다.",
          "가의 후보를 모두 유지하고 나의 묶음 조건을 확인하지 않았다.",
        ),
        mark(
          `가의 계산은 다음과 같다. ${columns(n, found)} 나의 계산은 다음과 같다. ${columns(n, other)} 두 곱 모두 낱개에서 올리지만 십에서는 열 묶음을 채우지 않는다.`,
          "한 곳의 전체 장수와 올림을 바르게 밝혔다.",
          "두 세로 계산으로 자리별 올림을 보여도 된다.",
          "낱장으로 새로 만든 묶음만 전체 장수에 포함했다.",
        ),
      ];
    },
    solve([n, total, carryA, looseA, carryB]) {
      const matches = range(1, total - 1).filter((a) => {
        const b = total - a;
        return (
          hasCarry(n, a, true, false) &&
          hasCarry(n, b, true, false) &&
          firstCarry(n, a) === carryA &&
          ones(n * a) <= looseA &&
          firstCarry(n, b) === carryB
        );
      });
      requireCondition(matches.length === 1);
      const [a] = matches,
        b = total - a;
      return [
        [a, b, n * a, n * b],
        [10 * carryA, b, n * b],
      ];
    },
  }),
  family({
    key: "best-spare-in-visible-tens",
    lesson: 4,
    difficulty: "심화중",
    title: "십 묶음 주문을 마치고 남기는 낱장",
    insight:
      "세 작업지 규격의 낱개를 십으로 바꿔 필요한 완성 묶음 수를 충족하는 안과 그 낱장 수를 비교한다.",
    prerequisites: [p.split, p.tens],
    prompt:
      "반별 작업지를 세 안 중 한 가지로 만든다. 가는 한 봉투에 $@$장, 나는 $@$장, 다는 $@$장이며, 어느 안이든 $@$봉투를 만든다. 모든 장수를 모아 십 장씩 다시 묶는다. 십 장 묶음이 정확히 $@$개 나오면서 남는 낱장이 가장 많은 안을 골라 남는 장수와 전체 장수를 구하시오. 세 안 모두에서 자리별 올림을 확인하시오.",
    editions: [
      [14, 15, 16, 3, 4],
      [13, 14, 15, 4, 5],
      [16, 17, 18, 3, 5],
      [16, 17, 18, 4, 6],
    ],
    answer: ([id, loose, total]) =>
      `${["가", "나", "다"][id]} 안, 낱장 ${m(loose)}장, 전체 ${m(total)}장`,
    explain([a, b, c, k, target]) {
      const sizes = [a, b, c],
        totals = sizes.map((n) => n * k);
      const chosen = totals
        .map((total, i) => ({ total, i }))
        .filter(({ total }) => tens(total) === target)
        .reduce((x, y) => (x.total > y.total ? x : y));
      return [
        [chosen.i, ones(chosen.total), chosen.total],
        mark(
          `각 안의 낱장만 모으면 다음과 같이 계산된다. ${sizes.map((n, i) => `${["가", "나", "다"][i]}는 ${mul(ones(n), k)}장이다. 이 ${m(ones(n) * k)}장을 묶으면 십 ${m(firstCarry(n, k))}묶음이 새로 생기고 ${m(ones(n * k))}장이 남는다.`).join(" ")} 모두 낱장 열 장 이상이어서 일에서 올린다.`,
          "한 안의 낱개 올림과 잔량을 구했다.",
          "세로셈의 일의 자리부터 기록해 확인해도 된다.",
          "낱개를 묶고도 처음 낱개 수 전부를 남겨 두었다.",
        ),
        mark(
          `원래 십 묶음에 올린 수를 더하면 가, 나, 다의 순서로 ${list(totals.map(tens))}묶음이다. 모두 열 묶음보다 적어서 십에서는 올리지 않는다. ${m(target)}묶음인 안만 후보로 남긴다.`,
          "한 안의 전체 십 묶음 수를 바르게 구했다.",
          "전체 곱의 십의 자리를 비교해도 된다.",
          "낱장에서 만든 묶음만 주문에 쓸 수 있다고 했다.",
        ),
        mark(
          `후보들의 남은 낱장은 ${list(totals.filter((n) => tens(n) === target).map(ones))}장이다. 가장 큰 값은 ${m(ones(chosen.total))}장이므로 ${["가", "나", "다"][chosen.i]}를 고른다. 완성 묶음 장수와 남은 낱장을 합치면 ${add(10 * target, ones(chosen.total))}로 ${m(chosen.total)}장이다.`,
          "조건에 맞는 안을 골랐으나 전체 장수를 쓰지 않았다.",
          "후보의 십 묶음 수가 같으므로 전체 장수 비교로 선택해도 된다.",
          "십 묶음 수가 다른 안의 낱장도 비교에 넣었다.",
        ),
      ];
    },
    solve([a, b, c, k, target]) {
      requireCondition([a, b, c].every((n) => hasCarry(n, k, true, false)));
      const candidates = [a, b, c]
        .map((n, i) => ({ total: n * k, i }))
        .filter(
          ({ total }) => target * 10 <= total && total < 10 * (target + 1),
        )
        .sort((x, y) => y.total - x.total);
      requireCondition(
        candidates.length >= 2 && candidates[0].total > candidates[1].total,
      );
      const { total, i } = candidates[0];
      return [
        [i, ones(total), total],
        [ones(a) * k, target, total],
      ];
    },
  }),
  family({
    key: "order-under-capacity-with-carry",
    lesson: 4,
    difficulty: "심화상",
    title: "운반 한도에 가장 가깝게 담는 주문",
    insight:
      "두 규격의 배수를 따로 만들고 낱장 올림, 두 자리 곱, 상한을 연달아 적용해 남는 자리의 최소를 구한다.",
    prerequisites: [p.split, p.subtract, p.tables],
    prompt:
      "작은 봉투에는 $@$개, 큰 봉투에는 $@$개의 구슬이 있다. 한 종류만 골라 같은 봉투를 $@$개 이상 $@$개 이하로 싣고, 운반함의 한도인 $@$개를 넘기지 않는다. 이때 봉투 크기에 봉투 수를 곱하면 일의 자리에서만 올림이 있어야 한다. 운반함에 가장 많이 실으려면 무슨 봉투를 몇 개 써야 하는지와 남는 자리를 구하고, 다른 후보를 거르시오.",
    editions: [
      [14, 18, 2, 7, 75],
      [15, 24, 2, 6, 91],
      [16, 23, 2, 6, 93],
      [17, 24, 2, 7, 95],
    ],
    answer: ([size, k, total, spare]) =>
      `${m(size)}개짜리 봉투 ${m(k)}개에 ${m(total)}개를 싣고 ${m(spare)}개 자리가 남는다.`,
    explain([a, b, low, high, limit]) {
      const sizes = [a, b];
      const choices = sizes.map((size) =>
        range(low, high).map((k) => ({
          size,
          k,
          total: size * k,
          loose: ones(size) * k,
          after: tensAfter(size, k),
        })),
      );
      const admissible = choices.map((rows) =>
        rows.filter(
          ({ loose, after, total }) =>
            loose >= 10 && after < 10 && total <= limit,
        ),
      );
      const best = admissible
        .flat()
        .reduce((x, y) => (x.total > y.total ? x : y));
      return [
        [best.size, best.k, best.total, limit - best.total],
        mark(
          `봉투 수를 ${m(low)}부터 ${m(high)}까지 차례로 늘리면 작은 봉투에서 낱개의 곱은 ${list(choices[0].map(({ loose }) => loose))}이다. 올린 몫까지 합친 십 묶음 수는 같은 차례로 ${list(choices[0].map(({ after }) => after))}이다. 낱개 곱은 열 이상, 십 묶음은 열 미만이어야 한다. 한도 ${m(limit)}개도 확인하여 전체 ${list(admissible[0].map(({ total }) => total))}개인 경우를 남긴다.`,
          "작은 봉투의 올림 조건 중 하나를 빠짐없이 적용했다.",
          "범위를 표로 쓰고 조건을 한 가지씩 지워도 된다.",
          "작은 봉투가 조건을 만족한다고 가정했다.",
        ),
        mark(
          `큰 봉투에서 낱개의 곱은 ${list(choices[1].map(({ loose }) => loose))}이고, 올린 몫을 더한 십 묶음 수는 ${list(choices[1].map(({ after }) => after))}이다. 같은 조건으로 남는 전체는 ${list(admissible[1].map(({ total }) => total))}개이다.`,
          "큰 봉투의 올림 여부 또는 상한만 적용했다.",
          "큰 봉투의 곱을 계산해 올림과 한도를 직접 비교해도 된다.",
          "큰 봉투의 결과를 작은 봉투의 올림 기록으로 판단했다.",
        ),
        mark(
          `조건을 통과한 모든 전체 중 ${m(best.total)}개가 가장 많다. ${mul(best.size, best.k)}이므로 이 양은 ${m(best.size)}개짜리 봉투 ${m(best.k)}개의 몫이다. 운반함에는 ${sub(limit, best.total)}로 ${m(limit - best.total)}개 자리가 남는다.`,
          "최대 장수는 골랐으나 봉투 수나 빈자리를 빠뜨렸다.",
          "두 규격의 최대 적재량을 각각 구한 뒤 큰 쪽을 찾아도 된다.",
          "운반함에 남는 자리 수와 실은 양을 뒤바꾸었다.",
        ),
      ];
    },
    solve([a, b, low, high, limit]) {
      const valid = [a, b].flatMap((n) =>
        range(low, high)
          .filter((k) => hasCarry(n, k, true, false) && n * k <= limit)
          .map((k) => [n, k, n * k, limit - n * k]),
      );
      valid.sort((x, y) => y[2] - x[2]);
      requireCondition(valid.length >= 2 && valid[0][2] > valid[1][2]);
      const big = valid.find(([n]) => n === b);
      requireCondition(big !== undefined);
      return [valid[0], [limit, big[2], valid[0][2]]];
    },
  }),
  family({
    key: "equal-leftover-two-workshops",
    lesson: 4,
    difficulty: "심화상",
    title: "남는 낱장이 같은 두 작업실",
    insight:
      "낱장 원재료를 나누는 모든 경우에서 자리별 올림과 남는 낱장의 일치를 확인한다.",
    prerequisites: [p.split, p.subtract, p.tables],
    prompt:
      "가에는 빈 봉투 $@$개, 나에는 빈 봉투 $@$개가 있다. 각 봉투에 카드 십 장 묶음을 하나씩 넣는다. 봉투마다 추가할 낱장의 수는 같은 곳에서는 같으며 한 장 이상 아홉 장 이하이다. 가와 나에서 한 봉투에 더하는 낱장 수를 더하면 $@$장이다. 두 곳에서 저마다 전체를 곱해 낱장에서만 올림이 있고, 곱한 뒤 남는 낱장 수는 두 곳이 같다. 가와 나의 한 봉투 장수로 가능한 짝을 모두 쓰고 이유를 설명하시오.",
    editions: [
      [2, 3, 15],
      [3, 4, 7],
      [2, 4, 13],
      [4, 5, 9],
    ],
    answer: (values) =>
      values
        .filter((_, i) => i % 2 === 0)
        .map((a, i) => `가 ${m(a)}장과 나 ${m(values[2 * i + 1])}장`)
        .join(" / "),
    explain([x, y, sum]) {
      const rows = range(Math.max(1, sum - 9), Math.min(9, sum - 1)).map(
        (a) => ({ a, b: sum - a }),
      );
      const carryRows = rows.filter(
        ({ a, b }) =>
          a * x >= 10 &&
          b * y >= 10 &&
          x + tens(a * x) < 10 &&
          y + tens(b * y) < 10,
      );
      const matches = carryRows.filter(
        ({ a, b }) => ones(a * x) === ones(b * y),
      );
      return [
        matches.flatMap(({ a, b }) => [10 + a, 10 + b]),
        mark(
          `한 봉투에 더하는 낱장은 두 곳 모두 한 장부터 아홉 장까지이다. 합이 ${m(sum)}장이므로 가의 첫 낱장 후보는 ${list(rows.map(({ a }) => a))}장이고, 나에는 차례로 ${list(rows.map(({ b }) => b))}장을 더해야 한다. 이렇게 두 수를 짝지으면 합 조건을 만족하는 순서 있는 짝이 모두 나온다.`,
          "합 조건으로 일부 짝을 만들었다.",
          "가의 수를 하나씩 적고 나의 수를 빼서 찾아도 된다.",
          "나의 낱장 수 범위를 적용하지 않았다.",
        ),
        mark(
          `가에서는 낱장 수에 ${m(x)}를, 나에서는 ${m(y)}를 곱한다. 양쪽 모두 낱장 곱이 열 이상이고, 원래 십 묶음 수에 새 묶음을 더해도 열 미만이어야 한다. ${rows.map(({ a, b }) => `가가 ${m(a)}장씩이면 낱장은 ${m(a * x)}장과 ${m(b * y)}장이며 두 십 묶음 수는 ${m(x + tens(a * x))}개와 ${m(y + tens(b * y))}개이다.`).join(" ")} 이 조건을 통과한 가의 낱장 수는 ${list(carryRows.map(({ a }) => a))}장이다.`,
          "한 곳의 조건은 정확하게 적용했다.",
          "두 곳의 세로 계산을 비교하여 일에서만 올리는 짝에 표시해도 된다.",
          "십의 자리에서 올림이 더 생기는 경우도 남겼다.",
        ),
        mark(
          `통과한 짝에서 남는 낱장은 차례로 ${carryRows.map(({ a, b }) => m(`(${ones(a * x)},${ones(b * y)})`)).join(", ")}이다. 두 수가 같은 경우는 ${matches.map(({ a, b }) => `가 ${m(a)}장씩과 나 ${m(b)}장씩`).join(", ")}이다. 십 장 묶음을 하나씩 포함하면 ${matches.map(({ a, b }) => `가 ${m(10 + a)}장과 나 ${m(10 + b)}장`).join(", ")}이 된다.`,
          "남은 낱장 조건을 적용했으나 봉투 전체 장수를 빠뜨렸다.",
          "두 곱의 일의 자리 숫자를 비교해도 된다.",
          "곱하기 전의 낱장 수가 같은 경우를 골랐다.",
        ),
      ];
    },
    solve([x, y, sum]) {
      const result: number[] = [];
      for (const a of range(11, 19))
        for (const b of range(11, 19))
          if (
            ones(a) + ones(b) === sum &&
            hasCarry(a, x, true, false) &&
            hasCarry(b, y, true, false) &&
            ones(a * x) === ones(b * y)
          )
            result.push(a, b);
      requireCondition(result.length > 0);
      return [result, [sum, ones(result[0]) * x, result[0]]];
    },
  }),
];
