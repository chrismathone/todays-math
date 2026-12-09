/**
 * 기출분석 ↔ 문제 추출(검토서 §6 A안 · 원장님 2026-12-07 «길의 모양»).
 * - 문제 추출의 [기출분석 하기] → «시험지 업로드» 양식이 그 파일을 붙인 채 열리고, 파일명에서 제목 · 학년 · 학교 · 연도 ·
 *   학기 · 시험 종류를 채운다(mathlab 규칙 그대로). 선생님이 [업로드]를 눌러야 올리고, 올린 시험지는 열리며 바로 분석한다. 한 번에 10개까지.
 * - 시험지 한 장의 [문제 추출로 열기] — 원본이 있으면 분석 상태와 상관없이 선다.
 * - 🔴 두 길은 «문제 추출»과 «기출분석»이 둘 다 켜진 계정에만 — 껍데기가 길을 넘기지 않으면 아무것도 안 보인다.
 * fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다).
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ExamPaperDetail,
  ExamPaperListResponse,
  ExamPaperStatus,
} from "@/contracts/examAnalysis.contract";
import ExamAnalysisView from "@/components/exam-analysis/ExamAnalysisView";

const listOf = (): ExamPaperListResponse => ({
  data: [
    {
      id: "p1",
      title: "가람중 2026 1학기 중간",
      grade: "중1",
      category: null,
      schoolName: "가람중",
      status: "COMPLETED",
      analysisStep: 4,
      createdAt: "2026-05-02T03:00:00.000Z",
      teacher: { id: "t1", name: "강사 가" },
      totalQuestions: 1,
      totalPoints: 5,
      commentary: "none",
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
    owners: [{ id: "t1", name: "강사 가" }],
    canUpload: true,
  },
});
const detailOf = (over: Partial<ExamPaperDetail> = {}): ExamPaperDetail => ({
  id: "p1",
  title: "가람중 2026 1학기 중간",
  grade: "중1",
  category: null,
  schoolName: "가람중",
  schoolId: null,
  examScope: null,
  examStats: null,
  fileType: "pdf",
  fileCount: 2,
  status: "COMPLETED",
  analysisStep: 4,
  errorMessage: null,
  createdAt: "2026-05-02T03:00:00.000Z",
  updatedAt: "2026-05-02T03:00:00.000Z",
  teacher: { id: "t1", name: "강사 가" },
  analysis: null,
  commentary: { state: "none", overallComment: null },
  ...over,
});

type Call = { url: string; method: string; body: unknown };
let calls: Call[] = [];
let detail: ExamPaperDetail = detailOf();
const ok = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

beforeEach(() => {
  calls = [];
  detail = detailOf();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call: Call = {
        url: String(input),
        method: init?.method ?? "GET",
        body:
          typeof init?.body === "string"
            ? JSON.parse(init.body)
            : (init?.body ?? null),
      };
      calls.push(call);
      if (call.method === "GET" && call.url.startsWith("/api/exam-analysis?"))
        return ok(listOf());
      if (call.method === "GET" && call.url === "/api/exam-analysis/p1")
        return ok({ data: detail });
      if (call.url === "/api/exam-analysis/signed-upload-urls")
        return ok({
          data: (call.body as { files: unknown[] }).files.map((_, i) => ({
            key: `exam-analysis/b/k${i}.pdf`,
            uploadUrl: `https://s.example/upload/${i}?token=t`,
            contentType: "application/pdf",
          })),
        });
      if (call.url.startsWith("https://s.example/"))
        return new Response("{}", { status: 200 });
      if (call.method === "POST" && call.url === "/api/exam-analysis")
        return ok({ data: { id: "p1" } }, 201);
      throw new Error(`fetch 대역에 없는 요청: ${call.method} ${call.url}`);
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const file = (name: string, type = "application/pdf") =>
  new File(["%PDF-1.7"], name, { type });
const uploadCalls = () =>
  calls.filter((c) => !c.url.startsWith("/api/exam-analysis?"));

describe("문제 추출 → 기출분석: 파일을 붙인 «시험지 업로드»", () => {
  it("넘겨받은 파일이 붙은 채 열리고 파일명에서 정보를 채운다 — [업로드]를 누르기 전에는 아무것도 올리지 않는다", async () => {
    render(
      <ExamAnalysisView
        initialUpload={[
          file("[가람중][2학년][중2-1][25-1-중간].pdf"),
          file("[가람중][2학년][중2-1][25-1-중간] (2).png", "image/png"),
        ]}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "시험지 업로드" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "[가람중][2학년][중2-1][25-1-중간].pdf 제거",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "[가람중][2학년][중2-1][25-1-중간] (2).png 제거",
      }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("예: 2025 1학기 중간고사")).toHaveValue(
      "가람중 2학년 중2-1 2025년 1학기 중간고사",
    );
    expect(screen.getByRole("combobox", { name: /학년/ })).toHaveValue("중2");
    expect(screen.getByPlaceholderText("선택 사항")).toHaveValue("가람중");
    expect(screen.getByRole("combobox", { name: "연도" })).toHaveValue("2025");
    expect(screen.getByRole("combobox", { name: "학기" })).toHaveValue("1");
    expect(screen.getByRole("combobox", { name: "시험 종류" })).toHaveValue(
      "MIDTERM",
    );
    expect(
      screen.getByText(
        "파일명에서 정보를 자동으로 감지했습니다. 필요시 수정하세요.",
      ),
    ).toBeInTheDocument();
    expect(uploadCalls()).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "업로드" }));
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.method === "POST" && c.url === "/api/exam-analysis",
        ),
      ).toBe(true),
    );
    const sign = calls.find(
      (c) => c.url === "/api/exam-analysis/signed-upload-urls",
    )!;
    expect(
      (sign.body as { files: { name: string }[] }).files.map((f) => f.name),
    ).toEqual([
      "[가람중][2학년][중2-1][25-1-중간].pdf",
      "[가람중][2학년][중2-1][25-1-중간] (2).png",
    ]);
    // 올리기 요청 자체는 분석을 부르지 않는다 — 분석은 만든 시험지 화면이 열리며 시작한다(원장님 2026-12-08 «업로드하면 바로 분석»)
    const created = calls.findIndex(
      (c) => c.method === "POST" && c.url === "/api/exam-analysis",
    );
    expect(
      calls.slice(0, created).some((c) => c.url.endsWith("/analyze")),
    ).toBe(false);
  });

  it("🔴 열 개를 넘으면 모두 보이고 «한 번에 최대 10개 파일만 처리합니다» — 빼기 전에는 올리지 않는다", async () => {
    const twelve = Array.from({ length: 12 }, (_, i) =>
      file(`가람중 중2 2025 1학기 중간 ${i + 1}쪽.pdf`),
    );
    render(<ExamAnalysisView initialUpload={twelve} />);
    expect(screen.getAllByRole("button", { name: /제거$/ })).toHaveLength(12);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "한 번에 최대 10개 파일만 처리합니다",
    );
    fireEvent.click(screen.getByRole("button", { name: "업로드" }));
    expect(uploadCalls()).toEqual([]);

    fireEvent.click(
      screen.getByRole("button", {
        name: "가람중 중2 2025 1학기 중간 12쪽.pdf 제거",
      }),
    );
    expect(
      screen.getByText("한 번에 최대 10개 파일만 처리합니다"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "가람중 중2 2025 1학기 중간 11쪽.pdf 제거",
      }),
    );
    expect(
      screen.queryByText("한 번에 최대 10개 파일만 처리합니다"),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "업로드" }));
    await waitFor(() =>
      expect(
        calls.find((c) => c.url === "/api/exam-analysis/signed-upload-urls"),
      ).toBeDefined(),
    );
    const sign = calls.find(
      (c) => c.url === "/api/exam-analysis/signed-upload-urls",
    )!;
    expect((sign.body as { files: unknown[] }).files).toHaveLength(10);
  });

  it("받지 않는 형식은 까닭을 보이고 뺀다", () => {
    render(
      <ExamAnalysisView
        initialUpload={[file("가.pdf"), file("나.gif", "image/gif")]}
      />,
    );
    expect(screen.getByText("나.gif: 허용되지 않는 형식")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /제거$/ })).toHaveLength(1);
  });

  it("취소하면 목록 — 다시 [시험지 올리기]를 누르면 빈 양식(넘겨받은 파일을 다시 붙이지 않는다)", async () => {
    render(<ExamAnalysisView initialUpload={[file("가.pdf")]} />);
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
    expect(
      screen.getByRole("heading", { name: "시험지 업로드" }),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: /제거$/ })).toHaveLength(0);
  });
});

describe("기출분석 → 문제 추출: 시험지 한 장의 [문제 추출로 열기]", () => {
  const openPaper = async () => {
    fireEvent.click(
      await screen.findByRole("button", {
        name: "가람중 2026 1학기 중간 열기",
      }),
    );
    await screen.findByRole("heading", { name: "가람중 2026 1학기 중간" });
  };

  it.each<ExamPaperStatus>(["COMPLETED", "PENDING", "ANALYZING", "FAILED"])(
    "원본이 있으면 분석 상태와 상관없이 선다 — %s",
    async (status) => {
      detail = detailOf({
        status,
        errorMessage: status === "FAILED" ? "분석하지 못했습니다." : null,
      });
      const onOpenInStudio = vi.fn();
      render(<ExamAnalysisView onOpenInStudio={onOpenInStudio} />);
      await openPaper();
      const button = screen.getByRole("button", { name: "문제 추출로 열기" });
      fireEvent.click(button);
      expect(onOpenInStudio).toHaveBeenCalledWith("p1");
    },
  );

  it("시험지 머리의 단추 자리(분석 실행 옆)에 선다", async () => {
    detail = detailOf({ status: "PENDING" });
    render(<ExamAnalysisView onOpenInStudio={vi.fn()} />);
    await openPaper();
    const head = screen
      .getByRole("heading", { name: "가람중 2026 1학기 중간" })
      .closest("div")!.parentElement!;
    expect(
      within(head).getByRole("button", { name: "문제 추출로 열기" }),
    ).toBeInTheDocument();
    expect(
      within(head).getByRole("button", { name: "분석 실행" }),
    ).toBeInTheDocument();
  });

  it("원본이 없으면 서지 않는다", async () => {
    detail = detailOf({ fileCount: 0 });
    render(<ExamAnalysisView onOpenInStudio={vi.fn()} />);
    await openPaper();
    expect(
      screen.queryByRole("button", { name: "문제 추출로 열기" }),
    ).toBeNull();
  });

  it("🔴 길을 넘기지 않으면(두 메뉴가 다 켜지지 않은 계정) 원본이 있어도 아무것도 안 보인다", async () => {
    render(<ExamAnalysisView />);
    await openPaper();
    expect(
      screen.queryByRole("button", { name: "문제 추출로 열기" }),
    ).toBeNull();
    expect(screen.queryByText(/문제 추출/)).toBeNull();
  });
});
