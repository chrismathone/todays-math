/**
 * 듣기평가 연습 — 교사 화면 · 학생 A4(D-166 · 교사 Hi-fi H1 + A4 H4). 서버 없는 원천(`localSource.ts`)으로 돈다.
 * 원천의 숫자는 서버와 같은 순수 함수가 센 것이라, 기대값은 원천에 다시 물어 맞춘다(손으로 적은 숫자를 두지 않는다).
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
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import {
  ReportPaper,
  paperRounds,
  paperTypes,
  reportRounds,
} from "@/components/english/listening/practice-teacher/ReportPaper";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import {
  DEMO_CLASSES,
  demoStudentId,
  demoUuid,
} from "@/components/english/listening/practice-teacher/demoData";
import {
  homeworkLive,
  lateWindow,
  nextMonday,
  periodOptions,
  typeLines,
  weekdaysLabel,
} from "@/components/english/listening/practice-teacher/model";
import { glyphOf } from "@/components/english/listening/practice-teacher/parts";
import { DayPopover } from "@/components/english/listening/practice-teacher/DayPopover";
import { calendarRows } from "@/components/english/listening/practice-teacher/ReportPaper";
import {
  createHttpTeacherSource,
  kstToday,
  type DayRecord,
  type StudentReport,
} from "@/components/english/listening/practice-teacher/source";

beforeAll(() => {
  const proto = HTMLDialogElement.prototype as unknown as Record<
    string,
    unknown
  >;
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "load", {
    configurable: true,
    value: vi.fn(),
  });
});
afterEach(() => cleanup());

const mid2 = DEMO_CLASSES.find((c) => c.name === "중2 화목반")!;

function setup() {
  const source = createLocalTeacherSource();
  render(<PracticeTeacher source={source} />);
  return source;
}
const group = (name: string) => screen.getByRole("group", { name });
const pressed = (name: string) =>
  within(group(name))
    .getAllByRole("button")
    .filter((b) => b.getAttribute("aria-pressed") === "true")
    .map((b) => b.textContent);

async function openCheck(month?: string) {
  fireEvent.click(screen.getByRole("tab", { name: "검사표" }));
  await screen.findByRole("table", { name: "검사표" });
  if (month) {
    fireEvent.click(within(group("달")).getByRole("button", { name: month }));
    await waitFor(() => expect(pressed("달")).toEqual([month]));
    await screen.findByRole("table", { name: "검사표" });
  }
}

describe("숙제 — 새 숙제 폼", () => {
  it("대상 · 요일을 고르면 첫 주가 나오고, «숙제 걸기»는 계약 꼴로 보낸다", async () => {
    const source = setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "새 숙제" }));

    const submit = screen.getByRole("button", { name: "숙제 걸기" });
    expect(submit).toBeDisabled();
    expect(
      screen.getByText("대상과 요일을 고르면 첫 주 일정이 여기에 나옵니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "기한 뒤 7일까지 받고, 검사표에 «늦»으로 따로 표시합니다",
      ),
    ).toBeInTheDocument();

    // 대상 — 공용 고르기 창
    fireEvent.click(screen.getByRole("button", { name: "대상 고르기" }));
    const picker = await screen.findByRole("dialog", { name: "대상 고르기" });
    fireEvent.click(
      within(picker).getByRole("button", { name: /^중2 화목반/ }),
    );
    expect(
      within(picker).getByRole("switch", { name: /반 전원/ }),
    ).toBeChecked();
    expect(within(picker).getAllByRole("checkbox")).toHaveLength(12);
    expect(
      within(picker).getByText("다른 듣기 숙제 1개 진행 중"),
    ).toBeInTheDocument();
    fireEvent.click(within(picker).getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "대상 고르기" })).toBeNull(),
    );
    expect(screen.getByText("12명 전원")).toBeInTheDocument();

    fireEvent.click(within(group("학년")).getByRole("button", { name: "중2" }));
    fireEvent.click(
      within(group("난이도")).getByRole("button", { name: "중" }),
    );
    for (const day of ["월", "화", "수", "목", "금"])
      fireEvent.click(
        within(group("숙제 요일")).getByRole("button", { name: day }),
      );

    const side = screen.getByRole("region", { name: "이렇게 나갑니다" });
    const rows = within(
      within(side).getByRole("table", { name: "첫 주" }),
    ).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent(/12-14\s*월\s*2025 1회 중\s*1 ~ 5번/);
    expect(rows[4]).toHaveTextContent(/12-18\s*금\s*2025 2회 중\s*1 ~ 5번/);
    expect(side).toHaveTextContent(
      "숙제 20번 · 100문항 — 중2 네 회차 변형 중 80문항, 이어서 2025 1회 변형 상 20문항",
    );
    expect(side).toHaveTextContent(
      "지금 숙제(11-02 ~ 12-11 · 실제 기출 → 변형 하)가 끝난 다음 월요일부터 이어집니다.",
    );
    expect(screen.getByText("4주 · 숙제 20번")).toBeInTheDocument();

    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    await waitFor(() => expect(source.created).toHaveLength(1));
    const sent = source.created[0]!;
    expect(sent.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(sent).toMatchObject({ classIds: [mid2.id], studentIds: [] });
    // 설정은 칸 하나 빠짐없이(다시 듣기 넘어가기까지 — 검토 T10)
    expect(sent.settings).toEqual({
      start: { mode: "round", grade: "middle2", year: 2025, round: 1 },
      kind: "mid",
      weekdays: [1, 2, 3, 4, 5],
      itemsPerDay: 5,
      startDate: "2026-12-14",
      endDate: "2027-01-08",
      dictationScope: "wrongOnly",
      dictationForm: "basic",
      passMark: 70,
      retryBelowPass: true,
      afterRounds: "nextLevel",
      relistenAdvance: "manual",
    });
    await screen.findByRole("heading", { name: "걸린 숙제 4개" });
    expect(screen.getByRole("status")).toHaveTextContent("숙제를 걸었습니다.");
  });

  it("반 전원을 끄고 학생을 고르면 학생 id 로 보낸다 · «유형만»은 유형 꼴", async () => {
    const source = setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "새 숙제" }));
    fireEvent.click(screen.getByRole("button", { name: "대상 고르기" }));
    const picker = await screen.findByRole("dialog", { name: "대상 고르기" });
    fireEvent.click(
      within(picker).getByRole("button", { name: /^중2 화목반/ }),
    );
    fireEvent.click(within(picker).getByRole("switch", { name: /반 전원/ }));
    const boxes = within(picker).getAllByRole("checkbox");
    boxes.slice(2).forEach((box) => fireEvent.click(box));
    expect(
      within(picker).getByText("고른 대상 · 중2 화목반 2명"),
    ).toBeInTheDocument();
    fireEvent.click(within(picker).getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "대상 고르기" })).toBeNull(),
    );

    fireEvent.click(
      within(group("범위")).getByRole("button", { name: "유형만" }),
    );
    fireEvent.change(screen.getByRole("combobox", { name: "유형" }), {
      target: { value: "detail" },
    });
    fireEvent.click(
      within(group("받아쓰기")).getByRole("button", { name: "없음" }),
    );
    expect(screen.queryByRole("group", { name: "받아쓰기 꼴" })).toBeNull();
    for (const day of ["월", "수"])
      fireEvent.click(
        within(group("숙제 요일")).getByRole("button", { name: day }),
      );
    fireEvent.click(
      within(group("다시 듣기 넘어가기")).getByRole("button", {
        name: "저절로",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "숙제 걸기" }));
    await waitFor(() => expect(source.created).toHaveLength(1));
    expect(source.created[0]).toMatchObject({
      classIds: [],
      studentIds: mid2.students.slice(0, 2).map((s) => s.id),
      settings: {
        start: { mode: "type", type: "detail", grades: ["middle1"] },
        weekdays: [1, 3],
        dictationScope: "none",
        relistenAdvance: "auto",
      },
    });
  });
});

describe("검사표", () => {
  it("11월 칸 · 한 번에 맞힘 · 반 합계 · 지난 숙제를 안 한 학생 띠", async () => {
    const source = setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck("11월");
    const homeworkId = (await source.homeworks()).find(
      (h) => h.settings.startDate === "2026-11-02",
    )!.homeworkId;
    const sheet = await source.check(homeworkId, "2026-11");
    const table = screen.getByRole("table", { name: "검사표" });
    expect(
      within(table).getAllByRole("button", { name: /^김도현 / }),
    ).toHaveLength(21);
    expect(
      within(table).getByRole("button", { name: "김도현 11-24(화) 늦게 함" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("button", { name: "박지후 11-11(수) 안 함" }),
    ).toBeInTheDocument();

    const kim = sheet.rows.find((r) => r.name === "김도현")!;
    const kimRow = within(table)
      .getByRole("button", { name: "김도현" })
      .closest("tr")!;
    expect(kimRow).toHaveTextContent(
      `${kim.firstTryRate}%${kim.firstTryCorrect}/${kim.itemsDone}`,
    );
    expect(kimRow).toHaveTextContent(`${kim.performanceRate}%`);

    const sum = within(table).getByText("반 · 한 학생").closest("tr")!;
    const doneOn = (date: string) =>
      sheet.rows.filter((r) => r.marks[date] === "done").length;
    // 이름 칸은 줄 머리(th) — 첫 칸(cell)이 첫 날
    expect(within(sum).getAllByRole("cell")[0]).toHaveTextContent(
      String(doneOn("2026-11-02")),
    );
    expect(sum).toHaveTextContent(`평균 ${sheet.totals.firstTryRate}%`);

    const banner = screen.getByRole("region", { name: "지난 숙제" });
    expect(banner).toHaveTextContent("지난 숙제(12-09 수)를 안 한 학생 3명");
    expect(
      within(banner)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["남궁하린", "이건우", "오태민"]);
    expect(banner).toHaveTextContent(
      "12-16 까지 늦게 낼 수 있음 · 오늘(12-10) 아직 5명",
    );
    expect(
      screen.getByText(
        "한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항 · 수행률 = 한 날(늦게 포함) ÷ 숙제 날 · 합격률 = 받아쓰기 첫 번에 합격한 날 ÷ 받아쓰기 한 날",
      ),
    ).toBeInTheDocument();
  });

  it("칸을 누르면 그날 기록 작은 창 — 처음 답 · 맞음 · 다시 들음 · 받아쓰기", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck("11월");
    const cell = screen.getByRole("button", {
      name: "김도현 11-24(화) 늦게 함",
    });
    fireEvent.click(cell);
    const pop = await screen.findByRole("dialog", {
      name: "김도현 · 11-24(화)",
    });
    expect(cell).toHaveAttribute("aria-expanded", "true");
    expect(pop).toHaveTextContent(/늦게 함 — 11-2\d\(.\)에 냄/);
    const table = within(pop).getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["문항", "유형", "처음 답", "맞음", "다시 들음"]);
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    // 다시 들은 수는 «N회» — 옆 «문항» 칸의 «10번»과 헷갈리지 않게(리드 2026-12-11)
    for (const row of within(table).getAllByRole("row").slice(1)) {
      const cells = within(row).getAllByRole("cell");
      const plays = cells[cells.length - 1]!.textContent ?? "";
      if (cells.length === 5) expect(plays).toMatch(/^(\d+회|—)$/);
    }
    expect(document.activeElement).toBe(
      within(pop).getByRole("button", { name: "닫기" }),
    );
    fireEvent.click(within(pop).getByRole("button", { name: "닫기" }));
    expect(
      screen.queryByRole("dialog", { name: "김도현 · 11-24(화)" }),
    ).toBeNull();
    expect(cell).toHaveAttribute("aria-expanded", "false");
    // 닫으면 누른 칸으로 초점이 돌아간다(검토 T13)
    expect(document.activeElement).toBe(cell);
  });
});

describe("그날 기록 — 하루가 여러 회차에 걸칠 때", () => {
  it("«유형만» 하루 10문항이 회차 둘에 걸치면 회차마다 묶고, 머리도 회차 둘을 말한다", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    const row = screen.getByRole("cell", { name: /고1 토요반/ }).closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "검사표" }));
    await screen.findByRole("table", { name: "검사표" });
    const cell = screen.getByRole("button", { name: /^노하람 12-05\(토\) / });
    fireEvent.click(cell);
    const pop = await screen.findByRole("dialog", {
      name: "노하람 · 12-05(토)",
    });
    const table = within(pop).getByRole("table");
    // 회차마다 묶음 머리 한 줄 — «2025 1회 실제 · 10 ~ 20번» 꼴
    const groups = within(table)
      .getAllByRole("rowheader")
      .map((h) => h.textContent ?? "");
    expect(groups.length).toBeGreaterThanOrEqual(2);
    for (const g of groups)
      expect(g).toMatch(/^\d{4} \d회 실제 · \d+( ~ \d+)?번$/);
    expect(new Set(groups).size).toBe(groups.length);
    // 한 묶음 안에서는 문항 번호가 겹치지 않는다
    for (const body of within(table).getAllByRole("rowgroup").slice(1)) {
      const numbers = within(body)
        .queryAllByRole("row")
        .flatMap((r) => within(r).queryAllByRole("cell").slice(0, 1))
        .map((c) => c.textContent);
      expect(new Set(numbers).size).toBe(numbers.length);
    }
    // 머리 줄은 회차 하나의 번호 범위를 말하지 않는다
    const lead = pop.querySelector("p")!.textContent ?? "";
    expect(lead).not.toMatch(/\d+ ~ \d+번/);
    expect(lead).toMatch(/회차 \d+개 · 10문항/);
  });

  it("운영 원천 — 그날 기록은 그날 경로 한 번 · 한마디는 PUT(서버 7차 §10.8 1 · 3)", async () => {
    const day = { homeworkId: "h1", studentId: "s1", date: "2026-12-05" };
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({ ...day, mark: "done", items: [], dictation: null }),
      );
    const source = createHttpTeacherSource();
    const got = await source.day("h1", "s1", "2026-12-05");
    expect(got).toMatchObject(day);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toBe(
      "/api/english/listening/practice/homeworks/h1/students/s1/days/2026-12-05",
    );
    fetch.mockImplementation(async () =>
      Response.json({ note: "잘함", revision: 1, updatedAt: "2026-12-10" }),
    );
    const input = {
      from: "2026-11-01",
      to: "2026-11-30",
      note: "잘함",
      revision: 0,
    };
    await source.saveNote("s1", input);
    expect(fetch.mock.calls[1]![0]).toBe(
      "/api/english/listening/practice/students/s1/report-note",
    );
    expect(fetch.mock.calls[1]![1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(String(fetch.mock.calls[1]![1]!.body))).toEqual(input);
    fetch.mockRestore();
  });
});

describe("서버 값만 — 날 합격 · 늦은 날 · 오늘 칸(검토 B2 · B3 · F1 · F2)", () => {
  /** 점수와 서버 판정이 어긋나게 지은 두 날 — 화면이 점수로 다시 판정하면 갈린다 */
  async function skewedReport() {
    const source = createLocalTeacherSource();
    const report = await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const scored = report.days.filter((d) => d.dictationScore !== null);
    expect(scored.length).toBeGreaterThanOrEqual(2);
    const [high, low] = [scored[0]!, scored[1]!];
    const days = report.days.map((d) =>
      d === high
        ? { ...d, dictationScore: 90, passMark: 70, pass: "retry" as const }
        : d === low
          ? { ...d, dictationScore: 60, passMark: 70, pass: "first" as const }
          : d,
    );
    return { source, report: { ...report, days }, high, low };
  }
  const paper = (report: StudentReport, sets: never[] = []) =>
    render(
      <ReportPaper
        report={report}
        sets={sets}
        className="중2 화목반"
        academy={null}
        note=""
        printedOn="2026-12-10"
      />,
    );

  it("A4 점의 합격은 서버의 그날 판정(first)만 따른다", async () => {
    const { report, high, low } = await skewedReport();
    const { container } = paper(report);
    const dot = (date: string) =>
      container.querySelector(`[data-dict-day="${date}"] b`)!;
    expect(dot(high.date)).toHaveAttribute("data-no");
    expect(dot(low.date)).not.toHaveAttribute("data-no");
  });

  it("A4 «받아쓰기 N번 중 첫 번에 M번» — N = 점의 수 · M = 찬 점의 수(분모는 받아쓰기 한 날 — 원장님 규칙)", async () => {
    const source = createLocalTeacherSource();
    for (const name of ["김도현", "오태민", "윤채원"]) {
      const report = await source.report(demoStudentId(name), {
        from: "2026-11-01",
        to: "2026-11-30",
      });
      const { container, unmount } = paper(report);
      const dots = container.querySelectorAll("[data-dict-day] b");
      const filled = [...dots].filter((b) => !b.hasAttribute("data-no"));
      expect(dots.length).toBeGreaterThan(0);
      expect(container).toHaveTextContent(
        `받아쓰기 ${dots.length}번 중 첫 번에 ${filled.length}번`,
      );
      expect(report.homework.dictationDays).toBe(dots.length);
      unmount();
    }
  });

  it("A4 — 받아쓰기 한 날이 없으면 «받아쓰기 한 날 없음»(0% 가 아니다)", async () => {
    const source = createLocalTeacherSource();
    const report = await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const none = {
      ...report,
      homework: {
        ...report.homework,
        dictationDays: 0,
        passFirstDays: 0,
        passRate: null,
        averageScore: null,
      },
      days: report.days.map((d) => ({
        ...d,
        dictationScore: null,
        pass: null,
      })),
    };
    const { container } = paper(none);
    expect(container).toHaveTextContent("받아쓰기 한 날 없음");
    expect(container).not.toHaveTextContent(/받아쓰기 \d+번 중/);
  });

  it("옆 창 막대도 서버 판정을 따른다 · 숫자 칸의 «N번 중»은 막대 수와 같다", async () => {
    const { source, report, high, low } = await skewedReport();
    const wrapped = { ...source, report: async () => report };
    render(<PracticeTeacher source={wrapped} />);
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck();
    fireEvent.click(screen.getByRole("button", { name: "김도현" }));
    const drawer = await screen.findByRole("dialog", { name: "김도현 리포트" });
    const bars = await within(drawer).findByLabelText("받아쓰기 점수 막대");
    const bar = (date: string) =>
      bars.querySelector(`[data-dict-day="${date}"]`)!;
    expect(bar(high.date)).toHaveAttribute("data-no");
    expect(bar(high.date)).not.toHaveAttribute("data-ok");
    expect(bar(low.date)).toHaveAttribute("data-ok");
    const scored = bars.querySelectorAll("[data-dict-day][style]");
    expect(
      within(drawer).getByRole("group", { name: "받아쓰기 합격률" }),
    ).toHaveTextContent(`받아쓰기 ${scored.length}번 중`);
  });

  it("오늘 칸 — A4 는 점선 칸(아직 셈 전) · 점 그래프 · 막대에는 안 든다", async () => {
    const source = createLocalTeacherSource();
    const today = source.today();
    const report = await source.report(demoStudentId("윤채원"), {
      from: "2026-12-01",
      to: today,
    });
    const todays = report.days.filter((d) => d.date === today);
    expect(todays.length).toBeGreaterThan(0);
    expect(todays.every((d) => !d.counted)).toBe(true);
    const { container } = paper(report);
    expect(
      container.querySelector(`[data-cal-day="${today}"]`),
    ).toHaveAttribute("data-today");
    expect(container.querySelector(`[data-dict-day="${today}"]`)).toBeNull();
    expect(container).toHaveTextContent("점선 칸 = 오늘(아직 셈 전)");
    // 지난 날 칸에는 점선이 없다
    expect(container.querySelectorAll("[data-today]")).toHaveLength(
      todays.length,
    );
  });

  it("검사표의 늦은 칸 — 그날 기록은 «늦게 함 — 낸 날» · 오늘 칸도 그날 기록이 기호를 보인다", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck();
    const today = createLocalTeacherSource().today();
    const cell = screen
      .getAllByRole("button")
      .find((b) =>
        (b.getAttribute("aria-label") ?? "").startsWith(
          `윤채원 ${today.slice(5)}(`,
        ),
      )!;
    expect(cell).toBeTruthy();
    fireEvent.click(cell);
    const pop = await screen.findByRole("dialog", { name: /^윤채원 · / });
    await waitFor(() =>
      expect(pop).not.toHaveTextContent("그날 기록을 읽는 중입니다."),
    );
    expect(pop.querySelector("[data-mark]")).not.toBeNull();
  });
});

describe("검사표 — 달 첫날 띠 · 이름 줄 머리 · 옆 창 초점(검토 F5 · S8 · F6)", () => {
  it("이번 달에 지난 숙제 날이 없으면(12월 1일) 띠는 지난달 마지막 숙제 날의 안 한 학생", async () => {
    const source = createLocalTeacherSource({ today: "2026-12-01" });
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: /걸린 숙제/ });
    await openCheck();
    const nov = await source.check(demoUuid("homework:mid2"), "2026-11");
    expect(nov.lastDue).not.toBeNull();
    const banner = await screen.findByRole("region", { name: "지난 숙제" });
    expect(banner).toHaveTextContent(
      `지난 숙제(${nov.lastDue!.date.slice(5)} 월)를 안 한 학생 ${nov.lastDue!.missedStudentIds.length}명`,
    );
    expect(banner).toHaveTextContent("12-07 까지 늦게 낼 수 있음");
  });

  it("학생 이름 칸은 줄 머리(th scope=row)", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck();
    const table = screen.getByRole("table", { name: "검사표" });
    const heads = within(table).getAllByRole("rowheader");
    expect(heads.map((h) => h.textContent)).toEqual([
      ...mid2.students.map((st) => st.name),
      "반 · 한 학생",
    ]);
    for (const h of heads) expect(h).toHaveAttribute("scope", "row");
  });

  it("옆 창 — 처음 초점은 닫기 · Tab 은 창 안에서 돈다 · Esc 는 바탕에서도 닫고 연 단추로 돌아간다", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck();
    const name = screen.getByRole("button", { name: "김도현" });
    name.focus();
    fireEvent.click(name);
    const drawer = await screen.findByRole("dialog", { name: "김도현 리포트" });
    await within(drawer).findByRole("group", { name: "한 번에 맞힘" });
    const close = within(drawer).getByRole("button", { name: "닫기" });
    expect(document.activeElement).toBe(close);
    const items = [
      ...drawer.querySelectorAll<HTMLElement>(
        "button:not([disabled]), select:not([disabled]), textarea:not([disabled])",
      ),
    ];
    const first = items[0]!;
    const last = items.at(-1)!;
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
    // 초점이 바탕으로 빠져도 Esc 로 닫힌다
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "김도현 리포트" }),
      ).toBeNull(),
    );
    expect(document.activeElement).toBe(name);
  });
});

describe("검토 S3 · S4 · S9 — 경주 · 멱등 열쇠 · 살아남은 변이", () => {
  it("회차 탭 — A 를 누르고 곧 B 를 누르면 늦게 온 A 의 응답은 버린다(S3)", async () => {
    const local = createLocalTeacherSource();
    const sets = await local.previewSets();
    const pick = (kind: string) =>
      sets.find(
        (x) =>
          x.grade === "middle1" &&
          x.year === 2025 &&
          x.round === 2 &&
          x.kind === kind,
      )!;
    const [a, b] = [pick("low"), pick("mid")];
    const aAsset = (await local.previewSet(a.setId)).set.items[0]!.audio
      .assetId;
    let releaseA!: () => void;
    const urls: [string, string][] = [];
    const source = {
      ...local,
      previewSet: async (setId: string) => {
        const set = await local.previewSet(setId);
        if (setId === a.setId)
          await new Promise<void>((r) => {
            releaseA = r;
          });
        return set;
      },
      audioUrl: (setId: string, assetId: string) => {
        urls.push([setId, assetId]);
        return `/a/${setId}/${assetId}`;
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    fireEvent.click(screen.getByRole("tab", { name: "회차" }));
    const table = await screen.findByRole("table", { name: "회차" });
    fireEvent.click(
      within(table).getByRole("button", { name: "중1 2025 2회 변형 하 재생" }),
    );
    fireEvent.click(
      within(table).getByRole("button", { name: "중1 2025 2회 변형 중 재생" }),
    );
    const bar = await screen.findByRole("region", { name: "재생 줄" });
    await waitFor(() =>
      expect(bar).toHaveTextContent("중1 · 2025 2회 · 변형 중"),
    );
    await waitFor(() => expect(urls.some(([id]) => id === b.setId)).toBe(true));
    await act(async () => releaseA());
    expect(bar).toHaveTextContent("중1 · 2025 2회 · 변형 중");
    expect(
      urls.filter(([id, asset]) => id === b.setId && asset === aAsset),
    ).toEqual([]);
  });

  it("숙제 폼 — 실패 뒤 같은 내용은 같은 열쇠, 내용을 바꾸면 새 열쇠(S4)", async () => {
    const local = createLocalTeacherSource();
    const keys: string[] = [];
    let fail = 2;
    const source = {
      ...local,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        keys.push(args[0].requestId);
        if (fail-- > 0) throw new Error("응답을 잃음");
        return local.createHomework(...args);
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "새 숙제" }));
    fireEvent.click(screen.getByRole("button", { name: "대상 고르기" }));
    const picker = await screen.findByRole("dialog", { name: "대상 고르기" });
    fireEvent.click(
      within(picker).getByRole("button", { name: /^중2 화목반/ }),
    );
    fireEvent.click(within(picker).getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "대상 고르기" })).toBeNull(),
    );
    fireEvent.click(
      within(group("숙제 요일")).getByRole("button", { name: "월" }),
    );
    const submit = screen.getByRole("button", { name: "숙제 걸기" });
    fireEvent.click(submit);
    await waitFor(() => expect(keys).toHaveLength(1));
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toBe(keys[0]);
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(
      within(group("숙제 요일")).getByRole("button", { name: "수" }),
    );
    fireEvent.click(submit);
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[2]).not.toBe(keys[1]);
    await screen.findByRole("heading", { name: "걸린 숙제 4개" });
  });

  it("숙제 폼 — 시작일은 오늘부터(오늘은 된다 · 어제는 안 된다 · T11)", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "새 숙제" }));
    const start = screen.getByLabelText("시작일");
    fireEvent.change(start, { target: { value: "2026-12-10" } });
    expect(screen.queryByText("시작일은 오늘부터 고를 수 있습니다")).toBeNull();
    expect(screen.queryByText("끝날이 시작일보다 앞입니다")).toBeNull();
    fireEvent.change(start, { target: { value: "2026-12-09" } });
    expect(
      screen.getByText("시작일은 오늘부터 고를 수 있습니다"),
    ).toBeInTheDocument();
  });

  it("다음 월요일 · 요일 묶음 · 걸려 있음 · KST 오늘 · 늦은 기호(T3 · T4 · T5 · T6 · T7)", () => {
    expect(nextMonday("2026-12-14")).toBe("2026-12-21"); // 월요일이면 다음 주 월요일
    expect(nextMonday("2026-12-13")).toBe("2026-12-14"); // 일요일이면 내일
    expect(nextMonday("2026-12-10")).toBe("2026-12-14");
    expect(weekdaysLabel([1, 2])).toBe("월 · 화");
    expect(weekdaysLabel([1, 2, 3])).toBe("월 ~ 수");
    expect(weekdaysLabel([1, 3, 5])).toBe("월 · 수 · 금");
    const hw = (endDate: string) => ({
      settings: { endDate } as never,
      cancelledAt: null,
    });
    expect(homeworkLive(hw("2026-12-11"), "2026-12-11")).toBe(true);
    expect(homeworkLive(hw("2026-12-10"), "2026-12-11")).toBe(false);
    expect(kstToday(new Date("2026-12-10T14:59:59Z"))).toBe("2026-12-10");
    expect(kstToday(new Date("2026-12-10T15:00:00Z"))).toBe("2026-12-11");
    expect(glyphOf("done", true)).toBe("late");
    expect(glyphOf("partial", true)).toBe("partial");
    expect(glyphOf("done", false)).toBe("done");
  });

  it("끝나는 날의 숙제는 «끝남»이 아니다(T5 — 목록)", async () => {
    const source = createLocalTeacherSource({ today: "2026-12-11" });
    render(<PracticeTeacher source={source} />);
    const row = (
      await screen.findByRole("cell", { name: /중2 화목반/ })
    ).closest("tr")!;
    expect(row).not.toHaveTextContent("끝남");
  });

  it("늦게 낼 기한 — 7일째 당일까지 열림 · 8일째 닫힘(T18 · T19 — 작은 창 · 띠가 같은 함수)", () => {
    expect(lateWindow("2026-12-03", "2026-12-10")).toEqual({
      until: "2026-12-10",
      open: true,
    });
    expect(lateWindow("2026-12-03", "2026-12-11").open).toBe(false);
    const missed = {
      homeworkId: "h",
      studentId: "s",
      date: "2026-12-03",
      mark: "missed" as const,
      lateOn: null,
      setId: null,
      items: [],
      dictation: null,
    };
    const at = (today: string) =>
      render(
        <DayPopover
          name="오태민"
          date="2026-12-03"
          record={missed}
          loading={false}
          error=""
          sets={[]}
          cellGlyph="missed"
          passMark={70}
          dictationScope="wrongOnly"
          today={today}
          position={{ left: 0, top: 0 }}
          onClose={() => {}}
        />,
      );
    const open = at("2026-12-10");
    expect(open.container).toHaveTextContent(/12-10\(.\) 까지 늦게 낼 수 있음/);
    open.unmount();
    expect(at("2026-12-11").container).toHaveTextContent("이 지났습니다");
  });

  it("그날 기록 — 첫 답이 앞선 판이면 그 표지, 아니면 없음(T17)", () => {
    const item = {
      itemId: "i",
      setId: "x",
      number: 7,
      type: "purpose",
      done: true,
      firstChoice: 1,
      laterChoices: [],
      correct: true,
      answer: 1,
      replays: 0,
    };
    const record = (earlier: DayRecord["items"][number]["earlier"]) => ({
      homeworkId: "h",
      studentId: "s",
      date: "2026-12-03",
      mark: "done" as const,
      lateOn: null,
      setId: null,
      items: [{ ...item, earlier }],
      dictation: null,
    });
    const view = (r: DayRecord) =>
      render(
        <DayPopover
          name="김도현"
          date={r.date}
          record={r}
          loading={false}
          error=""
          sets={[]}
          cellGlyph={null}
          passMark={70}
          dictationScope="wrongOnly"
          today="2026-12-10"
          position={{ left: 0, top: 0 }}
          onClose={() => {}}
        />,
      );
    const a = view(
      record({
        correct: true,
        kind: "self",
        date: "2026-11-30",
        earlier: true,
      }),
    );
    expect(a.container).toHaveTextContent(/먼저 .+ · 11-30/);
    a.unmount();
    expect(view(record(null)).container).not.toHaveTextContent("먼저");
  });

  it("옆 창 다시 들은 문장은 셋 · A4 는 넷 · 공백만인 한마디는 빈 칸(T21 · T22)", async () => {
    const local = createLocalTeacherSource();
    const report = await local.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(report.replayed.length).toBeGreaterThan(4);
    const { container } = render(
      <ReportPaper
        report={report}
        sets={[]}
        className="중2 화목반"
        academy={null}
        note={"  \n  "}
        printedOn="2026-12-10"
      />,
    );
    expect(container.querySelectorAll("[data-rule]")).toHaveLength(4);
    expect(
      [...container.querySelectorAll("b")].filter((b) =>
        /^\d+회$/.test(b.textContent ?? ""),
      ),
    ).toHaveLength(4);
    cleanup();
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck();
    fireEvent.click(screen.getByRole("button", { name: "김도현" }));
    const drawer = await screen.findByRole("dialog", { name: "김도현 리포트" });
    await waitFor(() =>
      expect(
        within(drawer).getAllByRole("button", { name: "재생" }),
      ).toHaveLength(3),
    );
  });

  it("받아쓰기 없는 숙제의 검사표 — 합격률 칸이 없고 그 까닭을 적는다(T24)", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    const row = screen.getByRole("cell", { name: /고1 토요반/ }).closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "검사표" }));
    const table = await screen.findByRole("table", { name: "검사표" });
    const heads = within(table)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(heads).toContain("수행률");
    expect(heads).not.toContain("합격률");
    expect(
      screen.getByText(/받아쓰기가 없는 숙제라 합격률 칸이 없습니다/),
    ).toBeInTheDocument();
  });
});

describe("A4 숙제한 날 — 한 달 31칸 · 숙제 둘(검토 F3 · S5 · 큰 반 장면)", () => {
  it("한 줄은 24칸까지 — 넘으면 두 줄로 접고, 숙제가 둘이면 줄 앞에 숙제 이름 · 합격선 둘", async () => {
    const source = createLocalTeacherSource({ scene: "big" });
    const report = await source.report(demoStudentId("강다온"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(report.homeworks).toHaveLength(2);
    const rows = calendarRows(report);
    expect(rows.every((r) => r.days.length <= 24)).toBe(true);
    // 매일 숙제 한 달(30칸)은 두 줄 · 월 ~ 토(25칸)도 두 줄
    for (const hw of report.homeworks) {
      const mine = rows.filter((r) => r.days[0]?.homeworkId === hw.homeworkId);
      const total = report.days.filter((d) => d.homeworkId === hw.homeworkId);
      expect(mine.flatMap((r) => r.days)).toEqual(total);
      expect(mine.length).toBe(total.length > 24 ? 2 : 1);
    }
    expect(rows.filter((r) => r.label).map((r) => r.label)).toEqual([
      expect.stringMatching(/^숙제 ① /),
      expect.stringMatching(/^숙제 ② /),
    ]);
    const { container } = render(
      <ReportPaper
        report={report}
        sets={[]}
        className="고1 매일반"
        academy={null}
        note=""
        printedOn="2026-12-10"
      />,
    );
    expect(container.querySelectorAll("[data-cal-row]")).toHaveLength(
      rows.length,
    );
    expect(
      [...container.querySelectorAll("[data-pass-mark]")].map((e) =>
        e.getAttribute("data-pass-mark"),
      ),
    ).toEqual(["70", "80"]);
    expect(container).toHaveTextContent("합격선 70 · 80");
  });

  it("숙제 하나 · 24칸 이하면 한 줄 · 숙제 이름을 달지 않는다", async () => {
    const source = createLocalTeacherSource();
    const report = await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const rows = calendarRows(report);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.label).toBeNull();
    expect(rows[0]!.days).toEqual(report.days);
  });
});

describe("그날 기록 작은 창 — 글(DayPopover)", () => {
  const base: DayRecord = {
    homeworkId: "h",
    studentId: "s",
    date: "2026-12-03",
    mark: "done",
    lateOn: null,
    setId: null,
    items: [
      {
        itemId: "i1",
        setId: "x",
        number: 3,
        type: "purpose",
        done: true,
        firstChoice: 2,
        laterChoices: [4],
        correct: false,
        answer: 4,
        replays: 2,
        earlier: null,
      },
      {
        itemId: "i2",
        setId: "x",
        number: 4,
        type: "place",
        done: true,
        firstChoice: 1,
        laterChoices: [],
        correct: true,
        answer: 1,
        replays: 0,
        earlier: null,
      },
    ],
    dictation: {
      wrong: 1,
      form: "basic",
      firstScore: 60,
      firstPassed: false,
      lastScore: 80,
    },
  };
  const pop = (
    record: DayRecord,
    over: Partial<Parameters<typeof DayPopover>[0]> = {},
  ) =>
    render(
      <DayPopover
        name="김도현"
        date={record.date}
        record={record}
        loading={false}
        error=""
        sets={[]}
        cellGlyph={null}
        passMark={70}
        dictationScope="wrongOnly"
        today="2026-12-10"
        position={{ left: 0, top: 0 }}
        onClose={() => {}}
        {...over}
      />,
    );

  it("다시 해서 합격 — 마지막 점수가 합격선 이상이면 «합격»(첫 점수가 아니라)", () => {
    const { container } = pop(base);
    expect(container).toHaveTextContent(
      "대상 1문항 · 기본형 — 첫 번 60점 미달 → 다시 해서 80점 합격",
    );
  });
  it("다시 해도 미달이면 «미달»", () => {
    const { container } = pop({
      ...base,
      dictation: { ...base.dictation!, lastScore: 65 },
    });
    expect(container).toHaveTextContent("→ 다시 해서 65점 미달");
  });
  it("날 합격은 서버 판정(firstPassed) — 점수가 합격선 아래여도 그대로", () => {
    const { container } = pop({
      ...base,
      dictation: { ...base.dictation!, firstScore: 60, firstPassed: true },
    });
    expect(container).toHaveTextContent("첫 번 60점 합격");
  });
  it("«전부» 받아쓰기는 끝낸 문항 수를 대상으로 적는다", () => {
    const { container } = pop(base, { dictationScope: "all" });
    expect(container.querySelector("p:last-of-type")).toHaveTextContent(
      /^받아쓰기2문항 · 기본형/,
    );
  });
  it("늦은 칸 — 낸 날이 있으면 그날, 모르면 «기한 뒤에 냄»", () => {
    const { container, unmount } = pop(
      { ...base, lateOn: "2026-12-05" },
      { cellGlyph: "late" },
    );
    expect(container).toHaveTextContent(/늦게 함 — 12-05\(.\)에 냄/);
    unmount();
    const other = pop(base, { cellGlyph: "late" });
    expect(other.container).toHaveTextContent("늦게 함 — 기한 뒤에 냄");
  });
  it("칸의 기호가 없으면 그날 기록의 표지와 낸 날로 — 낸 날이 있으면 «늦»", () => {
    const { container } = pop({ ...base, lateOn: "2026-12-04" });
    expect(container.querySelector('[data-mark="late"]')).not.toBeNull();
  });
});

describe("학생 리포트 옆 창 · A4", () => {
  it("이름을 누르면 기본 지난달 · 숫자 넷 · 낮음 문턱 · 한마디를 A4 로", async () => {
    const source = setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck();
    fireEvent.click(screen.getByRole("button", { name: "김도현" }));
    const drawer = await screen.findByRole("dialog", { name: "김도현 리포트" });
    const period = within(drawer).getByRole("combobox", { name: "기간" });
    expect(period).toHaveValue("2026-11");
    expect(
      within(period).getByRole("option", { name: "11월 · 지난달" }),
    ).toBeInTheDocument();

    const report = await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    await waitFor(() =>
      expect(
        within(drawer).getByRole("group", { name: "한 번에 맞힘" }),
      ).toHaveTextContent(`${report.homework.firstTryRate}%`),
    );
    const { cut, lines } = typeLines(report);
    const types = within(drawer).getByRole("list", { name: /유형별/ });
    expect(types).toHaveAccessibleName(`유형별 — 낮음은 ${cut}% 이하`);
    for (const line of lines)
      expect(
        within(types)
          .getByText(line.label)
          .closest("li")!
          .hasAttribute("data-weak"),
      ).toBe(line.weak);

    // 다시 들은 수는 «N회 다시»(문항 번호 «N번»과 가른다)
    expect(report.replayed.length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(
        within(drawer).getAllByText(`${report.replayed[0]!.plays}회 다시`)
          .length,
      ).toBeGreaterThan(0),
    );
    expect(within(drawer).queryByText(/^\d+번 다시$/)).toBeNull();

    fireEvent.change(
      within(drawer).getByRole("textbox", { name: "A4 에 넣을 한마디" }),
      { target: { value: "듣기 숙제를 꾸준히 했습니다." } },
    );
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    fireEvent.click(within(drawer).getByRole("button", { name: "A4 인쇄" }));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    const sheet = document.querySelector("[data-print-root]")!;
    expect(sheet).toHaveTextContent("영어 듣기 숙제 리포트");
    expect(sheet).toHaveTextContent("듣기 숙제를 꾸준히 했습니다.");
    const plays = [...sheet.querySelectorAll("b")]
      .map((b) => b.textContent ?? "")
      .filter((t) => /^\d+(번|회)$/.test(t));
    expect(plays.length).toBeGreaterThan(0);
    for (const t of plays) expect(t).toMatch(/^\d+회$/);
    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(document.querySelector("[data-print-root]")).toBeNull();
    print.mockRestore();
  });

  it("A4 — 한마디가 비면 줄 친 빈 칸 넷, 쓰면 그 글", async () => {
    const source = createLocalTeacherSource();
    const report = await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const sets = await source.previewSets();
    const { container, rerender } = render(
      <ReportPaper
        report={report}
        sets={sets}
        className="중2 화목반"
        academy="지어낸 영어학원"
        note=""
        printedOn="2026-12-10"
      />,
    );
    expect(container.querySelectorAll("[data-rule]")).toHaveLength(4);
    expect(container).toHaveTextContent("영어 듣기 숙제 리포트");
    expect(container).toHaveTextContent("21번 · 월 ~ 금 하루 5문항");
    rerender(
      <ReportPaper
        report={report}
        sets={sets}
        className="중2 화목반"
        academy="지어낸 영어학원"
        note="받아쓰기 다시 하기를 잘 지켰습니다."
        printedOn="2026-12-10"
      />,
    );
    expect(container.querySelectorAll("[data-rule]")).toHaveLength(0);
    expect(container).toHaveTextContent("받아쓰기 다시 하기를 잘 지켰습니다.");
  });

  it("A4 — 숙제 둘(반 숙제 + 따로 받은 숙제)이면 회차에 학년을 붙이고, 여섯 줄을 넘는 앞 회차는 한 줄로 묶는다", async () => {
    const source = createLocalTeacherSource();
    const report = await source.report(demoStudentId("서예준"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const sets = await source.previewSets();
    const rows = reportRounds(report, sets);
    expect(rows.length).toBeGreaterThan(6);
    expect(rows.some((r) => r.title.startsWith("고1 "))).toBe(true);
    expect(rows.some((r) => r.title.startsWith("중2 "))).toBe(true);

    const folded = paperRounds(rows);
    expect(folded).toHaveLength(6);
    expect(folded[0]!.title).toBe(`그 앞 ${rows.length - 5}회차`);
    const sum = (
      xs: typeof rows,
      k: "done" | "firstTryCorrect" | "sentencePlays",
    ) => xs.reduce((n, r) => n + r[k], 0);
    expect(sum(folded, "done")).toBe(sum(rows, "done"));
    expect(sum(folded, "firstTryCorrect")).toBe(sum(rows, "firstTryCorrect"));
    expect(folded.slice(1)).toEqual(rows.slice(-5));

    const { container } = render(
      <ReportPaper
        report={report}
        sets={sets}
        className="중2 화목반"
        academy={null}
        note=""
        printedOn="2026-12-10"
      />,
    );
    // 회차 표: 머리 + 여섯 줄 + 합계
    expect(
      container.querySelectorAll("table")[1]!.querySelectorAll("tr"),
    ).toHaveLength(8);
  });

  it("A4 유형 줄은 열둘까지 — 낮음과 많이 푼 유형을 남긴다", () => {
    const lines = Array.from({ length: 15 }, (_, i) => ({
      type: `t${i}`,
      weak: i === 14,
      done: i,
    }));
    const { shown, rest } = paperTypes(lines);
    expect(shown).toHaveLength(11);
    expect(rest).toBe(4);
    expect(shown.map((l) => l.type)).toContain("t14");
    expect(shown.map((l) => l.type)).not.toContain("t0");
    expect(paperTypes(lines.slice(0, 12)).rest).toBe(0);
  });
});

describe("낮음 문턱 — 적힌(반올림한) 숫자끼리", () => {
  const base = (
    rate: number | null,
    byType: StudentReport["byType"],
  ): Pick<StudentReport, "byType" | "homework"> => ({
    byType,
    homework: { firstTryRate: rate } as StudentReport["homework"],
  });
  it("전체 74% → 64% 이하만 낮음", () => {
    const { cut, lines } = typeLines(
      base(74, {
        detail: { done: 14, firstTryCorrect: 9 }, // 64.29 → 64
        gist: { done: 20, firstTryCorrect: 13 }, // 65
        number: { done: 31, firstTryCorrect: 20 }, // 64.52 → 65
        reply: { done: 0, firstTryCorrect: 0 },
      }),
    );
    expect(cut).toBe(64);
    expect(lines.map((l) => [l.type, l.rate, l.weak])).toEqual([
      ["gist", 65, false],
      ["detail", 64, true],
      ["number", 65, false],
    ]);
  });
  it("전체가 없으면 낮음도 없다", () => {
    expect(typeLines(base(null, {})).cut).toBeNull();
  });
  it("기간 고르기 — 기본은 지난달", () => {
    const options = periodOptions("2026-12-10", "2026-11-02");
    expect(options.map((o) => o.label).slice(0, 2)).toEqual([
      "12월 · 이번 달",
      "11월 · 지난달",
    ]);
    expect(periodOptions("2027-01-05", null)[1]).toMatchObject({
      month: "2026-12",
      from: "2026-12-01",
      to: "2026-12-31",
    });
  });
});

describe("회차 · 반 전체 A4", () => {
  it("«숙제에 쓰기»는 학년 · 시작 회차 · 난이도만 채워 새 숙제를 연다", async () => {
    setup();
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    fireEvent.click(screen.getByRole("tab", { name: "회차" }));
    const table = await screen.findByRole("table", { name: "회차" });
    expect(table).toHaveTextContent("준비 중");
    fireEvent.click(
      within(table).getByRole("button", { name: "중1 2025 2회 변형 하 재생" }),
    );
    const bar = await screen.findByRole("region", { name: "재생 줄" });
    await waitFor(() =>
      expect(bar).toHaveTextContent("중1 · 2025 2회 · 변형 하"),
    );
    fireEvent.click(within(bar).getByRole("button", { name: "숙제에 쓰기" }));

    expect(
      await screen.findByText(/회차 표의 «숙제에 쓰기»로 채웠습니다/),
    ).toHaveTextContent(
      "회차 표의 «숙제에 쓰기»로 채웠습니다 — 중1 · 2025 2회 · 변형 하. 대상과 요일을 고르세요.",
    );
    expect(screen.getByRole("tab", { name: "숙제" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(pressed("학년")).toEqual(["중1"]);
    expect(pressed("난이도")).toEqual(["하"]);
    expect(pressed("숙제 요일")).toEqual([]);
    expect(screen.getByRole("combobox", { name: "시작 회차" })).toHaveValue(
      "2025-2",
    );
    expect(
      screen.getByRole("button", { name: "대상 고르기" }).parentElement,
    ).toHaveTextContent("아직 고르지 않음");
    expect(
      screen.getByText("요일을 고르면 숙제 수가 나옵니다"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "숙제 걸기" })).toBeDisabled();
  });

  it("반 전체 A4 — 한 학생에 한 장 · 빈 칸 수(서버 한마디 · 공백만이면 빈 칸)", async () => {
    const local = createLocalTeacherSource();
    // 서버에 적힌 한마디 — 윤채원은 글, 김도현은 공백만(검토 T16)
    const notes: Record<string, string> = {
      [demoStudentId("윤채원")]: "꾸준합니다.",
      [demoStudentId("김도현")]: "   ",
    };
    const source = {
      ...local,
      report: async (
        ...args: Parameters<typeof local.report>
      ): Promise<StudentReport> => {
        const r = await local.report(...args);
        const text = notes[args[0]];
        return text === undefined
          ? r
          : { ...r, note: { text, revision: 1, updatedAt: "2026-12-01" } };
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "걸린 숙제 3개" });
    await openCheck("11월");
    fireEvent.click(screen.getByRole("button", { name: "반 전체 A4" }));
    const dialog = await screen.findByRole("dialog", { name: "반 전체 A4" });
    await within(dialog).findByRole("button", { name: "12장 인쇄하기" });
    const strip = within(dialog).getByRole("region", {
      name: "반 전체 A4 지면",
    });
    await waitFor(() =>
      expect(strip.querySelectorAll("figure")).toHaveLength(12),
    );
    expect(dialog).toHaveTextContent(
      "한마디를 쓰지 않은 11명은 줄 친 빈 칸으로 나갑니다. 쪽을 누르면 크게 봅니다.",
    );
    expect(dialog).toHaveTextContent(
      "12장 · A4 세로 · 기간 2026년 11월 · 한마디 있음 1명 · 빈 칸 11명",
    );
    const has = within(strip).getAllByText("한마디 있음");
    expect(has.map((e) => e.parentElement!.textContent)).toEqual([
      expect.stringContaining("윤채원"),
    ]);
    expect(
      within(strip)
        .getAllByText("한마디 빈 칸")
        .some((e) => e.parentElement!.textContent!.includes("김도현")),
    ).toBe(true);

    // 찍으면 창을 닫고, 인쇄 뿌리에 열두 장이 선다
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    fireEvent.click(
      within(dialog).getByRole("button", { name: "12장 인쇄하기" }),
    );
    await waitFor(() => expect(print).toHaveBeenCalled());
    expect(screen.queryByRole("dialog", { name: "반 전체 A4" })).toBeNull();
    expect(document.querySelectorAll("[data-print-root] article")).toHaveLength(
      12,
    );
    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(document.querySelector("[data-print-root]")).toBeNull();
    print.mockRestore();
  });
});
