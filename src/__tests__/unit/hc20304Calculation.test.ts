import { describe, it, expect } from "vitest";
import { E, put, same } from "@/lib/examStudy/families/high/check";
import { courseLessonSpecs } from "@/lib/examStudy/families/high/course";
import { passes } from "@/lib/examStudy/families/high/index";
import { pickMore, Taken } from "@/lib/examStudy/families/high/more";

const value = (s: string) =>
  E(
    s
      .replace(/(\d+)!/g, (_, n) =>
        String(
          Array.from({ length: Number(n) }, (_, i) => i + 1).reduce(
            (v, k) => v * k,
            1,
          ),
        ),
      )
      .replaceAll("\\times", "*")
      .replaceAll("\\cdot", "*"),
  );
const numeric = (s: string) =>
  /^[-+!*/\d.(){}^\\ ]+$/.test(
    s.replace(/\\(?:d?frac|times|cdot|left|right|sqrt)/g, ""),
  );
function verify(line: string) {
  const math = [...line.matchAll(/\$([^$]+)\$/g)].map((m) =>
    m[1]!
      .replaceAll(" ", "")
      .replaceAll("\\times", "*")
      .replaceAll("\\cdot", "*"),
  );
  let count = 0;
  for (const part of math) {
    const sides = part.split("=");
    for (let i = 1; i < sides.length; i++) {
      const l = sides[i - 1]!,
        r = sides[i]!;
      if (numeric(l) && numeric(r)) {
        expect(same(value(l), value(r)), line).toBe(true);
        count++;
      }
    }
  }
  for (const [, lhs, rhs, letter, root] of line
    .replaceAll("\\times", "*")
    .matchAll(
      /\$([-\d+()xtb*\\ ]+)=(-?\d+)\$(?:이므로|에서|이다\. 따라서|을 풀면|를 풀면)\s*\$([xtb])=(-?\d+)\$/g,
    )) {
    if (!lhs!.includes(letter!) || !numeric(lhs!.replaceAll(letter!, "1")))
      continue;
    expect(same(put(value(lhs!), letter!, Number(root)), E(rhs!)), line).toBe(
      true,
    );
    count++;
  }
  return count;
}

describe("HC20304 HC20306 HC20307 해설 등식 재계산", () => {
  it.each([
    "$4!=6$",
    "$3!=2$",
    "$-2x=-2$이므로 $x=4$이다.",
    "$1+3=7$",
    "$3" + "\\times 4=9$",
  ])("거짓 등식을 잡는다 %s", (s) => {
    expect(() => verify(s)).toThrow();
  });
  it("참인 식의 개수를 센다", () => {
    expect(verify("$3!=6$이고 $-2x=-8$이므로 $x=4$이다. $3+2=5$")).toBe(3);
  });
  for (const lesson of ["HC20304", "HC20306", "HC20307"]) {
    it(lesson + "의 해설과 만점 기준을 확인한다", () => {
      const own = courseLessonSpecs("공통수학2").find(
        (s) => s.lesson === lesson,
      )!;
      const taken = new Taken(),
        places = new Map<string, number>(),
        seen = new Set<string>();
      let count = 0;
      for (const s of own.specs) {
        const args = pickMore(
          s,
          [],
          taken,
          (a) => passes(lesson, s, a),
          places,
          undefined,
          seen,
          true,
        );
        for (const a of args) {
          const item = s.make(...(a as never[]));
          for (const step of item.steps)
            count += verify(typeof step === "string" ? step : step[0]);
        }
      }
      expect(count).toBeGreaterThan(0);
    });
  }
});
