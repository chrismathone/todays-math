import "server-only";
import { createHash } from "node:crypto";

import table from "./briefSolutions.json";

const BRIEF: Record<string, { from: string; text: string } | undefined> = table;

/**
 * 은행에 싣는 서술형 풀이 — 원장님 2026-12-22 «이정도 해설이면 되는거 아닌가»(3~6줄).
 * 엔진의 긴 증명은 검산과 채점 기준의 근거로 그대로 두고, 사람이 줄여 검토한 글이 있으면 그것을 싣는다.
 * 엔진의 증명이 바뀌면(`from` 지문이 다르면) 낡은 짧은 글을 쓰지 않는다.
 * 표는 `scripts/qa/brief-solutions/sync-code.py` 가 은행에 실은 원장에서 만든다 — 손으로 고치지 않는다.
 */
export function bankSolution(externalId: string, proof: string): string {
  const brief = BRIEF[externalId];
  if (!brief) return proof;
  const digest = createHash("sha256").update(proof).digest("hex");
  return digest.startsWith(brief.from) ? brief.text : proof;
}
