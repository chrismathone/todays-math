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
  ScanRecordsQuery,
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
      sequence: 1,
      at: "2026-12-04T00:00:00.000Z",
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
  const get = vi.fn(async (id: string) => view(id));
  const scan = {
    ...scanSource,
    get,
    photoUrl: vi.fn().mockResolvedValue("https://example.test/photo"),
    markup: vi.fn().mockResolvedValue({ targets: [] }),
  } as unknown as ScanSource;
  return { source: { list, choices }, scan, list, choices, get };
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

describe("채점 기록 (W1 — 원장님 2026-12-04)", () => {
  it("starts by student and asks for a student before listing anything", async () => {
    const s = sources([row(1)]);
    mount(s);
    expect(screen.getByRole("button", { name: "학생별" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByText("학생을 고르면 그 학생의 제출이 나옵니다."),
    ).toBeInTheDocument();
    expect(s.list).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "학생 고르기" }));
    const dialog = await screen.findByRole("dialog", { name: "학생 고르기" });
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "학생 · 중1 A 고르기",
      }),
    );
    await screen.findByText("지면 1");
    // 최근 30일, KST 날짜 — 오늘 포함 30일
    expect(s.list).toHaveBeenLastCalledWith(
      expect.objectContaining<Partial<ScanRecordsQuery>>({
        by: "student",
        studentId: STUDENT,
        from: "2026-11-05",
        to: "2026-12-04",
        limit: 20,
      }),
      expect.anything(),
    );
    expect(window.location.search).toContain(`student=${STUDENT}`);
  });

  it("shows date, state, photo pages and the published counts — never a total score", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?by=student&student=${STUDENT}`,
    );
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
    const first = (await screen.findByText("지면 1")).closest("li")!;
    expect(first).toHaveTextContent("12.4 · 결과 공개 · 사진 2/2쪽");
    expect(first).toHaveTextContent("○ 3 · △ 1 · 확인 필요 1");
    expect(first).not.toHaveTextContent(/점|총점/);
    const second = screen.getByText("지면 2").closest("li")!;
    expect(second).toHaveTextContent("읽은 답 확인 · 사진 보존 기간 지남");
    expect(second).not.toHaveTextContent("○");
    // 목록은 사진을 하나도 받지 않는다
    expect(s.scan.photoUrl).not.toHaveBeenCalled();
  });

  it("opens one answer beside the list with the same result view, and goes back", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?by=student&student=${STUDENT}`,
    );
    const s = sources([row(1)]);
    mount(s);
    fireEvent.click(
      await screen.findByRole("button", { name: "12.4 지면 1 열기" }),
    );
    await screen.findByRole("heading", { name: "학생 · 지면 1" });
    expect(s.get).toHaveBeenCalledWith(SUB(1), expect.anything());
    expect(screen.getByRole("tab", { name: /첨삭/ })).toBeInTheDocument();
    expect(screen.getByText("뜻을 바르게 썼습니다.")).toBeInTheDocument();
    expect(window.location.search).toContain(`open=${SUB(1)}`);
    expect(screen.getByText("지면 1").closest("li")).toHaveAttribute(
      "aria-current",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "목록으로" }));
    expect(
      screen.getByText("목록에서 답안을 열면 여기에 나옵니다."),
    ).toBeInTheDocument();
  });

  it("switches to by-sheet, listing students of one sheet", async () => {
    const s = sources([
      row(1, { student: { id: STUDENT, name: "학생", className: "중1 A" } }),
    ]);
    mount(s);
    fireEvent.click(screen.getByRole("button", { name: "지면별" }));
    expect(
      screen.getByText("지면을 고르면 그 지면의 학생별 제출이 나옵니다."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "지면 고르기" }));
    const dialog = await screen.findByRole("dialog", { name: "지면 고르기" });
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "합동과 대칭 · 12.3 · 2쪽 고르기",
      }),
    );
    await screen.findByText("학생 · 중1 A");
    expect(s.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ by: "sheet", printedSheetId: SHEET }),
      expect.anything(),
    );
  });

  it("narrows by class and period, and loads more with the cursor", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?by=student&student=${STUDENT}`,
    );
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
    fireEvent.click(screen.getByRole("button", { name: "반 고르기" }));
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
    fireEvent.click(await screen.findByRole("button", { name: "더 보기" }));
    await screen.findByText("더 본 지면");
    expect(s.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ cursor: "next-1", classId: CLASS }),
    );
    expect(screen.queryByRole("button", { name: "더 보기" })).toBeNull();
  });

  it("says why an answer is not shown yet and links to the capture screen", async () => {
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?by=student&student=${STUDENT}&open=${SUB(1)}`,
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
    window.history.replaceState(
      null,
      "",
      `/concept-blank/records?by=student&student=${STUDENT}`,
    );
    const s = sources([]);
    s.list.mockRejectedValueOnce(
      new Error("이 학생의 기록을 볼 권한이 없습니다."),
    );
    mount(s);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "이 학생의 기록을 볼 권한이 없습니다.",
    );
    expect(screen.queryByText("이 기간에 제출이 없습니다.")).toBeNull();
  });
});
