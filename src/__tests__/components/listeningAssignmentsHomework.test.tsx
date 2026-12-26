/**
 * 학생의 «영어듣기» 첫 화면 — 배정된 것의 한 목록(원장님 2026-12-22 «선생님의 배정화면과 학생의 듣기 화면을 완전하게 연동»).
 *
 *  - 듣기평가 연습의 숙제 몫(오늘 · 받는 기한 안의 늦은 몫)과 기존 듣기 과제를 한 목록에 — «듣기평가 연습» 입구 카드는 없다.
 *  - 숙제 줄의 단추는 그 몫을 바로 여는 주소(`/learn/english-listening/practice?homework=&date=`).
 *  - 둘 다 없으면 빈 상태 한 줄 · 숙제를 다 했으면 «오늘 숙제를 마쳤습니다.»
 *  - 창에 돌아오면 다시 읽는다.
 *  - 연습 스위치가 꺼져 있으면 연습 API 를 부르지 않는다(지금 그대로).
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ListeningAssignments } from "@/components/learn/english-listening/ListeningAssignments";
import type { PracticeToday } from "@/components/learn/english-listening/practice/types";

afterEach(() => {
  vi.unstubAllGlobals();
});

const HW = "3c9d1e2f-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
const SET = "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e01";
const item = (n: number, status: "todo" | "doing" | "done") => ({
  setId: SET,
  itemId: `7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e1${n}`,
  grade: "middle2" as const,
  year: 2026,
  round: 1,
  kind: "original" as const,
  number: n,
  type: "number",
  runId: null,
  status,
});
const today = (
  items: ReturnType<typeof item>[],
  late: PracticeToday["homeworks"][number]["late"] = [],
): PracticeToday => ({
  date: "2026-12-22",
  homeworks: [
    {
      homeworkId: HW,
      policy: {
        dictationScope: "wrongOnly",
        dictationForm: "basic",
        passMark: 70,
        retryBelowPass: true,
      },
      items,
      late,
    },
  ],
});
const ASSIGNMENT = {
  id: "5d6e7f80-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  title: "3단원 듣기",
  mode: "practice",
  audioSource: "student_device",
  opensAt: "2026-12-20T00:00:00.000Z",
  closesAt: "2026-12-29T00:00:00.000Z",
  status: "ready",
};

function stub(assignments: unknown[], practice: PracticeToday | null) {
  const fetcher = vi.fn(async (input: string) => {
    const url = String(input);
    if (url.startsWith("/api/english/learn/listening/practice/today"))
      return Response.json(practice ?? { date: "2026-12-22", homeworks: [] });
    if (url === "/api/english/learn/listening")
      return Response.json({ data: assignments });
    return Response.json(
      { error: { code: "NOT_FOUND", message: "없음" } },
      { status: 404 },
    );
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

describe("영어듣기 첫 화면 — 배정된 것의 한 목록", () => {
  it("돌아오는 두 신호에 처음 보던 배정을 유지하고 한 번만 읽는다", async () => {
    const list = stub([ASSIGNMENT], null);
    render(<ListeningAssignments />);
    await screen.findByText(ASSIGNMENT.title);
    list.mockResolvedValue(Response.json({}, { status: 503 }));
    fireEvent(document, new Event("visibilitychange"));
    fireEvent(window, new Event("focus"));
    await act(async () => {});
    expect(list).toHaveBeenCalledTimes(2);
    expect(screen.getByText(ASSIGNMENT.title)).toBeVisible();
  });

  it("503이어도 배정에서 빠진 과제는 바로 내리고 보던 숙제에는 실패를 알린다", async () => {
    const list = stub([ASSIGNMENT], today([item(1, "doing")]));
    render(<ListeningAssignments practice />);
    await screen.findByText(ASSIGNMENT.title);
    list.mockImplementation(async (input: string) =>
      String(input).includes("practice/today")
        ? Response.json({}, { status: 503 })
        : Response.json({ data: [] }),
    );
    await act(async () => fireEvent.focus(window));
    expect(screen.queryByText(ASSIGNMENT.title)).toBeNull();
    expect(screen.getByRole("link", { name: "이어 하기" })).toBeVisible();
    expect(screen.getByRole("alert")).toBeVisible();
  });
  it("숙제 503 뒤 배정 401이 오면 보던 줄을 전부 내린다", async () => {
    const list = stub([ASSIGNMENT], today([item(1, "todo")]));
    render(<ListeningAssignments practice />);
    await screen.findByText(ASSIGNMENT.title);
    list.mockImplementation(async (input: string) => {
      if (String(input).includes("practice/today"))
        return Response.json(
          { error: { code: "SERVER", message: "장애" } },
          { status: 503 },
        );
      await Promise.resolve();
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "로그인 확인" } },
        { status: 401 },
      );
    });
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(
      screen
        .queryAllByRole("link")
        .filter((a) => a.getAttribute("href")?.startsWith("/learn/english")),
    ).toHaveLength(0);
    expect(screen.getByRole("alert")).toHaveTextContent("로그인");
  });
  it.each([0, 401, 408, 429, 503])(
    "첫 조회 %i 뒤 복귀하면 배정 목록을 되살린다",
    async (status) => {
      const list = stub([ASSIGNMENT], null);
      if (status) list.mockResolvedValueOnce(Response.json({}, { status }));
      else list.mockRejectedValueOnce(new TypeError("연결 실패"));
      render(<ListeningAssignments />);
      await screen.findByRole("alert");
      await act(async () => {
        fireEvent.focus(window);
      });
      expect(list).toHaveBeenCalledTimes(2);
      expect(screen.getByText(ASSIGNMENT.title)).toBeVisible();
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("처음부터 403이면 창을 오갈 때 거절을 반복하지 않는다", async () => {
    const list = stub([], null);
    list.mockResolvedValue(Response.json({}, { status: 403 }));
    render(<ListeningAssignments />);
    await screen.findByRole("alert");
    fireEvent(window, new Event("focus"));
    expect(list).toHaveBeenCalledTimes(1);
    list.mockResolvedValue(Response.json({ data: [ASSIGNMENT] }));
    fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    expect(await screen.findByText(ASSIGNMENT.title)).toBeVisible();
  });

  it("숙제 몫과 듣기 과제가 한 목록 · 입구 카드는 없다 · 숙제 줄은 그 몫을 바로 연다", async () => {
    stub([ASSIGNMENT], today([item(1, "todo"), item(2, "todo")]));
    render(<ListeningAssignments practice />);
    const list = await screen.findByRole("list", { name: "배정된 듣기" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText("듣기평가 과제 · 오늘")).toBeTruthy();
    expect(within(rows[0]!).getByText("2026 봄 · 실제 기출")).toBeTruthy();
    expect(
      within(rows[0]!).getByRole("link", { name: "시작" }).getAttribute("href"),
    ).toBe(`/learn/english-listening/practice?homework=${HW}&date=2026-12-22`);
    expect(within(rows[1]!).getByText("3단원 듣기")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "듣기평가 연습" })).toBeNull();
    expect(screen.queryByText("회차 연습 · 실전처럼 · 듣기 과제")).toBeNull();
  });

  it("하던 몫은 «이어 하기» · 늦은 몫은 날짜로 · 다 한 오늘 몫은 줄이 없다", async () => {
    stub(
      [],
      today(
        [item(1, "done"), item(2, "done")],
        [{ date: "2026-12-19", items: [item(1, "doing"), item(2, "todo")] }],
      ),
    );
    render(<ListeningAssignments practice />);
    const list = await screen.findByRole("list", { name: "배정된 듣기" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(1);
    expect(
      within(rows[0]!).getByText("듣기평가 과제 · 12월 19일 몫"),
    ).toBeTruthy();
    expect(
      within(rows[0]!)
        .getByRole("link", { name: "이어 하기" })
        .getAttribute("href"),
    ).toBe(`/learn/english-listening/practice?homework=${HW}&date=2026-12-19`);
  });

  it("오늘 숙제를 마쳐도 배정이 오는 중이면 완료 안내를 기다린다", async () => {
    const slow = Promise.withResolvers<Response>();
    const list = stub([], today([item(1, "done")]));
    const fetcher = list.getMockImplementation()!;
    list.mockImplementation((input) =>
      String(input).includes("practice/today") ? fetcher(input) : slow.promise,
    );
    await act(async () => {
      render(<ListeningAssignments practice />);
    });
    expect(screen.queryByText("오늘 과제를 마쳤습니다.")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("불러오는 중");
    await act(async () => slow.resolve(Response.json({ data: [ASSIGNMENT] })));
    expect(await screen.findByText(ASSIGNMENT.title)).toBeVisible();
  });
  it("둘 다 없으면 빈 상태 한 줄", async () => {
    stub([], null);
    render(<ListeningAssignments practice />);
    expect(
      await screen.findByText(
        "배정된 과제가 없습니다. 선생님이 과제를 내면 여기에 표시됩니다.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("list", { name: "배정된 듣기" })).toBeNull();
  });

  it("오늘 숙제를 다 했고 다른 것이 없으면 «오늘 숙제를 마쳤습니다.»", async () => {
    stub([], today([item(1, "done"), item(2, "done")]));
    render(<ListeningAssignments practice />);
    expect(await screen.findByText("오늘 과제를 마쳤습니다.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "배정된 듣기" })).toBeNull();
  });

  it("창에 돌아오면 다시 읽는다", async () => {
    const fetcher = stub([], null);
    render(<ListeningAssignments practice />);
    await screen.findByText(
      "배정된 과제가 없습니다. 선생님이 과제를 내면 여기에 표시됩니다.",
    );
    const calls = fetcher.mock.calls.length;
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(fetcher.mock.calls.length).toBe(calls + 2);
  });

  it("연습 스위치가 꺼져 있으면 연습 API 를 부르지 않는다 · 빈 상태는 지금 문구", async () => {
    const fetcher = stub([], null);
    render(<ListeningAssignments />);
    expect(
      await screen.findByText(
        "배정된 듣기가 없습니다. 선생님이 자료를 배정하면 여기에 표시됩니다.",
      ),
    ).toBeTruthy();
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/practice")),
    ).toBe(false);
  });
});
