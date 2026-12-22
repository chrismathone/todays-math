/**
 * 중2 도형 보강 2차 — 답을 **그림의 좌표에서 다시 잰다.**
 *
 * ⑴ 발문이 말한 길이 · 각 · 평행 · 수직 · 같은 길이가 좌표에서 그대로 성립하는가
 * ⑵ 외심 · 내심 · 중점 · 수선의 발 · 접기가 좌표에서 정말 그것인가
 * ⑶ 묻는 길이 · 각 · 넓이 · 둘레를 좌표에서 재면 정답인가
 * 생성기의 식도 `facts` 도 쓰지 않는다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_MID_B } from "@/lib/middle/gap2/midB";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const IDS = [
  "M2-006",
  "M2-009",
  "M2-013",
  "M2-019",
  "M2-022",
  "M2-023",
  "M2-028",
  "M2-029",
  "M2-030",
  "M2-036",
  "M2-040",
  "M2-048",
  "M2-055",
  "M2-060",
  "M2-061",
  "M2-063",
  "M2-071",
  "M2-073",
  "M2-074",
  "M2-080",
];

describeGapPages("midB", GAP2_MID_B, IDS);

type P = { x: number; y: number };
type RawPoint = readonly [number, number] | P;
type Spec = {
  points: Record<string, RawPoint>;
  segments: Record<string, { points: string[] }>;
  angles?: Record<string, { vertex: string; points: string[]; label?: string }>;
  dimensions?: Record<string, { points: string[]; label: string }>;
  circles?: Record<string, { center: string; radius: number }>;
};

/** 그림 하나를 재는 자. */
class Ruler {
  readonly spec: Spec;
  constructor(p: GapProblem) {
    expect(p.figureSpec, "그림이 없다").toBeTruthy();
    this.spec = p.figureSpec as Spec;
  }
  at(name: string): P {
    const raw = this.spec.points[name];
    if (!raw) throw new Error(`그림에 점 ${name} 이 없다`);
    return "x" in raw ? raw : { x: raw[0], y: raw[1] };
  }
  /** 두 점 사이 — 그림 단위. */
  d(seg: string): number {
    const [a, b] = [this.at(seg.charAt(0)), this.at(seg.charAt(1))];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  angle(name: string): number {
    let [p, v, q] = name.split("");
    if (name.length === 1) {
      // 다각형의 한 각 — 이웃한 꼭짓점은 ABCD(또는 ABC) 차례에서 온다.
      const ring = "D" in this.spec.points && this.isQuad() ? "ABCD" : "ABC";
      const i = ring.indexOf(name);
      v = name;
      p = ring.charAt((i + ring.length - 1) % ring.length);
      q = ring.charAt((i + 1) % ring.length);
    }
    if (!p || !v || !q) throw new Error(`각 이름을 못 읽는다: ${name}`);
    const [a, o, b] = [this.at(p), this.at(v), this.at(q)];
    const cos =
      ((a.x - o.x) * (b.x - o.x) + (a.y - o.y) * (b.y - o.y)) /
      (Math.hypot(a.x - o.x, a.y - o.y) * Math.hypot(b.x - o.x, b.y - o.y));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  }
  isQuad(): boolean {
    const names = Object.values(this.spec.segments).map((s) =>
      [...s.points].sort().join(""),
    );
    const joins = (t: string) => names.includes(t);
    return joins("AB") && joins("BC") && joins("CD") && joins("AD");
  }
  area(poly: string): number {
    const ps = poly.split("").map((n) => this.at(n));
    let s = 0;
    ps.forEach((a, i) => {
      const b = ps[(i + 1) % ps.length];
      if (b) s += a.x * b.y - a.y * b.x;
    });
    return Math.abs(s) / 2;
  }
  /** 두 선분이 이루는 방향의 외적(정규화) — 0 이면 평행. */
  cross(s: string, t: string): number {
    const [a, b] = [this.at(s.charAt(0)), this.at(s.charAt(1))];
    const [c, d] = [this.at(t.charAt(0)), this.at(t.charAt(1))];
    return (
      ((b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x)) /
      (this.d(s) * this.d(t))
    );
  }
  dot(s: string, t: string): number {
    const [a, b] = [this.at(s.charAt(0)), this.at(s.charAt(1))];
    const [c, d] = [this.at(t.charAt(0)), this.at(t.charAt(1))];
    return (
      ((b.x - a.x) * (d.x - c.x) + (b.y - a.y) * (d.y - c.y)) /
      (this.d(s) * this.d(t))
    );
  }
  /** 점과 직선 사이의 거리. */
  toLine(p: string, s: string): number {
    return (2 * this.area(p + s)) / this.d(s);
  }

  // ── 구조 ──
  same(a: number, b: number, why: string) {
    expect(Math.abs(a - b) / Math.max(a, b), why).toBeLessThan(1e-5);
  }
  on(p: string, s: string) {
    this.same(
      this.d(p + s.charAt(0)) + this.d(p + s.charAt(1)),
      this.d(s),
      `${p} 는 선분 ${s} 위`,
    );
  }
  midpoint(m: string, s: string) {
    this.on(m, s);
    this.same(this.d(m + s.charAt(0)), this.d(m + s.charAt(1)), `${m} 중점`);
  }
  foot(h: string, p: string, s: string) {
    this.on(h, s);
    expect(Math.abs(this.dot(p + h, s)), `${p}${h}⊥${s}`).toBeLessThan(1e-5);
  }
  parallelogram() {
    expect(Math.abs(this.cross("AB", "DC"))).toBeLessThan(1e-6);
    expect(Math.abs(this.cross("AD", "BC"))).toBeLessThan(1e-6);
  }
  circumcenter() {
    this.same(this.d("OA"), this.d("OB"), "OA=OB");
    this.same(this.d("OB"), this.d("OC"), "OB=OC");
  }
  incenter() {
    this.same(this.toLine("I", "AB"), this.toLine("I", "BC"), "내심");
    this.same(this.toLine("I", "BC"), this.toLine("I", "CA"), "내심");
    this.same(this.angle("BAI"), this.angle("CAI"), "내심은 안에 있다");
  }
}

const NUM = String.raw`(?:\d+(?:\.\d+)?)`;
const all = (text: string, re: string) => [
  ...text.matchAll(new RegExp(re, "g")),
];

/** 발문과 그림의 글자가 말한 것이 좌표에서 성립하는지 보고, 1cm 의 그림 길이를 돌려준다. */
function givens(p: GapProblem, r: Ruler): number | null {
  const scales: number[] = [];
  for (const m of all(
    p.content,
    String.raw`\\overline\{(\w\w)\}=(${NUM})\\,\\mathrm\{cm\}`,
  ))
    scales.push(r.d(m[1] ?? "") / Number(m[2]));
  for (const d of Object.values(r.spec.dimensions ?? {})) {
    const m = new RegExp(`^(${NUM}) cm$`).exec(d.label);
    if (m) scales.push(r.d(d.points.join("")) / Number(m[1]));
  }
  for (const s of scales) r.same(s, scales[0] ?? 0, `축척 ${p.content}`);

  for (const m of all(p.content, String.raw`\\angle (\w+)=(${NUM})\^\\circ`))
    expect(r.angle(m[1] ?? ""), `${m[0]} ${p.content}`).toBeCloseTo(
      Number(m[2]),
      3,
    );
  for (const a of Object.values(r.spec.angles ?? {})) {
    const m = new RegExp(`^(${NUM})°$`).exec(a.label ?? "");
    const [s, t] = a.points;
    if (m)
      expect(r.angle(`${s}${a.vertex}${t}`), a.label).toBeCloseTo(
        Number(m[1]),
        3,
      );
  }
  // 같은 길이 · 같은 각 · 평행 · 수직
  for (const m of all(
    p.content,
    String.raw`\\overline\{\w\w\}(?:=\\overline\{\w\w\})+`,
  )) {
    const names = all(m[0], String.raw`\{(\w\w)\}`).map((x) => x[1] ?? "");
    for (const n of names) r.same(r.d(n), r.d(names[0] ?? ""), m[0]);
  }
  for (const m of all(p.content, String.raw`\\angle (\w{3})=\\angle (\w{3})`))
    expect(r.angle(m[1] ?? "")).toBeCloseTo(r.angle(m[2] ?? ""), 3);
  for (const m of all(
    p.content,
    String.raw`\\overline\{\w\w\}(?:\\parallel\\overline\{\w\w\})+`,
  )) {
    const names = all(m[0], String.raw`\{(\w\w)\}`).map((x) => x[1] ?? "");
    for (const n of names)
      expect(Math.abs(r.cross(n, names[0] ?? "")), m[0]).toBeLessThan(1e-6);
  }
  for (const m of all(
    p.content,
    String.raw`\\overline\{(\w\w)\}\\perp\\overline\{(\w\w)\}`,
  ))
    expect(Math.abs(r.dot(m[1] ?? "", m[2] ?? "")), m[0]).toBeLessThan(1e-5);
  return scales[0] ?? null;
}

const value = (answer: string) =>
  latexValue(
    answer
      .replace(/\$/g, "")
      .replace(/\\,\\mathrm\{cm\}(?:\^2)?/, "")
      .replace(/\^\\circ/, ""),
  );

/** 일차식 글자 `3x-9` 가 `v` 가 되는 문자의 값 — 두 점을 넣어 푼다. */
function solveLinear(expr: string, letter: string, v: number): number {
  const f = (t: number) => latexValue(expr, { [letter]: t });
  return (v - f(0)) / (f(1) - f(0));
}

/** 발문이 묻는 것을 좌표에서 잰다. */
function measure(p: GapProblem, r: Ruler, scale: number | null): number {
  const cm = () => {
    if (scale === null) throw new Error(`길이의 기준이 없다: ${p.content}`);
    return scale;
  };
  const asks = p.content.split("\n").join(" ");
  const len = /\$\\overline\{(\w\w)\}\$의 길이를 구하시오/.exec(asks);
  if (len) {
    const seg = len[1] ?? "";
    for (const d of Object.values(r.spec.dimensions ?? {}))
      expect([...d.points].sort().join(""), "답이 그림에 적혔다").not.toBe(
        [...seg].sort().join(""),
      );
    return r.d(seg) / cm();
  }
  const ang = /\$\\angle (\w+)\$의 크기를 구하시오/.exec(asks);
  if (ang) {
    const name = ang[1] ?? "";
    for (const a of Object.values(r.spec.angles ?? {}))
      if (a.label)
        expect(
          a.vertex === name.charAt(name.length === 1 ? 0 : 1) &&
            a.points.every((q) => name.includes(q)),
          "답이 그림에 적혔다",
        ).toBe(false);
    return r.angle(name);
  }
  if (/둘레의 길이를 구하시오/.test(asks)) {
    const ring = asks.includes("평행사변형") ? "ABCD" : "ABC";
    const total = ring
      .split("")
      .reduce((s, c, i) => s + r.d(c + ring.charAt((i + 1) % ring.length)), 0);
    return total / cm();
  }
  const area = /(?:\\triangle |사각형 \$)(\w+)\$의 넓이를 구하시오/.exec(asks);
  if (area) {
    const given =
      /\\triangle (\w+)\$의 넓이가 \$(\d+)\\,\\mathrm\{cm\}\^2\$/.exec(asks);
    const unit = given ? r.area(given[1] ?? "") / Number(given[2]) : cm() ** 2;
    return r.area(area[1] ?? "") / unit;
  }
  // x 또는 x+y — 글자가 붙은 치수 · 각 · 발문의 식에서 찾는다.
  const found: Record<string, number> = {};
  for (const d of Object.values(r.spec.dimensions ?? {})) {
    const m = /^\(?([^()]*([xy])[^()]*?)\)? cm$/.exec(d.label);
    if (m)
      found[m[2] ?? ""] = solveLinear(
        m[1] ?? "",
        m[2] ?? "",
        r.d(d.points.join("")) / cm(),
      );
  }
  for (const m of all(
    asks,
    // `AB=(3x-9) cm` 또는 괄호 없는 `AB=x cm`
    String.raw`\\overline\{(\w\w)\}=\(?([^()\\=]*([xy])[^()\\=]*)\)?\\,`,
  ))
    found[m[3] ?? ""] = solveLinear(
      m[2] ?? "",
      m[3] ?? "",
      r.d(m[1] ?? "") / cm(),
    );
  for (const m of all(asks, String.raw`\\angle (\w+)=([xy])\^\\circ`))
    found[m[2] ?? ""] = r.angle(m[1] ?? "");
  const { x, y } = found;
  if (x === undefined) throw new Error(`묻는 것을 못 찾았다: ${asks}`);
  if (!asks.includes("$x+y$")) return x;
  if (y === undefined) throw new Error(`y 가 없다: ${asks}`);
  return x + y;
}

/** 유형마다 발문이 말로 정한 점이 좌표에서 정말 그 점인가. */
const STRUCTURE: Record<string, (r: Ruler, content: string) => void> = {
  "M2-006": (r, c) => {
    r.circumcenter();
    expect(r.angle("ABC") > 90).toBe(c.includes("둔각"));
  },
  "M2-009": (r) => {
    r.on("D", "BC");
    r.on("E", "AB");
  },
  "M2-013": (r, c) => {
    r.on("D", "AB");
    if (c.includes("$E$")) r.on("E", "AC");
  },
  "M2-019": (r) => {
    r.on("E", "AB");
    r.on("F", "DC");
    expect(r.d("BC")).toBeGreaterThan(r.d("AD"));
  },
  "M2-022": (r, c) => {
    r.parallelogram();
    if (c.includes("$O$")) {
      r.on("O", "AC");
      r.on("O", "BD");
    }
  },
  "M2-023": (r, c) => {
    r.parallelogram();
    r.same(r.d("AB"), r.d("BC"), "정사각형");
    expect(r.angle("ABC")).toBeCloseTo(90, 4);
    const parts = ["EAB", "EBC", "ECD", "EDA"].map((t) => r.area(t));
    const sum = parts.reduce((s, v) => s + v, 0);
    expect(sum > r.area("ABCD") * 1.0001).toBe(c.includes("외부"));
  },
  "M2-028": (r) => {
    r.midpoint("M", "BC");
    r.foot("D", "A", "BC");
    r.foot("E", "D", "AM");
  },
  "M2-029": (r) => r.foot("H", "A", "BC"),
  "M2-030": (r, c) => {
    r.parallelogram();
    if (c.includes("\\angle B$의")) {
      r.same(r.angle("ABF"), r.angle("CBF"), "이등분");
      r.on("E", "AD");
      r.on("E", "BF");
      r.on("D", "CF");
    } else {
      r.same(r.angle("BAF"), r.angle("DAF"), "이등분");
      r.on("E", "BC");
      r.on("E", "AF");
      r.on("C", "DF");
    }
  },
  "M2-036": (r, c) => {
    r.midpoint("D", "BC");
    r.on("G", "AD");
    r.same(r.area("GAB"), r.area("GBC"), "무게중심");
    if (c.includes("$P$")) {
      r.midpoint("M", "AB");
      r.midpoint("N", "AC");
      r.on("P", "AD");
      r.on("P", "MN");
    } else {
      r.midpoint("E", "AC");
      r.midpoint("F", "DC");
    }
  },
  "M2-040": (r) => r.foot("H", "B", "AC"),
  "M2-048": (r, c) => {
    r.circumcenter();
    r.incenter();
    const cond = /\\angle A([<>])60/.exec(c);
    if (cond) expect(r.angle("BAC") < 60).toBe(cond[1] === "<");
  },
  "M2-055": (r, c) => {
    if (c.includes("$O$")) {
      r.on("O", "AC");
      r.on("O", "BD");
    } else if ("E" in r.spec.points) {
      r.on("D", "AB");
      r.on("E", "AC");
      // 평행이면 그림만 보고 답이 나온다.
      expect(Math.abs(r.cross("DE", "BC"))).toBeGreaterThan(0.03);
    } else r.on("D", "BC");
  },
  "M2-060": (r, c) => {
    touching(r);
    const m = /반지름의 길이가 \$(\d+)\\/.exec(c);
    const af = /\\overline\{AF\}=(\d+)\\/.exec(c);
    if (m && af)
      r.same(r.d("IE") / Number(m[1]), r.d("AF") / Number(af[1]), "반지름");
  },
  "M2-061": (r) => {
    r.circumcenter();
    r.incenter();
    r.on("O", "AD");
    r.on("I", "AE");
    r.on("D", "BC");
    r.on("E", "BC");
  },
  "M2-063": (r) => {
    r.parallelogram();
    r.on("O", "AC");
    r.on("O", "BD");
  },
  "M2-071": (r) => {
    touching(r);
    const [a, b, c] = [r.angle("BAC"), r.angle("ABC"), r.angle("ACB")];
    for (const v of [a, b, c]) expect(Math.abs(v - 90)).toBeGreaterThan(0.5);
  },
  "M2-073": (r, c) => {
    r.parallelogram();
    if (c.includes("\\overline{CD}$의 중점")) {
      r.midpoint("E", "CD");
      r.foot("H", "A", "BE");
    } else {
      r.midpoint("E", "AD");
      r.foot("H", "B", "CE");
    }
  },
  "M2-074": (r) => {
    r.midpoint("D", "AB");
    r.midpoint("E", "AC");
    r.on("G", "BE");
    r.on("G", "CD");
  },
  "M2-080": (r, c) => {
    r.same(r.d("AB"), r.d("BC"), "정삼각형");
    r.same(r.d("BC"), r.d("CA"), "정삼각형");
    r.on("D", "AB");
    r.on("E", "BC");
    r.on("F", "AC");
    r.same(r.d("AD"), r.d("ED"), "접기");
    r.same(r.d("AF"), r.d("EF"), "접기");
    const side = /한 변의 길이가 \$(\d+)\\/.exec(c);
    const bd = /\\overline\{BD\}=(\d+)\\/.exec(c);
    if (side && bd)
      r.same(r.d("AB") / Number(side[1]), r.d("BD") / Number(bd[1]), "한 변");
  },
};

function touching(r: Ruler) {
  r.incenter();
  r.foot("D", "I", "AB");
  r.foot("E", "I", "BC");
  r.foot("F", "I", "CA");
  for (const c of Object.values(r.spec.circles ?? {}))
    r.same(c.radius, r.d("IE"), "내접원의 반지름");
  expect(Object.keys(r.spec.circles ?? {})).toHaveLength(1);
}

describe("midB — 그림의 좌표로 다시 잰 값", () => {
  it.each(GAP2_MID_B.map((e) => [e.rpmType, e] as const))("%s", (id, e) => {
    const check = STRUCTURE[id];
    if (!check) throw new Error(`${id} 의 구조 검사가 없다`);
    for (let i = 0; i < 150; i += 1) {
      const p = makeGap(e, i * 13 + 5);
      const r = new Ruler(p);
      const scale = givens(p, r);
      check(r, p.content);
      const want = measure(p, r, scale);
      const got = value(p.answer);
      expect(
        Math.abs(got - want) / want,
        `${p.content}\n답 ${p.answer} · 잰 값 ${want}`,
      ).toBeLessThan(2e-5);
      // 해설의 마지막 줄이 정답으로 끝난다.
      const tail = p.solution.split("\n").at(-1) ?? "";
      expect(tail).toContain(
        p.answer.replace(/\$/g, "").replace(/\\,\\mathrm\{cm\}(?:\^2)?/, ""),
      );
    }
  });
});
