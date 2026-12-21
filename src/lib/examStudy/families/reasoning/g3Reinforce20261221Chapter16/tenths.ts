import {
  add,
  decimal,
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

export const tenths = [
  family({
    key: "decimal-length-from-shifted-ruler",
    lesson: 6,
    difficulty: "심화하",
    title: "영에서 시작하지 않은 자의 기록",
    insight:
      "두 눈금의 차를 실제 길이로 읽고 밀리미터를 일 센티미터 묶음과 십분의 일 센티미터로 나눈다.",
    prerequisites: [p.mm, p.subtract],
    prompt: F`자의 $@\,\mathrm{mm}$ 눈금에 끈의 왼쪽 끝, $@\,\mathrm{mm}$ 눈금에 오른쪽 끝을 맞추었습니다. 끈의 길이를 센티미터 단위의 소수 한 자리 수로 쓰려고 합니다. 실제 길이가 몇 밀리미터이고, 센티미터 단위 소수로 어떻게 적는지 이유를 설명하세요.`,
    editions: [
      [4, 17],
      [9, 27],
      [13, 39],
      [18, 50],
    ],
    answer: ([mm]) => `${n(mm)}밀리미터, ${decimal(mm)}센티미터`,
    explain([start, end]) {
      const len = end - start;
      const full = Math.floor(len / 10);
      const rest = len % 10;
      return [
        [len],
        mark(
          `끈은 영 눈금에서 시작하지 않는다. 끈이 덮는 길이는 두 끝 눈금의 차인 ${sub(end, start)}밀리미터이다.`,
          "오른쪽 눈금에서 왼쪽 눈금을 빼야 함을 알았다.",
          "왼쪽 끝에서 오른쪽 끝까지 한 밀리미터 눈금을 직접 셀 수 있다.",
          "오른쪽 끝 눈금을 곧 끈 길이로 읽었다.",
        ),
        mark(
          `밀리미터 열 개분이 일 센티미터이므로 일 밀리미터는 ${fraction(1, 10)}센티미터이고 ${decimal(1)}센티미터이다. ${n(len)}밀리미터에는 ${mul(full, 10)}밀리미터의 온전한 묶음과 ${sub(len, full * 10)}밀리미터가 들어 있다.`,
          "밀리미터 열 개분이 한 센티미터임을 밝혔다.",
          "작은 눈금 열 칸씩을 묶고 남은 칸을 세어도 된다.",
          "일 밀리미터를 일 센티미터로 보았다.",
        ),
        mark(
          `소수점 왼쪽에 온전한 센티미터 수 ${n(full)}, 오른쪽에 밀리미터 낱개 수 ${n(rest)}를 쓰므로 길이는 ${decimal(len)}센티미터이다.`,
          "소수점 한쪽의 숫자를 바르게 골랐다.",
          "영 점 일 센티미터가 몇 개 모였는지로 소수를 확인해도 된다.",
          "두 자리 밀리미터 수 전체를 소수점 오른쪽에 넣었다.",
        ),
      ];
    },
    solve([start, end]) {
      const len = range(start + 1, end).length;
      return [
        [len],
        [
          [sub(end, start)],
          [fraction(1, 10), sub(len, len - (len % 10))],
          [decimal(len)],
        ],
      ];
    },
  }),
  family({
    key: "read-after-returning-whole-bundles",
    lesson: 6,
    difficulty: "심화하",
    title: "돌려놓은 묶음과 남은 양의 소수",
    insight:
      "두 종류의 반납량을 같은 단위로 읽은 뒤 남은 낱개를 다시 열 개씩 묶어 기록한다.",
    prerequisites: [p.tens, p.subtract],
    prompt:
      "한 조각은 $0.1$을 뜻합니다. 작업대에 조각이 $@$개 있었는데, 그중 열 개씩 묶은 봉지 $@$개와 낱조각 $@$개를 돌려주었습니다. 남은 조각을 열 개씩 묶고 남은 수를 소수 한 자리 수로 쓰고, 소수점 양쪽 숫자가 뜻하는 것을 설명하세요.",
    editions: [
      [37, 2, 4],
      [44, 1, 6],
      [53, 2, 7],
      [62, 3, 3],
    ],
    answer: ([value]) => decimal(value),
    explain([total, bags, loose]) {
      const returned = bags * 10 + loose;
      const rest = total - returned;
      const left = Math.floor(rest / 10);
      return [
        [rest],
        mark(
          `봉지 한 개에는 열 조각이 들어 있어서 돌려준 봉지에는 ${mul(bags, 10)}조각이 들어 있다. 낱조각까지 합하면 ${add(bags * 10, loose)}조각을 돌려준 것이다.`,
          "돌려준 봉지에 든 조각 수를 맞게 구했다.",
          "봉지를 모두 풀어 낱조각으로 세어도 된다.",
          "봉지 하나를 낱조각 하나로 셌다.",
        ),
        mark(
          `남은 조각은 ${sub(total, returned)}개이다. 열 조각이 모이면 ${n(1)}이므로, 남은 조각에는 온전한 묶음 ${n(left)}개와 나머지 ${sub(rest, left * 10)}개가 있다.`,
          "처음 조각에서 돌려준 조각을 전부 뺐다.",
          "열 개씩 묶은 뒤 낱개를 세어도 된다.",
          "돌려준 조각을 처음 수에 더했다.",
        ),
        mark(
          `소수점 왼쪽에 온전한 묶음 수, 오른쪽에 낱조각 수를 적는다. 따라서 남은 양은 ${decimal(rest)}이다.`,
          "소수점 양쪽의 역할을 구분했다.",
          "조각 한 개에 영 점 일을 대응시켜 양을 확인할 수 있다.",
          "묶음 수와 낱조각 수를 바꾸어 썼다.",
        ),
      ];
    },
    solve([total, bags, loose]) {
      const remainder = range(1, total).slice(bags * 10 + loose).length;
      return [
        [remainder],
        [
          [add(bags * 10, loose)],
          [sub(total, total - remainder)],
          [decimal(remainder)],
        ],
      ];
    },
  }),
  family({
    key: "leftover-chips-from-two-runs",
    lesson: 6,
    difficulty: "심화중",
    title: "두 작업이 함께 쓴 칩 기록",
    insight:
      "열 칩짜리 묶음과 낱개 수를 풀어 두 작업의 공통 사용량을 역산한다.",
    prerequisites: [p.tens, p.groups, p.subtract],
    prompt:
      "한 칩은 $0.1$을 나타냅니다. 칩을 모두 써서 모형을 가 작업과 나 작업에서 하나씩 만들었습니다. 처음에는 열 개씩 넣은 봉지가 $@$개와 낱칩 $@$개가 있었습니다. 두 작업은 몸통에 각각 같은 수의 칩을 썼고, 장식에는 가가 $@$개, 나가 $@$개를 썼습니다. 모형 하나의 몸통과 가 모형 전체의 양을 각각 소수 한 자리 수로 써서 이유를 설명하세요.",
    editions: [
      [3, 3, 3, 4],
      [4, 1, 5, 8],
      [4, 3, 7, 4],
      [5, 4, 8, 10],
    ],
    answer: ([body, a]) => `${decimal(body)}, ${decimal(a)}`,
    explain([bags, loose, a, b]) {
      const total = bags * 10 + loose;
      const decor = a + b;
      const body = (total - decor) / 2;
      return [
        [body, body + a],
        mark(
          `봉지 한 개는 칩 열 개이므로 봉지에는 ${mul(bags, 10)}개가 있다. 낱칩까지 세면 처음 칩은 ${add(bags * 10, loose)}개이다.`,
          "봉지에 든 칩과 낱칩을 같은 단위로 읽었다.",
          "봉지를 풀어 낱칩과 합칠 수 있다.",
          "봉지 수를 낱칩 수와 바로 더하였다.",
        ),
        mark(
          `장식에 쓰인 칩은 두 모형을 합해 ${add(a, b)}개이다. 몸통 두 개에 쓰인 것은 ${sub(total, decor)}개이고 몸통에 같은 수를 썼으므로 한 몸통은 ${div(total - decor, 2)}개이다.`,
          "두 모형의 장식에 쓰인 칩 수를 구했다.",
          "장식 칩을 따로 놓고 나머지를 두 곳에 번갈아 나눌 수 있다.",
          "장식 칩을 빼지 않고 모두 두 몸통으로 나누었다.",
        ),
        mark(
          `가 모형 전체는 몸통과 가 장식으로 이루어져 ${add(body, a)}개이다. ${n(10)}칩마다 ${n(1)}이고 낱칩 하나가 ${decimal(1)}이다. 따라서 몸통은 ${decimal(body)}, 가 모형 전체는 ${decimal(body + a)}이다.`,
          "두 양 중 하나를 소수로 정확히 썼다.",
          "두 양을 각각 열 칩씩 묶고 남은 칩 수를 소수점 오른쪽에 적어도 된다.",
          "가의 전체를 셀 때 나의 장식 칩을 더했다.",
        ),
      ];
    },
    solve([bags, loose, a, b]) {
      const total = range(1, bags).flatMap(() => range(1, 10)).length + loose;
      const body = only(
        range(1, total).filter((x) => x + a + (x + b) === total),
      );
      return [
        [body, body + a],
        [
          [add(total - loose, loose)],
          [div(body * 2, 2)],
          [decimal(body), decimal(body + a)],
        ],
      ];
    },
  }),
  family({
    key: "match-length-label-to-displaced-tenths",
    lesson: 6,
    difficulty: "심화중",
    title: "옮겨 붙인 길이표 밝히기",
    insight:
      "길이표를 각각 십분의 일 단위로 바꾸어 수선 때 접히는 칸과 덧붙이는 칸의 효과를 되짚는다.",
    prerequisites: [p.mm, p.subtract, p.tens],
    prompt: F`가는 $@.@$센티미터, 나는 $@.@$센티미터라고 적힌 길이표를 준비했습니다. 둘 중 하나가 띠의 처음 길이입니다. 띠의 끝 $@\,\mathrm{mm}$를 안으로 접어 겉에서 보이는 길이를 줄이고 반대쪽에 $@\,\mathrm{mm}$를 겹치지 않게 붙였습니다. 바뀐 길이는 $@.@$센티미터입니다. 맞는 처음 길이표와 그 처음 길이에 들어 있는 밀리미터 수를 쓰고 이유를 설명하세요.`,
    editions: [
      [1, 7, 2, 3, 4, 2, 1, 5],
      [2, 1, 2, 8, 7, 3, 2, 4],
      [3, 2, 3, 5, 8, 1, 2, 5],
      [4, 1, 4, 9, 5, 8, 5, 2],
    ],
    answer: ([which, mm]) => `${which === 1 ? "가" : "나"}, ${n(mm)}밀리미터`,
    explain([a, at, b, bt, fold, extend, c, ct]) {
      const changed = 10 * c + ct;
      const original = changed - extend + fold;
      const which = original === 10 * a + at ? 1 : 2;
      return [
        [which, original],
        mark(
          `일 센티미터는 열 밀리미터이고 ${decimal(1)}센티미터는 일 밀리미터이다. 바뀐 ${decimal(changed)}센티미터는 온전한 센티미터에서 ${mul(c, 10)}밀리미터, 소수점 오른쪽에서 ${n(ct)}밀리미터가 되어 ${add(10 * c, ct)}밀리미터이다.`,
          "소수점 오른쪽의 수를 밀리미터로 읽었다.",
          "바뀐 길이에 들어 있는 영 점 일 센티미터 수를 셀 수 있다.",
          "소수점 왼쪽 수도 밀리미터 낱개로 읽었다.",
        ),
        mark(
          `처음으로 되돌리려면 먼저 붙인 ${n(extend)}밀리미터를 떼어 ${sub(changed, extend)}밀리미터로 만들고, 이어서 접은 ${n(fold)}밀리미터를 펴서 ${add(changed - extend, fold)}밀리미터로 만든다.`,
          "붙인 길이와 접은 길이 중 한 변화를 거꾸로 적용했다.",
          "두 길이표에서 접기와 붙이기를 실제 순서로 적용해 최종 기록과 맞춰도 된다.",
          "되돌릴 때 붙인 길이를 더하고 접은 길이를 뺐다.",
        ),
        mark(
          `이 길이를 열 밀리미터씩 묶어 다시 쓰면 ${decimal(original)}센티미터이다. 가의 ${decimal(a * 10 + at)}센티미터와 나의 ${decimal(b * 10 + bt)}센티미터 중 ${which === 1 ? "가" : "나"}만 같으므로 그 길이표가 맞다.`,
          "처음 양을 소수로 고쳐 맞는 길이표를 골랐다.",
          "두 길이표를 모두 밀리미터로 풀어 비교할 수 있다.",
          "바뀐 길이표와 바로 비교하였다.",
        ),
      ];
    },
    solve([a, at, b, bt, fold, extend, c, ct]) {
      const options = [a * 10 + at, b * 10 + bt];
      const which = only(
        range(1, 2).filter(
          (i) => options[i - 1] - fold + extend === c * 10 + ct,
        ),
      );
      const mm = options[which - 1];
      return [
        [which, mm],
        [[add(c * 10, ct)], [add(mm - fold, fold)], [decimal(mm)]],
      ];
    },
  }),
  family({
    key: "select-one-pack-rule-from-two-decimal-logs",
    lesson: 6,
    difficulty: "심화상",
    title: "두 소수 기록과 포장 규칙",
    insight:
      "같은 봉지의 낱칩 수를 두 작업 기록에서 따로 되짚고, 흐트러진 두 장 중 하나를 배제한다.",
    prerequisites: [p.tens, p.quotient, p.subtract],
    prompt:
      "칩 하나가 $0.1$입니다. 어느 작업일에 내용물 수가 모두 같은 봉지 $@$개와 낱칩 $@$개를 받았습니다. 양을 소수로 잰 두 기록 중 $@.@$와 $@.@$ 가운데 하나가 맞습니다. 봉지 중 $@$개를 뜯어 그 안의 칩과 받은 낱칩을 함께 세었더니 양이 $@.@$였습니다. 봉지 하나에 든 칩의 수와 맞는 전체 기록을 구하고 다른 기록이 틀린 이유를 설명하세요.",
    editions: [
      [4, 3, 1, 9, 2, 3, 2, 1, 3],
      [5, 2, 3, 7, 3, 2, 3, 2, 3],
      [4, 5, 3, 7, 4, 1, 2, 2, 3],
      [6, 4, 3, 4, 4, 0, 3, 1, 9],
    ],
    answer: ([pack, total]) => `${n(pack)}개, ${decimal(total)}`,
    explain([bags, loose, a, at, b, bt, opened, c, ct]) {
      const read = 10 * c + ct;
      const each = (read - loose) / opened;
      const total = bags * each + loose;
      return [
        [each, total],
        mark(
          `칩 열 개가 ${n(1)}이고 낱칩은 한 개에 ${decimal(1)}이다. 뜯은 뒤 읽은 ${decimal(read)}는 ${add(c * 10, ct)}개의 칩이 모인 양이다. 이 수에는 처음부터 받은 낱칩도 들어 있다.`,
          "뜯은 뒤 읽은 양을 칩 수로 바꾸는 방법을 말했다.",
          "소수점 왼쪽의 값을 묶음으로 그리고 낱칩을 더할 수 있다.",
          "뜯고 센 양을 온전한 봉지 전체의 양으로 사용했다.",
        ),
        mark(
          `처음 낱칩을 빼면 뜯은 봉지의 칩은 ${sub(read, loose)}개이다. 뜯은 봉지들은 내용물 수가 같으므로 한 봉지에는 ${div(read - loose, opened)}개가 들어 있다.`,
          "처음 낱칩을 구별해 뺐다.",
          "봉지당 같은 수의 칩을 놓고 뜯은 봉지 수만큼 합쳐 확인할 수 있다.",
          "받은 봉지 수로 뜯어 낸 칩을 나누었다.",
        ),
        mark(
          `받은 ${n(bags)}봉지 전부의 칩은 ${mul(each, bags)}개이고 처음 낱칩까지 합하면 ${add(each * bags, loose)}개이다. 이를 소수로 적은 ${decimal(total)}이 맞고, 다른 기록 ${decimal(total === a * 10 + at ? b * 10 + bt : a * 10 + at)}는 이 칩 수와 다르다.`,
          "전체 칩과 알맞은 기록을 연결했다.",
          "두 전체 기록에서 낱칩을 빼고 봉지 수로 나누어 확인할 수 있다.",
          "한 봉지의 칩 수를 전체의 소수 기록으로 썼다.",
        ),
      ];
    },
    solve([bags, loose, a, at, b, bt, opened, c, ct]) {
      const values = [a * 10 + at, b * 10 + bt];
      const pack = only(
        range(1, 20).filter(
          (k) =>
            values.includes(bags * k + loose) &&
            opened * k + loose === c * 10 + ct,
        ),
      );
      return [
        [pack, bags * pack + loose],
        [
          [add(c * 10, ct)],
          [div(pack * opened, opened)],
          [decimal(bags * pack + loose)],
        ],
      ];
    },
  }),
  family({
    key: "smallest-incomplete-packing-remainder",
    lesson: 6,
    difficulty: "심화상",
    title: "두 규격 포장과 낱칩의 소수",
    insight:
      "허용된 열 칩짜리 상자 수를 비교하고, 먼저 쓴 상자 수에 따라 작은 묶음으로 줄일 수 있는 낱칩까지 검사한다.",
    prerequisites: [p.groups, p.tens, p.quotient],
    prompt:
      "칩 하나가 $0.1$이고 모두 $@.@$만큼의 칩이 있습니다. 큰 상자에는 칩 열 개, 작은 봉지에는 칩 $@$개씩 넣고 두 종류를 각각 한 개 이상 씁니다. 큰 상자는 많아야 $@$개이고 작은 봉지는 많아야 $@$개입니다. 포장되지 않은 낱칩을 가장 적게 남기려고 합니다. 낱칩의 양을 소수 한 자리 수로 쓰고, 그때 사용한 큰 상자와 작은 봉지 수를 차례로 구해 이유를 설명하세요.",
    editions: [
      [2, 9, 6, 2, 3],
      [3, 3, 7, 3, 4],
      [4, 1, 6, 3, 3],
      [3, 0, 6, 2, 2],
    ],
    answer: ([large, small, remainder]) =>
      `${decimal(remainder)}, ${n(large)}개, ${n(small)}개`,
    explain([whole, loose, size, maxLarge, maxSmall]) {
      const chips = whole * 10 + loose;
      const rows = range(1, maxLarge).flatMap((large) => {
        const rest = chips - large * 10;
        const small = Math.min(maxSmall, Math.floor(rest / size));
        return small < 1
          ? []
          : [{ large, small, rest, left: rest - small * size }];
      });
      const best = rows.reduce((a, b) => (a.left < b.left ? a : b));
      return [
        [best.large, best.small, best.left],
        mark(
          `${decimal(chips)}에는 온전한 ${n(whole)}에서 ${mul(whole, 10)}칩과 낱칩 ${n(loose)}개가 들어 있으므로 모두 ${add(whole * 10, loose)}칩이다. 큰 상자를 한 개 이상 쓸 때 상자를 쓰고 처음 남는 칩은 큰 상자 수에 따라 ${list(range(1, maxLarge).map((i) => chips - 10 * i))}개이다.`,
          "처음 칩 수를 정확하게 읽었다.",
          "온전한 묶음의 칩을 먼저 세고 소수점 오른쪽의 칩을 더해도 된다.",
          "전체 소수점 오른쪽의 수만 칩으로 셌다.",
        ),
        mark(
          `정한 큰 상자 수에서 작은 봉지를 더 쓸수록 낱칩이 줄어든다. 가능한 큰 상자 수를 작은 것부터 보면 ${rows.map(({ large, small, rest, left }) => `큰 상자 ${n(large)}개일 때 ${n(rest)}칩에서 작은 봉지 ${n(small)}개에 ${mul(small, size)}개를 써서 낱칩이 ${n(left)}개이다.`).join(" ")} ${rows.length < maxLarge ? "나머지 경우는 작은 봉지를 한 개도 채울 수 없다." : "각 경우에 봉지를 더 쓰면 남은 칩이나 봉지의 한도를 넘는다."}`,
          "한 경우에서 가능한 작은 봉지 수를 맞게 정했다.",
          "큰 상자별로 봉지를 하나씩 늘려 끝까지 채워도 된다.",
          "가장 많은 큰 상자를 쓰기만 하면 된다고 했다.",
        ),
        mark(
          `낱칩이 가장 적은 배정은 큰 상자 ${n(best.large)}개와 작은 봉지 ${n(best.small)}개이다. 그때 낱칩 ${n(best.left)}개가 남으므로 양은 ${decimal(best.left)}이다.`,
          "낱칩 수를 소수로 정확히 나타냈다.",
          "포장한 총량이 가장 큰 배정을 고른 뒤 처음 칩 수에서 빼도 된다.",
          "낱칩 수를 소수점 왼쪽에 그대로 썼다.",
        ),
      ];
    },
    solve([whole, loose, size, maxLarge, maxSmall]) {
      const chips = 10 * whole + loose;
      const options = range(1, maxLarge).flatMap((i) =>
        range(1, maxSmall).flatMap((j) =>
          10 * i + size * j <= chips ? [[i, j, chips - 10 * i - size * j]] : [],
        ),
      );
      const min = Math.min(...options.map((x) => x[2]));
      const [large, small, left] = only(options.filter((x) => x[2] === min));
      return [
        [large, small, left],
        [
          [add(10 * whole, loose)],
          [mul(small, size), n(left)],
          [decimal(left)],
        ],
      ];
    },
  }),
];
