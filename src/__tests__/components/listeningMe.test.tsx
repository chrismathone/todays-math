/**
 * 학생 «내 학습»(원장님 2026-12-23 «내가 어떤 학습을 진행하고 있는지 확인») — 회차별 기록 · 모아 보기.
 * 자료는 `/dev/listening-home?scene=me` 와 같은 지어낸 것.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListeningMe } from "@/components/learn/english-listening/home/ListeningMe";
import {
  meCell,
  meRoundTitle,
  meSummary,
  studyTime,
} from "@/components/learn/english-listening/home/meView";
import {
  fixtureCalendar,
  fixtureRecords,
} from "@/app/dev/listening-home/fixture";

describe("내 학습 — 숫자", () => {
  it("회차 이름 · 문항 칸 · 시간 · 모아 보기", () => {
    const records = fixtureRecords();
    const [first] = records.rounds;
    expect(meRoundTitle(first!)).toBe("2025 봄 · 변형 중");
    expect(first!.items.map(meCell).slice(0, 4)).toEqual([
      "first",
      "first",
      "first",
      "retry",
    ]);
    expect(meCell(records.rounds[1]!.items[9]!)).toBe("todo");
    expect(studyTime(40_000)).toBe("40초");
    expect(studyTime(12 * 60_000)).toBe("12분");
    expect(studyTime(65 * 60_000)).toBe("1시간 5분");
    const sum = meSummary(records);
    expect(sum.done).toBe(36);
    expect(sum.firstTry).toBe(29);
    expect(sum.firstTryRate).toBe(81);
    expect(sum.types.reduce((n, t) => n + t.done, 0)).toBe(36);
  });

  it("기록이 없으면 비율 · 받아쓰기는 비운다", () => {
    const sum = meSummary({ rounds: [] });
    expect(sum).toMatchObject({ done: 0, firstTryRate: null, dictation: null });
  });
});

describe("내 학습 — 화면", () => {
  it("회차별 기록과 모아 보기 · 이번 달 과제", async () => {
    render(
      <ListeningMe
        month="2026-12"
        loaders={{
          records: async () => fixtureRecords(),
          calendar: async (m) => fixtureCalendar(m, "2026-12-23", "busy"),
        }}
      />,
    );
    const rounds = await screen.findByRole("region", { name: "회차별 기록" });
    expect(within(rounds).getAllByRole("listitem", { name: undefined }).length).toBeGreaterThan(3);
    expect(
      within(rounds).getByRole("list", { name: "10문항 중 6문항 끝냄 · 한 번에 맞힘 4" }),
    ).toBeTruthy();
    expect(rounds).toHaveTextContent("2026 가을 · 실제 기출 · 중1");
    const sum = screen.getByRole("region", { name: "모아 보기" });
    expect(sum).toHaveTextContent("36문항");
    expect(sum).toHaveTextContent("81%");
    expect(sum).toHaveTextContent(/이번 달 과제 날 \d+일 중/);
  });

  it("푼 것이 없으면 안내 한 줄 · 못 불러오면 다시 불러오기", async () => {
    const records = vi
      .fn()
      .mockRejectedValueOnce(new Error("기록을 불러오지 못했습니다."))
      .mockResolvedValue({ rounds: [] });
    render(
      <ListeningMe
        month="2026-12"
        loaders={{ records, calendar: async () => null }}
      />,
    );
    (await screen.findByRole("button", { name: "다시 불러오기" })).click();
    expect(
      await screen.findByText(
        "아직 푼 듣기가 없습니다. 오늘 과제를 시작하면 여기에 기록이 쌓입니다.",
      ),
    ).toBeTruthy();
  });
});
