/**
 * 중등 보강 4차 서술형 다섯 갈래 — 발문만 읽는 독립 풀이 · 훼손 · 1차 객관식·단답과의 겹침.
 */
import { describe, expect, it } from "vitest";
import { josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m2Gap4Families,
  m3Gap4Families,
} from "@/lib/examStudy/families/reasoning/gap4";
import { gap4Targets } from "@/lib/examStudy/families/reasoning/gap4/targets";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { strayTex } from "../helpers/strayTex";

const families = [...m2Gap4Families, ...m3Gap4Families];
const nums = (s: string) => [...s.matchAll(/\d+/g)].map((x) => Number(x[0]));

/** 발문만 읽고 따로 푼다 — 생성기 코드를 쓰지 않는다. 답은 비교하기 쉬운 수의 줄로. */
const independent: Record<string, (content: string) => number[]> = {
  "reasoning-m2-gap4-finite-decimal-condition"(content) {
    const [a, b, c, d] = nums(content);
    const out: number[] = [];
    for (let k = 1; k <= 9; k++) {
      // 해를 소수로 펼쳐 50 자리 안에 끝나면 유한소수
      let num = k + d - b;
      const den = a - c;
      let finite = false;
      for (let i = 0; i < 50; i++) {
        num = (num % den) * 10;
        if (num === 0) {
          finite = true;
          break;
        }
      }
      if (finite) out.push(k);
    }
    return out;
  },
  "reasoning-m3-gap4-incenter-bisector-arcs"(content) {
    // 꼴마다 ∠A 를 되찾는다 — ∠BAC · ∠BIC · (반지름, 두 호의 합)
    const bac = /BAC\}=(\d+)\^/.exec(content);
    const bic = /BIC\}=(\d+)\^/.exec(content);
    const rad = /반지름의 길이가 \$(\d+)/.exec(content);
    let A: number;
    if (bac) A = Number(bac[1]);
    else if (bic) A = 2 * (Number(bic[1]) - 90);
    else {
      const R = Number(rad![1]);
      const L = /합이 \$(?:\\dfrac\{(\d+)\}\{(\d+)\}|(\d*))\\pi/.exec(content)!;
      const len = L[1] ? Number(L[1]) / Number(L[2]) : Number(L[3] || 1);
      A = 180 - (len * 180) / R;
    }
    // 임의의 ∠B 두 개로 실제 원 위에 점을 놓아 호의 비를 잰다 — 답이 ∠B 와 무관한지도 본다
    const ratios = [0.3, 0.6].map((t) => {
      const B = (180 - A) * t;
      const C = 180 - A - B;
      // 원 위 위치(중심각): A=0, B=2C, C=2C+2A, 한 바퀴 360
      const posB = 2 * C;
      const posC = posB + 2 * A;
      const P = posB / 2; // CI 의 연장 — 호 AB(C 제외, 0~2C) 의 중점
      const Q = (posC + 360) / 2; // BI 의 연장 — 호 CA(B 제외, 2C+2A~360) 의 중점
      const arcPA = P; // P 에서 A 까지(C 를 지나지 않음)
      const arcCQ = Q - posC;
      return (arcPA + arcCQ) / 360;
    });
    expect(Math.abs(ratios[0] - ratios[1])).toBeLessThan(1e-9);
    if (!bac && !bic) return [A];
    if (rad) {
      // 점 A 를 지나는 호 PQ = 호 PA + 호 AQ(= 호 CQ) — 길이를 π 로 나눈 값
      return [Math.round(2 * Number(rad[1]) * ratios[0] * 1e6) / 1e6];
    }
    return [Math.round(ratios[0] * 360)];
  },
  "reasoning-m3-gap4-chained-incircles"(content) {
    const s = nums(content).filter((_, i) => i % 1 === 0);
    const sides = s.slice(-5);
    // 접선의 길이 a 를 미지수로 두고 b1..b5 를 차례로 풀어 a+b5
    const a = 0;
    let b = sides[0] - a;
    for (let i = 1; i < 5; i++) b = sides[i] - b;
    return [a + b];
  },
  "reasoning-m3-gap4-right-triangle-sine-ratio"(content) {
    const [p, q] = nums(
      content.slice(content.indexOf("sin \\mathrm{A}:") + 15),
    );
    const H = /AB\}\}=(\d*)(?:\\sqrt\{(\d+)\})?\\,/.exec(content)!;
    const h = Number(H[1] || 1) * Math.sqrt(Number(H[2] ?? 1));
    const k = Math.round((h / Math.hypot(p, q)) * 1e9) / 1e9;
    return [p * k, q * k, (p * k * q * k) / 2];
  },
  "reasoning-m3-gap4-parallelogram-diagonal-two-positions"(content) {
    const [A, c, bd] = nums(
      content
        .slice(content.indexOf("="))
        .replace("\\sqrt{2}", "")
        .replace("\\sqrt{3}", ""),
    );
    const ab = A === 45 ? c * Math.SQRT2 : A === 30 ? c * Math.sqrt(3) : c;
    const t = (A * Math.PI) / 180;
    const [bx, by] = [ab * Math.cos(t), ab * Math.sin(t)];
    // D=(x,0) 에서 |BD|=bd 인 두 x, ∠ADB 의 실제 크기로 고른다
    const r = Math.sqrt(bd * bd - by * by);
    const obtuse = content.includes("둔각이다");
    const pick = [bx - r, bx + r].filter((x) => {
      if (x <= 1e-9) return false;
      const [ux, uy, vx, vy] = [-x, 0, bx - x, by];
      const cos =
        (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
      return obtuse ? cos < 0 : cos > 0;
    });
    expect(pick).toHaveLength(1);
    return [
      Math.round(pick[0] * 1e6) / 1e6,
      Math.round(pick[0] * by * 1e6) / 1e6,
    ];
  },
};

/** 답 글자에서 수를 꺼낸다(√3 은 곱해 펼친다) */
function answerNumbers(id: string, answer: string): number[] {
  if (id.endsWith("incenter-bisector-arcs")) {
    if (answer.includes("BAC")) return [nums(answer)[0]];
    if (answer.includes("\\pi")) {
      const f = /\\dfrac\{(\d+)\}\{(\d+)\}/.exec(answer);
      return [
        f
          ? Number(f[1]) / Number(f[2])
          : Number(/(\d*)\\pi/.exec(answer)![1] || 1),
      ];
    }
    const [p, q] = nums(answer);
    return [Math.round((p / q) * 360)];
  }
  if (id.endsWith("sine-ratio")) return [];
  if (id.endsWith("two-positions")) {
    const [ad, area] = nums(answer);
    const root3 = answer.includes("sqrt{3}");
    return [ad, root3 ? Math.round(area * Math.sqrt(3) * 1e6) / 1e6 : area];
  }
  if (id.endsWith("chained-incircles")) return [nums(answer).at(-1)!];
  return nums(answer);
}

describe("중등 보강 4차 서술형", () => {
  it("다섯 갈래가 모두 등록되고 개념 닻이 있다", () => {
    expect(families).toHaveLength(5);
    for (const f of families) {
      expect(reasoningAuthors.some((a) => a.id === f.id)).toBe(true);
      expect(gap4Targets[f.id]?.length).toBeGreaterThan(0);
      expect(f.directSelectionOnly).toBe(true);
      expect(f.cases).toHaveLength(4);
    }
  });

  for (const f of families) {
    it(`${f.title} · 독립 풀이 · 교정 · 조사`, () => {
      for (const c of f.cases) {
        expect(f.solve(c.content, c.figureSpec), c.content).toBe(c.answer);
        const mine = independent[f.id](c.content);
        if (f.id.endsWith("sine-ratio")) {
          const [bc, ac, area] = mine;
          expect(c.answer).toContain(`넓이는 $${area}\\,\\mathrm{cm}^{2}$`);
          const t =
            /tan \\mathrm\{A\}=(?:\\dfrac\{(\d+)\}\{(\d+)\}|(\d+))\$/.exec(
              c.answer,
            )!;
          const tan = t[3] ? Number(t[3]) : Number(t[1]) / Number(t[2]);
          expect(tan).toBeCloseTo(bc / ac, 9);
        } else {
          expect(answerNumbers(f.id, c.answer), c.content).toEqual(mine);
        }
        const { changes } = proofreadReasoningCase(f, c);
        expect(changes, c.content).toEqual([]);
        const text = [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(josaFaults(text), c.content).toEqual([]);
        // 발문 · 답 · 해설 · 기준 — 수식 밖에 TeX 명령이 남으면 지면에 글자로 찍힌다(fix-mid1c)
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
        const fig = f.cases.find((c) => c.content === row.content)?.figureSpec;
        expect(verifyDraft(family, row).errors, row.content).toEqual([]);
        const { content } = row;
        for (const damage of [
          content.slice(0, -1),
          content + " 단, 다른 값도 허용한다.",
          content.replace(/\d+/, "0"),
        ])
          expect(() => {
            const got = f.solve(damage, fig);
            if (got === row.answer) throw Error("같은 답");
          }, damage).toThrow();
        expect(() => f.solve(content, { version: 2 } as never)).toThrow();
        expect(family.verify({ ...row, answer: "생략" }).valid).toBe(false);
      }
    });
  }

  it("핵심 실수를 하면 답이 달라진다", () => {
    // 유한소수: 9 를 3 으로 본 풀이
    const fd = m2Gap4Families[0].cases.find((c) => c.content.includes("93x"))!;
    expect(fd.answer).toBe("$k=7$");
    // 평행사변형: 다른 자리의 AD 는 답과 다르다
    for (const c of m3Gap4Families[3].cases) {
      const [ad] = nums(c.answer);
      const other = Number(/=(\d+)\$\S* 답으로/.exec(c.methods[1].error)![1]);
      expect(other).not.toBe(ad);
      expect(other).toBeGreaterThan(0);
    }
    // 사인의 비: 변을 바꿔 읽으면 tan A 가 역수 — 같은 값이 되는 비(1:1)가 없다
    for (const c of m3Gap4Families[2].cases) {
      const [p, q] = nums(
        c.content.slice(c.content.indexOf("sin \\mathrm{A}:") + 15),
      );
      expect(p).not.toBe(q);
    }
    // 이어진 내접원: 끝변이 첫 변 · 이웃 변 · AD 와 다르다
    for (const c of m3Gap4Families[1].cases) {
      const s = nums(c.content).slice(-5);
      const af = s[0] - s[1] + s[2] - s[3] + s[4];
      expect([s[0], s[4], s[0] + s[1] - s[2] + s[3] - s[4]]).not.toContain(af);
    }
  });
});
