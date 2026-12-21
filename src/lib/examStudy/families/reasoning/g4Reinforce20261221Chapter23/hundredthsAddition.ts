import {
  family,
  label,
  list,
  math,
  only,
  prerequisites as p,
  range,
  step,
  hundredth as d,
} from "./shared";

const n = (v: number) => math(d(v));
const ns = (v: readonly number[]) => list(v.map(d));
const add = (a: number, b: number) => math(d(a) + "+" + d(b) + "=" + d(a + b));
const total = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

export const hundredthsAddition = [
  family(6, {
    key: "double-carry-choice",
    level: "하",
    title: "두 자리에서 모두 올림이 생기는 선택",
    insight:
      "둘째 자리의 올림을 첫째 자리의 합에 반영하고, 이어서 자연수 부분도 커지는 선택을 판별한다.",
    prerequisites: [p.carryTenth, p.carryChain],
    prompt:
      "측정판에 쓰인 길이 $@2$에 가 조각 $@2$ 또는 나 조각 $@2$를 하나 잇는다. 소수 둘째 자리에서도, 소수 첫째 자리에서도 각각 받아올림이 일어나는 조각을 고르고 두 합을 가, 나 순으로 쓰시오.",
    editions: [
      [276, 149, 114],
      [184, 125, 139],
      [267, 246, 225],
      [396, 107, 103],
    ],
    explain([base, a, b]) {
      const carries = [a, b].map((v) => {
        const small = (base % 10) + (v % 10);
        const mid =
          (Math.floor(base / 10) % 10) +
          (Math.floor(v / 10) % 10) +
          Number(small >= 10);
        return { small, mid };
      });
      const i = only(
        [0, 1].filter((i) => carries[i].small >= 10 && carries[i].mid >= 10),
      );
      return {
        answer: label(i) + ", " + ns([base + a, base + b]),
        steps: [
          step(
            list(carries.map((r) => r.small)),
            "소수점을 맞추어 쓰고 둘째 자리끼리 더하면 가와 나의 $0.01$ 개수는 순서대로 " +
              list(carries.map((r) => r.small)) +
              "이다. 이 수가 열 이상인 경우에만 $0.1$ 하나를 올린다.",
            "두 덧셈 중 하나에서 둘째 자리의 올림을 정확히 판단한다.",
            "각 덧셈의 둘째 자리를 $0.01$ 칸으로 세고 열 개씩 묶는다.",
            "둘째 자리의 숫자 하나만 보고 올림을 정한다.",
          ),
          step(
            list(carries.map((r) => r.mid)),
            "둘째 자리에서 올린 것이 있으면 보태어 첫째 자리의 $0.1$ 개수를 구한다. 가와 나에서 각각 " +
              list(carries.map((r) => r.mid)) +
              "개이다. 열 이상이면 다시 $1$ 하나를 올린다.",
            "첫째 자리에서 아래에서 올라온 값을 더해야 함을 설명한다.",
            "첫째 자리 합에 둘째 자리에서 생긴 $0.1$ 묶음을 실제로 더해 본다.",
            "첫째 자리끼리의 합만 보고 두 번째 올림을 결정한다.",
          ),
          step(
            add(base, [a, b][i]),
            "두 자리에서 올림이 모두 생기는 조각은 " +
              label(i) +
              "이다. 덧셈을 끝내면 가는 " +
              add(base, a) +
              ", 나는 " +
              add(base, b) +
              "이다.",
            "두 번 올림이 생기는 조각을 고르나 합 하나를 빠뜨린다.",
            "두 덧셈의 세로식에 위로 옮기는 묶음을 각각 표시한다.",
            "자연수 부분이 큰 조각을 무조건 두 번 올림이라고 판단한다.",
          ),
        ],
      };
    },
    solve([a, b, c]) {
      const pieces = [b, c];
      const pick = only(
        [0, 1].filter(
          (i) =>
            (a % 10) + (pieces[i] % 10) >= 10 &&
            (a % 100) + (pieces[i] % 100) >= 100,
        ),
      );
      return label(pick) + ", " + ns([a + b, a + c]);
    },
  }),
  family(6, {
    key: "ledger-unit-receipts",
    level: "하",
    title: "세 저울 기록에서 되살린 합계표",
    insight:
      "서로 다른 단위 표기를 모두 백분의 일 개수로 바꾸고 묶음과 낱개를 혼동한 합계표를 거른다.",
    prerequisites: [p.hundredth, p.zero, p.carryTenth],
    prompt:
      "가 묶음은 $0.01$짜리 $@$개와 같은 양이고, 나 묶음은 $@1$, 다 묶음은 $@2$이다. 합계표 한 장에는 $@2$, 다른 한 장에는 $@2$가 적혀 있다. 세 묶음을 한꺼번에 올려 재면 어느 값이 맞는지 구하고, 나의 양을 $0.01$ 개수로 읽어 계산한 까닭을 설명하시오.",
    editions: [
      [36, 12, 57, 105, 213],
      [48, 7, 82, 200, 137],
      [25, 16, 93, 134, 278],
      [67, 9, 74, 231, 150],
    ],
    explain([cents, tenths, third, a, b]) {
      const all = cents + 10 * tenths + third;
      return {
        answer: n(all),
        steps: [
          step(
            n(cents),
            "가의 " +
              math(cents) +
              "개는 $0.01$ 개수를 그대로 센 것이므로 양은 " +
              n(cents) +
              "이다. 다 역시 둘째 자리까지 쓰였으므로 $0.01$짜리 " +
              math(third) +
              "개와 같다.",
            "가나 다 중 하나를 $0.01$ 개수와 연결한다.",
            "자연수 부분부터 각 자리 값을 전부 $0.01$ 크기로 바꾸어 세어 본다.",
            "가의 개수를 소수 첫째 자리의 개수로 본다.",
          ),
          step(
            math(10 * tenths),
            "나의 기록은 소수 한 자리까지 쓰였다. 끝에 $0$을 붙여도 크기는 그대로이므로 " +
              n(10 * tenths) +
              "이고, $0.01$짜리 " +
              math(10 * tenths) +
              "개이다.",
            "나의 끝에 $0$을 붙여도 값이 같다는 점을 설명한다.",
            "나에 있는 $0.1$을 열 개의 $0.01$씩으로 바꾼다.",
            "끝자리를 맞추며 나의 양을 열 분의 일로 바꾼다.",
          ),
          step(
            n(all),
            "같은 크기의 단위로 센 개수를 더하면 " +
              math(cents + "+" + 10 * tenths + "+" + third + "=" + all) +
              "개이다. 따라서 " +
              n(a) +
              "와 " +
              n(b) +
              " 중 맞는 합계표는 " +
              n(all) +
              "이다.",
            "세 개수를 더하여 올바른 합계표를 고른다.",
            "세 소수의 소수점을 나란히 맞추고 같은 자리끼리 더한다.",
            "서로 다른 크기의 단위를 그대로 한데 더한다.",
          ),
        ],
      };
    },
    solve([a, b, c, u, v]) {
      return n(only([u, v].filter((x) => x === total([a, 10 * b, c]))));
    },
  }),
  family(6, {
    key: "four-box-weight-mix",
    level: "중",
    title: "전체 무게에 맞는 두 종류 상자의 수",
    insight:
      "고정된 상자 개수를 유지하면서 작은 상자를 큰 상자로 하나씩 바꿀 때 합이 어떻게 달라지는지 이용한다.",
    prerequisites: [p.addTenth, p.scale, p.pattern],
    prompt:
      "가 상자 하나의 무게는 $@2$, 나 상자 하나의 무게는 $@2$이다. 두 종류를 합쳐 상자를 모두 $@$개 골랐더니 전체 무게가 $@2$였다. 가와 나의 상자 수를 각각 구하고 다른 조합은 왜 안 되는지 설명하시오.",
    editions: [
      [124, 139, 4, 526],
      [137, 165, 5, 769],
      [113, 157, 4, 584],
      [178, 204, 5, 942],
    ],
    explain([a, b, count, goal]) {
      const increment = b - a;
      const nsB = (goal - a * count) / increment;
      const rows = range(0, count).map((k) => a * count + k * increment);
      return {
        answer: "가 " + math(count - nsB) + "개, 나 " + math(nsB) + "개",
        steps: [
          step(
            n(a * count),
            "두 종류의 무게를 $0.01$ 개수로 세면 각각 " +
              math(a) +
              "개와 " +
              math(b) +
              "개이다. 우선 전부 가로 담으면 " +
              math(a) +
              "개짜리를 " +
              math(count) +
              "번 더해 " +
              n(a * count) +
              "이다.",
            "두 종류를 같은 단위로 나타내거나 가만 담은 무게를 구한다.",
            "가 상자를 하나씩 더하며 모두 가인 기준 합을 만든다.",
            "상자 개수가 아니라 서로 다른 상자 종류의 수만큼 더한다.",
          ),
          step(
            math(increment),
            "가 하나를 나 하나로 바꾸면 상자 수는 같고 $0.01$ 단위의 개수만 " +
              math(increment) +
              "개 늘어난다. 따라서 나가 없는 경우부터 하나씩 늘린 합은 " +
              ns(rows) +
              "이다.",
            "상자 하나를 바꿀 때 바뀌는 무게를 같은 소수 단위로 구한다.",
            "나를 하나씩 더 놓고 대신 가를 하나씩 치우며 각 합을 직접 구한다.",
            "가를 빼지 않고 나 상자를 하나씩 덧붙인다.",
          ),
          step(
            n(goal),
            "합이 " +
              n(goal) +
              "이 되는 것은 나로 " +
              math(nsB) +
              "개 바꾼 때 한 번뿐이다. 그러므로 가 상자는 " +
              math(count - nsB) +
              "개, 나 상자는 " +
              math(nsB) +
              "개이고, 총 상자 수와 전체 무게를 함께 만족한다.",
            "목표에 해당하는 나 상자 수를 고른다.",
            "정한 두 종류의 개수로 총 상자 수와 전체 무게를 다시 확인한다.",
            "총 무게가 가까운 앞뒤 조합까지 답에 넣는다.",
          ),
        ],
      };
    },
    solve([a, b, count, goal]) {
      const k = only(
        range(0, count).filter(
          (x) =>
            total([...Array(count - x).fill(a), ...Array(x).fill(b)]) === goal,
        ),
      );
      return "가 " + math(count - k) + "개, 나 " + math(k) + "개";
    },
  }),
  family(6, {
    key: "mailroom-entry-restore",
    level: "중",
    title: "늦게 찍힌 두 송장의 원래 순서",
    insight:
      "같은 기준값에 서로 다른 추가량이 포함된 기록을 확인하여 두 차례의 복원 순서를 추론한다.",
    prerequisites: [p.zero, p.addTenth, p.pattern],
    prompt:
      "보관대의 처음 무게는 $@2$이다. 무게 $@2$, $@2$, $@2$인 물건 중 서로 다른 두 물건을 한 번에 하나씩 추가하였다. 두 번의 추가 직후 합계표는 시간 순서대로 $@2$, $@2$이다. 먼저 넣은 물건과 나중에 넣은 물건의 무게를 순서대로 구하고, 남은 물건이 기록에 들어 있지 않은 까닭을 설명하시오.",
    editions: [
      [284, 137, 216, 351, 500, 637],
      [369, 118, 231, 347, 487, 834],
      [473, 129, 218, 347, 820, 1038],
      [256, 134, 209, 350, 390, 599],
    ],
    explain([base, a, b, c, first, last]) {
      const bank = [a, b, c];
      const x = only(bank.filter((v) => base + v === first));
      const y = only(bank.filter((v) => v !== x && first + v === last));
      const z = only(bank.filter((v) => v !== x && v !== y));
      return {
        answer: ns([x, y]),
        steps: [
          step(
            n(first),
            "첫 합계표에는 처음 양과 물건 하나만 들어 있다. 후보별 합은 " +
              bank.map((v) => add(base, v)).join(", ") +
              "이다. 첫 기록 " +
              n(first) +
              "에 맞는 물건은 " +
              n(x) +
              "이다.",
            "첫 합계가 처음 양과 물건 하나의 합임을 읽는다.",
            "각 후보에서 처음 합에 맞는 소수점의 끝 두 자리를 먼저 비교한다.",
            "세 물건을 모두 처음 양에 더한다.",
          ),
          step(
            n(last),
            "첫 물건은 다시 넣을 수 없다. 남은 두 선택을 첫 합계에 각각 더하면 " +
              bank
                .filter((v) => v !== x)
                .map((v) => add(first, v))
                .join(", ") +
              "이다. 마지막 기록 " +
              n(last) +
              "을 만드는 물건은 " +
              n(y) +
              "이다.",
            "두 번째 계산에서 출발량으로 첫 합계를 사용한다.",
            "두 번째 합의 소수점을 맞춘 뒤 두 후보를 순서대로 검산한다.",
            "두 번째 물건도 처음 양에만 더한다.",
          ),
          step(
            ns([x, y]),
            "따라서 넣은 순서는 " +
              ns([x, y]) +
              "이다. " +
              n(z) +
              "는 첫 합을 만들지도 못하고 정해진 첫 합에 더해도 마지막 기록이 되지 않으므로 남은 물건이다.",
            "두 물건의 기록 순서를 맞게 쓴다.",
            "두 합계표에 각각 어떤 물건이 포함되었는지 적어 확인한다.",
            "마지막 합만 맞으면 넣은 순서를 거꾸로 적어도 된다고 본다.",
          ),
        ],
      };
    },
    solve([base, a, b, c, first, last]) {
      const all = [a, b, c];
      return ns(
        only(
          all.flatMap((x) =>
            all
              .filter(
                (y) => x !== y && base + x + y === last && base + x === first,
              )
              .map((y) => [x, y]),
          ),
        ),
      );
    },
  }),
  family(6, {
    key: "small-order-surcharge",
    level: "상",
    title: "소계에 따라 달라지는 포장비",
    insight:
      "조합별 소계를 구한 뒤 불연속적으로 붙는 비용을 적용하고 실제 예산으로 최댓값을 판단한다.",
    prerequisites: [p.compare, p.zero, p.carryTenth],
    prompt:
      "종이는 $@2$ 또는 $@2$, 띠는 $@2$ 또는 $@2$인 것을 하나씩 고른다. 종이와 띠의 소계가 $@2$ 미만이면 포장비 $@2$가 더 붙고, 그 이상이면 포장비는 없다. 예산 $@2$ 안에서 실제 지불액이 가장 크도록 두 물건을 고르려 한다. 종이와 띠의 값을 순서대로 쓰고 실제 지불액을 구하시오.",
    editions: [
      [118, 156, 137, 169, 300, 60, 326],
      [125, 164, 133, 171, 300, 72, 334],
      [146, 187, 158, 192, 335, 68, 377],
      [123, 167, 182, 203, 345, 73, 373],
    ],
    explain([a, b, c, e, threshold, fee, cap]) {
      const rows = [
        [a, c],
        [a, e],
        [b, c],
        [b, e],
      ].map(([x, y]) => ({
        x,
        y,
        sub: x + y,
        cost: x + y + (x + y < threshold ? fee : 0),
      }));
      const valid = rows.filter((r) => r.cost <= cap);
      const r = only(
        valid.filter((r) => r.cost === Math.max(...valid.map((r) => r.cost))),
      );
      return {
        answer: ns([r.x, r.y]) + ", 실제 " + n(r.cost),
        steps: [
          step(
            add(a, c),
            "종이 두 선택 각각에 띠 두 선택을 붙인다. 소계는 각각 " +
              rows.map((r) => add(r.x, r.y)).join(", ") +
              "이다. 다른 물건 조합은 없다.",
            "한 종이에 붙일 수 있는 띠 두 가지를 빠짐없이 적는다.",
            "종이를 줄로, 띠를 칸으로 놓아 소계를 비교한다.",
            "두 가지 종이나 두 가지 띠만 골라 더한다.",
          ),
          step(
            n(threshold),
            "소계가 " +
              n(threshold) +
              "보다 작을 때에만 포장비가 붙는다. " +
              rows
                .map(
                  (r) =>
                    n(r.sub) +
                    "의 실제 지불액은 " +
                    (r.sub < threshold ? add(r.sub, fee) : n(r.cost)) +
                    "이다.",
                )
                .join(" "),
            "소계 조건을 보고 적어도 한 지불액을 맞게 구한다.",
            "먼저 소계가 경계 미만인 줄을 표시해 그 줄에만 포장비를 더한다.",
            "모든 소계에 포장비를 붙인다.",
          ),
          step(
            n(r.cost),
            "예산 " +
              n(cap) +
              " 이하인 실제 지불액은 " +
              ns(valid.map((r) => r.cost)) +
              "이다. 그중 가장 큰 값은 " +
              n(r.cost) +
              "이므로 종이와 띠는 " +
              ns([r.x, r.y]) +
              "로 정한다.",
            "예산을 지킨 지불액 중 큰 것을 고른다.",
            "실제 지불액이 큰 순서대로 놓고 예산 이하의 첫 값을 고른다.",
            "실제 지불액 대신 소계만 예산과 비교한다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, threshold, fee, cap]) {
      let best = -1;
      let candidates: number[][] = [];
      for (const x of [a, b])
        for (const y of [c, e]) {
          const payable = x + y + (x + y < threshold ? fee : 0);
          if (payable > cap || payable < best) continue;
          if (payable > best) candidates = [];
          best = payable;
          candidates.push([x, y]);
        }
      return ns(only(candidates)) + ", 실제 " + n(best);
    },
  }),
  family(6, {
    key: "heaviest-equal-pair-orders",
    level: "상",
    title: "서로 다른 두 짝을 같은 무게로 맞추기",
    insight:
      "두 진열 줄의 합을 교차 계산하고 반복된 합 중 최대를 찾아 한 물건을 두 번 사용하지 않았는지 확인한다.",
    prerequisites: [p.compare, p.fixedSum, p.pattern],
    prompt:
      "왼쪽 선반의 물건은 $@2$, $@2$, $@2$이고, 오른쪽 선반의 물건은 $@2$, $@2$, $@2$이다. 한 상자에 왼쪽과 오른쪽에서 하나씩 골라 넣는다. 같은 물건을 다시 쓰지 않고 같은 무게의 상자 두 개를 만들 때 한 상자의 무게가 가장 크도록 하려 한다. 그 무게와 각 상자에 들어가는 왼쪽, 오른쪽 물건의 짝을 구하시오.",
    editions: [
      [126, 147, 168, 227, 248, 259],
      [139, 164, 189, 213, 222, 247],
      [156, 174, 200, 194, 212, 238],
      [165, 182, 210, 207, 224, 252],
    ],
    explain([a, b, c, e, f, g]) {
      const sets = [a, b, c].map((x) =>
        [e, f, g].map((y) => ({ x, y, sum: x + y })),
      );
      const all = sets.flat();
      const shared = [
        ...new Set(
          all
            .filter((r) =>
              all.some((s) => s.sum === r.sum && s.x !== r.x && s.y !== r.y),
            )
            .map((r) => r.sum),
        ),
      ].sort((x, y) => x - y);
      const best = shared.at(-1)!;
      const chosen = all.filter((r) => r.sum === best);
      const pairs = chosen
        .map((r) => math("(" + [d(r.x), d(r.y)].join(", ") + ")"))
        .join(", ");
      return {
        answer: n(best) + ", " + pairs,
        steps: [
          step(
            add(a, e),
            sets
              .map(
                (row) =>
                  "왼쪽 물건이 " +
                  n(row[0].x) +
                  "일 때 오른쪽 물건을 순서대로 넣은 합은 " +
                  row.map((r) => add(r.x, r.y)).join(", ") +
                  "이다.",
              )
              .join(" "),
            "왼쪽 물건 하나에 오른쪽 물건을 모두 짝지어 합을 구한다.",
            "선반 하나를 기준으로 세 줄을 만들고 상대 선반의 물건을 순서대로 더한다.",
            "왼쪽끼리 또는 오른쪽끼리 골라 합을 구한다.",
          ),
          step(
            ns(shared),
            "두 선반의 각 무게는 서로 다르다. 같은 왼쪽 물건을 쓰고 오른쪽 물건을 바꾸면 합이 같을 수 없고, 같은 오른쪽 물건을 써도 마찬가지이다. 따라서 반복된 합은 서로 다른 물건으로 만들 수 있다. 두 번 이상 나타난 합은 " +
              ns(shared) +
              "이다.",
            "반복되는 합을 하나 찾고 쓰는 물건이 서로 다른지 확인한다.",
            "각 합을 작은 것부터 정리하여 같은 합이 있는 줄끼리 묶는다.",
            "큰 합이라도 한 번만 나타난 값을 공통 합으로 고른다.",
          ),
          step(
            pairs,
            "그중 가장 큰 합은 " +
              n(best) +
              "이고 그 합을 만드는 왼쪽, 오른쪽 짝은 " +
              pairs +
              "이다. 두 상자에 같은 물건이 쓰이지 않았다.",
            "반복된 합 중 최댓값을 바르게 고른다.",
            "이미 고른 한 상자에 쓰지 않은 물건들로 같은 합을 만드는 상자를 확인한다.",
            "최대 공통 합을 만드는 짝을 하나만 제시한다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, f, g]) {
      const left = [a, b, c];
      const right: readonly number[] = [e, f, g];
      const best = range(a + e, c + g)
        .reverse()
        .find((v) => left.filter((x) => right.includes(v - x)).length >= 2)!;
      return (
        n(best) +
        ", " +
        left
          .filter((x) => right.includes(best - x))
          .map((x) => math("(" + d(x) + ", " + d(best - x) + ")"))
          .join(", ")
      );
    },
  }),
];
