import { notFound } from "next/navigation";
import { TextbookBindingDev } from "./TextbookBindingDev";

/**
 * 교재 «제본소 파일» 창(2026-12-21 Hi-fi H1 확정판)을 DB · 로그인 없이 실제 부품으로 띄운다 — 화면 확인 · 스크린숏용.
 * 판 정보는 가짜 쪽 수이고, «표지 펼침 만들기»는 묶음 대신 짧은 글 파일을 준다(서버 · Chromium 없음). 개발 빌드에만 든다.
 */
export default function TextbookBindingDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TextbookBindingDev />;
}
