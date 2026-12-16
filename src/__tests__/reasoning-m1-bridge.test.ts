import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m1BridgeAnchors as allM1MappedAnchors,
  m1BridgeFamilies,
} from "@/lib/examStudy/families/reasoning/m1Bridge";
import { m1DepthFamilies } from "@/lib/examStudy/families/reasoning/m1Depth";
import { m1MediumFamilies } from "@/lib/examStudy/families/reasoning/m1Medium";
import { exploreFamilies } from "@/lib/examStudy/families/reasoning/explore";

const m1BridgeAnchors = Object.fromEntries(
  Object.entries(allM1MappedAnchors).filter(([id]) =>
    id.startsWith("reasoning-m1-bridge-"),
  ),
);

function family(suffix: string) {
  const f = m1BridgeFamilies.find(
    (f) => f.id === `reasoning-m1-bridge-${suffix}`,
  );
  if (!f) throw Error(`유형 누락 ${suffix}`);
  return f;
}

const integers = (s: string) => (s.match(/-?\d+/g) ?? []).map(Number);
function change(text: string, values: readonly number[]) {
  let i = 0;
  const next = text.replace(/-?\d+/g, () => String(values[i++]));
  if (i !== values.length) throw Error("수치 개수가 다릅니다.");
  return next;
}
const pairs = (rows: number[][]) =>
  rows.map((row) => `$(${row.join(",")})$`).join(", ");
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
function frac(a: number, b: number) {
  const d = gcd(a, b);
  return a % b === 0 ? String(a / b) : `\\frac{${a / d}}{${b / d}}`;
}

const terms: Record<string, string> = {
  "m1-07-04-c2": "기둥의 부피",
  "m1-07-04-c3": "기둥의 겉넓이",
  "m1-08-03-c6": "이상과 미만",
  "m1-08-03-c7": "도수분포표의 특징",
  "m1-05-07-c3": "합동을 기호로 쓰는 순서",
  "m1-05-07-c6": "$\\mathrm{SSS}$ 합동",
  "m1-06-01-c4": "대각선",
  "m1-06-01-c8": "꼭짓점 하나에서 긋는 대각선의 개수",
  "m1-03-08-c2": "어떤 수에 대한 문제",
  "m1-03-08-c5": "십의 자리 $a$, 일의 자리 $b$인 두 자리 수와 자리를 바꾼 수",
  "m1-05-06-c6": "삼각형의 세 변의 길이 사이의 관계",
  "m1-05-06-c7": "삼각형의 작도",
  "m1-03-03-c5": "괄호 풀기",
  "m1-03-03-c6": "일차식의 덧셈과 뺄셈",
  "m1-06-02-c1": "삼각형의 세 내각의 크기의 합",
  "m1-06-02-c3": "삼각형의 외각의 크기",
  "m1-04-05-c3": "반비례의 성질",
  "m1-04-05-c7": "정비례와 반비례의 구별",
  "m1-02-04-c1": "두 수의 곱셈",
  "m1-02-04-c4": "세 수 이상의 곱의 부호",
  "m1-02-05-c1": "역수",
  "m1-02-05-c4": "유리수의 나눗셈",
};

it("교재와 은행 양쪽에서 개념명과 차시가 일치하고 기존 중1 지면과 겹치지 않는다", () => {
  const bank = JSON.parse(readFileSync("data/concept-blank/m1.json", "utf8"))
    .concepts as { id: string; section: string; term: string }[];
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/m1.json", "utf8"),
  ) as {
    sectionKey: string;
    grade: string;
    title: string;
    conceptIds: string[];
  }[];
  const names = m1BridgeFamilies.map((f) => f.id);
  expect(Object.keys(m1BridgeAnchors).sort()).toEqual([...names].sort());
  expect(new Set(Object.values(m1BridgeAnchors).flat())).toEqual(
    new Set(Object.keys(terms)),
  );
  for (const level of ["심화중", "심화상"]) {
    expect(
      m1BridgeFamilies.filter((f) => f.difficulty === level).length,
    ).toBeGreaterThanOrEqual(6);
  }
  expect(new Set(m1BridgeFamilies.map((f) => f.insight)).size).toBe(
    names.length,
  );
  const known = [
    ...m1DepthFamilies,
    ...m1MediumFamilies,
    ...exploreFamilies.filter((f) => f.grade === "중1"),
  ];
  const stripped = (s: string) => s.replace(/-?\d+/g, "#").replace(/\s+/g, "");
  const existing = new Set(
    known.flatMap((f) => f.cases.map((c) => stripped(c.content))),
  );
  for (const f of m1BridgeFamilies) {
    expect(f.id).toMatch(/^reasoning-m1-bridge-[a-z0-9-]+$/);
    expect(f.grade).toBe("중1");
    const ids = m1BridgeAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      known.some(
        (other) =>
          other.difficulty !== f.difficulty &&
          other.section === f.section &&
          conceptsOfStrategy(other.id).some((id) => ids.includes(id)),
      ),
      f.id,
    ).toBe(true);
    expect(known.map((other) => other.id)).not.toContain(f.id);
    for (const id of ids) {
      expect(id).not.toContain("01-05");
      const entry = bank.find((c) => c.id === id)!;
      expect(entry.term).toBe(terms[id]);
      expect(entry.section.split("::").at(-1)).toBe(f.section);
      const lesson = scripts.find((c) => c.sectionKey === entry.section)!;
      expect(lesson).toMatchObject({ grade: "중1", title: f.section });
      expect(lesson.conceptIds).toContain(id);
    }
    for (const c of f.cases)
      expect(existing.has(stripped(c.content))).toBe(false);
    for (const c of f.cases) existing.add(stripped(c.content));
  }
});

for (const f of m1BridgeFamilies) {
  describe(f.title, () => {
    it("독립 복원과 순환 출제에서 발문·분기·채점·조건을 대조하고 한 필드만 바꿔도 거부한다", () => {
      const cases = f.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of [
        "content",
        "parameters",
        "answer",
        "methods",
        "steps",
      ] as const)
        expect(
          new Set(cases.map((c) => JSON.stringify(c[key]))).size,
          key,
        ).toBe(cases.length);
      const built = createReasoningFamily(f);
      const cycle = cases.map((_, i) => {
        const draft = built.generate(0, i);
        const row = cases.find((c) => c.content === draft.content)!;
        expect(draft.parameters).toEqual(row.parameters);
        expect(draft.figureSpec).toBeNull();
        expect(f.solve(draft.content), draft.content).toBe(row.answer);
        expect(verifyDraft(built, draft), draft.content).toMatchObject({
          valid: true,
          errors: [],
          checks: ["independent-solution", "native-rubric"],
        });
        expect(draft.rubric!.totalPoints).toBe(2 * row.methods.length + 1);
        for (const patch of [
          { content: draft.content.slice(1) },
          { answer: draft.answer + "." },
          { solution: row.steps.slice(1).join("\n") },
          { parameters: { ...row.parameters, seed: 3 } },
          { rubric: undefined },
          { figureSpec: {} },
          { difficultyBasis: [] },
        ])
          expect(built.verify({ ...draft, ...patch }).valid).toBe(false);
        return row;
      });
      for (const key of ["answer", "branch"] as const) {
        const values = cycle.map((c) => c[key]);
        const frequency = new Map<string, number>();
        for (const [i, v] of values.entries()) {
          expect(v).not.toBe(values[(i + 1) % values.length]);
          frequency.set(v, (frequency.get(v) ?? 0) + 1);
        }
        expect(Math.max(...frequency.values())).toBeLessThanOrEqual(
          cases.length / 2,
        );
      }
    });

    it("지면의 글자 하나를 훼손하거나 조건 또는 그림을 덧붙이면 거부한다", () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const s = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(s);
          } catch {
            continue;
          }
          throw Error(`훼손된 발문을 허용함 ${s}`);
        }
        for (const s of [
          content + "\n",
          content.slice(0, -1),
          content + " 단, 답은 하나이다.",
          content.replace(/\d+/, "0001"),
          content.replace(/\d+/, "999999"),
        ])
          expect(() => f.solve(s)).toThrow();
        expect(() => f.solve(content, { kind: "triangle" })).toThrow();
      }
    });

    it("해설·채점 문구까지 조사와 도형 기호를 검사하고 모든 수식을 엄격하게 조판한다", () => {
      const formulas = new Set<string>();
      for (const row of f.cases) {
        expect(proofreadReasoningCase(f, row).changes).toEqual([]);
        expect(row.content).toMatch(/설명하시오\.$/);
        expect(row.branch).toMatch(/[가-힣]/);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        expect(row.steps.every((s) => s.endsWith("다."))).toBe(true);
        expect(row.steps.join("\n")).not.toMatch(
          /[?？]|하자\.|보자\.|하시오|입니다|봅시다|습니다|네요|단계|^(?:[①-⑳]|\(?\d+[.)]|질문|답변|풀이)/m,
        );
        expect(row.methods.length).toBeGreaterThanOrEqual(3);
        for (const method of row.methods) {
          expect(new Set(Object.values(method)).size).toBe(4);
          for (const sentence of Object.values(method))
            expect(sentence.length).toBeGreaterThan(10);
        }
        const all = [
          f.insight,
          f.title,
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(all).not.toMatch(
          /\$\$|undefined|NaN|Infinity|연립방정식|이차방정식|이차함수|제곱근|피타고라스|중복순열|행렬|벡터|삼각비|  +/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all), all).toEqual([]);
        const plain = all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
          formulas.add(tex);
          expect(
            tex.replace(
              /\\(?:triangle|angle)\s*\\mathrm\{[A-Z]{3}\}|\\overline\{\\mathrm\{[A-Z]{2}\}\}|\\mathrm\{(?:[A-Z]|SSS|ASA|SAS|cm|m)\}/g,
              "",
            ),
            tex,
          ).not.toMatch(/[A-Z]|cm|\\mathrm/);
          return "";
        });
        expect(plain).not.toMatch(/[$\\=a-zA-Z]/);
      }
      for (const tex of formulas)
        katex.renderToString(tex, { throwOnError: true, strict: "error" });
    });
  });
}

describe("이어 붙인 도안", () => {
  const f = family("panels");
  function possible(a: number, b: number, n: number, p: number) {
    const direct: number[][] = [],
      inverse: number[][] = [],
      free: number[][] = [];
    for (let x = 1; 2 * x < p; x++)
      for (let y = 1; 2 * y < p; y++) {
        if (2 * (n * x + y) !== p) continue;
        free.push([x, y]);
        if (x / a === y / b) direct.push([x, y]);
        if (x / a === b / y) inverse.push([x, y]);
      }
    return {
      direct,
      inverse,
      free,
      answer: `정비례 ${pairs(direct) || "없음"}, 반비례 ${pairs(inverse) || "없음"}`,
    };
  }

  it("두 길이를 전수 대조하고 자연수·둘레·비례 관계를 하나씩 풀어 반례를 만든다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [a, b, n, p] = integers(content);
      expect(parameters).toEqual({ a, b, n, perimeter: p });
      const { direct, inverse, free, answer: result } = possible(a, b, n, p);
      expect(result).toBe(answer);
      expect(free.length).toBeGreaterThan(direct.length + inverse.length);
      // Removing the perimeter always permits a further enlargement.
      expect(2 * (n * a + b) * (p + 1)).toBeGreaterThan(p);
      // With real dimensions an inadmissible direct ratio or a strip
      // width that is not a multiple of n supplies an explicit witness.
      expect(
        !direct.length ||
          Array.from({ length: p / 2 - 1 }, (_, i) => i + 1).some(
            (w) => w * (p / 2 - w) === n * a * b && w % n !== 0,
          ),
      ).toBe(true);
      // Normalise a common scale away when checking for duplicates.
      const divisor = gcd(gcd(a, b), p);
      profiles.add([a / divisor, b / divisor, n, p / divisor].join());
      // Change each printed number alone and solve the new page.
      for (const i of [0, 1, 2, 3]) {
        let witness = false;
        for (let t = i === 2 ? 2 : 1; t <= (i === 3 ? 150 : 30); t++) {
          const v = [a, b, n, p];
          v[i] = t;
          const alternative = possible(v[0], v[1], v[2], v[3]);
          if (
            !(alternative.direct.length + alternative.inverse.length) ||
            alternative.answer === answer
          )
            continue;
          expect(f.solve(change(content, v))).toBe(alternative.answer);
          witness = true;
          break;
        }
        expect(witness, content + " " + i).toBe(true);
      }
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("둘레가 기준 도안과 같은 크기를 허용하면 한 순서쌍이 양쪽 관계에 모두 들어간다", () => {
    const page = change(f.cases[0].content, [2, 4, 3, 20]);
    expect(f.solve(page)).toBe("정비례 $(2,4)$, 반비례 $(2,4)$");
  });
  it("홀수 둘레와 자연수 해가 없는 작은 경우도 전수 대조한다", () => {
    const page = f.cases[0].content;
    for (const a of [1, 2, 4])
      for (const b of [2, 3, 6])
        for (const n of [2, 3, 5])
          for (let p = 3; p <= 36; p++) {
            const { direct, inverse, answer } = possible(a, b, n, p);
            const text = change(page, [a, b, n, p]);
            if (direct.length + inverse.length)
              expect(f.solve(text)).toBe(answer);
            else expect(() => f.solve(text)).toThrow();
          }
  });
});

describe("어긋난 세 눈금", () => {
  const f = family("offset");
  it("정수만큼 눈금을 옮겨 두 규칙을 별도로 검사하며 어느 기록을 빼도 두 관계가 가능하다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [a, b, c, p, q, r] = integers(content);
      const xs = [a, b, c],
        ys = [p, q, r];
      expect(parameters).toEqual({ inputs: xs, readings: ys });
      profiles.add([a, b, c].map((x) => x / gcd(gcd(a, b), c)).join());
      const matches: string[] = [];
      for (let t = -100; t <= 100; t++) {
        const corrected = ys.map((y) => y - t);
        for (const inverse of [false, true]) {
          const values = corrected.map((y, i) =>
            inverse ? xs[i] * y : y / xs[i],
          );
          if (values[0] !== 0 && new Set(values).size === 1)
            matches.push(
              `${inverse ? "반비례" : "정비례"}, 더한 수 $${t}$, 실제 값 $${corrected.join(",")}$`,
            );
        }
      }
      expect(matches).toEqual([answer]);
      // Without one pair both rules produce nonzero constants and
      // different offsets. Each missing y has a different prediction.
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        const ratio = (ys[j] - ys[k]) / (xs[j] - xs[k]);
        const product = ((ys[j] - ys[k]) * xs[j] * xs[k]) / (xs[k] - xs[j]);
        const shiftD = ys[j] - xs[j] * ratio,
          shiftI = ys[j] - product / xs[j];
        expect(ratio * product).not.toBe(0);
        expect(shiftD).not.toBeCloseTo(shiftI);
        const predictions = [xs[i] * ratio + shiftD, product / xs[i] + shiftI];
        expect(
          predictions.filter((y) => Math.abs(y - ys[i]) < 1e-9),
        ).toHaveLength(1);
        expect(xs[k] * ratio + shiftD).toBeCloseTo(ys[k]);
        expect(product / xs[k] + shiftI).toBeCloseTo(ys[k]);
        // Forgetting x instead of y also permits another explanation,
        // provided the alternative x is in the algebraic domain.
        const altX = answer.startsWith("정비례")
          ? product / (ys[i] - shiftI)
          : (ys[i] - shiftD) / ratio;
        expect(Number.isFinite(altX)).toBe(true);
        expect(altX).not.toBeCloseTo(xs[i]);
      }
      expect(f.solve(change(content, [c, a, b, r, p, q]))).toBe(
        answer.replace(
          /실제 값 \$(-?\d+),(-?\d+),(-?\d+)\$/,
          (_, u, v, w) => `실제 값 $${w},${u},${v}$`,
        ),
      );
      const translated = change(content, [a, b, c, p + 4, q + 4, r + 4]);
      expect(f.solve(translated)).toBe(
        answer.replace(
          /더한 수 \$(-?\d+)\$/,
          (_, v) => `더한 수 $${Number(v) + 4}$`,
        ),
      );
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("분수인 보정값, 음수인 반비례 상수, 어느 쪽도 아닌 기록을 판별한다", () => {
    const page = f.cases[0].content;
    expect(f.solve(change(page, [1, 3, 7, -1, 0, 2]))).toBe(
      "정비례, 더한 수 $\\frac{-3}{2}$, 실제 값 $\\frac{1}{2},\\frac{3}{2},\\frac{7}{2}$",
    );
    expect(f.solve(change(page, [2, 3, 4, -1, 1, 2]))).toBe(
      "반비례, 더한 수 $5$, 실제 값 $-6,-4,-3$",
    );
    for (const v of [
      [2, 3, 4, 4, 3, 1],
      [2, 2, 4, 4, 4, 8],
      [1, 2, 3, 4, 4, 4],
    ])
      expect(() => f.solve(change(page, v))).toThrow();
  });
});

describe("두 줄의 음수 개수", () => {
  const f = family("sign-rows");
  // Column order has no effect. Choose every top sign and set the
  // bottom sign to satisfy the corresponding observed product.
  function all(same: number, opposite: number, gap: number, positive: boolean) {
    const rows = new Set<string>();
    for (let mask = 0; mask < 2 ** (same + opposite); mask++) {
      let a = 0,
        b = 0,
        product = 1;
      for (let j = 0; j < same + opposite; j++) {
        const top = mask & (1 << j) ? -1 : 1;
        const bottom = j < same ? top : -top;
        product *= top;
        a += Number(top < 0);
        b += Number(bottom < 0);
      }
      if (product > 0 === positive && Math.abs(a - b) === gap)
        rows.add(`${a},${b}`);
    }
    return [...rows]
      .map((s) => s.split(",").map(Number))
      .sort(([a, b], [c, d]) => a - c || b - d);
  }
  it("윗줄의 부호를 빠짐없이 정하며 각 열의 수와 차, 곱의 부호를 하나씩 바꾼다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [one, minus, same, opposite, gap] = integers(content);
      const positive = content.includes("모두 곱한 값이 양수");
      const sign = positive ? "양수" : "음수";
      expect([one, minus]).toEqual([1, -1]);
      expect(parameters).toEqual({ same, opposite, gap, sign });
      const result = all(same, opposite, gap, positive);
      expect(pairs(result)).toBe(answer);
      profiles.add([same, opposite, gap].join());
      expect(result.some(([a, b]) => a > b)).toBe(true);
      expect(result.some(([a, b]) => a < b)).toBe(true);
      expect(
        f.solve(
          content.replace(`값이 ${sign}`, `값이 ${positive ? "음수" : "양수"}`),
        ),
      ).toBe(pairs(all(same, opposite, gap, !positive)));
      for (const [p, q, h] of [
        [same + 2, opposite, gap],
        [same, opposite + 4, gap],
        [same, opposite, gap + 2],
      ]) {
        const another = pairs(all(p, q, h, positive));
        expect(another).not.toBe(answer);
        expect(f.solve(change(content, [1, -1, p, q, h]))).toBe(another);
      }
      expect(() =>
        f.solve(change(content, [1, -1, same, opposite, gap + 1])),
      ).toThrow();
    }
    expect(profiles.size).toBe(f.cases.length);
  });
});

describe("두 몫 사이의 정수", () => {
  const f = family("quotient-gap");
  // Enumerate both integer endpoints without using the reduced ratio.
  function possibilities(
    a: number,
    b: number,
    c: number,
    d: number,
    limit: number,
    positive: boolean,
    inclusive: boolean,
  ) {
    const values: [number, number, number][] = [];
    for (let u = 1; u <= limit; u++)
      for (let v = 1; v <= limit; v++) {
        if (u === v || u + v - 1 > limit || (!inclusive && u + v - 1 === limit))
          continue;
        const first = u < v === positive ? u : -u,
          second = first > 0 ? -v : v;
        if (-a * d * second === c * b * first)
          values.push([first, second, u + v - 1]);
      }
    return values;
  }
  it("수직선 양쪽을 전수 대조하고, 등호·부호·정수 조건만 각각 풀면 결과가 달라진다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [a, b, c, d, limit] = integers(content);
      const positive = content.includes("쪽은 양수"),
        inclusive = content.includes("개 이하");
      const near = positive ? "양수" : "음수",
        bound = inclusive ? "이하" : "미만";
      expect(parameters).toEqual({
        left: [-a, b],
        right: [c, d],
        near,
        limit,
        bound,
      });
      const ratio = gcd(a * d, c * b);
      profiles.add(
        [(a * d) / ratio, (c * b) / ratio].sort((x, y) => x - y).join(),
      );
      const solve = (p: boolean, i: boolean) =>
        possibilities(a, b, c, d, limit, p, i);
      const text = (rows: number[][]) =>
        rows
          .map(([u]) => `$${u > 0 ? "-" : ""}${frac(a, b * Math.abs(u))}$`)
          .join(", ");
      const rows = solve(positive, inclusive);
      expect(text(rows)).toBe(answer);
      // Each individual numerator, denominator and the bound can be
      // changed without making the rest of the page inconsistent.
      for (const index of [0, 1, 2, 3, 4]) {
        let changed = false;
        for (let k = 1; k <= 60; k++) {
          const values = [a, b, c, d, limit];
          if (values[index] === k) continue;
          values[index] = k;
          const [x, y, z, t, max] = values;
          if (y < 2 || t < 2 || gcd(x, y) !== 1 || gcd(z, t) !== 1) continue;
          const altered = possibilities(x, y, z, t, max, positive, inclusive)
            .map(([u]) => `$${u > 0 ? "-" : ""}${frac(x, y * Math.abs(u))}$`)
            .join(", ");
          if (!altered || altered === answer) continue;
          expect(f.solve(change(content, values))).toBe(altered);
          changed = true;
          break;
        }
        expect(changed, `${index} / ${content}`).toBe(true);
      }
      expect(rows.length).toBeGreaterThanOrEqual(2);
      expect(solve(positive, true).at(-1)![2]).toBe(limit);
      expect(solve(positive, false)).toHaveLength(
        solve(positive, true).length - 1,
      );
      expect(
        f.solve(
          content.replace(`개 ${bound}`, `개 ${inclusive ? "미만" : "이하"}`),
        ),
      ).toBe(text(solve(positive, !inclusive)));
      expect(
        f.solve(
          content.replace(`쪽은 ${near}`, `쪽은 ${positive ? "음수" : "양수"}`),
        ),
      ).toBe(text(solve(!positive, inclusive)));
      // Making either magnitude one instead gives a valid sign and
      // fewer interior integers but the other quotient is not integral.
      expect((a * d) % (c * b)).not.toBe(0);
      expect((c * b) % (a * d)).not.toBe(0);
      expect(Math.max((a * d) / (c * b), (c * b) / (a * d)) + 1).toBeLessThan(
        limit,
      );
      expect(() => f.solve(change(content, [a, b, c, d, 1]))).toThrow();
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("같은 거리의 두 몫과 처음 보는 분수, 정수인 나누는 수를 구별한다", () => {
    const page = f.cases[0].content;
    expect(() => f.solve(change(page, [2, 3, 4, 6, 21]))).toThrow();
    expect(f.solve(change(page, [6, 3, 12, 3, 6]))).toBe("$-2$, $-1$");
    expect(f.solve(change(page, [2, 5, 3, 5, 5]))).toBe("$-\\frac{1}{5}$");
  });
});

describe("두 가지 괄호 오류", () => {
  const f = family("brackets");
  const linear = (a: number, b: number) =>
    (a === 0 ? "" : a === 1 ? "x" : a === -1 ? "-x" : `${a}x`) +
    (a === 0 || b !== 0 ? `${a !== 0 && b > 0 ? "+" : ""}${b}` : "");
  // Search independently for x-coefficients and constants which
  // simultaneously reproduce both recorded expressions in one order.
  function options(base: number, lost: number, reversed: number) {
    const results = [];
    for (let p = -40; p <= 40; p++)
      for (let q = -40; q <= 40; q++)
        if (base - p - q === lost && base - (q - p) === reversed)
          results.push([p, q, base - (p - q)]);
    expect(results).toHaveLength(1);
    return results[0];
  }
  it("각 계수와 상수항을 독립적으로 전수 대조하고 결과 종류를 바꾸면 반대 배정만 남는다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [a, b, c, d, e, h, g, j, m, n] = integers(content);
      expect([a, b, a, b]).toEqual([c, d, e, h]);
      const kind = content.includes("결과는 상수") ? "상수" : "일차식";
      expect(parameters).toEqual({
        base: [a, b],
        records: [
          [g, j],
          [m, n],
        ],
        kind,
      });
      const records = [
        [g, j],
        [m, n],
      ];
      profiles.add(JSON.stringify([a, b, records.slice().sort()]));
      const outputs = new Map<string, string>();
      for (const i of [0, 1]) {
        const [x, y] = records[i],
          [z, w] = records[1 - i];
        const [p, q, r] = options(a, x, z),
          [u, v, t] = options(b, y, w);
        expect(p * q).not.toBe(0);
        outputs.set(
          r === 0 ? "상수" : "일차식",
          `$p=${linear(p, u)}$, $q=${linear(q, v)}$, 바른 결과 $${linear(r, t)}$`,
        );
      }
      expect(outputs.size).toBe(2);
      expect(outputs.get(kind)).toBe(answer);
      const alt = kind === "상수" ? "일차식" : "상수";
      expect(f.solve(content.replace(`결과는 ${kind}`, `결과는 ${alt}`))).toBe(
        outputs.get(alt),
      );
      expect(
        f.solve(
          content.replace(/(\$-?\d+x[+-]\d+\$), (\$-?\d+x[+-]\d+\$)/, "$2, $1"),
        ),
      ).toBe(answer);
      // Each missing expression can be changed while preserving the
      // stated degree. Keep the page's explicit +/- separators intact.
      for (const target of [b, j, n].keys()) {
        const altered = [b, j, n].map(
          (x, i) => x + (target === i ? 2 * Math.sign(x) : 0),
        );
        const [newB, newJ, newN] = altered;
        const page = content
          .replaceAll(linear(a, b), linear(a, newB))
          .replace(`$${linear(g, j)}$`, `$${linear(g, newJ)}$`)
          .replace(`$${linear(m, n)}$`, `$${linear(m, newN)}$`);
        expect(f.solve(page)).not.toBe(answer);
      }
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("반정수 계수도 풀고 두 배정이 모두 남거나 어느 쪽도 맞지 않는 지면은 거부한다", () => {
    const page = f.cases[0].content;
    expect(f.solve(page.replace("$2x+5$", "$x+5$"))).toBe(
      "$p=\\frac{5}{2}x-6$, $q=-\\frac{1}{2}x+5$, 바른 결과 $15$",
    );
    expect(() => f.solve(page.replace("$6x-7$", "$7x-7$"))).toThrow();
    expect(() =>
      f.solve(
        page
          .replace("$6x-7$", "$7x-7$")
          .replace("결과는 상수", "결과는 일차식"),
      ),
    ).toThrow();
    expect(() => f.solve(page.replace("(3x+4)", "(4x+4)"))).toThrow();
  });
});

describe("각 꼭짓점에서 고른 내각과 외각", () => {
  const f = family("turns");
  function candidates(k: number, sum: number, a: number, b: number) {
    const result: string[] = [];
    const choices = k === 1 ? ["A", "B", "C"] : ["BC", "AC", "AB"];
    for (const choice of choices) {
      for (let u = 1; u < 179; u++)
        for (let v = 1; u + v < 180; v++) {
          if (u * b !== v * a) continue;
          const inside = [u, v, 180 - u - v];
          const take = inside.map((t, i) =>
            choice.includes("ABC"[i]) ? 180 - t : t,
          );
          if (take.reduce((p, q) => p + q, 0) !== sum) continue;
          const points = [...choice].map((c) => `\\mathrm{${c}}`).join(",");
          result.push(
            `$${points}$에서 외각, $(${inside.join("^\\circ,")}^\\circ)$`,
          );
        }
    }
    return result.join(" / ");
  }
  it("양의 정수인 세 내각을 전수 대조하고 외각 개수·비·합의 조건이 각각 필요함을 보인다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer } of f.cases) {
      const [count, sum, a, b] = integers(content);
      expect(parameters).toEqual({ count, sum, ratio: [a, b] });
      expect(candidates(count, sum, a, b)).toBe(answer);
      profiles.add([count, sum, Math.min(a, b), Math.max(a, b)].join());
      for (const changed of [
        [3 - count, sum, a, b],
        [count, 252, a, b],
        [count, sum, 1, 1],
        [count, sum, b, a],
      ])
        expect(f.solve(change(content, changed))).not.toBe(answer);
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("내각이 정확히 영인 경우와 음수인 경우를 제외하되 각이 분수인 삼각형은 남긴다", () => {
    const page = f.cases[0].content;
    for (const [count, sum] of [
      [1, 240],
      [1, 238],
      [2, 300],
      [2, 302],
    ]) {
      const result = f.solve(change(page, [count, sum, 1, 2]));
      expect(result.split(" / ")).toHaveLength(2);
      expect(result).not.toMatch(/\(0\^|,0\^|-\d/);
    }
    expect(f.solve(change(page, [1, 242, 1, 2])).split(" / ")).toHaveLength(3);
    expect(f.solve(change(page, [1, 242, 1, 2]))).toContain("\\frac{59}{2}");
    for (const numbers of [
      [1, 360, 1, 2],
      [2, 180, 1, 2],
      [2, 540, 1, 2],
    ])
      expect(() => f.solve(change(page, numbers))).toThrow();
  });
});

describe("두 자리 수를 뒤집은 뒤의 합", () => {
  const f = family("digit-swap");
  // Start from an ordered pair of digits. The required sum of all
  // unmodified numbers fixes the start of the interval.
  function byDigits(n: number, sum: number) {
    const allowed: number[][] = [],
      collision: number[][] = [],
      oneDigit: number[][] = [];
    for (let tens = 1; tens <= 9; tens++)
      for (let units = 0; units <= 9; units++) {
        const before = 10 * tens + units,
          after = 10 * units + tens;
        const x = (((sum - after + before) * 2) / n - (n - 1)) / 2;
        if (
          !Number.isInteger(x) ||
          x < 10 ||
          x + n > 100 ||
          before < x ||
          before >= x + n
        )
          continue;
        if (after < 10) oneDigit.push([x, before]);
        else if (after !== before && after >= x && after < x + n)
          collision.push([x, before]);
        else allowed.push([x, before]);
      }
    allowed.sort(([a, b], [c, d]) => a - c || b - d);
    return { allowed, collision, oneDigit };
  }
  it("두 자리의 모든 숫자를 대조하고 중복·한 자리·개수·합의 조건을 독립적으로 검사한다", () => {
    const shapes = new Set<string>();
    for (const { content, parameters, answer, branch, steps } of f.cases) {
      const [n, sum] = integers(content);
      expect(parameters).toEqual({ n, sum });
      const { allowed, collision, oneDigit } = byDigits(n, sum);
      expect(pairs(allowed)).toBe(answer);
      expect(collision.length).toBeGreaterThan(0);
      expect(oneDigit.length).toBeGreaterThan(0);
      for (const [, v] of [...collision, ...oneDigit])
        expect(steps.join("\n")).toContain(`$${v}$`);
      const offsets = [allowed, collision, oneDigit].map((list) =>
        list.map(([s, p]) => p - s),
      );
      shapes.add(JSON.stringify([n, ...offsets]));
      expect(branch).toBe(
        allowed.length === 1
          ? "겹침과 한 자리 수를 제외하면 한 쌍"
          : new Set(allowed.map((r) => r[0])).size === 1
            ? "같은 범위에서 바꿀 수가 여러 개"
            : "처음 범위가 여러 개",
      );
      for (const options of [
        Array.from({ length: 30 }, (_, i) => [i + 2, sum]),
        Array.from({ length: 160 }, (_, i) => [n, sum - i - 1]),
      ]) {
        const alternative = options.find(([k, s]) => {
          const other = byDigits(k, s).allowed;
          return other.length && pairs(other) !== answer;
        });
        expect(alternative).toBeDefined();
        const [k, s] = alternative!;
        expect(f.solve(change(content, [k, s]))).toBe(
          pairs(byDigits(k, s).allowed),
        );
      }
    }
    expect(shapes.size).toBe(f.cases.length);
  });
  it("처음 수가 십 또는 마지막 수가 구십구인 범위와 불가능한 합을 별도로 다룬다", () => {
    const page = f.cases[0].content;
    for (const k of [3, 5, 8, 10])
      for (const start of [10, 100 - k]) {
        const selected = start === 10 ? 12 : 98;
        const target =
          (k * (2 * start + k - 1)) / 2 + (selected === 12 ? 9 : -9);
        const expected = byDigits(k, target).allowed;
        expect(expected).toContainEqual([start, selected]);
        expect(f.solve(change(page, [k, target]))).toBe(pairs(expected));
      }
    expect(() => f.solve(change(page, [12, 102]))).toThrow();
    expect(() => f.solve(change(page, [100, 990]))).toThrow();
  });
});

describe("절단한 두 조각을 쓰는 삼각형 작도", () => {
  const f = family("construction");
  // Match radius differences and sums directly at the two circles.
  // Use both pieces as labels while searching, then forget their order.
  function layouts([a, b, c, d, length]: number[], admitTouch = false) {
    const out: { gap: number; x: number; y: number; together: boolean }[] = [];
    const triangle = (u: number, v: number, w: number) =>
      admitTouch
        ? Math.abs(u - v) <= w && w <= u + v
        : Math.abs(u - v) < w && w < u + v;
    for (let x = 1; x < length; x++) {
      const y = length - x;
      for (let mask = 1; mask < 16; mask++) {
        const left = [x],
          right: number[] = [];
        [a, b, c, d].forEach((t, i) =>
          (mask & (1 << i) ? left : right).push(t),
        );
        const together = left.length === 2;
        (together ? left : right).push(y);
        if (left.length !== 3 || right.length !== 3) continue;
        if (
          !triangle(left[0], left[1], left[2]) ||
          !triangle(right[0], right[1], right[2])
        )
          continue;
        const gap = Math.abs(
          left[0] + left[1] + left[2] - right[0] - right[1] - right[2],
        );
        out.push({ gap, x: Math.min(x, y), y: Math.max(x, y), together });
      }
    }
    const min = Math.min(...out.map((r) => r.gap));
    const best = out.filter((r) => r.gap === min);
    const cuts = [...new Set(best.map((r) => r.x))].sort((x, y) => x - y);
    const text = `최소 차 $${min}\\,\\mathrm{cm}$, 두 조각의 길이 ${pairs(cuts.map((x) => [x, length - x]))}`;
    return { min, best, cuts, text, out };
  }
  it("모든 절단과 배치에서 두 원의 교점을 확인하며 접점이나 반 단위 절단을 허용하면 더 작은 차가 나온다", () => {
    const shapes = new Set<string>();
    for (const { content, parameters, answer, branch } of f.cases) {
      const v = integers(content);
      expect(parameters).toEqual({ sticks: v.slice(0, 4), length: v[4] });
      const { min, best, cuts, text, out } = layouts(v);
      expect(text).toBe(answer);
      expect(layouts(v, true).min).toBeLessThan(min);
      expect(layouts(v.map((n) => 2 * n)).min).toBeLessThan(2 * min);
      expect(out.some((r) => r.gap > min)).toBe(true);
      const together = best.some((t) => t.together),
        separate = best.some((t) => !t.together);
      expect(branch).toBe(
        together
          ? separate
            ? "두 조각을 모아도 나누어도 가능"
            : "두 조각을 같은 삼각형에 써야 함"
          : "두 조각을 서로 다른 삼각형에 써야 함",
      );
      shapes.add(
        [min, ...cuts, v[4], Number(together), Number(separate)].join(),
      );
      const permuted = [...v.slice(0, 4).reverse(), v[4]];
      expect(f.solve(change(content, permuted))).toBe(text);
      for (const i of v.keys()) {
        let found = false;
        for (let value = 2; value <= 24; value++) {
          if (v.includes(value)) continue;
          const altered = v.slice();
          altered[i] = value;
          const alt = layouts(altered);
          if (!alt.cuts.length || alt.text === answer) continue;
          expect(f.solve(change(content, altered))).toBe(alt.text);
          found = true;
          break;
        }
        expect(found).toBe(true);
      }
    }
    expect(shapes.size).toBe(f.cases.length);
  });
  it("둘레가 같아지는 절단, 합이 홀수인 경우, 두 원이 접하기만 하는 경우를 구별한다", () => {
    const page = f.cases[0].content;
    for (const v of [
      [4, 5, 6, 7, 14],
      [2, 5, 7, 8, 19],
      [4, 6, 7, 8, 15],
    ]) {
      const { min, text } = layouts(v);
      expect(min).toBeLessThanOrEqual(1);
      expect(f.solve(change(page, v))).toBe(text);
    }
    expect(() => f.solve(change(page, [1, 2, 3, 5, 2]))).toThrow();
    expect(() => f.solve(change(page, [4, 5, 6, 7, 1]))).toThrow();
  });
});

describe("합동인 두 삼각형에서 서로 더한 세 길이", () => {
  const f = family("correspondence");
  function assignments(p: number, q: number, r: number) {
    // Recover lengths in half units by assigning both members of each
    // printed pair. Compare unordered triples, then match opposite vertices.
    const rows: string[] = [];
    const tri = (x: number, y: number, z: number) =>
      x + y > z && y + z > x && z + x > y;
    const half = (u: number) => frac(u, 2);
    for (let x = 1; x < 2 * p; x++)
      for (let y = 1; y < 2 * q; y++)
        for (let z = 1; z < 2 * r; z++) {
          const u = 2 * p - x,
            v = 2 * q - y,
            w = 2 * r - z;
          if (!tri(x, y, z) || !tri(u, v, w)) continue;
          if ([x, y, z].sort().join() !== [u, v, w].sort().join()) continue;
          const order = [y, z, x]
            .map((t) => "DEF"[[v, w, u].indexOf(t)])
            .join("");
          rows.push(
            `$(${half(x)},${half(y)},${half(z)})$, $\\triangle \\mathrm{ABC}\\equiv\\triangle \\mathrm{${order}}$`,
          );
        }
    return rows
      .sort((l, r) => l.slice(-5).localeCompare(r.slice(-5)))
      .join(" / ");
  }
  it("반 단위로 세 변을 모두 배정하고 대변으로 대응점까지 독립적으로 확인한다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer, branch } of f.cases) {
      const [p, q, r] = integers(content);
      expect(parameters).toEqual({ sums: [p, q, r] });
      expect(assignments(p, q, r)).toBe(answer);
      const scale = gcd(p, gcd(q, r));
      const sorted = [p, q, r].sort((a, b) => a - b).map((x) => x / scale);
      profiles.add(sorted.join());
      const [a, b, c] = sorted;
      expect(branch).toBe(
        3 * a === b + c
          ? "두 짧은 변의 합이 긴 변과 같음"
          : 3 * a > b + c
            ? "세 가지 대응이 모두 가능"
            : "두 짧은 변의 합이 모자람",
      );
      // One more half unit on both members of any single pair still
      // permits congruence. Altering just one member instead produces
      // distinct perimeters with all three printed sums unchanged.
      for (const i of [0, 1, 2]) {
        const v = [p, q, r];
        v[i]++;
        const next = f.solve(change(content, v));
        expect(next).not.toBe(answer);
        expect(next).toContain("\\frac");
        const first = [p, q, r],
          second = [p, q, r];
        first[i]++;
        second[i]--;
        for (const lengths of [first, second])
          expect(Math.max(...lengths) * 2).toBeLessThan(
            lengths.reduce((s, c) => s + c, 0),
          );
      }
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("반 단위 길이를 그대로 두며 일직선상에만 놓이는 변은 거부한다", () => {
    const page = f.cases[0].content;
    for (const v of [
      [9, 11, 13],
      [7, 5, 3],
      [10, 13, 17],
      [8, 9, 11],
    ] as const)
      expect(f.solve(change(page, v))).toBe(assignments(v[0], v[1], v[2]));
    for (const v of [
      [5, 8, 13],
      [2, 4, 7],
      [8, 8, 10],
    ])
      expect(() => f.solve(change(page, v))).toThrow();
    expect(() =>
      f.solve(page.replace("overline{\\mathrm{EF}}", "overline{\\mathrm{DE}}")),
    ).toThrow();
  });
});

describe("지워진 끝점과 변이 된 대각선", () => {
  const f = family("lost-diagonals");
  it("볼록다각형의 지울 꼭짓점을 모두 선택해서 원래 선분의 두 끝점과 남은 순서를 직접 센다", () => {
    const observed = new Map<string, Set<string>>();
    for (let n = 4; n <= 17; n++) {
      // Rotations preserve every count. Keep vertex zero.
      for (let mask = 1; mask < (1 << n) - 1; mask += 2) {
        const keep: number[] = [];
        for (let i = 0; i < n; i++) if (mask & (1 << i)) keep.push(i);
        if (keep.length < 3) continue;
        let lost = 0,
          edges = 0;
        for (let i = 0; i < n; i++)
          for (let j = i + 2; j < n; j++) {
            if (i === 0 && j === n - 1) continue;
            if (!(mask & (1 << i)) || !(mask & (1 << j))) lost++;
            else if (
              keep.indexOf(j) === keep.indexOf(i) + 1 ||
              (i === 0 && j === keep.at(-1))
            )
              edges++;
          }
        const key = [lost, edges].join();
        const group = observed.get(key) ?? new Set<string>();
        group.add([n, keep.length].join());
        observed.set(key, group);
      }
    }
    const totals = new Set<number>();
    for (const { content, parameters, answer } of f.cases) {
      const [lost, edges] = integers(content);
      const diff = lost + edges;
      expect(parameters).toEqual({ lost, edges });
      totals.add(diff);
      // At n >= 18 at least t points have been removed, so even
      // keeping the largest possible new polygon loses too many lines.
      expect((18 * 15) / 2 - ((18 - edges) * (15 - edges)) / 2).toBeGreaterThan(
        diff,
      );
      const solutions = [...observed.get([lost, edges].join())!]
        .reverse()
        .map((s) => s.split(",").map(Number));
      expect(pairs(solutions)).toBe(answer);
      expect(f.solve(change(content, [lost, 1]))).not.toBe(answer);
      expect(
        f.solve(
          change(content, [lost + solutions[0][0] - solutions[0][1], edges]),
        ),
      ).not.toBe(answer);
      // Dropping the placement requirement alone admits k=1.
      expect(
        ((diff + 2) * (diff - 1)) / 2 - ((diff + 1) * (diff - 2)) / 2,
      ).toBe(diff);
      expect(edges).toBeGreaterThan(1);
    }
    expect(totals.size).toBe(f.cases.length);
  });
  it("세 점만 남는 배치와 대각선 수만 맞는 불가능한 배치를 가른다", () => {
    const page = f.cases[0].content;
    expect(f.solve(change(page, [1, 1]))).toBe("$(4,3)$");
    expect(f.solve(change(page, [3, 2]))).toBe("$(5,3)$");
    expect(() => f.solve(change(page, [2, 2]))).toThrow();
    expect(() => f.solve(change(page, [3, 4]))).toThrow();
  });
});

describe("한 줄에 붙인 세 기둥", () => {
  const f = family("joined-prisms");
  // Count every exposed unit square, including the underside and steps.
  function faces(s: number, row: number[]) {
    const height = (x: number) => row[Math.floor(x / s)] ?? 0;
    let count = 0;
    for (let x = 0; x < 3 * s; x++)
      for (let y = 0; y < s; y++)
        for (let z = 0; z < height(x); z++) {
          if (z === 0) count++;
          if (z + 1 === height(x)) count++;
          if (y === 0) count++;
          if (y + 1 === s) count++;
          if (z >= height(x - 1)) count++;
          if (z >= height(x + 1)) count++;
        }
    return count;
  }
  function rowSets(s: number, v: number, a: number) {
    const sum = v / (s * s);
    const rows = new Map<string, Set<number>>();
    let tie = false;
    for (let l = 1; l < sum; l++)
      for (let m = 1; l + m < sum; m++) {
        const r = sum - l - m;
        if (faces(s, [l, m, r]) !== a) continue;
        if (l === r || l === m || r === m) {
          tie = true;
          continue;
        }
        const key = [l, m, r].sort((x, y) => x - y).join();
        const mids = rows.get(key) ?? new Set<number>();
        mids.add(m);
        rows.set(key, mids);
      }
    const entries = Array.from(rows, ([key, mids]) => ({
      heights: integers(key),
      mids: [...mids].sort((x, y) => x - y),
    })).sort(
      (u, v) => u.heights[0] - v.heights[0] || u.heights[1] - v.heights[1],
    );
    const expected = entries
      .map(
        ({ heights, mids }) =>
          `$(${heights.join()})$일 때 가운데 $${mids.join()}$`,
      )
      .join(" / ");
    return { tie, entries, expected };
  }
  it("높이의 모든 순서에 대하여 단위 정육면체의 여섯 면을 직접 세고, 같은 높이와 반 단위를 허용한 반례를 찾는다", () => {
    const profiles = new Set<string>();
    for (const { content, parameters, answer, branch } of f.cases) {
      const [side, volume, , surface] = integers(content);
      expect(parameters).toEqual({ side, volume, surface });
      const { tie, entries, expected } = rowSets(side, volume, surface);
      expect(expected).toBe(answer);
      expect(tie).toBe(true);
      profiles.add(
        [volume / (side * side), (surface - 6 * side * side) / side].join(),
      );
      const centered = entries.some(({ heights, mids }) =>
        mids.includes(heights[0]),
      );
      expect(centered).toBe(branch === "가장 낮은 기둥도 가운데 가능");
      const {
        heights: [x, y, z],
      } = entries.find((t) => t.mids.length === 2)!;
      const halfUnits = [2 * x - 1, 2 * y + 1, 2 * z];
      expect(halfUnits[0]).toBeGreaterThan(0);
      expect(halfUnits[1]).toBeLessThan(halfUnits[2]);
      expect(4 * side * side * halfUnits.reduce((p, q) => p + q, 0)).toBe(
        8 * volume,
      );
      expect(faces(2 * side, halfUnits)).toBe(4 * surface);
    }
    expect(profiles.size).toBe(f.cases.length);
  });
  it("밑변·부피·겉넓이를 각각 바꿔도 다른 해가 있고, 정수 조건이나 넓이가 불가능하면 거부한다", () => {
    for (const { content, answer } of f.cases) {
      const [s, v, , a] = integers(content),
        h = v / (s * s);
      const variants = [
        Array.from({ length: 12 }, (_, i) => [i + 1, v, a]),
        Array.from({ length: 60 }, (_, i) => [s, s * s * (6 + i), a]),
        [
          [1, 2, h - 3],
          [2, 1, h - 3],
        ].map((t) => [s, v, faces(s, t)]),
      ];
      for (const options of variants) {
        let witness = false;
        for (const [p, q, r] of options) {
          if (
            (p === s && q === v && r === a) ||
            q > 999 ||
            q % (p * p) !== 0 ||
            2 * q > p * r
          )
            continue;
          const { expected } = rowSets(p, q, r);
          if (!expected || expected === answer) continue;
          expect(f.solve(change(content, [p, q, 3, r, 2]))).toBe(expected);
          witness = true;
          break;
        }
        expect(witness, content).toBe(true);
      }
      expect(() => f.solve(change(content, [s, v + 1, 3, a, 2]))).toThrow();
      expect(() => f.solve(change(content, [s, v, 3, a + 1, 2]))).toThrow();
    }
  });
});

describe("두 경기의 계급별 도수", () => {
  const f = family("score-pairs");
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const display = (counts: number[]) =>
    counts.map((c) => `$${c}$명`).join(", ");
  function decode([, width, a, b, c, d, e, f, g, target]: number[]) {
    const first = [a, b, c, d],
      n = sum(first);
    return { width, first, second: [e, f, g, n - e - f - g], target, n };
  }
  // Enumerate all integer scores in every pair of classes. For every
  // assignment of players to the second game's classes, bit k records
  // whether exactly k of the remaining players can meet the target.
  function possible(values: number[]) {
    const { width, first, second, target, n } = decode(values);
    if (second[3] < 0 || n > 30) throw Error("도수의 범위를 벗어났습니다.");
    const classes = first.map((_, i) =>
      Array.from({ length: width }, (_, j) => width * i + j),
    );
    const points = classes.map((xs) =>
      classes.map((ys) => {
        const outcomes = new Set<number>();
        for (const x of xs)
          for (const y of ys) outcomes.add(Number(x + y >= target));
        return [...outcomes];
      }),
    );
    const players = first.flatMap((v, i) => Array<number>(v).fill(i));
    const memo = new Map<string, number>();
    function assign(i: number): number {
      if (i === n) return 1;
      const key = second.join();
      const known = memo.get(key);
      if (known !== undefined) return known;
      let mask = 0;
      for (let j = 0; j < 4; j++) {
        if (!second[j]) continue;
        second[j]--;
        const rest = assign(i + 1);
        second[j]++;
        for (const gain of points[players[i]][j]) mask |= rest << gain;
      }
      memo.set(key, mask);
      return mask;
    }
    const mask = assign(0);
    return Array.from({ length: n + 1 }, (_, i) => i).filter(
      (i) => mask & (1 << i),
    );
  }
  it("개인별로 가능한 짝과 정수 점수를 전수 조사하고, 계급 끝과 기준에 걸친 값이 답을 바꾸는지 확인한다", () => {
    for (const { content, parameters, answer } of f.cases) {
      const values = integers(content);
      const { width, first, second, target, n } = decode(values);
      expect(parameters).toEqual({
        width,
        first,
        second: second.slice(0, 3),
        target,
      });
      const counts = possible(values);
      expect(counts[0]).toBeGreaterThan(0);
      expect(counts.at(-1)).toBeLessThan(n);
      expect(display(counts)).toBe(answer);
      // In half-point units, the formerly excluded last half point
      // within each class can raise one more sum to the threshold.
      const halves = values.slice();
      halves[1] *= 2;
      halves[9] *= 2;
      expect(possible(halves).at(-1)).toBeGreaterThan(counts.at(-1)!);
      for (const [i, value] of [
        [9, target - 1],
        [1, width + 1],
      ]) {
        const revised = values.slice();
        revised[i] = value;
        const other = display(possible(revised));
        expect(other).not.toBe(answer);
        expect(f.solve(change(content, revised))).toBe(other);
      }
    }
  });
  it("해설이 배정한 모든 점수 쌍을 모아 원래 도수와 한 명씩 올린 뒤의 모든 인원을 복원한다", () => {
    for (const { content, steps, answer } of f.cases) {
      const { width, first, second, target, n } = decode(integers(content));
      const pairs = [
        ...steps.join("\n").matchAll(/\$\((\d+),(\d+)\)\$인 사람 \$(\d+)\$명/g),
      ].flatMap(([, x, y, k]) =>
        Array.from({ length: Number(k) }, () => [Number(x), Number(y)]),
      );
      expect(pairs).toHaveLength(n);
      const frequencies = (i: number) => {
        const freq = [0, 0, 0, 0];
        for (const p of pairs) freq[Math.floor(p[i] / width)]++;
        return freq;
      };
      const hits = () => pairs.filter(([x, y]) => x + y >= target).length;
      const counts = [hits()];
      expect(frequencies(0)).toEqual(first);
      expect(frequencies(1)).toEqual(second);
      for (const pair of pairs) {
        if (sum(pair) + width - 1 !== target) continue;
        pair[0] += width - 1;
        expect(frequencies(0)).toEqual(first);
        expect(hits()).toBe(counts.at(-1)! + 1);
        counts.push(hits());
      }
      expect(display(counts)).toBe(answer);
    }
  });
  it("일곱 도수를 하나씩 바꾸면 다른 답이 가능하며 마지막 도수는 음수가 될 수 없다", () => {
    for (const { content, answer } of f.cases) {
      const values = integers(content);
      for (let i = 2; i <= 8; i++) {
        const revised = values.slice();
        let changed = false;
        for (let k = 1; k <= 12; k++) {
          revised[i] = k;
          if (k === values[i] || decode(revised).second[3] < 1) continue;
          const other = display(possible(revised));
          if (other === answer) continue;
          expect(f.solve(change(content, revised))).toBe(other);
          changed = true;
          break;
        }
        expect(changed, `${i} / ${content}`).toBe(true);
      }
      const none = values.slice();
      none[8] += decode(values).second[3];
      expect(f.solve(change(content, none))).toBe(display(possible(none)));
      none[8]++;
      expect(() => f.solve(change(content, none))).toThrow();
    }
  });
});

// Evaluate printed arithmetic as fractions, without executing text. Read
// each operator outside parentheses from the right for left associativity.
type Ratio = [number, number];
function arithmetic(source: string): Ratio {
  if (/^-?\d+$/.test(source)) return [Number(source), 1];
  for (const operators of ["+-", "*/:"]) {
    let depth = 0;
    for (let i = source.length - 1; i > 0; i--) {
      const op = source[i];
      if (op === ")") depth++;
      if (op === "(") depth--;
      if (depth || !operators.includes(op) || "+-*/:(".includes(source[i - 1]))
        continue;
      const [a, b] = arithmetic(source.slice(0, i)),
        [c, d] = arithmetic(source.slice(i + 1));
      const [p, q] =
        op === "+"
          ? [a * d + b * c, b * d]
          : op === "-"
            ? [a * d - b * c, b * d]
            : op === "*"
              ? [a * c, b * d]
              : [a * d, b * c];
      if (!Number.isSafeInteger(p) || !Number.isSafeInteger(q) || q === 0)
        throw Error(source);
      const scale = gcd(p, q) * Math.sign(q);
      return [p / scale, q / scale];
    }
  }
  if (source.startsWith("-")) {
    const [p, q] = arithmetic(source.slice(1));
    return [-p, q];
  }
  if (source.startsWith("(") && source.endsWith(")"))
    return arithmetic(source.slice(1, -1));
  throw Error("검산할 수 없는 식 " + source);
}

it("인쇄된 중간 등식과 부등식, 비와 일차식의 전개를 채점 기준까지 검산한다", () => {
  let checked = 0;
  for (const f of m1BridgeFamilies)
    for (const row of f.cases) {
      const texts = [
        ...row.steps,
        ...row.methods.flatMap((m) => [m.full, m.partial, m.alternative]),
      ];
      // For the bracket strategy p and q are linear expressions in x.
      // Equalities at two points certify all coefficients of a linear identity.
      const forms = /^\$p=([^$]+)\$, \$q=([^$]+)\$/.exec(row.answer);
      for (const line of texts)
        for (const [, formula] of line.matchAll(/\$([^$\n]*[=<>][^$\n]*)\$/g)) {
          for (const x of forms ? [-3, 4] : [0]) {
            let expr = formula
              .replaceAll(" ", "")
              .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "($1/$2)")
              .replaceAll("\\times", "*")
              .replaceAll("\\div", "/")
              .replaceAll("^\\circ", "")
              .replace(/\\,\\mathrm\{cm\}(?:\^[23])?$/, "");
            if (forms)
              expr = expr
                .replaceAll("p", `(${forms[1]})`)
                .replaceAll("q", `(${forms[2]})`)
                .replaceAll("x", `(${x})`);
            const pieces = expr.replace(/([\d)])\(/g, "$1*(").split(/([=<>])/);
            for (let i = 1; i < pieces.length; i += 2) {
              if (
                ![pieces[i - 1], pieces[i + 1]].every((s) =>
                  /^[-+*/:()\d]+$/.test(s),
                )
              )
                continue;
              const [a, b] = arithmetic(pieces[i - 1]),
                [c, d] = arithmetic(pieces[i + 1]);
              const difference = a * d - b * c;
              const ok =
                pieces[i] === "="
                  ? difference === 0
                  : pieces[i] === "<"
                    ? difference < 0
                    : difference > 0;
              if (!ok) throw Error(`${formula} / ${expr} / ${line}`);
              checked++;
            }
          }
        }
    }
  expect(checked).toBeGreaterThan(2000);
});
