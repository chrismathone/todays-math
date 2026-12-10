// @vitest-environment node
/**
 * 듣기평가 연습 수동 도구의 값 상한(`--cap`) — 숫자가 아니거나 음수거나 값이 없으면 거절한다(검토 S3 · 2차 검토 2S6).
 * `args()` 는 값 없는 인자를 `true` 로 두고 `Number(true)` 는 1 이라, 값 없이 주면 상한이 $1 로 바뀌었다.
 */
import { describe, expect, it } from "vitest";
import {
  parseCap,
  parseArgs,
} from "../../../scripts/listening-practice/cliArgs.mts";

describe("값 상한 읽기", () => {
  it("값이 없으면 기본값 · 0 이상의 숫자면 그 값", () => {
    expect(parseCap(undefined, 0.5)).toBe(0.5);
    expect(parseCap("2", 0.5)).toBe(2);
    expect(parseCap("0", 0.5)).toBe(0);
  });
  it("숫자가 아님 · 음수 · 값 없이 준 --cap 은 거절(null)", () => {
    expect(parseCap("abc", 0.5)).toBeNull();
    expect(parseCap("-1", 0.5)).toBeNull();
    expect(parseCap("NaN", 0.5)).toBeNull();
    expect(parseCap(true, 0.5)).toBeNull();
    expect(parseCap(parseArgs(["--cap", "--yes"]).cap, 0.5)).toBeNull();
  });
  it("인자 읽기 — 값 있는 것 · 값 없는 것", () => {
    expect(parseArgs(["--only", "중1/2025-1", "--yes", "--cap", "3"])).toEqual({
      only: "중1/2025-1",
      yes: true,
      cap: "3",
    });
  });
});
