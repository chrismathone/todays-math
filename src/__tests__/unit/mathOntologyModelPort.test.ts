import { it, expect, vi } from "vitest";
import { ontologyDigest } from "@/lib/math-ontology/compiler/canonical";
const call = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
// 출력 한도(insightMaxOutputTokens — 3a9c58715 부터 model.server 가 부른다)는 제품 함수 그대로 쓰고 모델 고르기만 갈아 끼운다.
vi.mock("@/lib/math-insight/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/math-insight/config")>()),
  insightModelConfig: () => ({ vendor: "anthropic", model: "synthetic-only" }),
}));
vi.mock("@/lib/studio-ai/api", () => ({ runModelApi: call }));
import { requestOntologyCompletion } from "@/lib/math-ontology/retrieval/model.server";
import { ontologyIntentJsonSchema } from "@/lib/math-ontology/retrieval/modelSchemas";
it("forwards the static provider grammar and captures the exact original returned-text receipt once", async () => {
  const raw =
    '```json\n{"intent":"unknown","searchTerms":[],"context":"global"}\n```';
  const receipt = {
    vendor: "anthropic",
    requestedModel: "synthetic-only",
    reportedModel: null,
    responseId: null,
    completionReason: "end_turn",
    responseTextHash: ontologyDigest(raw),
    usage: null,
  };
  call.mockImplementationOnce(async (input) => {
    input.onReceipt(receipt);
    return raw;
  });
  const result = await requestOntologyCompletion(
    "synthetic prompt",
    new AbortController().signal,
    ontologyIntentJsonSchema,
  );
  expect(call).toHaveBeenCalledTimes(1);
  expect(call.mock.calls[0][0]).toMatchObject({
    jsonSchema: ontologyIntentJsonSchema,
    maxOutputTokens: 1600 + 6000,
    singleAttempt: true,
    suppressUpstreamDetails: true,
  });
  expect(result).toEqual({ raw, receipt });
});
