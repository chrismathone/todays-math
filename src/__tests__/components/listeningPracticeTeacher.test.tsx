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
  PAPER_PX,
  ReportPaper,
  paperBudget,
  paperCalRows,
  paperExams,
  paperFit,
  paperMetaLines,
  paperRounds,
  paperTypes,
  passMarks,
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
  PracticeRequestError,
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

function setup(options?: Parameters<typeof createLocalTeacherSource>[0]) {
  const source = createLocalTeacherSource(options);
  render(<PracticeTeacher source={source} />);
  return source;
}
const group = (name: string) => screen.getByRole("group", { name });

async function openCheck(month?: string) {
  fireEvent.click(screen.getByRole("tab", { name: "검사표" }));
  await screen.findByRole("table", { name: "검사표" });
  if (month) {
    // 화살표로 그 달까지 — 가운데 이름이 그 달이 될 때까지(오늘은 12월)
    const shown = () =>
      within(group("달")).getAllByRole("button")[1]!.textContent!;
    while (!shown().endsWith(` ${month}`))
      fireEvent.click(
        within(group("달")).getByRole("button", { name: "이전 달" }),
      );
    await screen.findByRole("table", { name: "검사표" });
  }
}

describe("숙제 — 숙제 출제 폼", () => {
  it("대상 · 요일을 고르면 첫 주가 나오고, «출제하기»는 계약 꼴로 보낸다", async () => {
    const source = setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "과제 출제" }));

    const submit = screen.getByRole("button", { name: "출제하기" });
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
      within(picker).getByText("다른 듣기 과제 1개 진행 중"),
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
        within(group("과제 요일")).getByRole("button", { name: day }),
      );

    const side = screen.getByRole("region", { name: "이렇게 나갑니다" });
    const rows = within(
      within(side).getByRole("table", { name: "첫 주" }),
    ).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent(/12-14\s*월\s*2025 1회 중\s*1 ~ 5번/);
    expect(rows[4]).toHaveTextContent(/12-18\s*금\s*2025 2회 중\s*1 ~ 5번/);
    expect(side).toHaveTextContent(
      "과제 20번 · 100문항 — 중2 네 회차 변형 중 80문항, 이어서 2025 1회 변형 상 20문항",
    );
    expect(side).toHaveTextContent(
      "지금 과제(11-02 ~ 12-11 · 실제 기출 → 변형 하)가 끝난 다음 월요일부터 이어집니다.",
    );
    expect(screen.getByText("4주 · 과제 20번")).toBeInTheDocument();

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
    await screen.findByRole("heading", { name: "출제한 과제 4개" });
    expect(screen.getByRole("status")).toHaveTextContent(
      "과제를 출제했습니다.",
    );
  });

  it("반 전원을 끄고 학생을 고르면 학생 id 로 보낸다 · «유형만»은 유형 꼴 · 틀 표가 없는 서버의 받아쓰기 칸", async () => {
    // 틀 표가 아직 없는 서버 — 단계 대신 «받아쓰기 틀린 문항 · 없음»만 고르는 꼴(틀이 있는 폼은 listeningPracticeTemplatesTeacher)
    const source = setup({ templates: "closed" });
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "과제 출제" }));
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
    // 여러 개를 고른다(원장님 2026-12-23) — 켜고 · 끄고 · 마지막 하나는 남는다
    const pick = (name: string) =>
      within(group("유형")).getByRole("button", { name });
    expect(pick("세부 내용")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(pick("세부 내용"));
    expect(pick("세부 내용")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(pick("적절한 응답"));
    fireEvent.click(pick("목적"));
    fireEvent.click(pick("적절한 응답"));
    fireEvent.click(
      within(group("받아쓰기")).getByRole("button", { name: "없음" }),
    );
    // 새 학생 흐름(수정안)에 닿지 않는 칸은 두지 않는다(원장님 2026-12-22)
    for (const gone of ["받아쓰기 꼴", "다시 듣기 넘어가기", "합격선"])
      expect(screen.queryByRole("group", { name: gone })).toBeNull();
    expect(
      screen.queryByRole("switch", { name: /합격선 미달이면/ }),
    ).toBeNull();
    expect(
      within(group("받아쓰기"))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["틀린 문항", "없음"]);
    for (const day of ["월", "수"])
      fireEvent.click(
        within(group("과제 요일")).getByRole("button", { name: day }),
      );
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    await waitFor(() => expect(source.created).toHaveLength(1));
    expect(source.created[0]).toMatchObject({
      classIds: [],
      studentIds: mid2.students.slice(0, 2).map((s) => s.id),
      settings: {
        start: {
          mode: "type",
          type: "purpose",
          types: ["purpose", "detail"],
          grades: ["middle1"],
        },
        weekdays: [1, 3],
        dictationScope: "none",
        relistenAdvance: "manual",
      },
    });
  });
});

describe("홈 «오늘 수업»에서 바로 연다", () => {
  it("고른 과제의 검사표 · «과제 출제» · 출제한 과제로 연다", async () => {
    const source = createLocalTeacherSource();
    const list = await source.homeworks();
    const check = vi.spyOn(source, "check");
    const { rerender } = render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    for (const [i, homework] of list.entries()) {
      check.mockClear();
      rerender(
        <PracticeTeacher
          source={source}
          openRequest={{
            open: { taskId: homework.homeworkId },
            version: i + 1,
          }}
        />,
      );
      expect(screen.getByRole("tab", { name: "검사표" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await waitFor(() =>
        expect(check.mock.calls.map(([id]) => id)).toContain(
          homework.homeworkId,
        ),
      );
    }
    rerender(
      <PracticeTeacher
        source={source}
        openRequest={{ open: { form: true }, version: 11 }}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "출제하기" }),
    ).toBeVisible();
    rerender(<PracticeTeacher source={source} openRequest={{ version: 12 }} />);
    expect(
      await screen.findByRole("heading", { name: "출제한 과제 3개" }),
    ).toBeVisible();
  });

  it("처음부터 고른 과제로 열면 기본 과제가 그것을 덮지 않는다", async () => {
    const source = createLocalTeacherSource();
    const list = await source.homeworks();
    const check = vi.spyOn(source, "check");
    // 목록을 읽은 뒤 저절로 고르는 과제가 어느 것이든, 그것이 아닌 과제로 연다
    for (const homework of list) {
      check.mockClear();
      render(
        <PracticeTeacher
          source={source}
          openRequest={{ open: { taskId: homework.homeworkId }, version: 1 }}
        />,
      );
      await screen.findByRole("table", { name: "검사표" });
      expect(new Set(check.mock.calls.map(([id]) => id))).toEqual(
        new Set([homework.homeworkId]),
      );
      cleanup();
    }
  });
});

describe("검사표", () => {
  it("11월 칸 · 한 번에 맞힘 · 반 합계 · 지난 숙제를 안 한 학생 띠", async () => {
    const source = setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    // 이름 칸은 줄 머리(th) — 칸(cell)은 늘 31칸 자리(30일까지인 11월도), 뒤에 셈 셋.
    // 배정일(11-02) 앞 1일은 날짜 없이 첫 줄의 «배정 전» 한 덩어리가 덮는다(원장님 2026-12-23) — 합계 줄에는 30 + 3
    expect(within(table).getByText("배정 전")).toBeInTheDocument();
    expect(within(sum).getAllByRole("cell")).toHaveLength(33);
    expect(within(sum).getAllByRole("cell")[0]).toHaveTextContent(
      String(doneOn("2026-11-02")),
    );
    expect(sum).toHaveTextContent(`평균 ${sheet.totals.firstTryRate}%`);

    const banner = screen.getByRole("region", { name: "지난 과제" });
    expect(banner).toHaveTextContent("지난 과제(12-09 수)를 안 한 학생 3명");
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
        "한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항 · 수행률 = 한 날(늦게 포함) ÷ 과제 날 · 합격률 = 그날 첫 점수 평균이 합격선 이상인 날 ÷ 받아쓰기 한 날",
      ),
    ).toBeInTheDocument();
  });

  it("달을 넘겨도 늘 31칸 — 다음 달 숙제 날도 보이고, 가운데를 누르면 이번 달", async () => {
    setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await openCheck();
    const nav = within(group("달"));
    const label = () => nav.getAllByRole("button")[1]!;
    const cols = () =>
      screen.getByRole("table", { name: "검사표" }).querySelectorAll("col")
        .length;
    const here = cols();
    expect(label()).toHaveTextContent("2026년 12월");
    fireEvent.click(nav.getByRole("button", { name: "다음 달" }));
    expect(label()).toHaveTextContent("2027년 1월");
    await screen.findByRole("table", { name: "검사표" });
    expect(cols()).toBe(here);
    fireEvent.click(label());
    expect(label()).toHaveTextContent("2026년 12월");
    fireEvent.click(nav.getByRole("button", { name: "이전 달" }));
    await screen.findByRole("table", { name: "검사표" });
    expect(cols()).toBe(here);
  });

  it("칸을 누르면 그날 기록 작은 창 — 처음 답 · 맞음 · 다시 들음 · 받아쓰기", async () => {
    setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    await screen.findByRole("heading", { name: /출제한 과제/ });
    await openCheck();
    const nov = await source.check(demoUuid("homework:mid2"), "2026-11");
    expect(nov.lastDue).not.toBeNull();
    const banner = await screen.findByRole("region", { name: "지난 과제" });
    expect(banner).toHaveTextContent(
      `지난 과제(${nov.lastDue!.date.slice(5)} 월)를 안 한 학생 ${nov.lastDue!.missedStudentIds.length}명`,
    );
    expect(banner).toHaveTextContent("12-07 까지 늦게 낼 수 있음");
  });

  it("학생 이름 칸은 줄 머리(th scope=row)", async () => {
    setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await openCheck();
    const table = screen.getByRole("table", { name: "검사표" });
    const heads = within(table).getAllByRole("rowheader");
    expect(heads.map((h) => h.textContent)).toEqual([
      // 이름 가나다순(원장님 2026-12-23 «검사표에서 ㄱㄴㄷ 정렬»)
      ...mid2.students
        .map((st) => st.name)
        .sort(new Intl.Collator("ko", { numeric: true }).compare),
      "반 · 한 학생",
    ]);
    for (const h of heads) expect(h).toHaveAttribute("scope", "row");
  });

  it("옆 창 — 처음 초점은 닫기 · Tab 은 창 안에서 돈다 · Esc 는 바탕에서도 닫고 연 단추로 돌아간다", async () => {
    setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "과제 출제" }));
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
      within(group("과제 요일")).getByRole("button", { name: "월" }),
    );
    const submit = screen.getByRole("button", { name: "출제하기" });
    fireEvent.click(submit);
    await waitFor(() => expect(keys).toHaveLength(1));
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).toBe(keys[0]);
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(
      within(group("과제 요일")).getByRole("button", { name: "수" }),
    );
    fireEvent.click(submit);
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[2]).not.toBe(keys[1]);
    await screen.findByRole("heading", { name: "출제한 과제 4개" });
  });

  it("숙제 폼 — 시작일은 오늘부터(오늘은 된다 · 어제는 안 된다 · T11)", async () => {
    setup();
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "과제 출제" }));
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

  it("만든 자료는 회차 대신 자료 이름으로 — 그날 기록 · 회차별 표", () => {
    const item = (itemId: string, setId: string, number: number) => ({
      itemId,
      setId,
      number,
      type: "detail",
      done: true,
      firstChoice: 1,
      laterChoices: [],
      correct: true,
      answer: 1,
      replays: 0,
      earlier: null,
    });
    const { container } = render(
      <DayPopover
        name="김도현"
        date="2026-12-03"
        record={{
          homeworkId: "h",
          studentId: "s",
          date: "2026-12-03",
          mark: "done",
          lateOn: null,
          setId: "a",
          titles: { a: "소풍 준비", b: "직접 녹음" },
          items: [item("1", "a", 1), item("2", "a", 2), item("3", "b", 1)],
          dictation: null,
        }}
        loading={false}
        error=""
        sets={[]}
        cellGlyph="done"
        passMark={70}
        dictationScope="wrongOnly"
        today="2026-12-10"
        position={{ left: 0, top: 0 }}
        onClose={() => {}}
      />,
    );
    expect(container).toHaveTextContent("묶음 2개 · 3문항");
    expect(container).toHaveTextContent("소풍 준비 · 1 ~ 2번");
    expect(container).toHaveTextContent("직접 녹음 · 1번");
    expect(container).not.toHaveTextContent("회차 모름");

    const round = {
      grade: "high1" as const,
      year: null,
      round: null,
      kind: null,
      done: 2,
      firstTryCorrect: 1,
      sentencePlays: 3,
      averageScore: null,
    };
    expect(
      reportRounds(
        {
          rounds: [
            { ...round, setId: "a", title: "소풍 준비" },
            { ...round, setId: "b", title: "가".repeat(40) },
          ],
        } as unknown as Parameters<typeof reportRounds>[0],
        [],
      ).map(({ title, open }) => [title, open]),
    ).toEqual([
      ["소풍 준비", false],
      [`${"가".repeat(17)}…`, false],
    ]);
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    const row = screen.getByRole("cell", { name: /고1 토요반/ }).closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "검사표" }));
    const table = await screen.findByRole("table", { name: "검사표" });
    const heads = within(table)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(heads).toContain("수행률");
    expect(heads).not.toContain("합격률");
    expect(
      screen.getByText(/받아쓰기가 없는 과제라 합격률 칸이 없습니다/),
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
      expect.stringMatching(/^과제 ① /),
      expect.stringMatching(/^과제 ② /),
    ]);
    const { container } = render(
      <ReportPaper
        report={report}
        sets={[]}
        className="고1 매일반"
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
      "대상 1문항 · 기본형 — 첫 점수 평균 60점 미달 → 다시 해서 평균 80점 합격",
    );
  });
  it("다시 해도 미달이면 «미달»", () => {
    const { container } = pop({
      ...base,
      dictation: { ...base.dictation!, lastScore: 65 },
    });
    expect(container).toHaveTextContent("→ 다시 해서 평균 65점 미달");
  });
  it("날 합격은 서버 판정(firstPassed) — 점수가 합격선 아래여도 그대로", () => {
    const { container } = pop({
      ...base,
      dictation: { ...base.dictation!, firstScore: 60, firstPassed: true },
    });
    expect(container).toHaveTextContent("첫 점수 평균 60점 합격");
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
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
      { target: { value: "듣기 과제를 꾸준히 했습니다." } },
    );
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    fireEvent.click(within(drawer).getByRole("button", { name: "A4 인쇄" }));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    const sheet = document.querySelector("[data-print-root]")!;
    expect(sheet).toHaveTextContent("영어 듣기 과제 리포트");
    expect(sheet).toHaveTextContent("듣기 과제를 꾸준히 했습니다.");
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
        note=""
        printedOn="2026-12-10"
      />,
    );
    expect(container.querySelectorAll("[data-rule]")).toHaveLength(4);
    expect(container).toHaveTextContent("영어 듣기 과제 리포트");
    expect(container).toHaveTextContent("21번 · 월 ~ 금 하루 5문항");
    rerender(
      <ReportPaper
        report={report}
        sets={sets}
        className="중2 화목반"
        note="받아쓰기 다시 하기를 잘 지켰습니다."
        printedOn="2026-12-10"
      />,
    );
    expect(container.querySelectorAll("[data-rule]")).toHaveLength(0);
    expect(container).toHaveTextContent("받아쓰기 다시 하기를 잘 지켰습니다.");
  });

  it("A4 머리 — 응답의 branchName(보는 교사의 지점) · null 이면 «오늘의 영어»", async () => {
    const named = createLocalTeacherSource({ branchName: "서일 영어학원" });
    const sets = await named.previewSets();
    const report = await named.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(report.branchName).toBe("서일 영어학원");
    const head = (r: typeof report) => {
      const { container, unmount } = render(
        <ReportPaper
          report={r}
          sets={sets}
          className="중2 화목반"
          note=""
          printedOn="2026-12-10"
        />,
      );
      const text = container.querySelector("header p")!.textContent;
      unmount();
      return text;
    };
    expect(head(report)).toBe("서일 영어학원");
    const none = await createLocalTeacherSource({ branchName: null }).report(
      demoStudentId("김도현"),
      { from: "2026-11-01", to: "2026-11-30" },
    );
    expect(head(none)).toBe("오늘의 영어");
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
        note=""
        printedOn="2026-12-10"
      />,
    );
    // 회차 표: 머리 + 한 장 예산의 줄 수(여섯까지 · 숙제 둘이면 줄 수 있다 — 검토 2F1) + 합계
    const cap = Number(
      container.querySelector("article")!.dataset.budget!.split("/")[0],
    );
    expect(cap).toBeLessThanOrEqual(6);
    const roundTable = container.querySelectorAll("table")[1]!;
    expect(roundTable.querySelectorAll("tr")).toHaveLength(cap + 2);
    expect(roundTable.querySelectorAll("tbody tr")[0]).toHaveTextContent(
      `그 앞 ${rows.length - (cap - 1)}회차`,
    );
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

describe("반 전체 A4", () => {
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
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await openCheck("11월");
    fireEvent.click(screen.getByRole("button", { name: "반별 리포트" }));
    const dialog = await screen.findByRole("dialog", { name: "반별 리포트" });
    await within(dialog).findByRole("button", { name: "12장 인쇄하기" });
    const strip = within(dialog).getByRole("region", {
      name: "반별 리포트 지면",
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
    expect(screen.queryByRole("dialog", { name: "반별 리포트" })).toBeNull();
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

describe("2차 검토 — 한마디 저장 · 한 장 예산 · 결과 모르는 실패 · 시험 빈칸", () => {
  const NOV = { from: "2026-11-01", to: "2026-11-30" };
  const dialogOf = (name: string) =>
    screen.queryByRole("dialog", { name: `${name} 리포트` });
  /** 검사표(이번 달)에서 이름을 눌러 옆 창 — 한마디 칸이 열릴 때까지(리포트를 읽은 뒤) */
  async function openDrawer(
    source: ReturnType<typeof createLocalTeacherSource>,
    name = "김도현",
  ) {
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await openCheck();
    fireEvent.click(screen.getByRole("button", { name }));
    const drawer = await screen.findByRole("dialog", {
      name: `${name} 리포트`,
    });
    const box = within(drawer).getByRole("textbox", {
      name: "A4 에 넣을 한마디",
    });
    await waitFor(() => expect(box).toBeEnabled());
    return { drawer, box };
  }

  it("한마디는 A4 네 줄까지 — 칸 아래 «A4 에는 4줄까지 · 지금 N줄» · 다섯째 줄은 들어가지 않는다(원장님 12-11)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(local.saveNote);
    const { drawer, box } = await openDrawer({ ...local, saveNote });
    const lines = () => box.getAttribute("aria-describedby")!;
    const hint = () => document.getElementById(lines())!;
    expect(hint()).toHaveTextContent("A4 에는 4줄까지 · 지금 0줄");
    fireEvent.change(box, { target: { value: "가\n나\n다\n라" } });
    expect(box).toHaveValue("가\n나\n다\n라");
    expect(hint()).toHaveTextContent("A4 에는 4줄까지 · 지금 4줄");
    fireEvent.change(box, { target: { value: "가\n나\n다\n라\n마" } });
    expect(box).toHaveValue("가\n나\n다\n라");
    expect(hint()).toHaveTextContent("A4 에는 4줄까지 — 더 들어가지 않습니다");
    expect(hint()).toHaveAttribute("data-refused");
    // 긴 한 문단도 줄로 센다(글자 수가 아니라 칸 폭)
    const long = "꾸준히 과제를 해 왔습니다. ".repeat(40);
    fireEvent.change(box, { target: { value: long } });
    expect(box).toHaveValue("가\n나\n다\n라");
    fireEvent.change(box, { target: { value: "가\n나" } });
    expect(hint()).toHaveTextContent("A4 에는 4줄까지 · 지금 2줄");
    expect(hint()).not.toHaveAttribute("data-refused");
    fireEvent.blur(box);
    await waitFor(() => expect(saveNote).toHaveBeenCalledTimes(1));
    expect(saveNote.mock.calls[0]![1]).toMatchObject({ note: "가\n나" });
    expect(drawer).toBeInTheDocument();
  });

  it("네 줄 + 끝 Enter → 저장 200 · 칸은 서버가 걷은 글(앞뒤 빈 줄이 칸에서도 사라짐 · 커서는 끝 — 9차 F17)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(local.saveNote);
    const { box } = await openDrawer({ ...local, saveNote });
    box.focus();
    fireEvent.change(box, { target: { value: "\n가\n나\n다\n라\n" } });
    expect(box).toHaveValue("\n가\n나\n다\n라\n");
    fireEvent.blur(box);
    await waitFor(() => expect(box).toHaveValue("가\n나\n다\n라"));
    expect(saveNote).toHaveBeenCalledTimes(1);
    await expect(saveNote.mock.results[0]!.value).resolves.toMatchObject({
      note: "가\n나\n다\n라",
      revision: 1,
    });
    expect((box as HTMLTextAreaElement).selectionStart).toBe(7);
    expect((box as HTMLTextAreaElement).selectionEnd).toBe(7);
    // 맞춘 글은 서버 글과 같다 — 다시 떠나도 보내지 않는다
    fireEvent.blur(box);
    expect(saveNote).toHaveBeenCalledTimes(1);
  });

  it("409 충돌 뒤 저장 없이 닫고 다시 열면 칸은 서버의 지금 글 — Esc 만으로 남의 글을 덮지 않는다(3F1)", async () => {
    const local = createLocalTeacherSource();
    let period: { from: string; to: string } | null = null;
    const saveNote = vi.fn(
      async (...args: Parameters<typeof local.saveNote>) => {
        const [studentId, input] = args;
        if (!period) {
          // 내 글이 가기 직전 다른 선생님이 먼저 저장했다
          period = { from: input.from, to: input.to };
          await local.saveNote(studentId, {
            ...period,
            note: "다른 선생님 글",
            revision: 0,
          });
        }
        return local.saveNote(...args);
      },
    );
    const source = { ...local, saveNote };
    const { box } = await openDrawer(source);
    fireEvent.change(box, { target: { value: "내 글" } });
    fireEvent.blur(box);
    await screen.findByRole("group", { name: "먼저 저장된 한마디" });
    fireEvent.keyDown(box, { key: "Escape" });
    await screen.findByText(/한 번 더 닫으면 저장하지 않고 닫습니다/);
    fireEvent.keyDown(box, { key: "Escape" });
    await waitFor(() => expect(dialogOf("김도현")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "김도현" }));
    const again = await screen.findByRole("dialog", { name: "김도현 리포트" });
    const box2 = within(again).getByRole("textbox", {
      name: "A4 에 넣을 한마디",
    });
    await waitFor(() => expect(box2).toHaveValue("다른 선생님 글"));
    const calls = saveNote.mock.calls.length;
    fireEvent.blur(box2);
    fireEvent.keyDown(box2, { key: "Escape" });
    await waitFor(() => expect(dialogOf("김도현")).toBeNull());
    expect(saveNote.mock.calls.length).toBe(calls);
    const now = await local.report(demoStudentId("김도현"), period!);
    expect(now.note?.text).toBe("다른 선생님 글");
  });

  it("붙여 넣은 글은 네 줄을 넘어도 칸에 넣는다 — «지금 N줄 — 4줄까지 줄여 주세요» · 저장 · 닫기 저장은 막는다 · 손으로 치는 줄은 여전히 막는다(3S2)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(local.saveNote);
    const { drawer, box } = await openDrawer({ ...local, saveNote });
    const hint = () =>
      document.getElementById(box.getAttribute("aria-describedby")!)!;
    const six = "가\n나\n다\n라\n마\n바";
    fireEvent.paste(box);
    fireEvent.change(box, { target: { value: six } });
    expect(box).toHaveValue(six);
    expect(hint()).toHaveTextContent("지금 6줄 — 4줄까지 줄여 주세요");
    expect(hint()).toHaveAttribute("data-refused");
    // 손으로 더 치는 줄은 받지 않는다
    fireEvent.change(box, { target: { value: `${six}\n사` } });
    expect(box).toHaveValue(six);
    // 저장 · 닫기 저장은 막는다(글은 칸에 그대로)
    fireEvent.blur(box);
    expect(
      await within(drawer).findByText(
        "저장 안 됨 — A4 에는 4줄까지입니다. 줄여 주세요",
      ),
    ).toBeInTheDocument();
    fireEvent.keyDown(box, { key: "Escape" });
    // 넘는 글의 닫기 거절은 글을 잃는다는 것을 분명히(4S1 · 리드 문구)
    expect(
      await within(drawer).findByText(
        "A4 에는 4줄까지만 저장됩니다. 한 번 더 닫으면 이 글은 저장되지 않습니다.",
      ),
    ).toBeInTheDocument();
    expect(dialogOf("김도현")).not.toBeNull();
    expect(saveNote).not.toHaveBeenCalled();
    expect(box).toHaveValue(six);
    // 줄이면 저장한다
    fireEvent.change(box, { target: { value: "가\n나\n다\n라" } });
    expect(hint()).toHaveTextContent("A4 에는 4줄까지 · 지금 4줄");
    fireEvent.blur(box);
    await waitFor(() => expect(saveNote).toHaveBeenCalledTimes(1));
  });

  it("바뀜 없는 붙여 넣기 뒤에 손으로 치는 다섯째 줄은 막힌다(4S3)", async () => {
    const local = createLocalTeacherSource();
    const { box } = await openDrawer(local);
    const four = "가\n나\n다\n라";
    fireEvent.change(box, { target: { value: four } });
    // change 가 오지 않는 붙여 넣기(빈 클립보드 · 상한 · 같은 글)
    fireEvent.paste(box);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    fireEvent.change(box, { target: { value: `${four}\n마` } });
    expect(box).toHaveValue(four);
    // 진짜 붙여 넣기(같은 틀의 change)는 여전히 받는다
    fireEvent.paste(box);
    fireEvent.change(box, { target: { value: `${four}\n마` } });
    expect(box).toHaveValue(`${four}\n마`);
  });

  it("저장하는 사이 더 쓴 글은 응답의 글로 덮지 않는다(9차 F17)", async () => {
    const local = createLocalTeacherSource();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const saveNote = vi.fn(
      async (...args: Parameters<typeof local.saveNote>) => {
        await gate;
        return local.saveNote(...args);
      },
    );
    const { box } = await openDrawer({ ...local, saveNote });
    fireEvent.change(box, { target: { value: "가\n" } });
    fireEvent.blur(box);
    fireEvent.change(box, { target: { value: "가\n나" } });
    release();
    await waitFor(() => expect(saveNote).toHaveBeenCalledTimes(1));
    await act(async () => {
      await saveNote.mock.results[0]!.value;
    });
    expect(box).toHaveValue("가\n나");
  });

  it("A4 지면 — 셈 전에 저장된 넷 줄 넘는 글도 넷째 줄에서 끊는 조판(줄 수 제한 클래스)", async () => {
    const source = createLocalTeacherSource();
    const report = await source.report(demoStudentId("김도현"), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const { container } = render(
      <ReportPaper
        report={report}
        sets={await source.previewSets()}
        className="중2 화목반"
        note={"가\n나\n다\n라\n마\n바"}
        printedOn="2026-12-10"
      />,
    );
    // jsdom 은 조판을 못 한다 — 글은 그대로 싣고, 끊기는 CSS(`-webkit-line-clamp: 4` · 단위 시험이 CSS 를 읽어 지킨다)
    expect(
      container.querySelector("section[class*='anote'] p"),
    ).toHaveTextContent("가 나 다 라 마 바", { normalizeWhitespace: true });
  });

  it("칸에 쓰고 Esc — 닫기 전에 한 번 저장하고 닫는다(2B1)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(local.saveNote);
    const { box } = await openDrawer({ ...local, saveNote });
    box.focus();
    fireEvent.change(box, { target: { value: "꾸준합니다." } });
    fireEvent.keyDown(box, { key: "Escape" });
    await waitFor(() => expect(dialogOf("김도현")).toBeNull());
    expect(saveNote).toHaveBeenCalledTimes(1);
    expect(saveNote.mock.calls[0]![1]).toEqual({
      ...NOV,
      note: "꾸준합니다.",
      revision: 0,
    });
    const report = await local.report(demoStudentId("김도현"), NOV);
    expect(report.note?.text).toBe("꾸준합니다.");
  });

  it("칸을 떠나 저장하는 중에 «닫기» — 요청은 한 번, 저장이 끝나면 닫힌다 · 같은 글로 다시 떠나도 다시 보내지 않는다(2B1 · V11)", async () => {
    const local = createLocalTeacherSource();
    let release: (() => void) | null = null;
    const saveNote = vi.fn(
      async (...args: Parameters<typeof local.saveNote>) => {
        if (saveNote.mock.calls.length === 2)
          await new Promise<void>((r) => {
            release = r;
          });
        return local.saveNote(...args);
      },
    );
    const { drawer, box } = await openDrawer({ ...local, saveNote });
    fireEvent.change(box, { target: { value: "하나" } });
    fireEvent.blur(box);
    await within(drawer).findByText("저장함");
    fireEvent.blur(box);
    expect(saveNote).toHaveBeenCalledTimes(1);

    fireEvent.change(box, { target: { value: "하나 둘" } });
    fireEvent.blur(box);
    await waitFor(() => expect(release).not.toBeNull());
    fireEvent.click(within(drawer).getByRole("button", { name: "닫기" }));
    expect(saveNote).toHaveBeenCalledTimes(2);
    expect(dialogOf("김도현")).not.toBeNull();
    await act(async () => release!());
    await waitFor(() => expect(dialogOf("김도현")).toBeNull());
    expect(saveNote).toHaveBeenCalledTimes(2);
    // 둘째 저장은 첫 저장이 돌려준 판 번호로(안 받으면 409 — V28)
    expect(saveNote.mock.calls[1]![1]).toMatchObject({ revision: 1 });
    const report = await local.report(demoStudentId("김도현"), NOV);
    expect(report.note).toMatchObject({ text: "하나 둘", revision: 2 });
  });

  it("저장이 실패하면 닫지 않고 실패 줄(503) — 같은 글로 한 번 더 닫으면 저장하지 않고 닫는다 · 반 전체 A4 는 화면의 글을 쓴다(2B1 · V9 · V16)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(async () => {
      throw new PracticeRequestError("표가 없습니다", 503, "UNAVAILABLE");
    });
    const { drawer, box } = await openDrawer({ ...local, saveNote });
    box.focus();
    fireEvent.change(box, { target: { value: "화면에만 있는 글" } });
    fireEvent.keyDown(box, { key: "Escape" });
    expect(
      await within(drawer).findByText(
        "저장 안 됨 — 아직 저장할 수 없습니다. 인쇄에는 나갑니다 — 한 번 더 닫으면 저장하지 않고 닫습니다",
      ),
    ).toHaveAttribute("role", "alert");
    expect(dialogOf("김도현")).not.toBeNull();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(dialogOf("김도현")).toBeNull());
    expect(saveNote).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "반별 리포트" }));
    const dialog = await screen.findByRole("dialog", { name: "반별 리포트" });
    await waitFor(() => expect(dialog).toHaveTextContent("한마디 있음 1명"));
    expect(
      within(dialog)
        .getAllByText("한마디 있음")
        .map((e) => e.parentElement!.textContent),
    ).toEqual([expect.stringContaining("김도현")]);
  });

  it("409 — 칸의 내 글은 그대로 · 먼저 저장된 글을 보이고 고를 때까지 저절로 덮지 않는다 · «내 글로 저장»(2S3 · V8)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(local.saveNote);
    const { drawer, box } = await openDrawer({ ...local, saveNote });
    // 옆 창이 리포트를 읽은 뒤 다른 사람이 먼저 저장
    await local.saveNote(demoStudentId("김도현"), {
      ...NOV,
      note: "다른 선생님 글",
      revision: 0,
    });
    fireEvent.change(box, { target: { value: "내 글" } });
    fireEvent.blur(box);
    expect(
      await within(drawer).findByText(
        "저장 안 됨 — 다른 사람이 먼저 고쳤습니다. 칸에는 내 글이 그대로 있습니다",
      ),
    ).toBeInTheDocument();
    expect(box).toHaveValue("내 글");
    const theirs = within(drawer).getByRole("group", {
      name: "먼저 저장된 한마디",
    });
    expect(theirs).toHaveTextContent("다른 선생님 글");
    fireEvent.blur(box);
    expect(saveNote).toHaveBeenCalledTimes(1);

    fireEvent.click(
      within(theirs).getByRole("button", { name: "내 글로 저장" }),
    );
    await within(drawer).findByText("저장함");
    expect(saveNote).toHaveBeenCalledTimes(2);
    expect(saveNote.mock.calls[1]![1]).toMatchObject({
      note: "내 글",
      revision: 1,
    });
    expect(
      within(drawer).queryByRole("group", { name: "먼저 저장된 한마디" }),
    ).toBeNull();
    expect((await local.report(demoStudentId("김도현"), NOV)).note?.text).toBe(
      "내 글",
    );
  });

  it("409 — «먼저 저장된 글로 바꾸기»면 칸이 그 글 · 닫을 때 보낼 것이 없다(2S3)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(local.saveNote);
    const { drawer, box } = await openDrawer({ ...local, saveNote });
    await local.saveNote(demoStudentId("김도현"), {
      ...NOV,
      note: "다른 선생님 글",
      revision: 0,
    });
    fireEvent.change(box, { target: { value: "내 글" } });
    fireEvent.blur(box);
    const theirs = await within(drawer).findByRole("group", {
      name: "먼저 저장된 한마디",
    });
    fireEvent.click(
      within(theirs).getByRole("button", { name: "먼저 저장된 글로 바꾸기" }),
    );
    expect(box).toHaveValue("다른 선생님 글");
    expect(within(drawer).queryByRole("alert")).toBeNull();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(dialogOf("김도현")).toBeNull());
    expect(saveNote).toHaveBeenCalledTimes(1);
  });

  it("옆 창 재생 — 학생이 들은 뒤 고쳐진 문장은 틀지 않는다 · 같으면 튼다(S2 · 2S4 · V12)", async () => {
    const local = createLocalTeacherSource();
    const report = await local.report(demoStudentId("김도현"), NOV);
    const first = report.replayed[0]!;
    expect(first.en).not.toBeNull();
    const play = HTMLMediaElement.prototype.play as unknown as ReturnType<
      typeof vi.fn
    >;
    const run = async (changed: boolean) => {
      play.mockClear();
      const source = {
        ...local,
        body: async (
          ...args: Parameters<typeof local.body>
        ): ReturnType<typeof local.body> => {
          const x = await local.body(...args);
          return {
            ...x,
            audioUrl: () => "/a.mp3",
            items: x.items.map((i) =>
              !changed || i.itemId !== first.itemId
                ? i
                : {
                    ...i,
                    sentences: i.sentences.map((st) =>
                      st.index === first.sentence
                        ? { ...st, en: `${st.en} (고침)` }
                        : st,
                    ),
                  },
            ),
          };
        },
      };
      const { drawer } = await openDrawer(source);
      await waitFor(() =>
        expect(
          within(drawer).getAllByRole("button", { name: "재생" }).length,
        ).toBeGreaterThan(0),
      );
      fireEvent.click(
        within(drawer).getAllByRole("button", { name: "재생" })[0]!,
      );
      return drawer;
    };
    const drawer = await run(true);
    expect(
      await within(drawer).findByText(
        "이 문장은 학생이 들은 뒤 고쳐져 지금 음원과 맞지 않습니다.",
      ),
    ).toBeInTheDocument();
    expect(play).not.toHaveBeenCalled();
    cleanup();
    const plain = await run(false);
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    expect(within(plain).queryByText(/고쳐져 지금 음원과/)).toBeNull();
  });

  it("작은 창 «다시 해서» — 마지막 평균이 합격선과 같으면 합격(V17)", () => {
    const record: DayRecord = {
      homeworkId: "h",
      studentId: "s",
      date: "2026-11-24",
      mark: "done",
      lateOn: null,
      setId: null,
      items: [
        {
          itemId: "i",
          setId: "x",
          number: 3,
          type: "purpose",
          done: true,
          firstChoice: 2,
          laterChoices: [1],
          correct: false,
          answer: 1,
          replays: 1,
          earlier: null,
        },
      ],
      dictation: {
        wrong: 1,
        form: "basic",
        firstScore: 60,
        firstPassed: false,
        lastScore: 70,
      },
    };
    const { container } = render(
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
      />,
    );
    expect(container).toHaveTextContent(
      "첫 점수 평균 60점 미달 → 다시 해서 평균 70점 합격",
    );
  });

  it("받아쓰기 없는 숙제의 합격선은 점선이 아니다 · 옆 창 막대에 오늘(셈 전)은 없다(V26 · V27)", async () => {
    const local = createLocalTeacherSource();
    const report = await local.report(demoStudentId("서예준"), NOV);
    expect(report.homeworks).toHaveLength(2);
    const [a, b] = report.homeworks as [
      StudentReport["homeworks"][number],
      StudentReport["homeworks"][number],
    ];
    const mixed: StudentReport = {
      ...report,
      homeworks: [
        { ...a, dictationScope: "wrongOnly", passMark: 70 },
        { ...b, dictationScope: "none", passMark: 95 },
      ],
    };
    expect(passMarks(mixed)).toEqual([70]);
    const { container } = render(
      <ReportPaper
        report={mixed}
        sets={[]}
        className="중2 화목반"
        note=""
        printedOn="2026-12-10"
      />,
    );
    expect(
      [...container.querySelectorAll("[data-pass-mark]")].map((e) =>
        e.getAttribute("data-pass-mark"),
      ),
    ).toEqual(["70"]);
    cleanup();

    // 오늘 받아쓴 날 — 셈 전(counted false)이라 막대에 없다
    const today = "2026-12-10";
    const withToday = {
      ...local,
      report: async (
        ...args: Parameters<typeof local.report>
      ): Promise<StudentReport> => {
        const r = await local.report(...args);
        const last = r.days.at(-1)!;
        return {
          ...r,
          days: [
            ...r.days,
            {
              ...last,
              date: today,
              counted: false,
              dictationScore: 40,
              pass: "fail" as never,
            },
          ],
        };
      },
    };
    const { drawer } = await openDrawer(withToday);
    const bars = await within(drawer).findByLabelText("받아쓰기 점수 막대");
    expect(bars.querySelectorAll(`[data-dict-day="${today}"]`)).toHaveLength(0);
    expect(bars.querySelectorAll("[data-dict-day]").length).toBeGreaterThan(0);
  });

  it("응답을 잃은 출제하기 — 목록을 다시 읽어 앞 요청이 들어갔으면 «이미 출제됐습니다»(2S1)", async () => {
    const local = createLocalTeacherSource();
    const source = {
      ...local,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        await local.createHomework(...args);
        throw new TypeError("Failed to fetch");
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await fillNewHomework();
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(await screen.findByText(/^이미 출제됐습니다/)).toHaveTextContent(
      /^이미 출제됐습니다 — 앞서 보낸 요청이 들어가 있었습니다\. 학생 \d+명 · \d+문항 차례\.$/,
    );
    await screen.findByRole("heading", { name: "출제한 과제 4개" });
  });

  it("결과 모르는 실패(5xx)인데 들어가지 않았으면 실패 글 그대로 · 목록 그대로(2S1)", async () => {
    const local = createLocalTeacherSource();
    const homeworks = vi.fn(local.homeworks);
    const source = {
      ...local,
      homeworks,
      createHomework: async () => {
        throw new PracticeRequestError(
          "게이트웨이가 응답하지 않았습니다",
          502,
          "BAD_GATEWAY",
        );
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await fillNewHomework();
    const before = homeworks.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(
      await screen.findByText("게이트웨이가 응답하지 않았습니다"),
    ).toBeInTheDocument();
    expect(homeworks.mock.calls.length).toBe(before + 1);
    expect(screen.queryByText(/이미 출제됐습니다/)).toBeNull();
    expect(screen.getByRole("button", { name: "출제하기" })).toBeEnabled();
  });

  it("400 같은 «결과를 아는» 실패는 목록을 다시 읽지 않는다(2S1)", async () => {
    const local = createLocalTeacherSource();
    const homeworks = vi.fn(local.homeworks);
    const source = {
      ...local,
      homeworks,
      createHomework: async () => {
        throw new PracticeRequestError("요청을 확인해 주세요.", 400, "INVALID");
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await fillNewHomework();
    const before = homeworks.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(
      await screen.findByText("요청을 확인해 주세요."),
    ).toBeInTheDocument();
    expect(homeworks.mock.calls.length).toBe(before);
  });

  it("다시 읽은 목록에서 «이미 있던 같은 숙제» · «설정이 다른 숙제 출제»는 앞 요청으로 치지 않는다(2S1)", async () => {
    const local = createLocalTeacherSource();
    let mode: "ok" | "lost" | "other" = "ok";
    const source = {
      ...local,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        if (mode === "ok") return local.createHomework(...args);
        if (mode === "other") {
          // 그사이 같은 대상에 설정이 다른 숙제가 생겼다(다른 창 · 다른 사람)
          const [input] = args;
          await local.createHomework({
            ...input,
            requestId: demoUuid("other-request"),
            settings: { ...input.settings, weekdays: [2] },
          });
        }
        throw new TypeError("Failed to fetch");
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await fillNewHomework();
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(await screen.findByText(/^과제를 출제했습니다/)).toBeInTheDocument();
    await screen.findByRole("heading", { name: "출제한 과제 4개" });

    // 같은 내용을 다시 — 이번엔 들어가지 않고 응답만 잃음. 이미 있던 같은 숙제(아는 id)는 앞 요청이 아니다
    mode = "lost";
    await fillNewHomework();
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(
      await screen.findByText(
        "요청을 처리하지 못했습니다. 다시 시도해 주세요.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^이미 출제됐습니다/)).toBeNull();

    // 그사이 설정이 다른 숙제 출제가 생겼어도 앞 요청이 아니다
    mode = "other";
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "출제하기" })).toBeEnabled(),
    );
    expect(
      screen.getByText("요청을 처리하지 못했습니다. 다시 시도해 주세요."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^이미 출제됐습니다/)).toBeNull();
  });

  it("409 IDEMPOTENCY_CONFLICT — 앞 요청이 지금 설정 그대로 들어갔으면 «이미 출제됐습니다»", async () => {
    const local = createLocalTeacherSource();
    const homeworks = vi.fn(local.homeworks);
    const source = {
      ...local,
      homeworks,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        await local.createHomework(...args);
        throw new PracticeRequestError(
          "같은 요청으로 다른 내용의 과제가 이미 만들어졌습니다.",
          409,
          "IDEMPOTENCY_CONFLICT",
        );
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await fillNewHomework();
    const before = homeworks.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(await screen.findByText(/^이미 출제됐습니다/)).toBeInTheDocument();
    expect(homeworks.mock.calls.length).toBeGreaterThan(before);
    await screen.findByRole("heading", { name: "출제한 과제 4개" });
  });

  it("409 IDEMPOTENCY_CONFLICT — 앞 요청이 다른 설정으로 들어갔으면 알리고, 다시 누르면 새 열쇠로 지금 설정을 건다", async () => {
    const local = createLocalTeacherSource();
    const keys: string[] = [];
    const source = {
      ...local,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        const [input] = args;
        keys.push(input.requestId);
        if (keys.length === 1) {
          // 같은 열쇠로 다른 설정(화요일)이 먼저 들어가 있었다
          await local.createHomework({
            ...input,
            settings: { ...input.settings, weekdays: [2] },
          });
          return local.createHomework(...args);
        }
        return local.createHomework(...args);
      },
    };
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    await fillNewHomework();
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(
      await screen.findByText(
        "앞서 보낸 요청이 다른 설정으로 출제됐습니다. 과제 목록을 확인하세요. 이 설정으로도 출제하려면 «이 설정으로 다시 출제»를 누르세요.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^이미 출제됐습니다/)).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "이 설정으로 다시 출제" }),
    );
    expect(await screen.findByText(/^과제를 출제했습니다/)).toBeInTheDocument();
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
    await screen.findByRole("heading", { name: "출제한 과제 5개" });
  });

  it("시연 원천도 서버처럼 — 같은 열쇠 · 같은 내용은 처음 것, 다른 내용은 409 IDEMPOTENCY_CONFLICT", async () => {
    const source = createLocalTeacherSource();
    const [klass] = await source.classes();
    const input = {
      requestId: demoUuid("idem-test"),
      classIds: [klass!.id],
      studentIds: [],
      settings: (await source.homeworks())[0]!.settings,
    };
    const today = source.today();
    const settings = { ...input.settings, startDate: today, endDate: today };
    const first = await source.createHomework({ ...input, settings });
    expect(await source.createHomework({ ...input, settings })).toEqual(first);
    await expect(
      source.createHomework({
        ...input,
        settings: { ...settings, itemsPerDay: settings.itemsPerDay + 1 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "IDEMPOTENCY_CONFLICT" });
  });

  /** 숙제 출제 — 중2 화목반 · 월요일(나머지는 기본값) */
  async function fillNewHomework() {
    fireEvent.click(screen.getByRole("button", { name: "과제 출제" }));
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
      within(group("과제 요일")).getByRole("button", { name: "월" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "출제하기" })).toBeEnabled(),
    );
  }

  it("한 장 예산 — 숙제 하나 · 날 줄 둘이면 줄이지 않고, 숙제 둘 · 가득 찬 달이면 문장 → 회차 → 유형 차례로 줄인다(2F1)", () => {
    const single = paperBudget({
      calRows: 2,
      calLabels: 0,
      rounds: 6,
      types: 8,
      exams: 2,
      sentences: 4,
    });
    expect(single).toMatchObject({ rounds: 6, types: 12, sentences: 4 });
    expect(single.exams).toBe(Number.POSITIVE_INFINITY);
    // 큰 반 · 지난달(11월) 숙제 둘 — 날 줄 넷 + 숙제 머리 둘
    const full = paperBudget({
      calRows: 4,
      calLabels: 2,
      rounds: 6,
      types: 8,
      exams: 2,
      sentences: 4,
    });
    expect(full).toMatchObject({ rounds: 3, types: 6, sentences: 2 });
    expect(full.height).toBeLessThanOrEqual(PAPER_PX.inner);
    // 실전 넷이면 실전 글을 셋으로(앞은 «그 앞 N번»)
    expect(
      paperBudget({
        calRows: 4,
        calLabels: 2,
        rounds: 6,
        types: 8,
        exams: 4,
        sentences: 4,
      }),
    ).toMatchObject({ rounds: 3, types: 6, exams: 3, sentences: 2 });
    // 기본 장면 서예준(숙제 둘 · 날 줄 둘) — 유형 칸이 더 높아 회차를 줄여도 소용없다 → 되돌려 문장만 줄인다
    const two = paperBudget({
      calRows: 2,
      calLabels: 2,
      rounds: 6,
      types: 10,
      exams: 2,
      sentences: 4,
    });
    expect(two).toMatchObject({ rounds: 6, types: 12, sentences: 2 });
    expect(two.height).toBeLessThanOrEqual(PAPER_PX.inner);
    // 유형 열둘 · 실전 여덟 — 숙제 하나라도 넘치면 줄인다
    const many = paperBudget({
      calRows: 2,
      calLabels: 0,
      rounds: 6,
      types: 12,
      exams: 8,
      sentences: 4,
    });
    expect(many.height).toBeLessThanOrEqual(PAPER_PX.inner);
    expect(many.exams).toBeLessThan(8);
  });

  it("한 장 예산이 지면에 걸린다 — 큰 반 강다온(지난달 · 숙제 둘): 회차 셋 · 유형 여섯 · 문장 둘(2F1)", async () => {
    const source = createLocalTeacherSource({ scene: "big" });
    const report = await source.report(demoStudentId("강다온"), NOV);
    const { container } = render(
      <ReportPaper
        report={report}
        sets={[]}
        className="고1 매일반"
        note=""
        printedOn="2026-12-10"
      />,
    );
    const article = container.querySelector("article")!;
    expect(article.dataset.budget).toMatch(/^3\/6\/.+\/2$/);
    const roundBody = [
      ...container.querySelectorAll("table[class*='art'] tbody tr"),
    ];
    expect(roundBody).toHaveLength(3 + 1);
    expect(roundBody[0]).toHaveTextContent(/^그 앞 \d+회차/);
    const typeRows = container.querySelectorAll("div[class*='aty'] > div");
    expect(typeRows).toHaveLength(5);
    expect(container).toHaveTextContent(/그 밖 \d+유형 — 옆 창에서 봅니다/);
    expect(
      container.querySelectorAll("div[class*='asent'] > div"),
    ).toHaveLength(2);
  });
});

describe("3차 검토 — 숙제 다섯 줄 · 시험 빈칸(3S1 · 3S4)", () => {
  const NOV = { from: "2026-11-01", to: "2026-11-30" };
  const row = (homeworkId: string, label: string | null) => ({
    homeworkId,
    label,
  });

  it("«숙제한 날» 줄은 넷까지 — 숙제째 뒤부터 담고 앞 숙제는 «외 N건»(3S1)", () => {
    const five = ["a", "b", "c", "d", "e"].map((id) => row(id, id));
    expect(paperCalRows(five)).toEqual({ shown: five.slice(1), more: 1 });
    // 숙제 하나가 두 줄(24칸 넘음)이면 그 숙제째 — 반쪽만 싣지 않는다
    const split = [
      row("a", "a"),
      row("b", "b"),
      row("b", null),
      row("c", "c"),
      row("c", null),
    ];
    expect(paperCalRows(split)).toEqual({ shown: split.slice(1), more: 1 });
    expect(paperCalRows(split.slice(0, 3))).toEqual({
      shown: split.slice(0, 3),
      more: 0,
    });
  });

  it("숙제 다섯이 저마다 머리 줄을 달아도 한 장에 든다 — 예산을 다 쓰면 날 줄을 더 접는다(3S1)", () => {
    const counts = { rounds: 6, types: 12, exams: 4, sentences: 4 };
    // 접지 않으면 넘친다(검토의 숫자 — 1087)
    expect(
      paperBudget({ calRows: 5, calLabels: 5, ...counts }).height,
    ).toBeGreaterThan(PAPER_PX.inner);
    const five = ["a", "b", "c", "d", "e"].map((id) => row(id, id));
    const fit = paperFit(five, counts);
    expect(fit.caps.height).toBeLessThanOrEqual(PAPER_PX.inner);
    expect(fit.calFold.shown.length).toBeLessThanOrEqual(4);
    expect(fit.calFold.shown.length + fit.calFold.more).toBe(5);
    // 날 줄 둘 · 숙제 하나는 그대로
    const one = paperFit([row("a", null), row("a", null)], counts);
    expect(one.calFold).toEqual({
      shown: [row("a", null), row("a", null)],
      more: 0,
    });
  });

  it("지면 — 숙제 다섯인 장은 «외 N건» 한 줄 · 날 줄 넷 이하(3S1)", async () => {
    const source = createLocalTeacherSource({ scene: "big" });
    const base = await source.report(demoStudentId("강다온"), NOV);
    const extra = [1, 2, 3].map((k) => ({
      ...base.homeworks[0]!,
      homeworkId: `${base.homeworks[0]!.homeworkId}-${k}`,
    }));
    const report: StudentReport = {
      ...base,
      homeworks: [...extra, ...base.homeworks],
      days: [
        ...extra.flatMap((h) =>
          base.days
            .filter((d) => d.homeworkId === base.homeworks[0]!.homeworkId)
            .slice(0, 10)
            .map((d) => ({ ...d, homeworkId: h.homeworkId })),
        ),
        ...base.days,
      ],
    };
    expect(calendarRows(report).length).toBeGreaterThanOrEqual(5);
    const { container } = render(
      <ReportPaper
        report={report}
        sets={[]}
        className="고1 매일반"
        note=""
        printedOn="2026-12-10"
      />,
    );
    const shown = container.querySelectorAll("[data-cal-row]").length;
    expect(shown).toBeLessThanOrEqual(4);
    const more = container.querySelector("[data-cal-more]")!;
    expect(more).toHaveTextContent(/^외 \d+건 — 앞 과제의 날은 검사표에서$/);
  });

  it("머리 줄 어림 — 짧으면 한 줄 · 설정이 다른 숙제 넷이면 두 줄 · 더 길면 셋(4S2)", () => {
    const meta = (hw: string, cls = "고1 매일반") => [
      { label: "학생", value: "나윤슬" },
      { label: "반", value: cls },
      { label: "기간", value: "2026년 11월" },
      { label: "과제", value: hw },
    ];
    expect(paperMetaLines(meta("21번 · 월 ~ 금 하루 5문항"))).toBe(1);
    // shots 실측 2줄(나윤슬 — 큰 반 숙제 넷)
    expect(
      paperMetaLines(
        meta(
          "57번 · 월 ~ 일 하루 3문항 / 월 · 수 · 금 하루 4문항 / 화 · 목 하루 5문항 / 토 · 일 하루 2문항",
        ),
      ),
    ).toBe(2);
    expect(
      paperMetaLines(
        meta(
          "88번 · 월 ~ 일 하루 3문항 / 월 · 수 · 금 하루 4문항 / 화 · 목 하루 5문항 / 토 · 일 하루 2문항 / 월 · 화 · 수 하루 6문항 / 목 · 금 하루 1문항",
          "고1 매일반 · 주말 듣기 특강 심화반",
        ),
      ),
    ).toBeGreaterThanOrEqual(3);
  });

  it("예산은 머리 줄 · «외 N건» 줄의 높이를 센다(4S2 · 4차 변이 U4)", () => {
    const small = {
      calRows: 2,
      calLabels: 0,
      rounds: 1,
      types: 1,
      exams: 0,
      sentences: 1,
    };
    const one = paperBudget(small).height;
    expect(paperBudget({ ...small, calMore: true }).height - one).toBeCloseTo(
      PAPER_PX.calLabel,
      0,
    );
    expect(paperBudget({ ...small, metaLines: 3 }).height - one).toBeCloseTo(
      2 * PAPER_PX.metaLine,
      0,
    );
    // 머리가 세 줄이면 예산 끝자락의 장(숙제 넷이 저마다 머리 줄)은 날 줄까지 더 접어 한 장에 든다
    const rows = ["a", "b", "c", "d"].map((id) => row(id, id));
    const counts = { rounds: 6, types: 12, exams: 4, sentences: 4 };
    const flat = paperFit(rows, counts);
    const tall = paperFit(rows, { ...counts, metaLines: 3 });
    expect(flat.calFold.more).toBe(0);
    expect(tall.caps.height).toBeLessThanOrEqual(PAPER_PX.inner);
    expect(tall.calFold.shown.length).toBeLessThan(flat.calFold.shown.length);
  });

  it("지면 — 숙제 넷(설정이 다 다름)인 나윤슬: 머리 두 줄을 예산에 넣는다 · 합격선 셋이면 숫자 칸 밑줄은 한 줄(4S2)", async () => {
    const source = createLocalTeacherSource({ scene: "big" });
    const report = await source.report(demoStudentId("나윤슬"), NOV);
    expect(report.homeworks).toHaveLength(4);
    const { container } = render(
      <ReportPaper
        report={report}
        sets={[]}
        className="고1 매일반"
        note=""
        printedOn="2026-12-10"
      />,
    );
    const article = container.querySelector("article")!;
    expect(article.dataset.metaLines).toBe("2");
    expect(container.querySelector("[data-cal-more]")).toHaveTextContent(
      "외 1건 — 앞 과제의 날은 검사표에서",
    );
    expect(container).toHaveTextContent("날마다 첫 번 점수");
    expect(container).not.toHaveTextContent(/날마다 첫 번 점수 · 합격선/);
    const fit = paperFit(calendarRows(report), {
      metaLines: 2,
      rounds: 6,
      types: 12,
      exams: report.exams.length,
      sentences: Math.min(report.replayed.length, 4),
    });
    expect(fit.caps.height).toBeLessThanOrEqual(PAPER_PX.inner);
  });

  it("실전 다섯에 예산 셋이면 «그 앞 3번» · 뒤 둘(3S4 T8)", () => {
    const five = [1, 2, 3, 4, 5];
    expect(paperExams(five, 3)).toEqual({ earlier: 3, shown: [4, 5] });
    expect(paperExams(five, 5)).toEqual({ earlier: 0, shown: five });
  });

  async function openNew(
    source: Parameters<typeof PracticeTeacher>[0]["source"],
  ) {
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("button", { name: "과제 출제" }));
    fireEvent.click(screen.getByRole("button", { name: "대상 고르기" }));
    const picker = await screen.findByRole("dialog", { name: "대상 고르기" });
    fireEvent.click(
      within(picker).getByRole("button", { name: /^중2 화목반/ }),
    );
    fireEvent.click(within(picker).getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "대상 고르기" })).toBeNull(),
    );
    fireEvent.click(screen.getByRole("button", { name: "월" }));
  }

  it("500 은 «결과 모름» — 목록을 다시 읽어 들어갔으면 «이미 출제됐습니다»(3S4 T4)", async () => {
    const local = createLocalTeacherSource();
    const source = {
      ...local,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        await local.createHomework(...args);
        throw new PracticeRequestError("서버 오류", 500, "INTERNAL");
      },
    };
    await openNew(source);
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(await screen.findByText(/^이미 출제됐습니다/)).toBeInTheDocument();
  });

  it("다시 읽은 목록의 같은 설정 · 다른 학생 숙제는 앞 요청이 아니다(3S4 T3)", async () => {
    const local = createLocalTeacherSource();
    const classes = await local.classes();
    const source = {
      ...local,
      createHomework: async (
        ...args: Parameters<typeof local.createHomework>
      ) => {
        const [input] = args;
        const other = classes.find((c) => !input.classIds?.includes(c.id))!;
        await local.createHomework({
          ...input,
          requestId: demoUuid("other-class"),
          classIds: [other.id],
          studentIds: [],
        });
        throw new TypeError("Failed to fetch");
      },
    };
    await openNew(source);
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    expect(
      await screen.findByText(
        "요청을 처리하지 못했습니다. 다시 시도해 주세요.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^이미 출제됐습니다/)).toBeNull();
  });

  it("닫기가 저장 실패로 한 번 거절된 뒤 글을 고치면, 다음 닫기는 다시 저장한다(3S4 T1)", async () => {
    const local = createLocalTeacherSource();
    const saveNote = vi.fn(async () => {
      throw new PracticeRequestError("잠시 쓸 수 없습니다", 503, "UNAVAILABLE");
    });
    render(<PracticeTeacher source={{ ...local, saveNote }} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("tab", { name: "검사표" }));
    fireEvent.click(await screen.findByRole("button", { name: "김도현" }));
    const drawer = await screen.findByRole("dialog", { name: "김도현 리포트" });
    const box = within(drawer).getByRole("textbox", {
      name: "A4 에 넣을 한마디",
    });
    await waitFor(() => expect(box).toBeEnabled());
    fireEvent.change(box, { target: { value: "첫 글" } });
    fireEvent.keyDown(box, { key: "Escape" });
    await within(drawer).findByText(/한 번 더 닫으면 저장하지 않고 닫습니다/);
    expect(saveNote).toHaveBeenCalledTimes(1);
    fireEvent.change(box, { target: { value: "고친 글" } });
    fireEvent.keyDown(box, { key: "Escape" });
    await waitFor(() => expect(saveNote).toHaveBeenCalledTimes(2));
    expect(
      screen.getByRole("dialog", { name: "김도현 리포트" }),
    ).toBeInTheDocument();
  });
});
