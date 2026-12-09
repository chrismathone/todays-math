import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import ScanRecordsApp from "@/components/concept-blank/records/ScanRecordsApp";
import type { ScanRecordsSource } from "@/components/concept-blank/records/recordsSource";
import {
  scanSource,
  type ScanSource,
} from "@/components/concept-blank/scan/api";
import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import type {
  ScanRecordRow,
  ScanRecordSummary,
} from "@/contracts/conceptBlankScanRecords.contract";

const STUDENT = "00000000-0000-4000-8000-000000000003";
const SHEET = "00000000-0000-4000-8000-000000000002";
const CLASS = "00000000-0000-4000-8000-0000000000c1";
const SUB = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** 2026-12-04 12:00 KST */
const NOW = Date.parse("2026-12-04T03:00:00Z");

const row = (n: number, over: Partial<ScanRecordRow> = {}): ScanRecordRow => ({
  submissionId: SUB(n),
  printedSheetId: SHEET,
  sheetTitle: `지면 ${n}`,
  student: { id: STUDENT, name: "학생", className: "중1 A" },
  submittedAt: "2026-12-03T23:30:00.000Z", // KST 12.4
  gradedAt: "2026-12-04T00:00:00.000Z",
  state: "graded",
  published: true,
  pages: { total: 2, saved: 2, viewable: 2 },
  verdicts: { correct: 3, partial: 1, incorrect: 0, review: 1, ungraded: 0 },
  ...over,
});

const view = (id: string): ScanSubmissionView => ({
  id,
  printedSheetId: SHEET,
  student: { id: STUDENT, name: "학생", className: "중1 A" },
  role: "teacher",
  state: "graded",
  revision: 3,
  job: null,
  lastError: null,
  snapshot: {
    version: 1,
    sheetCode: null,
    pageCount: 1,
    pages: [
      {
        number: 1,
        form: "term",
        questions: [{ id: "q1", number: 1, prompt: "뜻을 쓰시오." }],
        slots: [{ id: "s1", questionId: "q1", kind: "answer", label: "답" }],
      },
    ],
  },
  photos: [],
  readings: [],
  corrections: [],
  grades: [
    {
      id: "00000000-0000-4000-8000-0000000000a1",
      targetId: "t1",
      page: 1,
      questionId: "q1",
      slotIds: ["s1"],
      unit: "문항",
      label: "correct",
      reason: "뜻을 바르게 썼습니다.",
      directlyEntered: false,
      origin: "model",
      modelRowMissing: false,
      manualReview: false,
      sequence: 1,
      at: "2026-12-04T00:00:00.000Z",
    },
  ],
});

const summaryOf = (record: ScanRecordRow): ScanRecordSummary => ({
  record,
  targets: [
    {
      targetId: "t1",
      page: 1,
      questionNumber: 1,
      prompt: "합동의 뜻을 쓰시오.",
      unit: "문항",
      slotNumbers: [1],
      label: "correct",
      origin: "model",
      directlyEntered: false,
      gradedAt: "2026-12-04T00:00:00.000Z",
      reviewCauses: [],
    },
    {
      targetId: "t2",
      page: 2,
      questionNumber: 3,
      prompt: "대응변의 성질을 쓰시오.",
      unit: "문항",
      slotNumbers: [4, 5],
      label: "review",
      origin: "rule",
      directlyEntered: true,
      gradedAt: "2026-12-04T00:00:00.000Z",
      reviewCauses: [
        {
          code: "read-uncertain",
          slot: { number: 4, label: "답" },
          marks: ["faint", "erased"],
        },
        {
          code: "marked-unsure",
          slot: { number: 5, label: "까닭" },
          marks: [],
        },
      ],
    },
    // 한 문항의 빈칸 둘 — 학생 답이 없으니 «빈칸 1» · «빈칸 2»로 가른다.
    {
      targetId: "t3",
      page: 2,
      questionNumber: 4,
      prompt: "합동인 두 도형에서 □는 서로 같다.",
      unit: "빈칸",
      slotNumbers: [6],
      label: "review",
      origin: "teacher",
      directlyEntered: false,
      gradedAt: "2026-12-05T01:00:00.000Z",
      reviewCauses: [{ code: "teacher", slot: null, marks: [] }],
    },
    {
      targetId: "t4",
      page: 2,
      questionNumber: 4,
      prompt: "합동인 두 도형에서 □는 서로 같다.",
      unit: "빈칸",
      slotNumbers: [7],
      label: "incorrect",
      origin: "model",
      directlyEntered: false,
      gradedAt: "2026-12-04T00:00:00.000Z",
      reviewCauses: [],
    },
  ],
});

function sources(rows: ScanRecordRow[], next: string | null = null) {
  const list = vi.fn<ScanRecordsSource["list"]>(async (query) =>
    query.cursor
      ? { items: [row(99, { sheetTitle: "더 본 지면" })], nextCursor: null }
      : { items: rows, nextCursor: next },
  );
  const choices = vi.fn<ScanRecordsSource["choices"]>(async ({ kind }) => ({
    items:
      kind === "class"
        ? [{ id: CLASS, label: "중1 A", detail: "" }]
        : kind === "student"
          ? [{ id: STUDENT, label: "학생", detail: "중1 A" }]
          : [{ id: SHEET, label: "합동과 대칭", detail: "12.3 · 2쪽" }],
  }));
  const summary = vi.fn<ScanRecordsSource["summary"]>(async (id) =>
    summaryOf(rows.find((item) => item.submissionId === id) ?? row(1)),
  );
  const get = vi.fn(async (id: string) => view(id));
  const scan = {
    ...scanSource,
    get,
    photoUrl: vi.fn().mockResolvedValue("https://example.test/photo"),
    markup: vi.fn().mockResolvedValue({ targets: [] }),
  } as unknown as ScanSource;
  return {
    source: { list, choices, summary },
    scan,
    list,
    choices,
    summary,
    get,
  };
}
const mount = (s: ReturnType<typeof sources>) =>
  render(<ScanRecordsApp source={s.source} scan={s.scan} now={() => NOW} />);

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
beforeEach(() =>
  window.history.replaceState(null, "", "/concept-blank/records"),
);
afterEach(() => vi.clearAllMocks());

const rowOf = (text: string) => screen.getByText(text).closest("tr")!;

describe("채점 기록 — 기본은 전체 목록 (원장님 2026-12-04 «기본적으로 전체가 보이게 리스트뷰»)", () => {
  it("lists every visible submission at once, newest first, before anything is picked", async () => {
    const s = sources([
      row(1),
      row(2, {
        student: {
          id: "00000000-0000-4000-8000-000000000004",
          name: "다른 학생",
          className: "중1 B",
        },
      }),
    ]);
    mount(s);
    await screen.findByText("지면 1");
    expect(screen.getByText("다른 학생")).toBeInTheDocument();
    // 최근 30일, KST 날짜 — 오늘 포함 30일. 학생 · 지면 · 반은 묻지 않는다.
    expect(s.list).toHaveBeenLastCalledWith(
      {
        by: "all",
        from: "2026-11-05",
        to: "2026-12-04",
        limit: 20,
      },
      expect.anything(),
    );
    expect(
      screen.getByRole("columnheader", { name: "학생" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "학생 고르기 — 전체 학생" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "학생별" })).toBeNull();
  });

  it("keeps a way back to the issue screen — the records open in a new tab with no back history (원장님 «이전으로 갈 수가 없네»)", async () => {
    mount(sources([row(1)]));
    await screen.findByText("지면 1");
    expect(
      screen.getByRole("link", { name: "개념 백지 출제로" }),
    ).toHaveAttribute("href", "/#conceptBlank");
    // 한 답안을 연 뒤에도 그대로
    fireEvent.click(rowOf("지면 1").querySelector("button")!);
    await screen.findByRole("button", { name: "목록으로" });
    expect(
      screen.getByRole("link", { name: "개념 백지 출제로" }),
    ).toHaveAttribute("href", "/#conceptBlank");
  });

  it("shows date, student, sheet, state, photo pages and the published counts — never a total score", async () => {
    const s = sources([
      row(1),
      row(2, {
        state: "checking",
        published: false,
        gradedAt: null,
        pages: { total: 2, saved: 2, viewable: 0 },
        // 공개 전 판정은 세지 않는다 — 서버가 실수로 실어 보내도 화면은 그리지 않는다
        verdicts: {
          correct: 2,
          partial: 0,
          incorrect: 0,
          review: 0,
          ungraded: 2,
        },
      }),
    ]);
    mount(s);
    await screen.findByText("지면 1");
    const first = rowOf("지면 1");
    expect(first).toHaveTextContent("12.4");
    expect(first).toHaveTextContent("학생중1 A");
    expect(first).toHaveTextContent("결과 공개");
    expect(first).toHaveTextContent("사진 2/2쪽");
    expect(first).toHaveTextContent("○ 3 · △ 1 · 확인 필요 1");
    expect(first).not.toHaveTextContent(/점|총점/);
    const second = rowOf("지면 2");
    expect(second).toHaveTextContent("읽은 답 확인");
    expect(second).toHaveTextContent("사진 보존 기간 지남");
    expect(second).not.toHaveTextContent("○");
    // 목록은 사진을 하나도 받지 않는다
    expect(s.scan.photoUrl).not.toHaveBeenCalled();
  });

  it("names the class the answer was published in, and today's class only when it differs (원장님 2026-12-07)", async () => {
    const at = (
      n: number,
      classAtTime: ScanRecordRow["student"]["classAtTime"],
      className = "중1 A",
    ) =>
      row(n, {
        student: { id: STUDENT, name: "학생", className, classAtTime },
      });
    mount(
      sources([
        at(1, { basis: "local", name: "중1 A" }),
        at(2, { basis: "single", name: "중1 A" }, "중2 B"),
        at(3, { basis: "legacy-unknown", name: null }),
        at(4, { basis: "ambiguous", name: null }),
      ]),
    );
    await screen.findByText("지면 1");
    expect(rowOf("지면 1")).toHaveTextContent("학생그때 반 중1 A");
    expect(rowOf("지면 1")).not.toHaveTextContent("지금 반");
    expect(rowOf("지면 2")).toHaveTextContent("그때 반 중1 A지금 반 중2 B");
    expect(rowOf("지면 3")).toHaveTextContent("그때 반 기록 없음지금 반 중1 A");
    expect(rowOf("지면 4")).toHaveTextContent("그때 반 미확인지금 반 중1 A");
  });

  it("opens one answer in place of the list with the same result view, and goes back", async () => {
    const s = sources([row(1)]);
    mount(s);
    fireEvent.click(
      await screen.findByRole("button", { name: "12.4 학생 지면 1 열기" }),
    );
    await screen.findByRole("heading", { name: "학생 · 지면 1" });
    expect(s.get).toHaveBeenCalledWith(SUB(1), expect.anything());
    expect(screen.getByRole("tab", { name: /첨삭/ })).toBeInTheDocument();
    expect(screen.getByText("뜻을 바르게 썼습니다.")).toBeInTheDocument();
    expect(window.location.search).toContain(`open=${SUB(1)}`);
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "목록으로" }));
    expect(await screen.findByRole("table")).toBeInTheDocument();
    // 돌아와도 목록을 다시 묻지 않는다
    expect(s.list).toHaveBeenCalledTimes(1);
  });

  it("shows only the current student status and verdict counts for a summary row", async () => {
    const s = sources([
      row(1, {
        access: "summary",
        student: { id: STUDENT, name: "학생", className: "수학 수강 종료" },
        pages: { total: 2, saved: 0, viewable: 0 },
      }),
      row(2, { access: "full" }),
    ]);
    mount(s);
    await screen.findByText("요약만");
    const summary = rowOf("지면 1");
    expect(summary).toHaveTextContent("수학 수강 종료");
    expect(summary).toHaveTextContent("○ 3 · △ 1 · 확인 필요 1");
    expect(summary).not.toHaveTextContent("사진");
    // 요약 행은 판정만 여는 단추 하나 — 기존 상세 «열기»는 없다.
    expect(
      within(summary)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["판정 보기"]);
    expect(within(summary).queryByRole("link")).toBeNull();
    expect(
      within(rowOf("지면 2")).getByRole("button", { name: /열기/ }),
    ).toBeEnabled();
    expect(s.get).not.toHaveBeenCalled();
    expect(s.summary).not.toHaveBeenCalled();
  });

  it("opens a summary row's per-question verdicts without the answer screen, photos or written reasons", async () => {
    const s = sources([
      row(1, {
        access: "summary",
        student: {
          id: STUDENT,
          name: "학생",
          className: "중2B",
          classAtTime: { basis: "local", name: "중2A" },
        },
        pages: { total: 2, saved: 0, viewable: 0 },
      }),
    ]);
    mount(s);
    await screen.findByText("지면 1");
    fireEvent.click(
      within(rowOf("지면 1")).getByRole("button", {
        name: "12.4 학생 지면 1 판정 보기",
      }),
    );
    const heading = await screen.findByRole("heading", {
      name: "학생 · 지면 1",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(s.summary).toHaveBeenCalledWith(
      SUB(1),
      { classId: undefined },
      expect.anything(),
    );
    expect(window.location.search).toBe(`?summary=${SUB(1)}`);
    const detail = screen.getByRole("region", { name: "고른 답안 요약" });
    expect(detail).toHaveTextContent(
      "그때 반 중2A · 지금 반 중2B · 제출 12.4 · 결과 공개",
    );
    expect(detail).toHaveTextContent(
      "판정만 보는 요약입니다. 사진 · 답 · 첨삭은 열리지 않습니다.",
    );
    expect(detail).toHaveTextContent("충족 1문항 · 확인 필요 1문항");
    expect(detail).toHaveTextContent("미충족 1빈칸 · 확인 필요 1빈칸");
    const cards = detail.querySelectorAll("[data-summary-target]");
    expect(cards).toHaveLength(4);
    expect(cards[0]).toHaveTextContent("1쪽 · 문항 1확인 번호 1");
    expect(cards[0]).not.toHaveTextContent("문항 1 ·");
    expect(cards[0]).toHaveTextContent("충족");
    expect(cards[0]).toHaveTextContent("합동의 뜻을 쓰시오.");
    expect(cards[0].querySelector("[data-review-why]")).toBeNull();
    expect(cards[1]).toHaveTextContent("확인 번호 4 · 5");
    expect(cards[1]).toHaveTextContent(
      "확인 번호 4 · 답 — 글씨를 확실히 읽지 못했습니다(흐림 · 지운 자국).",
    );
    expect(cards[1]).toHaveTextContent(
      "확인 번호 5 · 까닭 — «확인하기 어려움»으로 남겼습니다.",
    );
    expect(cards[1]).toHaveTextContent("직접 입력한 답 포함");
    expect(cards[2]).toHaveTextContent("2쪽 · 문항 4 · 빈칸 1확인 번호 6");
    expect(cards[2]).toHaveTextContent("교사가 «확인 필요»로 표시했습니다.");
    expect(cards[2]).toHaveTextContent("교사 수정");
    expect(cards[3]).toHaveTextContent("2쪽 · 문항 4 · 빈칸 2확인 번호 7");
    expect(cards[3]).toHaveTextContent("미충족");
    expect(cards[3].querySelector("[data-review-why]")).toBeNull();
    // 읽기 전용 — 고치기 · 사진에서 보기 · 탭이 없다. 단추는 «목록으로» 하나.
    expect(
      within(detail)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["목록으로"]);
    expect(detail).not.toHaveTextContent("학생 답");
    expect(s.get).not.toHaveBeenCalled();
    expect(s.scan.photoUrl).not.toHaveBeenCalled();
    expect(s.scan.markup).not.toHaveBeenCalled();

    fireEvent.click(within(detail).getByRole("button", { name: "목록으로" }));
    await screen.findByRole("region", { name: "제출 목록" });
    expect(window.location.search).toBe("");
  });

  it("opens the summary detail straight from its address and shows a refusal as a message", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?summary=${SUB(7)}`,
    );
    const s = sources([]);
    s.summary.mockRejectedValueOnce(new Error("답안을 찾을 수 없습니다."));
    mount(s);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "답안을 찾을 수 없습니다.",
    );
    expect(screen.queryByRole("region", { name: "제출 목록" })).toBeNull();
    expect(s.get).not.toHaveBeenCalled();
  });

  it("asks the summary detail with the list's class filter so a student in two classes shows the same class", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?class=${CLASS}&summary=${SUB(7)}`,
    );
    const s = sources([]);
    mount(s);
    await screen.findByRole("region", { name: "문항별 판정" });
    expect(s.summary).toHaveBeenCalledWith(
      SUB(7),
      { classId: CLASS },
      expect.anything(),
    );
  });

  it("drops the last answer when the summary is closed, so reopening after access ends never shows old verdicts", async () => {
    const s = sources([row(1, { access: "summary" })]);
    mount(s);
    await screen.findByText("지면 1");
    const open = () =>
      fireEvent.click(
        within(rowOf("지면 1")).getByRole("button", { name: /판정 보기/ }),
      );
    open();
    await screen.findByRole("region", { name: "문항별 판정" });
    fireEvent.click(screen.getByRole("button", { name: "목록으로" }));
    await screen.findByText("지면 1");
    let refuse: (cause: Error) => void = () => {};
    s.summary.mockImplementationOnce(
      () => new Promise((_, reject) => (refuse = reject)),
    );
    open();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "판정을 여는 중",
    );
    expect(screen.queryByRole("region", { name: "문항별 판정" })).toBeNull();
    refuse(new Error("답안을 찾을 수 없습니다."));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "답안을 찾을 수 없습니다.",
    );
    expect(screen.queryByRole("region", { name: "문항별 판정" })).toBeNull();
  });

  it("keeps the class at publication on a summary row and does not read a status word as a class", async () => {
    mount(
      sources([
        row(1, {
          access: "summary",
          student: {
            id: STUDENT,
            name: "학생",
            className: "퇴원",
            rosterStatus: "withdrawn",
            classAtTime: { basis: "single", name: "중2A" },
          },
        }),
        row(2, {
          access: "summary",
          student: {
            id: STUDENT,
            name: "학생",
            className: "중2B",
            classAtTime: { basis: "local", name: "중2A" },
          },
        }),
      ]),
    );
    await screen.findByText("지면 1");
    const withdrawn = rowOf("지면 1");
    expect(withdrawn).toHaveTextContent("그때 반 중2A");
    expect(withdrawn).toHaveTextContent("퇴원");
    expect(withdrawn).not.toHaveTextContent("지금 반 퇴원");
    expect(rowOf("지면 2")).toHaveTextContent("그때 반 중2A");
    expect(rowOf("지면 2")).toHaveTextContent("지금 반 중2B");
  });

  it("narrows by student and by sheet, together, and clears each", async () => {
    const s = sources([row(1)]);
    mount(s);
    await screen.findByText("지면 1");
    fireEvent.click(
      screen.getByRole("button", { name: "학생 고르기 — 전체 학생" }),
    );
    let dialog = await screen.findByRole("dialog", { name: "학생 고르기" });
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "학생 · 중1 A 고르기",
      }),
    );
    await waitFor(() =>
      expect(s.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ by: "all", studentId: STUDENT }),
        expect.anything(),
      ),
    );
    expect(window.location.search).toContain(`student=${STUDENT}`);
    fireEvent.click(
      screen.getByRole("button", { name: "지면 고르기 — 전체 지면" }),
    );
    dialog = await screen.findByRole("dialog", { name: "지면 고르기" });
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "합동과 대칭 · 12.3 · 2쪽 고르기",
      }),
    );
    await waitFor(() =>
      expect(s.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          studentId: STUDENT,
          printedSheetId: SHEET,
        }),
        expect.anything(),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "학생 거르기 해제" }));
    await waitFor(() =>
      expect(s.list).toHaveBeenLastCalledWith(
        expect.not.objectContaining({ studentId: STUDENT }),
        expect.anything(),
      ),
    );
    expect(s.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ printedSheetId: SHEET }),
      expect.anything(),
    );
  });

  it("narrows by class and period, and loads more with the cursor", async () => {
    const s = sources([row(1)], "next-1");
    mount(s);
    await screen.findByText("지면 1");
    fireEvent.change(screen.getByLabelText("기간"), { target: { value: "7" } });
    await waitFor(() =>
      expect(s.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ from: "2026-11-28", to: "2026-12-04" }),
        expect.anything(),
      ),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "반 고르기 — 전체 반" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "반 고르기" });
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "중1 A 고르기" }),
    );
    await waitFor(() =>
      expect(s.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ classId: CLASS }),
        expect.anything(),
      ),
    );
    expect(
      screen.getByRole("button", { name: "반 고르기 — 중1 A" }),
    ).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "더 보기" }));
    await screen.findByText("더 본 지면");
    expect(s.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ cursor: "next-1", classId: CLASS }),
    );
    expect(screen.queryByRole("button", { name: "더 보기" })).toBeNull();
  });

  it("keeps an old by-student address working as a student filter", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?by=student&student=${STUDENT}`,
    );
    const s = sources([row(1)]);
    mount(s);
    await screen.findByText("지면 1");
    expect(s.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ by: "all", studentId: STUDENT }),
      expect.anything(),
    );
    expect(
      screen.getByRole("button", { name: "학생 고르기 — 학생" }),
    ).toBeInTheDocument();
  });

  it("says why an answer is not shown yet and links to the capture screen", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?open=${SUB(1)}`,
    );
    const s = sources([row(1, { state: "capturing", published: false })]);
    s.get.mockResolvedValueOnce({
      ...view(SUB(1)),
      state: "capturing",
      grades: [],
    });
    mount(s);
    expect(
      await screen.findByText(/아직 결과를 공개하지 않은 답안입니다 — 촬영 중/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "촬영 화면에서 이어 하기" }),
    ).toHaveAttribute(
      "href",
      `/concept-blank/scan?p=${SHEET}&page=1&part=student&submission=${SUB(1)}`,
    );
  });

  it("shows the server's refusal instead of an empty list", async () => {
    const s = sources([]);
    s.list.mockRejectedValueOnce(new Error("기록을 볼 권한이 없습니다."));
    mount(s);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "기록을 볼 권한이 없습니다.",
    );
    expect(screen.queryByText("이 기간에 제출이 없습니다.")).toBeNull();
  });

  it("says so when the period has no submission", async () => {
    const s = sources([]);
    mount(s);
    expect(
      await screen.findByText("이 기간에 제출이 없습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
