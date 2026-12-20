import { addFrac, subFrac } from "@/lib/elementary/math";
import {
  diffTrace,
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

const sameTrim = family({
  key: "subtract-the-same-strip",
  lesson: 3,
  title: "같은 길이를 잘라 내도 그대로인 길이 차",
  difficulty: "심화하",
  insight:
    "두 길이에서 공통으로 빠지는 양이 차를 바꾸지 않는다는 점을 사용해 차와 개별 길이를 각각 구한다.",
  prerequisites: ["e4-2-1-2-c2", "e5-1-4-4-c2"],
  prompt: tex`가 띠의 길이는 $\frac{@}{@}$ m이고 나 띠의 길이는 $\frac{@}{@}$ m입니다. 두 띠의 한쪽 끝에서 각각 $\frac{@}{@}$ m씩 잘라 냈습니다. 남은 두 띠 중 더 긴 띠와 그 길이, 남은 두 띠의 길이 차를 구하시오. 길이 차를 구할 때 남은 두 길이를 모두 계산할 필요가 없는 이유도 쓰시오.`,
  editions: [
    [5, 8, 2, 3, 1, 4],
    [7, 10, 5, 8, 2, 5],
    [3, 5, 5, 7, 1, 5],
    [9, 14, 7, 12, 2, 7],
  ],
  explain([a, b, c, d, e, h]) {
    const u = grid([b, d, h]),
      first = u.at(a, b),
      second = u.at(c, d),
      cut = u.at(e, h);
    requireCondition(first !== second && cut < Math.min(first, second));
    const high = Math.max(first, second),
      low = Math.min(first, second),
      name = first > second ? "가" : "나";
    return result(
      `${name} 띠 ${u.value(high - cut)} m, 차 ${u.value(high - low)} m`,
      mark(
        "자르려는 끝을 나란히 맞추면 처음 길이의 차는 긴 띠가 반대쪽으로 더 튀어나온 부분이다. 맞춘 쪽에서 두 띠를 같은 길이만큼 자르면 그 부분의 길이는 그대로이므로 어느 쪽이 더 긴지도 바뀌지 않는다.",
        "두 띠에서 같은 길이를 잘랐음을 설명했다.",
        "두 길이의 조각 수에서 같은 수를 빼도 분자 차이가 유지됨을 보여도 된다.",
        "잘라 낸 양만큼 길이 차가 줄었다고 판단함",
      ),
      mark(
        `처음 두 띠를 같은 크기의 ${u.unit} m 조각으로 나타내면 가는 ${m(first)}조각, 나는 ${m(second)}조각이다. ${name} 띠가 더 길고, 두 띠의 차는 ${diffTrace(high, low, u.d)} m이다.`,
        "어느 띠가 처음에 더 길었는지 판단했다.",
        "두 띠의 처음 길이만 통분해 차를 구해도 된다.",
        "두 띠의 처음 길이를 더함",
      ),
      mark(
        `더 긴 ${name} 띠에서 잘라 낸 부분은 ${u.value(cut)} m이다. 남은 길이는 ${diffTrace(high, cut, u.d)} m이다.`,
        "더 긴 띠의 처음 길이에서 자른 길이를 빼야 함을 밝혔다.",
        "가와 나의 남은 길이를 각각 구해 대조해도 된다.",
        "잘라 내기 전의 길이를 그대로 답함",
      ),
    );
  },
  solve([a, b, c, d, e, h]) {
    const [p, q] = subFrac(a, b, e, h),
      [r, s] = subFrac(c, d, e, h);
    return p * s > r * q
      ? `가 띠 ${f(p, q)} m, 차 ${f(...subFrac(p, q, r, s))} m`
      : `나 띠 ${f(r, s)} m, 차 ${f(...subFrac(r, s, p, q))} m`;
  },
});

const positions = family({
  key: "two-offset-starts",
  lesson: 3,
  title: "출발 눈금이 다른 두 상승 구간",
  difficulty: "심화하",
  insight:
    "도착 읽기만 비교하는 오류를 피하려고 각 구간의 시작 읽기를 먼저 제거하고 두 상승량을 비교한다.",
  prerequisites: ["e4-2-1-2-c1", "e5-1-4-4-c2"],
  prompt: tex`물높이 관찰 기록에서 가 통의 물높이는 $\frac{@}{@}$ m에서 $\frac{@}{@}$ m로, 나 통의 물높이는 $\frac{@}{@}$ m에서 $\frac{@}{@}$ m로 높아졌습니다. 어느 통의 물높이가 더 많이 높아졌고, 두 통의 높아진 정도는 몇 미터 차이 나는지 풀이 과정과 답을 쓰시오.`,
  editions: [
    [1, 8, 3, 5, 1, 3, 7, 10],
    [2, 9, 3, 4, 1, 10, 7, 10],
    [1, 6, 5, 8, 1, 3, 3, 4],
    [1, 4, 7, 8, 1, 10, 4, 5],
  ],
  explain([a, b, c, d, e, h, i, j]) {
    const u = grid([b, d, h, j]);
    const start = u.at(a, b),
      end = u.at(c, d),
      other = u.at(e, h),
      last = u.at(i, j);
    const one = end - start,
      two = last - other;
    requireCondition(
      one > 0 && two > 0 && one !== two && (end - last) * (one - two) < 0,
    );
    const name = one > two ? "가" : "나";
    return result(
      `${name} 통, ${u.value(Math.abs(one - two))} m 차이`,
      mark(
        `두 통의 처음 높이가 다르므로 나중 높이만 보면 높아진 정도를 알 수 없다. 가 통에서 실제 높아진 양은 나중 높이에서 처음 높이를 뺀 ${diffTrace(end, start, u.d)} m이다.`,
        "나중 높이에서 처음 높이를 빼야 한다고 설명했다.",
        "가 통에서 두 눈금 사이 간격을 같은 크기의 조각으로 세어도 된다.",
        "가 통의 나중 높이를 올라간 양으로 봄",
      ),
      mark(
        `나 통도 자신의 처음 높이를 기준으로 삼는다. 높아진 양은 ${diffTrace(last, other, u.d)} m이다.`,
        "나 통의 뺄셈식을 세웠다.",
        "나 통의 처음 높이에 얼마를 보태야 나중 높이가 되는지 셀 수 있다.",
        "가 통의 처음 높이를 나 통에도 사용함",
      ),
      mark(
        `두 상승량을 ${u.unit} m 조각으로 비교하면 가는 ${m(one)}조각, 나는 ${m(two)}조각이다. 더 많이 높아진 쪽은 ${name} 통이고, 차는 ${diffTrace(Math.max(one, two), Math.min(one, two), u.d)} m이다.`,
        "더 많이 높아진 통을 맞게 선택했다.",
        "처음 높이 차와 나중 높이 차를 같은 단위로 대조해도 된다.",
        "두 통의 나중 높이끼리 뺌",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j]) {
    const [p, q] = subFrac(c, d, a, b),
      [r, s] = subFrac(i, j, e, h);
    return p * s > r * q
      ? `가 통, ${f(...subFrac(p, q, r, s))} m 차이`
      : `나 통, ${f(...subFrac(r, s, p, q))} m 차이`;
  },
});

const nearest = family({
  key: "closest-remaining-width",
  lesson: 3,
  title: "목표 눈금에 가장 가까운 남은 폭",
  difficulty: "심화중",
  insight:
    "같은 폭에서 후보마다 다른 양을 덜어 낸다. 목표보다 작은 경우와 큰 경우의 차를 함께 비교한다.",
  prerequisites: ["e5-1-4-4-c2", "e5-1-3-1-c2"],
  prompt: tex`폭이 $\frac{@}{@}$ m인 천을 준비했습니다. 기계 가, 나, 다 중 하나를 쓰면 가장자리에서 차례로 $\frac{@}{@}$ m, $\frac{@}{@}$ m, $\frac{@}{@}$ m의 폭이 떨어져 나갑니다. 남은 폭이 기준인 $\frac{@}{@}$ m에 가장 가까워지는 기계와 그때 남은 폭을 구하시오. 남은 폭은 기준보다 작아도 됩니다.`,
  editions: [
    [7, 8, 1, 5, 1, 4, 3, 10, 49, 80],
    [5, 6, 3, 10, 7, 20, 3, 8, 1, 2],
    [9, 10, 3, 8, 2, 5, 9, 20, 13, 25],
    [8, 9, 2, 9, 1, 4, 1, 3, 5, 8],
  ],
  explain([a, b, c, d, e, h, i, j, k, l]) {
    const u = grid([b, d, h, j, l]);
    const source = u.at(a, b),
      goal = u.at(k, l);
    const cuts = [u.at(c, d), u.at(e, h), u.at(i, j)];
    const options = cuts.map((cut, id) => ({
      id,
      left: source - cut,
      gap: Math.abs(source - cut - goal),
    }));
    requireCondition(
      options.some(({ left }) => left > goal) &&
        options.some(({ left }) => left < goal) &&
        options.every(({ gap }) => gap > 0),
    );
    const winner = uniqueBest(options, ({ gap }) => -gap);
    return result(
      `${labels[winner.id]} 기계, ${u.value(winner.left)} m`,
      mark(
        `처음 폭에서 떨어져 나간 폭을 빼야 남은 폭을 알 수 있다. 기계별로 계산하면 ${options.map(({ id }) => `${labels[id]}는 ${diffTrace(source, cuts[id], u.d)} m`).join(", ")}이다.`,
        "두 기계의 남은 폭을 맞게 구했다.",
        "통분한 뒤 공통 조각 수로 남은 폭을 나타내도 된다.",
        "떨어져 나간 폭끼리만 비교함",
      ),
      mark(
        `기준과의 차는 남은 폭이 기준보다 큰 때에는 남은 폭에서, 작은 때에는 기준에서 뺀다. ${options.map(({ id, left }) => `${labels[id]}의 남은 폭은 기준보다 ${diffTrace(Math.max(goal, left), Math.min(goal, left), u.d)} m ${left > goal ? "크다" : "작다"}`).join(". ")}.`,
        "기준보다 큰 경우와 작은 경우에서 뺄셈의 순서를 맞게 정했다.",
        "두 폭을 수직선에 나타내어 기준에서의 거리를 비교해도 된다.",
        "기준을 넘지 않는 기계만 확인함",
      ),
      mark(
        `기준과의 차를 ${u.unit} m 조각으로 보면 가, 나, 다는 차례로 ${numbers(options.map(({ gap }) => gap))}조각이다. 가장 작은 차는 ${labels[winner.id]}의 차이므로 그 기계를 사용하며 남은 폭은 ${u.value(winner.left)} m이다.`,
        "차가 가장 작은 기계를 맞게 선택했다.",
        "목표 폭을 남기려면 덜어야 하는 폭을 먼저 구한 뒤 각 기계의 덜어 내는 폭과 비교해도 된다.",
        "남은 폭이 가장 큰 기계를 선택함",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j, k, l]) {
    const [idealN, idealD] = subFrac(a, b, k, l);
    const candidates = [
      [c, d],
      [e, h],
      [i, j],
    ].map(([n, den], id) => {
      const [p, q] = subFrac(n, den, idealN, idealD);
      return { id, n, den, gap: Math.abs(p), base: q };
    });
    const opt = candidates.find(({ gap, base }) =>
      candidates.every((r) => gap * r.base <= r.gap * base),
    );
    requireCondition(opt !== undefined);
    return `${labels[opt.id]} 기계, ${f(...subFrac(a, b, opt.n, opt.den))} m`;
  },
});

const twoWindows = family({
  key: "same-cut-two-remainders",
  lesson: 3,
  title: "두 경계에 맞춰 같은 길이로 덜어 내기",
  difficulty: "심화중",
  insight:
    "한 나머지의 최댓값은 잘라 내는 양의 최솟값으로, 다른 나머지의 최솟값은 그 양의 최댓값으로 바뀐다.",
  prerequisites: ["e5-1-4-1-c1", "e5-1-4-4-c2"],
  prompt: tex`길이가 $\frac{@}{@}$ m인 가 띠와 $\frac{@}{@}$ m인 나 띠에서 같은 길이를 한 번씩 잘라 냅니다. 가 띠에는 $\frac{@}{@}$ m 이하가 남아야 하고 나 띠에는 $\frac{@}{@}$ m보다 많이 남아야 합니다. 자르는 길이는 $\frac{1}{@}$ m의 자연수 배입니다. 가능한 한 번의 길이를 모두 구하시오.`,
  editions: [
    [5, 6, 4, 5, 7, 12, 3, 10, 10],
    [7, 8, 5, 6, 1, 2, 1, 4, 12],
    [4, 5, 9, 10, 11, 20, 3, 8, 8],
    [3, 4, 5, 6, 7, 12, 5, 12, 18],
  ],
  explain([a, b, c, d, e, h, i, j, k]) {
    const u = grid([b, d, h, j, k]);
    const start = u.at(a, b),
      other = u.at(c, d),
      limit = u.at(e, h),
      floor = u.at(i, j);
    const low = start - limit,
      high = other - floor,
      step = u.d / k;
    const picks = range(Math.ceil(low / step), Math.ceil(high / step) - 1);
    requireCondition(
      low > 0 &&
        high < start &&
        picks.length >= 2 &&
        (low % step === 0 || high % step === 0),
    );
    const answer = picks.map((v) => `${f(v, k)} m`).join(", ");
    return result(
      answer,
      mark(
        `가 띠를 ${u.value(limit)} m까지 줄이려면 ${diffTrace(start, limit, u.d)} m를 잘라 내야 한다. 더 짧게 잘라 내면 나머지가 기준보다 길므로 적어도 이만큼 잘라야 한다.`,
        "가 띠에서 필요한 자른 양을 구했다.",
        "가 띠의 나머지 길이에 자른 양을 다시 더해 경계를 확인해도 된다.",
        "가 띠에서 남아야 하는 길이를 자를 길이로 봄",
      ),
      mark(
        `나 띠에서 ${diffTrace(other, floor, u.d)} m를 자르면 ${u.value(floor)} m만 남는다. 나 띠에는 이보다 많이 남아야 하므로 자르는 양은 이 경계보다 작아야 한다.`,
        "나 띠에서 자를 수 있는 양의 경계를 구했다.",
        "나 띠의 눈금에서 기준까지의 거리를 같은 조각 수로 세어도 된다.",
        "나 띠의 남은 길이가 기준과 같은 경우를 허용함",
      ),
      mark(
        `한 미터를 ${m(u.d)}등분하면 자르는 길이는 ${m(step)}조각씩 늘어난다. ${m(low)}조각 이상이면서 ${m(high)}조각보다 적은 배수는 ${numbers(picks.map((v) => v * step))}조각이다. 따라서 가능한 길이는 ${answer}이다.`,
        "두 범위에 공통으로 들어가는 자름 길이를 한 가지 이상 찾았다.",
        "가능한 눈금마다 두 띠의 나머지를 직접 계산해도 된다.",
        "둘 중 한 조건만 통과한 길이도 포함함",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j, k]) {
    return range(1, k - 1)
      .filter((v) => {
        const [x, y] = subFrac(a, b, v, k),
          [z, w] = subFrac(c, d, v, k);
        return x > 0 && x * h <= e * y && z * j > i * w;
      })
      .map((v) => `${f(v, k)} m`)
      .join(", ");
  },
});

const pairing = family({
  key: "discarded-tabs-matching",
  lesson: 3,
  title: "남은 길이 기록으로 잘라 낸 조각 짝짓기",
  difficulty: "심화상",
  insight:
    "각 색의 나머지를 만드는 후보를 먼저 모은 뒤 잘라 낸 조각과 기록을 서로 한 번만 쓰는 제약으로 전체 짝을 복원한다.",
  prerequisites: ["e5-1-3-1-c2", "e5-1-4-4-c2", "e4-2-1-2-c2"],
  prompt: tex`길이가 차례로 $\frac{@}{@}$ m, $\frac{@}{@}$ m, $\frac{@}{@}$ m인 원래 띠 가, 나, 다가 있습니다. 각 띠에서 한 조각씩 잘랐습니다. 잘라 낸 조각은 짧은 순서로 $\frac{@}{@}$ m, $\frac{@}{@}$ m, $\frac{@}{@}$ m이고, 남은 길이는 짧은 순서로 $\frac{@}{@}$ m, $\frac{@}{@}$ m, $\frac{@}{@}$ m입니다. 가, 나, 다에서 잘라 낸 조각의 길이를 각각 구하시오.`,
  editions: [
    [5, 12, 1, 2, 7, 12, 1, 6, 1, 4, 1, 3, 1, 12, 1, 4, 5, 12],
    [3, 8, 1, 2, 9, 16, 1, 8, 1, 4, 5, 16, 3, 16, 1, 4, 5, 16],
    [2, 5, 11, 20, 13, 20, 1, 10, 1, 4, 7, 20, 1, 5, 3, 10, 2, 5],
    [7, 18, 4, 9, 11, 18, 1, 9, 1, 6, 1, 3, 1, 9, 5, 18, 4, 9],
  ],
  explain([a, b, c, d, e, h, i, j, k, l, p, q, r, s, t, v, x, y]) {
    const u = grid([b, d, h, j, l, q, s, v, y]);
    const origins = [u.at(a, b), u.at(c, d), u.at(e, h)];
    const cuts = [u.at(i, j), u.at(k, l), u.at(p, q)];
    const keeps = [u.at(r, s), u.at(t, v), u.at(x, y)];
    requireCondition(
      cuts[0] < cuts[1] &&
        cuts[1] < cuts[2] &&
        keeps[0] < keeps[1] &&
        keeps[1] < keeps[2],
    );
    const rows = origins.map((o) => cuts.map((k) => o - k));
    const options = rows.map((row) =>
      range(0, 2).filter((i) => keeps.includes(row[i])),
    );
    const out = options[0].flatMap((a) =>
      options[1].flatMap((b) =>
        options[2].flatMap((c) => {
          const remainders = [rows[0][a], rows[1][b], rows[2][c]];
          return new Set([a, b, c]).size === 3 && new Set(remainders).size === 3
            ? [[a, b, c]]
            : [];
        }),
      ),
    );
    requireCondition(
      out.length === 1 && options.filter((o) => o.length > 1).length >= 2,
    );
    const answer = out[0]
      .map((cut, i) => `${labels[i]} ${u.value(cuts[cut])} m`)
      .join(", ");
    return result(
      answer,
      mark(
        `한 미터를 ${m(u.d)}등분한다. 자른 길이는 짧은 순서로 ${numbers(cuts)}조각이고 나머지 기록은 ${numbers(keeps)}조각이다. ${rows.map((row, i) => `${labels[i]}의 원래 길이는 ${m(origins[i])}조각이다. 세 길이를 하나씩 빼면 ${cuts.map((cut) => ticks([origins[i], cut], "-")).join(", ")}조각이다.`).join(" ")}`,
        "한 띠에 대해 세 자른 길이에 따른 나머지를 모두 계산했다.",
        "나머지 기록에 잘라 낸 길이를 더하여 원래 띠와 일치하는지 봐도 된다.",
        "원래 띠의 길이에서 같은 조각을 계속 잘라 냄",
      ),
      mark(
        `기록에 있는 나머지를 만드는 후보만 남긴다. ${options.map((row, i) => `${labels[i]}는 ${row.map((k) => `${u.value(cuts[k])} m를 잘라 ${u.value(rows[i][k])} m가 남는 경우`).join(" 또는 ")}`).join(", ")}이다.`,
        "한 띠에서 기록에 없는 후보를 제외했다.",
        "원래 띠별 가능한 자름과 나머지의 짝을 표로 적어도 된다.",
        "남은 길이의 순서를 가, 나, 다 순서로 착각함",
      ),
      mark(
        `${options[0]
          .map((a) => {
            const tests = options[1].map((b) => {
              if (a === b || rows[0][a] === rows[1][b])
                return `나를 ${u.value(cuts[b])} m로 고르면 조각이나 나머지 기록이 겹친다`;
              const c = 3 - a - b;
              return `나를 ${u.value(cuts[b])} m로 고르면 다에서 ${u.value(cuts[c])} m를 잘라야 하며, 다의 나머지 ${u.value(rows[2][c])} m는 ${out[0][0] === a && out[0][1] === b ? "아직 쓰지 않은 기록과 맞는다" : "아직 쓰지 않은 기록과 맞지 않는다"}`;
            });
            return `가를 ${u.value(cuts[a])} m로 정했을 때, ${tests.join(". ")}.`;
          })
          .join(
            " ",
          )} 세 조각과 세 기록을 각각 한 번씩 쓰는 짝은 ${answer}뿐이다.`,
        "맞는 짝을 찾았으나 다른 짝을 모두 제외하지 않았다.",
        "후보가 가장 적은 띠부터 정하고 남은 조각과 기록을 대조해도 된다.",
        "같은 조각이나 같은 나머지 기록을 두 번 사용함",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j, k, l, p, q, r, s, t, v, x, y]) {
    const starts = [
        [a, b],
        [c, d],
        [e, h],
      ],
      cuts = [
        [i, j],
        [k, l],
        [p, q],
      ];
    const remains = [
      [r, s],
      [t, v],
      [x, y],
    ];
    const hits: string[] = [];
    for (const u of range(0, 2))
      for (const v of range(0, 2)) {
        if (u === v) continue;
        const order = [u, v, 3 - u - v];
        const targets = order.map((k, i) =>
          remains.findIndex(([r, s]) => {
            const [p, q] = addFrac(cuts[k][0], cuts[k][1], r, s);
            return p * starts[i][1] === q * starts[i][0];
          }),
        );
        if (targets.every((k) => k >= 0) && new Set(targets).size === 3)
          hits.push(
            order
              .map((k, i) => `${labels[i]} ${f(cuts[k][0], cuts[k][1])} m`)
              .join(", "),
          );
      }
    requireCondition(hits.length === 1);
    return hits[0];
  },
});

const exactMarks = family({
  key: "different-grids-largest-cut",
  lesson: 3,
  title: "두 눈금에 모두 맞는 가장 큰 공통 자름",
  difficulty: "심화상",
  insight:
    "첫 눈금에 남는 길이에서 자름 후보를 역산한 뒤, 다른 눈금과 남겨야 할 최소 길이를 적용해 최댓값을 정한다.",
  prerequisites: ["e5-1-2-6-c1", "e5-1-4-1-c1", "e5-1-4-4-c2"],
  prompt: tex`가 띠는 $\frac{@}{@}$ m, 나 띠는 $\frac{@}{@}$ m입니다. 두 띠에서 각각 일부를 한 번씩 자르되, 자르는 길이는 서로 같게 합니다. 가 띠의 나머지는 $\frac{1}{@}$ m 간격의 눈금에, 나 띠의 나머지는 $\frac{1}{@}$ m 간격의 눈금에 정확히 맞아야 합니다. 눈금은 두 눈금자 모두 시작점부터 일정한 간격으로 표시되어 있습니다. 또 두 띠 모두 $\frac{@}{@}$ m 이상 남겨야 합니다. 가장 길게 자를 수 있는 길이와 두 나머지를 구하시오.`,
  editions: [
    [7, 8, 23, 24, 8, 12, 1, 3],
    [5, 6, 7, 8, 8, 12, 1, 3],
    [4, 5, 5, 6, 10, 15, 1, 3],
    [7, 9, 29, 36, 12, 18, 1, 3],
  ],
  explain([a, b, c, d, e, h, i, j]) {
    const u = grid([b, d, e, h, j]);
    const first = u.at(a, b),
      second = u.at(c, d),
      floor = u.at(i, j);
    const stepA = u.d / e,
      stepB = u.d / h;
    const candidates = range(1, Math.ceil(first / stepA) - 1).map(
      (k) => k * stepA,
    );
    const valid = candidates.filter((k) => {
      const left = second - first + k;
      return left % stepB === 0 && k >= floor && left >= floor;
    });
    requireCondition(
      valid.length >= 2 &&
        candidates.some((k) => {
          const left = second - first + k;
          return left > 0 && left % stepB === 0 && (k < floor || left < floor);
        }) &&
        candidates.some(
          (k) =>
            k >= floor &&
            second - first + k >= floor &&
            (second - first + k) % stepB !== 0,
        ),
    );
    const kept = valid[0],
      cut = first - kept;
    return result(
      `자른 길이 ${u.value(cut)} m, 가 ${u.value(kept)} m, 나 ${u.value(second - cut)} m`,
      mark(
        `한 미터를 ${m(u.d)}등분하면 가는 ${m(first)}조각, 나는 ${m(second)}조각, 두 눈금의 간격은 차례로 ${m(stepA)}조각과 ${m(stepB)}조각이다. 가에서 조금이라도 자르므로 가의 나머지 후보는 ${numbers(candidates)}조각이다.`,
        "가의 눈금에 맞는 나머지 후보를 하나 이상 찾았다.",
        "가에서 자를 수 있는 길이를 눈금 차례대로 구해도 된다.",
        "두 띠의 눈금 간격이 같다고 생각함",
      ),
      mark(
        `가의 나머지를 정하면 자른 길이는 가의 원래 길이에서 그 나머지를 뺀 값이다. 그 길이를 나에서도 빼면 ${candidates.map((v) => `가가 ${m(v)}조각일 때 나의 나머지는 ${ticks([second, first - v], "-")}조각`).join(", ")}이다. 이 중 나의 나머지가 ${m(stepB)}의 배수이고 두 나머지가 모두 ${m(floor)}조각 이상인 것은 가가 ${numbers(valid)}조각인 경우이다.`,
        "같은 길이를 잘랐을 때 나의 나머지와 눈금을 한 경우 이상 확인했다.",
        "공통 조각 단위로 나의 나머지를 고르고 가의 눈금을 확인하는 순서도 가능하다.",
        "두 눈금과 최소 길이 중 한 조건만 대조함",
      ),
      mark(
        `가에 가장 적게 남는 ${m(kept)}조각을 고르면 잘라 낸 길이가 가장 길다. 가에서 ${diffTrace(first, kept, u.d)} m를 자르고, 나에서도 같은 길이를 잘라 ${diffTrace(second, cut, u.d)} m를 남긴다.`,
        "살아남은 후보 중 가장 긴 자른 길이를 골랐다.",
        "가능한 자른 길이를 각각 구해 가장 큰 값을 고를 수 있다.",
        "가의 나머지가 가장 큰 경우가 최대 자름이라고 봄",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j]) {
    const matches = range(1, e - 1).flatMap((p) =>
      range(1, h - 1).flatMap((q) => {
        const [x, y] = subFrac(a, b, p, e),
          [z, w] = subFrac(c, d, q, h);
        return p * j >= i * e && q * j >= i * h && x > 0 && x * w === z * y
          ? [{ p, q, x, y }]
          : [];
      }),
    );
    const best = matches[0];
    return `자른 길이 ${f(best.x, best.y)} m, 가 ${f(best.p, e)} m, 나 ${f(best.q, h)} m`;
  },
});

export const properSubtraction = [
  sameTrim,
  positions,
  nearest,
  twoWindows,
  pairing,
  exactMarks,
];
