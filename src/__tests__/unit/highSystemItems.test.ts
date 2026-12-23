// @vitest-environment node
/** 미지수가 2개인 연립이차방정식(HC10219~)의 검산 도구, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, put, same } from "@/lib/examStudy/families/high/check";
import {
  givenAnswer,
  looseDiscriminant,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
import { systemLessons } from "@/lib/examStudy/families/high/common1/systems";
import { JUDGE } from "@/lib/examStudy/families/high/common1/systems/s19d";
import {
  boxedAll,
  claim,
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
