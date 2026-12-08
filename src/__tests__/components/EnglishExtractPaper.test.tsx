/**
 * 오늘 영어 «문제 추출» ④ — 수학 지면(여섯 템플릿)에 영어 추출 문항을 그린다(2026-12-08).
 * 지면 · 템플릿은 수학 그대로이고, 영어 문항은 컨텍스트로 받은 영어 렌더러만 그린다(영어 울타리).
 *  - 같이 쓰는 머리는 그 묶음의 첫 문항 **앞**(번호보다 위)에 한 번 — 범위는 지면 번호.
 *  - `<u>` 는 발문 · 지문 · 보기 · 머리 어디서나 글자 밑줄. `<script>` 는 글자.
 *  - 주어진 문장은 상자, 각주, 표 보기(머리줄 (A)(B)).
 *  - 배점은 수학처럼 발문 끝에 « [N점]»(2026-12-08 원장님 — 문제 추출 ④ 는 수학처럼 · D-148 «배점 없음»은 세트 지면의 것).
 *    «배점 숨기기»를 켜면 숨는다(`EnglishExtractQuestion.choiceLayout.test.tsx`). 영어 글은 수학 파서 · KaTeX 를 안 탄다(`$15` 가 수식이 아니다).
 *  - 그림 모드 문항은 본문 조각만의 `<img>` — 머리는 크롭에 없고 묶음 위에 한 번(원장님 2026-12-08 «문항 크롭에서 빼고
 *    한 번만»). 읽지 않은 머리는 원본 머리 그림.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "@/components/english/print/englishPrintRenderer";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import { TEMPLATE_COMPONENTS } from "@/components/unified/print/templateComponents";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintTemplate,
} from "@/components/unified/print/types";
import type { StudioProblem } from "@/components/unified/types";
import { englishExtractSample } from "../fixtures/englishExtractSheet";

const markup = (node: React.ReactElement) =>
  renderToStaticMarkup(
    <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
      {node}
    </EnglishPrintRendererProvider>,
  );

function sheet(template: PrintTemplate, problems: StudioProblem[]) {
  const Template = TEMPLATE_COMPONENTS[template];
  return markup(
    <Template
      page={1}
      totalPages={1}
      startingNumber={1}
      columns={1}
      meta={{ ...DEFAULT_PRINT_META, subject: "영어", title: "English" }}
      options={{ ...DEFAULT_PRINT_OPTIONS, template, hideScores: false }}
      problems={englishExtractSheetProblems(problems).map((problem) => ({
        id: problem.id,
        variant: { ...problem, topic: problem.section || problem.chapter },
      }))}
    />,
  );
}
const count = (html: string, text: string) => html.split(text).length - 1;

describe("영어 추출 문항 지면 — 여섯 템플릿 모두", () => {
  it.each(Object.keys(TEMPLATE_COMPONENTS) as PrintTemplate[])(
    "%s — 머리는 첫 문항 번호 위에 한 번, 밑줄 · 상자 · 각주 · 표 보기 · 그림",
    (template) => {
      const html = sheet(template, englishExtractSample());
      // 머리 — 지면 번호 [1~2] 로 한 번, 원래 범위 [3~4] 는 없다
      expect(count(html, "[1~2] 다음 글을 읽고, 물음에 답하시오.")).toBe(1);
      expect(html).not.toContain("[3~4]");
      expect(count(html, "Lions kept away from the farm")).toBe(1);
      const head = html.indexOf("data-english-extract-head");
      const firstNumber = html.indexOf("data-question-number");
      expect(head).toBeGreaterThan(-1);
      expect(head).toBeLessThan(firstNumber);
      // 각주
      expect(html).toContain("*torch 횃불");
      // 밑줄 — 머리 지문 · 발문 · 보기 어디서나 글자 밑줄, 꺾쇠 글자는 남지 않는다
      expect(html).toMatch(/<u [^>]*>would<\/u>/);
      expect(html).toMatch(/<u [^>]*>NOT<\/u>/);
      expect(html).toMatch(/<u [^>]*>moving<\/u>/);
      expect(html).not.toContain("&lt;u&gt;");
      // 다른 꺾쇠는 글자로
      expect(html).toContain("&lt;script&gt;");
      expect(html).not.toContain("<script>");
      // 주어진 문장 상자
      expect(html).toMatch(
        /data-english-extract-given[^>]*style="[^"]*border:1px solid/,
      );
      // 표 보기 — 머리줄 (A) (B) 와 칸
      expect(html).toMatch(/<th[^>]*>\(A\)<\/th><th[^>]*>\(B\)<\/th>/);
      expect(html).toContain(">rise<");
      // 빈칸 · 괄호 · 고르기 표기는 그대로
      expect(html).toContain("_____");
      expect(html).toContain("[were/was]");
      // 배점은 수학처럼 발문 끝에(배점 숨기기 꺼짐) — 2026-12-08 원장님 «문제 추출 ④ 에 배점을 수학처럼»
      expect(html).toContain("true according to the passage? [2.7점]");
      expect(html).toContain("가장 적절한 것은? [3.2점]");
      expect(count(html, "점]")).toBe(3);
      // 영어 글은 수학 파서를 안 탄다
      expect(html).toContain("$15");
      expect(html).not.toContain("katex");
      // 그림 모드 — 이어 붙인 한 장
      expect(html).toMatch(/<img [^>]*src="data:image\/svg\+xml;utf8,/);
    },
  );

  it("머리가 붙은 문항이 떨어져 있으면 묶음마다 다시 — 지면 번호로", () => {
    const [three, four, other] = englishExtractSample();
    const html = sheet("jeongtong", [three!, other!, four!]);
    expect(count(html, "[1] 다음 글을 읽고, 물음에 답하시오.")).toBe(1);
    expect(count(html, "[3] 다음 글을 읽고, 물음에 답하시오.")).toBe(1);
    expect(count(html, "Lions kept away from the farm")).toBe(2);
  });

  it("그림 모드 묶음도 머리는 위에 한 번 — 읽지 않은 머리는 원본 머리 그림(2026-12-08)", () => {
    const [three, four] = englishExtractSample();
    const pictured = {
      key: three!.englishExtract!.heads[0]!.key,
      fields: null,
      images: ["data:image/png;base64,SEVBRA=="],
      source: "sig",
    };
    const asImage = (problem: StudioProblem): StudioProblem => ({
      ...problem,
      croppedImage: "data:image/png;base64,Qk9EWQ==",
      englishExtract: {
        ...problem.englishExtract!,
        mode: "image",
        question: null,
        heads: [pictured],
      },
    });
    const html = sheet("jeongtong", [asImage(three!), asImage(four!)]);
    expect(count(html, "data-english-extract-head-image")).toBe(1);
    expect(count(html, "data:image/png;base64,SEVBRA==")).toBe(1);
    expect(count(html, "data:image/png;base64,Qk9EWQ==")).toBe(2);
    // 머리 그림이 첫 문항 번호보다 위
    expect(html.indexOf("data-english-extract-head-image")).toBeLessThan(
      html.indexOf("data-question-number"),
    );
  });

  it("문단 사이는 문단 둘 · 대화 줄바꿈은 그대로", () => {
    const html = sheet("jeongtong", englishExtractSample().slice(2, 3));
    expect(html).toMatch(/<p [^>]*><span>\(A\) The first paragraph/);
    expect(html).toMatch(/<p [^>]*><span>\(B\) W: Hi\.\nM: Hello\./);
  });
});
