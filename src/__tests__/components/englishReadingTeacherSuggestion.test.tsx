/**
 * 지문 과제 — 교사 화면의 AI 판정 제안. 실제 라우터 · 서비스(PGlite)에 이어 돌린다. 🔴 전송은 언제나 대역이다.
 *
 * 세트의 문항: 1 ~ 3 서술형(판정 대기) · 4 주제(정답 2).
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
import type { EnglishQuestion } from "@/contracts/english.contract";
import type { SuggestionSettings } from "@/lib/english/reading/suggestions/settings";
import type { SuggestionSend } from "@/lib/english/reading/suggestions/transport.server";

import { readingSourceSet } from "../helpers/englishReadingFixture";
import {
  KIM,
  readingTeacherWorld,
  type ReadingTeacherWorld,
} from "../helpers/readingTeacherWorld";
import { installDialogShim } from "./EnglishStudio.harness";

const essay = (n: number): EnglishQuestion => ({
  type: "서술형",
  prompt: `사람들이 바라는 것을 영어 한 문장으로 쓰시오. (${n})`,
  options: [],
  answer: "They want to protect its home.",
  explanation: "해설",
  evidence: "Many people want to protect its home.",
});
const SET = readingSourceSet(1, [
  ...[1, 2, 3].map(essay),
  readingSourceSet(1).questions[1]!,
]);
/** 답마다 돌아올 판정 */
const REPLIES = {
  "They hope to save its home.": {
    verdict: "correct",
    category: "sameMeaning",
    note: "표현만 다르고 뜻이 같습니다.",
    confidence: "high",
  },
  "The frog wants to protect people.": {
    verdict: "wrong",
    category: "meaningDiffers",
    note: "주어와 목적어가 뒤바뀌었습니다.",
    confidence: "high",
  },
  "They wants to keep it.": {
    verdict: "wrong",
    category: "grammar",
    note: "시제를 어떻게 볼지 갈립니다.",
    confidence: "low",
  },
};
const [RIGHT, WRONG, UNSURE] = Object.keys(REPLIES) as [string, string, string];

const ON: SuggestionSettings = {
  model: "claude-sonnet-5-5",
  effort: "low",
  maxOutputTokens: 4_000,
  tokenNanoUsd: { input: 3_000, output: 15_000 },
  capNanoUsd: 30_000_000_000,
  maxConcurrent: 4,
};
let settings: SuggestionSettings | null;
const send = vi.fn<SuggestionSend>();
let w: ReadingTeacherWorld;
let task: string;
beforeEach(async () => {
  installDialogShim();
  settings = ON;
  send.mockReset().mockImplementation(async ({ request }) => ({
    text: JSON.stringify(
      Object.entries(REPLIES).find(([answer]) =>
        request.prompt.includes(answer),
      )![1],
    ),
    tokens: { input: 900, output: 120 },
  }));
  w = await readingTeacherWorld({
    sets: [SET],
    suggestion: { settings: () => settings, send },
  });
  task = (await w.give()).id;
  await w.solve(task, KIM, { 1: RIGHT, 2: WRONG, 3: UNSURE, 4: "2" });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ASK = "AI 제안 받기";
const TAKE = "제안대로 고르기";
const button = (name: string) => screen.getByRole("button", { name });
const noButton = (name: string) =>
  expect(screen.queryByRole("button", { name })).toBeNull();
const line = (number: number) =>
  within(screen.getByRole("table", { name: SET.title }))
    .getAllByRole("row")
    .find(
      (row) =>
        within(row).queryAllByRole("cell")[0]?.textContent === `${number}`,
    )!;
const verdictOf = (number: number) =>
  within(line(number)).getAllByRole("cell")[4]!.textContent;
const choice = (number: number, verdict: "정답" | "오답") =>
  within(line(number)).getByRole("button", { name: verdict });
/** 눌린 판정 — 없으면 null */
const picked = (number: number) =>
  within(line(number)).queryByRole("button", { pressed: true })?.textContent ??
  null;

async function openStudent() {
  render(
    <ReadingTaskTeacher
      source={{ ...createHttpReadingTaskSource(), today: () => "2026-12-23" }}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: /열기/ }));
  fireEvent.click(
    await screen.findByRole("button", { name: "김하나 답 보기" }),
  );
  await screen.findByRole("table", { name: SET.title });
}
async function ask() {
  fireEvent.click(button(ASK));
  await screen.findByRole("button", { name: TAKE });
}

describe("AI 판정 제안 — 교사 화면", () => {
  it("받으면 판정 칸에 제안과 까닭이 보이고, 아무 판정도 저절로 골라지지 않는다", async () => {
    await openStudent();
    noButton(TAKE);
    expect(verdictOf(1)).toBe("확인 중");
    await ask();
    expect(screen.getByText("AI 제안 3개를 받았습니다.")).toBeVisible();
    expect(verdictOf(1)).toBe(
      "확인 중AI 제안 정답표현만 다르고 뜻이 같습니다.",
    );
    expect(verdictOf(2)).toBe(
      "확인 중AI 제안 오답주어와 목적어가 뒤바뀌었습니다.",
    );
    // 확신이 낮아 보류한 것은 까닭 앞에 그 말을 붙인다 — 까닭만 보면 왜 보류인지 모른다
    expect(verdictOf(3)).toBe(
      "확인 중AI 제안 보류확신 낮음 · 시제를 어떻게 볼지 갈립니다.",
    );
    expect(verdictOf(4)).toBe("정답기계");
    expect([1, 2, 3, 4].map(picked)).toEqual([null, null, null, null]);
    expect(button("판정 저장")).toBeDisabled();
    // 받을 것이 더 없으면 단추를 걷는다
    noButton(ASK);
  });

  it("«제안대로 고르기»는 정답 · 오답 제안만 고르고, 이미 고른 판정은 그대로 둔다. 저장은 «판정 저장»이다", async () => {
    await openStudent();
    await ask();
    fireEvent.click(choice(1, "오답"));
    fireEvent.click(button(TAKE));
    expect([1, 2, 3, 4].map(picked)).toEqual(["오답", "오답", null, null]);
    noButton(TAKE);
    expect(w.sent("POST", "/verdicts")).toEqual([]);

    fireEvent.click(button("판정 저장"));
    await screen.findByText("판정 2개를 저장했습니다.");
    expect(w.sent("POST", "/verdicts")[0]!.body).toMatchObject({
      verdicts: { s1q1: "wrong", s1q2: "wrong" },
      suggestions: { s1q1: { attempt: 1 }, s1q2: { attempt: 1 } },
    });
    expect([1, 2].map(verdictOf)).toEqual(["오답선생님", "오답선생님"]);
    // 1번은 고침, 2번은 받아들임으로 남는다
    expect(
      (
        await w.pg.query(
          `SELECT question_id AS id, verdict, decided_verdict AS decided
           FROM english_reading_suggestion WHERE decided_at IS NOT NULL ORDER BY 1`,
        )
      ).rows,
    ).toEqual([
      { id: "s1q1", verdict: "correct", decided: "wrong" },
      { id: "s1q2", verdict: "wrong", decided: "wrong" },
    ]);
  });

  it("제안이 없는 문항만 판정하면 처분 칸을 보내지 않는다", async () => {
    await openStudent();
    await ask();
    fireEvent.click(choice(4, "오답"));
    fireEvent.click(button("판정 저장"));
    await screen.findByText("판정 1개를 저장했습니다.");
    expect(w.sent("POST", "/verdicts")[0]!.body).not.toHaveProperty(
      "suggestions",
    );
  });

  it("받는 동안에도 판정을 저장할 수 있고, 늦게 끝난 제안이 그 판정을 덮지 않는다", async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const answer = send.getMockImplementation()!;
    send.mockImplementation(async (input) => {
      await held;
      return answer(input);
    });
    await openStudent();
    fireEvent.click(button(ASK));
    const waiting = await screen.findByRole("button", {
      name: "AI 제안 받는 중",
    });
    expect(waiting).toBeDisabled();
    fireEvent.click(choice(1, "오답"));
    fireEvent.click(button("판정 저장"));
    await screen.findByText("판정 1개를 저장했습니다.");
    release();
    await screen.findByRole("button", { name: TAKE });
    expect(
      screen.getByText(
        "AI 제안 2개를 받았습니다. 받지 못한 문항 1개: 그사이 답이나 판정이 바뀜 1개.",
      ),
    ).toBeVisible();
    expect(verdictOf(1)).toBe("오답선생님");
    expect(verdictOf(2)).toContain("AI 제안 오답");
  });

  it("월 상한에 닿으면 남은 수와 까닭을 알리고, 판정은 그대로 할 수 있다", async () => {
    settings = { ...ON, capNanoUsd: 0 };
    await openStudent();
    fireEvent.click(button(ASK));
    expect(
      await screen.findByText(
        "새로 받은 AI 제안이 없습니다. 받지 못한 문항 3개: 이번 달 한도에 닿음 3개.",
      ),
    ).toBeVisible();
    expect(button(ASK)).toBeEnabled();
    fireEvent.click(choice(1, "정답"));
    fireEvent.click(button("판정 저장"));
    await screen.findByText("판정 1개를 저장했습니다.");
  });

  it("요청이 실패하면 까닭을 알리고, 그사이 적힌 제안은 다시 읽어 보인다", async () => {
    await openStudent();
    w.interceptNext((call) =>
      call.path.endsWith("/suggestions")
        ? new Response("<html>", { status: 504 })
        : null,
    );
    // 응답은 잃었지만 서버는 다 적었다
    await w.service.suggest(w.access, task, KIM);
    fireEvent.click(button(ASK));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "요청을 처리하지 못했습니다. 다시 시도해 주세요.",
    );
    await waitFor(() => expect(verdictOf(1)).toContain("AI 제안 정답"));
  });

  it("그사이 다른 화면에서 판정했으면(409) 다시 읽고, 바뀌지 않은 문항에 고른 것은 남는다", async () => {
    await openStudent();
    await ask();
    fireEvent.click(button(TAKE));
    const record = await w.service.studentRecord(w.access, task, KIM);
    await w.service.judge(w.access, task, KIM, {
      attempt: record.attempt,
      revision: record.revision,
      verdicts: { s1q1: "wrong" },
    });
    fireEvent.click(button("판정 저장"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "그사이 기록이 바뀌어 다시 읽었습니다.",
    );
    expect(verdictOf(1)).toBe("오답선생님");
    expect([1, 2].map(picked)).toEqual([null, "오답"]);
    fireEvent.click(button("판정 저장"));
    await screen.findByText("판정 1개를 저장했습니다.");
    expect(verdictOf(2)).toBe("오답선생님");
  });

  it("꺼져 있으면 단추도 제안도 없다 — 받아 둔 제안이 있어도", async () => {
    await w.service.suggest(w.access, task, KIM);
    settings = null;
    await openStudent();
    expect(document.body.textContent).not.toContain("제안");
    fireEvent.click(choice(1, "정답"));
    fireEvent.click(button("판정 저장"));
    await screen.findByText("판정 1개를 저장했습니다.");
    expect(w.sent("POST", "/verdicts")[0]!.body).toEqual({
      attempt: 1,
      revision: expect.any(Number),
      verdicts: { s1q1: "correct" },
    });
  });

  it("판정 대기가 없으면 켜져 있어도 단추가 없다", async () => {
    const record = await w.service.studentRecord(w.access, task, KIM);
    await w.service.judge(w.access, task, KIM, {
      attempt: record.attempt,
      revision: record.revision,
      verdicts: { s1q1: "wrong", s1q2: "wrong", s1q3: "wrong" },
    });
    await openStudent();
    expect(document.body.textContent).not.toContain("제안");
  });

  it("보던 사이 과제가 취소됐으면 까닭을 알리고 단추를 거둔다 — 부르지 않는다", async () => {
    await openStudent();
    await w.service.cancelTask(w.access, task);
    fireEvent.click(button(ASK));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "취소한 과제입니다.",
    );
    noButton(ASK);
    expect(send).not.toHaveBeenCalled();
  });

  it("뺀 학생의 기록에는 «AI 제안 받기»가 없다", async () => {
    await w.service.revokeTarget(w.access, task, KIM);
    await openStudent();
    expect(screen.getByText("뺌")).toBeVisible();
    noButton(ASK);
  });
});
