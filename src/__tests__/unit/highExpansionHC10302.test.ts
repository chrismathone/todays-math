// @vitest-environment node
/**
 * HC10302(순열) 확장 판 x1(`counting/xk02.ts` · `counting/xk02extra.ts`)을 지킨다.
 * 공통 시험(`highExpansion.test.ts`)이 검산 · 변조 · 겹침 · 상한을 보고, 여기서는 이 차시의 칸 수 · 쓰지 않는 낱말 ·
 * 뒤 차시의 기호 · 적힌 계산 · 조사 · 채점 줄의 흔한 오류 · 새 구조의 정답 자리 · 순열의 수의 앞 첨자 표기를 본다.
 */
import { describe, expect, it } from "vitest";
import { stableStringify } from "@/lib/examStudy/identity";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { machine as moreMachine } from "@/lib/examStudy/families/high/more";
import { xk02Extra } from "@/lib/examStudy/families/high/common1/counting/xk02extra";
import { xk02More } from "@/lib/examStudy/families/high/common1/counting/xk02more";
import { xk02Fill } from "@/lib/examStudy/families/high/common1/counting/xk02fill";
import {
  FINALS,
  finalFault,
  josaFault,
  rowFault,
} from "@/lib/examStudy/families/high/common1/counting/xkit";

const LESSON = "HC10302";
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
/** 첫 묶음(열다섯 · 저마다 다섯 문항) */
const isExtra = (key: string) => xk02Extra.some((s) => s.key === key);
/** 새 구조 전부(첫 묶음과 750 안팎으로 늘리며 더한 둘째 묶음 · 마지막 채우기) */
const isFresh = (key: string) =>
  isExtra(key) || [...xk02More, ...xk02Fill].some((s) => s.key === key);

/**
 * 칸마다 공개한 문항과 합친 수. 바꾸면 보고서(high-common1-expand-k-20261224.md ·
 * high-common1-count-fill-20261225.md)의 표도 고친다.
 */
const HC10302_CELLS = {
  "기본 객관식": 23,
  "기본 단답형": 23,
  "기본 서술형": 30,
  "응용 객관식": 26,
  "응용 단답형": 25,
  "응용 서술형": 30,
  "심화하 객관식": 21,
  "심화하 단답형": 23,
  "심화하 서술형": 24,
  "심화중 객관식": 23,
  "심화중 단답형": 26,
  "심화중 서술형": 33,
  // 마지막 채우기 검토 고침(02f8b9503 — 총괄 승인): 키 차례의 산 모양 셋과 갈래 절반 규칙의 193 을 빼 28 → 24.
  "심화상 객관식": 24,
  "심화상 단답형": 25,
  "심화상 서술형": 37,
};

/**
 * 갈래가 셋에 못 미치는 새 구조와 그 갈래 수. 마지막 채우기 검토 고침(02f8b9503 — 총괄 승인 · 보고서
 * high-common1-count-fill-20261225.md §6)에서 키 차례의 산 모양 갈래를 빼 한쪽만 키 차례의 두 자리 갈래만 남았다.
 */
const NARROWED: Record<string, number> = { "height-ordered-side-lineup": 2 };

/** 글에 쓰면 안 되는 낱말(확률과 통계의 내용 포함) */
const BANNED =
  /\?|필요충분조건|필요조건|충분조건|원순열|중복순열|중복조합|같은 것이 있는 순열|이항정리|이항계수|확률|\\binom|\\mathrm\{H\}|\\Pi/;
/** 이 차시보다 뒤에 배우는 것(조합)과 조립제법(HC10106 — `p06.ts:1`. 이 차시의 풀이에는 쓰지 않는다) */
const LATER = /\\mathrm\{C\}|조합|조립제법/;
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
/** n부터 하나씩 줄여 r개를 곱한 값 */
const fall = (n: number, r: number) => {
  let v = 1;
  for (let i = 0; i < r; i++) v *= n - i;
  return v;
};
/** 수만 있는 TeX 식의 값. 순열의 수 `{}_{n}\mathrm{P}_{r}`와 계승 `n!`도 셈한다. 읽지 못하면 null */
const numeric = (tex: string): number | null => {
  let s = tex
    .replace(
      /\{\}_\{(\d+)\}\\mathrm\{P\}_\{(\d+)\}/g,
      (_, n, r) => `(${fall(+n, +r)})`,
    )
    .replace(/(\d+)!/g, (_, n) => `(${fall(+n, +n)})`)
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

describe("HC10302 확장 판 x1 — 표기 검사", () => {
  it("순열 · 조합의 수의 앞 첨자 자리 «{}_»는 지나가고, 아래첨자가 없는 빈 묶음은 여전히 막는다", () => {
    for (const ok of [
      "${}_{5}\\mathrm{P}_{2}=5\\times 4=20$",
      "${}_{n}\\mathrm{P}_{3}=2\\times {}_{n}\\mathrm{P}_{2}+4\\times {}_{n}\\mathrm{P}_{1}$",
      "${}_{6}\\mathrm{C}_{2}=15$",
    ])
      expect(moreMachine(ok), ok).toEqual([]);
    for (const bad of ["$x^{}+1$", "$f()=3$", "${}+2$", "$a{}b$"])
      expect(
        moreMachine(bad).some((m) => m.startsWith("빈 묶음")),
        bad,
      ).toBe(true);
  });
});

describe("HC10302 확장 판 x1", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10302_CELLS);
  });
  it("새 구조는 열다섯이고 저마다 다섯 문항이다(심화중 · 심화상 칸이 비지 않는다)", () => {
    const fresh = xDrafts.filter(({ f }) => isExtra(f.high.spec.key));
    expect(fresh).toHaveLength(15);
    for (const { f, items } of fresh) expect(items, f.id).toHaveLength(5);
    // 검토(HC10302 170 ~ 174)로 임원 유형을 심화상에서 심화하로 옮겨 심화하 서술형에 새 구조가 둘이다.
    const cells = new Set(
      fresh.map(({ f }) => `${f.difficulties[0]} ${f.formats[0]}`),
    );
    expect(cells.size).toBe(14);
    expect(cells.has("심화상 서술형")).toBe(false);
  });
  it("쓰지 않는 낱말 · 뒤 차시의 기호(조합 · 조립제법) · 기계 표기가 없다", () => {
    for (const [bad, n] of [
      ["$(3)^{2}-2^{2}=5$", 1],
      ["$x+-3$", 1],
      ["$1x+2$", 1],
      ["${}_{5}\\mathrm{P}_{2}=20$", 0],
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
  it("해설 · 오답 풀이 · 채점 기준의 수 계산은 적힌 대로 나온다(순열의 수와 계승 포함)", () => {
    expect(arithmetic("$3\\times 4=13$").faults).toHaveLength(1);
    expect(
      arithmetic("${}_{5}\\mathrm{P}_{2}=5\\times 4=21$").faults,
    ).toHaveLength(1);
    expect(
      arithmetic("$4!=4\\times 3\\times 2\\times 1=24$").faults,
    ).toHaveLength(0);
    let checked = 0;
    for (const { f, items } of xDrafts)
      for (const item of items) {
        const r = arithmetic(textOf(f, item));
        checked += r.checked;
        expect(r.faults, f.id).toEqual([]);
      }
    expect(checked).toBeGreaterThan(800);
  });
  it("수식 끝의 수 바로 뒤 조사가 그 수를 읽은 소리의 받침에 맞는다(«$314$로» · «$30$으로»)", () => {
    expect(numberJosa("$314$으로 시작하고 $41$를 넘고 $5$과")).toHaveLength(3);
    expect(numberJosa("$314$로 시작하고 $30$으로 $41$을 $6$과 $10$번")).toEqual(
      [],
    );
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
      const of = FINALS.get(s.key.replace(/~\d+$/, ""));
      for (const args of s.args) {
        const item = s.make(...(args as unknown[]));
        const given =
          isFresh(s.key) || !of ? undefined : of(...(args as never[]));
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
      if (!isExtra(f.high.spec.key)) continue;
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
  it("조건을 거꾸로 읽거나 빼거나 달리 읽은 수가 정답과 같은 문항은 없다(검토 HC10302 53 · HC10302w 가 — 늘린 공개 유형 포함)", () => {
    const perm = (n: number, r: number) =>
      Array.from({ length: r }, (_, i) => n - i).reduce((s, x) => s * x, 1);
    const fact = (n: number) => perm(n, n);
    // 유형마다 [정답, 달리 읽은 수들] — 발문의 수(slots)와 틀(form)만으로. 객관식도 정답의 값으로 견준다.
    const READS: Record<
      string,
      (form: number, p: number[]) => [number, number[]]
    > = {
      "relay-order-from-team": (_, [n, r]) => [perm(n, r), [fact(n)]],
      "gaps-not-adjacent": (_, [a, b]) => [
        fact(a) * perm(a + 1, b),
        [fact(b) * perm(b + 1, a)],
      ],
      "numbers-using-given-cards": (form, [n, r]) => {
        const h = [
          perm(n, r) - perm(n - 1, r),
          perm(n, r) - 2 * perm(n - 1, r) + perm(n - 2, r),
          perm(n - 1, r) - perm(n - 2, r),
        ];
        return [
          h[form],
          [...h.filter((_, i) => i !== form), perm(n - 1, r), perm(n - 2, r)],
        ];
      },
      "fix-solution-books-with-given": (form, [n, r]) => {
        const both = r * (r - 1) * perm(n - 2, r - 2);
        const none = perm(n - 2, r);
        const v = [both, perm(n, r) - none, r * perm(n - 2, r - 1)];
        return [
          v[form],
          [
            ...v.filter((_, i) => i !== form),
            none,
            perm(n, r) - both,
            r * perm(n - 1, r - 1),
          ],
        ];
      },
      "parking-with-empty-spaces": (form, [n, m]) => {
        const all = perm(n, m);
        const v = [
          fact(m + 1),
          2 * (n - 1) * perm(n - 2, m - 2),
          all - m * (m - 1) * perm(n - 2, m - 2),
        ][form];
        return [v, form === 2 ? [all - v, all - perm(n - 2, m)] : [all - v]];
      },
    };
    let seen = 0;
    for (const { f, items } of xDrafts) {
      const read = READS[f.high.spec.key];
      if (!read) continue;
      for (const d of items) {
        const { form, slots } = d.parameters as {
          form: number;
          slots: string[];
        };
        const [v, others] = read(form, slots.map(Number));
        if (f.high.spec.format !== "객관식")
          expect(d.answer.replace(/[^0-9]/g, "")).toBe(String(v));
        seen++;
        expect(others, `${f.id} ${JSON.stringify(d.parameters)}`).not.toContain(
          v,
        );
      }
    }
    // 검토(2026-12-24)가 걸린 조건을 빼게 해 relay-order~2 · gaps~2 가 줄었다(25문항).
    expect(seen).toBeGreaterThanOrEqual(25);
  });
  it("둘째 묶음은 유형마다 열 문항 이하이고 정답이 서로 다르며, 객관식 정답 번호 하나는 그 유형의 1/3 이하이다", () => {
    let seen = 0;
    for (const { f, items } of xDrafts) {
      if (!isFresh(f.high.spec.key) || isExtra(f.high.spec.key)) continue;
      seen++;
      expect(items.length, f.id).toBeLessThanOrEqual(10);
      expect(items.length, f.id).toBeGreaterThanOrEqual(6);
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
    expect(seen).toBe(xk02More.length + xk02Fill.length);
  });
  it("새 구조마다 갈래가 셋 이상이다", () => {
    for (const { f } of xDrafts) {
      const s = f.high.spec;
      if (!isFresh(s.key)) continue;
      const branches = new Set(
        s.args.map((a) => s.make(...(a as unknown[])).branch),
      );
      expect(branches.size, s.key).toBeGreaterThanOrEqual(NARROWED[s.key] ?? 3);
    }
  });
});
