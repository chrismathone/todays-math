/**
 * 중3 보강 2차(근호 · 식의 값 · 이차함수) — 값 검산은 **지면의 글자와 그림의 좌표**에서만 읽는다.
 * 생성기의 셈(근호 정규형 · 꼭짓점 식)은 쓰지 않고 수치 대입 · 정수 전수 탐색으로 답을 다시 낸다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_MID_C } from "@/lib/middle/gap2/midC";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

const IDS = [
  "M3-016",
  "M3-017",
  "M3-018",
  "M3-024",
  "M3-029",
  "M3-036",
  "M3-040",
  "M3-041",
  "M3-043",
  "M3-050",
  "M3-059",
  "M3-060",
  "M3-065",
  "M3-070",
  "M3-075",
  "M3-078",
];
describeGapPages("midC", GAP2_MID_C, IDS);

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 37 + 5);

function problems(id: string): GapProblem[] {
  const entry = GAP2_MID_C.find((e) => e.rpmType === id);
  if (!entry) throw new Error(`없는 유형: ${id}`);
  return SEEDS.map((s) => makeGap(entry, s));
}
const maths = (t: string) => [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]!);
const strip = (t: string) => t.replace(/^\$|\$$/g, "");
const answerOf = (p: GapProblem) => latexValue(strip(p.answer));
const near = (a: number, b: number, eps = 1e-7) =>
  Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
function check(p: GapProblem, expected: number, eps?: number) {
  expect(
    near(answerOf(p), expected, eps),
    `${p.content}\n지면의 답 ${p.answer} · 다시 낸 값 ${expected}`,
  ).toBe(true);
}
/** 발문의 `이름=값` 가운데 `이름` 의 오른쪽. */
function given(p: GapProblem, name: string): string {
  const hit = maths(p.content).find((m) => m.startsWith(`${name}=`));
  if (!hit) throw new Error(`${name} 이 없다: ${p.content}`);
  return hit.slice(name.length + 1);
}
/** `$…$의 값을 구하시오` 의 식. */
function asked(p: GapProblem): string {
  const hit = /\$([^$]+)\$의 값을 구하시오/.exec(p.content);
  if (!hit) throw new Error(`묻는 식이 없다: ${p.content}`);
  return hit[1]!;
}
const RANGE = Array.from({ length: 81 }, (_, i) => i - 40);

describe("midC — 오답", () => {
  it("오답 넷은 정답과도 서로와도 값이 다르고, 근호가 든 답에는 오답이 있다", () => {
    for (const id of IDS)
      for (const p of problems(id)) {
        if (p.answer.includes("\\sqrt")) expect(p.distractors).toHaveLength(4);
        if (!p.distractors) continue;
        const values = [p.answer, ...p.distractors].map((d) =>
          latexValue(strip(d)),
        );
        values.forEach((v, i) =>
          values.slice(i + 1).forEach((w) => {
            expect(near(v, w), `${p.content}\n${p.distractors}`).toBe(false);
          }),
        );
      }
  });
});

// ───────────────────────────── 그림 읽기 ─────────────────────────────

type Spec = {
  points: Record<string, [number, number] | { x: number; y: number }>;
  labels: Record<string, { text: string }>;
};
function figure(p: GapProblem) {
  const spec = p.figureSpec as Spec;
  const at = (name: string): [number, number] => {
    const v = spec.points[name];
    if (!v) throw new Error(`그림에 ${name} 이 없다`);
    return Array.isArray(v) ? v : [v.x, v.y];
  };
  const dist = (a: string, b: string) =>
    Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]);
  return { spec, at, dist };
}

describe("midC — 그래프와 수직선", () => {
  it("016 그림의 곡선에서 계수를 되짚으면 조건에 맞는 보기가 하나다", () => {
    const opens = new Set<boolean>();
    for (const p of problems("M3-016")) {
      const { spec, at } = figure(p);
      const [ox, oy] = at("O");
      const [x1, x2] = ["r1", "r2"].map((r) =>
        Number(strip(spec.labels[r]!.text)),
      ) as [number, number];
      const unit = (at("r2")[0] - at("r1")[0]) / (x2 - x1);
      expect(near(at("r1")[0] - ox, x1 * unit, 1e-3)).toBe(true);
      // 곡선 위 세 점을 지나는 이차식(세로 축척은 부호를 바꾸지 않는다)
      const [s, t, u] = ["g3", "g16", "g29"].map((g) => {
        const [x, y] = at(g);
        return [(x - ox) / unit, oy - y] as const;
      }) as [
        readonly [number, number],
        readonly [number, number],
        readonly [number, number],
      ];
      const d1 = (t[1] - s[1]) / (t[0] - s[0]);
      const d2 = (u[1] - t[1]) / (u[0] - t[0]);
      const a = (d2 - d1) / (u[0] - s[0]);
      const b = d1 - a * (s[0] + t[0]);
      const c = s[1] - a * s[0] ** 2 - b * s[0];
      opens.add(a > 0);
      for (const r of [x1, x2])
        expect(Math.abs(a * r * r + b * r + c)).toBeLessThan(0.05);
      const rows = p.content.split("\n").slice(1);
      expect(rows).toHaveLength(5);
      const truths = rows.map((row) => latexHolds(maths(row)[0]!, { a, b, c }));
      const want = !p.content.includes("옳지 않은");
      expect(truths.filter((v) => v === want)).toHaveLength(1);
      expect(rows[truths.indexOf(want)]!.startsWith(p.answer)).toBe(true);
      // 특정한 x 에서의 함숫값으로 판정하는 보기가 둘은 있다.
      expect(
        rows.filter((row) => /a[+-]\d?b\+c/.test(row)).length,
      ).toBeGreaterThanOrEqual(2);
    }
    expect(opens.size).toBe(2);
  });

  /** 모눈 한 칸 — 이웃한 세로 모눈선 사이. */
  const cell = (at: (n: string) => [number, number]) =>
    at("v1s")[0] - at("v0s")[0];

  it("036 준 점의 자리에 맞춰 수직선을 읽으면 물은 점의 값이 나온다", () => {
    const kinds = new Set<boolean>();
    for (const p of problems("M3-036")) {
      const { at, dist } = figure(p);
      const grid = p.content.includes("모눈");
      kinds.add(grid);
      const m = /점 ([PQ])에 대응하는 수가 \$([^$]+)\$일 때, 점 ([PQ])에/.exec(
        p.content,
      );
      if (!m) throw new Error(p.content);
      const unit = grid
        ? cell(at)
        : dist("A", "B") / Number(/길이가 \$(\d+)\$인/.exec(p.content)![1]);
      // 발문의 «길이가 같다»가 그림에서도 참이다.
      for (const [, one, two] of p.content.matchAll(
        /\\overline\{(\w\w)\}=\\overline\{(\w\w)\}/g,
      ))
        expect(
          near(dist(one![0]!, one![1]!), dist(two![0]!, two![1]!), 1e-3),
        ).toBe(true);
      const shift = (at(m[3]!)[0] - at(m[1]!)[0]) / unit;
      check(p, latexValue(m[2]!) + shift, 1e-3);
      // 답을 알려 주는 수가 그림에 없다.
      for (const l of Object.values(figure(p).spec.labels))
        expect(l.text).not.toMatch(/\d/);
    }
    expect(kinds.size).toBe(2);
  });

  it("040 그림에 적힌 수와 모눈으로 두 점의 좌표를 읽으면 차가 맞는다", () => {
    const squares = new Set<boolean>();
    for (const p of problems("M3-040")) {
      const { spec, at, dist } = figure(p);
      squares.add(p.content.includes("EFGH"));
      for (const [, one, two] of p.content.matchAll(
        /\\overline\{(\w\w)\}=\\overline\{(\w\w)\}/g,
      ))
        expect(
          near(dist(one![0]!, one![1]!), dist(two![0]!, two![1]!), 1e-3),
        ).toBe(true);
      const values = Object.entries(spec.labels).flatMap(([name, l]) => {
        const m = /^\$\\mathrm\{[AE]\}\((-?\d+)\)\$$/.exec(l.text);
        return m ? [[name, Number(m[1])] as const] : [];
      });
      const [base, value] = values[0]!;
      const read = (n: string) => value + (at(n)[0] - at(base)[0]) / cell(at);
      for (const [n, v] of values) expect(near(read(n), v, 1e-3)).toBe(true);
      check(p, latexValue(asked(p), { a: read("P"), b: read("Q") }), 1e-3);
      // 정사각형이 하나면 A 의 좌표를 바꿨을 때 답도 바뀐다(그 조건이 쓰인다).
      if (!p.content.includes("EFGH")) {
        const moved = latexValue(asked(p), {
          a: read("P") + 1,
          b: read("Q") + 1,
        });
        expect(near(answerOf(p), moved, 1e-3), p.content).toBe(false);
      }
    }
    expect(squares.size).toBe(2);
  });

  it("036 · 040 모눈은 열 칸을 넘지 않고 두 정사각형의 이름이 같은 쪽으로 돈다", () => {
    for (const p of [...problems("M3-036"), ...problems("M3-040")]) {
      if (!p.content.includes("EFGH")) continue;
      const { at } = figure(p);
      expect((at("h1e")[0] - at("h1s")[0]) / cell(at)).toBeLessThan(10.01);
      const turn = (names: string) =>
        [...names].reduce((sum, n, i) => {
          const [[x, y], [u, v]] = [at(n), at(names[(i + 1) % 4]!)];
          return sum + x * v - u * y;
        }, 0);
      expect(Math.sign(turn("ABCD"))).toBe(Math.sign(turn("EFGH")));
    }
  });

  it.each(["M3-036", "M3-040"])("%s 두 갈래가 고르게 나온다", (id) => {
    const two = problems(id).filter((p) => p.content.includes("EFGH")).length;
    expect(two).toBeGreaterThan(SEEDS.length * 0.3);
    expect(two).toBeLessThan(SEEDS.length * 0.75);
  });

  it("036 준 수와 답에 모두 유리수 부분이 있다 — 기준 꼭짓점이 원점이 아니다", () => {
    for (const p of problems("M3-036")) {
      const m = /대응하는 수가 \$([^$]+)\$일 때/.exec(p.content);
      for (const t of [m?.[1] ?? "", strip(p.answer)])
        expect(t, p.content).toMatch(/^-?\d+[+-]/);
    }
  });
});

// ───────────────────────────── 이차함수 ─────────────────────────────

describe("midC — 이차함수", () => {
  /** `y=…` 의 오른쪽 식들. */
  const curves = (p: GapProblem) =>
    maths(p.content)
      .filter((m) => m.startsWith("y="))
      .map((m) => m.slice(2));

  it("017 정수 이동을 전부 대어 보면 두 그래프가 겹치는 것은 하나다", () => {
    for (const p of problems("M3-017")) {
      const [f, g] = curves(p) as [string, string];
      const hits = RANGE.flatMap((dx) => {
        const dy = latexValue(g, { x: 0 }) - latexValue(f, { x: -dx });
        const same = [-3, -1, 2, 5].every((x) =>
          near(latexValue(g, { x }), latexValue(f, { x: x - dx }) + dy),
        );
        return same ? [{ p: dx, q: dy }] : [];
      });
      expect(hits).toHaveLength(1);
      check(p, latexValue(asked(p), hits[0]!));
    }
  });

  it("041 조건에 맞는 정수 상수를 전부 찾아 다른 함숫값을 낸다", () => {
    const kinds = new Set<string>();
    for (const p of problems("M3-041")) {
      const f = given(p, "f(x)");
      const free = [...new Set(f.replace(/x/g, "").match(/[a-z]/g) ?? [])];
      kinds.add(free.join(""));
      const known = maths(p.content).flatMap((m) => {
        const hit = /^f\((-?\d+)\)=(-?\d+)$/.exec(m);
        return hit ? [[Number(hit[1]), Number(hit[2])] as const] : [];
      });
      expect(known).toHaveLength(free.length);
      const envs = (free.length === 1 ? [0] : RANGE).flatMap((second) =>
        RANGE.map((first) => ({
          [free[0]!]: first,
          ...(free[1] ? { [free[1]]: second } : {}),
        })),
      );
      const fits = envs.filter((env) =>
        known.every(([x, y]) => near(latexValue(f, { ...env, x }), y)),
      );
      expect(fits, p.content).toHaveLength(1);
      const x = Number(/^f\((-?\d+)\)$/.exec(asked(p))![1]);
      expect(known.some(([k]) => k === x)).toBe(false);
      check(p, latexValue(f, { ...fits[0]!, x }));
    }
    expect(kinds).toEqual(new Set(["k", "a", "ab"]));
  });

  it("065 y의 부호를 바꾼 그래프 위에 점이 오는 값은 하나다", () => {
    const kinds = new Set<string>();
    for (const p of problems("M3-065")) {
      const f = curves(p)[0]!;
      const points = maths(p.content).flatMap((m) => {
        const hit = /^\(([^,]+), ([^,]+)\)$/.exec(m);
        return hit ? [[hit[1]!, hit[2]!] as const] : [];
      });
      const free = [
        ...new Set(
          `${points.flat().join(" ")} ${f}`
            .replace(/x/g, "")
            .match(/(?<![\\a-z])[a-z](?![a-z])/g) ?? [],
        ),
      ];
      kinds.add(free.join(""));
      // 조건: 양수 · 음수 · n>0 · n<0
      const sign = /양수|n>0/.test(p.content)
        ? 1
        : /음수|n<0/.test(p.content)
          ? -1
          : 0;
      const pool = Array.from({ length: 1201 }, (_, i) => (i - 600) / 6);
      let value: number;
      if (free.length === 2) {
        const [first, second] = points as [
          readonly [string, string],
          readonly [string, string],
        ];
        const m = -latexValue(f, { x: Number(first[0]) });
        const ns = pool.filter(
          (n) =>
            Math.sign(n) === sign &&
            near(-latexValue(f, { x: n }), Number(second[1])),
        );
        expect(ns).toHaveLength(1);
        value = latexValue(asked(p), { m, n: ns[0]! });
      } else {
        const [px, py] = points[0]!;
        const hits = pool.filter((v) => {
          const env = { [free[0]!]: v };
          return (
            (sign === 0 || Math.sign(v) === sign) &&
            near(
              latexValue(py, env),
              -latexValue(f, { ...env, x: latexValue(px, env) }),
            )
          );
        });
        expect(hits, p.content).toHaveLength(1);
        value = hits[0]!;
      }
      check(p, value);
    }
    expect(kinds.size).toBe(3);
  });

  it("070 꼭짓점을 수치로 찾아 서로 대입해도 같은 상수가 나온다", () => {
    const kinds = new Set<string>();
    for (const p of problems("M3-070")) {
      const eqs = curves(p);
      const f = eqs.find((e) => !e.startsWith("a("))!;
      const g = eqs.find((e) => e.startsWith("a("))!;
      const [y0, y1, y2] = [0, 1, 2].map((x) => latexValue(f, { x })) as [
        number,
        number,
        number,
      ];
      const A = (y2 - 2 * y1 + y0) / 2;
      const B = y1 - y0 - A;
      const m = -B / (2 * A);
      const n = latexValue(f, { x: m });
      const vertexKnown = g.endsWith("+b");
      kinds.add(vertexKnown ? "b" : "p");
      const fits = RANGE.flatMap((a) =>
        a === 0
          ? []
          : RANGE.flatMap((k) => {
              const env: Record<string, number> = vertexKnown
                ? { a, b: k }
                : { a, p: k };
              if (/p>0/.test(p.content) && k <= 0) return [];
              if (/p<0/.test(p.content) && k >= 0) return [];
              // 두 조건을 모두 만족해야 하므로 한 번만 셈하는 쪽을 먼저 본다(축 찾기는 81번 셈한다).
              if (!near(latexValue(g, { ...env, x: m }), n)) return [];
              // 꼭짓점: a 를 0 으로 두면 식에는 꼭짓점의 y 좌표만 남는다.
              const top = latexValue(g, { ...env, a: 0, x: 0 });
              const axis = vertexKnown
                ? RANGE.find((x) => near(latexValue(g, { ...env, x }), top))!
                : k;
              return near(latexValue(f, { x: axis }), top) ? [env] : [];
            }),
      );
      expect(fits, p.content).toHaveLength(1);
      check(p, latexValue(asked(p), fits[0]!));
    }
    expect(kinds.size).toBe(2);
  });
});

// ───────────────────────────── 근호와 식의 값 ─────────────────────────────

describe("midC — 근호와 식의 값", () => {
  it("018 두 수를 셈해 양 · 음의 제곱근을 고른다", () => {
    for (const p of problems("M3-018")) {
      const [a, b] = [
        ...p.content.matchAll(/\$([^$]+)\$의 (양|음)의 제곱근/g),
      ].map((m) => (m[2] === "양" ? 1 : -1) * Math.sqrt(latexValue(m[1]!))) as [
        number,
        number,
      ];
      expect(a * b).toBeLessThan(0);
      check(p, latexValue(asked(p), { a, b }));
    }
  });

  it.each(["M3-024", "M3-043"])("%s 두 수를 그대로 대입한다", (id) => {
    const seen = new Set<string>();
    for (const p of problems(id)) {
      const [x, y] = [latexValue(given(p, "x")), latexValue(given(p, "y"))];
      expect(given(p, "x")).toContain("\\sqrt");
      seen.add(asked(p));
      check(p, latexValue(asked(p), { x, y }));
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });

  it("029 좌변과 같아지는 정수 계수는 한 쌍뿐이다", () => {
    for (const p of problems("M3-029")) {
      const [lhs, rhs] = maths(p.content)[0]!.split("=") as [string, string];
      const target = latexValue(lhs);
      const fits = RANGE.flatMap((a) =>
        RANGE.filter((b) => near(latexValue(rhs, { a, b }), target, 1e-9)).map(
          (b) => ({ a, b }),
        ),
      );
      expect(fits, p.content).toHaveLength(1);
      check(p, latexValue(asked(p), fits[0]!));
    }
  });

  it("050 정수 부분은 내림, 소수 부분은 나머지다", () => {
    const kinds = new Set<boolean>();
    for (const p of problems("M3-050")) {
      const two = !p.content.includes("정수 부분");
      kinds.add(two);
      const nums = maths(p.content)
        .filter((m) => m.includes("\\sqrt"))
        .map((m) => latexValue(m));
      expect(nums).toHaveLength(two ? 2 : 1);
      const frac = (v: number) => v - Math.floor(v);
      const env = two
        ? { a: frac(nums[0]!), b: frac(nums[1]!) }
        : { a: Math.floor(nums[0]!), b: frac(nums[0]!) };
      check(p, latexValue(asked(p), env));
    }
    expect(kinds.size).toBe(2);
  });

  it("059 좌변을 근호로 나눈 몫이 계수이고, 계수는 간단한 분수다", () => {
    for (const p of problems("M3-059")) {
      const coefs = maths(p.content)
        .filter((m) => m.includes("="))
        .map((m) => {
          const [l, r] = m.split("=") as [string, string];
          const c = latexValue(l) / latexValue(r, { a: 1, b: 1 });
          expect(
            Array.from({ length: 12 }, (_, i) => c * (i + 1)).some((v) =>
              near(v, Math.round(v), 1e-9),
            ),
            m,
          ).toBe(true);
          return c;
        });
      expect(coefs).toHaveLength(2);
      check(p, coefs[0]! * coefs[1]!);
    }
  });

  it("075 한 답이 다섯에 하나를 넘지 않는다", () => {
    const count = new Map<string, number>();
    for (const p of problems("M3-075"))
      count.set(p.answer, (count.get(p.answer) ?? 0) + 1);
    expect(Math.max(...count.values())).toBeLessThanOrEqual(SEEDS.length / 5);
    expect(count.size).toBeGreaterThanOrEqual(12);
  });

  it.each(["M3-060", "M3-075", "M3-078"])("%s 식을 그대로 셈한다", (id) => {
    for (const p of problems(id)) {
      check(p, latexValue(strip(p.content.split("\n")[1]!)), 1e-9);
      if (id === "M3-078") {
        expect(p.content.match(/\\left\(/g)).toHaveLength(2);
        expect(p.solution).toContain("유리화");
      }
    }
  });
});
