import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ScanAnswers } from "@/components/concept-blank/scan/ScanAnswers";
import { ScanResults } from "@/components/concept-blank/scan/ScanResults";
import { ScanPhoto } from "@/components/concept-blank/scan/ScanPhoto";
import ScanApp from "@/components/concept-blank/scan/ScanApp";
import { SCAN_CORNERS_MISSING } from "@/contracts/conceptBlankScanPhoto.contract";
import { ScanRequestError } from "@/components/concept-blank/scan/api";
vi.mock("@/components/concept-blank/scan/image", async (load) => ({
  ...(await load<typeof import("@/components/concept-blank/scan/image")>()),
  encodeScanPhoto: vi.fn(async () => ({
    dataUrl: "data:image/jpeg;base64,AA",
  })),
}));
import { scanSource } from "@/components/concept-blank/scan/api";
import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
const source = {
  photoUrl: vi.fn().mockResolvedValue("https://example.test/private-photo"),
};
const view: ScanSubmissionView = {
  id: "00000000-0000-4000-8000-000000000001",
  printedSheetId: "00000000-0000-4000-8000-000000000002",
  student: {
    id: "00000000-0000-4000-8000-000000000003",
    name: "학생",
    className: "반",
  },
  role: "student",
  state: "checking",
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
  photos: [
    {
      id: "00000000-0000-4000-8000-000000000004",
      page: 1,
      version: 1,
      width: 1000,
      height: 1400,
      registration: {
        version: 1,
        status: "uncertain",
        reason: "표식을 확인하지 못했습니다.",
      },
      available: true,
      expiresAt: "2026-12-01T00:00:00.000Z",
    },
  ],
  readings: [
    {
      id: "00000000-0000-4000-8000-000000000005",
      slotId: "s1",
      photoId: "00000000-0000-4000-8000-000000000004",
      status: "unreadable",
      text: "",
      tags: null,
    },
  ],
  corrections: [],
  grades: [],
};
const OTHER = "00000000-0000-4000-8000-000000000009";
beforeEach(() => vi.clearAllMocks());
// 원장님 2026-12-07 «로그인된 학생이 qr을 촬영하는 경우 이 학생이 누구인지 따로 묻지 않고 그 학생에게 반영되도록».
// 서버는 학생이 학생을 적지 않으면 로그인한 학생으로 만들고, 다른 학생을 적으면 «본인» 오류로 거절한다(`conceptBlankScanIssue.test.ts`).
it("starts a logged-in student's answer as that student — no picker, no name photo, no student id sent", async () => {
  const start = vi.fn().mockResolvedValue({ id: view.id });
  const appSource = {
    ...scanSource,
    issue: vi.fn().mockResolvedValue({
      id: view.printedSheetId,
      role: "student",
      title: "개념 백지",
      pageCount: 1,
      snapshot: view.snapshot,
      students: [view.student],
      hasMoreStudents: false,
      submissions: [],
    }),
    start,
    get: vi.fn().mockResolvedValue(view),
    photoUrl: source.photoUrl,
  };
  render(
    <ScanApp
      destination={{ p: view.printedSheetId, page: 1, part: "student" }}
      source={appSource}
    />,
  );
  expect(await screen.findByText("학생 · 반")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("button", { name: /학생/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "답안 촬영 시작" }));
  await waitFor(() => expect(appSource.get).toHaveBeenCalled());
  expect(start).toHaveBeenCalledExactlyOnceWith({
    printedSheetId: view.printedSheetId,
    requestId: expect.any(String),
  });
  expect(start.mock.calls[0][0]).not.toHaveProperty("studentId");
  expect(appSource.get.mock.calls[0][0]).toBe(view.id);
});

function assignedSource(kind: "assigned" | "spare" = "assigned") {
  return {
    ...scanSource,
    assignment: vi.fn().mockResolvedValue({
      id: view.printedSheetId,
      role: "teacher",
      title: "개념 백지",
      pageCount: 1,
      assignment: { id: OTHER, kind, ordinal: 1, className: "솔빛반" },
      students: [{ ...view.student, name: "강하린", className: "솔빛반" }],
      hasMoreStudents: false,
      submissions: [],
    }),
    issue: vi.fn(),
    nameStart: vi.fn(),
    cancelEmpty: vi.fn().mockResolvedValue({ id: view.id }),
    start: vi.fn().mockResolvedValue({ id: view.id }),
    get: vi.fn().mockResolvedValue({
      ...view,
      assignmentId: OTHER,
      studentLinkMethod: "assigned-qr",
      state: "capturing",
      role: "teacher",
      photos: [],
      readings: [],
      student: { ...view.student, name: "강하린", className: "솔빛반" },
    }),
  };
}
it("배정 QR은 학생을 고르거나 이름을 읽지 않고 서버에서 배정한 학생의 답안을 연다", async () => {
  const app = assignedSource();
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={app}
      liveCamera={{ available: false }}
    />,
  );
  expect(await screen.findByText("배정 QR")).toBeInTheDocument();
  expect(screen.getByText(/강하린 · 솔빛반/)).toBeInTheDocument();
  expect(screen.getByText(/이름·반·QR을 가린.*외부 AI/)).toBeInTheDocument();
  expect(screen.queryByText("학생 바꾸기")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "답안 촬영 시작" }));
  await waitFor(() => expect(app.get).toHaveBeenCalledWith(view.id));
  expect(app.start).toHaveBeenCalledExactlyOnceWith({
    printedSheetId: view.printedSheetId,
    assignmentId: OTHER,
    requestId: expect.any(String),
  });
  expect(app.issue).not.toHaveBeenCalled();
  expect(app.nameStart).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(screen.getByText(/이름·반·QR을 가린.*외부 AI/)).toBeInTheDocument(),
  );
  expect(screen.queryByText(/답과 이름을 읽고/)).toBeNull();
});
it.each([1, 2])(
  "같은 이름도 폰 촬영 띠에서 배정 순서 %i · 명단 순번을 따로 확인한다",
  async (ordinal) => {
    const app = assignedSource(),
      issue = await app.assignment();
    app.assignment.mockResolvedValue({
      ...issue,
      assignment: { ...issue.assignment, ordinal, rosterOrdinal: ordinal + 1 },
    });
    render(
      <ScanApp
        destination={{ a: OTHER, page: 1, part: "student" }}
        source={app}
        liveCamera={{ available: false }}
      />,
    );
    expect(await screen.findByText(/강하린 · 솔빛반/)).toBeVisible();
    expect(screen.getByText("배정 0" + ordinal)).toBeVisible();
    expect(screen.getByText("명단 0" + (ordinal + 1))).toBeVisible();
  },
);
it("다른 학생 지면은 연결하지 않고 본인 지면이나 여분을 안내한다", async () => {
  const app = assignedSource();
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={app}
    />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "다른 학생 지면" }),
  );
  expect(await screen.findByText(/본인 지면이나 여분/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "답안 촬영 시작" })).toBeNull();
  expect(app.start).not.toHaveBeenCalled();
  expect(app.nameStart).not.toHaveBeenCalled();
});
it("파일 선택 전 다른 학생 지면에서 빈 제출을 거두고 같은 지면을 다시 확인한다", async () => {
  const app = assignedSource();
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={app}
      liveCamera={{ available: false }}
    />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "답안 촬영 시작" }),
  );
  await waitFor(() => expect(app.get).toHaveBeenCalledWith(view.id));
  fireEvent.click(
    await screen.findByRole("button", { name: "다른 학생 지면" }),
  );
  await waitFor(() =>
    expect(app.cancelEmpty).toHaveBeenCalledExactlyOnceWith(view.id, OTHER),
  );
  expect(new URLSearchParams(location.search).get("submission")).toBeNull();
  fireEvent.click(
    await screen.findByRole("button", { name: "같은 지면 다시 확인" }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "답안 촬영 시작" }),
  );
  await waitFor(() => expect(app.start).toHaveBeenCalledTimes(2));
  expect(app.start.mock.calls[0][0].requestId).not.toBe(
    app.start.mock.calls[1][0].requestId,
  );
});
it("파일 선택창의 취소도 배정지의 빈 제출만 거둔다", async () => {
  const app = assignedSource();
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={app}
      liveCamera={{ available: false }}
    />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "답안 촬영 시작" }),
  );
  const picker = await screen.findByLabelText("사진 파일");
  fireEvent(picker, new Event("cancel"));
  await waitFor(() =>
    expect(app.cancelEmpty).toHaveBeenCalledExactlyOnceWith(view.id, OTHER),
  );
  expect(
    await screen.findByRole("button", { name: "답안 촬영 시작" }),
  ).toBeEnabled();
});
it("취소 직전 다른 탭에서 사진을 저장했으면 같은 답안을 다시 확인하게 한다", async () => {
  const app = assignedSource();
  app.cancelEmpty.mockRejectedValue(
    new ScanRequestError("저장한 사진이 있습니다.", 409),
  );
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={{ ...app, photoUrl: source.photoUrl }}
      liveCamera={{ available: false }}
    />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "답안 촬영 시작" }),
  );
  await screen.findByLabelText("사진 파일");
  app.get.mockResolvedValue({
    ...view,
    assignmentId: OTHER,
    role: "teacher",
    state: "capturing",
    readings: [],
  });
  fireEvent.click(screen.getByRole("button", { name: "다른 학생 지면" }));
  expect(await screen.findByText(/저장한 사진은 다른 학생에게/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "같은 지면 다시 확인" }));
  await screen.findAllByText(/촬영됨/);
  expect(app.start).toHaveBeenCalledOnce();
});
it.each([404, 503])(
  "사진 404와 새로고침 %i 뒤 진행 표시와 연결이 끊긴 주소를 거두고 원래 배정지에서 다시 연다",
  async (refreshStatus) => {
    const app = assignedSource();
    const gone = new ScanRequestError("답안을 찾을 수 없습니다.", 404);
    const photo = vi.fn().mockRejectedValue(gone);
    render(
      <ScanApp
        destination={{ a: OTHER, page: 1, part: "student" }}
        source={{ ...app, photo }}
        liveCamera={{ available: false }}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "답안 촬영 시작" }),
    );
    const file = await screen.findByLabelText("사진 파일");
    expect(new URL(location.href).searchParams.get("submission")).toBe(view.id);
    app.get.mockRejectedValueOnce(
      refreshStatus === 404
        ? gone
        : new ScanRequestError("다시 확인해 주세요.", 503),
    );
    fireEvent.change(file, {
      target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] },
    });
    await waitFor(() => expect(app.get).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.queryByText("사진을 올리는 중")).toBeNull(),
    );
    const reopen = await screen.findByRole("button", {
      name: "답안 촬영 시작",
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(new URL(location.href).searchParams.get("submission")).toBeNull();
    expect(new URL(location.href).searchParams.get("a")).toBe(OTHER);
    expect(new URL(location.href).searchParams.get("page")).toBe("1");
    expect(app.cancelEmpty).not.toHaveBeenCalled();
    fireEvent.click(reopen);
    await screen.findByLabelText("사진 파일");
    expect(app.start).toHaveBeenCalledTimes(2);
    expect(app.start.mock.calls[1][0].requestId).not.toBe(
      app.start.mock.calls[0][0].requestId,
    );
    expect(app.start.mock.calls[1][0].assignmentId).toBe(OTHER);
  },
);
it("저장 후 새로고침이 일시 실패해도 진행 표시만 풀고 제출 번호와 다시 찍기를 유지한다", async () => {
  const app = assignedSource();
  const photo = vi
    .fn()
    .mockResolvedValue({ page: 1, photoId: view.photos[0].id });
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={{ ...app, photo }}
      liveCamera={{ available: false }}
    />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "답안 촬영 시작" }),
  );
  const file = await screen.findByLabelText("사진 파일");
  app.get.mockRejectedValueOnce(
    new ScanRequestError("잠시 후 다시 확인해 주세요.", 503),
  );
  fireEvent.change(file, {
    target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] },
  });
  await screen.findByText("잠시 후 다시 확인해 주세요.");
  expect(screen.queryByText("사진을 올리는 중")).toBeNull();
  expect(screen.getByLabelText("사진 파일")).toBeEnabled();
  expect(new URL(location.href).searchParams.get("submission")).toBe(view.id);
});
it("취소된 제출의 주소를 다시 열 때 부와 쪽을 남기고 사라진 제출 번호만 뺀다", async () => {
  const app = assignedSource();
  app.get.mockRejectedValueOnce(
    new ScanRequestError("답안을 찾을 수 없습니다.", 404),
  );
  window.history.replaceState(
    null,
    "",
    "/concept-blank/scan?a=" +
      OTHER +
      "&part=student&page=1&submission=" +
      view.id,
  );
  render(
    <ScanApp
      destination={{ a: OTHER, submission: view.id, page: 1, part: "student" }}
      source={app}
      liveCamera={{ available: false }}
    />,
  );
  await screen.findByRole("alert");
  expect(new URL(location.href).searchParams.get("submission")).toBeNull();
  expect(new URL(location.href).searchParams.get("a")).toBe(OTHER);
  expect(screen.getByRole("button", { name: "답안 촬영 시작" })).toBeEnabled();
});
it("여분의 이름을 읽었지만 다른 화면에서 촬영 중이면 판독을 다시 권하지 않고 직접 선택을 남긴다", async () => {
  const app = assignedSource("spare");
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    },
  });
  const busy = "다른 화면에서 이 학생의 답안을 찍고 있습니다.";
  const nameGet = vi.fn().mockResolvedValue({
    id: view.id,
    printedSheetId: view.printedSheetId,
    assignmentId: OTHER,
    job: null,
    lastError: busy,
    submissionId: null,
    writtenName: { text: "강하린", status: "read" },
    result: "matched",
    students: [{ ...view.student, name: "강하린", candidate: true }],
    suggestion: null,
    hasMoreStudents: false,
  });
  window.history.replaceState(
    null,
    "",
    "/concept-blank/scan?a=" +
      OTHER +
      "&part=student&page=1&nameCapture=" +
      view.id,
  );
  try {
    render(
      <ScanApp
        destination={{
          a: OTHER,
          page: 1,
          part: "student",
          nameCapture: view.id,
        }}
        source={{ ...app, nameGet }}
        liveCamera={{ available: false }}
      />,
    );
    expect(await screen.findByText(busy)).toBeVisible();
    expect(screen.queryByText("다시 읽기")).toBeNull();
    expect(screen.queryByText(/명단에 같은 이름이 없습니다/)).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "학생 고르기" }));
    expect(await screen.findByRole("dialog")).toBeVisible();
  } finally {
    cleanup();
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>)
      .showModal;
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).close;
    window.history.replaceState(null, "", "/");
  }
});
it("사진이 있는 제출은 연결을 멈춰도 지우지 않는다", async () => {
  const app = assignedSource();
  app.get.mockResolvedValue({
    ...view,
    assignmentId: OTHER,
    role: "teacher",
    state: "capturing",
    readings: [],
  });
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student", submission: view.id }}
      source={{ ...app, photoUrl: source.photoUrl }}
      liveCamera={{ available: false }}
    />,
  );
  await screen.findAllByText(/촬영됨/);
  fireEvent.click(screen.getByRole("button", { name: "다른 학생 지면" }));
  expect(await screen.findByText(/저장한 사진은 다른 학생에게/)).toBeVisible();
  expect(app.cancelEmpty).not.toHaveBeenCalled();
});
it("여분에서만 1쪽 이름 촬영을 안내한다", async () => {
  const app = assignedSource("spare");
  render(
    <ScanApp
      destination={{ a: OTHER, page: 1, part: "student" }}
      source={app}
    />,
  );
  expect(await screen.findByText(/여분 01/)).toBeInTheDocument();
  expect(screen.getByText(/외부 AI.*이름 칸을 포함/)).toBeInTheDocument();
  expect(screen.queryByText("배정 QR")).toBeNull();
  expect(app.start).not.toHaveBeenCalled();
});
describe("scan confirmation and evidence UI", () => {
  it.each(
    [
      [401],
      [401, 401],
      [401, 503, 401],
      [401, 400],
      [401, 403],
      [401, 409],
      [401, 503, 503],
    ].map((codes) => ({ codes })),
  )(
    "채점 조회 $codes 동안 로그인 확인이 실패하면 이름을 가리고 성공 뒤 다시 보인다",
    async ({ codes }) => {
      const app = assignedSource();
      const done = {
        ...view,
        state: "graded" as const,
        assignmentId: OTHER,
        student: { ...view.student, name: "강하린", className: "솔빛반" },
        photos: [],
        readings: [],
      };
      app.get.mockResolvedValueOnce({
        ...done,
        state: "checking",
        job: { kind: "grade", startedAt: new Date().toISOString() },
      });
      for (const code of codes)
        app.get.mockRejectedValueOnce(new ScanRequestError("조회 거절", code));
      app.get.mockResolvedValue(done);
      vi.useFakeTimers();
      try {
        render(
          <ScanApp
            destination={{
              a: OTHER,
              submission: view.id,
              page: 1,
              part: "student",
            }}
            source={app}
          />,
        );
        await act(() => vi.advanceTimersByTimeAsync(0));
        await act(() => vi.advanceTimersByTimeAsync(1200));
        await act(() => vi.advanceTimersByTimeAsync(2500));
        expect(app.get).toHaveBeenCalledTimes(3);
        if (codes.length === 3)
          await act(() => vi.advanceTimersByTimeAsync(2500));
        if (codes.length > 1 && codes.at(-1) !== 503) {
          expect(document.body).not.toHaveTextContent("강하린");
          expect(screen.getByRole("alert")).toHaveTextContent("로그인");
          await act(() => vi.advanceTimersByTimeAsync(10000));
          expect(app.get).toHaveBeenCalledTimes(codes.length + 1);
          await act(async () => {
            fireEvent.focus(window);
          });
          if (codes.at(-1) !== 401) {
            // 400·403·409에서는 로그인 안내로 마치고 자동 갱신도 멈춘다.
            expect(app.get).toHaveBeenCalledTimes(codes.length + 1);
            return;
          }
          expect(app.get).toHaveBeenCalledTimes(codes.length + 2);
        }
        expect(document.body).toHaveTextContent("강하린");
        expect(screen.queryByText("로그인 확인이 필요합니다.")).toBeNull();
        if (codes.at(-1) === 503) expect(app.get).toHaveBeenCalledTimes(4);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it.each([400, 403, 409, 503])(
    "상태 읽기 %i — 같은 거절은 멈추고 일시 장애만 다시 읽는다",
    async (status) => {
      const app = assignedSource();
      app.get
        .mockResolvedValueOnce({
          ...view,
          assignmentId: OTHER,
          photos: [],
          readings: [],
          job: { kind: "grade", startedAt: new Date().toISOString() },
        })
        .mockRejectedValue(new ScanRequestError("상태 거절", status));
      vi.useFakeTimers();
      try {
        render(
          <ScanApp
            destination={{
              a: OTHER,
              submission: view.id,
              page: 1,
              part: "student",
            }}
            source={app}
          />,
        );
        await act(() => vi.advanceTimersByTimeAsync(0));
        await act(() => vi.advanceTimersByTimeAsync(3900));
        expect(app.get).toHaveBeenCalledTimes(status === 503 ? 3 : 2);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it("shows persisted queue waiting without a busy error or automatic retry POST", async () => {
    const job = vi.fn();
    const queued = {
      ...view,
      state: "read" as const,
      job: {
        kind: "read" as const,
        startedAt: "2026-11-25T00:00:00Z",
        waiting: true,
      },
    };
    const appSource = {
      ...scanSource,
      issue: vi.fn().mockResolvedValue({
        id: view.printedSheetId,
        role: "student",
        title: "개념 백지",
        pageCount: 1,
        snapshot: view.snapshot,
        students: [view.student],
      }),
      get: vi.fn().mockResolvedValue(queued),
      photoUrl: source.photoUrl,
      job,
    };
    render(
      <ScanApp
        destination={{
          p: view.printedSheetId,
          page: 1,
          part: "student",
          submission: view.id,
        }}
        source={appSource}
      />,
    );
    expect(
      await screen.findByText(/앞선 요청을 기다리고 있습니다/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "중단된 처리 이어가기" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(job).not.toHaveBeenCalled();
  });
  it("floats a spinning progress card in the middle while the answer is graded", async () => {
    // 원장님 2026-12-02 «분석중일때 무슨 작업이 진행중인지 화면가운데 로딩 프로그레스».
    const grading = {
      ...view,
      job: { kind: "grade" as const, startedAt: new Date().toISOString() },
    };
    render(
      <ScanApp
        destination={{
          p: view.printedSheetId,
          page: 1,
          part: "student",
          submission: view.id,
        }}
        source={{
          ...scanSource,
          issue: vi.fn().mockResolvedValue({
            id: view.printedSheetId,
            role: "student",
            title: "개념 백지",
            pageCount: 1,
            snapshot: view.snapshot,
            students: [view.student],
          }),
          get: vi.fn().mockResolvedValue(grading),
          photoUrl: source.photoUrl,
          job: vi.fn(),
        }}
      />,
    );
    const label = await screen.findByText("답을 채점하는 중");
    const card = label.closest("[role=status]")!;
    expect(card).toHaveTextContent("화면을 떠나도 계속됩니다.");
    expect(card.previousElementSibling).toHaveAttribute("aria-hidden", "true");
  });

  it("stops a photo whose corner marks were cut off with a loud retake card, and can still go ahead", async () => {
    // 원장님 2026-12-02 «촬영시에 모서리를 촬영해야한다고 경고 · 확 눈에 띄어야».
    const capturing = {
      ...view,
      state: "capturing" as const,
      photos: [],
      readings: [],
    };
    const photo = vi
      .fn()
      .mockRejectedValueOnce(new ScanRequestError(SCAN_CORNERS_MISSING, 400))
      .mockResolvedValueOnce({ page: 1 });
    const { container } = render(
      <ScanApp
        destination={{
          p: view.printedSheetId,
          page: 1,
          part: "student",
          submission: view.id,
        }}
        source={{
          ...scanSource,
          issue: vi.fn().mockResolvedValue({
            id: view.printedSheetId,
            role: "student",
            title: "개념 백지",
            pageCount: 1,
            snapshot: view.snapshot,
            students: [view.student],
          }),
          get: vi.fn().mockResolvedValue(capturing),
          photoUrl: source.photoUrl,
          photo,
          job: vi.fn(),
        }}
      />,
    );
    expect(
      await screen.findByText(
        "네 모서리의 작은 네모가 모두 사진에 들어와야 합니다.",
      ),
    ).toBeVisible();
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    fireEvent.change(
      container.querySelector('input[aria-label="카메라 사진"]')!,
      {
        target: { files: [file] },
      },
    );
    const card = await screen.findByRole("alertdialog");
    expect(card).toHaveTextContent(
      "모서리 네모가 사진에 다 들어오지 않았습니다",
    );
    expect(screen.queryByRole("alert")).toBeNull();
    // 원장님 2026-12-03: 표식 넷이 아니면 올리지 않는다 — 다시 찍기 · 닫기뿐이다.
    expect(screen.queryByRole("button", { name: "이대로 올리기" })).toBeNull();
    expect(screen.getByRole("button", { name: "다시 찍기" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(photo).toHaveBeenCalledTimes(1);
    expect(photo.mock.calls[0][1]).not.toHaveProperty("allowUnmatched");
  });

  it("opens the one half-taken answer when a teacher scans a page 2 QR, instead of the first screen", async () => {
    // 원장님 2026-12-04 «전혀 이어서 찍기가 되지 않고 첫화면부터».
    const capturing = {
      ...view,
      role: "teacher" as const,
      state: "capturing" as const,
      photos: [],
      readings: [],
    };
    const entry = (id: string, state: "capturing" | "graded") => ({
      id,
      studentId: view.student.id,
      studentName: "학생",
      state,
      createdAt: "2026-12-04T04:44:51.000Z",
    });
    const issue = (submissions: ReturnType<typeof entry>[]) =>
      vi.fn().mockResolvedValue({
        id: view.printedSheetId,
        role: "teacher",
        title: "개념 백지",
        pageCount: 2,
        students: [],
        hasMoreStudents: false,
        submissions,
      });
    const get = vi.fn().mockResolvedValue(capturing);
    const replace = vi.spyOn(window.history, "replaceState");
    const { unmount } = render(
      <ScanApp
        destination={{ p: view.printedSheetId, page: 2, part: "student" }}
        source={{
          ...scanSource,
          issue: issue([entry(view.id, "capturing"), entry(OTHER, "graded")]),
          get,
          photoUrl: source.photoUrl,
        }}
      />,
    );
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith(view.id, expect.anything()),
    );
    expect(
      await screen.findByRole("button", { name: "다른 답안 보기" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "1쪽 찍기" })).toBeNull();
    expect(String(replace.mock.calls.at(-1)?.[2])).toContain(
      `submission=${view.id}`,
    );
    unmount();

    // 둘 이상이면 고르게 한다 — 펼친 목록에서 «이어 찍기».
    get.mockClear();
    render(
      <ScanApp
        destination={{ p: view.printedSheetId, page: 2, part: "student" }}
        source={{
          ...scanSource,
          issue: issue([
            entry(view.id, "capturing"),
            entry(OTHER, "capturing"),
          ]),
          get,
          photoUrl: source.photoUrl,
          nameGet: vi.fn(),
        }}
      />,
    );
    expect(
      await screen.findAllByRole("button", { name: "이어 찍기" }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("button", { name: "이어 찍기" })[0],
    ).toBeVisible();
    expect(get).not.toHaveBeenCalled();
  });

  it("tells the person at the camera why a photo was refused, in a card over the screen", async () => {
    // 원장님 2026-12-04 «왜 거절되었는지 촬영하는 사용자 입장에선 이유도 알 수 없는데» —
    // 2쪽이 세 번 거절됐는데 이유 줄은 화면 맨 위(찍기 단추 위로 밀려 안 보이는 자리)에만 있었다.
    const capturing = {
      ...view,
      state: "capturing" as const,
      photos: [],
      readings: [],
    };
    const reason =
      "사진 속 QR을 읽지 못했습니다. QR과 네 모서리가 모두 보이게 다시 찍어 주세요.";
    const photo = vi.fn().mockRejectedValue(new ScanRequestError(reason, 400));
    const { container } = render(
      <ScanApp
        destination={{
          p: view.printedSheetId,
          page: 1,
          part: "student",
          submission: view.id,
        }}
        source={{
          ...scanSource,
          issue: vi.fn().mockResolvedValue({
            id: view.printedSheetId,
            role: "student",
            title: "개념 백지",
            pageCount: 1,
            snapshot: view.snapshot,
            students: [view.student],
          }),
          get: vi.fn().mockResolvedValue(capturing),
          photoUrl: source.photoUrl,
          photo,
          job: vi.fn(),
        }}
      />,
    );
    await screen.findByText(
      "네 모서리의 작은 네모가 모두 사진에 들어와야 합니다.",
    );
    fireEvent.change(
      container.querySelector('input[aria-label="카메라 사진"]')!,
      { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } },
    );
    const card = await screen.findByRole("alertdialog");
    expect(card).toHaveTextContent("사진을 저장하지 못했습니다");
    expect(card).toHaveTextContent(reason);
    expect(screen.getByRole("button", { name: "다시 찍기" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    // 닫은 뒤에도 이유는 화면에 남는다.
    expect(screen.getByRole("alert")).toHaveTextContent(reason);
  });

  it("opens a confidently read field from the photo and lets a failed draft be discarded", async () => {
    const ref = createRef<{ focus: (slotId: string) => void }>();
    const onDirty = vi.fn();
    const save = vi
      .fn()
      .mockRejectedValue(new Error("최신 답안을 다시 확인해 주세요."));
    render(
      <ScanAnswers
        ref={ref}
        view={{
          ...view,
          readings: [
            { ...view.readings[0], status: "read", text: "원래 읽은 글" },
          ],
        }}
        page={1}
        busy={false}
        save={save}
        onDirty={onDirty}
      />,
    );
    expect(screen.getByLabelText("종이에 쓴 답")).not.toBeVisible();
    act(() => ref.current!.focus("s1"));
    await waitFor(() =>
      expect(screen.getByLabelText("종이에 쓴 답")).toHaveFocus(),
    );
    fireEvent.change(screen.getByLabelText("종이에 쓴 답"), {
      target: { value: "고친 글" },
    });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "입력 되돌리기" }));
    expect(screen.getByLabelText("종이에 쓴 답")).toHaveValue("원래 읽은 글");
    expect(onDirty).toHaveBeenLastCalledWith("s1", false);
    expect(save).toHaveBeenCalledTimes(1);
  });
  it("submits blank versus review without inventing text, and offers numerical input assistance", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<ScanAnswers view={view} page={1} busy={false} save={save} />);
    fireEvent.click(screen.getByRole("button", { name: "종이에도 빈칸" }));
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({
        resolution: "blank",
        text: "",
        readId: view.readings[0].id,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "확인하기 어려움" }));
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ resolution: "review", text: "" }),
    );
    fireEvent.change(screen.getByLabelText("입력 보조"), {
      target: { value: "fraction" },
    });
    fireEvent.change(screen.getByLabelText("분자"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("분모"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "답에 넣기" }));
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(save).toHaveBeenLastCalledWith(
        expect.objectContaining({ resolution: "text", text: "1/2" }),
      ),
    );
    expect(screen.queryByText("정답")).not.toBeInTheDocument();
  });
  it("does not paint any overlay for uncertain registration", async () => {
    const { container } = render(
      <ScanPhoto
        photo={view.photos[0]}
        submissionId={view.id}
        numbers={new Map([["s1", 1]])}
        source={source}
      />,
    );
    await screen.findByAltText("1쪽 답안 사진");
    expect(container.querySelector("[data-scan-overlay]")).toBeNull();
    expect(screen.getByText(/번호를 표시하지 않습니다/)).toBeInTheDocument();
  });
  it("publishes ordered marks and reasons without total scores or student correction controls", () => {
    const result = {
      ...view,
      state: "graded" as const,
      grades: [
        {
          id: "00000000-0000-4000-8000-000000000006",
          targetId: "t1",
          page: 1,
          questionId: "q1",
          slotIds: ["s1"],
          unit: "문항" as const,
          label: "partial" as const,
          reason: "대응하는 변의 길이를 더 설명해야 합니다.",
          directlyEntered: true,
          origin: "model" as const,
          modelRowMissing: false,
          manualReview: false,
          sequence: 1,
          at: "2026-11-25T00:00:00.000Z",
        },
      ],
    };
    render(
      <ScanResults
        view={result}
        busy={false}
        source={source}
        save={vi.fn()}
        onPage={vi.fn()}
      />,
    );
    expect(screen.getByText(result.grades[0].reason)).toBeInTheDocument();
    // ○ · △ · × 는 글자가 아니라 색연필 자국 — 개수 줄의 글은 낱말과 수만
    expect(screen.getByText("일부 충족 1문항")).toBeInTheDocument();
    expect(
      screen
        .getByText("일부 충족 1문항")
        .querySelector('[data-pencil="partial"]'),
    ).not.toBeNull();
    expect(screen.queryByText(/종합 점수|— 점/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "판정 고치기" }),
    ).not.toBeInTheDocument();
  });
});

it("shows written-name mismatch and linkage method in teacher results", () => {
  render(
    <ScanResults
      view={{
        ...view,
        role: "teacher",
        state: "graded",
        writtenName: {
          text: "김다른",
          status: "read",
          result: "mismatch",
          method: "student-account",
        },
      }}
      busy={false}
      source={source}
      save={async () => {}}
      onPage={() => {}}
    />,
  );
  expect(screen.getByText(/김다른/)).toBeTruthy();
  expect(screen.getByText(/학생 계정으로 제출$/)).toBeTruthy();
  expect(screen.getByText(/이 학생과 다릅니다/)).toBeTruthy();
});

it("shows the student only the pen-marked photo, full width, once the photo matched and markup exists", async () => {
  // 원장님 2026-12-03 «사진 위에 펜으로 그린 것처럼 첨삭된 화면만 보여 주면 된다» — 문항 아래 빨간 글 목록이 아니다.
  const matched = {
    ...view,
    state: "graded" as const,
    photos: [
      {
        ...view.photos[0],
        registration: {
          version: 1 as const,
          status: "matched" as const,
          transform: [1000 / 210, 0, 0, 0, 1400 / 297, 0, 0, 0, 1],
          qrErrorMm: 0,
          slots: [
            {
              slotId: "s1",
              points: [
                { x: 0.1, y: 0.2 },
                { x: 0.9, y: 0.2 },
                { x: 0.9, y: 0.3 },
                { x: 0.1, y: 0.3 },
              ],
            },
          ],
        },
      },
    ],
    grades: [
      {
        id: "00000000-0000-4000-8000-000000000006",
        targetId: "t1",
        page: 1,
        questionId: "q1",
        slotIds: ["s1"],
        unit: "문항" as const,
        label: "partial" as const,
        reason: "대응하는 변의 길이를 더 설명해야 합니다.",
        directlyEntered: false,
        origin: "model" as const,
        modelRowMissing: false,
        manualReview: false,
        sequence: 1,
        at: "2026-11-25T00:00:00.000Z",
      },
    ],
  };
  const markup = vi.fn().mockResolvedValue({
    targets: [
      {
        gradeId: "00000000-0000-4000-8000-000000000006",
        notes: [
          {
            id: "00000000-0000-4000-8000-000000000007",
            slotId: "s1",
            say: "변의 길이를 비교해 보세요.",
          },
        ],
      },
    ],
  });
  render(
    <ScanResults
      view={matched}
      busy={false}
      source={{ ...source, markup }}
      save={vi.fn()}
      onPage={vi.fn()}
    />,
  );
  const photos = await screen.findByLabelText("첨삭한 답안 사진");
  expect(await screen.findByAltText("1쪽 촬영 사진")).toBeVisible();
  await waitFor(() => expect(photos.querySelector("svg")).toBeTruthy());
  expect(screen.queryByText("뜻을 쓰시오.")).toBeNull();
  expect(screen.queryByText(matched.grades[0].reason)).toBeNull();
  expect(screen.queryByRole("button", { name: /사진 대조/ })).toBeNull();
});

it("puts each page's «확인 필요» reasons under that page's photo for the student — printed number, box name first, one closing line per page", async () => {
  // 원장님 2026-12-07 «학생 화면에도 까닭 넣어줘» → 리드 · Codex 협의 B(사진 바로 아래 · 늘 펼침).
  const id = (n: number) =>
    `00000000-0000-4000-8000-0000000002${String(n).padStart(2, "0")}`;
  const matchedPhoto = (page: number) => ({
    ...view.photos[0],
    id: id(page),
    page,
    registration: {
      version: 1 as const,
      status: "matched" as const,
      transform: [1000 / 210, 0, 0, 0, 1400 / 297, 0, 0, 0, 1],
      qrErrorMm: 0,
      slots: [],
    },
  });
  const read = (
    n: number,
    slotId: string,
    status: "read" | "uncertain" | "unreadable",
    text: string,
    tags: ("faint" | "red-overlap")[] | null,
  ) => ({
    id: id(10 + n),
    slotId,
    photoId: id(1),
    status,
    text,
    tags,
  });
  const grade = (
    n: number,
    page: number,
    questionId: string,
    slotIds: string[],
    patch: object = {},
  ) => ({
    id: id(20 + n),
    targetId: `t${n}`,
    page,
    questionId,
    slotIds,
    unit: "문항" as const,
    label: "review" as const,
    reason: "읽은 답을 확인해야 합니다.",
    directlyEntered: false,
    origin: "rule" as const,
    modelRowMissing: false,
    manualReview: false,
    sequence: n,
    at: "2026-12-07T00:00:00.000Z",
    ...patch,
  });
  const twoPages = {
    ...view,
    state: "graded" as const,
    snapshot: {
      ...view.snapshot,
      pageCount: 2,
      pages: [
        view.snapshot.pages[0],
        {
          number: 2,
          form: "term" as const,
          questions: [
            { id: "q2", number: 7, prompt: "참인지 쓰시오." },
            { id: "q3", number: 8, prompt: "참인지 쓰시오." },
          ],
          slots: [
            {
              id: "s2",
              questionId: "q2",
              kind: "answer" as const,
              label: "○× 표시",
            },
            {
              id: "s3",
              questionId: "q2",
              kind: "answer" as const,
              label: "까닭 줄 전체",
            },
            {
              id: "s4",
              questionId: "q3",
              kind: "answer" as const,
              label: "○× 표시",
            },
          ],
        },
      ],
    },
    photos: [matchedPhoto(1), matchedPhoto(2)],
    readings: [
      read(1, "s1", "uncertain", "x=4", ["faint"]),
      read(2, "s2", "unreadable", "", ["red-overlap"]),
      read(3, "s3", "read", "까닭", null),
      read(4, "s4", "read", "○", null),
    ],
    grades: [
      grade(1, 1, "q1", ["s1"]),
      grade(2, 2, "q2", ["s2"]),
      grade(3, 2, "q2", ["s3"], {
        manualReview: true,
        origin: "model",
        reason: "자유 서술은 교사가 확인해야 합니다.",
      }),
      grade(4, 2, "q3", ["s4"], {
        label: "correct",
        origin: "model",
        reason: "맞습니다.",
      }),
    ],
  };
  render(
    <ScanResults
      view={twoPages}
      busy={false}
      source={{ ...source, markup: vi.fn().mockResolvedValue({ targets: [] }) }}
      save={vi.fn()}
      onPage={vi.fn()}
    />,
  );
  const first = await screen.findByAltText("1쪽 촬영 사진");
  const second = screen.getByAltText("2쪽 촬영 사진");
  const blocks = [
    ...document.querySelectorAll("[data-review-why]"),
  ] as HTMLElement[];
  expect(blocks).toHaveLength(2);
  // 사진 → 그 쪽의 까닭 → 다음 쪽 사진(화면 읽기 순서도 같다)
  const follows = (a: Node, b: Node) =>
    !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  expect(
    follows(first, blocks[0]) &&
      follows(blocks[0], second) &&
      follows(second, blocks[1]),
  ).toBe(true);
  const linesOf = (block: HTMLElement) =>
    [...block.querySelectorAll("p")].map((p) => p.textContent);
  expect(linesOf(blocks[0])).toEqual([
    "문항 1 · 확인 필요",
    "답 — 글씨를 확실히 읽지 못했습니다(흐림). 읽은 글 «x=4»",
    "선생님이 사진을 보고 판정합니다.",
  ]);
  // 같은 문항의 두 판정은 한 머리 아래 · 맞은 문항(8번)은 없다 · 확인 번호는 학생 사진 화면에 없다
  expect(linesOf(blocks[1])).toEqual([
    "문항 7 · 확인 필요",
    "○× 표시 — 쓴 글을 읽지 못했습니다(빨간 글씨와 겹침).",
    "자유 서술은 교사가 확인해야 합니다.",
    "선생님이 사진을 보고 판정합니다.",
  ]);
  expect(document.body.textContent).not.toContain("확인 번호");
  for (const block of blocks) {
    expect(within(block).queryByRole("button")).toBeNull();
    expect(within(block).queryByRole("link")).toBeNull();
  }
  // 첨삭 사진만 보이는 짜임은 그대로 — 문항 카드 · 판정 글 목록은 없다
  expect(screen.queryByText("참인지 쓰시오.")).toBeNull();
  expect(screen.queryByText("맞습니다.")).toBeNull();
});

it("adds nothing under the student's photo when no question on that page needs checking", async () => {
  render(
    <ScanResults
      view={{
        ...view,
        state: "graded",
        photos: [
          {
            ...view.photos[0],
            registration: {
              version: 1,
              status: "matched",
              transform: [1000 / 210, 0, 0, 0, 1400 / 297, 0, 0, 0, 1],
              qrErrorMm: 0,
              slots: [],
            },
          },
        ],
        grades: [
          {
            id: "00000000-0000-4000-8000-000000000006",
            targetId: "t1",
            page: 1,
            questionId: "q1",
            slotIds: ["s1"],
            unit: "문항",
            label: "partial",
            reason: "까닭이 빠졌습니다.",
            directlyEntered: false,
            origin: "model",
            modelRowMissing: false,
            manualReview: false,
            sequence: 1,
            at: "2026-12-07T00:00:00.000Z",
          },
        ],
      }}
      busy={false}
      source={{ ...source, markup: vi.fn().mockResolvedValue({ targets: [] }) }}
      save={vi.fn()}
      onPage={vi.fn()}
    />,
  );
  expect(await screen.findByAltText("1쪽 촬영 사진")).toBeVisible();
  expect(document.querySelector("[data-review-why]")).toBeNull();
  expect(screen.queryByText("선생님이 사진을 보고 판정합니다.")).toBeNull();
});

describe("the in-app camera inside the scan screen", () => {
  const capturePage = (number: number) => ({
    number,
    width: 210 as const,
    height: 297 as const,
    markers: [
      { id: "tl" as const, x: 6.5, y: 6.5 },
      { id: "tr" as const, x: 203.5, y: 6.5 },
      { id: "br" as const, x: 203.5, y: 290.5 },
      { id: "bl" as const, x: 6.5, y: 290.5 },
    ],
    qr: { x: 176.77, y: 6.35, width: 20, height: 20 },
  });
  const corners = [
    { x: 5, y: 5 },
    { x: 95, y: 5 },
    { x: 95, y: 135 },
    { x: 5, y: 135 },
  ];
  const twoPages = {
    ...view.snapshot,
    pageCount: 2,
    pages: [
      view.snapshot.pages[0],
      {
        number: 2,
        form: "term" as const,
        questions: [{ id: "q2", number: 2, prompt: "뜻을 쓰시오." }],
        slots: [
          { id: "s2", questionId: "q2", kind: "answer" as const, label: "답" },
        ],
      },
    ],
  };
  const issue = (role: "student" | "teacher") => ({
    id: view.printedSheetId,
    role,
    title: "개념 백지",
    pageCount: 2,
    capture: [capturePage(1), capturePage(2)],
    students: [view.student],
    hasMoreStudents: false,
    submissions: [],
  });
  const photoOf = (page: number) => ({
    ...view.photos[0],
    id: `00000000-0000-4000-8000-00000000010${page}`,
    page,
  });
  function liveCamera() {
    let now: { page: number | null; ready: boolean } = {
      page: null,
      ready: false,
    };
    return {
      show: (page: number) => {
        now = { page, ready: true };
      },
      props: {
        available: true,
        interval: 5,
        open: vi.fn(async () => ({
          frame: () => ({
            small: { data: new Uint8ClampedArray(4), width: 100, height: 140 },
            scale: 1,
            crop: () => ({
              image: { data: new Uint8ClampedArray(4), width: 1, height: 1 },
              x: 0,
              y: 0,
            }),
          }),
          shot: async () => new File(["x"], "shot.jpg", { type: "image/jpeg" }),
          stop: vi.fn(),
        })),
        read: () => ({
          corners: now.page ? corners : [null, null, null, null],
          qr: now.page ? ("read" as const) : ("unchecked" as const),
          page: now.page,
          ready: now.ready,
          paper: now.page ? corners : null,
        }),
      },
    };
  }

  it("배정 학생을 확인할 때 카메라 뒤의 화면은 잠그고, 잘못된 종이는 제출 없이 멈춘다", async () => {
    const camera = liveCamera(),
      app = assignedSource();
    app.assignment.mockResolvedValue({
      ...issue("teacher"),
      assignment: {
        id: OTHER,
        kind: "assigned",
        ordinal: 1,
        className: "솔빛반",
      },
      students: [{ ...view.student, name: "강하린", className: "솔빛반" }],
    });
    render(
      <ScanApp
        destination={{ a: OTHER, page: 1, part: "student" }}
        source={app}
        liveCamera={camera.props}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "답안 촬영 시작" }),
    );
    const dialog = await screen.findByRole("dialog", { name: /쪽 찍기/ });
    expect(dialog).toHaveTextContent("강하린 · 솔빛반");
    expect(dialog).toHaveTextContent("배정 01");
    expect(
      screen.getAllByRole("button", { name: "다른 학생 지면" }),
    ).toHaveLength(1);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "다른 학생 지면" }),
    );
    expect(await screen.findByText(/본인 지면이나 여분/)).toBeInTheDocument();
    expect(app.start).not.toHaveBeenCalled();
    expect(app.nameStart).not.toHaveBeenCalled();
  });
  it("카메라에서 사진이 거절된 뒤 닫으면 빈 제출만 취소한다", async () => {
    const camera = liveCamera(),
      app = assignedSource();
    app.assignment.mockResolvedValue({
      ...issue("teacher"),
      assignment: {
        id: OTHER,
        kind: "assigned",
        ordinal: 1,
        className: "솔빛반",
      },
    });
    const photo = vi.fn().mockRejectedValue(new Error("다시 찍어 주세요."));
    render(
      <ScanApp
        destination={{ a: OTHER, page: 1, part: "student" }}
        source={{ ...app, photo }}
        liveCamera={camera.props}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "답안 촬영 시작" }),
    );
    const dialog = await screen.findByRole("dialog", { name: /쪽 찍기/ });
    act(() => camera.show(1));
    const shutter = () => screen.getByRole("button", { name: /^찍기/ });
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() => expect(photo).toHaveBeenCalledOnce());
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(app.cancelEmpty).toHaveBeenCalledExactlyOnceWith(view.id, OTHER),
    );
    expect(
      await screen.findByRole("button", { name: "답안 촬영 시작" }),
    ).toBeEnabled();
  });
  it("takes page after page without closing, each saved against the latest revision", async () => {
    const camera = liveCamera();
    const capturing = {
      ...view,
      snapshot: twoPages,
      state: "capturing" as const,
      photos: [],
      readings: [],
    };
    const get = vi
      .fn()
      .mockResolvedValueOnce(capturing)
      .mockResolvedValueOnce({
        ...capturing,
        revision: 4,
        photos: [photoOf(1)],
      })
      .mockResolvedValue({
        ...capturing,
        revision: 5,
        photos: [photoOf(1), photoOf(2)],
      });
    const photo = vi
      .fn()
      .mockResolvedValueOnce({ page: 1 })
      .mockResolvedValueOnce({ page: 2 });
    render(
      <ScanApp
        destination={{
          p: view.printedSheetId,
          page: 1,
          part: "student",
          submission: view.id,
        }}
        source={{
          ...scanSource,
          issue: vi.fn().mockResolvedValue(issue("student")),
          get,
          photo,
          photoUrl: source.photoUrl,
          job: vi.fn(),
        }}
        liveCamera={camera.props}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "사진 찍기" }));
    const dialog = await screen.findByRole("dialog", { name: /쪽 찍기/ });
    act(() => camera.show(1));
    const shutter = () => screen.getByRole("button", { name: /^찍기/ });
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() => expect(dialog).toHaveTextContent("1쪽을 저장했습니다"));
    expect(photo.mock.calls[0][1]).toMatchObject({ revision: 3 });
    act(() => camera.show(2));
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(photo.mock.calls[1][1]).toMatchObject({ revision: 4 });
  });

  it("reads the name from page 1, holds page 2 until the student is found, then saves it", async () => {
    const camera = liveCamera();
    const linked = "00000000-0000-4000-8000-000000000077";
    const nameStart = vi
      .fn()
      .mockResolvedValue({ id: "00000000-0000-4000-8000-000000000066" });
    const nameGet = vi.fn().mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000066",
      printedSheetId: view.printedSheetId,
      submissionId: linked,
      job: null,
      lastError: null,
      writtenName: { text: "학생", status: "read" },
      result: "exact",
      suggestion: null,
      students: [],
      hasMoreStudents: false,
    });
    const afterLink = {
      ...view,
      id: linked,
      role: "teacher" as const,
      snapshot: twoPages,
      state: "capturing" as const,
      photos: [photoOf(1)],
      readings: [],
    };
    const get = vi
      .fn()
      .mockResolvedValueOnce(afterLink)
      .mockResolvedValue({
        ...afterLink,
        revision: 4,
        photos: [photoOf(1), photoOf(2)],
      });
    const photo = vi.fn().mockResolvedValue({ page: 2 });
    render(
      <ScanApp
        destination={{ p: view.printedSheetId, page: 1, part: "student" }}
        source={{
          ...scanSource,
          issue: vi.fn().mockResolvedValue(issue("teacher")),
          get,
          photo,
          nameStart,
          nameGet,
          photoUrl: source.photoUrl,
          job: vi.fn(),
        }}
        liveCamera={camera.props}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "1쪽 찍기" }));
    const dialog = await screen.findByRole("dialog", { name: /쪽 찍기/ });
    const shutter = () => screen.getByRole("button", { name: /^찍기/ });
    act(() => camera.show(2));
    await waitFor(() =>
      expect(dialog).toHaveTextContent("1쪽부터 찍어 주세요"),
    );
    expect(shutter()).toBeDisabled();
    act(() => camera.show(1));
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() => expect(nameStart).toHaveBeenCalledTimes(1));
    act(() => camera.show(2));
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    // 이름 읽기가 학생을 찾으면 담아 둔 2쪽을 그 답안에 올린다
    await waitFor(() => expect(photo).toHaveBeenCalledTimes(1));
    expect(photo.mock.calls[0][0]).toBe(linked);
    expect(nameStart).toHaveBeenCalledTimes(1);
  });
});

describe("results in two tabs — 사진 | 첨삭 (원장님 2026-12-04)", () => {
  const graded = (role: "teacher" | "student") => ({
    ...view,
    role,
    state: "graded" as const,
    writtenName: {
      text: "학생",
      status: "read" as const,
      result: "matched" as const,
      method: "name-exact" as const,
    },
    photos: [
      {
        ...view.photos[0],
        registration: {
          version: 1 as const,
          status: "matched" as const,
          transform: [1, 0, 0, 0, 1, 0, 0, 0, 1],
          qrErrorMm: 0.2,
          slots: [
            {
              slotId: "s1",
              points: [
                { x: 0.1, y: 0.2 },
                { x: 0.9, y: 0.2 },
                { x: 0.9, y: 0.3 },
                { x: 0.1, y: 0.3 },
              ],
            },
          ],
        },
      },
    ],
    readings: [
      {
        ...view.readings[0],
        status: "read" as const,
        text: "같은 수를 더한다",
      },
    ],
    grades: [
      {
        id: "00000000-0000-4000-8000-000000000006",
        targetId: "t1",
        page: 1,
        questionId: "q1",
        slotIds: ["s1"],
        unit: "문항" as const,
        label: "review" as const,
        reason: "읽은 답을 확인해야 합니다.",
        directlyEntered: false,
        origin: "rule" as const,
        modelRowMissing: false,
        manualReview: false,
        sequence: 1,
        at: "2026-11-25T00:00:00.000Z",
      },
    ],
  });
  const mount = (role: "teacher" | "student") =>
    render(
      <ScanResults
        view={graded(role)}
        busy={false}
        source={source}
        save={vi.fn()}
        onPage={vi.fn()}
      />,
    );

  it("opens the teacher on 첨삭 and the student on 사진, with one count line on top", () => {
    mount("teacher");
    expect(screen.getByRole("tab", { name: /첨삭/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("tab", { name: "첨삭 · 확인 필요 1" }),
    ).toBeVisible();
    expect(screen.getByText("확인 필요 1문항")).toBeInTheDocument();
    // 이름이 맞으면 한 줄 — 회색 상자를 띄우지 않는다
    expect(
      screen.getByText("종이의 이름 학생 · 이름으로 찾음"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/○ 충족 · △ 일부 충족/)).toBeNull();
    expect(
      screen.queryByRole("button", { name: "확인 필요 첫 항목으로" }),
    ).toBeNull();
    // 학생 답을 카드 위쪽에
    expect(screen.getAllByText("같은 수를 더한다")[0]).toBeVisible();
    cleanup();
    mount("student");
    expect(screen.getByRole("tab", { name: "사진" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByText("종이의 이름 학생 · 이름으로 찾음")).toBeNull();
  });

  it("says on a «확인 필요» card which box was unsure and why, then what to do (원장님 2026-12-07)", () => {
    const doubtful = (role: "teacher" | "student") => {
      const base = graded(role);
      return {
        ...base,
        readings: [
          { ...base.readings[0], status: "uncertain" as const, text: "○" },
        ],
      };
    };
    const show = (role: "teacher" | "student") =>
      render(
        <ScanResults
          view={doubtful(role)}
          busy={false}
          source={source}
          save={vi.fn()}
          onPage={vi.fn()}
        />,
      );
    show("teacher");
    const why = document.querySelector("[data-review-why]")!;
    expect(why).toHaveTextContent(
      "확인 번호 1 · 답 — 글씨를 확실히 읽지 못했습니다. 읽은 글 «○»",
    );
    expect(why).toHaveTextContent("사진에서 보고 판정을 고르세요.");
    // 뭉뚱그린 자리표 글은 까닭 자리에 다시 쓰지 않는다
    expect(why).not.toHaveTextContent("읽은 답을 확인해야 합니다.");
    cleanup();
    show("student");
    fireEvent.click(screen.getByRole("tab", { name: /첨삭/ }));
    expect(document.querySelector("[data-review-why]")).toHaveTextContent(
      "선생님이 사진을 보고 판정합니다.",
    );
  });

  it("marks each card's question number with the red pencil, like grading on paper (원장님 «채점을 색연필화»)", () => {
    const base = graded("teacher");
    const marks = (["correct", "partial", "incorrect"] as const).map(
      (label, i) => ({
        ...base.grades[0],
        id: `00000000-0000-4000-8000-00000000001${i}`,
        targetId: `t-${label}`,
        label,
      }),
    );
    render(
      <ScanResults
        view={{ ...base, grades: [...marks, base.grades[0]] }}
        busy={false}
        source={source}
        save={vi.fn()}
        onPage={vi.fn()}
      />,
    );
    const notes = document.getElementById("scan-result-notes")!;
    expect(notes).toBeVisible();
    for (const label of ["correct", "partial", "incorrect", "review"]) {
      const number = notes.querySelector(`h3 [data-grade="${label}"]`)!;
      // 번호 «1» 위에 그 판정의 색연필 자국 하나
      expect(number).toHaveTextContent(/^1$/);
      expect(
        number.querySelectorAll(`svg[data-pencil="${label}"]`),
      ).toHaveLength(1);
      expect(number.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
    // 판정은 낱말로 — 글자 ○ △ × 는 카드에 없다
    expect(
      [...notes.querySelectorAll("article header strong")].map(
        (el) => el.textContent,
      ),
    ).toEqual(["충족", "일부 충족", "미충족", "확인 필요"]);
    expect(notes.querySelector("article header")!.textContent).not.toMatch(
      /[○△×]/,
    );
    // 개수 줄도 같은 색연필
    expect(
      screen.getByText("충족 1문항").querySelector('[data-pencil="correct"]'),
    ).not.toBeNull();
    expect(
      screen
        .getByText("미충족 1문항")
        .querySelector('[data-pencil="incorrect"]'),
    ).not.toBeNull();
    // 사진 위 자국의 표지(data-verdict)는 카드 자국에 붙지 않는다
    expect(notes.querySelector("[data-verdict]")).toBeNull();
  });

  it("goes from a card to the photo and back to the same card", async () => {
    mount("teacher");
    fireEvent.click(
      screen.getByRole("button", { name: "1쪽 문항 1 사진에서 보기" }),
    );
    expect(screen.getByRole("tab", { name: "사진" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("1쪽 · 문항 1", { selector: "p" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "문항 1 첨삭으로" }));
    expect(screen.getByRole("tab", { name: /첨삭/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await waitFor(() =>
      expect(document.activeElement?.id).toBe("scan-grade-t1"),
    );
  });

  it("lets the teacher see the same page with and without the red pencil (원장님 «업로드된 사진 및 첨삭 사진»)", async () => {
    render(
      <ScanResults
        view={graded("teacher")}
        busy={false}
        source={{
          ...source,
          markup: vi.fn().mockResolvedValue({ targets: [] }),
        }}
        save={vi.fn()}
        onPage={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "사진" }));
    const inked = await screen.findByRole("button", { name: "첨삭 표시" });
    expect(inked).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(document.querySelector('[data-verdict="review"]')).not.toBeNull(),
    );
    fireEvent.click(screen.getByRole("button", { name: "제출 사진" }));
    expect(screen.getByRole("button", { name: "제출 사진" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(document.querySelector('[data-verdict="review"]')).toBeNull();
    expect(document.querySelector("img")).not.toBeNull();
  });

  it("does not offer the switch to the student — the student sees the marked page only", async () => {
    render(
      <ScanResults
        view={graded("student")}
        busy={false}
        source={{
          ...source,
          markup: vi.fn().mockResolvedValue({ targets: [] }),
        }}
        save={vi.fn()}
        onPage={vi.fn()}
      />,
    );
    await waitFor(() =>
      expect(document.querySelector('[data-verdict="review"]')).not.toBeNull(),
    );
    expect(screen.queryByRole("button", { name: "제출 사진" })).toBeNull();
  });

  it("switches tabs with the arrow keys", () => {
    mount("teacher");
    const notes = screen.getByRole("tab", { name: /첨삭/ });
    fireEvent.keyDown(notes, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "사진" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(document.getElementById("scan-result-notes")).not.toBeVisible();
  });
});
