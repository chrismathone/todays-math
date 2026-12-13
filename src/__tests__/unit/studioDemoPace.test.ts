import { afterEach, expect, it, vi } from "vitest";

import { StudioAiQueue } from "@/components/unified/studioAiQueue";
import {
  STUDIO_DEMO_ACTION_PACE,
  STUDIO_DEMO_SOURCE,
  studioDemoDelayMs,
} from "@/lib/studio-demo/source";

const PAGE_OCR_RECORDED_MS = [5_953, 7_159, 3_773, 3_887, 3_770, 3_936];
// 문항 20개에는 녹화 범위 안의 대표 시간 네 개를 반복해 사용한다.
const OCR_SAMPLES_MS = [3_400, 5_100, 6_800, 8_500];
const FIGURE_SAMPLES_MS = [9_900, 22_500, 44_500, 33_000];

type ReplayAction = "page-ocr" | "ocr" | "figure-redraw";

async function replayExtraction(figureCount: number) {
  const queue = new StudioAiQueue();
  const enqueue = (action: ReplayAction, recordedMs: number) =>
    queue.enqueue(
      new AbortController().signal,
      () =>
        new Promise<void>((resolve) => {
          const pace =
            STUDIO_DEMO_ACTION_PACE[action] ?? STUDIO_DEMO_SOURCE.pace;
          setTimeout(resolve, studioDemoDelayMs(pace, recordedMs));
        }),
    );

  const startedAt = Date.now();
  await Promise.all(PAGE_OCR_RECORDED_MS.map((ms) => enqueue("page-ocr", ms)));

  // 쪽 확인을 마친 시점부터 문항을 읽고, 그림은 해당 문항을 읽은 뒤 같은 큐에 넣는다.
  const digitizationStartedAt = Date.now();
  const ocrJobs = Array.from({ length: 20 }, (_, index) =>
    enqueue("ocr", OCR_SAMPLES_MS[index % OCR_SAMPLES_MS.length]!),
  );
  const figureJobs = ocrJobs
    .slice(0, figureCount)
    .map((ocr, index) =>
      ocr.then(() => enqueue("figure-redraw", FIGURE_SAMPLES_MS[index]!)),
    );
  await Promise.all([...ocrJobs, ...figureJobs]);

  const finishedAt = Date.now();
  return {
    totalMs: finishedAt - startedAt,
    digitizationMs: finishedAt - digitizationStartedAt,
  };
}

afterEach(() => vi.useRealTimers());

it.each([3, 4])(
  "문제 추출 재생은 문항 20개와 그림 %i개를 처리할 때 두 구간 모두 30~40초에 끝난다",
  async (figureCount) => {
    vi.useFakeTimers();
    const replay = replayExtraction(figureCount);
    await vi.runAllTimersAsync();
    const { totalMs, digitizationMs } = await replay;

    expect
      .soft(totalMs, "쪽 읽기부터 디지털화 완료까지")
      .toBeGreaterThanOrEqual(30_000);
    expect
      .soft(totalMs, "쪽 읽기부터 디지털화 완료까지")
      .toBeLessThanOrEqual(40_000);
    expect.soft(digitizationMs, "디지털화만").toBeGreaterThanOrEqual(30_000);
    expect.soft(digitizationMs, "디지털화만").toBeLessThanOrEqual(40_000);
  },
);
