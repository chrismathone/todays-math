import { normalizeHangulAnswer } from "./chosung";

/** 지금 묻는 빈칸의 인정 답이 머리글에 있으면 대단원 이름을 가린다. */
export function chosungCrumb(
  grade: string,
  chapterTitle: string,
  accepted: readonly string[],
): string {
  const crumb = `${grade} · ${chapterTitle}`;
  const normalizedCrumb = normalizeHangulAnswer(crumb);
  const revealsAnswer = accepted.some((answer) => {
    const normalized = normalizeHangulAnswer(answer);
    return normalized !== "" && normalizedCrumb.includes(normalized);
  });
  return revealsAnswer ? `${grade} · 초성 빈칸` : crumb;
}
