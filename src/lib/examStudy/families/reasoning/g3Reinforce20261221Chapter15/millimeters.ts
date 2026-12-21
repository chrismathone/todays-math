import {
  add,
  chooseTwo,
  div,
  family,
  halvingWork,
  mark,
  mm,
  mul,
  n,
  names,
  only,
  prerequisite as p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const millimeterFamilies = [
  family({
    key: "covered-length-at-joint",
    lesson: 1,
    difficulty: "심화하",
    title: "겹쳐 붙인 표시띠의 빈자리",
    insight: "두 띠의 합에서 접합부를 한 번 덜어 실제로 덮인 길이를 구한다.",
    prerequisites: [p.add, p.subtract],
    prompt: String.raw`책상 모서리의 왼쪽 끝부터 같은 방향으로 색 띠 두 장을 반듯하게 이어 붙였다. 두 띠의 길이는 각각 $@\,\mathrm{cm}\ @\,\mathrm{mm}$, $@\,\mathrm{cm}\ @\,\mathrm{mm}$이다. 이어 붙인 자리는 $@\,\mathrm{mm}$만큼 서로 겹친다. 처음 덮으려던 부분의 길이가 $@\,\mathrm{mm}$라면 오른쪽에 덮이지 않고 남은 길이를 구하고 그 까닭을 설명하시오.`,
    editions: [
      [4, 7, 3, 8, 9, 91],
      [5, 3, 3, 6, 7, 95],
      [3, 9, 4, 5, 8, 94],
      [6, 4, 2, 7, 6, 92],
    ],
    answer: ([left]) => mm(left),
    explain([a, b, c, d, overlap, total]) {
      const first = 10 * a + b,
        second = 10 * c + d,
        covered = first + second - overlap;
      return [
        [total - covered],
        mark(
          `센티미터를 밀리미터로 바꾼다. 긴 단위 부분은 각각 ${mul(a, 10)}, ${mul(c, 10)}이므로 두 띠의 길이는 ${add(10 * a, b)}, ${add(10 * c, d)}에 따라 각각 ${mm(first)}, ${mm(second)}이다.`,
          "한 띠의 길이를 밀리미터로 바꾸었다.",
          "센티미터와 밀리미터를 따로 모은 뒤 바꾸어도 된다.",
          "센티미터 수와 밀리미터 수를 그대로 더했다.",
        ),
        mark(
          `그대로 더하면 ${add(first, second)}가 되고 겹친 곳을 두 번 센다. 한 번 빼면 ${sub(first + second, overlap)}이므로 실제로 덮인 길이는 ${mm(covered)}이다.`,
          "겹친 길이를 한 번 빼야 함을 밝혔다.",
          "한쪽 띠에서 겹친 부분을 먼저 빼고 다른 띠의 길이를 더해도 된다.",
          "겹친 부분을 두 번 모두 뺐다.",
        ),
        mark(
          `왼쪽부터 빈틈 없이 붙였으므로 덮이지 않은 오른쪽은 처음 길이에서 덮인 길이를 뺀 ${sub(total, covered)}, 곧 ${mm(total - covered)}이다.`,
          "처음 길이에서 실제로 덮인 길이를 빼는 식을 썼다.",
          "덮인 길이부터 처음 길이까지 밀리미터 수를 세어도 된다.",
          "두 띠의 합을 덮인 길이로 사용했다.",
        ),
      ];
    },
    solve([a, b, c, d, overlap, total]) {
      const first = 10 * a + b,
        second = 10 * c + d;
      const left = total - first - (second - overlap);
      requireCondition(
        overlap > 0 && overlap < Math.min(first, second) && left > 0,
      );
      return [
        [left],
        [[mm(first), mm(second)], [mm(total - left)], [mm(left)]],
      ];
    },
  }),
  family({
    key: "kerf-between-equal-pieces",
    lesson: 1,
    difficulty: "심화하",
    title: "완성 조각 사이에만 생기는 톱밥",
    insight: "조각 수보다 하나 적은 경계의 손실을 빼고 길이를 등분한다.",
    prerequisites: [p.split, p.subtract],
    prompt: String.raw`길이가 $@\,\mathrm{cm}\ @\,\mathrm{mm}$인 얇은 나무를 잘라 정확히 $@$개의 같은 길이 조각을 만든다. 이웃한 조각 사이를 한 번 자를 때마다 $@\,\mathrm{mm}$가 톱밥이 된다. 양 끝을 따로 자르거나 다른 조각을 버리지 않는다. 완성 조각 하나의 길이를 밀리미터로 구하고 그 까닭을 설명하시오.`,
    editions: [
      [7, 8, 4, 2],
      [8, 3, 5, 2],
      [6, 9, 3, 3],
      [9, 7, 5, 3],
    ],
    answer: ([length]) => mm(length),
    explain([c, m, count, loss]) {
      const length = c * 10 + m,
        cuts = count - 1,
        usable = length - cuts * loss;
      return [
        [usable / count],
        mark(
          `손실을 밀리미터로 주었으므로 나무도 같은 단위로 바꾼다. ${mul(c, 10)}에 남은 부분을 합해 ${add(c * 10, m)}, 곧 ${mm(length)}이다.`,
          "센티미터 부분을 밀리미터로 바꾸었다.",
          "센티미터마다 작은 칸 열 개를 세어도 된다.",
          "센티미터 부분만 바꾸고 낱 밀리미터를 잊었다.",
        ),
        mark(
          `톱질은 이웃한 두 조각 사이에서만 한다. 조각이 ${n(count)}개면 자리는 ${sub(count, 1)}곳이고, 톱밥이 된 길이는 ${mul(cuts, loss)}, 곧 ${mm(cuts * loss)}이다.`,
          "조각 사이의 자르는 횟수를 구했다.",
          "조각 사이마다 틈을 하나씩 그려 세어도 된다.",
          "조각 수와 자르는 횟수를 같게 셌다.",
        ),
        mark(
          `조각에 쓰인 길이는 ${sub(length, cuts * loss)}, 곧 ${mm(usable)}이다. 이 길이를 조각 수로 똑같이 나누면 ${div(usable, count)}이므로 조각 하나는 ${mm(usable / count)}이다.`,
          "톱밥 길이를 뺀 나머지를 조각 수로 나누는 식을 썼다.",
          "같은 조각 길이를 몇 번 더했을 때 남는 길이와 같은지 확인해도 된다.",
          "톱밥을 빼기 전에 전체를 나누었다.",
        ),
      ];
    },
    solve([c, m, count, loss]) {
      const length = 10 * c + m;
      const cutLoss = count * loss - loss;
      const lengthOfPiece = only(
        range(1, length).filter((size) => size * count + cutLoss === length),
      );
      return [
        [lengthOfPiece],
        [[mm(length)], [mm(cutLoss)], [mm(lengthOfPiece)]],
      ];
    },
  }),
  family({
    key: "transfer-to-even-strips",
    lesson: 1,
    difficulty: "심화중",
    title: "길이를 양쪽에서 바꾸는 이어 붙이기",
    insight:
      "같은 조각을 떼어 다른 쪽에 옮기면 길이 차에서 두 번 줄어드는 양을 찾아 등분한다.",
    prerequisites: [p.subtract, p.split],
    prompt: String.raw`길이가 $@\,\mathrm{cm}\ @\,\mathrm{mm}$인 파란 띠에서 한 조각을 잘라 길이가 $@\,\mathrm{cm}\ @\,\mathrm{mm}$인 노란 띠 끝에 이어 붙인다. 자를 때 사라지는 부분과 이어 붙일 때 겹치는 부분은 없다. 두 띠의 완성 길이가 같아지려면 몇 밀리미터를 잘라야 하는지와 완성 길이를 구하고 그 까닭을 설명하시오.`,
    editions: [
      [6, 7, 3, 5],
      [7, 4, 4, 6],
      [8, 5, 5, 1],
      [6, 2, 2, 4],
    ],
    answer: ([moved, length]) =>
      `잘라 옮긴 길이 ${mm(moved)}, 완성 길이 ${mm(length)}`,
    explain([a, b, c, d]) {
      const blue = a * 10 + b,
        yellow = c * 10 + d,
        diff = blue - yellow,
        move = diff / 2;
      return [
        [move, blue - move],
        mark(
          `센티미터 부분은 열 배 하여 밀리미터로 바꾼다. 파란 띠는 ${mul(a, 10)}과 ${add(10 * a, b)}로 ${mm(blue)}, 노란 띠는 ${mul(c, 10)}과 ${add(10 * c, d)}로 ${mm(yellow)}이다. 처음에는 파란 띠가 ${sub(blue, yellow)}, 곧 ${mm(diff)}만큼 더 길다.`,
          "두 띠의 길이를 같은 단위로 맞추었다.",
          "혼합 단위에서 센티미터를 빌려 차를 구해도 된다.",
          "센티미터끼리만 빼서 길이 차로 삼았다.",
        ),
        mark(
          `잘라 옮긴 만큼 파란 띠는 짧아지고 노란 띠는 길어진다. 길이 차는 옮긴 양의 두 배만큼 줄어든다. 차를 모두 없애려면 ${div(diff, 2)}이므로 ${mm(move)}를 옮겨야 한다.`,
          "한 조각을 옮길 때 양쪽 길이가 반대 방향으로 바뀜을 밝혔다.",
          "두 띠의 합을 먼저 반으로 나누고 파란 띠에서 그 길이를 빼도 된다.",
          "처음 차만큼 잘라 옮긴다고 했다.",
        ),
        mark(
          `옮긴 뒤 파란 띠는 ${sub(blue, move)}, 노란 띠는 ${add(yellow, move)}이다. 두 길이가 모두 ${mm(blue - move)}임을 확인할 수 있다.`,
          "완성된 한쪽 길이를 구했다.",
          "완성된 한쪽 길이와 전체 길이의 관계로 확인해도 된다.",
          "노란 띠에서도 옮긴 길이를 뺐다.",
        ),
      ];
    },
    solve([a, b, c, d]) {
      const blue = 10 * a + b,
        yellow = 10 * c + d;
      const move = only(
        range(1, blue - 1).filter((cut) => yellow + cut === blue - cut),
      );
      return [
        [move, yellow + move],
        [[mm(blue - yellow)], [mm(move)], [mm(yellow + move)]],
      ];
    },
  }),
  family({
    key: "wrong-unit-on-one-label",
    lesson: 1,
    difficulty: "심화중",
    title: "세 띠 중 하나에 잘못 적힌 단위",
    insight:
      "단위를 고쳤을 때 늘어나는 길이를 한 기록씩 따져 전체 하한과 한 띠의 상한을 함께 적용한다.",
    prerequisites: [p.add, p.tens],
    prompt: String.raw`전시판에 색 띠 가, 나, 다를 겹치지 않게 이어 붙이려 한다. 길이를 적은 표에는 각각 $@\,\mathrm{mm}$, $@\,\mathrm{mm}$, $@\,\mathrm{mm}$라고 쓰였지만, 이 중 하나의 단위는 센티미터여야 한다. 세 수 자체는 모두 맞다. 띠를 모두 이으면 $@\,\mathrm{mm}$ 이상이어야 하고, 어느 한 띠도 $@\,\mathrm{mm}$를 넘으면 안 된다. 조건을 지키려면 어느 띠의 단위를 고쳐야 하는지와 이었을 때의 길이를 구하고 설명하시오.`,
    editions: [
      [5, 8, 9, 93, 85],
      [9, 4, 7, 81, 75],
      [6, 11, 5, 71, 80],
      [7, 12, 10, 116, 112],
    ],
    answer: ([i, longest, total]) =>
      `${names[i]}의 단위를 고침, 그 띠는 ${mm(longest)}, 이었을 때 ${mm(total)}`,
    explain([a, b, c, minimum, cap]) {
      const labels = [a, b, c];
      const base = a + b + c;
      const rows = labels.map((value, i) => ({
        i,
        value,
        revised: 10 * value,
        total: base - value + 10 * value,
      }));
      const fixed = only(
        rows.filter((row) => row.revised <= cap && row.total >= minimum),
      );
      return [
        [fixed.i, fixed.revised, fixed.total],
        mark(
          `표를 적힌 대로만 더하면 ${add(a, b, c)}이다. 센티미터는 한 단위가 밀리미터 열 단위에 해당하므로 후보마다 고친 길이는 ${rows.map((row) => mul(row.value, 10)).join(", ")}에 따라 ${rows.map((row) => mm(row.revised)).join(", ")}이다.`,
          "한 띠의 수를 센티미터로 읽을 때의 밀리미터 수를 구했다.",
          "자의 센티미터 눈금마다 작은 열 칸이 있음을 이용해도 된다.",
          "단위를 고칠 때 나머지 두 수까지 열 배로 바꾸었다.",
        ),
        mark(
          `고칠 한 띠만 원래 합에서 빼고 새 길이를 더한다. ${rows.map((row) => `${names[row.i]}를 고치면 ${sub(base, row.value)}에 ${mm(row.revised)}를 더한 ${add(base - row.value, row.revised)}, 곧 ${mm(row.total)}`).join(", ")}이다.`,
          "한 후보에서 틀린 길이만 빼고 고친 길이를 보탰다.",
          "후보마다 고친 한 길이와 나머지 두 길이를 새로 더해도 된다.",
          "원래 합에 고친 길이를 보태면서 틀린 길이를 남겨 두었다.",
        ),
        mark(
          `${rows.map((row) => (row.revised > cap ? `${names[row.i]}를 고치면 그 띠가 ${mm(cap)}를 넘어 안 된다` : row.total < minimum ? `${names[row.i]}를 고치면 전체가 ${mm(minimum)}에 못 미쳐 안 된다` : `${names[row.i]}를 고치면 그 띠와 전체가 두 조건에 모두 맞는다`)).join(". ")}. 따라서 ${names[fixed.i]}의 단위를 고쳐 전체를 ${mm(fixed.total)}로 만든다.`,
          "한 띠의 상한 또는 전체의 하한으로 후보 하나를 제외했다.",
          "각 후보에 두 조건의 충족 여부를 따로 적어 둘 다 충족하는 후보를 골라도 된다.",
          "전체 길이가 하한 이상인지만 확인했다.",
        ),
      ];
    },
    solve([a, b, c, minimum, cap]) {
      const labels = [a, b, c];
      const cases = labels.map((_, i) =>
        labels.map((value, j) => (i === j ? value * 10 : value)),
      );
      const totals = cases.map((lengths) =>
        lengths.reduce((sum, length) => sum + length, 0),
      );
      const i = only(
        cases.flatMap((lengths, j) =>
          Math.max(...lengths) <= cap && totals[j] >= minimum ? [j] : [],
        ),
      );
      return [
        [i, cases[i][i], totals[i]],
        [[mm(cases[i][i])], [mm(totals[i])], [mm(totals[i])]],
      ];
    },
  }),
  family({
    key: "three-unlabelled-pair-lengths",
    lesson: 1,
    difficulty: "심화상",
    title: "이름이 사라진 세 쌍의 길이",
    insight:
      "세 쌍을 합하면 각 조각이 두 번 들어감을 이용하고, 각 쌍에서 빠진 조각을 길이 순서에 연결한다.",
    prerequisites: [p.add, p.subtract, p.split],
    prompt: String.raw`길이가 모두 다른 끈 세 가닥에서 두 가닥씩 고르는 세 가지 방법으로 끝을 맞대어 길이를 쟀다. 기록에는 어느 두 가닥을 쟀는지 없이 $@\,\mathrm{cm}\ @\,\mathrm{mm}$, $@\,\mathrm{mm}$, $@\,\mathrm{cm}\ @\,\mathrm{mm}$만 남았다. 세 가닥의 길이를 짧은 것부터 밀리미터로 구하고 그 까닭을 설명하시오.`,
    editions: [
      [5, 6, 81, 6, 9],
      [6, 4, 53, 7, 5],
      [8, 2, 66, 7, 4],
      [7, 1, 93, 8, 4],
    ],
    answer: (lengths) => lengths.map(mm).join(", "),
    explain([a, r, b, c, s]) {
      const first = 10 * a + r,
        last = 10 * c + s;
      const sums = [first, b, last].sort((x, y) => y - x);
      const total = (first + b + last) / 2;
      const lengths = sums.map((sum) => total - sum);
      return [
        lengths,
        mark(
          `센티미터 부분은 ${mul(a, 10)}, ${mul(c, 10)}이다. 낱 밀리미터도 보태면 ${add(10 * a, r)}, ${add(10 * c, s)}이며, 세 기록은 ${mm(first)}, ${mm(b)}, ${mm(last)}이다.`,
          "혼합 단위로 적힌 기록 하나를 밀리미터로 바꾸었다.",
          "기록 전체를 밀리미터 눈금 수로 생각해도 된다.",
          "센티미터와 낱 밀리미터를 같은 자릿값으로 계산했다.",
        ),
        mark(
          `가닥 하나는 다른 두 가닥과 한 번씩 짝지어졌으므로 기록의 합에는 가닥마다 두 번 들어 있다. 세 기록을 더하면 ${add(first, b, last)}이다. 세 가닥의 전체 길이는 이 수의 반이다. ${halvingWork(total * 2)} 따라서 전체 길이는 ${mm(total)}이다.`,
          "모든 가닥이 합에 두 번씩 들어 있음을 밝혔다.",
          "각 가닥에 다른 색을 붙여 합에 나온 횟수를 세어도 된다.",
          "기록 세 개의 합을 세 가닥 길이의 합으로 썼다.",
        ),
        mark(
          `전체에서 두 가닥의 합을 빼면 짝에 빠진 한 가닥의 길이가 남는다. 가장 큰 기록에서부터 전체에서 빼면 작은 가닥부터 얻는다. ${sums.map((sum) => sub(total, sum)).join(", ")}이므로 차례대로 ${lengths.map(mm).join(", ")}이다.`,
          "한 기록을 전체에서 빼서 그 쌍에 없는 가닥을 찾았다.",
          "세 차를 구한 뒤 작은 순서대로 정렬해도 된다.",
          "가장 큰 기록에서 빠진 가닥이 가장 길다고 했다.",
        ),
      ];
    },
    solve([a, r, b, c, s]) {
      const first = 10 * a + r,
        last = 10 * c + s;
      const [small, middle, large] = [first, b, last].sort((x, y) => x - y);
      const x = (small - (large - middle)) / 2,
        y = small - x,
        z = middle - x;
      requireCondition(
        Number.isInteger(x) && x > 0 && x < y && y < z && y + z === large,
      );
      return [
        [x, y, z],
        [[mm(first), mm(last)], [mm(x + y + z)], [mm(x), mm(y), mm(z)]],
      ];
    },
  }),
  family({
    key: "two-cuts-protect-shortest",
    lesson: 1,
    difficulty: "심화상",
    title: "가장 짧은 조각을 살리는 두 자름선",
    insight:
      "중간 조각의 하한으로 자를 두 눈금을 가린 뒤 각 남은 배치의 최소 길이를 비교한다.",
    prerequisites: [p.subtract],
    prompt: String.raw`길이가 $@\,\mathrm{cm}\ @\,\mathrm{mm}$인 띠의 왼쪽 끝에 자의 $0\,\mathrm{mm}$를 맞췄다. 왼쪽 끝에서 가, 나, 다, 라 자름선까지의 눈금은 차례로 $@\,\mathrm{mm}$, $@\,\mathrm{mm}$, $@\,\mathrm{mm}$, $@\,\mathrm{mm}$이다. 두 자름선에서 길이 손실 없이 잘라 세 조각을 만든다. 가운데 조각이 적어도 $@\,\mathrm{mm}$여야 할 때, 세 조각 중 가장 짧은 조각을 최대한 길게 하려면 어디를 잘라야 하는지와 그때 가장 짧은 길이를 구하고 그 까닭을 설명하시오.`,
    editions: [
      [9, 5, 16, 29, 62, 76, 31],
      [8, 9, 14, 26, 58, 70, 29],
      [9, 8, 19, 31, 64, 77, 32],
      [8, 3, 13, 23, 51, 65, 26],
    ],
    answer: ([i, j, length]) =>
      `${names[i]}와 ${names[j]}, 가장 짧은 조각 ${mm(length)}`,
    explain([c, r, a, b, d, e, limit]) {
      const total = 10 * c + r,
        marks = [a, b, d, e];
      const rows = chooseTwo(marks.length).map(([i, j]) => ({
        i,
        j,
        left: marks[i],
        right: marks[j],
        middle: marks[j] - marks[i],
        tail: total - marks[j],
      }));
      const fits = rows
        .filter((row) => row.middle >= limit)
        .map((row) => ({
          ...row,
          shortest: Math.min(row.left, row.middle, row.tail),
        }));
      const best = fits.reduce((best, row) =>
        row.shortest > best.shortest ? row : best,
      );
      return [
        [best.i, best.j, best.shortest],
        mark(
          `띠의 끝 눈금은 ${mul(c, 10)}에 ${mm(r)}를 더한 ${add(c * 10, r)}, 곧 ${mm(total)}이다. 가운데 길이는 두 자름선의 눈금 차이다. 작은 눈금을 앞에 두고 두 곳씩 짝지으면 ${rows.map(({ i, j, left, right }) => `${names[i]}와 ${names[j]}에서 ${sub(right, left)}`).join(", ")}이다.`,
          "가운데 조각의 길이를 구하는 뺄셈을 썼다.",
          "네 눈금에서 오른쪽 후보를 하나씩 고르고 왼쪽 후보를 모두 짝지어도 된다.",
          "오른쪽 자름선의 눈금을 그대로 가운데 길이로 썼다.",
        ),
        mark(
          `이 가운데 길이가 ${mm(limit)} 이상인 짝만 남긴다. 왼쪽은 첫 눈금만큼이고 오른쪽은 끝 눈금에서 뒤의 자름선 눈금을 뺀다. ${fits.map(({ i, j, left, right, middle, tail, shortest }) => `${names[i]}와 ${names[j]}의 오른쪽은 ${sub(total, right)}이고 세 길이 ${[left, middle, tail].map(mm).join(", ")} 중 가장 짧은 것은 ${mm(shortest)}이다`).join(". ")}.`,
          "조건에 맞는 짝 하나에서 세 길이를 구했다.",
          "양 끝 조각 길이를 먼저 써 두고 조건에 맞는 가운데 길이와 비교해도 된다.",
          "가운데 조건을 넘지 못한 짝을 비교에 넣었다.",
        ),
        mark(
          `가장 짧은 조각만을 놓고 ${fits.map(({ shortest }) => mm(shortest)).join(", ")}를 비교한다. 이 중 ${mm(best.shortest)}가 유일하게 가장 길므로 ${names[best.i]}와 ${names[best.j]}에서 자른다.`,
          "알맞은 기준으로 가장 좋은 짝을 골랐다.",
          "고른 짝보다 모든 조각을 더 길게 할 수 있는 경우가 없는지 확인해도 된다.",
          "한 배치의 가장 긴 조각을 기준으로 비교했다.",
        ),
      ];
    },
    solve([c, r, ...values]) {
      const [a, b, d, e, limit] = values;
      const total = 10 * c + r,
        marks = [a, b, d, e];
      requireCondition(0 < a && a < b && b < d && d < e && e < total);
      const possible = chooseTwo(4).flatMap(([i, j]) =>
        marks[j] - marks[i] >= limit
          ? [
              {
                i,
                j,
                score: Math.min(
                  marks[i],
                  marks[j] - marks[i],
                  total - marks[j],
                ),
              },
            ]
          : [],
      );
      requireCondition(possible.length >= 2 && possible.length < 6);
      const { i, j, score } = only(
        possible.filter((row) =>
          possible.every((other) => row.score >= other.score),
        ),
      );
      return [
        [i, j, score],
        [[mm(total)], [sub(total, marks[j])], [mm(score)]],
      ];
    },
  }),
];
