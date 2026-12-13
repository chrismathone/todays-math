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

type ExamDemoContext = {
  intercept: ExamClaudeInterceptor;
  holdStep: () => Promise<void>;
};

const slot = new AsyncLocalStorage<ExamDemoContext>();

export function runWithExamClaudeInterceptor<T>(
  context: ExamDemoContext,
  run: () => Promise<T>,
): Promise<T> {
  return slot.run(context, run);
}

export const currentExamClaudeInterceptor = (): ExamClaudeInterceptor | null =>
  slot.getStore()?.intercept ?? null;

/** 시연 요청에만 녹화·재생에 맞는 단계 표시 시간이 있다. */
export async function holdForExamDemo(): Promise<void> {
  await slot.getStore()?.holdStep();
}
