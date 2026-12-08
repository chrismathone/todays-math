/**
 * 오늘 영어 «문제 추출»의 도형(2026-12-08 원장님 «수학의 도형 엔진을 빌려오면 … 도표같은건 그려낼수 있을텐데» ·
 * «필요한건 당겨써야지. 따로 만들필요 전혀 없지»). 수학 작업실의 «내부 도형»을 영어 문항에도 둔다.
 *
 * 영어 문항은 단 · 쪽을 넘는 조각의 묶음이라, 도형은 «어느 조각 위»인지(`StudioFigure.part`)를 안다 — `rect` 는 그 조각이
 * 있는 쪽의 좌표다(수학 도형의 `rect` 가 크롭이 있는 쪽의 좌표인 것과 같다). 규칙은 수학을 따른다.
 *  - 쪽 인식이 찾은 도형(영역의 «씨앗» `figureSeeds`)은 묶기가 그 문항의 도형으로 옮긴다. 원장님이 지운 도형은 다시 묶어도
 *    되살리지 않는다(옮긴 씨앗을 `english.figureSeeds` 에 적는다).
 *  - 쪽을 다시 인식하면 그 조각의 «손대지 않은» 찾은 도형(다시 그리지 않은 것)만 새 결과로 바뀐다. 손으로 그린 도형 · 다시
 *    그린 도형은 지키고, 그 자리와 겹치는 새 도형은 버린다(수학 «고친 크롭은 지킨다» · 영역 병합과 같은 규칙).
 *  - 조각이 없어진 도형은 버린다(수학 — 문제 영역 밖의 도형은 버린다). 조각 상자를 줄이면 그 안으로 자르고, 자리가 바뀐
 *    도형은 다시 자르고 SVG 를 지운다(수학 `commitBox` 와 같다).
 */
import { describe, expect, it } from "vitest";

import {
  studioEnglishCrops,
  studioEnglishExam,
  studioEnglishMergePage,
  studioEnglishQuestions,
  type StudioEnglishRegion,
} from "@/components/unified/studioEnglishExtract";
import {
  studioEnglishClipFigures,
  studioEnglishCropFigures,
  studioEnglishFigurePart,
  studioEnglishPageFigures,
  studioEnglishPartAt,
} from "@/components/unified/studioEnglishFigures";
import { studioPageKey } from "@/components/unified/studioPageOrder";
import {
  studioFigureOwner,
  studioFigureProgressDetail,
  studioDeleteWarning,
  type StudioCrop,
  type StudioFigure,
  type StudioRect,
} from "@/components/unified/studioHelpers";
import { studioFailedFigureItems } from "@/components/unified/StudioFigureFailures";

const rect = (x: number, y: number, width: number, height: number) => ({
  x,
  y,
  width,
  height,
});
const PART_A = { key: "p#a", rect: rect(0.05, 0.1, 0.4, 0.5) };
const PART_B = { key: "p#b", rect: rect(0.55, 0.1, 0.4, 0.3) };
const seed = (id: string, at: StudioRect) => ({
  id,
  rect: at,
  image: `seed:${id}`,
});
const figure = (
  id: string,
  part: string,
  at: StudioRect,
  more: Partial<StudioFigure> = {},
): StudioFigure => ({ id, part, rect: at, image: `img:${id}`, ...more });

describe("묶기가 씨앗을 문항 도형으로", () => {
  it("새 문항은 본문 조각마다 씨앗을 차례대로 받는다 — 조각 열쇠 · 찾은 도형 표시를 단다", () => {
    const out = studioEnglishCropFigures(undefined, undefined, [
      { ...PART_A, seeds: [seed("s1", rect(0.1, 0.2, 0.2, 0.1))] },
      { ...PART_B, seeds: [seed("s2", rect(0.6, 0.2, 0.2, 0.1))] },
    ]);
    expect(out.figures).toEqual([
      {
        id: "s1",
        part: "p#a",
        rect: rect(0.1, 0.2, 0.2, 0.1),
        image: "seed:s1",
        detected: true,
      },
      {
        id: "s2",
        part: "p#b",
        rect: rect(0.6, 0.2, 0.2, 0.1),
        image: "seed:s2",
        detected: true,
      },
    ]);
    expect(out.taken).toEqual(["s1", "s2"]);
  });

  it("원장님이 지운 찾은 도형은 다시 묶어도 되살리지 않는다", () => {
    const out = studioEnglishCropFigures(
      [],
      ["s1"],
      [{ ...PART_A, seeds: [seed("s1", rect(0.1, 0.2, 0.2, 0.1))] }],
    );
    expect(out.figures).toEqual([]);
    expect(out.taken).toEqual(["s1"]);
  });

  it("다시 인식 — 손대지 않은 찾은 도형만 새 결과로 바뀌고, 손으로 그린 · 다시 그린 도형은 지키며 그 자리의 새 도형은 버린다", () => {
    const untouched = figure("old", "p#a", rect(0.1, 0.5, 0.2, 0.05), {
      detected: true,
    });
    const redrawn = figure("drawn", "p#a", rect(0.1, 0.2, 0.2, 0.1), {
      detected: true,
      svg: "<svg/>",
    });
    const manual = figure("mine", "p#a", rect(0.25, 0.35, 0.1, 0.1));
    const out = studioEnglishCropFigures(
      [untouched, redrawn, manual],
      ["old", "drawn"],
      [
        {
          ...PART_A,
          seeds: [
            // 다시 그린 도형 자리 — 버린다
            seed("n1", rect(0.11, 0.21, 0.19, 0.09)),
            // 새 자리 — 싣는다
            seed("n2", rect(0.1, 0.52, 0.2, 0.05)),
          ],
        },
      ],
    );
    expect(out.figures.map((item) => item.id)).toEqual(["drawn", "mine", "n2"]);
    // 지킨 도형은 같은 객체 — 묶기가 고친 것으로 세지 않는다
    expect(out.figures[0]).toBe(redrawn);
    expect(out.taken).toEqual(["n1", "n2"]);
  });

  it("조각이 없어진 도형 · 조각 밖으로 나간 도형은 버린다 — 조각 열쇠가 없는 도형은 그대로 둔다", () => {
    const gone = figure("gone", "p#zzz", rect(0.1, 0.2, 0.1, 0.1));
    const outside = figure("out", "p#a", rect(0.6, 0.8, 0.1, 0.1));
    const loose: StudioFigure = {
      id: "loose",
      rect: rect(0.1, 0.2, 0.1, 0.1),
      image: "x",
    };
    const out = studioEnglishCropFigures(
      [gone, outside, loose],
      [],
      [{ ...PART_A }],
    );
    expect(out.figures).toEqual([loose]);
  });
});

describe("영어 묶기(studioEnglishCrops)가 도형을 싣는다", () => {
  const live = [{ sourceId: "yj", page: 1 }];
  const pageKey = studioPageKey(live[0]);
  const region = (
    label: string,
    top: number,
    seeds?: StudioEnglishRegion["figureSeeds"],
  ): StudioEnglishRegion => ({
    kind: "question",
    label,
    from: null,
    to: null,
    continues: false,
    box: { left: 60, top, width: 420, height: 200 },
    lines: null,
    attachedLines: 0,
    id: `r${label}`,
    image: `region:${label}`,
    ...(seeds ? { figureSeeds: seeds } : {}),
  });
  const meta = () => ({
    name: "영진고.pdf",
    grade: "고1",
    level: "secondary" as const,
  });
  const derive = (previous: StudioCrop[], regions: StudioEnglishRegion[]) => {
    const pages = { [pageKey]: regions };
    return studioEnglishCrops(
      previous,
      studioEnglishQuestions(studioEnglishExam(live, pages), pages, []),
      meta,
    ).crops;
  };

  it("쪽 인식이 찾은 도형이 그 문항의 «내부 도형»으로 서고, 같은 씨앗으로 다시 묶으면 크롭이 그대로다", () => {
    const regions = [
      region("1", 100, [seed("s1", rect(0.1, 0.12, 0.2, 0.1))]),
      region("2", 400),
    ];
    const first = derive([], regions);
    expect(first[0].figures).toEqual([
      {
        id: "s1",
        part: `${pageKey}#r1`,
        rect: rect(0.1, 0.12, 0.2, 0.1),
        image: "seed:s1",
        detected: true,
      },
    ]);
    expect(first[0].english?.figureSeeds).toEqual(["s1"]);
    // 도형이 없는 문항은 칸을 두지 않는다 — 옛 저장본과 같은 꼴
    expect(first[1]).not.toHaveProperty("figures");
    expect(first[1].english).not.toHaveProperty("figureSeeds");
    expect(derive(first, regions)).toBe(first);
  });

  it("지운 도형은 다시 묶어도 그대로 지워져 있다 — 다시 인식한 새 도형은 들어오고, 바뀌면 검수가 풀린다", () => {
    const regions = [region("1", 100, [seed("s1", rect(0.1, 0.12, 0.2, 0.1))])];
    const first = derive([], regions);
    const deleted = first.map((crop) => ({
      ...crop,
      figures: [],
      reviewed: true,
      revision: 3,
    }));
    expect(derive(deleted, regions)).toBe(deleted);
    // 같은 자리를 다시 인식 — 영역은 열쇠를 잇고 씨앗은 새 id 다
    const again = studioEnglishMergePage(
      regions,
      [
        {
          ...region("1", 100, [seed("s9", rect(0.1, 0.13, 0.2, 0.1))]),
          id: undefined,
        },
      ],
      [],
    );
    const next = derive(deleted, again);
    expect(next[0].figures?.map((item) => item.id)).toEqual(["s9"]);
    expect(next[0]).toMatchObject({ reviewed: false, revision: 4 });
  });

  it("손으로 그린 문항은 묶기가 손대지 않는다 — 그 도형도 그대로", () => {
    const manual: StudioCrop = {
      ...derive([], [region("1", 100)])[0],
      id: "manual",
      english: {
        label: "",
        groupKeys: [],
        parts: [
          {
            key: "manual",
            sourceId: "yj",
            page: 1,
            rect: rect(0.1, 0.8, 0.3, 0.1),
            role: "own",
          },
        ],
      },
      figures: [figure("f", "manual", rect(0.12, 0.82, 0.1, 0.05))],
    };
    const out = derive([manual], [region("1", 100)]);
    expect(out.at(-1)).toBe(manual);
  });
});

describe("쪽 위 도형 상자 · 조각 찾기", () => {
  const crop: StudioCrop = {
    id: "c1",
    sourceId: "yj",
    sourceLabel: "영진고.pdf",
    page: 1,
    rect: PART_A.rect,
    image: "x",
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "고1",
    mode: "image",
    english: {
      key: "k",
      label: "6",
      groupKeys: ["g"],
      parts: [
        {
          key: "g#1",
          sourceId: "yj",
          page: 1,
          rect: rect(0.05, 0.02, 0.4, 0.05),
          role: "group",
        },
        { ...PART_A, sourceId: "yj", page: 1, role: "own" },
        { ...PART_B, key: "q#b", sourceId: "yj", page: 2, role: "own" },
      ],
    },
    figures: [
      figure("f1", "p#a", rect(0.1, 0.2, 0.2, 0.1)),
      figure("f2", "q#b", rect(0.6, 0.15, 0.2, 0.1)),
    ],
  };

  it("도형은 제 조각이 있는 쪽에만 서고, 상자의 울타리는 그 조각이다", () => {
    expect(
      studioEnglishPageFigures([crop], "yj", 2).map((item) => [
        item.figure.id,
        item.index,
        item.bounds,
      ]),
    ).toEqual([["f2", 1, PART_B.rect]]);
    expect(
      studioEnglishPageFigures([crop], "yj", 1).map((item) => item.figure.id),
    ).toEqual(["f1"]);
  });

  it("조각 열쇠가 없는 도형은 첫 본문 조각 위로 본다", () => {
    const loose = { ...crop.figures![0], part: undefined };
    expect(studioEnglishFigurePart(crop, loose)?.key).toBe("p#a");
  });

  it("도형 추가는 누른 자리의 본문 조각 안 — 머리 조각 · 다른 쪽 조각 · 문항 밖은 안 된다", () => {
    expect(studioEnglishPartAt(crop, "yj", 1, { x: 0.2, y: 0.3 })?.key).toBe(
      "p#a",
    );
    expect(studioEnglishPartAt(crop, "yj", 1, { x: 0.2, y: 0.04 })).toBe(
      undefined,
    );
    expect(studioEnglishPartAt(crop, "yj", 1, { x: 0.7, y: 0.2 })).toBe(
      undefined,
    );
    expect(studioEnglishPartAt(crop, "yj", 2, { x: 0.7, y: 0.2 })?.key).toBe(
      "q#b",
    );
    // 자리 없이 부르면(키보드로 영역 지정) 이 쪽의 첫 본문 조각
    expect(studioEnglishPartAt(crop, "yj", 2)?.key).toBe("q#b");
  });

  it("도형 이름은 인쇄된 번호 — «도형 6-1» · 이름 없는 문항은 목록 차례 · 진행 띠 · 실패 목록 · 지우기 확인이 같은 이름", () => {
    const unnamed: StudioCrop = {
      ...crop,
      id: "c2",
      english: { ...crop.english!, label: "" },
      figures: [
        figure("u1", "p#a", rect(0.1, 0.2, 0.2, 0.1), { svg: "<svg/>" }),
      ],
    };
    const crops = [crop, unnamed];
    expect(studioFigureOwner(crops, 0)).toBe("6");
    expect(studioFigureOwner(crops, 1)).toBe(2);
    expect(
      studioFigureProgressDetail(
        crops,
        [
          { cropId: "c1", figureId: "f2", state: "running" },
          { cropId: "c2", figureId: "u1", state: "running" },
        ],
        0,
      ),
    ).toBe("도형 6-2, 2-1 생성 중");
    expect(
      studioFailedFigureItems(crops, [{ cropId: "c1", figureId: "f1" }]).map(
        (item) => item.label,
      ),
    ).toEqual(["도형 6-1"]);
    expect(studioDeleteWarning(crops, "u1")).toBe(
      "도형 2-1은 SVG 생성이 끝났습니다. 삭제하면 생성 결과도 지워집니다. 삭제할까요?",
    );
  });
});

describe("조각 상자 · 도형 상자를 고치면(수학 commitBox 와 같은 규칙)", () => {
  // 쪽 1000×1000 픽셀 — 8px 미만은 버린다
  const size = (at: StudioRect) => ({
    width: Math.round(at.width * 1000),
    height: Math.round(at.height * 1000),
  });
  const cut = (at: StudioRect) => `cut:${at.x.toFixed(3)},${at.y.toFixed(3)}`;

  it("조각을 줄이면 그 조각의 도형을 안으로 자르고, 자리가 바뀐 도형은 다시 잘라 SVG 를 지운다 — 다른 조각의 도형은 그대로", () => {
    const inside = figure("in", "p#a", rect(0.1, 0.2, 0.1, 0.1), {
      svg: "<svg/>",
      originalImage: "orig",
    });
    const cropped = figure("half", "p#a", rect(0.1, 0.35, 0.1, 0.1), {
      svg: "<svg/>",
      originalImage: "orig",
      detected: true,
    });
    const tiny = figure("tiny", "p#a", rect(0.1, 0.398, 0.1, 0.05));
    const other = figure("b", "p#b", rect(0.6, 0.2, 0.1, 0.1));
    const out = studioEnglishClipFigures(
      [inside, cropped, tiny, other],
      "p#a",
      rect(0.05, 0.1, 0.4, 0.3),
      size,
      cut,
    );
    expect(out.map((item) => item.id)).toEqual(["in", "half", "b"]);
    expect(out[0]).toBe(inside);
    expect(out[1]).toEqual({
      id: "half",
      part: "p#a",
      rect: { x: 0.1, y: 0.35, width: 0.1, height: expect.closeTo(0.05, 10) },
      image: "cut:0.100,0.350",
      detected: true,
    });
    expect(out[2]).toBe(other);
  });

  it("도형 상자를 옮기면 그 도형만 다시 자르고 SVG 를 지운다 — 손댄 도형이 된다(다시 인식이 바꾸지 않는다)", () => {
    const moved = figure("m", "p#a", rect(0.1, 0.2, 0.1, 0.1), {
      svg: "<svg/>",
      detected: true,
    });
    const out = studioEnglishClipFigures(
      [moved],
      "p#a",
      PART_A.rect,
      size,
      cut,
      { id: "m", rect: rect(0.2, 0.3, 0.1, 0.1) },
    );
    expect(out).toEqual([
      {
        id: "m",
        part: "p#a",
        rect: rect(0.2, 0.3, 0.1, 0.1),
        image: "cut:0.200,0.300",
      },
    ]);
  });
});
