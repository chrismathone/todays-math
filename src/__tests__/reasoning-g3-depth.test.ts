import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  conceptsUsed,
  josaFaults,
  negativeSigns,
} from "@/lib/elementary/rules";
import {
  g3DepthAnchors,
  g3DepthFamilies,
} from "@/lib/examStudy/families/reasoning/g3Depth";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

const terms: Record<string, string> = {
  "e3-2-2-3-c2": "나누어떨어진다",
  "e3-2-2-3-c4": "…(몫과 나머지 표기)",
  "e3-2-5-3-c1": "들이의 합과 차",
  "e3-2-5-3-c2": "들이 계산의 올림",
  "e3-2-5-3-c3": "들이 계산의 내림",
  "e3-2-6-1-c2": "합계",
  "e3-2-6-1-c3": "그림 한 개의 값",
  "e3-2-6-1-c4": "큰 그림과 작은 그림",
  "e3-2-2-3-c1": "나머지",
  "e3-2-2-3-c3": "나머지와 나누는 수의 관계",
  "e3-2-2-3-c5": "나머지가 너무 클 때",
};

it("uses real grade-3 terms and lesson headings from both course sources", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e3.json", "utf8"),
  ) as {
    concepts: { id: string; term: string; section: string }[];
  };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e3.json", "utf8"),
  ) as {
    title: string;
    sectionKey: string;
    conceptIds: string[];
    dialogue: { markdown: string }[];
  }[];
  expect(Object.keys(g3DepthAnchors).sort()).toEqual(
    g3DepthFamilies.map((f) => f.id).sort(),
  );
  for (const f of g3DepthFamilies) {
    expect(f.id).toMatch(/^reasoning-g3-[a-z]+(?:-[a-z]+)*$/);
    expect(f.grade).toBe("초3");
    expect(f.difficulty).toBe("심화상");
    const ids = g3DepthAnchors[f.id]!;
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    const lesson = lessons.find((l) => l.title === f.section)!;
    for (const id of ids) {
      const entry = concepts.find((c) => c.id === id)!;
      expect(entry.term).toBe(terms[id]);
      expect(entry.section.split("::").at(-1)).toBe(f.section);
      expect(lesson.sectionKey).toBe(entry.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some((d) => d.markdown.includes(`**${entry.term}**`)),
      ).toBe(true);
    }
  }
});

it("covers the five remainder concepts with ten strategies and no repeated answers or prompts", () => {
  const all = g3DepthFamilies.flatMap((f) => f.cases);
  expect(g3DepthFamilies.length).toBeGreaterThanOrEqual(10);
  expect(all.length).toBeGreaterThanOrEqual(160);
  expect(new Set(all.map((t) => t.answer)).size).toBe(all.length);
  expect(new Set(all.map((t) => t.content)).size).toBe(all.length);
  expect([...new Set(Object.values(g3DepthAnchors).flat())].sort()).toEqual(
    Object.keys(terms).sort(),
  );
});

const numbers = (s: string) =>
  Array.from(s.matchAll(/\$(\d+)\$/g), (m) => Number(m[1]));
const span = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);
const byId = (name: string) =>
  g3DepthFamilies.find((f) => f.id === "reasoning-g3-" + name)!;
const rendered = new Set<string>();
function checkMath(math: string) {
  if (rendered.has(math)) return;
  katex.renderToString(math, { throwOnError: true, strict: "error" });
  if (math.includes("=")) {
    const match = /^(\d+)(\\times|\+|-)(\d+)=(\d+)$/.exec(math);
    expect(match, math).toBeTruthy();
    const [, a, op, b, c] = match!;
    const value = op === "+" ? +a + +b : op === "-" ? +a - +b : +a * +b;
    expect(value, math).toBe(+c);
  }
  rendered.add(math);
}
for (const family of g3DepthFamilies) {
  describe(family.id, () => {
    it("has different mathematical givens and balanced reasoning paths", () => {
      const { cases } = family;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of [
        "parameters",
        "steps",
        "content",
        "methods",
      ] as const) {
        expect(
          new Set(cases.map((item) => JSON.stringify(item[key]))).size,
        ).toBe(cases.length);
      }
      for (const key of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const item of cases)
          counts.set(item[key], (counts.get(item[key]) ?? 0) + 1);
        expect(counts.size).toBeGreaterThanOrEqual(2);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(
          cases.length / 2,
        );
      }
    });
    it.each(family.cases)(
      "re-solves the page and checks all displayed calculations (%#)",
      (item) => {
        const { content, answer, methods, steps } = item;
        expect(item.figureSpec).toBeUndefined();
        expect(family.solve(content)).toBe(answer);
        expect(steps.length).toBeGreaterThanOrEqual(5);
        expect(steps.at(-1)).toContain(answer);
        for (const step of steps) {
          expect(step).not.toMatch(/[?？]|^\s*(?:\d+[.)]|\$\d+\$[.)]|[①-⑩])/);
          expect(step).not.toMatch(/습니다|입니다|인가요|까요|하세요/);
          expect(step).toMatch(/다\.$/);
        }
        expect(methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const s of Object.values(mark))
            expect(s.length).toBeGreaterThan(10);
        }
        const text = [
          content,
          answer,
          ...steps,
          ...methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|최소공배수|공약수|약수|배수|방정식|나머지 정리|좌표|증명|차은|봉투을|[a-z]\s*=/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(negativeSigns(text)).toEqual([]);
        expect(conceptsUsed(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, math: string) => {
            checkMath(math);
            return "";
          }),
        ).not.toContain("$");
      },
    );
    it("does not silently solve a damaged statement or a different question", () => {
      for (const { content } of family.cases) {
        const bad = [
          content.slice(0, -1),
          content + "\n",
          content + " 하나만 쓰세요.",
        ];
        for (const match of content.matchAll(/\$[^$]+\$/g)) {
          bad.push(
            content.slice(0, match.index) +
              "□" +
              content.slice(match.index! + match[0].length),
          );
        }
        for (const sentence of content.split(". ").slice(0, -1))
          bad.push(content.replace(sentence + ". ", ""));
        for (const changed of bad)
          expect(() => family.solve(changed), changed).toThrow();
        expect(() => family.solve(content, {})).toThrow();
      }
    });
  });
}

function offBank(f: ReasoningFamily, content: string, expected: string) {
  expect(f.cases.some((c) => c.content === content)).toBe(false);
  expect(f.solve(content)).toBe(expected);
}

const ribbon = byId("ribbon-ends");
it.each(ribbon.cases)(
  "both ends are necessary even to fix the star count (%#)",
  (item) => {
    const [length] = numbers(item.content);
    const pattern = item.content.match(/‘(.*?)’/)![1]!.replaceAll("·", "");
    const [, first, last] = item.content.match(
      /왼쪽은 (.) 무늬, 맨 오른쪽은 (.) 무늬/,
    )!;
    expect(item.parameters).toEqual({ length, pattern, first, last });
    const d = pattern.length;
    const strip = pattern.repeat(18);
    const options = span(0, d - 1).map((i) => {
      const piece = strip.slice(i, i + length);
      return {
        i,
        left: piece.startsWith(first),
        right: piece.endsWith(last),
        stars: piece.split("별").length - 1,
      };
    });
    const valid = options.filter((t) => t.left && t.right);
    expect(valid).toHaveLength(1);
    const { i, stars } = valid[0]!;
    expect(item.branch).toBe(
      i + (length % d) > d ? "across-repeat" : "inside-repeat",
    );
    expect(item.answer).toBe(`$${stars}$개`);
    expect(options.some((t) => t.left && t.stars !== stars)).toBe(true);
    expect(options.some((t) => t.right && t.stars !== stars)).toBe(true);
    expect(length % d).toBeGreaterThan(1);
    const more = pattern.split("별").length - 1;
    offBank(
      ribbon,
      item.content.replace(`$${length}$`, `$${length + d}$`),
      `$${stars + more}$개`,
    );
  },
);

const unfinished = byId("unfinished-division");
it.each(unfinished.cases)(
  "a product check alone admits both finished and unfinished work (%#)",
  (item) => {
    const [total, ...digits] = numbers(item.content);
    expect(digits.pop()).toBe(total);
    const reuse = item.content.includes("여러 번");
    expect(item.parameters).toEqual({ total, digits, reuse });
    const all = span(1, 9)
      .flatMap((d) => span(1, 9).map((q) => [d, q, total - d * q]))
      .filter((t) => t[2] >= 1 && t[2] <= 9);
    const listed = (row: number[]) => row.every((v) => digits.includes(v));
    const error = ([d, , r]: number[]) => r >= d;
    const distinct = (row: number[]) => new Set(row).size === 3;
    const possible = all.filter(
      (row) => listed(row) && (reuse || distinct(row)),
    );
    const mistakes = possible.filter(error);
    expect(mistakes.length).toBeGreaterThanOrEqual(2);
    expect(new Set(mistakes.flat())).toEqual(new Set(digits));
    expect(possible.some((t) => !error(t))).toBe(true);
    expect(all.some((t) => !listed(t) && distinct(t) && error(t))).toBe(true);
    expect(all.some((t) => listed(t) && !distinct(t) && error(t))).toBe(true);
    expect(item.answer).toBe(
      mistakes.map((t) => `$(${t.join(", ")})$`).join(", "),
    );
    for (const [d, q, r] of mistakes) {
      const last = r % d;
      expect(
        item.steps.some(
          (step) =>
            step.includes(`$(${d}, ${q}, ${r})$`) &&
            step.includes(`나머지는 $${last}$이다.`),
        ),
      ).toBe(true);
    }
  },
);

const album = byId("album-layers");
it.each(album.cases)(
  "both remainder bounds and the relation eliminate other photo totals (%#)",
  (item) => {
    const [perRow, perPage, pages, value] = numbers(item.content);
    const relation = item.content.match(/두 수의 (합|차|곱)/)?.[1] ?? "배";
    expect(item.parameters).toEqual({
      perRow,
      perPage,
      pages,
      relation,
      value,
    });
    const pairs = span(0, 20).flatMap((rows) =>
      span(0, 20).map((loose) => {
        const matches =
          relation === "합"
            ? rows + loose === value
            : relation === "차"
              ? Math.abs(rows - loose) === value
              : relation === "곱"
                ? rows * loose === value
                : (rows > 0 && rows * value === loose) ||
                  (loose > 0 && loose * value === rows);
        return {
          rows,
          loose,
          amount: (pages * perPage + rows) * perRow + loose,
          flags: [rows < perPage, loose < perRow, matches],
        };
      }),
    );
    const valid = pairs.filter((t) => t.flags.every(Boolean));
    const totals = valid.map((t) => t.amount);
    expect(totals.length).toBeGreaterThanOrEqual(2);
    expect(totals.every((n) => n > 10 && n < 100 && n % 10 !== 0)).toBe(true);
    expect(numbers(item.answer)).toEqual(totals);
    for (const i of [0, 1, 2]) {
      expect(
        pairs.some(
          (t) =>
            !totals.includes(t.amount) &&
            t.flags.every((flag, j) => i === j || flag),
        ),
        `조건 ${i}`,
      ).toBe(true);
    }
    for (const { rows, loose, amount } of valid) {
      expect(amount % perRow).toBe(loose);
      expect(Math.floor(amount / perRow) % perPage).toBe(rows);
      expect(Math.floor(amount / (perRow * perPage))).toBe(pages);
      expect(item.steps.join(" ")).toContain(`$(${rows}, ${loose})$`);
    }
    // Omit the complete page count and each smaller solution is now allowed.
    const fewer = totals.map((t) => t - perPage * perRow);
    expect(fewer.every((t) => !totals.includes(t))).toBe(true);
    offBank(
      album,
      item.content.replace(`$${pages}$쪽`, `$${pages - 1}$쪽`),
      fewer.map((t) => `$${t}$장`).join(", "),
    );
  },
);

const exchange = byId("ticket-loans");
it.each(exchange.cases)(
  "repayment and advance payment each change the optimum or eligible loans (%#)",
  (item) => {
    const [fee, back, owned, ...envelopes] = numbers(item.content);
    const pick = item.content.includes("봉투 하나") ? 1 : 2;
    expect(item.parameters).toEqual({ owned, fee, back, pick, envelopes });
    const losses = fee - back;
    const names =
      pick === 1
        ? ["가", "나", "다", "라"]
        : ["가나", "가다", "가라", "나다", "나라", "다라"];
    const plays = names.map((s) => {
      const extra = Array.from(
        s,
        (c) => envelopes["가나다라".indexOf(c)],
      ).reduce((a, b) => a + b);
      const counts = span(1, 99).map((t) => ({
        t,
        enoughToPay: owned + extra >= (t - 1) * losses + fee,
        enoughToReturn: owned >= t * losses,
      }));
      const best = counts
        .filter((c) => c.enoughToPay && c.enoughToReturn)
        .at(-1)!.t;
      return { name: Array.from(s).join("·"), extra, best, counts };
    });
    const max = Math.max(...plays.map((p) => p.best));
    const winning = plays.filter((p) => p.best === max);
    const namesText = winning.map((p) => p.name).join(", ");
    expect(item.answer).toBe(`최대 $${max}$번, ${namesText}`);
    expect(winning.length).toBeGreaterThanOrEqual(2);
    expect(
      plays.some((p) => p.counts.some((c) => c.enoughToPay && c.t > max)),
    ).toBe(true);
    expect(
      plays.some((p) =>
        p.counts.some((c) => !c.enoughToPay && c.enoughToReturn && c.t === max),
      ),
    ).toBe(true);
    expect(
      winning.some((p) => owned + p.extra === (max - 1) * losses + fee),
    ).toBe(true);
    expect(
      winning.some((p) => owned + p.extra > (max - 1) * losses + fee),
    ).toBe(true);
    expect(owned < (max - 1) * losses + fee).toBe(true);
    offBank(
      exchange,
      item.content.replace(`$${owned}$장`, `$${owned + losses}$장`),
      `최대 $${max + 1}$번, ${namesText}`,
    );
  },
);

it("re-solves new stamp rules and rejects invalid numbers, impossible clues and extra choices", () => {
  const slip = unfinished.cases[0]!.content;
  offBank(
    unfinished,
    slip.replace(
      "한 기록 안에서는 같은 숫자를 두 번 쓸 수 없습니다",
      "같은 숫자를 여러 번 써도 됩니다",
    ),
    "$(2, 4, 5)$, $(2, 5, 3)$, $(3, 3, 4)$, $(4, 2, 5)$",
  );
  expect(() => unfinished.solve(slip.replace("$13$을", "$16$을"))).toThrow();
  expect(() => unfinished.solve(slip.replace("$2$", "$3$"))).toThrow();
  expect(() => unfinished.solve(slip.replace("$2$", "$0$"))).toThrow();
  expect(() =>
    ribbon.solve(
      ribbon.cases[2]!.content.replace("오른쪽은 해", "오른쪽은 별"),
    ),
  ).toThrow();
  expect(() =>
    ribbon.solve(
      ribbon.cases[2]!.content.replace("오른쪽은 해", "오른쪽은 달"),
    ),
  ).toThrow();
  expect(() =>
    album.solve(album.cases[0]!.content.replace("합은 $4$", "합은 $8$")),
  ).toThrow();
  expect(() =>
    exchange.solve(
      exchange.cases[0]!.content.replace("$5$장을 돌려", "$9$장을 돌려"),
    ),
  ).toThrow();
  expect(() =>
    exchange.solve(
      exchange.cases[0]!.content.replace("봉투 하나", "봉투 두 개"),
    ),
  ).toThrow();
});

const legend = byId("hidden-legend"),
  equalRows = byId("equal-rows");
function glyphs(text: string) {
  return Array.from(
    text.matchAll(/\$((?:\\blacksquare|\\bullet|\\,)+)\$/g),
    (m) => [
      m[1].match(/\\blacksquare/g)?.length ?? 0,
      m[1].match(/\\bullet/g)?.length ?? 0,
    ],
  );
}
it.each(legend.cases)(
  "the total, both pictograph values and the winning row must agree (%#)",
  (item) => {
    const [stories, science] = glyphs(item.content);
    const [total] = numbers(item.content);
    const more = item.content.includes("동화책을 더") ? "동화책" : "과학책";
    expect(item.parameters).toEqual({ stories, science, total, more });
    const candidates = span(1, total).flatMap((x) =>
      span(1, total).map((y) => {
        const a = stories[0] * x + stories[1] * y,
          b = science[0] * x + science[1] * y;
        return {
          x,
          y,
          a,
          b,
          sum: a + b === total,
          bigger: x > y,
          winning: more === "동화책" ? a > b : a < b,
        };
      }),
    );
    const matches = candidates.filter((t) => t.sum && t.bigger && t.winning);
    expect(matches).toHaveLength(1);
    const { x, y } = matches[0]!;
    expect(item.answer).toBe(`큰 그림 $${x}$권, 작은 그림 $${y}$권`);
    expect(candidates.some((t) => !t.sum && t.bigger && t.winning)).toBe(true);
    expect(candidates.some((t) => t.sum && !t.bigger && t.winning)).toBe(true);
    const losing = candidates.filter((t) => t.sum && t.bigger && !t.winning);
    expect(losing.some((t) => t.a !== t.b)).toBe(true);
    expect(item.branch).toBe(
      losing.some((t) => t.a === t.b) ? "reject-tie" : "reject-reversal",
    );
    for (const t of losing) {
      expect(
        item.steps.some((s) => s.includes(`큰 그림 하나는 $${t.x}$권`)),
      ).toBe(true);
    }
    // Different legends in the two lines also defeat uniqueness.
    expect(
      candidates.some(
        (t) =>
          t.bigger &&
          t.a !== matches[0]!.a &&
          candidates.some(
            (u) =>
              u.bigger &&
              t.a + u.b === total &&
              (more === "동화책" ? t.a > u.b : t.a < u.b),
          ),
      ),
    ).toBe(true);
  },
);

// Breadth-first replay, moving one picture at a time. Distances do not
// depend on the legend, so the same search can also test changed legends.
function distances(start: number[]) {
  const queue = [{ counts: start, moves: 0 }],
    seen = new Set([start.join()]);
  for (const { counts, moves } of queue) {
    for (const [from, count] of counts.entries()) {
      if (!count) continue;
      for (const shift of [2, 4]) {
        const to = (from + shift) % 6;
        const next = counts.slice();
        next[from]--;
        next[to]++;
        const key = next.join();
        if (!seen.has(key)) {
          seen.add(key);
          queue.push({ counts: next, moves: moves + 1 });
        }
      }
    }
  }
  return queue;
}
function optimal(
  states: ReturnType<typeof distances>,
  big: number,
  small: number,
) {
  const goals: number[][] = [];
  let best = Infinity;
  for (const { counts, moves } of states) {
    if (moves > best) break;
    const [a, b, c] = [0, 2, 4].map(
      (i) => counts[i] * big + counts[i + 1] * small,
    );
    if (a !== b || b !== c) continue;
    best = moves;
    goals.push(counts);
  }
  const plans = goals.map((s) => `$(${[s[0], s[2], s[4]].join(", ")})$`).sort();
  return { best, goals, answer: `최소 $${best}$번, ${plans.join(", ")}` };
}

it.each(equalRows.cases)(
  "all shortest pictograph moves and all tied plans are attainable (%#)",
  (item) => {
    const [large, small] = numbers(item.content);
    const rows = glyphs(item.content).slice(2);
    expect(item.parameters).toEqual({ large, small, rows });
    const states = distances(rows.flat());
    const { best, goals, answer } = optimal(states, large, small);
    expect(item.answer).toBe(answer);
    expect(best).toBeGreaterThanOrEqual(3);
    expect(goals).toHaveLength(item.branch === "one-plan" ? 1 : 2);
    const originals = rows.map(([b, s]) => b * large + s * small);
    const target = originals.reduce((a, b) => a + b) / 3;
    expect(
      goals.some((t) =>
        rows.some(
          ([b, s], i) =>
            originals[i] < target && (b > t[2 * i] || s > t[2 * i + 1]),
        ),
      ),
    ).toBe(true);
    const examples = item.steps.filter((s) => s.startsWith("실제로 "));
    expect(examples).toHaveLength(goals.length);
    const realized = examples.map((text) => {
      const counts = rows.flat();
      let moved = 0;
      for (const [, size, from, to, amount] of text.matchAll(
        /(큰|작은) 그림을 (.) 줄에서 (.) 줄로 \$(\d+)\$개/g,
      )) {
        const index = (label: string) =>
          "가나다".indexOf(label) * 2 + Number(size === "작은");
        counts[index(from)] -= +amount;
        expect(counts[index(from)]).toBeGreaterThanOrEqual(0);
        counts[index(to)] += +amount;
        moved += +amount;
      }
      expect(moved).toBe(best);
      return counts.join();
    });
    expect(realized.sort()).toEqual(goals.map((g) => g.join()).sort());
    for (const changeLarge of [true, false]) {
      const alternatives = changeLarge
        ? span(small + 1, 12)
        : span(1, Math.min(9, large - 1));
      const witness = alternatives
        .map((n) => {
          const x = changeLarge ? n : large,
            y = changeLarge ? small : n;
          return { n, ...optimal(states, x, y) };
        })
        .find((t) => t.goals.length && t.best !== best);
      expect(witness).toBeDefined();
      const alternative = item.content.replace(
        `$${changeLarge ? large : small}$권`,
        `$${witness!.n}$권`,
      );
      offBank(equalRows, alternative, witness!.answer);
    }
  },
);

it("distinguishes a new graph value from malformed, ambiguous and impossible pictographs", () => {
  const content = legend.cases[0]!.content;
  offBank(
    legend,
    content.replace("$48$", "$60$"),
    "큰 그림 $8$권, 작은 그림 $6$권",
  );
  expect(() =>
    legend.solve(content.replace("동화책을 더", "과학책을 더")),
  ).toThrow();
  expect(() => legend.solve(content.replace("$48$", "$47$"))).toThrow();
  for (const graph of [legend, equalRows]) {
    const original = graph.cases[0]!.content;
    expect(() =>
      graph.solve(original.replace("\\bullet", "\\triangle")),
    ).toThrow();
    expect(() => graph.solve(original.replace("\\,", ""))).toThrow();
  }
});

function readVolumes(s: string) {
  return Array.from(
    s.matchAll(/\$(?:(\d+)\\,\\mathrm\{L\}\\ )?(\d+)\\,\\mathrm\{mL\}\$/g),
    (m) => Number(m[1] ?? 0) * 1000 + Number(m[2]),
  );
}

// Transfer one mL at a time so neither the author's free-space comparison
// nor the solver's conservation calculation is used as a test oracle.
function pourTrials(
  caps: number[],
  start: number,
  partial = false,
  initial = [caps[0], start, 0],
) {
  function moves(source: number[]) {
    const results = [];
    for (const [from, to] of [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 1],
    ]) {
      const now = source.slice();
      let sent = 0;
      while (now[from] && now[to] < caps[to]) {
        now[from]--;
        now[to]++;
        sent++;
        if (partial && (sent === 1 || sent % 25 === 0))
          results.push({ from, to, sent, now: now.slice() });
      }
      if (sent) results.push({ from, to, sent, now });
    }
    return results;
  }
  return moves(initial).flatMap((first) =>
    moves(first.now).map((last) => ({
      path: [first.from, first.to, last.from, last.to].join(""),
      record: `$(${first.sent}, ${last.sent})$`,
      first: first.now,
      end: last.now,
    })),
  );
}

const pours = byId("two-pours"),
  draw = byId("one-draw");

it("all pour tasks require different sets of successful routes, even with the numbers hidden", () => {
  const routes = pours.cases.map(({ content }) => {
    const [a, b, c, start] = readVolumes(content);
    const goal = "가나다".indexOf(content.match(/뒤 (.) 통이/)![1]!);
    const desired = content.includes("가득 찼습니다") ? [a, b, c][goal] : 0;
    return pourTrials([a, b, c], start)
      .filter((x) => x.end[goal] === desired)
      .map((t) => t.path)
      .join();
  });
  expect(new Set(routes).size).toBe(routes.length);
});

it.each(pours.cases)(
  "checks both transfers, the stop rule, the final state and each measured volume (%#)",
  (item) => {
    const [a, b, c, start] = readVolumes(item.content),
      capacities = [a, b, c];
    const goal = item.content.match(/뒤 (.) 통이/)![1]!;
    const index = "가나다".indexOf(goal),
      full = item.content.includes("가득 찼습니다");
    expect(item.parameters).toEqual({ capacities, start, goal, full });
    const target = full ? capacities[index] : 0;
    const trials = pourTrials(capacities, start);
    const valid = trials.filter((x) => x.end[index] === target);
    expect(valid.length).toBeGreaterThanOrEqual(2);
    expect(new Set(valid.map((x) => x.record)).size).toBe(valid.length);
    expect(item.answer.split("$, $").length).toBe(valid.length);
    for (const t of valid) {
      expect(item.answer).toContain(t.record);
      expect(item.steps.join(" ")).toContain(`$(${t.first.join(", ")})$`);
      expect(item.steps.join(" ")).toContain(`$(${t.end.join(", ")})$`);
      expect(t.end.reduce((a, b) => a + b)).toBe(a + start);
    }
    expect(
      trials.some(
        (t) => !item.answer.includes(t.record) && t.end[index] !== target,
      ),
    ).toBe(true);
    expect(
      pourTrials(capacities, start, true).some(
        (t) => t.end[index] === target && !item.answer.includes(t.record),
      ),
    ).toBe(true);
    // Withdrawing the initial full or empty state also permits a
    // different record, even with every labelled volume held fixed.
    for (const idx of [0, 2]) {
      expect(
        span(1, capacities[idx] / 50 - 1).some((k) => {
          const initial = [a, start, 0];
          initial[idx] = 50 * k;
          return pourTrials(capacities, start, false, initial).some(
            (t) => t.end[index] === target && !item.answer.includes(t.record),
          );
        }),
        `starting jug ${idx}`,
      ).toBe(true);
    }
    expect(
      trials.some((t) => {
        const sent = a - t.first[0];
        return (
          sent < 1000 &&
          sent > a - 1000 &&
          item.steps.some(
            (s) =>
              s.includes(`$${a}-${sent}=${a - sent}$`) &&
              s.includes("만으로는 모자란다"),
          )
        );
      }),
    ).toBe(true);
    // Omit any one measured amount. The other three and the final
    // condition must still allow at least one *different pair of amounts*.
    for (const i of [0, 1, 2, 3]) {
      expect(
        span(1, 34).some((k) => {
          const input = [a, b, c, start];
          input[i] = k * 50;
          const caps = input.slice(0, 3);
          if (input[3] >= caps[1]) return false;
          return pourTrials(caps, input[3]).some(
            (t) =>
              t.end[index] === (full ? caps[index] : 0) &&
              !item.answer.includes(t.record),
          );
        }),
        `missing measurement ${i}`,
      ).toBe(true);
    }
  },
);

function bottleOptions(bottles: number[], draw: number) {
  const final = bottles.reduce((sum, x) => sum + x) - draw;
  const choices = span(1, 15).map((bits) => {
    const ids = [0, 1, 2, 3].filter((i) => bits & (1 << i));
    const amount = ids.reduce((sum, i) => sum + bottles[i], 0);
    const name = ids.map((i) => "가나다라"[i]).join("·");
    return { name, amount, n: ids.length, valid: amount >= draw };
  });
  const usable = choices.filter((t) => t.valid);
  const minBefore = Math.min(...usable.map((t) => t.amount));
  const capacity = Math.max(minBefore, final);
  const names = usable.filter((t) => t.amount <= capacity).map((t) => t.name);
  return { choices, capacity, names, final, minBefore };
}
it.each(draw.cases)(
  "all possible bottle groups and both high water marks (%#)",
  (item) => {
    const [a, b, c, d, amount] = readVolumes(item.content),
      bottles = [a, b, c, d];
    expect(item.parameters).toEqual({ bottles, draw: amount });
    const { choices, capacity, names, final, minBefore } = bottleOptions(
      bottles,
      amount,
    );
    expect(minBefore).not.toBe(final);
    expect(item.branch).toBe(
      minBefore > final ? "before-draw" : "after-refill",
    );
    expect(readVolumes(item.answer)).toEqual([capacity]);
    expect(item.answer.split(", ").slice(1).sort()).toEqual(names.sort());
    expect(choices.some((x) => x.n === 2 && !x.valid)).toBe(true);
    expect(choices.some((x) => x.n === 2 && x.amount > capacity)).toBe(true);
    expect(choices.some((x) => x.n === 2 && x.valid)).toBe(true);
    for (const x of choices.filter((t) => names.includes(t.name))) {
      const left = x.amount - amount,
        rest = bottles.reduce((a, b) => a + b) - x.amount;
      expect(
        item.steps.some(
          (s) => s.includes(x.name) && s.includes(`$${left}+${rest}=${final}$`),
        ),
      ).toBe(true);
    }
    for (const i of [0, 1, 2, 3, 4]) {
      expect(
        span(1, 36).some((n) => {
          const values = [...bottles, amount];
          values[i] = 50 * n;
          if (i < 4 && values[i] >= 1000) return false;
          const trial = bottleOptions(values.slice(0, 4), values[4]);
          return trial.names.length > 0 && trial.capacity !== capacity;
        }),
        `missing bottle or withdrawal ${i}`,
      ).toBe(true);
    }
  },
);

it("re-solves edited measurements and refuses overflowing starts, impossible fills and swapped units", () => {
  const task = pours.cases[0]!.content;
  offBank(
    pours,
    task.replace("$450\\,", "$250\\,"),
    "$(600, 500)$, $(950, 150)$",
  );
  expect(() => pours.solve(task.replace("$450\\,", "$900\\,"))).toThrow();
  expect(() =>
    pours.solve(
      task
        .replace("$950\\,", "$1\\,\\mathrm{L}\\ 950\\,")
        .replace("가 통이 비었습니다", "다 통이 가득 찼습니다"),
    ),
  ).toThrow();
  expect(() =>
    pours.solve(task.replace("\\mathrm{mL}", "\\mathrm{L}")),
  ).toThrow();
  offBank(
    draw,
    draw.cases[0]!.content.replace("$950\\,", "$850\\,"),
    "$1\\,\\mathrm{L}\\ 150\\,\\mathrm{mL}$, 가·다",
  );
  const low = draw.cases.find(
    (c) =>
      readVolumes(c.content)
        .slice(0, 4)
        .reduce((a, b) => a + b) < 1950,
  )!;
  expect(() =>
    draw.solve(low.content.replace(/\\mathrm\{L\}\\ \d+/, "\\mathrm{L}\\ 950")),
  ).toThrow();
  expect(() => draw.solve(low.content.replace("한 번", "두 번"))).toThrow();
});

const signals = byId("division-signals");
function machine(content: string) {
  const list = numbers(content);
  return {
    divisors: list.slice(0, 4),
    probes: list.slice(4),
    adaptive: content.includes("첫 표시를 보고"),
  };
}

// Add equal groups until the first group past the largest input. Two
// candidate divisors need a witness on either the first or the second try.
function signalPlans(ds: number[], inputs: number[], adaptive: boolean) {
  const exact = ds.map((d) => {
    const positions = new Set<number>();
    for (let n = d; n <= 99; n += d) positions.add(n);
    return positions;
  });
  const pairs = exact.flatMap((r, i) => exact.slice(0, i).map((l) => [l, r]));
  const result: number[][] = [];
  for (const a of inputs)
    for (const b of inputs)
      for (const c of adaptive ? inputs : [b]) {
        if (!adaptive && a >= b) continue;
        if (
          pairs.every(([l, r]) => {
            if (l.has(a) !== r.has(a)) return true;
            const next = l.has(a) ? b : c;
            return l.has(next) !== r.has(next);
          })
        )
          result.push(adaptive ? [a, b, c] : [a, b]);
      }
  return result;
}
function permuteFour(values: number[]): number[][] {
  if (!values.length) return [[]];
  return values.flatMap((n) =>
    permuteFour(values.filter((t) => t !== n)).map((t) => [n, ...t]),
  );
}
it("the 16 machines are distinct even after renaming divisors and inputs", () => {
  const shapes = signals.cases.map((item) => {
    const { divisors, probes } = machine(item.content);
    return permuteFour(divisors)
      .map((row) =>
        probes
          .map((p) => row.map((d) => Number(p % d === 0)).join(""))
          .sort()
          .join("-"),
      )
      .sort()[0];
  });
  expect(new Set(shapes).size).toBe(shapes.length);
});
const tupleList = (plans: number[][]) =>
  plans.map((t) => `$(${t.join(", ")})$`).join(", ");

it.each(signals.cases)(
  "every hidden divisor, input menu and decision timing matter (%#)",
  (item) => {
    const { divisors, probes, adaptive } = machine(item.content);
    expect(item.parameters).toEqual({ divisors, probes, adaptive });
    expect(item.branch).toBe(adaptive ? "after-first" : "both-before");
    const plans = signalPlans(divisors, probes, adaptive);
    expect(plans.length).toBeGreaterThan(1);
    expect(item.answer).toBe(tupleList(plans));
    // There is no successful fixed pair on any after-first page. Even
    // allowing repeated probes gives no other successful strategies.
    if (adaptive) {
      expect(signalPlans(divisors, probes, false)).toEqual([]);
      expect(new Set(plans.flat())).toEqual(new Set(probes));
      expect(plans.every(([a, b, c]) => a !== b && a !== c && b !== c)).toBe(
        true,
      );
      const fixedRule = signals.cases[0].content.split("입니다. ")[1];
      expect(() =>
        signals.solve(item.content.replace(/첫 표시를 보고.*/, fixedRule)),
      ).toThrow();
    } else {
      const responsive = signalPlans(divisors, probes, true);
      expect(responsive.some(([, b, c]) => b !== c)).toBe(true);
      const choice = signals.cases[1].content.split("입니다. ")[1];
      offBank(
        signals,
        item.content.replace(/두 수를 미리.*/, choice),
        tupleList(responsive),
      );
    }
    for (const d of divisors) {
      expect(
        signalPlans(
          divisors.filter((x) => x !== d),
          probes,
          adaptive,
        ).length,
      ).toBeGreaterThan(plans.length);
    }
    expect(
      span(11, 99).some(
        (p) =>
          !probes.includes(p) &&
          signalPlans(divisors, [...probes, p], adaptive).length > plans.length,
      ),
    ).toBe(true);
  },
);
it("re-evaluates unseen signal patterns and rejects repeated entries", () => {
  const text = signals.cases[0].content;
  offBank(
    signals,
    text.replace("$24$", "$20$"),
    "$(20, 35)$, $(20, 56)$, $(35, 56)$",
  );
  expect(() => signals.solve(text.replace("$3$", "$4$"))).toThrow();
  expect(() => signals.solve(text.replace("$18$", "$14$"))).toThrow();
  expect(() => signals.solve(text.replace("두 표시로", "한 표시로"))).toThrow();
});

const torn = byId("torn-log");
const entries = (text: string) =>
  Array.from(
    text.matchAll(/\$(\\square|\d+)\\cdots (\\square|\d+)\$/g),
    (match) =>
      match
        .slice(1)
        .map((field) => (field === "\\square" ? null : Number(field))),
  );

it("positions of the three surviving numbers vary independently of their values", () => {
  const masks = torn.cases.map((item) =>
    JSON.stringify(
      entries(item.content).map((pair) => pair.map((x) => x !== null)),
    ),
  );
  expect(new Set(masks).size).toBe(masks.length);
});

// Lay out groups of d objects on a strip, writing the number of full
// groups and the distance from the left end of each group. With at most
// six intervals and a remainder <=9 that drops, d cannot exceed 15. The
// single visible quotient is <=11, so this covers every possible start.
const strips = span(1, 15).map((d) => ({
  d,
  labels: span(0, 186).map((n) => {
    let groups = 0;
    while (n >= d) {
      groups++;
      n -= d;
    }
    return [groups, n];
  }),
}));

it.each(torn.cases)(
  "all cut positions work, and neither an endpoint nor a clue can be dropped (%#)",
  (item) => {
    const visible = entries(item.content),
      len = visible.length;
    expect(item.parameters).toEqual({ visible });
    const marks = visible.flatMap(([q, r], i) =>
      q !== null ? [[i, 0, q]] : r !== null ? [[i, 1, r]] : [],
    );
    expect(marks).toHaveLength(3);
    expect(marks.filter(([, side]) => side === 0)).toHaveLength(1);
    const [high, low] = marks.filter(([, side]) => side === 1);
    expect(high[2]).toBeGreaterThan(low[2]);
    expect(marks.find(([, side]) => side === 0)![2]).toBeLessThanOrEqual(11);
    expect(item.branch).toBe(
      high[0] > 0 && low[0] < len - 1 ? "both-sides" : "one-side",
    );
    const exact: {
      d: number;
      cut: number;
      record: string;
      whole: number[][];
    }[] = [];
    const extras = Array.from({ length: 5 }, () => new Set<string>());
    for (const { d, labels } of strips)
      for (let start = 0; start < 180; start++)
        for (let cut = 0; cut <= len; cut++) {
          let mismatch = -1;
          for (let j = 0; j < marks.length; j++) {
            const [i, field, value] = marks[j];
            if (labels[start + i + Number(i >= cut)][field] !== value) {
              if (mismatch >= 0) {
                mismatch = -2;
                break;
              }
              mismatch = j;
            }
          }
          const edge = cut === 0 || cut === len;
          if (mismatch === -2 || (edge && mismatch !== -1)) continue;
          const [q, r] = labels[start + cut],
            record = `$${q}\\cdots ${r}$`;
          if (edge || mismatch >= 0) {
            if (d <= 9 && start > 10 && start + len < 100)
              extras[edge ? (cut === 0 ? 3 : 4) : mismatch].add(d + record);
            continue;
          }
          expect(start).toBeGreaterThan(10);
          expect(start + len).toBeLessThan(100);
          expect(d).toBeLessThanOrEqual(9);
          expect((start + cut) % 10).not.toBe(0);
          exact.push({
            d,
            cut,
            record,
            whole: labels.slice(start, start + len + 1),
          });
        }
    expect(exact.map((t) => t.cut).sort()).toEqual(span(1, len - 1));
    const ds = [...new Set(exact.map((t) => t.d))];
    expect(ds).toHaveLength(2);
    expect(exact.some((t) => t.whole[t.cut][1] === 0)).toBe(true);
    for (const extra of extras)
      expect(
        [...extra].some((key) => exact.every((t) => key !== t.d + t.record)),
      ).toBe(true);
    const answers = ds.map((d) => {
      const rows = exact
        .filter((t) => t.d === d)
        .sort(
          (a, b) =>
            a.whole[a.cut][0] - b.whole[b.cut][0] ||
            a.whole[a.cut][1] - b.whole[b.cut][1],
        );
      return `나누는 수가 $${d}$일 때 ${rows.map((t) => t.record).join(", ")}`;
    });
    expect(item.answer).toBe(answers.join(" / "));
    const fullRows = item.steps
      .map(entries)
      .filter((row) => row.length >= len + 1);
    expect(fullRows).toEqual(
      exact
        .sort((a, b) => a.cut - b.cut)
        .map((t) => [...t.whole, t.whole[t.cut]]),
    );
    const raise = (s: string) =>
      s.replace(/\$(\d+)\\cdots /g, (_, q: string) => `$${+q + 1}\\cdots `);
    offBank(torn, raise(item.content), raise(item.answer));
  },
);
it("rejects invisible, repeated, out-of-order or unreachable torn clues", () => {
  const text = torn.cases[0].content;
  for (const changed of [
    text.replace("\\cdots", "\\times"),
    text.replace("$3\\cdots", "$\\square\\cdots"),
    text.replace("$\\square\\cdots", "$3\\cdots"),
    text.replace("\\cdots 7$", "\\cdots 1$"),
    text.replace("\\cdots 1$", "\\cdots 4$"),
    text.replace("중간 한 줄", "중간 두 줄"),
  ])
    expect(() => torn.solve(changed)).toThrow();
});

// Compare the work a child has to do, beyond distinct text or answers.
function allDifferent(shapes: unknown[]) {
  expect(new Set(shapes.map((s) => JSON.stringify(s))).size).toBe(
    shapes.length,
  );
}
it("neither rotating a motif nor swapping the other symbols creates another strip", () => {
  allDifferent(
    ribbon.cases.map(({ content }) => {
      const s = content.match(/‘(.*?)’/)![1]!.replaceAll("·", "");
      return Array.from(s, (_, j) => s.slice(j) + s.slice(0, j))
        .flatMap((t) => [t, Array.from(t).reverse().join("")])
        .flatMap((t) => [
          t,
          t.replace(/[달해]/g, (c) => (c === "달" ? "해" : "달")),
        ])
        .sort()[0];
    }),
  );
});
it("no graph becomes another after changing numbers and permuting rows", () => {
  for (const f of [legend, equalRows])
    allDifferent(
      f.cases.map((t) =>
        glyphs(t.content)
          .map((row) => row.join())
          .sort(),
      ),
    );
});
it("the error positions and the album remainder pairs are distinct", () => {
  allDifferent(
    unfinished.cases.map(({ content, answer }) => {
      const digits = numbers(content).slice(1, -1);
      return answer.replace(/\d+/g, (n) => String(digits.indexOf(+n)));
    }),
  );
  allDifferent(
    album.cases.map(({ content, answer, branch }) => {
      const [width, height] = numbers(content);
      return [
        branch,
        ...numbers(answer).map((n) => [
          Math.floor(n / width) % height,
          n % width,
        ]),
      ];
    }),
  );
});
it("ticket options change both the winners and how much the advance masks the need to repay", () => {
  allDifferent(exchange.cases.map((t) => t.answer.replace(/\d+/g, "")));
  allDifferent(
    exchange.cases.map(({ content, answer, steps }) => {
      const [fee, back, own, ...tickets] = numbers(content),
        [best] = numbers(answer);
      expect(own % (fee - back)).toBeGreaterThan(0);
      const loans = tickets.flatMap((a, i) =>
        content.includes("봉투 하나")
          ? [a]
          : tickets.slice(i + 1).map((b) => a + b),
      );
      return loans
        .map((loan) => {
          let have = own + loan;
          for (let i = 1; i < best; i++) {
            have -= fee;
            have += back;
          }
          expect(
            steps.some((step) =>
              step.includes(`$${have - loan}+${loan}=${have}$`),
            ),
          ).toBe(true);
          if (have >= fee) {
            const end = have - fee + back;
            expect(
              steps.some((step) =>
                step.includes(`$${end}-${loan}=${end - loan}$`),
              ),
            ).toBe(true);
          }
          // Stop only when unable to pay up front, including unpaid debt.
          have = own + loan;
          let turns = 0;
          while (have >= fee) {
            have = have - fee + back;
            turns++;
          }
          return turns - best;
        })
        .sort((a, b) => a - b);
    }),
  );
});
it("bottle choices give different feasible sets and different boundary cases with labels removed", () => {
  const profiles = draw.cases.map(({ content }) => {
    const measured = readVolumes(content),
      amount = measured.pop()!;
    const { capacity, choices } = bottleOptions(measured, amount);
    const decisions = choices.map((c) =>
      !c.valid ? "short" : c.amount > capacity ? "over" : "fits",
    );
    measured.sort((a, b) => a - b);
    const tied = measured.map((n) => measured.indexOf(n));
    const sorted = bottleOptions(measured, amount).choices;
    const boundaries = sorted
      .filter((c) => c.n === 2 || c.n === 3)
      .map((c) =>
        c.amount < amount
          ? "short"
          : c.amount === amount
            ? "draw"
            : c.amount > capacity
              ? "over"
              : c.amount === capacity
                ? "full"
                : "between",
      );
    return { decisions, shape: [tied, boundaries] };
  });
  allDifferent(profiles.map((t) => t.decisions));
  allDifferent(profiles.map((t) => t.shape));
});

it.each(exchange.cases)(
  "each payment, refund, starting supply and envelope can change the result (%#)",
  (item) => {
    const values = numbers(item.content),
      single = item.content.includes("봉투 하나");
    const names = single
      ? ["가", "나", "다", "라"]
      : ["가나", "가다", "가라", "나다", "나라", "다라"];
    for (let i = 0; i < values.length; i++) {
      const range = i === 2 ? span(11, 99) : span(1, 9);
      const witness = range.some((n) => {
        const trial = values.slice();
        trial[i] = n;
        const [fee, back, owned, ...envelopes] = trial;
        if (fee <= back || values[i] === n) return false;
        const limits = names.map((s) => {
          const loan = Array.from(
            s,
            (c) => envelopes["가나다라".indexOf(c)],
          ).reduce((a, b) => a + b);
          let own = owned,
            played = 0;
          while (own + loan >= fee && own >= fee - back) {
            own -= fee - back;
            played++;
          }
          return played;
        });
        const best = Math.max(...limits);
        const labels = names
          .filter((_, k) => limits[k] === best)
          .map((s) => Array.from(s).join("·"));
        const answer = `최대 $${best}$번, ${labels.join(", ")}`;
        if (answer === item.answer) return false;
        let k = 0;
        const changed = item.content.replace(
          /\$\d+\$/g,
          () => `$${trial[k++]}$`,
        );
        expect(exchange.solve(changed)).toBe(answer);
        return true;
      });
      expect(witness, `ticket condition ${i}`).toBe(true);
    }
  },
);

const alternateRows = span(1, 7).flatMap((big) =>
  span(1, 8 - big).map((small) => [big, small]),
);
it.each(legend.cases)(
  "hiding either pictograph line makes the key ambiguous (%#)",
  (item) => {
    const lines = glyphs(item.content).slice(0, 2),
      [total] = numbers(item.content);
    const firstWins = item.content.includes("동화책을 더");
    for (const i of [0, 1]) {
      const [a, b] = lines[1 - i];
      const fixedWins = i === 1 ? firstWins : !firstWins;
      expect(
        span(2, total).some((x) =>
          span(1, x - 1).some((y) => {
            if (numbers(item.answer).join() === [x, y].join()) return false;
            const fixed = a * x + b * y,
              other = total - fixed;
            if (fixedWins ? fixed <= other : fixed >= other) return false;
            return alternateRows.some(([p, q]) => p * x + q * y === other);
          }),
        ),
      ).toBe(true);
    }
  },
);

it.each(equalRows.cases)(
  "hiding any one allocation admits a different final picture total (%#)",
  (item) => {
    const [large, small] = numbers(item.content);
    const rows = glyphs(item.content).slice(2);
    for (const [index, [missing]] of rows.entries()) {
      const fixed = rows.filter((_, i) => i !== index);
      const a = fixed[0][0] + fixed[1][0],
        b = fixed[0][1] + fixed[1][1];
      // Changing the total number of large symbols changes every answer
      // tuple. Exhibit a feasible allocation of both types to all rows.
      const possible = alternateRows.some(([p, q]) => {
        if (p === missing) return false;
        const big = a + p,
          tiny = b + q;
        const target = (big * large + tiny * small) / 3;
        if (!Number.isInteger(target)) return false;
        return span(0, big).some((x) =>
          span(0, big - x).some((y) => {
            const counts = [x, y, big - x - y].map(
              (n) => (target - n * large) / small,
            );
            return (
              counts.every((n) => n >= 0 && Number.isInteger(n)) &&
              counts.reduce((u, v) => u + v) === tiny
            );
          }),
        );
      });
      expect(possible, `allocation row ${index}`).toBe(true);
    }
  },
);
