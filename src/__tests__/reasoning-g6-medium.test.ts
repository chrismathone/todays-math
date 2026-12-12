import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g6MediumAnchors,
  g6MediumFamilies,
} from "@/lib/examStudy/families/reasoning/g6Medium";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const [
  airtime,
  invitations,
  discounts,
  votes,
  strip,
  semicircles,
  photos,
  bottles,
  prismNet,
  frames,
  train,
] = g6MediumFamilies;
const digits = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

// Replace exactly one printed value while keeping all the other givens.
function vary(content: string, index: number, value: number) {
  let i = 0;
  return content.replace(/\d+(?:\.\d+)?/g, (s) =>
    i++ === index ? String(value) : s,
  );
}

it("uses only core terms in the actual grade-six bank and textbook lessons", () => {
  const bank = JSON.parse(readFileSync("data/concept-blank/e6.json", "utf8"))
    .concepts as { id: string; section: string; term: string }[];
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as { sectionKey: string; title: string; conceptIds: string[] }[];
  const terms: Record<string, string> = {
    "e6-2-4-5-c1": "비례배분",
    "e6-1-2-3-c3": "전개도 판별",
    "e6-1-2-3-c2": "삼각기둥 전개도의 면",
    "e6-1-2-2-c5": "각기둥의 구성 요소의 수",
    "e6-1-2-2-c1": "각기둥의 이름",
    "e6-1-4-4-c2": "거리와 시간의 비율",
    "e6-1-4-4-c1": "단위량에 대한 크기",
    "e6-1-5-2-c1": "항목별 백분율의 뜻",
    "e6-1-5-2-c2": "띠의 경계 정하기",
    "e6-1-5-4-c1": "원그래프 준비",
    "e6-1-5-4-c2": "원그래프 눈금 한 칸의 백분율",
    "e6-2-2-5-c1": "남는 양",
    "e6-2-2-5-c2": "완전한 묶음 수",
    "e6-2-2-5-c3": "소수 나눗셈의 나머지 단위",
    "e6-2-4-5-c3": "전체를 몇 몫으로 보기",
    "e6-1-4-6-c1": "할인율",
    "e6-1-4-6-c2": "전체의 몇 $\\%$에 해당하는 양 구하기",
  };
  expect(Object.keys(g6MediumAnchors).sort()).toEqual(
    g6MediumFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g6MediumAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const family of g6MediumFamilies) {
    expect(family.id).toMatch(/^reasoning-g6-[a-z]+(?:-[a-z]+)*$/);
    expect([family.grade, family.difficulty]).toEqual(["초6", "심화중"]);
    const ids = g6MediumAnchors[family.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = bank.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::")[2]).toBe(family.section);
      const lesson = lessons.find((l) => l.sectionKey === concept.section)!;
      expect(lesson.title).toBe(family.section);
      expect(lesson.conceptIds).toContain(id);
    }
  }
});

// Check the working as printed, including the intermediate arithmetic.
function checkArithmetic(tex: string) {
  const simple = tex.replace(/\\%|\\,\\mathrm\{[A-Za-z]+\}|\s/g, "");
  if (!simple.includes("=") || simple.includes("\\overline")) return;
  // The printed expressions use sums, differences, a ratio or a single
  // multiplication/division per term. Fail on any new, unparsed notation.
  function valueOf(side: string) {
    const sum = side
      .replace(/\((\d+)\+(\d+)\)/g, (_, a, b) => String(Number(a) + Number(b)))
      .replace(/([\d.]+)(\\times|\\div|:)([\d.]+)/g, (_, a, op, b) =>
        String(
          op === "\\times" ? Number(a) * Number(b) : Number(a) / Number(b),
        ),
      );
    expect(sum, tex).toMatch(/^\d+(?:\.\d+)?(?:[+-]\d+(?:\.\d+)?)*$/);
    return sum
      .match(/[+-]?\d+(?:\.\d+)?/g)!
      .map(Number)
      .reduce((a, b) => a + b);
  }
  const sides = simple.split("=");
  expect(sides, tex).toHaveLength(2);
  expect(valueOf(sides[0]), tex).toBeCloseTo(valueOf(sides[1]), 8);
}

for (const f of g6MediumFamilies) {
  describe(f.id, () => {
    it("cycles through distinct tasks without matching answers or branches across the seam", () => {
      const { cases } = f;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      const mask = (text: string) => text.replace(/\d+(?:\.\d+)?/g, "#");
      const wording = cases.map((q) => mask(q.content));
      for (const prompt of new Set(wording))
        expect(
          wording.filter((s) => s === prompt).length * 2,
        ).toBeLessThanOrEqual(cases.length);
      for (const field of [
        "content",
        "parameters",
        "methods",
        "answer",
      ] as const) {
        expect(new Set(cases.map((q) => JSON.stringify(q[field]))).size).toBe(
          cases.length,
        );
      }
      for (const field of ["branch", "answer"] as const) {
        const values = cases.map((q) => q[field]);
        expect(new Set(values).size).toBeGreaterThanOrEqual(2);
        for (const v of new Set(values))
          expect(values.filter((x) => x === v).length * 2).toBeLessThanOrEqual(
            cases.length,
          );
      }
      const adapter = createReasoningFamily(f);
      const cycle = cases.map((_, i) => {
        const draft = adapter.generate(-17, i);
        expect(adapter.verify(draft).errors).toEqual([]);
        const source = cases.find((q) => q.content === draft.content)!;
        expect(draft.parameters).toEqual(source.parameters);
        const rubric = structuredClone(draft.rubric!);
        if (rubric.revision !== 2) throw Error("개별 부분점수가 없습니다.");
        rubric.criteria[0].scoring.partial[0].condition = "답만 맞는 경우";
        for (const bad of [
          { parameters: { ...draft.parameters, seed: i } },
          { content: draft.content.slice(1) },
          { answer: draft.answer + " 또는 다른 답" },
          { solution: draft.solution.slice(3) },
          { rubric },
        ])
          expect(adapter.verify({ ...draft, ...bad }).valid).toBe(false);
        return source;
      });
      expect(new Set(cycle).size).toBe(cases.length);
      cycle.forEach((q, i) => {
        const next = cycle[(i + 1) % cycle.length];
        expect(next.branch).not.toBe(q.branch);
        expect(next.answer).not.toBe(q.answer);
        expect(mask(next.content)).not.toBe(mask(q.content));
      });
    });
    it.each(f.cases)(
      "reads the full question, checks solutions, rubric and strict math %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        expect(proofreadReasoningCase(f, q).changes).toEqual([]);
        expect(q.branch).toMatch(/^[가-힣 ]+$/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
        expect(q.steps.join("\n")).not.toMatch(
          /[?？]|(?:하세요|해요|봅시다|해라|할까|습니다)\.|단계/,
        );
        expect(q.steps.every((s) => s.endsWith("."))).toBe(true);
        expect(q.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of q.methods)
          expect(new Set(Object.values(mark)).size).toBe(4);
        for (const line of [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          f.insight,
        ]) {
          expect(line).not.toMatch(
            /undefined|NaN|Infinity|차을|방정식|연립|미지수|좌표|기울기|구간|최댓값|최솟값|\\sqrt|\$\$/,
          );
          expect(bareNumbers(line), line).toEqual([]);
          expect(josaFaults(line), line).toEqual([]);
          expect(runawayDecimals(line), line).toEqual([]);
          const parts = line.split("$");
          expect(parts.length % 2).toBe(1);
          for (let i = 1; i < parts.length; i += 2) {
            katex.renderToString(parts[i], {
              throwOnError: true,
              strict: "error",
              trust: false,
            });
            if (q.steps.includes(line)) checkArithmetic(parts[i]);
          }
        }
        for (const bad of [
          q.content + " 단, 마지막 조건은 무시한다.",
          q.content.slice(1),
          q.content.slice(0, -1),
          q.content.replace(/\d+/, "-1"),
          q.content.replace(/\d+/, "999999999999999"),
          q.content.replace(".", "라는 조건은 틀렸다."),
        ])
          expect(() => f.solve(bad)).toThrow();
        expect(() => f.solve(q.content, { version: 2 })).toThrow();
      },
    );
  });
}

it.each(airtime.cases)(
  "uses equal lengths, both ratios and the actual sum or difference %#",
  (q) => {
    const [a, b, c, d, m] = digits(q.content);
    const sum = q.content.includes("합은");
    expect(q.parameters).toEqual({
      first: [a, b],
      second: [c, d],
      relation: sum ? "합" : "차",
      minutes: m,
    });
    const hits: number[][] = [];
    let unequal = false,
      noFirst = false,
      noSecond = false,
      noClue = false;
    // Build each programme separately. Keeping the music times but changing
    // just one story duration witnesses the necessity of each ratio.
    for (let i = 1; i <= 150; i++)
      for (let j = 1; j <= 150; j++) {
        const x = i * a,
          y = j * c,
          t = x + i * b,
          u = y + j * d;
        if ((sum ? x + y : Math.abs(x - y)) !== m) {
          if (t === u) noClue = true;
        } else if (t === u) hits.push([t, x, y]);
        else {
          unequal = true;
          if (x < u) noFirst = true;
          if (y < t) noSecond = true;
        }
      }
    expect([unequal, noFirst, noSecond, noClue]).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(hits).toEqual([digits(q.answer)]);
    const [t, x, y] = hits[0];
    expect(airtime.solve(q.content.replace(`$${m}$분`, `$${2 * m}$분`))).toBe(
      `전체 $${2 * t}$분, 첫째 안의 음악 $${2 * x}$분, 둘째 안의 음악 $${2 * y}$분`,
    );
    expect(() =>
      airtime.solve(
        q.content.replace(
          /시간의 (합은|차는)/,
          sum ? "시간의 차는" : "시간의 합은",
        ),
      ),
    ).toThrow();
  },
);

it.each(invitations.cases)(
  "requires the ratio, the specified village and the right side of the stock %#",
  (q) => {
    const [stock, a, b, pack] = digits(q.content);
    const print = q.content.includes("한 장도 남기지");
    const town = q.content.includes("솔마을에 보낼") ? "솔" : "별";
    expect(q.parameters).toEqual({ stock, ratio: [a, b], town, pack, print });
    function closest(
      ratio: boolean,
      bag: boolean,
      up: boolean,
      recipient = town,
    ) {
      for (let i = 0; i <= stock; i++) {
        const total = stock + (up ? i : -i);
        for (let x = 1; x < total; x++) {
          const y = total - x;
          if (ratio && x * b !== y * a) continue;
          if (bag && (recipient === "솔" ? x : y) % pack) continue;
          return [x, y, i];
        }
      }
      throw Error("배분 불가");
    }
    const best = closest(true, true, print);
    expect(best).toEqual(digits(q.answer));
    expect(closest(false, true, print)[2]).toBe(0);
    expect(
      invitations.solve(vary(q.content, 0, stock + (print ? -1 : 1))),
    ).not.toBe(q.answer);
    expect(closest(true, false, print)[2]).toBeLessThan(best[2]);
    const other = town === "솔" ? "별" : "솔";
    const wrongTown = closest(true, true, print, other);
    expect(wrongTown[2]).toBeLessThan(best[2]);
    expect(
      digits(
        invitations.solve(
          q.content.replace(
            `${town}마을에 보낼 초대권만`,
            `${other}마을에 보낼 초대권만`,
          ),
        ),
      ),
    ).toEqual(wrongTown);
    expect(closest(true, true, !print)).not.toEqual(best);
    expect(() =>
      invitations.solve(q.content.replace("초대권만", "초대권도")),
    ).toThrow();
  },
);

it.each(discounts.cases)(
  "checks the reference price, the tempting wrong calculation and the actual conclusion %#",
  (q) => {
    const [a, b, amount, c] = digits(q.content);
    const reverse = q.content.includes("첫 할인 뒤 가격은");
    const basis = reverse ? "첫 할인 뒤 가격" : "정가";
    expect(q.parameters).toEqual({
      amount,
      basis,
      first: a,
      second: b,
      single: c,
    });
    // The reference is essential. Independently restore a missing sticker price.
    const price = reverse
      ? range(1, 1000)
          .map((n) => 100 * n)
          .find((n) => n - (n * a) / 100 === amount)!
      : amount;
    const changed = q.content
      .replace(
        reverse ? "첫 할인 뒤 가격은" : "정가는",
        reverse ? "정가는" : "첫 할인 뒤 가격은",
      )
      .replace(
        `$${amount}$원`,
        `$${reverse ? price : price - (price * a) / 100}$원`,
      );
    expect(discounts.solve(changed)).toBe(q.answer);
    const otherFirst = reverse
      ? range(1, 89).find((rate) => rate !== a && amount % (100 - rate) === 0)!
      : range(1, 89).find(
          (rate) => rate !== a && (price * rate) % 10000 === 0,
        )!;
    // With a supplied intermediate price the first rate still changes the
    // shared sticker price and therefore the amount paid at the other store.
    for (const [i, newValue] of [
      otherFirst,
      b + 1,
      amount * 2,
      c + 1,
    ].entries())
      expect(discounts.solve(vary(q.content, i, newValue))).not.toBe(q.answer);
    expect(a + b).toBeGreaterThan(c);
    const combined = a + b - (a * b) / 100;
    const sun = Math.round((price * (100 - combined)) / 100),
      moon = price - (price * c) / 100;
    expect(digits(q.answer)).toEqual([sun, moon]);
    expect(q.answer.includes("결론은 맞다")).toBe(sun < moon);
    expect(q.answer).toContain("근거");
    expect(q.answer).toContain("틀렸");
    expect(sun - (price * (100 - a - b)) / 100).toBe((price * a * b) / 10000);
    for (const omitted of [a, b])
      expect((price * (100 - omitted)) / 100).not.toBe(sun);
    expect(moon).not.toBe(price);
    expect(() =>
      discounts.solve(q.content.replace("그 가격에서", "정가에서")),
    ).toThrow();
  },
);

it.each(votes.cases)(
  "requires a growing total and distinguishes equality from exceeding the target %#",
  (q) => {
    const [total, yes, p] = digits(q.content);
    const strict = q.content.includes("넘어야");
    expect(q.parameters).toEqual({
      total,
      yes,
      percent: p,
      condition: strict ? "초과" : "이상",
    });
    function first(over: boolean, grows = true) {
      return range(0, 100).find((i) => {
        const baseline = (p * (grows ? total + i : total)) / 100;
        return over ? yes + i > baseline : yes + i >= baseline;
      })!;
    }
    const k = first(strict);
    expect(digits(q.answer)).toEqual([k, total + k, yes + k]);
    expect(first(true) - first(false)).toBe(1);
    expect(first(strict, false)).toBeLessThan(k);
    for (const [i, newValue] of [total + 1, yes - 1, p + 6].entries())
      expect(votes.solve(vary(q.content, i, newValue))).not.toBe(q.answer);
    expect(
      votes.solve(
        q.content.replace(
          /를 넘어야| 이상이어야/,
          strict ? " 이상이어야" : "를 넘어야",
        ),
      ),
    ).not.toBe(q.answer);
    expect(() =>
      votes.solve(q.content.replace("찬성하는 회원만", "반대하는 회원만")),
    ).toThrow();
  },
);

const values = (line: string) =>
  (line.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

it.each(strip.cases)(
  "needs the direction: otherwise both boundaries can be corrected %#",
  (q) => {
    const [total, , , left, right, animals] = digits(q.content);
    const direction = q.content.includes("위치보다 왼쪽") ? "왼쪽" : "오른쪽";
    expect(q.parameters).toEqual({ total, animals, left, right, direction });
    // Try every position for one boundary while holding the other fixed.
    const moves = range(1, 99)
      .flatMap((v) => [
        [v, right],
        [left, v],
      ])
      .filter(
        ([a, b]) =>
          a < b &&
          (a !== left || b !== right) &&
          !((a * total) % 100) &&
          !((b * total) % 100),
      );
    const oriented = ([a, b]: number[]) =>
      a + b > left + right === (direction === "왼쪽");
    const size = ([a, b]: number[]) => (b - a) * total === animals * 100;
    expect(moves.filter(size)).toHaveLength(2);
    expect(moves.filter(oriented).length).toBeGreaterThan(1);
    const hits = moves.filter(oriented).filter(size);
    expect(hits).toHaveLength(1);
    const [[a, b]] = hits;
    // If either drawn position is unknown it is even possible for the
    // *other* boundary to be the one needing repair.
    for (const i of [0, 3, 4, 5]) {
      const witness = range(i === 0 ? 10 : 1, i === 0 ? 400 : 99).find(
        (value) => {
          const readings = digits(q.content);
          if (readings[i] === value) return false;
          readings[i] = value;
          const [n, , , l, r, count] = readings;
          if (l >= r || (100 * count) % n) return false;
          const span = (100 * count) / n;
          return [
            [r - span, r],
            [l, l + span],
          ].some(
            ([x, y]) =>
              x > 0 &&
              y < 100 &&
              x + y !== l + r &&
              !((x * n) % 100) &&
              !((y * n) % 100) &&
              x + y > l + r === (direction === "왼쪽") &&
              ((i !== 3 && i !== 4) || (x === l) !== (a === left)),
          );
        },
      );
      expect(witness, `${q.content} (조건 ${i})`).toBeDefined();
      expect(strip.solve(vary(q.content, i, witness!))).not.toBe(q.answer);
    }
    expect(digits(q.answer)).toEqual([
      a === left ? right : left,
      a === left ? b : a,
      (a * total) / 100,
      animals,
      ((100 - b) * total) / 100,
    ]);
    expect(
      strip.solve(
        q.content.replace(
          `위치보다 ${direction}`,
          direction === "왼쪽" ? "위치보다 오른쪽" : "위치보다 왼쪽",
        ),
      ),
    ).not.toBe(q.answer);
    expect(() =>
      strip.solve(
        q.content.replace(
          `$${animals}$장이다`,
          `$${((right - left) * total) / 100}$장이다`,
        ),
      ),
    ).toThrow();
  },
);

const kinds = ["연극", "노래", "춤", "연주", "마술"];
// Start with the play, then lay pieces edge to edge in every possible order.
function halfOrders([ticks, p, s, d, m]: number[]) {
  const cells = [(ticks * p) / 100, (ticks * s) / 100, d, m];
  cells.push(ticks - cells.reduce((a, b) => a + b));
  const sets = new Set<string>();
  function extend(placed: number[], size: number) {
    if (size === ticks / 2) {
      sets.add(
        placed
          .map((i) => kinds[i])
          .sort()
          .join(),
      );
      return;
    }
    for (let i = 1; i < 5; i++)
      if (!placed.includes(i) && size + cells[i] <= ticks / 2)
        extend([...placed, i], size + cells[i]);
  }
  if (cells.every((x) => Number.isInteger(x) && x > 0 && 2 * x < ticks))
    extend([0], cells[0]);
  return sets;
}

it.each(semicircles.cases)(
  "reassembles both halves and finds a different grouping if any datum is omitted %#",
  (q) => {
    const data = digits(q.content);
    const combined = q.content.includes("연극과 노래를 합하면");
    const [ticks, shown, song, dance, music] = data;
    expect(q.parameters).toEqual({
      ticks,
      combined,
      shown,
      song,
      dance,
      music,
    });
    const unpack = ([n, x, s, d, m]: number[]) => [
      n,
      combined ? x - s : x,
      s,
      d,
      m,
    ];
    const [, play] = unpack(data);
    const trueSets = halfOrders(unpack(data));
    const labels = [...q.answer.matchAll(/\(([^)]+)\)/g)].map((m) =>
      m[1].split(", ").sort().join(),
    );
    expect(labels.length).toBe(trueSets.size);
    expect(new Set(labels)).toEqual(trueSets);
    expect(values(q.answer)).toEqual([
      100 - play - song - ((dance + music) * 100) / ticks,
    ]);
    for (let i = 0; i < data.length; i++) {
      const alternative = range(i ? 1 : 10, i ? 75 : 120).find((x) => {
        const changed = [...data];
        changed[i] = x;
        const sets = halfOrders(unpack(changed));
        return (
          sets.size &&
          (sets.size !== trueSets.size ||
            [...sets].some((s) => !trueSets.has(s)))
        );
      });
      expect(alternative, `${q.content} (조건 ${i})`).toBeDefined();
      expect(semicircles.solve(vary(q.content, i, alternative!))).not.toBe(
        q.answer,
      );
    }
    expect(() =>
      semicircles.solve(
        q.content.replace("순서를 바꿔도 된다", "순서를 지켜야 한다"),
      ),
    ).toThrow();
    expect(() =>
      semicircles.solve(
        q.content.replace(`$${dance}$칸, 연주는`, "$99$칸, 연주는"),
      ),
    ).toThrow();
  },
);

it.each(photos.cases)(
  "fits the maximum number of photos and rejects both the extra and the missing gap %#",
  (q) => {
    const [w, p, g] = values(q.content);
    const [width, photo, gap] = [w, p, g].map((v) => Math.round(v * 100));
    const ends = q.content.includes("뒤에도");
    expect(q.parameters).toEqual({ width: w, photo: p, gap: g, ends });
    const required = (n: number) => photo * n + gap * (ends ? n + 1 : n - 1);
    const max = range(1, width)
      .filter((i) => required(i) <= width)
      .at(-1)!;
    const rest = width - required(max);
    expect(values(q.answer)).toEqual([max, rest / 100]);
    expect(required(max + 1)).toBeGreaterThan(width);
    expect(Math.floor(width / photo)).toBeGreaterThan(max);
    expect(Math.floor(width / (photo + gap))).toBe(max + (ends ? 1 : -1));
    expect(rest > photo).toBe(ends);
    for (const [i, cm] of [width, photo, gap].entries())
      expect(photos.solve(vary(q.content, i, (cm + 1) / 100))).not.toBe(
        q.answer,
      );
    expect(() =>
      photos.solve(q.content.replace("한 줄로", "두 줄로")),
    ).toThrow();
    expect(() =>
      photos.solve(q.content.replace(`$${g}\\,`, "$0.0\\,")),
    ).toThrow();
  },
);

it.each(bottles.cases)(
  "checks full bottles, indivisible quantities and leftover witnesses in both tanks %#",
  (q) => {
    const [first, second, count, left, unit] = values(q.content);
    const minimum = q.content.includes("모두 담으려면 최소");
    expect(unit).toBe(0.1);
    expect(q.parameters).toEqual({ first, second, count, minimum, left });
    const [a, b, r] = [first, second, left].map((v) => Math.round(v * 10));
    const all = range(1, b);
    const fromA = (v: number) =>
      minimum
        ? v * (count - 1) < a && a <= v * count
        : v * count <= a && a < v * (count + 1);
    const fromB = (v: number) => b % v === r;
    const valid = all.filter(fromA).filter(fromB);
    expect(values(q.answer)).toEqual(
      valid.flatMap((v) => [v / 10, Math.floor(b / v)]),
    );
    expect(all.filter(fromA).some((v) => !fromB(v))).toBe(true);
    expect(all.filter(fromB).some((v) => !fromA(v))).toBe(true);
    expect(all.some((v) => fromA(v) && v > r && (b - r) % v !== 0)).toBe(true);
    // Each clue admits a second, positive measurement which would change
    // the possible capacities. Keep an actual remainder even when varying it.
    const inputs = [a, b, count, r];
    const alternatives = [
      range(11, 99),
      range(11, 199),
      range(1, 9),
      range(1, 19),
    ];
    for (const [i, choices] of alternatives.entries()) {
      const witness = choices.find((x) => {
        if (x % 10 === 0 || x === inputs[i]) return false;
        const changed = inputs.slice();
        changed[i] = x;
        const [volume, juice, bottles, rest] = changed;
        if (juice <= rest) return false;
        const capacities = range(1, juice).filter(
          (v) =>
            (minimum ? Math.ceil : Math.floor)(volume / v) === bottles &&
            juice % v === rest,
        );
        return capacities.length && capacities.join() !== valid.join();
      });
      expect(witness, `${q.content} (조건 ${i})`).toBeDefined();
      expect(
        bottles.solve(vary(q.content, i, witness! / (i === 2 ? 1 : 10))),
      ).not.toBe(q.answer);
    }
    // Ignoring the 0.1 L scale allows a nonintegral number of tenths.
    expect(
      all.some(
        (k) =>
          (b - r) % k !== 0 &&
          b - r > k * r &&
          (minimum ? Math.ceil : Math.floor)((a * k) / (b - r)) === count,
      ),
    ).toBe(true);
    expect(valid).toHaveLength(minimum ? 2 : 1);
    if (!minimum) {
      expect(all.some((v) => fromA(v) && v <= r && (b - r) % v === 0)).toBe(
        true,
      );
    } else {
      expect(all.some((v) => fromB(v) && v * (count - 1) >= a)).toBe(true);
      expect(valid.some((v) => v * count > a)).toBe(true);
    }
    expect(() =>
      bottles.solve(q.content.replace("섞지 않고", "섞어서")),
    ).toThrow();
    expect(() =>
      bottles.solve(
        q.content.replace(
          "0.1\\,\\mathrm{L}$의 자연수",
          "0.2\\,\\mathrm{L}$의 자연수",
        ),
      ),
    ).toThrow();
  },
);

it.each(prismNet.cases)(
  "closes the unoccupied end with both neighbours correctly oriented %#",
  (q) => {
    const [first, middle, perimeter] = digits(q.content);
    const last = perimeter - first - middle;
    const widths = [first, middle, last];
    const above = q.content.includes("띠의 위쪽");
    const ac = q.content.includes("\\mathrm{AC}");
    const long = q.content.includes("가장 긴");
    expect(q.parameters).toEqual({
      first,
      middle,
      perimeter,
      occupied: above ? "위" : "아래",
      edge: ac ? "AC" : "BC",
      rank: long ? "긴" : "짧은",
    });
    expect(new Set(widths).size).toBe(3);
    expect(2 * Math.max(...widths)).toBeLessThan(perimeter);
    // Walk from the common endpoint of the named side and the hinge.
    // The three rows list hinge, left neighbour, right neighbour.
    const arrangements = [
      [first, last, middle],
      [middle, first, last],
      [last, middle, first],
    ];
    const at = arrangements.findIndex(
      (edges) =>
        edges[ac ? 1 : 2] ===
        (long ? Math.max(...widths) : Math.min(...widths)),
    );
    expect(q.answer).toContain(
      `직사각형 ${["가", "나", "다"][at]}의 ${above ? "아랫변" : "윗변"}`,
    );
    expect(digits(q.answer)).toEqual(arrangements[at]);
    for (const label of ["AB", "AC", "BC"])
      expect(q.answer).toContain(`\\overline{\\mathrm{${label}}}`);
    const fields = [
      q.content,
      q.answer,
      ...q.steps,
      ...q.methods.flatMap((m) => Object.values(m)),
    ].join("\n");
    expect(
      fields.replace(
        /\\overline\{\\mathrm\{(?:AB|AC|BC)\}\}|\\mathrm\{(?:ABC|A|B)\}/g,
        "",
      ),
    ).not.toMatch(/[A-Z]/);
    // An omitted width could be swapped with the unknown width, keeping
    // the perimeter, and another perimeter could support a different triangle.
    const alternateLast = range(1, first + middle - 1).find(
      (v) => !widths.includes(v) && v > Math.abs(first - middle),
    )!;
    for (const [old, next] of [
      [first, last],
      [middle, last],
      [perimeter, first + middle + alternateLast],
    ])
      expect(
        prismNet.solve(q.content.replace(`$${old}\\,`, `$${next}\\,`)),
      ).not.toBe(q.answer);
    for (const changed of [
      q.content.replace(above ? "위쪽" : "아래쪽", above ? "아래쪽" : "위쪽"),
      q.content.replace(long ? "긴 변" : "짧은 변", long ? "짧은 변" : "긴 변"),
      q.content.replace(ac ? "{AC}" : "{BC}", ac ? "{BC}" : "{AC}"),
    ])
      expect(prismNet.solve(changed)).not.toBe(q.answer);
    expect(() =>
      prismNet.solve(
        q.content.replace(`$${perimeter}\\,`, `$${2 * (first + middle)}\\,`),
      ),
    ).toThrow();
    expect(() =>
      prismNet.solve(q.content.replace("\\overline{\\mathrm{AB}}", "AB")),
    ).toThrow();
  },
);

it.each(frames.cases)(
  "builds actual rim and upright edges before checking the face clue %#",
  (q) => {
    const [pieces, result] = digits(q.content);
    const sum = q.content.includes("합은");
    expect(q.parameters).toEqual({
      pieces,
      result,
      relation: sum ? "합" : "차",
    });
    const hits: string[] = [];
    let noTotal = false,
      noRelation = false;
    const names = [
      "",
      "",
      "",
      "삼",
      "사",
      "오",
      "육",
      "칠",
      "팔",
      "구",
      "십",
      "십일",
      "십이",
    ];
    for (let n = 3; n <= pieces; n++) {
      const edges: number[][] = [];
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        edges.push([i, next], [n + i, n + next], [i, n + i]);
      }
      const corners = new Set(edges.flat()).size;
      const cost = corners + edges.length;
      if (cost > pieces) break;
      const faces = 2 + edges.filter(([x, y]) => x < n && y >= n).length;
      for (let m = 1; m <= pieces; m++) {
        const fits = cost * m === pieces;
        const matches = (sum ? faces + m : Math.abs(faces - m)) === result;
        if (!fits && matches) noTotal = true;
        if (fits && !matches) noRelation = true;
        if (fits && matches) hits.push(`${names[n]}각기둥 $${m}$개`);
      }
    }
    expect([noTotal, noRelation]).toEqual([true, true]);
    expect(hits).toHaveLength(sum ? 2 : 1);
    expect(q.answer).toBe(hits.join(" 또는 "));
    expect(() =>
      frames.solve(q.content.replace(`$${pieces}$`, `$${pieces + 1}$`)),
    ).toThrow();
    expect(() =>
      frames.solve(q.content.replace("면 수와", "꼭짓점 수와")),
    ).toThrow();
  },
);

it("also solves a new frame prompt in which interchanging equal factors adds no case", () => {
  const prompt = frames.cases.find((q) => q.content.includes("합은"))!.content;
  const changed = vary(vary(prompt, 0, 80), 1, 10);
  expect(frames.cases.some((q) => q.content === changed)).toBe(false);
  expect(frames.solve(changed)).toBe("사각기둥 $4$개");
});

it.each(train.cases)(
  "reconstructs both passage times from front and rear travel distances %#",
  (q) => {
    const [sign, bridge, time] = values(q.content);
    const full = q.content.includes("다리에서 열차의 맨 앞이");
    expect(q.parameters).toEqual({
      bridge,
      sign,
      time,
      start: full ? "맨 앞" : "맨 뒤",
      end: full ? "맨 뒤" : "맨 앞",
    });
    const width = Math.round(bridge * 100);
    const [, speed, length] = digits(q.answer);
    expect(length / speed).toBe(sign);
    expect((full ? width + length : width - length) / speed).toBe(time);
    expect((full ? width - length : width + length) / speed).not.toBe(time);
    expect(width / time).not.toBe(speed);
    for (const i of [0, 2]) {
      const seconds = range(1, 99).find((s) => {
        const marker = i === 0 ? s : sign;
        const crossing = i === 2 ? s : time;
        const span = full ? crossing - marker : crossing + marker;
        return span > 0 && width % span === 0 && width / span !== speed;
      });
      expect(seconds).toBeDefined();
      expect(train.solve(vary(q.content, i, seconds!))).not.toBe(q.answer);
    }
    expect(
      train.solve(
        q.content.replace(`$${bridge}\\,`, `$${(width * 2) / 100}\\,`),
      ),
    ).toBe(
      `$1$초 동안 간 거리 $${2 * speed}\\,\\mathrm{cm}$, 열차의 길이 $${2 * length}\\,\\mathrm{cm}$`,
    );
    expect(() =>
      train.solve(
        q.content.replace(
          full ? "맨 앞이 입구" : "맨 뒤가 입구",
          full ? "맨 뒤가 입구" : "맨 앞이 입구",
        ),
      ),
    ).toThrow();
    expect(() =>
      train.solve(q.content.replace("\\mathrm{m}", "\\mathrm{cm}")),
    ).toThrow();
  },
);
