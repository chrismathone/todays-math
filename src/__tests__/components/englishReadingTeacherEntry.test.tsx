/**
 * 문제 보관함(영어 «내 시험지») → «지문 과제». 서버 스위치 `ENGLISH_READING_TASK` 가 켜졌을 때만 길이 있고, 꺼져 있으면
 * 단추도 요청도 없다. 과제 화면에 다녀와도 쓰던 것은 남는다(숨길 뿐 걷지 않는다).
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it } from "vitest";

import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import { server } from "@/mocks/server";

import { Harness, installDialogShim, makeLog } from "./EnglishStudio.harness";

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
let reads: string[];

beforeEach(() => {
  localStorage.clear();
  installDialogShim();
  reads = [];
  server.use(
    http.get("*/api/english/reading/*", ({ request }) => {
      reads.push(new URL(request.url).pathname);
      return HttpResponse.json({ data: [] });
    }),
  );
});

async function openLibrary(readingTask?: boolean, menus?: WorkspaceMenu[]) {
  render(
    <Harness
      log={makeLog()}
      initialView="english-library"
      readingTask={readingTask}
      allowedMenus={menus}
    />,
  );
  await screen.findByRole("button", { name: "원문 복원 연습 열기" });
}

it("꺼져 있으면(기본) 머리의 단추는 «새 시험지» 하나뿐이고 과제 주소를 부르지 않는다", async () => {
  await openLibrary();
  const head = screen
    .getByRole("heading", { level: 1, name: "내 시험지" })
    .closest("header")!;
  expect(
    [...head.querySelectorAll("button")].map((button) => button.textContent),
  ).toEqual(["새 시험지"]);
  expect(screen.queryByRole("button", { name: "지문 과제" })).toBeNull();
  expect(reads).toEqual([]);
});

it("켜지면 «지문 과제»로 들어가고 «내 시험지»로 돌아온다 — 누르기 전에는 읽지 않는다", async () => {
  await openLibrary(true);
  expect(reads).toEqual([]);
  click("지문 과제");
  expect(
    await screen.findByRole("heading", { level: 1, name: "지문 과제" }),
  ).toBeVisible();
  expect(await screen.findByText(/^낸 과제가 없습니다/)).toBeVisible();
  expect(reads).toEqual(["/api/english/reading/tasks"]);
  expect(
    screen.queryByRole("heading", { level: 1, name: "내 시험지" }),
  ).toBeNull();

  click("내 시험지");
  expect(
    screen.getByRole("heading", { level: 1, name: "내 시험지" }),
  ).toBeVisible();
  expect(
    screen.queryByRole("heading", { level: 1, name: "지문 과제" }),
  ).toBeNull();
});

it("쓰던 과제는 다른 메뉴와 보관함에 다녀와도 남는다", async () => {
  await openLibrary(true);
  click("지문 과제");
  await screen.findByText(/^낸 과제가 없습니다/);
  click("과제 내기");
  fireEvent.change(screen.getByLabelText("제목"), {
    target: { value: "쓰던 제목" },
  });
  click("만들기 메뉴");
  expect(
    screen.queryByRole("heading", { level: 1, name: "지문 과제" }),
  ).toBeNull();
  click("보관함 메뉴");
  expect(screen.getByLabelText("제목")).toHaveValue("쓰던 제목");
  click("내 시험지");
  click("지문 과제");
  expect(screen.getByLabelText("제목")).toHaveValue("쓰던 제목");
});
