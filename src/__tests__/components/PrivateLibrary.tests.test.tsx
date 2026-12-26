import {
  act,
  renderHook,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PrivateLibrary from "@/components/unified/PrivateLibrary";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import { useTestLibrarySource } from "@/components/unified/useTestLibrarySource";
import type { TestLibraryItem } from "@/contracts/test.contract";
import { privateServer } from "../fixtures/privateCloud";

/**
 * 수학 «내 시험지»의 «오늘의 테스트»(원장님 2026-12-09 «함께 보이게»).
 * 매일 자동 출제 · 오늘의 테스트 생성 · 장바구니 · 예측 문제지의 시험(`test` 표)이 같은 목록의 한 종류로 선다 —
 * 반 이름 · 문항 수 · 시험일 · 상태 · 담은 곳(표의 칸으로만), 누르면 테스트 화면을 연다. 지우기 단추는 없다.
 * 동료의 시험은 «내 자료만»에서 빠진다. 수학 계정 자료 줄은 그대로다.
 */
afterEach(() => vi.unstubAllGlobals());

const item = (patch: Partial<TestLibraryItem>): TestLibraryItem => ({
  id: "00000000-0000-4000-8000-000000000001",
  testType: "daily",
  status: "draft",
  testDate: "2026-12-09",
  createdAt: "2026-12-09T00:00:00.000Z",
  className: "중2 기초반",
  studentName: null,
  problemCount: 10,
  origin: null,
  mine: true,
  ...patch,
});
const TESTS: TestLibraryItem[] = [
  item({ id: "00000000-0000-4000-8000-000000000001", origin: "autoDraft" }),
  item({
    id: "00000000-0000-4000-8000-000000000002",
    testType: "review",
    status: "printed",
    testDate: "2026-12-08",
    origin: "prediction",
    className: "중3 심화반",
    problemCount: 20,
  }),
  item({
    id: "00000000-0000-4000-8000-000000000003",
    testDate: "2026-12-07",
    studentName: "김학생",
    status: "confirmed",
    mine: false,
    className: "동료의 반",
  }),
];

async function seed(
  tests: TestLibraryItem[] | "fail" | "login",
  total?: number,
) {
  const server = privateServer();
  const client = new PrivateCloudClient("owner-a", server.transport);
  await client.save(
    "math-sheet",
    "draft",
    "수학 시험지",
    { problems: [{ id: "p1" }] },
    null,
  );
  const calls: string[] = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    if (path.startsWith("/api/tests/library")) {
      calls.push(path);
      return Promise.resolve(
        tests === "login"
          ? Response.json({}, { status: 401 })
          : tests === "fail"
            ? Response.json({ error: { message: "x" } }, { status: 500 })
            : Response.json({
                data: { items: tests, total: total ?? tests.length },
              }),
      );
    }
    return server.transport(input, init);
  });
  return calls;
}

function Library({
  onOpen,
  branchId,
}: {
  onOpen: (id: string) => void;
  branchId?: string;
}) {
  const tests = useTestLibrarySource({ active: true, onOpen });
  return (
    <PrivateLibrary
      storageScope="owner-a"
      branchId={branchId}
      canExport
      canStudio
      onOpenDraft={vi.fn()}
      onOpenExtraction={vi.fn()}
      extras={tests ? [tests] : undefined}
    />
  );
}
const row = (title: string) =>
  within(screen.getByRole("button", { name: `${title} 열기` }).closest("tr")!);

describe("수학 «내 시험지» — 오늘의 테스트", () => {
  it("같은 지점은 갱신 중에 줄을 유지하고 새 지점에는 앞선 응답을 싣지 않는다", async () => {
    const first = Promise.withResolvers<Response>();
    const second = Promise.withResolvers<Response>();
    const response = (name: string) =>
      Response.json({
        data: { items: [item({ className: name })], total: 1 },
      });
    const read = vi
      .fn()
      .mockResolvedValueOnce(response("첫 반"))
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    vi.stubGlobal("fetch", read);
    const { result, rerender } = renderHook(
      (scope) => useTestLibrarySource({ active: true, scope, onOpen: vi.fn() }),
      { initialProps: "owner:one" },
    );
    await waitFor(() =>
      expect(result.current?.rows[0]?.title).toContain("첫 반"),
    );
    act(() => result.current!.onRefresh());
    expect(result.current?.rows[0]?.title).toContain("첫 반");
    rerender("owner:two");
    expect(result.current?.rows).toHaveLength(0);
    await act(async () => second.resolve(response("새 반")));
    await act(async () => first.resolve(response("이전 반")));
    expect(result.current?.rows[0]?.title).toContain("새 반");
    vi.unstubAllGlobals();
  });

  it("같은 목록의 한 종류 — 반 · 유형 · 날짜 이름, 상태 · 담은 곳 · 문항 수, 누르면 테스트 화면을 연다", async () => {
    const calls = await seed(TESTS);
    const onOpen = vi.fn();
    render(<Library onOpen={onOpen} />);
    await screen.findByRole("button", {
      name: "중2 기초반 · 일일테스트 12월 9일 열기",
    });
    expect(calls).toEqual(["/api/tests/library"]);
    // 수학 계정 자료 줄은 그대로
    expect(row("수학 시험지").getByText("시험지")).toBeVisible();
    const auto = row("중2 기초반 · 일일테스트 12월 9일");
    const cells = auto.getAllByRole("cell");
    expect(cells).toHaveLength(8);
    expect(cells[1]).toHaveTextContent("오늘의 테스트");
    expect(cells[1]).toHaveTextContent("자동 출제");
    expect(cells[1]).not.toHaveTextContent("초안");
    expect(cells[3]).toHaveTextContent("10문항");
    expect(cells[4]).toHaveTextContent("초안");
    expect(cells[5]).toHaveTextContent("—");
    expect(auto.getByText("시험일 2026-12-09 · 반 전체")).toBeVisible();
    const predicted = row("중3 심화반 · 확인테스트 12월 8일");
    expect(predicted.getByText("예측 문제지")).toBeVisible();
    expect(predicted.getAllByRole("cell")[4]).toHaveTextContent("인쇄함");
    // 장바구니 · 직접 생성은 표에 가를 칸이 없다 — 표지 없음
    const student = row("동료의 반 · 일일테스트 12월 7일");
    expect(student.getByText("시험일 2026-12-07 · 학생 김학생")).toBeVisible();
    expect(student.queryByText("자동 출제")).toBeNull();
    expect(student.queryByText("예측 문제지")).toBeNull();
    // 여는 단추만 — 정보 · 삭제는 테스트 화면이 진다
    expect(auto.queryByRole("button", { name: /삭제/ })).toBeNull();
    expect(auto.queryByRole("button", { name: /정보/ })).toBeNull();
    expect(
      within(cells[7]).getByRole("button", {
        name: "중2 기초반 · 일일테스트 12월 9일 수정",
      }),
    ).toHaveAttribute("title", "테스트 화면 열기");
    fireEvent.click(
      within(cells[2]).getByRole("button", {
        name: "중2 기초반 · 일일테스트 12월 9일 열기",
      }),
    );
    expect(onOpen).toHaveBeenCalledWith("00000000-0000-4000-8000-000000000001");

    const kind = screen.getByRole("combobox", { name: "자료 종류" });
    const options = within(kind)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(options).toContain("오늘의 테스트 (3)");
    expect(options).toContain("자동 출제에서 (1)");
    expect(options).toContain("예측 문제지에서 (1)");
    fireEvent.change(kind, { target: { value: "test" } });
    expect(
      screen.queryByRole("button", { name: "수학 시험지 열기" }),
    ).toBeNull();
    fireEvent.change(kind, { target: { value: "from:autoDraft" } });
    expect(
      screen
        .getAllByRole("button", { name: / 열기$/ })
        .map((b) => b.textContent),
    ).toEqual(["중2 기초반 · 일일테스트 12월 9일"]);
  });

  it("«내 자료만»은 동료의 시험을 뺀다", async () => {
    await seed(TESTS);
    render(<Library onOpen={vi.fn()} branchId="branch-a" />);
    await screen.findByRole("button", {
      name: "동료의 반 · 일일테스트 12월 7일 열기",
    });
    fireEvent.change(screen.getByRole("combobox", { name: "보기 범위" }), {
      target: { value: "mine" },
    });
    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: "동료의 반 · 일일테스트 12월 7일 열기",
        }),
      ).toBeNull(),
    );
    expect(
      screen.getByRole("button", {
        name: "중2 기초반 · 일일테스트 12월 9일 열기",
      }),
    ).toBeVisible();
  });

  it("계정 목록만 401이면 시험 목록이 성공해도 가리고 복귀 뒤 계정 목록만 다시 읽는다", async () => {
    const calls = await seed(TESTS);
    const transport = globalThis.fetch;
    let deny = true;
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
      if (deny && String(input).includes("/api/library/documents"))
        return Promise.resolve(
          Response.json({ error: { message: "로그인" } }, { status: 401 }),
        );
      return transport(input, init);
    });
    render(<Library onOpen={vi.fn()} />);
    await screen.findByRole("alert");
    expect(screen.queryByText("중2 기초반")).toBeNull();
    deny = false;
    fireEvent.focus(window);
    expect(
      await screen.findByRole("button", { name: "수학 시험지 열기" }),
    ).toBeVisible();
    expect(calls).toHaveLength(1);
  });
  it.each(["focus", "button"])(
    "401 뒤 %s로 목록만 다시 읽으면 계정 시험지가 돌아온다",
    async (via) => {
      await seed("login");
      render(<Library onOpen={vi.fn()} />);
      await screen.findByRole("alert");
      const calls = await seed(TESTS);
      if (via === "focus") fireEvent.focus(window);
      else fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
      expect(
        await screen.findByRole("button", { name: "수학 시험지 열기" }),
      ).toBeVisible();
      expect(calls).toHaveLength(1);
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );
  it("시험 목록이 401이면 같은 화면에서 이미 열린 계정 시험지도 내린다", async () => {
    await seed("login");
    render(<Library onOpen={vi.fn()} />);
    await screen.findByRole("alert");
    await act(async () => {});
    expect(
      screen.queryByRole("button", { name: "수학 시험지 열기" }),
    ).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("로그인");
    expect(screen.getByRole("button", { name: /새로고침/ })).toBeVisible();
  });
  it("최근 개수만 실렸으면 한 줄로 알린다 · 못 읽으면 까닭을 알리고 계정 자료는 남는다", async () => {
    await seed(TESTS, 500);
    const view = render(<Library onOpen={vi.fn()} />);
    expect(
      await screen.findByText("오늘의 테스트는 최근 3개만 보입니다."),
    ).toBeVisible();
    view.unmount();
    await seed("fail");
    render(<Library onOpen={vi.fn()} />);
    expect(
      await screen.findByText(
        "오늘의 테스트를 불러오지 못했습니다. 새로고침해 주세요.",
      ),
    ).toBeVisible();
    expect(
      await screen.findByRole("button", { name: "수학 시험지 열기" }),
    ).toBeVisible();
  });
});
