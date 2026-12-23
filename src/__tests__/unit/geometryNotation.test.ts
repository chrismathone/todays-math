import { describe, it, expect } from "vitest";
import katex from "katex";
import {
  reviewGeometryText,
  repairPrintedGeometry,
} from "@/lib/math/geometryNotation";
import { preprocessMathText } from "@/lib/math/textPreprocess";
import { tokenizeMath } from "@/lib/math/segments";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
const raw = String.raw;
const segment = (s: string) => raw`\overline{\mathrm{${s}}}`;

describe("유형 생성과 편집 후 도형 표기", () => {
  it("닮음과 합동 조건의 약어는 점으로 읽지 않고, 같은 글자를 쓴 각·선분은 계속 검사한다", () => {
    for (const [abbr, term] of [
      ["SAS", "닮음"],
      ["ASA", "합동"],
      ["SSS", "닮음"],
      ["AA", "닮음"],
      ["RHS", "합동"],
      ["RHA", "합동"],
    ]) {
      const body = "$\\mathrm{" + abbr + "}$ " + term + "이 된다.";
      expect(reviewGeometryText(body, "ABCDE")).toEqual({
        text: body,
        edits: [],
        issues: [],
      });
    }
    for (const body of [
      "∠SAS",
      "선분 $\\mathrm{AA}$",
      "각 $\\mathrm{SAS}$ 닮음",
      "$\\mathrm{SAS}$의 길이",
      "$\\mathrm{FAQ}$ 닮음",
    ])
      expect(reviewGeometryText(body, "ABCDE").issues.length).toBeGreaterThan(
        0,
      );
  });
  it.each([
    "삼각형 ABC와 점 P에 대하여 $PA=28, PB=26, PC=30$이다.",
    "삼각형 $ABC$의 내부에 점 $P$가 있다. $PA=28$, $PB=26$, $PC=30$이다.",
    "선분 PA, PB, PC의 길이는 $PA=28, PB=26, PC=30$이다.",
  ])("지면에서 길이와 이름을 구분한다 · %s", (source) => {
    const once = reviewGeometryText(source);
    expect(once.issues).toEqual([]);
    expect(once.edits.length).toBeGreaterThan(0);
    expect(repairPrintedGeometry(once.text)).toBe(once.text);
    for (const output of [once.text, preprocessMathText(source)]) {
      for (const name of ["PA", "PB", "PC"])
        expect(output).toContain(segment(name) + "=");
      expect(output).not.toContain(raw`\overline{\mathrm{ABC}}`);
      for (const part of tokenizeMath(output))
        if (part.type !== "text")
          expect(() =>
            katex.renderToString(part.value, {
              throwOnError: true,
              strict: "error",
              trust: false,
            }),
          ).not.toThrow();
    }
  });
  it("직선·반직선·호·같은 길이의 선분·각·수선의 발을 구별한다", () => {
    const shown = preprocessMathText(
      raw`삼각형 $ABC$에서 $AB=AC$이다. 직선 AB와 CD, 반직선 EF, 호 $GH$, 각 $ABC$를 그리고 수선의 발을 $K$라 한다.`,
    );
    expect(shown).toContain(segment("AB") + "=" + segment("AC"));
    for (const name of ["AB", "CD"])
      expect(shown).toContain(raw`\overleftrightarrow{\mathrm{${name}}}`);
    expect(shown).toContain(raw`\overrightarrow{\mathrm{EF}}`);
    expect(shown).toContain(raw`\overset{\frown}{\mathrm{GH}}`);
    expect(shown).toContain(raw`\mathrm{ABC}`);
    expect(shown).toContain(raw`\mathrm{K}`);
  });
  it("해설에서 선분 기호를 한 번만 보완하고 프라임 기호는 보존한다", () => {
    const first = reviewGeometryText(
      raw`$PA=28, \mathrm{PB}=26, \overline{PC}=30$이고 $AA'=5$이다.`,
      "PABC",
    );
    expect(first.issues).toEqual([]);
    expect(first.edits.map((e) => e.role)).toEqual(Array(4).fill("segment"));
    expect(first.text).toContain(segment("AA'"));
    expect(reviewGeometryText(first.text, "PABC")).toEqual({
      text: first.text,
      edits: [],
      issues: [],
    });
  });
  it.each([
    raw`$\mathrm{AZ}=3$`,
    "선분 A의 길이",
    raw`직선 $\overline{AB}$`,
    "∠AB의 크기",
    "삼각형 ABA",
    "선분 AA",
    "점 AB에서",
  ])("잘못 등록한 기호나 점을 차단한다 · %s", (s) =>
    expect(reviewGeometryText(s, "ABC").issues.length).toBeGreaterThan(0),
  );
  it.each([
    raw`두 자리 수 $AB$와 순환소수 $0.\overline{36}$`,
    raw`삼각형 $ABC$의 넓이는 $XY=20$이다.`,
    raw`$\vec{AB}$와 $\overrightarrow{CD}$, $\widehat{EF}$`,
    "점수가 높은 학교는 ABC이다.",
    "한 봉지의 수를 $A$라 한다. $AB=6$이다.",
    "정수 $a,b$에 대하여 $ab=4$이다.",
  ])("대수와 숫자에 선분을 추가하지 않는다 · %s", (s) =>
    expect(repairPrintedGeometry(s)).not.toContain(raw`\overline{\mathrm`),
  );
});
describe("행렬 · 다항식의 곱은 도형 라벨이 아니다 (2026-12-23 고등 지면)", () => {
  const rubric = raw`$AB=x^2-x-2$이므로 $(AB)C=x^3+2x^2-5x-6$이다.
/ 부분: 1점 $AB$를 바르게 전개하였다.`;
  it("배점 «1점 $AB$» 를 점 이름으로 읽어 곱에 선분 막대를 씌우지 않는다", () => {
    expect(repairPrintedGeometry(rubric)).toBe(rubric);
    expect(preprocessMathText(rubric)).not.toContain(raw`\overline`);
  });
  it("«두 점 $A$, $B$» 는 여전히 점 이름이다", () => {
    expect(
      repairPrintedGeometry("두 점 $A$, $B$에 대하여 $AB=5$이다."),
    ).toContain(segment("AB"));
  });
  it("행렬과 다항식의 이름과 곱은 기울인다", () => {
    const shown = preprocessMathText(
      "두 행렬 $A$, $B$에 대하여 $AB-B$와 $A^2B$, $BA$를 구하시오.",
    );
    expect(shown).not.toContain(raw`\mathrm`);
    expect(shown).toContain("{A}{B}-B");
    expect(preprocessMathText("다항식 $A$, $B$의 곱 $AB$")).not.toContain(
      raw`\mathrm`,
    );
  });
  it("채점표의 네모칸 «□ 기준» 은 사각형 기호가 아니다", () => {
    expect(
      preprocessMathText("두 다항식의 곱이다.\n□ 기준 1 (2점): $AB=x^2$이다."),
    ).toContain("{A}{B}=x^2");
    expect(
      preprocessMathText("넓이를 다항식으로 쓴다. □$ABCD$의 넓이"),
    ).toContain(raw`\mathrm{ABCD}`);
  });
  it("도형을 함께 말하는 글은 그대로 정자다", () => {
    expect(
      preprocessMathText("삼각형 $ABC$의 넓이를 다항식으로 나타내시오."),
    ).toContain(raw`\mathrm{ABC}`);
  });
  it("이미 정자로 적은 확률·조합 기호와 명령은 건드리지 않는다", () => {
    expect(
      preprocessMathText(raw`행렬의 성분은 $\mathrm{P}(X)$이다.`),
    ).toContain(raw`\mathrm{P}(X)`);
  });
});
describe("로그의 밑 (2026-12-23 고등 지면)", () => {
  it("한글 수식이 남긴 얇은 간격이 밑을 log 에서 떼어 놓지 않는다", () => {
    expect(preprocessMathText(raw`$\log \,_{3}\,x$`)).toContain(raw`\log _{3}`);
  });
  it("밑이 없는 상용로그의 간격은 그대로 둔다", () => {
    expect(preprocessMathText(raw`$\log \,x$`)).toContain(raw`\log \,x`);
  });
});
describe("풀이 문장", () => {
  it.each([
    "다른 경우가 있을까요?",
    "1. 이제 양변에서 뺀다.",
    "(2) 범위를 좁힌다.",
    "① 이를 대입한다.",
    "제3단계 대상 확인",
    "Step 3 결과 확인",
  ])("문답이나 풀이 번호를 거부한다 · %s", (s) =>
    expect(() => checkSolutionProse([s])).toThrow(),
  );
  it("소수와 수식의 차수는 그대로 둔다", () =>
    expect(() =>
      checkSolutionProse(["1.5배가 되므로 $1.5a$이다.", "$(2)x=3$이다."]),
    ).not.toThrow());
});
