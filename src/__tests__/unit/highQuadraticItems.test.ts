// @vitest-environment node
/** 이차방정식과 이차함수(HC10211~)의 그래프 검산, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, coef, matches, same } from "@/lib/examStudy/families/high/check";
import { quadraticLessons } from "@/lib/examStudy/families/high/common1/quadratics";
import {
  extremes,
  inner,
  meets,
  onEdge,
  readings,
  shown,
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
import { inspectSpec } from "@/lib/examStudy/families/high/family";
import {
  graphFaults,
  readGraph,
  svgFaults,
  type Drawn,
} from "@/lib/examStudy/families/high/graph";
import { plot } from "@/lib/examStudy/families/high/plot";
import { shape } from "@/lib/examStudy/families/high/shape";
import { template } from "@/lib/examStudy/families/high/spec";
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

/** 가로가 6, 세로가 4인 직사각형과 왼쪽에서 2만큼 떨어진 벽 */
const ROOM: [number, number][] = [
  [0, 0],
  [6, 0],
  [6, 4],
  [0, 4],
];
const WALL: [[number, number], [number, number]] = [
  [2, 0],
  [2, 4],
];
const room = () =>
  shape({
    polygons: [ROOM],
    lines: [WALL],
    lengths: [
      [ROOM[0], ROOM[1]],
      [ROOM[0], ROOM[3]],
    ],
    names: [[[6, 4], "D", "NE"]],
  });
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
  ["빈 묶음", /\(\)|\{\}/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );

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
  it("길이가 적힌 도형에서는 치수선의 수와 점의 이름, 점의 자리를 읽는다", async () => {
    const made = room();
    const g = readGraph(made);
    expect([g.sides, g.names]).toEqual([[6, 4], ["D"]]);
    // 적힌 길이의 단위로 되돌린 자리이다.
    expect(onEdge(g.points, 0, 0, 6)).toEqual([expect.closeTo(2, 2)]);
    const real: Drawn = {
      polygons: [ROOM],
      lines: [WALL],
      dots: [{ at: [6, 4], name: "D" }],
      lengths: [
        [ROOM[0], ROOM[1]],
        [ROOM[0], ROOM[3]],
      ],
    };
    expect(graphFaults(made, real)).toEqual([]);
    for (const other of [
      { ...real, lines: [] },
      { ...real, polygons: [] },
      { ...real, dots: [] },
      { ...real, lengths: real.lengths!.slice(1) },
      // 전체가 아니라 벽까지의 길이를 재는 치수선
      { ...real, lengths: [[ROOM[0], WALL[0]], real.lengths![1]] },
      { ...real, polygons: [[...ROOM.slice(0, 3), [0, 5]]] },
    ] as Drawn[])
      expect(graphFaults(made, other).length).toBeGreaterThan(0);
    for (const [name, spec] of changedFigures(made).slice(1))
      expect(() => {
        const faults = graphFaults(spec, real);
        if (faults.length) throw Error(faults[0]);
      }, name).toThrow();
  });
  it("치수선은 꼭짓점에서 꼭짓점까지 가는 점선이고 수는 도형 바깥의 곡선 위에 있다", async () => {
    const spec = room();
    const made = await renderFigureSpec(spec as never, { strict: true });
    if (!made.ok) throw new Error(made.error);
    const { svg } = made;
    expect(svgFaults(spec, svg)).toEqual([]);
    for (const other of [
      svg.replace(' stroke-dasharray="0 2.1"', ""),
      svg.replace(/(<path\b[^>]*)stroke-width="0\.9"/, '$1stroke-width="1.8"'),
      svg.replace(
        /( d="M[^"]*Q[^"]*? )([\d.]+)("[^>]*stroke-dasharray)/,
        (_, a, y, z) => `${a}${Number(y) + 9}${z}`,
      ),
      svg.replace(
        /(data-w="[^>]*translate\()([\d.]+)/,
        (_, a, x) => `${a}${Number(x) + 12}`,
      ),
    ]) {
      expect(other).not.toBe(svg);
      expect(svgFaults(spec, other).length).toBeGreaterThan(0);
    }
  });
  it("도형에 그린 변수의 값은 발문의 범위 안이고 답이 되는 자리가 아니어야 한다", () => {
    expect(shown(2, 0, 10, [5])).toBe(2);
    for (const v of [undefined, 0, 10, 12])
      expect(() => shown(v, 0, 10, [5])).toThrow("범위에 들지");
    for (const v of [5, 5.3])
      expect(() => shown(v, 0, 10, [5])).toThrow("답이 되는 자리");
  });
  it("이름이 y축의 이름과 붙거나 다른 그래프에 더 가까우면 알린다", async () => {
    const spec = plot({
      curves: [
        { c: [1, 0, -4], name: "y=f(x)" },
        { c: [1, 2], name: "y=g(x)" },
      ],
      x: [3],
      dots: [{ at: [-2, 0] }, { at: [3, 5], guide: "x" }],
    });
    const faults = async (s: typeof spec) => {
      const made = await renderFigureSpec(s as never, { strict: true });
      if (!made.ok) throw new Error(made.error);
      return svgFaults(s, made.svg).join(" ");
    };
    expect(await faults(spec)).toBe("");
    const move = (text: string, at: [number, number], dx: number, dy: number) =>
      ({
        ...spec,
        labels: (spec.labels as { text: string }[]).map((l) =>
          l.text === text ? { ...l, at, dx, dy, anchor: "start" } : l,
        ),
      }) as typeof spec;
    const [, top] = spec.yRange as [number, number];
    expect(await faults(move("$y=f(x)$", [0, top], 6, 4))).toContain(
      "y축의 이름",
    );
    // 직선 위의 점에 달았으나 포물선의 오른쪽 가지 옆에 적힌 것
    expect(await faults(move("$y=g(x)$", [2, 4], 32, 38))).toContain(
      "다른 그래프에 더 가깝습니다",
    );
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
  it("450문항의 발문, 해설, 채점 기준에 기계 표기가 없다", () => {
    for (const [bad, n] of [
      ["$(b)^2-4$", 1],
      ["$(0-m)x$", 1],
      ["$0^2-4\\times 1$", 1],
      ["$x^2+0x--3$", 2],
      ["$2\\times -3$", 1],
      ["$f(a)=10$, $x^2-(a+1)x$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    for (const f of families)
      for (const item of itemsOf(f))
        expect(
          machine(
            [
              item.content,
              item.answer,
              item.solution,
              JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
            ].join("\n"),
          ),
          f.id,
        ).toEqual([]);
  });
  it("구하는 직선은 발문의 직선과 다르다", () => {
    const f = families.find((f) =>
      f.id.includes("parallel-line-with-root-ratio"),
    )!;
    for (const item of itemsOf(f)) {
      const right = (t: string) =>
        [...t.matchAll(/=([^$=]*x[^$=]*)\$/g)].map((m) => m[1]);
      const mine = E(item.answer.replaceAll("$", ""));
      // 이차식이 아닌, 발문에 적힌 직선
      const given = right(item.content).filter((t) => !t.includes("^"));
      expect(given.length, item.content).toBeGreaterThan(0);
      for (const g of given) expect(same(E(g), mine), item.content).toBe(false);
    }
  });
  it("한 근이 허수라는 말을 지우거나 바꾼 발문은 검산에서 거절된다", () => {
    // 근이 실수여도 되면 a=-2p일 필요가 없어 a+b의 최댓값이나 최솟값이 달라진다.
    const f = families.find((f) => f.id.includes("complex-root-coefficients"))!;
    const items = itemsOf(f);
    expect(items).toHaveLength(5);
    expect(new Set(items.map((i) => i.answer)).size).toBe(items.length);
    const { spec } = f.high;
    const form = template(spec.prompt as string);
    // 등록한 글과 견주지 않고, 인쇄된 발문만 읽어 다시 푼다.
    const solve = (content: string) => {
      const slots = form.read(content);
      if (!slots) throw Error("발문을 읽을 수 없습니다.");
      return inspectSpec(spec, slots, 0, [], null).answer;
    };
    for (const { content, answer } of items) {
      expect(content).toContain("한 근이 허수 $p+qi$이다.");
      expect(matches(answer, solve(content)), content).toBe(true);
      expect(() => solve(content.replace("허수 ", ""))).toThrow("읽을 수 없");
      for (const word of ["수", "복소수"])
        expect(() => solve(content.replace("허수", word)), content).toThrow(
          "근이 실수인 경우에",
        );
    }
  });
  it("나머지는 주어진 직선의 식과 기울기와 상수항이 모두 다르다", () => {
    const f = families.find((f) =>
      f.id.includes("remainder-from-line-intersections"),
    )!;
    for (const item of itemsOf(f)) {
      const line = E(/직선 \$y=([^$]+)\$/.exec(item.content)![1]);
      const rest = E(item.answer.replaceAll("$", ""));
      for (const e of [0, 1])
        expect(same(coef(rest, "x", e), coef(line, "x", e)), item.content).toBe(
          false,
        );
    }
  });
  it("지나는 점의 좌표가 정답의 순서쌍과 같지 않다", () => {
    const f = families.find((f) =>
      f.id.includes("touching-x-axis-through-point"),
    )!;
    for (const item of itemsOf(f)) {
      const [, point] = /점 \$(\([^$]+\))\$/.exec(item.content)!;
      expect(item.answer, item.content).not.toContain(point);
    }
  });
  it("축이 범위 안에 있으면 채점 기준이 꼭짓점의 함숫값을 담고 흔한 오류는 틀린 답으로 이어진다", () => {
    let inside = 0;
    for (const { high } of families.filter((f) => f.formats[0] === "서술형"))
      for (const args of high.spec.args) {
        const { steps } = high.spec.make(...args);
        if (
          !steps.some((s) => `${s}`.includes("꼭짓점과 양 끝에서의 함숫값을"))
        )
          continue;
        inside += 1;
        const row = steps.filter((s) => typeof s !== "string").at(-1)!;
        expect(row[0], high.spec.key).toMatch(
          /범위에 속하므로 최(솟|댓)값은 \$[fgS]\([^)]+\)=/,
        );
        // 축이 범위 안이면 «범위 밖의 꼭짓점을 썼다»는 오류는 일어날 수 없다.
        expect(row[3], high.spec.key).toContain("꼭짓점을 살피지 않고 양 끝의");
      }
    expect(inside).toBeGreaterThanOrEqual(10);
    const below = families.find((f) =>
      f.id.includes("constant-below-difference"),
    )!.high.spec;
    const errors = below.args.map((args) => {
      const { steps } = below.make(...args);
      const row = steps.filter((s) => typeof s !== "string").at(-1)!;
      return [
        steps.some((s) => `${s}`.includes("주어진 범위에 속하고")),
        row[3].startsWith("꼭짓점을 살피지 않고"),
      ];
    });
    for (const [within, skipped] of errors) expect(skipped).toBe(within);
    expect(errors.filter(([within]) => within)).toHaveLength(3);
  });
  it("객관식은 한 유형 안에서 정답의 자리와 값이 쏠리지 않는다", () => {
    for (const f of families.filter((f) => f.formats[0] === "객관식")) {
      const items = itemsOf(f);
      const right = items.map(
        (i) => i.content.split(`${i.answer} `)[1].split("\n")[0],
      );
      expect(new Set(right).size, `${f.id} ${right}`).toBeGreaterThanOrEqual(4);
      expect(
        new Set(items.map((i) => i.answer)).size,
        f.id,
      ).toBeGreaterThanOrEqual(3);
    }
  });
  it("수가 적힌 그림은 차시 안에서 서로 다르고 모든 그림의 폭이 같다", () => {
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
        // 밭의 칸막이처럼 수가 없는 그림은 줄의 수만 보여 준다.
        if (!/\$-?\d+\$/.test(JSON.stringify(s))) continue;
        const key = `${f.high.lesson} ${JSON.stringify(s)}`;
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
