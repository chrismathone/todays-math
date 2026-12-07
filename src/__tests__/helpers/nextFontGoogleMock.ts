/**
 * `next/font/google` 대역 — Next 컴파일러가 빌드할 때 바꿔 끼우는 모듈이라 vitest 에서는 함수가 아니다.
 * 총평지 서체(`commentary/v3/sheetFonts.ts`)를 싣는 화면 시험이 쓴다:
 *   vi.mock("next/font/google", async () => (await import("../helpers/nextFontGoogleMock")).default);
 */
const loader = (name: string) => () => ({
  className: `font-${name}`,
  variable: `font-var-${name}`,
  style: { fontFamily: name },
});

const fonts = Object.fromEntries(
  [
    "Abril_Fatface",
    "Bodoni_Moda",
    "Song_Myung",
    "IBM_Plex_Sans_KR",
    "Black_Han_Sans",
    "Gowun_Dodum",
    "Nanum_Myeongjo",
    "Nanum_Gothic_Coding",
    "Gothic_A1",
    "Do_Hyeon",
  ].map((name) => [name, loader(name)]),
);

export default fonts;
