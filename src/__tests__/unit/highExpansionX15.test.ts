// @vitest-environment node
/**
 * HC10215 확장 판(`common1/x15.ts` · `x15extra.ts`)만 지킨다. 차시 공통의 검산 · 변조 · 겹침 · 상한 검사는
 * `highExpansion.test.ts`가 한다. 여기서는
 *  - 칸마다의 문항 수(보고서의 표),
 *  - 새 구조 객관식의 오답 값을 «설명대로 다시 계산해» 보기와 견준다(총괄 기준 3),
 *  - 깨진 조사 · 정답 번호의 쏠림(늘린 판에서 한 번호 둘까지)을 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import {
  distinct,
  imags,
  mul,
  prodOf,
  reals,
  rootsOf,
  sideOf,
  sumOf,
} from "@/lib/examStudy/families/high/common1/cubics/check";
import { val } from "@/lib/examStudy/families/high/check";

const LESSON = "HC10215";
const sizeOf = (f: { paramDomain: { kind: string; size?: number } }) =>
  f.paramDomain.kind === "finite" ? (f.paramDomain.size ?? 0) : 0;
const draftsOf = <F extends ReturnType<typeof highItemFamilies>[number]>(fs: readonly F[]) =>
  fs
    .filter((f) => f.high.lesson === LESSON)
    .map((f) => ({ f, items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)) }));
const v1 = draftsOf(highItemFamilies());
const wide = draftsOf(highExpansionFamilies());

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const CELLS = {
  "기본 객관식": 15,
  "기본 단답형": 20,
  "기본 서술형": 25,
  "응용 객관식": 21,
  "응용 단답형": 18,
  "응용 서술형": 25,
  "심화하 객관식": 16,
  "심화하 단답형": 25,
  "심화하 서술형": 25,
  "심화중 객관식": 20,
  "심화중 단답형": 21,
  "심화중 서술형": 16,
  "심화상 객관식": 10,
  "심화상 단답형": 20,
  "심화상 서술형": 15,
};

const num = (z: Parameters<typeof val>[0]) => {
  const v = val(z);
  return Number(v.n) / Number(v.d);
};
/** 발문의 첫 줄과 보기 · 오답 설명 */
function partsOf(d: { content: string; answer: string }, distractors: readonly string[]) {
  const [stem, list = ""] = d.content.split("\n\n");
  const choice = new Map<string, number>();
  for (const line of list.split("\n")) {
    const m = /^([①②③④⑤]) \$(-?\d+)\$$/.exec(line.trim());
    if (m) choice.set(m[1], Number(m[2]));
  }
  const why = distractors.map((s) => ({ mark: s.slice(0, 1), text: s.slice(2) }));
  return { stem, choice, why };
}
const noteOf = (f: (typeof wide)[number]["f"], v: number) =>
  [...f.high.notes.values()][v] as { distractors: readonly string[] };

/** 설명 글의 실마리 → 그 잘못대로 다시 계산한 값 */
type Rule = readonly [clue: RegExp, value: number];
const RECOMPUTE: Record<string, (stem: string) => readonly Rule[]> = {
  "real-root-square-sum-of-biquadratic": (stem) => {
    const s = /\$(.+)=0\$/.exec(stem)![1];
    const ts = distinct(rootsOf(sideOf(`${s}=0`)).map((z) => mul(z, z))).map(num);
    const t1 = Math.max(...ts);
    const t2 = Math.min(...ts);
    return [
      [/양수 .*로 보아 네 근의 제곱을 모두/, 2 * (t1 - t2)],
      [/까지 네 근의 제곱을 모두 더했다/, 2 * (t1 + t2)],
      [/한 근의 제곱만/, t1],
      [/한 번씩만 더했다/, t1 + t2],
      [/실근 대신 두 허근/, 2 * t2],
      [/두 근 .*의 제곱의 합을 구했다/, t1 * t1 + t2 * t2],
      [/제곱근을 취하지 않고/, 2 * t1 * t1],
    ];
  },
  "imaginary-square-sum-of-four-factor-product": (stem) => {
    const [, lhs, k] = /\$(.+)=(-?\d+)\$/.exec(stem)!;
    const roots = distinct(rootsOf(sideOf(`${lhs}=${k}`)));
    const im = imags(roots);
    const re = reals(roots);
    const S = num(sumOf(im));
    const P = num(prodOf(im));
    const sq = (zs: typeof roots) => num(sumOf(zs.map((z) => mul(z, z))));
    return [
      [/상수항의 부호를 바꾸지 않은/, S * S + 2 * P],
      [/허근이 아닌 .*두 근으로/, sq(re)],
      [/2\\alpha\\beta\$를 빼지 않았다/, S * S],
      [/합을 \$0\$으로 보아/, -2 * P],
      [/실근까지 네 근의 제곱/, sq(im) + sq(re)],
      [/4\\alpha\\beta\$를 뺐다/, S * S - 4 * P],
    ];
  },
  "coefficient-sum-of-biquadratic-from-imaginary-root": (stem) => {
    const [, c, d] = /한 근이 \$(\d+)\+(\d*)i\$/.exec(stem)!.map(Number);
    const dd = Number.isNaN(d) || d === 0 ? 1 : d;
    const s = c * c + dd * dd;
    // 바른 식: (x²+s)²-4c²x² → a=2s-4c², b=s²
    const a = 2 * s - 4 * c * c;
    const b = s * s;
    const s2 = c * c - dd * dd;
    return [
      [/빼지 않고 더했다/, 2 * s + 4 * c * c + b],
      [/켤레근의 곱을/, 2 * s2 - 4 * c * c + s2 * s2],
      [/곱 .*로만 보았다/, a + s],
      [/\$b\$를 빠뜨리고/, a],
      [/\$a\$를 빠뜨리고/, b],
      [/부호를 바꾸어 \$a=/, -a + b],
      [/\$x\^2=t\$로 놓은/, s - 2 * c],
    ];
  },
  "smallest-integer-for-no-real-root-of-common-part-quartic": (stem) => {
    const m = /\(x\^2([+-]\d*)x\)\^2([+-]\d*)\(x\^2/.exec(stem)!;
    const coef = (t: string) => (t === "+" ? 1 : t === "-" ? -1 : Number(t));
    const p = coef(m[1]);
    const A = coef(m[2]);
    const h = -(p * p) / 4;
    /** t²+At+k=0이 B 이상인 근을 갖지 않는 가장 작은 정수 k(B가 없으면 실근이 없는) */
    const least = (ok: (k: number) => boolean) => {
      let best = NaN;
      for (let k = 600; k >= -600; k--) {
        if (!ok(k)) break;
        best = k;
      }
      return best;
    };
    const noneFrom = (B: number) => (k: number) => {
      const D = A * A - 4 * k;
      return D < 0 || (-A + Math.sqrt(D)) / 2 < B;
    };
    const answer = least(noneFrom(h));
    const bound = -A / 2 >= h ? (A * A) / 4 : -h * h - A * h;
    return [
      [/판별식을 따지지 않고/, least((k) => h * h + A * h + k > 0)],
      [/축의 위치를 따지지 않고/, least((k) => A * A - 4 * k < 0)],
      [/판별식이 \$0\$일 때도/, least((k) => A * A - 4 * k <= 0)],
      [/함숫값이 \$0\$일 때도/, least((k) => h * h + A * h + k >= 0)],
      [/\$0\$ 이상의 값만/, least(noneFrom(0))],
      [/꼭짓점의 \$x\$좌표/, least(noneFrom(-p / 2))],
      [/경곗값의 부호를 바꾸어/, least(noneFrom(-h))],
      [/부등호를 거꾸로/, Number.isInteger(bound) ? answer - 2 : answer - 1],
      [/\$4\$를 빠뜨려/, least((k) => A * A - k < 0)],
      [/의 제곱을 \$-/, least((k) => -h * h + A * h + k > 0)],
    ];
  },
};

describe(`${LESSON} 확장 판`, () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  it("새 구조 객관식의 오답은 설명대로 다시 계산한 값과 같다", () => {
    let seen = 0;
    for (const { f, items } of wide) {
      const rule = RECOMPUTE[f.high.spec.key];
      if (!rule) continue;
      items.forEach((d, v) => {
        const { stem, choice, why } = partsOf(d, noteOf(f, v).distractors);
        const rules = rule(stem);
        expect(why.length, `${f.id} ${stem}`).toBe(4);
        for (const w of why) {
          const hit = rules.find(([clue]) => clue.test(w.text));
          expect(hit, `${f.id} 설명을 모름: ${w.text}`).toBeDefined();
          expect(choice.get(w.mark), `${f.id} ${stem} ${w.text}`).toBe(hit![1]);
          seen++;
        }
      });
    }
    expect(seen).toBeGreaterThanOrEqual(4 * 4 * 4);
  });

  it("깨진 조사 · 기계 표기가 없다", () => {
    const broken = [
      /이하이 /,
      /이상이 된다이/,
      /방향를/,
      /이다이므로/,
      /없다로 /,
      // 수식 뒤에 고르지 않은 조사 짝이 그대로 남은 것
      /\$(?:을를|를을|이가|가이|은는|는은|과와|와과)/,
      /\+-|\+ -|--/,
      /\$1x|[^0-9.]1x\^|[(+-]1x/,
      /undefined|NaN|\[object/,
    ];
    for (const { f, items } of wide)
      for (const d of items) {
        const text = [d.content, d.answer, d.solution ?? "", ...(noteOf(f, items.indexOf(d))?.distractors ?? [])].join(
          "\n",
        );
        for (const re of broken) expect(re.test(text), `${f.id} ${re} ${text.slice(0, 120)}`).toBe(false);
        // 수식 안의 물음표(빈 값)
        for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g))
          expect(math.includes("?"), `${f.id} ${math}`).toBe(false);
      }
  });

  it("늘린 객관식은 한 유형 안에서 한 정답 번호가 둘을 넘지 않는다", () => {
    for (const { f, items } of wide) {
      if (f.formats[0] !== "객관식") continue;
      const at = new Map<string, number>();
      for (const d of items) at.set(d.answer, (at.get(d.answer) ?? 0) + 1);
      for (const [mark, c] of at) expect(c, `${f.id} ${mark}`).toBeLessThanOrEqual(2);
    }
  });

  it("답이 «서로 다른 실근의 개수»인 유형은 셋까지다(같은 답이 삼분의 일을 넘지 않는 상한)", () => {
    const count = wide.find(({ f }) => f.high.spec.key === "distinct-real-root-count-of-common-part-quartic");
    expect(count?.items.length).toBe(3);
    expect(new Set(count!.items.map((d) => d.answer)).size).toBe(3);
  });
});
