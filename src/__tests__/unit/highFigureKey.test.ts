// @vitest-environment node
/**
 * 그림이 있는 문항의 «같은 문항» 열쇠(`more.ts` 의 `lookAt` · `figureKey.ts`). 발문이 «그림과 같이»뿐이어도 그림의
 * 내용이 다르면 다른 문항이고, 집합 이름 · 원소를 적은 차례만 바꾼 그림은 같은 문항이다. 그림이 없으면 지금 열쇠 그대로.
 */
import { describe, expect, it } from "vitest";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { mapping } from "@/lib/examStudy/families/high/mapping";
import {
  lookAt,
  scaledKey,
  shapeKey,
  stemKey,
  Taken,
} from "@/lib/examStudy/families/high/more";
import type { HighCase, HighSpec } from "@/lib/examStudy/families/high/spec";
import { venn, type Venn } from "@/lib/examStudy/families/high/venn";

const PROMPT = "그림과 같은 두 집합 $A$, $B$에 대하여 $n(A\\cup B)$의 값은?";
/** 발문은 같고 그림만 조건에 따라 다른 유형 */
const specOf = (figure: (k: number) => unknown): HighSpec =>
  ({
    prompt: PROMPT,
    make: (k: number): HighCase => ({
      branch: "한 갈래",
      slots: [],
      answer: "3",
      steps: ["풀이"],
      figure: figure(k) as HighCase["figure"],
    }),
  }) as unknown as HighSpec;
const look = (s: HighSpec, k: number) => lookAt(s, [k])!;
const same = (s: HighSpec, i: number, j: number) => {
  const t = new Taken();
  t.add(look(s, i));
  return t.has(look(s, j));
};

const v = (cells: Venn["cells"], sets: string[] = ["A", "B"]): Venn => ({
  universe: "U",
  sets,
  cells,
  shade: [],
});
const VENNS = [
  v([
    { in: ["A"], items: ["1", "2"] },
    { in: ["A", "B"], items: ["3"] },
    { in: ["B"], items: ["4"] },
  ]),
  v([
    { in: ["A"], items: ["1"] },
    { in: ["A", "B"], items: ["2", "3"] },
    { in: ["B"], items: ["4"] },
  ]),
  // 첫째의 A · B 를 맞바꾼 그림(칸의 원소는 그대로 따라간다)과, 칸 안 원소의 차례만 바꾼 그림
  v([
    { in: ["B"], items: ["1", "2"] },
    { in: ["A", "B"], items: ["3"] },
    { in: ["A"], items: ["4"] },
  ]),
  v([
    { in: ["B"], items: ["4"] },
    { in: ["A"], items: ["2", "1"] },
    { in: ["A", "B"], items: ["3"] },
  ]),
];
const MAPS = [
  mapping({
    sets: [
      { name: "X", items: ["1", "2"] },
      { name: "Y", items: ["a", "b"] },
    ],
    arrows: [
      [0, 0, 0],
      [0, 1, 1],
    ],
  }),
  mapping({
    sets: [
      { name: "X", items: ["1", "2"] },
      { name: "Y", items: ["a", "b"] },
    ],
    arrows: [
      [0, 0, 1],
      [0, 1, 0],
    ],
  }),
  // 첫째에서 원소를 적은 차례만 바꾼 그림
  mapping({
    sets: [
      { name: "X", items: ["2", "1"] },
      { name: "Y", items: ["b", "a"] },
    ],
    arrows: [
      [0, 1, 1],
      [0, 0, 0],
    ],
  }),
];

describe("그림이 있는 문항의 같은 문항 열쇠", () => {
  it("발문이 같아도 벤 그림의 칸이 다르면 다른 문항이다", () => {
    const s = specOf((k) => venn(VENNS[k]!));
    expect(look(s, 0).stem).toBe(look(s, 1).stem);
    expect(same(s, 0, 1)).toBe(false);
  });
  it("집합 이름을 맞바꾸거나 칸 안 원소의 차례만 바꾼 벤 그림은 같은 문항이다", () => {
    const s = specOf((k) => venn(VENNS[k]!));
    expect(same(s, 0, 2)).toBe(true);
    expect(same(s, 0, 3)).toBe(true);
  });
  it("대응 그림: 화살표가 다르면 다른 문항, 원소를 적은 차례만 바꾸면 같은 문항이다", () => {
    const s = specOf((k) => MAPS[k]);
    expect(same(s, 0, 1)).toBe(false);
    expect(same(s, 0, 2)).toBe(true);
  });
  it("그림이 없는 문항의 열쇠는 발문의 열쇠 그대로다(공개한 유형 전부의 첫 조건)", () => {
    let n = 0;
    for (const f of highItemFamilies()) {
      const s = f.high.spec as HighSpec;
      const args = (s.args as unknown[][])[0];
      const l = args && lookAt(s, args);
      if (!l || l.item.figure) continue;
      expect([l.exact, l.scaled, l.shape]).toEqual([
        stemKey(l.stem),
        scaledKey(l.stem),
        shapeKey(l.stem),
      ]);
      n++;
    }
    expect(n).toBeGreaterThan(1000);
  });
});
