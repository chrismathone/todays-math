/**
 * 듣기평가 연습 교사 화면 — 숙제 취소 · 다시 읽기(원장님 2026-12-22 «선생님의 배정화면과 학생의 듣기 화면을 완전하게 연동»).
 *
 *  - 출제한 숙제 줄의 «검사표» 옆 작은 단추 «숙제 취소» — 되묻고(영어듣기 «과제 취소»와 같은 확인 창) 서버
 *    `POST homeworks/{id}/cancel` 에 판 번호를 보낸다. 취소한 · 끝난 숙제에는 단추가 없다.
 *  - 창에 돌아오거나 «듣기평가 연습» 탭을 다시 열면 숙제 목록 · 검사표를 새로 읽는다(학생이 그사이 푼 것).
 *  학생 화면에서 사라지는 것은 서버 시험(`listeningPracticeHomeworkFlow.test.ts`)이 본다.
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
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import { createHttpTeacherSource } from "@/components/english/listening/practice-teacher/source";

beforeAll(() => {
  const proto = HTMLDialogElement.prototype as unknown as Record<
    string,
    unknown
  >;
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const CONFIRM =
  "이 과제를 취소할까요? 학생 화면에서 과제가 사라지고 이미 푼 기록은 보존됩니다.";

async function liveRow() {
  const button = (
    await screen.findAllByRole("button", { name: "과제 취소" })
  )[0]!;
  return button.closest("tr")!;
}

describe("출제한 숙제 — 숙제 취소", () => {
  it("되묻고 판 번호로 취소 · 줄은 «취소함» · 단추가 사라진다 · 출제한 숙제 수가 준다", async () => {
    const source = createLocalTeacherSource();
    const cancel = vi.spyOn(source, "cancelHomework");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<PracticeTeacher source={source} />);
    const row = await liveRow();
    const before = screen.getByRole("heading", {
      name: /출제한 과제 \d+개/,
    }).textContent!;
    const list = await source.homeworks();
    fireEvent.click(within(row).getByRole("button", { name: "과제 취소" }));
    expect(confirm).toHaveBeenCalledWith(CONFIRM);
    await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    const [id, revision] = cancel.mock.calls[0]!;
    expect(revision).toBe(list.find((h) => h.homeworkId === id)!.revision);
    await waitFor(() => expect(row).toHaveTextContent("취소함"));
    expect(within(row).queryByRole("button", { name: "과제 취소" })).toBeNull();
    expect(within(row).getByRole("button", { name: "검사표" })).toBeTruthy();
    expect(screen.getByRole("status")).toHaveTextContent(
      "과제를 취소했습니다.",
    );
    const count = (text: string) => Number(text.match(/(\d+)개/)![1]);
    expect(
      count(
        screen.getByRole("heading", { name: /출제한 과제 \d+개/ }).textContent!,
      ),
    ).toBe(count(before) - 1);
    expect(
      (await source.homeworks()).find((h) => h.homeworkId === id)?.cancelledAt,
    ).not.toBeNull();
  });

  it("되묻기에서 그만두면 보내지 않는다", async () => {
    const source = createLocalTeacherSource();
    const cancel = vi.spyOn(source, "cancelHomework");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<PracticeTeacher source={source} />);
    const row = await liveRow();
    fireEvent.click(within(row).getByRole("button", { name: "과제 취소" }));
    expect(cancel).not.toHaveBeenCalled();
    expect(row).not.toHaveTextContent("취소함");
  });

  it("끝난 숙제 · 취소한 숙제에는 단추가 없다", async () => {
    const source = createLocalTeacherSource();
    render(<PracticeTeacher source={source} />);
    await liveRow();
    for (const row of screen.getAllByRole("row"))
      if (/끝남|취소함/.test(row.textContent ?? ""))
        expect(
          within(row).queryByRole("button", { name: "과제 취소" }),
        ).toBeNull();
  });

  it("운영 원천 — POST homeworks/{id}/cancel 에 판 번호", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ homeworkId: "h-1", revision: 4 }),
    );
    vi.stubGlobal("fetch", fetcher);
    await expect(
      createHttpTeacherSource().cancelHomework("h-1", 3),
    ).resolves.toEqual({ homeworkId: "h-1", revision: 4 });
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/english/listening/practice/homeworks/h-1/cancel");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ revision: 3 });
  });
});

describe("다시 읽기 — 창에 돌아오면 · 탭을 다시 열면", () => {
  it("숨겨 뒀던 화면의 첫 진입과 창 복귀에서 각각 한 번만 읽는다", async () => {
    const source = createLocalTeacherSource();
    const list = vi.spyOn(source, "homeworks");
    const detail = vi.spyOn(source, "homework");
    const view = render(<PracticeTeacher source={source} active={false} />);
    expect(list).not.toHaveBeenCalled();
    view.rerender(<PracticeTeacher source={source} active />);
    await liveRow();
    expect(list).toHaveBeenCalledTimes(1);
    const count = detail.mock.calls.length;
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(detail).toHaveBeenCalledTimes(count * 2);
  });

  it("창에 돌아오면 숙제 목록을 새로 읽는다", async () => {
    const source = createLocalTeacherSource();
    const homeworks = vi.spyOn(source, "homeworks");
    render(<PracticeTeacher source={source} />);
    await liveRow();
    const calls = homeworks.mock.calls.length;
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() =>
      expect(homeworks.mock.calls.length).toBeGreaterThan(calls),
    );
  });

  it("«듣기평가 연습» 탭을 다시 열면 숙제 목록을 새로 읽는다", async () => {
    const source = createLocalTeacherSource();
    const homeworks = vi.spyOn(source, "homeworks");
    const view = render(<PracticeTeacher source={source} active />);
    await liveRow();
    const calls = homeworks.mock.calls.length;
    view.rerender(<PracticeTeacher source={source} active={false} />);
    view.rerender(<PracticeTeacher source={source} active />);
    await waitFor(() =>
      expect(homeworks.mock.calls.length).toBeGreaterThan(calls),
    );
  });

  it("창에 돌아오면 열린 검사표도 새로 읽는다(읽는 동안 지금 표는 그대로)", async () => {
    const source = createLocalTeacherSource();
    const check = vi.spyOn(source, "check");
    render(<PracticeTeacher source={source} />);
    await liveRow();
    fireEvent.click(screen.getByRole("tab", { name: "검사표" }));
    await screen.findByRole("table", { name: "검사표" });
    const calls = check.mock.calls.length;
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(check.mock.calls.length).toBeGreaterThan(calls));
    expect(screen.getByRole("table", { name: "검사표" })).toBeTruthy();
  });
});
