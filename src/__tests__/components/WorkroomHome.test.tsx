/**
 * 수학 «오늘 수업» — 한 주에서 날을, 왼쪽에서 반을 고르면 오른쪽에 그 반의 학생과 시험지가 선다.
 *
 * 무엇을 잠그나
 * 1. 처음 서는 반은 지금 수업 → 다음 수업 → 첫 반. 고른 반은 그날에 머문다.
 * 2. 시험지는 학생 칸을 눌러 바로 연다. 시험지가 없는 학생은 이름으로 남는다.
 * 3. «확인할 것» → 그날로 옮겨 초안이 있는 반이 선다(지난 날도). 없으면 자리째 없다.
 * 4. 읽지 못한 것 · 아직 모르는 것 · 없는 것을 서로 다른 말로 가른다. 로딩 중에 0 을 찍지 않는다.
 * 5. 꺼진 메뉴의 구역은 없고 묻지도 않는다.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import WorkroomHome from "@/components/unified/WorkroomHome";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import type {
  HomeClass,
  HomeLessons,
  HomeWork,
  HomeWorkItem,
} from "@/contracts/home.contract";
import { addDays, weekOf } from "@/lib/home/day";

/** 2026-12-23(수) 18:30 KST */
const NOW = new Date("2026-12-23T09:30:00.000Z");
const TODAY = "2026-12-23";
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const cls = (n: number, over: Partial<HomeClass>): HomeClass => ({
  classId: uuid(n),
  name: `${n}반`,
  grade: "중1",
  times: [{ start: "19:00", end: "21:00" }],
  unit: null,
  students: [],
  works: [],
  ...over,
});
const student = (n: number, name: string) => ({ id: uuid(n), name });
const paper = (
  testId: number,
  studentId: number | null,
  state: HomeWorkItem["state"] = "draft",
): HomeWorkItem => ({
  testId: uuid(testId),
  studentId: studentId === null ? null : uuid(studentId),
  state,
});
const sheets = (
  items: HomeWorkItem[],
  kind: "daily" | "review" = "daily",
): HomeWork => ({ kind, taskId: null, title: null, endDate: null, items });
const answer = (day: string, over: Partial<HomeLessons> = {}): HomeLessons => ({
  today: TODAY,
  day,
  week: weekOf(day).map((date) => ({ day: date, count: 0, flags: 0 })),
  classes: [],
  total: 3,
  unscheduled: 0,
  drafts: { today: 0, past: 0, pastDay: null },
  ...over,
});

const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify({ data }), { status });
let days: Record<string, HomeLessons>;

const base = {
  data: {
    problems: [],
    total: 0,
    page: 1,
    pageSize: 12,
    grades: [],
    chapters: [],
  },
  draft: { id: "draft", title: "시험지", problems: [], updatedAt: "" },
  recent: [],
  hydrated: true,
  cloudStorage: true,
  onNew: vi.fn(),
  onBank: vi.fn(),
  onImport: vi.fn(),
  onFiles: vi.fn(),
  onOpen: vi.fn(),
  onOpenDocument: vi.fn(),
  canOpenDocument: () => true,
  onNavigate: vi.fn(),
};
const show = async (
  allowedMenus: WorkspaceMenu[] = ["home", "bank", "library", "teaching"],
) => {
  const view = render(<WorkroomHome {...base} allowedMenus={allowedMenus} />);
  await act(async () => {});
  return view;
};
const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
const region = (name: string | RegExp) =>
  within(screen.getByRole("region", { name }));
/** 왼쪽 반 목록의 단추 */
const row = (name: RegExp) =>
  within(screen.getByRole("list", { name: / 반$/ })).getByRole("button", {
    name,
  });

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  days = {};
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url) => {
    const { pathname, searchParams } = new URL(String(url), "http://test");
    if (pathname === "/api/home/lessons") {
      const day = searchParams.get("day")!;
      return json(days[day] ?? answer(day));
    }
    return json([]);
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("[수학 홈] 반 고르기", () => {
  it("지금 하는 수업이 먼저 서고, 다른 반을 고르면 그 반이 선다", async () => {
    days[TODAY] = answer(TODAY, {
      classes: [
        cls(1, {
          name: "낮반",
          times: [{ start: "14:00", end: "16:00" }],
          students: [student(21, "김하나"), student(22, "박두리")],
        }),
        cls(2, {
          name: "지금반",
          times: [{ start: "18:00", end: "20:00" }],
          unit: "일차방정식",
        }),
        cls(3, { name: "밤반", times: [{ start: "20:00", end: "22:00" }] }),
      ],
    });
    await show();
    expect(
      screen.getByRole("heading", { level: 1, name: "오늘 수업" }),
    ).toBeVisible();
    const live = region(/^지금반/);
    expect(live.getByText("수업 중")).toBeVisible();
    expect(
      live.getByText("중1 · 18:00–20:00 · 학생 없음 · 진도 일차방정식"),
    ).toBeVisible();
    expect(row(/지금반/)).toHaveAttribute("aria-current", "true");
    expect(row(/낮반/)).toHaveAttribute("data-ended");
    expect(row(/밤반/)).not.toHaveAttribute("data-ended");

    fireEvent.click(row(/낮반/));
    const picked = region("낮반");
    expect(picked.queryByText("수업 중")).toBeNull();
    // 기록이 없는 반에는 진도도 «없음»도 적지 않는다
    expect(picked.getByText("중1 · 14:00–16:00 · 학생 2명")).toBeVisible();
    expect(picked.getByText("김하나, 박두리")).toBeVisible();
    expect(row(/지금반/)).not.toHaveAttribute("aria-current");
  });

  it("지금 수업이 없으면 다음 수업, 모두 끝났으면 첫 반이 선다", async () => {
    const early = cls(1, {
      name: "낮반",
      times: [{ start: "14:00", end: "16:00" }],
    });
    days[TODAY] = answer(TODAY, {
      classes: [
        early,
        cls(2, { name: "밤반", times: [{ start: "20:00", end: "22:00" }] }),
      ],
    });
    const { unmount } = await show();
    expect(screen.getByRole("region", { name: "밤반" })).toBeVisible();
    unmount();

    days[TODAY] = answer(TODAY, {
      classes: [
        early,
        cls(2, { name: "저녁반", times: [{ start: "16:00", end: "18:00" }] }),
      ],
    });
    await show();
    expect(screen.getByRole("region", { name: "낮반" })).toBeVisible();
  });

  it("시험지는 학생마다 바로 열고, 시험지가 없는 학생은 이름으로 남는다", async () => {
    days[TODAY] = answer(TODAY, {
      classes: [
        cls(1, {
          name: "가반",
          students: [
            student(21, "김하나"),
            student(22, "박두리"),
            student(23, "최셋"),
          ],
          works: [
            sheets([paper(11, 21, "printed"), paper(12, 22)]),
            sheets([paper(13, 22, "confirmed")], "review"),
          ],
        }),
        cls(2, {
          name: "나반",
          students: [student(24, "이넷")],
          works: [sheets([paper(14, null, "confirmed")])],
        }),
        cls(3, { name: "다반", students: [student(25, "한다섯")] }),
      ],
    });
    await show();
    const first = region("가반");
    expect(first.getByText("초안 1장 · 인쇄함 1장")).toBeVisible();
    // 챙길 것(초안)이 앞에 선다
    expect(
      first
        .getAllByRole("link")
        .slice(1)
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["박두리초안", `/tests/${uuid(12)}`],
      ["김하나인쇄함", `/tests/${uuid(11)}`],
      ["박두리확정됨", `/tests/${uuid(13)}`],
    ]);
    expect(first.getByText("시험지 없는 학생 1명")).toBeVisible();
    expect(first.getByText("최셋")).toBeVisible();
    expect(
      first.getByRole("link", { name: "가반 시험지 만들기" }),
    ).toHaveAttribute("href", `/tests/new?classId=${uuid(1)}`);
    expect(row(/가반/)).toHaveTextContent("초안 1");
    expect(row(/나반/)).toHaveTextContent("확인함");

    // 반 전체에게 낸 시험지가 있으면 모두 받은 것이다
    fireEvent.click(row(/나반/));
    const second = region("나반");
    expect(second.getByRole("link", { name: /반 전체/ })).toBeVisible();
    expect(second.queryByText(/시험지 없는 학생/)).toBeNull();

    fireEvent.click(row(/다반/));
    const third = region("다반");
    expect(third.getByText("이날의 시험지가 아직 없습니다.")).toBeVisible();
    expect(third.getByText("오는 학생")).toBeVisible();
    fireEvent.click(third.getByRole("button", { name: "진도 기록" }));
    expect(base.onNavigate).toHaveBeenCalledWith("teaching");
    expect(window.location.search).toContain("teachingTab=lessons");
  });
});

describe("[수학 홈] 날짜", () => {
  it("다른 날을 고르면 그날을 읽고, 지난 날에는 «시험지 만들기»가 없다", async () => {
    const past = addDays(TODAY, -1);
    days[past] = answer(past, { classes: [cls(1, { name: "가반" })] });
    await show();
    fireEvent.click(screen.getByRole("button", { name: /^12월 22일 화요일/ }));
    await act(async () => {});
    expect(urls()).toContain(`/api/home/lessons?day=${past}`);
    expect(
      screen.getByRole("region", { name: "12월 22일 화요일" }),
    ).toBeVisible();
    expect(region("가반").queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "오늘로" }));
    expect(
      screen.getByRole("region", { name: "12월 23일 수요일" }),
    ).toBeVisible();
  });

  it("한 주의 띠가 수업과 초안을 말하고, 주를 넘기면 그 주를 읽는다", async () => {
    days[TODAY] = answer(TODAY, {
      week: weekOf(TODAY).map((day) => ({
        day,
        count: day === TODAY ? 4 : 0,
        flags: day === TODAY ? 2 : 0,
      })),
    });
    await show();
    const today = screen.getByRole("button", {
      name: "12월 23일 수요일, 수업 4개, 초안 2개",
    });
    expect(today).toHaveAttribute("aria-pressed", "true");
    expect(today).toHaveAttribute("aria-current", "date");
    fireEvent.click(screen.getByRole("button", { name: "다음 주" }));
    await act(async () => {});
    expect(urls()).toContain(`/api/home/lessons?day=${addDays(TODAY, 7)}`);
  });

  it("수업이 없는 날 · 시간표를 못 받은 학원 · 반이 없는 학원을 가른다", async () => {
    const friday = addDays(TODAY, 2);
    days[TODAY] = answer(TODAY, {
      week: weekOf(TODAY).map((day) => ({
        day,
        count: day === friday ? 4 : 0,
        flags: 0,
      })),
    });
    const { unmount } = await show();
    expect(screen.getByText("수업이 없는 날입니다.")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "다음 수업 12월 25일 금요일 · 4개" }),
    );
    expect(
      screen.getByRole("region", { name: "12월 25일 금요일" }),
    ).toBeVisible();
    unmount();

    days[TODAY] = answer(TODAY, {
      total: 1,
      unscheduled: 1,
      classes: [cls(1, { name: "가반", times: [] })],
    });
    const second = await show();
    expect(screen.getByRole("region", { name: "가반" })).toBeVisible();
    expect(
      screen.getByText("받은 수업 시간표가 없어 반을 모두 보입니다."),
    ).toBeVisible();
    // 시간이 없는 목록에는 시간 칸이 없다
    expect(screen.getByRole("list", { name: / 반$/ })).toHaveAttribute(
      "data-untimed",
    );
    second.unmount();

    days[TODAY] = answer(TODAY, { total: 0 });
    await show();
    expect(screen.getByText("등록된 반이 없습니다.")).toBeVisible();
    expect(screen.queryByRole("button", { name: /다음 주 보기/ })).toBeNull();
  });

  it("읽지 못했으면 «없음»이라 하지 않고, 다시 시도하면 선다", async () => {
    fetchMock.mockImplementationOnce(async () => json(null, 503));
    await show();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "수업을 불러오지 못했습니다.",
    );
    expect(screen.queryByText("수업이 없는 날입니다.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await act(async () => {});
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("수업이 없는 날입니다.")).toBeVisible();
  });

  it("읽는 동안에는 수를 찍지 않는다", async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));
    await show();
    const board = region("12월 23일 수요일");
    expect(board.getByText("수업을 불러오는 중입니다…")).toBeVisible();
    expect(board.queryByText(/수업 \d/)).toBeNull();
    expect(
      board.getByRole("button", { name: "12월 23일 수요일" }),
    ).toBeVisible();
    expect(screen.queryByRole("region", { name: "확인할 것" })).toBeNull();
  });
});

describe("[수학 홈] 확인할 것 · 이어하기 · 권한", () => {
  it("오늘 초안 → 초안이 있는 반이 서고 판으로 초점이 간다", async () => {
    days[TODAY] = answer(TODAY, {
      classes: [
        cls(1, { name: "가반", times: [{ start: "18:00", end: "20:00" }] }),
        cls(2, { name: "나반", works: [sheets([paper(12, null)])] }),
      ],
      drafts: { today: 1, past: 0, pastDay: null },
    });
    await show();
    expect(screen.getByRole("region", { name: /^가반/ })).toBeVisible();
    fireEvent.click(
      region("확인할 것").getByRole("button", { name: /오늘 시험지 초안/ }),
    );
    expect(screen.getByRole("region", { name: "나반" })).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "12월 23일 수요일" }),
    ).toHaveFocus();
  });

  it("지난 초안 → 그날로 옮긴다", async () => {
    const pastDay = addDays(TODAY, -2);
    const drafts = { today: 0, past: 3, pastDay };
    days[TODAY] = answer(TODAY, { drafts });
    days[pastDay] = answer(pastDay, {
      classes: [
        cls(1, { name: "가반" }),
        cls(2, { name: "나반", works: [sheets([paper(12, null)])] }),
      ],
      drafts,
    });
    await show();
    const button = region("확인할 것").getByRole("button", {
      name: /확인하지 않고 지난 초안/,
    });
    expect(button).toHaveTextContent("3장");
    fireEvent.click(button);
    await act(async () => {});
    expect(
      screen.getByRole("region", { name: "12월 21일 월요일" }),
    ).toBeVisible();
    expect(screen.getByRole("region", { name: "나반" })).toBeVisible();
  });

  it("최근 자료를 하던 단계로 열고, 열 수 없는 종류는 보이지 않는다", async () => {
    const saved = {
      problemCount: 12,
      updatedAt: "2026-12-23T05:05:00.000Z",
      workflow: null,
    };
    fetchMock.mockImplementation(async (url) =>
      String(url).startsWith("/api/library/documents")
        ? json([
            { ...saved, id: "a", kind: "draft", title: "중1 단원평가" },
            { ...saved, id: "b", kind: "extraction", title: "기출 모음" },
          ])
        : json(answer(TODAY)),
    );
    render(
      <WorkroomHome
        {...base}
        allowedMenus={["home", "library", "teaching"]}
        canOpenDocument={(item) => item.kind === "draft"}
      />,
    );
    const button = await region("이어하기").findByRole("button", {
      name: /중1 단원평가/,
    });
    expect(button).toHaveTextContent("12문항 · 오늘 14:05");
    expect(screen.queryByText("기출 모음")).toBeNull();
    fireEvent.click(button);
    expect(base.onOpenDocument).toHaveBeenCalledWith(
      expect.objectContaining({ id: "a", kind: "draft" }),
    );
  });

  it("보관함은 옆 메뉴와 같은 이름으로 부른다", async () => {
    render(
      <WorkroomHome
        {...base}
        allowedMenus={["home", "library"]}
        libraryLabel="우리학원 시험지"
      />,
    );
    await act(async () => {});
    fireEvent.click(
      region("이어하기").getByRole("button", { name: "우리학원 시험지" }),
    );
    expect(base.onNavigate).toHaveBeenCalledWith("library");
    expect(screen.queryByText("내 시험지")).toBeNull();
  });

  it("수업 메뉴가 없으면 그 구역도 요청도 없다", async () => {
    await show(["home", "library"]);
    expect(screen.queryByRole("group", { name: "날짜 고르기" })).toBeNull();
    expect(screen.queryByRole("region", { name: "확인할 것" })).toBeNull();
    expect(screen.getByRole("region", { name: "이어하기" })).toBeVisible();
    expect(urls().some((url) => url.startsWith("/api/home"))).toBe(false);
  });

  it("시험지를 볼 수 없는 계정에는 시험지 이야기를 하지 않는다", async () => {
    days[TODAY] = answer(TODAY, {
      classes: [cls(1, { name: "가반", students: [student(21, "김하나")] })],
      drafts: null,
    });
    await show(["home", "teaching"]);
    expect(region("가반").getByText("김하나")).toBeVisible();
    expect(screen.queryByText(/시험지/)).toBeNull();
    expect(screen.queryByRole("region", { name: "확인할 것" })).toBeNull();
  });
});
