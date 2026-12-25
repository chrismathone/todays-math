/** 실린 표 그림의 덮인 세로줄을 맨 뒤로 옮기는 함수 — 조각을 더하거나 빼지 않는다. */
import { describe, expect, it } from "vitest";

import { cellTexts } from "../../../scripts/qa/redraw-band-tildes";
import { liftDividers } from "../../../scripts/qa/redraw-table-dividers";

const cell = (y: number, fill: string) =>
  `<rect x="8" y="${y}" width="112" height="24" rx="0" fill="${fill}" stroke="#111111" stroke-width="1.2" />`;
const line = (x: number) =>
  `<line x1="${x}" y1="8" x2="${x}" y2="56" stroke="#111111" stroke-width="1" />`;
const text = (t: string) => `<text x="36" y="20">${t}</text>`;
const wrap = (body: string) => `<svg viewBox="0 0 128 64">${body}</svg>`;
const head = cell(8, "#d7e0e8") + text("요일");
const row = cell(32, "#ffffff") + text("월");

describe("liftDividers", () => {
  it("머리 칸과 함께 그은 세로줄을 차례대로 맨 뒤로 옮긴다", () => {
    expect(
      liftDividers(wrap(head + line(45) + text("가") + line(82) + row)),
    ).toBe(wrap(head + text("가") + row + line(45) + line(82)));
  });

  it("이미 보이는 표는 건드리지 않는다", () => {
    expect(liftDividers(wrap(head + row + line(64)))).toBeNull();
  });

  it("모르는 짜임은 던진다 — 다른 칸 · 가로줄 · 머리 둘 · 세로줄 없음", () => {
    const odd = `<rect x="1" y="1" width="2" height="2" rx="3" fill="#eeeeee" />`;
    const flat = `<line x1="8" y1="9" x2="90" y2="9" stroke="#111111" stroke-width="1" />`;
    for (const body of [
      head + line(64) + row + odd,
      head + line(64) + row + flat,
      head + head + line(64) + row,
      head + row,
      head + line(45) + row + line(82),
    ])
      expect(() => liftDividers(wrap(body))).toThrow();
  });
});

describe("cellTexts", () => {
  it("물결표의 꼴은 가리지 않고 수가 다르면 가른다", () => {
    const cells = (...t: string[]) =>
      cellTexts(t.map((x) => `<g data-label="${x}"></g>`).join(""));
    expect(cells("10 ~ 20", "3")).toEqual(cells("10∼20", "3"));
    expect(cells("10 ~ 20", "3")).not.toEqual(cells("10∼30", "3"));
  });
});
