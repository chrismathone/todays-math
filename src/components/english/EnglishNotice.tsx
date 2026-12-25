/** 안내문(`lib/english/notice.ts`)을 공용 상자(`notice-box/NoticeBox.tsx`)에 넣는다 — `<u>` 는 다른 영어 글과 같은 밑줄 */
import type { EnglishNotice, EnglishNoticeLine } from "@/lib/english/notice";

import {
  NoticeBox,
  NoticeLines,
  type NoticeBoxLine,
} from "../notice-box/NoticeBox";
import { EnglishUnderlineText } from "./EnglishPromptText";

const drawn = (
  lines: readonly EnglishNoticeLine[],
  underlineClassName?: string,
): NoticeBoxLine[] =>
  lines.map((line) => ({
    ...line,
    name: line.name && (
      <EnglishUnderlineText
        text={line.name}
        underlineClassName={underlineClassName}
      />
    ),
    text: line.text && (
      <EnglishUnderlineText
        text={line.text}
        underlineClassName={underlineClassName}
      />
    ),
  }));

/** 상자 없이 줄만 — 이미 테두리가 있는 지문 칸 */
export function EnglishNoticeLines({
  lines,
}: {
  lines: readonly EnglishNoticeLine[];
}) {
  return <NoticeLines lines={drawn(lines)} />;
}

export default function EnglishNoticeBox({
  notice,
  underlineClassName,
}: {
  notice: EnglishNotice;
  underlineClassName?: string;
}) {
  return (
    <NoticeBox
      lines={drawn(notice.lines, underlineClassName)}
      after={
        notice.after && (
          <EnglishUnderlineText
            text={notice.after}
            underlineClassName={underlineClassName}
          />
        )
      }
    />
  );
}
