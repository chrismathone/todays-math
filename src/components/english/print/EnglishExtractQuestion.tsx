/**
 * 오늘 영어 «문제 추출» 문항을 수학 ④ 지면(`WorksheetPrint` 의 여섯 템플릿)에 그린다(2026-12-08 «수학과 동일한 프로그래스»).
 * 템플릿 · 번호 · 쪽 나눔 · 인쇄 · PDF · HWPX 는 수학 그대로다. 공용 지면은 영어를 import 하지 못해(영어 울타리) 이 부품을
 * 컨텍스트로 받는다(`EnglishPrintRenderer` 의 `ExtractQuestion` · `ExtractHeads` — `englishPrintRenderer.tsx` 가 꽂는다).
 *
 * 오늘 영어 지면 규칙을 따른다.
 *  - `<u>…</u>` 는 글자 밑줄 — ③ 검수 카드와 같은 `EnglishUnderlineText` 에 지면 밑줄(`EnglishPrint.module.css .underline` —
 *    굵기 1px · 기준선 아래 0.3em). 발문 · 지문 · 보기 · 머리 어디서나. 짝이 깨졌으면 글자 그대로. 글을 HTML 로 넣지 않는다.
 *  - 발문(문항 발문 · 머리의 발문 줄)의 부정어는 굵은 밑줄(원장님 2026-12-08 · `lib/promptNegation.ts` — 수학과 같은 규칙).
 *    ③ 카드의 발문 칸도 같은 부품 · 같은 속성(`emphasizeNegation`)이다. 지문 · 보기 · 각주는 그대로.
 *  - 지문은 빈 줄에서 문단(`splitPassageParagraphs`), 문단 사이 10px(`ENGLISH_PARAGRAPH_GAP`) — 대화 줄바꿈은 그대로.
 *  - 보기 줄은 `englishOptionLayout`(번호뿐인 보기는 글 속 번호가 곧 보기). 표 보기는 머리줄 (A)(B) + 칸.
 *  - 배점은 찍지 않는다(D-148 «배점 없음» — 데이터에는 남는다). 정답 · 해설은 없다.
 *  - 도표 · 그림(2026-12-08 — 수학 도형 경로): ③ 에서 다시 그린 SVG(못 그렸으면 잘라 둔 원본)를 수학 지면 그림
 *    (`NativeProblem`)과 같은 꼴 · 같은 자(`parseFigureDimensions` · `figureWidthStyle`)로. 자리는 리드 결정
 *    «발문 → 주어진 문장 → 도표 → 지문 → 각주 → 보기»(요약문 상자는 지문 뒤) — 수능 25번 꼴 · 안내문 모두 그림이 지문 위다.
 * HWPX 는 계산된 글꼴 · `<u>` · 테두리 · 문단(p · li · td)을 읽는다(`hwpxLayout.ts`) — 스타일은 칸에 바로 둔다.
 * 🔴 data-english-extract-* 표지는 «문제 이어 싣기»(`flowMeasure.ts`)가 어디를 자를 수 있나 읽는 열쇠다 — 새 글 상자를 더하면
 *    그 표지를 읽는 쪽에도 알린다(`EnglishExtractFlowCoverage.test.tsx` 가 모르는 글 상자를 잡는다).
 */
import type {
  StudioEnglishExtract,
  StudioEnglishExtractHead,
} from "@/components/unified/types";
import {
  ENGLISH_CHOICE_MARKS,
  englishOptionLayout,
} from "@/lib/english/options";
import {
  BOX_CARD_CLASS,
  BOX_GRID_CLASS,
  BOX_ITEM_CLASS,
  boxCardLabel,
} from "@/components/math/boxCardStyle";
import { StaticBoxQuoteCard } from "@/components/math/StaticBoxQuoteCard";
import type { EnglishExtractQuestionFields } from "@/contracts/englishExtract.contract";
import {
  englishExtractAnswerLineParts,
  englishExtractBoxItems,
  englishExtractGivenAfterPassage,
  englishExtractOptionTable,
} from "@/lib/english/extract/sheet";
import { figureWidthStyle, parseFigureDimensions } from "@/lib/figurePrintSize";

import { EnglishUnderlineText } from "../EnglishPromptText";

import {
  ENGLISH_PARAGRAPH_GAP,
  splitPassageParagraphs,
} from "./englishPaperLayout";
import print from "./EnglishPrint.module.css";

/**
 * 글 한 토막 — `<u>…</u>` 만 글자 밑줄(③ 검수 카드와 같은 부품), 다른 꺾쇠는 글자 그대로.
 * `prompt` — 발문(문항 발문 · 머리의 발문 줄)이면 부정어를 굵은 밑줄로(원장님 2026-12-08 · `lib/promptNegation.ts`).
 */
export function EnglishExtractText({
  text,
  prompt = false,
}: {
  text: string;
  prompt?: boolean;
}) {
  return (
    <EnglishUnderlineText
      text={text}
      underlineClassName={print.underline}
      emphasizeNegation={prompt}
    />
  );
}

function Paragraphs({ text, label }: { text: string; label: string }) {
  const paragraphs = text.trim() ? splitPassageParagraphs(text) : [];
  if (!paragraphs.length) return null;
  return (
    <div aria-label={label} data-english-extract-passage="">
      {paragraphs.map((paragraph, order) => (
        <p
          key={order}
          lang="en"
          style={{
            margin: order ? `${ENGLISH_PARAGRAPH_GAP}px 0 0` : 0,
            whiteSpace: "pre-wrap",
          }}
        >
          <EnglishExtractText text={paragraph} />
        </p>
      ))}
    </div>
  );
}

function Notes({ notes }: { notes: readonly string[] }) {
  const lines = notes.filter((note) => note.trim());
  if (!lines.length) return null;
  return (
    <ul
      aria-label="각주"
      data-english-extract-notes=""
      style={{
        listStyle: "none",
        margin: "4px 0 0",
        padding: 0,
        fontSize: "0.85em",
        textAlign: "right",
      }}
    >
      {lines.map((note, order) => (
        <li key={order}>
          <EnglishExtractText text={note} />
        </li>
      ))}
    </ul>
  );
}

/**
 * 지면에서 그 묶음의 첫 문항 앞에 한 번 — 발문 줄(범위는 지면 번호) · 공통 지문 · 각주.
 * 읽지 않은 머리는 원본 머리 조각 그림 그대로(문항 크롭에는 머리가 없다 — 원장님 2026-12-08 «문항 크롭에서 빼고 한 번만»).
 */
export function EnglishExtractHeads({
  heads,
}: {
  heads: readonly StudioEnglishExtractHead[];
}) {
  return (
    <>
      {heads.map((head) => (
        <section
          key={head.key}
          aria-label="같이 쓰는 머리"
          data-english-extract-head=""
          style={{ margin: "0 0 10px", whiteSpace: "pre-wrap" }}
        >
          {head.fields ? (
            <>
              {head.fields.instruction.trim() && (
                <p
                  data-english-extract-instruction=""
                  style={{ margin: "0 0 6px", fontWeight: 600 }}
                >
                  <EnglishExtractText text={head.fields.instruction} prompt />
                </p>
              )}
              <Paragraphs text={head.fields.passage} label="공통 지문" />
              <Notes notes={head.fields.notes} />
            </>
          ) : (
            (head.images ?? []).map((image, order) => (
              // eslint-disable-next-line @next/next/no-img-element -- 지면의 원본 머리 조각(data URL) · 문항 그림과 같은 img
              <img
                key={order}
                src={image}
                alt="같이 쓰는 머리 원본"
                data-english-extract-head-image=""
                style={{
                  display: "block",
                  maxWidth: "100%",
                  height: "auto",
                  margin: order ? "6px 0 0" : 0,
                }}
              />
            ))
          )}
        </section>
      ))}
    </>
  );
}

function Given({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <div
      data-english-extract-given=""
      style={{
        border: "1px solid #444",
        padding: "6px 10px",
        margin: "6px 0",
        whiteSpace: "pre-wrap",
      }}
    >
      <Paragraphs text={text} label="주어진 글" />
    </div>
  );
}

/**
 * 〈보기〉·〈조건〉 상자 — 수학 〈보기〉 상자와 같은 부품 · 같은 꼴(테두리 · 위 가운데 «〈보기〉» · 칸마다 한 줄 — 원장님
 * 2026-12-08 «수학의 보기 구현 참고»). 수학 상자는 KaTeX 를 타는 글이지만 여기 칸은 영어 글(`<u>` 만 밑줄)이다.
 * 훅 없는 정적 부품을 쓴다 — 1열이라 재는 일이 없고(`BoxQuoteCard` 도 1열은 재지 않는다), 서버 HTML(PDF)에서도 같다.
 * ③ 검수 카드도 이 부품을 쓴다.
 */
export function EnglishExtractBoxes({
  boxes,
}: {
  boxes: EnglishExtractQuestionFields["boxes"];
}) {
  const shown = (boxes ?? []).filter((box) => box.text.trim());
  if (!shown.length) return null;
  return (
    <>
      {shown.map((box, order) => (
        <div key={order} data-english-extract-box="" lang="en">
          <StaticBoxQuoteCard
            className={BOX_CARD_CLASS}
            label={box.label.trim() ? boxCardLabel(box.label.trim()) : null}
            columns={1}
            gridClassName={BOX_GRID_CLASS[1]}
            itemClassName={BOX_ITEM_CLASS}
            items={englishExtractBoxItems(box.text).map((item, index) => (
              <EnglishExtractText key={index} text={item} />
            ))}
          />
        </div>
      ))}
    </>
  );
}

/**
 * 답 줄(서술형) — 인쇄 줄마다 한 줄. 빈칸(«_____»)은 남은 폭을 채워 줄 끝까지 긋는다(원장님 2026-12-08 «You 뒤에 밑줄이
 * 길어야 하는데 짧게 끝남 · 시험지와 비슷한 길이로»). 빈칸이 없는 줄(«Q: …?» · «1) What …?»)은 글 그대로.
 * 빈칸은 밑 테두리다 — HWPX 수집기가 테두리를 그대로 옮긴다(`hwpxLayout.ts`). 줄 위에 손글씨 자리(줄 높이 2배)를 둔다.
 * ③ 검수 카드도 이 부품을 쓴다.
 */
export function EnglishExtractAnswerLines({
  lines,
}: {
  lines: EnglishExtractQuestionFields["answerLines"];
}) {
  const shown = (lines ?? []).filter((line) => line.trim());
  if (!shown.length) return null;
  return (
    <div aria-label="답란" data-english-extract-answer-lines="" lang="en">
      {shown.map((line, order) => {
        const parts = englishExtractAnswerLineParts(line);
        const writing = parts.some((part) => part.blank);
        return (
          <div
            key={order}
            data-english-extract-answer-line={writing ? "blank" : "text"}
            style={
              writing
                ? {
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "0.3em",
                    minHeight: "2.2em",
                    margin: 0,
                  }
                : { margin: order ? "0.5em 0 0" : "0.4em 0 0" }
            }
          >
            {parts.map((part, index) =>
              part.blank ? (
                <span
                  key={index}
                  aria-label="빈칸"
                  data-english-extract-answer-blank=""
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: 0,
                    minWidth: "3em",
                    height: "1.1em",
                    borderBottom: "1px solid currentColor",
                  }}
                />
              ) : (
                <span
                  key={index}
                  style={writing ? { flexGrow: 0, flexShrink: 1 } : undefined}
                >
                  <EnglishExtractText text={part.text} />
                </span>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 글 모드 문항의 도표 · 그림 — 수학 지면 그림(`NativeProblem`)과 같은 img 꼴 · 같은 폭 자 */
function Figures({ urls }: { urls: readonly string[] | undefined }) {
  if (!urls?.length) return null;
  const dims = parseFigureDimensions(urls.length, null, null, urls);
  return (
    <div aria-label="도표" data-english-extract-figures="">
      {urls.map((url, order) => (
        // eslint-disable-next-line @next/next/no-img-element -- 지면의 도형(data URL) · 수학 지면 그림과 같은 img
        <img
          key={order}
          src={url}
          alt="문항 그림"
          className="mx-auto my-2 block h-auto max-w-full mix-blend-multiply"
          style={figureWidthStyle(
            dims[order]?.sourceMm,
            dims[order]?.maxWidthMm,
          )}
        />
      ))}
    </div>
  );
}

function Options({
  question,
}: {
  question: NonNullable<StudioEnglishExtract["question"]>;
}) {
  const table = englishExtractOptionTable(question);
  if (table)
    return (
      <table
        aria-label="보기"
        data-english-extract-options="table"
        lang="en"
        style={{ borderCollapse: "collapse", margin: "6px 0 0" }}
      >
        <thead>
          <tr>
            <th />
            {table.header.map((cell, order) => (
              <th
                key={order}
                style={{
                  fontWeight: 400,
                  padding: "0 14px 0 6px",
                  textAlign: "left",
                }}
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={index}>
              <td style={{ paddingRight: 6, verticalAlign: "top" }}>
                {ENGLISH_CHOICE_MARKS[index] ?? `${index + 1}.`}
              </td>
              {row.map((cell, order) => (
                <td
                  key={order}
                  style={{ padding: "0 14px 0 6px", verticalAlign: "top" }}
                >
                  <EnglishExtractText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  // 번호뿐인 보기는 글 속 번호(«( ① )» · «①<u>»)가 곧 보기다 — 발문 · 주어진 글 · 지문을 같이 본다
  const layout = englishOptionLayout({
    prompt: [question.prompt, question.given, question.passage].join("\n"),
    options: question.options,
  });
  if (layout.omitted || !layout.lines.length) return null;
  return (
    <ol
      aria-label="보기"
      data-english-extract-options="lines"
      lang="en"
      style={{ listStyle: "none", padding: 0, margin: "6px 0 0" }}
    >
      {layout.lines.map((line, index) => (
        <li key={index} style={{ display: "flex", gap: 8 }}>
          <span>{line.mark}</span>
          <span>
            <EnglishExtractText text={line.text} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * 글 모드 문항의 본문 — 번호는 템플릿이 찍는다.
 * 발문 → (상자) → 도표 → 지문 → 각주 → (요약문 상자) → 〈보기〉·〈조건〉 → 보기 ①~⑤ → 답 줄.
 */
export function EnglishExtractQuestion({
  content,
}: {
  content: StudioEnglishExtract;
}) {
  const question = content.question;
  if (!question) return null;
  const givenAfter = englishExtractGivenAfterPassage(question.prompt);
  return (
    <article
      data-english-extract-question={content.label}
      style={{ whiteSpace: "pre-wrap" }}
    >
      {question.prompt.trim() && (
        <p data-english-extract-prompt="" style={{ margin: 0 }}>
          <EnglishExtractText text={question.prompt} prompt />
        </p>
      )}
      {!givenAfter && <Given text={question.given} />}
      <Figures urls={content.figures} />
      <Paragraphs text={question.passage} label="지문" />
      <Notes notes={question.notes} />
      {givenAfter && <Given text={question.given} />}
      <EnglishExtractBoxes boxes={question.boxes} />
      <Options question={question} />
      <EnglishExtractAnswerLines lines={question.answerLines} />
    </article>
  );
}
