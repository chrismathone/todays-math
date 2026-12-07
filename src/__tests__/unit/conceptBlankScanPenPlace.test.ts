/**
 * 사진 위 빨간 펜의 자리(H1 — 원장님 2026-12-02 «학생 글자에 밑줄을 그어져 있던 지난 시안과 완전 다름»).
 * 인쇄 줄을 기울기째 꿰어 학생 글줄을 나누고, 인용이 든 글줄에 밑줄 · 빈 줄에 말을 둔다.
 */
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
vi.mock("server-only", () => ({}));
import { placeScanPageNotes } from "@/lib/concept-blank/scan/penPlace.server";
import { flattenedScanRegistration } from "@/lib/concept-blank/scan/flatten";
import {
  findScanPenRows,
  penY,
  placeScanNotes,
} from "@/lib/concept-blank/scan/penPlace";
import { scanSayWidth } from "@/lib/concept-blank/scan/sayLayout";

const PX = 4; // px/mm
const box = { x: 13, y: 55, width: 184, height: 27.3 };
/** 기울기 slope 인 인쇄 줄 셋(간격 7.94) · 그 위에 쓴 글줄 · 동그라미 끝자락 같은 짧은 잉크 */
function sheet(slope: number, inkRows: [number, number][]) {
  const width = 210 * PX;
  const height = 297 * PX;
  const data = new Uint8Array(width * height).fill(228);
  const first = box.y + 6.9;
  const rules = [0, 1, 2].map((k) => first + k * 7.94);
  for (const c of rules)
    for (let x = box.x * PX; x < (box.x + box.width) * PX; x++) {
      const y = Math.round((c + slope * (x / PX - box.x)) * PX);
      data[y * width + x] = 175;
    }
  // 문항 사이 점선 — 줄 간격에 안 맞는다
  const dashed = rules[2] + 5.4;
  for (let x = box.x * PX; x < (box.x + box.width) * PX; x += 3) {
    const y = Math.round((dashed + slope * (x / PX - box.x)) * PX);
    data[y * width + x] = 185;
  }
  inkRows.forEach(([x0, x1], k) => {
    const base = rules[k];
    for (let x = x0 * PX; x < x1 * PX; x++) {
      if (x % 9 > 5) continue; // 글자 사이 틈
      for (let dy = 1.2; dy < 4.5; dy += 0.25) {
        const y = Math.round((base - dy + slope * (x / PX - box.x)) * PX);
        data[y * width + x] = 40;
      }
    }
  });
  return { photo: { width, height, data }, rules };
}

describe("red pen placement on a flattened scan photo", () => {
  it("threads tilted printed rules and finds the written rows above them, ignoring the dashed separator", () => {
    const { photo, rules } = sheet(-0.02, [
      [20, 170],
      [20, 110],
    ]);
    const rows = findScanPenRows(photo, box).filter((r) => !r.margin);
    expect(rows.map((r) => r.bottom.c)).toEqual(
      rules.map((c) => expect.closeTo(c, 0)),
    );
    expect(rows[0].top.slope).toBeCloseTo(-0.02, 2);
    expect(rows[0].ink![0]).toBeCloseTo(20, -0.5);
    expect(rows[0].ink![1]).toBeGreaterThan(165);
    expect(rows[1].ink![1]).toBeLessThan(115);
    expect(rows[2].ink).toBeNull();
  });

  it("underlines the whole written row that holds the quote and writes the note in the next empty row", () => {
    const { photo } = sheet(0.01, [
      [20, 170],
      [20, 110],
    ]);
    const rows = findScanPenRows(photo, box);
    const [place] = placeScanNotes({
      box,
      rows,
      text: "양수는 0보다 큰 수이고 음수는 0보다 작은 수이다 0은 양수도 음수도 아니다",
      notes: [
        {
          quote: "0은 양수도 음수도 아니다",
          say: "0은 어느 쪽인지 답해 보세요.",
        },
      ],
    });
    const second = rows.filter((r) => !r.margin)[1];
    expect(place!.underline).toHaveLength(1);
    const line = place!.underline[0];
    expect(line.x0).toBeCloseTo(second.ink![0], 0);
    expect(line.x1).toBeCloseTo(second.ink![1], 0);
    // 밑줄은 그 글줄의 인쇄 줄 바로 위 — 기울기를 따른다
    expect(line.y0).toBeCloseTo(penY(second.bottom, box.x, line.x0) - 0.9, 1);
    expect(line.y1 - line.y0).toBeCloseTo(0.01 * (line.x1 - line.x0), 0);
    // 말은 셋째(빈) 줄에
    const third = rows.filter((r) => !r.margin)[2];
    expect(place!.say!.baseline).toBeGreaterThan(third.top.c);
    expect(place!.say!.baseline).toBeLessThan(third.bottom.c + 2);
    expect(place!.badge.x).toBeGreaterThan(line.x1);
  });

  it("falls back to no place when the quote is not in the read text or nothing was written", () => {
    const { photo } = sheet(0, []);
    const rows = findScanPenRows(photo, box);
    expect(
      placeScanNotes({
        box,
        rows,
        text: "",
        notes: [{ quote: "없는 말", say: "다시 써 보세요." }],
      }),
    ).toEqual([null]);
    const written = sheet(0, [[20, 170]]);
    expect(
      placeScanNotes({
        box,
        rows: findScanPenRows(written.photo, box),
        text: "쓴 글",
        notes: [{ quote: "없는 말", say: "다시 써 보세요." }],
      }),
    ).toEqual([null]);
  });

  it("keeps the teacher's red writing out of the student's rows and does not write the note over it", () => {
    // 원장님 2026-12-04 «선생님이 첨삭한 글씨는 알아서 걸러서 첨삭할 수 있게»
    const { photo, rules } = sheet(0, [
      [20, 170],
      [20, 110],
    ]);
    const teacher = new Uint8Array(photo.data.length);
    const red = (x0: number, x1: number, base: number) => {
      for (let x = x0 * PX; x < x1 * PX; x++) {
        if (x % 7 > 4) continue;
        for (let dy = 1.2; dy < 4.5; dy += 0.25) {
          const i = Math.round((base - dy) * PX) * photo.width + x;
          photo.data[i] = 90; // 빨간 펜은 회색으로 바꾸면 어둡다
          teacher[i] = 1;
        }
      }
    };
    red(120, 175, rules[1]); // 학생 둘째 줄 오른쪽 빈자리에 선생님 글
    red(30, 120, rules[2]); // 학생 글 아래 빈 줄에 선생님 글
    const rows = findScanPenRows({ ...photo, teacher }, box).filter(
      (r) => !r.margin,
    );
    expect(rows[1].ink![1]).toBeLessThan(115);
    expect(rows[1].marked![1]).toBeGreaterThan(170);
    expect(rows[2].ink).toBeNull();
    expect(rows[2].marked).toBeTruthy();
    const [place] = placeScanNotes({
      box,
      rows: findScanPenRows({ ...photo, teacher }, box),
      text: "양수는 0보다 큰 수이고 음수는 0보다 작은 수이다 0은 양수도 음수도 아니다",
      notes: [
        {
          quote: "0은 양수도 음수도 아니다",
          say: "0은 어느 쪽인지 답해 보세요.",
        },
      ],
    });
    // 밑줄은 학생 글에만 — 선생님 글까지 늘어나지 않는다
    expect(place!.underline.at(-1)!.x1).toBeLessThan(115);
    // 말은 선생님 글이 든 빈 줄(rules[2] 위)이 아니고 그 글을 덮지도 않는다
    const say = place!.say!;
    const onTeacherRow = Math.abs(say.baseline - (rules[2] - 1.2)) < 1;
    const overRightGap =
      Math.abs(say.baseline - (rules[1] - 1.2)) < 1 && say.x < 176;
    expect(onTeacherRow).toBe(false);
    expect(overRightGap).toBe(false);
  });

  it("classifies saturated red ink as the teacher's and dark grey or blue as the student's", async () => {
    const { scanTeacherInk } =
      await import("@/lib/concept-blank/scan/penPlace");
    expect(scanTeacherInk(200, 50, 60)).toBe(true);
    expect(scanTeacherInk(230, 120, 140)).toBe(true); // 연한 빨강 · 분홍
    expect(scanTeacherInk(60, 60, 65)).toBe(false); // 연필
    expect(scanTeacherInk(40, 50, 120)).toBe(false); // 파란 펜
    expect(scanTeacherInk(228, 225, 215)).toBe(false); // 종이
    expect(scanTeacherInk(200, 170, 120)).toBe(false); // 누런 그늘
  });

  it("returns no rows for a blank photo with no printed rules", () => {
    const photo = {
      width: 840,
      height: 1188,
      data: new Uint8Array(840 * 1188).fill(228),
    };
    expect(findScanPenRows(photo, box)).toEqual([]);
  });

  it("measures Korean wider than digits and spaces", () => {
    expect(scanSayWidth("가나", 5)).toBeGreaterThan(scanSayWidth("1 2", 5));
  });

  it("places a page's notes from the stored flattened photo only when its corners matched", async () => {
    const { photo } = sheet(0, [
      [20, 170],
      [20, 110],
    ]);
    const png = await sharp(Buffer.from(photo.data), {
      raw: { width: photo.width, height: photo.height, channels: 1 },
    })
      .png()
      .toBuffer();
    const layout = {
      part: "student" as const,
      number: 1,
      width: 210,
      height: 297,
      qr: { x: 170, y: 10, size: 25 },
      markers: [],
      slots: [{ slotId: "p1.q1.answer", box }],
    };
    const note = {
      targetId: "p1.q1.grade-answer",
      slotId: "p1.q1.answer",
      kind: "wrong" as const,
      quote: "음수는 0보다 작다",
      say: "0과 견주어 다시 써 보세요.",
      fix: "",
    };
    const input = (registration: unknown) => ({
      photo: { registration, bytes: async () => png },
      layout: layout as never,
      notes: [note],
      texts: new Map([
        ["p1.q1.answer", "양수는 0보다 큰 수이다 음수는 0보다 작다"],
      ]),
    });
    const matched = flattenedScanRegistration(
      layout as never,
      photo.width,
      photo.height,
      0.4,
    );
    const [place] = await placeScanPageNotes(input(matched));
    expect(place?.underline.length).toBeGreaterThan(0);
    expect(
      await placeScanPageNotes(
        input({ version: 1, status: "uncertain", reason: "표식" }),
      ),
    ).toEqual([null]);
  });
});
