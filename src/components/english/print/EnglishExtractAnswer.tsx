/**
 * 오늘 영어 «문제 추출» 정답지의 글(2026-12-08 원장님 «영어도 전체 해설 생성 · 일반적인 문제지의 지문 해설처럼»).
 *
 * 정답지는 수학 ④ 그대로다 — 빠른 채점표 + «정답과 해설»(번호 줄 · 칸 · 단 · 쪽 나눔은 공용 `AnswerPage`). 공용 지면은 영어를
 * import 하지 못해(영어 울타리) 글만 이 부품이 렌더러 문맥(`EnglishPrintRenderer` 의 `ExtractAnswer`)으로 그린다.
 *  - value: 정답 표기 한 토막 — «③» · 서술형 모범 답안. 없으면 «정답 미입력»(수학과 같은 문구).
 *  - heads: 묶음 첫 문항의 해설 앞에 한 번 — 같이 쓰는 머리의 [해석] · [어휘](시중 해설지의 장문 꼴 — 해석은 묶음마다 한 번).
 *    범위 «[3~4]» 는 지면 번호다(④ 가 다시 매긴 발문 줄에서 꺼낸다).
 *  - body: [해석] → [해설] → [오답 풀이] → [어휘]. 유형명(`kind`) · 근거 인용(`evidence`) · 경고는 지면에 내지 않는다.
 * 글은 KaTeX 를 타지 않는다 — `<u>…</u>` 만 글자 밑줄(문항 지면과 같은 `EnglishExtractText`), 줄바꿈은 글 그대로(pre-wrap).
 * 해설은 한 문단으로 둔다 — 문장 안에서 줄을 끊지 않는다(D-122). 오답 풀이만 보기마다 한 줄이다.
 */
import type {
  StudioEnglishExtract,
  StudioEnglishExtractHead,
} from "@/components/unified/types";
import type { EnglishExtractVocabulary } from "@/contracts/englishExtract.contract";

import { EnglishExtractText } from "./EnglishExtractQuestion";

const LABEL_GAP = "3px 0 0";

function Labeled({
  label,
  text,
  marker,
}: {
  label: string;
  text: string;
  marker: string;
}) {
  if (!text.trim()) return null;
  return (
    <div
      {...{ [`data-english-extract-answer-${marker}`]: "" }}
      style={{ margin: LABEL_GAP, whiteSpace: "pre-wrap" }}
    >
      <strong>{label}</strong> <EnglishExtractText text={text.trim()} />
    </div>
  );
}

function Vocabulary({
  vocabulary,
}: {
  vocabulary: readonly EnglishExtractVocabulary[];
}) {
  const items = vocabulary.filter((item) => item.term.trim());
  if (!items.length) return null;
  return (
    <div
      data-english-extract-answer-vocabulary=""
      style={{ margin: LABEL_GAP }}
    >
      <strong>[어휘]</strong>{" "}
      {items.map((item, order) => (
        <span key={order}>
          {order ? " · " : ""}
          <span lang="en">{item.term.trim()}</span>
          {item.meaning.trim() ? ` ${item.meaning.trim()}` : ""}
        </span>
      ))}
    </div>
  );
}

/** «[3~4] 다음 글을 …» 의 범위 — 지면 번호로 다시 매긴 발문 줄에서. 없으면(※ 안내) «공통 지문». */
function headTitle(head: StudioEnglishExtractHead) {
  const range = /^\s*(\[[^\]]+\])/.exec(head.fields?.instruction ?? "");
  return range ? `${range[1]} 공통 지문` : "공통 지문";
}

function Heads({ content }: { content: StudioEnglishExtract }) {
  const heads = (content.drawHeads ?? []).flatMap((head) => {
    const made = head.solution;
    return made && (made.translation.trim() || made.vocabulary.length)
      ? [{ head, made }]
      : [];
  });
  if (!heads.length) return null;
  return (
    <>
      {heads.map(({ head, made }) => (
        <div
          key={head.key}
          data-english-extract-answer-head=""
          style={{ margin: "0 0 6px" }}
        >
          <div data-english-extract-answer-title="" style={{ fontWeight: 600 }}>
            {headTitle(head)}
          </div>
          <Labeled
            label="[해석]"
            text={made.translation}
            marker="translation"
          />
          <Vocabulary vocabulary={made.vocabulary} />
        </div>
      ))}
    </>
  );
}

function Body({ content }: { content: StudioEnglishExtract }) {
  const made = content.solution;
  if (!made) return null;
  const distractors = made.distractors.filter((item) => item.reason.trim());
  return (
    <div data-english-extract-answer="">
      <Labeled label="[해석]" text={made.translation} marker="translation" />
      <Labeled label="[해설]" text={made.explanation} marker="explanation" />
      {distractors.length > 0 && (
        <div
          data-english-extract-answer-distractors=""
          style={{ margin: LABEL_GAP }}
        >
          <strong>[오답 풀이]</strong>
          {distractors.map((item, order) => (
            <div key={order} style={{ whiteSpace: "pre-wrap" }}>
              {item.mark ? `${item.mark} ` : ""}
              <EnglishExtractText text={item.reason.trim()} />
            </div>
          ))}
        </div>
      )}
      <Vocabulary vocabulary={made.vocabulary} />
    </div>
  );
}

export function EnglishExtractAnswer({
  content,
  part,
}: {
  content: StudioEnglishExtract;
  part: "value" | "heads" | "body";
}) {
  if (part === "heads") return <Heads content={content} />;
  if (part === "body") return <Body content={content} />;
  const answer = content.solution?.answer.trim() ?? "";
  return (
    <span
      data-english-extract-answer-value=""
      style={{ whiteSpace: "pre-wrap" }}
    >
      {answer ? <EnglishExtractText text={answer} /> : "정답 미입력"}
    </span>
  );
}
