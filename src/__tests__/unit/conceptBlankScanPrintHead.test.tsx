// @vitest-environment node
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { issuedPaperPages } from "@/components/concept-blank/IssuedPaper";
import { composeSheets } from "@/lib/concept-blank/compose";
import { planSheet } from "@/components/concept-blank/paper/paginate";
import { FIXTURE_BANK as bank } from "@/lib/concept-blank/fixture";
const sheets = composeSheets(
  {
    sections: [...new Set(bank.concepts.map((c) => c.section))],
    forms: [
      {
        form: "term",
        counts: { 하: 5, 중: 5, 상: 5 },
        extras: { 하: 2, 중: 2, 상: 2 },
      },
    ],
  },
  bank,
);
const qr = sheets.flatMap((s) =>
  planSheet(s).student.map(() => ({
    url: "예시",
    dataUrl: "data:image/png;base64,AA",
  })),
);
const identity = {
  ordinal: 1,
  className: "솔빛반",
  name: "강하린",
  spare: false,
  version: 1,
};
describe("H2 지면 머리", () => {
  it("배정지 매 쪽에 배부 순서와 반·이름을 넣고 QR과 네 모서리 표식을 유지한다", () => {
    const pages = issuedPaperPages({ sheets, identity, qr, part: "student" });
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      const text = renderToStaticMarkup(page);
      for (const label of [
        "솔빛반",
        "강하린",
        "배정 01",
        "문제 01",
        "data-cb-issued-qr",
        "data-cb-class",
      ])
        expect(text.includes(label)).toBe(true);
      expect(text.match(/data-cb-registration=/g)).toHaveLength(4);
    }
  });
  it("이름을 끈 배정지와 여분은 이름을 노출하지 않고 채점표에만 문제 번호를 구별한다", () => {
    for (const spare of [true, false]) {
      const input = {
        ...identity,
        spare,
        name: spare ? identity.name : undefined,
      };
      const text = renderToStaticMarkup(
        issuedPaperPages({ sheets, identity: input, qr, part: "student" })[0],
      );
      expect(text.includes("강하린")).toBe(false);
      expect(text.includes(spare ? "여분" : "배정 01")).toBe(true);
      expect(text.includes("data-cb-name")).toBe(true);
    }
    const key = renderToStaticMarkup(
      issuedPaperPages({ sheets, identity, qr: [], part: "key" })[0],
    );
    expect(key.includes("문제 01")).toBe(true);
    expect(
      /솔빛반|강하린|data-cb-issued-qr|data-cb-registration/.test(key),
    ).toBe(false);
  });
  it("종전 발행에는 배정 머리와 판독용 표지를 추가하지 않는다", () => {
    const text = renderToStaticMarkup(
      issuedPaperPages({ sheets, qr, part: "student" })[0],
    );
    expect(/배정|여분|data-cb-identity|data-cb-class/.test(text)).toBe(false);
  });
});
