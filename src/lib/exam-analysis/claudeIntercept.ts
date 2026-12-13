import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import type { ExamClaudeRequest, ExamClaudeResult } from "./claudeTransport";

/**
 * 기출분석 Claude 전송의 가로채기 자리 — 지금 쓰는 쪽은 시연 녹화본 하나다(`studio-demo/examDemo.server.ts`,
 * 원장님 2026-12-13 «미리 한 번 돌려 둔 결과를 지금 분석하는 것처럼»). 요청 하나의 비동기 흐름 안에서만 산다
 * (`AsyncLocalStorage`) — 다른 요청 · 다른 계정은 이 자리가 비어 있어 전과 똑같이 바로 보낸다.
 * 전송(`callClaude`)만 갈린다: 지시문 만들기 · 결과 읽기 · 저장 · 사용량 기록은 그대로 지나간다.
 */
export type ExamClaudeInterceptor = (
  request: ExamClaudeRequest,
  send: () => Promise<ExamClaudeResult>,
) => Promise<ExamClaudeResult>;

const slot = new AsyncLocalStorage<ExamClaudeInterceptor>();

export function runWithExamClaudeInterceptor<T>(
  interceptor: ExamClaudeInterceptor,
  run: () => Promise<T>,
): Promise<T> {
  return slot.run(interceptor, run);
}

export const currentExamClaudeInterceptor = (): ExamClaudeInterceptor | null =>
  slot.getStore() ?? null;

/**
 * 시연 녹화본이 걸린 흐름에서만 잠깐 머문다 — 분석 단계 메시지가 화면에 다 보이게(원장님 2026-12-13
 * «단계가 다 보이도록»). 평소(가로채기 없음)에는 바로 돌아간다.
 */
export async function holdForExamDemo(
  ms: number,
  sleep: (ms: number) => Promise<void> = (value) =>
    new Promise((resolve) => setTimeout(resolve, value)),
): Promise<void> {
  if (!currentExamClaudeInterceptor() || ms <= 0) return;
  await sleep(ms);
}
