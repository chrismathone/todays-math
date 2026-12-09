// @vitest-environment node
/**
 * 영어 «문제 추출» 크롭 → 시험지 문항(`StudioProblem`) — ④ 양식 구성 · 출력(2026-12-08).
 *  - 글 모드: 영어 칸(`englishExtract`)만 싣는다. 영어 글은 `content` 에 넣지 않는다(수학 파서 · KaTeX 를 안 탄다).
 *  - 그림 모드: 본문 조각만의 한 장(`croppedImage`). 같이 쓰는 머리는 크롭에 없고(2026-12-08 «문항 크롭에서 빼고 한 번만»)
 *    두 모드 다 머리를 싣는다 — 읽은 머리는 글, 아니면 원본 머리 조각 그림.
 *  - 기본: 읽은 칸이 있으면 글, 도표 · 그림이 있는 문항(`figure != null`)은 그림. 원장님이 고른 것(`modeManual`)이 이긴다.
 *  - 지금 조각을 다 읽지 않았으면(③ 의 «unread» · «stale») 글을 고를 수 없고 그림으로 나간다 — 수학이 인식 전 크롭을
 *    원본 이미지로 내는 것과 같다(`studioProblem`).
 */
import { describe, expect, it } from "vitest";

import type {
  EnglishExtractGroupFields,
  EnglishExtractQuestionFields,
} from "@/contracts/englishExtract.contract";
import type {
  StudioCrop,
  StudioEnglishPart,
} from "@/components/unified/studioHelpers";
import { studioEnglishPartsSignature } from "@/components/unified/studioEnglishExtract";
import {
  englishExtractReadOf,
  studioEnglishCartState,
  studioEnglishExtractProblem,
  studioEnglishOutputMode,
  type StudioEnglishRead,
} from "@/components/unified/studioEnglishOutput";

const question = (
  patch: Partial<EnglishExtractQuestionFields> = {},
): EnglishExtractQuestionFields => ({
  prompt: "Which is NOT true about the event?",
  points: 2.7,
  given: "",
  passage: "Tickets cost $15 and $20. Students pay $5 less.",
  notes: [],
  options: ["one", "two", "three", "four", "five"],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...patch,
});
const group: EnglishExtractGroupFields = {
  instruction: "[3~4] 다음 글을 읽고, 물음에 답하시오.",
  passage: "A shared passage.",
  notes: ["*foothold 발판"],
  warnings: [],
};

function crop(patch: Partial<StudioCrop> = {}): StudioCrop {
  return {
    id: "english-q3",
    sourceId: "source-a",
    sourceLabel: "영진고.pdf",
    page: 1,
    rect: { x: 0.1, y: 0.2, width: 0.4, height: 0.3 },
    image: "data:image/png;base64,c3RpdGNoZWQ=",
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "고1",
    mode: "image",
    revision: 3,
    english: {
      key: '["source-a",1]#q3',
      label: "3",
      groupKeys: ['["source-a",1]#g34'],
      parts: [],
    },
    ...patch,
  };
}
const read = (patch: Partial<StudioEnglishRead> = {}): StudioEnglishRead => ({
  question: question(),
  heads: [{ key: '["source-a",1]#g34', fields: group }],
  ...patch,
});

describe("③ 읽은 칸 꺼내기 — 크롭의 `english.read` · 영어 작업의 `heads`", () => {
  const ownParts: StudioEnglishPart[] = [
    {
      key: "own-3",
      sourceId: "source-a",
      page: 1,
      rect: { x: 0.1, y: 0.4, width: 0.4, height: 0.2 },
      role: "own",
    },
  ];
  const headParts: StudioEnglishPart[] = [
    {
      key: '["source-a",1]#g34',
      sourceId: "source-a",
      page: 1,
      rect: { x: 0.1, y: 0.1, width: 0.4, height: 0.2 },
      role: "group",
      group: '["source-a",1]#g34',
    },
  ];
  const readCrop = (questionParts = ownParts) =>
    crop({
      english: {
        key: '["source-a",1]#q3',
        label: "3",
        groupKeys: ['["source-a",1]#g34'],
        parts: [...headParts, ...ownParts],
        read: {
          fields: question(),
          parts: studioEnglishPartsSignature(questionParts),
        },
      },
    });
  const heads = (parts = headParts) => ({
    '["source-a",1]#g34': {
      fields: group,
      parts: studioEnglishPartsSignature(parts),
    },
  });

  const source = studioEnglishPartsSignature(headParts);
  const pages = {
    '["source-a",1]': [
      {
        id: "g34",
        kind: "group" as const,
        label: "[3~4]",
        image: "data:image/png;base64,aGVhZA==",
      },
    ],
  } as unknown as Parameters<typeof englishExtractReadOf>[2];

  it("지금 조각을 다 읽었으면(③ 의 «read») 문항 칸 · 머리 칸을 꺼낸다", () => {
    expect(englishExtractReadOf(readCrop(), heads())).toEqual({
      question: question(),
      heads: [{ key: '["source-a",1]#g34', fields: group, source }],
    });
  });

  it("안 읽었거나 «다시 읽기 필요»면 문항 칸이 없다 — 머리는 늘 있고, 지금 조각을 읽은 머리만 글 칸이 있다", () => {
    const headOf = (fields: typeof group | null) => ({
      key: '["source-a",1]#g34',
      fields,
      source,
    });
    expect(englishExtractReadOf(readCrop(), undefined)).toEqual({
      question: null,
      heads: [headOf(null)],
    });
    // 본문 조각이 바뀌었다 — 머리는 그대로 읽은 것
    expect(englishExtractReadOf(readCrop([]), heads())).toEqual({
      question: null,
      heads: [headOf(group)],
    });
    // 머리 조각이 바뀌었다
    expect(englishExtractReadOf(readCrop(), heads([]))).toEqual({
      question: null,
      heads: [headOf(null)],
    });
    // 쪽 영역을 받으면 머리 그림도 — ② 의 머리 상자 그대로
    expect(englishExtractReadOf(readCrop(), undefined, pages).heads).toEqual([
      { ...headOf(null), images: ["data:image/png;base64,aGVhZA=="] },
    ]);
    // 조각이 없는 머리 열쇠는 머리가 아니다
    expect(englishExtractReadOf(crop(), heads())).toEqual({
      question: null,
      heads: [],
    });
    expect(englishExtractReadOf(crop({ english: undefined }), heads())).toEqual(
      { question: null, heads: [] },
    );
    expect(
      studioEnglishExtractProblem(
        readCrop([]),
        englishExtractReadOf(readCrop([]), heads()),
      ).englishExtract,
    ).toMatchObject({ mode: "image", question: null });
  });
});

describe("«반영 전» — 담은 판과 지금 내보낼 영어 칸이 다르면", () => {
  const picked = [studioEnglishExtractProblem(crop(), read())];
  it("판 번호가 같아도 영어 칸(머리 · 문항 · 방식)이 바뀌었으면 «반영 전»", () => {
    expect(studioEnglishCartState(crop(), read(), picked, [])).toBe("picked");
    expect(
      studioEnglishCartState(
        crop(),
        read({
          heads: [
            {
              key: '["source-a",1]#g34',
              fields: { ...group, passage: "Edited shared passage." },
            },
          ],
        }),
        picked,
        [],
      ),
    ).toBe("stale");
    expect(
      studioEnglishCartState(crop(), read({ question: null }), picked, []),
    ).toBe("stale");
  });

  it("안 담은 것 · 뺀 것 · 판이 바뀐 것은 수학 장부 그대로", () => {
    expect(studioEnglishCartState(crop(), read(), [], [])).toBe("pending");
    expect(
      studioEnglishCartState(
        crop(),
        read(),
        [],
        [{ problem: picked[0]!, index: 0 }],
      ),
    ).toBe("removed");
    expect(
      studioEnglishCartState(crop({ revision: 4 }), read(), picked, []),
    ).toBe("stale");
  });
});

describe("출력 방식 — 글 / 그림", () => {
  it("읽은 칸이 있으면 글, 도표 · 그림이 있으면 그림이 기본", () => {
    expect(studioEnglishOutputMode(crop(), read())).toEqual({
      mode: "text",
      canText: true,
    });
    expect(
      studioEnglishOutputMode(
        crop(),
        read({ question: question({ figure: "Survey results (bar graph)" }) }),
      ),
    ).toEqual({ mode: "image", canText: true });
  });

  it("원장님이 고른 것이 이긴다 — 도표 문항도 글을 고를 수 있다", () => {
    const figure = read({ question: question({ figure: "a chart" }) });
    expect(
      studioEnglishOutputMode(crop({ mode: "text", modeManual: true }), figure),
    ).toEqual({ mode: "text", canText: true });
    expect(
      studioEnglishOutputMode(
        crop({ mode: "image", modeManual: true }),
        read(),
      ),
    ).toEqual({ mode: "image", canText: true });
  });

  it("문항 칸이나 머리 칸이 없으면(③ 전) 글을 고를 수 없고 그림으로 나간다", () => {
    const manual = crop({ mode: "text", modeManual: true });
    expect(studioEnglishOutputMode(manual, read({ question: null }))).toEqual({
      mode: "image",
      canText: false,
    });
    expect(
      studioEnglishOutputMode(
        manual,
        read({ heads: [{ key: "g", fields: null }] }),
      ),
    ).toEqual({ mode: "image", canText: false });
  });
});

describe("크롭 → 시험지 문항", () => {
  it("글 모드 — 영어 칸만 싣고 영어 글은 content 에 넣지 않는다(수학 파서 · KaTeX 를 안 탄다)", () => {
    const problem = studioEnglishExtractProblem(crop(), read());
    expect(problem.englishExtract).toEqual({
      mode: "text",
      label: "3",
      question: question(),
      heads: [{ key: '["source-a",1]#g34', fields: group }],
    });
    expect(problem.content).toBe("");
    expect(problem.croppedImage).toBeUndefined();
    // 장부(«담음» · «반영 전»)는 수학과 같이 크롭 판 번호로 가른다
    expect(problem.id).toBe("english-q3");
    expect(problem.studioCrop?.revision).toBe(3);
    expect(problem.sourceLabel).toBe("영진고.pdf · 1쪽");
    expect(problem.figureUrls).toEqual([]);
  });

  it("그림 모드 — 본문 조각만의 한 장 · 문항 칸은 없고, 머리는 싣는다(읽었으면 글)", () => {
    const problem = studioEnglishExtractProblem(
      crop(),
      read({ question: question({ figure: "a chart" }) }),
    );
    expect(problem.croppedImage).toBe("data:image/png;base64,c3RpdGNoZWQ=");
    expect(problem.content).toBe("");
    expect(problem.englishExtract).toEqual({
      mode: "image",
      label: "3",
      question: null,
      heads: [{ key: '["source-a",1]#g34', fields: group }],
    });
  });

  it("읽지 않은 머리는 원본 머리 조각 그림 — 담은 판과는 그림 글자가 아니라 조각 지문으로 견준다", () => {
    const unreadHead = read({
      question: null,
      heads: [
        {
          key: '["source-a",1]#g34',
          fields: null,
          images: ["data:image/png;base64,aGVhZA=="],
          source: "sig-1",
        },
      ],
    });
    const problem = studioEnglishExtractProblem(crop(), unreadHead);
    expect(problem.englishExtract?.heads).toEqual([
      {
        key: '["source-a",1]#g34',
        fields: null,
        images: ["data:image/png;base64,aGVhZA=="],
        source: "sig-1",
      },
    ]);
    const picked = [problem];
    // 그림만 다시 잘라도(같은 조각) 같은 판
    const reCropped = read({
      question: null,
      heads: [
        { ...unreadHead.heads[0], images: ["data:image/png;base64,b3RoZXI="] },
      ],
    });
    expect(studioEnglishCartState(crop(), reCropped, picked, [])).toBe(
      "picked",
    );
    // 머리 조각이 바뀌었으면 «반영 전»
    const moved = read({
      question: null,
      heads: [{ ...unreadHead.heads[0], source: "sig-2" }],
    });
    expect(studioEnglishCartState(crop(), moved, picked, [])).toBe("stale");
  });

  it("크롭의 content 에 무엇이 남아 있어도 시험지 문항의 content 는 비어 있다", () => {
    const problem = studioEnglishExtractProblem(
      crop({ content: "Tickets cost $15", mode: "text", modeManual: true }),
      read({ question: null }),
    );
    expect(problem.content).toBe("");
    expect(problem.croppedImage).toBe("data:image/png;base64,c3RpdGNoZWQ=");
  });
});

/**
 * 도형(2026-12-08 — 수학 도형 경로를 영어 «문제 추출»에). 글 모드 문항은 ③ 에서 다시 그린 SVG 를 수학처럼 싣고, 아직 못 그린
 * 도형은 잘라 둔 원본 그림으로 싣는다(수학 `studioProblem` 의 `figureUrls` 와 같은 규칙). 그림 모드는 크롭 한 장에 이미 있다.
 */
describe("도형 — 글 모드 문항에 다시 그린 도표를 싣는다", () => {
  const svgUrl = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E";
  const withFigures = (patch: Partial<StudioCrop> = {}) =>
    crop({
      figures: [
        {
          id: "f1",
          part: "p#1",
          rect: { x: 0.1, y: 0.3, width: 0.3, height: 0.1 },
          image: svgUrl,
          svg: "<svg></svg>",
          originalImage: "data:image/png;base64,b3JpZw==",
        },
        {
          id: "f2",
          part: "p#1",
          rect: { x: 0.1, y: 0.42, width: 0.3, height: 0.05 },
          image: "data:image/png;base64,Y3V0",
        },
      ],
      ...patch,
    });
  const chart = read({ question: question({ figure: "Survey (bar graph)" }) });

  it("도표를 잘라 둔 문항은 도표 설명이 있어도 글이 기본 — 잘라 둔 도형이 없으면 지금처럼 그림", () => {
    expect(studioEnglishOutputMode(withFigures(), chart)).toEqual({
      mode: "text",
      canText: true,
    });
    expect(studioEnglishOutputMode(crop(), chart)).toEqual({
      mode: "image",
      canText: true,
    });
    expect(
      studioEnglishOutputMode(
        withFigures({ mode: "image", modeManual: true }),
        chart,
      ),
    ).toEqual({ mode: "image", canText: true });
  });

  it("글 모드면 도형 차례대로 — SVG 가 있으면 SVG, 없으면 잘라 둔 원본(수학 규칙) · 수학 칸(figureUrls)은 비운다", () => {
    const problem = studioEnglishExtractProblem(withFigures(), chart);
    expect(problem.englishExtract?.mode).toBe("text");
    expect(problem.englishExtract?.figures).toEqual([
      svgUrl,
      "data:image/png;base64,Y3V0",
    ]);
    expect(problem.figureUrls).toEqual([]);
    expect(problem.croppedImage).toBeUndefined();
  });

  it("그림 모드 · 도형 없는 문항은 칸을 두지 않는다 — 옛 담은 판과 같은 꼴", () => {
    expect(
      studioEnglishExtractProblem(
        withFigures({ mode: "image", modeManual: true }),
        chart,
      ).englishExtract,
    ).not.toHaveProperty("figures");
    expect(
      studioEnglishExtractProblem(crop(), read()).englishExtract,
    ).not.toHaveProperty("figures");
  });

  it("담은 뒤 도형을 다시 그리거나 고치면 판 번호가 같아도 «반영 전»", () => {
    const picked = [studioEnglishExtractProblem(withFigures(), chart)];
    expect(studioEnglishCartState(withFigures(), chart, picked, [])).toBe(
      "picked",
    );
    const redrawn = withFigures();
    redrawn.figures![1] = {
      ...redrawn.figures![1],
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20id%3D%222%22%3E",
      svg: '<svg id="2">',
    };
    expect(studioEnglishCartState(redrawn, chart, picked, [])).toBe("stale");
    const removed = withFigures();
    removed.figures = removed.figures!.slice(0, 1);
    expect(studioEnglishCartState(removed, chart, picked, [])).toBe("stale");
  });
});
