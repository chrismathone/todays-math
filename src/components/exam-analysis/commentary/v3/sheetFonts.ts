/**
 * 총평지(V3) 표시 서체 — mathlab 루트 레이아웃(Abril Fatface · Bodoni Moda)과
 * `(teacher)/layout.tsx` 의 템플릿 서체 팩 여덟을 같은 변수 이름으로 싣는다.
 * 명조(Noto Serif KR) · 본문(Pretendard)은 오늘수학이 이미 자체 적재한 것을 쓴다(`v3-sheet.css` 머리).
 *
 * `next/font/google` 은 빌드할 때 받아 이 앱이 직접 내준다(쓰는 사람의 브라우저가 Google 에 가지 않는다).
 * 변수 클래스는 총평지 감싸개에만 붙인다 — 다른 화면은 이 서체를 받지 않는다.
 *
 * ⚠️ 전 서체 `preload: false` — mathlab 2026-07-28: 한글 서체는 'korean' 서브셋 이름이 없어 preload 를 켜 두면
 *    배포 빌드가 멈췄다. 한글 글자는 unicode-range 로 쓸 때만 받는다.
 * ⚠️ 블로그용 총평지는 뜨기 전에 `document.fonts.ready` 를 기다린다(늦게 오면 대체 서체로 찍힌다).
 */
import {
  Abril_Fatface,
  Black_Han_Sans,
  Bodoni_Moda,
  Do_Hyeon,
  Gothic_A1,
  Gowun_Dodum,
  IBM_Plex_Sans_KR,
  Nanum_Gothic_Coding,
  Nanum_Myeongjo,
  Song_Myung,
} from "next/font/google";

const abrilFatface = Abril_Fatface({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-abril",
  display: "swap",
  preload: false,
});
const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
  preload: false,
});
const songMyung = Song_Myung({
  weight: ["400"],
  variable: "--font-song-myung",
  display: "swap",
  // @ts-expect-error Song Myung 만 번들 타입에 preload/subsets 가 빠져 있다(mathlab 과 같은 next/font 데이터 결함).
  // 런타임 로더는 preload 를 끄지 않으면 빌드를 막으므로 값은 넘겨야 한다 — 타입이 고쳐지면 이 지시자가 울린다.
  preload: false,
});
const plexSansKR = IBM_Plex_Sans_KR({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plex-kr",
  display: "swap",
  preload: false,
});
const blackHanSans = Black_Han_Sans({
  weight: ["400"],
  variable: "--font-black-han",
  display: "swap",
  preload: false,
});
const gowunDodum = Gowun_Dodum({
  weight: ["400"],
  variable: "--font-gowun",
  display: "swap",
  preload: false,
});
const nanumMyeongjo = Nanum_Myeongjo({
  weight: ["400", "700", "800"],
  variable: "--font-nanum-myeongjo",
  display: "swap",
  preload: false,
});
const nanumCoding = Nanum_Gothic_Coding({
  weight: ["400", "700"],
  variable: "--font-nanum-coding",
  display: "swap",
  preload: false,
});
const gothicA1 = Gothic_A1({
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-gothic-a1",
  display: "swap",
  preload: false,
});
const doHyeon = Do_Hyeon({
  weight: ["400"],
  variable: "--font-do-hyeon",
  display: "swap",
  preload: false,
});

/** 총평지 감싸개에 붙일 변수 클래스들 */
export const SHEET_FONT_VARS = [
  abrilFatface.variable,
  bodoniModa.variable,
  songMyung.variable,
  plexSansKR.variable,
  blackHanSans.variable,
  gowunDodum.variable,
  nanumMyeongjo.variable,
  nanumCoding.variable,
  gothicA1.variable,
  doHyeon.variable,
].join(" ");
