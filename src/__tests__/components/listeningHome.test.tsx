/**
 * 학생 영어듣기 홈(원장님 2026-12-23) — 오늘 과제 · 밀린 과제 · 앞으로 · 과제 달력. 자료는 `/dev/listening-home` 과 같은 지어낸 것.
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
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ListeningHome,
  type ListeningHomeLoaders,
} from "@/components/learn/english-listening/home/ListeningHome";
import {
  dayLabel,
  dayState,
  entryLine,
  entryTitle,
  monthCells,
  monthTally,
  shiftMonth,
  stateWord,
} from "@/components/learn/english-listening/home/calendarView";
import {
  fixtureAssignments,
  fixtureCalendar,
  fixtureToday,
  type HomeScene,
} from "@/app/dev/listening-home/fixture";

afterEach(cleanup);

const TODAY = "2026-12-23";
function loaders(scene: HomeScene = "busy") {
  return {
    today: vi.fn(async () => fixtureToday(TODAY, scene)),
    calendar: vi.fn(async (month: string) =>
      fixtureCalendar(month, TODAY, scene),
    ),
    assignments: vi.fn(async () => fixtureAssignments(scene)),
  } satisfies ListeningHomeLoaders;
}
const href = (id: string, date: string) => `/p?homework=${id}&date=${date}`;

describe("calendarView — 달력 칸 · 낱말", () => {
  it("일요일부터 일곱 칸씩 · 앞뒤는 빈 칸", () => {
    const weeks = monthCells("2026-12");
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([
      null,
      null,
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(weeks.at(-1)!.slice(4)).toEqual(["2026-12-31", null, null]);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
  it("달 넘기기 · 날 이름", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(dayLabel("2026-12-23")).toBe("12월 23일 (수)");
  });
  it("오늘의 덜 함은 «하는 중» · 한 날에 둘이면 손이 더 가야 하는 쪽", () => {
    expect(stateWord("partial", TODAY, TODAY)).toBe("하는 중");
    expect(stateWord("partial", "2026-12-18", TODAY)).toBe("덜 함");
    const day = fixtureCalendar("2026-12", TODAY, "busy").days.find(
      (d) => d.date === "2026-12-21",
    )!;
    expect(dayState(day)).toBe("missed");
    expect(entryTitle(day.homeworks[0]!)).toBe("2025 봄 · 변형 중");
    expect(entryLine(day.homeworks[0]!)).toBe("10문항 중 0문항 끝냄");
  });
  it("이 달의 셈 — 지난 과제 날 중 다 한 날", () => {
    const { days } = fixtureCalendar("2026-12", TODAY, "quiet");
    expect(monthTally(days, TODAY)).toMatchObject({ done: 12, due: 13 });
  });
});

describe("ListeningHome", () => {
  function show(l: ListeningHomeLoaders, withCalendar = false) {
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={(id) => "/L/" + id}
        withCalendar={withCalendar}
      />,
    );
  }
  it("배정이 늦으면 오늘 몫만 보고 과제가 없다고 먼저 알리지 않는다", async () => {
    const slow = Promise.withResolvers<ReturnType<typeof fixtureAssignments>>();
    const l = loaders("quiet");
    l.today.mockResolvedValue({ date: TODAY, homeworks: [] });
    l.assignments.mockReturnValue(slow.promise);
    await act(async () => show(l));
    expect(screen.queryByText("오늘은 과제가 없습니다.")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("불러오는 중");
    await act(async () => slow.resolve([]));
    expect(await screen.findByText("오늘은 과제가 없습니다.")).toBeVisible();
  });
  it.each(["assignments", "calendar"] as const)(
    "먼저 온 503 뒤 %s가 401이면 전체 명단과 과제를 내린다",
    async (key) => {
      const l = loaders();
      show(l, key === "calendar");
      await screen.findByRole("region", { name: "오늘 과제" });
      l.today.mockRejectedValueOnce(new Error("503"));
      l[key].mockRejectedValueOnce(
        Object.assign(new Error("로그인 확인"), { status: 401 }),
      );
      await act(async () => {
        fireEvent.focus(window);
      });
      expect(screen.queryAllByRole("link")).toHaveLength(0);
      expect(screen.getByRole("alert")).toHaveTextContent("로그인");
    },
  );
  it("한쪽 503 뒤 보던 과제에는 오류와 다시 읽기가 있다", async () => {
    const l = loaders();
    show(l);
    await screen.findByRole("region", { name: "오늘 과제" });
    l.assignments.mockRejectedValueOnce(new Error("연결 실패"));
    await act(async () => fireEvent.focus(window));
    expect(document.querySelector("a[href='/L/assign-1']")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(l.assignments).toHaveBeenCalledTimes(3);
  });
  it("배정 조회가 실패해도 오늘 몫에서 빠진 이어 하기를 없앤다", async () => {
    const l = loaders();
    show(l);
    await screen.findByRole("region", { name: "오늘 과제" });
    l.assignments.mockRejectedValueOnce(new Error("망 끊김"));
    l.today.mockResolvedValueOnce({ date: TODAY, homeworks: [] });
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(document.querySelector("a[href*='hw-steps']")).toBeNull();
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByRole("button", { name: "다시 불러오기" })).toBeVisible();
  });
  it("달력만 403이면 대기를 끝내고 버튼으로 다시 확인한다", async () => {
    const l = loaders();
    l.calendar.mockRejectedValueOnce(
      Object.assign(new Error("거절"), { status: 403 }),
    );
    show(l, true);
    await screen.findByRole("region", { name: "오늘 과제" });
    await screen.findByRole("alert");
    expect(screen.queryByText(/달력을 불러오는 중/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    await waitFor(() => expect(l.calendar).toHaveBeenCalledTimes(2));
  });
  it("자정 뒤 오늘 몫이 늦고 달력만 새 날짜면 빈 달로 알리지 않는다", async () => {
    const l = loaders("busy");
    show(l, true);
    await waitFor(() => expect(l.calendar).toHaveBeenCalledTimes(1));
    l.calendar.mockImplementationOnce(async (m) =>
      fixtureCalendar(m, "2026-12-24", "quiet"),
    );
    l.today.mockRejectedValueOnce(new Error("503"));
    await act(async () => fireEvent.focus(window));
    expect(l.calendar).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("이 달에는 과제가 없습니다.")).toBeNull();
    expect(screen.getByText("달력을 불러오지 못했습니다.")).toBeVisible();
  });
  it("자정에 달력 조회가 실패해도 오늘을 다음 과제로 쓰지 않는다", async () => {
    const l = loaders("quiet");
    l.today
      .mockResolvedValueOnce({ date: TODAY, homeworks: [] })
      .mockResolvedValueOnce({ date: "2026-12-24", homeworks: [] });
    show(l);
    await screen.findByText(/다음 과제 12월 24일/);
    l.calendar.mockRejectedValueOnce(new Error("503"));
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(screen.queryByText(/다음 과제 12월 24일/)).toBeNull();
    expect(screen.getByRole("alert")).toBeVisible();
  });

  it.each([401, 403])(
    "달력만 %i로 거절된 뒤 복귀하면 과제는 계속 읽고 달력은 로그인만 확인한다",
    async (status) => {
      const l = loaders();
      l.calendar.mockRejectedValueOnce(
        Object.assign(new Error("거절"), { status }),
      );
      render(
        <ListeningHome
          loaders={l}
          portionHref={href}
          assignmentHref={() => "#"}
        />,
      );
      if (status === 401) await screen.findByRole("alert");
      else await screen.findByRole("region", { name: "오늘 과제" });
      await act(async () => {
        fireEvent.focus(window);
      });
      expect(l.today).toHaveBeenCalledTimes(2);
      expect(l.calendar).toHaveBeenCalledTimes(status === 401 ? 2 : 1);
    },
  );

  it.each([0, 401, 408, 429, 503, 403])(
    "첫 조회 실패 %i 뒤 복귀와 직접 다시 읽기",
    async (status) => {
      const l = loaders();
      const cause = status
        ? Object.assign(new Error("조회 실패"), { status })
        : new TypeError("연결 실패");
      l.today.mockRejectedValueOnce(new Error("불러오기 실패", { cause }));
      render(
        <ListeningHome
          loaders={l}
          portionHref={href}
          assignmentHref={() => "#"}
        />,
      );
      await screen.findByRole("alert");
      await act(async () => {
        fireEvent.focus(window);
      });
      if (status === 403) {
        expect(l.today).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
      }
      expect(l.today).toHaveBeenCalledTimes(2);
      expect(
        await screen.findByRole("region", { name: "오늘 과제" }),
      ).toBeVisible();
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("창에 돌아온 뒤 일시 장애가 나도 같은 학생의 과제 줄을 남긴다", async () => {
    const l = loaders();
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    await screen.findByRole("region", { name: "오늘 과제" });
    l.today.mockRejectedValueOnce(new Error("연결 끊김"));
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(screen.getByRole("region", { name: "오늘 과제" })).toBeVisible();
  });
  it("달력이 닫혀 있어도 오늘 몫이 비었으면 다음 과제 날을 읽는다", async () => {
    const l = loaders("quiet");
    l.today.mockResolvedValue({ date: TODAY, homeworks: [] });
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
        withCalendar={false}
      />,
    );
    await screen.findByText("다음 과제 12월 24일 (목) · 20문항");
    expect(l.calendar).toHaveBeenCalledTimes(1);
  });

  it("달력이 없고 오늘 과제가 있으면 다음 과제를 읽지 않는다", async () => {
    const l = loaders();
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
        withCalendar={false}
      />,
    );
    await screen.findByRole("region", { name: "오늘 과제" });
    expect(l.calendar).not.toHaveBeenCalled();
  });

  it("배정 목록을 기다리는 중에도 오늘 날짜가 오면 달력을 읽는다", async () => {
    const l = loaders();
    l.assignments.mockImplementation(() => new Promise(() => {}));
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    await waitFor(() => expect(l.calendar).toHaveBeenCalledWith("2026-12"));
  });

  it("돌아올 때 보임과 초점이 겹쳐도 과제와 배정을 한 번씩만 갱신한다", async () => {
    const l = loaders();
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    await screen.findByRole("region", { name: "오늘 과제" });
    fireEvent(document, new Event("visibilitychange"));
    fireEvent(window, new Event("focus"));
    expect(l.today).toHaveBeenCalledTimes(2);
    expect(l.assignments).toHaveBeenCalledTimes(2);
  });

  it("돌아온 창에서 다음 읽기가 먼저 끝나면 처음 배정 목록은 버린다", async () => {
    const l = loaders();
    const old = Promise.withResolvers<ReturnType<typeof fixtureAssignments>>();
    l.assignments.mockReturnValueOnce(old.promise).mockResolvedValueOnce([]);
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    fireEvent(window, new Event("focus"));
    await screen.findByRole("region", { name: "오늘 과제" });
    await act(async () => old.resolve(fixtureAssignments("busy")));
    expect(
      screen.queryByRole("region", { name: "선생님이 배정한 듣기" }),
    ).toBeNull();
  });

  it("오늘 과제 · 밀린 과제 · 배정한 듣기 · 앞으로의 과제는 목록 없이", async () => {
    render(
      <ListeningHome
        loaders={loaders()}
        portionHref={href}
        assignmentHref={(id) => `/a/${id}`}
      />,
    );
    const today = await screen.findByRole("region", { name: "오늘 과제" });
    expect(
      within(today).getByRole("list", { name: "10문항 중 3문항 끝냄" }),
    ).toBeInTheDocument();
    expect(
      within(today).getByRole("link", { name: "이어 하기" }),
    ).toHaveAttribute("href", "/p?homework=hw-steps&date=2026-12-23");
    const late = screen.getByRole("region", { name: "밀린 과제" });
    expect(
      within(late)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual([
      expect.stringContaining("12월 21일 (월) 몫 · 12월 28일 (월)까지"),
      expect.stringContaining("4문항 남음"),
    ]);
    expect(
      screen.getByRole("region", { name: "선생님이 배정한 듣기" }),
    ).toHaveTextContent("1단원 대화 듣기");
    // 앞으로의 과제는 달력의 «예정» 칸이 보인다 — 목록으로 되풀이하지 않는다(원장님 2026-12-23 «중복 멘트 제거»)
    expect(screen.queryByRole("region", { name: "앞으로의 과제" })).toBeNull();
  });

  it("달력 — 과제 날만 단추 · 날을 누르면 그날 · 달을 넘기면 그 달을 읽는다", async () => {
    const l = loaders();
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    const cal = await screen.findByRole("region", { name: "과제 달력" });
    await within(cal).findByRole("button", { name: "12월 21일 (월) 안 함" });
    // 과제가 없는 날은 단추가 아니다(D-30)
    expect(within(cal).queryByRole("button", { name: /12월 20일/ })).toBeNull();
    // 오늘은 왼쪽 «오늘 과제»가 보이므로 달력 아래에 되풀이하지 않는다 — 날을 누르라는 한 줄만
    expect(cal).not.toHaveTextContent("10문항 중 3문항 끝냄");
    expect(cal).toHaveTextContent("날짜를 누르면 그날 과제가 보입니다.");
    await userEvent.click(
      within(cal).getByRole("button", { name: "12월 21일 (월) 안 함" }),
    );
    expect(within(cal).getByRole("link", { name: "시작" })).toHaveAttribute(
      "href",
      "/p?homework=hw-steps&date=2026-12-21",
    );
    // 기한이 지난 날은 단추가 없다
    await userEvent.click(
      within(cal).getByRole("button", { name: "12월 2일 (수) 안 함" }),
    );
    expect(within(cal).queryByRole("link")).toBeNull();
    // 달 넘기기 · 이번 달로
    await userEvent.click(within(cal).getByRole("button", { name: "다음 달" }));
    await waitFor(() => expect(l.calendar).toHaveBeenLastCalledWith("2027-01"));
    expect(within(cal).getByText("2027년 1월")).toBeInTheDocument();
    await userEvent.click(
      within(cal).getByRole("button", { name: "2027년 1월" }),
    );
    await waitFor(() => expect(l.calendar).toHaveBeenLastCalledWith("2026-12"));
  });

  it("영어 홈이 있으면 달력은 이 화면에 없다 — 밀린 과제와 배정한 듣기가 그 자리에 선다(원장님 2026-12-24 «달력도 홈으로 옮기고»)", async () => {
    render(
      <ListeningHome
        loaders={loaders()}
        portionHref={href}
        assignmentHref={() => "#"}
        withCalendar={false}
      />,
    );
    await screen.findByRole("region", { name: "오늘 과제" });
    expect(screen.queryByRole("region", { name: "과제 달력" })).toBeNull();
    expect(
      screen.getByRole("region", { name: "밀린 과제" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "선생님이 배정한 듣기" }),
    ).toBeInTheDocument();
  });

  it("오늘 과제가 없으면 다음 과제 날 · 오늘 몫을 다 하면 마쳤다는 한 줄", async () => {
    const empty = loaders("quiet");
    empty.today.mockResolvedValue({ date: TODAY, homeworks: [] });
    render(
      <ListeningHome
        loaders={empty}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    expect(
      await screen.findByText("다음 과제 12월 24일 (목) · 20문항"),
    ).toBeInTheDocument();
    cleanup();
    render(
      <ListeningHome
        loaders={loaders("clear")}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    expect(
      await screen.findByText("오늘 과제를 마쳤습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "밀린 과제" })).toBeNull();
  });

  it("다른 화면으로 가는 단추는 이 화면에 없다 — 지문 풀이도 수학도 윗줄 메뉴가 그 길이다(원장님 2026-12-24 «헤더로 올려» · «철저히 구분»)", async () => {
    render(
      <ListeningHome
        loaders={loaders()}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    await screen.findByRole("region", { name: "오늘 과제" });
    expect(screen.queryByRole("link", { name: /지문/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "학습 홈" })).toBeNull();
  });

  it("읽기에 실패하면 다시 불러오기", async () => {
    const l = loaders();
    l.today.mockRejectedValueOnce(new Error("목록을 불러오지 못했습니다."));
    render(
      <ListeningHome
        loaders={l}
        portionHref={href}
        assignmentHref={() => "#"}
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "목록을 불러오지 못했습니다.",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "다시 불러오기" }),
    );
    expect(
      await screen.findByRole("region", { name: "오늘 과제" }),
    ).toBeInTheDocument();
  });
});
