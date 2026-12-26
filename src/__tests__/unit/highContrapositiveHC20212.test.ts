import { expect, it } from "vitest";
import { lesson } from "@/lib/examStudy/families/high/common2/HC20212";

it("HC20212 정수 경계의 발문에서 직접 두 상한과 결론의 실패를 읽는다", () => {
  const s = lesson.specs.find((x) => x.key === "contra-constant")!;
  const symbols: string[] = [];
  for (const args of s.more!.each()) {
    const c = s.make(...args);
    if (!c.form) continue;
    const parts = [s.prompt].flat()[c.form].split("@");
    const printed = parts.reduce(
      (out, part, i) => (i === 0 ? part : out + c.slots[i - 1] + part),
      "",
    );
    const m =
      /\$(\d+)x\+(\d+)y(>|\\ge\s*)a\$이면 \$x>(\d+)\$ 또는 \$y>(\d+)\$/.exec(
        printed,
      );
    expect(m, printed).not.toBeNull();
    const [, u, v, sign, b, d] = m!;
    const cap = Number(u) * Number(b) + Number(v) * Number(d);
    const boundary = Number(c.answer.replaceAll("$", ""));
    const fails = (a: number) => (sign === ">" ? cap > a : cap >= a);
    expect(fails(boundary), printed).toBe(false);
    expect(fails(boundary - 1), printed).toBe(true);
    symbols.push(sign.trim());
  }
  expect(symbols.sort()).toEqual([">", "\\ge"]);
});
