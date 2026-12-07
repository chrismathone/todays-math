import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AnalysisAdmin } from "@/components/exam-analysis/admin/AnalysisAdmin";
import {
  adminTabOf,
  adminTabSearch,
} from "@/components/exam-analysis/admin/adminTabs";
import { server } from "@/mocks/server";

/**
 * 관리 콘솔 «기출분석 관리» 화면 — 탭 주소 · 레퍼런스 검토 · 지점 고르기(PickerDialog) · 이름 고치기 ·
 * 업로드 정리의 지우기 확인 · 주변 학교 펼치기 · 품질 지표. 요청은 MSW 로 받는다(운영 DB · AI 없음).
 */

const BASE = "/api/admin/exam-analysis";
const BRANCH = "11111111-1111-4111-8111-111111111111";
const TEACHER = "22222222-2222-4222-8222-222222222222";

// jsdom 에는 <dialog> 의 showModal 이 없다 — 고르기 창(PickerDialog)을 여는 만큼만 심는다(다른 화면 시험과 같다)
const oldShow = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "showModal",
);
const oldClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "close",
);
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
});
afterAll(() => {
  for (const [key, value] of [
    ["showModal", oldShow],
    ["close", oldClose],
  ] as const) {
    if (value) Object.defineProperty(HTMLDialogElement.prototype, key, value);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, key);
  }
});

let replaceState: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  replaceState = vi.spyOn(window.history, "replaceState");
});
afterEach(() => {
  replaceState.mockRestore();
  window.history.pushState(null, "", "/");
});

const lastAddress = () => String(replaceState.mock.calls.at(-1)?.[2] ?? "");

describe("tab addresses", () => {
  it("reads only known tabs and keeps the branch only on the teacher tab", () => {
    expect(adminTabOf("quality")).toBe("quality");
    expect(adminTabOf("nope")).toBe("references");
    expect(adminTabOf(null)).toBe("references");
    expect(adminTabSearch("references", BRANCH)).toBe("");
    expect(adminTabSearch("schools", BRANCH)).toBe("?tab=schools");
    expect(adminTabSearch("teachers", BRANCH)).toBe(
      `?tab=teachers&branchId=${BRANCH}`,
    );
  });

  it("shows seven tabs in the original order and writes the address on change", async () => {
    server.use(
      http.get(`${BASE}/question-references`, ({ request }) =>
        new URL(request.url).searchParams.get("mode") === "stats"
          ? HttpResponse.json({
              data: { total: 0, pending: 0, approved: 0, rejected: 0 },
            })
          : HttpResponse.json({ data: [], meta: {} }),
      ),
      http.get(`${BASE}/calibration/stats`, () =>
        HttpResponse.json({
          data: {
            totalCorrections: 0,
            totalAnalyzedQuestions: 0,
            correctionRate: 0,
            globalBias: 0,
            perAiLevel: {},
            byQuestionType: {},
            buckets: [],
          },
        }),
      ),
    );
    render(<AnalysisAdmin />);
    const tabs = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs).toEqual([
      "레퍼런스",
      "피드백/학습",
      "난이도 보정",
      "강사",
      "학교",
      "업로드 정리",
      "품질 지표",
    ]);
    expect(screen.getByRole("tab", { name: "레퍼런스" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.click(screen.getByRole("tab", { name: "난이도 보정" }));
    expect(lastAddress()).toMatch(/\?tab=calibration$/);
    expect(
      await screen.findByText("아직 교정 데이터가 없습니다.", { exact: false }),
    ).toBeInTheDocument();
    // 화살표로 옆 탭
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "강사" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(lastAddress()).toMatch(/\?tab=teachers$/);
  });
});

describe("references", () => {
  it("approves a pending reference and refuses a rejection without a reason", async () => {
    const reviews: unknown[] = [];
    server.use(
      http.get(`${BASE}/question-references`, ({ request }) =>
        new URL(request.url).searchParams.get("mode") === "stats"
          ? HttpResponse.json({
              data: { total: 9, pending: 1, approved: 7, rejected: 1 },
            })
          : HttpResponse.json({
              data: [
                {
                  id: "ref-1",
                  questionNumber: 7,
                  topic: "중1 > 문자와 식",
                  confidence: 0.9,
                  aiComment: "기본 유형",
                  difficulty: "2",
                  questionType: "change_relation",
                  grade: "중1",
                  reviewStatus: "pending",
                  reviewNote: null,
                  createdAt: "2026-12-06T01:00:00.000Z",
                  examPaperTitle: "시험지 가",
                },
              ],
              meta: {},
            }),
      ),
      http.patch(`${BASE}/question-references/:id`, async ({ request }) => {
        reviews.push(await request.json());
        return HttpResponse.json({ data: {} });
      }),
    );
    render(<AnalysisAdmin />);
    expect(
      await screen.findByText("대기 중 레퍼런스 (1건)"),
    ).toBeInTheDocument();
    expect(screen.getByText("변화와 관계")).toBeInTheDocument();
    // 문제은행 원문은 옮기지 않았다(조정자 ⑤)
    expect(screen.queryByText("문제은행 원문")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "거부" }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "거부 사유를 입력하세요",
    );
    expect(reviews).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "거부 취소" }));

    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    await waitFor(() =>
      expect(reviews).toEqual([{ reviewStatus: "approved" }]),
    );
    expect(await screen.findByText("승인되었습니다")).toBeInTheDocument();
  });
});

describe("teachers", () => {
  it("picks a branch in the picker dialog, keeps it in the address and renames through the account route", async () => {
    const renames: unknown[] = [];
    let usageBranch: string | null = null;
    server.use(
      http.get("/api/admin/branches", () =>
        HttpResponse.json({
          data: [
            { id: BRANCH, name: "가 지점" },
            { id: "33333333-3333-4333-8333-333333333333", name: "나 지점" },
          ],
          meta: { unassigned: { count: 0, pendingCount: 0 } },
        }),
      ),
      http.get(`${BASE}/teacher-usage`, ({ request }) => {
        usageBranch = new URL(request.url).searchParams.get("branchId");
        return HttpResponse.json({
          data: [
            {
              id: TEACHER,
              username: "t1@example.test",
              name: "강사 가",
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-12-01T00:00:00.000Z",
              stats: {
                analyzeCount: 3,
                commentaryCount: 0,
                articleCount: 1,
                otherCount: 0,
                totalActions: 4,
                lastActivity: null,
              },
            },
          ],
        });
      }),
      http.patch("/api/admin/users/:id", async ({ request }) => {
        renames.push(await request.json());
        return HttpResponse.json({
          data: { name: "강사 나", updatedAt: "2026-12-07T00:00:00.000Z" },
        });
      }),
    );
    render(<AnalysisAdmin initialTab="teachers" />);
    expect(screen.getByText("지점을 고르세요")).toBeInTheDocument();
    const open = await screen.findByRole("button", { name: "지점 고르기" });
    await waitFor(() => expect(open).toBeEnabled());
    fireEvent.click(open);
    const dialog = await screen.findByRole("dialog", {
      name: "강사 현황을 볼 지점 고르기",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "가 지점" }));

    expect(await screen.findByText("t1@example.test")).toBeInTheDocument();
    expect(usageBranch).toBe(BRANCH);
    expect(lastAddress()).toMatch(`?tab=teachers&branchId=${BRANCH}`);
    expect(
      screen.getByText("가 지점 강사 1명 · 분석/총평/글 작성 누적 통계"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "지점 고르기 · 가 지점" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "강사 가 이름 수정" }));
    const input = screen.getByRole("textbox", { name: "이름 (분석자 표시)" });
    fireEvent.change(input, { target: { value: "  강사 나 " } });
    fireEvent.click(screen.getByRole("button", { name: "이름 저장" }));
    await waitFor(() =>
      expect(renames).toEqual([
        { name: "강사 나", expectedUpdatedAt: "2026-12-01T00:00:00.000Z" },
      ]),
    );
    expect(await screen.findByText("강사 나")).toBeInTheDocument();
  });

  it("reads the branch from the address on first open", async () => {
    let usageBranch: string | null = null;
    server.use(
      http.get("/api/admin/branches", () =>
        HttpResponse.json({
          data: [{ id: BRANCH, name: "가 지점" }],
          meta: { unassigned: { count: 0, pendingCount: 0 } },
        }),
      ),
      http.get(`${BASE}/teacher-usage`, ({ request }) => {
        usageBranch = new URL(request.url).searchParams.get("branchId");
        return HttpResponse.json({ data: [] });
      }),
    );
    render(<AnalysisAdmin initialTab="teachers" initialBranchId={BRANCH} />);
    expect(
      await screen.findByText("등록된 강사가 없습니다"),
    ).toBeInTheDocument();
    expect(usageBranch).toBe(BRANCH);
  });
});

describe("uploads", () => {
  it("asks before deleting and reports papers the server left in place", async () => {
    const deletes: unknown[] = [];
    server.use(
      http.get(`${BASE}/exam-uploads`, () =>
        HttpResponse.json({
          data: [
            {
              id: "p1",
              title: "시험지 가",
              schoolName: "학교 가",
              grade: "중1",
              subject: "MATH",
              status: "COMPLETED",
              createdAt: "2026-12-01T00:00:00.000Z",
              teacher: null,
              branchId: BRANCH,
              branchName: "가 지점",
              school: null,
              analyses: [],
            },
            {
              id: "p2",
              title: "시험지 나",
              schoolName: null,
              grade: "중2",
              subject: "MATH",
              status: "ANALYZING",
              createdAt: "2026-12-02T00:00:00.000Z",
              teacher: null,
              branchId: BRANCH,
              branchName: "가 지점",
              school: { id: "s1", name: "학교 나" },
              analyses: [],
            },
          ],
          meta: {},
          branches: [{ id: BRANCH, name: "가 지점" }],
        }),
      ),
      http.delete(`${BASE}/exam-uploads`, async ({ request }) => {
        deletes.push(await request.json());
        return HttpResponse.json({ data: { deleted: 1, skipped: 1 } });
      }),
    );
    render(<AnalysisAdmin initialTab="uploads" />);
    expect(await screen.findByText("시험지 가")).toBeInTheDocument();
    // 과목 거르기는 없다(수학만) · 저장소 사용량 칸도 없다
    expect(screen.queryByRole("combobox", { name: "과목" })).toBeNull();
    expect(screen.queryByText(/Storage/)).toBeNull();
    expect(screen.getByRole("button", { name: /학교 매핑/ })).toHaveTextContent(
      "매핑 1 · 미매핑 1",
    );

    fireEvent.click(
      screen.getByRole("checkbox", { name: "이 쪽 전체 고르기" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "2개 삭제" }));
    const confirm = screen.getByRole("group", { name: "시험지 삭제 확인" });
    expect(confirm).toHaveTextContent("2개 시험지를 삭제하시겠습니까?");
    expect(deletes).toEqual([]);
    fireEvent.click(within(confirm).getByRole("button", { name: "삭제 확정" }));
    await waitFor(() => expect(deletes).toHaveLength(1));
    expect((deletes[0] as { ids: string[] }).ids.sort()).toEqual(["p1", "p2"]);
    expect(
      await screen.findByText(
        "1개 삭제 완료 · 분석 중이거나 없는 시험지 1개는 남겼습니다",
      ),
    ).toBeInTheDocument();
  });
});

describe("schools", () => {
  it("opens nearby schools from the row button, not the row", async () => {
    server.use(
      http.get(`${BASE}/schools`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get("nearbyId"))
          return HttpResponse.json({
            data: [],
            center: { id: "s1", name: "학교 가", district: null },
            message: "GPS 좌표 정보가 없습니다",
          });
        return HttpResponse.json({
          data: [
            {
              id: "s1",
              schoolCode: "7000001",
              name: "학교 가",
              schoolType: "middle",
              regionCode: "D10",
              regionName: "대구",
              city: "대구",
              district: "북구",
              address: null,
              foundationType: "공립",
              highSchoolType: null,
              nearbyGroupId: null,
              zoneId: null,
              examCount: 1,
              examLabels: ["'26 중1 1학기 중간"],
            },
          ],
          meta: { page: 1, limit: 50, total: 1 },
          stats: {
            byType: [{ type: "middle", count: 1 }],
            zoneMatched: 0,
            total: 1,
          },
        });
      }),
    );
    render(<AnalysisAdmin initialTab="schools" />);
    const toggle = await screen.findByRole("button", {
      name: "학교 가 주변 학교",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      await screen.findByText("GPS 좌표 정보가 없습니다"),
    ).toBeInTheDocument();
    expect(screen.getByText("보유 기출")).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.queryByText("GPS 좌표 정보가 없습니다")).toBeNull();
  });
});

describe("quality", () => {
  it("shows the original sections without emoji", async () => {
    server.use(
      http.get(`${BASE}/evolution`, () =>
        HttpResponse.json({
          data: {
            generatedAt: "2026-12-07T00:00:00.000Z",
            scale: {
              analyses: 2,
              totalQuestions: 40,
              examPapers: 2,
              schools: 9,
            },
            numericFields: [
              {
                field: "difficulty",
                applied: {
                  globalBias: 0.6,
                  appliedBuckets: 1,
                  totalCorrections: 5,
                  updatedAt: null,
                },
                live: { globalBias: 0.6, totalCorrections: 7, buckets: [] },
                pendingDelta: 2,
              },
            ],
            categoricalFields: [],
            recentCorrections: [],
            collected: {
              manualEdits: {
                totalEditedQuestions: 3,
                perField: { difficulty: 3 },
              },
              feedback: {
                total: 1,
                byType: { wrong_topic: 1 },
                byStatus: { processed: 1 },
                withCorrectionValue: 0,
              },
              patterns: {
                total: 0,
                autoApplied: 0,
                concreteRuleCount: 0,
                list: [],
              },
              references: { total: 0, byStatus: {} },
            },
            generative: { commentaryRuns: 0, articleRuns: 0, copyEvents: 0 },
            correctionLog: {
              total: 0,
              perField: {},
              patternRanking: [],
              repeatQuestions: [],
              recentEvents: [],
            },
          },
        }),
      ),
    );
    const { container } = render(<AnalysisAdmin initialTab="quality" />);
    expect(
      await screen.findByRole("region", { name: "측정 — 교사 교정 누적 편향" }),
    ).toBeInTheDocument();
    expect(screen.getByText("AI 과소평가")).toBeInTheDocument();
    expect(screen.getByText(/\+2 측정 전\(갱신 권장\)/)).toBeInTheDocument();
    expect(screen.getByText("처리됨 1")).toBeInTheDocument();
    expect(
      screen.getByText(/아직 수집된 교정 이벤트가 없습니다/),
    ).toBeInTheDocument();
    // D-08 — 이모지 없음
    expect(container.textContent ?? "").not.toMatch(
      /\p{Extended_Pictographic}/u,
    );
  });
});
