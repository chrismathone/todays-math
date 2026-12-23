/**
 * 듣기 자료의 대본을 줄로 읽는다 — 문장으로 나눈 대본(`transcript.lines`)과 글 하나로 적은 대본(직접 쓰기 · 파일)이 같은 꼴이 된다.
 * 발문을 읽는 한국어 안내(N)는 대본이 아니다. 시각은 여기서 지어내지 않는다.
 */
import type { ListeningDraft } from "@/contracts/englishListeningHttp.contract";

const SPEAKER_LABEL =
  /^\s*(?:([MWBGN])|(man|남자?|boy|남학생)|(woman|여자?|girl|여학생))\s*[:：]\s*/i;

/** 줄 머리의 «M:» «여자:» 만 읽는다 — 표지가 없는 줄은 앞 사람의 말이다 */
function labelledLines(
  text: string,
): { speaker: string | null; text: string }[] {
  let speaker: string | null = null;
  return text.split(/\n+/).flatMap((line) => {
    const label = SPEAKER_LABEL.exec(line);
    if (label) speaker = label[1]?.toUpperCase() ?? (label[2] ? "M" : "W");
    const said = (label ? line.slice(label[0].length) : line).trim();
    return said && speaker !== "N" ? [{ speaker, text: said }] : [];
  });
}
/** 글 하나로 적은 영어 대본의 줄 — 영어가 없는 줄(우리말 메모)은 뺀다 */
export const writtenLines = (text: string) =>
  labelledLines(text).filter((line) => /[A-Za-z]/.test(line.text));

/** 읽는 사람에게 보일 대본 — 해석은 줄 수가 꼭 맞을 때만 짝을 짓는다 */
export function spokenScript(
  transcript: Pick<
    ListeningDraft["groups"][number]["transcript"],
    "lines" | "text" | "spokenText" | "translation"
  >,
): { speaker: string; en: string; ko: string }[] {
  if (transcript.lines)
    return transcript.lines
      .filter(({ speaker }) => speaker !== "N")
      .map(({ speaker, text, translation }) => ({
        speaker,
        en: text,
        ko: translation ?? "",
      }));
  const lines = writtenLines(transcript.text || transcript.spokenText);
  const korean = labelledLines(transcript.translation ?? "");
  return lines.map(({ speaker, text }, i) => ({
    speaker: speaker ?? "",
    en: text,
    ko: korean.length === lines.length ? korean[i]!.text : "",
  }));
}
