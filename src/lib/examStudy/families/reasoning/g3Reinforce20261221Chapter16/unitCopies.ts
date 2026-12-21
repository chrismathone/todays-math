import {
  add,
  div,
  family,
  F,
  fraction,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

export const unitCopies = [
  family({
    key: "remove-gaps-from-painted-band",
    lesson: 3,
    difficulty: "심화하",
    title: "띠의 안쪽과 양 끝 칸",
    insight:
      "가운데에 반복된 단위 조각과 고정된 양 끝을 구분해 칠한 부분을 구성한다.",
    prerequisites: [p.denom, p.groups],
    prompt: F`폭이 같은 띠를 똑같은 칸으로 나누었습니다. 한 칸은 띠 전체의 $\frac{1}{@}$입니다. 띠의 양 끝 두 칸을 먼저 칠했습니다. 가운데에는 칠한 두 칸과 빈 한 칸으로 된 모양을 빈틈없이 $@$번 이어 그렸고 그 밖에 다른 칸은 없습니다. 칠한 부분이 한 칸의 몇 개분인지 구하고 띠 전체에 대한 분수로 쓰고 이유를 설명하세요.`,
    editions: [
      [8, 2],
      [11, 3],
      [14, 4],
      [17, 5],
    ],
    answer: ([m, d]) => `${n(m)}개분, ${fraction(m, d)}`,
    explain([d, repeats]) {
      const m = 2 * repeats + 2;
      return [
        [m, d],
        mark(
          `띠 전체의 ${fraction(1, d)}이 한 칸이므로 크기가 같은 이 칸 ${n(d)}개가 전체이다. 빈칸도 전체에는 들어간다.`,
          "한 칸이 가리키는 단위를 읽었다.",
          "전체에 필요한 한 칸의 수는 분모로 확인할 수 있다.",
          "칠한 칸만 모아 띠 전체라고 보았다.",
        ),
        mark(
          `가운데 모양 하나마다 칠한 두 칸을 센다. 반복된 곳의 칠한 칸은 ${mul(2, repeats)}개이고 양 끝의 두 칸을 더하면 ${add(2 * repeats, 2)}개이다.`,
          "가운데 모양 하나의 칠한 부분을 바르게 셌다.",
          "가운데 빈칸이 반복마다 하나임을 이용해 전체에서 빼도 된다.",
          "가운데 빈칸도 칠한 칸에 포함했다.",
        ),
        mark(
          `칠한 부분은 ${fraction(1, d)}이 ${n(m)}개 모인 크기다. 따라서 분자는 ${n(m)}이고 칠한 부분은 ${fraction(m, d)}이다.`,
          "칠한 부분이 한 칸의 몇 개분인지 썼다.",
          "각 칠한 칸에 같은 단위분수를 대응시켜 세어도 된다.",
          "반복 횟수를 분자로 썼다.",
        ),
      ];
    },
    solve([d, repeats]) {
      const band = [
        true,
        ...range(1, repeats).flatMap(() => [true, true, false]),
        true,
      ];
      const m = band.filter(Boolean).length;
      return [
        [m, d],
        [
          [fraction(1, band.length)],
          [add(m - 2, 2)],
          [fraction(m, band.length)],
        ],
      ];
    },
  }),
  family({
    key: "split-the-colored-remainder",
    lesson: 3,
    difficulty: "심화하",
    title: "빠진 조각을 빼고 둘로 나누기",
    insight:
      "분자를 단위 조각 수로 읽고 빼 둔 조각을 제외한 다음 남은 색 조각을 두 색으로 등분한다.",
    prerequisites: [p.numer, p.divide],
    prompt: F`한 판을 똑같은 조각으로 나눴습니다. 칠한 조각을 모은 크기는 판 전체의 $\frac{@}{@}$입니다. 그중 칠한 조각 $@$개는 견본으로 따로 둡니다. 나머지 칠한 조각은 모아 두 뭉치로 똑같이 나누고 한 뭉치만 전시합니다. 전시하는 부분이 처음 판 전체의 얼마인지 분수로 쓰고, 그 부분이 단위 조각 몇 개분인지 설명하세요.`,
    editions: [
      [8, 11, 2],
      [9, 12, 5],
      [10, 13, 2],
      [12, 15, 2],
    ],
    answer: ([m, d]) => `${fraction(m, d)}, ${n(m)}개분`,
    explain([painted, d, sample]) {
      const m = (painted - sample) / 2;
      return [
        [m, d],
        mark(
          `한 조각은 처음 판의 ${fraction(1, d)}이다. 칠한 부분의 분자가 ${n(painted)}이므로 칠한 조각은 이 단위가 ${n(painted)}개 모인 것이다.`,
          "분자를 조각 수로 읽었다.",
          "판의 빈자리와 칠한 자리를 그려 표시할 수 있다.",
          "분모를 칠한 조각 수로 읽었다.",
        ),
        mark(
          `견본을 따로 두면 칠한 조각이 ${sub(painted, sample)}개 남고, 두 뭉치로 똑같이 나누면 전시할 한 뭉치에 ${div(painted - sample, 2)}개가 들어간다.`,
          "견본을 뺀 뒤 나누는 순서를 맞추었다.",
          "남은 칠한 조각을 두 뭉치에 번갈아 한 개씩 놓을 수 있다.",
          "견본을 빼기 전에 두 뭉치로 나누었다.",
        ),
        mark(
          `한 뭉치는 ${fraction(1, d)}이 ${n(m)}개 모인 크기이다. 처음 판을 기준으로 하므로 분모를 그대로 ${n(d)}로 두어 ${fraction(m, d)}이다.`,
          "전시할 단위 조각 수를 정확히 썼다.",
          "처음 판에 전시 조각만 다시 놓고 분수를 쓸 수 있다.",
          "견본을 뺀 뒤의 조각 수를 분모로 삼았다.",
        ),
      ];
    },
    solve([painted, d, sample]) {
      const m = only(range(1, d).filter((x) => x + x + sample === painted));
      return [
        [m, d],
        [[fraction(1, d)], [div(m * 2, 2)], [fraction(m, d)]],
      ];
    },
  }),
  family({
    key: "qualify-complete-pattern-bundles",
    lesson: 3,
    difficulty: "심화중",
    title: "두 색이 든 완성 무늬",
    insight:
      "필요한 단위 조각 수를 두 색별로 읽고 서로 다른 재고 한계를 비교해 완성 수를 정한다.",
    prerequisites: [p.numer, p.quotient],
    prompt: F`모든 무늬판은 같은 크기이며 한 판을 똑같이 $@$조각으로 나눕니다. 한 판에는 하늘색을 $\frac{@}{@}$만큼, 나머지를 은색으로 붙입니다. 한 조각 크기의 하늘색 종이가 $@$개, 은색 종이가 $@$개 있습니다. 완성할 수 있는 판의 최대 수와 그때 남는 하늘색·은색 조각 수를 차례로 쓰고 이유를 설명하세요.`,
    editions: [
      [8, 3, 8, 15, 18],
      [7, 4, 7, 10, 17],
      [9, 5, 9, 22, 30],
      [6, 2, 6, 14, 23],
    ],
    answer: ([plates, blue, silver]) =>
      `${n(plates)}판, ${n(blue)}개, ${n(silver)}개`,
    explain([d, m, , blue, silver]) {
      const s = d - m;
      const blueLimit = Math.floor(blue / m);
      const silverLimit = Math.floor(silver / s);
      const count = Math.min(blueLimit, silverLimit);
      return [
        [count, blue - count * m, silver - count * s],
        mark(
          `한 판 전체는 ${fraction(d, d)}로, 단위 조각이 ${n(d)}개 모인 크기이다. 하늘색은 단위 조각 ${n(m)}개로 이루어져 있으므로 은색은 ${sub(d, m)}개씩 필요하다.`,
          "하늘색 조각 수를 분자로 읽었다.",
          "온전한 한 판에 필요한 단위 조각을 먼저 늘어놓을 수 있다.",
          "분모를 하늘색 조각 수로 읽었다.",
        ),
        mark(
          `하늘색으로 ${n(blueLimit)}판을 채우면 ${mul(m, blueLimit)}개를 써서 ${sub(blue, m * blueLimit)}개가 남는다. 은색으로 ${n(silverLimit)}판을 채우면 ${mul(s, silverLimit)}개를 써서 ${sub(silver, s * silverLimit)}개가 남는다. 각 색에 남은 조각은 그 색으로 한 판을 더 채우기에 부족하므로 완성판은 두 한계 중 작은 ${n(count)}판까지이다.`,
          "한 색의 재고만으로 가능한 판 수를 확인했다.",
          "두 재고에서 한 판에 필요한 양을 동시에 덜어 보는 방법도 된다.",
          "두 한계 중 더 큰 판 수를 완성할 수 있다고 보았다.",
        ),
        mark(
          `완성한 ${n(count)}판에 하늘색은 ${mul(m, count)}개, 은색은 ${mul(s, count)}개를 쓴다. 남는 조각은 하늘색 ${sub(blue, m * count)}개와 은색 ${sub(silver, s * count)}개이다.`,
          "남는 한 색의 조각 수를 정확히 구했다.",
          "두 색에서 판마다 필요한 수를 빼서 마지막 재고를 읽어도 된다.",
          "완성판이 아닌 색별 최대 판 수로 재고를 각각 뺐다.",
        ),
      ];
    },
    solve([d, m, denominator, blue, silver]) {
      if (d !== denominator) throw Error("판의 조각 수가 분모와 다릅니다.");
      let count = 0;
      while (blue >= (count + 1) * m && silver >= (count + 1) * (d - m))
        count++;
      return [
        [count, blue - count * m, silver - count * (d - m)],
        [
          [fraction(d, d)],
          [n(count)],
          [sub(blue, count * m), sub(silver, count * (d - m))],
        ],
      ];
    },
  }),
  family({
    key: "whole-scenes-from-packet-counts",
    lesson: 3,
    difficulty: "심화중",
    title: "온전한 한 판에 넣을 꾸러미",
    insight:
      "두 크기의 꾸러미를 한 조각 단위로 풀이하고 꾸러미 수가 정해진 상태에서 정확히 전체를 채운다.",
    prerequisites: [p.denom, p.groups],
    prompt: F`한 그림판을 똑같이 $@$조각으로 나눕니다. 작은 꾸러미를 열면 전체의 $\frac{@}{@}$만큼, 큰 꾸러미를 열면 전체의 $\frac{@}{@}$만큼이 들어 있습니다. 두 종류는 넉넉합니다. 꾸러미를 모두 $@$개 골라 그 안의 조각을 남기거나 겹치지 않고 한 판을 채웁니다. 작은 꾸러미와 큰 꾸러미의 수를 각각 구하고 다른 답이 없는 이유를 설명하세요.`,
    editions: [
      [12, 2, 12, 4, 12, 5],
      [15, 2, 15, 5, 15, 6],
      [17, 3, 17, 4, 17, 5],
      [18, 2, 18, 5, 18, 6],
    ],
    answer: list,
    explain([d, a, , b, , count]) {
      const big = (d - a * count) / (b - a);
      const small = count - big;
      return [
        [small, big],
        mark(
          `한 판 전체는 ${fraction(d, d)}이므로 크기가 같은 단위 조각 ${n(d)}개가 필요하다. 작은 꾸러미는 이 조각 ${n(a)}개, 큰 꾸러미는 ${n(b)}개를 담는다.`,
          "전체에 필요한 단위 조각 수를 확인했다.",
          "꾸러미마다 조각 수를 분자로 읽어 표에 적어도 된다.",
          "꾸러미 하나를 온전한 한 판으로 보았다.",
        ),
        mark(
          `처음에 모두 작은 꾸러미로 두면 ${mul(a, count)}개라서 ${sub(d, a * count)}개 부족하다. 한 꾸러미를 큰 것으로 바꿀 때마다 ${sub(b, a)}개가 늘어난다.`,
          "작은 꾸러미로만 두었을 때 조각을 정확히 셌다.",
          "작은 꾸러미 하나를 뺀 자리에 큰 것을 넣은 차이를 셀 수 있다.",
          "큰 것으로 바꿀 때 작은 꾸러미의 조각을 빼지 않았다.",
        ),
        mark(
          `부족분을 채우려면 ${div(d - a * count, b - a)}번 바꾸어야 한다. 따라서 작은 꾸러미는 ${sub(count, big)}개, 큰 꾸러미는 ${n(big)}개이다. 두 종류에서 꺼내는 조각은 각각 ${mul(a, small)}개와 ${mul(b, big)}개이고 ${add(a * small, b * big)}개가 되어 한 판이다. 한 번 바꿀 때 증가량이 일정하므로 다른 답은 없다.`,
          "꾸러미 한 종류의 수를 정확히 구했다.",
          "큰 꾸러미 수별로 조각 수가 어떻게 늘어나는지 표로 검사할 수 있다.",
          "꾸러미 개수와 조각 개수를 서로 바꾸어 해석했다.",
        ),
      ];
    },
    solve([d, a, da, b, db, count]) {
      if (d !== da || d !== db)
        throw Error("같은 그림판을 기준으로 해야 합니다.");
      const small = only(
        range(0, count).filter((x) => x * a + (count - x) * b === d),
      );
      const big = count - small;
      return [
        [small, big],
        [
          [fraction(d, d)],
          [sub(d, a * count), sub(b, a)],
          [mul(a, small), mul(b, big)],
        ],
      ];
    },
  }),
  family({
    key: "reuse-unit-pieces-across-two-rehearsals",
    lesson: 3,
    difficulty: "심화상",
    title: "회수 조각을 다시 쓰는 두 연습",
    insight:
      "먼저 쓰는 양과 회수 후 다시 건네야 할 양을 함께 제한하고, 두 작업 순서의 시작 재고 최솟값을 비교한다.",
    prerequisites: [p.numer, p.denom, p.subtract],
    prompt: F`판 하나를 같은 크기로 $@$조각으로 나눕니다. 가 연습에는 한 판의 $\frac{@}{@}$만큼의 조각을 건네고 끝나면 그중 $@$조각을 돌려받습니다. 나 연습에는 한 판의 $\frac{@}{@}$만큼을 건네고 끝나면 그중 $@$조각을 돌려받습니다. 한 연습을 끝낸 후에만 다음 연습을 시작합니다. 처음에 준비할 조각을 가장 적게 하려면 어느 연습부터 해야 하는지와 처음 준비할 조각 수 및 이를 한 판에 대한 분수로 나타낸 값을 구하고 이유를 설명하세요.`,
    editions: [
      [12, 7, 12, 4, 5, 12, 2],
      [13, 5, 13, 1, 8, 13, 6],
      [14, 6, 14, 2, 8, 14, 4],
      [15, 9, 15, 7, 6, 15, 2],
    ],
    answer: ([order, count, d]) =>
      `${order === 1 ? "가" : "나"}부터, ${n(count)}조각, ${fraction(count, d)}`,
    explain([d, a, , backA, b, , backB]) {
      const fromA = Math.max(a, a - backA + b);
      const fromB = Math.max(b, b - backB + a);
      const order = fromA < fromB ? 1 : 2;
      const count = Math.min(fromA, fromB);
      return [
        [order, count, d],
        mark(
          `한 조각은 판의 ${fraction(1, d)}이다. 가는 이 조각을 ${n(a)}개, 나는 ${n(b)}개 쓴다. 가를 끝내면 ${sub(a, backA)}개를 돌려받지 못하고, 나를 끝내면 ${sub(b, backB)}개를 돌려받지 못한다.`,
          "두 연습 중 하나에 필요한 단위 조각 수를 읽었다.",
          "건넨 조각을 돌려준 조각과 돌려주지 않은 조각으로 나누어 세어도 된다.",
          "분모를 연습에서 건네는 조각 수로 읽었다.",
        ),
        mark(
          `가를 먼저 하면 처음에 가에 줄 ${n(a)}개가 있어야 한다. 나를 시작할 때에는 돌아오지 않는 조각까지 생각하여 처음에 ${add(a - backA, b)}개가 필요하다. 두 조건을 함께 만족하려면 최소 ${n(fromA)}개가 필요하다. 나를 먼저 하면 처음 조건은 ${n(b)}개, 다음 조건은 ${add(b - backB, a)}개이므로 최소 ${n(fromB)}개이다.`,
          "한 순서에서 두 시점의 조건을 비교했다.",
          "준비량을 하나씩 늘려 두 번 연달아 진행할 수 있는 첫 수를 찾을 수 있다.",
          "두 번째 연습 뒤에 돌려받을 조각을 두 번째 시작 전에 쓸 수 있다고 했다.",
        ),
        mark(
          `두 시작량을 비교하면 ${order === 1 ? "가" : "나"}부터 할 때 ${n(count)}개로 더 적다. 이 수는 먼저 줄 양을 채우고 회수한 뒤 두 번째에 줄 양도 채운다. 한 조각이 ${fraction(1, d)}이므로 처음 준비할 부분은 ${fraction(count, d)}이다.`,
          "먼저 할 작업과 최소 조각 수 중 하나를 바르게 구했다.",
          "선택한 순서에서 조각을 건네고 돌려받아 실제 재고를 확인해도 된다.",
          "회수를 고려하지 않고 두 연습의 필요량을 더했다.",
        ),
      ];
    },
    solve([d, a, da, backA, b, db, backB]) {
      if (d !== da || d !== db) throw Error("같은 판을 기준으로 해야 합니다.");
      const choices = [
        [a, backA, b],
        [b, backB, a],
      ];
      const counts = choices.map(([required, returned, next]) =>
        range(0, d).find(
          (initial) =>
            initial >= required && initial - required + returned >= next,
        ),
      );
      const best = Math.min(...counts.map((x) => x ?? Infinity));
      const order = only([1, 2].filter((i) => counts[i - 1] === best));
      return [
        [order, best, d],
        [
          [fraction(1, d), sub(a, backA), sub(b, backB)],
          [add(a - backA, b), add(b - backB, a)],
          [fraction(best, d)],
        ],
      ];
    },
  }),
  family({
    key: "which-template-uses-the-reclaimed-units",
    lesson: 3,
    difficulty: "심화상",
    title: "회수한 조각으로 복원한 작업",
    insight:
      "두 설계의 사용량을 별도로 복원해 각각 덜어 낸 조각 및 남은 조각의 기록과 맞춰 본다.",
    prerequisites: [p.numer, p.subtract, p.groups],
    prompt: F`같은 크기의 판을 각각 똑같이 $@$조각으로 나눌 수 있습니다. 가 작업은 판의 $\frac{@}{@}$만큼을 채운 판 $@$개를 만들었고, 나 작업은 판의 $\frac{@}{@}$만큼을 채운 판 $@$개를 만들었습니다. 둘 중 한 작업의 판을 전부 해체해 그 안의 조각을 회수했습니다. 그중 $@$개는 손상되어 버렸고, 쓸 수 있는 조각으로 온전한 판 하나를 만들었더니 $@$개가 남았습니다. 어느 작업을 해체했는지와 처음 회수한 조각 수를 구하고 다른 작업이 안 되는 이유를 설명하세요.`,
    editions: [
      [9, 4, 9, 4, 5, 9, 3, 3, 4],
      [10, 4, 10, 4, 6, 10, 3, 5, 3],
      [11, 7, 11, 3, 5, 11, 4, 4, 6],
      [12, 7, 12, 3, 5, 12, 5, 6, 7],
    ],
    answer: ([which, total]) =>
      `${which === 1 ? "가" : "나"} 작업, ${n(total)}개`,
    explain([d, a, , ac, b, , bc, damaged, left]) {
      const needs = d + damaged + left;
      const which = a * ac === needs ? 1 : 2;
      return [
        [which, needs],
        mark(
          `처음 회수한 조각에는 버린 것과 새 판에 쓴 것과 끝에 남은 것이 모두 들어 있다. 온전한 한 판은 ${fraction(d, d)}이어서 ${n(d)}조각이 필요하다.`,
          "끝에 남은 조각과 새 판에 쓴 조각을 구별했다.",
          "회수한 조각을 세 종류로 구분할 수 있다.",
          "나중에 버린 조각을 처음 회수한 수에서 제외했다.",
        ),
        mark(
          `따라서 처음 회수량은 ${add(d, damaged, left)}개이다. 각 작업의 기록에서 분자는 한 판에 채운 단위 조각 수이므로 가 작업은 ${mul(a, ac)}개, 나 작업은 ${mul(b, bc)}개를 사용했다.`,
          "처음 회수량 또는 두 작업의 사용량 중 하나를 바르게 구했다.",
          "두 작업의 사용량에서 버린 것과 온전한 한 판분을 빼어 남는 수를 확인해도 된다.",
          "판의 수와 각 판의 단위 조각 수를 더했다.",
        ),
        mark(
          `두 작업 중 ${which === 1 ? "가" : "나"} 작업의 사용량만 ${n(needs)}개와 같다. 다른 작업의 ${n(which === 1 ? b * bc : a * ac)}개는 처음 회수한 수와 다르므로 답은 ${which === 1 ? "가" : "나"} 작업, ${n(needs)}개이다.`,
          "두 후보 중 회수량과 일치하는 작업을 찾아냈다.",
          "수량이 맞는 작업을 다시 해체하는 순서로 검산해도 된다.",
          "판 개수가 더 많은 작업이라고만 판단했다.",
        ),
      ];
    },
    solve([d, a, ad, ac, b, bd, bc, broken, left]) {
      if (d !== ad || d !== bd)
        throw Error("판마다 같은 단위 조각이어야 합니다.");
      const candidates = [a * ac, b * bc];
      const which = only(
        range(1, 2).filter((i) => candidates[i - 1] - broken - d === left),
      );
      return [
        [which, candidates[which - 1]],
        [
          [fraction(d, d)],
          [mul(a, ac), mul(b, bc)],
          [n(candidates[which - 1])],
        ],
      ];
    },
  }),
];
