// @vitest-environment node
import { expect, it } from "vitest";
import { threeValues } from "@/lib/examStudy/families/reasoning/g4DataRules/threeValues";
import { cardPairs } from "@/lib/examStudy/families/reasoning/g4DataRules/cardPairs";
import { twoRows } from "@/lib/examStudy/families/reasoning/g4DataRules/twoRows";
import { copiedRow } from "@/lib/examStudy/families/reasoning/g4DataRules/copiedRow";
import { dayCards } from "@/lib/examStudy/families/reasoning/g4DataRules/dayCards";
import { missingPoint } from "@/lib/examStudy/families/reasoning/g4DataRules/missingPoint";
import { raisedBar } from "@/lib/examStudy/families/reasoning/g4DataRules/raisedBar";
import { barLabels } from "@/lib/examStudy/families/reasoning/g4DataRules/barLabels";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

// Reconstruct answers a third way from the canonical givens. Also solve
// changed, valid questions outside the twelve authored records.
it.each(barLabels.cases)(
  "두 종목의 위치를 모두 대조하고 눈금 크기를 바꾼다 %#",
  (q) => {
    const { lengths, group, total, rule, amount } = q.parameters as {
      lengths: number[];
      group: string;
      total: number;
      rule: string;
      amount: number | null;
    };
    const ordered = [...lengths].sort((a, b) => a - b);
    const cells = ordered
      .filter(
        (_, i) =>
          group === "다섯 막대 전체" ||
          (group.includes("나머지") ? i < 4 : i === 0 || i === 4),
      )
      .reduce((s, v) => s + v, 0);
    const unit = total / cells;
    const pairs = ordered.flatMap((a) =>
      ordered
        .filter(
          (b) =>
            a < b &&
            (rule === "합"
              ? a + b === amount! / unit
              : rule === "차"
                ? b - a === amount! / unit
                : rule === "두 배"
                  ? b / a === 2
                  : lengths[lengths.indexOf(a) - 1] === b),
        )
        .map((b) => [a, b]),
    );
    expect(pairs).toHaveLength(2);
    const answer = (n: number) =>
      `한 칸 $${n}$명, ` +
      pairs.map(([a, b]) => `피구 $${n * a}$명과 축구 $${n * b}$명`).join(", ");
    expect(q.answer).toBe(answer(unit));
    expect(barLabels.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(barLabels, q).changes).toEqual([]);
    const changed = q.content.replace(
      /\$(\d+)\$명/g,
      (_, n) => `$${+n + Number(n) / unit}$명`,
    );
    expect(barLabels.solve(changed)).toBe(answer(unit + 1));
  },
);

it.each(raisedBar.cases)(
  "떠 있는 막대의 권수를 합계에서 직접 찾고 네 학년의 순서를 바꾼다 %#",
  (q) => {
    const { tops, scales, total, gapRule, comparison } = q.parameters as {
      tops: number[];
      scales: number[];
      total: number;
      gapRule: string;
      comparison: string;
    };
    function possibilities(chart: number[]) {
      return scales.flatMap((unit) =>
        chart.flatMap((height, i) => {
          const books = chart.map((t) => unit * t);
          books[i] =
            total - books.reduce((s, v, j) => s + (j === i ? 0 : v), 0);
          const empty = height - books[i] / unit;
          if (books[i] < 1 || !Number.isInteger(empty) || empty < 1) return [];
          const [a, b, , d] = books,
            kinds = new Set(books).size;
          const gapOK =
            gapRule === "짧음"
              ? empty * unit < books[i]
              : gapRule === "김"
                ? empty * unit > books[i]
                : empty >= 2;
          const match =
            comparison === "모두 다름"
              ? kinds === 4
              : comparison === "한 쌍"
                ? kinds === 3
                : comparison === "앞쪽"
                  ? a + b > total / 2
                  : a + d < total / 2;
          return [
            {
              gapOK,
              match,
              result: `한 칸 $${unit}$권일 때 $${i + 1}$번째 막대 $${books[i]}$권`,
            },
          ];
        }),
      );
    }
    const rows = possibilities(tops);
    expect(rows.some((r) => r.match && !r.gapOK)).toBe(true);
    expect(rows.some((r) => r.gapOK && !r.match)).toBe(true);
    const answers = (cells: number[]) =>
      possibilities(cells)
        .filter((r) => r.match && r.gapOK)
        .map((r) => r.result);
    expect(answers(tops)).toHaveLength(2);
    expect(answers(tops).join(", ")).toBe(q.answer);
    expect(raisedBar.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(raisedBar, q).changes).toEqual([]);
    const moved =
      comparison === "앞쪽"
        ? [tops[1], tops[0], tops[3], tops[2]]
        : [...tops].reverse();
    const print = (row: number[]) => row.map((x) => `$${x}$`).join(", ");
    const changed = q.content.replace(print(tops), print(moved));
    expect(answers(moved).join(", ")).not.toBe(q.answer);
    expect(raisedBar.solve(changed)).toBe(answers(moved).join(", "));
  },
);

it.each(missingPoint.cases)(
  "수요일과 양옆을 다시 이을 때 두 단서가 각각 후보를 줄인다 %#",
  (q) => {
    const { unit, heights, kind, first, second, filter } = q.parameters as {
      unit: number;
      heights: number[];
      kind: string;
      first: number;
      second: number;
      filter: string;
    };
    const [a, b, d, e] = heights;
    const counts = Array.from({ length: 9 }, (_, j) => {
      const x = j + 1;
      const rise = [b - a, x - b, d - x, e - d].filter((y) => y > 0).length;
      const fall = [b - a, x - b, d - x, e - d].filter((y) => y < 0).length;
      const shape =
        (kind.startsWith("오름") ? rise : fall) === first &&
        (kind.endsWith("수평") ? 4 - rise - fall : fall) === second;
      const record =
        filter === "월 초과"
          ? x > a
          : filter === "금 미만"
            ? x < e
            : filter === "둘 제외"
              ? x !== a && x !== e
              : (a - x) * (e - x) < 0;
      return { shape, record, x };
    });
    expect(counts.some((c) => c.shape && !c.record)).toBe(true);
    expect(counts.some((c) => !c.shape && c.record)).toBe(true);
    const result = (n: number) =>
      counts
        .filter((c) => c.shape && c.record)
        .map(({ x }) => `$${x * n}$명`)
        .join(", ");
    expect(q.answer).toBe(result(unit));
    expect(proofreadReasoningCase(missingPoint, q).changes).toEqual([]);
    expect(missingPoint.solve(q.content)).toBe(q.answer);
    expect(
      missingPoint.solve(q.content.replace(`$${unit}$명`, `$${unit + 1}$명`)),
    ).toBe(result(unit + 1));
  },
);

it.each(dayCards.cases)(
  "요일 순서 여섯 가지의 꺾이는 모양과 기록 전체의 이동을 확인한다 %#",
  (q) => {
    const { mon, fri, cards, kind, n, clue } = q.parameters as {
      mon: number;
      fri: number;
      cards: number[];
      kind: string;
      n: number;
      clue: string;
    };
    const trials = cards.flatMap((b) =>
      cards
        .filter((c) => c !== b)
        .map((c) => {
          const d = cards.find((v) => v !== b && v !== c)!;
          const diffs = [b - mon, c - b, d - c, fri - d];
          const path = diffs.map((v) => (v > 0 ? "U" : "D")).join("");
          const token = kind === "오름" ? "U" : kind === "봉우리" ? "UD" : "DU";
          const found = path.split(token).length - 1;
          const gap = diffs.map(Math.abs);
          const other =
            clue === "같은 방향"
              ? path[0] === path[3]
              : clue === "반대 방향"
                ? path[0] !== path[3]
                : clue === "첫 변화"
                  ? gap[0] > gap[3]
                  : clue === "중간 변화"
                    ? gap[1] < gap[2]
                    : diffs[1] + diffs[2] < 0;
          return { found, other, row: [b, c, d] };
        }),
    );
    expect(trials.some((r) => r.found === n && !r.other)).toBe(true);
    expect(trials.some((r) => r.found !== n && r.other)).toBe(true);
    const valid = trials.filter((r) => r.found === n && r.other);
    expect(valid).toHaveLength(2);
    const result = (shift: number) =>
      valid
        .map((r) => r.row.map((t) => `$${t + shift}$명`).join(", "))
        .join(" 또는 ");
    expect(q.answer).toBe(result(0));
    expect(dayCards.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(dayCards, q).changes).toEqual([]);
    const reversed = q.content.replace(
      cards.map((v) => `$${v}$`).join(", "),
      cards
        .toReversed()
        .map((v) => `$${v}$`)
        .join(", "),
    );
    expect(() => dayCards.solve(reversed)).toThrow();
    const edited = q.content.replace(
      /\$(\d+)\$(?!개)/g,
      (_, v) => `$${+v + 1}$`,
    );
    expect(dayCards.solve(edited)).toBe(result(1));
  },
);

it.each(copiedRow.cases)(
  "잘못 베낀 자리와 빈칸을 따로 지우고 모든 변화가 맞는지 확인한다 %#",
  (q) => {
    const { copy, first, second } = q.parameters as {
      copy: (number | null)[];
      first: string;
      second: string;
    };
    const hide = copy.indexOf(null);
    const result: string[] = [];
    for (let error = 0; error < copy.length; error++) {
      if (error === hide) continue;
      const clean = [...copy];
      clean[error] = null;
      const diffs = [new Set<number>(), new Set<number>()];
      for (let i = 1; i < clean.length; i++) {
        const a = clean[i - 1],
          b = clean[i];
        if (a !== null && b !== null) diffs[(i - 1) % 2].add(b - a);
      }
      if (diffs.some((s) => s.size !== 1)) continue;
      const changes = diffs.map((s) => [...s][0]);
      if (
        changes.some(
          (x, i) =>
            x === 0 ||
            Math.abs(x) > 9 ||
            x > 0 !== ([first, second][i] === "더하기"),
        )
      )
        continue;
      const [a, b] = changes.map(Math.abs);
      if (a === b) continue;
      const corrected = [...clean];
      for (let i = 1; i < copy.length; i++)
        if (corrected[i - 1] !== null)
          corrected[i] = corrected[i - 1]! + changes[(i - 1) % 2];
      for (let i = 1; i >= 0; i--)
        if (corrected[i] === null)
          corrected[i] = corrected[i + 1]! - changes[i % 2];
      if (
        corrected.some(
          (v, i) =>
            v === null || v < 1 || (clean[i] !== null && v !== clean[i]),
        ) ||
        corrected[error] === copy[error]
      )
        continue;
      result.push(
        `차례로 $${a}$, $${b}$, 왼쪽에서 $${error + 1}$번째의 바른 수 $${corrected[error]}$, 가려진 수 $${corrected[hide]}$`,
      );
      const repaired = q.content.replace(
        /옮겨 적은 배열은 .+?이다\./,
        `옮겨 적은 배열은 ${corrected.map((v, i) => (i === hide ? "$\\square$" : `$${v}$`)).join(", ")}이다.`,
      );
      expect(() => copiedRow.solve(repaired)).toThrow();
    }
    expect(result).toEqual([q.answer]);
    expect(copiedRow.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(copiedRow, q).changes).toEqual([]);
    const addOne = (_: string, v: string) => `$${+v + 1}$`;
    expect(copiedRow.solve(q.content.replace(/\$(\d+)\$/g, addOne))).toBe(
      q.answer.replace(
        /(바른 수 |가려진 수 )\$(\d+)\$/g,
        (_, s, v) => s + addOne("", v),
      ),
    );
  },
);

it.each(twoRows.cases)(
  "두 줄의 변화와 카드 중복을 따로 검사하고 전체 수를 옮긴다 %#",
  (q) => {
    const { a, b, cards, upper, lower, rule } = q.parameters as {
      a: number;
      b: number;
      cards: number[];
      upper: string;
      lower: string;
      rule: string;
    };
    const rows = (start: number, kind: string) =>
      cards.flatMap((end) => {
        const mid = (start + end) / 2;
        return end > start === (kind === "커진다") && cards.includes(mid)
          ? [[start, mid, end]]
          : [];
      });
    const all = rows(a, upper).flatMap((top) =>
      rows(b, lower).map((bottom) => {
        const diff = Math.abs(top[2] - a) - Math.abs(bottom[2] - b);
        return {
          top,
          bottom,
          allowed:
            rule === "더 크게"
              ? diff > 0
              : rule === "더 작게"
                ? diff < 0
                : Math.abs(diff) === 2,
          unique: top.slice(1).every((v) => !bottom.slice(1).includes(v)),
        };
      }),
    );
    expect(all.some((t) => !t.allowed && t.unique)).toBe(true);
    expect(all.some((t) => t.allowed && !t.unique)).toBe(true);
    const kept = all.filter((t) => t.allowed && t.unique);
    expect(kept).toHaveLength(2);
    const list = (row: number[], shift: number) =>
      row.map((v) => `$${v + shift}$`).join(", ");
    const result = (shift: number) =>
      kept
        .map(
          ({ top, bottom }) =>
            `윗줄 ${list(top, shift)}, 아랫줄 ${list(bottom, shift)}`,
        )
        .join(" 또는 ");
    expect(q.answer).toBe(result(0));
    expect(twoRows.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(twoRows, q).changes).toEqual([]);
    expect(
      twoRows.solve(
        q.content.replace(/\$(\d+)\$(?!만큼)/g, (_, v) => `$${+v + 1}$`),
      ),
    ).toBe(result(1));
  },
);

it.each(cardPairs.cases)(
  "한 카드만으로 맞는 식을 거르고 양변을 같이 옮긴다 %#",
  (q) => {
    const { cards, a, b, left, right, rule } = q.parameters as {
      cards: number[];
      a: number;
      b: number;
      left: string;
      right: string;
      rule: string;
    };
    const pairs = cards.flatMap((x, i) => {
      const value = a + (left === "+" ? x : -x);
      const y = right === "+" ? value - b : b - value;
      const j = cards.indexOf(y);
      if (j < 0) return [];
      const between = cards.slice(Math.min(i, j) + 1, Math.max(i, j)).length;
      const ok =
        i !== j &&
        (rule === "이웃"
          ? between === 0
          : rule === "한 장"
            ? between === 1
            : between >= 2);
      return [{ x, y, value, ok }];
    });
    expect(pairs.some((p) => p.x !== p.y && !p.ok)).toBe(true);
    if (left !== right) expect(pairs.some((p) => p.x === p.y)).toBe(true);
    const good = pairs.filter((p) => p.ok);
    expect(good).toHaveLength(2);
    const result = (s: number) =>
      good
        .map(
          ({ x, y, value }) =>
            `$${a + s}${left}${x}=${b + s}${right}${y}=${value + s}$`,
        )
        .join(", ");
    expect(q.answer).toBe(result(0));
    expect(cardPairs.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(cardPairs, q).changes).toEqual([]);
    const moved = q.content.replace(/(\d+)(?=[+-]\\)/g, (_, v) =>
      String(+v + 1),
    );
    expect(cardPairs.solve(moved)).toBe(result(1));
  },
);

it.each(threeValues.cases)(
  "공통값별로 네 장의 실제 사용 횟수를 세고 전체 수를 두 배로 바꾼다 %#",
  (q) => {
    const { cards, op, form, a, last, b } = q.parameters as {
      cards: number[];
      op: string;
      form: string;
      a: number;
      last: string;
      b: number;
    };
    const options: string[] = [];
    let clashes = 0,
      impossible = 0;
    for (let v = 1; v <= 2 * Math.max(...cards); v++) {
      const x = form === "a-x" ? a - v : form === "x-a" ? a + v : v - a;
      const y = last === "+" ? v - b : b - v;
      if (!cards.includes(x) || !cards.includes(y)) continue;
      const first = cards.flatMap((left) => {
        const right = op === "+" ? v - left : left - v;
        return cards.includes(right) &&
          (op === "+" ? left < right : left > right)
          ? [[left, right]]
          : [];
      });
      if (!first.length) impossible++;
      for (const [p, r] of first) {
        if (new Set([p, r, x, y]).size !== 4) {
          clashes++;
          continue;
        }
        const middle =
          form === "a-x"
            ? `${a}-${x}`
            : form === "x-a"
              ? `${x}-${a}`
              : `${x}+${a}`;
        options.push(`$${p}${op}${r}=${middle}=${b}${last}${y}=${v}$`);
      }
    }
    expect(impossible).toBeGreaterThan(0);
    expect(clashes).toBeGreaterThan(0);
    expect(options).toHaveLength(2);
    expect(q.answer.split(", ").sort()).toEqual(options.sort());
    expect(threeValues.solve(q.content)).toBe(q.answer);
    expect(proofreadReasoningCase(threeValues, q).changes).toEqual([]);
    const doubled = (s: string) => s.replace(/\d+/g, (v) => String(2 * +v));
    expect(threeValues.solve(doubled(q.content))).toBe(doubled(q.answer));
  },
);
