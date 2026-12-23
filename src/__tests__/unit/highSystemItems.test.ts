// @vitest-environment node
/** 미지수가 2개인 연립이차방정식(HC10219~)의 검산 도구, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, coef, put, same, type Sum } from "@/lib/examStudy/families/high/check";
import {
  givenAnswer,
  looseDiscriminant,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
import { systemLessons } from "@/lib/examStudy/families/high/common1/systems";
import { JUDGE } from "@/lib/examStudy/families/high/common1/systems/s19d";
import { realPairs } from "@/lib/examStudy/families/high/common1/systems/s19a";
import {
  beliefs,
  boxedAll,
  claim,
  consistent,
  holds,
  misjudged,
} from "@/lib/examStudy/families/high/common1/systems/s19judge";
import { JUDGE20 } from "@/lib/examStudy/families/high/common1/systems/s20c";
import {
  claim20,
  holds20,
  misjudged20,
} from "@/lib/examStudy/families/high/common1/systems/s20judge";
import {
  disc,
  express,
  pairsText,
  real,
  reduced,
  side,
  size,
  solveSystem,
  toSumProduct,
} from "@/lib/examStudy/families/high/common1/systems/check";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { changedFigures } from "../../../scripts/qa/high-items/mutations";

const codes = systemLessons.map((l) => l.lesson);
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
  ["문자 하나에 괄호", /(?<![a-zA-Z])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0의 제곱", /(?<![\d.])0\^2/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["괄호 없는 음수를 더함", /\+-/],
  ["빈 묶음", /\(\)|\{\}/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [
    item.content,
    item.answer,
    item.solution,
    JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
  ].join("\n");

describe("연립이차방정식의 검산 도구", () => {
  it("일차식을 대입하여 모든 해를 구하고 허수인 해는 따로 거른다", () => {
    expect(pairsText(solveSystem(side("x-y=1"), side("x^2+y^2=13")))).toBe(
      pairsText(solveSystem(side("y=x-1"), side("x^2+y^2=13"))),
    );
    expect(real(solveSystem(side("y=x+2"), side("x^2+y^2=1")))).toEqual([]);
    expect(solveSystem(side("y=x+2"), side("x^2+y^2=1"))).toHaveLength(2);
  });
  it("이차식을 인수분해하여 두 일차식으로 나누어 푼다", () => {
    const pairs = real(
      solveSystem(side("x^2-3xy+2y^2=0"), side("x^2+y^2=20")),
    );
    expect(pairs).toHaveLength(4);
  });
  it("대입한 식과 판별식을 계수의 공식 없이 구한다", () => {
    const [letter, value] = express(side("2x+y=3"));
    expect(letter).toBe("y");
    expect(same(value, E("3-2x"))).toBe(true);
    const f = put(side("x^2-2y^2=2"), "y", E("x+k"));
    expect(same(disc(f, "x"), E("8k^2-8"))).toBe(true);
    expect(same(reduced(side("y=x+1"), side("x^2-2y^2=2"), "y"), E("x^2+4x+4"))).toBe(true);
    expect(() => express(side("x^2+y=1"))).toThrow();
  });
  it("대칭식을 합과 곱의 식으로 바꾼다", () => {
    expect(
      same(toSumProduct(E("x^2+y^2+3xy-2x-2y+5")), E("u^2+v-2u+5")),
    ).toBe(true);
  });
});

describe("값은 맞아도 지면에 남는 흠", () => {
  it("서술형의 부분 점수는 만점의 내용이 아니라 덜 한 상태를 적는다", () => {
    const unfinished =
      /으나|지 않았|지 않고|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const { specs } of systemLessons)
      for (const s of specs.filter((t) => t.format === "서술형"))
        for (const a of s.args)
          for (const step of s.make(...a).steps)
            if (typeof step !== "string") {
              count += 1;
              expect(step[1], s.key).toMatch(unfinished);
              // 흔한 오류와 다른 풀이는 만점의 글과 같지 않다.
              expect(step[3], s.key).not.toBe(step[0]);
              expect(step[2], s.key).not.toBe(step[0]);
            }
    expect(count).toBeGreaterThanOrEqual(2 * 50 * codes.length);
  });
  it("해설과 채점 기준에 뒤 차시의 도구와 쓰지 않는 말이 없다", () => {
    const words = [
      "이차부등식",
      "연립부등식",
      "부정방정식",
      "산술평균",
      "기하평균",
      "원의 방정식",
      "필요충분",
      "\\sqrt{\\sqrt",
    ];
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = textOf(item);
        for (const word of words)
          expect(text, `${f.id} ${word}`).not.toContain(word);
        // 물음표는 발문에만 있다.
        expect(text.replace(item.content, ""), f.id).not.toContain("?");
      }
  });
  it("발문 · 보기 · 해설 · 채점 기준에 기계 표기와 군더더기 괄호가 없다", () => {
    for (const [bad, n] of [
      ["$(b)^2-4$", 1],
      ["$-1+-\\dfrac{3}{2}$", 2],
      ["$2\\times -3$", 1],
      ["$x^2+1x$", 1],
      ["$f(a)=10$, $x^2-(a+1)x$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    let count = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        count += 1;
        const text = textOf(item);
        expect(machine(text), f.id).toEqual([]);
        // 조사 고침은 «이라는»을 다루지 않는다. 받침 없이 읽히는 수 뒤에는 «라는»이다.
        expect(text, f.id).not.toMatch(/\$-?\d*[2459]\$이라는/);
        expect(needlessParens(text), f.id).toEqual([]);
        expect(looseDiscriminant(item.content), f.id).toEqual([]);
        expect(givenAnswer(item.content, item.answer), f.id).toEqual([]);
      }
    expect(count).toBe(150 * codes.length);
  });
  it("다른 유형과 같은 연립방정식을 쓰지 않는다", () => {
    const owner = new Map<string, string>();
    let count = 0;
    for (const f of families)
      for (const item of itemsOf(f))
        for (const [, body] of item.content.matchAll(
          /\\begin\{cases\}(.*?)\\end\{cases\}/g,
        )) {
          count += 1;
          const key = body.replace(/\s/g, "");
          const seen = owner.get(key);
          if (seen) expect(seen, key).toBe(f.id);
          owner.set(key, f.id);
        }
    expect(count).toBeGreaterThanOrEqual(100 * codes.length);
  });
  it("발문의 조건을 지우거나 바꾸면 검산에서 거절된다", () => {
    const flips: readonly (readonly [string, string, string])[] = [
      ["intercepts-for-single-pair-at-given-x", "양수", "음수"],
      ["rectangle-in-right-triangle-by-area", "\\overline{\\mathrm{CP}}>", "\\overline{\\mathrm{CP}}<"],
      ["minimum-square-sum-of-x-over-constant", "모두 실수이다", "실수이다"],
    ];
    for (const [key, from, to] of flips) {
      const f = families.find((g) => g.high.spec.key === key)!;
      expect(f, key).toBeDefined();
      for (const item of itemsOf(f)) {
        if (!item.content.includes(from)) continue;
        expect(f.verify(item).valid, key).toBe(true);
        expect(
          f.verify({ ...item, content: item.content.replace(from, to) })
            .valid,
          key,
        ).toBe(false);
      }
    }
  });
  it("두 자리 수 문항은 조건 하나를 빼면 답이 하나로 정해지지 않는다", () => {
    const digits = Array.from({ length: 90 }, (_, i) => [
      Math.floor(i / 10) + 1,
      i % 10,
    ]);
    const F = ([x, y]: number[]) => x * x - x * y + y * y;
    const one = families.find(
      (g) => g.high.spec.key === "two-digit-number-from-digit-squares-and-product",
    )!;
    for (const item of itemsOf(one)) {
      const [, f, p] = /뺀 값은 \$(\d+)\$이고, 두 숫자의 곱은 \$(\d+)\$/
        .exec(item.content)!
        .map(Number);
      const keep = (useF: boolean, useP: boolean, useOrder: boolean) =>
        digits.filter(
          (d) =>
            (!useF || F(d) === f) &&
            (!useP || d[0] * d[1] === p) &&
            (!useOrder || d[0] > d[1]),
        );
      const all = keep(true, true, true);
      expect(all, item.content).toHaveLength(1);
      expect(item.answer).toBe(`$${10 * all[0][0] + all[0][1]}$`);
      for (const less of [keep(false, true, true), keep(true, false, true), keep(true, true, false)])
        expect(less.length, item.content).toBeGreaterThan(1);
    }
    const sum = families.find(
      (g) =>
        g.high.spec.key ===
        "sum-of-two-digit-numbers-from-digit-form-and-reversal-difference",
    )!;
    for (const item of itemsOf(sum)) {
      const [, f, gap] = /뺀 값이 \$(\d+)\$이고, .*?차가 \$(\d+)\$인/
        .exec(item.content)!
        .map(Number);
      const total = (useF: boolean, useGap: boolean) =>
        digits
          .filter(
            (d) =>
              (!useF || F(d) === f) &&
              (!useGap || Math.abs(9 * (d[0] - d[1])) === gap),
          )
          .reduce((s, d) => s + 10 * d[0] + d[1], 0);
      expect(item.answer).toBe(`$${total(true, true)}$`);
      expect(total(false, true), item.content).not.toBe(total(true, true));
      expect(total(true, false), item.content).not.toBe(total(true, true));
    }
  });
  it("직각삼각형의 둘레는 두 직각변의 곱이나 넓이와 같지 않다", () => {
    const f = families.find(
      (g) =>
        g.high.spec.key === "perimeter-of-right-triangle-from-hypotenuse-and-area",
    )!;
    for (const item of itemsOf(f)) {
      const [, c, S] = /빗변의 길이가 \$(\d+)\$이고 넓이가 \$(\d+)\$/
        .exec(item.content)!
        .map(Number);
      const perimeter = Math.sqrt(c * c + 4 * S) + c;
      expect(item.answer).toBe(`$${perimeter}$`);
      expect([2 * S, S], item.content).not.toContain(perimeter);
    }
  });
});

describe("연립이차방정식의 유형", () => {
  it("차시마다 서른 유형이고 제목 · 전략 · 발문의 뼈대가 앞 차시와도 겹치지 않는다", () => {
    for (const { specs } of systemLessons) expect(specs.length).toBe(30);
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
  it("난도와 문항 형식의 열다섯 조합에 두 유형씩 있다", () => {
    for (const { lesson, specs } of systemLessons) {
      const cells = new Map<string, number>();
      for (const s of specs)
        cells.set(
          `${s.difficulty} ${s.format}`,
          (cells.get(`${s.difficulty} ${s.format}`) ?? 0) + 1,
        );
      expect(cells.size, lesson).toBe(15);
      for (const [cell, n] of cells) expect(n, `${lesson} ${cell}`).toBe(2);
    }
  });
  it("개념 · 선수 개념 · 성취기준 · 능력 영역이 등록부에 있다", () => {
    const known = new Set([
      ...HIGH_CONCEPTS.map((c) => c.id),
      ...(["중1", "중2", "중3"] as const).flatMap((g) =>
        getConceptBlankCoreGradeBank(g).concepts.map((c) => c.id),
      ),
    ]);
    const abilities = new Map<string, Set<string>>();
    const used = new Set<string>();
    for (const f of families) {
      const { lesson, concepts, standards, spec } = f.high;
      expect(concepts.length, f.id).toBeGreaterThan(0);
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
      for (const id of concepts) used.add(id);
      for (const id of spec.pre) {
        expect(concepts, f.id).not.toContain(id);
        // 고등의 선수 개념은 이 차시보다 앞에서 배운 것만 쓴다.
        const m = /^h1-(\d\d)-(\d\d)-/.exec(id);
        if (m) expect(`HC1${m[1]}${m[2]}` < lesson, `${f.id} ${id}`).toBe(true);
      }
      expect(standards).toEqual(
        expect.arrayContaining([...highLesson(lesson).standards]),
      );
      abilities.set(
        lesson,
        (abilities.get(lesson) ?? new Set()).add(spec.ability),
      );
    }
    for (const [lesson, set] of abilities) expect(set.size, lesson).toBe(4);
    for (const code of codes) {
      const head = `h1-${code.slice(3, 5)}-${code.slice(5)}-`;
      for (const c of HIGH_CONCEPTS)
        if (c.id.startsWith(head)) expect(used.has(c.id), c.id).toBe(true);
    }
  });
  it("객관식은 한 유형 안에서 정답의 자리와 값이 겹치지 않는다", () => {
    for (const f of families.filter((f) => f.formats[0] === "객관식")) {
      const items = itemsOf(f);
      const values = items.map((i) => {
        const options = [...i.content.matchAll(/([①②③④⑤]) (.+)/g)];
        expect(options, f.id).toHaveLength(5);
        // 보기는 서로 다르다.
        expect(new Set(options.map((o) => o[2])).size, f.id).toBe(5);
        return options.find((o) => o[1] === i.answer.trim())?.[2];
      });
      const marks = items.map((i) => i.answer);
      expect(new Set(marks).size, `${f.id} ${marks}`).toBe(5);
      expect(new Set(values).size, `${f.id} ${values}`).toBe(5);
    }
  });
  it("<보기>형의 오답은 적힌 잘못된 판단만으로 그 조합이 나온다", () => {
    const rows = [
      ...JUDGE.map(([S, keys, place]) => ({
        place,
        claims: keys.map(([key, k0]) => claim(S, key, k0)),
        truth: keys.map(([key, k0]) => holds(S, key, k0)),
        student: keys.map(([key, k0]) => misjudged(S, key, k0)),
      })),
      ...JUDGE20.map(([S, keys, place]) => ({
        place,
        claims: keys.map((key) => claim20(S, key)),
        truth: keys.map((key) => holds20(S, key)),
        student: keys.map((key) => misjudged20(S, key)),
      })),
    ];
    expect(rows).toHaveLength(10);
    const answers = new Set<string>();
    for (const { place, claims, truth, student } of rows) {
      // 보기의 참 · 거짓은 독립 검산과 같고, 적힌 까닭대로 판단하면 반대가 된다.
      expect(claims.map((c) => c[1])).toEqual(truth);
      for (const i of [0, 1, 2]) expect(student[i], claims[i][0]).toBe(!truth[i]);
      const { answer, sets, wrong } = boxedAll(claims, place);
      answers.add(`${claims[0][0]} ${answer}`);
      expect(sets).toHaveLength(4);
      for (const [n, s] of sets.entries()) {
        // 틀리게 본 보기의 학생 판정만 바꾸면 그 조합이 나온다.
        const chosen = [0, 1, 2].filter((i) =>
          s.includes(i) === truth[i] ? truth[i] : student[i],
        );
        expect(chosen).toEqual(s);
        for (const i of [0, 1, 2])
          expect(wrong[n][1].includes(`${"ㄱㄴㄷ"[i]}에서`)).toBe(
            s.includes(i) !== truth[i],
          );
      }
    }
    expect(answers.size).toBe(10);
  });
  it("채점 기준의 대안대로 하면 정답이 나오고 오류대로 하면 정답이 나오지 않는다", () => {
    const spec = (lesson: string, key: string) =>
      systemLessons
        .find((l) => l.lesson === lesson)!
        .specs.find((s) => s.key === key)!;
    // HC10219 146~150: «0<x<합인 근만 고른다»는 대안으로 쌍 하나가 정해지고, 버린 쌍은 속력이 음수이다.
    const speeds = families.find(
      (f) => f.high.spec.key === "speeds-from-meeting-and-time-gap",
    )!;
    for (const it of itemsOf(speeds)) {
      // 발문에서 거리, 만난 시각, 걸린 시간의 차를 읽는다.
      const m = it.content.match(
        /^\$(\d+)\$킬로미터.*?\$(\d+)\$시간 후에 만났다.*?보다 \$(\d+)\$시간(?: \$(\d+)\$분)? 더/,
      )!;
      expect(m, it.content).not.toBeNull();
      const [D, t] = [Number(m[1]), Number(m[2])];
      const g = Number(m[3]) + Number(m[4] ?? 0) / 60;
      const s = D / t;
      // D/x - D/(s-x) = g 를 정리한 g x^2 - (g s + 2D) x + D s = 0
      const B = g * s + 2 * D;
      const r = Math.sqrt(B * B - 4 * g * D * s);
      const roots = [(B - r) / (2 * g), (B + r) / (2 * g)].map(
        (x) => Math.round(x * 1e6) / 1e6,
      );
      const kept = roots.filter((x) => x > 0 && x < s);
      expect(kept, it.answer).toHaveLength(1);
      expect(it.answer).toBe(`$x=${kept[0]}$, $y=${s - kept[0]}$`);
      const dropped = roots.find((x) => x !== kept[0])!;
      expect(s - dropped).toBeLessThan(0);
    }
    // HC10219 56~60: 오류대로 읽은 다른 근은 정답의 다른 근과 다르다.
    const other = spec("HC10219", "constants-and-other-pair");
    for (const a of other.args) {
      const it = other.make(...a);
      const said = it.steps
        .map((st) => (typeof st === "string" ? "" : st[3]))
        .join(" ")
        .match(/다른 근을 \$x=([^$]+)\$/);
      expect(said, it.answer).not.toBeNull();
      const x = it.answer.match(/\$(?:\\left)?\((.+?), /)![1];
      expect(said![1], it.answer).not.toBe(x);
    }
  });
  it("분수가 든 순서쌍은 늘어나는 괄호로 쓴다", () => {
    for (const f of families)
      for (const item of itemsOf(f))
        expect(textOf(item), f.id).not.toMatch(
          /(?<!\\left)\((?:[^()$]*\\dfrac[^()$]*), (?:[^()$]*)\)/,
        );
  });
  it("그림이 있어야 하는 문항은 그림을 빼거나 바꾸면 검산과 저장에서 거절된다", () => {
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
  it("수가 적힌 그림은 서로 다르고 모든 그림의 폭이 같다", () => {
    const seen = new Set<string>();
    for (const f of families.filter((f) => f.representation !== "text")) {
      const specs = itemsOf(f).map(
        (i) =>
          i.figureSpec as unknown as {
            width?: number;
            canvas?: { width: number };
          },
      );
      for (const s of specs) {
        const key = JSON.stringify(s);
        expect(seen.has(key), f.id).toBe(false);
        seen.add(key);
      }
      expect(
        new Set(specs.map((s) => s.width ?? s.canvas!.width)),
        f.id,
      ).toEqual(new Set([320]));
    }
  });
  it("그림이 없는 문항은 그림을 가리키지 않고 그림이 붙으면 저장되지 않는다", () => {
    for (const f of families.filter((f) => f.representation === "text")) {
      const item = f.generate(0, 0);
      expect(item.figureSpec ?? null, f.id).toBeNull();
      expect(
        highFigureFault({ ...item, figureSpec: null, figureSvg: null }, f),
        f.id,
      ).toBeNull();
      expect(
        highFigureFault({ ...item, figureSpec: null, figureSvg: "<svg/>" }, f),
      ).toBe("그림이 없는 유형입니다.");
    }
  });
});

/* ── 독립 검토의 반영(2026-12-23): 오답 · 조건 · 중복을 발문에서 다시 세워 견준다 ── */

const specOf = (lesson: string, key: string) => {
  const s = systemLessons
    .find((l) => l.lesson === lesson)!
    .specs.find((t) => t.key === key);
  expect(s, `${lesson} ${key}`).toBeDefined();
  return s!;
};
/** `$-\dfrac{3}{2}$`, `$4$` 를 수로 */
const valueOf = (t: string) => {
  const m = t.match(/^\$(-?)(?:\\dfrac\{(\d+)\}\{(\d+)\}|(\d+))\$$/);
  expect(m, t).not.toBeNull();
  return (m![1] ? -1 : 1) * (m![4] ? Number(m![4]) : Number(m![2]) / Number(m![3]));
};
const near = (u: number, v: number) => Math.abs(u - v) < 1e-6;
/** 두 식의 실수인 해를 수로 */
const pairsOf = (f: string, g: string) =>
  realPairs(side(f), side(g)).map(([x, y]) => [size(x), size(y)] as const);
/** 일차식 `y=Lx+a` 의 L */
const slopeOf = (line: string) => {
  const f = side(line);
  return -size(coef(coef(f, "x", 1), "y", 0)) / size(coef(coef(f, "x", 0), "y", 1));
};
/** 이차식의 계수 [x^2, xy, y^2, x, y] */
const quadOf = (text: string) =>
  [[2, 0], [1, 1], [0, 2], [1, 0], [0, 1]].map(([i, j]) =>
    size(coef(coef(side(`${text}=0`), "x", i), "y", j)),
  );

/** 식의 항: x^i y^j 의 수 계수와, 상수 문자(k 등)가 붙은 상수항의 계수 */
function termsOf(text: string) {
  const plain = text.replace(/\\[a-zA-Z]+/g, "");
  const letters = [...new Set(plain.match(/[a-wz]/g) ?? [])];
  const f = side(text);
  const nums: [string, number][] = [];
  const marks: [string, number][] = [];
  for (let i = 0; i <= 2; i++)
    for (let j = 0; i + j <= 2; j++) {
      const c = coef(coef(f, "x", i), "y", j);
      const zero = letters.reduce((s: Sum, l) => coef(s, l, 0), c);
      if (Math.abs(size(zero)) > 1e-9) nums.push([`${i}${j}`, size(zero)]);
      for (const l of letters) {
        const one = letters.filter((o) => o !== l).reduce((s: Sum, o) => coef(s, o, 0), coef(c, l, 1));
        if (Math.abs(size(one)) > 1e-9) marks.push([`${i}${j}${l}`, size(one)]);
      }
    }
  // 상수 문자가 x, y에 곱해진 식(ax+by=… 꼴)은 문자의 값이 발문의 다른 자료(주어진 해 등)로 정해지므로
  // 식만으로는 같은 문항인지 가릴 수 없다. 그런 식은 읽지 않는다.
  if (marks.some(([m]) => !m.startsWith("00"))) throw Error(`상수 문자가 미지수에 곱해진 식: ${text}`);
  return { nums, marks };
}
/**
 * x→sx, y→ty (swap 이면 x, y를 맞바꿈) 한 뒤 식마다 배수를 지운 글. 상수 문자는 연립방정식 전체에서
 * 한 배수로만 바꿀 수 있으므로(k→ck), 처음 나온 그 문자의 계수로 나누어 적는다.
 */
function scaledKey(eqs: readonly ReturnType<typeof termsOf>[], s: number, t: number, swap: boolean) {
  const rows = eqs
    .map(({ nums, marks }) => {
      const ent = nums
        .map(([k, v]) => {
          const [i, j] = [Number(k[0]), Number(k[1])];
          return [swap ? `${j}${i}` : `${i}${j}`, v * s ** i * t ** j] as const;
        })
        .sort(([a], [b]) => (a < b ? -1 : 1));
      const lead = ent[0]?.[1] ?? 1;
      return {
        head: ent.map(([k, v]) => `${k}:${(v / lead).toFixed(6)}`).join(","),
        letters: marks.map(([m, v]) => [m, v / lead] as const).sort(([a], [b]) => (a < b ? -1 : 1)),
      };
    })
    .sort((a, b) => (a.head < b.head ? -1 : a.head > b.head ? 1 : 0));
  const base = new Map<string, number>();
  for (const r of rows) for (const [m, v] of r.letters) if (!base.has(m.slice(2))) base.set(m.slice(2), v);
  return rows
    .map((r) => `${r.head}|${r.letters.map(([m, v]) => `${m}:${(v / base.get(m.slice(2))!).toFixed(6)}`).join(",")}`)
    .join("&");
}
const SCALES = [1, 2, 3, 1 / 2, 1 / 3, 2 / 3, 3 / 2].flatMap((v) => [v, -v]);
/** 같은 유형 안에서 x, y를 배수로 바꾸면(맞바꿈 포함) 같아지는 연립방정식의 짝 */
function scaledTwins(systems: readonly (readonly string[])[]) {
  const eqs = systems.map((list) => list.map(termsOf));
  const owner = new Map<string, number>();
  eqs.forEach((e, n) => owner.set(scaledKey(e, 1, 1, false), n));
  const twins: [number, number][] = [];
  eqs.forEach((e, n) => {
    for (const s of SCALES)
      for (const t of SCALES)
        for (const swap of [false, true]) {
          const m = owner.get(scaledKey(e, s, t, swap));
          if (m !== undefined && m > n && !twins.some(([a, b]) => a === n && b === m)) twins.push([n, m]);
        }
  });
  return twins;
}

describe("독립 검토의 반영 — 오답 · 조건 · 중복", () => {
  it("HC10219 61~65: 우변의 부호를 틀린 오답은 그 잘못된 식의 판별식까지 확인한 값 하나다", () => {
    const s = specOf("HC10219", "constant-from-sum-of-x");
    // y=Lx+a 를 넣은 x의 이차방정식에서 두 근의 곱이 P이고 판별식이 양수인 a (rr 은 좌변으로 옮긴 우변)
    const solveA = (line: string, lhs: string, rr: number, P: number) => {
      const L = slopeOf(line);
      const [A, B, C, D, Ey] = quadOf(lhs);
      const lead = A + B * L + C * L * L;
      // C a^2 + Ey a - rr = P·lead
      const [qa, qb, qc] = [C, Ey, -rr - P * lead];
      const disc = qb * qb - 4 * qa * qc;
      if (disc < 0) return [];
      const as = qa ? [(-qb - Math.sqrt(disc)) / (2 * qa), (-qb + Math.sqrt(disc)) / (2 * qa)] : [-qc / qb];
      return as.filter((a) => {
        const xc = (B + 2 * C * L) * a + D + Ey * L;
        return xc * xc - 4 * lead * (C * a * a + Ey * a - rr) > 1e-9;
      });
    };
    let signSlips = 0;
    for (const a of s.args) {
      const it = s.make(...a);
      const [line, lhs, r, P] = it.slots as [string, string, number, number];
      expect(solveA(line, lhs, r, P).map((v) => Math.round(v * 1e6) / 1e6)).toEqual([valueOf(it.answer)]);
      for (const [w, why] of it.wrong ?? []) {
        if (!why.includes("부호를 바꾸지 않았다")) continue;
        signSlips += 1;
        // 우변을 부호 그대로 옮긴 식에서도 판별식까지 확인하면 값이 하나로 정해지고, 그 값이 보기이다.
        const got = solveA(line, lhs, -r, P);
        expect(got, why).toHaveLength(1);
        expect(near(got[0], typeof w === "number" ? w : valueOf(String(w))), why).toBe(true);
      }
    }
    expect(signSlips).toBeGreaterThan(0);
  });

  it("HC10219 66~70: «0이 아닌» 조건을 빼면 정수 k의 끝값이 달라진다", () => {
    const s = specOf("HC10219", "extreme-constant-for-real-pairs");
    for (const a of s.args) {
      const it = s.make(...a);
      const [line, curve] = it.slots as [string, string];
      const end = (nonzero: boolean) => {
        const ks = Array.from({ length: 81 }, (_, i) => i - 40).filter(
          (k) =>
            pairsOf(line, curve.replace("k", `(${k})`)).filter(
              ([x, y]) => !nonzero || (Math.abs(x) > 1e-9 && Math.abs(y) > 1e-9),
            ).length === 2,
        );
        return it.form ? Math.min(...ks) : Math.max(...ks);
      };
      expect(end(true), it.answer).toBe(valueOf(it.answer));
      expect(end(false), it.answer).not.toBe(end(true));
    }
  });

  it("HC10219 121~125: 한 보기의 설명 안에서 두 판단이 같은 k를 다르게 세지 않는다", () => {
    const check = (rename: (key: string) => string) =>
      JUDGE.flatMap(([S, keys, place]) => {
        const claims = keys.map(([key, k0]) => claim(S, key, k0));
        const truth = keys.map(([key, k0]) => holds(S, key, k0));
        return boxedAll(claims, place).sets.map((set) => {
          const missed = [0, 1, 2].map((i) => set.includes(i) !== truth[i]);
          return consistent(
            S,
            keys.flatMap(([key, k0], i) =>
              beliefs(S, rename(key) as typeof key, k0, missed[i]),
            ),
          );
        });
      });
    expect(check((key) => key).every(Boolean)).toBe(true);
    // 고치기 전의 까닭(124번: «항상 성립»을 k=±1/s 에서 해가 없다고 본 것)은 이 검사에 걸린다.
    expect(check((key) => (key === "alwaysPairs" ? "always" : key)).some((ok) => !ok)).toBe(true);
  });

  it("HC10220 76~80: 두 경우가 모두 양수인 해를 주고 자릿수의 조건이 하나를 고른다", () => {
    const s = specOf("HC10220", "two-digit-number-from-factored-relation");
    for (const a of s.args) {
      const it = s.make(...a);
      const [ab, sum, v] = it.slots as number[];
      const [swap, sq] = [(it.form ?? 0) >> 1, (it.form ?? 0) & 1];
      const f = swap ? `y^2+${ab}x^2-${sum}xy=0` : `x^2+${ab}y^2-${sum}xy=0`;
      const g = sq ? `x^2+y^2=${v}` : `xy=${v}`;
      const positive = pairsOf(f, g).filter(([x, y]) => x > 0 && y > 0);
      // 자릿수의 조건을 빼면 양수인 해가 두 쌍 남아 답이 하나로 정해지지 않는다.
      expect(positive.length, it.answer).toBeGreaterThanOrEqual(2);
      const digits = positive.filter(
        ([x, y]) => Number.isInteger(Math.round(x * 1e9) / 1e9) && Number.isInteger(Math.round(y * 1e9) / 1e9) && x <= 9 && y <= 9,
      );
      expect(digits, it.answer).toHaveLength(1);
      expect(it.answer).toBe(`$${Math.round(10 * digits[0][0] + digits[0][1])}$`);
    }
  });

  it("같은 유형 안에서 x, y를 배수로 바꾸면 같아지는 연립방정식을 쓰지 않는다", () => {
    // 고치기 전의 HC10220 121 · 124번은 x, y를 두 배로 하고 k를 네 배로 보면 같았다 — 이 검사가 그것을 잡는다.
    expect(
      scaledTwins([
        ["2x^2+xy-y^2=0", "x^2+y^2-5x=k"],
        ["2x^2+xy-y^2=0", "x^2+y^2-10x=k"],
      ]),
    ).toEqual([[0, 1]]);
    // 이 검사가 더 찾은 짝: HC10220 116 · 117번(x→2x, y→-2y), 122 · 123번(x→2x, y→-2y).
    expect(
      scaledTwins([
        ["x^2-6xy+8y^2=0", "x^2+y^2+10y=k"],
        ["x^2+6xy+8y^2=0", "x^2+y^2-5y=k"],
      ]),
    ).toEqual([[0, 1]]);
    expect(
      scaledTwins([
        ["3x^2+2xy-y^2=0", "x^2+y^2-4x=k"],
        ["3x^2-2xy-y^2=0", "x^2+y^2-2x=k"],
      ]),
    ).toEqual([[0, 1]]);
    // 같은 k가 두 식에 함께 들어 있으면 k의 배수는 두 식에 같이 걸린다 — 두 식 사이 k 계수의 비가 다르면 다른 문항이다.
    expect(
      scaledTwins([
        ["x^2+y^2=2k+12", "xy=3k-6"],
        ["x^2+y^2=4k+12", "xy=3k-6"],
      ]),
    ).toEqual([]);
    let checked = 0;
    for (const f of families) {
      const systems = itemsOf(f).map((item) =>
        [...item.content.matchAll(/\\begin\{cases\}(.*?)\\end\{cases\}/g)].flatMap(([, body]) =>
          body.split("\\\\").map((e) => e.trim()),
        ),
      );
      if (systems.some((list) => !list.length)) continue;
      let twins: [number, number][];
      try {
        twins = scaledTwins(systems);
      } catch {
        continue; // 검산 도구가 읽지 못하는 식(분수 계수 등)은 건너뛴다.
      }
      checked += 1;
      expect(twins, f.id).toEqual([]);
    }
    expect(checked).toBeGreaterThanOrEqual(40);
  });

  it("HC10221 96~100: 판별식으로 버리는 n의 값에서 구한 값은 정답과 다르고 보기에 있다", () => {
    const s = specOf("HC10221", "sum-of-products-of-coordinates-with-constant-from-product-condition");
    for (const a of s.args) {
      const it = s.make(...a);
      const dropped = (it.wrong ?? []).find(([, why]) => why.includes("판별식을 확인하지 않고"));
      expect(dropped, it.answer).toBeDefined();
      expect(dropped![0]).not.toBe(it.answer);
    }
    // 고치기 전의 96 · 99번 계수는 생성 단계에서 멈춘다.
    expect(() => s.make([1, 1, -1, 1, 1, 4], [2, 2, -2, 1, 3], 1, 2, 2, 0)).toThrow(/버리는 n의 값/);
    expect(() => s.make([1, 3, 1, 1, -1, 4], [2, 6, 2, 1, -1], 1, 2, 2, 0)).toThrow(/버리는 n의 값/);
  });

  it("HC10221 91~95: 두 경우가 모두 실수인 해를 주고, x의 부호 조건을 빼면 답이 달라진다", () => {
    const s = specOf("HC10221", "sum-for-real-pair-with-signed-x-after-scaling-constants");
    for (const a of s.args) {
      const it = s.make(...a);
      const [f, g] = it.slots as [string, string];
      const all = pairsOf(f, g);
      expect(all, it.answer).toHaveLength(4);
      const sums = (list: typeof all) => list.map(([x, y]) => x + y);
      // form 0: x<0인 것의 최댓값, form 1: x>0인 것의 최솟값
      const best = (list: typeof all) => (it.form ? Math.min(...sums(list)) : Math.max(...sums(list)));
      const signed = all.filter(([x]) => (it.form ? x > 0 : x < 0));
      expect(signed, it.answer).toHaveLength(2);
      expect(near(best(signed), valueOf(it.answer)), it.answer).toBe(true);
      expect(near(best(all), best(signed)), it.answer).toBe(false);
    }
  });

  it("HC10221 81~85: m의 두 값 가운데 부호 조건이 하나를 고르고, 조건을 빼면 a가 하나로 정해지지 않는다", () => {
    const s = specOf("HC10221", "constants-and-other-pair-from-given-pair");
    for (const a of s.args) {
      const it = s.make(...a);
      const [first, second, given] = it.slots as [string, string, string];
      const x0 = Number(given.match(/-?\d+/)![0]);
      // 둘째 식에 x=x0, y=m 을 넣은 m의 이차방정식
      const at = put(side(second.replaceAll("y", "m")), "x", x0);
      const [A, B, C] = [2, 1, 0].map((i) => size(coef(at, "m", i)));
      const r = Math.sqrt(B * B - 4 * A * C);
      const ms = [(-B - r) / (2 * A), (-B + r) / (2 * A)];
      const aOf = (m: number) => {
        const h = put(put(side(first), "x", x0), "y", m);
        return -size(coef(h, "a", 0)) / size(coef(h, "a", 1));
      };
      const kept = ms.filter((m) => (it.form ? m < 0 : m > 0));
      expect(kept, it.answer).toHaveLength(1);
      expect(it.answer).toContain(`$a=${aOf(kept[0])}$, $m=${kept[0]}$`);
      expect(near(aOf(ms[0]), aOf(ms[1])), it.answer).toBe(false);
    }
  });

  it("HC10221 131~135: 판별식의 끝과 주어진 범위의 끝이 모두 답을 정하고, 한쪽 끝만 넣은 값은 답이 아니다", () => {
    const s = specOf("HC10221", "largest-plus-smallest-positive-coordinate-sum-as-product-constant-varies");
    const answers = new Set<number>();
    const ends = { disc: 0, given: 0 };
    for (const a of s.args) {
      const it = s.make(...a);
      const [gT, q] = it.slots as [string, string];
      const g = Number(gT);
      const f = side(q);
      const [a2, b2, A] = [[2, 0], [1, 1], [0, 0]].map(([i, j]) => size(coef(coef(f, "x", i), "y", j)));
      // k를 1/24 간격으로 넣는다. xy=k 이고 x^2+y^2=S 인 실수 x, y가 있는 것은 S≥2|k| 와 같고, 그때 x+y의 양수인 값은 √(S+2k)이다.
      // real 을 끄면 S≥2|k| 대신 S+2k>0 만 본다(판별식을 빼 본 것).
      const span = (inRange: (k: number) => boolean, real = true) => {
        let [hi, lo, hiK, loK] = [-Infinity, Infinity, NaN, NaN];
        for (let j = -2400; j <= 2400; j++) {
          const k = j / 24;
          const S = (-A - b2 * k) / a2;
          if (!inRange(k) || (real && S < 2 * Math.abs(k) - 1e-12) || S + 2 * k <= 1e-12) continue;
          const w = Math.sqrt(S + 2 * k);
          if (w > hi) [hi, hiK] = [w, k];
          if (w < lo) [lo, loK] = [w, k];
        }
        const open = Math.abs(hiK) >= 100 || Math.abs(loK) >= 100;
        return { hi, lo, hiK, loK, open };
      };
      const kept = span((k) => k >= g);
      expect(kept.open, it.answer).toBe(false);
      const ans = valueOf(it.answer);
      expect(near(kept.hi + kept.lo, ans), it.answer).toBe(true);
      answers.add(ans);
      // 한 끝은 주어진 범위의 끝 g, 다른 끝은 판별식의 끝(x=y가 되는 k)이다.
      const other = kept.hiK === g ? kept.loK : kept.hiK;
      expect([kept.hiK, kept.loK], it.answer).toContain(g);
      expect(near(Math.sqrt((-A - b2 * other) / a2 - 2 * other), 0), it.answer).toBe(true);
      ends[kept.hiK === g ? "given" : "disc"] += 1;
      // 주어진 범위를 빼거나 판별식을 빼면 답이 달라지거나 끝이 없다.
      for (const loose of [span(() => true), span((k) => k >= g, false)])
        expect(loose.open || !near(loose.hi + loose.lo, ans), it.answer).toBe(true);
      // 주어진 끝만 넣은 값(두 배 포함), 판별식의 끝만 넣은 값(두 배 포함)은 답이 아니다.
      const at = (k: number) => Math.sqrt((-A - b2 * k) / a2 + 2 * k);
      for (const w of [at(g), 2 * at(g), at(other), 2 * at(other)]) expect(near(w, ans), it.answer).toBe(false);
    }
    expect(answers.size).toBe(5);
    // 판별식의 끝이 최댓값을 정하는 문항이 셋 이상이다.
    expect(ends.disc).toBeGreaterThanOrEqual(3);
  });

  it("채점 기준이 x를 먼저 구하지 않는 길을 허용하면 뒤의 기준도 그 길을 허용한다", () => {
    let count = 0;
    for (const f of families.filter((g) => g.formats[0] === "서술형"))
      for (const item of itemsOf(f)) {
        const alts = ((item.rubric as { criteria?: { alternatives?: string[] }[] } | undefined)?.criteria ?? []).map((c) => (c.alternatives ?? []).join(" "));
        const at = alts.findIndex((t) => /에 대하여 풀어 대입해도/.test(t) && t.includes("$x$에 대하여"));
        if (at < 0) continue;
        count += 1;
        expect(
          alts.slice(at + 1).some((t) => /\$y\$에 대한 이차방정식|\$y\$의 값을 먼저/.test(t)),
          f.id,
        ).toBe(true);
      }
    expect(count).toBeGreaterThan(0);
  });

  it("채점 기준의 만점 다른 풀이 · 부분 점수 · 흔한 오류가 같은 문장을 나눠 갖지 않는다", () => {
    type Criterion = {
      alternatives?: string[];
      errors?: string[];
      scoring?: { partial?: { condition: string }[] };
    };
    const sentences = (t: string) =>
      t.split(/(?<=다\.)\s+/).map((s) => s.trim()).filter((s) => s.length > 8);
    let count = 0;
    for (const f of families.filter((g) => g.formats[0] === "서술형"))
      for (const item of itemsOf(f))
        for (const c of (item.rubric as { criteria?: Criterion[] } | undefined)?.criteria ?? []) {
          count += 1;
          const alts = new Set((c.alternatives ?? []).flatMap(sentences));
          const partial = (c.scoring?.partial ?? []).flatMap((p) => sentences(p.condition));
          const errors = (c.errors ?? []).flatMap(sentences);
          for (const s of [...partial, ...errors]) expect(alts.has(s), `${f.id}: ${s}`).toBe(false);
          for (const s of partial) expect(errors.includes(s), `${f.id}: ${s}`).toBe(false);
        }
    expect(count).toBeGreaterThan(0);
  });

  it("해설에 같은 식을 «곧»으로 되풀이하지 않는다", () => {
    for (const f of families)
      for (const item of itemsOf(f))
        expect(textOf(item).match(/\$([^$\n]+)\$, 곧 \$\1\$/)?.[0], f.id).toBeUndefined();
  });
});
