/**
 * 지문 과제 — 교사 화면의 «한 학생의 답과 판정». 실제 라우터 · 서비스(PGlite)에 이어 돌린다(`readingTeacherWorld`).
 *
 * 세트의 문항: 1 어법(정답 4) · 2 주제(정답 2) · 3 영영풀이(discovered / discover) · 4 서술형(판정 대기).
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

import { createHttpReadingTaskSource } from "@/components/english/reading-task/httpSource";
import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";

import { readingSourceSet } from "../helpers/englishReadingFixture";
import {
  KIM,
  LEE,
  readingTeacherWorld,
  type ReadingTeacherWorld,
} from "../helpers/readingTeacherWorld";
import { installDialogShim } from "./EnglishStudio.harness";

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

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

/** 목록 → 과제 → 학생까지 눌러 들어간다 */
async function openStudent(name: string) {
  render(
    <ReadingTaskTeacher
      source={{ ...createHttpReadingTaskSource(), today: () => "2026-12-23" }}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
  fireEvent.click(
    await screen.findByRole("button", { name: `${name} 답 보기` }),
  );
  await screen.findByRole("heading", { name });
  await screen.findAllByRole("table");
}
/** 세트 표에서 그 번호의 줄 */
const line = (number: number, set = "개구리 지문 1") =>
  within(screen.getByRole("table", { name: set }))
    .getAllByRole("row")
    .find(
      (row) =>
        within(row).queryAllByRole("cell")[0]?.textContent === `${number}`,
    )!;
const pick = (number: number, verdict: "정답" | "오답") =>
  fireEvent.click(within(line(number)).getByRole("button", { name: verdict }));

describe("한 학생의 답과 판정", () => {
  it("문항마다 유형 · 학생 답 · 정답 · 판정과 누가 판정했나 — 세트 제목으로 가른다", async () => {
    const task = await w.give({
      setIds: [readingSourceSet(1).id, readingSourceSet(2).id],
    });
    await w.solve(task.id, KIM, { 1: "4", 2: "1", 4: "They protect it." });
    await openStudent("김하나");
    expect(line(1)).toHaveTextContent("어법");
    const cells = (number: number) =>
      within(line(number))
        .getAllByRole("cell")
        .map((cell) => cell.textContent);
    expect(cells(1).slice(0, 5)).toEqual(["1", "어법", "④", "④", "정답기계"]);
    expect(cells(2).slice(0, 5)).toEqual(["2", "주제", "①", "②", "오답기계"]);
    expect(cells(3).slice(0, 5)).toEqual([
      "3",
      "영영풀이",
      "답 없음",
      "discovered / discover",
      "오답기계",
    ]);
    expect(cells(4).slice(0, 5)).toEqual([
      "4",
      "서술형",
      "They protect it.",
      "They want to protect the frog's home.",
      "확인 중",
    ]);
    expect(line(4, "개구리 지문 2")).toBeTruthy();
  });

  it("고른 판정을 한 번에 저장하고, 과제 한 벌의 점수도 따라간다", async () => {
    const task = await w.give();
    await w.solve(task.id, KIM, { 1: "4", 2: "2", 3: "find", 4: "They do." });
    await openStudent("김하나");
    expect(button("판정 저장")).toBeDisabled();
    pick(4, "정답");
    pick(3, "정답");
    pick(1, "오답");
    pick(1, "오답"); // 한 번 더 누르면 고른 것을 물린다
    click("판정 저장");
    // 알림은 글로 찾는다 — «더 열 횟수»의 `<output>` 도 status 역할이다
    expect(await screen.findByText("판정 2개를 저장했습니다.")).toBeVisible();
    expect(w.sent("POST", "/verdicts")[0]!.body).toMatchObject({
      verdicts: { s1q3: "correct", s1q4: "correct" },
    });
    expect(line(4)).toHaveTextContent("정답선생님");
    expect(line(1)).toHaveTextContent("정답기계");
    expect(button("판정 저장")).toBeDisabled();
    click("개구리 과제");
    const kim = (await screen.findByText("김하나")).closest("tr")!;
    expect(
      within(kim)
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
        .slice(1, 6),
    ).toEqual(["100점", "100점", "100점", "1번", "목표 도달"]);
  });

  it("푸는 도중에 나간 기록을 응시 아래에 접어 둔다 — 나간 적이 없으면 없다", async () => {
    const task = await w.give();
    const session = { studentId: KIM };
    await w.service.start(session, task.id, { attempt: 1 });
    await w.service.presence(session, task.id, { attempt: 1, event: "exit" });
    await w.solve(task.id, KIM, { 1: "4", 2: "2" });
    await w.solve(task.id, LEE, { 1: "4", 2: "2" });
    await openStudent("김하나");
    const title = screen.getByText(/^푸는 도중에 나감 1번/);
    expect(title.closest("details")).not.toHaveAttribute("open");
    expect(title.closest("details")).toHaveTextContent(
      /1차 · 26\.12\.23 10:00 · 나가기 누름/,
    );
    cleanup();
    await openStudent("이둘");
    expect(screen.queryByText(/푸는 도중에 나감/)).toBeNull();
  });

  it("학생 화면의 번호가 세트의 번호와 다르면 같이 적는다", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const task = await w.give({
      rules: { ...ENGLISH_READING_DEFAULT_RULES, shuffle: true },
    });
    await w.solve(task.id, KIM, { 1: "4", 2: "2", 3: "discover" });
    await openStudent("김하나");
    // 어법은 첫 묶음에 혼자라 섞여도 1번이다. 둘째 묶음은 3 · 4 · 2 차례로 섞였다
    expect(line(1)).not.toHaveTextContent("학생 화면");
    expect(line(2)).toHaveTextContent("학생 화면 4번");
    expect(line(3)).toHaveTextContent("학생 화면 2번");
    expect(line(4)).toHaveTextContent("학생 화면 3번");
  });

  it("학생이 해설만 열어 봐도 409 다 — 답과 판정이 그대로면 고른 것이 남아 바로 다시 저장한다", async () => {
    const task = await w.give();
    await w.solve(task.id, KIM, { 1: "4", 2: "2", 4: "They do." });
    await openStudent("김하나");
    pick(4, "정답");
    await w.service.review({ studentId: KIM }, task.id, { attempt: 1 });
    click("판정 저장");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "그사이 기록이 바뀌어 다시 읽었습니다.",
    );
    expect(line(4)).toHaveTextContent("확인 중");
    click("판정 저장");
    await screen.findByText("판정 1개를 저장했습니다.");
    expect(line(4)).toHaveTextContent("정답선생님");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("그사이 판정이 바뀌었으면(409) 다시 읽고 알린다 — 바뀐 문항에 고른 것은 비운다", async () => {
    const task = await w.give();
    await w.solve(task.id, KIM, { 1: "4", 2: "2", 4: "They do." });
    await openStudent("김하나");
    pick(4, "정답");
    // 다른 화면에서 먼저 판정했다
    const record = await w.service.studentRecord(w.access, task.id, KIM);
    await w.service.judge(w.access, task.id, KIM, {
      attempt: record.attempt,
      revision: record.revision,
      verdicts: { s1q4: "wrong" },
    });
    click("판정 저장");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "그사이 기록이 바뀌어 다시 읽었습니다.",
    );
    expect(line(4)).toHaveTextContent("오답선생님");
    expect(button("판정 저장")).toBeDisabled();
    // 다시 읽은 판으로는 저장된다
    pick(4, "정답");
    click("판정 저장");
    await screen.findByText("판정 1개를 저장했습니다.");
    expect(line(4)).toHaveTextContent("정답선생님");
  });

  describe("고른 판정은 보고 고른 답에만 적힌다", () => {
    const CLEARED = "답이나 판정이 바뀐 문항 1개는 고른 판정을 비웠습니다.";
    /** 1번 · 4번에 판정을 골라 둔 사이, 학생이 틀린 문항(1 · 3번)을 다시 풀어 2차를 냈다 */
    async function pickThenResubmit() {
      const task = await w.give({
        rules: { ...ENGLISH_READING_DEFAULT_RULES, reviewBeforeRetry: false },
      });
      await w.solve(task.id, KIM, { 1: "1", 2: "2", 4: "They do." });
      await openStudent("김하나");
      pick(1, "정답");
      pick(4, "정답");
      await w.solve(task.id, KIM, { 1: "2", 3: "find" });
      return task;
    }

    it.each([
      ["응시 횟수 더 열기", "응시 횟수를 1번 더 열었습니다."],
      ["대상에서 빼기", "과제 대상에서 뺐습니다."],
    ])(
      "«%s»로 새 답이 들어오면 그 문항에 고른 것은 비우고 알린다 — 그대로인 문항의 것은 남아 저장된다",
      async (name, done) => {
        vi.spyOn(window, "confirm").mockReturnValue(true);
        const task = await pickThenResubmit();
        click(name);
        expect(await screen.findByText(done)).toBeVisible();
        // 1번의 답은 2차의 ②다 — 1차의 ①을 보고 고른 «정답»이 여기 붙으면 안 된다
        expect(line(1)).toHaveTextContent("②");
        expect(
          within(line(1)).getByRole("button", { name: "정답" }),
        ).toHaveAttribute("aria-pressed", "false");
        expect(
          within(line(4)).getByRole("button", { name: "정답" }),
        ).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByText(new RegExp(CLEARED))).toBeVisible();
        expect(screen.getByText("고른 판정 1개")).toBeVisible();

        click("판정 저장");
        await screen.findByText("판정 1개를 저장했습니다.");
        expect(w.sent("POST", "/verdicts").at(-1)!.body).toMatchObject({
          attempt: 2,
          verdicts: { s1q4: "correct" },
        });
        // 방금 저장해 판정이 바뀐 문항을 «비웠다»고 하지도 않는다
        expect(screen.queryByText(/고른 판정을 비웠습니다/)).toBeNull();
        const { questions } = await w.service.studentRecord(
          w.access,
          task.id,
          KIM,
        );
        expect(questions[0]).toMatchObject({ verdict: "wrong", by: "machine" });
      },
    );

    it("저장이 409 로 거절돼 다시 읽어도 같다 — 새 답을 보고 다시 고르면 알림이 걷힌다", async () => {
      await pickThenResubmit();
      click("판정 저장");
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "그사이 기록이 바뀌어 다시 읽었습니다.",
      );
      expect(line(1)).toHaveTextContent("②");
      expect(screen.getByText(new RegExp(CLEARED))).toBeVisible();
      // 앞서 고른 것과 같은 단추를 눌러도 «물리기»가 아니라 새로 고르기다
      pick(1, "정답");
      expect(
        within(line(1)).getByRole("button", { name: "정답" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByText("고른 판정 2개")).toBeVisible();
      expect(screen.queryByText(new RegExp(CLEARED))).toBeNull();
    });
  });

  describe("응시 횟수 더 열기의 거절", () => {
    it("다른 화면에서 먼저 열었으면 지금 횟수를 보이고, 다시 누르면 그 위에 더한다", async () => {
      const task = await w.give();
      await openStudent("이둘");
      expect(screen.getByText(/모두 3번까지/)).toBeVisible();
      await w.service.grantAttempts(w.access, task.id, LEE, {
        from: 0,
        count: 2,
      });
      click("응시 횟수 더 열기");
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(
        "그사이 응시 횟수가 바뀌었습니다. 지금은 모두 5번까지입니다. 더 열려면 다시 눌러 주세요.",
      );
      expect(alert).not.toHaveTextContent("판정");
      expect(screen.getByText(/· 모두 5번까지/)).toBeVisible();
      click("응시 횟수 더 열기");
      await screen.findByText("응시 횟수를 1번 더 열었습니다.");
      expect(w.sent("POST", "/attempts").map((call) => call.body)).toEqual([
        { from: 0, count: 1 },
        { from: 2, count: 1 },
      ]);
      expect(screen.getByText(/· 모두 6번까지/)).toBeVisible();
      expect(screen.queryByRole("alert")).toBeNull();
    });

    it("한 학생에게 모두 20번까지 — 남은 만큼만 고를 수 있고, 다 열면 단추 대신 까닭이 선다", async () => {
      const task = await w.give();
      for (let from = 0; from < 15; from += 5)
        await w.service.grantAttempts(w.access, task.id, LEE, {
          from,
          count: 5,
        });
      await w.service.grantAttempts(w.access, task.id, LEE, {
        from: 15,
        count: 3,
      });
      await openStudent("이둘");
      click("더 열 횟수 늘리기");
      expect(
        screen.getByRole("button", { name: "더 열 횟수 늘리기" }),
      ).toBeDisabled();
      click("응시 횟수 더 열기");
      await screen.findByText("응시 횟수를 2번 더 열었습니다.");
      expect(screen.getByText(/· 모두 23번까지/)).toBeVisible();
      expect(
        screen.queryByRole("button", { name: "응시 횟수 더 열기" }),
      ).toBeNull();
      expect(
        screen.getByText("응시 횟수를 더 열 수 있는 만큼 모두 열었습니다."),
      ).toBeVisible();
      expect(
        screen.getByRole("button", { name: "대상에서 빼기" }),
      ).toBeEnabled();
    });

    it("그사이 취소한 과제 · 뺀 학생 — 서버의 까닭을 그대로 보이고, 더는 누를 수 없다", async () => {
      const task = await w.give();
      await openStudent("이둘");
      await w.service.revokeTarget(w.access, task.id, LEE);
      click("응시 횟수 더 열기");
      expect(await screen.findByRole("alert")).toHaveTextContent(
        /^과제 대상에서 뺀 학생입니다\.$/,
      );
      expect(screen.getByText("뺌")).toBeVisible();
      expect(
        screen.queryByRole("button", { name: "응시 횟수 더 열기" }),
      ).toBeNull();

      cleanup();
      await openStudent("김하나");
      await w.service.cancelTask(w.access, task.id);
      click("응시 횟수 더 열기");
      expect(await screen.findByRole("alert")).toHaveTextContent(
        /^취소한 과제입니다\.$/,
      );
      expect(
        screen.queryByRole("button", { name: "응시 횟수 더 열기" }),
      ).toBeNull();
    });
  });

  it("늦은 판정으로 마지막 응시에 빠진 오답 — 횟수를 더 열면 다시 풀 수 있다고 알리고, 실제로 다시 나온다", async () => {
    const task = await w.give({
      rules: {
        ...ENGLISH_READING_DEFAULT_RULES,
        maxAttempts: 2,
        reviewBeforeRetry: false,
      },
    });
    const NOTE =
      "마지막 응시에 나오지 않은 오답이 1개 있습니다. 응시 횟수를 더 열면 다시 풀 수 있습니다.";
    await w.solve(task.id, KIM, { 1: "1", 2: "2", 4: "They do." });
    // 4번은 판정 대기라 2차에 나오지 않는다
    await w.solve(task.id, KIM, { 1: "2", 3: "find" });
    await openStudent("김하나");
    expect(screen.queryByText(NOTE)).toBeNull();
    pick(4, "오답");
    click("판정 저장");
    await screen.findByText("판정 1개를 저장했습니다.");
    expect(screen.getByText(NOTE)).toBeVisible();
    click("응시 횟수 더 열기");
    await screen.findByText("응시 횟수를 1번 더 열었습니다.");
    expect(screen.queryByText(NOTE)).toBeNull();
    const session = { studentId: KIM };
    await w.service.start(session, task.id, { attempt: 3 });
    const { questions } = await w.service.studentRecord(w.access, task.id, KIM);
    expect(questions[3]).toMatchObject({ id: "s1q4", solvingIn: 3 });
  });

  it("학생이 다시 푸는 중인 문항 — 보이는 답은 제출한 답이고, 판정할 수 있다", async () => {
    const task = await w.give({
      rules: { ...ENGLISH_READING_DEFAULT_RULES, reviewBeforeRetry: false },
    });
    await w.solve(task.id, KIM, { 1: "1", 2: "2", 4: "They do." });
    // 틀린 1번 · 3번만 다시 푸는 중, 4번은 1차의 답으로 판정을 기다린다
    const session = { studentId: KIM };
    const view = await w.service.start(session, task.id, { attempt: 2 });
    await w.service.save(session, task.id, {
      attempt: view.attempt!.ordinal,
      revision: view.attempt!.revision,
      answers: { s1q1: "4" },
      advance: false,
    });
    await openStudent("김하나");
    expect(line(1)).toHaveTextContent("2차 푸는 중");
    // 1차에 낸 답(①)이 보인다 — 2차에 저장만 한 답(④)은 서버가 주지 않는다
    expect(line(1)).toHaveTextContent("①");
    expect(line(1)).not.toHaveTextContent("④④");
    expect(line(1)).toHaveTextContent("오답");
    expect(within(line(1)).getByRole("button", { name: "정답" })).toBeEnabled();
    expect(within(line(4)).getByRole("button", { name: "정답" })).toBeEnabled();
  });

  it("아직 제출하지 않은 학생 — 판정할 것이 없고, 횟수 더 열기와 빼기는 된다", async () => {
    const task = await w.give();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await openStudent("이둘");
    expect(screen.getByText(/아직 제출한 답이 없습니다/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "판정 저장" })).toBeNull();

    click("더 열 횟수 늘리기");
    click("응시 횟수 더 열기");
    expect(
      await screen.findByText("응시 횟수를 2번 더 열었습니다."),
    ).toBeVisible();
    expect(w.sent("POST", "/attempts")[0]!.body).toEqual({
      from: 0,
      count: 2,
    });
    expect(screen.getByText(/모두 5번까지/)).toBeVisible();

    click("대상에서 빼기");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(w.sent("POST", "/revoke")).toHaveLength(0);
    confirm.mockReturnValue(true);
    click("대상에서 빼기");
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "대상에서 빼기" }),
      ).toBeNull(),
    );
    expect(screen.getByText("뺌")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "응시 횟수 더 열기" }),
    ).toBeNull();
    const detail = await w.service.task(w.access, task.id);
    expect(
      detail.targets.find((target) => target.studentId === LEE)!.revokedAt,
    ).not.toBeNull();
  });
});
