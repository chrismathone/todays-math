import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * 기출분석 차트 · 섹션 PNG(네이버 붙여넣기용)가 쓰는 글꼴 — 저장소의 파일에서 읽는다.
 *
 * mathlab 은 실행 때마다 jsdelivr 에서 Noto Sans/Serif CJK OTF 를 tmpdir 로 받아 썼다.
 * 바깥 원천이 죽으면 그림의 글자가 조용히 빠진다(20-lessons 2026-10-08 · 10-18) — 그래서
 * 오늘의수학에서는 저장소에 둔 파일만 읽는다(리드 2026-12-07).
 *
 * - 고딕: 저장소에 이미 있는 Noto Sans KR TTF 400 · 700(한글 11,172자 전부).
 * - 명조: Noto Serif KR OTF 500 · 700 을 통째로 더했다(`data/fonts/noto-serif-kr/` — 부분 글꼴로 줄이지 않는다.
 *   AI 가 쓰는 아무 글이나 그림에 들어가기 때문이다).
 *
 * 🔴 mathlab 은 Noto Sans **CJK** KR 이었다 — 같은 계열이지만 판이 달라 글자 폭 · 자간이 조금 다를 수 있다.
 *    `/dev/print-check` 의 기출분석 그림 항목 메모에 적어 두었다.
 * 🔴 운영 함수 묶음에 실리는 것은 `next.config.ts` 의 `outputFileTracingIncludes` 가 정한다 —
 *    여기 목록을 바꾸면 그쪽도 같이 바꾼다(`examAnalysisImageFonts.test.ts` 가 짝을 본다).
 */

export interface ImageFontFile {
  /** 저장소 뿌리에서의 경로 */
  readonly file: string;
  /** 그림 코드(SVG · satori)가 쓰는 이름 */
  readonly family: "Noto Sans KR" | "Noto Serif KR";
  /**
   * 파일 안 name 표의 가족 이름 — resvg 는 **이 이름으로만**(대소문자까지) 글꼴을 찾는다.
   * 고딕 TTF 는 가변 글꼴을 굵기마다 떠낸 판이라 이름이 «Noto Sans KR Thin» 이다(굵기 값은 400 · 700 이 맞다).
   * 이름이 안 맞으면 resvg 는 «글자가 있는 아무 글꼴»로 대신 그린다 — 명조 머리글이 고딕으로 나온다.
   * `examAnalysisImageFonts.test.ts` 가 파일의 name 표와 이 값을 맞대 본다.
   */
  readonly internalFamily: "Noto Sans KR Thin" | "Noto Serif KR";
  readonly weight: 400 | 500 | 700;
}

const SANS_400: ImageFontFile = {
  file: "public/textbook/editorial/fonts/NotoSansKR-400.ttf",
  family: "Noto Sans KR",
  internalFamily: "Noto Sans KR Thin",
  weight: 400,
};
const SANS_700: ImageFontFile = {
  file: "public/textbook/editorial/fonts/NotoSansKR-700.ttf",
  family: "Noto Sans KR",
  internalFamily: "Noto Sans KR Thin",
  weight: 700,
};
const SERIF_500: ImageFontFile = {
  file: "data/fonts/noto-serif-kr/NotoSerifKR-Medium.otf",
  family: "Noto Serif KR",
  internalFamily: "Noto Serif KR",
  weight: 500,
};
const SERIF_700: ImageFontFile = {
  file: "data/fonts/noto-serif-kr/NotoSerifKR-Bold.otf",
  family: "Noto Serif KR",
  internalFamily: "Noto Serif KR",
  weight: 700,
};

/** resvg 에 넘길 가족 이름 — 그림 코드의 이름 → 파일 안 이름 */
export const RESVG_FAMILY = {
  "Noto Sans KR": SANS_400.internalFamily,
  "Noto Serif KR": SERIF_700.internalFamily,
} as const;

/** 차트 PNG(SVG 문자열 → resvg) — 고딕만 쓴다 */
export const CHART_FONTS: readonly ImageFontFile[] = [SANS_400, SANS_700];

/** 섹션 PNG(satori → resvg) — 본문 고딕 · 머리글 명조 */
export const SECTION_FONTS: readonly ImageFontFile[] = [
  SANS_400,
  SANS_700,
  SERIF_500,
  SERIF_700,
];

export interface LoadedImageFont extends ImageFontFile {
  /** 절대 경로 — resvg `fontFiles` 에 넘긴다 */
  readonly absPath: string;
  /** 파일 내용 — satori `fonts[].data` 에 넘긴다 */
  readonly data: Buffer;
}

const cache = new Map<string, Promise<LoadedImageFont>>();

function loadOne(font: ImageFontFile): Promise<LoadedImageFont> {
  const absPath = path.join(process.cwd(), font.file);
  let pending = cache.get(absPath);
  if (!pending) {
    pending = readFile(absPath).then((data) => ({ ...font, absPath, data }));
    // 실패는 담아 두지 않는다 — 다음 요청이 다시 읽어 본다.
    pending.catch(() => cache.delete(absPath));
    cache.set(absPath, pending);
  }
  return pending;
}

/** 목록의 글꼴을 읽는다(인스턴스 안에서는 한 번만). 하나라도 없으면 던진다 — 글자 없는 그림을 내지 않는다. */
export function loadImageFonts(
  fonts: readonly ImageFontFile[],
): Promise<LoadedImageFont[]> {
  return Promise.all(fonts.map(loadOne));
}
