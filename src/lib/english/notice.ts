/**
 * 안내문(내용 일치에 나오는 행사 · 모집 안내)을 줄마다 가른다 — 제목 · 소개 · «• When: …» 항목. 순수 함수다.
 * 원장님 2026-12-26 «안내문 같은건 좀 그럴싸하게 표현하면 좋겠는데, 테두리안의 박스라도 넣던가».
 *
 * 지면 · 문항 검토 · 고르기 창 · 학생 화면이 이 함수와 부품 하나(`components/notice-box/NoticeBox.tsx`)로 그린다. 학생 화면에는
 * 서버의 투영(`reading/projection.ts`)이 가른 줄을 보낸다.
 *
 * 글의 꼴로 알아보는 까닭: 시험지와 과제의 저장본에는 글만 있고 글의 종류가 없다. 은행의 글 종류와 이 판정이 같은지는
 * 싣는 길(`reading-bank/pack.ts`)이 지킨다 — 어긋나면 실리지 않는다.
 */
import { splitEnglishUnderline } from "./underline";

export interface EnglishNoticeLine {
  /** 제목 · 글 · 글머리표 항목 · 항목에 딸린 줄(번호 · 줄표) · 글머리표 없는 소제목 */
  kind: "title" | "text" | "item" | "sub" | "heading";
  /** 글머리표 · 번호 — 없으면 빈 글 */
  mark: string;
  /** 굵게 적는 항목 이름 — 쌍점까지. 없으면 빈 글 */
  name: string;
  text: string;
  /** 빈 줄로 가른 몇째 문단인가(0부터 — 지면의 문단 차례와 같다) */
  paragraph: number;
}
export interface EnglishNotice {
  lines: EnglishNoticeLine[];
  /** 상자 밖에 두는 끝 문단 — 학생에게 주는 글 끝의 낱말 뜻. 없으면 빈 글 */
  after: string;
}

const TITLE_MAX = 80;
const HEADING_MAX = 30;
const MARKED = /^([•·▪■◆◈●∙‣])\s*(\S.*)$/;
const SUB = /^(-|\d{1,2}[.)])\s+(\S.*)$/;
/** «When: …» — 쌍점 뒤가 비어야 이름이다(5:30 의 쌍점이 아니다) */
const NAMED = /^(.{1,40}?:)(?:\s+(.*))?$/;
const SENTENCE_END = /[.?!]$/;
/** 낱말 뜻 — «* pinhole: 바늘구멍» */
const WORD_NOTE = /^\*+\s?[A-Za-z].*[가-힣]/;

const nameIn = (text: string) => {
  const found = NAMED.exec(text);
  // 이름은 한 토막이다 — 문장이 끝난 뒤의 쌍점은 이름이 아니다. 밑줄이 이름과 내용에 걸쳐도 가르지 않는다.
  return found &&
    !/[.?!]\s/.test(found[1]!) &&
    splitEnglishUnderline(found[1]!) !== null
    ? found
    : null;
};

function lineOf(
  text: string,
  next: string | undefined,
): Omit<EnglishNoticeLine, "paragraph"> {
  const leads = next !== undefined && (MARKED.test(next) || SUB.test(next));
  const short = text.length <= HEADING_MAX && !SENTENCE_END.test(text);
  const marked = MARKED.exec(text);
  if (marked) {
    const [, mark, body] = marked;
    const named = nameIn(body!);
    if (named)
      return {
        kind: "item",
        mark: mark!,
        name: named[1]!,
        text: named[2] ?? "",
      };
    // «• Notes» — 뒤에 딸린 줄이 오는 이름뿐인 항목
    return body!.length <= HEADING_MAX &&
      !SENTENCE_END.test(body!) &&
      !NAMED.test(body!) &&
      leads
      ? { kind: "item", mark: mark!, name: body!, text: "" }
      : { kind: "item", mark: mark!, name: "", text: body! };
  }
  const sub = SUB.exec(text);
  if (sub) return { kind: "sub", mark: sub[1]!, name: "", text: sub[2]! };
  return {
    kind: short && leads ? "heading" : "text",
    mark: "",
    name: "",
    text,
  };
}

/** 안내문이면 줄마다 가른 것, 아니면 null — 짧은 제목 아래 글머리표 줄이 셋 이상이고 그 가운데 둘 이상이 «이름: 내용»이다 */
export function englishNotice(text: string): EnglishNotice | null {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n[ \t]*\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const after =
    paragraphs.length > 1 && WORD_NOTE.test(paragraphs.at(-1)!)
      ? paragraphs.pop()!
      : "";
  const rows = paragraphs.flatMap((part, paragraph) =>
    part
      .split("\n")
      .map((row) => ({ text: row.trim(), paragraph }))
      .filter((row) => row.text),
  );
  const title = rows[0]?.text ?? "";
  if (
    !title ||
    title.length > TITLE_MAX ||
    MARKED.test(title) ||
    SUB.test(title) ||
    /[.,:]$|^\[.*\]$/.test(title) ||
    // 밑줄이 줄을 넘거나 짝이 깨진 글은 가르지 않는다
    rows.some((row) => splitEnglishUnderline(row.text) === null)
  )
    return null;
  const lines = rows.map((row, i): EnglishNoticeLine =>
    i
      ? { ...lineOf(row.text, rows[i + 1]?.text), paragraph: row.paragraph }
      : { kind: "title", mark: "", name: "", ...row },
  );
  const items = lines.filter(({ kind }) => kind === "item");
  return items.length >= 3 && items.filter(({ name }) => name).length >= 2
    ? { lines, after }
    : null;
}

export const isEnglishNotice = (text: string) => englishNotice(text) !== null;
