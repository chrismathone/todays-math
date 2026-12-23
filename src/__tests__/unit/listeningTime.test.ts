import { describe, expect, it } from "vitest";
import { timeMs, timeText } from "@/components/english/maker/listeningTime";

describe("듣기 자리 표기", () => {
  it.each([
    [0, "0:00"],
    [7000, "0:07"],
    [62_500, "1:02.5"],
    [600_050, "10:00.05"],
  ])("%d ms ↔ %s", (ms, text) => {
    expect(timeText(ms)).toBe(text);
    expect(timeMs(text)).toBe(ms);
  });
  it("초만 적어도 읽고, 읽을 수 없으면 null 이다", () => {
    expect(timeMs("7")).toBe(7000);
    for (const text of ["", "0:", "1:75", "가", "-1"])
      expect(timeMs(text)).toBeNull();
  });
});
