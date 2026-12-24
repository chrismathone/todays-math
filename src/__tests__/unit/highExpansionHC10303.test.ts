// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10303(조합 · `common1/x303*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 * 여기서는 이 차시에서 따로 본 것: 해설 · 오답 · 채점 줄에 적은 식이 실제로 그 값이 되는지, 오답의 값이 그 보기와 같은지,
 * 흔한 오류의 값이 정답과 다른지, 뒤 차시의 도구와 쓰지 않는 말이 없는지.
 */
import { describe, expect, it } from "vitest";
import {
  HIGH_LESSON_SPECS,
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { sameKeys, widen } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import { x303 } from "@/lib/examStudy/families/high/common1/x303";
import { x303Extra } from "@/lib/examStudy/families/high/common1/x303extra";
import { C, P, fact } from "@/lib/examStudy/families/high/common1/counting/kit";

const LESSON = "HC10303";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const all = wide.flatMap((f) =>
  Array.from({ length: sizeOf(f) }, (_, v) => ({
    f,
    v,
    d: f.generate(0, v),
    note: [...f.high.notes.values()][v],
  })),
);

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10303_CELLS = {
  "기본 객관식": 28,
  "기본 단답형": 32,
  "기본 서술형": 20,
  // 셋째 묶음(`x303fill2.ts`) 다섯 유형 50: 기본 단답형 · 응용 객관식 · 응용 서술형 · 심화중 객관식 · 심화상 단답형에 10씩.
  // 채우기 첫 묶음의 첫 검토 뒤: 색칠의 «세 가지 이하» 넷을 빼고 둘을 더함(응용 객관식 −2), 거꾸로 구하기를 심화하로
  // (심화중 서술형 → 심화하 서술형 10), 몇 번째 수를 심화중으로(심화상 단답형 → 심화중 단답형 10).
  "응용 객관식": 52,
  "응용 단답형": 37,
  "응용 서술형": 32,
  "심화하 객관식": 32,
  "심화하 단답형": 34,
  "심화하 서술형": 46,
  "심화중 객관식": 36,
  "심화중 단답형": 46,
  "심화중 서술형": 17,
  "심화상 객관식": 21,
  "심화상 단답형": 32,
  "심화상 서술형": 33,
};

/* ── 식의 값 ─────────────────────────────────────────────────────────── */

/** `{}_{9}\mathrm{C}_{4}`, `\dfrac{a}{b}`, `\times`, `\div`, `5!`만 든 식을 계산한다. 다른 것이 있으면 undefined. */
function value(tex: string): number | undefined {
  let s = tex
    .replace(/\{\}_\{(\d+)\}\\mathrm\{C\}_\{(\d+)\}/g, "C($1,$2)")
    .replace(/\{\}_\{(\d+)\}\\mathrm\{P\}_\{(\d+)\}/g, "P($1,$2)")
    .replace(/(\d+)!/g, "F($1)")
    .replace(/\\times/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\left|\\right/g, "")
    .replace(/\s+/g, "");
  for (let i = 0; i < 4; i++)
    s = s.replace(/\\dfrac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))");
  s = s.replace(/\^\{(\d+)\}/g, "**$1");
  if (!/^[\d+\-*/().,CPF]+$/.test(s) || !/\d/.test(s)) return undefined;
  try {
    const out = new Function("C", "P", "F", `return (${s});`)(
      C,
      P,
      fact,
    ) as number;
    return Number.isFinite(out) ? out : undefined;
  } catch {
    return undefined;
  }
}
/** 글에 든 수식마다 `=`로 이은 마디의 값이 모두 같은지 본다. 셀 수 있는 마디가 둘 이상일 때만. */
function chainsAgree(text: string): string[] {
  const bad: string[] = [];
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g)) {
    const parts = math.split("=").map(value);
    const known = parts.filter((x): x is number => x !== undefined);
    if (known.length < 2) continue;
    if (known.some((x) => Math.abs(x - known[0]) > 1e-9)) bad.push(math);
  }
  return bad;
}
/** 글에서 `=`로 이은 마지막 수식의 마지막 마디 값(뒤에 덧붙인 «$4$의 배수» 같은 수는 보지 않는다) */
function lastValue(text: string): number | undefined {
  const maths = [...text.matchAll(/\$([^$\n]+)\$(?!의 배수)/g)].map(
    (m) => m[1],
  );
  for (let i = maths.length - 1; i >= 0; i--) {
    const parts = maths[i].split("=");
    const v = value(parts[parts.length - 1]);
    if (v !== undefined) return v;
  }
  return undefined;
}

describe("HC10303 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10303_CELLS);
  });

  it("새 구조는 열여덟이고 저마다 정한 수를 고른다", () => {
    // second-smallest-fixed(검토 46 ~ 49 · 58 ~ 61)는 지웠다(보고서 §12).
    expect(x303Extra).toHaveLength(18);
    expect(x303Extra.some((s) => s.key === "second-smallest-fixed")).toBe(
      false,
    );
    for (const s of x303Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(s.more!.count);
    }
  });

  it("늘린 공개 유형은 한 유형에서 열 개를 넘지 않고, 늘리지 않기로 한 유형은 비어 있다", () => {
    for (const [key, m] of Object.entries(x303.more)) {
      expect(m.count, key).toBeLessThanOrEqual(10);
      const f = wide.find((g) => g.high.spec.key === `${key}~2`);
      expect(f ? sizeOf(f) : 0, key).toBe(m.count);
    }
    // 서로 다른 문항이 공개한 판과 같은 수가 되거나 정답이 발문에 드러나 늘리지 않는다(보고서 표).
    expect(x303.more["triangles-sharing-no-side"].count).toBe(0);
    expect(x303.more["diagonal-pairs-not-crossing"].count).toBe(0);
    // 공개한 판이 한 갈래를 넷 써서, 다른 갈래로 늘릴 수 있는 조건이 모자라 합쳐 한 갈래가 절반을 넘는다.
    expect(x303.more["handshakes-except-partner"].count).toBe(0);
    expect(x303.more["right-triangles-in-regular-polygon"].count).toBe(0);
  });

  it("검토가 같은 수라 한 짝은 «같은 수» 열쇠가 같다", () => {
    const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === LESSON)!.specs;
    const of = (key: string): HighSpec => {
      const base = specs.find((s) => s.key === key);
      return base
        ? widen(base, x303.more[key])
        : x303Extra.find((s) => s.key === key)!;
    };
    const keys = (key: string, args: unknown[]) => sameKeys(of(key), args);
    const meets = (a: [string, unknown[]], b: [string, unknown[]]) =>
      keys(...a).some((k) => keys(...b).includes(k));
    // 1~10 · 1~12 의 «합이 홀수»(검토 96 · 98)는 공개한 «합이 짝수»와 세는 식이 같다.
    expect(
      meets(
        ["three-numbers-sum-parity", [10, true]],
        ["three-numbers-sum-parity", [10, false]],
      ),
    ).toBe(true);
    expect(
      meets(
        ["three-numbers-sum-parity", [12, true]],
        ["three-numbers-sum-parity", [12, false]],
      ),
    ).toBe(true);
    // 한 직선 위 4개 · 밖 6개와 6개 · 4개(검토 129 · 132), 평행한 두 직선 위의 점 4개 · 6개(공개 88)
    expect(
      meets(
        ["points-with-one-collinear-row", [true, 10, 4]],
        ["points-with-one-collinear-row", [true, 10, 6]],
      ),
    ).toBe(true);
    expect(
      meets(
        ["points-with-one-collinear-row", [true, 10, 4]],
        ["triangles-from-points-on-two-lines", [4, 6]],
      ),
    ).toBe(true);
    expect(
      meets(
        ["points-with-one-collinear-row", [true, 11, 6]],
        ["triangles-from-points-on-two-lines", [6, 5]],
      ),
    ).toBe(true);
    // 세 변 위의 점 3 · 4 · 5개(검토 152)와 공개한 문제집 5 · 4 · 3권에서 세 권, 3 · 3 · 4개와 검토 104
    expect(
      meets(
        ["triangles-from-points-on-triangle-sides", [3, 4, 5]],
        ["at-least-two-subjects", [5, 4, 3, 3]],
      ),
    ).toBe(true);
    expect(
      meets(
        ["triangles-from-points-on-triangle-sides", [3, 3, 4]],
        ["at-least-two-subjects", [4, 3, 3, 3]],
      ),
    ).toBe(true);
    // 답만 같은 것(검토 130 — 한 직선 위 3개 · 밖 9개는 135 이지만 세는 식이 다르다)은 막지 않는다.
    expect(
      meets(
        ["points-with-one-collinear-row", [true, 12, 3]],
        ["triangles-from-points-on-two-lines", [6, 5]],
      ),
    ).toBe(false);
  });

  it("해설 · 오답 · 채점 줄에 적은 식은 실제로 그 값이다", () => {
    const bad: string[] = [];
    for (const { f, v, d, note } of all) {
      const texts = [
        d.solution,
        ...(note?.distractors ?? []),
        d.rubric ? JSON.stringify(d.rubric).replace(/\\\\/g, "\\") : "",
      ];
      for (const t of texts)
        for (const m of chainsAgree(t)) bad.push(`${f.id} ${v} ${m}`);
    }
    expect(bad).toEqual([]);
  });

  it("객관식 오답의 설명은 그 보기의 값으로 끝나고, 정답과 다르다", () => {
    const bad: string[] = [];
    for (const { f, v, d, note } of all) {
      if (f.formats[0] !== "객관식") continue;
      const choices = new Map(
        [...d.content.matchAll(/^([①②③④⑤]) \$(-?\d+)\$$/gmu)].map(
          (m) => [m[1], Number(m[2])] as const,
        ),
      );
      expect(choices.size, f.id).toBe(5);
      const right = choices.get(d.answer);
      for (const w of note?.distractors ?? []) {
        const mark = w[0];
        const shown = choices.get(mark);
        const got = lastValue(w);
        if (shown === right) bad.push(`${f.id} ${v} ${mark} 정답과 같음`);
        if (got !== undefined && got !== shown)
          bad.push(`${f.id} ${v} ${w.slice(0, 60)} → ${got} ≠ ${shown}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("채점 줄의 흔한 오류는 정답과 다른 값이 되고, 다른 풀이는 끝까지 가면 답에 닿는다", () => {
    const bad: string[] = [];
    for (const { f, v, d } of all) {
      if (!d.rubric) continue;
      const answer = Number(d.answer.replace(/\$/g, ""));
      const criteria = (
        d.rubric as {
          criteria: {
            errors?: string[];
            alternatives?: string[];
            role?: string;
          }[];
        }
      ).criteria;
      const methods = criteria.filter((c) => c.role === "method");
      for (const c of methods)
        for (const e of c.errors ?? [])
          if (lastValue(e) === answer)
            bad.push(`${f.id} ${v} 오류가 정답: ${e.slice(0, 60)}`);
      const last = methods[methods.length - 1]?.alternatives?.[0];
      if (last && lastValue(last) !== answer)
        bad.push(
          `${f.id} ${v} 마지막 다른 풀이가 답에 안 닿음: ${last.slice(0, 60)}`,
        );
    }
    expect(bad).toEqual([]);
  });

  it("뒤 차시의 도구와 이 차시에서 쓰지 않는 말이 없다", () => {
    const banned =
      /중복조합|중복순열|원순열|확률|같은 것이 있는 순열|\\binom|\\mathrm\{H\}|이항정리|조를 나누|최단 경로/;
    for (const { f, v, d, note } of all) {
      const text = [
        d.content,
        d.solution,
        ...(note?.distractors ?? []),
        JSON.stringify(d.rubric ?? ""),
      ].join("\n");
      expect(text, `${f.id} ${v}`).not.toMatch(banned);
    }
  });

  it("깨진 조사 · 어미와 계수 1 · 부호 겹침이 없다", () => {
    const broken =
      /방향를|이다이므로|[가-힣]다이므로|없다로|있다로|이다로 답|\$1[a-z]|\+\s*-|\+ -|\?\s*\(/;
    for (const { f, v, d, note } of all) {
      const text = [
        d.solution,
        ...(note?.distractors ?? []),
        JSON.stringify(d.rubric ?? ""),
      ].join("\n");
      expect(text, `${f.id} ${v}`).not.toMatch(broken);
      // 발문의 물음표는 객관식 물음의 끝에만
      expect(d.solution, `${f.id} ${v}`).not.toContain("?");
    }
  });

  it("발문에 정답이 그대로 들어 있지 않다", () => {
    for (const { f, v, d } of all) {
      const stem = d.content.split("\n\n①")[0];
      const answer =
        f.formats[0] === "객관식"
          ? d.content.match(
              new RegExp(`^${d.answer} \\$(-?\\d+)\\$$`, "mu"),
            )?.[1]
          : d.answer.replace(/\$/g, "");
      const numbers = [...stem.matchAll(/\$(\d+)\$/g)].map((m) => m[1]);
      expect(numbers, `${f.id} ${v}`).not.toContain(answer);
    }
  });
});
