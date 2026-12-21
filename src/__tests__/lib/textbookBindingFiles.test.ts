import { describe, expect, it } from "vitest";
import { unzipSync } from "fflate";
import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  assertBindingPdfFonts,
  bindingBodyPdf,
  bindingEditionsFromArtifacts,
  bindingZip,
  bindingZipName,
  pdfFontNames,
} from "@/lib/textbook/binding/files";

async function pdfOf(sizes: [number, number][], text = false) {
  const doc = await PDFDocument.create();
  const font = text ? await doc.embedFont(StandardFonts.Helvetica) : null;
  for (const size of sizes) {
    const page = doc.addPage(size);
    if (font) page.drawText("A4", { x: 10, y: 10, size: 12, font });
  }
  return doc.save();
}

describe("본문 PDF — 발행한 PDF 에서 앞표지 쪽만 뺀다", () => {
  it("첫 쪽이 표지면 그 쪽만 빼고 나머지는 차례 그대로", async () => {
    const published = await pdfOf([
      [100, 100],
      [200, 200],
      [300, 300],
    ]);
    const body = await PDFDocument.load(await bindingBodyPdf(published, true));
    expect(body.getPageCount()).toBe(2);
    expect(body.getPage(0).getSize()).toEqual({ width: 200, height: 200 });
    expect(body.getPage(1).getSize()).toEqual({ width: 300, height: 300 });
  });
  it("첫 쪽이 표지가 아니면 바이트 그대로", async () => {
    const published = await pdfOf([[100, 100]]);
    expect(await bindingBodyPdf(published, false)).toBe(published);
  });
  it("표지 한 쪽뿐인 PDF 는 본문이 없어 거절한다", async () => {
    await expect(
      bindingBodyPdf(await pdfOf([[100, 100]]), true),
    ).rejects.toThrow();
  });
});

describe("표지 펼침 PDF 의 글꼴 — 교재 글꼴(Noto Sans KR)만", () => {
  it("PDF 에 실린 글꼴 이름을 읽는다", async () => {
    expect(await pdfFontNames(await pdfOf([[100, 100]], true))).toEqual([
      "Helvetica",
    ]);
  });
  it("이름 없는 Type3 글꼴도 센다 — Chromium 이 교재 글꼴에 없는 글자(○ 등)를 기기 글꼴로 그리면 이렇게 실린다", async () => {
    const doc = await PDFDocument.load(await pdfOf([[100, 100]], true));
    doc.context.register(doc.context.obj({ Type: "Font", Subtype: "Type3" }));
    const names = await pdfFontNames(await doc.save());
    expect(names).toContain("Helvetica");
    expect(names.some((name) => name.startsWith("Type3"))).toBe(true);
    expect(() =>
      assertBindingPdfFonts([
        "AAAAAA+NotoSansKRThin-Regular",
        ...names.filter((n) => n.startsWith("Type3")),
      ]),
    ).toThrow(/Type3/);
  });
  it("부분 글꼴 앞붙이(ABCDEF+)를 떼고 Noto Sans KR 이면 통과 — 실제 이름은 NotoSansKRThin-Regular · -Bold", () => {
    expect(() =>
      assertBindingPdfFonts([
        "AAAAAA+NotoSansKRThin-Regular",
        "BAAAAA+NotoSansKRThin-Bold",
      ]),
    ).not.toThrow();
    expect(() =>
      assertBindingPdfFonts([
        "AAAAAA+NotoSansKR-Regular",
        "BBBBBB+NotoSansKR-Bold",
      ]),
    ).not.toThrow();
  });
  it("다른 글꼴이 섞이거나 글꼴이 하나도 없으면 거절 — 이름을 알린다", () => {
    expect(() =>
      assertBindingPdfFonts([
        "AAAAAA+NotoSansKR-Regular",
        "AppleSDGothicNeo-Regular",
      ]),
    ).toThrow(/AppleSDGothicNeo-Regular/);
    expect(() => assertBindingPdfFonts([])).toThrow();
  });
});

describe("제본소 묶음 ZIP", () => {
  it("본문.pdf · 표지펼침.pdf 두 파일 — 이름은 UTF-8 표지", () => {
    const body = new Uint8Array([1, 2, 3]);
    const cover = new Uint8Array([4, 5]);
    const zip = bindingZip(body, cover);
    const files = unzipSync(zip);
    expect(Object.keys(files)).toEqual(["본문.pdf", "표지펼침.pdf"]);
    expect([...files["본문.pdf"]]).toEqual([1, 2, 3]);
    expect([...files["표지펼침.pdf"]]).toEqual([4, 5]);
    // 첫 파일 머리의 일반 목적 표지 11번 비트(언어 인코딩 — UTF-8)
    expect(zip[7] & 0x08).toBe(0x08);
  });
  it("내려받기 이름 — 권 코드 · 판 이름", () => {
    expect(bindingZipName("M2-1·B", "teacher")).toBe(
      "M2-1·B 교사용 제본소 묶음.zip",
    );
    expect(bindingZipName('a/b\\c:"d', "student")).toBe(
      "a b c d 학생용 제본소 묶음.zip",
    );
  });
});

describe("판 정보 — 발행 산출물에서", () => {
  const artifacts = [
    { kind: "solutions-pdf", pageCount: 49 },
    { kind: "answer-pdf", pageCount: 3 },
    { kind: "student-pdf", pageCount: 213 },
    { kind: "teacher-pdf", pageCount: 213 },
    { kind: "student-html", pageCount: null },
  ];
  it("학생용 · 교사용 · 정답과 해설 차례 · 옛 정답 PDF 는 뺀다", () => {
    expect(bindingEditionsFromArtifacts(artifacts, "included")).toEqual([
      { edition: "student", pageCount: 213, coverIsFirstPage: true },
      { edition: "teacher", pageCount: 213, coverIsFirstPage: true },
      { edition: "solutions", pageCount: 49, coverIsFirstPage: true },
    ]);
  });
  it("표지를 따로 내는 교재는 학생용 · 교사용 첫 쪽이 본문 — 정답과 해설은 늘 표지가 첫 쪽", () => {
    expect(
      bindingEditionsFromArtifacts(artifacts, "separate").map(
        (e) => e.coverIsFirstPage,
      ),
    ).toEqual([false, false, true]);
  });
  it("쪽 수를 모르는 산출물 · 없는 판은 뺀다", () => {
    expect(
      bindingEditionsFromArtifacts(
        [
          { kind: "student-pdf", pageCount: null },
          { kind: "solutions-pdf", pageCount: 49 },
        ],
        "included",
      ).map((e) => e.edition),
    ).toEqual(["solutions"]);
  });
});
