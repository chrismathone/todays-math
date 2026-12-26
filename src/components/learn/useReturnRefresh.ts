"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { readFailure } from "../readFailure";
import { onWindowReturn } from "../onWindowReturn";

/** 성공은 주소별로 받는다. 조회를 모두 마친 뒤에도 먼저 온 일시 장애가 거절을 가리지 않는다. */
export function strongestFailure(...parts: Read<unknown>[]) {
  const failures = parts.filter((p) => p.state === "failed");
  return (
    failures.find((p) => readFailure(p.error) === "login") ??
    failures.find((p) => readFailure(p.error) === "refused") ??
    failures[0]
  );
}

type Turn = { manual: boolean; session: number };

/** 한 화면에서 읽는 모든 자료는 같은 로그인 범위를 쓴다. 401이 오면 늦은 성공도 이전 자료도 버린다. */
export function useReturnRefresh() {
  const [state, setState] = useState<{ turn: Turn; login: boolean }>({
    turn: { manual: false, session: 0 },
    login: false,
  });
  const refresh = useCallback((manual: boolean) => {
    setState(({ turn, login }) => ({
      turn: { manual, session: turn.session + Number(login) },
      login: false,
    }));
  }, []);
  const again = useCallback(() => refresh(true), [refresh]);
  useEffect(() => onWindowReturn(() => refresh(false)), [refresh]);
  const { turn, login } = state;
  const deny = useCallback(() => {
    setState((current) =>
      current.turn === turn && !current.login
        ? { ...current, login: true }
        : current,
    );
  }, [turn]);
  return { turn, again, login, deny };
}

export type Read<T> =
  | { state: "loading"; data: null; error: null }
  | { state: "done"; data: T; error: null }
  | { state: "failed"; data: T | null; error: unknown };

/** 각 주소는 따로 끝낸다. 성공한 빈 목록도 즉시 반영하며, 일시 장애에만 같은 학생의 지난 줄을 둔다. */
export function useRead<T>(
  read: ((signal: AbortSignal) => Promise<T>) | null,
  { turn, login, deny }: ReturnType<typeof useReturnRefresh>,
): Read<T> {
  const [result, setResult] = useState<
    Read<T> & { source: typeof read; session: number }
  >();
  const current =
    result?.source === read && result?.session === turn.session && !login
      ? result
      : null;
  const blocked = useEffectEvent(
    () => readFailure(current?.error) === "refused",
  );
  useEffect(() => {
    if (!read || login || (!turn.manual && blocked())) return;
    const controller = new AbortController();
    const { signal } = controller;
    const session = turn.session;
    read(signal).then(
      (data) => {
        if (!signal.aborted)
          setResult({
            source: read,
            session,
            state: "done",
            data,
            error: null,
          });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        const kind = readFailure(error);
        if (kind === "login") deny();
        setResult((previous) => ({
          source: read,
          session,
          state: "failed",
          error,
          data:
            previous?.source === read &&
            previous.session === session &&
            kind === "temporary"
              ? previous.data
              : null,
        }));
      },
    );
    return () => controller.abort();
  }, [read, turn, login, deny]);
  return current ?? { state: "loading", data: null, error: null };
}
