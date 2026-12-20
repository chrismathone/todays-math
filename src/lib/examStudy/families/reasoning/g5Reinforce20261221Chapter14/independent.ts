import { only, range, requireCondition } from "../lessons/shared";
import {
  decimal,
  divides,
  f,
  fractionList,
  lcm,
  list,
  math,
  pair,
  simplify,
} from "./quantities";

const labels = ["가", "나", "다", "라"];
const hundredths = (n: number) => Math.round(n * 100);
const thousandths = (n: number) => Math.round(n * 1000);
const decimals = (values: readonly number[], unit = 1000) =>
  values.map((n) => decimal(n, unit)).join(", ");

// These searches take only the printed givens. Equality and ordering use
// integer counts of equal-sized units or integer cross products.
export const independentAnswer = {
  "blank-stock"([a, b, blank]) {
    const total = only(
      range(blank + 1, blank * b).filter((t) => (t - blank) * b === a * t),
    );
    return `전체 ${math(total)}개, 이름을 새긴 배지 ${math(total - blank)}개`;
  },
  "pooled-batches"([a, b, x, y]) {
    const [left, right] = [x, y].map((total) =>
      only(range(1, total - 1).filter((n) => n * b === total * a)),
    );
    return f(left + right, x + y);
  },
  "inventory-difference"([a, b, total, diff]) {
    const left = only(
      range(1, total - 1).filter(
        (size) =>
          divides(size * a, b) && size * a + b * diff === (total - size) * a,
      ),
    );
    const marked = (left * a) / b;
    return `가 ${pair(marked, left)}, 나 ${pair(marked + diff, total - left)}`;
  },
  "slide-blanks"([x, a, y, b]) {
    const move = only(
      range(1, x - a).filter((n) => a * (y + n) === b * (x - n)),
    );
    return `${math(move)}개`;
  },
  "three-print-runs"([n, d, total, low, high]) {
    const sizes = range(low, high).filter((x) => divides(x * n, d));
    const rows = sizes.flatMap((a, i) =>
      sizes
        .slice(i + 1)
        .flatMap((b) =>
          sizes
            .filter((c) => c > b && a + b + c === total)
            .map((c) => pair((a * n) / d, (b * n) / d, (c * n) / d)),
        ),
    );
    requireCondition(rows.length > 0);
    return rows.join(", ");
  },
  "double-trays"([a, b, low, high, batch]) {
    for (const sum of range(low, high)) {
      const pairs = range(b + 1, sum - a - 1).filter(
        (y) => divides(y, batch) && a * y === b * (sum - y),
      );
      if (pairs.length) {
        const y = only(pairs);
        return `가 ${math(sum - y)}개, 나 ${math(y)}개`;
      }
    }
    throw Error("조건을 만족하는 진열판이 없습니다.");
  },
  "two-color-reductions"([d, n]) {
    return `초록 ${f(...simplify(n, d))}, 보라 ${f(...simplify(d - n, d))}`;
  },
  "shared-reduction"([a, b, c, d]) {
    const common = range(1, Math.min(a, c))
      .filter((k) => [a, b, c, d].every((v) => divides(v, k)))
      .at(-1)!;
    const first = simplify(a, b);
    const second = simplify(c, d);
    const next = only(
      labels
        .slice(0, 2)
        .filter((_, i) => [b, d][i] / common !== [first[1], second[1]][i]),
    );
    return `도장 ${math(common)}, 다시 약분하는 기록 ${next}, 가 ${f(...first)}, 나 ${f(...second)}`;
  },
  "numerator-repair"([start, d, target]) {
    const chosen = range(start + 1, d - 1).find(
      (n) => simplify(n, d)[1] === target,
    );
    requireCondition(chosen !== undefined);
    return `${math(chosen - start)} 늘리고, ${f(...simplify(chosen, d))}`;
  },
  "reduced-gap"([a, b, c, d, e, g]) {
    const fractions = [simplify(a, b), simplify(c, d), simplify(e, g)];
    const gaps = fractions.map(([n, d]) => d - n);
    const best = Math.min(...gaps);
    const ix = only(range(0, 2).filter((i) => gaps[i] === best));
    return `${labels[ix]} ${f(...fractions[ix])}, 차 ${math(best)}`;
  },
  "reduction-menu"([d, low, high, count]) {
    return list(
      range(low, high).filter(
        (n) =>
          range(2, n).filter((k) => divides(n, k) && divides(d, k)).length ===
          count,
      ),
    );
  },
  "changed-numerator"([d, add, before, after, low, high]) {
    const n = only(
      range(low, high).filter(
        (n) =>
          n + add < d &&
          simplify(n, d)[1] * before === d &&
          simplify(n + add, d)[1] * after === d,
      ),
    );
    return `처음 분자 ${math(n)}, 기약분수는 처음 ${f(...simplify(n, d))}, 나중 ${f(...simplify(n + add, d))}`;
  },
  "preserve-grid"([base, a, b, c, d, e, g]) {
    const common = range(base, base * g).find(
      (k) =>
        divides(k, base) &&
        divides(k * a, b) &&
        divides(k * c, d) &&
        divides(k * e, g),
    );
    requireCondition(common !== undefined);
    return `${math(common)}칸, ${fractionList([(common * a) / b, (common * c) / d, (common * e) / g], common)}`;
  },
  "recover-column"([a, b, c, d, n]) {
    const common = only(
      range(1, b * n).filter((k) => n * b === a * k && divides(c * k, d)),
    );
    return `공통분모 ${math(common)}, 나의 분자 ${math((c * common) / d)}`;
  },
  "grid-extension"([a, b, goal, low, high]) {
    const original = range(1, goal).filter(
      (k) => divides(k, a) && divides(k, b),
    );
    return list(
      range(low, high).filter(
        (d) => original.find((k) => divides(k, d)) === goal,
      ),
    );
  },
  "single-simplification"([a, b, c, d]) {
    const [[an, ad], [bn, bd]] = [simplify(a, b), simplify(c, d)];
    const first = lcm(ad, d);
    const second = lcm(b, bd);
    requireCondition(first !== second);
    const ga = first < second;
    const common = ga ? first : second;
    const x = ga ? an * (common / ad) : a * (common / b);
    const y = ga ? c * (common / d) : bn * (common / bd);
    return `${ga ? "가" : "나"}, 공통분모 ${math(common)}, ${fractionList([x, y], common)}`;
  },
  "coupled-panels"([a, b, c, d, total]) {
    const x = only(
      range(1, total - 1).filter(
        (i) =>
          divides(i, a) &&
          divides(i, b) &&
          divides(total - i, c) &&
          divides(total - i, d),
      ),
    );
    const y = total - x;
    return `${pair(x, y)}칸, 가 ${f(x / a, x)}, ${f(x / b, x)}, 나 ${f(y / c, y)}, ${f(y / d, y)}`;
  },
  "paired-plates"(values) {
    const [a] = values;
    const match = range(1, 3).map((i) => {
      const [x, y] = values.slice(1).filter((_, j) => j !== i - 1);
      const left = lcm(a, values[i]);
      const right = lcm(x, y);
      return { i, left, right, total: left + right };
    });
    const { i, left, right } = only(
      match.filter((r) => r.total === Math.min(...match.map((p) => p.total))),
    );
    const groups = ["가와 나, 다와 라", "가와 다, 나와 라", "가와 라, 나와 다"];
    return `${groups[i - 1]}, 공통분모 ${pair(left, right)}`;
  },
  "shortest-deficit"([a, b, c, d, e, g]) {
    const values = [
      [a, b],
      [c, d],
      [e, g],
    ];
    const ix = only(
      range(0, 2).filter((i) =>
        values.every(
          ([n, d], j) => i === j || values[i][0] * d > n * values[i][1],
        ),
      ),
    );
    const [n, denominator] = values[ix];
    return `${labels[ix]}, ${f(n, denominator)}`;
  },
  "whole-bands"([w, a, b, x, c, d, y, e, g]) {
    const rows = [
      { n: w * b + a, d: b, label: "가" },
      { n: x * d + c, d, label: "나" },
      { n: y * g + e, d: g, label: "다" },
    ];
    return rows
      .sort((p, q) => p.n * q.d - q.n * p.d)
      .map((r) => r.label)
      .join(", ");
  },
  "bench-distance"([a, b, m, k, c, d]) {
    const left = simplify(m * b - a * k, b * k);
    const right = simplify(c * k - m * d, d * k);
    const ga = left[0] * right[1] < right[0] * left[1];
    return `${ga ? "가" : "나"}, ${f(...(ga ? left : right))}`;
  },
  "even-window"([d, a, b, c, k]) {
    const matches = range(1, d - 1).filter(
      (n) => divides(n, 2) && n * b > a * d && n * k < c * d,
    );
    return `${math(matches.length)}장, ${fractionList(matches, d)}`;
  },
  "balanced-scores"([a, b, total]) {
    const rows = range(1, a - 1).flatMap((x) =>
      range(1, b - 1)
        .filter((y) => x + y === total)
        .map((y) => ({ x, y, score: Math.min(x * b, y * a) })),
    );
    const { x, y } = only(
      rows.filter((r) => r.score === Math.max(...rows.map((p) => p.score))),
    );
    return `가 ${math(x)}장, 나 ${math(y)}장, 낮은 점수 ${x * b <= y * a ? f(x, a) : f(y, b)}`;
  },
  "ranked-numerators"([a, b, c, w, x, y, z, ln, ld, hn, hd]) {
    const cards = [w, x, y, z];
    return cards
      .flatMap((m) =>
        cards.flatMap((l) =>
          cards
            .filter(
              (r) =>
                new Set([l, m, r]).size === 3 &&
                l < a &&
                m < b &&
                r < c &&
                l * b < m * a &&
                m * c < r * b &&
                ln * b < m * ld &&
                m * hd < hn * b,
            )
            .map((r) => pair(l, m, r)),
        ),
      )
      .join(", ");
  },
  "joint-second"([a, b, x, c, d, y]) {
    const scores = [
      (a * 1000) / b,
      thousandths(x),
      (c * 1000) / d,
      thousandths(y),
    ];
    const [, best] = [...new Set(scores)].sort((a, b) => b - a);
    const names = labels.filter((_, i) => scores[i] === best);
    requireCondition(names.length === 2);
    return `${names.join("와 ")} ${decimal(best)}`;
  },
  "masked-digit"([a, b, seen]) {
    const small: number[] = [];
    const same: number[] = [];
    const large: number[] = [];
    for (const n of range(0, 9)) {
      const left = (hundredths(seen) * 10 + n) * b;
      const right = a * 1000;
      (left === right ? same : left < right ? small : large).push(n);
    }
    return [small, same, large]
      .map(
        (row, i) =>
          `${["작다", "같다", "크다"][i]} ${row.length ? list(row) : "없음"}`,
      )
      .join(" / ");
  },
  "reliable-reading"([a, b, x, e, y, g]) {
    const statuses = [
      [x, e],
      [y, g],
    ].map(([reading, error]) => {
      const span = range(
        thousandths(reading) - thousandths(error),
        thousandths(reading) + thousandths(error),
      );
      const pass = span.filter((n) => n * b >= a * 1000).length;
      return pass === 0
        ? "통과 불가"
        : pass === span.length
          ? "반드시 통과"
          : "실제 양에 따라 달라짐";
    });
    return `가 ${statuses[0]}, 나 ${statuses[1]}`;
  },
  "digit-swap"([sum, low, a, b, c, d]) {
    const matches = range(11, 99).flatMap((n) => {
      const tens = Math.floor(n / 10);
      const ones = n % 10;
      const swapped = ones * 10 + tens;
      return tens + ones === sum &&
        ones > 0 &&
        tens !== ones &&
        n >= hundredths(low) &&
        n * b < a * 100 &&
        swapped * d > c * 100
        ? [{ n, swapped }]
        : [];
    });
    const { n, swapped } = only(matches);
    return `처음 ${decimal(n, 100)}, 바꾼 뒤 ${decimal(swapped, 100)}`;
  },
  "sensor-settings"([a, b, c, p, q, r, s, an, ad, bn, bd]) {
    const options = [p, q, r, s].map((value) => {
      const offset = hundredths(value);
      return {
        offset,
        x: hundredths(a) + offset,
        y: hundredths(b) - offset,
        z: hundredths(c) + offset,
      };
    });
    const { offset, x, y, z } = only(
      options.filter(
        ({ x, y, z }) =>
          x * ad >= an * 100 && y * bd >= bn * 100 && divides(z, 2),
      ),
    );
    return `보정량 ${decimal(offset, 100)}, 가, 나, 다의 기록 ${decimals([x, y, z], 100)}`;
  },
  "two-box-labels"([x, a, y, b, z, c, ...cards]) {
    const rows = cards.slice(0, 4).flatMap((left) =>
      cards.slice(4).flatMap((right) => {
        const orange = hundredths(left);
        const green = hundredths(right);
        const low = Math.min(orange, green);
        const high = Math.max(orange, green);
        if (!(
          x * 100 < low * a &&
          low * b < y * 100 &&
          y * 100 < high * b &&
          high * c < z * 100
        ))
          return [];
        return [{ low, high, gap: high - low, orangeFirst: orange === low }];
      }),
    );
    const { low, high, gap, orangeFirst } = only(
      rows.filter((r) => r.gap === Math.min(...rows.map((p) => p.gap))),
    );
    const [first, second] = orangeFirst ? ["주황", "초록"] : ["초록", "주황"];
    return `${first} ${decimal(low, 100)}, ${second} ${decimal(high, 100)}, 거리 ${decimal(gap, 100)}`;
  },
} satisfies Record<string, (values: readonly number[]) => string>;

export type CheckKey = keyof typeof independentAnswer;
