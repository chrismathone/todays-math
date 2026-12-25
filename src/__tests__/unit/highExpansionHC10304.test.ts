// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10304(조 나누기 · `common1/x304*.ts`)의 칸 표와 새 구조를 지킨다.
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
import { x304 } from "@/lib/examStudy/families/high/common1/x304";
import { x304Extra } from "@/lib/examStudy/families/high/common1/x304extra";
import { C, P, fact } from "@/lib/examStudy/families/high/common1/counting/kit";

const LESSON = "HC10304";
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
const HC10304_CELLS = {
  "기본 객관식": 15,
  "기본 단답형": 19,
  "기본 서술형": 22,
  "응용 객관식": 28,
  // 마지막 채우기(`x304fill2.ts`): 학생 수 거꾸로 10 · 몇 조에만 과제 8 · 한 학생이 두 학생과 떨어지기 6.
  "응용 단답형": 31,
  "응용 서술형": 23,
  "심화하 객관식": 18,
  "심화하 단답형": 14,
  "심화하 서술형": 19,
  "심화중 객관식": 15,
  "심화중 단답형": 20,
  // 둘째 검토 96(공개 [3,2]의 남녀를 맞바꾼 [2,3])과 갈래 절반을 지키려고 95([5,1])를 뺐다.
  "심화중 서술형": 17,
  "심화상 객관식": 24,
  // 채우기 묶음(`x304fill.ts`)의 리그전 유형 6.
  "심화상 단답형": 21,
  "심화상 서술형": 20,
};

/* ── 식의 값 ─────────────────────────────────────────────────────────── */

/** `{}_{9}\mathrm{C}_{4}`, `\dfrac{a}{b}`, `\times`, `\div`, `5!`, `2^{3}`만 든 식을 계산한다. 다른 것이 있으면 undefined. */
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
/** 글의 마지막 수식의 마지막 마디 값 */
function lastValue(text: string): number | undefined {
  const maths = [...text.matchAll(/\$([^$\n]+)\$/g)].map((m) => m[1]);
  for (let i = maths.length - 1; i >= 0; i--) {
    const parts = maths[i].split("=");
    const v = value(parts[parts.length - 1]);
    if (v !== undefined) return v;
  }
  return undefined;
}
/**
 * 글의 수식 가운데 마지막 마디가 그 값인 것이 있는가. 공개한 판의 글은 값을 문장 가운데에서 내고 «$3!=6$은 곱하지
 * 않았다»처럼 뒤에 다른 수를 덧붙이기도 해서, 마지막 수식만 보지 않는다.
 */
function reaches(text: string, want: number): boolean {
  return [...text.matchAll(/\$([^$\n]+)\$/g)].some((m) => {
    const parts = m[1].split("=");
    return value(parts[parts.length - 1]) === want;
  });
}

describe("HC10304 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10304_CELLS);
  });

  it("새 구조는 열넷이고 저마다 정한 수를 고른다", () => {
    // every-group-mixed(검토 85 ~ 87 — 두 조건이 모두 답을 가르는 조건이 둘뿐)는 지웠다(보고서 §12).
    expect(x304Extra).toHaveLength(14);
    // three-friends-equal-groups 를 심화하에서 응용으로 옮겨(검토 — 난이도) 응용 객관식에 둘, 심화하 · 심화중 객관식에 없다.
    expect(
      new Set(x304Extra.map((s) => `${s.difficulty} ${s.format}`)).size,
    ).toBe(13);
    expect(
      x304Extra.find((s) => s.key === "three-friends-equal-groups")!.difficulty,
    ).toBe("응용");
    for (const s of x304Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f ? sizeOf(f) : 0, s.key).toBe(s.more!.count);
    }
    expect(x304Extra.some((s) => s.key === "every-group-mixed")).toBe(false);
  });

  it("검토가 같은 수라 한 짝은 «같은 수» 열쇠가 같다", () => {
    const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === LESSON)!.specs;
    const of = (key: string): HighSpec => {
      const base = specs.find((s) => s.key === key);
      return base
        ? widen(base, x304.more[key])
        : x304Extra.find((s) => s.key === key)!;
    };
    const keys = (key: string, args: unknown[]) => sameKeys(of(key), args);
    const meets = (a: [string, unknown[]], b: [string, unknown[]]) =>
      keys(...a).some((k) => keys(...b).includes(k));
    // 나누기만 한 것과 나누어 준 것(검토 2 ~ 4 — 공개 1 ~ 3과 묶음의 크기가 같다)
    expect(
      meets(
        ["books-into-unequal-bundles", [2, 3, 5, true, 5]],
        ["books-into-unequal-bundles", [2, 3, 5, false, 2]],
      ),
    ).toBe(true);
    expect(
      meets(
        ["books-into-unequal-bundles", [3, 4, 5, false, 2]],
        ["books-into-unequal-bundles", [3, 4, 5, true, 4]],
      ),
    ).toBe(true);
    // 조 둘에서 두 학생이 서로 다른 조 = 반장 둘이 서로 다른 조(검토 45 — 공개 [8,4,2])
    expect(
      meets(
        ["two-friends-same-or-apart", [8, 4, 2, true, 4]],
        ["leaders-in-separate-groups", [8, 4, 2]],
      ),
    ).toBe(true);
    // 조 셋에서 세 학생이 모두 다른 조 = 반장 셋이 모두 다른 조(검토 65 — 공개 [12,4,3])
    expect(
      meets(
        ["three-friends-equal-groups", [4, 3, false, 1]],
        ["leaders-in-separate-groups", [12, 4, 3]],
      ),
    ).toBe(true);
    // 공 7개를 2개 이상씩 똑같은 상자 셋에 = 학생 7명을 2명, 2명, 3명의 세 조로(검토 75 — 공개 [2,3])
    expect(
      meets(
        ["identical-boxes-three-nonempty", [7, 2]],
        ["students-into-teams-some-equal", [2, 3, 3]],
      ),
    ).toBe(true);
    // 학생 8명을 3명 이상씩 몇 조로 = 두 조로(검토 98 = 89)
    expect(
      meets(
        ["groups-of-at-least-t", [8, 3]],
        ["two-groups-at-least-t", [8, 3, false, 1]],
      ),
    ).toBe(true);
    // 같은 인원에서 «적어도 두 명»과 «모두 다른 조»(검토 125 · 127, 130 · 공개 [4,3,0])
    expect(
      meets(
        ["three-friends-in-groups", [4, 3, 1, 1]],
        ["three-friends-in-groups", [4, 3, 0, 1]],
      ),
    ).toBe(true);
    expect(
      meets(
        ["three-friends-in-groups", [5, 3, 1, 2]],
        ["three-friends-in-groups", [5, 3, 0, 1]],
      ),
    ).toBe(true);
    // «두 명만 같은 조»는 «모두 다른 조»와 세는 식이 달라 막지 않는다.
    expect(
      meets(
        ["three-friends-in-groups", [2, 3, 2, 5]],
        ["three-friends-in-groups", [2, 3, 0, 3]],
      ),
    ).toBe(false);
  });

  it("두 차시 모두 한 유형 안에서 두 무리를 맞바꾸었을 뿐인 문항(발문의 수와 정답이 같은 짝)이 없다(둘째 검토 HC10304 96)", () => {
    const bad: string[] = [];
    let count = 0;
    for (const lesson of ["HC10303", "HC10304"]) {
      const pool = [...highItemFamilies(), ...highExpansionFamilies()].filter(
        (f) => f.high.lesson === lesson,
      );
      const seen = new Map<string, string>();
      for (const f of pool) {
        const base = f.high.spec.key.replace(/~\d+$/, "");
        for (let v = 0; v < sizeOf(f); v++) {
          const d = f.generate(0, v);
          // 보기 줄은 빼고 발문의 수만 모은다(차례는 보지 않는다).
          const stem = d.content
            .split("\n")
            .filter((l) => !/^[①②③④⑤] /u.test(l))
            .join("\n");
          const nums = (stem.match(/\d+/g) ?? [])
            .map(Number)
            .sort((a, b) => a - b)
            .join(",");
          // 객관식은 정답 번호가 아니라 그 보기의 값을 본다.
          const mark = d.content.match(new RegExp(`^${d.answer} (.+)$`, "mu"));
          const key = `${base}|${nums}|${(mark ? mark[1] : d.answer).replace(/\s/g, "")}`;
          const who = `${f.high.spec.key} ${v + 1}`;
          count++;
          if (seen.has(key)) bad.push(`${lesson} ${who} = ${seen.get(key)}`);
          else seen.set(key, who);
        }
      }
    }
    expect(count).toBeGreaterThan(700);
    expect(bad).toEqual([]);
  });

  it("늘린 공개 유형은 한 유형에서 열 개를 넘지 않고, 늘리지 않기로 한 유형은 비어 있다", () => {
    for (const [key, m] of Object.entries(x304.more)) {
      expect(m.count, key).toBeLessThanOrEqual(10);
      const f = wide.find((g) => g.high.spec.key === `${key}~2`);
      expect(f ? sizeOf(f) : 0, key).toBe(m.count);
    }
    // 늘리지 않는 유형(보고서 표): 남은 조건이 없거나, 공개한 판이 한 갈래를 넷 써서 합쳐 절반을 넘거나,
    // 대진표 모양을 공개한 판이 다 썼다.
    for (const key of [
      "cars-with-one-driver-each",
      "students-into-teams-some-equal",
      "identical-boxes-three-nonempty",
      "leaders-in-separate-groups",
      "card-pairs-sum-parity",
      "mixed-doubles-from-two-groups",
      "identical-boxes-two-balls-apart",
      "bracket-count-basic",
      "bracket-meet-only-in-final",
      "bracket-strong-teams-not-paired",
    ])
      expect(x304.more[key].count, key).toBe(0);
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
        if (shown === right) bad.push(`${f.id} ${v} ${mark} 정답과 같음`);
        if (shown === undefined || !reaches(w, shown))
          bad.push(`${f.id} ${v} ${w.slice(0, 60)} → ${shown}에 안 닿음`);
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
      if (last && !reaches(last, answer))
        bad.push(
          `${f.id} ${v} 마지막 다른 풀이가 답에 안 닿음: ${last.slice(0, 60)}`,
        );
    }
    expect(bad).toEqual([]);
  });

  it("뒤 차시의 도구와 이 차시에서 쓰지 않는 말이 없다", () => {
    const banned =
      /중복조합|중복순열|원순열|확률|같은 것이 있는 순열|\\binom|\\mathrm\{H\}|이항정리|최단 경로/;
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
