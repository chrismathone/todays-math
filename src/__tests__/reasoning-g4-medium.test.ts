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

for (const family of g4MediumFamilies) {
  describe(family.id, () => {
    const { cases } = family;
    it("숫자와 조사 차이를 지워도 서로 다른 조건이 열두 가지 이상이고 갈래와 정답이 골고루 나온다", () => {
      const forms = cases.map((q) =>
        q.content
          .replace(/\d+(?:\.\d+)?/g, "#")
          .replace(/\$(?:을|를|이|가|은|는|과|와|으로|로)(?![가-힣])/g, "$"),
      );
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
