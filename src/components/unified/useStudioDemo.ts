"use client";

import { useEffect, useState } from "react";
import { useDevAi } from "./useDevAi";
import {
  createStudioDemoSession,
  sha256OfFile,
  studioDemoKeys,
} from "./studioDemo";
import { getStudioEndpoints } from "@/lib/studio-ai/endpoints";
import {
  findStudioDemoSource,
  STUDIO_DEMO_SOURCES,
  STUDIO_DEMO_NO_CAP_MS,
  STUDIO_DEMO_SPEED,
  studioDemoDelayMs,
  type StudioDemoPace,
} from "@/lib/studio-demo/source";
import {
  StudioDemoRecordingSchema,
  type StudioDemoEntry,
} from "@/contracts/studioDemo.contract";

/**
 * 문제 추출 시연을 켜고 끈다(원장님 2026-11-11 «로그인해서 문제 추출 탭 들어가면 자동으로 이어지게» ·
 * «시연 PDF 일 때만»). 원본 목록에 시연 PDF(크기 → 지문)가 있으면 서버에 녹화본을 묻는다 — 시연 계정이 아니면
 * 서버가 404 라 아무 일도 없다. 녹화본을 받으면 AI 요청을 녹화본으로 답하고, 없는 요청은 실제로 보내 덧붙여
 * 저장한다. 시연 PDF 가 빠지면 가로채기를 걷는다. 화면에는 아무것도 더하지 않는다 — 진짜와 같아야 한다.
 */
export function useStudioDemo(
  sources: readonly { kind: string; original?: File }[],
  {
    catalog = STUDIO_DEMO_SOURCES,
    saveDelay = 1500,
  }: {
    /** 시연 원본 목록(크기 → 지문 → 빠르기) — 시험만 갈아 끼운다 */
    catalog?: readonly {
      bytes: number;
      sha256: string;
      pace?: StudioDemoPace;
    }[];
    saveDelay?: number;
  } = {},
) {
  const { setInterceptor } = useDevAi();
  // 원본이 여럿이다(2026-12-13) — 크기가 맞는 첫 PDF 를 지문으로 가린다. 기출분석의 «문제 추출로 열기»가 가져온
  // 원본도 같은 길(`importFiles` → `original`)로 들어와 똑같이 걸린다.
  const sizes = new Set(catalog.map((item) => item.bytes));
  const file = sources.find(
    (item) =>
      item.kind === "pdf" &&
      item.original !== undefined &&
      sizes.has(item.original.size),
  )?.original;
  // 목록을 새 배열로 넘겨도 다시 묻지 않게 — 내용(지문 · 빠르기)이 같으면 같은 목록이다.
  const catalogKey = JSON.stringify(catalog);
  useEffect(() => {
    if (!file) return;
    const known = JSON.parse(catalogKey) as typeof catalog;
    let closed = false;
    let pending: StudioDemoEntry[] | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let matched = "";
    const endpoint = getStudioEndpoints().demo;
    const save = () => {
      timer = undefined;
      if (!pending) return;
      const entries = pending;
      pending = null;
      void fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sha256: matched, entries }),
      }).catch(() => {});
    };
    void (async () => {
      const sha256 = await sha256OfFile(file).catch(() => "");
      const source = findStudioDemoSource(sha256, known);
      if (closed || !source) return;
      matched = sha256;
      const pace: StudioDemoPace = source.pace ?? {
        speed: STUDIO_DEMO_SPEED,
        minMs: 0,
        maxMs: STUDIO_DEMO_NO_CAP_MS,
      };
      const response = await fetch(`${endpoint}?sha256=${sha256}`, {
        cache: "no-store",
      }).catch(() => null);
      if (closed || !response?.ok) return;
      const recording = StudioDemoRecordingSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (closed || !recording.success) return;
      const session = createStudioDemoSession({
        entries: recording.data.entries,
        delay: (ms) => studioDemoDelayMs(pace, ms),
        keysOf: studioDemoKeys,
        onRecord: (entries) => {
          pending = entries;
          clearTimeout(timer);
          timer = setTimeout(save, saveDelay);
        },
      });
      setInterceptor(session.intercept);
    })();
    return () => {
      closed = true;
      setInterceptor(null);
      if (timer) {
        clearTimeout(timer);
        save();
      }
    };
  }, [file, catalogKey, saveDelay, setInterceptor]);
}

/**
 * 서버에 둔 시연 시험지(원장님 2026-11-11 «어디서든 아이디로 접속해 시연할 수 있게») — 발표하는 PC 에 파일이 없어도
 * 시연 계정이면 받아 연다. 시연 계정이 아니거나 올려 둔 파일이 없으면 서버가 404 라 null(아무것도 안 보인다).
 * 받은 파일은 «내 컴퓨터에서 선택»과 같은 길로 연다 — 그 뒤는 위 `useStudioDemo` 가 지문으로 알아본다.
 * 시연 시험지는 수학이다 — 오늘 영어 «문제 추출»은 `enabled = false` 로 묻지도 않는다(리드 검토 E).
 */
export function useStudioDemoFile(enabled = true): {
  name: string;
  open: () => Promise<File>;
} | null {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let closed = false;
    void (async () => {
      const response = await fetch(`${getStudioEndpoints().demo}?file=info`, {
        cache: "no-store",
      }).catch(() => null);
      if (closed || !response?.ok) return;
      const info = (await response.json().catch(() => null)) as {
        name?: unknown;
      } | null;
      if (!closed && typeof info?.name === "string") setName(info.name);
    })();
    return () => {
      closed = true;
    };
  }, [enabled]);
  if (!enabled || !name) return null;
  return {
    name,
    open: async () => {
      const response = await fetch(`${getStudioEndpoints().demo}?file=pdf`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("시연 시험지를 받지 못했습니다.");
      return new File([await response.arrayBuffer()], name, {
        type: "application/pdf",
      });
    },
  };
}
