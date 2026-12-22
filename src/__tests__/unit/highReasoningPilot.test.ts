// @vitest-environment node
/** 공통수학1 원작 여덟 유형의 검산과 변조. 저작 쪽 값을 바꾸었을 때 독립 검산이 거절하는지 본다. */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { highReasoningAuthors } from "@/lib/examStudy/families/reasoning/high";
import {
  sameExpression,
  sameMatrices,
  sameRange,
} from "@/lib/examStudy/families/reasoning/high/equivalence";
import { josa } from "@/lib/examStudy/families/reasoning/high/tex";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

vi.mock("server-only", () => ({}));

const facts = (author: ReasoningFamily, content: string) =>
  author.methodEvidence!(content).flat();
/** 발문만 읽은 검산이 저작한 답과 중간값을 모두 확인하는가 */
function accepts(author: ReasoningFamily, entry: ReasoningCase) {
  try {
    const proof = author.methodEvidence!(entry.content);
    return (
      author.solve(entry.content) === entry.answer &&
      proof.length === entry.methods.length &&
      proof.every((row, i) =>
        row.every((fact) => entry.methods[i].full.includes(fact)),
      )
    );
  } catch {
    return false;
  }
}
/** 글 속의 정수를 하나씩 1 크게 바꾼다. */
function bumps(text: string) {
  return [...text.matchAll(/(?<![\d.])\d+/g)].map(
    (m) =>
      text.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      text.slice(m.index + m[0].length),
  );
}

/** 부호, 부등호의 방향과 등호, 홀짝을 하나씩 뒤집는다. */
function flips(text: string) {
  const swaps: [RegExp, string][] = [
    [/\+/g, "-"],
    [/-/g, "+"],
    [/>0/g, "\\ge 0"],
    [/\\ge 0/g, ">0"],
    [/<0/g, ">0"],
    [/짝수/g, "홀수"],
    [/홀수/g, "짝수"],
    [/서로 다른 조/g, "같은 조"],
    [/이상/g, "이하"],
  ];
  return swaps.flatMap(([from, to]) =>
    [...text.matchAll(from)].map(
      (m) => text.slice(0, m.index) + to + text.slice(m.index + m[0].length),
    ),
  );
}

describe.each(highReasoningAuthors.map((a) => [a.id, a] as const))(
  "%s",
  (_, author) => {
    const family = createReasoningFamily(author);
    const domain = family.paramDomain;
    if (domain.kind !== "finite") throw Error("유한한 조건이어야 합니다.");
    const drafts = domain.enumerate().map((_, i) => family.generate(0, i));

    it("서로 다른 조건이 여덟 개 이상이고 풀이 갈래가 둘 이상이다", () => {
      expect(drafts.length).toBeGreaterThanOrEqual(8);
      expect(new Set(drafts.map((d) => d.content)).size).toBe(drafts.length);
      const branches = Map.groupBy(author.cases, (c) => c.branch);
      expect(branches.size).toBeGreaterThanOrEqual(2);
      expect(new Set(drafts.map((d) => d.answer)).size).toBeGreaterThanOrEqual(
        4,
      );
      for (const draft of drafts)
        expect(family.verify(draft)).toMatchObject({ valid: true });
    });

    it("해설마다 근거 줄이 있고 채점 기준은 방법 2점(부분 1점)과 답 1점이다", () => {
      for (const draft of drafts) {
        expect(draft.solution.split("\n").length).toBeGreaterThanOrEqual(5);
        if (draft.rubric?.revision !== 2) throw Error("채점 기준 판 오류");
        const { totalPoints, criteria } = draft.rubric;
        const methods = criteria.filter((c) => c.role === "method");
        expect(methods.length).toBeGreaterThanOrEqual(3);
        expect(totalPoints).toBe(2 * methods.length + 1);
        for (const c of methods) {
          expect(draft.solution).toContain(c.expected);
          expect(c.scoring.partial).toHaveLength(1);
          expect(c.scoring.partial[0].condition).not.toBe(c.scoring.full);
        }
      }
    });

    it("발문의 수 · 부호 · 부등호를 하나라도 바꾸면 저작한 답이나 중간값이 거절된다", () => {
      let tried = 0;
      for (const entry of author.cases) {
        expect(accepts(author, entry)).toBe(true);
        for (const content of [
          ...bumps(entry.content),
          ...flips(entry.content),
        ]) {
          tried++;
          expect(accepts(author, { ...entry, content }), content).toBe(false);
        }
      }
      expect(tried).toBeGreaterThan(20);
    });

    it("틀린 답 · 중간값 · 덧붙인 조건 · 빠진 조건을 거절한다", () => {
      for (const entry of author.cases) {
        for (const answer of bumps(entry.answer))
          expect(accepts(author, { ...entry, answer })).toBe(false);
        author.methodEvidence!(entry.content).forEach((row, i) => {
          for (const fact of row) {
            const methods = entry.methods.map((m, j) =>
              i === j
                ? { ...m, full: m.full.replaceAll(fact, "다른 결론") }
                : m,
            ) as unknown as ReasoningCase["methods"];
            expect(accepts(author, { ...entry, methods })).toBe(false);
          }
        });
        const sentences = entry.content.split(/(?<=\.) /);
        expect(
          accepts(author, {
            ...entry,
            content: `${entry.content} 단, 답은 하나이다.`,
          }),
        ).toBe(false);
        expect(
          accepts(author, { ...entry, content: sentences.slice(1).join(" ") }),
        ).toBe(false);
      }
      const [draft] = drafts;
      const other = drafts.find((d) => d.answer !== draft.answer)!;
      for (const changed of [
        { ...draft, answer: other.answer },
        { ...draft, solution: other.solution },
        { ...draft, rubric: other.rubric },
        { ...draft, parameters: other.parameters },
        { ...draft, content: other.content },
        { ...draft, difficulty: "기본" as const },
      ])
        expect(family.verify(changed).valid).toBe(false);
    });

    it("검산이 정한 중간값은 답 한 줄을 되풀이한 것만이 아니다", () => {
      for (const entry of author.cases)
        expect(
          facts(author, entry.content).some(
            (fact) => !entry.answer.includes(fact),
          ),
        ).toBe(true);
    });
  },
);

it("괄호나 단위행렬로 끝나는 식의 조사도 읽는 대로 붙인다", () => {
  expect(josa("(x-1)^2(x-3)", "으로로")).toBe("$(x-1)^2(x-3)$으로");
  expect(josa("(x-1)^2(x-1)", "으로로")).toBe("$(x-1)^2(x-1)$로");
  expect(josa("(x-1)^2(x+2)", "은는")).toBe("$(x-1)^2(x+2)$는");
  expect(josa("(x+2)^2", "을를")).toBe("$(x+2)^2$을");
  const closed =
    /(?:\^\d|[036])[)}]*\$(?:를|는|가|로|와)(?![가-힣])|[178][)}]*\$(?:를|는|가|와|으로)(?![가-힣])/;
  const open = /(?<!\^)[2459xyzwtaE][)}]*\$(?:을|은|이|과|으로)(?![가-힣])/;
  for (const { id, cases } of highReasoningAuthors)
    for (const entry of cases)
      for (const line of [
        entry.content,
        ...entry.steps,
        ...entry.methods.flatMap((m) => Object.values(m) as string[]),
      ])
        // 분수는 분자를 나중에 읽으므로 이 검사에서 뺀다.
        for (const span of line.match(/\$[^$]+\$[가-힣]*/g) ?? [])
          if (!/frac\{\d+\}\{\d+\}\$/.test(span)) {
            expect(closed.test(span), `${id} ${span}`).toBe(false);
            expect(open.test(span), `${id} ${span}`).toBe(false);
          }
});

it("조 나누기에 나오는 사람 이름의 조사가 받침과 맞는다", () => {
  const author = highReasoningAuthors.find((a) =>
    a.id.endsWith("anchored-groups"),
  )!;
  const family = createReasoningFamily(author);
  const pairs = ["이가", "은는", "을를", "과와"];
  const wrong = (text: string, names: readonly string[]) =>
    names.flatMap((name) => {
      const closed = (name.charCodeAt(name.length - 1) - 0xac00) % 28 > 0;
      return [
        ...text.matchAll(
          new RegExp(`${name}([이가은는을를과와])(?![가-힣])`, "g"),
        ),
      ]
        .filter(
          ([, j]) => pairs.find((p) => p.includes(j))![closed ? 0 : 1] !== j,
        )
        .map(([hit]) => hit);
    });
  expect(
    wrong("민수과 준호이 지훈가 지훈이 준호가", ["민수", "준호", "지훈"]),
  ).toEqual(["민수과", "준호이", "지훈가"]);
  author.cases.forEach((entry, i) => {
    const names = /남학생 ([가-힣]+)[와과] ([가-힣]+)[이가] 서로/.exec(
      entry.content,
    )!;
    const { content, solution, rubric } = family.generate(0, i);
    const text = [content, solution, JSON.stringify(rubric)].join("\n");
    expect(wrong(text, names.slice(1))).toEqual([]);
  });
});

it("검산 함수는 저작 함수와 사례 목록을 부르지 않는다", () => {
  const dir = "src/lib/examStudy/families/reasoning/high/common1/";
  const files = readdirSync(dir);
  expect(files).toHaveLength(8);
  for (const file of files) {
    const source = readFileSync(dir + file, "utf8");
    const inspect = source.slice(source.indexOf("  inspect(content) {"));
    expect(inspect).not.toMatch(/\bmake\(|\bcases\b|parameters|\bcount\(a\)/);
  }
  expect(
    readFileSync("src/lib/examStudy/families/reasoning/high/exact.ts", "utf8"),
  ).not.toContain("common1");
});

describe("꼴만 다른 답과 가까운 오답", () => {
  const answerOf = (id: string, part: string) => {
    const author = highReasoningAuthors.find((a) => a.id.endsWith(id))!;
    return author.cases.find((c) => c.answer.includes(part))!.answer;
  };
  it("다항식", () => {
    const rest = answerOf("lifted-remainder", "$4x^2+9x+2$");
    expect(sameExpression(rest, "(x+2)(4x+1)")).toBe(true);
    expect(sameExpression(rest, "4x^2+9x")).toBe(false);
    const half = answerOf("shift-identity", "\\dfrac{1}{2}x").replace(
      "P(x)=",
      "",
    );
    expect(sameExpression(half, "\\dfrac{x^3-x}{2}")).toBe(true);
    expect(sameExpression(half, "x^3-x")).toBe(false);
  });
  it("경계 포함 여부", () => {
    const range = answerOf("two-sided-integers", "$7<a\\le 8$");
    const [first, second] = range.split(" 또는 ");
    expect(sameRange(range, `${second} 또는 ${first}`, "a")).toBe(true);
    expect(sameRange(range, range.replace("7<a", "7\\le a"), "a")).toBe(false);
    expect(sameRange(range, second, "a")).toBe(false);
  });
  it("행렬 모음", () => {
    const answer = answerOf("commuting-quadratic", "$5E$, $\\begin");
    const list = [...answer.matchAll(/\$([^$]*(?:E|pmatrix\}))\$/g)].map(
      (m) => m[1],
    );
    expect(list).toHaveLength(4);
    expect(sameMatrices(list, [...list].reverse())).toBe(true);
    expect(sameMatrices(list, list.slice(0, 2))).toBe(false);
  });
});
