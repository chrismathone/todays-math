// @vitest-environment node
/**
 * HC10213(이차함수의 최대와 최소의 활용) 확장 판(`quadratics/x13.ts` · `quadratics/x13extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 늘린 수 · 정답 자리 · 답을 훑어 다시 구한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { answerKey } from "@/lib/examStudy/families/high/check";
import { sameKeys } from "@/lib/examStudy/families/high/more";
import { fitJosa, type HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10213";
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
/** lo부터 hi까지 step 간격 */
const span = (lo: number, hi: number, step = 1) =>
  Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-i-20261224.md)의 표도 고친다. */
const HC10213_CELLS = {
  "기본 객관식": 13,
  "기본 단답형": 14,
  "기본 서술형": 10,
  "응용 객관식": 10,
  "응용 단답형": 17,
  "응용 서술형": 13,
  "심화하 객관식": 14,
  "심화하 단답형": 13,
  "심화하 서술형": 10,
  "심화중 객관식": 10,
  "심화중 단답형": 14,
  "심화중 서술형": 10,
  "심화상 객관식": 13,
  "심화상 단답형": 14,
  "심화상 서술형": 10,
};

describe("HC10213 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10213_CELLS);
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

  it("x²+y²=r²에서 Ay²+Bx의 M-m: 답은 원 위의 점을 훑어 구한 값이다", () => {
    for (const { a, m } of made("extremes-on-circle-condition")) {
      const [r, A, B] = a;
      // y²=r²-x²이 0 이상인 x만 남는다. 축이 정수라 정수 x와 0.25 간격을 함께 훑는다.
      const ys = span(-r, r, 0.25).map((x) => A * (r * r - x * x) + B * x);
      expect(m.answer).toBe(`$${Math.max(...ys) - Math.min(...ys)}$`);
    }
  });

  it("실근을 가질 때 a²+ma의 최솟값: 답은 발문의 방정식에서 실근이 있는 a를 훑어 구한 값이다", () => {
    for (const { a, m } of made("minimum-where-real-roots")) {
      const [, , mm] = a;
      // 발문의 상수항 «±pa±q»를 글에서 읽는다.
      const hit = /^([+-]\d*)a([+-]\d+)$/.exec(String(m.slots[0]));
      expect(hit, String(m.slots[0])).not.toBeNull();
      const p = hit![1] === "+" ? 1 : hit![1] === "-" ? -1 : Number(hit![1]);
      const q = Number(hit![2]);
      const ok = span(-40, 40, 0.25).filter((t) => 4 * t * t - 4 * (p * t + q) >= 0);
      const best = Math.min(...ok.map((t) => t * t + mm * t));
      expect(m.answer).toBe(`$${best}$`);
      // 범위를 생각하지 않은 꼭짓점의 값과 답이 다른 문항이 섞여 있어야 판단이 둘이다.
    }
    const gaps = made("minimum-where-real-roots").filter(({ m }) => m.branch === "축이 두 범위 사이에 있음");
    expect(gaps.length).toBeGreaterThan(0);
  });

  it("«같은 수» 열쇠: 좌우 대칭 · 배수 · 평행이동을 같은 것으로 본다", () => {
    const keys = (key: string, ...a: number[]) => sameKeys(spec(key), a);
    // 축 1, 범위 [-2, 2]와 축 -1(좌우 대칭) · 식 전체를 두 배
    expect(keys("extremes-on-circle-condition", 2, 1, 2)).toEqual(keys("extremes-on-circle-condition", 2, 1, -2));
    expect(keys("extremes-on-circle-condition", 2, 1, 2)).toEqual(keys("extremes-on-circle-condition", 2, -2, -4));
    // 두 근 -2, 4와 축 5를 오른쪽으로 1만큼 옮긴 것
    expect(keys("minimum-where-real-roots", -2, 4, -10)).toEqual(keys("minimum-where-real-roots", -1, 5, -12));
    expect(keys("minimum-where-real-roots", -2, 4, -10)).not.toEqual(keys("minimum-where-real-roots", -2, 4, 4));
  });
});
