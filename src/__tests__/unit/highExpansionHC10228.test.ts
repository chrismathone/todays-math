// @vitest-environment node
/**
 * HC10228(이차부등식의 해의 조건) 확장 판(`conditions/x228.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고, 여기서는 이 차시의
 * 칸 수 · 정답 자리 · 옮긴 조건의 규칙(0 · ±1과 부호는 그대로) · 답의 크기가 한 유형에서 겹치지 않는 것 · 깨진 글을 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import {
  WIDE,
  sameOf,
} from "@/lib/examStudy/families/high/common1/conditions/x228";
import { badDoubles } from "./doubleOrder";

const LESSON = "HC10228";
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

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-p-20261224.md)의 표도 고친다. */
const HC10228_CELLS = {
  "기본 객관식": 16,
  "기본 단답형": 15,
  "기본 서술형": 15,
  "응용 객관식": 20,
  "응용 단답형": 13,
  "응용 서술형": 11,
  "심화하 객관식": 15,
  "심화하 단답형": 17,
  "심화하 서술형": 20,
  "심화중 객관식": 15,
  "심화중 단답형": 23,
  "심화중 서술형": 18,
  "심화상 객관식": 15,
  "심화상 단답형": 15,
  "심화상 서술형": 15,
};

/** 수의 자리마다 견준다. 옮긴 수는 절댓값이 2 이상이고 부호가 같으며, 0 · ±1과 수가 아닌 칸은 그대로다. */
function nudgedFrom(
  base: unknown,
  next: unknown,
  seat: boolean,
  reach = 5,
): string | null {
  const walk = (b: unknown, n: unknown, at: string): string | null => {
    if (Array.isArray(b)) {
      if (!Array.isArray(n) || n.length !== b.length) return `${at} 꼴이 다름`;
      for (const [i, v] of b.entries()) {
        const bad = walk(v, n[i], `${at}.${i}`);
        if (bad) return bad;
      }
      return null;
    }
    if (typeof b !== "number" || !Number.isInteger(b) || Math.abs(b) < 2)
      return Object.is(b, n) ? null : `${at} ${b}→${n}`;
    if (typeof n !== "number") return `${at} 수가 아님`;
    return Math.sign(n) === Math.sign(b) &&
      Math.abs(n) >= 2 &&
      Math.abs(n - b) <= reach
      ? null
      : `${at} ${b}→${n}`;
  };
  const b = base as unknown[];
  const n = next as unknown[];
  const cut = seat ? b.length - 1 : b.length;
  return walk(b.slice(0, cut), n.slice(0, cut), "");
}

describe("HC10228 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10228_CELLS);
  });

  it("늘린 조건은 공개한 조건 하나에서 절댓값 2 이상인 수만 부호를 지켜 5(다른 구조가 모자란 유형은 12) 이내로 옮긴 것이다", () => {
    const bad: string[] = [];
    for (const f of wide) {
      // 새 구조(공개한 원형이 없다)는 이 규칙 밖이다.
      const base = v1.find((b) => b.id === f.high.base);
      if (!base) continue;
      const pub = base.high.spec.args;
      const seat =
        f.formats[0] === "객관식" &&
        pub.every((a) => {
          const v = a[a.length - 1];
          return (
            typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 4
          );
        });
      const reach = WIDE.has(base.high.spec.key) ? 12 : 5;
      // 87(검토): 두 끝을 작은 것부터 쓴 조건은 옮긴 뒤 두 끝을 바꾼 것이다.
      const swapped = (a: readonly unknown[]) =>
        base.high.spec.key === "solution-set-then-all-real-integer-bound"
          ? [a[0], a[2], a[1]]
          : a;
      for (const a of f.high.spec.args)
        if (
          pub.every(
            (p) =>
              nudgedFrom(p, a, seat, reach) !== null &&
              nudgedFrom(p, swapped(a), seat, reach) !== null,
          )
        )
          bad.push(`${f.id} ${JSON.stringify(a)}`);
    }
    expect(bad).toEqual([]);
  });

  it("한 유형 안에서 정답의 크기와 갈래가 같은 문항이 없다(공개한 판과 합쳐 — 옮김 · 뒤집음 · 배수를 막는다)", () => {
    const bad: string[] = [];
    for (const f of wide) {
      const base = v1.find((b) => b.id === f.high.base);
      if (!base) continue;
      const keyOf = (s: typeof f.high.spec) =>
        s.args.map((a) => {
          const c = s.make(...(a as never[]));
          return `${c.branch}|${c.answer}`;
        });
      // 공개한 문항끼리는 견주지 않는다(바꾸지 않는다). 늘린 문항을 공개한 문항 · 앞서 늘린 문항과 견준다.
      const seen = new Set(
        keyOf(base.high.spec).map((k) => k.replaceAll("-", "")),
      );
      for (const k of keyOf(f.high.spec)) {
        const plain = k.replaceAll("-", "");
        if (seen.has(plain)) bad.push(`${f.id} ${k}`);
        seen.add(plain);
      }
    }
    expect(bad).toEqual([]);
  });

  it("겹부등식의 왼쪽 끝이 오른쪽 끝보다 크지 않다(발문 · 해설 · 보기 · 채점 기준 — 2026-12-24 검토 87)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? "").replace(/\\\\/g, "\\"),
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const b of badDoubles(text)) bad.push(`${f.id} ${v + 1} ${b}`);
      }
    expect(bad).toEqual([]);
  });

  it("늘린 문항은 차시의 다른 문항(공개한 문항 포함)과 «같은 문항» 열쇠가 겹치지 않는다(배수 · 부호 · 옮김 · 문자의 일차 치환 · 등호 · 묻는 값)", () => {
    const owner = new Map<string, string>();
    for (const f of v1)
      for (const [i, a] of f.high.spec.args.entries())
        for (const k of sameOf(f.high.spec, a))
          owner.set(k, `${f.id} 공개 ${i + 1}`);
    const bad: string[] = [];
    for (const f of wide) {
      const spec = f.high.spec;
      const base = v1.find((b) => b.id === f.high.base);
      const own = spec.more?.same as
        ((...x: unknown[]) => readonly string[]) | undefined;
      for (const [i, a] of spec.args.entries()) {
        const keys = base ? sameOf(base.high.spec, a) : (own?.(...a) ?? []);
        const hit = keys.find((k) => owner.has(k));
        if (hit) bad.push(`${f.id} ${i + 1} ~ ${owner.get(hit)}`);
        for (const k of keys) owner.set(k, `${f.id} ${i + 1}`);
      }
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
        if (c > Math.ceil(all.length / 3))
          bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미, 1로 나누기 · 1을 곱하기, 같은 식의 되풀이, 0에서 빼는 셈이 없다", () => {
    const broken = [
      /이이\s/,
      /이다이므로/,
      /(을|를)(을|를)\s/,
      /가가\s/,
      /\$(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /\$1\$로 나누면/,
      /\$1\$을 곱하면/,
      /\\dfrac\{[^}]*\}\{1\}/,
      /\+-|\+ -|-\+|--/,
      /[^0-9.]1[xk](?![0-9])/,
      /\$0-/,
      /\?\?|\?\$/,
      /NaN|undefined|Infinity/,
    ];
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          note?.branch ?? "",
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const re of broken)
          if (re.test(text)) bad.push(`${f.id} ${v + 1} ${re}`);
      }
    expect(bad).toEqual([]);
  });
});
