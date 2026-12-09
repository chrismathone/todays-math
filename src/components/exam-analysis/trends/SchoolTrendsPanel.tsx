"use client";

import { useEffect, useRef, useState } from "react";

import {
  schoolTrendListResponseSchema,
  trendBranchesResponseSchema,
  trendDashboardResponseSchema,
  trendInsightResponseSchema,
  type SchoolTrendCardView,
  type TrendBranches,
  type TrendDashboardView,
  type TrendInsightState,
} from "@/contracts/examAnalysisTrends.contract";
import { emptyTrendDashboard } from "@/lib/exam-analysis/trendDashboard";

import { SchoolTrendsView } from "./SchoolTrendsView";

/**
 * 기출분석 «학교 경향» 탭 — 라우트를 읽어 `SchoolTrendsView` 에 넣는다(mathlab 화면의 읽기 차례 그대로).
 * - 먼저 어느 지점을 보나(`trends/branches`). 원장 · 강사는 자기 지점이라 `branch` 를 보내지 않는다.
 *   최고관리자는 지점이 없어 고른다 — 처음 값은 서버가 정하고(가장 최근에 분석이 끝난 지점), 고른 지점은
 *   주소의 `branch` 로 다시 연다(리드 2026-12-07). 고를 지점이 없으면 «분석된 시험지가 없습니다» 한 줄.
 * - 대시보드 · 인사이트: 학년 · 학교명 · 지점이 바뀔 때마다(학교명은 입력이 멈춘 뒤 한 번).
 * - 학교별 경향: 펼쳤을 때만(원본과 같다 — 학년 거르기는 걸리지 않는다).
 * 인사이트는 **읽기만 한다** — 원본의 [인사이트 생성]처럼 AI 를 부르지 않는다(배치가 만든다).
 * 오늘 영어 «기출분석»(2026-12-08)은 같은 탭을 영어 주소(`api` — `/api/exam-analysis/english/trends`)로 연다.
 * 라벨 · 난이도 색은 과목 판(`ExamSubjectContext`)을 따른다.
 */

/** 학교명 입력이 멈춘 뒤 읽는 간격 */
const SEARCH_DELAY_MS = 300;
const LOAD_FAILED = "데이터 로드 실패";
const BRANCH_PARAM = "branch";
/** 수학 학교 경향의 주소 */
export const MATH_TRENDS_API = "/api/exam-analysis/trends";
/** 최고관리자 · 분석된 시험지가 아무 데도 없을 때 — «분석된 시험지가 없습니다» 한 줄 */
const NOTHING_ANALYZED: TrendDashboardView = {
  ...emptyTrendDashboard(),
  duplicatesSkipped: 0,
};
const NO_INSIGHT: TrendInsightState = { kind: "none" };

async function read<T>(
  url: string,
  schema: { parse(v: unknown): { data: T } },
  signal: AbortSignal,
): Promise<T> {
  const res = await fetch(url, { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return schema.parse(await res.json()).data;
}

const queryString = (params: Record<string, string>) => {
  const q = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== ""),
  ).toString();
  return q ? `?${q}` : "";
};

const isAbort = (e: unknown) =>
  e instanceof DOMException && e.name === "AbortError";

/** 주소의 `branch` — 작업실은 화면 자리를 # 에, 다른 값을 ? 에 둔다 */
const branchInAddress = () =>
  new URL(window.location.href).searchParams.get(BRANCH_PARAM) ?? "";

function writeBranchToAddress(branchId: string) {
  const url = new URL(window.location.href);
  url.searchParams.set(BRANCH_PARAM, branchId);
  if (url.href !== window.location.href)
    window.history.replaceState(window.history.state, "", url);
}

export function SchoolTrendsPanel({
  api = MATH_TRENDS_API,
}: {
  /** 학교 경향 주소의 뿌리 — 과목마다 따로(🔴 한 주소가 두 과목을 섞지 않는다) */
  api?: string;
} = {}) {
  const [grade, setGrade] = useState("");
  const [schoolSearch, setSchoolSearch] = useState("");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [branches, setBranches] = useState<TrendBranches | null>(null);
  const [dashboard, setDashboard] = useState<TrendDashboardView | null>(null);
  const [insight, setInsight] = useState<TrendInsightState | null>(null);
  const [schoolTrends, setSchoolTrends] = useState<
    SchoolTrendCardView[] | null
  >(null);
  const [schoolExpanded, setSchoolExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** 지금 보는 지점 — 새로고침에도 그대로 묻는다(처음에는 주소의 것) */
  const asked = useRef<string | null>(null);

  // 학교명은 입력이 멈춘 뒤에 읽는다
  useEffect(() => {
    const id = setTimeout(
      () => setSearch(schoolSearch.trim()),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(id);
  }, [schoolSearch]);

  // 어느 지점을 보나
  useEffect(() => {
    const ctrl = new AbortController();
    asked.current ??= branchInAddress();
    read(
      `${api}/branches${queryString({ branch: asked.current })}`,
      trendBranchesResponseSchema,
      ctrl.signal,
    )
      .then((b) => {
        asked.current = b.canPick ? (b.current?.id ?? "") : "";
        setBranches(b);
      })
      .catch((e: unknown) => {
        if (!isAbort(e)) setError(LOAD_FAILED);
      });
    return () => ctrl.abort();
  }, [api, refreshKey]);

  /**
   * 요청에 붙일 지점 — undefined 아직 모름 · null 볼 지점 없음(최고관리자 · 분석된 시험지 없음) ·
   * "" 자기 지점(원장 · 강사 — 보내지 않는다) · id 최고관리자가 고른 지점
   */
  const viewBranch = !branches
    ? undefined
    : !branches.canPick
      ? ""
      : (branches.current?.id ?? null);

  useEffect(() => {
    if (viewBranch === undefined || viewBranch === null) return;
    const ctrl = new AbortController();
    const q = { grade, schoolName: search, branch: viewBranch };
    Promise.all([
      read(
        `${api}${queryString({ mode: "dashboard", ...q })}`,
        trendDashboardResponseSchema,
        ctrl.signal,
      ),
      read(
        `${api}/insights${queryString(q)}`,
        trendInsightResponseSchema,
        ctrl.signal,
      ),
    ])
      .then(([d, i]) => {
        setDashboard(d);
        setInsight(i);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!isAbort(e)) setError(LOAD_FAILED);
      });
    return () => ctrl.abort();
  }, [api, grade, search, viewBranch, refreshKey]);

  useEffect(() => {
    if (!schoolExpanded || viewBranch === undefined || viewBranch === null)
      return;
    const ctrl = new AbortController();
    read(
      `${api}${queryString({ schoolName: search, branch: viewBranch })}`,
      schoolTrendListResponseSchema,
      ctrl.signal,
    )
      .then(setSchoolTrends)
      .catch((e: unknown) => {
        if (!isAbort(e)) setError(LOAD_FAILED);
      });
    return () => ctrl.abort();
  }, [api, schoolExpanded, search, viewBranch, refreshKey]);

  const pickBranch = (branchId: string) => {
    if (!branches?.canPick) return;
    const option = branches.options.find((o) => o.id === branchId);
    if (!option) return;
    asked.current = branchId;
    writeBranchToAddress(branchId);
    setSchoolTrends(null);
    setBranches({
      ...branches,
      current: { id: option.id, name: option.name },
    });
  };

  return (
    <SchoolTrendsView
      grade={grade}
      onGradeChange={setGrade}
      schoolSearch={schoolSearch}
      onSchoolSearchChange={setSchoolSearch}
      onRefresh={() => setRefreshKey((k) => k + 1)}
      dashboard={viewBranch === null ? NOTHING_ANALYZED : dashboard}
      insight={viewBranch === null ? NO_INSIGHT : insight}
      schoolTrends={schoolTrends}
      schoolExpanded={schoolExpanded}
      onSchoolExpandedChange={setSchoolExpanded}
      error={error}
      {...(branches?.canPick
        ? {
            branchPicker: {
              current: branches.current,
              options: branches.options,
              onPick: pickBranch,
            },
            uploadHint: false,
          }
        : {})}
    />
  );
}
