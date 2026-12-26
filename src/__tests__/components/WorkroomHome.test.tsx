/**
 * 수학 홈 «오늘 작업» — 그날의 수업과 시험지가 본문이고, 확인할 것이 그날의 초안으로 데려간다.
 *
 * 무엇을 잠그나
 * 1. 수업은 시작 시각 차례 · 지금 하는 수업은 «수업 중» · 끝난 수업은 접는다(모두 끝났으면 안 접는다).
 * 2. 시험지는 줄을 펼쳐 바로 연다. 없으면 그 반으로 «시험지 만들기».
 * 3. «확인할 것» → 그날로 옮겨 초안이 있는 반을 모두 펼친다(지난 날도).
 * 4. 읽지 못한 것 · 아직 모르는 것 · 없는 것을 서로 다른 말로 가른다. 로딩 중에 0 을 찍지 않는다.
 * 5. 꺼진 메뉴의 구역은 없고 묻지도 않는다.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import WorkroomHome from "@/components/unified/WorkroomHome";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import type { HomeLesson, HomeLessons } from "@/contracts/home.contract";
import { addDays, weekOf } from "@/lib/home/day";

/** 2026-12-23(수) 18:30 KST */
const NOW = new Date("2026-12-23T09:30:00.000Z");
const TODAY = "2026-12-23";
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const lesson = (n: number, over: Partial<HomeLesson>): HomeLesson => ({
  classId: uuid(n),
  name: `${n}반`,
  grade: "중1",
  times: [{ start: "19:00", end: "21:00" }],
  students: 5,
  unit: null,
  sheets: [],
  ...over,
});
const sheet = (
  n: number,
  over: Partial<HomeLesson["sheets"][number]> = {},
) => ({
  testId: uuid(n),
  studentName: null,
  testType: "daily" as const,
  status: "draft" as const,
  auto: true,
  ...over,
});
const answer = (day: string, over: Partial<HomeLessons> = {}): HomeLessons => ({
  today: TODAY,
  day,
  week: weekOf(day).map((date) => ({ day: date, lessons: 0, drafts: 0 })),
  lessons: [],
  classes: 3,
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
const panel = (name: string) => within(screen.getByRole("region", { name }));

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
});

describe("[수학 홈] 오늘 수업", () => {
  it("오늘 날짜가 서고, 수업은 시각 차례 · 지금 수업은 «수업 중» · 끝난 수업은 접힌다", async () => {
    days[TODAY] = answer(TODAY, {
      lessons: [
        lesson(1, {
          name: "낮반",
          times: [{ start: "14:00", end: "16:00" }],
          sheets: [sheet(11)],
        }),
        lesson(2, {
          name: "지금반",
          times: [{ start: "18:00", end: "20:00" }],
        }),
        lesson(3, { name: "밤반", times: [{ start: "20:00", end: "22:00" }] }),
      ],
    });
    await show();
    expect(
      screen.getByRole("heading", { level: 1, name: "오늘 작업" }),
    ).toBeVisible();
    expect(screen.getByText("12월 23일 수요일")).toBeVisible();
    const today = panel("오늘 수업");
    const list = today.getByRole("list", { name: "12월 23일 수요일 수업" });
    expect(within(list).queryByText("낮반")).toBeNull();
    expect(
      within(list)
        .getAllByText(/^\d\d:\d\d$/)
        .map((item) => item.textContent),
    ).toEqual(["18:00", "20:00"]);
    expect(within(list).getAllByText("수업 중")).toHaveLength(1);

    const ended = today.getByRole("button", { name: /끝난 수업 1개/ });
    expect(ended).toHaveTextContent("초안 1");
    fireEvent.click(ended);
    expect(within(list).getByText("낮반")).toBeVisible();
  });

  it("오늘 수업이 모두 끝났으면 접지 않고 그대로 보인다", async () => {
    days[TODAY] = answer(TODAY, {
      lessons: [
        lesson(1, { name: "낮반", times: [{ start: "14:00", end: "16:00" }] }),
      ],
    });
    await show();
    expect(screen.getByText("낮반")).toBeVisible();
    expect(screen.queryByText(/끝난 수업/)).toBeNull();
  });

  it("시험지가 있으면 펼쳐 바로 열고, 없으면 그 반의 시험지를 만든다", async () => {
    days[TODAY] = answer(TODAY, {
      lessons: [
        lesson(1, {
          name: "가반",
          unit: "일차방정식",
          sheets: [
            sheet(11, { studentName: "김하나" }),
            sheet(12, { testType: "review", status: "confirmed" }),
          ],
        }),
        lesson(2, { name: "나반", students: 0 }),
      ],
    });
    await show();
    // 기록이 없는 반에는 진도도 «없음»도 적지 않는다
    expect(screen.getAllByText(/^진도/)).toHaveLength(1);
    expect(screen.getByText("진도 일차방정식")).toBeVisible();
    expect(screen.getByText(/학생 없음/)).toBeVisible();
    const toggle = screen.getByRole("button", {
      name: "가반 시험지 2장, 초안 1장",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    const first = screen.getByRole("link", { name: /김하나/ });
    expect(first).toHaveAttribute("href", `/tests/${uuid(11)}`);
    expect(first).toHaveTextContent("일일테스트");
    expect(first).toHaveTextContent("초안");
    const second = screen.getByRole("link", { name: /반 전체/ });
    expect(second).toHaveTextContent("확인테스트");
    expect(second).toHaveTextContent("확정됨");
    expect(
      screen.getByRole("link", { name: "나반 시험지 만들기" }),
    ).toHaveAttribute("href", `/tests/new?classId=${uuid(2)}`);
  });

  it("다른 날을 고르면 그날을 읽고, 지난 날에는 «시험지 만들기»가 없다", async () => {
    const past = addDays(TODAY, -1);
    days[past] = answer(past, { lessons: [lesson(1, { name: "가반" })] });
    await show();
    fireEvent.click(screen.getByRole("button", { name: /^12월 22일 화요일/ }));
    await act(async () => {});
    expect(urls()).toContain(`/api/home/lessons?day=${past}`);
    const other = panel("12월 22일 수업");
    expect(other.getByText("가반")).toBeVisible();
    expect(other.queryByText(/시험지/)).toBeNull();
    fireEvent.click(other.getByRole("button", { name: "오늘로" }));
    expect(screen.getByRole("region", { name: "오늘 수업" })).toBeVisible();
  });

  it("수업이 없는 날 · 시간표를 못 받은 학원 · 반이 없는 학원을 가른다", async () => {
    const week = weekOf(TODAY).map((date) => ({
      day: date,
      lessons: date === addDays(TODAY, 2) ? 4 : 0,
      drafts: 0,
    }));
    days[TODAY] = answer(TODAY, { week });
    const { unmount } = await show();
    expect(screen.getByText("수업이 없는 날입니다.")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "다음 수업 12월 25일 금요일 · 4개" }),
    );
    expect(
      screen.getByRole("region", { name: "12월 25일 수업" }),
    ).toBeVisible();
    unmount();

    days[TODAY] = answer(TODAY, {
      classes: 1,
      unscheduled: 1,
      lessons: [lesson(1, { name: "가반", times: [] })],
    });
    const second = await show();
    const all = panel("오늘 수업");
    expect(all.getByText("가반")).toBeVisible();
    expect(
      all.getByText("받은 수업 시간표가 없어 반을 모두 보입니다."),
    ).toBeVisible();
    // 셀 수 없는 수업 수를 «0»으로 말하지 않는다
    expect(all.queryByText("0")).toBeNull();
    second.unmount();

    days[TODAY] = answer(TODAY, { classes: 0 });
    await show();
    expect(screen.getByText("등록된 반이 없습니다.")).toBeVisible();
  });

  it("읽지 못했으면 «없음»이라 하지 않고, 다시 시도하면 선다", async () => {
    fetchMock.mockImplementationOnce(async () => json(null, 503));
    await show();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "수업을 불러오지 못했습니다.",
    );
    expect(screen.getByText("확인할 것을 불러오지 못했습니다.")).toBeVisible();
    expect(screen.queryByText("수업이 없는 날입니다.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await act(async () => {});
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("수업이 없는 날입니다.")).toBeVisible();
  });

  it("읽는 동안에는 수를 찍지 않는다", async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));
    await show();
    const today = panel("오늘 수업");
    expect(today.getByText("수업을 불러오는 중입니다…")).toBeVisible();
    expect(today.queryByText("0")).toBeNull();
    expect(today.queryByText(/수업 \d/)).toBeNull();
    expect(screen.getByText("확인하는 중입니다…")).toBeVisible();
  });
});

describe("[수학 홈] 확인할 것 · 이어하기", () => {
  it("오늘 초안 → 초안이 있는 반을 모두 펼친다", async () => {
    days[TODAY] = answer(TODAY, {
      lessons: [
        lesson(1, { name: "가반", sheets: [sheet(11)] }),
        lesson(2, { name: "나반", sheets: [sheet(12, { status: "printed" })] }),
      ],
      drafts: { today: 1, past: 0, pastDay: null },
    });
    await show();
    fireEvent.click(
      panel("확인할 것").getByRole("button", { name: /오늘 시험지 초안/ }),
    );
    expect(
      screen.getByRole("button", { name: /^가반 시험지/ }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("button", { name: /^나반 시험지/ }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("heading", { name: "오늘 수업" })).toHaveFocus();
  });

  it("지난 초안 → 그날로 옮겨 펼친다", async () => {
    const pastDay = addDays(TODAY, -2);
    days[TODAY] = answer(TODAY, { drafts: { today: 0, past: 3, pastDay } });
    days[pastDay] = answer(pastDay, {
      lessons: [lesson(1, { name: "가반", sheets: [sheet(11)] })],
      drafts: { today: 0, past: 3, pastDay },
    });
    await show();
    const row = panel("확인할 것").getByRole("button", {
      name: /확인하지 않고 지난 초안/,
    });
    expect(row).toHaveTextContent("3장");
    fireEvent.click(row);
    await act(async () => {});
    expect(
      screen.getByRole("button", { name: /^가반 시험지/ }),
    ).toHaveAttribute("aria-expanded", "true");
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
    const row = await panel("이어하기").findByRole("button", {
      name: /중1 단원평가/,
    });
    expect(row).toHaveTextContent("12문항 · 오늘 14:05");
    expect(screen.queryByText("기출 모음")).toBeNull();
    fireEvent.click(row);
    expect(base.onOpenDocument).toHaveBeenCalledWith(
      expect.objectContaining({ id: "a", kind: "draft" }),
    );
  });

  it("수업 메뉴가 없으면 그 구역도 요청도 없다", async () => {
    await show(["home", "library"]);
    expect(screen.queryByRole("region", { name: "오늘 수업" })).toBeNull();
    expect(screen.queryByRole("region", { name: "확인할 것" })).toBeNull();
    expect(urls().some((url) => url.startsWith("/api/home"))).toBe(false);
  });

  it("시험지를 볼 수 없는 계정에는 시험지 칸이 없다", async () => {
    days[TODAY] = answer(TODAY, {
      lessons: [lesson(1, { name: "가반" })],
      drafts: null,
    });
    await show(["home", "teaching"]);
    expect(screen.getByText("가반")).toBeVisible();
    expect(screen.queryByText(/시험지/)).toBeNull();
    expect(screen.queryByRole("region", { name: "확인할 것" })).toBeNull();
  });
});
