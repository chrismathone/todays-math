import { defaultBindingSettings } from "@/contracts/textbookBinding.contract";
import type { TextbookConfig } from "@/contracts/textbookExchange.contract";
import { academyConfigEntry, type TextbookAcademy } from "./academy";
import {
  bindingBackCoverHtml,
  bindingFrontCoverHtml,
  bindingSpineHtml,
  type BindingCoverFields,
} from "./binding/spread";
import { A4, type TextbookPage } from "./layout/paginate";
import { renderPageHtml, type RenderResources } from "./render/html";
import type { RenderBlock, TextbookRenderModel } from "./render/model";

/**
 * 지점관리 «교재 표지» 탭의 견본 지면(2026-12-21 · Hi-fi H3 «자리 조각 — 실제 크기»).
 *
 * 교재 PDF 와 **같은 렌더 함수**로 견본 교재 한 권의 쪽을 그린다 — 앞표지 · 본문 쪽(머리말 · 꼬리말 ·
 * 기억해 쓰기 칸 워터마크) · 정답과 해설 표지 · 뒷표지 · 책등. 원고는 없다(이름이 박히는 자리를 보이는 것이 목적).
 * 화면은 이 글을 지면 CSS(`TEXTBOOK_CSS` · `TEXTBOOK_BINDING_CSS`) 안에 그대로 싣는다.
 */
export const ACADEMY_SAMPLE_SPINE_MM = 10.5;

const SAMPLE = {
  title: "개념과 유형",
  displayCode: "M2-1·A",
  schoolLevel: "middle",
  grade: 2,
  semester: 1,
  volume: 1,
} as const;

const sampleResources = (
  editorialAssetUrl?: (name: string) => string,
): RenderResources => ({
  assetUrl: () => {
    throw new Error("견본 지면에는 원고 그림이 없습니다.");
  },
  qrDataUrl: () => "",
  ...(editorialAssetUrl ? { editorialAssetUrl } : {}),
});

function sampleConfig(academy: TextbookAcademy): TextbookConfig {
  return {
    bookId: "academy-sample",
    schoolLevel: SAMPLE.schoolLevel,
    grade: SAMPLE.grade,
    semester: SAMPLE.semester,
    volume: SAMPLE.volume,
    volumeCount: 2,
    displayCode: SAMPLE.displayCode,
    title: SAMPLE.title,
    curriculumVersion: "2022",
    mode: "integrated",
    pageBudget: { target: 260, tolerance: 8, strict: false },
    print: {
      paper: "A4",
      innerMarginMm: 18,
      outerMarginMm: 15,
      sectionStart: "even-left",
      coverMode: "separate",
      firstPhysicalPageIndex: 1,
    },
    videoPolicy: "optional",
    ...academyConfigEntry(academy),
  };
}

/** 기억해 쓰기 칸 — 문제은행 활동 «개념 백지»(워터마크가 찍히는 칸) 하나 */
const RECALL_BLOCK: RenderBlock = {
  id: "academy-sample-recall",
  sourceBlockId: "academy-sample-recall",
  unitKey: "u1",
  sectionKey: "s1",
  editorialStage: "concept",
  kind: "text",
  markdown: "뜻을 먼저 쓰고, 예를 하나 들어 판단한 까닭을 적는다.",
  semantic: {
    activity: "conceptBlankTest",
    node: {
      kind: "rows",
      groupKey: "bank-activity.v1.conceptBlankTest.1",
      rows: [
        {
          rowKey: "r1",
          label: "일차함수의 뜻",
          rawText: "일차함수의 뜻",
          textFormat: "bank-blank",
        },
      ],
    },
  },
};

function sampleModel(academy: TextbookAcademy): TextbookRenderModel {
  return {
    title: SAMPLE.title,
    editionId: "academy-sample",
    config: sampleConfig(academy),
    variant: "student",
    sections: [
      {
        unitKey: "u1",
        sectionKey: "s1",
        unitTitle: "1. 일차함수와 그래프",
        title: "일차함수의 뜻",
        templateKey: "auto-concept-blank",
        startPolicy: "even-left",
        editorialStage: "concept",
        blocks: [RECALL_BLOCK],
      },
    ],
    assets: [],
  };
}

/** 본문 쪽 — 짝수 쪽(왼쪽)이라 바깥 여백이 왼쪽이다(`renderPageHtml` 과 같은 셈) */
function bodyPage(model: TextbookRenderModel): TextbookPage {
  const { innerMarginMm, outerMarginMm } = model.config.print;
  return {
    physicalPageIndex: 12,
    printedPageLabel: "12",
    unitKey: "u1",
    sectionKey: "s1",
    unitTitle: "1. 일차함수와 그래프",
    sectionTitle: "일차함수의 뜻",
    kind: "content",
    editorialStage: "concept",
    blocks: [
      {
        blockId: RECALL_BLOCK.id,
        column: 1,
        xMm: outerMarginMm,
        yMm: A4.bodyTopMm,
        widthMm: A4.widthMm - innerMarginMm - outerMarginMm,
        heightMm: A4.bodyBottomMm - A4.bodyTopMm,
      },
    ],
  };
}

const coverFields = (academy: TextbookAcademy): BindingCoverFields => ({
  title: SAMPLE.title,
  displayCode: SAMPLE.displayCode,
  schoolLevel: SAMPLE.schoolLevel,
  grade: SAMPLE.grade,
  semester: SAMPLE.semester,
  volume: SAMPLE.volume,
  academy: academyConfigEntry(academy).academy,
});

export interface AcademySamplePages {
  /** 앞표지(학생용) — A4 */
  front: string;
  /** 본문 쪽 — A4 */
  body: string;
  /** 정답과 해설 표지 — A4 */
  solutions: string;
  /** 뒷표지(학생용 · 뒷표지 항목은 기본값) — A4 */
  back: string;
  /** 책등(띠 꼴 · 눕힌 글) — 폭 `ACADEMY_SAMPLE_SPINE_MM` × 297mm 에 재단 여백 */
  spine: string;
}

/** `editorialAssetUrl` — 표지 그림 주소(없으면 `/textbook/editorial/…`; 조판기 시험은 가로채기 출처를 준다) */
export function academySamplePages(
  academy: TextbookAcademy,
  editorialAssetUrl?: (name: string) => string,
): AcademySamplePages {
  const resources = sampleResources(editorialAssetUrl);
  const model = sampleModel(academy);
  const cover = coverFields(academy);
  const settings = defaultBindingSettings();
  return {
    front: bindingFrontCoverHtml(cover, "student", resources),
    body: renderPageHtml(bodyPage(model), model, resources),
    solutions: bindingFrontCoverHtml(cover, "solutions", resources),
    back: bindingBackCoverHtml({
      cover,
      edition: "student",
      back: settings.back,
    }),
    spine: bindingSpineHtml({
      cover,
      edition: "student",
      spineMm: ACADEMY_SAMPLE_SPINE_MM,
      style: settings.style,
      direction: settings.direction,
    }),
  };
}
