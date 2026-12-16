import { it, expect } from "vitest";
import {
  examPracticeHref,
  reasoningScopeHref,
  readReasoningScope,
} from "@/lib/examStudy/reasoningScope";
const labels = [
  "제곱근의 뜻과 성질",
  "무리수와 실수",
  "근호를 포함한 식의 계산",
];
const scopes = labels.map((label, i) => ({
  group: "중3",
  detail: "1. 실수와 그 계산",
  label,
  id: "private-" + i,
  count: i,
}));
it("차시 이름과 학년만 새 창으로 전달한다", () => {
  const path = reasoningScopeHref(scopes);
  expect(path).toBeTruthy();
  expect(path).not.toContain("private");
  const url = new URL(path!, "http://localhost");
  expect(url.pathname).toBe("/");
  expect(url.hash).toBe("#exam-practice");
  const lessons = labels.map((label) => "1. 실수와 그 계산::" + label);
  expect(
    readReasoningScope({
      grade: url.searchParams.get("grade")!,
      lesson: url.searchParams.getAll("lesson"),
    }),
  ).toEqual({ course: "중3", lessons });
  expect(readReasoningScope({ grade: "중3", lesson: lessons[0] })).toEqual({
    course: "중3",
    lessons: lessons.slice(0, 1),
  });
  expect(
    readReasoningScope({ grade: "중3", lesson: [...lessons, lessons[0]] }),
  ).toEqual({ course: "중3", lessons });
});

it("차시 범위가 없는 연습은 작업실 메뉴로 연결한다", () => {
  expect(examPracticeHref()).toBe("/#exam-practice");
});
it("혼합 학년, 범위 일부 누락, 너무 긴 범위는 임의로 축소해 전달하지 않는다", () => {
  expect(reasoningScopeHref([])).toBeUndefined();
  for (const patch of [
    { group: "초5" },
    { detail: undefined },
    { label: "" },
    { label: "가::나" },
    { label: "가\n나" },
    { label: "x".repeat(200) },
  ])
    expect(
      reasoningScopeHref([...scopes, { ...scopes[0], ...patch }]),
    ).toBeUndefined();
  expect(
    readReasoningScope({ grade: "영어", lesson: "가::나" }),
  ).toBeUndefined();
  expect(
    readReasoningScope({ grade: ["초3", "초4"], lesson: "가::나" }),
  ).toBeUndefined();
  expect(
    readReasoningScope({ grade: "중3", lesson: ["가::나", "다"] }),
  ).toBeUndefined();
  expect(reasoningScopeHref(Array(31).fill(scopes[0]))).toBeUndefined();
});
