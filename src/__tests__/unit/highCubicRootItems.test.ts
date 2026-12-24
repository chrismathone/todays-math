// @vitest-environment node
/** 삼차방정식의 근의 조건 · 근과 계수의 관계 차시(HC10216, HC10217)의 지면 흠, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { cubeRootLessons } from "@/lib/examStudy/families/high/common1/cuberoots";
import {
  kexpand,
  kpoly,
  kevalT,
  kdeflate,
} from "@/lib/examStudy/families/high/common1/cuberoots/kit";
import {
  discZeros,
  kindAt,
  sideOf,
} from "@/lib/examStudy/families/high/common1/cuberoots/check";
import { mul } from "@/lib/examStudy/families/high/common1/cubics/check";
import { coef, n } from "@/lib/examStudy/families/high/check";
import {
  givenAnswer,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";

const codes = cubeRootLessons.map((l) => l.lesson);
/** 서른 유형을 다 만든 차시. 저작 중인 차시는 칸마다 둘을 넘지 않는지만 본다. */
const COMPLETE: readonly string[] = ["HC10216"];
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [
    item.content,
    item.answer,
    item.solution,
    JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
  ].join("\n");

/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다. */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  ["문자 하나에 괄호", /(?<![a-zA-Z])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["빈 묶음", /\(\)|\{\}/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );

describe("근의 조건 차시의 저작 도구", () => {
  it("계수에 k가 든 다항식을 수 · k의 배수 · 섞인 계수로 갈라 적는다", () => {
    expect(
      kpoly([
        [1, 0],
        [-8, -1],
        [12, -8],
        [0, -12],
      ]),
    ).toBe("x^3-(k+8)x^2-(8k-12)x-12k");
    expect(
      kpoly(
        kexpand(2, [
          [1, 0],
          [3, 0],
          [0, 1],
        ]),
      ),
    ).toBe("x^3+x^2+(k-6)x-2k");
    expect(
      kevalT(
        kexpand(2, [
          [1, 0],
          [3, 0],
          [0, 1],
        ]),
        2,
      ),
    ).toBe("P(2)=8+4-12+2k-2k=0");
  });
  it("k에 관계없이 근이 아닌 수로 나누려 하면 멈춘다", () => {
    expect(() =>
      kdeflate(
        kexpand(2, [
          [1, 0],
          [3, 0],
          [0, 1],
        ]),
        1,
      ),
    ).toThrow();
  });
  it("검산은 삼차식의 판별식으로 근의 모양을 가른다", () => {
    // (x-2)(x^2+3x+k): k=9/4 에서 중근, k=-10 에서 x=2 가 중근, 그 사이는 서로 다른 세 실근
    const f = sideOf("x^3+x^2+(k-6)x-2k=0");
    expect(discZeros(f, 4)).toEqual([-10, 9 / 4]);
    expect(kindAt(f, 3).imaginary).toBe(true);
    expect(kindAt(f, 0).distinct).toBe(3);
    expect(kindAt(f, 9, 4)).toMatchObject({ distinct: 2, repeated: true });
    // (x-1)^3
    expect(kindAt(sideOf("x^3-3x^2+(k+2)x-k=0"), 1).triple).toBe(true);
  });
});

describe("값은 맞아도 지면에 남는 흠", () => {
  it("문항의 발문, 해설, 채점 기준에 기계 표기와 쓸데없는 괄호가 없고 답이 발문에 없다", () => {
    let count = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        count += 1;
        const text = textOf(item);
        expect(machine(text), f.id).toEqual([]);
        expect(needlessParens(text), f.id).toEqual([]);
        expect(givenAnswer(item.content, item.answer), f.id).toEqual([]);
        expect(text.replace(item.content, ""), f.id).not.toMatch(/\?/);
        expect(text, f.id).not.toMatch(/하자|필요충분조건/);
      }
    expect(count).toBe(
      5 * cubeRootLessons.reduce((s, l) => s + l.specs.length, 0),
    );
  });
  it("서술형의 부분 점수는 만점의 내용이 아니라 덜 한 상태를 적는다", () => {
    const unfinished =
      /으나|지 않았|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    for (const { specs } of cubeRootLessons)
      for (const s of specs.filter((t) => t.format === "서술형"))
        for (const a of s.args) {
          const marked = s
            .make(...a)
            .steps.filter((step) => typeof step !== "string");
          expect(marked.length, s.key).toBeGreaterThanOrEqual(2);
          for (const step of marked) expect(step[1], s.key).toMatch(unfinished);
        }
  });
  it("해설과 채점 기준에 이 차시 밖의 도구를 쓰지 않는다", () => {
    const always = [
      "\\omega",
      "이차부등식",
      "연립이차",
      "연립부등식",
      "미분",
      "도함수",
      "삼차함수",
      "\\Delta",
    ];
    const lesson: Record<string, readonly string[]> = {
      // 근의 조건은 인수분해한 이차식으로만 가른다. 세 근의 관계는 HC10217 의 도구다.
      HC10216: ["\\gamma", "세 근의 합", "세 근의 곱", "두 근씩 곱한"],
      // 사차 이상의 근과 계수의 관계는 쓰지 않는다.
      HC10217: ["네 근의 합", "네 근의 곱", "\\delta"],
    };
    for (const { lesson: code, specs } of cubeRootLessons)
      for (const s of specs)
        for (const a of s.args) {
          const text = s
            .make(...a)
            .steps.flat()
            .join("\n");
          for (const word of [...always, ...(lesson[code] ?? [])])
            expect(text, `${s.key} ${word}`).not.toContain(word);
        }
  });
  it("객관식은 한 유형 안에서 정답의 값이 다르고 정답의 자리가 쏠리지 않는다", () => {
    for (const f of families.filter((g) => g.formats[0] === "객관식")) {
      const items = itemsOf(f);
      const right = items.map(
        (i) => i.content.split(`${i.answer} `)[1].split("\n")[0],
      );
      expect(new Set(right).size, `${f.id} ${right}`).toBe(items.length);
      const places = items.map((i) => i.answer);
      expect(new Set(places).size, `${f.id} ${places}`).toBeGreaterThanOrEqual(
        3,
      );
      for (const p of places)
        expect(places.filter((q) => q === p).length, f.id).toBeLessThanOrEqual(
          2,
        );
    }
  });
  it("단답형과 서술형은 한 유형 안에서 답이 되풀이되지 않는다", () => {
    for (const f of families.filter((g) => g.formats[0] !== "객관식")) {
      const answers = itemsOf(f).map((i) => i.answer);
      expect(new Set(answers).size, `${f.id} ${answers}`).toBe(answers.length);
    }
  });
  it("발문에 적힌 방정식은 다른 유형에서 되풀이되지 않는다 — 전개해 같은 것과 x 를 -x 로 바꾼 것까지", () => {
    /** 전개한 식의 차수별 계수. 양변에 -1 을 곱한 것과 x 를 -x 로 바꾼 것까지 같은 열쇠로 본다. */
    const keyOf = (f: ReturnType<typeof sideOf>) => {
      const rows = [0, 1, 2, 3].map((d) => coef(f, "x", d));
      const text = (flip: number, odd: number) =>
        JSON.stringify(
          rows.map((c, d) =>
            [...mul(n(flip * (d % 2 ? odd : 1)), c)]
              .map(([k, q]) => `${k}:${q.n}/${q.d}`)
              .sort(),
          ),
        );
      return [text(1, 1), text(-1, 1), text(1, -1), text(-1, -1)].sort()[0];
    };
    const seen = new Map<string, string>();
    let count = 0;
    for (const f of families)
      for (const [v, item] of itemsOf(f).entries())
        for (const [, m] of item.content.matchAll(
          /\$([^$\n]*x\^3[^$\n]*=0)\$/g,
        )) {
          // 계수 자리에 a, b, c 를 둔 식(«세 근이 …인 x³+ax²+bx+c=0»)은 문항마다 같은 꼴이라 견주지 않는다.
          if (/[abc]/.test(m.replace(/\\[a-zA-Z]+/g, ""))) continue;
          const k = keyOf(sideOf(m.replace(/\s/g, "")));
          count += 1;
          const owner = seen.get(k);
          if (owner && !owner.startsWith(`${f.id} `))
            expect.fail(`${f.id} ${v + 1} · ${owner}`);
          seen.set(k, `${f.id} ${v + 1}`);
        }
    expect(count).toBeGreaterThan(20);
  });
});

describe("근의 조건 · 근과 계수의 관계 차시의 유형", () => {
  it("난이도와 형식의 칸마다 두 유형이고, 다 만든 차시는 서른 유형이다", () => {
    for (const { lesson, specs } of cubeRootLessons) {
      const cells = new Map<string, number>();
      for (const s of specs) {
        const k = `${s.difficulty} ${s.format}`;
        cells.set(k, (cells.get(k) ?? 0) + 1);
      }
      for (const [k, c] of cells) expect(c, `${lesson} ${k}`).toBe(2);
      if (COMPLETE.includes(lesson)) {
        expect(specs.length, lesson).toBe(30);
        expect(cells.size, lesson).toBe(15);
      }
    }
  });
  it("제목 · 전략 · 발문의 뼈대가 다른 차시와도 겹치지 않는다", () => {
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
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
      for (const id of concepts) used.add(id);
      for (const id of spec.pre) {
        expect(concepts, f.id).not.toContain(id);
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
    for (const code of COMPLETE) {
      expect(abilities.get(code)?.size, code).toBe(4);
      const head = `h1-${code.slice(3, 5)}-${code.slice(5)}-`;
      for (const c of HIGH_CONCEPTS)
        if (c.id.startsWith(head)) expect(used.has(c.id), c.id).toBe(true);
    }
  });
});
