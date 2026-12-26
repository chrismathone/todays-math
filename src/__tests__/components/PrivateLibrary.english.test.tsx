import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PrivateLibrary from "@/components/unified/PrivateLibrary";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import { privateServer, sessionData } from "../fixtures/privateCloud";

/**
 * 영어 «내 시험지»(2026-12-08 원장님 승인 «영어 작업도 계정에» · 2026-12-09 «내 시험지 화면을 수학/영어 통일»).
 * 수학 내 시험지와 같은 부품(`PrivateLibrary`)을 영어 종류만 보이게 띄운다 — 머리 · 단추 · 거르기 줄(태그 포함) · 줄 · 정보 ·
 * 수정 · 삭제 · 이어서 작업이 수학과 같다. 영어 AI 제작 세트는 같은 목록의 한 종류로 선다(`extra` — 영어 쪽이 넘긴다).
 * 수학 자료는 영어 목록에, 영어 자료는 수학 목록에 서지 않는다. 영어에 없는 것(반에 내기 · 작업 파일 불러오기)은 세우지 않는다.
 */
beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    },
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
const row = (title: string) =>
  within(screen.getByRole("button", { name: `${title} 열기` }).closest("tr")!);

async function seed() {
  const server = privateServer();
  const client = new PrivateCloudClient("owner-a", server.transport);
  await client.save(
    "math-sheet",
    "draft",
    "수학 시험지",
    { problems: [] },
    null,
  );
  await client.save(
    "math-work",
    "extraction",
    "수학 추출",
    { data: sessionData(), assets: {} },
    null,
  );
  await client.save(
    "en-sheet",
    "englishDraft",
    "영어 시험지 한 장",
    { problems: [{ id: "p1" }, { id: "p2" }] },
    null,
  );
  await client.save(
    "en-work",
    "englishExtraction",
    "영진고 영어 추출",
    { data: sessionData("영진고.pdf"), assets: {} },
    null,
  );
  vi.stubGlobal("fetch", server.transport);
  return server;
}

describe("영어 «내 시험지» — 계정에 저장한 영어 작업 · 시험지", () => {
  it("영어 종류만 수학과 같은 줄로 보이고, 열면 영어 작업 · 영어 ④ 로 연다", async () => {
    await seed();
    const openDraft = vi.fn();
    const openExtraction = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={openDraft}
        onOpenExtraction={openExtraction}
      />,
    );
    await screen.findByRole("button", { name: "영진고 영어 추출 열기" });
    // 머리는 수학과 같다 — 과목 낱말만 다르다
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "내 시험지",
    );
    // 보조 문장은 없다(원장님 2026-12-26 «보조멘트 제거»)
    expect(
      screen.queryByText(
        "내 계정에 저장한 영어 시험지와 추출 자료를 어느 기기에서든 이어서 작업하세요.",
      ),
    ).toBeNull();
    expect(
      screen.queryByRole("region", { name: "계정에 저장한 영어 자료" }),
    ).toBeNull();
    // 수학 자료는 영어 목록에 없다
    expect(
      screen.queryByRole("button", { name: "수학 시험지 열기" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "수학 추출 열기" })).toBeNull();
    expect(row("영진고 영어 추출").getByText("추출한 자료")).toBeVisible();
    expect(row("영어 시험지 한 장").getByText("시험지")).toBeVisible();
    // 문항 수는 담은 문항 수(수학 시험지와 같은 셈)
    expect(row("영어 시험지 한 장").getAllByRole("cell")[3]).toHaveTextContent(
      "2문항",
    );
    // 종류는 영어 둘 · 태그 칸은 수학과 같이 선다(태그는 시험지에만 — 영어 추출 자료를 고르면 쉰다)
    const kind = screen.getByRole("combobox", { name: "자료 종류" });
    expect(
      within(kind)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "전체 자료 (2)",
      "시험지 (1)",
      "추출한 자료 (1)",
      // «담은 곳» — 시험지가 기록한 출처 길만 센다(이 시험지는 기록이 없다).
      // «AI 제작 세트» — 시험지 만들기가 저장한 시험지(2026-12-09 «저장되게 만든다»)
      "문제 추출에서 (0)",
      // 시험지 만들기의 두 출처(2026-12-26)
      "지문 문항 은행에서 (0)",
      "AI 제작 세트에서 (0)",
    ]);
    const tag = screen.getByRole("combobox", { name: "태그" });
    expect(
      within(tag)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toContain("태그 없음 (1)");
    // 영어에는 작업 파일 내보내기 · 불러오기 길이 없다 — 단추를 세우지 않는다(onNew 가 없으면 새 시험지도 없다)
    expect(
      screen.queryByRole("button", { name: "작업 파일 불러오기" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "새 시험지" })).toBeNull();
    expect(screen.queryByRole("button", { name: "반에 내기" })).toBeNull();
    fireEvent.change(kind, { target: { value: "englishExtraction" } });
    expect(
      screen.queryByRole("button", { name: "영어 시험지 한 장 열기" }),
    ).toBeNull();
    expect(screen.getByRole("combobox", { name: "태그" })).toHaveDisplayValue(
      "시험지만",
    );
    fireEvent.change(kind, { target: { value: "all" } });

    fireEvent.click(
      row("영진고 영어 추출").getByRole("button", { name: /열기$/ }),
    );
    await waitFor(() => expect(openExtraction).toHaveBeenCalledWith("en-work"));
    fireEvent.click(
      row("영어 시험지 한 장").getByRole("button", { name: /열기$/ }),
    );
    await waitFor(() => expect(openDraft).toHaveBeenCalledWith("en-sheet"));
    // 수정 아이콘의 풀이 — 수학 같은 종류와 같다
    expect(
      row("영진고 영어 추출").getByRole("button", {
        name: "영진고 영어 추출 수정",
      }),
    ).toHaveAttribute("title", "수정 · 문항 검토 열기");
    expect(
      row("영어 시험지 한 장").getByRole("button", {
        name: "영어 시험지 한 장 수정",
      }),
    ).toHaveAttribute("title", "수정 · 출력 설정 열기");
  });

  it("수학 «내 시험지»에는 영어 자료가 없다", async () => {
    await seed();
    render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
      />,
    );
    await screen.findByRole("button", { name: "수학 추출 열기" });
    expect(
      screen.getByRole("button", { name: "수학 시험지 열기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "영진고 영어 추출 열기" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "영어 시험지 한 장 열기" }),
    ).toBeNull();
  });

  it("이름 바꾸기 · 삭제는 수학과 같다 — 삭제한 뒤 뒷정리에 영어 종류가 간다", async () => {
    const server = await seed();
    const deleted = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        onDeleted={deleted}
      />,
    );
    await screen.findByRole("button", { name: "영어 시험지 한 장 열기" });
    fireEvent.click(
      row("영어 시험지 한 장").getByRole("button", {
        name: "영어 시험지 한 장 정보",
      }),
    );
    const name = await screen.findByRole("textbox", { name: "자료 이름" });
    // 시험지 이름 상한은 수학 시험지와 같은 80자
    expect(name).toHaveAttribute("maxLength", "80");
    expect(screen.getByRole("dialog")).toHaveTextContent("시험지");
    fireEvent.change(name, { target: { value: "1학기 영어" } });
    fireEvent.click(screen.getByRole("button", { name: "이름 저장" }));
    await screen.findByRole("button", { name: "1학기 영어 열기" });
    expect(server.documents.get("owner-a:en-sheet")?.title).toBe("1학기 영어");
    expect(server.documents.get("owner-a:en-sheet")?.payload.title).toBe(
      "1학기 영어",
    );

    fireEvent.click(
      row("영진고 영어 추출").getByRole("button", {
        name: "영진고 영어 추출 삭제",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "삭제 확인" }));
    await waitFor(() =>
      expect(deleted).toHaveBeenCalledWith(
        expect.objectContaining({ id: "en-work", kind: "englishExtraction" }),
      ),
    );
    expect(server.documents.has("owner-a:en-work")).toBe(false);
    expect(server.documents.has("owner-a:math-work")).toBe(true);
  });

  it("[새 시험지]는 영어에서 받은 길로 연다 · 작업 파일 불러오기는 영어에 없어 세우지 않는다", async () => {
    await seed();
    const onNew = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        onImport={vi.fn()}
        onNew={onNew}
      />,
    );
    await screen.findByRole("button", { name: "영진고 영어 추출 열기" });
    fireEvent.click(screen.getByRole("button", { name: "새 시험지" }));
    expect(onNew).toHaveBeenCalledTimes(1);
    // onImport 를 넘겨도 영어에는 세우지 않는다 — 영어 작업 파일 형식이 없다
    expect(
      screen.queryByRole("button", { name: "작업 파일 불러오기" }),
    ).toBeNull();
  });

  it("AI 제작 세트는 같은 목록의 한 종류 — 표지 · 학교와 시험 · 상태 · 문항 수, 누르면 세트를 연다", async () => {
    await seed();
    const openSet = vi.fn();
    const refreshSets = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        extras={[
          {
            kind: { id: "englishSet", label: "AI 제작 세트" },
            loading: false,
            onRefresh: refreshSets,
            groupName: "시험",
            groups: [
              {
                id: "exam-a",
                section: "침산중학교",
                label: "중3 · 2학기 중간고사",
              },
              {
                id: "exam-b",
                section: "경명여자중학교",
                label: "중2 · 기말고사",
              },
            ],
            rows: [
              {
                key: "set-1",
                title: "협력의 가치 · 외부지문 기본 훈련",
                problemCount: 3,
                createdAt: "2026-12-01T00:00:00.000Z",
                updatedAt: "2026-12-02T00:00:00.000Z",
                status: "초안",
                context: "침산중학교 · 중3 · 2학기 중간고사",
                group: "exam-a",
                onOpen: () => openSet("set-1"),
              },
              {
                key: "set-2",
                title: "원문 복원 연습",
                problemCount: 5,
                createdAt: "2026-12-01T00:00:00.000Z",
                updatedAt: "2026-12-03T00:00:00.000Z",
                status: "검토 완료",
                context: "경명여자중학교 · 중2 · 기말고사",
                group: "exam-b",
                onOpen: () => openSet("set-2"),
              },
            ],
          },
        ]}
      />,
    );
    await screen.findByRole("button", { name: "영진고 영어 추출 열기" });
    const kind = screen.getByRole("combobox", { name: "자료 종류" });
    expect(
      within(kind)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "전체 자료 (4)",
      "시험지 (1)",
      "추출한 자료 (1)",
      "AI 제작 세트 (2)",
      "문제 추출에서 (0)",
      "지문 문항 은행에서 (0)",
      "AI 제작 세트에서 (0)",
    ]);
    const set = row("협력의 가치 · 외부지문 기본 훈련");
    const cells = set.getAllByRole("cell");
    expect(cells).toHaveLength(8);
    expect(cells[1]).toHaveTextContent("AI 제작 세트");
    expect(cells[1]).not.toHaveTextContent("초안");
    expect(cells[3]).toHaveTextContent("3문항");
    expect(cells[4]).toHaveTextContent("초안");
    expect(cells[5]).toHaveTextContent("—");
    expect(set.getByText("침산중학교 · 중3 · 2학기 중간고사")).toBeVisible();
    // 세트의 이름 고치기 · 지우기는 세트 편집 화면이 진다 — 줄에는 여는 단추만
    expect(
      set.queryByRole("button", {
        name: "협력의 가치 · 외부지문 기본 훈련 삭제",
      }),
    ).toBeNull();
    fireEvent.click(
      within(cells[2]).getByRole("button", {
        name: "협력의 가치 · 외부지문 기본 훈련 열기",
      }),
    );
    expect(openSet).toHaveBeenCalledWith("set-1");
    fireEvent.click(
      within(cells[7]).getByRole("button", {
        name: "협력의 가치 · 외부지문 기본 훈련 수정",
      }),
    );
    expect(openSet).toHaveBeenCalledTimes(2);
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(
      5,
    );

    // 시험으로 좁히기 — 거르기 줄 안의 칸 하나(학교로 묶어 고른다). 고르면 그 시험의 세트만 남는다
    const exam = screen.getByRole("combobox", { name: "시험" });
    expect(
      within(exam)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["모든 시험", "중3 · 2학기 중간고사 (1)", "중2 · 기말고사 (1)"]);
    fireEvent.change(exam, { target: { value: "exam-b" } });
    expect(
      screen.getByRole("button", { name: "원문 복원 연습 열기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", {
        name: "협력의 가치 · 외부지문 기본 훈련 열기",
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "영진고 영어 추출 열기" }),
    ).toBeNull();
    fireEvent.change(exam, { target: { value: "" } });

    // 종류로 거르기 · 이름 찾기가 세트에도 같이 걸린다
    fireEvent.change(kind, { target: { value: "englishSet" } });
    expect(
      screen.queryByRole("button", { name: "영진고 영어 추출 열기" }),
    ).toBeNull();
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "원문" } },
    );
    expect(
      screen.getByRole("button", { name: "원문 복원 연습 열기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", {
        name: "협력의 가치 · 외부지문 기본 훈련 열기",
      }),
    ).toBeNull();

    // 새로고침은 계정 자료와 세트를 같이 다시 읽는다
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    expect(refreshSets).toHaveBeenCalledTimes(1);
  });

  it("세트를 못 읽으면 까닭을 알리고 계정 자료는 그대로 선다", async () => {
    await seed();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        extras={[
          {
            kind: { id: "englishSet", label: "AI 제작 세트" },
            loading: false,
            error: "AI 제작 세트를 불러오지 못했습니다.",
            onRefresh: vi.fn(),
            rows: [],
          },
        ]}
      />,
    );
    await screen.findByRole("button", { name: "영진고 영어 추출 열기" });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "AI 제작 세트를 불러오지 못했습니다.",
    );
    // 시험 칸은 고를 시험이 있을 때만
    expect(screen.queryByRole("combobox", { name: "시험" })).toBeNull();
  });

  it("계정 저장소가 없어도(개발 모드) 세트 목록은 선다", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(
      <PrivateLibrary
        product="english"
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        canExport={false}
        canStudio={false}
        extras={[
          {
            kind: { id: "englishSet", label: "AI 제작 세트" },
            loading: false,
            onRefresh: vi.fn(),
            rows: [
              {
                key: "set-1",
                title: "원문 복원 연습",
                problemCount: 5,
                createdAt: "2026-12-01T00:00:00.000Z",
                updatedAt: "2026-12-03T00:00:00.000Z",
                status: "검토 완료",
                onOpen: vi.fn(),
              },
            ],
          },
        ]}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "원문 복원 연습 열기" }),
    ).toBeVisible();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("수학 «내 시험지»는 그대로 — 머리 · 단추 · 거르기 칸 넷 · 시험 칸 없음", async () => {
    await seed();
    const { container } = render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        onImport={vi.fn()}
        onNew={vi.fn()}
      />,
    );
    await screen.findByRole("button", { name: "수학 추출 열기" });
    expect(container.querySelector("main")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "내 시험지",
    );
    // 보조 문장은 없다(원장님 2026-12-26 «보조멘트 제거»)
    expect(
      screen.queryByText(
        "내 계정에 저장한 시험지와 추출 자료를 어느 기기에서든 이어서 작업하세요.",
      ),
    ).toBeNull();
    const header = container.querySelector(
      "[data-workspace-page-header]",
    ) as HTMLElement;
    expect(
      within(header)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["작업 파일 불러오기", "새 시험지"]);
    const bar = screen.getByRole("group", { name: "자료 거르기" });
    expect(
      within(bar)
        .getAllByRole("combobox")
        .map((select) => select.getAttribute("aria-label")),
    ).toEqual(["자료 종류", "태그", "보기 범위", "자료 정렬"]);
    expect(
      within(screen.getByRole("combobox", { name: "자료 종류" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "전체 자료 (2)",
      "시험지 (1)",
      "연산 연습지 (0)",
      "추출한 자료 (1)",
      "개념 백지 (0)",
      // 넓힌 것 — «담은 곳» 묶음(원장님 2026-12-09). 기존 종류 다섯은 그대로다
      "문제은행에서 (0)",
      "문제 추출에서 (0)",
    ]);
    fireEvent.change(screen.getByRole("combobox", { name: "자료 종류" }), {
      target: { value: "extraction" },
    });
    expect(screen.getByRole("combobox", { name: "태그" })).toHaveDisplayValue(
      "시험지 · 연산만",
    );
  });
});

describe("영어 «내 시험지» — 시험지 만들기에서 저장한 시험지(2026-12-09 «저장되게 만든다»)", () => {
  const summary = (patch: Record<string, unknown>) => ({
    kind: "englishDraft",
    problemCount: 4,
    revision: 1,
    ownerId: "owner-a",
    isOwner: true,
    visibility: "private",
    sharedBranchId: null,
    createdAt: "2026-12-09T00:00:00.000Z",
    updatedAt: "2026-12-09T00:00:00.000Z",
    ...patch,
  });
  function stubList() {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: [
            summary({
              id: "builder-sheet",
              title: "중3 중간 대비",
              workflow: { source: "bank", step: "review" },
            }),
            summary({
              id: "extract-sheet",
              title: "영진고 ④",
              workflow: { source: "extraction", step: "output" },
            }),
          ],
          meta: { total: 2, page: 1, pageSize: 100 },
        }),
      ),
    );
  }

  it("«시험지» 종류 · «AI 제작 세트» 표지로 서고, 편집은 출력 단계 · 이어서 작업은 기록된 단계로 시험지 만들기에서 연다", async () => {
    stubList();
    const openSheet = vi.fn();
    const openDraft = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={openDraft}
        onOpenExtraction={vi.fn()}
        onOpenEnglishSheet={openSheet}
      />,
    );
    await screen.findByRole("button", { name: "중3 중간 대비 열기" });
    const built = row("중3 중간 대비");
    expect(built.getByText("시험지")).toBeVisible();
    expect(built.getByText("AI 제작 세트")).toBeVisible();
    expect(built.getByText("2 문항 검토")).toBeVisible();
    expect(row("영진고 ④").getByText("문제 추출")).toBeVisible();
    fireEvent.click(built.getByRole("button", { name: "중3 중간 대비 열기" }));
    await waitFor(() =>
      expect(openSheet).toHaveBeenCalledWith("builder-sheet"),
    );
    fireEvent.click(
      built.getByRole("button", { name: "중3 중간 대비 이어서 작업" }),
    );
    await waitFor(() =>
      expect(openSheet).toHaveBeenLastCalledWith("builder-sheet", {
        mode: "resume",
        workflow: { source: "bank", step: "review" },
      }),
    );
    // «문제 추출» ④ 의 시험지는 그대로 ④ 로 연다
    fireEvent.click(
      row("영진고 ④").getByRole("button", { name: "영진고 ④ 열기" }),
    );
    await waitFor(() =>
      expect(openDraft).toHaveBeenCalledWith("extract-sheet"),
    );
    expect(openSheet).not.toHaveBeenCalledWith("extract-sheet");
    expect(openDraft).not.toHaveBeenCalledWith("builder-sheet");
    const kind = screen.getByRole("combobox", { name: "자료 종류" });
    fireEvent.change(kind, { target: { value: "from:englishSet" } });
    expect(screen.queryByRole("button", { name: "영진고 ④ 열기" })).toBeNull();
  });

  it("시험지 만들기를 열 수 없는 계정이면 그 줄은 열기 권한 없음 — ④ 로 잘못 열지 않는다", async () => {
    stubList();
    const openDraft = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={openDraft}
        onOpenExtraction={vi.fn()}
      />,
    );
    await screen.findByText("중3 중간 대비");
    expect(
      screen.queryByRole("button", { name: "중3 중간 대비 열기" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "중3 중간 대비 이어서 작업" }),
    ).toBeNull();
  });
});
