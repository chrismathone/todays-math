// @vitest-environment node
/** 이차방정식과 이차함수(HC10211~)의 그래프 검산, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, same } from "@/lib/examStudy/families/high/check";
import { quadraticLessons } from "@/lib/examStudy/families/high/common1/quadratics";
import {
  extremes,
  inner,
  meets,
  readings,
} from "@/lib/examStudy/families/high/common1/quadratics/check";
import {
  compare,
  ends,
  factorT,
  meeting,
  peak,
  quadT,
  vertexT,
} from "@/lib/examStudy/families/high/common1/quadratics/kit";
import {
  graphFaults,
  readGraph,
  svgFaults,
  type Drawn,
} from "@/lib/examStudy/families/high/graph";
import { plot } from "@/lib/examStudy/families/high/plot";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { changedFigures } from "../../../scripts/qa/high-items/mutations";

const codes = quadraticLessons.map((l) => l.lesson);
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);

/** 정의역이 -1 < x ≤ 2 인 y = x²-2x-1 */
const piece = () =>
  plot({
    curves: [{ c: [1, -2, -1], on: [-1, 2], name: "y=f(x)" }],
    x: [-1, 1, 2],
    y: [-2, 2],
    dots: [
      { at: [-1, 2], open: true, guide: "xy" },
      { at: [1, -2], guide: "xy" },
      { at: [2, -1] },
    ],
  });
const wanted = (over: Partial<Drawn> = {}): Drawn => ({
  curves: [{ f: E("x^2-2x-1"), on: [-1, 2], name: "y=f(x)" }],
  x: [-1, 1, 2],
  y: [-2, 2],
  dots: [{ at: [-1, 2], open: true }, { at: [1, -2] }, { at: [2, -1] }],
  ...over,
});

describe("이차함수의 식과 교점", () => {
  it("저작 쪽의 식과 검산 쪽의 근이 서로 맞는다", () => {
    expect(quadT(meeting(2, -1, 3))).toBe("2x^2-4x-6");
    expect(same(E(factorT(2, -1, 3)), E("2x^2-4x-6"))).toBe(true);
    expect(same(E(vertexT(-1, 2, 5)), E(quadT(peak(-1, 2, 5))))).toBe(true);
    expect(meets(E("x^2-x-6")).map(String)).toHaveLength(2);
    expect(() => meets(E("x^2+x+1"))).toThrow("만나지 않습니다.");
    // 접하면 같은 근이 두 번 나온다.
    const [z, w] = meets(E("x^2"), E("2x-1"));
    expect(same(z, w)).toBe(true);
  });
  it("제한된 범위의 최댓값과 최솟값이 저작 쪽과 검산 쪽에서 같다", () => {
    // 꼭짓점이 범위의 안, 끝, 밖에 있을 때와 두 끝 값이 같을 때
    for (const [f, lo, hi] of [
      [peak(1, 2, -3), 0, 5],
      [peak(-1, 1, 4), 1, 3],
      [peak(2, -1, 0), 0, 2],
      [peak(-2, 5, 1), 0, 3],
      [peak(1, 1, 0), -1, 3],
    ] as const) {
      const a = ends(f, lo, hi);
      const b = extremes(E(quadT(f)), lo, hi);
      expect(same(b.max.y, E(`${a.max}`)), quadT(f)).toBe(true);
      expect(same(b.min.y, E(`${a.min}`)), quadT(f)).toBe(true);
      expect(readings(E(quadT(f)), lo, hi)).toHaveLength(a.inside ? 3 : 2);
      expect(compare(f, lo, hi).join(" ")).toContain(`$f(${lo})=`);
    }
    expect(() => extremes(E("x^2"), 3, 1)).toThrow("범위");
  });
  it("끝점이 없는 범위에서는 축이 범위 안에 있을 때만 값을 준다", () => {
    const f = E("x(6-x)");
    expect(same(inner(f, 0, 6).y, E("9"))).toBe(true);
    // 축이 끝에 있거나 밖에 있으면 최댓값이 없다.
    expect(() => inner(f, 3, 6)).toThrow("축이 범위 밖에");
    expect(() => inner(f, 4, 6)).toThrow("축이 범위 밖에");
  });
});

describe("그래프의 검산", () => {
  it("학생이 읽을 수 있는 수와 점만 돌려준다", () => {
    const g = readGraph(piece());
    expect([g.x, g.y]).toEqual([
      [-1, 1, 2],
      [-2, 2],
    ]);
    // 높이가 적히지 않은 오른쪽 끝점은 좌표를 읽을 수 없다.
    expect(g.marks).toEqual([
      [-1, 2],
      [1, -2],
    ]);
    expect(g.hollow).toEqual([[-1, 2]]);
    expect(() => readGraph(null)).toThrow("그림");
    expect(() => readGraph({ version: 2, labels: [] })).toThrow("그림");
  });
  it("식, 범위, 꼭짓점, 끝점, 이름이 하나라도 다르면 알린다", () => {
    expect(graphFaults(piece(), wanted())).toEqual([]);
    const curve = (over: object) =>
      wanted({ curves: [{ ...wanted().curves![0], ...over }] });
    for (const other of [
      undefined,
      curve({ f: E("x^2-2x-2") }),
      curve({ on: [-1, 3] }),
      curve({ on: undefined }),
      curve({ name: "y=g(x)" }),
      wanted({ x: [-1, 2] }),
      wanted({ y: [-2, 3] }),
      wanted({ dots: wanted().dots!.slice(1) }),
      wanted({ dots: wanted().dots!.map(({ at }) => ({ at })) }),
      wanted({ curves: [] }),
    ])
      expect(graphFaults(piece(), other).length).toBeGreaterThan(0);
  });
  it("축이 없는 도형에서는 변의 길이와 점의 이름, 안쪽 선분의 수를 읽는다", () => {
    const room = [
      [0, 0],
      [6, 0],
      [6, 4],
      [0, 4],
    ] as [number, number][];
    const wall = [
      [2, 0],
      [2, 4],
    ] as [[number, number], [number, number]];
    const made = plot({
      axes: false,
      polygons: [room],
      lines: [wall],
      dots: [{ at: [6, 4], name: "D" }],
      sides: [
        [room[0], room[1], 6],
        [room[0], room[3], 4],
      ],
    });
    const g = readGraph(made);
    expect([g.sides, g.names, g.bars]).toEqual([[6, 4], ["D"], 1]);
    const real: Drawn = {
      polygons: [room],
      lines: [wall],
      dots: [{ at: [6, 4], name: "D" }],
    };
    expect(graphFaults(made, real)).toEqual([]);
    for (const other of [
      { ...real, lines: [] },
      { ...real, polygons: [] },
      { ...real, dots: [] },
      { ...real, polygons: [[...room.slice(0, 3), [0, 5]]] },
    ] as Drawn[])
      expect(graphFaults(made, other).length).toBeGreaterThan(0);
  });
  it("그린 그림의 좌표를 다시 읽고, 지우거나 옮긴 것을 거절한다", async () => {
    const spec = piece();
    const made = await renderFigureSpec(spec as never, { strict: true });
    if (!made.ok) throw new Error(made.error);
    const { svg } = made;
    expect(svgFaults(spec, svg)).toEqual([]);
    for (const other of [
      "",
      svg.replace(/<path\b[^>]*>/, ""),
      svg.replace(/<circle\b[^>]*>/, ""),
      svg.replace(
        /(<circle\b[^>]*) cx="([\d.]+)"/,
        (_, a, x) => `${a} cx="${Number(x) + 5}"`,
      ),
      svg.replace(/<line\b[^>]*>/, ""),
      svg.replace("<path", '<path opacity="0"'),
      svg.replace(/(<circle\b[^>]*) fill="[^"]*"/, '$1 fill="#123456"'),
      // 이름표의 원문은 그대로 두고 찍히는 글자만 바꾼 것
      svg.replace(/<path data-c[^>]*>/, ""),
      svg.replace(/(<path data-c="[^"]+" d="M)\d+/, "$1999"),
      svg.replace(/(data-w="[^>]*translate\()[\d.]+/, "$10"),
    ])
      expect(svgFaults(spec, other).length, other.slice(0, 80)).toBeGreaterThan(
        0,
      );
  });
});

describe("이차방정식과 이차함수의 유형", () => {
  it("차시마다 서른 유형 이상이고 제목 · 전략 · 발문의 뼈대가 겹치지 않는다", () => {
    for (const { specs } of quadraticLessons)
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
  it("그림이 있어야 하는 문항은 그림을 빼거나 바꾸면 검산과 저장에서 거절된다", () => {
    const drawn = families.filter((f) => f.representation !== "text");
    for (const lesson of codes)
      expect(
        drawn.filter((f) => f.high.lesson === lesson).length,
        lesson,
      ).toBeGreaterThanOrEqual(5);
    for (const f of drawn) {
      const item = f.generate(0, 0);
      expect(f.verify(item).valid, f.id).toBe(true);
      for (const [name, figureSpec] of changedFigures(item.figureSpec))
        expect(
          f.verify({ ...item, figureSpec } as typeof item).valid,
          `${f.id} ${name}`,
        ).toBe(false);
      expect(
        highFigureFault({ ...item, figureSpec: null, figureSvg: null }, f),
      ).toBe("필수 그림이 없습니다.");
      expect(
        highFigureFault(
          { ...item, figureSpec: item.figureSpec!, figureSvg: null },
          f,
        ),
      ).toBe("필수 그림이 없습니다.");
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
