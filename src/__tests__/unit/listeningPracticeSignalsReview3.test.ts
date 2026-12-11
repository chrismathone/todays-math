// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 3차 검토(signals-review.md «3차» · B0 F2 S3)의 반영을 무는 시험(순수 함수 쪽 — 3S3). 지어낸 문장
 * «I bought a new backpack yesterday.»(심화형).
 *
 *  - P2(검토 탐침): 한 화면에서 i · bough 를 치고 마지막 글자를 틀린 채 넘김(커서 bought · 5) — 넘김은 bought. 틀린 키는 «친
 *    자리»가 아니다(변이 A4 를 문다).
 *  - 커서 없는 꾸러미의 어림: 반쯤 친 낱말 뒤 넘김 — 그 낱말. 지운 뒤 다시 친 글자도 자리로 센다(같은 자리를 두 번 맞게 친 것은
 *    한 번 — 옛 어림은 맞은 키의 수를 세어 bought 를 «다 침»으로 읽고 a 를 넘김으로 냈다).
 */
import { describe, expect, it } from "vitest";
import {
  runSignals,
  type RunSignalInput,
} from "@/lib/english/listening/practice/signals/runSignals";
import {
  itemContext,
  keys,
  nextUuid,
  screen,
} from "../helpers/listeningPracticeSignals";

const ITEM = itemContext(1, "reply", 2);
const run = (rows: RunSignalInput["rows"]) =>
  runSignals({
    runId: nextUuid(),
    itemId: ITEM.itemId,
    finished: true,
    dictationForm: "advanced",
    item: ITEM,
    state: { answers: [1, 2], key: 2, carried: false },
    rows,
  });
const spell = (slot: number, text: string, from: number, startPos = 0) =>
  keys(
    1,
    slot,
    text.split("").map((ch, i): [number, string] => [from + i * 200, ch]),
    startPos,
  );
const skippedOf = (r: ReturnType<typeof run>) =>
  r.dictation[0]!.words.filter((w) => w.skipped).map((w) => w.text);

describe("3S3 — 2F1 의 두 갈래를 행동 시험으로", () => {
  it("P2 — 마지막 글자를 틀린 채 넘김: 넘김은 bought(틀린 키는 친 자리가 아니다)", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(1, "bough", 1_800),
        ...keys(1, 1, [[3_000, "x", false, "t"]], 5),
        { type: "skip", t: 4_000, s: 1, via: "button", slot: 1, pos: 5 },
      ]),
    ]);
    expect(skippedOf(r)).toEqual(["bought"]);
    expect(r.dictation[0]!.words[1]).toMatchObject({
      keys: 6,
      okLetters: 5,
      wrong: 1,
    });
  });

  it("커서 없는 꾸러미 — 반쯤 친 낱말 뒤 넘김: 어림은 그 낱말(bought)", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(1, "bo", 1_800),
        { type: "skip", t: 3_000, s: 1, via: "button" },
      ]),
    ]);
    expect(skippedOf(r)).toEqual(["bought"]);
  });

  it("커서 없는 꾸러미 — bou 를 지우고 다시 bou: 같은 자리는 한 번 · 어림은 bought(a 가 아니다)", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(1, "bou", 1_800),
        { type: "erase", t: 2_600, s: 1, slot: 1, pos: 2 },
        { type: "erase", t: 2_700, s: 1, slot: 1, pos: 1 },
        { type: "erase", t: 2_800, s: 1, slot: 1, pos: 0 },
        ...spell(1, "bou", 3_000),
        { type: "skip", t: 5_000, s: 1, via: "button" },
      ]),
    ]);
    expect(skippedOf(r)).toEqual(["bought"]);
    // 커서를 실은 꾸러미도 같은 낱말
    const sc2 = screen();
    const withCursor = run([
      sc2.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(1, "bou", 1_800),
        { type: "erase", t: 2_600, s: 1, slot: 1, pos: 2 },
        { type: "erase", t: 2_700, s: 1, slot: 1, pos: 1 },
        { type: "erase", t: 2_800, s: 1, slot: 1, pos: 0 },
        ...spell(1, "bou", 3_000),
        { type: "skip", t: 5_000, s: 1, via: "button", slot: 1, pos: 3 },
      ]),
    ]);
    expect(skippedOf(withCursor)).toEqual(["bought"]);
  });
});
