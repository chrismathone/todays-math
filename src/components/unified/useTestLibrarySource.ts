"use client";

/**
 * 수학 «내 시험지»의 «오늘의 테스트» 줄(원장님 2026-12-09 «함께 보이게»).
 *
 * 매일 자동 출제 · 오늘의 테스트 생성 · 장바구니 · 예측 문제지가 세운 시험(`test` 표 — 반 · 학생에 묶인다)은 지금까지
 * `/tests/{id}` 화면과 메인의 «오늘의 테스트»에만 보였다. `GET /api/tests/library` 를 읽어 같은 목록의 한 종류로 싣는다.
 * 누르면 지금 쓰는 테스트 화면을 연다 — 고치기 · 지우기는 그 화면의 권한 · 동작을 따르고, 목록은 여는 단추만 세운다.
 * 담은 곳 표지는 표의 칸으로만(자동 출제 · 예측 문제지) — 장바구니 · 직접 생성은 가를 칸이 없어 표지 없음.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  testLibraryResponseSchema,
  type TestLibraryItem,
  type TestLibraryOrigin,
} from "@/contracts/test.contract";

import type { LibraryExtraSource, LibraryOrigin } from "./PrivateLibrary";

export const TEST_LIBRARY_KIND = { id: "test", label: "오늘의 테스트" };
const TEST_TYPE_TEXT = { daily: "일일테스트", review: "확인테스트" } as const;
/** 테스트 화면(`TestReview`)의 상태 글자와 같다 */
const TEST_STATUS_TEXT = {
  draft: "초안",
  confirmed: "확정됨",
  printed: "인쇄함",
} as const;
export const TEST_LIBRARY_ORIGINS: Readonly<
  Record<TestLibraryOrigin, LibraryOrigin>
> = {
  autoDraft: { id: "autoDraft", label: "자동 출제" },
  prediction: { id: "prediction", label: "예측 문제지" },
};

type State =
  | { status: "idle" | "loading" }
  | { status: "ready"; items: TestLibraryItem[]; total: number }
  | { status: "error"; message: string; unauthorized: boolean };

function testDateText(value: string) {
  const [, month, date] = value.split("-");
  return `${Number(month)}월 ${Number(date)}일`;
}

export function useTestLibrarySource({
  active,
  scope,
  onOpen,
}: {
  /** 수학 «내 시험지»가 보이고 시험 화면을 열 수 있을 때만 읽는다 */
  active: boolean;
  scope?: string;
  onOpen: (id: string) => void;
}): LibraryExtraSource | undefined {
  const [state, setState] = useState<State>({ status: "idle" });
  const [owner, setOwner] = useState(scope);
  if (owner !== scope) {
    setOwner(scope);
    setState({ status: "idle" });
  }
  const request = useRef<AbortController | null>(null);
  const fetchList = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    fetch("/api/tests/library", {
      signal: controller.signal,
      credentials: "same-origin",
    })
      .then(async (response) => {
        if (!response.ok) throw response;
        const { data } = testLibraryResponseSchema.parse(await response.json());
        if (controller.signal.aborted) return;
        setState({ status: "ready", items: data.items, total: data.total });
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({
          status: "error",
          unauthorized:
            (previous.status === "error" && previous.unauthorized) ||
            (reason instanceof Response && reason.status === 401),
          message: "오늘의 테스트를 불러오지 못했습니다. 새로고침해 주세요.",
        }));
      });
  }, []);
  const load = useCallback(() => {
    setState((current) =>
      current.status === "ready" ||
      (current.status === "error" && current.unauthorized)
        ? current
        : { status: "loading" },
    );
    fetchList();
  }, [fetchList]);
  const wanted = active && state.status === "idle";
  useEffect(() => () => request.current?.abort(), [scope]);
  useEffect(() => {
    if (wanted) fetchList();
  }, [wanted, fetchList, scope]);
  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  }, [onOpen]);
  return useMemo(() => {
    if (!active) return undefined;
    return {
      kind: TEST_LIBRARY_KIND,
      rows:
        state.status === "ready"
          ? state.items.map((item) => ({
              key: item.id,
              title: `${item.className || "반"} · ${TEST_TYPE_TEXT[item.testType]} ${testDateText(item.testDate)}`,
              problemCount: item.problemCount,
              createdAt: item.createdAt,
              updatedAt: item.createdAt,
              status: TEST_STATUS_TEXT[item.status],
              context: [
                `시험일 ${item.testDate}`,
                item.studentName ? `학생 ${item.studentName}` : "반 전체",
              ].join(" · "),
              origin: item.origin
                ? TEST_LIBRARY_ORIGINS[item.origin]
                : undefined,
              owned: item.mine,
              openTitle: "테스트 화면 열기",
              onOpen: () => open.current(item.id),
            }))
          : [],
      loading: state.status === "loading" || state.status === "idle",
      unauthorized: state.status === "error" && state.unauthorized,
      error: state.status === "error" ? state.message : undefined,
      notice:
        state.status === "ready" && state.total > state.items.length
          ? `오늘의 테스트는 최근 ${state.items.length}개만 보입니다.`
          : undefined,
      origins: Object.values(TEST_LIBRARY_ORIGINS),
      onRefresh: load,
    };
  }, [active, state, load]);
}
