// @vitest-environment node
/** 부등식 차시(HC10223~)의 검산 도구, 수직선 그림, 유형의 구조와 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, answerKey } from "@/lib/examStudy/families/high/check";
import { inequalityLessons } from "@/lib/examStudy/families/high/common1/inequalities";
import {
  errorFault,
  shownWrong,
  wrongFault,
} from "@/lib/examStudy/families/high/common1/inequalities/explain";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import {
  integers,
  regionOf,
  solve,
  spansOf,
  writeRegion,
} from "@/lib/examStudy/families/high/common1/inequalities/check";
import {
  F,
  linear,
  meet,
  join,
  regionT,
  single,
} from "@/lib/examStudy/families/high/common1/inequalities/kit";
import {
  graphFaults,
  readGraph,
  svgFaults,
} from "@/lib/examStudy/families/high/graph";
import { numberLine } from "@/lib/examStudy/families/high/line";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { changedFigures } from "../../../scripts/qa/high-items/mutations";

const codes = inequalityLessons.map((l) => l.lesson);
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
  // 점의 좌표 `\mathrm{P}(x)` 는 뺀다.
  ["문자 하나에 괄호", /(?<![a-zA-Z}])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["음수를 괄호로 더함", /\+\(-\d/],
  ["괄호 없는 음수의 곱", /\\times -/],
  // 단위 앞 위첨자 `\,{}^{\circ}` 의 빈 밑은 뺀다.
  ["빈 묶음", /\(\)|\{\}(?!\^)/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
/** 발문의 수를 부호와 배율을 지워 모은다 — x → −x 나 배율로 같은 문항이 되는지를 본다. */
const shapeOf = (content: string) => {
  const nums = [...content.matchAll(/\d+/g)].map((m) => +m[0]).filter(Boolean);
  const g = nums.reduce((a, b) => {
    let [p, q] = [a, b];
    while (q) [p, q] = [q, p % q];
    return p;
  }, 0);
  return nums.map((v) => (g ? v / g : v)).join(",");
};

describe("부등식의 유형", () => {
  it("차시마다 서른 유형이고 칸마다 두 유형, 제목 · 전략 · 발문의 뼈대가 겹치지 않는다", () => {
    for (const { lesson, specs } of inequalityLessons) {
      expect(specs.length, lesson).toBe(30);
      const cells = new Map<string, number>();
      for (const s of specs)
        cells.set(
          `${s.difficulty} ${s.format}`,
          (cells.get(`${s.difficulty} ${s.format}`) ?? 0) + 1,
        );
      expect(cells.size, lesson).toBe(15);
      for (const [cell, n] of cells) expect(n, `${lesson} ${cell}`).toBe(2);
    }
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
      abilities.set(
        lesson,
        (abilities.get(lesson) ?? new Set()).add(spec.ability),
      );
    }
    for (const [lesson, set] of abilities) expect(set.size, lesson).toBe(4);
  });
  it("발문, 해설, 채점 기준에 기계 표기와 물음표, 이차부등식 이전 차시의 이차식이 없다", () => {
    for (const [bad, n] of [
      ["$(b)x$", 1],
      ["$x+(-1)$", 1],
      ["$1x+2$", 1],
      ["$x+-2$", 1],
      ["$a=-b$, $x^2$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = [
          item.content,
          item.answer,
          item.solution,
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        expect(machine(text), f.id).toEqual([]);
        expect(item.solution, f.id).not.toMatch(/\?|필요충분/);
        if (f.high.lesson < "HC10226")
          expect(`${item.content}\n${item.solution}`, f.id).not.toMatch(/x\^2/);
      }
  });
  it("한 유형의 다섯 문항은 답이 다르고 부호나 배율만 바꾼 쌍이 없다", () => {
    for (const f of families) {
      const items = itemsOf(f);
      expect(items, f.id).toHaveLength(5);
      expect(new Set(items.map((i) => i.content)).size, f.id).toBe(5);
      if (f.formats[0] !== "객관식")
        expect(new Set(items.map((i) => answerKey(i.answer))).size, f.id).toBe(
          5,
        );
      else {
        const right = items.map(
          (i) => i.content.split(`${i.answer} `)[1].split("\n")[0],
        );
        expect(new Set(right).size, `${f.id} ${right}`).toBe(5);
      }
      // 수가 셋 이상인 발문만 견준다(<보기>의 문자식은 따로 본다).
      if (items.every((i) => shapeOf(i.content).split(",").length >= 3))
        expect(new Set(items.map((i) => shapeOf(i.content))).size, f.id).toBe(
          5,
        );
    }
  });
  it("객관식 쉰 문항의 정답 자리는 번호마다 7 ~ 13번이다", () => {
    for (const lesson of codes) {
      const at = new Map<string, number>();
      for (const f of families.filter(
        (f) => f.high.lesson === lesson && f.formats[0] === "객관식",
      ))
        for (const i of itemsOf(f))
          at.set(i.answer, (at.get(i.answer) ?? 0) + 1);
      expect(
        [...at.values()].reduce((a, b) => a + b, 0),
        lesson,
      ).toBe(50);
      for (const [k, v] of at) {
        expect(v, `${lesson} ${k}`).toBeGreaterThanOrEqual(7);
        expect(v, `${lesson} ${k}`).toBeLessThanOrEqual(13);
      }
    }
  });
  it("서술형 채점 기준의 오류는 서로 다르고 바른 풀이와 같지 않다", () => {
    for (const { high } of families.filter((f) => f.formats[0] === "서술형"))
      for (const args of high.spec.args) {
        const rows = high.spec
          .make(...args)
          .steps.filter((s) => typeof s !== "string");
        expect(rows.length, high.spec.key).toBeGreaterThanOrEqual(3);
        const errors = rows.map((r) => r[3]);
        expect(new Set(errors).size, high.spec.key).toBe(errors.length);
        for (const r of rows) {
          expect(r[3], high.spec.key).not.toBe(r[0]);
          expect(r[2], high.spec.key).not.toBe(r[0]);
        }
      }
  });
  it("수직선 그림은 차시 안에서 서로 다르다", () => {
    const seen = new Map<string, string>();
    for (const f of families.filter((f) => f.representation !== "text"))
      for (const item of itemsOf(f)) {
        const key = `${f.high.lesson} ${JSON.stringify(item.figureSpec)}`;
        expect(seen.get(key), f.id).toBeUndefined();
        seen.set(key, f.id);
      }
  });
  it("그림이 있는 유형은 그림이 빠지면 저장되지 않고, 없는 유형은 그림을 가리키지 않는다", () => {
    for (const f of families) {
      const item = f.generate(0, 0);
      if (f.representation === "text") {
        expect(item.figureSpec ?? null, f.id).toBeNull();
        expect(item.content, f.id).not.toMatch(/그림/);
      } else
        expect(
          highFigureFault({ ...item, figureSpec: null, figureSvg: null }, f),
          f.id,
        ).toBe("필수 그림이 없습니다.");
    }
  });
});

describe("오답의 까닭과 채점 기준을 계산으로 본다", () => {
  const boxed = (prompt: string | readonly string[]) =>
    (typeof prompt === "string" ? prompt : prompt.join("")).includes("<보기>");
  it("객관식 보기로 나가는 오답의 까닭은 적힌 대로 따라 하면 그 보기가 나온다", () => {
    for (const { lesson, specs } of inequalityLessons)
      for (const s of specs.filter((s) => s.format === "객관식"))
        for (const args of s.args) {
          const c = s.make(...(args as never[]));
          for (const [v, why] of shownWrong(c.answer, c.wrong ?? []))
            expect(
              wrongFault(v, why, c.answer, boxed(s.prompt)),
              `${lesson} ${s.key} ${v} :: ${why}`,
            ).toBeUndefined();
        }
  });
  it("서술형 채점 기준의 오류는 정답을 내지 않는다", () => {
    for (const { lesson, specs } of inequalityLessons)
      for (const s of specs.filter((s) => s.format === "서술형"))
        for (const args of s.args) {
          const c = s.make(...(args as never[]));
          for (const row of c.steps)
            if (typeof row !== "string")
              expect(
                errorFault(row[3], c.answer),
                `${lesson} ${s.key} ${row[3]}`,
              ).toBeUndefined();
        }
  });
  it("검사는 계산이 없는 까닭, 거꾸로 된 방향, 맞지 않는 <보기> 판단을 잡는다", () => {
    const fix = "끝점을 $-\\dfrac{a}{2}$로 보고";
    expect(
      wrongFault(
        "$a<4$",
        `${fix} $-\\dfrac{a}{2}>-2$를 풀었다.`,
        "$a>-4$",
        false,
      ),
    ).toBeUndefined();
    for (const why of [
      "상수 $a$가 든 항을 이항하면서 부호를 바꾸지 않았다.",
      `${fix} $-\\dfrac{a}{2}<-2$를 풀었다.`,
      "답을 $a<4$로 적었다.",
    ])
      expect(wrongFault("$a<4$", why, "$a>-4$", false), why).toBeDefined();
    expect(
      wrongFault(
        "$-1$",
        "$a=-4$, $b=3$로 구해 $a+b=-4+3=-1$을 골랐다.",
        "$7$",
        false,
      ),
    ).toBeUndefined();
    expect(
      wrongFault(
        "$-1$",
        "$a=-4$, $b=3$로 구해 $a+b=-4+2=-2$를 골랐다.",
        "$7$",
        false,
      ),
    ).toBeDefined();
    expect(
      wrongFault("$a\\le 3$", "끝점을 다르게 보았다.", "$a<3$", false),
    ).toBeDefined();
    expect(
      wrongFault(
        "$a\\le 3$",
        "끝점이 같을 때의 등호를 거꾸로 따졌다.",
        "$a<3$",
        false,
      ),
    ).toBeUndefined();
    expect(
      wrongFault("ㄱ, ㄴ", "ㄴ을 옳다고 보았다.", "ㄱ", true),
    ).toBeUndefined();
    expect(
      wrongFault("ㄱ, ㄴ", "ㄷ을 옳다고 보았다.", "ㄱ", true),
    ).toBeDefined();
    expect(errorFault("$x>3$으로 답했다.", "$x>3$")).toBeDefined();
    expect(errorFault("$x<3$으로 답했다.", "$x>3$")).toBeUndefined();
  });
});

describe("부등식의 검산", () => {
  it("이항하지 않고 나누는 점과 사이의 점에서 참인지를 보아 해를 모은다", () => {
    const cases: [string[], string][] = [
      [["3x-2\\le 5x+4"], "$x\\ge -3$"],
      [["2x+1<4x+5<3x+9"], "$-2<x<4$"],
      [["x-1<2x", "3x\\le x+8"], "$-1<x\\le 4$"],
      [["x+1>x"], "모든 실수"],
      [["x+1<x"], "해는 없다"],
      [["x\\ge 3", "x\\le 3"], "$x=3$"],
      [["|2x-1|<5"], "$-2<x<3$"],
      [["|x-1|+|x-3|\\le 2"], "$1\\le x\\le 3$"],
      [["|x|+|x-2|>4"], "$x<-1$ 또는 $x>3$"],
      [["||x-1|-3|\\le 2"], "$-4\\le x\\le 0$ 또는 $2\\le x\\le 6$"],
      [["x^2-2x-3<0"], "$-1<x<3$"],
      [["x^2-2x-1\\ge 0"], "$x\\le 1-\\sqrt{2}$ 또는 $x\\ge 1+\\sqrt{2}$"],
      [["x^2-4x+4>0"], "$x\\ne 2$인 모든 실수"],
      [["x^2-4x+4\\le 0"], "$x=2$"],
      [["x^2+x+1<0"], "해는 없다"],
    ];
    for (const [texts, answer] of cases) {
      const r = solve(texts);
      expect(answerKey(writeRegion(r)), texts.join()).toBe(answerKey(answer));
    }
    expect(integers(solve(["|x-4|<3"]))).toEqual([2, 3, 4, 5, 6]);
    expect(() => integers(solve(["x>1"]))).toThrow("끝없이");
    // 문자를 넣어 푼다.
    expect(answerKey(writeRegion(solve(["ax+3>2x-5"], { a: 4 })))).toBe(
      answerKey("$x>-4$"),
    );
  });
  it("저작 쪽의 해와 검산 쪽의 해가 같은 글이 된다", () => {
    expect(regionT(linear(-2, "<", 6))).toBe("$x>-3$");
    expect(regionT(linear(0, "<", 6))).toBe("모든 실수");
    expect(regionT(linear(0, ">", 6))).toBe("해는 없다");
    expect(regionT(linear(4, "\\ge", F(6)))).toBe("$x\\ge \\dfrac{3}{2}$");
    expect(regionT(meet(single(">", -1), single("\\le", 4)))).toBe(
      "$-1<x\\le 4$",
    );
    expect(regionT(meet(single(">", 4), single("\\le", 4)))).toBe("해는 없다");
    expect(regionT(join(single("<", 2), single(">", 2)))).toBe(
      "$x\\ne 2$인 모든 실수",
    );
    expect(regionT(join(single("<", 2), single("\\ge", 2)))).toBe("모든 실수");
  });
});

describe("수직선 그림", () => {
  const two = () =>
    numberLine({
      spans: [
        { from: -2, to: 3, fromIn: true },
        { from: 1, fromIn: false },
      ],
    });
  it("높이마다의 해와 적힌 수를 읽고, 다르면 알린다", () => {
    const g = readGraph(two());
    expect(g.x).toEqual([-2, 1, 3]);
    expect(g.spans).toEqual([
      { from: -2, to: 3, fromIn: true, toIn: false },
      { from: 1, fromIn: false, toIn: false },
    ]);
    const want = { spans: g.spans, x: g.x };
    expect(graphFaults(two(), want)).toEqual([]);
    expect(graphFaults(two(), { ...want, x: [-2, 3] }).length).toBeGreaterThan(
      0,
    );
    expect(
      graphFaults(two(), {
        ...want,
        spans: [{ ...g.spans![0], toIn: true }, g.spans![1]],
      }).length,
    ).toBeGreaterThan(0);
    // 그림을 하나라도 바꾸면 읽을 수 없거나 해가 달라진다.
    for (const [name, spec] of changedFigures(two()).slice(1))
      expect(() => {
        const faults = graphFaults(spec, want);
        if (faults.length) throw Error(faults[0]);
      }, name).toThrow();
    const left = readGraph(numberLine({ spans: [{ to: 4, toIn: true }] }));
    expect(left.spans).toEqual([{ to: 4, fromIn: false, toIn: true }]);
    expect(regionOf(left.spans!)).toHaveLength(1);
    expect(spansOf(solve(["x\\le 4"]))).toEqual(left.spans);
  });
  it("수가 붙거나 한 점에 찬 점과 빈 점이 겹치면 그리지 않는다", () => {
    expect(() =>
      numberLine({ spans: [{ to: 1, toIn: true }, { from: 1 }] }),
    ).toThrow("찬 점과 빈 점");
    expect(() =>
      numberLine({ spans: [{ from: -30, to: -29 }, { from: 40 }] }),
    ).toThrow("붙어");
  });
  it("그린 그림의 선, 점, 수를 다시 읽는다", async () => {
    const spec = two();
    const made = await renderFigureSpec(spec as never, { strict: true });
    if (!made.ok) throw new Error(made.error);
    expect(svgFaults(spec, made.svg)).toEqual([]);
    for (const other of [
      made.svg.replace(/<circle\b[^>]*>/, ""),
      made.svg.replace(/(<circle\b[^>]*) fill="#fff"/, '$1 fill="#111"'),
      made.svg.replace(/<line\b[^>]*>/, ""),
    ])
      expect(svgFaults(spec, other).length).toBeGreaterThan(0);
    void E;
  });
});
