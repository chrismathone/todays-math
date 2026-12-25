/**
 * 안내문 상자 — 테두리 안에 제목을 가운데 굵게, 항목 이름을 굵게, 넘어간 줄은 글머리표 뒤로 들인다(원장님 2026-12-26
 * «안내문 같은건 좀 그럴싸하게 표현하면 좋겠는데, 테두리안의 박스라도 넣던가»).
 *
 * 시험지 지면 · 문항 검토 · 고르기 창(`english/EnglishNotice.tsx`)과 학생 «지문 풀이»(`learn/english-reading/ReadingParts.tsx`)가
 * 이 부품 하나로 그린다. 줄은 영어 쪽(`lib/english/notice.ts`)이 가르고, 여기는 받은 줄만 그린다 — 학생 화면은 영어 모듈을
 * 부르지 못한다(영어 울타리). 글자 크기와 줄 간격은 놓인 자리를 따른다.
 *
 * - 줄마다 `p` 다 — «문제 이어 싣기»(`flowMeasure.ts`)가 글줄 사이에서만 자르고, 옆 테두리는 다음 단으로 이어진다.
 * - 스타일은 칸에 바로 둔다 — HWPX 가 계산된 굵기 · 테두리를 읽는다(`hwpxLayout.ts`). 테두리 색은 `--notice-line` 으로 바꾼다.
 */
import type { CSSProperties, ReactNode } from "react";

export interface NoticeBoxLine {
  /** 제목 · 글 · 글머리표 항목 · 항목에 딸린 줄(번호 · 줄표) · 글머리표 없는 소제목 */
  kind: "title" | "text" | "item" | "sub" | "heading";
  mark: string;
  /** 굵게 적는 항목 이름 — 없으면 null */
  name: ReactNode;
  text: ReactNode;
  /** 빈 줄로 가른 몇째 문단인가 */
  paragraph: number;
}

const BOLD: CSSProperties = { fontWeight: 700 };
/** 글머리표 자리 — 넘어간 줄이 이만큼 들어간다. 딸린 줄은 한 칸 더 */
const MARK_EM = { item: 1, sub: 1.4 } as const;

function styleOf(
  line: NoticeBoxLine,
  before: NoticeBoxLine | undefined,
): CSSProperties {
  const apart =
    before &&
    (before.kind === "title" ||
      before.paragraph !== line.paragraph ||
      line.kind === "heading" ||
      (line.kind === "text") !== (before.kind === "text"));
  const top = before ? `${apart ? 0.45 : 0.1}em` : 0;
  if (line.kind === "title")
    return { ...BOLD, margin: 0, textAlign: "center", fontSize: "1.08em" };
  if (line.kind === "heading") return { ...BOLD, margin: `${top} 0 0` };
  if (line.kind === "text") return { margin: `${top} 0 0` };
  const hang = MARK_EM[line.kind];
  return {
    margin: `${top} 0 0 ${line.kind === "sub" ? `${MARK_EM.item}em` : 0}`,
    paddingLeft: `${hang}em`,
    textIndent: `-${hang}em`,
  };
}

/** 상자 없이 줄만 — 이미 테두리가 있는 지문 칸(외부지문 지면)이 쓴다 */
export function NoticeLines({ lines }: { lines: readonly NoticeBoxLine[] }) {
  return lines.map((line, order) => (
    <p key={order} lang="en" style={styleOf(line, lines[order - 1])}>
      {line.kind === "item" || line.kind === "sub" ? (
        <span
          style={{
            display: "inline-block",
            width: `${MARK_EM[line.kind]}em`,
            textIndent: 0,
          }}
        >
          {`${line.mark} `}
        </span>
      ) : null}
      {line.name ? <strong style={BOLD}>{line.name}</strong> : null}
      {line.name && line.text ? " " : null}
      {line.text}
    </p>
  ));
}

export function NoticeBox({
  lines,
  after,
}: {
  lines: readonly NoticeBoxLine[];
  /** 상자 밖에 두는 끝 문단(낱말 뜻) — 없으면 null */
  after?: ReactNode;
}) {
  return (
    <>
      <div
        data-english-notice=""
        style={{
          border: "1px solid var(--notice-line, #444)",
          padding: "0.6em 0.9em 0.7em",
        }}
      >
        <NoticeLines lines={lines} />
      </div>
      {after ? (
        <p lang="en" style={{ margin: "0.7em 0 0" }}>
          {after}
        </p>
      ) : null}
    </>
  );
}
