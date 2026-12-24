/**
 * 은행 지문으로 낸 과제 — 학생 풀이 화면과 주간 오답. 은행 지문끼리는 앞뒤로 오가고, 글의 밑줄 · 번호 · 도표가 화면에 선다.
 * 원천은 서버 없는 것(서비스와 같은 순수 함수)이고 글은 은행의 표본이다.
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { pickDevUnit } from "@/app/dev/english-reading/bankUnits";
import { ReadingTaskApp } from "@/components/learn/english-reading/ReadingTaskApp";
import { ReadingWeekly } from "@/components/learn/english-reading/ReadingWeekly";
import type { ReadingSource } from "@/components/learn/english-reading/source";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import {
  freezeReadingTask,
  type ReadingSourceSet,
} from "@/lib/english/reading/freeze";
import { gradeReadingAttempt } from "@/lib/english/reading/grade";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";
import {
  weeklyWrongStudentView,
  weeklyWrongWeeks,
} from "@/lib/english/reading/weekly/weeklyWrong";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";

const TASK = uuid(1);
const NOW = new Date("2026-12-25T01:00:00.000Z");
/** 도표(한 문항) · 어법과 어형 바꾸기(한 지문) · 요지(한 문항) */
const UNITS = [
  pickDevUnit("고1-5-15"),
  pickDevUnit("고1-5-37", [2, 6]),
  pickDevUnit("고1-5-07"),
];

function snapshotOf(sets: ReadingSourceSet[] = []) {
  const frozen = freezeReadingTask(sets, ENGLISH_READING_DEFAULT_RULES, UNITS);
  if (!frozen.ok) throw new Error(frozen.message);
  return frozen.snapshot;
}
const sourceOf = (sets?: ReadingSourceSet[]) =>
  createLocalReadingSource({
    tasks: [
      {
        id: TASK,
        title: "지문 문항 4개",
        startDate: "2026-12-25",
        dueDate: null,
        snapshot: snapshotOf(sets),
        rules: ENGLISH_READING_DEFAULT_RULES,
      },
    ],
    now: () => NOW,
  });
const open = (from: ReadingSource) =>
  render(<ReadingTaskApp taskId={TASK} source={from} listHref="/list" />);
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const group = (name: RegExp) => screen.getByRole("group", { name });
const passage = () => screen.getByRole("region", { name: "지문" });
const choose = (card: HTMLElement, mark: string) =>
  fireEvent.click(
    within(card).getByRole("radio", { name: new RegExp(`^${mark}`) }),
  );
const start = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  await screen.findByRole("region", { name: "지문" });
};

describe("은행 지문의 과제 — 푸는 화면", () => {
  it("시작 전에는 오가며 푼다고 알리고, 묶음이 잠긴다고 하지 않는다", async () => {
    open(sourceOf());
    expect(
      await screen.findByText(/지문을 오가며 풀고, 제출하기 전까지/),
    ).toBeVisible();
    expect(screen.queryByText(/앞 묶음은 고칠 수 없습니다/)).toBeNull();
  });

  it("한 번에 한 지문만 보이고, 앞뒤로 오가도 답이 남는다", async () => {
    open(sourceOf());
    await start();
    expect(screen.getByText("묶음 1 / 3")).toBeVisible();
    expect(screen.queryByRole("group", { name: /^2번/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "제출" })).toBeNull();
    choose(group(/^1번/), "③");
    click("다음 지문");
    // 넘어가도 잠기지 않으므로 다시 묻지 않는다
    expect(screen.getByText("묶음 2 / 3")).toBeVisible();
    expect(group(/^2번 어법/)).toBeVisible();
    expect(group(/^3번 어형 바꾸기/)).toBeVisible();
    fireEvent.change(within(group(/^3번/)).getByRole("textbox"), {
      target: { value: "finished, working, to share" },
    });
    click("이전 지문");
    expect(
      within(group(/^1번/)).getByRole("radio", { name: /^③/ }),
    ).toBeChecked();
    // 번호로 바로 간다
    click("4번 지문 · 안 푼 문항 있음");
    expect(group(/^4번 요지/)).toBeVisible();
    click("2 ~ 3번 지문 · 안 푼 문항 있음");
    expect(within(group(/^3번/)).getByRole("textbox")).toHaveValue(
      "finished, working, to share",
    );
    expect(
      screen.getByRole("button", { name: "1번 지문" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("마지막 지문에서 제출한다 — 다른 지문의 안 푼 문항까지 번호로 알린다", async () => {
    const from = sourceOf();
    open(from);
    await start();
    choose(group(/^1번/), "③");
    click("다음 지문");
    click("다음 지문");
    click("제출");
    expect(screen.getByText(/안 푼 문항 3개\(2번 · 3번 · 4번\)/)).toBeVisible();
    click("그대로 제출");
    await screen.findByRole("button", { name: "해설 보기" });
    const { attempt } = await from.view(TASK);
    expect(attempt).toMatchObject({ status: "submitted", total: 4 });
  });

  it("글의 밑줄은 밑줄로, 도표는 그림으로 선다 — 꺾쇠가 글자로 보이지 않는다", async () => {
    open(sourceOf());
    await start();
    const chart = within(passage()).getByRole("img", { name: "도표" });
    expect(chart.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
    click("다음 지문");
    expect(within(passage()).queryByRole("img")).toBeNull();
    // 어법 다섯 자리와 어형 바꾸기 세 자리
    expect(passage().querySelectorAll("u")).toHaveLength(8);
    expect(document.body.textContent).not.toMatch(/<\/?u>/);
    // 폰의 «지문 보기»도 같은 글이다
    click("지문 보기");
    expect(
      document
        .querySelector('dialog[aria-label="지문"]')!
        .querySelectorAll("u"),
    ).toHaveLength(8);
  });

  it("은행이 붙인 제목은 학생에게 보이지 않는다", async () => {
    open(sourceOf());
    await start();
    for (const { unit } of UNITS)
      expect(document.body.textContent).not.toContain(unit.title);
  });

  it("다시 들어오면 아직 안 푼 첫 지문에서 잇는다", async () => {
    const from = sourceOf();
    const view = await from.start(TASK, { attempt: 1 });
    await from.save(TASK, {
      attempt: 1,
      revision: view.attempt!.revision,
      answers: { s1q1: "3", s2q1: "1", s2q2: "finished" },
      advance: false,
    });
    open(from);
    expect(await screen.findByText("묶음 3 / 3")).toBeVisible();
    expect(group(/^4번/)).toBeVisible();
  });

  it("세트와 함께 낸 과제 — 세트의 묶음은 잠기고, 은행 지문에 닿으면 오간다", async () => {
    open(sourceOf([readingSourceSet(1)]));
    expect(await screen.findByText(/앞 묶음은 고칠 수 없습니다/)).toBeVisible();
    expect(screen.getByText(/은행 지문은 서로 오가며 풉니다/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "시작" }));
    await screen.findByRole("group", { name: /^1번/ });
    expect(screen.getByText("묶음 1 / 5")).toBeVisible();
    for (const next of [/^2번/, /^5번/]) {
      click("다음 묶음");
      click("넘어가기");
      await screen.findByRole("group", { name: next });
    }
    expect(screen.getByText("묶음 3 / 5")).toBeVisible();
    expect(screen.getByRole("button", { name: "이전 지문" })).toBeDisabled();
    click("다음 지문");
    expect(screen.getByText("묶음 4 / 5")).toBeVisible();
  });

  it("해설에서는 문항마다 제 지문 옆에 선다", async () => {
    open(sourceOf());
    await start();
    click("다음 지문");
    click("다음 지문");
    click("제출");
    click("그대로 제출");
    fireEvent.click(await screen.findByRole("button", { name: "해설 보기" }));
    await waitFor(() =>
      expect(screen.getAllByRole("region", { name: "지문" })).toHaveLength(3),
    );
    const [chart, pool] = screen.getAllByRole("region", { name: "지문" });
    expect(within(chart!).getByRole("img", { name: "도표" })).toBeVisible();
    const beside = pool!.parentElement!;
    expect(
      within(beside)
        .getAllByRole("group")
        .map((card) => card.getAttribute("aria-label")),
    ).toEqual(["2번 어법", "3번 어형 바꾸기"]);
  });
});

describe("은행 지문의 주간 오답", () => {
  it("지문의 밑줄과 도표가 과제 화면과 같이 선다", async () => {
    const snapshot = snapshotOf();
    const questionIds = snapshot.sets.flatMap(({ questions }) =>
      questions.map(({ id }) => id),
    );
    const weeks = weeklyWrongWeeks(
      [
        {
          task: {
            id: TASK,
            title: "지문 문항 4개",
            snapshot,
            rules: ENGLISH_READING_DEFAULT_RULES,
            end_date: null,
            released_at: null,
            cancelled_at: null,
            extra_attempts: 0,
          },
          revoked_at: null,
          attempts: [
            {
              ordinal: 1,
              revision: 1,
              state: { questionIds, answers: {}, step: 0, reviewed: false },
              grade: gradeReadingAttempt(snapshot, {
                questionIds,
                answers: {},
              }),
              started_at: NOW.toISOString(),
              submitted_at: NOW.toISOString(),
            },
          ],
        },
      ],
      NOW,
    );
    render(
      <ReadingWeekly
        listHref="/list"
        source={{
          weekly: async () => weeklyWrongStudentView(weeks),
          answerWeekly: async () => {
            throw new Error("부르지 않는다");
          },
        }}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: /남은 문항 풀기/ }),
    );
    expect(within(passage()).getByRole("img", { name: "도표" })).toBeVisible();
    expect(document.body.textContent).not.toMatch(/<\/?u>/);
  });
});
