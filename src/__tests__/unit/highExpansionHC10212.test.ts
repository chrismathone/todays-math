// @vitest-environment node
/**
 * HC10212(제한된 범위에서 이차함수의 최대와 최소) 확장 판(`quadratics/x12.ts` · `quadratics/x12extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 늘린 수 · 정답 자리 · 오답의 값을 다시 계산한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { answerKey } from "@/lib/examStudy/families/high/check";
import { sameKeys } from "@/lib/examStudy/families/high/more";
import { fitJosa, type HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10212";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: typeof wide) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const xDrafts = drafts(wide);
const v1Drafts = drafts(v1);
const spec = (key: string): HighSpec =>
  wide.find((f) => f.id.endsWith(`-${key}`))!.high.spec;
const made = (key: string) =>
  spec(key).args.map((a) => ({
    a: a as number[],
    m: spec(key).make(...(a as never[])),
  }));
const span = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
/** 정수 x에서의 값(꼭짓점의 x가 정수인 유형만) */
const range = (f: (x: number) => number, lo: number, hi: number) => {
  const ys = span(lo, hi).map(f);
  return { max: Math.max(...ys), min: Math.min(...ys) };
};
/** 오답마다 설명에 맞는 규칙을 찾아 그 값과 견준다 */
function rulesHold(
  answer: string,
  wrong: readonly (readonly [unknown, string])[] | undefined,
  rules: readonly [RegExp, number][],
) {
  for (const [v, why] of wrong ?? []) {
    const rule = rules.find(([re]) => re.test(why));
    expect(rule, why).toBeDefined();
    expect(Number(v), why).toBe(rule![1]);
    expect(`$${v}$`, why).not.toBe(answer);
  }
}

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-i-20261224.md)의 표도 고친다. */
// HC10212 검토 반영 뒤(차시 전체 «같은 수» 열쇠 · 축이 범위 밖인 단순 문항 다섯까지) 기본 칸은 공개한 꼴과 겹치지
// 않는 후보가 거의 남지 않는다. 비슷한 문항으로 채우지 않는다.
const HC10212_CELLS = {
  "기본 객관식": 14,
  "기본 단답형": 15,
  "기본 서술형": 15,
  "응용 객관식": 17,
  "응용 단답형": 17,
  "응용 서술형": 20,
  "심화하 객관식": 17,
  "심화하 단답형": 17,
  "심화하 서술형": 20,
  "심화중 객관식": 20,
  "심화중 단답형": 20,
  "심화중 서술형": 20,
  "심화상 객관식": 14,
  "심화상 단답형": 20,
  "심화상 서술형": 21,
};

describe("HC10212 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10212_CELLS);
  });

  it("공개한 유형을 늘린 문항은 갈래마다 다섯을 넘지 않는다(상수만 다른 같은 판단의 묶음)", () => {
    const bad: string[] = [];
    for (const f of wide) {
      if (!f.high.base) continue;
      const branches = new Map<string, number>();
      for (const n of f.high.notes.values())
        branches.set(n.branch, (branches.get(n.branch) ?? 0) + 1);
      for (const [b, c] of branches) if (c > 5) bad.push(`${f.id} ${b} ${c}`);
    }
    expect(bad).toEqual([]);
  });

  it("객관식 한 유형에서 한 정답 번호가 삼분의 일을 넘지 않는다(공개한 판과 합쳐)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const all = [...items, ...(base?.items ?? [])];
      const seats = new Map<string, number>();
      for (const d of all) seats.set(d.answer, (seats.get(d.answer) ?? 0) + 1);
      for (const [s, c] of seats)
        if (c > Math.ceil(all.length / 3)) bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("객관식 오답의 값은 정답과 다르다", () => {
    const bad: string[] = [];
    for (const f of wide) {
      if (f.formats[0] !== "객관식") continue;
      for (const a of f.high.spec.args) {
        const m = f.high.spec.make(...(a as never[]));
        const ans = answerKey(fitJosa(m.answer));
        for (const [v] of m.wrong ?? []) {
          const t = typeof v === "number" || !/[$가-힣]/.test(String(v)) ? `$${v}$` : String(v);
          if (answerKey(fitJosa(t)) === ans) bad.push(`${f.id} ${JSON.stringify(a)} ${v}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미가 없다", () => {
    const broken = [
      /방향를/,
      /이다이므로/,
      /이다이고/,
      /없다로/,
      /있다로/,
      /다로 답했다/,
      /(을|를)(을|를)\s/,
      /(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /\.\./,
      /이다\.이다/,
    ];
    /** 받침이 있는 글자 뒤의 «를 · 와», 받침이 없는 글자 뒤의 «을 · 과»(글자 바로 뒤의 조사만) */
    const josa = (text: string) =>
      [...text.matchAll(/([가-힣])(를|을|와|과)(?=[\s.,])/g)].filter(([, c, p]) => {
        const final = (c.charCodeAt(0) - 0xac00) % 28 !== 0;
        return final ? p === "를" || p === "와" : p === "을" || p === "과";
      });
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [d.content, d.solution, JSON.stringify(d.rubric ?? ""), ...(note?.distractors ?? [])].join("\n");
        for (const re of broken) {
          const hit = re.exec(text);
          if (hit) bad.push(`${f.id} ${v + 1} ${re}: ${text.slice(Math.max(0, hit.index - 20), hit.index + 10)}`);
        }
        for (const hit of josa(text)) bad.push(`${f.id} ${v + 1} 조사: ${text.slice(Math.max(0, hit.index! - 20), hit.index! + 4)}`);
      }
    expect(bad).toEqual([]);
  });

  it("|f(x)|의 최댓값과 최솟값의 합: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("absolute-of-quadratic-on-range")) {
      const [s, h, k, lo, hi] = a;
      const f = (x: number) => s * (x - h) ** 2 + k;
      const r = range(f, lo, hi);
      const cross = r.min < 0 && r.max > 0;
      const M = Math.max(Math.abs(r.max), Math.abs(r.min));
      const mm = cross ? 0 : Math.min(Math.abs(r.max), Math.abs(r.min));
      expect(m.answer).toBe(`$${M + mm}$`);
      rulesHold(m.answer, m.wrong, [
        [/절댓값을 생각하지 않고 \$f\(x\)\$의 최댓값과 최솟값을 더했다/, r.max + r.min],
        [/각각 절댓값을 씌워/, Math.abs(r.max) + Math.abs(r.min)],
        [/양 끝의 함숫값의 절댓값만 더했다/, Math.abs(f(lo)) + Math.abs(f(hi))],
        [/합이 아니라 차/, M - mm],
        [/최댓값만 구하고/, M],
        [/최솟값만 구하고/, mm],
        [/음수인 쪽의 절댓값을 생각하지 않고/, r.max],
        [/양 끝의 함숫값의 절댓값 가운데 큰 것/, Math.max(Math.abs(f(lo)), Math.abs(f(hi)))],
        [/꼭짓점의 함숫값의 절댓값을 최솟값으로/, M + Math.abs(k)],
        [/최솟값에 \$f\(x\)\$의 최솟값을 그대로/, M + r.min],
      ]);
    }
  });

  it("|f(x)+k|의 최댓값 g(k)의 최솟값: 답은 k를 훑어 구한 값이고 오답은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("least-of-largest-absolute-value")) {
      const [s, h, lo, hi] = a;
      const g = (x: number) => s * (x - h) ** 2 - s * h * h;
      const { max: A, min: B } = range(g, lo, hi);
      const best = Math.min(
        ...span(-400, 400).map((t) => Math.max(Math.abs(A + t / 4), Math.abs(B + t / 4))),
      );
      expect(m.answer).toBe(`$${best}$`);
      const far = s > 0 ? A : B;
      rulesHold(m.answer, m.wrong, [
        [/최댓값과 최솟값의 차를 답했다/, A - B],
        [/그 값을 가지는 \$k\$의 값/, -(A + B) / 2],
        [/\$k=0\$일 때/, Math.max(Math.abs(A), Math.abs(B))],
        [/양 끝의 함숫값만으로/, Math.abs(g(lo) - g(hi)) / 2],
        [/꼭짓점의 함숫값을 값의 범위의 한 끝/, Math.abs(far - g(h)) / 2],
      ]);
    }
  });

  it("축에서 먼 끝에서의 값 g(t)의 최솟값(최댓값): 답은 t를 훑어 구한 값이고 오답은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("least-of-the-far-extreme")) {
      const [s, lo, hi, c] = a;
      const g = (t: number) => {
        const ys = [lo, hi].map((x) => s * (x * x - 2 * t * x) + c);
        return s > 0 ? Math.max(...ys) : Math.min(...ys);
      };
      const ts = span(-80, 80).map((t) => t / 4);
      const best = s > 0 ? Math.min(...ts.map(g)) : Math.max(...ts.map(g));
      expect(m.answer).toBe(`$${best}$`);
      const mid = (lo + hi) / 2;
      rulesHold(m.answer, m.wrong, [
        [new RegExp(`왼쪽 끝 \\$x=${lo}\\$에 있을 때`), g(lo)],
        [new RegExp(`오른쪽 끝 \\$x=${hi}\\$에 있을 때`), g(hi)],
        [/두 함숫값을 더했다/, 2 * best],
        [/\$t=0\$일 때의/, g(0)],
        [/꼭짓점의 함숫값/, c - s * mid * mid],
        [/그 값을 가지는 \$t\$의 값/, mid],
      ]);
    }
  });

  it("최댓값과 최솟값의 절댓값의 비: 정수 k를 훑어 비가 맞는 k가 둘이고 그 합이 답이다(HC10212 검토 — 조건 더함)", () => {
    for (const { a, m } of made("constant-from-ratio-of-extremes")) {
      const [s, h, lo, hi, t] = a;
      const ks = span(-200, 200).filter((k) => {
        const r = range((x) => s * (x - h) ** 2 - s * h * h + k, lo, hi);
        return Math.abs(r.max) === t * Math.abs(r.min);
      });
      expect(ks.length).toBe(2);
      expect(m.answer).toBe(`$${ks[0] + ks[1]}$`);
      // 부호가 같은 경우만 풀면(예전 발문) 답과 다르다.
      expect(ks.some((k) => `$${k}$` === m.answer)).toBe(false);
    }
  });

  it("두 범위의 최솟값으로 정하는 축: 답의 (a, b)만 두 조건을 만족한다(정수 축을 훑어)", () => {
    for (const { m } of made("axis-from-two-range-minimums")) {
      const [l1, h1, m1, l2, h2, m2] = m.slots.map(Number);
      const ok: string[] = [];
      for (const a2 of span(-40, 40)) {
        const a = a2 / 2;
        // (가)의 최솟값에서 b를 정하고 (나)를 확인한다.
        const low = (l: number, h: number) =>
          Math.min(...[l, h, ...(a > l && a < h ? [a] : [])].map((x) => x * x - 2 * a * x));
        const b = m1 - low(l1, h1);
        if (low(l2, h2) + b === m2) ok.push(`$a=${a}$, $b=${b}$`);
      }
      expect(ok).toEqual([m.answer]);
    }
  });

  it("«같은 수» 열쇠: 평행이동 · 좌우 대칭 · 함숫값의 배수를 같은 것으로 본다", () => {
    const keys = (key: string, ...a: number[]) => sameKeys(spec(key), a);
    // 축 1, 범위 [-1, 4]와 축 -1, 범위 [-4, 1](좌우 대칭) · 축 3, 범위 [1, 6](평행이동)
    expect(keys("constant-from-ratio-of-extremes", 1, 1, -1, 4, 2)).toEqual(
      keys("constant-from-ratio-of-extremes", -2, -1, -4, 1, 3),
    );
    expect(keys("least-of-largest-absolute-value", 1, 1, -1, 4, 0)).toEqual(
      keys("least-of-largest-absolute-value", 2, 3, 1, 6, 1),
    );
    // HC10212 검토 뒤 차시 전체에 «같은 수» 열쇠를 켰다. 판단이 다른 유형은 범위의 꼴이 같아도 머리글자로 가른다
    // (가르지 않으면 한 범위 꼴이 차시 전체에서 한 번만 쓰여 유형이 모자란다). 단순 유형만 `f:`를 함께 쓴다.
    expect(keys("constant-from-ratio-of-extremes", 1, 1, -1, 4, 2)).not.toEqual(
      keys("least-of-largest-absolute-value", 1, 1, -1, 4, 0),
    );
  });

  it("오른쪽 끝: 차를 거꾸로 놓은 오류는 답이 맞게 나오므로 이 기준의 점수를 주지 않는다고 적는다(마지막 고침)", () => {
    let seen = 0;
    for (const { m } of made("right-end-from-gap-of-extremes")) {
      const error = (m.steps[1] as readonly string[])[3];
      if (!/거꾸로 놓았다/.test(error)) continue;
      expect(error).toContain("답이 맞아도 이 기준의 점수를 주지 않는다");
      seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });
});
