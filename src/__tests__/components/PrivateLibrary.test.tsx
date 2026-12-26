import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  PrivateDocumentSummary,
  StoredLibraryKind,
} from "@/contracts/privateWorkspace.contract";
import { documentWorkflow } from "@/contracts/workspaceWorkflow.contract";
import PrivateLibrary from "@/components/unified/PrivateLibrary";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import { privateServer, sessionData } from "../fixtures/privateCloud";

// jsdom 은 `showModal()` 이 없다 — 작업실 시험(`UnifiedWorkspace.access`)과 같은 대역.
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
});
beforeEach(() => {
  showModal.mockClear();
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: showModal },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
const boardRow = (title: string) =>
  within(screen.getByRole("button", { name: `${title} 열기` }).closest("tr")!);
const boardItems: PrivateDocumentSummary[] = [
  {
    id: "alpha",
    kind: "draft",
    title: "Alpha 학습지",
    problemCount: 12,
    revision: 1,
    createdAt: "2026-09-01T00:00:00Z",
    updatedAt: "2026-09-01T00:00:00Z",
  },
  {
    id: "beta",
    kind: "draft",
    title: "beta 평가",
    problemCount: 4,
    revision: 1,
    createdAt: "2026-09-01T00:00:00Z",
    updatedAt: "2026-09-03T00:00:00Z",
  },
  {
    id: "gamma",
    kind: "extraction",
    title: "Gamma 추출 자료",
    problemCount: 25,
    revision: 1,
    createdAt: "2026-09-01T00:00:00Z",
    updatedAt: "2026-09-02T00:00:00Z",
  },
];
const boardProps = () => ({
  storageScope: "owner-a",
  canExport: true,
  canStudio: true,
  canBank: true,
  onOpenDraft: vi.fn(),
  onOpenExtraction: vi.fn(),
});
/**
 * 거르기 줄(2026-10-21 Wire C · Hi-fi H4) — 종류 · 태그 · 보기 · 정렬 드롭다운 넷 + 찾기 + 새로고침 + 결과 수.
 * 칩 줄 · 체크는 없다. «내 작업 중만»은 «보기 범위»의 항목이다.
 */
const filterBar = () => screen.getByRole("group", { name: "자료 거르기" });
const picker = (name: string) =>
  within(filterBar()).getByRole<HTMLSelectElement>("combobox", { name });
const choose = (name: string, value: string) =>
  fireEvent.change(picker(name), { target: { value } });
const options = (name: string) =>
  within(picker(name))
    .getAllByRole("option")
    .map((option) => option.textContent);
const workingOption = () =>
  options("보기 범위").find((text) => text?.startsWith("내 작업 중만"));
const shownCount = () =>
  within(filterBar()).getByRole("status").textContent?.replace(/\s+/g, " ");
const listResponse = (items: PrivateDocumentSummary[]) =>
  Response.json({ data: items, meta: { total: items.length } });
const titles = () =>
  within(screen.getByRole("table", { name: "저장한 자료 목록" }))
    .getAllByRole("button", { name: / 열기$/ })
    .map((button) => button.textContent);

describe("private library board", () => {
  it("keeps a saved page-order extraction in my working documents and resumes that stage", async () => {
    const working = {
      ...boardItems[2],
      title: "쪽 순서 작업",
      workflow: documentWorkflow("extraction", {
        data: { ...sessionData(), step: "order" },
      }),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse([working, boardItems[0]])),
    );
    const props = boardProps();
    render(<PrivateLibrary {...props} />);
    await screen.findByRole("button", { name: "쪽 순서 작업 열기" });
    expect(workingOption()).toBe("내 작업 중만 (1)");
    choose("보기 범위", "working");
    expect(titles()).toEqual(["쪽 순서 작업"]);
    expect(screen.getByText("쪽 순서")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "쪽 순서 작업 이어서 작업" }),
    );
    await waitFor(() =>
      expect(props.onOpenExtraction).toHaveBeenCalledExactlyOnceWith("gamma", {
        mode: "resume",
        workflow: { source: "extraction", step: "order" },
      }),
    );
  });

  it("keeps saved arithmetic output in its library category, outside autosaved work", async () => {
    const arithmetic: PrivateDocumentSummary = {
      ...boardItems[0],
      kind: "arithmeticSheet",
      title: "분수 연산 복습",
      workflow: { source: "arithmetic", step: "output" },
    };
    const working: PrivateDocumentSummary = {
      ...boardItems[1],
      workflow: { source: "bank", step: "review" },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse([arithmetic, working])),
    );
    const onOpenArithmetic = vi.fn();
    render(
      <PrivateLibrary
        {...boardProps()}
        canArithmetic
        onOpenArithmetic={onOpenArithmetic}
      />,
    );
    await screen.findByRole("button", { name: "분수 연산 복습 수정" });
    expect(
      screen.queryByRole("button", { name: "분수 연산 복습 이어서 작업" }),
    ).toBeNull();
    // «작업 중»은 종류가 아니라 보기 범위다 — 출력 단계로 저장한 연산은 거기 안 든다.
    expect(workingOption()).toBe("내 작업 중만 (1)");
    choose("보기 범위", "working");
    expect(
      screen.queryByRole("button", { name: "분수 연산 복습 열기" }),
    ).toBeNull();
    expect(options("자료 종류")).toContain("연산 연습지 (0)");
    choose("보기 범위", "all");
    expect(options("자료 종류")).toContain("연산 연습지 (1)");
    choose("자료 종류", "arithmeticSheet");
    expect(
      screen.getByRole("button", { name: "분수 연산 복습 수정" }),
    ).toHaveAttribute("title", "수정 · 출력 설정 열기");
    fireEvent.click(
      screen.getByRole("button", { name: "분수 연산 복습 수정" }),
    );
    await waitFor(() => expect(onOpenArithmetic).toHaveBeenCalledWith("alpha"));
  });
  it("separates working documents and resumes the saved stage while edit opens output", async () => {
    const working = {
      ...boardItems[0],
      ownerName: "김민지",
      workflow: { source: "bank" as const, step: "review" as const },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse([working, boardItems[1]])),
    );
    const props = boardProps();
    render(<PrivateLibrary {...props} />);
    await screen.findByRole("button", { name: "Alpha 학습지 이어서 작업" });
    expect(workingOption()).toBe("내 작업 중만 (1)");
    choose("보기 범위", "working");
    expect(screen.queryByRole("button", { name: "beta 평가 열기" })).toBeNull();
    expect(
      screen.getByText(
        "진행 단계가 기록된 내 자료입니다. ‘이어서 작업’은 기록된 단계로 엽니다.",
      ),
    ).toBeVisible();
    expect(screen.queryByText(/자동저장/)).toBeNull();
    const cells = boardRow(working.title).getAllByRole("cell");
    expect(cells).toHaveLength(8);
    const [, , title, , stage, author, , actions] = cells;
    expect(
      within(title).getByRole("button", { name: "Alpha 학습지 열기" }),
    ).toBeVisible();
    expect(title).not.toHaveTextContent(
      /2 문항 검토|이어서 작업|김민지|\(나\)/,
    );
    expect(stage).toHaveTextContent("2 문항 검토");
    expect(author).toHaveTextContent(working.ownerName);
    expect(author).toHaveTextContent("(나)");
    expect(author).not.toHaveTextContent(/학원에 (비)?공개/);
    fireEvent.click(
      within(stage).getByRole("button", { name: "Alpha 학습지 이어서 작업" }),
    );
    await waitFor(() =>
      expect(props.onOpenDraft).toHaveBeenCalledWith("alpha", {
        mode: "resume",
        workflow: working.workflow,
      }),
    );
    const edit = within(actions).getByRole("button", {
      name: "Alpha 학습지 수정",
    });
    await waitFor(() => expect(edit).toBeEnabled());
    fireEvent.click(edit);
    await waitFor(() =>
      expect(props.onOpenDraft).toHaveBeenLastCalledWith("alpha"),
    );
  });
  it("shows branch authors, separates colliding IDs, opens a private copy, and filters to mine", async () => {
    const mine = {
      ...boardItems[0],
      ownerId: "owner-a",
      ownerName: "김민지",
      visibility: "private" as const,
    };
    const colleague = {
      ...boardItems[0],
      ownerId: "owner-b",
      ownerName: "동료",
      visibility: "branch" as const,
      title: "공개 시험지",
    };
    const transport = vi.fn<typeof fetch>(async (url, init) => {
      if (init?.method === "POST")
        return Response.json({
          data: {
            ...colleague,
            id: "new-copy",
            ownerId: "owner-a",
            visibility: "private",
          },
        });
      return listResponse(
        String(url).includes("mine=true") ? [mine] : [mine, colleague],
      );
    });
    vi.stubGlobal("fetch", transport);
    const props = boardProps();
    render(<PrivateLibrary {...props} branchId="branch-a" />);
    expect(
      screen.getByRole("heading", { name: "우리학원 시험지" }),
    ).toBeVisible();
    const shared = await screen.findByRole("button", {
      name: "공개 시험지 사본으로 열기",
    });
    const sharedRow = within(shared.closest("tr")!);
    const sharedCells = sharedRow.getAllByRole("cell");
    expect(sharedCells).toHaveLength(8);
    expect(sharedCells[2]).toContainElement(shared);
    expect(sharedCells[2]).not.toHaveTextContent(/동료|학원에 공개/);
    expect(sharedCells[5]).toHaveTextContent(colleague.ownerName);
    expect(sharedCells[5]).toHaveTextContent("학원에 공개");
    expect(sharedCells[5]).not.toHaveTextContent("(나)");
    expect(sharedRow.queryByRole("button", { name: /삭제/ })).toBeNull();
    const ownCells = boardRow(mine.title).getAllByRole("cell");
    expect(ownCells[2]).not.toHaveTextContent(/김민지|\(나\)|학원에 비공개/);
    expect(ownCells[5]).toHaveTextContent(mine.ownerName);
    expect(ownCells[5]).toHaveTextContent("(나)");
    expect(ownCells[5]).toHaveTextContent("학원에 비공개");
    expect(
      within(ownCells[7]).getByRole("button", { name: "Alpha 학습지 정보" }),
    ).toBeVisible();
    fireEvent.click(shared);
    await waitFor(() =>
      expect(props.onOpenDraft).toHaveBeenCalledWith("new-copy"),
    );
    expect(
      transport.mock.calls.find(([, init]) => init?.method === "POST")?.[0],
    ).toBe("/api/library/documents/alpha?ownerId=owner-b");
    choose("보기 범위", "mine");
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "공개 시험지 사본으로 열기" }),
      ).toBeNull(),
    );
    expect(shownCount()).toBe("1개 중 1개");
  });

  it("drops shared rows and branch controls when membership changes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) =>
        listResponse(
          String(url).includes("mine=true")
            ? []
            : [{ ...boardItems[0], ownerId: "owner-b", ownerName: "동료" }],
        ),
      ),
    );
    const props = boardProps();
    const view = render(<PrivateLibrary {...props} branchId="branch-a" />);
    await screen.findByRole("cell", { name: /동료/ });
    view.rerender(<PrivateLibrary {...props} branchId={null} />);
    expect(screen.getByRole("heading", { name: "내 시험지" })).toBeVisible();
    expect(screen.queryByRole("cell", { name: /동료/ })).toBeNull();
    // 학원 소속이 아니면 «보기»는 둘 — 내 자료만은 없다(늘 내 자료만 받아 온다).
    expect(options("보기 범위")).toEqual(["내 자료 전체", "내 작업 중만 (0)"]);
  });

  it.each([null, "branch-a"])(
    "uses eight columns even for documents without a recorded stage (branch %s)",
    async (branchId) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => listResponse(boardItems)),
      );
      render(<PrivateLibrary {...boardProps()} branchId={branchId} />);
      const table = await screen.findByRole("table", {
        name: "저장한 자료 목록",
      });
      expect(
        within(table)
          .getAllByRole("columnheader")
          .map((cell) => cell.textContent),
      ).toEqual([
        "번호",
        "종류",
        "자료 이름",
        "문항 수",
        "진행 단계",
        "작성자",
        "최근 수정",
        "관리",
      ]);
      expect(boardRow("Alpha 학습지").getAllByRole("cell")).toHaveLength(8);
    },
  );

  it("shows counts, newest order and client-side search, kind and sorting without writes", async () => {
    const transport = vi.fn<typeof fetch>(async () => listResponse(boardItems));
    vi.stubGlobal("fetch", transport);
    render(<PrivateLibrary {...boardProps()} />);
    await screen.findByRole("table");
    expect(titles()).toEqual(["beta 평가", "Gamma 추출 자료", "Alpha 학습지"]);
    expect(shownCount()).toBe("3개");

    fireEvent.change(screen.getByRole("combobox", { name: "자료 정렬" }), {
      target: { value: "name" },
    });
    expect(titles()).toEqual(["Alpha 학습지", "beta 평가", "Gamma 추출 자료"]);
    fireEvent.change(screen.getByRole("combobox", { name: "자료 정렬" }), {
      target: { value: "count" },
    });
    expect(titles()).toEqual(["Gamma 추출 자료", "Alpha 학습지", "beta 평가"]);
    // 종류는 정렬과 같은 드롭다운 하나뿐이다(2026-10-21 Wire C) — 종류 칩 묶음은 없다.
    expect(
      screen.queryByRole("group", { name: "자료 종류별 보기" }),
    ).toBeNull();
    expect(options("자료 종류")).toContain("시험지 (2)");
    choose("자료 종류", "draft");
    expect(titles()).toEqual(["Alpha 학습지", "beta 평가"]);
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "  ALPHA  " } },
    );
    expect(titles()).toEqual(["Alpha 학습지"]);
    expect(shownCount()).toBe("3개 중 1개");
    // 종류 수는 검색까지 적용한 집합에서 센다 — 검색 뒤 추출 자료는 0.
    expect(options("자료 종류")).toContain("추출한 자료 (0)");
    choose("자료 종류", "extraction");
    expect(
      screen.getByRole("heading", { name: "조건에 맞는 자료가 없습니다" }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "자료 이름이나 종류 · 태그 · 보기를 바꿔 다시 찾아보세요.",
      ),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "검색 조건 초기화" }));
    // 초기화는 검색 · 종류 · 태그 · 보기를 처음으로 — 정렬은 그대로(문항 많은순).
    expect(picker("자료 정렬").value).toBe("count");
    expect(titles()).toEqual(["Gamma 추출 자료", "Alpha 학습지", "beta 평가"]);
    // 목록 읽기는 한 번 — 낸 기록(월말평가 M1 · `/api/exam-publications`)은 따로 읽는다.
    expect(
      transport.mock.calls.filter(
        ([url]) => !String(url).startsWith("/api/exam-publications"),
      ),
    ).toHaveLength(1);
    expect(
      transport.mock.calls.every(
        ([, init]) => !init?.method || init.method === "GET",
      ),
    ).toBe(true);
  });

  it("한 쪽에 20줄 — 쪽 넘김 · 번호는 이어지고 · 거르기를 바꾸면 1쪽으로(원장님 2026-12-26)", async () => {
    const many: PrivateDocumentSummary[] = Array.from(
      { length: 45 },
      (_, i) => ({
        id: `doc-${i}`,
        kind: i === 44 ? "extraction" : "draft",
        title: `시험지 ${String(i + 1).padStart(2, "0")}`,
        problemCount: 10,
        revision: 1,
        createdAt: "2026-09-01T00:00:00Z",
        updatedAt: `2026-09-01T00:${String(59 - i).padStart(2, "0")}:00Z`,
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async () => listResponse(many)),
    );
    render(<PrivateLibrary {...boardProps()} />);
    await screen.findByRole("table");
    expect(titles()).toHaveLength(20);
    expect(titles()[0]).toBe("시험지 01");
    expect(screen.getByText("45개 중 1–20 · 1 / 3쪽")).toBeVisible();
    expect(screen.getByRole("button", { name: "앞 쪽" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "다음 쪽" }));
    fireEvent.click(screen.getByRole("button", { name: "다음 쪽" }));
    expect(titles()).toEqual([
      "시험지 41",
      "시험지 42",
      "시험지 43",
      "시험지 44",
      "시험지 45",
    ]);
    expect(screen.getByText("45개 중 41–45 · 3 / 3쪽")).toBeVisible();
    expect(screen.getByRole("button", { name: "다음 쪽" })).toBeDisabled();
    // 번호 칸은 쪽을 넘어 이어진다
    expect(boardRow("시험지 41").getAllByRole("cell")[0]).toHaveTextContent(
      "41",
    );
    choose("자료 종류", "draft");
    expect(titles()).toHaveLength(20);
    expect(screen.getByText("44개 중 1–20 · 1 / 3쪽")).toBeVisible();
  });

  it("opens titles by keyboard, reports failures in the row and permits retry", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(boardItems)),
    );
    const props = boardProps();
    props.onOpenDraft.mockRejectedValueOnce(
      new Error("열기 실패: 다시 시도해 주세요."),
    );
    render(<PrivateLibrary {...props} />);
    const title = await screen.findByRole("button", {
      name: "Alpha 학습지 열기",
    });
    const user = userEvent.setup();
    title.focus();
    await user.keyboard("{Enter}");
    expect(
      await boardRow("Alpha 학습지").findByRole("alert"),
    ).toHaveTextContent("열기 실패");
    expect(title).toHaveFocus();
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        boardRow("Alpha 학습지").queryByRole("alert"),
      ).not.toBeInTheDocument(),
    );
    expect(props.onOpenDraft).toHaveBeenNthCalledWith(1, "alpha");
    expect(props.onOpenDraft).toHaveBeenNthCalledWith(2, "alpha");
  });

  // 원장님 2026-10-01 «개념 백지를 담아서 내 시험지에 저장하고 다음에 또 쓸수 있게»(26 §9 ⑾).
  it("lists a saved concept blank as «개념 백지», filters it and opens it in the concept blank tab", async () => {
    const blank: PrivateDocumentSummary = {
      id: "blank-1",
      kind: "conceptBlank",
      title: "합동 백지",
      problemCount: 30,
      revision: 2,
      createdAt: "2026-10-01T00:00:00Z",
      updatedAt: "2026-10-01T00:00:00Z",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse([...boardItems, blank])),
    );
    const props = { ...boardProps(), onOpenConceptBlank: vi.fn() };
    const { rerender } = render(<PrivateLibrary {...props} canConceptBlank />);
    await screen.findByRole("table");
    expect(boardRow("합동 백지").getByText("개념 백지")).toBeVisible();
    expect(options("자료 종류")).toContain("개념 백지 (1)");
    choose("자료 종류", "conceptBlank");
    expect(titles()).toEqual(["합동 백지"]);
    expect(
      screen.getByRole("button", { name: "합동 백지 수정" }),
    ).toHaveAttribute("title", "수정 · 개념 백지 열기");
    fireEvent.click(screen.getByRole("button", { name: "합동 백지 열기" }));
    await waitFor(() =>
      expect(props.onOpenConceptBlank).toHaveBeenCalledWith("blank-1"),
    );
    expect(props.onOpenDraft).not.toHaveBeenCalled();
    expect(props.onOpenExtraction).not.toHaveBeenCalled();

    // 개념 백지 메뉴가 없으면 열 수 없다(정보 · 삭제는 그대로)
    rerender(<PrivateLibrary {...props} canConceptBlank={false} />);
    expect(
      screen.queryByRole("button", { name: "합동 백지 열기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "합동 백지 정보" }),
    ).toBeEnabled();
  });

  it("caps a concept blank's new name at the sheet title limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        listResponse([
          {
            id: "blank-1",
            kind: "conceptBlank",
            title: "합동 백지",
            problemCount: 30,
            revision: 2,
            createdAt: "2026-10-01T00:00:00Z",
            updatedAt: "2026-10-01T00:00:00Z",
          },
        ]),
      ),
    );
    render(<PrivateLibrary {...boardProps()} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "합동 백지 정보" }),
    );
    expect(screen.getByRole("textbox", { name: "자료 이름" })).toHaveAttribute(
      "maxLength",
      "40",
    );
  });

  it("preserves both types and management actions when opening permissions are absent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(boardItems)),
    );
    const props = boardProps();
    render(
      <PrivateLibrary
        {...props}
        canExport={false}
        canStudio={false}
        onImport={vi.fn()}
      />,
    );
    await screen.findByRole("table");
    expect(
      screen.queryByRole("button", { name: /열기$/ }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("열기 권한 없음")).toHaveLength(3);
    expect(
      screen.getByRole("button", { name: "Gamma 추출 자료 정보" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Gamma 추출 자료 삭제" }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "작업 파일 불러오기" }),
    ).not.toBeInTheDocument();
    expect(props.onOpenDraft).not.toHaveBeenCalled();
    expect(props.onOpenExtraction).not.toHaveBeenCalled();
  });

  it("ignores an older list that finishes after a newer read and clears loading", async () => {
    const replies: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: RequestInfo | URL) =>
        // 낸 기록(월말평가 M1)은 이 시험의 대상이 아니다 — 바로 «없음»으로 답한다.
        String(url).startsWith("/api/exam-publications")
          ? Promise.resolve(new Response(null, { status: 404 }))
          : new Promise<Response>((resolve) => replies.push(resolve)),
      ),
    );
    const props = boardProps();
    render(<PrivateLibrary {...props} />);
    fireEvent(
      window,
      new CustomEvent("private-library-change", { detail: props.storageScope }),
    );
    expect(replies).toHaveLength(2);
    await act(async () => replies[1](listResponse([boardItems[1]])));
    expect(titles()).toEqual(["beta 평가"]);
    expect(
      screen.queryByText("저장한 자료를 불러오는 중입니다…"),
    ).not.toBeInTheDocument();
    await act(async () => replies[0](listResponse([boardItems[0]])));
    expect(titles()).toEqual(["beta 평가"]);
  });

  // 느린 첫 읽기 중에 창을 오가면 매번 새로 읽느라 첫 목록이 끝없이 밀렸다(2026-12-26).
  it("첫 응답을 기다리는 사이 다른 탭에서 저장하고 돌아오면 끝난 뒤 한 번 더 읽는다", async () => {
    const gate = Promise.withResolvers<Response>();
    const reads = vi
      .fn()
      .mockReturnValueOnce(gate.promise)
      .mockImplementation(async () =>
        listResponse([
          boardItems[0]!,
          { ...boardItems[1]!, title: "옆 탭에서 저장" },
        ]),
      );
    vi.stubGlobal("fetch", reads);
    render(<PrivateLibrary {...boardProps()} canExport={false} />);
    fireEvent(document, new Event("visibilitychange"));
    fireEvent.focus(window);
    expect(reads).toHaveBeenCalledTimes(1);
    await act(async () => gate.resolve(listResponse([boardItems[0]!])));
    expect(await screen.findByText("옆 탭에서 저장")).toBeVisible();
    expect(reads).toHaveBeenCalledTimes(2);
  });
  it("does not restart a pending read when the window regains focus", async () => {
    const replies: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: RequestInfo | URL) =>
        String(url).startsWith("/api/exam-publications")
          ? Promise.resolve(new Response(null, { status: 404 }))
          : new Promise<Response>((resolve) => replies.push(resolve)),
      ),
    );
    render(<PrivateLibrary {...boardProps()} />);
    fireEvent(window, new Event("focus"));
    fireEvent(window, new Event("focus"));
    expect(replies).toHaveLength(1);
    await act(async () => replies[0](listResponse([boardItems[0]])));
    expect(titles()).toEqual(["Alpha 학습지"]);
    // 다 읽은 뒤에 돌아오면 조용히 다시 읽는다.
    fireEvent(window, new Event("focus"));
    expect(replies).toHaveLength(2);
  });

  it("keeps the rows on screen while the owner reloads the list", async () => {
    const replies: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: RequestInfo | URL) =>
        String(url).startsWith("/api/exam-publications")
          ? Promise.resolve(new Response(null, { status: 404 }))
          : new Promise<Response>((resolve) => replies.push(resolve)),
      ),
    );
    render(<PrivateLibrary {...boardProps()} />);
    await act(async () => replies[0](listResponse([boardItems[0]])));
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    expect(screen.getByText("저장한 자료를 불러오는 중입니다…")).toBeVisible();
    expect(titles()).toEqual(["Alpha 학습지"]);
    await act(async () => replies[1](listResponse([boardItems[1]])));
    expect(titles()).toEqual(["beta 평가"]);
  });

  // 다시 읽는 동안에도 줄이 보이므로 그때 지울 수 있다 — 먼저 간 읽기를 버리되 «불러오는 중»에 갇히지 않는다.
  it("finishes loading when a row is deleted during a reload", async () => {
    const replies: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: RequestInfo | URL, init?: RequestInit) => {
        if (String(url).startsWith("/api/exam-publications"))
          return Promise.resolve(new Response(null, { status: 404 }));
        if (init?.method === "DELETE")
          return Promise.resolve(Response.json({ data: { ok: true } }));
        return new Promise<Response>((resolve) => replies.push(resolve));
      }),
    );
    render(<PrivateLibrary {...boardProps()} />);
    await act(async () => replies[0](listResponse(boardItems)));
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    expect(replies).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Alpha 학습지 삭제" }));
    const dialog = await screen.findByRole("dialog");
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: /삭제/ }));
    });
    await waitFor(() => expect(titles()).not.toContain("Alpha 학습지"));
    // 지우기 전에 떠난 읽기는 버린다 — 지운 줄이 되살아나지 않는다.
    await act(async () => replies[1](listResponse(boardItems)));
    expect(titles()).not.toContain("Alpha 학습지");
    // 대신 다시 읽어 끝을 맺는다.
    expect(replies).toHaveLength(3);
    await act(async () => replies[2](listResponse(boardItems.slice(1))));
    expect(
      screen.queryByText("저장한 자료를 불러오는 중입니다…"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "새로고침" })).toBeEnabled();
  });

  it("discards the old account immediately and ignores its delayed refresh", async () => {
    let release!: (response: Response) => void;
    let hold = false;
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (_input, init) => {
        const owner = new Headers(init?.headers).get("x-workspace-owner");
        if (owner === "owner-b") return listResponse([boardItems[1]]);
        if (hold)
          return new Promise<Response>((resolve) => {
            release = resolve;
          });
        return listResponse([boardItems[0]]);
      }),
    );
    const props = boardProps();
    const { rerender } = render(<PrivateLibrary {...props} />);
    await screen.findByRole("button", { name: "Alpha 학습지 열기" });
    hold = true;
    fireEvent(window, new Event("focus"));
    rerender(<PrivateLibrary {...props} storageScope="owner-b" />);
    expect(
      screen.queryByRole("button", { name: "Alpha 학습지 열기" }),
    ).not.toBeInTheDocument();
    await screen.findByRole("button", { name: "beta 평가 열기" });
    await act(async () => release(listResponse([boardItems[0]])));
    expect(titles()).toEqual(["beta 평가"]);
  });
});

describe("private library", () => {
  it("lists both kinds, opens stable IDs, and waits for persisted rename/delete results", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await client.save(
      "worksheet",
      "draft",
      "내 시험지",
      { problems: [] },
      null,
    );

    await client.save(
      "source",
      "extraction",
      "추출 원본",
      { data: sessionData(), assets: {} },
      null,
    );
    vi.stubGlobal("fetch", server.transport);
    const openDraft = vi.fn();
    const openExtraction = vi.fn();
    const deleted = vi.fn();
    render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={openDraft}
        onOpenExtraction={openExtraction}
        onDeleted={deleted}
      />,
    );
    await screen.findByRole("button", { name: "추출 원본 열기" });
    fireEvent.click(
      boardRow("추출 원본").getByRole("button", { name: /열기$/ }),
    );
    expect(openExtraction).toHaveBeenCalledWith("source");
    fireEvent.click(
      boardRow("내 시험지").getByRole("button", { name: /열기$/ }),
    );
    expect(openDraft).toHaveBeenCalledWith("worksheet");
    await waitFor(() =>
      expect(
        boardRow("추출 원본").getByRole("button", {
          name: "추출 원본 정보",
        }),
      ).toBeEnabled(),
    );
    fireEvent.click(
      boardRow("추출 원본").getByRole("button", {
        name: "추출 원본 정보",
      }),
    );
    // 추출 자료는 이름을 200자까지 — 시험지(80자)와 다르다. 창으로 옮겨도 그대로.
    expect(screen.getByRole("textbox", { name: "자료 이름" })).toHaveAttribute(
      "maxLength",
      "200",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "자료 이름" }), {
      target: { value: "바꾼 원본" },
    });
    fireEvent.click(screen.getByRole("button", { name: "이름 저장" }));
    await screen.findByRole("button", { name: "바꾼 원본 열기" });
    expect(server.documents.get("owner-a:source")?.title).toBe("바꾼 원본");
    fireEvent.click(
      boardRow("바꾼 원본").getByRole("button", { name: "바꾼 원본 삭제" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "삭제 확인" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "바꾼 원본 열기" }),
      ).not.toBeInTheDocument(),
    );
    expect(deleted).toHaveBeenCalledWith(
      expect.objectContaining({ id: "source", revision: 2 }),
    );
    expect(server.documents.has("owner-a:source")).toBe(false);
  });
  it("keeps library-only rename/delete available while editor and studio actions remain hidden", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await client.save(
      "worksheet",
      "draft",
      "읽기 자료",
      { problems: [] },
      null,
    );
    vi.stubGlobal("fetch", server.transport);
    render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport={false}
        canStudio={false}
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
      />,
    );
    await screen.findByText("읽기 자료");
    expect(
      screen.queryByRole("button", { name: /열기$/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "읽기 자료 정보" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "작업 파일 불러오기" }),
    ).not.toBeInTheDocument();
    await client.rename("worksheet", "다른 기기 변경", 1);
    fireEvent.click(screen.getByRole("button", { name: "읽기 자료 삭제" }));
    fireEvent.click(screen.getByRole("button", { name: "삭제 확인" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "다른 창이나 기기",
    );
    expect(server.documents.has("owner-a:worksheet")).toBe(true);
  });
  it("shows helpful loading, empty and failed-list states with retry", async () => {
    const server = privateServer();
    server.fail(503);
    vi.stubGlobal("fetch", server.transport);
    render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
      />,
    );
    expect(screen.getByText("저장한 자료를 불러오는 중입니다…")).toBeVisible();
    await screen.findByRole("alert");
    expect(
      screen.queryByText("아직 저장한 자료가 없어요"),
    ).not.toBeInTheDocument();
    server.fail(0);
    fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    expect(await screen.findByText("아직 저장한 자료가 없어요")).toBeVisible();
  });

  it("offers the new worksheet action from a genuinely empty library", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse([])),
    );
    const onNew = vi.fn();
    render(<PrivateLibrary {...boardProps()} onNew={onNew} />);
    await screen.findByRole("heading", { name: "아직 저장한 자료가 없어요" });
    fireEvent.click(screen.getByRole("button", { name: "새 시험지 만들기" }));
    expect(onNew).toHaveBeenCalledOnce();
  });
});

/**
 * 2026-09-19 원장님 «내 시험지 삭제 시에 카드가 늘어나지 말고 덧씌우기 같은 이중창 같은 형식으로».
 * 확인 문구가 카드 **안에** 펼쳐지면 카드가 길어져 옆 카드와 높이가 어긋났다. 이제는 작업실의
 * `<dialog>` 를 `showModal()` 로 띄운다 — 카드 높이가 그대로인 것은 브라우저에서 잰다(jsdom 은
 * 배치를 안 한다). 여기서는 «문구가 카드 밖 모달에만 있는가»와 닫기·초점·잠금·오류를 지킨다.
 */
describe("private library delete confirmation dialog", () => {
  async function seeded(wrap?: (transport: typeof fetch) => typeof fetch) {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await client.save(
      "worksheet",
      "draft",
      "오늘 수학 학습지",
      { problems: [] },
      null,
    );
    vi.stubGlobal("fetch", wrap ? wrap(server.transport) : server.transport);
    const deleted = vi.fn();
    render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        onDeleted={deleted}
      />,
    );
    await screen.findByRole("button", { name: "오늘 수학 학습지 열기" });
    const row = screen
      .getByRole("button", { name: "오늘 수학 학습지 열기" })
      .closest("tr")!;
    const trigger = within(row).getByRole("button", {
      name: "오늘 수학 학습지 삭제",
    });
    await waitFor(() => expect(trigger).toBeEnabled());
    const open = () => {
      trigger.focus();
      fireEvent.click(trigger);
      return screen.getByRole("dialog", {
        name: "‘오늘 수학 학습지’ 자료를 삭제할까요?",
      });
    };
    return { server, row, trigger, open, deleted };
  }

  it("opens a modal dialog instead of expanding the row", async () => {
    const { row, open } = await seeded();
    const dialog = open();
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(dialog).toHaveAttribute("open");
    expect(row.contains(dialog)).toBe(false);
    expect(within(row).queryByText(/삭제할까요/)).not.toBeInTheDocument();
    expect(
      within(row).queryByRole("button", { name: "삭제 확인" }),
    ).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "취소" })).toHaveFocus();
    expect(
      within(dialog).getByRole("button", { name: "삭제 확인" }),
    ).toBeEnabled();
  });

  it("closes on cancel, Esc and backdrop and returns focus to the delete button", async () => {
    const { server, trigger, open } = await seeded();
    fireEvent.click(within(open()).getByRole("button", { name: "취소" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    const escape = new Event("cancel", { cancelable: true });
    fireEvent(open(), escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    const dialog = open();
    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({
      x: 300,
      y: 200,
      left: 300,
      top: 200,
      right: 870,
      bottom: 420,
      width: 570,
      height: 220,
      toJSON: () => ({}),
    });
    fireEvent.pointerDown(dialog, { clientX: 40, clientY: 40 });
    fireEvent.click(dialog, { clientX: 40, clientY: 40 });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(server.documents.has("owner-a:worksheet")).toBe(true);
  });

  it("calls the existing delete, locks the dialog while pending and shows progress inside it", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { server, row, open, deleted } = await seeded(
      (transport) => async (input, init) => {
        if (init?.method === "DELETE") await gate;
        return transport(input, init);
      },
    );
    const dialog = open();
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제 확인" }));
    expect(await within(dialog).findByRole("status")).toHaveTextContent(
      "처리 중…",
    );
    expect(within(row).queryByRole("status")).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "삭제 확인" }),
    ).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "취소" })).toBeDisabled();
    // 처리 중에는 Esc 로도 닫지 않는다 — 결과(오류)를 볼 자리를 남긴다.
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(screen.getByRole("dialog")).toBe(dialog);
    release();
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "오늘 수학 학습지 열기" }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deleted).toHaveBeenCalledWith(
      expect.objectContaining({ id: "worksheet" }),
    );
    expect(server.documents.has("owner-a:worksheet")).toBe(false);
  });

  it("keeps the dialog open and shows the failure inside it", async () => {
    const { server, row, open } = await seeded();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await client.rename("worksheet", "다른 기기 변경", 1);
    const dialog = open();
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제 확인" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "다른 창이나 기기",
    );
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(within(row).queryByRole("alert")).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "삭제 확인" }),
    ).toBeEnabled();
    expect(server.documents.has("owner-a:worksheet")).toBe(true);
  });

  /**
   * 2026-09-19 원장님 결정(리드 추가 지시) — «정보»도 삭제와 같은 겹쳐 뜨는 창으로.
   * 창 안에 지금의 입력칸(라벨 «자료 이름», 시험지 80자·추출 자료 200자)과 [취소][이름 저장].
   */
  describe("rename dialog", () => {
    const renameTrigger = (row: HTMLElement) =>
      within(row).getByRole("button", {
        name: "오늘 수학 학습지 정보",
      });
    const openRename = (row: HTMLElement) => {
      const trigger = renameTrigger(row);
      trigger.focus();
      fireEvent.click(trigger);
      return screen.getByRole("dialog", { name: "시험지 정보" });
    };

    it("opens a modal with the current name selected instead of expanding the row", async () => {
      const { row } = await seeded();
      const dialog = openRename(row);
      expect(showModal).toHaveBeenCalledTimes(1);
      expect(row.contains(dialog)).toBe(false);
      expect(within(row).queryByRole("textbox")).not.toBeInTheDocument();
      const input = within(dialog).getByRole("textbox", {
        name: "자료 이름",
      }) as HTMLInputElement;
      expect(input).toHaveValue("오늘 수학 학습지");
      expect(input).toHaveAttribute("maxLength", "80");
      expect(input).toHaveFocus();
      expect([input.selectionStart, input.selectionEnd]).toEqual([
        0,
        "오늘 수학 학습지".length,
      ]);
      expect(
        within(dialog)
          .getAllByRole("button")
          .map((button) => button.textContent),
      ).toEqual(["취소", "이름 저장"]);
    });

    it("locks save for a blank name", async () => {
      const { server, row } = await seeded();
      const dialog = openRename(row);
      fireEvent.change(within(dialog).getByRole("textbox"), {
        target: { value: "  " },
      });
      expect(
        within(dialog).getByRole("button", { name: "이름 저장" }),
      ).toBeDisabled();
      fireEvent.submit(within(dialog).getByRole("textbox"));
      expect(server.documents.get("owner-a:worksheet")?.title).toBe(
        "오늘 수학 학습지",
      );
    });

    it("saves on Enter, locks while pending and closes on success", async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { server, row } = await seeded(
        (transport) => async (input, init) => {
          if (init?.method === "PATCH") await gate;
          return transport(input, init);
        },
      );
      const dialog = openRename(row);
      const input = within(dialog).getByRole("textbox");
      fireEvent.change(input, { target: { value: "  1학기 기말  " } });
      fireEvent.submit(input);
      expect(await within(dialog).findByRole("status")).toHaveTextContent(
        "처리 중…",
      );
      expect(within(row).queryByRole("status")).not.toBeInTheDocument();
      expect(
        within(dialog).getByRole("button", { name: "이름 저장" }),
      ).toBeDisabled();
      expect(
        within(dialog).getByRole("button", { name: "취소" }),
      ).toBeDisabled();
      fireEvent(dialog, new Event("cancel", { cancelable: true }));
      expect(screen.getByRole("dialog")).toBe(dialog);
      release();
      await screen.findByRole("button", { name: "1학기 기말 열기" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(server.documents.get("owner-a:worksheet")?.title).toBe(
        "1학기 기말",
      );
      expect(
        screen.getByRole("button", { name: "1학기 기말 정보" }),
      ).toHaveFocus();
    });

    it("keeps the dialog open and shows the failure inside it", async () => {
      const { server, row } = await seeded();
      const client = new PrivateCloudClient("owner-a", server.transport);
      await client.rename("worksheet", "다른 기기 변경", 1);
      const dialog = openRename(row);
      fireEvent.change(
        within(dialog).getByRole("textbox", { name: "자료 이름" }),
        { target: { value: "새 제목" } },
      );
      fireEvent.click(
        within(dialog).getByRole("button", { name: "이름 저장" }),
      );
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "다른 창이나 기기",
      );
      expect(screen.getByRole("dialog")).toBe(dialog);
      expect(within(row).queryByRole("alert")).not.toBeInTheDocument();
    });

    it("closes on cancel, Esc and backdrop and returns focus to the rename button", async () => {
      const { server, row } = await seeded();
      fireEvent.click(
        within(openRename(row)).getByRole("button", { name: "취소" }),
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(renameTrigger(row)).toHaveFocus();

      const escape = new Event("cancel", { cancelable: true });
      fireEvent(openRename(row), escape);
      expect(escape.defaultPrevented).toBe(true);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(renameTrigger(row)).toHaveFocus();

      const dialog = openRename(row);
      vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({
        x: 300,
        y: 200,
        left: 300,
        top: 200,
        right: 870,
        bottom: 420,
        width: 570,
        height: 220,
        toJSON: () => ({}),
      });
      fireEvent.pointerDown(dialog, { clientX: 40, clientY: 40 });
      fireEvent.click(dialog, { clientX: 40, clientY: 40 });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(renameTrigger(row)).toHaveFocus();
      expect(server.documents.get("owner-a:worksheet")?.title).toBe(
        "오늘 수학 학습지",
      );
    });
  });

  /**
   * 브라우저에서 잰 결함(2026-09-19): 모달 창에서 Tab 이 마지막 단추를 지나면 초점이 주소창으로
   * 나갔다가 돌아온다 — 그때 `window` 의 focus 가 목록을 다시 읽는데, 그동안 격자를 «불러오는 중»
   * 으로 **바꿔 끼워** 카드와 그 안의 확인 창이 통째로 사라졌다. 자동 저장이 쏘는
   * `private-library-change` 도 같다. 뒤에서 다시 읽는 동안에는 카드를 그대로 둔다.
   */
  it("keeps the dialog while the list refreshes in the background", async () => {
    let release!: () => void;
    let hold = false;
    let lists = 0;
    const { open } = await seeded((transport) => async (input, init) => {
      if (String(input).startsWith("/api/library/documents?")) {
        lists++;
        if (hold)
          await new Promise<void>((resolve) => {
            release = resolve;
          });
      }
      return transport(input, init);
    });
    expect(lists).toBe(1);
    const dialog = open();
    hold = true;
    fireEvent(window, new Event("focus"));
    await waitFor(() => expect(release).toBeTypeOf("function"));
    expect(
      screen.queryByText("저장한 자료를 불러오는 중입니다…"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBe(dialog);
    hold = false;
    release();
    window.dispatchEvent(
      new CustomEvent("private-library-change", { detail: "owner-a" }),
    );
    await waitFor(() => expect(lists).toBe(3));
    await screen.findByRole("button", { name: "오늘 수학 학습지 열기" });
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(within(dialog).getByRole("button", { name: "취소" })).toBeEnabled();
  });

  it("still shows progress when the owner presses refresh", async () => {
    await seeded();
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    expect(screen.getByText("저장한 자료를 불러오는 중입니다…")).toBeVisible();
    // 읽는 동안 새로고침은 꺼진다 — 겹쳐 읽지 않는다.
    expect(screen.getByRole("button", { name: "새로고침" })).toBeDisabled();
    await screen.findByRole("button", { name: "오늘 수학 학습지 열기" });
    expect(screen.getByRole("button", { name: "새로고침" })).toBeEnabled();
  });

  it("preserves an open dialog across a new remote revision without confirming unseen changes", async () => {
    const { server, open } = await seeded();
    const dialog = open();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await act(async () => {
      await client.rename("worksheet", "다른 기기 변경", 1);
      window.dispatchEvent(new Event("focus"));
    });
    await screen.findByRole("button", { name: "다른 기기 변경 열기" });
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(within(dialog).getByRole("heading")).toHaveTextContent(
      "오늘 수학 학습지",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제 확인" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "다른 창이나 기기",
    );
    expect(server.documents.get("owner-a:worksheet")?.revision).toBe(2);
    expect(server.documents.has("owner-a:worksheet")).toBe(true);
  });

  it.each(["rename", "delete"] as const)(
    "does not let a stale list undo a successful %s",
    async (action) => {
      let hold = false;
      let release!: () => void;
      const { row, open } = await seeded((transport) => async (input, init) => {
        const response = await transport(input, init);
        if (hold && String(input).startsWith("/api/library/documents?")) {
          hold = false;
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        }
        return response;
      });
      hold = true;
      fireEvent(window, new Event("focus"));
      await waitFor(() => expect(release).toBeTypeOf("function"));
      if (action === "rename") {
        fireEvent.click(
          within(row).getByRole("button", {
            name: "오늘 수학 학습지 정보",
          }),
        );
        fireEvent.change(screen.getByRole("textbox", { name: "자료 이름" }), {
          target: { value: "확정한 새 이름" },
        });
        fireEvent.click(screen.getByRole("button", { name: "이름 저장" }));
        await screen.findByRole("button", { name: "확정한 새 이름 열기" });
      } else {
        fireEvent.click(
          within(open()).getByRole("button", { name: "삭제 확인" }),
        );
        await screen.findByRole("heading", {
          name: "아직 저장한 자료가 없어요",
        });
      }
      await act(async () => release());
      expect(
        screen.queryByRole("button", { name: "오늘 수학 학습지 열기" }),
      ).not.toBeInTheDocument();
      if (action === "rename")
        expect(
          screen.getByRole("button", { name: "확정한 새 이름 열기" }),
        ).toBeVisible();
      else expect(screen.queryByRole("table")).not.toBeInTheDocument();
    },
  );
});

/**
 * 2026-10-16 외부 검토(codex) — «종류»와 «작업 중»을 한 줄에 두어 5건이 8처럼 읽혔고(P2),
 * 종류 단추와 «종류» 드롭다운이 같은 값을 덮어써 교집합을 못 골랐다(P2). 종류 네 개의 합이 전체이고,
 * 작업 중은 종류와 따로 고르며(2026-10-21 부터 «보기 범위»의 항목), 종류 × 작업 중 × 검색 × 내 자료는 교집합이다.
 */
describe("private library kinds · status · intersections (2026-10-16 review)", () => {
  const five: PrivateDocumentSummary[] = [
    {
      ...boardItems[0],
      id: "d1",
      title: "시험지 작업 중",
      workflow: { source: "bank", step: "review" },
    },
    {
      ...boardItems[1],
      id: "d2",
      title: "시험지 출력 단계",
      workflow: { source: "bank", step: "output" },
    },
    {
      ...boardItems[2],
      id: "x1",
      title: "추출 작업 중",
      workflow: { source: "extraction", step: "crop" },
    },
    { ...boardItems[2], id: "x2", title: "추출 기록 없음" },
    {
      id: "b1",
      kind: "conceptBlank",
      title: "개념 백지 하나",
      problemCount: 30,
      revision: 1,
      createdAt: "2026-09-01T00:00:00Z",
      updatedAt: "2026-09-04T00:00:00Z",
    },
  ];
  it("sums the four kinds to the whole (5 documents · 3 working ≠ 8) and keeps working apart from the kinds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(five)),
    );
    render(
      <PrivateLibrary
        {...boardProps()}
        onOpenConceptBlank={vi.fn()}
        canConceptBlank
      />,
    );
    await screen.findByRole("table");
    expect(options("자료 종류")).toEqual([
      "전체 자료 (5)",
      "시험지 (2)",
      "연산 연습지 (0)",
      "추출한 자료 (2)",
      "개념 백지 (1)",
      // «담은 곳»(2026-12-09) — 시험지가 기록한 출처 길
      "문제은행에서 (2)",
      "문제 추출에서 (0)",
    ]);
    expect(picker("보기 범위").value).toBe("all");
    expect(workingOption()).toBe("내 작업 중만 (3)");
    expect(screen.queryByRole("button", { name: /^작업 중/ })).toBeNull();
  });

  it("«담은 곳» — 시험지 줄에 출처 표지, 종류 칸의 «담은 곳»으로 거른다 · 기록이 없으면 표지 없음(2026-12-09)", async () => {
    const mixed: PrivateDocumentSummary[] = [
      ...five,
      {
        ...boardItems[0],
        id: "d3",
        title: "추출에서 담은 시험지",
        workflow: { source: "extraction", step: "output" },
      },
      { ...boardItems[0], id: "d4", title: "기록 없는 옛 시험지" },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(mixed)),
    );
    render(
      <PrivateLibrary
        {...boardProps()}
        onOpenConceptBlank={vi.fn()}
        canConceptBlank
      />,
    );
    await screen.findByRole("table");
    const rowOf = (title: string) =>
      within(screen.getByText(title, { selector: "button" }).closest("tr")!);
    expect(rowOf("시험지 작업 중").getByText("문제은행")).toBeVisible();
    expect(rowOf("추출에서 담은 시험지").getByText("문제 추출")).toBeVisible();
    expect(rowOf("기록 없는 옛 시험지").queryByText("문제은행")).toBeNull();
    expect(rowOf("기록 없는 옛 시험지").queryByText("문제 추출")).toBeNull();
    // 추출한 자료 자체에는 «담은 곳» 표지가 없다(종류가 곧 출처)
    expect(rowOf("추출 작업 중").queryByText("문제 추출")).toBeNull();
    expect(options("자료 종류").slice(-2)).toEqual([
      "문제은행에서 (2)",
      "문제 추출에서 (1)",
    ]);
    choose("자료 종류", "from:extraction");
    expect(titles()).toEqual(["추출에서 담은 시험지"]);
    // «담은 곳»을 골라도 태그 칸은 쉬지 않는다
    expect(picker("태그")).not.toBeDisabled();
    choose("자료 종류", "from:bank");
    expect(titles()).toEqual(["시험지 출력 단계", "시험지 작업 중"]);
  });

  it.each([
    ["draft", ["시험지 출력 단계", "시험지 작업 중"]],
    ["arithmeticSheet", []],
    ["extraction", ["추출 작업 중", "추출 기록 없음"]],
    ["conceptBlank", ["개념 백지 하나"]],
  ])("selecting «%s» leaves only that kind", async (kind, expected) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(five)),
    );
    render(
      <PrivateLibrary
        {...boardProps()}
        onOpenConceptBlank={vi.fn()}
        canConceptBlank
      />,
    );
    await screen.findByRole("table");
    choose("자료 종류", kind);
    if (expected.length) expect(titles()).toEqual(expected);
    else
      expect(
        screen.getByRole("heading", { name: "조건에 맞는 자료가 없습니다" }),
      ).toBeVisible();
  });

  it("intersects kind × working × search and recounts every control for the set it would show", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(five)),
    );
    render(
      <PrivateLibrary
        {...boardProps()}
        onOpenConceptBlank={vi.fn()}
        canConceptBlank
      />,
    );
    await screen.findByRole("table");
    // 시험지 → «내 작업 중만»의 수는 시험지 안의 작업 중(2)
    choose("자료 종류", "draft");
    expect(workingOption()).toBe("내 작업 중만 (2)");
    choose("보기 범위", "working");
    expect(titles()).toEqual(["시험지 출력 단계", "시험지 작업 중"]);
    // 작업 중을 건 채 종류 수를 다시 센다 — 전체 3 = 2 + 0 + 1 + 0
    expect(options("자료 종류")).toEqual([
      "전체 자료 (3)",
      "시험지 (2)",
      "연산 연습지 (0)",
      "추출한 자료 (1)",
      "개념 백지 (0)",
      // «담은 곳»(2026-12-09) — 시험지가 기록한 출처 길
      "문제은행에서 (2)",
      "문제 추출에서 (0)",
    ]);
    // 종류를 바꿔도 작업 중은 남는다(교집합) — 종류와 보기는 서로 덮어쓰지 않는다
    choose("자료 종류", "extraction");
    expect(titles()).toEqual(["추출 작업 중"]);
    expect(picker("보기 범위").value).toBe("working");
    expect(workingOption()).toBe("내 작업 중만 (1)");
    choose("자료 종류", "all");
    expect(titles()).toEqual([
      "시험지 출력 단계",
      "추출 작업 중",
      "시험지 작업 중",
    ]);
    // 검색은 세 수 모두의 분모를 줄인다
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "시험지" } },
    );
    expect(options("자료 종류")[0]).toBe("전체 자료 (2)");
    expect(picker("보기 범위").value).toBe("working");
    expect(workingOption()).toBe("내 작업 중만 (2)");
    expect(shownCount()).toBe("5개 중 2개");
    choose("보기 범위", "all");
    expect(options("자료 종류")[0]).toBe("전체 자료 (2)");
    expect(titles()).toEqual(["시험지 출력 단계", "시험지 작업 중"]);
    // 초기화는 보기까지 푼다
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "없는 이름" } },
    );
    expect(workingOption()).toBe("내 작업 중만 (0)");
    choose("보기 범위", "working");
    fireEvent.click(screen.getByRole("button", { name: "검색 조건 초기화" }));
    expect(picker("보기 범위").value).toBe("all");
    expect(options("자료 종류")[0]).toBe("전체 자료 (5)");
  });

  it("counts only my own working documents and never a colleague's", async () => {
    const colleague = {
      ...five[0],
      id: "c1",
      ownerId: "owner-b",
      ownerName: "박지훈",
      title: "동료 작업 중",
      visibility: "branch" as const,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) =>
        listResponse(
          String(url).includes("mine=true")
            ? five.map((item) => ({ ...item, ownerId: "owner-a" }))
            : [
                ...five.map((item) => ({ ...item, ownerId: "owner-a" })),
                colleague,
              ],
        ),
      ),
    );
    render(<PrivateLibrary {...boardProps()} branchId="branch-a" />);
    const author = await screen.findByRole("cell", { name: /박지훈/ });
    const sharedRow = within(author.closest("tr")!);
    expect(sharedRow.getAllByRole("cell")[4]).toHaveTextContent("2 문항 검토");
    expect(sharedRow.queryByRole("button", { name: /이어서 작업/ })).toBeNull();
    expect(options("자료 종류")[0]).toBe("전체 자료 (6)");
    expect(workingOption()).toBe("내 작업 중만 (3)");
    choose("보기 범위", "working");
    await waitFor(() =>
      expect(screen.queryByRole("cell", { name: /박지훈/ })).toBeNull(),
    );
    expect(screen.queryByText(colleague.title)).toBeNull();
    choose("보기 범위", "mine");
    await waitFor(() => expect(options("자료 종류")[0]).toBe("전체 자료 (5)"));
  });

  it("labels the edit icon with where it really lands (extraction → 문항 검토)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(five)),
    );
    render(<PrivateLibrary {...boardProps()} />);
    await screen.findByRole("table");
    expect(
      screen.getByRole("button", { name: "추출 작업 중 수정" }),
    ).toHaveAttribute("title", "수정 · 문항 검토 열기");
    expect(
      screen.getByRole("button", { name: "시험지 작업 중 수정" }),
    ).toHaveAttribute("title", "수정 · 출력 설정 열기");
  });

  // 이어서 작업은 기록된 source · step 을 이 계정의 메뉴로 되돌릴 수 있을 때만 — 그렇지 않으면 작업실이 다른 자리에 내려놓는다.
  describe("resume only when the recorded step can be restored", () => {
    const render5 = (
      overrides: Partial<React.ComponentProps<typeof PrivateLibrary>>,
    ) => render(<PrivateLibrary {...boardProps()} {...overrides} />);
    it("hides resume for a bank-made draft when the bank menu is missing, keeping edit", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => listResponse(five)),
      );
      render5({ canBank: false });
      await screen.findByRole("table");
      expect(
        screen.queryByRole("button", { name: "시험지 작업 중 이어서 작업" }),
      ).toBeNull();
      expect(
        screen.getByRole("button", { name: "시험지 작업 중 수정" }),
      ).toBeEnabled();
      // 출력 단계는 어느 메뉴로든 출력 설정이라 되돌릴 수 있다
      expect(
        screen.getByRole("button", { name: "시험지 출력 단계 이어서 작업" }),
      ).toBeEnabled();
      expect(screen.getByText("2 문항 검토")).toBeVisible();
    });
    it("hides resume for an extraction-made draft review step without the studio menu", async () => {
      const fromStudio: PrivateDocumentSummary = {
        ...five[0],
        id: "d3",
        title: "추출로 만든 시험지",
        workflow: {
          source: "extraction",
          step: "review",
          sourceDocumentId: "x1",
        },
      };
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => listResponse([fromStudio, five[2]])),
      );
      const props = boardProps();
      render5({ ...props, canStudio: false });
      await screen.findByRole("table");
      expect(
        screen.queryByRole("button", {
          name: "추출로 만든 시험지 이어서 작업",
        }),
      ).toBeNull();
      expect(
        screen.queryByRole("button", { name: "추출 작업 중 이어서 작업" }),
      ).toBeNull();
      expect(screen.getByText("열기 권한 없음")).toBeVisible();
    });
    it("shows resume for a recorded step the account can restore and passes the workflow through", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => listResponse(five)),
      );
      const props = boardProps();
      render5(props);
      fireEvent.click(
        await screen.findByRole("button", { name: "추출 작업 중 이어서 작업" }),
      );
      await waitFor(() =>
        expect(props.onOpenExtraction).toHaveBeenCalledWith("x1", {
          mode: "resume",
          workflow: { source: "extraction", step: "crop" },
        }),
      );
      expect(
        screen.queryByRole("button", { name: "추출 기록 없음 이어서 작업" }),
      ).toBeNull();
      expect(
        screen.queryByRole("button", { name: "개념 백지 하나 이어서 작업" }),
      ).toBeNull();
    });
    it("never offers resume for an arithmetic sheet without the arithmetic menu", async () => {
      const sheet: PrivateDocumentSummary = {
        ...five[0],
        id: "a1",
        kind: "arithmeticSheet",
        title: "연산 검토 중",
        workflow: { source: "arithmetic", step: "review" },
      };
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => listResponse([sheet])),
      );
      render5({ canArithmetic: false });
      await screen.findByText("연산 검토 중");
      expect(
        screen.queryByRole("button", { name: "연산 검토 중 이어서 작업" }),
      ).toBeNull();
      // 이어서 작업은 숨어도 작업 중에는 센다(연산 메뉴가 없을 뿐 진행 단계는 기록돼 있다).
      expect(workingOption()).toBe("내 작업 중만 (1)");
    });
  });

  // 서버 삭제는 됐는데 이 브라우저의 복구 자료 정리가 실패하면 — 삭제 실패로 보이지 않고, 다시 삭제(409)도 보내지 않는다.
  it("separates server delete success from local cleanup failure and retries only the cleanup", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await client.save(
      "source",
      "extraction",
      "추출 원본",
      { data: sessionData(), assets: {} },
      null,
    );
    const deletes: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (input, init) => {
        if (init?.method === "DELETE") deletes.push(String(input));
        return server.transport(input, init);
      }),
    );
    const deleted = vi
      .fn<(item: PrivateDocumentSummary<StoredLibraryKind>) => Promise<void>>()
      .mockRejectedValueOnce(
        new Error("이 브라우저의 저장소를 열지 못했습니다."),
      )
      .mockResolvedValue(undefined);
    render(<PrivateLibrary {...boardProps()} onDeleted={deleted} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "추출 원본 삭제" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "삭제 확인" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "추출 원본 열기" }),
      ).toBeNull(),
    );
    expect(server.documents.has("owner-a:source")).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("‘추출 원본’ 자료는 삭제됐습니다.");
    expect(alert).toHaveTextContent("이 브라우저의 저장소를 열지 못했습니다.");
    expect(alert).not.toHaveTextContent(/삭제하지 못|삭제 실패/);
    fireEvent.click(within(alert).getByRole("button", { name: "다시 정리" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(deleted).toHaveBeenCalledTimes(2);
    expect(deletes).toHaveLength(1);
    expect(
      screen.getByRole("heading", { name: "아직 저장한 자료가 없어요" }),
    ).toBeVisible();
  });

  // 연산 쓰기 문이 닫혀 있으면(`ARITHMETIC_SHEET_WRITE` ≠ on) 읽기는 되고 이름 변경 · 삭제 · 사본만 미리 잠근다.
  it("locks rename · delete · copy of arithmetic sheets with the reason while the write gate is closed, keeping reads", async () => {
    const mine: PrivateDocumentSummary = {
      ...boardItems[0],
      id: "a1",
      kind: "arithmeticSheet",
      ownerId: "owner-a",
      title: "내 연산지",
      workflow: { source: "arithmetic", step: "output" },
    };
    const shared: PrivateDocumentSummary = {
      ...mine,
      id: "a2",
      ownerId: "owner-b",
      ownerName: "동료",
      title: "동료 연산지",
      visibility: "branch",
    };
    const draft: PrivateDocumentSummary = {
      ...boardItems[1],
      ownerId: "owner-a",
    };
    const transport = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("/api/library/documents/")
        ? Response.json({ data: { ...mine, payload: { rounds: [1, 2] } } })
        : Response.json({
            data: [mine, shared, draft],
            meta: { total: 3, arithmeticWriteEnabled: false },
          }),
    );
    vi.stubGlobal("fetch", transport);
    const onOpenArithmetic = vi.fn();
    render(
      <PrivateLibrary
        {...boardProps()}
        branchId="branch-a"
        canArithmetic
        onOpenArithmetic={onOpenArithmetic}
      />,
    );
    const reason = "연산 연습지 저장 준비 중 · 지금은 읽기만 됩니다";
    const open = await screen.findByRole("button", { name: "내 연산지 열기" });
    const row = within(open.closest("tr")!);
    expect(row.getByText(reason)).toBeVisible();
    expect(row.getByRole("button", { name: "내 연산지 삭제" })).toBeDisabled();
    expect(row.getByRole("button", { name: "내 연산지 삭제" })).toHaveAttribute(
      "title",
      `삭제 불가 · ${reason}`,
    );
    // 읽기는 그대로
    fireEvent.click(open);
    await waitFor(() => expect(onOpenArithmetic).toHaveBeenCalledWith("a1"));
    fireEvent.click(row.getByRole("button", { name: "내 연산지 정보" }));
    const info = screen.getByRole("dialog", { name: "시험지 정보" });
    expect(within(info).queryByRole("textbox")).toBeNull();
    expect(within(info).getByRole("button", { name: "닫기" })).toBeEnabled();
    expect(within(info).getByText(reason)).toBeVisible();
    expect(await within(info).findByText("2회")).toBeVisible();
    fireEvent.click(within(info).getByRole("button", { name: "닫기" }));
    // 동료 연산지는 사본을 못 만드니 «사본으로 열기»도 없다
    expect(
      screen.queryByRole("button", { name: "동료 연산지 사본으로 열기" }),
    ).toBeNull();
    const sharedRow = within(screen.getByText("동료 연산지").closest("tr")!);
    expect(sharedRow.getByText(reason)).toBeVisible();
    expect(sharedRow.queryByText(/사본으로 열기/)).toBeNull();
    // 시험지는 문과 무관하다
    expect(
      screen.getByRole("button", { name: "beta 평가 삭제" }),
    ).toBeEnabled();
    expect(
      transport.mock.calls.every(
        ([, init]) => !init?.method || init.method === "GET",
      ),
    ).toBe(true);
  });

  it("keeps the colleague's copy hint only where a copy can actually open", async () => {
    const colleague: PrivateDocumentSummary = {
      ...boardItems[0],
      ownerId: "owner-b",
      ownerName: "동료",
      title: "공개 시험지",
      visibility: "branch",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse([colleague])),
    );
    render(
      <PrivateLibrary
        {...boardProps()}
        branchId="branch-a"
        canExport={false}
      />,
    );
    await screen.findByText("공개 시험지");
    expect(screen.getByText("열기 권한 없음")).toBeVisible();
    expect(screen.queryByText(/사본으로 열기/)).toBeNull();
  });
});

// 2026-10-16 W8 «시험지 태그» — 2026-10-21 부터 태그 줄이 아니라 거르기 줄의 «태그» 드롭다운(Wire C · Hi-fi H4).
describe("private library tag filter (W8)", () => {
  const doc = (
    id: string,
    kind: PrivateDocumentSummary["kind"],
    title: string,
    patch: Partial<PrivateDocumentSummary> = {},
  ): PrivateDocumentSummary => ({
    id,
    kind,
    title,
    problemCount: 5,
    revision: 1,
    createdAt: "2026-10-01T00:00:00Z",
    updatedAt: `2026-10-${String(20 - Number(id.slice(1))).padStart(2, "0")}T00:00:00Z`,
    ...patch,
  });
  const rows = [
    doc("d1", "draft", "중2 일일 10.16", {
      tag: "일일TEST",
      workflow: { source: "bank", step: "output" },
    }),
    doc("d2", "draft", "중2 일일 10.15", { tag: "일일TEST" }),
    doc("d3", "draft", "중2 주간 확인", { tag: "주간TEST" }),
    doc("d4", "draft", "오늘 수학 학습지", {
      workflow: { source: "bank", step: "review" },
    }),
    doc("d5", "arithmeticSheet", "중1 정수 덧셈", { tag: "숙제" }),
    doc("d6", "arithmeticSheet", "중1 소인수분해 연습"),
    doc("d7", "extraction", "쎈 중2 추출", {
      workflow: { source: "extraction", step: "crop" },
    }),
    doc("d8", "conceptBlank", "중2 부등식 개념 백지"),
  ];
  const show = async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => listResponse(rows)),
    );
    render(
      <PrivateLibrary
        {...boardProps()}
        canArithmetic
        onOpenArithmetic={vi.fn()}
        canConceptBlank
        onOpenConceptBlank={vi.fn()}
      />,
    );
    await screen.findByRole("table");
  };

  it("lists the tags with counts, «태그 없음» last after a divider, and a tag badge under the kind", async () => {
    await show();
    expect(options("태그")).toEqual([
      "태그 전체",
      "일일TEST (2)",
      "주간TEST (1)",
      "단원TEST (0)",
      "숙제 (1)",
      "복습 (0)",
      "오답 (0)",
      "입학TEST (0)",
      "내신대비 (0)",
      // 시험지 · 연산 연습지 가운데 태그가 없는 것만 — 추출한 자료 · 개념 백지는 세지 않는다.
      "태그 없음 (2)",
    ]);
    expect(picker("태그").querySelector("hr")).not.toBeNull();
    expect(boardRow("중2 일일 10.16").getByText("일일TEST")).toBeVisible();
    expect(boardRow("중1 정수 덧셈").getByText("숙제")).toBeVisible();
    expect(boardRow("쎈 중2 추출").queryByText(/TEST|숙제/)).toBeNull();
  });

  it("intersects tag × kind × working × search; every count is «what remains if chosen»", async () => {
    await show();
    choose("태그", "일일TEST");
    expect(titles()).toEqual(["중2 일일 10.16", "중2 일일 10.15"]);
    // 종류 수도 태그를 건 채 다시 센다 — 태그가 없는 종류는 태그 거름이 쉰다.
    expect(options("자료 종류")).toEqual([
      "전체 자료 (2)",
      "시험지 (2)",
      "연산 연습지 (0)",
      "추출한 자료 (1)",
      "개념 백지 (1)",
      // «담은 곳»(2026-12-09) — 시험지가 기록한 출처 길
      "문제은행에서 (1)",
      "문제 추출에서 (0)",
    ]);
    expect(picker("보기 범위").value).toBe("all");
    expect(workingOption()).toBe("내 작업 중만 (1)");
    expect(shownCount()).toBe("8개 중 2개");
    // 종류를 고르면 태그 수는 그 종류 안에서 센다.
    choose("자료 종류", "arithmeticSheet");
    expect(options("태그")).toContain("숙제 (1)");
    expect(options("태그")).toContain("일일TEST (0)");
    expect(options("태그")).toContain("태그 없음 (1)");
    choose("태그", "none");
    expect(titles()).toEqual(["중1 소인수분해 연습"]);
    // «태그 전체»로 푼다.
    choose("태그", "");
    expect(titles()).toEqual(["중1 정수 덧셈", "중1 소인수분해 연습"]);
    // 내 작업 중 × 검색도 태그 수의 분모를 줄인다.
    choose("자료 종류", "draft");
    expect(workingOption()).toBe("내 작업 중만 (2)");
    choose("보기 범위", "working");
    expect(options("태그")).toContain("일일TEST (1)");
    expect(options("태그")).toContain("태그 없음 (1)");
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "일일" } },
    );
    expect(options("태그")).toContain("일일TEST (1)");
    expect(options("태그")).toContain("태그 없음 (0)");
  });

  it("reads «· 미적용» on a kind without tags, keeps the tag and re-applies it on return", async () => {
    await show();
    choose("태그", "일일TEST");
    choose("자료 종류", "extraction");
    // 같은 칸이 «일일TEST · 미적용»으로 읽히고, 열면 «태그 풀기» 하나 — 칸 수가 그대로다.
    expect(picker("태그")).toHaveDisplayValue("일일TEST · 미적용");
    expect(options("태그")).toEqual(["일일TEST · 미적용", "태그 풀기"]);
    expect(picker("태그")).toBeEnabled();
    expect(picker("태그")).toHaveAccessibleDescription(
      /^태그는 시험지 · 연산 연습지에만 있습니다\. 그 종류를 고르면 다시 걸립니다\./,
    );
    // 쉬는 태그는 거르지 않는다.
    expect(titles()).toEqual(["쎈 중2 추출"]);
    choose("자료 종류", "draft");
    expect(picker("태그").value).toBe("일일TEST");
    expect(titles()).toEqual(["중2 일일 10.16", "중2 일일 10.15"]);
    // 기억한 태그가 없으면 칸 글이 곧 까닭인 «시험지 · 연산만»으로 꺼진다.
    choose("태그", "");
    choose("자료 종류", "conceptBlank");
    expect(picker("태그")).toBeDisabled();
    expect(picker("태그")).toHaveDisplayValue("시험지 · 연산만");
  });

  it("releases a paused tag from the same dropdown and moves focus to the kind dropdown", async () => {
    await show();
    choose("태그", "일일TEST");
    choose("자료 종류", "extraction");
    picker("태그").focus();
    choose("태그", "");
    // 풀면 태그 칸이 꺼지므로 초점은 그 칸을 꺼지게 한 종류 칸으로 간다.
    expect(picker("자료 종류")).toHaveFocus();
    expect(picker("태그")).toBeDisabled();
    expect(picker("태그")).toHaveDisplayValue("시험지 · 연산만");
    // 푼 태그는 돌아가도 다시 걸리지 않는다.
    choose("자료 종류", "draft");
    expect(picker("태그").value).toBe("");
    expect(titles()).toHaveLength(4);
  });

  it("검색 조건 초기화 also clears the tag", async () => {
    await show();
    choose("태그", "주간TEST");
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "없는 이름" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "검색 조건 초기화" }));
    expect(picker("태그").value).toBe("");
    expect(titles()).toHaveLength(8);
  });
});

/**
 * 2026-10-21 원장님 «상단 정렬하자. 드랍다운으로 스타일 맞춰서 깔끔하게» · «행을 너무 많이 써서 공간낭비함».
 * Wire C(드롭다운 넷 + 찾기 · 결과 수는 줄 끝 · 이름은 칸 안) · Hi-fi H4(한 띠). ④ 보기 범위는 Codex 와 (가).
 */
describe("private library filter bar (Wire C · Hi-fi H4)", () => {
  const mine = (id: string, title: string, patch = {}) => ({
    ...boardItems[0],
    id,
    title,
    ownerId: "owner-a",
    ...patch,
  });
  const colleague = {
    ...boardItems[1],
    id: "c1",
    title: "동료 공개 시험지",
    ownerId: "owner-b",
    ownerName: "동료",
    visibility: "branch" as const,
  };
  const branchServer = () => {
    const lists: string[] = [];
    const transport = vi.fn<typeof fetch>(async (url) => {
      const href = String(url);
      if (href.startsWith("/api/library/documents?")) lists.push(href);
      const own = [
        mine("m1", "내 작업 중 시험지", {
          workflow: { source: "bank", step: "review" },
        }),
        mine("m2", "내 시험지"),
      ];
      return listResponse(
        href.includes("mine=true") ? own : [...own, colleague],
      );
    });
    vi.stubGlobal("fetch", transport);
    return lists;
  };

  it("lays the four dropdowns, search, refresh and the count on one bar — no chip rows or checkboxes", async () => {
    branchServer();
    render(<PrivateLibrary {...boardProps()} branchId="branch-a" />);
    await screen.findByRole("table");
    const bar = filterBar();
    expect(
      within(bar)
        .getAllByRole("combobox")
        .map((select) => select.getAttribute("aria-label")),
    ).toEqual(["자료 종류", "태그", "보기 범위", "자료 정렬"]);
    // 이름은 칸 안에 작게 — 화면에 보이는 글, 읽는 이름은 aria-label
    for (const name of ["종류", "태그", "보기", "정렬"])
      expect(within(bar).getByText(name)).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    expect(
      within(bar).getByRole("searchbox", { name: "저장한 자료 검색" }),
    ).toBeVisible();
    expect(within(bar).getByRole("button", { name: "새로고침" })).toBeVisible();
    expect(shownCount()).toBe("3개");
    expect(options("보기 범위")).toEqual([
      "학원 자료 전체",
      "내 자료만",
      "내 작업 중만 (1)",
    ]);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(
      screen.queryByRole("group", { name: "자료 종류별 보기" }),
    ).toBeNull();
    expect(screen.queryByRole("group", { name: "태그별 보기" })).toBeNull();
    expect(screen.queryByText(/검색 결과/)).toBeNull();
  });

  it("picks the arrival scope each time — reads mine from the server only when it must, keeps no memory (④)", async () => {
    const lists = branchServer();
    render(<PrivateLibrary {...boardProps()} branchId="branch-a" />);
    await screen.findByText("동료 공개 시험지");
    expect(lists).toHaveLength(1);
    expect(lists[0]).not.toContain("mine=true");
    choose("보기 범위", "mine");
    await waitFor(() => expect(lists).toHaveLength(2));
    expect(lists[1]).toContain("mine=true");
    await waitFor(() =>
      expect(screen.queryByText("동료 공개 시험지")).toBeNull(),
    );
    // 내 자료만 ↔ 내 작업 중만은 화면 안 거름 — 다시 읽지 않는다.
    choose("보기 범위", "working");
    expect(titles()).toEqual(["내 작업 중 시험지"]);
    expect(lists).toHaveLength(2);
    // 작업 중에서 «학원 자료 전체»를 고르면 그대로 — «내 자료만»이 남지 않는다.
    choose("보기 범위", "all");
    expect(picker("보기 범위").value).toBe("all");
    await screen.findByText("동료 공개 시험지");
    expect(lists).toHaveLength(3);
    expect(lists[2]).not.toContain("mine=true");
    // 학원 자료 전체에서 바로 «내 작업 중만»이면 내 자료만 받아 온다.
    choose("보기 범위", "working");
    await waitFor(() => expect(lists).toHaveLength(4));
    expect(lists[3]).toContain("mine=true");
    expect(shownCount()).toBe("2개 중 1개");
  });

  // Codex 구현 검토(2026-10-21) — 범위를 바꾸며 읽기가 실패하면 앞 범위의 목록이 남는다. «내 자료만» 아래에
  // 동료 자료가 다시 나타나면 안 된다(내 자료만 ↔ 작업 중은 다시 읽지 않으므로 화면에서도 내 것만 남긴다).
  it("never shows a colleague's rows under «내 자료만» when reading the scope failed", async () => {
    const lists: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (url) => {
        const href = String(url);
        if (href.startsWith("/api/library/documents?")) lists.push(href);
        if (href.includes("mine=true"))
          return Response.json(
            { error: { message: "잠시 뒤 다시 시도해 주세요." } },
            { status: 503 },
          );
        return listResponse([
          mine("m1", "내 작업 중 시험지", {
            workflow: { source: "bank", step: "review" },
          }),
          mine("m2", "내 시험지"),
          colleague,
        ]);
      }),
    );
    render(<PrivateLibrary {...boardProps()} branchId="branch-a" />);
    await screen.findByText("동료 공개 시험지");
    choose("보기 범위", "working");
    await waitFor(() => expect(lists).toHaveLength(2));
    expect(await screen.findByRole("alert")).toBeVisible();
    choose("보기 범위", "mine");
    expect(screen.queryByText("동료 공개 시험지")).toBeNull();
    expect(titles()).toEqual(["내 작업 중 시험지", "내 시험지"]);
    // 분모도 내 자료로 센다 — 앞 범위(학원 전체 3)가 아니다.
    expect(shownCount()).toBe("2개 중 2개");
  });

  it("does not read again when an account outside a branch switches between its two scopes", async () => {
    const lists: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (url) => {
        const href = String(url);
        if (href.startsWith("/api/library/documents?")) lists.push(href);
        return listResponse([
          mine("m1", "내 작업 중 시험지", {
            workflow: { source: "bank", step: "review" },
          }),
          mine("m2", "내 시험지"),
        ]);
      }),
    );
    render(<PrivateLibrary {...boardProps()} />);
    await screen.findByRole("table");
    expect(lists).toHaveLength(1);
    expect(lists[0]).toContain("mine=true");
    choose("보기 범위", "working");
    expect(titles()).toEqual(["내 작업 중 시험지"]);
    choose("보기 범위", "all");
    expect(titles()).toHaveLength(2);
    expect(lists).toHaveLength(1);
  });

  it("tells beforehand that «태그 풀기» switches the tag dropdown off", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        listResponse([
          mine("m1", "내 시험지", { tag: "숙제" }),
          { ...boardItems[2], id: "x9", ownerId: "owner-a" },
        ]),
      ),
    );
    render(<PrivateLibrary {...boardProps()} />);
    await screen.findByRole("table");
    choose("태그", "숙제");
    choose("자료 종류", "extraction");
    // 닫힌 select 는 화살표 하나에도 값이 바뀐다(Windows) — 바뀌기 전에 무엇이 일어나는지 읽힌다.
    expect(picker("태그")).toHaveAccessibleDescription(
      /«태그 풀기»를 고르면 태그를 지우고 이 칸은 꺼집니다\. 초점은 자료 종류 칸으로 옮겨 갑니다\./,
    );
  });
});
