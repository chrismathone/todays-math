/**
 * 중등 보강 2차 중3-1 서술형 여섯 갈래 — 발문만 읽는 독립 풀이 · 교정 · 조사 · 훼손 · 핵심 실수 · 객관식과의 겹침.
 */
import { describe, expect, it } from "vitest";
import { josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { m3Gap4bFamilies } from "@/lib/examStudy/families/reasoning/gap4b";
import { gap4bTargets } from "@/lib/examStudy/families/reasoning/gap4b/targets";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { quadSymKey } from "@/lib/middle/gap2/midJ";
import { strayTex } from "../helpers/strayTex";

const families = m3Gap4bFamilies;
const ints = (s: string) => [...s.matchAll(/-?\d+/g)].map((x) => Number(x[0]));
const byId = (tail: string) => families.find((f) => f.id.endsWith(tail))!;

/** 분수 TeX 를 수로 */
function texNum(t: string): number {
  const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  return f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : Number(t);
}

/** 097 발문의 두 식 */
const twoEquations = (content: string) =>
  [...content.matchAll(/\$(x\^\{2\}[^$]+)=0\$/g)].map((x) => x[1]) as [
    string,
    string,
  ];
/** 식에 k 를 넣은 뒤 x², x, 상수의 계수 */
function read(e: string, k: number) {
  const t = e.replace(/k/g, `(${k})`);
  const f = new Function(
    "x",
    `return ${t
      .replace(/x\^\{2\}/g, "x*x")
      .replace(/(\d)\(/g, "$1*(")
      .replace(/(\d|\))x/g, "$1*x")
      .replace(/(\d)\(/g, "$1*(")};`,
  ) as (x: number) => number;
  const c = f(0);
  const a2 = (f(1) + f(-1) - 2 * c) / 2;
  const b1 = (f(1) - f(-1)) / 2;
  return [a2, b1, c];
}
const at = (e: string, k: number, x: number) => {
  const [A, B, C] = read(e, k);
  return A * x * x + B * x + C;
};

/** 발문만 읽고 따로 푼다 — 생성기 코드를 쓰지 않는다. 답은 견주기 쉬운 수의 줄로. */
const independent: Record<string, (content: string) => number[]> = {
  "zero-leading-coefficient"(content) {
    // 이차방정식을 (A k + …) 로 읽지 않고, k 를 대어 근 r 을 갖는지와 이차항의 계수를 본다
    const eq = /이차방정식 \$(.+)=0\$의 한 근이 \$x=(-?\d+)\$/.exec(content)!;
    const r = Number(eq[2]);
    const lead = /^(k|\(k([+-]\d+)\))x/.exec(eq[1])!;
    const a = lead[2] ? -Number(lead[2]) : 0;
    const rest = eq[1].slice(lead[0].length + "^{2}".length);
    const b = Number(/^([+-]\d*)x/.exec(rest)![1].replace(/^([+-])$/, "$11"));
    const [s, t] = (() => {
      const h = /\+k\^\{2\}([+-]\d*)k([+-]\d+)$/.exec(rest)!;
      return [Number(h[1].replace(/^([+-])$/, "$11")), Number(h[2])];
    })();
    const out: number[] = [];
    for (let k = -30; k <= 30; k++) {
      const A = k - a;
      const C = k * k + s * k + t;
      if (A === 0) continue; // 이차방정식이 아니다
      if (A * r * r + b * r + C !== 0) continue;
      // 근을 실수로 구해 r 이 아닌 쪽
      const D = Math.sqrt(b * b - 4 * A * C);
      const xs = [(-b + D) / (2 * A), (-b - D) / (2 * A)];
      const other = Math.abs(xs[0] - r) < 1e-9 ? xs[1] : xs[0];
      out.push(k, Math.round(other * 1e6) / 1e6);
    }
    return out;
  },
  "common-root-all-values"(content) {
    const [e1, e2] = twoEquations(content);
    const out: number[] = [];
    for (let k = -30; k <= 30; k++) {
      const [A, B, C] = read(e1, k);
      const D = B * B - 4 * A * C;
      if (D < 0) continue;
      const roots = [
        (-B + Math.sqrt(D)) / (2 * A),
        (-B - Math.sqrt(D)) / (2 * A),
      ];
      const [P, Q, R] = read(e2, k);
      if (roots.some((x) => Math.abs(P * x * x + Q * x + R) < 1e-9))
        out.push(k);
    }
    return out;
  },
  "perfect-square-radicals"(content) {
    const rel = /\$a-b([<>])0\$/.exec(content)![1];
    const E = /일 때, \$(.+)\$에서/.exec(content)![1];
    const js = E.replace(/\\sqrt\{/g, "Math.sqrt(")
      .replace(/\}\}/g, "})")
      .replace(/\^\{2\}/g, "**2")
      .replace(/(\d)([ab])/g, "$1*$2")
      .replace(/ab/g, "a*b")
      .replace(/\}(?=[+-]|$)/g, ")");
    const f = new Function("a", "b", `return ${js};`) as (
      a: number,
      b: number,
    ) => number;
    // 조건에 맞는 두 점에서 일차식 Aa+Bb 를 되찾는다
    const [p1, p2] =
      rel === "<"
        ? [
            [-1.3, 0.7],
            [-0.6, 2.9],
          ]
        : [
            [0.7, -1.3],
            [2.9, -0.6],
          ];
    for (const [a, b] of [p1, p2])
      expect(a * b < 0 && (rel === "<" ? a - b < 0 : a - b > 0)).toBe(true);
    const det = p1[0] * p2[1] - p2[0] * p1[1];
    const A = (f(p1[0], p1[1]) * p2[1] - f(p2[0], p2[1]) * p1[1]) / det;
    const B = (p1[0] * f(p2[0], p2[1]) - p2[0] * f(p1[0], p1[1])) / det;
    return [Math.round(A * 1e6) / 1e6, Math.round(B * 1e6) / 1e6];
  },
  "rationalize-then-square"(content) {
    const [, num, den] = /\$x=\\dfrac\{(.+)\}\{(.+)\}\$일 때/.exec(content)!;
    const js = (t: string) => t.replace(/\\sqrt\{(\d+)\}/g, "Math.sqrt($1)");
    const x = (
      new Function(`return (${js(num)})/(${js(den)});`) as () => number
    )();
    const T = /\$([^$]+)\$의 값/.exec(content)![1];
    const [, A, B, C] = /^(\d*)x\^\{2\}([+-]\d*)x([+-]\d+)$/.exec(T)!;
    const v = Number(A || 1) * x * x + Number(B) * x + Number(C);
    return [Math.round(v * 1e6) / 1e6];
  },
  "quadrant-avoid-range"(content) {
    const [, A, B, Q] =
      /\$y=(-?\d*)x\^\{2\}([+-]\d+)x\+k\$의 그래프가 제\$(\d)\$사분면/.exec(
        content,
      )!;
    const a = A === "-" ? -1 : Number(A || 1);
    const b = Number(B);
    const sx = Q === "1" || Q === "4" ? 1 : -1;
    const sy = Q === "1" || Q === "2" ? 1 : -1;
    // 0.25 간격으로 k 를 대어 사분면 안의 점이 하나라도 생기는 첫 자리를 찾는다
    const inside = (k: number) => {
      for (let i = 1; i < 3000; i++) {
        const x = (sx * i) / 100;
        if (sy * (a * x * x + b * x + k) > 1e-9) return true;
      }
      return false;
    };
    const ok: number[] = [];
    for (let k = -50; k <= 50; k += 0.25) if (!inside(k)) ok.push(k);
    const edge = sy < 0 ? Math.min(...ok) : Math.max(...ok);
    return [sy, edge];
  },
  "fare-raise-amount"(content) {
    const n = ints(content.replace(/\$\d+\$원씩 올릴/, (s) => s));
    const [P, N, s, d] = n;
    const R = n[4] ?? 0;
    const sign = content.includes("줄었다")
      ? -1
      : content.includes("늘어나게")
        ? 1
        : 0;
    const best: number[] = [];
    for (let x = s; x <= 100 * s; x += s) {
      const cust = N - (d * x) / s;
      if (cust <= 0) break;
      if ((P + x) * cust - P * N === sign * R) best.push(x);
    }
    // 손님이 더 많은 쪽 = 적게 올린 쪽
    return [Math.min(...best)];
  },
};

function answerNumbers(id: string, answer: string): number[] {
  if (id.endsWith("zero-leading-coefficient")) {
    const [, k, x] = /^\$k=(-?\d+)\$, \$x=(.+)\$$/.exec(answer)!;
    return [Number(k), Math.round(texNum(x) * 1e6) / 1e6];
  }
  if (id.endsWith("perfect-square-radicals")) {
    const [, A, B] = /^\$(-?\d*)a([+-]\d*)b\$$/.exec(answer)!;
    const c = (s: string) =>
      s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);
    return [c(A), c(B)];
  }
  if (id.endsWith("quadrant-avoid-range")) {
    const [, rel, v] = /^\$k\\(ge|le) (-?\d+)\$$/.exec(answer)!;
    return [rel === "ge" ? -1 : 1, Number(v)];
  }
  return ints(answer);
}

describe("중등 보강 2차 중3-1 서술형", () => {
  it("여섯 갈래가 모두 등록되고 그 소단원의 개념 닻이 있다", () => {
    expect(families).toHaveLength(6);
    for (const f of families) {
      expect(
        reasoningAuthors.some((a) => a.id === f.id),
        f.id,
      ).toBe(true);
      expect(gap4bTargets[f.id]?.length, f.id).toBeGreaterThan(0);
      expect(conceptsOfStrategy(f.id)).toEqual(gap4bTargets[f.id]);
      expect(f.directSelectionOnly).toBe(true);
      expect(f.cases).toHaveLength(4);
    }
  });

  for (const f of families) {
    const tail = f.id.replace("reasoning-m3-gap4-", "");
    it(`${f.title} · 독립 풀이 · 교정 · 조사`, () => {
      for (const c of f.cases) {
        expect(f.solve(c.content, c.figureSpec), c.content).toBe(c.answer);
        expect(answerNumbers(f.id, c.answer), c.content).toEqual(
          independent[tail]!(c.content),
        );
        const { changes } = proofreadReasoningCase(f, c);
        expect(changes, c.content).toEqual([]);
        const text = [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((x) => Object.values(x)),
        ].join("\n");
        expect(josaFaults(text), c.content).toEqual([]);
        for (const t of text.split("\n")) expect(strayTex(t), t).toEqual([]);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        for (const step of c.steps) expect(step).toMatch(/다\.$/);
        expect(c.content).toMatch(/설명하시오\.$/);
      }
      expect(new Set(f.cases.map((c) => c.answer)).size).toBe(4);
      expect(new Set(f.cases.map((c) => c.branch)).size).toBe(4);
    });

    it(`${f.title} · 한 바퀴 검증과 훼손`, () => {
      const family = createReasoningFamily(f);
      const rows = f.cases.map((_, i) => family.generate(0, i));
      for (const row of rows) {
        expect(verifyDraft(family, row).errors, row.content).toEqual([]);
        const { content } = row;
        for (const damage of [
          content.slice(0, -1),
          content + " 단, 다른 값도 허용한다.",
          content.replace(/\d+/, "0"),
        ])
          expect(() => {
            const got = f.solve(damage);
            if (got === row.answer) throw Error("같은 답");
          }, damage).toThrow();
        expect(() => f.solve(content, { version: 2 } as never)).toThrow();
        expect(family.verify({ ...row, answer: "생략" }).valid).toBe(false);
      }
    });
  }

  it("핵심 실수를 하면 답이 달라진다", () => {
    // 008 — 버려야 할 k 를 남기면 k 가 정답과 다르다
    for (const c of byId("zero-leading-coefficient").cases) {
      const a = Number(c.parameters.a);
      expect(ints(c.answer)[0]).not.toBe(a);
    }
    // 097 — 한 경우만 보면 값의 집합이 다르다
    for (const c of byId("common-root-all-values").cases) {
      const vals = ints(c.answer.replace(/^\$k=/, ""));
      expect(vals.length).toBeGreaterThanOrEqual(2);
    }
    // 040 — 부호를 안 보고 꺼낸 식(오류 예시)이 정답과 다르다
    for (const c of byId("perfect-square-radicals").cases) {
      const naive = /\$([^$]+)\$라고 했다\.$/.exec(c.methods[1].error)![1];
      expect(`$${naive}$`).not.toBe(c.answer);
    }
    // 101 — c² 을 빠뜨린 관계식의 값이 정답과 다르다
    for (const c of byId("rationalize-then-square").cases) {
      const wrong = /\$x\^\{2\}[^$]*=(-?\d+)\$/.exec(c.methods[1].error)![1];
      expect(Number(wrong)).not.toBe(ints(c.answer)[0]);
    }
    // 023 — 다른 쪽 조건(꼭짓점 · y절편)으로 낸 범위가 정답과 다르다
    for (const c of byId("quadrant-avoid-range").cases) {
      const wrong = /\$(k\\[gl]e -?\d+)\$(?:이)?라 했다/.exec(
        c.methods[1].error,
      )![1];
      expect(`$${wrong}$`).not.toBe(c.answer);
    }
    // 067 — 버릴 해를 고르면 올린 금액이 0 · 음수 · 다른 값
    for (const c of byId("fare-raise-amount").cases)
      expect(ints(c.answer)[0]).toBeGreaterThan(0);
  });

  it("채점 기준의 다른 풀이로 실제로 풀면 같은 답이 나온다", () => {
    // 097 — 둘째 식을 k 에 대하여 풀어(k = −(x²+Bx+d)/c) 첫째 식에 넣으면 x 의 삼차식
    for (const c of byId("common-root-all-values").cases) {
      expect(c.methods[0].alternative).toContain("$k$에 대하여 풀어");
      const [e1, e2] = twoEquations(c.content);
      const [, B, d] = read(e2, 0);
      const cK = read(e2, 1)[2] - d;
      const kOf = (x: number) => -(x * x + B * x + d) / cK;
      const g = (x: number) => cK * at(e1, kOf(x), x); // 삼차식
      // 계수(정수): 넉 점의 값에서 되찾는다
      const [g0, g1, gm, g2] = [0, 1, -1, 2].map(g);
      const a2 = (g1 + gm) / 2 - g0;
      const s = (g1 - gm) / 2; // a1 + a3
      const t = (g2 - g0 - 4 * a2) / 2; // a1 + 4a3
      const a3 = (t - s) / 3;
      const raw = [a3, a2, s - a3, g0];
      for (const v of raw)
        expect(Math.abs(v - Math.round(v))).toBeLessThan(1e-9);
      let poly3 = raw.map(Math.round);
      expect(poly3[0]).not.toBe(0); // 정말 삼차
      // 정수근으로 조립제법을 되풀이해 상수만 남으면 모두 인수분해된 것
      const roots: number[] = [];
      for (let x = -40; x <= 40; x++) {
        for (;;) {
          if (poly3.length < 2) break;
          const q = [poly3[0]!];
          for (let i = 1; i < poly3.length; i++)
            q.push(poly3[i]! + q[i - 1]! * x);
          if (q.at(-1) !== 0) break;
          roots.push(x);
          poly3 = q.slice(0, -1);
        }
      }
      expect(poly3, c.content).toHaveLength(1);
      const ks = [...new Set(roots.map(kOf))].sort((x, y) => x - y);
      expect(ks, c.content).toEqual(ints(c.answer.replace(/^\$k=/, "")));
    }
    // 023 — y=k 인 두 점의 한가운데가 해설의 축과 같다
    for (const c of byId("quadrant-avoid-range").cases) {
      expect(c.methods[0].alternative).toContain("한가운데를 지나는 직선");
      const [a, b] = ((s) => [Number(s[1] || 1), Number(s[2])])(
        /\$y=(-?\d*)x\^\{2\}([+-]\d+)x\+k\$/.exec(
          c.content.replace("y=-x", "y=-1x"),
        )!,
      );
      const mid = (0 + -b / a) / 2;
      const axis = Number(/축은 직선 \$x=(-?\d+)\$/.exec(c.steps[0])![1]);
      expect(mid, c.content).toBe(axis);
      // 축을 쓰지 않는 풀이: 그 쪽의 x 에서 ax²+bx 의 부호가 글과 같다
      const noAxis = /\$x([<>])0\$이면 \$[^$]+([<>])0\$이므로/.exec(
        c.methods[0].alternative,
      );
      if (noAxis) {
        const x = noAxis[1] === ">" ? 0.3 : -0.3;
        for (const t of [x, x * 7, x * 40])
          expect(Math.sign(a * t * t + b * t)).toBe(noAxis[2] === ">" ? 1 : -1);
      }
    }
  });

  it("채점 기준의 말이 그 문항의 조건과 맞는다", () => {
    // 097 — «같은 값» 말은 두 경우의 값이 실제로 겹칠 때만
    for (const c of byId("common-root-all-values").cases) {
      const [, e2] = twoEquations(c.content);
      const p = -Number(/\(k([+-]\d+)\)x/.exec(c.content)![1]);
      const fromP: number[] = [];
      const fromNeg: number[] = [];
      for (let k = -30; k <= 30; k++) {
        if (Math.abs(at(e2, k, p)) < 1e-9) fromP.push(k);
        if (Math.abs(at(e2, k, -k)) < 1e-9) fromNeg.push(k);
      }
      const overlap = fromP.some((k) => fromNeg.includes(k));
      const words = Object.values(c.methods[1]).join(" ");
      expect(/한 번만|두 번/.test(words), c.content).toBe(overlap);
    }
    // 008 — «k=0 을 빠뜨리고»는 버리는 값이 0 일 때만
    for (const c of byId("zero-leading-coefficient").cases) {
      const words = Object.values(c.methods[0]).join(" ");
      expect(words.includes("$k=0$을 빠뜨리고"), c.content).toBe(
        /이차방정식 \$kx/.test(c.content),
      );
    }
    // 067 — «y=0 을 빠뜨렸다»는 y=0 이 해일 때만(총액이 같을 때)
    for (const c of byId("fare-raise-amount").cases) {
      const words = Object.values(c.methods[1]).join(" ");
      expect(words.includes("$y=0$을 빠뜨렸다"), c.content).toBe(
        c.content.includes("과 같았다"),
      );
      // 정하려는 일이면 «올릴», 이미 한 일이면 «올린»
      const will = c.content.includes("정하려고 한다");
      expect(c.content.includes(will ? "올릴 금액" : "올린 금액")).toBe(true);
      expect(c.steps.at(-1)!.includes(will ? "올릴 금액" : "올린 금액")).toBe(
        true,
      );
    }
    // 040 — 만점은 두 조건에서 부호를 얻는 까닭까지
    for (const c of byId("perfect-square-radicals").cases)
      expect(c.methods[1].full).toMatch(/^\$ab<0\$, \$a-b[<>]0\$에서 /);
  });

  it("객관식 · 단답과 수가 겹치지 않는다", () => {
    // 023 — 객관식 여섯 줄의 대칭 열쇠
    const mcq = [
      [3, -18, 4],
      [1, 10, 3],
      [2, 8, 4],
      [-2, 12, 1],
      [-1, -6, 2],
      [-2, 4, 2],
    ].map(([a, b, Q]) => quadSymKey(a, b, Q));
    for (const c of byId("quadrant-avoid-range").cases) {
      const { a, b, Q } = c.parameters as { a: number; b: number; Q: number };
      expect(mcq).not.toContain(quadSymKey(a, b, Q));
    }
    // 101 — 객관식의 (m, c)
    const vals = [
      [5, 2],
      [10, 3],
      [7, 2],
      [10, -2],
      [6, -2],
      [3, 1],
    ].map((x) => x.join(","));
    for (const c of byId("rationalize-then-square").cases)
      expect(vals).not.toContain(`${c.parameters.m},${c.parameters.c}`);
    // 097 · 008 — 객관식 줄
    for (const c of byId("common-root-all-values").cases)
      expect(["4,-2", "1,-2", "4,-3"]).not.toContain(
        `${c.parameters.p},${c.parameters.c}`,
      );
    for (const c of byId("zero-leading-coefficient").cases)
      expect(["3,7,2", "1,2,-3", "3,4,-2"]).not.toContain(
        `${c.parameters.a},${c.parameters.be},${c.parameters.r}`,
      );
  });
});
