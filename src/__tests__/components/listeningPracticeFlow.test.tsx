/**
 * 듣기평가 연습 학생 화면(D-166 · Hi-fi H1 — 원장님 2026-12-11) — 회차 목록 → 고르기 창 → 한 문항 흐름.
 * 원천은 서버 없이 도는 메모리 원천(서버와 같은 순수 함수)이고, 재생기는 가짜다(구간을 끝내면 기기 시계가 그만큼 간다).
 */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import {
  ASSET,
  fakePlayer,
  practiceSet,
  practiceSource,
  SET_HIGH,
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => localStorage.clear());

async function openRound(form: "기본형" | "심화형" = "기본형") {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const source = practiceSource(clock, [
    practiceSet(),
    practiceSet(SET_HIGH, "high"),
  ]);
  const view = render(
    <ListeningPracticeApp source={source} player={audio.player} />,
  );
  const row = await screen.findByRole("listitem", { name: "2026 봄" });
  fireEvent.click(within(row).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog", { name: "2026 봄 · 중2" });
  fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: form }));
  fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
  await screen.findByText("대화를 한 번 들려줍니다.");
  return { clock, audio, source, view };
}

async function finishListening(audio: ReturnType<typeof fakePlayer>) {
  // 이 문항의 재생이 선 뒤에(앞 문항의 끝난 재생을 또 끝내지 않는다)
  await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
  await act(async () => audio.last().finish());
  await screen.findByText("문제");
}

describe("회차 목록", () => {
  it("자기 학년이 기본 · 회차마다 한 줄 · 판 넷의 한 번에 맞힌 수 · 아래 메뉴는 켜진 채", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const { container } = render(
      <ListeningPracticeApp
        source={practiceSource(clock, [
          practiceSet(),
          practiceSet(SET_HIGH, "high"),
        ])}
        player={audio.player}
      />,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "듣기평가 연습" }),
    ).toBeTruthy();
    const grade = screen.getByText("학년").parentElement!;
    expect(within(grade).getByText("중2")).toBeTruthy();
    expect(within(grade).getByRole("button", { name: "바꾸기" })).toBeTruthy();
    const row = screen.getByRole("listitem", { name: "2026 봄" });
    // 판 넷 — 기록이 없으면 «–»
    expect(row.textContent).toContain("기출–");
    expect(row.textContent).toContain("상–");
    expect(within(row).getByRole("button", { name: "열기" })).toBeTruthy();
    expect(
      container.querySelector('[data-student-practice="true"]'),
    ).toBeNull();
  });

  it("학년 «바꾸기»는 공용 고르기 창 — 고른 학년의 회차만 보인다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock)}
        player={audio.player}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "바꾸기" }));
    const dialog = await screen.findByRole("dialog", { name: "학년" });
    fireEvent.click(within(dialog).getByRole("radio", { name: /^고1/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(screen.queryByRole("listitem", { name: "2026 봄" })).toBeNull(),
    );
    expect(screen.getByText("이 학년의 회차가 아직 없습니다.")).toBeTruthy();
  });

  it("고르기 창 — 판 넷(없는 판은 못 고름) · 받아쓰기 형 · [닫기] [시작]", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock, [
          practiceSet(),
          practiceSet(SET_HIGH, "high"),
        ])}
        player={audio.player}
      />,
    );
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "2026 봄 · 중2" });
    const radios = within(dialog).getAllByRole("radio");
    expect(radios.map((r) => r.closest("label")!.textContent)).toEqual([
      expect.stringContaining("실제 기출"),
      expect.stringContaining("변형 하"),
      expect.stringContaining("변형 중"),
      expect.stringContaining("변형 상"),
    ]);
    expect(radios.map((r) => (r as HTMLInputElement).disabled)).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect(
      within(dialog)
        .getByRole("button", { name: "기본형" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(within(dialog).getByText(/이 회차 동안 그대로 갑니다/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("한 문항 — 듣기 · 문제", () => {
  it("듣기는 글자 없이 남은 시간만 · 문항 구간을 튼다 · 푸는 동안 아래 메뉴를 숨긴다", async () => {
    const { audio, view } = await openRound();
    expect(screen.getByText("듣기")).toBeTruthy();
    expect(screen.queryByText(/남자가 주말에 할 일/)).toBeNull();
    expect(screen.getByText("0:06")).toBeTruthy();
    expect(audio.last()).toMatchObject({
      url: `/media/${SET_ID}/audio/${ASSET}`,
      startMs: 0,
      endMs: 6000,
    });
    expect(
      view.container.querySelector('[data-student-practice="true"]'),
    ).not.toBeNull();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "나가기" })).toBeTruthy();
  });

  it("음성이 끝나면 문제 — [확인]은 고르기 전에 꺼져 있다 · 맞으면 결과 없이 받아쓰기로", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    expect(
      screen.getByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오."),
    ).toBeTruthy();
    const confirm = screen.getByRole("button", { name: "확인" });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(confirm);
    expect(await screen.findByText(/받아쓰기 · 기본형/)).toBeTruthy();
    expect(screen.queryByText("틀렸습니다")).toBeNull();
  });

  it("번호뿐인 보기(표 문항)는 번호를 한 번만 그린다 · 발문 그림", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock);
    render(<ListeningPracticeApp source={source} player={audio.player} />);
    // 1번을 먼저 끝내 두고 2번으로 간다 — 혼자 연습은 회차 차례대로
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText(/받아쓰기 · 기본형/);
    for (let i = 0; i < 3; i++)
      fireEvent.click(await screen.findByRole("button", { name: /넘기기/ }));
    fireEvent.click(await screen.findByRole("button", { name: "다음 문항" }));
    await finishListening(audio);
    const choice = screen.getByRole("radio", { name: "③" }).closest("label")!;
    expect(choice.textContent).toBe("③");
    const stem = screen.getByRole("img", { name: "2번 표" });
    expect(stem.getAttribute("src")).toBe(
      `/media/${SET_ID}/image/dev/test/q2-stem.png`,
    );
  });
});

describe("시연의 «문항 바로 열기»", () => {
  it("주소의 번호는 처음 열 때만 — 1번을 끝내면 2번 · 옮길 때마다 지금 자리를 알린다 · 다시 그려도 지금 문항에서", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock);
    const moves: ({ setId: string; number: number } | null)[] = [];
    const view = render(
      <ListeningPracticeApp
        source={source}
        player={audio.player}
        startAt={{ setId: SET_ID, number: 1 }}
        onPosition={(at) => moves.push(at)}
      />,
    );
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    for (let i = 0; i < 3; i++)
      fireEvent.click(await screen.findByRole("button", { name: /넘기기/ }));
    fireEvent.click(await screen.findByRole("button", { name: "다음 문항" }));
    await finishListening(audio);
    expect(screen.getByRole("radio", { name: "③" })).toBeTruthy();
    expect(moves).toEqual([
      { setId: SET_ID, number: 1 },
      { setId: SET_ID, number: 2 },
    ]);
    // 개발 서버가 화면을 다시 그리면(빠른 새로 고침) 시연은 알린 자리로 다시 연다 — 1번으로 돌아가지 않는다
    view.unmount();
    render(
      <ListeningPracticeApp
        source={source}
        player={audio.player}
        startAt={moves.at(-1)!}
        onPosition={(at) => moves.push(at)}
      />,
    );
    // 2번은 이미 들었다 — 연 판을 이어 받아 문제에서 연다
    expect(
      await screen.findByRole("region", { name: "2번 문항" }),
    ).toBeTruthy();
    expect(await screen.findByRole("radio", { name: "③" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "나가기" }));
    await screen.findByRole("listitem", { name: "2026 봄" });
    expect(moves.at(-1)).toBeNull();
  });
});

describe("틀렸을 때 — 문장 다시 듣기", () => {
  it("틀렸습니다 → 문장 하나씩 · 다 들어야 «문제로 돌아가기» · 첫 번째는 해석 없음", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /숙제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    expect(
      await screen.findByRole("heading", { name: "틀렸습니다" }),
    ).toBeTruthy();
    // 정답은 알려 주지 않는다
    expect(screen.queryByText(/자전거 고치기/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "다시 듣기 시작" }));
    expect(await screen.findByText("다시 듣기 · 1 / 3")).toBeTruthy();
    expect(screen.getByText("What will you do this weekend?")).toBeTruthy();
    expect(screen.queryByText("주말에 뭐 해?")).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "해석 보기" })).toBeNull();
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    const back = screen.getByRole("button", { name: "문제로 돌아가기" });
    expect((back as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByText(/해석은 두 번째로 틀리면 켤 수 있습니다/),
    ).toBeTruthy();
    for (let i = 0; i < 3; i++) {
      await act(async () => audio.last().finish());
      if (i < 2) {
        fireEvent.click(screen.getByRole("button", { name: "다음" }));
        await screen.findByText(`다시 듣기 · ${i + 2} / 3`);
        await waitFor(() =>
          expect(
            screen
              .getByTestId("relisten-dots")
              .querySelectorAll('[data-state="heard"]').length,
          ).toBe(i + 1),
        );
      }
    }
    await screen.findByText("다 들었습니다.");
    await waitFor(() =>
      expect((back as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(back);
    expect(await screen.findByText("문제")).toBeTruthy();
  });

  it("두 번째로 틀리면 해석 스위치 — 켜면 우리말이 보인다 · Space 는 다시 재생", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    const wrongOnce = async () => {
      fireEvent.click(screen.getByRole("radio", { name: /숙제하기/ }));
      fireEvent.click(screen.getByRole("button", { name: "확인" }));
      fireEvent.click(
        await screen.findByRole("button", { name: "다시 듣기 시작" }),
      );
      for (let i = 0; i < 3; i++) {
        await act(async () => audio.last().finish());
        if (i < 2) {
          fireEvent.click(screen.getByRole("button", { name: "다음" }));
          await screen.findByText(`다시 듣기 · ${i + 2} / 3`);
        }
      }
      await screen.findByText("다 들었습니다.");
    };
    await wrongOnce();
    fireEvent.click(screen.getByRole("button", { name: "문제로 돌아가기" }));
    await screen.findByText("문제");
    fireEvent.click(screen.getByRole("radio", { name: /캠핑 가기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    const toggle = await screen.findByRole("checkbox", { name: "해석 보기" });
    fireEvent.click(toggle);
    expect(await screen.findByText("주말에 뭐 해?")).toBeTruthy();
    const plays = audio.plays.length;
    fireEvent.keyDown(window, { key: " ", code: "Space" });
    await waitFor(() => expect(audio.plays.length).toBe(plays + 1));
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
  });
});
