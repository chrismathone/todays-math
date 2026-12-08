import { describe, expect, it } from "vitest";
import { studioAiErrorMessage } from "@/components/unified/useStudioAi";

// 2026-12-08 — 요청이 서버에 닿지 못하면 브라우저의 영어 오류문이 카드에 그대로 섰다(«Failed to fetch»).
describe("studioAiErrorMessage — 연결 실패는 우리 말로", () => {
  it.each([
    "Failed to fetch",
    "Load failed",
    "NetworkError when attempting to fetch resource.",
  ])("%s → 연결 안내", (message) => {
    expect(
      studioAiErrorMessage(new TypeError(message), "AI 처리에 실패했습니다."),
    ).toBe("서버에 연결하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
  });

  it("다른 오류는 그 글 그대로 · 오류가 아니면 기본 글", () => {
    expect(studioAiErrorMessage(new Error("읽지 못했습니다."), "x")).toBe(
      "읽지 못했습니다.",
    );
    expect(
      studioAiErrorMessage(
        new TypeError("Cannot read properties of undefined"),
        "x",
      ),
    ).toBe("Cannot read properties of undefined");
    expect(studioAiErrorMessage("boom", "AI 처리에 실패했습니다.")).toBe(
      "AI 처리에 실패했습니다.",
    );
  });
});
