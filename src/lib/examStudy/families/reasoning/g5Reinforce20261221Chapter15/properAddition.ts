import { addFrac, subFrac } from "@/lib/elementary/math";
import {
  addTrace,
  f,
  grid,
  labels,
  m,
  mark,
  numbers,
  range,
  raw,
  requireCondition,
  result,
  tex,
  ticks,
  uniqueBest,
  family,
} from "./shared";

const scan = family({
  key: "overlapping-scans",
  lesson: 1,
  title: "두 번 읽힌 문서의 가운데",
  difficulty: "심화하",
  insight:
    "두 기록에 모두 들어 있는 양을 한 기록에서 빼고, 서로 다른 두 부분의 양을 더한다.",
  prerequisites: ["e4-2-1-2-c2", "e5-1-4-3-c1"],
  prompt: tex`문서 한 장에서 위치를 바꾸어 가며 두 번 스캔했습니다. 첫 번째에 읽힌 부분은 한 장의 $\frac{@}{@}$, 두 번째에 읽힌 부분은 한 장의 $\frac{@}{@}$입니다. 두 번 모두 읽힌 부분은 한 장의 $\frac{@}{@}$입니다. 한 번이라도 읽힌 부분은 한 장의 얼마인지 풀이 과정과 답을 쓰시오.`,
  editions: [
    [3, 8, 5, 12, 1, 12],
    [2, 5, 4, 9, 1, 9],
    [5, 14, 7, 16, 2, 16],
    [3, 7, 5, 10, 2, 10],
  ],
  explain([a, b, c, d, e, k]) {
    requireCondition(d === k && e < c && e * b < a * k);
    const u = grid([b, d]);
    const top = u.at(a, b),
      bottomOnly = u.at(c - e, d);
    return result(
      u.value(top + bottomOnly),
      mark(
        `첫 번째 기록에 이미 들어 있는 겹친 부분을 두 번째 기록에서 뺀다. 두 번째에만 읽힌 양은 ${m(tex`${raw(c, d)}-${raw(e, d)}=${raw(c - e, d)}`)}이다.`,
        "겹친 부분을 한 번만 세어야 함을 밝혔다.",
        "첫 번째 기록에서 겹친 양을 빼도 된다.",
        "겹친 부분을 양쪽 모두에서 뺌",
      ),
      mark(
        `이제 두 부분은 겹치지 않는다. 한 장을 ${m(u.d)}등분하면 첫 번째에 읽힌 부분은 ${u.part(top)}, 두 번째에만 읽힌 부분은 ${u.part(bottomOnly)}이다.`,
        "겹치지 않는 두 양을 공통분모로 나타냈다.",
        "더 큰 공통분모를 사용해도 된다.",
        "분모만 고침",
      ),
      mark(
        `같은 크기의 조각 수를 더하면 ${addTrace([top, bottomOnly], u.d)}이다. 따라서 한 번이라도 읽힌 부분은 한 장의 ${u.value(top + bottomOnly)}이다.`,
        "겹치지 않는 두 양을 더하는 식을 세웠다.",
        "두 기록의 합에서 겹친 부분을 한 번 빼도 된다.",
        "겹친 부분을 그대로 두고 두 기록을 더함",
      ),
    );
  },
  solve([a, b, c, d, e, k]) {
    return f(...subFrac(...addFrac(a, b, c, d), e, k));
  },
});

const transfer = family({
  key: "unchanged-combined-amount",
  lesson: 1,
  title: "한 병에서 다른 병으로 옮긴 음료",
  difficulty: "심화하",
  insight:
    "이동한 양은 한쪽에서 빠지고 다른 쪽에 보태진다. 전체와 개별 병의 대소를 따로 판단한다.",
  prerequisites: ["e4-2-1-2-c2", "e5-1-4-4-c2"],
  prompt: tex`가 병에는 음료가 $\frac{@}{@}$ L, 나 병에는 $\frac{@}{@}$ L 들어 있습니다. 가 병의 음료 중 $\frac{@}{@}$ L를 흘리지 않고 나 병에 옮겼습니다. 옮긴 뒤 어느 병에 음료가 더 많이 들어 있는지 밝히고 두 병에 든 양의 합을 구하시오.`,
  editions: [
    [5, 8, 1, 6, 1, 8],
    [3, 5, 2, 9, 1, 5],
    [7, 12, 1, 5, 1, 12],
    [5, 9, 1, 4, 2, 9],
  ],
  explain([a, b, c, d, e, k]) {
    requireCondition(b === k && e < a);
    const u = grid([b, d]);
    const first = u.at(a, b),
      second = u.at(c, d),
      move = u.at(e, k);
    const left = first - move,
      right = second + move;
    requireCondition(left !== right);
    const larger = left > right ? "가" : "나";
    return result(
      `${larger} 병, 합 ${u.value(first + second)} L`,
      mark(
        `가 병에서 덜어 낸 양은 그대로 나 병으로 들어간다. 따라서 두 병에 든 양의 합은 옮기기 전과 같다.`,
        "음료가 두 병 사이에서만 옮겨졌음을 밝혔다.",
        "옮기기 전후의 합을 각각 구해도 된다.",
        "옮긴 양만큼 두 병의 합도 늘었다고 봄",
      ),
      mark(
        `한 리터를 ${m(u.d)}등분해 처음 양을 ${u.part(first)}, ${u.part(second)}로 나타낸다. 두 양의 합은 ${addTrace([first, second], u.d)} L이다.`,
        "옮기기 전 두 병의 양을 통분했다.",
        "옮긴 후 두 양을 통분해서 더해도 된다.",
        "분자와 분모를 각각 더함",
      ),
      mark(
        `옮긴 양은 같은 단위로 ${u.part(move)} L이다. 옮긴 뒤 가 병은 ${u.part(left)} L, 나 병은 ${u.part(right)} L가 된다. 조각 수를 비교하면 ${larger} 병에 더 많이 들어 있다.`,
        "두 병 중 한 병의 옮긴 뒤 양을 맞게 구했다.",
        "가 병에서 나 병으로 옮길 때 처음 차이가 옮긴 양의 두 배만큼 달라짐을 이용해도 된다.",
        "가 병의 양에서도 더함",
      ),
    );
  },
  solve([a, b, c, d, e, k]) {
    const [x, y] = subFrac(a, b, e, k);
    const [z, w] = addFrac(c, d, e, k);
    return `${x * w > z * y ? "가" : "나"} 병, 합 ${f(...addFrac(x, y, z, w))} L`;
  },
});

const routes = family({
  key: "permitted-bridge-pair",
  lesson: 1,
  title: "서로 연결되는 발판 중 가장 긴 길",
  difficulty: "심화중",
  insight:
    "서로 이을 수 있는 짝만 남기고 진분수 합을 구한다. 전체 길이의 상한까지 적용하여 가능한 최대를 고른다.",
  prerequisites: ["e5-1-3-1-c2", "e5-1-4-4-c2"],
  prompt: tex`놀이 길을 만들기 위해 첫 구간 발판 가, 나 중 하나와 끝 구간 발판 다, 라 중 하나를 이어 붙입니다. 가, 나, 다, 라의 길이는 차례로 $\frac{@}{@}$ m, $\frac{@}{@}$ m, $\frac{@}{@}$ m, $\frac{@}{@}$ m입니다. 가와 다는 연결 장치가 맞지 않아 이을 수 없고, 다른 짝은 이을 수 있습니다. 전체 길이가 $\frac{@}{@}$ m를 넘지 않게 가장 길게 만들 때 쓸 발판과 전체 길이를 구하시오.`,
  editions: [
    [3, 8, 2, 5, 1, 3, 1, 4, 5, 7],
    [1, 3, 3, 8, 2, 5, 2, 7, 3, 4],
    [2, 7, 3, 8, 4, 9, 1, 3, 3, 4],
    [3, 8, 3, 10, 5, 12, 4, 9, 4, 5],
  ],
  explain([a, b, c, d, e, h, i, j, k, l]) {
    const u = grid([b, d, h, j]);
    const sizes = [u.at(a, b), u.at(c, d), u.at(e, h), u.at(i, j)];
    const pairs = [
      [0, 3],
      [1, 2],
      [1, 3],
    ];
    const sums = pairs.map(([x, y]) => sizes[x] + sizes[y]);
    const ok = sums.filter((s) => s * l <= k * u.d);
    requireCondition(ok.length >= 2 && ok.length < sums.length);
    const best = uniqueBest(ok, (x) => x);
    const blocked = sizes[0] + sizes[2];
    requireCondition(best < blocked && blocked * l <= k * u.d);
    const [x, y] = pairs[sums.indexOf(best)];
    const name = (p: readonly number[]) => p.map((s) => labels[s]).join("와 ");
    return result(
      `${name([x, y])}, ${u.value(best)} m`,
      mark(
        `첫 발판이 가일 때에는 라만 붙일 수 있고, 나일 때에는 다 또는 라를 붙일 수 있다. 따라서 살필 짝은 ${pairs.map(name).join(", ")}이다.`,
        "이어 붙일 수 없는 가와 다를 제외했다.",
        "첫 구간별로 가능한 끝 발판을 표에 적어도 된다.",
        "가와 다를 후보에 넣음",
      ),
      mark(
        `한 미터를 ${m(u.d)}등분하여 가, 나, 다, 라의 길이를 각각 ${numbers(sizes)}조각으로 나타낸다. ${pairs.map(([r, s]) => `${name([r, s])}를 이으면 ${addTrace([sizes[r], sizes[s]], u.d)} m가 된다.`).join(" ")}`,
        "이을 수 있는 두 짝의 전체 길이를 맞게 구했다.",
        "짝마다 다른 공통분모로 합을 구한 뒤 마지막에 비교해도 된다.",
        "두 구간 중 한 구간의 길이만 비교함",
      ),
      mark(
        `상한인 ${f(k, l)} m 이하인 길이는 ${ok.map(u.value).join(", ")} m이다. 그중 가장 큰 길이는 ${u.value(best)} m이므로 ${name([x, y])}를 잇는다.`,
        "길이 제한에 어긋난 짝을 제외했다.",
        "큰 합부터 상한 이하인지 확인해도 된다.",
        "상한을 넘는 가장 큰 합을 선택함",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j, k, l]) {
    const entries = [
      ["가와 라", addFrac(a, b, i, j)],
      ["나와 다", addFrac(c, d, e, h)],
      ["나와 라", addFrac(c, d, i, j)],
    ] as const;
    const fits = entries.filter(([, [n, den]]) => n * l <= k * den);
    const best = fits.find(([, [p, q]]) =>
      fits.every(([, [r, s]]) => p * s >= r * q),
    );
    requireCondition(best !== undefined);
    const [name, [n, den]] = best;
    return `${name}, ${f(n, den)} m`;
  },
});

const replacements = family({
  key: "fixed-scoop-count",
  lesson: 1,
  title: "정해진 숟갈 수로 맞추는 반죽",
  difficulty: "심화중",
  insight:
    "모두 작은 숟갈일 때의 합을 기준으로 두고, 큰 숟갈 하나로 바꿀 때마다 늘어나는 양을 센다.",
  prerequisites: ["e5-1-3-1-c1", "e4-2-1-2-c2", "e5-1-4-3-c1"],
  prompt: tex`작은 숟갈 한 번의 분량이 $\frac{1}{@}$ kg, 큰 숟갈 한 번의 분량이 $\frac{1}{@}$ kg입니다. 두 숟갈을 각각 한 번 이상 써서 모두 $@$번 덜었더니 반죽이 $\frac{@}{@}$ kg이 되었습니다. 두 숟갈을 각각 몇 번씩 썼는지 풀이 과정과 답을 쓰시오.`,
  editions: [
    [16, 12, 5, 17, 48],
    [20, 15, 6, 22, 60],
    [18, 12, 7, 17, 36],
    [14, 10, 6, 18, 35],
  ],
  explain([p, q, n, a, b]) {
    const u = grid([p, q, b]);
    const small = u.at(1, p),
      big = u.at(1, q),
      goal = u.at(a, b);
    const baseline = n * small,
      step = big - small,
      gap = goal - baseline;
    const count = gap / step;
    requireCondition(
      step > 0 && Number.isInteger(count) && count > 0 && count < n,
    );
    return result(
      `작은 숟갈 ${m(n - count)}번, 큰 숟갈 ${m(count)}번`,
      mark(
        `한 킬로그램을 ${m(u.d)}등분하면 작은 숟갈은 ${m(small)}조각, 큰 숟갈은 ${m(big)}조각이다. 모두 작은 숟갈이라면 ${m(tex`${small}\times${n}=${baseline}`)}조각이다.`,
        "두 숟갈 분량을 같은 크기의 조각으로 나타냈다.",
        "통분한 분수로 작은 숟갈 분량을 반복해 더해도 된다.",
        "숟갈 사용 횟수 대신 분모를 곱함",
      ),
      mark(
        `목표는 ${m(goal)}조각이므로 ${ticks([goal, baseline], "-")}조각을 늘려야 한다. 작은 숟갈을 큰 숟갈로 한 번 바꾸면 ${ticks([big, small], "-")}조각이 늘어난다.`,
        "목표와 모두 작은 숟갈일 때의 차를 구했다.",
        "모두 큰 숟갈일 때부터 바꾸면서 줄어드는 조각 수를 살펴도 된다.",
        "작은 숟갈을 빼지 않고 큰 숟갈의 분량을 통째로 보탬",
      ),
      mark(
        `필요한 바꿈은 ${m(tex`${gap}\div${step}=${count}`)}번이다. 따라서 큰 숟갈을 ${m(count)}번, 작은 숟갈을 ${ticks([n, count], "-")}번 썼다. 바꾸는 횟수마다 전체 양이 일정하게 늘므로 다른 횟수로는 정확히 맞출 수 없다.`,
        "큰 숟갈 횟수는 맞았으나 작은 숟갈 횟수를 밝히지 않았다.",
        "큰 숟갈 횟수별로 두 분량의 합을 표로 만들어 확인해도 된다.",
        "전체 숟갈 수를 늘린 경우를 포함함",
      ),
    );
  },
  solve([p, q, n, a, b]) {
    const matches = range(1, n - 1).filter((x) => {
      const [top, bottom] = addFrac(n - x, p, x, q);
      return top * b === a * bottom;
    });
    requireCondition(matches.length === 1);
    return `작은 숟갈 ${m(n - matches[0])}번, 큰 숟갈 ${m(matches[0])}번`;
  },
});

const receipt = family({
  key: "three-pair-receipts",
  lesson: 1,
  title: "두 장씩 잰 세 종이의 무게",
  difficulty: "심화상",
  insight:
    "세 기록에 각 물건이 두 번씩 실리는 구조에서 전체를 복원하고, 빠진 물건을 기록별로 찾는다.",
  prerequisites: ["e5-1-2-2-c1", "e5-1-2-6-c1", "e5-1-4-3-c1"],
  prompt: tex`서로 다른 우편물 가, 나, 다를 두 개씩 저울에 올렸습니다. 가와 나는 $\frac{@}{@}$ kg, 나와 다는 $\frac{@}{@}$ kg, 다와 가는 $\frac{@}{@}$ kg이었습니다. 우편물 가, 나, 다의 무게를 각각 구하고 세 기록에 맞는 이유를 설명하시오.`,
  editions: [
    [1, 2, 2, 3, 4, 12],
    [3, 5, 3, 4, 11, 20],
    [5, 8, 7, 12, 13, 24],
    [7, 10, 2, 3, 19, 30],
  ],
  explain([a, b, c, d, e, k]) {
    const u = grid([b, d, k]);
    const pair = [u.at(a, b), u.at(c, d), u.at(e, k)];
    const sum = pair.reduce((r, s) => r + s, 0),
      whole = sum / 2;
    requireCondition(Number.isInteger(whole) && pair.every((v) => whole > v));
    const each = [whole - pair[1], whole - pair[2], whole - pair[0]];
    const answer = each
      .map((v, i) => `${labels[i]} ${u.value(v)} kg`)
      .join(", ");
    return result(
      answer,
      mark(
        `가, 나, 다는 세 기록에 각각 두 번 들어 있다. 세 기록을 더하면 세 우편물을 모두 한 번씩 잰 무게의 두 배가 된다. 한 킬로그램을 ${m(u.d)}등분하면 세 기록은 ${pair.map(u.part).join(", ")} kg이다.`,
        "세 물건 중 하나가 두 기록에 있다는 점을 밝혔다.",
        "같은 우편물의 이름에 같은 표시를 해 겹치는 횟수를 찾아도 된다.",
        "세 기록의 합을 세 우편물 무게의 합으로 사용함",
      ),
      mark(
        `세 기록의 조각 수는 ${ticks(pair, "+")}이므로, 실제 전체 무게는 ${m(tex`${sum}\div2=${whole}`)}조각인 ${u.value(whole)} kg이다. 여기에서 나와 다의 기록을 빼면 가는 ${ticks([whole, pair[1]], "-")}조각이 된다.`,
        "세 기록의 합을 통분하여 맞게 구했다.",
        "세 기록에서 같은 우편물의 몫을 짝지어 한 번씩 남겨도 된다.",
        "기록 수인 셋으로 나눔",
      ),
      mark(
        `같은 방법으로 전체에서 다와 가의 기록을 빼면 나는 ${ticks([whole, pair[2]], "-")}조각이고, 가와 나의 기록을 빼면 다는 ${ticks([whole, pair[0]], "-")}조각이다. 차례대로 합을 확인하면 ${ticks([each[0], each[1]], "+")}, ${ticks([each[1], each[2]], "+")}, ${ticks([each[2], each[0]], "+")}조각으로 기록과 일치한다. 따라서 무게는 ${answer}이다.`,
        "가를 제외하고 두 무게 중 하나를 맞게 구했다.",
        "한 무게를 찾은 뒤 그 우편물이 포함된 두 기록에서 빼도 된다.",
        "전체에서 알려고 하는 우편물이 들어 있는 기록을 뺌",
      ),
    );
  },
  solve([a, b, c, d, e, k]) {
    const pair = [
      [a, b],
      [c, d],
      [e, k],
    ] as const;
    return [0, 1, 2]
      .map((i) => {
        const p = pair[i],
          q = pair[(i + 2) % 3],
          missing = pair[(i + 1) % 3];
        const [n, d] = subFrac(
          ...addFrac(p[0], p[1], q[0], q[1]),
          missing[0],
          missing[1],
        );
        return `${labels[i]} ${f(n, 2 * d)} kg`;
      })
      .join(", ");
  },
});

const sums = family({
  key: "two-filter-sum-cards",
  lesson: 1,
  title: "범위와 환산 조건을 모두 만족하는 카드 짝",
  difficulty: "심화상",
  insight:
    "합의 범위로 가능한 분자 짝을 좁히고, 두 번째 눈금에서 정확히 읽히는 합을 가려 빠짐없이 센다.",
  prerequisites: ["e5-1-2-2-c1", "e5-1-4-1-c1", "e5-1-4-4-c2"],
  prompt: tex`빨간 카드는 분모가 $@$인 진분수를 분자마다 한 장씩, 파란 카드는 분모가 $@$인 진분수를 분자마다 한 장씩 적은 것입니다. 모든 분자는 자연수입니다. 색마다 한 장씩 골라 더한 값이 $\frac{@}{@}$보다 크고 $\frac{@}{@}$ 이하여야 합니다. 또한 그 합을 분모가 $@$인 분수로 나타낼 수 있어야 합니다. 가능한 (빨간 카드의 분자, 파란 카드의 분자)를 모두 구하고 몇 짝인지 쓰시오.`,
  editions: [
    [4, 6, 1, 4, 5, 6, 6],
    [5, 6, 1, 5, 19, 20, 10],
    [4, 8, 3, 8, 7, 8, 4],
    [6, 8, 1, 3, 7, 8, 12],
  ],
  explain([b, d, lo, l, hi, h, k]) {
    const u = grid([b, d]);
    const rows = range(1, b - 1).map((a) =>
      range(1, d - 1)
        .map((c) => ({ a, c, t: u.at(a, b) + u.at(c, d) }))
        .filter(({ t }) => t * l > lo * u.d && t * h <= hi * u.d),
    );
    const matches = rows.flat().filter(({ t }) => (t * k) % u.d === 0);
    requireCondition(
      u.d % k === 0 &&
        matches.length > 1 &&
        matches.length < rows.flat().length,
    );
    const pair = ({ a, c }: { a: number; c: number }) => m(`(${a},${c})`);
    const answer = `${matches.map(pair).join(", ")} · ${m(matches.length)}짝`;
    return result(
      answer,
      mark(
        `합은 ${u.unit}씩 모인 양이다. 빨간 분자가 하나 커지면 ${m(u.d / b)}조각, 파란 분자가 하나 커지면 ${m(u.d / d)}조각씩 합이 커진다. 합이 ${f(lo, l)}일 때는 제외하고 ${f(hi, h)}일 때는 포함한다.`,
        "같은 크기의 조각으로 두 카드 값을 바꿨다.",
        "두 카드의 분수를 일일이 통분해 표에 적어도 된다.",
        "아래 끝값과 같은 합을 포함함",
      ),
      mark(
        `빨간 분자를 하나씩 고정하고 파란 분자를 오름차순으로 늘리면 각 줄의 합도 계속 커진다. 범위에 드는 파란 분자를 빨간 분자별로 쓰면 ${rows.map((r, i) => `${m(i + 1)}에서 ${r.length ? numbers(r.map(({ c }) => c)) : "없음"}`).join(", ")}이다.`,
        "범위에 드는 짝을 빨간 분자 하나 이상에 대해 빠짐없이 찾았다.",
        "파란 분자를 하나씩 고정해 빨간 분자를 찾아도 된다.",
        "첫 빨간 분자만 확인함",
      ),
      mark(
        `분모가 ${m(k)}인 분수로 바꿀 때 분자는 자연수여야 한다. 범위에 드는 짝과 합의 조각 수는 ${rows
          .flat()
          .map(({ a, c, t }) => `${pair({ a, c })}는 ${m(t)}조각`)
          .join(
            ", ",
          )}이다. 분모가 ${m(k)}일 때 한 조각은 처음 단위의 ${m(u.d / k)}조각과 같다. 이 수의 배수인 합만 새 분모로 나타낼 수 있다. ${matches.map(({ t, a, c }) => `${pair({ a, c })}에서는 ${m(`${raw(t, u.d)}=${raw((t * k) / u.d, k)}`)}이다`).join(". ")}. 따라서 가능한 짝은 ${m(matches.length)}개이다.`,
        "두 번째 눈금으로 환산되는 합을 하나 이상 찾아 확인했다.",
        "분모가 지정된 분수 중 범위에 드는 수를 먼저 적고 각 수를 만드는 카드 짝을 찾을 수 있다.",
        "범위만 확인하고 모든 짝을 답함",
      ),
    );
  },
  solve([b, d, lo, l, hi, h, k]) {
    const valid: string[] = [];
    for (const a of range(1, b - 1))
      for (const c of range(1, d - 1)) {
        const [n, den] = addFrac(a, b, c, d);
        if (n * l > lo * den && n * h <= hi * den && k % den === 0)
          valid.push(m(`(${a},${c})`));
      }
    return `${valid.join(", ")} · ${m(valid.length)}짝`;
  },
});

export const properAddition = [
  scan,
  transfer,
  routes,
  replacements,
  receipt,
  sums,
];
