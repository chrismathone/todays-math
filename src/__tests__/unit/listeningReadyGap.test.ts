/** 과제에 쓰기 전에 더 채울 것 — 앞의 것부터 하나만 알린다(`listeningReadyGap`). */
import { describe, expect, it } from "vitest";
import { listeningReadyGap } from "@/components/english/listening/listeningDraft";
import type { ListeningDraft } from "@/contracts/englishListeningHttp.contract";
import { englishListeningFixture } from "@/mocks/englishListeningFixture";

const gap = (change: (document: ListeningDraft) => void) => {
  const document = structuredClone(englishListeningFixture()) as ListeningDraft;
  change(document);
  return listeningReadyGap(document);
};

describe("과제에 쓰기 전에 볼 것", () => {
  it("다 갖춘 자료는 걸리지 않는다", () => expect(gap(() => {})).toBeNull());
  it.each<[string, (document: ListeningDraft) => void]>([
    ["사용 권리", (d) => (d.rightsReview = null)],
    ["학생에게 내는 용도", (d) => (d.rights.allowedUses = ["store_original"])],
    ["문항을 하나 이상", (d) => (d.groups = [])],
    ["묶음 1에 음성이 없습니다", (d) => (d.groups[0].audio = null)],
    [
      "음성을 다시 만들어",
      (d) => (d.groups[0].transcript.linesStale = true as const),
    ],
    ["묶음 1에 문항이 없습니다", (d) => (d.groups[0].questions = [])],
    [
      "묶음 1 문항 1의",
      (d) => (d.groups[0].questions[0].answerChoiceId = "없는 보기"),
    ],
    ["빠진 내용", (d) => (d.title = "")],
  ])("%s", (message, change) => expect(gap(change)).toContain(message));
});
