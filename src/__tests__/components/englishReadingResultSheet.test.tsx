/**
 * 지문 과제 — «반별 결과 A4» 창과 지면. 지면에 적힌 말(점수 · 잠정 · 상태 · 목표 없음)과, [인쇄하기]가 장마다 한 장씩
 * 인쇄 뿌리에 세우고 창은 남겨 두는지를 본다. 넘침 · 쪽 수 · 글꼴은 jsdom 이 못 잰다 — 브라우저로 잰다.
 */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  resultSheetTask,
  type ResultSheetScene,
} from "@/app/dev/english-reading-result-sheet/fixture";
import {
  resultGroups,
  resultSummaryText,
} from "@/components/english/reading-task/model";
import { ResultSheetDialog } from "@/components/english/reading-task/ResultSheetDialog";

import { installDialogShim } from "./EnglishStudio.harness";

beforeEach(() => {
  installDialogShim();
  vi.spyOn(window, "print").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function open(scene: ResultSheetScene = "mixed", academyName?: string) {
  const onClose = vi.fn();
  const task = resultSheetTask(scene);
  render(
    <ResultSheetDialog
      task={task}
      today="2026-12-23"
      academyName={academyName}
      returnFocus={createRef()}
      onClose={onClose}
    />,
  );
  return { onClose, task };
}
const sheets = () => screen.getAllByRole("article");
const rowOf = (sheet: HTMLElement, name: string) =>
  within(sheet)
    .getAllByRole("row")
    .find((row) => within(row).queryByText(name)) as HTMLElement;
const cells = (sheet: HTMLElement, name: string) =>
  within(rowOf(sheet, name))
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

describe("지면의 말", () => {
  it("학생마다 1차 · 최고 · 최근 점수, 응시, 상태를 한 줄에 적는다", () => {
    open();
    const [first] = sheets();
    expect(cells(first!, "강가람")).toEqual([
      "강가람",
      "100",
      "100",
      "100",
      "1번",
      "",
      "목표 도달",
    ]);
    expect(cells(first!, "김도담")).toEqual([
      "김도담",
      "잠정 13",
      "잠정 38",
      "잠정 38",
      "2번",
      "",
      "판정 대기 2",
    ]);
    expect(cells(first!, "나윤빛")).toEqual([
      "나윤빛",
      "—",
      "—",
      "—",
      "0번",
      "",
      "미제출",
    ]);
    const state = (name: string) => cells(first!, name).at(-1);
    expect(state("노을찬")).toBe("목표 미달");
    expect(state("문가온")).toBe("목표 도달판정 대기 1");
    expect(state("송이든")).toBe("푸는 중");
    expect(state("안초롱")).toBe("다시 푸는 중");
    expect(state("유별하")).toBe("다시 푸는 중판정 대기 1");
    expect(state("한바다")).toBe("대상에서 뺌");
    expect(state("이름을 읽을 수 없음")).toBe("목표 도달");
  });

  it("머리의 네 수가 화면의 요약 한 줄과 같다", () => {
    const { task } = open();
    const [group] = resultGroups(task.targets);
    expect(resultSummaryText(group!.targets)).toBe(
      "제출 11 / 13명 · 평균 59점(잠정 포함) · 판정 대기 4",
    );
    const sheet = sheets()[0]!;
    expect(sheet).toHaveTextContent("제출11/ 13명미제출 1 · 푸는 중 1");
    expect(sheet).toHaveTextContent("평균59점최근 점수 · 잠정 포함");
    expect(sheet).toHaveTextContent("목표 도달6명제출한 11명 중");
    expect(sheet).toHaveTextContent("판정 대기4문항학생 3명");
    expect(cells(sheet, "반 평균")[3]).toBe("잠정 59");
    // 꼬리말이 1차 · 최고 평균까지 «최근 점수»라고 하지 않는다
    expect(sheet).toHaveTextContent(
      "평균은 제출한 학생만, 뺀 학생은 세지 않음 · 잠정 = 판정 대기 문항이 남아 점수가 오를 수 있음",
    );
  });

  it("장마다 머리와 표 머리를 다시 싣고, 이어지는 장은 «(이어서)»라 적는다", () => {
    const { task } = open();
    const all = sheets();
    expect(all.map((sheet) => sheet.getAttribute("aria-label"))).toEqual([
      "중1 화목반 반별 결과 1 / 5",
      "중2 통합 심화반 반별 결과 2 / 5",
      "중2 통합 심화반 반별 결과 3 / 5",
      "중3 토요반 반별 결과 4 / 5",
      "개별 배정 반별 결과 5 / 5",
    ]);
    all.forEach((sheet, index) => {
      expect(sheet).toHaveTextContent(task.title);
      expect(sheet).toHaveTextContent("기간26.12.14 ~ 26.12.20");
      expect(
        within(sheet).getByRole("columnheader", { name: "최근 점수" }),
      ).toBeInTheDocument();
      expect(sheet).toHaveTextContent(`2026-12-23 · ${index + 1} / 5`);
      const second = index === 2;
      expect(!!within(sheet).queryByText("(이어서)")).toBe(second);
      // 머리 수치는 반의 첫 장에만, 반 평균과 메모는 반의 마지막 장에만
      expect(!!within(sheet).queryByText("목표 도달", { selector: "p" })).toBe(
        !second,
      );
      expect(!!within(sheet).queryByRole("heading", { name: "메모" })).toBe(
        index !== 1,
      );
      expect(!!within(sheet).queryByText("반 평균")).toBe(index !== 1);
    });
  });

  it("아무도 안 낸 반은 평균을 «—»로 둔다", () => {
    open();
    const sheet = sheets()[3]!;
    expect(sheet).toHaveTextContent("제출0/ 4명미제출 3 · 푸는 중 1");
    expect(sheet).toHaveTextContent("평균—최근 점수");
    expect(cells(sheet, "반 평균").slice(1, 4)).toEqual(["—", "—", "—"]);
  });

  it("목표 점수가 없는 과제는 목표선 · 도달을 말하지 않고 «제출»이라 적는다", () => {
    open("nogoal");
    const [sheet] = sheets();
    expect(sheet).toHaveTextContent("기간26.12.14 ~ 마감 없음목표없음");
    expect(sheet).toHaveTextContent("목표 도달—목표 점수 없음");
    expect(sheet).toHaveTextContent("○ 1차 점수 · ● 최근 점수");
    expect(sheet).not.toHaveTextContent("점선");
    expect(cells(sheet!, "강가람").at(-1)).toBe("제출");
  });

  it("학원 이름을 모르면 머리에 «오늘의 영어»라 적는다", () => {
    open("high");
    expect(sheets()[0]).toHaveTextContent("오늘의 영어지문 과제 반별 결과");
    cleanup();
    open("high", "지어낸 영어학원");
    expect(sheets()[0]).toHaveTextContent("지어낸 영어학원지문 과제 반별 결과");
  });
});

describe("창", () => {
  const printed = () =>
    [...document.querySelectorAll("[data-print-root] article")].map((sheet) =>
      sheet.getAttribute("aria-label"),
    );

  it("[인쇄하기]는 장마다 한 장씩 세워 한 번 찍고, 끝나면 뿌리를 걷고 창은 남긴다", async () => {
    const { onClose } = open();
    const labels = sheets().map((sheet) => sheet.getAttribute("aria-label"));
    const button = screen.getByRole("button", { name: "5장 인쇄하기" });
    expect(printed()).toEqual([]);
    await act(async () => fireEvent.click(button));
    await waitFor(() => expect(window.print).toHaveBeenCalledTimes(1));
    expect(printed()).toEqual(labels);
    expect(button).toBeDisabled();
    act(() => void window.dispatchEvent(new Event("afterprint")));
    expect(printed()).toEqual([]);
    expect(button).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("쪽마다 «크게 보기»가 있고, [닫기]와 Esc 가 창을 닫는다", () => {
    const { onClose } = open();
    expect(screen.getAllByRole("button", { name: /크게 보기$/ })).toHaveLength(
      5,
    );
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    fireEvent(
      screen.getByRole("dialog", { name: "반별 결과 A4" }),
      new Event("cancel", { cancelable: true }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(window.print).not.toHaveBeenCalled();
  });
});
