import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  conceptsUsed,
  josaFaults,
  negativeSigns,
  runawayDecimals,
} from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g4MediumAnchors,
  g4MediumFamilies,
} from "@/lib/examStudy/families/reasoning/g4Medium";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";

const terms: Record<string, string> = {
  "e4-1-3-2-c1": "부분 곱",
  "e4-1-5-2-c1": "눈금 한 칸",
  "e4-1-5-2-c2": "칸 수로 수량 되짚기",
  "e4-1-5-3-c1": "막대그래프로 비교하기",
  "e4-1-5-3-c2": "그래프에서 차이 읽기",
  "e4-2-1-3-c1": "대분수의 두 부분",
  "e4-2-1-3-c2": "대분수 덧셈의 올림",
  "e4-2-1-4-c2": "대분수 뺄셈의 내림",
  "e4-1-1-6-c1": "뛰어 세는 간격",
  "e4-1-1-6-c2": "뛰어 세기와 자리 바뀜",
  "e4-2-3-2-c1": "소수 비교의 시작",
  "e4-2-3-2-c2": "소수 끝의 $0$",
  "e4-2-5-2-c1": "물결선",
  "e4-2-5-2-c2": "변화량 비교하기",
};

const numbers = (s: string) => s.match(/\d+/g)!.map(Number);
const through = (last: number) => Array.from({ length: last }, (_, i) => i + 1);
const byId = (name: string) =>
  g4MediumFamilies.find((f) => f.id === `reasoning-g4-${name}`)!;

it("교재의 실제 개념명과 대본에 들어 있는 초4 차시를 대조한다", () => {
  const bank = JSON.parse(
    readFileSync("data/concept-blank/e4.json", "utf8"),
  ) as {
    concepts: { id: string; section: string; term: string }[];
  };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e4.json", "utf8"),
  ) as {
    grade: string;
    sectionKey: string;
    conceptIds: string[];
    title: string;
  }[];
  expect(Object.keys(g4MediumAnchors).sort()).toEqual(
    g4MediumFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(Object.values(g4MediumAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const family of g4MediumFamilies) {
    const ids = g4MediumAnchors[family.id];
    expect(family.grade).toBe("초4");
    expect(family.difficulty).toBe("심화중");
    expect(family.id).toMatch(/^reasoning-g4-[a-z0-9-]+$/);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThanOrEqual(2);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = bank.concepts.find((c) => c.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section.split("::")).toEqual([
        "초4",
        expect.any(String),
        family.section,
      ]);
      const script = scripts.find((s) => s.sectionKey === concept.section)!;
      expect(script.grade).toBe(family.grade);
      expect(script.title).toBe(family.section);
      expect(script.conceptIds).toContain(id);
    }
  }
});

function checkPrint(text: string) {
  expect(bareNumbers(text)).toEqual([]);
  expect(josaFaults(text)).toEqual([]);
  expect(runawayDecimals(text)).toEqual([]);
  expect(conceptsUsed(text)).toEqual([]);
  expect(negativeSigns(text)).toEqual([]);
  expect(text).not.toMatch(
    /undefined|NaN|Infinity|\$\$|\\\\[a-zA-Z]|좌표|기울기|방정식|미지수|평균|최댓값|최솟값|정수|구간|약수|공배수|통분|약분|\\sqrt|\\le|\\ge/,
  );
  const pieces = text.split("$");
  expect(pieces.length % 2).toBe(1);
  for (let i = 1; i < pieces.length; i += 2) {
    const math = pieces[i];
    katex.renderToString(math, {
      strict: "error",
      throwOnError: true,
      trust: false,
    });
    if (/^\d+(?:\.\d+)?(?:[=<>]\d+(?:\.\d+)?)+$/.test(math)) {
      const sides = math.split(/([=<>])/);
      for (let j = 1; j < sides.length; j += 2) {
        expect(Math.sign(+sides[j - 1] - +sides[j + 1]), math).toBe(
          sides[j] === "=" ? 0 : sides[j] === "<" ? -1 : 1,
        );
      }
    }
    const simple = /^(\d+)([+-]|\\times|\\div)(\d+)=(\d+)$/.exec(math);
    if (simple) {
      const [, a, op, b, c] = simple;
      const result =
        op === "+"
          ? +a + +b
          : op === "-"
            ? +a - +b
            : op === "\\times"
              ? +a * +b
              : +a / +b;
      expect(result, math).toBe(+c);
    }
  }
}

const structure = (content: string) =>
  content
    .replace(/\d+(?:\.\d+)?/g, "#")
    .replace(/\$(?:을|를|이|가|은|는|과|와|으로|로)(?![가-힣])/g, "$");

it("초4 전체를 섞어도 수치와 조사만 다른 같은 발문이 없다", () => {
  expect(g4MediumFamilies.length).toBeGreaterThanOrEqual(11);
  const all = g4MediumFamilies.flatMap((f) =>
    f.cases.map((q) => structure(q.content)),
  );
  expect(new Set(all).size).toBe(all.length);
});

for (const family of g4MediumFamilies) {
  describe(family.id, () => {
    const { cases } = family;
    it("숫자와 조사 차이를 지워도 서로 다른 조건이 열두 가지 이상이고 갈래와 정답이 골고루 나온다", () => {
      const forms = cases.map((q) => structure(q.content));
      expect(new Set(forms).size).toBeGreaterThanOrEqual(12);
      expect(
        new Set(cases.map((q) => stableStringify(q.parameters))).size,
      ).toBe(cases.length);
      for (const key of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const task of cases)
          counts.set(task[key], (counts.get(task[key]) ?? 0) + 1);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(
          cases.length / 2,
        );
      }
    });
    it.each(cases)(
      "지면에서 독립 검산하고 수식, 서술, 부분점수와 발문 훼손을 검사한다 %#",
      (task) => {
        expect(family.solve(task.content)).toBe(task.answer);
        expect(task.branch).toMatch(/^[가-힣 ]+$/);
        expect(task.content).toMatch(/(?:설명하시오|써 보세요)\.$/);
        expect(task.steps.length).toBeGreaterThanOrEqual(6);
        expect(task.steps.at(-1)).toContain(task.answer);
        for (const step of task.steps) {
          expect(step).not.toMatch(
            /[?？]|^\s*(?:\d+[.)]|\(\d+\)|[①-⑳])|\d+\s*단계|까요|보자|하세요|합니다|입니다/,
          );
          expect(step).toMatch(/다\.$/);
        }
        for (const method of task.methods)
          expect(new Set(Object.values(method)).size).toBe(4);
        expect(Object.keys(task.parameters).join(" ")).not.toMatch(
          /answer|steps|seed|index|solution|branch|result|winner|correctAnswer/i,
        );
        checkPrint(
          [
            task.content,
            task.answer,
            ...task.steps,
            ...task.methods.flatMap((m) => Object.values(m)),
          ].join("\n"),
        );
        for (const damage of [
          task.content.slice(1),
          task.content.split("\n\n")[0],
          task.content.replace(/\d+/, "-1"),
          task.content.replace(/\d+/, "99999999999999"),
          task.content.replace(/\$[^$]+\$/, ""),
          task.content + " 한 가지 경우는 제외한다.",
          task.content + "\n",
        ])
          expect(() => family.solve(damage)).toThrow();
        expect(() => family.solve(task.content, { version: 2 })).toThrow();
      },
    );
    it("출제 순환에서 같은 답이나 갈래가 붙지 않고 정답·풀이·조건·채점 기준이 바뀌면 거부한다", () => {
      const adapter = createReasoningFamily(family);
      const tasks = cases.map((_, i) => adapter.generate(-7, i));
      const lanes = tasks.map(
        (t) => cases.find((q) => q.content === t.content)!.branch,
      );
      expect(new Set(tasks.map((t) => t.content)).size).toBe(cases.length);
      for (const [i, task] of tasks.entries()) {
        expect(verifyDraft(adapter, task).errors).toEqual([]);
        const next = (i + 1) % cases.length;
        expect(lanes[i]).not.toBe(lanes[next]);
        expect(task.answer).not.toBe(tasks[next].answer);
        const rubric = structuredClone(task.rubric!);
        if (rubric.revision !== 2) throw Error("서술형 채점 기준 누락");
        rubric.criteria[0].scoring.partial[0].condition = "결론만 쓴 경우";
        for (const mutation of [
          { parameters: tasks[next].parameters },
          { answer: tasks[next].answer },
          { solution: task.solution.split("\n").slice(1).join("\n") },
          { content: tasks[next].content },
          { rubric },
        ])
          expect(adapter.verify({ ...task, ...mutation }).valid).toBe(false);
      }
      const wrong = createReasoningFamily({
        ...family,
        cases: cases.map((q) => ({ ...q, answer: "다른 답" })),
      });
      expect(wrong.verify(wrong.generate(0, 0)).valid).toBe(false);
    });
  });
}

const alignment = byId("misaligned-rows");
it.each(alignment.cases)(
  "비교 조건을 빼면 두 실수가 모두 가능하고 잘못된 답을 빼도 답이 여럿이다 %#",
  (q) => {
    const [m, w, bound] = numbers(q.content);
    const right = q.content.includes("일의 자리 숫자로 곱한 줄은 바르게");
    const valid: number[] = [],
      noBound: number[] = [],
      noWritten: number[] = [];
    for (let n = 100; n < 1000; n++) {
      const small = n * (m % 10),
        large = n * m - small;
      const omitted = right ? small : large;
      const shifted = right ? small + large / 10 : large + small * 10;
      const measure = q.content.includes("부분 곱의 차는")
        ? large - small
        : q.content.includes("곱한 부분 곱은")
          ? n * m - omitted
          : n * m;
      const fits = q.content.includes("보다 크다")
        ? measure > bound
        : measure < bound;
      if (fits) noWritten.push(n * m);
      if (omitted !== w && shifted !== w) continue;
      noBound.push(n * m);
      if (fits) {
        expect(q.answer.includes("빠뜨렸다")).toBe(w === omitted);
        valid.push(n * m);
      }
    }
    expect(noWritten.length).toBeGreaterThan(1);
    expect(noBound).toHaveLength(2);
    expect(valid).toEqual(numbers(q.answer));
    const reverse = q.content.includes("보다 크다")
      ? q.content.replace("보다 크다", "보다 작다")
      : q.content.replace("보다 작다", "보다 크다");
    expect(numbers(alignment.solve(reverse))).toEqual(
      noBound.filter((v) => !valid.includes(v)),
    );
  },
);

const exchange = byId("swapped-rows");
it.each(exchange.cases)(
  "각각 어느 줄을 바꾸는지가 필요하며 적힌 수와 부분 곱의 교환을 구별한다 %#",
  (q) => {
    const [a, b, c, d] = numbers(q.content);
    const first = q.content.includes("(가)의 십의 자리 줄") ? 1 : 0;
    const second = q.content.includes("(나)의 십의 자리 줄") ? 1 : 0;
    function pair(i: number, j: number) {
      const rows = [
        String(b)
          .split("")
          .reverse()
          .map((v) => +v * a),
        String(d)
          .split("")
          .reverse()
          .map((v) => +v * c),
      ];
      [rows[0][i], rows[1][j]] = [rows[1][j], rows[0][i]];
      return rows.map(([units, tens]) => units + Number(`${tens}0`));
    }
    const [x, y] = pair(first, second);
    expect(numbers(q.answer)).toEqual([x, y]);
    expect(pair(1 - first, second)).not.toEqual([x, y]);
    expect(pair(first, 1 - second)).not.toEqual([x, y]);
    expect(x + y === a * b + c * d).toBe(first === second);
    const value = (l: number, r: number) =>
      q.content.includes("두 답의 합")
        ? l + r
        : q.content.includes("두 답의 차")
          ? Math.abs(l - r)
          : Math.max(l, r);
    expect(q.answer.endsWith("맞다.")).toBe(
      value(x, y) === value(a * b, c * d),
    );
    expect(() =>
      exchange.solve(
        q.content.replace("끝에 $0$을 덧붙이지 않고", "끝에 $0$을 덧붙이고"),
      ),
    ).toThrow();
  },
);

const transfer = byId("book-transfers");
it.each(transfer.cases)(
  "양쪽 경계는 실제로 도달할 수 있고 어느 쪽 비교를 빼도 다른 권수가 허용된다 %#",
  (q) => {
    const [k, , s, b, d, pack = 1] = numbers(q.content);
    const x = s * k,
      y = b * k,
      z = d * k;
    const compareStar = q.content.includes("옮긴 뒤 별반");
    const allowDal = /달반보다 (?:많지|적지) 않고/.test(q.content);
    const allowPair = q.content.includes("별반보다 적지 않아야");
    const first = (n: number) => {
      const v = compareStar ? y + n : x - n;
      return v === z ? allowDal : compareStar ? v > z : v < z;
    };
    const last = (n: number) => (x - n === y + n ? allowPair : x - n > y + n);
    const all = through(x),
      packs = all.filter((n) => n % pack === 0);
    const valid = packs.filter(first).filter(last);
    expect(valid).toEqual(numbers(q.answer));
    expect(packs.filter(first).length).toBeGreaterThan(valid.length);
    expect(packs.filter(last).length).toBeGreaterThan(valid.length);
    expect(packs).toContain(compareStar ? z - y : x - z);
    expect(packs).toContain((x - y) / 2);
    if (pack > 1)
      expect(all.filter(first).filter(last).length).toBeGreaterThan(
        valid.length,
      );
  },
);

const scale = byId("bar-scale");
it.each(scale.cases)(
  "양쪽 눈금선, 칸 수 제한, 제시한 눈금 목록이 모두 최선의 선택을 바꾼다 %#",
  (q) => {
    const [blue, other, ...rest] = numbers(q.content);
    const red = q.content.includes("합하면")
      ? other - blue
      : q.content.includes("더 많다")
        ? blue + other
        : other;
    const scales = rest.slice(0, 5),
      limit = rest.at(-1)!;
    const longest = q.content.includes("길게");
    const fits = (s: number) => {
      const sizes = q.content.includes("칸 수를 합하여")
        ? [(red + blue) / s]
        : [red / s, blue / s];
      return sizes.every((size) => (longest ? size <= limit : size >= limit));
    };
    const exact = (s: number) => red % s === 0 && blue % s === 0;
    const best = (sizes: number[]) =>
      longest ? Math.min(...sizes) : Math.max(...sizes);
    const legal = scales.filter(fits).filter(exact);
    expect(legal).toHaveLength(2);
    const winner = best(legal);
    expect(numbers(q.answer)).toEqual([winner, blue / winner, red / winner]);
    for (const relaxed of [
      scales.filter(fits).filter((s) => red % s === 0),
      scales.filter(fits).filter((s) => blue % s === 0),
      scales.filter(exact),
      through(blue).filter(fits).filter(exact),
    ])
      expect(best(relaxed)).not.toBe(winner);
  },
);

it("사례 목록에 없던 수로 다시 풀고, 여러 답을 허용하는 잘못된 단서는 거부한다", () => {
  expect(exchange.solve(exchange.cases[0].content.replace("152", "153"))).toBe(
    "(가)는 $6962$, (나)는 $4971$이고, 주장은 맞다.",
  );
  expect(
    transfer.solve(transfer.cases[0].content.replace("$12$칸", "$13$칸")),
  ).toBe("$7$권, $8$권, $9$권, $10$권");
  expect(scale.solve(scale.cases[0].content.replace("$6$장", "$5$장"))).toBe(
    "한 칸에 $5$장, 파란 막대 $8$칸, 빨간 막대 $12$칸",
  );
  expect(() =>
    alignment.solve(alignment.cases[0].content.replace("$4000$", "$3000$")),
  ).toThrow();
});

const hidden = byId("hidden-reading");
it.each(hidden.cases)(
  "하루 변화의 크기와 방향을 모두 조합해 양 끝 사이와 바깥에서 한 값씩 얻는다 %#",
  (q) => {
    const [tick, unit, cells, gap, k] = numbers(q.content);
    const known = tick + cells * unit;
    const lower = q.content.includes("중 낮은 점");
    const namedFirst = q.content.includes("월요일 점은 첫 눈금보다");
    const other =
      known + (q.content.includes("칸 아래에") ? -1 : 1) * gap * unit;
    const [mon, wed] = lower
      ? q.content.includes("월요일의 물높이는 수요일보다")
        ? [known + gap, known]
        : [known, known + gap]
      : namedFirst
        ? [known, other]
        : [other, known];
    const first = q.content.includes("월요일부터 화요일까지 변한 양은");
    const possible = new Set<number>();
    // Try the four pairs of directions and all shorter changes in tenths
    // of a cm, so a search restricted to whole centimetres cannot mask a miss.
    for (const up of [1, -1])
      for (const next of [1, -1]) {
        for (let size = 1; size <= 10 * Math.abs(wed - mon); size++) {
          const middle = 10 * mon + up * size * (first ? k : 1);
          if (middle + next * size * (first ? 1 : k) === 10 * wed)
            possible.add(middle / 10);
        }
      }
    const hits = numbers(q.answer);
    expect([...possible].sort((a, b) => a - b)).toEqual(hits);
    expect(
      hits.filter((n) => n > Math.min(mon, wed) && n < Math.max(mon, wed)),
    ).toHaveLength(1);
    expect(hits.every((n) => n > tick && (n - tick) % unit === 0)).toBe(true);
    expect(possible.has(mon)).toBe(false); // Allowed without the comparison.
    expect(hits.map((h) => h - tick)).not.toEqual(hits);
    const shifted = q.content.replace(`$${tick}$ cm`, `$${tick + 1}$ cm`);
    expect(numbers(hidden.solve(shifted))).toEqual(hits.map((n) => n + 1));
    expect(() =>
      hidden.solve(q.content.replace(`$${k}$배`, "$1$배")),
    ).toThrow();
  },
);

const tank = byId("tank-levels");
it.each(tank.cases)(
  "출발 높이만 같은 양씩 바꿔도 두 날의 판정은 같고 두 눈금과 네 변화는 각각 필요하다 %#",
  (q) => {
    const [gap, k, p, r, h, s, t] = numbers(q.content);
    const start = q.content.includes("월요일에는 가 수조") ? gap : -gap;
    const signs = [...q.content.matchAll(/칸 (올라|내려)/g)].map((m) =>
      m[1] === "올라" ? 1 : -1,
    );
    const cells = [p, r, s, t].map((n, i) => n * signs[i]);
    function compare(
      initial: number,
      first: number,
      second: number,
      trace: number[],
    ) {
      const [x, y, z, w] = trace;
      const tue = initial + first * x - second * z;
      return [tue, tue + first * y - second * w];
    }
    const values = compare(start, k, h, cells);
    const printed = q.answer
      .split(/화요일에는 |고, 수요일에는 /)
      .slice(1)
      .map((part) =>
        part.includes("같")
          ? 0
          : (part.startsWith("가") ? 1 : -1) * numbers(part)[0],
      );
    expect(printed).toEqual(values);
    expect(compare(0, k, h, cells)).not.toEqual(values);
    expect(compare(start, h, h, cells)).not.toEqual(values);
    expect(compare(start, k, k, cells)).not.toEqual(values);
    expect(compare(start, 1, 1, cells).map(Math.sign)).not.toEqual(
      values.map(Math.sign),
    );
    for (let i = 0; i < 4; i++) {
      const noMovement = cells.map((v, j) => (i === j ? 0 : v));
      expect(compare(start, k, h, noMovement)).not.toEqual(values);
    }
    for (const level of [60, 128, 500]) {
      const a = level + start + cells[0] * k,
        b = level + cells[2] * h;
      expect([a - b, a + cells[1] * k - (b + cells[3] * h)]).toEqual(values);
    }
    expect(
      tank.solve(q.content.replace(`$${gap}$ cm`, `$${gap + 1}$ cm`)),
    ).not.toBe(q.answer);
    expect(() =>
      tank.solve(q.content.replace(`$${h}$ cm이고`, `$${k}$ cm이고`)),
    ).toThrow();
  },
);

function lengths(text: string) {
  const values = [
    ...text.matchAll(/\$(\d*)(?:\\frac\{(\d+)\}\{(\d+)\})?\$ (?:km|m)/g),
  ];
  const den = Number(values.find((m) => m[3])![3]);
  expect(
    values.every((m) => (m[3] ? +m[3] === den && +m[2] < den : !!m[1])),
  ).toBe(true);
  return {
    den,
    counts: values.map((m) => Number(m[1]) * den + Number(m[2] ?? 0)),
  };
}

function fractionFacts(text: string, d: number) {
  const value = (term: string) => {
    if (/^\d+$/.test(term)) return +term * d;
    const f = /^(\d*)\\frac\{(\d+)\}\{(\d+)\}$/.exec(term)!;
    expect(+f[3]).toBe(d);
    return +f[1] * d + +f[2];
  };
  const side = (s: string) =>
    s
      .split(/(?=[+-])/)
      .reduce(
        (sum, t) =>
          sum + (t.startsWith("-") ? -1 : 1) * value(t.replace(/^[+-]/, "")),
        0,
      );
  for (const [, math] of text.matchAll(/\$([^$]*\\frac[^$]*)\$/g)) {
    const parts = math.split(/([=<>])/);
    for (let i = 1; i < parts.length; i += 2) {
      const left = side(parts[i - 1]),
        right = side(parts[i + 1]);
      expect(Math.sign(left - right), math).toBe(
        parts[i] === "=" ? 0 : parts[i] === "<" ? -1 : 1,
      );
    }
  }
}

const cuts = byId("cord-cuts");
it.each(cuts.cases)(
  "모든 자르기와 이어 붙이기를 따로 검사하고 목적을 바꾸면 반대 방법이 된다 %#",
  (q) => {
    const {
      den,
      counts: [blue, given, long, pair],
    } = lengths(q.content);
    const red = q.content.includes("두 끈의 길이를 합하면")
      ? given - blue
      : given;
    const short = q.content.includes("두 조각의 길이를 합하면")
      ? pair - long
      : q.content.includes("두 조각의 길이 차는")
        ? long - pair
        : pair;
    expect(red % den).toBeLessThan(long % den);
    expect(blue).toBeLessThan(long);
    const score = (row: number[]) =>
      q.content.includes("한 가닥을")
        ? Math.max(...row)
        : -Math.abs(row[0] - row[1]);
    const cut = ([a, b]: number[], length: number) =>
      [
        [a - length, b],
        [a, b - length],
      ].filter((pair) => Math.min(...pair) >= 0);
    const layouts = cut([blue, red], short)
      .flatMap((pair) => cut(pair, long))
      .sort((a, b) => score(b) - score(a));
    expect(layouts).toHaveLength(2);
    expect(score(layouts[0])).toBeGreaterThan(score(layouts[1]));
    expect(lengths(q.answer).counts).toEqual(layouts[0]);
    expect(q.answer.startsWith("두 조각 모두 빨간")).toBe(
      layouts[0][0] === blue,
    );
    const reversed = q.content.includes("한 가닥을")
      ? q.content.replace(
          "한 가닥을 될 수 있는 대로 길게 남기려면",
          "남은 두 끈의 길이 차를 가장 작게 하려면",
        )
      : q.content.replace(
          "남은 두 끈의 길이 차를 가장 작게 하려면",
          "한 가닥을 될 수 있는 대로 길게 남기려면",
        );
    expect(lengths(cuts.solve(reversed)).counts).toEqual(layouts[1]);
    const remains = blue + red - long - short;
    const spliced = through(blue)
      .map((a) => [a, remains - a])
      .filter(([, b]) => b > 0 && b <= red);
    expect(spliced.some((row) => score(row) > score(layouts[0]))).toBe(true);
    fractionFacts(q.steps.join("\n"), den);
    expect(() => cuts.solve(q.content.replace(`}{${den}}`, "}{13}"))).toThrow();
  },
);

const route = byId("running-route");
it.each(route.cases)(
  "깃발 두 개의 모든 위치로 왕복과 멈춘 지점을 검산하고 거리 단서별 반례를 찾는다 %#",
  (q) => {
    const {
      den,
      counts: [end, known, total],
    } = lengths(q.content);
    const whiteGiven = q.content.includes("에서 흰 깃발까지는");
    const fromStart = q.content.includes("이고, 출발선에서");
    const withDistance: number[][] = [],
      withTotal: number[][] = [],
      both: number[][] = [];
    for (let white = 1; white < end; white++)
      for (let blue = white + 1; blue < end; blue++) {
        const flag = whiteGiven ? white : blue;
        const valid = known === (fromStart ? flag : end - flag);
        const back = q.content.includes("도착선에서 멈췄다")
          ? 0
          : q.content.includes("이어서 출발선까지")
            ? end
            : end - flag;
        // Count crossings of each stretch, including the return after the finish.
        const a = white,
          b = blue - white,
          c = end - blue;
        const length = a + 3 * b + c + back;
        const answer = [b, whiteGiven ? blue : white];
        if (valid) withDistance.push(answer);
        if (length === total) withTotal.push(answer);
        if (valid && length === total) {
          both.push(answer);
          expect(total % den).toBeLessThan((end + back) % den);
          expect(a + 2 * b + c + back).not.toBe(total);
          expect((total - end - back) % 2).toBe(0);
        }
      }
    expect(both).toEqual([lengths(q.answer).counts]);
    // Moving the unknown flag one tick changes the detour by two ticks.
    const tick = (total - 2) % den === 0 ? 1 : -1;
    const revised = total + 2 * tick;
    const edited = q.content.replace(
      /모두 \$[^$]+\$ km/,
      () =>
        `모두 $${Math.floor(revised / den)}\\frac{${revised % den}}{${den}}$ km`,
    );
    const [gap, unknown] = both[0];
    expect(lengths(route.solve(edited)).counts).toEqual([
      gap + tick,
      unknown + (whiteGiven ? tick : -tick),
    ]);
    expect(withDistance.length).toBeGreaterThan(both.length);
    expect(withTotal.length).toBeGreaterThan(both.length);
    fractionFacts(q.steps.join("\n"), den);
    expect(() =>
      route.solve(
        q.content.replace("흰 깃발로 돌아온 뒤", "흰 깃발을 지난 뒤"),
      ),
    ).toThrow();
    expect(() =>
      route.solve(q.content.replace(`}{${den}}`, "}{13}")),
    ).toThrow();
  },
);

const display = byId("decimal-order");
function scoreRows(text: string) {
  const rows = [...text.matchAll(/[가나다라](?:, [가나다라]){3}/g)].map((m) =>
    m[0].split(", "),
  );
  const points = [...text.matchAll(/\$(\d\.\d{1,3})\$점/g)].map((m) =>
    Math.round(Number(m[1]) * 1000),
  );
  const sign = text.includes("낮은 모둠") ? 1 : -1;
  const rank = (c: string) => points["가나다라".indexOf(c)] * sign;
  return { initial: rows[1], tie: rows[2], rank };
}
it("점수와 이름을 모두 세 등급으로 바꿔도 서로 다른 순서가 남는다", () => {
  const patterns = display.cases.map((q) => {
    const { initial, rank } = scoreRows(q.content);
    const ranks = [...new Set(initial.map(rank))].sort((a, b) => a - b);
    expect(ranks).toHaveLength(3);
    return initial.map((c) => ranks.indexOf(rank(c))).join("");
  });
  expect(new Set(patterns).size).toBe(patterns.length);
});
it.each(display.cases)(
  "동점 규칙과 이웃 조건을 각각 지우면 필요한 교환 횟수가 줄고 해설의 교환은 모두 가능하다 %#",
  (q) => {
    const { initial, tie, rank } = scoreRows(q.content);
    const correct = initial
      .slice()
      .sort((a, b) => rank(a) - rank(b) || tie.indexOf(a) - tie.indexOf(b));
    const minimum = numbers(q.answer)[0];
    expect(q.answer.startsWith(correct.join(", "))).toBe(true);
    const strict = initial.flatMap((v, i) =>
      initial.slice(i + 1).filter((w) => rank(v) > rank(w)),
    );
    expect(strict.length + 1).toBe(minimum);
    const movable = initial.slice();
    let unrestricted = 0;
    for (const [i, c] of correct.entries()) {
      const index = movable.indexOf(c);
      if (i === index) continue;
      [movable[i], movable[index]] = [movable[index], movable[i]];
      unrestricted++;
    }
    expect(movable).toEqual(correct);
    expect(unrestricted).toBeLessThan(minimum);
    const steps = q.steps.filter((s) => s.includes("의 자리를 바꾸면"));
    const current = initial.slice();
    for (const step of steps) {
      const [, a, b, next] =
        /^([가나다라])와 ([가나다라])의 자리를 바꾸면 ([가나다라, ]+) 순서가 된다\.$/.exec(
          step,
        )!;
      const i = current.indexOf(a);
      expect(current[i + 1]).toBe(b);
      current.splice(i, 2, b, a);
      expect(current.join(", ")).toBe(next);
    }
    expect(steps).toHaveLength(minimum);
    expect(current).toEqual(correct);
    const changed = q.content.replace(
      `동점이면 ${tie.join(", ")}`,
      `동점이면 ${tie.slice().reverse().join(", ")}`,
    );
    expect(numbers(display.solve(changed))).toEqual([minimum - 1]);
  },
);

const jumping = byId("place-jumps");
it.each(jumping.cases)(
  "뛰는 횟수와 끝 수 및 특정 차례를 하나씩 빼면 경계에 처음 이르는 때가 달라진다 %#",
  (q) => {
    const [start, small, large, n, end, fixed] = numbers(q.content);
    const up = q.content.includes("더하며");
    const unit = q.content.includes("십만의 자리") ? 100000 : 10000;
    const boundary = unit * (Math.floor(start / unit) + Number(up));
    const hit = (v: number) => (up ? v >= boundary : v < boundary);
    const anyCount: number[] = [],
      anyEnd: number[] = [],
      anySlot: number[] = [],
      oppositeSlot: number[] = [],
      valid: number[] = [];
    const landing = new Set<boolean>();
    for (const length of through(10)) {
      const slot = q.content.includes("첫 번째에는")
        ? 1
        : q.content.includes("두 번째에는")
          ? 2
          : length;
      function trace(values: number[], smallCount: number, obeys: boolean) {
        const last = values.at(-1) ?? start;
        const step = values.length + 1;
        if (step <= length) {
          for (const move of [small, large]) {
            trace(
              [...values, up ? last + move : last - move],
              smallCount + Number(move === small),
              obeys && (slot !== step || move === fixed),
            );
          }
          return;
        }
        const change = values.findIndex(hit) + 1;
        if (!change) return;
        if (last === end && obeys) anyCount.push(change);
        if (length !== n) return;
        if (obeys) anyEnd.push(change);
        if (last !== end) return;
        anySlot.push(change);
        if (!obeys) {
          oppositeSlot.push(change);
          return;
        }
        valid.push(change);
        landing.add(values[change - 1] === (up ? boundary : boundary - 1000));
        expect(numbers(q.answer).slice(0, 2)).toEqual([
          smallCount,
          n - smallCount,
        ]);
      }
      trace([], 0, true);
    }
    const limits = (ns: number[]) => [Math.min(...ns), Math.max(...ns)];
    expect(limits(valid)).toEqual(numbers(q.answer).slice(2));
    for (const extra of [anyCount, anyEnd, anySlot])
      expect(limits(extra)).not.toEqual(limits(valid));
    const opposite = q.content.replace(
      `$${fixed}$만큼`,
      `$${fixed === small ? large : small}$만큼`,
    );
    expect(numbers(jumping.solve(opposite)).slice(2)).toEqual(
      limits(oppositeSlot),
    );
    expect(limits(oppositeSlot)).not.toEqual(limits(valid));
    expect(landing.size).toBe(2);
    const lines = q.steps.filter((s) => s.includes("천 단위로"));
    expect(lines).toHaveLength(2);
    for (const [i, line] of lines.entries()) {
      const path = [...line.matchAll(/\$(\d+)([+-])(\d+)=(\d+)\$/g)];
      const slot = q.content.includes("첫 번째에는")
        ? 1
        : q.content.includes("두 번째에는")
          ? 2
          : n;
      expect(path).toHaveLength(n);
      expect(+path[slot - 1][3] * 1000).toBe(fixed);
      expect(+path.at(-1)![4] * 1000).toBe(end);
      expect(path.findIndex((m) => hit(+m[4] * 1000)) + 1).toBe(
        limits(valid)[i],
      );
    }
  },
);

const bottles = byId("juice-bottles");
it.each(bottles.cases)(
  "두 모둠의 전체 양을 되짚어 올림과 차의 경계, 순서를 각각 확인한다 %#",
  (q) => {
    const [liter, a, b, unit, d, whole, r, totalD, gap, gapD] = numbers(
      q.content,
    );
    expect([liter, unit, totalD, gapD]).toEqual([1, 1, d, d]);
    expect(whole).toBe(a + b + 1);
    const even = q.content.includes("짝수");
    const bigger = q.content.includes("주스가 더 많다");
    const [, condition] = /L보다 (작다|크다|작거나 같다|크거나 같다)\./.exec(
      q.content,
    )!;
    const changed: Record<string, string> = {
      크다: "크거나 같다",
      작다: "작거나 같다",
      "작거나 같다": "작다",
      "크거나 같다": "크다",
    };
    // Fix the total first. Choosing the entire amount for 가 determines 나.
    function possible(fullA: number, fullB: number, omit?: "차" | "순서") {
      const pairs: number[][] = [];
      for (const left of through(whole * d + r)) {
        const right = whole * d + r - left;
        const x = left - fullA * d,
          y = right - fullB * d;
        if (x <= 0 || x >= d || y <= 0 || y >= d) continue;
        if (omit !== "순서" && ((even && x % 2 === 1) || (bigger && x <= y)))
          continue;
        const difference = Math.max(x, y) - Math.min(x, y);
        if (
          omit !== "차" &&
          (difference === gap
            ? !condition.includes("같다")
            : difference < gap
              ? condition.startsWith("크")
              : condition.startsWith("작"))
        )
          continue;
        pairs.push([left, right]);
      }
      return pairs;
    }
    const pairs = possible(a, b);
    const printed = [
      ...q.answer.matchAll(
        /\$\((\d+)\\frac\{(\d+)\}\{(\d+)\}, (\d+)\\frac\{(\d+)\}\{(\d+)\}\)\$/g,
      ),
    ].map((m) => {
      const [, wa, i, da, wb, j, db] = m.map(Number);
      expect([wa, da, wb, db]).toEqual([a, d, b, d]);
      return [wa * d + i, wb * d + j];
    });
    expect(printed).toEqual(pairs);
    expect(pairs.length).toBeGreaterThanOrEqual(2);
    expect(possible(a, b, "차").length).toBeGreaterThan(pairs.length);
    if (even || bigger)
      expect(possible(a, b, "순서").length).toBeGreaterThan(pairs.length);
    // Either specified full-bottle count could otherwise be one higher.
    expect(possible(a + 1, b).length).toBeGreaterThan(0);
    expect(possible(a, b + 1).length).toBeGreaterThan(0);
    expect(
      bottles.solve(q.content.replace(condition, changed[condition])),
    ).not.toBe(q.answer);
    expect(() =>
      bottles.solve(q.content.replace(`{${d}}`, `{${d + 1}}`)),
    ).toThrow();
    fractionFacts(q.steps.join("\n"), d);
  },
);
