/**
 * 영어 과제를 낼 때 — 영어 메뉴가 닫힌 학생 안내와 그 자리에서 열기(원장님 2026-12-24 «안내도 추가하고»). 지문 과제와 듣기 과제의
 * 폼이 같은 부품을 쓴다. 서버 쪽(권한 · 기록)은 `api/englishStudentMenus.test.ts`.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createLocalReadingTaskSource } from "@/app/dev/english-reading-teacher/localSource";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";
import { ClosedMenuNotice } from "@/components/english/student-menu/ClosedMenuNotice";
import {
  httpStudentMenus,
  localStudentMenus,
  type StudentMenuSource,
} from "@/components/english/student-menu/source";
import { ENGLISH_MENU_OPEN_MAX } from "@/contracts/englishStudentMenus.contract";

import { installDialogShim } from "./EnglishStudio.harness";

const student = (n: number) => ({ id: `s${n}`, name: `학생${n}` });
const students = (count: number) =>
  Array.from({ length: count }, (_, i) => student(i + 1));
const notice = () => screen.findByRole("group", { name: "학생의 영어 메뉴" });

beforeEach(installDialogShim);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("영어 메뉴가 닫힌 학생 안내", () => {
  it("닫힌 학생의 수와 이름을 알리고, 누르면 열고 열었다고 알린다", async () => {
    render(
      <ClosedMenuNotice
        menus={localStudentMenus(["s1", "s2", "s3"], ["s1", "s3"])}
        students={students(3)}
      />,
    );
    const box = await notice();
    expect(box).toHaveTextContent("영어 메뉴가 닫힌 학생 2명");
    expect(box).toHaveTextContent("학생1 · 학생3");
    expect(box).not.toHaveTextContent("학생2");
    fireEvent.click(within(box).getByRole("button", { name: "2명 메뉴 열기" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "2명의 영어 메뉴를 열었습니다.",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("모두 열려 있거나 고른 학생이 없으면 아무것도 없다", async () => {
    const read = vi.fn(async () => ({ open: ["s1"], canOpen: true }));
    const menus = { read, open: vi.fn() };
    const view = render(
      <ClosedMenuNotice menus={menus} students={students(1)} />,
    );
    await waitFor(() => expect(read).toHaveBeenCalled());
    view.rerender(<ClosedMenuNotice menus={menus} students={[]} />);
    expect(view.container).toBeEmptyDOMElement();
  });

  it("여는 권한이 없으면 단추 대신 누가 열 수 있는지 적는다", async () => {
    render(
      <ClosedMenuNotice
        menus={localStudentMenus(["s1"], ["s1"], false)}
        students={students(1)}
      />,
    );
    const box = await notice();
    expect(box).toHaveTextContent("지점 관리자가 열 수 있습니다");
    expect(within(box).queryByRole("button")).toBeNull();
  });

  it("많으면 나눠 보내고, 두 반에 다니는 학생은 한 번만 — 열지 못한 학생은 남는다", async () => {
    const count = ENGLISH_MENU_OPEN_MAX + 2;
    const open = vi.fn(async (ids: readonly string[]) =>
      ids.filter((id) => id !== "s1"),
    );
    render(
      <ClosedMenuNotice
        menus={{ read: async () => ({ open: [], canOpen: true }), open }}
        students={[...students(count), student(2)]}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: `${count}명 메뉴 열기` }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "1명은 이 계정으로 열 수 없습니다.",
    );
    expect(open.mock.calls.map(([ids]) => ids.length)).toEqual([
      ENGLISH_MENU_OPEN_MAX,
      2,
    ]);
    expect(await notice()).toHaveTextContent("영어 메뉴가 닫힌 학생 1명");
  });

  it("열다 실패하면 알리고 다시 누를 수 있다 · 못 읽으면 확인하지 못했다고 적는다", async () => {
    const menus: StudentMenuSource = {
      read: async () => ({ open: [], canOpen: true }),
      open: async () => {
        throw new Error("망");
      },
    };
    const view = render(
      <ClosedMenuNotice menus={menus} students={students(1)} />,
    );
    fireEvent.click(await screen.findByRole("button"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "메뉴를 열지 못했습니다.",
    );
    expect(screen.getByRole("button")).toBeEnabled();
    view.unmount();
    render(
      <ClosedMenuNotice
        menus={{ ...menus, read: () => Promise.reject(new Error("망")) }}
        students={students(1)}
      />,
    );
    expect(
      await screen.findByText(/영어 메뉴가 열려 있는지 확인하지 못했습니다/),
    ).toBeTruthy();
  });

  it("운영 원천은 주소 하나로 읽고 연다", async () => {
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) =>
      Response.json({
        data:
          init?.method === "POST"
            ? { opened: ["30000000-0000-4000-8000-000000000001"] }
            : { open: [], canOpen: false },
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    expect(await httpStudentMenus.read()).toEqual({ open: [], canOpen: false });
    const id = "30000000-0000-4000-8000-000000000001";
    expect(await httpStudentMenus.open([id])).toEqual([id]);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      "/api/english/student-menus",
      "/api/english/student-menus",
    ]);
    expect(JSON.parse(String(fetcher.mock.calls[1]![1]!.body))).toEqual({
      studentIds: [id],
    });
  });
});

describe("두 과제 내기 폼", () => {
  const pickWhole = async (name: RegExp) => {
    fireEvent.click(await screen.findByRole("button", { name: "대상 고르기" }));
    const dialog = await screen.findByRole("dialog", { name: "대상 고르기" });
    fireEvent.click(within(dialog).getAllByRole("button", { name })[0]!);
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
  };

  it("지문 과제 — 대상을 고르면 안내가 서고, 과제 내기를 막지 않는다", async () => {
    render(
      <ReadingTaskTeacher
        source={createLocalReadingTaskSource("2026-12-23")}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "과제 내기" }));
    await screen.findByRole("button", { name: "세트 고르기" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "대상 고르기" })).toBeEnabled(),
    );
    expect(
      screen.queryByRole("group", { name: "학생의 영어 메뉴" }),
    ).toBeNull();
    await pickWhole(/중2 화목반/);
    expect(await notice()).toHaveTextContent("닫힌 학생 2명");
  });

  it("듣기 과제 — 같은 안내가 선다", async () => {
    render(<PracticeTeacher source={createLocalTeacherSource()} />);
    fireEvent.click(
      (await screen.findAllByRole("button", { name: /과제 출제/ }))[0]!,
    );
    await pickWhole(/반/);
    expect(await notice()).toHaveTextContent(/닫힌 학생 \d+명/);
  });
});
