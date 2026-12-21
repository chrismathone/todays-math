/**
 * 제본소 묶음의 파일 — 본문 PDF(앞표지 쪽만 뺌) · 표지 펼침 PDF 의 글꼴 검사 · ZIP · 판 정보.
 * Chromium 이 없는 부분만 여기 둔다(시험이 브라우저 없이 돈다). 표지 펼침을 찍는 것은 `render.server.ts`.
 */
import { zipSync } from "fflate";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import {
  BINDING_EDITIONS,
  type BindingEdition,
  type TextbookBindingInfo,
} from "@/contracts/textbookBinding.contract";
import { BINDING_EDITION_LABEL } from "./spread";

/** 발행 산출물 종류 → 판 — 옛 «정답 PDF»(`answer-pdf`)는 제본 대상이 아니다 */
export const BINDING_ARTIFACT_KIND: Record<BindingEdition, string> = {
  student: "student-pdf",
  teacher: "teacher-pdf",
  solutions: "solutions-pdf",
};

/**
 * 판마다 발행 PDF 의 실제 쪽 수 · 첫 쪽이 앞표지인지.
 * 학생용 · 교사용은 교재 설정의 표지 방식이 «포함»일 때 첫 쪽이 표지다(`render/server.ts` `includeCover`).
 * 정답과 해설 별책은 늘 첫 쪽이 표지다(`render/solutions.ts` `paginateSolutions`).
 */
export function bindingEditionsFromArtifacts(
  artifacts: readonly { kind: string; pageCount: number | null }[],
  coverMode: "included" | "separate",
): TextbookBindingInfo["editions"] {
  return BINDING_EDITIONS.flatMap((edition) => {
    const artifact = artifacts.find(
      (row) => row.kind === BINDING_ARTIFACT_KIND[edition],
    );
    if (!artifact?.pageCount) return [];
    return [
      {
        edition,
        pageCount: artifact.pageCount,
        coverIsFirstPage: edition === "solutions" || coverMode === "included",
      },
    ];
  });
}

/** 본문 PDF — 첫 쪽이 앞표지면 그 쪽만 뺀다. 지면은 다시 조판하지 않는다 */
export async function bindingBodyPdf(
  published: Uint8Array,
  coverIsFirstPage: boolean,
): Promise<Uint8Array> {
  if (!coverIsFirstPage) return published;
  const doc = await PDFDocument.load(published, { updateMetadata: false });
  if (doc.getPageCount() < 2)
    throw new Error("발행한 PDF 에 표지 말고는 쪽이 없습니다.");
  doc.removePage(0);
  return doc.save();
}

/**
 * PDF 에 실린 글꼴 이름(부분 글꼴 앞붙이 포함 · 겹침 없이 · 정렬).
 * 이름(BaseFont)이 없는 Type3 글꼴도 센다 — Chromium 은 교재 글꼴에 없는 글자(예: «○»)를 기기 글꼴로 그려
 * 이름 없는 Type3 로 싣는다(2026-12-21 실측). 이름만 세면 이것을 못 본다.
 */
export async function pdfFontNames(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const names = new Set<string>();
  const FONT = PDFName.of("Font");
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFDict) || object.get(PDFName.of("Type")) !== FONT)
      continue;
    const base = object.get(PDFName.of("BaseFont"));
    if (base instanceof PDFName) names.add(base.decodeText());
    else if (object.get(PDFName.of("Subtype")) === PDFName.of("Type3"))
      names.add("Type3(이름 없는 글꼴)");
  }
  return [...names].sort();
}

/**
 * 표지 펼침에는 교재 글꼴(Noto Sans KR — 지면의 `TextbookPretendard`)만 실려야 한다.
 * 다른 글꼴이 있으면 글꼴에 없는 글자(연락처 · 소개 글의 특수 기호 등)를 Chromium 이 기기 글꼴로 대신 그렸다는 뜻이다 —
 * 제본소 기계에서 모양이 달라질 수 있어 막는다.
 */
export function assertBindingPdfFonts(names: readonly string[]): void {
  if (!names.length)
    throw new Error("표지 펼침 PDF 에 글꼴이 실리지 않았습니다.");
  const foreign = names.filter(
    (name) => !/^NotoSansKR/i.test(name.replace(/^[A-Z]{6}\+/, "")),
  );
  if (foreign.length)
    throw new Error(
      `표지 펼침에 교재 글꼴 밖의 글꼴이 들었습니다: ${foreign.join(", ")} — 연락처 · 소개 글의 특수 기호를 확인해 주세요.`,
    );
}

/** 판 하나의 제본소 묶음 — 압축하지 않고 담는다(PDF 는 이미 압축돼 있다) */
export function bindingZip(body: Uint8Array, cover: Uint8Array): Uint8Array {
  return zipSync({
    "본문.pdf": [body, { level: 0 }],
    "표지펼침.pdf": [cover, { level: 0 }],
  });
}

/** 내려받는 묶음의 이름 — 파일 이름에 못 쓰는 글자는 빈칸으로 */
export function bindingZipName(
  displayCode: string,
  edition: BindingEdition,
): string {
  const code = displayCode
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${code} ${BINDING_EDITION_LABEL[edition]} 제본소 묶음.zip`;
}
