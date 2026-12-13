// @vitest-environment node
import { expect, it } from "vitest";
import { m2InequalitiesFamilies as authors } from "@/lib/examStudy/families/reasoning/m2Inequalities";
import { frameLengths } from "@/lib/examStudy/families/reasoning/m2Inequalities/frameLengths";
import { radioStop } from "@/lib/examStudy/families/reasoning/m2Inequalities/radioStop";
import { matchingRays } from "@/lib/examStudy/families/reasoning/m2Inequalities/matchingRays";
import { lostCounts } from "@/lib/examStudy/families/reasoning/m2Inequalities/lostCounts";
import { truthRanges } from "@/lib/examStudy/families/reasoning/m2Inequalities/truthRanges";
import { pairedInputs } from "@/lib/examStudy/families/reasoning/m2Inequalities/pairedInputs";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const tuple = (...xs: number[]) => `$(${xs.join(",")})$`;
const signed = (n: number) => (n > 0 ? "+" + n : String(n));

it.each(pairedInputs.cases)(
  "두 대입식 각각의 참·거짓과 정수만큼 이동을 확인한다 %#",
  ({ parameters, content, answer }) => {
    const { p, d, op, h, s, e, a, l, b, r } = parameters as {
      p: number;
      d: number;
      op: string;
      h: number;
      s: number;
      e: number;
      a: number;
      l: number;
      b: number;
      r: number;
    };
    const good = (x: number) => {
      const left = (p - x) / d,
        right = (h * (x + s)) / e;
      return op === "<"
        ? left < right
        : op === ">"
          ? left > right
          : op === "\\le "
            ? left <= right
            : left >= right;
    };
    const correct: string[] = [],
      moved: string[] = [];
    const shift = [1, 2, 3].find((t) => l + a * t !== 0 && r + b * t !== 0)!;
    for (let n = -100; n <= 100; n++) {
      const xs = [a * n + l, b * n + r].filter(good);
      if (xs.length === 1) {
        correct.push(tuple(n, xs[0]));
        moved.push(tuple(n - shift, xs[0]));
      }
    }
    expect(correct.length).toBeGreaterThanOrEqual(2);
    expect(answer).toBe(correct.join(", "));
    expect(pairedInputs.solve(content)).toBe(answer);
    const shifted = content
      .replace(`${a}n${signed(l)}`, `${a}n${signed(l + a * shift)}`)
      .replace(`${b}n${signed(r)}`, `${b}n${signed(r + b * shift)}`);
    expect(pairedInputs.solve(shifted)).toBe(moved.join(", "));
    expect(() =>
      pairedInputs.solve(content.replace(`${b}n`, `${-b}n`)),
    ).toThrow();
  },
);

it.each(frameLengths.cases)(
  "두 밑변의 순서, 넓이, 세 변의 조건을 대입하고 정확히와 적어도를 바꾼다 %#",
  ({ parameters, content, answer }) => {
    const { a, h, long, min, left, max, right, n, exact } = parameters as {
      a: number;
      h: number;
      long: boolean;
      min: number;
      left: boolean;
      max: number;
      right: boolean;
      n: number;
      exact: boolean;
    };
    const all: number[] = [],
      just: number[] = [];
    for (let k = 1; k <= 100; k++) {
      let count = 0;
      for (let x = 1; x <= 100; x++) {
        if (long ? x <= a : x >= a) continue;
        const area = (h * (x + a)) / 2;
        if (left ? area < min : area <= min) continue;
        if (right ? area > max : area >= max) continue;
        if (x + k > a && a + x > k && k + a > x) count++;
      }
      if (count >= n) all.push(k);
      if (count === n) just.push(k);
    }
    function values(text: string) {
      const nums = Array.from(text.matchAll(/\d+/g), (m) => Number(m[0]));
      return text.includes("\\le")
        ? Array.from({ length: nums[1] - nums[0] + 1 }, (_, i) => nums[0] + i)
        : nums;
    }
    expect(values(answer)).toEqual(exact ? just : all);
    const alt = content.replace(
      exact ? "정확히" : "적어도",
      exact ? "적어도" : "정확히",
    );
    expect(values(frameLengths.solve(alt))).toEqual(exact ? all : just);
    expect(() =>
      frameLengths.solve(content.replace(`$${a}$`, "$x$")),
    ).toThrow();
  },
);

it.each(radioStop.cases)(
  "분 단위로 겹친 시간을 세고 방송 종료와 귀환 경계의 등호를 따로 바꾼다 %#",
  ({ parameters, answer, content }) => {
    const {
      gap,
      u,
      v,
      kind,
      rest,
      start,
      finish,
      minimum,
      weak,
      deadline,
      inTime,
    } = parameters as {
      gap: number;
      u: number;
      v: number;
      kind: string;
      rest: number;
      start: number;
      finish: number;
      minimum: number;
      weak: boolean;
      deadline: number;
      inTime: boolean;
    };
    function direct(inclusive: boolean, allowEnd: boolean) {
      const hits: string[] = [];
      for (let k = 1; k <= 20; k++) {
        if (
          (kind === "홀수" && k % 2 === 0) ||
          (kind === "짝수" && k % 2 === 1)
        )
          continue;
        const begin = (k * gap * 60) / (1000 * u);
        const ret = (k * gap * 60) / (1000 * v);
        const home = begin + rest + ret;
        if (home >= deadline + Number(allowEnd)) continue;
        let heard = 0;
        for (let t = begin; t < begin + rest; t++)
          if (t >= start && t < finish) heard++;
        if (heard >= minimum + Number(!inclusive)) hits.push(`$${k}$`);
      }
      return hits.join(", ");
    }
    expect(answer).toBe(direct(weak, inTime));
    for (const [changed, expected] of [
      [
        content.replace(weak ? "이상" : "초과", weak ? "초과" : "이상"),
        direct(!weak, inTime),
      ],
      [
        content.replace(inTime ? "이하" : "미만", inTime ? "미만" : "이하"),
        direct(weak, !inTime),
      ],
    ]) {
      if (expected) expect(radioStop.solve(changed)).toBe(expected);
      else expect(() => radioStop.solve(changed)).toThrow();
    }
    expect(() =>
      radioStop.solve(content.replace("방송이 나온다", "방송이 중지된다")),
    ).toThrow();
  },
);

it("세 번째 부등식에서 등호를 바꾸면 경계 d=9만 빠지고 계수의 부호에 맞는 d=10이 남는다", () => {
  const row = matchingRays.cases[0];
  expect(row.content).toContain("$(a-2)x<b+60$");
  expect(row.steps.join(" ")).toContain("$9\\le d\\le 13$");
  expect(row.answer).toBe("$(11,-6)$, $(12,-3)$");
  expect(
    matchingRays.solve(row.content.replace(")x<b+60", ")x\\le b+60")),
  ).toBe("$(12,-3)$");
});

it.each(matchingRays.cases)(
  "같은 방향의 해와 유한한 자연수 해를 대조하고 계수의 원점을 옮긴다 %#",
  ({ parameters, answer, content }) => {
    const { m, s, op, t, p, r, q, dir, weak, c, n } = parameters as {
      m: number;
      s: number;
      op: string;
      t: number;
      p: number;
      r: string;
      q: number;
      dir: number;
      weak: boolean;
      c: number;
      n: number;
    };
    const right = (sign: string) => sign === ">" || sign === "\\ge ";
    const sign = (right(op) === right(r) ? 1 : -1) * Math.sign(m);
    const valid: string[] = [],
      moved: string[] = [];
    let zero = false;
    for (let a = -100; a <= 100; a++) {
      const b = ((t - s) * (a - p)) / m,
        d = dir * (a - q);
      if (d <= 0 || Math.floor((b + c - Number(!weak)) / d) !== n) continue;
      if (a === p) zero = true;
      if (Math.sign(a - p) !== sign) continue;
      valid.push(tuple(a, b));
      moved.push(tuple(a + 1, b));
    }
    expect(zero).toBe(true);
    expect(answer).toBe(valid.join(", "));
    const shifted = content
      .replace(`(a-${p})`, `(a-${p + 1})`)
      .replace(
        dir === 1 ? `(a-${q})` : `(${q}-a)`,
        dir === 1 ? `(a-${q + 1})` : `(${q + 1}-a)`,
      );
    expect(matchingRays.solve(shifted)).toBe(moved.join(", "));
    const incompatible =
      r === "<" ? "\\le " : r === ">" ? "\\ge " : r === "\\le " ? "<" : ">";
    expect(() =>
      matchingRays.solve(content.replace(`)x${r}b$.`, `)x${incompatible}b$.`)),
    ).toThrow();
  },
);

it.each(truthRanges.cases)(
  "각 경계의 안팎에서 네 부등식을 대입하고 참과 거짓을 맞바꾼다 %#",
  ({ parameters, content, answer }) => {
    const { rows, count } = parameters as {
      rows: [number, number, string, number, number][];
      count: number;
    };
    const readNumber = (s: string) =>
      Number(
        s.replace(
          /(-?)\\frac\{(\d+)\}\{2\}/,
          (_, sign, n) => sign + Number(n) / 2,
        ),
      );
    const tests = answer.split(" 또는 ").map((piece) => {
      const body = piece.slice(1, -1);
      if (body.startsWith("x="))
        return (x: number) => x === readNumber(body.slice(2));
      const [a, l, , r, b] = body.split(/(<|\\le )/);
      return (x: number) =>
        (l === "<" ? readNumber(a) < x : readNumber(a) <= x) &&
        (r === "<" ? x < readNumber(b) : x <= readNumber(b));
    });
    for (const [a, s, , b, t] of rows) {
      const edge = (t - a * s) / (a - b);
      expect(Number.isInteger(edge * 2)).toBe(true);
      expect(Math.abs(edge)).toBeLessThan(12);
    }
    for (let x = -12; x <= 12; x += 0.25) {
      const hits = rows.filter(([a, s, op, b, t]) => {
        const lhs = a * (x + s),
          rhs = b * x + t;
        return op === "<"
          ? lhs < rhs
          : op === ">"
            ? lhs > rhs
            : op === "\\le "
              ? lhs <= rhs
              : lhs >= rhs;
      });
      expect(tests.filter((t) => t(x))).toHaveLength(
        hits.length === count ? 1 : 0,
      );
    }
    const reversed = content
      .replace(/<|>|\\le |\\ge /g, (op) =>
        op === "<"
          ? "\\ge "
          : op === ">"
            ? "\\le "
            : op === "\\le "
              ? ">"
              : "<",
      )
      .replace(
        count === 1 ? "한 개" : "세 개",
        count === 1 ? "세 개" : "한 개",
      );
    expect(truthRanges.solve(reversed)).toBe(answer);
    expect(() => truthRanges.solve(content.replace("(라)", "(다)"))).toThrow();
  },
);

it.each(lostCounts.cases)(
  "자연수를 직접 세고 두 식에서 함께 정수 변수를 옮긴다 %#",
  ({ content, parameters, answer }) => {
    const { p, left, a, s, q, right, c, b, m, n } = parameters as {
      p: number;
      left: boolean;
      a: number;
      s: number;
      q: number;
      right: boolean;
      c: number;
      b: number;
      m: number;
      n: number;
    };
    const valid: number[] = [];
    for (let k = -100; k <= 100; k++) {
      const first = Math.floor((a * k + s - Number(!left)) / p);
      const second = Math.floor((c - b * k - Number(!right)) / q);
      if (Math.min(first, second) === m && Math.max(first, second) === n)
        valid.push(k);
    }
    const list = (nums: number[]) => nums.map((x) => `$${x}$`).join(", ");
    expect(answer).toBe(list(valid));
    const shift = s + a === 0 ? 2 : 1;
    const moved = content
      .replace(`k${signed(s)}`, `k${signed(s + a * shift)}`)
      .replace(`${c}-`, `${c - b * shift}-`);
    expect(lostCounts.solve(moved)).toBe(list(valid.map((x) => x - shift)));
    expect(() =>
      lostCounts.solve(content.replace(`$${n}$개이다`, `$${m}$개이다`)),
    ).toThrow();
  },
);

for (const author of authors) {
  it(author.title + " · 숫자만 바꾼 발문과 중복된 채점 기준이 없다", () => {
    const shape = (s: string) => s.replace(/[\s$]/g, "").replace(/\d+/g, "#");
    expect(new Set(author.cases.map((c) => shape(c.content))).size).toBe(
      author.cases.length,
    );
    expect(new Set(author.cases.map((c) => c.answer)).size).toBe(
      author.cases.length,
    );
    for (const field of ["full", "partial", "alternative", "error"] as const)
      expect(
        new Set(
          author.cases.map((c) =>
            JSON.stringify(c.methods.map((m) => m[field])),
          ),
        ).size,
        field,
      ).toBe(author.cases.length);
  });
  it.each(author.cases)(
    author.title + " · 발문, 풀이의 완결성과 수치 연결을 확인한다 %#",
    (row) => {
      const { changes, numericLinks, corrected } = proofreadReasoningCase(
        author,
        row,
      );
      expect(changes).toEqual([]);
      expect(numericLinks).toBeGreaterThanOrEqual(3);
      expect(author.solve(corrected.content)).toBe(row.answer);
      expect(row.steps.length).toBeGreaterThanOrEqual(
        author.difficulty === "심화중" ? 7 : 10,
      );
      expect(new Set(row.steps).size).toBe(row.steps.length);
      expect(row.steps.at(-1)).toContain(row.answer);
      for (const line of row.steps) expect(line).toMatch(/다\.$/);
      for (const m of row.methods) {
        expect(new Set(Object.values(m)).size).toBe(4);
        expect(m.partial).toMatch(/\$[^$]*\d/);
      }
    },
  );
}
