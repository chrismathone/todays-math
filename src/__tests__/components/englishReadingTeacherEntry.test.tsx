/**
 * 문제 보관함(영어 «내 시험지») → «지문 과제». 서버 스위치 `ENGLISH_READING_TASK` 가 켜졌을 때만 길이 있고, 꺼져 있으면
 * 단추도 요청도 없다. 과제 화면에 다녀와도 쓰던 것은 남는다(숨길 뿐 걷지 않는다).
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import type { EnglishSet } from "@/contracts/english.contract";
import { ENGLISH_MOCK_SETS } from "@/mocks/handlers/english";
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

afterEach(() => {
  server.events.removeAllListeners();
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
  expect([...reads].sort()).toEqual([
    "/api/english/reading/suggestion-switch",
    "/api/english/reading/tasks",
  ]);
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

describe("세트 화면에서 바로 «과제 내기»", () => {
  const [draft, done] = ENGLISH_MOCK_SETS as [EnglishSet, EnglishSet];
  const setTitle = () => screen.getByRole("textbox", { name: "세트 이름" });
  const toolbar = () =>
    [
      ...screen
        .getByRole("button", { name: "목록" })
        .parentElement!.querySelectorAll("button"),
    ].map((button) => button.textContent);
  const assign = () => screen.getByRole("button", { name: "과제 내기" });
  const chosen = () => screen.getByRole("list", { name: "고른 세트" });
  async function openSet(set: EnglishSet, readingTask?: boolean) {
    await openLibrary(readingTask);
    click(`${set.title} 열기`);
    await waitFor(() => expect(setTitle()).toHaveValue(set.title));
  }

  it("꺼져 있으면(기본) 도구 줄과 안내 글이 그대로이고 과제 주소를 부르지 않는다", async () => {
    await openSet(draft);
    expect(toolbar()).toEqual(["목록", "인쇄", "세트 삭제", "저장"]);
    const line = screen.getByText("모든 변경 사항이 저장되었습니다.");
    fireEvent.change(setTitle(), { target: { value: "고친 제목" } });
    expect(line.textContent).toBe("저장하지 않은 변경 사항이 있습니다.");
    expect(reads).toEqual([]);
  });

  it("그 세트가 담긴 과제 내기 창이 열리고, 돌아가면 보던 세트다", async () => {
    let setReads = 0;
    server.events.on("request:start", ({ request }) => {
      if (new URL(request.url).pathname === `/api/english/sets/${draft.id}`)
        setReads += 1;
    });
    await openSet(draft, true);
    expect(toolbar()).toEqual([
      "목록",
      "인쇄",
      "과제 내기",
      "세트 삭제",
      "저장",
    ]);
    click("1번 문제 수정");
    expect(reads).toEqual([]);
    for (const back of ["보던 세트", "취소"]) {
      click("과제 내기");
      expect(
        await screen.findByRole("heading", { level: 1, name: "지문 과제" }),
      ).toBeVisible();
      expect(chosen()).toHaveTextContent(draft.title);
      expect(chosen()).toHaveTextContent(
        "침산중학교 · 중3 · 2학기 중간고사 · 3문항",
      );
      expect(screen.queryByRole("textbox", { name: "세트 이름" })).toBeNull();
      click(back);
      expect(
        screen.queryByRole("heading", { level: 1, name: "지문 과제" }),
      ).toBeNull();
      // 다시 읽지 않은 그 화면 그대로다 — 열어 둔 고칠 칸까지
      expect(setTitle()).toHaveValue(draft.title);
      expect(
        screen.getByRole("button", { name: "1번 문제 수정 끝" }),
      ).toBeVisible();
    }
    expect(setReads).toBe(1);
    // 낸 과제 목록은 읽지 않았다
    expect([...new Set(reads)].sort()).toEqual([
      "/api/english/reading/classes",
      "/api/english/reading/sets",
    ]);
  });

  it("고친 것이 남아 있으면 누를 수 없고 까닭을 적는다 — 저장하면 저장된 내용으로 열린다", async () => {
    await openSet(draft, true);
    fireEvent.change(setTitle(), { target: { value: "고친 제목" } });
    expect(assign()).toBeDisabled();
    expect(assign()).toHaveAccessibleDescription(
      "저장하지 않은 변경 사항이 있습니다. 저장한 뒤 과제를 낼 수 있습니다.",
    );
    click("저장");
    await waitFor(() => expect(assign()).toBeEnabled());
    expect(assign()).toHaveAccessibleDescription(
      "모든 변경 사항이 저장되었습니다.",
    );
    click("과제 내기");
    await screen.findByRole("heading", { level: 1, name: "지문 과제" });
    expect(chosen()).toHaveTextContent("고친 제목");
  });

  it("다른 곳에서 먼저 저장된 세트도 다시 불러오기 전에는 누를 수 없다", async () => {
    server.use(
      http.put(`*/api/english/sets/${draft.id}`, () =>
        HttpResponse.json(
          {
            error: { code: "REVISION_MISMATCH", message: "먼저 저장됐습니다." },
          },
          { status: 409 },
        ),
      ),
    );
    await openSet(draft, true);
    click("저장");
    await screen.findByRole("alert");
    expect(assign()).toBeDisabled();
    expect(assign()).toHaveAccessibleDescription(
      "최신 저장 내용을 확인해 주세요. 다시 불러온 뒤 과제를 낼 수 있습니다.",
    );
  });

  it("쓰던 과제는 다른 메뉴에 다녀와도 남고, 보관함에서 쓰던 과제와 섞이지 않는다", async () => {
    await openLibrary(true);
    click("지문 과제");
    await screen.findByText(/^낸 과제가 없습니다/);
    click("과제 내기");
    /** 보이는 쪽의 제목 칸 — 숨은 과제의 칸도 살아 있다 */
    const taskTitle = () => screen.getByRole("textbox", { name: "제목" });
    const write = (value: string) =>
      fireEvent.change(taskTitle(), { target: { value } });
    write("보관함에서 쓰던 제목");
    click("내 시험지");
    click(`${draft.title} 열기`);
    await waitFor(() => expect(setTitle()).toHaveValue(draft.title));
    click("과제 내기");
    await screen.findByRole("heading", { level: 1, name: "지문 과제" });
    expect(taskTitle()).toHaveValue("");
    write("세트에서 쓰던 제목");
    click("만들기 메뉴");
    click("보관함 메뉴");
    expect(taskTitle()).toHaveValue("세트에서 쓰던 제목");
    click("보던 세트");
    click("목록");
    click("지문 과제");
    expect(taskTitle()).toHaveValue("보관함에서 쓰던 제목");
  });

  it("세트를 열면 과제가 아니라 그 세트가 선다 — 같은 세트를 다시 열 때도, 다른 세트를 열 때도", async () => {
    await openSet(draft, true);
    for (const next of [draft, done, draft]) {
      click("과제 내기");
      await screen.findByRole("heading", { level: 1, name: "지문 과제" });
      click("학교 메뉴");
      fireEvent.click(
        await screen.findByRole("button", { name: `${next.title} 열기` }),
      );
      await waitFor(() => expect(setTitle()).toHaveValue(next.title));
      expect(
        screen.queryByRole("heading", { level: 1, name: "지문 과제" }),
      ).toBeNull();
    }
  });
});
