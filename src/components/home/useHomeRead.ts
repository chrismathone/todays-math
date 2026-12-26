"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { kstNow } from "@/lib/home/day";

import { onWindowReturn } from "../onWindowReturn";

const TIMEOUT_MS = 20_000;
/** 창으로 돌아올 때 다시 읽는 간격 — 창을 오갈 때마다 묻지 않는다 */
const REFRESH_MS = 60_000;

class HomeReadError extends Error {
  constructor(readonly status: number) {
    super(`home read ${status}`);
  }
}

export type HomeLoader = (
  url: string,
  options: { signal: AbortSignal },
) => Promise<unknown>;

const fetchJson: HomeLoader = async (url, { signal }) => {
  const response = await fetch(url, {
    signal,
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) throw new HomeReadError(response.status);
  return response.json();
};

export type HomeRead<T> = {
  /** 마지막으로 읽은 값 — 주소가 바뀌면 새 값이 올 때까지 앞 주소의 값이다(`fresh` 로 가른다) */
  data?: T;
  /** `data` 가 지금 주소의 값인가 */
  fresh: boolean;
  failed: boolean;
  retry: () => void;
};

/**
 * 홈의 읽기 하나. `url` 이 null 이면 아무것도 묻지 않는다.
 * 창으로 돌아오면 조용히 다시 읽고, 그때 실패하면 보던 값을 둔다. 로그인이 풀렸으면(401) 보던 값도 걷는다.
 */
export function useHomeRead<T>(
  url: string | null,
  parse: (body: unknown) => T,
  load: HomeLoader = fetchJson,
): HomeRead<T> {
  const [state, setState] = useState<{
    url: string;
    data?: T;
    failed: boolean;
  }>();
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({ parse, load });
  useEffect(() => {
    latest.current = { parse, load };
  });

  useEffect(() => {
    if (!url) return;
    let controller: AbortController | undefined;
    let started = -Infinity;
    const read = async () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      started = performance.now();
      const timer = window.setTimeout(() => {
        current.abort();
        fail(0);
      }, TIMEOUT_MS);
      try {
        const body = await latest.current.load(url, { signal: current.signal });
        if (current.signal.aborted) return;
        const data = latest.current.parse(body);
        setState({ url, data, failed: false });
      } catch (error) {
        if (!current.signal.aborted)
          fail(error instanceof HomeReadError ? error.status : 0);
      } finally {
        window.clearTimeout(timer);
      }
    };
    const fail = (status: number) =>
      setState((previous) =>
        previous?.url === url && previous.data !== undefined && status !== 401
          ? previous
          : { url, failed: true },
      );
    void read();
    const stop = onWindowReturn(() => {
      if (performance.now() - started >= REFRESH_MS) void read();
    }, 80);
    return () => {
      stop();
      controller?.abort();
    };
  }, [url, attempt]);

  const retry = useCallback(() => {
    setState((previous) => previous && { ...previous, failed: false });
    setAttempt((value) => value + 1);
  }, []);
  const mine = url !== null && state?.url === url;
  return {
    data: url === null ? undefined : state?.data,
    fresh: mine && state.data !== undefined,
    failed: mine && state.failed,
    retry,
  };
}

const listeners = new Set<() => void>();
let ticking: number | undefined;
function subscribe(listener: () => void) {
  listeners.add(listener);
  ticking ??= window.setInterval(() => {
    for (const each of listeners) each();
  }, 20_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.clearInterval(ticking);
    ticking = undefined;
  };
}
const minuteNow = () => {
  const { day, time } = kstNow(new Date());
  return `${day} ${time}`;
};
/** 지금의 학원 날짜와 시각 — 분이 바뀔 때만 다시 그린다. 서버가 그린 첫 화면에서는 null. */
export function useKstNow(): { day: string; time: string } | null {
  const now = useSyncExternalStore(subscribe, minuteNow, () => "");
  return now ? { day: now.slice(0, 10), time: now.slice(11) } : null;
}
