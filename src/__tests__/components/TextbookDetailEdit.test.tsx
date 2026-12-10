/**
 * 교재 만들기 3단계 «세부 편집» (원장님 2026-12-10 — Wire B2 · Hi-fi H1 + 대사 줄 H4 색 띠 · 머리 제목).
 *
 * 흐름: 1 범위와 구성 → 2 구성 확인 → [초안 담기] → 3 세부 편집 → [PDF 만들기].
 * 세부 편집은 따로 떨어진 화면이 아니라 흐름의 3단계다 — 위 «고치는 구획» 한 줄(공용 고르기 창) + 원고 | 지면 두 칸.
 * 순서는 2단계에서만 정한다. «조판»이라는 낱말은 PDF 에만 쓴다.
 */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/lib/textbook/quickCreateClient", () => ({
  httpQuickCreateApi: {
    listUnits: vi.fn(async () => ({ units: [] })),
    create: vi.fn(),
  },
}));
// jsdom 에는 실제 배치가 없다 — 블록 높이만 주고 실제 쪽 나눔을 탄다(미리보기 모델 · 지면 그리기는 실물).
vi.mock("@/lib/textbook/render/browser", () => ({
  measureTextbookPreview: vi.fn(async (model: TextbookRenderModel) => {
    const measurements = model.sections.flatMap((section) =>
      section.blocks.map((block) => ({
        blockId: block.id,
        heightMm: block.kind === "heading" ? 10 : 140,
        widthMm: blockWidthMm(model.config, block),
      })),
    );
    return paginateTextbookSections(
      model.sections,
      measurements,
      model.config,
      {
        includeCover: model.config.print.coverMode === "included",
      },
    );
  }),
}));

import type { TextbookStudioApi } from "@/lib/textbook/client";
import type { QuickCreateApi } from "@/lib/textbook/quickCreateClient";
import type {
  QuickCreateCatalog,
  QuickCreateResult,
} from "@/contracts/textbookQuickCreate.contract";
import {
  textbookSemanticSchema,
  type TextbookSemantic,
} from "@/contracts/textbookSemantic.contract";
import type {
  BookSummary,
  EditionDetail,
  SectionDetail,
} from "@/components/textbook/model";
import type { TextbookRenderModel } from "@/lib/textbook/render/model";
import {
  blockWidthMm,
  paginateTextbookSections,
} from "@/lib/textbook/layout/paginate";
import { measureTextbookPreview } from "@/lib/textbook/render/browser";
import { DIALOGUE_CSS } from "@/lib/textbook/render/blocks/dialogueCss";
import { DIALOGUE_TONES } from "@/components/textbook/dialogueTones";
import {
  TEXTBOOK_THEME_PRESETS,
  themeBubbleEdge,
} from "@/contracts/textbookQuickCreateLayout.contract";
import productionNavigation from "@/__tests__/fixtures/textbookProductionNavigation.json";
import { installDialogPolyfill } from "@/__tests__/helpers/textbookContentPicker";
import { TextbookStudioView } from "@/components/textbook/TextbookStudioView";

installDialogPolyfill();

const EDITION_ID = "00000000-0000-4000-8000-000000000011";
const BOOK_ID = "00000000-0000-4000-8000-000000000010";

const baseSection = (overrides: Partial<SectionDetail>): SectionDetail => ({
  sectionId: "",
  editionId: EDITION_ID,
  unitKey: "",
  sectionKey: "",
  templateKey: "",
  title: "",
  parity: "continue",
  revision: 1,
  aggregateRevision: 1,
  status: "draft",
  parityMessage: null,
  blocks: [],
  answer: "",
  portraits: [],
  picks: [],
  items: [],
  concept: null,
  ...overrides,
});

const turn = (
  id: string,
  speakerId: string,
  speaker: "선생님" | "민서" | "지호",
  text: string,
  mirror = false,
) => ({
  id,
  speaker,
  speakerId,
  expression: "평온" as const,
  side: speaker === "선생님" ? ("왼쪽" as const) : ("오른쪽" as const),
  text,
  portraitAssetId: `portrait.${id}`,
  mirror,
});

/** 실제 자동 구성의 목차 · 소단원 이름(운영에서 받아 둔 차례) 위에, 고칠 원고 둘을 얹는다. */
function fixture(status: "draft" | "published" = "draft") {
  const sections: SectionDetail[] = productionNavigation.units.flatMap((unit) =>
    unit.sections.map((section) =>
      baseSection({
        sectionId: section.id,
        unitKey: unit.unitKey,
        sectionKey: section.sectionKey,
        templateKey: section.templateKey,
        title: section.title,
        parity: section.startPolicy as SectionDetail["parity"],
        blocks: section.blocks.map((block) => ({
          id: block.blockId,
          kind: "text" as const,
          text: block.markdown,
          semantic: block.semantic as TextbookSemantic,
        })),
      }),
    ),
  );
  // 첫 소단원 조각(«유리수와 소수 · 개념 대화»)은 실제 대화 — 선생님 · 학생 · 둘째 학생 · 판서
  const dialogue = sections.find(
    (row) => row.sectionId === productionNavigation.units[1]!.sections[1]!.id,
  )!;
  dialogue.blocks = [
    {
      id: "d1",
      kind: "dialogue",
      turns: [
        turn("t1", "tb-portrait-teacher-f1", "선생님", "오늘은 $x$ 를 봐요."),
      ],
    },
    {
      id: "d2",
      kind: "dialogue",
      turns: [turn("t2", "tb-portrait-student-f1", "민서", "네, 알겠어요.")],
    },
    {
      id: "d3",
      kind: "dialogue",
      turns: [
        turn("t3", "tb-portrait-student-m1", "지호", "저도 해 볼게요.", true),
      ],
    },
    {
      id: "d4",
      kind: "text",
      text: "부등식",
      semantic: textbookSemanticSchema.parse({
        activity: "dialogue",
        title: "부등식",
        node: { kind: "board", title: "부등식", tex: "x \\le 3" },
      }),
    },
  ];
  const units = productionNavigation.units.map((unit) => ({
    unitKey: unit.unitKey,
    title: unit.title,
    sections: sections
      .filter((section) => section.unitKey === unit.unitKey)
      .map((section) => ({
        sectionId: section.sectionId,
        title: section.title,
        status: section.status,
        parity: section.parity,
      })),
  }));
  const edition: EditionDetail = {
    editionId: EDITION_ID,
    bookId: BOOK_ID,
    title: "중2 1학기 수와 식",
    structureRevision: 1,
    aggregateRevision: 1,
    config: {
      paper: "A4",
      workLineMm: 7,
      answerPolicy: "never",
      volumeCode: "2-1-1",
      videoPolicy: "optional",
      studentSolutionPolicy: "never",
    },
    units,
    structureSource: {
      book: {
        id: BOOK_ID,
        ownerId: "00000000-0000-4000-8000-000000000012",
        ownerName: "원장",
        isOwner: true,
        title: "중2 1학기 수와 식",
        visibility: "private",
        sharedBranchId: null,
        archivedAt: null,
        createdAt: "2026-12-10T00:00:00.000Z",
        updatedAt: "2026-12-10T00:00:00.000Z",
        draftEditionId: EDITION_ID,
        latestPublishedEditionId: null,
      },
      edition: {
        editionId: EDITION_ID,
        label: "1",
        status,
        revision: 1,
        publishedAt: status === "published" ? "2026-12-10T00:00:00Z" : null,
        manifestHash: null,
      },
      structureRevision: 1,
      config: {
        bookId: BOOK_ID,
        schoolLevel: "middle",
        grade: 2,
        semester: 1,
        volume: 1,
        volumeCount: 1,
        title: "중2 1학기 수와 식",
        displayCode: "2-1-1",
        curriculumVersion: "2022",
        mode: "integrated",
        pageBudget: { target: 32, tolerance: 0, strict: false },
        print: {
          paper: "A4",
          innerMarginMm: 15,
          outerMarginMm: 15,
          sectionStart: "even-left",
          coverMode: "included",
          firstPhysicalPageIndex: 1,
        },
        videoPolicy: "optional",
        studentSolutionPolicy: "never",
      },
      outline: productionNavigation.units.map((unit) => ({
        unitKey: unit.unitKey,
        title: unit.title,
        sourceUnitIds: [],
        prerequisites: [],
        goals: [],
        conceptLectureRefs: [],
        sections: unit.sections.map((section) => ({
          id: section.id,
          sectionKey: section.sectionKey,
          title: section.title,
          revision: 1,
        })),
      })),
      issues: [],
    },
  };
  return { edition, sections, dialogue };
}

const ids = {
  contents: productionNavigation.units[0]!.sections[0]!.id,
  intro: productionNavigation.units[1]!.sections[0]!.id,
  dialogue: productionNavigation.units[1]!.sections[1]!.id,
  second: productionNavigation.units[1]!.sections[2]!.id,
};

function api(
  status: "draft" | "published" = "draft",
  overrides: Partial<TextbookStudioApi> = {},
) {
  const { edition, sections } = fixture(status);
  const unused = vi.fn(async () => {
    throw new Error("이 시험이 호출하지 않는 API입니다.");
  });
  const book: BookSummary = {
    bookId: BOOK_ID,
    title: edition.title,
    shared: false,
    archived: false,
    activeEditionId: EDITION_ID,
    status,
  };
  const client = {
    listBooks: vi.fn(async () => [book]),
    deleteBook: unused,
    createBook: unused,
    openEdition: vi.fn(async () => structuredClone(edition)),
    createEdition: unused,
    createSection: unused,
    readConcept: unused,
    getSection: vi.fn(async (_edition: string, sectionId: string) => {
      const row = sections.find((section) => section.sectionId === sectionId);
      if (!row) throw new Error(`없는 구획 ${sectionId}`);
      return structuredClone(row);
    }),
    saveSection: unused,
    patchEdition: unused,
    deleteSection: unused,
    captureItems: unused,
    diffItem: unused,
    recaptureItem: unused,
    saveConcept: unused,
    searchCatalog: unused,
    listAssignments: unused,
    createAssignment: unused,
    revokeAssignment: unused,
    listVideos: unused,
    listVideoChoices: unused,
    listUnitLectures: unused,
    recordObservation: unused,
    createVideo: unused,
    bindVideo: unused,
    updateVideo: unused,
    readItemDetail: unused,
    linkItem: unused,
    registerItem: unused,
    reissue: unused,
    listUnits: unused,
    listClasses: unused,
    listStudents: unused,
    listOwnedTests: unused,
    listUnitProblems: unused,
    readPreviewMaterial: vi.fn(async () => ({
      items: [],
      snapshots: [],
      assets: [],
      concepts: [],
      qrTargets: [],
      conceptQrTargets: [],
    })),
    preflight: unused,
    reserve: unused,
    stepPublish: unused,
    finalize: unused,
    readJob: unused,
    readOpenJob: vi.fn(async () => null),
    readExport: unused,
    importPackage: unused,
    ...overrides,
  } as unknown as TextbookStudioApi;
  return client;
}

/** 목록에서 초안을 연다 — 곧장 3단계 세부 편집 */
async function openDraft(client: TextbookStudioApi) {
  render(<TextbookStudioView api={client} />);
  fireEvent.click(await screen.findByRole("button", { name: "열기" }));
  return screen.findByRole("group", { name: "고치는 구획" });
}

/** 대화 구획으로 옮긴다 — 고르기 창에서 */
async function pickSection(label: string) {
  fireEvent.click(screen.getByRole("button", { name: "구획 고르기" }));
  const dialog = await screen.findByRole("dialog", { name: "구획 고르기" });
  fireEvent.click(within(dialog).getByRole("radio", { name: label }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("2단계 → 3단계 «초안 담기»", () => {
  const unitIds = [
    "11111111-1111-4111-8111-111111111111",
    "22222222-2222-4222-8222-222222222222",
  ];
  const catalog: QuickCreateCatalog = {
    units: ["유리수와 소수", "순환소수"].map((name, index) => ({
      id: unitIds[index]!,
      label: name,
      chapter: "수와 식",
      section: name,
      problemCount: 12,
      conceptCount: 3,
    })),
  };
  const result: QuickCreateResult = {
    conceptFormat: "dialogue",
    book: {
      id: BOOK_ID,
      ownerId: unitIds[0]!,
      ownerName: "원장",
      isOwner: true,
      title: "중2 1학기 수와 식",
      visibility: "private",
      sharedBranchId: null,
      archivedAt: null,
      createdAt: "2026-12-10T00:00:00.000Z",
      updatedAt: "2026-12-10T00:00:00.000Z",
      draftEditionId: EDITION_ID,
      latestPublishedEditionId: null,
    },
    problemCount: 24,
    conceptCount: 9,
    warnings: [],
  };

  async function toStepTwo(client: TextbookStudioApi, create = vi.fn()) {
    const quickApi: QuickCreateApi = {
      listUnits: vi.fn(async () => catalog),
      create: create as unknown as QuickCreateApi["create"],
    };
    render(<TextbookStudioView api={client} quickApi={quickApi} />);
    fireEvent.click(await screen.findByRole("button", { name: "교재 만들기" }));
    const next = await screen.findByRole("button", {
      name: "다음 — 구성 확인",
    });
    await waitFor(() => expect(next).toBeEnabled());
    fireEvent.click(next);
    return quickApi;
  }

  it("단계 칩은 «범위와 구성 · 구성 확인 · 세부 편집» — «조판»은 단계와 단추에 없다", async () => {
    await toStepTwo(api());
    const steps = screen.getByRole("list", { name: "교재 만들기 단계" });
    expect(
      within(steps)
        .getAllByRole("listitem")
        .map((item) => item.textContent?.replace(/[✓\d·끝\s]/g, "")),
    ).toEqual(["범위와구성", "구성확인", "세부편집"]);
    const bar = screen.getByRole("group", { name: "교재 만들기 진행" });
    expect(
      within(bar)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["이전", "초안 담기"]);
    // 되돌릴 수 없음은 바 위 한 줄 — 3단계 «확정» 쪽은 없다
    expect(screen.getByRole("note")).toHaveTextContent(
      "초안을 담으면 범위 · 구성 · 형태 · 순서를 바꿀 수 없습니다.",
    );
    expect(screen.queryByText(/조판/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "교재 제목" }),
    ).not.toBeInTheDocument();
  });

  it("«초안 담기»를 누르면 담고, 곧장 세부 편집 — 첫 본문 구획을 연다 · 책 전체는 그리지 않는다", async () => {
    let settle!: (value: QuickCreateResult) => void;
    const create = vi.fn(
      () =>
        new Promise<QuickCreateResult>((resolve) => {
          settle = resolve;
        }),
    );
    const client = api();
    await toStepTwo(client, create);
    fireEvent.click(screen.getByRole("button", { name: "초안 담기" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    // 담을 때는 자동 제목 — 제목은 3단계 바의 «제목 바꾸기»로
    expect(create.mock.calls[0]).toBeDefined();
    expect((create.mock.calls[0] as unknown as [object])[0]).not.toHaveProperty(
      "title",
    );
    expect(
      screen.getByRole("button", { name: "문제와 개념을 담고 있습니다…" }),
    ).toBeDisabled();
    await act(async () => settle(result));

    const cur = await screen.findByRole("group", { name: "고치는 구획" });
    // 목차 · 학습 안내 · 학습 계획 · 질문 기록 다음의 첫 본문 구획
    await waitFor(() => expect(cur).toHaveTextContent("수와 식"));
    expect(cur).toHaveTextContent("1. 수와 식 ›");
    const frame = screen.getByRole("region", { name: "교재 만들기" });
    const steps = within(frame).getByRole("list", { name: "교재 만들기 단계" });
    expect(steps.querySelector('[aria-current="step"]')?.textContent).toContain(
      "세부 편집",
    );
    expect(within(frame).getByRole("status")).toHaveTextContent(
      "24문제와 9개 개념을 담았습니다.",
    );
    expect(
      screen.queryByRole("button", { name: "세부 편집" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "완성 교재 보기" }),
    ).not.toBeInTheDocument();
    const bar = within(frame).getByRole("group", { name: "교재 만들기 진행" });
    expect(
      within(bar).getByRole("button", { name: "PDF 만들기" }),
    ).toBeVisible();
    expect(
      within(bar).getByRole("button", { name: "제목 바꾸기" }),
    ).toBeVisible();
    // 지금 구획과 이름표를 짓는 목차만 읽었다 — 책 전체를 앞에서부터 읽지 않는다
    const read = vi
      .mocked(client.getSection)
      .mock.calls.map(([, sectionId]) => sectionId);
    expect(new Set(read)).toEqual(new Set([ids.intro, ids.contents]));
  });
});

describe("3단계 세부 편집", () => {
  it("머리는 «← 교재 목록» + «교재 만들기», 목록의 머리는 «교재 제작»과 한 줄 안내", async () => {
    render(<TextbookStudioView api={api()} />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "교재 제작" }),
    ).toBeVisible();
    expect(
      screen.getByText("만든 교재를 열어 보거나 새 교재를 만듭니다."),
    ).toBeVisible();
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    await screen.findByRole("group", { name: "고치는 구획" });
    expect(
      screen.getByRole("heading", { level: 1, name: "교재 만들기" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "교재 목록" }));
    expect(
      await screen.findByRole("table", { name: "만든 교재" }),
    ).toBeVisible();
  });

  it("목록에서 다시 연 초안은 같은 3단계 — 발행 교재는 지금처럼 완성 보기", async () => {
    await openDraft(api());
    expect(
      screen.getByRole("list", { name: "교재 만들기 단계" }),
    ).toBeVisible();
    cleanup();
    render(<TextbookStudioView api={api("published")} />);
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    expect(
      await screen.findByRole("link", { name: "학생용 PDF 내려받기" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "세부 편집" })).toBeVisible();
    expect(
      screen.queryByRole("list", { name: "교재 만들기 단계" }),
    ).not.toBeInTheDocument();
  });

  it("위로/아래로 · 끌기 · 새 구획 · 새 단원 · 블록 추가 · «기록 없음»이 없다 — 대화 구획에는 «+ 대사»", async () => {
    await openDraft(api());
    for (const name of [
      /위로/,
      /아래로/,
      "구획 추가",
      "단원 추가",
      "글 추가",
      "회상 추가",
      "대화 추가",
      "구획 삭제",
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(screen.queryByText("기록 없음")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "단원" }),
    ).not.toBeInTheDocument();
    expect(document.querySelector("[draggable='true']")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "+ 대사" }),
    ).not.toBeInTheDocument();

    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: /대사/ });
    expect(screen.getAllByRole("textbox", { name: /대사/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "+ 대사" }));
    expect(screen.getAllByRole("textbox", { name: /대사/ })).toHaveLength(4);
    expect(screen.queryByRole("button", { name: /위로|아래로/ })).toBeNull();
  });

  it("«구획 고르기»는 공용 고르기 창 — 구별 이름 · 예외 상태만 · 순서 단추 없음 · 고르면 열리고 창이 닫힌다", async () => {
    const client = api();
    await openDraft(client);
    fireEvent.click(screen.getByRole("button", { name: "구획 고르기" }));
    const dialog = await screen.findByRole("dialog", { name: "구획 고르기" });
    const radios = within(dialog).getAllByRole("radio");
    expect(radios.map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "표지 · 목차",
      "학습 안내",
      "학습 계획",
      "질문 기록",
      // 단원 도입은 «… · 단원 도입»(검토 2026-12-10 S7)
      "수와 식 · 단원 도입",
      "유리수와 소수 · 개념 대화",
      "유리수와 소수 · 준비 학습",
      "유리수와 소수 · 오류 점검",
      "유리수와 소수 · 개념 이해",
      "유리수와 소수 · 용어 암기",
      "유리수와 소수 · 개념 학습",
      "유리수와 소수 · 핵심어 빈칸",
      "유리수와 소수 · 통문장 개념 암기",
      "유리수와 소수 · 대화 읽기 확인",
      "유리수와 소수 · 자유 개념 백지",
      "유리수와 소수 · 설명 활동",
      "유리수와 소수 · 개념 지도",
      "유리수와 소수 · 개념 기초 확인",
      "유리수와 소수 · 대표예제와 확인",
      "유리수와 소수 · 유형 연습",
      "유리수와 소수 · 추론 활동",
      "유리수와 소수 · 누적 복습",
      "유리수와 소수 · 단원 평가",
      "쉬어가기 · 지도 위의 작은 걸음",
      "개념 색인",
      "유형 색인",
    ]);
    expect(
      within(dialog).getByRole("radio", { name: "수와 식 · 단원 도입" }),
    ).toBeChecked();
    // 상태는 예외만 — «초안 · 저장됨»을 줄마다 찍지 않는다
    expect(dialog).toHaveTextContent("지금 고치는 구획");
    expect(within(dialog).queryByText("저장됨")).toBeNull();
    expect(within(dialog).queryByText("초안")).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: /위로|아래로|앞으로|뒤로/ }),
    ).toBeNull();
    // 찾기 칸이 이름을 거른다
    fireEvent.change(
      within(dialog).getByRole("searchbox", { name: "구획 이름으로 찾기" }),
      { target: { value: "색인" } },
    );
    expect(
      within(dialog)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("aria-label")),
    ).toEqual(["개념 색인", "유형 색인"]);
    fireEvent.change(
      within(dialog).getByRole("searchbox", { name: "구획 이름으로 찾기" }),
      { target: { value: "" } },
    );
    fireEvent.click(
      within(dialog).getByRole("radio", { name: "유리수와 소수 · 개념 대화" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "구획 고르기" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      await screen.findByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("유리수와 소수 · 개념 대화");
    expect(client.getSection).toHaveBeenLastCalledWith(
      EDITION_ID,
      ids.dialogue,
    );
  });

  it("고친 것이 남은 채 다른 구획을 고르면 먼저 묻는다 — 줄에도 «저장 전»", async () => {
    const client = api();
    await openDraft(client);
    await pickSection("유리수와 소수 · 개념 대화");
    const first = (await screen.findAllByRole("textbox", { name: /대사/ }))[0]!;
    fireEvent.change(first, { target: { value: "고친 문장" } });
    expect(
      screen.getByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("저장 전");
    const before = vi.mocked(client.getSection).mock.calls.length;
    await pickSection("개념 색인");
    expect(
      await screen.findByRole("group", { name: "저장하지 않은 수정" }),
    ).toBeVisible();
    expect(vi.mocked(client.getSection).mock.calls.length).toBe(before);
    expect(screen.getAllByRole("textbox", { name: /대사/ })[0]).toHaveValue(
      "고친 문장",
    );
  });

  it("«이 구획 빼기»는 확인 창을 거친다 — 취소하면 보내지 않고, 빼면 다음 구획을 연다", async () => {
    const { edition } = fixture();
    const after = structuredClone(edition);
    after.units[1]!.sections = after.units[1]!.sections.filter(
      (row) => row.sectionId !== ids.dialogue,
    );
    const deleteSection = vi.fn(async () => undefined);
    const client = api("draft", {
      deleteSection:
        deleteSection as unknown as TextbookStudioApi["deleteSection"],
      openEdition: vi
        .fn()
        .mockResolvedValueOnce(structuredClone(edition))
        .mockResolvedValue(after),
    });
    await openDraft(client);
    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: /대사/ });

    fireEvent.click(screen.getByRole("button", { name: "이 구획 빼기" }));
    let dialog = await screen.findByRole("dialog", { name: "이 구획 빼기" });
    expect(dialog).toHaveTextContent("유리수와 소수 · 개념 대화");
    expect(dialog).toHaveTextContent("되돌릴 수 없습니다");
    fireEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    expect(deleteSection).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "이 구획 빼기" }));
    dialog = await screen.findByRole("dialog", { name: "이 구획 빼기" });
    fireEvent.click(within(dialog).getByRole("button", { name: "빼기" }));
    await waitFor(() => expect(deleteSection).toHaveBeenCalledOnce());
    expect(deleteSection).toHaveBeenCalledWith(
      EDITION_ID,
      ids.dialogue,
      expect.any(Number),
      expect.any(String),
    );
    // 다음 구획(«준비 학습»)이 열린다
    await waitFor(() =>
      expect(client.getSection).toHaveBeenLastCalledWith(
        EDITION_ID,
        ids.second,
      ),
    );
    expect(await screen.findByText("구획을 뺐습니다.")).toBeVisible();
  });

  it("지면은 지금 구획만 공용 지면 띠로 — 이전 쪽 · 다음 쪽 · 맞춤 · 넓게 단추가 없다", async () => {
    // 모듈 대역의 호출 기록은 시험 사이에 남는다 — 이 시험이 연 화면의 측정만 센다
    vi.mocked(measureTextbookPreview).mockClear();
    await openDraft(api());
    const strip = await screen.findByRole("region", { name: "이 구획 지면" });
    await waitFor(() =>
      expect(strip.querySelectorAll("[data-strip-key]").length).toBeGreaterThan(
        0,
      ),
    );
    for (const name of ["이전 쪽", "다음 쪽", "맞춤", "넓게"])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    // 지금 구획 하나만 쟀다
    const measured = vi
      .mocked(measureTextbookPreview)
      .mock.calls.map(([model]) => model.sections.map((row) => row.title));
    expect(measured.length).toBeGreaterThan(0);
    expect(measured.every((titles) => titles.join() === "수와 식")).toBe(true);
  });

  it("원고 : 지면은 두 칸 — 자동 수업 원고의 검수 상태 줄은 지면 판에 없고 «더 보기 › 검수»에 있다", async () => {
    await openDraft(api());
    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: "대사" });
    const pane = screen.getByRole("region", { name: "이 구획 미리보기" });
    const note = "개념 원고 준비됨 · 어휘와 수업 흐름은 전체 편집 검수 전";
    // 늘 같은 내부 상태 줄 — 지면 판에는 예외만 둔다(검토 2026-12-10)
    expect(within(pane).queryByText(note)).toBeNull();
    // 두 칸 판의 자식은 원고 · 지면 둘뿐이다
    const workspace = pane.parentElement!;
    expect(workspace.children).toHaveLength(2);
    expect(workspace.children[1]).toBe(pane);
    fireEvent.click(screen.getByRole("button", { name: /^더 보기/ }));
    fireEvent.click(
      within(screen.getByRole("group", { name: "더 보기" })).getByRole(
        "button",
        { name: /^검수/ },
      ),
    );
    const review = await screen.findByRole("dialog", { name: "검수" });
    expect(within(review).getByText(note)).toBeVisible();
  });

  it("«책 전체 보기»는 누를 때부터 그린다 — 쪽 아래 구획 이름을 누르면 창이 닫히고 그 구획을 고친다", async () => {
    const client = api();
    await openDraft(client);
    const read = () =>
      new Set(vi.mocked(client.getSection).mock.calls.map(([, id]) => id));
    expect(read()).toEqual(new Set([ids.intro, ids.contents]));
    fireEvent.click(screen.getByRole("button", { name: "책 전체 보기" }));
    const dialog = await screen.findByRole("dialog", { name: "책 전체 보기" });
    expect(
      within(dialog).getByRole("region", { name: "교재 지면" }),
    ).toBeVisible();
    await waitFor(() => expect(read().size).toBeGreaterThan(2));
    expect(dialog).not.toHaveTextContent(/조판/);
    const name = await within(dialog).findByRole("button", {
      name: "유리수와 소수 · 개념 대화",
    });
    fireEvent.click(name);
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "책 전체 보기" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      await screen.findByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("유리수와 소수 · 개념 대화");
  });

  it("«더 보기» — 검수 · 교재 설정 · 내보내기는 열리고, 배정 · 영상 · 다시 출제는 발행 뒤", async () => {
    await openDraft(api());
    const more = screen.getByRole("button", { name: /^더 보기/ });
    expect(more).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("group", { name: "더 보기" });
    for (const name of [/^검수/, /^교재 설정/, /^내보내기/])
      expect(within(menu).getByRole("button", { name })).toBeEnabled();
    for (const name of [/^배정/, /^영상/, /^다시 출제/])
      expect(within(menu).getByRole("button", { name })).toBeDisabled();
    // «발행»은 바의 «PDF 만들기»와 같은 일이라 메뉴에 없다
    expect(within(menu).queryByRole("button", { name: /^발행/ })).toBeNull();
    fireEvent.click(within(menu).getByRole("button", { name: /^교재 설정/ }));
    const dialog = await screen.findByRole("dialog", { name: "교재 설정" });
    expect(
      within(dialog).getByRole("form", { name: "교재 설정" }),
    ).toBeVisible();
    expect(screen.queryByRole("group", { name: "더 보기" })).toBeNull();
  });

  it("발행한 교재의 «더 보기»에서는 배정 · 영상 · 다시 출제가 열린다", async () => {
    render(<TextbookStudioView api={api("published")} />);
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    fireEvent.click(await screen.findByRole("button", { name: "세부 편집" }));
    await screen.findByRole("group", { name: "고치는 구획" });
    fireEvent.click(screen.getByRole("button", { name: /^더 보기/ }));
    const menu = screen.getByRole("group", { name: "더 보기" });
    for (const name of [/^배정/, /^영상/, /^다시 출제/])
      expect(within(menu).getByRole("button", { name })).toBeEnabled();
    // 발행본은 고칠 수 없다 — «이 구획 빼기»가 없다
    expect(
      screen.queryByRole("button", { name: "이 구획 빼기" }),
    ).not.toBeInTheDocument();
  });

  it("저장하지 않은 수정이 있으면 «PDF 만들기»는 알리고 멈춘다 — 예약하지 않는다", async () => {
    const preflight = vi.fn();
    const reserve = vi.fn();
    const client = api("draft", {
      preflight: preflight as unknown as TextbookStudioApi["preflight"],
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
    });
    await openDraft(client);
    await pickSection("유리수와 소수 · 개념 대화");
    const first = (await screen.findAllByRole("textbox", { name: /대사/ }))[0]!;
    fireEvent.change(first, { target: { value: "고친 문장" } });
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    const notice = await screen.findByText(
      "수정한 원고를 저장한 뒤 PDF를 만들어 주세요.",
    );
    expect(notice).toBeVisible();
    // 막힘은 주의 색(2단계 «되돌릴 수 없음»과 같은 노랑) — 성공의 초록이 아니다
    expect(notice).toHaveAttribute("data-kind", "warn");
    expect(client.readOpenJob).not.toHaveBeenCalled();
    expect(preflight).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });

  it("아래 바 «제목 바꾸기» — 판본 제목을 고쳐 저장한다", async () => {
    const { edition } = fixture();
    const patchEdition = vi.fn(async () => ({
      ...structuredClone(edition),
      title: "부등식 개념 교재",
    }));
    const client = api("draft", {
      patchEdition:
        patchEdition as unknown as TextbookStudioApi["patchEdition"],
    });
    await openDraft(client);
    fireEvent.click(screen.getByRole("button", { name: "제목 바꾸기" }));
    const dialog = await screen.findByRole("dialog", { name: "제목 바꾸기" });
    const field = within(dialog).getByRole("textbox", { name: "교재 제목" });
    expect(field).toHaveValue("중2 1학기 수와 식");
    fireEvent.change(field, { target: { value: "부등식 개념 교재" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    await waitFor(() => expect(patchEdition).toHaveBeenCalledOnce());
    const sent = patchEdition.mock.calls[0] as unknown as [
      { source: { config: { title: string } }; expectedRevision: number },
    ];
    expect(sent[0].source.config.title).toBe("부등식 개념 교재");
    expect(sent[0].expectedRevision).toBe(1);
    const bar = screen.getByRole("group", { name: "교재 만들기 진행" });
    await waitFor(() => expect(bar).toHaveTextContent("부등식 개념 교재"));
  });

  it("대사 줄은 지면 말풍선과 같은 색 띠 — 선생님 · 학생 · 둘째 학생 · 판서", async () => {
    await openDraft(api());
    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: /대사/ });
    const tones = [...document.querySelectorAll<HTMLElement>("[data-tone]")];
    expect(tones.map((row) => row.dataset.tone)).toEqual([
      "teacher",
      "student1",
      "student2",
      "board",
    ]);
    for (const row of tones) {
      const tone =
        DIALOGUE_TONES[row.dataset.tone as keyof typeof DIALOGUE_TONES];
      expect(row.style.getPropertyValue("--tone-fill")).toBe(tone.fill);
      expect(row.style.getPropertyValue("--tone-line")).toBe(tone.line);
    }
  });

  it("띠 색은 지면 CSS 의 말풍선 · 판서 값 그대로다", () => {
    const token = (name: string) =>
      DIALOGUE_CSS.match(
        new RegExp(`var\\(--tb-${name},(#[0-9a-f]{6})\\)`),
      )?.[1];
    expect(DIALOGUE_TONES.student1).toEqual({
      fill: token("student1-bubble"),
      line: token("student1-line"),
    });
    expect(DIALOGUE_TONES.student2).toEqual({
      fill: token("student2-bubble"),
      line: token("student2-line"),
    });
    expect(DIALOGUE_TONES.teacher.line).toBe(token("teacher-line"));
    expect(DIALOGUE_CSS).toContain("var(--tb-teacher-bubble,white)");
    expect(DIALOGUE_TONES.teacher.fill).toBe("#ffffff");
    expect(DIALOGUE_TONES.board).toEqual({
      fill: token("board-frame"),
      line: token("board-ledge"),
    });
  });

  it("읽기만 하는 요약의 식은 KaTeX 로 — 입력 칸은 저장된 글 그대로", async () => {
    await openDraft(api());
    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: /대사/ });
    // 판서는 닫힌 요약 — 수식이 조판돼 보이고 날글자 «\le»가 드러나지 않는다
    const board = document.querySelector<HTMLElement>('[data-tone="board"]')!;
    expect(board.querySelector(".katex")).not.toBeNull();
    // 눈에 보이는 글만 — KaTeX 의 MathML(화면 읽기 전용)에는 원래 식이 주석으로 남는다
    const visible = board.cloneNode(true) as HTMLElement;
    visible.querySelectorAll(".katex-mathml").forEach((node) => node.remove());
    expect(visible.textContent).not.toContain("\\le");
    expect(visible.textContent).toContain("≤");
    // 조판한 식은 블록 요소(div)다 — 문단(p) 안에 두면 HTML 이 아니어서 hydration 이 깨진다
    expect(board.querySelector("p div")).toBeNull();
    // 입력 칸은 저장된 그대로(식도 $…$ 그대로)
    expect(screen.getAllByRole("textbox", { name: /대사/ })[0]).toHaveValue(
      "오늘은 $x$ 를 봐요.",
    );
    fireEvent.click(within(board).getByRole("button", { name: "내용 수정" }));
    expect(within(board).getByRole("textbox", { name: "수식" })).toHaveValue(
      "x \\le 3",
    );
  });
});

describe("원고 열의 도구 — 한 줄 + 고르기 창(검토 2026-12-10)", () => {
  const manuscript = () =>
    document.querySelector<HTMLElement>('[data-pane="manuscript"]')!;
  const toolRow = (name: string) =>
    screen
      .getByRole("button", { name: `${name} 열기` })
      .closest("[data-tool]")!;

  it("도구마다 한 줄 — 이름 · 지금 상태 · 단추 하나, 날입력 칸은 원고 열에 없다", async () => {
    await openDraft(api());
    await screen.findByRole("textbox", { name: "구획 제목" });
    const column = manuscript();
    for (const name of [
      "은행 검색",
      "소단원",
      "항목 ID",
      "개념 키",
      "개념 제목",
    ])
      expect(within(column).queryByRole("textbox", { name })).toBeNull();
    for (const name of [
      "검색",
      "항목 추가",
      "개념 원고 만들기",
      "시험지에서 가져오기",
      "문제에서 가져오기",
      "문항 가져오기",
      "강의 찾기",
    ])
      expect(within(column).queryByRole("button", { name })).toBeNull();
    for (const group of ["개념 백지", "문항", "개념 준비 강의"])
      expect(within(column).queryByRole("group", { name: group })).toBeNull();
    expect(toolRow("개념 백지")).toHaveTextContent(/개념 백지\s*없음/);
    expect(toolRow("개념 원고")).toHaveTextContent(/개념 원고\s*없음/);
    expect(toolRow("개념 준비 강의")).toHaveTextContent(/개념 원고 먼저/);
    expect(toolRow("문항")).toHaveTextContent(/문항\s*없음/);
    // 한 줄에 단추는 하나
    for (const name of ["개념 백지", "개념 원고", "개념 준비 강의", "문항"])
      expect(
        within(toolRow(name) as HTMLElement).getAllByRole("button"),
      ).toHaveLength(1);
  });

  it("«개념 백지» 창 — 은행 검색은 창 안, 항목 ID 로 더하기는 «고급» 안 · 닫으면 줄에 항목 수", async () => {
    await openDraft(api());
    fireEvent.click(
      await screen.findByRole("button", { name: "개념 백지 열기" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "개념 백지 고르기",
    });
    expect(
      within(dialog).getByRole("textbox", { name: "은행 검색" }),
    ).toBeVisible();
    expect(
      within(dialog).queryByRole("textbox", { name: "항목 ID" }),
    ).toBeNull();
    const advanced = within(dialog).getByRole("button", { name: "고급" });
    expect(advanced).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(advanced);
    expect(advanced).toHaveAttribute("aria-expanded", "true");
    fireEvent.change(within(dialog).getByRole("textbox", { name: "소단원" }), {
      target: { value: "m2-01" },
    });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "항목 ID" }), {
      target: { value: "e5-1" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "항목 추가" }));
    expect(within(dialog).getByText(/e5-1/)).toBeVisible();
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "개념 백지 고르기" }),
      ).toBeNull(),
    );
    expect(toolRow("개념 백지")).toHaveTextContent(/1항목/);
    expect(
      screen.getByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("저장 전");
  });

  it("«개념 원고» 창 — 제목만 쓰면 만든다 · 개념 키는 «고급»에 구획에서 지은 값", async () => {
    await openDraft(api());
    fireEvent.click(
      await screen.findByRole("button", { name: "개념 원고 열기" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "개념 원고" });
    expect(
      within(dialog).queryByRole("textbox", { name: "개념 키" }),
    ).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "고급" }));
    const intro = productionNavigation.units[1]!.sections[0]!;
    expect(
      within(dialog).getByRole("textbox", { name: "개념 키" }),
    ).toHaveValue(`concept-${intro.sectionKey}`);
    fireEvent.click(within(dialog).getByRole("button", { name: "고급" }));
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "개념 제목" }),
      {
        target: { value: "유리수" },
      },
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "개념 원고 만들기" }),
    );
    expect(
      within(dialog).getByRole("group", { name: "개념 원고" }),
    ).toBeVisible();
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "개념 원고" })).toBeNull(),
    );
    expect(toolRow("개념 원고")).toHaveTextContent(/유리수/);
    expect(toolRow("개념 준비 강의")).not.toHaveTextContent(/개념 원고 먼저/);
  });

  it("«문항» 창 — 시험지에서 · 문제에서 가져오기와 «문항 가져오기»는 창 안", async () => {
    await openDraft(api());
    fireEvent.click(await screen.findByRole("button", { name: "문항 열기" }));
    const dialog = await screen.findByRole("dialog", { name: "문항 가져오기" });
    for (const name of [
      "시험지에서 가져오기",
      "문제에서 가져오기",
      "문항 가져오기",
    ])
      expect(within(dialog).getByRole("button", { name })).toBeVisible();
  });

  it("H1 — 구획 제목 · 시작 면은 한 줄, 제목 칸의 설명 · «앞 구획에 이어서»", async () => {
    await openDraft(api());
    const title = await screen.findByRole("textbox", { name: "구획 제목" });
    const parity = screen.getByRole("combobox", { name: "시작 면" });
    const pair = title.closest("label")!.parentElement!;
    expect(parity.closest("label")!.parentElement).toBe(pair);
    expect(pair.children).toHaveLength(2);
    expect(title).toHaveAccessibleDescription("지면 머리에 찍힙니다");
    expect(
      within(parity).getByRole("option", { name: "앞 구획에 이어서" }),
    ).toHaveValue("continue");
  });

  it("H1 — 대사 줄 오른쪽은 «⋯» 단추(자리 · 표정) · 지면 머리 «이 구획만 · N쪽» · 쪽 아래 «1 / N»", async () => {
    await openDraft(api());
    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: "대사" });
    const more = screen.getAllByRole("button", { name: "자리 · 표정" })[0]!;
    expect(more).toHaveTextContent("⋯");
    expect(more).not.toHaveTextContent("자리");
    const strip = await screen.findByRole("region", { name: "이 구획 지면" });
    const pane = screen.getByRole("region", { name: "이 구획 미리보기" });
    // 쪽 수는 잰 뒤 효과로 머리에 오른다 — 쪽 그림과 머리를 같은 기다림 안에서 읽는다(검토 2026-12-10 F7)
    await waitFor(() => {
      const captions = [...strip.querySelectorAll("figcaption")].map(
        (caption) => caption.textContent?.replace(/\s+/g, " ").trim(),
      );
      expect(captions.length).toBeGreaterThan(0);
      expect(captions).toEqual(
        captions.map((_, index) => `${index + 1} / ${captions.length}`),
      );
      expect(pane).toHaveTextContent(`이 구획만 · ${captions.length}쪽`);
    });
  });
});

describe("다른 에이전트 검토 반영(2026-12-10 — F1 ~ F8 · 작은 것)", () => {
  const openMoreSheet = async (name: string) => {
    fireEvent.click(screen.getByRole("button", { name: /^더 보기/ }));
    const menu = screen.getByRole("group", { name: "더 보기" });
    fireEvent.click(
      within(menu).getByRole("button", { name: new RegExp(`^${name}`) }),
    );
    return screen.findByRole("dialog", { name });
  };

  it("F1 — 창 안에서 한 일의 결과는 그 창 머리 아래에 찍힌다 · 접힌 «고급» 칸을 가리키면 «고급»을 편다", async () => {
    await openDraft(api());
    fireEvent.click(
      await screen.findByRole("button", { name: "개념 원고 열기" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "개념 원고" });
    // 창을 연 때의 알림(«교재를 열었습니다» 같은 앞일)은 창에 따라 들어오지 않는다
    expect(within(dialog).queryByRole("status")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "고급" }));
    fireEvent.change(within(dialog).getByRole("textbox", { name: "개념 키" }), {
      target: { value: "" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "고급" }));
    expect(
      within(dialog).queryByRole("textbox", { name: "개념 키" }),
    ).toBeNull();
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "개념 제목" }),
      { target: { value: "유리수" } },
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "개념 원고 만들기" }),
    );
    const status = await within(dialog).findByRole("status");
    expect(status).toHaveTextContent("개념 키와 제목이 필요합니다.");
    expect(status).toHaveAttribute("data-tone", "warn");
    // 한 번만 찍힌다 — 창 뒤 머리에 같은 줄을 또 두지 않는다
    expect(screen.getAllByText("개념 키와 제목이 필요합니다.")).toHaveLength(1);
    // 가리킨 칸(개념 키)이 보이게 «고급»이 펼쳐진다
    expect(
      within(dialog).getByRole("textbox", { name: "개념 키" }),
    ).toBeVisible();
    // 창 안에서 이미 본 알림은 창을 닫을 때 화면 머리에 다시 세우지 않는다(2차 검토 N1)
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "개념 원고" })).toBeNull(),
    );
    expect(screen.queryByText("개념 키와 제목이 필요합니다.")).toBeNull();
  });

  it("N1 — 창 안 알림 → 닫기: 화면 머리에 다시 서지 않고 스크롤하지 않는다", async () => {
    const scrolled: Element[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    try {
      await openDraft(api());
      // 도구 창(원고 열 맨 아래) — 창 안에서 알림이 난다
      fireEvent.click(
        await screen.findByRole("button", { name: "개념 원고 열기" }),
      );
      const tool = await screen.findByRole("dialog", { name: "개념 원고" });
      fireEvent.change(
        within(tool).getByRole("textbox", { name: "개념 제목" }),
        { target: { value: "" } },
      );
      fireEvent.click(
        within(tool).getByRole("button", { name: "개념 원고 만들기" }),
      );
      expect(await within(tool).findByRole("status")).toHaveTextContent(
        "개념 키와 제목이 필요합니다.",
      );
      scrolled.length = 0;
      fireEvent.click(within(tool).getByRole("button", { name: "닫기" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "개념 원고" })).toBeNull(),
      );
      expect(screen.queryByText("개념 키와 제목이 필요합니다.")).toBeNull();
      expect(scrolled).toEqual([]);

      // 화면이 연 창(교재 설정)도 같다 — 막힘 알림을 본 뒤 버리고 닫으면 머리는 비어 있다
      const config = await openMoreSheet("교재 설정");
      fireEvent.change(
        within(config).getByRole("textbox", { name: "권 코드" }),
        { target: { value: "" } },
      );
      fireEvent.click(within(config).getByRole("button", { name: "저장" }));
      expect(await within(config).findByRole("status")).toHaveTextContent(
        "제목과 권 코드가 필요합니다.",
      );
      scrolled.length = 0;
      fireEvent.click(within(config).getByRole("button", { name: "취소" }));
      fireEvent.click(
        within(
          within(config).getByRole("group", { name: "저장하지 않은 설정" }),
        ).getByRole("button", { name: "버리고 닫기" }),
      );
      await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "교재 설정" })).toBeNull(),
      );
      expect(screen.queryByText("제목과 권 코드가 필요합니다.")).toBeNull();
      expect(scrolled).toEqual([]);
      // 창이 없을 때 새로 난 알림의 스크롤은 위 «F1 — 창이 없을 때 …» 시험이 지킨다
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it("F1 — 창이 없을 때 알림이 바뀌면 그 줄로 스크롤한다(아래 바의 «PDF 만들기» → 위의 막힘 알림)", async () => {
    const scrolled: Element[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    try {
      await openDraft(api());
      await pickSection("유리수와 소수 · 개념 대화");
      const first = (
        await screen.findAllByRole("textbox", { name: /대사/ })
      )[0]!;
      fireEvent.change(first, { target: { value: "고친 문장" } });
      scrolled.length = 0;
      fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
      const notice = await screen.findByText(
        "수정한 원고를 저장한 뒤 PDF를 만들어 주세요.",
      );
      await waitFor(() => expect(scrolled).toContain(notice));
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it("F2 · F8 — 교재 설정은 [취소] [저장] 창 · 몸통에 «설정» 제목 · «설정 저장» 단추가 없다 · 고친 채 취소 · Esc 면 묻는다", async () => {
    await openDraft(api());
    let dialog = await openMoreSheet("교재 설정");
    expect(within(dialog).queryByRole("heading", { name: "설정" })).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "설정 저장" }),
    ).toBeNull();
    // 몸통은 창의 여백을 받는다(F8 — 폼이 창 가장자리에 붙지 않는다)
    expect(
      within(dialog)
        .getByRole("form", { name: "교재 설정" })
        .closest('[class*="dialogBody"]'),
    ).not.toBeNull();
    // 고친 것이 없으면 취소는 바로 닫는다
    fireEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "교재 설정" })).toBeNull(),
    );

    dialog = await openMoreSheet("교재 설정");
    const title = within(dialog).getByRole("textbox", { name: "제목" });
    fireEvent.change(title, { target: { value: "고친 제목" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    const ask = within(dialog).getByRole("group", {
      name: "저장하지 않은 설정",
    });
    fireEvent.click(within(ask).getByRole("button", { name: "계속 편집" }));
    expect(
      within(dialog).queryByRole("group", { name: "저장하지 않은 설정" }),
    ).toBeNull();
    expect(title).toHaveValue("고친 제목");
    // Esc 도 묻는다
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    fireEvent.click(
      within(
        within(dialog).getByRole("group", { name: "저장하지 않은 설정" }),
      ).getByRole("button", { name: "버리고 닫기" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "교재 설정" })).toBeNull(),
    );
    dialog = await openMoreSheet("교재 설정");
    expect(within(dialog).getByRole("textbox", { name: "제목" })).toHaveValue(
      "중2 1학기 수와 식",
    );
  });

  it("F2 · F1 — 머리 «저장»이 폼을 보낸다 · 막히면 그 까닭은 창 안 · 저장되면 창이 닫히고 화면에 알린다", async () => {
    const { edition } = fixture();
    const patchEdition = vi.fn(async () => ({
      ...structuredClone(edition),
      title: "고친 제목",
    }));
    await openDraft(
      api("draft", {
        patchEdition:
          patchEdition as unknown as TextbookStudioApi["patchEdition"],
      }),
    );
    const dialog = await openMoreSheet("교재 설정");
    fireEvent.change(within(dialog).getByRole("textbox", { name: "권 코드" }), {
      target: { value: "" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    expect(await within(dialog).findByRole("status")).toHaveTextContent(
      "제목과 권 코드가 필요합니다.",
    );
    expect(patchEdition).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByRole("textbox", { name: "권 코드" }), {
      target: { value: "2-1-1" },
    });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "제목" }), {
      target: { value: "고친 제목" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    await waitFor(() => expect(patchEdition).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "교재 설정" })).toBeNull(),
    );
    expect(await screen.findByText("설정을 저장했습니다.")).toBeVisible();
  });

  it("S14 — «검수» 창에는 «검수» 제목이 한 번", async () => {
    await openDraft(api());
    const dialog = await openMoreSheet("검수");
    expect(
      within(dialog).getAllByRole("heading", { name: "검수" }),
    ).toHaveLength(1);
  });

  it("F3 — «이 구획 빼기» 창을 열면 초점은 [취소] — 빨간 «빼기»가 아니다", async () => {
    await openDraft(api());
    fireEvent.click(screen.getByRole("button", { name: "이 구획 빼기" }));
    const dialog = await screen.findByRole("dialog", { name: "이 구획 빼기" });
    expect(within(dialog).getByRole("button", { name: "취소" })).toHaveFocus();
  });

  it("F4 — 대사 띠는 교재 색(config.theme)을 따른다 · 테두리는 지면과 같은 규칙 · 판서 나무 틀은 그대로", async () => {
    const { edition } = fixture();
    const theme = {
      ...TEXTBOOK_THEME_PRESETS.ocean.theme,
      teacher: "#fff8e8",
    };
    edition.structureSource!.config.theme = theme;
    await openDraft(
      api("draft", {
        openEdition: vi.fn(async () => structuredClone(edition)),
      }),
    );
    await pickSection("유리수와 소수 · 개념 대화");
    await screen.findAllByRole("textbox", { name: /대사/ });
    const tone = (name: string) =>
      document.querySelector<HTMLElement>(`[data-tone="${name}"]`)!;
    for (const slot of ["teacher", "student1", "student2"] as const) {
      expect(tone(slot).style.getPropertyValue("--tone-fill")).toBe(
        theme[slot],
      );
      expect(tone(slot).style.getPropertyValue("--tone-line")).toBe(
        themeBubbleEdge(slot, theme[slot]),
      );
    }
    expect(tone("board").style.getPropertyValue("--tone-fill")).toBe(
      DIALOGUE_TONES.board.fill,
    );
  });

  it("F6 — «문항 가져오기»는 출처와 대상을 고르기 전에는 잠겨 있다", async () => {
    await openDraft(
      api("draft", {
        listClasses: vi.fn(async () => [{ id: "c1", label: "1반" }]),
        listStudents: vi.fn(async () => []),
        listOwnedTests: vi.fn(async () => [{ id: "t1", label: "시험지 1" }]),
      } as unknown as Partial<TextbookStudioApi>),
    );
    fireEvent.click(await screen.findByRole("button", { name: "문항 열기" }));
    const dialog = await screen.findByRole("dialog", { name: "문항 가져오기" });
    const submit = within(dialog).getByRole("button", {
      name: "문항 가져오기",
    });
    expect(submit).toBeDisabled();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "시험지에서 가져오기" }),
    );
    await waitFor(() => expect(submit).toBeEnabled());
  });

  it("S1 — 아래 바는 «초안 · N구획 · N문제 · N개 개념»", async () => {
    const { edition } = fixture();
    const count = edition.units.flatMap((unit) => unit.sections).length;
    await openDraft(
      api("draft", {
        readPreviewMaterial: vi.fn(async () => ({
          items: [{ itemId: "i1" }, { itemId: "i2" }, { itemId: "i3" }],
          snapshots: [],
          assets: [],
          concepts: [{ conceptKey: "a" }, { conceptKey: "b" }],
          qrTargets: [],
          conceptQrTargets: [],
        })) as unknown as TextbookStudioApi["readPreviewMaterial"],
      }),
    );
    const bar = screen.getByRole("group", { name: "교재 만들기 진행" });
    await waitFor(() =>
      expect(bar).toHaveTextContent(`초안 · ${count}구획 · 3문제 · 2개 개념`),
    );
  });

  it("S2 · S3 — 바뀐 것이 없으면 «바뀐 것 없음» · «이 구획 저장» 잠김, 고치면 «저장 전 · N곳»", async () => {
    await openDraft(api());
    await pickSection("유리수와 소수 · 개념 대화");
    const lines = await screen.findAllByRole("textbox", { name: /대사/ });
    const save = screen.getByRole("button", { name: "이 구획 저장" });
    const head = save.parentElement!;
    expect(head).toHaveTextContent("바뀐 것 없음");
    expect(save).toBeDisabled();
    fireEvent.change(lines[0]!, { target: { value: "고친 문장" } });
    expect(head).toHaveTextContent("저장 전 · 1곳");
    expect(save).toBeEnabled();
    fireEvent.change(lines[1]!, { target: { value: "또 고친 문장" } });
    expect(head).toHaveTextContent("저장 전 · 2곳");
  });

  it("S7 — 단원 도입 구획의 이름은 «… · 단원 도입»", async () => {
    await openDraft(api());
    const current = screen.getByRole("group", { name: "고치는 구획" });
    await waitFor(() =>
      expect(current).toHaveTextContent("수와 식 · 단원 도입"),
    );
  });

  it("S10 — «고급»에 펼침 표시(▸ · ▾) — 이름은 «고급» 그대로", async () => {
    await openDraft(api());
    fireEvent.click(
      await screen.findByRole("button", { name: "개념 백지 열기" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "개념 백지 고르기",
    });
    const advanced = within(dialog).getByRole("button", { name: "고급" });
    expect(advanced).toHaveTextContent("▸");
    fireEvent.click(advanced);
    expect(advanced).toHaveTextContent("▾");
  });
});
