/**
 * 기출분석 ↔ 문제 추출(검토서 §6 A안 · 원장님 2026-12-07 «길의 모양»).
 * - 문제 추출 → 기출분석 [기출분석 하기]는 걷었다(원장님 2026-12-14).
 * - 시험지 한 장의 [문제 추출로 열기] — 원본이 있으면 분석 상태와 상관없이 선다.
 * - 🔴 두 길은 «문제 추출»과 «기출분석»이 둘 다 켜진 계정에만 — 껍데기가 길을 넘기지 않으면 아무것도 안 보인다.
 * fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다).
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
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
