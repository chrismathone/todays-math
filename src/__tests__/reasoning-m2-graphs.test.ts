import { describe, expect, it } from "vitest";
import {
  m2GraphsFamilies,
  m2GraphsAnchors,
} from "@/lib/examStudy/families/reasoning/m2Graphs";
import { exchange } from "@/lib/examStudy/families/reasoning/m2Graphs/exchange";
import { express } from "@/lib/examStudy/families/reasoning/m2Graphs/express";
import { markerDistances } from "@/lib/examStudy/families/reasoning/m2Graphs/markerDistances";
import { valves } from "@/lib/examStudy/families/reasoning/m2Graphs/valves";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

describe("중2 · 일차함수의 활용 · 그래프에서 식 읽기", () => {
  it.each(["심화중", "심화상"])(
    "%s 두 유형이 한 교재 개념에 연결된다",
    (level) => {
      const group = m2GraphsFamilies.filter((f) => f.difficulty === level);
      expect(group).toHaveLength(2);
      expect(new Set(group.map((f) => f.title)).size).toBe(2);
      for (const f of group)
        expect(m2GraphsAnchors[f.id]).toContain("m2-04-07-c4");
    },
  );
  for (const f of m2GraphsFamilies) {
    it(f.title + " · 지면의 그래프와 모든 문장을 함께 검산한다", () => {
      for (const task of f.cases) {
        const c = proofreadReasoningCase(f, task).corrected;
        const lines = c.figureSpec!.lines as unknown[];
        expect(c.steps.length).toBeGreaterThanOrEqual(
          f.difficulty === "심화중" ? 7 : 11,
        );
        expect(f.solve(c.content, c.figureSpec)).toBe(c.answer);
        expect(
          f.solve(c.content, { ...c.figureSpec, lines: lines.toReversed() }),
        ).toBe(c.answer);
        for (const patch of [
          undefined,
          { ...c.figureSpec, grid: false },
          { ...c.figureSpec, lines: lines.slice(1) },
          { ...c.figureSpec, marks: [[1, 0]] },
        ]) {
          expect(() => f.solve(c.content, patch)).toThrow();
        }
        const phrases = c.content.split(/\. (?!\d)|\.\n\n/);
        for (let i = 0; i < phrases.length; i++) {
          expect(() =>
            f.solve(phrases.toSpliced(i, 1).join(". "), c.figureSpec),
          ).toThrow();
        }
      }
    });
    it(
      f.title + " · 한 직선이라도 없으면 보조 수치나 빈 SVG로 대체하지 않는다",
      async () => {
        const family = createReasoningFamily(f);
        const result = await generateExamStudy(
          {
            course: "중2",
            count: 1,
            maxPerFamily: 1,
            format: "서술형",
            familyIds: [family.id],
            seed: 26,
          },
          {
            families: [family],
            prepare: async (item) => {
              const ink = await renderFigureSpec(item.figureSpec!, {
                strict: true,
              });
              if (!ink.ok) throw Error(ink.error);
              return {
                ok: true,
                figureSvg: ink.svg.replace(
                  /<line\b[^>]*stroke-width="1.9"[^>]*>/,
                  "",
                ),
              };
            },
          },
        );
        expect(result.questions).toHaveLength(0);
        expect(result.warnings.join(" ")).toContain("직선의 위치");
      },
      30000,
    );
  }

  it.each(valves.cases)(
    "두 관 · 정수 분 경계에서 직접 바꿔 보며 열린 양 끝을 처리한다 %#",
    (q) => {
      const { initial, inflow, netLoss, total, cap, final } =
        q.parameters as Record<string, number>;
      const out = -(inflow + netLoss);
      const valid: string[] = [];
      for (const [name, first, second] of [
        ["급수", inflow, out],
        ["배수", out, inflow],
      ] as const) {
        for (let t = 1; t < total; t++) {
          let v = initial;
          for (let minute = 1; minute <= total; minute++) {
            v += minute <= t ? first : second;
            if (v >= cap || v <= 0) break;
            if (minute === total && v === final)
              valid.push(`${name}관을 먼저 연 경우 $${t}$분`);
          }
        }
      }
      expect(valid.join(", ")).toBe(q.answer);
    },
  );

  it.each(express.cases)(
    "두 역 · 초 단위의 위치 기록으로 첫 도달 시각과 거리를 확인한다 %#",
    (q) => {
      const { length, minutesPerKm, back, wait, range, target } =
        q.parameters as Record<string, number>;
      // Distances are in 1/120 km. Check which second lies inside, including
      // standing time; a single endpoint contributes zero elapsed seconds.
      const L = length * 120,
        out = 2 / minutesPerKm,
        home = (2 * length) / back;
      let ticks = 0,
        pos = L,
        seconds = 0;
      function segment(to: number, t: number) {
        const from = pos;
        for (let i = 1; i <= t; i++) {
          const next = from + ((to - from) * i) / t;
          if ((pos + next) / 2 <= range * 120) ticks++;
          pos = next;
          seconds++;
          if (ticks === target * 60) return true;
        }
        return false;
      }
      for (let i = 0; i < 65; i++)
        if (
          segment(0, L / out) ||
          segment(0, 60 * wait) ||
          segment(L, L / home)
        )
          break;
      expect(ticks).toBe(target * 60);
      expect(seconds % 60).toBe(0);
      const amount =
        pos % 120 === 0 ? String(pos / 120) : `\\frac{${pos / 60}}{2}`;
      expect(q.answer).toBe(`$${seconds / 60}$분, $${amount}\\,\\mathrm{km}$`);
    },
  );

  it.each(markerDistances.cases)(
    "거리 · 두 로봇을 매초 한 번씩 움직여 자연수 시각과 배수를 검산한다 %#",
    (q) => {
      const {
        rise,
        up,
        down,
        secondsPerCell: w,
      } = q.parameters as Record<string, number>;
      const crossing = w * down,
        atAxis = rise * crossing + up * w;
      const answers: string[] = [];
      // The integer time before the crossing leaves at least 1/w of distance.
      // Afterwards each whole second closes the scaled deficit by at least 1.
      for (let k = 1; k <= atAxis; k++) {
        const seconds: number[] = [];
        for (let t = 1; t <= crossing + atAxis; t++) {
          const A = up * w + rise * t;
          const B = Math.abs(down * w - t);
          if (A === B * k) seconds.push(t);
        }
        if (seconds.length === 2)
          answers.push(`$k=${k}$일 때 $${seconds[0]}$초와 $${seconds[1]}$초`);
      }
      expect(answers.join(", ")).toBe(q.answer);
    },
  );

  it.each(exchange.cases)(
    "물의 양 · 분마다 두 수조를 채워 세 시각을 찾고 용량을 지웠을 때의 반례도 확인한다 %#",
    (q) => {
      const {
        firstHalfRate: m,
        secondHalfRate: n,
        a,
        b,
        sum,
        limit,
      } = q.parameters as Record<string, number>;
      expect((2 * b - 2 * a) % (m - n)).toBe(0);
      // The first meeting occurs on a minute mark. The other two are then
      // reached on a minute mark too, since the gaps change by ±(m−n).
      const valid: string[] = [],
        over: string[] = [];
      for (let s = 1; s < sum; s++)
        for (let e = s + 1; e < sum; e++) {
          let x = 2 * a,
            y = 2 * b;
          const times: number[] = [];
          for (let t = 1; t <= sum; t++) {
            x += t > s && t <= e ? n : m;
            y += t > s && t <= e ? m : n;
            if (x === y) times.push(t);
            if (times.length === 3) break;
          }
          if (times.length === 3 && times.reduce((u, v) => u + v, 0) === sum) {
            (x <= 2 * limit ? valid : over).push(`$(${s},${e})$`);
          }
        }
      expect(over.length).toBeGreaterThan(0);
      expect(valid.join(", ")).toBe(q.answer);
    },
  );
});
