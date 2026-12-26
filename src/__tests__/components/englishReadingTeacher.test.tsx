/**
 * 지문 과제 — 교사 화면의 낸 과제 목록 · 과제 내기 · 과제 한 벌. 운영 원천을 실제 라우터 · 서비스(PGlite)에 이어 돌린다
 * (`readingTeacherWorld`). 한 학생의 답과 판정은 `englishReadingTeacherRecord.test.tsx`.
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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createHttpReadingTaskSource } from "@/components/english/reading-task/httpSource";
import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";
import type { ReadingSetOption } from "@/components/english/reading-task/source";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";

import { readingSourceSet } from "../helpers/englishReadingFixture";
import {
  CLASS_A,
  CLASS_B,
  EXAM,
  KIM,
  LEE,
  PARK,
  readingTeacherWorld,
  type ReadingTeacherWorld,
} from "../helpers/readingTeacherWorld";
import { installDialogShim } from "./EnglishStudio.harness";
import type { TaskOpen } from "@/components/english/views";

const TODAY = "2026-12-23";
let w: ReadingTeacherWorld;

beforeEach(async () => {
  installDialogShim();
  w = await readingTeacherWorld();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const open = (
  props: {
    onBack?: () => void;
    backLabel?: string;
    active?: boolean;
    set?: ReadingSetOption;
  } = {},
) =>
  render(
    <ReadingTaskTeacher
      source={{ ...createHttpReadingTaskSource(), today: () => TODAY }}
      {...props}
    />,
  );
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const rowOf = (name: string) =>
  screen
    .getAllByRole("row")
    .find((row) => within(row).queryByText(name)) as HTMLElement;

async function openForm() {
  open();
  fireEvent.click(await screen.findByRole("button", { name: "과제 내기" }));
  await screen.findByRole("button", { name: "세트 고르기" });
}
async function pickSets(...titles: string[]) {
  click("세트 고르기");
  const dialog = await screen.findByRole("dialog", { name: "세트 고르기" });
  for (const title of titles)
    fireEvent.click(
      await within(dialog).findByRole("checkbox", {
        name: new RegExp(title),
      }),
    );
  fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
}
function pickClass(name: string) {
  click("대상 고르기");
  const dialog = screen.getByRole("dialog", { name: "대상 고르기" });
  fireEvent.click(
    within(dialog).getByRole("button", { name: new RegExp(name) }),
  );
  fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
}

describe("홈 «오늘 수업»에서 바로 연다", () => {
  it("고른 과제 · «과제 내기» · 목록으로 열고, 같은 요청은 한 번만 듣는다", async () => {
    const task = await w.give();
    const source = { ...createHttpReadingTaskSource(), today: () => TODAY };
    const screenFor = (version: number, target?: TaskOpen) => (
      <ReadingTaskTeacher
        source={source}
        openRequest={{ open: target, version }}
      />
    );
    const { rerender } = render(screenFor(1, { taskId: task.id }));
    expect(
      await screen.findByRole("table", { name: "반별 결과" }),
    ).toBeVisible();
    // 목록으로 나온 뒤 다시 그려도 옛 요청이 과제로 되돌리지 않는다
    rerender(screenFor(2));
    await screen.findByRole("table", { name: "낸 과제" });
    rerender(screenFor(2, { taskId: task.id }));
    expect(screen.getByRole("table", { name: "낸 과제" })).toBeVisible();
    rerender(screenFor(3, { form: true }));
    expect(
      await screen.findByRole("heading", { name: "과제 내기" }),
    ).toBeVisible();
    // 쓰던 «과제 내기»를 다시 부르면 쓰던 글이 남는다
    const title = screen.getByRole("textbox", { name: "제목" });
    fireEvent.change(title, { target: { value: "쓰던 이름" } });
    rerender(screenFor(4, { form: true }));
    expect(screen.getByRole("textbox", { name: "제목" })).toHaveValue(
      "쓰던 이름",
    );
  });
});

describe("낸 과제 목록", () => {
  it("줄마다 기간 · 문항 · 받는 학생 · 제출 · 판정 대기 · 상태를 보인다", async () => {
    const first = await w.give();
    await w.solve(first.id, KIM, { 1: "4", 2: "2", 4: "They protect it." });
    const second = await w.give({
      title: "마감 없는 과제",
      endDate: null,
      setIds: [readingSourceSet(1).id, readingSourceSet(2).id],
      classIds: [CLASS_B],
      rules: {
        ...ENGLISH_READING_DEFAULT_RULES,
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      },
    });
    await w.service.releaseAnswers(w.access, second.id);
    await w.service.cancelTask(w.access, second.id);
    open();

    await screen.findByText("개구리 과제");
    const a = rowOf("개구리 과제");
    expect(a).toHaveTextContent("26.12.23 ~ 26.12.30");
    expect(a).toHaveTextContent("4문항");
    expect(a).toHaveTextContent("1 / 2명");
    expect(a).toHaveTextContent("판정 대기 1");
    expect(a).not.toHaveTextContent("취소됨");
    expect(a).not.toHaveTextContent("정답 열림");
    const b = rowOf("마감 없는 과제");
    expect(b).toHaveTextContent("26.12.23 ~ 마감 없음");
    expect(b).toHaveTextContent("8문항");
    expect(b).toHaveTextContent("0 / 1명");
    expect(b).not.toHaveTextContent("판정 대기");
    expect(b).toHaveTextContent("취소됨");
    expect(b).toHaveTextContent("정답 열림");
    // 줄이 아니라 단추를 누른다
    expect(within(a).getByRole("button", { name: /열기/ })).toBeVisible();
  });

  it("낸 과제가 없으면 알리고, 못 읽으면 까닭과 «다시 읽기»를 준다", async () => {
    w.interceptNext((call) =>
      call.path.endsWith("/tasks")
        ? Response.json(
            {
              error: { code: "UNAVAILABLE", message: "저장소 준비 중입니다." },
            },
            { status: 503 },
          )
        : null,
    );
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "저장소 준비 중입니다.",
    );
    click("다시 읽기");
    expect(await screen.findByText(/낸 과제가 없습니다/)).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("창에 돌아올 때 보임과 초점이 함께 오면 목록을 한 번만 새로 읽는다", async () => {
    const source = { ...createHttpReadingTaskSource(), today: () => TODAY };
    const tasks = vi.spyOn(source, "tasks");
    render(<ReadingTaskTeacher source={source} active />);
    await screen.findByText(/낸 과제가 없습니다/);
    expect(tasks).toHaveBeenCalledTimes(1);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(tasks).toHaveBeenCalledTimes(2));
  });

  it("«내 시험지»로 돌아가는 단추와, 다시 보일 때 새로 읽기", async () => {
    const onBack = vi.fn();
    const view = open({ onBack, active: true });
    await screen.findByText(/낸 과제가 없습니다/);
    click("내 시험지");
    expect(onBack).toHaveBeenCalledTimes(1);

    await w.give();
    const source = { ...createHttpReadingTaskSource(), today: () => TODAY };
    view.unmount();
    const again = render(<ReadingTaskTeacher source={source} active />);
    await screen.findByText("개구리 과제");
    await w.give({ title: "그사이 낸 과제" });
    again.rerender(<ReadingTaskTeacher source={source} active={false} />);
    again.rerender(<ReadingTaskTeacher source={source} active />);
    expect(await screen.findByText("그사이 낸 과제")).toBeVisible();
  });
});

describe("세트에서 바로 낸 과제", () => {
  /** 보던 세트 — 편집 화면이 이미 읽어 둔 값이다 */
  const seen = (n: 1 | 3, title: string): ReadingSetOption => ({
    id: readingSourceSet(n).id,
    title,
    examId: EXAM,
    exam: "침산중학교 · 중2 · 2학기 기말고사",
    status: "검토 완료",
    questions: 4,
  });
  const chosen = () => screen.getByRole("list", { name: "고른 세트" });

  it("그 세트가 담긴 «과제 내기»로 열린다 — 목록을 못 읽어도 낼 수 있고, 내면 보던 세트로 돌아가는 길이 남는다", async () => {
    w.interceptNext((call) =>
      call.path.endsWith("/sets") ? new Response("", { status: 503 }) : null,
    );
    const onBack = vi.fn();
    open({ set: seen(1, "개구리 지문 1"), onBack, backLabel: "보던 세트" });
    expect(screen.getByRole("heading", { name: "과제 내기" })).toBeVisible();
    // 목록을 기다리지 않는다
    expect(within(chosen()).getAllByRole("listitem")).toHaveLength(1);
    expect(chosen()).toHaveTextContent("개구리 지문 1");
    expect(chosen()).toHaveTextContent(
      "침산중학교 · 중2 · 2학기 기말고사 · 4문항",
    );
    // 낸 과제 목록은 아직 볼 일이 없다
    expect(w.sent("GET", "/tasks")).toHaveLength(0);
    await waitFor(() => expect(button("대상 고르기")).toBeEnabled());
    pickClass("중2 A");
    click("과제 내기");
    await screen.findByText("과제를 냈습니다. 학생 2명 · 4문항.");
    expect(w.sent("POST", "/tasks")[0]!.body).toMatchObject({
      title: "개구리 지문 1",
      setIds: [readingSourceSet(1).id],
    });
    expect(onBack).not.toHaveBeenCalled();
    click("보던 세트");
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("고르기 창에 그 세트가 켜져 있고 더 담을 수 있다 · «취소»는 보던 세트로 돌아간다", async () => {
    const onBack = vi.fn();
    open({ set: seen(1, "개구리 지문 1"), onBack });
    await pickSets("개구리 지문 2");
    expect(
      within(chosen())
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining("개구리 지문 1"),
      expect.stringContaining("개구리 지문 2"),
    ]);
    click("취소");
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("내는 중에는 나가지 못한다 — 닫고 다시 내면 새 열쇠라 과제가 둘이 된다. 실패하면 다시 나갈 수 있다", async () => {
    let answer!: (response: Response) => void;
    w.interceptNext((call) =>
      call.method === "POST"
        ? (new Promise<Response>((done) => {
            answer = done;
          }) as unknown as Response)
        : null,
    );
    const onBack = vi.fn();
    open({ set: seen(1, "개구리 지문 1"), onBack, backLabel: "보던 세트" });
    await waitFor(() => expect(button("대상 고르기")).toBeEnabled());
    pickClass("중2 A");
    click("과제 내기");
    for (const name of ["보던 세트", "낸 과제", "취소"])
      await waitFor(() => expect(button(name)).toBeDisabled());
    await waitFor(() => expect(answer).toBeTypeOf("function"));
    answer(new Response("", { status: 502 }));
    await screen.findByRole("alert");
    for (const name of ["보던 세트", "낸 과제", "취소"])
      expect(button(name)).toBeEnabled();
    expect(onBack).not.toHaveBeenCalled();
    click("과제 내기");
    await screen.findByText("과제를 냈습니다. 학생 2명 · 4문항.");
    expect(button("보던 세트")).toBeEnabled();
  });

  it("과제로 낼 수 없는 세트면 서버의 까닭을 그대로 보인다", async () => {
    open({ set: seen(3, "고칠 것이 있는 지문") });
    await waitFor(() => expect(button("대상 고르기")).toBeEnabled());
    pickClass("중2 A");
    click("과제 내기");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "고칠 것이 있는 지문 · 2번 — 정답 번호가 보기 밖입니다.",
    );
  });
});

describe("과제 내기", () => {
  it("고를 세트는 한 요청으로 읽는다 — 시험마다 부르지 않는다", async () => {
    await openForm();
    await waitFor(() => expect(button("대상 고르기")).toBeEnabled());
    expect(w.calls.map((call) => call.path).sort()).toEqual([
      "/api/english/reading/classes",
      "/api/english/reading/sets",
      "/api/english/reading/suggestion-switch",
      "/api/english/reading/tasks",
      "/api/english/student-menus",
    ]);
  });

  it("고른 차례로 세트를 담고, 제목을 비우면 첫 세트 제목으로 낸다", async () => {
    await openForm();
    expect(button("과제 내기")).toBeDisabled();
    await pickSets("개구리 지문 2", "개구리 지문 1");
    const chosen = screen.getByRole("list", { name: "고른 세트" });
    expect(
      within(chosen)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining("개구리 지문 2"),
      expect.stringContaining("개구리 지문 1"),
    ]);
    expect(screen.getByLabelText("제목")).toHaveAttribute(
      "placeholder",
      "개구리 지문 2",
    );
    pickClass("중2 A");
    expect(screen.getByLabelText("시작 날")).toHaveValue(TODAY);
    click("과제 내기");

    expect(
      await screen.findByText("과제를 냈습니다. 학생 2명 · 8문항."),
    ).toHaveAttribute("role", "status");
    await screen.findByRole("table", { name: "낸 과제" });
    expect(rowOf("개구리 지문 2")).toHaveTextContent("0 / 2명");
    const [post] = w.sent("POST", "/tasks");
    expect(post!.body).toMatchObject({
      title: "개구리 지문 2",
      setIds: [readingSourceSet(2).id, readingSourceSet(1).id],
      classIds: [CLASS_A],
      studentIds: [],
      startDate: TODAY,
      rules: ENGLISH_READING_DEFAULT_RULES,
    });
  });

  it("세트를 빼면 남은 것만 낸다 · 학생을 따로 고른다 · 마감 없음", async () => {
    await openForm();
    await pickSets("개구리 지문 1", "개구리 지문 2");
    click("개구리 지문 1 빼기");
    // 반을 켠 뒤 한 명을 끄면 나머지가 «따로 고른 학생»이 된다
    click("대상 고르기");
    const dialog = screen.getByRole("dialog", { name: "대상 고르기" });
    fireEvent.click(within(dialog).getByRole("button", { name: /중2 A/ }));
    // 과제는 낼 때의 학생에게 걸린다 — 듣기 과제의 «새로 들어오는 학생도 받음»이 아니다
    expect(dialog).toHaveTextContent("지금 반에 있는 학생에게 냅니다");
    expect(dialog).not.toHaveTextContent("새로 들어오는");
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /김하나/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    fireEvent.click(
      within(screen.getByRole("group", { name: "마감" })).getByRole("button", {
        name: "없음",
      }),
    );
    expect(screen.queryByLabelText("마감 날")).toBeNull();
    click("과제 내기");
    await screen.findByText(/^과제를 냈습니다\./);
    expect(w.sent("POST", "/tasks")[0]!.body).toMatchObject({
      setIds: [readingSourceSet(2).id],
      classIds: [],
      studentIds: [LEE],
      endDate: null,
    });
  });

  it("규칙을 고쳐 낸다 — 목표 점수 없음 · 횟수 · 제한 시간 · 답만 넣기", async () => {
    await openForm();
    await pickSets("개구리 지문 1");
    pickClass("중2 B");
    const seg = (group: string, name: string) =>
      fireEvent.click(
        within(screen.getByRole("group", { name: group })).getByRole("button", {
          name,
        }),
      );
    seg("목표 점수", "없음");
    click("응시 횟수 늘리기");
    seg("제한 시간", "있음");
    click("제한 시간(분) 늘리기");
    fireEvent.click(screen.getByRole("switch", { name: /종이로 풀고 답만/ }));
    fireEvent.click(screen.getByRole("switch", { name: /틀린 문항만 다시/ }));
    click("과제 내기");
    await screen.findByText(/^과제를 냈습니다\./);
    expect(w.sent("POST", "/tasks")[0]!.body).toMatchObject({
      rules: {
        passMark: null,
        maxAttempts: 4,
        retryWrongOnly: false,
        reviewBeforeRetry: true,
        release: "afterSubmit",
        answerOnly: true,
        timeLimitMinutes: 25,
      },
    });
  });

  it.each([
    ["마감 뒤", "afterDue"],
    ["선생님이 열 때", "manual"],
  ])(
    "정답 공개가 «%s»면 틀린 문항만 다시 · 해설 본 뒤 재응시를 고를 수 없고 까닭을 적는다 — 되돌리면 되살아난다",
    async (label, release) => {
      await openForm();
      await pickSets("개구리 지문 1");
      pickClass("중2 B");
      const side = screen.getByRole("region", { name: "이렇게 나갑니다" });
      const wrongOnly = screen.getByRole("switch", {
        name: /틀린 문항만 다시/,
      });
      const review = screen.getByRole("switch", {
        name: /해설을 본 뒤 재응시/,
      });
      const choose = (name: string) =>
        fireEvent.click(
          within(screen.getByRole("group", { name: "정답 공개" })).getByRole(
            "button",
            { name },
          ),
        );
      const reasons = [
        "정답을 나중에 여는 과제는 모든 문항을 다시 냅니다. 틀린 문항만 내면 정오가 먼저 드러납니다.",
        "해설을 본 뒤 재응시는 정답을 «제출 직후»에 열 때만 쓸 수 있습니다.",
      ];
      expect(side).toHaveTextContent("틀린 문항만 다시");
      for (const reason of reasons)
        expect(screen.queryByText(reason)).toBeNull();

      choose(label);
      for (const item of [wrongOnly, review]) {
        expect(item).toBeDisabled();
        expect(item).not.toBeChecked();
      }
      for (const reason of reasons)
        expect(screen.getByText(reason)).toBeVisible();
      expect(side).toHaveTextContent("모든 문항을 다시");
      expect(side).not.toHaveTextContent("틀린 문항만 다시");

      choose("제출 직후");
      for (const item of [wrongOnly, review]) {
        expect(item).toBeEnabled();
        expect(item).toBeChecked();
      }
      expect(side).toHaveTextContent("틀린 문항만 다시");

      choose(label);
      click("과제 내기");
      await screen.findByText(/^과제를 냈습니다\./);
      expect(w.sent("POST", "/tasks")[0]!.body).toMatchObject({
        rules: { release, retryWrongOnly: false, reviewBeforeRetry: false },
      });
    },
  );

  it("문항 순서 섞기를 켜 낸다 — 요약과 과제 한 벌에 적힌다", async () => {
    await openForm();
    await pickSets("개구리 지문 1");
    pickClass("중2 B");
    const side = screen.getByRole("region", { name: "이렇게 나갑니다" });
    const shuffle = screen.getByRole("switch", {
      name: "문항 순서 섞기 · 묶음 안에서만 섞습니다",
    });
    expect(shuffle).not.toBeChecked();
    expect(side).not.toHaveTextContent("문항 순서 섞기");
    fireEvent.click(shuffle);
    expect(shuffle).toBeChecked();
    expect(side).toHaveTextContent("문항 순서 섞기");
    click("과제 내기");
    await screen.findByText(/^과제를 냈습니다\./);
    expect(w.sent("POST", "/tasks")[0]!.body).toMatchObject({
      rules: { answerOnly: false, shuffle: true },
    });
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
    expect(
      await screen.findByRole("list", { name: "과제 규칙" }),
    ).toHaveTextContent("문항 순서 섞기");
  });

  it("답만 넣기를 켜면 섞기가 꺼지고 고를 수 없으며 까닭을 적는다 — 끄면 고른 것이 되살아난다", async () => {
    await openForm();
    await pickSets("개구리 지문 1");
    pickClass("중2 B");
    const side = screen.getByRole("region", { name: "이렇게 나갑니다" });
    const shuffle = screen.getByRole("switch", { name: /문항 순서 섞기/ });
    const answerOnly = screen.getByRole("switch", {
      name: /종이로 풀고 답만/,
    });
    const reason =
      "종이로 풀고 답만 넣는 과제는 종이의 문항 차례를 따르므로 섞을 수 없습니다.";
    fireEvent.click(shuffle);
    expect(screen.queryByText(reason)).toBeNull();
    fireEvent.click(answerOnly);
    expect(shuffle).toBeDisabled();
    expect(shuffle).not.toBeChecked();
    expect(screen.getByText(reason)).toBeVisible();
    expect(side).not.toHaveTextContent("문항 순서 섞기");
    fireEvent.click(answerOnly);
    expect(shuffle).toBeEnabled();
    expect(shuffle).toBeChecked();
    fireEvent.click(answerOnly);
    click("과제 내기");
    await screen.findByText(/^과제를 냈습니다\./);
    expect(w.sent("POST", "/tasks")[0]!.body).toMatchObject({
      rules: { answerOnly: true, shuffle: false },
    });
  });

  it("마감이 없으면 «마감 뒤» 공개로 낼 수 없다 · 마감이 시작보다 앞서면 낼 수 없다", async () => {
    await openForm();
    await pickSets("개구리 지문 1");
    pickClass("중2 B");
    fireEvent.change(screen.getByLabelText("마감 날"), {
      target: { value: "2026-12-01" },
    });
    expect(screen.getByText("마감이 시작보다 앞섭니다.")).toBeVisible();
    expect(button("과제 내기")).toBeDisabled();
    // 기간의 상한은 366일 — 계약이 거절하는 것을 내기 전에 알린다
    fireEvent.change(screen.getByLabelText("마감 날"), {
      target: { value: "2027-12-25" },
    });
    expect(
      screen.getByText("시작부터 마감까지는 366일을 넘을 수 없습니다."),
    ).toBeVisible();
    expect(button("과제 내기")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("마감 날"), {
      target: { value: "2027-12-24" },
    });
    expect(button("과제 내기")).toBeEnabled();
    fireEvent.click(
      within(screen.getByRole("group", { name: "마감" })).getByRole("button", {
        name: "없음",
      }),
    );
    expect(button("과제 내기")).toBeEnabled();
    fireEvent.click(
      within(screen.getByRole("group", { name: "정답 공개" })).getByRole(
        "button",
        { name: "마감 뒤" },
      ),
    );
    expect(
      screen.getByText(/마감이 없으면 정답이 열리지 않습니다/),
    ).toBeVisible();
    expect(button("과제 내기")).toBeDisabled();
  });

  it("낼 수 없는 세트면 어느 세트 몇 번의 무엇인지 적고, 고른 것은 남는다", async () => {
    await openForm();
    await pickSets("개구리 지문 1", "고칠 것이 있는 지문");
    pickClass("중2 A");
    click("과제 내기");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("과제로 낼 수 없는 문항이 있습니다.");
    expect(alert).toHaveTextContent(
      "고칠 것이 있는 지문 · 2번 — 정답 번호가 보기 밖입니다.",
    );
    expect(screen.getByRole("list", { name: "고른 세트" })).toHaveTextContent(
      "개구리 지문 1",
    );
  });

  it("응답을 잃은 뒤 다시 내면 같은 열쇠라 과제가 하나다", async () => {
    await openForm();
    await pickSets("개구리 지문 1");
    pickClass("중2 A");
    // 첫 요청은 서버에 들어갔는데 응답만 잃었다
    w.interceptNext((call) => {
      if (call.method !== "POST") return null;
      void w.service.createTask(w.access, call.body);
      return new Response("", { status: 502 });
    });
    click("과제 내기");
    await screen.findByRole("alert");
    click("과제 내기");
    expect(await screen.findByText(/^이미 낸 과제입니다\./)).toBeVisible();
    const posts = w.sent("POST", "/tasks");
    expect(posts).toHaveLength(2);
    expect((posts[0]!.body as { requestId: string }).requestId).toBe(
      (posts[1]!.body as { requestId: string }).requestId,
    );
    expect(await w.service.listTasks(w.access)).toHaveLength(1);
  });

  it("앞 요청이 다른 내용으로 들어갔으면 알리고, 다음 누름은 새 과제로 낸다", async () => {
    await openForm();
    await pickSets("개구리 지문 1");
    pickClass("중2 A");
    w.interceptNext((call) => {
      if (call.method !== "POST") return null;
      void w.service.createTask(w.access, call.body);
      return new Response("", { status: 502 });
    });
    click("과제 내기");
    await screen.findByRole("alert");
    fireEvent.change(screen.getByLabelText("제목"), {
      target: { value: "다시 낸 과제" },
    });
    click("과제 내기");
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "같은 요청으로 다른 내용의 과제가 이미 만들어졌습니다.",
      ),
    );
    click("이 설정으로 새로 내기");
    await screen.findByText(/^과제를 냈습니다\./);
    expect(
      (await w.service.listTasks(w.access)).map((task) => task.title).sort(),
    ).toEqual(["개구리 지문 1", "다시 낸 과제"]);
  });
});

describe("과제 한 벌", () => {
  /** 그 학생 줄의 칸들 — 학생 · 1차 · 최고 · 최근 · 응시 · 상태 */
  const cellsOf = (name: string) =>
    within(rowOf(name))
      .getAllByRole("cell")
      .slice(0, 6)
      .map((cell) => cell.textContent);

  it("반으로 묶어 1차 · 최고 · 최근 점수와 응시 횟수 · 상태를 보이고, 위에 요약 한 줄", async () => {
    const task = await w.give({
      studentIds: [PARK],
      rules: { ...ENGLISH_READING_DEFAULT_RULES, reviewBeforeRetry: false },
    });
    await w.solve(task.id, KIM, { 1: "1", 2: "2", 4: "They protect it." });
    await w.solve(task.id, KIM, { 1: "4", 3: "find" });
    await w.solve(task.id, LEE, { 1: "4" });
    await w.service.start({ studentId: LEE }, task.id, { attempt: 2 });
    open();
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));

    const table = await screen.findByRole("table", { name: "반별 결과" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((head) => head.textContent),
    ).toEqual([
      "학생",
      "1차 점수",
      "최고 점수",
      "최근 점수",
      "응시 횟수",
      "상태",
      "답 보기",
    ]);
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((head) => head.textContent),
    ).toEqual(["중2 A 2명", "개별 배정 1명"]);
    expect(cellsOf("김하나")).toEqual([
      "김하나",
      "25점 잠정",
      "50점 잠정",
      "50점 잠정",
      "2번",
      "판정 대기 1",
    ]);
    expect(cellsOf("이둘")).toEqual([
      "이둘",
      "25점",
      "25점",
      "25점",
      "2번",
      "다시 푸는 중",
    ]);
    expect(cellsOf("박셋")).toEqual(["박셋", "—", "—", "—", "0번", "미제출"]);
    expect(
      screen.getByText("제출 2 / 3명 · 평균 38점(잠정 포함) · 판정 대기 1"),
    ).toBeVisible();
    // 줄은 누르는 것이 아니다 — 누르는 것은 «답 보기»뿐이다(D-30)
    expect(within(table).getAllByRole("button")).toHaveLength(3);
  });

  it("반별 결과 A4 — 보고 있는 과제의 지면을 열고, 닫으면 단추로 돌아온다. 취소한 과제에도 있다", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const task = await w.give({ studentIds: [PARK] });
    await w.solve(task.id, KIM, { 1: "4" });
    await w.service.cancelTask(w.access, task.id);
    open();
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
    const opener = await screen.findByRole("button", {
      name: "반별 결과 A4",
    });
    fireEvent.click(opener);

    const dialog = await screen.findByRole("dialog", { name: "반별 결과 A4" });
    const sheets = within(dialog).getAllByRole("article");
    expect(sheets.map((sheet) => sheet.getAttribute("aria-label"))).toEqual([
      "중2 A 반별 결과 1 / 2",
      "개별 배정 반별 결과 2 / 2",
    ]);
    expect(sheets[0]).toHaveTextContent("개구리 과제");
    expect(sheets[0]).toHaveTextContent("김하나");
    expect(sheets[0]).toHaveTextContent(TODAY);
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(opener).toHaveFocus();
    expect(print).not.toHaveBeenCalled();
  });

  it("기간 · 규칙 요약과, 처음 푸는 학생 · 뺀 학생", async () => {
    const task = await w.give({ studentIds: [PARK] });
    await w.service.start({ studentId: LEE }, task.id, { attempt: 1 });
    await w.service.revokeTarget(w.access, task.id, PARK);
    w.readable.delete(PARK);
    open();
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));

    expect(
      await screen.findByRole("heading", { name: "개구리 과제" }),
    ).toBeVisible();
    const info = screen.getByRole("list", { name: "과제 규칙" });
    for (const text of [
      "26.12.23 ~ 26.12.30",
      "목표 70점",
      "3번까지",
      "틀린 문항만 다시",
      "해설을 본 뒤 재응시",
      "정답은 제출 직후",
    ])
      expect(info).toHaveTextContent(text);
    expect(cellsOf("이둘").at(-1)).toBe("푸는 중");
    expect(cellsOf("이름을 읽을 수 없음").at(-1)).toBe("대상에서 뺌");
    // 뺀 학생은 받는 학생으로 세지 않는다 — 반 머리도 요약과 같은 셈이다
    expect(
      screen.getAllByRole("rowheader").map((head) => head.textContent),
    ).toEqual(["중2 A 2명", "개별 배정 0명 · 뺀 학생 1명"]);
    expect(
      screen.getByText("제출 0 / 2명 · 평균 — · 판정 대기 0"),
    ).toBeVisible();
    // 제출 직후에 여는 과제에는 «정답 열기»가 없다
    expect(
      screen.queryByRole("button", { name: /정답 · 해설 열기/ }),
    ).toBeNull();
  });

  it("정답 · 해설을 연다 — «선생님이 열 때»이고 아직 안 열었을 때만", async () => {
    await w.give({
      rules: {
        ...ENGLISH_READING_DEFAULT_RULES,
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      },
    });
    open();
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
    fireEvent.click(
      await screen.findByRole("button", { name: "정답 · 해설 열기" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "정답과 해설을 열었습니다.",
    );
    expect(
      screen.queryByRole("button", { name: "정답 · 해설 열기" }),
    ).toBeNull();
    expect(screen.getByText("정답 열림")).toBeVisible();
    click("지문 과제");
    await waitFor(() =>
      expect(rowOf("개구리 과제")).toHaveTextContent("정답 열림"),
    );
  });

  it("그사이 취소한 과제의 정답은 열리지 않는다 — 까닭을 보이고 지금 상태로 다시 읽는다", async () => {
    const task = await w.give({
      rules: {
        ...ENGLISH_READING_DEFAULT_RULES,
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      },
    });
    open();
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
    await screen.findByRole("button", { name: "정답 · 해설 열기" });
    await w.service.cancelTask(w.access, task.id);
    click("정답 · 해설 열기");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "취소한 과제입니다.",
    );
    expect(await screen.findByText("취소됨")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "정답 · 해설 열기" }),
    ).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("취소한 과제입니다.");
  });

  it("과제 취소는 한 번 되묻는다", async () => {
    const task = await w.give();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    open();
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
    fireEvent.click(await screen.findByRole("button", { name: "과제 취소" }));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(w.sent("POST", "/cancel")).toHaveLength(0);
    confirm.mockReturnValue(true);
    click("과제 취소");
    expect(await screen.findByText("취소됨")).toBeVisible();
    expect(screen.queryByRole("button", { name: "과제 취소" })).toBeNull();
    expect(
      (await w.service.task(w.access, task.id)).cancelledAt,
    ).not.toBeNull();
  });
});
