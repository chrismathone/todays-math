/**
 * 영어 홈 «오늘 작업»의 새 구역 — 진행 중인 과제 · 확인할 것 · 이어하기.
 *
 * 무엇을 잠그나
 * 1. 스위치 · 메뉴 · 계정 저장소가 켜진 것만 묻는다(꺼져 있으면 요청이 없다).
 * 2. 과제는 마감 차례이고, 누르면 그 과제 화면으로 간다. 듣기의 쉬는 날은 «0명»이 아니다.
 * 3. 한 과제를 못 읽어도 다른 과제는 서고, 못 읽은 것을 «없음»이라 하지 않는다.
 * 4. 시험이 하나도 없어도 과제와 이어하기는 선다.
 */
import { http, HttpResponse } from "msw";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { HomeEnglish, HomeEnglishTask } from "@/contracts/home.contract";
import { server } from "@/mocks/server";

import {
  currentView,
  Harness,
  installDialogShim,
  makeLog,
} from "./EnglishStudio.harness";

const TODAY = "2026-10-05";
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const task = (n: number, over: Partial<HomeEnglishTask>): HomeEnglishTask => ({
  id: uuid(n),
  title: `과제 ${n}`,
  startDate: "2026-10-01",
  endDate: null,
  targets: 8,
  done: 0,
  pending: 0,
  dueToday: true,
  ...over,
});

let asked: string[];
const serve = (over: Partial<HomeEnglish>, documents: unknown[] = []) =>
  server.use(
    http.get("/api/english/home", ({ request }) => {
      asked.push(new URL(request.url).pathname);
      return HttpResponse.json({
        data: {
          today: TODAY,
          reading: null,
          listening: null,
          failed: [],
          ...over,
        },
      });
    }),
    http.get("/api/library/documents", ({ request }) => {
      asked.push(new URL(request.url).search);
      return HttpResponse.json({ data: documents });
    }),
  );
const region = async (name: string) =>
  within(await screen.findByRole("region", { name }));

beforeEach(() => {
  asked = [];
  localStorage.clear();
  installDialogShim();
  // 2026-10-05(월) 14:00 KST — 가짜 시험 «침산중 중간고사»(10-14)까지 아흐레
  vi.useFakeTimers({ now: new Date("2026-10-05T05:00:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("[영어 홈] 오늘 작업", () => {
  it("스위치와 저장소가 꺼져 있으면 과제도 자료도 묻지 않는다", async () => {
    serve({});
    render(<Harness log={makeLog()} />);
    expect(await screen.findByText("10월 5일 월요일")).toBeVisible();
    await region("확인할 것");
    await act(async () => {});
    expect(asked).toEqual([]);
    expect(screen.queryByRole("region", { name: "진행 중인 과제" })).toBeNull();
    expect(screen.queryByRole("region", { name: "이어하기" })).toBeNull();
  });

  it("지문 · 듣기 과제를 마감 차례로 세우고, 누르면 그 과제로 간다", async () => {
    serve({
      reading: [
        task(1, {
          title: "3과 지문",
          endDate: "2026-10-09",
          done: 5,
          pending: 2,
        }),
      ],
      listening: [
        task(2, { title: "중2 듣기", endDate: "2026-10-06", done: 3 }),
        task(3, { title: "중3 듣기", dueToday: false }),
      ],
    });
    render(<Harness log={makeLog()} readingTask listeningPractice />);
    const tasks = await region("진행 중인 과제");
    const rows = (await tasks.findAllByRole("listitem")).map(
      (row) => row.textContent,
    );
    expect(rows[0]).toContain("중2 듣기");
    expect(rows[0]).toContain("오늘 푼 학생 3/8명");
    expect(rows[0]).toContain("내일 마감");
    expect(rows[1]).toContain("3과 지문");
    expect(rows[1]).toContain("제출 5/8명");
    expect(rows[1]).toContain("판정 대기 2개");
    expect(rows[2]).toContain("중3 듣기");
    expect(rows[2]).toContain("오늘은 쉬는 날");
    expect(rows[2]).not.toContain("0/8명");

    fireEvent.click(tasks.getByRole("button", { name: /3과 지문/ }));
    expect(currentView()).toBe("english-library");
  });

  it("확인할 것 — 판정 대기 · 검토 전 세트 · 다가오는 시험", async () => {
    serve({ reading: [task(1, { pending: 2 }), task(2, { pending: 1 })] });
    render(<Harness log={makeLog()} readingTask />);
    const todo = await region("확인할 것");
    expect(
      await todo.findByRole("button", { name: /지문 과제 판정 대기/ }),
    ).toHaveTextContent("3개");
    expect(
      todo.getByRole("button", { name: /침산중학교 중3 · 2학기 중간고사/ }),
    ).toHaveTextContent("9일 전");
    fireEvent.click(todo.getByRole("button", { name: /검토 전 문제 세트/ }));
    expect(currentView()).toBe("english-library");
  });

  it("한쪽만 못 읽었으면 읽은 과제는 두고 못 읽은 것을 말한다", async () => {
    serve({ reading: [task(1, { title: "3과 지문" })], failed: ["listening"] });
    render(<Harness log={makeLog()} readingTask listeningPractice />);
    const tasks = await region("진행 중인 과제");
    expect(await tasks.findByText("3과 지문")).toBeVisible();
    expect(tasks.getByRole("alert")).toHaveTextContent(
      "듣기 과제를 불러오지 못했습니다.",
    );
    expect(tasks.queryByText("진행 중인 과제가 없습니다.")).toBeNull();
  });

  it("시험이 하나도 없어도 과제와 이어하기가 선다", async () => {
    serve({ listening: [] }, [
      {
        id: "doc",
        kind: "englishExtraction",
        title: "영진고 고1",
        problemCount: 29,
        updatedAt: "2026-10-04T01:00:00.000Z",
      },
    ]);
    server.use(
      http.get("/api/english/exams", () => HttpResponse.json({ data: [] })),
    );
    const onOpenDocument = vi.fn();
    render(
      <Harness
        log={makeLog()}
        listeningPractice
        storageScope="teacher-one"
        onOpenDocument={onOpenDocument}
      />,
    );
    expect(await screen.findByText("첫 시험을 등록해 주세요")).toBeVisible();
    expect(
      await (
        await region("진행 중인 과제")
      ).findByText("진행 중인 과제가 없습니다."),
    ).toBeVisible();
    const resume = await region("이어하기");
    const row = await resume.findByRole("button", { name: /영진고 고1/ });
    expect(row).toHaveTextContent("29문항 · 10월 4일");
    fireEvent.click(row);
    expect(onOpenDocument).toHaveBeenCalledWith(
      expect.objectContaining({ id: "doc" }),
    );
    expect(asked).toContain("?page=1&pageSize=6&mine=true&product=english");
  });
});
