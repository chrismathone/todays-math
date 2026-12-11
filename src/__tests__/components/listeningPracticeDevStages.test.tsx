/**
 * 듣기평가 연습 시연의 «단계 바로 가기»(D-166 · 원장님 2026-12-11) — 단계마다 학생의 사건 그대로 빨리 감은 원천을 화면에
 * 붙이면 그 단계의 표지가 보인다. 빨리 감기는 개발 화면만 안다(운영 원천 · 학생 화면 · 학생 API 는 모른다).
 * 🔴 글은 모두 지어낸 것이다(`listeningPracticeScreen` 의 세트).
 */
import { StrictMode } from "react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/listening-practice",
  useSearchParams: () => new URLSearchParams(),
}));

import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import { ListeningPracticeDevClient } from "@/app/dev/listening-practice/DevClient";
import {
  devStageAvailable,
  hasPairStep,
  prepareDevStage,
  PRACTICE_DEV_STAGES,
  type PracticeDevStageId,
} from "@/lib/english/listening/practiceDevStages";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";
import {
  ASSET,
  fakePlayer,
  ITEM,
  practiceHomework,
  practiceSet,
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => localStorage.clear());

/** 지어낸 세트에 한 담화를 같이 쓰는 3 · 4번을 더한다(고2 · 고3 19 · 20번의 꼴) */
function pairSet() {
  const set = practiceSet();
  const shared = (n: number, answer: number) => ({
    ...set.items[0]!,
    itemId: ITEM(n),
    number: n,
    stemKo: `${n}번 물음 — 대화를 듣고 고르시오.`,
    answer,
    audio: { assetId: ASSET, startMs: 12_000, endMs: 18_000 },
    sentences: set.items[0]!.sentences.map((x) => ({
      ...x,
      startMs: x.startMs + 12_000,
      endMs: x.endMs + 12_000,
    })),
  });
  return { ...set, items: [...set.items, shared(3, 1), shared(4, 2)] };
}

const asSets = (sets: unknown[]) => sets as ListeningPracticeSet[];

async function openStage(
  stage: PracticeDevStageId,
  sets: unknown[] = [practiceSet()],
  /** 개발 서버처럼 화면을 두 번 세운다(«시작»을 두 번 부른다) */
  strict = false,
) {
  const t = testClock();
  const audio = fakePlayer(t);
  const prepared = await prepareDevStage({
    stage,
    sets: asSets(sets),
    grade: "middle2",
    homework: practiceHomework(),
    setId: SET_ID,
    number: 1,
    setAudioUrl: (setId, id) => `/media/${setId}/audio/${id}`,
    imageUrl: (setId, version, key) =>
      `/media/${setId}/image/${key}?v=${version}`,
    baseNow: () => t.clock.now(),
  });
  const app = (
    <ListeningPracticeApp
      source={prepared.source}
      player={audio.player}
      clock={t.clock}
      devOpen={prepared.open ?? undefined}
    />
  );
  render(strict ? <StrictMode>{app}</StrictMode> : app);
  return { t, audio, prepared };
}

const Q1 = "1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.";

describe("단계 바로 가기 — 빨리 감은 뒤 화면이 그 단계다", () => {
  it("회차 목록", async () => {
    await openStage("list");
    expect(
      await screen.findByRole("heading", { name: "듣기평가 연습" }),
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("회차 고르기 창 — 판 · 받아쓰기형", async () => {
    await openStage("picker");
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("radio", { name: /실제 기출/ }),
    ).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "심화형" })).toBeTruthy();
  });

  it("듣기", async () => {
    await openStage("listen");
    expect(await screen.findByText("대화를 한 번 들려줍니다.")).toBeTruthy();
  });

  it("문제 — 듣기를 끝낸 판", async () => {
    await openStage("question");
    expect(await screen.findByText(Q1)).toBeTruthy();
    expect(screen.getByRole("button", { name: "확인" })).toBeTruthy();
  });

  it("틀림 안내", async () => {
    await openStage("wrong");
    expect(
      await screen.findByRole("heading", { name: "틀렸습니다" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "다시 듣기 시작" })).toBeTruthy();
  });

  it("다시 듣기 — 첫 번째(해석 없음)", async () => {
    await openStage("relisten");
    expect(await screen.findByText(/다시 듣기 · 1 \/ 3/)).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "해석 보기" })).toBeNull();
  });

  it("다시 듣기 — 두 번째 틀림(해석 켬)", async () => {
    await openStage("relisten2");
    const sw = (await screen.findByRole("checkbox", {
      name: "해석 보기",
    })) as HTMLInputElement;
    expect(sw.checked).toBe(true);
    expect(screen.getByText("주말에 뭐 해?")).toBeTruthy();
  });

  it("받아쓰기 기본형 · 심화형", async () => {
    const basic = await openStage("dictation-basic");
    expect(await screen.findByText("받아쓰기 · 기본형")).toBeTruthy();
    basic.audio.player.stop();
    document.body.innerHTML = "";
    await openStage("dictation-advanced");
    expect(await screen.findByText("받아쓰기 · 심화형")).toBeTruthy();
  });

  it("문항 결과 — 받아쓰기 점수 · 문장별", async () => {
    await openStage("item-end", [practiceSet()], true);
    expect(await screen.findByText("받아쓰기 끝")).toBeTruthy();
    expect(screen.getByText(/가운데 \d+문장/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "문장별 보기" }));
    expect(screen.getByRole("list", { name: "문장별 결과" })).toBeTruthy();
  });

  it("회차 끝 — 모든 문항을 끝낸 기록", async () => {
    await openStage("round-end");
    expect(await screen.findByRole("main", { name: "회차 끝" })).toBeTruthy();
  });

  it("실전 고르기 · 실전 안내", async () => {
    await openStage("exam-picker");
    expect(
      await screen.findByRole("dialog", { name: "실전처럼" }),
    ).toBeTruthy();
    document.body.innerHTML = "";
    await openStage("exam-intro");
    expect(
      await screen.findByRole("list", { name: "실전처럼 규칙" }),
    ).toBeTruthy();
  });

  it("실전 진행 — 남색 · 첫 물음", async () => {
    await openStage("exam");
    const run = await screen.findByRole("region", { name: "실전처럼" });
    expect(run.getAttribute("data-tone")).toBe("navy");
    expect(within(run).getByText(Q1)).toBeTruthy();
  });

  it("한 화면 두 물음 — 담화를 같이 쓰는 걸음까지", async () => {
    expect(hasPairStep(asSets([practiceSet()])[0]!)).toBe(false);
    expect(hasPairStep(asSets([pairSet()])[0]!)).toBe(true);
    await expect(openStage("exam-pair")).rejects.toThrow(/두 물음이 없습니다/);
    document.body.innerHTML = "";
    await openStage("exam-pair", [pairSet()]);
    const run = await screen.findByRole("region", { name: "실전처럼" });
    expect(within(run).getByText(/^3\. 3번 물음/)).toBeTruthy();
    expect(within(run).getByText(/^4\. 4번 물음/)).toBeTruthy();
  });

  it("실전 결과 — 홀수 번호는 틀린 채로 끝났다", async () => {
    await openStage("exam-end");
    const end = await screen.findByRole("main", { name: "실전처럼 끝" });
    expect(
      within(end).getByRole("button", { name: "틀린 1문항 연습하기" }),
    ).toBeTruthy();
  });

  it("틀린 문항 연습 — 남색 다시 듣기", async () => {
    await openStage("exam-wrong");
    expect(await screen.findByText(/1번 · 다시 듣기 · 1 \/ 3/)).toBeTruthy();
    const section = screen.getByRole("region", { name: "1번 문항" });
    expect(section.getAttribute("data-tone")).toBe("navy");
  });

  it("숙제 시작 · 숙제 받아쓰기 다시", async () => {
    await openStage("homework");
    const first = await screen.findByRole("region", { name: "1번 문항" });
    expect(within(first).getByText("숙제")).toBeTruthy();
    expect(within(first).getByText("대화를 한 번 들려줍니다.")).toBeTruthy();
    document.body.innerHTML = "";
    await openStage("homework-dictation-retry");
    expect(await screen.findByText("받아쓰기 · 다시")).toBeTruthy();
  });

  it("두 물음은 그 걸음이 있는 세트에서만 열린다", () => {
    const plain = asSets([practiceSet()])[0];
    expect(devStageAvailable("exam-pair", plain, null)).toBe(false);
    expect(devStageAvailable("homework", plain, null)).toBe(false);
    expect(devStageAvailable("exam", plain, null)).toBe(true);
  });
});

describe("단계 띠(개발 화면)", () => {
  it("단계를 전부 늘어놓고, 누르면 주소에 stage= · 지금 단계 표시", async () => {
    // 개발 화면은 실제 재생기를 쓴다 — jsdom 에는 재생이 없다
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() =>
      Promise.reject(new DOMException("blocked", "NotAllowedError")),
    );
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    window.history.replaceState(null, "", "/dev/listening-practice");
    render(
      <ListeningPracticeDevClient
        sets={asSets([practiceSet()])}
        labels={{}}
        grade="middle2"
        originNote=""
        skipped={[]}
        startSetId={null}
        startNo={null}
      />,
    );
    const bar = screen.getByRole("navigation", {
      name: "개발 · 단계 바로 가기",
    });
    for (const stage of PRACTICE_DEV_STAGES)
      expect(
        within(bar).getByRole("button", {
          name: new RegExp(`${stage.label}$`),
        }),
      ).toBeTruthy();
    await act(async () => {
      fireEvent.click(within(bar).getByRole("button", { name: /틀림 안내$/ }));
    });
    expect(
      await screen.findByRole("heading", { name: "틀렸습니다" }),
    ).toBeTruthy();
    expect(new URLSearchParams(window.location.search).get("stage")).toBe(
      "wrong",
    );
    expect(
      within(bar)
        .getByRole("button", { name: /틀림 안내$/ })
        .getAttribute("aria-current"),
    ).toBe("step");
  });
});

describe("운영 울타리 — 빨리 감기는 개발 화면만 안다", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? files(path) : [path];
    });

  it("단계 파일을 부르는 곳은 개발 화면(src/app/dev)과 시험뿐", () => {
    const callers = files("src")
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .filter((f) => readFileSync(f, "utf8").includes("practiceDevStages"))
      .filter(
        (f) =>
          !f.startsWith(join("src", "app", "dev")) &&
          !f.startsWith(join("src", "__tests__")) &&
          !f.endsWith("practiceDevStages.ts"),
      );
    expect(callers).toEqual([]);
  });

  it("운영 원천 · 학생 화면은 빨리 감기 · devOpen 을 모른다", () => {
    for (const f of [
      "src/lib/english/listening/practiceLocalSource.ts",
      "src/components/learn/english-listening/practice/httpPracticeSource.ts",
      "src/components/learn/english-listening/practice/ListeningPracticePage.tsx",
      ...files("src/app/learn"),
      ...files("src/app/api/english/listening/practice"),
    ])
      expect(readFileSync(f, "utf8"), f).not.toMatch(/devOpen|prepareDevStage/);
    const local = createLocalPracticeSource({
      sets: [practiceSet()],
      setAudioUrl: () => "",
      imageUrl: () => "",
    });
    expect(Object.keys(local).filter((k) => /stage|dev|fast/i.test(k))).toEqual(
      [],
    );
  });
});
