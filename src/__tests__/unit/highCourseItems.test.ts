// @vitest-environment node
/**
 * 한 판으로 만드는 과목(공통수학2 부터)의 공용 시험. 차시마다 시험 파일을 따로 짓지 않는다.
 *
 * 한 차시만 돌리기(1분 안팎):  npx vitest run src/__tests__/unit/highCourseItems.test.ts -t HC20103 --maxWorkers=2
 *
 * 차시마다의 검사는 `scripts/qa/high-items/courseChecks.ts`에 있다. 유형이 없는 차시는 돌지 않는다.
 */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  authoredLessons,
  chainFaults,
  lessonFaults,
  made,
} from "../../../scripts/qa/high-items/courseChecks";
import {
  scaffoldIndexes,
  scaffoldLessons,
} from "../../../scripts/qa/high-items/scaffold-course";
import {
  buildLessonFamilies,
  courseLessonSpecs,
  highLessonFamilies,
} from "@/lib/examStudy/families/high/course";
import { formatFractions } from "@/lib/examStudy/families/high/fractions";
import {
  createHighItemFamily,
  highFamilyKey,
} from "@/lib/examStudy/families/high/family";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { more, spec, type HighSpec } from "@/lib/examStudy/families/high/spec";
import { HIGH_COURSE_TABLE } from "@/lib/examStudy/families/reasoning/high/courses";
import { HIGH_LESSONS } from "@/lib/examStudy/families/reasoning/high/curriculum";

vi.mock("server-only", () => ({}));

const COURSES = HIGH_COURSE_TABLE.filter((c) => c.folder).map((c) => c.course);

describe("과목의 틀", () => {
  it("모음 파일이 차시 표와 같다(차시 폴더 밖의 줄은 scaffold-course.ts 가 만든다)", () => {
    for (const [file, text] of scaffoldIndexes()) {
      expect(existsSync(file), file).toBe(true);
      expect(
        readFileSync(file, "utf8"),
        `${file} — scaffold-course.ts 를 돌린다`,
      ).toBe(text);
    }
    for (const course of COURSES) {
      const listed = courseLessonSpecs(course).map((l) => l.lesson);
      expect(listed).toEqual(scaffoldLessons(course).map((l) => l.code));
      // 정규 출제에서 빼는 차시는 등록부에 없고, 범위 정밀검토 차시에는 유형이 없다.
      for (const l of HIGH_LESSONS.filter((h) => h.course === course)) {
        if (l.scope === "closed") expect(listed, l.code).not.toContain(l.code);
        if (l.scope === "review")
          expect(
            courseLessonSpecs(course).find((x) => x.lesson === l.code)?.specs,
            l.code,
          ).toEqual([]);
      }
    }
  });
  it("유형 ID 와 묶음 열쇠의 머리는 과목마다 다르고, 공통수학1 의 것은 그대로다", () => {
    const one = highItemFamilies()[0]!;
    expect(one.id).toMatch(/^(?:h1-|reasoning-h1-)/);
    expect(highFamilyKey("h2-short-0103-x", "단답형")).toBe(
      "short:공통수학2:h2-short-0103-x",
    );
    expect(highFamilyKey("h1-short-0103-x", "단답형")).toBe(
      "short:공통수학1:h1-short-0103-x",
    );
    expect(highFamilyKey("reasoning-h2-0103-x", "서술형")).toBe(
      "reasoning:reasoning-h2-0103-x",
    );
  });
  it("겹부등식은 작은 수를 왼쪽에 두고 큰 쪽에서 내려 적지 않는다", () => {
    expect(chainFaults("$-2<x<3$")).toEqual([]);
    expect(chainFaults("$1 \\le a \\le \\dfrac{7}{2}$")).toEqual([]);
    expect(chainFaults("$3<x<-2$")).toHaveLength(1);
    expect(chainFaults("$3>x>-2$")).toHaveLength(1);
    expect(chainFaults("$x<3$, $y>2$")).toEqual([]);
  });

  // 시험용 유형: 두 점 A(a, 0), B(b, 0)을 m:n으로 내분하는 점의 x좌표. 등록부의 실제 길(고르기 · 생성 · 검산)을 지난다.
  const fixture = (
    count: number,
    each: () => Iterable<[number, number]>,
  ): HighSpec =>
    spec<[number, number]>({
      key: "fixture-midpoint",
      format: "단답형",
      difficulty: "기본",
      title: "수직선 위 두 점의 중점",
      ability: "calculation",
      plan: "두 수의 합을 2로 나눈다.",
      why: "중점의 좌표를 구하는 한 단계 계산이다.",
      concepts: [],
      pre: [],
      prompt:
        "수직선 위의 두 점 $\\mathrm{A}(@)$, $\\mathrm{B}(@)$의 중점의 좌표를 구하시오.",
      args: [],
      more: more<[number, number]>({
        domain: "",
        when: "",
        branch: "",
        load: "",
        each,
        test: (a, b) =>
          (a + b) % 2 !== 0 || a >= b ? "정수가 아니거나 차례가 다르다" : false,
        count,
      }),
      make: (a, b) => ({
        branch: a < 0 ? "부호 다름" : "둘 다 양수",
        slots: [a, b],
        answer: `$${(a + b) / 2}$`,
        steps: [
          `중점의 좌표는 $\\dfrac{${a}+${b < 0 ? `(${b})` : b}}{2}=${(a + b) / 2}$이다.`,
        ],
      }),
      check: ([a, b]) => ({
        answer: (Number(a) + Number(b)) / 2,
        facts: [[(Number(a) + Number(b)) / 2]],
      }),
    });
  const pairs = function* (): Iterable<[number, number]> {
    for (let a = -9; a < 30; a++)
      for (let b = a + 2; b < 40; b += 2) if (b > 0) yield [a, b];
  };
  it("등록 전체를 실제로 만들어 본다: 유형 하나의 문항 수는 상한이고, 모자라면 고른 데까지, 하나도 없으면 멈춘다", () => {
    const course = COURSES[0]!;
    const lesson = HIGH_LESSONS.find(
      (l) => l.course === course && l.scope === "linked",
    )!.code;
    const [f] = buildLessonFamilies(course, {
      lesson,
      specs: [fixture(10, pairs)],
    });
    expect(f!.paramDomain).toMatchObject({ kind: "finite", size: 10 });
    const few = function* (): Iterable<[number, number]> {
      yield [1, 3];
      yield [2, 6];
    };
    // 같은 답(`2`)은 상한(문항 수의 삼분의 일)에 걸려 하나만 남는다 — 모자란 채로 등록된다.
    const [g] = buildLessonFamilies(course, {
      lesson,
      specs: [fixture(10, few)],
    });
    expect(
      g!.paramDomain.kind === "finite" && g!.paramDomain.size,
    ).toBeGreaterThan(0);
    expect(() =>
      buildLessonFamilies(course, {
        lesson,
        specs: [fixture(10, function* () {})],
      }),
    ).toThrow("모자랍니다");
    expect(() =>
      buildLessonFamilies(course, { lesson, specs: [fixture(11, pairs)] }),
    ).toThrow("1 ~ 10문항");
    expect(() =>
      buildLessonFamilies(course, {
        lesson,
        specs: [fixture(10, pairs), fixture(10, pairs)],
      }),
    ).toThrow("겹칩니다");
  });
  it("공통수학2에서 별책 한 쪽을 채워 해설의 저작 표기를 유지하는 유형은 셋이다", () => {
    const kept = courseLessonSpecs("공통수학2").flatMap(({ lesson, specs }) =>
      specs
        .filter((s) => s.keepSolutionFractions)
        .map((s) => [lesson, s.key, s.title]),
    );
    expect(kept).toEqual([
      ["HC20103", "bisector-parallelogram", "각의 이등분선과 평행사변형"],
      [
        "HC20203",
        "roots-in-interval-subset",
        "이차방정식의 해집합이 구간에 포함될 조건",
      ],
      ["HC20203", "equal-solution-sets", "두 이차방정식의 해집합이 같을 조건"],
    ]);
  });
  it("변조 검사는 중점을 내림해 버리는 느슨한 검산기를 저작본에서 잡는다", () => {
    const s = fixture(10, pairs);
    const loose = {
      ...s,
      check: ([a, b]: readonly string[]) => {
        // 한 끝점에 1을 더해도 내림하면 원래 정수인 중점이 나온다.
        const midpoint = Math.floor((Number(a) + Number(b)) / 2);
        return { answer: midpoint, facts: [[midpoint]] };
      },
    };
    const lesson = "HC20103";
    const ds = made(
      buildLessonFamilies("공통수학2", { lesson, specs: [loose] }),
    );
    const printed = vi.spyOn(ds[0]!.f, "verify");
    const { faults } = lessonFaults("공통수학2", lesson, ds);
    expect(faults.검산).toEqual([]);
    expect(faults.변조).toContainEqual(
      expect.stringContaining("변조를 통과시킴"),
    );
    // 정본의 검산만 인쇄본으로 한다. 오답도 인쇄본 대조에서 먼저 거절하지 않고 저작본으로 검산한다.
    expect(printed).toHaveBeenCalledTimes(ds[0]!.items.length);
  });
  it("공용 검사는 같은 발문 · 꼴 · 겹부등식을 잡는다(시험용 유형)", () => {
    const course = COURSES[0]!;
    const lesson = HIGH_LESSONS.find(
      (l) => l.course === course && l.scope === "linked",
    )!.code;
    const ds = made(
      buildLessonFamilies(course, { lesson, specs: [fixture(10, pairs)] }),
    );
    const { faults, info } = lessonFaults(course, lesson, ds);
    expect(info.items).toBe(10);
    expect(faults.검산).toEqual([]);
    expect(faults.겹침).toEqual([]);
    expect(faults.범위).toEqual([]);
    expect(faults.겹부등식).toEqual([]);
  });
});

for (const course of COURSES)
  describe(course, () => {
    const lessons = authoredLessons(course);
    if (!lessons.length) {
      it.skip("유형을 등록한 차시가 아직 없다", () => {});
      return;
    }
    describe.each(lessons)("%s", (lesson) => {
      const memo: {
        r?: ReturnType<typeof lessonFaults>;
        items?: ReturnType<typeof made>;
      } = {};
      const drafts = () =>
        (memo.items ??= made(highLessonFamilies(course, lesson)));
      const run = () => (memo.r ??= lessonFaults(course, lesson, drafts()));
      it("발문과 보기 · 정답 · 해설 · 오답 설명에 작은 분수나 낮은 괄호가 남지 않는다", () => {
        const remaining: string[] = [];
        function checkText(id: string, value: string) {
          if (formatFractions(value) !== value)
            remaining.push(id + " " + value);
        }
        // 별책의 높이를 지키기 위해 해설 뒤에 붙는 채점 기준은 원문 그대로 두고 따로 대조한다.
        for (const { f, items } of drafts()) {
          for (const { content, answer, solution } of items) {
            checkText(f.id, content);
            checkText(f.id, answer);
            if (!f.high.spec.keepSolutionFractions) checkText(f.id, solution);
          }
          for (const { distractors } of f.high.notes.values())
            for (const text of distractors) checkText(f.id, text);
        }
        expect(remaining).toEqual([]);
        // 차시의 첫 시험이라 그 차시의 문항을 고르고 만드는 시간까지 든다(HC20305 는 혼자서도 20초를 넘는다).
      }, 180_000);
      it("서술형 채점 기준과 별책 한 쪽을 채우는 유형의 해설은 저작본과 글자까지 같다", () => {
        for (const { f, items } of drafts()) {
          if (f.formats[0] !== "서술형") continue;
          const original = createHighItemFamily(lesson, f.high.spec);
          for (const [i, item] of items.entries()) {
            const raw = original.generate(0, i);
            expect(item.rubric, f.id).toEqual(raw.rubric);
            if (f.high.spec.keepSolutionFractions)
              expect(item.solution, f.id).toBe(raw.solution);
          }
        }
      });
      for (const check of [
        "범위",
        "문항수",
        "검산",
        "변조",
        "겹침",
        "같은수",
        "쏠림",
        "표기",
        "겹부등식",
        "객관식",
        "채점기준",
        "오답추적",
        "묶음",
      ])
        it(check, () => {
          expect(run().faults[check]).toEqual([]);
        });
      it("문항 수 보고(막지 않는다)", () => {
        const { info } = run();
        console.log(JSON.stringify(info));
        expect(info.types).toBeGreaterThan(0);
      });
    });
  });
