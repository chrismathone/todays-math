import { describe, expect, it } from "vitest";
import { studioPageChoices } from "@/components/unified/studioPageChoices";

/**
 * 원장님 2026-12-08 «우측 쪽수 이동에서 그냥 3/8 이렇게 표현해도 될거같은데? 어차피 파일 이름이 있어».
 * 쪽 고르기의 선택지 — 고른 줄(닫힌 칸)에 보이는 글은 늘 새 쪽 번호 하나다. 원본 파일이 둘 이상일 때만
 * 펼친 목록에서 «어느 파일 몇 쪽인가»를 묶음 머리(optgroup)로 구별한다.
 */
const names = { a: "본문.pdf", b: "서술형.pdf" };
const ref = (sourceId: string, page: number) => ({ sourceId, page });

describe("studioPageChoices — 파일이 하나", () => {
  it("묶음 머리 없이 새 쪽 번호만, 원본 파일 · 쪽은 마우스를 올리면 보이는 title 에 둔다", () => {
    const runs = studioPageChoices(
      [ref("a", 2), ref("a", 3), ref("a", 5)],
      names,
    );
    expect(runs).toHaveLength(1);
    expect(runs[0].label).toBeNull();
    expect(runs[0].items.map((item) => item.text)).toEqual(["1", "2", "3"]);
    expect(runs[0].items.map((item) => item.title)).toEqual([
      "본문.pdf 원본 2쪽",
      "본문.pdf 원본 3쪽",
      "본문.pdf 원본 5쪽",
    ]);
    // 값은 목록 안의 차례 — 지금처럼 `livePages` 의 index
    expect(runs[0].items.map((item) => item.index)).toEqual([0, 1, 2]);
  });

  it("쪽을 빼거나 순서를 바꿔도 고른 줄의 글은 새 번호다", () => {
    const runs = studioPageChoices([ref("a", 4), ref("a", 3)], names);
    expect(runs[0].items.map((item) => item.text)).toEqual(["1", "2"]);
  });
});

describe("studioPageChoices — 파일이 둘 이상", () => {
  it("연달아 같은 파일인 쪽을 한 묶음으로 묶고, 머리에 파일 이름과 원본 쪽을 적는다 — 선택지 글은 그대로 새 번호", () => {
    const runs = studioPageChoices(
      [ref("a", 1), ref("a", 2), ref("a", 3), ref("b", 1)],
      names,
    );
    expect(runs.map((run) => run.label)).toEqual([
      "본문.pdf · 원본 1~3쪽",
      "서술형.pdf · 원본 1쪽",
    ]);
    expect(runs.map((run) => run.items.map((item) => item.text))).toEqual([
      ["1", "2", "3"],
      ["4"],
    ]);
    // index 는 묶음을 넘어 이어진다
    expect(runs[1].items[0].index).toBe(3);
  });

  it("차례가 섞이면 같은 파일도 따로 묶고, 이어지지 않는 원본 쪽은 나눠 적는다", () => {
    const runs = studioPageChoices(
      [ref("a", 2), ref("b", 1), ref("a", 1), ref("a", 5), ref("a", 6)],
      names,
    );
    expect(runs.map((run) => run.label)).toEqual([
      "본문.pdf · 원본 2쪽",
      "서술형.pdf · 원본 1쪽",
      "본문.pdf · 원본 1 · 5~6쪽",
    ]);
    expect(runs.map((run) => run.items.length)).toEqual([1, 1, 3]);
  });

  it("거꾸로 놓인 쪽은 이어진 것으로 세지 않는다", () => {
    const runs = studioPageChoices(
      [ref("a", 4), ref("a", 3), ref("b", 1)],
      names,
    );
    expect(runs[0].label).toBe("본문.pdf · 원본 4 · 3쪽");
  });

  it("파일 이름을 모르면 빈 이름으로 둔다 — 던지지 않는다", () => {
    const runs = studioPageChoices([ref("x", 1), ref("b", 1)], names);
    expect(runs[0].label).toBe("원본 1쪽");
  });
});

describe("studioPageChoices — 빈 목록", () => {
  it("쪽이 없으면 선택지도 없다", () => {
    expect(studioPageChoices([], names)).toEqual([]);
  });
});
