// @vitest-environment node
/** 부등식 차시(HC10223~)의 검산 도구, 수직선 그림, 유형의 구조와 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import {
  E,
  answerKey,
  n,
  plus,
  put,
  type Sum,
  val,
} from "@/lib/examStudy/families/high/check";
import { key } from "@/lib/examStudy/families/reasoning/high/equivalence";
import { inequalityLessons } from "@/lib/examStudy/families/high/common1/inequalities";
import {
  keyedItems,
  linearAbsVariants,
  overlapPairs,
  sameProblemPairs,
  sameShape,
  shapeOf as problemShape,
  truthOf,
  uselessConditions,
  wrongRangeFaults,
  wrongWayFaults,
  type WrongPlan,
} from "@/lib/examStudy/families/high/common1/inequalities/probe";
import type { HighLessonSpecs } from "@/lib/examStudy/families/high/spec";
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
  chain,
  type Chain,
  grid,
  integers,
  regionOf,
  sameRegion,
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
import { plot } from "@/lib/examStudy/families/high/plot";
import { lessonSolutionHeights } from "../helpers/highSolutionHeights";
import {
  clearX,
  plotX,
} from "@/lib/examStudy/families/high/common1/inequalities/i26";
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
/** 유리수를 분자 · 분모로(분모 2000 까지) */
const fracOf = (v: number): [number, number] => {
  for (let d = 1; d <= 2000; d++)
    if (Math.abs(Math.round(v * d) - v * d) < 1e-9)
      return [Math.round(v * d), d];
  throw Error(`분수로 못 바꿈: ${v}`);
};
const numOf = (v: { n: bigint; d: bigint } | undefined) =>
  v ? Number(v.n) / Number(v.d) : 0;
/**
 * 발문을 x 와 a 를 함께 평행이동해도 같은 열쇠가 되게 적는다(x → x+s, a → a+t).
 * 부등식으로 읽히는 수식은 변마다 다항식(절댓값 안쪽은 따로)으로 읽고, x · a 의 일차 계수가 수인
 * 다항식들의 상수항이 0 이 되도록 s, t 를 골라 옮긴 뒤 적는다. 부등식이 아닌 수식과 말은 그대로 둔다.
 * x · a 가 곱해지거나 두 번 이상 곱해진 항이 있으면 옮기지 않는다(평행이동으로 같은 꼴이 되지 않는다).
 */
const shiftKey = (content: string) => {
  const stem = content.split("\n①")[0];
  const polys: Sum[] = [];
  const shape: string[] = [];
  const rest = stem.replace(/\$([^$]+)\$/g, (whole, math: string) => {
    const pieces = math
      .replace(/\\begin\{cases\}|\\end\{cases\}/g, "")
      .split(/\\\\/)
      .map((p) => p.trim())
      .filter(Boolean);
    const read = pieces.map((p) => {
      try {
        return chain(p);
      } catch {
        return null;
      }
    });
    if (!read.every(Boolean)) return whole;
    for (const c of read as Chain[]) {
      shape.push(c.rels.join(","));
      // 변마다 절댓값의 이름이 A 부터 다시 붙으므로 변마다 다른 이름으로 바꾼 뒤 이웃한 두 변의 차를 쓴다.
      const bases = c.sides.map((s, j) =>
        s.groups.reduce(
          (b, g, i) => put(b, g.name, E("IJKLMNOP"[j * 3 + i])),
          s.base,
        ),
      );
      for (let j = 0; j + 1 < bases.length; j++)
        polys.push(plus(bases[j + 1], bases[j], -1));
      for (const s of c.sides) for (const g of s.groups) polys.push(g.inner);
    }
    return "▢";
  });
  const deg = (k: string) =>
    [...k.split("|")[1]].filter((l) => l === "x" || l === "a").length;
  const flat = polys.every((p) => [...p.keys()].every((k) => deg(k) <= 1));
  const rows = polys
    .map((p) => [numOf(p.get("1|x")), numOf(p.get("1|a")), numOf(p.get("1|"))])
    .filter(([cx, ca]) => cx || ca);
  let [s, t] = [0, 0];
  if (flat && rows.length) {
    const [x1, a1, c1] = rows[0];
    const other = rows.find(([cx, ca]) => Math.abs(x1 * ca - a1 * cx) > 1e-12);
    if (other) {
      const [x2, a2, c2] = other;
      const det = x1 * a2 - a1 * x2;
      [s, t] = [(-c1 * a2 + a1 * c2) / det, (-x1 * c2 + c1 * x2) / det];
    } else {
      const r = x1 * x1 + a1 * a1;
      [s, t] = [(-c1 * x1) / r, (-c1 * a1) / r];
    }
  }
  const move = (p: Sum, letter: string, by: number) =>
    by ? put(p, letter, plus(E(letter), n(...fracOf(by)))) : p;
  return [
    rest.replace(/\s+/g, ""),
    shape.join(";"),
    ...polys.map((p) => key(move(move(p, "x", s), "a", t))),
  ].join(" ‖ ");
};
/** 부분 점수의 조건이 «못했다»로 끝나면 그 앞에 «무엇까지 했으나»가 있어야 한다. */
const bareFail = (partial: string) =>
  /못(했|하였)다/.test(partial) && !/(으나|지만|는데|고서도)/.test(partial);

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
      // HC10226 판별식 유형만은 «판별식의 부호와 답의 짝»이 다르면 된다(총괄 결정 msg_7c99aa0eebc4):
      // 판별식이 0 이고 등호가 있어 모든 실수인 판단과 판별식이 음수여서 모든 실수인 판단은 다르다.
      const discriminant = f.id.includes("0226-discriminant-reason");
      const keyOf = (i: (typeof items)[number]) =>
        discriminant
          ? `${answerKey(i.answer)} ${i.solution.includes("$D=0$이므로") ? "D=0" : "D<0"}`
          : answerKey(i.answer);
      if (f.formats[0] !== "객관식")
        expect(new Set(items.map(keyOf)).size, f.id).toBe(5);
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
  it("x 와 a 를 함께 평행이동해 같아지는 두 문항이 차시 안에 없다", () => {
    // 열쇠가 평행이동을 실제로 지우는지 — 옮긴 쌍은 같고, 기울기가 다른 쌍은 다르다.
    const k = (t: string) => shiftKey(`부등식 $${t}$의 해`);
    expect(k("x+1<4x+7")).toBe(k("x+3<4x+15"));
    expect(k("|x-a|\\le 3")).toBe(k("|x-a+2|\\le 3"));
    expect(k("\\begin{cases}x-a<2\\\\ 2x+a\\ge 1\\end{cases}")).toBe(
      k("\\begin{cases}x-a<1\\\\ 2x+a\\ge 5\\end{cases}"),
    );
    expect(k("x+1<4x+7")).not.toBe(k("x+1<3x+7"));
    expect(k("ax>3")).not.toBe(k("ax>4"));
    const same: string[] = [];
    for (const lesson of codes) {
      const seen = new Map<string, string>();
      for (const f of families.filter((f) => f.high.lesson === lesson))
        itemsOf(f).forEach((item, i) => {
          const at = shiftKey(item.content);
          const was = seen.get(at);
          if (was) same.push(`${was} = ${f.id} #${i + 1}`);
          seen.set(at, `${f.id} #${i + 1}`);
        });
    }
    expect(same).toEqual([]);
  });
  it("HC10226 세 점으로 부호가 갈리는 곱의 유형은 좌우로 뒤집어 옮겨 같아지는 두 문항이 없다", () => {
    // 검토 122·124: f 를 옮기고 위아래로 뒤집으면 곱이 같아져 세 점의 간격 짝만 남는다.
    // 간격의 짝을 뒤집은 것과 견주어 작은 쪽으로 적어 좌우 뒤집기를 지운다.
    const gapKey = (pts: number[]) => {
      const s = [...new Set(pts)].sort((a, b) => a - b);
      const g = s.slice(1).map((v, i) => v - s[i]);
      const r = [...g].reverse();
      return String(g.join() < r.join() ? g : r);
    };
    expect(gapKey([-1, 1, 5])).toBe(gapKey([-3, 1, 3]));
    for (const key of ["0226-difference-times-graph"]) {
      const f = families.find((f) => f.id.includes(key))!;
      // 객관식이라 답은 번호다 — 정답 보기의 글에서 세 점을 읽는다.
      const keys = itemsOf(f).map((i) =>
        gapKey(
          (
            i.content.split(`${i.answer} `)[1].split("\n")[0].match(/-?\d+/g) ??
            []
          ).map(Number),
        ),
      );
      expect(new Set(keys).size, `${f.id} ${keys.join(" | ")}`).toBe(5);
    }
  });
  it("부분 점수의 조건은 «무엇까지 했으나 무엇을 못했다»로 쓴다", () => {
    expect(bareFail("배수 조건을 바르게 정하지 못했다.")).toBe(true);
    expect(bareFail("두 경우의 범위는 각각 구했으나 합치지 못했다.")).toBe(
      false,
    );
    const bare = new Set<string>();
    for (const { high } of families.filter((f) => f.formats[0] === "서술형"))
      for (const args of high.spec.args)
        for (const s of high.spec.make(...args).steps)
          if (typeof s !== "string" && bareFail(s[1]))
            bare.add(`${high.spec.key}: ${s[1]}`);
    expect([...bare]).toEqual([]);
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
  it("객관식 한 유형의 다섯 문항은 정답 자리 ①~⑤를 한 번씩 쓴다", () => {
    // 고침이 끝난 차시부터 지킨다 — 앞 차시는 고치면서 여기에 더한다.
    const placed = [
      "HC10223",
      "HC10224",
      "HC10225",
      "HC10226",
      "HC10230",
      "HC10227",
    ];
    for (const f of families.filter(
      (f) => placed.includes(f.high.lesson) && f.formats[0] === "객관식",
    ))
      expect(
        itemsOf(f)
          .map((i) => i.answer)
          .sort(),
        f.id,
      ).toEqual(["①", "②", "③", "④", "⑤"]);
  });
  it("HC10223 계수가 문자의 제곱 꼴인 유형은 해의 방향 조건을 빼면 a 가 둘이다", () => {
    const lesson = inequalityLessons.find((l) => l.lesson === "HC10223")!;
    const s = lesson.specs.find(
      (x) => x.key === "square-coefficient-given-solution",
    )!;
    const turn = (r: string) =>
      r === "<" ? ">" : r === ">" ? "<" : r === "\\le " ? "\\ge " : "\\le ";
    // 분모 30 의 격자 — 답과 버리는 후보의 분모(2, 3, 5)를 모두 덮는다.
    const pts = grid(-30, 30, 30);
    for (const args of s.args) {
      const [text, sol] = s.make(...(args as never[])).slots.map(String);
      const shown = solve([sol]);
      const turned = solve([sol.replace(/\\ge |\\le |<|>/, turn)]);
      const at = (want: ReturnType<typeof solve>) =>
        pts.filter((v) => sameRegion(solve([text], { a: v }), want)).length;
      // 방향까지 맞는 a 는 하나, 끝점만 맞는 a 는 모두 둘
      expect(at(shown), text).toBe(1);
      expect(at(shown) + at(turned), text).toBe(2);
    }
  });
  it("HC10224 조건을 지워도 답이 남거나 보기의 범위가 한 점 · 빈 범위인 수는 만들지 않는다", () => {
    const lesson = inequalityLessons.find((l) => l.lesson === "HC10224")!;
    const spec = (key: string) => lesson.specs.find((x) => x.key === key)!;
    // 차 조건을 지워도 답이 그대로이던 옛 수(89939afeb 의 122 · 125)
    for (const args of [
      [800, 1500, 24, 30500, 33000, 3, 16, false],
      [400, 900, 25, 19400, 21200, 4, 20, true],
    ])
      expect(() =>
        spec("budget-ratio-purchase").make(...(args as never[])),
      ).toThrow("지워도");
    // 처음 소금을 빠뜨린 보기가 한 점 · 빈 범위이던 옛 수(63 · 64)
    for (const args of [
      [4, 200, 10, 6, 8, 500],
      [5, 300, 15, 7, 10, 550],
    ])
      expect(() =>
        spec("mixture-concentration-range").make(...(args as never[])),
      ).toThrow("왼쪽 끝");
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
  it("HC10225 해의 길이로 k 를 정하는 유형의 «대칭» 오답은 적힌 쪽 끝까지의 거리를 두 배로 하면 그 보기가 나온다", () => {
    const s = inequalityLessons
      .find((l) => l.lesson === "HC10225")!
      .specs.find((x) => x.key === "weighted-abs-length-k")!;
    /** 좌변 w|x-p|+|x-q| 의 값. 인쇄된 글에서 읽는다. */
    const valueAt = (text: string, x: number) =>
      [...text.matchAll(/(\d*)\|x([+-]\d+)?\|/g)].reduce(
        (sum, [, w, c]) => sum + (w ? +w : 1) * Math.abs(x + (c ? +c : 0)),
        0,
      );
    const num = (s: Sum) => {
      const r = val(s);
      return Number(r.n) / Number(r.d);
    };
    const at = (tex: string, letter: string, v: number | Sum) =>
      num(put(E(tex), letter, v));
    let seen = 0;
    for (const args of s.args) {
      const c = s.make(...(args as never[]));
      const [text, L] = c.slots.map(String);
      for (const [v, why] of c.wrong ?? []) {
        if (!why.includes("대칭이라고 보아")) continue;
        seen++;
        const m = why.match(
          /\$x=(-?\d+)\$에 대하여 .*?(왼쪽|오른쪽) 끝까지의 거리 \$([^$]+)\$의 \$2\$배를 해의 길이로 보고 \$([^$]+)=(\d+)\$에서 \$k=(-?\d+)\$/,
        );
        expect(m, why).not.toBeNull();
        const [, p, side, dist, twice, len, k] = m!;
        expect(+len, why).toBe(+L);
        expect(String(v).replace(/\$/g, ""), why).toBe(k);
        expect(at(twice, "k", +k), why).toBeCloseTo(+L, 9);
        expect(at(dist, "k", +k) * 2, why).toBeCloseTo(+L, 9);
        // 적힌 거리만큼 그 쪽으로 간 점에서, 적힌 범위의 식(없으면 좌변)의 값이 k 이다.
        const x = plus(
          n(+p),
          put(E(dist), "k", +k),
          side === "오른쪽" ? 1 : -1,
        );
        const piece = why.match(/범위의 식 \$([^$=]+)=k\$/)?.[1];
        expect(
          piece ? at(piece, "x", x) : valueAt(text, num(x)),
          why,
        ).toBeCloseTo(+k, 9);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(5);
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

describe("HC10230 검토(2026-12-24)에서 넣은 차시 전체의 검사 — 그 뒤의 차시에도 처음부터 쓴다", () => {
  // 공개한 차시(HC10223~HC10226)의 글은 바꾸지 않으므로 이 검사 셋은 그 뒤의 차시에만 건다.
  const guarded = ["HC10230", "HC10227"];
  const lessons = inequalityLessons.filter((l) => guarded.includes(l.lesson));
  it("검사할 차시가 등록돼 있다", () => {
    expect(lessons.map((l) => l.lesson)).toContain("HC10230");
  });
  it("발문의 부등식을 하나씩 늘 참인 부등식으로 바꾸면 답이 달라진다", () => {
    for (const l of lessons) expect(uselessConditions(l)).toEqual([]);
  });
  it("같은 유형 안에서 답에 쓰이는 끝값을 평행이동 · 배수로 맞춘 열쇠가 겹치는 두 문항이 없다", () => {
    for (const l of lessons) expect(overlapPairs(l)).toEqual([]);
  });
  it("까닭에 적힌 a 의 부등식을 적힌 대로 풀면 그 보기의 범위 · 개수가 나온다", () => {
    for (const l of lessons) expect(wrongRangeFaults(l)).toEqual([]);
  });
  it("검사 셋은 빼도 되는 부등식, 옮기기만 한 문항, 보기와 다른 까닭을 잡는다", () => {
    const fake = (
      rows: [string[], string, [string, string][]][],
    ): HighLessonSpecs =>
      ({
        lesson: "TEST",
        specs: [
          {
            key: "fake",
            args: rows.map((_, i) => [i]),
            make: (i: number) => ({
              branch: "",
              slots: rows[i][0],
              answer: rows[i][1],
              steps: [],
              wrong: rows[i][2],
            }),
            check: (slots: readonly string[]) =>
              ({
                answer: n(
                  integers(solve(slots.filter((t) => /<|>|\\le|\\ge/.test(t))))
                    .length,
                ),
                facts: [],
              }) as never,
          },
        ],
      }) as unknown as HighLessonSpecs;
    const L = fake([
      [["x^2-9<0", "x^2-1\\le 0"], "$3$", []],
      // 끝값 -1, 1, 3, 5 를 x ↦ 2x+4 로 옮기면 2, 6, 10, 14 가 된다.
      [["x^2-4x-5\\le 0", "x^2-4x+3>0"], "$-1\\le x<1$ 또는 $3<x\\le 5$", []],
      [
        ["x^2-16x+28\\le 0", "x^2-16x+60>0"],
        "$2\\le x<6$ 또는 $10<x\\le 14$",
        [],
      ],
      [["x^2-1<0"], "$1$", [["$-1<a\\le 3$", "$a>-1$, $a\\le 2$로 보았다."]]],
      // 고정된 근 3 · 정수 4개 · 답 -1<a≤0 을 왼쪽으로 3 옮기면 고정된 근 0 · 정수 4개 · 답 -4<a≤-3 이다.
      // 첫째 부등식의 왼쪽 끝(옮기면 -5 와 -4)은 답에 쓰이지 않으므로 갈리지 않는다(HC10230 검토 121 · 124).
      [["x^2-3x-10\\le 0", "x^2-(a+3)x+3a\\le 0", "4"], "$-1<a\\le 0$", []],
      [["x^2+2x-8\\le 0", "x^2-ax\\le 0", "4"], "$-4<a\\le -3$", []],
      // 정수인 해의 합: 고정된 근 3 · 길이 3 · 0+1+2+3=6 을 왼쪽으로 4 옮기면 고정된 근 -1 · -4-3-2-1=-10 이다.
      // 더한 정수가 넷이라 답은 4×(-4) 만큼 바뀐다(HC10230 공개 전 확인 91 · 94).
      [["x^2-x-20\\le 0", "x^2-(a+3)x+3a\\le 0", "3"], "$6$", []],
      [["-x^2-5x+6\\ge 0", "x^2-(a-1)x-a\\le 0", "3"], "$-10$", []],
    ]);
    expect(uselessConditions(L).join("\n")).toContain("x^2-9<0 를 빼도");
    expect(overlapPairs(L).join("\n")).toContain("fake #2 ~ fake #3");
    expect(overlapPairs(L).join("\n")).toContain("fake #5 ~ fake #6");
    expect(overlapPairs(L).join("\n")).toContain("fake #7 ~ fake #8");
    expect(wrongRangeFaults(L).join("\n")).toContain("$-1<a\\le 3$");
  });
});

describe("HC10227 검토(2026-12-24) — 같은 문제의 열쇠와 유형마다의 틀린 풀이", () => {
  const l = inequalityLessons.find((x) => x.lesson === "HC10227")!;
  /** 문항의 자리를 채운 발문 · 답(저작 차례의 번호는 1부터) */
  const itemsOf = (key: string) => {
    const s = l.specs.find((x) => x.key === key)!;
    return s.args.map((args) => {
      const c = s.make(...(args as never[]));
      const tpl =
        typeof s.prompt === "string" ? s.prompt : s.prompt[c.form ?? 0];
      const slots = c.slots.map(String);
      return {
        prompt: tpl.split("@").reduce((o, p, j) => o + slots[j - 1] + p),
        answer: c.answer,
      };
    });
  };
  const nums = (t: string) => (t.match(/-?\d+/g) ?? []).map(Number);
  // 계수를 묻는 유형은 답의 계수를 넣으면 다른 유형의 부등식과 같아진다 — 거꾸로 묻는 문제라 같은 문제로 치지 않되
  // 늘지 않게 묶어 둔다(어느 한쪽이 공개 판에서 통과로 굳은 문항이다).
  const COEF_PAIRS = [
    "HC10227 abs-letter-solution #3 ~ abs-letter-coefficients #2",
    "HC10227 abs-letter-solution #1 ~ abs-letter-coefficients #3",
    "HC10227 abs-quad-outer-solution #2 ~ abs-band-coefficients #1",
    "HC10227 abs-quad-band-reason #4 ~ abs-band-coefficients #2",
    "HC10227 abs-square-band-count #1 ~ abs-band-coefficients #3",
    "HC10227 abs-quad-outer-solution #5 ~ abs-band-coefficients #4",
    "HC10227 abs-quad-band-reason #3 ~ abs-band-coefficients #5",
    "HC10227 abs-inner-split-reason #4 ~ abs-split-coefficients #1",
    "HC10227 abs-quad-vs-linear-reason #1 ~ abs-vs-linear-coefficients-reason #1",
    "HC10227 abs-ge-linear-reason #4 ~ abs-vs-linear-coefficients-reason #3",
    // |이차식|과 |일차식|을 일차식과 한데 견주자 드러난 짝(2026-12-24 재검토): |x^2+2x-9|≥|3x+3| 의 x 에 x-1 을 넣으면
    // |x^2-10|≥|3x| 이고, 계수 유형의 둘째(해 2≤x≤5)는 a=10, b=3 에서 |x^2-10|≤3x 이다.
    "HC10227 abs-vs-abs-product #4 ~ abs-vs-linear-coefficients-reason #2",
  ];
  it("옮기기 · 뒤집기 · 배율 · 부호만 다르거나 부등호의 방향 · 등호만 다른 두 문항이 차시 안에 없다", () => {
    const pairs = sameProblemPairs(l);
    expect(pairs.filter((p) => !p.coef).map((p) => p.pair)).toEqual([]);
    expect(
      pairs
        .filter((p) => p.coef)
        .map((p) => p.pair)
        .sort(),
    ).toEqual([...COEF_PAIRS].sort());
  });
  it("열쇠를 못 짓는 것은 x 의 범위가 문자에 달린 다섯 유형뿐이다", () => {
    const missed = keyedItems(l).missed.map((m) => m.replace(/ #\d+$/, ""));
    expect([...new Set(missed)].sort()).toEqual([
      "abs-letter-param-count-reason",
      "gauss-length-letter-reason",
      "gauss-root-letter-range",
      "gauss-symmetric-length",
      "gauss-window-letter",
    ]);
    expect(missed).toHaveLength(25);
  });
  it("열쇠는 옮기고 뒤집은 쌍과 x^2 을 옮긴 띠를 같은 문제로 본다", () => {
    // 검토에서 걸러 낸 실제 쌍 — 넓이 문항의 띠와 |x^2-26|<10, 그래프 문항 둘
    expect(
      sameShape(
        problemShape("|x^2-26|<10")!,
        problemShape("|x^2-2x-25|\\le 10")!,
      ),
    ).toBe(true);
    expect(
      sameShape(
        problemShape("|(-x^2+3x+10)|<(-x^2+3x+10)-4x+4")!,
        problemShape("|(-x^2+x+12)|-(-x^2+x+12)\\le 4x-4")!,
      ),
    ).toBe(true);
    expect(
      sameShape(
        problemShape("|x^2-26|<10")!,
        problemShape("|x^2-x-24|\\le 18")!,
      ),
    ).toBe(false);
  });
  it("|이차식|과 (수)×|일차식|의 부등식은 일차식의 절댓값을 벗긴 꼴로도 견준다", () => {
    // 검토에서 걸러 낸 실제 쌍 — 옛 126(|x^2-x-4|≤|3x-4|)과 114, 53 과 옛 58
    const meets = (a: string, b: string) =>
      linearAbsVariants(a).some((v) =>
        sameShape(problemShape(v)!, problemShape(b)!),
      );
    expect(meets("|x^2-x-4|\\le |3x-4|", "|x^2-x-4|\\ge 3x+1")).toBe(true);
    expect(meets("|x^2-5x|\\le 2|x|", "|x^2-x-6|\\le 2x+4")).toBe(true);
    expect(linearAbsVariants("|x^2-5x|\\le 2|x|")).toEqual([
      "|x^2-5x|\\le2(x)",
      "|x^2-5x|\\le-2(x)",
    ]);
    // 절댓값 안에 절댓값이 있거나 다른 변이 상수 · 이차식이면 견주지 않는다.
    expect(linearAbsVariants("|x^2-5|x||<6")).toEqual([]);
    expect(linearAbsVariants("|x^2-4|<3x")).toEqual([]);
    expect(linearAbsVariants("x^2+5|x+1|-19\\le 0")).toEqual([]);
  });
  /** (f-g)(f+g) 의 부호를 두 인수의 부호로 가른 두 경우(T_VS_ABS 의 자리 s = [f 의 x^2 뒤, 부등호, g]) */
  const productCases = (s: readonly string[]) => {
    const rel = s[1].trim();
    const [P, Q] = [`x^2${s[0]}-(${s[2]})`, `x^2${s[0]}+(${s[2]})`];
    const up = rel === ">" || rel === "\\ge";
    const eq = rel === "\\le" || rel === "\\ge";
    const [pos, neg] = eq ? ["\\ge ", "\\le "] : [">", "<"];
    const cases = up
      ? [
          [pos, pos],
          [neg, neg],
        ]
      : [
          [neg, pos],
          [pos, neg],
        ];
    return cases.map(([a, b]) => {
      const [tp, tq] = [truthOf(`${P}${a}0`), truthOf(`${Q}${b}0`)];
      return (x: number) => tp(x) && tq(x);
    });
  };
  // 유형마다 그 유형의 핵심 오류 방식. 번호는 저작 차례(1부터)이다.
  const PLANS: Record<string, WrongPlan> = {
    "abs-letter-solution": { ask: "region", ways: ["drop", "keepPos"] },
    // 셋째(검토 6번)는 통과로 굳은 문항이다 — 절댓값을 그냥 벗겨도 보기 하나와 같아지지만 그대로 둔다.
    "abs-quad-outer-solution": { ask: "region", ways: ["drop"], except: [3] },
    "abs-square-band-count": { ask: "count", ways: ["drop"] },
    "abs-self-sign-count": { ask: "count", ways: ["drop"] },
    "abs-inner-split-reason": {
      ask: "region",
      ways: ["merge", "keepPos", "drop"],
    },
    "abs-quad-band-reason": { ask: "region", ways: ["drop", "merge"] },
    "x-abs-shift-solution": { ask: "region", ways: ["merge", "keepPos"] },
    "gauss-quadratic-solution": { ask: "region", ways: ["gaussAsX"] },
    "abs-shift-substitution-count": { ask: "count", ways: ["keepPos", "drop"] },
    "abs-quad-vs-linear-reason": { ask: "region", ways: ["drop", "merge"] },
    "abs-common-factor-reason": {
      ask: "region",
      ways: ["drop"],
      custom: [
        {
          name: "x=0 을 따로 보지 않음",
          truth: (s) =>
            truthOf(`|x${s[0].length === 1 ? `${s[0]}1` : s[0]}|${s[1]}`),
        },
      ],
    },
    "graph-abs-vs-shift": { ask: "region", ways: ["minusAll", "drop"] },
    "gauss-abs-letter": {
      ask: (form) => ({
        ends: [
          (e: readonly number[]) => e[0] * e[1],
          (e: readonly number[]) => e[1] * e[3],
          (e: readonly number[]) => e[0] * e[2],
          (e: readonly number[]) => e[1] + e[3],
          (e: readonly number[]) => e[2] * e[3],
        ][form],
      }),
      ways: ["gaussAsX"],
    },
    "root-of-square-split-reason": {
      ask: "region",
      ways: ["merge", "drop", "loosePos", "looseNeg", "keepPos"],
    },
    "square-plus-abs-square-reason": {
      ask: "region",
      ways: [
        "merge",
        "drop",
        "minusAll",
        "loosePos",
        "looseNeg",
        "keepPos",
        "keepNeg",
      ],
    },
    // 곱의 부호를 두 인수의 부호로 가를 때 한 경우를 빠뜨려도 정수의 개수가 같으면 안 된다(2026-12-24 재검토 127 · 129).
    "abs-vs-abs-product": {
      ask: "count",
      ways: ["drop"],
      custom: [0, 1].map((i) => ({
        name: `곱의 부호의 ${i ? "둘째" : "첫째"} 경우만 봄`,
        truth: (s: readonly string[]) => productCases(s)[i],
      })),
    },
    "area-tolerance-sum": { ask: "sum", ways: ["dropOuter"] },
    "abs-ge-linear-reason": { ask: "region", ways: ["drop"] },
    "abs-sum-equality": { ask: "count", ways: ["drop"] },
    "nested-abs-band": { ask: "count", ways: ["dropOuter", "keepPos"] },
    "graph-abs-plus-f-sum": {
      ask: "sum",
      ways: ["keepPos", "merge", "minusAll", "drop"],
    },
  };
  it("유형마다 핵심 오류 방식으로 다시 풀면 묻는 것이 정답과 다르다", () => {
    expect(wrongWayFaults(l, PLANS)).toEqual([]);
  });
  it("통과로 굳힌 문항을 빼지 않으면 그 문항을 짚는다", () => {
    const strict = { ...PLANS["abs-quad-outer-solution"], except: [] };
    expect(
      wrongWayFaults(l, { "abs-quad-outer-solution": strict }).join("\n"),
    ).toContain("abs-quad-outer-solution #3 drop");
  });
  it("곱의 부호의 한 경우만 본 풀이는 고치기 전의 127 · 129 를 짚는다", () => {
    // 127 은 두 인수가 모두 음수인 0<x<1, 129 는 3<x<4 를 빠뜨려도 정수의 개수가 그대로였다.
    const s = l.specs.find((x) => x.key === "abs-vs-abs-product")!;
    const old = {
      ...l,
      specs: [
        {
          ...s,
          args: [
            [[-6, 1], [0, 3], ">", 4],
            [[-4, 3], [-1, 4], "<", 0],
          ],
        },
      ],
    } as unknown as HighLessonSpecs;
    const plan = { "abs-vs-abs-product": PLANS["abs-vs-abs-product"] };
    expect(wrongWayFaults(old, plan)).toEqual([
      "HC10227 abs-vs-abs-product #1 곱의 부호의 첫째 경우만 봄: |x^2+x-3|>|4x-3|",
      "HC10227 abs-vs-abs-product #2 곱의 부호의 둘째 경우만 봄: |x^2-x-8|<|2x-4|",
    ]);
  });
  it("계수 · 문자 유형도 핵심 오류 방식으로는 정답이 나오지 않는다", () => {
    // x^2+a|x-c|+b<0 의 해 α<x<β 에서 a+b: 절댓값을 그냥 벗기면 x^2+ax+(b-ac)=(x-α)(x-β) 이다.
    // 끝값이 c 에서 1 떨어져 있으면 그 끝값 하나만 넣어도 a+b 가 나온다.
    for (const it of itemsOf("abs-split-coefficients")) {
      const c = -nums(/\|x([+-]\d+)\|/.exec(it.prompt)![1])[0];
      const [al, be] = nums(/\$(-?\d+)<x<(-?\d+)\$/.exec(it.prompt)![0]);
      const [ans] = nums(it.answer);
      const a = -(al + be);
      expect(a + al * be + a * c, it.prompt).not.toBe(ans);
      expect([Math.abs(al - c), Math.abs(be - c)], it.prompt).not.toContain(1);
    }
    // 문자를 정수로만 보거나 [x]를 x로 읽으면 a 는 값 하나이거나 없다 — 답은 길이가 있는 범위여야 한다.
    for (const key of ["gauss-root-letter-range", "gauss-window-letter"])
      for (const it of itemsOf(key)) {
        const [lo, hi] = nums(it.answer);
        expect(it.answer, it.prompt).toMatch(/a/);
        expect(hi - lo, it.prompt).toBeGreaterThan(0);
      }
    // 정수 t 의 개수를 그대로 x 의 개수로 보면 a 의 범위가 달라진다.
    for (const it of itemsOf("abs-letter-param-count-reason")) {
      const p = Number(/\|x\|-(\d+)\)/.exec(it.prompt)![1]);
      const N = Number(/개수가 \$(\d+)\$/.exec(it.prompt)![1]);
      const fits = (count: (a: number) => number) =>
        Array.from({ length: 161 }, (_, i) => (i - 80) / 4)
          .filter((a) => count(a) === N)
          .join(",");
      const inX = (a: number) =>
        Array.from({ length: 81 }, (_, i) => i - 40).filter(
          (x) => (Math.abs(x) - p) * (Math.abs(x) - a) < 0,
        ).length;
      const inT = (a: number) =>
        Array.from({ length: 41 }, (_, t) => t).filter(
          (t) => (t - p) * (t - a) < 0,
        ).length;
      expect(fits(inX), it.prompt).not.toBe("");
      expect(fits(inT), it.prompt).not.toBe(fits(inX));
    }
    // 절댓값을 그냥 벗기거나 a>0 인 경우만 보면 계수의 쌍이 하나만 나온다 — 답은 두 쌍이다.
    for (const it of itemsOf("abs-vs-linear-coefficients-reason"))
      expect(it.answer.split("또는"), it.prompt).toHaveLength(2);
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

describe("HC10226 좌표평면 그림의 이름표", () => {
  const frame = {
    version: "graph-1" as const,
    width: 320,
    height: 280,
    xRange: [-5, 5],
    yRange: [-5, 5],
  };
  it("x축의 수가 다른 점의 점선에 더 가까우면 그리지 않는다", () => {
    const at = (dx: number) => ({
      ...frame,
      segments: [{ from: [1.5, 0], to: [1.5, 3], dashed: true }],
      labels: [
        { at: [1, 0], text: "$1$", dx, dy: 20, size: 17, anchor: "middle" },
      ],
    });
    // 1 의 발은 px 182.4, 1.5 의 점선은 px 193.6 이다. 11 만큼 옮기면 1.5 쪽에 붙는다.
    expect(() => clearX(at(11))).toThrow("더 가깝습니다");
    expect(() => clearX(at(0))).not.toThrow();
  });
  it("그래프의 이름이 곡선에 닿으면 그리지 않는다", () => {
    const named = (at: number[], dy: number) => ({
      ...frame,
      curves: [{ coefficients: [1, 0, -4], domain: [-3, 3] }],
      labels: [{ at, text: "$y=f(x)$", dx: 0, dy, size: 17, anchor: "middle" }],
    });
    // 곡선의 오른쪽 끝 (3, 5) 바로 위에 놓으면 괄호의 아래가 곡선 끝에 닿는다.
    expect(() => clearX(named([3, 5], -2))).toThrow("닿아 보입니다");
    expect(() => clearX(named([-4, -4], 0))).not.toThrow();
  });
  it("심화중 94번(검토 차례)의 그림은 처음 틀에서 이름이 곡선에 닿고, 틀을 넓혀 떼어 놓는다", () => {
    const p = {
      curves: [{ c: [1, 3, -4], name: "y=f(x)" }],
      x: [-4, 1],
      y: [-4],
    };
    expect(() => clearX(plot(p))).toThrow("닿아 보입니다");
    expect(() => plotX(p)).not.toThrow();
  });
});

describe("교재 별책", () => {
  // 2026-12-25: 다음 차시(HC10217)의 풀이가 한 쪽을 넘어 별책 조판이 멈췄다. 이 차시는 넘는 것이 없지만(최고 228.0mm)
  // 한도에 가깝다. 운영 조판기로 잰다.
  it("HC10227 150문항의 별책 풀이는 한 항목도 한 쪽(본문에서 «· 계속» 머리를 뺀 높이)을 넘지 않는다", async () => {
    const got = await lessonSolutionHeights("HC10227");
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
