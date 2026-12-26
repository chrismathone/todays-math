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
  PracticeSourceError,
  type PracticeSource,
} from "@/components/learn/english-listening/practice/source";
import {
  ASSET,
  fakePlayer,
  flaky,
  ITEM,
  practiceSet,
  practiceSource,
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => localStorage.clear());

/** 기다리던 일(실패한 전송의 catch)이 화면 시계에 타이머를 건 뒤에 시계를 민다 */
async function later(t: ReturnType<typeof testClock>, ms: number) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    t.tick(ms);
  });
}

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
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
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

/** 망이 흔들리는 원천으로 실전을 연다 — `edit` 로 원천을 바꿔 끼운다(매체 거절 · 서버 시각) */
async function startFlakyExam(
  setup?: (net: ReturnType<typeof flaky>, base: PracticeSource) => void,
  edit?: (source: PracticeSource) => PracticeSource,
) {
  const t = testClock();
  const audio = fakePlayer(t);
  const base = practiceSource(t);
  const net = flaky(base);
  setup?.(net, base);
  const source = edit ? edit(net.source) : net.source;
  const view = render(
    <ListeningPracticeApp
      source={source}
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
  return { t, audio, net, view, source };
}
const STEP1 = "1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.";
const STEP2 = "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.";
const radio = (name: RegExp) =>
  screen.getByRole("radio", { name }) as HTMLInputElement;

describe("실전처럼 — 보내기 실패 · 음원 실패(검토 F4 · F5 · B2 · F10)", () => {
  it("답 전송이 망 오류면 1 · 2 · 4초 뒤 다시 — 끝내 안 되면 고른 표시를 걷고 한 줄(F4)", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("answer", 4, "network"),
    );
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    fireEvent.click(radio(/자전거 고치기/));
    expect(radio(/자전거 고치기/).checked).toBe(true);
    await waitFor(() => expect(net.count("answer")).toBe(1));
    for (const ms of [1000, 2000, 4000]) {
      const before = net.count("answer");
      await later(t, ms);
      await waitFor(() => expect(net.count("answer")).toBe(before + 1));
    }
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("답을 보내지 못했습니다. 다시 골라 주세요.");
    await waitFor(() => expect(radio(/자전거 고치기/).checked).toBe(false));
    expect(nextButton().disabled).toBe(true);
    // 다시 고르면 들어간다 · 알림은 걷힌다
    fireEvent.click(radio(/자전거 고치기/));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("답이 들어갔는데 응답만 잃었으면 — 다시 보내 엇갈림을 다시 읽고 고른 채 조용히(F4)", async () => {
    const { t, net } = await startFlakyExam((n) => n.fail("answer", 1, "lost"));
    fireEvent.click(radio(/자전거 고치기/));
    await waitFor(() => expect(net.count("answer")).toBe(1));
    await later(t, 1000);
    await waitFor(() => expect(net.count("answer")).toBe(2));
    await later(t, 8000);
    expect(net.count("answer")).toBe(2);
    expect(radio(/자전거 고치기/).checked).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("손으로 누른 «다음»이 끝내 안 가도 저절로 넘기기는 살아 있다(F4)", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("next", 4, "network"),
    );
    fireEvent.click(radio(/자전거 고치기/));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    await waitFor(() => expect(net.count("next")).toBe(1));
    for (const ms of [1000, 2000, 4000]) {
      const before = net.count("next");
      await later(t, ms);
      await waitFor(() => expect(net.count("next")).toBe(before + 1));
    }
    expect(screen.getByText(/1\. 대화를 듣고/)).toBeTruthy();
    // 소리가 끝나고 10초 — 저절로 넘긴다
    await act(async () => audio.last().finish());
    await later(t, 10_500);
    expect(await screen.findByText(STEP2)).toBeTruthy();
  });

  it("저절로 넘기기가 «이르다»(NOT_YET)면 서버가 말한 남은 ms 뒤에 다시 — 기다리는 값을 쓴다(M8)", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail(
        "next",
        1,
        new PracticeSourceError(409, "NOT_YET", "이르다", undefined, 4000),
      ),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    await waitFor(() => expect(net.count("next")).toBe(1));
    await later(t, 3000);
    expect(net.count("next")).toBe(1);
    await later(t, 1200);
    await waitFor(() => expect(net.count("next")).toBe(2));
    expect(await screen.findByText(STEP2)).toBeTruthy();
  });

  it("다른 창이 마감 1초 전에 답을 저장해도 충돌 뒤 새 판 번호로 저절로 넘긴다", async () => {
    const { t, audio, net, source } = await startFlakyExam();
    await act(async () => audio.last().finish());
    await later(t, 9000);
    const id = net.sent.find((event) => event.type === "played")!.id;
    const first = await source.getExam(id);
    const changed = await source.examEvent(id, first.revision, {
      type: "answer",
      index: 0,
      itemId: ITEM(1),
      choice: 2,
    });
    expect(changed.current).toBe(0);
    await later(t, 1000);
    expect(net.count("next")).toBe(1);
    await later(t, 2500);
    expect(
      net.sent.filter((e) => e.type === "next").map((e) => e.revision),
    ).toEqual([first.revision, changed.revision]);
    expect(await screen.findByText(STEP2)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("넘김이 저장된 뒤 응답과 충돌 확인을 차례로 잃어도 같은 걸음을 한 번만 넘긴다", async () => {
    let reads = 0;
    const { t, audio, net } = await startFlakyExam(
      (n) => n.fail("next", 1, "lost"),
      (source) => ({
        ...source,
        getExam: async (id) => {
          if (++reads === 1) throw new TypeError("Failed to fetch");
          return source.getExam(id);
        },
      }),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    await later(t, 1000);
    expect(reads).toBe(1);
    await later(t, 2500);
    expect(net.count("next")).toBe(3);
    expect(reads).toBe(2);
    expect(await screen.findByText(STEP2)).toBeTruthy();
    await later(t, 5000);
    expect(net.count("next")).toBe(3);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("서버에서 새로 온 거절 코드는 정해진 일곱 번까지만 확인한다", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("next", 8, new PracticeSourceError(409, "UNKNOWN", "미확인")),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    for (let i = 0; i < 6; i++) await later(t, 2500);
    expect(net.count("next")).toBe(7);
    expect(screen.getByRole("alert").textContent).toBe("미확인");
    await later(t, 32_000);
    expect(net.count("next")).toBe(7);
  });

  it.each(["online", "focus", "visibilitychange", "버튼"])(
    "401이 일곱 번 이어져도 %s 복귀 때 같은 걸음을 한 번만 넘긴다",
    async (how) => {
      const { t, audio, net } = await startFlakyExam((n) =>
        n.fail(
          "next",
          7,
          new PracticeSourceError(401, "UNAUTHORIZED", "로그인이 필요합니다."),
        ),
      );
      await act(async () => audio.last().finish());
      await later(t, 10_000);
      for (let i = 0; i < 6; i++) await later(t, 2500);
      expect(net.count("next")).toBe(7);
      await later(t, 5000);
      expect(net.count("next")).toBe(7);
      const retry = screen.getByRole("button", { name: "다시 보내기" });
      await act(async () => {
        if (how === "버튼") fireEvent.click(retry);
        else if (how === "visibilitychange")
          document.dispatchEvent(new Event(how));
        else window.dispatchEvent(new Event(how));
        window.dispatchEvent(new Event("focus"));
      });
      expect(net.count("next")).toBe(8);
      expect(screen.queryByText(STEP1)).toBeNull();
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("로그인 확인이 잠깐 실패해도(401 한 번) 저절로 넘기기를 이어 간다", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail(
        "next",
        1,
        new PracticeSourceError(401, "UNAUTHORIZED", "로그인이 필요합니다."),
      ),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    expect(net.count("next")).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
    await later(t, 2500);
    expect(net.count("next")).toBe(2);
    expect(await screen.findByText(STEP2)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("«재생함»(played)이 끝내 안 가면 한 줄 + [듣기 시작] — 누르면 «재생함»부터 보내고 튼다(F5)", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("played", 4, "server"),
    );
    for (const ms of [1000, 2000, 4000]) {
      const before = net.count("played");
      await later(t, ms);
      await waitFor(() => expect(net.count("played")).toBe(before + 1));
    }
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("대화를 시작하지 못했습니다.");
    expect(audio.plays).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "듣기 시작" }));
    await waitFor(() => expect(audio.plays).toHaveLength(1));
    expect(net.count("played")).toBe(5);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("음원을 못 받았으면 한 줄 + [다시 듣기](같은 걸음 다시 · B2)", async () => {
    const { audio } = await startFlakyExam();
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    const clip = { ...audio.last() };
    await act(async () => audio.last().fail("stalled"));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "음원을 받지 못했습니다.",
    );
    fireEvent.click(screen.getByRole("button", { name: "다시 듣기" }));
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    expect(audio.last()).toMatchObject({
      url: clip.url,
      startMs: clip.startMs,
      endMs: clip.endMs,
    });
  });

  it("서버가 그 걸음의 음원을 막았으면(409 ALREADY_PLAYED) 까닭 한 줄만 — [다시 듣기] 없음(B2)", async () => {
    const { audio } = await startFlakyExam(undefined, (source) => ({
      ...source,
      mediaProblem: async () =>
        new PracticeSourceError(409, "ALREADY_PLAYED", "지남"),
    }));
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().fail("error"));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "이 문항의 대화는 다시 들을 수 없습니다.",
    );
    expect(screen.queryByRole("button", { name: "다시 듣기" })).toBeNull();
  });

  it("«다음» 앞에 줄 선 답이 시간으로 «넘어갔다»(MOVED_ON)를 받아도 — 손으로 넘긴 걸음이라 알리지 않는다(F10 · 2차 S2-5 N16)", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { t, net } = await startFlakyExam(undefined, (source) => ({
      ...source,
      examEvent: async (id, revision, event) => {
        if (event.type === "answer") await gate;
        return source.examEvent(id, revision, event);
      },
    }));
    fireEvent.click(radio(/자전거 고치기/));
    // 답이 가는 사이에 «다음» — 그 뒤 서버 마감(재생 + 6초 + 10초)이 지나 답이 늦는다
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    t.advance(30_000);
    await act(async () => release());
    expect(await screen.findByText(STEP2)).toBeTruthy();
    await later(t, 0);
    expect(net.count("answer")).toBe(1);
    expect(net.count("next")).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("실전 넘기기가 영구 거절되면 첫 응답에서 멈춘다", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("next", 10, new PracticeSourceError(409, "LATE_CLOSED", "마감")),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    await later(t, 32_000);
    expect(net.count("next")).toBe(1);
    expect(screen.queryByRole("button", { name: "다시 보내기" })).toBeNull();
    await act(async () => {
      window.dispatchEvent(new Event("online"));
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(net.count("next")).toBe(1);
  });

  it("저절로 넘기기가 끝내 안 가면(망이 1분 넘게 끊김) 한 줄 + [다시 보내기] · 망이 돌아오면(online) 다시 보낸다(2차 S2-3)", async () => {
    // 저절로 넘기기 7번 × 보내기마다 4번(처음 + 1 · 2 · 4초)
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("next", 28, "network"),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    for (let i = 0; i < 120 && !screen.queryByRole("alert"); i++)
      await later(t, 1000);
    expect(net.count("next")).toBe(28);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("다음 문항으로 넘어가지 못했습니다.");
    expect(
      within(alert).getByRole("button", { name: "다시 보내기" }),
    ).toBeTruthy();
    // 더는 혼자 보내지 않는다
    await later(t, 30_000);
    expect(net.count("next")).toBe(28);
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    // 그동안 서버는 시간으로 뒤 걸음까지 넘겼다 — 받은 상태로 간다(첫 걸음을 떠난다)
    await waitFor(() => expect(net.count("next")).toBe(29));
    await waitFor(() => expect(screen.queryByText(STEP1)).toBeNull());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("끝내 안 간 저절로 넘기기는 [다시 보내기]로도 다시 — 처음부터 되보내기(2차 S2-3)", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("next", 30, "network"),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    for (let i = 0; i < 120 && !screen.queryByRole("alert"); i++)
      await later(t, 1000);
    expect(net.count("next")).toBe(28);
    fireEvent.click(screen.getByRole("button", { name: "다시 보내기" }));
    expect(screen.queryByRole("alert")).toBeNull();
    // 남은 실패 둘 — 1 · 2초 뒤 되보내기로 들어간다
    await waitFor(() => expect(net.count("next")).toBe(29));
    await later(t, 1000);
    await waitFor(() => expect(net.count("next")).toBe(30));
    await later(t, 2000);
    await waitFor(() => expect(screen.queryByText(STEP1)).toBeNull());
  });

  it("저절로 넘기기가 거절(4xx)로 끝내 안 가면 서버의 까닭 한 줄 — [다시 보내기] 없음(2차 S2-3)", async () => {
    const { t, audio, net } = await startFlakyExam((n) =>
      n.fail("next", 7, new PracticeSourceError(403, "FORBIDDEN", "막힘")),
    );
    await act(async () => audio.last().finish());
    await later(t, 10_000);
    for (let i = 0; i < 60 && !screen.queryByRole("alert"); i++)
      await later(t, 1000);
    expect(net.count("next")).toBe(1);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("막힘");
    expect(within(alert).queryByRole("button")).toBeNull();
  });

  it("일곱 번째 저절로 넘기기 실패에 걸음이 이미 넘어갔으면(실린 상태) 줄을 띄우지 않는다 · 망이 돌아와도 옛 걸음을 다시 보내지 않는다(3차 3S2 S1)", async () => {
    let nexts = 0;
    let moved: Awaited<ReturnType<PracticeSource["getExam"]>> | undefined;
    const { t, audio, net } = await startFlakyExam(undefined, (source) => ({
      ...source,
      examEvent: async (id, revision, event) => {
        if (event.type !== "next") return source.examEvent(id, revision, event);
        nexts++;
        // 첫 번째는 서버에 닿아 넘어갔지만 응답을 잃었다 — 그 상태를 쥐어 두고, 일곱 번째 거절에 실어 보낸다
        if (nexts === 1) moved = await source.examEvent(id, revision, event);
        // 일곱 번째는 다시 보낼 만한 거절(«이르다») — 줄에 [다시 보내기] · `online` 손이 붙는 갈래
        throw nexts === 7
          ? new PracticeSourceError(409, "TOO_EARLY", "막힘", moved)
          : new PracticeSourceError(409, "NOT_YET", "이르다", undefined, 1000);
      },
    }));
    await act(async () => audio.last().finish());
    for (let i = 0; i < 200 && nexts < 7; i++) await later(t, 500);
    expect(nexts).toBe(7);
    expect(await screen.findByText(STEP2)).toBeTruthy();
    expect(screen.queryByText("다음 문항으로 넘어가지 못했습니다.")).toBeNull();
    expect(screen.queryByText("막힘")).toBeNull();
    await act(async () => window.dispatchEvent(new Event("online")));
    for (let i = 0; i < 5; i++) await later(t, 100);
    expect(nexts).toBe(7);
    // 서버에 닿은 «다음»은 일곱 번째 안에서 상태를 지은 한 번뿐
    expect(net.count("next")).toBe(1);
  });

  /** 대화(6초)를 `at` ms 째 듣다가 밖에서 멈춤 — 마감은 재생 + 6초 + 10초 */
  async function pauseAt(
    at: number,
    edit?: Parameters<typeof startFlakyExam>[1],
  ) {
    const opened = await startFlakyExam(undefined, edit);
    const { t, audio } = opened;
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => {
      t.advance(at);
      audio.last().progress(at);
      audio.last().fail("paused");
    });
    expect((await screen.findByRole("alert")).textContent).toBe(
      "소리가 멈췄습니다.",
    );
    return opened;
  }
  const view = () => document.body;
  const resumeButton = () =>
    screen.queryByRole("button", { name: "이어 듣기" });

  it("소리가 밖에서 멈추면(3차 3F1) 단추는 서버 마감까지 실제 남은 초 — 10초에 서지 않고 준다 · 띠도", async () => {
    const { t } = await pauseAt(500);
    fireEvent.click(radio(/자전거 고치기/));
    const fill = () =>
      parseFloat(
        (view().querySelector('[data-fill="true"]') as HTMLElement).style.width,
      );
    // 마감까지 15.5초 — 10초 상한 없이 · 띠는 멈춘 때부터 마감까지(멈춘 때 0)
    await waitFor(() => expect(nextButton().textContent).toContain("16초"));
    expect(fill()).toBe(0);
    await act(async () => t.tick(1000));
    expect(nextButton().textContent).toContain("15초");
    await act(async () => t.tick(5000));
    expect(nextButton().textContent).toContain("10초");
    // 15.5초 가운데 6초 — 39%
    expect(fill()).toBe(39);
    expect(
      screen.queryByRole("button", { name: /다시 듣기|듣기 시작/ }),
    ).toBeNull();
  });

  it("멈춘 지 5초 안쪽(4.9초)이면 [이어 듣기] — 멈춘 자리부터 끝까지 이어 튼다 · 줄을 거둔다(3F1 · 리드 (나))", async () => {
    const { t, audio } = await pauseAt(2000);
    await act(async () => t.tick(4900));
    fireEvent.click(resumeButton()!);
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    expect([audio.last().startMs, audio.last().endMs]).toEqual([
      audio.plays[0]!.startMs + 2000,
      audio.plays[0]!.endMs,
    ]);
    expect(audio.plays[1]!.url).toBe(audio.plays[0]!.url);
    expect(screen.queryByRole("alert")).toBeNull();
    // 다시 트는 동안에는 초를 세지 않는다 — 끝나면 10초
    expect(nextButton().textContent).not.toContain("초");
    await act(async () => audio.last().finish());
    await waitFor(() => expect(nextButton().textContent).toContain("10초"));
  });

  /** 지금 재생을 `ms` 더 듣고 다시 밖에서 멈춤 */
  async function pauseAgain(
    t: ReturnType<typeof testClock>,
    audio: ReturnType<typeof fakePlayer>,
    ms: number,
  ) {
    await act(async () => {
      t.advance(ms);
      audio.last().progress(ms);
      audio.last().fail("paused");
    });
  }

  it("둘째 멈춤 — [이어 듣기]는 서버 음원 창(첫 재생 + 대화 + 5초) 안에 남은 소리를 다 틀 수 있을 때만(4차 4F1 탐침 차례)", async () => {
    const { t, audio } = await pauseAt(1000);
    await act(async () => t.tick(4900));
    fireEvent.click(resumeButton()!);
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    // 1초 더 듣고(2초 자리) 다시 멈춤 — 재생 뒤 6.9초 · 남은 소리 4초 · 창 끝 11초 → 0.1초만 남았다
    await pauseAgain(t, audio, 1000);
    expect(resumeButton()).not.toBeNull();
    await act(async () => t.tick(4900));
    // 탐침의 자리(재생 뒤 11.8초) — 창 밖이라 단추 없음 · 한 줄 · 서버 마감까지 남은 초
    expect(resumeButton()).toBeNull();
    expect(screen.getByRole("alert").textContent).toBe("소리가 멈췄습니다.");
    expect(nextButton().textContent).toContain("5초");
    expect(audio.plays).toHaveLength(2);
  });

  it("창 끝 경계 — 둘째 멈춤에서 남은 소리가 창 끝에 닿기 직전까지만 단추 · 띠는 멈출 때마다 0 부터(4F1 · 4S1 V3)", async () => {
    const { t, audio } = await pauseAt(1000);
    await act(async () => t.tick(4500));
    fireEvent.click(resumeButton()!);
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    fireEvent.click(radio(/자전거 고치기/));
    // 재생 뒤 6.5초 · 들은 자리 2초 → 남은 소리 4초 · 창 끝 11초 → 단추는 7초까지(멈춘 뒤 0.5초 — 앞서 4.5초 멈췄다)
    await pauseAgain(t, audio, 1000);
    const fill = () =>
      parseFloat(
        (document.body.querySelector('[data-fill="true"]') as HTMLElement).style
          .width,
      );
    // 마감(16초)까지 9.5초 남았다(10초보다 짧다) — 띠는 여기서 0
    expect(fill()).toBe(0);
    await act(async () => t.tick(250));
    expect(resumeButton()).not.toBeNull();
    // 9.5초 가운데 0.25초 — 3%
    expect(fill()).toBe(3);
    await act(async () => t.tick(300));
    expect(resumeButton()).toBeNull();
  });

  it("서버 시계가 4초 늦은 판 — 창 끝 · 띠는 서버 시각 차로 잰다(4S1 V4 — N19 꼴)", async () => {
    const back = (iso: string | null) =>
      iso && new Date(Date.parse(iso) - 4000).toISOString();
    type Exam = Awaited<ReturnType<PracticeSource["getExam"]>>;
    const shift = (v: Exam): Exam => ({
      ...v,
      serverNow: back(v.serverNow)!,
      startedAt: back(v.startedAt)!,
      deadline: back(v.deadline),
    });
    const { t } = await pauseAt(500, (source) => ({
      ...source,
      startExam: async (id) => shift(await source.startExam(id)),
      getExam: async (id) => shift(await source.getExam(id)),
      examEvent: async (...a) => shift(await source.examEvent(...a)),
    }));
    fireEvent.click(radio(/자전거 고치기/));
    // 남은 소리 5.5초 · 창 끝(기기 시각으로) 11초 → 단추는 멈춘 뒤 5초까지
    await act(async () => t.tick(4750));
    expect(resumeButton()).not.toBeNull();
    // 띠 — 멈춘 때 마감까지 15.5초 가운데 4.75초 · 31%
    expect(
      parseFloat(
        (document.body.querySelector('[data-fill="true"]') as HTMLElement).style
          .width,
      ),
    ).toBe(31);
    await act(async () => t.tick(350));
    expect(resumeButton()).toBeNull();
  });

  it("멈춘 지 5초가 지나면(5.1초) [이어 듣기]를 거두고 한 줄만 — 남은 초는 서버 마감대로 세고 저절로 넘긴다", async () => {
    // 2.01초 — 창이 닫히는 때(멈춘 + 5초)가 화면의 250ms 갱신 틈 사이에 끼게
    const { t, audio } = await pauseAt(2010);
    await act(async () => t.tick(4900));
    expect(resumeButton()).not.toBeNull();
    await act(async () => t.tick(200));
    expect(resumeButton()).toBeNull();
    expect(screen.getByRole("alert").textContent).toBe("소리가 멈췄습니다.");
    // 마감은 재생 + 16초 — 지금 7.11초째
    expect(nextButton().textContent).toContain("9초");
    expect(audio.plays).toHaveLength(1);
    await later(t, 9500);
    expect(await screen.findByText(STEP2)).toBeTruthy();
  });

  it("«다음 문항»을 보낸 뒤 응답 전에는 그 걸음의 숫자 키 · 보기가 듣지 않는다 — 틀린 «시간이 지나» 알림 없음(F10)", async () => {
    const { net } = await startFlakyExam();
    fireEvent.click(radio(/자전거 고치기/));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    fireEvent.keyDown(window, { key: "3" });
    fireEvent.click(radio(/과제하기/));
    expect(radio(/과제하기/).checked).toBe(false);
    expect(await screen.findByText(STEP2)).toBeTruthy();
    expect(net.count("answer")).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("실전처럼 — 서버 시각 · 다시 열기(검토 S2 · S1)", () => {
  it("응답에 서버 시각이 실리면 경과는 서버 시각으로 잰다(기기 시계가 5초 늦어도)", async () => {
    // 서버 시계가 기기보다 5초 앞선다 — 모든 실전 응답의 serverNow 가 같은 차(운영과 같다)
    const shift = (view: Awaited<ReturnType<PracticeSource["getExam"]>>) => ({
      ...view,
      serverNow: new Date(Date.parse(view.serverNow) + 5000).toISOString(),
    });
    const { audio } = await startFlakyExam(undefined, (source) => ({
      ...source,
      startExam: async (setId) => shift(await source.startExam(setId)),
      getExam: async (id) => shift(await source.getExam(id)),
      examEvent: async (...a) => shift(await source.examEvent(...a)),
    }));
    expect(screen.getByText("경과 0:05")).toBeTruthy();
    // «재생함» 응답이 온 뒤에도 같은 차
    await waitFor(() => expect(audio.plays).toHaveLength(1));
    expect(screen.getByText("경과 0:05")).toBeTruthy();
  });

  it("음성 끝을 모르는 화면(다시 연 실전)은 서버 마감을 «서버의 지금»과 견준다 — 서버 시계가 4초 늦어도 10초", async () => {
    const t = testClock();
    const base = practiceSource(t);
    const back = (iso: string | null) =>
      iso && new Date(Date.parse(iso) - 4000).toISOString();
    type Exam = Awaited<ReturnType<PracticeSource["getExam"]>>;
    const shift = (v: Exam): Exam => ({
      ...v,
      serverNow: back(v.serverNow)!,
      startedAt: back(v.startedAt)!,
      deadline: back(v.deadline),
    });
    const source: PracticeSource = {
      ...base,
      startExam: async (id) => shift(await base.startExam(id)),
      getExam: async (id) => shift(await base.getExam(id)),
      examEvent: async (...a) => shift(await base.examEvent(...a)),
    };
    const first = fakePlayer(t);
    const view = render(
      <ListeningPracticeApp
        source={source}
        player={first.player}
        clock={t.clock}
      />,
    );
    const card = async () =>
      (await screen.findByRole("heading", { name: "실전처럼" })).closest("div")!
        .parentElement!;
    fireEvent.click(within(await card()).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "실전처럼" });
    fireEvent.click(within(dialog).getByRole("radio", { name: /2026 봄/ }));
    fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "다음" }));
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await waitFor(() => expect(first.plays.at(-1)?.settled).toBe(false));
    await act(async () => first.last().finish());
    await later(t, 0);
    view.unmount();
    const second = fakePlayer(t);
    render(
      <ListeningPracticeApp
        source={source}
        player={second.player}
        clock={t.clock}
      />,
    );
    fireEvent.click(
      await within(await card()).findByRole("button", { name: "이어 하기" }),
    );
    await screen.findByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.");
    expect(nextButton().textContent).toContain("10초");
  });

  it("실전 끝 «걸린 시간»도 서버 시각으로 — 서버 시계가 2분 늦어도 2분을 더 세지 않는다(2차 S2-5 N19)", async () => {
    type Exam = Awaited<ReturnType<PracticeSource["getExam"]>>;
    const back = (iso: string | null) =>
      iso && new Date(Date.parse(iso) - 120_000).toISOString();
    const shift = (v: Exam): Exam => ({
      ...v,
      serverNow: back(v.serverNow)!,
      startedAt: back(v.startedAt)!,
      deadline: back(v.deadline),
    });
    await startFlakyExam(undefined, (source) => ({
      ...source,
      startExam: async (id) => shift(await source.startExam(id)),
      getExam: async (id) => shift(await source.getExam(id)),
      examEvent: async (...a) => shift(await source.examEvent(...a)),
    }));
    fireEvent.click(radio(/자전거 고치기/));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    await screen.findByText(STEP2);
    fireEvent.click(radio(/③/));
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    const tile = (await screen.findByText("걸린 시간")).parentElement!;
    expect(tile.querySelector("b")!.textContent).toBe("1분");
  });

  it("다른 기기에서 열린 실전을 다시 시작하면(서버가 열린 판을 돌려준다) 이미 튼 걸음은 다시 틀지 않는다 · «재생함»도 다시 안 보낸다(M9)", async () => {
    const t = testClock();
    const net = flaky(practiceSource(t));
    const source = net.source;
    const first = fakePlayer(t);
    const open = async (player: ReturnType<typeof fakePlayer>) => {
      const view = render(
        <ListeningPracticeApp
          source={source}
          player={player.player}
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
      await screen.findByText(
        "1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.",
      );
      return view;
    };
    const view = await open(first);
    await waitFor(() => expect(first.plays).toHaveLength(1));
    view.unmount();
    // 이 기기의 표지가 없다 — 고르기 창 → 시작으로 연다
    localStorage.clear();
    const second = fakePlayer(t);
    await open(second);
    await later(t, 1000);
    expect(second.plays).toHaveLength(0);
    // 서버가 둘째 «재생함»을 막아 주더라도 화면이 보내지 않는다(검토 M9 — 서버 덕에 안 보이던 것)
    expect(net.count("played")).toBe(1);
  });
});

describe("열린 실전의 표지(검토 S9)", () => {
  it("실전 도중 화면을 닫았다 다시 열면 목록의 «실전처럼»이 «이어 하기» — 누르면 고르기 없이 그 실전으로 · 끝나면 표지는 걷힌다", async () => {
    const t = testClock();
    const source = practiceSource(t);
    const first = fakePlayer(t);
    const view = render(
      <ListeningPracticeApp
        source={source}
        player={first.player}
        clock={t.clock}
      />,
    );
    const card = async () =>
      (await screen.findByRole("heading", { name: "실전처럼" })).closest("div")!
        .parentElement!;
    fireEvent.click(within(await card()).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "실전처럼" });
    fireEvent.click(within(dialog).getByRole("radio", { name: /2026 봄/ }));
    fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "다음" }));
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await screen.findByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.");
    view.unmount();

    const second = fakePlayer(t);
    const again = render(
      <ListeningPracticeApp
        source={source}
        player={second.player}
        clock={t.clock}
      />,
    );
    const resume = await within(await card()).findByRole("button", {
      name: "이어 하기",
    });
    expect((await card()).textContent).toContain("2026 봄 · 중2 · 실제 기출");
    fireEvent.click(resume);
    expect(
      await screen.findByText(
        "1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(second.plays).toHaveLength(0);
    // 두 걸음을 다 넘겨 끝낸다 → 목록으로 돌아가면 다시 «열기»
    for (const step of [/자전거 고치기/, /.+/]) {
      const radios = screen.getAllByRole("radio");
      fireEvent.click(
        radios.find((r) =>
          step.test(
            r.getAttribute("aria-label") ??
              r.closest("label")?.textContent ??
              "",
          ),
        ) ?? radios[0]!,
      );
      await waitFor(() => expect(nextButton().disabled).toBe(false));
      fireEvent.click(nextButton());
      await later(t, 0);
    }
    fireEvent.click(
      await screen.findByRole("button", { name: "회차 목록으로" }),
    );
    expect(
      await within(await card()).findByRole("button", { name: "열기" }),
    ).toBeTruthy();
    again.unmount();
  });

  it("표지는 학생마다 — 공용 PC 에서 다른 학생이 열어도 앞 학생의 판을 묻거나 걷지 않는다(2차 S2-4)", async () => {
    const t = testClock();
    const base = practiceSource(t);
    const asked: string[] = [];
    const source: PracticeSource = {
      ...base,
      getExam: async (id) => {
        asked.push(id);
        return base.getExam(id);
      },
    };
    const card = async () =>
      (await screen.findByRole("heading", { name: "실전처럼" })).closest("div")!
        .parentElement!;
    const open = (owner: string) =>
      render(
        <ListeningPracticeApp
          source={source}
          player={fakePlayer(t).player}
          clock={t.clock}
          owner={owner}
        />,
      );
    const a = open("student-a");
    fireEvent.click(within(await card()).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "실전처럼" });
    fireEvent.click(within(dialog).getByRole("radio", { name: /2026 봄/ }));
    fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "다음" }));
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await screen.findByText(STEP1);
    a.unmount();

    const b = open("student-b");
    expect(
      await within(await card()).findByRole("button", { name: "열기" }),
    ).toBeTruthy();
    await later(t, 0);
    expect(asked).toEqual([]);
    b.unmount();

    open("student-a");
    expect(
      await within(await card()).findByRole("button", { name: "이어 하기" }),
    ).toBeTruthy();
  });
});
