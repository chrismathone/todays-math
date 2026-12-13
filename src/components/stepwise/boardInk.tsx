"use client";

/**
 * 판 위의 글씨 — 손글씨 글꼴을 고르면 한글은 물론 **수식도** 그 글꼴로 쓴다(원장님 2026-11-26
 * «수식도 손글씨로 바꿔보고 싶은데, 일이 커도 하면 더 멋질 듯»).
 * 이 시안의 식은 일차방정식뿐이라 숫자 · x · + − = · 괄호 · × · 분수만 나온다. 그 밖의 명령이 섞이면 그 조각만 KaTeX 로 돌린다.
 * 판 밖(물음 · 풀이 열기)은 언제나 KaTeX 다 — 판과 보기 칠판만 `BoardInk` 로 감싼다.
 */
import { createContext, useContext, type ReactNode } from "react";
import { MathText } from "@/components/math/MathText";
import s from "./stepwise.module.css";

export interface BoardFont {
  id: string;
  /** 목록에 보일 이름. */
  label: string;
  /** CSS font-family — 빈 값이면 앱 글꼴 + KaTeX. */
  family: string;
  /** 손글씨는 같은 px 에서 작아 보인다 — 판 글씨에 곱하는 배율. */
  scale: number;
  /** Google Fonts css2 의 family 매개변수(시안에서만 — 정식 화면은 글꼴 파일을 저장소에 둔다). */
  google?: string;
}

export const BOARD_FONTS: readonly BoardFont[] = [
  { id: "default", label: "기본 (앱 글꼴 · 수식 활자)", family: "", scale: 1 },
  {
    id: "gaegu",
    label: "개구",
    family: "'Gaegu'",
    scale: 1.22,
    google: "Gaegu:wght@400;700",
  },
  {
    id: "nanumPen",
    label: "나눔손글씨 펜",
    family: "'Nanum Pen Script'",
    scale: 1.42,
    google: "Nanum+Pen+Script",
  },
  {
    id: "hiMelody",
    label: "하이멜로디",
    family: "'Hi Melody'",
    scale: 1.3,
    google: "Hi+Melody",
  },
  {
    id: "gamja",
    label: "감자꽃",
    family: "'Gamja Flower'",
    scale: 1.22,
    google: "Gamja+Flower",
  },
  {
    id: "poorStory",
    label: "푸어스토리",
    family: "'Poor Story'",
    scale: 1.22,
    google: "Poor+Story",
  },
  {
    id: "singleDay",
    label: "싱글데이",
    family: "'Single Day'",
    scale: 1.22,
    google: "Single+Day",
  },
  {
    id: "yeonSung",
    label: "연성",
    family: "'Yeon Sung'",
    scale: 1.18,
    google: "Yeon+Sung",
  },
  {
    id: "cute",
    label: "귀여운",
    family: "'Cute Font'",
    scale: 1.38,
    google: "Cute+Font",
  },
  {
    id: "nanumBrush",
    label: "나눔손글씨 붓",
    family: "'Nanum Brush Script'",
    scale: 1.38,
    google: "Nanum+Brush+Script",
  },
  {
    id: "eastSea",
    label: "동해 독도",
    family: "'East Sea Dokdo'",
    scale: 1.42,
    google: "East+Sea+Dokdo",
  },
];

export const GOOGLE_FONTS_HREF = `https://fonts.googleapis.com/css2?${BOARD_FONTS.filter(
  (f) => f.google,
)
  .map((f) => `family=${f.google}`)
  .join("&")}&display=swap`;

/** 판 안에서만 값이 있다 — 밖에서는 null(언제나 KaTeX). */
const InkContext = createContext<BoardFont | null>(null);

export function BoardInk({
  font,
  children,
}: {
  font: BoardFont;
  children: ReactNode;
}) {
  return <InkContext.Provider value={font}>{children}</InkContext.Provider>;
}

/** 학생이 아니라 판이 채운 줄에 붙이는 글씨예요. */
export function AiLabel() {
  return <span className={s.aiLabel} role="img" aria-label="AI 작성" />;
}

/* ── 작은 LaTeX → 손글씨 ─────────────────────────────────────────────── */

type Piece = string | { num: Piece[]; den: Piece[] };

/** 이 시안의 LaTeX 부분집합만 읽는다. 모르는 명령이면 null(그 조각은 KaTeX 로). */
export function parseHandMath(latex: string): Piece[] | null {
  let i = 0;
  const group = (): Piece[] | null => {
    if (latex[i] !== "{") return null;
    i++;
    const out = seq("}");
    if (out === null || latex[i] !== "}") return null;
    i++;
    return out;
  };
  const seq = (stop?: string): Piece[] | null => {
    const out: Piece[] = [];
    let text = "";
    const flush = () => {
      if (text) out.push(text);
      text = "";
    };
    while (i < latex.length && latex[i] !== stop) {
      const ch = latex[i]!;
      if (ch === "\\") {
        const m = /^\\([a-zA-Z]+)/.exec(latex.slice(i));
        if (!m) return null;
        i += m[0].length;
        const cmd = m[1];
        if (cmd === "frac" || cmd === "dfrac") {
          flush();
          const num = group();
          const den = group();
          if (!num || !den) return null;
          out.push({ num, den });
        } else if (cmd === "times") text += "×";
        else if (cmd === "cdot") text += "·";
        else return null;
        continue;
      }
      if (ch === "{") {
        const g = group();
        if (!g) return null;
        flush();
        out.push(...g);
        continue;
      }
      if (ch === "^" || ch === "_" || ch === "&") return null;
      text += ch === "-" ? "−" : ch;
      i++;
    }
    flush();
    return out;
  };
  const out = seq();
  return out !== null && i === latex.length ? out : null;
}

function renderPieces(ps: Piece[]): ReactNode {
  return ps.map((p, k) =>
    typeof p === "string" ? (
      <span key={k}>{p}</span>
    ) : (
      <span key={k} className={s.handFrac}>
        <span className={s.handNum}>{renderPieces(p.num)}</span>
        <span>{renderPieces(p.den)}</span>
      </span>
    ),
  );
}

/** `$…$` 가 섞인 글 — 판 안이고 손글씨 글꼴이면 손글씨로, 아니면 MathText 그대로. */
export function Ink({ text }: { text: string }) {
  const font = useContext(InkContext);
  if (!font || !font.family) return <MathText text={text} />;
  const parts = text.split(/(\$[^$]+\$)/g).filter(Boolean);
  const nodes: ReactNode[] = [];
  for (const [k, part] of parts.entries()) {
    if (part.startsWith("$") && part.endsWith("$")) {
      const parsed = parseHandMath(part.slice(1, -1));
      nodes.push(
        parsed ? (
          <span key={k} className={s.handMath}>
            {renderPieces(parsed)}
          </span>
        ) : (
          <MathText key={k} text={part} />
        ),
      );
    } else nodes.push(<span key={k}>{part}</span>);
  }
  return (
    <span className={s.hand} style={{ fontSize: `${font.scale}em` }}>
      {nodes}
    </span>
  );
}
