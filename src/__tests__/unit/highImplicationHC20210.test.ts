import { expect, it } from "vitest";
import { lesson } from "@/lib/examStudy/families/high/common2/HC20210";

it("HC20210 결론의 줄에 명제의 물음을 붙이지 않는다", () => {
  for (const s of lesson.specs)
    for (const prompt of [s.prompt].flat()) {
      expect(prompt).not.toMatch(/\$q:[^\n]*명제/);
    }
});
