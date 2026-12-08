// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» — 쪽 인식 뒤 수학과 같은 두 확인(2026-12-08 원장님 «수학 «문제 추출»에만 있는 두 기능을 영어에도»).
 *  ⑴ 뒤집힌 쪽을 돌려 다시 인식해도 되나(`studioEnglishPageHasWork`) — 수학처럼 그 쪽에 이미 문항이 있으면 돌리지 않는다.
 *  ⑵ 글자층 대조 — 그 쪽 읽기가 다 끝났을 때 읽은 글을 모아(`studioEnglishPageReadText`) 수학 검사기로 견준다
 *     (`studioEnglishTextLayerWarning` — 영어 낱말도 센다). 판단은 여기 순수 함수에 있고 StudioView 는 배선만 한다.
 */
import { describe, expect, it } from "vitest";

import type { EnglishExtractQuestionFields } from "@/contracts/englishExtract.contract";
import type { StudioEnglishRegion } from "@/components/unified/studioEnglishExtract";
import {
  studioEnglishPageHasWork,
  studioEnglishPageReadText,
  studioEnglishTextLayerWarning,
} from "@/components/unified/studioEnglishPageCheck";
import type {
  StudioCrop,
  StudioEnglishPart,
} from "@/components/unified/studioHelpers";
import { studioPageKey } from "@/components/unified/studioPageOrder";

const P1 = studioPageKey({ sourceId: "s", page: 1 });
const P2 = studioPageKey({ sourceId: "s", page: 2 });
const rect = { x: 0.1, y: 0.1, width: 0.4, height: 0.2 };
const part = (
  key: string,
  page: number,
  role: "own" | "group" = "own",
  group?: string,
): StudioEnglishPart => ({
  key,
  sourceId: "s",
  page,
  rect,
  role,
  ...(group ? { group } : {}),
});
const fields = (
  more: Partial<EnglishExtractQuestionFields> = {},
): EnglishExtractQuestionFields => ({
  prompt: "",
  points: null,
  given: "",
  passage: "",
  notes: [],
  options: [],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...more,
});
function crop(
  id: string,
  parts: StudioEnglishPart[],
  read?: Partial<EnglishExtractQuestionFields>,
  key: string | undefined = parts[0]?.key,
): StudioCrop {
  return {
    id,
    sourceId: parts[0]?.sourceId ?? "s",
    sourceLabel: "영어.pdf",
    page: parts[0]?.page ?? 1,
    rect,
    image: "data:image/png;base64,AA==",
    content: "",
    answer: "",
    solution: "",
    grade: "고1",
    level: "secondary",
    mode: "image",
    english: {
      ...(key ? { key } : {}),
      label: id,
      groupKeys: [
        ...new Set(parts.flatMap((item) => (item.group ? [item.group] : []))),
      ],
      parts,
      ...(read ? { read: { fields: fields(read), parts: "sig" } } : {}),
    },
  };
}
const region = (
  id: string,
  more: Partial<StudioEnglishRegion> = {},
): StudioEnglishRegion => ({
  id,
  kind: "question",
  label: id,
  from: null,
  to: null,
  continues: false,
  box: { left: 100, top: 100, width: 300, height: 200 },
  lines: null,
  attachedLines: 0,
  image: "data:image/png;base64,AA==",
  ...more,
});

describe("studioEnglishPageHasWork — 뒤집힌 쪽을 돌려도 되나(수학 «그 쪽에 이번 인식이 만들지 않은 문항이 있으면 돌리지 않는다»)", () => {
  it("처음 인식하는 쪽(영역 · 문항이 없다)은 돌린다 — 빈 쪽으로 끝났던 쪽도", () => {
    expect(studioEnglishPageHasWork({}, [], P1)).toBe(false);
    expect(studioEnglishPageHasWork({ [P1]: [] }, [], P1)).toBe(false);
    // 다른 쪽의 영역 · 문항은 상관없다
    expect(
      studioEnglishPageHasWork(
        { [P2]: [region("a")] },
        [crop("2", [part(`${P2}#a`, 2)])],
        P1,
      ),
    ).toBe(false);
  });

  it("그 쪽에 영역이 있으면(고친 영역 · 고치지 않은 영역 모두) 돌리지 않는다 — 돌리면 좌표가 뒤집혀 읽은 칸 · 검수가 사라진다", () => {
    expect(
      studioEnglishPageHasWork(
        { [P1]: [region("a", { edited: true })] },
        [],
        P1,
      ),
    ).toBe(true);
    expect(studioEnglishPageHasWork({ [P1]: [region("a")] }, [], P1)).toBe(
      true,
    );
  });

  it("손으로 그린 문항 · 그 쪽으로 이어지는 문항이 있으면 돌리지 않는다", () => {
    const manual = crop("m", [part("m", 1)], undefined, "");
    expect(studioEnglishPageHasWork({}, [manual], P1)).toBe(true);
    const spanning = crop("7", [part(`${P2}#x`, 2), part(`${P1}#y`, 1)]);
    expect(studioEnglishPageHasWork({}, [spanning], P1)).toBe(true);
  });
});

describe("studioEnglishPageReadText — 그 쪽의 문항 · 머리 읽기가 다 끝났을 때만 읽은 글을 모은다", () => {
  const heads = {
    h: {
      fields: {
        instruction: "[3~4] 다음 글을 읽고 물음에 답하시오.",
        passage: "Shared passage about oceans.",
        notes: ["*tide 조수"],
        warnings: [],
      },
      parts: "sig",
    },
  };
  const three = crop(
    "3",
    [part(`${P1}#h`, 1, "group", "h"), part(`${P1}#3`, 1)],
    {
      prompt: "글의 주제로 가장 적절한 것은?",
      given: "Given sentence.",
      passage: "The <u>first</u> passage.",
      notes: ["*reef 암초"],
      options: ["alpha", "beta"],
      boxes: [{ label: "보기", text: "(a) boxed line" }],
      answerLines: ["➡ You _____."],
      figure: "Chart title",
    },
  );
  const four = crop(
    "4",
    [part(`${P1}#h`, 1, "group", "h"), part(`${P1}#4`, 1)],
    {
      prompt: "빈칸에 들어갈 말은?",
      passage: "Second passage.",
    },
  );

  it("발문 · 주어진 문장 · 지문 · 각주 · 보기 · 상자 · 답 줄 · 도표 설명과 머리(발문 줄 · 지문 · 각주)를 한 번씩 모은다 — 밑줄 표기는 걷는다", () => {
    const text = studioEnglishPageReadText(
      [three, four],
      heads,
      P1,
      () => false,
    )!;
    for (const piece of [
      "글의 주제로 가장 적절한 것은?",
      "Given sentence.",
      "The first passage.",
      "*reef 암초",
      "alpha",
      "beta",
      "(a) boxed line",
      "➡ You _____.",
      "Chart title",
      "빈칸에 들어갈 말은?",
      "Second passage.",
      "[3~4] 다음 글을 읽고 물음에 답하시오.",
      "Shared passage about oceans.",
      "*tide 조수",
    ])
      expect(text).toContain(piece);
    expect(text).not.toContain("<u>");
    // 머리는 두 문항이 같이 써도 한 번
    expect(text.split("Shared passage about oceans.").length).toBe(2);
  });

  it("아직 끝나지 않았으면 null — 문항 본문 · 머리를 안 읽었거나, 그 쪽 문항이 읽는 중이면", () => {
    const unread = crop("5", [part(`${P1}#5`, 1)]);
    expect(
      studioEnglishPageReadText([three, unread], heads, P1, () => false),
    ).toBeNull();
    expect(studioEnglishPageReadText([three], {}, P1, () => false)).toBeNull();
    expect(
      studioEnglishPageReadText([three, four], heads, P1, (id) => id === "4"),
    ).toBeNull();
  });

  it("그 쪽에 문항이 없으면 null — 다른 쪽의 안 읽은 문항은 기다리지 않는다", () => {
    expect(studioEnglishPageReadText([], heads, P1, () => false)).toBeNull();
    const other = crop("9", [part(`${P2}#9`, 2)]);
    expect(
      studioEnglishPageReadText([three, four, other], heads, P1, () => false),
    ).not.toBeNull();
  });

  it("앞 쪽에서 시작해 이 쪽으로 이어지는 문항은 이 쪽 글에 든다 — 머리만 이 쪽에 있는 문항은 머리만 기다린다", () => {
    const spanning = crop("7", [part(`${P2}#x`, 2), part(`${P1}#y`, 1)], {
      passage: "Continued passage.",
    });
    expect(
      studioEnglishPageReadText([spanning], heads, P1, () => false),
    ).toContain("Continued passage.");
    // 머리 조각만 이 쪽(본문은 다음 쪽) — 본문을 아직 안 읽어도 이 쪽 글은 머리로 선다
    const headOnly = crop("8", [
      part(`${P1}#h`, 1, "group", "h"),
      part(`${P2}#8`, 2),
    ]);
    expect(
      studioEnglishPageReadText([headOnly], heads, P1, () => false),
    ).toContain("Shared passage about oceans.");
  });
});

/*
 * 영어 쪽 글자층 — 머리글(학교 · 시험 이름)과 문항 둘. 읽은 글에는 머리글이 없다(쪽 인식이 영역으로 안 잡는다).
 * 지문은 PDF 글자층에서 대소문자 · 합자 · 줄 끝 하이픈이 읽은 글과 다르게 나온다.
 */
const PDF_PAGE = [
  "2024학년도 2학기 기말고사 1학년 영어 경명여자고등학교",
  "3. 다음 글의 주제로 가장 적절한 것은? [2.7점]",
  "Many coastal communities depend on healthy coral reefs for food and tourism. However, rising ocean temperatures cause widespread bleaching, which weakens entire ecosystems. Scientists now recommend protected marine areas where ﬁshing is limited and visitors follow strict environ-",
  "mental guidelines.",
  "*bleaching 산호의 백화 현상",
  "① benefits of tourism ② threats to coral reefs ③ history of fishing ④ ocean currents ⑤ marine animals",
  "4. 다음 빈칸에 들어갈 말로 가장 적절한 것을 고르시오. [3.1점]",
  "Libraries have changed dramatically during the past decade. Instead of quiet rooms filled with printed books, modern libraries offer digital workshops, community meetings, and creative studios where teenagers experiment with recording equipment. Librarians describe themselves as guides rather than guardians.",
  "① silence ② flexibility ③ tradition ④ isolation ⑤ uniformity",
].join(" ");
const READ_3 = fields({
  prompt: "다음 글의 주제로 가장 적절한 것은?",
  passage:
    "Many coastal communities depend on healthy coral reefs for food and tourism. However, rising ocean temperatures cause widespread bleaching, which weakens entire ecosystems. Scientists now recommend protected marine areas where fishing is limited and visitors follow strict environmental guidelines.",
  notes: ["*bleaching 산호의 백화 현상"],
  options: [
    "benefits of tourism",
    "threats to coral reefs",
    "history of fishing",
    "ocean currents",
    "marine animals",
  ],
});
const READ_4 = fields({
  prompt: "다음 빈칸에 들어갈 말로 가장 적절한 것을 고르시오.",
  passage:
    "Libraries have changed dramatically during the past decade. Instead of quiet rooms filled with printed books, modern libraries offer digital workshops, community meetings, and creative studios where teenagers experiment with recording equipment. Librarians describe themselves as guides rather than guardians.",
  options: ["silence", "flexibility", "tradition", "isolation", "uniformity"],
});
const pageText = (
  read3: EnglishExtractQuestionFields,
  read4: EnglishExtractQuestionFields,
) =>
  studioEnglishPageReadText(
    [
      crop("3", [part(`${P1}#3`, 1)], read3),
      crop("4", [part(`${P1}#4`, 1)], read4),
    ],
    {},
    P1,
    () => false,
  )!;

describe("studioEnglishTextLayerWarning — 수학 검사기를 영어 낱말까지 세어 부른다", () => {
  it("다 읽었으면 경고하지 않는다 — 머리글 · 번호 · 배점 · 합자 · 줄 끝 하이픈은 걸리지 않는다", () => {
    expect(
      studioEnglishTextLayerWarning(pageText(READ_3, READ_4), PDF_PAGE),
    ).toBeNull();
  });

  it("한 문항의 지문 · 보기가 통째로 빠지면 경고한다 — 빠진 낱말에 그 지문의 낱말이 선다(수학과 같은 문구)", () => {
    const warning = studioEnglishTextLayerWarning(
      pageText(READ_3, fields({ prompt: READ_4.prompt })),
      PDF_PAGE,
    )!;
    expect(warning.rule).toBe("text-layer-mismatch");
    expect(warning.summary).toMatch(
      /^PDF 원문 낱말 중 \d+%만 인식 결과에 있음 \(자른 영역 밖 머리글·문제 포함\)$/,
    );
    expect(warning.missingSample).toContain("librarians");
    expect(warning.missingSample).not.toContain("coastal");
  });

  it("🔴 근거 — 수학 셈(한글 낱말 · 세 자리 수)만으로는 같은 쪽의 지문 누락을 못 본다", async () => {
    const { validateOcrAgainstTextLayer } =
      await import("@/lib/mathgen/textLayerValidator");
    expect(
      validateOcrAgainstTextLayer(
        pageText(READ_3, fields({ prompt: READ_4.prompt })),
        PDF_PAGE,
      ),
    ).toBeNull();
  });

  it("글자층이 없는 쪽(스캔)은 견주지 않는다", () => {
    expect(
      studioEnglishTextLayerWarning(pageText(READ_3, READ_4), ""),
    ).toBeNull();
  });
});
