"use client";

/**
 * 문항 목록 읽기(«듣기 문항» · 지문 은행의 «문항 고르기») — 조건이 바뀌면 처음부터, 아래로 내리면 이어서(2026-12-22).
 * 새 조건을 읽는 동안 앞의 목록을 흐리게 두고, 늦게 온 옛 조건의 답은 버린다.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  EnglishItemPage,
  EnglishItemQuery,
  EnglishItemRow,
  EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import { itemKey } from "./itemsModel";
import {
  PracticeRequestError,
  practiceErrorText,
  type TeacherPracticeSource,
} from "./source";

export interface PagesError {
  /** 표가 아직 없다(503) — 화면이 다른 길을 알려 준다 */
  waiting: boolean;
  message: string;
}
interface State {
  key: string;
  items: EnglishItemRow[];
  sets: EnglishItemSetRow[];
  total: number;
  facets: EnglishItemPage["facets"] | null;
  nextCursor: string | null;
  error: PagesError | null;
}
const EMPTY: State = {
  key: "",
  items: [],
  sets: [],
  total: 0,
  facets: null,
  nextCursor: null,
  error: null,
};

type ErrorText = (cause: unknown) => string;
const errorOf = (cause: unknown, text: ErrorText): PagesError => ({
  waiting: cause instanceof PracticeRequestError && cause.status === 503,
  message: text(cause),
});
const heads = (s: Pick<State, "items" | "sets">, n: number) =>
  [
    ...s.items.slice(0, n).map((i) => i.code),
    ...s.sets.slice(0, n).map((x) => x.setId),
  ].join();

export function useItemPages(
  source: Pick<TeacherPracticeSource, "items">,
  query: EnglishItemQuery,
  active: boolean,
  refresh = 0,
  /** 못 읽은 까닭의 말 — 모듈의 함수 하나를 준다(그릴 때마다 새로 짓지 않는다) */
  errorText: ErrorText = practiceErrorText,
) {
  const key = JSON.stringify(query);
  const [state, setState] = useState<State>(EMPTY);
  const [again, setAgain] = useState(0);
  const [more, setMore] = useState<{ key: string; error: string } | null>(null);
  const loadingMore = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    source.items(JSON.parse(key) as EnglishItemQuery, abort.signal).then(
      (page) => {
        if (abort.signal.aborted) return;
        setState((prev) => {
          const size = page.items.length + page.sets.length;
          // 다시 읽었는데 앞이 그대로면 내려 둔 자리를 지키고 값만 새로 고친다
          if (
            prev.key === key &&
            !prev.error &&
            heads(prev, size) === heads(page, size)
          ) {
            const items = new Map(page.items.map((i) => [i.code, i]));
            const sets = new Map(page.sets.map((x) => [x.setId, x]));
            return {
              ...prev,
              items: prev.items.map((i) => items.get(i.code) ?? i),
              sets: prev.sets.map((x) => sets.get(x.setId) ?? x),
              total: page.total,
              facets: page.facets,
            };
          }
          loadingMore.current?.abort();
          setMore(null);
          return { ...page, key, error: null };
        });
      },
      (cause: unknown) => {
        if (abort.signal.aborted) return;
        setState((prev) => ({
          ...EMPTY,
          key,
          facets: prev.facets,
          error: errorOf(cause, errorText),
        }));
      },
    );
    return () => abort.abort();
  }, [source, key, active, refresh, again, errorText]);

  const loadMore = useCallback(() => {
    if (state.key !== key || !state.nextCursor) return;
    if (loadingMore.current && !loadingMore.current.signal.aborted) return;
    const abort = new AbortController();
    loadingMore.current = abort;
    setMore({ key, error: "" });
    source
      .items(
        {
          ...(JSON.parse(key) as EnglishItemQuery),
          cursor: state.nextCursor,
        },
        abort.signal,
      )
      .then(
        (page) => {
          if (abort.signal.aborted) return;
          setState((prev) => {
            if (prev.key !== key) return prev;
            // 그사이 앞에 새 문항이 들어와 한 칸 밀려도 같은 줄이 두 번 서지 않는다
            const items = new Set(prev.items.map(itemKey));
            const sets = new Set(prev.sets.map((x) => x.setId));
            return {
              ...prev,
              items: [
                ...prev.items,
                ...page.items.filter((i) => !items.has(itemKey(i))),
              ],
              sets: [
                ...prev.sets,
                ...page.sets.filter((x) => !sets.has(x.setId)),
              ],
              nextCursor: page.nextCursor,
            };
          });
          setMore(null);
        },
        (cause: unknown) => {
          if (!abort.signal.aborted) setMore({ key, error: errorText(cause) });
        },
      )
      .finally(() => {
        if (loadingMore.current === abort) loadingMore.current = null;
      });
  }, [source, key, state.key, state.nextCursor, errorText]);
  useEffect(() => () => loadingMore.current?.abort(), []);

  const current = state.key === key;
  return {
    ...state,
    /** 지금 조건의 답을 기다린다(앞의 목록은 흐리게 남는다) */
    loading: active && !current,
    /** 한 번도 읽지 못했다 */
    first: state.key === "",
    loadingMore: more?.key === key && !more.error,
    moreError: more?.key === key ? more.error : "",
    loadMore,
    reload: useCallback(() => {
      setState((prev) => ({ ...prev, key: "", error: null }));
      setAgain((n) => n + 1);
    }, []),
  };
}
