import { addFrac } from "@/lib/elementary/math";
import {
  addTrace,
  f,
  family,
  grid,
  labels,
  m,
  mark,
  numbers,
  range,
  requireCondition,
  result,
  tex,
  ticks,
  uniqueBest,
} from "./shared";

const stand = family({
  key: "same-pedestal",
  lesson: 2,
  title: "받침대가 같을 때 더 높은 전시물",
  difficulty: "심화하",
  insight:
    "공통 높이를 제외해 순서를 먼저 정하고 큰 쪽에만 받침대 높이를 더한다.",
  prerequisites: ["e4-2-1-3-c1", "e5-1-4-4-c2"],
  prompt: tex`높이가 같은 받침대 두 개에 작품 가와 나를 하나씩 올립니다. 받침대의 높이는 각각 $@\frac{@}{@}$ m이며, 받침대에 올리기 전 가의 높이는 $@\frac{@}{@}$ m, 나의 높이는 $@\frac{@}{@}$ m입니다. 바닥에서 꼭대기까지 더 높은 작품과 그 높이를 구하되, 두 높이를 모두 더해 보지 않고도 더 높은 쪽을 고를 수 있는 이유를 설명하시오.`,
  editions: [
    [1, 3, 5, 2, 1, 2, 2, 2, 3],
    [2, 5, 8, 1, 5, 6, 1, 3, 4],
    [1, 4, 7, 3, 2, 3, 3, 5, 8],
    [2, 7, 9, 1, 3, 5, 1, 2, 3],
  ],
  explain([o, a, b, x, c, d, y, e, h]) {
    const u = grid([b, d, h]);
    const [stand, first, second] = [
      u.at(a, b, o),
      u.at(c, d, x),
      u.at(e, h, y),
    ];
    requireCondition(first !== second);
    const name = first > second ? "가" : "나";
    const top = first > second ? first : second;
    const part = (stand % u.d) + (top % u.d);
    return result(
      `${name} 작품, ${u.value(stand + top)} m`,
      mark(
        "받침대의 높이가 두 작품에 똑같이 더해지므로 바닥에서 꼭대기까지의 높이 순서는 작품 자체의 높이 순서와 같다.",
        "두 작품에 보태는 높이가 같음을 밝혔다.",
        "높이의 차에서 공통인 받침대 부분이 사라짐을 보일 수 있다.",
        "올려 놓으면 높이 순서가 바뀐다고 생각함",
      ),
      mark(
        `한 미터를 ${m(u.d)}등분하면 가와 나는 각각 ${m(first)}조각과 ${m(second)}조각이다. 따라서 ${name} 작품이 더 높다.`,
        "두 작품을 같은 분모로 고쳤다.",
        "자연수 부분이 같으므로 분수 부분만 통분하여 비교해도 된다.",
        "분모가 큰 작품이 더 높다고 판단함",
      ),
      mark(
        `높은 작품과 받침대의 자연수 부분을 더하면 ${ticks([Math.floor(top / u.d), o], "+")} m, 분수 부분의 합은 ${u.part(top % u.d)}와 ${u.part(stand % u.d)}를 더한 ${u.part(part)} m이다. 분수 부분에서 한 단위를 올려 합하면 ${addTrace([top, stand], u.d)} m이다.`,
        "자연수 부분이나 분수 부분의 합 중 한 가지를 맞게 구했다.",
        "두 높이를 가분수로 고쳐 더할 수 있다.",
        "분수 부분에서 얻은 한 단위를 자연수 부분에 더하지 않음",
      ),
    );
  },
  solve([o, a, b, x, c, d, y, e, h]) {
    const [p, q] = addFrac(o * b + a, b, x * d + c, d);
    const [r, s] = addFrac(o * b + a, b, y * h + e, h);
    return p * s > r * q ? `가 작품, ${f(p, q)} m` : `나 작품, ${f(r, s)} m`;
  },
});

const complement = family({
  key: "whole-unit-first-pair",
  lesson: 2,
  title: "분수 부분을 먼저 한 단위로 맞추는 짝",
  difficulty: "심화하",
  insight:
    "세 대분수 중 분수 부분이 서로 보충하는 두 수를 찾고, 온전한 길이에 마지막 대분수를 합친다.",
  prerequisites: ["e4-2-1-3-c2", "e5-1-4-1-c1"],
  prompt: tex`현수막 테두리용 줄 가, 나, 다의 길이가 차례로 $@\frac{@}{@}$ m, $@\frac{@}{@}$ m, $@\frac{@}{@}$ m입니다. 두 줄을 이어 자연수 미터 길이를 먼저 만들고 나머지 한 줄을 끝에 붙이려고 합니다. 먼저 이어야 할 두 줄과 완성한 길이를 구하시오.`,
  editions: [
    [1, 1, 3, 2, 5, 9, 1, 4, 6],
    [2, 3, 4, 1, 2, 8, 2, 3, 5],
    [3, 2, 5, 1, 5, 8, 2, 9, 15],
    [1, 5, 6, 3, 1, 7, 2, 2, 12],
  ],
  explain([x, a, b, y, c, d, z, e, h]) {
    const u = grid([b, d, h]);
    const parts = [u.at(a, b), u.at(c, d), u.at(e, h)];
    const wholes = [x, y, z];
    const pairs = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 2, 0],
    ];
    const matches = pairs.filter(([i, j]) => parts[i] + parts[j] === u.d);
    requireCondition(matches.length === 1);
    const [i, j, k] = matches[0];
    const name = `${labels[i]}와 ${labels[j]}`;
    const whole = wholes[i] + wholes[j] + 1,
      rest = wholes[k] * u.d + parts[k];
    return result(
      `${name}, ${u.value(whole * u.d + rest)} m`,
      mark(
        `자연수 부분끼리의 합은 언제나 자연수이므로 두 분수 부분의 합이 ${m(1)}이어야 온전한 미터 수가 된다. 한 미터를 ${m(u.d)}등분하면 가, 나, 다의 분수 부분은 차례로 ${numbers(parts)}조각이다.`,
        "분수 부분끼리 더해서 한 단위가 되는 조건을 밝혔다.",
        "각 분수 부분을 한 단위에서 빼 필요한 짝을 찾아도 된다.",
        "자연수 부분만 보고 짝을 선택함",
      ),
      mark(
        `가능한 두 줄씩 분수 부분을 더하면 ${pairs.map(([p, q]) => `${labels[p]}와 ${labels[q]}는 ${ticks([parts[p], parts[q]], "+")}조각`).join(", ")}이다. 한 단위인 ${m(u.d)}조각이 되는 짝은 ${name}뿐이다.`,
        "후보 중 한 짝의 분수 부분 합을 맞게 구했다.",
        "가부터 순서대로 남은 길이와 맞는 분수를 찾아도 된다.",
        "두 분수의 분모를 따로 더함",
      ),
      mark(
        `고른 두 줄은 자연수 부분에 한 단위를 더해 ${ticks([wholes[i], wholes[j], 1], "+")} m가 된다. 남은 ${labels[k]} 줄 ${u.value(rest)} m를 붙이면 ${addTrace([whole * u.d, rest], u.d)} m이다.`,
        "고른 두 줄의 자연수 길이를 맞게 구했다.",
        "세 줄의 전체 길이를 처음부터 차례대로 더해 확인해도 된다.",
        "마지막 줄의 분수 부분을 빼고 답함",
      ),
    );
  },
  solve([x, a, b, y, c, d, z, e, h]) {
    const lengths = [
      [x * b + a, b],
      [y * d + c, d],
      [z * h + e, h],
    ];
    const matches = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 2, 0],
    ].filter(
      ([i, j]) =>
        addFrac(
          lengths[i][0],
          lengths[i][1],
          lengths[j][0],
          lengths[j][1],
        )[1] === 1,
    );
    requireCondition(matches.length === 1);
    const [i, j, k] = matches[0];
    return `${labels[i]}와 ${labels[j]}, ${f(...addFrac(...addFrac(lengths[i][0], lengths[i][1], lengths[j][0], lengths[j][1]), lengths[k][0], lengths[k][1]))} m`;
  },
});

const nozzles = family({
  key: "same-extension-two-windows",
  lesson: 2,
  title: "서로 다른 두 작업대에 맞는 공용 연장 막대",
  difficulty: "심화중",
  insight:
    "한 연장 막대를 두 작업대에 붙인 결과를 따로 조사한다. 두 조건의 공통 후보를 구한다.",
  prerequisites: ["e5-1-3-1-c2", "e5-1-4-4-c2", "e4-2-1-3-c2"],
  prompt: tex`작업대에는 각각 $@\frac{@}{@}$ m, $@\frac{@}{@}$ m 길이의 막대가 놓여 있습니다. 막대 끝에 붙일 공용 연장 막대 가, 나, 다, 라의 길이는 차례로 $@\frac{@}{@}$ m, $@\frac{@}{@}$ m, $@\frac{@}{@}$ m, $@\frac{@}{@}$ m입니다. 첫 작업대에서는 이어 붙인 길이가 $@$ m보다 길어야 하고, 둘째 작업대에서는 $@$ m보다 짧아야 합니다. 두 작업대에서 번갈아 쓸 수 있는 연장 막대와 두 전체 길이를 구하시오.`,
  editions: [
    [2, 2, 3, 3, 1, 4, 1, 1, 4, 1, 1, 3, 1, 2, 5, 1, 4, 5, 4, 5],
    [3, 4, 5, 4, 2, 3, 1, 1, 5, 1, 1, 4, 1, 3, 8, 1, 3, 4, 5, 6],
    [4, 3, 4, 2, 3, 5, 1, 1, 8, 1, 2, 5, 1, 1, 4, 1, 1, 3, 6, 4],
    [1, 5, 6, 3, 3, 4, 1, 1, 7, 1, 1, 5, 1, 1, 4, 1, 1, 3, 3, 5],
  ],
  explain([x, a, b, y, c, d, o, e, h, p, i, j, q, k, l, r, s, t, low, high]) {
    const u = grid([b, d, h, j, l, t]);
    const first = u.at(a, b, x),
      second = u.at(c, d, y);
    const additions = [
      u.at(e, h, o),
      u.at(i, j, p),
      u.at(k, l, q),
      u.at(s, t, r),
    ];
    const options = additions.map((len, index) => ({
      index,
      one: first + len,
      two: second + len,
    }));
    const left = options.filter(({ one }) => one > low * u.d);
    const right = options.filter(({ two }) => two < high * u.d);
    const matches = left.filter((v) => right.includes(v));
    requireCondition(
      matches.length === 1 && left.length > 1 && right.length > 1,
    );
    const pick = matches[0];
    return result(
      `${labels[pick.index]} 막대, 첫 작업대 ${u.value(pick.one)} m, 둘째 작업대 ${u.value(pick.two)} m`,
      mark(
        `한 미터를 ${m(u.d)}등분하여 각 연장 막대를 더한 결과를 비교한다. 첫 작업대의 전체 길이는 가부터 차례로 ${additions.map((v) => addTrace([first, v], u.d)).join(", ")} m이다.`,
        "첫 작업대에서 두 연장 막대를 더한 값을 맞게 구했다.",
        "상한과 하한을 각각 조각 수로 바꾸어 비교해도 된다.",
        "연장 막대만의 길이를 기준과 비교함",
      ),
      mark(
        `둘째 작업대의 전체 길이는 같은 순서로 ${additions.map((v) => addTrace([second, v], u.d)).join(", ")} m이다. 첫 작업대에서 ${m(low)} m보다 긴 것은 ${left.map(({ index }) => labels[index]).join(", ")}이고, 둘째 작업대에서 ${m(high)} m보다 짧은 것은 ${right.map(({ index }) => labels[index]).join(", ")}이다. 기준과 같은 길이는 두 조건 모두에서 제외한다.`,
        "둘째 작업대에서 가능한 막대를 찾았다.",
        "각 작업대의 조건을 통과하면 후보 옆에 표시해도 된다.",
        "기준과 같은 길이를 포함함",
      ),
      mark(
        `양쪽에 공통으로 들어 있는 막대는 ${labels[pick.index]}뿐이다. 이를 사용하면 첫 작업대에서 ${u.value(pick.one)} m, 둘째 작업대에서 ${u.value(pick.two)} m가 된다.`,
        "공통 막대는 찾았으나 두 전체 길이를 쓰지 않았다.",
        "한 작업대에서 통과한 막대만 골라 다른 작업대에 대입해도 된다.",
        "작업대마다 다른 연장 막대를 답함",
      ),
    );
  },
  solve([x, a, b, y, c, d, o, e, h, p, i, j, q, k, l, r, s, t, low, high]) {
    const lengths = [
      [o, e, h],
      [p, i, j],
      [q, k, l],
      [r, s, t],
    ];
    const matches = lengths.flatMap(([n, v, w], i) => {
      const [p, q] = addFrac(x * b + a, b, n * w + v, w);
      const [r, s] = addFrac(y * d + c, d, n * w + v, w);
      return p > low * q && r < high * s
        ? [
            `${labels[i]} 막대, 첫 작업대 ${f(p, q)} m, 둘째 작업대 ${f(r, s)} m`,
          ]
        : [];
    });
    requireCondition(matches.length === 1);
    return matches[0];
  },
});

const exchange = family({
  key: "equal-parcels-by-exchange",
  lesson: 2,
  title: "천 꾸러미 두 개의 조각 바꾸기",
  difficulty: "심화중",
  insight:
    "한 조각씩 서로 바꾸면 두 꾸러미의 차가 바꾼 두 조각의 차만큼 양쪽에서 줄어든다는 관계를 적용한다.",
  prerequisites: ["e5-1-3-1-c1", "e4-2-1-3-c2", "e5-1-4-4-c2"],
  prompt: tex`첫 꾸러미에는 천 가와 나가, 둘째 꾸러미에는 천 다와 라가 들어 있습니다. 가, 나, 다, 라의 길이는 차례로 $@\frac{@}{@}$ m, $@\frac{@}{@}$ m, $@\frac{@}{@}$ m, $@\frac{@}{@}$ m입니다. 두 꾸러미에서 천을 한 조각씩 골라 서로 바꾸어 두 꾸러미의 전체 길이가 같게 되도록 하려고 합니다. 바꿀 두 조각의 짝을 모두 쓰고 바꾼 뒤 한 꾸러미의 전체 길이를 구하시오.`,
  editions: [
    [3, 1, 4, 1, 1, 2, 2, 1, 3, 4, 1, 12],
    [2, 3, 8, 2, 3, 4, 1, 1, 2, 1, 7, 8],
    [4, 1, 2, 2, 2, 5, 3, 3, 5, 5, 7, 10],
    [2, 2, 3, 3, 1, 6, 1, 4, 5, 2, 3, 10],
  ],
  explain([x, a, b, y, c, d, z, e, h, w, i, j]) {
    const u = grid([b, d, h, j]);
    const len = [u.at(a, b, x), u.at(c, d, y), u.at(e, h, z), u.at(i, j, w)];
    const first = len[0] + len[1],
      second = len[2] + len[3];
    const gap = first - second;
    const pairs = [
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
    ];
    const equal = pairs.filter(([p, q]) => 2 * (len[p] - len[q]) === gap);
    requireCondition(gap !== 0 && equal.length === 2);
    const last = (first + second) / 2;
    const names = equal
      .map(([p, q]) => `${labels[p]}와 ${labels[q]}`)
      .join(", ");
    const name = gap > 0 ? "첫" : "둘째";
    return result(
      `${names} · 한 꾸러미 ${u.value(last)} m`,
      mark(
        `한 미터를 ${m(u.d)}등분해 계산하면 첫 꾸러미는 ${addTrace(len.slice(0, 2), u.d)} m, 둘째는 ${addTrace(len.slice(2), u.d)} m가 된다. ${name} 꾸러미가 ${m(Math.abs(gap))}조각만큼 더 길다.`,
        "두 꾸러미 중 한 꾸러미의 처음 합을 맞게 구했다.",
        "각 꾸러미의 자연수 부분과 분수 부분을 따로 더해도 된다.",
        "개별 천 중 가장 긴 한 조각만 보고 판단함",
      ),
      mark(
        `긴 꾸러미는 줄고 짧은 꾸러미는 같은 양만큼 늘어나므로 바꾸는 두 조각의 차가 처음 차의 절반인 ${m(Math.abs(gap) / 2)}조각이어야 한다. 바꾼 뒤에는 원래 길었던 꾸러미에서 더 긴 조각이 빠져야 한다.`,
        "한 꾸러미는 줄고 다른 꾸러미는 늘어나는 것을 설명했다.",
        "바꾼 뒤의 길이는 같은 값이므로 전체를 둘로 나누어 각 목표 길이를 먼저 구해도 된다.",
        "처음 차만큼 한쪽만 줄이면 된다고 생각함",
      ),
      mark(
        `바꿀 두 조각의 길이를 조각 수로 쓰면 ${pairs.map(([p, q]) => `${labels[p]}와 ${labels[q]}는 ${m(len[p])}와 ${m(len[q])}`).join(", ")}이다. 필요한 차와 방향을 맞추는 짝은 ${names}이다. 바꿔도 전체 길이는 그대로여서 한 꾸러미는 ${m(tex`(${first}+${second})\div2=${last}`)}조각, 곧 ${u.value(last)} m이다.`,
        "가능한 바꿈 중 하나와 한 꾸러미의 길이를 구했다.",
        "네 가지 교환 결과를 각각 더해 두 합이 같은 경우를 골라도 된다.",
        "길이 차는 맞지만 방향이 반대인 짝을 고름",
      ),
    );
  },
  solve([x, a, b, y, c, d, z, e, h, w, i, j]) {
    const len = [
      [x * b + a, b],
      [y * d + c, d],
      [z * h + e, h],
      [w * j + i, j],
    ];
    const valid: string[] = [];
    let answer = "";
    for (const [p, q, r, s] of [
      [0, 2, 1, 3],
      [0, 3, 1, 2],
      [1, 2, 0, 3],
      [1, 3, 0, 2],
    ]) {
      const [a, b] = addFrac(len[q][0], len[q][1], len[r][0], len[r][1]);
      const [c, d] = addFrac(len[p][0], len[p][1], len[s][0], len[s][1]);
      if (a * d === c * b) {
        valid.push(`${labels[p]}와 ${labels[q]}`);
        answer = `한 꾸러미 ${f(a, b)} m`;
      }
    }
    return `${valid.join(", ")} · ${answer}`;
  },
});

const stops = family({
  key: "checkpoints-in-an-order",
  lesson: 2,
  title: "두 중간 기록을 만족하는 견학 순서",
  difficulty: "심화상",
  insight:
    "셋째 기록으로 마지막 방문지를 정하고 둘째 기록으로 처음 두 방문지의 짝을 걸러 순서를 모두 복원한다.",
  prerequisites: ["e5-1-3-1-c2", "e5-1-4-4-c2", "e4-2-1-3-c2"],
  prompt: tex`견학 장소 가, 나, 다, 라에서 각각 $@\frac{@}{@}$시간, $@\frac{@}{@}$시간, $@\frac{@}{@}$시간, $@\frac{@}{@}$시간씩 관람했습니다. 각 장소에 한 번씩 갔으며 이동 시간은 관람 시간에 넣지 않습니다. 두 곳을 마쳤을 때 관람 시간의 합은 $@$시간보다 많았고, 세 곳을 마쳤을 때의 합은 $@\frac{@}{@}$시간이었습니다. 가능한 견학 순서를 빠짐없이 쓰시오.`,
  editions: [
    [1, 1, 2, 2, 1, 3, 2, 3, 4, 1, 3, 5, 4, 6, 7, 12],
    [2, 1, 2, 1, 2, 3, 3, 1, 4, 1, 3, 5, 4, 5, 23, 30],
    [1, 5, 6, 2, 1, 4, 3, 1, 2, 2, 3, 5, 5, 7, 14, 15],
    [3, 1, 2, 1, 3, 4, 1, 1, 3, 2, 5, 6, 5, 6, 7, 12],
  ],
  explain([x, a, b, y, c, d, z, e, h, w, i, j, low, o, p, q]) {
    const u = grid([b, d, h, j, q]);
    const len = [u.at(a, b, x), u.at(c, d, y), u.at(e, h, z), u.at(i, j, w)];
    const three = u.at(p, q, o),
      total = len.reduce((acc, v) => acc + v, 0);
    const last = len.indexOf(total - three);
    requireCondition(last >= 0 && new Set(len).size === 4);
    const remaining = range(0, 3).filter((v) => v !== last);
    const pairs = remaining.flatMap((start) =>
      remaining.filter((v) => start < v).map((second) => [start, second]),
    );
    const good = pairs.filter(
      ([start, second]) => len[start] + len[second] > low * u.d,
    );
    requireCondition(good.length > 0 && good.length < 3);
    const orders = good
      .flatMap(([a, b]) => {
        const c = remaining.find((x) => x !== a && x !== b);
        requireCondition(c !== undefined);
        return [
          [a, b, c, last],
          [b, a, c, last],
        ];
      })
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return result(
      orders.map((order) => order.map((i) => labels[i]).join(" → ")).join(", "),
      mark(
        `네 곳을 모두 관람하면 ${addTrace(len, u.d)}시간이다. 세 곳을 마쳤을 때의 ${u.value(three)}시간을 전체에서 빼면 ${ticks([total, three], "-")}조각이 남는다. 한 조각은 ${u.unit}시간이고, 이만큼 관람하는 장소는 ${labels[last]}뿐이므로 마지막 장소가 정해진다.`,
        "네 곳의 전체 시간을 맞게 구했다.",
        "세 곳씩 더해서 기록과 맞지 않는 세 묶음을 지워도 된다.",
        "세 곳의 합을 마지막 방문지의 관람 시간으로 봄",
      ),
      mark(
        `남은 세 곳 중 두 곳씩 합하면 ${pairs.map(([a, b]) => `${labels[a]}와 ${labels[b]}는 ${addTrace([len[a], len[b]], u.d)}시간`).join(", ")}이다. ${m(low)}시간보다 많은 두 곳의 짝은 ${good.map(([a, b]) => `${labels[a]}와 ${labels[b]}`).join(", ")}이다.`,
        "남은 세 곳 중 적어도 두 짝의 합을 맞게 구했다.",
        "셋째 장소를 정해 놓고 세 곳의 시간에서 그 장소의 시간을 빼 처음 두 곳의 합을 비교해도 된다.",
        "이미 마지막으로 정한 장소를 처음 두 곳 후보에 넣음",
      ),
      mark(
        `고른 두 곳은 순서를 바꿔도 같은 시간이 걸린다. 두 곳을 다녀온 뒤에는 남은 한 곳을 거쳐 마지막 ${labels[last]}에 간다. 따라서 가능한 순서는 ${orders.map((order) => order.map((i) => labels[i]).join(" → ")).join(", ")}이다.`,
        "기록과 맞는 순서를 한 가지 이상 썼다.",
        "둘째 장소까지의 기록과 셋째 장소까지의 기록을 순서별로 다시 확인해도 된다.",
        "처음 두 곳을 한 순서로만 셈",
      ),
    );
  },
  solve([x, a, b, y, c, d, z, e, h, w, i, j, low, o, p, q]) {
    const lengths = [
      [x * b + a, b],
      [y * d + c, d],
      [z * h + e, h],
      [w * j + i, j],
    ];
    const orders: string[] = [];
    for (const u of range(0, 3))
      for (const v of range(0, 3)) {
        if (u === v) continue;
        const [a, b] = addFrac(
          lengths[u][0],
          lengths[u][1],
          lengths[v][0],
          lengths[v][1],
        );
        if (a <= low * b) continue;
        for (const c of range(0, 3).filter((k) => k !== u && k !== v)) {
          const [n, d] = addFrac(a, b, lengths[c][0], lengths[c][1]);
          if (n * q === (o * q + p) * d)
            orders.push(
              [u, v, c, 6 - u - v - c].map((k) => labels[k]).join(" → "),
            );
        }
      }
    return orders.join(", ");
  },
});

const modules = family({
  key: "parts-and-fasteners-budget",
  lesson: 2,
  title: "고정 고리와 길이 제한이 함께 있는 경사판",
  difficulty: "심화상",
  insight:
    "같은 종류의 판을 여러 장 쓸 수 있으므로 고리 조건으로 종류별 최대 개수를 구하고 그 안에서 길이를 최적화한다.",
  prerequisites: ["e5-1-1-3-c1", "e5-1-3-1-c2", "e5-1-4-4-c2"],
  prompt: tex`경사판을 만들 때 길이 $@\frac{@}{@}$ m인 짧은 판과 $@\frac{@}{@}$ m인 긴 판을 각각 한 장 이상 이어 씁니다. 짧은 판 한 장에는 고리가 $@$개, 긴 판 한 장에는 $@$개가 필요합니다. 고리는 모두 $@$개 있고 판을 자를 수 없습니다. 길이 합이 $@\frac{@}{@}$ m를 넘지 않도록 만들 때, 가장 길게 만들기 위해 쓸 짧은 판과 긴 판의 수 및 전체 길이를 구하시오.`,
  editions: [
    [1, 1, 4, 2, 1, 3, 1, 4, 9, 7, 1, 4],
    [1, 2, 5, 2, 1, 4, 3, 4, 18, 9, 1, 4],
    [1, 3, 8, 2, 2, 5, 1, 3, 8, 8, 3, 4],
    [2, 1, 6, 3, 1, 4, 1, 3, 9, 15, 1, 4],
  ],
  explain([x, a, b, y, c, d, p, q, budget, o, i, j]) {
    const u = grid([b, d, j]);
    const short = u.at(a, b, x),
      long = u.at(c, d, y),
      cap = u.at(i, j, o);
    const branches = range(1, Math.floor((budget - p) / q)).map((n) => {
      const allowed = Math.floor((budget - n * q) / p);
      const byLength = Math.floor((cap - n * long) / short);
      const k = Math.max(0, Math.min(allowed, byLength));
      return { n, allowed, k, length: n * long + k * short };
    });
    const feasible = branches.filter(({ k }) => k > 0);
    requireCondition(
      feasible.length >= 2 && branches.some(({ k, allowed }) => k < allowed),
    );
    const best = uniqueBest(feasible, ({ length }) => length);
    return result(
      `짧은 판 ${m(best.k)}장, 긴 판 ${m(best.n)}장, 전체 ${u.value(best.length)} m`,
      mark(
        `짧은 판을 적어도 한 장 쓰므로 고리 ${m(p)}개는 남겨야 한다. 긴 판 한 장에는 고리 ${m(q)}개가 들어 긴 판은 ${m(branches.length)}장까지만 가능하다. 긴 판 개수별로 고리만 따져 짧은 판을 최대 몇 장 쓸 수 있는지 쓰면 ${branches.map(({ n, allowed }) => `${m(n)}장일 때 ${m(allowed)}장`).join(", ")}이다.`,
        "긴 판에 쓸 수 있는 고리의 개수를 맞게 구했다.",
        "고리 개수가 모자라기 전까지 두 판 개수를 표에 적어도 된다.",
        "짧은 판을 한 장도 쓰지 않는 경우를 포함함",
      ),
      mark(
        `한 미터를 ${m(u.d)}등분하면 짧은 판은 ${m(short)}조각, 긴 판은 ${m(long)}조각, 길이 상한은 ${m(cap)}조각이다. 긴 판 수를 고정하면 짧은 판이 많을수록 길어진다. 두 제한을 모두 지키며 짧은 판을 가장 많이 쓰면 ${branches.map(({ n, allowed, k }) => `긴 판이 ${m(n)}장일 때 ${k ? `짧은 판 ${m(k)}장` : "불가능"}${k < allowed && k > 0 ? `이다. 짧은 판을 한 장 더 쓰면 ${ticks([n * long, (k + 1) * short], "+")}조각으로 상한을 넘는다` : ""}`).join(", ")}.`,
        "긴 판 개수 한 가지에서 두 제한을 모두 확인했다.",
        "긴 판을 먼저 넣고 남은 길이와 고리로 짧은 판을 한 장씩 더해도 된다.",
        "길이 상한과 고리 중 하나만 확인함",
      ),
      mark(
        `가능한 경우의 최대 길이를 한 가지씩 비교하면 ${feasible.map(({ n, k, length }) => `긴 판 ${m(n)}장에서 ${ticks([n * long, k * short], "+")}조각인 ${u.value(length)} m`).join(", ")}이다. 가장 큰 길이는 ${u.value(best.length)} m이며, 그때 짧은 판은 ${m(best.k)}장, 긴 판은 ${m(best.n)}장이다.`,
        "가능한 길이를 적어도 두 가지 구했다.",
        "고리가 모자라거나 길이가 큰 경우를 표시하고 남은 전체 후보의 합을 비교해도 된다.",
        "짧은 판의 개수가 가장 많은 경우를 곧바로 고름",
      ),
    );
  },
  solve([x, a, b, y, c, d, p, q, budget, o, i, j]) {
    const choices = range(1, Math.floor(budget / p)).flatMap((k) =>
      range(1, Math.floor(budget / q)).flatMap((n) => {
        const [top, den] = addFrac(k * (x * b + a), b, n * (y * d + c), d);
        return k * p + n * q <= budget && top * j <= (o * j + i) * den
          ? [{ k, n, top, den }]
          : [];
      }),
    );
    const opt = choices.find(({ top, den }) =>
      choices.every((r) => top * r.den >= r.top * den),
    );
    requireCondition(opt !== undefined);
    return `짧은 판 ${m(opt.k)}장, 긴 판 ${m(opt.n)}장, 전체 ${f(opt.top, opt.den)} m`;
  },
});

export const mixedAddition = [
  stand,
  complement,
  nozzles,
  exchange,
  stops,
  modules,
];
