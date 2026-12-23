/**
 * 기출 «고르는 형식» 보강 57유형 — **지면의 글만 읽고** 다시 풀어 정답을 확인한다.
 * 만든 코드의 참거짓 표지는 보지 않는다.
 */
import { describe, expect, it } from "vitest";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { generateMiddleProblem, registeredTypes } from "@/lib/middle/generate";
import { josaFaults, pageSmells } from "../helpers/midPage";
import { latexHolds, latexValue, type Env } from "../helpers/latexValue";

const TYPES = registeredTypes().filter((t) => t.rpmBook === "choose-20261222");
const KEY = new Map(TYPES.map((t) => [t.rpmType, t.key]));
const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7 + 1);
const make = (id: string, seed: number) =>
  generateMiddleProblem(KEY.get(id)!, seed);

const optionsOf = (content: string) =>
  [...content.matchAll(/^([①②③④⑤]) (.+)$/gm)].map((m) => m[2]!);
const stemOf = (content: string) => content.slice(0, content.search(/^①/m));
const mathOf = (t: string) => [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]!);
const ENVS: Env[] = [
  { a: 1.7, b: -2.3, c: 3.1, x: 0.83, y: 2.9, m: 1.3, n: -0.7 },
  { a: -3.3, b: 1.9, c: -0.6, x: -2.71, y: 0.47, m: 2.2, n: 5.1 },
];
/** 문자에 두 벌의 수를 넣어 늘 참인가. `0.x` 는 수가 아니라 잘못 쓴 글이다. */
const identity = (t: string) =>
  !/\d\.[a-z]/.test(t) && ENVS.every((e) => latexHolds(mathOf(t)[0]!, e));

/** `판정` 이 참인 보기가 하나뿐이고 그것이 정답이다. */
function sole(id: string, judge: (option: string, content: string) => boolean) {
  for (const seed of SEEDS) {
    const p = make(id, seed);
    const options = optionsOf(p.content);
    const bad = /않은|아닌/.test(stemOf(p.content));
    const hit = options.flatMap((o, i) =>
      judge(o, p.content) !== bad ? [CHOICE_MARKS[i]] : [],
    );
    expect(hit, `${id} 씨앗 ${seed}\n${p.content}`).toEqual([p.answer]);
  }
}
/** `<보기>` 의 참인 것들이 정답 조합과 같다. */
function boxed(id: string, judge: (line: string, content: string) => boolean) {
  for (const seed of SEEDS) {
    const p = make(id, seed);
    const right = [...p.content.matchAll(/^([ㄱㄴㄷㄹㅁ])\. (.+)$/gm)]
      .filter((m) => judge(m[2]!, p.content))
      .map((m) => m[1])
      .join(", ");
    const at = CHOICE_MARKS.indexOf(p.answer as "①");
    expect(optionsOf(p.content)[at], `${id} 씨앗 ${seed}\n${p.content}`).toBe(
      right,
    );
  }
}
/** 이분법 — 한 근이 있는 일차식. */
const root = (f: (x: number) => number) => {
  const [p, q] = [f(0), f(1)];
  return -p / (q - p);
};
const sides = (eq: string) => {
  const [l, r] = eq.split("=") as [string, string];
  return (x: number) => latexValue(l, { x }) - latexValue(r, { x });
};

describe("고르는 형식 — 지면의 꼴", () => {
  it("57유형이 등록돼 있다", () => expect(TYPES).toHaveLength(57));
  it.each(TYPES.map((t) => [t.rpmType, t.key]))("%s", (_id, key) => {
    const marks = new Set<string>();
    for (const seed of SEEDS) {
      const p = generateMiddleProblem(key!, seed);
      for (const t of [
        p.content,
        p.solution,
        p.answer,
        ...(p.distractors ?? []),
      ]) {
        expect([...josaFaults(t), ...pageSmells(t)], t).toEqual([]);
        expect(t).not.toMatch(/undefined|NaN|Infinity/);
      }
      if (p.distractors?.length) {
        expect(new Set([p.answer, ...p.distractors]).size).toBe(5);
        continue;
      }
      const options = optionsOf(p.content);
      expect(options).toHaveLength(5);
      expect(new Set(options).size, p.content).toBe(5);
      // <보기> 조합 — 모든 선지에 들거나 어느 선지에도 없는 기호는 없다
      for (const [, jamo] of p.content.matchAll(/^([ㄱㄴㄷㄹㅁ])\. /gm)) {
        if (!/^[ㄱㄴㄷㄹㅁ](, [ㄱㄴㄷㄹㅁ])*$/.test(options[0]!)) break;
        const uses = options.filter((o) => o.includes(jamo!)).length;
        expect(uses > 0 && uses < 5, p.content).toBe(true);
      }
      marks.add(p.answer);
    }
    if (marks.size > 0) expect(marks.size).toBe(5);
  });
});

describe("고르는 형식 — 글만 읽고 다시 푼다", () => {
  it.each([
    "M1-002",
    "M1-026",
    "M1-032",
    "M1-037",
    "M1-043",
    "M2-027",
    "M2-035",
    "M3-033",
    "M3-062",
    "M3-064",
    "M3-068",
  ])("등식 %s", (id) => sole(id, identity));
  it("등식 M1-022 (<보기>)", () => boxed("M1-022", identity));
  it("대소 M1-025", () => sole("M1-025", identity));
  it("대소 M3-044", () => sole("M3-044", identity));

  it("M1-036 소인수분해 — 밑이 모두 소수이고 곱이 맞다", () => {
    const prime = (n: number) =>
      n > 1 && ![...Array(n).keys()].some((d) => d > 1 && n % d === 0);
    sole("M1-036", (o) => {
      const [, r] = mathOf(o)[0]!.split("=") as [string, string];
      const bases = r.split("\\times").map((t) => Number(t.split("^")[0]));
      return (
        identity(o) &&
        bases.every(prime) &&
        new Set(bases).size === bases.length
      );
    });
  });

  it.each(["M1-013", "M3-045", "M1-045"])("크기 비교 %s", (id) => {
    for (const seed of SEEDS) {
      const p = make(id, seed);
      const v = optionsOf(p.content).map((o) => {
        const t = mathOf(o)[0]!;
        return id === "M1-045" ? root(sides(t)) : latexValue(t);
      });
      const best = /가장 큰/.test(stemOf(p.content))
        ? Math.max(...v)
        : Math.min(...v);
      expect(
        v.flatMap((x, i) =>
          Math.abs(x - best) < 1e-9 ? [CHOICE_MARKS[i]] : [],
        ),
        p.content,
      ).toEqual([p.answer]);
    }
  });

  it("M1-027 등식의 성질 — 앞 식을 만족하는 수로 뒤 식을 본다", () => {
    sole("M1-027", (o) => {
      const [given, then] = mathOf(o) as [string, string];
      const [u, v] = [
        ...new Set(given.replace(/\\dfrac/g, "").match(/[a-z]/g)!),
      ] as [string, string];
      return [1.7, -3.1].every((x) => {
        const w = root((t) => {
          const [l, r] = given.split("=") as [string, string];
          return (
            latexValue(l, { [u]: x, [v]: t }) -
            latexValue(r, { [u]: x, [v]: t })
          );
        });
        return latexHolds(then, { [u]: x, [v]: w });
      });
    });
  });

  it("M2-017 순환소수 — 셈으로 갈리는 보기", () => {
    for (const seed of SEEDS) {
      const p = make("M2-017", seed);
      const wantFalse = /않은/.test(stemOf(p.content));
      const x = latexValue(/x=(\d+\.\d+)\\cdots/.exec(p.content)![1]!);
      const digits = /x=\d+\.(\d+)\\cdots/.exec(p.content)![1]!;
      optionsOf(p.content).forEach((o, i) => {
        const m = mathOf(o);
        let ok: boolean | null = null;
        if (/분수로/.test(o)) ok = Math.abs(latexValue(m[0]!) - x) < 1e-6;
        else if (/점을 찍어/.test(o))
          ok = Math.abs(latexValue(m[0]!.slice(2)) - x) < 1e-6;
        else if (/정수이다/.test(o)) {
          const v = latexValue(m[0]!, { x });
          ok = Math.abs(v - Math.round(v)) < 1e-3;
        } else if (/순환마디/.test(o))
          ok =
            digits.startsWith(m[0]!.repeat(2)) ||
            (digits.slice(1).startsWith(m[0]!.repeat(2)) &&
              !digits.startsWith(digits.slice(m[0]!.length, m[0]!.length * 2)));
        else ok = /유리수이다|무한소수/.test(o);
        expect(ok !== wantFalse, `씨앗 ${seed} ${o}\n${p.content}`).toBe(
          CHOICE_MARKS[i] === p.answer,
        );
      });
    }
  });

  it("M2-038 닮은 사각형 — 그림의 길이와 각으로", () => {
    type Fig = {
      points: Record<string, [number, number]>;
      dimensions: Record<string, { points: [string, string]; label: string }>;
    };
    sole("M2-038", (o, content) => {
      const p = SEEDS.map((s) => make("M2-038", s)).find(
        (q) => q.content === content,
      )!;
      const f = p.figureSpec as unknown as Fig;
      const d = (u: string, v: string) =>
        Math.hypot(
          f.points[u]![0] - f.points[v]![0],
          f.points[u]![1] - f.points[v]![1],
        );
      const label = (k: string) => Number.parseInt(f.dimensions[k]!.label, 10);
      const unit = label("dAB") / d("A", "B");
      // 적힌 길이 넷이 그린 길이와 같은 비여야 한다
      for (const v of Object.values(f.dimensions))
        expect(d(...v.points) * unit).toBeCloseTo(
          Number.parseInt(v.label, 10),
          0,
        );
      const angle = (v: string) => {
        const ring = "ABCD".includes(v) ? "ABCD" : "EFGH";
        const at = ring.indexOf(v);
        const [P, Q] = [ring[(at + 1) % 4]!, ring[(at + 3) % 4]!].map((k) => [
          f.points[k]![0] - f.points[v]![0],
          f.points[k]![1] - f.points[v]![1],
        ]) as [number[], number[]];
        return (
          (Math.acos(
            (P[0]! * Q[0]! + P[1]! * Q[1]!) /
              Math.hypot(...P) /
              Math.hypot(...Q),
          ) *
            180) /
          Math.PI
        );
      };
      const len = /overline\{(\w)(\w)\}=(\d+)/.exec(o);
      if (len)
        return Math.abs(d(len[1]!, len[2]!) * unit - Number(len[3])) < 0.6;
      const ang = /angle (\w)=(\d+)/.exec(o);
      if (ang) return Math.abs(angle(ang[1]!) - Number(ang[2])) < 1;
      const ratio = /비는 \$(\d+):(\d+)/.exec(o);
      const k = label("dBC") / label("dFG");
      if (ratio)
        return (
          Math.abs(
            Number(ratio[1]) / Number(ratio[2]) -
              (o.includes("넓이") ? k * k : k),
          ) < 1e-9
        );
      return o.includes("\\overline{EH}");
    });
  });

  it("M2-049 부등호 — 수를 넣어 방향을 본다", () => {
    for (const seed of SEEDS) {
      const p = make("M2-049", seed);
      const signs = optionsOf(p.content).map((o) => {
        const [given, blank] = mathOf(o) as [string, string];
        for (const [a, b] of [
          [2, 5],
          [5, 2],
        ] as const) {
          if (!latexHolds(given, { a, b })) continue;
          const [l, r] = blank.split("\\square") as [string, string];
          return Math.sign(latexValue(l, { a, b }) - latexValue(r, { a, b }));
        }
        throw new Error(o);
      });
      const odd = signs.findIndex(
        (s) => signs.filter((t) => t === s).length === 1,
      );
      expect(CHOICE_MARKS[odd], p.content).toBe(p.answer);
    }
  });

  it("M2-057 수직선 — 그림의 범위와 해가 같다", () => {
    for (const seed of SEEDS) {
      const p = make("M2-057", seed);
      const r = (
        p.figureSpec as unknown as {
          ranges: {
            from: number | null;
            to: number | null;
            fromIn?: boolean;
            toIn?: boolean;
          }[];
        }
      ).ranges[0]!;
      const edge = (r.from ?? r.to)!;
      const inside = (x: number) =>
        x === edge
          ? Boolean(r.from === null ? r.toIn : r.fromIn)
          : r.from === null
            ? x < edge
            : x > edge;
      const hit = optionsOf(p.content).flatMap((o, i) =>
        [-9, -1, -0.5, 0, 0.5, 1, 9].every(
          (d) =>
            latexHolds(mathOf(o)[0]!, { x: edge + d }) === inside(edge + d),
        )
          ? [CHOICE_MARKS[i]]
          : [],
      );
      expect(hit, p.content).toEqual([p.answer]);
    }
  });

  it("M2-066 수직선 위의 세 수 — 그림의 자리에 맞는 수 여럿을 넣는다", () => {
    for (const seed of SEEDS) {
      const p = make("M2-066", seed);
      const pts = (
        p.figureSpec as unknown as {
          points: Record<string, { x: number } & number[]>;
        }
      ).points;
      const zero = pts.zt![0]!;
      const order = ["a", "b", "c"].sort((u, v) => pts[u]!.x - pts[v]!.x);
      const neg = order.filter((k) => pts[k]!.x < zero).length;
      const samples = (
        neg === 1
          ? [
              [-3, 1, 4],
              [-0.2, 0.5, 0.7],
              [-9, 0.1, 30],
            ]
          : [
              [-3, -1, 4],
              [-0.7, -0.5, 0.2],
              [-30, -0.1, 9],
            ]
      ).map((v) => Object.fromEntries(order.map((k, i) => [k, v[i]!])));
      const bad = /않은/.test(stemOf(p.content));
      const hit = optionsOf(p.content).flatMap((o, i) =>
        samples.every((e) => latexHolds(mathOf(o)[0]!, e)) !== bad
          ? [CHOICE_MARKS[i]]
          : [],
      );
      expect(hit, p.content).toEqual([p.answer]);
    }
  });

  it("M2-070 직각삼각형 — 삼각형이면서 제곱의 합이 맞는 것", () => {
    sole("M2-070", (o) => {
      const [a, b, c] = mathOf(o)
        .map((t) => Number.parseInt(t, 10))
        .sort((x, y) => x - y) as [number, number, number];
      expect(a + b).toBeGreaterThan(c);
      return a * a + b * b === c * c;
    });
  });

  it("M3-039 이차방정식 — 등식이고 둘째 차분이 일정한 0이 아닌 수", () => {
    boxed("M3-039", (o) => {
      const t = mathOf(o)[0]!;
      if (!t.includes("=")) return false;
      const f = sides(t);
      const second = [1, 2, 3].map(
        (x) => f(x + 1) - 2 * f(x) + f(x - 1 || 0.0001),
      );
      return (
        !t.includes("\\dfrac") &&
        Math.abs(second[1]! - second[2]!) < 1e-6 &&
        Math.abs(second[1]!) > 1e-6
      );
    });
  });

  it("M3-049 [ ] 안의 수를 넣는다", () => {
    sole("M3-049", (o) => {
      const m = /^\$(.+)\\quad\[(-?\d+)\]\$$/.exec(o)!;
      return latexHolds(m[1]!, { x: Number(m[2]) });
    });
  });

  it.each(["M3-023", "M3-069", "M3-079"])(
    "근호 식 %s — 정답만 값이 같다",
    (id) => {
      for (const seed of SEEDS) {
        const p = make(id, seed);
        const m = mathOf(p.content);
        const expr = m.find((t) => t.startsWith("\\sqrt"))!;
        const range = /^(-?\d+)<x<(-?\d+)$/.exec(m[0]!);
        const envs: Env[] = range
          ? [0.23, 0.61, 0.9].map((t) => ({
              x: Number(range[1]) + t * (Number(range[2]) - Number(range[1])),
            }))
          : id === "M3-079"
            ? [{}]
            : [
                [2.3, 1.1],
                [0.7, 3.9],
                [1.9, 5.3],
              ]
                .flatMap(([a, b]) => [
                  [a, b],
                  [-a!, b],
                  [a, -b!],
                  [-a!, -b!],
                ])
                .map(([a, b]) => ({ a: a!, b: b! }))
                .filter((e) => m.slice(0, 2).every((c) => latexHolds(c, e)));
        expect(envs.length).toBeGreaterThan(0);
        const same = (t: string) =>
          envs.every(
            (e) =>
              Math.abs(
                latexValue(t.replaceAll("$", ""), e) - latexValue(expr, e),
              ) < 1e-9,
          );
        expect(same(p.answer), `${p.content}\n${p.answer}`).toBe(true);
        for (const d of p.distractors!)
          expect(same(d), `${p.content}\n${d}`).toBe(false);
      }
    },
  );

  it("M3-034 이차함수 — 식에 수를 넣어 본다", () => {
    boxed("M3-034", (o, content) => {
      const f = (x: number) =>
        latexValue(/y=([^$]+)/.exec(content)![1]!, { x });
      const m = mathOf(o);
      const a = (f(1) + f(-1) - 2 * f(0)) / 2;
      const h = -(f(1) - f(-1)) / 2 / (2 * a);
      const pt = /\((-?\d+), (-?\d+)\)/.exec(o);
      if (/꼭짓점/.test(o))
        return Number(pt![1]) === h && Number(pt![2]) === f(h);
      if (/축의 방정식/.test(o)) return m[0] === `x=${h}`;
      if (/볼록/.test(o)) return a > 0 === o.includes("아래로");
      if (/만나는 점/.test(o))
        return Number(pt![1]) === 0 && Number(pt![2]) === f(0);
      if (/증가하면/.test(o)) {
        const [, s, e] = /^x([<>])(-?\d+)$/.exec(m[0]!)!;
        const xs =
          s === "<"
            ? [Number(e) - 3, Number(e) - 1, Number(e) - 0.01]
            : [Number(e) + 0.01, Number(e) + 1, Number(e) + 3];
        const up = o.includes("값은 증가");
        return f(xs[1]!) > f(xs[0]!) === up && f(xs[2]!) > f(xs[1]!) === up;
      }
      const g = (x: number) => latexValue(m[0]!.slice(2), { x });
      if (/대칭/.test(o))
        return [0, 1, 2.5].every((x) => Math.abs(g(x) + f(x)) < 1e-9);
      if (/평행이동/.test(o))
        return [0, 1, 2.5].every(
          (x) => Math.abs(g(x - Number(m[2])) + Number(m[4]) - f(x)) < 1e-9,
        );
      throw new Error(o);
    });
  });
});
