"use client";

import { useEffect, useState } from "react";

import {
  schoolTrendListResponseSchema,
  trendDashboardResponseSchema,
  trendInsightResponseSchema,
  type SchoolTrendCardView,
  type TrendDashboardView,
  type TrendInsightState,
} from "@/contracts/examAnalysisTrends.contract";

import { SchoolTrendsView } from "./SchoolTrendsView";

/**
 * 기출분석 «학교 경향» 탭 — 세 라우트를 읽어 `SchoolTrendsView` 에 넣는다(mathlab 화면의 읽기 차례 그대로).
 * - 대시보드 · 인사이트: 학년 · 학교명이 바뀔 때마다(학교명은 입력이 멈춘 뒤 한 번).
 * - 학교별 경향: 펼쳤을 때만(원본과 같다 — 학년 거르기는 걸리지 않는다).
 * 인사이트는 **읽기만 한다** — 원본의 [인사이트 생성]처럼 AI 를 부르지 않는다(배치가 만든다).
 */

/** 학교명 입력이 멈춘 뒤 읽는 간격 */
const SEARCH_DELAY_MS = 300;
const LOAD_FAILED = "데이터 로드 실패";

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

export function SchoolTrendsPanel() {
  const [grade, setGrade] = useState("");
  const [schoolSearch, setSchoolSearch] = useState("");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [dashboard, setDashboard] = useState<TrendDashboardView | null>(null);
  const [insight, setInsight] = useState<TrendInsightState | null>(null);
  const [schoolTrends, setSchoolTrends] = useState<
    SchoolTrendCardView[] | null
  >(null);
  const [schoolExpanded, setSchoolExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 학교명은 입력이 멈춘 뒤에 읽는다
  useEffect(() => {
    const id = setTimeout(
      () => setSearch(schoolSearch.trim()),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(id);
  }, [schoolSearch]);

  useEffect(() => {
    const ctrl = new AbortController();
    const q = { grade, schoolName: search };
    Promise.all([
      read(
        `/api/exam-analysis/trends${queryString({ mode: "dashboard", ...q })}`,
        trendDashboardResponseSchema,
        ctrl.signal,
      ),
      read(
        `/api/exam-analysis/trends/insights${queryString(q)}`,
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
  }, [grade, search, refreshKey]);

  useEffect(() => {
    if (!schoolExpanded) return;
    const ctrl = new AbortController();
    read(
      `/api/exam-analysis/trends${queryString({ schoolName: search })}`,
      schoolTrendListResponseSchema,
      ctrl.signal,
    )
      .then(setSchoolTrends)
      .catch((e: unknown) => {
        if (!isAbort(e)) setError(LOAD_FAILED);
      });
    return () => ctrl.abort();
  }, [schoolExpanded, search, refreshKey]);

  return (
    <SchoolTrendsView
      grade={grade}
      onGradeChange={setGrade}
      schoolSearch={schoolSearch}
      onSchoolSearchChange={setSchoolSearch}
      onRefresh={() => setRefreshKey((k) => k + 1)}
      dashboard={dashboard}
      insight={insight}
      schoolTrends={schoolTrends}
      schoolExpanded={schoolExpanded}
      onSchoolExpandedChange={setSchoolExpanded}
      error={error}
    />
  );
}
