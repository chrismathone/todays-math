/**
 * 듣기평가 연습 — 실전처럼(D-166 · Hi-fi H1 final-8 · 9). 도는 동안만 남색 · 아래 메뉴 숨김 · 대화는 한 번.
 * «다음 문항»은 답을 고르면 풀리고, 안 고르면 잠긴 채 음성 끝 10초 뒤 저절로 넘어간다(안 고른 문항은 틀림).
 * 시간이 지나 서버가 먼저 넘겼으면(409 MOVED_ON) 거절에 실린 새 상태로 간다. 시계는 손으로 민다.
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
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => localStorage.clear());

async function openExam() {
  const t = testClock();
  const audio = fakePlayer(t);
  const view = render(
    <ListeningPracticeApp
      source={practiceSource(t)}
      player={audio.player}
      clock={t.clock}
    />,
  );
  const card = (
    await screen.findByRole("heading", { name: "실전처럼" })
  ).closest("div")!.parentElement!;
  fireEvent.click(within(card).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog", { name: "실전처럼" });
  fireEvent.click(within(dialog).getByRole("radio", { name: /2026 봄/ }));
  fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: "다음" }));
  return { t, audio, view };
}

async function startExam() {
  const opened = await openExam();
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  await screen.findByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.");
  await waitFor(() => expect(opened.audio.plays.at(-1)?.settled).toBe(false));
  return opened;
}

const nextButton = () =>
  screen.getByRole("button", { name: /^다음 문항/ }) as HTMLButtonElement;

describe("실전처럼", () => {
  it("안내 — 밝은 판 · 규칙 여섯 · 시작", async () => {
    const { view } = await openExam();
    expect(
      await screen.findByRole("heading", { level: 1, name: "실전처럼" }),
    ).toBeTruthy();
    expect(screen.getByText("2026 봄 · 중2 · 실제 기출")).toBeTruthy();
    const rules = screen.getByRole("list", { name: "실전처럼 규칙" });
    expect(within(rules).getAllByRole("listitem")).toHaveLength(6);
    expect(rules.textContent).toContain("2문항을 한 번에 풉니다.");
    expect(view.container.querySelector('[data-tone="navy"]')).toBeNull();
  });

  it("도는 중 — 남색 · 아래 메뉴 숨김 · 나가기 없음 · 한 번 튼다 · 고르기 전에는 «다음 문항» 잠김", async () => {
    const { audio, view } = await startExam();
    const stage = view.container.querySelector('[data-tone="navy"]');
    expect(stage).not.toBeNull();
    expect(stage!.getAttribute("data-student-practice")).toBe("true");
    expect(screen.queryByRole("button", { name: "나가기" })).toBeNull();
    expect(screen.getByText("실전처럼", { selector: "span" })).toBeTruthy();
    expect(screen.getByText("경과 0:00")).toBeTruthy();
    expect(audio.last()).toMatchObject({
      url: `/media/${SET_ID}/audio/${ASSET}`,
      startMs: 0,
      endMs: 6000,
    });
    expect(nextButton().disabled).toBe(true);
    expect(screen.getByText("답을 고르면 넘길 수 있습니다.")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    expect(screen.queryByText("답을 고르면 넘길 수 있습니다.")).toBeNull();
    fireEvent.click(nextButton());
    expect(
      await screen.findByText(
        "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("PC 숫자 키 1 ~ 5 로 답한다", async () => {
    await startExam();
    fireEvent.keyDown(window, { key: "2" });
    await waitFor(() =>
      expect(
        (
          screen.getByRole("radio", {
            name: /자전거 고치기/,
          }) as HTMLInputElement
        ).checked,
      ).toBe(true),
    );
    expect(nextButton().disabled).toBe(false);
  });

  it("안 고르면 잠긴 채 음성 끝 10초를 세고, 다 세면 저절로 넘어간다", async () => {
    const { t, audio } = await startExam();
    await act(async () => audio.last().finish());
    await waitFor(() => expect(nextButton().textContent).toContain("10초"));
    expect(nextButton().disabled).toBe(true);
    await act(async () => t.tick(4000));
    expect(nextButton().textContent).toContain("6초");
    await act(async () => t.tick(6500));
    expect(
      await screen.findByText(
        "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.",
      ),
    ).toBeTruthy();
  });

  it("고른 뒤 음성이 끝나도 남은 초가 단추 안에 찬다 · 누르면 바로 넘긴다", async () => {
    const { t, audio } = await startExam();
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    await act(async () => audio.last().finish());
    await act(async () => t.tick(4000));
    await waitFor(() => expect(nextButton().textContent).toContain("6초"));
    expect(nextButton().disabled).toBe(false);
    const fill = nextButton().querySelector("[data-fill]") as HTMLElement;
    expect(fill.style.width).toBe("40%");
  });

  it("409 MOVED_ON — 시간이 지나 서버가 넘겼으면 거절에 실린 새 상태로 · 사무적인 한 줄", async () => {
    const { t, audio } = await startExam();
    await act(async () => audio.last().finish());
    await waitFor(() => expect(nextButton().textContent).toContain("10초"));
    // 화면이 모르는 사이(창이 잠든 사이)에 13초가 지났다
    t.advance(13000);
    fireEvent.click(screen.getByRole("radio", { name: /숙제하기/ }));
    expect(
      await screen.findByText(
        "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe(
      "시간이 지나 다음 문항으로 넘어갔습니다.",
    );
  });

  it("끝 — 밝은 판 · 맞힌 문항 · 틀린 문항 번호(안 고른 것 포함) · 틀린 문항 연습은 남색 다시 듣기 · 해석은 첫 틀림부터", async () => {
    const { t, audio, view } = await startExam();
    // 1번은 안 고르고 넘어간다(틀림)
    await act(async () => audio.last().finish());
    await act(async () => t.tick(10500));
    await screen.findByText(
      "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.",
    );
    fireEvent.click(screen.getByRole("radio", { name: "③" }));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    expect(await screen.findByText("맞힌 문항")).toBeTruthy();
    expect(view.container.querySelector('[data-tone="navy"]')).toBeNull();
    expect(screen.getByText("틀린 문항")).toBeTruthy();
    expect(screen.getByText("1번")).toBeTruthy();
    expect(screen.getByText("걸린 시간")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "틀린 1문항 연습하기" }),
    );
    expect(
      await screen.findByText("틀린 문항", { selector: "span" }),
    ).toBeTruthy();
    // 연습 서버 4차 — «틀린 문항 연습»의 판은 듣기 없이 다시 듣기 첫 라운드부터 열린다
    expect(screen.queryByText("대화를 한 번 들려줍니다.")).toBeNull();
    expect(await screen.findByText(/1번 · 다시 듣기 · 1 \/ 3/)).toBeTruthy();
    expect(view.container.querySelector('[data-tone="navy"]')).not.toBeNull();
    expect(
      screen.getByText(
        "실전에서 틀린 문항입니다. 문장을 하나씩 듣고 다시 풉니다.",
      ),
    ).toBeTruthy();
    // 첫 문장을 바로 튼다
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 }),
    );
    // 실전의 틀림이 첫 번째 — 해석은 연습에서 또 틀린 뒤(두 번째 틀림)부터
    expect(screen.queryByRole("checkbox", { name: "해석 보기" })).toBeNull();
  });
});

/** 한 담화 두 물음(고2 · 고3 19 · 20번 꼴) — 1 · 2번이 같은 음원 구간이면 실전의 한 걸음이다(연습 서버 5차 `examSteps`) */
function pairedSet() {
  const set = practiceSet();
  set.items[1]!.audio = { ...set.items[0]!.audio };
  // 한 담화라 문장도 같다
  set.items[1]!.sentences = set.items[0]!.sentences.map((x) => ({ ...x }));
  return set;
}

async function startPairedExam() {
  const t = testClock();
  const audio = fakePlayer(t);
  const view = render(
    <ListeningPracticeApp
      source={practiceSource(t, [pairedSet()])}
      player={audio.player}
      clock={t.clock}
    />,
  );
  const card = (
    await screen.findByRole("heading", { name: "실전처럼" })
  ).closest("div")!.parentElement!;
  fireEvent.click(within(card).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog", { name: "실전처럼" });
  fireEvent.click(within(dialog).getByRole("radio", { name: /2026 봄/ }));
  fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: "다음" }));
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  await screen.findByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.");
  await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
  return { t, audio, view };
}

const question = (stem: string) => screen.getByText(stem).parentElement!;
const STEM2 = "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.";

describe("실전처럼 — 한 담화 두 물음(원장님 2026-12-11)", () => {
  it("한 화면에 두 물음을 위아래로 · 소리는 한 번 · 둘 다 골라야 «다음 문항»이 풀린다", async () => {
    const { audio } = await startPairedExam();
    expect(screen.getByText(STEM2)).toBeTruthy();
    expect(audio.plays).toHaveLength(1);
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 6000 });
    expect(nextButton().disabled).toBe(true);
    expect(
      screen.getByText("두 물음의 답을 다 고르면 넘길 수 있습니다."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    await waitFor(() =>
      expect(
        (
          within(
            question("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오."),
          ).getByRole("radio", { name: /자전거 고치기/ }) as HTMLInputElement
        ).checked,
      ).toBe(true),
    );
    expect(nextButton().disabled).toBe(true);
    fireEvent.click(within(question(STEM2)).getAllByRole("radio")[2]!);
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    expect(
      screen.queryByText("두 물음의 답을 다 고르면 넘길 수 있습니다."),
    ).toBeNull();
    fireEvent.click(nextButton());
    expect(await screen.findByText("맞힌 문항")).toBeTruthy();
    expect(audio.plays).toHaveLength(1);
  });

  it("하나만 고르면 음성 끝 10초 뒤 저절로 넘어가고 안 고른 물음은 틀림", async () => {
    const { t, audio } = await startPairedExam();
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    await act(async () => audio.last().finish());
    await waitFor(() => expect(nextButton().textContent).toContain("10초"));
    expect(nextButton().disabled).toBe(true);
    await act(async () => t.tick(10500));
    expect(await screen.findByText("맞힌 문항")).toBeTruthy();
    expect(screen.getByText("2번")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "틀린 1문항 연습하기" }),
    ).toBeTruthy();
  });
});
