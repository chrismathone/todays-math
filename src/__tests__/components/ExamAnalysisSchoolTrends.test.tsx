import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  SchoolTrendCardView,
  TrendDashboardView,
  TrendInsightState,
} from "@/contracts/examAnalysisTrends.contract";
import { SchoolTrendsPanel } from "@/components/exam-analysis/trends/SchoolTrendsPanel";
import {
  SchoolTrendsView,
  formatInsightTime,
  type SchoolTrendsViewProps,
} from "@/components/exam-analysis/trends/SchoolTrendsView";
import { buildTrendDashboard } from "@/lib/exam-analysis/trendDashboard";
import { server } from "@/mocks/server";

import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();

/**
 * 기출분석 «학교 경향» 탭 — 시안 H1 `SchoolTrends.tsx` 그대로(원장님 2026-12-07).
 * 인사이트 머리 «시험지 N장 기준 · 갱신 시각» · 밑줄 «시험지 분석이 끝나면 저절로 …» ·
 * 통계 칸 «같은 시험 사본 N장 제외» · 칸이 없으면 «학교를 하나로 좁히면» 안내.
 */

const DASH: TrendDashboardView = {
  ...buildTrendDashboard([
    [
      {
        difficulty: "4",
        question_type: "algebra",
        question_format: "essay",
        points: 6,
        topic: "중1 수학 > 문자와 식 > 일차식",
        confidence: 0.9,
      },
      {
        difficulty: "2",
        question_type: "geometry",
        question_format: "objective",
        points: 4,
        topic: "중1 수학 > 기본 도형 > 각",
        confidence: 0.8,
      },
    ],
  ]),
  duplicatesSkipped: 2,
};
const INSIGHT: TrendInsightState = {
  kind: "scope",
  insight: {
    overallTrend: "전반 요약 문장",
    keyPatterns: ["핵심 패턴 하나"],
    difficultyAnalysis: "난이도 문장",
    topicFocus: "단원 문장",
    preparationTips: ["팁 하나"],
  },
  sampleSize: 3,
  duplicatesSkipped: 2,
  generatedAt: "2026-12-07T05:20:00.000Z",
};
const CARDS: SchoolTrendCardView[] = [
  {
    id: "school:b:MATH:중1:한빛중",
    schoolName: "한빛중",
    grade: "중1",
    period: "2026-12",
    sampleSize: 2,
    difficultyDistribution: { "1": 1, "2": 0, "3": 2, "4": 1, "5": 0 },
    difficultyLevel: "중상",
    focusAreas: ["중1 수학 > 문자와 식"],
  },
];

function view(over: Partial<SchoolTrendsViewProps> = {}) {
  const props: SchoolTrendsViewProps = {
    grade: "",
    onGradeChange: vi.fn(),
    schoolSearch: "",
    onSchoolSearchChange: vi.fn(),
    onRefresh: vi.fn(),
    dashboard: DASH,
    insight: INSIGHT,
    schoolTrends: CARDS,
    schoolExpanded: false,
    onSchoolExpandedChange: vi.fn(),
    error: null,
    ...over,
  };
  render(<SchoolTrendsView {...props} />);
  return props;
}

describe("formatInsightTime — 갱신 시각은 한국 시각 «12월 7일 14:20»", () => {
  it("UTC 를 한국 시각으로", () => {
    expect(formatInsightTime("2026-12-07T05:20:00.000Z")).toBe(
      "12월 7일 14:20",
    );
    expect(formatInsightTime("2026-12-31T15:05:00.000Z")).toBe("1월 1일 00:05");
    expect(formatInsightTime("깨짐")).toBeNull();
  });
});

describe("SchoolTrendsView — 시안 H1 그대로", () => {
  it("통계 4칸 · 같은 시험 사본 수 · 유형은 영역 라벨", () => {
    view();
    const stats = screen.getByRole("region", { name: "분석 요약" });
    expect(within(stats).getByText("1개")).toBeInTheDocument();
    expect(
      within(stats).getByText("같은 시험 사본 2장 제외"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("변화와 관계").length).toBeGreaterThan(0);
    expect(screen.queryByText(/change_relation|algebra/)).toBeNull();
  });

  it("사본이 없으면 그 줄이 없다", () => {
    view({ dashboard: { ...DASH, duplicatesSkipped: 0 } });
    expect(screen.queryByText(/같은 시험 사본/)).toBeNull();
  });

  it("인사이트 머리 «시험지 N장 기준 · 갱신 시각» · 밑줄 — 생성 단추는 없다", () => {
    view();
    const card = screen.getByRole("region", { name: "AI 트렌드 인사이트" });
    expect(
      within(card).getByText("시험지 3장 기준 · 12월 7일 14:20 갱신"),
    ).toBeInTheDocument();
    expect(within(card).getByText("전반 요약 문장")).toBeInTheDocument();
    expect(
      within(card).getByText(
        "시험지 분석이 끝나면 저절로 다시 만듭니다. 같은 시험은 한 장만 셉니다.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /인사이트 생성|데이터 집계/ }),
    ).toBeNull();
  });

  it("학교명 검색에 학교가 여럿이면 «학교를 하나로 좁히면» · 칸에 글이 없으면 «인사이트가 없습니다»", () => {
    view({ insight: { kind: "manySchools", count: 3 } });
    expect(
      screen.getByText(
        "학교 3곳이 검색됐습니다. 학교를 하나로 좁히면 그 학교의 인사이트가 보입니다.",
      ),
    ).toBeInTheDocument();
  });

  it("아직 만들어진 글이 없는 칸", () => {
    view({
      insight: {
        kind: "scope",
        insight: null,
        sampleSize: 0,
        duplicatesSkipped: 0,
        generatedAt: null,
      },
    });
    expect(
      screen.getByText("이 조건의 인사이트가 없습니다."),
    ).toBeInTheDocument();
  });

  it("학교별 출제 경향은 접혀 있고 단추로 펼친다 — 펼치면 카드", () => {
    const props = view();
    const button = screen.getByRole("button", { name: "학교별 출제 경향" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(props.onSchoolExpandedChange).toHaveBeenCalledWith(true);
  });

  it("펼친 학교별 카드 — 학교 · 학년 · 달 · 난이도 수준 · 표본 · 집중 단원", () => {
    view({ schoolExpanded: true });
    expect(
      screen.getByText(
        "1개 학교 데이터 · 시험지 분석이 끝나면 저절로 다시 집계합니다",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("난이도 중상")).toBeInTheDocument();
    expect(screen.getByText("표본 2건")).toBeInTheDocument();
    expect(screen.getByText("중1 수학 > 문자와 식")).toBeInTheDocument();
  });

  it("분석된 시험지가 없으면 빈 화면", () => {
    view({
      dashboard: { ...buildTrendDashboard([]), duplicatesSkipped: 0 },
      insight: { kind: "none" },
    });
    expect(screen.getByText("분석된 시험지가 없습니다")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "AI 트렌드 인사이트" }),
    ).toBeNull();
  });

  it("거르기 — 학년 · 학교명 · 새로고침", () => {
    const props = view();
    fireEvent.change(screen.getByRole("combobox", { name: "학년" }), {
      target: { value: "중2" },
    });
    expect(props.onGradeChange).toHaveBeenCalledWith("중2");
    fireEvent.change(screen.getByRole("searchbox", { name: "학교명 검색" }), {
      target: { value: "한빛" },
    });
    expect(props.onSchoolSearchChange).toHaveBeenCalledWith("한빛");
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    expect(props.onRefresh).toHaveBeenCalled();
  });

  it("불러오지 못하면 알린다", () => {
    view({ error: "데이터 로드 실패" });
    expect(screen.getByRole("alert")).toHaveTextContent("데이터 로드 실패");
  });
});

const B3 = "33333333-3333-4333-8333-333333333333";
const B4 = "44444444-4444-4444-8444-444444444444";
const OPTIONS = [
  { id: B4, name: "나지점", paperCount: 2 },
  { id: B3, name: "다지점", paperCount: 1 },
];

describe("SchoolTrendsView — 최고관리자의 지점 고르기(PickerDialog · D-159)", () => {
  it("고르기가 없으면 지점 칸도 없다(원장 · 강사)", () => {
    view();
    expect(screen.queryByRole("button", { name: /지점 고르기/ })).toBeNull();
  });

  it("지금 고른 지점 한 줄과 단추 하나 — 열면 지점 목록 · 고르면 걸고 닫는다", () => {
    const onPick = vi.fn();
    view({
      branchPicker: {
        current: { id: B4, name: "나지점" },
        options: OPTIONS,
        onPick,
      },
    });
    const field = screen.getByRole("button", { name: "지점 고르기: 나지점" });
    expect(field).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(field);
    const dialog = screen.getByRole("dialog", { name: "지점 고르기" });
    const mine = within(dialog).getByRole("button", { name: /나지점/ });
    expect(mine).toHaveAttribute("aria-pressed", "true");
    expect(mine).toHaveTextContent("시험지 2장");
    fireEvent.click(within(dialog).getByRole("button", { name: /다지점/ }));
    expect(onPick).toHaveBeenCalledWith(B3);
    expect(screen.queryByRole("dialog", { name: "지점 고르기" })).toBeNull();
  });

  it("고른 지점을 다시 누르면 고르기 없이 닫는다", () => {
    const onPick = vi.fn();
    view({
      branchPicker: {
        current: { id: B4, name: "나지점" },
        options: OPTIONS,
        onPick,
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "지점 고르기: 나지점" }),
    );
    const dialog = screen.getByRole("dialog", { name: "지점 고르기" });
    fireEvent.click(within(dialog).getByRole("button", { name: /나지점/ }));
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "지점 고르기" })).toBeNull();
  });

  it("고를 지점이 없으면 «분석된 시험지가 없습니다» 한 줄", () => {
    view({
      branchPicker: { current: null, options: [], onPick: vi.fn() },
      dashboard: { ...buildTrendDashboard([]), duplicatesSkipped: 0 },
      insight: { kind: "none" },
      uploadHint: false,
    });
    expect(screen.getByText("분석된 시험지가 없습니다")).toBeInTheDocument();
    expect(
      screen.queryByText("시험지를 업로드하고 분석을 실행하세요"),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "지점 고르기: 고른 지점 없음" }),
    ).toBeInTheDocument();
  });
});

const BR = "11111111-1111-4111-8111-111111111111";
/** 원장 · 강사 — 고르기 없음 · 자기 지점 */
const ownBranch = () =>
  http.get("*/api/exam-analysis/trends/branches", () =>
    HttpResponse.json({
      data: {
        canPick: false,
        current: { id: BR, name: "라지점" },
        options: [],
      },
    }),
  );

describe("SchoolTrendsPanel — 세 라우트를 읽는다(인사이트를 만들지 않는다)", () => {
  it("대시보드 · 인사이트를 읽고, 펼치면 학교별 목록 · 거르기가 바뀌면 다시 읽는다", async () => {
    const seen: string[] = [];
    server.use(
      ownBranch(),
      http.get("*/api/exam-analysis/trends", ({ request }) => {
        const url = new URL(request.url);
        seen.push(`trends?${url.searchParams.toString()}`);
        return url.searchParams.get("mode") === "dashboard"
          ? HttpResponse.json({ data: DASH })
          : HttpResponse.json({ data: CARDS });
      }),
      http.get("*/api/exam-analysis/trends/insights", ({ request }) => {
        seen.push(`insights?${new URL(request.url).searchParams.toString()}`);
        return HttpResponse.json({ data: INSIGHT });
      }),
    );
    render(<SchoolTrendsPanel />);
    expect(await screen.findByText("전반 요약 문장")).toBeInTheDocument();
    expect(seen).toContain("trends?mode=dashboard");
    expect(seen).toContain("insights?");
    expect(seen.some((s) => s === "trends?")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "학교별 출제 경향" }));
    expect(await screen.findByText("난이도 중상")).toBeInTheDocument();
    expect(seen).toContain("trends?");

    fireEvent.change(screen.getByRole("combobox", { name: "학년" }), {
      target: { value: "중1" },
    });
    await waitFor(() =>
      expect(seen).toContain("trends?mode=dashboard&grade=%EC%A4%911"),
    );
    expect(seen).toContain("insights?grade=%EC%A4%911");
  });

  it("새로고침하면 대시보드 · 인사이트를 다시 읽는다", async () => {
    const seen: string[] = [];
    server.use(
      ownBranch(),
      http.get("*/api/exam-analysis/trends", ({ request }) => {
        seen.push(`trends?${new URL(request.url).searchParams.toString()}`);
        return HttpResponse.json({ data: DASH });
      }),
      http.get("*/api/exam-analysis/trends/insights", () => {
        seen.push("insights");
        return HttpResponse.json({ data: INSIGHT });
      }),
    );
    render(<SchoolTrendsPanel />);
    await screen.findByText("전반 요약 문장");
    const before = seen.filter((x) => x === "trends?mode=dashboard").length;
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    await waitFor(() =>
      expect(seen.filter((x) => x === "trends?mode=dashboard").length).toBe(
        before + 1,
      ),
    );
    expect(seen.filter((x) => x === "insights").length).toBe(before + 1);
  });

  it("실패하면 «데이터 로드 실패»", async () => {
    server.use(
      ownBranch(),
      http.get("*/api/exam-analysis/trends", () =>
        HttpResponse.json(
          { error: { code: "INTERNAL_ERROR", message: "x" } },
          { status: 500 },
        ),
      ),
      http.get("*/api/exam-analysis/trends/insights", () =>
        HttpResponse.json({ data: { kind: "none" } }),
      ),
    );
    render(<SchoolTrendsPanel />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "데이터 로드 실패",
    );
  });
});

describe("SchoolTrendsPanel — 최고관리자는 지점을 고르고 주소의 `branch` 로 다시 연다", () => {
  const start = window.location.href;
  afterEach(() => window.history.replaceState(null, "", start));

  function superAdmin(current: { id: string; name: string } | null) {
    const seen: string[] = [];
    server.use(
      http.get("*/api/exam-analysis/trends/branches", ({ request }) => {
        const asked = new URL(request.url).searchParams.get("branch");
        seen.push(`branches?${new URL(request.url).searchParams.toString()}`);
        const picked = OPTIONS.find((o) => o.id === asked);
        return HttpResponse.json({
          data: {
            canPick: true,
            current: picked ? { id: picked.id, name: picked.name } : current,
            options: current ? OPTIONS : [],
          },
        });
      }),
      http.get("*/api/exam-analysis/trends", ({ request }) => {
        const url = new URL(request.url);
        seen.push(`trends?${url.searchParams.toString()}`);
        return url.searchParams.get("mode") === "dashboard"
          ? HttpResponse.json({ data: DASH })
          : HttpResponse.json({ data: CARDS });
      }),
      http.get("*/api/exam-analysis/trends/insights", ({ request }) => {
        seen.push(`insights?${new URL(request.url).searchParams.toString()}`);
        return HttpResponse.json({ data: INSIGHT });
      }),
    );
    return seen;
  }

  it("주소의 `branch` 로 연다 · 그 지점으로 읽는다 · 고르면 주소를 바꾸고(화면 자리 #은 그대로) 다시 읽는다", async () => {
    window.history.replaceState(null, "", `/?branch=${B3}#examAnalysis`);
    const seen = superAdmin({ id: B4, name: "나지점" });
    render(<SchoolTrendsPanel />);
    expect(
      await screen.findByRole("button", { name: "지점 고르기: 다지점" }),
    ).toBeInTheDocument();
    await screen.findByText("전반 요약 문장");
    expect(seen[0]).toBe(`branches?branch=${B3}`);
    expect(seen).toContain(`trends?mode=dashboard&branch=${B3}`);
    expect(seen).toContain(`insights?branch=${B3}`);

    fireEvent.click(
      screen.getByRole("button", { name: "지점 고르기: 다지점" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "지점 고르기" })).getByRole(
        "button",
        { name: /나지점/ },
      ),
    );
    expect(
      await screen.findByRole("button", { name: "지점 고르기: 나지점" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(seen).toContain(`trends?mode=dashboard&branch=${B4}`),
    );
    expect(seen).toContain(`insights?branch=${B4}`);
    const url = new URL(window.location.href);
    expect(url.searchParams.get("branch")).toBe(B4);
    expect(url.hash).toBe("#examAnalysis");
  });

  it("주소에 없으면 서버가 정한 처음 값(가장 최근에 분석이 끝난 지점) — 주소는 그대로", async () => {
    window.history.replaceState(null, "", "/#examAnalysis");
    const seen = superAdmin({ id: B4, name: "나지점" });
    render(<SchoolTrendsPanel />);
    expect(
      await screen.findByRole("button", { name: "지점 고르기: 나지점" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(seen).toContain(`trends?mode=dashboard&branch=${B4}`),
    );
    expect(seen[0]).toBe("branches?");
    expect(new URL(window.location.href).searchParams.has("branch")).toBe(
      false,
    );
  });

  it("분석된 시험지가 아무 데도 없으면 «분석된 시험지가 없습니다» 한 줄 — 집계 · 인사이트를 묻지 않는다", async () => {
    const seen = superAdmin(null);
    render(<SchoolTrendsPanel />);
    expect(
      await screen.findByText("분석된 시험지가 없습니다"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("시험지를 업로드하고 분석을 실행하세요"),
    ).toBeNull();
    expect(seen.filter((x) => !x.startsWith("branches"))).toEqual([]);
  });

  it("원장 · 강사 — 고르기가 없고 `branch` 를 보내지 않는다(주소에 있어도)", async () => {
    window.history.replaceState(null, "", `/?branch=${B3}#examAnalysis`);
    const seen: string[] = [];
    server.use(
      ownBranch(),
      http.get("*/api/exam-analysis/trends", ({ request }) => {
        seen.push(`trends?${new URL(request.url).searchParams.toString()}`);
        return HttpResponse.json({ data: DASH });
      }),
      http.get("*/api/exam-analysis/trends/insights", ({ request }) => {
        seen.push(`insights?${new URL(request.url).searchParams.toString()}`);
        return HttpResponse.json({ data: INSIGHT });
      }),
    );
    render(<SchoolTrendsPanel />);
    await screen.findByText("전반 요약 문장");
    expect(screen.queryByRole("button", { name: /지점 고르기/ })).toBeNull();
    expect(seen.some((x) => x.includes("branch="))).toBe(false);
  });
});
