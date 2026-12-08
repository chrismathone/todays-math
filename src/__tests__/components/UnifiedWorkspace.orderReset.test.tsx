import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import {
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import UnifiedWorkspace from "@/components/unified/UnifiedWorkspace";
import { createWorkspaceDraftStore } from "@/components/unified/draftStore";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<{ default: ComponentType }>) => {
    const Component = lazy(loader);
    return function Dynamic(props: object) {
      return (
        <Suspense fallback={null}>
          <Component {...props} />
        </Suspense>
      );
    };
  },
}));
vi.mock("@/components/unified/useDevAi", () => ({
  DevAiProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/unified/DevAiStatusPanel", () => ({
  default: () => null,
}));
vi.mock("@/components/exam-builder/MathExamBuilder", () => ({
  default: () => null,
}));
vi.mock("@/components/unified/StudioView", () => ({ default: () => null }));
vi.mock("@/components/unified/print/WorksheetPrint", () => ({
  WorksheetPrint: () => <p>시험지 미리보기</p>,
}));

const initialData = {
  problems: [],
  total: 0,
  page: 1,
  pageSize: 20,
  grades: [],
  chapters: [],
};
const FILE = "[경신중][2][25-2-중간][미래엔] (원본).pdf";

function problem(id: string, page: number, number: number) {
  return {
    id,
    content: `문항 ${id}`,
    grade: "중2",
    sourceLabel: `${FILE} · ${page}쪽`,
    ocr: {
      number,
      blocks: [],
      choiceGroups: [],
      subQuestions: [],
      confidence: "high",
      choicesLayout: "auto",
      bodyMissing: false,
      choicesMissing: false,
    },
    studioCrop: {
      id: `crop-${id}`,
      sourceId: "source-a",
      sourceLabel: FILE,
      page,
      rect: { x: 0, y: 0, width: 1, height: 1 },
      image: "data:image/png;base64,AA==",
      content: "",
      answer: "",
      solution: "",
      level: "secondary",
      grade: "중2",
      mode: "image",
      added: true,
    },
  };
}

function seed() {
  const store = createWorkspaceDraftStore();
  store.hydrate();
  const ok = store.importDraft({
    version: 1,
    title: "섞인 시험지",
    // 3쪽 1번 · 1쪽 2번 · 1쪽 5번 — 원본 차례가 아니다.
    problems: [problem("c", 3, 1), problem("a", 1, 2), problem("b", 1, 5)],
    columns: 1,
    answers: false,
  });
  if (!ok) throw new Error("검증용 시험지를 넣지 못했습니다.");
}

function orderNames() {
  return within(screen.getByRole("tabpanel", { name: /문제 순서/ }))
    .getAllByRole("listitem")
    .map((item) => item.querySelector("strong")?.textContent);
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/#export");
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

describe("순서 초기화", () => {
  it("원본의 쪽·번호 차례로 되돌리고 되돌리기를 남긴다", async () => {
    seed();
    render(<UnifiedWorkspace initialData={initialData} />);
    // 새로 연 화면은 빈 시험지다 — 저장한 시험지를 명시적으로 불러온 뒤(ec2d38fdb · 4842701cd,
    // 2026-10-15 — 수학 시험지는 문제은행 출력 단계로 열린다) 편집으로 간다.
    fireEvent.click(
      await screen.findByRole("button", { name: "저장한 작업 불러오기" }),
    );
    await screen.findByText("저장한 시험지를 불러왔습니다.");
    fireEvent.click(screen.getByRole("button", { name: /편집 이어가기/ }));
    fireEvent.click(await screen.findByRole("tab", { name: /문제 순서/ }));
    expect(orderNames()).toEqual(["3쪽 1번", "1쪽 2번", "1쪽 5번"]);
    const reset = screen.getByRole("button", { name: "순서 초기화" });
    expect(reset).toBeEnabled();
    fireEvent.click(reset);
    expect(orderNames()).toEqual(["1쪽 2번", "1쪽 5번", "3쪽 1번"]);
    expect(screen.getByRole("button", { name: "순서 초기화" })).toBeDisabled();
    expect(screen.getByText("문제를 원본 차례로 되돌렸습니다.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "되돌리기" }));
    expect(orderNames()).toEqual(["3쪽 1번", "1쪽 2번", "1쪽 5번"]);
  });
});

describe("끌어 옮기기", () => {
  it("↑ ↓ 와 같은 길로 옮긴다 — 목록 · 순서 초기화가 따라오고 «원본 차례» 알림은 없다", async () => {
    seed();
    render(<UnifiedWorkspace initialData={initialData} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "저장한 작업 불러오기" }),
    );
    await screen.findByText("저장한 시험지를 불러왔습니다.");
    fireEvent.click(screen.getByRole("button", { name: /편집 이어가기/ }));
    fireEvent.click(await screen.findByRole("tab", { name: /문제 순서/ }));
    expect(orderNames()).toEqual(["3쪽 1번", "1쪽 2번", "1쪽 5번"]);
    const rows = within(
      screen.getByRole("tabpanel", { name: /문제 순서/ }),
    ).getAllByRole("listitem");
    vi.spyOn(rows[2], "getBoundingClientRect").mockReturnValue({
      top: 80,
      height: 30,
    } as DOMRect);
    const dataTransfer = {
      setData: vi.fn(),
      setDragImage: vi.fn(),
      effectAllowed: "",
      dropEffect: "",
    };
    fireEvent.dragStart(
      screen.getByRole("button", { name: "1번 문제 끌어서 옮기기" }),
      { dataTransfer },
    );
    for (const type of ["dragOver", "drop"] as const) {
      const event = createEvent[type](rows[2], { dataTransfer });
      Object.defineProperty(event, "clientY", { value: 105 });
      fireEvent(rows[2], event);
    }
    // 3쪽 1번을 맨 뒤로 — 원본 차례가 되어 «순서 초기화»가 흐려진다
    expect(orderNames()).toEqual(["1쪽 2번", "1쪽 5번", "3쪽 1번"]);
    expect(screen.getByRole("button", { name: "순서 초기화" })).toBeDisabled();
    expect(screen.queryByText("문제를 원본 차례로 되돌렸습니다.")).toBeNull();
  });
});
