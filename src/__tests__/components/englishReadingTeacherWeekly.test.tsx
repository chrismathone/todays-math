/**
 * 지문 과제 — 교사가 보는 한 학생의 «주간 오답»(읽기 전용). 실제 라우터 · 서비스(PGlite)에 이어 돌린다(`readingTeacherWorld`).
 *
 * 세트의 문항: 1 어법(정답 4) · 2 주제(정답 2) · 3 영영풀이(discovered / discover) · 4 서술형(판정 대기).
 */
import { readFileSync } from "node:fs";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReadingTeacherDevClient } from "@/app/dev/english-reading-teacher/DevClient";
import { createHttpReadingTaskSource } from "@/components/english/reading-task/httpSource";
import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";

import { uuid } from "../helpers/englishReadingFixture";
import {
  KIM,
  readingTeacherWorld,
  type ReadingTeacherWorld,
} from "../helpers/readingTeacherWorld";
import { installDialogShim } from "./EnglishStudio.harness";

beforeEach(installDialogShim);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("한 학생의 주간 오답", () => {
  let w: ReadingTeacherWorld;
  beforeEach(async () => {
    // 부를 때마다 1초씩 흐른다 — 다시 푼 답은 틀린 답보다 뒤여야 «다시 맞힘»이다
    let clock = Date.parse("2026-12-23T01:00:00.000Z");
    w = await readingTeacherWorld({ now: () => new Date((clock += 1000)) });
    await w.pg.exec(
      readFileSync(
        "prisma/migrations/20261224033200_english_reading_weekly/migration.sql",
        "utf8",
      ),
    );
  });

  /** 목록 → 과제 → 김하나의 기록 */
  async function openKim() {
    render(
      <ReadingTaskTeacher
        source={{ ...createHttpReadingTaskSource(), today: () => "2026-12-23" }}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
    fireEvent.click(
      await screen.findByRole("button", { name: "김하나 답 보기" }),
    );
    await screen.findByRole("button", { name: "판정 저장" });
  }
  const cells = (row: HTMLElement) =>
    within(row)
      .queryAllByRole("cell")
      .map((cell) => cell.textContent);

  it("주마다 과제 · 번호 · 유형 · 발문 · 낸 답 · 정답 · 해설과 다시 맞혔는지가 서고, 고치는 칸은 없다", async () => {
    const task = await w.give();
    await w.solve(task.id, KIM, { 1: "4", 2: "1", 4: "They do." });
    await w.service.answerWeekly(
      { studentId: KIM },
      {
        requestId: uuid(700),
        week: "2026-12-21",
        answers: { [`${task.id}:s1q2`]: "2" },
      },
    );
    await openKim();
    click("주간 오답");
    const table = await screen.findByRole("table", { name: "12-21 ~ 12-27" });
    expect(screen.getByRole("heading", { name: "주간 오답" })).toBeVisible();
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map(cells)).toEqual([
      [
        "개구리 과제개구리 지문 1",
        "2",
        "주제",
        "주제 발문",
        "① 보기 가",
        "② 보기 나",
        "해설-주제-비밀",
        "다시 맞힘",
      ],
      [
        "개구리 과제개구리 지문 1",
        "3",
        "영영풀이",
        "영영풀이 발문",
        "답 없음",
        "discovered / discover",
        "해설-영영풀이-비밀",
        "남음",
      ],
    ]);
    expect(within(table).queryByRole("button")).toBeNull();
    const head = screen.getByRole("heading", { name: /12-21 ~ 12-27/ });
    expect(head).toHaveTextContent("이번 주");
    expect(head).toHaveTextContent("오답 2");
    expect(head).toHaveTextContent("다시 맞힘 1");
    // 오답이 없는 주도 자리를 지킨다
    expect(
      screen.getByRole("heading", { name: /12-14 ~ 12-20/ }),
    ).toHaveTextContent("오답 없음");
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("보고 돌아와도 고르던 판정이 남아 있다", async () => {
    const task = await w.give();
    await w.solve(task.id, KIM, { 1: "4", 2: "1", 4: "They do." });
    await openKim();
    const essay = screen
      .getAllByRole("row")
      .find((row) => cells(row)[0] === "4")!;
    fireEvent.click(within(essay).getByRole("button", { name: "정답" }));
    click("주간 오답");
    await screen.findByRole("table", { name: "12-21 ~ 12-27" });
    // 뒤의 기록은 가려져 있다 — 판정 단추가 같이 보이지 않는다
    expect(screen.queryByRole("button", { name: "판정 저장" })).toBeNull();
    click("김하나");
    expect(screen.queryByRole("heading", { name: "주간 오답" })).toBeNull();
    expect(screen.getByText("고른 판정 1개")).toBeVisible();
  });

  it("못 읽으면 서버의 까닭과 «다시 읽기»가 선다", async () => {
    const task = await w.give();
    await w.solve(task.id, KIM, { 1: "4" });
    await openKim();
    w.interceptNext(() =>
      Response.json(
        { error: { code: "UNAVAILABLE", message: "아직 쓸 수 없습니다." } },
        { status: 503 },
      ),
    );
    click("주간 오답");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "아직 쓸 수 없습니다.",
    );
    click("다시 읽기");
    expect(
      await screen.findByRole("table", { name: "12-21 ~ 12-27" }),
    ).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

it("시연 화면에서도 열린다 — 다시 맞힌 문항과 남은 문항이 서버 없이 선다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("시연 화면은 서버를 부르지 않습니다.");
    }),
  );
  render(<ReadingTeacherDevClient today="2026-12-23" />);
  await screen.findByRole("table", { name: "낸 과제" });
  click("3주차 지문 — 개구리 · 도서관 열기");
  fireEvent.click(
    await screen.findByRole("button", { name: "최마루 답 보기" }),
  );
  await screen.findByRole("button", { name: "판정 저장" });
  click("주간 오답");
  const table = await screen.findByRole("table", { name: "12-21 ~ 12-27" });
  expect(within(table).getAllByText("다시 맞힘").length).toBeGreaterThan(0);
});
