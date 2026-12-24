// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  arithmeticV2CandidateSchema,
  arithmeticV2PromptIdentity,
} from "@/contracts/arithmeticV2.contract";
import {
  ARITHMETIC_V2_CATALOG_VERSION,
  ARITHMETIC_V2_ENGINE_VERSION,
  buildArithmeticV2Sheet,
  listArithmeticV2Types,
  reopenArithmeticV2Sheet,
} from "@/lib/arithmetic-v2";
import { HIGH_DEFINITIONS } from "@/lib/arithmetic-v2/families/high";
import { sortArithmeticCatalog } from "@/lib/arithmetic-v2/presentation/catalogOrder";
import {
  ARITHMETIC_GRADES,
  ARITHMETIC_OPEN_GRADES,
  isArithmeticHighSubject,
  type ArithmeticV2Candidate,
} from "@/lib/arithmetic-v2/types";
import { arithmeticProseNotation } from "@/lib/arithmetic-v2/presentation/notation";
import { arithmeticTypeTitle } from "@/lib/arithmetic-v2/presentation/text";
import { arithmeticToStudioProblems } from "@/lib/arithmeticOutput";
import { tokenizeMath } from "@/lib/math/segments";

/** 큰 도메인은 고르게 건너뛰어 본다. 마지막 문항은 늘 본다. */
function sample(size: number, count: number): number[] {
  const step = Math.max(1, Math.floor(size / count));
  const out: number[] = [];
  for (let i = 0; i < size; i += step) out.push(i);
  if (out.at(-1) !== size - 1) out.push(size - 1);
  return out;
}

/** 답의 정규형 숫자를 하나씩 1 만큼 바꾼 변조본. 표시는 그대로 둔다. */
function tampered(candidate: ArithmeticV2Candidate): ArithmeticV2Candidate[] {
  return candidate.answer.exact.map((value, at) => ({
    ...candidate,
    answer: {
      ...candidate.answer,
      exact: candidate.answer.exact.map((old, i) =>
        i === at ? String(BigInt(value) + BigInt(1)) : old,
      ),
    },
  }));
}

describe("고등 연산 유형", () => {
  it("과목 · 단원은 있고 학기는 없다", () => {
    const catalog = new Map(listArithmeticV2Types().map((t) => [t.id, t]));
    for (const definition of HIGH_DEFINITIONS) {
      expect(isArithmeticHighSubject(definition.grade)).toBe(true);
      expect(catalog.get(definition.id)?.curriculum).toEqual({
        semester: null,
        unit: definition.curriculum!.unit,
      });
    }
  });

  // 글 변환기는 «a+bi» 를 $a$$+$bi 로 쪼갠다. 제목은 말로, 지시문의 식은 $…$ 로 적는다.
  it("제목에는 식이 없고, 지시문의 식은 지면에서 쪼개지지 않는다", () => {
    for (const definition of HIGH_DEFINITIONS) {
      // «x축», «밑이 e인» 처럼 홀로 선 한 글자는 화면이 수식 글자로 바꿔 싣는다.
      const shown = arithmeticTypeTitle(definition.title);
      expect(shown.replace(/\$([a-z])\$/g, "$1")).toBe(definition.title);
      expect(shown.replace(/\$[a-z]\$/g, "")).not.toMatch(/[A-Za-z²³⁴±]/);
      const { instruction = "" } = definition.problemAt(0).prompt;
      expect(arithmeticProseNotation(instruction)).toBe(instruction);
      expect(instruction.replace(/\$[^$]+\$/g, "")).not.toMatch(/[A-Za-z$]/);
    }
  });

  // 아랫줄에는 조건만, 또는 물을 식만 둔다. «마지막 식», «주어진 점»처럼 자리를 찾게 하지 않고,
  // 아랫줄의 것을 가리킬 때는 «다음»을 붙인다(원장님 2026-12-23 «이거 좀 이상한데»).
  it("지시문은 아랫줄의 식을 «다음»으로만 가리킨다", () => {
    // «부등식을 푸시오.» 처럼 연산만 시키는 짧은 말에는 «다음»을 붙이지 않는다.
    const SHORT =
      /^(부등식을 푸시오|식을 간단히 하시오|식의 값을 구하시오|급수의 합을 구하시오)\./;
    for (const definition of HIGH_DEFINITIONS)
      for (const index of sample(definition.domainSize, 60)) {
        const { instruction = "" } = definition.problemAt(index).prompt;
        const words = instruction.replace(/\$[^$]+\$/g, "□");
        expect(words, definition.id).not.toMatch(/앞의|뒤의|마지막 |주어진/);
        if (!SHORT.test(words))
          expect(words, definition.id).not.toMatch(
            /(^|[때서] )((두 |세 )?(곡선|직선|수|식|합|각|로그|등식|부등식)|(함수|방정식|이차방정식|이차함수|급수|수열|극한)(?=[이가의]))[이가을를의과와] /,
          );
      }
  });

  // 식이 \\text 하나뿐이면 지면은 글 문항으로 보고 지시문보다 앞에 찍는다.
  it("식 줄이 지시문보다 앞에 찍히지 않는다", () => {
    for (const definition of HIGH_DEFINITIONS)
      for (const index of sample(definition.domainSize, 60)) {
        const { prompt } = definition.problemAt(index);
        if (prompt.layout === "math" && prompt.instruction)
          expect(prompt.latex, definition.id).not.toBe(
            `\\text{${prompt.text}}`,
          );
      }
  });

  // 대문자만 있는 $A$ 와 붙여 쓴 AB 는 지면이 점 · 선분 이름으로 보고 바로 세운다.
  it("행렬 이름은 도형 이름으로 읽히지 않게 적는다", () => {
    for (const definition of HIGH_DEFINITIONS.filter(
      (d) => d.curriculum!.unit === "행렬",
    ))
      for (const index of sample(definition.domainSize, 200)) {
        const { prompt } = definition.problemAt(index);
        expect(prompt.instruction).not.toMatch(/\$[A-Z]+\$/);
        if (prompt.layout === "math")
          expect(prompt.latex).not.toMatch(/[A-Z]{2}/);
      }
  });

  it("고르는 목록은 유형이 있는 학년 · 과목과 같다", () => {
    expect(new Set(ARITHMETIC_OPEN_GRADES)).toEqual(
      new Set(listArithmeticV2Types().map((t) => t.grade)),
    );
  });

  it("초중등 뒤에 과목 · 단원 차례로 놓인다", () => {
    const sorted = sortArithmeticCatalog(listArithmeticV2Types());
    const ranks = sorted.map((t) => ARITHMETIC_GRADES.indexOf(t.grade));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    const units = (grade: string) => [
      ...new Set(
        sorted.filter((t) => t.grade === grade).map((t) => t.curriculum.unit),
      ),
    ];
    expect(units("공통수학1")).toEqual([
      "다항식의 연산",
      "항등식과 나머지정리",
      "인수분해",
      "복소수",
      "이차방정식",
      "이차방정식과 이차함수",
      "여러 가지 방정식",
      "여러 가지 부등식",
      "순열과 조합",
      "행렬",
    ]);
    expect(units("대수")).toEqual([
      "지수",
      "로그",
      "지수함수와 로그함수",
      "지수방정식과 지수부등식",
      "로그방정식과 로그부등식",
      "삼각함수",
      "삼각함수의 그래프",
      "사인법칙과 코사인법칙",
      "등차수열과 등비수열",
      "수열의 합",
      "수열의 귀납적 정의",
    ]);
    expect(units("미적분1")).toEqual([
      "함수의 극한",
      "함수의 연속",
      "미분계수와 도함수",
      "접선의 방정식과 평균값 정리",
      "함수의 증가와 감소, 극대와 극소",
      "방정식과 부등식에의 활용",
      "속도와 가속도",
      "부정적분",
      "정적분",
      "정적분의 활용",
    ]);
    expect(units("공통수학2")).toEqual([
      "평면좌표",
      "직선의 방정식",
      "원의 방정식",
      "도형의 이동",
      "집합",
      "집합의 연산",
      "명제와 조건",
      "절대부등식",
      "함수",
      "합성함수와 역함수",
      "유리식과 유리함수",
      "무리식과 무리함수",
    ]);
    expect(units("확률과 통계")).toEqual([
      "중복순열",
      "같은 것이 있는 순열",
      "중복조합",
      "이항정리",
      "이항계수의 성질",
      "시행과 사건",
      "확률의 뜻",
      "확률의 덧셈정리와 여사건의 확률",
      "조건부확률",
      "확률의 곱셈정리",
      "사건의 독립과 종속",
      "독립시행의 확률",
      "확률변수와 확률분포",
      "이산확률변수",
      "연속확률변수",
      "이항분포",
      "정규분포",
      "모평균과 표본평균",
      "모평균의 추정",
      "모비율의 추정",
    ]);
    expect(units("기하")).toEqual([
      "포물선",
      "타원",
      "쌍곡선",
      "이차곡선과 직선",
      "공간도형과 정사영",
      "공간좌표",
      "구의 방정식",
      "벡터의 연산",
      "벡터의 성분",
      "벡터의 내적",
      "직선과 평면의 방정식",
    ]);
    expect(units("미적분2")).toEqual([
      "수열의 극한",
      "급수",
      "지수함수와 로그함수의 미분",
      "삼각함수의 덧셈정리",
      "삼각함수의 미분",
      "여러 가지 미분법",
      "접선의 방정식",
      "함수의 극대와 극소",
      "방정식과 부등식에의 활용",
      "속도와 가속도",
      "여러 가지 적분법",
      "정적분",
      "정적분의 활용",
    ]);
  });

  it.each(HIGH_DEFINITIONS.map((d) => [d.id, d] as const))(
    "%s — 검산 · 계약 · 중복 없음 · 조판",
    (_id, definition) => {
      const seen = new Set<string>();
      for (const index of sample(definition.domainSize, 1500)) {
        const candidate = definition.problemAt(index);
        expect(definition.verify(candidate)).toBe(true);
        // 빠진 값은 검산을 지나친다 — 집합의 원소 자리가 비어 나간 적이 있다.
        for (const text of [
          candidate.prompt.instruction,
          candidate.prompt.layout === "math" ? candidate.prompt.text : "",
          candidate.answer.text,
        ])
          expect(text).not.toMatch(
            /undefined|NaN|null|Infinity|,\s*,|[{(]\s*,|,\s*[})]/,
          );
        expect(arithmeticV2CandidateSchema.safeParse(candidate).success).toBe(
          true,
        );
        const identity = arithmeticV2PromptIdentity(candidate.prompt);
        expect(seen.has(identity)).toBe(false);
        seen.add(identity);
      }
      for (const index of sample(definition.domainSize, 40)) {
        const candidate = definition.problemAt(index);
        for (const latex of [
          candidate.prompt.layout === "math" ? candidate.prompt.latex : "",
          candidate.answer.latex,
        ])
          expect(() =>
            katex.renderToString(latex, { throwOnError: true }),
          ).not.toThrow();
      }
    },
  );

  it.each(HIGH_DEFINITIONS.map((d) => [d.id, d] as const))(
    "%s — 고친 답 · 다른 문항의 답 · 고친 발문은 거절한다",
    (_id, definition) => {
      const indexes = sample(definition.domainSize, 25);
      for (const index of indexes) {
        const candidate = definition.problemAt(index);
        for (const wrong of tampered(candidate))
          expect(definition.verify(wrong)).toBe(false);
        for (const other of indexes) {
          const { answer } = definition.problemAt(other);
          if (answer.latex !== candidate.answer.latex)
            expect(definition.verify({ ...candidate, answer })).toBe(false);
        }
        if (candidate.prompt.layout === "math")
          expect(
            definition.verify({
              ...candidate,
              prompt: {
                ...candidate.prompt,
                latex: `${candidate.prompt.latex}+1`,
              },
            }),
          ).toBe(false);
      }
      for (const bad of [-1, 0.5, definition.domainSize])
        expect(() => definition.problemAt(bad)).toThrow(RangeError);
    },
  );

  // 한 회차는 200문항까지다.
  it.each([...new Set(HIGH_DEFINITIONS.map((d) => d.curriculum!.unit))])(
    "%s — 저장본을 다시 열어도 같고, 지면 글이 모두 조판된다",
    (unit) => {
      const definitions = HIGH_DEFINITIONS.filter(
        (d) => d.curriculum!.unit === unit,
      );
      const sheet = buildArithmeticV2Sheet({
        engineVersion: ARITHMETIC_V2_ENGINE_VERSION,
        catalogVersion: ARITHMETIC_V2_CATALOG_VERSION,
        seed: "high-arithmetic",
        rounds: [
          {
            allocations: definitions.map((d) => ({
              typeId: d.id,
              count: 5,
            })),
          },
        ],
      });
      expect(
        reopenArithmeticV2Sheet(JSON.parse(JSON.stringify(sheet))),
      ).toEqual(sheet);
      const problems = arithmeticToStudioProblems(sheet);
      expect(problems).toHaveLength(definitions.length * 5);
      for (const problem of problems) {
        expect(problem.grade).toBe(
          definitions.find((d) => d.id === problem.arithmetic?.groupKey)?.grade,
        );
        for (const part of tokenizeMath(
          `${problem.content}\n${problem.answer}`,
        ))
          if (part.type !== "text")
            expect(() =>
              katex.renderToString(part.value, {
                throwOnError: true,
                strict: "ignore",
              }),
            ).not.toThrow();
      }
    },
  );
});
