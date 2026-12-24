// @vitest-environment node
/** 삼차방정식의 근의 조건 · 근과 계수의 관계 차시(HC10216, HC10217)의 지면 흠, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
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
import { overlapKey } from "@/lib/examStudy/families/high/common1/cuberoots/overlap";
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
import { lessonSolutionHeights } from "../helpers/highSolutionHeights";

const codes = cubeRootLessons.map((l) => l.lesson);
/** 서른 유형을 다 만든 차시. 저작 중인 차시는 칸마다 둘을 넘지 않는지만 본다. */
const COMPLETE: readonly string[] = ["HC10216", "HC10217"];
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
  it("근의 조건 차시의 객관식 정답 자리가 다섯 자리에 고르다(각 8~12)", () => {
    const mc = families.filter(
      (g) => g.high.lesson === "HC10216" && g.formats[0] === "객관식",
    );
    const places = mc.flatMap((f) => itemsOf(f).map((i) => i.answer));
    expect(places.length).toBe(50);
    for (const p of ["①", "②", "③", "④", "⑤"]) {
      const c = places.filter((q) => q === p).length;
      expect(c, `${p} ${c}`).toBeGreaterThanOrEqual(8);
      expect(c, `${p} ${c}`).toBeLessThanOrEqual(12);
    }
  });
  it("겹침 열쇠는 배수 · 부호 · 평행이동만 다른 문항을 잡는다", () => {
    const spec = (key: string) =>
      cubeRootLessons.flatMap((l) => l.specs).find((s) => s.key === key)!;
    const keyOf = (key: string, ...a: unknown[]) => {
      const s = spec(key);
      const m = s.make(...a);
      return overlapKey(s.prompt, m.slots, m.answer);
    };
    const same = (key: string, ...args: unknown[][]) => {
      const ks = args.map((a) => keyOf(key, ...a));
      expect(ks[0], key).not.toBeNull();
      for (const k of ks)
        expect(k, `${key} ${JSON.stringify(args)}`).toBe(ks[0]);
    };
    // 첫 검토가 찾은 쌍(옛 수)
    same("sum-of-k-for-double-root-with-two-fixed-roots", [-6, -2], [-3, -1]);
    same(
      "sum-of-k-for-exactly-two-distinct-real-roots-with-k-in-linear-term",
      [2, 4, 3],
      [3, 6, 4],
    );
    same(
      "all-k-for-double-root-when-linear-root-is-the-constant",
      [1, 1],
      [3, 3],
      [2, 2],
    );
    same(
      "sum-of-k-when-some-two-roots-differ-by-given-number",
      [2, 6, 4],
      [5, 1, 4],
      [-2, 4, 6],
    );
    same(
      "sum-of-k-when-some-two-roots-differ-by-given-number",
      [-1, 2, 6],
      [3, 1, 4],
    );
    expect(
      keyOf("sum-of-k-when-some-two-roots-differ-by-given-number", 2, 6, 4),
    ).not.toBe(
      keyOf("sum-of-k-when-some-two-roots-differ-by-given-number", -1, 2, 6),
    );
    same(
      "sum-of-k-for-three-elements-in-union-of-real-roots-of-two-cubics",
      [1, 7, 4, 1],
      [-5, 1, -2, 2],
    );
    // 새로 지은 세 유형의 옛 꼴
    const least = `삼차방정식 $@=0$의 서로 다른 실근이 한 개뿐이도록 하는 실수 $k$의 최솟값을 구하시오.`;
    const tri = (a: number) =>
      kpoly(
        kexpand(a, [
          [1, 0],
          [-2 * a, 0],
          [0, 1],
        ]),
      );
    expect(overlapKey(least, [tri(1)], "$1$")).not.toBeNull();
    expect(overlapKey(least, [tri(1)], "$1$")).toBe(
      overlapKey(least, [tri(-3)], "$9$"),
    );
    const equal = `삼차방정식 $@=0$의 이웃한 두 근의 차가 같다. 상수 $k$의 값을 구하시오.`;
    expect(overlapKey(equal, ["(x-1)(x^2-8x+k)"], "$7$")).toBe(
      overlapKey(equal, ["(x+2)(x^2-8x+k)"], "$-16$"),
    );
    const fewer = `실수 $a$에 대하여 삼차방정식 $@=0$의 서로 다른 실근의 개수가 $2$가 되도록 하는 실수 $k$의 개수를 $f(a)$라 할 때`;
    const fa = (p: number) =>
      [-2 * p, -p, 0]
        .map((a, i) => `$a=${a}$일 때 $f(a)=${[2, 1, 2][i]}$`)
        .join(", ");
    expect(overlapKey(fewer, ["(x-k)(x^2-6x-ak)"], fa(3))).not.toBeNull();
    expect(overlapKey(fewer, ["(x-k)(x^2-6x-ak)"], fa(3))).toBe(
      overlapKey(fewer, ["(x-k)(x^2-2x-ak)"], fa(1)),
    );
    // 실근의 합을 묻는 문항은 배수만 다른 것을 잡고, 평행이동한 것은 답의 짜임이 달라 따로 본다
    same(
      "sum-of-all-values-of-the-sum-of-distinct-real-roots",
      [-1, 2, 3],
      [-2, 4, 3],
    );
    expect(
      keyOf("sum-of-all-values-of-the-sum-of-distinct-real-roots", -1, 2, 3),
    ).not.toBe(
      keyOf("sum-of-all-values-of-the-sum-of-distinct-real-roots", 1, 4, 4),
    );
    // k가 자연수인 셈은 평행이동하면 다른 문항이다
    const count = `삼차방정식 $@=0$이 서로 다른 세 실근을 갖도록 하는 자연수 $k$의 개수는?`;
    expect(overlapKey(count, ["(x-1)(x^2-6x+k)"], "$7$")).not.toBe(
      overlapKey(count, ["(x-3)(x^2-10x+k)"], "$23$"),
    );
  });
  it("근의 조건 차시의 150문항에는 겹침 열쇠가 같은 문항이 한 유형 안에 없다", () => {
    const { specs } = cubeRootLessons.find((l) => l.lesson === "HC10216")!;
    let none = 0;
    for (const s of specs) {
      const keys = s.args.map((a) => {
        const m = s.make(...a);
        return overlapKey(s.prompt, m.slots, m.answer);
      });
      none += keys.filter((k) => k === null).length;
      const got = keys.filter((k): k is string => k !== null);
      expect(new Set(got).size, `${s.key}\n${got.join("\n")}`).toBe(got.length);
    }
    // 열쇠를 못 세우는 것은 두 자연수 m, n 의 순서쌍을 세는 유형 하나다.
    expect(none).toBe(5);
  });
  it("허근의 실수부분에 대한 크기 조건을 거꾸로 읽으면 다섯 문항 모두 답이 달라진다", () => {
    const s = cubeRootLessons
      .flatMap((l) => l.specs)
      .find(
        (t) =>
          t.key ===
          "integer-k-for-one-real-and-two-imaginary-roots-with-k-in-linear-term",
      )!;
    expect(s.args.length).toBe(5);
    for (const a of s.args) {
      const [x, c, sign, t] = a as number[];
      const flipped = [x, c, -sign, t] as typeof a;
      expect(s.make(...flipped).answer, `${a}`).not.toBe(s.make(...a).answer);
    }
  });
  it("핵심 판단을 빼먹고 끝까지 계산한 값이 유형의 다섯 문항 모두 보기에 있다", () => {
    const slips: readonly (readonly [key: string, why: string])[] = [
      [
        "cubic-coefficient-and-quadratic-constant-when-both-roots-are-shared",
        "판별식으로 고르지 않고",
      ],
      [
        "product-of-roots-after-substituting-a-linear-expression",
        "새 방정식의 세 근의 합을",
      ],
    ];
    const specs = cubeRootLessons.flatMap((l) => l.specs);
    for (const [key, why] of slips) {
      const s = specs.find((t) => t.key === key)!;
      expect(s.args.length, key).toBe(5);
      for (const a of s.args) {
        const wrong = s.make(...a).wrong ?? [];
        expect(
          wrong.some(([, w]) => w.includes(why)),
          `${key} ${a}`,
        ).toBe(true);
      }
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

describe("교재 별책", () => {
  // 2026-12-25: 141~145 가운데 넷이 한 쪽을 넘어(최고 327.4mm) 별책 조판이 멈췄다. 운영 조판기로 잰다.
  it("HC10217 150문항의 별책 풀이는 한 항목도 한 쪽(본문에서 «· 계속» 머리를 뺀 높이)을 넘지 않는다", async () => {
    const got = await lessonSolutionHeights("HC10217");
    expect(got.count).toBe(150);
    // 운영 조판과 같은 글꼴(저장소의 본문 글꼴 두 굵기와 KaTeX)이 실린 쪽에서 잰 값이어야 한다.
    expect(got.probeFont).toMatch(/^"?TextbookPretendard"?/);
    expect(got.fonts).toEqual(
      expect.arrayContaining([
        "TextbookPretendard 400",
        "TextbookPretendard 700",
        "KaTeX_Main 400",
        "KaTeX_Math 400",
      ]),
    );
    expect(
      got.over,
      `한도 ${got.limit}mm — ${got.over.map((h) => `${h.no} ${h.mm}mm`).join(", ")}`,
    ).toEqual([]);
    expect(got.error).toBe("");
  }, 600_000);
});
