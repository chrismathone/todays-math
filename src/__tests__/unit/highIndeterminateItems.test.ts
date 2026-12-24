// @vitest-environment node
/** HC10222 부정방정식의 유형 표 · 표기 · 채점 기준 · 정답 자리 · 독립 검산을 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { indeterminateLessons } from "@/lib/examStudy/families/high/common1/indeterminate";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";

const specs = indeterminateLessons.flatMap((l) => l.specs);
const families = highItemFamilies().filter((f) => f.high.lesson === "HC10222");
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [item.content, item.answer, item.solution, JSON.stringify(item)].join("\n");
const keyOf = (id: string) => id.replace(/^.*?-0222-/, "");
const byKey = (key: string) => {
  const f = families.find((g) => keyOf(g.id) === key);
  if (!f) throw Error(key);
  return itemsOf(f);
};
/** 수식 안의 정수 */
const nums = (text: string) =>
  [...text.matchAll(/-?\d+/g)].map((m) => Number(m[0]));

describe("HC10222 부정방정식", () => {
  it("확장 차시로 열려 있고 유형마다 다섯 문항이다", () => {
    const lesson = highLesson("HC10222");
    expect(lesson.scope).toBe("linked");
    expect(lesson.extension).toMatch(/학원 차시 이름/);
    for (const f of families) expect(itemsOf(f), f.id).toHaveLength(5);
    expect(new Set(specs.map((s) => s.key)).size).toBe(specs.length);
  });
  it("뒤 차시의 도구와 쓰지 않는 말이 없다", () => {
    const words = [
      "이차부등식",
      "연립부등식",
      "합동",
      "mod",
      "무한강하",
      "배수판정",
      "\\equiv",
      "\\sqrt{\\sqrt",
      "필요충분",
    ];
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = textOf(item);
        for (const w of words) expect(text, `${f.id} ${w}`).not.toContain(w);
        expect(text.replace(item.content, ""), f.id).not.toMatch(
          /\?(?![^$]*\$)/,
        );
      }
  });
  it("서술형은 다섯 단계 이상이고, 부분 점수는 덜 한 상태를, 오류와 다른 풀이는 만점과 다른 글을 쓴다", () => {
    const unfinished =
      /으나|지 않았|지 않고|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const s of specs.filter((t) => t.format === "서술형"))
      for (const a of s.args) {
        const { steps } = s.make(...a);
        expect(steps.length, s.key).toBeGreaterThanOrEqual(5);
        for (const step of steps)
          if (typeof step !== "string") {
            count++;
            expect(step[1], s.key).toMatch(unfinished);
            expect(step[2], s.key).not.toBe(step[0]);
            expect(step[3], s.key).not.toBe(step[0]);
          }
      }
    expect(count).toBeGreaterThan(0);
  });
  it("객관식은 유형마다 정답 자리가 세 곳 이상이고 정답 값 다섯이 서로 다르다", () => {
    for (const f of families.filter((g) => g.id.includes("-mcq-"))) {
      const items = itemsOf(f);
      expect(
        new Set(items.map((i) => i.answer)).size,
        f.id,
      ).toBeGreaterThanOrEqual(3);
      const s = specs.find((t) => t.key === keyOf(f.id))!;
      expect(new Set(s.args.map((a) => s.make(...a).answer)).size, f.id).toBe(
        5,
      );
    }
  });
  it("기본: 정수 · 자연수인 해의 개수를 넓은 격자에서 다시 센다(음의 약수의 짝 포함)", () => {
    for (const item of byKey("count-integer-pairs-of-shifted-product")) {
      const m = /^\$xy([+-]\d*)x([+-]\d*)y=(-?\d+)\$/.exec(item.content)!;
      const co = (t: string) => (t === "+" ? 1 : t === "-" ? -1 : Number(t));
      const [a, b, c] = [co(m[1]), co(m[2]), Number(m[3])];
      let count = 0;
      for (let x = -200; x <= 200; x++)
        for (let y = -200; y <= 200; y++)
          if (x * y + a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
    for (const item of byKey("ways-to-pay-with-two-kinds")) {
      const [a, b, c] = nums(item.content.split("구하시오")[0]).map(
        (v) => v / 100,
      );
      let count = 0;
      for (let x = 1; x <= c; x++)
        for (let y = 1; y <= c; y++) if (a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
  });
  it("기본: 넓이가 둘레보다 큰 직사각형 — 오답은 적힌 잘못대로 다시 세어 나온다", () => {
    const s = specs.find(
      (t) => t.key === "sum-of-perimeters-when-area-exceeds-perimeter",
    )!;
    for (const args of s.args) {
      const item = s.make(...args);
      const c = Number(item.slots[0]);
      const sum = (
        ok: (x: number, y: number) => boolean,
        order = true,
        per = (x: number, y: number) => 2 * (x + y),
      ) => {
        let s = 0;
        for (let x = 1; x <= 300; x++)
          for (let y = order ? x + 1 : 1; y <= 300; y++)
            if (ok(x, y)) s += per(x, y);
        return s;
      };
      const right = sum((x, y) => x * y === 2 * (x + y) + c);
      expect(item.answer).toBe(`$${right}$`);
      const said: Record<string, number> = {
        "합으로 계산": right / 2,
        "바꾼 직사각형": sum((x, y) => x * y === 2 * (x + y) + c, false),
        "더하지 않고": sum((x, y) => (x - 2) * (y - 2) === c),
        "+4$로 보아": sum((x, y) => (x - 2) * (y - 2) === c - 4),
        "x+y$로 써서": sum((x, y) => x * y === x + y + c),
        정사각형도:
          right + sum((x, y) => x === y && x * y === 2 * (x + y) + c, false),
      };
      for (const [value, because] of item.wrong ?? []) {
        const hit = Object.entries(said).find(([k]) => because.includes(k));
        expect(hit, because).toBeDefined();
        expect(Number(value), because).toBe(hit![1]);
      }
    }
  });
});
