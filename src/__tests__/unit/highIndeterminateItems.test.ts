// @vitest-environment node
/** HC10222 부정방정식의 유형 표 · 표기 · 채점 기준 · 정답 자리 · 독립 검산을 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { indeterminateLessons } from "@/lib/examStudy/families/high/common1/indeterminate";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";

const specs = indeterminateLessons.flatMap((l) => l.specs);
const families = highItemFamilies().filter((f) => f.high.lesson === "HC10222");
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [item.content, item.answer, item.solution, JSON.stringify(item)].join("\n");
const keyOf = (id: string) => id.replace(/^.*?-0222-/, "");
const byKey = (key: string) => {
  const f = families.find((g) => keyOf(g.id) === key);
  if (!f) throw Error(key);
  return itemsOf(f);
};
/** 수식 안의 정수 */
const nums = (text: string) =>
  [...text.matchAll(/-?\d+/g)].map((m) => Number(m[0]));

describe("HC10222 부정방정식", () => {
  it("확장 차시로 열려 있고 유형마다 다섯 문항이다", () => {
    const lesson = highLesson("HC10222");
    expect(lesson.scope).toBe("linked");
    expect(lesson.extension).toMatch(/학원 차시 이름/);
    for (const f of families) expect(itemsOf(f), f.id).toHaveLength(5);
    expect(new Set(specs.map((s) => s.key)).size).toBe(specs.length);
  });
  it("뒤 차시의 도구와 쓰지 않는 말이 없다", () => {
    const words = [
      "이차부등식",
      "연립부등식",
      "합동",
      "mod",
      "무한강하",
      "배수판정",
      "\\equiv",
      "\\sqrt{\\sqrt",
      "필요충분",
    ];
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = textOf(item);
        for (const w of words) expect(text, `${f.id} ${w}`).not.toContain(w);
        expect(text.replace(item.content, ""), f.id).not.toMatch(
          /\?(?![^$]*\$)/,
        );
      }
  });
  it("서술형은 다섯 단계 이상이고, 부분 점수는 덜 한 상태를, 오류와 다른 풀이는 만점과 다른 글을 쓴다", () => {
    const unfinished =
      /으나|지 않았|지 않고|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const s of specs.filter((t) => t.format === "서술형"))
      for (const a of s.args) {
        const { steps } = s.make(...a);
        expect(steps.length, s.key).toBeGreaterThanOrEqual(5);
        for (const step of steps)
          if (typeof step !== "string") {
            count++;
            expect(step[1], s.key).toMatch(unfinished);
            expect(step[2], s.key).not.toBe(step[0]);
            expect(step[3], s.key).not.toBe(step[0]);
          }
      }
    expect(count).toBeGreaterThan(0);
  });
  it("객관식은 유형마다 정답 자리가 세 곳 이상이고 정답 값 다섯이 서로 다르다", () => {
    for (const f of families.filter((g) => g.id.includes("-mcq-"))) {
      const items = itemsOf(f);
      expect(
        new Set(items.map((i) => i.answer)).size,
        f.id,
      ).toBeGreaterThanOrEqual(3);
      const s = specs.find((t) => t.key === keyOf(f.id))!;
      expect(new Set(s.args.map((a) => s.make(...a).answer)).size, f.id).toBe(
        5,
      );
    }
  });
  it("기본: 정수 · 자연수인 해의 개수를 넓은 격자에서 다시 센다(음의 약수의 짝 포함)", () => {
    for (const item of byKey("count-integer-pairs-of-shifted-product")) {
      const m = /^\$xy([+-]\d*)x([+-]\d*)y=(-?\d+)\$/.exec(item.content)!;
      const co = (t: string) => (t === "+" ? 1 : t === "-" ? -1 : Number(t));
      const [a, b, c] = [co(m[1]), co(m[2]), Number(m[3])];
      let count = 0;
      for (let x = -200; x <= 200; x++)
        for (let y = -200; y <= 200; y++)
          if (x * y + a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
    for (const item of byKey("ways-to-pay-with-two-kinds")) {
      const [a, b, c] = nums(item.content.split("구하시오")[0]).map(
        (v) => v / 100,
      );
      let count = 0;
      for (let x = 1; x <= c; x++)
        for (let y = 1; y <= c; y++) if (a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
  });
  it("기본: 넓이가 둘레보다 큰 직사각형 — 오답은 적힌 잘못대로 다시 세어 나온다", () => {
    const s = specs.find(
      (t) => t.key === "sum-of-perimeters-when-area-exceeds-perimeter",
    )!;
    for (const args of s.args) {
      const item = s.make(...args);
      const c = Number(item.slots[0]);
      const sum = (
        ok: (x: number, y: number) => boolean,
        order = true,
        per = (x: number, y: number) => 2 * (x + y),
      ) => {
        let s = 0;
        for (let x = 1; x <= 300; x++)
          for (let y = order ? x + 1 : 1; y <= 300; y++)
            if (ok(x, y)) s += per(x, y);
        return s;
      };
      const right = sum((x, y) => x * y === 2 * (x + y) + c);
      expect(item.answer).toBe(`$${right}$`);
      const said: Record<string, number> = {
        "합으로 계산": right / 2,
        "바꾼 직사각형": sum((x, y) => x * y === 2 * (x + y) + c, false),
        "더하지 않고": sum((x, y) => (x - 2) * (y - 2) === c),
        "+4$로 보아": sum((x, y) => (x - 2) * (y - 2) === c - 4),
        "x+y$로 써서": sum((x, y) => x * y === x + y + c),
        정사각형도:
          right + sum((x, y) => x === y && x * y === 2 * (x + y) + c, false),
      };
      for (const [value, because] of item.wrong ?? []) {
        const hit = Object.entries(said).find(([k]) => because.includes(k));
        expect(hit, because).toBeDefined();
        expect(Number(value), because).toBe(hit![1]);
      }
    }
  });
  it("응용: 두 근이 정수인 k · 홀짝으로 가리는 정수인 해의 개수를 넓게 넣어 다시 센다", () => {
    for (const item of byKey("count-of-parameters-for-integer-roots")) {
      const m = /x\^2-kx\+(\d*)k([+-]\d+)=0/.exec(item.content)!;
      const [p, c] = [m[1] === "" ? 1 : Number(m[1]), Number(m[2])];
      // 정수 k를 넓게 넣어, 정수 x를 넣었을 때 0이 되는 근을 세어 두 근이 모두 정수인지 본다(중근은 한 근이 두 번).
      let count = 0;
      for (let k = -600; k <= 600; k++) {
        const roots: number[] = [];
        for (let x = -700; x <= 700; x++)
          if (x * x - k * x + p * k + c === 0) roots.push(x);
        if (
          roots.length === 2 ||
          (roots.length === 1 && k * k === 4 * (p * k + c))
        )
          count++;
      }
      expect(item.answer).toBe(`$${count}$`);
    }
    for (const item of byKey("integer-pairs-after-multiplying-to-factor")) {
      const m = /^\$2xy([+-]\d*)x([+-]\d*)y=(-?\d+)\$/.exec(item.content)!;
      const co = (t: string) => (t === "+" ? 1 : t === "-" ? -1 : Number(t));
      const [a, b, c] = [co(m[1]), co(m[2]), Number(m[3])];
      let count = 0;
      for (let x = -300; x <= 300; x++)
        for (let y = -300; y <= 300; y++)
          if (2 * x * y + a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
  });
  it("응용: 두 자리의 자연수의 합 — 정답과 오답을 적힌 대로 다시 구한다", () => {
    const s = specs.find(
      (t) => t.key === "sum-of-two-digit-numbers-by-digit-product",
    )!;
    const prompts = s.prompt as readonly string[];
    for (const args of s.args) {
      const item = s.make(...args);
      // 인쇄되는 발문의 글에서 m과 c를 다시 읽는다.
      let at = 0;
      const t = prompts[item.form ?? 0].replace(/@/g, () =>
        String(item.slots[at++]),
      );
      const nums = [...t.matchAll(/\$(\d+)\$/g)].map((x) => Number(x[1]));
      const m = /배보다/.test(t) ? nums[0] : 1;
      const c = (/작은/.test(t) ? -1 : 1) * nums[nums.length - 1];
      const sumBy = (ok: (a: number, b: number) => boolean) => {
        let s = 0;
        for (let a = 1; a <= 9; a++)
          for (let b = 0; b <= 9; b++) if (ok(a, b)) s += 10 * a + b;
        return s;
      };
      const right = sumBy((a, b) => a * b === m * (a + b) + c);
      expect(item.answer).toBe(`$${right}$`);
      const N = m * m + c;
      const rules: [RegExp, (because: string) => number][] = [
        // 적힌 수들을 빼었다
        [
          /모두 음수인 짝에서는 수가 나오지 않는다/,
          (w) =>
            right -
            [...w.matchAll(/(\d+)/g)]
              .map((x) => Number(x[1]))
              .filter((v) => v >= 10)
              .reduce((p, q) => p + q, 0),
        ],
        [
          /일의 자리의 숫자가 \$9\$보다 큰/,
          (w) => {
            const [a, b] = [...w.matchAll(/\$[ab]=(\d+)\$/g)].map((x) =>
              Number(x[1]),
            );
            expect(b).toBeGreaterThan(9);
            expect((a - m) * (b - m)).toBe(N);
            return right + 10 * a + b;
          },
        ],
        [
          /모두 양수인 짝만 보고 자릿수의 범위를 따지지 않아/,
          () => {
            let s = 0;
            for (let d = 1; d <= N; d++)
              if (N % d === 0) s += 10 * (d + m) + N / d + m;
            return s;
          },
        ],
        [/더하지 않고/, () => sumBy((a, b) => (a - m) * (b - m) === c)],
        [
          /바꾼 두 수는 같은 것으로 보아/,
          () =>
            sumBy(
              (a, b) =>
                a * b === m * (a + b) + c &&
                !(a > b && b * a === m * (a + b) + c && b >= 1),
            ),
        ],
        [
          /부호를 반대로/,
          () => sumBy((a, b) => (a - m) * (b - m) === c - m * m),
        ],
      ];
      for (const [value, because] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(because));
        expect(rule, because).toBeDefined();
        expect(Number(value), because).toBe(rule![1](because));
      }
    }
  });
  it("응용: 역수의 합 · 차와 타일 — 답을 넓게 넣어 다시 구하고, 자연수 · 한 개 이상 조건은 빼면 답이 바뀐다", () => {
    for (const item of byKey("all-natural-pairs-of-reciprocal-sum")) {
      const n = Number(/dfrac\{1\}\{(\d+)\}\$/.exec(item.content)![1]);
      const minus = /\\dfrac\{1\}\{x\}-/.test(item.content);
      const solve = (lo: number) => {
        const out: string[] = [];
        for (let x = lo; x <= 300; x++)
          for (let y = lo; y <= 300; y++)
            if (
              x !== 0 &&
              y !== 0 &&
              (minus ? n * (y - x) : n * (x + y)) === x * y
            )
              out.push(`$(${x}, ${y})$`);
        return out;
      };
      expect(item.answer).toBe(solve(1).join(", "));
      // 정수로 넓히면 해가 늘어난다(자연수 조건이 빼도 되는 조건이 아니다).
      expect(solve(-300).length).toBeGreaterThan(solve(1).length);
    }
    for (const item of byKey("border-and-inner-tiles-of-a-rectangle")) {
      const c =
        (/적었다/.test(item.content) ? -1 : 1) *
        Number(/\$(\d+)\$개 (?:많|적)/.exec(item.content)![1]);
      const solve = (needInner: boolean) => {
        const out: string[] = [];
        for (let m = 1; m <= 50; m++)
          for (let n = m; n <= 200; n++) {
            const inner = Math.max(m - 2, 0) * Math.max(n - 2, 0);
            if (inner - (m * n - inner) === c && (!needInner || inner >= 1))
              out.push(`$(${m}, ${n})$`);
          }
        return out;
      };
      expect(item.answer).toBe(solve(true).join(", "));
      // «한 개 이상»은 적은 쪽(c<0)에만 적었다 — 빼면 답이 바뀌고, 많은 쪽에서는 적지 않는다.
      if (c < 0) {
        expect(item.content).toContain("한 개 이상");
        expect(solve(false)).not.toEqual(solve(true));
      } else {
        expect(item.content).not.toContain("한 개 이상");
        expect(solve(false)).toEqual(solve(true));
      }
    }
  });
  it("심화하: 직각삼각형 — 정답과 오답을 적힌 대로 넓게 세어 다시 구하고, «빗변이 아닌»을 빼면 답이 바뀐다", () => {
    const s = specs.find((t) => t.key === "right-triangles-with-a-given-leg")!;
    for (const args of s.args) {
      const a = Number(args[0]);
      // 빗변이 아닌 한 변이 a인 삼각형: b를 넓게 넣어 c가 자연수인 것
      const legs: [number, number][] = [];
      for (let b = 1; b <= a * a; b++) {
        const c = Math.round(Math.sqrt(a * a + b * b));
        if (c * c === a * a + b * b) legs.push([b, c]);
      }
      let hyp = 0;
      for (let b = 1; b < a; b++) {
        const c = Math.round(Math.sqrt(a * a - b * b));
        if (c * c === a * a - b * b && b < c) hyp++;
      }
      expect(hyp, `${a}는 빗변이 될 수 있다`).toBeGreaterThan(0);
      const S = legs.reduce((t, [, c]) => t + c, 0);
      const item = s.make(...args);
      expect(item.answer).toBe(`$${S}$`);
      const sumC = (ok: (b: number, c: number) => boolean) =>
        legs.filter(([b, c]) => ok(b, c)).reduce((t, [, c]) => t + c, 0);
      const rules: [RegExp, () => number][] = [
        [/^빗변 대신 나머지 한 변/, () => legs.reduce((t, [b]) => t + b, 0)],
        [
          /^\$c\^2-b\^2\$을 \$\d+\$로 놓아/,
          () => {
            let t = 0;
            for (let b = 1; b <= a; b++)
              for (let c = b + 1; c <= a; c++) if (c * c - b * b === a) t += c;
            return t;
          },
        ],
        [/^\$c-b=1\$인 경우를 빠뜨렸다/, () => sumC((b, c) => c - b !== 1)],
        [/의 약수 가운데서만 찾았다/, () => sumC((b, c) => a % (c - b) === 0)],
        [/\(\$b=0\$\)도 넣어/, () => S + a],
        [/\$2\$로 나누지 않았다/, () => 2 * S],
        [/빗변으로 하는 직각삼각형/, () => S + a * hyp],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화하: 한 근이 정수인 k — 정답과 오답을 적힌 관계대로 k를 넓게 넣어 다시 구한다", () => {
    const s = specs.find(
      (t) => t.key === "parameter-when-one-root-is-an-integer",
    )!;
    for (const args of s.args) {
      const [m, c] = args as number[];
      // 이차방정식 x²−kx+(mk+c)=0이 정수인 근을 가지는 k(넓은 범위)
      const ks = (from: number) => {
        const out: number[] = [];
        for (let k = from; k <= 3000; k++) {
          const D = k * k - 4 * (m * k + c);
          const r = Math.round(Math.sqrt(Math.max(D, 0)));
          if (D >= 0 && r * r === D && (k + r) % 2 === 0) out.push(k);
        }
        return out;
      };
      const sum = (l: number[]) => l.reduce((t, v) => t + v, 0);
      const S = sum(ks(1));
      const item = s.make(...args);
      expect(item.answer).toBe(`$${S}$`);
      // 자연수 조건은 거른다
      expect(sum(ks(-3000))).not.toBe(S);
      // 곱의 꼴을 잘못 놓은 오답: (α+s)(β+s)=P에서 k=α+β가 자연수인 것(α ≤ β)
      const byProduct = (
        P: number,
        s: number,
        o: { ordered?: boolean; positive?: boolean; any?: boolean } = {},
      ) => {
        let t = 0;
        for (let u = -Math.abs(P); u <= Math.abs(P); u++)
          if (
            u !== 0 &&
            P % u === 0 &&
            (o.ordered || u <= P / u) &&
            (!o.positive || u > 0)
          ) {
            const k = u + P / u - 2 * s;
            if (o.any || k >= 1) t += k;
          }
        return t;
      };
      const N = m * m + c;
      expect(byProduct(N, -m)).toBe(S);
      const rules: [RegExp, () => number][] = [
        [/^양수인 약수의 짝만/, () => byProduct(N, -m, { positive: true })],
        [/자연수인지 확인하지 않고/, () => byProduct(N, -m, { any: true })],
        [/을 더하지 않고/, () => byProduct(c, -m)],
        [/으로 묶어/, () => byProduct(N, m)],
        [/을 빼/, () => byProduct(c - m * m, -m)],
        [/한 번 더 더했다/, () => byProduct(N, -m, { ordered: true })],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화하: 정수 근과 계수의 관계 · 세 제곱 — 답을 넓게 넣어 다시 구하고, «서로 다른»을 빼면 답이 바뀐다", () => {
    const s = specs.find(
      (t) => t.key === "coefficients-from-integer-roots-and-a-relation",
    )!;
    for (const args of s.args) {
      const [form, c] = args as number[];
      const solve = (distinct: boolean) => {
        const out: string[] = [];
        for (let p = -300; p <= 300; p++)
          for (let q = p + (distinct ? 1 : 0); q <= 300; q++) {
            const [a, b] = [-(p + q), p * q];
            if ((form ? b - a : a + b) === c) out.push(`$(${a}, ${b})$`);
          }
        return out;
      };
      const item = s.make(...args);
      expect(item.answer.split(", $").length).toBe(solve(true).length);
      for (const p of solve(true)) expect(item.answer).toContain(p);
      expect(solve(false).length).toBeGreaterThan(solve(true).length);
    }
    const t = specs.find((x) => x.key === "three-reals-from-chained-squares")!;
    for (const args of t.args) {
      const [a, b, c] = args as number[];
      const item = t.make(...args);
      const [z, y] = [c, b * c];
      const x = a * y;
      // 인쇄된 식에 그 값을 넣으면 0, 한 문자를 1 바꾸면 양수
      const poly = String(item.slots[0]);
      const f = (X: number, Y: number, Z: number) =>
        X * X -
        2 * a * X * Y +
        (a * a + 1) * Y * Y -
        2 * b * Y * Z +
        (b * b + 1) * Z * Z -
        2 * c * Z +
        c * c;
      expect(poly).toContain(`${a * a + 1}y^2`.replace(/^1y/, "y"));
      expect(f(x, y, z)).toBe(0);
      for (const [dx, dy, dz] of [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
        expect(f(x + dx, y + dy, z + dz)).toBeGreaterThan(0);
      expect(item.answer).toBe(`$${x + y + z}$`);
    }
  });
  it("심화중: 계수가 다른 세 제곱 — 정답과 오답을 적힌 대로 다시 구하고, 부호를 보지 않으면 답이 바뀐다", () => {
    const s = specs.find(
      (t) => t.key === "three-equal-reals-with-a-linear-condition",
    )!;
    for (const args of s.args) {
      const [a, b, c, p, q, r, K] = args as number[];
      // ax=by=cz 이고 px+qy+rz=K 인 점을 정수 격자에서 찾는다(공식 없이)
      const find = (w: number[]) => {
        const out: number[][] = [];
        for (let x = -80; x <= 80; x++)
          for (let y = -80; y <= 80; y++)
            for (let z = -80; z <= 80; z++)
              if (
                w[0] * x === w[1] * y &&
                w[1] * y === w[2] * z &&
                p * x + q * y + r * z === K
              )
                out.push([x, y, z]);
        return out;
      };
      const [pt] = find([a, b, c]);
      const S = pt[0] + pt[1] + pt[2];
      const item = s.make(...args);
      expect(item.answer).toBe(`$${S}$`);
      // 인쇄된 등식에 그 점을 넣으면 0
      const f = (x: number, y: number, z: number) =>
        (a * x) ** 2 +
        (b * y) ** 2 +
        (c * z) ** 2 -
        a * b * x * y -
        b * c * y * z -
        c * a * z * x;
      expect(f(pt[0], pt[1], pt[2])).toBe(0);
      const abs = find([a, b, c].map(Math.abs));
      const t = a * pt[0];
      const rules: [RegExp, () => number][] = [
        [/부호를 보지 않고/, () => abs[0].reduce((u, v) => u + v, 0)],
        [/x:y:z=/, () => ((a + b + c) * K) / (p * a + q * b + r * c)],
        [/계수를 보지 않고 \$x=y=z\$/, () => (3 * K) / (p + q + r)],
        [/의 값을 답했다/, () => t],
        [/x=y=z=k/, () => 3 * t],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
      expect(abs.length === 0 || abs[0].reduce((u, v) => u + v, 0) !== S).toBe(
        true,
      );
    }
  });
  it("심화중: y에 대하여 일차인 식 — 정답과 오답을 넓은 격자에서 다시 구하고, 음수 · 차례를 바꾼 짝이 끝값을 바꾼다", () => {
    const s = specs.find(
      (t) => t.key === "integer-pairs-of-quadratic-in-one-letter",
    )!;
    for (const args of s.args) {
      const [form, a, b, c] = args as number[];
      const ext = (l: number[]) => (form ? Math.min(...l) : Math.max(...l));
      const sols = (g: (x: number, y: number) => number) => {
        const out: number[][] = [];
        for (let x = -60; x <= 60; x++)
          for (let y = -200; y <= 200; y++) if (g(x, y) === 0) out.push([x, y]);
        return out;
      };
      const all = sols((x, y) => x * x + x * y + a * x + b * y + c);
      const M = ext(all.map(([x, y]) => x * y));
      const item = s.make(...args);
      expect(item.answer).toBe(`$${M}$`);
      // 두 일차식의 값으로 거른 해
      const u = (x: number) => x + b;
      const v = (x: number, y: number) => x + y + a - b;
      const pos = ext(all.filter(([x]) => u(x) > 0).map(([x, y]) => x * y));
      const half = ext(
        all.filter(([x, y]) => u(x) <= v(x, y)).map(([x, y]) => x * y),
      );
      expect(pos !== M || half !== M).toBe(true);
      const N = b * (a - b) - c;
      const other = (n: number) =>
        n === 0
          ? Number.NaN
          : ext(sols((x, y) => u(x) * v(x, y) - n).map(([x, y]) => x * y));
      const rules: [RegExp, () => number][] = [
        [/^양수인 약수의 짝만/, () => pos],
        [/\\leq/, () => half],
        [/부호를 바꾸지 않아/, () => other(b * (a - b) + c)],
        [/생각하지 않아/, () => other(-c)],
        [
          /대신/,
          () => (form ? Math.max : Math.min)(...all.map(([x, y]) => x * y)),
        ],
        [/빼지 않아/, () => ext(all.map(([x, y]) => x * (v(x, y) + b - a)))],
      ];
      expect(N).not.toBe(0);
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화중: 역수의 제곱 · 직육면체 — 답을 넓게 넣어 다시 구하고, 두 갈래 · 같은 직육면체 · 나누어떨어짐이 답을 가른다", () => {
    const s = specs.find(
      (t) => t.key === "reals-from-squares-with-reciprocals",
    )!;
    for (const args of s.args) {
      const [r, P, q] = args as number[];
      const item = s.make(...args);
      const [m2] = item.slots as number[];
      const K = P * q * q - 2 * r * r;
      const f = (x: number, y: number) =>
        x * x + m2 / (x * x) + P * y * y - 2 * P * q * y + K;
      // x를 0.001 간격으로, y를 정수로 넣어 0이 되는 점을 찾는다
      const hit: number[][] = [];
      for (let i = -10000; i <= 10000; i++) {
        const x = i / 1000;
        if (x === 0) continue;
        for (let y = -20; y <= 20; y++)
          if (Math.abs(f(x, y)) < 1e-9) hit.push([x, y]);
      }
      expect(hit.length).toBe(2);
      const sums = hit.map(([x, y]) => x + y);
      expect(item.answer).toBe(`$${sums[0] * sums[1]}$`);
      expect(sums[0] * sums[1]).not.toBe(sums[0]);
      expect(sums[0] * sums[1]).not.toBe(sums[1]);
    }
    const t = specs.find(
      (x) => x.key === "edges-of-a-box-from-surface-and-volume",
    )!;
    for (const args of t.args) {
      const [h, k, c] = args as number[];
      const boxes = (ordered: boolean) => {
        let V = 0;
        for (let x = 1; x <= 300; x++)
          for (let y = ordered ? 1 : x; y <= 3000; y++)
            if (2 * (x * y + h * x + h * y) === k * h * x * y + c)
              V += h * x * y;
        return V;
      };
      const item = t.make(...args);
      expect(item.answer).toBe(`$${boxes(false)}$`);
      expect(boxes(true)).not.toBe(boxes(false));
      // 나누어떨어짐을 보지 않으면(유리수 변도 넣으면) 짝이 더 있다
      expect(item.steps.join("\n")).toMatch(/나누어떨어지지 않는다/);
    }
  });
  it("심화중: 판별식 · 분모가 0인 짝 — 답을 넓게 넣어 다시 구하고, 실수 조건과 (0, 0)을 버리는 것이 답을 가른다", () => {
    const s = specs.find(
      (t) => t.key === "real-pair-by-discriminant-in-one-letter",
    )!;
    for (const args of s.args) {
      const [form, A, B, C, x0, y0] = args as number[];
      const f = (x: number, y: number) =>
        A * (x - x0) ** 2 + B * (x - x0) * (y - y0) + C * (y - y0) ** 2;
      // 격자의 최솟값은 (x0, y0)에서만 0이다
      for (let x = -12; x <= 12; x += 0.5)
        for (let y = -12; y <= 12; y += 0.5)
          if (x !== x0 || y !== y0) expect(f(x, y)).toBeGreaterThan(0);
      const item = s.make(...args);
      expect(item.answer).toBe(`$${form ? x0 * y0 : x0 + y0}$`);
      // 완전제곱식으로 묶으면 분수가 나온다
      expect(B % (2 * A)).not.toBe(0);
    }
    const t = specs.find(
      (x) => x.key === "integer-pairs-of-weighted-reciprocal-sum",
    )!;
    for (const args of t.args) {
      const [form, a, b] = args as number[];
      const e = form ? -1 : 1;
      const solve = (natural: boolean) => {
        const out: string[] = [];
        for (let x = -100; x <= 100; x++)
          for (let y = -100; y <= 100; y++)
            if (
              x !== 0 &&
              y !== 0 &&
              (!natural || (x > 0 && y > 0)) &&
              a * y + e * b * x === x * y
            )
              out.push(`$(${x}, ${y})$`);
        return out;
      };
      const item = t.make(...args);
      const got = item.answer.split(/,\s(?=\$)/);
      expect([...got].sort()).toEqual([...solve(false)].sort());
      expect(item.answer).not.toContain("(0, 0)");
      expect(solve(true).length).toBeLessThan(solve(false).length);
    }
  });
  it("심화상: 두 제곱의 합의 곱 — 격자에서 해가 두 쌍뿐이고, 오답은 적힌 잘못대로 다시 구해 나온다", () => {
    const s = specs.find(
      (t) => t.key === "reals-from-a-product-of-two-sums-of-squares",
    )!;
    for (const args of s.args) {
      const item = s.make(...args);
      const [P, Q, R] = item.slots as number[];
      const g = (x: number, y: number, r = R) =>
        (x * x + P) * (y * y + Q) - r * x * y;
      // 0.25 간격의 격자에서 g는 0 이상이고, 0이 되는 점은 두 개뿐이다
      const zero = (r: number) => {
        const out: number[][] = [];
        for (let i = -60; i <= 60; i++)
          for (let j = -60; j <= 60; j++) {
            const [x, y] = [i / 4, j / 4];
            expect(g(x, y, r)).toBeGreaterThanOrEqual(-1e-9);
            if (Math.abs(g(x, y, r)) < 1e-9) out.push([x, y]);
          }
        return out;
      };
      const T = ([x, y]: number[]) => x + 2 * y;
      const hit = zero(R);
      expect(hit.length).toBe(2);
      const sums = hit.map(T);
      const V = sums[0] * sums[1];
      expect(item.answer).toBe(`$${V}$`);
      const flipped = zero(-R).map(T);
      const [p, q] = [Math.sqrt(P), Math.sqrt(Q)];
      const four = [p, -p].flatMap((x) => [q, -q].map((y) => T([x, y])));
      // 둘째 식 qx ∓ py = 0 을 px ∓ qy = 0 으로 잘못 옮긴 연립방정식을 격자에서 푼다
      const e = Math.sign(R);
      const swapped: number[] = [];
      for (let x = -15; x <= 15; x++)
        for (let y = -15; y <= 15; y++)
          if (x * y === e * p * q && p * x - e * q * y === 0)
            swapped.push(T([x, y]));
      expect(swapped.length).toBe(2);
      const rules: [RegExp, () => number][] = [
        [/양수인 것만/, () => T(hit.find(([x]) => x > 0)!)],
        [/부호를 잘못 써/, () => -V],
        [/반대로 읽어/, () => flipped[0] * flipped[1]],
        [/네 쌍/, () => four.reduce((u, v) => u * v, 1)],
        [/더했다/, () => sums[0] + sums[1]],
        [/잘못 옮겨/, () => swapped[0] * swapped[1]],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화상: 완전제곱식의 차 — 정답과 오답을 넓은 격자에서 다시 구하고, 음수의 짝이 끝값을 바꾼다", () => {
    const s = specs.find(
      (t) =>
        t.key === "integer-pairs-of-difference-of-squares-with-linear-terms",
    )!;
    for (const args of s.args) {
      const [form, p, q, c] = args as number[];
      const ext = (l: number[]) =>
        l.length === 0 ? Number.NaN : form ? Math.min(...l) : Math.max(...l);
      const sols = (g: (x: number, y: number) => number) => {
        const out: number[][] = [];
        for (let x = -80; x <= 80; x++)
          for (let y = -80; y <= 80; y++) if (g(x, y) === 0) out.push([x, y]);
        return out;
      };
      const all = sols((x, y) => x * x - y * y + 2 * p * x - 2 * q * y + c);
      const M = ext(all.map(([x, y]) => x + y));
      const item = s.make(...args);
      expect(item.answer).toBe(`$${M}$`);
      const N = p * p - q * q - c;
      const at = (n: number, sp = 1) =>
        ext(
          sols((x, y) => (x + sp * p) ** 2 - (y + sp * q) ** 2 - n).map(
            ([x, y]) => x + y,
          ),
        );
      const pos = ext(
        all.filter(([x, y]) => x + p - (y + q) > 0).map(([x, y]) => x + y),
      );
      expect(pos).not.toBe(M);
      const rules: [RegExp, () => number][] = [
        [/양수인 짝만/, () => pos],
        [/부호를 잘못 써서/, () => at(N, -1)],
        [/생각하지 않아/, () => at(-c)],
        [
          /대신/,
          () => (form ? Math.max : Math.min)(...all.map(([x, y]) => x + y)),
        ],
        [/부호를 바꾸어/, () => at(q * q - p * p - c)],
        [/X-Y=m/, () => at(N / 4)],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화상: 합(차)과 곱이 셋째 문자로 주어진 세 실수 — z를 촘촘히 넣어 x, y가 실수인 자리가 하나뿐이고, 상수를 바꾸면 해가 없다", () => {
    const s = specs.find(
      (t) => t.key === "reals-from-a-sum-and-a-product-in-a-third-letter",
    )!;
    for (const args of s.args) {
      const [form, p, r] = args as number[];
      const item = s.make(...args);
      const G = Number(item.slots[0]);
      const e = form ? -1 : 1;
      const P = (z: number, shift = 0) =>
        e * z * z - 2 * e * r * z + e * (p * p + r * r) + shift;
      // 합이 G, 곱이 P인 실수 x, y(또는 x와 −y)가 있으려면 t에 대한 이차방정식이 실근을 가져야 한다
      const real = (shift: number) => {
        const out: number[] = [];
        for (let i = -2000; i <= 2000; i++) {
          const z = i / 100;
          const prod = form ? -P(z, shift) : P(z, shift);
          if (G * G - 4 * prod >= -1e-9) out.push(z);
        }
        return out;
      };
      const zs = real(0);
      expect(zs).toEqual([r]);
      const x = G / 2;
      const y = form ? -G / 2 : G / 2;
      expect(x * y).toBeCloseTo(P(r), 9);
      expect(item.answer).toBe(`$${x * y * r}$`);
      // 곱의 상수를 바꾸면 한쪽으로는 해가 없고, 다른 쪽으로는 z가 하나로 정해지지 않는다
      expect(real(e)).toEqual([]);
      expect(real(-e).length).toBeGreaterThan(1);
    }
  });
  it("심화상: 세제곱의 차 · 넓이와 둘레 — 답을 넓게 넣어 다시 구하고, 버리는 후보와 제곱하면서 생긴 해가 답을 가른다", () => {
    const s = specs.find((t) => t.key === "natural-pairs-of-cube-difference")!;
    for (const args of s.args) {
      const [N] = args as number[];
      let V = 0;
      let count = 0;
      for (let x = 1; x <= 500; x++)
        for (let y = 1; y < x; y++)
          if (x ** 3 - y ** 3 === N) {
            V += x * y;
            count++;
          }
      const item = s.make(...args);
      expect(item.answer).toBe(`$${V}$`);
      let cands = 0;
      for (let d = 1; d ** 3 < N; d++) if (N % d === 0) cands++;
      expect(cands).toBeLessThanOrEqual(8);
      expect(count).toBeLessThan(cands);
      expect(item.steps.join("\n")).not.toMatch(/[^\d.+\-](\d+)=\1\$/);
    }
    const t = specs.find(
      (x) => x.key === "right-triangles-whose-area-is-a-multiple-of-perimeter",
    )!;
    let fakes = 0;
    for (const args of t.args) {
      const [m] = args as number[];
      let V = 0;
      for (let a = 1; a <= 400; a++)
        for (let b = a; b <= 5000; b++) {
          const c = Math.round(Math.hypot(a, b));
          if (c * c === a * a + b * b && a * b === m * (a + b + c))
            V += a + b + c;
        }
      const item = t.make(...args);
      expect(item.answer).toBe(`$${V}$`);
      // 제곱한 식 (a−2m)(b−2m)=2m²은 만족시키지만 빗변이 0 이하인 자연수 a ≤ b
      for (let a = 1; a < 2 * m; a++)
        for (let b = a; b < 2 * m; b++)
          if ((a - 2 * m) * (b - 2 * m) === 2 * m * m) {
            expect(a + b - 2 * m).toBeLessThanOrEqual(0);
            fakes++;
          }
    }
    expect(fakes).toBeGreaterThan(0);
    for (const item of byKey(
      "right-triangles-whose-area-is-a-multiple-of-perimeter",
    ))
      expect(item.content).not.toMatch(/\$1\$배/);
  });
  it("심화상: 상수가 든 판별식 — k의 끝값을 격자로 다시 구하고, 끝값을 넘으면 해가 없다", () => {
    const s = specs.find(
      (t) => t.key === "real-pair-and-constant-by-discriminant",
    )!;
    for (const args of s.args) {
      const [A, B, C, x0, t] = args as number[];
      const D = -2 * A * x0 - B * t;
      const Ey = -B * x0 - 2 * C * t;
      const f = (x: number, y: number) =>
        A * x * x + B * x * y + C * y * y + D * x + Ey * y;
      // 좌변(k 없이)의 최솟값이 −M이다 — 0.05 간격 격자에서 최솟값과 그 자리를 찾는다
      let low = Infinity;
      let at: number[] = [];
      for (let i = -400; i <= 400; i++)
        for (let j = -400; j <= 400; j++) {
          const [x, y] = [i / 20, j / 20];
          const v = f(x, y);
          if (v < low - 1e-12) {
            low = v;
            at = [x, y];
          }
        }
      const M = -low;
      const item = s.make(...args);
      expect(at).toEqual([x0, t]);
      expect(item.answer).toBe(`$${M + x0 * t}$`);
      expect(B % (2 * A)).not.toBe(0);
    }
  });
});
