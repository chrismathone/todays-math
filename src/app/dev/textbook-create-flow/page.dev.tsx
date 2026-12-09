import { notFound } from "next/navigation";
import { TextbookCreateFlowDev } from "./TextbookCreateFlowDev";

/**
 * 교재 제작 탭(2026-12-09 Hi-fi H1)을 DB · 로그인 없이 실제 부품으로 띄운다 — 화면 확인 · 스크린숏용.
 * API 는 화면 안의 가짜다(저장하지 않는다). 개발 빌드에만 든다.
 */
export default function TextbookCreateFlowDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TextbookCreateFlowDev />;
}
