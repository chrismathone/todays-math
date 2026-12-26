import { expect, it } from "vitest";
import { lesson } from "@/lib/examStudy/families/high/common2/HC20216";
import {
  E,
  same,
} from "@/lib/examStudy/families/high/common2/HC20216/../../check";

it("HC20216 해설에서 숫자로만 된 등식의 양변을 다시 계산한다", () => {
  let items = 0;
  let checked = 0;
  for (const spec of lesson.specs) {
    const more = spec.more!;
    for (const args of more.each()) {
      if (more.test?.(...args)) continue;
      const item = spec.make(...args);
      items++;
      for (const step of item.steps) {
        const line = typeof step === "string" ? step : step[0];
        for (const [, math] of line.matchAll(/\$([^$]+)\$/g)) {
          const parts = math.split(/\\(?:ge|le|ne)\b|[<>]/);
          for (const part of parts) {
            const eq = part.split("=").map((e) => e.trim());
            const numeric = (e: string) =>
              /^[0-9+*/().{}\s-]+$/.test(
                e.replace(/\\(?:d?frac|times|div|cdot)\b/g, ""),
              );
            for (let i = 1; i < eq.length; i++) {
              if (!numeric(eq[i - 1]) || !numeric(eq[i])) continue;
              expect(same(E(eq[i - 1]), E(eq[i])), line).toBe(true);
              checked++;
            }
          }
        }
      }
    }
  }
  expect(items).toBeGreaterThanOrEqual(16);
  expect(checked).toBeGreaterThan(0);
});
