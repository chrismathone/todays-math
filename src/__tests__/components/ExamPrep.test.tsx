/**
 * «학교별 내신 대비» — 수학과 영어가 같은 화면 틀을 쓴다(원장님 2026-12-26 «학교별 내신대비도 수학/영어 같이 깔맞춤시켜»).
 * 앞은 공용 틀(`exam-prep/ExamPrep.tsx`) 하나하나, 뒤는 실제 두 화면의 구역이 같은 차례 · 같은 이름 자리인가.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ExamPrep, {
  EXAM_PREP_LABEL,
  PrepPanel,
  PrepPicker,
  PrepSteps,
  SchoolExamFields,
} from "@/components/exam-prep/ExamPrep";
import { ExamPracticeWorkspace } from "@/components/exam-practice/ExamPracticeWorkspace";
import { server } from "@/mocks/server";

import { studyCatalog } from "../unit/examStudyFixtures";
import { Harness, installDialogShim, makeLog } from "./EnglishStudio.harness";

const regions = () =>
  screen
    .getAllByRole("region")
    .map((region) => region.getAttribute("aria-label"));
const exams = (...schools: string[]) =>
  schools.flatMap((school) =>
    ["중간", "기말"].map((label) => ({
      id: `${school}-${label}`,
      school,
      label,
    })),
  );

describe("공용 틀", () => {
  it("문서의 차례는 고르기 → 범위 → 준비 · 설정 → 문제다 — 폰에서 이 차례로 선다", () => {
    render(
      <ExamPrep
        description="설명"
        picker={<PrepPicker>고르기</PrepPicker>}
        scope={<PrepPanel title="범위" count={3} />}
        side={<PrepPanel title="설정" />}
      >
        <PrepPanel title="문제" />
      </ExamPrep>,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: EXAM_PREP_LABEL }),
    ).toBeVisible();
    expect(regions()).toEqual(["학교와 시험 선택", "범위", "설정", "문제"]);
    expect(
      screen.getByRole("heading", { level: 2, name: "범위 3" }),
    ).toBeVisible();
  });

  it("학교가 셋까지는 단추, 넷부터는 목록 — 학교를 바꾸면 그 학교의 첫 시험이다", () => {
    const pick = vi.fn();
    const { rerender } = render(
      <SchoolExamFields
        exams={exams("가", "나", "다")}
        examId="가-기말"
        onSelect={pick}
      />,
    );
    const chips = within(screen.getByRole("group", { name: "학교" }));
    expect(chips.getAllByRole("button")).toHaveLength(3);
    // 이미 고른 학교를 다시 눌러도 고른 시험을 잃지 않는다
    fireEvent.click(chips.getByRole("button", { name: "가" }));
    expect(pick).not.toHaveBeenCalled();
    fireEvent.click(chips.getByRole("button", { name: "나" }));
    expect(pick).toHaveBeenLastCalledWith("나-중간");
    // 시험 목록은 고른 학교의 것만
    expect(
      within(
        screen.getByRole("combobox", { name: "시험 고르기" }),
      ).getAllByRole("option"),
    ).toHaveLength(2);

    rerender(
      <SchoolExamFields
        exams={exams("가", "나", "다", "라")}
        examId="가-중간"
        onSelect={pick}
      />,
    );
    expect(screen.queryByRole("group", { name: "학교" })).toBeNull();
    fireEvent.change(screen.getByRole("combobox", { name: "학교 고르기" }), {
      target: { value: "라" },
    });
    expect(pick).toHaveBeenLastCalledWith("라-중간");
  });

  it("준비 단계 — 아직 못 가는 단계는 눌리지 않는다", () => {
    const go = vi.fn();
    render(
      <PrepSteps
        description="대륜중학교"
        steps={[
          { label: "범위 고르기", meta: "2개 항목", onClick: go },
          {
            label: "검토 및 인쇄",
            meta: "문제를 만든 뒤",
            enabled: false,
            onClick: go,
          },
        ]}
      />,
    );
    const steps = within(screen.getByRole("list", { name: "이번 시험 준비" }));
    fireEvent.click(steps.getByRole("button", { name: /범위 고르기/ }));
    expect(steps.getByRole("button", { name: /검토 및 인쇄/ })).toBeDisabled();
    expect(go).toHaveBeenCalledOnce();
  });
});

describe("두 과목이 같은 화면이다", () => {
  beforeEach(() => {
    localStorage.clear();
    installDialogShim();
    server.use(
      http.get("/api/exam/practice", () =>
        HttpResponse.json({ data: studyCatalog }),
      ),
    );
  });

  it("구역 다섯이 같은 차례로 서고, 제목 · 준비 세 걸음의 자리도 같다", async () => {
    const shape = () => ({
      title: screen.getByRole("heading", { level: 1 }).textContent,
      regions: regions(),
      steps: within(screen.getByRole("list", { name: "이번 시험 준비" }))
        .getAllByRole("button")
        .map((button) => button.querySelector("span")?.textContent),
    });
    render(<Harness log={makeLog()} />);
    await screen.findByRole("list", { name: "이번 시험 준비" });
    const english = shape();
    cleanup();

    render(<ExamPracticeWorkspace allowedMenus={["bank"]} />);
    await screen.findByRole("list", { name: "이번 시험 준비" });
    const math = shape();

    expect(english.title).toBe(EXAM_PREP_LABEL);
    expect(math.title).toBe(EXAM_PREP_LABEL);
    expect(english.regions).toEqual([
      "학교와 시험 선택",
      "시험 자료",
      "이번 시험 준비 현황",
      "출제 설정",
      "대비 문제 세트",
    ]);
    expect(math.regions).toEqual([
      "학교와 시험 선택",
      "연습할 범위",
      "이번 시험 준비 현황",
      "출제 설정",
      "대비 문제",
    ]);
    expect(english.steps).toEqual(["자료 등록", "문제 제작", "검토 및 인쇄"]);
    expect(math.steps).toEqual(["범위 고르기", "문제 만들기", "검토 및 인쇄"]);
  });
});
