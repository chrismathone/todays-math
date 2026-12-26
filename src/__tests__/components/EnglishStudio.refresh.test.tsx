import { http, HttpResponse } from "msw";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";
import { ENGLISH_EXAM_A_ID, ENGLISH_MOCK_SETS } from "@/mocks/handlers/english";

import { Harness, installDialogShim, makeLog } from "./EnglishStudio.harness";

beforeEach(() => {
  localStorage.clear();
  installDialogShim();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const saveResult = Promise.withResolvers<void>();
vi.mock("@/components/english/EnglishMakerView", () => ({
  default: ({
    onSaved,
    exam,
  }: {
    onSaved: (id: string) => void;
    exam: import("@/contracts/english.contract").EnglishExam;
  }) => (
    <button
      onClick={async () => {
        await saveResult.promise;
        onSaved("09000000-0000-4000-8000-000000000090");
      }}
    >
      저장 {exam?.id}
    </button>
  ),
}));
it("저장 전 조회가 나중에 끝나도 학교와 내 시험지에 저장한 세트가 남는다", async () => {
  const queue = Promise.withResolvers<void>();
  let count = 0;
  let saved = false;
  const summary = {
    ...ENGLISH_MOCK_SETS[0]!,
    examId: ENGLISH_EXAM_A_ID,
    id: "09000000-0000-4000-8000-000000000090",
    title: "추가 세트",
    questionCount: 1,
  };
  const row = { ...summary, passage: undefined, questions: undefined };
  server.use(
    http.get("/api/english/exams/" + ENGLISH_EXAM_A_ID + "/sets", async () => {
      const first = ++count === 1;
      const freeze = saved;
      if (first) await queue.promise;
      return HttpResponse.json({ data: freeze ? [row] : [] });
    }),
  );
  render(<Harness initialView="english-maker" log={makeLog()} />);
  const save = await screen.findByText("저장 " + ENGLISH_EXAM_A_ID);
  expect(count).toBe(0);

  fireEvent.click(save);
  fireEvent.click(screen.getByText("학교 메뉴"));
  await waitFor(() => expect(count).toBe(1));
  saved = true;
  await act(async () => saveResult.resolve());
  await act(async () => queue.resolve());
  await waitFor(() => expect(count).toBe(2));
  fireEvent.click(screen.getByText("학교 메뉴"));
  expect(
    await within(
      screen.getByRole("region", { name: "대비 문제 세트" }),
    ).findByText("추가 세트"),
  ).toBeVisible();
  fireEvent.click(screen.getByText("보관함 메뉴"));
  expect(
    await screen.findByRole("button", { name: /추가 세트 열기/ }),
  ).toBeVisible();
  expect(count).toBe(2);
});
