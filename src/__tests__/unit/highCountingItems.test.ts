// @vitest-environment node
/** 경우의 수(HC10301~HC10304)의 유형 구조, 메타데이터, 표기, 채점 줄, 같은 문항 판정을 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { countingLessons } from "@/lib/examStudy/families/high/common1/counting";
import {
  groupings,
  lines,
  picks,
  readStreets,
  readTowns,
} from "@/lib/examStudy/families/high/common1/counting/check";
import {
  ROWS,
  boxed,
  gridFigure,
  placed,
  row,
  townFigure,
} from "@/lib/examStudy/families/high/common1/counting/kit";
import { stableStringify } from "@/lib/examStudy/identity";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { changedFigures } from "../../../scripts/qa/high-items/mutations";

const codes = countingLessons.map((l) => l.lesson);
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다. */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  ["문자 하나에 괄호", /(?<![a-zA-Z_{}])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["빈 묶음", /\(\)|\{\}(?!_)/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
/** 수만 있는 TeX 식의 값. 순열의 수 · 조합의 수 · 계승도 읽는다. 문자가 섞였거나 읽지 못하면 null 이다. */
const numeric = (tex: string): number | null => {
  let s = tex
    .replace(/\\left|\\right/g, "")
    .replace(
      /\{\}_\{(\d+)\}\\mathrm\{P\}_\{(\d+)\}/g,
      (_, n, r) => `${fact(Number(n)) / fact(Number(n) - Number(r))}`,
    )
    .replace(
      /\{\}_\{(\d+)\}\\mathrm\{C\}_\{(\d+)\}/g,
      (_, n, r) =>
        `${fact(Number(n)) / (fact(Number(r)) * fact(Number(n) - Number(r)))}`,
    )
    .replace(/(\d+)!/g, (_, n) => `${fact(Number(n))}`)
    .replace(/\\times|\\cdot/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\dfrac/g, "\\frac")
    .replace(/\s/g, "");
  for (let i = 0; i < 5; i++)
    s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))");
  s = s.replace(/\^\{([^{}]*)\}/g, "**($1)").replace(/\^(\d)/g, "**$1");
  if (!/^[-+*/().\d]+$/.test(s) || !/\d/.test(s)) return null;
  try {
    const v = Function(`return (${s});`)() as unknown;
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
};
/** 해설 · 오답 풀이 · 채점 기준에 적힌 수 계산이 적힌 대로 나오는지 본다. */
const arithmetic = (text: string) => {
  const faults: string[] = [];
  let checked = 0;
  for (const [same] of text.matchAll(/\$([^$\n]+)\$에서 \$\1\$/g))
    faults.push(`같은 식: ${same}`);
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g)) {
    const parts = math.split("=");
    for (let k = 0; k + 1 < parts.length; k++) {
      const a = parts[k].trim();
      const b = parts[k + 1].trim();
      if (a && a === b && !/^[a-z]$/.test(a)) faults.push(`같은 식: ${math}`);
      const va = numeric(a.replace(/^.*(?:\\leq|\\geq|<|>|,)/, ""));
      const vb = numeric(b.replace(/(?:\\leq|\\geq|<|>|,).*$/, ""));
      if (va === null || vb === null) continue;
      checked++;
      if (Math.abs(va - vb) > 1e-9) faults.push(`계산: ${math}`);
    }
  }
  return { faults, checked };
};
/** 글에 쓰면 안 되는 낱말. 확률과 통계의 내용(원순열 · 중복순열 · 중복조합 · 같은 것이 있는 순열 · 이항정리 · 확률)도 막는다. */
const BANNED =
  /\?|필요충분조건|필요조건|충분조건|원순열|중복순열|중복조합|같은 것이 있는 순열|이항정리|이항계수|확률|\\binom|\\mathrm\{H\}|\\Pi/;
/** 그 차시보다 뒤에 배우는 기호. 순열의 수는 HC10302부터, 조합의 수는 HC10303부터 쓴다. */
const LATER: Record<string, RegExp | null> = {
  HC10301: /\\mathrm\{[PC]\}|\d!|계승|순열|조합/,
  HC10302: /\\mathrm\{C\}|조합/,
  HC10303: null,
  HC10304: null,
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * 규칙 15의 «같은 문항»을 가르는 열쇠. 이름(문자)을 지우고, 수의 부호를 떼고,
 * 모든 수를 그 최대공약수로 나눈다(같은 수를 곱한 것). 답과 상관없는 수만 바꾼 것은 변조 검산이 막는다.
 */
const sameKey = (content: string) => {
  const nums = [...content.matchAll(/\d+/g)].map((m) => Number(m[0]));
  // 수가 하나뿐인 발문은 그 수가 문항을 정한다(곱이 8 인 세 자리 수와 12 인 것은 다른 문항이다).
  const g = nums.length < 2 ? 1 : nums.reduce((s, v) => gcd(s, v), 0) || 1;
  return [
    content
      .replace(/\\mathrm\{[A-Z]\}/g, "@")
      .replace(/(?<![\\a-zA-Z])[a-zA-Z](?![a-zA-Z])/g, "@")
      // 조사는 수와 문자의 읽기에 따라 바뀐다. 다른 말은 남긴다(«실근»과 «서로 다른 두 실근»은 다른 문항이다).
      .replace(/\$(?:으로|로|이라|라|과|와|을|를|은|는|이|가)/g, "$")
      .replace(/[+-]|\d+/g, "")
      .replace(/\s/g, ""),
    nums.map((v) => v / g).sort((a, b) => a - b),
  ].join("|");
};

describe("경우의 수의 세는 도구", () => {
  it("줄 세우기 · 고르기 · 조 나누기를 실제로 늘어놓아 센다", () => {
    expect(lines([1, 2, 3, 4], 2)).toHaveLength(12);
    expect(picks([1, 2, 3, 4, 5], 2)).toHaveLength(10);
    // 여섯 명을 두 명씩 세 조로: 이름이 없는 조는 15가지, 이름이 있는 조는 90가지
    const six = ["a", "b", "c", "d", "e", "f"];
    expect(groupings(six, [2, 2, 2], false)).toHaveLength(15);
    expect(groupings(six, [2, 2, 2], true)).toHaveLength(90);
    expect(groupings(six.slice(0, 5), [1, 2, 2], false)).toHaveLength(15);
  });
  it("마을 그림은 점마다 이름이 하나이고 길이 다른 마을을 지나지 않아야 읽힌다", () => {
    const fig = townFigure(
      [
        ["A", 0, 0],
        ["B", 4, 0],
        ["C", 2, 3],
      ],
      [
        ["A", "B"],
        ["B", "C"],
      ],
    );
    expect(readTowns(fig).edges).toEqual([
      ["A", "B"],
      ["B", "C"],
    ]);
    const through = townFigure(
      [
        ["A", 0, 0],
        ["B", 2, 0],
        ["C", 4, 0],
      ],
      [["A", "C"]],
    );
    expect(() => readTowns(through)).toThrow();
  });
  it("바둑판 길 그림은 단위 길로 나누어 읽고 가장 짧은 길을 늘어놓아 센다", () => {
    const fig = gridFigure(
      3,
      2,
      [],
      [
        ["A", 0, 0],
        ["B", 3, 2],
      ],
    );
    const streets = readStreets(fig);
    expect(
      streets.shortest(streets.place("A"), streets.place("B")),
    ).toHaveLength(10);
  });
});

describe("경우의 수의 채점 줄 · 오답 · <보기>", () => {
  it("다른 풀이의 값이 다르거나 흔한 오류대로 해도 답이 나오면 생성이 멈춘다", () => {
    expect(ROWS.has(row("a", "b", ["c", 1], ["d", 2], 1))).toBe(true);
    expect(() => row("a", "b", ["c", 2], ["d", 3], 1)).toThrow("다른 풀이");
    expect(() => row("a", "b", ["c", 1], ["d", 1], 1)).toThrow("흔한 오류");
    expect(() => row("a", "a", ["c", 1], ["d", 2], 1)).toThrow("부분 점수");
  });
  it("오답이 정답과 같으면 버리고, 정답의 자리를 채울 오답이 모자라면 생성이 멈춘다", () => {
    const w = placed(
      10,
      [
        [10, "같음"],
        [8, "a"],
        [12, "b"],
        [14, "c"],
        [16, "d"],
      ],
      2,
    );
    expect(w.map(([v]) => v)).toEqual([8, 12, 14, 16]);
    expect(() =>
      placed(
        10,
        [
          [8, "a"],
          [12, "b"],
          [14, "c"],
          [16, "d"],
        ],
        3,
      ),
    ).toThrow();
  });
  it("<보기>의 오답은 그 묶음에서 잘못 판단한 보기의 까닭을 모두 적는다", () => {
    const claims = [
      ["", true, "ㄱ은 옳다.", "ㄱ을 틀렸다."],
      ["", false, "ㄴ은 틀리다.", "ㄴ을 옳다고 보았다."],
      ["", true, "ㄷ은 옳다.", "ㄷ을 틀렸다."],
    ] as const;
    const { wrong } = boxed(claims, 4);
    const because = new Map(wrong.map(([v, b]) => [String(v), b]));
    expect(because.get("ㄱ, ㄴ, ㄷ")).toBe("ㄴ을 옳다고 보았다.");
    expect(because.get("ㄱ")).toBe("ㄷ을 틀렸다.");
  });
});

describe("경우의 수의 유형", () => {
  it("차시마다 서른 유형 이상이고 제목 · 전략 · 발문의 뼈대가 겹치지 않는다", () => {
    for (const { specs } of countingLessons)
      expect(specs.length).toBeGreaterThanOrEqual(30);
    const seen = new Map<string, string>();
    for (const { lesson, specs } of HIGH_LESSON_SPECS)
      for (const s of specs) {
        const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
        for (const k of new Set([
          `제목 ${s.title}`,
          `전략 ${s.plan}`,
          ...prompts.map((t) => `발문 ${t.replace(/\d+|\s|[+-]/g, "")}`),
        ])) {
          if (codes.includes(lesson))
            expect(seen.get(k), `${lesson} ${s.key} · ${k}`).toBeUndefined();
          seen.set(k, `${lesson} ${s.key}`);
        }
      }
  });
  it("난이도 다섯 · 형식 셋의 칸마다 두 유형이다", () => {
    for (const { lesson, specs } of countingLessons) {
      const cells = new Map<string, number>();
      for (const s of specs) {
        const k = `${s.difficulty} ${s.format}`;
        cells.set(k, (cells.get(k) ?? 0) + 1);
      }
      expect(cells.size, lesson).toBe(15);
      for (const [k, n] of cells) expect(n, `${lesson} ${k}`).toBe(2);
    }
  });
  it("개념 · 선수 개념 · 성취기준이 등록부에 있다", () => {
    const known = new Set([
      ...HIGH_CONCEPTS.map((c) => c.id),
      ...(["중1", "중2", "중3"] as const).flatMap((g) =>
        getConceptBlankCoreGradeBank(g).concepts.map((c) => c.id),
      ),
    ]);
    for (const f of families) {
      const { lesson, concepts, standards, spec } = f.high;
      expect(concepts.length, f.id).toBeGreaterThan(0);
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
      for (const id of spec.pre) {
        expect(concepts, f.id).not.toContain(id);
        const m = /^h1-(\d\d)-(\d\d)-/.exec(id);
        if (m) expect(`HC1${m[1]}${m[2]}` < lesson, `${f.id} ${id}`).toBe(true);
      }
      expect(standards).toEqual(
        expect.arrayContaining([...highLesson(lesson).standards]),
      );
    }
  });
  it("발문, 해설, 채점 기준에 기계 표기 · 쓰지 않는 낱말 · 뒤 차시의 기호가 없다", () => {
    for (const [bad, n] of [
      ["$(a)+3=5$", 1],
      ["$x^2+0x--3$", 2],
      ["$2\\times -3$", 1],
      ["${}_{5}\\mathrm{P}_{2}=20$, $f(k)=10$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    for (const f of families)
      for (const item of itemsOf(f)) {
        const note = f.high.notes.get(stableStringify(item.parameters));
        const text = [
          item.content,
          item.answer,
          item.solution,
          ...(note?.distractors ?? []),
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        expect(machine(text), f.id).toEqual([]);
        // 객관식 발문은 «…은?»으로 묻는다. 물음표는 해설과 채점 기준에서만 막는다.
        expect(text.replace(item.content, ""), f.id).not.toMatch(BANNED);
        expect(item.content.replace(/\?/g, ""), f.id).not.toMatch(BANNED);
        const later = LATER[f.high.lesson];
        if (later) expect(text, f.id).not.toMatch(later);
      }
  });
  it("해설 · 오답 풀이 · 채점 기준의 수 계산은 적힌 대로 나온다", () => {
    for (const [bad, n] of [
      ["$a=5$에서 $a=5$", 1],
      ["$3+4=8$", 1],
      ["${}_{5}\\mathrm{P}_{2}=5\\times 4=21$", 1],
      ["${}_{6}\\mathrm{C}_{2}=\\dfrac{6\\times 5}{2\\times 1}=15$", 0],
      ["$4!=24$", 0],
    ] as const)
      expect(arithmetic(bad).faults, bad).toHaveLength(n);
    let checked = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        const note = f.high.notes.get(stableStringify(item.parameters));
        const text = [
          item.solution,
          ...(note?.distractors ?? []),
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        const r = arithmetic(text);
        checked += r.checked;
        expect(r.faults, f.id).toEqual([]);
      }
    expect(checked).toBeGreaterThan(300 * codes.length);
  });
  it("서술형의 채점 줄은 모두 다른 풀이와 흔한 오류를 실제로 계산해 본 줄이다", () => {
    let rows = 0;
    for (const { specs } of countingLessons)
      for (const s of specs.filter((s) => s.format === "서술형"))
        for (const args of s.args) {
          const marked = s
            .make(...args)
            .steps.filter((x) => typeof x !== "string");
          expect(marked.length, s.key).toBeGreaterThanOrEqual(2);
          for (const r of marked) {
            expect(ROWS.has(r as object), `${s.key} ${r[0]}`).toBe(true);
            rows += 1;
          }
        }
    expect(rows).toBeGreaterThanOrEqual(10 * 5 * 2 * codes.length);
  });
  it("조 나누기(HC10304)의 글에는 같은 것이 있는 순열의 공식 꼴이 없다", () => {
    // 이 차시는 조합으로 센다. «4!÷(2!×2!)», «4!÷3!», «12!÷(4!)³» 꼴은 뒤 과목의 공식이다(재검토 2차).
    const formula =
      /\d+!\s*\\div\s*\(?\s*\d+!|\(\s*\d+!\s*\)\s*\^|\\dfrac\{\d+!\}\{\d+!/;
    for (const bad of [
      "$4!\\div (2!\\times 2!)=6$",
      "$4!\\div 3!=4$",
      "$(4!)^{3}$",
    ])
      expect(bad, bad).toMatch(formula);
    expect("$3\\times 2=6$, ${}_{4}\\mathrm{C}_{2}\\div 2!=3$").not.toMatch(
      formula,
    );
    for (const f of families.filter((f) => f.high.lesson === "HC10304"))
      for (const item of itemsOf(f)) {
        const note = f.high.notes.get(stableStringify(item.parameters));
        const text = [
          item.content,
          item.solution,
          ...(note?.distractors ?? []),
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        expect(text, f.id).not.toMatch(formula);
      }
  });
  it("조 나누기(HC10304)는 사람 이름에 조합 기호와 같은 C를 쓰지 않고, 다른 풀이의 «방법이면, …이면» 이 겹치지 않는다", () => {
    // 재검토 3차: 61~65 의 이름 «C, D» 가 해설의 ${}_{n}\mathrm{C}_{r}$ 와 한 문단에 섞였고,
    // 공식을 지운 자리에 «…방법이면, $(2, 1, 1)$이면» 이 남았다.
    const nameC = (t: string) =>
      /(^|[^A-Za-z\\{])C(?![A-Za-z])/.test(t.replace(/\$[^$]*\$/g, " "));
    const twice = /방법이면,\s*\$\([^$]*\)\$이면/;
    expect(nameC("A, B, C, D가 아닌")).toBe(true);
    expect(nameC("C와 D는")).toBe(true);
    expect(nameC("${}_{6}\\mathrm{C}_{3}=20$가지")).toBe(false);
    expect("개수를 먼저 정하는 방법이면, $(2, 1, 1)$이면 $2$개").toMatch(twice);
    let seen = 0;
    for (const f of families.filter((f) => f.high.lesson === "HC10304"))
      for (const item of itemsOf(f)) {
        const note = f.high.notes.get(stableStringify(item.parameters));
        const text = [
          item.content,
          item.solution,
          ...(item.difficultyBasis ?? []),
          f.high.spec.plan,
          ...(note?.distractors ?? []),
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        expect(nameC(text), `${f.id} ${item.content}`).toBe(false);
        expect(text, f.id).not.toMatch(twice);
        seen++;
      }
    expect(seen).toBe(150);
  });
  it("조 나누기(HC10304)의 난도 근거는 그 문항의 해설에 없는 판단을 말하지 않는다", () => {
    // 재검토 3차: 종목이 두 개면 «A, B가 같은 종목인 경우를 거를» 일이 없고,
    // «적어도 두 명»은 전체에서 빼므로 «어느 인원의 조인지로 경우를 나눌» 일이 없다.
    let seen = 0;
    for (const f of families.filter((f) => f.high.lesson === "HC10304"))
      for (const item of itemsOf(f)) {
        const basis = (item.difficultyBasis ?? []).join(" ");
        if (/이런 경우는 없다/.test(item.solution)) {
          expect(basis, item.content).not.toMatch(/걸러야/);
          seen++;
        }
        if (/적어도 두 명이 같은 조/.test(item.content)) {
          expect(basis, item.content).not.toMatch(/경우를 나누어야/);
          expect(item.solution).not.toMatch(/경우를 나눈다/);
          seen++;
        }
      }
    expect(seen).toBe(4);
  });
  it("조 나누기(HC10304) 서술형의 단계 흔한 오류는 끝 값이 정답이나 바른 풀이의 계산 결과와 같지 않다", () => {
    // 채점자가 학생의 수만 보고 오류인지 바른 풀이인지 가를 수 있어야 한다(재검토 2차).
    // 바른 풀이의 계산 결과 = 해설 · 다른 풀이의 «…=N» 과 홀로 적힌 열 이상의 수.
    const math = (t: string) =>
      [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
    const last = (t: string) => {
      const m = math(t)
        .at(-1)
        ?.match(/(\d+)\s*$/);
      return m ? Number(m[1]) : null;
    };
    const results = (t: string) =>
      math(t).flatMap((c) => {
        const end = c.match(/=\s*(\d+)\s*$/);
        if (end) return [Number(end[1])];
        return /^\s*\d+\s*$/.test(c) && Number(c) >= 10 ? [Number(c)] : [];
      });
    let checked = 0;
    for (const f of families.filter(
      (f) => f.high.lesson === "HC10304" && f.formats[0] === "서술형",
    ))
      for (const item of itemsOf(f)) {
        const criteria = (item.rubric?.criteria ?? []) as {
          criterionId: string;
          alternatives: string[];
          errors: string[];
        }[];
        const good = new Set([
          last(item.answer),
          ...results(item.solution),
          ...criteria.flatMap((c) => c.alternatives.flatMap(results)),
        ]);
        const methods = criteria.filter((c) =>
          c.criterionId.startsWith("method"),
        );
        for (const c of methods.slice(0, -1))
          for (const e of c.errors) {
            const v = last(e);
            expect(v, `${f.id} ${e}`).not.toBeNull();
            expect(good.has(v), `${f.id} ${e}`).toBe(false);
            checked += 1;
          }
      }
    expect(checked).toBeGreaterThanOrEqual(50);
  });
  it("객관식 오십 문항의 정답 번호는 번호마다 7개 이상 13개 이하이다", () => {
    for (const lesson of codes) {
      const count = new Map<string, number>();
      for (const f of families.filter(
        (f) => f.high.lesson === lesson && f.formats[0] === "객관식",
      ))
        for (const i of itemsOf(f))
          count.set(i.answer, (count.get(i.answer) ?? 0) + 1);
      expect(
        [...count.values()].reduce((s, v) => s + v, 0),
        lesson,
      ).toBe(50);
      for (const [k, n] of count) {
        expect(n, `${lesson} ${k}`).toBeGreaterThanOrEqual(7);
        expect(n, `${lesson} ${k}`).toBeLessThanOrEqual(13);
      }
    }
  });
  it("한 유형의 다섯 문항은 답과 정답의 자리가 서로 다르다", () => {
    for (const f of families) {
      const items = itemsOf(f);
      expect(items, f.id).toHaveLength(5);
      if (f.formats[0] === "객관식") {
        expect(new Set(items.map((i) => i.answer)).size, f.id).toBe(5);
        const right = items.map(
          (i) => i.content.split(`${i.answer} `)[1].split("\n")[0],
        );
        expect(new Set(right).size, `${f.id} ${right}`).toBe(5);
      } else expect(new Set(items.map((i) => i.answer)).size, f.id).toBe(5);
    }
  });
  it("이름 · 부호 · 배수만 바꾼 문항은 같은 문항으로 잡고, 실제 문항끼리는 같지 않다", () => {
    const base =
      "부등식 $x+2y\\leq 11$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.";
    for (const other of [
      base.replace(/x/g, "a").replace(/y/g, "b"),
      base.replace("x+2y", "x-2y"),
      base.replace(/\d+/g, (d) => `${Number(d) * 3}`),
    ])
      expect(sameKey(other), other).toBe(sameKey(base));
    expect(sameKey(base.replace("11", "12"))).not.toBe(sameKey(base));
    const seen = new Map<string, string>();
    for (const f of families)
      for (const [v, item] of itemsOf(f).entries()) {
        // 그림에 조건이 실린 유형은 그림까지 발문으로 본다.
        const k = `${f.high.lesson} ${sameKey(`${item.content} ${JSON.stringify(item.figureSpec ?? "")}`)}`;
        expect(seen.get(k), `${f.id} #${v}`).toBeUndefined();
        seen.set(k, `${f.id} #${v}`);
      }
  });
  it("마을 그림 유형의 다섯 문항은 길의 짜임이 서로 다르다(색의 수 · 이름만 바꾼 그림을 막는다)", () => {
    /** 마을 이름을 모두 바꾸어 본 길의 목록 가운데 가장 앞선 것. 같은 짜임이면 같은 열쇠가 나온다. */
    const shape = (names: string[], edges: [string, string][]) => {
      const perms = lines(names.map((_, i) => i));
      let best = "";
      for (const p of perms) {
        const at = (u: string) => p[names.indexOf(u)];
        const k = edges
          .map(([a, b]) => [at(a), at(b)].sort((x, y) => x - y).join("-"))
          .sort()
          .join(" ");
        if (!best || k < best) best = k;
      }
      return `${names.length}:${best}`;
    };
    let towns = 0;
    for (const f of families) {
      const keys = itemsOf(f).flatMap((item) => {
        if (!item.figureSpec) return [];
        try {
          const { names, edges } = readTowns(item.figureSpec);
          return [shape(names, edges)];
        } catch {
          return []; // 바둑판 길 그림
        }
      });
      if (keys.length === 0) continue;
      towns++;
      expect(new Set(keys).size, f.id).toBe(keys.length);
    }
    expect(towns).toBeGreaterThan(0);
  });
  it("그림이 있는 문항은 그림을 빼거나 바꾸면 검산과 저장에서 거절된다", () => {
    const drawn = families.filter((f) => f.representation !== "text");
    expect(drawn.length).toBeGreaterThan(0);
    for (const f of drawn)
      for (const item of itemsOf(f)) {
        expect(f.verify(item).valid, f.id).toBe(true);
        for (const [name, figureSpec] of changedFigures(item.figureSpec))
          expect(
            f.verify({ ...item, figureSpec } as typeof item).valid,
            `${f.id} ${name}`,
          ).toBe(false);
        expect(
          highFigureFault({ ...item, figureSpec: null, figureSvg: null }, f),
        ).toBe("필수 그림이 없습니다.");
      }
  });
  it("그림이 없는 문항은 그림을 가리키지 않는다", () => {
    for (const f of families.filter((f) => f.representation === "text")) {
      const item = f.generate(0, 0);
      expect(item.figureSpec ?? null, f.id).toBeNull();
      expect(
        highFigureFault({ ...item, figureSpec: null, figureSvg: "<svg/>" }, f),
      ).toBe("그림이 없는 유형입니다.");
    }
  });
});
