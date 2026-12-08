// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ④ 지면의 순수 함수(2026-12-08 원장님 «수학과 동일한 프로그래스»).
 *  - 같이 쓰는 머리는 지면에서 같은 머리가 잇달아 붙은 문항 묶음마다 **한 번** — 그 첫 문항 앞에.
 *  - 발문 줄의 [3~4] 범위는 **지면의 새 번호**로 고쳐 쓴다. 떨어진 묶음은 묶음마다 다시.
 *  - 그림 모드 문항도 같다 — 문항 크롭에는 머리가 없다(원장님 2026-12-08 «문항 크롭에서 빼고 한 번만»).
 *    머리가 그림(읽지 않음)이면 범위를 고치지 않는다. 머리가 없는 문항은 묶음을 끊는다.
 *  - `<u>…</u>` 만 밑줄 구간으로 가른다. 다른 꺾쇠(`<script>`)는 글자다.
 */
import { describe, expect, it } from "vitest";

import type { EnglishExtractGroupFields } from "@/contracts/englishExtract.contract";
import {
  englishExtractGivenAfterPassage,
  englishExtractOptionTable,
  englishExtractRange,
  planEnglishExtractHeads,
  renumberEnglishExtractInstruction,
  type EnglishExtractSheetHead,
  type EnglishExtractSheetItem,
} from "@/lib/english/extract/sheet";
// 문단 가르기는 오늘 영어 지면의 것을 그대로 쓴다
import { splitPassageParagraphs } from "@/components/english/print/englishPaperLayout";

const group = (
  instruction: string,
  passage = "",
): EnglishExtractGroupFields => ({
  instruction,
  passage,
  notes: [],
  warnings: [],
});
const head = (key: string, instruction: string): EnglishExtractSheetHead => ({
  key,
  fields: group(instruction, `${key} passage`),
});
const H34 = head("g34", "[3~4] 다음 글을 읽고, 물음에 답하시오.");
const H58 = head(
  "g58",
  "[5~8] 주어진 글 다음에 이어질 글의 순서로 가장 적절한 것을 고르시오.",
);
/** 지면 차례의 문항 — 글 · 그림 모드가 머리를 정하는 데는 같다(크롭에 머리가 없다) */
const text = (
  ...heads: EnglishExtractSheetHead[]
): EnglishExtractSheetItem => ({
  heads,
});
const image = text;
/** 그릴 머리를 «열쇠 · 발문 줄»로 — 보기 쉽게 */
const drawn = (plan: EnglishExtractSheetHead[][]) =>
  plan.map((heads) =>
    heads.map((h) => `${h.key} ${h.fields?.instruction ?? "(그림)"}`),
  );

describe("지면 번호 범위", () => {
  it("둘 이상이면 «[5~6]», 하나면 «[5]»", () => {
    expect(englishExtractRange(5, 6)).toBe("[5~6]");
    expect(englishExtractRange(5, 5)).toBe("[5]");
  });

  it("발문 줄 첫 범위만 지면 번호로 바꾼다 — 띄어 쓴 범위 · 서술형 범위 · 다른 물결표도", () => {
    expect(
      renumberEnglishExtractInstruction(
        "[3~4] 다음 글을 읽고, 물음에 답하시오.",
        5,
        6,
      ),
    ).toBe("[5~6] 다음 글을 읽고, 물음에 답하시오.");
    expect(renumberEnglishExtractInstruction("[ 20 ∼ 21 ] 다음 글", 1, 2)).toBe(
      "[1~2] 다음 글",
    );
    expect(
      renumberEnglishExtractInstruction(
        "[서술형 1~2] 빈칸을 채우시오.",
        25,
        26,
      ),
    ).toBe("[25~26] 빈칸을 채우시오.");
    expect(
      renumberEnglishExtractInstruction("[3-4] 글을 읽고 [3~4]번에", 7, 7),
    ).toBe("[7] 글을 읽고 [3~4]번에");
  });

  it("범위가 인쇄되지 않은 ※ 안내 줄은 그대로 둔다 — 없는 번호를 지어 넣지 않는다", () => {
    const notice =
      "※ 다음 글을 읽고 글의 흐름에 적절하도록 빈칸을 영어단어로 완성하시오.";
    expect(renumberEnglishExtractInstruction(notice, 25, 29)).toBe(notice);
    // 밑줄 표기는 그대로 남는다
    expect(
      renumberEnglishExtractInstruction(
        "[11~12] 쓰임이 적절하지 <u>않은</u> 것은?",
        3,
        4,
      ),
    ).toBe("[3~4] 쓰임이 적절하지 <u>않은</u> 것은?");
  });
});

describe("같이 쓰는 머리 — 묶음마다 한 번", () => {
  it("3 · 4번이 잇달아 있으면 머리는 첫 문항 앞에 한 번, 범위는 지면 번호", () => {
    expect(drawn(planEnglishExtractHeads([text(H34), text(H34)]))).toEqual([
      ["g34 [1~2] 다음 글을 읽고, 물음에 답하시오."],
      [],
    ]);
    // 앞에 다른 문항이 있으면 번호가 밀린다
    expect(
      drawn(planEnglishExtractHeads([text(), text(), text(H34), text(H34)])),
    ).toEqual([[], [], ["g34 [3~4] 다음 글을 읽고, 물음에 답하시오."], []]);
  });

  it("떨어져 있으면 묶음마다 다시 그린다 — 범위는 그 묶음만", () => {
    expect(
      drawn(planEnglishExtractHeads([text(H34), text(), text(H34)])),
    ).toEqual([
      ["g34 [1] 다음 글을 읽고, 물음에 답하시오."],
      [],
      ["g34 [3] 다음 글을 읽고, 물음에 답하시오."],
    ]);
  });

  it("다른 머리로 바뀌면 새 머리를 그린다 · 머리가 둘이면 둘 다 차례대로", () => {
    const notice = head("notice", "※ 서술형 답은 답안지에 쓰시오.");
    expect(
      drawn(
        planEnglishExtractHeads([
          text(H34),
          text(H58),
          text(H58),
          text(notice, H34),
          text(notice),
        ]),
      ),
    ).toEqual([
      ["g34 [1] 다음 글을 읽고, 물음에 답하시오."],
      [
        "g58 [2~3] 주어진 글 다음에 이어질 글의 순서로 가장 적절한 것을 고르시오.",
      ],
      [],
      [
        "notice ※ 서술형 답은 답안지에 쓰시오.",
        "g34 [4] 다음 글을 읽고, 물음에 답하시오.",
      ],
      [],
    ]);
  });

  it("그림 모드 문항도 묶음에 든다 — 크롭에 머리가 없어 묶음 위에 한 번만 그린다(2026-12-08)", () => {
    expect(
      drawn(planEnglishExtractHeads([image(H34), text(H34), text(H34)])),
    ).toEqual([["g34 [1~3] 다음 글을 읽고, 물음에 답하시오."], [], []]);
    expect(
      drawn(planEnglishExtractHeads([text(H34), image(H34), text(H34)])),
    ).toEqual([["g34 [1~3] 다음 글을 읽고, 물음에 답하시오."], [], []]);
    // 머리 없는 문항(수학 문항 · 머리 없는 영어 문항)은 묶음을 끊는다
    expect(
      drawn(planEnglishExtractHeads([text(H34), text(), image(H34)])),
    ).toEqual([
      ["g34 [1] 다음 글을 읽고, 물음에 답하시오."],
      [],
      ["g34 [3] 다음 글을 읽고, 물음에 답하시오."],
    ]);
  });

  it("읽지 않은 머리(그림)는 범위를 고치지 않고 그대로 한 번 — 그림 · 지문이 그대로 실린다", () => {
    const pictured = {
      key: "g34",
      fields: null,
      images: ["data:image/png;base64,aGVhZA=="],
    };
    const plan = planEnglishExtractHeads([
      { heads: [pictured] },
      { heads: [pictured] },
    ]);
    expect(plan).toEqual([[pictured], []]);
  });

  it("머리의 지문 · 각주는 그대로 — 발문 줄만 고쳐 쓴다", () => {
    const [[first]] = planEnglishExtractHeads([text(H34), text(H34)]);
    expect(first.fields).toEqual({
      ...H34.fields,
      instruction: "[1~2] 다음 글을 읽고, 물음에 답하시오.",
    });
  });
});

describe("문단", () => {
  it("문단은 빈 줄로 가른다(오늘 영어 지면의 함수) — 대화의 줄바꿈 · 빈칸 · 괄호는 그대로", () => {
    expect(
      splitPassageParagraphs(
        "(A) First part.\n\n(B) Second part.\n   \n(C) Third _____ ( ① ).",
      ),
    ).toEqual([
      "(A) First part.",
      "(B) Second part.",
      "(C) Third _____ ( ① ).",
    ]);
    expect(splitPassageParagraphs("W: Hi.\nM: [Yes/No], $15.")).toEqual([
      "W: Hi.\nM: [Yes/No], $15.",
    ]);
  });

  it("표 보기 — 머리줄 (A)(B) 와 « … » 로 이은 칸", () => {
    expect(
      englishExtractOptionTable({
        optionHeader: ["(A)", "(B)"],
        options: ["rise … fall", "fall … rise"],
      }),
    ).toEqual({
      header: ["(A)", "(B)"],
      rows: [
        ["rise", "fall"],
        ["fall", "rise"],
      ],
    });
    // 칸 수가 머리줄과 안 맞으면 표로 그리지 않는다(보기 줄 그대로)
    expect(
      englishExtractOptionTable({
        optionHeader: ["(A)", "(B)"],
        options: ["rise … fall", "only one"],
      }),
    ).toBeNull();
    expect(
      englishExtractOptionTable({ optionHeader: null, options: ["a", "b"] }),
    ).toBeNull();
  });

  it("요약문 문항은 상자를 지문 뒤에 — 그 밖의 주어진 문장 · 글은 지문 앞", () => {
    expect(
      englishExtractGivenAfterPassage(
        "다음 글의 내용을 한 문장으로 요약하고자 한다.",
      ),
    ).toBe(true);
    expect(englishExtractGivenAfterPassage("")).toBe(false);
    expect(
      englishExtractGivenAfterPassage("주어진 문장이 들어가기에 적절한 곳은?"),
    ).toBe(false);
  });
});
