/**
 * 교재 제작 검수 보고서(2026-10-05) 후속 — 응답을 기다리는 사이의 입력 · 이동 · 선택 · 다시 시도.
 *
 * 재는 것은 «기다리는 사이» 다. 요청을 손에 쥐고, 그사이에 고치거나 옮기거나 다시 누른 뒤에 풀어 준다.
 * 응답이 바로 오는 시험으로는 이 경계가 보이지 않는다.
 */
import {
  act,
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

import {
  TextbookRequestError,
  type TextbookStudioApi,
} from "@/lib/textbook/client";
import type { QuickCreateApi } from "@/lib/textbook/quickCreateClient";
import { TEXTBOOK_ENGINE_ONLY_REASON } from "@/contracts/textbook.contract";
import type {
  QuickCreateCatalog,
  QuickCreateResult,
} from "@/contracts/textbookQuickCreate.contract";
import type {
  BookSummary,
  EditionDetail,
  NamedChoice,
  PublishJob,
  SectionDetail,
  StudioIssue,
} from "@/components/textbook/model";
import type { TextbookConcept } from "@/contracts/textbookConcept.contract";
import { textbookSemanticSchema } from "@/contracts/textbookSemantic.contract";
import { TextbookStudioView } from "@/components/textbook/TextbookStudioView";
import {
  installDialogPolyfill,
  openAdvanced,
  openTextbookTool,
} from "@/__tests__/helpers/textbookContentPicker";

const book: BookSummary = {
  bookId: "book-1",
  title: "분수의 덧셈",
  shared: false,
  archived: false,
  activeEditionId: "edition-1",
};

function editionOf(status: "draft" | "published" = "draft"): EditionDetail {
  return {
    editionId: "edition-1",
    bookId: "book-1",
    title: "분수의 덧셈",
    structureRevision: 3,
    aggregateRevision: 9,
    config: {
      paper: "A4",
      workLineMm: 7,
      answerPolicy: "never",
      volumeCode: "2-1-1",
      videoPolicy: "optional",
      studentSolutionPolicy: "never",
    },
    structureSource: {
      config: {
        title: "분수의 덧셈",
        displayCode: "2-1-1",
        videoPolicy: "optional",
        studentSolutionPolicy: "never",
        pageBudget: { target: 32, tolerance: 0, strict: false },
      },
      ...(status === "published"
        ? {
            edition: {
              editionId: "edition-1",
              label: "1",
              status: "published",
              revision: 9,
              publishedAt: "2026-10-04T00:00:00Z",
              manifestHash: null,
            },
          }
        : {}),
      outline: [
        {
          unitKey: "unit-1",
          title: "분수의 덧셈",
          sourceUnitIds: [],
          prerequisites: [],
          goals: [],
          conceptLectureRefs: [],
          sections: [
            {
              id: "section-1",
              sectionKey: "dialogue",
              title: "대화",
              revision: 1,
            },
            {
              id: "section-2",
              sectionKey: "practice",
              title: "연습",
              revision: 1,
            },
          ],
        },
      ],
    } as unknown as NonNullable<EditionDetail["structureSource"]>,
    units: [
      {
        unitKey: "unit-1",
        title: "분수의 덧셈",
        sections: [
          {
            sectionId: "section-1",
            title: "대화",
            status: "draft" as const,
            parity: "even-left" as const,
          },
          {
            sectionId: "section-2",
            title: "연습",
            status: "draft" as const,
            parity: "continue" as const,
          },
        ],
      },
    ],
  };
}

function section(overrides: Partial<SectionDetail> = {}): SectionDetail {
  return {
    sectionId: "section-1",
    editionId: "edition-1",
    unitKey: "unit-1",
    sectionKey: "dialogue",
    templateKey: "template.dialogue",
    title: "대화",
    revision: 3,
    aggregateRevision: 3,
    status: "draft",
    parity: "even-left",
    parityMessage: null,
    blocks: [
      {
        id: "block-1",
        kind: "dialogue",
        turns: [
          {
            id: "turn-1",
            speaker: "선생님",
            speakerId: "speaker.teacher",
            expression: "평온",
            side: "왼쪽",
            text: "저장된 문장",
            portraitAssetId: "portrait.teacher",
            mirror: false,
          },
        ],
      },
    ],
    answer: "11/12",
    portraits: [],
    picks: [],
    items: [],
    concept: null,
    ...overrides,
  };
}

function api(overrides: Partial<TextbookStudioApi> = {}): TextbookStudioApi {
  const unused = vi.fn(async () => {
    throw new Error("이 시험이 호출하지 않는 API입니다.");
  });
  return {
    listBooks: vi.fn(async () => [book]),
    deleteBook: vi.fn(async () => undefined),
    createBook: unused,
    openEdition: vi.fn(async () => editionOf()),
    createEdition: unused,
    createSection: unused,
    readConcept: unused,
    getSection: vi.fn(async () => section()),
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
    readPreviewMaterial: unused,
    preflight: unused,
    reserve: unused,
    stepPublish: unused,
    finalize: unused,
    readJob: unused,
    // PDF 만들기는 예약 전에 열린 요청을 묻는다 — 기본은 «없음»
    readOpenJob: vi.fn(async () => null),
    readExport: unused,
    importPackage: unused,
    ...overrides,
  };
}

/** 응답을 손에 쥔다 — 시험이 풀어 줄 때까지 요청은 «기다리는 중» 이다 */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

installDialogPolyfill();

async function openStudio(
  client: TextbookStudioApi,
  quickApi?: QuickCreateApi,
) {
  const view = render(
    <TextbookStudioView api={client} {...(quickApi ? { quickApi } : {})} />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "열기" }));
  // 초안은 곧장 3단계 세부 편집이다(2026-12-10) — 발행본만 완성 보기의 «세부 편집»을 거친다
  await waitFor(() =>
    expect(
      screen.queryByRole("textbox", { name: "대사" }) ??
        screen.queryByRole("button", { name: "세부 편집" }),
    ).not.toBeNull(),
  );
  const enter = screen.queryByRole("button", { name: "세부 편집" });
  if (enter) fireEvent.click(enter);
  expect(await screen.findByRole("textbox", { name: "대사" })).toBeVisible();
  return view;
}

/** «구획 고르기» 창에서 구획을 고른다(2026-12-10 — 왼쪽 구획 목록 대신) */
async function pickSection(name: string | RegExp) {
  fireEvent.click(screen.getByRole("button", { name: "구획 고르기" }));
  const dialog = await screen.findByRole("dialog", { name: "구획 고르기" });
  fireEvent.click(within(dialog).getByRole("radio", { name }));
}

const line = () => screen.getByRole("textbox", { name: "대사" });

/**
 * 고쳐서 «이 구획 저장»을 누르고, 저장이 도는 사이에 고친 것을 되돌린다 — 원고는 저장 중에도 열려 있다.
 * 바뀐 것이 없으면 저장 단추가 잠기므로(검토 2026-12-10 S2) «미저장이 아닌 채 저장이 도는» 때는 이 길로 만든다 —
 * 그래야 주소 동기화가 그사이에 다른 판본을 열 수 있다.
 */
async function saveThenRevert(saveSection: ReturnType<typeof vi.fn>) {
  const before = (line() as HTMLTextAreaElement).value;
  fireEvent.change(line(), { target: { value: `${before} 고침` } });
  fireEvent.click(screen.getByRole("button", { name: "이 구획 저장" }));
  await waitFor(() => expect(saveSection).toHaveBeenCalledOnce());
  fireEvent.change(line(), { target: { value: before } });
}

/**
 * 열린 교재의 제목 — 초안은 3단계 세부 편집 아래 바의 굵은 제목(2026-12-10), 발행본은 완성 보기의 머리.
 * 다른 자리에 같은 글이 있어도(목록 표 등) 이 둘만 센다.
 */
const titleMatch = (name: string) => (_: string, element: Element | null) =>
  element !== null &&
  element.textContent === name &&
  (element.tagName === "H2" ||
    (element.tagName === "STRONG" &&
      element.closest('[aria-label="교재 만들기 진행"]') !== null));
const findTitle = (name: string) => screen.findByText(titleMatch(name));
const getTitle = (name: string) => screen.getByText(titleMatch(name));
const queryTitle = (name: string) => screen.queryByText(titleMatch(name));
const edit = (value: string) => fireEvent.change(line(), { target: { value } });

/** 새로고침 · 탭 닫기를 흉내 낸다 — 화면이 막으면 true */
const closing = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("B01 — 구획 저장을 기다리는 사이의 입력", () => {
  it("저장 중에 더 고친 문장은 남고, 그 문장은 «저장 전» 으로 남아 다음 저장에 실린다", async () => {
    const first = deferred<{ revision: number; aggregateRevision: number }>();
    const saveSection = vi
      .fn()
      .mockImplementationOnce(() => first.promise)
      .mockResolvedValueOnce({ revision: 5, aggregateRevision: 11 });
    await openStudio(api({ saveSection }));
    edit("A 문장");
    fireEvent.click(screen.getByRole("button", { name: "이 구획 저장" }));
    await waitFor(() => expect(saveSection).toHaveBeenCalledOnce());
    // 요청에 실린 것은 누른 때의 원고(A)다
    expect(saveSection.mock.calls[0]![0]).toMatchObject({
      expectedRevision: 3,
      section: { blocks: [{ turns: [{ text: "A 문장" }] }] },
    });
    // 저장은 가장 잦고 짧은 일이다 — 입력을 막지 않는다
    expect(line()).toBeEnabled();
    edit("B 문장");
    await act(async () => {
      first.resolve({ revision: 4, aggregateRevision: 10 });
    });

    // A 의 응답이 B 를 A 로 되돌리지 않는다
    expect(line()).toHaveValue("B 문장");
    // «저장됨» 으로 보이지 않는다 — 떠나려 하면 경고한다
    expect(closing()).toBe(true);
    expect(
      screen.getByText(
        "구획을 저장했습니다. 저장 중에 고친 내용은 아직 저장되지 않았습니다.",
      ),
    ).toBeVisible();

    // 다음 저장은 방금 받은 revision 위에 B 를 싣는다 — 409 로 튕기지 않는다
    fireEvent.click(screen.getByRole("button", { name: "이 구획 저장" }));
    await waitFor(() => expect(saveSection).toHaveBeenCalledTimes(2));
    expect(saveSection.mock.calls[1]![0]).toMatchObject({
      expectedRevision: 4,
      section: { blocks: [{ turns: [{ text: "B 문장" }] }] },
    });
    await waitFor(() => expect(closing()).toBe(false));
    expect(line()).toHaveValue("B 문장");
  });

  it("저장 중에 고치지 않았으면 지금처럼 «저장됨» 이다", async () => {
    const first = deferred<{ revision: number; aggregateRevision: number }>();
    const saveSection = vi.fn(() => first.promise);
    await openStudio(
      api({
        saveSection: saveSection as unknown as TextbookStudioApi["saveSection"],
      }),
    );
    edit("A 문장");
    fireEvent.click(screen.getByRole("button", { name: "이 구획 저장" }));
    await waitFor(() => expect(saveSection).toHaveBeenCalledOnce());
    await act(async () => {
      first.resolve({ revision: 4, aggregateRevision: 10 });
    });
    expect(line()).toHaveValue("A 문장");
    expect(closing()).toBe(false);
  });
});

describe("B02 — 문항 가져오기 · 개념 저장이 도는 사이", () => {
  const unitId = "00000000-0000-4000-8000-0000000000a1";
  const problemId = "00000000-0000-4000-8000-0000000000b1";
  const captured = () => {
    const fresh = section({ revision: 4 });
    fresh.blocks = [
      ...fresh.blocks,
      { id: "block-problem", kind: "problems", itemIds: ["item-9"] },
    ];
    fresh.items = [
      {
        itemId: "item-9",
        problemId: "problem-1",
        label: "1 · 연결됨",
        snapshotHash: null,
        currentHash: null,
        state: "uncompared",
      },
    ];
    return fresh;
  };
  type Captured = Awaited<ReturnType<TextbookStudioApi["captureItems"]>>;

  async function startCapture(request: Promise<Captured>) {
    const fresh = captured();
    const captureItems = vi.fn(() => request);
    const getSection = vi
      .fn()
      .mockResolvedValueOnce(section())
      .mockResolvedValue(fresh);
    await openStudio(
      api({
        getSection,
        captureItems,
        listUnits: vi.fn(async () => [{ id: unitId, label: "초5 분수 통분" }]),
        listUnitProblems: vi.fn(async () => [
          { id: problemId, label: "E51402-K7M2" },
        ]),
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "E51402-K7M2" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    await waitFor(() => expect(captureItems).toHaveBeenCalledOnce());
    return { captureItems, getSection, fresh };
  }

  it("가져오기가 도는 동안에는 원고 입력을 잠그고, 거듭 눌러도 요청은 한 번이다", async () => {
    const request = deferred<Captured>();
    const { captureItems, fresh } = await startCapture(request.promise);
    // 늦은 응답이 덮을 «그사이의 수정» 이 생기지 않는다
    expect(line()).toBeDisabled();
    // 구획을 빼 화면을 옮기는 길도 같이 잠근다(새 구획은 세부 편집에 없다 — 2026-12-10)
    expect(screen.getByRole("button", { name: "이 구획 빼기" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    expect(captureItems).toHaveBeenCalledOnce();

    await act(async () => {
      request.resolve({
        items: fresh.items,
        excluded: [],
        aggregateRevision: 10,
      } as Captured);
    });
    expect(await screen.findByText("문항 블록")).toBeVisible();
    await waitFor(() => expect(line()).toBeEnabled());
  });

  it("가져오기가 도는 동안에는 다른 구획으로 옮기지 않는다 — 응답이 다른 구획의 편집기에 떨어지지 않는다", async () => {
    const request = deferred<Captured>();
    const { fresh, getSection } = await startCapture(request.promise);
    await pickSection(/연습/);
    expect(
      await screen.findByText("처리 중입니다. 끝난 뒤 다시 눌러 주세요."),
    ).toBeVisible();
    expect(getSection).not.toHaveBeenCalledWith("edition-1", "section-2");

    await act(async () => {
      request.resolve({
        items: fresh.items,
        excluded: [],
        aggregateRevision: 10,
      } as Captured);
    });
    // 응답은 가져오기를 시작한 이 구획의 편집기에 떨어진다
    expect(await screen.findByText("문항 블록")).toBeVisible();
    expect(
      screen.getByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("대화");
  });

  it("가져오기가 실패해도 잠금은 풀린다", async () => {
    const request = deferred<Captured>();
    await startCapture(request.promise);
    expect(line()).toBeDisabled();
    await act(async () => {
      request.reject(new Error("문항을 담지 못했습니다."));
    });
    expect(await screen.findByText("문항을 담지 못했습니다.")).toBeVisible();
    expect(line()).toBeEnabled();
  });

  it("개념 저장이 도는 동안에는 원고 입력을 잠그고, 거듭 눌러도 요청은 한 번이다", async () => {
    type SavedConcept = Awaited<ReturnType<TextbookStudioApi["saveConcept"]>>;
    const request = deferred<SavedConcept>();
    const saveConcept = vi.fn(() => request.promise);
    const saveSection = vi.fn(async () => ({
      revision: 4,
      aggregateRevision: 12,
    }));
    await openStudio(
      api({
        saveConcept: saveConcept as unknown as TextbookStudioApi["saveConcept"],
        saveSection: saveSection as unknown as TextbookStudioApi["saveSection"],
      }),
    );
    openAdvanced(await openTextbookTool("개념 원고"));
    fireEvent.change(screen.getByRole("textbox", { name: "개념 키" }), {
      target: { value: "common-denominator" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "개념 제목" }), {
      target: { value: "통분" },
    });
    fireEvent.click(screen.getByRole("button", { name: "개념 원고 만들기" }));
    await openTextbookTool("개념 원고");
    fireEvent.click(screen.getByRole("button", { name: "개념 저장" }));
    await waitFor(() => expect(saveConcept).toHaveBeenCalledOnce());

    expect(line()).toBeDisabled();
    await openTextbookTool("개념 원고");
    fireEvent.click(screen.getByRole("button", { name: "개념 저장" }));
    expect(saveConcept).toHaveBeenCalledOnce();

    const concept: TextbookConcept = {
      conceptKey: "common-denominator",
      unitKey: "unit-1",
      sectionKey: "dialogue",
      title: "통분",
      kind: "정의",
      unitId: null,
      body: {
        goal: "",
        prerequisites: [],
        definition: "",
        conditions: null,
        examples: [],
        counterexamples: [],
        misconceptions: [],
        explainPrompt: null,
      },
      blankItems: [],
      links: [],
      mappingVersion: "1",
      derivedFromConceptKey: null,
      frozen: null,
    };
    await act(async () => {
      request.resolve({
        revision: 1,
        aggregateRevision: 11,
        concept,
      } as SavedConcept);
    });
    expect(await screen.findByText("개념을 저장했습니다.")).toBeVisible();
    expect(line()).toBeEnabled();
  });
});

describe("B03 — 간편 생성이 끝났을 때", () => {
  const ids = [
    "11111111-1111-4111-8111-111111111111",
    "22222222-2222-4222-8222-222222222222",
    "33333333-3333-4333-8333-333333333333",
  ];
  const catalog: QuickCreateCatalog = {
    units: ["유리수와 소수", "순환소수", "지수법칙"].map((name, index) => ({
      id: ids[index]!,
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
      id: "44444444-4444-4444-8444-444444444444",
      ownerId: ids[0]!,
      ownerName: "교사",
      isOwner: true,
      title: "중2 수와 식",
      visibility: "private",
      sharedBranchId: null,
      archivedAt: null,
      createdAt: "2026-10-04T00:00:00.000Z",
      updatedAt: "2026-10-04T00:00:00.000Z",
      draftEditionId: "edition-new",
      latestPublishedEditionId: null,
    },
    problemCount: 8,
    conceptCount: 3,
    warnings: [],
  };

  async function startQuickCreate(
    client: TextbookStudioApi,
    request: Promise<QuickCreateResult>,
  ) {
    const quickApi: QuickCreateApi = {
      listUnits: vi.fn(async () => catalog),
      create: vi.fn(() => request),
    };
    render(<TextbookStudioView api={client} quickApi={quickApi} />);
    // 첫 화면은 목록 — 오른쪽 위 «교재 만들기»로 세 단계 흐름을 연다(2026-12-09 H1)
    fireEvent.click(await screen.findByRole("button", { name: "교재 만들기" }));
    const next = await screen.findByRole("button", {
      name: "다음 — 구성 확인",
    });
    await waitFor(() => expect(next).toBeEnabled());
    fireEvent.click(next);
    fireEvent.click(await screen.findByRole("button", { name: "초안 담기" }));
    await waitFor(() => expect(quickApi.create).toHaveBeenCalledOnce());
    return quickApi;
  }

  it("담는 동안에는 목록 · «교재 만들기»가 없다 — 같은 교재를 거듭 만들 길이 없다", async () => {
    const request = deferred<QuickCreateResult>();
    await startQuickCreate(api(), request.promise);
    expect(
      screen.queryByRole("table", { name: "만든 교재" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "교재 만들기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "문제와 개념을 담고 있습니다…" }),
    ).toBeDisabled();
  });

  it("초안을 담으면 그 교재를 3단계 세부 편집으로 연다 — 고칠 구획 한 줄 · 원고 · 아래 바 «PDF 만들기»", async () => {
    const request = deferred<QuickCreateResult>();
    const openEdition = vi.fn(async () => editionOf());
    await startQuickCreate(api({ openEdition }), request.promise);
    await act(async () => {
      request.resolve(result);
    });
    await waitFor(() =>
      expect(openEdition).toHaveBeenCalledWith("edition-new"),
    );
    // 다른 단계와 같은 판 — 흰 카드 안 · 위 단계 띠 · 알림 띠 · 아래 고정 바(리드 2026-12-09)
    const frame = await screen.findByRole("region", { name: "교재 만들기" });
    const notice = await within(frame).findByRole("status");
    expect(notice).toHaveTextContent(/8문제와 3개 개념을 담았습니다\./);
    const steps = within(frame).getByRole("list", { name: "교재 만들기 단계" });
    expect(steps.querySelector('[aria-current="step"]')?.textContent).toContain(
      "세부 편집",
    );
    // 알림 띠는 단계 띠 바로 아래
    expect(steps.nextElementSibling).toBe(notice);
    // PDF 를 만들기 전에는 조판 진행 목록이 없다 — 곧장 고친다
    expect(
      within(frame).queryByRole("list", { name: "조판 진행" }),
    ).not.toBeInTheDocument();
    expect(
      within(frame).getByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("대화");
    expect(await screen.findByRole("textbox", { name: "대사" })).toBeEnabled();
    // 목록으로 가는 길은 머리의 «← 교재 목록» 하나 — 바에는 제목 바꾸기 · PDF 만들기
    expect(screen.getAllByRole("button", { name: "교재 목록" })).toHaveLength(
      1,
    );
    expect(
      screen.queryByRole("button", { name: "세부 편집" }),
    ).not.toBeInTheDocument();
    const bar = within(frame).getByRole("group", { name: "교재 만들기 진행" });
    expect(
      within(bar)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["제목 바꾸기", "PDF 만들기"]);
  });

  it("머리의 «← 교재 목록»은 목록으로 돌아간다 — 초안으로 남는다", async () => {
    const request = deferred<QuickCreateResult>();
    await startQuickCreate(api(), request.promise);
    await act(async () => {
      request.resolve(result);
    });
    await screen.findByRole("group", { name: "교재 만들기 진행" });
    fireEvent.click(screen.getByRole("button", { name: "교재 목록" }));
    expect(
      await screen.findByRole("table", { name: "만든 교재" }),
    ).toBeVisible();
  });
});

describe("B04 — PDF · 발행이 도는 사이", () => {
  const job = { jobId: "job-1", issues: [], completedSteps: 0, totalSteps: 1 };
  type Job = Awaited<ReturnType<TextbookStudioApi["stepPublish"]>>;

  it("PDF 를 만드는 동안 세부 편집으로 들어가도 원고를 고칠 수 없다 — 발행 잠금에 갇힐 수정이 생기지 않는다", async () => {
    const step = deferred<Job>();
    const finalize = vi.fn(async () => ({
      ...job,
      status: "finalized" as const,
      completedSteps: 1,
    }));
    const client = api({
      preflight: vi.fn(async () => ({ ok: true, issues: [] })),
      reserve: vi.fn(async () => ({ ...job, status: "reserved" as const })),
      stepPublish: vi.fn(() => step.promise),
      finalize,
      openEdition: vi
        .fn()
        .mockResolvedValueOnce(editionOf())
        .mockResolvedValue(editionOf("published")),
    });
    render(<TextbookStudioView api={client} />);
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    // 초안은 곧장 세부 편집 — PDF 는 아래 바에서 만든다(2026-12-10)
    fireEvent.click(await screen.findByRole("button", { name: "PDF 만들기" }));
    await waitFor(() => expect(client.stepPublish).toHaveBeenCalledOnce());

    expect(await screen.findByRole("textbox", { name: "대사" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 저장" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "+ 대사" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 빼기" })).toBeDisabled();

    await act(async () => {
      step.resolve({
        ...job,
        status: "ready" as const,
        completedSteps: 1,
      } as Job);
    });
    await waitFor(() => expect(finalize).toHaveBeenCalledOnce());
    // 발행이 끝나면 발행 잠금이 이어받는다 — 그사이 고친 것이 없으니 버릴 것도 없다
    await waitFor(() => expect(line()).toBeDisabled());
  });

  it("세부 편집에서 PDF 확정이 도는 동안 원고를 고칠 수 없다", async () => {
    const request = deferred<Job>();
    const finalize = vi.fn(() => request.promise);
    await openStudio(
      api({
        preflight: vi.fn(async () => ({ ok: true, issues: [] })),
        reserve: vi.fn(async () => ({ ...job, status: "ready" as const })),
        finalize: finalize as unknown as TextbookStudioApi["finalize"],
        openEdition: vi
          .fn()
          .mockResolvedValueOnce(editionOf())
          .mockResolvedValue(editionOf("published")),
      }),
    );
    // «발행 · 예약 · 확정» 판은 없다 — 바의 «PDF 만들기»가 예약부터 확정까지 한다(2026-12-10)
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    await waitFor(() => expect(finalize).toHaveBeenCalledOnce());
    expect(line()).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 저장" })).toBeDisabled();

    await act(async () => {
      request.resolve({
        ...job,
        status: "finalized" as const,
        completedSteps: 1,
      } as Job);
    });
    await waitFor(() => expect(line()).toBeDisabled());
  });
});

describe("B06 — 단원 · 반을 바꾸는 사이의 선택", () => {
  const unitA = "00000000-0000-4000-8000-0000000000a1";
  const unitB = "00000000-0000-4000-8000-0000000000a2";

  it("단원을 바꾸면 앞 단원에서 고른 문제를 바로 거두고, 새 목록이 올 때까지 가져오지 않는다", async () => {
    const second = deferred<NamedChoice[]>();
    const captureItems = vi.fn();
    const listUnitProblems = vi
      .fn()
      .mockResolvedValueOnce([{ id: "problem-a", label: "문제 A" }])
      .mockImplementationOnce(() => second.promise);
    await openStudio(
      api({
        captureItems,
        listUnits: vi.fn(async () => [
          { id: unitA, label: "단원 A" },
          { id: unitB, label: "단원 B" },
        ]),
        listUnitProblems,
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "문제 A" }));
    fireEvent.change(screen.getByRole("combobox", { name: "단원" }), {
      target: { value: unitB },
    });

    // 화면은 단원 B 인데 단원 A 의 선택이 남아 있지 않다
    expect(
      screen.queryByRole("checkbox", { name: "문제 A" }),
    ).not.toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "문항 가져오기" });
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(captureItems).not.toHaveBeenCalled();
    // 불러오는 중을 «문제가 없다» 로 말하지 않는다
    expect(
      screen.queryByText("이 단원의 문제가 없습니다."),
    ).not.toBeInTheDocument();

    await act(async () => {
      second.resolve([]);
    });
    expect(await screen.findByText("이 단원의 문제가 없습니다.")).toBeVisible();
  });

  it("반을 바꾸면 앞 반의 시험지를 바로 거두고, 새 목록이 올 때까지 가져오지 않는다", async () => {
    const second = deferred<NamedChoice[]>();
    const captureItems = vi.fn();
    const listOwnedTests = vi
      .fn()
      .mockResolvedValueOnce([{ id: "test-a", label: "A반 시험지" }])
      .mockImplementationOnce(() => second.promise);
    const listClasses = vi.fn(async (purpose?: string) =>
      purpose === "test-source"
        ? [
            { id: "class-a", label: "A반" },
            { id: "class-b", label: "종강한 B반" },
          ]
        : [{ id: "class-a", label: "A반" }],
    );
    await openStudio(
      api({
        captureItems,
        listClasses,
        listStudents: vi.fn(async () => []),
        listOwnedTests,
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(
      screen.getByRole("button", { name: "시험지에서 가져오기" }),
    );
    await screen.findByRole("option", { name: "A반 시험지" });
    expect(listClasses).toHaveBeenCalledWith("test-source");
    expect(
      screen.getByRole("option", { name: "종강한 B반" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "반" }), {
      target: { value: "class-b" },
    });

    expect(
      screen.queryByRole("option", { name: "A반 시험지" }),
    ).not.toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "문항 가져오기" });
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(captureItems).not.toHaveBeenCalled();

    await act(async () => {
      second.resolve([{ id: "test-b", label: "B반 시험지" }]);
    });
    await screen.findByRole("option", { name: "B반 시험지" });
    await waitFor(() => expect(submit).toBeEnabled());
  });
});

describe("늦은 응답 — 그사이 다른 판본이 열렸을 때", () => {
  const E2 = "00000000-0000-4000-8000-0000000000e2";
  const editionTwo = (): EditionDetail => {
    const base = editionOf();
    return {
      ...base,
      editionId: E2,
      bookId: "book-2",
      title: "소수의 곱셈",
      aggregateRevision: 20,
      structureSource: {
        ...base.structureSource,
        outline: [
          {
            unitKey: "unit-1",
            title: "소수의 곱셈",
            sourceUnitIds: [],
            prerequisites: [],
            goals: [],
            conceptLectureRefs: [],
            sections: [
              {
                id: "section-9",
                sectionKey: "dialogue",
                title: "다른 대화",
                revision: 1,
              },
            ],
          },
        ],
      } as unknown as NonNullable<EditionDetail["structureSource"]>,
      units: [
        {
          unitKey: "unit-1",
          title: "곱셈 단원",
          sections: [
            {
              sectionId: "section-9",
              title: "다른 대화",
              status: "draft" as const,
              parity: "even-left" as const,
            },
          ],
        },
      ],
    };
  };
  const otherSection = () => {
    const other = section({
      sectionId: "section-9",
      editionId: E2,
      title: "다른 대화",
    });
    const block = other.blocks[0]!;
    if (block.kind === "dialogue") block.turns[0]!.text = "다른 판본 문장";
    return other;
  };
  const openEdition = () =>
    vi.fn(async (id: string) => (id === E2 ? editionTwo() : editionOf()));

  /** 주소 동기화가 다른 판본을 열게 한다 — 화면 안의 이동 관문을 지나지 않는 길이다 */
  async function switchEdition(
    view: Awaited<ReturnType<typeof openStudio>>,
    client: TextbookStudioApi,
  ) {
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    // 주소로 연 초안도 곧장 세부 편집이다(2026-12-10)
    expect(await screen.findByText("소수의 곱셈")).toBeVisible();
    await waitFor(() => expect(line()).toHaveValue("다른 판본 문장"));
  }

  it("저장 응답이 다른 판본의 원고를 덮지 않는다", async () => {
    const request = deferred<{ revision: number; aggregateRevision: number }>();
    const saveSection = vi.fn(() => request.promise);
    const client = api({
      openEdition: openEdition(),
      getSection: vi.fn(async (editionId: string) =>
        editionId === E2 ? otherSection() : section(),
      ),
      saveSection: saveSection as unknown as TextbookStudioApi["saveSection"],
    });
    const view = await openStudio(client);
    await saveThenRevert(saveSection);
    await switchEdition(view, client);

    await act(async () => {
      request.resolve({ revision: 4, aggregateRevision: 10 });
    });
    expect(line()).toHaveValue("다른 판본 문장");
    expect(closing()).toBe(false);
  });

  it("가져오기 응답이 다른 판본의 편집기에 떨어지지 않는다", async () => {
    type Captured = Awaited<ReturnType<TextbookStudioApi["captureItems"]>>;
    const request = deferred<Captured>();
    const fresh = section({ revision: 4 });
    fresh.blocks = [
      ...fresh.blocks,
      { id: "block-problem", kind: "problems", itemIds: ["item-9"] },
    ];
    let firstEdition = 0;
    const captureItems = vi.fn(() => request.promise);
    const client = api({
      openEdition: openEdition(),
      getSection: vi.fn(async (editionId: string) =>
        editionId === E2
          ? otherSection()
          : firstEdition++ === 0
            ? section()
            : fresh,
      ),
      captureItems,
      listUnits: vi.fn(async () => [
        { id: "00000000-0000-4000-8000-0000000000a1", label: "초5 분수 통분" },
      ]),
      listUnitProblems: vi.fn(async () => [
        { id: "00000000-0000-4000-8000-0000000000b1", label: "E51402-K7M2" },
      ]),
    });
    const view = await openStudio(client);
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "E51402-K7M2" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    await waitFor(() => expect(captureItems).toHaveBeenCalledOnce());
    await switchEdition(view, client);

    await act(async () => {
      request.resolve({
        items: [],
        excluded: [],
        aggregateRevision: 10,
      } as Captured);
    });
    await waitFor(() => expect(line()).toBeEnabled());
    expect(line()).toHaveValue("다른 판본 문장");
    expect(screen.queryByText("문항 블록")).not.toBeInTheDocument();
  });

  it("개념 저장 응답이 다른 판본의 개념 상태와 원고를 덮지 않는다 — 저장돼 있던 개념을 그대로 다시 저장할 때", async () => {
    type SavedConcept = Awaited<ReturnType<TextbookStudioApi["saveConcept"]>>;
    const request = deferred<SavedConcept>();
    const concept: TextbookConcept = {
      conceptKey: "common-denominator",
      unitKey: "unit-1",
      sectionKey: "dialogue",
      title: "통분",
      kind: "정의",
      unitId: null,
      body: {
        goal: "",
        prerequisites: [],
        definition: "분모를 같게 한다",
        conditions: null,
        examples: [],
        counterexamples: [],
        misconceptions: [],
        explainPrompt: null,
      },
      blankItems: [],
      links: [],
      mappingVersion: "1",
      derivedFromConceptKey: null,
      frozen: null,
    };
    const withConcept = section();
    withConcept.blocks = [
      ...withConcept.blocks,
      { id: "block-concept", kind: "concept", conceptKey: concept.conceptKey },
    ];
    const saveConcept = vi.fn(() => request.promise);
    const client = api({
      openEdition: openEdition(),
      getSection: vi.fn(async (editionId: string) =>
        editionId === E2 ? otherSection() : withConcept,
      ),
      readConcept: vi.fn(async () => ({
        concept,
        revision: 1,
        draft: {
          conceptKey: concept.conceptKey,
          title: "통분",
          kind: "정의",
          goal: "",
          prerequisites: "",
          definition: "분모를 같게 한다",
          conditions: "",
          examples: "",
          counterexamples: "",
          misconceptions: "",
          explainPrompt: "",
          blankForms: ["term", "cloze"],
        },
      })) as unknown as TextbookStudioApi["readConcept"],
      saveConcept: saveConcept as unknown as TextbookStudioApi["saveConcept"],
    });
    const view = await openStudio(client);
    await openTextbookTool("개념 원고");
    expect(screen.getByRole("group", { name: "개념 원고" })).toBeVisible();
    // 고친 것이 없어도 저장은 누를 수 있다 — 이때는 «미저장» 이 아니라서 주소 동기화가 판본을 바꿀 수 있다
    fireEvent.click(screen.getByRole("button", { name: "개념 저장" }));
    await waitFor(() => expect(saveConcept).toHaveBeenCalledOnce());
    await switchEdition(view, client);

    await act(async () => {
      request.resolve({
        revision: 2,
        aggregateRevision: 11,
        concept,
      } as SavedConcept);
    });
    await waitFor(() => expect(line()).toBeEnabled());
    expect(line()).toHaveValue("다른 판본 문장");
    // 다른 판본의 구획에는 개념 원고가 없다 — 늦은 저장 응답이 그 자리를 덮지 않는다(줄 · 창 둘 다)
    expect(
      screen
        .getByRole("button", { name: "개념 원고 열기" })
        .closest("[data-tool]"),
    ).toHaveTextContent(/개념 원고\s*없음/);
    await openTextbookTool("개념 원고");
    expect(
      screen.queryByRole("group", { name: "개념 원고" }),
    ).not.toBeInTheDocument();
    expect(closing()).toBe(false);
  });

  it("기존 개념 연결의 개념 읽기가 늦게 실패해도 다른 판본의 원고와 알림을 건드리지 않는다", async () => {
    type Loaded = Awaited<ReturnType<TextbookStudioApi["readConcept"]>>;
    type Material = Awaited<
      ReturnType<TextbookStudioApi["readPreviewMaterial"]>
    >;
    const request = deferred<Loaded>();
    const orphan = {
      conceptKey: "orphan",
      unitKey: "unit-1",
      sectionKey: null,
      title: "통분",
      kind: "정의",
      unitId: null,
      body: {
        goal: "",
        prerequisites: [],
        definition: "분모를 같게 한다",
        conditions: null,
        examples: [],
        counterexamples: [],
        misconceptions: [],
        explainPrompt: null,
      },
      blankItems: [],
      links: [],
      mappingVersion: "1",
      derivedFromConceptKey: null,
      frozen: null,
    };
    const readConcept = vi.fn(() => request.promise);
    const client = api({
      openEdition: openEdition(),
      getSection: vi.fn(async (editionId: string) =>
        editionId === E2 ? otherSection() : section(),
      ),
      readPreviewMaterial: vi.fn(
        async () =>
          ({
            items: [],
            snapshots: [],
            assets: [],
            concepts: [orphan],
            qrTargets: [],
            conceptQrTargets: [],
          }) as unknown as Material,
      ),
      saveSection: vi.fn(async () => ({
        revision: 4,
        aggregateRevision: 10,
      })) as unknown as TextbookStudioApi["saveSection"],
      readConcept: readConcept as unknown as TextbookStudioApi["readConcept"],
    });
    const view = await openStudio(client);
    await openTextbookTool("개념 원고");
    await screen.findByRole("combobox", { name: "저장된 개념" });
    await openTextbookTool("개념 원고");
    fireEvent.click(screen.getByRole("button", { name: "이 구획에 연결" }));
    await waitFor(() => expect(readConcept).toHaveBeenCalledOnce());
    await switchEdition(view, client);

    await act(async () => {
      request.reject(new Error("개념을 읽지 못했습니다."));
    });
    await waitFor(() => expect(line()).toBeEnabled());
    expect(line()).toHaveValue("다른 판본 문장");
    expect(
      screen.queryByText(/개념 원고는 불러오지 못했습니다/),
    ).not.toBeInTheDocument();
    expect(closing()).toBe(false);
  });

  it("구획을 뺀 뒤 다음 구획을 읽는 사이에 다른 판본이 열리면, 늦게 온 읽기가 그 판본의 원고를 덮지 않는다", async () => {
    // 세부 편집에는 «구획 추가»가 없다 — 구획을 바꾸는 일은 «이 구획 빼기» 하나다(2026-12-10)
    const reading = deferred<SectionDetail>();
    const following = section({
      sectionId: "section-2",
      title: "연습",
      parity: "continue",
    });
    const block = following.blocks[0]!;
    if (block.kind === "dialogue") block.turns[0]!.text = "다음 구획 문장";
    const getSection = vi.fn((editionId: string, sectionId: string) =>
      editionId === E2
        ? Promise.resolve(otherSection())
        : sectionId === "section-2"
          ? reading.promise
          : Promise.resolve(section()),
    );
    const deleteSection = vi.fn(async () => undefined);
    const client = api({
      openEdition: openEdition(),
      getSection,
      deleteSection:
        deleteSection as unknown as TextbookStudioApi["deleteSection"],
    });
    const view = await openStudio(client);
    fireEvent.click(screen.getByRole("button", { name: "이 구획 빼기" }));
    const dialog = await screen.findByRole("dialog", { name: "이 구획 빼기" });
    fireEvent.click(within(dialog).getByRole("button", { name: "빼기" }));
    await waitFor(() =>
      expect(getSection).toHaveBeenCalledWith("edition-1", "section-2"),
    );
    expect(deleteSection).toHaveBeenCalledOnce();
    await switchEdition(view, client);

    await act(async () => {
      reading.resolve(following);
    });
    await waitFor(() => expect(line()).toBeEnabled());
    expect(line()).toHaveValue("다른 판본 문장");
    expect(screen.queryByText("구획을 뺐습니다.")).not.toBeInTheDocument();
    expect(closing()).toBe(false);
  });

  it("구획 읽기가 늦게 끝나거나 늦게 실패해도, 그사이 연 구획 없는 판본에 옛 원고나 오류를 올리지 않는다", async () => {
    const E3 = "00000000-0000-4000-8000-0000000000e3";
    const empty = (): EditionDetail => {
      const base = editionOf();
      return {
        ...base,
        editionId: E3,
        bookId: "book-3",
        title: "빈 교재",
        structureSource: {
          ...base.structureSource,
          outline: [],
        } as unknown as NonNullable<EditionDetail["structureSource"]>,
        units: [],
      };
    };
    const second = deferred<SectionDetail>();
    const getSection = vi.fn((_edition: string, sectionId: string) =>
      sectionId === "section-2" ? second.promise : Promise.resolve(section()),
    );
    const client = api({
      openEdition: vi.fn(async (id: string) =>
        id === E3 ? empty() : editionOf(),
      ),
      getSection,
    });
    const view = await openStudio(client);
    // 다른 구획으로 옮기는 중 — 그 구획을 읽고 있다
    await pickSection(/연습/);
    await waitFor(() =>
      expect(getSection).toHaveBeenCalledWith("edition-1", "section-2"),
    );
    view.rerender(<TextbookStudioView api={client} initialEditionId={E3} />);
    expect(await screen.findByText("빈 교재")).toBeVisible();

    // 앞 판본의 읽기가 뒤늦게 실패한다 — 지금 화면의 일이 아니다
    await act(async () => {
      second.reject(new Error("구획을 읽지 못했습니다."));
    });
    expect(
      screen.queryByText("구획을 읽지 못했습니다."),
    ).not.toBeInTheDocument();
    // 빈 초안도 곧장 세부 편집 — 고칠 구획이 없다
    expect(
      screen.getByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("구획이 없습니다.");
    expect(
      screen.queryByRole("textbox", { name: "대사" }),
    ).not.toBeInTheDocument();
  });

  it("구획을 읽는 사이에 구획 없는 판본이 열리면, 늦게 온 읽기가 그 빈 판본에 옛 원고를 세우지 않는다", async () => {
    const E3 = "00000000-0000-4000-8000-0000000000e3";
    const base = editionOf();
    const empty: EditionDetail = {
      ...base,
      editionId: E3,
      bookId: "book-3",
      title: "빈 교재",
      structureSource: {
        ...base.structureSource,
        outline: [],
      } as unknown as NonNullable<EditionDetail["structureSource"]>,
      units: [],
    };
    const second = deferred<SectionDetail>();
    const getSection = vi.fn((_edition: string, sectionId: string) =>
      sectionId === "section-2" ? second.promise : Promise.resolve(section()),
    );
    const client = api({
      openEdition: vi.fn(async (id: string) =>
        id === E3 ? empty : editionOf(),
      ),
      getSection,
    });
    const view = await openStudio(client);
    await pickSection(/연습/);
    await waitFor(() =>
      expect(getSection).toHaveBeenCalledWith("edition-1", "section-2"),
    );
    view.rerender(<TextbookStudioView api={client} initialEditionId={E3} />);
    expect(await screen.findByText("빈 교재")).toBeVisible();

    await act(async () => {
      second.resolve(
        section({ sectionId: "section-2", title: "연습", parity: "continue" }),
      );
    });
    expect(
      screen.getByRole("group", { name: "고치는 구획" }),
    ).toHaveTextContent("구획이 없습니다.");
    expect(
      screen.queryByRole("textbox", { name: "대사" }),
    ).not.toBeInTheDocument();
  });

  it("다시 고정의 응답이 다른 판본의 문항 목록에 끼어들지 않는다", async () => {
    type Recaptured = Awaited<ReturnType<TextbookStudioApi["recaptureItem"]>>;
    const request = deferred<Recaptured>();
    const item = {
      itemId: "item-1",
      problemId: "problem-1",
      label: "기존 문항",
      snapshotHash: null,
      currentHash: null,
      state: "uncompared" as const,
    };
    const first = section({ items: [item] });
    first.blocks = [
      ...first.blocks,
      { id: "block-old", kind: "problems", itemIds: ["item-1"] },
    ];
    const recaptureItem = vi.fn(() => request.promise);
    const client = api({
      openEdition: openEdition(),
      getSection: vi.fn(async (editionId: string) =>
        editionId === E2 ? otherSection() : first,
      ),
      recaptureItem:
        recaptureItem as unknown as TextbookStudioApi["recaptureItem"],
    });
    const view = await openStudio(client);
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "다시 고정" }));
    await waitFor(() => expect(recaptureItem).toHaveBeenCalledOnce());
    await switchEdition(view, client);

    await act(async () => {
      request.resolve({
        item: { ...item, label: "다시 고정한 문항" },
        aggregateRevision: 12,
      } as Recaptured);
    });
    await waitFor(() => expect(line()).toBeEnabled());
    expect(screen.queryByText(/다시 고정한 문항/)).not.toBeInTheDocument();
    expect(closing()).toBe(false);
  });

  it("다른 판본의 구획을 읽는 사이에 끝난 저장이 그 판본의 revision 을 바꾸지 않는다", async () => {
    const save = deferred<{ revision: number; aggregateRevision: number }>();
    const other = deferred<SectionDetail>();
    let otherReads = 0;
    const saveSection = vi.fn(() => save.promise);
    const captureItems = vi.fn(async () => ({
      items: [],
      excluded: [],
      aggregateRevision: 21,
    }));
    const client = api({
      openEdition: openEdition(),
      getSection: vi.fn((editionId: string) =>
        editionId === E2
          ? otherReads++ === 0
            ? other.promise
            : Promise.resolve(otherSection())
          : Promise.resolve(section()),
      ),
      saveSection: saveSection as unknown as TextbookStudioApi["saveSection"],
      captureItems:
        captureItems as unknown as TextbookStudioApi["captureItems"],
      listUnits: vi.fn(async () => [
        { id: "00000000-0000-4000-8000-0000000000a1", label: "초5 분수 통분" },
      ]),
      listUnitProblems: vi.fn(async () => [
        { id: "00000000-0000-4000-8000-0000000000b1", label: "E51402-K7M2" },
      ]),
    });
    const view = await openStudio(client);
    await saveThenRevert(saveSection);
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    // 판본은 바뀌었고 그 구획은 아직 읽는 중이다 — 화면의 원고는 앞 판본의 것이다
    expect(await screen.findByText("소수의 곱셈")).toBeVisible();

    await act(async () => {
      save.resolve({ revision: 4, aggregateRevision: 10 });
    });
    await act(async () => {
      other.resolve(otherSection());
    });
    // 주소로 연 초안은 곧장 세부 편집이다(2026-12-10)
    await waitFor(() => expect(line()).toHaveValue("다른 판본 문장"));
    await waitFor(() => expect(line()).toBeEnabled());

    // 이 판본의 다음 요청은 이 판본의 revision 으로 나간다 — 앞 판본의 저장이 남긴 값이 아니다
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "E51402-K7M2" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    await waitFor(() => expect(captureItems).toHaveBeenCalledOnce());
    expect(
      (
        captureItems.mock.calls as unknown as [Record<string, unknown>][]
      )[0]![0],
    ).toMatchObject({ editionId: E2, expectedRevision: 20 });
  });
});

describe("B01 · B02 보완 — 저장 후 이동 · 가져오기가 남기는 것", () => {
  it("저장 후 이동이 도는 동안에는 원고 입력을 잠근다 — 떠나기로 한 뒤의 입력이 이동에 묻히지 않는다", async () => {
    const { requestTextbookNavigation } =
      await import("@/lib/textbook/navigation");
    const request = deferred<{ revision: number; aggregateRevision: number }>();
    const saveSection = vi.fn(() => request.promise);
    await openStudio(
      api({
        saveSection: saveSection as unknown as TextbookStudioApi["saveSection"],
      }),
    );
    edit("고친 문장");
    const proceed = vi.fn();
    act(() => {
      requestTextbookNavigation(proceed);
    });
    fireEvent.click(
      within(
        screen.getByRole("group", { name: "저장하지 않은 수정" }),
      ).getByRole("button", { name: "저장 후 이동" }),
    );
    await waitFor(() => expect(saveSection).toHaveBeenCalledOnce());
    expect(line()).toBeDisabled();
    expect(proceed).not.toHaveBeenCalled();

    await act(async () => {
      request.resolve({ revision: 4, aggregateRevision: 10 });
    });
    await waitFor(() => expect(proceed).toHaveBeenCalledOnce());
  });

  it("가져온 뒤에도 편집 중이던 개념 원고가 남는다", async () => {
    type SavedConcept = Awaited<ReturnType<TextbookStudioApi["saveConcept"]>>;
    const conceptBlock = {
      id: "block-concept",
      kind: "concept" as const,
      conceptKey: "common-denominator",
    };
    const fresh = section({ revision: 5 });
    fresh.blocks = [
      ...fresh.blocks,
      conceptBlock,
      { id: "block-problem", kind: "problems", itemIds: ["item-9"] },
    ];
    const saveConcept = vi.fn(
      async (input: { conceptKey: string }) =>
        ({
          revision: 1,
          aggregateRevision: 11,
          concept: {
            conceptKey: input.conceptKey,
            unitKey: "unit-1",
            sectionKey: "dialogue",
            title: "통분",
            kind: "정의",
            unitId: null,
            body: {
              goal: "",
              prerequisites: [],
              definition: "",
              conditions: null,
              examples: [],
              counterexamples: [],
              misconceptions: [],
              explainPrompt: null,
            },
            blankItems: [],
            links: [],
            mappingVersion: "1",
            derivedFromConceptKey: null,
            frozen: null,
          },
        }) as SavedConcept,
    );
    await openStudio(
      api({
        saveConcept: saveConcept as unknown as TextbookStudioApi["saveConcept"],
        saveSection: vi.fn(async () => ({
          revision: 4,
          aggregateRevision: 12,
        })) as unknown as TextbookStudioApi["saveSection"],
        getSection: vi
          .fn()
          .mockResolvedValueOnce(section())
          .mockResolvedValue(fresh),
        captureItems: vi.fn(async () => ({
          items: [],
          excluded: [],
          aggregateRevision: 13,
        })) as unknown as TextbookStudioApi["captureItems"],
        listUnits: vi.fn(async () => [
          {
            id: "00000000-0000-4000-8000-0000000000a1",
            label: "초5 분수 통분",
          },
        ]),
        listUnitProblems: vi.fn(async () => [
          { id: "00000000-0000-4000-8000-0000000000b1", label: "E51402-K7M2" },
        ]),
      }),
    );
    openAdvanced(await openTextbookTool("개념 원고"));
    fireEvent.change(screen.getByRole("textbox", { name: "개념 키" }), {
      target: { value: "common-denominator" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "개념 제목" }), {
      target: { value: "통분" },
    });
    fireEvent.click(screen.getByRole("button", { name: "개념 원고 만들기" }));
    await openTextbookTool("개념 원고");
    fireEvent.click(screen.getByRole("button", { name: "개념 저장" }));
    expect(await screen.findByText("개념을 저장했습니다.")).toBeVisible();
    await openTextbookTool("개념 원고");
    expect(screen.getByRole("group", { name: "개념 원고" })).toBeVisible();

    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "E51402-K7M2" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    expect(await screen.findByText("문항 블록")).toBeVisible();
    // 서버에서 다시 읽은 구획에는 개념 원고가 없다 — 그것으로 편집 중이던 개념을 지우지 않는다
    await openTextbookTool("개념 원고");
    expect(screen.getByRole("group", { name: "개념 원고" })).toBeVisible();
    expect(closing()).toBe(false);
  });

  it("가져온 뒤 구획을 다시 읽지 못해도 이미 담겨 있던 문항 목록이 남는다", async () => {
    const item = (itemId: string, label: string) => ({
      itemId,
      problemId: `problem-${itemId}`,
      label,
      snapshotHash: null,
      currentHash: null,
      state: "uncompared" as const,
    });
    const initial = section({ items: [item("item-1", "기존 문항")] });
    initial.blocks = [
      ...initial.blocks,
      { id: "block-old", kind: "problems", itemIds: ["item-1"] },
    ];
    await openStudio(
      api({
        getSection: vi
          .fn()
          .mockResolvedValueOnce(initial)
          .mockRejectedValue(new Error("구획을 읽지 못했습니다.")),
        // 서버는 이번에 담은 문항만 돌려준다
        captureItems: vi.fn(async () => ({
          items: [item("item-2", "새 문항")],
          excluded: [],
          aggregateRevision: 10,
        })) as unknown as TextbookStudioApi["captureItems"],
        listUnits: vi.fn(async () => [
          {
            id: "00000000-0000-4000-8000-0000000000a1",
            label: "초5 분수 통분",
          },
        ]),
        listUnitProblems: vi.fn(async () => [
          { id: "00000000-0000-4000-8000-0000000000b1", label: "E51402-K7M2" },
        ]),
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "E51402-K7M2" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    expect(await screen.findByText(/새 문항/)).toBeVisible();
    expect(screen.getByText(/기존 문항/)).toBeVisible();
  });

  it("시험지를 통째로 가져올 때 섞인 엔진 아닌 문항은 빼고 담고, 수를 센 한 줄로 알린다(원장님 2026-12-17)", async () => {
    const [first, second] = [
      "00000000-0000-4000-8000-0000000000c1",
      "00000000-0000-4000-8000-0000000000c2",
    ];
    const captureItems = vi.fn(async () => ({
      items: [],
      excluded: [first, second].map((problemId) => ({
        problemId,
        reason: TEXTBOOK_ENGINE_ONLY_REASON,
      })),
      aggregateRevision: 10,
    }));
    await openStudio(
      api({
        captureItems:
          captureItems as unknown as TextbookStudioApi["captureItems"],
        listClasses: vi.fn(async () => [{ id: "class-a", label: "A반" }]),
        listStudents: vi.fn(async () => []),
        listOwnedTests: vi.fn(async () => [
          { id: "00000000-0000-4000-8000-0000000000d1", label: "A반 시험지" },
        ]),
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(
      screen.getByRole("button", { name: "시험지에서 가져오기" }),
    );
    await screen.findByRole("option", { name: "A반 시험지" });
    fireEvent.click(screen.getByRole("button", { name: "문항 가져오기" }));
    expect(
      await screen.findByText("엔진 문항이 아닌 2문항은 담지 않았습니다."),
    ).toBeVisible();
    // 문항 번호를 늘어놓지 않는다
    expect(screen.queryByText(new RegExp(first))).not.toBeInTheDocument();
    expect(captureItems).toHaveBeenCalledWith(
      expect.objectContaining({
        testId: "00000000-0000-4000-8000-0000000000d1",
        problemIds: [],
      }),
    );
  });
});

describe("B02 인접 — 문항 하나의 작업 · 삭제 · 검색이 도는 사이", () => {
  const item = {
    itemId: "item-1",
    problemId: "problem-1",
    label: "기존 문항",
    snapshotHash: null,
    currentHash: null,
    state: "uncompared" as const,
  };
  const withItem = () => {
    const first = section({ items: [item] });
    first.blocks = [
      ...first.blocks,
      { id: "block-old", kind: "problems", itemIds: ["item-1"] },
    ];
    return first;
  };

  it("다시 고정이 도는 동안에는 다른 구획으로 옮기지 않고 입력도 잠근다 — 응답이 다른 구획의 목록에 끼어들 틈이 없다", async () => {
    type Recaptured = Awaited<ReturnType<TextbookStudioApi["recaptureItem"]>>;
    const request = deferred<Recaptured>();
    const recaptureItem = vi.fn(() => request.promise);
    const getSection = vi.fn(async () => withItem());
    await openStudio(
      api({
        getSection,
        recaptureItem:
          recaptureItem as unknown as TextbookStudioApi["recaptureItem"],
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "다시 고정" }));
    await waitFor(() => expect(recaptureItem).toHaveBeenCalledOnce());
    expect(line()).toBeDisabled();
    await pickSection(/연습/);
    expect(
      await screen.findByText("처리 중입니다. 끝난 뒤 다시 눌러 주세요."),
    ).toBeVisible();
    expect(getSection).toHaveBeenCalledOnce();

    await act(async () => {
      request.resolve({
        item: { ...item, label: "다시 고정한 문항" },
        aggregateRevision: 12,
      } as Recaptured);
    });
    expect(await screen.findByText(/다시 고정한 문항/)).toBeVisible();
    await waitFor(() => expect(line()).toBeEnabled());
  });

  it("시작하자마자 실패한 작업 뒤에도 다음 작업이 막히지 않는다 — «처리 중» 이 남지 않는다", async () => {
    const recaptureItem = vi.fn(async () => ({
      item: { ...item, label: "다시 고정한 문항" },
      aggregateRevision: 12,
    }));
    await openStudio(
      api({
        getSection: vi.fn(async () => withItem()),
        listUnits: vi.fn(async () => [
          {
            id: "00000000-0000-4000-8000-0000000000a1",
            label: "초5 분수 통분",
          },
        ]),
        // 응답을 기다릴 것도 없이 그 자리에서 실패한다 — 시작과 끝이 같은 그리기에 묶인다
        registerItem: vi.fn(() => {
          throw new Error("등록하지 못했습니다.");
        }) as unknown as TextbookStudioApi["registerItem"],
        recaptureItem:
          recaptureItem as unknown as TextbookStudioApi["recaptureItem"],
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "등록" }));
    const submit = await screen.findByRole("button", {
      name: "검수 대기로 등록",
    });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    expect(await screen.findByText("등록하지 못했습니다.")).toBeVisible();
    expect(line()).toBeEnabled();

    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "다시 고정" }));
    await waitFor(() => expect(recaptureItem).toHaveBeenCalledOnce());
    expect(await screen.findByText(/다시 고정한 문항/)).toBeVisible();
  });

  it("구획 빼기가 도는 동안에는 다른 구획을 열 수 없다 — 늦은 응답이 새로 연 원고를 비우지 않는다", async () => {
    const request = deferred<void>();
    const deleteSection = vi.fn(() => request.promise);
    const getSection = vi.fn(async () => section());
    await openStudio(
      api({
        getSection,
        deleteSection:
          deleteSection as unknown as TextbookStudioApi["deleteSection"],
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "이 구획 빼기" }));
    const dialog = await screen.findByRole("dialog", { name: "이 구획 빼기" });
    fireEvent.click(within(dialog).getByRole("button", { name: "빼기" }));
    await waitFor(() => expect(deleteSection).toHaveBeenCalledOnce());
    expect(line()).toBeDisabled();
    await pickSection(/연습/);
    expect(
      await screen.findByText("처리 중입니다. 끝난 뒤 다시 눌러 주세요."),
    ).toBeVisible();
    expect(getSection).toHaveBeenCalledOnce();

    await act(async () => {
      request.resolve();
    });
    // 뺀 뒤에는 다음 구획을 연다 — 고르기 창으로 고른 구획이 끼어들지 않았다
    expect(await screen.findByText("구획을 뺐습니다.")).toBeVisible();
    await waitFor(() =>
      expect(getSection).toHaveBeenLastCalledWith("edition-1", "section-2"),
    );
  });

  it("은행 검색이 도는 동안에는 가져오기 · 저장을 시작할 수 없다 — 늦게 온 항목이 다른 작업의 결과에 섞이지 않는다", async () => {
    type Picks = Awaited<ReturnType<TextbookStudioApi["searchCatalog"]>>;
    const request = deferred<Picks>();
    const searchCatalog = vi.fn(() => request.promise);
    await openStudio(
      api({
        searchCatalog:
          searchCatalog as unknown as TextbookStudioApi["searchCatalog"],
      }),
    );
    await openTextbookTool("개념 백지");
    fireEvent.change(screen.getByRole("textbox", { name: "은행 검색" }), {
      target: { value: "통분" },
    });
    fireEvent.click(screen.getByRole("button", { name: "검색" }));
    await waitFor(() => expect(searchCatalog).toHaveBeenCalledOnce());
    expect(line()).toBeDisabled();
    // 찾는 동안 다른 도구 창을 열어도 그 안의 시작 단추는 잠겨 있다
    await openTextbookTool("문항");
    expect(
      screen.getByRole("button", { name: "문항 가져오기" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 저장" })).toBeDisabled();

    await act(async () => {
      request.resolve([] as unknown as Picks);
    });
    await waitFor(() => expect(line()).toBeEnabled());
  });
});

describe("B04 보완 — 발행 결과를 확인하지 못한 동안", () => {
  const job = { jobId: "job-1", issues: [], completedSteps: 1, totalSteps: 1 };

  it("결과를 모르는 동안에는 원고와 확정을 잠그고, 다시 읽는 중에도 · 다시 읽기에 실패해도 풀지 않는다 — 판본을 읽어 초안이면 푼다", async () => {
    const first = deferred<EditionDetail>();
    const earlier = deferred<EditionDetail>();
    const later = deferred<EditionDetail>();
    const openEdition = vi
      .fn()
      .mockResolvedValueOnce(editionOf())
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => earlier.promise)
      .mockImplementationOnce(() => later.promise);
    const finalize = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await openStudio(
      api({
        openEdition,
        preflight: vi.fn(async () => ({ ok: true, issues: [] })),
        reserve: vi.fn(async () => ({ ...job, status: "ready" as const })),
        finalize,
      }),
    );
    // 확정은 바의 «PDF 만들기»가 한다 — 따로 «발행 · 예약 · 확정» 판이 없다(2026-12-10)
    const makePdf = () => screen.getByRole("button", { name: "PDF 만들기" });
    fireEvent.click(makePdf());
    const unknown = await screen.findByRole("alert");
    expect(unknown).toHaveTextContent(
      "발행 결과를 확인하지 못했습니다. 판본 상태를 다시 불러와 확인해 주세요.",
    );

    // 서버에서는 발행됐을 수 있다 — 그렇다면 지금 고친 것은 저장할 길이 없고, 다시 확정을 보내서도 안 된다
    await waitFor(() => expect(makePdf()).toBeDisabled());
    expect(line()).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 빼기" })).toBeDisabled();

    // 다시 읽는 중 — 아직 모른다
    const reread = () =>
      fireEvent.click(
        screen.getByRole("button", { name: "판본 다시 불러오기" }),
      );
    reread();
    await waitFor(() => expect(openEdition).toHaveBeenCalledTimes(3));
    expect(line()).toBeDisabled();
    // 다시 읽기도 실패 — 여전히 모른다
    await act(async () => {
      first.reject(new TypeError("Failed to fetch"));
    });
    expect(line()).toBeDisabled();
    expect(makePdf()).toBeDisabled();

    // 거듭 눌러 읽기가 둘 겹쳤다 — 뒤의 것이 판본을 읽었다(초안이다)
    reread();
    reread();
    await waitFor(() => expect(openEdition).toHaveBeenCalledTimes(5));
    await act(async () => {
      later.resolve(editionOf());
    });
    await waitFor(() => expect(line()).toBeEnabled());
    expect(makePdf()).toBeEnabled();
    // 앞의 것이 뒤늦게 실패해도 «결과 불명» 을 되살리지 않는다
    await act(async () => {
      earlier.reject(new TypeError("Failed to fetch"));
    });
    expect(line()).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(finalize).toHaveBeenCalledOnce();
  });
});

describe("B06 보완 — 목록을 읽지 못했을 때", () => {
  it("출처를 바꿨다 돌아와 다시 읽기에 실패하면, 앞서 받아 둔 목록을 준비된 것으로 두지 않는다", async () => {
    const captureItems = vi.fn();
    const listOwnedTests = vi
      .fn()
      .mockResolvedValueOnce([{ id: "test-a", label: "A반 시험지" }])
      .mockRejectedValue(new Error("시험지 목록을 읽지 못했습니다."));
    await openStudio(
      api({
        captureItems,
        listClasses: vi.fn(async () => [{ id: "class-a", label: "A반" }]),
        listStudents: vi.fn(async () => []),
        listOwnedTests,
        listUnits: vi.fn(async () => []),
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(
      screen.getByRole("button", { name: "시험지에서 가져오기" }),
    );
    await screen.findByRole("option", { name: "A반 시험지" });
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    await openTextbookTool("문항");
    fireEvent.click(
      screen.getByRole("button", { name: "시험지에서 가져오기" }),
    );

    expect(
      await screen.findByText("시험지 목록을 읽지 못했습니다."),
    ).toBeVisible();
    expect(
      await screen.findByRole("option", { name: "시험지를 읽지 못했습니다" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "A반 시험지" }),
    ).not.toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "문항 가져오기" });
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(captureItems).not.toHaveBeenCalled();
  });
  it("읽기 실패를 «문제가 없다» 로 말하지 않고, 가져오기도 열지 않는다", async () => {
    const captureItems = vi.fn();
    await openStudio(
      api({
        captureItems,
        listUnits: vi.fn(async () => [
          { id: "00000000-0000-4000-8000-0000000000a1", label: "단원 A" },
        ]),
        listUnitProblems: vi.fn(async () => {
          throw new Error("문제 목록을 읽지 못했습니다.");
        }),
      }),
    );
    await openTextbookTool("문항");
    fireEvent.click(screen.getByRole("button", { name: "문제에서 가져오기" }));
    expect(
      await screen.findByText("문제 목록을 읽지 못했습니다."),
    ).toBeVisible();
    expect(
      screen.queryByText("이 단원의 문제가 없습니다."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "문항 가져오기" }),
    ).toBeDisabled();
  });
});

describe("U01 — «PDF 만들기» 가 하는 일을 누르기 전에 알린다", () => {
  const note =
    "PDF가 완성되면 이 판본이 발행되어 원고가 잠깁니다. 수정하려면 새 초안을 만드세요.";

  it("초안의 세부 편집 아래 바에서 단추 곁에 발행 · 잠금을 미리 알리고, 단추가 그 안내를 가리킨다", async () => {
    render(<TextbookStudioView api={api()} />);
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    const button = await screen.findByRole("button", { name: "PDF 만들기" });
    const text = screen.getByText(note);
    expect(text).toBeVisible();
    expect(button).toHaveAttribute("aria-describedby", text.id);
  });

  it("이미 발행된 판본에는 단추도 안내도 없다", async () => {
    render(
      <TextbookStudioView
        api={api({ openEdition: vi.fn(async () => editionOf("published")) })}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    expect(
      await screen.findByRole("link", { name: "학생용 PDF 내려받기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "PDF 만들기" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(note)).not.toBeInTheDocument();
  });
});

describe("B05 — 지면이 구조에서 나오는 본문", () => {
  const note =
    "이 본문은 저장된 구조에서 생성됩니다. 이 입력 칸에서는 수정할 수 없습니다.";
  const withText = (
    templateKey: string,
    semantic?: NonNullable<SectionDetail["blocks"][number]["semantic"]>,
  ) =>
    section({
      templateKey,
      blocks: [
        {
          id: "block-text",
          kind: "text",
          text: "처음 본문",
          ...(semantic ? { semantic } : {}),
        },
      ],
    });

  async function openWith(detail: SectionDetail) {
    const saveSection = vi.fn(async () => ({
      revision: 4,
      aggregateRevision: 10,
    }));
    render(
      <TextbookStudioView
        api={api({
          getSection: vi.fn(async () => detail),
          saveSection:
            saveSection as unknown as TextbookStudioApi["saveSection"],
        })}
      />,
    );
    // 초안은 곧장 세부 편집이다(2026-12-10)
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    return {
      body: await screen.findByRole("textbox", { name: "본문" }),
      saveSection,
    };
  }

  it("차례처럼 구조 편집을 열지 않은 블록의 본문은 읽기 전용이고, 이유를 곁에 알린다 — 고친 줄 알았는데 지면에 안 나오는 일이 없다", async () => {
    const { body } = await openWith(
      withText(
        "auto-contents",
        textbookSemanticSchema.parse({
          activity: "tableOfContents",
          title: "차례",
          node: {
            kind: "references",
            entries: [{ key: "unit-1", label: "1 덧셈과 뺄셈" }],
          },
        }),
      ),
    );
    expect(body).toHaveAttribute("readonly");
    const text = screen.getByText(note);
    expect(text).toBeVisible();
    expect(body).toHaveAttribute("aria-describedby", text.id);
    // 읽기 전용 칸에 값이 들어와도 원고는 바뀌지 않는다 — «저장 전» 이 되지 않는다
    fireEvent.change(body, { target: { value: "고친 본문" } });
    expect(body).toHaveValue("처음 본문");
    expect(closing()).toBe(false);
    expect(
      screen.queryByRole("button", { name: "내용 수정" }),
    ).not.toBeInTheDocument();
  });

  it("구조가 없는 본문은 지금처럼 고칠 수 있고 안내도 없다", async () => {
    const { body, saveSection } = await openWith(withText("basic"));
    expect(body).not.toHaveAttribute("readonly");
    expect(screen.queryByText(note)).not.toBeInTheDocument();
    fireEvent.change(body, { target: { value: "고친 본문" } });
    expect(body).toHaveValue("고친 본문");
    fireEvent.click(screen.getByRole("button", { name: "이 구획 저장" }));
    await waitFor(() => expect(saveSection).toHaveBeenCalledOnce());
    expect(
      (saveSection.mock.calls as unknown as [Record<string, unknown>][])[0]![0],
    ).toMatchObject({ section: { blocks: [{ text: "고친 본문" }] } });
  });

  it("단원 도입 구조는 자동 단원 도입 틀에서만 지면을 정한다 — 다른 틀에서는 본문이 지면에 나오므로 본문 칸을 그대로 고친다", async () => {
    const intro = textbookSemanticSchema.parse({
      activity: "unitIntro",
      title: "평면도형",
      node: {
        kind: "unitIntro",
        question: "선은 어디까지 이어질까?",
        explanation: "선분, 반직선, 직선을 가른다.",
        goals: [],
        path: [],
        check: [],
      },
    });
    const { body } = await openWith(withText("basic", intro));
    expect(body).not.toHaveAttribute("readonly");
    expect(screen.queryByText(note)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "내용 수정" }),
    ).not.toBeInTheDocument();
  });
});

describe("교재 제작 첫 화면 — 만든 교재 목록 (2026-12-09 H1)", () => {
  const rows: BookSummary[] = [
    { ...book, bookId: "b-draft", title: "초안 책", status: "draft" },
    {
      ...book,
      bookId: "b-publishing",
      title: "조판 중 책",
      status: "publishing",
      activeEditionId: "edition-1",
    },
    {
      ...book,
      bookId: "b-published",
      title: "발행 책",
      status: "published",
      activeEditionId: "edition-1",
    },
  ];

  it("목록이 첫 화면이다 — 상태 열 · 오른쪽 위 «교재 만들기» · «직접 원고 만들기» 없음", async () => {
    render(
      <TextbookStudioView api={api({ listBooks: vi.fn(async () => rows) })} />,
    );
    const table = await screen.findByRole("table", { name: "만든 교재" });
    expect(
      within(table).getByRole("columnheader", { name: "상태" }),
    ).toBeVisible();
    for (const [title, status] of [
      ["초안 책", "초안"],
      ["조판 중 책", "조판 중"],
      ["발행 책", "발행"],
    ])
      expect(
        within(table).getByRole("row", { name: new RegExp(title) }),
      ).toHaveTextContent(status);
    expect(
      within(table).getByRole("button", { name: "이어서 만들기" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "교재 만들기" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "직접 원고 만들기" }),
    ).not.toBeInTheDocument();
    // 만들기 흐름은 누를 때 연다
    expect(
      screen.queryByRole("region", { name: "교재 만들기" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "교재 만들기" }));
    expect(
      await screen.findByRole("region", { name: "교재 만들기" }),
    ).toBeVisible();
    expect(screen.queryByRole("table", { name: "만든 교재" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(
      await screen.findByRole("table", { name: "만든 교재" }),
    ).toBeVisible();
  });

  it("만든 교재가 없으면 한 줄로 알린다", async () => {
    render(
      <TextbookStudioView api={api({ listBooks: vi.fn(async () => []) })} />,
    );
    expect(
      await screen.findByText(
        "아직 만든 교재가 없습니다. «교재 만들기»로 시작하세요.",
      ),
    ).toBeVisible();
  });

  it("«이어서 만들기»는 새로 예약하지 않고 열린 발행 요청의 번호 · 단계를 이어 쓴다 — 다른 탭의 조판을 그만두게 하지 않는다", async () => {
    const reserve = vi.fn();
    const open = {
      jobId: "job-open",
      status: "running" as const,
      issues: [],
      completedSteps: 2,
      totalSteps: 5,
    };
    const stepPublish = vi.fn(() => new Promise<never>(() => {}));
    const client = api({
      listBooks: vi.fn(async () => rows),
      readOpenJob: vi.fn(async () => open),
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
      stepPublish: stepPublish as unknown as TextbookStudioApi["stepPublish"],
    });
    render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() =>
      expect(stepPublish).toHaveBeenCalledWith("edition-1", "job-open"),
    );
    expect(reserve).not.toHaveBeenCalled();
    expect(client.readOpenJob).toHaveBeenCalledWith("edition-1");
    expect(screen.getByRole("list", { name: "조판 진행" })).toHaveTextContent(
      "PDF 조판 2/5",
    );
  });

  it("이어 갈 요청이 없으면 예약하지 않고 3단계에서 기다린다", async () => {
    const reserve = vi.fn();
    const client = api({
      listBooks: vi.fn(async () => rows),
      readOpenJob: vi.fn(async () => null),
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
    });
    render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    expect(await screen.findByText(/이어 갈 조판이 없습니다/)).toBeVisible();
    expect(screen.getByRole("button", { name: "PDF 만들기" })).toBeEnabled();
    expect(reserve).not.toHaveBeenCalled();
  });

  it("발행 교재는 잠긴 읽기 화면으로 열린다", async () => {
    const client = api({
      listBooks: vi.fn(async () => rows),
      openEdition: vi.fn(async () => editionOf("published")),
    });
    render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(
      within(within(table).getByRole("row", { name: /발행 책/ })).getByRole(
        "button",
        { name: "열기" },
      ),
    );
    expect(
      await screen.findByText(
        "발행되었거나 보관된 교재입니다. 원고를 고치려면 새 초안을 만드세요.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "PDF 만들기" }),
    ).not.toBeInTheDocument();
  });
});

const E1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const E2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const uuidRows: BookSummary[] = [
  {
    ...book,
    bookId: "b-a",
    title: "가 교재",
    status: "draft",
    isOwner: true,
    activeEditionId: E1,
  },
  {
    ...book,
    bookId: "b-b",
    title: "나 교재",
    status: "draft",
    isOwner: true,
    activeEditionId: E2,
  },
];
/** 가 교재가 조판 중 — «이어서 만들기» */
const resumeRows: BookSummary[] = [
  { ...uuidRows[0]!, status: "publishing" },
  uuidRows[1]!,
];
const editionB = (): EditionDetail => ({
  ...editionOf(),
  editionId: E2,
  bookId: "b-b",
  title: "나 교재",
});
const editionA = (): EditionDetail => ({
  ...editionOf(),
  editionId: E1,
  bookId: "b-a",
  title: "가 교재",
});
const openJobA = {
  jobId: "job-a",
  status: "running" as const,
  issues: [],
  completedSteps: 2,
  totalSteps: 5,
};

describe("codex 재검토 — 화면", () => {
  it("① 재개 조회를 기다리는 동안 «PDF 만들기» · «이 구획 빼기» · «교재 목록»이 잠기고 새 예약이 나가지 않는다", async () => {
    const open = deferred<typeof openJobA | null>();
    const reserve = vi.fn(() => new Promise<never>(() => {}));
    const preflight = vi.fn(async () => ({ ok: true, issues: [] }));
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition: vi.fn(async () => editionA()),
      readOpenJob: vi.fn(() => open.promise),
      preflight,
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
    });
    render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() => expect(client.readOpenJob).toHaveBeenCalledWith(E1));
    const bar = await screen.findByRole("group", { name: "교재 만들기 진행" });
    // 처리 중이라 PDF 단추 이름은 «PDF를 만들고 있습니다…»다 — 목록으로 가는 머리 단추 · 구획 빼기도 잠근다
    expect(within(bar).getByRole("button", { name: /^PDF/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "교재 목록" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 빼기" })).toBeDisabled();
    fireEvent.click(within(bar).getByRole("button", { name: /^PDF/ }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(preflight).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    // 이어 갈 요청이 없다고 오면 초안 3단계로 풀린다
    await act(async () => {
      open.resolve(null);
    });
    expect(
      await within(bar).findByRole("button", { name: "PDF 만들기" }),
    ).toBeEnabled();
    expect(reserve).not.toHaveBeenCalled();
  });

  it("③ 재개한 A 의 조판 실패가 주소로 연 B 화면에 뜨지 않는다", async () => {
    const step = deferred<never>();
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition: vi.fn(async (id: string) =>
        id === E2 ? editionB() : editionA(),
      ),
      readOpenJob: vi.fn(async () => openJobA),
      stepPublish: vi.fn(
        () => step.promise,
      ) as unknown as TextbookStudioApi["stepPublish"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() =>
      expect(client.stepPublish).toHaveBeenCalledWith(E1, "job-a"),
    );
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await findTitle("나 교재");
    await act(async () => {
      step.reject(new Error("가 교재 조판 실패"));
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByText(/가 교재 조판 실패/)).toBeNull();
    expect(screen.queryByText(/PDF를 만들지 못했습니다/)).toBeNull();
  });

  it("③ 재개한 A 의 조판 진행이 B 화면의 진행으로 뜨지 않는다", async () => {
    const step = deferred<typeof openJobA>();
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition: vi.fn(async (id: string) =>
        id === E2 ? editionB() : editionA(),
      ),
      readOpenJob: vi.fn(async () => openJobA),
      stepPublish: vi
        .fn()
        .mockImplementationOnce(() => step.promise)
        .mockImplementation(
          () => new Promise<never>(() => {}),
        ) as unknown as TextbookStudioApi["stepPublish"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() => expect(client.stepPublish).toHaveBeenCalled());
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await findTitle("나 교재");
    await act(async () => {
      step.resolve({ ...openJobA, completedSteps: 4 });
    });
    expect(screen.queryByText(/4\/5/)).toBeNull();
  });

  it("⑤ 주소로 판본을 읽는 동안 «교재 만들기»가 잠긴다", async () => {
    const reading = deferred<EditionDetail>();
    render(
      <TextbookStudioView
        api={api({
          listBooks: vi.fn(async () => uuidRows),
          openEdition: vi.fn(() => reading.promise),
        })}
        initialEditionId={E1}
      />,
    );
    await screen.findByRole("table", { name: "만든 교재" });
    expect(screen.getByRole("button", { name: "교재 만들기" })).toBeDisabled();
    await act(async () => {
      reading.resolve(editionA());
    });
    await findTitle("가 교재");
  });

  it("⑤ 늦은 주소 응답이 열어 둔 만들기 양식을 닫지 않는다", async () => {
    const reading = deferred<EditionDetail>();
    const client = api({
      listBooks: vi.fn(async () => uuidRows),
      openEdition: vi.fn(() => reading.promise),
    });
    const quickApi: QuickCreateApi = {
      listUnits: vi.fn(async () => ({
        units: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            label: "유리수와 소수",
            chapter: "수와 식",
            section: "유리수와 소수",
            problemCount: 12,
            conceptCount: 3,
          },
        ],
      })),
      create: vi.fn(),
    };
    const view = render(
      <TextbookStudioView api={client} quickApi={quickApi} />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "교재 만들기" }));
    await screen.findByRole("button", { name: "다음 — 구성 확인" });
    view.rerender(
      <TextbookStudioView
        api={client}
        quickApi={quickApi}
        initialEditionId={E1}
      />,
    );
    await act(async () => {
      reading.resolve(editionA());
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen.getByRole("button", { name: "다음 — 구성 확인" }),
    ).toBeVisible();
    expect(queryTitle("가 교재")).toBeNull();
  });
});

describe("codex 검토 f1f06135e — 화면", () => {
  const rows: BookSummary[] = [
    {
      ...book,
      bookId: "b-a",
      title: "가 교재",
      status: "draft",
      isOwner: true,
      activeEditionId: "edition-1",
    },
    {
      ...book,
      bookId: "b-b",
      title: "나 교재",
      status: "draft",
      isOwner: true,
      activeEditionId: "edition-2",
    },
  ];
  const quick = (overrides: Partial<QuickCreateApi> = {}): QuickCreateApi => ({
    listUnits: vi.fn(async () => ({
      units: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          label: "유리수와 소수",
          chapter: "수와 식",
          section: "유리수와 소수",
          problemCount: 12,
          conceptCount: 3,
        },
      ],
    })),
    create: vi.fn(),
    ...overrides,
  });

  it("막음 3 — 2단계 크게 보기가 서버 미리보기를 부른다", async () => {
    const preview = vi.fn(() => new Promise<never>(() => {}));
    render(
      <TextbookStudioView
        api={api({ listBooks: vi.fn(async () => rows) })}
        quickApi={quick({
          preview: preview as unknown as QuickCreateApi["preview"],
        })}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "교재 만들기" }));
    const next = await screen.findByRole("button", {
      name: "다음 — 구성 확인",
    });
    await waitFor(() => expect(next).toBeEnabled());
    fireEvent.click(next);
    await waitFor(() => expect(preview).toHaveBeenCalled(), { timeout: 2000 });
  });

  it("고칠 것 5 — 늦게 온 주소 판본 응답이 목록에서 연 판본을 덮지 않고, 열기 실패는 알린다", async () => {
    const deepLink = deferred<EditionDetail>();
    let failNext = false;
    const openEdition = vi.fn((id: string) =>
      failNext
        ? Promise.reject(new Error("판본을 읽지 못했습니다."))
        : id === E2
          ? Promise.resolve({
              ...editionOf(),
              editionId: E2,
              title: "나 교재",
            })
          : deepLink.promise,
    );
    render(
      <TextbookStudioView
        api={api({ listBooks: vi.fn(async () => uuidRows), openEdition })}
        initialEditionId={E1}
      />,
    );
    // 주소 조회가 실제로 시작됐다(UUID 가 아니면 주소를 읽지 않는다)
    expect(openEdition).toHaveBeenCalledWith(E1);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[1]!);
    await findTitle("나 교재");
    await act(async () => {
      deepLink.resolve(editionOf());
    });
    expect(getTitle("나 교재")).toBeVisible();
    expect(queryTitle("분수의 덧셈")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "교재 목록" }));
    const again = await screen.findByRole("table", { name: "만든 교재" });
    failNext = true;
    fireEvent.click(within(again).getAllByRole("button", { name: "열기" })[0]!);
    expect(await screen.findByText("판본을 읽지 못했습니다.")).toBeVisible();
  });

  it("고칠 것 6 — 목록 갱신의 늦은 응답이 그사이 지운 교재를 되살리지 않는다", async () => {
    const refresh = deferred<BookSummary[]>();
    const listBooks = vi
      .fn()
      .mockResolvedValueOnce(rows)
      .mockImplementationOnce(() => refresh.promise);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<TextbookStudioView api={api({ listBooks })} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    fireEvent.click(await screen.findByRole("button", { name: "교재 목록" }));
    const list = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(list).getByRole("button", { name: "가 교재 삭제" }));
    await waitFor(() => expect(within(list).queryByText("가 교재")).toBeNull());
    await act(async () => {
      refresh.resolve(rows);
    });
    expect(
      within(screen.getByRole("table", { name: "만든 교재" })).queryByText(
        "가 교재",
      ),
    ).toBeNull();
    confirm.mockRestore();
  });

  it("고칠 것 7 — 흐름의 PDF 조판 중에는 «이 구획 빼기» · «교재 목록»을 잠근다", async () => {
    const client = api({
      listBooks: vi.fn(async () => [
        { ...rows[0]!, status: "publishing" as const },
      ]),
      readOpenJob: vi.fn(async () => ({
        jobId: "job-open",
        status: "running" as const,
        issues: [],
        completedSteps: 1,
        totalSteps: 4,
      })),
      stepPublish: vi.fn(
        () => new Promise<never>(() => {}),
      ) as unknown as TextbookStudioApi["stepPublish"],
    });
    render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() => expect(client.stepPublish).toHaveBeenCalled());
    const bar = screen.getByRole("group", { name: "교재 만들기 진행" });
    expect(
      within(bar).getByRole("button", { name: "PDF를 만들고 있습니다…" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "이 구획 빼기" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "교재 목록" })).toBeDisabled();
  });

  it("고칠 것 8 — 판본을 여는 동안 «교재 만들기»를 잠그고, 공유 발행본의 «새 초안»은 주인에게만", async () => {
    const opening = deferred<EditionDetail>();
    const shared: BookSummary = {
      ...book,
      bookId: "b-shared",
      title: "남의 발행 교재",
      status: "published",
      isOwner: false,
      activeEditionId: "edition-1",
    };
    const openEdition = vi.fn().mockImplementationOnce(() => opening.promise);
    render(
      <TextbookStudioView
        api={api({ listBooks: vi.fn(async () => [shared]), openEdition })}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "열기" }));
    expect(screen.getByRole("button", { name: "교재 만들기" })).toBeDisabled();
    await act(async () => {
      opening.resolve(editionOf("published"));
    });
    await screen.findByText(/발행되었거나 보관된 교재입니다/);
    expect(screen.queryByRole("button", { name: "새 초안" })).toBeNull();
  });

  it("고칠 것 8 — 목록으로 돌아오면 만들기 양식이 아니라 목록이다", async () => {
    const created: QuickCreateResult = {
      conceptFormat: "dialogue",
      book: {
        id: "44444444-4444-4444-8444-444444444444",
        ownerId: "11111111-1111-4111-8111-111111111111",
        ownerName: "교사",
        isOwner: true,
        title: "새 교재",
        visibility: "private",
        sharedBranchId: null,
        archivedAt: null,
        createdAt: "2026-10-04T00:00:00.000Z",
        updatedAt: "2026-10-04T00:00:00.000Z",
        draftEditionId: "edition-1",
        latestPublishedEditionId: null,
      },
      problemCount: 8,
      conceptCount: 3,
      warnings: [],
    };
    render(
      <TextbookStudioView
        api={api({ listBooks: vi.fn(async () => rows) })}
        quickApi={quick({ create: vi.fn(async () => created) })}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "교재 만들기" }));
    const next = await screen.findByRole("button", {
      name: "다음 — 구성 확인",
    });
    await waitFor(() => expect(next).toBeEnabled());
    fireEvent.click(next);
    // 2단계가 담기 전 마지막 판 — 되돌릴 수 없음을 바 위에 알린다(2026-12-10)
    expect(
      await screen.findByText(
        /초안을 담으면 범위 · 구성 · 형태 · 순서를 바꿀 수 없습니다/,
      ),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "초안 담기" }));
    await screen.findByRole("group", { name: "고치는 구획" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "교재 목록" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "교재 목록" }));
    expect(
      await screen.findByRole("table", { name: "만든 교재" }),
    ).toBeVisible();
    expect(screen.queryByRole("region", { name: "교재 만들기" })).toBeNull();
  });
});

describe("codex 둘째 재검토 — 화면", () => {
  it("1) 조판 중을 모른 채 «초안»으로 열어도 «PDF 만들기»는 예약 전에 열린 요청을 묻고 이어 쓴다", async () => {
    const reserve = vi.fn();
    const preflight = vi.fn(async () => ({ ok: true, issues: [] }));
    const client = api({
      // /books/publishing 이 실패해 조판 중인 가 교재가 «초안»으로 보인다
      listBooks: vi.fn(async () => uuidRows),
      openEdition: vi.fn(async () => editionA()),
      readOpenJob: vi.fn(async () => openJobA),
      preflight,
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
      stepPublish: vi.fn(
        () => new Promise<never>(() => {}),
      ) as unknown as TextbookStudioApi["stepPublish"],
    });
    render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    await findTitle("가 교재");
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    await waitFor(() =>
      expect(client.stepPublish).toHaveBeenCalledWith(E1, "job-a"),
    );
    expect(client.readOpenJob).toHaveBeenCalledWith(E1);
    expect(reserve).not.toHaveBeenCalled();
    expect(preflight).not.toHaveBeenCalled();
  });

  it("1) 열린 요청을 확인하지 못하면 예약하지 않는다", async () => {
    const reserve = vi.fn();
    const client = api({
      listBooks: vi.fn(async () => uuidRows),
      openEdition: vi.fn(async () => editionA()),
      readOpenJob: vi.fn(async () => {
        throw new Error("잠시 뒤 다시 시도해 주세요.");
      }),
      preflight: vi.fn(async () => ({ ok: true, issues: [] })),
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
    });
    render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    await findTitle("가 교재");
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    expect(
      await screen.findByText(/조판 상태를 확인하지 못했습니다/),
    ).toBeVisible();
    expect(reserve).not.toHaveBeenCalled();
  });

  it("3) A 확정 중 주소로 B 열기가 실패하면 A 의 발행 결과가 그대로 반영된다", async () => {
    const finalize = deferred<PublishJob>();
    const openEdition = vi.fn(async (id: string) => {
      if (id === E2) throw new Error("판본을 읽지 못했습니다.");
      return editionA();
    });
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition,
      readOpenJob: vi.fn(async () => ({
        ...openJobA,
        status: "ready" as const,
      })),
      finalize: vi.fn(
        () => finalize.promise,
      ) as unknown as TextbookStudioApi["finalize"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() =>
      expect(client.finalize).toHaveBeenCalledWith(E1, "job-a"),
    );
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    expect(await screen.findByText("판본을 읽지 못했습니다.")).toBeVisible();
    const reads = openEdition.mock.calls.filter(([id]) => id === E1).length;
    await act(async () => {
      finalize.resolve({
        jobId: "job-a",
        status: "finalized",
        issues: [],
        completedSteps: 5,
        totalSteps: 5,
      });
    });
    expect(await screen.findByText(/PDF가 완성되었습니다/)).toBeVisible();
    // 발행본으로 판본을 다시 읽는다
    await waitFor(() =>
      expect(
        openEdition.mock.calls.filter(([id]) => id === E1).length,
      ).toBeGreaterThan(reads),
    );
  });

  it("4) 주소로 B 를 열면 A 의 진행 수치 · «이어서 만들고 있습니다» 알림이 B 에 남지 않는다", async () => {
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition: vi.fn(async (id: string) =>
        id === E2 ? editionB() : editionA(),
      ),
      readOpenJob: vi.fn(async () => openJobA),
      stepPublish: vi.fn(
        () => new Promise<never>(() => {}),
      ) as unknown as TextbookStudioApi["stepPublish"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() => expect(client.stepPublish).toHaveBeenCalled());
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await findTitle("나 교재");
    expect(screen.queryByText(/2\/5/)).toBeNull();
    expect(screen.queryByText(/이어서 만들고 있습니다/)).toBeNull();
  });

  it("4) A 의 늦은 사전 점검 실패가 주소로 연 B 에 뜨지 않는다", async () => {
    const checking = deferred<{ ok: boolean; issues: StudioIssue[] }>();
    const client = api({
      listBooks: vi.fn(async () => uuidRows),
      openEdition: vi.fn(async (id: string) =>
        id === E2 ? editionB() : editionA(),
      ),
      preflight: vi.fn(
        () => checking.promise,
      ) as unknown as TextbookStudioApi["preflight"],
    });
    const view = render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    await findTitle("가 교재");
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    await waitFor(() => expect(client.preflight).toHaveBeenCalled());
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await findTitle("나 교재");
    await act(async () => {
      checking.resolve({
        ok: false,
        issues: [{ severity: "error", message: "가 교재의 넘침" }],
      });
    });
    expect(screen.queryByText(/가 교재의 넘침/)).toBeNull();
    expect(
      screen.queryByText(/PDF를 만들기 전에 아래 항목을 확인해 주세요/),
    ).toBeNull();
  });
});

describe("codex 셋째 재검토 — 화면", () => {
  const E3 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3";
  const editionC = (): EditionDetail => ({
    ...editionOf(),
    editionId: E3,
    bookId: "b-c",
    title: "다 교재",
  });

  it("1) 예약에 «본 열린 요청»을 싣고, 그사이 다른 탭이 먼저 예약해 409 가 오면 그 요청을 이어 쓴다", async () => {
    const readOpenJob = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValue(openJobA);
    const reserve = vi.fn(async () => {
      throw new TextbookRequestError("다른 화면에서 만들고 있습니다.", 409, {
        openRequestId: "job-a",
      });
    });
    const client = api({
      listBooks: vi.fn(async () => uuidRows),
      openEdition: vi.fn(async () => editionA()),
      readOpenJob,
      preflight: vi.fn(async () => ({ ok: true, issues: [] })),
      reserve: reserve as unknown as TextbookStudioApi["reserve"],
      stepPublish: vi.fn(
        () => new Promise<never>(() => {}),
      ) as unknown as TextbookStudioApi["stepPublish"],
    });
    render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    await findTitle("가 교재");
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    await waitFor(() =>
      expect(client.stepPublish).toHaveBeenCalledWith(E1, "job-a"),
    );
    expect(reserve).toHaveBeenCalledOnce();
    expect((reserve.mock.calls[0] as unknown[])[3]).toBeNull();
  });

  it("2) B 응답을 기다리는 동안 A 가 끝나면 A 의 결과가 반영되고, B 가 실패하면 남은 A 를 다시 읽는다", async () => {
    const finalize = deferred<PublishJob>();
    const reading = deferred<EditionDetail>();
    const openEdition = vi.fn((id: string) =>
      id === E2 ? reading.promise : Promise.resolve(editionA()),
    );
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition,
      readOpenJob: vi.fn(async () => ({
        ...openJobA,
        status: "ready" as const,
      })),
      finalize: vi.fn(
        () => finalize.promise,
      ) as unknown as TextbookStudioApi["finalize"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() => expect(client.finalize).toHaveBeenCalled());
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await waitFor(() => expect(openEdition).toHaveBeenCalledWith(E2));
    await act(async () => {
      finalize.resolve({
        jobId: "job-a",
        status: "finalized",
        issues: [],
        completedSteps: 5,
        totalSteps: 5,
      });
    });
    expect(await screen.findByText(/PDF가 완성되었습니다/)).toBeVisible();
    const before = openEdition.mock.calls.filter(([id]) => id === E1).length;
    await act(async () => {
      reading.reject(new Error("판본을 읽지 못했습니다."));
    });
    await waitFor(() =>
      expect(
        openEdition.mock.calls.filter(([id]) => id === E1).length,
      ).toBeGreaterThan(before),
    );
    // 흐름 화면은 제목을 고정 바에 둔다 — A 가 그대로 남아 있다
    expect(
      within(screen.getByRole("group", { name: "교재 만들기 진행" })).getByText(
        "가 교재",
      ),
    ).toBeVisible();
  });

  it("3) 판본을 바꾸면 B 의 «PDF 만들기» · «교재 목록»은 A 의 조판에 잠기지 않는다", async () => {
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition: vi.fn(async (id: string) =>
        id === E2 ? editionB() : editionA(),
      ),
      readOpenJob: vi.fn(async (id: string) => (id === E1 ? openJobA : null)),
      stepPublish: vi.fn(
        () => new Promise<never>(() => {}),
      ) as unknown as TextbookStudioApi["stepPublish"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() => expect(client.stepPublish).toHaveBeenCalled());
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await findTitle("나 교재");
    expect(screen.getByRole("button", { name: "PDF 만들기" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "교재 목록" })).toBeEnabled();
  });

  it("4) 실패한 열기가 차례를 되돌려 늦은 A 응답이 C 를 덮지 않는다", async () => {
    const readingA = deferred<EditionDetail>();
    const openEdition = vi.fn((id: string) =>
      id === E1
        ? readingA.promise
        : id === E2
          ? Promise.reject(new Error("판본을 읽지 못했습니다."))
          : Promise.resolve(editionC()),
    );
    const client = api({ listBooks: vi.fn(async () => uuidRows), openEdition });
    const view = render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    expect(await screen.findByText("판본을 읽지 못했습니다.")).toBeVisible();
    view.rerender(<TextbookStudioView api={client} initialEditionId={E3} />);
    await findTitle("다 교재");
    await act(async () => {
      readingA.resolve(editionA());
    });
    expect(getTitle("다 교재")).toBeVisible();
    expect(queryTitle("가 교재")).toBeNull();
  });
});

describe("codex 넷째 재검토 — 화면", () => {
  const finalized = (jobId: string): PublishJob => ({
    jobId,
    status: "finalized",
    issues: [],
    completedSteps: 5,
    totalSteps: 5,
  });

  it("3) A 의 늦은 확정이 B 의 완료 표시를 지우지 않는다", async () => {
    const finalizeA = deferred<PublishJob>();
    let bReads = 0;
    const openEdition = vi.fn(async (id: string) => {
      if (id === E2) {
        bReads += 1;
        // B 를 연 뒤의 다시 읽기는 실패한다
        if (bReads > 1) throw new Error("판본을 읽지 못했습니다.");
        return editionB();
      }
      return editionA();
    });
    const client = api({
      listBooks: vi.fn(async () => resumeRows),
      openEdition,
      readOpenJob: vi.fn(async (id: string) => ({
        ...openJobA,
        jobId: id === E2 ? "job-b" : "job-a",
        status: "ready" as const,
      })),
      finalize: vi.fn((id: string) =>
        id === E2 ? Promise.resolve(finalized("job-b")) : finalizeA.promise,
      ) as unknown as TextbookStudioApi["finalize"],
    });
    const view = render(<TextbookStudioView api={client} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "이어서 만들기" }),
    );
    await waitFor(() =>
      expect(client.finalize).toHaveBeenCalledWith(E1, "job-a"),
    );
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    await findTitle("나 교재");
    fireEvent.click(screen.getByRole("button", { name: "PDF 만들기" }));
    expect(await screen.findByText(/PDF가 완성되었습니다/)).toBeVisible();
    await waitFor(() => expect(bReads).toBeGreaterThan(1));
    await act(async () => {
      finalizeA.resolve(finalized("job-a"));
    });
    await act(async () => {
      await Promise.resolve();
    });
    // B 는 발행된 채다 — «PDF 만들기»가 다시 열리지 않는다
    const again = screen.queryByRole("button", { name: "PDF 만들기" });
    if (again) expect(again).toBeDisabled();
  });

  it("4) 확정을 보낸 적 없는 초안에는 «발행은 완료되었습니다»가 뜨지 않는다", async () => {
    let aReads = 0;
    const openEdition = vi.fn(async (id: string) => {
      if (id === E2) throw new Error("판본을 읽지 못했습니다.");
      aReads += 1;
      if (aReads > 1) throw new Error("다시 읽지 못했습니다.");
      return editionA();
    });
    const client = api({ listBooks: vi.fn(async () => uuidRows), openEdition });
    const view = render(<TextbookStudioView api={client} />);
    const table = await screen.findByRole("table", { name: "만든 교재" });
    fireEvent.click(within(table).getAllByRole("button", { name: "열기" })[0]!);
    await findTitle("가 교재");
    view.rerender(<TextbookStudioView api={client} initialEditionId={E2} />);
    expect(await screen.findByText("판본을 읽지 못했습니다.")).toBeVisible();
    await waitFor(() => expect(aReads).toBeGreaterThan(1));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByText(/발행은 완료되었습니다/)).toBeNull();
  });
});
