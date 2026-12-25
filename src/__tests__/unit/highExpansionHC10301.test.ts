// @vitest-environment node
/**
 * HC10301(경우의 수) 확장 판 x1(`counting/xk01.ts` · `counting/xk01extra.ts`)을 지킨다.
 * 공통 시험(`highExpansion.test.ts`)이 검산 · 변조 · 겹침 · 상한을 보고, 여기서는 이 차시의 칸 수 · 쓰지 않는 낱말 ·
 * 뒤 차시의 기호 · 적힌 계산 · 조사 · 채점 줄의 흔한 오류 · 새 구조의 정답 자리를 본다.
 */
import { describe, expect, it } from "vitest";
import { stableStringify } from "@/lib/examStudy/identity";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { xk01Extra } from "@/lib/examStudy/families/high/common1/counting/xk01extra";
import { xk01More } from "@/lib/examStudy/families/high/common1/counting/xk01more";
import { xk01Fill } from "@/lib/examStudy/families/high/common1/counting/xk01fill";
import {
  FINALS,
  finalFault,
  josaFault,
  rowFault,
} from "@/lib/examStudy/families/high/common1/counting/xkit";

const LESSON = "HC10301";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const draftsOf = (f: (typeof v1)[number]) =>
  Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v));
const xDrafts = wide.map((f) => ({ f, items: draftsOf(f) }));
const textOf = (
  f: (typeof v1)[number],
  item: ReturnType<(typeof v1)[number]["generate"]>,
) => {
  const note = f.high.notes.get(stableStringify(item.parameters));
  return [
    item.content,
    item.answer,
    item.solution,
    ...(note?.distractors ?? []),
    JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
  ].join("\n");
};

/**
 * 검토(HC10301w, 2026-12-24)가 판단이 같거나 난도에 못 미치는 틀을 빼게 해 좁힌 유형: [문항 수 하한, 갈래 수 하한].
 * 갈래가 둘이면 갈래마다 절반까지라 문항 수가 짝수로 묶인다.
 */
const NARROWED: Record<string, readonly [number, number]> = {
  "painting-neighbouring-regions": [4, 2],
  "quadratic-coefficients-from-range": [6, 2],
  "distinct-terms-of-expansion": [6, 2],
  "coefficient-pairs-by-root-signs": [8, 2],
  // 마지막 채우기 검토 고침(02f8b9503 — 총괄 승인): x + 2y = n 꼴 셋을 미지수 셋인 꼴로 바꿔 갈래가 둘이 됐다.
  "solution-count-to-n": [10, 2],
};

/**
 * 칸마다 공개한 문항과 합친 수. 바꾸면 보고서(high-common1-expand-k-20261224.md · 마지막 채우기
 * high-common1-count-fill-20261225.md)의 표도 고친다. 마지막 채우기가 심화하 단답 · 서술, 심화중 객관 · 단답에 열씩 더했다.
 */
const HC10301_CELLS = {
  "기본 객관식": 23,
  "기본 단답형": 23,
  "기본 서술형": 25,
  "응용 객관식": 25,
  "응용 단답형": 21,
  "응용 서술형": 22,
  "심화하 객관식": 24,
  "심화하 단답형": 38,
  "심화하 서술형": 30,
  "심화중 객관식": 32,
  "심화중 단답형": 30,
  "심화중 서술형": 28,
  "심화상 객관식": 25,
  "심화상 단답형": 27,
  "심화상 서술형": 25,
};

/** 글에 쓰면 안 되는 낱말(확률과 통계의 내용 포함)과 이 차시보다 뒤에 배우는 기호 */
const BANNED =
  /\?|필요충분조건|필요조건|충분조건|원순열|중복순열|중복조합|같은 것이 있는 순열|이항정리|이항계수|확률|\\binom|\\mathrm\{H\}|\\Pi/;
const LATER = /\\mathrm\{[PC]\}|\d!|계승|순열|조합|조립제법/;
/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다. */
const MACHINE: readonly (readonly [string, RegExp])[] = [
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["겹친 부호", /[+-]\s*[+-]/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["빈 묶음", /\(\)|\{\}(?!_)/],
  ["괄호 친 수의 거듭제곱", /\(\d+\)\^/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
/** 수만 있는 TeX 식의 값. 읽지 못하면 null */
const numeric = (tex: string): number | null => {
  let s = tex
    .replace(/\\times|\\cdot/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\dfrac/g, "\\frac")
    .replace(/\s/g, "");
  for (let i = 0; i < 5; i++)
    s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))");
  s = s.replace(/\^\{([^{}]*)\}/g, "**($1)").replace(/\^(\d)/g, "**$1");
  if (!/^[-+*/().\d]+$/.test(s) || !/\d/.test(s)) return null;
  try {
    const v = Function(`return (${s});`)() as unknown;
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
};
/**
 * 수식 끝의 수 바로 뒤 조사. 끝자리를 읽은 소리로 받침을 본다 — 0(영 · 십 · 백 · 천 · 만) · 3 · 6은 받침, 1 · 7 · 8은 ㄹ,
 * 2 · 4 · 5 · 9는 없음. ㄹ 받침은 «로»를 쓰고 «을 · 이 · 과 · 은»을 쓴다.
 */
const numberJosa = (text: string) => {
  const kind = (n: string) =>
    "2459".includes(n.at(-1)!)
      ? "none"
      : "178".includes(n.at(-1)!)
        ? "l"
        : "yes";
  return [
    ...text.matchAll(/(\d+)\$(으로|로|을|를|이|가|과|와|은|는)(?![가-힣])/g),
  ]
    .filter(([, n, p]) => {
      const k = kind(n);
      return (
        (p === "으로" && k !== "yes") ||
        (p === "로" && k === "yes") ||
        (["을", "이", "과", "은"].includes(p) && k === "none") ||
        (["를", "가", "와", "는"].includes(p) && k !== "none")
      );
    })
    .map(([m]) => m);
};
/** 적힌 «식=값»이 적힌 대로 나오는지 본다. */
const arithmetic = (text: string) => {
  const faults: string[] = [];
  let checked = 0;
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g)) {
    const parts = math.split("=");
    for (let k = 0; k + 1 < parts.length; k++) {
      const a = parts[k].trim();
      const b = parts[k + 1].trim();
      if (a && a === b && !/^[a-z]$/.test(a)) faults.push(`같은 식: ${math}`);
      const va = numeric(a.replace(/^.*(?:\\leq|\\geq|<|>|,)/, ""));
      const vb = numeric(b.replace(/(?:\\leq|\\geq|<|>|,).*$/, ""));
      if (va === null || vb === null) continue;
      checked++;
      if (Math.abs(va - vb) > 1e-9) faults.push(`계산: ${math}`);
    }
  }
  return { faults, checked };
};

describe("HC10301 확장 판 x1", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10301_CELLS);
  });
  it("새 구조는 열다섯이고 저마다 다섯 문항이다(심화중 · 심화상 칸이 비지 않는다)", () => {
    const fresh = xDrafts.filter(({ f }) =>
      xk01Extra.some((s) => s.key === f.high.spec.key),
    );
    expect(fresh).toHaveLength(15);
    for (const { f, items } of fresh) expect(items, f.id).toHaveLength(5);
    const cells = new Set(
      fresh.map(({ f }) => `${f.difficulties[0]} ${f.formats[0]}`),
    );
    expect(cells.size).toBe(15);
  });
  it("쓰지 않는 낱말 · 뒤 차시의 기호(순열 · 조합 · 계승 · 조립제법) · 기계 표기가 없다", () => {
    for (const [bad, n] of [
      ["$(3)^{2}-2^{2}=5$", 1],
      ["$x+-3$", 1],
      ["$1x+2$", 1],
      ["$3^{2}-2^{2}=5$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    for (const { f, items } of xDrafts)
      for (const item of items) {
        const text = textOf(f, item);
        expect(machine(text), f.id).toEqual([]);
        expect(text.replace(item.content, ""), f.id).not.toMatch(BANNED);
        expect(item.content.replace(/\?/g, ""), f.id).not.toMatch(BANNED);
        expect(text, f.id).not.toMatch(LATER);
      }
  });
  it("해설 · 오답 풀이 · 채점 기준의 수 계산은 적힌 대로 나온다", () => {
    expect(arithmetic("$3\\times 4=13$").faults).toHaveLength(1);
    expect(arithmetic("$13=13$").faults).toHaveLength(1);
    let checked = 0;
    for (const { f, items } of xDrafts)
      for (const item of items) {
        const r = arithmetic(textOf(f, item));
        checked += r.checked;
        expect(r.faults, f.id).toEqual([]);
      }
    expect(checked).toBeGreaterThan(800);
  });
  it("수식 끝의 수 바로 뒤 조사가 그 수를 읽은 소리의 받침에 맞는다", () => {
    expect(numberJosa("$314$으로 시작하고 $41$를 넘고 $5$과")).toHaveLength(3);
    for (const { f, items } of xDrafts)
      for (const item of items)
        expect(numberJosa(textOf(f, item)), f.id).toEqual([]);
  });
  it("조사와 어미가 받침에 맞는다", () => {
    expect(josaFault("방향를 바꾼다")).toHaveLength(1);
    for (const { f, items } of xDrafts)
      for (const item of items)
        expect(josaFault(textOf(f, item)), f.id).toEqual([]);
  });
  it("채점 줄의 흔한 오류대로 계산한 값이 정답이나 맞는 중간값이 아니다", () => {
    for (const { f } of xDrafts)
      for (const args of f.high.spec.args) {
        const item = f.high.spec.make(...(args as unknown[]));
        expect(rowFault(item), `${f.id} ${JSON.stringify(args)}`).toBe(false);
      }
  });
  it("서술형의 채점 줄마다 흔한 오류를 끝까지 따라 푼 답이 있고, 그 답은 정답이 아니다", () => {
    let seen = 0;
    for (const { f } of xDrafts) {
      if (f.formats[0] !== "서술형") continue;
      const s = f.high.spec;
      const fresh = xk01Extra.some((x) => x.key === s.key);
      const of = FINALS.get(s.key.replace(/~\d+$/, ""));
      for (const args of s.args) {
        const item = s.make(...(args as unknown[]));
        const given = fresh || !of ? undefined : of(...(args as never[]));
        expect(finalFault(item, given), `${f.id} ${JSON.stringify(args)}`).toBe(
          false,
        );
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(40);
  });
  it("객관식의 오답 풀이는 적힌 대로 계산하면 그 보기의 값이 나온다", () => {
    let seen = 0;
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      for (const item of items) {
        const choices = new Map(
          [...item.content.matchAll(/([①②③④⑤])\s*\$([^$]+)\$/g)].map(
            ([, k, v]) => [k, v.replace(/\s/g, "")],
          ),
        );
        const note = f.high.notes.get(stableStringify(item.parameters));
        for (const d of note?.distractors ?? []) {
          const k = d.trim()[0];
          const value = choices.get(k);
          expect(value, `${f.id} ${d}`).toBeDefined();
          const tail = [...d.matchAll(/\$([^$]+)\$/g)].map(([, m]) =>
            m.replace(/\s/g, ""),
          );
          expect(
            tail.some((m) => m === value || m.endsWith(`=${value}`)),
            `${f.id} ${d}`,
          ).toBe(true);
          seen++;
        }
      }
    }
    expect(seen).toBeGreaterThan(100);
  });
  it("새 구조의 객관식은 다섯 문항의 정답 번호가 모두 다르고, 모든 새 구조의 다섯 정답이 서로 다르다", () => {
    for (const { f, items } of xDrafts) {
      if (!xk01Extra.some((s) => s.key === f.high.spec.key)) continue;
      const answers = items.map((d) => d.answer.trim());
      expect(new Set(answers).size, f.id).toBe(items.length);
      if (f.formats[0] === "객관식")
        expect([...answers].sort(), f.id).toEqual(["①", "②", "③", "④", "⑤"]);
    }
  });
  it("고른 조건은 고정표와 같다(검토를 지난 문항을 다시 뽑지 않는다 — 2026-12-24 결정)", () => {
    // 표를 바꾸는 것은 문항을 바꾸는 것이다. 새 유형을 더할 때만 그 유형의 줄이 늘고, 있던 줄이 바뀌면 다시 검토에 넣는다.
    const table = Object.fromEntries(
      xDrafts.map(({ f, items }) => [
        f.id,
        items.map((d) => `${stableStringify(d.parameters)} → ${d.answer}`),
      ]),
    );
    expect(table).toMatchSnapshot();
  });
  it("조건을 거꾸로 읽은 수(전체에서 답을 뺀 수)가 정답과 같은 단답형 · 서술형은 없다(검토 HC10302 53을 둘째 묶음에도)", () => {
    // 유형마다 «조건이 없을 때의 전체»(발문의 수만으로). 틀 form 과 발문의 수 slots 를 받는다.
    const TOTAL: Record<string, (form: number, p: number[]) => number | null> =
      {
        "painting-neighbouring-regions": (form, [n]) =>
          n ** (form === 2 ? 5 : 4),
        "quadratic-coefficients-from-range": (_, [n]) => n * n,
        "coefficient-pairs-by-root-signs": (_, [p, q, k]) =>
          (p + q + 1) * (2 * k + 1),
        "integer-pairs-absolute-inequality": (form, [n]) =>
          form >= 2 ? 2 * n * (n + 1) + 1 : null,
        // 디지털 시계: 네 숫자가 모두 다른 시각 644 · 1시부터 n시까지의 시각 60n
        "digital-clock-times": (form, [n]) => [null, 644, 60 * n][form],
        // 약수 고치기의 둘째 틀(m의 배수인 약수): 전체는 N의 양의 약수의 개수
        "fix-divisor-count": (form, [N]) =>
          form === 1
            ? Array.from({ length: N }, (_, i) => i + 1).filter(
                (d) => N % d === 0,
              ).length
            : null,
      };
    let seen = 0;
    for (const { f, items } of xDrafts) {
      const total = TOTAL[f.high.spec.key];
      if (!total) continue;
      for (const d of items) {
        const { form, slots } = d.parameters as {
          form: number;
          slots: string[];
        };
        const t = total(form, slots.map(Number));
        if (t === null) continue;
        seen++;
        expect(
          2 * Number(d.answer.replace(/[^0-9]/g, "")),
          `${f.id} ${slots}`,
        ).not.toBe(t);
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it("근의 부호: 두 근의 합의 부호를 거꾸로 읽은 수(a > 0 쪽을 쓴 것)가 정답과 같지 않다(검토 HC10301w 8)", () => {
    const pos = (p: number, k: number) =>
      Array.from({ length: p }, (_, i) =>
        Math.min(k, Math.floor(((i + 1) * (i + 1)) / 4)),
      ).reduce((s, x) => s + x, 0);
    const items = xDrafts
      .filter(({ f }) => f.high.spec.key === "coefficient-pairs-by-root-signs")
      .flatMap(({ items }) => items);
    expect(items.length).toBeGreaterThanOrEqual(5);
    for (const d of items) {
      const { form, slots } = d.parameters as { form: number; slots: string[] };
      const [p, q, k] = slots.map(Number);
      expect(p, JSON.stringify(slots)).not.toBe(q);
      const [right, reversed] =
        form === 1 ? [pos(p, k), pos(q, k)] : [p * k, q * k];
      expect(d.answer).toBe(`$${right}$`);
      expect(reversed).not.toBe(right);
    }
  });
  it("둘째 묶음 · 마지막 채우기는 유형마다 열 문항 이하이고 정답이 서로 다르며, 객관식 정답 번호 하나는 그 유형의 1/3 이하이다", () => {
    let seen = 0;
    for (const { f, items } of xDrafts) {
      if (![...xk01More, ...xk01Fill].some((s) => s.key === f.high.spec.key))
        continue;
      seen++;
      expect(items.length, f.id).toBeLessThanOrEqual(10);
      expect(items.length, f.id).toBeGreaterThanOrEqual(
        NARROWED[f.high.spec.key]?.[0] ?? 6,
      );
      if (f.formats[0] === "객관식") {
        const marks = new Map<string, number>();
        for (const d of items)
          marks.set(d.answer.trim(), (marks.get(d.answer.trim()) ?? 0) + 1);
        for (const [mark, n] of marks)
          expect(n, `${f.id} ${mark}`).toBeLessThanOrEqual(
            Math.floor(items.length / 3),
          );
      } else {
        const answers = items.map((d) => d.answer.trim());
        expect(new Set(answers).size, f.id).toBe(items.length);
      }
    }
    expect(seen).toBe(xk01More.length + xk01Fill.length);
  });
  it("새 구조마다 갈래가 셋 이상이다", () => {
    for (const { f } of xDrafts) {
      const s = f.high.spec;
      if (
        ![...xk01Extra, ...xk01More, ...xk01Fill].some((x) => x.key === s.key)
      )
        continue;
      const branches = new Set(
        s.args.map((a) => s.make(...(a as unknown[])).branch),
      );
      expect(branches.size, s.key).toBeGreaterThanOrEqual(
        NARROWED[s.key]?.[1] ?? 3,
      );
    }
  });
});
