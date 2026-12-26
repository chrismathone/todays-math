import { expect, it } from "vitest";
import { lesson } from "@/lib/examStudy/families/high/common2/HC20212";

it("HC20212 정수 경계의 발문에서 직접 두 상한과 결론의 실패를 읽는다", () => {
  const s = lesson.specs.find((x) => x.key === "contra-constant")!;
  let seen = 0;
  for (const args of s.more!.each()) {
    const c = s.make(...args);
    if (c.form !== 1) continue;
    const parts = [s.prompt].flat()[1].split("@");
    const printed = parts.reduce(
      (out, part, i) => (i === 0 ? part : out + c.slots[i - 1] + part),
      "",
    );
    const m = /\$(\d+)x\+y>a\$이면 \$x>(\d+)\$ 또는 \$y>(\d+)\$/.exec(printed);
    expect(m, printed).not.toBeNull();
    const [, u, b, d] = m!.map(Number);
    const boundary = Number(c.answer.replaceAll("$", ""));
    expect(u * b + d).toBe(boundary);
    seen++;
  }
  expect(seen).toBe(2);
});
