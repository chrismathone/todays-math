/**
 * 지문 과제 — 학생이 받은 과제 목록(`ReadingTasks`). 서버 없는 원천에 붙여, 과제가 «할 과제 · 제출한 과제 · 지난 과제»로
 * 갈리고 줄마다 상태 · 마감 · 문항 수와 단추 하나가 서는지 본다. 줄은 누르는 것이 아니다(D-30) — 누르는 것은 단추뿐이다.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReadingTasks } from "@/components/learn/english-reading/ReadingTasks";
import {
  ReadingSourceError,
  type ReadingSource,
} from "@/components/learn/english-reading/source";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import { freezeReadingSnapshot } from "@/lib/english/reading/freeze";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";

const NOW = () => new Date("2026-12-23T01:00:00.000Z");

function snapshot() {
  const frozen = freezeReadingSnapshot([readingSourceSet(1)]);
  if (!frozen.ok) throw new Error("얼리기 실패");
  return frozen.snapshot;
}

const task = (order: number, title: string, dueDate: string | null) => ({
  id: uuid(order),
  title,
  startDate: "2026-12-01",
  dueDate,
  snapshot: snapshot(),
  // 답만 넣는 과제는 묶음이 하나다 — 시험에서 바로 제출할 수 있다
  rules: { ...ENGLISH_READING_DEFAULT_RULES, answerOnly: true },
});

async function source() {
  const made = createLocalReadingSource({
    tasks: [
      task(1, "새 과제", "2026-12-30"),
      task(2, "푸는 과제", null),
      task(3, "낸 과제", "2026-12-30"),
      task(4, "놓친 과제", "2026-12-02"),
    ],
    now: NOW,
  });
  await made.start(uuid(2), { attempt: 1 });
  const started = await made.start(uuid(3), { attempt: 1 });
  await made.submit(uuid(3), {
    attempt: started.attempt!.ordinal,
    revision: started.attempt!.revision,
    answers: {},
  });
  return made;
}

const open = (from: ReadingSource) =>
  render(<ReadingTasks source={from} taskHref={(id) => `/t/${id}`} />);

describe("지문 과제 — 받은 과제 목록", () => {
  it("할 과제 · 제출한 과제 · 지난 과제로 갈리고, 줄마다 단추 하나가 선다", async () => {
    open(await source());

    const todo = (
      await screen.findByRole("heading", { name: "할 과제" })
    ).closest("section")!;
    expect(
      within(todo)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(expect.arrayContaining(["새 과제", "푸는 과제"]));
    expect(within(todo).getAllByRole("listitem")).toHaveLength(2);
    expect(within(todo).getByRole("link", { name: "시작" })).toHaveAttribute(
      "href",
      `/t/${uuid(1)}`,
    );
    expect(
      within(todo).getByRole("link", { name: "이어서 풀기" }),
    ).toHaveAttribute("href", `/t/${uuid(2)}`);
    expect(todo).toHaveTextContent("12월 30일까지");
    expect(todo).toHaveTextContent("마감 없음");
    expect(todo).toHaveTextContent("문항 4개");

    const done = screen
      .getByRole("heading", { name: "제출한 과제" })
      .closest("section")!;
    expect(done).toHaveTextContent("낸 과제");
    expect(done).toHaveTextContent("제출 · 0점");
    expect(
      within(done).getByRole("link", { name: "결과 보기" }),
    ).toHaveAttribute("href", `/t/${uuid(3)}`);

    // 받는 기간이 지난 새 과제 — 풀 수 없으니 단추가 없다
    const past = screen
      .getByRole("heading", { name: "지난 과제" })
      .closest("section")!;
    expect(past).toHaveTextContent("놓친 과제");
    expect(past).toHaveTextContent("받는 기간이 지났습니다");
    expect(within(past).queryByRole("link")).toBeNull();

    // 줄은 누르는 것이 아니다 — 줄에 단추 · 링크 역할이 없다
    for (const row of screen.getAllByRole("listitem"))
      expect(row).not.toHaveAttribute("role");

    // 영어듣기로 가는 길은 윗줄 메뉴다 — 이 화면에 따로 두지 않는다(원장님 2026-12-24 «보기 통일»)
    expect(screen.queryByRole("link", { name: /영어\s?듣기/ })).toBeNull();
  });

  it("풀다 만 채 받는 기간이 지난 과제 — 더 풀 수 없으니 «이어서 풀기»라 하지 않지만, 열어서 제출할 수는 있다", async () => {
    let clock = new Date("2026-12-02T01:00:00.000Z");
    const made = createLocalReadingSource({
      tasks: [task(1, "풀다 만 과제", "2026-12-02")],
      now: () => clock,
    });
    await made.start(uuid(1), { attempt: 1 });
    clock = NOW();
    open(made);
    const past = (
      await screen.findByRole("heading", { name: "지난 과제" })
    ).closest("section")!;
    expect(past).toHaveTextContent("받는 기간이 지났습니다");
    expect(
      within(past).queryByRole("link", { name: "이어서 풀기" }),
    ).toBeNull();
    expect(within(past).getByRole("link", { name: "열기" })).toHaveAttribute(
      "href",
      `/t/${uuid(1)}`,
    );
  });

  it("받은 과제가 없으면 그렇게 적는다", async () => {
    open(createLocalReadingSource({ tasks: [], now: NOW }));
    expect(
      await screen.findByText("받은 과제가 없습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("목록을 못 읽으면 까닭을 알린다", async () => {
    const broken: ReadingSource = {
      ...createLocalReadingSource({ tasks: [], now: NOW }),
      tasks: () =>
        Promise.reject(new ReadingSourceError("연결이 끊겼습니다.", 503, "X")),
    };
    open(broken);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "연결이 끊겼습니다.",
    );
  });
});
