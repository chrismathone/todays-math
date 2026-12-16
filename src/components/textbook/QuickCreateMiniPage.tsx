import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";
import { A4 } from "@/lib/textbook/layout/paginate";
import type { QuickCreateConceptFormat } from "./quickCreateComponentList";
import s from "./QuickCreateMiniPage.module.css";

type Component = keyof QuickCreateComponents;

/** The QR-bearing thumbnail uses the same composed heading and SVG as the large view. */
export function QuickCreateQrMiniPage({ html }: { html: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = frame.current;
    const content = paper.current;
    if (!host || !content) return;
    const fit = () => {
      content.style.zoom = String(
        host.clientWidth / ((A4.widthMm * 96) / 25.4),
      );
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} className={s.qrPage} aria-hidden="true">
      <div
        ref={paper}
        data-textbook-paper-host
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

const Line = ({
  w = 100,
  accent = false,
}: {
  w?: number;
  accent?: boolean;
}) => (
  <i className={accent ? s.lineAccent : s.line} style={{ width: `${w}%` }} />
);
const Box = ({
  h,
  children,
  tone,
}: {
  h: number;
  children?: ReactNode;
  tone?: "concept" | "soft" | "rule";
}) => (
  <div
    className={`${s.box} ${tone === "concept" ? s.concept : tone === "soft" ? s.soft : tone === "rule" ? s.rule : ""}`}
    style={{ height: `${h}cqw` } as CSSProperties}
  >
    {children}
  </div>
);
const Blank = ({ w }: { w: number }) => (
  <span className={s.blankRow}>
    <i className={s.line} style={{ width: `${100 - w - 6}%` }} />
    <i className={s.blank} style={{ width: `${w}%` }} />
  </span>
);
const Problems = ({
  count,
  h,
  lines = 0,
}: {
  count: number;
  h: number;
  lines?: number;
}) => (
  <>
    {Array.from({ length: count }, (_, index) => (
      <div className={s.problem} key={index} style={{ height: `${h}cqw` }}>
        <b>{index + 1}</b>
        <Line w={70} />
        {Array.from({ length: lines }, (_, line) => (
          <i className={s.workLine} key={line} />
        ))}
      </div>
    ))}
  </>
);

/**
 * 구성 카드의 A4 미니어처 — 구성마다 지면의 꼴이 다르다(E안). 색은 구성 확인이 내려 주는 변수
 * (`--qc-accent` · `--qc-student1` · `--qc-student2` · `--qc-teacher` · `--qc-board` · `--qc-concept`)로 칠해
 * 색을 고르면 카드가 바로 따라 바뀐다. 실제 원고는 오른쪽 크게 보기가 그린다.
 */
export function QuickCreateMiniPage({
  component,
  title,
  format = "dialogue",
}: {
  component: Component | "more";
  /** 표지의 글 · 안내 카드의 글. */
  title?: string;
  /** 개념 설명 카드의 꼴 — 대화형 · 강의형 · 개념서형. */
  format?: QuickCreateConceptFormat;
}) {
  return (
    <div
      className={s.page}
      data-mini={component}
      data-format={component === "dialogue" ? format : undefined}
      aria-hidden="true"
    >
      <div className={s.sheet}>
        {component === "dialogue" ? concept(format) : draw(component, title)}
      </div>
    </div>
  );
}

const Bubble = ({
  who,
  small,
}: {
  who: "teacher" | "student1" | "student2";
  small?: boolean;
}) => (
  <span
    className={`${s.bubble} ${small ? s.small : ""} ${s[who]}`}
    data-speaker={who}
  />
);
const Board = () => (
  <span className={s.board} data-board>
    <i />
    <i />
  </span>
);

/** 개념 설명: 대화형은 세 사람의 말 · 칠판, 강의형은 선생님 혼자 칠판 앞, 개념서형은 글과 개념 상자. */
function concept(format: QuickCreateConceptFormat): ReactNode {
  if (format === "lecture")
    return (
      <>
        <Board />
        <Bubble who="teacher" />
        <Line w={88} />
        <Line w={72} />
        <Bubble who="teacher" />
        <Line w={80} />
      </>
    );
  if (format === "book")
    return (
      <>
        <Line w={55} accent />
        <Line w={92} />
        <Line w={84} />
        <div
          className={`${s.box} ${s.concept}`}
          style={{ height: "24cqw" }}
          data-concept-box
        >
          <Line w={60} />
          <Line w={84} />
        </div>
        <Line w={90} />
        <Line w={76} />
        <div
          className={`${s.box} ${s.soft}`}
          style={{ height: "18cqw" }}
          data-concept-box
        >
          <Line w={70} />
        </div>
      </>
    );
  return (
    <>
      <Bubble who="teacher" />
      <Bubble who="student1" />
      <Bubble who="student2" />
      <Board />
      <Bubble who="teacher" />
    </>
  );
}

function draw(
  component: Exclude<Component, "dialogue"> | "more",
  title?: string,
): ReactNode {
  switch (component) {
    case "more":
      return <p className={s.more}>{title}</p>;
    case "cover":
      return (
        <div className={s.cover}>
          <span>{title}</span>
        </div>
      );
    case "tableOfContents":
      return (
        <>
          <Line w={45} accent />
          {[88, 76, 92, 70, 84, 66, 90].map((w, index) => (
            <span className={s.tocRow} key={index}>
              <i className={s.line} style={{ width: `${w - 12}%` }} />
              <i className={s.dot} />
            </span>
          ))}
        </>
      );
    case "learningGuide":
      return (
        <>
          <Line w={55} accent />
          {[1, 2, 3, 4].map((n) => (
            <span className={s.step} key={n}>
              <b>{n}</b>
              <Line w={78} />
            </span>
          ))}
        </>
      );
    case "learningPlan":
      return (
        <>
          <Line w={50} accent />
          <div className={s.table}>
            {Array.from({ length: 15 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
        </>
      );
    case "questionLog":
      return (
        <>
          <Line w={50} accent />
          <Box h={30} tone="rule" />
          <Box h={30} tone="rule" />
        </>
      );
    case "unitIntro":
      return (
        <>
          <Box h={40} tone="soft">
            <Line w={55} accent />
            <Line w={85} />
          </Box>
          <Line w={90} />
          <Line w={70} />
        </>
      );
    case "preparation":
      return (
        <>
          <Line w={50} accent />
          {[80, 64, 72].map((w, index) => (
            <span className={s.check} key={index}>
              <i />
              <Line w={w} />
            </span>
          ))}
        </>
      );
    case "errorCheck":
      return (
        <>
          <Line w={50} accent />
          {[0, 1].map((index) => (
            <Box h={24} key={index}>
              <span className={s.cross}>×</span>
              <Line w={70} />
            </Box>
          ))}
        </>
      );
    case "concepts":
      return (
        <>
          <Box h={30} tone="concept">
            <Line w={60} />
            <Line w={84} />
          </Box>
          <Line w={92} />
          <Line w={80} />
          <Line w={88} />
        </>
      );
    case "termRecall":
    case "sentenceRecall":
      return (
        <>
          <Line w={50} accent />
          {[0, 1, 2].map((index) => (
            <span className={s.qa} key={index}>
              <Line w={component === "termRecall" ? 72 : 88} />
              <i className={s.workLine} />
              {component === "sentenceRecall" && <i className={s.workLine} />}
            </span>
          ))}
        </>
      );
    case "conceptStudy":
      return (
        <>
          <Line w={50} accent />
          <div className={s.columns}>
            {[0, 1, 2, 3].map((index) => (
              <span key={index}>
                <i className={s.lineAccent} />
                <i className={s.line} />
              </span>
            ))}
          </div>
        </>
      );
    case "clozeRecall":
      return (
        <>
          <Line w={50} accent />
          <Blank w={28} />
          <Blank w={40} />
          <Blank w={22} />
          <Blank w={34} />
        </>
      );
    case "dialogueCheck":
      return (
        <>
          <span className={`${s.bubble} ${s.small} ${s.teacher}`} />
          <span className={`${s.bubble} ${s.small} ${s.student1}`} />
          <Line w={80} />
          <i className={s.workLine} />
          <Line w={70} />
          <i className={s.workLine} />
        </>
      );
    case "conceptBlankTest":
      return (
        <>
          <Line w={50} accent />
          <Box h={78} />
        </>
      );
    case "explainActivity":
      return (
        <>
          <Line w={50} accent />
          <span className={`${s.bubble} ${s.student1}`} />
          <i className={s.workLine} />
          <i className={s.workLine} />
          <i className={s.workLine} />
        </>
      );
    case "conceptMap":
      return (
        <>
          <Line w={50} accent />
          <div className={s.map}>
            <i />
            <i />
            <i />
            <i />
          </div>
        </>
      );
    case "workedExamples":
      return (
        <>
          <Box h={44}>
            <Line w={40} accent />
            <Line w={86} />
            <Line w={64} />
          </Box>
          <Box h={44}>
            <Line w={40} accent />
            <Line w={86} />
          </Box>
        </>
      );
    case "practice":
    case "basicCheck":
    case "review":
    case "assessment":
      return (
        <>
          <Line w={45} accent />
          <Problems
            count={component === "basicCheck" ? 4 : 3}
            h={component === "basicCheck" ? 20 : 28}
            lines={1}
          />
        </>
      );
    case "reasoning":
    case "written":
      return (
        <>
          <Line w={45} accent />
          <Problems count={2} h={50} lines={component === "written" ? 4 : 3} />
        </>
      );
    case "rest":
      return (
        <>
          <span className={s.illustration} />
          <Line w={60} accent />
          <Line w={90} />
          <Line w={84} />
        </>
      );
    case "conceptIndex":
    case "typeIndex":
      return (
        <>
          <Line w={45} accent />
          <div className={s.index}>
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index}>
                <i className={s.line} />
                {component === "typeIndex" ? <b /> : null}
              </span>
            ))}
          </div>
        </>
      );
  }
}
