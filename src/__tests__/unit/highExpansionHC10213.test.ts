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
  "응용 서술형": 15,
  "심화하 객관식": 14,
  "심화하 단답형": 17,
  "심화하 서술형": 14,
  "심화중 객관식": 10,
  "심화중 단답형": 14,
  "심화중 서술형": 10,
  "심화상 객관식": 13,
  "심화상 단답형": 14,
  "심화상 서술형": 14,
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
      /(이|가)\1\s|가이\s/,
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

  /** 발문의 «+2a-6» 꼴(a의 계수 · 상수)을 읽는다. */
  const readLin = (t: string) => {
    const hit = /^([+-]\d*)a([+-]\d+)$/.exec(t);
    expect(hit, t).not.toBeNull();
    const u = hit![1] === "+" ? 1 : hit![1] === "-" ? -1 : Number(hit![1]);
    return [u, Number(hit![2])] as const;
  };

  it("두 방정식이 모두 실근을 가질 때 a²+ma의 최댓값과 최솟값의 합: 답은 두 판별식이 모두 0 이상인 a를 훑어 구한 값이다", () => {
    for (const { a, m } of made("extremes-where-two-real-roots")) {
      const mm = a[4];
      const [u1, w1] = readLin(String(m.slots[0]));
      const [u2, w2] = readLin(String(m.slots[1]));
      // 판별식을 발문의 식 그대로 세운다: x²∓2ax+(a²+ua+w)=0의 D/4 = a² - (a²+ua+w)
      const d1 = (t: number) => t * t - (t * t + u1 * t + w1);
      const d2 = (t: number) => t * t - (t * t + u2 * t + w2);
      const ok = span(-40, 40, 0.25).filter((t) => d1(t) >= 0 && d2(t) >= 0);
      const ys = ok.map((t) => t * t + mm * t);
      expect(m.answer).toBe(`$${Math.max(...ys) + Math.min(...ys)}$`);
      // 조건 하나를 지우면 범위가 한쪽으로 열려 최댓값이 없다(두 조건이 모두 답에 쓰인다).
      expect(span(-40, 40, 0.25).filter((t) => d1(t) >= 0).length).toBeGreaterThan(ok.length);
      expect(span(-40, 40, 0.25).filter((t) => d2(t) >= 0).length).toBeGreaterThan(ok.length);
    }
    const branches = new Set(made("extremes-where-two-real-roots").map(({ m }) => m.branch));
    expect(branches.size).toBe(2);
  });

  it("두 정수 x, y의 이차식의 최솟값: 답은 조건을 만족하는 정수의 짝을 훑어 구한 값이고, 실수일 때의 값을 올리거나 내린 것과 다르다", () => {
    const list = made("integer-pair-on-line");
    for (const { a, m } of list) {
      const [p, mm, s, A, B] = a;
      const vals: number[] = [];
      const reals: number[] = [];
      for (const y of span(-60, 60)) {
        if ((s - mm * y) % p) continue;
        const x = (s - mm * y) / p;
        vals.push(A * x * x + B * y * y);
      }
      for (const y of span(-60, 60, 1 / 64)) {
        const x = (s - mm * y) / p;
        reals.push(A * x * x + B * y * y);
      }
      const best = Math.min(...vals);
      expect(m.answer).toBe(`$${best}$`);
      const real = Math.min(...reals);
      expect([Math.floor(real), Math.ceil(real)]).not.toContain(best);
    }
    expect(new Set(list.map(({ m }) => m.branch)).size).toBe(2);
  });

  it("객관식 오답의 값은 적힌 잘못대로 다시 계산한 값이다(remainder-links · cross-term · linear-condition)", () => {
    const xs = (lo: number, hi: number) => span(lo, hi, 0.25);
    const ext = (f: (t: number) => number, lo: number, hi: number) => {
      const ys = xs(lo, hi).map(f);
      return { max: Math.max(...ys), min: Math.min(...ys) };
    };
    const tips = (f: (t: number) => number, lo: number, hi: number) => [f(lo), f(hi)];
    let seen = 0;
    for (const key of ["remainder-links-coefficients~2", "cross-term-two-steps~2", "linear-condition-two-variables~2"]) {
      for (const { a, m } of made(key)) {
        const wrongs = (m.wrong ?? []) as readonly (readonly [unknown, string])[];
        expect(wrongs.length).toBeGreaterThan(0);
        for (const [val, why] of wrongs) {
          let want: number | undefined;
          if (key === "remainder-links-coefficients~2") {
            const [c, R, lo, hi] = a;
            const up = c < 0; // ab=a(B-ca)의 이차항 -c
            const B = R - c * c;
            const best = (g: (t: number) => number) => (up ? ext(g, lo, hi).min : ext(g, lo, hi).max);
            const right = (t: number) => t * (B - c * t);
            if (/부호를 잘못/.test(why)) want = best((t) => t * (B + c * t));
            else if (/빠뜨려/.test(why)) want = best((t) => t * (R - c * t));
            else if (/대신/.test(why)) want = up ? ext(right, lo, hi).max : ext(right, lo, hi).min;
            else if (/양 끝의 값만/.test(why)) want = up ? Math.min(...tips(right, lo, hi)) : Math.max(...tips(right, lo, hi));
            else if (/꼭짓점의 값을 답했다/.test(why)) want = right(B / (2 * c));
            else if (/그때의 \$b\$/.test(why)) {
              const v0 = best(right);
              const t0 = xs(lo, hi).find((t) => right(t) === v0)!;
              want = B - c * t0;
            }
          } else if (key === "cross-term-two-steps~2") {
            const [j, e, A, h, k, lo, hi] = a;
            const G = (y: number) => A * (y - h) ** 2 + k;
            const g = ext(G, lo, hi);
            const y0 = xs(lo, hi).find((t) => G(t) === g.min)!;
            if (/양 끝의 값만/.test(why)) want = Math.min(...tips(G, lo, hi));
            else if (/꼭짓점의 값을 답했다/.test(why)) want = k;
            else if (/상수/.test(why)) want = g.min + e * e;
            else if (/최댓값을 답했다/.test(why)) want = g.max;
            else if (/G\(0\)/.test(why)) want = G(0);
            else if (/\$x\$의 값/.test(why)) want = j * y0 + e;
            else if (/\$y\$의 값/.test(why)) want = y0;
          } else {
            // x+my=s, 식 Ax²+By²+Cx. x=s-my를 넣은 식을 y로 훑는다.
            const [mm, s, A, B, C] = a;
            const g = (y: number) => A * (s - mm * y) ** 2 + B * y * y + C * (s - mm * y);
            const noC = (y: number) => A * (s - mm * y) ** 2 + B * y * y;
            const up = A * mm * mm + B > 0;
            const wide = span(-40, 40, 1 / 16);
            const best = (f: (t: number) => number) => (up ? Math.min(...wide.map(f)) : Math.max(...wide.map(f)));
            const k = best(g);
            const y0 = wide.find((t) => g(t) === k)!;
            if (/\$0\$으로 놓고/.test(why)) want = g(0);
            else if (/더했다/.test(why)) want = 2 * g(0) - k;
            else if (/\$y\$의 값/.test(why)) want = y0;
            else if (/\$x\$의 값/.test(why)) want = s - mm * y0;
            else if (/일차항을 빠뜨리고/.test(why)) want = best(noC);
          }
          expect(want, `${key} ${JSON.stringify(a)} ${why}`).toBeDefined();
          expect(Number(val), `${key} ${JSON.stringify(a)} ${why}`).toBe(want);
          seen++;
        }
        expect(new Set(wrongs.map(([w]) => String(w))).size).toBe(wrongs.length);
      }
    }
    expect(seen).toBeGreaterThan(20);
  });

  it("«같은 수» 열쇠: 좌우 대칭 · 배수 · 평행이동을 같은 것으로 본다", () => {
    const keys = (key: string, ...a: number[]) => sameKeys(spec(key), a);
    // 축 1, 범위 [-2, 2]와 축 -1(좌우 대칭) · 식 전체를 -2배
    expect(keys("extremes-on-circle-condition", 2, 1, 2)).toEqual(keys("extremes-on-circle-condition", 2, 1, -2));
    expect(keys("extremes-on-circle-condition", 2, 1, 2)).toEqual(keys("extremes-on-circle-condition", 2, -2, -4));
    // 범위 [-1, 4]와 축 5를 오른쪽으로 1만큼 옮긴 것(범위를 정하는 u₁, u₂는 열쇠에 들지 않는다)
    expect(keys("extremes-where-two-real-roots", 2, -2, -1, 4, -10)).toEqual(
      keys("extremes-where-two-real-roots", 1, -3, 0, 5, -12),
    );
    // 축이 오른쪽 끝 밖 1(a=5)과 왼쪽 끝 밖 1(a=-2)은 좌우 대칭이라 같고, 축이 안(a=2)인 것과는 다르다.
    expect(keys("extremes-where-two-real-roots", 2, -2, -1, 4, -10)).toEqual(
      keys("extremes-where-two-real-roots", 2, -2, -1, 4, 4),
    );
    expect(keys("extremes-where-two-real-roots", 2, -2, -1, 4, -10)).not.toEqual(
      keys("extremes-where-two-real-roots", 2, -2, -1, 4, -4),
    );
    // x+3y=5와 x+3y=8(축이 1만큼 옮겨짐), 식 x²+2y²와 2x²+4y²
    expect(keys("integer-pair-on-line", 1, 3, 5, 1, 2)).toEqual(keys("integer-pair-on-line", 1, 3, 5, 2, 4));
    expect(keys("integer-pair-on-line", 1, 3, 5, 1, 2)).not.toEqual(keys("integer-pair-on-line", 2, 3, 5, 1, 2));
  });

  /* ── 서술형 새 구조(x13write.ts) ── */

  type Row = readonly [string, string, string, string, (readonly number[])?];
  const rowsOf = (m: { steps: readonly unknown[] }) =>
    m.steps.filter((s): s is Row => Array.isArray(s));
  const num = (t: string) => Number(t.replace(/\$/g, ""));
  const fx = (s: number, a: number, b: number) => (x: number) => a * x * x + b * (s - x) * (s - x);
  /** 벽에 붙는 변 x(0<x≤w)일 때 넓이 x(L-x)/2를 훑은 최댓값 */
  const wallBest = (L: number, w: number) =>
    Math.max(...span(1 / 8, w, 1 / 8).map((x) => (x * (L - x)) / 2));

  /** 발문이 요구한 것: 유형(과 꼴)마다 그것을 담은 채점 줄이 있어야 한다 */
  const REQUIRED: Record<string, (form: number) => RegExp[]> = {
    // 잘못된 부분 · 그 까닭 · 고친 최솟값
    "fix-the-vertex-solution": () => [
      /풀이는 .*(생각하지 않았다|잘못 보았다)/,
      /(속하지 않는다|최솟값이 아니라 최댓값)/,
      /구하는 최솟값은/,
    ],
    // (가)의 최댓값 · (나)의 최댓값 · 뺀 값
    "wall-or-no-wall": () => [/최댓값 \$S\(\d+\)=/, /\(나\)의 최댓값은/, /구하는 값은/],
    // 두 경우 · 구한 값을 경우의 조건으로 가리기
    "wall-length-from-maximum": (form) =>
      form ? [/\(i\)/, /\(ii\)/, /조건에 맞는다/] : [/\(i\)/, /\(ii\)/, /버린다/],
  };
  /** 흔한 오류대로 풀었을 때의 값(답이 없으면 null, 여러 값이면 목록) */
  const ERRORS: Record<string, [RegExp, (a: number[]) => number | number[] | null][]> = {
    "fix-the-vertex-solution": [
      [/범위에 든다고 보았다/, ([s, a, b]) => Math.min(...span(-80, 80, 1 / 4).map(fx(s, a, b)))],
      [/최솟값은 없다고/, () => null],
      [/축에서 더 먼 끝 .*에서 최솟값/, ([s, a, b]) => {
        const f = fx(s, a, b);
        return Math.max(f(0), f(s));
      }],
      [/축에 더 가까운 끝 .*에서 최솟값/, ([s, a, b]) => {
        const f = fx(s, a, b);
        return Math.max(f(0), f(s));
      }],
      [/큰 값을 최솟값/, ([s, a, b]) => {
        const f = fx(s, a, b);
        return Math.max(f(0), f(s));
      }],
    ],
    "wall-or-no-wall": [
      // 벽을 생각하지 않으면 (가)의 최댓값이 꼭짓점의 값
      [/(범위를 \$0<x<\d+\$로|꼭짓점의 값)/, ([L]) => (L * L) / 8 - (L * L) / 16],
      [/세로를 \$\(\d+-x\)/, ([L, w]) => wallBest(L, w) - (L * L) / 4],
      [/\(나\)의 최댓값에서 \(가\)/, ([L, w]) => (L * L) / 16 - wallBest(L, w)],
    ],
    "wall-length-from-maximum": [
      [/알맞은 벽의 길이가 없다/, () => null],
      // 최댓값을 a(L-a)로 쓰면 a²-La+S=0의 L/2보다 작은 근
      [/a\(\d+-a\)\$로 써서/, ([, L, w]) => {
        const S = (w * (L - w)) / 2;
        return (L - Math.sqrt(L * L - 4 * S)) / 2;
      }],
      [/두 값 .*모두 답했다/, ([, L, w]) => [w, L - w]],
      [/그대로 답했다/, ([, L, w]) => Math.sqrt(4 * w * (L - w))],
      [/\d+\(L-\d+\)\$로 써서/, ([, L, w]) => w + (w * (L - w)) / 2 / w],
      [/\(i\)에서 구한 값도/, ([, L, w]) => [Math.sqrt(4 * w * (L - w)), L]],
    ],
  };
  const WRITTEN = Object.keys(REQUIRED);

  it("서술형 새 구조: 답은 범위를 훑어 다시 구한 값이고 갈래가 둘이다", () => {
    for (const { a, m } of made("fix-the-vertex-solution")) {
      const [s, A, B] = a;
      const f = fx(s, A, B);
      expect(num(m.answer)).toBe(Math.min(...span(0, s, 1 / 64).map(f)));
      // 풀이에 적힌 꼭짓점의 값과 다르다(고친 것이 답이다)
      expect(num(String(m.slots[5]))).not.toBe(num(m.answer));
    }
    for (const { a, m } of made("wall-or-no-wall")) {
      const [L, w] = a;
      const square = Math.max(...span(0, L / 2, 1 / 8).map((x) => x * (L / 2 - x)));
      expect(num(m.answer)).toBe(wallBest(L, w) - square);
      // 벽의 길이를 지우면(꼭짓점) 답이 바뀐다
      expect((L * L) / 8 - square).not.toBe(num(m.answer));
    }
    for (const { a, m } of made("wall-length-from-maximum")) {
      const [form, L, w] = a;
      const S = num(String(m.slots[1]));
      if (!form) {
        const ws = span(1 / 4, L, 1 / 4).filter((t) => Math.abs(wallBest(L, t) - S) < 1e-9);
        expect(ws).toEqual([w]);
        expect(num(m.answer)).toBe(w);
      } else {
        const Ls = span(1 / 4, 200, 1 / 4).filter((t) => Math.abs(wallBest(t, w) - S) < 1e-9);
        expect(Ls).toEqual([L]);
        expect(num(m.answer)).toBe(L);
      }
    }
    for (const key of WRITTEN) expect(new Set(made(key).map(({ m }) => m.branch)).size).toBe(2);
  });

  it("서술형 새 구조의 채점 ①: 발문이 요구한 것마다 기준이 있고, 답은 마지막 기준에 있다", () => {
    for (const key of WRITTEN)
      for (const { a, m } of made(key)) {
        const rows = rowsOf(m);
        for (const re of REQUIRED[key](a[0])) expect(rows.some(([full]) => re.test(full)), `${key} ${re}`).toBe(true);
        expect(rows.at(-1)![0]).toMatch(new RegExp(`[$=]${num(m.answer)}\\$`));
      }
  });

  it("서술형 새 구조의 채점 ②: 허용한 다른 풀이는 그 풀이에 기대는 뒤의 모든 기준에서도 허용된다", () => {
    for (const key of WRITTEN)
      for (const { m } of made(key)) {
        const rows = rowsOf(m);
        rows.forEach(([, , alt], i) => {
          for (const [name] of alt.matchAll(/「[^」]+」/g))
            rows.forEach((later, j) => {
              const after = later[4] ?? span(0, j - 1);
              if (j > i && after.includes(i)) expect(later[2], `${key} 기준 ${j + 1}`).toContain(name);
            });
        });
      }
  });

  it("서술형 새 구조의 채점 ③: 부분 점수는 덜 한 상태로 적는다", () => {
    for (const key of WRITTEN)
      for (const { m } of made(key))
        for (const [full, partial] of rowsOf(m)) {
          expect(partial, key).toMatch(/(으나|지만), .*(않았다|못했다)\.$/);
          expect(partial).not.toMatch(/잘못/);
          expect(partial).not.toBe(full);
        }
  });

  it("서술형 새 구조의 채점 ④: 흔한 오류대로 풀면 정답이 나오지 않는다", () => {
    for (const key of WRITTEN)
      for (const { a, m } of made(key))
        for (const [, , , error] of rowsOf(m)) {
          const rule = ERRORS[key].find(([re]) => re.test(error));
          expect(rule, `${key}: ${error}`).toBeDefined();
          const got = rule![1](a);
          const answer = num(m.answer);
          if (Array.isArray(got)) expect(got.length).toBeGreaterThan(1);
          else if (got !== null) expect(Math.abs(got - answer), `${key}: ${error}`).toBeGreaterThan(1e-9);
        }
  });

  /* ── 마지막 고침(fix1214) ── */
  it("풀이 고치기: 기준 3은 정한 끝의 값만으로 만점이고, 두 끝을 견주는 것은 다른 풀이다", () => {
    for (const { m } of made("fix-the-vertex-solution")) {
      const rows = rowsOf(m);
      const [full, partial, alt] = rows[2];
      expect(full).toMatch(/^최솟값을 가지는 끝 \$x=\d+\$에서/);
      expect(partial).not.toMatch(/견주지/);
      expect(alt).toMatch(/두 끝의 값 .*작은 값을 최솟값으로/);
      // 기준 2: 끝을 정하는 근거는 어느 것이든
      expect(rows[1][2]).toMatch(/두 끝의 값 .*(견주어|견준 것)/);
    }
  });
  it("벽의 길이: 경우를 나누지 않는 풀이가 기준 1 · 3의 다른 풀이에 있고, 울타리의 길이는 본 풀이와 다른 길을 받는다", () => {
    for (const { a, m } of made("wall-length-from-maximum")) {
      const rows = rowsOf(m);
      if (!a[0]) {
        for (const i of [0, 2]) expect(rows[i][2]).toContain("경우를 나누지 않고");
      } else {
        expect(rows[0][2]).toMatch(/이하이면 최댓값이 .* 이하라 \$\d+\$[이가] 될 수 없음/);
        expect(rows[0][2]).not.toMatch(/제곱하여 견주어도/);
      }
    }
    expect(JSON.stringify(spec("wall-length-from-maximum").prompt)).toContain("나머지 세 변에 울타리를 모두 써서 쳐");
  });
});
