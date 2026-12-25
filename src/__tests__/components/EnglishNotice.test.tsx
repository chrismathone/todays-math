/**
 * 안내문 상자(원장님 2026-12-26 «테두리안의 박스라도 넣던가») — 시험지 지면 · 학생 «지문 풀이» · 외부지문 지면이 같은 부품으로 그린다.
 */
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EnglishPaper } from "@/components/english/print/EnglishPaper";
import {
  EnglishExtractHeads,
  EnglishExtractQuestion,
} from "@/components/english/print/EnglishExtractQuestion";
import { PassageCard } from "@/components/learn/english-reading/ReadingParts";
import { bankPassageView } from "@/lib/english/reading/projection";

const NOTICE = [
  "Lantern Camera Class",
  "Make a camera from an empty box!",
  "• When: Saturday, May 15",
  "• Place: Room 3",
  "• Fee: <u>$8</u> (cash only)",
  "Questions? Visit the front desk.",
].join("\n");
const PLAIN = "Lions stay away from fire. A boy set up <u>lights</u>.";
const FIELDS = {
  prompt:
    "Lantern Camera Class에 관한 다음 안내문의 내용과 일치하지 않는 것은?",
  points: null,
  given: "",
  passage: NOTICE,
  notes: ["*lantern 등불"],
  options: ["토요일에 열린다."],
  optionHeader: null,
  figure: null,
  warnings: [],
};
const question = (patch: Partial<typeof FIELDS>) =>
  render(
    <EnglishExtractQuestion
      content={{
        mode: "text",
        label: "1",
        question: { ...FIELDS, ...patch },
        heads: [],
      }}
    />,
  ).container;
const boxes = (dom: HTMLElement) =>
  dom.querySelectorAll<HTMLElement>("[data-english-notice]");

/** 어느 화면에서나 같은 꼴 */
function expectNotice(dom: HTMLElement) {
  const lines = [...dom.querySelectorAll<HTMLElement>("p[lang='en']")].filter(
    (p) =>
      NOTICE.replace(/<\/?u>/g, "")
        .split("\n")
        .includes(p.textContent!),
  );
  expect(lines).toHaveLength(6);
  const [title, intro, when] = lines;
  expect(title).toHaveTextContent("Lantern Camera Class");
  expect(title).toHaveStyle({ textAlign: "center", fontWeight: "700" });
  expect(intro!.querySelector("strong")).toBeNull();
  // 넘어간 줄은 글머리표 뒤로 들어간다
  expect(when).toHaveStyle({ paddingLeft: "1em", textIndent: "-1em" });
  expect(
    [...dom.querySelectorAll("strong")].map((one) => one.textContent),
  ).toEqual(expect.arrayContaining(["When:", "Place:", "Fee:"]));
  expect(
    [...dom.querySelectorAll("p[lang='en'] u")].map((one) => one.textContent),
  ).toEqual(["$8"]);
  expect(dom.textContent).not.toMatch(/<\/?u>/);
}

describe("안내문 상자", () => {
  it("시험지 지면 — 지문이 테두리 상자에 들고 낱말 뜻은 상자 밖이다", () => {
    const dom = question({});
    const [box] = boxes(dom);
    expect(box!.style.border).toContain("1px solid");
    expect(box!.closest("[data-english-extract-passage]")).not.toBeNull();
    expect(box).not.toHaveTextContent("등불");
    expectNotice(dom);
  });

  it("여러 문항이 같이 보는 안내문도 상자다", () => {
    const dom = render(
      <EnglishExtractHeads
        heads={[
          {
            key: "h",
            fields: {
              instruction: "[1~2] 다음 글을 읽고, 물음에 답하시오.",
              passage: NOTICE,
              notes: [],
              warnings: [],
            },
          },
        ]}
      />,
    ).container;
    expect(boxes(dom)).toHaveLength(1);
  });

  it("다른 글에는 상자가 서지 않고, 이미 상자인 «주어진 글»에 테두리를 겹치지 않는다", () => {
    expect(boxes(question({ passage: PLAIN }))).toHaveLength(0);
    expect(boxes(question({ passage: PLAIN, given: NOTICE }))).toHaveLength(0);
  });

  it("학생 «지문 풀이» — 같은 상자이고 글 끝의 낱말 뜻은 상자 밖이다", () => {
    const shown = bankPassageView({
      passage: `${NOTICE}\n\n* lantern: 등불`,
    });
    const dom = render(<PassageCard shown={shown} />).container;
    const [box] = boxes(dom);
    expect(box).not.toHaveTextContent("등불");
    expect(dom).toHaveTextContent("* lantern: 등불");
    expectNotice(dom);
    const plain = render(
      <PassageCard shown={bankPassageView({ passage: PLAIN })} />,
    ).container;
    expect(boxes(plain)).toHaveLength(0);
    expect(plain.querySelector("u")).toHaveTextContent("lights");
  });

  it("외부지문 지면 — 지문 칸이 이미 상자라 줄의 꼴만 따른다", () => {
    const dom = render(
      <EnglishPaper
        academyName="인재원"
        exam={{ school: "", grade: "고1", title: "" }}
        set={{ title: "안내문", passage: NOTICE, questions: [] }}
        view="student"
      />,
    ).container;
    expect(boxes(dom)).toHaveLength(0);
    expectNotice(dom);
  });
});
