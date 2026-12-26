/**
 * 학생 «오늘 영어» 홈(원장님 2026-12-24 «홈을 만들어 전체 과제를 살필 수 있게» · 와이어 A «달력이 본문» · «일정을 클릭하면 바로
 * 영어 듣기나 지문 풀이로 이동»). 위에 할 과제를 급한 차례로, 아래에 한 달. 한쪽을 못 읽어도 다른 쪽은 선다.
 *
 * jsdom 은 폭을 모른다 — 넓은 화면의 달력(이름 «2026년 12월»)과 좁은 화면의 달력(이름 «과제 달력»)이 둘 다 서 있다.
 */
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

import {
  fixtureAssignments,
  fixtureCalendar,
  fixtureToday,
  type HomeScene,
} from "@/app/dev/listening-home/fixture";
import { EnglishHome } from "@/components/learn/english-home/EnglishHome";
import type { EnglishHomeHrefs } from "@/components/learn/english-home/homeRows";
import {
  ReadingSourceError,
  type ReadingSource,
  type ReadingWeeklySource,
} from "@/components/learn/english-reading/source";
import type { EnglishReadingStudentTask } from "@/contracts/englishReadingStudent.contract";

const TODAY = "2026-12-23";
const NOW = () => new Date("2026-12-23T03:00:00.000Z");
const HREFS: EnglishHomeHrefs = {
  portion: (id, date) => `/L/p?homework=${id}&date=${date}`,
  assignment: (id) => `/L/${id}`,
  task: (id) => `/R/${id}`,
  weekly: "/R/weekly",
};
const submitted = (submittedOn: string) =>
  ({
    status: "submitted",
    attempts: 1,
    score: 80,
    best: 80,
    submittedOn,
  }) as const;

const task = (
  taskId: string,
  over: Partial<EnglishReadingStudentTask> = {},
): EnglishReadingStudentTask => ({
  taskId,
  title: taskId,
  startDate: "2026-12-01",
  dueDate: null,
  total: 5,
  status: "new",
  attempts: 0,
  score: null,
  best: null,
  submittedOn: null,
  closed: false,
  ...over,
});

function open({
  clock = NOW,
  scene = "busy",
  tasks = [],
  week = { count: 0, solvedLater: 0 },
}: {
  clock?: () => Date;
  scene?: HomeScene;
  tasks?: EnglishReadingStudentTask[];
  week?: { count: number; solvedLater: number };
} = {}) {
  const listening = {
    today: vi.fn(async () => fixtureToday(TODAY, scene)),
    calendar: vi.fn(async (month: string) =>
      fixtureCalendar(month, TODAY, scene),
    ),
    assignments: vi.fn(async () => fixtureAssignments(scene)),
  };
  const reading = { tasks: vi.fn(async () => tasks) };
  const weekly = { weekly: vi.fn(async () => ({ weeks: [week] })) };
  const show = () =>
    render(
      <EnglishHome
        listening={listening}
        reading={reading as unknown as ReadingSource}
        weekly={weekly as unknown as ReadingWeeklySource}
        hrefs={HREFS}
        now={clock}
      />,
    );
  return { listening, reading, weekly, show };
}

/** 창 높이 — 넓은 달력의 칸에 몇 줄이 드는지를 정한다 */
const HEIGHT = window.innerHeight;
const setHeight = (px: number) =>
  Object.defineProperty(window, "innerHeight", {
    value: px,
    configurable: true,
    writable: true,
  });
beforeEach(() => setHeight(1080));
afterEach(() => setHeight(HEIGHT));

const todo = () => screen.findByRole("region", { name: "할 과제" });
const hrefs = (box: HTMLElement) =>
  within(box)
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));

describe("영어 홈 — 할 과제", () => {
  it("듣기와 지문을 섞어 급한 차례로 넷 — 나머지는 «n개 더 보기» · 단추는 그 과제로", async () => {
    open({
      tasks: [
        task("나중", { dueDate: "2026-12-30" }),
        task("푸는 중인 것", {
          dueDate: "2026-12-24",
          status: "open",
          attempts: 1,
        }),
        task("지난 것", { dueDate: "2026-12-20" }),
      ],
    }).show();
    const box = await todo();
    const cards = await within(box).findAllByRole("listitem");
    expect(cards.map((card) => card.textContent)).toEqual([
      expect.stringMatching(
        /^5일 지남듣기2025 봄 · 변형 중12월 18일 \(금\) 몫 · 12월 25일 \(금\)까지 · 4문항 남음이어 하기$/,
      ),
      "3일 지남지문지난 것12월 20일 (일)까지 · 문항 5개시작",
      expect.stringMatching(/^2일 지남듣기.*12월 21일 \(월\) 몫.*시작$/),
      expect.stringMatching(/^오늘듣기2025 봄 · 변형 중7문항 남음이어 하기$/),
    ]);
    expect(box).toHaveTextContent("7개");
    expect(hrefs(box)).toEqual([
      "/L/p?homework=hw-steps&date=2026-12-18",
      "/R/지난 것",
      "/L/p?homework=hw-steps&date=2026-12-21",
      "/L/p?homework=hw-steps&date=2026-12-23",
    ]);

    await userEvent.click(
      within(box).getByRole("button", { name: "3개 더 보기" }),
    );
    expect(hrefs(box).slice(4)).toEqual([
      "/R/푸는 중인 것",
      "/L/assign-1",
      "/R/나중",
    ]);
    expect(box).toHaveTextContent("내일까지지문푸는 중인 것");
    await userEvent.click(within(box).getByRole("button", { name: "접기" }));
    expect(within(box).getAllByRole("listitem")).toHaveLength(4);
  });

  it("낸 것 · 받는 기간이 지난 것은 없다 — 마감 없는 과제와 주간 오답은 맨 뒤", async () => {
    open({
      scene: "clear",
      tasks: [
        task("마감 없는 것"),
        task("나중", { dueDate: "2026-12-30" }),
        task("낸 것", submitted("2026-12-22")),
        task("닫힌 것", { dueDate: "2026-12-02", closed: true }),
      ],
      week: { count: 7, solvedLater: 2 },
    }).show();
    const box = await todo();
    await within(box).findByText("이번 주에 틀린 문항");
    expect(
      within(box)
        .getAllByRole("listitem")
        .map((card) => card.textContent),
    ).toEqual([
      "7일 남음지문나중12월 30일 (수)까지 · 문항 5개시작",
      "마감 없음지문마감 없는 것문항 5개시작",
      "주간 오답지문이번 주에 틀린 문항5문항 남음다시 풀기",
    ]);
    expect(hrefs(box)).toEqual(["/R/나중", "/R/마감 없는 것", "/R/weekly"]);
  });

  it("오늘 것을 마쳤으면 그 말과 다음 듣기 날", async () => {
    open({ scene: "clear" }).show();
    const box = await todo();
    await within(box).findByText("오늘 과제를 마쳤습니다.");
    expect(
      within(box).getByText(/^다음 듣기 과제 12월 \d+일/),
    ).toBeInTheDocument();
    expect(within(box).queryByRole("listitem")).toBeNull();
  });
});

describe("영어 홈 — 넓은 화면의 달력", () => {
  const month = (name = "2026년 12월") => screen.findByRole("region", { name });
  it("달을 고르지 않았으면 새해 첫 복귀에서 1월을 읽는다", async () => {
    let nowDate = new Date("2026-12-31T14:59:30Z");
    const { show, listening } = open({
      scene: "busy",
      tasks: [task("새 과제")],
      clock: () => nowDate,
    });
    listening.today
      .mockResolvedValueOnce({ date: "2026-12-31", homeworks: [] })
      .mockResolvedValueOnce({ date: "2027-01-01", homeworks: [] });
    listening.calendar.mockImplementation(async (month) =>
      fixtureCalendar(
        month,
        listening.today.mock.calls.length === 1 ? "2026-12-31" : "2027-01-01",
        "clear",
      ),
    );
    show();
    await month();
    nowDate = new Date("2026-12-31T15:01:00Z");
    await act(async () => {
      fireEvent.focus(window);
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(listening.today).toHaveBeenCalledTimes(2);
    expect(listening.calendar).toHaveBeenLastCalledWith("2027-01");
    expect(await month("2027년 1월")).toBeVisible();
    expect(listening.calendar).toHaveBeenCalledTimes(2);
  });
  const day = (cal: HTMLElement, name: string) =>
    within(cal).findByRole("button", { name });

  it("지금 할 수 있는 과제를 누르면 바로 그 과제로 — 듣기는 그 몫 · 지문은 그 과제", async () => {
    open({
      tasks: [task("마감 전 지문", { dueDate: "2026-12-26" })],
    }).show();
    const cal = await month();
    const link = (name: string) => within(cal).findByRole("link", { name });
    expect(
      await link("12월 23일 (수) 듣기 변형 중 3/10 하는 중"),
    ).toHaveAttribute("href", "/L/p?homework=hw-steps&date=2026-12-23");
    // 밀렸어도 받는 기한 안이면 바로
    expect(
      await link("12월 21일 (월) 듣기 변형 중 0/10 안 함"),
    ).toHaveAttribute("href", "/L/p?homework=hw-steps&date=2026-12-21");
    expect(cal).toHaveTextContent(/지난 과제 날 \d+일 중 \d+일 다 함/);
  });

  // 원장님 2026-12-24 «마감인데 달력만 봐서는 31일날 풀것같이 되어있네»
  it("안 푼 지문은 마감 날이 아니라 오늘 칸에 — 언제까지인지 적고, 누르면 바로 그 과제로", async () => {
    setHeight(1400); // 다섯 줄이 접히지 않는 높이
    open({
      scene: "clear",
      tasks: [
        task("이달 마감", { dueDate: "2026-12-31", total: 8 }),
        task("오늘 마감", { dueDate: "2026-12-23" }),
        task("다음 달 마감", { dueDate: "2027-01-05" }),
        task("마감 없는 것"),
      ],
    }).show();
    const cal = await month();
    for (const [title, until] of [
      ["이달 마감", "31일까지"],
      ["오늘 마감", "오늘까지"],
      ["다음 달 마감", "1월 5일까지"],
      ["마감 없는 것", "마감 없음"],
    ])
      expect(
        await within(cal).findByRole("link", {
          name: `12월 23일 (수) 지문 ${title} ${until}`,
        }),
      ).toHaveAttribute("href", `/R/${title}`);
    // 마감 날의 칸은 «그날 할 것»으로 읽힌다 — 비워 둔다
    expect(within(cal).queryByLabelText(/^12월 31일 .*지문/)).toBeNull();

    await userEvent.click(await day(cal, "12월 23일 (수) 과제 5개 보기"));
    expect(within(cal).getByRole("dialog")).toHaveTextContent(
      "이달 마감31일까지 문항 8개시작",
    );
  });

  it("푸는 중이면 «하는 중» · 낸 것은 낸 날에 «완료» · 안 푼 채 마감이 지난 것만 마감 날에 «안 함»", async () => {
    open({
      scene: "clear",
      tasks: [
        task("푸는 중", { dueDate: "2026-12-31", status: "open", attempts: 1 }),
        task("일찍 낸 것", {
          dueDate: "2026-12-31",
          ...submitted("2026-12-22"),
        }),
        task("지난 것", { dueDate: "2026-12-20" }),
      ],
    }).show();
    const cal = await month();
    expect(
      await within(cal).findByRole("link", {
        name: "12월 23일 (수) 지문 푸는 중 하는 중",
      }),
    ).toBeInTheDocument();
    await day(cal, "12월 22일 (화) 지문 일찍 낸 것 완료");
    expect(
      within(cal).getByRole("link", {
        name: "12월 20일 (일) 지문 지난 것 안 함",
      }),
    ).toHaveAttribute("href", "/R/지난 것");
    expect(within(cal).queryByLabelText(/^12월 31일 .*지문/)).toBeNull();
  });

  it("마감이 남은 지문은 «지난 과제 날»을 다 못 한 날로 만들지 않는다", async () => {
    const tally = async () => {
      const cal = await month();
      await day(cal, "12월 21일 (월) 과제 1개 보기");
      return within(cal).getByText(/지난 과제 날/).textContent;
    };
    const first = open({ scene: "clear" }).show();
    const before = await tally();
    first.unmount();
    open({
      scene: "clear",
      tasks: [task("이달 마감", { dueDate: "2026-12-31" })],
    }).show();
    expect(await tally()).toBe(before);
  });

  it("끝낸 것 · 아직 날이 안 된 듣기를 누르면 그날이 펼쳐진다 — 할 수 없는 것에는 단추가 없다", async () => {
    open({
      tasks: [
        task("낸 것", { dueDate: "2026-12-31", ...submitted("2026-12-19") }),
      ],
    }).show();
    const cal = await month();
    await userEvent.click(
      await day(cal, "12월 24일 (목) 듣기 실제 기출 20문항 예정"),
    );
    const ahead = within(cal).getByRole("dialog", {
      name: "12월 24일 (목) 과제",
    });
    expect(ahead).toHaveTextContent("예정 20문항");
    expect(within(ahead).queryByRole("link")).toBeNull();

    await userEvent.click(await day(cal, "12월 19일 (토) 지문 낸 것 완료"));
    const past = within(cal).getByRole("dialog", {
      name: "12월 19일 (토) 과제",
    });
    expect(past).toHaveTextContent("제출 · 80점");
    expect(
      within(past).getByRole("link", { name: "결과 보기" }),
    ).toHaveAttribute("href", "/R/낸 것");
  });

  const five = {
    scene: "quiet",
    tasks: [
      task("낸 것", { dueDate: "2026-12-14", ...submitted("2026-12-14") }),
      task("하나", { dueDate: "2026-12-14" }),
      task("둘", { dueDate: "2026-12-14" }),
      task("셋", { dueDate: "2026-12-14" }),
    ],
  } as const;

  it("하루에 여럿이면 드는 만큼 한 줄씩, 넘으면 «외 n개» — 접히는 것은 끝낸 쪽 · 낮은 창에서는 두 줄까지", async () => {
    const show = () =>
      open({ scene: five.scene, tasks: [...five.tasks] }).show();
    const { unmount } = show();
    const cell = async () =>
      (await day(await month(), "12월 14일 (월) 과제 5개 보기")).closest("td")!;
    expect(await cell()).toHaveTextContent(
      /^14지문하나안 함지문둘안 함지문셋안 함외 2개$/,
    );
    unmount();
    setHeight(768);
    show();
    expect(await cell()).toHaveTextContent(/^14지문하나안 함외 4개$/);
  });

  it("날짜나 «외 n개»를 누르면 그날 과제가 모두 — Esc · 바깥 · 닫기로 접고, 누른 자리로 돌아온다", async () => {
    open({ scene: five.scene, tasks: [...five.tasks] }).show();
    const cal = await month();
    const dialog = () => within(cal).queryByRole("dialog");
    const date = await day(cal, "12월 14일 (월) 과제 5개 보기");
    await userEvent.click(date);
    expect(within(dialog()!).getAllByRole("listitem")).toHaveLength(5);
    expect(dialog()).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(dialog()).toBeNull();
    expect(date).toHaveFocus();

    await userEvent.click(within(cal).getByRole("button", { name: /외 2개$/ }));
    expect(dialog()).toHaveTextContent("12월 14일 (월) · 과제 5개");
    await userEvent.click(within(dialog()!).getByText("낸 것"));
    expect(dialog()).not.toBeNull();
    await userEvent.click(screen.getByRole("heading", { name: "할 과제" }));
    expect(dialog()).toBeNull();

    await userEvent.click(date);
    await userEvent.click(
      within(dialog()!).getByRole("button", { name: "닫기" }),
    );
    expect(dialog()).toBeNull();
  });

  it("선생님이 만든 듣기 자료는 그 이름으로 — «듣기»를 두 번 말하지 않는다", async () => {
    const made = open({ scene: "quiet" });
    made.listening.calendar.mockImplementation(async (at: string) => {
      const view = fixtureCalendar(at, TODAY, "quiet");
      return {
        ...view,
        days: view.days.map((d) => ({
          ...d,
          homeworks: d.homeworks.map((h) => ({
            ...h,
            kind: null,
            year: null,
            round: null,
            title: "3과 대화 듣기",
          })),
        })),
      };
    });
    made.show();
    expect(
      await within(await month()).findByRole("link", {
        name: "12월 23일 (수) 듣기 3과 대화 듣기 3/10 하는 중",
      }),
    ).toBeInTheDocument();
  });

  it("달을 넘기면 그 달의 듣기를 읽고, 할 지문은 이번 달의 오늘에만 · «이번 달»로 돌아온다", async () => {
    const made = open({
      tasks: [task("새해 과제", { dueDate: "2027-01-05" })],
    });
    made.show();
    const cal = await month();
    await day(cal, "12월 21일 (월) 과제 1개 보기");
    const back = within(cal).getByRole("button", { name: "이번 달" });
    expect(back).toBeDisabled();
    await userEvent.click(within(cal).getByRole("button", { name: "다음 달" }));
    const next = await month("2027년 1월");
    await waitFor(() =>
      expect(made.listening.calendar).toHaveBeenLastCalledWith("2027-01"),
    );
    await waitFor(() => expect(next).not.toHaveTextContent("불러오는 중"));
    expect(next).not.toHaveTextContent("새해 과제");
    await userEvent.click(back);
    await day(await month(), "12월 21일 (월) 과제 1개 보기");
  });

  it("못 읽은 쪽을 알린다 · 읽는 중 · 과제가 없는 달도 말한다", async () => {
    const made = open({ tasks: [task("새 지문", { dueDate: "2026-12-26" })] });
    made.listening.calendar.mockRejectedValue(new Error("x"));
    made.show();
    const cal = screen.getByRole("region", { name: "2026년 12월" });
    expect(cal).toHaveTextContent("달력을 불러오는 중입니다…");
    await day(cal, "12월 23일 (수) 과제 1개 보기");
    expect(cal).toHaveTextContent(
      "2026년 12월듣기 과제를 달력에 불러오지 못했습니다.",
    );
    expect(cal).not.toHaveTextContent("불러오는 중");
    await userEvent.click(within(cal).getByRole("button", { name: "다음 달" }));
    // 듣기를 못 읽은 달을 «과제가 없습니다»라고 하지 않는다
    expect(await month("2027년 1월")).not.toHaveTextContent(
      "이 달에는 과제가 없습니다.",
    );

    made.listening.calendar.mockImplementation(async (at: string) => ({
      ...fixtureCalendar(at, TODAY, "quiet"),
      days: [],
    }));
    await userEvent.click(within(cal).getByRole("button", { name: "다음 달" }));
    await waitFor(() =>
      expect(cal).toHaveTextContent("이 달에는 과제가 없습니다."),
    );
  });
});

describe("영어 홈 — 좁은 화면의 달력", () => {
  const cell = (cal: HTMLElement, name: string) =>
    within(cal).findByRole("button", { name });

  it("듣기와 지문 과제가 한 달력에 — 할 지문은 오늘 칸 · 날을 누르면 그날 할 것이 아래에 선다", async () => {
    open({
      tasks: [
        task("듣기와 같은 날", { dueDate: "2026-12-21" }),
        task("마감이 남은 것", { dueDate: "2026-12-26" }),
        task("낸 것", { dueDate: "2026-12-26", ...submitted("2026-12-19") }),
      ],
    }).show();
    const cal = await screen.findByRole("region", { name: "과제 달력" });
    const both = await cell(cal, "12월 21일 (월) 안 함 · 과제 2개");
    expect(both).toHaveTextContent("변형 중 0/10지문 5문항");
    expect(await cell(cal, "12월 19일 (토) 완료")).toHaveTextContent(
      "지문 80점",
    );
    await userEvent.click(both);
    expect(hrefs(cal)).toEqual([
      "/L/p?homework=hw-steps&date=2026-12-21",
      "/R/듣기와 같은 날",
    ]);
    await userEvent.click(await cell(cal, "12월 23일 (수) 하는 중 · 과제 2개"));
    expect(within(cal).getByRole("link", { name: "시작" })).toHaveAttribute(
      "href",
      "/R/마감이 남은 것",
    );
    expect(cal).toHaveTextContent("마감이 남은 것26일까지 문항 5개시작");
  });

  it("하루에 과제가 여럿이면 셋까지 한 줄씩 · 넘으면 둘과 «외 n개» — 남은 것이 먼저라 가려지는 것은 끝낸 쪽이다", async () => {
    open({
      scene: "quiet",
      tasks: [
        task("셋 중 하나", { dueDate: "2026-12-21" }),
        task("셋 중 둘", { dueDate: "2026-12-21", total: 7 }),
        task("넷 중 낸 것", {
          dueDate: "2026-12-14",
          ...submitted("2026-12-14"),
        }),
        task("넷 중 안 낸 것", { dueDate: "2026-12-14", total: 6 }),
        task("넷 중 푸는 중", {
          dueDate: "2026-12-14",
          total: 8,
          status: "open",
          attempts: 1,
        }),
      ],
    }).show();
    const cal = await screen.findByRole("region", { name: "과제 달력" });
    const three = await cell(cal, "12월 21일 (월) 안 함 · 과제 3개");
    expect(three).toHaveTextContent("지문 5문항지문 7문항변형 중 10/10");
    expect(three).not.toHaveTextContent("외");
    const four = await cell(cal, "12월 14일 (월) 안 함 · 과제 4개");
    expect(four).toHaveTextContent("지문 6문항지문 8문항외 2개");
    // 누르면 넷이 다 선다
    await userEvent.click(four);
    expect(within(cal).getAllByRole("listitem")).toHaveLength(4);
  });

  it("푸는 중인 지문 과제는 마감 전이면 «하는 중» · 안 푼 채 기간이 지난 것은 열 수 없다", async () => {
    open({
      scene: "clear",
      tasks: [
        task("푸는 중", { dueDate: "2026-12-27", status: "open", attempts: 1 }),
        task("지난 것", { dueDate: "2026-12-06", closed: true }),
      ],
    }).show();
    const cal = await screen.findByRole("region", { name: "과제 달력" });
    await cell(cal, "12월 23일 (수) 하는 중 · 과제 2개");
    await userEvent.click(await cell(cal, "12월 6일 (일) 안 함"));
    expect(within(cal).queryByRole("link")).toBeNull();
  });
});

describe("영어 홈 — 따로 읽는다", () => {
  it.each(["clear", "busy"] as const)(
    "첫 지문이 늦으면 빈 목록과 듣기 줄을 먼저 그리지 않는다 · %s",
    async (scene) => {
      const made = open({ scene });
      const later = Promise.withResolvers<EnglishReadingStudentTask[]>();
      made.reading.tasks.mockReturnValueOnce(later.promise);
      await act(async () => {
        made.show();
      });
      const box = await todo();
      expect(box).toHaveTextContent("불러오는 중");
      expect(box).not.toHaveTextContent("할 과제가 없습니다.");
      expect(within(box).queryByRole("listitem")).toBeNull();
      await act(async () =>
        later.resolve([task("마지막에 온 글", { dueDate: "2026-12-01" })]),
      );
      expect(box).toHaveTextContent("마지막에 온 글");
    },
  );
  it("오늘 몫이 늦게 실패해도 새 목록에서 빠진 배정은 즉시 걷는다", async () => {
    const made = open({ scene: "busy" });
    made.show();
    const panel = await todo();
    await within(panel).findAllByRole("listitem");
    expect(document.querySelector("a[href='/L/assign-1']")).toBeTruthy();
    const slow = Promise.withResolvers<never>();
    made.listening.assignments.mockResolvedValueOnce([]);
    made.listening.today.mockReturnValueOnce(slow.promise);
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(document.querySelector("a[href='/L/assign-1']")).toBeNull();
    await act(async () => slow.reject(new Error("망 장애")));
    expect(await within(await todo()).findByRole("alert")).toBeVisible();
  });
  it("주간 오답 수를 못 고치면 지난 값 옆에 이유와 다시 읽기가 있다", async () => {
    const made = open({ scene: "clear", week: { count: 3, solvedLater: 0 } });
    made.show();
    await screen.findByText("이번 주에 틀린 문항");
    made.weekly.weekly.mockRejectedValueOnce(new Error("망 장애"));
    await act(async () => {
      fireEvent.focus(window);
    });
    const box = await todo();
    expect(within(box).getByRole("alert")).toHaveTextContent("주간 오답");
    expect(
      within(box).getByRole("button", { name: "다시 불러오기" }),
    ).toBeVisible();
  });
  it("늦은 달력 401 뒤 다른 과목과 달력도 비운다", async () => {
    const made = open({ scene: "clear", tasks: [task("지난 학생")] });
    made.show();
    await within(await todo()).findByText("지난 학생");
    made.listening.calendar.mockRejectedValueOnce(
      Object.assign(new Error("로그인 확인"), { status: 401 }),
    );
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(screen.queryAllByText("지난 학생")).toHaveLength(0);
    expect(screen.getByRole("alert")).toHaveTextContent("로그인");
  });
  it("401로 못 읽은 과제는 복귀 때 한 번 다시 확인한다", async () => {
    const made = open({ scene: "clear", tasks: [task("다시 받은 과제")] });
    made.reading.tasks.mockRejectedValueOnce(
      new ReadingSourceError("로그인 확인 실패", 401, "UNAUTHORIZED"),
    );
    made.show();
    const box = await todo();
    await within(box).findByRole("alert");
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(made.reading.tasks).toHaveBeenCalledTimes(2);
    expect(within(box).getByText("다시 받은 과제")).toBeVisible();
    expect(within(box).queryByRole("alert")).toBeNull();
  });

  it("거절된 과제만 자동 갱신을 멈추고 다시 불러오기는 직접 할 수 있다", async () => {
    const made = open({ scene: "clear" });
    made.reading.tasks.mockRejectedValueOnce(
      new ReadingSourceError("조회 거절", 403, "FORBIDDEN"),
    );
    made.show();
    const box = await todo();
    await within(box).findByRole("alert");
    fireEvent(window, new Event("focus"));
    await waitFor(() => expect(made.listening.today).toHaveBeenCalledTimes(2));
    expect(made.reading.tasks).toHaveBeenCalledTimes(1);
    fireEvent.click(within(box).getByRole("button", { name: "다시 불러오기" }));
    await waitFor(() => expect(made.reading.tasks).toHaveBeenCalledTimes(2));
    expect(within(box).queryByRole("alert")).toBeNull();
  });

  it("창을 다시 열 때 한쪽이 일시 실패해도 받았던 과제 줄을 걷지 않는다", async () => {
    const made = open({ scene: "clear", tasks: [task("받은 과제")] });
    made.show();
    const box = await todo();
    await within(box).findByText("받은 과제");
    made.reading.tasks.mockRejectedValueOnce(new Error("잠시 실패"));
    fireEvent(window, new Event("focus"));
    await within(box).findByRole("alert");
    expect(within(box).getByText("받은 과제")).toBeVisible();
  });

  it("한쪽을 못 읽어도 다른 쪽은 그대로 · 어느 쪽인지 말하고 다시 불러올 수 있다", async () => {
    const made = open({ tasks: [task("새 지문")] });
    made.reading.tasks.mockRejectedValueOnce(
      new ReadingSourceError("과제를 불러오지 못했습니다.", 503, "UNAVAILABLE"),
    );
    made.show();
    const box = await todo();
    expect(await within(box).findByRole("alert")).toHaveTextContent(
      "지문 풀이 — 과제를 불러오지 못했습니다.",
    );
    expect(within(box).getAllByRole("listitem")).toHaveLength(4);
    await userEvent.click(
      within(box).getByRole("button", { name: "다시 불러오기" }),
    );
    expect(
      await within(box).findByRole("button", { name: "1개 더 보기" }),
    ).toBeInTheDocument();
    expect(within(box).queryByRole("alert")).toBeNull();
  });

  it("못 읽은 쪽이 있으면 «할 과제가 없습니다»라고 하지 않는다 — 읽은 쪽만 말한다", async () => {
    const made = open();
    made.listening.today.mockRejectedValue(
      new Error("목록을 불러오지 못했습니다."),
    );
    made.show();
    const box = await todo();
    expect(await within(box).findByRole("alert")).toHaveTextContent(
      "영어 듣기 — 목록을 불러오지 못했습니다.",
    );
    // 듣기 두 주소 중 배정은 성공했다. 오늘 몫이 실패해도 배정 링크를 보인다.
    expect(hrefs(box)).toEqual(["/L/assign-1"]);
    expect(box).not.toHaveTextContent("할 과제가 없습니다.");
  });

  it("주간 오답을 못 읽어도 과제는 보인다", async () => {
    const made = open({ scene: "clear", tasks: [task("새 지문")] });
    made.weekly.weekly.mockRejectedValue(new Error("x"));
    made.show();
    expect(
      await within(await todo()).findByText("새 지문"),
    ).toBeInTheDocument();
    expect(screen.queryByText("주간 오답")).toBeNull();
  });

  it("창에 돌아오면 다시 읽는다", async () => {
    const made = open({ scene: "clear" });
    made.show();
    const box = await todo();
    await within(box).findByText("오늘 과제를 마쳤습니다.");
    made.reading.tasks.mockResolvedValue([task("방금 받은 과제")]);
    fireEvent(document, new Event("visibilitychange"));
    fireEvent(window, new Event("focus"));
    expect(await within(box).findByText("방금 받은 과제")).toBeInTheDocument();
    expect(made.reading.tasks).toHaveBeenCalledTimes(2);
  });
});
