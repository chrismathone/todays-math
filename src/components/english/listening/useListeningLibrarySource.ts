"use client";

/**
 * 영어 «내 시험지»의 듣기 세트 줄(2026-12-09 원장님 «모든 담은 시험지들을 각 과목의 '내 시험지'에서»).
 *
 * 자료은행에서 회차 · 문항을 담아 만든 듣기 시험지와 영어듣기에서 만든 세트는 `english_listening_set` 에 저장되고
 * 지금까지 영어듣기 화면에만 보였다. 이미 있는 목록(`GET /api/english/listening/sets` — 내 것 + 관리자면 지점 것)을
 * 그대로 읽어 같은 목록의 한 종류로 싣는다. 누르면 영어듣기에서 그 세트를 연다(셸의 `onOpen`).
 * 요약에는 어디서 담았는지(`provenance`)가 없어 «담은 곳» 표지는 달지 않는다(지어내지 않는다).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ListeningSetSummary } from "@/contracts/englishListeningHttp.contract";
import type { LibraryExtraSource } from "@/components/unified/PrivateLibrary";

import { ListeningRequestError, listeningRequest } from "./listeningClient";

type State =
  | { status: "idle" | "loading" }
  | { status: "ready"; items: ListeningSetSummary[] }
  | { status: "error"; message: string; unauthorized: boolean };

export function useListeningLibrarySource({
  active,
  scope,
  onOpen,
}: {
  /** «내 시험지»가 보이고 영어듣기 메뉴가 있을 때만 읽는다 */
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
  /** 읽기만 — 처음 읽기(«idle»도 읽는 중으로 보인다)와 새로고침(«loading»으로 바꾼 뒤)이 같이 쓴다. */
  const fetchList = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    listeningRequest<ListeningSetSummary[]>("/sets", controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(items)) throw new Error("invalid list");
        setState({ status: "ready", items });
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({
          status: "error",
          unauthorized:
            (previous.status === "error" && previous.unauthorized) ||
            (reason instanceof ListeningRequestError && reason.status === 401),
          message: "듣기 세트를 불러오지 못했습니다. 새로고침해 주세요.",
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
    if (!active && state.status === "idle") return undefined;
    return {
      kind: { id: "englishListening", label: "듣기 세트" },
      rows:
        state.status === "ready"
          ? state.items.map((item) => ({
              key: item.id,
              title: item.title,
              problemCount: item.groupCount,
              createdAt: item.updatedAt,
              updatedAt: item.updatedAt,
              context: item.level ?? undefined,
              onOpen: () => open.current(item.id),
            }))
          : [],
      loading: state.status === "loading" || state.status === "idle",
      unauthorized: state.status === "error" && state.unauthorized,
      error: state.status === "error" ? state.message : undefined,
      onRefresh: load,
    };
  }, [active, state, load]);
}
