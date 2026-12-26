// @vitest-environment node
/**
 * 공통수학1 확장 판(`more.ts` · `common1/x01*.ts`)을 지킨다.
 * 공개한 문항은 그대로이고, 확장 문항은 검산 · 변조 · 겹침 · 상한 · 표기 검사를 지난다.
 */
import { describe, expect, it } from "vitest";
import { mutations } from "../../../scripts/qa/high-items/mutations";
import PASSED_IDLE from "../fixtures/highExpansionPassedIdle.json";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { highFamilyKey } from "@/lib/examStudy/families/high/family";
import { X1_PINS, x1Families } from "@/lib/examStudy/families/high/expansion";
import { stemWithFigure } from "@/lib/examStudy/families/high/figureKey";
import {
  HIGH_EXPANSIONS,
  HIGH_LESSON_SPECS,
  choiceTwin,
  highExpansionFamilies,
  highItemFamilies,
  publishedSame,
} from "@/lib/examStudy/families/high";
import {
  division,
  gaps,
  pair,
  pairOf,
  remainders,
  triple,
  tripleFamily,
} from "@/lib/examStudy/families/high/common1/same";
import { P, p } from "@/lib/examStudy/families/high/mp";
import { answerKey } from "@/lib/examStudy/families/high/check";
import {
  echoes,
  lookAt,
  machine,
  realWrong,
  sameKeys,
  scaledKey,
  shapeKey,
  stemKey,
  Taken,
  twinKeys,
  vague,
} from "@/lib/examStudy/families/high/more";
import { fitJosa } from "@/lib/examStudy/families/high/spec";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

const CHOICE_MARKS = ["①", "②", "③", "④", "⑤"];
/**
 * 늘린 판에 들인 통과 판이 이미 지니고 온 것(2026-12-24 x1 올리기). 그 통과 커밋에서도 같은 것이 나온다 —
 * HC10301 은 5897a2cb3 의 이 시험이 빨갛고, HC10208 은 47a2fc041 의 같은 유형을 같은 도구로 돌려 같은 넷이 나왔다,
 * HC10219 는 68afeb6a6 의 이 시험이 빨갛다(첫 실패에서 멈추던 시험이라 HC10220 의 둘은 모아 세게 고친 뒤 보였다 —
 * 정답 자리 · 갈래 · 같은 답은 발문과 답만 보므로, 덤프와 글자까지 같은 통과 판에서도 같다). 바꾸어도 답과 중간값이 우연히 같은 변조(주사위 합 10 과 11 의 27 가지 ·
 * 중근 조건에서 일차항의 부호처럼)이고, 문항은 얼린 대로 둔다. 고침은 다음 고침 묶음(pub2)에.
 */
const PASSED_ANSWER_SPOTS: readonly string[] = [
  "h1-mcq-0219-product-of-x-from-square-sum-of-x ②③②③",
  "h1-mcq-0220-positive-pair-of-homogeneous-factor~2 ③④④",
  "h1-mcq-0220-product-xy-from-perfect-square~2 ②②③",
];
/** 갈래 하나가 절반을 · 같은 답이 삼분의 일을 넘는 유형(위와 같은 까닭 — 답과 발문이 통과 판 덤프와 같다) */
const PASSED_SHARES: readonly string[] = [
  "h1-short-0301-three-digit-digit-product~2 갈래 같은 숫자가 있는 묶음이 있음 4/6",
  "reasoning-h1-0301-natural-triples-in-order-with-sum~2 갈래 세 수가 같을 수 없음 4/6",
  // 마지막 공개 묶음(2026-12-25): 통과본 덤프의 조건 그대로 얼린 세 유형(발문 · 정답 · 보기가 덤프와 같다).
  "h1-short-0211-sum-of-meeting-counts 갈래 접하는 k가 있음 3/4",
  "h1-short-0224-solution-but-no-integer~2 갈래 끝점이 같으면 해가 없음 4/7",
  "reasoning-h1-0223-square-coefficient-four-cases~2 갈래 두 값에서 해가 다름 4/6",
  // 여섯 단원 보강의 독립 검토(2026-12-26): 같은 문항 · 높이로 문항을 빼고 빈자리를 채우지 않아(총괄 지시) 남은 쏠림.
  "h1-short-0217-coefficient-sum-of-cubic-whose-roots-are-squares-of-roots~2 갈래 새 세 근의 합이 양수 4/7",
  "h1-short-0217-two-coefficients-of-rational-cubic-with-a-given-irrational-root~2 갈래 나머지 근이 양수 4/7",
  "reasoning-h1-0217-constant-and-the-two-roots-whose-product-is-given~2 갈래 두 근이 허근 4/7",
  "reasoning-h1-0217-cubic-from-an-integer-root-and-two-conjugate-irrational-roots~2 갈래 켤레인 두 근의 합이 0이 아님 4/7",
  "reasoning-h1-0217-sum-of-squares-and-sum-of-cubes-of-three-roots~2 갈래 세 근의 곱이 양수 4/6",
  "h1-short-0229-absolute-split-range-minimum~2 갈래 한 조각은 축이 밖 4/7",
  "h1-short-0229-both-signs-on-range-integer-count~2 갈래 축이 범위 안 4/7",
  "h1-short-0229-two-variables-max-below-min-extreme~2 갈래 f의 축이 범위 안 4/7",
  "reasoning-h1-0229-graph-between-two-lines-written~2 갈래 위로 볼록 4/7",
  "reasoning-h1-0229-moving-window-outside-roots-written~2 갈래 두 조각이 남음 4/7",
  "reasoning-h1-0229-parabola-below-line-slope-written~2 갈래 등호 포함 4/7",
];
/**
 * 유형의 조건에는 남아 있지만 이번 공개에서 뺀 문항(`withheld.json`) 가운데, 공개한 판과 같은 문항이라 뺀 것.
 * 공개한 유형 exactly-one-boy-pair 에 main 재검토(640494195)가 같은 조건 [3, 9] 를 더했다 — 명부에는 행이 없다.
 */
const WITHHELD_SAME = new Set([
  "reasoning-h1-0304-exactly-one-boy-pair~2 [3,9]",
]);
const WITHHELD_STEMS = new Set([
  "reasoning-h1-0304-exactly-one-boy-pair~2 남학생 $3$명과 여학생 $9$명을 두 명씩 짝을 지어 묶을 때, 남학생끼리 짝이 된 것이 정확히 하나인 경우의 수를 구하고, 그 과정을 서술하시오.",
]);
const span2 = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).flatMap((x) =>
    Array.from(
      { length: hi - lo + 1 },
      (_, j) => [x, lo + j] as [number, number],
    ),
  );

const v1 = highItemFamilies();
// 운영에 내는 길(얼린 조건 · 고르지 않고 쓸 조건 — `x1Families`). 마지막 공개 묶음(2026-12-25)의 21차시는 갈래마다 고른
// 조건을 통과본 덤프에서 되찾아 얼렸으므로, 얼리지 않고 새로 고르면 내는 문항과 다른 조건이 나온다(HC10304 는 공개한 판의
// 재검토 뒤 고를 조건이 모자라 멈춘다). 앞 25차시는 얼린 것과 새로 고른 것이 같다(pin-x1 moved 0).
const wide = x1Families();
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const all = (fs: typeof v1) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const v1Drafts = all(v1);
const xDrafts = all(wide);
const lessons = HIGH_EXPANSIONS.map((x) => x.lesson);
/** HC10101 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10101_CELLS = {
  "기본 객관식": 38,
  "기본 단답형": 38,
  "기본 서술형": 38,
  "응용 객관식": 38,
  "응용 단답형": 37,
  "응용 서술형": 38,
  // 재검토 뒤: degree-of-combination~2 9 → 6(참 · 거짓의 꼴), four-cyclic-sums 10 → 8(가까운 짝)
  // 마지막 고침 뒤: degree-of-combination~2 6 → 2(ㄴ · ㄷ이 다른 판단), no-pair-for-k 10 → 8,
  // same-degree-for-all-k 10 → 7(A 하나에 한 문항)
  "심화하 객관식": 30,
  "심화하 단답형": 38,
  "심화하 서술형": 34,
  "심화중 객관식": 29,
  "심화중 단답형": 45,
  "심화중 서술형": 29,
  "심화상 객관식": 29,
  "심화상 단답형": 32,
  "심화상 서술형": 25,
};

/** 한 유형(공개한 판과 늘린 판)의 문항과 조건 */
const groups = xDrafts.map(({ f, items }) => {
  const base = v1Drafts.find((d) => d.f.id === f.high.base);
  return {
    f,
    spec: f.high.spec,
    rows: [
      ...(base
        ? base.f.high.spec.args.map((args, v) => ({
            args,
            d: base.items[v],
            v1: true,
          }))
        : []),
      ...f.high.spec.args.map((args, v) => ({ args, d: items[v], v1: false })),
    ],
  };
});

describe("되풀이를 막는 시험(HC10101 독립 검토 뒤)", () => {
  it("한 유형 안에서 보기 다섯과 정답이 모두 같은 두 문항이 없다(공개한 판 포함)", () => {
    for (const { f, rows } of groups) {
      if (f.formats[0] !== "객관식") continue;
      const seen = new Map<string, boolean>();
      for (const { d, v1 } of rows) {
        const k = choiceTwin(d);
        if (seen.has(k))
          expect(v1 && seen.get(k), `${f.id} ${d.content}`).toBe(true);
        seen.set(k, v1);
      }
    }
  });
  it("답에 쓰이는 값의 열쇠가 같은 두 조건이 없다(공개한 판 포함, 늘린 판끼리)", () => {
    for (const { f, spec, rows } of groups) {
      const seen = new Map<string, boolean>();
      for (const { args, v1 } of rows)
        for (const k of WITHHELD_SAME.has(`${f.id} ${JSON.stringify(args)}`)
          ? []
          : twinKeys(spec, args as unknown[])) {
          // 공개한 판끼리의 겹침은 고치지 않는다(얼린 조건).
          if (seen.has(k)) expect(v1 && seen.get(k), `${f.id} ${k}`).toBe(true);
          seen.set(k, v1);
        }
    }
  });
  it("열쇠는 두 식의 이름이나 답에 쓰이지 않는 수만 바꾼 조건을 같은 것으로 본다", () => {
    const spec = (key: string) =>
      wide.find((f) => f.id.endsWith(key))!.high.spec;
    const tw = (key: string, ...a: unknown[]) => twinKeys(spec(key), a);
    // 두 최고차항의 계수만 다르고 합이 같다.
    expect(tw("sum-degree-lead~2", "2x^3+x-1", "-x^3+x^2")).toEqual(
      tw("sum-degree-lead~2", "3x^3+x-1", "-2x^3+x^2"),
    );
    // 연산의 수만 다르다.
    expect(tw("defined-operation", 0, 2, "x^2", "x+1")).toEqual(
      tw("defined-operation", 0, 3, "x^2", "x+1"),
    );
    // 같은 합에서 최댓값과 최솟값.
    expect(tw("six-arrangements~2", 14, "최댓값")).toEqual(
      tw("six-arrangements~2", 14, "최솟값"),
    );
  });
  it("조건마다 스스로 견준 흠이 없다(오답 설명 · 오류 · 대안의 값)", () => {
    for (const { f, spec } of groups)
      for (const args of spec.args) {
        const why = (
          spec.more?.audit as ((...a: unknown[]) => unknown) | undefined
        )?.(...(args as unknown[]));
        expect(why || false, `${f.id} ${JSON.stringify(args)}`).toBe(false);
      }
    // 조건을 얼린 차시(`x1FinalArgs.json`)는 고르기를 건너뛰어 검사가 여기서 처음 돈다 — HC10230 · HC10229 · HC10217
    // 을 얼린 뒤(2026-12-26) 이 맥에서 tsx 로 55초(HC10230 19초 · HC10224 20초 · HC10223 12초, 글 고침은 2초).
  }, 180_000);
  it("늘린 문항의 오답 설명은 어떤 잘못인지 말한다(«잘못 계산했다»만으로 끝나지 않는다)", () => {
    expect(vague("$x$의 계수를 잘못 계산했다.")).toBe(true);
    expect(vague("대입한 값을 잘못 계산했다.")).toBe(true);
    expect(vague("겹치는 차수를 잘못 셌다.")).toBe(true);
    expect(vague("$x$의 계수에 $k$를 곱하지 않았다.")).toBe(false);
    const bad: string[] = [];
    for (const { f } of xDrafts)
      for (const { distractors } of f.high.notes.values())
        for (const d of distractors)
          if (vague(d.replace(/^\S+\s/, ""))) bad.push(`${f.id} ${d}`);
    expect(bad).toEqual([]);
  });
  it("열쇠는 두 식의 이름을 맞바꾸거나 한 식에 -1을 곱한 조건을 같은 것으로 본다(재검토 242 · 245)", () => {
    const spec = wide.find((f) => f.id.endsWith("two-combinations-both-low"))!
      .high.spec;
    // -A+B와 kA-3B / A-B와 -3A+kB: 이름을 바꾸면 글자까지 같다.
    expect(twinKeys(spec, [3, -1, 1, -3, 1])).toEqual(
      twinKeys(spec, [3, 1, -1, -3, 0]),
    );
    // A-B와 -A+B
    expect(twinKeys(spec, [2, 1, -1, 2, 0])).toEqual(
      twinKeys(spec, [2, -1, 1, 2, 0]),
    );
  });
  it("발문의 꼴 열쇠는 x를 -x로, 인수 사이 상수배 옮김, 괄호 식 전체의 상수배를 같다고 본다(HC10102 검토 12)", () => {
    const same = (a: string, b: string) =>
      expect(shapeKey(a)).toBe(shapeKey(b));
    const differ = (a: string, b: string) =>
      expect(shapeKey(a)).not.toBe(shapeKey(b));
    same("$(4x+6)(4x^2-6x+9)$를 전개", "$(2x+3)(8x^2-12x+18)$를 전개");
    same("$4(x^3-1)$의 값", "$8(x^3+1)$의 값");
    same("$(2x+2y)(3x-3y+4)$를 전개", "$(2x-2y)(3x+3y+4)$를 전개");
    differ("$k$의 값이 $5$", "$k$의 값이 $7$");
    differ("$A=x^2+3x-1$, $B=x-2$", "$A=x^2+3x-1$, $B=x+2$");
    // 펼친 다항식의 계수는 그 자체가 조건이다(six-arrangements: 여섯 식의 합).
    differ(
      "더하였더니 $28x^2+28x+28$이 되었다",
      "더하였더니 $16x^2+16x+16$이 되었다",
    );
  });
  it("열쇠는 답에 쓰이지 않는 항만 다른 것과 한 차수 계수의 부호를 모두 뒤집은 것을 같은 것으로 본다(HC10101 마지막 고침 7)", () => {
    const spec = (key: string) =>
      wide.find((f) => f.id.endsWith(key))!.high.spec;
    const meet = (key: string, a: unknown[], b: unknown[]) =>
      expect(
        twinKeys(spec(key), a).some((k) => twinKeys(spec(key), b).includes(k)),
        key,
      ).toBe(true);
    // 세 식의 x²의 계수의 부호만 모두 반대(321 · 323)
    meet(
      "integer-pairs-linear",
      ["2x^2+x+5", "x^2+3x+4", "3x^2-x-2", 4],
      ["-2x^2+x+5", "-x^2+3x+4", "-3x^2-x-2", 4],
    );
    // A, B가 같고 C만 다름(140 · 145)
    meet(
      "choose-pair-lower-degree~2",
      ["3x^2+2x+4", "-3x^2-2x+5", "x^2+x"],
      ["3x^2+2x+4", "-3x^2-2x+5", "2x^2-x"],
    );
    // 일차항과 상수항이 같고 x²의 계수만 부호가 다름(95 · 96)
    meet(
      "drop-degree-multiplier~2",
      ["6x^2+3x-1", "-2x^2-x+5"],
      ["-6x^2+3x-1", "-2x^2-x+5"],
    );
    // 좌변이 같아 답 k가 같음(359 · 361), B의 부호만 다른 좌변(365 · 366)
    meet(
      "no-pair-for-k",
      ["A-2B", "x^2+1", 2, "x^2+3"],
      ["A-2B", "x^2+1", 2, "x^2+5"],
    );
    meet(
      "no-pair-for-k",
      ["A-3B", "x^2+1", 4, "x^2+3"],
      ["A+3B", "x^2+1", 4, "x^2+3"],
    );
    // A가 같음(368 · 375)
    meet(
      "same-degree-for-all-k",
      ["x^2+1", 1, 2, 3, 1],
      ["x^2+1", -1, -2, -3, 1],
    );
  });
  it("표기 검사는 «+-», «--», 띄어 쓴 «+ -»를 막는다(HC10101 마지막 고침 8)", () => {
    expect(machine("$kA+-6B$")).not.toEqual([]);
    expect(machine("$x--3$")).not.toEqual([]);
    expect(machine("$kA+ -6B$")).not.toEqual([]);
    expect(machine("$kA-6B$")).toEqual([]);
  });
  it("«문자 하나에 괄호»는 합성함수 · 거듭 합성 · 역함수 표기의 (x)만 통과시킨다(HC20305 — 총괄 허락)", () => {
    const passes = [
      "$(g\\circ h)(x)$",
      "$(h\\circ (g\\circ f))(x)$",
      "$((h\\circ g)\\circ f)(x)$",
      "$(g\\circ f)^{-1}(x)$",
      "$(f\\circ g^{-1})(x)$",
      "$f^{-1}(x)$",
      "$f^{n}(x)$",
      "$f^{n+1}(x)$",
      "$f^{n-1}(x)$",
      "$f^{10}(x)$",
      "$f^2(x)$",
      "$g^{3}(x)$",
    ];
    for (const t of passes)
      expect(
        machine(t).filter((m) => m.startsWith("문자 하나에 괄호")),
        t,
      ).toEqual([]);
    const caught = [
      "$3(x)$",
      "$(a+b)(x)$",
      "$x^{2}(x)$",
      "$x^2(x)$",
      "$k^{n}(x)$",
      "$(x+1)\\circ (x)$",
    ];
    for (const t of caught)
      expect(
        machine(t).some((m) => m.startsWith("문자 하나에 괄호")),
        t,
      ).toBe(true);
    // 같은 수식 안에서 합성 표기는 통과해도 뒤쪽의 3(a+b)(x)는 걸린다.
    expect(
      machine("$(g\\circ h)(x)+3(a+b)(x)$").filter((m) =>
        m.startsWith("문자 하나에 괄호"),
      ),
    ).toHaveLength(1);
  });
  it("확장 판의 검산은 발문이 성립 조건을 어기면 던진다(two-misread-factors: 두 괄호의 계수가 같음)", () => {
    const f = wide.find((w) => w.id.endsWith("two-misread-factors~2"))!;
    const spec = f.high.spec;
    const slots = spec.make(...(spec.args[0] as unknown[])).slots.map(String);
    const check = spec.check as unknown as (s: string[]) => unknown;
    expect(() => check(slots)).not.toThrow();
    expect(() =>
      check(slots.map((s, i) => (i === 1 ? slots[0] : s))),
    ).toThrow();
  });
  it("한 유형의 객관식 정답 자리가 세 곳 이상에 놓인다", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      // 문항이 둘 이하인 유형(degree-of-combination~2)은 자리 수가 문항 수를 넘을 수 없다.
      if (f.formats[0] !== "객관식" || items.length < 3) continue;
      const at = new Set(items.map((d) => d.answer));
      const seq = items.map((d) => d.answer).join("");
      if (at.size < 3) bad.push(`${f.id} ${seq}`);
    }
    // 통과 판이 지니고 온 것은 이름을 붙여 둔다(`PASSED_ANSWER_SPOTS`) — 더 늘거나 사라지면 운다.
    expect(bad.sort()).toEqual([...PASSED_ANSWER_SPOTS].sort());
  });
  it("«같은 수» 열쇠를 쓰는 차시의 객관식은 부호만 다른 보기의 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이지 않다(HC10104 d77aaeef4 재검토 5)", () => {
    const sameLessons = new Set(
      HIGH_EXPANSIONS.filter((x) => x.same).map((x) => x.lesson),
    );
    const bad: string[] = [];
    let seen = 0;
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식" || !sameLessons.has(f.high.lesson))
        continue;
      for (const d of items) {
        const vals = [...d.content.matchAll(/[①②③④⑤]\s*\$(-?\d+)\$/g)].map(
          (m) => Number(m[1]),
        );
        if (vals.length !== 5) continue;
        seen++;
        const a = vals["①②③④⑤".indexOf(d.answer.trim())];
        const pairs = vals.filter((v) => v > 0 && vals.includes(-v)).length;
        if (a && vals.includes(-a) && pairs < 2)
          bad.push(`${f.id} ${vals.join(",")} ${d.answer}`);
      }
    }
    expect(seen).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  });
});

describe("확장 판의 틀", () => {
  it("공개한 유형의 조건과 id는 바뀌지 않는다", () => {
    for (const { lesson, specs } of HIGH_LESSON_SPECS)
      for (const s of specs) {
        // 공개 판의 글 고침(`fixes.ts`)은 유형의 틀을 새로 짓지만 조건(`args`)은 얼린 그 배열 그대로다.
        const f = v1.find(
          (g) => g.high.spec.key === s.key && g.high.spec.args === s.args,
        );
        expect(f, `${lesson} ${s.key}`).toBeDefined();
        expect(sizeOf(f!)).toBe(s.args.length);
      }
    expect(v1.some((f) => f.id.includes("~2"))).toBe(false);
  });
  it("확장 판은 몇 번 만들어도 같은 조건을 고른다", () => {
    const a = wide.map((f) => [f.id, f.high.spec.args]);
    // 모듈의 기억을 쓰지 않도록 조건만 다시 견준다.
    expect(JSON.stringify(a)).toBe(
      JSON.stringify(
        highExpansionFamilies(X1_PINS).map((f) => [f.id, f.high.spec.args]),
      ),
    );
  });
  it("공개한 유형을 늘린 판은 출제할 때 원래 유형과 같은 묶음 키를 쓴다", () => {
    for (const f of wide) {
      if (!f.id.includes("~2")) {
        expect(f.high.base).toBeUndefined();
        continue;
      }
      const base = v1.find((g) => g.id === f.high.base);
      expect(base, f.id).toBeDefined();
      expect(highFamilyKey(f.high.base ?? f.id, f.formats[0])).toBe(
        highFamilyKey(base!.id, base!.formats[0]),
      );
    }
  });
});

describe("확장 문항", () => {
  it("모든 문항이 발문을 다시 읽는 검산을 지난다", () => {
    for (const { f, items } of xDrafts)
      for (const item of items) {
        const r = verifyDraft(f, item);
        expect(r.valid, `${f.id} ${r.errors}`).toBe(true);
      }
    // 46차시 7,366문항(마지막 공개 묶음 뒤)이라 기본 20초를 넘는다.
  }, 600_000);
  it.each(lessons)(
    "%s: 발문의 수나 부호를 바꾸면 답이나 중간값이 맞지 않는다",
    (lesson) => {
      const own = xDrafts.filter(({ f }) => f.high.lesson === lesson);
      expect(own.length).toBeGreaterThan(0);
      // 통과 판이 이미 지니고 온 것(줄 머리 그대로)은 따로 센다 — 더 늘거나 사라지면 운다.
      const known = [
        ...((PASSED_IDLE as Record<string, string[]>)[lesson] ?? []),
      ].sort();
      const found = own
        .flatMap(({ f, items }) => mutations(f, items))
        .map((m) => m.split("\n")[0]!);
      expect(found.filter((m) => !known.includes(m))).toEqual([]);
      expect(found.sort()).toEqual(known);
    },
  );
  it("발문이 공개한 문항 · 다른 확장 문항과 겹치지 않고, 수를 배수로 바꾼 것도 겹침으로 본다", () => {
    const seen = new Set<string>();
    for (const { items } of v1Drafts)
      for (const d of items)
        seen.add(
          stemWithFigure(
            normalizeTaskText(d.content),
            d.figureSpec,
            d.choiceFigureSpecs,
          ),
        );
    for (const { f, items } of xDrafts)
      for (const d of items) {
        if (WITHHELD_STEMS.has(`${f.id} ${d.content}`)) continue;
        const t = stemWithFigure(
          normalizeTaskText(d.content),
          d.figureSpec,
          d.choiceFigureSpecs,
        );
        expect(seen.has(t), `${f.id} ${d.content}`).toBe(false);
        seen.add(t);
      }
    const taken = new Taken();
    const look = (stem: string) => ({
      exact: stemKey(stem),
      scaled: scaledKey(stem),
      shape: stem,
    });
    taken.add(look("$A=2x^2+4x-6$일 때"));
    expect(taken.has(look("$A=-4x^2-8x+12$일 때"))).toBe(true);
    expect(taken.has(look("$A=x^2+2x-3$일 때"))).toBe(true);
    expect(taken.has(look("$A=3x^2+6x+9$일 때"))).toBe(false);
  });
  it("공개한 문항과 합쳐 갈래 하나가 절반을, 같은 답이 삼분의 일을 넘지 않는다", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const notes = [...f.high.notes.values()];
      const baseNotes = base ? [...base.f.high.notes.values()] : [];
      const total = items.length + (base?.items.length ?? 0);
      const branches = new Map<string, number>();
      for (const n of [...notes, ...baseNotes])
        branches.set(n.branch, (branches.get(n.branch) ?? 0) + 1);
      for (const [b, c] of branches)
        if (c > Math.floor(total / 2))
          bad.push(`${f.id} 갈래 ${b} ${c}/${total}`);
      const answers = new Map<string, number>();
      for (const s of [f.high.spec, ...(base ? [base.f.high.spec] : [])])
        for (const a of s.args) {
          const k = answerKey(fitJosa(s.make(...(a as never[])).answer));
          answers.set(k, (answers.get(k) ?? 0) + 1);
        }
      // 합이 셋보다 적은 유형은 같은 답이 없어야 한다(`more.ts`의 `pickMore`와 같은 상한).
      for (const [k, c] of answers)
        if (c > Math.max(1, Math.floor(total / 3)))
          bad.push(`${f.id} 답 ${k} ${c}/${total}`);
    }
    // 통과 판이 지니고 온 것은 이름을 붙여 둔다(`PASSED_SHARES`) — 더 늘거나 사라지면 운다.
    expect(bad.sort()).toEqual([...PASSED_SHARES].sort());
  });
  it("기계 표기 · 물음표 · 소수점이 없고, 정답 수가 발문에 그대로 있지 않다", () => {
    for (const { f, items } of xDrafts)
      for (const d of items) {
        expect(machine([d.content, d.answer].join("\n")), f.id).toEqual([]);
        expect(
          machine(
            [
              d.solution,
              JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\"),
            ].join("\n"),
            true,
          ),
          f.id,
        ).toEqual([]);
      }
    for (const f of wide)
      for (const a of f.high.spec.args) {
        const l = lookAt(f.high.spec, a as unknown[]);
        expect(l, f.id).toBeDefined();
        expect(
          echoes(fitJosa(l!.item.answer), l!.stem),
          `${f.id} ${l!.stem}`,
        ).toBe(false);
      }
  });
  it("HC10101의 칸마다의 문항 수는 보고서의 표와 같다(독립 검토 뒤 모자란 칸은 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      if (f.high.lesson !== "HC10101") continue;
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10101_CELLS);
  });
  it("발문 · 정답 · 해설 · 채점 기준 · 오답 설명에 치환되지 않은 틀과 undefined · NaN · [object가 없다(HC10103 검토 1-1)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.answer,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          ...(note?.distractors ?? []),
        ].join("\n");
        // `${}_{n}\mathrm{P}_{r}`의 앞 첨자 자리는 틀이 아니다(경우의 수 차시 — 81ceebf88 의 시험과 같다).
        const hit = /\$\{(?!\}_)|undefined|NaN|\[object/.exec(text);
        if (hit)
          bad.push(
            `${f.id} ${v + 1}: ${text.slice(Math.max(0, hit.index - 30), hit.index + 30)}`,
          );
      }
    expect(bad).toEqual([]);
  });
  it("늘린 객관식은 이웃한 수로 채운 보기(near · split)를 쓰지 않고 실제 잘못의 값 넷을 보기로 쓴다(HC10101~10103 검토)", () => {
    const bad: string[] = [];
    for (const f of wide)
      if (f.formats[0] === "객관식")
        for (const a of f.high.spec.args)
          if (!realWrong(f.high.spec.make(...(a as never[]))))
            bad.push(`${f.id} ${JSON.stringify(a)}`);
    expect(bad).toEqual([]);
  });
  it("객관식 오답은 서로 다르고 정답과 다르다", () => {
    for (const { f } of xDrafts)
      if (f.formats[0] === "객관식")
        for (const x of f.high.notes.values())
          expect(x.distractors, f.id).toHaveLength(4);
  });
  it("fourth-power-gap-with-order 의 오답은 모두 설명대로 계산한 값이다(HC10104 89047474a 재검토 1 · 2)", () => {
    // 설명마다 두 수 x, y로 다시 계산한다(만드는 쪽의 식을 쓰지 않는다).
    const by: Record<string, (x: number, y: number) => number> = {
      "$|x|<|y|$를 쓰지 않고 $x+y$를 양수로 골랐다.": (x, y) =>
        -(x * x + y * y) * (x + y) * (x - y),
      "$x^2+y^2$ 대신 $(x+y)^2$의 값을 곱했다.": (x, y) =>
        (x + y) ** 3 * (x - y),
      "$x-y$ 대신 $(x-y)^2$의 값을 곱했다.": (x, y) =>
        (x * x + y * y) * (x + y) * (x - y) ** 2,
      "$x+y$ 대신 $(x+y)^2$의 값을 곱했다.": (x, y) =>
        (x * x + y * y) * (x + y) ** 2 * (x - y),
      "$x^2+y^2$ 대신 $(x-y)^2$의 값을 곱했다.": (x, y) =>
        (x - y) ** 3 * (x + y),
      "$x^2+y^2$ 대신 $(x+y)^2+(x-y)^2$의 값을 곱했다.": (x, y) =>
        ((x + y) ** 2 + (x - y) ** 2) * (x + y) * (x - y),
      "$x^2-y^2=(x+y)(x-y)$에서 $x+y$를 빠뜨렸다.": (x, y) =>
        (x * x + y * y) * (x - y),
      "$x^2-y^2=(x+y)(x-y)$에서 $x-y$를 빠뜨렸다.": (x, y) =>
        (x * x + y * y) * (x + y),
      "$x^2-y^2=(x+y)(x-y)$에서 $x+y$와 $x-y$를 곱하지 않고 더했다.": (x, y) =>
        (x * x + y * y) * (x + y + (x - y)),
    };
    const pairOfQm = (Q: number, m: number) =>
      span2(-20, 20).filter(
        ([x, y]) =>
          x > y &&
          Math.abs(x) < Math.abs(y) &&
          x * x + y * y === Q &&
          x * y === m,
      );
    const bad: string[] = [];
    // 고를 수 있는 모든 조건에서 만든 오답(걸러 낸 뒤)
    const s = wide.find(
      (f) => f.high.spec.key === "fourth-power-gap-with-order",
    )!.high.spec;
    let seen = 0;
    for (const a of s.more!.each()) {
      const [Q, m] = a as [number, number];
      const [[x, y]] = pairOfQm(Q, m);
      for (const [w, why] of s.make(Q, m).wrong ?? []) {
        seen++;
        if (!by[why]) bad.push(`모르는 설명 ${why}`);
        else if (by[why](x, y) !== Number(w))
          bad.push(`${Q},${m} ${why} ${w} ≠ ${by[why](x, y)}`);
      }
    }
    expect(seen).toBeGreaterThan(0);
    // 낸 문항의 보기와 오답 설명
    for (const { f, items } of xDrafts) {
      if (f.high.spec.key !== "fourth-power-gap-with-order") continue;
      f.high.spec.args.forEach((a, i) => {
        const [Q, m] = a as [number, number];
        const [[x, y]] = pairOfQm(Q, m);
        const { choices } = parseProblemContent(items[i].content);
        const note = [...f.high.notes.values()][i];
        for (const d of note.distractors) {
          const k = CHOICE_MARKS.indexOf(d.slice(0, 1));
          const why = d.slice(2);
          const v = Number(String(choices[k]).replaceAll("$", "").trim());
          if (!by[why] || by[why](x, y) !== v)
            bad.push(`${f.id} ${Q},${m} ${d} 보기 ${v}`);
        }
      });
    }
    expect(bad).toEqual([]);
  });
  it("«같은 수» 열쇠를 쓰는 차시(HC10104부터)는 차시 전체에서 같은 수의 열쇠가 겹치지 않고 실수가 아닌 조건이 없다(HC10104 검토)", () => {
    const bad: string[] = [];
    for (const x of HIGH_EXPANSIONS) {
      if (!x.same) continue;
      const seen = publishedSame(x.lesson);
      for (const f of wide) {
        if (f.high.lesson !== x.lesson) continue;
        for (const a of f.high.spec.args)
          for (const k of WITHHELD_SAME.has(`${f.id} ${JSON.stringify(a)}`)
            ? []
            : sameKeys(f.high.spec, a as unknown[])) {
            if (k.startsWith("!") || seen.has(k))
              bad.push(`${f.id} ${JSON.stringify(a)} ${k}`);
            seen.add(k);
          }
      }
    }
    expect(bad).toEqual([]);
  });
  it("«같은 수» 열쇠는 배수 · 부호 · 모두에 같은 수 더하기 · 같은 두 수의 다른 값 묻기를 같은 것으로 본다(HC10104 검토)", () => {
    // 두 수의 합과 곱: (2, -3)과 (-4, -12)는 두 수 3, -1과 6, -2(두 배)이다.
    expect(pairOf(2, -3)).toBe(pairOf(-4, -12));
    // 제곱의 합과 곱(cube-gap-from-squares-and-product)으로 쓴 같은 두 수 3, -1
    expect(pair(10 + 2 * -3, 10 - 2 * -3)).toBe(pairOf(2, -3));
    // 세 수 1, 2, 4와 11, 12, 14(모두 10을 더함)는 이웃한 차가 1, 2로 같고, 2, 4, 8(두 배)의 차 2, 4도 같은 열쇠이다.
    expect(gaps(1, 2)).toBe(gaps(2, 4));
    // 실수가 아닌 두 수 · 세 수는 «!»로 막는다.
    expect(pairOf(1, 1).startsWith("!")).toBe(true);
    expect(tripleFamily(1, 1).startsWith("!")).toBe(true);
    expect(triple(3, 3, 1)).toContain(tripleFamily(3, 3));
  });
  it("나눗셈의 «같은 수» 열쇠는 x를 a-x · x+t로 바꾼 것도 같은 것으로 본다(HC10105 0c11f377d 검토)", () => {
    // swapped-divisor-and-quotient: x를 1-x로 바꾼 짝(나머지의 부호까지)
    expect(division(p("x+2"), p("x^2+x+3"), p("2x-5"))).toBe(
      division(p("x-3"), p("x^2-3x+5"), p("2x+3")),
    );
    // height-from-volume ["2x+4","x^2+2x-4"]와 공개한 coefficients-by-exact-division ["x^2+4x-1",3](x를 x+1로)
    expect(division(p("x^2+2x-4"), p("2x+4"), P.num(0))).toBe(
      division(p("x^2+4x-1"), p("x+3"), P.num(0)),
    );
    // 옮기지 않은 다른 나눗셈은 다르다.
    expect(division(p("x+2"), p("x^2+x+3"), p("2x-5"))).not.toBe(
      division(p("x+2"), p("x^2+x+3"), p("2x-3")),
    );
    // 나머지만 다루는 열쇠도 나누는 식을 기준으로 옮긴다.
    expect(remainders(p("x^2+1"), p("x+2"), p("x-1"))).toBe(
      remainders(p("x^2+2x+2"), p("x+3"), p("x")),
    );
  });
  it("서술형 채점의 부분 점수 · 대안 · 오류가 서로 겹치지 않고, 오류가 만점 줄과 같지 않다(HC10104 검토)", () => {
    type Crit = {
      expected: string;
      alternatives?: string[];
      errors?: string[];
      scoring?: { partial?: { condition: string }[] };
    };
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const cs = ((d.rubric as { criteria?: Crit[] } | undefined)?.criteria ??
          []) as Crit[];
        for (const c of cs) {
          const alt = new Set(c.alternatives ?? []);
          const part = (c.scoring?.partial ?? []).map((p) => p.condition);
          for (const p of part)
            if (alt.has(p)) bad.push(`${f.id} ${v + 1} 부분=대안: ${p}`);
          for (const e of c.errors ?? [])
            if (alt.has(e) || part.includes(e) || e === c.expected)
              bad.push(`${f.id} ${v + 1} 오류: ${e}`);
        }
      }
    expect(bad).toEqual([]);
  });
});
