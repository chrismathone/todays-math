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
