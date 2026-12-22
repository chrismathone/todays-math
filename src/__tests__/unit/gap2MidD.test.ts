/**
 * 중학 보강 2차 `midD`(중3 삼각비 · 원 · 통계) — 발문 글자와 그림의 좌표만 읽어 다시 잰다.
 *
 * 그림 문항은 «발문이 준 길이 · 각이 그림의 좌표와 맞는가»를 먼저 보고, 그 축척으로
 * 묻는 것을 좌표에서 재어 답과 견준다. 식은 삼각비의 수치로, 자료는 전수 열거로 푼다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_MID_D } from "@/lib/middle/gap2/midD";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

describeGapPages("midD", GAP2_MID_D, [
  "M3-004",
  "M3-011",
  "M3-012",
  "M3-015",
  "M3-020",
  "M3-025",
  "M3-027",
  "M3-028",
  "M3-037",
  "M3-052",
  "M3-053",
  "M3-056",
  "M3-057",
  "M3-067",
  "M3-071",
]);

type XY = { x: number; y: number };
type Angle = {
  vertex: string;
  points: [string, string];
  label?: string;
  right?: boolean;
};
type Spec = {
  points: Record<string, XY>;
  circles?: { c: { radius: number } };
  segments: Record<string, [string, string] | { points: [string, string] }>;
  angles?: Record<string, Angle>;
  dimensions?: Record<string, { points: [string, string]; label: string }>;
};

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 37 + 1);
const problems = (id: string): GapProblem[] => {
  const entry = GAP2_MID_D.find((e) => e.rpmType === id);
  if (!entry) throw new Error(`유형이 없다: ${id}`);
  return SEEDS.map((s) => makeGap(entry, s));
};
/** 단위와 `$` 를 걷은 수식의 값. */
const value = (t: string) =>
  latexValue(
    t.replace(/\$|\\,\\mathrm\{cm\}(\^2)?/g, "").replace(/\^\\circ$/, ""),
  );
const near = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(1e-5);

function geometry(p: GapProblem) {
  const spec = p.figureSpec as Spec;
  const at = (n: string): XY => {
    const v = spec.points[n];
    if (!v) throw new Error(`점이 없다: ${n}`);
    return v;
  };
  const dist = (s: string) => {
    const [a, b] = [at(s.charAt(0)), at(s.charAt(1))];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const angle = (s: string) => {
    const [a, v, b] = [at(s.charAt(0)), at(s.charAt(1)), at(s.charAt(2))];
    const [p1, p2] = [
      [a.x - v.x, a.y - v.y],
      [b.x - v.x, b.y - v.y],
    ] as const;
    const cross = p1[0] * p2[1] - p1[1] * p2[0];
    const dot = p1[0] * p2[0] + p1[1] * p2[1];
    return (Math.abs(Math.atan2(cross, dot)) * 180) / Math.PI;
  };
  const off = (n: string, line: string) => {
    const [q, a, b] = [at(n), at(line.charAt(0)), at(line.charAt(1))];
    return (
      Math.abs((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) /
      Math.hypot(b.x - a.x, b.y - a.y)
    );
  };
  return { spec, at, dist, angle, off };
}
type Geo = ReturnType<typeof geometry>;

/** 각 `∠B` 는 삼각형 ABC 의 각. */
const full = (name: string) =>
  name.length === 3
    ? name
    : { A: "BAC", B: "ABC", C: "ACB" }[name as "A" | "B" | "C"];

/** 발문의 길이 · 각을 모두 읽어 그림과 맞는지 보고 축척(값 ÷ 그림)을 돌려준다. */
function readGiven(p: GapProblem, g: Geo): { k: number; lengths: number } {
  const scales: number[] = [];
  for (const m of p.content.matchAll(
    /\\overline\{([A-Z]{2})\}=([^$]*?)(?=\\,|\$)/g,
  )) {
    const [, name = "", body = ""] = m;
    if (body.startsWith("\\overline")) {
      near(g.dist(name), g.dist(body.slice(10, 12)), m[0]);
      continue;
    }
    scales.push(value(body) / g.dist(name));
  }
  for (const m of p.content.matchAll(
    /((?:\\angle [A-Z]{1,3}=)+)(\d+)\^\\circ/g,
  ))
    for (const a of (m[1] ?? "").matchAll(/[A-Z]+/g))
      near(g.angle(full(a[0])), Number(m[2]), m[0]);
  for (const k of scales) near(k / (scales[0] ?? 1), 1, p.content);
  return { k: scales[0] ?? 1, lengths: scales.length };
}
/** 그림에 적힌 각 · 직각 · 길이가 좌표와 맞고, 묻는 자리는 `x` 로만 적혔다. */
function readMarks(p: GapProblem, g: Geo, k: number, x?: number) {
  for (const a of Object.values(g.spec.angles ?? {})) {
    const size = g.angle(a.points[0] + a.vertex + a.points[1]);
    if (a.right) near(size, 90, "직각");
    else if (a.label === "x") {
      if (x !== undefined) near(size, x, `x: ${p.content}`);
    } else near(size, Number((a.label ?? "").replace("°", "")), "각 표시");
  }
  for (const d of Object.values(g.spec.dimensions ?? {})) {
    if (d.label === "x") continue;
    const label = d.label.replace(/ cm$/, "").replace(/√(\d+)/, "\\sqrt{$1}");
    near(g.dist(d.points.join("")) * k, latexValue(label), `치수 ${d.label}`);
  }
}
const askedLength = (p: GapProblem) =>
  /\\overline\{([A-Z]{2})\}\$의 길이를 구하시오/.exec(p.content)?.[1] ?? "";
const askedAngle = (p: GapProblem) =>
  /\\angle ([A-Z]{3})\$의 크기를 구하시오/.exec(p.content)?.[1] ?? "";
const onCircle = (g: Geo, names: string) => {
  for (const n of names)
    near(g.dist(`O${n}`), g.spec.circles?.c.radius ?? 0, `${n} 은 원 위`);
};

/** 길이 문항 — 좌표에서 재어 축척을 곱한다. */
const checkLength = (
  p: GapProblem,
  lengths: number,
  more?: (g: Geo) => void,
) => {
  const g = geometry(p);
  const given = readGiven(p, g);
  expect(given.lengths, p.content).toBe(lengths);
  readMarks(p, g, given.k);
  more?.(g);
  const ask = askedLength(p);
  expect(ask, p.content).toHaveLength(2);
  near(value(p.answer), g.dist(ask) * given.k, p.content);
};
const checkAngle = (p: GapProblem, more: (g: Geo) => void) => {
  const g = geometry(p);
  readGiven(p, g);
  more(g);
  const x = g.angle(askedAngle(p));
  near(value(p.answer), x, p.content);
  readMarks(p, g, 1, x);
  expect(
    Object.values(g.spec.angles ?? {}).filter((a) => a.label === "x"),
  ).toHaveLength(1);
};

describe("midD — 값", () => {
  it("M3-004 · 한 변과 두 각에서 나뉜 두 조각의 합", () => {
    for (const p of problems("M3-004")) {
      expect(p.content.match(/\\angle/g)).toHaveLength(2);
      checkLength(p, 1);
    }
  });

  it("M3-052 · 수선이 나눈 한쪽 선분", () => {
    for (const p of problems("M3-052")) {
      expect(p.content.match(/\\angle/g)).toHaveLength(2);
      checkLength(p, 1, (g) => {
        const base = /\\overline\{([A-Z]{2})\}=/.exec(p.content)?.[1] ?? "";
        near(g.off("H", base), 0, "H 는 밑변 위");
        near(
          g.dist(`H${base[0]}`) + g.dist(`H${base[1]}`),
          g.dist(base),
          "안쪽",
        );
      });
    }
  });

  it("M3-053 · 이어 붙인 두 직각삼각형", () => {
    for (const p of problems("M3-053"))
      checkLength(p, 1, (g) => {
        // B 와 D 는 AC 의 반대쪽이다.
        const [a, b, c, d] = [g.at("A"), g.at("B"), g.at("C"), g.at("D")];
        const side = (q: XY) =>
          (c.x - a.x) * (q.y - a.y) - (c.y - a.y) * (q.x - a.x);
        expect(side(b) * side(d)).toBeLessThan(0);
      });
  });

  it("M3-011 · 두 접선과 접점을 이은 현", () => {
    const asked = new Set<string>();
    for (const p of problems("M3-011")) {
      asked.add(askedAngle(p).includes("O") ? "O" : askedAngle(p).charAt(1));
      checkAngle(p, (g) => {
        onCircle(g, "AB");
        near(g.angle("OAP"), 90, "접선");
        near(g.angle("OBP"), 90, "접선");
      });
    }
    expect(asked.size, "세 가지 물음").toBeGreaterThanOrEqual(3);
  });

  it("M3-012 · 반원의 세 접선", () => {
    for (const p of problems("M3-012"))
      checkLength(p, 2, (g) => {
        onCircle(g, "ABE");
        near(g.dist("AB"), 2 * g.dist("OA"), "지름");
        near(g.angle("OAD"), 90, "접선");
        near(g.angle("OBC"), 90, "접선");
        near(g.angle("OEC"), 90, "접선");
        near(g.off("E", "CD"), 0, "접점");
      });
  });

  it("M3-037 · 내접원의 접선 길이", () => {
    for (const p of problems("M3-037"))
      checkLength(p, 3, (g) => {
        onCircle(g, "DEF");
        for (const [t, side] of [
          ["D", "AB"],
          ["E", "BC"],
          ["F", "AC"],
        ] as const) {
          near(g.off(t, side), 0, `${t} 는 ${side} 위`);
          near(g.off("O", side), g.dist("OD"), "접한다");
        }
      });
  });

  it("M3-057 · 거리가 같은 두 현", () => {
    for (const p of problems("M3-057"))
      checkLength(p, 2, (g) => {
        onCircle(g, "ABCD");
        near(g.dist("AM"), g.dist("BM"), "중점");
        near(g.dist("CN"), g.dist("DN"), "중점");
        near(g.off("M", "AB") + g.off("N", "CD"), 0, "수선의 발");
      });
  });

  it("M3-020 · 그림에만 적힌 길이로 x 를 구한다", () => {
    for (const p of problems("M3-020")) {
      expect(p.content).not.toMatch(/\d/);
      const g = geometry(p);
      const dims = Object.values(g.spec.dimensions ?? {});
      expect(dims).toHaveLength(3);
      const known = dims.filter((d) => d.label !== "x");
      expect(known).toHaveLength(2);
      const k =
        latexValue((known[0]?.label ?? "").replace(/√(\d+)/, "\\sqrt{$1}")) /
        g.dist((known[0]?.points ?? []).join(""));
      onCircle(g, "AB");
      near(g.off("M", "AB"), 0, "M 은 현 위");
      readMarks(p, g, k);
      const x = dims.find((d) => d.label === "x");
      near(value(p.answer), g.dist((x?.points ?? []).join("")) * k, "x");
    }
  });

  it("M3-025 · 닮음으로 옮긴 각의 삼각비", () => {
    for (const p of problems("M3-025")) {
      const g = geometry(p);
      expect(readGiven(p, g).lengths).toBe(2);
      const name = /\\angle ([A-Z]DE)=x/.exec(p.content)?.[1] ?? "";
      const end = name.charAt(0);
      const right = /\\angle ([A-Z])=90/.exec(p.content)?.[1] ?? "";
      near(g.off("D", right + end), 0, "D 는 직각변 위");
      const hyp = "ABC".replace(right, "");
      near(g.off("E", hyp), 0, "E 는 빗변 위");
      // 두 점 D, E 의 좌표만으로 잰 각 — 큰 삼각형의 변은 쓰지 않는다.
      const x = (g.angle(name) * Math.PI) / 180;
      readMarks(p, g, 1, g.angle(name));
      const ask = /때, \$(.*)\$의 값/.exec(p.content)?.[1] ?? "";
      const env = ask
        .replace(/\\sin x/g, `(${Math.sin(x).toFixed(12)})`)
        .replace(/\\cos x/g, `(${Math.cos(x).toFixed(12)})`)
        .replace(/\\tan x/g, `(${Math.tan(x).toFixed(12)})`);
      near(value(p.answer), latexValue(env), p.content);
    }
  });

  it.each([
    ["M3-015", false],
    ["M3-027", true],
  ] as const)("%s · 삼각비의 혼합 계산", (id, edge) => {
    for (const p of problems(id)) {
      const expr = /\$(.*)\$/.exec(p.content)?.[1] ?? "";
      const degrees = [...expr.matchAll(/\\(?:sin|cos|tan) (\d+)/g)].map((m) =>
        Number(m[1]),
      );
      expect(degrees.length).toBeGreaterThanOrEqual(3);
      expect(degrees.some((d) => d % 90 === 0)).toBe(edge);
      expect(expr).toMatch(/\\times/);
      expect(expr).toMatch(/[+-]/);
      near(value(p.answer), latexValue(expr), expr);
    }
  });

  it("M3-028 · 삼각형의 나머지 각과 내접사각형", () => {
    const forms = new Set<string>();
    for (const p of problems("M3-028")) {
      forms.add(askedAngle(p));
      checkAngle(p, (g) => {
        onCircle(g, "ABCD");
        if (p.content.includes("교점을 $E$")) {
          near(g.off("E", "AB"), 0, "E 는 AB 의 연장선 위");
          near(g.off("E", "CD"), 0, "E 는 CD 의 연장선 위");
        } else if (p.content.includes("$E$")) near(g.angle("BCE"), 180, "연장");
      });
    }
    expect([...forms].sort()).toEqual(["BAD", "BCD", "DCE"]);
  });

  it("M3-056 · 지름에 대한 원주각과 같은 호의 원주각", () => {
    const forms = new Set<string>();
    for (const p of problems("M3-056")) {
      forms.add(askedAngle(p));
      checkAngle(p, (g) => {
        onCircle(g, "ABCD");
        const d = /\\overline\{([A-Z]{2})\}\$는 원/.exec(p.content)?.[1] ?? "";
        near(g.angle(`${d[0]}O${d[1]}`), 180, "지름");
        if (p.content.includes("$P$")) {
          near(g.off("P", "AB") + g.off("P", "CD"), 0, "교점");
          expect(g.dist("OP") / g.dist("OA")).toBeGreaterThan(0.05);
        }
      });
    }
    expect(forms.size).toBe(4);
  });

  it("M3-067 · 접은 종이", () => {
    for (const p of problems("M3-067")) {
      const g = geometry(p);
      const { k } = readGiven(p, g);
      readMarks(p, g, k);
      const width = value(/폭이 \$([^$]*?)\\,/.exec(p.content)?.[1] ?? "");
      near(g.dist("KL") * k, width, "폭");
      const fold =
        /\\overline\{([A-Z]{2})\}\$를 접는/.exec(p.content)?.[1] ?? "";
      const third = "ABC"
        .replace(fold.charAt(0), "")
        .replace(fold.charAt(1), "");
      // 접힌 종이의 폭도 같다 — 두 변 QE, PF 는 평행하고 사이가 폭이다.
      near(g.off("F", `E${third}`) * k, width, "접힌 쪽의 폭");
      near(
        g.dist(fold.charAt(0) + third),
        g.dist(fold.charAt(1) + third),
        "이등변",
      );
      // 아랫변을 접는 선에 대하여 뒤집으면 접힌 변이 된다.
      const q =
        Math.abs(g.off(fold.charAt(0), `K${third}`)) < 1e-6
          ? fold.charAt(1)
          : fold.charAt(0);
      const other = fold.replace(q, "");
      near(g.angle(`L${q}${other}`), 180 - g.angle(`${other}${q}E`), "접은 각");
      if (p.content.includes("넓이")) {
        const [a, b, c] = [g.at("A"), g.at("B"), g.at("C")];
        const s =
          Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
        near(value(p.answer), s * k * k, p.content);
        expect(p.answer).toContain("^2");
      } else near(value(p.answer), g.dist(askedLength(p)) * k, p.content);
    }
  });

  it("M3-071 · 조건에 맞는 변량을 모두 찾아 새 표준편차를 셈한다", () => {
    const stats = (xs: readonly number[]) => {
      const m = xs.reduce((a, b) => a + b, 0) / xs.length;
      return [m, xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length] as const;
    };
    for (const p of problems("M3-071")) {
      const m =
        /자료 (.*)의 평균이 \$(\d+)\$이고 분산이 \$(\d+)\$일 때, \$(\d)\$개의 자료 (.*)의 표준편차/.exec(
          p.content,
        );
      if (!m) throw new Error(p.content);
      const list = (t = "") => [...t.matchAll(/\$([^$]+)\$/g)].map((v) => v[1]);
      const [before, after] = [list(m[1]), list(m[5])];
      const names = before.filter((v) => /[a-z]/.test(v ?? ""));
      expect(after.filter((v) => /[a-z]/.test(v ?? ""))).toEqual(names);
      expect([before.length, after.length]).toEqual([
        Number(m[4]),
        Number(m[4]),
      ]);
      const digits = (xs: typeof before) =>
        xs.filter((v) => /\d/.test(v ?? "")).map(Number);
      let found = 0;
      const walk = (xs: number[]) => {
        if (xs.length < names.length) {
          for (let v = -5; v <= 25; v += 1) walk([...xs, v]);
          return;
        }
        const [mean, variance] = stats([...xs, ...digits(before)]);
        if (
          Math.abs(mean - Number(m[2])) + Math.abs(variance - Number(m[3])) >
          1e-9
        )
          return;
        found += 1;
        near(
          value(p.answer),
          Math.sqrt(stats([...xs, ...digits(after)])[1]),
          p.content,
        );
      };
      walk([]);
      expect(found, p.content).toBeGreaterThan(0);
    }
  });
});

describe("midD — 오답과 해설", () => {
  it("오답 넷은 정답과도 서로도 값이 다르다", () => {
    for (const e of GAP2_MID_D)
      for (const p of problems(e.rpmType)) {
        const all = [p.answer, ...(p.distractors ?? [])].map((t) => value(t));
        expect(all).toHaveLength(5);
        all.forEach((a, i) =>
          all
            .slice(i + 1)
            .forEach((b) =>
              expect(Math.abs(a - b), p.content).toBeGreaterThan(1e-6),
            ),
        );
        expect(Math.min(...all), p.content).toBeGreaterThan(0);
      }
  });

  it("해설의 수로 된 등식은 모두 참이고, 마지막에 답이 나온다", () => {
    for (const e of GAP2_MID_D) {
      let seen = 0;
      for (const p of problems(e.rpmType)) {
        for (const [, body = ""] of p.solution.matchAll(/\$([^$]*=[^$]*)\$/g)) {
          const sides = body.split("=").map((side) => {
            const t = side.replace(/\\,\\mathrm\{cm\}(\^2)?/g, "");
            try {
              return latexValue(
                /\\(sin|cos|tan)/.test(t) ? t : t.replace(/\^\\circ/g, ""),
              );
            } catch {
              return null; // 점 · 변의 이름이 든 변
            }
          });
          const nums = sides.filter((v) => v !== null);
          for (const v of nums) near(v, nums[0] ?? v, `${e.rpmType} ${body}`);
          if (nums.length > 1) seen += 1;
        }
        const last = p.solution.split("\n").at(-1) ?? "";
        expect(last, p.solution).toContain(p.answer.replace(/\$/g, ""));
        expect(p.solution.split("\n").length).toBeGreaterThanOrEqual(3);
      }
      expect(seen, e.rpmType).toBeGreaterThan(0);
    }
  });
});
