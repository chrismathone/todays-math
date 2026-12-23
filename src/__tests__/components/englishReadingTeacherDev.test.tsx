/**
 * `/dev/english-reading-teacher` 의 지어낸 원천으로 네 장면(목록 · 내기 · 과제 한 벌 · 답과 판정)이 다 선다 — 리드가 눈으로
 * 확인하는 화면이 저 혼자 깨지지 않게.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ReadingTeacherDevClient } from "@/app/dev/english-reading-teacher/DevClient";

import { installDialogShim } from "./EnglishStudio.harness";

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  installDialogShim();
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("시연 화면은 서버를 부르지 않습니다.");
    }),
  );
  render(<ReadingTeacherDevClient today="2026-12-23" />);
});

it("낸 과제 셋 → 한 벌 → 푸는 중인 학생의 답 → 판정을 저장하면 목록의 «판정 대기»가 준다", async () => {
  const table = await screen.findByRole("table", { name: "낸 과제" });
  expect(within(table).getAllByRole("row")).toHaveLength(4);
  const before = within(table).getByText(/^판정 대기/).textContent;

  click("3주차 지문 — 개구리 · 도서관 열기");
  expect(await screen.findByText("이름을 읽을 수 없음")).toBeVisible();
  // 반별 결과의 갈래가 한 화면에 다 선다 — 눈으로 볼 장면
  const results = screen.getByRole("table", { name: "반별 결과" });
  expect(
    within(results)
      .getAllByRole("rowheader")
      .map((head) => head.textContent),
  ).toEqual([
    "중2 화목반 4명",
    "중3 월수반 2명",
    "개별 배정 0명 · 뺀 학생 1명",
  ]);
  for (const state of [
    "미제출",
    "푸는 중",
    "다시 푸는 중",
    "목표 도달",
    "목표 미달",
    "대상에서 뺌",
  ])
    expect(within(results).getByText(state)).toBeVisible();
  expect(within(results).getAllByText(/^판정 대기/)).toHaveLength(2);
  click("박나래 답 보기");
  await screen.findByRole("button", { name: "판정 저장" });
  const waiting = screen
    .getAllByText("확인 중")
    .map((cell) => cell.closest("tr")!);
  expect(waiting.length).toBeGreaterThan(0);
  for (const row of waiting)
    fireEvent.click(within(row).getByRole("button", { name: "정답" }));
  click("판정 저장");
  expect(
    await screen.findByText(`판정 ${waiting.length}개를 저장했습니다.`),
  ).toBeVisible();
  expect(screen.queryByText("확인 중")).toBeNull();

  click("3주차 지문 — 개구리 · 도서관");
  await screen.findByRole("button", { name: "박나래 답 보기" });
  click("지문 과제");
  const after = await screen.findByRole("table", { name: "낸 과제" });
  expect(within(after).queryByText(/^판정 대기/)?.textContent).not.toBe(before);
});

it("늦은 판정으로 마지막 응시에 빠진 오답이 있는 학생 — 알림이 서고, 횟수를 더 열면 걷힌다", async () => {
  await screen.findByRole("table", { name: "낸 과제" });
  click("3주차 지문 — 개구리 · 도서관 열기");
  fireEvent.click(
    await screen.findByRole("button", { name: "한바다 답 보기" }),
  );
  expect(
    await screen.findByText(
      "마지막 응시에 나오지 않은 오답이 1개 있습니다. 응시 횟수를 더 열면 다시 풀 수 있습니다.",
    ),
  ).toBeVisible();
  click("응시 횟수 더 열기");
  await screen.findByText("응시 횟수를 1번 더 열었습니다.");
  expect(screen.queryByText(/마지막 응시에 나오지 않은/)).toBeNull();
});

it("AI 판정 제안 — 받아서 제안대로 고르고 저장하면 판정 대기가 준다(제안은 지어낸 것)", async () => {
  await screen.findByRole("table", { name: "낸 과제" });
  click("3주차 지문 — 개구리 · 도서관 열기");
  fireEvent.click(
    await screen.findByRole("button", { name: "김가온 답 보기" }),
  );
  fireEvent.click(await screen.findByRole("button", { name: "AI 제안 받기" }));
  await screen.findByText(/^AI 제안 \d개를 받았습니다\.$/);
  expect((await screen.findAllByText(/^AI 제안 정답/)).length).toBeGreaterThan(
    0,
  );
  const before = screen.getAllByText("확인 중").length;
  click("제안대로 고르기");
  click("판정 저장");
  await screen.findByText(/^판정 \d개를 저장했습니다\.$/);
  expect(screen.queryAllByText("확인 중").length).toBeLessThan(before);
});

it("새 과제를 낸다 — 얼릴 수 없는 세트는 고칠 자리를 알린다", async () => {
  await screen.findByRole("table", { name: "낸 과제" });
  click("과제 내기");
  const choose = async (name: RegExp) => {
    click("세트 고르기");
    const dialog = await screen.findByRole("dialog", { name: "세트 고르기" });
    fireEvent.click(await within(dialog).findByRole("checkbox", { name }));
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
  };
  await choose(/정답 번호가 빠진 세트/);
  click("대상 고르기");
  const dialog = await screen.findByRole("dialog", { name: "대상 고르기" });
  fireEvent.click(within(dialog).getByRole("button", { name: /중2 화목반/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
  click("과제 내기");
  expect(await screen.findByRole("alert")).toHaveTextContent(/2번 — /);

  click(/^정답 번호가 빠진 세트.* 빼기$/);
  await choose(/개구리|frog/i);
  click("과제 내기");
  expect(await screen.findByText(/^과제를 냈습니다\. 학생 4명/)).toBeVisible();
});
