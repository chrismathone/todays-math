/**
 * 지문 과제 — 교사 목록 화면의 «AI 판정 제안» 스위치. 실제 라우터 · 서비스(PGlite)에 이어 돌린다. 🔴 모델은 부르지 않는다.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createHttpReadingTaskSource } from "@/components/english/reading-task/httpSource";
import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";
import type { SuggestionSettings } from "@/lib/english/reading/suggestions/settings";

import {
  readingTeacherWorld,
  type ReadingTeacherWorld,
} from "../helpers/readingTeacherWorld";
import { installDialogShim } from "./EnglishStudio.harness";

const ON: SuggestionSettings = {
  model: "claude-sonnet-5-5",
  effort: "low",
  maxOutputTokens: 4_000,
  tokenNanoUsd: { input: 2_000, output: 10_000 },
  capNanoUsd: 30_000_000_000,
  maxConcurrent: 4,
};
const NAME = /^AI 판정 제안/;
let w: ReadingTeacherWorld;

async function open(
  options: { superAdmin?: boolean; settings?: SuggestionSettings | null } = {},
) {
  const { superAdmin = true, settings = ON } = options;
  w = await readingTeacherWorld({
    superAdmin,
    suggestionOn: null,
    suggestion: { settings: () => settings, send: vi.fn() },
  });
  render(
    <ReadingTaskTeacher
      source={{ ...createHttpReadingTaskSource(), today: () => "2026-12-23" }}
    />,
  );
  await screen.findByRole("heading", { name: "낸 과제 0개" });
}
beforeEach(() => installDialogShim());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AI 판정 제안 스위치 — 목록 화면", () => {
  it("처음에는 꺼짐이고, 켜면 켜짐으로 남는다 — 무엇이 나가고 얼마까지인지 적혀 있다", async () => {
    await open();
    const toggle = await screen.findByRole("switch", { name: NAME });
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAccessibleName(
      "AI 판정 제안 · 켜면 «AI 제안 받기»를 누를 때 학생의 주관식 답을 외부 AI로 보냅니다. 요금은 모든 지점을 더해 한 달 30달러까지입니다.",
    );
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: NAME })).toBeChecked(),
    );
    expect(w.sent("POST", "/suggestion-switch").map((c) => c.body)).toEqual([
      { on: true },
    ]);
    fireEvent.click(screen.getByRole("switch", { name: NAME }));
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: NAME })).not.toBeChecked(),
    );
  });

  it("바꿀 수 없는 교사에게는 보이지 않는다", async () => {
    await open({ superAdmin: false });
    await waitFor(() =>
      expect(w.sent("GET", "/suggestion-switch")).toHaveLength(1),
    );
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("서버에 AI 설정이 없으면 잠겨 있고 까닭이 보인다", async () => {
    await open({ settings: null });
    const toggle = await screen.findByRole("switch", { name: NAME });
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAccessibleName(
      "AI 판정 제안 · 서버에 AI 설정이 없어 켤 수 없습니다.",
    );
  });

  it("저장이 실패하면 값이 그대로이고 까닭을 적는다", async () => {
    await open();
    const toggle = await screen.findByRole("switch", { name: NAME });
    w.interceptNext((call) =>
      call.method === "POST"
        ? Response.json(
            { error: { code: "X", message: "잠시 뒤 다시 시도해 주세요." } },
            { status: 500 },
          )
        : null,
    );
    fireEvent.click(toggle);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "잠시 뒤 다시 시도해 주세요.",
    );
    expect(screen.getByRole("switch", { name: NAME })).not.toBeChecked();
  });
});
