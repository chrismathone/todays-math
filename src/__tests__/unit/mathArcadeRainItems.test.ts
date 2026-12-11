// @vitest-environment node
import { describe, expect, it } from "vitest";
import { arcadeRng } from "@/lib/math-arcade/rng";
import {
  RAIN_GRADES,
  rainItem,
  rainKinds,
  rainNumber,
  type RainItem,
} from "@/lib/math-arcade/rainItems";

/**
 * 연산 산성비의 식 — 학년별 짧은 계산식과 보기 넷 (Wire · Hi-fi · 합의 2026-12-11).
 *
 * 방울 하나는 2 ~ 4초 안에 암산으로 풀고 번호를 고른다. 그래서 여기서 지키는 것은 셋이다.
 *  1. 답이 맞다 — 글을 시험 쪽에서 다시 계산한다(만든 쪽이 적어 준 답을 믿지 않는다).
 *  2. 보기만 보고는 못 맞힌다 — 정답의 자리가 고르고, 답에만 눈에 띄는 짝이 붙는 보기 묶음이 없다.
 *  3. 그 학년까지 배운 것만 — 초등에 음수 · 문자 · 제곱근이 없다.
 */

const MINUS = "−";
const ELEMENTARY = ["초3", "초4", "초5", "초6"];

/** 학년마다 씨앗 400개 — 지시서의 잣대 그대로. */
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
/** 종류 하나를 따로 볼 때는 표본이 모자라 씨앗을 더 쓴다. */
const MORE_SEEDS = Array.from({ length: 2000 }, (_, i) => i + 1);

const itemsOf = (grade: string, seeds: readonly number[] = SEEDS) =>
  seeds.map((seed) => rainItem(grade, arcadeRng(seed)));

const SAMPLE = new Map<string, RainItem[]>(
  RAIN_GRADES.map((grade) => [grade, itemsOf(grade)]),
);
const WIDE = new Map<string, RainItem[]>(
  RAIN_GRADES.map((grade) => [grade, itemsOf(grade, MORE_SEEDS)]),
);

type Graded = { grade: string; item: RainItem };
const everyItem = (): Graded[] =>
  RAIN_GRADES.flatMap((grade) =>
    SAMPLE.get(grade)!.map((item) => ({ grade, item })),
  );
/** 어긋난 것을 «학년 글 → 보기»로 적어 낸다 — 빨강일 때 무엇이 틀렸는지 바로 보이게. */
const show = ({ grade, item }: Graded) =>
  `${grade} «${item.text}» = ${item.answer} → [${item.choices.join(", ")}]`;
const kindItems = (grade: string, kind: string) =>
  WIDE.get(grade)!.filter((item) => item.kind === kind);
/** 글에 적힌 수들 — 차례대로(부호는 뗀다). */
const numbers = (text: string) => (text.match(/\d+/g) ?? []).map(Number);

/* ── 시험 쪽의 계산기 ─────────────────────────────────────────────── */

function commonDivisor(a: number, b: number): number {
  let [x, y] = [a, b];
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/**
 * 식을 글자 그대로 읽어 계산한다 — 곱셈 · 나눗셈 먼저, 거듭제곱은 그보다 먼저, 맨 앞의 − 는 거듭제곱 뒤(−3² = −9).
 * 나란히 쓴 곱 «(10 + 1)(10 − 1)» · «2(3)» 도 읽는다.
 */
function calculate(source: string): number {
  const s = source.replace(/\s+/g, "");
  let i = 0;
  const sum = (): number => {
    let v = product();
    while (s[i] === "+" || s[i] === MINUS)
      v = s[i++] === "+" ? v + product() : v - product();
    return v;
  };
  const product = (): number => {
    let v = signed();
    for (;;) {
      if (s[i] === "×") {
        i++;
        v *= signed();
      } else if (s[i] === "÷") {
        i++;
        v /= signed();
      } else if (s[i] === "(" || s[i] === "√") v *= signed();
      else return v;
    }
  };
  const signed = (): number => {
    if (s[i] !== MINUS) return powered();
    i++;
    return -signed();
  };
  const powered = (): number => {
    let v = atom();
    while (s[i] === "²" || s[i] === "³") v = v ** (s[i++] === "²" ? 2 : 3);
    return v;
  };
  const atom = (): number => {
    if (s[i] === "(") {
      i++;
      const v = sum();
      if (s[i++] !== ")") throw new Error(`닫는 괄호가 없다: ${source}`);
      return v;
    }
    if (s[i] === "√") {
      i++;
      return Math.sqrt(atom());
    }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error(`읽을 수 없는 글: ${source}`);
    i += m[0].length;
    return Number(m[0]);
  };
  const v = sum();
  if (i !== s.length) throw new Error(`남은 글자가 있다: ${source}`);
  return v;
}

/** 방울의 글 → 값. 말로 된 꼴(최대공약수 · 최소공배수 · «의 1/4» · «의 25%» · «x = 3일 때»)을 먼저 본다. */
function evaluate(text: string): number {
  let m = /^(\d+)[와과] (\d+)의 최대공약수$/.exec(text);
  if (m) return commonDivisor(Number(m[1]), Number(m[2]));
  m = /^(\d+)[와과] (\d+)의 최소공배수$/.exec(text);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return (a * b) / commonDivisor(a, b);
  }
  m = /^(\d+)의 (\d+)\/(\d+)$/.exec(text);
  if (m) return (Number(m[1]) * Number(m[2])) / Number(m[3]);
  m = /^(\d+)의 (\d+)%$/.exec(text);
  if (m) return (Number(m[1]) * Number(m[2])) / 100;
  m = /^x = (−?\d+)일 때 (.+)$/.exec(text);
  if (m) return calculate(m[2]!.replaceAll("x", `(${m[1]})`));
  return calculate(text);
}

describe("시험 쪽 계산기 — 재는 자부터 맞는지 본다", () => {
  it("연산의 차례 · 음수 · 거듭제곱 · 제곱근 · 말로 된 꼴을 읽는다", () => {
    expect(evaluate("3 + 4 × 5")).toBe(23);
    expect(evaluate("(−7) + 3")).toBe(-4);
    expect(evaluate("5 − (−9)")).toBe(14);
    expect(evaluate("(−2)³")).toBe(-8);
    expect(evaluate("−3²")).toBe(-9);
    expect(evaluate("(−3)²")).toBe(9);
    expect(evaluate("2³ × 2²")).toBe(32);
    expect(evaluate("(2²)³")).toBe(64);
    expect(evaluate("√36 + √16")).toBe(10);
    expect(evaluate("−√49")).toBe(-7);
    expect(evaluate("(√5)²")).toBeCloseTo(5, 9);
    expect(evaluate("(10 + 1)(10 − 1)")).toBe(99);
    expect(evaluate("0.5 × 8")).toBe(4);
    expect(evaluate("12와 18의 최대공약수")).toBe(6);
    expect(evaluate("4와 6의 최소공배수")).toBe(12);
    expect(evaluate("24의 1/4")).toBe(6);
    expect(evaluate("80의 25%")).toBe(20);
    expect(evaluate("x = 3일 때 2x − 5")).toBe(1);
    expect(evaluate("x = −2일 때 3x + 1")).toBe(-5);
  });
});

/* ── 학년과 종류 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 학년과 종류", () => {
  it("학년은 초3 부터 중3 까지 일곱이고, 학년마다 종류가 3 ~ 5개다", () => {
    expect([...RAIN_GRADES]).toEqual([
      "초3",
      "초4",
      "초5",
      "초6",
      "중1",
      "중2",
      "중3",
    ]);
    for (const grade of RAIN_GRADES) {
      const kinds = rainKinds(grade);
      expect(kinds.length, grade).toBeGreaterThanOrEqual(3);
      expect(kinds.length, grade).toBeLessThanOrEqual(5);
      expect(new Set(kinds).size, grade).toBe(kinds.length);
    }
  });

  it("모르는 학년은 초5 로 본다", () => {
    expect(rainKinds("고1")).toEqual(rainKinds("초5"));
    expect(rainKinds("")).toEqual(rainKinds("초5"));
    for (const seed of [1, 2, 3, 4, 5])
      expect(rainItem("고1", arcadeRng(seed))).toEqual(
        rainItem("초5", arcadeRng(seed)),
      );
  });

  it("rainKinds 가 준 배열을 고쳐도 다음 답이 달라지지 않는다", () => {
    const first = rainKinds("초3");
    const copy = [...first];
    first.length = 0;
    expect(rainKinds("초3")).toEqual(copy);
  });

  it("식의 종류는 그 학년의 rainKinds 안에 있고, 종류가 빠짐없이 나온다", () => {
    for (const grade of RAIN_GRADES) {
      const kinds = rainKinds(grade);
      const seen = new Map<string, number>();
      for (const item of SAMPLE.get(grade)!)
        seen.set(item.kind, (seen.get(item.kind) ?? 0) + 1);
      expect([...seen.keys()].sort(), grade).toEqual([...kinds].sort());
      // 한 종류만 쏟아지지 않는다 — 고르게 뽑으면 종류마다 80 ~ 133개쯤이다.
      for (const kind of kinds)
        expect(seen.get(kind), `${grade} ${kind}`).toBeGreaterThanOrEqual(40);
    }
  });

  it("같은 씨앗이면 같은 식이다", () => {
    for (const grade of RAIN_GRADES)
      expect(itemsOf(grade), grade).toEqual(SAMPLE.get(grade));
  });

  it("씨앗이 다르면 식이 여러 가지로 나온다 — 한 판에 같은 방울만 내려오지 않게", () => {
    for (const grade of RAIN_GRADES) {
      const texts = new Set(SAMPLE.get(grade)!.map((item) => item.text));
      expect(texts.size, grade).toBeGreaterThanOrEqual(100);
    }
  });
});

/* ── 보기 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 보기 넷", () => {
  it("보기는 서로 다른 정수 넷 · 오름차순이고 정답은 그 가운데 한 번 나온다", () => {
    const bad = everyItem().filter(({ item }) => {
      const { choices, answer, answerIndex } = item;
      return !(
        choices.length === 4 &&
        choices.every((c) => Number.isInteger(c) && !Object.is(c, -0)) &&
        choices.every((c, i) => i === 0 || choices[i - 1]! < c) &&
        Number.isInteger(answer) &&
        choices.filter((c) => c === answer).length === 1 &&
        choices[answerIndex] === answer
      );
    });
    expect(bad.map(show)).toEqual([]);
  });

  it("식의 답이 실제로 맞다 — 글을 다시 계산한다", () => {
    const bad = everyItem().filter(
      ({ item }) => Math.abs(evaluate(item.text) - item.answer) > 1e-9,
    );
    expect(bad.map(show)).toEqual([]);
  });

  it("정답이 크기 차례의 네 자리에 고르게 온다 — 학년마다 자리마다 15% 이상", () => {
    // 수로 된 보기는 크기 차례로 놓는다. 정답이 가운데 두 자리에 몰리면 «가운데를 고르는» 학생이 계산 없이 맞힌다.
    for (const grade of RAIN_GRADES) {
      const counts = [0, 0, 0, 0];
      for (const item of SAMPLE.get(grade)!) counts[item.answerIndex]! += 1;
      for (const [place, count] of counts.entries())
        expect(
          count / SEEDS.length,
          `${grade} ${place + 1}번 자리 — ${counts.join(" · ")}`,
        ).toBeGreaterThanOrEqual(0.15);
    }
  });

  it("종류 하나만 봐도 네 자리가 다 나온다 — «이 식은 늘 가장 큰 수가 답»이 없다", () => {
    // 답이 2 · 3 처럼 작으면 아래에 둘 수가 모자라(초등은 음수 보기가 없다) 뒤 자리가 조금 덜 나온다. 그래도 10% 는 넘는다.
    for (const grade of RAIN_GRADES)
      for (const kind of rainKinds(grade)) {
        const items = kindItems(grade, kind);
        const counts = [0, 0, 0, 0];
        for (const item of items) counts[item.answerIndex]! += 1;
        for (const [place, count] of counts.entries())
          expect(
            count / items.length,
            `${grade} ${kind} ${place + 1}번 자리 — ${counts.join(" · ")}`,
          ).toBeGreaterThanOrEqual(0.1);
      }
  });

  it("부호 짝 · 열 배 짝이 정답을 가리키지 않는다 — 답의 짝이 보기에 있으면 나머지 둘도 같은 짝이다", () => {
    // «7 과 −7» · «4 와 40» 이 한 쌍만 있으면 계산 없이 그 쌍 안에서 고르게 된다(열 배 쪽은 늘 작은 쪽이 답).
    // 그래서 그런 짝을 낼 때는 다른 보기에도 같은 짝을 붙여 둘씩 낸다: [−10, −4, 4, 10] · [4, 8, 40, 80].
    const pairings: [string, (a: number, b: number) => boolean][] = [
      ["부호 짝", (a, b) => a === -b],
      ["열 배 짝", (a, b) => a === 10 * b || b === 10 * a],
    ];
    const bad: string[] = [];
    for (const graded of everyItem()) {
      const { choices, answer } = graded.item;
      for (const [name, paired] of pairings) {
        const partners = choices.filter(
          (c) => c !== answer && paired(c, answer),
        );
        if (partners.length === 0) continue;
        const rest = choices.filter((c) => c !== answer && c !== partners[0]);
        if (partners.length > 1 || !paired(rest[0]!, rest[1]!))
          bad.push(`${name}: ${show(graded)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

/* ── 글 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 방울에 적히는 글", () => {
  it("글은 16자 안쪽이고 정해진 글자만 쓴다 — 곱하기 × · 나누기 ÷ · 빼기와 음수 부호 − (U+2212)", () => {
    const allowed = /^[0-9 +×÷−().\/%√²³x=와과의최대공약수소배일때]+$/;
    const bad = everyItem().filter(({ item }) => {
      const { text } = item;
      return !(
        [...text].length >= 2 &&
        [...text].length <= 16 &&
        allowed.test(text) &&
        text === text.trim() &&
        !text.includes("  ")
      );
    });
    expect(bad.map(show)).toEqual([]);
  });

  it("«와 · 과»는 앞 수의 소리를 따른다 — 12와 18 · 6과 8", () => {
    // 이 · 사 · 오 · 구 로 끝나면 받침이 없어 «와», 나머지(영 · 일 · 삼 · 육 · 칠 · 팔 · 십)는 «과».
    const noFinal = new Set(["2", "4", "5", "9"]);
    const named = RAIN_GRADES.flatMap((grade) =>
      WIDE.get(grade)!.filter((item) =>
        /최대공약수|최소공배수/.test(item.text),
      ),
    );
    expect(named.length).toBeGreaterThan(300);
    const bad = named.filter(({ text }) => {
      const m = /^(\d+)(와|과) \d+의 (최대공약수|최소공배수)$/.exec(text);
      if (!m) return true;
      return m[2] !== (noFinal.has(m[1]!.at(-1)!) ? "와" : "과");
    });
    expect(bad.map((item) => item.text)).toEqual([]);
  });

  it("rainNumber — 음수 부호는 U+2212, 나머지는 그대로", () => {
    expect(rainNumber(-7)).toBe(`${MINUS}7`);
    // 소스에 찍힌 글자를 믿지 않고 코드 포인트로 못박는다 — 자판의 «-»(U+002D)나 줄표(U+2013)가 아니다.
    expect(rainNumber(-7).codePointAt(0)).toBe(0x2212);
    expect(MINUS.codePointAt(0)).toBe(0x2212);
    expect(rainNumber(0)).toBe("0");
    expect(rainNumber(54)).toBe("54");
    expect(rainNumber(-120)).not.toContain("-");
  });
});

/* ── 학년 범위 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 그 학년까지 배운 것만", () => {
  it("초등 — 보기에 음수가 없고, 글에 음수 부호 · 문자 · 제곱근 · 거듭제곱이 없다", () => {
    const bad = everyItem()
      .filter(({ grade }) => ELEMENTARY.includes(grade))
      .filter(({ item }) => {
        // 빼기는 «수 − 수» 꼴로만 나온다 — 그 밖의 − 는 음수 부호다.
        const signs = item.text.replace(/\d − (?=\d)/g, "");
        return (
          item.choices.some((c) => c < 0) ||
          item.answer < 0 ||
          /[x√²³−]/.test(signs)
        );
      });
    expect(bad.map(show)).toEqual([]);
  });

  it("초3 은 두 자리 수까지만 암산한다", () => {
    const bad = SAMPLE.get("초3")!.filter(
      (item) =>
        item.answer > 99 ||
        (item.text.match(/\d+/g) ?? []).some((n) => Number(n) > 99),
    );
    expect(bad.map((item) => item.text)).toEqual([]);
  });

  it("윗학년 내용이 내려오지 않는다 — 중1 에 문자와 제곱근이, 중2 에 제곱근이 없다", () => {
    expect(SAMPLE.get("중1")!.filter((item) => /[x√]/.test(item.text))).toEqual(
      [],
    );
    expect(SAMPLE.get("중2")!.filter((item) => /√/.test(item.text))).toEqual(
      [],
    );
  });

  it("암산할 크기다 — 답은 네 자리 안쪽, 보기는 다섯 자리 안쪽", () => {
    const bad = everyItem().filter(
      ({ item }) =>
        Math.abs(item.answer) > 9999 ||
        item.choices.some((c) => Math.abs(c) > 99999),
    );
    expect(bad.map(show)).toEqual([]);
  });

  it("중등에는 음수 답이 실제로 나온다 — 정수 계산을 하는 학년이다", () => {
    for (const grade of ["중1", "중2", "중3"])
      expect(
        SAMPLE.get(grade)!.some((item) => item.answer < 0),
        grade,
      ).toBe(true);
  });
});

/* ── 암산할 크기 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 2 ~ 4초에 암산할 크기를 넘지 않는다", () => {
  const outside = (
    grade: string,
    kind: string,
    ok: (ns: number[]) => boolean,
  ) => {
    const items = kindItems(grade, kind);
    expect(items.length, `${grade} ${kind}`).toBeGreaterThan(200);
    return items.filter((item) => !ok(numbers(item.text))).map((i) => i.text);
  };
  const within = (lo: number, hi: number) => (n: number) => n >= lo && n <= hi;

  it("초3 — 곱셈구구는 2 ~ 9단, 나눗셈은 그 표를 거꾸로 읽은 것", () => {
    expect(
      outside(
        "초3",
        "times-table",
        (ns) => ns.length === 2 && ns.every(within(2, 9)),
      ),
    ).toEqual([]);
    expect(
      outside(
        "초3",
        "divide-table",
        ([dividend, divisor]) =>
          within(2, 9)(divisor!) && within(2, 9)(dividend! / divisor!),
      ),
    ).toEqual([]);
  });

  it("초3 — 덧셈 · 뺄셈은 두 자리와 한 자리(또는 두 자리)이고 합이 100 을 넘지 않는다", () => {
    expect(
      outside(
        "초3",
        "add-sub-2by1",
        ([a, b]) => within(10, 99)(a!) && within(1, 9)(b!),
      ),
    ).toEqual([]);
    expect(
      outside(
        "초3",
        "add-2by2",
        ([a, b]) => within(10, 99)(a!) && within(10, 99)(b!) && a! + b! < 100,
      ),
    ).toEqual([]);
    const sums = kindItems("초3", "add-sub-2by1").filter((i) =>
      i.text.includes("+"),
    );
    expect(sums.filter((i) => i.answer >= 100).map((i) => i.text)).toEqual([]);
  });

  it("초4 — (두 자리) × (한 자리) · (두 자리) ÷ (한 자리) · (몇십) × (몇십) · 세 자리 ± 두 자리", () => {
    // 곱이 120 을 넘으면 암산이 길고, 몇십(20 × 3)은 구구단 한 번이라 이 종류가 아니다
    expect(
      outside(
        "초4",
        "times-2by1",
        ([a, b]) =>
          within(11, 99)(a!) &&
          a! % 10 !== 0 &&
          within(2, 9)(b!) &&
          a! * b! <= 120,
      ),
    ).toEqual([]);
    // 나누는 수가 크면 암산이 길다(96 ÷ 8) — 6 까지. 몫은 두 자리(한 자리면 구구단 나눗셈이다)
    expect(
      outside(
        "초4",
        "divide-2by1",
        ([a, b]) =>
          within(10, 99)(a!) && within(2, 6)(b!) && within(11, 49)(a! / b!),
      ),
    ).toEqual([]);
    expect(
      outside(
        "초4",
        "times-tens",
        (ns) =>
          ns.length === 2 && ns.every((n) => within(20, 90)(n) && n % 10 === 0),
      ),
    ).toEqual([]);
    expect(
      outside(
        "초4",
        "add-sub-3by2",
        ([a, b]) => within(100, 999)(a!) && within(10, 99)(b!),
      ),
    ).toEqual([]);
  });

  it("초5 — 최대공약수는 두 수 36 이하 · 답 2 이상, 최소공배수는 두 수 12 이하", () => {
    expect(
      outside(
        "초5",
        "greatest-common-divisor",
        ([a, b]) => a! < b! && b! <= 36 && commonDivisor(a!, b!) >= 2,
      ),
    ).toEqual([]);
    expect(
      outside(
        "초5",
        "least-common-multiple",
        ([a, b]) => within(2, 12)(a!) && a! < b! && b! <= 12,
      ),
    ).toEqual([]);
    // 초5 의 식 a + b × c 는 세 수가 모두 한 자리다
    expect(
      outside(
        "초5",
        "mixed-order",
        (ns) => ns.length === 3 && ns.every(within(2, 9)),
      ),
    ).toEqual([]);
  });

  it("초6 — 단위분수 · 외우는 백분율(10 · 20 · 25 · 50%) · 답 20 이하의 소수 곱", () => {
    expect(
      outside(
        "초6",
        "fraction-of",
        ([whole, one, n]) =>
          one === 1 && within(2, 10)(n!) && within(2, 12)(whole! / n!),
      ),
    ).toEqual([]);
    expect(
      outside(
        "초6",
        "percent-of",
        ([whole, percent]) =>
          [10, 20, 25, 50].includes(percent!) &&
          within(2, 25)((whole! * percent!) / 100),
      ),
    ).toEqual([]);
    const decimals = kindItems("초6", "decimal-times");
    expect(decimals.length).toBeGreaterThan(200);
    expect(
      decimals
        .filter((item) => {
          const m = /^\d+\.\d+ × (\d+)$/.exec(item.text);
          return !m || Number(m[1]) > 40 || !within(2, 20)(item.answer);
        })
        .map((i) => i.text),
    ).toEqual([]);
  });

  it("중1 · 중2 — 정수는 절댓값 12 이하, 곱셈은 구구단, 거듭제곱의 값은 125 이하", () => {
    for (const grade of ["중1", "중2"]) {
      expect(
        outside(grade, "integer-add-sub", (ns) => ns.every(within(1, 12))),
        grade,
      ).toEqual([]);
      expect(
        outside(grade, "integer-times", (ns) => ns.every(within(2, 9))),
        grade,
      ).toEqual([]);
    }
    for (const [grade, kind] of [
      ["중1", "power"],
      ["중2", "exponent-law"],
    ] as const) {
      const items = kindItems(grade, kind);
      expect(items.length, kind).toBeGreaterThan(200);
      expect(
        items.filter((i) => Math.abs(i.answer) > 125).map((i) => i.text),
        kind,
      ).toEqual([]);
    }
  });

  it("중3 — 제곱은 11 ~ 25, 제곱근은 15² 까지, 곱셈 공식은 몇십과 한 자리", () => {
    expect(outside("중3", "square", ([n]) => within(11, 25)(n!))).toEqual([]);
    const roots = kindItems("중3", "square-root").filter((i) =>
      /^−?√\d+$/.test(i.text),
    );
    expect(
      roots.filter((i) => Math.abs(i.answer) > 15).map((i) => i.text),
    ).toEqual([]);
    expect(
      outside(
        "중3",
        "product-formula",
        ([t, k, t2, k2]) =>
          t === t2 &&
          k === k2 &&
          t! % 10 === 0 &&
          within(10, 50)(t!) &&
          within(1, 9)(k!),
      ),
    ).toEqual([]);
  });
});

/* ── 오답은 흔한 실수에서 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 오답은 그 식의 흔한 실수다", () => {
  const share = (items: RainItem[], hit: (item: RainItem) => boolean) =>
    items.filter(hit).length / items.length;

  it("덧셈과 곱셈이 섞인 식 — 앞에서부터 계산한 값이 보기에 자주 있다", () => {
    const items = kindItems("초5", "mixed-order");
    expect(items.length).toBeGreaterThan(200);
    // 그 값은 늘 답보다 크다 — 답이 가장 큰 자리에 올 때(넷에 한 번)만 못 들어간다.
    const leftToRight = share(items, (item) => {
      const m = /^(\d+) \+ (\d+) × (\d+)$/.exec(item.text)!;
      return item.choices.includes(
        (Number(m[1]) + Number(m[2])) * Number(m[3]),
      );
    });
    expect(leftToRight).toBeGreaterThanOrEqual(0.6);
  });

  it("최소공배수 — 두 수의 곱이 답이 아닐 때, 그 곱이 보기에 자주 있다", () => {
    const items = kindItems("초5", "least-common-multiple").filter((item) => {
      const m = /^(\d+)[와과] (\d+)의/.exec(item.text)!;
      return Number(m[1]) * Number(m[2]) !== item.answer;
    });
    expect(items.length).toBeGreaterThan(100);
    const product = share(items, (item) => {
      const m = /^(\d+)[와과] (\d+)의/.exec(item.text)!;
      return item.choices.includes(Number(m[1]) * Number(m[2]));
    });
    expect(product).toBeGreaterThanOrEqual(0.6);
  });

  it("최대공약수 — 다른 공약수나 최소공배수가 보기에 자주 있다", () => {
    const items = kindItems("초5", "greatest-common-divisor");
    expect(items.length).toBeGreaterThan(200);
    const confusable = share(items, (item) => {
      const m = /^(\d+)[와과] (\d+)의/.exec(item.text)!;
      const [a, b] = [Number(m[1]), Number(m[2])];
      const multiple = (a * b) / item.answer;
      return item.choices.some(
        (c) =>
          c !== item.answer &&
          (c === multiple || (c > 1 && a % c === 0 && b % c === 0)),
      );
    });
    expect(confusable).toBeGreaterThanOrEqual(0.7);
  });

  it("(몇십) × (몇십) — 보기는 «0 의 개수»와 «구구단 옆 칸»의 짝이다", () => {
    const items = kindItems("초4", "times-tens");
    expect(items.length).toBeGreaterThan(200);
    const bad = items.filter(({ choices, answer }) => {
      const zeros = choices.some((c) => c === answer * 10 || c * 10 === answer);
      return !(zeros && choices.every((c) => c % 10 === 0));
    });
    expect(bad.map((item) => `${item.text} → ${item.choices}`)).toEqual([]);
  });

  it("곱셈구구 범위의 나눗셈 — 보기가 몫 가까이에 모여 있다(뜬금없이 큰 수가 없다)", () => {
    const items = kindItems("초3", "divide-table");
    expect(items.length).toBeGreaterThan(200);
    const bad = items.filter((item) => {
      const divisor = Number(/÷ (\d+)$/.exec(item.text)![1]);
      return item.choices.some(
        (c) => Math.abs(c - item.answer) > 3 && c !== divisor,
      );
    });
    expect(bad.map((item) => `${item.text} → ${item.choices}`)).toEqual([]);
  });

  it("소수 × 자연수 — 소수점을 빼먹은 값(답의 열 배)이 보기에 나온다", () => {
    const items = kindItems("초6", "decimal-times");
    expect(items.length).toBeGreaterThan(200);
    expect(
      share(items, (item) => item.choices.includes(item.answer * 10)),
    ).toBeGreaterThanOrEqual(0.2);
  });

  it("정수의 덧셈 · 뺄셈 — 보기는 늘 ±(절댓값의 합) · ±(절댓값의 차) 넷이다", () => {
    const items = kindItems("중1", "integer-add-sub");
    expect(items.length).toBeGreaterThan(200);
    const bad = items.filter((item) => {
      const m = /^\(?−?(\d+)\)? [+−] \(?−?(\d+)\)?$/.exec(item.text);
      if (!m) return true;
      const [a, b] = [Number(m[1]), Number(m[2])];
      const [sum, gap] = [a + b, Math.abs(a - b)];
      return item.choices.join() !== [-sum, -gap, gap, sum].join();
    });
    expect(bad.map((item) => `${item.text} → ${item.choices}`)).toEqual([]);
    // 부호가 끼지 않은 식(자연수끼리의 덧셈, 큰 수에서 작은 수 빼기)은 이 종류가 아니다.
    expect(
      items.filter((item) => !item.text.includes(MINUS)).map((i) => i.text),
    ).toEqual([]);
    expect(
      items
        .filter((item) => /^\d+ − \d+$/.test(item.text) && item.answer > 0)
        .map((i) => i.text),
    ).toEqual([]);
  });

  it("정수의 곱셈 — 부호를 바꾼 값이 늘 보기에 있고, 다른 크기도 ± 짝으로 나온다", () => {
    const items = kindItems("중1", "integer-times");
    expect(items.length).toBeGreaterThan(200);
    const bad = items.filter(
      ({ choices, answer }) =>
        !choices.includes(-answer) ||
        choices.join() !==
          choices
            .map((c) => -c)
            .reverse()
            .join(),
    );
    expect(bad.map((item) => `${item.text} → ${item.choices}`)).toEqual([]);
  });

  it("제곱근 — √49 의 보기에 음수가 없다(«±7» 을 고를 수 없는 보기에서 −7 은 답만 가리킨다)", () => {
    const plain = kindItems("중3", "square-root").filter((item) =>
      /^√\d+$/.test(item.text),
    );
    expect(plain.length).toBeGreaterThan(100);
    expect(
      plain.filter((item) => item.choices.some((c) => c < 0)).map(show0),
    ).toEqual([]);
  });

  it("제곱근 — «(√5)²» 의 보기에는 제곱만 한 값(25)과 두 배(10)가 늘 있다", () => {
    // 이 식의 실수는 전부 답보다 크다. 답이 뒷자리에 서면 보기가 답 − 1 · − 2 · − 3 으로만 채워져 실수를 묻지 못한다
    // — 그래서 이 꼴은 답이 앞 두 자리에 설 때만 낸다.
    const items = kindItems("중3", "square-root").filter((item) =>
      /^\(√\d+\)²$/.test(item.text),
    );
    expect(items.length).toBeGreaterThan(40);
    const bad = items.filter(
      ({ choices, answer }) =>
        !choices.includes(answer * answer) || !choices.includes(2 * answer),
    );
    expect(bad.map(show0)).toEqual([]);
  });

  it("제곱근 — √49 의 오답은 옆 제곱수의 근이거나 근호를 «절반»으로 읽은 값이다", () => {
    // 답 ± 10 같은 값(√169 의 보기에 3 · 23)은 이 식의 실수가 아니다.
    const plain = kindItems("중3", "square-root").filter((item) =>
      /^√\d+$/.test(item.text),
    );
    const bad = plain.filter((item) => {
      const inside = Number(item.text.slice(1));
      return item.choices.some(
        (c) => Math.abs(c - item.answer) > 3 && c !== inside / 2,
      );
    });
    expect(bad.map(show0)).toEqual([]);
  });
});

/* ── 계산 없이 지워지는 보기 ─────────────────────────────────────────────── */

describe("연산 산성비의 식 — 계산 없이 지워지는 보기를 내지 않는다", () => {
  // 크기만 봐도 아닌 보기가 끼면 남은 보기에서 찍게 된다 — 오답은 «계산을 틀려야» 나오는 값이어야 한다.

  it("곱셈구구 범위의 나눗셈 — 보기는 1 부터 10 까지다(구구단의 몫에 11 · 12 는 없다)", () => {
    for (const grade of ["초3", "초5"]) {
      const items = kindItems(grade, "divide-table");
      expect(items.length, grade).toBeGreaterThan(200);
      expect(
        items
          .filter((item) => item.choices.some((c) => c < 1 || c > 10))
          .map(show0),
        grade,
      ).toEqual([]);
    }
  });

  it("(두 자리) ÷ (한 자리) — 몫이 나뉘는 수보다 크지 않고, 멀리 떨어진 보기는 두 자리다", () => {
    for (const grade of ["초4", "초6"]) {
      const items = kindItems(grade, "divide-2by1");
      expect(items.length, grade).toBeGreaterThan(200);
      const bad = items.filter((item) => {
        const [dividend] = numbers(item.text);
        return item.choices.some(
          (c) => c >= dividend! || (c < 10 && item.answer - c > 3),
        );
      });
      expect(bad.map(show0), grade).toEqual([]);
    }
  });

  it("«a의 1/n» · «a의 p%» — 전체의 일부가 전체보다 크지 않다", () => {
    for (const kind of ["fraction-of", "percent-of"]) {
      const items = kindItems("초6", kind);
      expect(items.length, kind).toBeGreaterThan(200);
      const bad = items.filter((item) => {
        const [whole] = numbers(item.text);
        return item.choices.some((c) => c > whole!);
      });
      expect(bad.map(show0), kind).toEqual([]);
    }
  });

  it("정수의 곱셈 — 다른 크기는 구구단 옆 칸의 곱이고, 1 을 곱한 칸(7 × 1)은 옆 칸으로 치지 않는다", () => {
    // «(−7) × 2» 의 보기에 7 이 있으면 곱셈을 틀린 값으로 보이지 않는다 — 그때는 6 × 2 를 쓴다. 2 × 2 만은 다른 칸이 없다.
    const items = kindItems("중1", "integer-times");
    const bad = items.filter((item) => {
      const [a, b] = numbers(item.text);
      const product = a! * b!;
      const other = item.choices.map(Math.abs).find((c) => c !== product)!;
      const beside = [
        a! * (b! + 1),
        a! * (b! - 1),
        (a! + 1) * b!,
        (a! - 1) * b!,
      ];
      const timesOne = (other === a || other === b) && product !== 4;
      return !beside.includes(other) || timesOne;
    });
    expect(bad.map(show0)).toEqual([]);
  });

  it("곱셈 — 보기에 식의 수 그대로(1 을 곱한 칸)가 없다: «7 × 2» 에 7 · «35 × 2» 에 35", () => {
    // 구구단의 옆 칸이 오답이지만 1 을 곱한 칸은 식에 적힌 수 그대로라 계산 없이 지워진다.
    // 곱이 한 자리인 식(2 × 3 · 2 × 4 …)은 옆 칸이 곧 식의 수라(2 × 2 = 4) 빼고 본다.
    for (const grade of ["초3", "초5"]) {
      const items = kindItems(grade, "times-table").filter(
        (item) => item.answer >= 10,
      );
      expect(items.length, grade).toBeGreaterThan(200);
      const bad = items.filter((item) => {
        const [a, b] = numbers(item.text);
        return item.choices.includes(a!) || item.choices.includes(b!);
      });
      expect(bad.map(show0), grade).toEqual([]);
    }
    const items = kindItems("초4", "times-2by1");
    expect(items.length).toBeGreaterThan(200);
    const bad = items.filter((item) => {
      const [a] = numbers(item.text);
      return item.choices.includes(a!);
    });
    expect(bad.map(show0)).toEqual([]);
  });

  it("두 자리 − 한 자리 — 받아내림이 없으면 빼어지는 수보다 큰 보기는 «기호를 잘못 본 값»뿐이다", () => {
    // 받아내림이 있을 때의 «31 − 4 → 37» 은 빼어지는 수보다 커도 실제로 흔한 실수라 낸다. 없을 때의 답 + 10 은 까닭이 없다.
    const items = kindItems("초3", "add-sub-2by1").filter((item) => {
      const [a, b] = numbers(item.text);
      return item.text.includes(MINUS) && a! % 10 >= b!;
    });
    expect(items.length).toBeGreaterThan(80);
    const bad = items.filter((item) => {
      const [a, b] = numbers(item.text);
      return item.choices.some((c) => c > a! && c !== a! + b!);
    });
    expect(bad.map(show0)).toEqual([]);
  });
});

function show0(item: RainItem) {
  return `${item.text} → ${item.choices}`;
}
