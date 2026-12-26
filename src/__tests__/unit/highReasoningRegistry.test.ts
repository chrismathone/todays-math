// @vitest-environment node
/** 고등 등록부의 차시 · 성취기준 · 개념 연결과, 고등이 공개 목록에 새지 않는다는 것을 지킨다. */
import { expect, it, vi } from "vitest";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import {
  highReasoningAdoptionRequestSchema,
  reasoningAdoptionRequestSchema,
} from "@/contracts/reasoningAdoption.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import {
  conceptsOfStrategy,
  reasoningConceptIds,
} from "@/lib/examStudy/families/reasoning/concepts";
import { checkReasoningScope } from "@/lib/examStudy/families/reasoning/gradeScope";
import {
  HIGH_REASONING_STUDY_FAMILIES,
  highReasoningAuthors,
} from "@/lib/examStudy/families/reasoning/high";
import {
  HIGH_CONCEPTS,
  HIGH_LESSONS,
  highLesson,
  highLessonKey,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { x1Families } from "@/lib/examStudy/families/high/expansion";
import { highReasoningTargets } from "@/lib/examStudy/families/reasoning/high/targets";
import { validateStudyFamilies } from "@/lib/examStudy/registryCore";
import {
  LIVE_HIGH_ENGINE_ENTRIES,
  engineProblemWhere,
} from "@/lib/problem/engineProvenance";
import { ENGINE_FAMILY_PREFIXES } from "@/lib/problem/provenance";

vi.mock("server-only", () => ({}));

it("53차시의 이름 · 차례 · 코드가 교육과정 시드와 같고 성취기준 코드가 있다", () => {
  const seeded = buildUnitCodePrefixes(CURRICULUM_UNITS)
    .filter((u) => u.grade === "공통수학1")
    .map((u) => [u.prefix, u.chapter, u.section]);
  const common1 = HIGH_LESSONS.filter((l) => l.course === "공통수학1");
  expect(common1.map((l) => [l.code, l.chapter, l.section])).toEqual(seeded);
  expect(seeded).toHaveLength(53);
  for (const { standards } of common1) {
    expect(standards.length).toBeGreaterThan(0);
    for (const code of standards)
      expect(code).toMatch(
        /^10공수1-(?:01-0[1-3]|02-(?:0[1-9]|1[01])|03-0[1-3]|04-0[12])$/,
      );
  }
  expect(new Set(common1.flatMap((l) => l.standards)).size).toBe(19);
  expect(() => highLesson("HC19999")).toThrow();
});

it("공통수학2 50차시의 이름 · 차례 · 코드가 교육과정 시드와 글자까지 같고, 성취기준은 고시 제2022-33호의 20개다", () => {
  const seeded = buildUnitCodePrefixes(CURRICULUM_UNITS)
    .filter((u) => u.grade === "공통수학2")
    .map((u) => [u.prefix, u.chapter, u.section]);
  const common2 = HIGH_LESSONS.filter((l) => l.course === "공통수학2");
  expect(common2.map((l) => [l.code, l.chapter, l.section])).toEqual(seeded);
  expect(seeded).toHaveLength(50);
  const official = [
    ...[1, 2, 3, 4, 5, 6, 7].map((n) => `10공수2-01-0${n}`),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `10공수2-02-0${n}`),
    ...[1, 2, 3, 4, 5].map((n) => `10공수2-03-0${n}`),
  ];
  for (const l of common2) {
    if (l.scope === "closed") {
      expect(l.standards, l.code).toEqual([]);
      continue;
    }
    expect(l.standards.length, l.code).toBeGreaterThan(0);
    for (const s of l.standards) expect(official, l.code).toContain(s);
  }
  expect(new Set(common2.flatMap((l) => l.standards))).toEqual(
    new Set(official),
  );
  // 시드가 교육과정 외라고 적은 차시만 닫는다. 준비표의 범위 정밀검토 여덟 차시는 총괄이 정한 범위로 연다 —
  // 확장이라는 사실과 그 범위가 문항의 메타데이터에 남는다(2026-12-24).
  expect(
    common2.filter((l) => l.scope === "closed").map((l) => l.code),
  ).toEqual(["HC20114"]);
  expect(common2.filter((l) => l.scope === "review")).toEqual([]);
  expect(common2.filter((l) => l.extension).map((l) => l.code)).toEqual([
    "HC20101",
    "HC20102",
    "HC20109",
    "HC20112",
    "HC20113",
    "HC20120",
    "HC20207",
    "HC20216",
  ]);
  for (const l of common2) {
    if (l.scope === "closed")
      expect(l.reason?.length, l.code).toBeGreaterThan(20);
    if (l.extension) expect(l.extension, l.code).toMatch(/연 범위|연다/);
  }
  expect(highLesson("HC20103").section).toBe("선분의 내분점");
});

it("대단원마다 심화중 · 심화상 하나씩이고 차시 · 개념 · 기준이 한 곳을 가리킨다", () => {
  expect(Object.keys(highReasoningTargets).sort()).toEqual(
    highReasoningAuthors.map((a) => a.id).sort(),
  );
  const cells = highReasoningAuthors.map((author) => {
    const target = highReasoningTargets[author.id];
    const lesson = highLesson(target.lesson);
    expect(author.id).toMatch(/^reasoning-h1-/);
    expect([lesson.course, lesson.section, lesson.scope]).toEqual([
      author.grade,
      author.section,
      "linked",
    ]);
    expect(target.concepts.length).toBeGreaterThan(0);
    for (const id of target.concepts)
      expect(HIGH_CONCEPTS.find((c) => c.id === id)?.section).toBe(
        highLessonKey(lesson),
      );
    // 차시의 기준을 반드시 쓰고, 더 쓴 기준도 이 과목의 것이다.
    expect(target.standards).toEqual(
      expect.arrayContaining([...lesson.standards]),
    );
    const known = new Set(HIGH_LESSONS.flatMap((l) => l.standards));
    expect(target.standards.every((s) => known.has(s))).toBe(true);
    expect(conceptsOfStrategy(author.id)).toEqual(target.concepts);
    return `${lesson.chapter}|${author.difficulty}`;
  });
  expect(new Set(cells).size).toBe(8);
});

it("선수 개념은 중등 은행이나 고등 조회처에 실제로 있고 목표 개념과 겹치지 않는다", () => {
  const known = new Set([
    ...HIGH_CONCEPTS.map((c) => c.id),
    ...(["중1", "중2", "중3"] as const).flatMap((g) =>
      getConceptBlankCoreGradeBank(g).concepts.map((c) => c.id),
    ),
  ]);
  for (const { id, prerequisites } of highReasoningAuthors) {
    expect(prerequisites?.length, id).toBeGreaterThan(0);
    for (const concept of prerequisites!) {
      expect(known.has(concept), `${id} ${concept}`).toBe(true);
      expect(highReasoningTargets[id].concepts).not.toContain(concept);
    }
  }
  expect(new Set(HIGH_CONCEPTS.map((c) => c.id)).size).toBe(
    HIGH_CONCEPTS.length,
  );
});

// 고등 과목은 2026-12-23 에 고르는 목록에 열렸다(원장님). 추론 유형은 따로 연다 — 아래는 그대로 닫혀 있다.
it("고등 추론은 운영 등록부 · 요청 계약 · 출제 자격 어디에도 들어가지 않는다", () => {
  validateStudyFamilies(HIGH_REASONING_STUDY_FAMILIES);
  expect(
    REASONING_STUDY_FAMILIES.some((f) => f.id.startsWith("reasoning-h")),
  ).toBe(false);
  expect(
    Object.keys(reasoningConceptIds).some((id) => id.startsWith("reasoning-h")),
  ).toBe(false);
  for (const key of [
    "reasoning:reasoning-h1-x",
    "mcq:공통수학1:h1-mcq-x",
    "short:공통수학1:h1-short-x",
  ])
    expect(ENGINE_FAMILY_PREFIXES.some((p) => key.startsWith(p))).toBe(false);
  expect(
    REASONING_STUDY_FAMILIES.some((f) => /^(?:h1-|reasoning-h1-)/.test(f.id)),
  ).toBe(false);
  // 운영 목록에는 회복 명부 · 원작 · 늘린 판(x1)의 계산 문항만 있다. 추론 등록부의 유형은 하나도 없다.
  const items = new Set([...highItemFamilies(), ...x1Families()].map((f) => f.id));
  expect(
    LIVE_HIGH_ENGINE_ENTRIES.filter(
      (e) =>
        !/^high:high-gap-(?:20261222|r2-20261223)\|/.test(e.familyKey) &&
        !items.has(e.familyKey.slice(e.familyKey.lastIndexOf(":") + 1)),
    ),
  ).toEqual([]);
  const listed = JSON.stringify(engineProblemWhere);
  for (const { id } of HIGH_REASONING_STUDY_FAMILIES)
    expect(listed).not.toContain(id);
  for (const family of HIGH_REASONING_STUDY_FAMILIES)
    expect(family).toMatchObject({
      directSelectionOnly: true,
      recipeScopedVersion: true,
    });
  const input = {
    recipe: {
      course: "공통수학1",
      familyIds: [HIGH_REASONING_STUDY_FAMILIES[0].id],
      seed: 1,
      count: 1,
      format: "서술형",
      maxPerFamily: 1,
      excludeContentDigests: [],
    },
    expectedDigest: "a".repeat(64),
    itemIds: [`exam-study:${"a".repeat(32)}`],
  };
  expect(reasoningAdoptionRequestSchema.safeParse(input).success).toBe(false);
  expect(highReasoningAdoptionRequestSchema.safeParse(input).success).toBe(
    true,
  );
  expect(
    highReasoningAdoptionRequestSchema.safeParse({
      ...input,
      recipe: { ...input.recipe, course: "공통수학2" },
    }).success,
  ).toBe(false);
});

it("공통수학1의 말은 열되 뒤 과목의 말과 중학 유형의 기존 제한은 그대로 막는다", () => {
  const author = highReasoningAuthors[0];
  const entry = author.cases[0];
  const withText = (grade: "중3" | "공통수학1", text: string) => () =>
    checkReasoningScope({ ...author, grade }, { ...entry, content: text }, "");
  for (const word of ["나머지정리", "판별식", "이차부등식", "복소수"]) {
    expect(withText("공통수학1", word)).not.toThrow();
    expect(withText("중3", word)).toThrow(word);
  }
  for (const word of [
    "필요충분조건",
    "역행렬",
    "행렬식",
    "도함수",
    "등차수열",
    "$\\sum a$",
    "$\\log 2$",
    "$\\det A$",
  ])
    expect(withText("공통수학1", word), word).toThrow();
});

it("공통수학2 는 제 말(명제 · 함수 · 좌표평면의 거리와 넓이)을 열고 뒤 과목의 말은 막는다", () => {
  const author = highReasoningAuthors[0];
  const entry = author.cases[0];
  const withText = (grade: "공통수학1" | "공통수학2", text: string) => () =>
    checkReasoningScope({ ...author, grade }, { ...entry, content: text }, "");
  for (const word of [
    "필요충분조건",
    "대우",
    "귀류법",
    "합성함수",
    "유리함수",
    "무리함수",
    "나머지정리",
  ])
    expect(withText("공통수학2", word), word).not.toThrow();
  const plane = "좌표평면 위의 세 점으로 만든 삼각형의 넓이";
  expect(withText("공통수학2", plane)).not.toThrow();
  expect(withText("공통수학1", plane)).toThrow("좌표평면");
  for (const word of [
    "도함수",
    "등차수열",
    "삼각함수",
    "타원",
    "벡터",
    "$\\log 2$",
    "$\\sin x$",
    "$\\vec{a}$",
  ])
    expect(withText("공통수학2", word), word).toThrow();
});
